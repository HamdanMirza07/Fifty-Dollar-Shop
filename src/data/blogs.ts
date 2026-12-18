import { sanitizeSafeClientUrl } from '../utils/wooMapper.ts';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  readTime: string;
  coverImage: string;
  imageAlt: string;
  infographicImage?: string;
  infographicAlt?: string;
  tags: string[];
  featured?: boolean;
}

export const SEED_BLOGS: BlogPost[] = [
  {
    id: 'blog-01',
    slug: 'fifty-dollar-holiday-and-new-year-gift-guide',
    title: '50-Dollar Gift Guide: Thoughtful Holiday & New Year Favorites at $50 Flat',
    excerpt:
      'From cozy chunky-knit throws and LED Christmas villages to heated winter gear and boxed gift sets, every find ships at one simple $50 price.',
    content: `Holiday shopping gets complicated fast when prices swing across dozens of tiers. At Fifty Dollar Shop, every gift across seasonal decor, cozy home textiles, and everyday wellness gear stays priced strictly at $50.00 flat.

## Seasonal Home & Festive Picks

Create a warm holiday centerpiece with our Wooden House Christmas Advent Calendar, 9 ft Lighted Norfolk Pine Garland, or Flocked Christmas Tree Village Set. Each piece delivers lasting seasonal charm without boutique price inflation.

## Thoughtful Gifts Ready to Wrap

Looking for practical gifts anyone will use all winter? Pair our Women's Smart Heated Vest or Rechargeable Heated Socks with a Plush Faux Rabbit Fur Throw Blanket—every order ships 100% free in the USA.

Every order includes transparent pricing, fast dispatch, and a 30-day return window.`,
    category: 'Gift Guides',
    author: 'Fifty Dollar Shop Editorial',
    publishedAt: 'Dec 12, 2026',
    readTime: '4 min read',
    coverImage:
      'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-content/uploads/2026/12/ab754a5f-2171-4255-9e3d-64ed39e20810.jpg',
    imageAlt: 'Merry Christmas gift collection and seasonal decor priced at $50 flat',
    tags: ['Holiday Gifts', 'Christmas Decor', 'Gift Guide', '$50 Flat'],
    featured: true,
  },
  {
    id: 'blog-02',
    slug: 'cozy-home-and-seasonal-hosting-for-fifty-dollars',
    title: 'Cozy Home Upgrades: Throws, Ceramic Dinnerware & Festive Lighting at $50 Flat',
    excerpt:
      'Upgrade your living room and holiday table with soft faux fur blankets, embossed 16-piece ceramic sets, and flameless remote candles.',
    content: `Refreshing your home for winter gatherings does not require splurging across high-end home boutiques. Our Home & Seasonal collection brings statement textures and table-ready pieces together at a single $50 rate.

## Soft Layers for Bedroom & Sofa

Our Handmade Chunky Chenille Knit Blanket and Plush Faux Rabbit Fur Throw add instant warmth to sofas, reading chairs, and guest beds—offered in generous sizes and neutral seasonal tones.

## Warm Ambience for Dinner Hosting

Set an effortless winter table with Embossed Ceramic Dinnerware Sets, Decorative Home Pillow Covers, and Remote-Controlled Flameless LED Candles for soft, worry-free evening glow.`,
    category: 'Home & Living',
    author: 'Fifty Dollar Shop Editorial',
    publishedAt: 'Dec 08, 2026',
    readTime: '3 min read',
    coverImage:
      'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-content/uploads/2026/12/ed15-aedf-45b8-94da-216e817be96b.jpg',
    imageAlt: 'Plush throw blankets and cozy seasonal home decor from Fifty Dollar Shop',
    tags: ['Home Decor', 'Throw Blankets', 'Hosting'],
    featured: false,
  },
  {
    id: 'blog-03',
    slug: 'everyday-wellness-and-smart-gadgets-2027',
    title: 'Smart Daily Upgrades for 2027: Wellness, Audio & Self-Care Essentials',
    excerpt:
      'Start the new year with bone conduction headphones, hot-cold therapy massage guns, silk pillowcases, and portable coffee sets—all $50 each.',
    content: `Whether you are refreshing your daily routine for New Year 2027 or picking up a practical self-care gift, small upgrades make a noticeable difference every day.

## Active & Recovery Favorites

Choose waterproof Bluetooth 5.4 bone conduction headphones for workouts, a Professional Hot-Cold Therapy Massage Gun for post-gym recovery, or a Mini Portable EMS Neck Massager for desk breaks.

## Morning & Evening Comfort

Wind down better with a 22 Momme Mulberry Silk Pillowcase Set or brew fresh pour-over coffee anywhere with our 10-Piece Portable Coffee Gift Set—every item strictly $50 flat with free shipping on every order.`,
    category: 'New Year 2027',
    author: 'Fifty Dollar Shop Editorial',
    publishedAt: 'Dec 02, 2026',
    readTime: '3 min read',
    coverImage:
      'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-content/uploads/2026/12/9ff11e22-2709-44dc-8a69-bbda6f620c9c.jpg',
    imageAlt: 'Wireless bone conduction headphones and wellness essentials for 2027',
    tags: ['New Year 2027', 'Wellness', 'Tech Gifts'],
    featured: false,
  },
];

