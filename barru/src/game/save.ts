// Profilo del giocatore, salvato in localStorage.
import { CAL_V, dateFerme } from './diario';
import { cleanSotto, type SottoRec } from './sotterranei';
import { MAP_VERSION } from './overworld';
import { cleanTowerRecord, type TowerRecord } from './tower';
import type { PackId } from './packs';
import { COPIES_FOR_LEVEL, MAX_LEVEL } from './heroes';
import type { QuestState } from './quests';
import { ARMA_BY_ID } from './weapons';
import { addItem, cleanInv, cleanStash, countItem, removeItem, stashPut, type Stack } from './items';
import { GEAR_BY_ID, SLOTS, type GearSlot } from './gear';
import type { DailyState } from './daily';
import { cleanMarket, type MarketState } from './market';
// --- talenti e compagni ---
import { cleanTalents } from './talents';
import { cleanPets, type OwnedPet } from './pets';
import { cleanBossRanks, type BossRec } from './rematch';
import { ENEMY_BY_ID } from './enemies';
import { cleanStory, type StoryState } from './story';
import { cleanHunt } from './treasure';
import { cleanMats } from './materials';
import { cleanEsche } from './esche';
import { cleanForge, type Forged } from './forge';
import { cleanMare, type MareStato } from './isole';
import { cleanScambi, type ScambiState } from './scambi';
import { cleanOrto, type OrtoState } from './orto';
import { cleanBacheca, type BachecaState } from './bacheca';
import { cleanDiario, primaPagina, type Diario } from './diario';
import { cleanStalla, type Stalla } from './cavalcature';

export interface OwnedHero {
  level: number;
  /** carte doppie raccolte verso il livello successivo */
  copies: number;
  skins: string[];
  skin: string;
  /** abilità del primo tasto (quella di base o una tecnica sbloccata) */
  skill?: string;
  /** abilità del secondo tasto */
  skill2?: string;
  /** arma trovata nel mondo che l'eroe impugna */
  arma?: string;
  /** armature e accessori indossati */
  elmo?: string;
  armatura?: string;
  guanti?: string;
  stivali?: string;
  anello?: string;
  // --- talenti e compagni ---
  /** talenti imparati (id dei nodi dell'albero, vedi talents.ts) */
  talents?: string[];
}

