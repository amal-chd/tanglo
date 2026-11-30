import { PRODUCTS, productById, COUNTRIES } from '../data/catalog';
import type { CountryCode } from '../lib/types';

export type RoleId = 'super' | 'country' | 'order' | 'warehouse' | 'finance' | 'marketing' | 'support' | 'content';
export type ModuleId = 'dashboard' | 'orders' | 'returns' | 'products' | 'reviews' | 'inventory' | 'suppliers' | 'customers' | 'support' | 'finance' | 'reports' | 'marketing' | 'cms' | 'countries' | 'roles' | 'integrations' | 'scope';
export type Perm = 'view' | 'create' | 'edit' | 'export' | 'delete';

export const TODAY = new Date(2026, 10, 29);
export const dayLabel = (daysAgo: number) => new Date(TODAY.getTime() - daysAgo * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export const ROLES: Record<RoleId, { name: string; desc: string; person: string; modules: ModuleId[]; country?: CountryCode }> = {
  super: { name: 'Super admin', desc: 'All countries, policies, accounts and configuration.', person: 'Noura Saeed', modules: ['dashboard', 'orders', 'returns', 'products', 'reviews', 'inventory', 'suppliers', 'customers', 'support', 'finance', 'reports', 'marketing', 'cms', 'countries', 'roles', 'integrations', 'scope'] },
  country: { name: 'Country manager', desc: 'Performance and staff for one country (UAE).', person: 'Rashid Khan', modules: ['dashboard', 'orders', 'returns', 'products', 'inventory', 'customers', 'support', 'finance', 'reports'], country: 'AE' },
  order: { name: 'Order manager', desc: 'Order handling, exceptions and fulfilment.', person: 'Maya Fernandes', modules: ['dashboard', 'orders', 'returns', 'inventory', 'customers', 'support'] },
  warehouse: { name: 'Warehouse staff', desc: 'Receipts, stock and dispatch for assigned warehouses.', person: 'Imran Ali', modules: ['inventory', 'suppliers', 'orders', 'returns'] },
  finance: { name: 'Finance staff', desc: 'Transactions, settlements and financial reports.', person: 'Leena Joseph', modules: ['dashboard', 'finance', 'reports', 'orders', 'returns', 'suppliers'] },
  marketing: { name: 'Marketing staff', desc: 'Banners, coupons and approved campaigns.', person: 'Omar Haddad', modules: ['dashboard', 'marketing', 'cms', 'reviews', 'customers', 'reports'] },
  support: { name: 'Customer support', desc: 'Customer requests and order information.', person: 'Sana Iqbal', modules: ['support', 'customers', 'orders', 'returns', 'reviews'] },
  content: { name: 'Content editor', desc: 'Pages, product copy and media.', person: 'Dana Youssef', modules: ['cms', 'products', 'reviews'] },
};

const ALL: Perm[] = ['view', 'create', 'edit', 'export', 'delete'];
const P = (...p: Perm[]) => Object.fromEntries(ALL.map((x) => [x, p.includes(x)])) as Record<Perm, boolean>;
export const MODULE_LABEL: Record<ModuleId, string> = {
  dashboard: 'Dashboard', orders: 'Orders', returns: 'Returns', products: 'Products', reviews: 'Reviews', inventory: 'Inventory', suppliers: 'Suppliers & POs', customers: 'Customers', support: 'Support',
  finance: 'Finance', reports: 'Reports', marketing: 'Marketing', cms: 'Content', countries: 'Countries & tax', roles: 'Roles & security', integrations: 'Integrations', scope: 'Project scope',
};
export function defaultPerms(): Record<RoleId, Partial<Record<ModuleId, Record<Perm, boolean>>>> {
  const out = {} as Record<RoleId, Partial<Record<ModuleId, Record<Perm, boolean>>>>;
  (Object.keys(ROLES) as RoleId[]).forEach((r) => {
    out[r] = {};
    ROLES[r].modules.forEach((m) => {
      out[r][m] = r === 'super' ? P(...ALL) : m === 'dashboard' || m === 'scope' ? P('view') :
        r === 'finance' && m === 'orders' ? P('view', 'export') : r === 'support' && m === 'orders' ? P('view', 'edit') :
        r === 'warehouse' && m === 'orders' ? P('view', 'edit') : r === 'finance' && (m === 'returns' || m === 'suppliers') ? P('view', 'export') :
        m === 'reports' ? P('view', 'export') : P('view', 'create', 'edit', 'export');
    });
  });
  return out;
}

export const WAREHOUSES: Record<CountryCode, { id: string; name: string; type: string }> = {
  AE: { id: 'WH-DXB', name: 'Dubai warehouse', type: 'Own' },
  SA: { id: 'WH-RUH', name: 'Riyadh warehouse', type: 'Own' },
  IN: { id: 'WH-BOM', name: 'Mumbai warehouse', type: '3PL partner' },
};

/** Every country has one primary (fulfilment) warehouse; extra warehouses hold explicit stock. */
export interface Warehouse { id: string; name: string; country: CountryCode; city: string; address: string; type: 'Own' | '3PL partner' | 'Dark store'; manager: string; capacity: number; active: boolean; primary: boolean }
export const WAREHOUSE_LIST: Warehouse[] = [
  { id: 'WH-DXB', name: 'Dubai warehouse', country: 'AE', city: 'Dubai', address: 'Al Quoz Industrial 3, Unit 14', type: 'Own', manager: 'Imran Ali', capacity: 2500, active: true, primary: true },
  { id: 'WH-AUH', name: 'Abu Dhabi hub', country: 'AE', city: 'Abu Dhabi', address: 'Mussafah M-26, Plot 9', type: 'Dark store', manager: 'Imran Ali', capacity: 600, active: true, primary: false },
  { id: 'WH-RUH', name: 'Riyadh warehouse', country: 'SA', city: 'Riyadh', address: 'Al Sulay, Exit 18, Bay 4', type: 'Own', manager: 'Faisal Rahman', capacity: 1800, active: true, primary: true },
  { id: 'WH-BOM', name: 'Mumbai warehouse', country: 'IN', city: 'Bhiwandi', address: 'Mankoli Logistics Park, Gala 22', type: '3PL partner', manager: 'Partner-managed', capacity: 3000, active: true, primary: true },
];
/** Opening stock held at the non-primary warehouses (included in the country totals). */
export const WH_STOCK_SEED: Record<string, Record<string, number>> = { 'WH-AUH': { p1: 4, p3: 6, p4: 8 } };

/** Where an order came from. Own channels plus the marketplaces staff key orders in from. */
export type MarketplaceId = 'Amazon' | 'Noon' | 'Trendyol' | 'Carrefour' | 'Temu' | 'Talabat' | 'Snoonu' | 'Rafeeq';
export type ChannelId = 'Web' | 'App' | 'WhatsApp' | 'Phone' | MarketplaceId;
export interface ChannelInfo { id: ChannelId; label: string; kind: 'own' | 'direct' | 'marketplace'; code: string; color: string; commission: number; refHint: string }
export const MARKETPLACES: MarketplaceId[] = ['Amazon', 'Noon', 'Trendyol', 'Carrefour', 'Temu', 'Talabat', 'Snoonu', 'Rafeeq'];
/** Commission rates are sample values for the demo; the real rate comes from each seller contract. */
export const CHANNELS: Record<ChannelId, ChannelInfo> = {
  Web: { id: 'Web', label: 'Website', kind: 'own', code: 'WEB', color: '#2453E0', commission: 0, refHint: '' },
  App: { id: 'App', label: 'Mobile app', kind: 'own', code: 'APP', color: '#5B7CF0', commission: 0, refHint: '' },
  WhatsApp: { id: 'WhatsApp', label: 'WhatsApp', kind: 'direct', code: 'WA', color: '#1F9D55', commission: 0, refHint: 'Chat or phone number' },
  Phone: { id: 'Phone', label: 'Phone', kind: 'direct', code: 'TEL', color: '#475467', commission: 0, refHint: 'Call reference' },
  Amazon: { id: 'Amazon', label: 'Amazon', kind: 'marketplace', code: 'AMZ', color: '#E47911', commission: 15, refHint: 'e.g. 403-7712093-5521846' },
  Noon: { id: 'Noon', label: 'Noon', kind: 'marketplace', code: 'NOON', color: '#C9A800', commission: 15, refHint: 'e.g. NAE40291837' },
  Trendyol: { id: 'Trendyol', label: 'Trendyol', kind: 'marketplace', code: 'TY', color: '#F27A1A', commission: 18, refHint: 'e.g. 10582736491' },
  Carrefour: { id: 'Carrefour', label: 'Carrefour', kind: 'marketplace', code: 'CRF', color: '#1E4FA3', commission: 12, refHint: 'e.g. CRF-883104' },
  Temu: { id: 'Temu', label: 'Temu', kind: 'marketplace', code: 'TEMU', color: '#FB7701', commission: 20, refHint: 'e.g. PO-211-0938471' },
  Talabat: { id: 'Talabat', label: 'Talabat', kind: 'marketplace', code: 'TLB', color: '#FF5A00', commission: 20, refHint: 'e.g. 9918273' },
  Snoonu: { id: 'Snoonu', label: 'Snoonu', kind: 'marketplace', code: 'SNO', color: '#D6202A', commission: 18, refHint: 'e.g. SN-551902' },
  Rafeeq: { id: 'Rafeeq', label: 'Rafeeq', kind: 'marketplace', code: 'RFQ', color: '#7A3FB8', commission: 18, refHint: 'e.g. RF-200417' },
};
export const isMarketplace = (c: ChannelId): c is MarketplaceId => CHANNELS[c].kind === 'marketplace';

export interface OrderLine { id: string; qty: number; /** AED unit price before tax when it differs from the catalogue price (marketplace listings) */ price?: number }
export const lineAed = (it: OrderLine) => (it.price ?? productById(it.id)!.price) * it.qty;

export interface AdminOrder {
  no: string; daysAgo: number; country: CountryCode; customerId: string; customer: string;
  items: OrderLine[]; total: number; // AED incl. tax/delivery
  pay: 'card' | 'cod' | 'marketplace'; payState: 'Paid' | 'Failed' | 'Pending' | 'COD due' | 'COD collected' | 'Refunded' | 'Partially refunded' | 'Payout pending' | 'Paid out';
  step: number; cancelled?: boolean; courier?: string; source: ChannelId; notes: string[]; refunded: number; fromStorefront?: boolean; failedDelivery?: boolean; carrier?: string;
  /** Marketplace order ID, commission withheld by the marketplace (AED) and the warehouse the stock left from */
  extRef?: string; commission?: number; whId?: string;
}
export const STEPS = ['Placed', 'Payment verified', 'Accepted', 'Picked & packed', 'Dispatched', 'In transit', 'Delivered', 'Reconciled'];

export interface Customer { id: string; name: string; email: string; phone: string; country: CountryCode; joinedDaysAgo: number; consent: boolean; tags: string[] }
export const CUSTOMERS: Customer[] = [
  { id: 'C-1042', name: 'Aisha Rahman', email: 'aisha.r@example.com', phone: '+971 50 123 4401', country: 'AE', joinedDaysAgo: 420, consent: true, tags: [] },
  { id: 'C-1017', name: 'Faisal Al Harbi', email: 'faisal.h@example.com', phone: '+966 55 210 3302', country: 'SA', joinedDaysAgo: 5, consent: false, tags: [] },
  { id: 'C-0981', name: 'Priya Menon', email: 'priya.m@example.com', phone: '+971 52 778 1203', country: 'AE', joinedDaysAgo: 610, consent: true, tags: ['VIP'] },
  { id: 'C-1061', name: 'Daniel Ortiz', email: 'daniel.o@example.com', phone: '+971 55 902 1104', country: 'AE', joinedDaysAgo: 2, consent: true, tags: [] },
  { id: 'C-0850', name: 'Rohan Gupta', email: 'rohan.g@example.com', phone: '+91 98200 11205', country: 'IN', joinedDaysAgo: 300, consent: true, tags: [] },
  { id: 'C-0712', name: 'Noor Al Qahtani', email: 'noor.q@example.com', phone: '+966 50 330 4406', country: 'SA', joinedDaysAgo: 520, consent: false, tags: [] },
  { id: 'C-0655', name: 'Hamad Al Mansoori', email: 'hamad.m@example.com', phone: '+971 56 410 9907', country: 'AE', joinedDaysAgo: 40, consent: false, tags: ['Abandoned checkout'] },
  { id: 'C-0933', name: 'Meera Nair', email: 'meera.n@example.com', phone: '+91 99300 22108', country: 'IN', joinedDaysAgo: 180, consent: true, tags: [] },
  { id: 'C-1003', name: 'Yusuf Demir', email: 'yusuf.d@example.com', phone: '+971 54 600 1209', country: 'AE', joinedDaysAgo: 90, consent: true, tags: [] },
  { id: 'C-0899', name: 'Reem Al Otaibi', email: 'reem.o@example.com', phone: '+966 53 550 6610', country: 'SA', joinedDaysAgo: 260, consent: true, tags: ['VIP'] },
];

// Deterministic sample orders across the last 14 days
function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
export function seedOrders(): AdminOrder[] {
  const rand = rng(42);
  const orders: AdminOrder[] = [];
  let n = 145;
  for (let d = 0; d < 14; d++) {
    // Slightly busier recent week so the sample shows healthy growth
    const perDay = 2 + Math.floor(rand() * 3) + (d < 7 ? 1 : 0);
    for (let k = 0; k < perDay; k++) {
      const cust = CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];
      const pool = PRODUCTS.filter((p) => p.countries.includes(cust.country));
      const items = [{ id: pool[Math.floor(rand() * pool.length)].id, qty: 1 + Math.floor(rand() * 2) }];
      if (rand() > 0.6) items.push({ id: pool[Math.floor(rand() * pool.length)].id, qty: 1 });
      const sub = items.reduce((s, it) => s + lineAed(it), 0);
      const c = COUNTRIES[cust.country];
      const total = Math.round((sub * (1 + c.tax) + (sub >= c.freeOver ? 0 : c.ship.standard)) * 100) / 100;
      const pay: 'card' | 'cod' = c.cod && rand() > 0.55 ? 'cod' : 'card';
      const step = d === 0 ? Math.floor(rand() * 4) : d < 3 ? 2 + Math.floor(rand() * 4) : d < 6 ? 5 + Math.floor(rand() * 2) : 7;
      orders.push({
        no: 'TNG-2026-' + String(n--).padStart(6, '0'), daysAgo: d, country: cust.country, customerId: cust.id, customer: cust.name, items, total, pay,
        payState: pay === 'card' ? 'Paid' : step >= 6 ? 'COD collected' : 'COD due', step, courier: step >= 4 ? `${cust.country}-${770000 + Math.floor(rand() * 9999)}` : undefined,
        source: rand() > 0.85 ? 'WhatsApp' : rand() > 0.5 ? 'App' : 'Web', notes: [], refunded: 0,
      });
    }
  }
  // Exceptions worth showing in a demo
  orders[1] = { ...orders[1], pay: 'card', payState: 'Failed', step: 0, courier: undefined, notes: ['Gateway: card declined (insufficient funds). Customer notified.'] };
  orders[5] = { ...orders[5], payState: 'Partially refunded', refunded: 60, notes: ['Partial refund 60 AED approved: item arrived scratched.'] };
  orders[3] = { ...orders[3], source: 'WhatsApp', notes: ['Manual order created by sales from WhatsApp chat.'] };
  // A share of orders came in through marketplaces and were keyed in by staff (totals unchanged, so charts stay stable)
  const mk: MarketplaceId[] = ['Amazon', 'Noon', 'Trendyol', 'Amazon', 'Carrefour', 'Noon', 'Talabat', 'Temu', 'Snoonu', 'Amazon', 'Rafeeq', 'Noon'];
  let m = 0;
  orders.forEach((o, i) => {
    if (i < 6 || i % 3 !== 0 || o.cancelled) return;
    const ch = mk[m++ % mk.length];
    const ref = { Amazon: `40${3 + (i % 5)}-${String(7712093 + i * 3711).slice(0, 7)}-${String(5521846 + i * 917).slice(0, 7)}`, Noon: `N${o.country}${40291837 + i * 113}`, Trendyol: String(10582736491 + i * 7919), Carrefour: `CRF-${883104 + i * 37}`, Temu: `PO-211-${String(938471 + i * 211).padStart(7, '0')}`, Talabat: String(9918273 + i * 41), Snoonu: `SN-${551902 + i * 13}`, Rafeeq: `RF-${200417 + i * 17}` }[ch];
    orders[i] = { ...o, source: ch, pay: 'marketplace', payState: o.daysAgo < 7 ? 'Payout pending' : 'Paid out', extRef: ref, commission: Math.round(o.total * CHANNELS[ch].commission) / 100, notes: [`Keyed in from ${CHANNELS[ch].label} seller portal · order ${ref}. Fulfilled from our warehouse.`] };
  });
  return orders;
}

