// Misure del giorno: definizioni, serie per i grafici e lettura della temperatura basale.
import type { CycleStats, Phase } from './cycle';
import { infoForDate } from './cycle';
import { addDays, diffDays, type ISODate } from './dates';
import type { DayLog, Measures } from './types';

export type MeasureKey = 'temp' | 'weight' | 'sleep' | 'activity';

export interface MeasureDef {
  key: MeasureKey;
  label: string;
  emoji: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
  hint: string;
}

export const MEASURES: MeasureDef[] = [
  { key: 'temp', label: 'Temperatura basale', emoji: '🌡️', unit: '°C', min: 35, max: 38.5, step: 0.05, decimals: 2, hint: 'Al risveglio, prima di alzarti, sempre alla stessa ora.' },
  { key: 'weight', label: 'Peso', emoji: '⚖️', unit: 'kg', min: 30, max: 200, step: 0.1, decimals: 1, hint: 'Meglio al mattino, sempre nelle stesse condizioni.' },
  { key: 'sleep', label: 'Sonno', emoji: '😴', unit: 'ore', min: 0, max: 16, step: 0.5, decimals: 1, hint: 'Quante ore hai dormito stanotte.' },
  { key: 'activity', label: 'Attività', emoji: '🏃‍♀️', unit: 'min', min: 0, max: 600, step: 5, decimals: 0, hint: 'Minuti di movimento: sport, camminata, ballo…' },
];

export const SLEEP_QUALITY = [
  { v: 1, emoji: '😫', label: 'Pessimo' },
  { v: 2, emoji: '😕', label: 'Scarso' },
  { v: 3, emoji: '😐', label: 'Così così' },
  { v: 4, emoji: '🙂', label: 'Buono' },
  { v: 5, emoji: '😴', label: 'Ottimo' },
];

export const measureDef = (k: MeasureKey) => MEASURES.find((m) => m.key === k)!;

/** Accetta "36,5" o "36.5"; scarta valori fuori scala. */
export function parseMeasure(k: MeasureKey, raw: string): number | undefined {
  const t = raw.trim().replace(',', '.');
  if (!t) return undefined;
  const v = Number(t);
  const d = measureDef(k);
  if (!Number.isFinite(v) || v < d.min || v > d.max) return undefined;
  return v;
}

/** Toglie i campi vuoti; restituisce undefined se non resta nulla. */
export function cleanMeasures(m: Measures): Measures | undefined {
  const out: Measures = {};
  for (const [k, v] of Object.entries(m) as [keyof Measures, number | undefined][]) {
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

export interface Point {
  date: ISODate;
  value: number;
  phase: Phase | null;
}

/** Valori di una misura negli ultimi `days` giorni, con la fase del ciclo di quel giorno. */
export function series(logs: DayLog[], key: MeasureKey, stats: CycleStats, to: ISODate, days = 90): Point[] {
  const from = addDays(to, -(days - 1));
  return logs
    .filter((l) => l.date >= from && l.date <= to && typeof l.measures?.[key] === 'number')
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((l) => ({ date: l.date, value: l.measures![key]!, phase: infoForDate(l.date, stats, to)?.phase ?? null }));
}

/** Media per fase, solo per le fasi con almeno 2 valori. */
export function averageByPhase(points: Point[]): Partial<Record<Phase, number>> {
  const acc: Partial<Record<Phase, number[]>> = {};
  for (const p of points) if (p.phase) (acc[p.phase] ??= []).push(p.value);
  const out: Partial<Record<Phase, number>> = {};
  for (const [ph, vals] of Object.entries(acc) as [Phase, number[]][]) {
    if (vals.length >= 2) out[ph] = vals.reduce((a, b) => a + b, 0) / vals.length;
  }
  return out;
}

/**
 * Regola "3 sopra 6": tre temperature consecutive tutte più alte di almeno 0,2 °C
 * rispetto alla massima delle 6 precedenti indicano che l'ovulazione è probabilmente
 * avvenuta il giorno prima del primo valore alto. Servono misure in giorni consecutivi
 * (si tollera un giorno mancante). Restituisce l'ultimo spostamento trovato.
 */
export function detectTempShift(points: Point[]): { ovulation: ISODate; coverLine: number; firstHigh: ISODate } | null {
  let found: { ovulation: ISODate; coverLine: number; firstHigh: ISODate } | null = null;
  for (let i = 6; i + 2 < points.length; i++) {
    const prev = points.slice(i - 6, i);
    const highs = points.slice(i, i + 3);
    const span = diffDays(prev[0].date, highs[2].date);
    if (span > 10) continue; // troppi giorni mancanti
    const cover = Math.max(...prev.map((p) => p.value));
    if (highs.every((h) => h.value >= cover + 0.2 - 1e-9)) {
      found = { ovulation: addDays(highs[0].date, -1), coverLine: Math.round((cover + 0.05) * 100) / 100, firstHigh: highs[0].date };
      i += 2;
    }
  }
  return found;
}

export const fmt = (k: MeasureKey, v: number) => v.toLocaleString('it-IT', { maximumFractionDigits: measureDef(k).decimals, minimumFractionDigits: k === 'temp' ? 2 : 0 });
