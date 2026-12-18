// Date come stringhe locali 'YYYY-MM-DD' per evitare problemi di fuso orario.
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): ISODate {
  return toISO(new Date());
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Giorni da a → b (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function formatLong(s: ISODate): string {
  return fromISO(s).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatShort(s: ISODate): string {
  return fromISO(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

export function weekdayLetter(s: ISODate): string {
  return fromISO(s).toLocaleDateString('it-IT', { weekday: 'narrow' });
}