export interface Ticket { id: string; customerId: string; subject: string; priority: 'High' | 'Medium' | 'Low'; status: 'Open' | 'Pending' | 'Resolved'; assignee: string; daysAgo: number; channel: 'Email' | 'WhatsApp' | 'Web form' | 'Phone'; thread: { from: 'customer' | 'agent' | 'note'; text: string; at: string }[]; fromStorefront?: boolean }
export const TICKETS: Ticket[] = [
  { id: 'TKT-4102', customerId: 'C-1017', subject: 'Card declined on my order', priority: 'High', status: 'Open', assignee: 'Unassigned', daysAgo: 0, channel: 'Email', thread: [{ from: 'customer', text: 'My card was declined but I have funds. Can I pay on delivery instead?', at: '09:12' }] },
  { id: 'TKT-4101', customerId: 'C-0981', subject: 'Return request: scratched candle jar', priority: 'Medium', status: 'Pending', assignee: 'Sana Iqbal', daysAgo: 1, channel: 'WhatsApp', thread: [{ from: 'customer', text: 'The candle jar arrived with a scratch.', at: 'Yesterday' }, { from: 'agent', text: 'Sorry about that. Could you share a photo so we can arrange a replacement?', at: 'Yesterday' }] },
  { id: 'TKT-4099', customerId: 'C-0850', subject: 'Delivery window for Mumbai', priority: 'Low', status: 'Open', assignee: 'Unassigned', daysAgo: 1, channel: 'Web form', thread: [{ from: 'customer', text: 'Can you deliver after 6 pm?', at: 'Yesterday' }] },
  { id: 'TKT-4094', customerId: 'C-1061', subject: 'Company invoice with TRN', priority: 'Low', status: 'Resolved', assignee: 'Sana Iqbal', daysAgo: 3, channel: 'Email', thread: [{ from: 'customer', text: 'Please add our TRN to the invoice.', at: '26 Nov' }, { from: 'agent', text: 'Done. Updated invoice attached.', at: '26 Nov' }] },
];

