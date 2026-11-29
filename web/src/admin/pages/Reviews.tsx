import { useState } from 'react';
import { Check, X, Star } from 'lucide-react';
import { useAdmin } from '../store';
import { useShop } from '../../store/shop';
import { productById } from '../../data/catalog';
import { Kpi, PageHeader, Panel, Pill, Tabs, Thumb, btn } from '../components/kit';
import { cx } from '../../lib/format';
import type { Review } from '../../lib/types';

type Tab = 'pending' | 'published' | 'rejected';

function Stars({ n }: { n: number }) {
  return <span className="inline-flex" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={13} className={i <= n ? 'fill-amber-400 text-amber-400' : 'fill-ink-200 text-ink-200'} />)}</span>;
}

export default function Reviews() {
  const st = useAdmin();
  useAdmin((s) => s.catalogVersion);
  const reviews = useShop((s) => s.reviews);
  const [tab, setTab] = useState<Tab>('pending');
  const of: Record<Tab, (r: Review) => boolean> = { pending: (r) => !r.approved && !r.rejected, published: (r) => r.approved, rejected: (r) => !!r.rejected };
  const list = reviews.filter(of[tab]);
  const canEdit = st.can('reviews', 'edit');
  const avg = reviews.filter((r) => r.approved).reduce((s, r, _, a) => s + r.stars / a.length, 0);
  return (
    <>
      <PageHeader title="Reviews" sub="Customer reviews are held for moderation before they appear on the product page. Approved reviews show a verified-purchase badge." />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Awaiting moderation" value={String(reviews.filter(of.pending).length)} tone="warn" icon={<Star size={17} />} />
        <Kpi label="Published" value={String(reviews.filter(of.published).length)} tone="good" icon={<Check size={17} />} />
        <Kpi label="Average rating" value={avg.toFixed(1)} hint="published reviews" icon={<Star size={17} />} />
        <Kpi label="Rejected" value={String(reviews.filter(of.rejected).length)} hint="spam, abuse, off-topic" icon={<X size={17} />} />
      </div>
      <Panel pad={false}>
        <div className="border-b border-ink-100 p-4"><Tabs value={tab} onChange={setTab} items={[{ id: 'pending', label: 'Pending', count: reviews.filter(of.pending).length }, { id: 'published', label: 'Published', count: reviews.filter(of.published).length }, { id: 'rejected', label: 'Rejected', count: reviews.filter(of.rejected).length }]} /></div>
        {list.length ? (
          <ul className="divide-y divide-ink-100">
            {list.map((r) => {
              const p = productById(r.productId);
              return (
                <li key={r.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-start sm:p-5">
                  <div className="flex min-w-0 gap-3">
                    {p && <Thumb src={p.image} size={48} />}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><Stars n={r.stars} /><span className="text-sm font-bold">{r.title.en}</span></div>
                      <p className="mt-1 text-sm text-ink-700">{r.text.en}</p>
                      <p className="mt-1.5 text-xs text-ink-500">{r.author.en} · {r.date} · on <span className="font-semibold text-ink-700">{p?.name.en}</span></p>
                    </div>
                  </div>
                  <div className={cx('flex flex-wrap gap-2', 'sm:justify-end')}>
                    {tab === 'pending' && canEdit && <><button className={btn.sm} onClick={() => st.moderateReview(r.id!, true)}><Check size={14} />Approve</button><button className={cx(btn.sm, 'text-deal')} onClick={() => st.moderateReview(r.id!, false)}><X size={14} />Reject</button></>}
                    {tab === 'published' && <>{canEdit && <button className={btn.sm} onClick={() => st.moderateReview(r.id!, false)}><X size={14} />Unpublish</button>}<Pill tone="good">Live</Pill></>}
                    {tab === 'rejected' && canEdit && <button className={btn.sm} onClick={() => st.moderateReview(r.id!, true)}><Check size={14} />Publish anyway</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="p-10 text-center text-sm text-ink-500">{tab === 'pending' ? 'Nothing waiting. New reviews from the storefront show up here.' : 'No reviews here.'}</p>}
      </Panel>
    </>
  );
}
