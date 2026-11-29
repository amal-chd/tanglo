import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Download, FileText, Package, Search, MessageSquarePlus, RotateCcw, XCircle, CreditCard, ChevronRight, Copy, Truck, Printer, AlertTriangle, Undo2 } from 'lucide-react';
import { useAdmin } from '../store';
import { COUNTRIES, PRODUCTS, productById } from '../../data/catalog';
import { COURIERS, STEPS, dayLabel, type AdminOrder } from '../data';
import { NewReturnModal } from './Returns';
import { Avatar, DataTable, Field, Modal, PageHeader, Panel, Pill, Steps, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { aed, useScopedOrders } from './Dashboard';
import { cx } from '../../lib/format';

type Tab = 'all' | 'fulfil' | 'exceptions' | 'transit' | 'done' | 'cancelled';
const NEXT = ['Verify payment', 'Accept order', 'Pick & pack', 'Dispatch', 'Mark in transit', 'Mark delivered', 'Reconcile'];

export function ExportModal({ open, onClose, csv, name }: { open: boolean; onClose: () => void; csv: string; name: string }) {
  const notify = useAdmin((s) => s.notify);
  return (
    <Modal open={open} onClose={onClose} title={`Export ${name}`} wide footer={<>
      <button className={btn.ghost} onClick={onClose}>Close</button>
      <button className={btn.primary} onClick={() => navigator.clipboard?.writeText(csv).then(() => notify('CSV copied to clipboard'), () => notify('Select the text to copy'))}><Copy size={16} />Copy CSV</button>
    </>}>
      <p className="mb-3 text-sm text-ink-500">In production this downloads as a .csv / Excel file. In the demo you can copy it.</p>
      <textarea readOnly value={csv} className="h-64 w-full rounded-xl border border-ink-200 bg-ink-50 p-3 font-mono text-xs" />
    </Modal>
  );
}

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
  const sub = o.items.reduce((s, it) => s + productById(it.id)!.price * it.qty, 0);
  const tax = sub * c.tax;
  const ship = Math.max(0, o.total - sub - tax);
  const failed = o.payState === 'Failed';

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button onClick={() => nav('/admin/orders')} className="mb-2 flex items-center gap-1 text-sm font-semibold text-brand xl:hidden"><ArrowLeft size={16} />All orders</button>
          <h2 className="num font-display text-xl font-bold">{o.no}</h2>
          <p className="text-sm text-ink-500">{dayLabel(o.daysAgo)} · {c.flag} {c.name.en} · via {o.source}</p>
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
              <li key={it.id} className="flex items-center gap-3 px-5 py-3"><Thumb src={p.image} size={44} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.name.en}</span><span className="num block text-xs text-ink-500">{p.sku} · {it.qty} × {aed(p.price)}</span></span><span className="num text-sm font-semibold">{aed(p.price * it.qty)}</span></li>
            ); })}
          </ul>
          <dl className="grid gap-1.5 border-t border-ink-100 px-5 py-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd className="num">{aed(sub)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-500">{c.taxName.en}</dt><dd className="num">{aed(tax)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-500">Delivery</dt><dd className="num">{ship < 0.5 ? 'Free' : aed(ship)}</dd></div>
            {o.refunded > 0 && <div className="flex justify-between text-deal"><dt>Refunded</dt><dd className="num">−{aed(o.refunded)}</dd></div>}
            <div className="flex justify-between border-t border-ink-100 pt-2 font-bold"><dt>Total ({o.pay === 'card' ? 'Card' : 'COD'})</dt><dd className="num">{aed(o.total)}</dd></div>
          </dl>
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Customer">
            {cust && <div className="flex items-center gap-3"><Avatar name={cust.name} size={40} /><div className="min-w-0 text-sm"><div className="font-bold">{cust.name}</div><div className="truncate text-ink-500">{cust.email}</div><div className="num text-ink-500">{cust.phone}</div></div></div>}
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
        <p className="text-sm text-ink-700">Reserved stock goes back to the {c.warehouse}. {o.payState === 'Paid' ? 'The card payment will be refunded in full.' : ''}</p>
      </Modal>
      <Modal open={modal === 'note'} onClose={() => setModal(null)} title="Add internal note" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={btn.primary} disabled={!note.trim()} onClick={() => { st.addNote(o.no, note.trim()); st.log('Note added', o.no); setModal(null); }}>Save note</button></>}>
        <textarea className={cx(inputCls, '!min-h-[110px] py-2')} value={note} onChange={(e) => setNote(e.target.value)} autoFocus placeholder="Visible to staff only" />
      </Modal>
      <Modal open={modal === 'invoice' || modal === 'slip'} onClose={() => setModal(null)} title={modal === 'invoice' ? 'Tax invoice preview' : 'Packing slip preview'} wide footer={<button className={btn.ghost} onClick={() => setModal(null)}>Close</button>}>
        <div className="rounded-xl border border-ink-200 p-5 text-sm">
          <div className="flex justify-between"><div><div className="font-display text-lg font-bold text-brand">Tanglo</div><div className="text-xs text-ink-500">{modal === 'invoice' ? `Tax registration: to be supplied (${c.name.en})` : c.warehouse}</div></div><div className="num text-end"><div className="font-bold">{modal === 'invoice' ? o.no.replace('TNG', 'INV') : o.no}</div><div className="text-xs text-ink-500">{dayLabel(o.daysAgo)} 2026</div></div></div>
          <div className="mt-4 text-xs text-ink-500">{modal === 'invoice' ? 'Bill to' : 'Ship to'}: <span className="text-ink">{cust?.name} · {cust?.phone}</span></div>
          <table className="mt-3 w-full"><tbody>{o.items.map((it) => { const p = productById(it.id)!; return <tr key={it.id} className="border-t border-ink-100"><td className="py-2">{p.name.en}<div className="num text-xs text-ink-500">{p.sku}</div></td><td className="num py-2 text-center">×{it.qty}</td>{modal === 'invoice' && <td className="num py-2 text-end">{aed(p.price * it.qty)}</td>}</tr>; })}</tbody></table>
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
  const [manual, setManual] = useState(false);
  const [exp, setExp] = useState(false);
  const [mo, setMo] = useState({ customerId: st.customers[0].id, productId: PRODUCTS[0].id, qty: 1, pay: 'card' as 'card' | 'cod' });
  const [err, setErr] = useState('');
  const selected = st.orders.find((o) => o.no === no);

  const filters: Record<Tab, (o: AdminOrder) => boolean> = {
    all: () => true, fulfil: (o) => !o.cancelled && o.payState !== 'Failed' && o.step >= 1 && o.step <= 3,
    exceptions: (o) => o.payState === 'Failed' || o.refunded > 0 || !!o.failedDelivery, transit: (o) => !o.cancelled && (o.step === 4 || o.step === 5),
    done: (o) => !o.cancelled && o.step >= 6, cancelled: (o) => !!o.cancelled,
  };
  const list = useMemo(() => orders.filter((o) => o.daysAgo < days).filter(filters[tab]).filter((o) => !q || `${o.no} ${o.customer} ${o.items.map((i) => productById(i.id)?.name.en).join(' ')}`.toLowerCase().includes(q.toLowerCase())), [orders, tab, q, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const csv = ['order,date,country,customer,total_aed,payment,status', ...list.map((o) => [o.no, dayLabel(o.daysAgo), o.country, o.customer, o.total.toFixed(2), o.payState, o.cancelled ? 'Cancelled' : STEPS[o.step]].join(','))].join('\n');

  return (
    <>
      <PageHeader title="Orders" sub="Search by number, customer or product. Every stage change is logged." actions={<>
        {st.can('orders', 'export') && <button className={btn.ghost} onClick={() => setExp(true)}><Download size={16} />Export</button>}
        {st.can('orders', 'create') && <button className={btn.primary} onClick={() => { setErr(''); setManual(true); }}><Plus size={16} />Manual order</button>}
      </>} />
      <div className={cx('grid items-start gap-4', selected && 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]')}>
        <Panel pad={false} className={cx(selected && 'hidden xl:block')}>
          <div className="grid gap-3 border-b border-ink-100 p-4">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., customer or product" className={cx(inputCls, 'ps-9')} aria-label="Search orders" /></div>
              <select className={cx(inputCls, '!w-auto')} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Date range"><option value={1}>Today</option><option value={3}>Last 3 days</option><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option></select>
            </div>
            <Tabs value={tab} onChange={setTab} items={(Object.keys(filters) as Tab[]).map((k) => ({ id: k, label: { all: 'All', fulfil: 'To fulfil', exceptions: 'Exceptions', transit: 'In transit', done: 'Delivered', cancelled: 'Cancelled' }[k], count: orders.filter((o) => o.daysAgo < days).filter(filters[k]).length }))} />
          </div>
          <DataTable<AdminOrder> rows={list} rowKey={(o) => o.no} selected={no} onRow={(o) => nav(`/admin/orders/${o.no}`)} empty="No orders match."
            columns={[
              { key: 'no', label: 'Order', mobile: 'title', render: (o) => <span className="flex items-center gap-2"><span className="num font-bold text-brand">{o.no}</span>{o.fromStorefront && <Pill tone="info">New</Pill>}</span> },
              { key: 'd', label: 'Date', render: (o) => dayLabel(o.daysAgo) },
              { key: 'c', label: 'Customer', render: (o) => o.customer, className: selected ? 'xl:hidden' : '' },
              { key: 't', label: 'Total', render: (o) => <span className="num font-semibold">{aed(o.total)}</span> },
              { key: 'p', label: 'Payment', render: (o) => <Pill>{o.payState}</Pill> },
              { key: 's', label: 'Status', render: (o) => <Pill>{o.cancelled ? 'Cancelled' : STEPS[o.step]}</Pill> },
            ]} />
        </Panel>
        {selected ? <Detail o={selected} /> : no ? <Panel><p className="text-sm">Order not found. <Link className="font-bold text-brand" to="/admin/orders">Back to orders</Link></p></Panel> : null}
      </div>

      <ExportModal open={exp} onClose={() => setExp(false)} csv={csv} name="orders" />
      <Modal open={manual} onClose={() => setManual(false)} title="Manual order (phone / WhatsApp)" footer={<>
        <button className={btn.ghost} onClick={() => setManual(false)}>Cancel</button>
        <button className={btn.primary} onClick={() => { const e = st.createManualOrder(mo); if (e) setErr(e); else setManual(false); }}>Create order</button>
      </>}>
        <div className="grid gap-3">
          <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">For orders agreed by sales over chat or phone. Stock is reserved straight away and a payment link is sent for card orders.</p>
          <Field label="Customer"><select className={inputCls} value={mo.customerId} onChange={(e) => setMo({ ...mo, customerId: e.target.value })}>{st.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {COUNTRIES[c.country].flag} {c.country}</option>)}</select></Field>
          <Field label="Product"><select className={inputCls} value={mo.productId} onChange={(e) => setMo({ ...mo, productId: e.target.value })}>{PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name.en}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity"><input className={inputCls} type="number" min={1} value={mo.qty} onChange={(e) => setMo({ ...mo, qty: Number(e.target.value) })} /></Field>
            <Field label="Payment"><select className={inputCls} value={mo.pay} onChange={(e) => setMo({ ...mo, pay: e.target.value as 'card' | 'cod' })}><option value="card">Payment link (card)</option><option value="cod">Cash on delivery</option></select></Field>
          </div>
          {err && <p className="text-sm text-deal" role="alert">{err}</p>}
        </div>
      </Modal>
    </>
  );
}