export interface CouponRow { code: string; type: 'Percent' | 'Fixed' | 'Free delivery'; value: number; min: number; countries: CountryCode[]; scope: string; starts: string; ends: string; limit: number; used: number; active: boolean }
export const COUPON_ROWS: CouponRow[] = [
  { code: 'WELCOME10', type: 'Percent', value: 10, min: 0, countries: ['AE', 'SA', 'IN'], scope: 'All products', starts: '1 Nov', ends: '31 Dec', limit: 500, used: 212, active: true },
  { code: 'FLAT50', type: 'Fixed', value: 50, min: 300, countries: ['AE', 'SA'], scope: 'All products', starts: '15 Nov', ends: '15 Dec', limit: 100, used: 38, active: true },
  { code: 'FREESHIP', type: 'Free delivery', value: 0, min: 0, countries: ['AE', 'SA', 'IN'], scope: 'Standard delivery', starts: 'Always', ends: '—', limit: 0, used: 97, active: true },
  { code: 'KITCHEN15', type: 'Percent', value: 15, min: 150, countries: ['AE'], scope: 'Category: Kitchen', starts: '1 Dec', ends: '7 Dec', limit: 50, used: 0, active: false },
];


export const CMS_PAGES = [
  { title: 'Homepage banners', area: 'Storefront', en: 'Published', ar: 'Published', updated: '2 h ago' },
  { title: 'Navigation and footer', area: 'Storefront', en: 'Published', ar: 'Published', updated: '3 d ago' },
  { title: 'About Tanglo', area: 'Pages', en: 'Published', ar: 'In review', updated: '1 d ago' },
  { title: 'Shipping policy', area: 'Policies', en: 'Published', ar: 'In review', updated: '4 d ago' },
  { title: 'Return and refund policy', area: 'Policies', en: 'Published', ar: 'Published', updated: '6 d ago' },
  { title: 'Privacy policy', area: 'Policies', en: 'Needs legal text', ar: 'Needs legal text', updated: '—' },
  { title: 'Terms and conditions', area: 'Policies', en: 'Needs legal text', ar: 'Needs legal text', updated: '—' },
  { title: 'FAQ', area: 'Help', en: 'Published', ar: 'Published', updated: '2 d ago' },
  { title: 'Blog / news', area: 'Optional', en: 'Not enabled', ar: 'Not enabled', updated: '—' },
];

