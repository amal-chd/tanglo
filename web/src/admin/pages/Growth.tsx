import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Mail, Eye, ImagePlus, Pause, Play, MousePointerClick } from 'lucide-react';
import { useAdmin } from '../store';
import { useShop } from '../../store/shop';
import { CMS_PAGES, type CouponRow } from '../data';
import { DataTable, Field, Modal, PageHeader, Panel, Pill, btn, inputCls } from '../components/kit';
import { asset, cx } from '../../lib/format';
import type { Banner, CountryCode } from '../../lib/types';

const GALLERY = Array.from({ length: 12 }, (_, i) => asset(`images/p${i + 1}.jpg`));
const BG = ['#2453E0', '#EEE8DF', '#2B1B17', '#4C1D95', '#0F766E', '#E5484D'];

function BannerEditor({ b, onClose }: { b: Banner; onClose: () => void }) {
  const st = useAdmin();
  const [d, setD] = useState<Banner>(() => structuredClone(b));
  const [err, setErr] = useState('');
  const save = () => {
    if (!d.title.en.trim() || !d.title.ar.trim()) { setErr('Add the headline in English and Arabic.'); return; }
    if (!d.countries.length) { setErr('Choose at least one market.'); return; }
    st.saveBanner(d); onClose();
  };
  return (
    <Modal open onClose={onClose} wide title={useShop.getState().banners.some((x) => x.id === b.id) ? 'Edit banner' : 'New homepage banner'} footer={<><button className={btn.ghost} onClick={onClose}>Cancel</button><button className={btn.primary} onClick={save}>Save banner</button></>}>
      <div className="grid gap-4">
        <div className="relative overflow-hidden rounded-2xl p-5" style={{ background: d.bg, color: d.dark ? '#fff' : '#101828' }}>
          <img src={d.image} alt="" className="absolute inset-y-0 end-0 h-full w-2/5 object-cover opacity-90" style={{ maskImage: 'linear-gradient(to left, #000 50%, transparent)' }} />
          <div className="relative max-w-[60%]"><div className="text-[11px] font-bold uppercase tracking-[.16em] opacity-70">{d.kicker.en || 'Kicker'}</div><div className="mt-1 font-display text-2xl font-bold leading-tight">{d.title.en || 'Headline'}</div><div className="mt-1 text-sm opacity-80">{d.sub.en || 'Supporting line'}</div></div>
          <span className="absolute end-3 top-3 rounded-md bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white">Live preview</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kicker (English)"><input className={inputCls} value={d.kicker.en} onChange={(e) => setD({ ...d, kicker: { ...d.kicker, en: e.target.value } })} /></Field>
          <Field label="Kicker (Arabic)"><input dir="rtl" className={inputCls} value={d.kicker.ar} onChange={(e) => setD({ ...d, kicker: { ...d.kicker, ar: e.target.value } })} /></Field>
          <Field label="Headline (English)"><input className={inputCls} value={d.title.en} onChange={(e) => setD({ ...d, title: { ...d.title, en: e.target.value } })} /></Field>
          <Field label="Headline (Arabic)"><input dir="rtl" className={inputCls} value={d.title.ar} onChange={(e) => setD({ ...d, title: { ...d.title, ar: e.target.value } })} /></Field>
          <Field label="Supporting line (English)"><input className={inputCls} value={d.sub.en} onChange={(e) => setD({ ...d, sub: { ...d.sub, en: e.target.value } })} /></Field>
          <Field label="Supporting line (Arabic)"><input dir="rtl" className={inputCls} value={d.sub.ar} onChange={(e) => setD({ ...d, sub: { ...d.sub, ar: e.target.value } })} /></Field>
          <Field label="Link"><select className={inputCls} value={d.to} onChange={(e) => setD({ ...d, to: e.target.value })}>{[['/shop', 'All products'], ['/shop?cat=home', 'Category: Home'], ['/shop?cat=kitchen', 'Category: Kitchen'], ['/shop?cat=wellness', 'Category: Wellness'], ['/shop?cat=tech', 'Category: Tech'], ['/shop?cat=accessories', 'Category: Accessories'], ['/shop?sort=deal', 'Deals']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Status"><select className={inputCls} value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as Banner['status'] })}><option>Live</option><option>Scheduled</option><option>Paused</option></select></Field>
          <Field label="Starts"><input className={inputCls} value={d.starts} onChange={(e) => setD({ ...d, starts: e.target.value })} /></Field>
          <Field label="Ends"><input className={inputCls} value={d.ends} onChange={(e) => setD({ ...d, ends: e.target.value })} /></Field>
        </div>
        <div><span className="mb-1.5 block text-[12.5px] font-semibold text-ink-500">Markets</span><div className="flex flex-wrap gap-2">{(['AE', 'SA', 'IN'] as CountryCode[]).map((c) => <label key={c} className="flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-sm"><input type="checkbox" className="accent-brand" checked={d.countries.includes(c)} onChange={(e) => setD({ ...d, countries: e.target.checked ? [...d.countries, c] : d.countries.filter((x) => x !== c) })} />{c}</label>)}</div></div>
        <div><span className="mb-1.5 block text-[12.5px] font-semibold text-ink-500">Background</span><div className="flex flex-wrap gap-2">{BG.map((c) => <button key={c} onClick={() => setD({ ...d, bg: c, dark: c !== '#EEE8DF' })} aria-label={`Background ${c}`} aria-pressed={d.bg === c} className={cx('h-9 w-9 rounded-full border-2', d.bg === c ? 'border-ink ring-2 ring-brand-100' : 'border-white shadow-card')} style={{ background: c }} />)}</div></div>
        <div><span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-500"><ImagePlus size={14} />Image · media library</span><div className="grid grid-cols-6 gap-2">{GALLERY.map((g) => <button key={g} onClick={() => setD({ ...d, image: g })} aria-pressed={d.image === g} className={cx('aspect-square overflow-hidden rounded-lg border-2', d.image === g ? 'border-brand' : 'border-transparent')}><img src={g} alt="" className="h-full w-full object-cover" /></button>)}</div><p className="mt-1.5 text-xs text-ink-500">Uploads are resized and converted to WebP by the backend in production.</p></div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-deal" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

export function BannerManager({ compact }: { compact?: boolean }) {
  const st = useAdmin();
  useAdmin((s) => s.catalogVersion);
  const banners = useShop((s) => s.banners);
  const [edit, setEdit] = useState<Banner | null>(null);
  const canEdit = st.can('cms', 'edit') || st.can('marketing', 'edit');
  const blank = (): Banner => ({ id: 'b' + Date.now().toString(36), kicker: { en: 'New', ar: 'جديد' }, title: { en: '', ar: '' }, sub: { en: '', ar: '' }, image: GALLERY[8], to: '/shop', bg: BG[3], dark: true, countries: ['AE', 'SA', 'IN'], starts: '1 Dec', ends: '31 Dec', status: 'Scheduled', clicks: 0 });
  return (
    <Panel title="Homepage banners" action={compact ? <Link to="/admin/cms" className="text-sm font-bold text-brand">Manage</Link> : canEdit && <button className={btn.sm} onClick={() => setEdit(blank())}><Plus size={14} />New banner</button>}>
      <div className={cx('grid gap-3', compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-4')}>
        {banners.slice(0, compact ? 4 : undefined).map((b) => (
          <div key={b.id} className="overflow-hidden rounded-xl border border-ink-200">
            <div className="relative aspect-[16/9] overflow-hidden" style={{ background: b.bg }}>
              <img src={b.image} alt="" className="absolute inset-y-0 end-0 h-full w-1/2 object-cover" />
              <div className="relative max-w-[55%] p-3" style={{ color: b.dark ? '#fff' : '#101828' }}><div className="text-[9px] font-bold uppercase tracking-wider opacity-70">{b.kicker.en}</div><div className="font-display text-sm font-bold leading-tight">{b.title.en}</div></div>
            </div>
            <div className="grid gap-1.5 p-3 text-sm">
              <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{b.title.en}</span><Pill>{b.status}</Pill></span>
              <span className="text-xs text-ink-500">{b.countries.join(', ')} · {b.starts} – {b.ends}</span>
              <span className="flex items-center justify-between gap-2">
                <span className="num flex items-center gap-1 text-xs text-ink-500"><MousePointerClick size={12} />{b.clicks.toLocaleString()} clicks</span>
                {canEdit && !compact && <span className="flex gap-1">
                  <button className={btn.sm} onClick={() => setEdit(b)} aria-label={`Edit ${b.title.en}`}><Pencil size={13} /></button>
                  <button className={btn.sm} onClick={() => st.setBannerStatus(b.id, b.status === 'Live' ? 'Paused' : 'Live')} aria-label={b.status === 'Live' ? 'Pause' : 'Go live'}>{b.status === 'Live' ? <Pause size={13} /> : <Play size={13} />}</button>
                </span>}
              </span>
            </div>
          </div>
        ))}
      </div>
      {!compact && <p className="mt-3 text-xs text-ink-500">Live banners appear in the storefront hero for the markets selected, in the shopper's language.</p>}
      {edit && <BannerEditor b={edit} onClose={() => setEdit(null)} />}
    </Panel>
  );
}

const EMPTY: CouponRow = { code: '', type: 'Percent', value: 10, min: 0, countries: ['AE', 'SA', 'IN'], scope: 'All products', starts: '1 Dec', ends: '31 Dec', limit: 100, used: 0, active: true };
const TEMPLATES = [
  { name: 'Order confirmation', trigger: 'Order placed', en: 'Hi {name}, thanks for your order {order}. We will let you know when it ships.', ar: 'مرحبًا {name}، شكرًا لطلبك {order}. سنخبرك عند شحنه.' },
  { name: 'Order dispatched', trigger: 'Stage: Dispatched', en: 'Good news, {order} is on its way. Track it with {courier}.', ar: 'خبر سار، طلبك {order} في الطريق. تتبعه برقم {courier}.' },
  { name: 'Refund processed', trigger: 'Refund approved', en: 'We refunded {amount} to your original payment method.', ar: 'أعدنا {amount} إلى وسيلة الدفع الأصلية.' },
  { name: 'Support reply', trigger: 'Agent reply', en: 'There is a new reply on your ticket {ticket}.', ar: 'يوجد رد جديد على تذكرتك {ticket}.' },
  { name: 'Low stock alert (staff)', trigger: 'Stock ≤ 3', en: '{sku} is down to {qty} units at {warehouse}.', ar: '{sku} انخفض إلى {qty} وحدات في {warehouse}.' },
];

export function Marketing() {
  const st = useAdmin();
  const [edit, setEdit] = useState<CouponRow | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [err, setErr] = useState('');
  const [tpl, setTpl] = useState<(typeof TEMPLATES)[number] | null>(null);
  const [templates, setTemplates] = useState(TEMPLATES);
  const [tplEdit, setTplEdit] = useState(false);
  return (
    <>
      <PageHeader title="Marketing" sub="Coupons, banners and customer messages. Checkout enforces usage limits, minimum cart, country and dates." actions={st.can('marketing', 'create') && <button className={btn.primary} onClick={() => { setErr(''); setIsNew(true); setEdit({ ...EMPTY }); }}><Plus size={16} />New coupon</button>} />
      <Panel title="Coupons" pad={false}>
        <DataTable<CouponRow> rows={st.coupons} rowKey={(c) => c.code}
          columns={[
            { key: 'c', label: 'Code', mobile: 'title', render: (c) => <span className="num rounded-md bg-ink-100 px-2 py-1 font-bold">{c.code}</span> },
            { key: 'o', label: 'Offer', render: (c) => (c.type === 'Percent' ? `${c.value}% off` : c.type === 'Fixed' ? `${c.value} AED off` : 'Free delivery') + (c.min ? ` · min ${c.min} AED` : '') },
            { key: 's', label: 'Applies to', render: (c) => c.scope },
            { key: 'cty', label: 'Countries', render: (c) => c.countries.join(', ') },
            { key: 'd', label: 'Valid', render: (c) => `${c.starts} – ${c.ends}` },
            { key: 'u', label: 'Usage', render: (c) => <span className="inline-flex items-center gap-2"><span className="num text-xs">{c.used}/{c.limit || '∞'}</span>{c.limit > 0 && <span className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-100"><span className="block h-full bg-brand" style={{ width: `${Math.min(100, (c.used / c.limit) * 100)}%` }} /></span>}</span> },
            { key: 'st', label: 'Status', render: (c) => st.can('marketing', 'edit') ? <button onClick={() => st.toggleCoupon(c.code)} aria-label={`Toggle ${c.code}`}><Pill>{c.active ? 'Active' : 'Paused'}</Pill></button> : <Pill>{c.active ? 'Active' : 'Paused'}</Pill> },
            { key: 'e', label: '', mobile: 'hide', render: (c) => st.can('marketing', 'edit') && <button className={btn.sm} onClick={() => { setErr(''); setIsNew(false); setEdit({ ...c }); }} aria-label="Edit"><Pencil size={14} /></button> },
          ]} />
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <BannerManager compact />
        <Panel title="Email templates (EN / AR)" pad={false}>
          <ul className="divide-y divide-ink-100">
            {templates.map((t) => <li key={t.name} className="flex items-center justify-between gap-3 px-5 py-3"><span className="flex min-w-0 items-center gap-3"><Mail size={16} className="shrink-0 text-brand" /><span className="min-w-0"><span className="block text-sm font-semibold">{t.name}</span><span className="block text-xs text-ink-500">{t.trigger}</span></span></span><button className={btn.sm} onClick={() => { setTplEdit(false); setTpl(t); }}><Eye size={14} />Open</button></li>)}
          </ul>
        </Panel>
      </div>
      <p className="mt-3 text-xs text-ink-500">Promotional messages go only to customers who opted in. WhatsApp/SMS campaigns, loyalty and abandoned-cart automations are optional phase 2 items.</p>

      {edit && (
        <Modal open onClose={() => setEdit(null)} title={isNew ? 'New coupon' : `Edit ${edit.code}`} footer={<><button className={btn.ghost} onClick={() => setEdit(null)}>Cancel</button><button className={btn.primary} onClick={() => { if (isNew && st.coupons.some((c) => c.code === edit.code)) { setErr('That code already exists'); return; } const e = st.saveCoupon(edit); if (e) setErr(e); else setEdit(null); }}>{isNew ? 'Create coupon' : 'Save'}</button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code"><input className={cx(inputCls, 'num uppercase')} value={edit.code} disabled={!isNew} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="SUMMER20" /></Field>
            <Field label="Type"><select className={inputCls} value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as CouponRow['type'] })}><option>Percent</option><option>Fixed</option><option>Free delivery</option></select></Field>
            <Field label={edit.type === 'Percent' ? 'Discount (%)' : 'Discount (AED)'}><input className={inputCls} type="number" value={edit.value} disabled={edit.type === 'Free delivery'} onChange={(e) => setEdit({ ...edit, value: Number(e.target.value) })} /></Field>
            <Field label="Minimum cart (AED)"><input className={inputCls} type="number" value={edit.min} onChange={(e) => setEdit({ ...edit, min: Number(e.target.value) })} /></Field>
            <Field label="Starts"><input className={inputCls} value={edit.starts} onChange={(e) => setEdit({ ...edit, starts: e.target.value })} /></Field>
            <Field label="Ends"><input className={inputCls} value={edit.ends} onChange={(e) => setEdit({ ...edit, ends: e.target.value })} /></Field>
            <Field label="Usage limit (0 = no limit)"><input className={inputCls} type="number" value={edit.limit} onChange={(e) => setEdit({ ...edit, limit: Number(e.target.value) })} /></Field>
            <Field label="Applies to"><select className={inputCls} value={edit.scope} onChange={(e) => setEdit({ ...edit, scope: e.target.value })}>{['All products', 'Category: Home', 'Category: Kitchen', 'Category: Wellness', 'Category: Tech', 'Standard delivery'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <div className="sm:col-span-2"><span className="mb-1.5 block text-[12.5px] font-semibold text-ink-500">Countries</span><div className="flex flex-wrap gap-2">{(['AE', 'SA', 'IN'] as CountryCode[]).map((c) => <label key={c} className="flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-sm"><input type="checkbox" className="accent-brand" checked={edit.countries.includes(c)} onChange={(e) => setEdit({ ...edit, countries: e.target.checked ? [...edit.countries, c] : edit.countries.filter((x) => x !== c) })} />{c}</label>)}</div></div>
            {err && <p className="text-sm text-deal sm:col-span-2" role="alert">{err}</p>}
          </div>
        </Modal>
      )}
      <Modal open={!!tpl} onClose={() => setTpl(null)} title={tpl?.name ?? ''} wide footer={tplEdit ? <><button className={btn.ghost} onClick={() => setTplEdit(false)}>Cancel</button><button className={btn.primary} onClick={() => { if (tpl) { setTemplates(templates.map((x) => (x.name === tpl.name ? tpl : x))); st.log('Email template updated', tpl.name); st.notify('Template saved in both languages'); } setTplEdit(false); }}>Save template</button></> : <><button className={btn.ghost} onClick={() => setTpl(null)}>Close</button>{st.can('marketing', 'edit') && <button className={btn.primary} onClick={() => setTplEdit(true)}><Pencil size={15} />Edit</button>}</>}>
        {tpl && <div className="grid gap-3">
          <p className="text-xs text-ink-500">Trigger: <span className="font-semibold text-ink-700">{tpl.trigger}</span> · Placeholders in braces are filled in when the email is sent.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-ink-200 p-4"><div className="mb-2 text-xs font-bold text-ink-500">ENGLISH</div>{tplEdit ? <textarea className={cx(inputCls, '!min-h-[110px] py-2')} value={tpl.en} onChange={(e) => setTpl({ ...tpl, en: e.target.value })} /> : <p className="text-sm">{tpl.en}</p>}</div>
            <div className="rounded-xl border border-ink-200 p-4" dir="rtl"><div className="mb-2 text-xs font-bold text-ink-500">العربية</div>{tplEdit ? <textarea dir="rtl" className={cx(inputCls, '!min-h-[110px] py-2')} value={tpl.ar} onChange={(e) => setTpl({ ...tpl, ar: e.target.value })} /> : <p className="text-sm">{tpl.ar}</p>}</div>
          </div>
        </div>}
      </Modal>
    </>
  );
}

export function Cms() {
  const st = useAdmin();
  const [pages, setPages] = useState(CMS_PAGES.map((p) => ({ ...p })));
  const [edit, setEdit] = useState<(typeof CMS_PAGES)[number] | null>(null);
  const [en, setEn] = useState('');
  const [ar, setAr] = useState('');
  const canEdit = st.can('cms', 'edit');
  const save = (publish: boolean) => {
    if (!edit) return;
    if (publish && (!en.trim() || !ar.trim())) { st.notify('Publishing needs both English and Arabic text'); return; }
    setPages(pages.map((p) => (p.title === edit.title ? { ...p, en: publish ? 'Published' : 'Draft', ar: publish ? 'Published' : ar.trim() ? 'In review' : p.ar, updated: 'just now' } : p)));
    st.log(publish ? 'Page published' : 'Page saved as draft', edit.title);
    st.notify(publish ? 'Published in English and Arabic' : 'Saved as draft');
    setEdit(null);
  };
  return (
    <>
      <PageHeader title="Content" sub="Edit predefined storefront sections in English and Arabic. A drag-and-drop page builder is an advanced, separately scoped feature." />
      <BannerManager />
      <Panel title="Pages, policies and navigation" pad={false} className="mt-4">
        <DataTable rows={pages} rowKey={(p) => p.title} onRow={canEdit ? (p) => { setEdit(p); setEn(p.en === 'Needs legal text' ? '' : `${p.title} content in English.`); setAr(p.ar === 'Published' ? `محتوى ${p.title} بالعربية.` : ''); } : undefined}
          columns={[
            { key: 't', label: 'Content', mobile: 'title', render: (p) => <span className="font-semibold">{p.title}</span> },
            { key: 'a', label: 'Area', render: (p) => p.area },
            { key: 'en', label: 'English', render: (p) => <Pill>{p.en}</Pill> },
            { key: 'ar', label: 'Arabic', render: (p) => <Pill>{p.ar}</Pill> },
            { key: 'u', label: 'Updated', render: (p) => p.updated },
          ]} />
      </Panel>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="Product SEO"><p className="text-sm text-ink-700">Slugs, meta titles, descriptions and Arabic alternate-language tags are edited per product (Products → Edit → SEO). <strong>4 products</strong> still need an Arabic meta description.</p></Panel>
        <Panel title="Localisation"><p className="text-sm text-ink-700">Only approved English and Arabic content is published. Legal pages stay blocked until the client supplies approved wording.</p></Panel>
      </div>
      {edit && (
        <Modal open onClose={() => setEdit(null)} wide title={`Edit · ${edit.title}`} footer={<><button className={btn.ghost} onClick={() => save(false)}>Save draft</button><button className={btn.primary} onClick={() => save(true)}>Publish both languages</button></>}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="English"><textarea className={cx(inputCls, '!min-h-[180px] py-2')} value={en} onChange={(e) => setEn(e.target.value)} /></Field>
            <Field label="Arabic"><textarea dir="rtl" className={cx(inputCls, '!min-h-[180px] py-2')} value={ar} onChange={(e) => setAr(e.target.value)} placeholder="أدخل النص العربي المعتمد" /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
