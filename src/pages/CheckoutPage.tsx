import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore, type PaymentMethodOption } from '../context/StoreContext';
import { ProductImage } from '../components/ProductImage';
import { parseMetaCheckoutQuery } from '../utils/metaCheckout';

export function CheckoutPage() {
  const location = useLocation();
  const { products, catalogLoading, storeSettings, gatewayStatus } = useStore();
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    setCartItemsBulk,
    subtotal,
    shippingFee,
    total,
    totalSavings,
    freeShippingThreshold,
    lastOrder,
    setLastOrder,
    formatPrice,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>(
    storeSettings.acceptedPaymentMethods[0] ?? 'Stripe'
  );
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [formError, setFormError] = useState('');

  const parsedMeta = useMemo(
    () => parseMetaCheckoutQuery(location.search, products),
    [location.search, products]
  );

  const hydratedSearchRef = useRef<string | null>(null);

  useEffect(() => {
    if (!storeSettings.acceptedPaymentMethods.includes(paymentMethod)) {
      setPaymentMethod(storeSettings.acceptedPaymentMethods[0] ?? 'Stripe');
    }
  }, [storeSettings.acceptedPaymentMethods, paymentMethod]);

  useEffect(() => {
    if (!parsedMeta.hasMetaParams) return;
    if (catalogLoading && products.length === 0) return;
    if (parsedMeta.matched.length === 0) return;

    const hydrationKey = `${location.search}::${parsedMeta.matched
      .map((m) => `${m.product.id}:${m.quantity}`)
      .join(',')}`;

    if (hydratedSearchRef.current === hydrationKey) return;
    hydratedSearchRef.current = hydrationKey;
    setCartItemsBulk(
      parsedMeta.matched.map((entry) => ({
        product: entry.product,
        quantity: entry.quantity,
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

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingOrder || items.length === 0) return;

    if (
      !customerName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setFormError('Please complete all required shipping and contact fields.');
      return;
    }

    setSubmittingOrder(true);
    setFormError('');

    try {
      const response = await fetch('/api/checkout/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          paymentMethod,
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
        mode?: 'stripe' | 'stripe-link' | 'studio-verified';
        checkoutUrl?: string;
        order?: {
          orderNumber: string;
          placedAt: string;
          customerName: string;
          email: string;
          addressSummary: string;
          paymentMethod: PaymentMethodOption;
          paymentStatus?: 'Paid' | 'Cash on Delivery' | 'Awaiting Transfer' | 'Pending Stripe';
          items: typeof items;
          subtotal: number;
          shippingFee: number;
          total: number;
        };
      };

      if (!response.ok || !data.ok || !data.order) {
        setFormError(data.error ?? 'Unable to verify checkout right now.');
        return;
      }

      if ((data.mode === 'stripe' || data.mode === 'stripe-link') && data.checkoutUrl) {
        clearCart();
        window.location.assign(data.checkoutUrl);
        return;
      }

      setLastOrder(data.order);
      clearCart();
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
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {lastOrder ? 'Order Confirmed' : 'Secure Studio Checkout'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Every edition is flat-priced at {formatPrice(50)}. Server-verified pricing and encrypted order submission.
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
            <span>SSL Verified</span>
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

      {/* Order Confirmation State */}
      {lastOrder ? (
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Order {lastOrder.orderNumber}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-950">
                Thank you, {lastOrder.customerName}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Confirmation details queued for{' '}
                <span className="font-medium text-slate-900">{lastOrder.email}</span>. Shipping to{' '}
                {lastOrder.addressSummary}.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Verified Order Receipt
            </h3>
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/60">
              {lastOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-950">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.variantName} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-950 tabular-nums">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="space-y-1.5 px-4 py-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Payment Method</span>
                  <span className="font-semibold text-slate-950">
                    {lastOrder.paymentMethod}
                    {lastOrder.paymentStatus ? ` (${lastOrder.paymentStatus})` : ''}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatPrice(lastOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Express Shipping</span>
                  <span className="font-mono tabular-nums">
                    {lastOrder.shippingFee === 0 ? 'FREE' : formatPrice(lastOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-950">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatPrice(lastOrder.total)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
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
                  1. Contact &amp; Shipping Details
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

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Amina Tariq"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email *
                  </label>
                  <input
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
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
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
                <label className="block text-xs font-semibold text-slate-700">
                  Delivery Street Address *
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="420 Mercer Street, Apt 4B"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    City *
                  </label>
                  <input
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
                  <label className="block text-xs font-semibold text-slate-700">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="10013"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="border-t border-slate-200 pt-6">
                <h2 className="font-display text-lg font-bold text-slate-950">
                  2. Payment Method
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {storeSettings.acceptedPaymentMethods.map((method) => {
                    const selected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition-colors ${
                          selected
                            ? 'border-[#0047B3] bg-[#EEF4FF] text-[#0047B3]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {method === 'Stripe' && <CreditCard className="h-4 w-4 shrink-0" />}
                        {method === 'Cash on Delivery' && <Wallet className="h-4 w-4 shrink-0" />}
                        {method === 'Bank Transfer' && <Building2 className="h-4 w-4 shrink-0" />}
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === 'Stripe' && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFD] p-3.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {storeSettings.cardProviderLabel}
                    </p>
                    <p className="mt-1">
                      {gatewayStatus.stripeConfigured
                        ? 'Redirects safely to encrypted Stripe Checkout upon submission.'
                        : gatewayStatus.stripeLinkConfigured
                          ? 'Redirects via your configured Stripe Checkout Payment Link.'
                          : 'Order verified on our server and reserved for Stripe invoice confirmation.'}
                    </p>
                  </div>
                )}

                {paymentMethod === 'Cash on Delivery' && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFD] p-3.5 text-xs text-slate-600">
                    {storeSettings.codInstructions}
                  </div>
                )}

                {paymentMethod === 'Bank Transfer' && (
                  <div className="mt-3 space-y-1 rounded-xl border border-slate-200 bg-[#F8FAFD] p-3.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {storeSettings.bankTransferDetails.bankName} —{' '}
                      {storeSettings.bankTransferDetails.accountName}
                    </p>
                    <p>
                      Account: {storeSettings.bankTransferDetails.accountNumberMasked} ·{' '}
                      {storeSettings.bankTransferDetails.routingOrIban}
                    </p>
                    <p>{storeSettings.bankTransferDetails.instructions}</p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingOrder}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0047B3] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {submittingOrder
                    ? 'Verifying & Placing Order...'
                    : `Complete Order · ${formatPrice(total)}`}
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
                {items.map((item) => (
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
                ))}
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
