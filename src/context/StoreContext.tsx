import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ALL_PRODUCT_TAGS,
  type CategoryDefinition,
  type Product,
} from '../data/products';
import { SEED_BLOGS, type BlogPost } from '../data/blogs';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  deleteBlogFromFirestore,
  fetchPublishedBlogsFromFirestore,
  saveBlogToFirestore,
  seedDefaultBlogsInFirestore,
  signInWithGoogleFirebase,
  signOutFirebase,
  syncBlogsBulkToFirestore,
  testConnection,
} from '../lib/firebase';
import {
  mapWooRawPayload,
  type WcCategoryRaw,
  type WcProductRaw,
} from '../utils/wooMapper';
import {
  applyCatalogOverrides,
  createEmptyCatalogOverrides,
  hasCatalogOverrides,
  normalizeCatalogOverrides,
  type CatalogOverrides,
} from '../utils/catalogMerge';

export type StoreCurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'PKR';
export type PaymentMethodOption = 'Stripe' | 'Bank Transfer';
export type OrderStatus = 'Processing' | 'Dispatched' | 'Delivered';
export type PaymentStatus = 'Paid' | 'Awaiting Transfer' | 'Pending Stripe';

export type SocialPlatformId = 'instagram' | 'facebook' | 'tiktok' | 'youtube';

export interface SocialLinkConfig {
  url: string;
  handle: string;
  followers: string;
  tagline: string;
}

export type SocialLinksMap = Record<SocialPlatformId, SocialLinkConfig>;

export interface BankTransferDetails {
  accountName: string;
  bankName: string;
  accountNumberMasked: string;
  routingOrIban: string;
  instructions: string;
}

export interface MetaShopConfig {
  catalogId: string;
  commerceAccountId: string;
  businessId: string;
  pageId: string;
  domain: string;
  lastSyncedAt: string;
  lastSyncedCount: number;
  lastSyncMessage: string;
  syncedProductIds?: string[];
}

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  defaultCurrency: StoreCurrencyCode;
  freeShippingThreshold: number;
  flatShippingFee: number;
  acceptedPaymentMethods: PaymentMethodOption[];
  cardProviderLabel: string;
  stripePaymentLinkUrl: string;
  codInstructions: string;
  bankTransferDetails: BankTransferDetails;
  socialLinks: SocialLinksMap;
  heroProductIds: string[];
  metaShop: MetaShopConfig;
}

export interface GatewayStatusFlags {
  stripeConfigured: boolean;
  stripePublishableConfigured?: boolean;
  stripePublishableKey?: string;
  stripeWebhookConfigured?: boolean;
  stripeLinkConfigured?: boolean;
  woocommerceWriteConfigured: boolean;
  metaConfigured?: boolean;
}

export interface SecurityStatusFlags {
  woocommerceConfigured: boolean;
  stripeConfigured: boolean;
  metaConfigured?: boolean;
  adminEnvConfigured: boolean;
  sessionSecretConfigured: boolean;
  needsSetup: boolean;
  envPasswordActive: boolean;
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
  phone?: string;
  addressSummary: string;
  paymentMethod: PaymentMethodOption;
  paymentStatus?: PaymentStatus;
  status: OrderStatus;
  items: StoreOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  wooOrderId?: number;
}

const BLOGS_KEY = 'fds_studio_blogs_v4';
const SETTINGS_KEY = 'fds_store_settings_v4';
const CATALOG_OVERRIDES_KEY = 'fds_catalog_overrides_v1';
const CATALOG_CACHE_KEY = 'fds_catalog_cache_v4';

const LEGACY_KEYS_TO_PURGE = [
  'fds_admin_password_v1',
  'fds_admin_session_v1',
  'fds_store_orders_v2',
  'fds_store_settings_v2',
  'fds_store_settings_v3',
  'fds_studio_blogs_v1',
  'fds_studio_blogs_v2',
  'fds_studio_blogs_v3',
  'fds_catalog_cache_v2',
  'fds_catalog_cache_v3',
  'fds_account_email',
];

export const DEFAULT_SOCIAL_LINKS: SocialLinksMap = {
  instagram: {
    url: 'https://www.instagram.com/fiftydollarshop1/',
    handle: '@fiftydollarshop1',
    followers: 'Follow us on Instagram',
    tagline: "USA's $50 Shop — everything just $50, daily product reels.",
  },
  facebook: {
    url: 'https://www.facebook.com/fiftydollarshop/',
    handle: 'Fifty Dollar Shop',
    followers: 'Follow us on Facebook',
    tagline: 'Daily $50 deals, new arrivals and shop updates for the USA.',
  },
  tiktok: {
    url: 'https://www.tiktok.com/@fiftydollarshop',
    handle: '@fiftydollarshop',
    followers: 'Follow us on TikTok',
    tagline: '30-second product videos — everything just $50.',
  },
  youtube: {
    url: 'https://www.youtube.com/@fiftydollarshop',
    handle: 'Fifty Dollar Shop',
    followers: 'Subscribe on YouTube',
    tagline: 'Product Shorts and full videos — everything just $50.',
  },
};

