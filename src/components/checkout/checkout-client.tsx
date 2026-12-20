'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { useUiPreviewStore } from '@/lib/store';
import { formatINR } from '@/lib/money';
import { INDIAN_STATES, indianAddressSchema } from '@/lib/validation/checkout';
import type { ValidatedCartSummary } from '@/types/catalog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CheckoutQuoteResponse {
  cart: ValidatedCartSummary;
  coupon: {
    applied: boolean;
    code: string | null;
    couponId: string | null;
    discountPaise: number;
    error: string | null;
  };
  shipping: {
    status: 'configured' | 'pending_client_config';
    shippingPaise: number;
    codAvailable: false;
    label: string;
    note: string;
  };
  tax: {
    status: 'configured' | 'pending_client_config';
    taxPaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    placeOfSupplyState: string | null;
    label: string;
    note: string;
  };
  payablePaise: number;
  platform: {
    supabaseConfigured: boolean;
    razorpayConfigured: boolean;
    razorpayMode: 'test' | 'live' | 'blocked';
    readyForLiveCheckout: boolean;
    reason: string | null;
  };
}

interface AddressFormState {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
}

const EMPTY_ADDRESS: AddressFormState = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: 'Maharashtra',
  pincode: '',
};

export interface CheckoutClientProps {
  isAuthenticated: boolean;
  userEmail: string | null;
  platformReady: boolean;
  razorpayMode: 'test' | 'live' | 'blocked';
  configReason: string | null;
}

interface RazorpayCheckoutInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

