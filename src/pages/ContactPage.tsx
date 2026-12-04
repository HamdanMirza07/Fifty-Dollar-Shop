import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ChevronDown, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { PageTransition, RevealBlock, STUDIO_EASE } from '../components/MotionPrimitives';

const FAQS = [
  {
    question: 'Why is every item in the store priced at exactly $50.00?',
    answer:
      'We commission production runs directly from specialist workshops and skip wholesale distributors, department stores, and paid celebrity campaigns. That discipline keeps $140–$180 equivalent objects at an honest $50 flat price.',
  },
  {
    question: 'How does shipping work and when is delivery free?',
    answer:
      'All orders dispatch within 24 hours on business days. Orders of $100.00 or more (any 2+ objects) qualify automatically for complimentary express courier shipping; single-item orders ship for a flat $8.00 fee.',
  },
  {
    question: 'What payment methods and return guarantees do you offer?',
    answer:
      'We accept all major cards as well as Cash on Delivery (COD) in supported metro zones. Every purchase includes a 30-day home trial and a 24-month craftsmanship warranty.',
  },
  {
    question: 'Do you handle custom corporate or team gifting orders?',
    answer:
      'Yes. Use the contact form and select Corporate & Bulk Gifting. Orders of 15+ units qualify for complimentary gift sleeves and consolidated studio dispatch.',
  },
];

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order Support');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const contactStructuredData = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact Fifty Dollar Shop',
        description:
          'Reach Fifty Dollar Shop customer care, corporate gifting, or press support. Average response time under 4 business hours.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
    []
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    const ticketId = `INQ-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedTicket(ticketId);
    setName('');
    setEmail('');
    setOrderRef('');
    setMessage('');
  };

  return (
    <PageTransition>
      <SeoHead
        title="Contact Us & Customer Care – Fifty Dollar Shop"
        description="Contact Fifty Dollar Shop for order assistance, warranty claims, or corporate gifting inquiries. Fast human studio support within 4 business hours."
        keywords={[
          'Contact Fifty Dollar Shop',
          'Fifty Dollar Shop support',
          'order help',
          'corporate gifting $50',
        ]}
        canonicalPath="/contact"
        structuredData={contactStructuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0047B3]">
            Studio Concierge &amp; Support
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl text-balance">
            Contact Fifty Dollar Shop
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Questions about sizing, order tracking, warranty coverage, or bulk studio gifting? Reach our team directly—no automated chatbots.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <AnimatePresence mode="wait">
                {submittedTicket ? (
                  <motion.div
                    key="submitted"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28, ease: STUDIO_EASE }}
                    className="space-y-4 py-6"
                  >
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-950">
                      Message Received — Ticket #{submittedTicket}
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-600">
                      Thank you for reaching out. A specialist from our studio team will reply to your email within 4 business hours.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedTicket(null)}
                      className="mt-2 inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Send Another Inquiry
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-slate-800"
                        >
                          Full Name *
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Bilal Siddiqui"
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-slate-800"
                        >
                          Email Address *
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-topic"
                          className="block text-xs font-semibold text-slate-800"
                        >
                          Inquiry Topic
                        </label>
                        <select
                          id="contact-topic"
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-950 focus:border-[#0047B3] focus:outline-none"
                        >
                          <option value="Order Support">Order Support</option>
                          <option value="Product Specifications">Product Specifications</option>
                          <option value="Corporate & Bulk Gifting">Corporate &amp; Bulk Gifting</option>
                          <option value="Warranty & Returns">Warranty &amp; Returns</option>
                          <option value="Press & Partnerships">Press &amp; Partnerships</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="contact-order"
                          className="block text-xs font-semibold text-slate-800"
                        >
                          Order Reference (Optional)
                        </label>
                        <input
                          id="contact-order"
                          type="text"
                          value={orderRef}
                          onChange={(e) => setOrderRef(e.target.value)}
                          placeholder="e.g. FDS-4821"
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-slate-800"
                      >
                        Message *
                      </label>
                      <textarea
                        id="contact-message"
                        required
                        rows={5}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share how our studio team can assist you..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#0047B3] focus:outline-none"
                      />
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.97 }}
                      className="min-h-[44px] w-full rounded-lg bg-[#0047B3] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00358A] sm:w-auto"
                    >
                      Send Message
                    </motion.button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Studio Details */}
          <RevealBlock delay={0.08} className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Flagship Studio &amp; Dispatch
              </h2>
              <dl className="mt-5 space-y-5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                  <div>
                    <dt className="font-semibold text-slate-900">Studio Address</dt>
                    <dd className="mt-0.5 text-slate-600">
                      420 Mercer Street, Suite 300
                      <br />
                      New York, NY 10013
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                  <div>
                    <dt className="font-semibold text-slate-900">Direct Email</dt>
                    <dd className="mt-0.5">
                      <a
                        href="mailto:studio@fiftydollarshop.com?subject=Fifty%20Dollar%20Shop%20Inquiry"
                        className="font-medium text-[#0047B3] underline decoration-[#0047B3]/35 underline-offset-4 transition-colors hover:text-[#021B4D]"
                      >
                        studio@fiftydollarshop.com
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                  <div>
                    <dt className="font-semibold text-slate-900">Studio Desk</dt>
                    <dd className="mt-0.5 font-mono text-slate-600 tabular-nums">
                      +1 (212) 555-0194
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0047B3]" />
                  <div>
                    <dt className="font-semibold text-slate-900">Support Hours</dt>
                    <dd className="mt-0.5 text-slate-600">
                      Monday – Saturday, 09:00 – 19:00 EST
                      <br />
                      Average reply under 4 business hours
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </RevealBlock>
        </div>

        {/* Animated FAQ Accordion */}
        <section className="mt-16 border-t border-slate-200 pt-14">
          <h2 className="font-display text-2xl font-bold text-slate-950">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-display text-sm font-semibold text-slate-950 sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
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
                        transition={{ duration: 0.24, ease: STUDIO_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
