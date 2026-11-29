import { useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { Package, FileText, RotateCcw, Heart, MapPin, User, Shield, LogOut, ChevronRight, ChevronLeft } from 'lucide-react';
import { COUNTRIES, ORDER_STEPS, PRODUCTS, productById } from '../../data/catalog';
import { translate, useT, type TKey } from '../../lib/i18n';
import { cx, money, pick } from '../../lib/format';
import { useShop } from '../../store/shop';
import { Empty, ProductCard } from '../components/ui';

const TABS: { id: string; label: TKey; icon: React.ReactNode }[] = [
  { id: 'orders', label: 'myOrders', icon: <Package size={18} /> },
  { id: 'invoices', label: 'invoices', icon: <FileText size={18} /> },
  { id: 'returns', label: 'returns', icon: <RotateCcw size={18} /> },
  { id: 'wishlist', label: 'wishlist', icon: <Heart size={18} /> },
  { id: 'addresses', label: 'addresses', icon: <MapPin size={18} /> },
  { id: 'profile', label: 'profile', icon: <User size={18} /> },
  { id: 'privacy', label: 'privacy', icon: <Shield size={18} /> },
];

function Orders() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const orders = useShop((s) => s.orders);
  const requestReturn = useShop((s) => s.requestReturn);
  const toast = useShop((s) => s.showToast);
  const [asking, setAsking] = useState<string | null>(null);
  const [reason, setReason] = useState('rDamaged');
  return (
    <div className="grid gap-3">
      {orders.map((o) => {
        const c = COUNTRIES[o.country];
        return (
          <article key={o.ref} className="card grid gap-4 p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div><span className="num font-extrabold">{o.ref}</span><span className="text-ink-500"> · {o.date} · {o.pay === 'cod' ? t('cod') : t('card')}</span></div>
              <span className={cx('chip text-xs', o.status >= 6 ? 'bg-ok-50 text-ok' : 'bg-warn-50 text-warn')}>{pick(ORDER_STEPS[o.status], lang)}</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {o.items.map((it) => { const p = productById(it.id)!; return (
                <Link to={`/p/${p.id}`} key={it.id} className="flex min-w-0 items-center gap-2 text-sm"><img src={p.image} alt="" className="h-14 w-14 rounded-xl object-cover" /><span className="clamp-2 max-w-[180px]">{it.qty} × {pick(p.name, lang)}</span></Link>
              ); })}
            </div>
            {/* Horizontal progress (scrolls on small screens) */}
            <ol className="flex gap-0 overflow-x-auto pb-1 scrollbar-none">
              {ORDER_STEPS.slice(0, 7).map((s, i) => (
                <li key={i} className="flex min-w-[92px] flex-1 flex-col items-center gap-1.5 text-center">
                  <div className="flex w-full items-center">
                    <span className={cx('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= o.status ? 'bg-ok' : 'bg-ink-200')} />
                    <span className={cx('h-4 w-4 shrink-0 rounded-full border-2', i <= o.status ? 'border-ok bg-ok' : 'border-ink-300 bg-white')} />
                    <span className={cx('h-0.5 flex-1', i === 6 ? 'opacity-0' : i < o.status ? 'bg-ok' : 'bg-ink-200')} />
                  </div>
                  <span className={cx('text-[11px] leading-tight', i <= o.status ? 'font-semibold' : 'text-ink-500')}>{pick(s, lang)}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="num font-extrabold">{money(o.total, c)}</span>
              {o.status >= 6 && !o.returnRequested && asking !== o.ref && <button className="btn-ghost btn-sm" onClick={() => setAsking(o.ref)}>{t('requestReturn')}</button>}
              {o.returnRequested && <span className="chip bg-warn-50 text-warn"><RotateCcw size={12} />{t('returnStatus')}</span>}
            </div>
            {asking === o.ref && (
              <form className="grid gap-2 rounded-xl bg-ink-50 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); requestReturn(o.ref, translate('en', reason as TKey)); setAsking(null); toast(t('returnRequested')); }}>
                <label className="label">{t('returnReason')}
                  <select className="input text-ink" value={reason} onChange={(e) => setReason(e.target.value)}>{(['rDamaged', 'rWrong', 'rNotDesc', 'rChanged'] as TKey[]).map((k) => <option key={k} value={k}>{t(k)}</option>)}</select>
                </label>
                <button className="btn-primary btn-sm min-h-[46px]">{t('sendRequest')}</button>
                <button type="button" className="btn-ghost btn-sm min-h-[46px]" onClick={() => setAsking(null)}>{t('cancel')}</button>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );
}

function Invoices() {
  const t = useT();
  const orders = useShop((s) => s.orders);
  const toast = useShop((s) => s.showToast);
  return (
    <div className="card divide-y divide-ink-100">
      {orders.map((o) => (
        <div key={o.ref} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <span className="num font-bold">{o.ref.replace('TNG', 'INV')}</span><span className="text-ink-500">{o.date}</span>
          <span className="num font-semibold">{money(o.total, COUNTRIES[o.country])}</span>
          <button className="btn-ghost btn-sm" onClick={() => toast('Invoice PDF is generated in the production build.')}>{t('viewInvoice')}</button>
        </div>
      ))}
    </div>
  );
}

export function WishlistGrid() {
  const t = useT();
  const ids = useShop((s) => s.wishlist);
  const items = PRODUCTS.filter((p) => ids.includes(p.id));
  if (!items.length) return <Empty icon={<Heart />} title={t('wishlist')} sub={t('emptyCartSub')} action={<Link to="/" className="btn-primary">{t('continue')}</Link>} />;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}

export default function Account() {
  const { tab = '' } = useParams();
  const t = useT();
  const lang = useShop((s) => s.lang);
  const st = useShop();
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight;

  const body = (() => {
    switch (tab) {
      case 'orders': return <Orders />;
      case 'invoices': return <Invoices />;
      case 'returns': {
        const r = st.orders.filter((o) => o.returnRequested);
        return r.length ? <div className="card divide-y divide-ink-100">{r.map((o) => <div key={o.ref} className="flex justify-between p-4 text-sm"><span className="num font-bold">{o.ref}</span><span className="chip bg-warn-50 text-warn">{t('returnRequested').split('.')[0]}</span></div>)}</div>
          : <Empty icon={<RotateCcw />} title={t('noReturns')} />;
      }
      case 'wishlist': return <WishlistGrid />;
      case 'addresses': return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5"><span className="chip mb-2 bg-brand-50 text-brand">{t('defaultAddress')}</span><p className="font-bold">{st.form.name}</p><p className="text-sm text-ink-500">{st.form.street || 'Marina Gate 2, Apt 1104'}<br />{st.form.area}, {st.form.city}<br /><span className="num">{st.form.phone}</span></p></div>
          <button className="card grid place-items-center p-5 text-sm font-bold text-brand hover:bg-brand-50" onClick={() => st.showToast(t('requestLogged'))}>+ {t('addAddress')}</button>
        </div>
      );
      case 'profile': return (
        <form className="card grid gap-3 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); st.showToast(t('saved')); }}>
          {(['name', 'phone', 'email'] as const).map((k) => (
            <label key={k} className="label">{t(k === 'name' ? 'fullName' : k)}<input className="input text-ink" value={st.form[k]} onChange={(e) => st.setForm({ [k]: e.target.value })} /></label>
          ))}
          <div className="sm:col-span-2"><button className="btn-primary">{t('save')}</button></div>
        </form>
      );
      case 'privacy': return (
        <div className="card grid gap-3 p-5">
          {(['marketing', 'analytics'] as const).map((k) => (
            <label key={k} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-ink-200 p-4">
              <span><span className="block font-bold">{t(k)}</span><span className="block text-sm text-ink-500">{t(k === 'marketing' ? 'marketingSub' : 'analyticsSub')}</span></span>
              <input type="checkbox" checked={st.consent[k]} onChange={(e) => st.setConsent(k, e.target.checked)} className="mt-1 h-5 w-5 accent-brand" />
            </label>
          ))}
          <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={() => st.showToast(t('requestLogged'))}>{t('exportData')}</button><button className="btn-ghost text-deal" onClick={() => st.showToast(t('requestLogged'))}>{t('deleteAccount')}</button></div>
        </div>
      );
      default: return null;
    }
  })();

  return (
    <div className="wrap">
      <div className="mt-5 flex items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-lg font-extrabold text-brand">DC</span>
        <div><h1 className="text-xl font-extrabold">{st.form.name}</h1><p className="text-sm text-ink-500">{st.form.email}</p></div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr]">
        {/* Menu: list on phones when no tab is open, sidebar on desktop */}
        <nav className={cx('card h-fit overflow-hidden', tab && 'hidden lg:block')} aria-label={t('account')}>
          {TABS.map((x) => (
            <NavLink key={x.id} to={`/account/${x.id}`} className={({ isActive }) => cx('flex items-center gap-3 border-b border-ink-100 px-4 py-3.5 text-sm font-semibold last:border-0', isActive ? 'bg-brand-50 text-brand' : 'hover:bg-ink-50')}>
              {x.icon}<span className="flex-1">{t(x.label)}</span><Chevron size={16} className="text-ink-300" />
            </NavLink>
          ))}
          <button className="flex w-full items-center gap-3 px-4 py-3.5 text-sm font-semibold text-deal hover:bg-red-50" onClick={() => st.showToast(t('requestLogged'))}><LogOut size={18} />{t('signOut')}</button>
        </nav>
        <section className={cx('min-w-0', !tab && 'hidden lg:block')}>
          {tab && <Link to="/account" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand lg:hidden">{lang === 'ar' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}{t('account')}</Link>}
          {tab ? <><h2 className="mb-3 text-lg font-extrabold">{t(TABS.find((x) => x.id === tab)?.label ?? 'myOrders')}</h2>{body}</> : <Orders />}
        </section>
      </div>
    </div>
  );
}
