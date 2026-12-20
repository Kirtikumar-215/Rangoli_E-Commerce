-- =============================================================================
-- RANGOLI Migration 0004: Inventory, Immutable Stock Ledger & Atomic RPCs
-- Enforces: zero negative stock, unique 1-of-1 saree safety, QC return gate,
--           immutable append-only movement ledger, deadlock-safe FOR UPDATE.
-- =============================================================================

CREATE TABLE public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  store_location_id uuid NOT NULL REFERENCES public.store_locations(id) ON DELETE RESTRICT,
  on_hand integer NOT NULL DEFAULT 0,
  reserved integer NOT NULL DEFAULT 0,
  available integer GENERATED ALWAYS AS (on_hand - reserved) STORED,
  low_stock_threshold integer NOT NULL DEFAULT 2,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT inventory_variant_location_unique UNIQUE (variant_id, store_location_id),
  CONSTRAINT inventory_non_negative CHECK (
    on_hand >= 0 AND reserved >= 0 AND on_hand >= reserved
  ),
  CONSTRAINT inventory_threshold_non_negative CHECK (low_stock_threshold >= 0)
);

CREATE INDEX idx_inventory_low_stock ON public.inventory(store_location_id, variant_id)
  WHERE (on_hand - reserved) <= low_stock_threshold;

CREATE TRIGGER trg_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  store_location_id uuid NOT NULL REFERENCES public.store_locations(id) ON DELETE RESTRICT,
  movement_type public.movement_type NOT NULL,
  affects_on_hand boolean NOT NULL,
  quantity_delta integer NOT NULL,
  balance_after integer NOT NULL,
  reserved_after integer NOT NULL,
  reference_type text,
  reference_id uuid,
  external_bill_ref text,
  reason text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT stock_movements_nonzero CHECK (quantity_delta <> 0),
  CONSTRAINT stock_movements_balance_non_negative CHECK (
    balance_after >= 0 AND reserved_after >= 0 AND balance_after >= reserved_after
  )
);

CREATE INDEX idx_movements_variant_time ON public.stock_movements(variant_id, created_at DESC);
CREATE INDEX idx_movements_location_time ON public.stock_movements(store_location_id, created_at DESC);
CREATE INDEX idx_movements_reference ON public.stock_movements(reference_type, reference_id);

-- Immutable Append-Only Ledger Guard
CREATE OR REPLACE FUNCTION public.prevent_row_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_TABLE: % on % is forbidden. Insert a compensating entry instead.',
    TG_OP, TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER trg_stock_movements_immutable
  BEFORE UPDATE OR DELETE ON public.stock_movements
  FOR EACH ROW EXECUTE FUNCTION public.prevent_row_mutation();

