import type { ISODate } from './dates';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type Capsule = 'bronze' | 'silver' | 'gold' | 'diamond';

export type Repeat = { kind: 'none' } | { kind: 'daily' } | { kind: 'weekly'; days: number[] };

export interface Task {
  id: string;
  title: string;
  emoji: string;
  difficulty: Difficulty;
  category: string;
  repeat: Repeat;
  /** Scadenza (solo per le cose da fare una volta). */
  due?: ISODate;
  /** Orario (HH:MM), facoltativo. */
  time?: string;
  /** Promemoria: quanti minuti prima dell'orario (0 = all'ora). Senza orario vale per le 9:00. */
  remind?: number;
  note?: string;
  createdAt: ISODate;
  /** Giorni in cui è stata fatta (per le ripetute) o il giorno in cui è stata fatta (una volta). */
  doneDates: ISODate[];
  archived?: boolean;
}

export interface Walk {
  /** Inizio, in millisecondi. */
  start: number;
  min: number;
  /** Metri percorsi. */
  m: number;
  steps: number;
}

export interface DayRec {
  /** Acqua bevuta, in ml. */
  water: number;
  /** Ultimi bicchieri, per annullare. */
  sips?: number[];
  mood?: number; // 1..5
  moodNote?: string;
  focusMin?: number;
  breathMin?: number;
  sleepH?: number;
  /** Camminate tracciate con la posizione. */
  walks?: Walk[];
  /** Valori degli obiettivi del giorno (id obiettivo → quantità). */
  goals?: Record<string, number>;
}

export interface Goal {
  id: string;
  name: string;
  emoji: string;
  /** Unità mostrata dopo il numero (passi, porzioni, min…). */
  unit: string;
  target: number;
  /** Quanto aggiunge un tocco su "+". */
  step: number;
  color: string;
  on: boolean;
  /** Obiettivo predefinito (non si elimina, si spegne). */
  preset?: boolean;
}

export interface Tx {
  id: string;
  date: ISODate;
  /** In centesimi, sempre positivo. */
  amount: number;
  kind: 'in' | 'out';
  category: string;
  note?: string;
  recurringId?: string;
  /** Spesa nata da un abbonamento. */
  subId?: string;
  /** La mia parte di una spesa divisa. */
  splitId?: string;
}

/* ---------- abitudini ---------- */
export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** Giorni della settimana in cui va fatta (0 = lunedì … 6 = domenica). */
  days: number[];
  /** Giorni in cui è stata fatta. */
  done: ISODate[];
  createdAt: ISODate;
  /** Serie più lunga di sempre. */
  best: number;
  archived?: boolean;
}

/* ---------- abbonamenti ---------- */
export type SubCycle = 'week' | 'month' | 'year';
export interface Sub {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** Centesimi per ogni rinnovo. */
  amount: number;
  cycle: SubCycle;
  /** Prossimo rinnovo. */
  next: ISODate;
  /** Giorno del mese del rinnovo (per i mesi più corti). */
  day: number;
  category: string;
  /** Quanti giorni prima avvisare. */
  alertDays: number;
  /** Al rinnovo lo segna da solo tra le uscite. */
  autoTx: boolean;
  paused?: boolean;
}

/* ---------- insieme (spese divise e lista condivisa) ---------- */
export interface SplitItem {
  id: string;
  date: ISODate;
  desc: string;
  emoji: string;
  /** Centesimi. */
  amount: number;
  /** Chi ha pagato (id persona). */
  paidBy: string;
  /** Quanto tocca a chi ha pagato, in %: 50 = a metà, 0 = tutto per l'altro, 100 = offerto. */
  share: number;
  /** Rimborso tra i due. */
  settle?: boolean;
  category?: string;
  /** Ultima modifica (ms), per sincronizzare. */
  at: number;
}

export interface ListItem {
  id: string;
  text: string;
  /** A chi tocca (id persona), se a qualcuno. */
  who?: string;
  done: boolean;
  at: number;
}

