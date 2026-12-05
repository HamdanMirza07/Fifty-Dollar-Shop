import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ALL_PRODUCT_TAGS,
  CATEGORY_CATALOG,
  PRODUCTS,
  type CategoryDefinition,
  type Product,
} from '../data/products';

export type StoreCurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'PKR';
export type PaymentMethodOption = 'Card' | 'Cash on Delivery';
export type OrderStatus = 'Processing' | 'Dispatched' | 'Delivered';

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  defaultCurrency: StoreCurrencyCode;
  freeShippingThreshold: number;
  flatShippingFee: number;
  acceptedPaymentMethods: PaymentMethodOption[];
}

export interface StoreOrderItem {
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

export interface StoreOrder {
  orderNumber: string;
  placedAt: string;
  createdAtIso: string;
  customerName: string;
  email: string;
  addressSummary: string;
  paymentMethod: PaymentMethodOption;
  status: OrderStatus;
  items: StoreOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
}

const PRODUCTS_KEY = 'fds_catalog_products_v2';
const CATEGORIES_KEY = 'fds_catalog_categories_v2';
const SETTINGS_KEY = 'fds_store_settings_v2';
const ORDERS_KEY = 'fds_store_orders_v1';
const ADMIN_PASS_KEY = 'fds_admin_password_v1';
const ADMIN_SESSION_KEY = 'fds_admin_session_v1';

export const DEFAULT_ADMIN_PASSWORD = 'admin123';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Fifty Dollar Shop',
  supportEmail: 'contact@fiftydollarshop.com',
  defaultCurrency: 'USD',
  freeShippingThreshold: 100,
  flatShippingFee: 8,
  acceptedPaymentMethods: ['Card', 'Cash on Delivery'],
};

const SEED_ORDERS: StoreOrder[] = [
  {
    orderNumber: 'FDS-4821',
    placedAt: 'Nov 28, 2026',
    createdAtIso: '2026-11-28T14:20:00.000Z',
    customerName: 'Daniel Park',
    email: 'dpark.arch@example.com',
    addressSummary: '742 Pine Street, Seattle 98101',
    paymentMethod: 'Card',
    status: 'Delivered',
    items: [
      {
        productId: PRODUCTS[0].id,
        slug: PRODUCTS[0].slug,
        sku: PRODUCTS[0].sku,
        name: PRODUCTS[0].name,
        category: PRODUCTS[0].category,
        price: 50,
        compareAtPrice: 165,
        image: PRODUCTS[0].image,
        variantId: PRODUCTS[0].variants[0].id,
        variantName: PRODUCTS[0].variants[0].name,
        quantity: 1,
      },
      {
        productId: PRODUCTS[4].id,
        slug: PRODUCTS[4].slug,
        sku: PRODUCTS[4].sku,
        name: PRODUCTS[4].name,
        category: PRODUCTS[4].category,
        price: 50,
        compareAtPrice: 180,
        image: PRODUCTS[4].image,
        variantId: PRODUCTS[4].variants[0].id,
        variantName: PRODUCTS[4].variants[0].name,
        quantity: 1,
      },
    ],
    subtotal: 100,
    shippingFee: 0,
    total: 100,
  },
  {
    orderNumber: 'FDS-4894',
    placedAt: 'Nov 30, 2026',
    createdAtIso: '2026-11-30T09:45:00.000Z',
    customerName: 'Sana Qureshi',
    email: 'sana.qureshi@example.com',
    addressSummary: '118 King West, Toronto M5H 1A1',
    paymentMethod: 'Card',
    status: 'Delivered',
    items: [
      {
        productId: PRODUCTS[1].id,
        slug: PRODUCTS[1].slug,
        sku: PRODUCTS[1].sku,
        name: PRODUCTS[1].name,
        category: PRODUCTS[1].category,
        price: 50,
        compareAtPrice: 175,
        image: PRODUCTS[1].image,
        variantId: PRODUCTS[1].variants[1].id,
        variantName: PRODUCTS[1].variants[1].name,
        quantity: 2,
      },
    ],
    subtotal: 100,
    shippingFee: 0,
    total: 100,
  },
  {
    orderNumber: 'FDS-4932',
    placedAt: 'Dec 01, 2026',
    createdAtIso: '2026-12-01T16:10:00.000Z',
    customerName: 'Marcus Thorne',
    email: 'm.thorne@example.com',
    addressSummary: '215 W Superior St, Chicago 60654',
    paymentMethod: 'Cash on Delivery',
    status: 'Dispatched',
    items: [
      {
        productId: PRODUCTS[2].id,
        slug: PRODUCTS[2].slug,
        sku: PRODUCTS[2].sku,
        name: PRODUCTS[2].name,
        category: PRODUCTS[2].category,
        price: 50,
        compareAtPrice: 155,
        image: PRODUCTS[2].image,
        variantId: PRODUCTS[2].variants[0].id,
        variantName: PRODUCTS[2].variants[0].name,
        quantity: 1,
      },
    ],
    subtotal: 50,
    shippingFee: 8,
    total: 58,
  },
  {
    orderNumber: 'FDS-4968',
    placedAt: 'Dec 02, 2026',
    createdAtIso: '2026-12-02T11:30:00.000Z',
    customerName: 'Claire Bennett',
    email: 'claire.bennett@example.com',
    addressSummary: '890 Valencia St, San Francisco 94110',
    paymentMethod: 'Card',
    status: 'Processing',
    items: [
      {
        productId: PRODUCTS[5].id,
        slug: PRODUCTS[5].slug,
        sku: PRODUCTS[5].sku,
        name: PRODUCTS[5].name,
        category: PRODUCTS[5].category,
        price: 50,
        compareAtPrice: 145,
        image: PRODUCTS[5].image,
        variantId: PRODUCTS[5].variants[0].id,
        variantName: PRODUCTS[5].variants[0].name,
        quantity: 2,
      },
      {
        productId: PRODUCTS[3].id,
        slug: PRODUCTS[3].slug,
        sku: PRODUCTS[3].sku,
        name: PRODUCTS[3].name,
        category: PRODUCTS[3].category,
        price: 50,
        compareAtPrice: 128,
        image: PRODUCTS[3].image,
        variantId: PRODUCTS[3].variants[0].id,
        variantName: PRODUCTS[3].variants[0].name,
        quantity: 1,
      },
    ],
    subtotal: 150,
    shippingFee: 0,
    total: 150,
  },
];

