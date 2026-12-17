import fs from 'fs';
import path from 'path';
import type { CategoryDefinition, Product, ProductColorFamily } from '../src/data/products.ts';
import {
  createEmptyCatalogOverrides,
  normalizeCatalogOverrides,
  type CatalogOverrides,
} from '../src/utils/catalogMerge.ts';
import {
  getWritableStudioDataDir,
  sanitizeImageOrAssetUrl,
  sanitizeText,
} from './security.ts';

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
  syncedProductIds: string[];
}

export interface ServerStoreSettings {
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

export interface ServerOrderItem {
  productId: string;
  wooId?: number;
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

export interface ServerOrderRecord {
  orderNumber: string;
  websiteRef?: string;
  idempotencyKey?: string;
  placedAt: string;
  createdAtIso: string;
  customerName: string;
  email: string;
  phone: string;
  addressSummary: string;
  paymentMethod: PaymentMethodOption;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: ServerOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  wooOrderId?: number;
  stripeSessionId?: string;
  stripeCheckoutUrl?: string;
}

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
  syncedProductIds: [],
};

export const DEFAULT_SERVER_STORE_SETTINGS: ServerStoreSettings = {
  storeName: 'Fifty Dollar Shop',
  supportEmail: 'support@fiftydollarshop.com',
  defaultCurrency: 'USD',
  freeShippingThreshold: 100,
  flatShippingFee: 8,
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

const VALID_CURRENCIES: StoreCurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'PKR'];
const VALID_STATUSES: OrderStatus[] = ['Processing', 'Dispatched', 'Delivered'];
const SOCIAL_PLATFORMS: SocialPlatformId[] = ['instagram', 'facebook', 'tiktok', 'youtube'];

function getStateFile(): string {
  return path.join(getWritableStudioDataDir(), 'store-state.json');
}

interface PersistedState {
  settings: ServerStoreSettings;
  orders: ServerOrderRecord[];
  catalogOverrides: CatalogOverrides;
  adminOrdersSeenAt?: string;
}

let memoryState: PersistedState | null = null;

function sanitizeExternalHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname.includes('.')) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeStripeLinkUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return '';
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'buy.stripe.com' || parsed.hostname === 'checkout.stripe.com')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeNumericMetaId(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const digits = raw.trim();
  if (/^\d{5,30}$/.test(digits)) return digits;
  return digits === '' ? '' : fallback;
}

function sanitizeDomainHost(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  let host = raw.trim().toLowerCase();
  host = host.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0];
  if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(host) && host.length <= 120) {
    return host;
  }
  return fallback;
}

function loadState(): PersistedState {
  if (memoryState) return memoryState;
  try {
    const file = getStateFile();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Partial<PersistedState>;
      memoryState = {
        settings: sanitizeStoreSettings(parsed?.settings ?? {}, DEFAULT_SERVER_STORE_SETTINGS),
        orders: Array.isArray(parsed?.orders) ? parsed.orders : [],
        catalogOverrides: normalizeCatalogOverrides(parsed?.catalogOverrides),
        adminOrdersSeenAt:
          typeof parsed?.adminOrdersSeenAt === 'string' ? parsed.adminOrdersSeenAt : '',
      };
      return memoryState;
    }
  } catch {
    // Fallback to clean state
  }
  memoryState = {
    settings: { ...DEFAULT_SERVER_STORE_SETTINGS },
    orders: [],
    catalogOverrides: createEmptyCatalogOverrides(),
    adminOrdersSeenAt: '',
  };
  return memoryState;
}

