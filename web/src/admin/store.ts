import { create } from 'zustand';
import { COUNTRIES, COUPONS, PRODUCTS, nextSku, productById } from '../data/catalog';
import { on } from '../lib/bus';
import type { Banner, CountryCode, Coupon, Product } from '../lib/types';
import { useShop } from '../store/shop';
import {
  AUDIT_SEED, COUPON_ROWS, CUSTOMERS, EXPENSES, WAREHOUSES, WAREHOUSE_LIST, WH_STOCK_SEED, FAILED_EVENTS, INTEGRATIONS, PURCHASE_ORDERS, ROLES, SESSIONS, STAFF, SUPPLIERS, TICKETS, ZONES, defaultPerms, seedOrders,
  CHANNELS, isMarketplace, lineAed,
  type AdminOrder, type ChannelId, type OrderLine, type CouponRow, type Customer, type ModuleId, type Perm, type PurchaseOrder, type ReturnCase, type ReturnStatus, type RoleId, type Staff, type Supplier, type Ticket, type Warehouse, type Zone,
} from './data';

export type CountryFilter = 'ALL' | CountryCode;
export interface ChannelOrderInput {
  channel: ChannelId; country: CountryCode; lines: OrderLine[]; pay: AdminOrder['pay'];
  /** Existing customer (direct orders) or the buyer's details from the marketplace */
  customerId?: string; buyer?: { name: string; phone: string };
  extRef?: string; whId?: string; commissionPct?: number; note?: string;
}
export interface CountrySettings { enabled: boolean; cod: boolean; codMax: number; freeOver: number; tax: number; std: number; exp: number }
export interface Settings { lowStock: number; enforceMfa: boolean; sessionMins: number; passwordMin: number; ipAllowlist: boolean }
export interface ReportSchedule { id: string; report: string; every: 'Daily' | 'Weekly' | 'Monthly'; at: string; format: 'xlsx' | 'csv'; to: string; active: boolean; country: CountryFilter; channel: string; last?: string }
const SCHEDULES: ReportSchedule[] = [
  { id: 'SCH-3', report: 'daily', every: 'Daily', at: '08:00', format: 'xlsx', to: 'finance@tanglo.example', active: true, country: 'ALL', channel: 'ALL', last: '29 Nov 08:00' },
  { id: 'SCH-2', report: 'payouts', every: 'Weekly', at: 'Monday 09:00', format: 'xlsx', to: 'finance@tanglo.example, leena@tanglo.example', active: true, country: 'ALL', channel: 'marketplaces', last: '24 Nov 09:00' },
  { id: 'SCH-1', report: 'stock', every: 'Daily', at: '07:00', format: 'csv', to: 'warehouse@tanglo.example', active: false, country: 'AE', channel: 'ALL', last: '20 Nov 07:00' },
];
export type Expense = { date: string; category: string; vendor: string; amount: number; status: 'Approved' | 'Pending' | 'Rejected' };
type Damaged = Record<string, Partial<Record<CountryCode, number>>>;

interface AdminState {
  authed: boolean;
  role: RoleId;
  countryFilter: CountryFilter;
  orders: AdminOrder[];
  customers: Customer[];
  tickets: Ticket[];
  coupons: CouponRow[];
  integrations: typeof INTEGRATIONS;
  failed: typeof FAILED_EVENTS;
  audit: { at: string; who: string; action: string; target: string }[];
  perms: ReturnType<typeof defaultPerms>;
  countries: Record<CountryCode, CountrySettings>;
  suppliers: Supplier[];
  pos: PurchaseOrder[];
  returns: ReturnCase[];
  staff: Staff[];
  sessions: typeof SESSIONS;
  zones: Zone[];
  warehouses: Warehouse[];
  whStock: Record<string, Record<string, number>>;
  damaged: Damaged;
  expenses: Expense[];
  settings: Settings;
  schedules: ReportSchedule[];
  catalogVersion: number;
  toast: string | null;

  login: (r: RoleId) => void;
  logout: () => void;
  reset: () => void;
  setCountryFilter: (c: CountryFilter) => void;
  can: (m: ModuleId, p: Perm) => boolean;
  log: (action: string, target: string) => void;
  notify: (msg: string) => void;

  advanceOrder: (no: string) => void;
  bookCourier: (no: string, courier: string, service: string, parcels: number) => void;
  failDelivery: (no: string, reason: string) => void;
  cancelOrder: (no: string) => void;
  retryPayment: (no: string) => void;
  addNote: (no: string, text: string) => void;
  refund: (no: string, amount: number, reason: string) => string | null;
  createChannelOrder: (o: ChannelOrderInput, quiet?: boolean) => { no?: string; error?: string };

  updateProduct: (id: string, patch: Partial<Product>) => void;
  createProduct: (p: Product, quiet?: boolean) => string | null;
  duplicateProduct: (id: string) => void;
  archiveProduct: (id: string, archived: boolean) => void;
  adjustStock: (id: string, country: CountryCode, delta: number, reason: string, quiet?: boolean, whId?: string) => string | null;
  transferStock: (id: string, fromWh: string, toWh: string, qty: number) => string | null;
  markDamaged: (id: string, country: CountryCode, qty: number, writeOff: boolean, whId?: string) => string | null;
  postCount: (whId: string, counts: Record<string, number>) => number;
  saveWarehouse: (w: Warehouse, isNew: boolean) => string | null;
  deleteWarehouse: (id: string, moveStock: boolean) => string | null;
  setPrimaryWarehouse: (id: string) => void;
  setWarehouseActive: (id: string, active: boolean) => string | null;

  saveSupplier: (s: Supplier) => string | null;
  savePo: (po: PurchaseOrder) => string | null;
  setPoStatus: (id: string, status: PurchaseOrder['status']) => void;
  receivePo: (id: string, qtys: Record<string, number>) => string | null;

  createReturn: (r: Omit<ReturnCase, 'id' | 'history' | 'daysAgo' | 'status'>) => string;
  setReturn: (id: string, status: ReturnStatus, note?: string, condition?: ReturnCase['condition']) => string | null;

