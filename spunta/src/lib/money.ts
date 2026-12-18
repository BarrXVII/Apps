// Entrate, uscite e resoconti.
import { addDays, addMonths, daysInMonth, fmtMonth, fromISO, monthKey, MONTHS_SHORT, today, weekStart, WEEKDAYS, type ISODate } from './dates';
import type { Recurring, State, Tx } from './types';
import { uid } from './types';

export const OUT_CATS = [
  { id: 'spesa', label: 'Spesa', emoji: '🛒', color: '#4cc9a0' },
  { id: 'casa', label: 'Casa', emoji: '🏠', color: '#7c5cff' },
  { id: 'bollette', label: 'Bollette', emoji: '💡', color: '#ffb703' },
  { id: 'trasporti', label: 'Trasporti', emoji: '🚗', color: '#3a86ff' },
  { id: 'ristoranti', label: 'Ristoranti e bar', emoji: '🍕', color: '#ff7b54' },
  { id: 'svago', label: 'Svago', emoji: '🎮', color: '#ff5fa2' },
  { id: 'shopping', label: 'Shopping', emoji: '🛍️', color: '#c77dff' },
  { id: 'salute', label: 'Salute', emoji: '💊', color: '#06d6a0' },
  { id: 'abbonamenti', label: 'Abbonamenti', emoji: '📺', color: '#ef476f' },
  { id: 'regali', label: 'Regali', emoji: '🎁', color: '#f15bb5' },
  { id: 'viaggi', label: 'Viaggi', emoji: '✈️', color: '#00bbf9' },
  { id: 'animali', label: 'Animali', emoji: '🐾', color: '#a98467' },
  { id: 'istruzione', label: 'Istruzione', emoji: '🎓', color: '#577590' },
  { id: 'altro', label: 'Altro', emoji: '📦', color: '#8d99ae' },
];
export const IN_CATS = [
  { id: 'stipendio', label: 'Stipendio', emoji: '💼', color: '#2ec4b6' },
  { id: 'extra', label: 'Lavoretti', emoji: '🛠️', color: '#80ed99' },
  { id: 'vendite', label: 'Vendite', emoji: '🏷️', color: '#90be6d' },
  { id: 'regalo', label: 'Regali ricevuti', emoji: '🎁', color: '#f9c74f' },
  { id: 'rimborso', label: 'Rimborsi', emoji: '↩️', color: '#43aa8b' },
  { id: 'interessi', label: 'Interessi', emoji: '📈', color: '#4d908e' },
  { id: 'altro-in', label: 'Altro', emoji: '💶', color: '#8d99ae' },
];
const ALL = new Map([...OUT_CATS, ...IN_CATS].map((c) => [c.id, c]));
export const catOf = (id: string) => ALL.get(id) ?? { id, label: id, emoji: '💶', color: '#8d99ae' };

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const euroShort = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const fmtMoney = (cents: number, short = false) => (short && Math.abs(cents) >= 1000 ? euroShort : euro).format(cents / 100);

