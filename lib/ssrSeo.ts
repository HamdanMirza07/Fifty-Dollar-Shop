import { FAQ_ITEMS } from '../src/data/faqs.ts';
import type { BlogPost } from '../src/data/blogs.ts';
import type { CategoryDefinition, Product } from '../src/data/products.ts';
import { SITE_BASE_URL } from './sitemap.ts';
import { getPublishedBlogsAsync } from './firebaseBlogs.ts';
import { getEffectiveCatalog } from './woocommerce.ts';

export interface SsrSeoResult {
  status: number;
  redirectTo?: string;
  html: string;
}

interface RouteSeoSpec {
  status: number;
  title: string;
  description: string;
  canonicalPath: string;
  keywords?: string[];
  robots?: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
  bodyHtml: string;
}

const DEFAULT_OG_IMAGE = `${SITE_BASE_URL}/assets/aistudio/image_631217a8.png`;

const REDIRECT_MAP: Record<string, string> = {
  '/faqs': '/faq',
  '/privacy': '/privacy-policy',
  '/terms': '/terms-and-conditions',
  '/terms-of-service': '/terms-and-conditions',
  '/cookies': '/cookie-policy',
  '/shipping-returns': '/shipping-and-returns',
  '/shipping-policy': '/shipping-and-returns',
  '/return-policy': '/shipping-and-returns',
  '/returns-policy': '/shipping-and-returns',
  '/refund-policy': '/shipping-and-returns',
  '/shipping': '/shipping-and-returns',
  '/returns': '/shipping-and-returns',
  '/category': '/shop',
  '/showcase': '/',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function toAbsoluteUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return DEFAULT_OG_IMAGE;
  const trimmed = rawUrl.trim();
  if (!trimmed) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${SITE_BASE_URL}${trimmed}`;
  return DEFAULT_OG_IMAGE;
}

function normalizePathname(rawPathname: string): string {
  const withoutQuery = (rawPathname || '/').split('?')[0].split('#')[0];
  let decoded = withoutQuery;
  try {
    decoded = decodeURIComponent(withoutQuery);
  } catch {
    decoded = withoutQuery;
  }
  const withLeadingSlash = decoded.startsWith('/') ? decoded : `/${decoded}`;
  if (withLeadingSlash.length > 1) {
    return withLeadingSlash.replace(/\/+$/, '');
  }
  return '/';
}

function safeDateIso(input?: string): string | undefined {
  if (!input) return undefined;
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

function buildBlogBodyHtml(post: BlogPost): string {
  const blocks = post.content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const hasInlineInfographic =
    Boolean(post.infographicImage) && post.content.includes(post.infographicImage ?? '');
  const insertInfographicAfter =
    !hasInlineInfographic && post.infographicImage
      ? Math.min(Math.max(1, Math.floor(blocks.length / 2)), Math.max(0, blocks.length - 1))
      : -1;

  const infographicHtml = post.infographicImage
    ? `<figure style="margin:1.5rem 0"><img src="${escapeHtml(
        toAbsoluteUrl(post.infographicImage)
      )}" alt="${escapeHtml(
        post.infographicAlt || `${post.title} infographic`
      )}" style="max-width:100%;height:auto;border-radius:1rem" /><figcaption style="font-size:0.875rem;color:#64748b;text-align:center;margin-top:0.5rem">${escapeHtml(
        post.infographicAlt || `${post.title} infographic`
      )}</figcaption></figure>`
    : '';

  const renderedBlocks = blocks
    .map((block, index) => {
      const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block);
      let chunk: string;
      if (imgMatch) {
        const alt = imgMatch[1].trim() || post.title;
        const src = toAbsoluteUrl(imgMatch[2].trim());
        chunk = `<figure style="margin:1.5rem 0"><img src="${escapeHtml(
          src
        )}" alt="${escapeHtml(alt)}" style="max-width:100%;height:auto;border-radius:1rem" /></figure>`;
      } else if (block.startsWith('## ')) {
        chunk = `<h2>${escapeHtml(block.replace(/^##\s+/, ''))}</h2>`;
      } else if (block.startsWith('### ')) {
        chunk = `<h3>${escapeHtml(block.replace(/^###\s+/, ''))}</h3>`;
      } else {
        chunk = `<p>${escapeHtml(block)}</p>`;
      }
      return index === insertInfographicAfter ? `${chunk}\n${infographicHtml}` : chunk;
    })
    .join('\n');

  const cover = escapeHtml(toAbsoluteUrl(post.coverImage));
  const tagsHtml =
    post.tags.length > 0
      ? `<p>Topics: ${post.tags.map((t) => escapeHtml(t)).join(', ')}</p>`
      : '';

  return `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blogs">Blogs</a> / <span>${escapeHtml(post.title)}</span></nav>
  <article>
    <header>
      <p>${escapeHtml(post.category)} &middot; ${escapeHtml(post.publishedAt)} &middot; ${escapeHtml(post.readTime)} &middot; By ${escapeHtml(post.author)}</p>
      <h1>${escapeHtml(post.title)}</h1>
      <p>${escapeHtml(post.excerpt)}</p>
    </header>
    <img src="${cover}" alt="${escapeHtml(post.imageAlt || post.title)}" style="max-width:100%;height:auto;border-radius:1rem;margin:1rem 0" />
    ${renderedBlocks}
    <footer>
      ${tagsHtml}
      <p><a href="/blogs">All Studio Blogs</a> &middot; <a href="/shop">Shop All $50 Gifts</a></p>
    </footer>
  </article>
</main>`;
}