export const INTEGRATIONS = [
  { name: 'Stripe', purpose: 'Card payments and refunds', scope: 'Original requirement', status: 'Connected', last: '2 min ago', detail: 'Test mode in staging, webhooks verified' },
  { name: 'Courier (Aramex-type API)', purpose: 'Booking, labels, tracking, proof of delivery', scope: 'Provider to confirm', status: 'Degraded', last: '12 min ago', detail: '2 label requests failed, retry queued' },
  { name: 'Email delivery', purpose: 'Order, refund and ticket emails', scope: 'Proposed essential', status: 'Connected', last: '1 min ago', detail: 'SPF and DKIM verified' },
  { name: 'Google Analytics / Meta Pixel', purpose: 'Website and campaign measurement', scope: 'To confirm', status: 'Not connected', last: '—', detail: 'Awaiting client accounts' },
  { name: 'Accounting (Zoho Books / QuickBooks)', purpose: 'Sync approved transactions', scope: 'Optional', status: 'Not connected', last: '—', detail: 'Choose provider in discovery' },
  { name: 'WhatsApp / SMS', purpose: 'Customer messages', scope: 'Optional', status: 'Not connected', last: '—', detail: 'Needs consent flow' },
  { name: 'Marketplaces (Amazon, Noon, Trendyol, Carrefour, Temu, Talabat, Snoonu, Rafeeq)', purpose: 'Orders keyed in by staff, stock deducted live', scope: 'API sync in Phase 3', status: 'Manual entry', last: 'today', detail: 'Orders → Marketplace order, or CSV import from seller portals' },
  { name: 'POS / physical store', purpose: 'Shared stock and sales', scope: 'Phase 3', status: 'Not in scope', last: '—', detail: '' },
];

