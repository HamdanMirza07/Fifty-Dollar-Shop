import { SEED_BLOGS } from '../src/data/blogs.ts';
import { getEffectiveCatalog } from './woocommerce.ts';

export const SITE_BASE_URL = 'https://www.fiftydollarshop.com';

interface SitemapEntry {
  loc: string;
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

export async function buildSitemapXml(): Promise<string> {
  const entries: SitemapEntry[] = [
    { loc: buildAbsoluteUrl('/'), changefreq: 'weekly', priority: '1.0' },
    { loc: buildAbsoluteUrl('/shop'), changefreq: 'daily', priority: '0.9' },
    { loc: buildAbsoluteUrl('/blogs'), changefreq: 'weekly', priority: '0.8' },
    { loc: buildAbsoluteUrl('/about'), changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/contact'), changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/shipping-and-returns'), changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/faq'), changefreq: 'monthly', priority: '0.7' },
    { loc: buildAbsoluteUrl('/privacy-policy'), changefreq: 'monthly', priority: '0.5' },
    { loc: buildAbsoluteUrl('/terms-and-conditions'), changefreq: 'monthly', priority: '0.5' },
    { loc: buildAbsoluteUrl('/cookie-policy'), changefreq: 'monthly', priority: '0.5' },
  ];

  const seenUrls = new Set<string>(entries.map((entry) => entry.loc));
  const pushUnique = (entry: SitemapEntry) => {
    if (!seenUrls.has(entry.loc)) {
      seenUrls.add(entry.loc);
      entries.push(entry);
    }
  };

  for (const blog of SEED_BLOGS) {
    if (blog.slug) {
      pushUnique({
        loc: buildAbsoluteUrl(`/blogs/${encodeURIComponent(blog.slug)}`),
        changefreq: 'weekly',
        priority: '0.7',
      });
    }
  }

  try {
    const catalog = await getEffectiveCatalog(false);
    for (const cat of catalog.categories) {
      if (cat.slug) {
        pushUnique({
          loc: buildAbsoluteUrl(`/category/${encodeURIComponent(cat.slug)}`),
          changefreq: 'daily',
          priority: '0.8',
        });
      }
    }
    for (const product of catalog.products) {
      if (product.slug) {
        pushUnique({
          loc: buildAbsoluteUrl(`/product/${encodeURIComponent(product.slug)}`),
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
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}
