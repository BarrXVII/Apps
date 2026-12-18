import type { Metrics } from '../game/types';

const nf1 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });
// 'always': in italiano anche i numeri di 4 cifre hanno il punto (7.000).
const nf0 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' as unknown as boolean });

export function money(n: number) {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}${nf1.format(a / 1e9)} mld €`;
  if (a >= 1e6) return `${sign}${nf1.format(a / 1e6)} mln €`;
  if (a >= 1e4) return `${sign}${nf0.format(a / 1e3)}k €`;
  return `${sign}${nf0.format(a)} €`;
}

export function count(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return `${nf1.format(n / 1e6)} mln`;
  if (a >= 1e4) return `${nf0.format(n / 1e3)}k`;
  return nf0.format(n);
}

export const pct = (x: number) => `${nf1.format(x * 100)}%`;

export function monthLabel(m: number) {
  const year = Math.floor((m - 1) / 12) + 1;
  const mm = ((m - 1) % 12) + 1;
  return `Anno ${year} · mese ${mm}`;
}

export interface Delta {
  key: string;
  label: string;
  text: string;
  good: boolean;
}

const LABELS: [keyof Metrics, string, (d: number) => string][] = [
  ['cash', 'Cassa', (d) => money(d)],
  ['users', 'Utenti', (d) => count(d)],
  ['quality', 'Qualità', (d) => nf0.format(d)],
  ['safety', 'Sicurezza', (d) => nf0.format(d)],
  ['reputation', 'Reputazione', (d) => nf0.format(d)],
  ['morale', 'Morale', (d) => nf0.format(d)],
  ['hype', 'Hype', (d) => nf0.format(d)],
  ['green', 'Energia pulita', (d) => nf0.format(d)],
  ['team', 'Team', (d) => nf0.format(d)],
  ['equity', 'Tua quota', (d) => `${nf1.format(d * 100)} punti`],
];

/** Le differenze che vale la pena mostrare fra due istantanee. */
export function deltas(a: Metrics, b: Metrics): Delta[] {
  const out: Delta[] = [];
  for (const [k, label, fmt] of LABELS) {
    const d = b[k] - a[k];
    const tiny = k === 'cash' ? Math.abs(d) < 500 : k === 'users' ? Math.abs(d) < 1 : k === 'equity' ? Math.abs(d) < 0.001 : Math.abs(d) < 1;
    if (tiny) continue;
    out.push({ key: k, label, text: `${d > 0 ? '+' : ''}${fmt(d)}`, good: d > 0 });
  }
  return out;
}