function saveState(state: PersistedState): void {
  memoryState = state;
  try {
    fs.writeFileSync(getStateFile(), JSON.stringify(state, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Ignore read-only filesystem errors on ephemeral deployments
  }
}

export function sanitizeStoreSettings(
  patch: unknown,
  base: ServerStoreSettings = DEFAULT_SERVER_STORE_SETTINGS
): ServerStoreSettings {
  const input = (patch && typeof patch === 'object' ? patch : {}) as Record<string, unknown>;

  const storeName =
    typeof input.storeName === 'string' && sanitizeText(input.storeName, 80)
      ? sanitizeText(input.storeName, 80)
      : base.storeName;

  const supportEmail =
    typeof input.supportEmail === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.supportEmail.trim())
      ? input.supportEmail.trim().slice(0, 120)
      : base.supportEmail;

  const defaultCurrency = VALID_CURRENCIES.includes(input.defaultCurrency as StoreCurrencyCode)
    ? (input.defaultCurrency as StoreCurrencyCode)
    : base.defaultCurrency;

  const freeShippingThresholdRaw = Number(input.freeShippingThreshold);
  const freeShippingThreshold =
    Number.isFinite(freeShippingThresholdRaw) &&
    freeShippingThresholdRaw >= 0 &&
    freeShippingThresholdRaw <= 10000
      ? Math.round(freeShippingThresholdRaw)
      : base.freeShippingThreshold;

  const flatShippingFeeRaw = Number(input.flatShippingFee);
  const flatShippingFee =
    Number.isFinite(flatShippingFeeRaw) &&
    flatShippingFeeRaw >= 0 &&
    flatShippingFeeRaw <= 500
      ? Math.round(flatShippingFeeRaw)
      : base.flatShippingFee;

  const acceptedPaymentMethods: PaymentMethodOption[] = ['Stripe'];

  const cardProviderLabel =
    typeof input.cardProviderLabel === 'string' && sanitizeText(input.cardProviderLabel, 100)
      ? sanitizeText(input.cardProviderLabel, 100)
      : base.cardProviderLabel;

  const stripePaymentLinkUrl =
    typeof input.stripePaymentLinkUrl === 'string'
      ? sanitizeStripeLinkUrl(input.stripePaymentLinkUrl)
      : base.stripePaymentLinkUrl;

  const codInstructions =
    typeof input.codInstructions === 'string' && sanitizeText(input.codInstructions, 220)
      ? sanitizeText(input.codInstructions, 220)
      : base.codInstructions;

  const rawBank =
    input.bankTransferDetails && typeof input.bankTransferDetails === 'object'
      ? (input.bankTransferDetails as Record<string, unknown>)
      : {};

  const bankTransferDetails: BankTransferDetails = {
    accountName:
      typeof rawBank.accountName === 'string' && sanitizeText(rawBank.accountName, 100)
        ? sanitizeText(rawBank.accountName, 100)
        : base.bankTransferDetails.accountName,
    bankName: (() => {
      const rawName =
        typeof rawBank.bankName === 'string' && sanitizeText(rawBank.bankName, 100)
          ? sanitizeText(rawBank.bankName, 100)
          : base.bankTransferDetails.bankName;
      return /nayapay/i.test(rawName) || /\//.test(rawName) ? 'WISE' : rawName;
    })(),
    accountNumberMasked:
      typeof rawBank.accountNumberMasked === 'string' &&
      sanitizeText(rawBank.accountNumberMasked, 40)
        ? sanitizeText(rawBank.accountNumberMasked, 40)
        : base.bankTransferDetails.accountNumberMasked,
    routingOrIban:
      typeof rawBank.routingOrIban === 'string' && sanitizeText(rawBank.routingOrIban, 80)
        ? sanitizeText(rawBank.routingOrIban, 80)
        : base.bankTransferDetails.routingOrIban,
    instructions:
      typeof rawBank.instructions === 'string' && sanitizeText(rawBank.instructions, 220)
        ? sanitizeText(rawBank.instructions, 220)
        : base.bankTransferDetails.instructions,
  };

  const rawSocials =
    input.socialLinks && typeof input.socialLinks === 'object'
      ? (input.socialLinks as Record<string, unknown>)
      : {};

  const socialLinks = { ...base.socialLinks };
  for (const platform of SOCIAL_PLATFORMS) {
    const incoming = rawSocials[platform];
    const baseItem = base.socialLinks[platform] ?? DEFAULT_SOCIAL_LINKS[platform];
    if (incoming && typeof incoming === 'object') {
      const obj = incoming as Record<string, unknown>;
      let cleanUrl =
        typeof obj.url === 'string'
          ? sanitizeExternalHttpUrl(obj.url)
          : baseItem.url;
      let cleanHandle =
        typeof obj.handle === 'string' && sanitizeText(obj.handle, 60)
          ? sanitizeText(obj.handle, 60)
          : baseItem.handle;
      if (
        platform === 'instagram' &&
        /^https?:\/\/(www\.)?instagram\.com\/fiftydollarshop\/?(\?.*)?$/i.test(cleanUrl)
      ) {
        cleanUrl = 'https://www.instagram.com/fiftydollarshop1/';
        cleanHandle = '@fiftydollarshop1';
      }
      socialLinks[platform] = {
        url: cleanUrl,
        handle: cleanHandle,
        followers:
          typeof obj.followers === 'string' && sanitizeText(obj.followers, 40)
            ? sanitizeText(obj.followers, 40)
            : baseItem.followers,
        tagline:
          typeof obj.tagline === 'string' && sanitizeText(obj.tagline, 160)
            ? sanitizeText(obj.tagline, 160)
            : baseItem.tagline,
      };
    } else {
      socialLinks[platform] = baseItem;
    }
  }

  let heroProductIds = base.heroProductIds;
  if (Array.isArray(input.heroProductIds)) {
    heroProductIds = Array.from(
      new Set(
        input.heroProductIds
          .map((id) => sanitizeText(id, 60))
          .filter(Boolean)
      )
    ).slice(0, 24);
  }

  const baseMeta = base.metaShop ?? DEFAULT_META_SHOP_CONFIG;
  const rawMeta =
    input.metaShop && typeof input.metaShop === 'object'
      ? (input.metaShop as Record<string, unknown>)
      : {};

  const metaShop: MetaShopConfig = {
    catalogId: sanitizeNumericMetaId(rawMeta.catalogId, baseMeta.catalogId),
    commerceAccountId: sanitizeNumericMetaId(
      rawMeta.commerceAccountId,
      baseMeta.commerceAccountId
    ),
    businessId: sanitizeNumericMetaId(rawMeta.businessId, baseMeta.businessId),
    pageId: sanitizeNumericMetaId(rawMeta.pageId, baseMeta.pageId),
    domain: sanitizeDomainHost(rawMeta.domain, baseMeta.domain),
    lastSyncedAt:
      typeof rawMeta.lastSyncedAt === 'string'
        ? sanitizeText(rawMeta.lastSyncedAt, 40)
        : baseMeta.lastSyncedAt,
    lastSyncedCount:
      Number.isFinite(Number(rawMeta.lastSyncedCount)) && Number(rawMeta.lastSyncedCount) >= 0
        ? Math.round(Number(rawMeta.lastSyncedCount))
        : baseMeta.lastSyncedCount,
    lastSyncMessage:
      typeof rawMeta.lastSyncMessage === 'string'
        ? sanitizeText(rawMeta.lastSyncMessage, 240)
        : baseMeta.lastSyncMessage,
    syncedProductIds: Array.isArray(rawMeta.syncedProductIds)
      ? Array.from(
          new Set(
            rawMeta.syncedProductIds
              .map((id) => sanitizeText(id, 60))
              .filter(Boolean)
          )
        ).slice(0, 500)
      : baseMeta.syncedProductIds ?? [],
  };

  return {
    storeName,
    supportEmail,
    defaultCurrency,
    freeShippingThreshold,
    flatShippingFee,
    acceptedPaymentMethods,
    cardProviderLabel,
    stripePaymentLinkUrl,
    codInstructions,
    bankTransferDetails,
    socialLinks,
    heroProductIds,
    metaShop,
  };
}

export function getServerStoreSettings(): ServerStoreSettings {
  return loadState().settings;
}

export function updateServerStoreSettings(patch: unknown): ServerStoreSettings {
  const current = loadState();
  const nextSettings = sanitizeStoreSettings(patch, current.settings);
  saveState({ ...current, settings: nextSettings });
  return nextSettings;
}

export function getServerOrders(): ServerOrderRecord[] {
  return loadState().orders;
}

export function getAdminOrdersSeenAt(): string {
  return loadState().adminOrdersSeenAt ?? '';
}

export function markAdminOrdersSeen(seenAtIso?: string): string {
  const current = loadState();
  const timestamp =
    typeof seenAtIso === 'string' && !Number.isNaN(Date.parse(seenAtIso))
      ? seenAtIso
      : new Date().toISOString();
  saveState({ ...current, adminOrdersSeenAt: timestamp });
  return timestamp;
}

export function getOrdersForCustomerEmail(email: string): ServerOrderRecord[] {
  const normalized = email.trim().toLowerCase();
  return loadState().orders.filter((o) => o.email.toLowerCase() === normalized);
}

export function findOrderByIdempotencyKey(idempotencyKey: string): ServerOrderRecord | null {
  const clean = idempotencyKey.trim();
  if (!clean) return null;
  return loadState().orders.find((o) => o.idempotencyKey === clean) ?? null;
}

export function findOrderByWooId(wooOrderId: number): ServerOrderRecord | null {
  if (!Number.isFinite(wooOrderId) || wooOrderId <= 0) return null;
  return loadState().orders.find((o) => o.wooOrderId === wooOrderId) ?? null;
}

export function addServerOrder(order: ServerOrderRecord): void {
  const current = loadState();
  const nextOrders = [order, ...current.orders].slice(0, 500);
  saveState({ ...current, orders: nextOrders });
}

export function markOrderPaidByStripeSession(sessionId: string): ServerOrderRecord | null {
  const current = loadState();
  let matched: ServerOrderRecord | null = null;
  const nextOrders = current.orders.map((o) => {
    if (o.stripeSessionId === sessionId) {
      matched = { ...o, paymentStatus: 'Paid', status: 'Processing' };
      return matched;
    }
    return o;
  });
  if (matched) {
    saveState({ ...current, orders: nextOrders });
  }
  return matched;
}

export function markOrderPaidByWooId(wooOrderId: number): ServerOrderRecord | null {
  const current = loadState();
  let matched: ServerOrderRecord | null = null;
  const nextOrders = current.orders.map((o) => {
    if (o.wooOrderId === wooOrderId) {
      matched = { ...o, paymentStatus: 'Paid', status: 'Processing' };
      return matched;
    }
    return o;
  });
  if (matched) {
    saveState({ ...current, orders: nextOrders });
  }
  return matched;
}

export function updateServerOrderStatus(
  orderNumber: string,
  status: unknown
): { ok: boolean; order?: ServerOrderRecord } {
  if (!VALID_STATUSES.includes(status as OrderStatus)) {
    return { ok: false };
  }
  const current = loadState();
  let updated: ServerOrderRecord | undefined;
  const nextOrders = current.orders.map((o) => {
    if (o.orderNumber === orderNumber) {
      updated = { ...o, status: status as OrderStatus };
      return updated;
    }
    return o;
  });
  if (!updated) return { ok: false };
  saveState({ ...current, orders: nextOrders });
  return { ok: true, order: updated };
}

export function deleteServerOrder(orderNumber: string): boolean {
  const current = loadState();
  const nextOrders = current.orders.filter((o) => o.orderNumber !== orderNumber);
  if (nextOrders.length === current.orders.length) return false;
  saveState({ ...current, orders: nextOrders });
  return true;
}

// --- Catalog Persistence (Product & Category Add / Update / Delete Overrides) ---
function sanitizeProductRecord(raw: unknown, fallbackId?: string): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = sanitizeText(obj.id ?? fallbackId ?? '', 80);
  const name = sanitizeText(obj.name ?? '', 160);
  if (!id || !name) return null;

  const slug =
    sanitizeText(obj.slug ?? '', 160) ||
    name
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    id;

  const category = sanitizeText(obj.category ?? 'Studio Drop', 80) || 'Studio Drop';
  const priceRaw = Number(obj.price);
  const price = Number.isFinite(priceRaw) && priceRaw > 0 && priceRaw <= 50000 ? priceRaw : 50;
  const compareRaw = Number(obj.compareAtPrice);
  const compareAtPrice =
    Number.isFinite(compareRaw) && compareRaw >= price && compareRaw <= 100000
      ? compareRaw
      : Math.max(price * 3, 165);

  const image =
    sanitizeImageOrAssetUrl(obj.image) ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80';

  const galleryImages = Array.isArray(obj.galleryImages)
    ? obj.galleryImages
        .map((g) => sanitizeImageOrAssetUrl(g))
        .filter(Boolean)
        .slice(0, 12)
    : undefined;

  const categories = Array.isArray(obj.categories)
    ? obj.categories.map((c) => sanitizeText(c, 80)).filter(Boolean).slice(0, 12)
    : [category];

  const categorySlugs = Array.isArray(obj.categorySlugs)
    ? obj.categorySlugs.map((s) => sanitizeText(s, 80)).filter(Boolean).slice(0, 12)
    : undefined;

  const tags = Array.isArray(obj.tags)
    ? obj.tags.map((t) => sanitizeText(t, 50)).filter(Boolean).slice(0, 12)
    : ['Studio Drop'];

  const variants = Array.isArray(obj.variants) && obj.variants.length > 0
    ? obj.variants.slice(0, 12).map((v, idx) => {
        const vo = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
        return {
          id: sanitizeText(vo.id ?? `v${idx + 1}`, 40) || `v${idx + 1}`,
          name: sanitizeText(vo.name ?? 'Studio Standard', 80) || 'Studio Standard',
          swatchHex: sanitizeText(vo.swatchHex ?? '#021B4D', 20) || '#021B4D',
          editionNote: sanitizeText(vo.editionNote ?? '', 80) || 'Standard finish',
        };
      })
    : [
        {
          id: 'v1',
          name: 'Studio Standard / Matte',
          swatchHex: '#021B4D',
          editionNote: 'Standard finish',
        },
      ];

  const specs = Array.isArray(obj.specs)
    ? obj.specs.slice(0, 16).map((s) => {
        const so = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
        return {
          label: sanitizeText(so.label ?? 'Spec', 60) || 'Spec',
          value: sanitizeText(so.value ?? '', 120) || 'Studio Standard',
        };
      })
    : [{ label: 'Price', value: `$${price.toFixed(2)}` }];

  const highlights = Array.isArray(obj.highlights)
    ? obj.highlights.map((h) => sanitizeText(h, 200)).filter(Boolean).slice(0, 10)
    : ['Direct workshop craft'];

  const reviews = Array.isArray(obj.reviews)
    ? obj.reviews.slice(0, 20).map((r, idx) => {
        const ro = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
        const ratingNum = Number(ro.rating);
        return {
          id: sanitizeText(ro.id ?? `rev-${idx + 1}`, 40) || `rev-${idx + 1}`,
          author: sanitizeText(ro.author ?? 'Verified Collector', 60) || 'Verified Collector',
          role: sanitizeText(ro.role ?? 'Customer', 60) || 'Customer',
          rating: Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : 5,
          date: sanitizeText(ro.date ?? 'Dec 2026', 40) || 'Dec 2026',
          title: sanitizeText(ro.title ?? 'Verified Review', 100) || 'Verified Review',
          comment: sanitizeText(ro.comment ?? '', 600) || 'Great studio quality.',
          verifiedVariant: sanitizeText(ro.verifiedVariant ?? 'Studio Standard', 80) || 'Studio Standard',
        };
      })
    : [];

  const wooIdNum = Number(obj.wooId);
  const VALID_COLOR_FAMILIES: ProductColorFamily[] = ['Navy', 'Charcoal', 'Amber', 'Alabaster', 'Brass'];
  const rawColor = sanitizeText(obj.colorFamily ?? 'Navy', 40);
  const colorFamily: ProductColorFamily =
    VALID_COLOR_FAMILIES.find((c) => c === rawColor) ?? 'Navy';
  const statusLabel: 'In Stock' | 'Limited Run' =
    obj.statusLabel === 'Limited Run' ? 'Limited Run' : 'In Stock';

  return {
    id,
    wooId: Number.isFinite(wooIdNum) && wooIdNum > 0 ? Math.round(wooIdNum) : undefined,
    slug,
    sku: sanitizeText(obj.sku ?? 'FDS-100', 60) || 'FDS-100',
    name,
    category,
    categories,
    categorySlugs,
    colorFamily,
    colorHex: sanitizeText(obj.colorHex ?? '#021B4D', 20) || '#021B4D',
    price,
    compareAtPrice,
    reviewCount: Number.isFinite(Number(obj.reviewCount)) ? Math.max(0, Math.round(Number(obj.reviewCount))) : 0,
    rating:
      Number.isFinite(Number(obj.reviewCount)) && Number(obj.reviewCount) > 0 && Number.isFinite(Number(obj.rating))
        ? Math.min(5, Math.max(1, Number(obj.rating)))
        : 0,
    statusLabel,
    image,
    galleryImages,
    imageAlt: sanitizeText(obj.imageAlt ?? name, 160) || name,
    tagline: sanitizeText(obj.tagline ?? '', 260) || 'Direct workshop craft.',
    description: sanitizeText(obj.description ?? '', 4000) || 'Direct workshop release.',
    formatLabel: sanitizeText(obj.formatLabel ?? 'Studio Edition', 60) || 'Studio Edition',
    tags,
    variants,
    specs,
    highlights,
    careInstructions: sanitizeText(obj.careInstructions ?? '', 600) || 'Wipe clean with a dry cloth.',
    craftStory: sanitizeText(obj.craftStory ?? '', 1200) || 'Direct atelier manufacturing.',
    shippingSummary:
      sanitizeText(obj.shippingSummary ?? '', 240) || 'Dispatched within 24 hours.',
    seoTitle: sanitizeText(obj.seoTitle ?? `${name} – Fifty Dollar Shop`, 160),
    seoDescription: sanitizeText(obj.seoDescription ?? name, 320),
    seoKeywords: Array.isArray(obj.seoKeywords)
      ? obj.seoKeywords.map((k) => sanitizeText(k, 60)).filter(Boolean).slice(0, 12)
      : [name],
    reviews,
  };
}

