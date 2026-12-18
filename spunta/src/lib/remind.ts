// Promemoria delle cose da fare che arrivano sull'iPhone anche ad app chiusa.
// Un'app web non può programmare notifiche da sola, quindi li affida a un'app di sistema:
// - Calendario: un evento .ics con l'avviso (anche per le cose che si ripetono);
// - Promemoria: un comando rapido "Spunta" che crea il promemoria con la data dell'avviso.
// Con l'app aperta, in più, avvisa con una notifica.
import { addDays, fromISO, today, type ISODate } from './dates';
import type { Task } from './types';
import { saveFile } from './download';

export const REMIND_OPTIONS: [number, string][] = [
  [0, 'All’ora giusta'],
  [5, '5 minuti prima'],
  [15, '15 minuti prima'],
  [30, '30 minuti prima'],
  [60, '1 ora prima'],
  [120, '2 ore prima'],
  [1440, '1 giorno prima'],
];
export const remindLabel = (m: number) => REMIND_OPTIONS.find(([v]) => v === m)?.[1] ?? `${m} minuti prima`;

export const SHORTCUT_NAME = 'Spunta';
const DEFAULT_TIME = '09:00';
const pad = (n: number) => String(n).padStart(2, '0');

/** Prossimo giorno in cui la cosa è in programma, da `from` in poi. */
export function nextDate(t: Task, from: ISODate = today()): ISODate | null {
  if (t.repeat.kind === 'none') return t.due ?? null;
  for (let i = 0, d = from > t.createdAt ? from : t.createdAt; i < 8; i++, d = addDays(d, 1)) {
    if (t.repeat.kind === 'daily') return d;
    if (t.repeat.days.includes((fromISO(d).getDay() + 6) % 7)) return d;
  }
  return null;
}

/** Quando deve suonare il promemoria (data e ora locali), per la prossima volta in programma. */
export function alarmAt(t: Task, from: ISODate = today()): Date | null {
  if (t.remind === undefined) return null;
  const d = nextDate(t, from);
  if (!d) return null;
  const [h, m] = (t.time ?? DEFAULT_TIME).split(':').map(Number);
  const at = fromISO(d);
  at.setHours(h, m, 0, 0);
  return new Date(at.getTime() - t.remind * 60_000);
}

const icsDate = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

function vevent(t: Task, stamp: string): string[] {
  const d = nextDate(t);
  if (!d) return [];
  const [h, m] = (t.time ?? DEFAULT_TIME).split(':').map(Number);
  const start = fromISO(d);
  start.setHours(h, m, 0, 0);
  const lines = ['BEGIN:VEVENT', `UID:spunta-task-${t.id}@spunta.local`, `DTSTAMP:${stamp}`];
  if (t.time) lines.push(`DTSTART:${icsDate(start)}`, 'DURATION:PT15M');
  else lines.push(`DTSTART;VALUE=DATE:${d.replaceAll('-', '')}`);
  if (t.repeat.kind === 'daily') lines.push('RRULE:FREQ=DAILY');
  if (t.repeat.kind === 'weekly') lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${[...t.repeat.days].sort().map((x) => BYDAY[x]).join(',')}`);
  lines.push(`SUMMARY:${esc(`${t.emoji} ${t.title}`)}`);
  if (t.note) lines.push(`DESCRIPTION:${esc(t.note)}`);
  lines.push('TRANSP:TRANSPARENT');
  if (t.remind !== undefined) {
    // Per gli eventi di tutto il giorno l'avviso è riferito alla mezzanotte: lo porto alle 9.
    const before = t.time ? t.remind : t.remind - 9 * 60;
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t.title)}`, before >= 0 ? `TRIGGER:-PT${before}M` : `TRIGGER:PT${-before}M`, 'END:VALARM');
  }
  lines.push('END:VEVENT');
  return lines;
}

/** File calendario con una o più cose da fare e il loro avviso. */
export function tasksICS(tasks: Task[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Cose da fare//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Spunta'];
  for (const t of tasks) lines.push(...vevent(t, stamp));
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Testo che il comando rapido legge: titolo, a capo, data e ora dell'avviso (AAAA-MM-GG HH:MM). */
export function shortcutText(t: Task): string | null {
  const at = alarmAt(t);
  if (!at) return null;
  return `${t.emoji} ${t.title}\n${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

export const shortcutURL = (text: string) => `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(text)}`;

/** Promemoria in arrivo con l'app aperta (per la notifica dentro l'app): quelli scattati negli ultimi `windowMin` minuti. */
export function dueAlarms(tasks: Task[], now = new Date(), windowMin = 30) {
  const t0 = today();
  return tasks
    .filter((t) => !t.archived && t.remind !== undefined && !(t.repeat.kind === 'none' ? t.doneDates.length : t.doneDates.includes(nextDate(t, t0) ?? '')))
    .map((t) => ({ t, at: alarmAt(t, t0) }))
    .filter((x): x is { t: Task; at: Date } => !!x.at && x.at <= now && now.getTime() - x.at.getTime() < windowMin * 60_000);
}

/* ---------- consegna all'iPhone e avvisi ad app aperta ---------- */

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'promemoria';

/**
 * Manda il promemoria a un'app dell'iPhone. Va chiamata dentro il tocco dell'utente.
 * Calendario: scarica l'evento (l'iPhone chiede "Aggiungi tutto").
 * Promemoria: apre il comando rapido "Spunta".
 */
export async function deliverReminder(t: Task, via: 'calendar' | 'shortcut'): Promise<boolean> {
  if (via === 'shortcut') {
    const text = shortcutText(t);
    if (!text) return false;
    location.href = shortcutURL(text);
    return true;
  }
  return saveFile(`spunta-${slug(t.title)}.ics`, tasksICS([t]), 'text/calendar');
}

export async function exportAllReminders(tasks: Task[]): Promise<number> {
  const list = tasks.filter((t) => !t.archived && t.remind !== undefined && (t.repeat.kind !== 'none' || !t.doneDates.length) && nextDate(t));
  if (list.length) await saveFile('spunta-promemoria.ics', tasksICS(list), 'text/calendar');
  return list.length;
}

const SEEN_KEY = 'spunta-task-alarms';
/** Avvisa (notifica di sistema se permessa, altrimenti `onToast`) dei promemoria appena scattati. */
export async function checkTaskAlarms(tasks: Task[], onToast: (text: string) => void, now = new Date()) {
  let seen: string[] = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
  } catch {
    /* niente */
  }
  const fresh = dueAlarms(tasks, now).filter(({ t, at }) => !seen.includes(`${t.id}@${at.getTime()}`));
  if (!fresh.length) return;
  for (const { t, at } of fresh) {
    seen.push(`${t.id}@${at.getTime()}`);
    const body = t.time ? `Alle ${t.time}` : 'Oggi';
    const title = `⏰ ${t.emoji} ${t.title}`;
    let shown = false;
    if (document.visibilityState === 'hidden' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) await reg.showNotification(title, { body, icon: './icon-192.png', tag: `task-${t.id}` });
        else new Notification(title, { body, tag: `task-${t.id}` });
        shown = true;
      } catch {
        /* non supportato */
      }
    }
    if (!shown) onToast(`${t.emoji} ${t.title} · ${body.toLowerCase()}`);
  }
  localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-200)));
}
