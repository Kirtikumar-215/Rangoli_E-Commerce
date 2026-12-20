import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');
const SEED_FILE = path.resolve(process.cwd(), 'supabase/seed.sql');

const CUSTOMER_A = '11111111-1111-4111-8111-111111111111';
const CUSTOMER_B = '22222222-2222-4222-8222-222222222222';
const STAFF_STORE_A = '33333333-3333-4333-8333-333333333333';
const INV_MGR = '44444444-4444-4444-8444-444444444444';
const SUPER_ADMIN = '55555555-5555-4555-8555-555555555555';

const STORE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const STORE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const CAT_SILK = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PROD_UNIQUE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const PROD_MULTI = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const VAR_UNIQUE = 'f1111111-1111-4111-8111-111111111111';
const VAR_MULTI = 'f2222222-2222-4222-8222-222222222222';

const ORDER_A1 = '91111111-1111-4111-8111-111111111111';
const ORDER_B1 = '92222222-2222-4222-8222-222222222222';

let db: PGlite;

async function execAs<T = Record<string, unknown>>(
  role: 'anon' | 'authenticated' | 'service_role',
  uid: string | null,
  sql: string,
) {
  await db.exec('BEGIN;');
  try {
    await db.exec(
      `SELECT set_config('request.jwt.claim.sub', ${uid ? `'${uid}'` : `''`}, true);`,
    );
    await db.exec(`SET LOCAL ROLE ${role};`);
    const res = await db.query<T>(sql);
    await db.exec('COMMIT;');
    return res;
  } catch (err) {
    await db.exec('ROLLBACK;');
    throw err;
  }
}

