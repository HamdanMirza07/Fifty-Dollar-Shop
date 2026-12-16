import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCart, type OrderReceipt } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { ProductImage } from '../components/ProductImage';
import { OrderSlip } from '../components/OrderSlip';
import { parseMetaCheckoutQuery } from '../utils/metaCheckout';

const COUNTRY_OPTIONS = [
  { code: 'US', label: 'United States (US)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'DE', label: 'Germany (DE)' },
  { code: 'FR', label: 'France (FR)' },
];

function createCheckoutIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fds-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutPage() {
  const location = useLocation();
  const {
    products,
    catalogLoading,
    storeSettings,
    gatewayStatus,
    isAdminAuthenticated,
    refreshOrders,
  } = useStore();
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    setCartItemsBulk,
    addToCart,
    subtotal,
    shippingFee,
    total,
    totalSavings,
    freeShippingThreshold,
    lastOrder,
    setLastOrder,
    formatPrice,
  } = useCart();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [formError, setFormError] = useState('');
  const [cancelledNotice, setCancelledNotice] = useState(false);

  const idempotencyKeyRef = useRef<string>(createCheckoutIdempotencyKey());
  const cartSignature = useMemo(
    () => items.map((i) => `${i.productId}:${i.variantId}:${i.quantity}`).join('|'),
    [items]
  );
  const lastSignatureRef = useRef<string>(cartSignature);

  useEffect(() => {
    if (lastSignatureRef.current !== cartSignature) {
      lastSignatureRef.current = cartSignature;
      idempotencyKeyRef.current = createCheckoutIdempotencyKey();
    }
  }, [cartSignature]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('checkout') === 'cancelled') {
      setCancelledNotice(true);
      window.history.replaceState({}, '', location.pathname);
    }
  }, [location.pathname, location.search]);

  const parsedMeta = useMemo(
    () => parseMetaCheckoutQuery(location.search, products),
    [location.search, products]
  );

  const hydratedSearchRef = useRef<string | null>(null);

  useEffect(() => {
    if (!parsedMeta.hasMetaParams) return;
    if (catalogLoading && products.length === 0) return;
    if (parsedMeta.matched.length === 0) return;

    const hydrationKey = `${location.search}::${parsedMeta.matched
      .map((m) => `${m.product.id}:${m.variantId ?? 'default'}:${m.quantity}`)
      .join(',')}`;

    if (hydratedSearchRef.current === hydrationKey) return;
    hydratedSearchRef.current = hydrationKey;
    setCartItemsBulk(
      parsedMeta.matched.map((entry) => ({
        product: entry.product,
        quantity: entry.quantity,
        variantId: entry.variantId,
      }))
    );
  }, [
    parsedMeta,
    catalogLoading,
    products.length,
    location.search,
    setCartItemsBulk,
  ]);

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(1, subtotal / Math.max(1, freeShippingThreshold));

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingOrder || items.length === 0) return;

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !stateCode.trim() ||
      !postalCode.trim() ||
      !country.trim()
    ) {
      setFormError('Please complete all required billing, shipping, and contact fields.');
      return;
    }

    setSubmittingOrder(true);
    setFormError('');
    setCancelledNotice(false);

    try {
      const response = await fetch('/api/checkout/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          customerName: `${firstName.trim()} ${lastName.trim()}`.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          state: stateCode.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          paymentMethod: 'Stripe',
          idempotencyKey: idempotencyKeyRef.current,
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            variantName: item.variantName,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        mode?: 'stripe';
        checkoutUrl?: string;
        order?: OrderReceipt;
      };

      if (!response.ok || !data.ok || !data.order) {
        setFormError(data.error ?? 'Unable to create order right now. Please try again.');
        return;
      }

      if (isAdminAuthenticated) {
        void refreshOrders();
      }

      if (data.checkoutUrl) {
        // Keep bag items intact until Stripe payment completes and returns verified
        window.location.assign(data.checkoutUrl);
        return;
      }

      setLastOrder(data.order);
      clearCart();
      idempotencyKeyRef.current = createCheckoutIdempotencyKey();
      setFormError('');
    } catch {
      setFormError('Network error while connecting to secure checkout server.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Header Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0047B3] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Studio Catalog</span>
          </Link>
          <h1 className="mt-2 font-display text-2xl font-light tracking-tight text-slate-950 sm:text-3xl">
            {lastOrder ? 'Order Confirmed' : 'Secure Stripe Checkout'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Every edition is flat-priced at {formatPrice(50)}. Server-verified pricing and encrypted card payment via Stripe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {parsedMeta.hasMetaParams && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#0047B3]/25 bg-[#EEF4FF] px-3 py-1.5 font-mono text-[11px] font-bold text-[#0047B3]">
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Meta Shop Checkout</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-800">
            <Lock className="h-3.5 w-3.5" />
            <span>256-Bit SSL Encrypted</span>
          </span>
        </div>
      </div>

      {/* Warning if some Meta product IDs did not match */}
      {parsedMeta.hasMetaParams && parsedMeta.unmatchedTokens.length > 0 && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">Some catalog IDs from the checkout link were unavailable:</p>
            <p className="mt-0.5 font-mono text-[11px]">
              {parsedMeta.unmatchedTokens.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Payment Cancelled Notice */}
      {cancelledNotice && !lastOrder && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">Stripe payment was cancelled before completion.</p>
            <p className="mt-0.5">
              Your items are still saved in your bag below—your card has not been charged.
            </p>
          </div>
        </div>
      )}

      {/* Order Confirmation State */}
      {lastOrder ? (
        <div className="mx-auto max-w-2xl space-y-6">
          <OrderSlip
            order={lastOrder}
            storeSettings={storeSettings}
            formatPrice={formatPrice}
          />

          <div className="flex flex-wrap justify-end gap-3">
            <Link
              to="/shop"
              onClick={() => setLastOrder(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0047B3] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#00358A]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      ) : catalogLoading && products.length === 0 && parsedMeta.hasMetaParams ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center">
          <RefreshCw className="h-7 w-7 animate-spin text-[#0047B3]" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-950">
            Loading Meta Shop Products...
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Verifying product IDs against the live catalog before checkout.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-slate-950">
            Your checkout bag is empty
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Add any curated {formatPrice(50)} studio edition from our catalog or open this page with Meta&rsquo;s{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              ?products=SKU:QTY
            </code>{' '}
            format.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0047B3] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#00358A]"
          >
            Browse the Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Shipping & Payment Form */}
          <div className="lg:col-span-7">
            <form
              id="page-checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  1. Billing &amp; Shipping Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Orders dispatch within 24 hours with full tracking confirmation.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-first-name" className="block text-xs font-semibold text-slate-700">
                    First Name *
                  </label>
                  <input
                    id="chk-first-name"
                    type="text"
                    required
                    maxLength={60}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Jordan"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-last-name" className="block text-xs font-semibold text-slate-700">
                    Last Name *
                  </label>
                  <input
                    id="chk-last-name"
                    type="text"
                    required
                    maxLength={60}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Miller"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-email" className="block text-xs font-semibold text-slate-700">
                    Email *
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-address" className="block text-xs font-semibold text-slate-700">
                  Delivery Street Address *
                </label>
                <input
                  id="chk-address"
                  type="text"
                  required
                  maxLength={180}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="420 Mercer Street, Apt 4B"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-slate-700">
                    City *
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="New York"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-state" className="block text-xs font-semibold text-slate-700">
                    State / Province *
                  </label>
                  <input
                    id="chk-state"
                    type="text"
                    required
                    maxLength={60}
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    placeholder="NY"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-postal" className="block text-xs font-semibold text-slate-700">
                    ZIP / Postal Code *
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    required
                    maxLength={30}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="10013"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-country" className="block text-xs font-semibold text-slate-700">
                    Country *
                  </label>
                  <select
                    id="chk-country"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                  >
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Method (Stripe Only) */}
              <div className="border-t border-slate-200 pt-6">
                <h2 className="font-display text-lg font-bold text-slate-950">
                  2. Card Payment (Stripe Checkout)
                </h2>

                <div className="mt-3 rounded-2xl border border-[#0047B3]/35 bg-[#EEF4FF]/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0047B3] text-white">
                        <CreditCard className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {storeSettings.cardProviderLabel}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {gatewayStatus.stripeConfigured
                            ? 'Pay safely with Visa, Mastercard, American Express, Apple Pay, or Google Pay on Stripe’s encrypted checkout page.'
                            : 'Stripe Checkout gateway (card payments) will open immediately once STRIPE_SECRET_KEY is active on the server.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingOrder}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0047B3] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {submittingOrder
                    ? 'Creating Order & Opening Stripe...'
                    : `Pay with Card via Stripe · ${formatPrice(total)}`}
                </span>
              </button>
            </form>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                {totalSavings > 0 && (
                  <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                    Save {formatPrice(totalSavings, { compact: true })}
                  </span>
                )}
              </div>

              {/* Free Shipping Meter */}
              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <Truck className="h-4 w-4 shrink-0 text-[#0047B3]" />
                  {remainingForFreeShipping === 0 ? (
                    <span>Complimentary express shipping unlocked.</span>
                  ) : (
                    <span>
                      Add{' '}
                      <span className="font-mono font-semibold text-slate-950 tabular-nums">
                        {formatPrice(remainingForFreeShipping)}
                      </span>{' '}
                      more for free express shipping.
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-[#0047B3] transition-all duration-300"
                    style={{ width: `${Math.round(freeShippingProgress * 100)}%` }}
                  />
                </div>
              </div>

              {parsedMeta.coupon && (
                <div className="mt-3 rounded-xl border border-[#0047B3]/20 bg-[#EEF4FF] px-3 py-2 text-xs text-[#0047B3]">
                  Meta Promo Ref: <span className="font-mono font-bold">{parsedMeta.coupon}</span>
                </div>
              )}

              <ul className="mt-4 divide-y divide-slate-200">
                {items.map((item) => {
                  const fullProd = productById.get(item.productId);
                  return (
                    <li
                      key={`${item.productId}-${item.variantId}`}
                      className="flex gap-3.5 py-4"
                    >
                      <Link
                        to={`/product/${item.slug}`}
                        className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                      >
                        <ProductImage
                          src={item.image}
                          alt={item.name}
                          title={item.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              to={`/product/${item.slug}`}
                              className="block truncate font-display text-sm font-semibold text-slate-950 hover:text-[#0047B3]"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                              {item.sku} · {item.variantName}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold text-slate-950 tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>

                        {fullProd && fullProd.variants.length > 1 && (
                          <div className="mt-2">
                            <select
                              aria-label={`Select variant for ${item.name}`}
                              value={item.variantId}
                              onChange={(e) => {
                                const nextVarId = e.target.value;
                                if (nextVarId === item.variantId) return;
                                removeItem(item.productId, item.variantId);
                                addToCart(fullProd, nextVarId, item.quantity, false);
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-800 focus:border-[#0047B3] focus:outline-none"
                            >
                              {fullProd.variants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity - 1)
                              }
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-100"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-medium text-slate-950 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity + 1)
                              }
                              aria-label={`Increase quantity of ${item.name}`}
                              className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-100"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-semibold text-slate-950 tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Express Shipping</span>
                  <span className="font-mono font-semibold text-slate-950 tabular-nums">
                    {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-950">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatPrice(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
