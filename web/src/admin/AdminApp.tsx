import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Package, Warehouse, Users, LifeBuoy, Wallet, Megaphone, FileText, Globe2, ShieldCheck, Plug, ClipboardList,
  Menu, X, Bell, Search, Store, LogOut, RotateCcw, ChevronDown, KeyRound, Undo2, Truck, BarChart3, MessageSquareQuote,
} from 'lucide-react';
import { useAdmin } from './store';
import { ROLES, type ModuleId, type RoleId } from './data';
import { asset, cx } from '../lib/format';
import { Avatar, btn, inputCls } from './components/kit';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import { Products, Inventory } from './pages/Catalog';
import { Customers, Support } from './pages/People';
import Finance from './pages/Finance';
import { Marketing, Cms } from './pages/Growth';
import { Countries, Roles, Integrations, Scope } from './pages/Settings';
import Returns from './pages/Returns';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import Reviews from './pages/Reviews';
import { useShop } from '../store/shop';

const NAV: { id: ModuleId; label: string; icon: ReactNode; group: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, group: 'Overview' },
  { id: 'orders', label: 'Orders', icon: <ShoppingCart size={18} />, group: 'Commerce' },
  { id: 'returns', label: 'Returns', icon: <Undo2 size={18} />, group: 'Commerce' },
  { id: 'products', label: 'Products', icon: <Package size={18} />, group: 'Catalogue' },
  { id: 'inventory', label: 'Inventory', icon: <Warehouse size={18} />, group: 'Catalogue' },
  { id: 'suppliers', label: 'Suppliers & POs', icon: <Truck size={18} />, group: 'Catalogue' },
  { id: 'customers', label: 'Customers', icon: <Users size={18} />, group: 'Customers' },
  { id: 'support', label: 'Support', icon: <LifeBuoy size={18} />, group: 'Customers' },
  { id: 'reviews', label: 'Reviews', icon: <MessageSquareQuote size={18} />, group: 'Customers' },
  { id: 'finance', label: 'Finance', icon: <Wallet size={18} />, group: 'Business' },
  { id: 'reports', label: 'Reports', icon: <BarChart3 size={18} />, group: 'Business' },
  { id: 'marketing', label: 'Marketing', icon: <Megaphone size={18} />, group: 'Business' },
  { id: 'cms', label: 'Content', icon: <FileText size={18} />, group: 'Business' },
  { id: 'countries', label: 'Countries & tax', icon: <Globe2 size={18} />, group: 'Settings' },
  { id: 'roles', label: 'Roles & security', icon: <ShieldCheck size={18} />, group: 'Settings' },
  { id: 'integrations', label: 'Integrations', icon: <Plug size={18} />, group: 'Settings' },
  { id: 'scope', label: 'Project scope', icon: <ClipboardList size={18} />, group: 'Settings' },
];

