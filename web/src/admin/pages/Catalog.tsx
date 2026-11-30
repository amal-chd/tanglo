import { useMemo, useState } from 'react';
import { Plus, Download, Upload, Copy, Pencil, Search, ArrowLeftRight, SlidersHorizontal, Warehouse as WIcon, Archive, ArchiveRestore, ImagePlus, Trash2, FileSpreadsheet, PackagePlus, ShieldAlert, ClipboardCheck, Star, Power } from 'lucide-react';
import { useAdmin, inScope, primaryOf, qtyAt, warehouseUnits } from '../store';
import { CATEGORIES, COUNTRIES, PRODUCTS, nextSku, productById } from '../../data/catalog';
import { useShop } from '../../store/shop';
import type { CategoryId, CountryCode, Product } from '../../lib/types';
import { WAREHOUSES, type Warehouse } from '../data';
import { DataTable, Field, Kpi, Modal, PageHeader, Panel, Pill, Tabs, Thumb, btn, inputCls } from '../components/kit';
import { ExportModal } from '../components/ExportModal';
import { reportById } from '../reports';
import { aed } from './Dashboard';
import { asset, cx, discountPct } from '../../lib/format';

const CC: CountryCode[] = ['AE', 'SA', 'IN'];

function emptyProduct(): Product {
  return {
    id: 'n' + Date.now().toString(36), sku: nextSku('home'), brand: '', cat: 'home', name: { en: '', ar: '' }, desc: { en: '', ar: '' }, bullets: { en: [], ar: [] }, specs: [],
    price: 0, was: 0, cost: 0, image: asset('images/p11.jpg'), stock: { AE: 0, SA: 0, IN: 0 }, countries: ['AE', 'SA', 'IN'], rating: 0, reviews: 0, sold: 0, dealCap: 20,
    variants: [{ label: { en: 'Default', ar: 'افتراضي' }, swatch: '#E4E7EC' }], status: 'Draft',
  };
}

