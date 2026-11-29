import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Grid2x2, Heart, Home, LayoutDashboard, Menu, Search, ShoppingBag, Truck, User, Headphones, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { CATEGORIES, COUNTRIES, liveCountries } from '../../data/catalog';
import { useT } from '../../lib/i18n';
import { cx, money, pick } from '../../lib/format';
import { useCountry, useShop } from '../../store/shop';
import type { CountryCode } from '../../lib/types';

function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cx('flex items-center gap-2 font-display text-[22px] font-bold tracking-tight text-brand', className)} aria-label="Tanglo home">
      <span className="inline-block h-6 w-6 -rotate-6 rounded-[8px_8px_8px_3px] bg-brand" />
      Tanglo
    </Link>
  );
}

function CountrySelect({ dark }: { dark?: boolean }) {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const setCountry = useShop((s) => s.setCountry);
  return (
    <label className={cx('flex items-center gap-1.5 text-xs font-semibold', dark ? 'text-ink-200' : 'text-ink-700')}>
      <span className="hidden sm:inline">{t('deliverTo')}</span>
      <select
        value={country}
        onChange={(e) => setCountry(e.target.value as CountryCode)}
        aria-label={t('deliverTo')}
        className={cx('cursor-pointer rounded-md border-0 py-1 pe-6 ps-2 text-xs font-bold', dark ? 'bg-white/10 text-white' : 'bg-ink-100')}
      >
        {liveCountries().map((c) => (
          <option key={c.code} value={c.code} className="text-ink">{c.flag} {pick(c.name, lang)} · {c.currency}</option>
        ))}
      </select>
    </label>
  );
}

function LangPill({ className }: { className?: string }) {
  const lang = useShop((s) => s.lang);
  const setLang = useShop((s) => s.setLang);
  return (
    <button onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className={cx('rounded-full px-3 py-1.5 text-[13px] font-bold', className)} aria-label="Change language">
      {lang === 'en' ? 'العربية' : 'English'}
    </button>
  );
}

function SearchBar() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState(params.get('cat') ?? '');
  useEffect(() => setQ(params.get('q') ?? ''), [params]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (cat) sp.set('cat', cat);
    nav(`/shop?${sp.toString()}`);
  };
  return (
    <form onSubmit={submit} role="search" className="flex h-11 w-full min-w-0 items-stretch overflow-hidden rounded-xl border border-ink-200 bg-ink-100 focus-within:border-brand focus-within:bg-white">
      <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('allCategories')} className="hidden border-0 border-e border-ink-200 bg-transparent pe-7 ps-3 text-[13px] font-semibold text-ink-700 lg:block">
        <option value="">{t('allCategories')}</option>
        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{pick(c.name, lang)}</option>)}
      </select>
      <div className="relative flex min-w-0 flex-1 items-center">
        <Search size={18} className="pointer-events-none absolute start-3 text-ink-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" placeholder={t('search')} aria-label={t('search')} className="h-full w-full min-w-0 border-0 bg-transparent pe-3 ps-10 outline-none" />
      </div>
      <button type="submit" className="hidden bg-brand px-5 text-sm font-bold text-white hover:bg-brand-600 md:block">{t('searchBtn')}</button>
    </form>
  );
}

function IconLink({ to, label, icon, badge }: { to: string; label: string; icon: React.ReactNode; badge?: number }) {
  return (
    <Link to={to} aria-label={label} className="relative grid h-10 w-10 place-items-center rounded-xl text-ink hover:bg-ink-100">
      {icon}
      {!!badge && <span className="num absolute -end-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-deal px-1 text-[10px] font-extrabold text-white">{badge}</span>}
    </Link>
  );
}

