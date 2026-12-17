export type ProductCategory = string;

export type ProductColorFamily =
  | 'Navy'
  | 'Charcoal'
  | 'Amber'
  | 'Alabaster'
  | 'Brass';

export interface CategoryDefinition {
  id: string;
  wooId?: number;
  slug: string;
  label: string;
  heroTitle?: string;
  seoTitle?: string;
  seoDescription?: string;
  image: string;
  shortNote: string;
  headline: string;
  description: string;
  highlightSpec: string;
  wooCount?: number;
}

export interface ProductOptionGroup {
  name: string;
  options: string[];
  isColor: boolean;
}

export interface ProductVariant {
  id: string;
  name: string;
  swatchHex: string;
  editionNote: string;
  wooVariationId?: number;
  attributes?: Record<string, string>;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  author: string;
  role: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verifiedVariant: string;
}

export interface Product {
  id: string;
  wooId?: number;
  slug: string;
  sku: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  categories?: string[];
  categorySlugs?: string[];
  colorFamily: ProductColorFamily;
  colorHex: string;
  formatLabel: string;
  tags: string[];
  price: number;
  compareAtPrice: number;
  statusLabel: 'In Stock' | 'Limited Run';
  rating: number;
  reviewCount: number;
  image: string;
  galleryImages?: string[];
  imageAlt: string;
  description: string;
  craftStory: string;
  highlights: string[];
  optionGroups?: ProductOptionGroup[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  careInstructions: string;
  shippingSummary: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  reviews: ProductReview[];
}

export const COLOR_FILTERS: Array<{ name: ProductColorFamily; hex: string }> = [
  { name: 'Navy', hex: '#0B3B99' },
  { name: 'Charcoal', hex: '#1E293B' },
  { name: 'Amber', hex: '#92400E' },
  { name: 'Alabaster', hex: '#E7E5E4' },
  { name: 'Brass', hex: '#D97706' },
];

export const ALL_PRODUCT_TAGS: string[] = [];