const GALLERY = Array.from({ length: 12 }, (_, i) => asset(`images/p${i + 1}.jpg`));
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function Editor({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const st = useAdmin();
  const isNew = !PRODUCTS.includes(product as Product);
  const [d, setD] = useState<Product>(() => (product ? structuredClone(product) : emptyProduct()));
  const [tab, setTab] = useState<'general' | 'media' | 'pricing' | 'availability' | 'shipping' | 'seo'>('general');
  const [err, setErr] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  if (!product) return null;
  const margin = d.price ? Math.round(((d.price - d.cost) / d.price) * 100) : 0;
  const save = () => {
    if (!d.sku.trim() || !d.name.en.trim() || !(d.price > 0)) { setErr('SKU, English name and a price above zero are required.'); setTab(!d.sku.trim() || !d.name.en.trim() ? 'general' : 'pricing'); return; }
    if (d.was && d.was <= d.price) { setErr('Compare-at price must be higher than the selling price.'); setTab('pricing'); return; }
    if (!/^[A-Z0-9]{1,4}(-[A-Z0-9]{1,5})?$/.test(d.sku)) { setErr('Keep the SKU short: letters and digits with one dash, up to 10 characters (e.g. KT-106).'); setTab('general'); return; }
    if (PRODUCTS.some((x) => x.sku === d.sku && x.id !== d.id)) { setErr('That SKU is already used by another product.'); setTab('general'); return; }
    if (d.barcode && PRODUCTS.some((x) => x.barcode === d.barcode && x.id !== d.id)) { setErr('That barcode is already used by another product.'); setTab('shipping'); return; }
    if (d.status === 'Scheduled' && !d.publishAt) { setErr('Choose a publish date for a scheduled product.'); setTab('availability'); return; }
    if (!d.variants.length || d.variants.some((v) => !v.label.en.trim())) { setErr('Each option needs an English name.'); setTab('media'); return; }
    const clean: Product = { ...d, priceBy: Object.fromEntries(Object.entries(d.priceBy ?? {}).filter(([, v]) => v && v > 0)) };
    if (isNew) { const e = st.createProduct(clean); if (e) { setErr(e); return; } }
    else st.updateProduct(product.id, clean);
    onClose();
  };
  const setVariant = (i: number, patch: Partial<Product['variants'][number]>) => setD({ ...d, variants: d.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) });
  return (
    <Modal open onClose={onClose} wide title={isNew ? 'New product' : `Edit · ${product.name.en}`} footer={<>
      {!isNew && st.can('products', 'delete') && (product.status === 'Archived'
        ? <button className={cx(btn.ghost, 'me-auto')} onClick={() => { st.archiveProduct(product.id, false); onClose(); }}><ArchiveRestore size={16} />Restore</button>
        : <button className={cx(btn.danger, 'me-auto')} onClick={() => setConfirmArchive(true)}><Archive size={16} />Archive</button>)}
      <button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} onClick={save}>{isNew ? `Create ${d.status.toLowerCase()}` : 'Save product'}</button>
    </>}>
      <div className="grid gap-4">
        <div className="flex items-center gap-3"><Thumb src={d.image} size={56} /><div className="min-w-0 text-sm"><div className="truncate font-bold">{d.name.en || 'Untitled product'}</div><div className="num text-ink-500">{d.sku || 'SKU not set'}</div></div><span className="ms-auto"><Pill>{d.status}</Pill></span></div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'general', label: 'General' }, { id: 'media', label: 'Media & options' }, { id: 'pricing', label: 'Pricing' }, { id: 'availability', label: 'Availability' }, { id: 'shipping', label: 'Shipping & codes' }, { id: 'seo', label: 'SEO' }]} />
        {tab === 'general' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name (English)"><input className={inputCls} value={d.name.en} onChange={(e) => setD({ ...d, name: { ...d.name, en: e.target.value } })} /></Field>
            <Field label="Name (Arabic)"><input className={inputCls} dir="rtl" value={d.name.ar} onChange={(e) => setD({ ...d, name: { ...d.name, ar: e.target.value } })} /></Field>
            <Field label="SKU" hint="Short and unique, e.g. KT-106 (category code + number)">
              <span className="flex gap-2">
                <input className={cx(inputCls, 'num')} value={d.sku} maxLength={10} onChange={(e) => setD({ ...d, sku: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') })} />
                <button type="button" className={btn.sm} onClick={() => setD({ ...d, sku: nextSku(d.cat, PRODUCTS.filter((x) => x.id !== d.id).map((x) => x.sku)) })}>Auto</button>
              </span>
            </Field>
            <Field label="Brand"><input className={inputCls} value={d.brand} onChange={(e) => setD({ ...d, brand: e.target.value })} /></Field>
            <Field label="Category"><select className={inputCls} value={d.cat} onChange={(e) => { const cat = e.target.value as CategoryId; setD({ ...d, cat, sku: isNew && (!d.sku || d.sku === nextSku(d.cat)) ? nextSku(cat) : d.sku }); }}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name.en}</option>)}</select></Field>
            <Field label="Status"><select className={inputCls} value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as Product['status'] })}><option>Published</option><option>Draft</option><option>Scheduled</option>{d.status === 'Archived' && <option>Archived</option>}</select></Field>
            <Field label="Description (English)" className="sm:col-span-2"><textarea className={cx(inputCls, '!min-h-[80px] py-2')} value={d.desc.en} onChange={(e) => setD({ ...d, desc: { ...d.desc, en: e.target.value } })} /></Field>
            <Field label="Description (Arabic)" className="sm:col-span-2"><textarea dir="rtl" className={cx(inputCls, '!min-h-[80px] py-2')} value={d.desc.ar} onChange={(e) => setD({ ...d, desc: { ...d.desc, ar: e.target.value } })} /></Field>
          </div>
        )}
        {tab === 'media' && (
          <div className="grid gap-4">
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-500"><ImagePlus size={14} />Main image · media library</span>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{GALLERY.map((g) => <button key={g} onClick={() => setD({ ...d, image: g })} aria-pressed={d.image === g} className={cx('aspect-square overflow-hidden rounded-lg border-2', d.image === g ? 'border-brand ring-2 ring-brand-100' : 'border-transparent')}><img src={g} alt="" className="h-full w-full object-cover" /></button>)}</div>
              <p className="mt-1.5 text-xs text-ink-500">In production, uploads are optimised to WebP in several sizes and served from object storage.</p>
            </div>
            <div className="grid gap-2">
              <span className="text-[12.5px] font-semibold text-ink-500">Options (colour, size, finish)</span>
              {d.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-[40px_1fr_1fr_36px] items-center gap-2">
                  <input type="color" value={v.swatch} onChange={(e) => setVariant(i, { swatch: e.target.value })} className="h-10 w-10 cursor-pointer rounded-lg border border-ink-200 bg-white p-1" aria-label="Swatch colour" />
                  <input className={inputCls} value={v.label.en} onChange={(e) => setVariant(i, { label: { ...v.label, en: e.target.value } })} placeholder="English" aria-label="Option name (English)" />
                  <input className={inputCls} dir="rtl" value={v.label.ar} onChange={(e) => setVariant(i, { label: { ...v.label, ar: e.target.value } })} placeholder="عربي" aria-label="Option name (Arabic)" />
                  <button disabled={d.variants.length === 1} className="grid h-9 w-9 place-items-center rounded-lg text-ink-500 hover:bg-red-50 hover:text-deal disabled:opacity-30" onClick={() => setD({ ...d, variants: d.variants.filter((_, j) => j !== i) })} aria-label="Remove option"><Trash2 size={16} /></button>
                </div>
              ))}
              <button className={cx(btn.sm, 'w-fit')} onClick={() => setD({ ...d, variants: [...d.variants, { label: { en: '', ar: '' }, swatch: '#98A2B3' }] })}><Plus size={14} />Add option</button>
            </div>
          </div>
        )}
        {tab === 'pricing' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Selling price (AED, excl. tax)"><input className={inputCls} type="number" min={0} value={d.price || ''} onChange={(e) => setD({ ...d, price: Number(e.target.value) })} /></Field>
            <Field label="Compare-at price (AED)" hint="Shows as a strike-through"><input className={inputCls} type="number" min={0} value={d.was || ''} onChange={(e) => setD({ ...d, was: Number(e.target.value) })} /></Field>
            <Field label="Purchase cost (AED)"><input className={inputCls} type="number" min={0} value={d.cost || ''} onChange={(e) => setD({ ...d, cost: Number(e.target.value) })} /></Field>
            <Field label="Tax category" className="sm:col-span-3"><select className={inputCls} value={d.taxCat ?? 'Standard'} onChange={(e) => setD({ ...d, taxCat: e.target.value as Product['taxCat'] })}>{['Standard', 'Reduced', 'Zero-rated', 'Exempt'].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <div className="grid gap-2 sm:col-span-3">
              <span className="text-[12.5px] font-semibold text-ink-500">Country price list <span className="font-normal">(optional, local currency excl. tax; blank uses the AED price converted)</span></span>
              {CC.map((c) => {
                const auto = d.price * COUNTRIES[c].fx;
                return (
                  <div key={c} className="grid grid-cols-[1fr_140px] items-center gap-3 rounded-xl border border-ink-200 p-2.5 sm:grid-cols-[1fr_160px_1fr]">
                    <span className="text-sm font-semibold">{COUNTRIES[c].flag} {COUNTRIES[c].name.en}</span>
                    <input className={cx(inputCls, 'num')} type="number" min={0} placeholder={auto.toFixed(COUNTRIES[c].currency === 'INR' ? 0 : 2)} value={d.priceBy?.[c] ?? ''} onChange={(e) => setD({ ...d, priceBy: { ...d.priceBy, [c]: e.target.value ? Number(e.target.value) : undefined } })} aria-label={`Price in ${COUNTRIES[c].currency}`} />
                    <span className="num col-span-2 text-xs text-ink-500 sm:col-span-1 sm:text-end">Shopper pays {COUNTRIES[c].currency} {((d.priceBy?.[c] || auto) * (1 + COUNTRIES[c].tax)).toFixed(COUNTRIES[c].currency === 'INR' ? 0 : 2)} incl. {COUNTRIES[c].taxName.en}</span>
                  </div>
                );
              })}
            </div>
            <div className="grid gap-2 rounded-xl bg-ink-50 p-4 text-sm sm:col-span-3">
              <div className="flex justify-between"><span>Gross margin</span><strong className={cx('num', margin < 30 ? 'text-deal' : 'text-ok')}>{margin}%</strong></div>
              <div className="flex justify-between"><span>Discount shown</span><strong className="num">{discountPct(d.price, d.was)}%</strong></div>
            </div>
          </div>
        )}
        {tab === 'availability' && (
          <div className="grid gap-2">
            <p className="text-sm text-ink-500">Customers can only order products enabled for their country.</p>
            {CC.map((c) => (
              <label key={c} className="flex cursor-pointer items-center justify-between rounded-xl border border-ink-200 p-3">
                <span className="text-sm font-semibold">{COUNTRIES[c].flag} {COUNTRIES[c].name.en}<span className="block text-xs font-normal text-ink-500">{WAREHOUSES[c].name} · stock {useShop.getState().stock[d.id]?.[c] ?? 0}</span></span>
                <input type="checkbox" className="h-5 w-5 accent-brand" checked={d.countries.includes(c)} onChange={(e) => setD({ ...d, countries: e.target.checked ? [...d.countries, c] : d.countries.filter((x) => x !== c) })} />
              </label>
            ))}
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <Field label="Publish on (scheduled visibility)" hint="Used when status is Scheduled"><input className={inputCls} type="date" value={d.publishAt ?? ''} onChange={(e) => setD({ ...d, publishAt: e.target.value, status: e.target.value ? 'Scheduled' : d.status })} /></Field>
              <Field label="Low-stock alert at" hint="Per warehouse"><input className={inputCls} type="number" min={0} value={d.lowAt ?? st.settings.lowStock} onChange={(e) => setD({ ...d, lowAt: Number(e.target.value) })} /></Field>
            </div>
          </div>
        )}
        {tab === 'shipping' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Barcode (EAN / UPC)" hint="Must be unique"><input className={cx(inputCls, 'num')} inputMode="numeric" value={d.barcode ?? ''} onChange={(e) => setD({ ...d, barcode: e.target.value.replace(/\D/g, '').slice(0, 14) })} placeholder="6291234567890" /></Field>
            <Field label="Weight (kg)"><input className={inputCls} type="number" min={0} step="0.01" value={d.weightKg ?? ''} onChange={(e) => setD({ ...d, weightKg: Number(e.target.value) })} /></Field>
            <Field label="Package dimensions (L × W × H cm)" className="sm:col-span-2"><input className={inputCls} value={d.dims ?? ''} onChange={(e) => setD({ ...d, dims: e.target.value })} placeholder="30 × 20 × 12" /></Field>
            <p className="text-xs text-ink-500 sm:col-span-2">Weight and size are sent to the courier API to price and book shipments.</p>
          </div>
        )}
        {tab === 'seo' && (
          <div className="grid gap-3">
            <Field label="URL slug"><input className={inputCls} value={d.slug ?? slugify(d.name.en)} onChange={(e) => setD({ ...d, slug: slugify(e.target.value) })} /></Field>
            <Field label="Meta title" hint={`${(d.metaTitle ?? `${d.name.en} | Tanglo`).length}/60`}><input className={inputCls} value={d.metaTitle ?? `${d.name.en} | Tanglo`} onChange={(e) => setD({ ...d, metaTitle: e.target.value })} /></Field>
            <Field label="Meta description" hint={`${(d.metaDesc ?? d.desc.en.slice(0, 155)).length}/160 · 150–160 characters works best`}><textarea className={cx(inputCls, '!min-h-[70px] py-2')} value={d.metaDesc ?? d.desc.en.slice(0, 155)} onChange={(e) => setD({ ...d, metaDesc: e.target.value })} /></Field>
            <div className="rounded-xl border border-ink-200 p-3"><div className="text-xs text-ok">tanglo.example › p › {d.slug ?? slugify(d.name.en)}</div><div className="text-[15px] font-semibold text-[#1a0dab]">{d.metaTitle ?? `${d.name.en} | Tanglo`}</div><div className="clamp-2 text-xs text-ink-500">{d.metaDesc ?? d.desc.en.slice(0, 155)}</div></div>
            <p className="text-xs text-ink-500">Arabic alternate-language tags (hreflang) are generated automatically from the Arabic name.</p>
          </div>
        )}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{err}</p>}
      </div>
      <Modal open={confirmArchive} onClose={() => setConfirmArchive(false)} title="Archive this product?" footer={<><button className={btn.ghost} onClick={() => setConfirmArchive(false)}>Keep</button><button className={btn.danger} onClick={() => { st.archiveProduct(product.id, true); setConfirmArchive(false); onClose(); }}>Archive</button></>}>
        <p className="text-sm text-ink-700">It disappears from the storefront in every country. Past orders, invoices and reports keep their history. You can restore it later.</p>
      </Modal>
    </Modal>
  );
}