export interface Profile {
  /** scene già viste (prima/scena.ts): non ripartono da sole */
  scene?: string[];
  /** abitanti con cui si è parlato (schede del Taccuino) */
  conosciuti?: string[];
  /** stranezze trovate, panchine provate, armi segrete raccolte */
  sorprese?: string[];
  belvedere?: string[];
  /** quanto ti vuole bene ogni borgo, -100..100 (prima/fama.ts) */
  fama?: Record<string, number>;
  /** combinazioni di segni già scoperte */
  combo?: string[];
  /** le cinque case di Tollo dopo il disastro (prima/tollo.ts) */
  tollo?: { l: number; p: number; ok?: boolean }[];
  /** il Gigante: quanta nebbia ha richiamato, 0..100 */
  gigante?: { nebbia: number };
  scelta?: 'tieni' | 'libera';
  /** l'ultimo giorno di veglia ai fuochi */
  veglia?: number;
  /** luoghi già raggiunti: compaiono sulla carta */
  posti?: string[];
  /** Ares cammina con Barrù */
  ares?: boolean;
  v: 1;
  coins: number;
  heroes: Record<string, OwnedHero>;
  team: string[];
  pity: number;
  packsOpened: number;
  bestFloor: number;
  /** ultimo piano boss sconfitto: si può ripartire dal successivo */
  checkpoint: number;
  freePacks: PackId[];
  lastDaily: string;
  runs: number;
  kills: number;
  sound: boolean;
  /** livello della compagnia (fama), XP verso il successivo e punti abilità da spendere */
  fame: number;
  xp: number;
  points: number;
  /** tecniche imparate dal Grimorio: le può usare ogni eroe */
  grimoire: string[];
  quests: Record<string, QuestState>;
  /** missione seguita nell'HUD */
  track?: string;
  /** boss sconfitti: non tornano più */
  bosses: string[];
  /** commissioni ripetibili di Cecilia: quante fatte e quando arriva la prossima */
  errands?: { n: number; next: number };
  /** dove era la squadra nel mondo aperto, per riprendere da lì */
  pos?: { x: number; z: number };
  /** pozioni nella bisaccia */
  potions: number;
  /** armi trovate nel mondo */
  armi: string[];
  /** forzieri del mondo già saccheggiati (indice nella mappa): l'arma si trova una volta sola */
  chests: number[];
  /** versione della mappa del mondo su cui valgono posizione e forzieri */
  mapV?: number;
  /** acquisti nelle botteghe che cambiano i prezzi */
  shop?: { pergamene: number; dicerie?: number };
  /** la casa del giocatore nel villaggio: per ora si visita e si riposa, poi si arrederà */
  casa?: { visite: number; mobili: string[]; libro?: string; posti?: Record<string, string> };
  /** nome scelto per il gioco in due */
  nome?: string;
  /** armature e accessori trovati (per la collezione: dove stanno lo dicono bisaccia, forziere ed eroi) */
  gear: string[];
  /** i pezzi sono già passati nella bisaccia come oggetti */
  gearInv?: boolean;
  /** bestiario: uccisioni per tipo di mostro */
  bestiario: Record<string, number>;
  /** pesci pescati per tipo */
  pesca: Record<string, number>;
  /** i pesci nella bisaccia col loro peso (per il pescivendolo) */
  cesta?: { id: string; kg: number }[];
  /** il pesce più pesante preso per ogni specie (kg) */
  recordPesci?: Record<string, number>;
  /** false: mentre giochi l'eroe mostra solo la skin, senza i pezzi d'armatura (gli effetti restano) */
  mostraArmatura?: boolean;
  /** skin trovate e non ancora guardate, come "eroe:skin" */
  skinNuove?: string[];
  /** imprese già riscosse */
  trofei: string[];
  /** pietre del viaggio attivate */
  pietre: string[];
  /** incarichi della bacheca di oggi */
  daily?: DailyState;
  /** contatori per le imprese e gli incarichi */
  stat: Record<string, number>;
  /** la bisaccia: pozioni speciali, cibi e bevande (la pozione rossa resta in `potions`) */
  inv: Stack[];
  /** il forziere di casa: tutto quello che si deposita, senza limiti */
  stash: Stack[];
  /** fame della squadra (0-100) */
  hunger: number;
  thirst: number;
  /** secondi giocati nel mondo: misura il tempo per bauli e nemici che tornano */
  tempo: number;
  /** bauli svuotati: chiave → momento (in `tempo`) in cui sono stati aperti */
  bauli: Record<string, number>;
  /** edifici ripuliti dai mostri: id → momento in cui è caduto l'ultimo */
  edifici: Record<string, number>;
  // --- torre dell'infinito ---
  /** record, ripartenza e classifica della Torre dell'Infinito */
  torre?: TowerRecord;
  // --- locanda e mercatino ---
  /** il banco del mercatino in piazza: cosa c'è in vendita e quanto si è incassato */
  mercato?: MarketState;
  /** record ai giochi della locanda (freccette: meno freccette per chiudere; bevute: più boccali) */
  locanda?: { record: Record<string, number> };
  // --- calendario e feste ---
  /**
   * feste del villaggio: "festa:anno" → 1 sfida vinta (0 o assente = da fare);
   * "festa:anno:zucche" → zucche trovate nella caccia (una per bit)
   */
  feste?: Record<string, number>;
  // --- talenti e compagni ---
  /** compagni animali comprati da Ottavia */
  pets?: OwnedPet[];
  /** indice in `pets` del compagno che segue la squadra (assente: nessuno) */
  activePet?: number;
  /** bocconcini per i compagni */
  petFood?: number;
  /** sacchetto delle esche da pesca (vedi esche.ts) */
  esche?: Record<string, number>;
  /** lenza di seta di mare comprata al porto */
  lenza?: boolean;
  /** collari e bandane comprati */
  petAccs?: string[];
  /** vecchio segno del cucciolo di Ares: al caricamento diventa `cubs` */
  aresCub?: boolean;
  /** boss che hanno già lasciato il loro cucciolo (ognuno una volta sola) */
  cubs?: string[];
  // --- storia, legami e scelte ---
  /** il mistero di Pietranera: indizi, bivi morali, amicizie, visioni e finale (src/game/story.ts) */
  storia?: StoryState;
  // --- mondo: segreti, panorami, tesori ---
  /** posti segreti scoperti (id) */
  segreti?: string[];
  /** punti panoramici scoperti (id) */
  panorami?: string[];
  /** caccia al tesoro: mappe in mano e posti già scavati (indici in `treasureSpots`), mappe comprate */
  tesori?: { mappe: number[]; scavati: number[]; comprate: number };
  // --- forgia e materiali ---
  /** sacca dei materiali della forgia: id → quanti (vedi materials.ts) */
  mat?: Record<string, number>;
  /** armi forgiate: id dell'arma → grado, elemento e gemme (vedi forge.ts) */
  forgia?: Record<string, Forged>;
  /** vene di minerale picconate: indice della vena → momento (in `tempo`) */
  vene?: Record<string, number>;
  // --- mare e isole ---
  /** la barca, le isole viste e il mistero del faro (vedi isole.ts) */
  mare?: MareStato;
  // --- rivincite ---
  /** boss che tornano più forti: vittorie, tempo migliore, ultima vittoria (vedi rematch.ts) */
  bossRanks?: Record<string, BossRec>;
  // --- gioco in due: scambi ---
  /** identità per gli scambi, pacchi in sospeso e scambi chiusi (vedi scambi.ts) */
  scambi?: ScambiState;
  /** calendario con cui sono scritte le date (vedi CAL_V in diario.ts) */
  calV?: number;
  // --- diario del viaggio ---
  /** le pagine che si scrivono da sole (vedi diario.ts) */
  diario?: Diario;
  // --- cavalcature ---
  /** bestie da sella possedute e quella che arriva al fischio (vedi cavalcature.ts) */
  stalla?: Stalla;
  /** sotterranei: sigilli presi e piano più basso raggiunto */
  sotto?: SottoRec;
  // --- orto condiviso e bacheca ---
  /** letti, sacchetto dei semi e richieste in sospeso dell'orto del villaggio (vedi orto.ts) */
  orto?: OrtoState;
  /** commissioni e taglie di oggi (vedi bacheca.ts) */
  bacheca?: BachecaState;
}

