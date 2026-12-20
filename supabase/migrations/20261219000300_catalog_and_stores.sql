-- =============================================================================
-- RANGOLI Migration 0003: Store Locations, Catalogue, Variants, Images & Views
-- All monetary values stored as BIGINT integer paise (Rs. 1 = 100 paise).
-- =============================================================================

CREATE TABLE public.store_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  location_type public.store_location_type NOT NULL,
  address_line1 text,
  address_line2 text,
  city text,
  state_code text,
  pincode text,
  phone text,
  hours_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  maps_url text,
  accepts_online_fulfillment boolean NOT NULL DEFAULT false,
  accepts_pickup boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT store_locations_pincode_in CHECK (
    pincode IS NULL OR pincode ~ '^[1-9][0-9]{5}$'
  )
);

CREATE TRIGGER trg_store_locations_updated_at
  BEFORE UPDATE ON public.store_locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Attach deferred FK from user_roles.store_location_id now that store_locations exists
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_store_location_fk
  FOREIGN KEY (store_location_id) REFERENCES public.store_locations(id) ON DELETE SET NULL;

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  seo_title text,
  seo_description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT categories_no_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX idx_categories_parent_sort ON public.categories(parent_id, sort_order) WHERE is_active = true;

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  eyebrow text,
  description text,
  banner_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT collections_valid_window CHECK (
    ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at
  )
);

CREATE TRIGGER trg_collections_updated_at
  BEFORE UPDATE ON public.collections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  status public.product_status NOT NULL DEFAULT 'draft',
  description text,
  weave_story text,
  fabric text,
  weave_type text,
  origin_region text,
  zari_type text,
  motif text,
  border_details text,
  pallu_details text,
  length_meters numeric(4,2) DEFAULT 5.50,
  blouse_included boolean NOT NULL DEFAULT true,
  blouse_notes text,
  pre_stitched boolean NOT NULL DEFAULT false,
  weight_class text,
  translucency text,
  care_instructions text,
  authenticity_note text,
  hsn_code text,
  gst_rate_bps integer,
  has_3d boolean NOT NULL DEFAULT false,
  glb_url text,
  glb_mobile_url text,
  poster_3d_url text,
  model_3d_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  search_vector tsvector,
  published_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT products_gst_bps_range CHECK (
    gst_rate_bps IS NULL OR (gst_rate_bps BETWEEN 0 AND 2800)
  ),
  CONSTRAINT products_3d_assets_required CHECK (
    NOT has_3d OR (glb_url IS NOT NULL AND poster_3d_url IS NOT NULL)
  )
);

CREATE INDEX idx_products_category_status ON public.products(category_id, status) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX idx_products_has_3d ON public.products(has_3d) WHERE status = 'active' AND has_3d = true AND deleted_at IS NULL;
CREATE INDEX idx_products_search_gin ON public.products USING GIN (search_vector);
CREATE INDEX idx_products_name_trgm ON public.products USING GIN (name gin_trgm_ops);

CREATE OR REPLACE FUNCTION public.update_product_search_vector()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.fabric, '') || ' ' || COALESCE(NEW.weave_type, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.origin_region, '') || ' ' || COALESCE(NEW.zari_type, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_products_search_vector
  BEFORE INSERT OR UPDATE OF name, fabric, weave_type, origin_region, zari_type, description
  ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_product_search_vector();

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_collections (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, collection_id)
);

CREATE INDEX idx_prod_collections_coll_sort ON public.product_collections(collection_id, sort_order);

CREATE TABLE public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  sku text NOT NULL,
  color_name text NOT NULL,
  color_hex text,
  finish_label text,
  mrp_paise bigint NOT NULL,
  price_paise bigint NOT NULL,
  cost_paise bigint,
  weight_grams integer,
  is_unique_piece boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT product_variants_sku_unique UNIQUE (sku),
  CONSTRAINT product_variants_price_valid CHECK (
    price_paise > 0 AND mrp_paise >= price_paise
  ),
  CONSTRAINT product_variants_cost_valid CHECK (
    cost_paise IS NULL OR cost_paise >= 0
  ),
  CONSTRAINT product_variants_color_hex CHECK (
    color_hex IS NULL OR color_hex ~ '^#[0-9A-Fa-f]{6}$'
  )
);

CREATE INDEX idx_variants_product_active ON public.product_variants(product_id, price_paise)
  WHERE is_active = true AND deleted_at IS NULL;

CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  storage_path text NOT NULL,
  alt_text text NOT NULL,
  shot_type public.image_shot_type NOT NULL DEFAULT 'full_drape',
  sort_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  verified_authentic boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_product_images_product_sort ON public.product_images(product_id, variant_id, sort_order);

-- Ensure at most one primary image per (product_id, variant_id)
CREATE UNIQUE INDEX idx_product_images_single_primary
  ON public.product_images(product_id, COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE is_primary = true;

-- Publish Guardrail: prevent activating a product without valid HSN, active variant & verified primary image
CREATE OR REPLACE FUNCTION public.enforce_product_publish_guardrail()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active') THEN
    IF NEW.hsn_code IS NULL OR trim(NEW.hsn_code) = '' THEN
      RAISE EXCEPTION 'PRODUCT_PUBLISH_BLOCKED: hsn_code is required before activating product %', NEW.slug;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.product_variants pv
      WHERE pv.product_id = NEW.id AND pv.is_active = true AND pv.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'PRODUCT_PUBLISH_BLOCKED: at least one active variant required before activating %', NEW.slug;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.product_images pi
      WHERE pi.product_id = NEW.id AND pi.is_primary = true AND pi.verified_authentic = true
    ) THEN
      RAISE EXCEPTION 'PRODUCT_PUBLISH_BLOCKED: a verified_authentic primary image is required before activating %', NEW.slug;
    END IF;
    IF NEW.published_at IS NULL THEN
      NEW.published_at = timezone('utc', now());
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_products_publish_guardrail
  BEFORE INSERT OR UPDATE OF status, hsn_code ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.enforce_product_publish_guardrail();

-- Operational Store & Newsletter Tables
CREATE TABLE public.store_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_location_id uuid NOT NULL REFERENCES public.store_locations(id) ON DELETE RESTRICT,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text,
  preferred_at timestamptz NOT NULL,
  notes text,
  status public.appointment_status NOT NULL DEFAULT 'requested',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_store_appointments_updated_at
  BEFORE UPDATE ON public.store_appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  consent_at timestamptz NOT NULL,
  consent_source text NOT NULL,
  unsubscribed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Public Safe Views (NEVER expose cost_paise or internal store metadata!)
CREATE OR REPLACE VIEW public.product_variants_public AS
SELECT
  pv.id,
  pv.product_id,
  pv.sku,
  pv.color_name,
  pv.color_hex,
  pv.finish_label,
  pv.mrp_paise,
  pv.price_paise,
  pv.weight_grams,
  pv.is_unique_piece,
  pv.is_active
FROM public.product_variants pv
JOIN public.products p ON p.id = pv.product_id
WHERE pv.is_active = true
  AND pv.deleted_at IS NULL
  AND p.status = 'active'
  AND p.deleted_at IS NULL;

CREATE OR REPLACE VIEW public.store_locations_public AS
SELECT
  id,
  code,
  name,
  location_type,
  address_line1,
  address_line2,
  city,
  state_code,
  pincode,
  phone,
  hours_json,
  maps_url,
  accepts_pickup
FROM public.store_locations
WHERE is_active = true;