const SAMPLE_CSV = `sku,name_en,name_ar,brand,category,price_aed,compare_at,cost,status,countries
HM-110,Hand-thrown ceramic vase,مزهرية خزفية يدوية,Loom House,home,145,0,52,Draft,AE|SA
KT-110,Olive wood serving board,لوح تقديم من خشب الزيتون,Northfield,kitchen,119,149,41,Draft,AE|SA|IN
KT-101,Ceramic pour-over coffee set,طقم تقطير القهوة,Northfield,kitchen,189,240,82,Draft,AE
WL-310,Linen sleep mask,قناع نوم من الكتان,,wellness,,0,9,Draft,AE`;

function ImportModal({ onClose }: { onClose: () => void }) {
  const st = useAdmin();
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ ok: string[]; bad: { row: number; sku: string; why: string }[] } | null>(null);
  const run = () => {
    const rows = text.trim().split('\n').slice(1).filter(Boolean);
    const ok: string[] = []; const bad: { row: number; sku: string; why: string }[] = [];
    rows.forEach((line, i) => {
      const [sku, en, ar, brand, cat, price, was, cost, status, countries] = line.split(',').map((x) => x.trim());
      const why = !sku ? 'Missing SKU' : !/^[A-Z0-9]{1,4}(-[A-Z0-9]{1,5})?$/.test(sku) ? 'SKU must be short, e.g. KT-106' : PRODUCTS.some((p) => p.sku === sku) ? 'Duplicate SKU' : !en ? 'Missing English name' : !brand ? 'Missing brand' : !(Number(price) > 0) ? 'Price must be above zero' : !CATEGORIES.some((c) => c.id === cat) ? `Unknown category "${cat}"` : '';
      if (why) { bad.push({ row: i + 2, sku: sku || '—', why }); return; }
      const p: Product = { ...emptyProduct(), id: 'imp' + Date.now().toString(36) + i, sku, brand, cat: cat as CategoryId, name: { en, ar: ar || en }, desc: { en: `${en} by ${brand}.`, ar: ar || en }, price: Number(price), was: Number(was) || 0, cost: Number(cost) || 0, status: (['Published', 'Draft', 'Scheduled'].includes(status) ? status : 'Draft') as Product['status'], countries: (countries || 'AE').split('|').filter((c): c is CountryCode => CC.includes(c as CountryCode)) };
      st.createProduct(p, true); ok.push(sku);
    });
    setResult({ ok, bad });
    st.log(`Bulk import: ${ok.length} created, ${bad.length} rejected`, 'products.csv');
    if (ok.length) st.notify(`${ok.length} products imported as drafts`);
  };
  return (
    <Modal open onClose={onClose} wide title="Bulk import products" footer={<><button className={btn.ghost} onClick={onClose}>Close</button>{!result && <button className={btn.primary} disabled={!text.trim()} onClick={run}><Upload size={16} />Validate and import</button>}</>}>
      {result ? (
        <div className="grid gap-3 text-sm">
          <div className="grid grid-cols-2 gap-3 text-center"><div className="rounded-xl bg-ok-50 p-3 text-ok"><div className="num font-display text-2xl font-bold">{result.ok.length}</div>created as drafts</div><div className="rounded-xl bg-red-50 p-3 text-deal"><div className="num font-display text-2xl font-bold">{result.bad.length}</div>rejected</div></div>
          {result.bad.length > 0 && <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">{result.bad.map((b) => <li key={b.row} className="flex justify-between gap-3 px-3 py-2"><span className="num">Row {b.row} · {b.sku}</span><span className="text-deal">{b.why}</span></li>)}</ul>}
          <p className="text-ink-500">Imported products stay as drafts until you review and publish them.</p>
        </div>
      ) : (
        <div className="grid gap-3 text-sm">
          <div className="grid place-items-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 p-6 text-center text-ink-500"><Upload /><span>Drop a CSV or Excel file here, or paste rows below</span><button className={btn.sm} onClick={() => setText(SAMPLE_CSV)}><FileSpreadsheet size={14} />Load sample file</button></div>
          <textarea className="h-44 w-full rounded-xl border border-ink-200 bg-ink-50 p-3 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder="sku,name_en,name_ar,brand,category,price_aed,compare_at,cost,status,countries" aria-label="CSV rows" />
          <p className="text-ink-500">Rows with a duplicate SKU or missing required fields are rejected and listed with the reason.</p>
        </div>
      )}
    </Modal>
  );
}

