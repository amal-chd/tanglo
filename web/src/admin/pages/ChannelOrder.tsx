import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Upload, FileSpreadsheet, PackageMinus, Store, ArrowRight } from 'lucide-react';
import { useAdmin, qtyAt, primaryOf } from '../store';
import { COUNTRIES, PRODUCTS, productById, productBySku, unitAed } from '../../data/catalog';
import { CHANNELS, MARKETPLACES, isMarketplace, type ChannelId, type OrderLine } from '../data';
import { Field, Modal, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { aed } from './Dashboard';
import { cx } from '../../lib/format';
import type { CountryCode } from '../../lib/types';

const CC: CountryCode[] = ['AE', 'SA', 'IN'];

export function ChannelBadge({ id, small }: { id: ChannelId; small?: boolean }) {
  const ch = CHANNELS[id];
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-ink-200 bg-white font-semibold text-ink-700', small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-xs')}>
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ch.color }} aria-hidden />{ch.label}
    </span>
  );
}

function ChannelTile({ id, active, onClick }: { id: ChannelId; active: boolean; onClick: () => void }) {
  const ch = CHANNELS[id];
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cx('flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-start text-[13px] font-semibold transition-colors', active ? 'border-brand bg-brand-50 text-ink ring-2 ring-brand-100' : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300')}>
      <span className="grid h-7 w-9 shrink-0 place-items-center rounded-md text-[9.5px] font-extrabold tracking-wide text-white" style={{ background: ch.color }} aria-hidden>{ch.code}</span>
      <span className="truncate">{ch.label}</span>
    </button>
  );
}

type Line = { id: string; qty: string; price: string };

