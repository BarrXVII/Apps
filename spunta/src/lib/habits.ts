// Abitudini: serie di giorni di fila e traguardi con premio.
import { addDays, weekday, type ISODate } from './dates';
import type { Capsule, Habit } from './types';

export const HABIT_EMOJIS = ['💪', '🧘', '📖', '🚭', '🍷', '🏋️', '🏃', '🦷', '🛏️', '🥗', '💧', '🧹', '🐶', '🎸', '✍️', '🌅', '📵', '☕', '🍬', '💊', '🙏', '🧴', '🚶', '🧠'];
export const HABIT_COLORS = ['#7c5cff', '#ff6fb1', '#22b8cf', '#51cf66', '#ff922b', '#f03e3e', '#fab005', '#4c6ef5'];

/** Traguardi delle serie: ogni tot giorni di fila, un premio sempre più ricco. */
export const MILESTONES: { days: number; capsule: Capsule; xp: number }[] = [
  { days: 3, capsule: 'bronze', xp: 20 },
  { days: 7, capsule: 'silver', xp: 50 },
  { days: 14, capsule: 'silver', xp: 80 },
  { days: 21, capsule: 'gold', xp: 120 },
  { days: 30, capsule: 'gold', xp: 200 },
  { days: 50, capsule: 'diamond', xp: 300 },
  { days: 75, capsule: 'diamond', xp: 400 },
  { days: 100, capsule: 'diamond', xp: 600 },
  { days: 150, capsule: 'diamond', xp: 800 },
  { days: 200, capsule: 'diamond', xp: 1000 },
  { days: 365, capsule: 'diamond', xp: 2000 },
];

export const nextMilestone = (streak: number) => MILESTONES.find((m) => m.days > streak);

export const isPlanned = (h: Habit, d: ISODate) => h.days.includes(weekday(d));
export const isDone = (h: Habit, d: ISODate) => h.done.includes(d);

/**
 * Serie attuale: quanti giorni previsti di fila sono stati fatti.
 * Oggi non ancora fatto non spezza la serie (c'è tempo fino a stasera).
 * I giorni non previsti si saltano senza spezzarla.
 */
export function streakOf(h: Habit, day: ISODate): { count: number; start: ISODate | null } {
  if (!h.days.length) return { count: 0, start: null };
  const done = new Set(h.done);
  let d = day;
  if (!done.has(d)) d = addDays(d, -1);
  let count = 0;
  let start: ISODate | null = null;
  for (let guard = 0; guard < 3000; guard++, d = addDays(d, -1)) {
    if (d < h.createdAt && !done.has(d)) break;
    if (!isPlanned(h, d)) {
      if (done.has(d)) {
        count++;
        start = d;
      }
      continue;
    }
    if (!done.has(d)) break;
    count++;
    start = d;
  }
  return { count, start };
}

/** Quanto è stata rispettata negli ultimi n giorni previsti (0–1). */
export function rateOf(h: Habit, day: ISODate, n = 30): number {
  let planned = 0;
  let ok = 0;
  for (let i = 0, d = day; i < 400 && planned < n; i++, d = addDays(d, -1)) {
    if (d < h.createdAt) break;
    if (!isPlanned(h, d)) continue;
    if (d === day && !isDone(h, d)) continue;
    planned++;
    if (isDone(h, d)) ok++;
  }
  return planned ? ok / planned : 0;
}

export const daysLabel = (days: number[]) => {
  const s = [...days].sort();
  if (s.length === 7) return 'Ogni giorno';
  if (s.join() === '0,1,2,3,4') return 'Dal lunedì al venerdì';
  if (s.join() === '5,6') return 'Nel weekend';
  const names = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
  return s.map((i) => names[i]).join(', ');
};
