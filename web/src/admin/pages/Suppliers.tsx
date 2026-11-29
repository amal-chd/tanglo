import { useState } from 'react';
import { Plus, Send, PackageCheck, Trash2, Mail, Phone, Truck, ClipboardList, Wallet, Clock } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { COUNTRIES, PRODUCTS, productById } from '../../data/catalog';
import { WAREHOUSES, dayLabel, type PurchaseOrder, type Supplier } from '../data';
import { DataTable, Field, Kpi, Modal, PageHeader, Panel, Pill, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { aed } from './Dashboard';
import { cx } from '../../lib/format';
import type { CountryCode } from '../../lib/types';

const CC: CountryCode[] = ['AE', 'SA', 'IN'];
const poValue = (po: PurchaseOrder) => po.lines.reduce((s, l) => s + l.qty * l.cost, 0);
const poUnits = (po: PurchaseOrder) => po.lines.reduce((s, l) => s + l.qty, 0);

function PoEditor({ po, onClose }: { po: PurchaseOrder; onClose: () => void }) {
  const st = useAdmin();
  const [d, setD] = useState<PurchaseOrder>(() => structuredClone(po));
  const [err, setErr] = useState('');
  const sup = st.suppliers.find((s) => s.id === d.supplierId);
  const setLine = (i: number, patch: Partial<PurchaseOrder['lines'][number]>) => setD({ ...d, lines: d.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const save = (status: PurchaseOrder['status']) => { const e = st.savePo({ ...d, status }); if (e) setErr(e); else onClose(); };
  return (
    <Modal open onClose={onClose} wide title={st.pos.some((x) => x.id === po.id) ? `Edit ${po.id}` : 'New purchase order'} footer={<><button className={btn.ghost} onClick={() => save('Draft')}>Save draft</button><button className={btn.primary} onClick={() => save('Ordered')}><Send size={16} />Send to supplier</button></>}>
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Supplier"><select className={inputCls} value={d.supplierId} onChange={(e) => setD({ ...d, supplierId: e.target.value })}>{st.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Deliver to"><select className={inputCls} value={d.warehouse} onChange={(e) => setD({ ...d, warehouse: e.target.value as CountryCode })}>{CC.map((c) => <option key={c} value={c}>{WAREHOUSES[c].name}</option>)}</select></Field>
          <Field label="Expected" hint={sup ? `Lead time ${sup.leadDays} days · ${sup.terms}` : undefined}><input className={inputCls} value={d.eta} onChange={(e) => setD({ ...d, eta: e.target.value })} /></Field>
        </div>
        <div className="grid gap-2">
          <div className="hidden grid-cols-[1fr_90px_110px_100px_36px] gap-2 px-1 text-[11.5px] font-bold uppercase tracking-wide text-ink-500 sm:grid"><span>Product</span><span>Qty</span><span>Unit cost (AED)</span><span className="text-end">Line total</span><span /></div>
          {d.lines.map((l, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-ink-200 p-2 sm:grid-cols-[1fr_90px_110px_100px_36px] sm:items-center sm:border-0 sm:p-0">
              <select className={cx(inputCls, 'col-span-2 sm:col-span-1')} value={l.id} onChange={(e) => setLine(i, { id: e.target.value, cost: productById(e.target.value)?.cost ?? 0 })} aria-label="Product">{PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name.en}</option>)}</select>
              <input className={inputCls} type="number" min={1} value={l.qty || ''} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} aria-label="Quantity" placeholder="Qty" />
              <input className={inputCls} type="number" min={0} step="0.01" value={l.cost} onChange={(e) => setLine(i, { cost: Number(e.target.value) })} aria-label="Unit cost" />
              <span className="num self-center text-sm font-semibold sm:text-end">{aed(l.qty * l.cost)}</span>
              <button className="grid h-9 w-9 place-items-center justify-self-end rounded-lg text-ink-500 hover:bg-red-50 hover:text-deal" onClick={() => setD({ ...d, lines: d.lines.filter((_, j) => j !== i) })} aria-label="Remove line"><Trash2 size={16} /></button>
            </div>
          ))}
          <button className={cx(btn.sm, 'w-fit')} onClick={() => setD({ ...d, lines: [...d.lines, { id: sup?.products[0] ?? PRODUCTS[0].id, qty: 10, cost: productById(sup?.products[0] ?? PRODUCTS[0].id)?.cost ?? 0 }] })}><Plus size={14} />Add line</button>
        </div>
        <div className="flex justify-between rounded-xl bg-ink-50 p-3 text-sm"><span>{poUnits(d)} units</span><strong className="num">{aed(poValue(d))}</strong></div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

function ReceiveModal({ po, onClose }: { po: PurchaseOrder; onClose: () => void }) {
  const st = useAdmin();
  const [q, setQ] = useState<Record<string, number>>(() => Object.fromEntries(po.lines.map((l) => [l.id, l.qty])));
  const [err, setErr] = useState('');
  return (
    <Modal open onClose={onClose} title={`Receive goods · ${po.id}`} footer={<><button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} onClick={() => { const e = st.receivePo(po.id, q); if (e) setErr(e); else onClose(); }}><PackageCheck size={16} />Post goods receipt</button></>}>
      <div className="grid gap-3">
        <p className="text-sm text-ink-500">Count what arrived at {WAREHOUSES[po.warehouse].name}. Quantities go straight into available stock; short deliveries leave the PO partially received.</p>
        {po.lines.map((l) => { const p = productById(l.id)!; return (
          <div key={l.id} className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
            <Thumb src={p.image} size={40} />
            <span className="min-w-0 flex-1 text-sm"><span className="block truncate font-semibold">{p.name.en}</span><span className="num text-xs text-ink-500">Ordered {l.qty}</span></span>
            <input className={cx(inputCls, '!w-24')} type="number" min={0} value={q[l.id] ?? 0} onChange={(e) => setQ({ ...q, [l.id]: Number(e.target.value) })} aria-label={`Received ${p.name.en}`} />
          </div>
        ); })}
        {err && <p className="text-sm text-deal" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

function SupplierModal({ s, onClose }: { s: Supplier; onClose: () => void }) {
  const st = useAdmin();
  const [d, setD] = useState(s);
  const [err, setErr] = useState('');
  return (
    <Modal open onClose={onClose} title={st.suppliers.some((x) => x.id === s.id) ? `Edit ${s.name}` : 'Add supplier'} footer={<><button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} onClick={() => { const e = st.saveSupplier(d); if (e) setErr(e); else onClose(); }}>Save supplier</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Company name" className="sm:col-span-2"><input className={inputCls} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} autoFocus /></Field>
        <Field label="Contact person"><input className={inputCls} value={d.contact} onChange={(e) => setD({ ...d, contact: e.target.value })} /></Field>
        <Field label="Country"><select className={inputCls} value={d.country} onChange={(e) => setD({ ...d, country: e.target.value as CountryCode })}>{CC.map((c) => <option key={c} value={c}>{COUNTRIES[c].name.en}</option>)}</select></Field>
        <Field label="Email"><input className={inputCls} type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></Field>
        <Field label="Phone"><input className={inputCls} value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value })} /></Field>
        <Field label="Payment terms"><select className={inputCls} value={d.terms} onChange={(e) => setD({ ...d, terms: e.target.value })}>{['Net 15', 'Net 30', 'Net 45', '50% advance', 'Cash on delivery'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Lead time (days)"><input className={inputCls} type="number" min={1} value={d.leadDays} onChange={(e) => setD({ ...d, leadDays: Number(e.target.value) })} /></Field>
        {err && <p className="text-sm text-deal sm:col-span-2" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

export default function Suppliers() {
  const st = useAdmin();
  const [tab, setTab] = useState<'pos' | 'suppliers'>('pos');
  const [edit, setEdit] = useState<PurchaseOrder | null>(null);
  const [receive, setReceive] = useState<PurchaseOrder | null>(null);
  const [sup, setSup] = useState<Supplier | null>(null);
  const pos = st.pos.filter((p) => inScope(p.warehouse, st.countryFilter));
  const canCreate = st.can('suppliers', 'create');
  const canEdit = st.can('suppliers', 'edit');
  const nextId = 'PO-' + (1025 + st.pos.length - 4);
  const newPo = (supplierId = st.suppliers[0].id): PurchaseOrder => { const s = st.suppliers.find((x) => x.id === supplierId)!; return { id: nextId, supplierId, warehouse: st.countryFilter === 'ALL' ? 'AE' : st.countryFilter, lines: s.products.map((id) => ({ id, qty: 10, cost: productById(id)?.cost ?? 0 })), status: 'Draft', created: '29 Nov', eta: dayLabel(-s.leadDays) }; };
  const open = pos.filter((p) => p.status === 'Ordered' || p.status === 'Partially received');
  const received = pos.filter((p) => p.status === 'Received' || p.status === 'Partially received');
  return (
    <>
      <PageHeader title="Suppliers & purchasing" sub="Supplier register, purchase orders and goods receipts. Received goods update stock and purchase costs automatically." actions={<>
        {canCreate && tab === 'suppliers' && <button className={btn.primary} onClick={() => setSup({ id: 'SUP-0' + (st.suppliers.length + 1), name: '', contact: '', email: '', phone: '', country: 'AE', terms: 'Net 30', leadDays: 7, products: [] })}><Plus size={16} />Add supplier</button>}
        {canCreate && tab === 'pos' && <button className={btn.primary} onClick={() => setEdit(newPo())}><Plus size={16} />New purchase order</button>}
      </>} />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Open POs" value={String(open.length)} hint={`${open.reduce((s, p) => s + poUnits(p), 0)} units on the way`} icon={<ClipboardList size={17} />} />
        <Kpi label="Committed spend" value={aed(open.reduce((s, p) => s + poValue(p), 0))} hint="ordered, not received" tone="warn" icon={<Wallet size={17} />} />
        <Kpi label="Purchase costs (Nov)" value={aed(received.reduce((s, p) => s + poValue(p), 0))} hint="goods received" tone="good" icon={<PackageCheck size={17} />} />
        <Kpi label="Active suppliers" value={String(st.suppliers.length)} hint={`avg lead ${Math.round(st.suppliers.reduce((s, x) => s + x.leadDays, 0) / Math.max(1, st.suppliers.length))} days`} icon={<Truck size={17} />} />
      </div>
      <Panel pad={false}>
        <div className="border-b border-ink-100 p-4"><Tabs value={tab} onChange={setTab} items={[{ id: 'pos', label: 'Purchase orders', count: pos.length }, { id: 'suppliers', label: 'Suppliers', count: st.suppliers.length }]} /></div>
        {tab === 'pos' ? (
          <DataTable<PurchaseOrder> rows={pos} rowKey={(p) => p.id} onRow={canEdit ? (p) => (p.status === 'Draft' ? setEdit(p) : undefined) : undefined} empty="No purchase orders for this country."
            columns={[
              { key: 'id', label: 'PO', mobile: 'title', render: (p) => <span className="num font-bold text-brand">{p.id}</span> },
              { key: 's', label: 'Supplier', render: (p) => st.suppliers.find((x) => x.id === p.supplierId)?.name },
              { key: 'w', label: 'Warehouse', render: (p) => `${COUNTRIES[p.warehouse].flag} ${WAREHOUSES[p.warehouse].id}` },
              { key: 'u', label: 'Units', render: (p) => <span className="num">{p.receivedQty !== undefined && p.status !== 'Received' ? `${p.receivedQty}/` : ''}{poUnits(p)}</span> },
              { key: 'v', label: 'Value', render: (p) => <span className="num font-semibold">{aed(poValue(p))}</span> },
              { key: 'e', label: 'Expected', render: (p) => p.status === 'Received' ? `Received ${p.received}` : p.eta },
              { key: 'st', label: 'Status', render: (p) => <Pill tone={p.status === 'Ordered' ? 'info' : undefined}>{p.status}</Pill> },
              { key: 'a', label: '', mobile: 'row', render: (p) => canEdit && <span className="flex flex-wrap justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                {p.status === 'Draft' && <><button className={btn.sm} onClick={() => st.setPoStatus(p.id, 'Ordered')}><Send size={14} />Send</button><button className={btn.sm} onClick={() => st.setPoStatus(p.id, 'Cancelled')}>Cancel</button></>}
                {(p.status === 'Ordered' || p.status === 'Partially received') && <button className={btn.sm} onClick={() => setReceive(p)}><PackageCheck size={14} />Receive</button>}
              </span> },
            ]} />
        ) : (
          <DataTable<Supplier> rows={st.suppliers} rowKey={(s) => s.id} onRow={canEdit ? setSup : undefined}
            columns={[
              { key: 'n', label: 'Supplier', mobile: 'title', render: (s) => <span className="min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-xs text-ink-500">{s.contact}</span></span> },
              { key: 'c', label: 'Contact', render: (s) => <span className="grid justify-items-end gap-0.5 text-xs md:justify-items-start"><span className="flex items-center gap-1.5"><Mail size={12} className="text-brand" />{s.email}</span><span className="num flex items-center gap-1.5"><Phone size={12} className="text-brand" />{s.phone}</span></span> },
              { key: 'cty', label: 'Country', render: (s) => `${COUNTRIES[s.country].flag} ${s.country}` },
              { key: 't', label: 'Terms', render: (s) => s.terms },
              { key: 'l', label: 'Lead time', render: (s) => <span className="flex items-center gap-1"><Clock size={13} className="text-ink-500" />{s.leadDays} d</span> },
              { key: 'p', label: 'Products', render: (s) => <span className="flex -space-x-2 rtl:space-x-reverse">{s.products.slice(0, 3).map((id) => { const p = productById(id); return p ? <img key={id} src={p.image} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" /> : null; })}</span> },
              { key: 'o', label: 'Open POs', render: (s) => <span className="num">{st.pos.filter((p) => p.supplierId === s.id && (p.status === 'Ordered' || p.status === 'Draft')).length}</span> },
              { key: 'a', label: '', mobile: 'row', render: (s) => canCreate && <span onClick={(e) => e.stopPropagation()}><button className={btn.sm} onClick={() => { setEdit(newPo(s.id)); }}><Plus size={14} />Order</button></span> },
            ]} />
        )}
      </Panel>
      <p className="mt-3 text-xs text-ink-500">Basic purchasing is a phase 2 module. Supplier portals, landed-cost calculations and multi-step approvals need separate scoping.</p>
      {edit && <PoEditor po={edit} onClose={() => setEdit(null)} />}
      {receive && <ReceiveModal po={receive} onClose={() => setReceive(null)} />}
      {sup && <SupplierModal s={sup} onClose={() => setSup(null)} />}
    </>
  );
}