/** Enter a marketplace or direct (phone / WhatsApp) order. Stock leaves the chosen warehouse straight away. */
export function ChannelOrderModal({ onClose, initial = 'Amazon' }: { onClose: () => void; initial?: ChannelId }) {
  const st = useAdmin();
  const nav = useNavigate();
  const [tab, setTab] = useState<'single' | 'import'>('single');
  const [channel, setChannel] = useState<ChannelId>(initial);
  const market = isMarketplace(channel);
  const locked = st.countryFilter !== 'ALL' ? st.countryFilter : undefined;
  const [country, setCountry] = useState<CountryCode>(locked ?? 'AE');
  const [customerId, setCustomerId] = useState(st.customers.find((c) => !locked || c.country === locked)?.id ?? '');
  const cust = st.customers.find((c) => c.id === customerId);
  const cc: CountryCode = market ? country : cust?.country ?? country;
  const whs = st.warehouses.filter((w) => w.country === cc && w.active);
  const [whId, setWhId] = useState('');
  const wh = whs.find((w) => w.id === whId) ?? primaryOf(st.warehouses, cc) ?? whs[0];
  const [ref, setRef] = useState('');
  const [buyer, setBuyer] = useState({ name: '', phone: '' });
  const [pay, setPay] = useState<'card' | 'cod'>('card');
  const [commission, setCommission] = useState(String(CHANNELS[initial].commission));
  const [note, setNote] = useState('');
  const sellable = PRODUCTS.filter((p) => p.status !== 'Archived' && p.countries.includes(cc));
  const priceFor = (id: string) => { const p = productById(id); return p ? String(Math.round(unitAed(p, cc) * 100) / 100) : ''; };
  const [lines, setLines] = useState<Line[]>(() => [{ id: sellable[0]?.id ?? '', qty: '1', price: priceFor(sellable[0]?.id ?? '') }]);
  const [err, setErr] = useState('');

  /** Keep lines valid when the delivery country changes. */
  const retarget = (to: CountryCode) => setLines(lines.map((l) => { const ok = PRODUCTS.find((x) => x.id === l.id && x.status !== 'Archived' && x.countries.includes(to)); const id = ok ? l.id : PRODUCTS.find((x) => x.status !== 'Archived' && x.countries.includes(to))?.id ?? ''; return { ...l, id, price: priceForCountry(id, to) }; }));
  const pickChannel = (id: ChannelId) => { setChannel(id); setCommission(String(CHANNELS[id].commission)); setErr(''); const to = isMarketplace(id) ? country : cust?.country; if (to && to !== cc) retarget(to); };
  const setLine = (i: number, patch: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const parsed: OrderLine[] = lines.filter((l) => l.id).map((l) => ({ id: l.id, qty: Number(l.qty), price: Number(l.price) }));
  const c = COUNTRIES[cc];
  const sub = parsed.reduce((s, l) => s + (l.price || 0) * (l.qty || 0), 0);
  const tax = sub * c.tax;
  const ship = market ? 0 : sub >= c.freeOver || !sub ? 0 : c.ship.standard;
  const total = sub + tax + ship;
  const fee = market ? (total * (Number(commission) || 0)) / 100 : 0;
  const reserved = (id: string) => lines.filter((l) => l.id === id).reduce((s, l) => s + (Number(l.qty) || 0), 0);

  const submit = () => {
    if (!wh) { setErr(`No active warehouse in ${c.name.en}`); return; }
    const r = st.createChannelOrder({ channel, country: cc, lines: parsed, pay: market ? 'marketplace' : pay, customerId: market ? undefined : customerId, buyer: market ? buyer : undefined, extRef: ref, whId: wh.id, commissionPct: Number(commission) || 0, note });
    if (r.error) { setErr(r.error); return; }
    onClose();
    nav(`/admin/orders/${r.no}`);
  };

  return (
    <Modal open onClose={onClose} wide title="New order from another channel" footer={tab === 'single' ? <>
      <button className={btn.ghost} onClick={onClose}>Cancel</button>
      <button className={btn.primary} onClick={submit}><PackageMinus size={16} />Create order and deduct stock</button>
    </> : undefined}>
      <div className="grid gap-4">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'single', label: 'Single order' }, { id: 'import', label: 'Import from seller portal' }]} />
        {tab === 'import' ? <ImportOrders onClose={onClose} /> : (
          <>
            <div className="grid gap-2">
              <span className="text-[12.5px] font-semibold text-ink-500">Marketplace</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{MARKETPLACES.map((m) => <ChannelTile key={m} id={m} active={channel === m} onClick={() => pickChannel(m)} />)}</div>
              <span className="mt-1 text-[12.5px] font-semibold text-ink-500">Direct sale</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(['WhatsApp', 'Phone'] as ChannelId[]).map((m) => <ChannelTile key={m} id={m} active={channel === m} onClick={() => pickChannel(m)} />)}</div>
            </div>

            {market ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={`${CHANNELS[channel].label} order ID`} hint={CHANNELS[channel].refHint}><input className={cx(inputCls, 'num')} value={ref} onChange={(e) => setRef(e.target.value.trim())} placeholder="From the seller portal" /></Field>
                <Field label="Country"><select className={inputCls} value={country} disabled={!!locked} onChange={(e) => { const v = e.target.value as CountryCode; setCountry(v); setWhId(''); retarget(v); }}>{CC.map((x) => <option key={x} value={x}>{COUNTRIES[x].flag} {COUNTRIES[x].name.en}</option>)}</select></Field>
                <Field label="Buyer name" hint="Optional. Adds the buyer to Customers."><input className={inputCls} value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} /></Field>
                <Field label="Buyer phone" hint="Optional, for delivery"><input className={cx(inputCls, 'num')} inputMode="tel" value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })} /></Field>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Customer"><select className={inputCls} value={customerId} onChange={(e) => { setCustomerId(e.target.value); setWhId(''); const to = st.customers.find((x) => x.id === e.target.value)?.country; if (to) retarget(to); }}>{st.customers.filter((x) => !locked || x.country === locked).map((x) => <option key={x.id} value={x.id}>{x.name} · {COUNTRIES[x.country].flag} {x.country}</option>)}</select></Field>
                <Field label="Payment"><select className={inputCls} value={pay} onChange={(e) => setPay(e.target.value as 'card' | 'cod')}><option value="card">Payment link (card)</option><option value="cod" disabled={!st.countries[cc].cod}>Cash on delivery{st.countries[cc].cod ? '' : ' (off in this country)'}</option></select></Field>
              </div>
            )}

            <Field label="Ship from warehouse" hint="Stock is deducted from this warehouse as soon as the order is created">
              <select className={inputCls} value={wh?.id ?? ''} onChange={(e) => setWhId(e.target.value)}>{whs.map((w) => <option key={w.id} value={w.id}>{w.id} · {w.name}{w.primary ? ' (primary)' : ''}</option>)}</select>
            </Field>

            <div className="grid gap-2">
              <div className="flex items-center justify-between"><span className="text-[12.5px] font-semibold text-ink-500">Products</span><button type="button" className={btn.sm} onClick={() => setLines([...lines, { id: sellable[0]?.id ?? '', qty: '1', price: priceFor(sellable[0]?.id ?? '') }])}><Plus size={14} />Add product</button></div>
              <ul className="grid gap-2">
                {lines.map((l, i) => {
                  const p = productById(l.id);
                  const avail = p && wh ? qtyAt(wh, p.id, st) : 0;
                  const after = avail - reserved(l.id);
                  return (
                    <li key={i} className="grid gap-2 rounded-xl border border-ink-200 p-2.5 sm:grid-cols-[minmax(0,1fr)_76px_110px_36px] sm:items-end">
                      <Field label="Product (SKU)">
                        <span className="flex items-center gap-2">{p && <Thumb src={p.image} size={36} />}
                          <select className={inputCls} value={l.id} onChange={(e) => setLine(i, { id: e.target.value, price: priceFor(e.target.value) })}>{sellable.map((x) => <option key={x.id} value={x.id}>{x.sku} · {x.name.en}</option>)}</select>
                        </span>
                      </Field>
                      <div className="grid grid-cols-[1fr_1fr_36px] gap-2 sm:contents">
                        <Field label="Qty"><input className={cx(inputCls, 'num')} type="number" min={1} step={1} value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} /></Field>
                        <Field label="Unit price (AED)"><input className={cx(inputCls, 'num')} type="number" min={0} step="0.01" value={l.price} onChange={(e) => setLine(i, { price: e.target.value })} /></Field>
                        <button type="button" className={cx(btn.sm, 'h-[42px] self-end')} disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label="Remove product"><Trash2 size={14} /></button>
                      </div>
                      {p && wh && <p className={cx('num text-xs sm:col-span-4', after < 0 ? 'font-semibold text-deal' : after <= st.settings.lowStock ? 'text-warn' : 'text-ink-500')}>{wh.id} stock: {avail} <ArrowRight size={11} className="inline" /> {Math.max(after, 0)} after this order{after < 0 ? ` · short by ${-after}` : after <= st.settings.lowStock ? ' · will be low' : ''}</p>}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
              <div className="grid content-start gap-3">
                {market && <Field label="Marketplace commission (%)" hint="Sample default. Set the real rate from your seller contract."><input className={cx(inputCls, 'num')} type="number" min={0} max={60} step="0.5" value={commission} onChange={(e) => setCommission(e.target.value)} /></Field>}
                <Field label="Internal note (optional)"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={market ? 'e.g. gift wrap requested' : 'e.g. agreed on WhatsApp, deliver after 6 pm'} /></Field>
              </div>
              <dl className="grid content-start gap-1.5 rounded-xl bg-ink-50 p-3 text-sm">
                <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd className="num">{aed(sub)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-500">{c.taxName.en}</dt><dd className="num">{aed(tax)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-500">Delivery</dt><dd className="num">{market ? `Charged by ${CHANNELS[channel].label}` : ship ? aed(ship) : 'Free'}</dd></div>
                <div className="flex justify-between border-t border-ink-200 pt-1.5 font-bold"><dt>Order total</dt><dd className="num">{aed(total)}</dd></div>
                {market && <>
                  <div className="flex justify-between text-deal"><dt>Commission</dt><dd className="num">−{aed(fee)}</dd></div>
                  <div className="flex justify-between font-bold text-ok"><dt>Expected payout</dt><dd className="num">{aed(total - fee)}</dd></div>
                </>}
              </dl>
            </div>
            {err && <p className="rounded-lg bg-red-50 p-2.5 text-sm text-deal" role="alert">{err}</p>}
          </>
        )}
      </div>
    </Modal>
  );
}

