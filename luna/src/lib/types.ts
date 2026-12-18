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
  /** Gravidanza in corso (modalità gravidanza attiva). */
  pregnancy?: Pregnancy;
  /** Gravidanze concluse: i cicli che le contengono non entrano nelle medie. */
  pregnancyHistory?: PastPregnancy[];
  /** Dopo una gravidanza, le previsioni ripartono dal primo ciclo successivo a questa data. */
  cycleResumeFrom?: ISODate;
}

export interface PregnancyLog {
  date: ISODate;
  symptoms: string[];
  moods: string[];
  note?: string;
}

export interface ChecklistEntry {
  done: boolean;
  date?: ISODate;
  note?: string;
}

export interface KickSession {
  /** Inizio (ms). */
  start: number;
  /** Fine (ms), assente se in corso. */
  end?: number;
  count: number;
}

export interface Contraction {
  start: number;
  end?: number;
}

export interface Pregnancy {
  /** Primo giorno dell'ultimo ciclo prima della gravidanza. */
  lmp: ISODate;
  dueDate: ISODate;
  dueSource: 'lmp' | 'doctor' | 'ultrasound';
  /** Quando è stata attivata la modalità (ms): serve per il pulsante Annulla. */
  startedAt: number;
  undoDismissed?: boolean;
  diary: Record<ISODate, PregnancyLog>;
  checklist: Record<string, ChecklistEntry>;
  kicks: KickSession[];
  contractions: Contraction[];
  weights: { date: ISODate; kg: number }[];
}

export interface PastPregnancy {
  lmp: ISODate;
  end: ISODate;
  outcome: 'birth' | 'loss';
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
