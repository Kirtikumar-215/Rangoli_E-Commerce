-- =============================================================================
-- RANGOLI Migration 0001: Extensions & Enum Types
-- Phase 3 — Supabase Database Foundation
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Product & Media
CREATE TYPE public.product_status AS ENUM ('draft', 'active', 'archived');
CREATE TYPE public.image_shot_type AS ENUM (
  'full_drape', 'pallu', 'border', 'blouse', 'macro', 'detail', 'model'
);

-- Store Locations & Appointments
CREATE TYPE public.store_location_type AS ENUM (
  'ONLINE_WAREHOUSE', 'PHYSICAL_STORE', 'HYBRID'
);
CREATE TYPE public.appointment_status AS ENUM (
  'requested', 'confirmed', 'completed', 'cancelled'
);

-- Inventory & Ledger
CREATE TYPE public.movement_type AS ENUM (
  'PURCHASE_IN',
  'SALE_ONLINE',
  'SALE_OFFLINE',
  'RESERVE',
  'RELEASE',
  'RETURN_ONLINE',
  'RETURN_OFFLINE',
  'TRANSFER_IN',
  'TRANSFER_OUT',
  'DAMAGE_LOSS',
  'ADJUSTMENT_GAIN',
  'ADJUSTMENT_LOSS'
);
CREATE TYPE public.reservation_status AS ENUM (
  'active', 'consumed', 'released', 'expired'
);
CREATE TYPE public.return_inspection_outcome AS ENUM (
  'passed_restock', 'damaged_no_restock'
);

-- Orders, Payments & Promotions
CREATE TYPE public.fulfillment_type AS ENUM ('shipping', 'store_pickup');
CREATE TYPE public.order_status AS ENUM (
  'pending_payment',
  'paid',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'payment_failed',
  'cancelled',
  'return_requested',
  'returned',
  'refunded'
);
CREATE TYPE public.payment_status AS ENUM (
  'created', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded'
);
CREATE TYPE public.refund_status AS ENUM ('pending', 'processed', 'failed');
CREATE TYPE public.webhook_event_status AS ENUM (
  'received', 'processing', 'processed', 'failed'
);
CREATE TYPE public.discount_type AS ENUM ('percent', 'flat_paise');
CREATE TYPE public.coupon_redemption_status AS ENUM ('held', 'redeemed', 'released');
CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;
