import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Banknote, Lock, ShieldCheck } from 'lucide-react';
import { ORDER_STEPS, productById, unitAed } from '../../data/catalog';
import { useT, type TKey } from '../../lib/i18n';
import { cx, pick } from '../../lib/format';
import { cartTotals, codAllowed, useCountry, useShop } from '../../store/shop';
import { Price } from '../components/ui';
import { PayBar, SummaryRows } from './Cart';
import type { CheckoutForm } from '../../store/shop';

const FIELDS: { k: keyof CheckoutForm; label: TKey; type?: string; auto: string; full?: boolean }[] = [
  { k: 'name', label: 'fullName', auto: 'name' },
  { k: 'phone', label: 'phone', type: 'tel', auto: 'tel' },
  { k: 'email', label: 'email', type: 'email', auto: 'email' },
  { k: 'city', label: 'city', auto: 'address-level2' },
  { k: 'area', label: 'area', auto: 'address-level3' },
  { k: 'street', label: 'street', auto: 'address-line1', full: true },
];

export default function Checkout() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const st = useShop();
  const c = useCountry();
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const tt = cartTotals(st);
  if (!tt.lines.length) return <Navigate to="/cart" replace />;
  const codOk = codAllowed(st.country, tt.total);
  const pay = st.pay === 'cod' && !codOk ? 'card' : st.pay;

  const place = () => {
    if (pay !== st.pay) st.setPay(pay);
    const r = st.placeOrder();
    if (r.ok) { nav(`/order/${r.order.ref}`); return; }
    if (r.error === 'missing') setErr(t('required', { f: (r.detail ?? '').split(',').map((k) => t(FIELDS.find((f) => f.k === k)!.label)).join(', ') }));
    else if (r.error === 'stock') setErr(t('stockChanged', { p: pick(productById(r.detail!)?.name, lang) }));
    else setErr(t('codNo'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="wrap">
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><Lock size={20} className="text-ok" />{t('secureCheckout')}</h1>
        <ol className="flex items-center gap-2 text-xs font-semibold text-ink-500">
          {(['stepAddress', 'stepDelivery', 'stepPayment'] as TKey[]).map((s, i) => (
            <li key={s} className="flex items-center gap-2"><span className="num grid h-6 w-6 place-items-center rounded-full bg-brand text-white">{i + 1}</span>{t(s)}{i < 2 && <span className="mx-1 h-px w-5 bg-ink-300" />}</li>
          ))}
        </ol>
      </div>
      {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-deal" role="alert">{err}</p>}
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="grid min-w-0 gap-4">
          <section className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-extrabold">{t('contactDetails')}</h2><span className="text-xs text-ink-500">{t('guest')} · <Link to="/account" className="font-semibold text-brand">{t('signInFaster')}</Link></span></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <label key={f.k} className={cx('label', f.full && 'sm:col-span-2')}>{t(f.label)}
                  <input className="input text-ink" type={f.type ?? 'text'} autoComplete={f.auto} value={st.form[f.k]} onChange={(e) => st.setForm({ [f.k]: e.target.value })} />
                </label>
              ))}
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-base font-extrabold">{t('deliveryOption')}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['standard', 'express'] as const).map((m) => (
                <label key={m} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3', st.delivery === m ? 'border-brand ring-1 ring-brand' : 'border-ink-200')}>
                  <input type="radio" name="dl" checked={st.delivery === m} onChange={() => st.setDelivery(m)} className="mt-1 h-4 w-4 accent-brand" />
                  <span className="text-sm"><span className="block font-bold">{t(m === 'standard' ? 'standard' : 'expressDelivery')}</span><span className="block text-xs text-ink-500">{pick(c.delivery[m], lang)}</span></span>
                </label>
              ))}
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-base font-extrabold">{t('payment')}</h2>
            <div className="grid gap-2">
              <label className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-4', pay === 'card' ? 'border-brand ring-1 ring-brand' : 'border-ink-200')}>
                <input type="radio" name="pay" checked={pay === 'card'} onChange={() => st.setPay('card')} className="mt-1 h-4 w-4 accent-brand" />
                <span className="flex-1"><span className="flex items-center gap-2 font-bold"><CreditCard size={18} />{t('card')}</span><span className="mt-1 block text-xs text-ink-500">{t('cardNote')}</span>
                  {pay === 'card' && (
                    <span className="mt-3 grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
                      <input className="input num" defaultValue="4242 4242 4242 4242" aria-label="Card number" inputMode="numeric" />
                      <input className="input num" defaultValue="12 / 29" aria-label="Expiry" />
                      <input className="input num" defaultValue="123" aria-label="CVC" />
                    </span>
                  )}
                </span>
              </label>
              <label className={cx('flex items-start gap-3 rounded-xl border p-4', !codOk ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', pay === 'cod' ? 'border-brand ring-1 ring-brand' : 'border-ink-200')}>
                <input type="radio" name="pay" disabled={!codOk} checked={pay === 'cod'} onChange={() => st.setPay('cod')} className="mt-1 h-4 w-4 accent-brand" />
                <span><span className="flex items-center gap-2 font-bold"><Banknote size={18} />{t('cod')}</span><span className="mt-1 block text-xs text-ink-500">{codOk ? t('codNote') : t('codNo')}</span></span>
              </label>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-ink-500"><ShieldCheck size={14} className="text-ok" />PCI-compliant payment provider · no card data stored on Tanglo servers</p>
          </section>
        </div>
        <aside className="card grid gap-4 p-5 lg:sticky lg:top-28">
          <h2 className="text-base font-extrabold">{t('orderSummary')}</h2>
          <div className="grid gap-3">
            {tt.lines.map((l) => (
              <div key={l.id + l.variant} className="flex items-center gap-3 text-sm">
                <span className="relative"><img src={l.p.image} alt="" className="h-12 w-12 rounded-lg object-cover" /><span className="num absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">{l.qty}</span></span>
                <span className="clamp-2 min-w-0 flex-1">{pick(l.p.name, lang)}</span>
                <Price aed={l.unit * l.qty} className="font-semibold" />
              </div>
            ))}
          </div>
          <SummaryRows />
          <button className="btn-primary hidden md:flex" onClick={place}><Lock size={16} />{t('placeOrder')}</button>
        </aside>
      </div>
      <PayBar label={t('placeOrder')} onClick={place} />
    </div>
  );
}