export const DEFAULT_META_SHOP_CONFIG: MetaShopConfig = {
  catalogId: '1491568992905857',
  commerceAccountId: '4525029731096349',
  businessId: '1835760214231245',
  pageId: '1396885723515497',
  domain: 'fiftydollarshop.com',
  lastSyncedAt: '',
  lastSyncedCount: 0,
  lastSyncMessage: '',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Fifty Dollar Shop',
  supportEmail: 'support@fiftydollarshop.com',
  defaultCurrency: 'USD',
  freeShippingThreshold: 0,
  flatShippingFee: 0,
  acceptedPaymentMethods: ['Stripe'],
  cardProviderLabel: 'Stripe Checkout (Card, Apple Pay & Google Pay)',
  stripePaymentLinkUrl: '',
  codInstructions: '',
  bankTransferDetails: {
    accountName: 'HAMDAN MIRZA',
    bankName: 'WISE',
    accountNumberMasked: '03036001701',
    routingOrIban: 'Include Order # in Bank Transfer memo',
    instructions: 'Send payment via Direct Bank Transfer (03036001701) and include your Order # in the transfer memo.',
  },
  socialLinks: DEFAULT_SOCIAL_LINKS,
  heroProductIds: [],
  metaShop: DEFAULT_META_SHOP_CONFIG,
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
  overrides?: CatalogOverrides;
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
  gatewayStatus: GatewayStatusFlags;
  securityStatus: SecurityStatusFlags | null;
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
  // Store, Stripe, Socials, Hero & Meta Shop Settings
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  saveStoreSettings: (overrideSettings?: StoreSettings) => Promise<{ ok: boolean; error?: string }>;
  toggleHeroProduct: (productId: string) => Promise<{ ok: boolean; error?: string }>;
  verifyStripeConnection: () => Promise<{
    connected: boolean;
    livemode?: boolean;
    currency?: string;
    error?: string;
  }>;
  verifyMetaConnection: (overrideCatalogId?: string) => Promise<{
    connected: boolean;
    catalogId?: string;
    catalogName?: string;
    productCount?: number;
    vertical?: string;
    error?: string;
  }>;
  syncMetaCatalog: (
    overrideCatalogId?: string,
    overrideDomain?: string
  ) => Promise<{
    ok: boolean;
    syncedCount: number;
    catalogId: string;
    message: string;
    validationErrors?: string[];
  }>;
  // Orders & Analytics + Live Admin Alerts
  adminOrdersSeenAt: string;
  unseenOrders: StoreOrder[];
  latestNewOrderAlert: StoreOrder | null;
  dismissNewOrderAlert: () => void;
  markOrdersSeen: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  updateOrderStatus: (orderNumber: string, status: OrderStatus) => Promise<void>;
  deleteOrder: (orderNumber: string) => Promise<void>;
  // Admin Auth & Security (Token kept in React memory only)
  isAdminAuthenticated: boolean;
  adminNeedsSetup: boolean;
  adminEnvPasswordActive: boolean;
  adminAuthLoading: boolean;
  claimAdminPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdminWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  refreshSecurityStatus: () => Promise<void>;
  fetchAnalytics: (range?: '24h' | '7d' | '30d') => Promise<{
    ok: boolean;
    configured?: boolean;
    range?: '24h' | '7d' | '30d';
    websiteId?: string;
    dashboardUrl?: string;
    activeVisitors?: number;
    pageviews?: number;
    visitors?: number;
    visits?: number;
    bounceRatePct?: number;
    avgTimeSeconds?: number;
    topPages?: { label: string; count: number }[];
    topReferrers?: { label: string; count: number }[];
    error?: string;
  } | null>;
  // Blogs & Editorial CMS (backed by Firebase fifty-dollar-shop Firestore)
  blogs: BlogPost[];
  firebaseUser: FirebaseUser | null;
  firebaseAuthReady: boolean;
  firebaseSyncing: boolean;
  firebaseSyncMessage: string;
  firebaseSyncError: string;
  connectFirebaseGoogle: () => Promise<{ ok: boolean; error?: string }>;
  disconnectFirebaseGoogle: () => Promise<void>;
  syncAllBlogsToFirebase: () => Promise<{ ok: boolean; count?: number; error?: string }>;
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

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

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

function mergeSettingsSafely(
  base: StoreSettings,
  incoming: Partial<StoreSettings> | undefined | null
): StoreSettings {
  if (!incoming || typeof incoming !== 'object') return base;

  const rawMethods = Array.isArray(incoming.acceptedPaymentMethods)
    ? incoming.acceptedPaymentMethods.map((m) =>
        (m as string) === 'Card' ? 'Stripe' : m
      )
    : base.acceptedPaymentMethods;

  const acceptedFiltered = rawMethods.filter(
    (m): m is PaymentMethodOption => m === 'Stripe'
  );
  const accepted: PaymentMethodOption[] =
    acceptedFiltered.length > 0 ? ['Stripe'] : ['Stripe'];

  const incomingSocials =
    incoming.socialLinks && typeof incoming.socialLinks === 'object'
      ? incoming.socialLinks
      : undefined;

  const rawInstagram = {
    ...base.socialLinks.instagram,
    ...(incomingSocials?.instagram ?? {}),
  };
  if (
    /^https?:\/\/(www\.)?instagram\.com\/fiftydollarshop\/?(\?.*)?$/i.test(
      rawInstagram.url.trim()
    )
  ) {
    rawInstagram.url = 'https://www.instagram.com/fiftydollarshop1/';
    rawInstagram.handle = '@fiftydollarshop1';
  }

  const socialLinks: SocialLinksMap = {
    instagram: rawInstagram,
    facebook: {
      ...base.socialLinks.facebook,
      ...(incomingSocials?.facebook ?? {}),
    },
    tiktok: {
      ...base.socialLinks.tiktok,
      ...(incomingSocials?.tiktok ?? {}),
    },
    youtube: {
      ...base.socialLinks.youtube,
      ...(incomingSocials?.youtube ?? {}),
    },
  };

  const heroProductIds = Array.isArray(incoming.heroProductIds)
    ? Array.from(
        new Set(
          incoming.heroProductIds
            .map((id) => String(id).trim())
            .filter(Boolean)
        )
      )
    : base.heroProductIds;

  const mergedBank = {
    ...base.bankTransferDetails,
    ...(incoming.bankTransferDetails ?? {}),
  };
  if (/nayapay/i.test(mergedBank.bankName) || /\//.test(mergedBank.bankName)) {
    mergedBank.bankName = 'WISE';
  }

  return {
    ...base,
    ...incoming,
    acceptedPaymentMethods: accepted,
    bankTransferDetails: mergedBank,
    socialLinks,
    heroProductIds,
    metaShop: {
      ...base.metaShop,
      ...(incoming.metaShop ?? {}),
    },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const initialCachedCatalog = (() => {
    const cached = readJsonStorage<{
      products?: Product[];
      categories?: CategoryDefinition[];
      cachedAt?: number;
    }>(CATALOG_CACHE_KEY, {});
    const validProds = Array.isArray(cached?.products) ? cached.products : [];
    const validCats = Array.isArray(cached?.categories) ? cached.categories : [];
    const validTs = typeof cached?.cachedAt === 'number' ? cached.cachedAt : null;
    return { validProds, validCats, validTs };
  })();

  const [products, setProducts] = useState<Product[]>(() => initialCachedCatalog.validProds);
  const [categories, setCategories] = useState<CategoryDefinition[]>(
    () => initialCachedCatalog.validCats
  );
  const [catalogLoading, setCatalogLoading] = useState<boolean>(
    () => initialCachedCatalog.validProds.length === 0
  );
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [missingCredentials, setMissingCredentials] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(
    () => initialCachedCatalog.validTs
  );

  const [blogs, setBlogs] = useState<BlogPost[]>(() => {
    const stored = readJsonStorage<BlogPost[]>(BLOGS_KEY, SEED_BLOGS);
    return Array.isArray(stored) ? stored : SEED_BLOGS;
  });

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const stored = readJsonStorage<Partial<StoreSettings>>(SETTINGS_KEY, DEFAULT_STORE_SETTINGS);
    return mergeSettingsSafely(DEFAULT_STORE_SETTINGS, stored);
  });

  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatusFlags>({
    stripeConfigured: false,
    stripeLinkConfigured: false,
    woocommerceWriteConfigured: false,
    metaConfigured: false,
  });

  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [adminOrdersSeenAt, setAdminOrdersSeenAt] = useState<string>('');
  const [latestNewOrderAlert, setLatestNewOrderAlert] = useState<StoreOrder | null>(null);
  const knownOrderNumbersRef = useRef<Set<string> | null>(null);

  // Admin auth token held ONLY in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState<boolean>(false);
  const [adminEnvPasswordActive, setAdminEnvPasswordActive] = useState<boolean>(false);
  const [adminAuthLoading, setAdminAuthLoading] = useState<boolean>(true);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatusFlags | null>(null);

  const isAdminAuthenticated = Boolean(adminToken);

  useEffect(() => {
    try {
      for (const legacyKey of LEGACY_KEYS_TO_PURGE) {
        localStorage.removeItem(legacyKey);
        sessionStorage.removeItem(legacyKey);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const serverBlogSlugsRef = useRef<Set<string> | null>(null);
  const autoSyncedLocalBlogsRef = useRef<boolean>(false);

  // Firebase Auth & Firestore Sync state (project: fifty-dollar-shop)
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState<boolean>(false);
  const [firebaseSyncing, setFirebaseSyncing] = useState<boolean>(false);
  const [firebaseSyncMessage, setFirebaseSyncMessage] = useState<string>('');
  const [firebaseSyncError, setFirebaseSyncError] = useState<string>('');

  useEffect(() => {
    void testConnection();
    const ALLOWED_ADMINS = new Set(['hamdan7394@gmail.com', 'xworkgroup123@gmail.com']);
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (
        user &&
        user.emailVerified &&
        user.email &&
        ALLOWED_ADMINS.has(user.email.trim().toLowerCase())
      ) {
        try {
          const idToken = await user.getIdToken();
          setAdminToken((prev) => prev ?? idToken);
        } catch {
          // Ignore token fetch failure
        }
      }
      setFirebaseAuthReady(true);
    });
    return () => unsub();
  }, []);

  const connectFirebaseGoogle = useCallback(async () => {
    setFirebaseSyncError('');
    setFirebaseSyncMessage('');
    try {
      const user = await signInWithGoogleFirebase();
      setFirebaseUser(user);
      setFirebaseSyncMessage(`Connected as ${user.email ?? 'Google Admin'}`);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setFirebaseSyncError(msg);
      return { ok: false, error: msg };
    }
  }, []);

  const disconnectFirebaseGoogle = useCallback(async () => {
    setFirebaseSyncError('');
    setFirebaseSyncMessage('');
    await signOutFirebase();
    setFirebaseUser(null);
  }, []);

  const syncAllBlogsToFirebase = useCallback(async () => {
    if (!auth.currentUser) {
      const msg = 'Please sign in with Google first to sync blogs to Firebase.';
      setFirebaseSyncError(msg);
      return { ok: false, error: msg };
    }
    setFirebaseSyncing(true);
    setFirebaseSyncError('');
    setFirebaseSyncMessage('');
    try {
      const { syncedCount, savedBlogs } = await syncBlogsBulkToFirestore(blogs);
      if (savedBlogs.length > 0) {
        serverBlogSlugsRef.current = new Set(savedBlogs.map((b) => b.slug));
        setBlogs((prev) => {
          const bySlug = new Map(savedBlogs.map((b) => [b.slug, b]));
          return prev.map((b) => bySlug.get(b.slug) ?? b);
        });
      }
      setFirebaseSyncMessage(
        `Synced ${syncedCount} blog post${syncedCount === 1 ? '' : 's'} with hosted images to Firebase (fifty-dollar-shop).`
      );
      return { ok: true, count: syncedCount };
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Failed to sync blogs to Firebase.';
      let friendly = raw;
      if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
        friendly =
          'Permission denied: Publish firestore.rules in fifty-dollar-shop Firebase Console and sign in with hamdan7394@gmail.com.';
      }
      setFirebaseSyncError(friendly);
      return { ok: false, error: friendly };
    } finally {
      setFirebaseSyncing(false);
    }
  }, [blogs]);

  useEffect(() => {
    let active = true;
    const loadServerMeta = async () => {
      try {
        const [payRes, adminRes, blogsRes] = await Promise.all([
          fetch('/api/payment/methods', { cache: 'no-store' }),
          fetch('/api/admin/status', { cache: 'no-store' }),
          fetch('/api/blogs', { cache: 'no-store' }),
        ]);

        if (active && payRes.ok && (payRes.headers.get('content-type') ?? '').includes('application/json')) {
          const payData = (await payRes.json()) as {
            ok?: boolean;
            settings?: Partial<StoreSettings>;
            gatewayStatus?: GatewayStatusFlags;
          };
          if (payData.ok && payData.settings) {
            setStoreSettings((prev) => mergeSettingsSafely(prev, payData.settings));
          }
          if (payData.gatewayStatus) {
            setGatewayStatus(payData.gatewayStatus);
          }
        }

        if (active && adminRes.ok && (adminRes.headers.get('content-type') ?? '').includes('application/json')) {
          const adminData = (await adminRes.json()) as {
            ok?: boolean;
            needsSetup?: boolean;
            envPasswordActive?: boolean;
          };
          if (adminData.ok) {
            setAdminNeedsSetup(Boolean(adminData.needsSetup));
            setAdminEnvPasswordActive(Boolean(adminData.envPasswordActive));
          }
        }

        if (active && blogsRes.ok && (blogsRes.headers.get('content-type') ?? '').includes('application/json')) {
          const blogsData = (await blogsRes.json()) as {
            ok?: boolean;
            blogs?: BlogPost[];
          };
          if (blogsData.ok && Array.isArray(blogsData.blogs) && blogsData.blogs.length > 0) {
            const serverBlogs = blogsData.blogs;
            serverBlogSlugsRef.current = new Set(serverBlogs.map((b) => b.slug));
            setBlogs((prev) => {
              const serverIds = new Set(serverBlogs.map((b) => b.id));
              const serverSlugs = new Set(serverBlogs.map((b) => b.slug));
              const localOnly = prev.filter(
                (b) => !serverIds.has(b.id) && !serverSlugs.has(b.slug)
              );
              return localOnly.length > 0 ? [...localOnly, ...serverBlogs] : serverBlogs;
            });
          }
        }
      } catch {
        // Ignore network errors if static-only host
      } finally {
        if (active) setAdminAuthLoading(false);
      }
    };

    void loadServerMeta();
    return () => {
      active = false;
    };
  }, []);

  // Auto-sync any browser-only blogs to the server once an admin signs in
  useEffect(() => {
    if (!adminToken || autoSyncedLocalBlogsRef.current || !serverBlogSlugsRef.current) {
      return;
    }
    const serverSlugs = serverBlogSlugsRef.current;
    const localOnly = blogs.filter((b) => !serverSlugs.has(b.slug));
    if (localOnly.length === 0) {
      autoSyncedLocalBlogsRef.current = true;
      return;
    }
    autoSyncedLocalBlogsRef.current = true;
    void fetch('/api/admin/blogs/bulk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ blogs: localOnly, mode: 'append' }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
        if (data?.ok && Array.isArray(data.blogs)) {
          serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
          setBlogs(data.blogs);
        }
      })
      .catch(() => {});
  }, [adminToken, blogs]);

  const refreshOrders = useCallback(async () => {
    if (!adminToken) {
      setOrders([]);
      setAdminOrdersSeenAt('');
      knownOrderNumbersRef.current = null;
      return;
    }
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        const currentUser = auth.currentUser;
        const emailLower = (currentUser?.email ?? '').trim().toLowerCase();
        const isGoogleAdmin =
          Boolean(currentUser?.emailVerified) &&
          (emailLower === 'hamdan7394@gmail.com' || emailLower === 'xworkgroup123@gmail.com');
        if (currentUser && isGoogleAdmin) {
          try {
            const refreshedToken = await currentUser.getIdToken(true);
            setAdminToken(refreshedToken);
            return;
          } catch {
            // Keep session active if transient refresh error occurs
            return;
          }
        }
        setAdminToken(null);
        setOrders([]);
        setAdminOrdersSeenAt('');
        knownOrderNumbersRef.current = null;
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          orders?: StoreOrder[];
          adminOrdersSeenAt?: string;
        };
        if (data.ok && Array.isArray(data.orders)) {
          const incomingOrders = data.orders;
          if (typeof data.adminOrdersSeenAt === 'string') {
            setAdminOrdersSeenAt(data.adminOrdersSeenAt);
          }
          if (knownOrderNumbersRef.current === null) {
            knownOrderNumbersRef.current = new Set(incomingOrders.map((o) => o.orderNumber));
          } else {
            const newlyArrived = incomingOrders.filter(
              (o) => !knownOrderNumbersRef.current!.has(o.orderNumber)
            );
            if (newlyArrived.length > 0) {
              newlyArrived.forEach((o) => knownOrderNumbersRef.current!.add(o.orderNumber));
              setLatestNewOrderAlert(newlyArrived[0]);
            }
          }
          setOrders(incomingOrders);
        }
      }
    } catch {
      // Ignore transient failure
    }
  }, [adminToken]);

  const unseenOrders = useMemo(() => {
    if (!isAdminAuthenticated || orders.length === 0) return [];
    if (!adminOrdersSeenAt) {
      return orders.filter((o) => o.status === 'Processing');
    }
    return orders.filter((o) => {
      if (o.createdAtIso) {
        return o.createdAtIso > adminOrdersSeenAt;
      }
      return o.status === 'Processing';
    });
  }, [isAdminAuthenticated, orders, adminOrdersSeenAt]);

  const dismissNewOrderAlert = useCallback(() => {
    setLatestNewOrderAlert(null);
  }, []);

  const markOrdersSeen = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setAdminOrdersSeenAt(nowIso);
    setLatestNewOrderAlert(null);
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/orders/mark-seen', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ seenAt: nowIso }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; adminOrdersSeenAt?: string };
        if (data.ok && typeof data.adminOrdersSeenAt === 'string') {
          setAdminOrdersSeenAt(data.adminOrdersSeenAt);
        }
      }
    } catch {
      // Ignore transient error
    }
  }, [adminToken]);

  const refreshSecurityStatus = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/security-status', {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean } & SecurityStatusFlags;
        if (data.ok) {
          setSecurityStatus({
            woocommerceConfigured: Boolean(data.woocommerceConfigured),
            stripeConfigured: Boolean(data.stripeConfigured),
            metaConfigured: Boolean(data.metaConfigured),
            adminEnvConfigured: Boolean(data.adminEnvConfigured),
            sessionSecretConfigured: Boolean(data.sessionSecretConfigured),
            needsSetup: Boolean(data.needsSetup),
            envPasswordActive: Boolean(data.envPasswordActive),
          });
        }
      }
    } catch {
      // Ignore
    }
  }, [adminToken]);

  const fetchAnalytics = useCallback(
    async (range: '24h' | '7d' | '30d' = '7d') => {
      if (!adminToken) return null;
      try {
        const res = await fetch(`/api/admin/analytics?range=${encodeURIComponent(range)}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: 'no-store',
        });
        const data = await safeParseJson<{
          ok: boolean;
          configured?: boolean;
          range?: '24h' | '7d' | '30d';
          websiteId?: string;
          dashboardUrl?: string;
          activeVisitors?: number;
          pageviews?: number;
          visitors?: number;
          visits?: number;
          bounceRatePct?: number;
          avgTimeSeconds?: number;
          topPages?: { label: string; count: number }[];
          topReferrers?: { label: string; count: number }[];
          error?: string;
        }>(res);
        if (!res.ok || !data) {
          return {
            ok: false,
            error: `Analytics endpoint returned HTTP ${res.status}.`,
          };
        }
        return data;
      } catch {
        return { ok: false, error: 'Unable to reach analytics API.' };
      }
    },
    [adminToken]
  );

  useEffect(() => {
    if (!adminToken) {
      setOrders([]);
      setAdminOrdersSeenAt('');
      setLatestNewOrderAlert(null);
      knownOrderNumbersRef.current = null;
      setSecurityStatus(null);
      return;
    }
    void refreshOrders();
    void refreshSecurityStatus();
    void (async () => {
      try {
        const settingsRes = await fetch('/api/admin/settings', {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: 'no-store',
        });
        if (settingsRes.ok) {
          const data = (await settingsRes.json()) as { ok?: boolean; settings?: Partial<StoreSettings> };
          if (data.ok && data.settings) {
            setStoreSettings((prev) => mergeSettingsSafely(prev, data.settings));
          }
        }
      } catch {
        // Ignore
      }
    })();

    const pollInterval = window.setInterval(() => {
      void refreshOrders();
    }, 5000);

    const onWindowWake = () => {
      if (document.visibilityState === 'visible') {
        void refreshOrders();
      }
    };
    window.addEventListener('focus', onWindowWake);
    document.addEventListener('visibilitychange', onWindowWake);

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', onWindowWake);
      document.removeEventListener('visibilitychange', onWindowWake);
    };
  }, [adminToken, refreshOrders, refreshSecurityStatus]);

  const refreshCatalog = useCallback(async (force = false) => {
    if (force) {
      setCatalogLoading(true);
    }
    setCatalogError(null);

    const localOverrides = normalizeCatalogOverrides(
      readJsonStorage<CatalogOverrides>(CATALOG_OVERRIDES_KEY, createEmptyCatalogOverrides())
    );

    const persistCache = (nextProds: Product[], nextCats: CategoryDefinition[], syncedTs: number) => {
      try {
        localStorage.setItem(
          CATALOG_CACHE_KEY,
          JSON.stringify({ products: nextProds, categories: nextCats, cachedAt: syncedTs })
        );
      } catch {
        // Ignore storage quota errors
      }
    };

    try {
      const apiUrl = force
        ? '/api/woocommerce/catalog?refresh=1'
        : '/api/woocommerce/catalog';
      try {
        const response = await fetch(apiUrl, force ? { cache: 'no-store' } : undefined);
        const contentType = response.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const data = (await response.json()) as WooCatalogResponse;
          if (response.ok && data.ok && Array.isArray(data.products) && data.products.length > 0) {
            const serverOverrides = normalizeCatalogOverrides(data.overrides);
            const serverProds = data.products;
            const serverCats = Array.isArray(data.categories) ? data.categories : [];
            const syncedAt = data.fetchedAt ?? Date.now();

            if (
              hasCatalogOverrides(localOverrides) &&
              localOverrides.updatedAt > serverOverrides.updatedAt
            ) {
              const merged = applyCatalogOverrides(serverProds, serverCats, localOverrides);
              setProducts(merged.products);
              setCategories(merged.categories);
              persistCache(merged.products, merged.categories, syncedAt);
            } else {
              if (serverOverrides.updatedAt > localOverrides.updatedAt) {
                try {
                  localStorage.setItem(CATALOG_OVERRIDES_KEY, JSON.stringify(serverOverrides));
                } catch {
                  // ignore quota errors
                }
              }
              setProducts(serverProds);
              setCategories(serverCats);
              persistCache(serverProds, serverCats, syncedAt);
            }
            setMissingCredentials(false);
            setCatalogError(null);
            setLastSyncedAt(syncedAt);
            return;
          }
          if (data.missingCredentials) {
            setMissingCredentials(true);
          }
        }
      } catch {
        // Fall through to PHP / static hosting relays
      }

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
            const merged = applyCatalogOverrides(mapped.products, mapped.categories, localOverrides);
            setProducts(merged.products);
            setCategories(merged.categories);
            setMissingCredentials(false);
            setCatalogError(null);
            setLastSyncedAt(Date.now());
            return;
          }
        }
      } catch {
        // Fall through to direct WooCommerce Store API
      }

      const storeBase =
        'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';
      const [catsRes, prodsRes] = await Promise.all([
        fetch(`${storeBase}products/categories?per_page=100`, { cache: 'no-store' }),
        fetch(`${storeBase}products?per_page=100`, { cache: 'no-store' }),
      ]);
      const catsType = catsRes.headers.get('content-type') ?? '';
      const prodsType = prodsRes.headers.get('content-type') ?? '';
      if (prodsRes.ok && prodsType.includes('application/json')) {
        const rawProducts = (await prodsRes.json()) as WcProductRaw[];
        const rawCategories =
          catsRes.ok && catsType.includes('application/json')
            ? ((await catsRes.json()) as WcCategoryRaw[])
            : [];
        if (Array.isArray(rawProducts) && rawProducts.length > 0) {
          const mapped = mapWooRawPayload(rawCategories, rawProducts);
          const merged = applyCatalogOverrides(mapped.products, mapped.categories, localOverrides);
          setProducts(merged.products);
          setCategories(merged.categories);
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

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(storeSettings));
    } catch {
      // Ignore quota errors
    }
  }, [storeSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(BLOGS_KEY, JSON.stringify(blogs));
    } catch {
      // Ignore quota errors
    }
  }, [blogs]);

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
          const parsed = JSON.parse(e.newValue) as Partial<StoreSettings>;
          setStoreSettings((prev) => mergeSettingsSafely(prev, parsed));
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

  const mutateLocalCatalogOverrides = useCallback(
    (updater: (prev: CatalogOverrides) => CatalogOverrides) => {
      const current = normalizeCatalogOverrides(
        readJsonStorage<CatalogOverrides>(CATALOG_OVERRIDES_KEY, createEmptyCatalogOverrides())
      );
      const next = updater(current);
      try {
        localStorage.setItem(CATALOG_OVERRIDES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    },
    []
  );

  const addProduct = useCallback(
    (product: Product) => {
      setProducts((prev) => [product, ...prev]);
      mutateLocalCatalogOverrides((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        addedProducts: [product, ...prev.addedProducts.filter((p) => p.id !== product.id)],
        deletedProductIds: prev.deletedProductIds.filter((id) => id !== product.id),
      }));
      if (adminToken) {
        void fetch('/api/admin/catalog/products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(product),
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides]
  );

  const updateProduct = useCallback(
    (productId: string, updated: Product) => {
      setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
      mutateLocalCatalogOverrides((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        addedProducts: prev.addedProducts.map((p) => (p.id === productId ? updated : p)),
        updatedProducts: { ...prev.updatedProducts, [productId]: updated },
        deletedProductIds: prev.deletedProductIds.filter((id) => id !== productId),
      }));
      if (adminToken) {
        void fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(updated),
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      mutateLocalCatalogOverrides((prev) => {
        const nextUpdated = { ...prev.updatedProducts };
        delete nextUpdated[productId];
        return {
          ...prev,
          updatedAt: Date.now(),
          addedProducts: prev.addedProducts.filter((p) => p.id !== productId),
          updatedProducts: nextUpdated,
          deletedProductIds: Array.from(new Set([...prev.deletedProductIds, productId])),
        };
      });
      if (adminToken) {
        void fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides]
  );

  const addCategory = useCallback(
    (category: CategoryDefinition) => {
      setCategories((prev) => [...prev, category]);
      mutateLocalCatalogOverrides((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        addedCategories: [...prev.addedCategories.filter((c) => c.id !== category.id), category],
        deletedCategoryIds: prev.deletedCategoryIds.filter((id) => id !== category.id),
      }));
      if (adminToken) {
        void fetch('/api/admin/catalog/categories', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(category),
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides]
  );

  const updateCategory = useCallback(
    (originalId: string, updated: CategoryDefinition) => {
      setCategories((prev) => prev.map((c) => (c.id === originalId ? updated : c)));
      if (originalId !== updated.id) {
        setProducts((prev) =>
          prev.map((p) => (p.category === originalId ? { ...p, category: updated.id } : p))
        );
      }
      mutateLocalCatalogOverrides((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        addedCategories: prev.addedCategories.map((c) => (c.id === originalId ? updated : c)),
        updatedCategories: { ...prev.updatedCategories, [originalId]: updated },
        deletedCategoryIds: prev.deletedCategoryIds.filter((id) => id !== originalId),
      }));
      if (adminToken) {
        void fetch(`/api/admin/catalog/categories/${encodeURIComponent(originalId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(updated),
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides]
  );

  const deleteCategory = useCallback(
    (categoryId: string, removeLinkedProducts = true) => {
      const linkedProductIds = removeLinkedProducts
        ? products.filter((p) => productBelongsToCategory(p, categoryId)).map((p) => p.id)
        : [];
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      if (removeLinkedProducts) {
        setProducts((prev) => prev.filter((p) => !productBelongsToCategory(p, categoryId)));
      }
      mutateLocalCatalogOverrides((prev) => {
        const nextUpdatedCats = { ...prev.updatedCategories };
        delete nextUpdatedCats[categoryId];
        const linkedSet = new Set(linkedProductIds);
        const nextUpdatedProds = { ...prev.updatedProducts };
        for (const pid of linkedProductIds) delete nextUpdatedProds[pid];
        return {
          ...prev,
          updatedAt: Date.now(),
          addedCategories: prev.addedCategories.filter((c) => c.id !== categoryId),
          updatedCategories: nextUpdatedCats,
          deletedCategoryIds: Array.from(new Set([...prev.deletedCategoryIds, categoryId])),
          addedProducts: prev.addedProducts.filter((p) => !linkedSet.has(p.id)),
          updatedProducts: nextUpdatedProds,
          deletedProductIds: Array.from(new Set([...prev.deletedProductIds, ...linkedProductIds])),
        };
      });
      if (adminToken) {
        void fetch(`/api/admin/catalog/categories/${encodeURIComponent(categoryId)}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ linkedProductIds }),
        }).catch(() => {});
      }
    },
    [adminToken, mutateLocalCatalogOverrides, products]
  );

  const updateStoreSettings = useCallback((patch: Partial<StoreSettings>) => {
    setStoreSettings((prev) => mergeSettingsSafely(prev, patch));
  }, []);

  const saveStoreSettings = useCallback(
    async (overrideSettings?: StoreSettings) => {
      const payload = overrideSettings ?? storeSettings;
      if (!adminToken) {
        return { ok: false, error: 'Admin authentication required.' };
      }
      try {
        const res = await fetch('/api/admin/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          setAdminToken(null);
          return { ok: false, error: 'Admin session expired. Please sign in again.' };
        }
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          settings?: StoreSettings;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error ?? 'Failed to save store settings.' };
        }
        if (data.settings) {
          const synced = mergeSettingsSafely(storeSettings, data.settings);
          setStoreSettings(synced);
          setGatewayStatus((prev) => ({
            ...prev,
            stripeLinkConfigured: Boolean(synced.stripePaymentLinkUrl),
          }));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while saving settings.' };
      }
    },
    [adminToken, storeSettings]
  );

  const toggleHeroProduct = useCallback(
    async (productId: string) => {
      const currentIds = storeSettings.heroProductIds ?? [];
      const exists = currentIds.includes(productId);
      const nextIds = exists
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId];
      const nextSettings: StoreSettings = {
        ...storeSettings,
        heroProductIds: nextIds,
      };
      setStoreSettings(nextSettings);
      return await saveStoreSettings(nextSettings);
    },
    [storeSettings, saveStoreSettings]
  );

  const verifyStripeConnection = useCallback(async () => {
    if (!adminToken) {
      return { connected: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch('/api/admin/stripe/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await safeParseJson<{
        connected?: boolean;
        livemode?: boolean;
        currency?: string;
        error?: string;
      }>(res);
      if (!data) {
        return {
          connected: false,
          error: `Stripe verification route returned HTTP ${res.status}.`,
        };
      }
      return {
        connected: Boolean(data.connected),
        livemode: data.livemode,
        currency: data.currency,
        error: data.error,
      };
    } catch {
      return { connected: false, error: 'Network error contacting verification route.' };
    }
  }, [adminToken]);

  const verifyMetaConnection = useCallback(async (overrideCatalogId?: string) => {
    try {
      const res = await fetch('/api/meta/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          overrideCatalogId ? { catalogId: overrideCatalogId } : {}
        ),
      });
      const data = await safeParseJson<{
        connected?: boolean;
        catalogId?: string;
        catalogName?: string;
        productCount?: number;
        vertical?: string;
        error?: string;
      }>(res);
      if (!data) {
        return {
          connected: false,
          error: `Meta verification route returned HTTP ${res.status}.`,
        };
      }
      if (data.connected) {
        setGatewayStatus((prev) => ({ ...prev, metaConfigured: true }));
      }
      return {
        connected: Boolean(data.connected),
        catalogId: data.catalogId,
        catalogName: data.catalogName,
        productCount: data.productCount,
        vertical: data.vertical,
        error: data.error,
      };
    } catch {
      return { connected: false, error: 'Network error contacting Meta verification route.' };
    }
  }, []);

  const syncMetaCatalog = useCallback(
    async (overrideCatalogId?: string, overrideDomain?: string) => {
      const targetCatalogId = overrideCatalogId ?? storeSettings.metaShop.catalogId;
      const targetDomain = overrideDomain ?? storeSettings.metaShop.domain;
      try {
        const res = await fetch('/api/meta/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            catalogId: targetCatalogId,
            domain: targetDomain,
          }),
        });
        const data = await safeParseJson<{
          ok?: boolean;
          syncedCount?: number;
          catalogId?: string;
          lastSyncedAt?: string;
          syncedProductIds?: string[];
          message?: string;
          error?: string;
          validationErrors?: string[];
        }>(res);
        if (!data) {
          return {
            ok: false,
            syncedCount: 0,
            catalogId: targetCatalogId,
            message: `Meta sync endpoint returned HTTP ${res.status}.`,
          };
        }
        const resolvedMessage =
          data.message ?? data.error ?? 'Unable to sync catalog with Meta Shop.';
        if (data.ok) {
          setGatewayStatus((prev) => ({ ...prev, metaConfigured: true }));
          setStoreSettings((prev) => ({
            ...prev,
            metaShop: {
              ...prev.metaShop,
              catalogId: data.catalogId ?? targetCatalogId,
              domain: targetDomain,
              lastSyncedAt: data.lastSyncedAt ?? new Date().toISOString(),
              lastSyncedCount: data.syncedCount ?? prev.metaShop.lastSyncedCount,
              lastSyncMessage: resolvedMessage,
              syncedProductIds: data.syncedProductIds ?? products.map((p) => p.id),
            },
          }));
        }
        return {
          ok: Boolean(data.ok),
          syncedCount: data.syncedCount ?? 0,
          catalogId: data.catalogId ?? targetCatalogId,
          message: resolvedMessage,
          validationErrors: data.validationErrors,
        };
      } catch {
        return {
          ok: false,
          syncedCount: 0,
          catalogId: targetCatalogId,
          message: 'Network error reaching Meta Shop sync server.',
        };
      }
    },
    [products, storeSettings.metaShop.catalogId, storeSettings.metaShop.domain]
  );

  const updateOrderStatus = useCallback(
    async (orderNumber: string, status: OrderStatus) => {
      if (!adminToken) return;
      try {
        const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          setOrders((prev) =>
            prev.map((o) => (o.orderNumber === orderNumber ? { ...o, status } : o))
          );
        }
      } catch {
        // Ignore
      }
    },
    [adminToken]
  );

  const deleteOrder = useCallback(
    async (orderNumber: string) => {
      if (!adminToken) return;
      try {
        const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
        }
      } catch {
        // Ignore
      }
    },
    [adminToken]
  );

  const claimAdminPassword = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await safeParseJson<{ ok?: boolean; token?: string; error?: string }>(res);
      if (!data) {
        return {
          ok: false,
          error: `Authentication service unavailable (HTTP ${res.status}). Ensure backend API is deployed.`,
        };
      }
      if (!res.ok || !data.ok || !data.token) {
        return { ok: false, error: data.error ?? 'Unable to initialize admin password.' };
      }
      setAdminNeedsSetup(false);
      setAdminToken(data.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach server for admin setup.' };
    }
  }, []);

  const loginAdmin = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await safeParseJson<{ ok?: boolean; token?: string; error?: string }>(res);
      if (!data) {
        return {
          ok: false,
          error: `Authentication service unavailable (HTTP ${res.status}). Ensure backend API is deployed.`,
        };
      }
      if (!res.ok || !data.ok || !data.token) {
        return { ok: false, error: data.error ?? 'Incorrect administrator password.' };
      }
      setAdminToken(data.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  }, []);

  const loginAdminWithGoogle = useCallback(async () => {
    try {
      const user = await signInWithGoogleFirebase();
      const emailLower = (user.email ?? '').trim().toLowerCase();
      if (
        !user.emailVerified ||
        (emailLower !== 'hamdan7394@gmail.com' && emailLower !== 'xworkgroup123@gmail.com')
      ) {
        await signOutFirebase();
        setFirebaseUser(null);
        return {
          ok: false,
          error: `Access denied for ${emailLower || 'this account'}. Sign in with hamdan7394@gmail.com.`,
        };
      }
      const idToken = await user.getIdToken(true);
      // Verify server-side when backend is available, and use the stateless Google ID token directly
      // so every Vercel serverless container accepts it without depending on an ephemeral SESSION_SECRET.
      try {
        const res = await fetch('/api/admin/google-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });
        if (res.status === 403) {
          const data = await safeParseJson<{ error?: string }>(res);
          await signOutFirebase();
          setFirebaseUser(null);
          return {
            ok: false,
            error:
              data?.error ??
              'Access denied. Sign in with hamdan7394@gmail.com to open Admin.',
          };
        }
      } catch {
        // Proceed with the verified Firebase ID token
      }
      setFirebaseUser(user);
      setAdminToken(idToken);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, error: 'Google sign-in popup was closed. Please try again.' };
      }
      return { ok: false, error: msg };
    }
  }, []);

  const logoutAdmin = useCallback(() => {
    void signOutFirebase().catch(() => {});
    setFirebaseUser(null);
    setAdminToken(null);
    setOrders([]);
    setAdminOrdersSeenAt('');
    setLatestNewOrderAlert(null);
    knownOrderNumbersRef.current = null;
  }, []);

  const changeAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!adminToken) {
        return { ok: false, error: 'Admin session required.' };
      }
      try {
        const res = await fetch('/api/admin/password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await safeParseJson<{ ok?: boolean; error?: string }>(res);
        if (!data || !res.ok || !data.ok) {
          return { ok: false, error: data?.error ?? 'Failed to update password.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating password.' };
      }
    },
    [adminToken]
  );

  const getBlogBySlug = useCallback(
    (slug: string | undefined) => {
      if (!slug) return undefined;
      return blogs.find((b) => b.slug === slug);
    },
    [blogs]
  );

  const addBlog = useCallback(
    (blog: BlogPost) => {
      setBlogs((prev) => [blog, ...prev]);
      if (auth.currentUser) {
        setFirebaseSyncError('');
        void saveBlogToFirestore(blog)
          .then((saved) => {
            setBlogs((prev) => prev.map((b) => (b.id === blog.id ? saved : b)));
            setFirebaseSyncMessage(`Published "${saved.title}" to Firebase.`);
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : 'Failed to save blog to Firebase.';
            setFirebaseSyncError(msg);
          });
      }
      if (adminToken) {
        void fetch('/api/admin/blogs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(blog),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
            if (data?.ok && Array.isArray(data.blogs) && !auth.currentUser) {
              serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
              setBlogs(data.blogs);
            }
          })
          .catch(() => {});
      }
    },
    [adminToken]
  );

  const addBlogsBulk = useCallback(
    (newBlogs: BlogPost[], mode: 'append' | 'replace' = 'append') => {
      if (mode === 'replace') {
        setBlogs(newBlogs);
      } else {
        // Upsert by slug so re-uploading a CSV + images updates existing blogs in-place instead of duplicating
        setBlogs((prev) => {
          const incomingBySlug = new Map(newBlogs.map((item) => [item.slug, item]));
          const updatedExisting = prev.map((existing) => {
            const match = incomingBySlug.get(existing.slug);
            if (!match) return existing;
            incomingBySlug.delete(existing.slug);
            return {
              ...match,
              id: existing.id,
            };
          });
          return [...Array.from(incomingBySlug.values()), ...updatedExisting];
        });
      }
      if (auth.currentUser) {
        setFirebaseSyncError('');
        setFirebaseSyncMessage(`Uploading ${newBlogs.length} blogs & hosted images to Firebase...`);
        void syncBlogsBulkToFirestore(newBlogs)
          .then(({ syncedCount, savedBlogs }) => {
            setBlogs((prev) => {
              const savedBySlug = new Map(savedBlogs.map((b) => [b.slug, b]));
              return prev.map((b) => savedBySlug.get(b.slug) ?? b);
            });
            setFirebaseSyncMessage(
              `Synced ${syncedCount} blogs with hosted cover & infographic URLs to Firebase.`
            );
          })
          .catch((err) => {
            setFirebaseSyncMessage('');
            const msg = err instanceof Error ? err.message : 'Failed to sync bulk blogs to Firebase.';
            setFirebaseSyncError(msg);
          });
      }
      if (adminToken) {
        void fetch('/api/admin/blogs/bulk', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ blogs: newBlogs, mode }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
            if (data?.ok && Array.isArray(data.blogs) && !auth.currentUser) {
              serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
              setBlogs(data.blogs);
            }
          })
          .catch(() => {});
      }
    },
    [adminToken]
  );

  const updateBlog = useCallback(
    (blogId: string, updated: BlogPost) => {
      setBlogs((prev) => prev.map((b) => (b.id === blogId ? updated : b)));
      if (auth.currentUser) {
        setFirebaseSyncError('');
        void saveBlogToFirestore({ ...updated, id: blogId })
          .then((saved) => {
            setBlogs((prev) => prev.map((b) => (b.id === blogId ? saved : b)));
            setFirebaseSyncMessage(`Updated "${saved.title}" in Firebase.`);
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : 'Failed to update blog in Firebase.';
            setFirebaseSyncError(msg);
          });
      }
      if (adminToken) {
        void fetch(`/api/admin/blogs/${encodeURIComponent(blogId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(updated),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
            if (data?.ok && Array.isArray(data.blogs) && !auth.currentUser) {
              serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
              setBlogs(data.blogs);
            }
          })
          .catch(() => {});
      }
    },
    [adminToken]
  );

  const deleteBlog = useCallback(
    (blogId: string) => {
      setBlogs((prev) => prev.filter((b) => b.id !== blogId));
      if (auth.currentUser) {
        setFirebaseSyncError('');
        void deleteBlogFromFirestore(blogId)
          .then(() => {
            setFirebaseSyncMessage('Deleted blog post from Firebase.');
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : 'Failed to delete blog from Firebase.';
            setFirebaseSyncError(msg);
          });
      }
      if (adminToken) {
        void fetch(`/api/admin/blogs/${encodeURIComponent(blogId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
            if (data?.ok && Array.isArray(data.blogs) && !auth.currentUser) {
              serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
              setBlogs(data.blogs);
            }
          })
          .catch(() => {});
      }
    },
    [adminToken]
  );

  const resetBlogsToDefaults = useCallback(() => {
    setBlogs(SEED_BLOGS);
    if (auth.currentUser) {
      setFirebaseSyncError('');
      void seedDefaultBlogsInFirestore()
        .then(({ syncedCount }) => {
          setFirebaseSyncMessage(`Seeded ${syncedCount} default blogs to Firebase.`);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Failed to seed default blogs.';
          setFirebaseSyncError(msg);
        });
    }
    if (adminToken) {
      void fetch('/api/admin/blogs/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { ok?: boolean; blogs?: BlogPost[] } | null) => {
          if (data?.ok && Array.isArray(data.blogs) && !auth.currentUser) {
            serverBlogSlugsRef.current = new Set(data.blogs.map((b) => b.slug));
            setBlogs(data.blogs);
          }
        })
        .catch(() => {});
    }
  }, [adminToken]);

  const resetCatalogToDefaults = useCallback(() => {
    try {
      localStorage.removeItem(CATALOG_OVERRIDES_KEY);
    } catch {
      // ignore storage access errors
    }
    if (adminToken) {
      void fetch('/api/admin/catalog/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      })
        .catch(() => {})
        .finally(() => {
          void refreshCatalog(true);
        });
    } else {
      void refreshCatalog(true);
    }
    setStoreSettings(DEFAULT_STORE_SETTINGS);
    setBlogs(SEED_BLOGS);
  }, [adminToken, refreshCatalog]);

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
    gatewayStatus,
    securityStatus,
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
    saveStoreSettings,
    toggleHeroProduct,
    verifyStripeConnection,
    verifyMetaConnection,
    syncMetaCatalog,
    refreshOrders,
    adminOrdersSeenAt,
    unseenOrders,
    latestNewOrderAlert,
    dismissNewOrderAlert,
    markOrdersSeen,
    updateOrderStatus,
    deleteOrder,
    isAdminAuthenticated,
    adminNeedsSetup,
    adminEnvPasswordActive,
    adminAuthLoading,
    claimAdminPassword,
    loginAdmin,
    loginAdminWithGoogle,
    logoutAdmin,
    changeAdminPassword,
    refreshSecurityStatus,
    fetchAnalytics,
    blogs,
    firebaseUser,
    firebaseAuthReady,
    firebaseSyncing,
    firebaseSyncMessage,
    firebaseSyncError,
    connectFirebaseGoogle,
    disconnectFirebaseGoogle,
    syncAllBlogsToFirebase,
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
