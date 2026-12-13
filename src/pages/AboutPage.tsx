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
import { useStore } from '../context/StoreContext';
import { PageTransition, RevealBlock, STUDIO_EASE } from '../components/MotionPrimitives';

const MILESTONES = [
  {
    year: '2023',
    title: 'The Flat-Price Thesis',
    summary:
      'Founded with a single rule: strip away luxury retail markups and cap every design release strictly at $50.00.',
  },
  {
    year: '2024',
    title: 'Direct Foundry Network',
    summary:
      'Established direct batch agreements with specialist workshops for 316L horology, acoustic tuning, and Grasse-sourced perfumery.',
  },
  {
    year: '2025',
    title: 'Six Disciplines Standardized',
    summary:
      'Expanded the catalog across six core everyday categories—Watches, Audio, Fragrance, Coffee Ware, Leather Carry, and Lighting.',
  },
  {
    year: '2026–27',
    title: 'Global Studio Dispatch',
    summary:
      'Launched 24-hour dispatch hubs with free express delivery over $100 and full 24-month craftsmanship coverage.',
  },
];

const STUDIO_FAQS = [
  {
    id: 'how-fifty',
    question: 'How does Fifty Dollar Shop keep flagship materials strictly at $50?',
    answer:
      'Traditional retail multiplies manufacturing cost by 3.5× to 5× across distributors, department stores, licensing fees, and flagship leases. By commissioning small runs straight from partner workshops and shipping directly to collectors, we invest the budget into 316L steel, full-grain cowhide, and solid brass while capping the final price at $50.00.',
  },
  {
    id: 'warranty',
    question: 'Do $50 objects include a warranty and return window?',
    answer:
      'Yes. Every item leaves our studio with an individual inspection card, a 30-day no-questions return guarantee, and a comprehensive 24-month mechanical and hardware craftsmanship warranty serviced directly by our support team.',
  },
  {
    id: 'shipping',
    question: 'How fast is delivery and how does free shipping work?',
    answer:
      'Orders placed before 2:00 PM ship within 24 hours from our nearest fulfillment hub. Combining any two $50 releases ($100+ total) automatically unlocks complimentary express shipping at checkout.',
  },
  {
    id: 'corporate',
    question: 'Do you fulfill bulk corporate gifting or studio welcome kits?',
    answer:
      'Yes. Because every object across all six categories costs the same $50.00 flat, teams and agencies can mix watches, ANC headphones, leather slings, and brass lamps effortlessly for client or employee gifting via our Contact page.',
  },
];

