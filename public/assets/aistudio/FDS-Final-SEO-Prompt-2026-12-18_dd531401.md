# Fifty Dollar Shop — Google SEO Prompt (Website AI)
Date: 18 Dec 2026. Target: USA only. Site: https://www.fiftydollarshop.com

Ye sab lagao aur deploy karo:

1. SEO content pack lagao: homepage, 4 categories, About, FAQ, top 15 products ke title/meta/description (pack alag diya hai). Slugs change mat karo.
2. Product schema (JSON-LD) har product page par: name, image, description, sku, brand Fifty Dollar Shop, offers price 50.00 USD, availability InStock, free shipping on all USA orders.
3. FAQ schema homepage/FAQ page par.
4. Breadcrumb schema category/product pages par.
5. robots.txt: User-agent * Allow /, User-agent Googlebot Allow /, User-agent Googlebot-Image Allow /, Sitemap https://www.fiftydollarshop.com/sitemap.xml
6. Speed: images WebP compress, lazy load, width/height set (CLS fix), hero image preload.
7. Har page unique title + meta description, canonical absolute URL, OG tags absolute image.
8. Internal links: homepage se categories, category se products, blog se products.
9. Trust badges footer/product: Secure Checkout, 30-Day Returns, Free Shipping USA.

# Fifty Dollar Shop — Merchant Center Robots Fix (Addendum)
Date: 18 Dec 2026. Ye pehle wale Google SEO Prompt ke saath lagao — asal blocker wahan nahi jahan pehle samjha tha.

## Asal masla (live check 18 Dec 2026, ~04:07 PKT)
- https://www.fiftydollarshop.com/robots.txt theek hai: `User-agent: * / Allow: /` + sitemap. Googlebot blocked nahi.
- Lekin feed ki saari 41 product images glassy-cornflowerblue-meerkat-95.hostingersite.com par hain, aur us domain ka robots.txt hai:
  ```
  User-agent: Googlebot
  Disallow: /

  User-agent: *
  Allow: /
  ```
  Isi liye Merchant Center (naya Pakistan account 5936938933, target USA) 41/41 products par "landing page and image URLs are blocked by robots.txt" keh raha hai aur 0 approved hain. Sirf fiftydollarshop.com ka robots fix karne se ye nahi khulega.

## Fix 1 — glassy WordPress site ka robots.txt
Glassy site WooCommerce backend hai, front-end redirect snippet waisa hi rakho (wp-admin / wp-json / wp-content exclude). Sirf robots.txt is tarah karo taake Google sirf product images crawl kar sake, baqi site blocked rahe:
```
User-agent: Googlebot
Allow: /wp-content/uploads/
Disallow: /

User-agent: Googlebot-Image
Allow: /wp-content/uploads/
Disallow: /

User-agent: AdsBot-Google
Allow: /wp-content/uploads/
Disallow: /

User-agent: *
Allow: /
```
WordPress mein: Settings > Reading mein "Discourage search engines" agar on hai to usi ki wajah se Googlebot Disallow aata hai — lekin woh off karne se poori glassy site index ho sakti hai, is liye upar wala robots rule lagao (SEO plugin / robots.txt editor / Code Snippets se), poora discourage off mat karo jab tak confirm na ho.
Deploy ke baad verify: https://glassy-cornflowerblue-meerkat-95.hostingersite.com/robots.txt khol kar naya content dikhna chahiye.

## Fix 2 — fiftydollarshop.com robots.txt mein AdsBot-Google bhi add karo
Pehle prompt mein Googlebot + Googlebot-Image tha, AdsBot-Google reh gaya tha jo Merchant Center khaas mangta hai:
```
User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Googlebot-Image
Allow: /

User-agent: AdsBot-Google
Allow: /

Sitemap: https://www.fiftydollarshop.com/sitemap.xml
```

## Fix 3 — Shipping din website aur Merchant Center mein ek karo
Website Shipping & Returns page par delivery 1–3 (express) / 3–5 business days likha hai, Merchant Center mein 5–8 business days set hai. Mismatch par Google policy review mein rok sakta hai. Website par bhi 5–8 business days (handling 0–1, transit 5–7) likho, free shipping sab USA orders par rakho.

## Deploy ke baad
Batao, phir Merchant Center diagnostics dobara check hoga — Google ko robots dobara parhne mein kuch waqt lag sakta hai, products phir review mein jayenge. Approval ki guarantee nahi, lekin ye blocker khatam ho jayega.