export function Products() {
  const st = useAdmin();
  useAdmin((s) => s.catalogVersion);
  const stock = useShop((s) => s.stock);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState<'all' | Product['status']>('all');
  const [edit, setEdit] = useState<Product | null>(null);
  const [exp, setExp] = useState(false);
  const [imp, setImp] = useState(false);
  const rows = PRODUCTS.filter((p) => (status === 'all' ? p.status !== 'Archived' : p.status === status) && (!cat || p.cat === cat) && (!q || `${p.name.en} ${p.sku} ${p.brand}`.toLowerCase().includes(q.toLowerCase())));
  const total = (p: Product) => CC.reduce((s, c) => s + (stock[p.id]?.[c] ?? 0), 0);
  const catalogTable = () => [{
    title: 'Catalogue',
    columns: [{ key: 'sku', label: 'sku' }, { key: 'name_en', label: 'name_en' }, { key: 'name_ar', label: 'name_ar' }, { key: 'brand', label: 'brand' }, { key: 'category', label: 'category' }, { key: 'price_aed', label: 'price_aed', num: 'money' as const }, { key: 'compare_at', label: 'compare_at', num: 'money' as const }, { key: 'cost', label: 'cost', num: 'money' as const }, { key: 'status', label: 'status' }, { key: 'countries', label: 'countries' }, { key: 'stock', label: 'stock_total', num: 'int' as const }],
    rows: rows.map((p) => ({ sku: p.sku, name_en: p.name.en, name_ar: p.name.ar, brand: p.brand, category: p.cat, price_aed: p.price, compare_at: p.was, cost: p.cost, status: p.status, countries: p.countries.join('|'), stock: total(p) })),
  }, reportById('stock').build(st, { days: 14, country: st.countryFilter, channel: 'ALL' })];
  return (
    <>
      <PageHeader title="Products" sub={`${PRODUCTS.filter((p) => p.status !== 'Archived').length} active products · edits update the storefront straight away`} actions={<>
        {st.can('products', 'create') && <button className={btn.ghost} onClick={() => setImp(true)}><Upload size={16} />Import</button>}
        {st.can('products', 'export') && <button className={btn.ghost} onClick={() => setExp(true)}><Download size={16} />Export</button>}
        {st.can('products', 'create') && <button className={btn.primary} onClick={() => setEdit(emptyProduct())}><Plus size={16} />New product</button>}
      </>} />
      <Panel pad={false}>
        <div className="flex flex-wrap gap-2 border-b border-ink-100 p-4">
          <div className="relative w-full min-w-0 sm:w-auto sm:min-w-[200px] sm:flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, SKU or brand" className={cx(inputCls, 'ps-9')} aria-label="Search products" /></div>
          <select className={cx(inputCls, '!w-auto flex-1 sm:flex-none')} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name.en}</option>)}</select>
          <select className={cx(inputCls, '!w-auto flex-1 sm:flex-none')} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status"><option value="all">All active</option><option>Published</option><option>Draft</option><option>Scheduled</option><option>Archived</option></select>
        </div>
        <DataTable<Product> rows={rows} rowKey={(p) => p.id} onRow={st.can('products', 'edit') ? (p) => setEdit(p) : undefined}
          columns={[
            { key: 'n', label: 'Product', mobile: 'title', render: (p) => <span className="flex items-center gap-3"><Thumb src={p.image} /><span className="min-w-0"><span className="block max-w-[260px] truncate font-semibold">{p.name.en}</span><span className="num block text-xs text-ink-500">{p.sku} · {p.brand}</span></span></span> },
            { key: 'c', label: 'Category', render: (p) => CATEGORIES.find((c) => c.id === p.cat)?.name.en },
            { key: 'pr', label: 'Price', render: (p) => <span className="num"><b>{aed(p.price)}</b>{p.was > 0 && <span className="ms-1.5 text-xs text-ink-500 line-through">{p.was}</span>}</span> },
            { key: 'm', label: 'Margin', render: (p) => <span className="num">{Math.round(((p.price - p.cost) / p.price) * 100)}%</span> },
            { key: 's', label: 'Stock', render: (p) => <Pill tone={total(p) === 0 ? 'bad' : total(p) <= 8 ? 'warn' : 'good'}>{total(p)} units</Pill> },
            { key: 'cty', label: 'Countries', render: (p) => <span className="inline-flex items-center gap-1">{p.countries.map((c) => COUNTRIES[c].flag).join(' ')}{p.priceBy && Object.keys(p.priceBy).length > 0 && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand" title="Has a country price list">Local price</span>}</span> },
            { key: 'st', label: 'Status', render: (p) => <Pill tone={p.status === 'Archived' ? 'mute' : undefined}>{p.status === 'Scheduled' && p.publishAt ? `Scheduled ${p.publishAt.slice(5)}` : p.status}</Pill> },
            { key: 'a', label: '', mobile: 'hide', render: (p) => st.can('products', 'edit') && <span className="flex gap-1" onClick={(e) => e.stopPropagation()}><button className={btn.sm} onClick={() => setEdit(p)} aria-label="Edit"><Pencil size={14} /></button><button className={btn.sm} onClick={() => st.duplicateProduct(p.id)} aria-label="Duplicate"><Copy size={14} /></button></span> },
          ]} />
      </Panel>
      {edit && <Editor product={edit} onClose={() => setEdit(null)} />}
      <ExportModal open={exp} onClose={() => setExp(false)} tables={catalogTable} name="products" scope={`${rows.length} products · catalogue sheet uses the same columns as Import`} />
      {imp && <ImportModal onClose={() => setImp(false)} />}
    </>
  );
}

