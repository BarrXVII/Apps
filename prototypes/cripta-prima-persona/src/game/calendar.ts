// Calendario delle Terre di Pietranera: giorni, stagioni, feste del villaggio e piccole regole
// che cambiano con la stagione (meteo, pesci, cibi, notti più lunghe d'inverno).
// Solo numeri e regole, niente grafica: tutto si ricava da `tempo` (secondi giocati nel mondo),
// così chi ospita e chi si unisce in due vedono la stessa stagione e la stessa festa.
import type { RegionId } from './overworld';

/** Un giorno di gioco dura 20 minuti. */
export const DAY_SECS = 1200;
/**
 * Ogni stagione dura cinque giorni di gioco: un'ora e 40 minuti veri. Con due giorni (40 minuti)
 * cambiava di continuo ed era quasi sempre festa; con sette non si vedeva mai cambiare.
 */
export const DAYS_PER_SEASON = 5;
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
  /** giorno della stagione, da 1 */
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

/**
 * La prossima volta che l'orologio segna quest'ora (0-23), in secondi di gioco. Serve al letto.
 * Se è proprio quell'ora si va a domani. La mezzanotte è l'inizio del giorno dopo.
 */
export function tempoAlle(tempo: number, ora: number): number {
  if (ora === 0) {
    const d = secsToMidnight(tempo);
    return tempo + (d < 2 ? d + DAY_SECS : d);
  }
  const p = ora / 24;
  // l'orologio in un giorno va sempre avanti: si cerca dentro al giorno giusto, oggi o domani
  const oggi = tempo + secsToMidnight(tempo) - DAY_SECS;
  for (const inizio of [oggi, oggi + DAY_SECS]) {
    let a = inizio + 0.01;
    let b = inizio + DAY_SECS - 0.01;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (clockPhase(m) < p) a = m;
      else b = m;
    }
    if (b > tempo + 2) return b;
  }
  return tempo + DAY_SECS;
}

/** Secondi veri che mancano a domani (per sapere quando annunciare). */
export function secsToMidnight(tempo: number): number {
  return (1 - rawPhase(tempo)) * DAY_SECS;
}

// ───────────────────────── feste ─────────────────────────

export type FestaId = 'disgelo' | 'lanterne' | 'raccolto' | 'zucche' | 'ceppo';
export type FestaActivity = 'danza' | 'lanterne' | 'zucca-gigante' | 'caccia-zucche' | 'lumini';
/** La festa comincia alle 9 di mattina e finisce a mezzanotte (una decina di minuti veri). */
export const FESTA_ORA = 9;

export interface FestaDef {
  id: FestaId;
  name: string;
  season: SeasonId;
  /** giorno della stagione (da 1) */
  day: number;
  /** solo negli anni pari (0) o dispari (1): due feste della stessa stagione si alternano */
  anni?: 0 | 1;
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
    day: 3,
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
    day: 3,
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
    anni: 1,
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
    day: 3,
    anni: 0,
    desc: 'zucche intagliate, fantasmi buoni e dolcetti per tutti',
    activity: 'caccia-zucche',
    challenge: 'Caccia alle zucche',
    rules: 'Ho nascosto 8 zucche intagliate per il villaggio: trovale tutte prima dell’alba!',
    color: '#ff7a1a',
    goods: ['dolcetti-ossa', 'zucca-intagliata', 'cioccolata-calda'],
    reward: { coins: 180, item: 'dolcetti-ossa', n: 4 },
  },
  {
    id: 'ceppo',
    name: 'Notte del Ceppo',
    season: 'inverno',
    day: 4,
    desc: 'il grande abete acceso, il ceppo che arde e i lumini nella neve',
    activity: 'lumini',
    challenge: 'La corsa dei lumini',
    rules: 'Prendi una torcia dal ceppo e accendi i 9 lumini di neve del villaggio prima che si spenga. Ogni lumino la ravviva!',
    color: '#8fd8ff',
    goods: ['pan-speziato', 'cioccolata-calda', 'vin-brule-festa'],
    reward: { coins: 200, item: 'pan-speziato', n: 3 },
  },
];
export const FESTA_BY_ID: Record<FestaId, FestaDef> = Object.fromEntries(FESTE.map((f) => [f.id, f])) as Record<FestaId, FestaDef>;

