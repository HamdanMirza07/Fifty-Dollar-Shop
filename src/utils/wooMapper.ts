import type {
  CategoryDefinition,
  Product,
  ProductOptionGroup,
  ProductVariant,
} from '../data/products.ts';

export const WOO_FLAT_PRICE_USD = 50;

export interface WcCategoryRaw {
  id: number;
  name: string;
  slug: string;
  parent?: number;
  description?: string;
  count?: number;
  image?: {
    id?: number;
    src?: string;
    alt?: string;
  } | null;
}

export interface WcProductImageRaw {
  id: number;
  src: string;
  name?: string;
  alt?: string;
}

export interface WcProductAttributeRaw {
  id: number;
  name: string;
  has_variations?: boolean;
  variation?: boolean;
  options?: string[];
  terms?: Array<{ id: number; name: string; slug: string }>;
}

export interface WcProductVariationRaw {
  id: number;
  attributes?: Array<{ name?: string; value?: string }>;
}

export interface WcProductCategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface WcProductRaw {
  id: number;
  name: string;
  slug: string;
  sku?: string;
  status?: string;
  type?: string;
  description?: string;
  short_description?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  prices?: {
    price?: string;
    regular_price?: string;
    sale_price?: string;
    currency_minor_unit?: number;
  };
  stock_status?: string;
  is_in_stock?: boolean;
  low_stock_remaining?: number | null;
  average_rating?: string;
  rating_count?: number;
  review_count?: number;
  categories?: WcProductCategoryRef[];
  tags?: Array<{ id: number; name: string; slug: string }>;
  images?: WcProductImageRaw[];
  attributes?: WcProductAttributeRaw[];
  variations?: Array<WcProductVariationRaw | number>;
}

