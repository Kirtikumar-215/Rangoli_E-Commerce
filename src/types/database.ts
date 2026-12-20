export type AppRole =
  | 'customer'
  | 'store_staff'
  | 'inventory_manager'
  | 'admin'
  | 'super_admin';

export type ProductStatus = 'draft' | 'active' | 'archived';

export type ImageShotType =
  | 'full_drape'
  | 'pallu'
  | 'border'
  | 'blouse'
  | 'macro'
  | 'detail'
  | 'model';

export type StoreLocationType = 'ONLINE_WAREHOUSE' | 'PHYSICAL_STORE' | 'HYBRID';

export type MovementType =
  | 'PURCHASE_IN'
  | 'SALE_ONLINE'
  | 'SALE_OFFLINE'
  | 'RESERVE'
  | 'RELEASE'
  | 'RETURN_ONLINE'
  | 'RETURN_OFFLINE'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'DAMAGE_LOSS'
  | 'ADJUSTMENT_GAIN'
  | 'ADJUSTMENT_LOSS';

export type ReservationStatus = 'active' | 'consumed' | 'released' | 'expired';

export type ReturnInspectionOutcome = 'passed_restock' | 'damaged_no_restock';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  is_active: boolean;
  privacy_consent_at: string | null;
  consent_version: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  eyebrow: string | null;
  description: string | null;
  banner_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface ProductRow {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  description: string | null;
  weave_story: string | null;
  fabric: string | null;
  weave_type: string | null;
  origin_region: string | null;
  zari_type: string | null;
  motif: string | null;
  border_details: string | null;
  pallu_details: string | null;
  length_meters: number | null;
  blouse_included: boolean;
  blouse_notes: string | null;
  pre_stitched: boolean;
  weight_class: string | null;
  translucency: string | null;
  care_instructions: string | null;
  authenticity_note: string | null;
  hsn_code: string | null;
  gst_rate_bps: number | null;
  has_3d: boolean;
  glb_url: string | null;
  glb_mobile_url: string | null;
  poster_3d_url: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantPublicRow {
  id: string;
  product_id: string;
  sku: string;
  color_name: string;
  color_hex: string | null;
  finish_label: string | null;
  mrp_paise: number;
  price_paise: number;
  weight_grams: number | null;
  is_unique_piece: boolean;
  is_active: boolean;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_path: string;
  alt_text: string;
  shot_type: ImageShotType;
  sort_order: number;
  is_primary: boolean;
  verified_authentic: boolean;
}

export interface StockMovementRow {
  id: string;
  variant_id: string;
  store_location_id: string;
  movement_type: MovementType;
  affects_on_hand: boolean;
  quantity_delta: number;
  balance_after: number;
  reserved_after: number;
  reference_type: string | null;
  reference_id: string | null;
  external_bill_ref: string | null;
  reason: string | null;
  created_by: string | null;
  created_at: string;
}

export interface InventoryReservationRow {
  id: string;
  order_id: string;
  variant_id: string;
  store_location_id: string;
  quantity: number;
  status: ReservationStatus;
  expires_at: string;
  created_at: string;
}

export interface PublicAvailability {
  online_status: 'in_stock' | 'low_stock' | 'out_of_stock';
  in_store_status: 'available_in_store' | 'unavailable';
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'payment_failed'
  | 'cancelled'
  | 'return_requested'
  | 'returned'
  | 'refunded';

export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type RefundStatus = 'pending' | 'processed' | 'failed';
export type WebhookEventStatus = 'received' | 'processing' | 'processed' | 'failed';
export type FulfillmentType = 'shipping' | 'store_pickup';

export interface AddressSnapshot {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface AddressRow {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'flat_paise';
  discount_value: number;
  max_discount_paise: number | null;
  min_order_paise: number;
  max_uses_total: number | null;
  max_uses_per_user: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

export interface OrderRow {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  coupon_id: string | null;
  fulfill_location_id: string | null;
  fulfillment_type: FulfillmentType;
  status: OrderStatus;
  currency: 'INR';
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  tax_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  total_paise: number;
  shipping_address_snapshot: AddressSnapshot;
  billing_address_snapshot: AddressSnapshot;
  place_of_supply_state: string | null;
  invoice_number: string | null;
  idempotency_key: string | null;
  gift_note: string | null;
  placed_at: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  variant_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  color_snapshot: string | null;
  hsn_code_snapshot: string | null;
  gst_rate_bps_snapshot: number | null;
  quantity: number;
  unit_price_paise: number;
  discount_paise: number;
  tax_paise: number;
  line_total_paise: number;
}

export interface PaymentRow {
  id: string;
  order_id: string;
  provider: string;
  provider_order_id: string;
  provider_payment_id: string | null;
  method: string | null;
  status: PaymentStatus;
  amount_paise: number;
  refunded_paise: number;
  currency: 'INR';
  signature_verified: boolean;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface RefundRow {
  id: string;
  payment_id: string;
  order_id: string;
  provider_refund_id: string | null;
  amount_paise: number;
  reason: string;
  status: RefundStatus;
  initiated_by: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface WebhookEventRow {
  id: string;
  provider: string;
  event_id: string;
  event_type: string;
  signature_valid: boolean;
  status: WebhookEventStatus;
  attempts: number;
  processed_at: string | null;
  error_summary: string | null;
  created_at: string;
}

export interface ShipmentEventRow {
  id: string;
  order_id: string;
  courier_name: string | null;
  awb_number: string | null;
  status: string;
  location: string | null;
  occurred_at: string;
}