function sanitizeCategoryRecord(raw: unknown, fallbackId?: string): CategoryDefinition | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = sanitizeText(obj.id ?? fallbackId ?? '', 80);
  const label = sanitizeText(obj.label ?? '', 100);
  if (!id || !label) return null;

  const slug =
    sanitizeText(obj.slug ?? '', 100) ||
    id
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    id;

  const wooIdNum = Number(obj.wooId);

  return {
    id,
    wooId: Number.isFinite(wooIdNum) && wooIdNum > 0 ? Math.round(wooIdNum) : undefined,
    slug,
    label,
    image:
      sanitizeImageOrAssetUrl(obj.image) ||
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
    shortNote: sanitizeText(obj.shortNote ?? 'Curated Studio Release', 120) || 'Curated Studio Release',
    headline: sanitizeText(obj.headline ?? 'Precision-engineered everyday objects.', 240),
    description: sanitizeText(obj.description ?? 'Commissioned direct from specialist foundries.', 600),
    highlightSpec: sanitizeText(obj.highlightSpec ?? 'Direct Workshop Standard', 120),
  };
}

export function getServerCatalogOverrides(): CatalogOverrides {
  return normalizeCatalogOverrides(loadState().catalogOverrides);
}

export function addServerCatalogProduct(rawProduct: unknown): {
  ok: boolean;
  product?: Product;
  overrides?: CatalogOverrides;
  error?: string;
} {
  const product = sanitizeProductRecord(rawProduct);
  if (!product) {
    return { ok: false, error: 'Valid product name and ID are required.' };
  }
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedProducts: [product, ...prev.addedProducts.filter((p) => p.id !== product.id)],
    deletedProductIds: prev.deletedProductIds.filter((id) => id !== product.id),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, product, overrides: next };
}

