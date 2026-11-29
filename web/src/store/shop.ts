import { create } from 'zustand';
import { BANNERS, COUNTRIES, COUPONS, PRODUCTS, REVIEWS, productById, unitAed } from '../data/catalog';
import type { Banner, CartLine, CountryCode, CustomerOrder, Lang, Product, Review } from '../lib/types';
import { emit, emitOrderPlaced } from '../lib/bus';

type Stock = Record<string, Record<CountryCode, number>>;

export interface CheckoutForm {
  name: string; phone: string; email: string; city: string; area: string; street: string;
}

interface ShopState {
  lang: Lang;
  country: CountryCode;
  cart: CartLine[];
  wishlist: string[];
  coupon: string | null;
  delivery: 'standard' | 'express';
  pay: 'card' | 'cod';
  form: CheckoutForm;
  orders: CustomerOrder[];
  stock: Stock;
  consent: { marketing: boolean; analytics: boolean };
  toast: string | null;
  countryNotice: CountryCode | null;
  reviews: Review[];
  banners: Banner[];

  setLang: (l: Lang) => void;
  setCountry: (c: CountryCode) => void;
  dismissNotice: () => void;
  addToCart: (id: string, variant?: number, qty?: number) => 'ok' | 'unavailable' | 'exceeds';
  setQty: (id: string, variant: number, qty: number) => 'ok' | 'exceeds';
  removeLine: (id: string, variant: number) => void;
  toggleWish: (id: string) => boolean;
  applyCoupon: (code: string) => 'ok' | 'bad' | 'country' | 'min';
  clearCoupon: () => void;
  setDelivery: (d: 'standard' | 'express') => void;
  setPay: (p: 'card' | 'cod') => void;
  setForm: (patch: Partial<CheckoutForm>) => void;
  placeOrder: () => { ok: true; order: CustomerOrder } | { ok: false; error: 'missing' | 'stock' | 'cod'; detail?: string };
  requestReturn: (ref: string, reason?: string) => void;
  submitReview: (r: Omit<Review, 'approved' | 'date'>) => void;
  submitTicket: (t: { name: string; email: string; subject: string; message: string }) => string;
  setConsent: (k: 'marketing' | 'analytics', v: boolean) => void;
  showToast: (msg: string) => void;
}

