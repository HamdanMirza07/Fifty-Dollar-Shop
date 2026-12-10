export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  publishedAt: string;
  readTime: string;
  coverImage: string;
  imageAlt: string;
  tags: string[];
  featured?: boolean;
}

export const SEED_BLOGS: BlogPost[] = [
  {
    id: 'blog-01',
    slug: 'why-every-studio-object-costs-fifty-dollars',
    title: 'Inside the Fifty Dollar Standard: Engineering $180 Craft at $50 Flat',
    excerpt:
      'How removing wholesale markups, distributor tiers, and seasonal markdowns lets us pair 316L marine steel, French oils, and full-grain hides at one honest price.',
    content: `Most retail objects cost three to four times their workshop production cost by the time they reach a storefront shelf. Distributor margins, boutique lease overhead, and seasonal clearance buffers force brands to inflate everyday essentials.

## Direct Workshop Commissioning

At Fifty Dollar Shop, every release begins on the factory floor. Whether we are milling 316L brushed stainless steel watch cases or compounding 22% Eau de Parfum in small batches, we book dedicated production runs directly with partner studios.

## Materials Without Compromise

Instead of trimming material weight to hit a price point, we standardize packaging, keep a focused capsule catalog, and pass every dollar of wholesale savings directly into sapphire-coated lenses, Miyota quartz movements, and solid brass hardware.

Every piece across all studio disciplines carries the same transparent flat price and our 24-month hardware warranty.`,
    category: 'Design Craft',
    author: 'Hamdan Mirza',
    publishedAt: 'Dec 02, 2026',
    readTime: '4 min read',
    coverImage: '/src/assets/images/product_chrono_watch_1796252227508.jpg',
    imageAlt: 'Sovereign 40mm Sunray Watch resting on travertine stone',
    tags: ['Studio Standard', 'Timepieces', 'Craftsmanship'],
    featured: true,
  },
  {
    id: 'blog-02',
    slug: 'the-anatomy-of-22-percent-extrait-fragrance',
    title: 'The Anatomy of a 22% Eau de Parfum: Smoked Labdanum & Cedar',
    excerpt:
      'Understanding fragrance oil concentration, maceration timelines, and why heavy smoked glass protects botanical warmth all day.',
    content: `Department store fragrances often dilute aromatic oils down to 10–12% while spending the majority of their budget on celebrity licensing and ornate outer cartons.

## Concentration Matters

Formulated at a rich 22% concentration, our Amber Nocturne blend opens with cracked black cardamom and settles steadily over 10+ hours into smoked labdanum resin and dry Atlas cedarwood.

## Bottled for Longevity

We bottle exclusively in thick smoked UV-shielding glass topped with a turned solid brass magnetic cap—keeping light degradation out and aromatic warmth intact from morning commute to late evening.`,
    category: 'Materials',
    author: 'Nadia Patel',
    publishedAt: 'Nov 24, 2026',
    readTime: '3 min read',
    coverImage: '/src/assets/images/product_amber_fragrance_1796252227791.jpg',
    imageAlt: 'Amber Nocturne 22% Eau de Parfum bottle in smoked glass',
    tags: ['Fragrance', 'Botanicals', 'Ingredients'],
    featured: false,
  },
  {
    id: 'blog-03',
    slug: 'morning-pour-over-rituals-in-vitrified-stoneware',
    title: 'Morning Rituals: Why 1,280°C Vitrified Stoneware Brews Cleaner Coffee',
    excerpt:
      'Thermal stability during extraction changes sweetness and clarity in your cup. Here is why high-fired ceramic beats thin glass.',
    content: `Temperature drops during a three-minute pour-over extraction quickly turn bright single-origin coffee sour or flat. Thin glass servers radiate heat within seconds of contact.

## High-Fired Thermal Mass

Kiln-fired at 1,280°C, our vitrified stoneware carafe maintains steady thermal equilibrium from initial bloom to final pour—delivering repeatable sweetness without metallic aftertaste.

## Paired With American Walnut

A removable oiled black walnut collar keeps your hand cool while pouring, and detaches cleanly in seconds when rinsing the stoneware body.`,
    category: 'Studio Notes',
    author: 'Daniel Park',
    publishedAt: 'Nov 16, 2026',
    readTime: '3 min read',
    coverImage: '/src/assets/images/product_ceramic_carafe_1796252228036.jpg',
    imageAlt: 'Kanso Stoneware Pour-Over Carafe on warm stone',
    tags: ['Home & Coffee', 'Stoneware', 'Brew Guide'],
    featured: false,
  },
];

