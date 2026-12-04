import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  ChevronDown,
  Coffee,
  Droplets,
  Globe,
  Headphones,
  Heart,
  Lamp,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Tag,
  User,
  Watch,
  X,
} from 'lucide-react';
import { CURRENCIES, useCart, type CurrencyCode } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { STUDIO_EASE, ScrollProgressBar } from './MotionPrimitives';
import { CategoryMenuList } from './CategoryMenuList';
import { CompareModal } from './CompareModal';
import { ProductImage } from './ProductImage';
import type { ProductCategory } from '../data/products';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', end: false },
  { to: '/about', label: 'About Us', end: false },
  { to: '/contact', label: 'Contact Us', end: false },
];

const MEGA_ICON_MAP: Record<string, typeof Watch> = {
  Timepieces: Watch,
  Audio: Headphones,
  Fragrance: Droplets,
  'Home & Coffee': Coffee,
  'Leather Goods': Briefcase,
  Lighting: Lamp,
};

export function Navbar() {
  const {
    totalCount,
    savedIds,
    openDrawer,
    currency,
    setCurrency,
    formatPrice,
  } = useCart();

  const {
    products,
    categories,
    storeSettings,
    getCategoryCount,
    getCategoryPath,
  } = useStore();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<ProductCategory>(
    () => categories[0]?.id ?? 'Timepieces'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('fds_account_email');
    } catch {
      return null;
    }
  });
  const [scrolled, setScrolled] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const triggerRef = useRef<HTMLDivElement>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);
  const currencyRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimer = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isHome = location.pathname === '/';
  const isCategoryRoute = location.pathname.startsWith('/category');

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === hoveredCat)) {
      setHoveredCat(categories[0].id);
    }
  }, [categories, hoveredCat]);

  const previewCategory = useMemo(
    () => categories.find((c) => c.id === hoveredCat) ?? categories[0],
    [categories, hoveredCat]
  );

  const previewProduct = useMemo(() => {
    if (!previewCategory) return products[0];
    return products.find((p) => p.category === previewCategory.id) ?? products[0];
  }, [products, previewCategory]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setCategoryDropdownOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!categoryDropdownOpen && !currencyDropdownOpen && !loginModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoryDropdownOpen(false);
        setCurrencyDropdownOpen(false);
        setLoginModalOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        categoryDropdownOpen &&
        !triggerRef.current?.contains(target) &&
        !megaMenuRef.current?.contains(target)
      ) {
        setCategoryDropdownOpen(false);
      }
      if (currencyDropdownOpen && !currencyRef.current?.contains(target)) {
        setCurrencyDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [categoryDropdownOpen, currencyDropdownOpen, loginModalOpen]);

  const openMegaMenu = () => {
    if (hoverCloseTimer.current) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    setCategoryDropdownOpen(true);
  };

  const scheduleCloseMegaMenu = () => {
    if (hoverCloseTimer.current) window.clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = window.setTimeout(() => {
      setCategoryDropdownOpen(false);
    }, 140);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <>
      <header
        className={`${
          isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
        } z-40 w-full transition-colors duration-300 ${
          isHome && !scrolled
            ? 'bg-transparent'
            : 'border-b border-white/15 bg-[#032B78]/92 shadow-[0_8px_28px_rgba(2,27,77,0.35)] backdrop-blur-md'
        }`}
      >
        <ScrollProgressBar />

        {/* Top Studio Utility Bar (Announcement Text + Currency Switcher + Account Person Icon on Right) */}
        <div
          className={`border-b border-white/10 transition-colors duration-300 ${
            isHome && !scrolled
              ? 'bg-[#02163F]/80 backdrop-blur-md'
              : 'bg-[#021B4D]/95'
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-[11px] text-blue-100 sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1 leading-snug">
              <p className="truncate font-medium text-blue-100/95">
                Direct workshop releases fixed flat at{' '}
                <span className="font-mono font-bold text-[#FFC20E]">
                  {formatPrice(50)}
                </span>{' '}
                — Free express shipping over{' '}
                <span className="font-mono font-bold text-white">
                  {formatPrice(storeSettings.freeShippingThreshold, { compact: true })}
                </span>
                .
              </p>
            </div>

            {/* Right Controls on Top Utility Bar: Currency Switcher + Login/Signup Person Icon */}
            <div className="flex shrink-0 items-center gap-2.5">
              {/* Currency Switcher Dropdown */}
              <div ref={currencyRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCurrencyDropdownOpen((v) => !v)}
                  aria-expanded={currencyDropdownOpen}
                  aria-haspopup="listbox"
                  aria-label={`Select currency (current ${currency})`}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
                >
                  <Globe className="h-3 w-3 text-[#FFC20E]" />
                  <span className="font-mono tracking-tight">{currency}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-150 ${
                      currencyDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {currencyDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: STUDIO_EASE }}
                      role="listbox"
                      aria-label="Currency selector"
                      className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-2xl"
                    >
                      <p className="px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Store Currency
                      </p>
                      {CURRENCIES.map((cur) => {
                        const active = cur.code === currency;
                        const samplePrice = (50 * cur.rate).toLocaleString('en-US', {
                          minimumFractionDigits: cur.decimals,
                          maximumFractionDigits: cur.decimals,
                        });
                        return (
                          <button
                            key={cur.code}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              setCurrency(cur.code as CurrencyCode);
                              setCurrencyDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'bg-[#EEF4FF] font-bold text-[#0047B3]'
                                : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#0047B3]">
                                {cur.code}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {cur.symbol.trim()}
                              </span>
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {cur.symbol}
                              {samplePrice}
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Login / Sign Up Person Icon */}
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                aria-label={signedInEmail ? `Account (${signedInEmail})` : 'Sign in or Sign up'}
                title={signedInEmail ? `Signed in as ${signedInEmail}` : 'Login / Sign Up'}
                className="relative inline-flex h-7 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
              >
                <User className="h-3.5 w-3.5 text-[#FFC20E]" />
                <span className="hidden sm:inline whitespace-nowrap">
                  {signedInEmail ? signedInEmail.split('@')[0] : 'Login / Sign Up'}
                </span>
                {signedInEmail && (
                  <span className="h-2 w-2 rounded-full bg-[#FFC20E]" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main Header Row: Logo Left | Centered Menu Pill | Bag & Quick Tools Right */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-6 lg:px-8">
          {/* Left Zone: Logo Mark */}
          <Link
            to="/"
            aria-label={`${storeSettings.storeName} Home`}
            className="group flex items-center justify-self-start whitespace-nowrap shrink-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-sm transition-transform duration-200 group-hover:scale-105">
              <img
                src="/assets/aistudio/image_631217a8.png"
                alt={storeSettings.storeName}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </span>
          </Link>

          {/* Center Zone: Perfectly Centered Navigation Pill (Home, Shop, Categories #3, About Us, Contact Us) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center gap-1 rounded-full border border-white/20 bg-[#021C52]/55 p-1 backdrop-blur-md lg:flex"
          >
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#021B4D]'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kinetic-header-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}

            {/* #3: Categories Mega Menu Trigger (right after Shop) */}
            <div
              ref={triggerRef}
              onMouseEnter={openMegaMenu}
              onMouseLeave={scheduleCloseMegaMenu}
              className="relative"
            >
              <button
                type="button"
                onClick={() => setCategoryDropdownOpen((v) => !v)}
                aria-expanded={categoryDropdownOpen}
                aria-haspopup="true"
                className={`relative inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 ${
                  isCategoryRoute
                    ? 'text-[#021B4D]'
                    : categoryDropdownOpen
                      ? 'bg-white/20 text-white'
                      : 'text-white/90 hover:text-white'
                }`}
              >
                {isCategoryRoute && (
                  <motion.span
                    layoutId="kinetic-header-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">Categories</span>
                <ChevronDown
                  className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${
                    categoryDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {NAV_ITEMS.slice(2).map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#021B4D]'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kinetic-header-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Zone: Search, Wishlist, Compare, Bag Icon CTA */}
          <div className="flex items-center justify-self-end gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle product search"
              aria-expanded={searchOpen}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 sm:inline-flex"
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            <Link
              to="/shop?saved=1"
              aria-label={`Wishlist (${savedIds.length} saved)`}
              className="relative hidden h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 sm:inline-flex"
            >
              <Heart className="h-4 w-4" />
              {savedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FFC20E] px-1 font-mono text-[10px] font-bold text-[#021B4D] tabular-nums">
                  {savedIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              aria-label="Compare objects"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 md:inline-flex"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={openDrawer}
              aria-label={`Shopping bag (${totalCount} items)`}
              title={`Shopping bag (${totalCount})`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#021B4D] shadow-md transition-colors hover:bg-blue-50 shrink-0"
            >
              <ShoppingBag className="h-4 w-4 text-[#0052CC]" />
              {totalCount > 0 && (
                <motion.span
                  key={totalCount}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FFC20E] px-1 font-mono text-[10px] font-bold text-[#021B4D] tabular-nums shadow-xs"
                >
                  {totalCount}
                </motion.span>
              )}
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Full-Width Desktop Categories Mega Menu */}
        <AnimatePresence>
          {categoryDropdownOpen && (
            <div
              ref={megaMenuRef}
              onMouseEnter={openMegaMenu}
              onMouseLeave={scheduleCloseMegaMenu}
              className="absolute inset-x-0 top-full z-50 hidden pt-2 lg:block"
            >
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.99 }}
                transition={{ duration: 0.18, ease: STUDIO_EASE }}
                className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-slate-900 shadow-[0_24px_60px_rgba(2,27,77,0.28)]">
                  {/* Top Mega Menu Header Strip */}
                  <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFD] px-6 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
                        Studio Disciplines
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs font-medium text-slate-600">
                        Select any category to explore dedicated releases at{' '}
                        <strong className="text-slate-900">{formatPrice(50)} flat</strong>
                      </span>
                    </div>
                    <Link
                      to="/shop"
                      onClick={() => setCategoryDropdownOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0047B3] transition-colors hover:text-[#021B4D]"
                    >
                      <span>View Full Catalog ({products.length})</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {/* Main 2-Zone Mega Menu Content */}
                  <div className="grid grid-cols-12">
                    {/* Left 8 Columns: Synced Category Grid */}
                    <div className="col-span-8 grid grid-cols-2 gap-3 p-5">
                      {categories.map((cat) => {
                        const Icon = MEGA_ICON_MAP[cat.id] ?? Package;
                        const count = getCategoryCount(cat.id);
                        const catPath = getCategoryPath(cat.id);
                        const isActiveCat = location.pathname === catPath;
                        const isHovered = hoveredCat === cat.id;

                        return (
                          <Link
                            key={cat.id}
                            to={catPath}
                            onMouseEnter={() => setHoveredCat(cat.id)}
                            onFocus={() => setHoveredCat(cat.id)}
                            onClick={() => setCategoryDropdownOpen(false)}
                            className={`group flex items-center gap-3.5 rounded-xl border p-3 transition-all duration-150 ${
                              isActiveCat
                                ? 'border-[#0047B3] bg-[#EEF4FF]/80 shadow-xs'
                                : isHovered
                                  ? 'border-[#0047B3]/35 bg-[#F4F7FC]'
                                  : 'border-slate-200/80 bg-white hover:border-[#0047B3]/35 hover:bg-[#F4F7FC]'
                            }`}
                          >
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-[#F5F6F8]">
                              <ProductImage
                                src={cat.image}
                                alt={cat.label}
                                title={cat.label}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <Icon className="h-3.5 w-3.5 shrink-0 text-[#0047B3]" />
                                <span className="truncate font-display text-sm font-bold text-slate-950 group-hover:text-[#0047B3]">
                                  {cat.label}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {cat.shortNote}
                              </p>
                              <div className="mt-1 flex items-center gap-2 font-mono text-[10px] font-semibold text-slate-500 tabular-nums">
                                <span className="text-[#0047B3]">{formatPrice(50)}</span>
                                <span className="text-slate-300">·</span>
                                <span>
                                  {count} {count === 1 ? 'Release' : 'Releases'}
                                </span>
                              </div>
                            </div>

                            <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[#0047B3]" />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Right 4 Columns: Live Category Preview & Utility Links */}
                    <div className="col-span-4 flex flex-col justify-between border-l border-slate-100 bg-[#F8FAFD] p-5">
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0047B3]">
                          Category Spotlight
                        </span>

                        {previewCategory && (
                          <Link
                            to={getCategoryPath(previewCategory.id)}
                            onClick={() => setCategoryDropdownOpen(false)}
                            className="group mt-3 block overflow-hidden rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs transition-all hover:border-[#0047B3]/40 hover:shadow-md"
                          >
                            {previewProduct && (
                              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#F5F6F8]">
                                <ProductImage
                                  src={previewProduct.image}
                                  alt={previewProduct.imageAlt}
                                  title={previewProduct.name}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <span className="absolute left-2 top-2 rounded bg-[#021B4D]/90 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFC20E] tabular-nums">
                                  {formatPrice(previewProduct.price)} Flat
                                </span>
                              </div>
                            )}

                            <div className="mt-3">
                              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {previewCategory.highlightSpec}
                              </p>
                              <h3 className="mt-1 truncate font-display text-sm font-bold text-slate-950 group-hover:text-[#0047B3]">
                                {previewCategory.label}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                                {previewCategory.headline}
                              </p>
                              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#0047B3]">
                                <span>Explore {previewCategory.label}</span>
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </div>
                            </div>
                          </Link>
                        )}
                      </div>

                      <div className="mt-4 space-y-1 border-t border-slate-200/80 pt-3">
                        <Link
                          to="/shop?saved=1"
                          onClick={() => setCategoryDropdownOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white hover:text-[#0047B3]"
                        >
                          <span className="flex items-center gap-2">
                            <Heart className="h-3.5 w-3.5 text-slate-400" />
                            <span>Saved Wishlist</span>
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            ({savedIds.length})
                          </span>
                        </Link>
                        <Link
                          to="/shop"
                          onClick={() => setCategoryDropdownOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white hover:text-[#0047B3]"
                        >
                          <span className="flex items-center gap-2">
                            <Tag className="h-3.5 w-3.5 text-[#E6A100]" />
                            <span>All {formatPrice(50, { compact: true })} Editions</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        </Link>
                        <Link
                          to="/about"
                          onClick={() => setCategoryDropdownOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white hover:text-[#0047B3]"
                        >
                          <span className="flex items-center gap-2">
                            <Award className="h-3.5 w-3.5 text-[#E6A100]" />
                            <span>Our {formatPrice(50, { compact: true })} Standard</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Expandable Search Bar */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="overflow-hidden border-t border-white/15 bg-[#022366]/95 backdrop-blur-md"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3 sm:px-6"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-200" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search watches, audio, fragrance, leather goods..."
                    className="min-h-[40px] w-full rounded-full border border-white/25 bg-white/10 pl-10 pr-4 text-sm text-white placeholder:text-blue-200 focus:border-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-full bg-[#FFC20E] px-5 text-xs font-bold text-[#021B4D] transition-colors hover:bg-[#FFD13B]"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Slide-Down Drawer */}
        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="overflow-hidden border-t border-white/15 bg-[#022569] text-white lg:hidden"
            >
              <div className="px-4 py-3">
                <form
                  onSubmit={handleSearchSubmit}
                  className="mb-3 flex items-center gap-2"
                >
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search products..."
                    aria-label="Search products"
                    className="min-h-[40px] flex-1 rounded-full border border-white/25 bg-white/10 px-4 text-sm text-white placeholder:text-blue-200 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFC20E] text-[#021B4D]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                <nav aria-label="Mobile navigation" className="space-y-1">
                  {NAV_ITEMS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex min-h-[42px] items-center rounded-lg px-3 text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-white text-slate-950'
                            : 'text-slate-200 hover:bg-white/10'
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setCompareOpen(true);
                    }}
                    className="flex min-h-[42px] w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>Compare Objects</span>
                  </button>
                </nav>

                {/* Mobile Currency Switcher */}
                <div className="mt-3 border-t border-white/15 pt-3">
                  <div className="flex items-center justify-between px-1 pb-2 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-[#FFC20E]" />
                      Currency
                    </span>
                    <span className="font-mono text-[#FFC20E]">{formatPrice(50)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CURRENCIES.map((cur) => {
                      const active = cur.code === currency;
                      return (
                        <button
                          key={cur.code}
                          type="button"
                          onClick={() => setCurrency(cur.code as CurrencyCode)}
                          className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition-colors ${
                            active
                              ? 'bg-[#FFC20E] text-[#021B4D]'
                              : 'bg-white/10 text-blue-100 hover:bg-white/20'
                          }`}
                        >
                          {cur.code} ({cur.symbol.trim()})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 bg-white pt-1 text-slate-900">
                <p className="px-5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Shop by Categories
                </p>
                <CategoryMenuList onNavigate={() => setMobileMenuOpen(false)} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <CompareModal isOpen={compareOpen} onClose={() => setCompareOpen(false)} />

      {/* Login / Sign Up Account Modal */}
      <AnimatePresence>
        {loginModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Member Login and Sign Up"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLoginModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between bg-gradient-to-r from-[#021B4D] to-[#0047B3] px-6 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[#FFC20E]">
                    <User className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold">
                      {signedInEmail
                        ? 'Member Account'
                        : authMode === 'signin'
                          ? 'Sign In'
                          : 'Create Account'}
                    </h2>
                    <p className="text-[11px] text-blue-100/80">
                      {signedInEmail
                        ? 'Your studio releases & saved objects'
                        : 'Track orders and saved releases'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  aria-label="Close login modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6">
                {signedInEmail ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm text-emerald-950">
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-emerald-700">Signed in as</p>
                        <p className="truncate font-medium">{signedInEmail}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to="/admin"
                        onClick={() => setLoginModalOpen(false)}
                        className="inline-flex min-h-[40px] items-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-[#0047B3] hover:bg-blue-100"
                      >
                        Open Admin Panel
                      </Link>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              window.localStorage.removeItem('fds_account_email');
                            } catch {
                              // Ignore storage error
                            }
                            setSignedInEmail(null);
                          }}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoginModalOpen(false)}
                          className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0047B3] px-5 py-2 text-xs font-bold text-white hover:bg-[#00358A]"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Sign In / Sign Up Mode Switcher */}
                    <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setAuthMode('signin')}
                        className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                          authMode === 'signin'
                            ? 'bg-white text-[#0047B3] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthMode('signup')}
                        className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                          authMode === 'signup'
                            ? 'bg-white text-[#0047B3] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Sign Up
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const clean = loginEmail.trim();
                        if (!clean) return;
                        try {
                          window.localStorage.setItem('fds_account_email', clean);
                        } catch {
                          // Ignore storage error
                        }
                        setSignedInEmail(clean);
                        setLoginName('');
                        setLoginEmail('');
                        setLoginPassword('');
                      }}
                      className="space-y-4"
                    >
                      {authMode === 'signup' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={loginName}
                            onChange={(e) => setLoginName(e.target.value)}
                            placeholder="Your full name"
                            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[42px] w-full rounded-xl bg-[#0047B3] text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#021B4D]"
                      >
                        {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
