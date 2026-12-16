import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '../data/products';
import {
  useStore,
  type OrderStatus,
  type PaymentMethodOption,
  type PaymentStatus,
} from './StoreContext';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'PKR';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  name: string;
  rate: number;
  decimals: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'USD', symbol: '$', label: 'USD ($)', name: 'US Dollar', rate: 1, decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', name: 'Euro', rate: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', name: 'British Pound', rate: 0.79, decimals: 2 },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', name: 'Canadian Dollar', rate: 1.36, decimals: 2 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', name: 'Australian Dollar', rate: 1.53, decimals: 2 },
  { code: 'PKR', symbol: 'Rs ', label: 'PKR (Rs)', name: 'Pakistani Rupee', rate: 278, decimals: 0 },
];

export interface CartItem {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice: number;
  image: string;
  variantId: string;
  variantName: string;
  quantity: number;
}

export interface OrderReceipt {
  orderNumber: string;
  wooOrderId?: number;
  placedAt: string;
  createdAtIso?: string;
  customerName: string;
  email: string;
  phone?: string;
  addressSummary: string;
  paymentMethod: PaymentMethodOption;
  paymentStatus?: PaymentStatus;
  status?: OrderStatus;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
}

export interface ToastNotice {
  id: number;
  title: string;
  subtitle?: string;
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (
    product: Product,
    variantId: string,
    quantity?: number,
    openOnAdd?: boolean
  ) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  setCartItemsBulk: (
    entries: Array<{ product: Product; quantity: number; variantId?: string }>
  ) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  totalRetailValue: number;
  totalSavings: number;
  freeShippingThreshold: number;
  lastOrder: OrderReceipt | null;
  setLastOrder: (order: OrderReceipt | null) => void;
  savedIds: string[];
  toggleSaved: (product: Product) => void;
  isSaved: (productId: string) => boolean;
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  toast: ToastNotice | null;
  dismissToast: () => void;
  currency: CurrencyCode;
  currencyConfig: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (usdAmount: number, options?: { compact?: boolean }) => string;
}

