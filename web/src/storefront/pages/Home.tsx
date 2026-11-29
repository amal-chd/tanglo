import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { CATEGORIES, live, productById } from '../../data/catalog';
import { useT, type TKey } from '../../lib/i18n';
import { asset, cx, discountPct, pick } from '../../lib/format';
import { useShop } from '../../store/shop';
import { Countdown, Price, ProductCard, SectionHeader, Stars, useAddToCart } from '../components/ui';

function Hero() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const all = useShop((s) => s.banners);
  // Banners are managed in Admin → Content: only live ones for this market are shown.
  const slides = all.filter((b) => b.status === 'Live' && b.countries.includes(country));
  const [i, setI] = useState(0);
  const n = Math.max(1, slides.length);
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % n), 6000); return () => clearInterval(id); }, [n]);
  const s = slides[i % n];
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const Prev = lang === 'ar' ? ChevronRight : ChevronLeft;
  const Next = lang === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <section className="wrap mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]" aria-roledescription="carousel" aria-label="Offers">
      {s ? (
      <div className={cx('relative overflow-hidden rounded-3xl transition-colors duration-500', s.dark ? 'text-white' : 'text-ink')} style={{ background: s.bg }}>
        <div className="grid min-h-[280px] items-center gap-4 p-6 pb-12 sm:min-h-[340px] sm:grid-cols-[1.1fr_1fr] sm:px-16 sm:py-10 sm:pb-12">
          <div key={s.id} className="relative z-10 grid animate-up gap-3">
            <span className={cx('text-xs font-bold uppercase tracking-[.18em]', s.dark ? 'text-white/70' : 'text-brand')}>{pick(s.kicker, lang)}</span>
            <h1 className="font-display text-3xl font-bold leading-[1.05] sm:text-5xl">{pick(s.title, lang)}</h1>
            <p className={cx('max-w-sm text-sm sm:text-base', s.dark ? 'text-white/80' : 'text-ink-700')}>{pick(s.sub, lang)}</p>
            <div className="pt-2"><Link to={s.to} className={cx('btn', s.dark ? 'bg-white text-ink hover:bg-ink-100' : 'bg-brand text-white hover:bg-brand-600')}>{t('shopNow')}{lang === 'ar' ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</Link></div>
          </div>
          <div className="pointer-events-none absolute inset-y-0 end-0 w-[42%] sm:pointer-events-auto sm:relative sm:inset-auto sm:w-auto">
            <img key={s.image} src={s.image} alt="" className="h-full w-full animate-up object-cover opacity-30 [mask-image:linear-gradient(to_left,#000_55%,transparent)] rtl:[mask-image:linear-gradient(to_right,#000_55%,transparent)] sm:max-h-[300px] sm:rounded-2xl sm:opacity-100 sm:[mask-image:none] sm:rtl:[mask-image:none]" />
          </div>
        </div>
        {n > 1 && <>
          <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute start-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-card sm:grid"><Prev size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next slide" className="absolute end-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-card sm:grid"><Next size={20} /></button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
            {slides.map((b, j) => <button key={b.id} onClick={() => setI(j)} aria-label={`Slide ${j + 1}`} aria-current={j === i % n} className={cx('h-2 rounded-full transition-all', j === i % n ? 'w-6 bg-current' : 'w-2 bg-current opacity-40')} />)}
          </div>
        </>}
      </div>
      ) : <div className="grid min-h-[200px] place-items-center rounded-3xl bg-brand-50 text-brand"><Link to="/shop" className="btn-primary">{t('shopNow')}</Link></div>}
      <div className="hidden gap-4 lg:grid">
        {[productById('p4')!, productById('p12')!].map((p, k) => (
          <Link key={p.id} to={`/p/${p.id}`} className={cx('group relative flex items-center overflow-hidden rounded-3xl p-6 text-white', k === 0 ? 'bg-[#4C1D95]' : 'bg-deal')}>
            <div className="relative z-10 max-w-[55%]">
              <span className="text-xs font-bold uppercase tracking-wider text-white/75">{k === 0 ? t('promoB') : t('promoA')}</span>
              <h3 className="mt-1 text-xl font-extrabold leading-tight">{pick(p.name, lang)}</h3>
              <p className="mt-2 text-sm text-white/85">-{discountPct(p.price, p.was)}% · <Price aed={p.price} className="font-bold" /></p>
            </div>
            <img src={p.image} alt="" className="absolute inset-y-0 end-0 h-full w-[45%] object-cover transition duration-500 group-hover:scale-105" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function CategoryStrip() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  return (
    <section className="wrap mt-8">
      <SectionHeader title={t('shopByCategory')} action={<Link to="/shop" className="text-sm font-bold text-brand">{t('seeAll')}</Link>} />
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:px-0 md:pb-0">
        {CATEGORIES.map((c) => (
          <Link key={c.id} to={`/shop?cat=${c.id}`} className="group relative block aspect-[4/5] w-[42vw] max-w-[180px] shrink-0 snap-start overflow-hidden rounded-2xl bg-ink-100 md:w-auto md:max-w-none">
            <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 grid gap-0.5 p-3.5 text-white md:p-4">
              <span className="text-[15px] font-extrabold leading-tight md:text-lg">{pick(c.name, lang)}</span>
              <span className="clamp-2 text-[11.5px] leading-snug text-white/80 md:text-[13px]">{pick(c.blurb, lang)}</span>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-white/95 md:mt-2 md:text-[13px]">{t('shopNow')}<Arrow size={14} className="transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function PromoTiles() {
  const t = useT();
  const tiles = [
    { k: 'promoA' as TKey, h: 'promoAt' as TKey, img: asset('images/p12.jpg'), to: '/p/p12' },
    { k: 'promoB' as TKey, h: 'promoBt' as TKey, img: asset('images/p10.jpg'), to: '/p/p10' },
    { k: 'promoC' as TKey, h: 'promoCt' as TKey, img: asset('images/p3.jpg'), to: '/p/p3' },
  ];
  return (
    <section className="wrap mt-6 grid gap-3 md:grid-cols-3">
      {tiles.map((x) => (
        <Link key={x.to} to={x.to} className="group card flex items-center gap-4 overflow-hidden p-4 hover:shadow-pop">
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand">{t(x.k)}</span>
            <h3 className="mt-1 text-[15px] font-extrabold leading-snug">{t(x.h)}</h3>
            <span className="btn-primary btn-sm mt-3">{t('shopNow')}</span>
          </div>
          <img src={x.img} alt="" className="h-24 w-28 shrink-0 rounded-xl object-cover transition group-hover:scale-105" />
        </Link>
      ))}
    </section>
  );
}

function Deals() {
  const t = useT();
  const country = useShop((s) => s.country);
  const deals = live().filter((p) => p.was > 0 && p.countries.includes(country)).sort((a, b) => discountPct(b.price, b.was) - discountPct(a.price, a.was));
  return (
    <section className="wrap mt-10">
      <SectionHeader title={t('todayDeals')} action={<Link to="/shop?sort=deal" className="text-sm font-bold text-brand">{t('seeAll')}</Link>}>
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-500">{t('endsIn')} <Countdown seconds={6 * 3600 + 15 * 60 + 48} /></span>
      </SectionHeader>
      <div className="rounded-3xl border-2 border-brand/20 bg-white p-3 md:p-4">
        <div className="snap-row">{deals.map((p) => <ProductCard key={p.id} p={p} deal className="w-[168px] sm:w-[200px] lg:w-[calc((100%-60px)/6)]" />)}</div>
      </div>
    </section>
  );
}

function WidePromo() {
  const t = useT();
  return (
    <section className="wrap mt-10">
      <div className="relative overflow-hidden rounded-3xl bg-ink text-white">
        <div className="grid items-center gap-6 p-6 md:grid-cols-2 md:p-12">
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-[.18em] text-white/60">{t('collection')}</span>
            <h2 className="mt-2 font-display text-4xl font-bold leading-none md:text-6xl"><span className="text-deal">{t('bigPromo')}</span><br />{t('bigPromo2')}</h2>
            <p className="mt-4 max-w-md text-sm text-white/75">{t('bigPromoSub')}</p>
            <Link to="/shop" className="btn mt-6 bg-white text-ink hover:bg-ink-100">{t('shopNow')}</Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[asset('images/p2.jpg'), asset('images/p9.jpg'), asset('images/p7.jpg')].map((src, i) => (
              <img key={src} src={src} alt="" className={cx('aspect-[3/4] w-full rounded-2xl object-cover', i === 1 && 'translate-y-6')} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Trending() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const country = useShop((s) => s.country);
  const addToCart = useAddToCart();
  const [tab, setTab] = useState<'best' | 'new' | 'sale'>('best');
  const pool = live().filter((p) => p.countries.includes(country));
  const list = (tab === 'best' ? [...pool].sort((a, b) => b.reviews - a.reviews) : tab === 'new' ? pool.filter((p) => p.isNew).concat(pool.filter((p) => !p.isNew)) : pool.filter((p) => p.was > 0)).slice(0, 8);
  const hero = productById('p4')!;
  const [shot, setShot] = useState(0);
  return (
    <section className="wrap mt-10">
      <SectionHeader title={t('trending')} action={
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-card" role="tablist">
          {(['best', 'new', 'sale'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-lg px-3 py-1.5 text-[13px] font-bold', tab === k ? 'bg-brand text-white' : 'text-ink-700 hover:bg-ink-50')}>
              {t(k === 'best' ? 'tabBest' : k === 'new' ? 'tabNew' : 'tabSale')}
            </button>
          ))}
        </div>
      } />
      <div className="grid gap-3 lg:grid-cols-[1fr_1.1fr_1fr]">
        <div className="grid grid-cols-2 gap-3">{list.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        <div className="card hidden flex-col p-5 lg:flex">
          <Link to={`/p/${hero.id}`} className="relative block aspect-square overflow-hidden rounded-2xl bg-ink-100">
            <img src={hero.image} alt={pick(hero.name, lang)} className="h-full w-full object-cover" style={{ transform: shot ? `scale(${1 + shot * 0.25})` : undefined }} />
            <span className="num absolute start-3 top-3 rounded-md bg-deal px-2 py-1 text-xs font-extrabold text-white">-{discountPct(hero.price, hero.was)}%</span>
          </Link>
          <div className="mt-3 flex gap-2">
            {[0, 1, 2].map((k) => (
              <button key={k} onClick={() => setShot(k)} aria-label={`View ${k + 1}`} className={cx('h-14 w-14 overflow-hidden rounded-xl border-2', shot === k ? 'border-ink' : 'border-transparent')}>
                <img src={hero.image} alt="" className="h-full w-full object-cover" style={{ transform: `scale(${1 + k * 0.25})` }} />
              </button>
            ))}
          </div>
          <Link to={`/p/${hero.id}`} className="mt-3 text-lg font-extrabold hover:text-brand">{pick(hero.name, lang)}</Link>
          <div className="mt-1 flex items-center gap-3"><Price aed={hero.price} className="text-xl font-extrabold text-deal" /><Price aed={hero.was} className="text-sm text-ink-500 line-through" /></div>
          <Stars value={hero.rating} count={hero.reviews} />
          <button className="btn-primary mt-auto" onClick={() => addToCart(hero.id)}>{t('addToCart')}</button>
        </div>
        <div className="grid grid-cols-2 gap-3">{list.slice(4, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}

function Reviews() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const REVIEWS = useShop((s) => s.reviews);
  return (
    <section className="wrap mt-10">
      <SectionHeader title={t('reviewsTitle')} />
      <div className="snap-row">
        {REVIEWS.filter((r) => r.approved).map((r, i) => {
          const p = productById(r.productId)!;
          return (
            <figure key={i} className="card grid w-[290px] gap-3 p-5 md:w-[calc((100%-36px)/4)]">
              <Quote size={22} className="text-brand" />
              <Stars value={r.stars} />
              <blockquote className="text-[14px] leading-relaxed text-ink-700">"{pick(r.text, lang)}"</blockquote>
              <figcaption className="mt-auto flex items-center gap-3 border-t border-ink-100 pt-3">
                <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <span className="min-w-0"><span className="block text-sm font-bold">{pick(r.author, lang)}</span><span className="block truncate text-xs text-ink-500">{pick(p.name, lang)}</span></span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryStrip />
      <PromoTiles />
      <Deals />
      <WidePromo />
      <Trending />
      <Reviews />
    </>
  );
}