function buildProductBodyHtml(product: Product): string {
  const image = escapeHtml(toAbsoluteUrl(product.image));
  const specsHtml =
    product.specs.length > 0
      ? `<dl>${product.specs
          .map((s) => `<dt>${escapeHtml(s.label)}</dt><dd>${escapeHtml(s.value)}</dd>`)
          .join('')}</dl>`
      : '';
  const highlightsHtml =
    product.highlights.length > 0
      ? `<ul>${product.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
      : '';
  const primaryCatSlug = product.categorySlugs?.[0] ?? '';
  const catLink = primaryCatSlug
    ? `<a href="/category/${escapeHtml(encodeURIComponent(primaryCatSlug))}">${escapeHtml(product.category)}</a>`
    : `<a href="/shop">${escapeHtml(product.category)}</a>`;

  return `<main class="ssr-fallback" style="max-width:64rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / ${catLink} / <span>${escapeHtml(product.name)}</span></nav>
  <article>
    <h1>${escapeHtml(product.name)}</h1>
    <p><strong>$${product.price.toFixed(2)} Flat</strong> &middot; Free Shipping USA (5–8 business days: 0–1 handling, 5–7 transit) &middot; 30-Day Returns</p>
    <img src="${image}" alt="${escapeHtml(product.imageAlt || product.name)}" style="max-width:100%;height:auto;border-radius:1rem;margin:1rem 0" />
    <p>${escapeHtml(product.tagline)}</p>
    <p>${escapeHtml(product.description)}</p>
    ${highlightsHtml}
    ${specsHtml}
    <p><a href="/shop">Browse All $50 Gifts</a> &middot; <a href="/faq">FAQ</a></p>
  </article>
</main>`;
}

function buildCategoryBodyHtml(category: CategoryDefinition, products: Product[]): string {
  const listHtml =
    products.length > 0
      ? `<ul>${products
          .slice(0, 48)
          .map(
            (p) =>
              `<li><a href="/product/${escapeHtml(encodeURIComponent(p.slug))}">${escapeHtml(p.name)} — $${p.price.toFixed(2)} Flat</a></li>`
          )
          .join('')}</ul>`
      : '<p>Curated gifts priced strictly at $50 flat with free USA shipping.</p>';

  return `<main class="ssr-fallback" style="max-width:64rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / <span>${escapeHtml(category.label)}</span></nav>
  <section>
    <h1>${escapeHtml(category.heroTitle ?? category.label)}</h1>
    <p>${escapeHtml(category.headline)}</p>
    <p>${escapeHtml(category.description)}</p>
    <p>Every item in ${escapeHtml(category.label)} is $50.00 flat with free USA shipping (5–8 business days delivery) and 30-day returns.</p>
    ${listHtml}
  </section>
</main>`;
}

function buildFaqBodyHtml(): string {
  const itemsHtml = FAQ_ITEMS.map(
    (item) =>
      `<section style="margin-bottom:1.25rem"><h2>${escapeHtml(item.question)}</h2><p>${escapeHtml(item.answer)}</p></section>`
  ).join('\n');

  return `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>FAQ</span></nav>
  <h1>Frequently Asked Questions</h1>
  <p>Clear answers about $50 flat pricing, free US shipping, delivery timelines, order tracking, payments, and 30-day returns.</p>
  ${itemsHtml}
  <p>Still have a question? Email <a href="mailto:support@fiftydollarshop.com">support@fiftydollarshop.com</a> or visit <a href="/contact">Contact Support</a>.</p>
</main>`;
}

function buildBlogsIndexBodyHtml(blogs: BlogPost[]): string {
  const listHtml = blogs
    .map(
      (b) =>
        `<article style="margin-bottom:1.5rem"><h2><a href="/blogs/${escapeHtml(encodeURIComponent(b.slug))}">${escapeHtml(b.title)}</a></h2><p>${escapeHtml(b.category)} &middot; ${escapeHtml(b.publishedAt)} &middot; ${escapeHtml(b.readTime)}</p><p>${escapeHtml(b.excerpt)}</p></article>`
    )
    .join('\n');

  return `<main class="ssr-fallback" style="max-width:64rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Blogs</span></nav>
  <h1>Stories, Craft Notes &amp; Gift Guides</h1>
  <p>Behind-the-scenes workshop dispatches, material breakdowns, and thoughtful pairing guides for everyday objects built at $50 flat.</p>
  ${listHtml}
</main>`;
}

function buildNotFoundSpec(pathname: string, label = 'Page'): RouteSeoSpec {
  return {
    status: 404,
    title: `${label} Not Found – Fifty Dollar Shop`,
    description: 'The requested page could not be found on Fifty Dollar Shop.',
    canonicalPath: pathname,
    robots: 'noindex, follow',
    bodyHtml: `<main class="ssr-fallback" style="max-width:48rem;margin:0 auto;padding:4rem 1rem;text-align:center;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <h1>404 – ${escapeHtml(label)} Not Found</h1>
  <p>We could not find the page you requested. Browse our $50 flat curated gifts or read our journal.</p>
  <p><a href="/">Home</a> &middot; <a href="/shop">Shop All $50 Gifts</a> &middot; <a href="/blogs">Blogs</a> &middot; <a href="/faq">FAQ</a></p>
</main>`,
  };
}

async function resolveRouteSeo(pathname: string): Promise<RouteSeoSpec> {
  if (pathname === '/') {
    return {
      status: 200,
      title: 'Best Gifts for $50 | $50 Gift Ideas for Her, Him & Home – Fifty Dollar Shop',
      description:
        'Shop $50 gift ideas that look and feel worth more — cozy throws, party outfits, wellness gifts and home decor. Everything $50 flat with free shipping across the USA.',
      canonicalPath: '/',
      keywords: [
        'best gifts for $50',
        '$50 gift ideas',
        'Fifty Dollar Shop',
        '$50 flat gifts',
        'free USA shipping',
      ],
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: 'Fifty Dollar Shop',
        url: `${SITE_BASE_URL}/`,
        description:
          'Curated gifts, home comforts, and seasonal releases priced strictly at $50 flat with free USA shipping.',
        priceRange: '$50',
        currenciesAccepted: 'USD',
        paymentAccepted: 'Credit Card, Debit Card, Apple Pay, Google Pay, Stripe',
        logo: DEFAULT_OG_IMAGE,
      },
      bodyHtml: `<main class="ssr-fallback" style="max-width:64rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <h1>Gifts That Feel Worth More. Everything Just $50.</h1>
  <p>Shop $50 gift ideas for her, him, and home — cozy throws, party outfits, wellness gadgets, and seasonal decor. Free USA shipping (5–8 business days delivery) and 30-day returns on every order.</p>
  <nav><a href="/shop">Shop All $50 Gifts</a> &middot; <a href="/blogs">Blogs</a> &middot; <a href="/faq">FAQ</a> &middot; <a href="/shipping-and-returns">Shipping &amp; Returns</a> &middot; <a href="/about">About</a> &middot; <a href="/contact">Contact</a></nav>
</main>`,
    };
  }

  if (pathname === '/faq') {
    return {
      status: 200,
      title: 'FAQ | $50 Flat Pricing, Shipping & Returns – Fifty Dollar Shop',
      description:
        'Answers about Fifty Dollar Shop: $50 flat pricing, free shipping on all USA orders, 5–8 business day delivery (0–1 handling, 5–7 transit), order tracking, Stripe payment methods, and 30-day returns.',
      canonicalPath: '/faq',
      keywords: [
        'Fifty Dollar Shop FAQ',
        '$50 flat pricing',
        'free US shipping',
        'order tracking',
        'payment methods',
        '30-day returns',
      ],
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${SITE_BASE_URL}/faq` },
          ],
        },
      ],
      bodyHtml: buildFaqBodyHtml(),
    };
  }

  if (pathname === '/blogs') {
    const { blogs } = await getPublishedBlogsAsync();
    return {
      status: 200,
      title: 'Blogs & Studio Journal – Fifty Dollar Shop',
      description:
        'Read material breakdowns, workshop stories, gift guides, and design notes from Fifty Dollar Shop.',
      canonicalPath: '/blogs',
      keywords: ['Fifty Dollar Shop blog', 'design journal', 'gift guides', '$50 flat'],
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Fifty Dollar Shop Journal',
        url: `${SITE_BASE_URL}/blogs`,
        description:
          'Studio essays, material deep-dives, gift guides, and workshop dispatches from Fifty Dollar Shop.',
        blogPost: blogs.slice(0, 20).map((b) => ({
          '@type': 'BlogPosting',
          headline: b.title,
          description: b.excerpt,
          url: `${SITE_BASE_URL}/blogs/${encodeURIComponent(b.slug)}`,
          author: { '@type': 'Organization', name: b.author },
          datePublished: safeDateIso(b.publishedAt) ?? b.publishedAt,
        })),
      },
      bodyHtml: buildBlogsIndexBodyHtml(blogs),
    };
  }

  if (pathname.startsWith('/blogs/')) {
    const slug = pathname.slice('/blogs/'.length).trim().toLowerCase();
    const { blogs } = await getPublishedBlogsAsync();
    const post = blogs.find((b) => b.slug.toLowerCase() === slug);
    if (!post) {
      return buildNotFoundSpec(pathname, 'Article');
    }
    const canonicalPath = `/blogs/${encodeURIComponent(post.slug)}`;
    const canonicalUrl = `${SITE_BASE_URL}${canonicalPath}`;
    const publishedIso = safeDateIso(post.publishedAt) ?? post.publishedAt;
    const modifiedIso = safeDateIso(post.updatedAt) ?? publishedIso;

    return {
      status: 200,
      title: `${post.title} – Fifty Dollar Shop Journal`,
      description: post.excerpt,
      canonicalPath,
      keywords: post.tags,
      ogType: 'article',
      ogImage: toAbsoluteUrl(post.coverImage),
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          image: toAbsoluteUrl(post.coverImage),
          author: { '@type': 'Organization', name: post.author },
          publisher: {
            '@type': 'Organization',
            name: 'Fifty Dollar Shop',
            logo: { '@type': 'ImageObject', url: DEFAULT_OG_IMAGE },
          },
          datePublished: publishedIso,
          dateModified: modifiedIso,
          articleSection: post.category,
          mainEntityOfPage: canonicalUrl,
          url: canonicalUrl,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${SITE_BASE_URL}/blogs` },
            { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
          ],
        },
      ],
      bodyHtml: buildBlogBodyHtml(post),
    };
  }

  if (pathname === '/shop') {
    let productLinks = '';
    try {
      const catalog = await getEffectiveCatalog(false);
      productLinks = catalog.products
        .slice(0, 60)
        .map(
          (p) =>
            `<li><a href="/product/${escapeHtml(encodeURIComponent(p.slug))}">${escapeHtml(p.name)} — $${p.price.toFixed(2)} Flat</a></li>`
        )
        .join('');
    } catch {
      productLinks = '';
    }
    return {
      status: 200,
      title: 'Shop All $50 Flat Gifts & Seasonal Finds – Fifty Dollar Shop',
      description:
        'Browse every curated gift, cozy home upgrade, wellness essential, and seasonal release at Fifty Dollar Shop. Everything $50 flat with free shipping across the USA.',
      canonicalPath: '/shop',
      keywords: ['shop $50 gifts', 'Fifty Dollar Shop catalog', 'free US shipping'],
      bodyHtml: `<main class="ssr-fallback" style="max-width:64rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a">
  <h1>Shop All $50 Flat Gifts</h1>
  <p>Every product is $50.00 flat with free shipping across the USA (5–8 business days delivery) and 30-day returns.</p>
  ${productLinks ? `<ul>${productLinks}</ul>` : ''}
</main>`,
    };
  }

  if (pathname.startsWith('/category/')) {
    const slug = pathname.slice('/category/'.length).trim().toLowerCase();
    try {
      const catalog = await getEffectiveCatalog(false);
      const category = catalog.categories.find(
        (c) => c.slug.toLowerCase() === slug || c.id.toLowerCase() === slug
      );
      if (!category) {
        return buildNotFoundSpec(pathname, 'Category');
      }
      const catProducts = catalog.products.filter(
        (p) =>
          p.categorySlugs?.some((s) => s.toLowerCase() === category.slug.toLowerCase()) ||
          p.categories?.some((n) => n.toLowerCase() === category.label.toLowerCase()) ||
          p.category.toLowerCase() === category.label.toLowerCase()
      );
      const canonicalPath = `/category/${encodeURIComponent(category.slug)}`;
      const canonicalUrl = `${SITE_BASE_URL}${canonicalPath}`;
      const title = category.seoTitle ?? `${category.label} ($50 Flat) – Fifty Dollar Shop`;
      const description =
        category.seoDescription ??
        category.description ??
        `Shop ${category.label} at Fifty Dollar Shop. Everything is $50 flat with free shipping across the USA.`;

      return {
        status: 200,
        title,
        description,
        canonicalPath,
        ogImage: toAbsoluteUrl(category.image),
        structuredData: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: title,
            description,
            url: canonicalUrl,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_BASE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_BASE_URL}/shop` },
              { '@type': 'ListItem', position: 3, name: category.label, item: canonicalUrl },
            ],
          },
        ],
        bodyHtml: buildCategoryBodyHtml(category, catProducts),
      };
    } catch {
      return buildNotFoundSpec(pathname, 'Category');
    }
  }

  if (pathname.startsWith('/product/')) {
    const slug = pathname.slice('/product/'.length).trim().toLowerCase();
    try {
      const catalog = await getEffectiveCatalog(false);
      const product = catalog.products.find(
        (p) => p.slug.toLowerCase() === slug || p.id.toLowerCase() === slug
      );
      if (!product) {
        return buildNotFoundSpec(pathname, 'Product');
      }
      const canonicalPath = `/product/${encodeURIComponent(product.slug)}`;
      const canonicalUrl = `${SITE_BASE_URL}${canonicalPath}`;
      const imageUrl = toAbsoluteUrl(product.image);
      const primaryCatSlug = product.categorySlugs?.[0];
      const breadcrumbs: Array<Record<string, unknown>> = [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_BASE_URL}/` },
      ];
      if (primaryCatSlug) {
        breadcrumbs.push({
          '@type': 'ListItem',
          position: 2,
          name: product.category,
          item: `${SITE_BASE_URL}/category/${encodeURIComponent(primaryCatSlug)}`,
        });
        breadcrumbs.push({
          '@type': 'ListItem',
          position: 3,
          name: product.name,
          item: canonicalUrl,
        });
      } else {
        breadcrumbs.push({
          '@type': 'ListItem',
          position: 2,
          name: 'Shop',
          item: `${SITE_BASE_URL}/shop`,
        });
        breadcrumbs.push({
          '@type': 'ListItem',
          position: 3,
          name: product.name,
          item: canonicalUrl,
        });
      }

      return {
        status: 200,
        title: product.seoTitle || `${product.name} – $50 Flat | Fifty Dollar Shop`,
        description: product.seoDescription || product.tagline || product.description.slice(0, 160),
        canonicalPath,
        keywords: product.seoKeywords,
        ogType: 'product',
        ogImage: imageUrl,
        structuredData: [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: product.seoDescription || product.tagline,
            image: [imageUrl, ...(product.galleryImages ?? []).slice(0, 4).map(toAbsoluteUrl)],
            sku: product.sku,
            brand: { '@type': 'Brand', name: 'Fifty Dollar Shop' },
            offers: {
              '@type': 'Offer',
              url: canonicalUrl,
              priceCurrency: 'USD',
              price: product.price.toFixed(2),
              availability: 'https://schema.org/InStock',
              itemCondition: 'https://schema.org/NewCondition',
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                  '@type': 'MonetaryAmount',
                  value: '0.00',
                  currency: 'USD',
                },
                shippingDestination: {
                  '@type': 'DefinedRegion',
                  addressCountry: 'US',
                },
                deliveryTime: {
                  '@type': 'ShippingDeliveryTime',
                  handlingTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 0,
                    maxValue: 1,
                    unitCode: 'DAY',
                  },
                  transitTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 5,
                    maxValue: 7,
                    unitCode: 'DAY',
                  },
                },
              },
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbs,
          },
        ],
        bodyHtml: buildProductBodyHtml(product),
      };
    } catch {
      return buildNotFoundSpec(pathname, 'Product');
    }
  }

  const staticPages: Record<string, RouteSeoSpec> = {
    '/about': {
      status: 200,
      title: 'About Fifty Dollar Shop | Everything $50 Flat, Shipped Across the USA',
      description:
        'Learn how Fifty Dollar Shop curates practical, gift-worthy products at one honest $50 flat price with free USA shipping and 30-day returns.',
      canonicalPath: '/about',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>About Fifty Dollar Shop</h1><p>Every product is $50 flat with free shipping across the USA (5–8 business days delivery) and a 30-day return window.</p></main>`,
    },
    '/contact': {
      status: 200,
      title: 'Contact Us & Customer Care – Fifty Dollar Shop',
      description:
        'Contact Fifty Dollar Shop customer support at support@fiftydollarshop.com for order tracking, returns, and product questions.',
      canonicalPath: '/contact',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Contact Us</h1><p>Email support@fiftydollarshop.com Monday through Saturday, 09:00 – 19:00 EST.</p></main>`,
    },
    '/shipping-and-returns': {
      status: 200,
      title: 'Shipping & Returns – Fifty Dollar Shop',
      description:
        'Every product is $50 flat with free shipping across the USA. Orders ship in 0–1 business days (handling) with 5–7 business days transit for a 5–8 business day total delivery, plus a 30-day return window.',
      canonicalPath: '/shipping-and-returns',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Shipping &amp; Returns</h1><p>Free USA shipping on every order. 0–1 business days handling and 5–7 business days transit (5–8 business days total delivery), plus 30-day returns.</p></main>`,
    },
    '/privacy-policy': {
      status: 200,
      title: 'Privacy Policy – Fifty Dollar Shop',
      description:
        'Read how Fifty Dollar Shop protects customer information used solely to fulfill and support your orders.',
      canonicalPath: '/privacy-policy',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Privacy Policy</h1><p>We collect only the information required to process, dispatch, and support your $50.00 orders.</p></main>`,
    },
    '/terms-and-conditions': {
      status: 200,
      title: 'Terms & Conditions – Fifty Dollar Shop',
      description:
        'Clear, plain-language terms governing your use of Fifty Dollar Shop, $50.00 flat pricing, Stripe payments, free USA shipping, and returns.',
      canonicalPath: '/terms-and-conditions',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Terms &amp; Conditions</h1><p>Plain-language terms for Fifty Dollar Shop orders, $50.00 flat pricing, free USA shipping, and 30-day returns.</p></main>`,
    },
    '/cookie-policy': {
      status: 200,
      title: 'Cookie Policy – Fifty Dollar Shop',
      description:
        'Learn how Fifty Dollar Shop uses minimal cookies and browser storage for shopping bag and checkout functionality.',
      canonicalPath: '/cookie-policy',
      bodyHtml: `<main class="ssr-fallback" style="max-width:56rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Cookie Policy</h1><p>Minimal cookies and local storage strictly for your bag, wishlist, and checkout preferences.</p></main>`,
    },
    '/checkout': {
      status: 200,
      title: 'Checkout – Fifty Dollar Shop',
      description: 'Complete your Fifty Dollar Shop order securely with free USA shipping.',
      canonicalPath: '/checkout',
      robots: 'noindex, follow',
      bodyHtml: `<main class="ssr-fallback" style="max-width:48rem;margin:0 auto;padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0f172a"><h1>Secure Checkout</h1><p>Encrypted Stripe Checkout with free shipping on all USA orders.</p></main>`,
    },
    '/admin': {
      status: 200,
      title: 'Admin – Fifty Dollar Shop',
      description: 'Store administration.',
      canonicalPath: '/admin',
      robots: 'noindex, nofollow',
      bodyHtml: `<main class="ssr-fallback" style="padding:2rem 1rem;font-family:'Plus Jakarta Sans',system-ui,sans-serif"><h1>Fifty Dollar Shop Admin</h1></main>`,
    },
  };

  if (staticPages[pathname]) {
    return staticPages[pathname];
  }

  return buildNotFoundSpec(pathname, 'Page');
}