type WhForm = Warehouse & { isNew: boolean };

function WarehouseModal({ w, onClose }: { w: WhForm; onClose: () => void }) {
  const st = useAdmin();
  const [d, setD] = useState<WhForm>(w);
  const [err, setErr] = useState('');
  const save = () => { const e = st.saveWarehouse(d, d.isNew); if (e) setErr(e); else onClose(); };
  return (
    <Modal open onClose={onClose} title={d.isNew ? 'Add warehouse' : `Edit ${w.name}`} footer={<><button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} onClick={save}>{d.isNew ? 'Add warehouse' : 'Save changes'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Warehouse name" className="sm:col-span-2"><input className={inputCls} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="e.g. Jeddah fulfilment centre" autoFocus /></Field>
        <Field label="Code" hint={d.isNew ? 'Used on labels and stock reports' : 'Cannot be changed'}><input className={cx(inputCls, 'num uppercase')} value={d.id} disabled={!d.isNew} onChange={(e) => setD({ ...d, id: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12) })} placeholder="WH-JED" /></Field>
        <Field label="Country" hint={w.primary ? 'Primary warehouses stay in their country' : undefined}><select className={inputCls} value={d.country} disabled={w.primary && !d.isNew} onChange={(e) => setD({ ...d, country: e.target.value as CountryCode })}>{CC.map((c) => <option key={c} value={c}>{COUNTRIES[c].flag} {COUNTRIES[c].name.en}</option>)}</select></Field>
        <Field label="City"><input className={inputCls} value={d.city} onChange={(e) => setD({ ...d, city: e.target.value })} /></Field>
        <Field label="Type"><select className={inputCls} value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as Warehouse['type'] })}><option>Own</option><option>3PL partner</option><option>Dark store</option></select></Field>
        <Field label="Address" className="sm:col-span-2"><input className={inputCls} value={d.address} onChange={(e) => setD({ ...d, address: e.target.value })} placeholder="Street, area, unit" /></Field>
        <Field label="Manager"><input className={inputCls} value={d.manager} onChange={(e) => setD({ ...d, manager: e.target.value })} /></Field>
        <Field label="Capacity (units)"><input className={inputCls} type="number" min={0} value={d.capacity || ''} onChange={(e) => setD({ ...d, capacity: Number(e.target.value) })} /></Field>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal sm:col-span-2" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