export function slugifyValue(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface StoreContextValue {
  products: Product[];
  categories: CategoryDefinition[];
  allTags: string[];
  allFormats: string[];
  storeSettings: StoreSettings;
  orders: StoreOrder[];
  // Synced lookup helpers
  getCategoryCount: (categoryId: string) => number;
  getCategorySlug: (categoryId: string) => string;
  getCategoryPath: (categoryId: string) => string;
  getCategoryBySlug: (slug: string | undefined) => CategoryDefinition | undefined;
  getProductBySlug: (slug: string | undefined) => Product | undefined;
  getRelatedProducts: (currentSlug: string, limit?: number) => Product[];
  // Catalog CRUD (syncs globally across website)
  addProduct: (product: Product) => void;
  updateProduct: (productId: string, updated: Product) => void;
  deleteProduct: (productId: string) => void;
  addCategory: (category: CategoryDefinition) => void;
  updateCategory: (originalId: string, updated: CategoryDefinition) => void;
  deleteCategory: (categoryId: string, removeLinkedProducts?: boolean) => void;
  // Store & Payment Settings
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  // Orders & Analytics
  recordOrder: (order: Omit<StoreOrder, 'createdAtIso' | 'status'>) => void;
  updateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  deleteOrder: (orderNumber: string) => void;
  // Admin Auth & Security
  isAdminAuthenticated: boolean;
  isDefaultPasswordActive: boolean;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  // Recovery
  resetCatalogToDefaults: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore storage read error
  }
  return fallback;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readJsonStorage<Product[]>(PRODUCTS_KEY, PRODUCTS);
    return Array.isArray(stored) ? stored : PRODUCTS;
  });

  const [categories, setCategories] = useState<CategoryDefinition[]>(() => {
    const stored = readJsonStorage<CategoryDefinition[]>(CATEGORIES_KEY, CATEGORY_CATALOG);
    return Array.isArray(stored) ? stored : CATEGORY_CATALOG;
  });

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const stored = readJsonStorage<Partial<StoreSettings>>(SETTINGS_KEY, DEFAULT_STORE_SETTINGS);
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...stored,
      acceptedPaymentMethods:
        stored.acceptedPaymentMethods && stored.acceptedPaymentMethods.length > 0
          ? stored.acceptedPaymentMethods
          : DEFAULT_STORE_SETTINGS.acceptedPaymentMethods,
    };
  });

  const [orders, setOrders] = useState<StoreOrder[]>(() => {
    const stored = readJsonStorage<StoreOrder[]>(ORDERS_KEY, SEED_ORDERS);
    return Array.isArray(stored) ? stored : SEED_ORDERS;
  });

  const [adminPassword, setAdminPassword] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_PASS_KEY);
      return saved || DEFAULT_ADMIN_PASSWORD;
    } catch {
      return DEFAULT_ADMIN_PASSWORD;
    }
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Persist products, categories, settings, orders
  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      // Ignore quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    } catch {
      // Ignore quota errors
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(storeSettings));
    } catch {
      // Ignore quota errors
    }
  }, [storeSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // Ignore quota errors
    }
  }, [orders]);

  // Cross-tab synchronization listener
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PRODUCTS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setProducts(parsed);
        } catch {
          // ignore
        }
      }
      if (e.key === CATEGORIES_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCategories(parsed);
        } catch {
          // ignore
        }
      }
      if (e.key === SETTINGS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setStoreSettings((prev) => ({ ...prev, ...parsed }));
        } catch {
          // ignore
        }
      }
      if (e.key === ORDERS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setOrders(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>(ALL_PRODUCT_TAGS);
    products.forEach((p) => {
      p.tags.forEach((t) => {
        if (t.trim()) tagSet.add(t.trim());
      });
    });
    return Array.from(tagSet);
  }, [products]);

  const allFormats = useMemo(() => {
    const fmtSet = new Set<string>();
    products.forEach((p) => {
      if (p.formatLabel.trim()) fmtSet.add(p.formatLabel.trim());
    });
    return Array.from(fmtSet);
  }, [products]);

  const getCategoryCount = useCallback(
    (categoryId: string) => products.filter((p) => p.category === categoryId).length,
    [products]
  );

  const getCategorySlug = useCallback(
    (categoryId: string) =>
      categories.find((c) => c.id === categoryId || c.label === categoryId)?.slug ??
      slugifyValue(categoryId),
    [categories]
  );

  const getCategoryPath = useCallback(
    (categoryId: string) => `/category/${getCategorySlug(categoryId)}`,
    [getCategorySlug]
  );

  const getCategoryBySlug = useCallback(
    (slug: string | undefined) => {
      if (!slug) return undefined;
      const normalized = slug.toLowerCase().trim();
      return categories.find(
        (c) =>
          c.slug.toLowerCase() === normalized ||
          c.id.toLowerCase() === normalized ||
          c.label.toLowerCase() === normalized
      );
    },
    [categories]
  );

  const getProductBySlug = useCallback(
    (slug: string | undefined) => {
      if (!slug) return undefined;
      return products.find((p) => p.slug === slug);
    },
    [products]
  );

  const getRelatedProducts = useCallback(
    (currentSlug: string, limit = 3) =>
      products.filter((p) => p.slug !== currentSlug).slice(0, limit),
    [products]
  );

  const addProduct = useCallback((product: Product) => {
    setProducts((prev) => [product, ...prev]);
  }, []);

  const updateProduct = useCallback((productId: string, updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
  }, []);

  const deleteProduct = useCallback((productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const addCategory = useCallback((category: CategoryDefinition) => {
    setCategories((prev) => [...prev, category]);
  }, []);

  const updateCategory = useCallback(
    (originalId: string, updated: CategoryDefinition) => {
      setCategories((prev) =>
        prev.map((c) => (c.id === originalId ? updated : c))
      );
      if (originalId !== updated.id) {
        setProducts((prev) =>
          prev.map((p) =>
            p.category === originalId ? { ...p, category: updated.id } : p
          )
        );
      }
    },
    []
  );

  const deleteCategory = useCallback(
    (categoryId: string, removeLinkedProducts = true) => {
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      if (removeLinkedProducts) {
        setProducts((prev) => prev.filter((p) => p.category !== categoryId));
      }
    },
    []
  );

  const updateStoreSettings = useCallback((patch: Partial<StoreSettings>) => {
    setStoreSettings((prev) => {
      const next = { ...prev, ...patch };
      if (!next.acceptedPaymentMethods || next.acceptedPaymentMethods.length === 0) {
        next.acceptedPaymentMethods = ['Card'];
      }
      return next;
    });
  }, []);

  const recordOrder = useCallback(
    (order: Omit<StoreOrder, 'createdAtIso' | 'status'>) => {
      const entry: StoreOrder = {
        ...order,
        createdAtIso: new Date().toISOString(),
        status: 'Processing',
      };
      setOrders((prev) => [entry, ...prev]);
    },
    []
  );

  const updateOrderStatus = useCallback((orderNumber: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.orderNumber === orderNumber ? { ...o, status } : o))
    );
  }, []);

  const deleteOrder = useCallback((orderNumber: string) => {
    setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
  }, []);

  const loginAdmin = useCallback(
    (password: string) => {
      if (password === adminPassword) {
        setIsAdminAuthenticated(true);
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
        } catch {
          // ignore
        }
        return true;
      }
      return false;
    },
    [adminPassword]
  );

  const logoutAdmin = useCallback(() => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const changeAdminPassword = useCallback(
    (currentPassword: string, newPassword: string) => {
      if (currentPassword !== adminPassword) {
        return { ok: false, error: 'Current password does not match.' };
      }
      if (newPassword.trim().length < 4) {
        return { ok: false, error: 'New password must be at least 4 characters.' };
      }
      setAdminPassword(newPassword);
      try {
        localStorage.setItem(ADMIN_PASS_KEY, newPassword);
      } catch {
        // ignore
      }
      return { ok: true };
    },
    [adminPassword]
  );

  const resetCatalogToDefaults = useCallback(() => {
    setProducts(PRODUCTS);
    setCategories(CATEGORY_CATALOG);
    setStoreSettings(DEFAULT_STORE_SETTINGS);
    setOrders(SEED_ORDERS);
  }, []);

  const value: StoreContextValue = {
    products,
    categories,
    allTags,
    allFormats,
    storeSettings,
    orders,
    getCategoryCount,
    getCategorySlug,
    getCategoryPath,
    getCategoryBySlug,
    getProductBySlug,
    getRelatedProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    updateStoreSettings,
    recordOrder,
    updateOrderStatus,
    deleteOrder,
    isAdminAuthenticated,
    isDefaultPasswordActive: adminPassword === DEFAULT_ADMIN_PASSWORD,
    loginAdmin,
    logoutAdmin,
    changeAdminPassword,
    resetCatalogToDefaults,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
