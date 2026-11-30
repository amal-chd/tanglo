import { useState } from 'react';
import { Download, Plus, Banknote, CreditCard, RotateCcw, Landmark, Receipt, TrendingUp, PackageCheck, Check, X, Store, Percent } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { CATEGORIES, COUNTRIES, productById } from '../../data/catalog';
import { CHANNELS, MARKETPLACES, dayLabel, type AdminOrder, lineAed } from '../data';
import { ChannelBadge } from './ChannelOrder';
import { BarList, DataTable, Field, Kpi, Modal, PageHeader, Panel, Pill, btn, inputCls } from '../components/kit';
import { ExportModal } from '../components/ExportModal';
import { reportById, scopeLabel } from '../reports';
import { aed, useScopedOrders } from './Dashboard';
import type { CountryCode } from '../../lib/types';

export default function Finance() {
  const st = useAdmin();
  const orders = useScopedOrders();
  const expenses = st.expenses;
  const purchases = st.pos.filter((p) => (p.status === 'Received' || p.status === 'Partially received') && inScope(p.warehouse, st.countryFilter)).reduce((s, p) => s + p.lines.reduce((x, l) => x + l.qty * l.cost, 0), 0);
  const [add, setAdd] = useState(false);
  const [exp, setExp] = useState(false);
  const [nx, setNx] = useState({ category: 'Packaging', vendor: '', amount: '' });
  const valid = orders.filter((o) => !o.cancelled && o.payState !== 'Failed');
  const gross = valid.reduce((s, o) => s + o.total, 0);
  const refunds = valid.reduce((s, o) => s + o.refunded, 0);
  const taxOf = (o: AdminOrder) => { const c = COUNTRIES[o.country]; const sub = o.items.reduce((s, it) => s + lineAed(it), 0); return sub * c.tax; };
  const tax = valid.reduce((s, o) => s + taxOf(o), 0);
  const cogs = valid.reduce((s, o) => s + o.items.reduce((x, it) => x + productById(it.id)!.cost * it.qty, 0), 0);
  const card = valid.filter((o) => o.pay === 'card');
  const codDue = valid.filter((o) => o.pay === 'cod' && o.payState === 'COD due');
  const codCollected = valid.filter((o) => o.payState === 'COD collected');
  const spent = expenses.filter((e) => e.status === 'Approved').reduce((s, e) => s + e.amount, 0);
  const mkt = valid.filter((o) => o.pay === 'marketplace');
  const commission = mkt.reduce((s, o) => s + (o.commission ?? 0), 0);
  const payoutOf = (o: AdminOrder) => o.total - (o.commission ?? 0) - o.refunded;
  const payoutDue = mkt.filter((o) => o.payState === 'Payout pending').reduce((s, o) => s + payoutOf(o), 0);
  const net = gross - refunds - tax - commission;
  const allScoped = orders.length || 1;
  const byCat = CATEGORIES.map((c) => ({ label: c.name.en, value: valid.reduce((s, o) => s + o.items.filter((it) => productById(it.id)!.cat === c.id).reduce((x, it) => x + lineAed(it), 0), 0) })).sort((a, b) => b.value - a.value);
  const countries = (['AE', 'SA', 'IN'] as CountryCode[]).filter((c) => inScope(c, st.countryFilter));
  const scope = { days: 14, country: st.countryFilter, channel: 'ALL' as const };
  const financeTables = () => [
    { title: 'Summary', columns: [{ key: 'metric', label: 'Metric' }, { key: 'aed', label: 'AED', num: 'money' as const }], rows: [
      { metric: 'Gross sales (incl. tax and delivery)', aed: gross }, { metric: 'Refunds', aed: refunds }, { metric: 'Tax collected', aed: tax }, { metric: 'Marketplace commission', aed: commission },
      { metric: 'Net revenue', aed: net }, { metric: 'Cost of goods', aed: cogs }, { metric: 'Gross profit', aed: net - cogs }, { metric: 'Operating expenses (approved)', aed: spent },
      { metric: 'Operating profit (est.)', aed: net - cogs - spent }, { metric: 'Purchase costs (POs received)', aed: purchases }, { metric: 'COD outstanding', aed: codDue.reduce((s, o) => s + o.total, 0) }, { metric: 'Marketplace payouts due', aed: payoutDue },
    ].map((r) => ({ ...r, aed: Math.round(r.aed * 100) / 100 })) },
    ...['tax', 'payouts', 'channels', 'daily'].map((id) => reportById(id).build(st, scope)),
    { title: 'Expenses', columns: [{ key: 'date', label: 'Date' }, { key: 'category', label: 'Category' }, { key: 'vendor', label: 'Vendor' }, { key: 'amount', label: 'Amount (AED)', num: 'money' as const }, { key: 'status', label: 'Status' }], rows: expenses.map((e) => ({ ...e })) },
  ];

  return (
    <>
      <PageHeader title="Finance" sub="Operational sales and expense records for the last 14 days, in AED. Not a general ledger: sync to Zoho Books or QuickBooks for statutory accounts." actions={<>
        {st.can('finance', 'export') && <button className={btn.ghost} onClick={() => setExp(true)}><Download size={16} />Export report</button>}
        {st.can('finance', 'create') && <button className={btn.primary} onClick={() => setAdd(true)}><Plus size={16} />Record expense</button>}
      </>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Gross sales" value={aed(gross)} hint="incl. tax and delivery" icon={<TrendingUp size={17} />} />
        <Kpi label="Net revenue" value={aed(net)} hint="after refunds, tax and commission" tone="good" icon={<Landmark size={17} />} />
        <Kpi label="Gross profit" value={aed(net - cogs)} hint={`${Math.round(((net - cogs) / (net || 1)) * 100)}% margin after cost of goods`} tone="good" icon={<Receipt size={17} />} />
        <Kpi label="Tax collected" value={aed(tax)} hint="VAT / GST, all countries" icon={<Landmark size={17} />} />
        <Kpi label="Card payments" value={aed(card.reduce((s, o) => s + o.total, 0))} hint={`${card.length} orders via Stripe`} icon={<CreditCard size={17} />} />
        <Kpi label="COD outstanding" value={aed(codDue.reduce((s, o) => s + o.total, 0))} hint={`${codDue.length} orders awaiting courier remittance`} tone="warn" icon={<Banknote size={17} />} />
        <Kpi label="Refunds" value={aed(refunds)} hint={`${valid.filter((o) => o.refunded > 0).length} orders`} tone="warn" icon={<RotateCcw size={17} />} />
        <Kpi label="Operating expenses" value={aed(spent)} hint="approved this period" icon={<Receipt size={17} />} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Marketplace payouts due" value={aed(payoutDue)} hint={`${mkt.filter((o) => o.payState === 'Payout pending').length} orders, after commission`} tone="warn" icon={<Store size={17} />} />
        <Kpi label="Marketplace commission" value={aed(commission)} hint={`${mkt.length} marketplace orders`} tone="bad" icon={<Percent size={17} />} />
        <Kpi label="Purchase costs" value={aed(purchases)} hint="stock received from suppliers (POs)" icon={<PackageCheck size={17} />} />
        <Kpi label="Operating profit (est.)" value={aed(net - cogs - spent)} hint="gross profit minus approved expenses" tone={net - cogs - spent >= 0 ? 'good' : 'bad'} icon={<TrendingUp size={17} />} />
      </div>

      <Panel title="Marketplace settlements" pad={false} className="mt-4" action={<span className="text-xs text-ink-500">Commission rates are sample values</span>}>
        <DataTable rows={MARKETPLACES.map((m) => ({ m, os: mkt.filter((o) => o.source === m) })).filter((r) => r.os.length)} rowKey={(r) => r.m} empty="No marketplace orders in this period."
          columns={[
            { key: 'm', label: 'Marketplace', mobile: 'title', render: (r) => <ChannelBadge id={r.m} /> },
            { key: 'o', label: 'Orders', render: (r) => <span className="num">{r.os.length}</span> },
            { key: 'g', label: 'Gross', render: (r) => <span className="num">{aed(r.os.reduce((s, o) => s + o.total, 0))}</span> },
            { key: 'c', label: 'Commission', render: (r) => <span className="num text-deal">−{aed(r.os.reduce((s, o) => s + (o.commission ?? 0), 0))} <span className="text-xs text-ink-500">({CHANNELS[r.m].commission}%)</span></span> },
            { key: 'p', label: 'Paid out', render: (r) => <span className="num">{aed(r.os.filter((o) => o.payState === 'Paid out').reduce((s, o) => s + payoutOf(o), 0))}</span> },
            { key: 'd', label: 'Payout due', render: (r) => { const v = r.os.filter((o) => o.payState === 'Payout pending').reduce((s, o) => s + payoutOf(o), 0); return v > 0 ? <Pill tone="warn">{aed(v)}</Pill> : <Pill tone="good">Settled</Pill>; } },
          ]} />
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Card settlement reconciliation" pad={false}>
          <DataTable<AdminOrder> rows={card.slice(0, 8)} rowKey={(o) => o.no}
            columns={[
              { key: 'n', label: 'Stripe charge', mobile: 'title', render: (o) => <span className="num font-semibold">{o.no}</span> },
              { key: 'a', label: 'Charged', render: (o) => <span className="num">{aed(o.total)}</span> },
              { key: 's', label: 'Settled', render: (o) => <span className="num">{o.daysAgo < 2 ? '—' : aed(o.total - o.refunded)}</span> },
              { key: 'r', label: 'Result', render: (o) => <Pill>{o.daysAgo < 2 ? 'Settlement pending' : o.refunded ? 'Matched with refund' : 'Matched'}</Pill> },
            ]} />
        </Panel>
        <Panel title="Cash on delivery remittance" pad={false}>
          <DataTable<AdminOrder> rows={[...codDue, ...codCollected].slice(0, 8)} rowKey={(o) => o.no}
            columns={[
              { key: 'n', label: 'Order', mobile: 'title', render: (o) => <span className="num font-semibold">{o.no}</span> },
              { key: 'c', label: 'Courier ref', render: (o) => <span className="num">{o.courier ?? 'Not booked'}</span> },
              { key: 'a', label: 'Amount', render: (o) => <span className="num">{aed(o.total)}</span> },
              { key: 's', label: 'Status', render: (o) => <Pill>{o.payState === 'COD collected' ? 'Collected' : o.step >= 6 ? 'Remittance overdue' : 'Awaiting delivery'}</Pill> },
            ]} />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Country summary" pad={false} className="xl:col-span-2">
          <DataTable<CountryCode> rows={countries} rowKey={(c) => c}
            columns={[
              { key: 'c', label: 'Country', mobile: 'title', render: (c) => `${COUNTRIES[c].flag} ${COUNTRIES[c].name.en}` },
              { key: 'o', label: 'Orders', render: (c) => <span className="num">{valid.filter((o) => o.country === c).length}</span> },
              { key: 'r', label: 'Revenue (local)', render: (c) => { const v = valid.filter((o) => o.country === c).reduce((s, o) => s + o.total, 0); return <span className="num">{COUNTRIES[c].currency} {Math.round(v * COUNTRIES[c].fx).toLocaleString('en-US')}</span>; } },
              { key: 't', label: 'Tax', render: (c) => <span className="num">{COUNTRIES[c].taxName.en} · {aed(valid.filter((o) => o.country === c).reduce((s, o) => s + taxOf(o), 0))}</span> },
              { key: 'cod', label: 'COD', render: (c) => <Pill tone={COUNTRIES[c].cod ? 'good' : 'mute'}>{COUNTRIES[c].cod ? 'Enabled' : 'Off'}</Pill> },
            ]} />
        </Panel>
        <Panel title="Sales by category"><BarList items={byCat} format={aed} /></Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Expenses" pad={false} className="xl:col-span-2">
          <DataTable rows={expenses.map((e, i) => ({ ...e, i }))} rowKey={(e) => String(e.i)}
            columns={[
              { key: 'v', label: 'Vendor', mobile: 'title', render: (e) => <span className="font-semibold">{e.vendor}</span> },
              { key: 'd', label: 'Date', render: (e) => e.date },
              { key: 'c', label: 'Category', render: (e) => e.category },
              { key: 'a', label: 'Amount', render: (e) => <span className="num">{aed(e.amount)}</span> },
              { key: 's', label: 'Status', render: (e) => e.status === 'Pending' && st.can('finance', 'edit') ? <span className="inline-flex gap-1"><button className={btn.sm} onClick={() => st.setExpense(e.i, 'Approved')}><Check size={13} />Approve</button><button className={btn.sm} onClick={() => st.setExpense(e.i, 'Rejected')} aria-label="Reject"><X size={13} /></button></span> : <Pill>{e.status}</Pill> },
            ]} />
        </Panel>
        <Panel title="Conversion and returns">
          <BarList format={(n) => `${n}%`} items={[{ label: 'Visited a product page', value: 100 }, { label: 'Added to cart', value: 24 }, { label: 'Started checkout', value: 14 }, { label: 'Placed an order', value: 8 }]} />
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-ink-50 p-3"><div className="num font-display text-xl font-bold">{Math.round((orders.filter((o) => o.cancelled).length / allScoped) * 100)}%</div><div className="text-xs text-ink-500">Cancellation rate</div></div>
            <div className="rounded-xl bg-ink-50 p-3"><div className="num font-display text-xl font-bold">{Math.round((orders.filter((o) => o.refunded > 0).length / allScoped) * 100)}%</div><div className="text-xs text-ink-500">Refund rate</div></div>
          </div>
          <p className="mt-3 text-xs text-ink-500">Funnel figures are sample analytics until Google Analytics is connected.</p>
        </Panel>
      </div>

      <ExportModal open={exp} onClose={() => setExp(false)} tables={financeTables} name="finance pack" scope={`Finance pack · ${scopeLabel(scope)}`} />
      <Modal open={add} onClose={() => setAdd(false)} title="Record expense" footer={<><button className={btn.ghost} onClick={() => setAdd(false)}>Cancel</button><button className={btn.primary} disabled={!nx.vendor || !(Number(nx.amount) > 0)} onClick={() => { st.addExpense({ date: dayLabel(0), category: nx.category, vendor: nx.vendor, amount: Number(nx.amount), status: 'Pending' }); setAdd(false); setNx({ category: 'Packaging', vendor: '', amount: '' }); }}>Submit for approval</button></>}>
        <div className="grid gap-3">
          <Field label="Category"><select className={inputCls} value={nx.category} onChange={(e) => setNx({ ...nx, category: e.target.value })}>{['Packaging', 'Courier fees', 'Ads', 'Photography', 'Software', 'Rent'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Vendor"><input className={inputCls} value={nx.vendor} onChange={(e) => setNx({ ...nx, vendor: e.target.value })} /></Field>
          <Field label="Amount (AED)"><input className={inputCls} type="number" value={nx.amount} onChange={(e) => setNx({ ...nx, amount: e.target.value })} /></Field>
        </div>
      </Modal>
    </>
  );
}
