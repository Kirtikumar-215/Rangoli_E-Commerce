-- =============================================================================
-- RANGOLI Migration 0007: Supabase Storage Buckets & RLS Policies
-- Enforces strict MIME allow-lists, byte caps, and role-gated uploads.
-- NOTE: Requires Supabase Storage schema (`storage.buckets`, `storage.objects`).
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'product-images',
    'product-images',
    true,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'collection-images',
    'collection-images',
    true,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'brand-assets',
    'brand-assets',
    true,
    5242880, -- 5 MB (no untrusted public SVG uploads; admin/super_admin only)
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
  ),
  (
    'private-admin-assets',
    'private-admin-assets',
    false,
    26214400, -- 25 MB (invoices, CSV stock imports, audit exports)
    ARRAY['application/pdf', 'text/csv', 'application/json']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read on public catalog/brand buckets ONLY
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('product-images', 'collection-images', 'brand-assets'));

-- Admin write/replace/delete on product & collection images
CREATE POLICY "Admins manage product and collection images"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id IN ('product-images', 'collection-images')
    AND (SELECT public.is_admin())
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'collection-images')
    AND (SELECT public.is_admin())
  );

-- Super Admin / Admin write/replace/delete on brand assets
CREATE POLICY "Admins manage brand assets"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (SELECT public.is_admin())
  )
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND (SELECT public.is_admin())
  );

-- Private admin assets (strictly inventory_manager / admin / super_admin — NEVER public!)
CREATE POLICY "Privileged staff manage private admin assets"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'private-admin-assets'
    AND (SELECT public.has_any_role(ARRAY['inventory_manager', 'admin', 'super_admin']))
  )
  WITH CHECK (
    bucket_id = 'private-admin-assets'
    AND (SELECT public.has_any_role(ARRAY['inventory_manager', 'admin', 'super_admin']))
  );
