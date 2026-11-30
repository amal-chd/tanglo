import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, FileSpreadsheet, FileText, Info } from 'lucide-react';
import { useAdmin } from '../store';
import { Modal, btn } from './kit';
import { csvBlob, deliver, slug, toCsv, toXlsx, type ExportFormat, type ExportTable } from '../../lib/export';
import { isoDay } from '../reports';
import { cx } from '../../lib/format';

const fmtCell = (v: unknown, num?: string) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'number' && num === 'money' ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v));

/** Export one or more tables. Excel writes one sheet per table; CSV writes the sheet on screen. */
export function ExportModal({ open, onClose, tables, name, scope }: { open: boolean; onClose: () => void; tables: ExportTable[] | (() => ExportTable[]); name: string; scope?: string }) {
  if (!open) return null;
  return <ExportBody onClose={onClose} tables={typeof tables === 'function' ? tables() : tables} name={name} scope={scope} />;
}

function ExportBody({ onClose, tables, name, scope }: { onClose: () => void; tables: ExportTable[]; name: string; scope?: string }) {
  const st = useAdmin();
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [sheet, setSheet] = useState(0);
  const [keys, setKeys] = useState<string[][]>(() => tables.map((t) => t.columns.map((c) => c.key)));
  const [done, setDone] = useState('');
  useEffect(() => setDone(''), [format, sheet, keys]);
  const t = tables[sheet];
  const on = keys[sheet] ?? [];
  const cols = t.columns.filter((c) => on.includes(c.key));
  const rows = tables.reduce((s, x) => s + x.rows.length, 0);
  const file = `tanglo-${slug(name)}-${isoDay(0)}`;
  const csv = useMemo(() => toCsv(t, on), [t, on]);
  const toggle = (k: string) => setKeys(keys.map((ks, i) => (i !== sheet ? ks : ks.includes(k) ? ks.filter((x) => x !== k) : t.columns.map((c) => c.key).filter((x) => x === k || ks.includes(x)))));

  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!on.length || busy) return;
    const fname = format === 'xlsx' ? `${file}.xlsx` : `${file}${tables.length > 1 ? '-' + slug(t.title) : ''}.csv`;
    const blob = format === 'xlsx' ? toXlsx(tables.map((tb, i) => ({ table: tb, keys: keys[i] })).filter((x) => x.keys.length)) : csvBlob(csv);
    setBusy(true);
    const r = await deliver(fname, blob);
    setBusy(false);
    if (r.ok) st.logExport(name, format === 'xlsx' ? rows : t.rows.length, format, 'download');
    setDone(r.msg);
  };
  const copy = () => {
    if (!on.length) return;
    const fallback = () => setDone('Copy is blocked here. Select a preview cell range instead, or download the file.');
    try { navigator.clipboard.writeText(csv).then(() => { st.logExport(name, t.rows.length, 'csv', 'copy'); setDone(`Copied ${t.rows.length} rows as CSV. Paste into Excel or Google Sheets.`); }, fallback); } catch { fallback(); }
  };

  return (
    <Modal open onClose={onClose} wide title={`Export ${name}`} footer={<>
      <button className={cx(btn.ghost, 'me-auto')} onClick={onClose}>Close</button>
      <button className={btn.ghost} onClick={copy} disabled={!on.length}><Copy size={16} />Copy CSV</button>
      <button className={btn.primary} onClick={download} disabled={!on.length || busy}><Download size={16} />Download {format === 'xlsx' ? 'Excel' : 'CSV'}</button>
    </>}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm"><div className="font-semibold">{scope ?? 'Current view'}</div><div className="num text-ink-500">{tables.length > 1 ? `${tables.length} sheets · ` : ''}{rows} row{rows === 1 ? '' : 's'} · amounts in AED</div></div>
          <div className="flex rounded-xl border border-ink-200 bg-white p-1" role="radiogroup" aria-label="File format">
            {([['xlsx', 'Excel (.xlsx)', FileSpreadsheet], ['csv', 'CSV', FileText]] as const).map(([id, label, Icon]) => (
              <button key={id} role="radio" aria-checked={format === id} onClick={() => setFormat(id)} className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold', format === id ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink-50')}><Icon size={14} />{label}</button>
            ))}
          </div>
        </div>

        {tables.length > 1 && (
          <div className="flex gap-1 overflow-x-auto scrollbar-none" role="tablist" aria-label="Sheets">
            {tables.map((tb, i) => <button key={tb.title} role="tab" aria-selected={sheet === i} onClick={() => setSheet(i)} className={cx('shrink-0 rounded-lg border px-3 py-1.5 text-[13px] font-semibold', sheet === i ? 'border-brand bg-brand-50 text-brand' : 'border-ink-200 text-ink-700')}>{tb.title} <span className="num text-ink-500">{tb.rows.length}</span></button>)}
          </div>
        )}

        <div className="grid gap-2">
          <div className="flex items-center justify-between text-[12.5px] font-semibold text-ink-500"><span>Columns · {cols.length} of {t.columns.length}</span><span className="flex gap-3"><button className="text-brand" onClick={() => setKeys(keys.map((ks, i) => (i === sheet ? t.columns.map((c) => c.key) : ks)))}>All</button><button className="text-brand" onClick={() => setKeys(keys.map((ks, i) => (i === sheet ? [] : ks)))}>None</button></span></div>
          <div className="flex flex-wrap gap-1.5">{t.columns.map((c) => <button key={c.key} onClick={() => toggle(c.key)} aria-pressed={on.includes(c.key)} className={cx('rounded-full border px-2.5 py-1 text-xs font-semibold', on.includes(c.key) ? 'border-brand bg-brand text-white' : 'border-ink-200 bg-white text-ink-500 line-through')}>{c.label}</button>)}</div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-xl border border-ink-200">
          <div className="overflow-x-auto">
            {cols.length ? (
              <table className="w-full text-xs">
                <thead><tr className="bg-brand text-white">{cols.map((c) => <th key={c.key} className={cx('whitespace-nowrap px-3 py-2 font-bold', c.num ? 'text-end' : 'text-start')}>{c.label}</th>)}</tr></thead>
                <tbody>{t.rows.slice(0, 8).map((r, i) => <tr key={i} className="border-t border-ink-100 odd:bg-white even:bg-ink-50/60">{cols.map((c) => <td key={c.key} className={cx('whitespace-nowrap px-3 py-1.5', c.num && 'num text-end')}>{fmtCell(r[c.key], c.num)}</td>)}</tr>)}</tbody>
              </table>
            ) : <p className="p-6 text-center text-sm text-ink-500">Choose at least one column.</p>}
          </div>
          {t.rows.length > 8 && <p className="border-t border-ink-100 bg-ink-50 px-3 py-1.5 text-xs text-ink-500">Preview shows 8 of {t.rows.length} rows. The file has them all.</p>}
          {!t.rows.length && <p className="border-t border-ink-100 px-3 py-4 text-center text-xs text-ink-500">No rows for this period and filter. The file will contain headers only.</p>}
        </div>

        <p className="flex gap-2 text-xs text-ink-500"><Info size={14} className="shrink-0" />{format === 'xlsx' ? 'Excel files open with a frozen header row and filters, with money as numbers so you can sum and pivot.' : 'CSV is saved as UTF-8 with a byte-order mark so Arabic names display correctly in Excel.'} Every export is recorded in the audit trail.</p>
        {done && <p className="rounded-lg bg-brand-50 p-2.5 text-sm text-brand" role="status">{done}</p>}
      </div>
    </Modal>
  );
}