  saveCoupon: (c: CouponRow) => string | null;
  toggleCoupon: (code: string) => void;
  saveBanner: (b: Banner) => void;
  setBannerStatus: (id: string, status: Banner['status']) => void;
  moderateReview: (id: string, approve: boolean) => void;
  ticketUpdate: (id: string, patch: Partial<Ticket>, logText?: string) => void;
  ticketReply: (id: string, text: string, note?: boolean) => void;
  createTicket: (t: { customerId: string; subject: string; priority: Ticket['priority']; channel: Ticket['channel']; message: string }) => string;
  setCountry: (c: CountryCode, patch: Partial<CountrySettings>) => void;
  saveZone: (z: Zone) => void;
  removeZone: (id: string) => void;
  setPerm: (r: RoleId, m: ModuleId, p: Perm, v: boolean) => void;
  saveStaff: (s: Staff) => string | null;
  setStaff: (id: string, patch: Partial<Staff>, action: string) => void;
  revokeSession: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  retryEvent: (id: string) => void;
  setIntegration: (name: string, status: string) => void;
  addExpense: (e: Expense) => void;
  saveSchedule: (s: ReportSchedule) => string | null;
  toggleSchedule: (id: string) => void;
  removeSchedule: (id: string) => void;
  logExport: (what: string, rows: number, format: string, how: 'download' | 'copy' | 'email') => void;
  setExpense: (i: number, status: Expense['status']) => void;
}

export const nowStamp = () => '29 Nov ' + new Date().toTimeString().slice(0, 5);
const initialCountries = (): Record<CountryCode, CountrySettings> =>
  Object.fromEntries(Object.values(COUNTRIES).map((c) => [c.code, { enabled: c.enabled !== false, cod: c.cod, codMax: c.codMax, freeOver: c.freeOver, tax: Math.round(c.tax * 100), std: c.ship.standard, exp: c.ship.express }])) as Record<CountryCode, CountrySettings>;

/** Keep the storefront's coupon table in step with the admin list. */
function syncCoupon(c: CouponRow) {
  const exhausted = c.limit > 0 && c.used >= c.limit;
  if (!c.active || exhausted) { delete COUPONS[c.code]; return; }
  const cat = c.scope.startsWith('Category: ') ? (c.scope.slice(10).toLowerCase() as Coupon['cat']) : undefined;
  const label = c.type === 'Percent' ? { en: `${c.value}% off${cat ? ' ' + c.scope.slice(10) : ''}`, ar: `خصم ${c.value}%` } : c.type === 'Fixed' ? { en: `${c.value} off orders over ${c.min}`, ar: `خصم ${c.value}` } : { en: 'Free standard delivery', ar: 'توصيل عادي مجاني' };
  COUPONS[c.code] = { code: c.code, type: c.type === 'Percent' ? 'pct' : c.type === 'Fixed' ? 'fix' : 'ship', value: c.value, min: c.min, countries: c.countries, label, cat };
}

function seedReturns(orders: AdminOrder[]): ReturnCase[] {
  const delivered = orders.filter((o) => o.step >= 6 && !o.cancelled);
  const mk = (o: AdminOrder, i: number, type: ReturnCase['type'], reason: string, status: ReturnStatus, daysAgo: number, source: ReturnCase['source'], history: string[]): ReturnCase => {
    const it = o.items[0]; const p = productById(it.id)!;
    return { id: 'RMA-' + (3021 - i), orderNo: o.no, customer: o.customer, country: o.country, type, reason, status, daysAgo, itemId: it.id, qty: 1, amount: Math.round(p.price * (1 + COUNTRIES[o.country].tax) * 100) / 100, source, history };
  };
  return [
    mk(delivered[0], 0, 'Return', 'Arrived damaged', 'Requested', 0, 'Storefront', ['Requested by customer on the storefront']),
    mk(delivered[2], 1, 'Exchange', 'Wrong colour sent', 'Approved', 1, 'Support', ['Opened by Sana Iqbal from TKT-4101', 'Approved: courier pickup booked']),
    mk(delivered[4], 2, 'Return', 'Changed my mind', 'Item received', 2, 'Storefront', ['Requested by customer', 'Approved', 'Item received at warehouse: resellable']),
    mk(delivered[6], 3, 'Replacement', 'Stopped working after a week', 'Refunded', 5, 'Support', ['Opened from support', 'Approved', 'Item received: damaged', 'Refund issued to card']),
  ].map((r, i) => (i === 2 ? { ...r, condition: 'Resellable' } : i === 3 ? { ...r, condition: 'Damaged' } : r));
}

const fresh = () => {
  const orders = seedOrders();
  syncPrimaryNames(WAREHOUSE_LIST);
  COUPON_ROWS.forEach(syncCoupon);
  return {
    orders, customers: CUSTOMERS.map((c) => ({ ...c })), tickets: TICKETS.map((t) => ({ ...t, thread: [...t.thread] })),
    coupons: COUPON_ROWS.map((c) => ({ ...c })), integrations: INTEGRATIONS.map((i) => ({ ...i })),
    failed: FAILED_EVENTS.map((f) => ({ ...f })), audit: [...AUDIT_SEED], perms: defaultPerms(), countries: initialCountries(),
    suppliers: SUPPLIERS.map((s) => ({ ...s, products: [...s.products] })), pos: PURCHASE_ORDERS.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l })) })),
    warehouses: WAREHOUSE_LIST.map((w) => ({ ...w })), whStock: structuredClone(WH_STOCK_SEED),
    returns: seedReturns(orders), staff: STAFF.map((s) => ({ ...s })), sessions: SESSIONS.map((s) => ({ ...s })), zones: ZONES.map((z) => ({ ...z })),
    damaged: { p2: { AE: 1 }, p6: { SA: 2 } } as Damaged, expenses: EXPENSES.map((e) => ({ ...e })) as Expense[],
    settings: { lowStock: 3, enforceMfa: true, sessionMins: 30, passwordMin: 12, ipAllowlist: false },
    schedules: SCHEDULES.map((x) => ({ ...x })),
  };
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const primaryOf = (list: Warehouse[], c: CountryCode) => list.find((w) => w.country === c && w.primary);
/** Units of a product at a warehouse. The primary holds whatever the country total leaves after the other warehouses. */
export function qtyAt(w: Warehouse, productId: string, st: { warehouses: Warehouse[]; whStock: Record<string, Record<string, number>> }) {
  if (!w.primary) return st.whStock[w.id]?.[productId] ?? 0;
  const total = useShop.getState().stock[productId]?.[w.country] ?? 0;
  const others = st.warehouses.filter((x) => x.country === w.country && !x.primary).reduce((s, x) => s + (st.whStock[x.id]?.[productId] ?? 0), 0);
  return Math.max(0, total - others);
}
export const warehouseUnits = (w: Warehouse, st: { warehouses: Warehouse[]; whStock: Record<string, Record<string, number>> }) => PRODUCTS.reduce((s, p) => s + qtyAt(w, p.id, st), 0);
function syncPrimaryNames(list: Warehouse[]) {
  list.filter((w) => w.primary).forEach((w) => { WAREHOUSES[w.country] = { id: w.id, name: w.name, type: w.type }; COUNTRIES[w.country].warehouse = w.name; });
}
const STEP_NAMES = ['Placed', 'Payment verified', 'Accepted', 'Picked & packed', 'Dispatched', 'In transit', 'Delivered', 'Reconciled'];