function priceForCountry(id: string, cc: CountryCode) { const p = productById(id); return p ? String(Math.round(unitAed(p, cc) * 100) / 100) : ''; }

function sampleRows(channel: ChannelId, cc: CountryCode, inStock: (id: string) => number) {
  const ps = PRODUCTS.filter((p) => p.status === 'Published' && p.countries.includes(cc) && inStock(p.id) >= 3);
  const pre = { Amazon: '406-55', Noon: 'N' + cc + '8811', Trendyol: '20991', Carrefour: 'CRF-77', Temu: 'PO-211-55', Talabat: '88120', Snoonu: 'SN-77', Rafeeq: 'RF-77', WhatsApp: 'WA-', Phone: 'TEL-', Web: 'W-', App: 'A-' }[channel];
  const r = (n: number) => `${pre}${String(1020 + n)}`;
  return ['order_id,sku,qty,unit_price_aed,buyer_name',
    `${r(1)},${ps[0]?.sku},1,${priceForCountry(ps[0]?.id ?? '', cc)},Sara K.`,
    `${r(1)},${ps[1]?.sku},2,${priceForCountry(ps[1]?.id ?? '', cc)},Sara K.`,
    `${r(2)},${ps[2]?.sku},1,${priceForCountry(ps[2]?.id ?? '', cc)},Omar F.`,
    `${r(3)},XX-999,1,50,Lina M.`,
    `${r(4)},${ps[3]?.sku ?? ps[0]?.sku},400,${priceForCountry(ps[3]?.id ?? ps[0]?.id ?? '', cc)},Bulk buyer`,
  ].join('\n');
}