const KEY = 'cripta-prima-profilo-v2';

export function newProfile(): Profile {
  return {
    v: 1,
    coins: 150,
    heroes: {},
    team: [],
    pity: 0,
    packsOpened: 0,
    bestFloor: 0,
    checkpoint: 0,
    freePacks: ['benvenuto'],
    lastDaily: '',
    runs: 0,
    kills: 0,
    sound: true,
    fame: 1,
    xp: 0,
    points: 0,
    grimoire: [],
    quests: {},
    bosses: [],
    potions: 3,
    armi: [],
    chests: [],
    mapV: MAP_VERSION,
    inv: [
      { id: 'pane', n: 3 },
      { id: 'mela', n: 3 },
      { id: 'acqua', n: 3 },
    ],
    stash: [],
    hunger: 100,
    thirst: 100,
    tempo: 0,
    bauli: {},
    edifici: {},
    gear: [],
    gearInv: true,
    bestiario: {},
    pesca: {},
    trofei: [],
    pietre: [],
    stat: {},
    diario: { voci: [] },
    calV: CAL_V,
  };
}

export function loadProfile(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Profile {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return newProfile();
    const data = JSON.parse(raw) as Partial<Profile>;
    const base = newProfile();
    const p: Profile = { ...base, ...data, v: 1 };
    if (typeof p.coins !== 'number' || !isFinite(p.coins)) p.coins = base.coins;
    p.heroes = p.heroes && typeof p.heroes === 'object' ? p.heroes : {};
    p.team = Array.isArray(p.team) ? p.team.filter((id) => p.heroes[id]) : [];
    p.freePacks = Array.isArray(p.freePacks) ? p.freePacks : [];
    p.grimoire = Array.isArray(p.grimoire) ? p.grimoire.filter((x) => typeof x === 'string') : [];
    p.quests = p.quests && typeof p.quests === 'object' ? p.quests : {};
    p.errands = p.errands && typeof p.errands.n === 'number' && typeof p.errands.next === 'number' && isFinite(p.errands.next) ? { n: Math.max(0, Math.floor(p.errands.n)), next: p.errands.next } : undefined;
    p.bosses = Array.isArray(p.bosses) ? p.bosses.filter((x) => typeof x === 'string') : [];
    p.armi = Array.isArray(p.armi) ? [...new Set(p.armi.filter((x) => typeof x === 'string' && ARMA_BY_ID[x]))] : [];
    p.chests = Array.isArray(p.chests) ? p.chests.filter((x) => typeof x === 'number' && isFinite(x)) : [];
    p.inv = data.inv === undefined ? base.inv : cleanInv(p.inv);
    p.stash = cleanStash(p.stash);
    p.hunger = typeof p.hunger === 'number' && isFinite(p.hunger) ? Math.max(0, Math.min(100, p.hunger)) : 100;
    p.thirst = typeof p.thirst === 'number' && isFinite(p.thirst) ? Math.max(0, Math.min(100, p.thirst)) : 100;
    p.tempo = typeof p.tempo === 'number' && isFinite(p.tempo) && p.tempo >= 0 ? p.tempo : 0;
    const numMap = (o: unknown) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? (o as Record<string, unknown>) : {}).filter(([, v]) => typeof v === 'number' && isFinite(v))) as Record<string, number>;
    p.bauli = numMap(p.bauli);
    p.edifici = numMap(p.edifici);
    if (p.torre !== undefined) p.torre = cleanTowerRecord(p.torre);
    // --- calendario e feste ---
    p.feste = numMap(p.feste);
    p.bestiario = numMap(p.bestiario);
    p.pesca = numMap(p.pesca);
    p.recordPesci = numMap(p.recordPesci);
    if (typeof p.mostraArmatura !== 'boolean') delete p.mostraArmatura;
    p.skinNuove = Array.isArray(p.skinNuove) ? p.skinNuove.filter((k: unknown) => typeof k === 'string').slice(0, 200) : [];
    p.cesta = Array.isArray(p.cesta) ? p.cesta.filter((c) => c && typeof c.id === 'string' && typeof c.kg === 'number' && isFinite(c.kg) && c.kg > 0).slice(0, 400) : [];
    p.stat = numMap(p.stat);
    // --- locanda e mercatino ---
    const mercato = cleanMarket(p.mercato);
    if (mercato) p.mercato = mercato;
    else delete p.mercato;
    if (p.locanda && typeof p.locanda === 'object') p.locanda = { record: numMap(p.locanda.record) };
    else delete p.locanda;
    p.gear = Array.isArray(p.gear) ? [...new Set(p.gear.filter((x) => typeof x === 'string' && GEAR_BY_ID[x]))] : [];
    if (typeof p.nome !== 'string') delete p.nome;
    else p.nome = p.nome.replace(/[<>]/g, '').trim().slice(0, 12) || undefined;
    p.trofei = Array.isArray(p.trofei) ? p.trofei.filter((x) => typeof x === 'string') : [];
    p.pietre = Array.isArray(p.pietre) ? p.pietre.filter((x) => typeof x === 'string') : [];
    if (p.daily && (typeof p.daily !== 'object' || !Array.isArray(p.daily.tasks))) delete p.daily;
    // --- storia, legami e scelte ---
    p.storia = cleanStory(p.storia);
    if (!p.storia) delete p.storia;
    if (p.casa) {
      p.casa.mobili = Array.isArray(p.casa.mobili) ? p.casa.mobili.filter((x) => typeof x === 'string') : [];
      const posti = p.casa.posti && typeof p.casa.posti === 'object' ? p.casa.posti : {};
      p.casa.posti = Object.fromEntries(Object.entries(posti).filter(([, v]) => typeof v === 'string' && p.casa!.mobili.includes(v)));
    }
    // --- mondo: segreti, panorami, tesori ---
    const ids = (a: unknown) => (Array.isArray(a) ? [...new Set(a.filter((x): x is string => typeof x === 'string'))].slice(0, 100) : undefined);
    p.segreti = ids(p.segreti);
    p.panorami = ids(p.panorami);
    p.conosciuti = ids(p.conosciuti);
    p.sorprese = ids(p.sorprese);
    p.belvedere = ids(p.belvedere);
    // --- secondo atto ---
    p.fama = Object.fromEntries(Object.entries(numMap(p.fama)).map(([k, v]) => [k, Math.max(-100, Math.min(100, v))]));
    p.combo = ids(p.combo);
    if (Array.isArray(p.tollo) && p.tollo.length === 5) {
      const q = (v: unknown) => (typeof v === 'number' && v > 0 ? Math.min(2, Math.floor(v)) : 0);
      p.tollo = p.tollo.map((c) => ({ l: q(c?.l), p: q(c?.p), ...(c?.ok === true ? { ok: true } : {}) }));
    } else delete p.tollo;
    if (p.gigante && isFinite(p.gigante.nebbia)) p.gigante = { nebbia: Math.max(0, Math.min(100, p.gigante.nebbia)) };
    else delete p.gigante;
    if (p.scelta !== 'tieni' && p.scelta !== 'libera') delete p.scelta;
    if (typeof p.veglia !== 'number') delete p.veglia;
    p.tesori = cleanHunt(p.tesori);
    if (!p.segreti) delete p.segreti;
    if (!p.panorami) delete p.panorami;
    if (!p.tesori) delete p.tesori;
    // --- forgia e materiali ---
    p.mat = cleanMats(p.mat);
    if (!p.mat) delete p.mat;
    p.forgia = cleanForge(p.forgia, p.armi);
    if (!p.forgia) delete p.forgia;
    p.vene = numMap(p.vene);
    if (!Object.keys(p.vene).length) delete p.vene;
    // --- cavalcature ---
    p.stalla = cleanStalla(p.stalla);
    if (!p.stalla) delete p.stalla;
    // --- sotterranei ---
    p.sotto = cleanSotto(p.sotto);
    if (!p.sotto) delete p.sotto;
    // mappa nuova: la vecchia posizione e gli indici dei forzieri non valgono più
    if (p.mapV !== MAP_VERSION) {
      delete p.pos;
      p.chests = [];
      p.bauli = {};
      p.edifici = {};
      delete p.vene;
      p.mapV = MAP_VERSION;
    }
    if (!p.pos || typeof p.pos.x !== 'number' || typeof p.pos.z !== 'number' || !isFinite(p.pos.x) || !isFinite(p.pos.z)) delete p.pos;
    for (const k of ['fame', 'xp', 'points', 'potions'] as const) if (typeof p[k] !== 'number' || !isFinite(p[k])) p[k] = base[k];
    p.fame = Math.max(1, Math.floor(p.fame));
    for (const h of Object.values(p.heroes)) {
      migrateHero(h as OwnedHero & { stars?: number });
      if (h.arma !== undefined && !p.armi.includes(h.arma)) delete h.arma;
      for (const k of SLOTS) if (h[k] !== undefined && (!p.gear.includes(h[k]!) || GEAR_BY_ID[h[k]!]?.slot !== k)) delete h[k];
    }
    // --- talenti e compagni ---
    for (const [id, h] of Object.entries(p.heroes)) {
      if (h.talents === undefined) continue;
      h.talents = cleanTalents(id, h.talents, h.level, p.fame);
      if (!h.talents.length) delete h.talents;
    }
    cleanPets(p);
    p.esche = cleanEsche(p.esche);
    if (!p.esche) delete p.esche;
    if (p.lenza !== true) delete p.lenza;
    cleanBossRanks(p, (id) => !!ENEMY_BY_ID[id]?.boss);
    // i salvataggi di prima non hanno il segno: i loro pezzi passano nella bisaccia una volta
    p.gearInv = data.gearInv === true;
    fixGearPlaces(p);
    // --- mare e isole ---
    p.mare = cleanMare(p.mare);
    if (!p.mare) delete p.mare;
    // --- orto e bacheca ---
    p.orto = cleanOrto(p.orto, p.tempo);
    if (!p.orto) delete p.orto;
    p.bacheca = cleanBacheca(p.bacheca);
    if (!p.bacheca) delete p.bacheca;
    // --- scambi e diario (per ultimi: il diario legge il profilo già pulito) ---
    p.scambi = cleanScambi(p.scambi);
    if (!p.scambi) delete p.scambi;
    p.diario = cleanDiario(data.diario) ?? primaPagina(p);
    // le pagine scritte con le stagioni lunghe tengono la data che avevano
    if (data.calV !== CAL_V) dateFerme(p.diario, data.calV);
    p.calV = CAL_V;
    return p;
  } catch {
    return newProfile();
  }
}

