export type ProductCategory = string;

export type ProductColorFamily =
  | 'Navy'
  | 'Charcoal'
  | 'Amber'
  | 'Alabaster'
  | 'Brass';

export interface CategoryDefinition {
  id: string;
  slug: string;
  label: string;
  image: string;
  shortNote: string;
  headline: string;
  description: string;
  highlightSpec: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  swatchHex: string;
  editionNote: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  author: string;
  role: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verifiedVariant: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  colorFamily: ProductColorFamily;
  colorHex: string;
  formatLabel: string;
  tags: string[];
  price: number;
  compareAtPrice: number;
  statusLabel: 'In Stock' | 'Limited Run';
  rating: number;
  reviewCount: number;
  image: string;
  imageAlt: string;
  description: string;
  craftStory: string;
  highlights: string[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  careInstructions: string;
  shippingSummary: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  reviews: ProductReview[];
}

export const COLOR_FILTERS: Array<{ name: ProductColorFamily; hex: string }> = [
  { name: 'Navy', hex: '#0B3B99' },
  { name: 'Charcoal', hex: '#1E293B' },
  { name: 'Amber', hex: '#92400E' },
  { name: 'Alabaster', hex: '#E7E5E4' },
  { name: 'Brass', hex: '#D97706' },
];

export const CATEGORY_CATALOG: CategoryDefinition[] = [
  {
    id: 'Timepieces',
    slug: 'timepieces',
    label: 'Timepieces',
    image: '/src/assets/images/product_chrono_watch_1796252227508.jpg',
    shortNote: '316L Steel Watches',
    headline: 'Precision quartz & marine-grade steel for the wrist.',
    description:
      'Brushed 316L stainless steel cases, sapphire-coated crystal lenses, and Japanese precision movements engineered to sit comfortably on the wrist every day at $50 flat.',
    highlightSpec: '316L Steel · 5 ATM · Miyota Quartz',
  },
  {
    id: 'Audio',
    slug: 'audio',
    label: 'Audio',
    image: '/src/assets/images/product_studio_headphones_1796252226696.jpg',
    shortNote: 'Wireless ANC Studio',
    headline: 'Neutral acoustic clarity framed in anodized aluminum.',
    description:
      'Hybrid -38dB active noise cancellation, 40mm beryllium-coated dynamic drivers, and 45-hour wireless endurance tuned for travel and focused studio listening.',
    highlightSpec: '40mm Drivers · -38dB ANC · 45h Battery',
  },
  {
    id: 'Fragrance',
    slug: 'fragrance',
    label: 'Fragrance',
    image: '/src/assets/images/product_amber_fragrance_1796252227791.jpg',
    shortNote: '22% Eau de Parfum',
    headline: 'Small-batch botanical extracts bottled in heavy smoked glass.',
    description:
      'High-concentration 22% Eau de Parfum compounded with smoked labdanum, black cardamom, and Atlas cedar, sealed under a solid turned-brass magnetic cap.',
    highlightSpec: '22% Extrait · 100ml · Brass Cap',
  },
  {
    id: 'Home & Coffee',
    slug: 'home-and-coffee',
    label: 'Home & Coffee',
    image: '/src/assets/images/product_ceramic_carafe_1796252228036.jpg',
    shortNote: 'Vitrified Stoneware',
    headline: 'Thermal-stable ceramic vessels and oiled walnut details.',
    description:
      'High-fired at 1,280°C for steady brew extraction from bloom to pour, paired with removable American black walnut handles built for morning rituals.',
    highlightSpec: '1,280°C Stoneware · 600ml · Walnut',
  },
  {
    id: 'Leather Goods',
    slug: 'leather-goods',
    label: 'Leather Goods',
    image: '/src/assets/images/product_leather_sling_1796252228873.jpg',
    shortNote: 'Full-Grain Carry',
    headline: 'Drum-dyed full-grain hides with solid sand-cast brass.',
    description:
      'Top-layer 1.6mm pebble cowhide stitched cleanly around structured travel compartments and finished with YKK Excella hardware that ages with character.',
    highlightSpec: 'Full-Grain Hide · Cast Brass · YKK',
  },
  {
    id: 'Lighting',
    slug: 'lighting',
    label: 'Lighting',
    image: '/src/assets/images/product_architectural_lamp_1796252228727.jpg',
    shortNote: 'Cordless Brass Lamps',
    headline: 'Warm cordless illumination sculpted in spun metal and brass.',
    description:
      'Glare-free 2700K CRI 95+ LED lighting with 3-stage capacitive brass touch dimming and up to 72 hours of USB-C wireless runtime for desks and dining tables.',
    highlightSpec: '2700K CRI 95+ · 72h Runtime · Brass',
  },
  {
    id: 'Eyewear',
    slug: 'eyewear',
    label: 'Eyewear',
    image: '/src/assets/images/product_acetate_eyewear_1796430514437.jpg',
    shortNote: 'Acetate & Titanium',
    headline: 'Cured Japanese acetate frames with polarized UV400 lenses.',
    description:
      'Hand-finished Mazzucchelli cellulose acetate fronts joined to featherweight beta-titanium temples with 5-barrel hinges and anti-reflective polarized optics.',
    highlightSpec: 'Japanese Acetate · Titanium · UV400',
  },
  {
    id: 'Deskware',
    slug: 'deskware',
    label: 'Deskware',
    image: '/src/assets/images/product_brass_desk_pen_1796430514065.jpg',
    shortNote: 'Machined Brass Tools',
    headline: 'Solid CNC-turned brass writing instruments & desk weights.',
    description:
      'Precision-milled C36000 free-machining brass fountain pen paired with a solid cylindrical weighted desk dock and smooth German Schmidt iridium nib.',
    highlightSpec: 'Solid Brass · Schmidt Nib · Weighted',
  },
  {
    id: 'Travel Gear',
    slug: 'travel-gear',
    label: 'Travel Gear',
    image: '/src/assets/images/product_insulated_flask_1796430515090.jpg',
    shortNote: 'Insulated Carry Gear',
    headline: 'Double-wall anodized steel built for long-haul commutes.',
    description:
      'Vacuum-insulated 18/8 surgical stainless steel flask finished in scratch-resistant matte navy powder coat with a precision-knurled solid steel cap.',
    highlightSpec: '18/8 Steel · 24h Cold · Knurled Cap',
  },
];

export const PRODUCT_CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  ...CATEGORY_CATALOG.map((c) => c.id),
];

