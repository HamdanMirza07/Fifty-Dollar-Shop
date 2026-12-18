import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  keywords?: string[];
  canonicalPath?: string;
  robots?: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  preloadImage?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

const CANONICAL_SITE_ORIGIN = 'https://www.fiftydollarshop.com';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertPreloadImage(href?: string) {
  const existing = document.getElementById('route-preload-hero-image') as HTMLLinkElement | null;
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  const link = document.createElement('link');
  link.id = 'route-preload-hero-image';
  link.setAttribute('rel', 'preload');
  link.setAttribute('as', 'image');
  link.setAttribute('href', href);
  link.setAttribute('fetchpriority', 'high');
  document.head.appendChild(link);
}

export function getCanonicalOrigin(): string {
  if (typeof window === 'undefined') return CANONICAL_SITE_ORIGIN;
  if (/fiftydollarshop\.com$/i.test(window.location.hostname)) {
    return CANONICAL_SITE_ORIGIN;
  }
  return window.location.origin;
}

export function SeoHead({
  title,
  description,
  keywords = [],
  canonicalPath,
  robots = 'index, follow',
  ogType = 'website',
  ogImage = '/assets/aistudio/image_631217a8.png',
  preloadImage,
  structuredData,
}: SeoHeadProps) {
  useEffect(() => {
    document.title = title;

    const origin = getCanonicalOrigin();
    const resolvedPath = canonicalPath ?? window.location.pathname;
    const normalizedPath = resolvedPath.startsWith('/') ? resolvedPath : `/${resolvedPath}`;
    const canonicalUrl = `${origin}${normalizedPath}`;
    const resolvedImage = /^https?:\/\//i.test(ogImage)
      ? ogImage
      : `${origin}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
    const resolvedPreload = preloadImage
      ? /^https?:\/\//i.test(preloadImage)
        ? preloadImage
        : `${origin}${preloadImage.startsWith('/') ? preloadImage : `/${preloadImage}`}`
      : undefined;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    if (keywords.length > 0) {
      upsertMeta('name', 'keywords', keywords.join(', '));
    }

    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', 'Fifty Dollar Shop');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', resolvedImage);

    upsertCanonical(canonicalUrl);
    upsertPreloadImage(resolvedPreload);

    const scriptId = 'route-structured-data';
    const existing = document.getElementById(scriptId);
    if (existing) {
      existing.remove();
    }

    if (structuredData) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }
  }, [title, description, keywords, canonicalPath, robots, ogType, ogImage, preloadImage, structuredData]);

  return null;
}
