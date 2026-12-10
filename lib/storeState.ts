import fs from 'fs';
import path from 'path';
import { getWritableStudioDataDir, sanitizeText } from './security.ts';

export type StoreCurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'PKR';
export type PaymentMethodOption = 'Stripe' | 'Cash on Delivery' | 'Bank Transfer';
export type OrderStatus = 'Processing' | 'Dispatched' | 'Delivered';
export type PaymentStatus = 'Paid' | 'Cash on Delivery' | 'Awaiting Transfer' | 'Pending Stripe';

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
}

export const DEFAULT_SOCIAL_LINKS: SocialLinksMap = {
  instagram: {
    url: '',
    handle: '@fiftydollarshop',
    followers: '48.2K Followers',
    tagline: 'Daily studio flatlays, wrist checks & unboxing reels.',
  },
  facebook: {
    url: '',
    handle: 'Fifty Dollar Shop',
    followers: '31.5K Members',
    tagline: 'Collector community updates, drop alerts & Q&A.',
  },
  tiktok: {
    url: '',
    handle: '@fiftydollarshop',
    followers: '86.4K Followers',
    tagline: '60-second durability tests, ANC demos & $50 pairings.',
  },
  youtube: {
    url: '',
    handle: 'Fifty Dollar Studio',
    followers: '24.9K Subscribers',
    tagline: 'In-depth hardware teardowns & seasonal lookbooks.',
  },
};

export const DEFAULT_META_SHOP_CONFIG: MetaShopConfig = {
  catalogId: '1751592613818',
  commerceAccountId: '4141932032773226',
  businessId: '1835760214231245',
  pageId: '1396885723515497',
  domain: 'fiftydollarshop.com',
  lastSyncedAt: '',
  lastSyncedCount: 0,
  lastSyncMessage: '',
};

export const DEFAULT_SERVER_STORE_SETTINGS: ServerStoreSettings = {
  storeName: 'Fifty Dollar Shop',
  supportEmail: 'contact@fiftydollarshop.com',
  defaultCurrency: 'USD',
  freeShippingThreshold: 100,
  flatShippingFee: 8,
  acceptedPaymentMethods: ['Stripe', 'Cash on Delivery', 'Bank Transfer'],
  cardProviderLabel: 'Stripe Checkout (Card, Apple Pay & Google Pay)',
  stripePaymentLinkUrl: '',
  codInstructions: 'Pay in cash upon courier arrival at your doorstep.',
  bankTransferDetails: {
    accountName: 'Fifty Dollar Shop LLC',
    bankName: 'Mercury / Studio Reserve Bank',
    accountNumberMasked: '•••• 4821',
    routingOrIban: 'Include Order # in transfer memo',
    instructions: 'Orders ship immediately once wire or ACH confirmation settles.',
  },
  socialLinks: DEFAULT_SOCIAL_LINKS,
  heroProductIds: [],
  metaShop: DEFAULT_META_SHOP_CONFIG,
};

const VALID_CURRENCIES: StoreCurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'PKR'];
const VALID_METHODS: PaymentMethodOption[] = ['Stripe', 'Cash on Delivery', 'Bank Transfer'];
const VALID_STATUSES: OrderStatus[] = ['Processing', 'Dispatched', 'Delivered'];
const SOCIAL_PLATFORMS: SocialPlatformId[] = ['instagram', 'facebook', 'tiktok', 'youtube'];

function getStateFile(): string {
  return path.join(getWritableStudioDataDir(), 'store-state.json');
}

interface PersistedState {
  settings: ServerStoreSettings;
  orders: ServerOrderRecord[];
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
      };
      return memoryState;
    }
  } catch {
    // Fallback to clean state
  }
  memoryState = {
    settings: { ...DEFAULT_SERVER_STORE_SETTINGS },
    orders: [],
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

  let acceptedPaymentMethods = base.acceptedPaymentMethods;
  if (Array.isArray(input.acceptedPaymentMethods)) {
    const mapped = input.acceptedPaymentMethods.map((m) => (m === 'Card' ? 'Stripe' : m));
    const filtered = Array.from(
      new Set(
        mapped.filter((m): m is PaymentMethodOption =>
          VALID_METHODS.includes(m as PaymentMethodOption)
        )
      )
    );
    if (filtered.length > 0) {
      acceptedPaymentMethods = filtered;
    }
  }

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
    bankName:
      typeof rawBank.bankName === 'string' && sanitizeText(rawBank.bankName, 100)
        ? sanitizeText(rawBank.bankName, 100)
        : base.bankTransferDetails.bankName,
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
      socialLinks[platform] = {
        url:
          typeof obj.url === 'string'
            ? sanitizeExternalHttpUrl(obj.url)
            : baseItem.url,
        handle:
          typeof obj.handle === 'string' && sanitizeText(obj.handle, 60)
            ? sanitizeText(obj.handle, 60)
            : baseItem.handle,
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

export function getOrdersForCustomerEmail(email: string): ServerOrderRecord[] {
  const normalized = email.trim().toLowerCase();
  return loadState().orders.filter((o) => o.email.toLowerCase() === normalized);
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
      matched = { ...o, paymentStatus: 'Paid' };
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
