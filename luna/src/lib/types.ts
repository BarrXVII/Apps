import type { ISODate } from './dates';
import type { FunData } from './fun';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';

export interface DayLog {
  date: ISODate;
  flow?: Flow;
  symptoms: string[];
  moods: string[];
  note?: string;
  /** Misure del giorno: temperatura basale, peso, sonno, attività. */
  measures?: Measures;
}

export interface Measures {
  /** Temperatura basale al risveglio (°C). */
  temp?: number;
  /** Peso (kg). */
  weight?: number;
  /** Ore di sonno. */
  sleep?: number;
  /** Qualità del sonno da 1 (pessimo) a 5 (ottimo). */
  sleepQ?: number;
  /** Minuti di attività fisica. */
  activity?: number;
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
  /** Svago: widget e minigiochi. */
  fun?: Partial<FunData>;
  /** Tema, testo, home e annotazioni. */
  appearance?: Partial<Appearance>;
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

export type ThemeId = 'rose' | 'mint' | 'peach' | 'lavender' | 'sky' | 'neutral' | 'custom';

export interface Appearance {
  theme: ThemeId;
  /** Colore principale del tema "a scelta" ('#rrggbb'). */
  customColor: string;
  dark: 'off' | 'on' | 'auto';
  /** Nome per il saluto in home. */
  name: string;
  textSize: 'normal' | 'large' | 'xl';
  corners: 'round' | 'soft' | 'square';
  decorations: boolean;
  animations: boolean;
  /** Singole animazioni (valgono solo con "animations" acceso). */
  motion: Motion;
  /** Riquadri della home del ciclo. */
  tiles: { next: boolean; fertile: boolean; confidence: boolean; average: boolean };
  /** Nasconde finestra fertile e ovulazione in tutta l'app. */
  showFertile: boolean;
  /** Stato dei gruppi di annotazioni: aperto di default o nascosto. */
  groupPrefs: Record<string, 'open' | 'closed' | 'hidden'>;
}

export interface Motion {
  /** Rimbalzo e onda di colore al tocco. */
  buttons: boolean;
  /** Vibrazione leggera al tocco (dove il telefono la supporta). */
  haptics: boolean;
  /** Card che entrano mentre scorri. */
  reveal: boolean;
  /** Coriandoli, cuori e stelline. */
  celebrate: boolean;
  /** Schermate che scivolano e anello che si riempie. */
  transitions: boolean;
}

export const DEFAULT_MOTION: Motion = { buttons: true, haptics: true, reveal: true, celebrate: true, transitions: true };

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'rose',
  customColor: '#e86a8a',
  dark: 'off',
  name: '',
  textSize: 'normal',
  corners: 'round',
  decorations: true,
  animations: true,
  motion: DEFAULT_MOTION,
  tiles: { next: true, fertile: true, confidence: true, average: true },
  showFertile: true,
  groupPrefs: {},
};

export function appearanceOf(s: { appearance?: Partial<Appearance> } | null | undefined): Appearance {
  const a = s?.appearance ?? {};
  return { ...DEFAULT_APPEARANCE, ...a, tiles: { ...DEFAULT_APPEARANCE.tiles, ...(a.tiles ?? {}) }, motion: { ...DEFAULT_MOTION, ...(a.motion ?? {}) }, groupPrefs: { ...(a.groupPrefs ?? {}) } };
}
