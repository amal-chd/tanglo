import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Plus, Search, Send, StickyNote, UserCheck } from 'lucide-react';
import { useAdmin, inScope } from '../store';
import { COUNTRIES } from '../../data/catalog';
import { ROLES, STEPS, dayLabel, type Customer, type Ticket } from '../data';
import { Avatar, DataTable, Field, Modal, PageHeader, Panel, Pill, Tabs, btn, inputCls } from '../components/kit';
import { aed } from './Dashboard';
import { cx } from '../../lib/format';

type Seg = 'all' | 'new' | 'returning' | 'vip' | 'inactive' | 'abandoned';

export function Customers() {
  const st = useAdmin();
  const [seg, setSeg] = useState<Seg>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Customer | null>(null);
  const stats = useMemo(() => {
    const m = new Map<string, { orders: number; spend: number; last: number }>();
    st.orders.filter((o) => !o.cancelled && o.payState !== 'Failed').forEach((o) => {
      const s = m.get(o.customerId) ?? { orders: 0, spend: 0, last: 999 };
      m.set(o.customerId, { orders: s.orders + 1, spend: s.spend + o.total - o.refunded, last: Math.min(s.last, o.daysAgo) });
    });
    return m;
  }, [st.orders]);
  const segOf = (c: Customer): Seg[] => {
    const s = stats.get(c.id);
    const out: Seg[] = ['all'];
    if (c.tags.includes('Abandoned checkout')) out.push('abandoned');
    if (c.joinedDaysAgo <= 14) out.push('new');
    if ((s?.orders ?? 0) >= 2) out.push('returning');
    if ((s?.spend ?? 0) >= 1000 || c.tags.includes('VIP')) out.push('vip');
    if (!s || s.last > 10) out.push('inactive');
    return out;
  };
  const scoped = st.customers.filter((c) => inScope(c.country, st.countryFilter));
  const rows = scoped.filter((c) => segOf(c).includes(seg) && (!q || `${c.name} ${c.email} ${c.id}`.toLowerCase().includes(q.toLowerCase())));
  const labels: Record<Seg, string> = { all: 'All', new: 'New', returning: 'Returning', vip: 'High value', inactive: 'Inactive', abandoned: 'Abandoned checkout' };
  return (
    <>
      <PageHeader title="Customers" sub="Orders, spend, support history and marketing consent in one record. High value = 1,000 AED+ lifetime spend." />
      <Panel pad={false}>
        <div className="grid gap-3 border-b border-ink-100 p-4">
          <div className="relative"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or customer ID" className={cx(inputCls, 'ps-9')} aria-label="Search customers" /></div>
          <Tabs value={seg} onChange={setSeg} items={(Object.keys(labels) as Seg[]).map((k) => ({ id: k, label: labels[k], count: scoped.filter((c) => segOf(c).includes(k)).length }))} />
        </div>
        <DataTable<Customer> rows={rows} rowKey={(c) => c.id} onRow={setOpen}
          columns={[
            { key: 'n', label: 'Customer', mobile: 'title', render: (c) => <span className="flex items-center gap-3"><Avatar name={c.name} /><span className="min-w-0"><span className="block font-semibold">{c.name}</span><span className="block truncate text-xs text-ink-500">{c.email}</span></span></span> },
            { key: 'cty', label: 'Country', render: (c) => `${COUNTRIES[c.country].flag} ${c.country}` },
            { key: 'o', label: 'Orders', render: (c) => <span className="num">{stats.get(c.id)?.orders ?? 0}</span> },
            { key: 's', label: 'Lifetime spend', render: (c) => <span className="num font-semibold">{aed(stats.get(c.id)?.spend ?? 0)}</span> },
            { key: 'l', label: 'Last order', render: (c) => { const s = stats.get(c.id); return s ? dayLabel(s.last) : '—'; } },
            { key: 'seg', label: 'Segments', render: (c) => <span className="inline-flex flex-wrap justify-end gap-1">{segOf(c).filter((x) => x !== 'all').map((x) => <Pill key={x} tone={x === 'vip' ? 'good' : x === 'abandoned' || x === 'inactive' ? 'mute' : 'info'}>{labels[x]}</Pill>)}</span> },
            { key: 'm', label: 'Marketing', render: (c) => <Pill tone={c.consent ? 'good' : 'mute'}>{c.consent ? 'Opted in' : 'Not opted in'}</Pill> },
          ]} />
      </Panel>
      <p className="mt-3 text-xs text-ink-500">Marketing messages only go to opted-in customers. Abandoned-checkout recovery and automated journeys are phase 2.</p>
      {open && (
        <Modal open onClose={() => setOpen(null)} wide title="Customer profile" footer={<button className={btn.ghost} onClick={() => setOpen(null)}>Close</button>}>
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-4"><Avatar name={open.name} size={56} /><div className="min-w-0"><div className="text-lg font-bold">{open.name}</div><div className="num text-sm text-ink-500">{open.id} · {COUNTRIES[open.country].flag} {COUNTRIES[open.country].name.en} · customer for {open.joinedDaysAgo} days</div></div></div>
            <div className="grid gap-2 text-sm sm:grid-cols-2"><span className="flex items-center gap-2"><Mail size={15} className="text-brand" />{open.email}</span><span className="num flex items-center gap-2"><Phone size={15} className="text-brand" />{open.phone}</span></div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['Orders', String(stats.get(open.id)?.orders ?? 0)], ['Spend', aed(stats.get(open.id)?.spend ?? 0)], ['Tickets', String(st.tickets.filter((t) => t.customerId === open.id).length)]].map(([k, v]) => <div key={k} className="rounded-xl bg-ink-50 p-3"><div className="num font-display text-lg font-bold">{v}</div><div className="text-xs text-ink-500">{k}</div></div>)}
            </div>
            <div><h3 className="mb-2 text-sm font-bold">Orders</h3>
              <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">{st.orders.filter((o) => o.customerId === open.id).slice(0, 6).map((o) => <li key={o.no}><Link to={`/admin/orders/${o.no}`} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-ink-50"><span className="num font-semibold text-brand">{o.no}</span><span className="text-ink-500">{dayLabel(o.daysAgo)}</span><span className="num">{aed(o.total)}</span><Pill>{o.cancelled ? 'Cancelled' : STEPS[o.step]}</Pill></Link></li>)}</ul>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