/** "12,50" o "12.5" → 1250 centesimi; null se non valido. */
export function parseAmount(s: string): number | null {
  const clean = s.replace(/[€\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  const v = Math.round(parseFloat(clean) * 100);
  return v > 0 ? v : null;
}

export type Period = 'week' | 'month' | 'year';

export interface Report {
  from: ISODate;
  to: ISODate;
  label: string;
  income: number;
  expense: number;
  balance: number;
  prev: { income: number; expense: number };
  byCat: { id: string; amount: number; count: number }[];
  byCatIn: { id: string; amount: number; count: number }[];
  series: { label: string; income: number; expense: number }[];
  avgDaily: number;
  biggest?: Tx;
  count: number;
}

export function periodRange(p: Period, anchor: ISODate): { from: ISODate; to: ISODate; label: string } {
  if (p === 'week') {
    const from = weekStart(anchor);
    const to = addDays(from, 6);
    const f = fromISO(from), t = fromISO(to);
    const label = f.getMonth() === t.getMonth()
      ? `${f.getDate()}–${t.getDate()} ${MONTHS_SHORT[t.getMonth()].toLowerCase()} ${t.getFullYear()}`
      : `${f.getDate()} ${MONTHS_SHORT[f.getMonth()].toLowerCase()} – ${t.getDate()} ${MONTHS_SHORT[t.getMonth()].toLowerCase()}`;
    return { from, to, label };
  }
  if (p === 'month') {
    const ym = monthKey(anchor);
    return { from: `${ym}-01`, to: `${ym}-${String(daysInMonth(ym)).padStart(2, '0')}`, label: fmtMonth(ym) };
  }
  const y = anchor.slice(0, 4);
  return { from: `${y}-01-01`, to: `${y}-12-31`, label: y };
}

export function shiftAnchor(p: Period, anchor: ISODate, n: number): ISODate {
  if (p === 'week') return addDays(anchor, 7 * n);
  if (p === 'month') return `${addMonths(monthKey(anchor), n)}-01`;
  return `${Number(anchor.slice(0, 4)) + n}-01-01`;
}

const sum = (txs: Tx[], kind: Tx['kind']) => txs.reduce((n, t) => n + (t.kind === kind ? t.amount : 0), 0);

function groupCats(txs: Tx[], kind: Tx['kind']) {
  const m = new Map<string, { id: string; amount: number; count: number }>();
  for (const t of txs) {
    if (t.kind !== kind) continue;
    const g = m.get(t.category) ?? { id: t.category, amount: 0, count: 0 };
    g.amount += t.amount;
    g.count++;
    m.set(t.category, g);
  }
  return [...m.values()].sort((a, b) => b.amount - a.amount);
}

export function report(all: Tx[], p: Period, anchor: ISODate): Report {
  const { from, to, label } = periodRange(p, anchor);
  const txs = all.filter((t) => t.date >= from && t.date <= to);
  const prevR = periodRange(p, shiftAnchor(p, anchor, -1));
  const prevTx = all.filter((t) => t.date >= prevR.from && t.date <= prevR.to);

  let series: Report['series'] = [];
  if (p === 'week') {
    series = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(from, i);
      const day = txs.filter((t) => t.date === d);
      return { label: WEEKDAYS[i], income: sum(day, 'in'), expense: sum(day, 'out') };
    });
  } else if (p === 'month') {
    // Settimane del mese (1–7, 8–14, …).
    const n = Number(to.slice(8));
    for (let s = 1; s <= n; s += 7) {
      const e = Math.min(n, s + 6);
      const part = txs.filter((t) => Number(t.date.slice(8)) >= s && Number(t.date.slice(8)) <= e);
      series.push({ label: `${s}–${e}`, income: sum(part, 'in'), expense: sum(part, 'out') });
    }
  } else {
    series = MONTHS_SHORT.map((m, i) => {
      const ym = `${from.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
      const part = txs.filter((t) => t.date.startsWith(ym));
      return { label: m, income: sum(part, 'in'), expense: sum(part, 'out') };
    });
  }

  const income = sum(txs, 'in');
  const expense = sum(txs, 'out');
  // Media giornaliera sui giorni trascorsi del periodo.
  const t = today();
  const end = to < t ? to : t;
  const days = end < from ? 1 : Math.max(1, Math.round((fromISO(end).getTime() - fromISO(from).getTime()) / 86_400_000) + 1);
  const outs = txs.filter((x) => x.kind === 'out');
  return {
    from, to, label, income, expense, balance: income - expense,
    prev: { income: sum(prevTx, 'in'), expense: sum(prevTx, 'out') },
    byCat: groupCats(txs, 'out'),
    byCatIn: groupCats(txs, 'in'),
    series,
    avgDaily: Math.round(expense / days),
    biggest: outs.sort((a, b) => b.amount - a.amount)[0],
    count: txs.length,
  };
}

/** Aggiunge i movimenti ricorrenti (stipendio, affitto…) dei mesi arrivati. Modifica lo stato. */
export function applyRecurring(s: State, day: ISODate = today()): number {
  let added = 0;
  const cur = monthKey(day);
  for (const r of s.recurring) {
    let m = r.applied ? addMonths(r.applied, 1) : r.from;
    for (let guard = 0; m <= cur && guard < 240; guard++, m = addMonths(m, 1)) {
      const dd = String(Math.min(r.day, daysInMonth(m))).padStart(2, '0');
      const date = `${m}-${dd}`;
      if (date > day) break;
      s.money.push({ id: uid(), date, amount: r.amount, kind: r.kind, category: r.category, note: r.note, recurringId: r.id });
      r.applied = m;
      added++;
    }
  }
  return added;
}

export const recurringLabel = (r: Recurring) => `Ogni mese il giorno ${r.day}`;

/* ---------- limiti di spesa ---------- */
export const LIMIT_PERIODS: Period[] = ['week', 'month', 'year'];
export const LIMIT_NAME: Record<Period, { adj: string; label: string; this: string; end: string }> = {
  week: { adj: 'settimanale', label: 'Settimana', this: 'questa settimana', end: 'domenica' },
  month: { adj: 'mensile', label: 'Mese', this: 'questo mese', end: 'fine mese' },
  year: { adj: 'annuale', label: 'Anno', this: "quest'anno", end: "fine anno" },
};

export interface LimitInfo {
  period: Period;
  limit: number;
  spent: number;
  /** Negativo se il limite è superato. */
  left: number;
  /** Percentuale spesa (può superare 100). */
  pct: number;
  daysLeft: number;
  /** Quanto si può spendere ancora al giorno, in media. */
  perDay: number;
  from: ISODate;
  to: ISODate;
}

export function limitStatus(all: Tx[], limits: Record<Period, number>, day: ISODate = today()): LimitInfo[] {
  return LIMIT_PERIODS.filter((p) => limits[p] > 0).map((p) => {
    const { from, to } = periodRange(p, day);
    const spent = all.reduce((n, t) => n + (t.kind === 'out' && t.date >= from && t.date <= to ? t.amount : 0), 0);
    const limit = limits[p];
    const left = limit - spent;
    const daysLeft = Math.max(1, Math.round((fromISO(to).getTime() - fromISO(day).getTime()) / 86_400_000) + 1);
    return { period: p, limit, spent, left, pct: Math.round((spent / limit) * 100), daysLeft, perDay: Math.max(0, Math.floor(left / daysLeft)), from, to };
  });
}

/** Soglie superate passando da "prima" a "dopo" (80% e 100%). */
export function crossedThresholds(before: LimitInfo[], after: LimitInfo[]) {
  const out: { period: Period; level: 80 | 100; info: LimitInfo }[] = [];
  for (const a of after) {
    const b = before.find((x) => x.period === a.period);
    const was = b?.pct ?? 0;
    if (was < 100 && a.pct >= 100) out.push({ period: a.period, level: 100, info: a });
    else if (was < 80 && a.pct >= 80) out.push({ period: a.period, level: 80, info: a });
  }
  return out;
}

/** Articolo giusto davanti a una percentuale: "l'85%", "il 72%"; con "a": "all'80%", "al 90%". */
export function pctWith(pct: number, prep: '' | 'a' = '') {
  const n = String(pct);
  const vowel = n.startsWith('8') || n === '1' || n === '11';
  if (prep === 'a') return vowel ? `all'${n}%` : `al ${n}%`;
  return vowel ? `l'${n}%` : `il ${n}%`;
}
