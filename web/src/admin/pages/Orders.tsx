import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Download, FileText, Package, Search, MessageSquarePlus, RotateCcw, XCircle, CreditCard, ChevronRight, Truck, Printer, AlertTriangle, Undo2 } from 'lucide-react';
import { ExportModal } from '../components/ExportModal';
import { REPORTS, inChannel, scopeLabel, type ChannelFilter } from '../reports';
import { useAdmin } from '../store';
import { COUNTRIES, productById } from '../../data/catalog';
import { CHANNELS, COURIERS, MARKETPLACES, STEPS, dayLabel, type AdminOrder, type ChannelId, lineAed } from '../data';
import { ChannelBadge, ChannelOrderModal } from './ChannelOrder';
import { NewReturnModal } from './Returns';
import { Avatar, DataTable, Field, Modal, PageHeader, Panel, Pill, Steps, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { aed, useScopedOrders } from './Dashboard';
import { cx } from '../../lib/format';

type Tab = 'all' | 'fulfil' | 'exceptions' | 'transit' | 'done' | 'cancelled';
const NEXT = ['Verify payment', 'Accept order', 'Pick & pack', 'Dispatch', 'Mark in transit', 'Mark delivered', 'Reconcile'];

function Detail({ o }: { o: AdminOrder }) {
  const st = useAdmin();
  const nav = useNavigate();
  const cust = st.customers.find((c) => c.id === o.customerId);
  const c = COUNTRIES[o.country];
  const [modal, setModal] = useState<'refund' | 'note' | 'invoice' | 'slip' | 'cancel' | 'courier' | 'label' | 'fail' | 'return' | null>(null);
  const [cr, setCr] = useState({ courier: COURIERS[0], service: 'Standard', parcels: 1 });
  const [failReason, setFailReason] = useState('Customer not available');
  const caseOpen = st.returns.find((r) => r.orderNo === o.no && !['Refunded', 'Exchanged', 'Rejected'].includes(r.status));
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('Damaged item');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const canEdit = st.can('orders', 'edit');
  const sub = o.items.reduce((s, it) => s + lineAed(it), 0);
  const tax = sub * c.tax;
  const ship = Math.max(0, o.total - sub - tax);
  const failed = o.payState === 'Failed';

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button onClick={() => nav('/admin/orders')} className="mb-2 flex items-center gap-1 text-sm font-semibold text-brand xl:hidden"><ArrowLeft size={16} />All orders</button>
          <h2 className="num font-display text-xl font-bold">{o.no}</h2>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-500">{dayLabel(o.daysAgo)} · {c.flag} {c.name.en} · <ChannelBadge id={o.source} small />{o.extRef && <span className="num">#{o.extRef}</span>}{o.whId && <span>· ships from {o.whId}</span>}</p>
        </div>
        <div className="flex flex-wrap gap-1.5"><Pill>{o.payState}</Pill><Pill>{o.cancelled ? 'Cancelled' : STEPS[o.step]}</Pill></div>
      </div>
      <Panel><Steps steps={STEPS} current={o.step} cancelled={o.cancelled} /></Panel>
      {o.failedDelivery && o.step === 5 && <div className="flex gap-2 rounded-xl bg-warn-50 p-3 text-sm text-warn"><AlertTriangle size={17} className="shrink-0" />Last delivery attempt failed. The courier re-attempts tomorrow; the customer was sent a reschedule link.</div>}
      {failed && <div className="rounded-xl bg-red-50 p-3 text-sm text-deal">Card payment failed. Retry the charge or ask the customer to switch to cash on delivery. Stock is held for 30 minutes.</div>}
      {canEdit && !o.cancelled && (
        <div className="flex flex-wrap gap-2">
          {o.step < 7 && !failed && (o.step === 3
            ? <button className={btn.primary} onClick={() => setModal('courier')}><Truck size={16} />Book courier &amp; dispatch</button>
            : <button className={btn.primary} onClick={() => st.advanceOrder(o.no)}>{o.step === 5 && o.failedDelivery ? 'Re-attempt: mark delivered' : NEXT[o.step]}<ChevronRight size={16} /></button>)}
          {o.step === 5 && !o.failedDelivery && <button className={btn.ghost} onClick={() => setModal('fail')}><AlertTriangle size={16} />Delivery failed</button>}
          {o.step >= 6 && !caseOpen && st.can('returns', 'create') && <button className={btn.ghost} onClick={() => setModal('return')}><Undo2 size={16} />Return / exchange</button>}
          {caseOpen && <Link to={`/admin/returns?id=${caseOpen.id}`} className={btn.ghost}><Undo2 size={16} />{caseOpen.id} · {caseOpen.status}</Link>}
          {failed && <button className={btn.primary} onClick={() => st.retryPayment(o.no)}><CreditCard size={16} />Retry payment</button>}
          {o.step >= 1 && o.refunded < o.total && <button className={btn.ghost} onClick={() => { setErr(''); setAmount(''); setModal('refund'); }}><RotateCcw size={16} />Refund</button>}
          {o.step < 4 && <button className={btn.danger} onClick={() => setModal('cancel')}><XCircle size={16} />Cancel</button>}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Items" pad={false}>
          <ul className="divide-y divide-ink-100">
            {o.items.map((it) => { const p = productById(it.id)!; return (
              <li key={it.id} className="flex items-center gap-3 px-5 py-3"><Thumb src={p.image} size={44} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.name.en}</span><span className="num block text-xs text-ink-500">{p.sku} · {it.qty} × {aed(p.price)}</span></span><span className="num text-sm font-semibold">{aed(lineAed(it))}</span></li>
            ); })}
          </ul>
          <dl className="grid gap-1.5 border-t border-ink-100 px-5 py-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd className="num">{aed(sub)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-500">{c.taxName.en}</dt><dd className="num">{aed(tax)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-500">Delivery</dt><dd className="num">{o.pay === 'marketplace' ? 'Marketplace' : ship < 0.5 ? 'Free' : aed(ship)}</dd></div>
            {o.refunded > 0 && <div className="flex justify-between text-deal"><dt>Refunded</dt><dd className="num">−{aed(o.refunded)}</dd></div>}
            <div className="flex justify-between border-t border-ink-100 pt-2 font-bold"><dt>Total ({o.pay === 'card' ? 'Card' : o.pay === 'cod' ? 'COD' : `Paid on ${CHANNELS[o.source].label}`})</dt><dd className="num">{aed(o.total)}</dd></div>
            {o.pay === 'marketplace' && <>
              <div className="flex justify-between text-deal"><dt>{CHANNELS[o.source].label} commission</dt><dd className="num">−{aed(o.commission ?? 0)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Payout ({o.payState === 'Paid out' ? 'received' : 'expected'})</dt><dd className="num">{aed(o.total - (o.commission ?? 0) - o.refunded)}</dd></div>
            </>}
          </dl>
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Customer">
            {cust ? <div className="flex items-center gap-3"><Avatar name={cust.name} size={40} /><div className="min-w-0 text-sm"><div className="font-bold">{cust.name}</div><div className="truncate text-ink-500">{cust.email}</div><div className="num text-ink-500">{cust.phone}</div></div></div>
              : <div className="flex items-center gap-3"><Avatar name={o.customer} size={40} /><div className="min-w-0 text-sm"><div className="font-bold">{o.customer}</div><div className="text-ink-500">Buyer contact and address are held in the {CHANNELS[o.source].label} seller portal.</div></div></div>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-500"><span>Courier ref: <span className="num font-semibold text-ink">{o.courier ?? 'Not booked yet'}</span>{o.carrier && <span className="block text-xs">{o.carrier}</span>}</span>{o.courier && <button className={btn.sm} onClick={() => setModal('label')}><Printer size={14} />Label</button>}</div>
          </Panel>
          <Panel title="Documents"><div className="flex flex-wrap gap-2"><button className={btn.sm} onClick={() => setModal('invoice')}><FileText size={14} />Tax invoice</button><button className={btn.sm} onClick={() => setModal('slip')}><Package size={14} />Packing slip</button></div></Panel>
          <Panel title="Notes & history" action={canEdit && <button className={btn.sm} onClick={() => { setNote(''); setModal('note'); }}><MessageSquarePlus size={14} />Add</button>}>
            <ul className="grid gap-2 text-sm">{o.notes.length ? o.notes.map((n, i) => <li key={i} className="rounded-lg bg-ink-50 p-2.5">{n}</li>) : <li className="text-ink-500">No notes yet.</li>}</ul>
          </Panel>
        </div>
      </div>

      <Modal open={modal === 'refund'} onClose={() => setModal(null)} title={`Refund ${o.no}`} footer={<>
        <button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button>
        <button className={btn.primary} onClick={() => { const e = st.refund(o.no, Number(amount), reason); if (e) setErr(e); else setModal(null); }}>Submit refund</button>
      </>}>
        <div className="grid gap-3">
          <p className="rounded-lg bg-ink-50 p-3 text-sm">Refundable: <strong className="num">{aed(o.total - o.refunded)}</strong>. Partial refunds go back to the original payment method.</p>
          <Field label="Amount (AED)"><input className={inputCls} type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
          <Field label="Reason"><select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}>{['Damaged item', 'Return received', 'Late delivery goodwill', 'Wrong item sent'].map((r) => <option key={r}>{r}</option>)}</select></Field>
          {err && <p className="text-sm text-deal" role="alert">{err}</p>}
        </div>
      </Modal>
      <Modal open={modal === 'cancel'} onClose={() => setModal(null)} title="Cancel this order?" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Keep order</button><button className={btn.danger} onClick={() => { st.cancelOrder(o.no); setModal(null); }}>Cancel order</button></>}>
        <p className="text-sm text-ink-700">Reserved stock goes back to {o.whId ?? c.warehouse}. {o.payState === 'Paid' ? 'The card payment will be refunded in full.' : o.pay === 'marketplace' ? `Cancel it in the ${CHANNELS[o.source].label} seller portal too, so the buyer is refunded.` : ''}</p>
      </Modal>
      <Modal open={modal === 'note'} onClose={() => setModal(null)} title="Add internal note" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={btn.primary} disabled={!note.trim()} onClick={() => { st.addNote(o.no, note.trim()); st.log('Note added', o.no); setModal(null); }}>Save note</button></>}>
        <textarea className={cx(inputCls, '!min-h-[110px] py-2')} value={note} onChange={(e) => setNote(e.target.value)} autoFocus placeholder="Visible to staff only" />
      </Modal>
      <Modal open={modal === 'invoice' || modal === 'slip'} onClose={() => setModal(null)} title={modal === 'invoice' ? 'Tax invoice preview' : 'Packing slip preview'} wide footer={<button className={btn.ghost} onClick={() => setModal(null)}>Close</button>}>
        <div className="rounded-xl border border-ink-200 p-5 text-sm">
          <div className="flex justify-between"><div><div className="font-display text-lg font-bold text-brand">Tanglo</div><div className="text-xs text-ink-500">{modal === 'invoice' ? `Tax registration: to be supplied (${c.name.en})` : c.warehouse}</div></div><div className="num text-end"><div className="font-bold">{modal === 'invoice' ? o.no.replace('TNG', 'INV') : o.no}</div><div className="text-xs text-ink-500">{dayLabel(o.daysAgo)} 2026</div></div></div>
          <div className="mt-4 text-xs text-ink-500">{modal === 'invoice' ? 'Bill to' : 'Ship to'}: <span className="text-ink">{cust?.name} · {cust?.phone}</span></div>
          <table className="mt-3 w-full"><tbody>{o.items.map((it) => { const p = productById(it.id)!; return <tr key={it.id} className="border-t border-ink-100"><td className="py-2">{p.name.en}<div className="num text-xs text-ink-500">{p.sku}</div></td><td className="num py-2 text-center">×{it.qty}</td>{modal === 'invoice' && <td className="num py-2 text-end">{aed(lineAed(it))}</td>}</tr>; })}</tbody></table>
          {modal === 'invoice' && <div className="num mt-3 border-t border-ink-200 pt-2 text-end font-bold">Total {aed(o.total)} (incl. {c.taxName.en})</div>}
        </div>
        <p className="mt-2 text-xs text-ink-500">PDF and printing are produced by the backend in the production build.</p>
      </Modal>
      <Modal open={modal === 'courier'} onClose={() => setModal(null)} title="Book courier and dispatch" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={btn.primary} onClick={() => { st.bookCourier(o.no, cr.courier, cr.service, cr.parcels); setModal('label'); }}><Truck size={16} />Book and print label</button></>}>
        <div className="grid gap-3">
          <Field label="Courier"><select className={inputCls} value={cr.courier} onChange={(e) => setCr({ ...cr, courier: e.target.value })}>{COURIERS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Service"><select className={inputCls} value={cr.service} onChange={(e) => setCr({ ...cr, service: e.target.value })}><option>Standard</option><option>Express</option></select></Field>
            <Field label="Parcels"><input className={inputCls} type="number" min={1} max={9} value={cr.parcels} onChange={(e) => setCr({ ...cr, parcels: Math.max(1, Number(e.target.value)) })} /></Field>
          </div>
          <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">Ship from {c.warehouse} to {cust?.name}. {o.pay === 'cod' ? <>Courier collects <strong className="num">{aed(o.total)}</strong> cash on delivery.</> : 'Prepaid by card.'} The customer gets a tracking link by email.</p>
        </div>
      </Modal>
      <Modal open={modal === 'label'} onClose={() => setModal(null)} title="Shipping label" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Close</button><button className={btn.primary} onClick={() => st.notify('Sent to label printer (demo)')}><Printer size={16} />Print</button></>}>
        <div className="mx-auto w-full max-w-[340px] rounded-xl border-2 border-ink p-4 font-mono text-[12px] leading-relaxed">
          <div className="flex justify-between border-b-2 border-ink pb-2 font-sans"><span className="font-display text-lg font-bold">Tanglo</span><span className="text-end text-[11px] font-bold uppercase">{o.carrier ?? COURIERS[0]}<br />{o.pay === 'cod' ? `COD ${aed(o.total)}` : 'Prepaid'}</span></div>
          <div className="grid grid-cols-2 gap-2 border-b border-ink py-2"><div><div className="text-[10px] uppercase text-ink-500">From</div>{c.warehouse}<br />{c.name.en}</div><div><div className="text-[10px] uppercase text-ink-500">To</div>{cust?.name}<br /><span className="num">{cust?.phone}</span></div></div>
          <div className="py-3 text-center">
            <div className="flex h-14 items-stretch justify-center gap-[2px]" aria-hidden>{(o.courier ?? o.no).split('').concat((o.courier ?? o.no).split('')).map((ch, i) => <span key={i} className="bg-ink" style={{ width: (ch.charCodeAt(0) % 3) + 1 }} />)}</div>
            <div className="num mt-1 text-sm font-bold tracking-widest">{o.courier ?? 'NOT BOOKED'}</div>
          </div>
          <div className="flex justify-between border-t border-ink pt-2"><span className="num">{o.no}</span><span>{o.items.reduce((s, it) => s + it.qty, 0)} item(s)</span></div>
        </div>
      </Modal>
      <Modal open={modal === 'fail'} onClose={() => setModal(null)} title="Record failed delivery" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={btn.primary} onClick={() => { st.failDelivery(o.no, failReason); setModal(null); }}>Log and reschedule</button></>}>
        <Field label="What happened?"><select className={inputCls} value={failReason} onChange={(e) => setFailReason(e.target.value)}>{['Customer not available', 'Wrong or incomplete address', 'Customer refused delivery', 'Customer asked to reschedule'].map((r) => <option key={r}>{r}</option>)}</select></Field>
        <p className="mt-3 text-sm text-ink-500">After 3 failed attempts the parcel returns to the warehouse and stock is restored.</p>
      </Modal>
      {modal === 'return' && <NewReturnModal open orderNo={o.no} onClose={() => setModal(null)} />}
    </div>
  );
}

