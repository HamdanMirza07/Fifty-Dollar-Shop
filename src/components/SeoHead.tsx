import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  keywords?: string[];
  canonicalPath?: string;
  robots?: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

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

export function SeoHead({
  title,
  description,
  keywords = [],
  canonicalPath,
  robots = 'index, follow',
  ogType = 'website',
  ogImage = '/assets/aistudio/image_631217a8.png',
  structuredData,
}: SeoHeadProps) {
  useEffect(() => {
    document.title = title;

    const origin = window.location.origin;
    const resolvedPath = canonicalPath ?? window.location.pathname;
    const canonicalUrl = `${origin}${resolvedPath}`;
    const resolvedImage = ogImage.startsWith('http') ? ogImage : `${origin}${ogImage}`;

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
  }, [title, description, keywords, canonicalPath, robots, ogType, ogImage, structuredData]);

  return null;
}