export function OrderConfirmed() {
  const { ref } = useParams();
  const t = useT();
  const lang = useShop((s) => s.lang);
  const order = useShop((s) => s.orders.find((o) => o.ref === ref));
  const email = useShop((s) => s.form.email);
  if (!order) return <Navigate to="/" replace />;
  return (
    <div className="wrap">
      <div className="card mx-auto mt-6 grid max-w-2xl gap-5 p-6 md:p-8">
        <div className="grid justify-items-center gap-2 text-center">
          <CheckCircle2 size={56} className="text-ok" />
          <h1 className="text-2xl font-extrabold">{t('thanks')}</h1>
          <p className="text-ink-500">{t('orderNo')}: <strong className="num text-ink">{order.ref}</strong></p>
          <p className="text-sm text-ink-500">{t('confirmEmail', { e: email })}</p>
        </div>
        <div className="grid gap-2 rounded-2xl bg-ink-50 p-4">
          {order.items.map((it) => { const p = productById(it.id)!; return (
            <div key={it.id + it.variant} className="flex items-center gap-3 text-sm"><img src={p.image} alt="" className="h-12 w-12 rounded-lg object-cover" /><span className="flex-1">{it.qty} × {pick(p.name, lang)}</span><Price aed={unitAed(p, order.country) * it.qty} /></div>
          ); })}
          <div className="flex justify-between border-t border-ink-200 pt-2 font-extrabold"><span>{t('total')}</span><Price aed={order.total} /></div>
        </div>
        <div>
          <h2 className="mb-3 font-extrabold">{t('trackYour')}</h2>
          <ol className="grid gap-0">
            {ORDER_STEPS.slice(0, 7).map((s, i) => (
              <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                {i < 6 && <span className={cx('absolute start-[9px] top-5 h-full w-0.5', i < order.status ? 'bg-ok' : 'bg-ink-200')} />}
                <span className={cx('relative z-10 h-5 w-5 shrink-0 rounded-full border-2', i <= order.status ? 'border-ok bg-ok' : 'border-ink-300 bg-white')} />
                <span className={cx('text-sm', i <= order.status ? 'font-semibold' : 'text-ink-500')}>{pick(s, lang)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/account/orders" className="btn-primary flex-1">{t('viewOrders')}</Link>
          <Link to="/" className="btn-ghost flex-1">{t('continue')}</Link>
        </div>
      </div>
    </div>
  );
}
