# Fifty Dollar Shop — Remaining SEO Fixes Prompt (Website AI)

Fix these 3 remaining problems on fiftydollarshop.com, verify live, report what changed. Do not change prices, product data, checkout, or design.

1. /faq PAGE 404 — https://www.fiftydollarshop.com/faq returns "404 – Page Not Found" and the footer FAQ link points there. Create the /faq page with the FAQ content from the SEO content pack (shipping free USA, delivery 5-8 business days, 30-day returns, $50 flat pricing, tracking, payment), FAQPage JSON-LD schema, own meta title/description/canonical https://www.fiftydollarshop.com/faq. Footer and sitemap links must work.

2. SITEMAP INCOMPLETE — https://www.fiftydollarshop.com/sitemap.xml lists only 3 blog posts but /blogs shows 8 articles, and /faq is missing. Sitemap must auto-include every published blog URL, /faq, all product/category/static pages, with correct lastmod. Future blogs must appear automatically when published.

3. SERVER-SIDE META/CANONICAL — Blog (and product/category) pages only show correct canonical/meta after JavaScript rendering. Raw HTML shell still contains homepage title/meta and canonical https://www.fiftydollarshop.com/. Google crawler sees the shell first. Fix with SSR/prerender: initial HTML response for every blog/product/category URL must contain that page's own canonical (self-referencing), meta title, meta description, OG tags, and for blogs the full article text, without JavaScript. Existing URLs return HTTP 200, missing URLs real 404, no soft 404.

VERIFY BEFORE REPORTING DONE:
- Open /faq — loads, FAQ content + schema present.
- Open sitemap.xml — all 8+ blog URLs and /faq listed.
- curl two blog URLs and one product URL — HTTP 200, canonical equals own URL, own meta, article/product text in raw HTML.
