import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Minus, Plus, Star, Truck } from 'lucide-react';
import type { Product } from '../../lib/types';
import { cx, discountPct, money, pick } from '../../lib/format';
import { useT } from '../../lib/i18n';
import { useCountry, useShop } from '../../store/shop';
import { CATEGORIES, unitAed } from '../../data/catalog';

export function Price({ aed, className }: { aed: number; className?: string }) {
  const c = useCountry();
  return <span className={cx('num', className)}>{money(aed, c)}</span>;
}

export function Stars({ value, size = 14, count }: { value: number; size?: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${value} out of 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-ink-200 text-ink-200'} />
        ))}
      </span>
      {count !== undefined && <span className="num text-xs text-ink-500">({count})</span>}
    </span>
  );
}

export function SectionHeader({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="sec-title">{title}</h2>
        {children}
      </div>
      {action}
    </div>
  );
}

export function useCountdown(seconds: number) {
  const [end] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = Math.max(0, end - now);
  return [Math.floor(ms / 3.6e6), Math.floor((ms % 3.6e6) / 6e4), Math.floor((ms % 6e4) / 1000)];
}

export function Countdown({ seconds }: { seconds: number }) {
  const parts = useCountdown(seconds);
  return (
    <span className="num inline-flex items-center gap-1" role="timer">
      {parts.map((n, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="grid h-7 min-w-[30px] place-items-center rounded-md bg-deal px-1 text-[13px] font-extrabold text-white">{String(n).padStart(2, '0')}</span>
          {i < 2 && <span className="font-bold text-deal">:</span>}
        </span>
      ))}
    </span>
  );
}

export function QtyStepper({ value, onChange, size = 'md' }: { value: number; onChange: (n: number) => void; size?: 'sm' | 'md' }) {
  const h = size === 'sm' ? 'h-9' : 'h-11';
  return (
    <div className={cx('inline-flex items-center overflow-hidden rounded-xl border border-ink-200 bg-white', h)} role="group" aria-label="Quantity">
      <button className="grid h-full w-10 place-items-center hover:bg-ink-50" onClick={() => onChange(value - 1)} aria-label="Decrease"><Minus size={16} /></button>
      <span className="num min-w-[28px] text-center font-bold">{value}</span>
      <button className="grid h-full w-10 place-items-center hover:bg-ink-50" onClick={() => onChange(value + 1)} aria-label="Increase"><Plus size={16} /></button>
    </div>
  );
}

export function useAddToCart() {
  const add = useShop((s) => s.addToCart);
  const toast = useShop((s) => s.showToast);
  const t = useT();
  return (id: string, variant = 0, qty = 1) => {
    const r = add(id, variant, qty);
    toast(r === 'ok' ? t('added') : r === 'exceeds' ? t('exceeds') : t('outStock'));
    return r;
  };
}

export function WishButton({ id, className }: { id: string; className?: string }) {
  const on = useShop((s) => s.wishlist.includes(id));
  const toggle = useShop((s) => s.toggleWish);
  const toast = useShop((s) => s.showToast);
  const t = useT();
  return (
    <button
      aria-pressed={on}
      aria-label={t('wishlist')}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toast(toggle(id) ? t('wishAdded') : t('wishRemoved')); }}
      className={cx('grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-card transition hover:scale-105', on ? 'text-deal' : 'text-ink', className)}
    >
      <Heart size={17} className={on ? 'fill-deal' : ''} />
    </button>
  );
}

export function ProductCard({ p, deal = false, className }: { p: Product; deal?: boolean; className?: string }) {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const stock = useShop((s) => s.stock[p.id]?.[country] ?? 0);
  const c = useCountry();
  const addToCart = useAddToCart();
  const available = p.countries.includes(country) && stock > 0;
  const unit = unitAed(p, country);
  const d = discountPct(unit, p.was);
  const cat = CATEGORIES.find((x) => x.id === p.cat);
  return (
    <article className={cx('group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-ink-200/70 bg-white transition hover:shadow-pop', className)}>
      <Link to={`/p/${p.id}`} className="relative block aspect-square overflow-hidden bg-ink-100">
        <img src={p.image} alt={pick(p.name, lang)} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {d > 0 && <span className="num absolute start-2 top-2 rounded-md bg-deal px-1.5 py-0.5 text-[11px] font-extrabold text-white">-{d}%</span>}
        {p.isNew && <span className="absolute bottom-2 start-2 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">{t('newTag')}</span>}
        {!available && <span className="absolute inset-x-0 bottom-0 truncate bg-white/90 px-2 py-1.5 text-center text-[11px] font-bold text-ink-500">{p.countries.includes(country) ? t('soldOut') : t('notSold')}</span>}
      </Link>
      <WishButton id={p.id} className="absolute end-2 top-2" />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">{pick(cat?.name, lang)}</span>
        <Link to={`/p/${p.id}`} className="clamp-2 min-h-[2.6em] text-[13.5px] font-semibold leading-snug hover:text-brand">{pick(p.name, lang)}</Link>
        <Stars value={p.rating} size={12} count={p.reviews} />
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <Price aed={unit} className={cx('block text-[15px] font-extrabold', d > 0 ? 'text-deal' : '')} />
            {d > 0 && <Price aed={p.was} className="block text-[11px] text-ink-500 line-through" />}
          </div>
          <button
            onClick={() => addToCart(p.id)}
            disabled={!available}
            aria-label={t('addToCart')}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-600 disabled:bg-ink-200 disabled:text-ink-500"
          >
            <Plus size={18} />
          </button>
        </div>
        <div className="flex min-h-[20px] flex-wrap items-center gap-1.5">
          {available && p.express && <span className="chip bg-brand-50 text-brand"><Truck size={12} />{t('express')}</span>}
          {available && unit >= c.freeOver && <span className="text-[11px] font-bold text-ok">{t('freeDelivery')}</span>}
        </div>
        {deal && (
          <div className="pt-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-deal" style={{ width: `${Math.min(100, (p.sold / p.dealCap) * 100)}%` }} /></div>
            <div className="num mt-1 text-[11px] text-ink-500">{t('soldOf', { a: p.sold, b: p.dealCap })}</div>
          </div>
        )}
      </div>
    </article>
  );
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="card mx-auto my-8 grid max-w-lg justify-items-center gap-3 p-8 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-ink-100 text-ink-500">{icon}</div>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {sub && <p className="text-ink-500">{sub}</p>}
      {action}
    </div>
  );
}
