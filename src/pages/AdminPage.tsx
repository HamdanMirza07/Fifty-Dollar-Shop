import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Lock,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore, type StoreOrder, type StoreSettings, type OrderStatus } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';
import type { Product, CategoryDefinition } from '../data/products';

type AdminTab = 'products' | 'categories' | 'orders' | 'settings' | 'security';

export function AdminPage() {
  const {
    products,
    categories,
    storeSettings,
    orders,
    isAdminAuthenticated,
    isDefaultPasswordActive,
    loginAdmin,
    logoutAdmin,
    changeAdminPassword,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    updateStoreSettings,
    updateOrderStatus,
    deleteOrder,
    resetCatalogToDefaults,
  } = useStore();

  const { formatPrice } = useCart();

  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  // Product Modal / Form State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0]?.id ?? 'Timepieces');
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

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const success = loginAdmin(passwordInput.trim());
    if (!success) {
      setLoginError('Incorrect password. Default password is admin123');
    }
  };

  const handleOpenNewProduct = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategory(categories[0]?.id ?? 'Timepieces');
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

    const slug = prodName
      .toLowerCase()
      .trim()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const newProd: Product = {
      id: editingProductId ?? `fds-custom-${Date.now()}`,
      slug: editingProductId ? (products.find((p) => p.id === editingProductId)?.slug ?? slug) : slug,
      sku: prodSku.trim() || 'FDS-100',
      name: prodName.trim(),
      category: prodCategory,
      colorFamily: 'Navy',
      colorHex: '#021B4D',
      price: Number(prodPrice) || 50,
      compareAtPrice: Number(prodComparePrice) || 165,
      rating: 4.9,
      reviewCount: 42,
      statusLabel: 'In Stock',
      image: prodImage.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
      imageAlt: prodName.trim(),
      tagline: prodTagline.trim() || 'Meticulously crafted direct from partner workshops.',
      description: prodDescription.trim() || 'Engineered direct with specialist ateliers and priced strictly at $50 flat.',
      formatLabel: prodFormat.trim() || 'Studio Edition',
      tags: ['Bestseller', 'Studio Drop'],
      variants: [
        { id: 'v1', name: 'Studio Standard / Matte', swatchHex: '#021B4D', editionNote: 'Standard finish' },
        { id: 'v2', name: 'Brushed Finish / Polish', swatchHex: '#C5A059', editionNote: 'Reserve finish' },
      ],
      specs: [
        { label: 'Craft', value: 'Direct Workshop Standard' },
        { label: 'Warranty', value: '24-Month Studio Guarantee' },
        { label: 'Price', value: '$50.00 Flat' },
      ],
      highlights: [
        'Direct foundry pricing with zero distributor markups',
        'Complimentary express shipping unlocked on 2+ items',
        'Backed by 30-day trial and 2-year warranty',
      ],
      careInstructions: 'Wipe clean with a dry microfiber cloth. Avoid prolonged submersion.',
      craftStory: 'Traditional retail multiplies manufacturing cost by 3.5x across distributors and department stores. We partner directly with specialist foundries to deliver flagship quality for $50.',
      shippingSummary: 'Dispatched within 24 hours · Free express delivery on 2+ items ($100+)',
      seoTitle: `${prodName.trim()} ($50) – Fifty Dollar Shop`,
      seoDescription: `Buy the ${prodName.trim()} for $50 flat. Direct workshop engineering with 24-month warranty.`,
      seoKeywords: ['$50 design', prodName.trim()],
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
    } else {
      addProduct(newProd);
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

    const newCat: CategoryDefinition = {
      id,
      slug,
      label: catLabel.trim(),
      image: catImage.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
      shortNote: 'Curated Studio Release',
      headline: catHeadline.trim() || 'Precision-engineered everyday objects.',
      description: catDescription.trim() || 'Commissioned direct from specialist foundries and priced strictly at $50 flat.',
      highlightSpec: 'Direct Workshop Standard',
    };

    if (editingCatId) {
      updateCategory(editingCatId, newCat);
    } else {
      addCategory(newCat);
    }
    setCatModalOpen(false);
  };

  const handlePasswordChange = (e: FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = changeAdminPassword(currentPass, newPass);
    if (res.ok) {
      setPassMsg({ ok: true, text: 'Admin password successfully updated.' });
      setCurrentPass('');
      setNewPass('');
    } else {
      setPassMsg({ ok: false, text: res.error ?? 'Failed to update password.' });
    }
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
                  Admin Control Center
                </h1>
                <p className="text-xs text-slate-500">
                  Manage products, categories, orders &amp; pricing
                </p>
              </div>
            </div>

            {isDefaultPasswordActive && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-bold">Default Password Notice:</p>
                <p className="mt-1">
                  You are currently using the default secure password <code className="font-mono font-bold">admin123</code>. You can change it anytime in Security settings after logging in.
                </p>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              {loginError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Master Admin Password *
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin password (admin123)"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-4 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-[#021B4D] text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#00358A]"
              >
                Authenticate Studio Admin
              </button>
            </form>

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

            <div className="flex flex-wrap items-center gap-3">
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
              <span className="block font-mono text-xs uppercase tracking-wider text-slate-400">
                Fulfillment Orders
              </span>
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
              { id: 'categories' as const, label: `Categories (${categories.length})`, icon: Store },
              { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: 'settings' as const, label: 'Store Settings', icon: Settings },
              { id: 'security' as const, label: 'Security & Backup', icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#0047B3] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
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
                  <button
                    type="button"
                    onClick={handleOpenNewProduct}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0047B3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Product</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-start gap-3">
                          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                            <ProductImage src={p.image} alt={p.name} title={p.name} className="h-full w-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0047B3]">
                              {p.category} · {p.sku}
                            </span>
                            <h3 className="mt-0.5 truncate font-display text-sm font-bold text-slate-950">
                              {p.name}
                            </h3>
                            <div className="mt-1 flex items-baseline gap-2">
                              <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                                {formatPrice(p.price)}
                              </span>
                              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                                {formatPrice(p.compareAtPrice)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="text-[11px] font-medium text-emerald-700">
                          {p.variants.length} finishes
                        </span>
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
                            onClick={() => deleteProduct(p.id)}
                            aria-label={`Delete ${p.name}`}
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
                        <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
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

            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Fulfillment Orders &amp; Receipts
                  </h2>
                  <p className="text-xs text-slate-500">
                    Review orders placed by customers, update fulfillment status, or manage records.
                  </p>
                </div>

                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                    <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
                    <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                      No orders recorded yet
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Orders placed through the checkout drawer will appear here instantly.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((o) => (
                      <div
                        key={o.orderNumber}
                        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                          <div>
                            <div className="flex items-center gap-2">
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
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Placed on {o.placedAt} by <strong className="text-slate-900">{o.customerName}</strong> ({o.email})
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <select
                              value={o.status}
                              onChange={(e) => updateOrderStatus(o.orderNumber, e.target.value as OrderStatus)}
                              aria-label={`Update order status for ${o.orderNumber}`}
                              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#0047B3] focus:outline-none"
                            >
                              <option value="Processing">Processing</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="Delivered">Delivered</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => deleteOrder(o.orderNumber)}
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
                              <span className="font-semibold text-slate-900">{o.paymentMethod}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Shipping Address</span>
                              <span className="max-w-[200px] truncate text-right text-slate-900">{o.addressSummary}</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-100 pt-2 font-display text-sm font-bold text-slate-950">
                              <span>Total Paid</span>
                              <span className="font-mono tabular-nums">{formatPrice(o.total)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Store Settings &amp; Policies
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure store name, default currency, free shipping threshold, and payment methods.
                  </p>
                </div>

                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setPassMsg({ ok: true, text: 'Store settings successfully saved.' });
                    }}
                    className="space-y-6"
                  >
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
                          onChange={(e) => updateStoreSettings({ defaultCurrency: e.target.value as StoreSettings['defaultCurrency'] })}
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
                          Free Shipping Threshold ($)
                        </label>
                        <input
                          type="number"
                          min={50}
                          step={10}
                          value={storeSettings.freeShippingThreshold}
                          onChange={(e) => updateStoreSettings({ freeShippingThreshold: Number(e.target.value) || 100 })}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Flat Shipping Fee ($)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={storeSettings.flatShippingFee}
                          onChange={(e) => updateStoreSettings({ flatShippingFee: Number(e.target.value) || 8 })}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700">
                        Accepted Payment Methods at Checkout
                      </span>
                      <div className="mt-2 flex flex-wrap gap-4">
                        {(['Card', 'Cash on Delivery'] as const).map((method) => {
                          const checked = storeSettings.acceptedPaymentMethods.includes(method);
                          return (
                            <label key={method} className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...storeSettings.acceptedPaymentMethods, method]
                                    : storeSettings.acceptedPaymentMethods.filter((m) => m !== method);
                                  updateStoreSettings({ acceptedPaymentMethods: next });
                                }}
                                className="h-4 w-4 rounded border-slate-300 text-[#0047B3] focus:ring-[#0047B3]"
                              />
                              <span>{method}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                      <button
                        type="submit"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0047B3] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00358A]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Save Store Settings</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Security &amp; Catalog Recovery
                  </h2>
                  <p className="text-xs text-slate-500">
                    Change your master admin password or reset storefront catalog to default demo data.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                    <h3 className="font-display text-base font-bold text-slate-950">
                      Change Admin Password
                    </h3>
                    <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                      {passMsg && (
                        <div
                          role="alert"
                          className={`rounded-xl p-3 text-xs font-medium ${
                            passMsg.ok
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border border-red-200 bg-red-50 text-red-750'
                          }`}
                        >
                          {passMsg.text}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Current Password *
                        </label>
                        <input
                          type="password"
                          required
                          value={currentPass}
                          onChange={(e) => setCurrentPass(e.target.value)}
                          placeholder="Current admin password"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          New Password * (Min 4 chars)
                        </label>
                        <input
                          type="password"
                          required
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          placeholder="New admin password"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="min-h-[42px] w-full rounded-xl bg-[#021B4D] text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#00358A]"
                      >
                        Update Master Password
                      </button>
                    </form>
                  </div>

                  <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
                    <h3 className="font-display text-base font-bold text-slate-950">
                      Factory Catalog Recovery
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      If you added test products or categories and want to restore the pristine 6-discipline Fifty Dollar Shop catalog and seed orders, click below.
                    </p>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Are you sure you want to restore default catalog products and settings?')) {
                            resetCatalogToDefaults();
                            alert('Catalog successfully reset to default demo state.');
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-5 py-2.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>Restore Default Catalog &amp; Settings</span>
                      </button>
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
    </PageTransition>
  );
}