function Login() {
  const login = useAdmin((s) => s.login);
  const [role, setRole] = useState<RoleId>('super');
  const [step, setStep] = useState<'creds' | 'mfa'>('creds');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="grid min-h-screen bg-rail lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={asset('images/p10.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <span className="flex items-center gap-2 font-display text-xl font-bold"><span className="h-6 w-6 rounded-[8px_8px_8px_3px] bg-mint" />Tanglo Admin</span>
          <div><h1 className="font-display text-4xl font-bold leading-tight">Run every country, warehouse and order from one place.</h1><p className="mt-3 max-w-md text-white/75">Central business platform for the Tanglo storefront: catalogue, stock, orders, customers, finance and content.</p></div>
          <span className="text-sm text-white/60">Demo environment · sample data only</span>
        </div>
      </div>
      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-pop sm:p-8">
          {step === 'creds' ? (
            <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setStep('mfa'); }}>
              <div><h2 className="font-display text-2xl font-bold">Sign in</h2><p className="mt-1 text-sm text-ink-500">Pick a staff role to see what that person can access.</p></div>
              <div className="grid max-h-[300px] gap-2 overflow-y-auto pe-1">
                {(Object.keys(ROLES) as RoleId[]).map((r) => (
                  <button type="button" key={r} onClick={() => setRole(r)} aria-pressed={role === r} className={cx('flex items-center gap-3 rounded-xl border p-3 text-start', role === r ? 'border-brand bg-brand-50 ring-1 ring-brand' : 'border-ink-200 hover:bg-ink-50')}>
                    <Avatar name={ROLES[r].person} size={36} />
                    <span className="min-w-0"><span className="block text-sm font-bold">{ROLES[r].name} <span className="font-normal text-ink-500">· {ROLES[r].person}</span></span><span className="block truncate text-xs text-ink-500">{ROLES[r].desc}</span></span>
                  </button>
                ))}
              </div>
              <label className="grid gap-1.5 text-xs font-semibold text-ink-500">Work email<input className={inputCls} value={`${ROLES[role].person.split(' ')[0].toLowerCase()}@tanglo.example`} readOnly /></label>
              <label className="grid gap-1.5 text-xs font-semibold text-ink-500">Password<input className={inputCls} type="password" value="demo-password" readOnly /></label>
              <button className={btn.primary}>Continue</button>
              <Link to="/" className="text-center text-sm font-semibold text-brand">← Back to storefront</Link>
            </form>
          ) : (
            <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (code.trim() === '123456') login(role); else setErr('That code did not match. In this demo the code is 123456.'); }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand"><KeyRound /></span>
              <div><h2 className="font-display text-2xl font-bold">Two-factor check</h2><p className="mt-1 text-sm text-ink-500">Enter the 6-digit code from your authenticator app. For this demo, use <strong className="num text-ink">123456</strong>.</p></div>
              <input className={cx(inputCls, 'num text-center text-2xl tracking-[.4em]')} inputMode="numeric" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} aria-label="Verification code" placeholder="000000" />
              {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{err}</p>}
              <button className={btn.primary}>Verify and sign in</button>
              <button type="button" className={btn.ghost} onClick={() => { setStep('creds'); setErr(''); }}>Back</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const role = useAdmin((s) => s.role);
  const orders = useAdmin((s) => s.orders);
  const tickets = useAdmin((s) => s.tickets);
  const returns = useAdmin((s) => s.returns);
  useAdmin((s) => s.catalogVersion);
  const pendingReviews = useShop((s) => s.reviews.filter((r) => !r.approved && !r.rejected).length);
  const allowed = NAV.filter((n) => ROLES[role].modules.includes(n.id));
  const groups = [...new Set(allowed.map((n) => n.group))];
  const badge: Partial<Record<ModuleId, number>> = {
    orders: orders.filter((o) => !o.cancelled && (o.payState === 'Failed' || o.step <= 1)).length,
    returns: returns.filter((r) => r.status === 'Requested').length,
    support: tickets.filter((t) => t.status === 'Open').length,
    reviews: pendingReviews,
  };
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-rail px-3 py-5 text-rail-ink">
      <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2 px-2 font-display text-lg font-bold text-white"><span className="h-6 w-6 rounded-[8px_8px_8px_3px] bg-mint" />Tanglo Admin</Link>
      <nav className="grid gap-4" aria-label="Modules">
        {groups.map((g) => (
          <div key={g} className="grid gap-0.5">
            <span className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-rail-mute">{g}</span>
            {allowed.filter((n) => n.group === g).map((n) => (
              <NavLink key={n.id} to={n.id === 'dashboard' ? '/admin' : `/admin/${n.id}`} end={n.id === 'dashboard'} onClick={onNavigate}
                className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold', isActive ? 'bg-rail-2 text-white shadow-[inset_3px_0_0_#4FB89A]' : 'hover:bg-rail-2/60')}>
                {n.icon}<span className="flex-1">{n.label}</span>
                {!!badge[n.id] && <span className={cx('num rounded-full px-2 text-[11px] font-bold', n.id === 'orders' || n.id === 'returns' ? 'bg-deal text-white' : 'bg-white/15')}>{badge[n.id]}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-auto rounded-xl bg-rail-2 p-3 text-xs text-rail-mute">Demo environment. Changes reset when you reload or press Reset demo.</div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const role = useAdmin((s) => s.role);
  const filter = useAdmin((s) => s.countryFilter);
  const setFilter = useAdmin((s) => s.setCountryFilter);
  const logout = useAdmin((s) => s.logout);
  const reset = useAdmin((s) => s.reset);
  const orders = useAdmin((s) => s.orders);
  const failed = useAdmin((s) => s.failed);
  const returns = useAdmin((s) => s.returns);
  const tickets = useAdmin((s) => s.tickets);
  useAdmin((s) => s.catalogVersion);
  const allReviews = useShop((s) => s.reviews);
  const pendingReviews = allReviews.filter((r) => !r.approved && !r.rejected);
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState<'bell' | 'user' | null>(null);
  const mods = ROLES[role].modules;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(null); }; document.addEventListener('mousedown', c); return () => document.removeEventListener('mousedown', c); }, []);
  const alerts = [
    ...orders.filter((o) => o.payState === 'Failed').map((o) => ({ m: 'orders' as ModuleId, tone: 'bad', text: `Payment failed · ${o.no}`, to: `/admin/orders/${o.no}` })),
    ...orders.filter((o) => o.fromStorefront).map((o) => ({ m: 'orders' as ModuleId, tone: 'info', text: `New storefront order · ${o.no}`, to: `/admin/orders/${o.no}` })),
    ...returns.filter((r) => r.status === 'Requested').map((r) => ({ m: 'returns' as ModuleId, tone: 'warn', text: `Return requested · ${r.orderNo}`, to: `/admin/returns?id=${r.id}` })),
    ...tickets.filter((t) => t.fromStorefront && t.status === 'Open').map((t) => ({ m: 'support' as ModuleId, tone: 'info', text: `New ticket · ${t.subject}`, to: `/admin/support?id=${t.id}` })),
    ...(pendingReviews.length ? [{ m: 'reviews' as ModuleId, tone: 'warn', text: `${pendingReviews.length} review${pendingReviews.length > 1 ? 's' : ''} awaiting moderation`, to: '/admin/reviews' }] : []),
    ...failed.filter((f) => f.state !== 'Resolved').map((f) => ({ m: 'integrations' as ModuleId, tone: 'bad', text: `${f.system}: ${f.error}`, to: '/admin/integrations' })),
  ].filter((a) => mods.includes(a.m));
  const search = (e: React.FormEvent) => { e.preventDefault(); const o = orders.find((x) => x.no.endsWith(q.trim()) && q.trim()); setSearchOpen(false); if (o) nav(`/admin/orders/${o.no}`); else nav(`/admin/orders?q=${encodeURIComponent(q)}`); };
  const locked = !!ROLES[role].country;
  return (
    <header className="sticky top-0 z-30 flex items-center gap-1.5 border-b border-ink-200 bg-white px-3 py-2.5 shadow-[0_-150px_0_0_#fff] sm:px-5" ref={ref}>
      <button onClick={onMenu} className="-ms-1 grid h-10 w-9 shrink-0 place-items-center rounded-xl hover:bg-ink-100 lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
      <Link to="/admin" className="flex shrink-0 items-center gap-1.5 font-display text-[16px] font-bold lg:hidden"><span className="h-5 w-5 rounded-[7px_7px_7px_3px] bg-mint" />Tanglo</Link>
      {mods.includes('orders') && <form className="relative hidden min-w-0 flex-1 md:block md:max-w-md" onSubmit={search}>
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders, e.g. 000145" className={cx(inputCls, 'bg-ink-50 ps-9')} aria-label="Search orders" />
      </form>}
      {searchOpen && (
        <form className="absolute inset-x-0 top-full flex gap-2 border-b border-ink-200 bg-white p-3 shadow-card md:hidden" onSubmit={search}>
          <div className="relative flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, e.g. 000145" className={cx(inputCls, 'bg-ink-50 ps-9')} aria-label="Search orders" /></div>
          <button className={btn.primary}>Go</button>
        </form>
      )}
      <div className="ms-auto flex items-center gap-1">
        {mods.includes('orders') && <button onClick={() => setSearchOpen(!searchOpen)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-ink-100 md:hidden" aria-label="Search orders" aria-expanded={searchOpen}><Search size={19} /></button>}
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} disabled={locked} aria-label="Country filter" className="min-h-[40px] w-[84px] rounded-xl border border-ink-200 bg-white px-1.5 text-[13px] font-semibold disabled:bg-ink-50 sm:w-auto sm:px-2 sm:text-sm">
          <option value="ALL">🌐 All</option><option value="AE">🇦🇪 UAE</option><option value="SA">🇸🇦 KSA</option><option value="IN">🇮🇳 India</option>
        </select>
        <Link to="/" className="hidden h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-ink-100 sm:flex"><Store size={17} />View store</Link>
        <div className="relative">
          <button onClick={() => setMenu(menu === 'bell' ? null : 'bell')} className="relative grid h-10 w-10 place-items-center rounded-xl hover:bg-ink-100" aria-label="Notifications" aria-expanded={menu === 'bell'}>
            <Bell size={19} />{alerts.length > 0 && <span className="num absolute end-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal px-1 text-[10px] font-bold text-white">{alerts.length}</span>}
          </button>
          {menu === 'bell' && (
            <div className="absolute end-0 top-12 w-80 max-w-[calc(100vw-24px)] animate-up rounded-2xl border border-ink-200 bg-white p-2 shadow-pop">
              <p className="px-2 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-500">Needs attention</p>
              <div className="max-h-[60vh] overflow-y-auto">{alerts.length ? alerts.map((a, i) => <Link key={i} to={a.to} onClick={() => setMenu(null)} className="flex items-start gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-ink-50"><span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', a.tone === 'bad' ? 'bg-deal' : a.tone === 'warn' ? 'bg-amber-500' : 'bg-brand')} />{a.text}</Link>) : <p className="px-2 py-3 text-sm text-ink-500">All clear.</p>}</div>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setMenu(menu === 'user' ? null : 'user')} className="flex items-center gap-2 rounded-xl p-1 pe-2 hover:bg-ink-100" aria-expanded={menu === 'user'}>
            <Avatar name={ROLES[role].person} size={32} />
            <span className="hidden text-start leading-tight sm:block"><span className="block text-[13px] font-bold">{ROLES[role].person}</span><span className="block text-[11px] text-ink-500">{ROLES[role].name}</span></span>
            <ChevronDown size={15} className="hidden sm:block" />
          </button>
          {menu === 'user' && (
            <div className="absolute end-0 top-12 w-60 animate-up rounded-2xl border border-ink-200 bg-white p-2 shadow-pop">
              <Link to="/" className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-ink-50 sm:hidden"><Store size={16} />View store</Link>
              <button onClick={() => { reset(); setMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-ink-50"><RotateCcw size={16} />Reset demo data</button>
              <button onClick={() => { logout(); nav('/admin'); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-deal hover:bg-red-50"><LogOut size={16} />Switch role / sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function Guard({ id, children }: { id: ModuleId; children: ReactNode }) {
  const role = useAdmin((s) => s.role);
  const mods = ROLES[role].modules;
  if (!mods.includes(id)) return <Navigate to={mods[0] === 'dashboard' ? '/admin' : `/admin/${mods[0]}`} replace />;
  return <>{children}</>;
}

export default function AdminApp() {
  const authed = useAdmin((s) => s.authed);
  const toast = useAdmin((s) => s.toast);
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  useEffect(() => { document.documentElement.dir = 'ltr'; document.documentElement.lang = 'en'; document.title = 'Tanglo Admin'; }, []);
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [loc.pathname]);
  if (!authed) return <Login />;
  return (
    <div className="min-h-screen bg-ink-50 lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block"><Sidebar /></aside>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-rail/60" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 w-[280px] max-w-[85vw] animate-up shadow-pop">
            <button onClick={() => setDrawer(false)} className="absolute end-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white" aria-label="Close menu"><X size={18} /></button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}
      <div className="min-w-0">
        <TopBar onMenu={() => setDrawer(true)} />
        <main className="p-3 sm:p-6">
          <Routes>
            <Route index element={<Guard id="dashboard"><Dashboard /></Guard>} />
            <Route path="orders" element={<Guard id="orders"><Orders /></Guard>} />
            <Route path="orders/:no" element={<Guard id="orders"><Orders /></Guard>} />
            <Route path="returns" element={<Guard id="returns"><Returns /></Guard>} />
            <Route path="suppliers" element={<Guard id="suppliers"><Suppliers /></Guard>} />
            <Route path="reports" element={<Guard id="reports"><Reports /></Guard>} />
            <Route path="reviews" element={<Guard id="reviews"><Reviews /></Guard>} />
            <Route path="products" element={<Guard id="products"><Products /></Guard>} />
            <Route path="inventory" element={<Guard id="inventory"><Inventory /></Guard>} />
            <Route path="customers" element={<Guard id="customers"><Customers /></Guard>} />
            <Route path="support" element={<Guard id="support"><Support /></Guard>} />
            <Route path="finance" element={<Guard id="finance"><Finance /></Guard>} />
            <Route path="marketing" element={<Guard id="marketing"><Marketing /></Guard>} />
            <Route path="cms" element={<Guard id="cms"><Cms /></Guard>} />
            <Route path="countries" element={<Guard id="countries"><Countries /></Guard>} />
            <Route path="roles" element={<Guard id="roles"><Roles /></Guard>} />
            <Route path="integrations" element={<Guard id="integrations"><Integrations /></Guard>} />
            <Route path="scope" element={<Guard id="scope"><Scope /></Guard>} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-[60] max-w-[calc(100%-32px)] -translate-x-1/2 animate-up rounded-xl bg-rail px-4 py-3 text-sm font-semibold text-white shadow-pop">{toast}</div>}
    </div>
  );
}