function replaceMetaByName(html: string, name: string, content: string): string {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(`<meta\\s+[^>]*name=["']${name}["'][^>]*>`, 'i');
  const tag = `<meta name="${name}" content="${escaped}" />`;
  if (pattern.test(html)) {
    return html.replace(pattern, () => tag);
  }
  return html.replace(/<\/head>/i, () => `    ${tag}\n  </head>`);
}

function replaceMetaByProperty(html: string, property: string, content: string): string {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(`<meta\\s+[^>]*property=["']${property}["'][^>]*>`, 'i');
  const tag = `<meta property="${property}" content="${escaped}" />`;
  if (pattern.test(html)) {
    return html.replace(pattern, () => tag);
  }
  return html.replace(/<\/head>/i, () => `    ${tag}\n  </head>`);
}

function replaceCanonical(html: string, href: string): string {
  const escaped = escapeHtml(href);
  const pattern = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i;
  const tag = `<link rel="canonical" href="${escaped}" />`;
  if (pattern.test(html)) {
    return html.replace(pattern, () => tag);
  }
  return html.replace(/<\/head>/i, () => `    ${tag}\n  </head>`);
}

const DEFAULT_UMAMI_SCRIPT_URL = 'https://cloud.umami.is/script.js';
const UMAMI_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanUmamiEnv(raw?: string): string {
  return (raw ?? '').trim().replace(/^['"]|['"]$/g, '').trim();
}

function injectUmamiScript(html: string, pathname: string): string {
  if (pathname === '/admin') return html;
  if (html.includes('id="umami-analytics-script"') || /data-website-id=/i.test(html)) {
    return html;
  }
  const websiteId =
    cleanUmamiEnv(process.env.UMAMI_WEBSITE_ID) ||
    cleanUmamiEnv(process.env.VITE_UMAMI_WEBSITE_ID);
  if (!UMAMI_UUID_PATTERN.test(websiteId)) {
    return html;
  }
  let scriptUrl = DEFAULT_UMAMI_SCRIPT_URL;
  const candidate =
    cleanUmamiEnv(process.env.UMAMI_SCRIPT_URL) ||
    cleanUmamiEnv(process.env.VITE_UMAMI_SCRIPT_URL);
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:') {
        scriptUrl = parsed.toString();
      }
    } catch {
      scriptUrl = DEFAULT_UMAMI_SCRIPT_URL;
    }
  }
  const tag = `<script id="umami-analytics-script" defer src="${escapeHtml(scriptUrl)}" data-website-id="${escapeHtml(websiteId)}" data-do-not-track="true"></script>`;
  return html.replace(/<\/head>/i, () => `    ${tag}\n  </head>`);
}