export const FAILED_EVENTS = [
  { id: 'EV-901', at: '10:02', system: 'Courier', event: 'Create label · TNG-2026-000143', error: 'Timeout after 30 s', retries: 2, state: 'Queued' },
  { id: 'EV-899', at: '09:47', system: 'Courier', event: 'Create label · TNG-2026-000141', error: 'Address line too long', retries: 1, state: 'Needs review' },
  { id: 'EV-880', at: '08:17', system: 'Stripe', event: 'Webhook charge.succeeded', error: 'Duplicate event ignored', retries: 0, state: 'Resolved' },
];

export const EXPENSES = [
  { date: '27 Nov', category: 'Packaging', vendor: 'BoxCo Trading', amount: 820, status: 'Approved' },
  { date: '28 Nov', category: 'Courier fees', vendor: 'Courier partner', amount: 1140, status: 'Approved' },
  { date: '28 Nov', category: 'Photography', vendor: 'Studio Nine', amount: 600, status: 'Pending' },
  { date: '29 Nov', category: 'Ads', vendor: 'Meta Ads', amount: 950, status: 'Approved' },
];

export const AUDIT_SEED = [
  { at: '29 Nov 10:12', who: 'Maya Fernandes', action: 'Order accepted', target: 'TNG-2026-000145' },
  { at: '29 Nov 09:58', who: 'Imran Ali', action: 'Stock −1 (damaged)', target: 'HM-102 @ WH-DXB' },
  { at: '29 Nov 09:40', who: 'Noura Saeed', action: 'Price changed 179 → 189 AED', target: 'KT-101' },
  { at: '28 Nov 16:20', who: 'Leena Joseph', action: 'Refund 60 AED approved', target: 'TNG-2026-000140' },
  { at: '28 Nov 11:05', who: 'Noura Saeed', action: 'Permission granted: Marketing can export', target: 'Role: Marketing staff' },
  { at: '27 Nov 15:33', who: 'Noura Saeed', action: 'Cash on delivery disabled', target: 'Country: India' },
];