const CANNED = ['Thanks for reaching out. We are looking into this now.', 'Your refund has been processed and should appear in 5–7 working days.', 'Could you share a photo of the item so we can arrange a replacement?'];

export function Support() {
  const st = useAdmin();
  const me = ROLES[st.role].person;
  const [params, setParams] = useSearchParams();
  const sel = params.get('id');
  const setSel = (id: string | null) => setParams(id ? { id } : {}, { replace: true });
  const [nt, setNt] = useState<{ customerId: string; subject: string; priority: Ticket['priority']; channel: Ticket['channel']; message: string } | null>(null);
  const [filter, setFilter] = useState<'Open' | 'Pending' | 'Resolved' | 'All'>('All');
  const [text, setText] = useState('');
  const t = st.tickets.find((x) => x.id === sel);
  const cust = t && st.customers.find((c) => c.id === t.customerId);
  const list = st.tickets.filter((x) => filter === 'All' || x.status === filter);
  const canEdit = st.can('support', 'edit') || st.role === 'super';
  return (
    <>
      <PageHeader title="Support" sub="Open, assign, prioritise, reply and resolve. Basic ticket history in phase 1; a live omnichannel inbox is phase 2." actions={canEdit && <button className={btn.primary} onClick={() => setNt({ customerId: st.customers[0].id, subject: '', priority: 'Medium', channel: 'Phone', message: '' })}><Plus size={16} />New ticket</button>} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel pad={false} className={cx(t && 'hidden xl:block')}>
          <div className="border-b border-ink-100 p-4"><Tabs value={filter} onChange={setFilter} items={(['All', 'Open', 'Pending', 'Resolved'] as const).map((s) => ({ id: s, label: s, count: st.tickets.filter((x) => s === 'All' || x.status === s).length }))} /></div>
          <ul className="divide-y divide-ink-100">
            {list.map((x) => { const c = st.customers.find((y) => y.id === x.customerId); return (
              <li key={x.id}><button onClick={() => setSel(x.id)} className={cx('grid w-full gap-1.5 p-4 text-start hover:bg-ink-50', sel === x.id && 'bg-brand-50/60')}>
                <span className="flex items-center justify-between gap-2"><span className="num text-xs font-bold text-ink-500">{x.id} · {x.channel}</span><span className="text-xs text-ink-500">{x.daysAgo ? `${x.daysAgo} d ago` : 'Today'}</span></span>
                <span className="flex items-center gap-2 font-semibold">{x.subject}{x.fromStorefront && <Pill tone="info">New</Pill>}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">{c?.name} · <Pill>{x.priority}</Pill><Pill>{x.status}</Pill>{x.assignee === 'Unassigned' && <Pill tone="mute">Unassigned</Pill>}</span>
              </button></li>
            ); })}
          </ul>
        </Panel>
        {t ? (
          <Panel pad={false}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 p-4">
              <div className="min-w-0"><button onClick={() => setSel(null)} className="mb-1 flex items-center gap-1 text-sm font-semibold text-brand xl:hidden"><ArrowLeft size={16} />All tickets</button><h2 className="font-bold">{t.subject}</h2><p className="text-sm text-ink-500">{cust?.name} · {cust?.email} · assigned to {t.assignee}</p></div>
              {canEdit && <div className="flex flex-wrap gap-2">
                {t.assignee !== me && <button className={btn.sm} onClick={() => st.ticketUpdate(t.id, { assignee: me }, 'Ticket assigned to ' + me)}><UserCheck size={14} />Assign to me</button>}
                <select className={cx(inputCls, '!min-h-[32px] !w-auto py-0 text-xs')} value={t.priority} onChange={(e) => st.ticketUpdate(t.id, { priority: e.target.value as Ticket['priority'] }, `Priority set to ${e.target.value}`)} aria-label="Priority"><option>High</option><option>Medium</option><option>Low</option></select>
                <select className={cx(inputCls, '!min-h-[32px] !w-auto py-0 text-xs')} value={t.status} onChange={(e) => st.ticketUpdate(t.id, { status: e.target.value as Ticket['status'] }, `Status set to ${e.target.value}`)} aria-label="Status"><option>Open</option><option>Pending</option><option>Resolved</option></select>
              </div>}
            </div>
            <div className="grid max-h-[420px] gap-3 overflow-y-auto bg-ink-50/60 p-4">
              {t.thread.map((m, i) => (
                <div key={i} className={cx('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm', m.from === 'customer' ? 'justify-self-start bg-white shadow-card' : m.from === 'note' ? 'justify-self-end border border-amber-200 bg-amber-50' : 'justify-self-end bg-brand text-white')}>
                  {m.from === 'note' && <span className="mb-0.5 block text-[11px] font-bold uppercase text-warn">Internal note</span>}
                  {m.text}<span className={cx('mt-1 block text-[11px]', m.from === 'agent' ? 'text-white/70' : 'text-ink-500')}>{m.at}</span>
                </div>
              ))}
            </div>
            {canEdit && (
              <div className="grid gap-2 border-t border-ink-100 p-4">
                <div className="flex flex-wrap gap-1.5">{CANNED.map((c) => <button key={c} onClick={() => setText(c)} className="rounded-full bg-ink-100 px-3 py-1 text-xs hover:bg-ink-200">{c.slice(0, 34)}…</button>)}</div>
                <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply…" className={cx(inputCls, '!min-h-[80px] py-2')} aria-label="Reply" />
                <div className="flex flex-wrap justify-end gap-2">
                  <button className={btn.ghost} disabled={!text.trim()} onClick={() => { st.ticketReply(t.id, text.trim(), true); setText(''); }}><StickyNote size={16} />Add note</button>
                  <button className={btn.primary} disabled={!text.trim()} onClick={() => { st.ticketReply(t.id, text.trim()); setText(''); }}><Send size={16} />Send reply</button>
                </div>
              </div>
            )}
          </Panel>
        ) : <Panel className="hidden xl:block"><p className="py-16 text-center text-sm text-ink-500">Select a ticket to read the conversation.</p></Panel>}
      </div>
      {nt && (
        <Modal open onClose={() => setNt(null)} title="New ticket" footer={<><button className={btn.ghost} onClick={() => setNt(null)}>Cancel</button><button className={btn.primary} disabled={!nt.subject.trim() || !nt.message.trim()} onClick={() => { const id = st.createTicket(nt); setNt(null); setSel(id); }}>Create ticket</button></>}>
          <div className="grid gap-3">
            <Field label="Customer"><select className={inputCls} value={nt.customerId} onChange={(e) => setNt({ ...nt, customerId: e.target.value })}>{st.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.email}</option>)}</select></Field>
            <Field label="Subject"><input className={inputCls} value={nt.subject} onChange={(e) => setNt({ ...nt, subject: e.target.value })} placeholder="e.g. Change delivery address" autoFocus /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority"><select className={inputCls} value={nt.priority} onChange={(e) => setNt({ ...nt, priority: e.target.value as Ticket['priority'] })}><option>High</option><option>Medium</option><option>Low</option></select></Field>
              <Field label="Channel"><select className={inputCls} value={nt.channel} onChange={(e) => setNt({ ...nt, channel: e.target.value as Ticket['channel'] })}><option>Phone</option><option>WhatsApp</option><option>Email</option><option>Web form</option></select></Field>
            </div>
            <Field label="Customer message"><textarea className={cx(inputCls, '!min-h-[90px] py-2')} value={nt.message} onChange={(e) => setNt({ ...nt, message: e.target.value })} placeholder="What the customer asked for" /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
