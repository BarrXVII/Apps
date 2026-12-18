// Export dei promemoria come file .ics: il calendario del telefono li notifica in modo affidabile,
// anche ad app chiusa. Il file contiene solo date previste, nessun dato annotato.
import { addDays, today, type ISODate } from './dates';
import { predictedStarts, type CycleStats } from './cycle';
import type { Settings } from './types';

const ymd = (d: ISODate) => d.replaceAll('-', '');

function stamp() {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
}

function allDay(uid: string, start: ISODate, endExcl: ISODate, title: string, alarmDaysBefore?: number) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}@luna.local`,
    `DTSTAMP:${stamp()}`,
    `DTSTART;VALUE=DATE:${ymd(start)}`,
    `DTEND;VALUE=DATE:${ymd(endExcl)}`,
    `SUMMARY:${title}`,
    'TRANSP:TRANSPARENT',
  ];
  if (alarmDaysBefore !== undefined) {
    // Avviso alle 9:00 del giorno indicato.
    const trig = alarmDaysBefore > 0 ? `-P${alarmDaysBefore - 1}DT15H` : 'PT9H';
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, `TRIGGER:${trig}`, 'END:VALARM');
  }
  lines.push('END:VEVENT');
  return lines;
}

export function buildICS(s: Settings, st: CycleStats, cycles = 6): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Luna//Ciclo//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Luna'];
  const r = s.reminders;
  for (const start of predictedStarts(st, cycles)) {
    lines.push(...allDay(`period-${start}`, start, addDays(start, st.periodLength), '🌑 Ciclo previsto', r.period ? r.periodDaysBefore : undefined));
    if (r.fertile) {
      // Finestra fertile del ciclo che termina con questo inizio.
      const prevStart = addDays(start, -st.avgLength);
      const ov = addDays(prevStart, st.ovulationDay - 1);
      const fStart = addDays(ov, -5);
      if (fStart >= today()) {
        lines.push(...allDay(`fertile-${fStart}`, fStart, addDays(ov, 2), '✿ Finestra fertile (stima)', 0));
      }
    }
  }
  if (r.pill) {
    const [h, m] = r.pillTime.split(':');
    const d = new Date();
    const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    lines.push(
      'BEGIN:VEVENT',
      'UID:pill@luna.local',
      `DTSTAMP:${stamp()}`,
      `DTSTART:${date}T${h}${m}00`,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:💊 Pillola',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Prendi la pillola',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