export interface Staff { id: string; name: string; email: string; role: RoleId; mfa: boolean; country: string; active: boolean; lastSeen: string }
export const STAFF: Staff[] = (Object.keys(ROLES) as RoleId[]).map((r, i) => ({ id: 'U-' + (10 + i), name: ROLES[r].person, email: ROLES[r].person.split(' ')[0].toLowerCase() + '@tanglo.example', role: r, mfa: i !== 3, country: ROLES[r].country ?? (r === 'order' ? 'AE, SA' : 'All'), active: i !== 6, lastSeen: ['now', '5 min ago', '1 h ago', '20 min ago', '3 h ago', 'yesterday', '2 d ago', '1 h ago'][i] }));

export const SESSIONS = [
  { id: 'S1', who: 'Noura Saeed', device: 'Chrome · macOS', where: 'Dubai, AE', started: 'Today 08:52', current: true },
  { id: 'S2', who: 'Maya Fernandes', device: 'Safari · iPhone', where: 'Dubai, AE', started: 'Today 09:10', current: false },
  { id: 'S3', who: 'Imran Ali', device: 'Chrome · Android', where: 'Dubai, AE', started: 'Today 07:30', current: false },
  { id: 'S4', who: 'Leena Joseph', device: 'Edge · Windows', where: 'Mumbai, IN', started: 'Yesterday 18:04', current: false },
];

