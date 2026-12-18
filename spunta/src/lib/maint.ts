// Manutenzioni e scadenze: auto, casa, documenti, salute, animali.
import { addMonths, diffDays, fmtDay, today, type ISODate } from './dates';
import type { Maint, MaintCat } from './types';

export const MAINT_CATS: { id: MaintCat; label: string; emoji: string; tx: string }[] = [
  { id: 'auto', label: 'Auto e moto', emoji: '🚗', tx: 'trasporti' },
  { id: 'casa', label: 'Casa', emoji: '🏠', tx: 'casa' },
  { id: 'documenti', label: 'Documenti', emoji: '🪪', tx: 'altro' },
  { id: 'salute', label: 'Salute', emoji: '🩺', tx: 'salute' },
  { id: 'animali', label: 'Animali', emoji: '🐾', tx: 'animali' },
  { id: 'altro', label: 'Altro', emoji: '📌', tx: 'altro' },
];

type Preset = { name: string; emoji: string; cat: MaintCat; every?: Maint['every']; remind: number };
export const MAINT_PRESETS: Preset[] = [
  { name: 'Bollo auto', emoji: '💶', cat: 'auto', every: { n: 1, unit: 'anni' }, remind: 14 },
  { name: 'Assicurazione auto', emoji: '🛡️', cat: 'auto', every: { n: 1, unit: 'anni' }, remind: 30 },
  { name: 'Revisione', emoji: '🔧', cat: 'auto', every: { n: 2, unit: 'anni' }, remind: 30 },
  { name: 'Tagliando', emoji: '🛠️', cat: 'auto', every: { n: 1, unit: 'anni' }, remind: 14 },
  { name: 'Cambio gomme', emoji: '🛞', cat: 'auto', every: { n: 6, unit: 'mesi' }, remind: 14 },
  { name: 'Controllo caldaia', emoji: '🔥', cat: 'casa', every: { n: 1, unit: 'anni' }, remind: 30 },
  { name: 'Filtri del condizionatore', emoji: '❄️', cat: 'casa', every: { n: 1, unit: 'anni' }, remind: 14 },
  { name: 'Pulizia filtro lavatrice', emoji: '🧺', cat: 'casa', every: { n: 3, unit: 'mesi' }, remind: 3 },
  { name: 'Batterie rilevatore fumo', emoji: '🔋', cat: 'casa', every: { n: 1, unit: 'anni' }, remind: 7 },
  { name: 'Carta d’identità', emoji: '🪪', cat: 'documenti', remind: 60 },
  { name: 'Passaporto', emoji: '🛂', cat: 'documenti', remind: 90 },
  { name: 'Patente', emoji: '🚘', cat: 'documenti', remind: 60 },
  { name: 'Tessera sanitaria', emoji: '💳', cat: 'documenti', remind: 30 },
  { name: 'Dentista (controllo)', emoji: '🦷', cat: 'salute', every: { n: 6, unit: 'mesi' }, remind: 14 },
  { name: 'Visita oculistica', emoji: '👓', cat: 'salute', every: { n: 1, unit: 'anni' }, remind: 14 },
  { name: 'Vaccino del cane o del gatto', emoji: '💉', cat: 'animali', every: { n: 1, unit: 'anni' }, remind: 14 },
  { name: 'Antipulci', emoji: '🐾', cat: 'animali', every: { n: 1, unit: 'mesi' }, remind: 2 },
];

export const MAINT_EMOJIS = ['🔧', '🛠️', '🚗', '🛞', '💶', '🛡️', '🔥', '❄️', '💡', '🔋', '🧺', '🪪', '🛂', '🚘', '🦷', '👓', '💉', '🐾', '📄', '📌'];

/** Prossima scadenza dopo averla fatta il giorno `done`. */
export function nextDue(m: Pick<Maint, 'due' | 'every'>, done: ISODate = today()): ISODate | null {
  if (!m.every) return null;
  const months = m.every.unit === 'anni' ? m.every.n * 12 : m.every.n;
  // Se l'hai fatta in ritardo si riparte da oggi, altrimenti dalla scadenza.
  const from = done > m.due ? done : m.due;
  const ym = addMonths(from.slice(0, 7), months);
  const day = Math.min(Number(from.slice(8)), new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate());
  return `${ym}-${String(day).padStart(2, '0')}`;
}

export const everyLabel = (e?: Maint['every']) =>
  !e ? 'Una volta' : e.unit === 'anni' ? (e.n === 1 ? 'Ogni anno' : `Ogni ${e.n} anni`) : e.n === 1 ? 'Ogni mese' : `Ogni ${e.n} mesi`;

export function dueLabel(m: Pick<Maint, 'due'>, d: ISODate = today()) {
  const n = diffDays(m.due, d);
  if (n < -1) return `Scaduta da ${-n} giorni`;
  if (n === -1) return 'Scaduta ieri';
  if (n === 0) return 'Scade oggi';
  if (n === 1) return 'Scade domani';
  if (n <= 60) return `Tra ${n} giorni`;
  return m.due.slice(0, 4) === d.slice(0, 4) ? fmtDay(m.due) : `${fmtDay(m.due)} ${m.due.slice(0, 4)}`;
}
export type DueLevel = 'late' | 'now' | 'ok';
export const dueLevel = (m: Pick<Maint, 'due' | 'remind'>, d: ISODate = today()): DueLevel => {
  const n = diffDays(m.due, d);
  return n < 0 ? 'late' : n <= m.remind ? 'now' : 'ok';
};

/** Quelle da fare adesso (scadute o dentro il preavviso). */
export const maintDue = (list: Maint[], d: ISODate = today()) => list.filter((m) => !m.done && dueLevel(m, d) !== 'ok').sort((a, b) => (a.due < b.due ? -1 : 1));

/** Nel Calendario: evento il giorno della scadenza, avviso alle 9 con i giorni di preavviso, ripetuto se serve. */
export function maintICS(m: Maint): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Scadenze//IT', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:spunta-maint-${m.id}@spunta.local`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${m.due.replaceAll('-', '')}`, `SUMMARY:${esc(`${m.emoji} ${m.name}`)}`];
  if (m.every) lines.push(`RRULE:FREQ=${m.every.unit === 'anni' ? 'YEARLY' : 'MONTHLY'};INTERVAL=${m.every.n}`);
  if (m.note) lines.push(`DESCRIPTION:${esc(m.note)}`);
  lines.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${m.name}: ${m.remind ? `tra ${m.remind} giorni` : 'oggi'}`)}`, m.remind ? `TRIGGER:-P${m.remind - 1}DT15H` : 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}
