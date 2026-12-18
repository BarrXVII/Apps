// Promemoria dell'acqua. Mentre l'app è aperta: banner e, se permesso, notifica.
// Per averli anche ad app chiusa: file .ics per il calendario del telefono.
import type { State } from './types';
import { today } from './dates';

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

export function waterDue(s: State, now = new Date()): boolean {
  const r = s.core.settings.waterReminder;
  if (!r.on) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins < toMin(r.from) || mins > toMin(r.to)) return false;
  if ((s.days[today()]?.water ?? 0) >= s.core.settings.waterGoal) return false;
  const last = Math.max(s.core.lastSipAt ?? 0, s.core.lastReminder ?? 0);
  return now.getTime() - last >= r.everyMin * 60_000;
}

export async function askNotifications(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission().catch(() => 'denied')) === 'granted';
}

export async function notifyWater() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const title = 'Un sorso d’acqua? 💧';
  const body = 'Apri Spunta e riempi il bicchiere.';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: './icon-192.png', tag: 'water' });
    else new Notification(title, { body, tag: 'water' });
  } catch {
    /* non supportato */
  }
}

/** Calendario con un evento ripetuto ogni giorno per ogni orario del promemoria. */
export function waterICS(s: State): string {
  const r = s.core.settings.waterReminder;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Acqua//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Spunta · acqua'];
  const start = today().replaceAll('-', '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const every = Math.max(30, r.everyMin);
  for (let m = toMin(r.from), i = 0; m <= toMin(r.to) && i < 30; m += every, i++) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    lines.push(
      'BEGIN:VEVENT',
      `UID:spunta-water-${hh}${mm}@spunta.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}T${hh}${mm}00`,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:💧 Bevi un bicchiere d’acqua',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Bevi un bicchiere d’acqua',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