export const SAMPLE_BLOG_CSV = `title,slug,category,author,publishedAt,readTime,excerpt,content,coverImage,tags,featured
"Winter Warmth Trio: Heated Vests, Socks & Fleece Throws","winter-warmth-trio-fifty-dollars","Seasonal Finds","Fifty Dollar Shop Editorial","Dec 14, 2026","3 min read","Stay warm all season with smart heated outerwear, battery-powered socks, and ultra-soft fleece throws priced at $50 flat.","Cold mornings call for practical comfort without bulky retail markups.\n\n## Layer With Heated Apparel\n\nPair the Women's Smart Heated Vest with our Rechargeable Heated Socks for outdoor commutes and winter travel.\n\n## Add Soft Living Room Warmth\n\nFinish with a Plush Faux Rabbit Fur Throw Blanket—all with free shipping on every order.","https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-content/uploads/2026/12/e79d9075-a37e-4ade-8002-ecf38def0dea.jpg","Winter, Heated Gear, $50 Flat","true"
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
  rawInfographicRef?: string;
  matchedInfographicImage?: boolean;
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
  const imageIdx = findCol(['coverimage', 'image', 'imageurl', 'img', 'photo', 'thumbnail', 'filename', 'imagefile', 'cover', 'heroimage']);
  const altIdx = findCol(['imagealt', 'alt', 'alttext', 'coveralt']);
  const infographicIdx = findCol(['infographic', 'infographicimage', 'infographicurl', 'infographicfile', 'bodyimage', 'inlineimage', 'chartimage']);
  const infographicAltIdx = findCol(['infographicalt', 'bodyimagealt', 'inlineimagealt']);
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

    const safeDirectUrl = sanitizeSafeClientUrl(rawImageRef);
    if (matchedDataUrl && sanitizeSafeClientUrl(matchedDataUrl)) {
      coverImage = matchedDataUrl;
      matchedUploadedImage = true;
    } else if (safeDirectUrl) {
      coverImage = safeDirectUrl;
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

    const rawInfographicRef = infographicIdx >= 0 ? (cells[infographicIdx] ?? '').trim() : '';
    const normalizedInfoRef = normalizeImageFileName(rawInfographicRef);
    const matchedInfoDataUrl = normalizedInfoRef ? normalizedMap[normalizedInfoRef] : undefined;
    const safeInfoDirectUrl = sanitizeSafeClientUrl(rawInfographicRef);
    let infographicImage = '';
    let matchedInfographicImage = false;
    if (matchedInfoDataUrl && sanitizeSafeClientUrl(matchedInfoDataUrl)) {
      infographicImage = matchedInfoDataUrl;
      matchedInfographicImage = true;
    } else if (safeInfoDirectUrl) {
      infographicImage = safeInfoDirectUrl;
    }
    const infographicAlt =
      (infographicAltIdx >= 0 ? cells[infographicAltIdx] : '')?.trim() || `${title} infographic`;

    // Replace inline markdown image filename references like ![alt](my-infographic.png) with uploaded data URLs
    const contentWithMatchedImages = content.replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      (fullMatch, altText: string, refRaw: string) => {
        const trimmedRef = refRaw.trim();
        const key = normalizeImageFileName(trimmedRef);
        const mapped = key ? normalizedMap[key] : undefined;
        if (mapped && sanitizeSafeClientUrl(mapped)) {
          return `![${altText}](${mapped})`;
        }
        return fullMatch;
      }
    );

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
        content: contentWithMatchedImages,
        category,
        author,
        publishedAt,
        readTime,
        coverImage,
        imageAlt,
        ...(infographicImage ? { infographicImage, infographicAlt } : {}),
        tags,
        featured,
      },
      rawImageRef,
      matchedUploadedImage,
      rawInfographicRef,
      matchedInfographicImage,
    });
  }

  return { rows, errors };
}
