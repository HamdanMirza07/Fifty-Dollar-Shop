import type {
  CategoryDefinition,
  Product,
  ProductOptionGroup,
  ProductVariant,
} from '../data/products.ts';

export const WOO_FLAT_PRICE_USD = 50;

interface ProductSeoOverride {
  seoTitle: string;
  seoDescription: string;
  shortDescription: string;
}

const PRODUCT_SEO_OVERRIDES: Record<string, ProductSeoOverride> = {
  'professional-hot-cold-therapy-massage-gun': {
    seoTitle: 'Massage Gun with Heat and Cold Therapy for Muscle Recovery – $50',
    seoDescription:
      'Heated massage gun with cold therapy for post-workout recovery and desk-day tension. $50 flat with free shipping in the USA.',
    shortDescription:
      'A regular massage gun loosens tight muscles; this one adds heat to relax and cold to refresh, so one tool covers warm-up, recovery and the end of a long desk day. A January-resolution gift that actually gets used — $50 flat.',
  },
  'smart-uv-sterilization-water-bottle-with-temperature-display': {
    seoTitle:
      'UV Self-Cleaning Stainless Steel Water Bottle with Temperature Display – $50',
    seoDescription:
      'UV self-cleaning water bottle for gym and travel, with temperature display. $50 flat with free shipping across the USA.',
    shortDescription:
      "Gym bottles get funky fast. The built-in UV light helps keep this stainless steel bottle fresh between washes, and the lid display shows your drink's temperature before you sip. Built for gym bags, commutes and travel — $50 flat. (Note: UV freshness feature, not a water filter.)",
  },
  'rechargeable-electric-heated-socks-with-3-7v-battery-3-level-temperature-control':
    {
      seoTitle:
        'Rechargeable Heated Socks for Cold Feet – Battery Heated Socks Gift for Dad – $50',
      seoDescription:
        'Battery heated socks with 3 heat levels for cold feet, hunting, skiing and winter walks. A warm gift for dad — $50 flat with free US shipping.',
      shortDescription:
        'Cold feet ruin winter walks, games and early mornings. These rechargeable heated socks warm up with 3 temperature levels, so the heat matches the day. The gift dad actually thanks you for — $50 flat. Check size and battery details before ordering.',
    },
  'womens-black-sequin-long-sleeve-velvet-mini-dress-off-shoulder-party-clubwear':
    {
      seoTitle: "Women's Black Sequin Mini Dress for New Year's Eve Party – $50",
      seoDescription:
        "Black sequin party dress for women — long sleeve velvet mini for New Year's Eve and parties. $50 flat with free US shipping.",
      shortDescription:
        "New Year's Eve photos are forever, so wear the dress that catches the light. Long sleeves, soft velvet feel and all-over sequins — a complete party look for $50 flat. Check the size guide carefully before ordering.",
    },
  'cross-border-hot-selling-2026-diamond-encrusted-evening-clutch-bag-fashionable-dress-evening-wear-banquet-shoulder-crossbody-chain-small-bag':
    {
      seoTitle: 'Rhinestone Evening Clutch Bag with Chain for Party and Wedding – $50',
      seoDescription:
        "Crystal evening clutch with chain for parties, weddings and New Year's Eve. $50 flat with free shipping in the USA.",
      shortDescription:
        'The finishing piece a party outfit waits for. Rhinestones that sparkle in photos, a chain strap so your hands stay free for a drink and a dance — $50 flat with free shipping on every order.',
    },
  'christmas-snowflake-projector-light-with-replaceable-film-patterns': {
    seoTitle: 'Christmas Snowflake Projector Light for Indoor and Outdoor Decor – $50',
    seoDescription:
      'LED snowflake projector for Christmas decor, indoor and outdoor, with replaceable patterns. $50 flat with free US shipping.',
    shortDescription:
      'Falling snow on your wall, no ladder required. This LED projector covers a room or a house front in moving snowflakes, with replaceable film patterns to change the scene — holiday magic for $50 flat.',
  },
  'mini-portable-ems-neck-massager-with-hot-compress-and-rechargeable-battery': {
    seoTitle: 'Portable EMS Neck Massager with Heat for Desk Workers – $50',
    seoDescription:
      'Portable neck massager with hot compress for desk workers and screen-heavy days. $50 flat with free shipping in the USA.',
    shortDescription:
      'Eight hours at a screen leaves its mark on your neck. This portable EMS massager pairs gentle pulses with a warm compress, sized for a desk drawer or carry-on — end-of-day relief for $50 flat.',
  },
  'led-red-blue-light-eye-beauty-massager-device': {
    seoTitle: 'Heated LED Eye Massager – Relaxing Self-Care Gift for Her – $50',
    seoDescription:
      'LED eye massager with red and blue light and gentle heat — a relaxing self-care gift for her. $50 flat with free US shipping.',
    shortDescription:
      'Screens all day, tired eyes by night. Gentle heat plus red and blue LED light turn ten quiet minutes into a proper wind-down ritual — the self-care gift she will actually keep by the bed. $50 flat.',
  },
  'portable-wireless-electric-juicer-cup-400ml-rechargeable-fruit-blender-with-ice-crushing-function':
    {
      seoTitle:
        'Portable USB Rechargeable Blender Cup 400ml for Smoothies and Protein Shakes – $50',
      seoDescription:
        'Cordless personal blender for smoothies and protein shakes, USB rechargeable, 400ml. $50 flat with free shipping in the USA.',
      shortDescription:
        'Morning smoothies without washing a full-size blender. This 400ml cordless cup blends fruit and protein shakes at home, the gym or the office, then recharges by USB — a January habit that sticks, for $50 flat.',
    },
  'womens-smart-heated-vest-battery-power-bank-not-included': {
    seoTitle: "Women's Rechargeable Heated Vest for Winter – Battery Not Included – $50",
    seoDescription:
      'Battery heated vest for women for winter walks and outdoor work. Battery/power bank not included. $50 flat with free US shipping.',
    shortDescription:
      'Layers are bulky; warmth does not have to be. This heated vest adds electric warmth under a coat for winter walks, markets and outdoor work — $50 flat. Please note: battery/power bank is not included; it runs from a standard USB power bank. Check sizing before ordering.',
  },
  '22-momme-100-mulberry-silk-pillowcase-set': {
    seoTitle: '22 Momme Mulberry Silk Pillowcase Set for Hair and Skin – Gift for Her – $50',
    seoDescription:
      '22 momme silk pillowcase gift for her — smoother hair, gentler on skin overnight. $50 flat with free shipping in the USA.',
    shortDescription:
      'Cotton grabs; silk glides. A 22 momme mulberry silk pillowcase means less friction on hair and skin while you sleep — the small luxury gift that feels expensive every single night, for $50 flat. Check size before ordering.',
  },
  'flocked-christmas-tree-village-set-with-led-lights': {
    seoTitle: 'Flocked Lighted Christmas Village Set for Mantel Decor – $50',
    seoDescription:
      'Lighted Christmas village houses set for mantel and table decor, a gift that returns every December. $50 flat with free US shipping.',
    shortDescription:
      'The mantel piece guests gather around. Snow-flocked village houses with warm LED light turn a shelf into a Christmas scene — and it comes back out every December. $50 flat.',
  },
  'wireless-bone-conduction-headphones-ip68-waterproof-bluetooth-5-4-sports-earbuds-with-enc-noise-reduction-hifi-stereo-sound':
    {
      seoTitle: 'Wireless Bone Conduction Open-Ear Headphones for Running and Cycling – $50',
      seoDescription:
        'Open ear headphones for runners and cyclists who want music and traffic awareness. $50 flat with free shipping in the USA.',
      shortDescription:
        'Runners should hear the road. Bone conduction keeps your ears open for traffic, bikes and training partners while your playlist plays — safer miles for $50 flat.',
    },
  'mini-rgb-laser-stage-light-with-strobe-effects': {
    seoTitle: 'Mini RGB Laser Party Light with Strobe Effects for House Parties – $50',
    seoDescription:
      "LED party strobe light with RGB laser effects for house parties and New Year's Eve. $50 flat with free shipping in the USA.",
    shortDescription:
      "A living room becomes the venue. RGB laser patterns and strobe effects fill the room for New Year's Eve, birthdays and house parties — plug in, press play, $50 flat.",
  },
  'handmade-chunky-chenille-knit-blanket-soft-cozy-throw-for-sofa-bed-living-room-decoration':
    {
      seoTitle: 'Handmade Chunky Chenille Knit Throw Blanket for Couch and Bed – $50',
      seoDescription:
        'Chunky knit throw blanket for couch and bed — a cozy gift for her and winter home decor. $50 flat with free US shipping.',
      shortDescription:
        'Thin throws look fine and warm nothing. This handmade chunky chenille knit has real weight and texture — the blanket everyone fights for on the couch, and a cozy gift that looks handmade because it is. $50 flat; check size before ordering.',
    },
};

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

  const productSeoOverride = PRODUCT_SEO_OVERRIDES[slug.toLowerCase()];
  const shortDesc = stripHtmlCleanly(raw.short_description);
  const fullDesc = stripHtmlCleanly(raw.description);
  const description =
    fullDesc ||
    productSeoOverride?.shortDescription ||
    shortDesc ||
    `${name} — Priced at $50.00 flat.`;
  const tagline =
    productSeoOverride?.shortDescription ||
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
    shippingSummary: 'Free USA Shipping · 5–8 Business Days Delivery',
    seoTitle: productSeoOverride?.seoTitle ?? `${name} ($50.00) – Fifty Dollar Shop`,
    seoDescription: productSeoOverride?.seoDescription ?? tagline,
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
      heroTitle: 'Merry Christmas: Decor That Makes the Room',
      seoTitle: 'Christmas Decor & Gifts for $50 | Lighted Villages, Lanterns & Cozy Finds',
      seoDescription:
        'Lighted Christmas village sets, LED lanterns, snowflake projectors and cozy holiday gifts — everything $50 flat with free shipping in the USA.',
      description:
        'The best Christmas decor is the kind guests ask about. A flocked lighted village on the mantel, a snowflake projector washing the wall in falling snow, an LED lantern glowing by the tree — these are the pieces that turn a regular room into the place everyone gathers. Our Merry Christmas collection is built around that feeling, with village sets, garlands, ornaments, candles and cozy throws chosen for how they look in a real home, not just a product photo. Every item is $50 flat with free shipping across the USA, so decorating does not mean doing maths at checkout: pick the village for the mantel and the lantern for the entryway. Buying for someone else? Christmas decor makes a gift that comes back out every December — a $50 piece they will remember you by, year after year. Stock is seasonal, so the pieces you love this year may not return next year.',
      shortNote:
        'Lighted villages, lanterns and cozy decor that make a home feel like the holidays.',
    },
    'curated-gifts': {
      heroTitle: 'Curated Gifts for Her and Him',
      seoTitle: 'Curated Gifts for Her & Him – $50 Flat | Fifty Dollar Shop',
      seoDescription:
        'Hand-picked $50 gifts for her and him — silk pillowcases, massage guns, heated socks and self-care finds. Free shipping across the USA.',
      description:
        'A good gift says you noticed something. She mentioned her hair tangles overnight — a 22 momme mulberry silk pillowcase. He is always rubbing his neck after work — an EMS neck massager with heat. Their feet are always cold — rechargeable heated socks. Our Curated Gifts collection is built on moments like these: practical, a little luxurious, and easy to give without knowing a size or a favourite colour. Every gift is $50 flat with free shipping anywhere in the USA, which makes it right for birthdays, anniversaries, thank-you gifts and white elephant exchanges with a $50 limit. No filler products, no random gadgets: if it is in this collection, it is here because it solves a small everyday problem beautifully, and because receiving it feels like more than $50.',
      shortNote:
        'Hand-picked gifts for her and him: silk pillowcases, massage tools, heated socks and more.',
    },
    'new-arrivals': {
      heroTitle: 'New Arrivals: Unique Gifts, Always $50',
      seoTitle: 'Unique Cool Gifts for $50 | New Arrivals – Fifty Dollar Shop',
      seoDescription:
        'Our newest unique gifts, always $50 flat — wellness tech, party pieces and cozy home finds, shipped free across the USA.',
      description:
        'This is where our newest finds land first. We add products every week — wellness tech like bone conduction headphones for runners who still want to hear traffic, party pieces for the next celebration on the calendar, and cozy home upgrades you did not know you needed until you saw them. What never changes is the price: every new arrival is $50 flat with free shipping across the USA on every order, the same honest price as everything else in the shop. That makes New Arrivals the easiest place to find a unique gift for the person who already has everything, or a small upgrade for yourself that does not need a special occasion. Check back often — seasonal pieces sell through, and once a favourite is gone, it may not come back.',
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
