-- =============================================================================
-- RANGOLI Migration 0006: Row Level Security (RLS) Policies
-- Default-deny enabled on 100% of exposed public tables.
-- Uses scalar subquery (SELECT auth.uid()) to avoid per-row re-evaluation.
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_sequences ENABLE ROW LEVEL SECURITY;

-- Public safe views: explicit grants
REVOKE ALL ON public.product_variants FROM anon;
REVOKE ALL ON public.store_locations FROM anon;
GRANT SELECT ON public.product_variants_public TO anon, authenticated;
GRANT SELECT ON public.store_locations_public TO anon, authenticated;

-- 1. profiles
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- Restrict authenticated self-updates to safe profile fields only
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, privacy_consent_at, consent_version) ON public.profiles TO authenticated;

-- 2. roles & user_roles (NEVER allow customers to self-grant roles!)
CREATE POLICY roles_select_admin ON public.roles
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

CREATE POLICY user_roles_select_own_or_admin ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_super_admin()));

CREATE POLICY user_roles_manage_super_admin ON public.user_roles
  FOR ALL TO authenticated
  USING ((SELECT public.is_super_admin()))
  WITH CHECK ((SELECT public.is_super_admin()));

-- 3. addresses (strict owner isolation)
CREATE POLICY addresses_owner_all ON public.addresses
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 4. Public catalogue (categories, collections, products, product_collections, product_images)
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (SELECT public.is_admin()));

CREATE POLICY categories_admin_write ON public.categories
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY collections_public_read ON public.collections
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (SELECT public.is_admin()));

CREATE POLICY collections_admin_write ON public.collections
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING ((status = 'active' AND deleted_at IS NULL) OR (SELECT public.is_admin()));

CREATE POLICY products_admin_write ON public.products
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY product_collections_public_read ON public.product_collections
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY product_collections_admin_write ON public.product_collections
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- Base product_variants restricted to admin/staff (public uses product_variants_public view without cost_paise!)
CREATE POLICY product_variants_staff_read ON public.product_variants
  FOR SELECT TO authenticated
  USING ((SELECT public.is_inventory_staff()));

CREATE POLICY product_variants_admin_write ON public.product_variants
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY product_images_public_read ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
        AND p.status = 'active'
        AND p.deleted_at IS NULL
    )
    OR (SELECT public.is_admin())
  );

CREATE POLICY product_images_admin_write ON public.product_images
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- 5. store_locations, appointments, newsletter
CREATE POLICY store_locations_staff_read ON public.store_locations
  FOR SELECT TO authenticated
  USING (is_active = true OR (SELECT public.is_inventory_staff()));

CREATE POLICY store_locations_admin_write ON public.store_locations
  FOR ALL TO authenticated
  USING ((SELECT public.is_super_admin()))
  WITH CHECK ((SELECT public.is_super_admin()));

CREATE POLICY appointments_select_own_or_staff ON public.store_appointments
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_inventory_staff()));

CREATE POLICY appointments_admin_update ON public.store_appointments
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_inventory_staff()))
  WITH CHECK ((SELECT public.is_inventory_staff()));

CREATE POLICY newsletter_admin_read ON public.newsletter_subscribers
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

-- 6. inventory, stock_movements, inventory_reservations (staff scoped; NO direct client writes!)
CREATE POLICY inventory_staff_read ON public.inventory
  FOR SELECT TO authenticated
  USING ((SELECT public.has_location_scope(store_location_id)));

CREATE POLICY stock_movements_staff_read ON public.stock_movements
  FOR SELECT TO authenticated
  USING ((SELECT public.has_location_scope(store_location_id)));

CREATE POLICY reservations_staff_read ON public.inventory_reservations
  FOR SELECT TO authenticated
  USING ((SELECT public.is_inventory_staff()));

-- 7. carts & cart_items (strict customer ownership)
CREATE POLICY carts_owner_all ON public.carts
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY cart_items_owner_all ON public.cart_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (SELECT auth.uid())
    )
  );

-- 8. wishlists & wishlist_items (strict customer ownership)
CREATE POLICY wishlists_owner_all ON public.wishlists
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY wishlist_items_owner_all ON public.wishlist_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = (SELECT auth.uid())
    )
  );

-- 9. orders, order_items, payments, refunds, shipment_events (SELECT own; writes server-only!)
CREATE POLICY orders_select_own_or_admin ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY order_items_select_own_or_admin ON public.order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    )
  );

CREATE POLICY payments_select_own_or_admin ON public.payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = payments.order_id
        AND (o.user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    )
  );

CREATE POLICY refunds_select_admin ON public.refunds
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

CREATE POLICY shipment_events_select_own_or_admin ON public.shipment_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shipment_events.order_id
        AND (o.user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()))
    )
  );

-- 10. coupons & redemptions
CREATE POLICY coupons_admin_all ON public.coupons
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY coupon_redemptions_select_own_or_admin ON public.coupon_redemptions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

-- 11. reviews
CREATE POLICY reviews_public_read_approved ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (
    status = 'approved'
    OR user_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
  );

CREATE POLICY reviews_insert_own ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'
    AND verified_purchase = false
  );

CREATE POLICY reviews_admin_moderate ON public.reviews
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- 12. Admin/System-only tables
CREATE POLICY webhook_events_super_admin_read ON public.webhook_events
  FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));

CREATE POLICY audit_logs_super_admin_read ON public.audit_logs
  FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));

CREATE POLICY notifications_admin_read ON public.notifications
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

CREATE POLICY invoice_sequences_super_admin_read ON public.invoice_sequences
  FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));

-- Explicit table privilege hygiene: revoke mutating grants on immutable ledgers
REVOKE UPDATE, DELETE ON public.stock_movements FROM anon, authenticated;
REVOKE UPDATE, DELETE ON public.audit_logs FROM anon, authenticated;