export interface Couple {
  /** Il mio id in questo spazio condiviso. */
  me: string;
  partner?: string;
  /** L'altra persona ha solo un nome scelto qui: non ha ancora mandato un codice. */
  partnerLocal?: boolean;
  names: Record<string, string>;
  items: SplitItem[];
  list: ListItem[];
  /** Elementi cancellati (id → quando), per non farli tornare con la sincronizzazione. */
  gone: Record<string, number>;
  /** Segna la mia parte di ogni spesa tra le mie uscite. */
  addMine: boolean;
  /** Spese divise già segnate tra le mie uscite. */
  counted: string[];
  lastSent?: number;
  lastGot?: number;
  /** Canale per la sincronizzazione in tempo reale (bacheca segreta + chiave di cifratura). */
  room?: Room;
  /** Sincronizzazione in tempo reale accesa. */
  live: boolean;
  /** Scambi di collezionabili tra i due telefoni. */
  trades?: Trade[];
  /** Cosa ho già fatto, su questo telefono, per ogni scambio ('out' = pezzi messi da parte). */
  tradeDone?: Record<string, 'out' | 'done'>;
  /** Collezione dell'altra persona, come l'ha mandata l'ultima volta. */
  partnerColl?: CollSummary;
}

export interface CollSummary {
  /** Pezzi che ha. */
  have: string[];
  /** Pezzi che ha almeno due volte (doppioni da scambiare). */
  extra: string[];
  at: number;
}

export interface Trade {
  id: string;
  /** Chi propone (dà `give` e riceve `want`). */
  from: string;
  to: string;
  give: string[];
  want: string[];
  status: 'open' | 'accepted' | 'declined' | 'cancelled';
  at: number;
}

export interface Room {
  /** Nome segreto del canale. */
  topic: string;
  /** Chiave AES-256 in base64url, la conoscono solo i due telefoni. */
  key: string;
  /** Ultimo messaggio ricevuto dal canale. */
  lastId?: string;
  /** Fin dove ho già mandato le mie modifiche (ms). */
  pushedAt?: number;
  /** Ultimo invio completo (ms). */
  fullAt?: number;
}

export interface Recurring {
  id: string;
  kind: 'in' | 'out';
  amount: number;
  category: string;
  note?: string;
  /** Giorno del mese (1–28). */
  day: number;
  /** Primo mese (AAAA-MM) da cui si applica. */
  from: string;
  /** Ultimo mese già aggiunto. */
  applied?: string;
}

export type ThemeId = string;

export interface Settings {
  theme: ThemeId;
  custom: [string, string];
  dark: 'auto' | 'on' | 'off';
  anim: boolean;
  sounds: boolean;
  haptics: boolean;
  waterGoal: number;
  glassMl: number;
  waterReminder: { on: boolean; everyMin: number; from: string; to: string };
  /** Limiti di spesa in centesimi (0 = nessuno). */
  limits: Record<LimitPeriod, number>;
  /** Da quando è attivo ogni limite (per i premi a fine periodo). */
  limitsSince: Partial<Record<LimitPeriod, ISODate>>;
  pippo: PippoSettings;
  /** Lunghezza del passo, per stimare i passi dalla strada fatta. */
  strideCm: number;
  /** Come arrivano i promemoria sull'iPhone: calendario o app Promemoria (con un comando rapido). */
  remindVia: 'calendar' | 'shortcut';
  /** "Oggi in 10 secondi" alla prima apertura del giorno. */
  brief: boolean;
}

export type LimitPeriod = 'week' | 'month' | 'year';

export interface SavingsMove {
  id: string;
  date: ISODate;
  /** Centesimi: positivo se messi da parte, negativo se ripresi. */
  amount: number;
}

export interface Savings {
  /** Centesimi nel salvadanaio. */
  balance: number;
  goal?: { name: string; amount: number; reached?: boolean };
  /** Ultimi movimenti (al massimo 200). */
  log: SavingsMove[];
  since?: ISODate;
}

/** Un salvadanaio in più, con nome e colori suoi. */
export interface Jar extends Savings {
  id: string;
  name: string;
  emoji: string;
  colors: [string, string];
}

export type ScratchPrize = { kind: 'dust'; n: number } | { kind: 'seeds'; n: number } | { kind: 'capsule'; c: Capsule };

