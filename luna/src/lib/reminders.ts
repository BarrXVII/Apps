// Promemoria locali. Una PWA può mostrare notifiche solo quando il browser la esegue:
// per avvisi garantiti c'è l'export nel calendario (ics.ts).
import { addDays, today } from './dates';
import { isArtifact } from './platform';
import { infoForDate, type CycleStats } from './cycle';
import type { DayLog, Settings } from './types';

export interface DueReminder {
  key: string;
  title: string;
  body: string;
}

const FIRED_KEY = 'luna-fired-reminders';
const firedMem: Record<string, true> = {};

function fired(): Record<string, true> {
  try {
    return { ...JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}'), ...firedMem };
  } catch {
    return firedMem;
  }
}

export function dueReminders(s: Settings, st: CycleStats, logMap: Map<string, DayLog>, now = new Date()): DueReminder[] {
  const t = today();
  const info = infoForDate(t, st);
  const out: DueReminder[] = [];
  const r = s.reminders;
  if (info && r.period && !info.late && info.daysToNext >= 0 && info.daysToNext <= r.periodDaysBefore) {
    out.push({
      key: `period-${info.nextStart}`,
      title: info.daysToNext === 0 ? '🌑 Il ciclo potrebbe iniziare oggi' : `🌑 Ciclo tra ${info.daysToNext} ${info.daysToNext === 1 ? 'giorno' : 'giorni'}`,
      body: 'Tieni a portata di mano assorbenti o coppetta.',
    });
  }
  if (info && r.fertile && info.fertile && !infoForDate(addDays(t, -1), st)?.fertile) {
    out.push({ key: `fertile-${info.cycleStart}`, title: '✿ Inizia la finestra fertile', body: 'Sono i giorni con più probabilità di concepimento.' });
  }
  if (r.pill) {
    const [h, m] = r.pillTime.split(':').map(Number);
    const after = now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
    if (after && !logMap.get(t)?.symptoms.includes('pill')) {
      out.push({ key: `pill-${t}`, title: '💊 Pillola', body: 'Ricordati di prendere la pillola e segnarla in Luna.' });
    }
  }
  const f = fired();
  return out.filter((d) => !f[d.key]);
}

export function markFired(key: string) {
  firedMem[key] = true;
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(fired()));
  } catch {
    /* non disponibile */
  }
}

export function notificationsSupported() {
  if (isArtifact()) return false;
  return 'Notification' in window && 'serviceWorker' in navigator;
}

export async function askPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/** Mostra una notifica di sistema se permessa; altrimenti ritorna false (l'app mostra un banner). */
export async function notify(d: DueReminder): Promise<boolean> {
  if (isArtifact() || !('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(d.title, { body: d.body, icon: './icon.svg', tag: d.key });
    else new Notification(d.title, { body: d.body, icon: './icon.svg', tag: d.key });
    return true;
  } catch {
    return false;
  }
}
