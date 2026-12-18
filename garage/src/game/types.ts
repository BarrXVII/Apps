// Tipi del gioco. Lo stato è un oggetto semplice (JSON) così si salva e si ricarica facilmente.

export type SectorId = 'tutor' | 'clinica' | 'agenti' | 'studio';
export type FounderId = 'ricercatrice' | 'venditore' | 'idealista';
export type Role = 'ricerca' | 'ingegneria' | 'crescita' | 'sicurezza';
export type ActionId = 'addestra' | 'prodotto' | 'marketing' | 'sicurezza' | 'investitori' | 'pausa' | 'verde';
export type Stat = 'quality' | 'safety' | 'reputation' | 'morale' | 'hype' | 'green';
export type Stage = 'plan' | 'event' | 'result' | 'report' | 'ended';

export type EndingId =
  | 'grattacielo'
  | 'acquisita'
  | 'fallimento'
  | 'scandalo'
  | 'fuga'
  | 'autorita'
  | 'solida'
  | 'zombie';

/** I numeri che il giocatore vede: servono per confronti prima/dopo. */
export interface Metrics {
  cash: number;
  users: number;
  mrr: number;
  valuation: number;
  equity: number;
  quality: number;
  safety: number;
  reputation: number;
  morale: number;
  hype: number;
  green: number;
  team: number;
}

export interface Offer {
  round: number;
  preMoney: number;
  amount: number;
  investor: string;
}

export interface ChoiceResult {
  eventId: string;
  title: string;
  choice: string;
  text: string;
  before: Metrics;
  after: Metrics;
}

export interface MonthReport {
  month: number;
  revenue: number;
  costs: number;
  newUsers: number;
  lostUsers: number;
  before: Metrics;
  after: Metrics;
  news: string[];
  notes: string[];
}

export interface HistoryPoint {
  month: number;
  cash: number;
  users: number;
  mrr: number;
  valuation: number;
}

export interface GameState {
  v: 1;
  rng: number;
  name: string;
  sector: SectorId;
  founder: FounderId;
  month: number;
  stage: Stage;

  cash: number;
  users: number;
  quality: number;
  safety: number;
  reputation: number;
  morale: number;
  hype: number;
  green: number;
  team: Record<Role, number>;
  hiredThisMonth: number;

  /** Quota del fondatore, 0–1. */
  equity: number;
  round: number;
  lastRoundMonth: number;
  /** Ultima valutazione post-money di un round: fa da "ancora" e cala col tempo. */
  anchor: number;
  totalRaised: number;
  /** Moltiplicatore del prezzo (sconti, aumenti). */
  priceMod: number;

  plan: ActionId[];
  pending: string[];
  current: string | null;
  offer: Offer | null;
  economicsDone: boolean;
  monthStart: Metrics;
  result: ChoiceResult | null;
  report: MonthReport | null;
  notes: string[];

  flags: Record<string, number>;
  seen: string[];
  queue: { id: string; month: number }[];
  history: HistoryPoint[];
  ending: EndingId | null;
}