export interface PippoSettings {
  on: boolean;
  /** Fischietta da solo ogni tanto (se i suoni sono attivi). */
  whistle: boolean;
  /** Ogni quanti minuti parla da solo. */
  everyMin: 30 | 60;
  /** Curiosità di attualità da Wikipedia (serve internet). */
  web: boolean;
}

export interface Owned {
  count: number;
  shiny: number;
  first: ISODate;
}

export interface Core {
  name: string;
  createdAt: ISODate;
  onboarded: boolean;
  settings: Settings;
  xp: number;
  capsules: Record<Capsule, number>;
  dust: number;
  owned: Record<string, Owned>;
  /** Trofei già riscattati. */
  trophies: string[];
  /** Bonus del giorno già dati (chiave giorno → elenco). */
  bonuses: Record<ISODate, string[]>;
  /** Capsule date per ogni completamento, per toglierle se si toglie la spunta. */
  taskRewards: Record<string, Capsule>;
  opened: number;
  goals: Goal[];
  /** Versione degli obiettivi predefiniti già applicata. */
  goalsV?: number;
  lastReminder?: number;
  lastSipAt?: number;
  /** Soldi messi da parte nel salvadanaio (non sono né entrate né uscite). */
  savings: Savings;
  /** Altri salvadanai. */
  jars?: Jar[];
  /** Periodi chiusi nel limite di spesa già premiati. */
  limitWins?: string[];
  /** Ultimo backup esportato in un file. */
  lastExport?: ISODate;
  /** Accessori di Pippo comprati e indossati. */
  wear: { owned: string[]; on: Partial<Record<WearSlot, string>> };
  /** Traguardi delle serie già premiati (abitudine:inizio-serie:giorni). */
  habitWins?: string[];
  /** Avvisi degli abbonamenti già chiusi (abbonamento:data). */
  subSeen?: string[];
  /** Ultima settimana di cui si è visto il riepilogo. */
  recapSeen?: ISODate;
  /** Partite in due giocate. */
  duoPlayed?: number;
  /** Pippo da accudire. */
  pet?: Pet;
  /** Scambi di collezionabili conclusi. */
  tradesDone?: number;
  /** Casetta di Pippo: arredi comprati, scelti e collezionabili sulla mensola. */
  house?: { owned: string[]; on: Record<string, string>; shelf: (string | null)[] };
  /** Cibi usati in tempo e buttati. */
  food?: { used: number; wasted: number };
  /** Pippo Run: record e semi raccolti oggi. */
  run?: { best: number; games: number; d?: ISODate; seeds?: number };
  /** Gratta e vinci del giorno: premio estratto e se è già stato grattato. */
  scratch?: { d: ISODate; prize: ScratchPrize; done: boolean };
  /** Gratta e vinci grattati in tutto. */
  scratched?: number;
}

export type WearSlot = 'head' | 'eyes' | 'neck';

/* ---------- scadenze in cucina ---------- */
export type PantryPlace = 'frigo' | 'freezer' | 'dispensa' | 'bevande';
export interface PantryItem {
  id: string;
  name: string;
  brand?: string;
  emoji: string;
  place: PantryPlace;
  expires: ISODate;
  /** "preferibilmente entro" (si può ancora consumare dopo, con attenzione). */
  bestBefore?: boolean;
  qty: number;
  barcode?: string;
  image?: string;
  addedAt: ISODate;
}

/* ---------- manutenzioni e scadenze ---------- */
export type MaintCat = 'auto' | 'casa' | 'documenti' | 'salute' | 'animali' | 'altro';
export interface Maint {
  id: string;
  name: string;
  emoji: string;
  cat: MaintCat;
  due: ISODate;
  /** Ogni quanto si ripete (assente = una volta sola). */
  every?: { n: number; unit: 'mesi' | 'anni' };
  /** Giorni di preavviso. */
  remind: number;
  /** Costo previsto, in centesimi. */
  cost?: number;
  note?: string;
  history: { date: ISODate; cost?: number }[];
  createdAt: ISODate;
  /** Fatta (solo per quelle che non si ripetono). */
  done?: boolean;
}