/** La festa di un giorno (dal numero del giorno), se c'è. */
export function festaOfDay(day: number): FestaDef | null {
  const inYear = ((day % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  const season = SEASON_IDS[Math.floor(inYear / DAYS_PER_SEASON)];
  const d = (inYear % DAYS_PER_SEASON) + 1;
  const anno = Math.floor(day / DAYS_PER_YEAR) + 1;
  return FESTE.find((f) => f.season === season && f.day === d && (f.anni === undefined || f.anni === anno % 2)) ?? null;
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

/** Con le stagioni allungate gli anni si contano da capo: i premi degli anni vecchi non chiudono le feste nuove. */
const ANNO_0 = 500;
/** Chiave della festa di un certo anno: la sfida si vince una volta per festa. */
export function festaKey(f: FestaDef, tempo: number): string {
  return `${f.id}:${ANNO_0 + calendarAt(tempo).year}`;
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

/** Riga sotto la stagione nell'HUD: la prossima cosa da sapere (corta, sta in una targhetta). */
export function seasonNote(tempo: number): { text: string; festa: FestaDef | null; ora: boolean } {
  const f = festaAt(tempo);
  if (f && festaNow(tempo)) return { text: 'Festa in piazza!', festa: f, ora: true };
  if (f) return { text: 'Festa alle 9!', festa: f, ora: false };
  const t = festaTomorrow(tempo);
  if (t) return { text: 'Domani è festa', festa: t, ora: false };
  const c = calendarAt(tempo);
  return { text: `giorno ${c.dayInSeason} di ${DAYS_PER_SEASON}`, festa: null, ora: false };
}

// ───────────────────────── regole di stagione ─────────────────────────

/** Regioni col clima "normale": d'inverno ci nevica (anche sul mare e sulle isole), d'estate è secco. */
const TEMPERATE = new Set<RegionId>(['villaggio', 'prati', 'bosco', 'palude', 'cimitero', 'mare']);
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
        if ((kind === 'pioggia' || kind === 'nebbia') && x < 0.75) return 'sereno';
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
  // (in mare si pescano i pesci di mare tutto l'anno)
  if (id === 'carpa-dorata' || region === 'mare' || !TEMPERATE.has(region)) return id;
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

// ───────────────────────── il cambio di stagione ─────────────────────────

/** Ore dell'orologio in cui il mondo passa da una stagione all'altra, la prima mattina: circa tre minuti veri. */
export const CAMBIO_DA = 5.6;
export const CAMBIO_A = 9.4;

export interface SeasonView {
  /** la stagione che si vede (cambia all'alba, non a mezzanotte quando è buio e nessuno se ne accorge) */
  season: SeasonId;
  /** da dove si viene, e quanto è avanti il passaggio (1 = finito) */
  from: SeasonId;
  k: number;
  /** quanto manca alla prossima stagione nelle ultime ore dell'ultimo giorno (0 → 1): le prime avvisaglie */
  eve: number;
}

/** La stagione come si vede nel mondo: il passaggio comincia all'alba del primo giorno e dura una mattina. */
export function seasonView(tempo: number): SeasonView {
  const c = calendarAt(tempo);
  const h = clockPhase(tempo) * 24;
  const i = SEASON_IDS.indexOf(c.season);
  const prev = SEASON_IDS[(i + 3) % 4];
  // il primissimo giorno della partita è già primavera piena
  if (c.dayInSeason > 1 || c.day === 0) return { season: c.season, from: c.season, k: 1, eve: c.dayInSeason === DAYS_PER_SEASON ? Math.max(0, Math.min(1, (h - 15) / 9)) : 0 };
  const x = Math.max(0, Math.min(1, (h - CAMBIO_DA) / (CAMBIO_A - CAMBIO_DA)));
  if (x <= 0) return { season: prev, from: prev, k: 1, eve: 1 };
  return { season: c.season, from: prev, k: x * x * (3 - 2 * x), eve: 0 };
}

/** Quanta neve c'è per terra (0-1): si posa la prima mattina d'inverno, si scioglie la prima di primavera. */
export function snowCover(tempo: number): number {
  const v = seasonView(tempo);
  if (v.season === 'inverno') return v.k;
  return v.from === 'inverno' ? 1 - v.k : 0;
}

/** Cosa porta la stagione, in poche parole: per l'annuncio e il calendario. */
export const SEASON_NEWS: Record<SeasonId, { arrivo: string; porta: string }> = {
  primavera: { arrivo: 'È arrivata la primavera', porta: 'La neve si scioglie, i prati fioriscono, risalgono le trote' },
  estate: { arrivo: 'È arrivata l’estate', porta: 'Giornate lunghe, girasoli al villaggio, lucciole di notte' },
  autunno: { arrivo: 'È arrivato l’autunno', porta: 'Le foglie cadono, è tempo di zucche, migrano le anguille' },
  inverno: { arrivo: 'È arrivato l’inverno', porta: 'Nevica: orme nella neve, notti lunghe, piatti caldi in locanda' },
};

/** Il calendario di un anno: i giorni, uno per casella, con la stagione e la festa. */
export function yearDays(tempo: number): { day: number; season: SeasonId; dayInSeason: number; festa: FestaDef | null; oggi: boolean; passato: boolean }[] {
  const oggi = dayIndex(tempo);
  const start = Math.floor(oggi / DAYS_PER_YEAR) * DAYS_PER_YEAR;
  return Array.from({ length: DAYS_PER_YEAR }, (_, i) => ({ day: start + i, season: SEASON_IDS[Math.floor(i / DAYS_PER_SEASON)], dayInSeason: (i % DAYS_PER_SEASON) + 1, festa: festaOfDay(start + i), oggi: start + i === oggi, passato: start + i < oggi }));
}

/** Minuti veri che mancano a un'ora dell'orologio di un certo giorno (0 se è già passata). */
export function minutesTo(tempo: number, day: number, hour: number): number {
  const season = SEASON_IDS[Math.floor((((day % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR) / DAYS_PER_SEASON)];
  // l'orologio della stagione si allunga: si cerca il momento vero con quell'ora
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2;
    if (seasonalPhase(m, season) * 24 < hour) lo = m;
    else hi = m;
  }
  return Math.max(0, ((day - 0.3 + lo) * DAY_SECS - tempo) / 60);
}

/** La festa è in corso adesso (dalle 9 a mezzanotte)? */
export const festaNow = (tempo: number): FestaDef | null => (clockPhase(tempo) * 24 >= FESTA_ORA ? festaAt(tempo) : null);