export function updateServerCatalogProduct(
  productId: string,
  rawProduct: unknown
): {
  ok: boolean;
  product?: Product;
  overrides?: CatalogOverrides;
  error?: string;
} {
  const cleanId = sanitizeText(productId, 80);
  const product = sanitizeProductRecord(rawProduct, cleanId);
  if (!cleanId || !product) {
    return { ok: false, error: 'Valid product ID and name are required.' };
  }
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  const nextUpdated = { ...prev.updatedProducts, [cleanId]: { ...product, id: cleanId } };
  const nextAdded = prev.addedProducts.map((p) =>
    p.id === cleanId ? { ...product, id: cleanId } : p
  );
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedProducts: nextAdded,
    updatedProducts: nextUpdated,
    deletedProductIds: prev.deletedProductIds.filter((id) => id !== cleanId),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, product: nextUpdated[cleanId], overrides: next };
}

export function deleteServerCatalogProduct(productId: string): {
  ok: boolean;
  overrides: CatalogOverrides;
} {
  const cleanId = sanitizeText(productId, 80);
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  if (!cleanId) return { ok: false, overrides: prev };
  const nextUpdated = { ...prev.updatedProducts };
  delete nextUpdated[cleanId];
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedProducts: prev.addedProducts.filter((p) => p.id !== cleanId),
    updatedProducts: nextUpdated,
    deletedProductIds: Array.from(new Set([...prev.deletedProductIds, cleanId])),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, overrides: next };
}