/**
 * Ogni pezzo d'equipaggiamento sta in un posto solo: addosso a un eroe, nella bisaccia o nel
 * forziere. Qui si tolgono i doppioni e, la prima volta, i pezzi trovati e non indossati
 * passano nella bisaccia (o nel forziere, se è piena).
 */
export function fixGearPlaces(p: Profile): void {
  const seen = new Set<string>();
  for (const h of Object.values(p.heroes))
    for (const k of SLOTS) {
      const id = h[k];
      if (id === undefined) continue;
      if (seen.has(id)) delete h[k];
      else seen.add(id);
    }
  const keepOnce = (list: Stack[]) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      if (!GEAR_BY_ID[s.id]) continue;
      if (seen.has(s.id)) list.splice(i, 1);
      else {
        seen.add(s.id);
        s.n = 1;
        if (!p.gear.includes(s.id)) p.gear.push(s.id);
      }
    }
  };
  keepOnce(p.inv);
  keepOnce(p.stash);
  if (!p.gearInv) {
    for (const id of p.gear) {
      if (seen.has(id)) continue;
      if (!addItem(p.inv, id, 1)) stashPut(p.stash, id, 1);
      seen.add(id);
    }
    p.gearInv = true;
  }
}

/**
 * Indossa (id) o toglie (null) un pezzo. Indossarlo lo prende dalla bisaccia, dal forziere o da un
 * altro eroe e rimette nella bisaccia quello di prima (la casella che si libera basta sempre);
 * toglierlo vuole una casella libera. Restituisce il motivo se non si può, e allora non cambia nulla.
 */
