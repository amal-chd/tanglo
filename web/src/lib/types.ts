export type Lang = 'en' | 'ar';
export type CountryCode = 'AE' | 'SA' | 'IN';
export type Bi = { en: string; ar: string };
export type BiList = { en: string[]; ar: string[] };

export type CategoryId = 'home' | 'kitchen' | 'wellness' | 'tech' | 'accessories';

export interface Category {
  id: CategoryId;
  name: Bi;
  blurb: Bi;
  image: string;
}

export interface Variant {
  label: Bi;
  swatch: string;
}

export interface Product {
  id: string;
  sku: string;
  brand: string;
  cat: CategoryId;
  name: Bi;
  desc: Bi;
  bullets: BiList;
  specs: { k: Bi; v: Bi }[];
  /** Base price in AED, before tax */
  price: number;
  /** Compare-at price in AED (0 = none) */
  was: number;
  cost: number;
  image: string;
  stock: Record<CountryCode, number>;
  countries: CountryCode[];
  rating: number;
  reviews: number;
  sold: number;
  dealCap: number;
  best?: boolean;
  isNew?: boolean;
  express?: boolean;
  variants: Variant[];
  status: 'Published' | 'Draft' | 'Scheduled' | 'Archived';
  barcode?: string;
  weightKg?: number;
  dims?: string;
  taxCat?: 'Standard' | 'Reduced' | 'Zero-rated' | 'Exempt';
  /** Country price list: selling price in local currency, excl. tax. Falls back to the AED base price. */
  priceBy?: Partial<Record<CountryCode, number>>;
  publishAt?: string;
  slug?: string;
  metaTitle?: string;
  metaDesc?: string;
  lowAt?: number;
}

export interface Country {
  code: CountryCode;
  name: Bi;
  currency: string;
  fx: number; // local units per 1 AED
  tax: number;
  taxName: Bi;
  cod: boolean;
  codMax: number; // AED
  ship: { standard: number; express: number }; // AED
  freeOver: number; // AED
  delivery: { standard: Bi; express: Bi };
  warehouse: string;
  flag: string;
  enabled?: boolean;
}

export interface Coupon {
  code: string;
  type: 'pct' | 'fix' | 'ship';
  value: number;
  min: number;
  countries: CountryCode[];
  label: Bi;
  /** Limit the discount to one category */
  cat?: CategoryId;
}

export interface CartLine {
  id: string;
  variant: number;
  qty: number;
}

export interface Review {
  id?: string;
  rejected?: boolean;
  productId: string;
  author: Bi;
  stars: number;
  title: Bi;
  text: Bi;
  date: string;
  approved: boolean;
}

export interface CustomerOrder {
  ref: string;
  date: string;
  country: CountryCode;
  items: { id: string; qty: number; variant: number }[];
  total: number; // AED incl. tax and delivery
  status: number; // index into order steps
  pay: 'card' | 'cod';
  returnRequested?: boolean;
  coupon?: string;
}

export interface Banner {
  id: string;
  kicker: Bi;
  title: Bi;
  sub: Bi;
  image: string;
  to: string;
  bg: string;
  dark: boolean;
  countries: CountryCode[];
  starts: string;
  ends: string;
  status: 'Live' | 'Scheduled' | 'Paused';
  clicks: number;
}
