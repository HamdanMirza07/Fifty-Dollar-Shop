import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronRight, Mail } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { PageTransition, STUDIO_EASE } from '../components/MotionPrimitives';

const FAQ_ITEMS = [
  {
    id: 'why-50',
    question: 'Why is everything $50?',
    answer:
      'Because one honest price beats twenty confusing ones. We pick products that are genuinely worth $50, so you never pay for fake discounts or inflated markups.',
  },
  {
    id: 'shipping',
    question: 'How much is shipping?',
    answer:
      'Shipping is 100% free anywhere in the USA on every order — whether you order one item or more.',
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
    id: 'exchange',
    question: 'Is this a good gift for a $50-limit exchange?',
    answer:
      'Yes. Every product is exactly $50, which fits white elephant and Secret Santa limits without going over.',
  },
];

export function FaqPage() {
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const faqStructuredData = useMemo(
    () => [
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
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://www.fiftydollarshop.com/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'FAQ',
            item: 'https://www.fiftydollarshop.com/faq',
          },
        ],
      },
    ],
    []
  );

  return (
    <PageTransition>
      <SeoHead
        title="FAQ | $50 Flat Pricing, Shipping & Returns – Fifty Dollar Shop"
        description="Answers about Fifty Dollar Shop: why everything is $50 flat, free shipping on all USA orders, 5–8 business day delivery (0–1 handling, 5–7 transit) and 30-day returns."
        keywords={[
          'Fifty Dollar Shop FAQ',
          '$50 flat pricing',
          'free US shipping',
          '30-day returns',
        ]}
        canonicalPath="/faq"
        structuredData={faqStructuredData}
      />

      <section className="relative overflow-hidden border-b border-[#021B4D]/20 bg-gradient-to-br from-[#021847] via-[#04368A] to-[#0047B3] pt-24 pb-12 text-white lg:pt-28 lg:pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,194,14,0.12)_0%,transparent_58%)]"
        />

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center justify-center gap-1.5 text-xs text-blue-100/80"
          >
            <Link to="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-blue-200/50" />
            <span className="font-semibold text-[#FFC20E]">FAQ</span>
          </nav>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl text-balance">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-blue-100/90 sm:text-base">
            Clear answers about $50 flat pricing, free US shipping, delivery timelines, and 30-day returns.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="divide-y divide-slate-200 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-1 text-left font-display text-base font-bold text-slate-950 transition-colors hover:text-[#0047B3] sm:text-lg"
                >
                  <span>{item.question}</span>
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
                      <p className="pt-2.5 pb-1 text-sm leading-relaxed text-slate-600">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0047B3]/15 bg-[#F8FAFD] p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">
              Still have a question?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Email{' '}
              <a
                href="mailto:support@fiftydollarshop.com"
                className="font-semibold text-[#0047B3] underline decoration-[#0047B3]/40 underline-offset-2"
              >
                support@fiftydollarshop.com
              </a>{' '}
              and our team will help you directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0047B3] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#021B4D]"
            >
              <span>Shop $50 Gifts</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-800 transition-colors hover:border-[#0047B3] hover:text-[#0047B3]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