export function equipPiece(p: Profile, heroId: string, slot: GearSlot, id: string | null): string | null {
  const o = p.heroes[heroId];
  if (!o) return 'Eroe sconosciuto';
  const prev = o[slot];
  if (id === prev) return null;
  if (id) {
    if (GEAR_BY_ID[id]?.slot !== slot) return 'Non va in questo posto';
    const fromInv = countItem(p.inv, id) > 0;
    const st = fromInv ? undefined : p.stash.find((s) => s.id === id);
    const wornBy = fromInv || st ? undefined : Object.values(p.heroes).find((x) => x !== o && x[slot] === id);
    if (!fromInv && !st && !wornBy) return 'Non hai questo pezzo';
    if (fromInv) removeItem(p.inv, id, 1);
    else if (st) p.stash.splice(p.stash.indexOf(st), 1);
    else delete wornBy![slot];
    if (prev && !addItem(p.inv, prev, 1)) stashPut(p.stash, prev, 1);
    o[slot] = id;
    return null;
  }
  if (!prev) return null;
  if (!addItem(p.inv, prev, 1)) return 'La bisaccia è piena: libera una casella';
  delete o[slot];
  return null;
}

/** Copie già spese per arrivare a n stelle nel vecchio sistema (1★…5★). */
const OLD_STAR_COPIES = [0, 0, 1, 3, 6, 11];

