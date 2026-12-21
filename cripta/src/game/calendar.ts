// Calendario delle Terre di Pietranera: giorni, stagioni, feste del villaggio e piccole regole
// che cambiano con la stagione (meteo, pesci, cibi, notti più lunghe d'inverno).
// Solo numeri e regole, niente grafica: tutto si ricava da `tempo` (secondi giocati nel mondo),
// così chi ospita e chi si unisce in due vedono la stessa stagione e la stessa festa.
import type { RegionId } from './overworld';

/** Un giorno di gioco dura 20 minuti. */
export const DAY_SECS = 1200;
/** Ogni stagione dura una settimana di gioco. */
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * 4;

export type SeasonId = 'primavera' | 'estate' | 'autunno' | 'inverno';
export const SEASON_IDS: SeasonId[] = ['primavera', 'estate', 'autunno', 'inverno'];

export interface SeasonDef {
  id: SeasonId;
  name: string;
  /** nome corto per l'HUD */
  short: string;
  icon: string;
  color: string;
  /** frazione del giorno (in secondi veri) che passa di notte */
  night: number;
}

export const SEASONS: Record<SeasonId, SeasonDef> = {
  primavera: { id: 'primavera', name: 'Primavera', short: 'Prim', icon: '❀', color: '#ffb8d8', night: 0.46 },
  estate: { id: 'estate', name: 'Estate', short: 'Est', icon: '☼', color: '#ffd76a', night: 0.38 },
  autunno: { id: 'autunno', name: 'Autunno', short: 'Aut', icon: '❦', color: '#ff9a4a', night: 0.52 },
  inverno: { id: 'inverno', name: 'Inverno', short: 'Inv', icon: '❄', color: '#bfe4ff', night: 0.6 },
};

export interface CalendarDay {
  /** giorni passati dall'inizio (0 = il primo) */
  day: number;
  season: SeasonId;
  /** giorno della stagione, da 1 a 7 */
  dayInSeason: number;
  /** anno, da 1 */
  year: number;
}

/** Il primo giorno comincia alle 7 di mattina: `tempo` 0 è già il 30% del giorno. */
export function dayIndex(tempo: number): number {
  return Math.floor(Math.max(0, tempo) / DAY_SECS + 0.3);
}

export function calendarAt(tempo: number): CalendarDay {
  const day = dayIndex(tempo);
  const inYear = day % DAYS_PER_YEAR;
  return {
    day,
    season: SEASON_IDS[Math.floor(inYear / DAYS_PER_SEASON)],
    dayInSeason: (inYear % DAYS_PER_SEASON) + 1,
    year: Math.floor(day / DAYS_PER_YEAR) + 1,
  };
}

export const seasonAt = (tempo: number): SeasonId => calendarAt(tempo).season;

/** Momento del giorno "vero" (0 = mezzanotte), senza la stagione: scorre sempre alla stessa velocità. */
export function rawPhase(tempo: number): number {
  return (((Math.max(0, tempo) / DAY_SECS + 0.3) % 1) + 1) % 1;
}

/**
 * Ora dell'orologio nella stagione: la notte (dalle 18:15 alle 5:45 circa) occupa una parte
 * diversa del giorno vero, più lunga d'inverno e più corta d'estate. A mezzanotte l'orologio
 * segna sempre 00:00, così cambiando stagione non salta.
 */
export function seasonalPhase(raw: number, season: SeasonId): number {
  const u = ((raw % 1) + 1) % 1;
  const half = SEASONS[season].night / 2;
  // ore di notte sull'orologio: 0,24 prima e dopo mezzanotte
  const NH = 0.24;
  if (u < half) return (u / half) * NH;
  if (u > 1 - half) return 1 - ((1 - u) / half) * NH;
  return NH + ((u - half) / (1 - 2 * half)) * (1 - 2 * NH);
}

/** Ora dell'orologio (0-1, 0 = mezzanotte) dato il tempo di gioco. */
export function clockPhase(tempo: number): number {
  return seasonalPhase(rawPhase(tempo), seasonAt(tempo));
}

/** Secondi veri che mancano a domani (per sapere quando annunciare). */
export function secsToMidnight(tempo: number): number {
  return (1 - rawPhase(tempo)) * DAY_SECS;
}

// ───────────────────────── feste ─────────────────────────

export type FestaId = 'disgelo' | 'lanterne' | 'raccolto' | 'zucche';
export type FestaActivity = 'danza' | 'lanterne' | 'zucca-gigante' | 'caccia-zucche';

