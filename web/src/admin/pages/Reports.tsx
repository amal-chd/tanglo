import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, TrendingUp, Users, Repeat, Package, Ticket, Percent, Store, Landmark, CalendarClock, FileSpreadsheet, Mail, Pencil, Trash2, Plus, History, Pause, Play, Layers } from 'lucide-react';
import { useAdmin, inScope, qtyAt, type ReportSchedule } from '../store';
import { CATEGORIES, COUNTRIES, PRODUCTS, productById } from '../../data/catalog';
import { useShop } from '../../store/shop';
import { CHANNELS, MARKETPLACES, ROLES, STEPS, TODAY, dayLabel, isMarketplace, lineAed, type AdminOrder, type ChannelId } from '../data';
import { AreaChart, BarList, DataTable, Donut, Field, Kpi, Modal, PageHeader, Panel, Pill, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { ExportModal } from '../components/ExportModal';
import { CC, REPORTS, channelLabel, channelRows, counted, money, reportById, scopeLabel, scoped, type ChannelFilter, type Scope } from '../reports';
import { ChannelBadge } from './ChannelOrder';
import { aed } from './Dashboard';
import type { ExportTable } from '../../lib/export';
import { cx } from '../../lib/format';

type Tab = 'sales' | 'channels' | 'products' | 'stock' | 'tax' | 'customers' | 'marketing' | 'exports';
const TAB_REPORTS: Record<Tab, string[]> = { sales: ['daily', 'orders'], channels: ['channels', 'payouts'], products: ['products', 'lines'], stock: ['stock', 'movements'], tax: ['tax'], customers: ['customers'], marketing: ['vouchers'], exports: REPORTS.map((r) => r.id) };
const TAB_LABEL: Record<Tab, string> = { sales: 'Sales', channels: 'Channels', products: 'Products', stock: 'Stock', tax: 'VAT / GST', customers: 'Customers', marketing: 'Vouchers', exports: 'Export centre' };
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : undefined);