export function CheckoutClient({
  isAuthenticated,
  userEmail,
  platformReady,
  razorpayMode,
  configReason,
}: CheckoutClientProps) {
  const cartItems = useUiPreviewStore((s) => s.cartItems);
  const clearCart = useUiPreviewStore((s) => s.clearCart);

  const [checkoutMode, setCheckoutMode] = React.useState<'authenticated' | 'guest'>(
    isAuthenticated ? 'authenticated' : 'guest',
  );
  const [fulfillmentType, setFulfillmentType] = React.useState<'shipping' | 'store_pickup'>(
    'shipping',
  );
  const [email, setEmail] = React.useState(userEmail ?? '');
  const [phone, setPhone] = React.useState('');
  const [shippingAddress, setShippingAddress] =
    React.useState<AddressFormState>(EMPTY_ADDRESS);
  const [billingSame, setBillingSame] = React.useState(true);
  const [billingAddress, setBillingAddress] =
    React.useState<AddressFormState>(EMPTY_ADDRESS);
  const [giftNote, setGiftNote] = React.useState('');
  const [termsAccepted, setTermsAccepted] = React.useState(false);

  const [couponInput, setCouponInput] = React.useState('');
  const [appliedCoupon, setAppliedCoupon] = React.useState<string | undefined>(undefined);

  const [quote, setQuote] = React.useState<CheckoutQuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = React.useState(false);
  const [quoteError, setQuoteError] = React.useState<string | null>(null);

  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [submitState, setSubmitState] = React.useState<
    'idle' | 'submitting' | 'validated_offline' | 'error' | 'paid'
  >('idle');
  const [submitMessage, setSubmitMessage] = React.useState<string | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = React.useState<string | null>(
    null,
  );

  // Stable per-attempt idempotency key generated lazily on submit (React 19 purity safe)
  const idempotencyKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (cartItems.length === 0) return;
    const controller = new AbortController();
    let active = true;

    async function loadQuote() {
      try {
        const res = await fetch('/api/checkout/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cartItems,
            email: email || undefined,
            couponCode: appliedCoupon,
            shippingState: shippingAddress.state || undefined,
            fulfillmentType,
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Unable to refresh checkout summary.');
        const data = (await res.json()) as CheckoutQuoteResponse;
        if (active) {
          setQuote(data);
          setQuoteError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (active) setQuoteError('Could not validate cart pricing right now.');
      } finally {
        if (active) setQuoteLoading(false);
      }
    }

    void loadQuote();

    return () => {
      active = false;
      controller.abort();
    };
  }, [cartItems, appliedCoupon, shippingAddress.state, fulfillmentType, email]);

  const validateClientForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address for order confirmation.';
    }
    const normalizedPhone = phone.replace(/[\s-]/g, '');
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(normalizedPhone)) {
      errs.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    const shipRes = indianAddressSchema.safeParse({
      ...shippingAddress,
      phone: shippingAddress.phone || phone,
    });
    if (!shipRes.success) {
      for (const issue of shipRes.error.issues) {
        const key = `shipping.${issue.path.join('.')}`;
        errs[key] = issue.message;
      }
    }

    if (!billingSame) {
      const billRes = indianAddressSchema.safeParse({
        ...billingAddress,
        phone: billingAddress.phone || phone,
      });
      if (!billRes.success) {
        for (const issue of billRes.error.issues) {
          const key = `billing.${issue.path.join('.')}`;
          errs[key] = issue.message;
        }
      }
    }

    if (!termsAccepted) {
      errs.terms = 'Please acknowledge the terms and pending-policy notice to proceed.';
    }

    if (quote?.cart.hasBlockedItems) {
      errs.cart = 'Please remove unavailable sarees from your bag before checkout.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMessage(null);

    if (!validateClientForm()) {
      setSubmitState('error');
      setSubmitMessage('Please review the highlighted checkout fields.');
      return;
    }

    if (!platformReady) {
      setSubmitState('validated_offline');
      setSubmitMessage(
        'Your checkout details passed validation. Live order creation and payment remain disabled until Supabase and Razorpay Test Mode credentials are configured.',
      );
      return;
    }

    if (!idempotencyKeyRef.current) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
      idempotencyKeyRef.current = `rng_${rand}`;
    }

    setSubmitState('submitting');
    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: checkoutMode,
          email: email.trim(),
          phone: phone.trim(),
          items: cartItems,
          fulfillmentType,
          shippingAddress: {
            ...shippingAddress,
            phone: shippingAddress.phone || phone,
          },
          billingSameAsShipping: billingSame,
          billingAddress: billingSame
            ? undefined
            : { ...billingAddress, phone: billingAddress.phone || phone },
          couponCode: quote?.coupon.applied ? quote.coupon.code : undefined,
          giftNote: giftNote.trim(),
          idempotencyKey: idempotencyKeyRef.current,
          termsAccepted: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitState('error');
        setSubmitMessage(data.error ?? 'Could not initialize order.');
        return;
      }

      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Could not load Razorpay SDK.'));
          document.body.appendChild(script);
        });
      }

      if (!window.Razorpay) {
        throw new Error('Payment checkout window unavailable.');
      }

      const instance = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: 'RANGOLI',
        description: `Order ${data.orderNumber} (Test Mode)`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: shippingAddress.fullName,
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: { color: '#4B1023' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          if (verifyRes.ok) {
            clearCart();
            setConfirmedOrderNumber(data.orderNumber);
            setSubmitState('paid');
          } else {
            setSubmitState('error');
            setSubmitMessage(
              'Payment callback received, awaiting authoritative server/webhook verification.',
            );
          }
        },
      });
      instance.open();
      setSubmitState('idle');
    } catch {
      setSubmitState('error');
      setSubmitMessage('Unable to start checkout right now. No amount was charged.');
    }
  };

  if (submitState === 'paid' && confirmedOrderNumber) {
    return (
      <div className="mx-auto max-w-xl space-y-5 border border-border-warm bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" aria-hidden="true" />
        <h2 className="font-serif text-3xl text-charcoal">Order Verified</h2>
        <p className="text-sm text-umber">
          Order <strong className="font-mono text-charcoal">{confirmedOrderNumber}</strong>{' '}
          has been verified server-side.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/account/orders"
            className={cn(buttonVariants({ variant: 'primary' }))}
          >
            View Order History
          </Link>
          <Link href="/shop" className={cn(buttonVariants({ variant: 'outline' }))}>
            Continue Browsing
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="space-y-5 border border-border-warm bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-3xl text-charcoal">Your shopping bag is empty</h2>
        <p className="mx-auto max-w-md text-sm text-umber">
          Add a saree from the catalogue before proceeding to checkout.
        </p>
        <Link href="/shop" className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}>
          Explore Catalogue
        </Link>
      </div>
    );
  }

  const renderAddressFields = (
    prefix: 'shipping' | 'billing',
    value: AddressFormState,
    onChange: (next: AddressFormState) => void,
  ) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label
          htmlFor={`${prefix}-fullName`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          Full Name *
        </label>
        <input
          id={`${prefix}-fullName`}
          value={value.fullName}
          onChange={(e) => onChange({ ...value, fullName: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
        {formErrors[`${prefix}.fullName`] ? (
          <p className="mt-1 text-xs text-burgundy">{formErrors[`${prefix}.fullName`]}</p>
        ) : null}
      </div>

      <div className="sm:col-span-2">
        <label
          htmlFor={`${prefix}-line1`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          Address Line 1 *
        </label>
        <input
          id={`${prefix}-line1`}
          placeholder="House / flat no., building, street"
          value={value.addressLine1}
          onChange={(e) => onChange({ ...value, addressLine1: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
        {formErrors[`${prefix}.addressLine1`] ? (
          <p className="mt-1 text-xs text-burgundy">
            {formErrors[`${prefix}.addressLine1`]}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${prefix}-line2`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          Apartment / Area
        </label>
        <input
          id={`${prefix}-line2`}
          value={value.addressLine2}
          onChange={(e) => onChange({ ...value, addressLine2: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${prefix}-landmark`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          Landmark
        </label>
        <input
          id={`${prefix}-landmark`}
          value={value.landmark}
          onChange={(e) => onChange({ ...value, landmark: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${prefix}-city`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          City *
        </label>
        <input
          id={`${prefix}-city`}
          value={value.city}
          onChange={(e) => onChange({ ...value, city: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
        {formErrors[`${prefix}.city`] ? (
          <p className="mt-1 text-xs text-burgundy">{formErrors[`${prefix}.city`]}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${prefix}-state`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          State / UT *
        </label>
        <select
          id={`${prefix}-state`}
          value={value.state}
          onChange={(e) => onChange({ ...value, state: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        >
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor={`${prefix}-pincode`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          6-Digit PIN Code *
        </label>
        <input
          id={`${prefix}-pincode`}
          inputMode="numeric"
          maxLength={6}
          placeholder="400001"
          value={value.pincode}
          onChange={(e) =>
            onChange({ ...value, pincode: e.target.value.replace(/\D/g, '') })
          }
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
        {formErrors[`${prefix}.pincode`] ? (
          <p className="mt-1 text-xs text-burgundy">{formErrors[`${prefix}.pincode`]}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${prefix}-phone`}
          className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
        >
          Recipient Mobile
        </label>
        <input
          id={`${prefix}-phone`}
          inputMode="tel"
          placeholder="10-digit mobile (optional if same)"
          value={value.phone}
          onChange={(e) => onChange({ ...value, phone: e.target.value })}
          className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Honest Environment / Payment Mode Banner */}
      {!platformReady ? (
        <div
          role="status"
          data-slot="checkout-config-banner"
          className="flex items-start gap-3 border border-gold/60 bg-gold/10 px-4 py-3.5 text-xs leading-relaxed text-charcoal"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
          <div>
            <p className="font-medium uppercase tracking-[0.12em] text-burgundy">
              Test Mode Configuration Pending — No Orders or Payments Executed
            </p>
            <p className="mt-1 text-umber">
              {configReason ??
                'Supabase and Razorpay Test Mode credentials are not configured yet.'}{' '}
              You can verify checkout validation, address rules, and server-revalidated
              pricing below. Live payment mode stays disabled.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 border border-border-warm bg-white px-4 py-2.5 text-xs text-charcoal">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>
            Razorpay <strong>{razorpayMode.toUpperCase()}</strong> Mode active — HMAC-SHA256
            server verification &amp; webhook idempotency enabled.
          </span>
        </div>
      )}

      <form
        onSubmit={handleCheckoutSubmit}
        noValidate
        className="grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Left: Checkout Steps */}
        <div className="space-y-8 lg:col-span-7">
          {/* 1. Checkout Mode & Contact */}
          <section className="space-y-4 border border-border-warm bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl text-charcoal">1. Contact Details</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutMode('guest')}
                  className={cn(
                    'min-h-[36px] border px-3 text-[0.68rem] uppercase tracking-[0.12em] cursor-pointer',
                    checkoutMode === 'guest'
                      ? 'border-burgundy bg-burgundy text-ivory'
                      : 'border-border-warm bg-ivory text-charcoal',
                  )}
                >
                  Guest
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutMode('authenticated')}
                  className={cn(
                    'min-h-[36px] border px-3 text-[0.68rem] uppercase tracking-[0.12em] cursor-pointer',
                    checkoutMode === 'authenticated'
                      ? 'border-burgundy bg-burgundy text-ivory'
                      : 'border-border-warm bg-ivory text-charcoal',
                  )}
                >
                  Account
                </button>
              </div>
            </div>

            {checkoutMode === 'authenticated' && !isAuthenticated ? (
              <div className="border border-border-subtle bg-ivory p-3.5 text-xs text-umber">
                Sign in via{' '}
                <Link href="/account" className="text-burgundy underline">
                  My Account
                </Link>{' '}
                to attach this order to your customer order history, or continue as Guest.
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-email"
                  className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
                >
                  Email Address *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                />
                {formErrors.email ? (
                  <p className="mt-1 text-xs text-burgundy">{formErrors.email}</p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
                >
                  Mobile Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="min-h-[44px] w-full border border-border-warm bg-white px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                />
                {formErrors.phone ? (
                  <p className="mt-1 text-xs text-burgundy">{formErrors.phone}</p>
                ) : null}
              </div>
            </div>
          </section>

          {/* 2. Fulfillment & Delivery Address */}
          <section className="space-y-5 border border-border-warm bg-white p-6">
            <h2 className="font-serif text-2xl text-charcoal">
              2. Fulfillment &amp; Address
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFulfillmentType('shipping')}
                aria-pressed={fulfillmentType === 'shipping'}
                className={cn(
                  'flex items-start gap-3 border p-4 text-left text-xs transition-colors cursor-pointer',
                  fulfillmentType === 'shipping'
                    ? 'border-burgundy bg-burgundy/5'
                    : 'border-border-warm bg-ivory',
                )}
              >
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-medium uppercase tracking-[0.12em] text-charcoal">
                    Delivery
                  </p>
                  <p className="mt-0.5 text-umber">
                    Fees &amp; courier SLA pending client confirmation
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('store_pickup')}
                aria-pressed={fulfillmentType === 'store_pickup'}
                className={cn(
                  'flex items-start gap-3 border p-4 text-left text-xs transition-colors cursor-pointer',
                  fulfillmentType === 'store_pickup'
                    ? 'border-burgundy bg-burgundy/5'
                    : 'border-border-warm bg-ivory',
                )}
              >
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-medium uppercase tracking-[0.12em] text-charcoal">
                    Store Pickup
                  </p>
                  <p className="mt-0.5 text-umber">
                    Address &amp; hours pending client input
                  </p>
                </div>
              </button>
            </div>

            {renderAddressFields('shipping', shippingAddress, setShippingAddress)}

            <div className="border-t border-border-subtle pt-4">
              <label className="flex min-h-[36px] items-center gap-2.5 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={billingSame}
                  onChange={(e) => setBillingSame(e.target.checked)}
                  className="h-4 w-4 accent-burgundy"
                />
                <span>Billing address is the same as delivery address</span>
              </label>

              {!billingSame ? (
                <div className="mt-4 space-y-3 border-t border-border-subtle pt-4">
                  <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-charcoal">
                    Billing Address
                  </h3>
                  {renderAddressFields('billing', billingAddress, setBillingAddress)}
                </div>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="gift-note"
                className="mb-1.5 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
              >
                Optional Gift Note
              </label>
              <textarea
                id="gift-note"
                rows={2}
                maxLength={250}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Optional note for gifting (max 250 chars)"
                className="w-full border border-border-warm bg-white px-3 py-2 text-sm text-charcoal focus:border-burgundy focus:outline-none"
              />
            </div>
          </section>

          {/* 3. Payment Method & Terms */}
          <section className="space-y-4 border border-border-warm bg-white p-6">
            <h2 className="font-serif text-2xl text-charcoal">3. Payment &amp; Policy</h2>

            <div className="flex items-start gap-3 border border-border-warm bg-ivory p-4 text-xs">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium uppercase tracking-[0.12em] text-charcoal">
                  Razorpay Online Payment (UPI / Cards / Netbanking — Test Mode Default)
                </p>
                <p className="text-umber">
                  All amounts are calculated and HMAC-verified server-side. Cash on
                  Delivery (COD) availability is <strong>not assumed</strong> and stays
                  disabled until approved by the client.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-umber cursor-pointer">
              <input
                id="terms-accepted"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-burgundy"
              />
              <span>
                I acknowledge that shipping rates, GST breakdowns, COD availability, and
                return/exchange policies remain pending final client &amp; legal approval.
              </span>
            </label>
            {formErrors.terms ? (
              <p className="text-xs text-burgundy">{formErrors.terms}</p>
            ) : null}
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-[calc(var(--header-height)+1.5rem)] space-y-5 border border-border-warm bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-2xl text-charcoal">Order Summary</h2>
              {quote?.cart.source === 'preview' ? (
                <Badge variant="neutral">Sample Data</Badge>
              ) : null}
            </div>

            {quoteLoading && !quote ? (
              <div className="flex items-center gap-2 py-8 text-xs text-umber">
                <Loader2 className="h-4 w-4 animate-spin text-burgundy" aria-hidden="true" />
                <span>Revalidating items &amp; INR prices...</span>
              </div>
            ) : quoteError ? (
              <p className="text-xs text-burgundy">{quoteError}</p>
            ) : quote ? (
              <>
                {quote.cart.hasBlockedItems ? (
                  <div className="border border-burgundy/30 bg-burgundy/5 p-3 text-xs text-burgundy">
                    One or more sarees in your bag are out of stock.{' '}
                    <Link href="/cart" className="underline">
                      Return to bag
                    </Link>{' '}
                    to remove unavailable items.
                  </div>
                ) : null}

                <ul className="divide-y divide-border-subtle border-y border-border-subtle">
                  {quote.cart.lines.map((line) => (
                    <li key={line.variantId} className="flex gap-3 py-3">
                      <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden border border-border-subtle bg-beige">
                        <Image
                          src={line.imageUrl}
                          alt={line.imageAlt}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="truncate font-serif text-sm text-charcoal">
                          {line.productName}
                        </p>
                        <p className="text-umber">
                          {line.colorName} · Qty {line.allowedQuantity}
                        </p>
                        {line.adjustmentReason ? (
                          <p className="mt-0.5 text-burgundy">{line.adjustmentReason}</p>
                        ) : null}
                      </div>
                      <p className="tabular-price shrink-0 text-xs font-medium text-charcoal">
                        {formatINR(line.lineSubtotalPaise)}
                      </p>
                    </li>
                  ))}
                </ul>

                {/* Coupon */}
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <label htmlFor="coupon-code" className="sr-only">
                      Coupon code
                    </label>
                    <input
                      id="coupon-code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (optional)"
                      className="min-h-[42px] min-w-0 flex-1 border border-border-warm bg-ivory px-3 text-xs uppercase tracking-[0.1em] text-charcoal focus:border-burgundy focus:outline-none"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => setAppliedCoupon(couponInput.trim() || undefined)}
                    >
                      Apply
                    </Button>
                  </div>
                  {quote.coupon.error ? (
                    <p className="text-xs text-burgundy">{quote.coupon.error}</p>
                  ) : quote.coupon.applied ? (
                    <p className="text-xs text-emerald-700">
                      Coupon {quote.coupon.code} applied (-
                      {formatINR(quote.coupon.discountPaise)})
                    </p>
                  ) : null}
                </div>

                {/* Totals Breakdown */}
                <dl className="space-y-2.5 border-t border-border-subtle pt-4 text-xs">
                  <div className="flex justify-between text-umber">
                    <dt>Subtotal</dt>
                    <dd className="tabular-price text-charcoal">
                      {formatINR(quote.cart.subtotalPaise)}
                    </dd>
                  </div>
                  {quote.coupon.discountPaise > 0 ? (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Coupon Discount</dt>
                      <dd className="tabular-price">
                        -{formatINR(quote.coupon.discountPaise)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4 text-umber">
                    <dt>Shipping</dt>
                    <dd className="text-right">
                      {quote.shipping.status === 'pending_client_config' ? (
                        <span className="text-gold-ink">Pending client policy</span>
                      ) : (
                        formatINR(quote.shipping.shippingPaise)
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 text-umber">
                    <dt>GST / Tax</dt>
                    <dd className="text-right">
                      {quote.tax.status === 'pending_client_config' ? (
                        <span className="text-gold-ink">Pending CA verification</span>
                      ) : (
                        formatINR(quote.tax.taxPaise)
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-border-warm pt-3 font-medium text-charcoal">
                    <dt className="text-sm">
                      {quote.shipping.status === 'pending_client_config' ||
                      quote.tax.status === 'pending_client_config'
                        ? 'Estimated Base Total'
                        : 'Total Payable'}
                    </dt>
                    <dd
                      data-testid="checkout-total"
                      className="tabular-price font-serif text-2xl"
                    >
                      {formatINR(quote.payablePaise)}
                    </dd>
                  </div>
                </dl>

                <p className="text-[0.68rem] leading-relaxed text-umber">
                  {quote.tax.note} {quote.shipping.note}
                </p>
              </>
            ) : null}

            {submitMessage ? (
              <div
                role="alert"
                data-testid="checkout-feedback"
                className={cn(
                  'border px-3.5 py-3 text-xs leading-relaxed',
                  submitState === 'validated_offline'
                    ? 'border-gold/60 bg-gold/10 text-charcoal'
                    : 'border-burgundy/35 bg-burgundy/5 text-burgundy',
                )}
              >
                {submitMessage}
              </div>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitState === 'submitting' || Boolean(quote?.cart.hasBlockedItems)}
              className="whitespace-normal text-center leading-tight"
            >
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {submitState === 'submitting'
                  ? 'Creating Order...'
                  : platformReady
                    ? 'Pay with Razorpay (Test Mode)'
                    : 'Validate Checkout Details'}
              </span>
            </Button>

            <p className="text-center text-[0.68rem] text-umber">
              Prices, stock reservations &amp; signatures are verified strictly on the
              server.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
