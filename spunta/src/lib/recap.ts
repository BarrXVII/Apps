// Riepilogo della settimana: i numeri principali da lunedì a domenica, confrontati con la settimana prima.
import { addDays, type ISODate } from './dates';
import { catOf } from './money';
import { isPlanned, isDone, streakOf } from './habits';
import type { State } from './types';

export interface Recap {
  from: ISODate;
  to: ISODate;
  water: { liters: number; goalDays: number };
  steps: { total: number; goalDays: number; km: number };
  tasks: number;
  habits: { done: number; planned: number; best: { name: string; emoji: string; streak: number } | null };
  goals: number;
  money: { out: number; in: number; prevOut: number; top: { label: string; emoji: string; amount: number } | null };
  mood: number | null;
  focus: number;
  sleep: number | null;
  /** Il punteggio della settimana, da 0 a 100. */
  score: number;
}

const days7 = (from: ISODate) => Array.from({ length: 7 }, (_, i) => addDays(from, i));

export function weekRecap(s: State, from: ISODate, upTo: ISODate = addDays(from, 6)): Recap {
  const to = addDays(from, 6);
  const ds = days7(from).filter((d) => d <= upTo);
  const recs = ds.map((d) => s.days[d]);
  const st = s.core.settings;
  const steps = s.core.goals.find((g) => g.id === 'steps');
  const water = { liters: recs.reduce((n, r) => n + (r?.water ?? 0), 0) / 1000, goalDays: recs.filter((r) => (r?.water ?? 0) >= st.waterGoal).length };
  const stepVals = recs.map((r) => r?.goals?.steps ?? 0);
  const stepsTot = stepVals.reduce((a, b) => a + b, 0);
  const tasks = s.tasks.reduce((n, t) => n + t.doneDates.filter((d) => d >= from && d <= to).length, 0);
  let planned = 0;
  let done = 0;
  for (const h of s.habits.filter((x) => !x.archived)) {
    for (const d of ds) {
      if (d < h.createdAt) continue;
      if (isPlanned(h, d)) planned++;
      if (isDone(h, d)) done++;
    }
  }
  const best = s.habits
    .filter((h) => !h.archived)
    .map((h) => ({ name: h.name, emoji: h.emoji, streak: streakOf(h, to < upTo ? to : upTo).count }))
    .sort((a, b) => b.streak - a.streak)[0];
  const goals = s.core.goals.filter((g) => g.on).reduce((n, g) => n + recs.filter((r) => (r?.goals?.[g.id] ?? 0) >= g.target).length, 0);
  const inRange = (a: ISODate, b: ISODate) => s.money.filter((t) => t.date >= a && t.date <= b);
  const week = inRange(from, to);
  const out = week.filter((t) => t.kind === 'out').reduce((n, t) => n + t.amount, 0);
  const inn = week.filter((t) => t.kind === 'in').reduce((n, t) => n + t.amount, 0);
  const prevOut = inRange(addDays(from, -7), addDays(from, -1)).filter((t) => t.kind === 'out').reduce((n, t) => n + t.amount, 0);
  const byCat = new Map<string, number>();
  for (const t of week.filter((x) => x.kind === 'out')) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
  const topCat = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
  const moods = recs.map((r) => r?.mood).filter((m): m is number => !!m);
  const sleeps = recs.map((r) => r?.sleepH).filter((m): m is number => !!m);
  const n = Math.max(1, ds.length);
  // Punteggio: metà acqua e passi, metà abitudini e cose fatte.
  const parts = [water.goalDays / n, steps ? stepVals.filter((v) => v >= steps.target).length / n : 0, planned ? done / planned : tasks ? 1 : 0, Math.min(1, tasks / (n * 2))];
  const score = Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
  return {
    from,
    to,
    water,
    steps: { total: stepsTot, goalDays: steps ? stepVals.filter((v) => v >= steps.target).length : 0, km: recs.reduce((m, r) => m + (r?.walks ?? []).reduce((k, w) => k + w.m, 0), 0) / 1000 },
    tasks,
    habits: { done, planned, best: best && best.streak > 0 ? best : null },
    goals,
    money: { out, in: inn, prevOut, top: topCat ? { label: catOf(topCat[0]).label, emoji: catOf(topCat[0]).emoji, amount: topCat[1] } : null },
    mood: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    focus: recs.reduce((m, r) => m + (r?.focusMin ?? 0), 0),
    sleep: sleeps.length ? sleeps.reduce((a, b) => a + b, 0) / sleeps.length : null,
    score,
  };
}

export const scoreWord = (n: number) => (n >= 85 ? 'Settimana da campione 🏆' : n >= 65 ? 'Ottima settimana 🔥' : n >= 40 ? 'Bella settimana 🙂' : n >= 15 ? 'Si riparte 🌱' : 'Settimana di riposo 😴');
