import { addDays, diffDays, today, type ISODate } from './dates';
import type { DayLog, Settings } from './types';

export type Phase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';
export type Confidence = 'alta' | 'media' | 'bassa';

/** Giorni senza flusso dopo cui un nuovo flusso conta come nuovo ciclo. */
const GAP_FOR_NEW_PERIOD = 2;
const DEFAULT_LUTEAL = 14;

export interface PeriodRun {
  start: ISODate;
  /** Giorni dal primo all'ultimo giorno di flusso registrato. */
  length: number;
}

/** Raggruppa i giorni con flusso (spotting escluso) in mestruazioni. */
export function periodRuns(logs: DayLog[]): PeriodRun[] {
  const flowDays = logs
    .filter((l) => l.flow && l.flow !== 'spotting')
    .map((l) => l.date)
    .sort();
  const runs: PeriodRun[] = [];
  let cur: { start: ISODate; end: ISODate } | null = null;
  for (const d of flowDays) {
    if (cur && diffDays(cur.end, d) <= GAP_FOR_NEW_PERIOD + 1) cur.end = d;
    else {
      if (cur) runs.push({ start: cur.start, length: diffDays(cur.start, cur.end) + 1 });
      cur = { start: d, end: d };
    }
  }
  if (cur) runs.push({ start: cur.start, length: diffDays(cur.start, cur.end) + 1 });
  return runs;
}

/** Date di inizio dei cicli: dai flussi registrati più l'eventuale data dell'onboarding. */
export function periodStarts(logs: DayLog[], seed?: ISODate): ISODate[] {
  const starts = periodRuns(logs).map((r) => r.start);
  if (seed && !starts.some((s) => Math.abs(diffDays(seed, s)) < 10)) {
    starts.push(seed);
    starts.sort();
  }
  return starts;
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length);
};
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Toglie i cicli anomali (es. un ciclo saltato registrato come 60 giorni). */
export function removeOutliers(lengths: number[]): number[] {
  if (lengths.length < 4) return lengths;
  const med = median(lengths);
  const mad = median(lengths.map((x) => Math.abs(x - med))) || 1;
  const limit = Math.max(7, 3 * mad);
  return lengths.filter((x) => Math.abs(x - med) <= limit);
}

export interface CycleStats {
  starts: ISODate[];
  /** Lunghezze dei cicli completati, dal più vecchio al più recente (allineate a starts). */
  lengths: number[];
  /** Cicli usati per la previsione (anomalie escluse). */
  usedLengths: number[];
  avgLength: number;
  /** Variabilità (± giorni) della previsione. */
  spread: number;
  periodLength: number;
  /** Giorno del ciclo in cui è prevista l'ovulazione. */
  ovulationDay: number;
  lutealLength: number;
  /** Fase luteale ricavata dai test LH (true) o stima standard (false). */
  lutealFromData: boolean;
  confidence: Confidence;
  irregular: boolean;
  /** Dopo una gravidanza: nessun ciclo ancora registrato, niente previsioni. */
  awaitingFirst: boolean;
}

export function cycleStats(logs: DayLog[], s: Settings): CycleStats {
  const starts = periodStarts(logs, s.seedPeriodStart);
  const lengths: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const len = diffDays(starts[i - 1], starts[i]);
    // I "cicli" che contengono una gravidanza non sono cicli veri.
    const spansPregnancy = (s.pregnancyHistory ?? []).some((h) => h.lmp < starts[i] && h.end >= starts[i - 1]);
    if (len >= 15 && len <= 90 && !spansPregnancy) lengths.push(len);
  }

  const usedLengths = removeOutliers(lengths).slice(-8);
  let avgLength = s.cycleLength;
  let spread = 3;
  if (usedLengths.length > 0) {
    // Media pesata: i cicli recenti contano di più; il valore dell'onboarding fa da "prior".
    let wSum = 1;
    let sum = s.cycleLength;
    usedLengths.forEach((len, i) => {
      const w = i + 2;
      wSum += w;
      sum += len * w;
    });
    avgLength = Math.round(sum / wSum);
    if (usedLengths.length >= 2) spread = Math.max(1, Math.round(sd(usedLengths)));
  }

  // Durata delle mestruazioni: impara da quelle registrate (almeno 2).
  const runs = periodRuns(logs).filter((r) => r.length >= 2 && r.length <= 12);
  const periodLength =
    runs.length >= 2 ? Math.round((mean(runs.slice(-6).map((r) => r.length)) * 2 + s.periodLength) / 3) : s.periodLength;

  // Fase luteale dai test LH positivi: ovulazione ≈ giorno dopo il picco LH.
  const luteals: number[] = [];
  const lhDays = logs.filter((l) => l.symptoms.includes('lh_positive')).map((l) => l.date).sort();
  for (let i = 1; i < starts.length; i++) {
    const lh = lhDays.filter((d) => d >= starts[i - 1] && d < starts[i]);
    if (lh.length) {
      const luteal = diffDays(addDays(lh[0], 1), starts[i]);
      if (luteal >= 9 && luteal <= 18) luteals.push(luteal);
    }
  }
  const lutealLength = luteals.length ? Math.round(mean(luteals.slice(-4))) : DEFAULT_LUTEAL;
  const ovulationDay = Math.max(periodLength + 2, avgLength - lutealLength);

  const variability = usedLengths.length >= 2 ? sd(usedLengths) : 0;
  const irregular = usedLengths.length >= 3 && variability > 7;
  const confidence: Confidence =
    usedLengths.length < 2 || irregular ? 'bassa' : usedLengths.length >= 4 && variability <= 2.5 ? 'alta' : 'media';

  return {
    starts,
    lengths,
    usedLengths,
    avgLength,
    spread,
    periodLength,
    ovulationDay,
    lutealLength,
    lutealFromData: luteals.length > 0,
    confidence,
    irregular,
    awaitingFirst: !!s.cycleResumeFrom && !starts.some((d) => d >= s.cycleResumeFrom!),
  };
}

