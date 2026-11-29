import { useMemo, useState } from 'react';
import { Download, TrendingUp, Users, Repeat, Package, Ticket, Percent } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { CATEGORIES, COUNTRIES, PRODUCTS, productById } from '../../data/catalog';
import { useShop } from '../../store/shop';
import { STEPS, dayLabel, type AdminOrder } from '../data';
import { AreaChart, BarList, DataTable, Kpi, PageHeader, Panel, Pill, Tabs, Thumb, btn } from '../components/kit';
import { ExportModal } from './Orders';
import { aed, useScopedOrders } from './Dashboard';
import type { CountryCode, Product } from '../../lib/types';

type Tab = 'sales' | 'products' | 'stock' | 'customers' | 'marketing';
type Range = 7 | 14;

export default function Reports() {
  const st = useAdmin();
  const stock = useShop((s) => s.stock);
  const all = useScopedOrders();
  const [tab, setTab] = useState<Tab>('sales');
  const [range, setRange] = useState<Range>(14);
  const [exp, setExp] = useState(false);
  const orders = all.filter((o) => o.daysAgo < range);
  const valid = orders.filter((o) => !o.cancelled && o.payState !== 'Failed');
  const revenue = valid.reduce((s, o) => s + o.total - o.refunded, 0);
  const days = Array.from({ length: range }, (_, i) => range - 1 - i);
  const daily = days.map((d) => valid.filter((o) => o.daysAgo === d).reduce((s, o) => s + o.total - o.refunded, 0));
  const countries = (['AE', 'SA', 'IN'] as CountryCode[]).filter((c) => inScope(c, st.countryFilter));

  const byProduct = useMemo(() => {
    const m = new Map<string, { units: number; revenue: number; orders: number }>();
    valid.forEach((o) => o.items.forEach((it) => { const p = productById(it.id)!; const x = m.get(it.id) ?? { units: 0, revenue: 0, orders: 0 }; m.set(it.id, { units: x.units + it.qty, revenue: x.revenue + p.price * it.qty, orders: x.orders + 1 }); }));
    return m;
  }, [valid]);
  const productRows = PRODUCTS.filter((p) => p.status !== 'Archived').map((p) => ({ p, ...(byProduct.get(p.id) ?? { units: 0, revenue: 0, orders: 0 }), stock: countries.reduce((s, c) => s + (stock[p.id]?.[c] ?? 0), 0) })).sort((a, b) => b.revenue - a.revenue);
  const slow = productRows.filter((r) => r.stock > 0 && r.units <= 1).map((r) => ({ ...r, cover: r.units ? Math.round((r.stock / r.units) * range) : 999 }));

  const custStats = useMemo(() => {
    const m = new Map<string, number>();
    valid.forEach((o) => m.set(o.customerId, (m.get(o.customerId) ?? 0) + 1));
    return m;
  }, [valid]);
  const buyers = custStats.size;
  const repeat = [...custStats.values()].filter((n) => n >= 2).length;
  const newCust = st.customers.filter((c) => inScope(c.country, st.countryFilter) && c.joinedDaysAgo < range).length;

  const funnel = [{ label: 'Sessions', value: 100 }, { label: 'Viewed a product', value: 62 }, { label: 'Added to cart', value: 24 }, { label: 'Started checkout', value: 14 }, { label: 'Placed an order', value: 8 }];
  const statusMix = [
    { label: 'Paid by card', value: valid.filter((o) => o.payState === 'Paid').length, color: '#2453E0' },
    { label: 'COD collected', value: valid.filter((o) => o.payState === 'COD collected').length, color: '#4FB89A' },
    { label: 'COD outstanding', value: valid.filter((o) => o.payState === 'COD due').length, color: '#F5A524' },
    { label: 'Refunded (part / full)', value: orders.filter((o) => o.refunded > 0).length, color: '#E5484D' },
    { label: 'Payment failed', value: orders.filter((o) => o.payState === 'Failed').length, color: '#98A2B3' },
  ];
  const moves = st.audit.filter((a) => /stock|goods received|count/i.test(a.action));

  const csv = {
    sales: ['date,orders,revenue_aed', ...days.map((d, i) => `${dayLabel(d)},${valid.filter((o) => o.daysAgo === d).length},${daily[i].toFixed(2)}`)].join('\n'),
    products: ['sku,product,units,revenue_aed,stock', ...productRows.map((r) => `${r.p.sku},"${r.p.name.en}",${r.units},${r.revenue.toFixed(2)},${r.stock}`)].join('\n'),
    stock: ['sku,product,stock,units_sold,days_cover', ...slow.map((r) => `${r.p.sku},"${r.p.name.en}",${r.stock},${r.units},${r.cover === 999 ? 'no sales' : r.cover}`)].join('\n'),
    customers: ['metric,value', `buyers,${buyers}`, `repeat_buyers,${repeat}`, `new_customers,${newCust}`].join('\n'),
    marketing: ['code,type,used,limit,active', ...st.coupons.map((c) => `${c.code},${c.type},${c.used},${c.limit || 'unlimited'},${c.active}`)].join('\n'),
  }[tab];

  return (
    <>
      <PageHeader title="Reports" sub={`Analytics for the last ${range} days · ${st.countryFilter === 'ALL' ? 'all countries' : COUNTRIES[st.countryFilter].name.en} · AED equivalent`} actions={<>
        <div className="flex rounded-xl border border-ink-200 bg-white p-1" role="group" aria-label="Date range">{([7, 14] as Range[]).map((r) => <button key={r} onClick={() => setRange(r)} aria-pressed={range === r} className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${range === r ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink-50'}`}>{r} days</button>)}</div>
        {st.can('reports', 'export') && <button className={btn.ghost} onClick={() => setExp(true)}><Download size={16} />Export</button>}
      </>} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[{ id: 'sales', label: 'Sales' }, { id: 'products', label: 'Products' }, { id: 'stock', label: 'Stock' }, { id: 'customers', label: 'Customers' }, { id: 'marketing', label: 'Vouchers' }]} /></div>

      {tab === 'sales' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Net revenue" value={aed(revenue)} hint={`${valid.length} orders`} icon={<TrendingUp size={17} />} />
            <Kpi label="Avg order value" value={aed(valid.length ? revenue / valid.length : 0)} icon={<Package size={17} />} />
            <Kpi label="Cancellation rate" value={`${Math.round((orders.filter((o) => o.cancelled).length / Math.max(1, orders.length)) * 100)}%`} tone="warn" icon={<Percent size={17} />} />
            <Kpi label="Return rate" value={`${Math.round((st.returns.filter((r) => inScope(r.country, st.countryFilter) && r.daysAgo < range).length / Math.max(1, valid.filter((o) => o.step >= 6).length)) * 100)}%`} hint="of delivered orders" tone="warn" icon={<Repeat size={17} />} />
          </div>
          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <Panel title="Revenue by day" action={<span className="num text-sm font-bold">{aed(revenue)}</span>}><AreaChart data={daily} labels={days.map(dayLabel)} format={(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))} /></Panel>
            <Panel title="Order funnel"><BarList format={(n) => `${n}%`} items={funnel.map((f, i) => ({ ...f, color: i === funnel.length - 1 ? '#12804A' : '#2453E0' }))} /><p className="mt-3 text-xs text-ink-500">Funnel uses sample analytics until Google Analytics is connected.</p></Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="By country"><BarList format={aed} items={countries.map((c) => ({ label: `${COUNTRIES[c].flag} ${COUNTRIES[c].name.en}`, value: valid.filter((o) => o.country === c).reduce((s, o) => s + o.total, 0) }))} /></Panel>
            <Panel title="By category"><BarList format={aed} items={CATEGORIES.map((c) => ({ label: c.name.en, value: valid.reduce((s, o) => s + o.items.filter((it) => productById(it.id)!.cat === c.id).reduce((x, it) => x + productById(it.id)!.price * it.qty, 0), 0) })).sort((a, b) => b.value - a.value)} /></Panel>
            <Panel title="Payment status"><BarList format={(n) => `${n} orders`} items={statusMix} /></Panel>
          </div>
          <Panel title="Orders by stage" pad={false}>
            <div className="grid grid-cols-2 gap-px bg-ink-100 sm:grid-cols-4 xl:grid-cols-8">{STEPS.map((s, i) => <div key={s} className="bg-white p-4 text-center"><div className="num font-display text-xl font-bold">{orders.filter((o) => !o.cancelled && o.step === i).length}</div><div className="text-xs text-ink-500">{s}</div></div>)}</div>
          </Panel>
        </div>
      )}

      {tab === 'products' && (
        <Panel title="Sales by product" pad={false}>
          <DataTable rows={productRows} rowKey={(r) => r.p.id}
            columns={[
              { key: 'p', label: 'Product', mobile: 'title', render: (r) => <span className="flex items-center gap-3"><Thumb src={r.p.image} size={36} /><span className="min-w-0"><span className="block max-w-[240px] truncate font-semibold">{r.p.name.en}</span><span className="num block text-xs text-ink-500">{r.p.sku}</span></span></span> },
              { key: 'c', label: 'Category', render: (r) => CATEGORIES.find((c) => c.id === r.p.cat)?.name.en },
              { key: 'u', label: 'Units sold', render: (r) => <span className="num">{r.units}</span> },
              { key: 'o', label: 'Orders', render: (r) => <span className="num">{r.orders}</span> },
              { key: 'r', label: 'Revenue', render: (r) => <span className="num font-semibold">{aed(r.revenue)}</span> },
              { key: 'm', label: 'Gross margin', render: (r) => <span className="num">{aed(r.units * (r.p.price - r.p.cost))}</span> },
              { key: 's', label: 'Stock', render: (r) => <span className="num">{r.stock}</span> },
            ]} />
        </Panel>
      )}

      {tab === 'stock' && (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Slow-moving stock" pad={false} action={<Pill tone="warn">{slow.length} lines</Pill>}>
            <DataTable rows={slow} rowKey={(r) => r.p.id} empty="Every product sold more than one unit in this period."
              columns={[
                { key: 'p', label: 'Product', mobile: 'title', render: (r) => <span className="flex items-center gap-3"><Thumb src={r.p.image} size={36} /><span className="block max-w-[220px] truncate font-semibold">{r.p.name.en}</span></span> },
                { key: 's', label: 'In stock', render: (r) => <span className="num">{r.stock}</span> },
                { key: 'u', label: `Sold (${range} d)`, render: (r) => <span className="num">{r.units}</span> },
                { key: 'v', label: 'Value at cost', render: (r) => <span className="num">{aed(r.stock * r.p.cost)}</span> },
                { key: 'c', label: 'Days of cover', render: (r) => <Pill tone={r.cover > 60 ? 'bad' : 'warn'}>{r.cover === 999 ? 'No sales' : `${r.cover} d`}</Pill> },
              ]} />
            <p className="px-5 pb-4 pt-2 text-xs text-ink-500">Candidates for a promotion or a stock transfer to a faster-selling country.</p>
          </Panel>
          <div className="grid content-start gap-4">
            <Panel title="Stock value by warehouse"><BarList format={aed} items={countries.map((c) => ({ label: `${COUNTRIES[c].flag} ${COUNTRIES[c].warehouse}`, value: PRODUCTS.reduce((s, p: Product) => s + (stock[p.id]?.[c] ?? 0) * p.cost, 0) }))} /></Panel>
            <Panel title="Stock movements">
              <ul className="grid gap-2 text-sm">{moves.slice(0, 8).map((m, i) => <li key={i} className="flex justify-between gap-3 border-b border-ink-100 pb-2 last:border-0"><span className="min-w-0"><span className="block font-semibold">{m.action}</span><span className="num block truncate text-xs text-ink-500">{m.target}</span></span><span className="shrink-0 text-xs text-ink-500">{m.at.slice(7)}</span></li>)}</ul>
            </Panel>
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Buyers" value={String(buyers)} hint="placed an order" icon={<Users size={17} />} />
            <Kpi label="New customers" value={String(newCust)} hint={`joined in ${range} days`} tone="good" icon={<Users size={17} />} />
            <Kpi label="Repeat purchase rate" value={`${Math.round((repeat / Math.max(1, buyers)) * 100)}%`} hint={`${repeat} bought 2+ times`} tone="good" icon={<Repeat size={17} />} />
            <Kpi label="Orders per buyer" value={(valid.length / Math.max(1, buyers)).toFixed(1)} icon={<Package size={17} />} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Top customers" pad={false}>
              <DataTable rows={[...custStats.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)} rowKey={(r) => r[0]}
                columns={[
                  { key: 'n', label: 'Customer', mobile: 'title', render: (r) => <span className="font-semibold">{st.customers.find((c) => c.id === r[0])?.name}</span> },
                  { key: 'o', label: 'Orders', render: (r) => <span className="num">{r[1]}</span> },
                  { key: 's', label: 'Spend', render: (r) => <span className="num font-semibold">{aed(valid.filter((o: AdminOrder) => o.customerId === r[0]).reduce((s, o) => s + o.total - o.refunded, 0))}</span> },
                ]} />
            </Panel>
            <Panel title="Acquisition by channel"><BarList format={(n) => `${n} orders`} items={(['Web', 'App', 'WhatsApp', 'Phone'] as const).map((s) => ({ label: s, value: valid.filter((o) => o.source === s).length }))} /><p className="mt-3 text-xs text-ink-500">Campaign-level attribution needs the Meta Pixel and Google Analytics integrations.</p></Panel>
          </div>
        </div>
      )}

      {tab === 'marketing' && (
        <Panel title="Voucher usage" pad={false}>
          <DataTable rows={st.coupons} rowKey={(c) => c.code}
            columns={[
              { key: 'c', label: 'Code', mobile: 'title', render: (c) => <span className="num rounded-md bg-ink-100 px-2 py-1 font-bold">{c.code}</span> },
              { key: 't', label: 'Offer', render: (c) => c.type === 'Percent' ? `${c.value}% off` : c.type === 'Fixed' ? `${c.value} AED off` : 'Free delivery' },
              { key: 'u', label: 'Redemptions', render: (c) => <span className="num font-semibold">{c.used}</span> },
              { key: 'l', label: 'Limit used', render: (c) => <span className="num">{c.limit ? `${Math.round((c.used / c.limit) * 100)}%` : 'No limit'}</span> },
              { key: 'v', label: 'Est. discount given', render: (c) => <span className="num">{aed(c.used * (c.type === 'Percent' ? 26 * c.value / 10 : c.type === 'Fixed' ? c.value : 25))}</span> },
              { key: 's', label: 'Status', render: (c) => <Pill>{c.active ? 'Active' : 'Paused'}</Pill> },
            ]} />
          <p className="flex items-center gap-1.5 px-5 pb-4 pt-2 text-xs text-ink-500"><Ticket size={13} />Redemptions update live when a coupon is used at storefront checkout.</p>
        </Panel>
      )}

      <ExportModal open={exp} onClose={() => setExp(false)} csv={csv} name={`${tab} report`} />
    </>
  );
}