export interface Supplier { id: string; name: string; contact: string; email: string; phone: string; country: CountryCode; terms: string; leadDays: number; products: string[] }
export const SUPPLIERS: Supplier[] = [
  { id: 'SUP-01', name: 'Northfield Trading LLC', contact: 'Karim Aziz', email: 'orders@northfield.example', phone: '+971 4 220 1100', country: 'AE', terms: 'Net 30', leadDays: 7, products: ['p1', 'p11'] },
  { id: 'SUP-02', name: 'Loom House Textiles', contact: 'Anita Rao', email: 'sales@loomhouse.example', phone: '+91 22 4000 8800', country: 'IN', terms: 'Net 45', leadDays: 21, products: ['p3'] },
  { id: 'SUP-03', name: 'Pulse Electronics FZE', contact: 'Wei Chen', email: 'b2b@pulse.example', phone: '+971 4 880 4433', country: 'AE', terms: '50% advance', leadDays: 14, products: ['p4'] },
  { id: 'SUP-04', name: 'Amber Room Candles', contact: 'Huda Saleh', email: 'trade@amberroom.example', phone: '+966 11 455 0909', country: 'SA', terms: 'Net 15', leadDays: 5, products: ['p5'] },
  { id: 'SUP-05', name: 'Harbor & Co Lighting', contact: 'James Ward', email: 'hello@harbor.example', phone: '+971 4 331 7700', country: 'AE', terms: 'Net 30', leadDays: 10, products: ['p2'] },
];

