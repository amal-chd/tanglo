import { useState } from 'react';
import { ChevronDown, Mail, MessageCircle, Phone, CheckCircle2 } from 'lucide-react';
import { POLICIES } from '../../data/catalog';
import { useT } from '../../lib/i18n';
import { cx, money, pick } from '../../lib/format';
import { useCountry, useShop } from '../../store/shop';
import { WishlistGrid } from './Account';

function Item({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-ink-200 last:border-0">
      <button className="flex w-full items-center justify-between gap-4 py-4 text-start font-bold" aria-expanded={open} onClick={() => setOpen(!open)}>{q}<ChevronDown size={18} className={cx('shrink-0 transition', open && 'rotate-180')} /></button>
      {open && <p className="pb-4 text-sm leading-relaxed text-ink-700">{a}</p>}
    </div>
  );
}

export function Help() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  const c = useCountry();
  const form = useShop((s) => s.form);
  const [ticket, setTicket] = useState<string | null>(null);
  const submitTicket = useShop((s) => s.submitTicket);
  const faqs: [string, string][] = [
    [t('faqQ1'), t('faqA1', { d: pick(c.delivery.standard, lang) })],
    [t('faqQ2'), t('faqA2')],
    [t('faqQ3'), t('faqA3', { m: money(1500, c) })],
    [lang === 'ar' ? 'هل تُحفظ بيانات بطاقتي؟' : 'Is my card data stored?', lang === 'ar' ? 'لا. تتولى شركة الدفع بيانات البطاقة ونحفظ مرجع الدفع وحالته فقط.' : 'No. Card details are handled by the payment provider. We store only the payment reference and status.'],
  ];
  return (
    <div className="wrap">
      <div className="mt-5 rounded-3xl bg-brand p-6 text-white md:p-10"><h1 className="font-display text-3xl font-bold">{t('helpCentre')}</h1><p className="mt-1 text-white/80">{t('trust4s')}</p></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5"><h2 className="mb-1 text-lg font-extrabold">{t('faq')}</h2>{faqs.map(([q, a]) => <Item key={q} q={q} a={a} />)}</section>
        <section className="card grid content-start gap-4 p-5">
          <h2 className="text-lg font-extrabold">{t('contactUs')}</h2>
          <div className="grid gap-2 text-sm">
            <span className="flex items-center gap-2"><Phone size={16} className="text-brand" /><span className="num select-all">+971 4 000 0000</span></span>
            <span className="flex items-center gap-2"><MessageCircle size={16} className="text-brand" /><span className="num select-all">WhatsApp +971 50 000 0000</span></span>
            <span className="flex items-center gap-2"><Mail size={16} className="text-brand" /><span className="select-all">support@tanglo.example</span></span>
          </div>
          {ticket ? (
            <p className="flex items-center gap-2 rounded-xl bg-ok-50 p-3 text-sm font-semibold text-ok" role="status"><CheckCircle2 size={18} />{t('ticketSent', { t: ticket })}</p>
          ) : (
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const message = String(f.get('message') ?? '').trim();
              setTicket(submitTicket({ name: String(f.get('name')), email: String(f.get('email')), subject: String(f.get('subject') || message.slice(0, 48)), message }));
            }}>
              <label className="label">{t('fullName')}<input name="name" className="input text-ink" defaultValue={form.name} required /></label>
              <label className="label">{t('email')}<input name="email" className="input text-ink" type="email" defaultValue={form.email} required /></label>
              <label className="label">{t('subject')}<input name="subject" className="input text-ink" placeholder={lang === 'ar' ? 'مثال: موعد التوصيل' : 'e.g. Delivery time slot'} /></label>
              <label className="label">{t('message')}<textarea name="message" className="input min-h-[110px] py-3 text-ink" required /></label>
              <button className="btn-primary">{t('send')}</button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export function Policies() {
  const t = useT();
  const lang = useShop((s) => s.lang);
  return (
    <div className="wrap">
      <h1 className="mt-5 text-2xl font-extrabold">{t('policies')}</h1>
      <p className="mt-1 text-sm text-ink-500">{lang === 'ar' ? 'نصوص مؤقتة. يجب أن يوفر العميل النص القانوني النهائي ويعتمده.' : 'Placeholder wording. Final legal text must be supplied and approved by the client.'}</p>
      <section className="card mt-4 p-5">{POLICIES.map((p) => <Item key={p.title.en} q={pick(p.title, lang)} a={pick(p.body, lang)} />)}</section>
    </div>
  );
}

export function Wishlist() {
  const t = useT();
  return <div className="wrap"><h1 className="mb-4 mt-5 text-2xl font-extrabold">{t('wishlist')}</h1><WishlistGrid /></div>;
}
