import { addDays, weekday, type ISODate } from './dates';
import type { Task } from './types';

export const CATEGORIES = [
  { id: 'casa', label: 'Casa', emoji: '🏠' },
  { id: 'lavoro', label: 'Lavoro', emoji: '💼' },
  { id: 'studio', label: 'Studio', emoji: '📚' },
  { id: 'salute', label: 'Salute', emoji: '💪' },
  { id: 'persone', label: 'Persone', emoji: '💬' },
  { id: 'commissioni', label: 'Commissioni', emoji: '🛍️' },
  { id: 'io', label: 'Per me', emoji: '✨' },
];

export const TASK_EMOJIS = ['✅', '🧹', '🧺', '🍳', '🛒', '💊', '🏃', '🧘', '📖', '✍️', '💻', '📞', '📧', '🪴', '🐶', '🚗', '🦷', '🛏️', '💤', '🧾', '💡', '🎯', '🎨', '🎸', '🧠', '🚿', '🗑️', '🍎', '💧', '📦'];

export const isRecurring = (t: Task) => t.repeat.kind !== 'none';

/** È in programma in quel giorno? (per le ripetute) */
export function scheduledOn(t: Task, d: ISODate) {
  if (t.repeat.kind === 'daily') return d >= t.createdAt;
  if (t.repeat.kind === 'weekly') return d >= t.createdAt && t.repeat.days.includes(weekday(d));
  return false;
}

export function isDoneOn(t: Task, d: ISODate) {
  return isRecurring(t) ? t.doneDates.includes(d) : t.doneDates.length > 0;
}

/** Cose da fare che compaiono nella lista di un giorno. */
export function tasksForDay(tasks: Task[], d: ISODate): Task[] {
  return tasks.filter((t) => {
    if (t.archived) return false;
    if (isRecurring(t)) return scheduledOn(t, d);
    if (t.doneDates.length) return t.doneDates[0] === d;
    return !t.due || t.due <= d;
  });
}

export function isOverdue(t: Task, d: ISODate) {
  return !isRecurring(t) && !t.doneDates.length && !!t.due && t.due < d;
}

/** Serie di giorni in programma fatti di fila (oggi non fatto non interrompe la serie). */
export function streakOf(t: Task, d: ISODate) {
  if (!isRecurring(t)) return 0;
  const done = new Set(t.doneDates);
  let n = 0;
  let cur = d;
  if (!done.has(cur)) cur = addDays(cur, -1);
  for (let i = 0; i < 1000 && cur >= t.createdAt; i++, cur = addDays(cur, -1)) {
    if (!scheduledOn(t, cur)) continue;
    if (!done.has(cur)) break;
    n++;
  }
  return n;
}

export function repeatLabel(t: Task) {
  if (t.repeat.kind === 'daily') return 'Ogni giorno';
  if (t.repeat.kind === 'weekly') {
    const names = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
    const ds = [...t.repeat.days].sort();
    if (ds.length === 5 && ds.every((x, i) => x === i)) return 'Nei giorni feriali';
    if (ds.length === 2 && ds[0] === 5 && ds[1] === 6) return 'Nel weekend';
    return ds.map((x) => names[x]).join(', ');
  }
  return '';
}