export interface FestaDef {
  id: FestaId;
  name: string;
  season: SeasonId;
  /** giorno della stagione (1-7) */
  day: number;
  /** cosa si fa: una riga per l'annuncio e il diario */
  desc: string;
  activity: FestaActivity;
  /** nome della sfida */
  challenge: string;
  /** come si vince, detto dalla festaiola */
  rules: string;
  color: string;
  /** cose in vendita al banco della festa (id degli oggetti) */
  goods: string[];
  /** ricompensa della sfida */
  reward: { coins: number; item: string; n: number };
}

export const FESTE: FestaDef[] = [
  {
    id: 'disgelo',
    name: 'Festa del Disgelo',
    season: 'primavera',
    day: 4,
    desc: 'ghirlande di fiori, il palo di maggio e la danza in piazza',
    activity: 'danza',
    challenge: 'La danza del Disgelo',
    rules: 'Tocca (o premi Spazio) quando il fiore arriva nel cerchio. Fai almeno 12 passi giusti su 20!',
    color: '#ff9ad0',
    goods: ['frittelle-fiori', 'sciroppo-sambuco', 'ghirlanda-fiori'],
    reward: { coins: 120, item: 'ghirlanda-fiori', n: 2 },
  },
  {
    id: 'lanterne',
    name: 'Notte delle Lanterne',
    season: 'estate',
    day: 5,
    desc: 'lanterne di carta sul lago e fuochi d’artificio a mezzanotte',
    activity: 'lanterne',
    challenge: 'Acchiappa le lanterne',
    rules: 'Lanterne volanti sono scappate per il villaggio: prendine 10 prima che volino via (hai 2 minuti).',
    color: '#ffb84a',
    goods: ['lanterna-carta', 'gelato-more', 'limonata'],
    reward: { coins: 150, item: 'lanterna-carta', n: 3 },
  },
  {
    id: 'raccolto',
    name: 'Festa del Raccolto',
    season: 'autunno',
    day: 3,
    desc: 'bancarelle, sidro nuovo e la gara della zucca gigante',
    activity: 'zucca-gigante',
    challenge: 'La gara della zucca gigante',
    rules: 'Tre contadini hanno portato la loro zucca: indovina quale pesa di più!',
    color: '#ffa040',
    goods: ['caldarroste', 'torta-zucca', 'sidro-nuovo'],
    reward: { coins: 130, item: 'torta-zucca', n: 2 },
  },
  {
    id: 'zucche',
    name: 'Notte delle Zucche',
    season: 'autunno',
    day: 7,
    desc: 'zucche intagliate, fantasmi buoni e dolcetti per tutti',
    activity: 'caccia-zucche',
    challenge: 'Caccia alle zucche',
    rules: 'Ho nascosto 8 zucche intagliate per il villaggio: trovale tutte prima dell’alba!',
    color: '#ff7a1a',
    goods: ['dolcetti-ossa', 'zucca-intagliata', 'cioccolata-calda'],
    reward: { coins: 180, item: 'dolcetti-ossa', n: 4 },
  },
];
export const FESTA_BY_ID: Record<FestaId, FestaDef> = Object.fromEntries(FESTE.map((f) => [f.id, f])) as Record<FestaId, FestaDef>;