/** Paste the order export from a seller portal. Rows are grouped by order ID; each valid order deducts stock. */
function ImportOrders({ onClose }: { onClose: () => void }) {
  const st = useAdmin();
  const locked = st.countryFilter !== 'ALL' ? st.countryFilter : undefined;
  const [channel, setChannel] = useState<ChannelId>('Amazon');
  const [country, setCountry] = useState<CountryCode>(locked ?? 'AE');
  const whs = st.warehouses.filter((w) => w.country === country && w.active);
  const [whId, setWhId] = useState('');
  const wh = whs.find((w) => w.id === whId) ?? primaryOf(st.warehouses, country);
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ ok: { no: string; ref: string; units: number }[]; bad: { ref: string; why: string }[] } | null>(null);
  const preview = useMemo(() => text.trim().split('\n').slice(1).filter((l) => l.trim()).length, [text]);

  const run = () => {
    const rows = text.trim().split('\n').slice(1).map((l) => l.split(',').map((x) => x.trim())).filter((r) => r.length >= 3 && r[0]);
    const groups = new Map<string, { lines: OrderLine[]; buyer: string; bad?: string }>();
    rows.forEach(([ref, sku, qty, price, buyer]) => {
      const g = groups.get(ref) ?? { lines: [], buyer: buyer ?? '' };
      const p = productBySku(sku ?? '');
      if (!p) g.bad = g.bad ?? `Unknown SKU "${sku}"`;
      else g.lines.push({ id: p.id, qty: Number(qty), price: Number(price) > 0 ? Number(price) : undefined });
      groups.set(ref, g);
    });
    const ok: { no: string; ref: string; units: number }[] = [], bad: { ref: string; why: string }[] = [];
    groups.forEach((g, ref) => {
      if (g.bad) { bad.push({ ref, why: g.bad }); return; }
      const r = st.createChannelOrder({ channel, country, lines: g.lines, pay: isMarketplace(channel) ? 'marketplace' : 'cod', buyer: { name: g.buyer, phone: '' }, extRef: ref, whId: wh?.id }, true);
      if (r.error) bad.push({ ref, why: r.error }); else ok.push({ no: r.no!, ref, units: g.lines.reduce((s, l) => s + l.qty, 0) });
    });
    setResult({ ok, bad });
    st.log(`${CHANNELS[channel].label} import: ${ok.length} orders created, ${bad.length} rejected`, `${channel.toLowerCase()}-orders.csv`);
    if (ok.length) st.notify(`${ok.length} ${CHANNELS[channel].label} orders imported. Stock updated at ${wh?.id}.`);
  };

  if (result) return (
    <div className="grid gap-3 text-sm">
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-ok-50 p-3 text-ok"><div className="num font-display text-2xl font-bold">{result.ok.length}</div>orders created</div>
        <div className="rounded-xl bg-red-50 p-3 text-deal"><div className="num font-display text-2xl font-bold">{result.bad.length}</div>rejected</div>
      </div>
      {result.ok.length > 0 && <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">{result.ok.map((o) => <li key={o.no} className="flex justify-between gap-3 px-3 py-2"><span className="num">{o.ref} → <b>{o.no}</b></span><span className="num text-ink-500">−{o.units} unit{o.units === 1 ? '' : 's'} · {wh?.id}</span></li>)}</ul>}
      {result.bad.length > 0 && <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">{result.bad.map((b) => <li key={b.ref} className="flex flex-wrap justify-between gap-x-3 px-3 py-2"><span className="num">{b.ref}</span><span className="text-deal">{b.why}</span></li>)}</ul>}
      <p className="text-ink-500">Rejected orders change nothing. Fix the rows and import them again.</p>
      <div className="flex flex-wrap justify-end gap-2"><button className={btn.ghost} onClick={() => { setResult(null); setText(''); }}>Import another file</button><button className={btn.primary} onClick={onClose}>Done</button></div>
    </div>
  );

  return (
    <div className="grid gap-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Channel"><select className={inputCls} value={channel} onChange={(e) => setChannel(e.target.value as ChannelId)}>{MARKETPLACES.map((m) => <option key={m} value={m}>{CHANNELS[m].label}</option>)}</select></Field>
        <Field label="Country"><select className={inputCls} value={country} disabled={!!locked} onChange={(e) => { setCountry(e.target.value as CountryCode); setWhId(''); }}>{CC.map((x) => <option key={x} value={x}>{COUNTRIES[x].flag} {COUNTRIES[x].name.en}</option>)}</select></Field>
        <Field label="Ship from"><select className={inputCls} value={wh?.id ?? ''} onChange={(e) => setWhId(e.target.value)}>{whs.map((w) => <option key={w.id} value={w.id}>{w.id}{w.primary ? ' (primary)' : ''}</option>)}</select></Field>
      </div>
      <div className="grid place-items-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 p-5 text-center text-ink-500">
        <Store />
        <span>Export the new orders from the {CHANNELS[channel].label} seller portal and paste the rows below.<br />Columns: <span className="num font-semibold text-ink">order_id, sku, qty, unit_price_aed, buyer_name</span></span>
        <button className={btn.sm} onClick={() => setText(sampleRows(channel, country, (id) => (wh ? qtyAt(wh, id, st) : 0)))}><FileSpreadsheet size={14} />Load sample file</button>
      </div>
      <textarea className="h-40 w-full rounded-xl border border-ink-200 bg-ink-50 p-3 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder="order_id,sku,qty,unit_price_aed,buyer_name" aria-label="Order rows" />
      <p className="text-ink-500">Rows with the same order ID become one order. Unknown SKUs, short stock and order IDs already entered are rejected with the reason.</p>
      <div className="flex justify-end"><button className={btn.primary} disabled={!preview} onClick={run}><Upload size={16} />Validate and import {preview ? `${preview} rows` : ''}</button></div>
    </div>
  );
}