CREATE TABLE public.inventory_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  store_location_id uuid NOT NULL REFERENCES public.store_locations(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  status public.reservation_status NOT NULL DEFAULT 'active',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_reservations_expiring ON public.inventory_reservations(expires_at)
  WHERE status = 'active';
CREATE INDEX idx_reservations_order ON public.inventory_reservations(order_id);

CREATE TRIGGER trg_inventory_reservations_updated_at
  BEFORE UPDATE ON public.inventory_reservations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Atomic RPC 1: record_stock_movement (Inward, Offline Sale, Adjustment, Damage)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_stock_movement(
  p_variant_id uuid,
  p_store_location_id uuid,
  p_movement_type public.movement_type,
  p_quantity_delta integer,
  p_reason text DEFAULT NULL,
  p_external_bill_ref text DEFAULT NULL,
  p_reference_type text DEFAULT NULL,
  p_reference_id uuid DEFAULT NULL,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inv public.inventory;
  v_is_unique boolean;
  v_other_on_hand integer;
  v_new_on_hand integer;
  v_mov public.stock_movements;
  v_actor uuid := COALESCE(p_actor_id, (SELECT auth.uid()));
BEGIN
  IF p_quantity_delta = 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY: quantity_delta cannot be zero';
  END IF;

  IF p_movement_type IN ('RESERVE', 'RELEASE', 'TRANSFER_IN', 'TRANSFER_OUT') THEN
    RAISE EXCEPTION 'INVALID_MOVEMENT_TYPE: use dedicated RPC for %', p_movement_type;
  END IF;

  IF p_movement_type IN ('ADJUSTMENT_GAIN', 'ADJUSTMENT_LOSS', 'DAMAGE_LOSS')
     AND (p_reason IS NULL OR trim(p_reason) = '') THEN
    RAISE EXCEPTION 'REASON_REQUIRED: mandatory reason required for %', p_movement_type;
  END IF;

  IF p_movement_type IN ('PURCHASE_IN', 'RETURN_ONLINE', 'RETURN_OFFLINE', 'ADJUSTMENT_GAIN')
     AND p_quantity_delta < 0 THEN
    RAISE EXCEPTION 'INVALID_SIGN: % requires positive quantity_delta', p_movement_type;
  END IF;

  IF p_movement_type IN ('SALE_ONLINE', 'SALE_OFFLINE', 'DAMAGE_LOSS', 'ADJUSTMENT_LOSS')
     AND p_quantity_delta > 0 THEN
    RAISE EXCEPTION 'INVALID_SIGN: % requires negative quantity_delta', p_movement_type;
  END IF;

  SELECT is_unique_piece INTO v_is_unique
  FROM public.product_variants WHERE id = p_variant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'VARIANT_NOT_FOUND: %', p_variant_id;
  END IF;

  -- Ensure inventory row exists and lock it exclusively
  INSERT INTO public.inventory (variant_id, store_location_id, on_hand, reserved)
  VALUES (p_variant_id, p_store_location_id, 0, 0)
  ON CONFLICT (variant_id, store_location_id) DO NOTHING;

  SELECT * INTO v_inv
  FROM public.inventory
  WHERE variant_id = p_variant_id AND store_location_id = p_store_location_id
  FOR UPDATE;

  v_new_on_hand := v_inv.on_hand + p_quantity_delta;

  -- Enforce unique one-of-one saree rule across ALL locations
  IF v_is_unique AND p_quantity_delta > 0 THEN
    SELECT COALESCE(SUM(on_hand), 0) INTO v_other_on_hand
    FROM public.inventory
    WHERE variant_id = p_variant_id AND store_location_id <> p_store_location_id;
    IF (v_new_on_hand + v_other_on_hand) > 1 THEN
      RAISE EXCEPTION 'UNIQUE_PIECE_LIMIT: one-of-one variant % cannot exceed 1 total unit across locations', p_variant_id;
    END IF;
  END IF;

  -- Guard walk-in offline sale from stealing stock reserved by an online checkout
  IF p_movement_type = 'SALE_OFFLINE' AND v_new_on_hand < v_inv.reserved THEN
    IF v_inv.reserved > 0 THEN
      RAISE EXCEPTION 'RESERVED_BY_ONLINE_CHECKOUT: % unit(s) currently held by active online checkout', v_inv.reserved;
    END IF;
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: available %, requested %', (v_inv.on_hand - v_inv.reserved), abs(p_quantity_delta);
  END IF;

  IF v_new_on_hand < 0 OR v_new_on_hand < v_inv.reserved THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: resulting on_hand (%) cannot be below reserved (%)', v_new_on_hand, v_inv.reserved;
  END IF;

  UPDATE public.inventory
  SET on_hand = v_new_on_hand
  WHERE id = v_inv.id;

  INSERT INTO public.stock_movements (
    variant_id, store_location_id, movement_type, affects_on_hand,
    quantity_delta, balance_after, reserved_after,
    reference_type, reference_id, external_bill_ref, reason, created_by
  ) VALUES (
    p_variant_id, p_store_location_id, p_movement_type, true,
    p_quantity_delta, v_new_on_hand, v_inv.reserved,
    p_reference_type, p_reference_id, p_external_bill_ref, p_reason, v_actor
  )
  RETURNING * INTO v_mov;

  RETURN v_mov;
END;
$$;

-- -----------------------------------------------------------------------------
-- Atomic RPC 2: reserve_inventory_for_order (affects_on_hand = false)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_inventory_for_order(
  p_order_id uuid,
  p_variant_id uuid,
  p_store_location_id uuid,
  p_quantity integer,
  p_ttl_minutes integer DEFAULT 15,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.inventory_reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inv public.inventory;
  v_is_unique boolean;
  v_active_global integer;
  v_new_reserved integer;
  v_res public.inventory_reservations;
  v_actor uuid := COALESCE(p_actor_id, (SELECT auth.uid()));
BEGIN
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY: reservation quantity must be > 0';
  END IF;

  SELECT is_unique_piece INTO v_is_unique
  FROM public.product_variants WHERE id = p_variant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'VARIANT_NOT_FOUND: %', p_variant_id;
  END IF;

  IF v_is_unique AND p_quantity > 1 THEN
    RAISE EXCEPTION 'UNIQUE_PIECE_LIMIT: cannot reserve more than 1 unit of one-of-one variant %', p_variant_id;
  END IF;

  -- Lock inventory row exclusively (serializes concurrent checkouts!)
  SELECT * INTO v_inv
  FROM public.inventory
  WHERE variant_id = p_variant_id AND store_location_id = p_store_location_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: no inventory record at location %', p_store_location_id;
  END IF;

  IF v_is_unique THEN
    SELECT COALESCE(SUM(quantity), 0) INTO v_active_global
    FROM public.inventory_reservations
    WHERE variant_id = p_variant_id AND status = 'active' AND expires_at > timezone('utc', now());
    IF v_active_global > 0 THEN
      RAISE EXCEPTION 'RESERVED_BY_ONLINE_CHECKOUT: one-of-one variant % already reserved', p_variant_id;
    END IF;
  END IF;

  IF (v_inv.on_hand - v_inv.reserved) < p_quantity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: available %, requested %', (v_inv.on_hand - v_inv.reserved), p_quantity;
  END IF;

  v_new_reserved := v_inv.reserved + p_quantity;

  UPDATE public.inventory
  SET reserved = v_new_reserved
  WHERE id = v_inv.id;

  INSERT INTO public.inventory_reservations (
    order_id, variant_id, store_location_id, quantity, status, expires_at
  ) VALUES (
    p_order_id, p_variant_id, p_store_location_id, p_quantity, 'active',
    timezone('utc', now()) + make_interval(mins => p_ttl_minutes)
  )
  RETURNING * INTO v_res;

  INSERT INTO public.stock_movements (
    variant_id, store_location_id, movement_type, affects_on_hand,
    quantity_delta, balance_after, reserved_after,
    reference_type, reference_id, reason, created_by
  ) VALUES (
    p_variant_id, p_store_location_id, 'RESERVE', false,
    p_quantity, v_inv.on_hand, v_new_reserved,
    'order_reservation', p_order_id, 'Checkout reservation hold', v_actor
  );

  RETURN v_res;
END;
$$;

-- -----------------------------------------------------------------------------
-- Atomic RPC 3: release_inventory_reservation (Cancel / Expired Hold)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_inventory_reservation(
  p_reservation_id uuid,
  p_new_status public.reservation_status DEFAULT 'released',
  p_reason text DEFAULT 'Reservation released',
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.inventory_reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_res public.inventory_reservations;
  v_inv public.inventory;
  v_new_reserved integer;
  v_actor uuid := COALESCE(p_actor_id, (SELECT auth.uid()));
BEGIN
  IF p_new_status NOT IN ('released', 'expired') THEN
    RAISE EXCEPTION 'INVALID_STATUS: release requires released or expired';
  END IF;

  SELECT * INTO v_res
  FROM public.inventory_reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND: %', p_reservation_id;
  END IF;

  IF v_res.status <> 'active' THEN
    RETURN v_res; -- Idempotent no-op
  END IF;

  SELECT * INTO v_inv
  FROM public.inventory
  WHERE variant_id = v_res.variant_id AND store_location_id = v_res.store_location_id
  FOR UPDATE;

  v_new_reserved := GREATEST(v_inv.reserved - v_res.quantity, 0);

  UPDATE public.inventory SET reserved = v_new_reserved WHERE id = v_inv.id;
  UPDATE public.inventory_reservations SET status = p_new_status WHERE id = v_res.id
  RETURNING * INTO v_res;

  INSERT INTO public.stock_movements (
    variant_id, store_location_id, movement_type, affects_on_hand,
    quantity_delta, balance_after, reserved_after,
    reference_type, reference_id, reason, created_by
  ) VALUES (
    v_res.variant_id, v_res.store_location_id, 'RELEASE', false,
    -v_res.quantity, v_inv.on_hand, v_new_reserved,
    'order_reservation', v_res.order_id, p_reason, v_actor
  );

  RETURN v_res;
END;
$$;

-- -----------------------------------------------------------------------------
-- Atomic RPC 4: consume_inventory_reservation (Verified Paid Order -> SALE_ONLINE)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.consume_inventory_reservation(
  p_reservation_id uuid,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_res public.inventory_reservations;
  v_inv public.inventory;
  v_new_on_hand integer;
  v_new_reserved integer;
  v_mov public.stock_movements;
  v_actor uuid := COALESCE(p_actor_id, (SELECT auth.uid()));
BEGIN
  SELECT * INTO v_res
  FROM public.inventory_reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND: %', p_reservation_id;
  END IF;

  IF v_res.status <> 'active' THEN
    RAISE EXCEPTION 'RESERVATION_NOT_ACTIVE: reservation % is already %', p_reservation_id, v_res.status;
  END IF;

  SELECT * INTO v_inv
  FROM public.inventory
  WHERE variant_id = v_res.variant_id AND store_location_id = v_res.store_location_id
  FOR UPDATE;

  v_new_on_hand := v_inv.on_hand - v_res.quantity;
  v_new_reserved := v_inv.reserved - v_res.quantity;

  IF v_new_on_hand < 0 OR v_new_reserved < 0 THEN
    RAISE EXCEPTION 'INVENTORY_CORRUPTION: cannot consume reservation %', p_reservation_id;
  END IF;

  UPDATE public.inventory
  SET on_hand = v_new_on_hand, reserved = v_new_reserved
  WHERE id = v_inv.id;

  UPDATE public.inventory_reservations
  SET status = 'consumed'
  WHERE id = v_res.id;

  INSERT INTO public.stock_movements (
    variant_id, store_location_id, movement_type, affects_on_hand,
    quantity_delta, balance_after, reserved_after,
    reference_type, reference_id, reason, created_by
  ) VALUES (
    v_res.variant_id, v_res.store_location_id, 'SALE_ONLINE', true,
    -v_res.quantity, v_new_on_hand, v_new_reserved,
    'order', v_res.order_id, 'Verified online sale finalized', v_actor
  )
  RETURNING * INTO v_mov;

  RETURN v_mov;
END;
$$;

-- -----------------------------------------------------------------------------
-- Atomic RPC 5: process_return_inspection (QC Gate before restocking!)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_return_inspection(
  p_variant_id uuid,
  p_store_location_id uuid,
  p_quantity integer,
  p_outcome public.return_inspection_outcome,
  p_channel text, -- 'online' | 'offline'
  p_order_id uuid DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY: return quantity must be > 0';
  END IF;
  IF p_notes IS NULL OR trim(p_notes) = '' THEN
    RAISE EXCEPTION 'INSPECTION_NOTES_REQUIRED: document physical inspection findings';
  END IF;

  IF p_outcome = 'passed_restock' THEN
    RETURN public.record_stock_movement(
      p_variant_id,
      p_store_location_id,
      CASE WHEN p_channel = 'offline' THEN 'RETURN_OFFLINE'::public.movement_type
           ELSE 'RETURN_ONLINE'::public.movement_type END,
      p_quantity,
      'QC passed: ' || p_notes,
      NULL,
      'return_inspection',
      p_order_id,
      p_actor_id
    );
  ELSE
    -- Record damaged return audit trail WITHOUT increasing sellable on_hand
    RETURN public.record_stock_movement(
      p_variant_id,
      p_store_location_id,
      'DAMAGE_LOSS'::public.movement_type,
      0 - p_quantity,
      'Returned damaged (not restocked): ' || p_notes,
      NULL,
      'return_inspection_damaged',
      p_order_id,
      p_actor_id
    );
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- Atomic RPC 6: transfer_stock (Deadlock-safe paired TRANSFER_OUT + TRANSFER_IN)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.transfer_stock(
  p_variant_id uuid,
  p_from_location_id uuid,
  p_to_location_id uuid,
  p_quantity integer,
  p_reason text,
  p_actor_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_transfer_ref uuid := gen_random_uuid();
  v_from public.inventory;
  v_to public.inventory;
  v_first uuid;
  v_second uuid;
  v_actor uuid := COALESCE(p_actor_id, (SELECT auth.uid()));
BEGIN
  IF p_from_location_id = p_to_location_id THEN
    RAISE EXCEPTION 'INVALID_TRANSFER: source and destination must differ';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY: transfer quantity must be > 0';
  END IF;

  INSERT INTO public.inventory (variant_id, store_location_id, on_hand, reserved)
  VALUES (p_variant_id, p_from_location_id, 0, 0), (p_variant_id, p_to_location_id, 0, 0)
  ON CONFLICT (variant_id, store_location_id) DO NOTHING;

  -- Lock in deterministic UUID order to prevent deadlocks
  IF p_from_location_id < p_to_location_id THEN
    v_first := p_from_location_id; v_second := p_to_location_id;
  ELSE
    v_first := p_to_location_id; v_second := p_from_location_id;
  END IF;

  PERFORM 1 FROM public.inventory
    WHERE variant_id = p_variant_id AND store_location_id = v_first FOR UPDATE;
  PERFORM 1 FROM public.inventory
    WHERE variant_id = p_variant_id AND store_location_id = v_second FOR UPDATE;

  SELECT * INTO v_from FROM public.inventory
    WHERE variant_id = p_variant_id AND store_location_id = p_from_location_id;
  SELECT * INTO v_to FROM public.inventory
    WHERE variant_id = p_variant_id AND store_location_id = p_to_location_id;

  IF (v_from.on_hand - v_from.reserved) < p_quantity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: cannot transfer % from % (available %)',
      p_quantity, p_from_location_id, (v_from.on_hand - v_from.reserved);
  END IF;

  UPDATE public.inventory SET on_hand = v_from.on_hand - p_quantity WHERE id = v_from.id;
  UPDATE public.inventory SET on_hand = v_to.on_hand + p_quantity WHERE id = v_to.id;

  INSERT INTO public.stock_movements (
    variant_id, store_location_id, movement_type, affects_on_hand,
    quantity_delta, balance_after, reserved_after,
    reference_type, reference_id, reason, created_by
  ) VALUES
    (p_variant_id, p_from_location_id, 'TRANSFER_OUT', true, -p_quantity, v_from.on_hand - p_quantity, v_from.reserved, 'stock_transfer', v_transfer_ref, p_reason, v_actor),
    (p_variant_id, p_to_location_id, 'TRANSFER_IN', true, p_quantity, v_to.on_hand + p_quantity, v_to.reserved, 'stock_transfer', v_transfer_ref, p_reason, v_actor);

  RETURN v_transfer_ref;
END;
$$;

-- -----------------------------------------------------------------------------
-- Public Safe Availability RPC (returns bucketed labels, hides exact counts!)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_availability(p_variant_id uuid)
RETURNS TABLE (
  online_status text,
  in_store_status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH agg AS (
    SELECT
      COALESCE(SUM(CASE WHEN sl.accepts_online_fulfillment THEN (i.on_hand - i.reserved) ELSE 0 END), 0) AS online_avail,
      COALESCE(MAX(CASE WHEN sl.accepts_online_fulfillment THEN i.low_stock_threshold ELSE 0 END), 2) AS online_thresh,
      COALESCE(SUM(CASE WHEN sl.location_type IN ('PHYSICAL_STORE', 'HYBRID') THEN (i.on_hand - i.reserved) ELSE 0 END), 0) AS store_avail
    FROM public.inventory i
    JOIN public.store_locations sl ON sl.id = i.store_location_id AND sl.is_active = true
    WHERE i.variant_id = p_variant_id
  )
  SELECT
    CASE
      WHEN online_avail <= 0 THEN 'out_of_stock'
      WHEN online_avail <= online_thresh THEN 'low_stock'
      ELSE 'in_stock'
    END,
    CASE
      WHEN store_avail <= 0 THEN 'unavailable'
      ELSE 'available_in_store'
    END
  FROM agg;
$$;

-- Lock down privileged RPC execution!
REVOKE EXECUTE ON FUNCTION public.record_stock_movement(uuid, uuid, public.movement_type, integer, text, text, text, uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reserve_inventory_for_order(uuid, uuid, uuid, integer, integer, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.release_inventory_reservation(uuid, public.reservation_status, text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.consume_inventory_reservation(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.process_return_inspection(uuid, uuid, integer, public.return_inspection_outcome, text, uuid, text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.transfer_stock(uuid, uuid, uuid, integer, text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_public_availability(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.record_stock_movement(uuid, uuid, public.movement_type, integer, text, text, text, uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_inventory_for_order(uuid, uuid, uuid, integer, integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_inventory_reservation(uuid, public.reservation_status, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_inventory_reservation(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.process_return_inspection(uuid, uuid, integer, public.return_inspection_outcome, text, uuid, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.transfer_stock(uuid, uuid, uuid, integer, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_public_availability(uuid) TO anon, authenticated;
