import { z } from 'zod';

/**
 * Indian states & union territories (ISO / GST codes) for place-of-supply validation.
 */
export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Lakshadweep',
] as const;

export const indianAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine(
      (v) => /^(?:\+91)?[6-9]\d{9}$/.test(v),
      'Enter a valid 10-digit Indian mobile number',
    ),
  addressLine1: z.string().trim().min(5, 'Street / house address is required').max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal('')),
  landmark: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.enum(INDIAN_STATES, { message: 'Select a valid Indian state or UT' }),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code'),
});

export type IndianAddressInput = z.infer<typeof indianAddressSchema>;

export const checkoutItemRefSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  productSlug: z.string().trim().min(1).max(160),
  variantId: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(20),
});

export const checkoutPreviewSchema = z.object({
  items: z.array(checkoutItemRefSchema).min(1, 'Your bag is empty').max(50),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .transform((v) => (v ? v.toUpperCase() : undefined))
    .optional(),
  shippingState: z.enum(INDIAN_STATES).optional(),
  fulfillmentType: z.enum(['shipping', 'store_pickup']).default('shipping'),
});

export const createOrderSchema = z.object({
  mode: z.enum(['guest', 'authenticated']),
  email: z.string().trim().email('Valid email address is required').max(160),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine(
      (v) => /^(?:\+91)?[6-9]\d{9}$/.test(v),
      'Enter a valid 10-digit Indian mobile number',
    ),
  items: z.array(checkoutItemRefSchema).min(1, 'Your bag is empty').max(50),
  fulfillmentType: z.enum(['shipping', 'store_pickup']).default('shipping'),
  shippingAddress: indianAddressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: indianAddressSchema.optional(),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .transform((v) => (v ? v.toUpperCase() : undefined))
    .optional(),
  giftNote: z.string().trim().max(250).optional().or(z.literal('')),
  idempotencyKey: z
    .string()
    .trim()
    .min(16, 'Idempotency key is required')
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid idempotency key format'),
  termsAccepted: z.literal(true, {
    message: 'You must acknowledge the terms and pending-policy notice to proceed',
  }),
}).refine(
  (data) => data.billingSameAsShipping || Boolean(data.billingAddress),
  {
    message: 'Billing address is required when different from shipping address',
    path: ['billingAddress'],
  },
);

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const verifyPaymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  razorpayOrderId: z.string().trim().min(5).max(100),
  razorpayPaymentId: z.string().trim().min(5).max(100),
  razorpaySignature: z.string().trim().min(16).max(256),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a brief cancellation reason').max(300),
});

export const initiateRefundSchema = z.object({
  orderId: z.string().uuid(),
  paymentId: z.string().uuid(),
  amountPaise: z.number().int().positive(),
  reason: z.string().trim().min(5).max(300),
});
