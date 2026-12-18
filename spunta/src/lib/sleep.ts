// Ciclo del sonno: cicli di circa 90 minuti, più un quarto d'ora per addormentarsi.
export const CYCLE_MIN = 90;
export const FALL_ASLEEP_MIN = 15;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const fromMin = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

export interface SleepOption {
  cycles: number;
  time: string;
  /** Ore di sonno vero. */
  hours: number;
  best: boolean;
}

/** A che ora andare a letto per svegliarsi alle `wake` alla fine di un ciclo. */
export function bedtimesFor(wake: string): SleepOption[] {
  const w = toMin(wake);
  return [6, 5, 4].map((c) => ({ cycles: c, time: fromMin(w - c * CYCLE_MIN - FALL_ASLEEP_MIN), hours: (c * CYCLE_MIN) / 60, best: c >= 5 }));
}

/** Se vai a letto alle `bed`, a che ora conviene la sveglia. */
export function wakeTimesFrom(bed: string): SleepOption[] {
  const b = toMin(bed);
  return [6, 5, 4].map((c) => ({ cycles: c, time: fromMin(b + FALL_ASLEEP_MIN + c * CYCLE_MIN), hours: (c * CYCLE_MIN) / 60, best: c >= 5 }));
}

export const nowHHMM = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Promemoria ogni sera nel Calendario: "tra 30 minuti a letto". */
export function bedtimeICS(bed: string, wake: string): string {
  const now = new Date();
  const [h, m] = bed.split(':').map(Number);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  const pad = (n: number) => String(n).padStart(2, '0');
  const dt = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}T${pad(start.getHours())}${pad(start.getMinutes())}00`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Sonno//IT', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:spunta-bedtime@spunta.local', `DTSTAMP:${stamp}`, `DTSTART:${dt}`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY',
    `SUMMARY:🌙 A letto (sveglia alle ${wake})`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Tra 30 minuti a letto per svegliarti riposato alle ${wake}`, 'TRIGGER:-PT30M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}