export const useAdmin = create<AdminState>((set, get) => ({
  authed: false,
  role: 'super',
  countryFilter: 'ALL',
  catalogVersion: 0,
  toast: null,
  ...fresh(),

  login: (role) => set({ authed: true, role, countryFilter: ROLES[role].country ?? 'ALL' }),
  logout: () => set({ authed: false }),
  reset: () => { set({ ...fresh(), countryFilter: ROLES[get().role].country ?? 'ALL' }); get().notify('Demo data restored'); },
  setCountryFilter: (countryFilter) => set({ countryFilter: ROLES[get().role].country ?? countryFilter }),
  can: (m, p) => !!get().perms[get().role]?.[m]?.[p],
  log: (action, target) => set({ audit: [{ at: nowStamp(), who: ROLES[get().role].person, action, target }, ...get().audit] }),
  notify: (msg) => { clearTimeout(toastTimer); set({ toast: msg }); toastTimer = setTimeout(() => set({ toast: null }), 2600); },

  advanceOrder: (no) => {
    const o = get().orders.find((x) => x.no === no);
    if (!o || o.cancelled || o.step >= 7 || o.payState === 'Failed') return;
    const step = o.step + 1;
    const courier = step === 4 && !o.courier ? `${o.country}-${770000 + Math.floor(Math.random() * 9999)}` : o.courier;
    const payState = step === 6 && o.payState === 'COD due' ? 'COD collected' : step === 7 && o.payState === 'Payout pending' ? 'Paid out' : o.payState;
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, step, courier, payState, failedDelivery: step === 6 ? false : x.failedDelivery } : x)) });
    get().log(`Order stage → ${STEP_NAMES[step]}`, no);
  },
  bookCourier: (no, courier, service, parcels) => {
    const o = get().orders.find((x) => x.no === no);
    if (!o) return;
    const ref = `${o.country}-${770000 + Math.floor(Math.random() * 9999)}`;
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, step: 4, courier: ref, carrier: courier, notes: [...x.notes, `${courier} booked · ${service} · ${parcels} parcel${parcels > 1 ? 's' : ''} · label ${ref}`] } : x)) });
    get().log(`Courier booked (${courier}), order dispatched`, no);
    get().notify(`Label ${ref} created. Customer notified.`);
  },
  failDelivery: (no, reason) => {
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, failedDelivery: true, notes: [...x.notes, `Delivery attempt failed: ${reason}. Re-attempt scheduled for tomorrow.`] } : x)) });
    get().log(`Failed delivery recorded (${reason})`, no);
    get().notify('Failed delivery logged. Re-attempt scheduled.');
  },
  cancelOrder: (no) => {
    const o = get().orders.find((x) => x.no === no);
    if (!o) return;
    const wh = o.whId && get().warehouses.some((w) => w.id === o.whId) ? o.whId : undefined;
    o.items.forEach((it) => get().adjustStock(it.id, o.country, it.qty, `Order cancelled ${no}`, true, wh));
    const paid = o.payState === 'Paid' || o.pay === 'marketplace';
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, cancelled: true, payState: paid ? 'Refunded' : x.payState, refunded: paid ? x.total : x.refunded, commission: x.pay === 'marketplace' ? 0 : x.commission } : x)) });
    get().log('Order cancelled, stock released', no);
    get().notify('Order cancelled. Stock released to warehouse.');
  },
  retryPayment: (no) => {
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, payState: 'Paid', step: 2, notes: [...x.notes, 'Payment retried via Stripe: succeeded.'] } : x)) });
    get().log('Payment retried (succeeded)', no);
    get().notify('Payment retried and captured');
  },
  addNote: (no, text) => set({ orders: get().orders.map((x) => (x.no === no ? { ...x, notes: [...x.notes, text] } : x)) }),
  refund: (no, amount, reason) => {
    const o = get().orders.find((x) => x.no === no);
    if (!o) return 'Order not found';
    const left = o.total - o.refunded;
    if (!(amount > 0) || amount > left + 0.001) return `Enter an amount between 0 and ${left.toFixed(2)} AED`;
    const refunded = o.refunded + amount;
    set({ orders: get().orders.map((x) => (x.no === no ? { ...x, refunded, payState: refunded >= x.total - 0.001 ? 'Refunded' : 'Partially refunded', notes: [...x.notes, `Refund ${amount.toFixed(2)} AED: ${reason}`] } : x)) });
    get().log(`Refund ${amount.toFixed(2)} AED (${reason})`, no);
    get().notify(o.pay === 'card' ? 'Refund submitted to Stripe' : o.pay === 'marketplace' ? `Refund recorded. Issue it in the ${CHANNELS[o.source].label} seller portal.` : 'Refund recorded (bank transfer to customer)');
    return null;
  },
  createChannelOrder: (o, quiet) => {
    const st = get();
    const ch = CHANNELS[o.channel];
    if (!ch) return { error: 'Choose a sales channel' };
    const c = COUNTRIES[o.country];
    const market = isMarketplace(o.channel);
    const ref = o.extRef?.trim();
    if (market && !ref) return { error: `Enter the ${ch.label} order ID` };
    const dupe = ref && st.orders.find((x) => x.source === o.channel && x.extRef === ref && !x.cancelled);
    if (dupe) return { error: `${ch.label} order ${ref} is already entered as ${dupe.no}` };
    // Merge repeated products into one line
    const lines: OrderLine[] = [];
    o.lines.forEach((l) => { const x = lines.find((y) => y.id === l.id && y.price === l.price); if (x) x.qty += l.qty; else lines.push({ ...l }); });
    if (!lines.length) return { error: 'Add at least one product' };
    const w = o.whId ? st.warehouses.find((x) => x.id === o.whId) : primaryOf(st.warehouses, o.country);
    if (!w || w.country !== o.country) return { error: `Choose a warehouse in ${c.name.en}` };
    if (!w.active) return { error: `${w.name} is inactive` };
    for (const l of lines) {
      const p = productById(l.id);
      if (!p || p.status === 'Archived') return { error: 'One of the products is not available' };
      if (!Number.isInteger(l.qty) || l.qty < 1) return { error: `Enter a whole quantity for ${p.sku}` };
      if (l.price !== undefined && !(l.price > 0)) return { error: `Enter a selling price for ${p.sku}` };
      if (!p.countries.includes(o.country)) return { error: `${p.sku} is not listed in ${c.name.en}` };
      const avail = qtyAt(w, p.id, st);
      if (l.qty > avail) return { error: `${p.sku}: only ${avail} in stock at ${w.name}` };
    }
    let customerId = o.customerId, customer = '';
    if (customerId) {
      const cu = st.customers.find((x) => x.id === customerId);
      if (!cu) return { error: 'Choose a customer' };
      customer = cu.name;
    } else if (o.buyer?.name.trim()) {
      const cu = findOrCreateCustomer({ name: o.buyer.name.trim(), email: `${o.buyer.name.trim().toLowerCase().replace(/\s+/g, '.')}@${ch.code.toLowerCase()}.buyer`, phone: o.buyer.phone }, o.country);
      customerId = cu.id; customer = cu.name;
    } else if (market) { customerId = 'MKT-' + ch.code; customer = `${ch.label} customer`; }
    else return { error: 'Choose a customer' };
    if (o.pay === 'cod' && !st.countries[o.country].cod) return { error: 'Cash on delivery is off for this country' };
    const sub = lines.reduce((s2, l) => s2 + lineAed(l), 0);
    const ship = market ? 0 : sub >= c.freeOver ? 0 : c.ship.standard;
    const total = Math.round((sub * (1 + c.tax) + ship) * 100) / 100;
    const pct = market ? (o.commissionPct ?? ch.commission) : 0;
    const seq = Math.max(899, ...st.orders.map((x) => Number(x.no.slice(-6))).filter((n) => n >= 900)) + 1;
    const no = 'TNG-2026-' + String(seq).padStart(6, '0');
    lines.forEach((l) => get().adjustStock(l.id, o.country, -l.qty, `Sold on ${ch.label} ${no}`, true, w.id));
    const order: AdminOrder = {
      no, daysAgo: 0, country: o.country, customerId: customerId!, customer, items: lines, total,
      pay: market ? 'marketplace' : o.pay, payState: market ? 'Payout pending' : o.pay === 'card' ? 'Pending' : 'COD due',
      step: market ? 2 : 0, source: o.channel, refunded: 0, extRef: ref || undefined, whId: w.id,
      commission: market ? Math.round(total * pct) / 100 : undefined,
      notes: [market ? `Keyed in from ${ch.label} seller portal · order ${ref}. Stock taken from ${w.id}.` : `Manual ${ch.label} order. Stock reserved at ${w.id}.`, ...(o.note?.trim() ? [o.note.trim()] : [])],
    };
    set({ orders: [order, ...get().orders] });
    get().log(market ? `${ch.label} order entered (${ref})` : `Manual order created (${ch.label})`, no);
    if (!quiet) get().notify(market ? `${no} created from ${ch.label}. Stock updated at ${w.id}.` : `Order ${no} created. ${o.pay === 'card' ? 'Payment link sent (demo).' : 'Cash on delivery.'}`);
    return { no };
  },

  updateProduct: (id, patch) => {
    const p = productById(id);
    if (!p) return;
    const before = p.price;
    Object.assign(p, patch);
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(patch.price !== undefined && patch.price !== before ? `Price changed ${before} → ${patch.price} AED` : 'Product updated', p.sku);
    get().notify('Product saved. Storefront updated.');
  },
  createProduct: (p, quiet) => {
    if (PRODUCTS.some((x) => x.sku === p.sku)) return 'That SKU already exists';
    PRODUCTS.push(p);
    useShop.setState({ stock: { ...useShop.getState().stock, [p.id]: { ...p.stock } } });
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(`Product created (${p.status.toLowerCase()})`, p.sku);
    if (!quiet) get().notify(`Product created as ${p.status.toLowerCase()}`);
    return null;
  },
  duplicateProduct: (id) => {
    const p = productById(id);
    if (!p) return;
    const sku = nextSku(p.cat);
    const copy: Product = { ...structuredClone(p), id: p.id + '-c' + Date.now().toString(36), sku, status: 'Draft', stock: { AE: 0, SA: 0, IN: 0 }, sold: 0 };
    get().createProduct(copy);
  },
  archiveProduct: (id, archived) => {
    const p = productById(id);
    if (!p) return;
    p.status = archived ? 'Archived' : 'Draft';
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(archived ? 'Product archived (hidden from store)' : 'Product restored as draft', p.sku);
    get().notify(archived ? 'Product archived. Order history is kept.' : 'Product restored as draft');
  },
  adjustStock: (id, country, delta, reason, quiet, whId) => {
    const shop = useShop.getState();
    const st = get();
    const w = whId ? st.warehouses.find((x) => x.id === whId) : primaryOf(st.warehouses, country);
    if (!w) return 'Choose a warehouse';
    const cur = qtyAt(w, id, st);
    if (!delta) return 'Enter a quantity change';
    if (!reason) return 'Choose a reason';
    if (cur + delta < 0) return `Stock cannot go below zero (currently ${cur} at ${w.name})`;
    if (!w.primary) set({ whStock: { ...st.whStock, [w.id]: { ...st.whStock[w.id], [id]: cur + delta } } });
    useShop.setState({ stock: { ...shop.stock, [id]: { ...shop.stock[id], [w.country]: (shop.stock[id]?.[w.country] ?? 0) + delta } } });
    get().log(`Stock ${delta > 0 ? '+' : ''}${delta} (${reason})`, `${productById(id)?.sku} @ ${w.id}`);
    if (!quiet) get().notify('Stock adjustment posted');
    return null;
  },
  transferStock: (id, fromWh, toWh, qty) => {
    const st = get();
    const a = st.warehouses.find((x) => x.id === fromWh), b = st.warehouses.find((x) => x.id === toWh);
    if (!a || !b || a.id === b.id) return 'Choose two different warehouses';
    if (!(qty > 0)) return 'Enter a quantity to move';
    if (!b.active) return `${b.name} is inactive`;
    const p = productById(id);
    if (p && !p.countries.includes(b.country)) return `${p.name.en} is not sold in ${COUNTRIES[b.country].name.en}`;
    if (qtyAt(a, id, st) < qty) return `Only ${qtyAt(a, id, st)} available at ${a.name}`;
    get().adjustStock(id, a.country, -qty, `Transfer to ${b.id}`, true, a.id);
    get().adjustStock(id, b.country, qty, `Transfer from ${a.id}`, true, b.id);
    get().notify(`Transfer recorded: ${qty} units ${a.id} → ${b.id}`);
    return null;
  },
  markDamaged: (id, country, qty, writeOff, whId) => {
    if (!(qty > 0)) return 'Enter a quantity';
    if (writeOff) {
      const d = get().damaged[id]?.[country] ?? 0;
      if (qty > d) return `Only ${d} units are in quarantine`;
      set({ damaged: { ...get().damaged, [id]: { ...get().damaged[id], [country]: d - qty } } });
      get().log(`Damaged stock written off (${qty})`, `${productById(id)?.sku} @ ${country}`);
      get().notify('Written off. Cost posted to finance.');
      return null;
    }
    const e = get().adjustStock(id, country, -qty, 'Damaged / unsellable', true, whId);
    if (e) return e;
    set({ damaged: { ...get().damaged, [id]: { ...get().damaged[id], [country]: (get().damaged[id]?.[country] ?? 0) + qty } } });
    get().notify('Moved to quarantine. No longer sellable.');
    return null;
  },
  postCount: (whId, counts) => {
    const w = get().warehouses.find((x) => x.id === whId);
    if (!w) return 0;
    let lines = 0;
    Object.entries(counts).forEach(([id, n]) => {
      const cur = qtyAt(w, id, get());
      if (Number.isFinite(n) && n >= 0 && n !== cur) { get().adjustStock(id, w.country, n - cur, 'Count variance', true, w.id); lines++; }
    });
    get().log(`Stock count posted (${lines} variance line${lines === 1 ? '' : 's'})`, w.name);
    get().notify(lines ? `Count posted. ${lines} line${lines === 1 ? '' : 's'} adjusted.` : 'Count matches the system. Nothing to adjust.');
    return lines;
  },
  saveWarehouse: (w, isNew) => {
    const st = get();
    if (!w.name.trim() || !w.city.trim()) return 'Name and city are required';
    if (!/^[A-Z0-9-]{3,12}$/.test(w.id)) return 'Code must be 3–12 capital letters, digits or dashes (e.g. WH-JED)';
    if (isNew && st.warehouses.some((x) => x.id === w.id)) return 'That code is already used';
    const exists = isNew ? undefined : st.warehouses.find((x) => x.id === w.id);
    if (st.warehouses.some((x) => x.id !== w.id && x.name.trim().toLowerCase() === w.name.trim().toLowerCase())) return 'Another warehouse already has that name';
    if (exists && exists.country !== w.country && warehouseUnits(exists, st) > 0) return 'Move this warehouse\'s stock out before changing its country';
    if (exists && exists.primary && exists.country !== w.country) return 'A primary warehouse cannot change country. Make another warehouse primary first.';
    const list = exists ? st.warehouses.map((x) => (x.id === w.id ? { ...w, primary: x.primary } : x)) : [...st.warehouses, { ...w, primary: false }];
    set({ warehouses: list });
    syncPrimaryNames(list);
    get().log(exists ? 'Warehouse updated' : 'Warehouse added', `${w.id} · ${w.name}`);
    get().notify(exists ? 'Warehouse saved' : `${w.name} added. Receive or transfer stock into it.`);
    return null;
  },
  deleteWarehouse: (id, moveStock) => {
    const st = get();
    const w = st.warehouses.find((x) => x.id === id);
    if (!w) return 'Not found';
    if (w.primary) return 'This is the primary warehouse for its country. Make another warehouse primary first.';
    const units = warehouseUnits(w, st);
    if (units > 0 && !moveStock) return `${units} units are still stored here`;
    // Stock held here rolls into the country's primary warehouse (country totals are unchanged).
    const whStock = { ...st.whStock }; delete whStock[id];
    set({ warehouses: st.warehouses.filter((x) => x.id !== id), whStock });
    get().log(units ? `Warehouse deleted, ${units} units moved to ${primaryOf(st.warehouses, w.country)?.id}` : 'Warehouse deleted', `${w.id} · ${w.name}`);
    get().notify(units ? `${w.name} deleted. ${units} units moved to ${primaryOf(st.warehouses, w.country)?.name}.` : `${w.name} deleted`);
    return null;
  },
  setPrimaryWarehouse: (id) => {
    const st = get();
    const w = st.warehouses.find((x) => x.id === id);
    if (!w || w.primary) return;
    const old = primaryOf(st.warehouses, w.country);
    const whStock = { ...st.whStock };
    if (old) whStock[old.id] = Object.fromEntries(PRODUCTS.map((p) => [p.id, qtyAt(old, p.id, st)]).filter(([, n]) => (n as number) > 0));
    delete whStock[w.id];
    const list = st.warehouses.map((x) => (x.country === w.country ? { ...x, primary: x.id === id, active: x.id === id ? true : x.active } : x));
    set({ warehouses: list, whStock });
    syncPrimaryNames(list);
    get().log(`Primary warehouse for ${COUNTRIES[w.country].name.en} set`, w.id);
    get().notify(`${w.name} now fulfils ${COUNTRIES[w.country].name.en} orders`);
  },
  setWarehouseActive: (id, active) => {
    const w = get().warehouses.find((x) => x.id === id);
    if (!w) return 'Not found';
    if (w.primary && !active) return 'The primary warehouse cannot be deactivated';
    set({ warehouses: get().warehouses.map((x) => (x.id === id ? { ...x, active } : x)) });
    get().log(active ? 'Warehouse reactivated' : 'Warehouse deactivated', w.id);
    get().notify(active ? `${w.name} is active` : `${w.name} deactivated. It no longer receives stock.`);
    return null;
  },

  saveSupplier: (s) => {
    if (!s.name.trim() || !s.email.trim()) return 'Name and email are required';
    const exists = get().suppliers.some((x) => x.id === s.id);
    set({ suppliers: exists ? get().suppliers.map((x) => (x.id === s.id ? s : x)) : [s, ...get().suppliers] });
    get().log(exists ? 'Supplier updated' : 'Supplier added', s.name);
    get().notify(exists ? 'Supplier saved' : 'Supplier added');
    return null;
  },
  savePo: (po) => {
    if (!po.lines.length || po.lines.some((l) => !(l.qty > 0) || !(l.cost >= 0))) return 'Add at least one line with a quantity';
    const exists = get().pos.some((x) => x.id === po.id);
    set({ pos: exists ? get().pos.map((x) => (x.id === po.id ? po : x)) : [po, ...get().pos] });
    get().log(exists ? 'Purchase order updated' : `Purchase order created (${po.status})`, po.id);
    get().notify(po.status === 'Ordered' ? `${po.id} sent to supplier (demo email)` : `${po.id} saved as draft`);
    return null;
  },
  setPoStatus: (id, status) => {
    set({ pos: get().pos.map((x) => (x.id === id ? { ...x, status } : x)) });
    get().log(`Purchase order ${status.toLowerCase()}`, id);
    get().notify(status === 'Ordered' ? `${id} sent to supplier (demo email)` : `${id} ${status.toLowerCase()}`);
  },
  receivePo: (id, qtys) => {
    const po = get().pos.find((x) => x.id === id);
    if (!po) return 'Not found';
    const total = Object.values(qtys).reduce((a, b) => a + (b || 0), 0);
    if (!(total > 0)) return 'Enter the quantities received';
    po.lines.forEach((l) => { const q = qtys[l.id] || 0; if (q > 0) get().adjustStock(l.id, po.warehouse, q, `Goods received ${po.id}`, true); });
    const ordered = po.lines.reduce((s, l) => s + l.qty, 0);
    const got = (po.receivedQty ?? 0) + total;
    set({ pos: get().pos.map((x) => (x.id === id ? { ...x, receivedQty: got, status: got >= ordered ? 'Received' : 'Partially received', received: '29 Nov' } : x)) });
    get().log(`Goods received (${total} units)`, id);
    get().notify(`${total} units added to ${COUNTRIES[po.warehouse].warehouse}`);
    return null;
  },

  createReturn: (r) => {
    const id = 'RMA-' + (3022 + get().returns.length);
    set({ returns: [{ ...r, id, status: 'Requested', daysAgo: 0, history: [r.source === 'Storefront' ? 'Requested by customer on the storefront' : `Opened by ${ROLES[get().role].person}`] }, ...get().returns] });
    get().log(`Return case opened (${r.type})`, `${id} · ${r.orderNo}`);
    return id;
  },
  setReturn: (id, status, note, condition) => {
    const r = get().returns.find((x) => x.id === id);
    if (!r) return 'Not found';
    if (status === 'Item received' && condition) {
      if (condition === 'Resellable') get().adjustStock(r.itemId, r.country, r.qty, `Customer return ${id}`, true);
      else set({ damaged: { ...get().damaged, [r.itemId]: { ...get().damaged[r.itemId], [r.country]: (get().damaged[r.itemId]?.[r.country] ?? 0) + r.qty } } });
    }
    if (status === 'Refunded') {
      const o = get().orders.find((x) => x.no === r.orderNo);
      if (o) { const e = get().refund(o.no, Math.min(r.amount, o.total - o.refunded), `Return ${id}`); if (e) return e; }
    }
    if (status === 'Exchanged') {
      const avail = useShop.getState().stock[r.itemId]?.[r.country] ?? 0;
      if (avail < r.qty) return 'No stock available to send a replacement';
      get().adjustStock(r.itemId, r.country, -r.qty, `Exchange sent ${id}`, true);
    }
    const line = { Approved: 'Approved: courier pickup booked', 'Item received': `Item received at warehouse: ${condition?.toLowerCase() ?? 'checked'}`, Refunded: 'Refund issued to original payment method', Exchanged: 'Replacement dispatched', Rejected: `Rejected${note ? ': ' + note : ''}`, Requested: 'Reopened' }[status];
    set({ returns: get().returns.map((x) => (x.id === id ? { ...x, status, condition: condition ?? x.condition, history: [...x.history, line] } : x)) });
    get().log(`Return ${status.toLowerCase()}`, id);
    if (status !== 'Refunded') get().notify(`${id}: ${line}`);
    return null;
  },

  saveCoupon: (c) => {
    const exists = get().coupons.some((x) => x.code === c.code);
    if (!c.code.trim()) return 'Enter a code';
    if (c.type === 'Percent' && !(c.value > 0 && c.value <= 90)) return 'Percent discount must be between 1 and 90';
    if (c.type === 'Fixed' && !(c.value > 0)) return 'Enter a discount amount';
    if (!c.countries.length) return 'Choose at least one country';
    set({ coupons: exists ? get().coupons.map((x) => (x.code === c.code ? c : x)) : [c, ...get().coupons] });
    syncCoupon(c);
    get().log(exists ? 'Coupon updated' : 'Coupon created', c.code);
    get().notify(exists ? 'Coupon updated. Live at checkout.' : 'Coupon created. Live at checkout.');
    return null;
  },
  toggleCoupon: (code) => {
    const c = get().coupons.find((x) => x.code === code);
    if (!c) return;
    const next = { ...c, active: !c.active };
    set({ coupons: get().coupons.map((x) => (x.code === code ? next : x)) });
    syncCoupon(next);
    get().log(next.active ? 'Coupon activated' : 'Coupon paused', code);
    get().notify(next.active ? `${code} is live at checkout` : `${code} paused. Checkout no longer accepts it.`);
  },
  saveBanner: (b) => {
    const list = useShop.getState().banners;
    const exists = list.some((x) => x.id === b.id);
    useShop.setState({ banners: exists ? list.map((x) => (x.id === b.id ? b : x)) : [...list, b] });
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(exists ? 'Banner updated' : 'Banner created', b.title.en);
    get().notify(b.status === 'Live' ? 'Banner saved. Live on the homepage.' : 'Banner saved');
  },
  setBannerStatus: (id, status) => {
    useShop.setState({ banners: useShop.getState().banners.map((x) => (x.id === id ? { ...x, status } : x)) });
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(`Banner ${status.toLowerCase()}`, id);
    get().notify(status === 'Live' ? 'Banner is live on the homepage' : status === 'Paused' ? 'Banner hidden from the homepage' : 'Banner scheduled');
  },
  moderateReview: (id, approve) => {
    useShop.setState({ reviews: useShop.getState().reviews.map((r) => (r.id === id ? { ...r, approved: approve, rejected: !approve } : r)) });
    set({ catalogVersion: get().catalogVersion + 1 });
    get().log(approve ? 'Review approved' : 'Review rejected', id);
    get().notify(approve ? 'Review published on the product page' : 'Review rejected and hidden');
  },
  ticketUpdate: (id, patch, logText) => { set({ tickets: get().tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)) }); if (logText) get().log(logText, id); },
  ticketReply: (id, text, note) => {
    set({ tickets: get().tickets.map((t) => (t.id === id ? { ...t, status: note ? t.status : 'Pending', thread: [...t.thread, { from: note ? 'note' : 'agent', text, at: 'now' }] } : t)) });
    get().notify(note ? 'Internal note added' : 'Reply sent to customer (demo)');
  },
  createTicket: ({ customerId, subject, priority, channel, message }) => {
    const id = 'TKT-' + (4103 + get().tickets.length);
    set({ tickets: [{ id, customerId, subject, priority, status: 'Open', assignee: ROLES[get().role].person, daysAgo: 0, channel, thread: [{ from: 'customer', text: message, at: 'now' }] }, ...get().tickets] });
    get().log('Ticket opened by staff', id);
    get().notify(`${id} created`);
    return id;
  },
  setCountry: (c, patch) => {
    set({ countries: { ...get().countries, [c]: { ...get().countries[c], ...patch } } });
    const real = COUNTRIES[c];
    if (patch.cod !== undefined) real.cod = patch.cod;
    if (patch.codMax !== undefined) real.codMax = patch.codMax;
    if (patch.freeOver !== undefined) real.freeOver = patch.freeOver;
    if (patch.enabled !== undefined) real.enabled = patch.enabled;
    if (patch.tax !== undefined) { real.tax = patch.tax / 100; real.taxName = { en: `${real.taxName.en.split(' ')[0]} ${patch.tax}%`, ar: `ضريبة ${patch.tax}%` }; }
    if (patch.std !== undefined) real.ship = { ...real.ship, standard: patch.std };
    if (patch.exp !== undefined) real.ship = { ...real.ship, express: patch.exp };
    if (patch.enabled === false && useShop.getState().country === c) {
      const next = (Object.keys(COUNTRIES) as CountryCode[]).find((x) => COUNTRIES[x].enabled !== false);
      if (next) useShop.getState().setCountry(next);
    }
    get().log(`Country settings changed: ${Object.keys(patch).join(', ')}`, real.name.en);
  },
  saveZone: (z) => {
    const exists = get().zones.some((x) => x.id === z.id);
    set({ zones: exists ? get().zones.map((x) => (x.id === z.id ? z : x)) : [...get().zones, z] });
    get().log(exists ? 'Delivery zone updated' : 'Delivery zone added', z.zone);
    get().notify('Delivery zone saved');
  },
  removeZone: (id) => {
    const z = get().zones.find((x) => x.id === id);
    set({ zones: get().zones.filter((x) => x.id !== id) });
    get().log('Delivery zone removed', z?.zone ?? id);
    get().notify('Delivery zone removed');
  },
  setPerm: (r, m, p, v) => {
    const perms = structuredClone(get().perms);
    perms[r][m] = { ...(perms[r][m] ?? { view: false, create: false, edit: false, export: false, delete: false }), [p]: v };
    set({ perms });
    get().log(`Permission ${v ? 'granted' : 'removed'}: ${m} · ${p}`, `Role: ${ROLES[r].name}`);
  },
  saveStaff: (s) => {
    if (!s.name.trim() || !/^\S+@\S+\.\S+$/.test(s.email)) return 'Enter a name and a valid work email';
    if (get().staff.some((x) => x.email === s.email && x.id !== s.id)) return 'That email already has an account';
    set({ staff: [...get().staff, s] });
    get().log(`Staff invited as ${ROLES[s.role].name}`, s.email);
    get().notify(`Invite sent to ${s.email}. 2FA setup required on first sign-in.`);
    return null;
  },
  setStaff: (id, patch, action) => {
    const s = get().staff.find((x) => x.id === id);
    set({ staff: get().staff.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
    if (patch.active === false) set({ sessions: get().sessions.filter((x) => x.who !== s?.name) });
    get().log(action, s?.name ?? id);
    get().notify(`${s?.name}: ${action.toLowerCase()}`);
  },
  revokeSession: (id) => {
    const s = get().sessions.find((x) => x.id === id);
    set({ sessions: get().sessions.filter((x) => x.id !== id) });
    get().log('Session revoked', `${s?.who} · ${s?.device}`);
    get().notify('Session signed out');
  },
  setSettings: (patch) => {
    set({ settings: { ...get().settings, ...patch } });
    get().log(`Security setting changed: ${Object.keys(patch).join(', ')}`, 'Platform');
    get().notify('Setting saved');
  },
  retryEvent: (id) => {
    set({ failed: get().failed.map((f) => (f.id === id ? { ...f, retries: f.retries + 1, state: 'Resolved' } : f)) });
    if (!get().failed.some((f) => f.system === 'Courier' && f.state !== 'Resolved')) set({ integrations: get().integrations.map((i) => (i.name.startsWith('Courier') ? { ...i, status: 'Connected', detail: 'All label requests processed', last: 'just now' } : i)) });
    get().log('Integration event retried', id);
    get().notify('Retried successfully');
  },
  setIntegration: (name, status) => {
    set({ integrations: get().integrations.map((i) => (i.name === name ? { ...i, status, last: status === 'Connected' ? 'just now' : '—', detail: status === 'Connected' ? 'Sandbox credentials verified · test mode' : i.detail } : i)) });
    get().log(`Integration ${status.toLowerCase()}`, name);
    get().notify(status === 'Connected' ? `${name} connected in test mode` : `${name} disconnected`);
  },
  saveSchedule: (sc) => {
    const emails = sc.to.split(',').map((e) => e.trim()).filter(Boolean);
    if (!emails.length || emails.some((e) => !/^\S+@\S+\.\S+$/.test(e))) return 'Enter one or more valid email addresses, separated by commas';
    const exists = get().schedules.some((x) => x.id === sc.id);
    set({ schedules: exists ? get().schedules.map((x) => (x.id === sc.id ? sc : x)) : [sc, ...get().schedules] });
    get().log(exists ? 'Report schedule updated' : 'Report schedule created', `${sc.id} · ${sc.every} ${sc.at}`);
    get().notify(exists ? 'Schedule saved' : `Scheduled. First email goes out ${sc.every === 'Daily' ? 'tomorrow' : 'on the next run'} at ${sc.at.split(' ').pop()}.`);
    return null;
  },
  toggleSchedule: (id) => {
    const sc = get().schedules.find((x) => x.id === id);
    if (!sc) return;
    set({ schedules: get().schedules.map((x) => (x.id === id ? { ...x, active: !x.active } : x)) });
    get().log(sc.active ? 'Report schedule paused' : 'Report schedule resumed', id);
    get().notify(sc.active ? 'Schedule paused' : 'Schedule resumed');
  },
  removeSchedule: (id) => { set({ schedules: get().schedules.filter((x) => x.id !== id) }); get().log('Report schedule deleted', id); get().notify('Schedule deleted'); },
  logExport: (what, rows, format, how) => get().log(`Exported ${what} (${rows} row${rows === 1 ? '' : 's'}, ${format.toUpperCase()}${how === 'copy' ? ', copied' : how === 'email' ? ', emailed' : ''})`, 'Reports'),
  addExpense: (e) => { set({ expenses: [e, ...get().expenses] }); get().log('Expense recorded', e.vendor); get().notify('Expense submitted for approval'); },
  setExpense: (i, status) => {
    const e = get().expenses[i];
    set({ expenses: get().expenses.map((x, j) => (j === i ? { ...x, status } : x)) });
    get().log(`Expense ${status.toLowerCase()}`, e?.vendor ?? '');
    get().notify(`Expense ${status.toLowerCase()}`);
  },
}));

