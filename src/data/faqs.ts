export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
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
      'Shipping is 100% free anywhere in the USA on every order — whether you order one item or more, with zero minimum spend.',
  },
  {
    id: 'delivery',
    question: 'How long does delivery take?',
    answer:
      'Orders arrive within 5–8 business days across the USA (0–1 business days handling and 5–7 business days transit).',
  },
  {
    id: 'tracking',
    question: 'How do I track my order?',
    answer:
      'We email your tracking link as soon as your order dispatches (typically within 0–1 business days). You can also email support@fiftydollarshop.com with your order number anytime for a status update.',
  },
  {
    id: 'payment',
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit and debit cards (Visa, Mastercard, American Express, and Discover), Apple Pay, and Google Pay through encrypted Stripe Checkout. We never store your card details on our servers.',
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
      'Yes. Every product is exactly $50 flat with free USA shipping, which fits white elephant and Secret Santa limits without going over.',
  },
];