export function addServerCatalogCategory(rawCategory: unknown): {
  ok: boolean;
  category?: CategoryDefinition;
  overrides?: CatalogOverrides;
  error?: string;
} {
  const category = sanitizeCategoryRecord(rawCategory);
  if (!category) {
    return { ok: false, error: 'Valid category name and ID are required.' };
  }
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedCategories: [...prev.addedCategories.filter((c) => c.id !== category.id), category],
    deletedCategoryIds: prev.deletedCategoryIds.filter((id) => id !== category.id),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, category, overrides: next };
}

export function updateServerCatalogCategory(
  originalId: string,
  rawCategory: unknown
): {
  ok: boolean;
  category?: CategoryDefinition;
  overrides?: CatalogOverrides;
  error?: string;
} {
  const cleanId = sanitizeText(originalId, 80);
  const category = sanitizeCategoryRecord(rawCategory, cleanId);
  if (!cleanId || !category) {
    return { ok: false, error: 'Valid category ID and name are required.' };
  }
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  const nextUpdated = { ...prev.updatedCategories, [cleanId]: category };
  const nextAdded = prev.addedCategories.map((c) => (c.id === cleanId ? category : c));
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedCategories: nextAdded,
    updatedCategories: nextUpdated,
    deletedCategoryIds: prev.deletedCategoryIds.filter((id) => id !== cleanId),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, category, overrides: next };
}