function findOrCreateCustomer(cust: { name: string; email: string; phone: string }, country: CountryCode) {
  const st = useAdmin.getState();
  let customer = st.customers.find((c) => c.email === cust.email);
  if (!customer) {
    customer = { id: 'C-' + (2000 + st.customers.length), name: cust.name, email: cust.email, phone: cust.phone, country, joinedDaysAgo: 0, consent: false, tags: [] };
    useAdmin.setState({ customers: [customer, ...st.customers] });
  }
  return customer;
}

// Orders placed in the storefront appear in the admin straight away.
on('order', (o, cust) => {
  const customer = findOrCreateCustomer(cust, o.country);
  const st = useAdmin.getState();
  const coupons = o.coupon ? st.coupons.map((c) => (c.code === o.coupon ? { ...c, used: c.used + 1 } : c)) : st.coupons;
  coupons.filter((c) => c.code === o.coupon).forEach(syncCoupon);
  useAdmin.setState({
    coupons,
    orders: [{ no: o.ref, daysAgo: 0, country: o.country, customerId: customer.id, customer: customer.name, items: o.items.map((i) => ({ id: i.id, qty: i.qty })), total: o.total, pay: o.pay, payState: o.pay === 'card' ? 'Paid' : 'COD due', step: o.status, source: 'Web', notes: ['Placed on the storefront in this demo session.' + (o.coupon ? ` Coupon ${o.coupon} applied.` : '')], refunded: 0, fromStorefront: true }, ...st.orders],
  });
});