describe('Supabase PostgreSQL Migrations, RLS, RBAC, Storage & Inventory RPCs (PGlite)', () => {
  beforeAll(async () => {
    db = new PGlite({ extensions: { pg_trgm } });

    // Minimal Supabase auth/storage/role shims strictly for local embedded PostgreSQL testing
    await db.exec(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
      END $$;

      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

      CREATE SCHEMA IF NOT EXISTS auth;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

      CREATE TABLE auth.users (
        id uuid PRIMARY KEY,
        email text UNIQUE NOT NULL,
        raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb
      );

      CREATE OR REPLACE FUNCTION auth.uid()
      RETURNS uuid
      LANGUAGE sql
      STABLE
      AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;

      CREATE SCHEMA IF NOT EXISTS storage;
      GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;

      CREATE TABLE storage.buckets (
        id text PRIMARY KEY,
        name text NOT NULL,
        public boolean NOT NULL DEFAULT false,
        file_size_limit bigint,
        allowed_mime_types text[]
      );

      CREATE TABLE storage.objects (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        bucket_id text NOT NULL REFERENCES storage.buckets(id),
        name text NOT NULL,
        owner uuid
      );
      ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
      GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
      GRANT SELECT ON storage.objects TO anon;
    `);

    // Execute ALL 7 real migrations in exact chronological order
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    expect(files.length).toBe(7);

    for (const file of files) {
      let sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      // pglite provides gen_random_uuid natively and pg_trgm via extension loader
      sql = sql.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', '');
      sql = sql.replace('CREATE EXTENSION IF NOT EXISTS pg_trgm;', 'CREATE EXTENSION IF NOT EXISTS pg_trgm;');
      await db.exec(sql);
    }

    // Grant baseline table privileges (mirroring Supabase default grants so RLS policies decide access)
    await db.exec(`
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
      GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
      REVOKE UPDATE, DELETE ON public.stock_movements FROM anon, authenticated;
      REVOKE UPDATE, DELETE ON public.audit_logs FROM anon, authenticated;
      REVOKE ALL ON public.product_variants FROM anon;
      REVOKE ALL ON public.store_locations FROM anon;
      GRANT SELECT ON public.product_variants_public TO anon, authenticated;
      GRANT SELECT ON public.store_locations_public TO anon, authenticated;
      REVOKE UPDATE ON public.profiles FROM authenticated;
      GRANT UPDATE (full_name, phone, privacy_consent_at, consent_version) ON public.profiles TO authenticated;
    `);

    // Execute dev seed file
    await db.exec(fs.readFileSync(SEED_FILE, 'utf8'));

    // Insert test users (including malicious metadata attempt to self-assign super_admin!)
    await db.exec(`
      INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
        ('${CUSTOMER_A}', 'cust-a@example.test', '{"full_name":"Customer A","role":"super_admin"}'),
        ('${CUSTOMER_B}', 'cust-b@example.test', '{"full_name":"Customer B"}'),
        ('${STAFF_STORE_A}', 'staff-a@example.test', '{"full_name":"Staff A"}'),
        ('${INV_MGR}', 'inv@example.test', '{"full_name":"Inv Mgr"}'),
        ('${SUPER_ADMIN}', 'admin@example.test', '{"full_name":"Super Admin"}');

      INSERT INTO public.store_locations (id, code, name, location_type, accepts_online_fulfillment, is_active) VALUES
        ('${STORE_A}', 'TEST-A', 'Test Store A', 'HYBRID', true, true),
        ('${STORE_B}', 'TEST-B', 'Test Store B', 'PHYSICAL_STORE', false, true);

      -- Grant elevated roles via privileged migration/service context only
      INSERT INTO public.user_roles (user_id, role_id, store_location_id)
      SELECT '${STAFF_STORE_A}', id, '${STORE_A}' FROM public.roles WHERE code = 'store_staff';
      INSERT INTO public.user_roles (user_id, role_id)
      SELECT '${INV_MGR}', id FROM public.roles WHERE code = 'inventory_manager';
      INSERT INTO public.user_roles (user_id, role_id)
      SELECT '${SUPER_ADMIN}', id FROM public.roles WHERE code = 'super_admin';

      INSERT INTO public.categories (id, slug, name, is_active)
      VALUES ('${CAT_SILK}', 'test-silk', 'Test Silk', true);
    `);
  });

  afterAll(async () => {
    await db?.close();
  });

  it('seeds all 5 approved roles and ignores metadata role injection on signup', async () => {
    const rolesRes = await db.query<{ code: string }>('SELECT code FROM public.roles ORDER BY code');
    expect(rolesRes.rows.map((r) => r.code)).toEqual([
      'admin',
      'customer',
      'inventory_manager',
      'store_staff',
      'super_admin',
    ]);

    const custARoles = await db.query<{ code: string }>(
      `SELECT r.code FROM public.user_roles ur JOIN public.roles r ON r.id = ur.role_id WHERE ur.user_id = '${CUSTOMER_A}'`,
    );
    expect(custARoles.rows.map((r) => r.code)).toEqual(['customer']);
  });

  it('enforces product publish guardrail, unique SKU, and safe public variant view', async () => {
    // Attempt to publish without HSN/variant/verified primary image -> blocked
    await expect(
      db.exec(`INSERT INTO public.products (id, category_id, name, slug, status) VALUES ('${PROD_UNIQUE}', '${CAT_SILK}', 'Unique Test Saree', 'unique-test-saree', 'active');`),
    ).rejects.toThrow(/PRODUCT_PUBLISH_BLOCKED/);

    // Insert as draft, add variants, test duplicate SKU failure
    await db.exec(`
      INSERT INTO public.products (id, category_id, name, slug, status, hsn_code, gst_rate_bps)
      VALUES
        ('${PROD_UNIQUE}', '${CAT_SILK}', 'Unique Test Saree', 'unique-test-saree', 'draft', '5007', 500),
        ('${PROD_MULTI}', '${CAT_SILK}', 'Multi Test Saree', 'multi-test-saree', 'draft', '5007', 500);

      INSERT INTO public.product_variants (id, product_id, sku, color_name, mrp_paise, price_paise, cost_paise, is_unique_piece)
      VALUES
        ('${VAR_UNIQUE}', '${PROD_UNIQUE}', 'TEST-SKU-001', 'Burgundy', 2500000, 2400000, 1400000, true),
        ('${VAR_MULTI}', '${PROD_MULTI}', 'TEST-SKU-002', 'Ivory', 1500000, 1500000, 800000, false);
    `);

    await expect(
      db.exec(`INSERT INTO public.product_variants (product_id, sku, color_name, mrp_paise, price_paise) VALUES ('${PROD_MULTI}', 'TEST-SKU-001', 'Gold', 1000000, 1000000);`),
    ).rejects.toThrow(/unique|duplicate/i);

    // Add verified authentic primary images & publish
    await db.exec(`
      INSERT INTO public.product_images (product_id, variant_id, storage_path, alt_text, is_primary, verified_authentic)
      VALUES
        ('${PROD_UNIQUE}', '${VAR_UNIQUE}', 'products/u/v1/main.webp', 'Unique test drape', true, true),
        ('${PROD_MULTI}', '${VAR_MULTI}', 'products/m/v1/main.webp', 'Multi test drape', true, true);
      UPDATE public.products SET status = 'active' WHERE id IN ('${PROD_UNIQUE}', '${PROD_MULTI}');
    `);

    // Anon sees public variants WITHOUT cost_paise, and CANNOT read base product_variants
    const pub = await execAs('anon', null, `SELECT sku, price_paise FROM public.product_variants_public ORDER BY sku`);
    expect(pub.rows).toHaveLength(2);
    await expect(execAs('anon', null, `SELECT cost_paise FROM public.product_variants`)).rejects.toThrow(/permission denied/i);
  });

  it('enforces unique 1-of-1 saree safety, reservations, offline block, QC returns, transfers & ledger invariance', async () => {
    // Seed orders for reservations
    await db.exec(`
      INSERT INTO public.orders (id, order_number, user_id, fulfill_location_id, subtotal_paise, total_paise, shipping_address_snapshot, billing_address_snapshot)
      VALUES
        ('${ORDER_A1}', 'RNG-T-001', '${CUSTOMER_A}', '${STORE_A}', 2400000, 2400000, '{}'::jsonb, '{}'::jsonb),
        ('${ORDER_B1}', 'RNG-T-002', '${CUSTOMER_B}', '${STORE_A}', 2400000, 2400000, '{}'::jsonb, '{}'::jsonb);
    `);

    // Inward 1 unit of unique saree into STORE_A
    await db.query(`SELECT public.record_stock_movement('${VAR_UNIQUE}', '${STORE_A}', 'PURCHASE_IN', 1, 'Initial GRN', NULL, 'grn', NULL, '${INV_MGR}')`);

    // Adding a 2nd unit at STORE_B MUST FAIL
    await expect(
      db.query(`SELECT public.record_stock_movement('${VAR_UNIQUE}', '${STORE_B}', 'PURCHASE_IN', 1, 'Duplicate attempt', NULL, 'grn', NULL, '${INV_MGR}')`),
    ).rejects.toThrow(/UNIQUE_PIECE_LIMIT/);

    // Order A1 reserves the 1-of-1 piece (affects_on_hand = false!)
    const resA = await db.query<{ id: string }>(
      `SELECT (public.reserve_inventory_for_order('${ORDER_A1}', '${VAR_UNIQUE}', '${STORE_A}', 1, 15, '${CUSTOMER_A}')).id AS id`,
    );
    const resAId = resA.rows[0]!.id;

    // Order B1 tries to reserve same unique saree -> BLOCKED!
    await expect(
      db.query(`SELECT public.reserve_inventory_for_order('${ORDER_B1}', '${VAR_UNIQUE}', '${STORE_A}', 1, 15, '${CUSTOMER_B}')`),
    ).rejects.toThrow(/RESERVED_BY_ONLINE_CHECKOUT/);

    // Walk-in offline sale tries to sell reserved piece -> BLOCKED!
    await expect(
      db.query(`SELECT public.record_stock_movement('${VAR_UNIQUE}', '${STORE_A}', 'SALE_OFFLINE', -1, 'Walk-in', 'BILL-1', 'pos', NULL, '${STAFF_STORE_A}')`),
    ).rejects.toThrow(/RESERVED_BY_ONLINE_CHECKOUT/);

    // Public availability shows out_of_stock while held!
    const avail = await execAs<{ online_status: string; in_store_status: string }>(
      'anon',
      null,
      `SELECT * FROM public.get_public_availability('${VAR_UNIQUE}')`,
    );
    expect(avail.rows[0]?.online_status).toBe('out_of_stock');

    // Consume reservation on verified payment -> on_hand=0, reserved=0
    await db.query(`SELECT public.consume_inventory_reservation('${resAId}', '${INV_MGR}')`);

    // Ledger immutability check: UPDATE/DELETE on stock_movements MUST FAIL
    await expect(db.exec(`DELETE FROM public.stock_movements;`)).rejects.toThrow(/IMMUTABLE_TABLE/);
    await expect(db.exec(`UPDATE public.stock_movements SET reason = 'tampered';`)).rejects.toThrow(/IMMUTABLE_TABLE/);

    // Return inspection QC gate: passed_restock increases on_hand back to 1
    await db.query(
      `SELECT public.process_return_inspection('${VAR_UNIQUE}', '${STORE_A}', 1, 'passed_restock', 'online', '${ORDER_A1}', 'Tags intact, silk unharmed', '${INV_MGR}')`,
    );

    // Multi-stock transfer STORE_A -> STORE_B
    await db.query(`SELECT public.record_stock_movement('${VAR_MULTI}', '${STORE_A}', 'PURCHASE_IN', 5, 'GRN multi', NULL, 'grn', NULL, '${INV_MGR}')`);
    await db.query(`SELECT public.transfer_stock('${VAR_MULTI}', '${STORE_A}', '${STORE_B}', 2, 'Showroom display', '${INV_MGR}')`);

    // Exact ledger reconciliation invariant across ALL inventory rows
    const recon = await db.query<{ variant_id: string; store_location_id: string; on_hand: number; ledger_sum: number }>(`
      SELECT
        i.variant_id,
        i.store_location_id,
        i.on_hand,
        COALESCE(SUM(m.quantity_delta) FILTER (WHERE m.affects_on_hand), 0)::int AS ledger_sum
      FROM public.inventory i
      LEFT JOIN public.stock_movements m
        ON m.variant_id = i.variant_id AND m.store_location_id = i.store_location_id
      GROUP BY i.variant_id, i.store_location_id, i.on_hand
    `);
    expect(recon.rows.length).toBeGreaterThanOrEqual(3);
    for (const row of recon.rows) {
      expect(row.ledger_sum).toBe(row.on_hand);
    }
  });

  it('blocks IDOR, role self-escalation, unauthorized admin access, and private table exposure via RLS', async () => {
    await db.exec(`
      INSERT INTO public.addresses (user_id, recipient_name, phone, line1, city, state_code, pincode)
      VALUES ('${CUSTOMER_A}', 'User A', '9876543210', '12 Test Lane', 'Mumbai', 'MH', '400001');
      INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id)
      VALUES ('${SUPER_ADMIN}', 'test.event', 'system', '1');
    `);

    // Customer B sees 0 of Customer A's addresses or orders
    const addrB = await execAs('authenticated', CUSTOMER_B, `SELECT * FROM public.addresses`);
    expect(addrB.rows).toHaveLength(0);
    const ordB = await execAs('authenticated', CUSTOMER_B, `SELECT * FROM public.orders WHERE id = '${ORDER_A1}'`);
    expect(ordB.rows).toHaveLength(0);

    // Customer A CANNOT see 'super_admin' in public.roles (0 rows), AND CANNOT insert it even with exact role_id UUID!
    const superRoleRow = await db.query<{ id: string }>(
      `SELECT id FROM public.roles WHERE code = 'super_admin'`,
    );
    const superRoleId = superRoleRow.rows[0]!.id;
    const roleInsertSelect = await execAs(
      'authenticated',
      CUSTOMER_A,
      `INSERT INTO public.user_roles (user_id, role_id) SELECT '${CUSTOMER_A}', id FROM public.roles WHERE code = 'super_admin'`,
    );
    expect(roleInsertSelect.affectedRows ?? 0).toBe(0);
    await expect(
      execAs(
        'authenticated',
        CUSTOMER_A,
        `INSERT INTO public.user_roles (user_id, role_id) VALUES ('${CUSTOMER_A}', '${superRoleId}')`,
      ),
    ).rejects.toThrow(/row-level security/i);

    // Customer A CANNOT update email/is_active on profiles
    await expect(
      execAs('authenticated', CUSTOMER_A, `UPDATE public.profiles SET is_active = false WHERE id = '${CUSTOMER_A}'`),
    ).rejects.toThrow(/permission denied/i);

    // Customer A CANNOT read audit_logs or call record_stock_movement RPC
    const logsCust = await execAs('authenticated', CUSTOMER_A, `SELECT * FROM public.audit_logs`);
    expect(logsCust.rows).toHaveLength(0);
    await expect(
      execAs(
        'authenticated',
        CUSTOMER_A,
        `SELECT public.record_stock_movement('${VAR_MULTI}', '${STORE_A}', 'PURCHASE_IN', 10, 'hack')`,
      ),
    ).rejects.toThrow(/permission denied/i);

    // Customer A CANNOT insert pre-approved or verified_purchase review
    await expect(
      execAs(
        'authenticated',
        CUSTOMER_A,
        `INSERT INTO public.reviews (product_id, user_id, rating, status, verified_purchase) VALUES ('${PROD_MULTI}', '${CUSTOMER_A}', 5, 'approved', true)`,
      ),
    ).rejects.toThrow(/row-level security/i);

    // Store staff scoped to STORE_A sees STORE_A inventory ONLY (not STORE_B!)
    const staffInv = await execAs<{ store_location_id: string }>(
      'authenticated',
      STAFF_STORE_A,
      `SELECT store_location_id FROM public.inventory`,
    );
    expect(staffInv.rows.length).toBeGreaterThan(0);
    expect(staffInv.rows.every((r) => r.store_location_id === STORE_A)).toBe(true);

    // Super admin sees audit_logs
    const adminLogs = await execAs('authenticated', SUPER_ADMIN, `SELECT * FROM public.audit_logs`);
    expect(adminLogs.rows).toHaveLength(1);
  });

  it('provisions storage buckets and blocks unauthorized customer uploads', async () => {
    const buckets = await db.query<{ id: string; public: boolean; file_size_limit: number }>(
      `SELECT id, public, file_size_limit FROM storage.buckets ORDER BY id`,
    );
    expect(buckets.rows.map((b) => [b.id, b.public])).toEqual([
      ['brand-assets', true],
      ['collection-images', true],
      ['private-admin-assets', false],
      ['product-images', true],
    ]);

    // Customer CANNOT upload into product-images or private-admin-assets
    await expect(
      execAs('authenticated', CUSTOMER_A, `INSERT INTO storage.objects (bucket_id, name) VALUES ('product-images', 'hack.jpg')`),
    ).rejects.toThrow(/row-level security/i);
    await expect(
      execAs('authenticated', CUSTOMER_A, `INSERT INTO storage.objects (bucket_id, name) VALUES ('private-admin-assets', 'secret.pdf')`),
    ).rejects.toThrow(/row-level security/i);

    // Admin CAN upload into product-images
    const upload = await execAs('authenticated', SUPER_ADMIN, `INSERT INTO storage.objects (bucket_id, name) VALUES ('product-images', 'products/p1/v1/main.webp') RETURNING id`);
    expect(upload.rows).toHaveLength(1);
  });
});