export function deleteServerCatalogCategory(
  categoryId: string,
  linkedProductIds: string[] = []
): {
  ok: boolean;
  overrides: CatalogOverrides;
} {
  const cleanId = sanitizeText(categoryId, 80);
  const current = loadState();
  const prev = normalizeCatalogOverrides(current.catalogOverrides);
  if (!cleanId) return { ok: false, overrides: prev };
  const nextUpdatedCats = { ...prev.updatedCategories };
  delete nextUpdatedCats[cleanId];
  const cleanLinked = linkedProductIds.map((id) => sanitizeText(id, 80)).filter(Boolean);
  const linkedSet = new Set(cleanLinked);
  const nextUpdatedProds = { ...prev.updatedProducts };
  for (const pid of cleanLinked) {
    delete nextUpdatedProds[pid];
  }
  const next: CatalogOverrides = {
    ...prev,
    updatedAt: Date.now(),
    addedCategories: prev.addedCategories.filter((c) => c.id !== cleanId),
    updatedCategories: nextUpdatedCats,
    deletedCategoryIds: Array.from(new Set([...prev.deletedCategoryIds, cleanId])),
    addedProducts: prev.addedProducts.filter((p) => !linkedSet.has(p.id)),
    updatedProducts: nextUpdatedProds,
    deletedProductIds: Array.from(new Set([...prev.deletedProductIds, ...cleanLinked])),
  };
  saveState({ ...current, catalogOverrides: next });
  return { ok: true, overrides: next };
}

export function resetServerCatalogOverrides(): CatalogOverrides {
  const current = loadState();
  const empty = createEmptyCatalogOverrides();
  saveState({ ...current, catalogOverrides: empty });
  return empty;
}

