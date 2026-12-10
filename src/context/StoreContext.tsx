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
  type CategoryDefinition,
  type Product,
} from '../data/products';
import { SEED_BLOGS, type BlogPost } from '../data/blogs';
import {
  mapWooRawPayload,
  type WcCategoryRaw,
  type WcProductRaw,
} from '../utils/wooMapper';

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

const BLOGS_KEY = 'fds_studio_blogs_v1';
const SETTINGS_KEY = 'fds_store_settings_v2';
const ORDERS_KEY = 'fds_store_orders_v2';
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

export function slugifyValue(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function productBelongsToCategory(product: Product, categoryIdOrSlug: string): boolean {
  const target = categoryIdOrSlug.toLowerCase().trim();
  if (!target || target === 'all') return true;
  if (product.category.toLowerCase() === target) return true;
  if (product.categories?.some((c) => c.toLowerCase() === target)) return true;
  if (product.categorySlugs?.some((s) => s.toLowerCase() === target)) return true;
  if (slugifyValue(product.category) === target) return true;
  return false;
}

interface WooCatalogResponse {
  ok: boolean;
  fetchedAt?: number;
  missingCredentials?: boolean;
  error?: string;
  products?: Product[];
  categories?: CategoryDefinition[];
}

interface StoreContextValue {
  products: Product[];
  categories: CategoryDefinition[];
  catalogLoading: boolean;
  catalogError: string | null;
  missingCredentials: boolean;
  lastSyncedAt: number | null;
  refreshCatalog: (force?: boolean) => Promise<void>;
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
  // Catalog CRUD (updates live in-memory session state)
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
  // Blogs & Editorial CMS
  blogs: BlogPost[];
  getBlogBySlug: (slug: string | undefined) => BlogPost | undefined;
  addBlog: (blog: BlogPost) => void;
  addBlogsBulk: (newBlogs: BlogPost[], mode?: 'append' | 'replace') => void;
  updateBlog: (blogId: string, updated: BlogPost) => void;
  deleteBlog: (blogId: string) => void;
  resetBlogsToDefaults: () => void;
  // Re-sync live catalog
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
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryDefinition[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [missingCredentials, setMissingCredentials] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const [blogs, setBlogs] = useState<BlogPost[]>(() => {
    const stored = readJsonStorage<BlogPost[]>(BLOGS_KEY, SEED_BLOGS);
    return Array.isArray(stored) ? stored : SEED_BLOGS;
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
    const stored = readJsonStorage<StoreOrder[]>(ORDERS_KEY, []);
    return Array.isArray(stored) ? stored : [];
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

  const refreshCatalog = useCallback(async (force = false) => {
    setCatalogLoading(true);
    setCatalogError(null);

    try {
      // 1. Primary: Node Express / Vercel Serverless backend (/api/woocommerce/catalog)
      const apiUrl = force
        ? '/api/woocommerce/catalog?refresh=1'
        : '/api/woocommerce/catalog';
      try {
        const response = await fetch(apiUrl, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const data = (await response.json()) as WooCatalogResponse;
          if (response.ok && data.ok && Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products);
            setCategories(Array.isArray(data.categories) ? data.categories : []);
            setMissingCredentials(false);
            setCatalogError(null);
            setLastSyncedAt(data.fetchedAt ?? Date.now());
            return;
          }
          if (data.missingCredentials) {
            setMissingCredentials(true);
          }
        }
      } catch {
        // Fall through to PHP / static hosting relays
      }

      // 2. Fallback for Hostinger / Apache shared hosting without Node.js
      try {
        const phpRes = await fetch('/woo-catalog.php', { cache: 'no-store' });
        const phpType = phpRes.headers.get('content-type') ?? '';
        if (phpRes.ok && phpType.includes('application/json')) {
          const phpData = (await phpRes.json()) as {
            ok?: boolean;
            rawCategories?: WcCategoryRaw[];
            rawProducts?: WcProductRaw[];
          };
          if (phpData.ok && Array.isArray(phpData.rawProducts) && phpData.rawProducts.length > 0) {
            const mapped = mapWooRawPayload(
              Array.isArray(phpData.rawCategories) ? phpData.rawCategories : [],
              phpData.rawProducts
            );
            setProducts(mapped.products);
            setCategories(mapped.categories);
            setMissingCredentials(false);
            setCatalogError(null);
            setLastSyncedAt(Date.now());
            return;
          }
        }
      } catch {
        // Fall through to direct WooCommerce Store API
      }

      // 3. Fallback: direct public WooCommerce Store REST API (when hosted on same domain/CORS)
      const storeBase =
        'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';
      const [catsRes, prodsRes] = await Promise.all([
        fetch(`${storeBase}products/categories?per_page=100`, { cache: 'no-store' }),
        fetch(`${storeBase}products?per_page=100`, { cache: 'no-store' }),
      ]);
      const catsType = catsRes.headers.get('content-type') ?? '';
      const prodsType = prodsRes.headers.get('content-type') ?? '';
      if (
        prodsRes.ok &&
        prodsType.includes('application/json')
      ) {
        const rawProducts = (await prodsRes.json()) as WcProductRaw[];
        const rawCategories =
          catsRes.ok && catsType.includes('application/json')
            ? ((await catsRes.json()) as WcCategoryRaw[])
            : [];
        if (Array.isArray(rawProducts) && rawProducts.length > 0) {
          const mapped = mapWooRawPayload(rawCategories, rawProducts);
          setProducts(mapped.products);
          setCategories(mapped.categories);
          setMissingCredentials(false);
          setCatalogError(null);
          setLastSyncedAt(Date.now());
          return;
        }
      }

      setProducts([]);
      setCategories([]);
      setCatalogError('Unable to load products from the WooCommerce REST API.');
    } catch {
      setProducts([]);
      setCategories([]);
      setCatalogError('Network error while connecting to the WooCommerce store.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog(false);
  }, [refreshCatalog]);

  // Persist settings, orders, blogs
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

  useEffect(() => {
    try {
      localStorage.setItem(BLOGS_KEY, JSON.stringify(blogs));
    } catch {
      // Ignore quota errors
    }
  }, [blogs]);

  // Cross-tab synchronization listener for blogs, settings, orders
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === BLOGS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setBlogs(parsed);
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
    (categoryId: string) =>
      products.filter((p) => productBelongsToCategory(p, categoryId)).length,
    [products]
  );

  const getCategorySlug = useCallback(
    (categoryId: string) =>
      categories.find(
        (c) =>
          c.id.toLowerCase() === categoryId.toLowerCase() ||
          c.label.toLowerCase() === categoryId.toLowerCase()
      )?.slug ?? slugifyValue(categoryId),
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
        setProducts((prev) =>
          prev.filter((p) => !productBelongsToCategory(p, categoryId))
        );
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

  const getBlogBySlug = useCallback(
    (slug: string | undefined) => {
      if (!slug) return undefined;
      return blogs.find((b) => b.slug === slug);
    },
    [blogs]
  );

  const addBlog = useCallback((blog: BlogPost) => {
    setBlogs((prev) => [blog, ...prev]);
  }, []);

  const addBlogsBulk = useCallback(
    (newBlogs: BlogPost[], mode: 'append' | 'replace' = 'append') => {
      if (mode === 'replace') {
        setBlogs(newBlogs);
        return;
      }
      setBlogs((prev) => {
        const existingSlugs = new Set(prev.map((b) => b.slug));
        const deduped = newBlogs.map((item) => {
          if (!existingSlugs.has(item.slug)) return item;
          return {
            ...item,
            slug: `${item.slug}-${Date.now().toString().slice(-4)}`,
          };
        });
        return [...deduped, ...prev];
      });
    },
    []
  );

  const updateBlog = useCallback((blogId: string, updated: BlogPost) => {
    setBlogs((prev) => prev.map((b) => (b.id === blogId ? updated : b)));
  }, []);

  const deleteBlog = useCallback((blogId: string) => {
    setBlogs((prev) => prev.filter((b) => b.id !== blogId));
  }, []);

  const resetBlogsToDefaults = useCallback(() => {
    setBlogs(SEED_BLOGS);
  }, []);

  const resetCatalogToDefaults = useCallback(() => {
    void refreshCatalog(true);
    setStoreSettings(DEFAULT_STORE_SETTINGS);
    setBlogs(SEED_BLOGS);
  }, [refreshCatalog]);

  const value: StoreContextValue = {
    products,
    categories,
    catalogLoading,
    catalogError,
    missingCredentials,
    lastSyncedAt,
    refreshCatalog,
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
    blogs,
    getBlogBySlug,
    addBlog,
    addBlogsBulk,
    updateBlog,
    deleteBlog,
    resetBlogsToDefaults,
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
