import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import { CATEGORIES, PRODUCTS, live } from '../../data/catalog';
import { useT } from '../../lib/i18n';
import { cx, discountPct, money, pick } from '../../lib/format';
import { useCountry, useShop } from '../../store/shop';
import { Empty, ProductCard } from '../components/ui';
import type { Product } from '../../lib/types';

type Sort = 'popular' | 'new' | 'plow' | 'phigh' | 'rating' | 'deal';
const BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))].sort();

export default function Shop() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const stock = useShop((s) => s.stock);
  const c = useCountry();
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat') ?? '';
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const sort = (params.get('sort') as Sort) || 'popular';
  const [max, setMax] = useState(400);
  const [inStock, setInStock] = useState(false);
  const [brands, setBrands] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);

  const setParam = (k: string, v: string) => { const sp = new URLSearchParams(params); if (v) sp.set(k, v); else sp.delete(k); setParams(sp, { replace: true }); };

  const list = useMemo(() => {
    let l: Product[] = live().filter((p) => p.countries.includes(country));
    if (cat) l = l.filter((p) => p.cat === cat);
    if (q) l = l.filter((p) => `${p.name.en} ${p.name.ar} ${p.brand} ${p.cat}`.toLowerCase().includes(q));
    if (inStock) l = l.filter((p) => (stock[p.id]?.[country] ?? 0) > 0);
    if (brands.length) l = l.filter((p) => brands.includes(p.brand));
    l = l.filter((p) => p.price <= max);
    const by: Record<Sort, (a: Product, b: Product) => number> = {
      popular: (a, b) => b.reviews - a.reviews, new: (a, b) => Number(!!b.isNew) - Number(!!a.isNew), plow: (a, b) => a.price - b.price,
      phigh: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating, deal: (a, b) => discountPct(b.price, b.was) - discountPct(a.price, a.was),
    };
    return [...l].sort(by[sort]);
  }, [country, cat, q, inStock, brands, max, sort, stock]);

  const catObj = CATEGORIES.find((x) => x.id === cat);
  const title = q ? `“${params.get('q')}”` : catObj ? pick(catObj.name, lang) : t('allProducts');
  const clear = () => { setMax(400); setInStock(false); setBrands([]); setParams(new URLSearchParams(), { replace: true }); };

  const Filters = (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h3 className="mb-1 text-sm font-extrabold">{t('categories')}</h3>
        {[{ id: '', name: { en: t('all'), ar: t('all') } }, ...CATEGORIES].map((x) => (
          <label key={x.id} className="flex min-h-[34px] cursor-pointer items-center gap-2.5 text-sm">
            <input type="radio" name="cat" checked={cat === x.id} onChange={() => setParam('cat', x.id)} className="h-4 w-4 accent-brand" />
            {pick(x.name, lang)}
          </label>
        ))}
      </div>
      <div className="grid gap-2">
        <h3 className="text-sm font-extrabold">{t('price')}</h3>
        <input type="range" min={50} max={400} step={10} value={max} onChange={(e) => setMax(Number(e.target.value))} className="accent-brand" aria-label={t('price')} />
        <span className="num text-sm text-ink-500">{t('maxPrice', { p: money(max, c) })}</span>
      </div>
      <div className="grid gap-1">
        <h3 className="mb-1 text-sm font-extrabold">{t('brands')}</h3>
        {BRANDS.map((b) => (
          <label key={b} className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" checked={brands.includes(b)} onChange={() => setBrands(brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b])} className="h-4 w-4 rounded accent-brand" />{b}
          </label>
        ))}
      </div>
      <div className="grid gap-1">
        <h3 className="mb-1 text-sm font-extrabold">{t('availability')}</h3>
        <label className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-4 w-4 accent-brand" />{t('inStockOnly')}</label>
      </div>
      <button onClick={clear} className="btn-ghost btn-sm justify-self-start">{t('clear')}</button>
    </div>
  );

  return (
    <div className="wrap">
      <nav className="mt-4 text-xs text-ink-500" aria-label="Breadcrumb"><Link to="/" className="hover:text-brand">{t('home')}</Link> / <span className="text-ink-700">{title}</span></nav>
      {catObj && (
        <div className="relative mt-3 overflow-hidden rounded-3xl bg-ink text-white">
          <img src={catObj.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="relative p-6 md:p-10"><h1 className="font-display text-3xl font-bold md:text-4xl">{pick(catObj.name, lang)}</h1><p className="mt-1 text-white/80">{pick(catObj.blurb, lang)}</p></div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>{!catObj && <h1 className="text-xl font-extrabold">{title}</h1>}<span className="num text-sm text-ink-500">{t('results', { n: list.length })}</span></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setSheet(true)} className="btn-ghost btn-sm lg:hidden"><SlidersHorizontal size={16} />{t('filters')}</button>
          <label className="flex items-center gap-2 text-sm"><span className="hidden text-ink-500 sm:inline">{t('sort')}</span>
            <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="input min-h-[36px] w-auto py-1 text-[13px] font-semibold">
              {(['popular', 'deal', 'new', 'plow', 'phigh', 'rating'] as Sort[]).map((s) => <option key={s} value={s}>{s === 'deal' ? t('deals') : s === 'new' ? t('latest') : t(s)}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="card hidden h-fit p-5 lg:block" aria-label={t('filters')}>{Filters}</aside>
        <section className="min-w-0">
          {list.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <Empty icon={<SearchX />} title={t('noResults')} action={<button className="btn-primary" onClick={clear}>{t('clear')}</button>} />
          )}
        </section>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('filters')} onClick={() => setSheet(false)}>
          <div className="safe-bottom max-h-[85vh] w-full animate-up overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-extrabold">{t('filters')}</h2><button onClick={() => setSheet(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink-100"><X size={20} /></button></div>
            {Filters}
            <button className={cx('btn-primary mt-6 w-full')} onClick={() => setSheet(false)}>{t('showResults', { n: list.length })}</button>
          </div>
        </div>
      )}
    </div>
  );
}