export default function Orders() {
  const { no } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const st = useAdmin();
  const orders = useScopedOrders();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState(params.get('q') ?? '');
  const [days, setDays] = useState(14);
  const [channel, setChannel] = useState<ChannelFilter>('ALL');
  const [entry, setEntry] = useState(false);
  const [exp, setExp] = useState(false);
  const selected = st.orders.find((o) => o.no === no);

  const filters: Record<Tab, (o: AdminOrder) => boolean> = {
    all: () => true, fulfil: (o) => !o.cancelled && o.payState !== 'Failed' && o.step >= 1 && o.step <= 3,
    exceptions: (o) => o.payState === 'Failed' || o.refunded > 0 || !!o.failedDelivery, transit: (o) => !o.cancelled && (o.step === 4 || o.step === 5),
    done: (o) => !o.cancelled && o.step >= 6, cancelled: (o) => !!o.cancelled,
  };
  const base = orders.filter((o) => o.daysAgo < days && inChannel(o, channel));
  const list = useMemo(() => base.filter(filters[tab]).filter((o) => !q || `${o.no} ${o.extRef ?? ''} ${o.customer} ${o.items.map((i) => `${productById(i.id)?.name.en} ${productById(i.id)?.sku}`).join(' ')}`.toLowerCase().includes(q.toLowerCase())), [base, tab, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const scope = { days, country: st.countryFilter, channel };
  const exportTables = () => {
    const keep = new Set(list.map((o) => o.no));
    return REPORTS.filter((r) => r.id === 'orders' || r.id === 'lines').map((r) => { const t = r.build(st, scope); return { ...t, rows: t.rows.filter((row) => keep.has(String(row.no))) }; });
  };

  return (
    <>
      <PageHeader title="Orders" sub="Website, app, direct and marketplace orders in one list. Every stage change is logged." actions={<>
        {st.can('orders', 'export') && <button className={btn.ghost} onClick={() => setExp(true)}><Download size={16} />Export</button>}
        {st.can('orders', 'create') && <button className={btn.primary} onClick={() => setEntry(true)}><Plus size={16} />Marketplace / manual order</button>}
      </>} />
      <div className={cx('grid items-start gap-4', selected && 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]')}>
        <Panel pad={false} className={cx(selected && 'hidden xl:block')}>
          <div className="grid gap-3 border-b border-ink-100 p-4">
            <div className="relative min-w-0"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., marketplace ID, customer, product or SKU" className={cx(inputCls, 'ps-9')} aria-label="Search orders" /></div>
            <div className="grid grid-cols-2 gap-2">
              <select className={inputCls} value={channel} onChange={(e) => setChannel(e.target.value as ChannelFilter)} aria-label="Channel">
                <option value="ALL">All channels</option><option value="own">Website and app</option><option value="marketplaces">All marketplaces</option>
                <optgroup label="Marketplaces">{MARKETPLACES.map((m) => <option key={m} value={m}>{CHANNELS[m].label}</option>)}</optgroup>
                <optgroup label="Own and direct">{(['Web', 'App', 'WhatsApp', 'Phone'] as ChannelId[]).map((m) => <option key={m} value={m}>{CHANNELS[m].label}</option>)}</optgroup>
              </select>
              <select className={inputCls} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Date range"><option value={1}>Today</option><option value={3}>Last 3 days</option><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option></select>
            </div>
            <Tabs value={tab} onChange={setTab} items={(Object.keys(filters) as Tab[]).map((k) => ({ id: k, label: { all: 'All', fulfil: 'To fulfil', exceptions: 'Exceptions', transit: 'In transit', done: 'Delivered', cancelled: 'Cancelled' }[k], count: base.filter(filters[k]).length }))} />
          </div>
          <DataTable<AdminOrder> rows={list} rowKey={(o) => o.no} selected={no} onRow={(o) => nav(`/admin/orders/${o.no}`)} empty="No orders match."
            columns={[
              { key: 'no', label: 'Order', mobile: 'title', render: (o) => <span className="flex items-center gap-2"><span className="num font-bold text-brand">{o.no}</span>{(o.fromStorefront || (o.daysAgo === 0 && Number(o.no.slice(-6)) >= 900)) && <Pill tone="info">New</Pill>}</span> },
              { key: 'ch', label: 'Channel', render: (o) => <ChannelBadge id={o.source} small /> },
              { key: 'd', label: 'Date', render: (o) => dayLabel(o.daysAgo) },
              { key: 'c', label: 'Customer', render: (o) => o.customer, className: selected ? 'xl:hidden' : '' },
              { key: 't', label: 'Total', render: (o) => <span className="num font-semibold">{aed(o.total)}</span> },
              { key: 'p', label: 'Payment', render: (o) => <Pill>{o.payState}</Pill>, className: selected ? 'xl:hidden' : '' },
              { key: 's', label: 'Status', render: (o) => <Pill>{o.cancelled ? 'Cancelled' : STEPS[o.step]}</Pill> },
            ]} />
        </Panel>
        {selected ? <Detail o={selected} /> : no ? <Panel><p className="text-sm">Order not found. <Link className="font-bold text-brand" to="/admin/orders">Back to orders</Link></p></Panel> : null}
      </div>

      <ExportModal open={exp} onClose={() => setExp(false)} tables={exportTables} name="orders" scope={`${list.length} orders · ${scopeLabel(scope)}${tab !== 'all' ? ` · ${tab}` : ''}${q ? ` · “${q}”` : ''}`} />
      {entry && <ChannelOrderModal onClose={() => setEntry(false)} />}
    </>
  );
}