export function getCategorySlug(category: ProductCategory): string {
  return CATEGORY_CATALOG.find((c) => c.id === category)?.slug ?? 'all';
}

export function getCategoryPath(category: ProductCategory): string {
  return `/category/${getCategorySlug(category)}`;
}

export function getCategoryBySlug(slug: string | undefined): CategoryDefinition | undefined {
  if (!slug) return undefined;
  const normalized = slug.toLowerCase().trim();
  return CATEGORY_CATALOG.find(
    (c) => c.slug === normalized || c.id.toLowerCase() === normalized
  );
}

export const ALL_PRODUCT_TAGS: string[] = [
  'Minimalist',
  'Wireless',
  'Gift Ready',
  'Full-Grain',
  'Travel',
  'Cordless',
  'Studio Craft',
];

export const PRODUCTS: Product[] = [
  {
    id: 'fds-01',
    slug: 'sovereign-sunray-watch',
    sku: 'FDS-TM-01',
    name: 'Sovereign 40mm Sunray Watch',
    tagline: '316L brushed steel case with deep navy sunray dial and sapphire-coated crystal.',
    category: 'Timepieces',
    colorFamily: 'Navy',
    colorHex: '#0B3B99',
    formatLabel: '40mm',
    tags: ['Minimalist', 'Gift Ready', 'Studio Craft'],
    price: 50,
    compareAtPrice: 165,
    statusLabel: 'In Stock',
    rating: 4.9,
    reviewCount: 142,
    image: '/src/assets/images/product_chrono_watch_1796252227508.jpg',
    imageAlt:
      'Sovereign 40mm Sunray Watch in brushed stainless steel with navy dial and gold hour markers on travertine stone',
    description:
      'Engineered with a slim 8.4mm 316L surgical-grade stainless steel case, the Sovereign pairs a multi-layered cobalt sunray dial with diamond-cut warm gold indices and a quick-release full-grain calfskin strap.',
    craftStory:
      'Traditional watchmakers mark up Swiss-regulated quartz movements by 4x through distributor tiers. By partnering directly with our Shenzhen case foundry and Japanese movement supplier, we deliver sapphire-coated scratch resistance and 5 ATM water protection at $50 flat.',
    highlights: [
      'Miyota high-torque Japanese precision movement (±10s/month)',
      '316L marine-grade brushed stainless steel 40mm case',
      'Anti-reflective sapphire-coated mineral crystal',
      'Quick-release Italian stitched leather strap (20mm)',
    ],
    variants: [
      {
        id: 'navy-gold',
        name: 'Royal Navy / Brushed Gold',
        swatchHex: '#0B3B99',
        editionNote: 'Signature Studio Dial',
      },
      {
        id: 'slate-silver',
        name: 'Obsidian Slate / Steel',
        swatchHex: '#334155',
        editionNote: 'Monochrome Edition',
      },
      {
        id: 'champagne-tan',
        name: 'Warm Silver / Saddle Tan',
        swatchHex: '#C29B61',
        editionNote: 'Heritage Contrast',
      },
    ],
    specs: [
      { label: 'Case Diameter', value: '40.0 mm' },
      { label: 'Case Thickness', value: '8.4 mm' },
      { label: 'Water Resistance', value: '5 ATM (50 meters)' },
      { label: 'Strap Width', value: '20 mm Quick-Release' },
      { label: 'Movement', value: 'Japanese Cal. 2115 Quartz' },
      { label: 'Warranty', value: '24 Months Studio Coverage' },
    ],
    careInstructions:
      'Wipe the steel bezel with a dry microfiber cloth after wear. Condition the stitched leather strap every 6 months and avoid prolonged saltwater submersion.',
    shippingSummary: 'Ships within 24 hours · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Sovereign 40mm Sunray Watch ($50) – Fifty Dollar Shop',
    seoDescription:
      'Buy the Sovereign 40mm Sunray Watch for $50 flat. Featuring a 316L stainless steel case, royal navy dial, sapphire-coated glass, and 5 ATM water resistance.',
    seoKeywords: [
      'Sovereign watch',
      '$50 minimalist watch',
      '316L steel wristwatch',
      'Fifty Dollar Shop timepiece',
    ],
    reviews: [
      {
        id: 'rev-w1',
        author: 'Daniel Park',
        role: 'Industrial Architect, Seattle',
        rating: 5,
        date: '2026-10-18',
        title: 'Looks and weighs like a $200 dress timepiece',
        comment:
          'Replaced my daily office watch with the Royal Navy edition. After four months of desk wear, the crystal has zero micro-scratches and the sunray dial catches indoor light cleanly.',
        verifiedVariant: 'Royal Navy / Brushed Gold',
      },
      {
        id: 'rev-w2',
        author: 'Sana Qureshi',
        role: 'Product Designer, Toronto',
        rating: 5,
        date: '2026-09-29',
        title: 'Zero-markup craftsmanship is real',
        comment:
          'Bought two as anniversary gifts to unlock free express shipping. The crown action is crisp and the quick-release strap swaps in under ten seconds.',
        verifiedVariant: 'Royal Navy / Brushed Gold',
      },
    ],
  },
  {
    id: 'fds-02',
    slug: 'aurora-anc-headphones',
    sku: 'FDS-AU-02',
    name: 'Aurora ANC Wireless Headphones',
    tagline: 'Anodized aluminum yokes, 40mm beryllium-coated drivers, and 45-hour battery life.',
    category: 'Audio',
    colorFamily: 'Charcoal',
    colorHex: '#1E293B',
    formatLabel: 'Over-Ear',
    tags: ['Wireless', 'Travel', 'Studio Craft'],
    price: 50,
    compareAtPrice: 175,
    statusLabel: 'In Stock',
    rating: 4.8,
    reviewCount: 198,
    image: '/src/assets/images/product_studio_headphones_1796252226696.jpg',
    imageAlt:
      'Aurora ANC Wireless Headphones in matte charcoal with brushed aluminum hinges on a concrete pedestal',
    description:
      'Tuned for neutral studio clarity without bloated bass, the Aurora combines hybrid -38dB active noise cancellation with machined aluminum sliders and protein-leather memory foam earcups.',
    craftStory:
      'Consumer audio brands spend over half their retail price on celebrity endorsements and retail shelf fees. Aurora puts that entire budget into 40mm acoustic drivers, Bluetooth 5.4 multipoint pairing, and USB-C lossless audio playback for $50.',
    highlights: [
      'Hybrid Active Noise Cancellation (-38dB ambient reduction)',
      '45 hours continuous ANC playback; 10-min charge yields 5 hours',
      'Bluetooth 5.4 multipoint + wired USB-C DAC mode',
      'Brushed anodized aluminum headband yokes',
    ],
    variants: [
      {
        id: 'charcoal-alum',
        name: 'Matte Charcoal / Brushed Aluminum',
        swatchHex: '#1E293B',
        editionNote: 'Acoustic Studio Finish',
      },
      {
        id: 'cobalt-titanium',
        name: 'Deep Cobalt / Titanium',
        swatchHex: '#0F3D9E',
        editionNote: 'Signature Brand Edition',
      },
    ],
    specs: [
      { label: 'Driver Unit', value: '40 mm Dynamic Beryllium-Coated' },
      { label: 'Frequency Response', value: '20 Hz – 22 kHz' },
      { label: 'Battery Life', value: '45 hrs (ANC On) / 60 hrs (Off)' },
      { label: 'Connectivity', value: 'Bluetooth 5.4 + USB-C Audio' },
      { label: 'Weight', value: '254 g' },
      { label: 'Included', value: 'Braided USB-C Cable & Felt Pouch' },
    ],
    careInstructions:
      'Store flat inside the included protective felt sleeve. Wipe earcups gently with a damp cloth; do not use alcohol-based solvents on protein leather.',
    shippingSummary: 'Ships within 24 hours · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Aurora ANC Wireless Headphones ($50) – Fifty Dollar Shop',
    seoDescription:
      'Experience studio-grade sound with Aurora ANC Wireless Headphones for $50. Hybrid noise cancellation, 45-hour battery, Bluetooth 5.4, and anodized aluminum frame.',
    seoKeywords: [
      'Aurora ANC headphones',
      '$50 wireless headphones',
      'active noise cancelling headphones',
      'Fifty Dollar Shop audio',
    ],
    reviews: [
      {
        id: 'rev-a1',
        author: 'Marcus Thorne',
        role: 'Mastering Engineer, Chicago',
        rating: 5,
        date: '2026-11-04',
        title: 'Balanced curve that embarrasses $180 cans',
        comment:
          'Switched to Aurora for long cross-country flights. Cuts cabin hum cleanly without ear fatigue, and the USB-C wired mode is genuinely transparent.',
        verifiedVariant: 'Matte Charcoal / Brushed Aluminum',
      },
      {
        id: 'rev-a2',
        author: 'Elena Rostova',
        role: 'Software Lead, Austin',
        rating: 5,
        date: '2026-10-12',
        title: 'Multipoint switching works seamlessly',
        comment:
          'Stays paired to both my laptop and phone all day. Charged it once two weeks ago and still above 40% battery.',
        verifiedVariant: 'Deep Cobalt / Titanium',
      },
    ],
  },
  {
    id: 'fds-03',
    slug: 'nocturne-amber-parfum',
    sku: 'FDS-FR-03',
    name: 'Nocturne Amber Eau de Parfum 100ml',
    tagline: '22% extrait concentration with smoked labdanum, black cardamom, and cedarwood.',
    category: 'Fragrance',
    colorFamily: 'Amber',
    colorHex: '#92400E',
    formatLabel: '100ml',
    tags: ['Gift Ready', 'Minimalist', 'Studio Craft'],
    price: 50,
    compareAtPrice: 155,
    statusLabel: 'Limited Run',
    rating: 4.9,
    reviewCount: 89,
    image: '/src/assets/images/product_amber_fragrance_1796252227791.jpg',
    imageAlt:
      'Nocturne Amber Eau de Parfum 100ml heavy smoked amber glass bottle with brushed brass cap on limestone',
    description:
      'Compounded in Grasse-sourced botanical oils at a dense 22% parfum concentration, Nocturne opens with crisp bergamot and cracked black cardamom before settling into dry Atlas cedar and resinous amber.',
    craftStory:
      'Department store fragrance houses allocate under 8% of their sticker price to actual juice. We commissioned an independent perfumer, housed the blend in heavy architectural flint glass with a solid turned-brass cap, and priced the full 100ml bottle at $50.',
    highlights: [
      '22% Eau de Parfum oil concentration (8–10 hour skin longevity)',
      'Notes: Black Cardamom, Smoked Labdanum, Atlas Cedar, Warm Amber',
      'Heavy-base UV-tinted smoked glass flacon (100ml / 3.4 fl oz)',
      'Precision-machined solid brushed brass magnetic cap',
    ],
    variants: [
      {
        id: 'nocturne-100',
        name: 'Nocturne Amber (Warm Woody) · 100ml',
        swatchHex: '#92400E',
        editionNote: 'Small-Batch Autumn/Winter Press',
      },
      {
        id: 'vetiver-100',
        name: 'Nocturne Vetiver (Crisp Mineral) · 100ml',
        swatchHex: '#475569',
        editionNote: 'Fresh Citrus-Wood Reserve',
      },
    ],
    specs: [
      { label: 'Volume', value: '100 ml / 3.4 fl. oz.' },
      { label: 'Oil Concentration', value: '22% Eau de Parfum' },
      { label: 'Top Notes', value: 'Bergamot Peel, Black Cardamom' },
      { label: 'Heart & Base', value: 'Labdanum, Atlas Cedar, Tonka' },
      { label: 'Atomizer', value: 'High-Mist French Crimp Pump' },
      { label: 'Formulation', value: 'Phthalate-Free · Cruelty-Free' },
    ],
    careInstructions:
      'Store upright away from direct afternoon sunlight and bathroom humidity to preserve top-note volatility for 36+ months.',
    shippingSummary: 'Ground courier compliant · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Nocturne Amber Eau de Parfum 100ml ($50) – Fifty Dollar Shop',
    seoDescription:
      'Nocturne Amber 100ml Eau de Parfum for $50. High-longevity 22% oil blend of black cardamom, labdanum, and Atlas cedar in smoked glass with a solid brass cap.',
    seoKeywords: [
      'Nocturne Amber perfume',
      '$50 niche fragrance',
      'eau de parfum 100ml',
      'woody amber cologne',
    ],
    reviews: [
      {
        id: 'rev-f1',
        author: 'Julian Vance',
        role: 'Creative Director, New York',
        rating: 5,
        date: '2026-11-11',
        title: 'All-day projection without synthetic sweetness',
        comment:
          'Wore two sprays before a 9am client workshop and still smelled dry cedar and amber on my coat cuff at 8pm. The heavy brass cap feels remarkable.',
        verifiedVariant: 'Nocturne Amber (Warm Woody) · 100ml',
      },
    ],
  },
  {
    id: 'fds-04',
    slug: 'kiln-stoneware-pour-over',
    sku: 'FDS-HC-04',
    name: 'Kiln Stoneware Pour-Over Set',
    tagline: 'High-fired matte alabaster carafe and dripper with hand-turned American walnut collar.',
    category: 'Home & Coffee',
    colorFamily: 'Alabaster',
    colorHex: '#E7E5E4',
    formatLabel: '600ml',
    tags: ['Minimalist', 'Gift Ready', 'Studio Craft'],
    price: 50,
    compareAtPrice: 128,
    statusLabel: 'In Stock',
    rating: 4.9,
    reviewCount: 114,
    image: '/src/assets/images/product_ceramic_carafe_1796252228036.jpg',
    imageAlt:
      'Kiln Stoneware Pour-Over Set with matte cream ceramic dripper, carafe, and walnut handle on stone counter',
    description:
      'High-fired at 1,280°C for superior thermal stability, the Kiln Pour-Over Set pairs a precision-ribbed 60-degree cone dripper with a 600ml server featuring removable oiled American walnut grips.',
    craftStory:
      'Ceramic thermal mass makes or breaks pour-over extraction. Thin glass loses heat mid-brew; our vitrified stoneware retains water temperature within 1.5°C from bloom to final drawdown, delivered straight from our ceramicists for $50.',
    highlights: [
      '1,280°C vitrified stoneware locks in optimal 93°C brew heat',
      'Internal spiral ribs prevent paper filter stalling',
      'Hand-finished solid American black walnut handle & collar',
      'Includes 25 unbleached #02 conical paper filters',
    ],
    variants: [
      {
        id: 'alabaster-walnut',
        name: 'Matte Alabaster / American Walnut',
        swatchHex: '#E7E5E4',
        editionNote: 'Standard 600ml Carafe + Dripper',
      },
      {
        id: 'basalt-oak',
        name: 'Charcoal Basalt / Smoked Oak',
        swatchHex: '#27272A',
        editionNote: 'Matte Glaze Reserve',
      },
    ],
    specs: [
      { label: 'Carafe Capacity', value: '600 ml (2–4 Cups)' },
      { label: 'Filter Compatibility', value: 'Standard V60 #02 Cones' },
      { label: 'Body Material', value: 'High-Fired Vitrified Stoneware' },
      { label: 'Collar & Handle', value: 'Removable Oiled Black Walnut' },
      { label: 'Dimensions', value: '215 mm H × 125 mm Dia' },
      { label: 'Dishwasher Safe', value: 'Ceramic Yes (Remove Wood First)' },
    ],
    careInstructions:
      'Unclip the walnut collar before placing ceramic pieces in the dishwasher, or hand-rinse with warm water immediately after brewing.',
    shippingSummary: 'Double-boxed protective foam · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Kiln Stoneware Pour-Over Coffee Set ($50) – Fifty Dollar Shop',
    seoDescription:
      'Brew cafe-grade filter coffee with the Kiln Stoneware Pour-Over Set for $50. 600ml high-fired ceramic carafe, ribbed dripper, and American walnut collar.',
    seoKeywords: [
      'ceramic pour over coffee set',
      '$50 coffee carafe',
      'stoneware dripper walnut',
      'Fifty Dollar Shop home',
    ],
    reviews: [
      {
        id: 'rev-c1',
        author: 'Hannah Lindqvist',
        role: 'Head Roaster, Portland',
        rating: 5,
        date: '2026-10-24',
        title: 'Drawdown consistency rivals pro bar equipment',
        comment:
          'Pre-heating takes seconds and the carafe holds temperature far longer than borosilicate glass while we drink two cups over breakfast.',
        verifiedVariant: 'Matte Alabaster / American Walnut',
      },
    ],
  },
  {
    id: 'fds-05',
    slug: 'regent-leather-sling',
    sku: 'FDS-LG-05',
    name: 'Regent Full-Grain Crossbody Sling',
    tagline: 'Drum-dyed navy pebble cowhide with solid cast brass hardware and YKK Excella zips.',
    category: 'Leather Goods',
    colorFamily: 'Navy',
    colorHex: '#1E3A8A',
    formatLabel: '1.9L',
    tags: ['Full-Grain', 'Travel', 'Minimalist'],
    price: 50,
    compareAtPrice: 180,
    statusLabel: 'In Stock',
    rating: 4.9,
    reviewCount: 163,
    image: '/src/assets/images/product_leather_sling_1796252228873.jpg',
    imageAlt:
      'Regent Full-Grain Crossbody Sling bag in deep navy pebble leather with brass hardware on travertine block',
    description:
      'Structured enough to stand upright yet supple against the body, the Regent organizes daily essentials—passport, compact camera, phone, and power bank—inside three padded compartments lined in royal twill.',
    craftStory:
      'Luxury leather houses charge $400+ for split leather and zinc alloy snaps. We source top-layer drum-dyed full-grain hides and solid sand-cast brass swivels, delivering heirloom daily carry at our fixed $50 standard.',
    highlights: [
      '100% drum-dyed full-grain pebble cowhide leather',
      'Solid cast brass swivel clasps and YKK Excella #5 metal zipper',
      'Quick-access magnetic rear passport & phone slip pocket',
      'Detachable strap converts from crossbody sling to desk pouch',
    ],
    variants: [
      {
        id: 'royal-navy-brass',
        name: 'Royal Navy / Brushed Brass',
        swatchHex: '#1E3A8A',
        editionNote: 'Signature Pebble Grain',
      },
      {
        id: 'espresso-brass',
        name: 'Dark Espresso / Brushed Brass',
        swatchHex: '#451A03',
        editionNote: 'Vegetable-Tanned Batch',
      },
    ],
    specs: [
      { label: 'Dimensions', value: '220 × 135 × 65 mm' },
      { label: 'Volume', value: '1.9 Liters' },
      { label: 'Outer Hide', value: '1.6mm Full-Grain Pebble Cowhide' },
      { label: 'Hardware', value: 'Solid Brass & YKK Excella Zip' },
      { label: 'Strap Adjustment', value: '82 cm – 138 cm' },
      { label: 'Weight', value: '390 g' },
    ],
    careInstructions:
      'Brush away surface dust with a soft horsehair brush and treat seasonally with neutral beeswax leather balm.',
    shippingSummary: 'Includes cotton dust bag · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Regent Full-Grain Leather Crossbody Sling ($50) – Fifty Dollar Shop',
    seoDescription:
      'Carry everyday essentials in the Regent Full-Grain Leather Crossbody Sling for $50. Drum-dyed navy cowhide, solid brass clasps, and YKK Excella zippers.',
    seoKeywords: [
      'full grain leather sling bag',
      '$50 leather crossbody',
      'navy pebble leather bag',
      'Fifty Dollar Shop accessories',
    ],
    reviews: [
      {
        id: 'rev-l1',
        author: 'Omar Farooq',
        role: 'Travel Photographer, London',
        rating: 5,
        date: '2026-11-16',
        title: 'Fits a Ricoh GR III, passport, and AirPods with zero bulk',
        comment:
          'Took it across Japan for two weeks. The leather barely showed scuffing in overhead bins and the YKK Excella teeth glide smoothly one-handed.',
        verifiedVariant: 'Royal Navy / Brushed Brass',
      },
    ],
  },
  {
    id: 'fds-06',
    slug: 'meridian-cordless-lamp',
    sku: 'FDS-LT-06',
    name: 'Meridian Cordless Brass Table Lamp',
    tagline: 'Spun aluminum stem, brushed brass dome shade, 3-step touch dimming, and 72-hr battery.',
    category: 'Lighting',
    colorFamily: 'Brass',
    colorHex: '#D97706',
    formatLabel: '280mm',
    tags: ['Cordless', 'Minimalist', 'Gift Ready'],
    price: 50,
    compareAtPrice: 145,
    statusLabel: 'Limited Run',
    rating: 4.8,
    reviewCount: 97,
    image: '/src/assets/images/product_architectural_lamp_1796252228727.jpg',
    imageAlt:
      'Meridian Cordless Brass Table Lamp with spun aluminum base and warm brushed brass dome casting warm light',
    description:
      'Designed for dining tables, bookshelves, and bedside reading without tangled cords, the Meridian casts glare-free 2700K warm ambient light downward from a spun brushed-brass reflector dome.',
    craftStory:
      'Architectural cordless lamps routinely retail between $140 and $280. By integrating a standardized high-density USB-C lithium cell into a precision-weighted spun aluminum base, we bring museum-shop lighting home for $50.',
    highlights: [
      'High-CRI (95+) 2700K warm LED array with zero flicker',
      '3-stage capacitive brass touch dimming (20% / 55% / 100%)',
      'Up to 72 hours cordless runtime per USB-C charge',
      'Weighted anti-slip silicone base pad',
    ],
    variants: [
      {
        id: 'brass-silver',
        name: 'Brushed Brass / Anodized Silver',
        swatchHex: '#D97706',
        editionNote: '2700K Warm Architectural',
      },
      {
        id: 'bronze-graphite',
        name: 'Smoked Bronze / Graphite',
        swatchHex: '#57534E',
        editionNote: 'Low-Glare Studio',
      },
    ],
    specs: [
      { label: 'Height × Shade Dia', value: '280 mm × 150 mm' },
      { label: 'Color Temperature', value: '2700K Warm White (CRI 95+)' },
      { label: 'Luminous Output', value: '240 Lumens Max' },
      { label: 'Battery Capacity', value: '5,200 mAh (18–72 hrs runtime)' },
      { label: 'Charging Port', value: 'USB-C (5V/2A Cable Included)' },
      { label: 'Weight', value: '780 g Weighted Base' },
    ],
    careInstructions:
      'Clean the brushed brass dome using a dry lint-free cloth. Recharge via standard 5V USB-C adapter; avoid abrasive metal polishes on the clear protective lacquer.',
    shippingSummary: 'Ships within 24 hours · Free express delivery on 2+ items ($100+)',
    seoTitle: 'Meridian Cordless Brass Table Lamp ($50) – Fifty Dollar Shop',
    seoDescription:
      'Illuminate any space cordlessly with the Meridian Brass Table Lamp for $50. Features 2700K CRI 95+ warm light, 3-step touch dimming, and 72-hour USB-C battery.',
    seoKeywords: [
      'cordless brass table lamp',
      '$50 architectural lamp',
      'rechargeable bedside lamp',
      'Fifty Dollar Shop lighting',
    ],
    reviews: [
      {
        id: 'rev-lt1',
        author: 'Claire Bennett',
        role: 'Interior Stylist, San Francisco',
        rating: 5,
        date: '2026-11-02',
        title: 'Warmest glow at the lowest dim setting',
        comment:
          'We styled three on a long oak dining table for an evening dinner party—zero glare in guests’ eyes and the brushed brass shade photographs beautifully.',
        verifiedVariant: 'Brushed Brass / Anodized Silver',
      },
    ],
  },
  {
    id: 'fds-07',
    slug: 'solstice-titanium-sunglasses',
    sku: 'FDS-EY-07',
    name: 'Solstice Acetate & Titanium Sunglasses',
    tagline: 'Cured navy tortoise acetate frames, beta-titanium temples, and polarized CR-39 UV400 lenses.',
    category: 'Eyewear',
    colorFamily: 'Navy',
    colorHex: '#0B3B99',
    formatLabel: '49mm',
    tags: ['Minimalist', 'Travel', 'Studio Craft'],
    price: 50,
    compareAtPrice: 195,
    statusLabel: 'In Stock',
    rating: 4.9,
    reviewCount: 74,
    image: '/src/assets/images/product_acetate_eyewear_1796430514437.jpg',
    imageAlt:
      'Solstice Acetate and Titanium Sunglasses in navy tortoise with brushed titanium temples on travertine stone',
    description:
      'Hand-tumbled in beechwood chips for 72 hours, our deep navy tortoise acetate frame locks seamlessly onto hypoallergenic brushed titanium arms with zero-flex 5-barrel hinges.',
    craftStory:
      'Boutique eyewear conglomerates routinely mark up acetate-and-titanium frames 8x above factory cost. We partner directly with optical workshops in Sabae and Shenzhen to keep studio optics at $50 flat.',
    highlights: [
      '100% UVA/UVB polarized CR-39 lenses with inner anti-reflective coating',
      'Ultra-lightweight brushed beta-titanium temple arms (21g total)',
      '5-barrel German OBE spring-tension hinge hardware',
      'Includes molded vegan-leather folding case and microfiber cloth',
    ],
    variants: [
      {
        id: 'navy-tortoise',
        name: 'Navy Tortoise / Brushed Titanium',
        swatchHex: '#0B3B99',
        editionNote: 'Smoke Green Polarized',
      },
      {
        id: 'matte-charcoal',
        name: 'Matte Charcoal / Gunmetal',
        swatchHex: '#1E293B',
        editionNote: 'Warm Amber Tint',
      },
    ],
    specs: [
      { label: 'Frame Geometry', value: '49mm Lens · 21mm Bridge · 145mm Arm' },
      { label: 'Front Material', value: '8mm Cured Cellulose Acetate' },
      { label: 'Temple Material', value: 'Brushed Beta-Titanium' },
      { label: 'Optics', value: 'Polarized CR-39 · 100% UV400' },
      { label: 'Weight', value: '21 g Balanced Fit' },
    ],
    careInstructions:
      'Rinse lenses with lukewarm water before wiping with the included microfiber pouch. Keep inside the folding case when not worn.',
    shippingSummary: 'Ships within 24 hours · Free shipping studio-wide',
    seoTitle: 'Solstice Acetate & Titanium Sunglasses ($50) – Fifty Dollar Shop',
    seoDescription:
      'Hand-finished navy tortoise acetate and beta-titanium polarized sunglasses for $50 flat at Fifty Dollar Shop.',
    seoKeywords: [
      'titanium acetate sunglasses',
      '$50 polarized eyewear',
      'minimalist tortoise sunglasses',
    ],
    reviews: [
      {
        id: 'rev-ey1',
        author: 'Tariq Mahmood',
        role: 'Architect, Toronto',
        rating: 5,
        date: '2026-11-24',
        title: 'Featherlight bridge and zero temple pinch',
        comment:
          'Wore them for an eight-hour coastal drive—polarization cuts windshield glare cleanly and the titanium temples feel weightless behind the ears.',
        verifiedVariant: 'Navy Tortoise / Brushed Titanium',
      },
    ],
  },
  {
    id: 'fds-08',
    slug: 'atelier-brass-fountain-pen',
    sku: 'FDS-DK-08',
    name: 'Atelier Machined Brass Fountain Pen Set',
    tagline: 'CNC-turned solid C36000 brass fountain pen with knurled grip and weighted cylindrical desk stand.',
    category: 'Deskware',
    colorFamily: 'Brass',
    colorHex: '#D97706',
    formatLabel: 'Solid Brass',
    tags: ['Minimalist', 'Gift Ready', 'Studio Craft'],
    price: 50,
    compareAtPrice: 140,
    statusLabel: 'In Stock',
    rating: 4.9,
    reviewCount: 83,
    image: '/src/assets/images/product_brass_desk_pen_1796430514065.jpg',
    imageAlt:
      'Atelier Machined Brass Fountain Pen resting beside its solid cylindrical brass desk dock on travertine',
    description:
      'Milled from solid bar-stock brass with diamond-knurled grip ergonomics, paired with a 310g solid brass desk dock and a smooth medium German Schmidt iridium nib.',
    craftStory:
      'Fine writing sets with turned metal desk bases are typically priced above $140. By machining both barrel and dock on the same Swiss lathe setup, we deliver heirloom desk weight at $50 flat.',
    highlights: [
      'Precision-knurled grip section for fatigue-free writing balance',
      'German Schmidt Medium nib + refillable standard ink converter included',
      '310g weighted solid brass cylindrical desk stand with felt base',
      'Raw brushed brass develops a warm custom patina over years of use',
    ],
    variants: [
      {
        id: 'raw-brass',
        name: 'Raw Brushed Brass',
        swatchHex: '#D97706',
        editionNote: 'Medium Schmidt Nib',
      },
      {
        id: 'smoked-brass',
        name: 'Aged Bronze / Satin',
        swatchHex: '#78350F',
        editionNote: 'Fine Point Studio',
      },
    ],
    specs: [
      { label: 'Barrel & Stand', value: 'Solid C36000 Free-Machining Brass' },
      { label: 'Nib Spec', value: 'German Schmidt Iridium (Medium)' },
      { label: 'Ink System', value: 'Standard International Cartridge / Converter' },
      { label: 'Combined Weight', value: '48 g Pen · 310 g Desk Dock' },
      { label: 'Finish', value: 'Hand-Brushed Unlacquered Brass' },
    ],
    careInstructions:
      'Flush nib section with cool water every 6 weeks if using pigment ink. Polish with a soft cloth to brighten or let natural patina deepen.',
    shippingSummary: 'Ships within 24 hours · Gift box & ink converter included',
    seoTitle: 'Atelier Machined Brass Fountain Pen Set ($50) – Fifty Dollar Shop',
    seoDescription:
      'Solid CNC-machined brass fountain pen and weighted desk stand with German Schmidt nib for $50 flat.',
    seoKeywords: [
      'machined brass fountain pen',
      'brass desk pen stand',
      '$50 luxury stationery gift',
    ],
    reviews: [
      {
        id: 'rev-dk1',
        author: 'Nadia Patel',
        role: 'Creative Director, New York',
        rating: 5,
        date: '2026-11-19',
        title: 'Anchors my entire studio desk',
        comment:
          'The weight of the brass stand feels architectural and the knurling gives incredible ink control when sketching client concepts.',
        verifiedVariant: 'Raw Brushed Brass',
      },
    ],
  },
  {
    id: 'fds-09',
    slug: 'nordic-insulated-travel-flask',
    sku: 'FDS-TR-09',
    name: 'Nordic 600ml Anodized Travel Flask',
    tagline: 'Copper-lined 18/8 vacuum steel bottle in matte navy finish with machined knurled steel cap.',
    category: 'Travel Gear',
    colorFamily: 'Navy',
    colorHex: '#0B3B99',
    formatLabel: '600ml',
    tags: ['Minimalist', 'Travel', 'Studio Craft'],
    price: 50,
    compareAtPrice: 110,
    statusLabel: 'In Stock',
    rating: 4.8,
    reviewCount: 112,
    image: '/src/assets/images/product_insulated_flask_1796430515090.jpg',
    imageAlt:
      'Nordic 600ml Matte Navy Insulated Travel Flask with knurled brushed steel cap on travertine stone',
    description:
      'Engineered with double-wall vacuum insulation and an inner copper thermal shield, keeping pour-over coffee piping hot for 14 hours or water ice-cold for 24 hours without exterior condensation.',
    craftStory:
      'Most designer flasks compromise on cap threading or peel after three months of bag travel. Ours features a solid CNC-knurled 304 steel cap and abrasion-resistant bead-blasted finish for $50 flat.',
    highlights: [
      '24h ice-cold / 14h hot double-wall copper-lined vacuum insulation',
      'Leakproof CNC-knurled stainless steel cap with food-grade silicone seal',
      'Electropolished 18/8 interior leaves zero metallic taste transfer',
      'Fits standard car cup holders and backpack side sleeves',
    ],
    variants: [
      {
        id: 'matte-navy',
        name: 'Matte Midnight Navy / Brushed Cap',
        swatchHex: '#0B3B99',
        editionNote: '600ml Daily Commute',
      },
      {
        id: 'slate-graphite',
        name: 'Slate Graphite / Steel',
        swatchHex: '#1E293B',
        editionNote: '600ml Matte Finish',
      },
    ],
    specs: [
      { label: 'Capacity', value: '600 ml (20.3 oz)' },
      { label: 'Steel Grade', value: '18/8 Surgical Stainless Steel' },
      { label: 'Thermal Rating', value: '14 hrs Hot · 24 hrs Cold' },
      { label: 'Dimensions', value: '245 mm H × 73 mm Dia' },
      { label: 'Finish', value: 'Bead-Blasted Matte Powder Coat' },
    ],
    careInstructions:
      'Hand wash body with warm soapy water to preserve exterior matte coating; silicone cap gasket removes easily for cleaning.',
    shippingSummary: 'Ships within 24 hours · 24-month thermal seal warranty',
    seoTitle: 'Nordic 600ml Anodized Travel Flask ($50) – Fifty Dollar Shop',
    seoDescription:
      'Double-wall copper-lined 18/8 steel travel flask with machined knurled steel cap for $50 flat.',
    seoKeywords: [
      'insulated navy travel flask',
      '$50 designer water bottle',
      'stainless steel studio thermos',
    ],
    reviews: [
      {
        id: 'rev-tr1',
        author: 'Zain Raza',
        role: 'Product Engineer, Austin',
        rating: 5,
        date: '2026-11-26',
        title: 'Machined cap seal has zero rattle or drip',
        comment:
          'Tossed it sideways inside my leather carry bag on two flights—zero leaks and iced matcha stayed frosty into the next morning.',
        verifiedVariant: 'Matte Midnight Navy / Brushed Cap',
      },
    ],
  },
];

export function getCategoryCount(category: ProductCategory): number {
  return PRODUCTS.filter((p) => p.category === category).length;
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getRelatedProducts(currentSlug: string, limit = 3): Product[] {
  return PRODUCTS.filter((p) => p.slug !== currentSlug).slice(0, limit);
}
