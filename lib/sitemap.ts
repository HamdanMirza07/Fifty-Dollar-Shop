import { getPublishedBlogsAsync } from './firebaseBlogs.ts';
import { getEffectiveCatalog } from './woocommerce.ts';

export const SITE_BASE_URL = 'https://www.fiftydollarshop.com';

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAbsoluteUrl(pathname: string): string {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return cleanPath === '/' ? `${SITE_BASE_URL}/` : `${SITE_BASE_URL}${cleanPath}`;
}

function formatLastMod(input?: string | number | Date): string {
  if (input !== undefined && input !== null && input !== '') {
    const parsed = input instanceof Date ? input : new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

export async function buildSitemapXml(): Promise<string> {
  const today = formatLastMod();

  const entries: SitemapEntry[] = [
    { loc: buildAbsoluteUrl('/'), lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: buildAbsoluteUrl('/shop'), lastmod: today, changefreq: 'daily', priority: '0.9' },
    { loc: buildAbsoluteUrl('/blogs'), lastmod: today, changefreq: 'daily', priority: '0.8' },
    { loc: buildAbsoluteUrl('/faq'), lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/about'), lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/contact'), lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/shipping-and-returns'), lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/privacy-policy'), lastmod: today, changefreq: 'monthly', priority: '0.5' },
    { loc: buildAbsoluteUrl('/terms-and-conditions'), lastmod: today, changefreq: 'monthly', priority: '0.5' },
    { loc: buildAbsoluteUrl('/cookie-policy'), lastmod: today, changefreq: 'monthly', priority: '0.5' },
  ];

  const seenUrls = new Set<string>(entries.map((entry) => entry.loc));
  const pushUnique = (entry: SitemapEntry) => {
    if (!seenUrls.has(entry.loc)) {
      seenUrls.add(entry.loc);
      entries.push(entry);
    }
  };

  // Every published blog post from Firestore (with server-store fallback)
  const { blogs } = await getPublishedBlogsAsync();
  for (const blog of blogs) {
    if (blog.slug) {
      pushUnique({
        loc: buildAbsoluteUrl(`/blogs/${encodeURIComponent(blog.slug)}`),
        lastmod: formatLastMod(blog.updatedAt ?? blog.publishedAt),
        changefreq: 'weekly',
        priority: '0.7',
      });
    }
  }

  try {
    const catalog = await getEffectiveCatalog(false);
    const catalogDate = formatLastMod(catalog.fetchedAt || Date.now());
    for (const cat of catalog.categories) {
      if (cat.slug) {
        pushUnique({
          loc: buildAbsoluteUrl(`/category/${encodeURIComponent(cat.slug)}`),
          lastmod: catalogDate,
          changefreq: 'daily',
          priority: '0.8',
        });
      }
    }
    for (const product of catalog.products) {
      if (product.slug) {
        pushUnique({
          loc: buildAbsoluteUrl(`/product/${encodeURIComponent(product.slug)}`),
          lastmod: catalogDate,
          changefreq: 'daily',
          priority: '0.8',
        });
      }
    }
  } catch (err) {
    console.warn(
      '[sitemap] Unable to load live WooCommerce catalog for sitemap:',
      err instanceof Error ? err.message : 'Unknown error'
    );
  }

  const urlsXml = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}
