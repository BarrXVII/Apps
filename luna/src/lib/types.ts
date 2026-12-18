import type { ISODate } from './dates';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';

export interface DayLog {
  date: ISODate;
  flow?: Flow;
  symptoms: string[];
  moods: string[];
  note?: string;
}

export interface Settings {
  onboarded: boolean;
  /** Durata media del ciclo indicata dall'utente (giorni). */
  cycleLength: number;
  /** Durata media delle mestruazioni (giorni). */
  periodLength: number;
  /** Inizio dell'ultimo ciclo indicato all'onboarding. */
  seedPeriodStart?: ISODate;
  reminders: Reminders;
}

export interface Reminders {
  /** Avviso prima del ciclo. */
  period: boolean;
  periodDaysBefore: number;
  /** Avviso all'inizio della finestra fertile. */
  fertile: boolean;
  /** Promemoria quotidiano per la pillola. */
  pill: boolean;
  /** Orario 'HH:MM'. */
  pillTime: string;
}

export const DEFAULT_REMINDERS: Reminders = {
  period: true,
  periodDaysBefore: 2,
  fertile: false,
  pill: false,
  pillTime: '21:00',
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  cycleLength: 28,
  periodLength: 5,
  reminders: DEFAULT_REMINDERS,
};