function DeptMenu() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex h-11 items-center gap-2 rounded-lg bg-white/10 px-4 text-sm font-bold hover:bg-white/20">
        <Menu size={18} />{t('shopByDept')}<ChevronDown size={16} />
      </button>
      {open && (
        <div className="absolute start-0 top-12 z-30 w-72 animate-up rounded-2xl border border-ink-200 bg-white p-2 text-ink shadow-pop">
          {CATEGORIES.map((c) => (
            <Link key={c.id} to={`/shop?cat=${c.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-2 hover:bg-ink-50">
              <img src={c.image} alt="" className="h-11 w-11 rounded-lg object-cover" />
              <span><span className="block text-sm font-bold">{pick(c.name, lang)}</span><span className="block text-xs text-ink-500">{pick(c.blurb, lang)}</span></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Header() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const c = useCountry();
  const count = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const wish = useShop((s) => s.wishlist.length);
  const loc = useLocation();
  const [params] = useSearchParams();
  const activeCat = loc.pathname === '/shop' ? params.get('cat') : null;
  return (
    <>
      <div className="relative z-30 bg-ink text-[12px] text-ink-200">
        <div className="wrap flex items-center gap-3 py-1.5">
          <CountrySelect dark />
          <p className="hidden min-w-0 flex-1 truncate text-center md:block">{t('freeShipBar', { f: money(c.freeOver, c) })}</p>
          <div className="ms-auto flex items-center gap-4 md:ms-0">
            <Link to="/account/orders" className="hidden hover:text-white sm:inline">{t('trackOrder')}</Link>
            <Link to="/help" className="hidden hover:text-white sm:inline">{t('help')}</Link>
            <Link to="/admin" className="flex items-center gap-1 font-bold text-white hover:underline"><LayoutDashboard size={13} />{t('admin')}</Link>
          </div>
        </div>
      </div>
      {/* Sticky header. The upward white shadow hides content behind a host app's top controls. */}
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 bg-white shadow-[0_1px_0_#E4E7EC,0_-150px_0_0_#fff]">
        <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 md:flex-nowrap md:gap-6 md:py-3.5">
          <Logo />
          <div className="order-3 w-full md:order-none md:flex-1"><SearchBar /></div>
          <div className="ms-auto flex items-center gap-1 md:ms-0">
            <LangPill className="bg-ink-100 text-ink hover:bg-ink-200" />
            <Link to="/account" className="hidden items-center gap-2 rounded-xl px-3 py-2 hover:bg-ink-100 lg:flex">
              <User size={20} />
              <span className="leading-tight"><span className="block text-[11px] text-ink-500">{t('signedIn')}</span><span className="block text-[13px] font-bold">{t('account')}</span></span>
            </Link>
            <IconLink to="/wishlist" label={t('wishlist')} icon={<Heart size={21} />} badge={wish} />
            <IconLink to="/cart" label={t('cart')} icon={<ShoppingBag size={21} />} badge={count} />
          </div>
        </div>
        {/* Mobile category pills */}
        <nav className="wrap flex gap-2 overflow-x-auto pb-2.5 scrollbar-none md:hidden" aria-label={t('categories')}>
          <Link to="/" className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold', loc.pathname === '/' ? 'border-ink bg-ink text-white' : 'border-ink-200 bg-white')}>{t('all')}</Link>
          {CATEGORIES.map((cat) => (
            <Link key={cat.id} to={`/shop?cat=${cat.id}`} className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold', activeCat === cat.id ? 'border-ink bg-ink text-white' : 'border-ink-200 bg-white')}>{pick(cat.name, lang)}</Link>
          ))}
        </nav>
      </header>
      {/* Desktop department bar */}
      <div className="hidden bg-brand text-white md:block">
        <div className="wrap flex items-center gap-6 py-1.5">
          <DeptMenu />
          <nav className="flex items-center gap-1 text-sm font-semibold" aria-label="Main">
            {[['/', t('home')], ['/shop?sort=deal', t('deals')], ['/shop?sort=new', t('newIn')], ['/shop?sort=popular', t('bestsellers')], ['/help', t('help')]].map(([to, l]) => (
              <Link key={to} to={to} className="rounded-lg px-3 py-2 hover:bg-white/10">{l}</Link>
            ))}
          </nav>
          <span className="ms-auto flex items-center gap-2 text-[13px] font-semibold"><Truck size={16} />{t('trust1s', { f: money(c.freeOver, c) })}</span>
        </div>
      </div>
    </>
  );
}

function Footer() {
  const t = useT();
  const c = useCountry();
  const toast = useShop((s) => s.showToast);
  const [email, setEmail] = useState('');
  const trust = [
    [<Truck key="a" />, t('trust1'), t('trust1s', { f: money(c.freeOver, c) })],
    [<RotateCcw key="b" />, t('trust2'), t('trust2s')],
    [<ShieldCheck key="c" />, t('trust3'), t('trust3s')],
    [<Headphones key="d" />, t('trust4'), t('trust4s')],
  ] as const;
  return (
    <footer className="mt-12">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {trust.map(([icon, title, sub]) => (
            <div key={title} className="card flex items-center gap-2.5 p-3 md:gap-3 md:p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand md:h-11 md:w-11 [&>svg]:h-[18px] [&>svg]:w-[18px] md:[&>svg]:h-6 md:[&>svg]:w-6">{icon}</span>
              <span className="min-w-0"><span className="block text-[13px] font-bold leading-tight md:text-sm">{title}</span><span className="block text-[11.5px] leading-snug text-ink-500 md:text-xs">{sub}</span></span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-8 bg-brand text-white">
        <div className="wrap flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between">
          <div><h2 className="text-xl font-extrabold">{t('newsletter')}</h2><p className="text-sm text-white/80">{t('newsletterSub')}</p></div>
          <form className="flex w-full gap-2 md:w-auto" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) { toast(t('subscribed')); setEmail(''); } }}>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder={t('emailPh')} aria-label={t('emailPh')} className="input min-w-0 flex-1 border-0 text-ink md:w-80" />
            <button className="btn-dark shrink-0">{t('subscribe')}</button>
          </form>
        </div>
      </div>
      <div className="bg-white pb-[calc(72px+env(safe-area-inset-bottom,0px))] md:pb-0">
        <div className="wrap grid grid-cols-2 gap-8 py-10 md:grid-cols-5">
          <div className="col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-ink-500">{t('demoNote')}</p>
            <p className="mt-2 text-xs text-ink-500">{t('photos')}</p>
          </div>
          {[
            [t('company'), [[t('about'), '/policies'], [t('careers'), '/help'], [t('admin'), '/admin']]],
            [t('customerService'), [[t('helpCentre'), '/help'], [t('trackOrder'), '/account/orders'], [t('contactUs'), '/help']]],
            [t('policies'), [[t('shipping'), '/policies'], [t('returnsPolicy'), '/policies'], [t('privacyPolicy'), '/policies']]],
          ].map(([title, links]) => (
            <div key={title as string}>
              <h3 className="mb-3 text-sm font-extrabold">{title as string}</h3>
              <ul className="grid gap-2 text-sm text-ink-700">
                {(links as string[][]).map(([l, to]) => <li key={l}><Link to={to} className="hover:text-brand">{l}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="wrap flex flex-col items-center justify-between gap-3 border-t border-ink-200 py-5 text-xs text-ink-500 md:flex-row">
          <span>{t('rights')}</span>
          <div className="flex flex-wrap gap-2">
            {['Visa', 'Mastercard', 'Stripe', 'Cash on delivery'].map((m) => <span key={m} className="rounded-md border border-ink-200 px-2 py-1 font-semibold text-ink-700">{m}</span>)}
          </div>
        </div>
      </div>
    </footer>
  );
}

function TabBar() {
  const t = useT();
  const count = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const items = [
    ['/', <Home key="h" size={22} />, t('home')],
    ['/shop', <Grid2x2 key="g" size={22} />, t('categories')],
    ['/wishlist', <Heart key="w" size={22} />, t('wishlist')],
    ['/cart', <ShoppingBag key="c" size={22} />, t('cart')],
    ['/account', <User key="u" size={22} />, t('account')],
  ] as const;
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 bg-white shadow-[0_-1px_0_#E4E7EC] md:hidden" aria-label="Tabs">
      {items.map(([to, icon, label]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('relative grid min-h-[62px] place-items-center content-center gap-0.5 text-[11px] font-semibold', isActive ? 'text-brand' : 'text-ink-500')}>
          {icon}<span>{label}</span>
          {to === '/cart' && count > 0 && <span className="num absolute start-[calc(50%+6px)] top-2 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-deal px-1 text-[10px] font-extrabold text-white">{count}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

function CountryNotice() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const notice = useShop((s) => s.countryNotice);
  const dismiss = useShop((s) => s.dismissNotice);
  const nav = useNavigate();
  if (!notice) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 md:items-center md:p-4" role="dialog" aria-modal="true" aria-labelledby="cn-title" onClick={dismiss}>
      <div className="safe-bottom w-full max-w-md animate-up rounded-t-3xl bg-white p-6 md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="cn-title" className="text-lg font-extrabold">{t('pricesUpdated', { c: pick(COUNTRIES[notice].name, lang) })}</h2>
          <button onClick={dismiss} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink-100"><X size={18} /></button>
        </div>
        <p className="mt-2 text-ink-500">{t('pricesUpdatedSub')}</p>
        <div className="mt-5 flex gap-2">
          <button className="btn-primary flex-1" onClick={() => { dismiss(); nav('/cart'); }}>{t('reviewCart')}</button>
          <button className="btn-ghost flex-1" onClick={dismiss}>{t('gotIt')}</button>
        </div>
      </div>
    </div>
  );
}

function Toast() {
  const toast = useShop((s) => s.toast);
  const loc = useLocation();
  const raised = (['/cart', '/checkout'].includes(loc.pathname) && useShop.getState().cart.length > 0) || loc.pathname.startsWith('/p/');
  if (!toast) return null;
  return (
    <div role="status" className={cx('fixed left-1/2 z-[60] max-w-[calc(100%-32px)] -translate-x-1/2 animate-up rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-pop md:bottom-6', raised ? 'bottom-24' : 'bottom-20')}>
      {toast}
    </div>
  );
}

export default function StoreLayout() {
  const lang = useShop((s) => s.lang);
  const loc = useLocation();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = 'Tanglo';
  }, [lang]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  const cartCount = useShop((s) => s.cart.length);
  // Pages with their own sticky buy bar hide the tab bar (an empty cart keeps it).
  const hideTabs = (['/cart', '/checkout'].includes(loc.pathname) && cartCount > 0) || loc.pathname.startsWith('/p/');
  return (
    <div className="min-h-screen">
      <Header />
      <main className="min-h-[50vh]"><Outlet /></main>
      <Footer />
      {!hideTabs && <TabBar />}
      <CountryNotice />
      <Toast />
    </div>
  );
}
