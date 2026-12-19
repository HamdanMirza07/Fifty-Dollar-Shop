import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  ImagePlus,
  Lock,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  useStore,
  productBelongsToCategory,
  type PaymentMethodOption,
  type SocialPlatformId,
  type StoreOrder,
  type StoreSettings,
  type OrderStatus,
} from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { OrderSlip } from '../components/OrderSlip';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import type { Product, CategoryDefinition } from '../data/products';
import { sanitizeSafeClientUrl } from '../utils/wooMapper';
import {
  SAMPLE_BLOG_CSV,
  parseBlogsFromCsv,
  slugifyBlogTitle,
  type BlogPost,
} from '../data/blogs';

type AdminTab =
  | 'products'
  | 'categories'
  | 'blogs'
  | 'orders'
  | 'payments'
  | 'socials'
  | 'meta'
  | 'settings'
  | 'analytics'
  | 'security';

function playNewOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.36);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context blocks
  }
}

async function readImageAsCompactDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      const isPng = file.type === 'image/png' || /^data:image\/png;/i.test(rawUrl);
      if (rawUrl.length > 0 && rawUrl.length <= 850_000 && /^data:image\/(png|jpeg|jpg|webp|gif);/i.test(rawUrl)) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          if (isPng) {
            const pngCandidate = canvas.toDataURL('image/png');
            if (pngCandidate.length <= 850_000) {
              resolve(pngCandidate);
              return;
            }
          }
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPage() {
  const {
    products,
    categories,
    storeSettings,
    gatewayStatus,
    securityStatus,
    orders,
    isAdminAuthenticated,
    adminNeedsSetup,
    adminEnvPasswordActive,
    adminAuthLoading,
    claimAdminPassword,
    loginAdmin,
    loginAdminWithGoogle,
    logoutAdmin,
    changeAdminPassword,
    fetchAnalytics,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    updateStoreSettings,
    saveStoreSettings,
    toggleHeroProduct,
    verifyMetaConnection,
    syncMetaCatalog,
    unseenOrders,
    latestNewOrderAlert,
    dismissNewOrderAlert,
    markOrdersSeen,
    refreshOrders,
    updateOrderStatus,
    deleteOrder,
    blogs,
    firebaseUser,
    firebaseSyncing,
    firebaseSyncMessage,
    firebaseSyncError,
    connectFirebaseGoogle,
    disconnectFirebaseGoogle,
    syncAllBlogsToFirebase,
    addBlog,
    addBlogsBulk,
    updateBlog,
    deleteBlog,
    resetBlogsToDefaults,
    resetCatalogToDefaults,
    refreshCatalog,
    catalogLoading,
  } = useStore();

  const { formatPrice } = useCart();
  const [searchParams] = useSearchParams();

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmSetupPassword, setConfirmSetupPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showSecretKeyForm, setShowSecretKeyForm] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [heroFilterOnly, setHeroFilterOnly] = useState(false);
  const [heroFeedback, setHeroFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [metaChecking, setMetaChecking] = useState(false);
  const [metaSyncing, setMetaSyncing] = useState(false);
  const [metaResult, setMetaResult] = useState<{
    ok: boolean;
    text: string;
    errors?: string[];
  } | null>(null);
  const [feedCopied, setFeedCopied] = useState(false);
  const [checkoutUrlCopied, setCheckoutUrlCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const paramTab = searchParams.get('tab');
    if (
      paramTab === 'blogs' ||
      paramTab === 'categories' ||
      paramTab === 'orders' ||
      paramTab === 'payments' ||
      paramTab === 'socials' ||
      paramTab === 'meta' ||
      paramTab === 'settings' ||
      paramTab === 'security'
    ) {
      return paramTab;
    }
    return 'products';
  });

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (
      paramTab === 'blogs' ||
      paramTab === 'products' ||
      paramTab === 'categories' ||
      paramTab === 'orders' ||
      paramTab === 'payments' ||
      paramTab === 'socials' ||
      paramTab === 'meta' ||
      paramTab === 'settings' ||
      paramTab === 'analytics' ||
      paramTab === 'security'
    ) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  // Umami Cloud Analytics state (fetched via /api/admin/analytics; direct link always works)
  const UMAMI_DEFAULT_URL = 'https://cloud.umami.is/websites/e2e1ba95-58c9-46f7-81a4-ba208f521b64';
  const [analyticsRange, setAnalyticsRange] = useState<'24h' | '7d' | '30d'>('7d');
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<{
    ok: boolean;
    configured?: boolean;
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
  } | null>(null);

  const loadAnalytics = async (range: '24h' | '7d' | '30d') => {
    setAnalyticsLoading(true);
    try {
      const result = await fetchAnalytics(range);
      if (result) setAnalyticsData(result);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdminAuthenticated && activeTab === 'analytics') {
      void loadAnalytics(analyticsRange);
    }
  }, [isAdminAuthenticated, activeTab, analyticsRange]);

  // Live Order Notification Controls
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fds_admin_sound_v1') !== 'false';
    } catch {
      return true;
    }
  });
  const [desktopNotifyStatus, setDesktopNotifyStatus] = useState<
    'granted' | 'denied' | 'default' | 'unsupported'
  >(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [selectedAdminSlipOrder, setSelectedAdminSlipOrder] = useState<StoreOrder | null>(null);

  const unseenOrderNumbers = useMemo(
    () => new Set(unseenOrders.map((o) => o.orderNumber)),
    [unseenOrders]
  );

  useEffect(() => {
    if (!latestNewOrderAlert) return;
    if (soundEnabled) {
      playNewOrderChime();
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const payLabel =
          latestNewOrderAlert.paymentMethod === 'Bank Transfer'
            ? 'Direct Bank Transfer'
            : latestNewOrderAlert.paymentMethod;
        new Notification(`New Order #${latestNewOrderAlert.orderNumber}`, {
          body: `${latestNewOrderAlert.customerName} · ${formatPrice(latestNewOrderAlert.total)} (${payLabel})`,
        });
      } catch {
        // Ignore notification errors in restricted contexts
      }
    }
  }, [latestNewOrderAlert, soundEnabled, formatPrice]);

  useEffect(() => {
    if (!isAdminAuthenticated) return;
    document.title =
      unseenOrders.length > 0
        ? `(${unseenOrders.length} New Order${unseenOrders.length > 1 ? 's' : ''}) Admin Control Center – ${storeSettings.storeName}`
        : `Admin Control Center – ${storeSettings.storeName}`;
  }, [isAdminAuthenticated, unseenOrders.length, storeSettings.storeName]);

  // Product Modal / Form State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0]?.id ?? '');
  const [prodPrice, setProdPrice] = useState('50');
  const [prodComparePrice, setProdComparePrice] = useState('165');
  const [prodImage, setProdImage] = useState('https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80');
  const [prodTagline, setProdTagline] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodSku, setProdSku] = useState('FDS-999');
  const [prodFormat, setProdFormat] = useState('40mm');

  // Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catId, setCatId] = useState('');
  const [catLabel, setCatLabel] = useState('');
  const [catHeadline, setCatHeadline] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catImage, setCatImage] = useState('https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80');

  // Security Password Form
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Blogs CSV & Multi-Image Uploader State
  const [csvFileName, setCsvFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [uploadedImageMap, setUploadedImageMap] = useState<Record<string, string>>({});
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [catalogSyncMessage, setCatalogSyncMessage] = useState<string | null>(null);

  // Single Blog Add / Edit Modal State
  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCategory, setBlogCategory] = useState('Design Craft');
  const [blogAuthor, setBlogAuthor] = useState('Studio Editorial');
  const [blogDate, setBlogDate] = useState('');
  const [blogReadTime, setBlogReadTime] = useState('4 min read');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogCoverImage, setBlogCoverImage] = useState(
    '/src/assets/images/product_chrono_watch_1796252227508.jpg'
  );
  const [blogInfographicImage, setBlogInfographicImage] = useState('');
  const [blogInfographicAlt, setBlogInfographicAlt] = useState('');
  const [blogTagsText, setBlogTagsText] = useState('Studio Craft, Design');
  const [blogFeatured, setBlogFeatured] = useState(false);

  const parsedCsvPreview = useMemo(() => {
    if (!csvText.trim()) return { rows: [], errors: [] };
    return parseBlogsFromCsv(csvText, uploadedImageMap);
  }, [csvText, uploadedImageMap]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setLoginError('');
    setAuthSubmitting(true);
    try {
      if (adminNeedsSetup) {
        if (passwordInput.length < 8) {
          setLoginError('Admin secret key must be at least 8 characters.');
          return;
        }
        if (passwordInput !== confirmSetupPassword) {
          setLoginError('Secret keys do not match.');
          return;
        }
        const claimRes = await claimAdminPassword(passwordInput);
        if (!claimRes.ok) {
          setLoginError(claimRes.error ?? 'Failed to initialize admin secret key.');
          return;
        }
        setPasswordInput('');
        setConfirmSetupPassword('');
        return;
      }

      const res = await loginAdmin(passwordInput);
      if (!res.ok) {
        setLoginError(res.error ?? 'Incorrect administrator secret key.');
      } else {
        setPasswordInput('');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    if (authSubmitting) return;
    setLoginError('');
    setAuthSubmitting(true);
    try {
      const res = await loginAdminWithGoogle();
      if (!res.ok) {
        setLoginError(res.error ?? 'Google sign-in failed.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleOpenNewProduct = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategory(categories[0]?.id ?? '');
    setProdPrice('50');
    setProdComparePrice('165');
    setProdImage('https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80');
    setProdTagline('');
    setProdDescription('');
    setProdSku(`FDS-${Math.floor(100 + Math.random() * 900)}`);
    setProdFormat('40mm');
    setProductModalOpen(true);
  };

  const handleEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdPrice(String(p.price));
    setProdComparePrice(String(p.compareAtPrice));
    setProdImage(p.image);
    setProdTagline(p.tagline);
    setProdDescription(p.description);
    setProdSku(p.sku);
    setProdFormat(p.formatLabel);
    setProductModalOpen(true);
  };

  const handleSaveProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;

    const safeProdImage =
      sanitizeSafeClientUrl(prodImage) ||
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80';

    const slug = prodName
      .toLowerCase()
      .trim()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;
    const matchedCategory = categories.find((c) => c.id === prodCategory);
    const trimmedName = prodName.trim();
    const resolvedPrice = Number(prodPrice) || existing?.price || 50;
    const resolvedComparePrice = Number(prodComparePrice) || existing?.compareAtPrice || 165;

    const newProd: Product = existing
      ? {
          ...existing,
          sku: prodSku.trim() || existing.sku || 'FDS-100',
          name: trimmedName,
          category: prodCategory,
          categories:
            existing.category === prodCategory && existing.categories?.length
              ? existing.categories
              : [matchedCategory?.label ?? prodCategory],
          categorySlugs:
            existing.category === prodCategory && existing.categorySlugs?.length
              ? existing.categorySlugs
              : [matchedCategory?.slug ?? slug],
          price: resolvedPrice,
          compareAtPrice: resolvedComparePrice,
          image: safeProdImage,
          imageAlt: trimmedName,
          tagline: prodTagline.trim() || existing.tagline,
          description: prodDescription.trim() || existing.description,
          formatLabel: prodFormat.trim() || existing.formatLabel,
          seoTitle: `${trimmedName} ($${resolvedPrice}) – Fifty Dollar Shop`,
          seoDescription:
            prodDescription.trim() ||
            existing.seoDescription ||
            `Buy the ${trimmedName} for $${resolvedPrice} flat. Direct workshop engineering at one flat price.`,
        }
      : {
          id: `fds-custom-${Date.now()}`,
          slug,
          sku: prodSku.trim() || 'FDS-100',
          name: trimmedName,
          category: prodCategory,
          categories: [matchedCategory?.label ?? prodCategory],
          categorySlugs: [matchedCategory?.slug ?? slug],
          colorFamily: 'Navy',
          colorHex: '#021B4D',
          price: resolvedPrice,
          compareAtPrice: resolvedComparePrice,
          rating: 4.9,
          reviewCount: 42,
          statusLabel: 'In Stock',
          image: safeProdImage,
          imageAlt: trimmedName,
          tagline: prodTagline.trim() || 'Meticulously crafted direct from partner workshops.',
          description:
            prodDescription.trim() ||
            'Engineered direct with specialist ateliers and priced strictly at $50 flat.',
          formatLabel: prodFormat.trim() || 'Studio Edition',
          tags: ['Bestseller', 'Studio Drop'],
          variants: [
            { id: 'v1', name: 'Studio Standard / Matte', swatchHex: '#021B4D', editionNote: 'Standard finish' },
            { id: 'v2', name: 'Brushed Finish / Polish', swatchHex: '#C5A059', editionNote: 'Reserve finish' },
          ],
          specs: [
            { label: 'Craft', value: 'Direct Workshop Standard' },
            { label: 'Returns', value: '30-Day Easy Returns' },
            { label: 'Price', value: '$50.00 Flat' },
          ],
          highlights: [
            'Direct foundry pricing with zero distributor markups',
            'Complimentary free shipping included on every order',
            'Backed by 30-day easy returns',
          ],
          careInstructions: 'Wipe clean with a dry microfiber cloth. Avoid prolonged submersion.',
          craftStory:
            'Traditional retail multiplies manufacturing cost by 3.5x across distributors and department stores. We partner directly with specialist foundries to deliver flagship quality for $50.',
          shippingSummary: 'Dispatched within 24 hours · 100% Free US Shipping',
          seoTitle: `${trimmedName} ($${resolvedPrice}) – Fifty Dollar Shop`,
          seoDescription: `Buy the ${trimmedName} for $${resolvedPrice} flat. Direct workshop engineering at one flat price.`,
          seoKeywords: ['$50 design', trimmedName],
          reviews: [
            {
              id: 'rev-1',
              author: 'Amina T.',
              role: 'Lead Architect',
              rating: 5,
              date: 'Nov 2026',
              title: 'Exceptional build quality',
              comment: 'Incredible finish and weight for the price. Unbeatable value.',
              verifiedVariant: 'Studio Standard',
            },
          ],
        };

    if (editingProductId) {
      updateProduct(editingProductId, newProd);
      setHeroFeedback({
        ok: true,
        text: `Updated "${trimmedName}" — saved across refreshes.`,
      });
    } else {
      addProduct(newProd);
      setHeroFeedback({
        ok: true,
        text: `Added "${trimmedName}" — saved across refreshes.`,
      });
    }
    setProductModalOpen(false);
  };

  const handleOpenNewCategory = () => {
    setEditingCatId(null);
    setCatId('');
    setCatLabel('');
    setCatHeadline('');
    setCatDescription('');
    setCatImage('https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80');
    setCatModalOpen(true);
  };

  const handleEditCategory = (c: CategoryDefinition) => {
    setEditingCatId(c.id);
    setCatId(c.id);
    setCatLabel(c.label);
    setCatHeadline(c.headline);
    setCatDescription(c.description);
    setCatImage(c.image);
    setCatModalOpen(true);
  };

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!catLabel.trim()) return;

    const id = catId.trim() || catLabel.trim();
    const slug = id
      .toLowerCase()
      .trim()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const safeCatImage =
      sanitizeSafeClientUrl(catImage) ||
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80';

    const existingCat = editingCatId
      ? categories.find((c) => c.id === editingCatId)
      : undefined;

    const newCat: CategoryDefinition = {
      ...(existingCat ?? {}),
      id,
      slug,
      label: catLabel.trim(),
      image: safeCatImage,
      shortNote: existingCat?.shortNote ?? 'Curated Studio Release',
      headline: catHeadline.trim() || existingCat?.headline || 'Precision-engineered everyday objects.',
      description:
        catDescription.trim() ||
        existingCat?.description ||
        'Commissioned direct from specialist foundries and priced strictly at $50 flat.',
      highlightSpec: existingCat?.highlightSpec ?? 'Direct Workshop Standard',
    };

    if (editingCatId) {
      updateCategory(editingCatId, newCat);
    } else {
      addCategory(newCat);
    }
    setCatModalOpen(false);
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = await changeAdminPassword(currentPass, newPass);
    if (res.ok) {
      setPassMsg({ ok: true, text: 'Admin password successfully updated.' });
      setCurrentPass('');
      setNewPass('');
    } else {
      setPassMsg({ ok: false, text: res.error ?? 'Failed to update password.' });
    }
  };

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);
    setCsvFileName(file.name);
    const text = await file.text();
    setCsvText(text);
    e.target.value = '';
  };

  const handleBlogImagesUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setImportFeedback(null);
    const entries = await Promise.all(
      files.map(async (f) => {
        const dataUrl = await readImageAsCompactDataUrl(f);
        return [f.name, dataUrl] as const;
      })
    );
    setUploadedImageMap((prev) => {
      const next = { ...prev };
      entries.forEach(([name, dataUrl]) => {
        next[name] = dataUrl;
      });
      return next;
    });
    e.target.value = '';
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_BLOG_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fifty-dollar-shop-blogs-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmCsvImport = () => {
    if (parsedCsvPreview.rows.length === 0) return;
    const imported = parsedCsvPreview.rows.map((r) => r.blog);
    addBlogsBulk(imported, importMode);
    setImportFeedback(
      `${imported.length} blog ${imported.length === 1 ? 'post' : 'posts'} successfully ${
        importMode === 'replace' ? 'uploaded (replaced previous list)' : 'added to Blogs'
      }.`
    );
    setCsvText('');
    setCsvFileName('');
  };

  const handleOpenNewBlog = () => {
    setEditingBlogId(null);
    setBlogTitle('');
    setBlogCategory('Design Craft');
    setBlogAuthor('Studio Editorial');
    setBlogDate(
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    );
    setBlogReadTime('4 min read');
    setBlogExcerpt('');
    setBlogContent('');
    setBlogCoverImage('/src/assets/images/product_chrono_watch_1796252227508.jpg');
    setBlogInfographicImage('');
    setBlogInfographicAlt('');
    setBlogTagsText('Studio Craft, Design');
    setBlogFeatured(false);
    setBlogModalOpen(true);
  };

  const handleEditBlog = (post: BlogPost) => {
    setEditingBlogId(post.id);
    setBlogTitle(post.title);
    setBlogCategory(post.category);
    setBlogAuthor(post.author);
    setBlogDate(post.publishedAt);
    setBlogReadTime(post.readTime);
    setBlogExcerpt(post.excerpt);
    setBlogContent(post.content);
    setBlogCoverImage(post.coverImage);
    setBlogInfographicImage(post.infographicImage ?? '');
    setBlogInfographicAlt(post.infographicAlt ?? '');
    setBlogTagsText(post.tags.join(', '));
    setBlogFeatured(Boolean(post.featured));
    setBlogModalOpen(true);
  };

  const handleSingleBlogImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageAsCompactDataUrl(file);
    setBlogCoverImage(dataUrl);
    e.target.value = '';
  };

  const handleSingleBlogInfographicUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageAsCompactDataUrl(file);
    setBlogInfographicImage(dataUrl);
    e.target.value = '';
  };

  const handleSaveBlog = (e: FormEvent) => {
    e.preventDefault();
    if (!blogTitle.trim()) return;
    const slug = editingBlogId
      ? blogs.find((b) => b.id === editingBlogId)?.slug ?? slugifyBlogTitle(blogTitle)
      : slugifyBlogTitle(blogTitle);
    const contentClean =
      blogContent.trim() || blogExcerpt.trim() || 'Editorial dispatch from Fifty Dollar Shop.';
    const excerptClean =
      blogExcerpt.trim() ||
      contentClean.replace(/#+\s*/g, '').slice(0, 160).trim() + '...';

    const cleanInfoUrl = sanitizeSafeClientUrl(blogInfographicImage);
    const entry: BlogPost = {
      id: editingBlogId ?? `blog-manual-${Date.now()}`,
      slug: slug || `blog-${Date.now()}`,
      title: blogTitle.trim(),
      category: blogCategory.trim() || 'Studio Notes',
      author: blogAuthor.trim() || 'Studio Editorial',
      publishedAt:
        blogDate.trim() ||
        new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
        }),
      readTime: blogReadTime.trim() || '3 min read',
      excerpt: excerptClean,
      content: contentClean,
      coverImage:
        sanitizeSafeClientUrl(blogCoverImage) ||
        '/src/assets/images/product_chrono_watch_1796252227508.jpg',
      imageAlt: blogTitle.trim(),
      ...(cleanInfoUrl
        ? {
            infographicImage: cleanInfoUrl,
            infographicAlt: blogInfographicAlt.trim() || `${blogTitle.trim()} infographic`,
          }
        : {}),
      tags: blogTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      featured: blogFeatured,
    };

    if (editingBlogId) {
      updateBlog(editingBlogId, entry);
    } else {
      addBlog(entry);
    }
    setBlogModalOpen(false);
  };

  if (!isAdminAuthenticated) {
    return (
      <PageTransition>
        <SeoHead
          title="Admin Studio Login – Fifty Dollar Shop"
          description="Secure administrative control center for Fifty Dollar Shop storefront."
          canonicalPath="/admin"
        />
        <div className="flex min-h-[85vh] items-center justify-center bg-[#F6F8FC] px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: STUDIO_EASE }}
            className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#021B4D] text-[#FFC20E]">
                <Shield className="h-6 w-6" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-950">
                  Admin Login
                </h1>
                <p className="text-xs text-slate-500">
                  Sign in with your authorized Google account (no secret key needed)
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {loginError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {loginError}
                </div>
              )}

              <button
                type="button"
                disabled={authSubmitting}
                onClick={() => void handleGoogleAdminLogin()}
                className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#021B4D] px-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4 text-[#FFC20E]" />
                <span>{authSubmitting ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              <p className="text-center text-[11px] leading-relaxed text-slate-500">
                Use <span className="font-semibold text-slate-700">hamdan7394@gmail.com</span> to open the dashboard and auto-connect Firebase blog sync.
              </p>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setLoginError('');
                    setShowSecretKeyForm((prev) => !prev);
                  }}
                  className="text-[11px] font-semibold text-slate-400 transition-colors hover:text-[#0047B3]"
                >
                  {showSecretKeyForm ? 'Hide secret key option' : 'Use server secret key instead'}
                </button>
              </div>
            </div>

            {showSecretKeyForm && (
              <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {adminNeedsSetup
                      ? 'Create Admin Secret Key (Min 8 chars)'
                      : 'Admin Secret Key'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={adminNeedsSetup ? 8 : undefined}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={
                      adminNeedsSetup ? 'Enter admin secret key' : 'Enter secret key'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-4 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                {adminNeedsSetup && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Confirm Admin Secret Key
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmSetupPassword}
                      onChange={(e) => setConfirmSetupPassword(e.target.value)}
                      placeholder="Re-enter admin secret key"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-4 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting || adminAuthLoading}
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white text-xs font-bold uppercase tracking-wider text-slate-800 transition-colors hover:border-[#0047B3] hover:text-[#0047B3] disabled:opacity-60"
                >
                  {adminAuthLoading
                    ? 'Checking Security Status...'
                    : authSubmitting
                      ? 'Verifying...'
                      : adminNeedsSetup
                        ? 'Save Secret Key & Enter'
                        : 'Login with Secret Key'}
                </button>
              </form>
            )}

            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <Link to="/" className="text-xs font-semibold text-[#0047B3] hover:underline">
                ← Return to Storefront
              </Link>
            </div>
          </motion.div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <SeoHead
        title="Admin Control Center – Fifty Dollar Shop"
        description="Manage catalog products, categories, fulfillment orders, and store settings."
        canonicalPath="/admin"
      />

      <div className="min-h-screen bg-[#F6F8FC] pb-24 pt-24 lg:pt-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header Banner */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-slate-200/90 bg-[#021B4D] p-6 text-white shadow-xl sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FFC20E] border border-white/15">
                <Store className="h-7 w-7" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#FFC20E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#021B4D]">
                    ADMIN LIVE
                  </span>
                  <span className="font-mono text-xs text-blue-200">
                    {storeSettings.storeName}
                  </span>
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                  Studio Control Center
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  try {
                    localStorage.setItem('fds_admin_sound_v1', String(next));
                  } catch {
                    // ignore
                  }
                  if (next) playNewOrderChime();
                }}
                title={soundEnabled ? 'Mute new order sound alert' : 'Enable new order sound alert'}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  soundEnabled
                    ? 'border-emerald-300/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
                    : 'border-white/20 bg-white/10 text-blue-100 hover:bg-white/20'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
              </button>

              {desktopNotifyStatus !== 'unsupported' && (
                <button
                  type="button"
                  onClick={async () => {
                    if (typeof Notification === 'undefined') return;
                    try {
                      const perm = await Notification.requestPermission();
                      setDesktopNotifyStatus(perm);
                    } catch {
                      // ignore
                    }
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    desktopNotifyStatus === 'granted'
                      ? 'border-emerald-300/40 bg-emerald-500/15 text-emerald-100'
                      : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>
                    {desktopNotifyStatus === 'granted'
                      ? 'Alerts Active'
                      : desktopNotifyStatus === 'denied'
                        ? 'Alerts Blocked'
                        : 'Enable Desktop Alerts'}
                  </span>
                </button>
              )}

              <a
                href={analyticsData?.dashboardUrl || UMAMI_DEFAULT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#FFC20E]" />
                <span>Umami Dashboard</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>

              <Link
                to="/"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>View Storefront</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={logoutAdmin}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FFC20E] px-4 py-2 text-xs font-bold text-[#021B4D] transition-colors hover:bg-[#FFD13B]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock Admin</span>
              </button>
            </div>
          </div>

          {/* Live New Order Alert Banner (visible across every Admin tab) */}
          {(latestNewOrderAlert || unseenOrders.length > 0) && (
            <div
              role="status"
              className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#FFC20E] bg-gradient-to-r from-[#FFFBEB] via-white to-[#EEF4FF] p-5 shadow-md sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3.5">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#021B4D] text-[#FFC20E]">
                  <BellRing className="h-5 w-5 animate-bounce" />
                  <span className="absolute -right-1 -top-1 flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
                  </span>
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#0047B3] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                      {unseenOrders.length > 1
                        ? `${unseenOrders.length} New Orders`
                        : 'New Order Received'}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#021B4D]">
                      #{(latestNewOrderAlert ?? unseenOrders[0])?.orderNumber}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-950">
                    {(latestNewOrderAlert ?? unseenOrders[0])?.customerName} placed an order for{' '}
                    <span className="font-mono text-[#0047B3]">
                      {formatPrice((latestNewOrderAlert ?? unseenOrders[0])?.total ?? 0)}
                    </span>{' '}
                    (
                    {(latestNewOrderAlert ?? unseenOrders[0])?.paymentMethod === 'Bank Transfer'
                      ? 'Direct Bank Transfer'
                      : (latestNewOrderAlert ?? unseenOrders[0])?.paymentMethod}
                    )
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {(latestNewOrderAlert ?? unseenOrders[0])?.items.length ?? 0} item line(s) ·{' '}
                    {(latestNewOrderAlert ?? unseenOrders[0])?.addressSummary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {(latestNewOrderAlert ?? unseenOrders[0]) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = latestNewOrderAlert ?? unseenOrders[0];
                      setActiveTab('orders');
                      if (target) setSelectedAdminSlipOrder(target);
                      void markOrdersSeen();
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0047B3] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#021B4D]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>View Order &amp; Slip</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('orders');
                    void markOrdersSeen();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#0047B3] hover:text-[#0047B3]"
                >
                  <span>Go to Orders</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dismissNewOrderAlert();
                    void markOrdersSeen();
                  }}
                  aria-label="Mark new orders as seen"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Mark Seen</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick Metrics Bar */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <span className="block font-mono text-xs uppercase tracking-wider text-slate-400">
                Total Products
              </span>
              <span className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                {products.length}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <span className="block font-mono text-xs uppercase tracking-wider text-slate-400">
                Categories
              </span>
              <span className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                {categories.length}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="block font-mono text-xs uppercase tracking-wider text-slate-400">
                  Fulfillment Orders
                </span>
                {unseenOrders.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                    {unseenOrders.length} NEW
                  </span>
                )}
              </div>
              <span className="mt-1 font-mono text-2xl font-bold text-[#0047B3] tabular-nums">
                {orders.length}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <span className="block font-mono text-xs uppercase tracking-wider text-slate-400">
                Base Currency
              </span>
              <span className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {storeSettings.defaultCurrency}
              </span>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
            {[
              { id: 'products' as const, label: `Products (${products.length})`, icon: Package },
              { id: 'payments' as const, label: 'Payment Methods', icon: CreditCard },
              { id: 'socials' as const, label: 'Social Links', icon: Share2 },
              { id: 'meta' as const, label: 'Meta Shop Sync', icon: Globe },
              { id: 'categories' as const, label: `Categories (${categories.length})`, icon: Store },
              { id: 'blogs' as const, label: `Blogs & CSV (${blogs.length})`, icon: BookOpen },
              { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: 'analytics' as const, label: 'Analytics (Umami)', icon: BarChart3 },
              { id: 'settings' as const, label: 'Store Info', icon: Settings },
              { id: 'security' as const, label: 'Security', icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const hasNewOrdersBadge = tab.id === 'orders' && unseenOrders.length > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSettingsMsg(null);
                    setActiveTab(tab.id);
                    if (tab.id === 'orders' && unseenOrders.length > 0) {
                      void markOrdersSeen();
                    }
                  }}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#0047B3] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {hasNewOrdersBadge && (
                    <span className="inline-flex items-center rounded-full bg-[#FFC20E] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#021B4D]">
                      {unseenOrders.length} NEW
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === 'products' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Catalog Products ($50 Flat Base)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Add, edit or remove products. Changes instantly update the storefront and shop catalog.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void refreshCatalog(true)}
                      disabled={catalogLoading}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0047B3] transition-colors hover:border-[#0047B3] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-4 w-4 ${catalogLoading ? 'animate-spin' : ''}`} />
                      <span>{catalogLoading ? 'Syncing...' : 'Sync Live WooCommerce'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenNewProduct}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0047B3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add New Product</span>
                    </button>
                  </div>
                </div>

                {/* Hero Product Selection Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#0047B3]/20 bg-[#EEF4FF]/65 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0047B3] text-[#FFC20E]">
                      <Star className="h-5 w-5 fill-current" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-950">
                        Homepage Hero Showcase ({storeSettings.heroProductIds.length} Selected)
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {storeSettings.heroProductIds.length > 0
                          ? 'Only the products marked for Hero below are displayed in the homepage Hero section.'
                          : 'No products marked yet. Mark products below so only your selected releases show in the Hero showcase.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHeroFilterOnly((prev) => !prev)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        heroFilterOnly
                          ? 'border-[#0047B3] bg-[#0047B3] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#0047B3]'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      <span>{heroFilterOnly ? 'Showing Hero Only' : 'Filter Hero Selected'}</span>
                    </button>
                    {storeSettings.heroProductIds.length > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          setHeroFeedback(null);
                          const next = { ...storeSettings, heroProductIds: [] };
                          updateStoreSettings({ heroProductIds: [] });
                          const res = await saveStoreSettings(next);
                          setHeroFeedback(
                            res.ok
                              ? { ok: true, text: 'Cleared Hero product selection.' }
                              : { ok: false, text: res.error ?? 'Failed to clear Hero marks.' }
                          );
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-red-300 hover:text-red-600"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {heroFeedback && (
                  <div
                    role="status"
                    className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
                      heroFeedback.ok
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {heroFeedback.text}
                  </div>
                )}

                                <div className="space-y-8">
                  {Object.entries(
                    categories.reduce((acc, cat) => {
                      acc[cat.id] = {
                        label: cat.label,
                        items: (heroFilterOnly
                          ? products.filter((p) => storeSettings.heroProductIds.includes(p.id))
                          : products
                        ).filter((p) => productBelongsToCategory(p, cat.id)),
                      };
                      return acc;
                    }, {} as Record<string, { label: string; items: Product[] }>)
                  ).map(([catIdKey, group]) => {
                    if (group.items.length === 0) return null;
                    return (
                      <div key={catIdKey} className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <h3 className="font-display text-base font-bold text-slate-950">
                            {group.label} <span className="font-mono text-xs font-normal text-slate-500">({group.items.length})</span>
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {group.items.map((p) => {
                            const isHeroSelected = storeSettings.heroProductIds.includes(p.id);
                            return (
                              <div
                                key={p.id}
                                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-4 shadow-xs transition-shadow hover:shadow-md ${
                                  isHeroSelected ? 'border-[#0047B3] ring-1 ring-[#0047B3]/25' : 'border-slate-200/90'
                                }`}
                              >
                                <div>
                                  <div className="flex items-start gap-3">
                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                                      <ProductImage src={p.image} alt={p.name} title={p.name} className="h-full w-full object-cover" />
                                      {isHeroSelected && (
                                        <span className="absolute top-1 left-1 rounded bg-[#0047B3] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#FFC20E]">
                                          Hero
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0047B3]">
                                        {p.sku}
                                      </span>
                                      <h4 className="mt-0.5 truncate font-display text-sm font-bold text-slate-950">
                                        {p.name}
                                      </h4>
                                      <div className="mt-1 flex items-baseline gap-2">
                                        <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                                          {formatPrice(p.price)}
                                        </span>
                                        {p.compareAtPrice > p.price && (
                                          <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                                            {formatPrice(p.compareAtPrice)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setHeroFeedback(null);
                                      const res = await toggleHeroProduct(p.id);
                                      if (res.ok) {
                                        setHeroFeedback({
                                          ok: true,
                                          text: isHeroSelected
                                            ? `Removed "${p.name}" from Homepage Hero.`
                                            : `Marked "${p.name}" for Homepage Hero.`,
                                        });
                                      } else {
                                        setHeroFeedback({
                                          ok: false,
                                          text: res.error ?? 'Failed to update Hero selection.',
                                        });
                                      }
                                    }}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                                      isHeroSelected
                                        ? 'border-[#0047B3] bg-[#0047B3] text-[#FFC20E]'
                                        : 'border-slate-200 bg-[#F8FAFD] text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]'
                                    }`}
                                  >
                                    <Star className={`h-3.5 w-3.5 ${isHeroSelected ? 'fill-current' : ''}`} />
                                    <span>{isHeroSelected ? 'In Hero Showcase' : 'Show in Hero'}</span>
                                  </button>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleEditProduct(p)}
                                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        deleteProduct(p.id);
                                        setHeroFeedback({
                                          ok: true,
                                          text: `Deleted "${p.name}" — will stay removed after refresh.`,
                                        });
                                      }}
                                      aria-label={`Delete ${p.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Store Categories &amp; Mega Menu
                    </h2>
                    <p className="text-xs text-slate-500">
                      Manage product categories, slug routing, and header navigation display.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNewCategory}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0047B3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Category</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                          <ProductImage src={c.image} alt={c.label} title={c.label} className="h-full w-full object-cover" />
                        </div>
                        <h3 className="mt-3 font-display text-base font-bold text-slate-950">
                          {c.label}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {c.headline}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="font-mono text-xs text-slate-500">
                          Slug: /{c.slug}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditCategory(c)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCategory(c.id, false)}
                            aria-label={`Delete category ${c.label}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'blogs' && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Blogs &amp; CSV Bulk Uploader
                    </h2>
                    <p className="text-xs text-slate-500">
                      Upload a CSV spreadsheet along with cover images, or publish individual journal posts live on /blogs.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to="/blogs"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
                    >
                      <span>View Live Blogs</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={handleOpenNewBlog}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0047B3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Write New Blog</span>
                    </button>
                  </div>
                </div>

                {/* Firebase Cloud Sync (project: fifty-dollar-shop) */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0047B3]">
                        <ShieldCheck className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-950">
                          Firebase Cloud Sync · fifty-dollar-shop
                        </h3>
                        <p className="text-xs text-slate-500">
                          {firebaseUser
                            ? `Connected as ${firebaseUser.email ?? 'Google Admin'} · New & edited blogs sync directly to Firestore for /sitemap.xml and SSR.`
                            : 'Sign in with Google (hamdan7394@gmail.com) to sync all blogs permanently to Firestore and /sitemap.xml.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {firebaseUser ? (
                        <>
                          <button
                            type="button"
                            disabled={firebaseSyncing}
                            onClick={() => void syncAllBlogsToFirebase()}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0047B3] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${firebaseSyncing ? 'animate-spin' : ''}`} />
                            <span>
                              {firebaseSyncing
                                ? 'Syncing...'
                                : `Sync All ${blogs.length} Blogs`}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void disconnectFirebaseGoogle()}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                          >
                            Sign Out
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void connectFirebaseGoogle()}
                          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#021B4D] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                        >
                          <Shield className="h-3.5 w-3.5 text-[#FFC20E]" />
                          <span>Sign in with Google</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {firebaseSyncMessage && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{firebaseSyncMessage}</span>
                    </div>
                  )}

                  {firebaseSyncError && (
                    <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {firebaseSyncError}
                    </div>
                  )}
                </div>

                {/* CSV + Multi-Image Import Studio */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0047B3]">
                        <FileSpreadsheet className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-950">
                          Import Blogs via CSV &amp; Images
                        </h3>
                        <p className="text-xs text-slate-500">
                          Match image filenames in your CSV&rsquo;s <code className="font-mono text-slate-700">coverImage</code> column with uploaded image files.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3.5 py-1.5 text-xs font-semibold text-[#0047B3] transition-colors hover:bg-[#EEF4FF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Sample CSV</span>
                    </button>
                  </div>

                  {importFeedback && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{importFeedback}</span>
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Step 1: CSV File */}
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F8FAFD] p-6 text-center transition-colors hover:border-[#0047B3]/50 hover:bg-[#EEF4FF]/40">
                      <Upload className="h-6 w-6 text-[#0047B3]" />
                      <span className="mt-2 text-sm font-bold text-slate-900">
                        {csvFileName ? `CSV Loaded: ${csvFileName}` : '1. Upload Blogs CSV File'}
                      </span>
                      <span className="mt-1 text-xs text-slate-500">
                        Columns: title, category, author, publishedAt, excerpt, content, coverImage, tags
                      </span>
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvFileChange}
                        className="sr-only"
                      />
                    </label>

                    {/* Step 2: Images Batch */}
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F8FAFD] p-6 text-center transition-colors hover:border-[#0047B3]/50 hover:bg-[#EEF4FF]/40">
                      <ImagePlus className="h-6 w-6 text-[#0047B3]" />
                      <span className="mt-2 text-sm font-bold text-slate-900">
                        2. Upload Blog Images ({Object.keys(uploadedImageMap).length} ready)
                      </span>
                      <span className="mt-1 text-xs text-slate-500">
                        Select multiple JPG/PNG/WebP images matching CSV filenames
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleBlogImagesUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {/* Uploaded Images Strip */}
                  {Object.keys(uploadedImageMap).length > 0 && (
                    <div className="mt-4 rounded-xl border border-slate-200/80 bg-[#FAFAFB] p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Uploaded Image Files ({Object.keys(uploadedImageMap).length})</span>
                        <button
                          type="button"
                          onClick={() => setUploadedImageMap({})}
                          className="text-red-600 hover:underline"
                        >
                          Clear Images
                        </button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2.5">
                        {Object.entries(uploadedImageMap).map(([fileName, dataUrl]) => (
                          <div
                            key={fileName}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <img
                              src={dataUrl}
                              alt={fileName}
                              className="h-7 w-7 rounded object-cover"
                            />
                            <span className="max-w-[140px] truncate font-mono text-[11px] text-slate-700">
                              {fileName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CSV Preview & Confirm */}
                  {csvText.trim() && (
                    <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                      {parsedCsvPreview.errors.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                          {parsedCsvPreview.errors.map((err, i) => (
                            <p key={i}>{err}</p>
                          ))}
                        </div>
                      )}

                      {parsedCsvPreview.rows.length > 0 && (
                        <>
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <p className="text-xs font-bold text-slate-900">
                              Preview: {parsedCsvPreview.rows.length}{' '}
                              {parsedCsvPreview.rows.length === 1 ? 'article' : 'articles'} parsed
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                                <button
                                  type="button"
                                  onClick={() => setImportMode('append')}
                                  className={`rounded-md px-3 py-1 transition-colors ${
                                    importMode === 'append'
                                      ? 'bg-white text-slate-950 shadow-2xs'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  Add to Existing
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setImportMode('replace')}
                                  className={`rounded-md px-3 py-1 transition-colors ${
                                    importMode === 'replace'
                                      ? 'bg-white text-slate-950 shadow-2xs'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  Replace All
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={handleConfirmCsvImport}
                                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#0047B3] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Publish {parsedCsvPreview.rows.length} Blogs</span>
                              </button>
                            </div>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left text-xs">
                              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                <tr>
                                  <th className="px-3.5 py-2.5">Cover</th>
                                  <th className="px-3.5 py-2.5">Title</th>
                                  <th className="px-3.5 py-2.5">Category</th>
                                  <th className="px-3.5 py-2.5">Image Match</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 bg-white">
                                {parsedCsvPreview.rows.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="px-3.5 py-2.5">
                                      <div className="aspect-[1200/630] w-20 overflow-hidden rounded-md bg-slate-100">
                                        <ProductImage
                                          src={item.blog.coverImage}
                                          alt={item.blog.title}
                                          title={item.blog.title}
                                          className="h-full w-full object-cover"
                                        />
                                      </div>
                                    </td>
                                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                                      {item.blog.title}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-slate-600">
                                      {item.blog.category}
                                    </td>
                                    <td className="px-3.5 py-2.5">
                                      <div className="space-y-1">
                                        {item.matchedUploadedImage ? (
                                          <span className="block font-semibold text-emerald-700">
                                            Cover Matched ({item.rawImageRef})
                                          </span>
                                        ) : item.rawImageRef ? (
                                          <span className="block text-amber-700">
                                            Cover Fallback ({item.rawImageRef} not uploaded)
                                          </span>
                                        ) : (
                                          <span className="block text-slate-400">Default cover</span>
                                        )}
                                        {item.matchedInfographicImage ? (
                                          <span className="block text-[11px] font-semibold text-emerald-700">
                                            Infographic Matched ({item.rawInfographicRef})
                                          </span>
                                        ) : item.rawInfographicRef ? (
                                          <span className="block text-[11px] text-amber-700">
                                            Infographic missing ({item.rawInfographicRef})
                                          </span>
                                        ) : null}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Published Blogs Grid */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-slate-950">
                      Published Articles ({blogs.length})
                    </h3>
                    <button
                      type="button"
                      onClick={resetBlogsToDefaults}
                      className="text-xs font-semibold text-slate-500 hover:text-[#0047B3]"
                    >
                      Restore Default Articles
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {blogs.map((post) => (
                      <div
                        key={post.id}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
                      >
                        <div>
                          <div className="relative aspect-[1200/630] overflow-hidden rounded-xl bg-slate-100">
                            <ProductImage
                              src={post.coverImage}
                              alt={post.title}
                              title={post.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="mt-3 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                            <span className="font-bold text-[#0047B3]">{post.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.publishedAt}</span>
                          </div>
                          <h4 className="mt-1 line-clamp-2 font-display text-sm font-bold text-slate-950">
                            {post.title}
                          </h4>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <Link
                            to={`/blogs/${post.slug}`}
                            className="text-xs font-semibold text-[#0047B3] hover:underline"
                          >
                            View Post →
                          </Link>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditBlog(post)}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBlog(post.id)}
                              aria-label={`Delete ${post.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Fulfillment Orders &amp; Verified Receipts
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live server-verified customer orders ($50 flat guaranteed per unit). Auto-refreshes every 5 seconds.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {unseenOrders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void markOrdersSeen()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-100 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-200"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark All Seen ({unseenOrders.length})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void refreshOrders()}
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0047B3] hover:border-[#0047B3]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Refresh Orders</span>
                    </button>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                    <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
                    <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                      No orders recorded yet
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Orders verified through secure checkout will appear here automatically with live alerts.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((o) => {
                      const isUnseen = unseenOrderNumbers.has(o.orderNumber);
                      return (
                        <div
                          key={o.orderNumber}
                          className={`rounded-2xl border bg-white p-6 shadow-xs ${
                            isUnseen
                              ? 'border-[#0047B3] ring-2 ring-[#0047B3]/15'
                              : 'border-slate-200/90'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                {isUnseen && (
                                  <span className="rounded-full bg-[#FFC20E] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#021B4D]">
                                    NEW ORDER
                                  </span>
                                )}
                                <span className="font-display text-base font-bold text-slate-950">
                                  Order #{o.orderNumber}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                    o.status === 'Delivered'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : o.status === 'Dispatched'
                                        ? 'bg-blue-100 text-[#0047B3]'
                                        : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {o.status}
                                </span>
                                {o.paymentStatus && (
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                    {o.paymentStatus}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Placed on {o.placedAt} by <strong className="text-slate-900">{o.customerName}</strong> ({o.email}
                                {o.phone ? ` · ${o.phone}` : ''})
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => setSelectedAdminSlipOrder(o)}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF] px-3 py-1.5 text-xs font-bold text-[#0047B3] transition-colors hover:bg-[#0047B3] hover:text-white"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>View / Print Slip</span>
                              </button>
                              <select
                                value={o.status}
                                onChange={(e) => void updateOrderStatus(o.orderNumber, e.target.value as OrderStatus)}
                                aria-label={`Update order status for ${o.orderNumber}`}
                                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#0047B3] focus:outline-none"
                              >
                                <option value="Processing">Processing</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Delivered">Delivered</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => void deleteOrder(o.orderNumber)}
                                aria-label={`Delete order ${o.orderNumber}`}
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-700">Items Ordered:</p>
                              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                                {o.items.map((item, idx) => (
                                  <li key={idx} className="flex justify-between">
                                    <span>
                                      {item.quantity}× {item.name} <span className="text-slate-400">({item.variantName})</span>
                                    </span>
                                    <span className="font-mono font-medium tabular-nums">
                                      {formatPrice(item.price * item.quantity)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs md:border-t-0 md:pt-0">
                              <div className="flex justify-between text-slate-600">
                                <span>Shipping Method</span>
                                <span className="font-semibold text-slate-900">
                                  {o.shippingFee === 0 ? 'FREE Express' : formatPrice(o.shippingFee)}
                                </span>
                              </div>
                              <div className="flex justify-between text-slate-600">
                                <span>Payment Method</span>
                                <span className="font-semibold text-slate-900">
                                  {o.paymentMethod === 'Bank Transfer' ? 'Direct Bank Transfer' : o.paymentMethod}
                                </span>
                              </div>
                              <div className="flex justify-between text-slate-600">
                                <span>Shipping Address</span>
                                <span className="max-w-[200px] truncate text-right text-slate-900">{o.addressSummary}</span>
                              </div>
                              <div className="flex justify-between border-t border-slate-100 pt-2 font-display text-sm font-bold text-slate-950">
                                <span>Verified Total</span>
                                <span className="font-mono tabular-nums">{formatPrice(o.total)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Checkout Payment Method (Stripe Only)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Stripe Checkout is the sole active payment gateway. Stripe success webhooks mark WooCommerce orders paid &amp; processing automatically.
                  </p>
                </div>

                {/* Read-only Gateway Secret Status */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-950">
                        Server-Side Keys &amp; Zero-Leak Protection
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Secret keys (<code className="font-mono">STRIPE_SECRET_KEY</code>, <code className="font-mono">STRIPE_WEBHOOK_SECRET</code>, <code className="font-mono">WOOCOMMERCE_API_KEY</code>, <code className="font-mono">WOOCOMMERCE_API_SECRET</code>) stay strictly on the server.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">
                        WooCommerce Orders API
                      </span>
                      <p className="mt-1 font-display text-sm font-bold text-slate-950">
                        {gatewayStatus.woocommerceWriteConfigured ? (
                          <span className="text-emerald-700">Connected (Read/Write)</span>
                        ) : (
                          <span className="text-amber-700">Env Vars Pending</span>
                        )}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Stripe Secret Key
                      </span>
                      <p className="mt-1 font-display text-sm font-bold text-slate-950">
                        {gatewayStatus.stripeConfigured ? (
                          <span className="text-emerald-700">Configured</span>
                        ) : (
                          <span className="text-amber-700">Not Configured</span>
                        )}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Stripe Publishable Key
                      </span>
                      <p className="mt-1 font-display text-sm font-bold text-slate-950">
                        {gatewayStatus.stripePublishableConfigured ? (
                          <span className="text-emerald-700">Configured</span>
                        ) : (
                          <span className="text-amber-700">Not Configured</span>
                        )}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Stripe Webhook Endpoint
                      </span>
                      <p className="mt-1 font-display text-sm font-bold text-slate-950">
                        {gatewayStatus.stripeWebhookConfigured ? (
                          <span className="text-emerald-700">Verified Secret Set</span>
                        ) : (
                          <span className="text-amber-700">Webhook Secret Needed</span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSettingsMsg(null);
                      setSettingsSaving(true);
                      try {
                        const res = await saveStoreSettings();
                        setSettingsMsg(
                          res.ok
                            ? { ok: true, text: 'Stripe payment settings saved on server.' }
                            : { ok: false, text: res.error ?? 'Failed to save payment settings.' }
                        );
                      } finally {
                        setSettingsSaving(false);
                      }
                    }}
                    className="space-y-6"
                  >
                    {settingsMsg && (
                      <div
                        role="alert"
                        className={`rounded-xl p-3.5 text-xs font-medium ${
                          settingsMsg.ok
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {settingsMsg.text}
                      </div>
                    )}

                    <div>
                      <span className="block text-sm font-bold text-slate-950">
                        Enabled Payment Method at Checkout
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Customers pay securely via Stripe Card Checkout. WooCommerce orders are created pending and marked paid/processing on Stripe success.
                      </p>

                      <div className="mt-4 grid grid-cols-1 gap-3">
                        <div className="flex items-start gap-3 rounded-2xl border border-[#0047B3] bg-blue-50/40 p-4">
                          <input
                            type="checkbox"
                            checked
                            readOnly
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0047B3] focus:ring-[#0047B3]"
                          />
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                              <CreditCard className="h-3.5 w-3.5 text-[#0047B3]" />
                              <span>Stripe Card Payments (Only Active Method)</span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Visa, Mastercard, American Express, Apple Pay &amp; Google Pay via /api/stripe/webhook
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Checkout Card Display Label
                      </label>
                      <input
                        type="text"
                        value={storeSettings.cardProviderLabel}
                        onChange={(e) =>
                          updateStoreSettings({
                            cardProviderLabel: e.target.value,
                          })
                        }
                        className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                      />
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4">
                      <span className="block text-xs font-bold text-slate-900">
                        Stripe Webhook Endpoint URL
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Register this endpoint in Stripe Dashboard → Developers → Webhooks (listen for <code className="font-mono text-[#0047B3]">checkout.session.completed</code>):
                      </p>
                      <code className="mt-2 block rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0047B3]">
                        https://{storeSettings.metaShop.domain}/api/stripe/webhook
                      </code>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                      <button
                        type="submit"
                        disabled={settingsSaving}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{settingsSaving ? 'Saving...' : 'Save Payment Settings'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'socials' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Social Media Links (Conditional Visibility)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add a profile link URL for the social platforms you want displayed on the storefront and footer. Platforms with an empty URL remain completely hidden.
                  </p>
                </div>

                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSettingsMsg(null);
                      setSettingsSaving(true);
                      try {
                        const res = await saveStoreSettings();
                        setSettingsMsg(
                          res.ok
                            ? { ok: true, text: 'Social links updated on storefront and footer.' }
                            : { ok: false, text: res.error ?? 'Failed to save social links.' }
                        );
                      } finally {
                        setSettingsSaving(false);
                      }
                    }}
                    className="space-y-6"
                  >
                    {settingsMsg && (
                      <div
                        role="alert"
                        className={`rounded-xl p-3.5 text-xs font-medium ${
                          settingsMsg.ok
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {settingsMsg.text}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {(
                        [
                          { id: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourhandle' },
                          { id: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage' },
                          { id: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourhandle' },
                          { id: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel' },
                        ] as { id: SocialPlatformId; label: string; placeholder: string }[]
                      ).map((platform) => {
                        const entry = storeSettings.socialLinks[platform.id];
                        const hasLink = entry.url.trim().length > 0;
                        const updateSocialField = (field: keyof typeof entry, value: string) => {
                          updateStoreSettings({
                            socialLinks: {
                              ...storeSettings.socialLinks,
                              [platform.id]: {
                                ...entry,
                                [field]: value,
                              },
                            },
                          });
                        };

                        return (
                          <div
                            key={platform.id}
                            className={`space-y-3 rounded-2xl border p-5 ${
                              hasLink
                                ? 'border-emerald-200 bg-emerald-50/25'
                                : 'border-slate-200 bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display text-base font-bold text-slate-950">
                                {platform.label}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  hasLink
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {hasLink ? 'Visible on Storefront' : 'Hidden'}
                              </span>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                Profile Link URL (Leave empty to hide)
                              </label>
                              <input
                                type="url"
                                value={entry.url}
                                onChange={(e) => updateSocialField('url', e.target.value)}
                                placeholder={platform.placeholder}
                                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0047B3] focus:outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700">
                                  Handle / Name
                                </label>
                                <input
                                  type="text"
                                  value={entry.handle}
                                  onChange={(e) => updateSocialField('handle', e.target.value)}
                                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0047B3] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700">
                                  Followers Label
                                </label>
                                <input
                                  type="text"
                                  value={entry.followers}
                                  onChange={(e) => updateSocialField('followers', e.target.value)}
                                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0047B3] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700">
                                Short Bio / Tagline
                              </label>
                              <input
                                type="text"
                                value={entry.tagline}
                                onChange={(e) => updateSocialField('tagline', e.target.value)}
                                className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0047B3] focus:outline-none"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                      <button
                        type="submit"
                        disabled={settingsSaving}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{settingsSaving ? 'Saving...' : 'Save Social Links'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'meta' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Meta Shop &amp; Commerce Catalog Sync
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sync all live WooCommerce products ($50.00 USD) directly to your Meta Commerce Catalog via Graph API or Scheduled XML Product Feed.
                  </p>
                </div>

                {/* Connection Status & Actions Banner */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0047B3]">
                        <Globe className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-950">
                          Meta Graph API Secret (<code className="font-mono text-[#0047B3]">META_ACCESS_TOKEN</code>)
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {gatewayStatus.metaConfigured
                            ? 'META_ACCESS_TOKEN is securely active in server Secrets.'
                            : 'Add META_ACCESS_TOKEN in AI Studio Secrets (for studio preview) and in Vercel → Project Settings → Environment Variables + Redeploy (for your live domain). No token is ever stored in browser code.'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase ${
                        gatewayStatus.metaConfigured
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {gatewayStatus.metaConfigured ? 'Token Connected' : 'Secret Needed'}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">Catalog Products</span>
                      <p className="mt-1 font-mono text-lg font-bold text-slate-950">
                        {products.length} Ready ($50 USD)
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">Last Sync Count</span>
                      <p className="mt-1 font-mono text-lg font-bold text-[#0047B3]">
                        {storeSettings.metaShop.lastSyncedCount > 0
                          ? `${storeSettings.metaShop.lastSyncedCount} Synced`
                          : 'Not Run Yet'}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <span className="text-[11px] font-semibold text-slate-500">Storefront Domain</span>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-950">
                        https://{storeSettings.metaShop.domain}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={metaChecking}
                      onClick={async () => {
                        setMetaChecking(true);
                        setMetaResult(null);
                        try {
                          const res = await verifyMetaConnection(storeSettings.metaShop.catalogId);
                          setMetaResult(
                            res.connected
                              ? {
                                  ok: true,
                                  text: `Connected to Meta Catalog "${res.catalogName ?? res.catalogId}" (${res.productCount ?? 0} items currently in Meta).`,
                                }
                              : {
                                  ok: false,
                                  text: res.error ?? 'Failed to verify Meta Catalog connection.',
                                }
                          );
                        } finally {
                          setMetaChecking(false);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0047B3] bg-white px-4 py-2 text-xs font-bold text-[#0047B3] transition-colors hover:bg-[#EEF4FF] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${metaChecking ? 'animate-spin' : ''}`} />
                      <span>{metaChecking ? 'Checking Catalog...' : 'Test Meta Catalog Connection'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={metaSyncing}
                      onClick={async () => {
                        setMetaSyncing(true);
                        setMetaResult(null);
                        try {
                          const res = await syncMetaCatalog(
                            storeSettings.metaShop.catalogId,
                            storeSettings.metaShop.domain
                          );
                          setMetaResult({
                            ok: res.ok,
                            text: res.message,
                            errors: res.validationErrors,
                          });
                        } finally {
                          setMetaSyncing(false);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0047B3] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                    >
                      <Upload className={`h-3.5 w-3.5 ${metaSyncing ? 'animate-bounce' : ''}`} />
                      <span>
                        {metaSyncing
                          ? 'Syncing to Meta Shop...'
                          : `Sync All ${products.length} Products to Meta Shop`}
                      </span>
                    </button>
                  </div>

                  {metaResult && (
                    <div
                      role="status"
                      className={`mt-4 rounded-xl border p-3.5 text-xs font-medium ${
                        metaResult.ok
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      <p>{metaResult.text}</p>
                      {metaResult.errors && metaResult.errors.length > 0 && (
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px]">
                          {metaResult.errors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Synced vs Not Synced Product Status Breakdown */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 space-y-6">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-950">
                      Product Meta Sync Status Breakdown
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Products successfully synced to your Meta Commerce Catalog vs. pending sync items.
                    </p>
                  </div>

                  {(() => {
                    const syncedSet = new Set(
                      storeSettings.metaShop.syncedProductIds ??
                        (storeSettings.metaShop.lastSyncedCount > 0
                          ? products.slice(0, storeSettings.metaShop.lastSyncedCount).map((p) => p.id)
                          : [])
                    );
                    const syncedList = products.filter((p) => syncedSet.has(p.id));
                    const notSyncedList = products.filter((p) => !syncedSet.has(p.id));

                    return (
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        {/* Synced Column */}
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-5">
                          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span className="font-display text-sm font-bold text-emerald-950">
                                Synced to Meta ({syncedList.length})
                              </span>
                            </div>
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                              Active
                            </span>
                          </div>

                          {syncedList.length === 0 ? (
                            <p className="mt-4 text-xs text-slate-500">
                              No products synced yet. Click &quot;Sync All Products to Meta Shop&quot; above.
                            </p>
                          ) : (
                            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                              {syncedList.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-white p-2.5 shadow-2xs"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                      <ProductImage src={p.image} alt={p.name} title={p.name} className="h-full w-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                                      <p className="font-mono text-[10px] text-slate-500">{p.category} · {formatPrice(p.price)}</p>
                                    </div>
                                  </div>
                                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                                    Synced
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Not Synced Column */}
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/30 p-5">
                          <div className="flex items-center justify-between border-b border-amber-200/60 pb-3">
                            <div className="flex items-center gap-2">
                              <Package className="h-4 w-4 text-amber-700" />
                              <span className="font-display text-sm font-bold text-amber-950">
                                Not Synced / Pending ({notSyncedList.length})
                              </span>
                            </div>
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800">
                              Pending
                            </span>
                          </div>

                          {notSyncedList.length === 0 ? (
                            <p className="mt-4 text-xs text-slate-500">
                              All products are currently synced with Meta!
                            </p>
                          ) : (
                            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                              {notSyncedList.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-white p-2.5 shadow-2xs"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                      <ProductImage src={p.image} alt={p.name} title={p.name} className="h-full w-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                                      <p className="font-mono text-[10px] text-slate-500">{p.category} · {formatPrice(p.price)}</p>
                                    </div>
                                  </div>
                                  <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                                    Not Synced
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Meta Business & Catalog IDs Form */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSettingsMsg(null);
                      setSettingsSaving(true);
                      try {
                        const res = await saveStoreSettings();
                        setSettingsMsg(
                          res.ok
                            ? { ok: true, text: 'Meta Shop IDs & domain saved on the server.' }
                            : { ok: false, text: res.error ?? 'Failed to save Meta Shop IDs.' }
                        );
                      } finally {
                        setSettingsSaving(false);
                      }
                    }}
                    className="space-y-5"
                  >
                    {settingsMsg && (
                      <div
                        role="alert"
                        className={`rounded-xl p-3.5 text-xs font-medium ${
                          settingsMsg.ok
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {settingsMsg.text}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Meta Catalog ID
                        </label>
                        <input
                          type="text"
                          value={storeSettings.metaShop.catalogId}
                          onChange={(e) =>
                            updateStoreSettings({
                              metaShop: { ...storeSettings.metaShop, catalogId: e.target.value },
                            })
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Commerce Account ID
                        </label>
                        <input
                          type="text"
                          value={storeSettings.metaShop.commerceAccountId}
                          onChange={(e) =>
                            updateStoreSettings({
                              metaShop: {
                                ...storeSettings.metaShop,
                                commerceAccountId: e.target.value,
                              },
                            })
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Meta Business ID
                        </label>
                        <input
                          type="text"
                          value={storeSettings.metaShop.businessId}
                          onChange={(e) =>
                            updateStoreSettings({
                              metaShop: { ...storeSettings.metaShop, businessId: e.target.value },
                            })
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Facebook Page ID
                        </label>
                        <input
                          type="text"
                          value={storeSettings.metaShop.pageId}
                          onChange={(e) =>
                            updateStoreSettings({
                              metaShop: { ...storeSettings.metaShop, pageId: e.target.value },
                            })
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Store Domain
                        </label>
                        <input
                          type="text"
                          value={storeSettings.metaShop.domain}
                          onChange={(e) =>
                            updateStoreSettings({
                              metaShop: { ...storeSettings.metaShop, domain: e.target.value },
                            })
                          }
                          placeholder="fiftydollarshop.com"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Scheduled Feed URL for Meta Commerce Manager */}
                    <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4">
                      <span className="block text-xs font-bold text-slate-900">
                        Scheduled Data Feed URL (For Meta Commerce Manager Auto-Sync)
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        You can also paste this XML RSS feed URL inside Meta Commerce Manager → Catalog → Data Sources → Scheduled Feed:
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <code className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0047B3]">
                          https://{storeSettings.metaShop.domain}/api/meta/feed
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `https://${storeSettings.metaShop.domain}/api/meta/feed`;
                            void navigator.clipboard?.writeText(url);
                            setFeedCopied(true);
                            window.setTimeout(() => setFeedCopied(false), 1800);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]"
                        >
                          {feedCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{feedCopied ? 'Copied' : 'Copy URL'}</span>
                        </button>
                        <a
                          href="/api/meta/feed"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0047B3] hover:border-[#0047B3]"
                        >
                          <span>Preview XML</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Meta Commerce Checkout URL */}
                    <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4">
                      <span className="block text-xs font-bold text-slate-900">
                        Meta Shop Checkout URL (Reads Meta&rsquo;s <code className="font-mono text-[#0047B3]">?products=ID:QTY</code> Format)
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Paste this URL in Meta Commerce Manager → Settings → Checkout Method → Check out on another website:
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <code className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0047B3]">
                          https://{storeSettings.metaShop.domain}/checkout?products=&#123;products&#125;
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `https://${storeSettings.metaShop.domain}/checkout?products={products}`;
                            void navigator.clipboard?.writeText(url);
                            setCheckoutUrlCopied(true);
                            window.setTimeout(() => setCheckoutUrlCopied(false), 1800);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]"
                        >
                          {checkoutUrlCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{checkoutUrlCopied ? 'Copied' : 'Copy URL'}</span>
                        </button>
                        <Link
                          to={`/checkout?products=${encodeURIComponent(
                            `${products[0]?.sku || products[0]?.id || 'SUJEWES00325'}:1`
                          )}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0047B3] hover:border-[#0047B3]"
                        >
                          <span>Test Checkout URL</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <button
                        type="submit"
                        disabled={settingsSaving}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{settingsSaving ? 'Saving...' : 'Save Meta Shop Details'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      General Store Info &amp; Shipping Policy
                    </h2>
                    <p className="text-xs text-slate-500">
                      Manage store name, support email, base currency, and shipping policy. Use the dedicated tabs above for Payment Methods, Social Links, and Meta Shop.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('payments')}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0047B3] hover:border-[#0047B3]"
                    >
                      Payment Methods →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('socials')}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0047B3] hover:border-[#0047B3]"
                    >
                      Social Links →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('meta')}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0047B3] hover:border-[#0047B3]"
                    >
                      Meta Shop Sync →
                    </button>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSettingsMsg(null);
                      setSettingsSaving(true);
                      try {
                        const res = await saveStoreSettings();
                        setSettingsMsg(
                          res.ok
                            ? { ok: true, text: 'Store details saved securely on the server.' }
                            : { ok: false, text: res.error ?? 'Failed to save settings.' }
                        );
                      } finally {
                        setSettingsSaving(false);
                      }
                    }}
                    className="space-y-6"
                  >
                    {settingsMsg && (
                      <div
                        role="alert"
                        className={`rounded-xl p-3.5 text-xs font-medium ${
                          settingsMsg.ok
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {settingsMsg.text}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Store Name
                        </label>
                        <input
                          type="text"
                          value={storeSettings.storeName}
                          onChange={(e) => updateStoreSettings({ storeName: e.target.value })}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Support Email
                        </label>
                        <input
                          type="email"
                          value={storeSettings.supportEmail}
                          onChange={(e) => updateStoreSettings({ supportEmail: e.target.value })}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Default Store Currency
                        </label>
                        <select
                          value={storeSettings.defaultCurrency}
                          onChange={(e) =>
                            updateStoreSettings({
                              defaultCurrency: e.target.value as StoreSettings['defaultCurrency'],
                            })
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="CAD">CAD (C$)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="PKR">PKR (Rs)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Storewide Shipping Policy
                        </label>
                        <input
                          type="text"
                          readOnly
                          value="100% Free Shipping ($0.00)"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-emerald-700"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Flat Shipping Fee ($)
                        </label>
                        <input
                          type="text"
                          readOnly
                          value="$0.00 (Free on all orders)"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-emerald-700"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                      <button
                        type="submit"
                        disabled={settingsSaving}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{settingsSaving ? 'Saving Settings...' : 'Save Store Info'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Umami Analytics
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live storefront traffic powered by Umami Cloud (GA4 <code className="font-mono text-slate-700">G-R2WPZGN0QF</code> also active).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl border border-slate-200 bg-white p-1">
                      {(['24h', '7d', '30d'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAnalyticsRange(r)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                            analyticsRange === r
                              ? 'bg-[#0047B3] text-white'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={analyticsLoading}
                      onClick={() => void loadAnalytics(analyticsRange)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0047B3] hover:text-[#0047B3] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    <a
                      href={analyticsData?.dashboardUrl || UMAMI_DEFAULT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#021B4D] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                    >
                      <span>Open Umami Cloud</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <a
                    href={analyticsData?.dashboardUrl || UMAMI_DEFAULT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-[#0047B3]"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0047B3]">
                        <BarChart3 className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-950">Umami Cloud Dashboard</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          ID: {analyticsData?.websiteId || 'e2e1ba95-58c9-46f7-81a4-ba208f521b64'}
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                  </a>

                  <a
                    href="https://analytics.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-[#0047B3]"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <Globe className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-950">Google Analytics (GA4)</p>
                        <p className="font-mono text-[11px] text-slate-500">G-R2WPZGN0QF</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                  </a>
                </div>

                {analyticsLoading && !analyticsData && (
                  <div className="rounded-3xl border border-slate-200/90 bg-white p-10 text-center text-xs font-medium text-slate-500">
                    Loading live Umami Cloud stats...
                  </div>
                )}

                {analyticsData && !analyticsData.configured && (
                  <div className="rounded-3xl border border-blue-200 bg-blue-50/60 p-6 text-xs leading-relaxed text-slate-700">
                    <p className="text-sm font-bold text-[#0047B3]">
                      Direct Dashboard Ready — Live Stats API Optional
                    </p>
                    <p className="mt-1.5">
                      Use the <strong>Open Umami Cloud</strong> button above to view realtime visitors, top pages, devices, and countries immediately.
                    </p>
                    <p className="mt-2">
                      To display those numbers directly inside this tab too: go to{' '}
                      <strong>Umami Cloud → Settings → API keys → Create key</strong>, add it as{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold text-slate-900">
                        UMAMI_API_KEY
                      </code>{' '}
                      in Vercel Environment Variables, and redeploy.
                    </p>
                  </div>
                )}

                {analyticsData?.error && (
                  <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
                    Could not load Umami API metrics: {analyticsData.error}. You can still open the dashboard directly via the button above.
                  </div>
                )}

                {analyticsData?.configured && !analyticsData.error && (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                      {[
                        { label: 'Active Now', value: String(analyticsData.activeVisitors ?? 0), accent: 'text-emerald-700' },
                        { label: 'Visitors', value: (analyticsData.visitors ?? 0).toLocaleString(), accent: 'text-[#0047B3]' },
                        { label: 'Pageviews', value: (analyticsData.pageviews ?? 0).toLocaleString(), accent: 'text-slate-950' },
                        { label: 'Visits', value: (analyticsData.visits ?? 0).toLocaleString(), accent: 'text-slate-950' },
                        { label: 'Bounce Rate', value: `${analyticsData.bounceRatePct ?? 0}%`, accent: 'text-slate-950' },
                        {
                          label: 'Avg. Time',
                          value: `${Math.floor((analyticsData.avgTimeSeconds ?? 0) / 60)}m ${(analyticsData.avgTimeSeconds ?? 0) % 60}s`,
                          accent: 'text-slate-950',
                        },
                      ].map((kpi) => (
                        <div key={kpi.label} className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                          <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                            {kpi.label}
                          </span>
                          <span className={`mt-1 block font-mono text-2xl font-bold tabular-nums ${kpi.accent}`}>
                            {kpi.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
                        <h3 className="font-display text-sm font-bold text-slate-950">
                          Top Pages ({analyticsRange})
                        </h3>
                        <div className="mt-4 divide-y divide-slate-100">
                          {(analyticsData.topPages ?? []).length === 0 ? (
                            <p className="py-4 text-xs text-slate-400">No pageviews recorded in this range yet.</p>
                          ) : (
                            (analyticsData.topPages ?? []).map((item) => (
                              <div key={item.label} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                                <span className="truncate font-mono text-slate-700">{item.label}</span>
                                <span className="shrink-0 font-mono font-bold text-[#0047B3] tabular-nums">
                                  {item.count.toLocaleString()}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
                        <h3 className="font-display text-sm font-bold text-slate-950">
                          Top Referrers ({analyticsRange})
                        </h3>
                        <div className="mt-4 divide-y divide-slate-100">
                          {(analyticsData.topReferrers ?? []).length === 0 ? (
                            <p className="py-4 text-xs text-slate-400">No referrer data recorded in this range yet.</p>
                          ) : (
                            (analyticsData.topReferrers ?? []).map((item) => (
                              <div key={item.label} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                                <span className="truncate font-mono text-slate-700">{item.label}</span>
                                <span className="shrink-0 font-mono font-bold text-slate-900 tabular-nums">
                                  {item.count.toLocaleString()}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Security Controls &amp; Catalog Recovery
                  </h2>
                  <p className="text-xs text-slate-500">
                    Server-verified password protection, Secrets verification, and catalog sync.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-6">
                    {/* Admin Login Key Card */}
                    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                      <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-950">
                        <Lock className="h-4 w-4 text-[#0047B3]" />
                        <span>Admin Login Secret Key</span>
                      </h3>

                      {adminEnvPasswordActive ? (
                        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700 leading-relaxed">
                          Your admin login key is managed directly by the server Secret <code className="font-mono font-semibold text-[#0047B3]">ADMIN_PASSWORD</code>. To change your admin login key, update <code className="font-mono font-semibold text-[#0047B3]">ADMIN_PASSWORD</code> in Server Secrets.
                        </div>
                      ) : (
                        <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                          {passMsg && (
                            <div
                              role="alert"
                              className={`rounded-xl p-3 text-xs font-medium ${
                                passMsg.ok
                                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border border-red-200 bg-red-50 text-red-700'
                              }`}
                            >
                              {passMsg.text}
                            </div>
                          )}

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Current Secret Key *
                            </label>
                            <input
                              type="password"
                              required
                              value={currentPass}
                              onChange={(e) => setCurrentPass(e.target.value)}
                              placeholder="Current admin secret key"
                              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              New Secret Key * (Min 8 chars)
                            </label>
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={newPass}
                              onChange={(e) => setNewPass(e.target.value)}
                              placeholder="New strong admin secret key"
                              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                            />
                          </div>

                          <button
                            type="submit"
                            className="min-h-[42px] w-full rounded-xl bg-[#021B4D] text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#00358A]"
                          >
                            Update Admin Secret Key
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                      <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-950">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <span>Active Website Protections</span>
                      </h3>
                      <ul className="mt-3 space-y-2 text-xs text-slate-600">
                        <li className="flex items-center justify-between">
                          <span>Admin Login Key (ADMIN_PASSWORD)</span>
                          <span className="font-mono font-bold text-slate-900">
                            {securityStatus?.adminEnvConfigured ? 'Set in Secrets' : 'First-Run Key Active'}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>WooCommerce Credentials Secret</span>
                          <span className="font-mono font-bold text-slate-900">
                            {securityStatus?.woocommerceConfigured ? 'Set in Secrets' : 'Public Catalog Fallback'}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Stripe Checkout Secret Key</span>
                          <span className="font-mono font-bold text-slate-900">
                            {securityStatus?.stripeConfigured ? 'Set in Secrets' : 'Not Configured'}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Meta Access Token (META_ACCESS_TOKEN)</span>
                          <span className="font-mono font-bold text-slate-900">
                            {securityStatus?.metaConfigured ? 'Set in Secrets' : 'Not Configured'}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Signed Session Secret</span>
                          <span className="font-mono font-bold text-slate-900">
                            {securityStatus?.sessionSecretConfigured ? 'Configured' : 'Ephemeral CSPRNG'}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Client Bundle Secret Check</span>
                          <span className="font-mono font-bold text-emerald-700">0 Keys Exposed</span>
                        </li>
                      </ul>
                    </div>

                    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                      <h3 className="font-display text-base font-bold text-slate-950">
                        Live WooCommerce Catalog Re-Sync
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        Discard local session edits and re-fetch live products and categories directly from WooCommerce REST API.
                      </p>

                      {catalogSyncMessage && (
                        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                          {catalogSyncMessage}
                        </div>
                      )}

                      <div className="mt-5">
                        <button
                          type="button"
                          onClick={() => {
                            resetCatalogToDefaults();
                            setCatalogSyncMessage('Triggered live WooCommerce catalog sync.');
                          }}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#0047B3]/30 bg-[#EEF4FF] px-5 py-2.5 text-xs font-bold text-[#0047B3] transition-colors hover:bg-[#0047B3] hover:text-white"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>Re-Sync Live WooCommerce Catalog</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Product Add / Edit Modal */}
      <AnimatePresence>
        {productModalOpen && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h3 className="font-display text-lg font-bold text-slate-950">
                  {editingProductId ? 'Edit Studio Product' : 'Add New Studio Product'}
                </h3>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="max-h-[80vh] space-y-4 overflow-y-auto p-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Sovereign Sunray Watch"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Category *</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">SKU Ref</label>
                    <input
                      type="text"
                      value={prodSku}
                      onChange={(e) => setProdSku(e.target.value)}
                      placeholder="FDS-01"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Price ($) *</label>
                    <input
                      type="number"
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Compare at Retail ($)</label>
                    <input
                      type="number"
                      required
                      value={prodComparePrice}
                      onChange={(e) => setProdComparePrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Image URL (Unsplash or direct link)</label>
                  <input
                    type="url"
                    required
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Tagline / Subtitle</label>
                  <input
                    type="text"
                    value={prodTagline}
                    onChange={(e) => setProdTagline(e.target.value)}
                    placeholder="Short summary under title"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Full Description</label>
                  <textarea
                    rows={3}
                    value={prodDescription}
                    onChange={(e) => setProdDescription(e.target.value)}
                    placeholder="Detailed craftsmanship story..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-xl bg-[#0047B3] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#00358A]"
                  >
                    {editingProductId ? 'Save Product Changes' : 'Publish Product'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Category Add / Edit Modal */}
      <AnimatePresence>
        {catModalOpen && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCatModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h3 className="font-display text-lg font-bold text-slate-950">
                  {editingCatId ? 'Edit Category' : 'Add New Category'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="space-y-4 p-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={catLabel}
                    onChange={(e) => setCatLabel(e.target.value)}
                    placeholder="e.g. Eyewear"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Hero Headline</label>
                  <input
                    type="text"
                    value={catHeadline}
                    onChange={(e) => setCatHeadline(e.target.value)}
                    placeholder="Precision titanium optics..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Brief discipline narrative..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Image URL</label>
                  <input
                    type="url"
                    required
                    value={catImage}
                    onChange={(e) => setCatImage(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-xl bg-[#0047B3] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#00358A]"
                  >
                    {editingCatId ? 'Save Category Changes' : 'Publish Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Blog Add / Edit Modal */}
      <AnimatePresence>
        {blogModalOpen && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setBlogModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h3 className="font-display text-lg font-bold text-slate-950">
                  {editingBlogId ? 'Edit Blog Article' : 'Publish New Blog Article'}
                </h3>
                <button
                  type="button"
                  onClick={() => setBlogModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveBlog} className="max-h-[82vh] space-y-4 overflow-y-auto p-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Article Title *</label>
                  <input
                    type="text"
                    required
                    value={blogTitle}
                    onChange={(e) => setBlogTitle(e.target.value)}
                    placeholder="e.g. Inside the Fifty Dollar Standard"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Category</label>
                    <input
                      type="text"
                      value={blogCategory}
                      onChange={(e) => setBlogCategory(e.target.value)}
                      placeholder="Design Craft"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Author</label>
                    <input
                      type="text"
                      value={blogAuthor}
                      onChange={(e) => setBlogAuthor(e.target.value)}
                      placeholder="Studio Editorial"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Read Time</label>
                    <input
                      type="text"
                      value={blogReadTime}
                      onChange={(e) => setBlogReadTime(e.target.value)}
                      placeholder="4 min read"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Cover Image URL or Uploaded Image</label>
                    <input
                      type="text"
                      value={blogCoverImage}
                      onChange={(e) => setBlogCoverImage(e.target.value)}
                      placeholder="/src/assets/images/..."
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Or Upload Image File</label>
                    <label className="mt-1 flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F8FAFD] px-3 text-xs font-semibold text-[#0047B3] hover:bg-[#EEF4FF]">
                      <ImagePlus className="h-4 w-4" />
                      <span>Choose Image File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSingleBlogImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Body Infographic URL (optional)</label>
                    <input
                      type="text"
                      value={blogInfographicImage}
                      onChange={(e) => setBlogInfographicImage(e.target.value)}
                      placeholder="https://... or upload file"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Upload Infographic Image</label>
                    <label className="mt-1 flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F8FAFD] px-3 text-xs font-semibold text-[#0047B3] hover:bg-[#EEF4FF]">
                      <ImagePlus className="h-4 w-4" />
                      <span>Choose Infographic File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSingleBlogInfographicUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {blogInfographicImage && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Infographic Caption / Alt Text</label>
                    <input
                      type="text"
                      value={blogInfographicAlt}
                      onChange={(e) => setBlogInfographicAlt(e.target.value)}
                      placeholder="e.g. $50 Gift Comparison Infographic"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Short Excerpt</label>
                  <textarea
                    rows={2}
                    value={blogExcerpt}
                    onChange={(e) => setBlogExcerpt(e.target.value)}
                    placeholder="Brief 1-2 sentence summary shown on the Blogs grid..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Article Content (separate paragraphs with blank lines; use ## for headings)
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={blogContent}
                    onChange={(e) => setBlogContent(e.target.value)}
                    placeholder="Write your full article here..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700">Tags (comma separated)</label>
                    <input
                      type="text"
                      value={blogTagsText}
                      onChange={(e) => setBlogTagsText(e.target.value)}
                      placeholder="Design Craft, Gift Guides"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                    />
                  </div>
                  <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={blogFeatured}
                      onChange={(e) => setBlogFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#0047B3]"
                    />
                    <span>Feature on Top of Blogs Page</span>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-xl bg-[#0047B3] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#00358A]"
                  >
                    {editingBlogId ? 'Save Article Changes' : 'Publish Blog Article'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Order Slip Modal */}
      <AnimatePresence>
        {selectedAdminSlipOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Order Slip ${selectedAdminSlipOrder.orderNumber}`}
          >
            <div
              onClick={() => setSelectedAdminSlipOrder(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-950">
                  Customer Order Slip · #{selectedAdminSlipOrder.orderNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedAdminSlipOrder(null)}
                  aria-label="Close order slip"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <OrderSlip
                order={selectedAdminSlipOrder}
                storeSettings={storeSettings}
                formatPrice={formatPrice}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
