import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { X, TrendingUp, TrendingDown } from 'lucide-react';
import { cx, initials } from '../../lib/format';

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0"><h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>{sub && <p className="mt-1 text-sm text-ink-500">{sub}</p>}</div>
      {actions && <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0 [&>*]:whitespace-nowrap">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, pad = true }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('min-w-0 rounded-2xl border border-ink-200/80 bg-white shadow-card', className)}>
      {title && <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5"><h2 className="text-[15px] font-bold">{title}</h2>{action}</div>}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, delta, hint, tone = 'neutral', icon, spark }: { label: string; value: string; delta?: number; hint?: string; tone?: 'neutral' | 'good' | 'warn' | 'bad'; icon?: ReactNode; spark?: number[] }) {
  return (
    <div className="min-w-0 rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-ink-500">{label}</span>
        {icon && <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg', { neutral: 'bg-brand-50 text-brand', good: 'bg-ok-50 text-ok', warn: 'bg-warn-50 text-warn', bad: 'bg-red-50 text-deal' }[tone])}>{icon}</span>}
      </div>
      <div className="num mt-1 whitespace-nowrap font-display text-[clamp(18px,5.2vw,22px)] font-bold leading-tight sm:text-[26px]">{value}</div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-xs">
          {delta !== undefined && <span className={cx('num flex items-center gap-0.5 font-bold', delta >= 0 ? 'text-ok' : 'text-deal')}>{delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{Math.abs(delta)}%</span>}
          {hint && <span className="text-ink-500">{hint}</span>}
        </span>
        {spark && <Sparkline data={spark} />}
      </div>
    </div>
  );
}

const PILL: Record<string, string> = {
  good: 'bg-ok-50 text-ok', warn: 'bg-warn-50 text-warn', bad: 'bg-red-50 text-deal', info: 'bg-brand-50 text-brand', mute: 'bg-ink-100 text-ink-500',
};
export function toneOf(s: string): keyof typeof PILL {
  if (/fail|declined|blocked|degraded|needs legal|high|suspended|cancel|out of stock/i.test(s)) return 'bad';
  if (/paid|delivered|reconciled|connected|resolved|published|live|active|collected|approved|in stock|completed/i.test(s)) return 'good';
  if (/pending|due|refund|review|scheduled|queued|medium|transit|dispatched|low stock|draft|packed/i.test(s)) return 'warn';
  if (/not |paused|off|unassigned|phase/i.test(s)) return 'mute';
  return 'info';
}
export function Pill({ children, tone }: { children: ReactNode; tone?: keyof typeof PILL }) {
  const t = tone ?? toneOf(String(children));
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-bold', PILL[t])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{children}</span>;
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const colors = ['#DCE6FA', '#F5D0C5', '#D8F0DF', '#EBDDF7', '#F7E7B8', '#CDEFEF'];
  const col = colors[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length];
  return <span className="inline-grid shrink-0 place-items-center rounded-full font-bold text-ink" style={{ width: size, height: size, background: col, fontSize: size * 0.36 }} aria-hidden>{initials(name)}</span>;
}

export function Thumb({ src, size = 40 }: { src: string; size?: number }) {
  return <img src={src} alt="" className="shrink-0 rounded-lg bg-ink-100 object-cover" style={{ width: size, height: size }} />;
}

export interface Column<T> { key: string; label: string; render: (row: T) => ReactNode; className?: string; mobile?: 'title' | 'sub' | 'hide' | 'row' }

/** Table on desktop, stacked cards on phones. Mark one column `mobile: 'title'`. */
export function DataTable<T>({ rows, columns, rowKey, onRow, empty = 'Nothing to show', selected }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; onRow?: (r: T) => void; empty?: string; selected?: string }) {
  if (!rows.length) return <div className="p-10 text-center text-sm text-ink-500">{empty}</div>;
  const title = columns.find((c) => c.mobile === 'title');
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100 bg-ink-50/70">{columns.map((c) => <th key={c.key} className={cx('whitespace-nowrap px-4 py-2.5 text-start text-[11.5px] font-bold uppercase tracking-wide text-ink-500', c.className)}>{c.label}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={cx('border-b border-ink-100 last:border-0', onRow && 'cursor-pointer hover:bg-ink-50', selected === rowKey(r) && 'bg-brand-50/60')}>
                {columns.map((c) => <td key={c.key} className={cx('whitespace-nowrap px-4 py-3 align-middle', c.className)}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-ink-100 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={cx('grid gap-2 p-4', onRow && 'cursor-pointer active:bg-ink-50')}>
            {title && <div className="font-semibold">{title.render(r)}</div>}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
              {columns.filter((c) => c !== title && c.mobile !== 'hide').map((c) => (
                <div key={c.key} className="contents"><dt className="text-ink-500">{c.label}</dt><dd className="min-w-0 text-end">{c.render(r)}</dd></div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-rail/50 md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby={id} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('safe-bottom flex max-h-[92dvh] w-full min-w-0 animate-up flex-col rounded-t-3xl bg-white md:rounded-2xl', wide ? 'md:max-w-3xl' : 'md:max-w-lg')}>
        <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-4"><h2 id={id} className="min-w-0 truncate text-base font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-ink-100"><X size={18} /></button></div>
        <div className="min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return <label className={cx('grid gap-1.5 text-[12.5px] font-semibold text-ink-500', className)}>{label}{children}{hint && <span className="font-normal text-ink-500">{hint}</span>}</label>;
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="flex min-w-0 max-w-full gap-1 overflow-x-auto scrollbar-none" role="tablist">
      {items.map((it) => (
        <button key={it.id} role="tab" aria-selected={value === it.id} onClick={() => onChange(it.id)} className={cx('flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold', value === it.id ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink-100')}>
          {it.label}{it.count !== undefined && <span className={cx('num rounded-full px-1.5 text-[11px]', value === it.id ? 'bg-white/20' : 'bg-ink-100')}>{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Sparkline({ data, color = '#2453E0' }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1), min = Math.min(...data, 0);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 64},${20 - ((v - min) / (max - min || 1)) * 18 - 1}`).join(' ');
  return <svg width="64" height="20" viewBox="0 0 64 20" aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

/** Area chart with grid, axis labels and a hover readout. */
export function AreaChart({ data, labels, format, height = 220 }: { data: number[]; labels: string[]; format: (n: number) => string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the real pixel width so axis text stays legible on phones.
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const W = w, H = w < 480 ? Math.min(height, 190) : height, L = w < 480 ? 40 : 52, R = 12, T = 14, B = 26;
  const niceMax = (() => { const m = Math.max(...data, 1); const p = Math.pow(10, Math.floor(Math.log10(m))); return Math.ceil(m / p) * p; })();
  const x = (i: number) => L + (i / Math.max(1, data.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / niceMax) * (H - T - B);
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const gid = useId().replace(/:/g, '');
  return (
    <div className="relative" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Chart" onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2453E0" stopOpacity=".22" /><stop offset="1" stopColor="#2453E0" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}><line x1={L} x2={W - R} y1={y(niceMax * f)} y2={y(niceMax * f)} stroke="#E4E7EC" strokeDasharray={f ? '3 4' : undefined} />
            <text x={L - 8} y={y(niceMax * f) + 4} textAnchor="end" fontSize="11" fill="#667085">{format(niceMax * f)}</text></g>
        ))}
        <path d={`${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke="#2453E0" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        {labels.map((_, i) => { const step = Math.ceil(labels.length / (W < 480 ? 4 : 7)); return ((i % step === 0 && labels.length - 1 - i >= step) || i === labels.length - 1); }).map((show, i) => show && <text key={i} x={x(i)} y={H - 6} textAnchor={i === labels.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} fontSize="11" fill="#667085">{labels[i]}</text>)}
        <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="4.5" fill="#2453E0" stroke="#fff" strokeWidth="2" />
        {data.map((_, i) => <rect key={i} x={x(i) - (W - L - R) / data.length / 2} y={T} width={(W - L - R) / data.length} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} />)}
        {hover !== null && <><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#101828" strokeOpacity=".25" /><circle cx={x(hover)} cy={y(data[hover])} r="4" fill="#2453E0" stroke="#fff" strokeWidth="2" /></>}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-pop" style={{ left: `${(x(hover) / W) * 100}%`, transform: 'translateX(-50%)' }}>
          <div className="text-white/70">{labels[hover]}</div><div className="num font-bold">{format(data[hover])}</div>
        </div>
      )}
    </div>
  );
}

export function BarList({ items, format }: { items: { label: string; value: number; color?: string }[]; format: (n: number) => string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="grid gap-3">
      {items.map((it) => (
        <div key={it.label} className="grid gap-1">
          <div className="flex justify-between gap-3 text-[13px]"><span className="truncate">{it.label}</span><span className="num font-semibold">{format(it.value)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: it.color ?? '#2453E0' }} /></div>
        </div>
      ))}
    </div>
  );
}

export function Donut({ parts, center }: { parts: { label: string; value: number; color: string }[]; center: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  let acc = 0;
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0" role="img" aria-label="Payment mix">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#F2F4F7" strokeWidth="14" />
        {parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.label} cx="55" cy="55" r={r} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 55 55)" />; acc += len; return el; })}
        <text x="55" y="59" textAnchor="middle" fontSize="15" fontWeight="700" fill="#101828">{center}</text>
      </svg>
      <ul className="grid gap-2 text-[13px]">
        {parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.label}<span className="num font-semibold">{Math.round((p.value / total) * 100)}%</span></li>)}
      </ul>
    </div>
  );
}

export function Steps({ steps, current, cancelled }: { steps: string[]; current: number; cancelled?: boolean }) {
  return (
    <ol className="flex overflow-x-auto pb-1 scrollbar-none">
      {steps.map((s, i) => (
        <li key={s} className="flex min-w-[78px] flex-1 flex-col items-center gap-1 text-center">
          <div className="flex w-full items-center">
            <span className={cx('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= current && !cancelled ? 'bg-brand' : 'bg-ink-200')} />
            <span className={cx('num grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold', cancelled ? 'bg-ink-200 text-ink-500' : i < current ? 'bg-brand text-white' : i === current ? 'bg-brand text-white ring-4 ring-brand-100' : 'bg-ink-100 text-ink-500')}>{i + 1}</span>
            <span className={cx('h-0.5 flex-1', i === steps.length - 1 ? 'opacity-0' : i < current && !cancelled ? 'bg-brand' : 'bg-ink-200')} />
          </div>
          <span className={cx('text-[11px] leading-tight', i === current ? 'font-bold' : 'text-ink-500')}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

export const btn = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 min-h-[40px] text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-40',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-4 min-h-[40px] text-sm font-bold text-ink hover:bg-ink-50 disabled:opacity-40',
  danger: 'inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 min-h-[40px] text-sm font-bold text-deal hover:bg-red-50 disabled:opacity-40',
  sm: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 min-h-[32px] text-[12.5px] font-bold text-ink hover:bg-ink-50 disabled:opacity-40',
};
export const inputCls = 'w-full min-h-[42px] rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand-50';