const initialStock: Stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, { ...p.stock }]));

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useShop = create<ShopState>((set, get) => ({
  lang: 'en',
  country: 'AE',
  cart: [],
  wishlist: ['p3', 'p9'],
  coupon: null,
  delivery: 'standard',
  pay: 'card',
  form: { name: 'Demo Customer', phone: '+971 50 000 0000', email: 'demo@example.com', city: 'Dubai', area: 'Dubai Marina', street: '' },
  orders: [
    { ref: 'TNG-2026-000118', date: '12 Nov 2026', country: 'AE', items: [{ id: 'p5', qty: 1, variant: 0 }], total: 135.45, status: 6, pay: 'card' },
    { ref: 'TNG-2026-000131', date: '21 Nov 2026', country: 'AE', items: [{ id: 'p3', qty: 1, variant: 0 }, { id: 'p10', qty: 1, variant: 0 }], total: 350.7, status: 5, pay: 'cod' },
  ],
  stock: initialStock,
  consent: { marketing: false, analytics: true },
  toast: null,
  countryNotice: null,
  reviews: REVIEWS.map((r, i) => ({ ...r, id: 'R' + (101 + i) })),
  banners: BANNERS.map((b) => ({ ...b })),

  setLang: (lang) => set({ lang }),
  setCountry: (country) => {
    const { stock, cart } = get();
    const kept = cart.filter((l) => {
      const p = productById(l.id);
      return p && p.countries.includes(country) && l.qty <= (stock[l.id]?.[country] ?? 0);
    });
    set({ country, cart: kept, coupon: null, pay: 'card', countryNotice: cart.length ? country : null });
  },
  dismissNotice: () => set({ countryNotice: null }),

  addToCart: (id, variant = 0, qty = 1) => {
    const { country, stock, cart } = get();
    const p = productById(id);
    const avail = stock[id]?.[country] ?? 0;
    if (!p || !p.countries.includes(country) || avail <= 0) return 'unavailable';
    const line = cart.find((l) => l.id === id && l.variant === variant);
    const current = cart.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0);
    if (current + qty > avail) return 'exceeds';
    set({ cart: line ? cart.map((l) => (l === line ? { ...l, qty: l.qty + qty } : l)) : [...cart, { id, variant, qty }] });
    return 'ok';
  },
  setQty: (id, variant, qty) => {
    const { country, stock, cart } = get();
    if (qty < 1) { set({ cart: cart.filter((l) => !(l.id === id && l.variant === variant)) }); return 'ok'; }
    const others = cart.filter((l) => l.id === id && l.variant !== variant).reduce((s, l) => s + l.qty, 0);
    if (others + qty > (stock[id]?.[country] ?? 0)) return 'exceeds';
    set({ cart: cart.map((l) => (l.id === id && l.variant === variant ? { ...l, qty } : l)) });
    return 'ok';
  },
  removeLine: (id, variant) => set({ cart: get().cart.filter((l) => !(l.id === id && l.variant === variant)) }),
  toggleWish: (id) => {
    const has = get().wishlist.includes(id);
    set({ wishlist: has ? get().wishlist.filter((x) => x !== id) : [...get().wishlist, id] });
    return !has;
  },
  applyCoupon: (raw) => {
    const code = raw.trim().toUpperCase();
    const c = COUPONS[code];
    if (!c) return 'bad';
    if (c.cat && !get().cart.some((l) => productById(l.id)?.cat === c.cat)) return 'min';
    if (!c.countries.includes(get().country)) return 'country';
    if (cartTotals(get()).sub < c.min) return 'min';
    set({ coupon: code });
    return 'ok';
  },
  clearCoupon: () => set({ coupon: null }),
  setDelivery: (delivery) => set({ delivery }),
  setPay: (pay) => set({ pay }),
  setForm: (patch) => set({ form: { ...get().form, ...patch } }),

  placeOrder: () => {
    const st = get();
    const missing = (['name', 'phone', 'email', 'city', 'street'] as const).filter((k) => !st.form[k].trim());
    if (missing.length) return { ok: false, error: 'missing', detail: missing.join(',') };
    for (const l of st.cart) {
      if (l.qty > (st.stock[l.id]?.[st.country] ?? 0)) return { ok: false, error: 'stock', detail: l.id };
    }
    const t = cartTotals(st);
    if (st.pay === 'cod' && !codAllowed(st.country, t.total)) return { ok: false, error: 'cod' };
    const stock = { ...st.stock };
    st.cart.forEach((l) => { stock[l.id] = { ...stock[l.id], [st.country]: stock[l.id][st.country] - l.qty }; });
    const order: CustomerOrder = {
      ref: 'TNG-2026-' + String(146 + st.orders.length).padStart(6, '0'),
      date: '29 Nov 2026', country: st.country, items: st.cart.map((l) => ({ ...l })),
      total: Math.round(t.total * 100) / 100, status: st.pay === 'cod' ? 2 : 1, pay: st.pay, coupon: st.coupon ?? undefined,
    };
    set({ orders: [order, ...st.orders], cart: [], coupon: null, stock });
    emitOrderPlaced(order, { name: st.form.name, email: st.form.email, phone: st.form.phone });
    return { ok: true, order };
  },
  requestReturn: (ref, reason = 'Changed my mind') => {
    const o = get().orders.find((x) => x.ref === ref);
    set({ orders: get().orders.map((x) => (x.ref === ref ? { ...x, returnRequested: true } : x)) });
    const f = get().form;
    if (o) emit('returnRequest', { ref, reason, country: o.country }, { name: f.name, email: f.email, phone: f.phone });
  },
  submitReview: (r) => {
    const review: Review = { ...r, id: 'R' + Date.now().toString(36), approved: false, date: '29 Nov 2026' };
    set({ reviews: [review, ...get().reviews] });
    const f = get().form;
    emit('review', review, { name: f.name, email: f.email, phone: f.phone });
  },
  submitTicket: ({ name, email, subject, message }) => {
    const id = 'TKT-' + (4110 + Math.floor(Math.random() * 880));
    emit('ticket', { id, subject, message }, { name, email, phone: get().form.phone });
    return id;
  },
  setConsent: (k, v) => set({ consent: { ...get().consent, [k]: v } }),
  showToast: (msg) => {
    clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => set({ toast: null }), 2400);
  },
}));

export function cartTotals(st: Pick<ShopState, 'cart' | 'coupon' | 'country' | 'delivery'>) {
  const c = COUNTRIES[st.country];
  const lines = st.cart.map((l) => ({ ...l, p: productById(l.id) as Product })).filter((l) => l.p).map((l) => ({ ...l, unit: unitAed(l.p, st.country) }));
  const sub = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  // A coupon paused in the admin disappears from COUPONS, so it stops applying straight away.
  const cp = st.coupon ? COUPONS[st.coupon] ?? null : null;
  const base = cp?.cat ? lines.filter((l) => l.p.cat === cp.cat).reduce((s, l) => s + l.unit * l.qty, 0) : sub;
  let disc = 0;
  if (cp?.type === 'pct') disc = (base * cp.value) / 100;
  if (cp?.type === 'fix' && sub >= cp.min) disc = cp.value;
  const after = Math.max(0, sub - disc);
  const freeStd = after >= c.freeOver || cp?.type === 'ship';
  const delivery = !lines.length ? 0 : st.delivery === 'standard' ? (freeStd ? 0 : c.ship.standard) : c.ship.express;
  const tax = after * c.tax;
  return { lines, sub, disc, after, delivery, tax, total: after + tax + delivery, freeStd, count: lines.reduce((s, l) => s + l.qty, 0), coupon: cp };
}

export const codAllowed = (country: CountryCode, totalAed: number) => COUNTRIES[country].cod && totalAed <= COUNTRIES[country].codMax;

/** Convenience hook: the current country object. */
export const useCountry = () => COUNTRIES[useShop((s) => s.country)];