export const SAMPLE_BLOG_CSV = `title,slug,category,author,publishedAt,readTime,excerpt,content,coverImage,tags,featured
"Curated $50 Gift Pairing Guide for 2027","curated-gift-pairing-guide-2027","Gift Guides","Studio Editorial","Dec 08, 2026","4 min read","Thoughtful two-piece combinations engineered to look cohesive on any desk, wrist, or nightstand.","Pairing two everyday studio objects creates an instant heirloom gift set at $100 flat.\n\n## The Architect Desk Pairing\n\nCombine the Atelier Machined Brass Fountain Pen with the Meridian Cordless Brass Table Lamp for warm, glare-free focus.\n\n## The Everyday Carry Set\n\nMatch the Sovereign 40mm Sunray Watch with the Matte Navy Insulated Travel Flask for effortless daily travel.","product_brass_desk_pen_1796430514065.jpg","Gift Guides, Brass, Curated Sets","true"
"Choosing Polarized Acetate & Titanium Eyewear","choosing-polarized-acetate-eyewear","Materials","Tariq Mahmood","Dec 05, 2026","3 min read","Why cured cellulose acetate and beta-titanium temples outlast injection-molded frames.","Not all sunglasses hold their bridge alignment after a summer of travel.\n\n## Cured Acetate vs Plastic\n\nOur 8mm Japanese cellulose acetate is tumbled for 72 hours so color depth runs cleanly through the frame rather than flaking off.","product_acetate_eyewear_1796430514437.jpg","Eyewear, Titanium, Optics","false"
`;

export function normalizeImageFileName(pathOrName: string): string {
  const cleaned = pathOrName.trim().replace(/\\/g, '/');
  const base = cleaned.split('/').pop() ?? cleaned;
  return base.toLowerCase();
}

export function slugifyBlogTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * RFC-4180 compliant CSV parser handling quoted commas, quotes (""), and newlines inside quoted cells.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

export interface ParsedCsvBlogRow {
  blog: BlogPost;
  rawImageRef: string;
  matchedUploadedImage: boolean;
}

