import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Quote,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { ProductImage } from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { productBelongsToCategory, useStore } from '../context/StoreContext';
import { PageTransition, RevealBlock, STUDIO_EASE } from '../components/MotionPrimitives';

const MILESTONES = [
  {
    year: '2024',
    title: 'The Flat-Price Rule',
    summary:
      'Started Fifty Dollar Shop with one simple promise: remove confusing price tiers and price every product at $50.00 flat.',
  },
  {
    year: '2025',
    title: 'Direct Supplier Partnerships',
    summary:
      'Partnered directly with manufacturers across cozy home textiles, seasonal decor, heated winter apparel, and daily wellness gadgets.',
  },
  {
    year: '2026',
    title: 'Curated $50 Collections',
    summary:
      'Organized the catalog across Merry Christmas, New Year 2027, Curated Gifts, and New Arrivals—each backed by live inventory.',
  },
  {
    year: '2027',
    title: 'Fast US Dispatch & Stripe Checkout',
    summary:
      'Upgraded checkout with encrypted Stripe card payments and 100% free shipping on every order.',
  },
];

const STUDIO_FAQS = [
  {
    id: 'how-fifty',
    question: 'Why is everything $50?',
    answer:
      'Because one honest price beats twenty confusing ones. We pick products that are genuinely worth $50, so you never pay for fake discounts or inflated markups.',
  },
  {
    id: 'shipping',
    question: 'How much is shipping?',
    answer:
      'Shipping is 100% free anywhere in the USA on every order — no minimum purchase required.',
  },
  {
    id: 'delivery',
    question: 'How long does delivery take?',
    answer:
      'Orders arrive within 5–8 business days across the USA (0–1 business days handling and 5–7 business days transit).',
  },
  {
    id: 'returns',
    question: 'Can I return an item?',
    answer:
      'Yes — 30 days from delivery, in original condition, for a refund. Email support@fiftydollarshop.com to start a return.',
  },
  {
    id: 'gift-exchange',
    question: 'Is this a good gift for a $50-limit exchange?',
    answer:
      'Yes. Every product is exactly $50 flat, which fits white elephant and Secret Santa limits without going over.',
  },
];