export function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&rsquo;': '\u2019',
    '&lsquo;': '\u2018',
    '&rdquo;': '\u201d',
    '&ldquo;': '\u201c',
    '&ndash;': '\u2013',
    '&mdash;': '\u2014',
    '&hellip;': '\u2026',
    '&trade;': '\u2122',
    '&reg;': '\u00ae',
    '&copy;': '\u00a9',
    '&deg;': '\u00b0',
  };

  return input
    .replace(
      /&(amp|lt|gt|quot|#039|apos|nbsp|rsquo|lsquo|rdquo|ldquo|ndash|mdash|hellip|trade|reg|copy|deg);/gi,
      (m) => named[m.toLowerCase()] ?? m
    )
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

export function cleanSupplierDescription(text: string): string {
  if (!text) return '';
  let cleaned = text
    // Remove bracketed or inline Chinese supplier specification blocks (e.g., 【产品名称】：... , 品名：...)
    .replace(/【[^】]*[\u4e00-\u9fff\u3400-\u4dbf][^】]*】\s*[:：]?[^【\n]*?(?=(\s*【|$))/g, ' ')
    .replace(/\b品名\s*[:：][^\n]*/g, ' ')
    .replace(/[^\s.;,]*[\u4e00-\u9fff\u3400-\u4dbf]+[^\n]*/g, ' ')
    // Strip leading supplier "Overview" label
    .replace(/^overview\b[\s:—–-]*/i, '')
    // Clean any leftover supplier marketplace keywords inside body copy
    .replace(/\b(cross-border\s*hot-selling(\s*202\d)?|amazon\s*hot[- ]?selling)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned;
}

export function stripHtmlCleanly(rawHtml: string | undefined): string {
  if (!rawHtml) return '';
  const withoutScripts = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const withBreaks = withoutScripts
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return cleanSupplierDescription(decodeHtmlEntities(withBreaks).replace(/\s+/g, ' ').trim());
}

export function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeSafeClientUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeImageUrl(trimmed);
}

function getColorHexForName(name: string): string {
  const lower = name.toLowerCase();
  if (/pink|rose|blush|magenta|lotus/i.test(lower)) return '#EC4899';
  if (/brick|burgundy|wine|maroon/i.test(lower)) return '#991B1B';
  if (/red|crimson|ruby|cherry|snowflake/i.test(lower)) return '#EF4444';
  if (/orange|coral|peach/i.test(lower)) return '#F97316';
  if (/yellow|lemon|gold|brass|amber|warm/i.test(lower)) return '#D97706';
  if (/white|ivory|snow|cream|silver|beige/i.test(lower)) return '#E2E8F0';
  if (/smoke|navy|temmoku/i.test(lower)) return '#1E3A8A';
  if (/blue|azure|sky|indigo|cyan/i.test(lower)) return '#3B82F6';
  if (/green|emerald|mint|olive|tree/i.test(lower)) return '#10B981';
  if (/black|charcoal|onyx|dark/i.test(lower)) return '#0F172A';
  if (/gray|grey|slate/i.test(lower)) return '#64748B';
  if (/brown|coffee|khaki|tan|camel/i.test(lower)) return '#92400E';
  if (/purple|violet|plum|lavender/i.test(lower)) return '#8B5CF6';
  return '#0047B3';
}

function slugifyToken(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractAttrOptions(attr: WcProductAttributeRaw): string[] {
  const rawList =
    Array.isArray(attr.options) && attr.options.length > 0
      ? attr.options.map((o) => decodeHtmlEntities(String(o)))
      : Array.isArray(attr.terms)
        ? attr.terms.map((t) => decodeHtmlEntities(String(t?.name ?? '')))
        : [];
  return Array.from(new Set(rawList.map((v) => v.trim()).filter(Boolean)));
}

function cleanProductTitle(rawTitle: string, wooId?: number): string {
  const byWooId: Record<number, string> = {
    1911: 'Wireless Bone Conduction Headphones (IP68 Waterproof)',
    1868: 'Women’s Rechargeable Heated Vest (Battery Not Included)',
    1858: 'Handheld Filtered Shower Head with Pressure Booster',
    1828: 'LED Neck Light Therapy Device',
    1760: 'Rechargeable Electric Heated Socks (3-Level Temp)',
    1749: 'Portable Wireless Electric Juicer Cup (400ml)',
    1736: 'Mini Portable EMS Heated Neck Massager',
    1683: 'Diamond-Encrusted Evening Clutch & Crossbody Bag',
    1674: 'Women’s Black Sequin Velvet Mini Dress',
    1657: 'Men’s Leather Wallet, Belt & Sunglasses Gift Set',
    1613: 'Men’s Electric Hair Clipper',
    1562: 'Plush Faux Rabbit Fur Warm Throw Blanket',
    1479: 'Flower Tea Gift Box – Artisan Herbal Tea Set',
    1456: '10-Piece Pour-Over Coffee Set with Manual Grinder',
    1302: 'Soft Bubble Fleece Faux Fur Throw Blanket',
    1085: 'Handmade Chunky Chenille Knit Throw Blanket',
    984: 'Personalized Nativity Advent Calendar Blind Box',
    950: 'Wooden Folding House Advent Calendar with LED Lights',
    858: 'Christmas Santa Coat & Festive Suit Set',
    734: 'Red Knitted Alphabet Christmas Stocking',
    677: 'Family Matching Christmas Pajamas Set',
    633: '9 ft Lighted Norfolk Pine Christmas Garland',
    576: 'Flameless LED Candle Lights with Remote Control',
    517: 'Christmas Village Snowscape Town Figurines',
  };

  if (typeof wooId === 'number' && byWooId[wooId]) {
    return byWooId[wooId];
  }

  let title = decodeHtmlEntities(rawTitle)
    .replace(/^(amazon|cross-border\s*hot-selling(\s*202\d)?|hot-selling(\s*202\d)?)\s+/i, '')
    .replace(/,\s*Fashionable\s+Dress.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title) return rawTitle;

  // Fix all-lowercase or lowercase-started titles
  if (/^[a-z]/.test(title) || title === title.toLowerCase()) {
    title = title.replace(/\b([a-z])([a-z']*)/g, (_m, first: string, rest: string) =>
      `${first.toUpperCase()}${rest}`
    );
  }

  return title;
}

function isInternalCodeOption(val: string): boolean {
  return /^(0674|[A-Z]{2,}\d{3,})$/i.test(val.trim());
}

function cleanVariantOptionValue(rawVal: string): string {
  let val = decodeHtmlEntities(rawVal).replace(/\s+/g, ' ').trim();
  if (!val) return '';

  // Specific dirty supplier strings
  val = val
    .replace(/^usb cable$/i, 'USB Cable')
    .replace(/^1m usb cable$/i, '1m USB Cable')
    .replace(/^neck led with packaging$/i, 'With Gift Box')
    .replace(/^neck led without packaging$/i, 'Standard Pack')
    .replace(/^9\s*zone heating\s+blue$/i, 'Blue (9-Zone Heated)')
    .replace(/^zone\s*9\s*heating\s+black$/i, 'Black (9-Zone Heated)')
    .replace(/^(orange|pink)\s+single\s+socks$/i, (_m, c: string) => `${c[0].toUpperCase()}${c.slice(1).toLowerCase()} (Socks Only)`)
    .replace(
      /^(orange|pink)\s*(\d{3,4})\s*mah\s*battery$/i,
      (_m, c: string, cap: string) =>
        `${c[0].toUpperCase()}${c.slice(1).toLowerCase()} (${cap}mAh Battery)`
    )
    .replace(
      /^(orange|pink)\s*app\s*(\d{3,4})\s*mah\s*battery$/i,
      (_m, c: string, cap: string) =>
        `${c[0].toUpperCase()}${c.slice(1).toLowerCase()} (${cap}mAh App Battery)`
    )
    .replace(/\bMother['’]?s\s+Day\b/gi, "Mother's Day")
    .replace(/\bNurses\s+Day\b/gi, "Nurse's Day")
    .replace(/^white heat$/i, 'White (Heated)')
    .replace(/^pink heat$/i, 'Pink (Heated)')
    .replace(/^pink heat voice$/i, 'Pink (Heated + Voice)')
    .replace(/^720\s+(high-spec|premium)\s+([a-z]+)$/i, (_m, _t: string, c: string) => `${c[0].toUpperCase()}${c.slice(1).toLowerCase()}`)
    .replace(/^lcd touch model$/i, 'LCD Touch Model')
    .replace(/^5pcs default$/i, '5-Piece Gift Set')
    .replace(/^advent calendar christmas blind box$/i, '24-Day Surprise Box')
    .replace(/^lotus root color$/i, 'Dusty Rose')
    .replace(/^two trees$/i, '2-Piece Tree Set')
    .replace(/^9ft light$/i, '9 ft (Pre-Lit)')
    .replace(/^lmkswjy0*(\d+)$/i, (_m, num: string) => `Style ${num.padStart(2, '0')}`)
    .replace(/^new arrival\s*(\d+)$/i, (_m, num: string) => `Festive Edition ${num}`)
    .replace(/^E1-37cat claw$/i, 'Cat Claw')
    .replace(/^E1-38snowflake$/i, 'Snowflake')
    .replace(/^E1-\d+([A-Z])$/i, (_m, letter: string) => `Letter ${letter.toUpperCase()}`)
    .replace(/^christmas town[-\s]*(\d+)$/i, (_m, n: string) => `Christmas Town ${n}`)
    .replace(/^ten-piece set-hand punch basic gift box$/i, '10-Piece Basic Set')
    .replace(/^ten-piece set-hand tasting gift box$/i, '10-Piece Tasting Set')
    .replace(/^ten-piece set-hand gift box$/i, '10-Piece Gift Box')
    .replace(/^ten-piece set-hand punch player gift box$/i, '10-Piece Enthusiast Set')
    .replace(/^ten-piece set-hand brewing master gift box$/i, '10-Piece Master Set')
    .replace(/^English Manual$/i, 'Standard Edition')
    .replace(/^(Mom|Dad)\s+(xs|s|m|l|xl|2xl|3xl|xxl)$/i, (_m, p: string, sz: string) => `${p[0].toUpperCase()}${p.slice(1).toLowerCase()} ${sz.toUpperCase()}`)
    .replace(/^Children\s+(\d+)$/i, (_m, age: string) => `Kids ${age}`)
    .replace(/^Baby\s+(\d+)$/i, (_m, mo: string) => `Baby ${mo}M`)
    .replace(/([a-z])(Square|Rectangular)\b/g, '$1 $2')
    .replace(/\bCreamSquare\b/g, 'Cream · Square')
    .replace(/\bBloRectangular\b/g, 'Block · Rectangular');

  if (/^[a-z]/.test(val)) {
    val = val.charAt(0).toUpperCase() + val.slice(1);
  }
  return val;
}

function cleanAttributeGroupInfo(
  rawLabel: string,
  cleanedOptions: string[]
): { label: string; isColor: boolean; skipDisplay?: boolean } {
  const trimmed = decodeHtmlEntities(rawLabel).replace(/\s+/g, ' ').trim();
  if (cleanedOptions.length === 1 && isInternalCodeOption(cleanedOptions[0])) {
    return { label: trimmed, isColor: false, skipDisplay: true };
  }

  const lower = trimmed.toLowerCase();
  const joined = cleanedOptions.join(' ').toLowerCase();

  // Fix "Length" used for plug adapters
  if (lower === 'length' && /plug|usb/i.test(joined)) {
    return { label: 'Plug Type', isColor: false };
  }

  // Fix generic dimensions / height groups
  if (lower === 'suitable for height') return { label: 'Size', isColor: false };
  if (lower === 'dimensions and specifications') return { label: 'Size', isColor: false };
  if (lower === 'flower pattern') return { label: 'Pattern', isColor: false };
  if (lower === 'style') return { label: 'Style', isColor: false };
  if (/^(packaging|product)\s+specifications$/i.test(lower)) {
    return { label: 'Edition', isColor: false };
  }

  // Fix mislabeled "Color" / "Color classification" holding non-color values (e.g., "Color: Usb cable")
  if (/colou?r/i.test(lower)) {
    if (/usb cable|plug/i.test(joined) && cleanedOptions.every((o) => /usb|cable|plug/i.test(o))) {
      return { label: 'Power / Cable', isColor: false };
    }
    if (/english manual|standard edition/i.test(joined)) {
      return { label: 'Edition', isColor: false };
    }
    if (
      /eye device|gift box|gift set|2-piece tree set|10-piece|two trees|surprise box|christmas town|cat claw|letter a|style 01/i.test(
        joined
      )
    ) {
      return { label: /style 01/i.test(joined) ? 'Style' : 'Edition', isColor: false };
    }
    if (/lcd touch model/i.test(joined)) {
      return { label: 'Edition', isColor: false };
    }
    if (/snow globe|projector|ripple/i.test(joined)) {
      return { label: 'Projection Style', isColor: false };
    }
    return { label: 'Color', isColor: true };
  }

  if (/^specifications?$/i.test(lower)) {
    if (/plug|usb/i.test(joined)) return { label: 'Plug Type', isColor: false };
    if (/candle|9 ft/i.test(joined)) return { label: 'Set / Size', isColor: false };
    return { label: 'Edition', isColor: false };
  }

  return { label: trimmed, isColor: false };
}

export function mapWooProduct(raw: WcProductRaw): Product {
  const name = cleanProductTitle(raw.name ?? '', raw.id) || `Product #${raw.id}`;
  const slug = (raw.slug ?? '').trim() || `product-${raw.id}`;
  const sku = (raw.sku ?? '').trim() || `WC-${raw.id}`;

  const rawCategories = Array.isArray(raw.categories) ? raw.categories : [];
  const categoryNames = rawCategories
    .map((c) => decodeHtmlEntities((c.name ?? '').trim()))
    .filter(Boolean);
  const categorySlugs = rawCategories
    .map((c) => (c.slug ?? '').trim().toLowerCase())
    .filter(Boolean);

  const primaryCategory = categoryNames[0] ?? 'Uncategorized';
  const normalizedCategories =
    categoryNames.length > 0 ? categoryNames : [primaryCategory];
  const normalizedSlugs =
    categorySlugs.length > 0 ? categorySlugs : ['uncategorized'];

  const galleryImages = (Array.isArray(raw.images) ? raw.images : [])
    .map((img) => sanitizeImageUrl(img?.src))
    .filter(Boolean);
  const primaryImage = galleryImages[0] ?? '';
  const imageAlt =
    decodeHtmlEntities((raw.images?.[0]?.alt ?? '').trim()) || name;

  const shortDesc = stripHtmlCleanly(raw.short_description);
  const fullDesc = stripHtmlCleanly(raw.description);
  const description =
    fullDesc || shortDesc || `${name} — Priced at $50.00 flat.`;
  const tagline =
    shortDesc ||
    (description.length > 130 ? `${description.slice(0, 127).trim()}...` : description);

  let parsedRegular = Number(raw.regular_price);
  if ((!Number.isFinite(parsedRegular) || parsedRegular <= 0) && raw.prices?.regular_price) {
    const minorUnit = Number(raw.prices.currency_minor_unit ?? 2);
    const divisor = Math.pow(10, Number.isFinite(minorUnit) ? minorUnit : 2);
    parsedRegular = Number(raw.prices.regular_price) / divisor;
  }
  const compareAtPrice =
    Number.isFinite(parsedRegular) && parsedRegular > WOO_FLAT_PRICE_USD
      ? parsedRegular
      : WOO_FLAT_PRICE_USD;

  const rawReviews = raw.rating_count ?? raw.review_count ?? 0;
  const reviewCount = Number.isFinite(rawReviews) && rawReviews > 0 ? rawReviews : 0;
  const avgRating = Number(raw.average_rating);
  const rating =
    reviewCount > 0 && Number.isFinite(avgRating) && avgRating > 0 ? avgRating : 0;

  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map((t) => decodeHtmlEntities((t.name ?? '').trim()))
    .filter(Boolean);

  const isOutOfStock =
    raw.stock_status === 'outofstock' || raw.is_in_stock === false;
  const isLowStock =
    raw.stock_status === 'low_stock' ||
    (typeof raw.low_stock_remaining === 'number' && raw.low_stock_remaining > 0);

  const specs: Array<{ label: string; value: string }> = [
    { label: 'Flat Price', value: '$50.00 Flat' },
    { label: 'Category', value: normalizedCategories.join(', ') },
    { label: 'SKU', value: sku },
    {
      label: 'Availability',
      value: isOutOfStock ? 'Out of Stock' : 'In Stock',
    },
  ];

  // Map raw attribute label/value -> cleaned label/value consistently across optionGroups & variants
  const attrKeyRename = new Map<string, { label: string; isColor: boolean; skipDisplay?: boolean }>();
  const attrValRename = new Map<string, Map<string, string>>();
  const allAttrGroups: ProductOptionGroup[] = [];

  if (Array.isArray(raw.attributes)) {
    for (const attr of raw.attributes) {
      const rawLabel = decodeHtmlEntities((attr.name ?? '').trim());
      const rawOpts = extractAttrOptions(attr);
      if (!rawLabel || rawOpts.length === 0) continue;

      const cleanedOpts = rawOpts.map(cleanVariantOptionValue).filter(Boolean);
      const uniqueCleanedOpts = Array.from(new Set(cleanedOpts));
      const groupInfo = cleanAttributeGroupInfo(rawLabel, uniqueCleanedOpts);

      const valMap = new Map<string, string>();
      rawOpts.forEach((orig, idx) => {
        valMap.set(orig.toLowerCase(), cleanedOpts[idx] ?? orig);
      });

      attrKeyRename.set(rawLabel.toLowerCase(), groupInfo);
      attrValRename.set(rawLabel.toLowerCase(), valMap);

      if (groupInfo.skipDisplay) continue;

      specs.push({ label: groupInfo.label, value: uniqueCleanedOpts.join(', ') });
      allAttrGroups.push({
        name: groupInfo.label,
        options: uniqueCleanedOpts,
        isColor: groupInfo.isColor,
      });
    }
  }

  // Retain multi-option groups plus single-option Size/Color/Plug/Edition groups
  const multiOptionGroups = allAttrGroups.filter((g) => g.options.length > 1);
  const optionGroups: ProductOptionGroup[] =
    multiOptionGroups.length > 0
      ? allAttrGroups.filter(
          (g) => g.options.length > 1 || /^(size|colou?r|plug type)$/i.test(g.name)
        )
      : allAttrGroups.filter(
          (g) => /^(size|colou?r|edition|power \/ cable|plug type|set)$/i.test(g.name)
        );

  const variants: ProductVariant[] = [];
  const objectVariations = Array.isArray(raw.variations)
    ? raw.variations.filter(
        (v): v is WcProductVariationRaw =>
          Boolean(v && typeof v === 'object' && typeof v.id === 'number' && v.id > 0)
      )
    : [];

  if (objectVariations.length > 0) {
    for (const v of objectVariations) {
      const attrMap: Record<string, string> = {};
      const labelParts: string[] = [];
      let colorValue = '';

      if (Array.isArray(v.attributes)) {
        for (const a of v.attributes) {
          const rawAttrName = decodeHtmlEntities((a.name ?? '').trim());
          const rawAttrVal = decodeHtmlEntities((a.value ?? '').trim());
          if (!rawAttrName || !rawAttrVal) continue;

          const groupMeta =
            attrKeyRename.get(rawAttrName.toLowerCase()) ??
            cleanAttributeGroupInfo(rawAttrName, [cleanVariantOptionValue(rawAttrVal)]);

          if (groupMeta.skipDisplay || isInternalCodeOption(rawAttrVal)) {
            continue;
          }

          const mappedVal =
            attrValRename.get(rawAttrName.toLowerCase())?.get(rawAttrVal.toLowerCase()) ??
            cleanVariantOptionValue(rawAttrVal);

          if (!mappedVal || mappedVal === 'Standard Edition') continue;

          attrMap[groupMeta.label] = mappedVal;
          if (
            optionGroups.some((g) => g.name.toLowerCase() === groupMeta.label.toLowerCase()) ||
            v.attributes.length <= 2
          ) {
            labelParts.push(mappedVal);
          }
          if (groupMeta.isColor) {
            colorValue = mappedVal;
          }
        }
      }

      const displayName =
        labelParts.length > 0 ? labelParts.join(' · ') : `Edition #${v.id}`;
      const swatchHex = colorValue
        ? getColorHexForName(colorValue)
        : getColorHexForName(displayName);

      variants.push({
        id: `var-${v.id}`,
        name: displayName,
        swatchHex,
        editionNote: Object.entries(attrMap)
          .map(([k, val]) => `${k}: ${val}`)
          .join(' · '),
        wooVariationId: v.id,
        attributes: attrMap,
      });
    }
  } else if (optionGroups.length > 0) {
    let combos: Array<Record<string, string>> = [{}];
    for (const group of optionGroups) {
      const next: Array<Record<string, string>> = [];
      for (const baseCombo of combos) {
        for (const opt of group.options) {
          if (next.length >= 120) break;
          next.push({ ...baseCombo, [group.name]: opt });
        }
        if (next.length >= 120) break;
      }
      combos = next;
    }

    for (const combo of combos) {
      const entries = Object.entries(combo);
      const idToken = entries
        .map(([k, v]) => `${slugifyToken(k)}-${slugifyToken(v)}`)
        .join('__');
      const displayName = entries.map(([, v]) => v).join(' · ');
      const colorEntry = entries.find(([k]) => /colou?r/i.test(k));
      const swatchHex = getColorHexForName(colorEntry?.[1] ?? displayName);

      if (idToken && !variants.some((v) => v.id === idToken)) {
        variants.push({
          id: idToken,
          name: displayName,
          swatchHex,
          editionNote: entries.map(([k, v]) => `${k}: ${v}`).join(' · '),
          attributes: combo,
        });
      }
    }
  }

  if (variants.length === 0) {
    variants.push({
      id: 'standard',
      name: 'Standard',
      swatchHex: '#0047B3',
      editionNote: primaryCategory,
    });
  }

  return {
    id: `wc-${raw.id}`,
    wooId: raw.id,
    slug,
    sku,
    name,
    tagline,
    category: primaryCategory,
    categories: normalizedCategories,
    categorySlugs: normalizedSlugs,
    colorFamily: 'Navy',
    colorHex: '#0047B3',
    formatLabel: normalizedCategories[0] ?? 'Standard',
    tags,
    price: WOO_FLAT_PRICE_USD,
    compareAtPrice,
    statusLabel: isLowStock ? 'Limited Run' : 'In Stock',
    rating,
    reviewCount,
    image: primaryImage,
    galleryImages,
    imageAlt,
    description,
    craftStory:
      'Every product at Fifty Dollar Shop is priced strictly at $50.00 flat with completely free US shipping on every order.',
    highlights: [
      'Flat price: $50.00',
      `Category: ${normalizedCategories.join(', ')}`,
      `SKU: ${sku}`,
    ],
    optionGroups: optionGroups.length > 0 ? optionGroups : undefined,
    variants,
    specs,
    careInstructions:
      'Inspect product care instructions included in your package or contact support@fiftydollarshop.com.',
    shippingSummary: 'Free US Shipping on Every Order · $50.00 Flat',
    seoTitle: `${name} ($50.00) – Fifty Dollar Shop`,
    seoDescription: tagline,
    seoKeywords: [name, ...normalizedCategories, '$50 flat', 'Fifty Dollar Shop'],
    reviews: [],
  };
}

export function mapWooCategories(
  rawCategories: WcCategoryRaw[],
  mappedProducts: Product[]
): CategoryDefinition[] {
  const orderedPriority = ['merry christmas', 'new year 2027', 'curated gifts', 'new arrivals'];

  const filtered = rawCategories.filter((cat) => {
    const cleanName = decodeHtmlEntities((cat.name ?? '').trim());
    if (!cleanName) return false;
    const isUncategorized =
      cat.slug?.toLowerCase() === 'uncategorized' ||
      cleanName.toLowerCase() === 'uncategorized';
    if (isUncategorized) return false;
    const matchingCount = mappedProducts.filter(
      (p) =>
        p.categories?.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs?.includes((cat.slug ?? '').toLowerCase())
    ).length;
    return (cat.count ?? 0) > 0 || matchingCount > 0;
  });

  // Sort first so category image deduplication is deterministic across renders
  const sortedRaw = [...filtered].sort((a, b) => {
    const nameA = decodeHtmlEntities((a.name ?? '').trim()).toLowerCase();
    const nameB = decodeHtmlEntities((b.name ?? '').trim()).toLowerCase();
    const idxA = orderedPriority.indexOf(nameA);
    const idxB = orderedPriority.indexOf(nameB);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return (b.count ?? 0) - (a.count ?? 0);
  });

  const usedCategoryImages = new Set<string>();

  const CATEGORY_EDITORIAL_OVERRIDES: Record<
    string,
    {
      heroTitle?: string;
      seoTitle?: string;
      seoDescription?: string;
      description?: string;
      shortNote?: string;
    }
  > = {
    'new-year-2027': {
      heroTitle: 'New Year 2027: Party Ready, Resolution Ready',
      seoTitle: "New Year's Eve Party Outfit & Decor for $50 | New Year 2027 Gifts",
      seoDescription:
        'Sequin mini dresses, rhinestone clutches, party lights and January wellness gifts — everything $50 flat with free shipping in the USA.',
      description:
        'New Year\'s Eve is one night, but the photos last all year. Our New Year 2027 collection starts with the pieces that finish a party look — a black sequin mini dress that catches every light in the room, a rhinestone clutch with a chain so your hands stay free, and RGB party lights that turn a living room into the venue. Then January arrives, and the same collection turns practical: a hot and cold therapy massage gun for post-workout recovery, a UV self-cleaning water bottle for the gym bag, a portable blender for morning smoothies, and heated socks for cold feet on winter walks. Party or resolution, every item is $50 flat — no inflated "holiday pricing", no guessing what checkout will say, and shipping is completely free across the USA on every order.',
      shortNote:
        "Sequin dresses, rhinestone clutches and party lights for New Year's Eve, plus January wellness gifts to start the year right.",
    },
    'merry-christmas': {
      shortNote:
        'Lighted villages, lanterns and cozy decor that make a home feel like the holidays.',
    },
    'curated-gifts': {
      shortNote:
        'Hand-picked gifts for her and him: silk pillowcases, massage tools, heated socks and more.',
    },
    'new-arrivals': {
      shortNote: 'Our newest finds, added every week, always $50 flat.',
    },
  };

  return sortedRaw.map((cat) => {
    const cleanName = decodeHtmlEntities((cat.name ?? '').trim());
    const cleanSlug =
      (cat.slug ?? '').trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const override = CATEGORY_EDITORIAL_OVERRIDES[cleanSlug.toLowerCase()];
    const matchingProducts = mappedProducts.filter(
      (p) =>
        p.categories?.some((c) => c.toLowerCase() === cleanName.toLowerCase()) ||
        p.categorySlugs?.includes(cleanSlug.toLowerCase())
    );
    const liveCount = matchingProducts.length;

    const explicitImg = sanitizeImageUrl(cat.image?.src);
    let image = '';
    if (explicitImg && !usedCategoryImages.has(explicitImg)) {
      image = explicitImg;
    } else {
      const uniqueProduct = matchingProducts.find(
        (p) => p.image && !usedCategoryImages.has(p.image)
      );
      image = uniqueProduct?.image || explicitImg || matchingProducts[0]?.image || '';
    }
    if (image) {
      usedCategoryImages.add(image);
    }

    const desc =
      override?.description ||
      stripHtmlCleanly(cat.description) ||
      `Explore all ${cleanName} favorites priced strictly at $50.00 flat.`;

    return {
      id: cleanName,
      wooId: cat.id,
      slug: cleanSlug,
      label: cleanName,
      heroTitle: override?.heroTitle,
      seoTitle: override?.seoTitle,
      seoDescription: override?.seoDescription,
      image,
      shortNote:
        override?.shortNote ||
        `${liveCount} ${liveCount === 1 ? 'Product' : 'Products'} · $50 Flat`,
      headline: override?.heroTitle ?? `${cleanName} — curated finds at $50 flat.`,
      description: desc,
      highlightSpec: `$50.00 Flat · ${liveCount} Available`,
      wooCount: liveCount,
    };
  });
}

export function mapWooRawPayload(
  rawCategories: WcCategoryRaw[],
  rawProducts: WcProductRaw[]
): { products: Product[]; categories: CategoryDefinition[] } {
  const publishedProducts = rawProducts.filter(
    (p) => !p.status || p.status === 'publish'
  );
  const products = publishedProducts.map(mapWooProduct);
  const categories = mapWooCategories(rawCategories, products);
  return { products, categories };
}
