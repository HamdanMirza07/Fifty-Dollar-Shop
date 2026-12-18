import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { ToastBanner } from './components/ToastBanner';
import { UmamiTracker } from './components/UmamiTracker';
import { HomePage } from './pages/HomePage';

const ShopPage = lazy(() =>
  import('./pages/ShopPage').then((m) => ({ default: m.ShopPage }))
);
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((m) => ({ default: m.ProductPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const CookiePolicyPage = lazy(() =>
  import('./pages/CookiePolicyPage').then((m) => ({ default: m.CookiePolicyPage }))
);
const ShippingReturnsPage = lazy(() =>
  import('./pages/ShippingReturnsPage').then((m) => ({ default: m.ShippingReturnsPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const BlogsPage = lazy(() =>
  import('./pages/BlogsPage').then((m) => ({ default: m.BlogsPage }))
);
const BlogDetailPage = lazy(() =>
  import('./pages/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  const isFirstMount = useRef(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    window.gtag?.('config', 'G-R2WPZGN0QF', {
      page_path: `${pathname}${search}`,
    });
  }, [pathname, search]);

  return null;
}

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-4 py-16">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#0047B3]/25 border-t-[#0047B3]" />
    </div>
  );
}

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFB] text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/category" element={<Navigate to="/shop" replace />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/blogs" element={<BlogsPage />} />
            <Route path="/blogs/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
            <Route path="/terms-and-conditions" element={<TermsPage />} />
            <Route path="/terms" element={<Navigate to="/terms-and-conditions" replace />} />
            <Route path="/terms-of-service" element={<Navigate to="/terms-and-conditions" replace />} />
            <Route path="/cookie-policy" element={<CookiePolicyPage />} />
            <Route path="/cookies" element={<Navigate to="/cookie-policy" replace />} />
            <Route path="/shipping-and-returns" element={<ShippingReturnsPage />} />
            <Route path="/shipping-returns" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/shipping-policy" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/return-policy" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/returns-policy" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/refund-policy" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/shipping" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/returns" element={<Navigate to="/shipping-and-returns" replace />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/faqs" element={<Navigate to="/faq" replace />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/showcase" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <StoreProvider>
          <CartProvider>
            <ScrollToTop />
            <UmamiTracker />
            <AppShell />
          </CartProvider>
        </StoreProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