export async function renderSeoHtml(templateHtml: string, rawPathname: string): Promise<SsrSeoResult> {
  const pathname = normalizePathname(rawPathname);

  if (REDIRECT_MAP[pathname]) {
    return {
      status: 301,
      redirectTo: REDIRECT_MAP[pathname],
      html: '',
    };
  }

  const spec = await resolveRouteSeo(pathname);
  const canonicalUrl =
    spec.canonicalPath === '/'
      ? `${SITE_BASE_URL}/`
      : `${SITE_BASE_URL}${spec.canonicalPath}`;
  const ogImage = toAbsoluteUrl(spec.ogImage);
  const ogType = spec.ogType ?? 'website';
  const robots = spec.robots ?? 'index, follow';

  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(spec.title)}</title>`);
  html = replaceMetaByName(html, 'description', spec.description);
  html = replaceMetaByName(html, 'robots', robots);
  if (spec.keywords && spec.keywords.length > 0) {
    html = replaceMetaByName(html, 'keywords', spec.keywords.join(', '));
  }

  html = replaceCanonical(html, canonicalUrl);
  html = replaceMetaByProperty(html, 'og:type', ogType);
  html = replaceMetaByProperty(html, 'og:site_name', 'Fifty Dollar Shop');
  html = replaceMetaByProperty(html, 'og:title', spec.title);
  html = replaceMetaByProperty(html, 'og:description', spec.description);
  html = replaceMetaByProperty(html, 'og:url', canonicalUrl);
  html = replaceMetaByProperty(html, 'og:image', ogImage);

  html = replaceMetaByName(html, 'twitter:card', 'summary_large_image');
  html = replaceMetaByName(html, 'twitter:title', spec.title);
  html = replaceMetaByName(html, 'twitter:description', spec.description);
  html = replaceMetaByName(html, 'twitter:image', ogImage);

  // Inject Umami Cloud analytics alongside GA4 (without removing GA4 or GSC verification)
  html = injectUmamiScript(html, pathname);

  // Replace base JSON-LD with route-specific structured data (reused by SeoHead on client nav)
  const ldScriptPattern = /<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i;
  if (spec.structuredData) {
    const scriptTag = `<script id="route-structured-data" type="application/ld+json">${safeJsonLd(spec.structuredData)}</script>`;
    if (ldScriptPattern.test(html)) {
      html = html.replace(ldScriptPattern, () => scriptTag);
    } else {
      html = html.replace(/<\/head>/i, () => `    ${scriptTag}\n  </head>`);
    }
  } else if (spec.status === 404 && ldScriptPattern.test(html)) {
    html = html.replace(ldScriptPattern, () => '');
  }

  // Inject semantic HTML inside #root so non-JS crawlers see real content immediately
  const rootPattern = /<div\s+id=["']root["']>\s*<\/div>/i;
  if (rootPattern.test(html)) {
    html = html.replace(rootPattern, () => `<div id="root">${spec.bodyHtml}</div>`);
  }

  return {
    status: spec.status,
    html,
  };
}
