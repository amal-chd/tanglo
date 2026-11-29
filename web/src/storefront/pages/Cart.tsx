import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Tag, Trash2, Heart, Lock } from 'lucide-react';
import { useT } from '../../lib/i18n';
import { cx, money, pick } from '../../lib/format';
import { cartTotals, useCountry, useShop } from '../../store/shop';
import { Empty, Price, QtyStepper } from '../components/ui';

export function SummaryRows() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const st = useShop();
  const c = useCountry();
  const tt = cartTotals(st);
  return (
    <div className="grid gap-2.5 text-sm">
      <div className="flex justify-between gap-3"><span className="text-ink-500">{t('subtotal')} <span className="num">({tt.count})</span></span><Price aed={tt.sub} /></div>
      {tt.disc > 0 && <div className="flex justify-between gap-3 text-ok"><span>{t('discount')} · {pick(tt.coupon?.label, lang)}</span><span className="num">−{money(tt.disc, c)}</span></div>}
      <div className="flex justify-between gap-3"><span className="text-ink-500">{t('delivery')}</span>{tt.delivery ? <Price aed={tt.delivery} /> : <span className="font-bold text-ok">{t('free')}</span>}</div>
      <div className="flex justify-between gap-3"><span className="text-ink-500">{pick(c.taxName, lang)}</span><Price aed={tt.tax} /></div>
      <div className="flex justify-between gap-3 border-t border-ink-200 pt-3 text-lg font-extrabold"><span>{t('total')}</span><Price aed={tt.total} /></div>
    </div>
  );
}

export function PayBar({ label, onClick }: { label: string; onClick: () => void }) {
  const t = useT();
  const st = useShop();
  const tt = cartTotals(st);
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 bg-white px-4 py-2.5 shadow-[0_-1px_0_#E4E7EC] md:hidden">
      <div className="min-w-0"><span className="block text-[11px] text-ink-500">{t('total')}</span><Price aed={tt.total} className="block text-lg font-extrabold" /></div>
      <button className="btn-primary flex-1" onClick={onClick}>{label}</button>
    </div>
  );
}

export default function Cart() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const st = useShop();
  const c = useCountry();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const tt = cartTotals(st);

  if (!tt.lines.length) return <div className="wrap"><Empty icon={<ShoppingBag />} title={t('emptyCart')} sub={t('emptyCartSub')} action={<Link to="/" className="btn-primary">{t('continue')}</Link>} /></div>;

  const apply = () => {
    const r = st.applyCoupon(code);
    setMsg(r === 'ok' ? { ok: true, text: '✓' } : { ok: false, text: r === 'bad' ? t('couponBad') : r === 'country' ? t('couponCountry') : t('couponMin', { m: money(300, c) }) });
  };
  const qty = (id: string, variant: number, n: number) => { if (st.setQty(id, variant, n) === 'exceeds') st.showToast(t('exceeds')); };

  return (
    <div className="wrap">
      <h1 className="mt-5 text-2xl font-extrabold">{t('yourCart')} <span className="num text-base font-semibold text-ink-500">({tt.count})</span></h1>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="grid min-w-0 gap-3">
          {tt.lines.map((l) => {
            const avail = st.stock[l.id]?.[st.country] ?? 0;
            return (
              <div key={l.id + l.variant} className="card flex gap-3 p-3 sm:gap-4 sm:p-4">
                <Link to={`/p/${l.id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-ink-100 sm:h-28 sm:w-28"><img src={l.p.image} alt="" className="h-full w-full object-cover" /></Link>
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/p/${l.id}`} className="clamp-2 text-sm font-semibold hover:text-brand">{pick(l.p.name, lang)}</Link>
                    <Price aed={l.unit * l.qty} className="shrink-0 font-extrabold" />
                  </div>
                  <span className="text-xs text-ink-500">{pick(l.p.variants[l.variant]?.label, lang)} · {l.p.brand}</span>
                  {l.qty > avail && <span className="text-xs font-semibold text-deal">{t('exceeds')}</span>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <QtyStepper size="sm" value={l.qty} onChange={(n) => qty(l.id, l.variant, n)} />
                    <div className="flex gap-1">
                      <button onClick={() => { if (!st.wishlist.includes(l.id)) st.toggleWish(l.id); st.removeLine(l.id, l.variant); st.showToast(t('wishAdded')); }} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-100"><Heart size={14} /><span className="hidden sm:inline">{t('saveLater')}</span></button>
                      <button onClick={() => st.removeLine(l.id, l.variant)} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-deal hover:bg-red-50"><Trash2 size={14} />{t('remove')}</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="card grid gap-2 p-4">
            <label htmlFor="coupon" className="flex items-center gap-2 text-sm font-bold"><Tag size={16} className="text-brand" />{t('coupon')}</label>
            <div className="flex gap-2">
              <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="WELCOME10" className="input min-w-0 flex-1 uppercase" />
              <button className="btn-dark shrink-0" onClick={apply}>{t('apply')}</button>
            </div>
            {msg && !msg.ok && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{msg.text}</p>}
            {tt.coupon && <div className="flex items-center justify-between rounded-lg bg-ok-50 px-3 py-2 text-sm font-semibold text-ok"><span>{tt.coupon.code} · {pick(tt.coupon.label, lang)}</span><button onClick={() => { st.clearCoupon(); setMsg(null); }} className="underline">{t('remove')}</button></div>}
            <p className="text-xs text-ink-500">{t('couponHint')}</p>
          </div>

          <div className="card grid gap-2 p-4">
            <h2 className="text-sm font-bold">{t('deliveryOption')}</h2>
            {(['standard', 'express'] as const).map((m) => (
              <label key={m} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3', st.delivery === m ? 'border-brand ring-1 ring-brand' : 'border-ink-200')}>
                <input type="radio" name="delivery" checked={st.delivery === m} onChange={() => st.setDelivery(m)} className="mt-1 h-4 w-4 accent-brand" />
                <span className="flex-1 text-sm"><span className="font-bold">{t(m === 'standard' ? 'standard' : 'expressDelivery')}</span> <span className="text-ink-500">· {pick(c.delivery[m], lang)}</span>
                  <span className="block text-xs text-ink-500"><span className="num">{money(c.ship[m], c)}</span>{m === 'standard' && <> · {t('freeOver', { f: money(c.freeOver, c) })}</>}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <aside className="card grid gap-4 p-5 lg:sticky lg:top-28">
          <h2 className="text-base font-extrabold">{t('orderSummary')}</h2>
          <SummaryRows />
          <button className="btn-primary hidden md:flex" onClick={() => nav('/checkout')}><Lock size={16} />{t('checkout')}</button>
          <Link to="/" className="hidden text-center text-sm font-semibold text-brand md:block">{t('continue')}</Link>
        </aside>
      </div>
      <PayBar label={t('checkout')} onClick={() => nav('/checkout')} />
    </div>
  );
}
