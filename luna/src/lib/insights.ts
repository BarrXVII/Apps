import { diffDays, type ISODate } from './dates';
import { phaseForDay, type CycleStats, type Phase } from './cycle';
import type { DayLog } from './types';
import { MOODS, SYMPTOM_GROUPS, type Chip } from './options';

export const ALL_ITEMS: Chip[] = [...SYMPTOM_GROUPS.flatMap((g) => g.items), ...MOODS];
// Azioni e abitudini (pillola, test, rapporti, perdite fertili, sport…) non sono sintomi da prevedere.
const IGNORE = new Set(ALL_ITEMS.filter((i) => i.track).map((i) => i.id));

export const itemById = (id: string) => ALL_ITEMS.find((i) => i.id === id);

interface Occurrence {
  cycle: number;
  cycleDay: number;
  /** Giorni all'inizio del ciclo successivo. */
  daysBefore: number;
  phase: Phase;
}

export type InsightKind = 'premenstrual' | 'period' | 'ovulation';

export interface Insight {
  item: Chip;
  kind: InsightKind;
  /** Per 'premenstrual': finestra in giorni prima del ciclo [da, a]. */
  window?: [number, number];
  cycles: number;
  totalCycles: number;
  text: string;
}

/** Occorrenze di ogni sintomo/umore nei cicli completati. */
function collect(logs: DayLog[], st: CycleStats) {
  const map = new Map<string, Occurrence[]>();
  const s = st.starts;
  for (const l of logs) {
    let i = -1;
    for (let k = 0; k < s.length - 1; k++) if (l.date >= s[k] && l.date < s[k + 1]) i = k;
    if (i < 0) continue;
    const len = diffDays(s[i], s[i + 1]);
    if (len < 15 || len > 90) continue;
    const cycleDay = diffDays(s[i], l.date) + 1;
    const ov = Math.max(st.periodLength + 2, len - st.lutealLength);
    const phase = phaseForDay(cycleDay, { ovulationDay: ov, periodLength: st.periodLength });
    for (const id of [...l.symptoms, ...l.moods]) {
      if (IGNORE.has(id)) continue;
      const arr = map.get(id) ?? [];
      arr.push({ cycle: i, cycleDay, daysBefore: diffDays(l.date, s[i + 1]), phase });
      map.set(id, arr);
    }
  }
  return map;
}

function completedCycles(st: CycleStats) {
  return Math.max(0, st.starts.length - 1);
}

/** Cerca schemi ricorrenti: prima del ciclo, durante, intorno all'ovulazione. */
export function findInsights(logs: DayLog[], st: CycleStats): Insight[] {
  const total = completedCycles(st);
  if (total < 2) return [];
  const out: Insight[] = [];
  for (const [id, occ] of collect(logs, st)) {
    const item = itemById(id);
    if (!item) continue;
    const cycles = new Set(occ.map((o) => o.cycle));
    if (cycles.size < 2) continue;

    // 1) Premestruale: finestra di 3 giorni (entro 10 dal ciclo) che contiene la maggior parte delle occorrenze.
    let best = { a: 0, n: 0, cyc: 0 };
    for (let a = 1; a <= 8; a++) {
      const inWin = occ.filter((o) => o.daysBefore >= a && o.daysBefore <= a + 2);
      const cyc = new Set(inWin.map((o) => o.cycle)).size;
      if (cyc > best.cyc || (cyc === best.cyc && inWin.length > best.n)) best = { a, n: inWin.length, cyc };
    }
    const preShare = best.n / occ.length;
    if (best.cyc >= 2 && preShare >= 0.6) {
      out.push({
        item,
        kind: 'premenstrual',
        window: [best.a, best.a + 2],
        cycles: best.cyc,
        totalCycles: total,
        text: `${item.label} arriva di solito ${best.a}–${best.a + 2} giorni prima del ciclo`,
      });
      continue;
    }
    // 2) Durante le mestruazioni.
    const per = occ.filter((o) => o.phase === 'menstrual');
    const perCyc = new Set(per.map((o) => o.cycle)).size;
    if (perCyc >= 2 && per.length / occ.length >= 0.6) {
      out.push({ item, kind: 'period', cycles: perCyc, totalCycles: total, text: `${item.label} si presenta soprattutto durante le mestruazioni` });
      continue;
    }
    // 3) Intorno all'ovulazione.
    const ovu = occ.filter((o) => o.phase === 'ovulatory');
    const ovuCyc = new Set(ovu.map((o) => o.cycle)).size;
    if (ovuCyc >= 2 && ovu.length / occ.length >= 0.6) {
      out.push({ item, kind: 'ovulation', cycles: ovuCyc, totalCycles: total, text: `${item.label} compare spesso intorno all'ovulazione` });
    }
  }
  return out.sort((a, b) => b.cycles / b.totalCycles - a.cycles / a.totalCycles);
}

/** Sintomi che, secondo gli schemi trovati, potrebbero arrivare a breve. */
export function upcoming(insights: Insight[], daysToNext: number, day: number, periodLength: number): Insight[] {
  return insights.filter((i) => {
    if (i.kind === 'premenstrual' && i.window) return daysToNext >= i.window[0] - 1 && daysToNext <= i.window[1];
    if (i.kind === 'period') return daysToNext >= 0 && daysToNext <= 2 || day <= periodLength;
    return false;
  });
}

export interface ItemFrequency {
  item: Chip;
  days: number;
  topPhase: Phase;
}

/** Sintomi e umori più frequenti, con la fase in cui compaiono di più. */
export function frequencies(logs: DayLog[], st: CycleStats): ItemFrequency[] {
  const counts = new Map<string, number>();
  for (const l of logs) for (const id of [...l.symptoms, ...l.moods]) if (!IGNORE.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  const occ = collect(logs, st);
  return [...counts.entries()]
    .map(([id, days]) => {
      const byPhase: Record<Phase, number> = { menstrual: 0, follicular: 0, ovulatory: 0, luteal: 0 };
      for (const o of occ.get(id) ?? []) byPhase[o.phase]++;
      const topPhase = (Object.keys(byPhase) as Phase[]).sort((a, b) => byPhase[b] - byPhase[a])[0];
      return { item: itemById(id)!, days, topPhase };
    })
    .filter((f) => f.item)
    .sort((a, b) => b.days - a.days);
}

export type { ISODate };
