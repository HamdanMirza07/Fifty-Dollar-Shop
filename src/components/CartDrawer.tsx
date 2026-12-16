import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useCart, type OrderReceipt } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductImage';
import { OrderSlip } from './OrderSlip';
import { STUDIO_EASE } from './MotionPrimitives';

const COUNTRY_OPTIONS = [
  { code: 'US', label: 'United States (US)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'DE', label: 'Germany (DE)' },
  { code: 'FR', label: 'France (FR)' },
];

function createDrawerIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fds-drawer-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    shippingFee,
    total,
    totalSavings,
    freeShippingThreshold,
    lastOrder,
    setLastOrder,
    formatPrice,
  } = useCart();
  const { storeSettings, gatewayStatus, isAdminAuthenticated, refreshOrders } = useStore();

  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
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

  const idempotencyKeyRef = useRef<string>(createDrawerIdempotencyKey());
  const cartSignature = useMemo(
    () => items.map((i) => `${i.productId}:${i.variantId}:${i.quantity}`).join('|'),
    [items]
  );
  const lastSignatureRef = useRef<string>(cartSignature);

  useEffect(() => {
    if (lastSignatureRef.current !== cartSignature) {
      lastSignatureRef.current = cartSignature;
      idempotencyKeyRef.current = createDrawerIdempotencyKey();
    }
  }, [cartSignature]);

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(1, subtotal / Math.max(1, freeShippingThreshold));

  const handleClose = () => {
    setStep('bag');
    setFormError('');
    closeDrawer();
  };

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
        window.location.assign(data.checkoutUrl);
        return;
      }

      setLastOrder(data.order);
      clearCart();
      idempotencyKeyRef.current = createDrawerIdempotencyKey();
      setStep('bag');
      setFormError('');
    } catch {
      setFormError('Network error while connecting to secure checkout server.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag and checkout"
        >
          {/* Animated Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={handleClose}
          />

          {/* Slide-Over Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: STUDIO_EASE }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#0047B3]" />
                <h2 className="font-display text-lg font-bold text-slate-950">
                  {lastOrder
                    ? 'Order Confirmed'
                    : step === 'checkout'
                      ? 'Secure Stripe Checkout'
                      : 'Your Shopping Bag'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close bag"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {!lastOrder && items.length > 0 && (
              <div className="border-b border-slate-200/80 bg-slate-50 px-6 py-3">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-[#0047B3]" />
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
                  {totalSavings > 0 && (
                    <span className="font-mono text-[11px] text-emerald-700 tabular-nums">
                      Save {formatPrice(totalSavings, { compact: true })} vs retail
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: freeShippingProgress }}
                    transition={{ duration: 0.35, ease: STUDIO_EASE }}
                    className="h-full w-full origin-left bg-[#0047B3]"
                  />
                </div>
              </div>
            )}

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <AnimatePresence mode="wait">
                {lastOrder ? (
                  <motion.div
                    key="receipt"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: STUDIO_EASE }}
                    className="space-y-4"
                  >
                    <OrderSlip
                      order={lastOrder}
                      storeSettings={storeSettings}
                      formatPrice={formatPrice}
                      compact
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setLastOrder(null);
                        handleClose();
                      }}
                      className="w-full rounded-lg bg-[#0047B3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
                    >
                      Continue Shopping
                    </button>
                  </motion.div>
                ) : items.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: STUDIO_EASE }}
                    className="flex h-full flex-col items-center justify-center py-12 text-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold text-slate-950">
                      Your bag is empty
                    </h3>
                    <p className="mt-1.5 max-w-xs text-sm text-slate-500">
                      Explore our curated {formatPrice(50)} studio editions—pair any two objects for complimentary express shipping.
                    </p>
                    <Link
                      to="/shop"
                      onClick={handleClose}
                      className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#0047B3] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
                    >
                      Browse the Collection
                    </Link>
                  </motion.div>
                ) : step === 'bag' ? (
                  <motion.ul
                    key="bag-items"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="divide-y divide-slate-200"
                  >
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.li
                          key={`${item.productId}-${item.variantId}`}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 24 }}
                          transition={{ duration: 0.22, ease: STUDIO_EASE }}
                          className="flex gap-4 py-4"
                        >
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={handleClose}
                            className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                          >
                            <ProductImage
                              src={item.image}
                              alt={item.name}
                              title={item.name}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <Link
                                  to={`/product/${item.slug}`}
                                  onClick={handleClose}
                                  className="block truncate font-display text-sm font-semibold text-slate-950 hover:text-[#0047B3]"
                                >
                                  {item.name}
                                </Link>
                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                  {item.variantName}
                                </p>
                              </div>
                              <span className="font-mono text-sm font-semibold text-slate-950 tabular-nums">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(item.productId, item.variantId, item.quantity - 1)
                                  }
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  className="flex h-8 w-8 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-8 text-center font-mono text-xs font-medium text-slate-950 tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(item.productId, item.variantId, item.quantity + 1)
                                  }
                                  aria-label={`Increase quantity of ${item.name}`}
                                  className="flex h-8 w-8 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeItem(item.productId, item.variantId)}
                                aria-label={`Remove ${item.name}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </motion.ul>
                ) : (
                  <motion.form
                    key="checkout-form"
                    id="checkout-form"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.24, ease: STUDIO_EASE }}
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-3.5"
                  >
                    {formError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                      >
                        {formError}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          First Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Jordan"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Miller"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Email *
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={160}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={40}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 234-5678"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Delivery Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={180}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="420 Mercer Street, Apt 4B"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="New York"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          State / Province *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={stateCode}
                          onChange={(e) => setStateCode(e.target.value)}
                          placeholder="NY"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Postal Code *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={30}
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="10013"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Country *
                        </label>
                        <select
                          required
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                        >
                          {COUNTRY_OPTIONS.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-700">
                        Payment Method
                      </span>
                      <div className="mt-1.5 rounded-xl border border-[#0047B3]/35 bg-blue-50/60 p-3.5 text-xs text-slate-700">
                        <div className="flex items-start gap-2.5">
                          <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {storeSettings.cardProviderLabel}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                              {gatewayStatus.stripeConfigured
                                ? 'Redirects safely to encrypted Stripe Checkout—card numbers never touch this browser.'
                                : 'Stripe Checkout (Visa, Mastercard, Amex, Apple Pay) activates once STRIPE_SECRET_KEY is configured on the server.'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Actions */}
            {!lastOrder && items.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Express Shipping</span>
                    <span className="font-mono tabular-nums">
                      {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-950">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">{formatPrice(total)}</span>
                  </div>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="mt-4 w-full rounded-lg bg-[#0047B3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={submittingOrder}
                        onClick={() => setStep('bag')}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        form="checkout-form"
                        disabled={submittingOrder}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0047B3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                          {submittingOrder
                            ? 'Opening Stripe...'
                            : `Pay with Stripe — ${formatPrice(total)}`}
                        </span>
                      </button>
                    </div>
                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3 text-emerald-600" />
                      <span>Server-verified $50 flat pricing · Encrypted Stripe Checkout</span>
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
