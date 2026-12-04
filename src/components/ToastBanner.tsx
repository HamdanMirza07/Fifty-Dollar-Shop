import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { STUDIO_EASE } from './MotionPrimitives';

export function ToastBanner() {
  const { toast, dismissToast, openDrawer } = useCart();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col items-end sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: STUDIO_EASE }}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0047B3]" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-semibold text-slate-950">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {toast.subtitle}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  openDrawer();
                }}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0047B3] hover:underline"
              >
                <ShoppingBag className="h-3 w-3" />
                <span>Open Bag &amp; Checkout</span>
              </button>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
