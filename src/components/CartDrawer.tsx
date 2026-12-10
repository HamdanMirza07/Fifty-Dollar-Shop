import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductImage';
import { STUDIO_EASE } from './MotionPrimitives';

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
  const { storeSettings, recordOrder } = useStore();

  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Card' | 'Cash on Delivery'>(
    storeSettings.acceptedPaymentMethods[0] ?? 'Card'
  );
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!storeSettings.acceptedPaymentMethods.includes(paymentMethod)) {
      setPaymentMethod(storeSettings.acceptedPaymentMethods[0] ?? 'Card');
    }
  }, [storeSettings.acceptedPaymentMethods, paymentMethod]);

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(1, subtotal / freeShippingThreshold);

  const handleClose = () => {
    setStep('bag');
    setFormError('');
    closeDrawer();
  };

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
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

    const orderNum = `FDS-${Math.floor(1000 + Math.random() * 9000)}`;
    const receipt = {
      orderNumber: orderNum,
      placedAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      customerName: customerName.trim(),
      email: email.trim(),
      addressSummary: `${address.trim()}, ${city.trim()} ${postalCode.trim()}`,
      paymentMethod,
      items: [...items],
      subtotal,
      shippingFee,
      total,
    };
    setLastOrder(receipt);
    recordOrder(receipt);
    clearCart();
    setStep('bag');
    setFormError('');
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
                      ? 'Express Checkout'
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
                    className="space-y-6"
                  >
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                        <div>
                          <p className="font-display text-base font-bold text-slate-950">
                            Order #{lastOrder.orderNumber} Confirmed
                          </p>
                          <p className="mt-1 text-sm text-slate-700">
                            Preparing shipment for {lastOrder.customerName}. A receipt has been prepared for{' '}
                            <span className="font-medium">{lastOrder.email}</span>.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-slate-200 pt-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Order Date</span>
                        <span className="font-medium text-slate-900">{lastOrder.placedAt}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Payment Method</span>
                        <span className="font-medium text-slate-900">{lastOrder.paymentMethod}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="shrink-0 text-slate-500">Ship To</span>
                        <span className="text-right font-medium text-slate-900">
                          {lastOrder.addressSummary}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-4">
                      <h3 className="font-display text-sm font-semibold text-slate-950">
                        Items Ordered
                      </h3>
                      <ul className="mt-3 space-y-3">
                        {lastOrder.items.map((item) => (
                          <li
                            key={`${item.productId}-${item.variantId}`}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-slate-700">
                              {item.quantity} × {item.name}{' '}
                              <span className="text-xs text-slate-500">({item.variantName})</span>
                            </span>
                            <span className="font-mono font-medium text-slate-950 tabular-nums">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                        <div className="flex justify-between text-slate-600">
                          <span>Shipping</span>
                          <span className="font-mono tabular-nums">
                            {lastOrder.shippingFee === 0
                              ? 'FREE'
                              : formatPrice(lastOrder.shippingFee)}
                          </span>
                        </div>
                        <div className="flex justify-between font-display text-base font-bold text-slate-950">
                          <span>Total Paid</span>
                          <span className="font-mono tabular-nums">
                            {formatPrice(lastOrder.total)}
                          </span>
                        </div>
                      </div>
                    </div>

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
                    className="space-y-4"
                  >
                    {formError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                      >
                        {formError}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Amina Tariq"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 234-5678"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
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
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="420 Mercer Street, Apt 4B"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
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
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="New York"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Postal Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="10013"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-700">
                        Payment Method
                      </span>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        {storeSettings.acceptedPaymentMethods.map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                              paymentMethod === method
                                ? 'border-[#0047B3] bg-blue-50/70 text-[#0047B3]'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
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
                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      className="flex-1 rounded-lg bg-[#0047B3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00358A]"
                    >
                      Place Order — {formatPrice(total)}
                    </button>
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
