import { CATEGORIES, COUNTRIES, PRODUCTS, productById } from '../data/catalog';
import type { CountryCode } from '../lib/types';
import type { ExportTable } from '../lib/export';
import { CHANNELS, STEPS, TODAY, isMarketplace, lineAed, type AdminOrder, type ChannelId } from './data';
import { inScope, qtyAt, useAdmin, type CountryFilter } from './store';
import { useShop } from '../store/shop';

type St = ReturnType<typeof useAdmin.getState>;
export type ChannelFilter = 'ALL' | 'own' | 'marketplaces' | ChannelId;
export interface Scope { days: number; country: CountryFilter; channel: ChannelFilter }

export const CC: CountryCode[] = ['AE', 'SA', 'IN'];
export const isoDay = (daysAgo: number) => { const d = new Date(TODAY.getTime() - daysAgo * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const inChannel = (o: AdminOrder, ch: ChannelFilter) => ch === 'ALL' || (ch === 'marketplaces' ? isMarketplace(o.source) : ch === 'own' ? !isMarketplace(o.source) : o.source === ch);
export const channelLabel = (ch: ChannelFilter) => (ch === 'ALL' ? 'all channels' : ch === 'own' ? 'own channels' : ch === 'marketplaces' ? 'all marketplaces' : CHANNELS[ch].label);
export const scopeLabel = (s: Scope) => `${s.days === 1 ? 'Today' : `Last ${s.days} days`} · ${s.country === 'ALL' ? 'all countries' : COUNTRIES[s.country].name.en} · ${channelLabel(s.channel)}`;

export function scoped(orders: AdminOrder[], s: Scope) { return orders.filter((o) => o.daysAgo < s.days && inScope(o.country, s.country) && inChannel(o, s.channel)); }
export const counted = (o: AdminOrder) => !o.cancelled && o.payState !== 'Failed';

/** Money breakdown of one order, in AED. */
export function money(o: AdminOrder) {
  const sub = o.items.reduce((s, it) => s + lineAed(it), 0);
  const tax = sub * COUNTRIES[o.country].tax;
  const ship = Math.max(0, o.total - sub - tax);
  const commission = o.commission ?? 0;
  const cost = o.items.reduce((s, it) => s + productById(it.id)!.cost * it.qty, 0);
  return { sub, tax, ship, commission, cost, net: o.total - o.refunded - commission, units: o.items.reduce((s, it) => s + it.qty, 0) };
}
const r2 = (n: number) => Math.round(n * 100) / 100;
const payLabel = (o: AdminOrder) => (o.pay === 'card' ? 'Card (Stripe)' : o.pay === 'cod' ? 'Cash on delivery' : `${CHANNELS[o.source].label} payout`);

export interface ReportDef { id: string; title: string; desc: string; group: 'Sales' | 'Channels' | 'Stock' | 'Finance' | 'Customers'; build: (st: St, s: Scope) => ExportTable }

export const REPORTS: ReportDef[] = [
  {
    id: 'orders', group: 'Sales', title: 'Orders', desc: 'One row per order with totals, tax, commission and status',
    build: (st, s) => ({
      title: 'Orders',
      columns: [{ key: 'no', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'country', label: 'Country' }, { key: 'channel', label: 'Channel' }, { key: 'ref', label: 'Marketplace order ID' }, { key: 'customer', label: 'Customer' }, { key: 'units', label: 'Units', num: 'int' }, { key: 'sub', label: 'Subtotal (AED)', num: 'money' }, { key: 'tax', label: 'Tax (AED)', num: 'money' }, { key: 'ship', label: 'Delivery (AED)', num: 'money' }, { key: 'total', label: 'Total (AED)', num: 'money' }, { key: 'commission', label: 'Commission (AED)', num: 'money' }, { key: 'refunded', label: 'Refunded (AED)', num: 'money' }, { key: 'net', label: 'Net (AED)', num: 'money' }, { key: 'pay', label: 'Payment' }, { key: 'payState', label: 'Payment status' }, { key: 'status', label: 'Order status' }, { key: 'wh', label: 'Warehouse' }],
      rows: scoped(st.orders, s).map((o) => { const m = money(o); return { no: o.no, date: isoDay(o.daysAgo), country: o.country, channel: CHANNELS[o.source].label, ref: o.extRef ?? '', customer: o.customer, units: m.units, sub: r2(m.sub), tax: r2(m.tax), ship: r2(m.ship), total: o.total, commission: r2(m.commission), refunded: o.refunded, net: r2(m.net), pay: payLabel(o), payState: o.payState, status: o.cancelled ? 'Cancelled' : STEPS[o.step], wh: o.whId ?? COUNTRIES[o.country].warehouse }; }),
    }),
  },
  {
    id: 'lines', group: 'Sales', title: 'Order lines (SKU)', desc: 'Every product line sold, with SKU, price, cost and margin',
    build: (st, s) => ({
      title: 'Order lines',
      columns: [{ key: 'no', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'country', label: 'Country' }, { key: 'channel', label: 'Channel' }, { key: 'sku', label: 'SKU' }, { key: 'product', label: 'Product' }, { key: 'cat', label: 'Category' }, { key: 'qty', label: 'Qty', num: 'int' }, { key: 'unit', label: 'Unit price (AED)', num: 'money' }, { key: 'line', label: 'Line total (AED)', num: 'money' }, { key: 'cost', label: 'Unit cost (AED)', num: 'money' }, { key: 'margin', label: 'Margin (AED)', num: 'money' }, { key: 'status', label: 'Order status' }],
      rows: scoped(st.orders, s).flatMap((o) => o.items.map((it) => { const p = productById(it.id)!; const unit = it.price ?? p.price; return { no: o.no, date: isoDay(o.daysAgo), country: o.country, channel: CHANNELS[o.source].label, sku: p.sku, product: p.name.en, cat: CATEGORIES.find((c) => c.id === p.cat)?.name.en, qty: it.qty, unit, line: r2(unit * it.qty), cost: p.cost, margin: r2((unit - p.cost) * it.qty), status: o.cancelled ? 'Cancelled' : STEPS[o.step] }; })),
    }),
  },
  {
    id: 'daily', group: 'Sales', title: 'Daily sales', desc: 'Orders, units, gross, refunds and net revenue by day',
    build: (st, s) => {
      const os = scoped(st.orders, s).filter(counted);
      return {
        title: 'Daily sales',
        columns: [{ key: 'date', label: 'Date' }, { key: 'orders', label: 'Orders', num: 'int' }, { key: 'units', label: 'Units', num: 'int' }, { key: 'gross', label: 'Gross (AED)', num: 'money' }, { key: 'refunds', label: 'Refunds (AED)', num: 'money' }, { key: 'commission', label: 'Commission (AED)', num: 'money' }, { key: 'net', label: 'Net (AED)', num: 'money' }],
        rows: Array.from({ length: s.days }, (_, i) => s.days - 1 - i).map((d) => { const day = os.filter((o) => o.daysAgo === d); return { date: isoDay(d), orders: day.length, units: day.reduce((a, o) => a + money(o).units, 0), gross: r2(day.reduce((a, o) => a + o.total, 0)), refunds: r2(day.reduce((a, o) => a + o.refunded, 0)), commission: r2(day.reduce((a, o) => a + (o.commission ?? 0), 0)), net: r2(day.reduce((a, o) => a + money(o).net, 0)) }; }),
      };
    },
  },
  {
    id: 'channels', group: 'Channels', title: 'Sales by channel', desc: 'Website, app, direct and each marketplace side by side',
    build: (st, s) => {
      const os = scoped(st.orders, { ...s, channel: 'ALL' }).filter(counted);
      const gross = os.reduce((a, o) => a + o.total, 0) || 1;
      return {
        title: 'Channels',
        columns: [{ key: 'channel', label: 'Channel' }, { key: 'kind', label: 'Type' }, { key: 'orders', label: 'Orders', num: 'int' }, { key: 'units', label: 'Units', num: 'int' }, { key: 'gross', label: 'Gross (AED)', num: 'money' }, { key: 'commission', label: 'Commission (AED)', num: 'money' }, { key: 'refunds', label: 'Refunds (AED)', num: 'money' }, { key: 'net', label: 'Net (AED)', num: 'money' }, { key: 'aov', label: 'Avg order (AED)', num: 'money' }, { key: 'share', label: 'Share of sales (%)', num: 'money' }],
        rows: channelRows(os).map((r) => ({ channel: CHANNELS[r.id].label, kind: { own: 'Own', direct: 'Direct', marketplace: 'Marketplace' }[CHANNELS[r.id].kind], orders: r.orders, units: r.units, gross: r2(r.gross), commission: r2(r.commission), refunds: r2(r.refunds), net: r2(r.net), aov: r2(r.orders ? r.gross / r.orders : 0), share: r2((r.gross / gross) * 100) })),
      };
    },
  },
  {
    id: 'payouts', group: 'Channels', title: 'Marketplace payouts', desc: 'What each marketplace owes you after commission',
    build: (st, s) => ({
      title: 'Marketplace payouts',
      columns: [{ key: 'no', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'channel', label: 'Marketplace' }, { key: 'ref', label: 'Marketplace order ID' }, { key: 'country', label: 'Country' }, { key: 'total', label: 'Order total (AED)', num: 'money' }, { key: 'commission', label: 'Commission (AED)', num: 'money' }, { key: 'refunded', label: 'Refunded (AED)', num: 'money' }, { key: 'payout', label: 'Payout (AED)', num: 'money' }, { key: 'state', label: 'Payout status' }],
      rows: scoped(st.orders, s).filter((o) => isMarketplace(o.source)).map((o) => ({ no: o.no, date: isoDay(o.daysAgo), channel: CHANNELS[o.source].label, ref: o.extRef ?? '', country: o.country, total: o.total, commission: o.commission ?? 0, refunded: o.refunded, payout: r2(money(o).net), state: o.cancelled ? 'Cancelled' : o.payState })),
    }),
  },
  {
    id: 'products', group: 'Sales', title: 'Product performance', desc: 'Units, revenue, cost and margin per SKU',
    build: (st, s) => {
      const os = scoped(st.orders, s).filter(counted);
      const stock = useShop.getState().stock;
      const countries = CC.filter((c) => inScope(c, s.country));
      return {
        title: 'Products',
        columns: [{ key: 'sku', label: 'SKU' }, { key: 'product', label: 'Product' }, { key: 'cat', label: 'Category' }, { key: 'brand', label: 'Brand' }, { key: 'units', label: 'Units sold', num: 'int' }, { key: 'orders', label: 'Orders', num: 'int' }, { key: 'revenue', label: 'Revenue (AED)', num: 'money' }, { key: 'cost', label: 'Cost of goods (AED)', num: 'money' }, { key: 'margin', label: 'Gross margin (AED)', num: 'money' }, { key: 'pct', label: 'Margin (%)', num: 'money' }, { key: 'stock', label: 'Stock on hand', num: 'int' }],
        rows: PRODUCTS.filter((p) => p.status !== 'Archived').map((p) => {
          const lines = os.flatMap((o) => o.items.filter((it) => it.id === p.id));
          const revenue = lines.reduce((a, it) => a + lineAed(it), 0), units = lines.reduce((a, it) => a + it.qty, 0);
          return { sku: p.sku, product: p.name.en, cat: CATEGORIES.find((c) => c.id === p.cat)?.name.en, brand: p.brand, units, orders: lines.length, revenue: r2(revenue), cost: r2(units * p.cost), margin: r2(revenue - units * p.cost), pct: revenue ? r2(((revenue - units * p.cost) / revenue) * 100) : 0, stock: countries.reduce((a, c) => a + (stock[p.id]?.[c] ?? 0), 0) };
        }).sort((a, b) => b.revenue - a.revenue),
      };
    },
  },
  {
    id: 'stock', group: 'Stock', title: 'Stock on hand', desc: 'Units per SKU in every warehouse, value at cost and low-stock flags',
    build: (st, s) => {
      const whs = st.warehouses.filter((w) => inScope(w.country, s.country));
      const stock = useShop.getState().stock;
      return {
        title: 'Stock on hand',
        columns: [{ key: 'sku', label: 'SKU' }, { key: 'product', label: 'Product' }, ...whs.map((w) => ({ key: w.id, label: w.id, num: 'int' as const })), { key: 'total', label: 'Total', num: 'int' }, { key: 'damaged', label: 'Quarantined', num: 'int' }, { key: 'value', label: 'Value at cost (AED)', num: 'money' }, { key: 'low', label: 'Low stock' }],
        rows: PRODUCTS.filter((p) => p.status !== 'Archived').map((p) => {
          const per = Object.fromEntries(whs.map((w) => [w.id, qtyAt(w, p.id, st)]));
          const total = CC.filter((c) => inScope(c, s.country)).reduce((a, c) => a + (stock[p.id]?.[c] ?? 0), 0);
          const low = CC.filter((c) => inScope(c, s.country) && p.countries.includes(c) && (stock[p.id]?.[c] ?? 0) <= (p.lowAt ?? st.settings.lowStock));
          return { sku: p.sku, product: p.name.en, ...per, total, damaged: CC.reduce((a, c) => a + (st.damaged[p.id]?.[c] ?? 0), 0), value: r2(total * p.cost), low: low.length ? `Yes (${low.join(', ')})` : 'No' };
        }),
      };
    },
  },
  {
    id: 'movements', group: 'Stock', title: 'Stock movements', desc: 'Sales from every channel, receipts, transfers, counts and adjustments',
    build: (st) => ({
      title: 'Stock movements',
      columns: [{ key: 'at', label: 'When' }, { key: 'who', label: 'By' }, { key: 'action', label: 'Movement' }, { key: 'target', label: 'SKU @ warehouse' }],
      rows: st.audit.filter((a) => /stock|goods received|count|transfer/i.test(a.action)).map((a) => ({ ...a })),
    }),
  },
  {
    id: 'tax', group: 'Finance', title: 'VAT / GST summary', desc: 'Taxable sales and tax collected per country, for tax returns',
    build: (st, s) => ({
      title: 'Tax summary',
      columns: [{ key: 'country', label: 'Country' }, { key: 'tax', label: 'Tax' }, { key: 'rate', label: 'Rate (%)', num: 'money' }, { key: 'orders', label: 'Orders', num: 'int' }, { key: 'taxable', label: 'Taxable sales (AED)', num: 'money' }, { key: 'collected', label: 'Tax collected (AED)', num: 'money' }, { key: 'local', label: 'Tax collected (local)', num: 'money' }, { key: 'currency', label: 'Currency' }],
      rows: CC.filter((c) => inScope(c, s.country)).map((c) => {
        const os = scoped(st.orders, s).filter(counted).filter((o) => o.country === c);
        const taxable = os.reduce((a, o) => a + money(o).sub, 0), collected = os.reduce((a, o) => a + money(o).tax, 0);
        return { country: COUNTRIES[c].name.en, tax: COUNTRIES[c].taxName.en, rate: r2(COUNTRIES[c].tax * 100), orders: os.length, taxable: r2(taxable), collected: r2(collected), local: r2(collected * COUNTRIES[c].fx), currency: COUNTRIES[c].currency };
      }),
    }),
  },
  {
    id: 'customers', group: 'Customers', title: 'Customers', desc: 'Orders, spend and last purchase per customer',
    build: (st, s) => {
      const os = scoped(st.orders, s).filter(counted);
      return {
        title: 'Customers',
        columns: [{ key: 'id', label: 'Customer ID' }, { key: 'name', label: 'Name' }, { key: 'country', label: 'Country' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'orders', label: 'Orders', num: 'int' }, { key: 'spend', label: 'Spend (AED)', num: 'money' }, { key: 'last', label: 'Last order' }, { key: 'consent', label: 'Marketing consent' }],
        rows: st.customers.filter((c) => inScope(c.country, s.country)).map((c) => { const mine = os.filter((o) => o.customerId === c.id); return { id: c.id, name: c.name, country: c.country, email: c.email, phone: c.phone, orders: mine.length, spend: r2(mine.reduce((a, o) => a + o.total - o.refunded, 0)), last: mine.length ? isoDay(Math.min(...mine.map((o) => o.daysAgo))) : '', consent: c.consent ? 'Yes' : 'No' }; }).sort((a, b) => b.spend - a.spend),
      };
    },
  },
  {
    id: 'vouchers', group: 'Customers', title: 'Voucher usage', desc: 'Redemptions and limits for every coupon code',
    build: (st) => ({
      title: 'Vouchers',
      columns: [{ key: 'code', label: 'Code' }, { key: 'type', label: 'Type' }, { key: 'value', label: 'Value', num: 'money' }, { key: 'min', label: 'Min. order (AED)', num: 'money' }, { key: 'used', label: 'Redemptions', num: 'int' }, { key: 'limit', label: 'Limit' }, { key: 'countries', label: 'Countries' }, { key: 'status', label: 'Status' }],
      rows: st.coupons.map((c) => ({ code: c.code, type: c.type, value: c.value, min: c.min, used: c.used, limit: c.limit || 'No limit', countries: c.countries.join(' '), status: c.active ? 'Active' : 'Paused' })),
    }),
  },
];
export const reportById = (id: string) => REPORTS.find((r) => r.id === id)!;

export interface ChannelRow { id: ChannelId; orders: number; units: number; gross: number; commission: number; refunds: number; net: number }
export function channelRows(os: AdminOrder[]): ChannelRow[] {
  return (Object.keys(CHANNELS) as ChannelId[]).map((id) => {
    const mine = os.filter((o) => o.source === id);
    return { id, orders: mine.length, units: mine.reduce((a, o) => a + money(o).units, 0), gross: mine.reduce((a, o) => a + o.total, 0), commission: mine.reduce((a, o) => a + (o.commission ?? 0), 0), refunds: mine.reduce((a, o) => a + o.refunded, 0), net: mine.reduce((a, o) => a + money(o).net, 0) };
  }).filter((r) => r.orders > 0).sort((a, b) => b.gross - a.gross);
}