/* ---------- lista dei desideri ---------- */
export interface Wish {
  id: string;
  name: string;
  emoji: string;
  /** Centesimi. */
  price: number;
  link?: string;
  addedAt: ISODate;
  /** Giorni da aspettare prima di decidere. */
  wait: number;
  status: 'wait' | 'bought' | 'skipped' | 'saving';
  /** Salvadanaio dove sono finiti (rinuncia) o da cui arrivano (risparmio) i soldi. */
  jarId?: string;
  decidedAt?: ISODate;
}

/* ---------- viaggi e valigia ---------- */
export type TripKind = 'mare' | 'montagna' | 'neve' | 'citta' | 'lavoro' | 'campeggio';
export type Transport = 'aereo' | 'treno' | 'auto' | 'nave' | 'bus';
export type PackCat = 'vestiti' | 'igiene' | 'documenti' | 'tech' | 'salute' | 'extra';
export interface PackItem {
  id: string;
  name: string;
  emoji: string;
  cat: PackCat;
  qty: number;
  packed: boolean;
  /** Già messo almeno una volta (i punti si danno una volta sola). */
  once?: boolean;
}
export interface TripCheck {
  id: string;
  text: string;
  done: boolean;
}
export interface Trip {
  id: string;
  /** Dove si va. */
  dest: string;
  emoji: string;
  from?: ISODate;
  to?: ISODate;
  kinds: TripKind[];
  transport: Transport;
  /** Orario di partenza (HH:MM). */
  time?: string;
  stay?: string;
  who?: string;
  booking?: string;
  /** In centesimi. */
  budget?: number;
  note?: string;
  items: PackItem[];
  checks: TripCheck[];
  createdAt: ISODate;
  /** Giorno in cui la valigia è stata chiusa (tutto dentro). */
  closedAt?: ISODate;
  rewarded?: boolean;
}