// Return requests from My orders open a case in Admin → Returns.
on('returnRequest', ({ ref, reason, country }, cust) => {
  const st = useAdmin.getState();
  const order = st.orders.find((o) => o.no === ref);
  const shopOrder = useShop.getState().orders.find((o) => o.ref === ref);
  const item = order?.items[0] ?? shopOrder?.items[0];
  const p = item ? productById(item.id) : undefined;
  const id = st.createReturn({ orderNo: ref, customer: cust.name, country, type: 'Return', reason, itemId: item?.id ?? 'p1', qty: 1, amount: Math.round((p?.price ?? 0) * (1 + COUNTRIES[country].tax) * 100) / 100, source: 'Storefront' });
  useAdmin.setState({ returns: useAdmin.getState().returns.map((r) => (r.id === id ? { ...r, fromStorefront: true } : r)) });
});

// Contact form messages arrive as tickets.
on('ticket', ({ id, subject, message }, cust) => {
  const customer = findOrCreateCustomer(cust, useShop.getState().country);
  useAdmin.setState({ tickets: [{ id, customerId: customer.id, subject, priority: 'Medium', status: 'Open', assignee: 'Unassigned', daysAgo: 0, channel: 'Web form', thread: [{ from: 'customer', text: message, at: 'now' }], fromStorefront: true }, ...useAdmin.getState().tickets] });
});

// New reviews land in the moderation queue.
on('review', () => useAdmin.setState({ catalogVersion: useAdmin.getState().catalogVersion + 1 }));

/** AED value of an order (totals are stored in AED). */
export const orderAed = (o: AdminOrder) => o.total;
export const inScope = (country: CountryCode, f: CountryFilter) => f === 'ALL' || f === country;
