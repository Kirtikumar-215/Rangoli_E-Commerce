-- =============================================================================
-- RANGOLI — Development Seed File (NON-PRODUCTION ONLY)
-- Contains ZERO fabricated client addresses, phone numbers, GSTINs, or live SKUs.
-- Roles are seeded deterministically inside migration 0002.
-- Add real verified categories/store location ONLY after client confirms Q-01–Q-17.
-- =============================================================================

-- Placeholder store locations for local schema/inventory testing ONLY (inactive by default).
INSERT INTO public.store_locations (
  code, name, location_type, accepts_online_fulfillment, accepts_pickup, is_active
) VALUES
  ('DEV-WAREHOUSE', '[Dev Placeholder] Online Dispatch Warehouse', 'ONLINE_WAREHOUSE', true, false, false),
  ('DEV-FLAGSHIP', '[Dev Placeholder] Physical Retail Store', 'PHYSICAL_STORE', false, false, false)
ON CONFLICT (code) DO NOTHING;

-- Baseline taxonomy slugs aligned with approved Phase 1 & Phase 2 category structure.
INSERT INTO public.categories (slug, name, description, sort_order, is_active) VALUES
  ('silk', 'Silk Sarees', 'Category placeholder — awaiting client copy (Q-03).', 1, false),
  ('cotton', 'Cotton Sarees', 'Category placeholder — awaiting client copy (Q-03).', 2, false),
  ('designer', 'Designer Sarees', 'Category placeholder — awaiting client copy (Q-03).', 3, false),
  ('bridal', 'Bridal Sarees', 'Category placeholder — awaiting client copy (Q-03).', 4, false),
  ('party-wear', 'Party Wear', 'Category placeholder — awaiting client copy (Q-03).', 5, false),
  ('traditional', 'Traditional Sarees', 'Category placeholder — awaiting client copy (Q-03).', 6, false)
ON CONFLICT (slug) DO NOTHING;
