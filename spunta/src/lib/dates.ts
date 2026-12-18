// Date in formato ISO locale (AAAA-MM-GG), senza fusi orari.
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: ISODate) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => toISO(new Date());
export const addDays = (s: ISODate, n: number) => {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const diffDays = (a: ISODate, b: ISODate) => Math.round((fromISO(a).getTime() - fromISO(b).getTime()) / 86_400_000);
/** 0 = lunedì … 6 = domenica. */
export const weekday = (s: ISODate) => (fromISO(s).getDay() + 6) % 7;
export const weekStart = (s: ISODate) => addDays(s, -weekday(s));
export const monthKey = (s: ISODate) => s.slice(0, 7);
export const daysInMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const addMonths = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export const WEEKDAYS_SHORT = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
export const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
export const MONTHS = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
export const MONTHS_SHORT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

export function fmtDay(s: ISODate, withWeekday = true) {
  const d = fromISO(s);
  const t = today();
  if (s === t) return 'Oggi';
  if (s === addDays(t, -1)) return 'Ieri';
  if (s === addDays(t, 1)) return 'Domani';
  return `${withWeekday ? WEEKDAYS[weekday(s)] + ' ' : ''}${d.getDate()} ${MONTHS_SHORT[d.getMonth()].toLowerCase()}`;
}
export const fmtMonth = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
