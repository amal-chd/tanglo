import { Link, useNavigate } from 'react-router-dom';
import { Wallet, ShoppingCart, PackageCheck, AlertTriangle, RotateCcw, UserPlus, Boxes, Receipt } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { COUNTRIES, PRODUCTS, productById } from '../../data/catalog';
import { useShop } from '../../store/shop';
import { CHANNELS, ROLES, STEPS, dayLabel, type AdminOrder, lineAed } from '../data';
import { channelRows } from '../reports';
import { ChannelBadge } from './ChannelOrder';
import { AreaChart, BarList, DataTable, Donut, Kpi, PageHeader, Panel, Pill, Thumb } from '../components/kit';
import { fmtNum } from '../../lib/format';

export const aed = (n: number) => fmtNum(n, 'AED');
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);

export function useScopedOrders() {
  const orders = useAdmin((s) => s.orders);
  const f = useAdmin((s) => s.countryFilter);
  return orders.filter((o) => inScope(o.country, f));
}

export default function Dashboard() {
  const role = useAdmin((s) => s.role);
  const filter = useAdmin((s) => s.countryFilter);
  const failed = useAdmin((s) => s.failed);
  const customers = useAdmin((s) => s.customers);
  const stock = useShop((s) => s.stock);
  const lowAt = useAdmin((s) => s.settings.lowStock);
  const returns = useAdmin((s) => s.returns);
  const nav = useNavigate();
  const orders = useScopedOrders();
  const valid = orders.filter((o) => !o.cancelled && o.payState !== 'Failed');
  const daily = Array.from({ length: 14 }, (_, i) => 13 - i).map((d) => valid.filter((o) => o.daysAgo === d).reduce((s, o) => s + o.total - o.refunded, 0));
  const dailyCount = Array.from({ length: 14 }, (_, i) => 13 - i).map((d) => valid.filter((o) => o.daysAgo === d).length);
  const last7 = daily.slice(7).reduce((a, b) => a + b, 0), prev7 = daily.slice(0, 7).reduce((a, b) => a + b, 0);
  const n7 = dailyCount.slice(7).reduce((a, b) => a + b, 0), np7 = dailyCount.slice(0, 7).reduce((a, b) => a + b, 0);
  const pending = orders.filter((o) => !o.cancelled && o.payState !== 'Failed' && o.step >= 1 && o.step <= 3);
  const exceptions = orders.filter((o) => o.payState === 'Failed' || o.payState === 'COD due' && o.step >= 5);
  const refunds = orders.reduce((s, o) => s + o.refunded, 0);
  const countries = filter === 'ALL' ? (['AE', 'SA', 'IN'] as const) : [filter];
  const low = PRODUCTS.filter((p) => p.status !== 'Archived').flatMap((p) => countries.filter((c) => p.countries.includes(c) && (stock[p.id]?.[c] ?? 0) <= (p.lowAt ?? lowAt)).map((c) => ({ p, c, n: stock[p.id]?.[c] ?? 0 })));
  const card = valid.filter((o) => o.pay === 'card').reduce((s, o) => s + o.total, 0), cod = valid.filter((o) => o.pay === 'cod').reduce((s, o) => s + o.total, 0), mkt = valid.filter((o) => o.pay === 'marketplace').reduce((s, o) => s + o.total, 0);
  const byChannel = channelRows(valid).map((r) => ({ label: CHANNELS[r.id].label, value: r.gross, color: CHANNELS[r.id].color }));
  const byCountry = (['AE', 'SA', 'IN'] as const).filter((c) => inScope(c, filter)).map((c) => ({ label: `${COUNTRIES[c].flag} ${COUNTRIES[c].name.en}`, value: valid.filter((o) => o.country === c).reduce((s, o) => s + o.total, 0) }));
  const productRevenue = new Map<string, number>();
  valid.forEach((o) => o.items.forEach((it) => productRevenue.set(it.id, (productRevenue.get(it.id) ?? 0) + lineAed(it))));
  const top = [...productRevenue.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const total14 = last7 + prev7;

  return (
    <>
      <PageHeader title={`Good morning, ${ROLES[role].person.split(' ')[0]}`} sub={`Last 14 days · ${filter === 'ALL' ? 'All countries' : COUNTRIES[filter].name.en} · amounts in AED equivalent`} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Revenue (7 d)" value={aed(last7)} delta={pct(last7, prev7)} hint="vs prior 7 d" icon={<Wallet size={17} />} spark={daily.slice(7)} />
        <Kpi label="Orders (7 d)" value={String(n7)} delta={pct(n7, np7)} hint="vs prior 7 d" icon={<ShoppingCart size={17} />} spark={dailyCount.slice(7)} />
        <Kpi label="Avg order value" value={aed(n7 ? last7 / n7 : 0)} hint="last 7 days" icon={<Receipt size={17} />} />
        <Kpi label="To fulfil" value={String(pending.length)} hint="paid, not dispatched" tone="warn" icon={<PackageCheck size={17} />} />
        <Kpi label="Payment exceptions" value={String(exceptions.length)} hint="failed or COD overdue" tone="bad" icon={<AlertTriangle size={17} />} />
        <Kpi label="Refunds" value={aed(refunds)} hint="partial and full" tone="warn" icon={<RotateCcw size={17} />} />
        <Kpi label="Low stock lines" value={String(low.length)}  hint={`${lowAt} units or fewer`} tone="warn" icon={<Boxes size={17} />} />
        <Kpi label="New customers" value={String(customers.filter((c) => c.joinedDaysAgo <= 7).length)} hint="joined in 7 days" tone="good" icon={<UserPlus size={17} />} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Revenue, last 14 days" action={<span className="num text-sm font-bold">{aed(total14)}</span>}>
          <AreaChart data={daily} labels={Array.from({ length: 14 }, (_, i) => dayLabel(13 - i))} format={(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))} />
          <p className="mt-2 text-xs text-ink-500">Net of refunds. Failed and cancelled orders excluded. The chart total matches the revenue KPIs.</p>
        </Panel>
        <div className="grid gap-4">
          <Panel title="Payment mix"><Donut center={`${Math.round((card / (card + cod + mkt || 1)) * 100)}%`} parts={[{ label: 'Card (Stripe)', value: card, color: '#2453E0' }, { label: 'Cash on delivery', value: cod, color: '#4FB89A' }, { label: 'Marketplace payouts', value: mkt, color: '#F5A524' }]} /></Panel>
          <Panel title="Sales by country"><BarList items={byCountry} format={aed} /></Panel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Recent orders" pad={false} action={<Link to="/admin/orders" className="text-sm font-bold text-brand">View all</Link>}>
          <DataTable<AdminOrder>
            rows={orders.slice(0, 6)} rowKey={(o) => o.no} onRow={(o) => nav(`/admin/orders/${o.no}`)}
            columns={[
              { key: 'no', label: 'Order', mobile: 'title', render: (o) => <span className="num font-bold text-brand">{o.no}</span> },
              { key: 'ch', label: 'Channel', render: (o) => <ChannelBadge id={o.source} small /> },
              { key: 'c', label: 'Customer', render: (o) => o.customer },
              { key: 'cty', label: 'Country', render: (o) => `${COUNTRIES[o.country].flag} ${o.country}` },
              { key: 't', label: 'Total', render: (o) => <span className="num font-semibold">{aed(o.total)}</span> },
              { key: 'p', label: 'Payment', render: (o) => <Pill>{o.payState}</Pill> },
              { key: 's', label: 'Status', render: (o) => <Pill>{o.cancelled ? 'Cancelled' : STEPS[o.step]}</Pill> },
            ]}
          />
        </Panel>
        <div className="grid gap-4">
          <Panel title="Sales by channel" action={<Link to="/admin/reports?tab=channels" className="text-sm font-bold text-brand">Report</Link>}><BarList items={byChannel.slice(0, 6)} format={aed} /></Panel>
          <Panel title="Top products">
            <div className="grid gap-3">{top.map(([id, v]) => { const p = productById(id)!; return <div key={id} className="flex items-center gap-3"><Thumb src={p.image} /><span className="min-w-0 flex-1 truncate text-sm">{p.name.en}</span><span className="num text-sm font-semibold">{aed(v)}</span></div>; })}</div>
          </Panel>
          <Panel title="Alerts">
            <ul className="grid gap-2 text-sm">
              {orders.filter((o) => o.payState === 'Failed').map((o) => <li key={o.no}><Link to={`/admin/orders/${o.no}`} className="flex gap-2 rounded-lg bg-red-50 p-2.5 text-deal"><AlertTriangle size={16} className="shrink-0" />Payment failed on {o.no}</Link></li>)}
              {low.slice(0, 3).map(({ p, c, n }) => <li key={p.id + c}><Link to="/admin/inventory" className="flex gap-2 rounded-lg bg-warn-50 p-2.5 text-warn"><Boxes size={16} className="shrink-0" />{p.name.en} · {c}: {n} left</Link></li>)}
              {returns.filter((r) => r.status === 'Requested').slice(0, 2).map((r) => <li key={r.id}><Link to={`/admin/returns?id=${r.id}`} className="flex gap-2 rounded-lg bg-warn-50 p-2.5 text-warn"><RotateCcw size={16} className="shrink-0" />Return requested · {r.orderNo}</Link></li>)}
              {failed.filter((f) => f.state !== 'Resolved').map((f) => <li key={f.id}><Link to="/admin/integrations" className="flex gap-2 rounded-lg bg-brand-50 p-2.5 text-brand"><AlertTriangle size={16} className="shrink-0" />{f.system}: {f.error}</Link></li>)}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