export interface PoLine { id: string; qty: number; cost: number }
export interface PurchaseOrder { id: string; supplierId: string; warehouse: CountryCode; lines: PoLine[]; status: 'Draft' | 'Ordered' | 'Partially received' | 'Received' | 'Cancelled'; created: string; eta: string; received?: string; receivedQty?: number }
export const PURCHASE_ORDERS: PurchaseOrder[] = [
  { id: 'PO-1024', supplierId: 'SUP-03', warehouse: 'SA', lines: [{ id: 'p4', qty: 20, cost: 130 }], status: 'Ordered', created: '25 Nov', eta: '2 Dec' },
  { id: 'PO-1023', supplierId: 'SUP-01', warehouse: 'AE', lines: [{ id: 'p1', qty: 15, cost: 82 }, { id: 'p11', qty: 30, cost: 30 }], status: 'Draft', created: '28 Nov', eta: '6 Dec' },
  { id: 'PO-1022', supplierId: 'SUP-02', warehouse: 'IN', lines: [{ id: 'p3', qty: 40, cost: 94 }], status: 'Received', created: '4 Nov', eta: '25 Nov', received: '24 Nov' },
  { id: 'PO-1021', supplierId: 'SUP-04', warehouse: 'AE', lines: [{ id: 'p5', qty: 60, cost: 38 }], status: 'Received', created: '1 Nov', eta: '6 Nov', received: '6 Nov' },
];

export type ReturnStatus = 'Requested' | 'Approved' | 'Item received' | 'Refunded' | 'Exchanged' | 'Rejected';
export interface ReturnCase { id: string; orderNo: string; customer: string; country: CountryCode; type: 'Return' | 'Exchange' | 'Replacement'; reason: string; status: ReturnStatus; daysAgo: number; itemId: string; qty: number; amount: number; condition?: 'Resellable' | 'Damaged'; source: 'Storefront' | 'Support' | 'Staff'; history: string[]; fromStorefront?: boolean }

export interface Zone { id: string; country: CountryCode; zone: string; standard: number; express: number | null; courier: string }
export const ZONES: Zone[] = [
  { id: 'Z1', country: 'AE', zone: 'Dubai, Abu Dhabi, Sharjah', standard: 25, express: 60, courier: 'Courier partner + own fleet' },
  { id: 'Z2', country: 'AE', zone: 'Northern emirates', standard: 35, express: null, courier: 'Courier partner' },
  { id: 'Z3', country: 'SA', zone: 'Riyadh, Jeddah, Dammam', standard: 30, express: 70, courier: 'Courier partner' },
  { id: 'Z4', country: 'SA', zone: 'Other cities', standard: 45, express: null, courier: 'Courier partner' },
  { id: 'Z5', country: 'IN', zone: 'Mumbai, Delhi NCR, Bengaluru', standard: 12, express: 30, courier: '3PL partner' },
];

export const COURIERS = ['Courier partner (API)', 'Own fleet', '3PL partner'];