type PhaseParams = { ovulationDay: number; periodLength: number };

export function phaseForDay(day: number, p: PhaseParams): Phase {
  if (day <= p.periodLength) return 'menstrual';
  if (day < p.ovulationDay - 1) return 'follicular';
  if (day <= p.ovulationDay + 1) return 'ovulatory';
  return 'luteal';
}

export function isFertileDay(day: number, p: PhaseParams) {
  return day >= p.ovulationDay - 5 && day <= p.ovulationDay + 1;
}

/** Prossimi inizi previsti (se c'è ritardo, il primo è "oggi"). */
export function predictedStarts(st: CycleStats, count: number, from: ISODate = today()): ISODate[] {
  const last = st.starts[st.starts.length - 1];
  if (!last) return [];
  let next = addDays(last, st.avgLength);
  if (next < from) next = from;
  return Array.from({ length: count }, (_, i) => addDays(next, i * st.avgLength));
}

export interface CycleDayInfo {
  cycleStart: ISODate;
  /** true se il ciclo che contiene la data è solo previsto. */
  predicted: boolean;
  day: number;
  cycleLength: number;
  ovulationDay: number;
  phase: Phase;
  fertile: boolean;
  ovulation: boolean;
  /** Giorni all'inizio previsto del prossimo ciclo (negativo = in ritardo). */
  daysToNext: number;
  nextStart: ISODate;
  late: boolean;
}

/**
 * Contesto di una data qualsiasi: per i cicli passati usa la loro durata reale,
 * per quelli futuri la previsione.
 */
export function infoForDate(date: ISODate, st: CycleStats, now: ISODate = today()): CycleDayInfo | null {
  const actual = st.starts;
  if (!actual.length || date < actual[0]) return null;
  // Dopo una gravidanza, nessuna previsione finché non arriva il primo ciclo.
  if (st.awaitingFirst && date >= actual[actual.length - 1]) return null;
  const lastStart = actual[actual.length - 1];
  const lateNow = addDays(lastStart, st.avgLength) < now;
  // In ritardo: il ciclo atteso parte al più presto domani, oggi resta "in ritardo".
  const future = predictedStarts(st, 14, lateNow ? addDays(now, 1) : now);
  const all = [...actual, ...future.filter((f) => f > actual[actual.length - 1])];
  let idx = all.length - 1;
  while (idx > 0 && all[idx] > date) idx--;
  const start = all[idx];
  const predicted = idx >= actual.length;
  const nextStart = all[idx + 1] ?? addDays(start, st.avgLength);
  const isCurrent = idx === actual.length - 1;
  const expectedNext = addDays(start, st.avgLength);
  const cycleLength = isCurrent ? Math.max(st.avgLength, diffDays(start, date) + 1) : diffDays(start, nextStart);
  const ovulationDay = isCurrent
    ? st.ovulationDay
    : Math.max(st.periodLength + 2, cycleLength - st.lutealLength);
  const p = { ovulationDay, periodLength: st.periodLength };
  const day = diffDays(start, date) + 1;
  const daysToNext = diffDays(date, isCurrent ? expectedNext : nextStart);
  return {
    cycleStart: start,
    predicted,
    day,
    cycleLength,
    ovulationDay,
    phase: phaseForDay(day, p),
    fertile: isFertileDay(day, p),
    ovulation: day === ovulationDay,
    daysToNext,
    nextStart: isCurrent ? expectedNext : nextStart,
    late: isCurrent && daysToNext < 0,
  };
}