export default function Reports() {
  const st = useAdmin();
  const stock = useShop((s) => s.stock);
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => { const t = params.get('tab') as Tab; return t && t in TAB_LABEL ? t : 'sales'; });
  const [range, setRange] = useState(14);
  const [channel, setChannel] = useState<ChannelFilter>('ALL');
  const [exp, setExp] = useState<{ ids: string[]; name: string } | null>(null);
  const scope: Scope = { days: range, country: st.countryFilter, channel };
  const orders = scoped(st.orders, scope);
  const valid = orders.filter(counted);
  const prev = range === 7 ? scoped(st.orders, { ...scope, days: 14 }).filter((o) => o.daysAgo >= 7).filter(counted) : [];
  const revenue = valid.reduce((s, o) => s + o.total - o.refunded, 0);
  const prevRevenue = prev.reduce((s, o) => s + o.total - o.refunded, 0);
  const days = Array.from({ length: range }, (_, i) => range - 1 - i);
  const daily = days.map((d) => valid.filter((o) => o.daysAgo === d).reduce((s, o) => s + o.total - o.refunded, 0));
  const countries = CC.filter((c) => inScope(c, st.countryFilter));

  const byProduct = useMemo(() => {
    const m = new Map<string, { units: number; revenue: number; orders: number }>();
    valid.forEach((o) => o.items.forEach((it) => { const x = m.get(it.id) ?? { units: 0, revenue: 0, orders: 0 }; m.set(it.id, { units: x.units + it.qty, revenue: x.revenue + lineAed(it), orders: x.orders + 1 }); }));
    return m;
  }, [valid]);
  const productRows = PRODUCTS.filter((p) => p.status !== 'Archived').map((p) => ({ p, ...(byProduct.get(p.id) ?? { units: 0, revenue: 0, orders: 0 }), stock: countries.reduce((s, c) => s + (stock[p.id]?.[c] ?? 0), 0) })).sort((a, b) => b.revenue - a.revenue);
  const slow = productRows.filter((r) => r.stock > 0 && r.units <= 1).map((r) => ({ ...r, cover: r.units ? Math.round((r.stock / r.units) * range) : 999 }));

  const custStats = useMemo(() => { const m = new Map<string, number>(); valid.forEach((o) => m.set(o.customerId, (m.get(o.customerId) ?? 0) + 1)); return m; }, [valid]);
  const known = [...custStats.keys()].filter((id) => st.customers.some((c) => c.id === id));
  const buyers = known.length;
  const repeat = known.filter((id) => (custStats.get(id) ?? 0) >= 2).length;
  const newCust = st.customers.filter((c) => inScope(c.country, st.countryFilter) && c.joinedDaysAgo < range).length;

  const funnel = [{ label: 'Sessions', value: 100 }, { label: 'Viewed a product', value: 62 }, { label: 'Added to cart', value: 24 }, { label: 'Started checkout', value: 14 }, { label: 'Placed an order', value: 8 }];
  const statusMix = [
    { label: 'Paid by card', value: valid.filter((o) => o.payState === 'Paid').length, color: '#2453E0' },
    { label: 'COD collected', value: valid.filter((o) => o.payState === 'COD collected').length, color: '#4FB89A' },
    { label: 'COD outstanding', value: valid.filter((o) => o.payState === 'COD due').length, color: '#F5A524' },
    { label: 'Marketplace payout due', value: valid.filter((o) => o.payState === 'Payout pending').length, color: '#E47911' },
    { label: 'Marketplace paid out', value: valid.filter((o) => o.payState === 'Paid out').length, color: '#12804A' },
    { label: 'Refunded (part / full)', value: orders.filter((o) => o.refunded > 0).length, color: '#E5484D' },
    { label: 'Payment failed', value: orders.filter((o) => o.payState === 'Failed').length, color: '#98A2B3' },
  ].filter((x) => x.value > 0);
  const moves = st.audit.filter((a) => /stock|goods received|count|transfer/i.test(a.action));

  const allValid = scoped(st.orders, { ...scope, channel: 'ALL' }).filter(counted);
  const chRows = channelRows(allValid);
  const chGross = chRows.reduce((s, r) => s + r.gross, 0) || 1;
  const mkt = allValid.filter((o) => isMarketplace(o.source));
  const mktGross = mkt.reduce((s, o) => s + o.total, 0);
  const mktFee = mkt.reduce((s, o) => s + (o.commission ?? 0), 0);
  const topSku = MARKETPLACES.map((m) => {
    const mine = mkt.filter((o) => o.source === m);
    const by = new Map<string, number>(); mine.flatMap((o) => o.items).forEach((l) => by.set(l.id, (by.get(l.id) ?? 0) + l.qty));
    const best = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
    return { m, orders: mine.length, best: best ? productById(best[0]) : undefined, units: best?.[1] ?? 0 };
  }).filter((r) => r.orders > 0);

  const tax = reportById('tax').build(st, scope);
  const exportFor = (ids: string[]) => () => ids.map((id) => reportById(id).build(st, scope));
  const canExport = st.can('reports', 'export');

  return (
    <>
      <PageHeader title="Reports" sub={`${scopeLabel(scope)} · amounts in AED equivalent`} actions={<>
        <div className="flex rounded-xl border border-ink-200 bg-white p-1" role="group" aria-label="Date range">{[1, 7, 14].map((r) => <button key={r} onClick={() => setRange(r)} aria-pressed={range === r} className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${range === r ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink-50'}`}>{r === 1 ? 'Today' : `${r} days`}</button>)}</div>
        <select className={cx(inputCls, '!w-auto')} value={channel} onChange={(e) => setChannel(e.target.value as ChannelFilter)} aria-label="Channel">
          <option value="ALL">All channels</option><option value="own">Website and app</option><option value="marketplaces">All marketplaces</option>
          <optgroup label="Marketplaces">{MARKETPLACES.map((m) => <option key={m} value={m}>{CHANNELS[m].label}</option>)}</optgroup>
          <optgroup label="Own and direct">{(['Web', 'App', 'WhatsApp', 'Phone'] as ChannelId[]).map((m) => <option key={m} value={m}>{CHANNELS[m].label}</option>)}</optgroup>
        </select>
        {canExport && tab !== 'exports' && <button className={btn.primary} onClick={() => setExp({ ids: TAB_REPORTS[tab], name: `${TAB_LABEL[tab].toLowerCase()} report` })}><Download size={16} />Export</button>}
      </>} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={(Object.keys(TAB_LABEL) as Tab[]).map((id) => ({ id, label: TAB_LABEL[id] }))} /></div>

      {tab === 'sales' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Net revenue" value={aed(revenue)} delta={range === 7 ? pct(revenue, prevRevenue) : undefined} hint={range === 7 ? 'vs prior 7 d' : `${valid.length} orders`} icon={<TrendingUp size={17} />} />
            <Kpi label="Avg order value" value={aed(valid.length ? revenue / valid.length : 0)} delta={range === 7 && prev.length ? pct(revenue / Math.max(1, valid.length), prevRevenue / prev.length) : undefined} hint={range === 7 ? 'vs prior 7 d' : undefined} icon={<Package size={17} />} />
            <Kpi label="Cancellation rate" value={`${Math.round((orders.filter((o) => o.cancelled).length / Math.max(1, orders.length)) * 100)}%`} tone="warn" icon={<Percent size={17} />} />
            <Kpi label="Return rate" value={`${Math.round((st.returns.filter((r) => inScope(r.country, st.countryFilter) && r.daysAgo < range).length / Math.max(1, valid.filter((o) => o.step >= 6).length)) * 100)}%`} hint="of delivered orders" tone="warn" icon={<Repeat size={17} />} />
          </div>
          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <Panel title="Revenue by day" action={<span className="num text-sm font-bold">{aed(revenue)}</span>}>{range > 1 ? <AreaChart data={daily} labels={days.map(dayLabel)} format={(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))} /> : <p className="py-16 text-center text-sm text-ink-500">Choose 7 or 14 days to see the daily trend.</p>}</Panel>
            <Panel title="Order funnel"><BarList format={(n) => `${n}%`} items={funnel.map((f, i) => ({ ...f, color: i === funnel.length - 1 ? '#12804A' : '#2453E0' }))} /><p className="mt-3 text-xs text-ink-500">Website funnel uses sample analytics until Google Analytics is connected.</p></Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="By country"><BarList format={aed} items={countries.map((c) => ({ label: `${COUNTRIES[c].flag} ${COUNTRIES[c].name.en}`, value: valid.filter((o) => o.country === c).reduce((s, o) => s + o.total, 0) }))} /></Panel>
            <Panel title="By category"><BarList format={aed} items={CATEGORIES.map((c) => ({ label: c.name.en, value: valid.reduce((s, o) => s + o.items.filter((it) => productById(it.id)!.cat === c.id).reduce((x, it) => x + lineAed(it), 0), 0) })).sort((a, b) => b.value - a.value)} /></Panel>
            <Panel title="Payment status"><BarList format={(n) => `${n} orders`} items={statusMix} /></Panel>
          </div>
          <Panel title="Orders by stage" pad={false}>
            <div className="grid grid-cols-2 gap-px bg-ink-100 sm:grid-cols-4 xl:grid-cols-8">{STEPS.map((s, i) => <div key={s} className="bg-white p-4 text-center"><div className="num font-display text-xl font-bold">{orders.filter((o) => !o.cancelled && o.step === i).length}</div><div className="text-xs text-ink-500">{s}</div></div>)}</div>
          </Panel>
        </div>
      )}

      {tab === 'channels' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Marketplace share" value={`${Math.round((mktGross / chGross) * 100)}%`} hint="of gross sales" icon={<Store size={17} />} />
            <Kpi label="Marketplace orders" value={String(mkt.length)} hint={`${topSku.length} marketplaces active`} icon={<Package size={17} />} />
            <Kpi label="Commission paid" value={aed(mktFee)} hint={`${Math.round((mktFee / (mktGross || 1)) * 100)}% of marketplace sales`} tone="bad" icon={<Percent size={17} />} />
            <Kpi label="Payouts due" value={aed(mkt.filter((o) => o.payState === 'Payout pending').reduce((s, o) => s + money(o).net, 0))} hint="awaiting marketplace settlement" tone="warn" icon={<Landmark size={17} />} />
          </div>
          <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
            <Panel title="Performance by channel" pad={false}>
              <DataTable rows={chRows} rowKey={(r) => r.id} empty="No orders in this period."
                columns={[
                  { key: 'c', label: 'Channel', mobile: 'title', render: (r) => <ChannelBadge id={r.id} /> },
                  { key: 'o', label: 'Orders', render: (r) => <span className="num">{r.orders}</span> },
                  { key: 'u', label: 'Units', render: (r) => <span className="num">{r.units}</span> },
                  { key: 'g', label: 'Gross', render: (r) => <span className="num font-semibold">{aed(r.gross)}</span> },
                  { key: 'k', label: 'Commission', render: (r) => <span className={cx('num', r.commission > 0 && 'text-deal')}>{r.commission > 0 ? `−${aed(r.commission)}` : '—'}</span> },
                  { key: 'n', label: 'Net', render: (r) => <span className="num">{aed(r.net)}</span> },
                  { key: 'a', label: 'Avg order', render: (r) => <span className="num">{aed(r.gross / r.orders)}</span> },
                  { key: 's', label: 'Share', render: (r) => <span className="inline-flex items-center gap-2"><span className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-100"><span className="block h-full rounded-full" style={{ width: `${(r.gross / chGross) * 100}%`, background: CHANNELS[r.id].color }} /></span><span className="num text-xs">{Math.round((r.gross / chGross) * 100)}%</span></span> },
                ]} />
            </Panel>
            <div className="grid content-start gap-4">
              <Panel title="Own vs marketplaces"><Donut center={`${Math.round(((chGross - mktGross) / chGross) * 100)}%`} parts={[{ label: 'Website, app and direct', value: chGross - mktGross, color: '#2453E0' }, { label: 'Marketplaces', value: mktGross, color: '#E47911' }]} /></Panel>
              <Panel title="Best seller per marketplace">
                {topSku.length ? <ul className="grid gap-2.5 text-sm">{topSku.map((r) => <li key={r.m} className="flex items-center gap-2.5"><span className="w-[92px] shrink-0"><ChannelBadge id={r.m} small /></span>{r.best && <><Thumb src={r.best.image} size={28} /><span className="min-w-0 flex-1 truncate"><span className="num font-semibold">{r.best.sku}</span> {r.best.name.en}</span><span className="num shrink-0 text-xs text-ink-500">{r.units} sold</span></>}</li>)}</ul> : <p className="text-sm text-ink-500">No marketplace orders in this period.</p>}
              </Panel>
            </div>
          </div>
          <p className="text-xs text-ink-500">Marketplace orders are keyed in by staff or imported from seller-portal exports (Orders → Marketplace / manual order), and their stock is deducted straight away. Commission rates are sample values until each seller contract is entered. API sync is planned for Phase 3.</p>
        </div>
      )}

      {tab === 'products' && (
        <Panel title={`Sales by product · ${channelLabel(channel)}`} pad={false}>
          <DataTable rows={productRows} rowKey={(r) => r.p.id}
            columns={[
              { key: 'p', label: 'Product', mobile: 'title', render: (r) => <span className="flex items-center gap-3"><Thumb src={r.p.image} size={36} /><span className="min-w-0"><span className="block max-w-[240px] truncate font-semibold">{r.p.name.en}</span><span className="num block text-xs text-ink-500">{r.p.sku}</span></span></span> },
              { key: 'c', label: 'Category', render: (r) => CATEGORIES.find((c) => c.id === r.p.cat)?.name.en },
              { key: 'u', label: 'Units sold', render: (r) => <span className="num">{r.units}</span> },
              { key: 'o', label: 'Orders', render: (r) => <span className="num">{r.orders}</span> },
              { key: 'r', label: 'Revenue', render: (r) => <span className="num font-semibold">{aed(r.revenue)}</span> },
              { key: 'm', label: 'Gross margin', render: (r) => <span className="num">{aed(r.revenue - r.units * r.p.cost)}</span> },
              { key: 's', label: 'Stock', render: (r) => <span className="num">{r.stock}</span> },
            ]} />
        </Panel>
      )}

      {tab === 'stock' && (
        <div className="grid items-start gap-4 xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Slow-moving stock" pad={false} action={<Pill tone="warn">{slow.length} lines</Pill>}>
            <DataTable rows={slow} rowKey={(r) => r.p.id} empty="Every product sold more than one unit in this period."
              columns={[
                { key: 'p', label: 'Product', mobile: 'title', render: (r) => <span className="flex items-center gap-3"><Thumb src={r.p.image} size={36} /><span className="min-w-0"><span className="block max-w-[220px] truncate font-semibold">{r.p.name.en}</span><span className="num block text-xs text-ink-500">{r.p.sku}</span></span></span> },
                { key: 's', label: 'In stock', render: (r) => <span className="num">{r.stock}</span> },
                { key: 'u', label: `Sold (${range === 1 ? 'today' : `${range} d`})`, render: (r) => <span className="num">{r.units}</span> },
                { key: 'v', label: 'Value at cost', render: (r) => <span className="num">{aed(r.stock * r.p.cost)}</span> },
                { key: 'c', label: 'Days of cover', render: (r) => <Pill tone={r.cover > 60 ? 'bad' : 'warn'}>{r.cover === 999 ? 'No sales' : `${r.cover} d`}</Pill> },
              ]} />
            <p className="px-5 pb-4 pt-2 text-xs text-ink-500">Candidates for a promotion, a marketplace listing or a transfer to a faster-selling country.</p>
          </Panel>
          <div className="grid content-start gap-4">
            <Panel title="Stock value by warehouse"><BarList format={aed} items={st.warehouses.filter((w) => inScope(w.country, st.countryFilter)).map((w) => ({ label: `${COUNTRIES[w.country].flag} ${w.id} · ${w.name}`, value: PRODUCTS.reduce((s, p) => s + qtyAt(w, p.id, st) * p.cost, 0) }))} /></Panel>
            <Panel title="Stock movements" action={<span className="text-xs text-ink-500">incl. marketplace sales</span>}>
              <ul className="grid gap-2 text-sm">{moves.slice(0, 8).map((m, i) => <li key={i} className="flex justify-between gap-3 border-b border-ink-100 pb-2 last:border-0"><span className="min-w-0"><span className="block font-semibold">{m.action}</span><span className="num block truncate text-xs text-ink-500">{m.target}</span></span><span className="shrink-0 text-xs text-ink-500">{m.at.slice(7)}</span></li>)}</ul>
            </Panel>
          </div>
        </div>
      )}

      {tab === 'tax' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Tax collected" value={aed(tax.rows.reduce((s, r) => s + Number(r.collected), 0))} hint="all countries in scope" icon={<Landmark size={17} />} />
            <Kpi label="Taxable sales" value={aed(tax.rows.reduce((s, r) => s + Number(r.taxable), 0))} hint="before tax and delivery" icon={<TrendingUp size={17} />} />
            <Kpi label="Orders" value={String(tax.rows.reduce((s, r) => s + Number(r.orders), 0))} hint={channelLabel(channel)} icon={<Package size={17} />} />
            <Kpi label="Period" value={range === 1 ? 'Today' : `${range} days`} hint={`to ${dayLabel(0)} ${TODAY.getFullYear()}`} icon={<CalendarClock size={17} />} />
          </div>
          <Panel title="VAT / GST by country" pad={false}>
            <DataTable rows={tax.rows} rowKey={(r) => String(r.country)}
              columns={[
                { key: 'c', label: 'Country', mobile: 'title', render: (r) => <span className="font-semibold">{String(r.country)}</span> },
                { key: 't', label: 'Tax', render: (r) => String(r.tax) },
                { key: 'o', label: 'Orders', render: (r) => <span className="num">{String(r.orders)}</span> },
                { key: 's', label: 'Taxable sales', render: (r) => <span className="num">{aed(Number(r.taxable))}</span> },
                { key: 'v', label: 'Tax collected', render: (r) => <span className="num font-semibold">{aed(Number(r.collected))}</span> },
                { key: 'l', label: 'In local currency', render: (r) => <span className="num">{String(r.currency)} {Number(r.local).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span> },
              ]} />
            <p className="px-5 pb-4 pt-2 text-xs text-ink-500">Includes website, direct and marketplace orders; cancelled and failed orders are excluded. These are operational figures to support the return: file VAT / GST from the accounting system.</p>
          </Panel>
        </div>
      )}

      {tab === 'customers' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="Buyers" value={String(buyers)} hint="with a customer record" icon={<Users size={17} />} />
            <Kpi label="New customers" value={String(newCust)} hint={range === 1 ? 'joined today' : `joined in ${range} days`} tone="good" icon={<Users size={17} />} />
            <Kpi label="Repeat purchase rate" value={`${Math.round((repeat / Math.max(1, buyers)) * 100)}%`} hint={`${repeat} bought 2+ times`} tone="good" icon={<Repeat size={17} />} />
            <Kpi label="Orders per buyer" value={(valid.filter((o) => st.customers.some((c) => c.id === o.customerId)).length / Math.max(1, buyers)).toFixed(1)} icon={<Package size={17} />} />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel title="Top customers" pad={false}>
              <DataTable rows={known.map((id) => [id, custStats.get(id) ?? 0] as const).sort((a, b) => b[1] - a[1]).slice(0, 6)} rowKey={(r) => r[0]}
                columns={[
                  { key: 'n', label: 'Customer', mobile: 'title', render: (r) => <span className="font-semibold">{st.customers.find((c) => c.id === r[0])?.name}</span> },
                  { key: 'o', label: 'Orders', render: (r) => <span className="num">{r[1]}</span> },
                  { key: 's', label: 'Spend', render: (r) => <span className="num font-semibold">{aed(valid.filter((o: AdminOrder) => o.customerId === r[0]).reduce((s, o) => s + o.total - o.refunded, 0))}</span> },
                ]} />
            </Panel>
            <Panel title="Orders by channel"><BarList format={(n) => `${n} orders`} items={chRows.map((r) => ({ label: CHANNELS[r.id].label, value: r.orders, color: CHANNELS[r.id].color }))} /><p className="mt-3 text-xs text-ink-500">Marketplace buyers appear in Customers only when staff enter their name. Campaign attribution needs the Meta Pixel and Google Analytics integrations.</p></Panel>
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

      {tab === 'exports' && <ExportCentre scope={scope} canExport={canExport} onExport={(ids, name) => setExp({ ids, name })} />}

      {exp && <ExportModal open onClose={() => setExp(null)} tables={exportFor(exp.ids)} name={exp.name} scope={scopeLabel(scope)} />}
    </>
  );
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const parseAt = (at: string) => { const parts = at.split(' '); return { time: parts[parts.length - 1], day: parts.length > 1 ? parts[0] : '' }; };
function nextRun(sc: ReportSchedule) {
  const { time, day } = parseAt(sc.at);
  const d = new Date(TODAY.getTime() + 864e5);
  if (sc.every === 'Weekly') { const want = Math.max(0, WEEKDAYS.indexOf(day)); while ((d.getDay() + 6) % 7 !== want) d.setDate(d.getDate() + 1); }
  if (sc.every === 'Monthly') { const n = parseInt(day, 10) || 1; while (d.getDate() !== n) d.setDate(d.getDate() + 1); }
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} ${time}`;
}

function ExportCentre({ scope, canExport, onExport }: { scope: Scope; canExport: boolean; onExport: (ids: string[], name: string) => void }) {
  const st = useAdmin();
  const [edit, setEdit] = useState<ReportSchedule | null>(null);
  const counts = Object.fromEntries(REPORTS.map((r) => [r.id, r.build(st, scope).rows.length]));
  const history = st.audit.filter((a) => /^Exported|import:|Report schedule|Bulk import/i.test(a.action)).slice(0, 10);
  const groups = [...new Set(REPORTS.map((r) => r.group))];
  const me = st.staff.find((s) => s.name === ROLES[st.role].person)?.email ?? 'you@tanglo.example';
  const blank = (report = 'daily'): ReportSchedule => ({ id: 'SCH-' + (Math.max(0, ...st.schedules.map((x) => Number(x.id.slice(4)))) + 1), report, every: 'Weekly', at: 'Monday 08:00', format: 'xlsx', to: me, active: true, country: st.countryFilter, channel: 'ALL' });

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white"><Layers size={18} /></span><div className="min-w-0"><div className="font-bold">Full report pack</div><p className="text-sm text-ink-700">All {REPORTS.length} reports in one Excel workbook, one sheet each · {scopeLabel(scope)}</p></div></div>
        {canExport && <button className={btn.primary} onClick={() => onExport(REPORTS.map((r) => r.id), 'report pack')}><FileSpreadsheet size={16} />Export pack</button>}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Report library" pad={false}>
          {groups.map((g) => (
            <div key={g}>
              <div className="border-b border-ink-100 bg-ink-50/70 px-5 py-2 text-[11.5px] font-bold uppercase tracking-wide text-ink-500">{g}</div>
              <ul className="divide-y divide-ink-100 border-b border-ink-100 last:border-0">
                {REPORTS.filter((r) => r.group === g).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3">
                    <span className="min-w-0 flex-1 basis-[220px]"><span className="block font-semibold">{r.title}</span><span className="block text-xs text-ink-500">{r.desc}</span></span>
                    <span className="num shrink-0 text-xs text-ink-500">{counts[r.id]} rows</span>
                    {canExport && <span className="flex shrink-0 gap-1.5">
                      <button className={btn.sm} onClick={() => onExport([r.id], r.title.toLowerCase())}><Download size={14} />Export</button>
                      <button className={btn.sm} onClick={() => setEdit(blank(r.id))} aria-label={`Schedule ${r.title}`} title="Schedule by email"><CalendarClock size={14} /></button>
                    </span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Scheduled emails" pad={false} action={canExport && <button className={btn.sm} onClick={() => setEdit(blank())}><Plus size={14} />New</button>}>
            {st.schedules.length ? (
              <ul className="divide-y divide-ink-100">
                {st.schedules.map((sc) => (
                  <li key={sc.id} className="grid gap-1.5 px-5 py-3 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="font-semibold">{reportById(sc.report).title}</span><Pill tone={sc.active ? 'good' : 'mute'}>{sc.active ? 'Active' : 'Paused'}</Pill></div>
                    <div className="text-xs text-ink-500">{sc.every} · {sc.at} · {sc.format === 'xlsx' ? 'Excel' : 'CSV'} · {sc.country === 'ALL' ? 'all countries' : sc.country} · {channelLabel(sc.channel as ChannelFilter)}</div>
                    <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink-500"><Mail size={12} className="shrink-0" /><span className="truncate">{sc.to}</span></div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-ink-500">{sc.active ? <>Next: <b className="text-ink">{nextRun(sc)}</b></> : 'Not sending'}{sc.last && <> · last {sc.last}</>}</span>
                      {canExport && <span className="flex gap-1">
                        <button className={btn.sm} onClick={() => st.toggleSchedule(sc.id)} aria-label={sc.active ? 'Pause' : 'Resume'}>{sc.active ? <Pause size={13} /> : <Play size={13} />}</button>
                        <button className={btn.sm} onClick={() => setEdit({ ...sc })} aria-label="Edit"><Pencil size={13} /></button>
                        <button className={btn.sm} onClick={() => st.removeSchedule(sc.id)} aria-label="Delete"><Trash2 size={13} /></button>
                      </span>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="p-6 text-center text-sm text-ink-500">No scheduled reports yet.</p>}
          </Panel>
          <Panel title="Recent exports and imports" action={<History size={15} className="text-ink-500" />}>
            {history.length ? <ul className="grid gap-2 text-sm">{history.map((h, i) => <li key={i} className="flex justify-between gap-3 border-b border-ink-100 pb-2 last:border-0"><span className="min-w-0"><span className="block font-semibold">{h.action}</span><span className="block text-xs text-ink-500">{h.who}</span></span><span className="shrink-0 text-xs text-ink-500">{h.at}</span></li>)}</ul> : <p className="text-sm text-ink-500">Nothing exported yet in this session. Every export and import is listed here and in the audit trail.</p>}
          </Panel>
        </div>
      </div>
      {edit && <ScheduleModal sc={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function ScheduleModal({ sc, onClose }: { sc: ReportSchedule; onClose: () => void }) {
  const st = useAdmin();
  const [d, setD] = useState(sc);
  const [err, setErr] = useState('');
  const { time, day } = parseAt(d.at);
  const setAt = (every: ReportSchedule['every'], dd: string, t: string) => setD({ ...d, every, at: every === 'Daily' ? t : `${dd || (every === 'Weekly' ? 'Monday' : '1st')} ${t}` });
  const exists = st.schedules.some((x) => x.id === sc.id);
  const locked = st.countryFilter !== 'ALL';
  const preview: ExportTable = reportById(d.report).build(st, { days: d.every === 'Daily' ? 1 : d.every === 'Weekly' ? 7 : 14, country: d.country, channel: d.channel as ChannelFilter });
  const emailsOk = d.to.split(',').map((e) => e.trim()).filter(Boolean).every((e) => /^\S+@\S+\.\S+$/.test(e)) && d.to.trim() !== '';
  return (
    <Modal open onClose={onClose} title={exists ? 'Edit scheduled report' : 'Schedule a report'} footer={<>
      <button className={cx(btn.ghost, 'me-auto')} onClick={() => { if (!emailsOk) { setErr('Enter one or more valid email addresses, separated by commas'); return; } setErr(''); st.logExport(reportById(d.report).title.toLowerCase(), preview.rows.length, d.format, 'email'); st.notify(`Test email sent to ${d.to.split(',')[0].trim()} (demo)`); }}><Mail size={16} />Send test</button>
      <button className={btn.ghost} onClick={onClose}>Cancel</button>
      <button className={btn.primary} onClick={() => { const e = st.saveSchedule(d); if (e) setErr(e); else onClose(); }}>Save schedule</button>
    </>}>
      <div className="grid gap-3">
        <Field label="Report"><select className={inputCls} value={d.report} onChange={(e) => setD({ ...d, report: e.target.value })}>{REPORTS.map((r) => <option key={r.id} value={r.id}>{r.group} · {r.title}</option>)}</select></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Every"><select className={inputCls} value={d.every} onChange={(e) => setAt(e.target.value as ReportSchedule['every'], '', time)}><option>Daily</option><option>Weekly</option><option>Monthly</option></select></Field>
          {d.every !== 'Daily' ? <Field label={d.every === 'Weekly' ? 'On' : 'Day'}><select className={inputCls} value={day} onChange={(e) => setAt(d.every, e.target.value, time)}>{(d.every === 'Weekly' ? WEEKDAYS : ['1st', '15th', '28th']).map((x) => <option key={x}>{x}</option>)}</select></Field> : <span />}
          <Field label="At (local)"><select className={inputCls} value={time} onChange={(e) => setAt(d.every, day, e.target.value)}>{['07:00', '08:00', '09:00', '13:00', '18:00'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Format"><select className={inputCls} value={d.format} onChange={(e) => setD({ ...d, format: e.target.value as 'xlsx' | 'csv' })}><option value="xlsx">Excel</option><option value="csv">CSV</option></select></Field>
          <Field label="Country"><select className={inputCls} value={d.country} disabled={locked} onChange={(e) => setD({ ...d, country: e.target.value as ReportSchedule['country'] })}><option value="ALL">All</option>{CC.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          <Field label="Channel"><select className={inputCls} value={d.channel} onChange={(e) => setD({ ...d, channel: e.target.value })}><option value="ALL">All</option><option value="own">Own</option><option value="marketplaces">Marketplaces</option>{MARKETPLACES.map((m) => <option key={m} value={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Email to" hint="Separate several addresses with commas"><input className={inputCls} type="text" inputMode="email" value={d.to} onChange={(e) => setD({ ...d, to: e.target.value })} /></Field>
        <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">Each email covers the {d.every === 'Daily' ? 'previous day' : d.every === 'Weekly' ? 'previous 7 days' : 'previous month'} and attaches the file. Right now it would contain <b className="num">{preview.rows.length}</b> rows. Emails are sent by the backend in production.</p>
        {err && <p className="text-sm text-deal" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}
