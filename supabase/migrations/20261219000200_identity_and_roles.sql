-- =============================================================================
-- RANGOLI Migration 0002: Identity, Roles, RBAC Helpers & Addresses
-- Deviation DEV-001: Uses public.profiles (instead of Phase 1 label public.users)
--   to avoid collision with Supabase auth.users.
-- Deviation DEV-002: Role seeds align with Phase 3 specification:
--   customer, store_staff, inventory_manager, admin, super_admin.
-- =============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  privacy_consent_at timestamptz,
  consent_version text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT profiles_email_unique UNIQUE (email),
  CONSTRAINT profiles_phone_format CHECK (
    phone IS NULL OR phone ~ '^(\+91)?[6-9][0-9]{9}$'
  )
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.roles (code, label, description) VALUES
  ('customer', 'Customer', 'Standard retail buyer managing own profile, addresses, cart, wishlist, and orders.'),
  ('store_staff', 'Store Staff', 'Physical retail associate viewing stock and logging walk-in sales at assigned location.'),
  ('inventory_manager', 'Inventory Manager', 'Manages multi-location stock inward, transfers, return inspections, and cycle counts.'),
  ('admin', 'Administrator', 'Manages catalogue, orders, reviews, appointments, and operational settings.'),
  ('super_admin', 'Super Administrator', 'Full governance including RBAC role grants, refunds, audit logs, and security settings.')
ON CONFLICT (code) DO NOTHING;

-- Store locations table stub declared before user_roles FK? No — add FK in 0003 after store_locations exists.
CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  store_location_id uuid,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON public.user_roles(role_id);

CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_name text NOT NULL,
  phone text NOT NULL,
  line1 text NOT NULL,
  line2 text,
  landmark text,
  city text NOT NULL,
  state_code text NOT NULL,
  pincode text NOT NULL,
  country_code text NOT NULL DEFAULT 'IN',
  gstin_optional text,
  is_default_shipping boolean NOT NULL DEFAULT false,
  is_default_billing boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT addresses_pincode_in CHECK (
    country_code <> 'IN' OR pincode ~ '^[1-9][0-9]{5}$'
  ),
  CONSTRAINT addresses_phone_in CHECK (
    country_code <> 'IN' OR phone ~ '^(\+91)?[6-9][0-9]{9}$'
  ),
  CONSTRAINT addresses_gstin_format CHECK (
    gstin_optional IS NULL OR gstin_optional ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
  )
);

CREATE INDEX idx_addresses_user_id ON public.addresses(user_id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- SECURITY DEFINER RBAC Helper Functions (search_path explicitly pinned!)
-- Never trust client-editable auth.users.raw_user_meta_data for authorization!
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(p_role_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = (SELECT auth.uid())
      AND r.code = p_role_code
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(p_role_codes text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = (SELECT auth.uid())
      AND r.code = ANY(p_role_codes)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_any_role(ARRAY['admin', 'super_admin']);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_role('super_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_inventory_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_any_role(ARRAY['store_staff', 'inventory_manager', 'admin', 'super_admin']);
$$;

CREATE OR REPLACE FUNCTION public.has_location_scope(p_store_location_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = (SELECT auth.uid())
      AND (
        r.code IN ('inventory_manager', 'admin', 'super_admin')
        OR (
          r.code = 'store_staff'
          AND (ur.store_location_id IS NULL OR ur.store_location_id = p_store_location_id)
        )
      )
  );
$$;

-- Provision profile + default 'customer' role automatically on auth.users signup.
-- Strictly assigns 'customer' only — never reads roles from user metadata!
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_customer_role_id uuid;
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;

  SELECT id INTO v_customer_role_id FROM public.roles WHERE code = 'customer';
  IF v_customer_role_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, v_customer_role_id)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.has_role(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_any_role(text[]) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_inventory_staff() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_location_scope(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.has_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_role(text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_inventory_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_location_scope(uuid) TO authenticated;