/** I salvataggi con le stelle passano ai livelli: tutte le carte doppie raccolte restano valide. */
export function migrateHero(h: OwnedHero & { stars?: number }): void {
  if (typeof h.level === 'number') return;
  const stars = Math.max(1, Math.min(5, h.stars ?? 1));
  let pool = OLD_STAR_COPIES[stars] + (h.copies ?? 0);
  let level = 1;
  while (level < MAX_LEVEL && pool >= COPIES_FOR_LEVEL[level]) {
    pool -= COPIES_FOR_LEVEL[level];
    level++;
  }
  h.level = level;
  h.copies = level >= MAX_LEVEL ? 0 : pool;
  delete h.stars;
}

export function saveProfile(p: Profile, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): boolean {
  try {
    if (!storage) return false;
    storage.setItem(KEY, JSON.stringify(p));
    return true;
  } catch {
    /* spazio pieno o modalità privata: si continua senza salvare (gli scambi in due invece si fermano) */
    return false;
  }
}

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dà la busta di bronzo gratuita del giorno, se non è già stata data. */
export function claimDaily(p: Profile, now = new Date()): boolean {
  const t = today(now);
  if (p.lastDaily === t) return false;
  if (Object.keys(p.heroes).length === 0) return false; // prima la busta di benvenuto
  p.lastDaily = t;
  p.freePacks.push('bronzo');
  return true;
}

/** Riempie la squadra con gli eroi posseduti se ha meno di 3 membri. */
export function fixTeam(p: Profile): void {
  p.team = p.team.filter((id, i) => p.heroes[id] && p.team.indexOf(id) === i).slice(0, 3);
  for (const id of Object.keys(p.heroes)) {
    if (p.team.length >= 3) break;
    if (!p.team.includes(id)) p.team.push(id);
  }
}
