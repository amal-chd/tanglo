/**
 * Report export: CSV and real .xlsx workbooks (one sheet per table), built in the browser
 * with no dependency. The .xlsx writer stores files uncompressed in the zip, which Excel,
 * Numbers and Google Sheets all open.
 */
export type Cell = string | number | null | undefined;
export interface ExportCol { key: string; label: string; /** written as numbers in Excel: 'money' gets two decimals, 'int' none */ num?: 'money' | 'int' }
export interface ExportTable { title: string; columns: ExportCol[]; rows: Record<string, Cell>[] }
export type ExportFormat = 'xlsx' | 'csv';

const esc = (v: Cell) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(t: ExportTable, keys = t.columns.map((c) => c.key)) {
  const cols = t.columns.filter((c) => keys.includes(c.key));
  return [cols.map((c) => esc(c.label)).join(','), ...t.rows.map((r) => cols.map((c) => esc(r[c.key])).join(','))].join('\r\n');
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// ---- minimal zip (store only) -------------------------------------------------------------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(files: { name: string; data: string }[]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
    local.setUint32(14, crc, true); local.setUint32(18, data.length, true); local.setUint32(22, data.length, true); local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true);
    cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true); cd.setUint16(28, name.length, true); cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ---- xlsx ---------------------------------------------------------------------------------
const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = (i: number) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const sheetName = (s: string, used: Set<string>) => { let n = s.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Sheet'; let k = 2; while (used.has(n)) n = `${n.slice(0, 28)} ${k++}`; used.add(n); return n; };

function sheetXml(t: ExportTable, keys: string[]) {
  const cols = t.columns.filter((c) => keys.includes(c.key));
  const width = cols.map((c) => Math.min(48, Math.max(c.label.length, ...t.rows.slice(0, 200).map((r) => String(r[c.key] ?? '').length)) + 2));
  const cell = (ref: string, v: Cell, num: ExportCol['num'], style = 0) => {
    if (v === null || v === undefined || v === '') return `<c r="${ref}"${style ? ` s="${style}"` : ''}/>`;
    if (num && typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${num === 'money' ? ' s="2"' : ''}><v>${Math.round(v * 100) / 100}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${x(String(v))}</t></is></c>`;
  };
  const head = `<row r="1">${cols.map((c, i) => cell(`${colName(i)}1`, c.label, undefined, 1)).join('')}</row>`;
  const body = t.rows.map((r, ri) => `<row r="${ri + 2}">${cols.map((c, i) => cell(`${colName(i)}${ri + 2}`, r[c.key], c.num)).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${width.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${head}${body}</sheetData>${t.rows.length ? `<autoFilter ref="A1:${colName(cols.length - 1)}${t.rows.length + 1}"/>` : ''}</worksheet>`;
}

export function toXlsx(tables: { table: ExportTable; keys: string[] }[]) {
  const used = new Set<string>();
  const names = tables.map((t) => sheetName(t.table.title, used));
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tables.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tables.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tables.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2453E0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...tables.map((t, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(t.table, t.keys) })),
  ];
  return zip(files);
}

/** Starts a browser download. Returns false where the page is not allowed to download (sandboxed previews). */
export function saveFile(name: string, blob: Blob) {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch { return false; }
}

/* Inside the claude.ai artifact viewer, files go through the viewer's `downloads` capability
   (the viewer confirms the save); everywhere else a normal browser download is used. */
type Downloads = { save: (r: { filename: string; data: Blob }) => Promise<{ status: string }> };
type ClaudeHost = { use: (name: string) => Promise<unknown> };
const host = (globalThis as { claude?: ClaudeHost }).claude;
const downloadsReady: Promise<Downloads | null> = host?.use ? host.use('downloads').then((d) => (d as Downloads | null) ?? null, () => null) : Promise.resolve(null);
let downloads: Downloads | null | undefined;
downloadsReady.then((d) => { downloads = d; });

/** Save a generated file. Resolves with a message for the viewer. */
export async function deliver(name: string, blob: Blob): Promise<{ ok: boolean; msg: string }> {
  const d = downloads !== undefined ? downloads : host?.use ? await downloadsReady : null;
  if (d) {
    try { const r = await d.save({ filename: name, data: blob }); return { ok: true, msg: r.status === 'delivered' ? `Sent ${name}` : `Saved ${name}` }; }
    catch (e) {
      const code = (e as { code?: string })?.code;
      return { ok: false, msg: code === 'declined' ? 'Download cancelled.' : code === 'rate_limited' ? 'A save is already waiting for confirmation. Try again in a moment.' : code === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser or on a computer, or use Copy.' : 'This view cannot save files. Use Copy instead.' };
    }
  }
  if (host?.use) return { ok: false, msg: 'This view cannot save files. Use Copy instead.' };
  return saveFile(name, blob) ? { ok: true, msg: `Saved ${name}` } : { ok: false, msg: 'The browser blocked the download. Use Copy instead.' };
}

export const csvBlob =(csv: string) => new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }); // BOM keeps Arabic readable in Excel