export interface State {
  core: Core;
  tasks: Task[];
  days: Record<ISODate, DayRec>;
  money: Tx[];
  recurring: Recurring[];
  habits: Habit[];
  subs: Sub[];
  couple: Couple;
  trips: Trip[];
  pantry: PantryItem[];
  maint: Maint[];
  wishes: Wish[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'aurora',
  custom: ['#7c5cff', '#ff6fb1'],
  dark: 'auto',
  anim: true,
  sounds: true,
  haptics: true,
  waterGoal: 2000,
  glassMl: 250,
  waterReminder: { on: false, everyMin: 90, from: '09:00', to: '21:00' },
  limits: { week: 0, month: 0, year: 0 },
  limitsSince: {},
  pippo: { on: true, everyMin: 60, web: true, whistle: true },
  strideCm: 75,
  remindVia: 'calendar',
  brief: true,
};

export function emptyState(): State {
  return {
    core: {
      name: '',
      createdAt: new Date().toISOString().slice(0, 10),
      onboarded: false,
      settings: structuredClone(DEFAULT_SETTINGS),
      xp: 0,
      capsules: { bronze: 1, silver: 0, gold: 0, diamond: 0 },
      dust: 0,
      owned: {},
      trophies: [],
      bonuses: {},
      taskRewards: {},
      opened: 0,
      goals: defaultGoals(),
      goalsV: GOALS_V,
      savings: { balance: 0, log: [] },
      jars: [],
      wear: { owned: [], on: {} },
    },
    tasks: [],
    days: {},
    money: [],
    recurring: [],
    habits: [],
    subs: [],
    couple: emptyCouple(),
    trips: [],
    pantry: [],
    maint: [],
    wishes: [],
  };
}

export function emptyCouple(): Couple {
  return { me: uid(), names: {}, items: [], list: [], gone: {}, addMine: true, counted: [], live: true };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Almeno 4 obiettivi attivi di base, come l'acqua. */
export const MIN_GOALS_ON = 4;
export const GOALS_V = 3;
/** Obiettivi principali, sempre attivi insieme all'acqua. */
export const MAIN_GOALS = ['steps'];

export function defaultGoals(): Goal[] {
  return [
    { id: 'steps', name: 'Passi', emoji: '👟', unit: 'passi', target: 8000, step: 1000, color: '#ff922b', on: true, preset: true },
    { id: 'fruit', name: 'Frutta e verdura', emoji: '🥦', unit: 'porzioni', target: 5, step: 1, color: '#51cf66', on: true, preset: true },
    { id: 'read', name: 'Lettura', emoji: '📖', unit: 'min', target: 20, step: 5, color: '#845ef7', on: true, preset: true },
    { id: 'move', name: 'Movimento', emoji: '🤸', unit: 'min', target: 30, step: 10, color: '#f06595', on: true, preset: true },
    { id: 'meditate', name: 'Meditazione', emoji: '🧘', unit: 'min', target: 10, step: 5, color: '#22b8cf', on: false, preset: true },
    { id: 'study', name: 'Studio', emoji: '🎓', unit: 'min', target: 60, step: 15, color: '#4c6ef5', on: false, preset: true },
    { id: 'outside', name: 'Aria aperta', emoji: '🌳', unit: 'min', target: 30, step: 10, color: '#40c057', on: false, preset: true },
    { id: 'nosocial', name: 'Pause dal telefono', emoji: '📵', unit: 'volte', target: 3, step: 1, color: '#868e96', on: false, preset: true },
    { id: 'stretch', name: 'Stretching', emoji: '🤸‍♀️', unit: 'min', target: 10, step: 5, color: '#e64980', on: false, preset: true },
    { id: 'run', name: 'Corsa', emoji: '🏃', unit: 'km', target: 5, step: 1, color: '#fd7e14', on: false, preset: true },
    { id: 'bike', name: 'Bici', emoji: '🚴', unit: 'km', target: 10, step: 5, color: '#12b886', on: false, preset: true },
    { id: 'language', name: 'Lingua straniera', emoji: '🗣️', unit: 'min', target: 15, step: 5, color: '#7950f2', on: false, preset: true },
    { id: 'music', name: 'Strumento musicale', emoji: '🎸', unit: 'min', target: 20, step: 10, color: '#be4bdb', on: false, preset: true },
    { id: 'journal', name: 'Diario', emoji: '✍️', unit: 'volte', target: 1, step: 1, color: '#495057', on: false, preset: true },
    { id: 'gratitude', name: 'Cose belle di oggi', emoji: '🙏', unit: 'cose', target: 3, step: 1, color: '#fab005', on: false, preset: true },
    { id: 'vitamins', name: 'Vitamine e medicine', emoji: '💊', unit: 'volte', target: 1, step: 1, color: '#15aabf', on: false, preset: true },
    { id: 'skincare', name: 'Skincare', emoji: '🧴', unit: 'volte', target: 2, step: 1, color: '#f783ac', on: false, preset: true },
    { id: 'cook', name: 'Cucinare a casa', emoji: '🍳', unit: 'pasti', target: 2, step: 1, color: '#e8590c', on: false, preset: true },
    { id: 'call', name: 'Sentire qualcuno a cui tengo', emoji: '📞', unit: 'volte', target: 1, step: 1, color: '#339af0', on: false, preset: true },
    { id: 'plants', name: 'Piante', emoji: '🪴', unit: 'volte', target: 1, step: 1, color: '#2f9e44', on: false, preset: true },
    { id: 'dog', name: 'Passeggiata col cane', emoji: '🐕', unit: 'min', target: 30, step: 10, color: '#a0785a', on: false, preset: true },
    { id: 'clean', name: 'Pulizie', emoji: '🧹', unit: 'min', target: 15, step: 5, color: '#868e96', on: false, preset: true },
    { id: 'screen', name: 'Sera senza schermi', emoji: '🌙', unit: 'min', target: 30, step: 15, color: '#5c7cfa', on: false, preset: true },
  ];
}

export interface Pet {
  /** Valori 0-100 all'istante `at`. */
  food: number;
  fun: number;
  clean: number;
  at: number;
  /** Semi da dargli da mangiare (si guadagnano con i punti esperienza). */
  seeds: number;
  xpFrac: number;
  /** Punti amicizia. */
  bond: number;
  /** Ultimo regalo ritirato. */
  gift?: string;
  /** Punti amicizia presi oggi per tipo di cura. */
  today: { d: string; feed: number; play: number; bath: number; cuddle: number };
  /** Quante volte l'hai nutrito in tutto. */
  fed?: number;
  /** Parole e frasi che gli hai insegnato. */
  words?: string[];
}
