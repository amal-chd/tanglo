import { Fragment, useState, type MouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, ChevronDown, Headphones, PackageX, RotateCcw, ShieldCheck, Truck, Clock, Star, PenLine } from 'lucide-react';
import { CATEGORIES, live, productById, unitAed } from '../../data/catalog';
import { useT } from '../../lib/i18n';
import { cx, discountPct, money, pick } from '../../lib/format';
import { useCountry, useShop } from '../../store/shop';
import { Empty, Price, ProductCard, QtyStepper, SectionHeader, Stars, WishButton, useAddToCart } from '../components/ui';

const VIEWS = [
  { scale: 1, origin: '50% 50%' },
  { scale: 1.6, origin: '50% 40%' },
  { scale: 1.35, origin: '30% 70%' },
  { scale: 1.8, origin: '70% 30%' },
];

function Accordion({ title, children, open: initial = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="border-b border-ink-200 last:border-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 py-3.5 text-start text-sm font-bold">
        {title}<ChevronDown size={18} className={cx('shrink-0 transition', open && 'rotate-180')} />
      </button>
      {open && <div className="pb-4 text-sm leading-relaxed text-ink-700">{children}</div>}
    </div>
  );
}

export default function Product() {
  const { id = '' } = useParams();
  const p = productById(id);
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const stock = useShop((s) => s.stock[id]?.[country] ?? 0);
  const c = useCountry();
  const addToCart = useAddToCart();
  const nav = useNavigate();
  const [view, setView] = useState(0);
  const [variant, setVariant] = useState(0);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState<string | null>(null);
  const allReviews = useShop((s) => s.reviews);
  const submitReview = useShop((s) => s.submitReview);
  const toast = useShop((s) => s.showToast);
  const form = useShop((s) => s.form);
  const [writing, setWriting] = useState(false);
  const [rv, setRv] = useState({ stars: 5, title: '', text: '' });

  if (!p) return <div className="wrap"><Empty icon={<PackageX />} title="Product not found" action={<Link to="/shop" className="btn-primary">{t('continue')}</Link>} /></div>;

  const available = p.countries.includes(country) && stock > 0;
  const unit = unitAed(p, country);
  const d = discountPct(unit, p.was);
  const cat = CATEGORIES.find((x) => x.id === p.cat)!;
  const reviews = allReviews.filter((r) => r.productId === p.id && r.approved);
  const sendReview = () => {
    if (!rv.title.trim() || !rv.text.trim()) return;
    const name = form.name.split(' ')[0] + ' ' + (form.name.split(' ')[1]?.[0] ?? '') + '.';
    submitReview({ productId: p.id, stars: rv.stars, author: { en: name, ar: name }, title: { en: rv.title.trim(), ar: rv.title.trim() }, text: { en: rv.text.trim(), ar: rv.text.trim() } });
    setWriting(false); setRv({ stars: 5, title: '', text: '' });
    toast(t('reviewThanks'));
  };
  const related = live().filter((x) => x.id !== p.id && (x.cat === p.cat || x.brand === p.brand) && x.countries.includes(country)).concat(live().filter((x) => x.id !== p.id && x.cat !== p.cat)).slice(0, 6);
  const dist = [0.72, 0.18, 0.06, 0.03, 0.01].map((f, i) => Math.round(p.reviews * (p.rating >= 4.5 ? f : [0.55, 0.25, 0.1, 0.06, 0.04][i])));
  const eta = new Date(Date.now() + (p.express ? 1 : 3) * 864e5).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const add = () => addToCart(p.id, variant, qty);
  const buyNow = () => { if (add() === 'ok') nav('/checkout'); };
  const v = VIEWS[view];

  return (
    <div className="wrap">
      <nav className="mt-4 truncate text-xs text-ink-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand">{t('home')}</Link> / <Link to={`/shop?cat=${p.cat}`} className="hover:text-brand">{pick(cat.name, lang)}</Link> / <span className="text-ink-700">{pick(p.name, lang)}</span>
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        {/* Gallery */}
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-3xl border border-ink-200 bg-white">
            <div className="aspect-square cursor-zoom-in overflow-hidden" onMouseMove={onMove} onMouseLeave={() => setZoom(null)}>
              <img src={p.image} alt={pick(p.name, lang)} className="h-full w-full object-cover transition-transform duration-200"
                style={{ transform: `scale(${zoom ? Math.max(v.scale, 1.8) : v.scale})`, transformOrigin: zoom ?? v.origin }} />
            </div>
            {d > 0 && <span className="num absolute start-4 top-4 rounded-lg bg-deal px-2 py-1 text-sm font-extrabold text-white">-{d}%</span>}
            <WishButton id={p.id} className="absolute end-4 top-4 h-11 w-11" />
          </div>
          <div className="mt-3 flex gap-2">
            {VIEWS.map((x, i) => (
              <button key={i} onClick={() => setView(i)} aria-label={`View ${i + 1}`} aria-pressed={view === i} className={cx('h-16 w-16 overflow-hidden rounded-xl border-2 bg-white sm:h-20 sm:w-20', view === i ? 'border-ink' : 'border-ink-200')}>
                <img src={p.image} alt="" className="h-full w-full object-cover" style={{ transform: `scale(${x.scale})`, transformOrigin: x.origin }} />
              </button>
            ))}
          </div>
        </div>

        {/* Buy box */}
        <div className="grid content-start gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
            <span className="font-bold uppercase tracking-wide text-brand">{p.brand}</span><span>·</span><span>{t('sku')} <span className="num">{p.sku}</span></span>
          </div>
          <h1 className="text-2xl font-extrabold leading-tight md:text-3xl">{pick(p.name, lang)}</h1>
          <a href="#reviews" className="flex items-center gap-2 text-sm"><Stars value={p.rating} /><span className="num font-bold">{p.rating}</span><span className="text-brand">({p.reviews} {t('ratings')})</span></a>
          <div className="flex flex-wrap items-baseline gap-3">
            <Price aed={unit} className={cx('text-3xl font-extrabold', d > 0 && 'text-deal')} />
            {p.was > 0 && <Price aed={p.was} className="text-base text-ink-500 line-through" />}
          </div>
          {d > 0 && <span className="w-fit rounded-md bg-ok-50 px-2 py-1 text-sm font-bold text-ok">{t('youSave', { a: money(p.was - unit, c), p: d })}</span>}
          <p className="-mt-2 text-xs text-ink-500">{t('taxNote', { t: pick(c.taxName, lang) })}</p>
          <p className="text-[15px] leading-relaxed text-ink-700">{pick(p.desc, lang)}</p>

          <div>
            <div className="mb-2 text-sm text-ink-500">{t('color')}: <strong className="text-ink">{pick(p.variants[variant].label, lang)}</strong></div>
            <div className="flex flex-wrap gap-2">
              {p.variants.map((x, i) => (
                <button key={i} onClick={() => setVariant(i)} aria-pressed={variant === i} className={cx('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold', variant === i ? 'border-ink ring-1 ring-ink' : 'border-ink-200 hover:border-ink-300')}>
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: x.swatch }} />{pick(x.label, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="text-sm font-bold">
            {!available ? <span className="text-deal">{t('outStock')}</span> : stock <= 3 ? <span className="text-warn">{t('onlyLeft', { n: stock })}</span> : <span className="text-ok">● {t('inStock')}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(10, n)))} />
            <button className="btn-primary flex-1" onClick={add} disabled={!available}>{t('addToCart')}</button>
          </div>
          <button className="btn-ghost" onClick={buyNow} disabled={!available}>{t('buyNow')}</button>

          {available && (
            <p className="flex items-center gap-2 rounded-xl bg-ok-50 px-3 py-2.5 text-sm text-ok"><Clock size={16} />{t('orderBy', { d: eta })}</p>
          )}

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-ink-200 bg-white p-3 text-[13px]">
            {[
              [<Truck key="1" size={18} />, t('trust1'), t('trust1s', { f: money(c.freeOver, c) })],
              [<RotateCcw key="2" size={18} />, t('trust2'), t('trust2s')],
              [<ShieldCheck key="3" size={18} />, t('trust3'), t('trust3s')],
              [<Headphones key="4" size={18} />, t('trust4'), t('trust4s')],
            ].map(([icon, a, b], i) => (
              <div key={i} className="flex items-start gap-2 p-1.5"><span className="mt-0.5 text-brand">{icon}</span><span><span className="block font-bold">{a}</span><span className="block text-xs text-ink-500">{b}</span></span></div>
            ))}
          </div>
        </div>
      </div>

      {/* Details, reviews, FAQ */}
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="mb-3 text-base font-extrabold">{t('description')}</h2>
          <ul className="grid list-disc gap-1.5 ps-5 text-sm leading-relaxed text-ink-700">{(p.bullets[lang] ?? p.bullets.en).map((b) => <li key={b}>{b}</li>)}</ul>
          <div className="mt-4">
            <Accordion title={t('specs')} open>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                {p.specs.map((s) => <Fragment key={s.k.en}><dt className="text-ink-500">{pick(s.k, lang)}</dt><dd className="font-semibold">{pick(s.v, lang)}</dd></Fragment>)}
              </dl>
            </Accordion>
            <Accordion title={t('inBox')}>{t('inBoxText')}</Accordion>
          </div>
        </section>

        <section id="reviews" className="card p-5">
          <h2 className="mb-3 text-base font-extrabold">{t('customerReviews')}</h2>
          <div className="flex items-center gap-4">
            <span className="num text-4xl font-extrabold">{p.rating}</span>
            <div><Stars value={p.rating} size={16} /><p className="num text-xs text-ink-500">{t('basedOn', { n: p.reviews })}</p></div>
          </div>
          <div className="mt-3 grid gap-1.5">
            {dist.map((n, i) => (
              <div key={i} className="num flex items-center gap-2 text-xs">
                <span className="w-3">{5 - i}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(n / Math.max(1, p.reviews)) * 100}%` }} /></div>
                <span className="w-8 text-end text-ink-500">{n}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3">
            {reviews.length ? reviews.map((r, i) => (
              <div key={i} className="border-t border-ink-100 pt-3">
                <div className="flex items-center justify-between gap-2"><Stars value={r.stars} size={12} /><span className="num text-xs text-ink-500">{r.date}</span></div>
                <p className="mt-1 text-sm font-bold">{pick(r.title, lang)}</p>
                <p className="text-sm text-ink-700">{pick(r.text, lang)}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">{pick(r.author, lang)} · <BadgeCheck size={13} className="text-ok" />{t('verified')}</p>
              </div>
            )) : <p className="border-t border-ink-100 pt-3 text-sm text-ink-500">{t('moderated')}</p>}
          </div>
          {writing ? (
            <form className="mt-4 grid gap-2.5 border-t border-ink-100 pt-4" onSubmit={(e) => { e.preventDefault(); sendReview(); }}>
              <div className="flex gap-1" role="radiogroup" aria-label={t('yourRating')}>
                {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rv.stars === n} aria-label={`${n}`} onClick={() => setRv({ ...rv, stars: n })} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-ink-50"><Star size={22} className={n <= rv.stars ? 'fill-amber-400 text-amber-400' : 'fill-ink-200 text-ink-200'} /></button>)}
              </div>
              <input className="input" required value={rv.title} onChange={(e) => setRv({ ...rv, title: e.target.value })} placeholder={t('reviewTitlePh')} aria-label={t('reviewTitlePh')} />
              <textarea className="input min-h-[90px] py-3" required value={rv.text} onChange={(e) => setRv({ ...rv, text: e.target.value })} placeholder={t('reviewTextPh')} aria-label={t('reviewTextPh')} />
              <div className="flex gap-2"><button className="btn-primary btn-sm flex-1">{t('submitReview')}</button><button type="button" className="btn-ghost btn-sm" onClick={() => setWriting(false)}>{t('cancel')}</button></div>
              <p className="text-xs text-ink-500">{t('moderated')}</p>
            </form>
          ) : <button className="btn-ghost btn-sm mt-4 w-full" onClick={() => setWriting(true)}><PenLine size={15} />{t('writeReview')}</button>}
        </section>

        <section className="card p-5">
          <h2 className="mb-1 text-base font-extrabold">{t('faq')}</h2>
          <Accordion title={t('faqQ1')} open>{t('faqA1', { d: pick(c.delivery.standard, lang) })}</Accordion>
          <Accordion title={t('faqQ2')}>{t('faqA2')}</Accordion>
          <Accordion title={t('faqQ3')}>{t('faqA3', { m: money(1500, c) })}</Accordion>
        </section>
      </div>

      <section className="mt-10">
        <SectionHeader title={t('related')} />
        <div className="snap-row">{related.map((x) => <ProductCard key={x.id} p={x} className="w-[168px] sm:w-[200px] lg:w-[calc((100%-60px)/6)]" />)}</div>
      </section>

      {/* Phone buy bar */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 bg-white px-4 py-2.5 shadow-[0_-1px_0_#E4E7EC] md:hidden">
        <div className="min-w-0"><span className="block text-[11px] text-ink-500">{t('total')}</span><Price aed={unit * qty} className="block text-lg font-extrabold" /></div>
        <button className="btn-primary flex-1" onClick={add} disabled={!available}>{t('addToCart')}</button>
      </div>
    </div>
  );
}