export function AboutPage() {
  const { formatPrice } = useCart();
  const { products, categories } = useStore();
  const [selectedProdId, setSelectedProdId] = useState(
    () => products[0]?.id ?? ''
  );
  const [openFaqId, setOpenFaqId] = useState<string>(STUDIO_FAQS[0].id);

  const featuredByCategory = useMemo(() => {
    const picks: Array<{ categoryLabel: string; product: (typeof products)[number] }> = [];
    const seenIds = new Set<string>();
    for (const cat of categories) {
      const match =
        products.find((p) => !seenIds.has(p.id) && productBelongsToCategory(p, cat.id)) ??
        products.find((p) => productBelongsToCategory(p, cat.id));
      if (match) {
        seenIds.add(match.id);
        picks.push({ categoryLabel: cat.label, product: match });
      }
    }
    return picks;
  }, [categories, products]);

  const inspectedProduct = useMemo(
    () =>
      products.find((p) => p.id === selectedProdId) ??
      featuredByCategory[0]?.product ??
      products[0],
    [products, selectedProdId, featuredByCategory]
  );

  const montageProducts = useMemo(() => {
    const picks = featuredByCategory.map((entry) => entry.product).slice(0, 4);
    return picks.length >= 2 ? picks : products.slice(0, 4);
  }, [featuredByCategory, products]);

  const featuredQuotes = useMemo(
    () =>
      products
        .filter((prod) => prod.reviewCount > 0 && prod.reviews.length > 0)
        .slice(0, 3)
        .map((prod) => ({
          ...prod.reviews[0],
          productName: prod.name,
          category: prod.category,
          slug: prod.slug,
        })),
    [products]
  );

  const aboutStructuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About Fifty Dollar Shop',
      description:
        'Learn how Fifty Dollar Shop simplifies online gifting by offering seasonal decor, cozy home textiles, wellness gear, and gift sets at one $50 flat price.',
    }),
    []
  );

  return (
    <PageTransition>
      <SeoHead
        title="About Fifty Dollar Shop | Everything $50 Flat, Shipped Across the USA"
        description="Fifty Dollar Shop sells one thing: honest value at $50 flat. Cozy, party and wellness gifts shipped free across the USA."
        keywords={[
          'About Fifty Dollar Shop',
          'fifty dollar gifts',
          '$50 flat price store',
          'home decor and gifts $50',
        ]}
        canonicalPath="/about"
        structuredData={aboutStructuredData}
      />

      {/* Section 1: Royal Blue Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#021B4D]/20 bg-gradient-to-br from-[#021847] via-[#04368A] to-[#0047B3] pt-24 pb-12 text-white lg:pt-28 lg:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,194,14,0.14)_0%,transparent_58%)]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Story Proposition */}
            <div className="lg:col-span-6">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFC20E]">
                About Fifty Dollar Shop
              </span>

              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl text-balance">
                One Price. Honest Value.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-blue-100/90 sm:text-lg">
                Fifty Dollar Shop started with a simple frustration: gift shopping online means comparing twenty prices, guessing at quality, and discovering shipping fees at the last step. So we removed the guessing. Everything in our shop is $50 flat — not &ldquo;up to&rdquo;, not &ldquo;from&rdquo;, exactly $50, with free shipping on every order across the USA.
              </p>

              <p className="mt-3.5 text-sm leading-relaxed text-blue-100/80 sm:text-base">
                We choose products the way you would choose a gift for someone you know: does it solve a real problem, does it feel good to receive, and is it worth $50 of anyone&rsquo;s money? Cozy throws for cold evenings, party pieces for New Year&rsquo;s Eve, wellness tools for tired muscles and cold feet, decor that makes a room feel finished. If a product cannot answer yes to all three, it does not make the shop.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-blue-100/80 sm:text-base">
                No fake discounts, no inflated &ldquo;was&rdquo; prices, no countdown timers. Just a growing collection of gifts and home finds at one honest price, delivered free to all 50 states.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/shop"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FFC20E] px-6 py-2.5 text-sm font-bold text-[#021B4D] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#FFD13B] whitespace-nowrap"
                >
                  <span>Explore the Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  Contact Support
                </Link>
              </div>
            </div>

            {/* Right Asymmetric 2x2 Visual Proof Montage */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {montageProducts.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/20 bg-white/10 shadow-xl"
                  >
                    <ProductImage
                      src={item.image}
                      alt={item.imageAlt}
                      title={item.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#021B4D]/85 via-[#021B4D]/35 to-transparent p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#FFC20E]">
                        {item.category}
                      </span>
                      <span className="block truncate font-display text-xs font-bold text-white sm:text-sm">
                        {item.name} · {formatPrice(item.price, { compact: true })}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Store Benchmark Metrics */}
      <section className="border-b border-slate-200 bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:gap-8 lg:px-8">
          {[
            {
              value: formatPrice(50),
              label: 'Flat Price Storewide',
              note: 'Every item, every category',
            },
            {
              value: 'FREE',
              label: 'Free Shipping',
              note: 'On every order, no minimum',
            },
            {
              value: '5–8 Days',
              label: 'US Delivery Window',
              note: '0–1 day handling · 5–7 day transit',
            },
            {
              value: '30 Days',
              label: 'Easy Returns',
              note: 'Hassle-free return support',
            },
          ].map((stat) => (
            <div key={stat.label} className="border-slate-200 sm:pr-4">
              <span className="block font-mono text-2xl font-bold tracking-tight text-[#0047B3] tabular-nums sm:text-3xl">
                {stat.value}
              </span>
              <span className="mt-1 block font-display text-sm font-bold text-slate-950">
                {stat.label}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">{stat.note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Interactive Collection Spotlight */}
      <section className="border-b border-slate-200/70 bg-[#F6F8FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
              Inside the $50 Catalog
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Explore featured picks across every collection
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Select any collection below to preview a featured release—all priced strictly at $50.00 flat.
            </p>
          </div>

          {inspectedProduct && (
            <>
              <div className="mt-7 flex flex-wrap gap-2">
                {featuredByCategory.map(({ categoryLabel, product }) => {
                  const active = product.id === inspectedProduct.id;
                  return (
                    <button
                      key={categoryLabel}
                      type="button"
                      onClick={() => setSelectedProdId(product.id)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0047B3] text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]'
                      }`}
                    >
                      {categoryLabel}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={inspectedProduct.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: STUDIO_EASE }}
                  className="mt-6 grid grid-cols-1 items-stretch overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm lg:grid-cols-12"
                >
                  <div className="relative aspect-[4/3] bg-[#F1F4F9] lg:col-span-5 lg:aspect-auto">
                    <ProductImage
                      src={inspectedProduct.image}
                      alt={inspectedProduct.imageAlt}
                      title={inspectedProduct.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold uppercase tracking-wider text-[#0047B3]">
                          {inspectedProduct.category} · {inspectedProduct.sku}
                        </span>
                        {inspectedProduct.reviewCount > 0 && (
                          <span className="font-mono font-medium tabular-nums">
                            Rated {inspectedProduct.rating.toFixed(1)} ★ ({inspectedProduct.reviewCount} reviews)
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 font-display text-2xl font-bold text-slate-950">
                        {inspectedProduct.name}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {inspectedProduct.description}
                      </p>

                      <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
                        {inspectedProduct.specs.slice(0, 3).map((spec) => (
                          <div
                            key={spec.label}
                            className="rounded-xl border border-slate-200/80 bg-[#F8FAFD] p-3"
                          >
                            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              {spec.label}
                            </span>
                            <span className="mt-1 block font-display text-xs font-bold text-slate-950 sm:text-sm">
                              {spec.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                      <div className="flex items-center gap-6">
                        {inspectedProduct.compareAtPrice > inspectedProduct.price && (
                          <div>
                            <span className="block text-[11px] font-medium text-slate-500">
                              Regular Value
                            </span>
                            <span className="font-mono text-base font-semibold text-slate-400 line-through tabular-nums">
                              {formatPrice(inspectedProduct.compareAtPrice)}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="block text-[11px] font-semibold text-[#0047B3]">
                            Flat Price
                          </span>
                          <span className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
                            {formatPrice(inspectedProduct.price)}
                          </span>
                        </div>
                      </div>

                      <Link
                        to={`/product/${inspectedProduct.slug}`}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#0047B3] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#021B4D]"
                      >
                        <span>View Product</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      </section>

      {/* Section 4: Three Core Operating Principles */}
      <section className="border-b border-slate-200/70 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealBlock className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
              How We Curate
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Three rules behind every item in our store
            </h2>
          </RevealBlock>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Carefully Vetted Selection',
                body: 'From 22 momme mulberry silk pillowcases and embossed ceramic dinnerware to smart heated outerwear and waterproof audio, every release is selected for real daily usefulness.',
              },
              {
                num: '02.',
                title: 'Direct Supplier Sourcing',
                body: 'We source directly from vetted manufacturing partners across home decor, cozy textiles, seasonal gifting, and wellness gadgets—avoiding inflated retail price tiers.',
              },
              {
                num: '03.',
                title: '30-Day Easy Returns',
                body: 'Every Fifty Dollar Shop order carries a 30-day return window with 100% free shipping included on every order.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.16 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: STUDIO_EASE }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFD] p-6 transition-all duration-200 hover:border-[#0047B3]/35 hover:bg-white hover:shadow-md"
              >
                <div>
                  <span className="font-mono text-sm font-bold text-[#0047B3] tabular-nums">
                    {item.num}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </div>
                <div className="mt-6 border-t border-slate-200/70 pt-3 font-mono text-[11px] font-semibold text-slate-500">
                  Available across all {categories.length || 4} collections
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Store Milestones */}
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-[#FAF7F2] via-[#F7F3EB] to-[#FAF8F4] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
              Store Story
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              How Fifty Dollar Shop keeps every gift $50 flat
            </h2>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((step) => (
              <div
                key={step.year}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <div>
                  <span className="inline-block font-mono text-xl font-bold text-[#0047B3] tabular-nums">
                    {step.year}
                  </span>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {step.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Store Commitments + Interactive FAQ Accordion */}
      <section className="border-b border-slate-200/70 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Commitments & Corporate Gifting */}
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
                Customer Promise
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Built for thoughtful gifts, cozy homes, and everyday value.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Whether picking up a single holiday gift or ordering seasonal bundles for family and coworkers, our flat $50 pricing keeps shopping effortless.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  'Uniform $50.00 flat pricing across every category',
                  '100% Free US shipping on every order—no minimum spend',
                  'Zero shipping fees or surprise checkout charges',
                  'Encrypted Card Checkout via Stripe (Visa, Mastercard & Apple Pay)',
                  '30-day no-questions return policy',
                  'Dedicated support for holiday and bulk gift orders',
                ].map((point) => (
                  <div key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#021B4D] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0047B3]"
                >
                  <span>Inquire About Bulk Orders</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Interactive FAQ Accordion */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-slate-200/90 bg-[#F8FAFD] p-5 sm:p-7">
                <h3 className="font-display text-xl font-bold text-slate-950">
                  Common Questions
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Clear answers about pricing, shipping, and returns.
                </p>

                <div className="mt-5 divide-y divide-slate-200/80">
                  {STUDIO_FAQS.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div key={faq.id} className="py-3.5 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 py-1 text-left font-display text-sm font-bold text-slate-950 transition-colors hover:text-[#0047B3] sm:text-base"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#0047B3] transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: STUDIO_EASE }}
                              className="overflow-hidden"
                            >
                              <p className="pt-2 pb-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                                {faq.answer}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Verified Reviews (only when real reviews exist) + Closing Banner */}
      <section className="bg-[#F6F8FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {featuredQuotes.length > 0 && (
            <div className="mb-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
                    Customer Feedback
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    Verified buyer reviews
                  </h2>
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] hover:text-[#00358A] sm:text-sm"
                >
                  <span>Shop All $50 Finds</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
                {featuredQuotes.map((rev) => (
                  <article
                    key={rev.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
                  >
                    <div>
                      <Quote className="h-6 w-6 text-[#0047B3]/25" />
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        “{rev.comment}”
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <span className="block font-display font-bold text-slate-950">
                          {rev.author}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {rev.role} · {rev.verifiedVariant}
                        </span>
                      </div>
                      <Link
                        to={`/product/${rev.slug}`}
                        className="font-semibold text-[#0047B3] hover:underline"
                      >
                        {rev.category} →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Closing Royal Blue Callout Banner */}
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#021B4D] via-[#033A9E] to-[#0052CC] p-7 text-white shadow-xl sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#FFC20E]" />
                  Free Shipping on Every Order
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#FFC20E]" />
                  30-Day Easy Returns
                </span>
              </div>
              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to browse every item at {formatPrice(50, { compact: true })} flat?
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FFC20E] px-6 py-2.5 text-sm font-bold text-[#021B4D] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#FFD13B] whitespace-nowrap"
              >
                <span>Shop the Collection</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