const STORAGE_KEY = 'fifty_dollar_shop_cart_v1';
const SAVED_KEY = 'fifty_dollar_shop_saved_v1';
const CURRENCY_KEY = 'fifty_dollar_shop_currency_v1';

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, storeSettings, catalogLoading, catalogError } = useStore();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
      if (saved && CURRENCIES.some((c) => c.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return storeSettings.defaultCurrency;
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderReceipt | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Sync admin defaultCurrency change across storefront immediately
  useEffect(() => {
    setCurrencyState(storeSettings.defaultCurrency);
    try {
      localStorage.setItem(CURRENCY_KEY, storeSettings.defaultCurrency);
    } catch {
      // Ignore storage errors
    }
  }, [storeSettings.defaultCurrency]);

  // Synchronize Cart items, Saved wishlist, and QuickView when catalog changes
  useEffect(() => {
    if (catalogLoading || (products.length === 0 && Boolean(catalogError))) {
      return;
    }
    const productMap = new Map(products.map((p) => [p.id, p]));

    setItems((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const item of prev) {
        const live = productMap.get(item.productId);
        if (!live) {
          changed = true;
          continue;
        }
        const liveVariant =
          live.variants.find((v) => v.id === item.variantId) ?? live.variants[0];
        if (
          live.name !== item.name ||
          live.price !== item.price ||
          live.compareAtPrice !== item.compareAtPrice ||
          live.image !== item.image ||
          live.category !== item.category ||
          live.slug !== item.slug ||
          live.sku !== item.sku ||
          (liveVariant && liveVariant.name !== item.variantName)
        ) {
          changed = true;
          next.push({
            ...item,
            slug: live.slug,
            sku: live.sku,
            name: live.name,
            category: live.category,
            price: live.price,
            compareAtPrice: live.compareAtPrice,
            image: live.image,
            variantId: liveVariant ? liveVariant.id : item.variantId,
            variantName: liveVariant ? liveVariant.name : item.variantName,
          });
        } else {
          next.push(item);
        }
      }
      return changed ? next : prev;
    });

    setSavedIds((prev) => {
      const filtered = prev.filter((id) => productMap.has(id));
      return filtered.length === prev.length ? prev : filtered;
    });

    setQuickViewProduct((prev) => {
      if (!prev) return null;
      return productMap.get(prev.id) ?? null;
    });
  }, [products, catalogLoading, catalogError]);

  const currencyConfig = useMemo(
    () => CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0],
    [currency]
  );

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(CURRENCY_KEY, code);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const formatPrice = useCallback(
    (usdAmount: number, options?: { compact?: boolean }) => {
      const converted = usdAmount * currencyConfig.rate;
      const decimals =
        options?.compact || currencyConfig.decimals === 0 ? 0 : currencyConfig.decimals;
      const formatted = converted.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      return `${currencyConfig.symbol}${formatted}`;
    },
    [currencyConfig]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  const showToast = useCallback((title: string, subtitle?: string) => {
    const id = Date.now();
    setToast({ id, title, subtitle });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Verify returning Stripe Checkout payment session if redirected back with ?checkout=success
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const checkoutFlag = params.get('checkout');
      const sessionId = params.get('session_id');
      const orderRef = params.get('order');

      if (checkoutFlag === 'success' && sessionId) {
        void (async () => {
          try {
            const res = await fetch(
              `/api/checkout/verify-session?session_id=${encodeURIComponent(sessionId)}`,
              { cache: 'no-store' }
            );
            const data = (await res.json()) as {
              ok?: boolean;
              paid?: boolean;
              orderNumber?: string;
              wooOrderId?: number;
              order?: OrderReceipt;
            };
            if (data.ok && data.paid) {
              setItems([]);
              if (data.order) {
                setLastOrder(data.order);
                if (window.location.pathname !== '/checkout') {
                  setIsDrawerOpen(true);
                }
              }
              showToast(
                `Payment Verified · Order #${data.orderNumber ?? data.wooOrderId ?? orderRef ?? 'Confirmed'}`,
                'Your card payment completed securely and WooCommerce order is processing.'
              );
            } else {
              showToast(
                'Payment verification pending',
                'Your Stripe session is still processing. Refresh shortly if not updated.'
              );
            }
          } catch {
            // Ignore transient error
          } finally {
            const cleanUrl = window.location.pathname;
            window.history.replaceState({}, '', cleanUrl);
          }
        })();
      }
    } catch {
      // Ignore URL parse error
    }
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, variantId: string, quantity = 1, openOnAdd = true) => {
      const variant =
        product.variants.find((v) => v.id === variantId) ??
        product.variants[0] ?? {
          id: 'standard',
          name: 'Studio Standard',
          swatchHex: '#0047B3',
        };

      setLastOrder(null);
      setItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.variantId === variant.id
        );
        if (idx > -1) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(20, next[idx].quantity + quantity),
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            name: product.name,
            category: product.category,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
            image: product.image,
            variantId: variant.id,
            variantName: variant.name,
            quantity,
          },
        ];
      });

      if (openOnAdd) {
        setIsDrawerOpen(true);
      } else {
        showToast(
          `Added to Bag · ${product.name}`,
          `${variant.name} · ${formatPrice(product.price * quantity)}`
        );
      }
    },
    [formatPrice, showToast]
  );

  const updateQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) =>
          prev.filter(
            (item) => !(item.productId === productId && item.variantId === variantId)
          )
        );
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: Math.min(20, quantity) }
            : item
        )
      );
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  }, []);

  const setCartItemsBulk = useCallback(
    (entries: Array<{ product: Product; quantity: number; variantId?: string }>) => {
      const nextItems: CartItem[] = entries.map(({ product, quantity, variantId }) => {
        const variant =
          (variantId ? product.variants.find((v) => v.id === variantId) : undefined) ??
          product.variants[0] ?? {
            id: 'standard',
            name: 'Studio Standard',
            swatchHex: '#0047B3',
            editionNote: 'Standard finish',
          };
        return {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          category: product.category,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: product.image,
          variantId: variant.id,
          variantName: variant.name,
          quantity: Math.min(20, Math.max(1, Math.floor(quantity) || 1)),
        };
      });
      setLastOrder(null);
      setItems(nextItems);
    },
    []
  );

  const clearCart = useCallback(() => setItems([]), []);

  const toggleSaved = useCallback(
    (product: Product) => {
      setSavedIds((prev) => {
        const exists = prev.includes(product.id);
        if (exists) {
          showToast(`Removed from Saved · ${product.name}`);
          return prev.filter((id) => id !== product.id);
        }
        showToast(
          `Saved for Later · ${product.name}`,
          `${formatPrice(product.price)} · Direct Studio Edition`
        );
        return [...prev, product.id];
      });
    },
    [formatPrice, showToast]
  );

  const isSaved = useCallback(
    (productId: string) => savedIds.includes(productId),
    [savedIds]
  );

  const freeShippingThreshold = storeSettings.freeShippingThreshold;
  const flatShippingFee = storeSettings.flatShippingFee;

  const metrics = useMemo(() => {
    const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalRetailValue = items.reduce(
      (sum, item) => sum + (item.compareAtPrice || item.price * 2.5) * item.quantity,
      0
    );
    const totalSavings = Math.max(0, totalRetailValue - subtotal);
    const shippingFee =
      subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
    const total = subtotal + shippingFee;
    return { totalCount, subtotal, shippingFee, total, totalRetailValue, totalSavings };
  }, [items, freeShippingThreshold, flatShippingFee]);

  const value: CartContextValue = {
    items,
    isDrawerOpen,
    openDrawer: () => setIsDrawerOpen(true),
    closeDrawer: () => setIsDrawerOpen(false),
    addToCart,
    updateQuantity,
    removeItem,
    setCartItemsBulk,
    clearCart,
    totalCount: metrics.totalCount,
    subtotal: metrics.subtotal,
    shippingFee: metrics.shippingFee,
    total: metrics.total,
    totalRetailValue: metrics.totalRetailValue,
    totalSavings: metrics.totalSavings,
    freeShippingThreshold,
    lastOrder,
    setLastOrder,
    savedIds,
    toggleSaved,
    isSaved,
    quickViewProduct,
    openQuickView: (product: Product) => setQuickViewProduct(product),
    closeQuickView: () => setQuickViewProduct(null),
    toast,
    dismissToast: () => setToast(null),
    currency,
    currencyConfig,
    setCurrency,
    formatPrice,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