export function AboutPage() {
  const { formatPrice } = useCart();
  const { products, categories } = useStore();
  const [selectedProdId, setSelectedProdId] = useState(
    () => products[0]?.id ?? ''
  );
  const [openFaqId, setOpenFaqId] = useState<string>(STUDIO_FAQS[0].id);

  const inspectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProdId) ?? products[0],
    [products, selectedProdId]
  );

  const montageProducts = useMemo(() => {
    const picks = [products[0], products[1], products[4], products[5]].filter(
      Boolean
    );
    return picks.length >= 2 ? picks : products.slice(0, 4);
  }, [products]);

  const featuredQuotes = useMemo(
    () =>
      products
        .filter((prod) => prod.reviews.length > 0)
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
        'Learn how Fifty Dollar Shop eliminates traditional retail markups to deliver 316L steel watches, ANC audio, fragrances, leather goods, stoneware, and lighting at $50 flat.',
    }),
    []
  );

  return (
    <PageTransition>
      <SeoHead
        title="About Us – Our $50 Flat-Price Standard | Fifty Dollar Shop"
        description="Discover how Fifty Dollar Shop partners directly with specialist foundries and ateliers to deliver $150+ flagship everyday objects strictly at $50.00."
        keywords={[
          'About Fifty Dollar Shop',
          'direct to consumer luxury',
          'zero markup retail',
          '$50 design brand',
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
                Our Philosophy &amp; Studio
              </span>

              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl text-balance">
                One honest price. Zero retail theater.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-blue-100/90 sm:text-lg">
                Fifty Dollar Shop started with a clear question: what happens when you commission directly from the factories behind $160 watches, $180 leather carry, and $150 brass lamps—and cap every object on the shelf at fifty dollars?
              </p>

              <p className="mt-3.5 text-sm leading-relaxed text-blue-100/80 sm:text-base">
                No fake holiday markdowns, no middleman layers, and no seasonal clearance games. Every studio release maximizes material density strictly under our{' '}
                <span className="font-mono font-bold text-[#FFC20E] tabular-nums">
                  {formatPrice(50)}
                </span>{' '}
                ceiling.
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
                  Contact Our Studio
                </Link>
              </div>
            </div>

            {/* Right Asymmetric 2x2 Visual Proof Montage */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {montageProducts.map((item, idx) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className={`group relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 shadow-xl ${
                      idx === 0 || idx === 3 ? 'aspect-[4/3]' : 'aspect-[4/3]'
                    }`}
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

      {/* Section 2: Studio Benchmark Metrics */}
      <section className="border-b border-slate-200 bg-white py-10 sm:py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:gap-8 lg:px-8">
          {[
            {
              value: formatPrice(50),
              label: 'Strict Price Ceiling',
              note: 'Every item, every season',
            },
            {
              value: `${formatPrice(165, { compact: true })}+`,
              label: 'Avg. Retail Value',
              note: 'Independent tier equivalence',
            },
            {
              value: '0 Tiers',
              label: 'Distributor Markups',
              note: 'Foundry-to-door model',
            },
            {
              value: '24 Mo.',
              label: 'Studio Warranty',
              note: 'Backed by direct support',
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

      {/* Section 3: Interactive Material & Price Transparency Explorer */}
      <section className="border-b border-slate-200/70 bg-[#F6F8FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
              Open Material Ledger
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Inspect what goes into a $50 release
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Select any studio discipline below to compare traditional department-store pricing against our direct foundry release.
            </p>
          </div>

          {inspectedProduct && (
            <>
              {/* Interactive Discipline Tabs */}
              <div className="mt-7 flex flex-wrap gap-2">
                {products.map((item) => {
                  const active = item.id === inspectedProduct.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProdId(item.id)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0047B3] text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0047B3] hover:text-[#0047B3]'
                      }`}
                    >
                      {item.category}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Specification Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={inspectedProduct.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: STUDIO_EASE }}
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
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {inspectedProduct.description}
                      </p>

                      {/* 3 Real Engineering Specs from the Product */}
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

                    {/* Price Comparison Footer */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                      <div className="flex items-center gap-6">
                        {inspectedProduct.compareAtPrice > inspectedProduct.price && (
                          <div>
                            <span className="block text-[11px] font-medium text-slate-500">
                              Typical Retail
                            </span>
                            <span className="font-mono text-base font-semibold text-slate-400 line-through tabular-nums">
                              {formatPrice(inspectedProduct.compareAtPrice)}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="block text-[11px] font-semibold text-[#0047B3]">
                            Studio Direct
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
                        <span>Inspect {inspectedProduct.name}</span>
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
              How We Build
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Three rules behind every object we release
            </h2>
          </RevealBlock>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Verified Material Benchmarks',
                body: 'No hollow zinc alloys, split-grain leather, or brittle plastics. We specify 316L stainless steel, full-grain pebble cowhide, 1,280°C vitrified stoneware, and anodized aluminum.',
              },
              {
                num: '02.',
                title: 'Direct Foundry Commissioning',
                body: 'We work directly with specialist workshops across watchmaking, acoustic tuning, perfumery, and ceramics—eliminating distributor margins that triple consumer pricing.',
              },
              {
                num: '03.',
                title: '24-Month Studio Backing',
                body: 'Every Fifty Dollar Shop edition carries a 30-day no-questions return window and a full 24-month craftsmanship warranty serviced directly by our studio team.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.16 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: STUDIO_EASE }}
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
                  Standardized across all {categories.length} disciplines
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Studio Journey & Milestones */}
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-[#FAF7F2] via-[#F7F3EB] to-[#FAF8F4] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
              Studio Timeline
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              From a single sketch to six design studios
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

      {/* Section 6: Collector Commitments + Interactive FAQ Accordion */}
      <section className="border-b border-slate-200/70 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Commitments & Corporate Gifting */}
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
                Collector Standards
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Built for gifting, daily carry, and thoughtful spaces.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Whether ordering a single watch or curating studio welcome kits for an entire team, our flat $50 pricing keeps planning simple and quality consistent.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  'Uniform $50.00 pricing across every category',
                  'Complimentary express shipping on orders $100+',
                  'Protective studio packaging ready for gifting',
                  'Stripe Card & Wise / NayaPay checkout options',
                  'Individually serialized inspection cards',
                  'Dedicated corporate & bulk studio inquiries',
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
                  Clear answers about materials, warranty coverage, and fulfillment.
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

      {/* Section 7: Verified Buyer Proof + Final Conversion Callout */}
      <section className="bg-[#F6F8FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#0047B3]">
                Verified Collectors
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                What owners notice first
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] hover:text-[#00358A] sm:text-sm"
            >
              <span>Shop All Releases</span>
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

          {/* Closing Royal Blue Callout Banner */}
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#021B4D] via-[#033A9E] to-[#0052CC] p-7 text-white shadow-xl sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#FFC20E]" />
                  Free Express Over {formatPrice(100, { compact: true })}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#FFC20E]" />
                  24-Month Studio Warranty
                </span>
              </div>
              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to browse every object at {formatPrice(50, { compact: true })} flat?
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
