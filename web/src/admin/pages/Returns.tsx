import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, PackageCheck, Plus, RotateCcw, Repeat, X } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { COUNTRIES, productById } from '../../data/catalog';
import { type ReturnCase, type ReturnStatus } from '../data';
import { DataTable, Field, Kpi, Modal, PageHeader, Panel, Pill, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { aed } from './Dashboard';
import { cx } from '../../lib/format';

type Tab = 'open' | 'Requested' | 'Approved' | 'Item received' | 'closed';
const FLOW: ReturnStatus[] = ['Requested', 'Approved', 'Item received'];

export function NewReturnModal({ open, onClose, orderNo }: { open: boolean; onClose: () => void; orderNo?: string }) {
  const st = useAdmin();
  const delivered = st.orders.filter((o) => o.step >= 6 && !o.cancelled);
  const [no, setNo] = useState(orderNo ?? delivered[0]?.no ?? '');
  const [type, setType] = useState<ReturnCase['type']>('Return');
  const [reason, setReason] = useState('Arrived damaged');
  const o = st.orders.find((x) => x.no === (orderNo ?? no));
  const [item, setItem] = useState('');
  const itemId = item || o?.items[0]?.id || '';
  const submit = () => {
    if (!o) return;
    const p = productById(itemId)!;
    const id = st.createReturn({ orderNo: o.no, customer: o.customer, country: o.country, type, reason, itemId, qty: 1, amount: Math.round(p.price * (1 + COUNTRIES[o.country].tax) * 100) / 100, source: 'Staff' });
    st.notify(`${id} opened for ${o.no}`);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Open return / exchange case" footer={<><button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} disabled={!o} onClick={submit}>Open case</button></>}>
      <div className="grid gap-3">
        {!orderNo && <Field label="Delivered order"><select className={inputCls} value={no} onChange={(e) => { setNo(e.target.value); setItem(''); }}>{delivered.slice(0, 30).map((x) => <option key={x.no} value={x.no}>{x.no} · {x.customer}</option>)}</select></Field>}
        {o && <Field label="Item"><select className={inputCls} value={itemId} onChange={(e) => setItem(e.target.value)}>{o.items.map((it) => <option key={it.id} value={it.id}>{productById(it.id)?.name.en}</option>)}</select></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type"><select className={inputCls} value={type} onChange={(e) => setType(e.target.value as ReturnCase['type'])}><option>Return</option><option>Exchange</option><option>Replacement</option></select></Field>
          <Field label="Reason"><select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}>{['Arrived damaged', 'Wrong item sent', 'Not as described', 'Changed my mind', 'Stopped working'].map((r) => <option key={r}>{r}</option>)}</select></Field>
        </div>
        <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">Eligible within 14 days of delivery. Refunds go back to the original payment method; COD refunds are paid by bank transfer.</p>
      </div>
    </Modal>
  );
}

function Detail({ r, onBack }: { r: ReturnCase; onBack: () => void }) {
  const st = useAdmin();
  const p = productById(r.itemId)!;
  const order = st.orders.find((o) => o.no === r.orderNo);
  const [modal, setModal] = useState<'receive' | 'reject' | null>(null);
  const [cond, setCond] = useState<ReturnCase['condition']>('Resellable');
  const [note, setNote] = useState('');
  const canEdit = st.can('returns', 'edit');
  const act = (s: ReturnStatus, c?: ReturnCase['condition'], n?: string) => { const e = st.setReturn(r.id, s, n, c); if (e) st.notify(e); setModal(null); };
  const closed = ['Refunded', 'Exchanged', 'Rejected'].includes(r.status);
  const stepIdx = closed ? 3 : FLOW.indexOf(r.status);
  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button onClick={onBack} className="mb-2 flex items-center gap-1 text-sm font-semibold text-brand xl:hidden"><ArrowLeft size={16} />All cases</button>
          <h2 className="num font-display text-xl font-bold">{r.id}</h2>
          <p className="text-sm text-ink-500">{r.type} · {COUNTRIES[r.country].flag} {COUNTRIES[r.country].name.en} · via {r.source}</p>
        </div>
        <Pill>{r.status}</Pill>
      </div>
      <Panel>
        <ol className="grid grid-cols-4 gap-2 text-center text-[11px]">
          {['Requested', 'Approved', 'Received', r.type === 'Return' ? 'Refunded' : r.status === 'Rejected' ? 'Rejected' : 'Resolved'].map((s, i) => (
            <li key={s} className="grid justify-items-center gap-1">
              <span className={cx('num grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold', r.status === 'Rejected' && i === 3 ? 'bg-deal text-white' : i <= stepIdx ? 'bg-brand text-white' : 'bg-ink-100 text-ink-500')}>{i < stepIdx || (closed && i === 3) ? <Check size={14} /> : i + 1}</span>
              <span className={i === stepIdx ? 'font-bold' : 'text-ink-500'}>{s}</span>
            </li>
          ))}
        </ol>
      </Panel>
      {canEdit && !closed && (
        <div className="flex flex-wrap gap-2">
          {r.status === 'Requested' && <><button className={btn.primary} onClick={() => act('Approved')}><Check size={16} />Approve &amp; book pickup</button><button className={btn.danger} onClick={() => { setNote(''); setModal('reject'); }}><X size={16} />Reject</button></>}
          {r.status === 'Approved' && <button className={btn.primary} onClick={() => setModal('receive')}><PackageCheck size={16} />Mark item received</button>}
          {r.status === 'Item received' && (r.type === 'Return'
            ? <button className={btn.primary} onClick={() => act('Refunded')}><RotateCcw size={16} />Refund {aed(r.amount)}</button>
            : <><button className={btn.primary} onClick={() => act('Exchanged')}><Repeat size={16} />Send replacement</button><button className={btn.ghost} onClick={() => act('Refunded')}><RotateCcw size={16} />Refund instead</button></>)}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Item">
          <div className="flex items-center gap-3"><Thumb src={p.image} size={52} /><div className="min-w-0 text-sm"><div className="font-semibold">{p.name.en}</div><div className="num text-ink-500">{p.sku} · qty {r.qty}</div></div></div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-ink-500">Reason</dt><dd className="text-end font-semibold">{r.reason}</dd>
            <dt className="text-ink-500">Refund value</dt><dd className="num text-end font-semibold">{aed(r.amount)}</dd>
            <dt className="text-ink-500">Condition</dt><dd className="text-end font-semibold">{r.condition ?? 'Not inspected'}</dd>
            <dt className="text-ink-500">Order</dt><dd className="text-end"><Link to={`/admin/orders/${r.orderNo}`} className="num whitespace-nowrap font-semibold text-brand">{r.orderNo}</Link></dd>
            <dt className="text-ink-500">Payment</dt><dd className="text-end font-semibold">{order ? (order.pay === 'card' ? 'Card (Stripe)' : order.pay === 'cod' ? 'Cash on delivery' : `${order.source} (refund in seller portal)`) : '—'}</dd>
          </dl>
        </Panel>
        <Panel title="History">
          <ol className="relative grid gap-3 border-s-2 border-ink-100 ps-4 text-sm">
            {r.history.map((h, i) => <li key={i} className="relative"><span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-4 ring-white" />{h}</li>)}
          </ol>
          <p className="mt-4 text-xs text-ink-500">Customer: {r.customer}. Every step is logged in the audit trail.</p>
        </Panel>
      </div>
      <Modal open={modal === 'receive'} onClose={() => setModal(null)} title="Inspect returned item" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={btn.primary} onClick={() => act('Item received', cond)}>Confirm receipt</button></>}>
        <div className="grid gap-2">
          {(['Resellable', 'Damaged'] as const).map((c) => (
            <label key={c} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3', cond === c ? 'border-brand bg-brand-50' : 'border-ink-200')}>
              <input type="radio" className="mt-1 accent-brand" checked={cond === c} onChange={() => setCond(c)} />
              <span className="text-sm"><span className="block font-bold">{c}</span><span className="text-ink-500">{c === 'Resellable' ? `Goes back to available stock at ${COUNTRIES[r.country].warehouse}.` : 'Moved to quarantine. Not sellable; can be written off from Inventory.'}</span></span>
            </label>
          ))}
        </div>
      </Modal>
      <Modal open={modal === 'reject'} onClose={() => setModal(null)} title="Reject this request?" footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Back</button><button className={btn.danger} disabled={!note.trim()} onClick={() => act('Rejected', undefined, note.trim())}>Reject and notify customer</button></>}>
        <Field label="Reason shown to the customer"><textarea className={cx(inputCls, '!min-h-[90px] py-2')} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Outside the 14-day return window" autoFocus /></Field>
      </Modal>
    </div>
  );
}

export default function Returns() {
  const st = useAdmin();
  const [params, setParams] = useSearchParams();
  const sel = params.get('id');
  const [tab, setTab] = useState<Tab>('open');
  const [add, setAdd] = useState(false);
  const scoped = st.returns.filter((r) => inScope(r.country, st.countryFilter));
  const filters: Record<Tab, (r: ReturnCase) => boolean> = {
    open: (r) => !['Refunded', 'Exchanged', 'Rejected'].includes(r.status), Requested: (r) => r.status === 'Requested', Approved: (r) => r.status === 'Approved', 'Item received': (r) => r.status === 'Item received', closed: (r) => ['Refunded', 'Exchanged', 'Rejected'].includes(r.status),
  };
  const list = scoped.filter(filters[tab]);
  const r = st.returns.find((x) => x.id === sel);
  const open = (id: string | null) => setParams(id ? { id } : {}, { replace: true });
  const refunded = scoped.filter((x) => x.status === 'Refunded').reduce((s, x) => s + x.amount, 0);
  return (
    <>
      <PageHeader title="Returns & exchanges" sub="Return, exchange and replacement cases. Stock and money are adjusted automatically at each step." actions={st.can('returns', 'create') && <button className={btn.primary} onClick={() => setAdd(true)}><Plus size={16} />New case</button>} />
      <div className={cx('mb-4 grid-cols-2 gap-3 xl:grid-cols-4', r ? 'hidden xl:grid' : 'grid')}>
        <Kpi label="Awaiting approval" value={String(scoped.filter((x) => x.status === 'Requested').length)} hint="reply within 24 h" tone="warn" icon={<RotateCcw size={17} />} />
        <Kpi label="In transit back" value={String(scoped.filter((x) => x.status === 'Approved').length)} hint="pickup booked" icon={<PackageCheck size={17} />} />
        <Kpi label="Refunded" value={aed(refunded)} hint="from return cases" tone="good" icon={<Check size={17} />} />
        <Kpi label="Return rate" value={`${Math.round((scoped.length / Math.max(1, st.orders.filter((o) => inScope(o.country, st.countryFilter) && o.step >= 6).length)) * 100)}%`} hint="of delivered orders" icon={<Repeat size={17} />} />
      </div>
      <div className={cx('grid items-start gap-4', r && 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]')}>
        <Panel pad={false} className={cx(r && 'hidden xl:block')}>
          <div className="border-b border-ink-100 p-4"><Tabs value={tab} onChange={setTab} items={(Object.keys(filters) as Tab[]).map((k) => ({ id: k, label: { open: 'Open', Requested: 'Requested', Approved: 'Approved', 'Item received': 'Received', closed: 'Closed' }[k], count: scoped.filter(filters[k]).length }))} /></div>
          <DataTable<ReturnCase> rows={list} rowKey={(x) => x.id} selected={sel ?? undefined} onRow={(x) => open(x.id)} empty="No cases here."
            columns={[
              { key: 'id', label: 'Case', mobile: 'title', render: (x) => <span className="flex items-center gap-2"><span className="num font-bold text-brand">{x.id}</span>{x.fromStorefront && <Pill tone="info">New</Pill>}</span> },
              { key: 'o', label: 'Order', render: (x) => <span className="num">{x.orderNo}</span> },
              { key: 'c', label: 'Customer', render: (x) => x.customer, className: r ? 'xl:hidden' : '' },
              { key: 't', label: 'Type', render: (x) => x.type, className: r ? 'xl:hidden' : '' },
              { key: 'a', label: 'Value', render: (x) => <span className="num font-semibold">{aed(x.amount)}</span> },
              { key: 's', label: 'Status', render: (x) => <Pill>{x.status}</Pill> },
            ]} />
        </Panel>
        {r ? <Detail key={r.id} r={r} onBack={() => open(null)} /> : sel ? <Panel><p className="text-sm">Case not found.</p></Panel> : null}
      </div>
      {add && <NewReturnModal open onClose={() => setAdd(false)} />}
    </>
  );
}
