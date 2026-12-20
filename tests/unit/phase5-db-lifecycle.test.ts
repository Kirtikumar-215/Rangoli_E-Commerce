import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');

const CUSTOMER_A = '11111111-1111-4111-8111-111111111111';
const CUSTOMER_B = '22222222-2222-4222-8222-222222222222';
const STORE_ONLINE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CAT_SILK = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PROD_1OF1 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const VAR_1OF1 = 'f1111111-1111-4111-8111-111111111111';
const ORDER_1 = '91111111-1111-4111-8111-111111111111';
const ORDER_2 = '92222222-2222-4222-8222-222222222222';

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

describe('Phase 5 Orders, Payments, Webhooks, Idempotency & RLS (PGlite)', () => {
  beforeAll(async () => {
    db = new PGlite({ extensions: { pg_trgm } });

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
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
      CREATE SCHEMA IF NOT EXISTS storage;
      GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
      CREATE TABLE storage.buckets (
        id text PRIMARY KEY, name text NOT NULL, public boolean NOT NULL DEFAULT false,
        file_size_limit bigint, allowed_mime_types text[]
      );
      CREATE TABLE storage.objects (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text REFERENCES storage.buckets(id),
        name text NOT NULL, owner uuid
      );
      CREATE OR REPLACE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
        SELECT string_to_array(name, '/');
      $$;
    `);

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    for (const file of files) {
      let sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      sql = sql.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', '');
      await db.exec(sql);
    }

    // Mirror Supabase baseline table grants so RLS policies enforce ownership isolation
    await db.exec(`
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
      GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
      GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
      REVOKE UPDATE, DELETE ON public.stock_movements FROM anon, authenticated;
      REVOKE UPDATE, DELETE ON public.audit_logs FROM anon, authenticated;
      REVOKE ALL ON public.product_variants FROM anon;
      REVOKE ALL ON public.store_locations FROM anon;
      GRANT SELECT ON public.product_variants_public TO anon, authenticated;
      GRANT SELECT ON public.store_locations_public TO anon, authenticated;
    `);

    await db.exec(`
      INSERT INTO auth.users (id, email) VALUES
        ('${CUSTOMER_A}', 'alice@example.com'),
        ('${CUSTOMER_B}', 'bob@example.com');
      INSERT INTO public.store_locations (id, code, name, location_type, accepts_online_fulfillment)
        VALUES ('${STORE_ONLINE}', 'ONLINE-1', 'Online Warehouse', 'ONLINE_WAREHOUSE', true);
      INSERT INTO public.categories (id, name, slug) VALUES ('${CAT_SILK}', 'Silk', 'silk');
      INSERT INTO public.products (id, category_id, name, slug, status, hsn_code, gst_rate_bps)
        VALUES ('${PROD_1OF1}', '${CAT_SILK}', 'One-of-One Silk', 'one-of-one-silk', 'draft', '5007', 500);
      INSERT INTO public.product_variants (id, product_id, sku, color_name, mrp_paise, price_paise, is_unique_piece)
        VALUES ('${VAR_1OF1}', '${PROD_1OF1}', 'RNG-1OF1-001', 'Burgundy', 3000000, 2800000, true);
      INSERT INTO public.product_images (product_id, variant_id, storage_path, alt_text, shot_type, is_primary, verified_authentic)
        VALUES ('${PROD_1OF1}', '${VAR_1OF1}', 'products/test-1of1.jpg', 'Test 1-of-1 silk', 'full_drape', true, true);
      UPDATE public.products SET status = 'active' WHERE id = '${PROD_1OF1}';
      SELECT public.record_stock_movement('${VAR_1OF1}', '${STORE_ONLINE}', 'PURCHASE_IN', 1, 'Initial inward');
    `);
  });

  afterAll(async () => {
    await db.close();
  });

  it('enforces order idempotency_key uniqueness, tax split invariant & prevents double-reserve on 1-of-1 saree', async () => {
    await db.exec(`
      INSERT INTO public.orders (
        id, order_number, user_id, fulfill_location_id, status, subtotal_paise, total_paise,
        shipping_address_snapshot, billing_address_snapshot, idempotency_key
      ) VALUES (
        '${ORDER_1}', 'RNG-20261219-AAAAAA', '${CUSTOMER_A}', '${STORE_ONLINE}', 'pending_payment',
        2800000, 2800000, '{}'::jsonb, '{}'::jsonb, 'idem_key_unique_123456'
      );
      INSERT INTO public.order_items (
        order_id, variant_id, product_name_snapshot, sku_snapshot, quantity, unit_price_paise, line_total_paise
      ) VALUES (
        '${ORDER_1}', '${VAR_1OF1}', 'One-of-One Silk', 'RNG-1OF1-001', 1, 2800000, 2800000
      );
      INSERT INTO public.payments (order_id, provider_order_id, status, amount_paise)
        VALUES ('${ORDER_1}', 'order_rzp_001', 'captured', 2800000);
    `);

    // Duplicate idempotency_key MUST fail
    await expect(
      execAs(
        'service_role',
        null,
        `
        INSERT INTO public.orders (
          id, order_number, user_id, fulfill_location_id, status, subtotal_paise, total_paise,
          shipping_address_snapshot, billing_address_snapshot, idempotency_key
        ) VALUES (
          '${ORDER_2}', 'RNG-20261219-BBBBBB', '${CUSTOMER_B}', '${STORE_ONLINE}', 'pending_payment',
          2800000, 2800000, '{}'::jsonb, '{}'::jsonb, 'idem_key_unique_123456'
        );
        `,
      ),
    ).rejects.toThrow();

    // Tax split constraint MUST reject mismatch
    await expect(
      execAs(
        'service_role',
        null,
        `
        INSERT INTO public.orders (
          order_number, user_id, fulfill_location_id, status, subtotal_paise,
          tax_paise, cgst_paise, sgst_paise, igst_paise, total_paise,
          shipping_address_snapshot, billing_address_snapshot
        ) VALUES (
          'RNG-20261219-TAXBAD', '${CUSTOMER_A}', '${STORE_ONLINE}', 'pending_payment',
          2800000, 50000, 10000, 10000, 0, 2850000, '{}'::jsonb, '{}'::jsonb
        );
        `,
      ),
    ).rejects.toThrow();

    // First reservation succeeds
    const r1 = await execAs<{ id: string }>(
      'service_role',
      null,
      `SELECT id FROM public.reserve_inventory_for_order('${ORDER_1}', '${VAR_1OF1}', '${STORE_ONLINE}', 1, 15);`,
    );
    expect(r1.rows[0]?.id).toBeTruthy();

    // Create second order and attempt concurrent reservation on same 1-of-1 saree -> MUST FAIL!
    await execAs(
      'service_role',
      null,
      `
      INSERT INTO public.orders (
        id, order_number, user_id, fulfill_location_id, status, subtotal_paise, total_paise,
        shipping_address_snapshot, billing_address_snapshot, idempotency_key
      ) VALUES (
        '${ORDER_2}', 'RNG-20261219-BBBBBB', '${CUSTOMER_B}', '${STORE_ONLINE}', 'pending_payment',
        2800000, 2800000, '{}'::jsonb, '{}'::jsonb, 'idem_key_order_two_999'
      );
      `,
    );

    await expect(
      execAs(
        'service_role',
        null,
        `SELECT public.reserve_inventory_for_order('${ORDER_2}', '${VAR_1OF1}', '${STORE_ONLINE}', 1, 15);`,
      ),
    ).rejects.toThrow(/RESERVED_BY_ONLINE_CHECKOUT|INSUFFICIENT_STOCK/);
  });

  it('prevents duplicate webhook_events, enforces refund cap & isolates customer orders via RLS', async () => {
    await execAs(
      'service_role',
      null,
      `
      INSERT INTO public.webhook_events (event_id, event_type, signature_valid, status)
        VALUES ('evt_rzp_unique_1', 'payment.captured', true, 'processed');
      `,
    );
    await expect(
      execAs(
        'service_role',
        null,
        `
        INSERT INTO public.webhook_events (event_id, event_type, signature_valid, status)
          VALUES ('evt_rzp_unique_1', 'payment.captured', true, 'received');
        `,
      ),
    ).rejects.toThrow();

    // Refund cap DB constraint prevents over-refund
    await expect(
      execAs(
        'service_role',
        null,
        `UPDATE public.payments SET refunded_paise = 2900000 WHERE provider_order_id = 'order_rzp_001';`,
      ),
    ).rejects.toThrow();

    // RLS Isolation: Customer A sees ORDER_1, Customer B sees ZERO rows of ORDER_1!
    const aliceOrders = await execAs(
      'authenticated',
      CUSTOMER_A,
      `SELECT id FROM public.orders WHERE id = '${ORDER_1}';`,
    );
    expect(aliceOrders.rows).toHaveLength(1);

    const bobOrders = await execAs(
      'authenticated',
      CUSTOMER_B,
      `SELECT id FROM public.orders WHERE id = '${ORDER_1}';`,
    );
    expect(bobOrders.rows).toHaveLength(0);

    const bobItems = await execAs(
      'authenticated',
      CUSTOMER_B,
      `SELECT id FROM public.order_items WHERE order_id = '${ORDER_1}';`,
    );
    expect(bobItems.rows).toHaveLength(0);

    const bobPayments = await execAs(
      'authenticated',
      CUSTOMER_B,
      `SELECT id FROM public.payments WHERE order_id = '${ORDER_1}';`,
    );
    expect(bobPayments.rows).toHaveLength(0);

    // Consume reservation -> immutable SALE_ONLINE ledger movement
    const resRow = await execAs<{ id: string }>(
      'service_role',
      null,
      `SELECT id FROM public.inventory_reservations WHERE order_id = '${ORDER_1}' AND status = 'active' LIMIT 1;`,
    );
    await execAs(
      'service_role',
      null,
      `SELECT public.consume_inventory_reservation('${resRow.rows[0]!.id}');`,
    );
    const invAfter = await execAs<{ on_hand: number; reserved: number; available: number }>(
      'service_role',
      null,
      `SELECT on_hand, reserved, available FROM public.inventory WHERE variant_id = '${VAR_1OF1}';`,
    );
    expect(invAfter.rows[0]).toEqual({ on_hand: 0, reserved: 0, available: 0 });
  });
});
