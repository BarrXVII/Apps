// Abbonamenti: prossimi rinnovi, avvisi qualche giorno prima e spesa al mese.
import { addDays, daysInMonth, diffDays, fromISO, today, toISO, type ISODate } from './dates';
import { uid, type State, type Sub, type SubCycle } from './types';

export const CYCLE_NAME: Record<SubCycle, { every: string; short: string }> = {
  week: { every: 'Ogni settimana', short: '/sett.' },
  month: { every: 'Ogni mese', short: '/mese' },
  year: { every: 'Ogni anno', short: '/anno' },
};

export const SUB_PRESETS: { name: string; emoji: string; color: string; amount: number; category: string }[] = [
  { name: 'Netflix', emoji: '🎬', color: '#e50914', amount: 1399, category: 'abbonamenti' },
  { name: 'Spotify', emoji: '🎧', color: '#1db954', amount: 1199, category: 'abbonamenti' },
  { name: 'Disney+', emoji: '🏰', color: '#113ccf', amount: 999, category: 'abbonamenti' },
  { name: 'Prime', emoji: '📦', color: '#00a8e1', amount: 499, category: 'abbonamenti' },
  { name: 'YouTube Premium', emoji: '▶️', color: '#ff0000', amount: 1399, category: 'abbonamenti' },
  { name: 'iCloud', emoji: '☁️', color: '#3693f3', amount: 299, category: 'abbonamenti' },
  { name: 'Palestra', emoji: '🏋️', color: '#ff922b', amount: 3500, category: 'salute' },
  { name: 'Telefono', emoji: '📱', color: '#7c5cff', amount: 999, category: 'bollette' },
  { name: 'Internet di casa', emoji: '🛜', color: '#22b8cf', amount: 2690, category: 'bollette' },
  { name: 'PlayStation Plus', emoji: '🎮', color: '#0070d1', amount: 899, category: 'abbonamenti' },
];

/** Data del rinnovo dopo `d`. */
export function advance(sub: Pick<Sub, 'cycle' | 'day'>, d: ISODate): ISODate {
  if (sub.cycle === 'week') return addDays(d, 7);
  const x = fromISO(d);
  const y = x.getFullYear() + (sub.cycle === 'year' ? 1 : 0);
  const m = x.getMonth() + (sub.cycle === 'month' ? 1 : 0);
  const first = new Date(y, m, 1);
  const ym = toISO(first).slice(0, 7);
  return `${ym}-${String(Math.min(sub.day, daysInMonth(ym))).padStart(2, '0')}`;
}

/**
 * Porta avanti i rinnovi passati; se l'abbonamento lo prevede, segna ogni rinnovo tra le uscite.
 * Restituisce quanti rinnovi ha segnato.
 */
export function applySubs(s: State, day: ISODate = today()): number {
  let added = 0;
  for (const sub of s.subs) {
    for (let guard = 0; sub.next <= day && guard < 120; guard++) {
      if (sub.autoTx && !sub.paused) {
        s.money.push({ id: uid(), date: sub.next, amount: sub.amount, kind: 'out', category: sub.category, note: `${sub.emoji} ${sub.name}`, subId: sub.id });
        added++;
      }
      sub.next = advance(sub, sub.next);
    }
  }
  return added;
}

/** Abbonamenti che si rinnovano entro i giorni di preavviso scelti. */
export function subsDue(s: State, day: ISODate = today()) {
  return s.subs
    .filter((x) => !x.paused && x.alertDays > 0)
    .map((x) => ({ sub: x, inDays: diffDays(x.next, day) }))
    .filter((x) => x.inDays >= 0 && x.inDays <= x.sub.alertDays)
    .sort((a, b) => a.inDays - b.inDays);
}

/** Costo al mese (in centesimi) di un abbonamento. */
export const monthly = (x: Pick<Sub, 'amount' | 'cycle'>) => (x.cycle === 'month' ? x.amount : x.cycle === 'year' ? x.amount / 12 : (x.amount * 52) / 12);

export const subsTotals = (subs: Sub[]) => {
  const m = subs.filter((x) => !x.paused).reduce((n, x) => n + monthly(x), 0);
  return { month: Math.round(m), year: Math.round(m * 12) };
};

export const inDaysLabel = (n: number) => (n === 0 ? 'oggi' : n === 1 ? 'domani' : `tra ${n} giorni`);

/** Calendario con i rinnovi e l'avviso qualche giorno prima, per averlo anche ad app chiusa. */
export function subsICS(subs: Sub[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Abbonamenti//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Spunta · abbonamenti'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const freq = { week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' } as const;
  for (const x of subs.filter((s) => !s.paused)) {
    const eur = (x.amount / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
    lines.push(
      'BEGIN:VEVENT',
      `UID:spunta-sub-${x.id}@spunta.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${x.next.replaceAll('-', '')}`,
      `RRULE:FREQ=${freq[x.cycle]}`,
      `SUMMARY:${x.emoji} Rinnovo ${x.name} (${eur})`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${x.name} si rinnova tra ${x.alertDays} giorni`,
      x.alertDays > 0 ? `TRIGGER:-P${x.alertDays - 1}DT15H` : 'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
