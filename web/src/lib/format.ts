import type { Bi, Country, Lang } from './types';

/** Public asset path that works for both root hosting and the relative single-file demo. */
export const asset = (path: string) => import.meta.env.BASE_URL + path;

export const pick = (b: Bi | undefined, lang: Lang) => (b ? b[lang] || b.en : '');

/** Format an AED amount in the country's currency. */
export function money(aed: number, c: Country) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: c.currency,
    maximumFractionDigits: c.currency === 'INR' ? 0 : 2,
    minimumFractionDigits: c.currency === 'INR' ? 0 : 2,
  }).format(aed * c.fx);
}

export const discountPct = (price: number, was: number) => (was > price ? Math.round(((was - price) / was) * 100) : 0);

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export function fmtNum(n: number, currency?: string) {
  const s = Math.round(n).toLocaleString('en-US');
  return currency ? `${currency} ${s}` : s;
}

export function initials(name: string) {
  return name
    .replace(/[^\p{L}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();
}