export function parseBlogsFromCsv(
  csvText: string,
  uploadedImageMap: Record<string, string> = {}
): { rows: ParsedCsvBlogRow[]; errors: string[] } {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      rows: [],
      errors: ['CSV must include a header row and at least one blog row.'],
    };
  }

  const rawHeaders = matrix[0].map((h) =>
    h
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
  );

  const findCol = (aliases: string[]) =>
    rawHeaders.findIndex((h) => aliases.includes(h));

  const titleIdx = findCol(['title', 'headline', 'name', 'blogtitle', 'posttitle']);
  const slugIdx = findCol(['slug', 'url', 'permalink']);
  const categoryIdx = findCol(['category', 'topic', 'section', 'discipline']);
  const authorIdx = findCol(['author', 'writer', 'by']);
  const dateIdx = findCol(['publishedat', 'date', 'publishdate', 'createdat']);
  const readTimeIdx = findCol(['readtime', 'readingtime', 'duration']);
  const excerptIdx = findCol(['excerpt', 'summary', 'subtitle', 'shortdescription', 'intro']);
  const contentIdx = findCol(['content', 'body', 'article', 'description', 'text', 'fulltext']);
  const imageIdx = findCol(['coverimage', 'image', 'imageurl', 'img', 'photo', 'thumbnail', 'filename', 'imagefile']);
  const altIdx = findCol(['imagealt', 'alt', 'alttext']);
  const tagsIdx = findCol(['tags', 'keywords', 'labels']);
  const featuredIdx = findCol(['featured', 'isfeatured', 'highlight']);

  if (titleIdx === -1) {
    return {
      rows: [],
      errors: ['CSV header must include a "title" column (e.g., title, category, excerpt, content, coverImage).'],
    };
  }

  const normalizedMap: Record<string, string> = {};
  Object.entries(uploadedImageMap).forEach(([name, dataUrl]) => {
    normalizedMap[normalizeImageFileName(name)] = dataUrl;
  });

  const rows: ParsedCsvBlogRow[] = [];
  const errors: string[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const cells = matrix[r];
    const title = (cells[titleIdx] ?? '').trim();
    if (!title) {
      errors.push(`Row ${r + 1}: Skipped because title is empty.`);
      continue;
    }

    const rawSlug = slugIdx >= 0 ? (cells[slugIdx] ?? '').trim() : '';
    const slug = rawSlug ? slugifyBlogTitle(rawSlug) : slugifyBlogTitle(title);
    const category = (categoryIdx >= 0 ? cells[categoryIdx] : '')?.trim() || 'Studio Notes';
    const author = (authorIdx >= 0 ? cells[authorIdx] : '')?.trim() || 'Fifty Dollar Studio';
    const publishedAt =
      (dateIdx >= 0 ? cells[dateIdx] : '')?.trim() ||
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
    const rawContent = (contentIdx >= 0 ? cells[contentIdx] : '')?.trim() || '';
    const rawExcerpt = (excerptIdx >= 0 ? cells[excerptIdx] : '')?.trim() || '';
    const excerpt =
      rawExcerpt ||
      (rawContent
        ? rawContent.replace(/#+\s*/g, '').slice(0, 160).trim() + (rawContent.length > 160 ? '...' : '')
        : 'Editorial notes from the Fifty Dollar Shop design studio.');
    const content = rawContent || excerpt;

    const words = content.split(/\s+/).filter(Boolean).length;
    const computedReadTime = `${Math.max(1, Math.ceil(words / 180))} min read`;
    const readTime = (readTimeIdx >= 0 ? cells[readTimeIdx] : '')?.trim() || computedReadTime;

    const rawImageRef = (imageIdx >= 0 ? cells[imageIdx] : '')?.trim() || '';
    const normalizedRef = normalizeImageFileName(rawImageRef);
    const matchedDataUrl = normalizedRef ? normalizedMap[normalizedRef] : undefined;

    let coverImage = '/src/assets/images/product_chrono_watch_1796252227508.jpg';
    let matchedUploadedImage = false;

    if (matchedDataUrl) {
      coverImage = matchedDataUrl;
      matchedUploadedImage = true;
    } else if (
      rawImageRef.startsWith('http://') ||
      rawImageRef.startsWith('https://') ||
      rawImageRef.startsWith('/src/') ||
      rawImageRef.startsWith('/assets/') ||
      rawImageRef.startsWith('data:image/')
    ) {
      coverImage = rawImageRef;
    } else if (normalizedRef) {
      // Check if it matches one of the bundled studio assets by filename
      const bundledAssets = [
        '/src/assets/images/product_chrono_watch_1796252227508.jpg',
        '/src/assets/images/product_studio_headphones_1796252226696.jpg',
        '/src/assets/images/product_amber_fragrance_1796252227791.jpg',
        '/src/assets/images/product_ceramic_carafe_1796252228036.jpg',
        '/src/assets/images/product_leather_sling_1796252228873.jpg',
        '/src/assets/images/product_architectural_lamp_1796252228727.jpg',
        '/src/assets/images/product_acetate_eyewear_1796430514437.jpg',
        '/src/assets/images/product_brass_desk_pen_1796430514065.jpg',
        '/src/assets/images/product_insulated_flask_1796430515090.jpg',
      ];
      const bundledMatch = bundledAssets.find(
        (asset) => normalizeImageFileName(asset) === normalizedRef
      );
      if (bundledMatch) {
        coverImage = bundledMatch;
        matchedUploadedImage = true;
      }
    }

    const imageAlt = (altIdx >= 0 ? cells[altIdx] : '')?.trim() || title;
    const rawTags = (tagsIdx >= 0 ? cells[tagsIdx] : '')?.trim() || '';
    const tags = rawTags
      ? rawTags
          .split(/[;|,]/)
          .map((t) => t.trim())
          .filter(Boolean)
      : [category];

    const rawFeatured = (featuredIdx >= 0 ? cells[featuredIdx] : '')?.trim().toLowerCase();
    const featured = rawFeatured === 'true' || rawFeatured === '1' || rawFeatured === 'yes';

    rows.push({
      blog: {
        id: `blog-csv-${Date.now()}-${r}`,
        slug: slug || `blog-post-${r}`,
        title,
        excerpt,
        content,
        category,
        author,
        publishedAt,
        readTime,
        coverImage,
        imageAlt,
        tags,
        featured,
      },
      rawImageRef,
      matchedUploadedImage,
    });
  }

  return { rows, errors };
}