function Warehouses() {
  const st = useAdmin();
  useShop((s) => s.stock);
  const [edit, setEdit] = useState<WhForm | null>(null);
  const [del, setDel] = useState<Warehouse | null>(null);
  const canEdit = st.can('inventory', 'edit');
  const canDelete = st.can('inventory', 'delete') || st.role === 'super';
  const list = st.warehouses.filter((w) => inScope(w.country, st.countryFilter));
  const blank = (): WhForm => ({ isNew: true, id: '', name: '', country: st.countryFilter === 'ALL' ? 'AE' : st.countryFilter, city: '', address: '', type: 'Own', manager: '', capacity: 1000, active: true, primary: false });
  const delUnits = del ? warehouseUnits(del, st) : 0;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-500">Each country has one <strong className="text-ink-700">primary</strong> warehouse that fulfils storefront orders. Extra warehouses hold overflow or local stock.</p>
        {canEdit && <button className={btn.primary} onClick={() => setEdit(blank())}><Plus size={16} />Add warehouse</button>}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((w) => {
          const units = warehouseUnits(w, st);
          const used = w.capacity ? Math.min(100, Math.round((units / w.capacity) * 100)) : 0;
          const value = PRODUCTS.reduce((s, p) => s + qtyAt(w, p.id, st) * p.cost, 0);
          return (
            <div key={w.id} className={cx('grid content-start gap-3 rounded-2xl border bg-white p-4 shadow-card', w.active ? 'border-ink-200/80' : 'border-dashed border-ink-300 opacity-75')}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', w.primary ? 'bg-brand text-white' : 'bg-brand-50 text-brand')}><WIcon size={19} /></span>
                  <span className="min-w-0"><span className="block truncate font-bold">{w.name}</span><span className="num block text-xs text-ink-500">{w.id} · {COUNTRIES[w.country].flag} {w.city}</span></span>
                </div>
                <span className="flex flex-col items-end gap-1">{w.primary && <Pill tone="info">Primary</Pill>}{!w.active && <Pill tone="mute">Inactive</Pill>}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-ink-50 p-2"><div className="num text-sm font-bold">{units}</div><div className="text-[11px] text-ink-500">units</div></div>
                <div className="rounded-xl bg-ink-50 p-2"><div className="num text-sm font-bold">{aed(value)}</div><div className="text-[11px] text-ink-500">at cost</div></div>
                <div className="rounded-xl bg-ink-50 p-2"><div className="text-sm font-bold">{w.type}</div><div className="text-[11px] text-ink-500">type</div></div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-ink-500"><span>Capacity used</span><span className="num">{used}% of {w.capacity.toLocaleString()}</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100"><div className={cx('h-full rounded-full', used > 85 ? 'bg-deal' : 'bg-brand')} style={{ width: `${used}%` }} /></div>
              </div>
              <p className="truncate text-xs text-ink-500">{w.address || 'No address'} · Manager: {w.manager || '—'}</p>
              {canEdit && (
                <div className="flex flex-wrap gap-1.5 border-t border-ink-100 pt-3">
                  <button className={btn.sm} onClick={() => setEdit({ ...w, isNew: false })}><Pencil size={13} />Edit</button>
                  {!w.primary && w.active && <button className={btn.sm} onClick={() => st.setPrimaryWarehouse(w.id)}><Star size={13} />Make primary</button>}
                  {!w.primary && <button className={btn.sm} onClick={() => { const e = st.setWarehouseActive(w.id, !w.active); if (e) st.notify(e); }}>{w.active ? <><Power size={13} />Deactivate</> : <><Power size={13} />Activate</>}</button>}
                  {!w.primary && canDelete && <button className={cx(btn.sm, 'text-deal')} onClick={() => setDel(w)}><Trash2 size={13} />Delete</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {edit && <WarehouseModal w={edit} onClose={() => setEdit(null)} />}
      <Modal open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.name ?? ''}?`} footer={<><button className={btn.ghost} onClick={() => setDel(null)}>Keep</button><button className={btn.danger} onClick={() => { if (!del) return; const e = st.deleteWarehouse(del.id, true); if (e) st.notify(e); setDel(null); }}><Trash2 size={15} />{delUnits ? `Move ${delUnits} units and delete` : 'Delete warehouse'}</button></>}>
        {del && <p className="text-sm text-ink-700">{delUnits ? <>This warehouse still holds <strong className="num">{delUnits}</strong> units. They will be moved to <strong>{primaryOf(st.warehouses, del.country)?.name}</strong>, so nothing is lost and storefront stock stays the same.</> : 'It holds no stock.'} The warehouse code is kept in the audit trail. This cannot be undone.</p>}
      </Modal>
    </>
  );
}

export function Inventory() {
  const st = useAdmin();
  useAdmin((s) => s.catalogVersion);
  const stock = useShop((s) => s.stock);
  const [view, setView] = useState<'stock' | 'warehouses'>('stock');
  const [modal, setModal] = useState<'adjust' | 'transfer' | 'receive' | 'damaged' | 'count' | null>(null);
  const [f, setF] = useState({ id: PRODUCTS[0].id, wh: 'WH-DXB', to: 'WH-RUH', qty: '', reason: '', ref: '', writeOff: false });
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const cols = CC.filter((c) => inScope(c, st.countryFilter));
  const whs = st.warehouses.filter((w) => w.active && inScope(w.country, st.countryFilter)).sort((a, b) => CC.indexOf(a.country) - CC.indexOf(b.country) || Number(b.primary) - Number(a.primary));
  const allActive = st.warehouses.filter((w) => w.active);
  const wById = (id: string) => st.warehouses.find((w) => w.id === id)!;
  const lowAt = (p: Product) => p.lowAt ?? st.settings.lowStock;
  const reserved = useMemo(() => {
    const m: Record<string, number> = {};
    st.orders.filter((o) => !o.cancelled && o.step >= 1 && o.step <= 3).forEach((o) => o.items.forEach((it) => { m[it.id + o.country] = (m[it.id + o.country] ?? 0) + it.qty; }));
    return m;
  }, [st.orders]);
  const active = PRODUCTS.filter((p) => p.status !== 'Archived');
  const isLow = (p: Product, c: CountryCode) => p.countries.includes(c) && (stock[p.id]?.[c] ?? 0) <= lowAt(p);
  const lowCount = (c: CountryCode) => active.filter((p) => isLow(p, c)).length;
  const damagedTotal = Object.entries(st.damaged).reduce((s, [, v]) => s + cols.reduce((x, c) => x + (v[c] ?? 0), 0), 0);
  const moves = st.audit.filter((a) => /stock|goods received|count|damaged|written off|transfer/i.test(a.action));
  const rows = active.filter((p) => (!q || `${p.name.en} ${p.sku}`.toLowerCase().includes(q.toLowerCase())) && (!onlyLow || cols.some((c) => isLow(p, c))));
  const whOptions = (list = allActive) => list.filter((w) => inScope(w.country, st.countryFilter) || modal === 'transfer').map((w) => <option key={w.id} value={w.id}>{COUNTRIES[w.country].flag} {w.name}{w.primary ? ' (primary)' : ''}</option>);
  const open = (m: NonNullable<typeof modal>, id?: string, wh?: string) => {
    setErr(''); const from = wh ?? whs[0]?.id ?? 'WH-DXB';
    setF({ ...f, id: id ?? f.id, wh: from, to: allActive.find((w) => w.id !== from)?.id ?? from, qty: '', reason: '', ref: '', writeOff: false });
    if (m === 'count') { const w = wById(from); setCounts(Object.fromEntries(active.filter((p) => p.countries.includes(w.country)).map((p) => [p.id, String(qtyAt(w, p.id, st))]))); }
    setModal(m);
  };
  const cur = wById(f.wh);
  const submit = () => {
    const qty = Number(f.qty);
    if (modal === 'adjust') { const e = st.adjustStock(f.id, cur.country, qty, f.reason, false, cur.id); if (e) { setErr(e); return; } }
    else if (modal === 'receive') {
      if (!(qty > 0)) { setErr('Enter the quantity received'); return; }
      const e = st.adjustStock(f.id, cur.country, qty, `Goods received${f.ref ? ' · ' + f.ref : ''}`, true, cur.id); if (e) { setErr(e); return; }
      st.notify(`${qty} units received at ${cur.name}`);
    } else if (modal === 'damaged') { const e = st.markDamaged(f.id, cur.country, qty, f.writeOff, cur.id); if (e) { setErr(e); return; } }
    else if (modal === 'count') { st.postCount(cur.id, Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v)]))); }
    else { const e = st.transferStock(f.id, f.wh, f.to, qty); if (e) { setErr(e); return; } }
    setModal(null);
  };
  const variances = modal === 'count' && cur ? Object.entries(counts).filter(([id, v]) => v !== '' && Number(v) !== qtyAt(cur, id, st)) : [];
  const titles = { adjust: 'Adjust stock', transfer: 'Transfer between warehouses', receive: 'Receive stock (goods receipt)', damaged: f.writeOff ? 'Write off damaged stock' : 'Move to damaged / unsellable', count: `Stock count · ${cur?.name ?? ''}` };
  const canEdit = st.can('inventory', 'edit');
  return (
    <>
      <PageHeader title="Inventory" sub="Available vs reserved stock per warehouse. Every movement needs a reason and is audited." actions={canEdit && view === 'stock' && <>
        <button className={btn.ghost} onClick={() => open('count')}><ClipboardCheck size={16} />Stock count</button>
        <button className={btn.ghost} onClick={() => open('transfer')}><ArrowLeftRight size={16} />Transfer</button>
        <button className={btn.ghost} onClick={() => open('damaged')}><ShieldAlert size={16} />Damaged</button>
        <button className={btn.ghost} onClick={() => open('adjust')}><SlidersHorizontal size={16} />Adjust</button>
        <button className={btn.primary} onClick={() => open('receive')}><PackagePlus size={16} />Receive stock</button>
      </>} />
      <div className="mb-4"><Tabs value={view} onChange={setView} items={[{ id: 'stock', label: 'Stock levels' }, { id: 'warehouses', label: 'Warehouses', count: st.warehouses.filter((w) => inScope(w.country, st.countryFilter)).length }]} /></div>
      {view === 'warehouses' ? <Warehouses /> : <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cols.map((c) => { const n = active.reduce((s, p) => s + (stock[p.id]?.[c] ?? 0), 0); const v = active.reduce((s, p) => s + (stock[p.id]?.[c] ?? 0) * p.cost, 0); const k = st.warehouses.filter((w) => w.country === c && w.active).length; return <Kpi key={c} label={`${COUNTRIES[c].flag} ${COUNTRIES[c].name.en}`} value={`${n} units`} hint={`${k} warehouse${k > 1 ? 's' : ''} · ${aed(v)} · ${lowCount(c)} low`} tone={lowCount(c) ? 'warn' : 'good'} icon={<WIcon size={17} />} />; })}
        <Kpi label="Damaged / quarantine" value={`${damagedTotal} units`} hint="excluded from available stock" tone={damagedTotal ? 'bad' : 'good'} icon={<ShieldAlert size={17} />} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Stock by warehouse" pad={false}>
          <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 p-4">
            <div className="relative w-full min-w-0 sm:w-auto sm:flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stock" className={cx(inputCls, 'ps-9')} aria-label="Search stock" /></div>
            <label className="flex min-h-[42px] items-center gap-2 rounded-xl border border-ink-200 px-3 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-brand" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Low only</label>
            <label className="flex min-h-[42px] items-center gap-2 rounded-xl border border-ink-200 ps-3 text-sm font-semibold text-ink-500" title="Default low-stock threshold per country">Alert ≤<input type="number" min={0} className="h-10 w-14 rounded-e-xl border-0 bg-transparent px-1 text-center font-bold text-ink outline-none" value={st.settings.lowStock} disabled={!canEdit} onChange={(e) => st.setSettings({ lowStock: Math.max(0, Number(e.target.value)) })} aria-label="Default low-stock threshold" /></label>
          </div>
          <DataTable<Product> rows={rows} rowKey={(p) => p.id} empty="No products match."
            columns={[
              { key: 'p', label: 'Product', mobile: 'title', render: (p) => <span className="flex items-center gap-3"><Thumb src={p.image} size={36} /><span className="min-w-0"><span className="block max-w-[220px] truncate font-semibold">{p.name.en}</span><span className="num block text-xs text-ink-500">{p.sku}</span></span></span> },
              ...whs.map((w) => ({ key: w.id, label: `${COUNTRIES[w.country].flag} ${w.id}`, render: (p: Product) => {
                if (!p.countries.includes(w.country)) return <span className="text-xs text-ink-500">Not sold</span>;
                const n = qtyAt(w, p.id, st); const total = stock[p.id]?.[w.country] ?? 0;
                const r = w.primary ? reserved[p.id + w.country] ?? 0 : 0; const dmg = w.primary ? st.damaged[p.id]?.[w.country] ?? 0 : 0;
                return <button className="inline-flex items-center gap-1.5" onClick={() => canEdit && open('adjust', p.id, w.id)} aria-label={`Adjust ${p.name.en} at ${w.name}`}><Pill tone={w.primary ? (total === 0 ? 'bad' : total <= lowAt(p) ? 'warn' : 'good') : n ? 'info' : 'mute'}>{n}</Pill>{r > 0 && <span className="num text-[11px] text-ink-500">{r} res.</span>}{dmg > 0 && <span className="num text-[11px] text-deal">{dmg} dmg</span>}</button>;
              } })),
            ]} />
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Stock count" action={canEdit && <button className={btn.sm} onClick={() => open('count')}>Start count</button>}>
            <p className="text-sm text-ink-700">Last full count: 24 Nov, Dubai warehouse. Variance of 2 units on 1 line, posted as an adjustment with reason "Count variance".</p>
            <p className="mt-2 text-sm text-ink-500">Next scheduled count: 1 Dec, Riyadh.</p>
          </Panel>
          <Panel title="Damaged / unsellable">
            {Object.entries(st.damaged).flatMap(([id, v]) => cols.filter((c) => (v[c] ?? 0) > 0).map((c) => ({ id, c, n: v[c]! }))).length ? (
              <ul className="grid gap-2 text-sm">{Object.entries(st.damaged).flatMap(([id, v]) => cols.filter((c) => (v[c] ?? 0) > 0).map((c) => ({ id, c, n: v[c]! }))).map(({ id, c, n }) => { const p = productById(id)!; const w = primaryOf(st.warehouses, c)!; return (
                <li key={id + c} className="flex items-center gap-3"><Thumb src={p.image} size={32} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name.en}</span><span className="text-xs text-ink-500">{w.id} · {n} unit{n > 1 ? 's' : ''}</span></span>{canEdit && <button className={btn.sm} onClick={() => { open('damaged', id, w.id); setF((x) => ({ ...x, id, wh: w.id, writeOff: true, qty: String(n) })); }}>Write off</button>}</li>
              ); })}</ul>
            ) : <p className="text-sm text-ink-500">Nothing in quarantine.</p>}
          </Panel>
          <Panel title="Recent movements">
            <ul className="grid gap-2 text-sm">{moves.slice(0, 6).map((m, i) => <li key={i} className="flex justify-between gap-3 border-b border-ink-100 pb-2 last:border-0"><span className="min-w-0"><span className="block font-semibold">{m.action}</span><span className="num block truncate text-xs text-ink-500">{m.target}</span></span><span className="shrink-0 text-xs text-ink-500">{m.at.slice(7)}</span></li>)}</ul>
          </Panel>
        </div>
      </div>
      </>}
      <Modal open={!!modal} onClose={() => setModal(null)} wide={modal === 'count'} title={modal ? titles[modal] : ''} footer={<><button className={btn.ghost} onClick={() => setModal(null)}>Cancel</button><button className={modal === 'damaged' ? btn.danger : btn.primary} onClick={submit}>{{ adjust: 'Post adjustment', transfer: 'Record transfer', receive: 'Post goods receipt', damaged: f.writeOff ? 'Write off' : 'Move to quarantine', count: variances.length ? `Post ${variances.length} variance${variances.length > 1 ? 's' : ''}` : 'Confirm count' }[modal ?? 'adjust']}</button></>}>
        {modal === 'count' && cur ? (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-3"><Field label="Warehouse" className="min-w-[200px]"><select className={inputCls} value={f.wh} onChange={(e) => { const w = wById(e.target.value); setF({ ...f, wh: w.id }); setCounts(Object.fromEntries(active.filter((p) => p.countries.includes(w.country)).map((p) => [p.id, String(qtyAt(w, p.id, st))]))); }}>{whOptions()}</select></Field><p className="text-sm text-ink-500">Enter what is physically on the shelf. Differences post as "Count variance".</p></div>
            <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
              {Object.keys(counts).map((id) => { const p = productById(id)!; const sys = qtyAt(cur, id, st); const diff = counts[id] === '' ? 0 : Number(counts[id]) - sys; return (
                <li key={id} className="flex items-center gap-3 px-3 py-2"><Thumb src={p.image} size={32} /><span className="min-w-0 flex-1 text-sm"><span className="block truncate font-semibold">{p.name.en}</span><span className="num text-xs text-ink-500">System {sys}</span></span>
                  {diff !== 0 && <span className={cx('num text-xs font-bold', diff > 0 ? 'text-ok' : 'text-deal')}>{diff > 0 ? '+' : ''}{diff}</span>}
                  <input className={cx(inputCls, '!w-20')} type="number" min={0} value={counts[id]} onChange={(e) => setCounts({ ...counts, [id]: e.target.value })} aria-label={`Counted ${p.name.en}`} /></li>
              ); })}
            </ul>
          </div>
        ) : cur && (
          <div className="grid gap-3">
            <Field label="Product"><select className={inputCls} value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })}>{active.map((p) => <option key={p.id} value={p.id}>{p.name.en} ({p.sku})</option>)}</select></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={modal === 'transfer' ? 'From' : 'Warehouse'}><select className={inputCls} value={f.wh} onChange={(e) => setF({ ...f, wh: e.target.value })} disabled={modal === 'damaged' && f.writeOff}>{whOptions()}</select></Field>
              {modal === 'transfer'
                ? <Field label="To"><select className={inputCls} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>{whOptions()}</select></Field>
                : modal === 'adjust' ? <Field label="Change (+ / −)"><input className={inputCls} type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} placeholder="-1" /></Field>
                : <Field label="Quantity"><input className={inputCls} type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>}
            </div>
            {modal === 'transfer' && <Field label="Quantity"><input className={inputCls} type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>}
            {modal === 'receive' && <Field label="Supplier delivery note / PO (optional)"><input className={inputCls} value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} placeholder="e.g. DN-55821" /></Field>}
            {modal === 'adjust' && <Field label="Reason (required)"><select className={inputCls} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}><option value="">Choose a reason</option>{['Goods received', 'Count variance', 'Customer return', 'Sample / marketing', 'Found in warehouse'].map((r) => <option key={r}>{r}</option>)}</select></Field>}
            {modal === 'damaged' && <div className="flex gap-2">{[false, true].map((w) => <button key={String(w)} onClick={() => setF({ ...f, writeOff: w })} aria-pressed={f.writeOff === w} className={cx('flex-1 rounded-xl border p-3 text-start text-sm', f.writeOff === w ? 'border-brand bg-brand-50' : 'border-ink-200')}><span className="block font-bold">{w ? 'Write off' : 'Quarantine'}</span><span className="text-xs text-ink-500">{w ? 'Remove from quarantine and post the loss' : 'Take out of sellable stock'}</span></button>)}</div>}
            <p className="text-sm text-ink-500">{modal === 'damaged' && f.writeOff ? <>In quarantine ({COUNTRIES[cur.country].name.en}): <span className="num font-semibold text-ink">{st.damaged[f.id]?.[cur.country] ?? 0}</span></> : <>Available at {cur.name}: <span className="num font-semibold text-ink">{qtyAt(cur, f.id, st)}</span>{modal === 'transfer' && wById(f.to) && <> · at {wById(f.to).name}: <span className="num font-semibold text-ink">{qtyAt(wById(f.to), f.id, st)}</span></>}</>}</p>
          </div>
        )}
        {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{err}</p>}
      </Modal>
    </>
  );
}