/** La festa di un giorno (dal numero del giorno), se c'è. */
export function festaOfDay(day: number): FestaDef | null {
  const inYear = ((day % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  const season = SEASON_IDS[Math.floor(inYear / DAYS_PER_SEASON)];
  const d = (inYear % DAYS_PER_SEASON) + 1;
  return FESTE.find((f) => f.season === season && f.day === d) ?? null;
}

/** La festa di oggi. */
export const festaAt = (tempo: number): FestaDef | null => festaOfDay(dayIndex(tempo));
/** La festa di domani (per l'annuncio del giorno prima). */
export const festaTomorrow = (tempo: number): FestaDef | null => festaOfDay(dayIndex(tempo) + 1);

/** La prossima festa da oggi (compreso) e fra quanti giorni. */
export function nextFesta(tempo: number): { festa: FestaDef; days: number } {
  const d0 = dayIndex(tempo);
  for (let k = 0; k <= DAYS_PER_YEAR; k++) {
    const f = festaOfDay(d0 + k);
    if (f) return { festa: f, days: k };
  }
  return { festa: FESTE[0], days: 0 };
}

/** Chiave della festa di un certo anno: la sfida si vince una volta per festa. */
export function festaKey(f: FestaDef, tempo: number): string {
  return `${f.id}:${calendarAt(tempo).year}`;
}

/** Una riga sul calendario per diario e pausa. */
export function calendarLine(tempo: number): string {
  const c = calendarAt(tempo);
  const s = SEASONS[c.season];
  const today = festaAt(tempo);
  const nx = nextFesta(tempo + DAY_SECS * (today ? 1 : 0));
  const days = nx.days + (today ? 1 : 0);
  const fest = today ? `Oggi: ${today.name}!` : `${nx.festa.name} ${days === 1 ? 'domani' : `fra ${days} giorni`}`;
  return `${s.icon} ${s.name}, giorno ${c.dayInSeason} di ${DAYS_PER_SEASON} · anno ${c.year} · ${fest}`;
}

/** Testo breve per l'HUD, accanto all'orologio. */
export function seasonBadge(tempo: number): string {
  const c = calendarAt(tempo);
  const s = SEASONS[c.season];
  return `${s.icon}${s.short} ${c.dayInSeason}`;
}

// ───────────────────────── regole di stagione ─────────────────────────

/** Regioni col clima "normale": d'inverno ci nevica, d'estate è secco. */
const TEMPERATE = new Set<RegionId>(['villaggio', 'prati', 'bosco', 'palude', 'cimitero']);
export const isTemperate = (r: RegionId) => TEMPERATE.has(r);

/**
 * Il meteo tirato a sorte per la regione, cambiato dalla stagione: d'inverno nelle terre basse
 * la pioggia diventa neve (e il temporale tormenta), d'estate piove di rado, in autunno
 * piove e c'è nebbia più spesso, in primavera qualche acquazzone in più.
 */
export function seasonWeather<W extends string>(season: SeasonId, region: RegionId, kind: W, rnd: () => number): W | 'neve' | 'tormenta' | 'pioggia' | 'nebbia' | 'sereno' {
  const x = rnd();
  if (TEMPERATE.has(region)) {
    switch (season) {
      case 'inverno':
        if (kind === 'pioggia') return 'neve';
        if (kind === 'temporale') return x < 0.5 ? 'tormenta' : 'neve';
        if (kind === 'sereno' && x < 0.35) return 'neve';
        return kind;
      case 'estate':
        if ((kind === 'pioggia' || kind === 'nebbia') && x < 0.55) return 'sereno';
        return kind;
      case 'autunno':
        if (kind === 'sereno') return x < 0.2 ? 'pioggia' : x < 0.35 ? 'nebbia' : kind;
        return kind;
      case 'primavera':
        if (kind === 'sereno' && x < 0.15) return 'pioggia';
        return kind;
    }
  }
  // sui ghiacci d'estate la tormenta si calma
  if (region === 'gelo' && season === 'estate' && kind === 'tormenta') return 'neve';
  return kind;
}

/**
 * Pesci di stagione: in primavera le trote risalgono i fiumi, d'estate i pesci gatto
 * vengono a galla, in autunno le anguille migrano, d'inverno sotto il ghiaccio dei laghi
 * bassi abbocca anche il salmone di brina.
 */
export function seasonFish(season: SeasonId, region: RegionId, id: string, rnd: () => number): string {
  if (id === 'carpa-dorata' || !TEMPERATE.has(region)) return id;
  const x = rnd();
  switch (season) {
    case 'primavera':
      return (id === 'carpa' || id === 'persico') && x < 0.25 ? 'trota' : id;
    case 'estate':
      return id === 'carpa' && x < 0.2 ? 'pesce-gatto' : id;
    case 'autunno':
      return (id === 'carpa' || id === 'persico' || id === 'trota') && x < 0.18 ? 'anguilla' : id;
    case 'inverno':
      if (x < 0.12) return 'salmone-brina';
      return id === 'carpa' && x < 0.4 ? 'trota' : id;
  }
}

/** Frase sul pesce di stagione, per il diario. */
export const SEASON_FISH_NOTE: Record<SeasonId, string> = {
  primavera: 'Le trote risalgono i fiumi.',
  estate: 'I pesci gatto salgono a galla negli stagni.',
  autunno: 'Le anguille migrano: si pescano anche vicino al villaggio.',
  inverno: 'Sotto il ghiaccio dei laghi abbocca il salmone di brina.',
};

/** Piatti di stagione della Locanda del Focolare (id degli oggetti). */
export const SEASON_FOODS: Record<SeasonId, string[]> = {
  primavera: ['frittata-asparagi'],
  estate: ['anguria'],
  autunno: ['zuppa-castagne'],
  inverno: ['vin-brule-festa'],
};

/** Quanta neve c'è per terra (0-1): arriva col primo giorno d'inverno e si scioglie a inizio primavera. */
export function snowCover(tempo: number): number {
  const c = calendarAt(tempo);
  if (c.season === 'inverno') return Math.min(1, 0.55 + (c.dayInSeason - 1) * 0.45);
  // il disgelo: i primi due giorni di primavera resta qualche chiazza
  if (c.season === 'primavera' && c.dayInSeason <= 2 && c.day >= DAYS_PER_YEAR) return c.dayInSeason === 1 ? 0.4 : 0.15;
  return 0;
}
