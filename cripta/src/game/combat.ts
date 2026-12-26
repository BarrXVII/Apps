// Il motore del combattimento in tempo reale. Stato puro: nessuna grafica, si può testare senza browser.
import { TECH_DEF_BY_ID, type UniqueDef, type UniqueHit, type UniqueShape, type UniqueStyle } from './uniques';
import { castOf, type CastPose } from './castfx';
import { Rng } from './rng';
import { basicProfile, type BasicProfile, type ShotLook, type ShotSpec, type SwingShape } from './basicatk';
import { type AltarKind, type DungeonData, FLOOR, type PropKind, bfs, tileAt } from './dungeon';
import { ENEMY_BY_ID, type EnemyDef, floorScale } from './enemies';
import { type Ability, effectiveStats, equippedPair, heroById, type HeroDef, type Stats } from './heroes';
import { isOverworld, regionOf, REGIONS, TONDI, type Camp, type OverworldData, type RegionId } from './overworld';
import { accantoABordo, carryNave, naveInput, naveStep, type Nave, type Ormeggio } from './barca';
import { carryMount, rideHit, rideInput, rideStep, wakeMul, type MountState, type RideWorld } from './cavalcature';
import { CLIMB_SECS, onTerrace, onTower, watchtowerOf } from './vedetta';
import { enemyXp, ROOM_PRICE } from './quests';
import { ARMA_BY_ID, type ArmaDef, withWeapon } from './weapons';
import { armaFromKey, type Elem } from './forge';
import { DONI, DONO_COLPI, type DonoId } from './armi-avamposti';
import { GEAR_BY_ID, type GearDef, withGear } from './gear';
// --- talenti e compagni ---
import { applyTalentStats, talentFx, type TalentFx } from './talents';
import { petDown, petResting, updatePet, type PetApi, type PetFx, type PetState } from './pets';
import { vigilioSpecial } from './vigilio';
import { custodeSpecial } from './custode';
import { caravanStep, type CarState, type CarView } from './caravan';
import { avampostoAt, distanza, fuoriDa, piuVicino, zonaSicura } from './avamposti';
import { CALL_R, GIVE_UP_R, STEP_HEAR_R, WAKE_R, nearVillage } from './barru';
import { ERRANTE_BY_ID, ERRANTI, type Errante } from './erranti';
import { covo, type Ricercato } from './bacheca';
import { ARMOR_DR, ELITE_ROAM_CHANCE, eliteName, pickTrait, SUMMON_EVERY, SUMMON_MAX, TRAITS, VAMP_LEECH, type EliteTrait } from './elites';
import { rankStats } from './rematch';
import { HUNGER_DRAIN, HUNGER_LOW, HUNGER_MAX, ITEM_BY_ID, type ItemKind, type Needs, newNeeds, SPRINT_MUL, STA_DRAIN, STA_MAX, STA_REGEN, THIRST_DRAIN, THIRST_MAX } from './items';

export type Team = 'eroi' | 'mostri';
export type UnitKind = 'eroe' | 'mostro' | 'evocato' | 'compagno';

export interface Buff {
  id: string;
  t: number;
  atk?: number;
  rate?: number;
  spd?: number;
  def?: number;
  dr?: number;
  lifesteal?: number;
  crit?: number;
  burnOnHit?: boolean;
  explodeOnHit?: boolean;
  giant?: boolean;
  shield?: boolean;
  /** galoppo più veloce (biada): conta solo in sella */
  gal?: number;
}

/** capriola: resistenza che costa e strada che fa */
export const DODGE_STA = 22;
export const DODGE_DIST = 3.1;

export interface Unit {
  id: number;
  team: Team;
  kind: UnitKind;
  defId: string;
  x: number;
  z: number;
  r: number;
  face: number;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  def: number;
  spd: number;
  rate: number;
  range: number;
  crit: number;
  ranged: boolean;
  attackCd: number;
  stun: number;
  freeze: number;
  slow: number;
  slowAmt: number;
  burn: number;
  burnDps: number;
  bleed: number;
  bleedDps: number;
  /** veleno dell'arma forgiata: secondi rimasti e danno al secondo (si accumula colpo dopo colpo) */
  poison?: number;
  poisonDps?: number;
  buffs: Buff[];
  life: number;
  dead: boolean;
  // Intelligenza dei mostri
  awake: boolean;
  aiT: number;
  aiT2: number;
  state: 'idle' | 'carica-mira' | 'carica' | 'attacco' | 'salto' | 'gesto';
  stateT: number;
  dirX: number;
  dirZ: number;
  small: boolean;
  boss: boolean;
  // Animazione
  moving: boolean;
  atkAnim: number;
  castAnim: number;
  hitFlash: number;
  scale: number;
  // Eroe
  slot: number;
  hitCount: number;
  blockT: number;
  /** attesa fra due scritte "Immune" */
  immuneT: number;
  /** parata: da quanto tiene la guardia alzata, finestra della parata perfetta e attesa prima della prossima */
  guard: number;
  parryT: number;
  parryCd: number;
  /** capriola in corso: scivola via e per un attimo nessun colpo lo tocca */
  roll?: { vx: number; vz: number; t: number; max: number } | null;
  /** secondi d'invulnerabilità rimasti (capriola) */
  ifr?: number;
  dodgeCd?: number;
  /** eroe: contrattacco pronto dopo una parata o una schivata perfetta */
  riposte?: number;
  /** equilibrio dei mostri: i colpi lo consumano; a zero il mostro barcolla e prende il doppio dei danni */
  poise?: number;
  poiseMax?: number;
  poiseWait?: number;
  stagger?: number;
  /** seduto su una sedia della locanda (posa da seduto) */
  sit?: boolean;
  /** in barca: al timone, ospite, mentre sale o sbarca (barca.ts) */
  nave?: Nave;
  /** cavalcatura: quale e a che punto si è (cavalcature.ts); assente = a piedi */
  mount?: MountState;
  /** sale o scende la scala della Torre di Guardia: secondi che mancano (intanto non si muove) */
  climb?: number;
  /** avversario di un duello nell'arena del villaggio: combatte anche dentro le mura */
  arena?: boolean;
  /** quando è stato colpito l'ultima volta (tempo del mondo): al riparo la vita torna dopo un attimo */
  colpitoT?: number;
  dash: null | { vx: number; vz: number; t: number; dmg: number; push: number; bleed: boolean; hit: Set<number>; kind?: 'scudo' | 'squarcio' | 'spettro' | 'unico'; color?: string; mods?: UniqueHit };
  /** salto ad arco verso un punto (Balzo devastante): colpisce quando atterra */
  leap: null | { fx: number; fz: number; tx: number; tz: number; t: number; max: number; dmg: number; u?: UniqueDef };
  /** abilità in preparazione: l'eroe si carica e l'effetto parte quando t arriva a max (which 2 = suprema) */
  cast: null | { id: string; which: 0 | 1 | 2; t: number; max: number; pose: CastPose; color: string };
  /** posa dell'ultima abilità scatenata: guida il movimento che segue (castAnim) */
  castPose: CastPose | null;
  channel: null | { kind: 'soffio' | 'lame'; t: number; tick: number };
  /** per le evocazioni: moltiplicatore danni del padrone */
  coins: number;
  /** colpo della combo d'attacco base (1, 2, 3 = colpo finale) */
  combo: number;
  comboT: number;
  /** mostro d'élite (campione): campi d'élite, bare maledette, guardiani, mostri antichi */
  elite: boolean;
  /** campione: tratto speciale e nome proprio (elites.ts) */
  trait?: EliteTrait;
  ename?: string;
  /** è il ricercato di questa taglia (bacheca.ts) */
  wanted?: string;
  /** campione evocatore: tempo al prossimo richiamo */
  eliteT?: number;
  /** boss di una rivincita: grado (rematch.ts) */
  rank?: number;
  /** boss: quando si è svegliato (per il tempo dello scontro) */
  wokeAt?: number;
  /** boss: secondi che mancano alla fine della sua entrata in scena (fermo, non fa e non riceve danni) */
  entra?: number;
  /** boss: l'entrata l'ha già fatta (una volta per vita) */
  entrato?: boolean;
  /** mondo aperto: casa del mostro, campo di provenienza e livello della regione */
  homeX: number;
  homeZ: number;
  camp: number;
  tier: number;
  /** torna al campo dopo aver perso di vista l'eroe */
  returning: number;
  /** eroe: la squadra a cui appartiene (in due giocatori ognuno ha la sua) */
  pteam?: HeroSlot[];
  /** compagno animale: specie, nome, riposo (pets.ts) */
  pet?: PetState;
}

export interface Projectile {
  id: number;
  team: Team;
  kind: 'freccia' | 'dardo' | 'tornado' | 'pugno' | 'gelo' | 'osso' | 'magia' | 'ragnatela' | 'fuoco' | 'stella';
  x: number;
  z: number;
  vx: number;
  vz: number;
  r: number;
  dmg: number;
  life: number;
  pierce: boolean;
  hit: Set<number>;
  push: number;
  stun: number;
  freeze: number;
  slow: number;
  src: number;
  color: string;
  /** esplode all'impatto: raggio e frazione del danno ai nemici vicini */
  splash?: { r: number; mul: number };
  /** attacco base: aspetto, firma dell'impatto e regole del proiettile (vedi basicatk.ts) */
  look?: ShotLook;
  style?: UniqueStyle;
  homing?: number;
  bounce?: number;
  wave?: number;
}

export interface Zone {
  id: number;
  team: Team;
  kind: 'pioggia' | 'giardino' | 'esplosione' | 'onda' | 'ragnatela' | 'lava' | 'avviso' | 'supernova' | 'stella' | 'salto';
  x: number;
  z: number;
  r: number;
  /** secondi prima che diventi attiva (cerchio di avviso) */
  delay: number;
  t: number;
  tick: number;
  tickT: number;
  dmg: number;
  heal: number;
  slow: number;
  stun: number;
  once: boolean;
  done: boolean;
  src: number;
  color: string;
  /** tecniche uniche: effetti sui colpiti, risucchio verso il centro, elemento dell'esplosione */
  mods?: UniqueHit;
  pull?: number;
  style?: UniqueStyle;
}

export interface Pickup {
  id: number;
  kind: 'moneta' | 'cibo' | 'forziere' | 'pozione' | 'reliquia' | 'arma';
  /** oggetto delle missioni (reliquia) o arma sull'altare */
  item?: string;
  /** indice del forziere nella mappa */
  idx?: number;
  /** forziere che custodisce ancora un'arma */
  loot?: boolean;
  x: number;
  z: number;
  value: number;
  t: number;
  open: boolean;
}

export type GameEvent =
  | { k: 'danno'; x: number; z: number; amount: number; crit: boolean; team: Team; heal?: boolean }
  | { k: 'testo'; x: number; z: number; text: string; color: string }
  | { k: 'immune'; id: number; x: number; z: number; color: string }
  | { k: 'guardia'; id: number; x: number; z: number }
  | { k: 'parata'; id: number; x: number; z: number; fx: number; fz: number; perfect: boolean }
  | { k: 'capriola'; id: number; x: number; z: number; fx: number; fz: number }
  | { k: 'barcolla'; id: number; x: number; z: number }
  | { k: 'esecuzione'; id: number; x: number; z: number; tx: number; tz: number }
  | { k: 'rallenta'; t: number }
  /** un colpo dell'eroe è andato a segno: direzione dall'eroe al bersaglio e forza (1 normale, 2 critico, 3 colpo finale) */
  | { k: 'colpo'; id: number; x: number; z: number; dx: number; dz: number; power: number; color: string }
  | { k: 'boom'; x: number; z: number; r: number; color: string }
  | { k: 'fulmine'; pts: [number, number][]; color: string }
  /** il dono di un compagno arriva sul bersaglio: ogni specie ha la sua forma (fiamme, tela, spore...) */
  | { k: 'dono-compagno'; fx: PetFx; x: number; z: number; sx: number; sz: number; r: number; color: string; big: boolean }
  /** un compagno evolve: la luce lo avvolge (carica), poi il lampo e la forma nuova */
  | { k: 'evoluzione'; id: number; x: number; z: number; color: string; name: string; phase: 'carica' | 'lampo' }
  | { k: 'morte'; id: number; x: number; z: number; color: string; boss: boolean }
  | { k: 'abilita'; slot: number; ult: boolean; name: string }
  | { k: 'scambio'; slot: number }
  | { k: 'caduto'; slot: number }
  | { k: 'suono'; s: SoundId }
  | { k: 'scuoti'; amount: number }
  /** Barrù, il gigante errante: un passo (scuote la camera di chi è vicino), il richiamo da lontano, l'entrata, una fase nuova, il gesto "ma che vuoi?", la caduta */
  /** la barca (barca.ts): i rumori li fa src/isole.ts */
  | { k: 'barca'; what: 'sale' | 'scende' | 'timone' | 'urto' | 'largo' | 'banco'; x: number; z: number; f?: number }
  | { k: 'carovana'; what: 'partenza' | 'scorta' | 'assalto' | 'salvi' | 'paga'; x: number; z: number; to: RegionId; coins?: number; hp?: number; p2?: boolean }
  /** un boss si sveglia: la sua entrata in scena, lunga `secs` secondi per tutti e due i giocatori */
  | { k: 'entrata'; id: number; x: number; z: number; secs: number }
  | { k: 'gigante'; what: 'passo' | 'richiamo' | 'entrata' | 'fase' | 'gesto' | 'pestone' | 'masso' | 'palla' | 'caduta'; chi: string; id: number; x: number; z: number; ph?: number; foot?: number; tx?: number; tz?: number; pts?: [number, number, number][] }
  /** scia di un attacco in mischia: arco davanti a chi colpisce */
  | { k: 'fendente'; id?: number; x: number; z: number; face: number; r: number; color: string; big: boolean; flip: boolean; shape?: SwingShape; style?: UniqueStyle }
  /** un attacco base è arrivato: la firma dell'eroe sul bersaglio (ghiaccio, petali, note, braci...) */
  | { k: 'tocco'; x: number; z: number; style: UniqueStyle; color: string; big: boolean; fx: number; fz: number; da?: string; n?: number }
  /** scintille dove arriva un colpo */
  | { k: 'impatto'; x: number; z: number; color: string; big: boolean }
  /** onda d'urto dell'attacco base ad area */
  | { k: 'urto'; x: number; z: number; r: number; color: string; big: boolean }
  /** un oggetto della mappa è stato usato */
  | { k: 'oggetto'; id: number; kind: PropKind; text: string; color: string; x?: number; z?: number }
  | { k: 'teletrasporto'; x: number; z: number }
  /** un boss comincia la mossa speciale `n` (0 o 1): primo colpo fra `w` secondi, balzi fino a x,z. Solo per chi disegna */
  | { k: 'mossa'; id: number; n: number; w: number; tipo: 'salto' | 'corsa' | 'onda' | 'zona' | 'subito'; x: number; z: number }
  /** un mostro prepara l'attacco */
  | { k: 'carica-colpo'; id: number }
  /** l'eroe atterra da un salto: crepe e polvere */
  | { k: 'atterraggio'; x: number; z: number; r: number }
  /** una zona ad effetto ritardato esplode adesso (stella, meteora, bomba, onda, supernova) */
  | { k: 'detonazione'; kind: Zone['kind'] | 'lame' | 'palude' | 'anime'; x: number; z: number; r: number; color: string; team: Team; style?: UniqueStyle }
  | { k: 'impatto-scudo'; x: number; z: number; fx: number; fz: number; color: string }
  | { k: 'unico'; id: string; shape: UniqueShape; style: UniqueStyle; color: string; x: number; z: number; tx: number; tz: number; fx: number; fz: number; r: number; n: number; t: number }
  | { k: 'unico-colpo'; style: UniqueStyle; color: string; x: number; z: number; r: number }
  /** il Colpo d'incudine si schianta a terra: esplosione, crepe e schegge */
  | { k: 'incudine'; x: number; z: number; r: number }
  /** l'eroe comincia a caricare un'abilità */
  | { k: 'preparazione'; id: number; skill: string; pose: CastPose; t: number; color: string; ult: boolean }
  /** l'abilità caricata parte adesso */
  | { k: 'rilascio'; id: number; skill: string; pose: CastPose; x: number; z: number; face: number; color: string; ult: boolean }
  /** un mostro è caduto: per missioni ed esperienza */
  | { k: 'uccisione'; defId: string; region: RegionId; x: number; z: number; xp: number; boss: boolean; elite?: boolean; tier?: number; rank?: number; secs?: number; trait?: string; ename?: string; wanted?: string }
  /** l'elemento dell'arma forgiata colpisce: fiamme, brina, saetta (con i punti del rimbalzo) o veleno */
  | { k: 'elemento'; el: Elem; x: number; z: number; big?: boolean; pts?: [number, number][] }
  /** raccolto un oggetto delle missioni */
  | { k: 'raccolto'; item: string; x: number; z: number }
  /** aperto un forziere del mondo (indice nella mappa) */
  | { k: 'forziere'; idx: number; x: number; z: number }
  /** l'eroe entra nella sua casa al villaggio */
  | { k: 'casa' }
  /** dentro casa: l'eroe esce dalla porta */
  | { k: 'esci' }
  | { k: 'mobile'; what: 'armadio' | 'baule' | 'libreria' | 'mappe' | 'diario' | 'forziere' | 'cucina' | 'pietra' | 'bacheca' | 'misterioso' | 'carovana' | 'albo' | 'stanza' | 'freccette' | 'targa' | 'fondatori' | 'discesa' | 'letto'; name?: string; propId?: number }
  /** dentro casa: una dormita nel letto */
  | { k: 'riposo'; x: number; z: number }
  /** presa un'arma da un altare */
  | { k: 'arma'; id: string; x: number; z: number }
  /** aperto un baule da saccheggiare */
  | { k: 'scrigno'; key: string; tier: number; name: string; rich: boolean; x: number; z: number; propId: number }
  /** l'eroe entra in un edificio del mondo */
  | { k: 'edificio'; id: number }
  /** mangiato, bevuto o bevuta una pozione dalla bisaccia */
  | { k: 'consumo'; id: string; kind: ItemKind; x: number; z: number; color: string; name: string }
  /** la fame si fa sentire */
  | { k: 'fame'; level: 'bassa' | 'vuota' | 'sete' | 'secco' }
  /** resistenza finita */
  | { k: 'stanco'; x: number; z: number };

export type SoundId =
  | 'colpo'
  | 'colpo-critico'
  | 'freccia'
  | 'magia'
  | 'abilita'
  | 'suprema'
  | 'moneta'
  | 'cibo'
  | 'forziere'
  | 'morte-mostro'
  | 'ferito'
  | 'boss'
  | 'esplosione'
  | 'scale'
  | 'fulmine'
  | 'gelo'
  | 'fendente'
  | 'finale'
  | 'morso'
  | 'ossa'
  | 'melma'
  | 'ali'
  | 'tonfo'
  | 'carica'
  | 'pozione'
  | 'altare'
  | 'terme'
  | 'vaso'
  | 'portale'
  | 'maledizione'
  | 'campana'
  | 'fuoco'
  | 'ruggito'
  | 'sedia'
  | 'freccette'
  | 'fischio'
  | 'pentola'
  | 'goccia'
  | 'pizzico'
  | 'vento'
  | 'ingranaggio'
  | 'scintilla'
  | 'capriola'
  | 'esecuzione'
  | 'barcolla';

export interface HeroSlot {
  def: HeroDef;
  /** abilità del primo tasto (quella di base o una tecnica sbloccata) */
  skill: Ability;
  /** abilità del secondo tasto, se l'eroe ne ha sbloccata più di una */
  skill2: Ability | null;
  skillCd2: number;
  skin: string;
  level: number;
  stats: Stats;
  hp: number;
  alive: boolean;
  skillCd: number;
  ult: number;
  faithUsed: boolean;
  /** arma trovata nel mondo */
  arma?: ArmaDef;
  /** pezzi d'armatura indossati (solo quelli veri, per il modello 3D) */
  gear?: GearDef[];
  /** effetti dei talenti dell'eroe (talents.ts) */
  tal?: TalentFx;
}

/** Chiave dei pezzi indossati: quando cambia, il modello dell'eroe va rifatto. */
export function gearKey(s: { arma?: { id: string; key?: string }; gear?: readonly { id: string }[]; skin?: string } | undefined): string {
  return s ? (s.skin ?? '') + '|' + (s.arma?.key ?? s.arma?.id ?? '') + '|' + (s.gear ?? []).map((g) => g.id).join(',') : '';
}

/** Quello che distingue un giocatore dall'altro: squadra, eroe in campo, comandi e mira. */
export interface PlayerCtx {
  team: HeroSlot[];
  active: number;
  hero: Unit;
  input: Input;
  swapCd: number;
  attackBuf: number;
  aim: { x: number; z: number };
  /** seduto su una sedia: ognuno ha la sua (chi si siede è solo chi ha premuto "usa") */
  seat?: { x: number; z: number; face: number; propId: number } | null;
  /** pozioni e benedizioni: ognuno le sue */
  run: RunState;
  /** monete raccolte e non ancora mandate al suo telefono */
  coins: number;
  /** livello della zona in cui si trova (vasi, bare, premi) */
  floor: number;
  /** la sua opzione "gira verso il nemico" */
  autoAim: boolean;
}

/** Quello che il secondo giocatore si porta dietro passando da un mondo all'altro (casa, grotte, torre). */
const ZAINI = new WeakMap<HeroSlot[], { run: RunState; coins: number; needs: Needs; autoAim: boolean }>();

/** entro questa distanza i due giocatori sono "insieme": monete, esperienza ed effetti valgono per tutti e due */
export const INSIEME = 30;

export interface Input {
  mx: number;
  mz: number;
  /** tasto d'attacco tenuto premuto */
  attack: boolean;
  /** tasto d'attacco appena premuto (resta in memoria un attimo se il colpo non è pronto) */
  attackTap: boolean;
  skill: boolean;
  skill2: boolean;
  ult: boolean;
  swap: number | null;
  /** usa l'oggetto vicino */
  use: boolean;
  potion: boolean;
  /** tasto della parata tenuto premuto */
  block?: boolean;
  /** corsa: consuma resistenza */
  sprint?: boolean;
  /** capriola (premuto una volta) */
  dodge?: boolean;
  /** comando della barca: sali, ospite, scendi, timone (barca.ts; letto una volta) */
  barca?: string;
  /** sale sulla cavalcatura indicata o, se è già in sella, scende (premuto una volta) */
  sella?: string;
}

/** Bonus che durano per tutta la discesa (altari, incudine, tomo...). */
export interface RunBonus {
  atk: number;
  dr: number;
  rate: number;
  spd: number;
  crit: number;
  lifesteal: number;
  cdr: number;
}

/** Ciò che resta da un piano all'altro durante una discesa. */
export interface RunState {
  potions: number;
  springUsed: boolean;
  bonus: RunBonus;
  /** nomi dei bonus ottenuti, da mostrare */
  blessings: string[];
  /** monete già messe da parte nei piani precedenti */
  coins: number;
}

export const MAX_POTIONS = 5;
export const POTION_HEAL = 0.45;

export function newRunState(): RunState {
  return { potions: 2, springUsed: false, bonus: { atk: 0, dr: 0, rate: 0, spd: 0, crit: 0, lifesteal: 0, cdr: 0 }, blessings: [], coins: 0 };
}

export interface Prop {
  id: number;
  kind: PropKind;
  variant?: AltarKind;
  x: number;
  z: number;
  used: boolean;
  /** in due: già usato dall'amico (ognuno beve la sua) */
  used2?: boolean;
  /** costo in monete (pozzo, incudine) */
  cost: number;
  key?: string;
  tier?: number;
  name?: string;
  bld?: number;
  rich?: boolean;
  /** sedie: da che parte guarda chi si siede */
  face?: number;
}

/** Cosa fa ogni oggetto: etichetta del pulsante e breve spiegazione. */
export const PROP_INFO: Record<PropKind, { name: string; action: string }> = {
  altare: { name: 'Altare', action: 'Prega' },
  terme: { name: 'Terme naturali', action: 'Immergiti' },
  vaso: { name: 'Vaso', action: 'Rompi' },
  fontana: { name: "Fontana dell'anima", action: 'Bevi' },
  'altare-sangue': { name: 'Altare di sangue', action: 'Offri sangue' },
  bara: { name: 'Bara maledetta', action: 'Apri' },
  pozzo: { name: 'Pozzo dei desideri', action: 'Getta monete' },
  incudine: { name: 'Incudine runica', action: 'Affila' },
  statua: { name: 'Statua del caduto', action: 'Tocca' },
  tomo: { name: 'Tomo proibito', action: 'Leggi' },
  portale: { name: 'Portale runico', action: 'Entra' },
  calderone: { name: 'Calderone', action: 'Riempi fiala' },
  braciere: { name: 'Braciere', action: 'Accendi' },
  casa: { name: 'Casa tua', action: 'Entra' },
  letto: { name: 'Il tuo letto', action: 'Dormi' },
  camino: { name: 'Camino', action: 'Scaldati' },
  cucina: { name: 'Cucina', action: 'Ai fornelli' },
  pietra: { name: 'Pietra del viaggio', action: 'Viaggia' },
  bacheca: { name: 'Bacheca di Pietranera', action: 'Leggi i fogli' },
  carovana: { name: 'Carovana', action: 'Parla col carovaniere' },
  misterioso: { name: 'Mercante misterioso', action: 'Guarda la merce' },
  armadio: { name: 'Armadio', action: 'Cambia vestito' },
  baule: { name: 'Baule delle armi', action: 'Apri' },
  libreria: { name: 'Libreria', action: 'Leggi un libro' },
  mappe: { name: 'Tavolo delle mappe', action: 'Studia la mappa' },
  albo: { name: 'Albo degli eroi', action: 'Sfoglia' },
  sedia: { name: 'Sedia', action: 'Siediti' },
  stanza: { name: 'Stanza della locanda', action: 'Prendi una stanza e riposa' },
  freccette: { name: 'Bersaglio', action: 'Giochi della locanda' },
  barile: { name: 'Barile di polvere', action: 'Colpiscilo da lontano' },
  diario: { name: 'Diario di viaggio', action: 'Salva o carica' },
  forziere: { name: 'Forziere senza fondo', action: 'Deposita o riprendi' },
  botti: { name: 'Botti di sidro', action: 'Spilla un boccale' },
  uscita: { name: 'Porta', action: 'Esci' },
  scrigno: { name: 'Baule', action: 'Apri il baule' },
  ingresso: { name: 'Porta', action: 'Entra' },
  scala: { name: 'Torre di Guardia', action: 'Sali sulla torre' },
  botola: { name: 'Torre di Guardia', action: 'Scendi la scala' },
  targa: { name: 'Sala dei trofei', action: 'Leggi la targa' },
  fondatori: { name: 'Vecchio pozzo', action: 'Scendi' },
  discesa: { name: 'Scala che scende', action: 'Scendi' },
  fonte: { name: 'Fonte sepolta', action: 'Bevi e riposa' },
};

export const ALTAR_INFO: Record<AltarKind, { name: string; text: string; color: string }> = {
  forza: { name: 'Altare della Forza', text: 'Attacco +8%', color: '#ff6b5c' },
  pietra: { name: 'Altare della Pietra', text: 'Danni subiti −6%', color: '#9fb0c4' },
  furia: { name: 'Altare della Furia', text: 'Velocità d’attacco +8%', color: '#ffb347' },
  occhio: { name: "Altare dell'Occhio", text: 'Critico +4%', color: '#c77dff' },
  vento: { name: 'Altare del Vento', text: 'Movimento +6%', color: '#9fe7ff' },
};

/** Gli oggetti che può usare anche il secondo giocatore, in due. */
/** Il borsello del giocatore (le monete salvate nel profilo): incudini e pozzi pagano anche da lì. */
export let coinBank: { coins: () => number; take: (n: number) => void } | null = null;
export function setCoinBank(b: typeof coinBank) {
  coinBank = b;
}
/** Oggetti che restano di chi ospita: gli incontri e le loro ricompense li gestisce il suo gioco. */
export const HOST_ONLY_PROPS = new Set<PropKind>(['misterioso', 'carovana']);

export const ULT_MAX = 100;
const DEF_K = 60;
const MAX_SUMMONS = 10;

const ALLY_STATS: Record<string, { hp: number; atk: number; spd: number; r: number; ranged: boolean; range: number; rate: number }> = {
  lupo: { hp: 0.4, atk: 0.6, spd: 5.2, r: 0.35, ranged: false, range: 1.1, rate: 1.4 },
  'lupo-feroce': { hp: 0.5, atk: 0.85, spd: 5.4, r: 0.4, ranged: false, range: 1.2, rate: 1.5 },
  scheletro: { hp: 0.35, atk: 0.5, spd: 3.6, r: 0.36, ranged: false, range: 1.2, rate: 1.1 },
  torretta: { hp: 0.3, atk: 0.5, spd: 0, r: 0.4, ranged: true, range: 6.5, rate: 2 },
};

function dist(ax: number, az: number, bx: number, bz: number) {
  return Math.hypot(ax - bx, az - bz);
}

export class World {
  d: DungeonData;
  rng: Rng;
  floor: number;
  units: Unit[] = [];
  projectiles: Projectile[] = [];
  zones: Zone[] = [];
  pickups: Pickup[] = [];
  events: GameEvent[] = [];
  team: HeroSlot[];
  active = 0;
  hero!: Unit;
  coins = 0;
  kills = 0;
  time = 0;
  swapCd = 0;
  state: 'gioco' | 'scale' | 'sconfitta' = 'gioco';
  stairsOpen: boolean;
  bossId = -1;
  bossDefeated = false;
  input: Input = { mx: 0, mz: 0, attack: false, attackTap: false, skill: false, skill2: false, ult: false, swap: null, use: false, potion: false };
  /** mondo aperto: niente scale, campi di mostri che tornano, attacco a comando */
  open: boolean;
  /** l'eroe attacca da solo (vecchia modalità, usata dai test del bot) */
  autoAttack = false;
  private attackBuf = 0;
  /** secondo giocatore (in due): la sua squadra, il suo eroe e i suoi comandi */
  p2: PlayerCtx | null = null;
  /** duello amichevole fra i due giocatori (solo in due): al meglio dei tre round */
  duel: { round: number; score: [number, number]; phase: 'conta' | 'via' | 'pausa' | 'fine'; t: number; said: number } | null = null;
  /** in due: le squadre dei giocatori che sono in un menu (non prendono danni) */
  sheltered = new Set<HeroSlot[]>();
  /** quanto dura l'entrata in scena di un boss (la decide chi racconta la storia; senza, i boss si svegliano e basta) */
  static durataEntrata: ((defId: string) => number) | null = null;
  /** appena parte un'entrata gli eroi sono al riparo per un attimo: il tempo che l'altro giocatore la veda partire */
  private riparoT = 0;
  /** secondi prima che il secondo giocatore, caduto con tutta la squadra, torni in piedi */
  p2Respawn = 0;
  /** chi ospita è altrove (il suo eroe qui è solo nascosto sulla soglia) */
  hostVia = false;
  /** true mentre il mondo sta facendo muovere il secondo giocatore */
  flipped = false;
  /** il letto chiede fino a che ora dormire (casa nostra, non per chi si è unito) */
  chiediOra = false;
  private flipMark = 0;
  private camps: { camp: Camp; alive: number[]; respawn: number }[] = [];
  /** oggetti pieni e tondi (la fontana, il pozzo, l'incudine) */
  private tondi: { x: number; z: number; r: number }[] = [];
  private campT = 0;
  run: RunState;
  props: Prop[] = [];
  private nextId = 1;
  private flow: Int32Array;
  /** la strada verso il secondo giocatore: chi insegue lui non deve girare verso chi ospita */
  private flow2: Int32Array | null = null;
  private flow2T = 0;
  private flowT = 0;
  private aim = { x: 0, z: 1 };
  /** opzioni: gli attacchi si girano da soli verso il nemico più vicino */
  autoAim = true;
  /** dentro un edificio: la regione a cui appartiene (missioni ed esperienza) */
  regionHint: RegionId | null = null;
  /** casa propria: niente fame */
  safe = false;
  /** fame, resistenza e piccoli aiuti di ogni giocatore (legati alla sua squadra) */
  private needsByTeam = new WeakMap<HeroSlot[], Needs>();

  needsOf(team: HeroSlot[] = this.team): Needs {
    let n = this.needsByTeam.get(team);
    if (!n) {
      n = newNeeds();
      this.needsByTeam.set(team, n);
    }
    return n;
  }
  /** Fame e resistenza del giocatore che si sta muovendo (o del primo). */
  get needs(): Needs {
    return this.needsOf(this.team);
  }
  /** Un altro mondo (casa, edificio) usa le stesse barre di questo. */
  adoptNeeds(n: Needs) {
    this.needsByTeam.set(this.team, n);
  }

  constructor(d: DungeonData, team: HeroSlot[], seed: number, run: RunState = newRunState(), opts: { bossesDown?: string[]; chestsLooted?: number[]; active?: number; needs?: Needs; region?: RegionId; safe?: boolean; bossRank?: (id: string) => number } = {}) {
    this.d = d;
    if (opts.bossRank) this.bossRankOf = opts.bossRank;
    this.run = run;
    this.floor = d.floor;
    this.rng = new Rng(seed);
    this.team = team;
    this.open = isOverworld(d);
    this.regionHint = opts.region ?? null;
    this.safe = !!opts.safe;
    if (opts.needs) this.needsByTeam.set(team, opts.needs);
    this.stairsOpen = !d.boss && !this.open;
    const first = team.findIndex((s) => s.alive);
    this.active = opts.active !== undefined && team[opts.active]?.alive ? opts.active : Math.max(0, first);
    this.hero = this.spawnHero(this.active, d.start.x + 0.5, d.start.y + 0.5);
    this.flow = bfs(d, d.start.x, d.start.y);
    const sc = floorScale(d.floor);
    for (const s of d.spawns) {
      const def = ENEMY_BY_ID[s.enemyId];
      const u = this.spawnEnemy(def, s.x + 0.5, s.y + 0.5, sc);
      if (def.boss) this.bossId = u.id;
    }
    d.chests.forEach((c, idx) => {
      const tier = this.open ? REGIONS[regionOf(d as OverworldData, c.x, c.y)].tier : d.floor;
      const loot = this.open && !(opts.chestsLooted ?? []).includes(idx);
      this.pickups.push({ id: this.nextId++, kind: 'forziere', idx, loot, x: c.x + 0.5, z: c.y + 0.5, value: 15 + tier * 5, t: 0, open: false });
    });
    if (isOverworld(d)) {
      const down = new Set(opts.bossesDown ?? []);
      for (const camp of d.camps) {
        const c = { camp, alive: [] as number[], respawn: 0 };
        this.camps.push(c);
        // la tana di un boss battuto da poco resta vuota: torna più forte più tardi (updateCamps)
        if (camp.boss && down.has(camp.boss)) continue;
        this.fillCamp(c);
      }
    }
    if (this.open) for (const p of d.props) if (TONDI[p.kind]) this.tondi.push({ x: p.x + 0.5, z: p.y + 0.5, r: TONDI[p.kind]! });
    for (const p of d.props) {
      const cost = p.kind === 'pozzo' ? 12 + d.floor * 3 : p.kind === 'incudine' ? 20 + d.floor * 4 : p.kind === 'stanza' ? ROOM_PRICE : 0;
      this.props.push({ id: this.nextId++, kind: p.kind, variant: p.variant, x: p.x + 0.5, z: p.y + 0.5, used: p.kind === 'terme' && run.springUsed, cost, key: p.key, tier: p.tier, name: p.name, bld: p.bld, rich: p.rich, face: p.face });
    }
  }

  // ───────────────────────── creazione ─────────────────────────

  private baseUnit(team: Team, kind: UnitKind, defId: string, x: number, z: number): Unit {
    return {
      id: this.nextId++,
      team,
      kind,
      defId,
      x,
      z,
      r: 0.38,
      face: 0,
      hp: 1,
      maxHp: 1,
      shield: 0,
      atk: 1,
      def: 0,
      spd: 3,
      rate: 1,
      range: 1.2,
      crit: 0.05,
      ranged: false,
      attackCd: 0.5,
      stun: 0,
      freeze: 0,
      slow: 0,
      slowAmt: 0,
      burn: 0,
      burnDps: 0,
      bleed: 0,
      bleedDps: 0,
      buffs: [],
      life: Infinity,
      dead: false,
      awake: false,
      aiT: 0,
      aiT2: 0,
      state: 'idle',
      stateT: 0,
      dirX: 0,
      dirZ: 0,
      small: false,
      boss: false,
      moving: false,
      atkAnim: 9,
      castAnim: 9,
      hitFlash: 0,
      scale: 1,
      slot: -1,
      hitCount: 0,
      blockT: 0,
      immuneT: 0,
      guard: 0,
      parryT: 0,
      parryCd: 0,
      dash: null,
      leap: null,
      cast: null,
      castPose: null,
      channel: null,
      coins: 0,
      combo: 0,
      comboT: 0,
      elite: false,
      homeX: x,
      homeZ: z,
      camp: -1,
      tier: this.floor,
      returning: 0,
    };
  }

  private spawnHero(slot: number, x: number, z: number): Unit {
    const s = this.team[slot];
    const u = this.baseUnit('eroi', 'eroe', s.def.id, x, z);
    u.slot = slot;
    u.pteam = this.team;
    u.maxHp = s.stats.hp;
    u.hp = s.hp;
    u.atk = s.stats.atk;
    u.def = s.stats.def;
    u.spd = s.stats.spd;
    u.rate = s.stats.rate;
    u.range = s.stats.range;
    u.crit = s.stats.crit;
    u.ranged = s.def.attack !== 'mischia';
    u.r = s.def.build === 'golem' || s.def.build === 'robusto' ? 0.42 : s.def.build === 'piccolo' ? 0.33 : 0.38;
    u.awake = true;
    u.attackCd = 0.2;
    if (this.hero) u.face = this.hero.face;
    this.applyRunBonus(u);
    if (s.arma?.lifesteal) u.buffs.push({ id: 'arma', t: Infinity, lifesteal: s.arma.lifesteal });
    this.units.push(u);
    return u;
  }

  spawnEnemy(def: EnemyDef, x: number, z: number, sc = floorScale(this.floor), small = false, tier = this.floor): Unit {
    // mai dentro o a ridosso di un avamposto alleato
    if (this.avamposti) {
      const v = piuVicino(x, z);
      if (v.d < 2.5) {
        const f = fuoriDa(v.a, x, z, 3);
        ({ x, z } = this.freeSpotNear(f.x, f.z, def.radius));
      }
    }
    const u = this.baseUnit('mostri', 'mostro', def.id, x, z);
    u.tier = tier;
    const k = small ? 0.4 : 1;
    u.maxHp = u.hp = Math.round(def.hp * sc.hp * k);
    u.atk = def.atk * sc.atk * (small ? 0.6 : 1);
    u.def = def.def * Math.min(2.5, 1 + (tier - 1) * 0.05);
    u.spd = def.spd * (small ? 1.2 : 1);
    u.rate = def.rate;
    u.range = def.range;
    u.r = def.radius * (small ? 0.65 : 1);
    u.ranged = def.ai === 'distanza' || def.ai === 'sciamano';
    u.small = small;
    u.boss = !!def.boss;
    u.scale = small ? 0.62 : 1;
    u.coins = Math.max(1, Math.round(def.coins * (1 + tier * 0.08) * k));
    u.aiT = this.rng.range(0.5, 2.5);
    u.aiT2 = this.rng.range(2, 4);
    u.face = this.rng.range(0, Math.PI * 2);
    if (u.boss) u.awake = false;
    // equilibrio: i boss lo perdono a ondate, i mostri comuni dopo qualche colpo ben dato
    u.poiseMax = u.poise = Math.max(4, Math.round(u.maxHp * (u.boss ? 0.2 : 0.42)));
    this.units.push(u);
    if (u.boss) {
      const rank = this.bossRankOf(def.id);
      if (rank > 0) this.applyRank(u, rank);
    }
    return u;
  }

  /** grado dei boss che tornano (rivincite): chi crea il mondo lo chiede al profilo */
  bossRankOf: (id: string) => number = () => 0;
  /** il boss di una tana vuota può tornare? (rivincite: un giorno dopo la vittoria) */
  bossBack: ((id: string) => boolean) | null = null;
  /** il tempo del mondo (`tempo`): dove si trova Barrù sul suo giro. Senza, Barrù non c'è */
  roamClock: (() => number) | null = null;
  /** questo gigante errante può essere in giro? (no se battuto da meno di un giorno) */
  erranteBack: ((id: string) => boolean) | null = null;
  /** la carovana in viaggio (caravan.ts): cosa si disegna (anche all'amico) */
  car: CarView | null = null;
  /** chi ospita la fa muovere: lo stato intero (lo stesso oggetto di `car`) */
  carSim: CarState | null = null;
  /** le barche lasciate a riva: quella di chi ospita e quella di chi si è unito */
  ormeggi: [Ormeggio | null, Ormeggio | null] = [null, null];
  /** passi e richiamo di ogni gigante errante */
  private giganti: Record<string, { step: number; foot: number; called: boolean }> = Object.fromEntries(ERRANTI.map((e) => [e.id, { step: 0, foot: 0, called: false }]));

  /** Un boss al grado `rank`: più vita, attacco e difesa, più monete e un livello di bottino più alto. */
  applyRank(u: Unit, rank: number) {
    const k = rankStats(rank);
    if (k.tier <= 0) return;
    u.rank = k.tier;
    u.maxHp = u.hp = Math.round(u.maxHp * k.hp);
    u.atk *= k.atk;
    u.def *= k.def;
    u.coins = Math.round(u.coins * k.coins);
    u.tier += k.tier;
    u.scale *= k.scale;
    u.poiseMax = u.poise = Math.max(4, Math.round(u.maxHp * 0.2));
  }

  /**
   * Un mostro diventa un campione: nome proprio, tratto (veloce, corazzato, evocatore, esplosivo,
   * vampiro), più vita, forza e monete, più grande. `mult` è la vita in più (2.6 nei campi).
   */
  makeElite(u: Unit, mult = 2.6, trait?: EliteTrait, name?: string) {
    if (u.elite || u.boss) return;
    const def = ENEMY_BY_ID[u.defId];
    const rnd = () => this.rng.next();
    const t = trait ?? pickTrait(def, rnd);
    const td = TRAITS[t];
    u.elite = true;
    u.trait = t;
    u.ename = name ?? eliteName(t, rnd);
    u.maxHp = u.hp = Math.round(u.maxHp * mult * td.hp);
    u.poiseMax = u.poise = Math.round(u.maxHp * (t === 'corazzato' ? 0.6 : 0.3));
    u.atk *= (mult > 3 ? 1.4 : 1.35) * td.atk;
    u.spd *= td.spd;
    u.rate *= td.rate;
    u.scale = mult > 3 ? 1.6 : 1.38;
    u.r *= mult > 3 ? 1.3 : 1.2;
    u.coins *= mult > 3 ? 5 : 3;
    if (t === 'evocatore') u.eliteT = 2.5;
  }

  // ───────────────────────── i giganti erranti (erranti.ts) ─────────────────────────

  /** livello dei giganti: uguale ovunque (forti anche nei Prati) */
  static readonly BARRU_TIER = 9;

  /** Un gigante che non c'è e può tornare ricompare sul suo giro, lontano dagli occhi degli eroi. */
  private barruPresence(e: Errante) {
    if (!this.roamClock || !isOverworld(this.d)) return;
    if (this.units.some((u) => u.defId === e.id && !u.dead)) return;
    if (this.erranteBack && !this.erranteBack(e.id)) return;
    const p = e.at(this.d, this.roamClock());
    const h2 = this.p2?.hero;
    if (dist(p.x, p.z, this.hero.x, this.hero.z) < e.comparsa || (h2 && dist(p.x, p.z, h2.x, h2.z) < e.comparsa)) return;
    const tier = World.BARRU_TIER;
    const u = this.spawnEnemy(ENEMY_BY_ID[e.id], p.x, p.z, floorScale(tier), false, tier);
    u.face = p.face;
    u.homeX = p.x;
    u.homeZ = p.z;
    this.giganti[e.id].called = false;
  }

  /**
   * Un gigante fuori dal combattimento: segue il suo giro (dove deve essere a quest'ora), si annuncia da
   * lontano e si sveglia con un'entrata quando un eroe gli arriva vicino. Restituisce true se ha già
   * fatto tutto lui (false: combatte con l'intelligenza dei boss).
   */
  private barruRoam(u: Unit, dt: number, e: Errante): boolean {
    const G = this.giganti[e.id];
    const h = this.nearHero(u);
    const d = dist(u.x, u.z, h.x, h.z);
    if (!u.awake && d < CALL_R && !G.called && !h.dead) {
      G.called = true;
      this.events.push({ k: 'gigante', what: 'richiamo', chi: e.id, id: u.id, x: u.x, z: u.z });
    } else if (d > CALL_R + 14) G.called = false;
    if (u.awake) {
      // l'eroe è scappato, è caduto o si è messo al sicuro nel villaggio: torna a camminare
      if (h.dead || d > GIVE_UP_R || this.sicura(h.x, h.z) || nearVillage(h.x, h.z)) {
        u.awake = false;
        u.state = 'idle';
        u.cast = null;
        this.events.push({ k: 'testo', x: u.x, z: u.z + 0.5, text: e.basta, color: e.colore });
        return true;
      }
      if (u.stun > 0 || u.freeze > 0) return false;
      return false;
    }
    // a riposo si rimette in forze, piano
    u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.02 * dt);
    // uno alla volta: se l'altro gigante sta già combattendo qui vicino, tira dritto
    const occupato = this.units.some((o) => o !== u && !o.dead && o.awake && ERRANTE_BY_ID[o.defId] && dist(o.x, o.z, u.x, u.z) < 45);
    if (d < WAKE_R && !occupato && !h.dead && !this.sicura(h.x, h.z) && !nearVillage(h.x, h.z)) {
      this.wake(u);
      // l'entrata: si gira, fa il suo gesto e la nebbia esplode attorno (prima mossa dopo un po')
      if (!u.entra) {
        this.events.push({ k: 'gigante', what: 'entrata', chi: e.id, id: u.id, x: u.x, z: u.z, ph: 1 });
        this.events.push({ k: 'testo', x: u.x, z: u.z + 0.5, text: e.ciao, color: e.colore });
      }
      u.face = Math.atan2(h.x - u.x, h.z - u.z);
      u.state = 'gesto';
      u.stateT = 2.2;
      u.aiT = 4;
      u.attackCd = 2.5;
      u.moving = false;
      return true;
    }
    const p = e.at(this.d as OverworldData, this.roamClock?.() ?? 0);
    const dd = dist(u.x, u.z, p.x, p.z);
    const h2 = this.p2?.hero;
    const seen = (x: number, z: number) => dist(x, z, this.hero.x, this.hero.z) < 30 || (!!h2 && dist(x, z, h2.x, h2.z) < 30);
    if (dd > 50 && !seen(u.x, u.z) && !seen(p.x, p.z)) {
      // rimasto troppo indietro (dopo un combattimento lungo): riprende il giro dove deve essere
      u.x = p.x;
      u.z = p.z;
      u.face = p.face;
      return true;
    }
    if (dd < 0.15) {
      u.moving = false;
      return true;
    }
    // cammina dritto (è un gigante: scavalca i cespugli), più svelto se deve recuperare
    const step = Math.min(dd, (dd > 2 ? 1.7 : 0.62) * dt);
    u.x += ((p.x - u.x) / dd) * step;
    u.z += ((p.z - u.z) / dd) * step;
    this.gira(u, 2, step);
    let df = Math.atan2(p.x - u.x, p.z - u.z) - u.face;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    u.face += df * Math.min(1, dt * 2);
    u.moving = true;
    u.homeX = u.x;
    u.homeZ = u.z;
    return true;
  }

  /** I passi del gigante: ognuno un evento (chi è vicino sente la terra tremare). */
  private barruSteps(u: Unit, dt: number) {
    if (!u.moving || u.dead) return;
    const G = this.giganti[u.defId];
    G.step += dt;
    const every = u.awake ? 0.55 : 0.85;
    if (G.step < every) return;
    G.step = 0;
    G.foot = 1 - G.foot;
    const h2 = this.p2?.hero;
    if (dist(u.x, u.z, this.hero.x, this.hero.z) > STEP_HEAR_R && (!h2 || dist(u.x, u.z, h2.x, h2.z) > STEP_HEAR_R)) return;
    this.events.push({ k: 'gigante', what: 'passo', chi: u.defId, id: u.id, x: u.x, z: u.z, foot: G.foot });
  }

  /** Popola un campo del mondo aperto attorno al suo centro. */
  private fillCamp(c: { camp: Camp; alive: number[]; respawn: number }) {
    const { camp } = c;
    c.alive = [];
    camp.enemies.forEach((id, i) => {
      const def = ENEMY_BY_ID[id];
      const a = (i / camp.enemies.length) * Math.PI * 2 + camp.id;
      const r = camp.boss ? 0 : 1.2;
      const p = this.freeSpotNear(camp.x + 0.5 + Math.cos(a) * r, camp.y + 0.5 + Math.sin(a) * r, def.radius);
      const u = this.spawnEnemy(def, p.x, p.z, floorScale(camp.tier), false, camp.tier);
      u.camp = camp.id;
      // campi d'élite, e ogni tanto (fuori dai Prati) un campione in un campo qualsiasi
      if (i === 0 && !camp.boss && (camp.elite || (camp.region !== 'prati' && this.rng.chance(ELITE_ROAM_CHANCE)))) this.makeElite(u);
      c.alive.push(u.id);
    });
  }

  /** taglie aperte alla bacheca (di tutti e due, giocando insieme): chi va fatto comparire nel suo covo */
  wanted: Ricercato[] = [];
  /**
   * I ricercati stanno davvero nel loro covo: se uno manca (appena accettato, o tornato col mondo)
   * compare quando nessun eroe è lì a guardare. Tolta la taglia, chi non è sveglio se ne va.
   */
  private placeWanted() {
    if (!isOverworld(this.d)) return;
    const h2 = this.p2?.hero;
    const seen = (x: number, z: number) => dist(x, z, this.hero.x, this.hero.z) < 24 || (!!h2 && dist(x, z, h2.x, h2.z) < 24);
    for (const r of this.wanted) {
      if (this.units.some((u) => u.wanted === r.id)) continue;
      const c = covo(this.d, r);
      if (!c || seen(c.x, c.y)) continue;
      const u = this.spawnAt(r.enemy, c.x + 0.5, c.y + 0.5, c.tier);
      this.makeElite(u, 3, r.trait, r.name);
      u.wanted = r.id;
    }
    this.units = this.units.filter((u) => !u.wanted || u.awake || u.dead || this.wanted.some((r) => r.id === u.wanted) || seen(u.x, u.z));
  }

  /** Un oggetto che compare durante la partita (eventi, carovane, mercanti): restituisce l'oggetto. */
  addProp(kind: PropKind, x: number, z: number, extra: Partial<Prop> = {}): Prop {
    const p: Prop = { id: this.nextId++, kind, x, z, used: false, cost: 0, ...extra };
    this.props.push(p);
    return p;
  }

  removeProp(id: number) {
    this.props = this.props.filter((p) => p.id !== id);
  }

  /**
   * Un mostro degli eventi casuali (assalto alla carovana, mostro antico). `mult` > 1 lo rende un
   * campione enorme: più vita, più forza, più grande, più monete.
   */
  spawnAt(defId: string, x: number, z: number, tier: number, mult = 1): Unit {
    const def = ENEMY_BY_ID[defId];
    const p = this.freeSpotNear(x, z, def.radius);
    const u = this.spawnEnemy(def, p.x, p.z, floorScale(tier), false, tier);
    if (mult > 1) this.makeElite(u, mult);
    return u;
  }

  /** Casella libera vicina a un punto (per far comparire mostri e oggetti degli eventi). */
  spotNear(x: number, z: number, r = 0.5): { x: number; z: number } {
    return this.freeSpotNear(x, z, r);
  }

  /** È una casella su cui si cammina (dentro la mappa e non un muro)? */
  walkable(x: number, z: number, r = 0.45): boolean {
    return !this.collides(x, z, r);
  }

  /** Il primo mostro vivo diventa un campione (chiese e torri hanno un guardiano più forte). */
  promoteElite() {
    const u = this.units.find((e) => e.kind === 'mostro' && !e.dead && !e.boss);
    if (!u) return;
    this.makeElite(u);
  }

  /** Mostri ancora in piedi (negli edifici: quando sono zero l'edificio è ripulito). */
  enemiesLeft(): number {
    let n = 0;
    for (const u of this.units) if (u.kind === 'mostro' && !u.dead) n++;
    return n;
  }

  /** Come freeSpot, ma senza ripiegare sull'eroe (che può essere lontano). */
  private freeSpotNear(x: number, z: number, r: number): { x: number; z: number } {
    if (!this.collides(x, z, r)) return { x, z };
    for (let ring = 1; ring <= 6; ring++)
      for (let a = 0; a < 8; a++) {
        const nx = x + Math.cos((a / 8) * Math.PI * 2) * ring * 0.5;
        const nz = z + Math.sin((a / 8) * Math.PI * 2) * ring * 0.5;
        if (!this.collides(nx, nz, r)) return { x: nx, z: nz };
      }
    return { x, z };
  }

  /** I campi svuotati tornano a popolarsi dopo un po', quando l'eroe è lontano. */
  private updateCamps(dt: number) {
    this.campT -= dt;
    if (this.campT > 0) return;
    this.campT = 1;
    const h = this.hero;
    const h2 = this.p2?.hero;
    // i campi si ripopolano solo dove nessuno dei due sta guardando
    const lontani = (x: number, z: number) => dist(h.x, h.z, x, z) > 26 && (!h2 || dist(h2.x, h2.z, x, z) > 26);
    for (const c of this.camps) {
      c.alive = c.alive.filter((id) => this.units.some((u) => u.id === id && !u.dead));
      if (c.alive.length) continue;
      if (c.camp.boss) {
        // rivincita: il boss torna nella sua tana quando è il momento, se l'eroe non è lì a guardare
        if (this.bossBack?.(c.camp.boss) && lontani(c.camp.x, c.camp.y) && !this.sicura(h.x, h.z)) this.fillCamp(c);
        continue;
      }
      c.respawn += 1;
      if (c.respawn >= 75 && lontani(c.camp.x, c.camp.y)) {
        c.respawn = 0;
        this.fillCamp(c);
      }
    }
    for (const e of ERRANTI) this.barruPresence(e);
    this.placeWanted();
    // il livello della zona in cui si trova l'eroe: scala vasi, bare e premi
    if (isOverworld(this.d)) {
      this.floor = REGIONS[regionOf(this.d, h.x, h.z)].tier;
      if (this.p2 && h2) this.p2.floor = REGIONS[regionOf(this.d, h2.x, h2.z)].tier;
    }
  }

  /** un amico del villaggio accorre in battaglia (storia: amicizia al massimo) */
  callAlly(kind: keyof typeof ALLY_STATS, n: number, life = 14) {
    const h = this.hero;
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
      this.summon(kind, h.x + Math.cos(a) * 1.3, h.z + Math.sin(a) * 1.3, life);
    }
  }

  private summon(kind: keyof typeof ALLY_STATS, x: number, z: number, life: number) {
    const count = this.units.filter((u) => u.kind === 'evocato' && !u.dead).length;
    if (count >= MAX_SUMMONS) {
      const oldest = this.units.find((u) => u.kind === 'evocato' && !u.dead);
      if (oldest) this.kill(oldest, null);
    }
    const st = ALLY_STATS[kind];
    const h = this.hero;
    const bonus = this.slotOf(h).def.passive.id === 'legame' ? 1.3 : 1;
    const u = this.baseUnit('eroi', 'evocato', kind, x, z);
    u.maxHp = u.hp = Math.round(h.maxHp * st.hp);
    u.atk = h.atk * st.atk * bonus;
    u.def = h.def * 0.6;
    u.spd = st.spd;
    u.r = st.r;
    u.ranged = st.ranged;
    u.range = st.range;
    u.rate = st.rate;
    u.life = life;
    u.awake = true;
    u.castAnim = 0;
    const p = this.freeSpot(x, z, u.r);
    u.x = p.x;
    u.z = p.z;
    this.units.push(u);
    this.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.8, color: kind === 'scheletro' ? '#b98cff' : '#9fe7ff' });
    return u;
  }

  // ───────────────────────── geometria ─────────────────────────

  solidAt(x: number, z: number): boolean {
    return tileAt(this.d, Math.floor(x), Math.floor(z)) !== FLOOR;
  }

  private collides(x: number, z: number, r: number): boolean {
    for (const t of this.tondi) if ((x - t.x) ** 2 + (z - t.z) ** 2 < (r + t.r) ** 2) return true;
    const x0 = Math.floor(x - r);
    const x1 = Math.floor(x + r);
    const z0 = Math.floor(z - r);
    const z1 = Math.floor(z + r);
    for (let tz = z0; tz <= z1; tz++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (tileAt(this.d, tx, tz) === FLOOR) continue;
        const cx = Math.max(tx, Math.min(x, tx + 1));
        const cz = Math.max(tz, Math.min(z, tz + 1));
        if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
      }
    }
    return false;
  }

  private freeSpot(x: number, z: number, r: number): { x: number; z: number } {
    // mai dalla terra alla terrazza della Torre di Guardia (o viceversa) passando per i merli
    const top = onTerrace(this.d, x, z);
    if (!this.collides(x, z, r)) return { x, z };
    for (let ring = 1; ring <= 4; ring++) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const nx = x + Math.cos(ang) * ring * 0.5;
        const nz = z + Math.sin(ang) * ring * 0.5;
        if (!this.collides(nx, nz, r) && onTerrace(this.d, nx, nz) === top) return { x: nx, z: nz };
      }
    }
    return { x: this.hero.x, z: this.hero.z };
  }

  /**
   * Quanto è largo per i muri. I campioni sono più grossi di una casella: con la misura intera restavano
   * piantati contro lo spigolo di una colonna. I boss no: le loro sale sono larghe e non devono entrare nei muri.
   */
  private spalle(u: Unit) {
    return u.team === 'mostri' && !u.boss ? Math.min(u.r, 0.46) : u.r;
  }

  /** Muove con scivolamento lungo i muri. */
  private move(u: Unit, dx: number, dz: number): boolean {
    let moved = false;
    const r = this.spalle(u);
    // un mostro che arriva al confine di una zona sicura si ferma lì, come davanti a un muro
    if (this.vietato(u, u.x + dx, u.z)) dx = 0;
    if (this.vietato(u, u.x + dx, u.z + dz)) dz = 0;
    if (dx !== 0) {
      if (!this.collides(u.x + dx, u.z, r)) (u.x += dx), (moved = true);
      else if (Math.abs(dz) < Math.abs(dx) * 0.5) moved = this.nudge(u, 'z', Math.abs(dx)) || moved;
    }
    if (dz !== 0) {
      if (!this.collides(u.x, u.z + dz, r)) (u.z += dz), (moved = true);
      else if (Math.abs(dx) < Math.abs(dz) * 0.5) moved = this.nudge(u, 'x', Math.abs(dz)) || moved;
    }
    return moved;
  }

  /** Bloccato contro uno spigolo: scivola verso il centro della casella per infilarsi nel passaggio. */
  private nudge(u: Unit, axis: 'x' | 'z', amount: number): boolean {
    const c = Math.floor(u[axis]) + 0.5;
    const off = c - u[axis];
    if (Math.abs(off) < 0.01) return false;
    const step = Math.sign(off) * Math.min(Math.abs(off), amount);
    const nx = axis === 'x' ? u.x + step : u.x;
    const nz = axis === 'z' ? u.z + step : u.z;
    if (this.collides(nx, nz, this.spalle(u)) || this.vietato(u, nx, nz)) return false;
    u.x = nx;
    u.z = nz;
    return true;
  }

  los(ax: number, az: number, bx: number, bz: number): boolean {
    const d = dist(ax, az, bx, bz);
    const steps = Math.ceil(d / 0.25);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.solidAt(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }

  // ───────────────────────── statistiche ─────────────────────────

  /** I bonus della discesa sono un potenziamento che non scade. */
  private applyRunBonus(u: Unit) {
    const b = this.run.bonus;
    u.buffs = u.buffs.filter((x) => x.id !== 'discesa');
    u.buffs.push({ id: 'discesa', t: Infinity, atk: b.atk, dr: b.dr, rate: b.rate, spd: b.spd, crit: b.crit, lifesteal: b.lifesteal });
  }
  private buffSum(u: Unit, key: 'gal' | 'atk' | 'rate' | 'spd' | 'def' | 'dr' | 'lifesteal' | 'crit'): number {
    let s = 0;
    for (const b of u.buffs) s += b[key] ?? 0;
    // cibi, bevande e pozioni valgono per tutta la squadra di quel giocatore
    if (u.kind === 'eroe' && u.pteam && key !== 'def' && key !== 'lifesteal') for (const b of this.needsOf(u.pteam).boosts) s += b[key] ?? 0;
    return s;
  }
  private hasBuff(u: Unit, pred: (b: Buff) => boolean | undefined): boolean {
    return u.buffs.some((b) => pred(b));
  }
  private passive(u: Unit): string {
    return u.kind === 'eroe' ? this.slotOf(u).def.passive.id : '';
  }
  /** Di notte i mostri picchiano più forte (e lasciano più monete ed esperienza). */
  nightBoost = 1;
  atkOf(u: Unit) {
    return u.atk * (1 + this.buffSum(u, 'atk')) * (u.team === 'mostri' ? this.nightBoost : 1);
  }
  private speedOf(u: Unit) {
    let s = u.spd * (1 + this.buffSum(u, 'spd'));
    if (u.slow > 0) s *= 1 - u.slowAmt;
    if (u.channel?.kind === 'lame') s *= 1.3;
    return s;
  }
  private drOf(u: Unit) {
    let dr = this.buffSum(u, 'dr');
    const p = this.passive(u);
    if (p === 'pelle-dura') dr += 0.1;
    if (p === 'scaglie') dr += 0.15;
    if (p === 'corteccia') dr += 0.12;
    if (p === 'abisso') dr += 0.15;
    if (p === 'miraggio') dr += 0.08;
    if (u.trait === 'corazzato') dr += ARMOR_DR;
    return Math.min(0.85, dr);
  }

  // ───────────────────────── danni e cure ─────────────────────────

  damage(src: Unit | null, tgt: Unit, base: number, opts: { canCrit?: boolean; fromHit?: boolean; color?: string; dot?: boolean; poise?: number; chain?: boolean } = {}): number {
    if (tgt.dead || base <= 0) return 0;
    if (tgt.kind === 'eroe' && this.riparoT > 0) return 0;
    if ((tgt.entra ?? 0) > 0) {
      // il boss sta entrando in scena: finché tutti guardano niente lo tocca; il colpo di chi ha saltato la scena la chiude
      const gioca = (h: Unit | undefined) => !!h && !h.dead && !(h.pteam && this.sheltered.has(h.pteam));
      if (this.riparoT > 0 || opts.dot || !(gioca(this.hero) || gioca(this.p2?.hero))) return 0;
      tgt.entra = 0;
    }
    // in due: chi è in un menu (pausa, dialogo, bottega) resta al riparo finché non torna a giocare
    if (tgt.kind === 'eroe' && tgt.pteam && this.sheltered.has(tgt.pteam)) return 0;
    // terra amica: dentro il villaggio e gli avamposti i nemici non fanno danno, e da lì non si colpisce fuori
    if (this.open && (src ? src.team === 'mostri' && !this.sicura(src.x, src.z) && this.protetto(tgt) : tgt.team === 'eroi' && !!avampostoAt(this.d, tgt.x, tgt.z))) return 0;
    if (this.open && src && this.daDentro(src, tgt)) return 0;
    if (tgt.kind === 'eroe') tgt.colpitoT = this.time;
    // capriola: per un attimo nessun colpo lo tocca; schivare all'ultimo prepara un contrattacco
    if ((tgt.ifr ?? 0) > 0 && !opts.dot && (!src || src.team !== tgt.team)) {
      if (tgt.immuneT <= 0) {
        tgt.immuneT = 0.35;
        const perfect = (tgt.riposte ?? 0) <= 0 && tgt.kind === 'eroe';
        this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: perfect ? 'Schivata perfetta!' : 'Schivato!', color: '#bfe8ff' });
        if (perfect) {
          tgt.riposte = 1.4;
          this.events.push({ k: 'rallenta', t: 0.35 });
        }
      }
      return 0;
    }
    if (tgt.kind === 'compagno' && petResting(tgt)) return 0;
    // mentre carica un colpo l'eroe è intoccabile
    if (tgt.cast) {
      if (tgt.immuneT <= 0) {
        tgt.immuneT = 0.5;
        this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Immune', color: '#fff1a8' });
        this.events.push({ k: 'immune', id: tgt.id, x: tgt.x, z: tgt.z, color: tgt.cast.color });
      }
      return 0;
    }
    // guardia alzata: un colpo preso appena alzata la guardia si annulla e stordisce chi l'ha dato,
    // altrimenti la guardia ne assorbe gran parte
    if (tgt.kind === 'eroe' && tgt.guard > 0 && src && src.team !== tgt.team) {
      const dx = src.x - tgt.x;
      const dz = src.z - tgt.z;
      const l = Math.hypot(dx, dz) || 1;
      tgt.face = Math.atan2(dx, dz);
      if (tgt.parryT > 0) {
        tgt.parryT = 0;
        this.stun(src, 1.5);
        this.push(tgt, src, 1.1);
        // la parata perfetta rompe l'equilibrio di chi colpisce e prepara il contrattacco
        tgt.riposte = 1.4;
        if (src.poiseMax) this.breakPoise(src, src.poiseMax * (src.boss ? 0.45 : 0.75));
        this.events.push({ k: 'rallenta', t: 0.4 });
        const slot = this.slotOf(tgt);
        if (slot) slot.ult = Math.min(ULT_MAX, slot.ult + 12);
        this.talentParry(tgt);
        this.events.push({ k: 'parata', id: tgt.id, x: tgt.x, z: tgt.z, fx: dx / l, fz: dz / l, perfect: true });
        this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Parata perfetta!', color: '#ffe28a' });
        this.events.push({ k: 'suono', s: 'colpo-critico' });
        return 0;
      }
      base *= 0.3;
      if (tgt.blockT <= 0) {
        tgt.blockT = 0.25;
        this.events.push({ k: 'parata', id: tgt.id, x: tgt.x, z: tgt.z, fx: dx / l, fz: dz / l, perfect: false });
      }
    }
    if (tgt.kind === 'eroe' && tgt.blockT <= 0 && this.passive(tgt) === 'riparo') {
      tgt.blockT = 6;
      this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Bloccato!', color: '#cfe3ff' });
      return 0;
    }
    base *= 1 + this.talentExecute(src, tgt);
    const def = tgt.def * (1 + this.buffSum(tgt, 'def'));
    let dmg = (base * DEF_K) / (DEF_K + def);
    dmg *= this.rng.range(0.9, 1.1);
    let crit = false;
    if (src && opts.canCrit !== false) {
      let chance = src.crit + this.buffSum(src, 'crit');
      if (this.passive(src) === 'furtivo' && tgt.hp >= tgt.maxHp) chance = 1;
      if (this.rng.chance(chance)) {
        crit = true;
        dmg *= 1.75;
      }
    }
    dmg *= 1 - this.drOf(tgt);
    if (tgt.freeze > 0) dmg *= 1.15;
    // barcolla: colpi doppi finché non si riprende
    if ((tgt.stagger ?? 0) > 0) dmg *= 2;
    // contrattacco dopo una parata o una schivata perfetta: il colpo dopo vale più del doppio
    if (src && src.kind === 'eroe' && opts.fromHit && (src.riposte ?? 0) > 0 && tgt.team !== src.team) {
      src.riposte = 0;
      dmg *= 2.2;
      crit = true;
      this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Contrattacco!', color: '#ffd166' });
      if (tgt.poiseMax) this.breakPoise(tgt, tgt.poiseMax * (tgt.boss ? 0.5 : 1));
    }
    dmg = Math.max(1, Math.round(dmg));
    if (tgt.shield > 0) {
      const absorbed = Math.min(tgt.shield, dmg);
      tgt.shield -= absorbed;
      dmg -= absorbed;
      if (dmg <= 0) {
        this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Scudo', color: '#ffe28a' });
        return 0;
      }
    }
    if (this.duel && src && this.duelFoe(tgt, src)) {
      dmg = this.duelHit(src, tgt, dmg);
      if (dmg <= 0) return 0;
    }
    tgt.hp -= dmg;
    tgt.hitFlash = 0.15;
    // campione sanguinario: ogni colpo che dà lo cura
    if (src && src.trait === 'vampiro' && !src.dead && src.team !== tgt.team && !opts.dot) this.heal(src, dmg * VAMP_LEECH, false);
    // gli eroi consumano l'equilibrio dei mostri: più il colpo è pesante, più li sbilancia
    if (src && src.team === 'eroi' && tgt.team === 'mostri' && tgt.poiseMax && !opts.dot && tgt.hp > 0) {
      const k = opts.poise ?? (opts.fromHit ? (src.combo === 3 ? 2 : 1.2) : 0.8);
      this.breakPoise(tgt, dmg * k);
    }
    if (!tgt.awake && tgt.team === 'mostri') this.wake(tgt);
    this.events.push({ k: 'danno', x: tgt.x, z: tgt.z, amount: dmg, crit, team: tgt.team });
    this.events.push({ k: 'impatto', x: tgt.x, z: tgt.z, color: opts.color ?? (tgt.team === 'eroi' ? '#ff4a4a' : crit ? '#fff1a8' : '#ffd8a0'), big: crit || dmg > tgt.maxHp * 0.25 });
    if (crit) this.events.push({ k: 'suono', s: 'colpo-critico' });
    if (src && src.kind === 'eroe' && opts.fromHit && tgt.team === 'mostri') {
      const l = Math.hypot(tgt.x - src.x, tgt.z - src.z) || 1;
      const power = src.combo === 3 ? 3 : crit ? 2 : 1;
      this.events.push({ k: 'colpo', id: tgt.id, x: tgt.x, z: tgt.z, dx: (tgt.x - src.x) / l, dz: (tgt.z - src.z) / l, power, color: opts.color ?? (crit ? '#fff1a8' : '#ffe6b8') });
    }

    if (src && src.kind === 'eroe' && opts.fromHit && !tgt.dead) {
      const arma = this.slotOf(src)?.arma;
      if (arma?.burn) this.burnU(tgt, 3, this.atkOf(src) * 0.25);
      if (arma?.slow) this.slowU(tgt, 1.6, arma.slow);
      if (arma?.dono && tgt.team === 'mostri') this.donoHit(src, tgt, arma.dono, dmg);
    }
    if (src && src.team === 'eroi') {
      const ls = this.buffSum(src, 'lifesteal') + (this.passive(src) === 'vampira' ? 0.1 : 0);
      if (ls > 0 && src.kind === 'eroe') this.heal(src, dmg * ls, false);
      if (src.kind === 'eroe') {
        const slot = this.slotOf(src);
        slot.ult = Math.min(ULT_MAX, slot.ult + (dmg / Math.max(1, src.atk)) * 6.5);
      }
    }
    if (tgt.kind === 'eroe') {
      const slot = this.slotOf(tgt);
      slot.ult = Math.min(ULT_MAX, slot.ult + (dmg / tgt.maxHp) * 70);
      this.events.push({ k: 'suono', s: 'ferito' });
      if (!opts.dot) rideHit(this, tgt, dmg, src);
      this.events.push({ k: 'scuoti', amount: Math.min(0.35, 0.08 + (dmg / tgt.maxHp) * 2) });
    }
    // elemento dell'arma forgiata: sugli attacchi base e sulle abilità (non sui danni nel tempo)
    if (src && src.kind === 'eroe' && tgt.team === 'mostri' && !opts.dot && !opts.chain) {
      const f = this.slotOf(src)?.arma?.forge;
      if (f?.el) this.elementHit(src, tgt, f.el, f.lv, dmg, !!opts.fromHit);
    }
    this.talentHit(src, tgt, dmg, opts);
    if (tgt.hp <= 0) this.kill(tgt, src);
    return dmg;
  }

  /** colpi a segno di ogni eroe con un'arma degli avamposti: ogni DONO_COLPI scatta il suo dono */
  private donoN = new Map<number, number>();

  private donoHit(src: Unit, tgt: Unit, dono: DonoId, dmg: number) {
    const n = (this.donoN.get(src.id) ?? 0) + 1;
    this.donoN.set(src.id, n % DONO_COLPI);
    if (n < DONO_COLPI) return;
    const atk = this.atkOf(src);
    const color = DONI[dono].color;
    const vicini = (r: number) => this.units.filter((o) => o !== tgt && o.team === 'mostri' && !o.dead && Math.hypot(o.x - tgt.x, o.z - tgt.z) < r);
    const colpo = (o: Unit, k: number) => this.damage(src, o, atk * k, { canCrit: false, chain: true, color });
    const buff = (b: Buff) => {
      const i = src.buffs.findIndex((x) => x.id === b.id);
      if (i >= 0) src.buffs[i] = b;
      else src.buffs.push(b);
    };
    let r = 0.9;
    switch (dono) {
      case 'mietitura':
        r = 2;
        for (const o of vicini(r)) colpo(o, 0.4);
        break;
      case 'radici':
        this.slowU(tgt, 1.1, tgt.boss ? 0.3 : 0.95);
        break;
      case 'fatuo': {
        const due = vicini(3.4).sort((a, b) => Math.hypot(a.x - tgt.x, a.z - tgt.z) - Math.hypot(b.x - tgt.x, b.z - tgt.z)).slice(0, 2);
        for (const o of due) {
          this.events.push({ k: 'boom', x: o.x, z: o.z, r: 0.7, color });
          colpo(o, 0.45);
        }
        break;
      }
      case 'veglia':
        this.heal(src, src.maxHp * 0.02, false);
        break;
      case 'brace':
        r = 1.7;
        for (const o of [tgt, ...vicini(r)]) this.burnU(o, 2.5, atk * 0.16);
        break;
      case 'miraggio':
        buff({ id: 'dono', t: 3, spd: 0.12, rate: 0.1 });
        break;
      case 'gelata':
        this.freezeU(tgt, 0.7);
        break;
      case 'spore':
        r = 1.8;
        for (const o of [tgt, ...vicini(r)]) {
          const had = (o.poison ?? 0) > 0 ? (o.poisonDps ?? 0) : 0;
          o.poison = 3;
          o.poisonDps = Math.min(atk * 0.3, had + atk * 0.1);
        }
        break;
      case 'marea':
        r = 1.8;
        for (const o of [tgt, ...vicini(r)]) {
          this.push(src, o, 0.7);
          this.slowU(o, 1.5, 0.3);
        }
        break;
      case 'guardia':
        src.shield = Math.max(src.shield, src.maxHp * 0.05);
        buff({ id: 'dono', t: 4, shield: true });
        break;
      case 'corrente': {
        const nd = this.needsOf(src.pteam);
        nd.sta = Math.min(STA_MAX, nd.sta + STA_MAX * 0.12);
        break;
      }
      case 'schegge':
        if (!tgt.dead && tgt.hp > 0) this.damage(src, tgt, dmg * 0.5, { canCrit: false, chain: true, color });
        break;
    }
    const su = dono === 'veglia' || dono === 'miraggio' || dono === 'guardia' || dono === 'corrente' ? src : tgt;
    this.events.push({ k: 'boom', x: su.x, z: su.z, r, color });
  }

  /** ultimo effetto d'elemento mostrato su ogni bersaglio e ultimo rimbalzo di saetta di ogni eroe */
  private elFxT = new Map<number, number>();
  private elChainT = new Map<number, number>();

  private elementHit(src: Unit, tgt: Unit, el: Elem, lv: number, dmg: number, fromHit: boolean) {
    const atk = this.atkOf(src);
    const alive = tgt.hp > 0;
    const finale = fromHit && src.combo === 3;
    if (this.elFxT.size > 256) this.elFxT.clear();
    let show = fromHit || this.time - (this.elFxT.get(tgt.id) ?? -9) > 0.3;
    if (el === 'fuoco') {
      if (alive) this.burnU(tgt, 3, atk * (0.18 + 0.03 * lv));
    } else if (el === 'ghiaccio') {
      if (alive) {
        this.slowU(tgt, 2, Math.min(0.55, 0.25 + 0.03 * lv));
        if (finale) this.freezeU(tgt, 0.5 + 0.05 * lv);
      }
    } else if (el === 'veleno') {
      if (alive) {
        const had = (tgt.poison ?? 0) > 0 ? (tgt.poisonDps ?? 0) : 0;
        tgt.poison = 4;
        tgt.poisonDps = Math.min(atk * 0.5, had + atk * (0.06 + 0.015 * lv));
      }
    } else {
      // saetta: rimbalza su altri due nemici vicini (al massimo una volta ogni 0,35 s per eroe)
      const ready = this.time - (this.elChainT.get(src.id) ?? -9) > 0.35;
      if (ready && (finale || this.rng.next() < (fromHit ? 0.3 + 0.05 * lv : 0.15))) {
        this.elChainT.set(src.id, this.time);
        if (this.elChainT.size > 64) this.elChainT.clear();
        const pts: [number, number][] = [[tgt.x, tgt.z]];
        let from = tgt;
        const hit = new Set<number>([tgt.id]);
        for (let k = 0; k < 2; k++) {
          let best: Unit | null = null;
          let bd = 3.2;
          for (const o of this.units) {
            if (o.team !== 'mostri' || o.dead || hit.has(o.id)) continue;
            const d = Math.hypot(o.x - from.x, o.z - from.z);
            if (d < bd) ((bd = d), (best = o));
          }
          if (!best) break;
          hit.add(best.id);
          pts.push([best.x, best.z]);
          this.damage(src, best, dmg * (0.3 + 0.04 * lv), { canCrit: false, chain: true, color: '#ffe14a' });
          from = best;
        }
        if (pts.length > 1) {
          this.events.push({ k: 'elemento', el, x: tgt.x, z: tgt.z, big: true, pts });
          show = false;
        }
      }
    }
    if (show) {
      this.elFxT.set(tgt.id, this.time);
      this.events.push({ k: 'elemento', el, x: tgt.x, z: tgt.z, big: finale });
    }
  }

  heal(u: Unit, amount: number, show = true) {
    if (u.dead) return;
    const before = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + amount);
    const got = Math.round(u.hp - before);
    if (show && got > 0) this.events.push({ k: 'danno', x: u.x, z: u.z, amount: got, crit: false, team: u.team, heal: true });
  }

  /** Cura tutta la squadra: l'eroe in campo e quelli in panchina (non i caduti). */
  private healTeam(frac: number) {
    this.team.forEach((s, i) => {
      if (!s.alive) return;
      if (i === this.active) this.heal(this.hero, this.hero.maxHp * frac);
      else s.hp = Math.min(s.stats.hp, s.hp + s.stats.hp * frac);
    });
  }

  /** Toglie equilibrio a un mostro; a zero barcolla: fermo, colpi doppi, e si può giustiziare. */
  private breakPoise(u: Unit, amount: number) {
    if (!u.poiseMax || (u.stagger ?? 0) > 0 || u.dead) return;
    u.poise = (u.poise ?? u.poiseMax) - amount;
    u.poiseWait = 2.6;
    if (u.poise > 0) return;
    u.poise = 0;
    u.stagger = u.boss ? 2.4 : 2.8;
    u.stun = Math.max(u.stun, u.stagger);
    if (u.state !== 'idle') u.state = 'idle';
    this.events.push({ k: 'barcolla', id: u.id, x: u.x, z: u.z });
    this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Barcolla!', color: '#ffb347' });
    this.events.push({ k: 'suono', s: 'barcolla' });
  }

  /** Il mostro barcollante più vicino che l'eroe può giustiziare (o null). */
  executionTarget(h: Unit = this.hero): Unit | null {
    if (h.dead) return null;
    let best: Unit | null = null;
    let bd = Infinity;
    for (const u of this.units) {
      if (u.dead || u.team === h.team || !((u.stagger ?? 0) > 0)) continue;
      const d = dist(u.x, u.z, h.x, h.z) - u.r - h.r;
      if (d < 1.5 && d < bd) {
        bd = d;
        best = u;
      }
    }
    return best;
  }

  /** Esecuzione: l'eroe balza sul mostro che barcolla e lo finisce (ai boss toglie un bel pezzo). */
  private execute(h: Unit, f: Unit) {
    const dx = f.x - h.x;
    const dz = f.z - h.z;
    const l = Math.hypot(dx, dz) || 1;
    h.face = Math.atan2(dx, dz);
    const gap = Math.max(0, l - f.r - h.r - 0.2);
    if (gap > 0) this.move(h, (dx / l) * gap, (dz / l) * gap);
    h.atkAnim = 0;
    h.combo = 3;
    h.attackCd = 0.55;
    const atk = this.atkOf(h);
    f.stagger = 0;
    const base = f.boss ? atk * 7 : f.hp * 4 + atk * 4;
    this.events.push({ k: 'esecuzione', id: f.id, x: h.x, z: h.z, tx: f.x, tz: f.z });
    this.events.push({ k: 'testo', x: f.x, z: f.z, text: 'Esecuzione!', color: '#ff6b4a' });
    this.events.push({ k: 'suono', s: 'esecuzione' });
    this.events.push({ k: 'scuoti', amount: 0.55 });
    this.events.push({ k: 'rallenta', t: 0.45 });
    this.damage(h, f, base, { canCrit: false, fromHit: true, poise: 0 });
    f.stun = Math.min(f.stun, 0.4);
    this.heal(h, h.maxHp * 0.08, true);
    const slot = this.slotOf(h);
    if (slot) slot.ult = Math.min(ULT_MAX, slot.ult + 15);
  }

  /** Capriola: scatto rapido nella direzione del joystick (o all'indietro), intoccabile per un attimo. */
  private startRoll(h: Unit) {
    const n = this.needs;
    const free = n.boosts.some((b) => b.staFree);
    if (!free && (n.exhausted || n.sta < DODGE_STA)) {
      if (h.immuneT <= 0) {
        h.immuneT = 0.6;
        this.events.push({ k: 'testo', x: h.x, z: h.z, text: 'Senza fiato', color: '#c8d0d8' });
      }
      return;
    }
    if (!free) {
      n.sta = Math.max(0, n.sta - DODGE_STA);
      n.staWait = 0.9;
    }
    const ml = Math.hypot(this.input.mx, this.input.mz);
    const fx = ml > 0.1 ? this.input.mx / ml : -Math.sin(h.face);
    const fz = ml > 0.1 ? this.input.mz / ml : -Math.cos(h.face);
    const max = 0.38;
    h.roll = { vx: (fx * DODGE_DIST) / max, vz: (fz * DODGE_DIST) / max, t: 0, max };
    if (ml > 0.1) h.face = Math.atan2(fx, fz);
    h.ifr = 0.34;
    h.dodgeCd = 0.55;
    h.guard = 0;
    h.parryT = 0;
    this.attackBuf = 0;
    this.events.push({ k: 'capriola', id: h.id, x: h.x, z: h.z, fx, fz });
    this.events.push({ k: 'suono', s: 'capriola' });
  }

  private stun(u: Unit, t: number) {
    if (u.cast || (u.team === 'eroi' && this.open && avampostoAt(this.d, u.x, u.z))) return;
    if (u.boss) t *= 0.4;
    if (this.passive(u) === 'massiccio') return;
    u.stun = Math.max(u.stun, t);
    if (u.state === 'carica' || u.state === 'carica-mira') u.state = 'idle';
  }
  private freezeU(u: Unit, t: number) {
    if (u.cast || (u.team === 'eroi' && this.open && avampostoAt(this.d, u.x, u.z))) return;
    if (u.boss) t *= 0.4;
    u.freeze = Math.max(u.freeze, t);
  }
  private slowU(u: Unit, t: number, amt: number) {
    if (u.cast || (u.team === 'eroi' && this.open && avampostoAt(this.d, u.x, u.z))) return;
    u.slow = Math.max(u.slow, t);
    u.slowAmt = Math.max(u.slow > 0 ? u.slowAmt : 0, amt);
  }
  private burnU(u: Unit, t: number, dps: number) {
    if (u.cast || (u.team === 'eroi' && this.open && avampostoAt(this.d, u.x, u.z))) return;
    if (this.passive(u) === 'scaglie') return;
    u.burn = Math.max(u.burn, t);
    u.burnDps = Math.max(u.burnDps, dps);
  }
  private push(src: { x: number; z: number }, u: Unit, amount: number) {
    if (u.boss || this.passive(u) === 'massiccio') amount *= u.boss ? 0.2 : 0;
    const dx = u.x - src.x;
    const dz = u.z - src.z;
    const l = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < 6; i++) this.move(u, ((dx / l) * amount) / 6, ((dz / l) * amount) / 6);
  }

  wake(u: Unit) {
    if (u.awake) return;
    u.awake = true;
    u.returning = 0;
    if (u.boss) {
      u.wokeAt = this.time;
      const secs = u.entrato ? 0 : (World.durataEntrata?.(u.defId) ?? 0);
      u.entrato = true;
      if (secs > 0) {
        u.entra = secs;
        this.riparoT = 0.8;
        this.events.push({ k: 'entrata', id: u.id, x: u.x, z: u.z, secs });
        for (const o of this.units) if (o.team === 'mostri' && !o.awake && !o.boss && dist(o.x, o.z, u.x, u.z) < 5) o.awake = true;
        return;
      }
      this.events.push({ k: 'suono', s: 'boss' });
      this.events.push({ k: 'scuoti', amount: 0.4 + (u.rank ?? 0) * 0.06 });
      if (u.rank) this.events.push({ k: 'boom', x: u.x, z: u.z, r: 3 + u.rank * 0.4, color: ENEMY_BY_ID[u.defId]?.accent ?? '#ff4040' });
    } else if (u.elite && u.trait) {
      // il campione si annuncia: un ruggito e una vampata del colore del suo tratto
      this.events.push({ k: 'suono', s: 'maledizione' });
      this.events.push({ k: 'scuoti', amount: 0.2 });
      this.events.push({ k: 'boom', x: u.x, z: u.z, r: 1.6 * u.scale, color: TRAITS[u.trait].color });
    }
    for (const o of this.units) {
      if (o.team === 'mostri' && !o.awake && !o.boss && dist(o.x, o.z, u.x, u.z) < 5) o.awake = true;
    }
  }

  kill(u: Unit, src: Unit | null) {
    if (u.dead) return;
    if (u.kind === 'compagno') return petDown(this, u);
    // l'ha battuto l'altro giocatore: passive, monete ed evocati sono i suoi
    if (u.team === 'mostri' && src?.kind === 'eroe' && src.pteam && this.p2 && src.pteam === this.p2.team) return this.asOwner(src, () => this.kill(u, src));
    u.dead = true;
    u.hp = 0;
    const color = u.team === 'mostri' ? ENEMY_BY_ID[u.defId]?.color ?? '#fff' : '#9fe7ff';
    this.events.push({ k: 'morte', id: u.id, x: u.x, z: u.z, color, boss: u.boss });
    if (ERRANTE_BY_ID[u.defId]) this.events.push({ k: 'gigante', what: 'caduta', chi: u.defId, id: u.id, x: u.x, z: u.z, ph: 3 });

    if (u.kind === 'eroe') {
      this.asOwner(u, () => {
        const slot = this.slotOf(u);
        if (slot.def.passive.id === 'fede' && !slot.faithUsed) {
          slot.faithUsed = true;
          u.dead = false;
          u.hp = u.maxHp * 0.4;
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Fede!', color: '#fff1a8' });
          this.events.push({ k: 'boom', x: u.x, z: u.z, r: 2, color: '#fff1a8' });
          return;
        }
        slot.alive = false;
        slot.hp = 0;
        this.events.push({ k: 'caduto', slot: u.slot });
        const next = this.team.findIndex((s) => s.alive);
        if (next >= 0) this.doSwap(next, true);
        else if (this.flipped) this.p2Respawn = 8;
        else this.state = 'sconfitta';
      });
      return;
    }
    if (u.team !== 'mostri') return;

    const ospite = this.flipped ? this.p2!.hero : this.hero;
    if (!this.p2 || (!this.hostVia && dist(ospite.x, ospite.z, u.x, u.z) < INSIEME)) this.kills += 1;
    this.events.push({ k: 'suono', s: 'morte-mostro' });
    const def = ENEMY_BY_ID[u.defId];
    const region: RegionId = isOverworld(this.d) ? regionOf(this.d, u.x, u.z) : (this.regionHint ?? 'prati');
    this.events.push({ k: 'uccisione', defId: u.defId, region, x: u.x, z: u.z, xp: Math.round((u.small ? Math.ceil(enemyXp(def.hp, def.atk, u.tier) * 0.3) : enemyXp(def.hp, def.atk, u.tier, u.boss)) * (this.nightBoost > 1 ? 1.25 : 1)), boss: u.boss, elite: u.elite || undefined, tier: u.tier, rank: u.rank || undefined, secs: u.boss && u.wokeAt !== undefined ? Math.round(this.time - u.wokeAt) : undefined, trait: u.trait, ename: u.ename, wanted: u.wanted });
    // Monete
    let value = Math.round(u.coins * (this.nightBoost > 1 ? 1.3 : 1));
    if (this.passive(this.hero) === 'furtivo') value = Math.round(value * 1.3);
    const n = Math.min(value, u.boss ? 14 : 4);
    for (let i = 0; i < n; i++) {
      const ang = this.rng.range(0, Math.PI * 2);
      const rr = this.rng.range(0.2, u.boss ? 2 : 0.8);
      this.pickups.push({
        id: this.nextId++,
        kind: 'moneta',
        x: u.x + Math.cos(ang) * rr,
        z: u.z + Math.sin(ang) * rr,
        value: Math.floor(value / n) + (i < value % n ? 1 : 0),
        t: 0,
        open: false,
      });
    }
    if (u.elite || (!u.small && this.rng.chance(0.03))) {
      this.pickups.push({ id: this.nextId++, kind: 'pozione', x: u.x + 0.4, z: u.z, value: 1, t: 0, open: false });
    }
    if (u.elite) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.pickups.push({ id: this.nextId++, kind: 'moneta', x: u.x + Math.cos(a) * 1.1, z: u.z + Math.sin(a) * 1.1, value: 3 + this.floor, t: -0.3, open: false });
      }
      this.events.push({ k: 'testo', x: u.x, z: u.z, text: u.trait === 'esplosivo' ? 'Sta per esplodere! Via!' : u.ename ? `Hai abbattuto ${u.ename}!` : this.open ? 'Campione abbattuto!' : 'Maledizione spezzata!', color: u.trait ? TRAITS[u.trait].color : '#c77dff' });
      // il campione ardente esplode: il terreno si gonfia di brace, poi scoppia
      if (u.trait === 'esplosivo') {
        this.addZone({ kind: 'esplosione', x: u.x, z: u.z, r: 2.3 * Math.min(1.3, u.scale), delay: 1.1, t: 0.05, dmg: this.atkOf(u) * 1.7, stun: 0.4, once: true, color: TRAITS.esplosivo.color, style: 'fuoco' }, 'mostri');
      }
    }
    const foodChance = (this.passive(this.hero) === 'spuntino' ? 0.18 : 0.08) * (u.small ? 0.5 : 1);
    if (this.rng.chance(foodChance)) {
      this.pickups.push({ id: this.nextId++, kind: 'cibo', x: u.x, z: u.z, value: 0.14, t: 0, open: false });
    }
    // Passive ed effetti dell'eroe
    if (this.passive(this.hero) === 'anima') this.heal(this.hero, this.hero.maxHp * 0.03);
    if (this.hasBuff(this.hero, (b) => b.id === 'esercito') && !u.boss) this.summon('scheletro', u.x, u.z, 12);
    // Melma che si divide
    if (def.ai === 'melma' && !u.small) {
      for (let i = 0; i < 2; i++) {
        const m = this.spawnEnemy(def, u.x + (i ? 0.3 : -0.3), u.z, floorScale(u.tier), true, u.tier);
        m.awake = true;
        m.homeX = u.homeX;
        m.homeZ = u.homeZ;
        m.coins = 1;
      }
    }
    if (u.boss) {
      this.bossDefeated = true;
      this.stairsOpen = true;
      this.events.push({ k: 'scuoti', amount: 0.6 });
      this.events.push({ k: 'boom', x: u.x, z: u.z, r: 4, color: def.accent });
      // i servitori del boss cadono con lui (nel mondo aperto solo quelli vicini)
      for (const o of this.units) if (o.team === 'mostri' && !o.dead && (!this.open || dist(o.x, o.z, u.x, u.z) < 12)) this.kill(o, null);
      // Il boss restituisce la squadra: tutti in piedi.
      const o = this.p2;
      const squadre = [this.team];
      if (o && !o.hero.dead && dist(o.hero.x, o.hero.z, u.x, u.z) < INSIEME) squadre.push(o.team);
      for (const s of squadre.flat()) {
        if (!s.alive) {
          s.alive = true;
          s.hp = s.stats.hp * 0.5;
        }
      }
    }
    void src;
  }

  // ───────────────────────── scambio eroe ─────────────────────────

  doSwap(slot: number, forced = false): boolean {
    if (slot === this.active || slot < 0 || slot >= this.team.length) return false;
    if (!this.team[slot].alive) return false;
    if (!forced && this.swapCd > 0) return false;
    const old = this.hero;
    const oldSlot = this.team[this.active];
    if (!old.dead) oldSlot.hp = old.hp;
    old.dead = true;
    this.units = this.units.filter((u) => u !== old);
    this.active = slot;
    const u = this.spawnHero(slot, old.x, old.z);
    u.face = old.face;
    u.castAnim = 0;
    u.castPose = 'invoca';
    if (oldSlot.alive) carryNave(old, u);
    if (oldSlot.alive) carryMount(old, u);
    this.hero = u;
    this.swapCd = forced ? 0.5 : 1.2;
    this.events.push({ k: 'scambio', slot });
    this.events.push({ k: 'boom', x: u.x, z: u.z, r: 1.2, color: '#ffffff' });
    return true;
  }

  // ───────────────────────── mira ─────────────────────────

  private nearestFoe(x: number, z: number, maxD: number, team: Team, needLos = true): Unit | null {
    let best: Unit | null = null;
    let bd = maxD;
    for (const u of this.units) {
      if (u.dead || (u.team === team && !this.duelFoe(u, this.hero))) continue;
      // chi è al riparo (in un menu, o dentro casa mentre l'amico esplora) non si fa inseguire
      if (u.pteam && this.sheltered.has(u.pteam)) continue;
      const d = dist(x, z, u.x, u.z) - u.r;
      if (d < bd && (!needLos || this.los(x, z, u.x, u.z))) {
        bd = d;
        best = u;
      }
    }
    return best;
  }

  private foesInRadius(x: number, z: number, r: number, team: Team): Unit[] {
    return this.units.filter((u) => !u.dead && (u.team !== team || this.duelFoe(u, this.hero)) && dist(x, z, u.x, u.z) <= r + u.r);
  }

  // ───────────────────────── duello amichevole (solo in due) ─────────────────────────

  /** In duello l'eroe dell'altro giocatore conta come avversario (solo per i colpi degli eroi). */
  private duelFoe(u: Unit, attacker: Unit | null): boolean {
    const d = this.duel;
    if (!d || d.phase !== 'via' || !attacker || attacker.kind !== 'eroe' || u.kind !== 'eroe' || u === attacker) return false;
    return !!u.pteam && !!attacker.pteam && u.pteam !== attacker.pteam;
  }

  /** Sfida l'amico: serve essere in due e vicini. Restituisce il motivo se non si può. */
  startDuel(): string | null {
    if (!this.p2) return 'Serve un amico nella partita';
    if (this.duel && this.duel.phase !== 'fine') return 'C’è già un duello in corso';
    const a = this.hero;
    const b = this.p2.hero;
    if (a.dead || b.dead) return 'Uno dei due eroi è a terra';
    if (dist(a.x, a.z, b.x, b.z) > 10) return 'Avvicinatevi per sfidarvi';
    this.duel = { round: 1, score: [0, 0], phase: 'conta', t: 3.2, said: 4 };
    this.events.push({ k: 'testo', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, text: 'Duello! Round 1', color: '#ffd166' });
    this.events.push({ k: 'suono', s: 'campana' });
    return null;
  }

  stopDuel() {
    if (!this.duel) return;
    this.duel = null;
  }

  private duelTick(dt: number) {
    const d = this.duel;
    if (!d) return;
    if (!this.p2) {
      this.duel = null;
      return;
    }
    const a = this.hero;
    const b = this.p2.hero;
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;
    d.t -= dt;
    if (d.phase === 'conta') {
      const n = Math.ceil(d.t);
      if (n < d.said && n >= 1) {
        d.said = n;
        this.events.push({ k: 'testo', x: mx, z: mz, text: String(n), color: '#ffe28a' });
        this.events.push({ k: 'suono', s: 'freccette' });
      }
      if (d.t <= 0) {
        d.phase = 'via';
        this.events.push({ k: 'testo', x: mx, z: mz, text: 'Via!', color: '#ff6b4a' });
        this.events.push({ k: 'suono', s: 'ruggito' });
      }
    } else if (d.phase === 'via') {
      // troppo lontani: il duello finisce senza vincitori
      if (dist(a.x, a.z, b.x, b.z) > 22 || a.dead || b.dead) {
        this.events.push({ k: 'testo', x: mx, z: mz, text: 'Duello interrotto', color: '#c8d0d8' });
        this.duel = null;
      }
    } else if (d.phase === 'pausa' && d.t <= 0) {
      d.round++;
      d.phase = 'conta';
      d.t = 3.2;
      d.said = 4;
      this.events.push({ k: 'testo', x: mx, z: mz, text: `Round ${d.round}`, color: '#ffd166' });
    } else if (d.phase === 'fine' && d.t <= 0) {
      this.duel = null;
    }
  }

  /** Un colpo di duello: danni ridotti, e chi scende sotto un ottavo di vita perde il round. */
  private duelHit(src: Unit, tgt: Unit, dmg: number): number {
    const d = this.duel!;
    dmg = Math.max(1, Math.round(dmg * 0.35));
    if (tgt.hp - dmg > tgt.maxHp * 0.125) return dmg;
    // round finito: si torna in salute e ci si allontana un poco
    const hostTeam = this.flipped ? this.p2!.team : this.team;
    const hostWon = src.pteam === hostTeam;
    d.score[hostWon ? 0 : 1]++;
    tgt.hp = tgt.maxHp;
    src.hp = src.maxHp;
    this.push(src, tgt, 2);
    const done = d.score[0] >= 2 || d.score[1] >= 2;
    const name = this.slotOf(src)?.def.name ?? 'Eroe';
    this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: done ? `${name} vince il duello! ${d.score[0]}–${d.score[1]}` : `Round a ${name} · ${d.score[0]}–${d.score[1]}`, color: '#ffd166' });
    this.events.push({ k: 'suono', s: done ? 'campana' : 'colpo-critico' });
    this.events.push({ k: 'rallenta', t: 0.5 });
    d.phase = done ? 'fine' : 'pausa';
    d.t = done ? 2.5 : 2.2;
    return 0;
  }

  /** Direzione di mira: nemico più vicino, altrimenti dove si cammina, altrimenti davanti. */
  private aimDir(maxD = 9): { x: number; z: number; target: Unit | null } {
    const h = this.hero;
    const t = this.nearestFoe(h.x, h.z, maxD, 'eroi');
    if (t) {
      const dx = t.x - h.x;
      const dz = t.z - h.z;
      const l = Math.hypot(dx, dz) || 1;
      // senza mira automatica il colpo va dove guardi: il nemico conta solo se è davanti
      if (this.autoAim || (dx / l) * this.aim.x + (dz / l) * this.aim.z > 0.55) return { x: dx / l, z: dz / l, target: t };
    }
    return { x: this.aim.x, z: this.aim.z, target: null };
  }

  // ───────────────────────── abilità ─────────────────────────

  private cooldownMul(slot: HeroSlot) {
    const pid = slot.def.passive.id;
    return (pid === 'ingegno' ? 0.75 : pid === 'armonia' ? 0.85 : 1) * (1 - this.run.bonus.cdr) * (1 - (slot.tal?.cdr ?? 0));
  }

  canUseSkill(which: 0 | 1 = 0): boolean {
    const slot = this.team[this.active];
    if (which === 1 && !slot.skill2) return false;
    const cd = which === 1 ? slot.skillCd2 : slot.skillCd;
    return cd <= 0 && this.hero.stun <= 0 && this.hero.freeze <= 0 && !this.hero.dash && !this.hero.leap && !this.hero.cast;
  }

  /** Ricarica totale di un'abilità per questo eroe (per l'interfaccia). */
  skillCooldown(which: 0 | 1 = 0): number {
    const slot = this.team[this.active];
    const ab = which === 1 ? slot.skill2 : slot.skill;
    return ab ? ab.cost * this.cooldownMul(slot) : 0;
  }
  canUseUlt(): boolean {
    const slot = this.team[this.active];
    return slot.ult >= ULT_MAX && this.hero.stun <= 0 && this.hero.freeze <= 0 && !this.hero.dash && !this.hero.leap && !this.hero.cast;
  }

  useSkill(which: 0 | 1 = 0): boolean {
    if (!this.canUseSkill(which)) return false;
    const slot = this.team[this.active];
    const ab = (which === 1 ? slot.skill2 : slot.skill)!;
    if (!this.castable(ab.id)) return false;
    if (which === 1) slot.skillCd2 = ab.cost * this.cooldownMul(slot);
    else slot.skillCd = ab.cost * this.cooldownMul(slot);
    this.startCast(ab.id, which, ab.name, false);
    return true;
  }

  /** Le abilità che hanno bisogno di un bersaglio non partono a vuoto. */
  private castable(id: string): boolean {
    const h = this.hero;
    if (id === 'ombra') {
      const t = this.aimDir().target;
      return !!t && dist(h.x, h.z, t.x, t.z) <= 9;
    }
    if (id === 'lampo') return !!this.nearestFoe(h.x, h.z, 6.5, 'eroi');
    if (id === 'catena') return !!(this.aimDir().target ?? this.nearestFoe(h.x, h.z, 7, 'eroi'));
    return true;
  }

  /** L'eroe si ferma, si gira verso il bersaglio e comincia a caricare. */
  private startCast(id: string, which: 0 | 1 | 2, name: string, ult: boolean) {
    const h = this.hero;
    const c = castOf(id, ult);
    const aim = this.aimDir(ult ? 10 : 9);
    h.face = Math.atan2(aim.x, aim.z);
    h.cast = { id, which, t: 0, max: c.t, pose: c.pose, color: c.color };
    h.moving = false;
    this.events.push({ k: 'preparazione', id: h.id, skill: id, pose: c.pose, t: c.t, color: c.color, ult });
    this.events.push({ k: 'abilita', slot: this.active, ult, name });
    this.events.push({ k: 'suono', s: 'carica' });
  }

  /** Fine della carica: parte l'effetto vero. */
  private releaseCast() {
    const h = this.hero;
    const c = h.cast!;
    h.cast = null;
    h.castPose = c.pose;
    h.castAnim = 0;
    const slot = this.team[this.active];
    this.events.push({ k: 'rilascio', id: h.id, skill: c.id, pose: c.pose, x: h.x, z: h.z, face: h.face, color: c.color, ult: c.which === 2 });
    if (c.which === 2) {
      this.releaseUlt(c.id);
      this.events.push({ k: 'suono', s: 'suprema' });
      return;
    }
    const ok = this.releaseSkill(c.id);
    if (!ok) {
      // il bersaglio è sparito durante la carica: la ricarica torna indietro
      if (c.which === 1) slot.skillCd2 = 0;
      else slot.skillCd = 0;
      return;
    }
    this.events.push({ k: 'suono', s: 'abilita' });
  }

  private releaseSkill(id: string): boolean {
    const h = this.hero;
    const atk = this.atkOf(h);
    const aim = this.aimDir();
    h.face = Math.atan2(aim.x, aim.z);
    let ok = true;
    switch (id) {
      case 'incudine': {
        // l'incudine cade davanti all'eroe: l'esplosione parte da lì
        const cx = h.x + aim.x * 0.9;
        const cz = h.z + aim.z * 0.9;
        for (const f of this.foesInRadius(cx, cz, 2.9, 'eroi')) {
          this.damage(h, f, atk * 1.6, { fromHit: true });
          this.stun(f, 1.2);
          this.push(h, f, 1.1);
        }
        this.events.push({ k: 'incudine', x: cx, z: cz, r: 2.9 });
        this.events.push({ k: 'suono', s: 'esplosione' });
        this.events.push({ k: 'suono', s: 'tonfo' });
        this.events.push({ k: 'scuoti', amount: 0.75 });
        break;
      }
      case 'raffica': {
        for (let i = -2; i <= 2; i++) {
          const a = Math.atan2(aim.x, aim.z) + i * 0.16;
          this.shoot(h, 'freccia', Math.sin(a), Math.cos(a), 15, atk * 0.95, { r: 0.18, life: 0.6 });
        }
        break;
      }
      case 'carica':
        h.dash = { vx: aim.x * 13, vz: aim.z * 13, t: 0.36, dmg: atk * 1.3, push: 2.4, bleed: false, hit: new Set(), kind: 'scudo' };
        break;
      case 'pozione':
        this.healTeam(0.22);
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.8, color: '#7dff9a' });
        break;
      case 'ombra': {
        const t = aim.target;
        if (!t || dist(h.x, h.z, t.x, t.z) > 9) {
          ok = false;
          break;
        }
        const behind = this.freeSpot(t.x + aim.x * (t.r + h.r + 0.15), t.z + aim.z * (t.r + h.r + 0.15), h.r);
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 0.9, color: '#6c63ff' });
        h.x = behind.x;
        h.z = behind.z;
        h.face = Math.atan2(t.x - h.x, t.z - h.z);
        this.damage(h, t, atk * 2.2);
        break;
      }
      case 'tornado':
        this.shoot(h, 'tornado', aim.x, aim.z, 7, atk * 1.3, { r: 0.6, life: 1.5, pierce: true, push: 2.5 });
        break;
      case 'razzo':
        this.shoot(h, 'pugno', aim.x, aim.z, 14, atk * 2.3, { r: 0.35, life: 0.7, stun: 1.5 });
        break;
      case 'lupo':
        this.summon('lupo', h.x + aim.x, h.z + aim.z, 12);
        break;
      case 'torretta':
        this.summon('torretta', h.x + aim.x, h.z + aim.z, 10);
        break;
      case 'benedizione':
        h.shield = h.maxHp * 0.35;
        h.buffs.push({ id: 'benedizione', t: 6, shield: true });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.4, color: '#ffe28a' });
        break;
      case 'squarcio':
        h.dash = { vx: aim.x * 16, vz: aim.z * 16, t: 0.28, dmg: atk * 1.5, push: 0, bleed: true, hit: new Set() };
        break;
      case 'lancia-gelo':
        this.shoot(h, 'gelo', aim.x, aim.z, 13, atk * 1.6, { r: 0.3, life: 0.8, pierce: true, freeze: 1.5 });
        this.events.push({ k: 'suono', s: 'gelo' });
        break;
      case 'lampo': {
        let from = { x: h.x, z: h.z };
        const pts: [number, number][] = [[h.x, h.z]];
        const hit = new Set<number>();
        for (let i = 0; i < 3; i++) {
          const t = this.units
            .filter((u) => !u.dead && u.team === 'mostri' && !hit.has(u.id) && dist(from.x, from.z, u.x, u.z) < 6.5 && this.los(from.x, from.z, u.x, u.z))
            .sort((a, b) => dist(from.x, from.z, a.x, a.z) - dist(from.x, from.z, b.x, b.z))[0];
          if (!t) break;
          hit.add(t.id);
          this.damage(h, t, atk * 1.5);
          pts.push([t.x, t.z]);
          from = { x: t.x, z: t.z };
        }
        if (pts.length === 1) {
          ok = false;
          break;
        }
        const last = this.freeSpot(from.x - aim.x * 0.8, from.z - aim.z * 0.8, h.r);
        h.x = last.x;
        h.z = last.z;
        this.events.push({ k: 'fulmine', pts, color: '#ffe066' });
        this.events.push({ k: 'suono', s: 'fulmine' });
        break;
      }
      case 'padella': {
        this.cone(h, aim, 3.4, Math.PI / 2.4, (f) => {
          this.damage(h, f, atk * 1.35);
          this.burnU(f, 3, atk * 0.25);
        });
        this.events.push({ k: 'boom', x: h.x + aim.x * 1.6, z: h.z + aim.z * 1.6, r: 1.7, color: '#ff7b00' });
        break;
      }
      case 'risveglio':
        this.summon('scheletro', h.x + aim.x + aim.z, h.z + aim.z - aim.x, 14);
        this.summon('scheletro', h.x + aim.x - aim.z, h.z + aim.z + aim.x, 14);
        break;
      case 'stella': {
        const t = aim.target;
        const x = t ? t.x : h.x + aim.x * 4;
        const z = t ? t.z : h.z + aim.z * 4;
        this.addZone({ kind: 'stella', x, z, r: 2.4, delay: 0.6, t: 0.05, dmg: atk * 2.7, once: true, color: '#c8b6ff' });
        break;
      }
      case 'soffio':
        h.channel = { kind: 'soffio', t: 1.5, tick: 0 };
        break;
      default:
        ok = this.useTechnique(id, h, aim, atk);
    }
    return ok;
  }

  /** Le tecniche sbloccabili, comuni a più eroi. */
  private useTechnique(id: string, h: Unit, aim: { x: number; z: number; target: Unit | null }, atk: number): boolean {
    const tx = aim.target ? aim.target.x : h.x + aim.x * 4;
    const tz = aim.target ? aim.target.z : h.z + aim.z * 4;
    const uq = TECH_DEF_BY_ID[id];
    if (uq) return this.useUnique(uq, h, aim, atk, tx, tz);
    switch (id) {
      case 'vortice':
        h.channel = { kind: 'lame', t: 1.2, tick: 0 };
        return true;
      case 'balzo': {
        // salta davvero: parte subito, vola ad arco e schianta il suolo all'atterraggio
        const t = aim.target && dist(h.x, h.z, aim.target.x, aim.target.z) < 7 ? aim.target : null;
        const spot = t ? this.freeSpot(t.x - aim.x * (t.r + h.r), t.z - aim.z * (t.r + h.r), h.r) : { x: h.x, z: h.z };
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 0.8, color: '#cfc6aa' });
        h.leap = { fx: h.x, fz: h.z, tx: spot.x, tz: spot.z, t: 0, max: t ? 0.34 : 0.26, dmg: atk * 1.8 };
        return true;
      }
      case 'nova':
        for (const f of this.foesInRadius(h.x, h.z, 3, 'eroi')) {
          this.damage(h, f, atk * 0.8);
          this.freezeU(f, 1.4);
        }
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 3, color: '#bde0fe' });
        this.events.push({ k: 'suono', s: 'gelo' });
        return true;
      case 'grandine':
        this.addZone({ kind: 'pioggia', x: tx, z: tz, r: 2.3, delay: 0.2, t: 2.5, tick: 0.3, dmg: atk * 0.45, slow: 0.35, color: '#e8e2d0' });
        this.events.push({ k: 'suono', s: 'freccia' });
        return true;
      case 'catena': {
        const first = aim.target ?? this.nearestFoe(h.x, h.z, 7, 'eroi');
        if (!first) return false;
        this.damage(h, first, atk * 1.2);
        this.chain(h, first, 4, atk * 1.2);
        this.events.push({ k: 'suono', s: 'fulmine' });
        return true;
      }
      case 'sanguisuga':
        h.buffs.push({ id: 'patto', t: 5, lifesteal: 0.35, rate: 0.35 });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.3, color: '#c1121f' });
        return true;
      case 'baluardo':
        h.shield = Math.max(h.shield, h.maxHp * 0.4);
        h.buffs.push({ id: 'baluardo', t: 4, dr: 0.35, shield: true });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.4, color: '#cfe3ff' });
        this.events.push({ k: 'suono', s: 'campana' });
        return true;
      case 'miasma':
        this.addZone({ kind: 'pioggia', x: tx, z: tz, r: 2.4, delay: 0.1, t: 4, tick: 0.4, dmg: atk * 0.35, slow: 0.3, color: '#7fd34e' });
        this.events.push({ k: 'suono', s: 'melma' });
        return true;
      case 'dardo-spettrale':
        this.shoot(h, 'stella', aim.x, aim.z, 12, atk * 2.4, { r: 0.45, life: 0.9, pierce: true, color: '#c8b6ff' });
        this.events.push({ k: 'suono', s: 'magia' });
        return true;
      case 'grido':
        for (const f of this.foesInRadius(h.x, h.z, 3, 'eroi')) this.stun(f, 1);
        h.buffs.push({ id: 'grido', t: 6, atk: 0.3 });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 3, color: '#ff8a3d' });
        this.events.push({ k: 'suono', s: 'ruggito' });
        this.events.push({ k: 'scuoti', amount: 0.25 });
        return true;
      case 'meteora':
        this.addZone({ kind: 'esplosione', x: tx, z: tz, r: 2.6, delay: 0.7, t: 0.05, dmg: atk * 3, once: true, color: '#ff6a00' });
        this.addZone({ kind: 'pioggia', x: tx, z: tz, r: 2, delay: 0.75, t: 2.5, tick: 0.5, dmg: atk * 0.25, color: '#ff8a3d' });
        this.events.push({ k: 'suono', s: 'fuoco' });
        return true;
      case 'corona-lame': {
        // dieci lame in cerchio: trapassano tutto, partono dalla stessa posa del vortice
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + h.face;
          this.shoot(h, 'stella', Math.sin(a), Math.cos(a), 13, atk * 1.25, { r: 0.4, life: 0.55, pierce: true, color: '#9fffb0' });
        }
        for (const f of this.foesInRadius(h.x, h.z, 1.6, 'eroi')) this.push(h, f, 1.2);
        this.events.push({ k: 'detonazione', kind: 'lame', x: h.x, z: h.z, r: 3, color: '#9fffb0', team: 'eroi' });
        this.events.push({ k: 'suono', s: 'fendente' });
        this.events.push({ k: 'scuoti', amount: 0.35 });
        return true;
      }
      case 'abbraccio-palude': {
        // tutto ciò che sta nel raggio viene trascinato verso il centro e bloccato
        for (const f of this.foesInRadius(tx, tz, 5, 'eroi')) {
          this.wake(f);
          if (!f.boss) {
            const dx = tx - f.x;
            const dz = tz - f.z;
            const l = Math.hypot(dx, dz) || 1;
            const pull = Math.max(0, l - 0.8);
            for (let i = 0; i < 10; i++) this.move(f, (dx / l) * pull * 0.1, (dz / l) * pull * 0.1);
          }
          this.damage(h, f, atk * 0.9);
          this.stun(f, 1.2);
        }
        this.addZone({ kind: 'pioggia', x: tx, z: tz, r: 2.2, delay: 0.3, t: 3.5, tick: 0.4, dmg: atk * 0.35, slow: 0.4, color: '#5a8a3a' });
        this.events.push({ k: 'detonazione', kind: 'palude', x: tx, z: tz, r: 5, color: '#7fd34e', team: 'eroi' });
        this.events.push({ k: 'suono', s: 'melma' });
        this.events.push({ k: 'scuoti', amount: 0.3 });
        return true;
      }
      case 'mietitura': {
        const foes = this.foesInRadius(h.x, h.z, 4.8, 'eroi');
        if (!foes.length) return false;
        for (const f of foes) {
          this.damage(h, f, atk * 1.5);
          this.events.push({ k: 'fulmine', pts: [[f.x, f.z], [h.x, h.z]], color: '#b98cff' });
        }
        this.healTeam(Math.min(0.2, 0.04 * foes.length));
        this.events.push({ k: 'detonazione', kind: 'anime', x: h.x, z: h.z, r: 4.8, color: '#b98cff', team: 'eroi' });
        this.events.push({ k: 'suono', s: 'ruggito' });
        this.events.push({ k: 'scuoti', amount: 0.4 });
        return true;
      }
      case 'sentiero-lava': {
        // quattro esplosioni in fila, una dopo l'altra, che avanzano verso il nemico
        for (let i = 0; i < 4; i++) {
          const d = 1.6 + i * 1.55;
          const x = h.x + aim.x * d;
          const z = h.z + aim.z * d;
          if (this.solidAt(x, z)) break;
          this.addZone({ kind: 'esplosione', x, z, r: 1.7, delay: 0.08 + i * 0.16, t: 0.05, dmg: atk * 1.35, once: true, color: '#ff5a1a' });
          this.addZone({ kind: 'pioggia', x, z, r: 1.2, delay: 0.1 + i * 0.16, t: 2, tick: 0.5, dmg: atk * 0.2, color: '#ff8a3d' });
        }
        this.events.push({ k: 'suono', s: 'fuoco' });
        return true;
      }
      case 'passo-spettrale': {
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 0.9, color: '#9fe7ff' });
        h.dash = { vx: aim.x * 18, vz: aim.z * 18, t: 0.22, dmg: atk * 0.8, push: 0, bleed: false, hit: new Set() };
        h.buffs.push({ id: 'spettro', t: 3, atk: 0.5 });
        return true;
      }
    }
    return false;
  }

  /** Effetti di una tecnica unica su un nemico colpito. */
  private uniqueHit(h: Unit, f: Unit, m: UniqueHit, dealt = 0) {
    if (m.stun) this.stun(f, m.stun);
    if (m.freeze) this.freezeU(f, m.freeze);
    if (m.burn) this.burnU(f, m.burn, this.atkOf(h) * 0.35);
    if (m.bleed) {
      f.bleed = Math.max(f.bleed, m.bleed);
      f.bleedDps = Math.max(f.bleedDps, this.atkOf(h) * 0.3);
    }
    if (m.slow) this.slowU(f, m.slow, 0.45);
    if (m.push) this.push(h, f, m.push);
    if (m.drain && dealt > 0 && !h.dead) this.heal(h, dealt * m.drain, true);
  }

  /**
   * Le tecniche uniche degli eroi: la forma decide chi viene colpito e come,
   * l'elemento decide gli effetti visivi (evento 'unico').
   */
  private useUnique(u: UniqueDef, h: Unit, aim: { x: number; z: number; target: Unit | null }, atk: number, tx: number, tz: number): boolean {
    const dmg = atk * u.mul;
    const fx = aim.x;
    const fz = aim.z;
    const hitMany = (foes: Unit[]) => {
      for (const f of foes) {
        this.wake(f);
        const got = this.damage(h, f, dmg, { fromHit: true });
        this.uniqueHit(h, f, u, typeof got === 'number' ? got : dmg);
      }
    };
    const ev = (x: number, z: number, extra: Partial<{ tx: number; tz: number; r: number; n: number; t: number }> = {}) =>
      this.events.push({ k: 'unico', id: u.id, shape: u.shape, style: u.style, color: u.color, x, z, tx: extra.tx ?? tx, tz: extra.tz ?? tz, fx, fz, r: extra.r ?? u.r, n: extra.n ?? u.n ?? 0, t: extra.t ?? u.t ?? 0 });
    switch (u.shape) {
      case 'cono': {
        const foes = this.foesInRadius(h.x, h.z, u.r, 'eroi').filter((f) => {
          const dx = f.x - h.x;
          const dz = f.z - h.z;
          const l = Math.hypot(dx, dz) || 1;
          return (dx * fx + dz * fz) / l > 0.5 || l < f.r + h.r + 0.3;
        });
        hitMany(foes);
        ev(h.x, h.z);
        break;
      }
      case 'anello':
        hitMany(this.foesInRadius(h.x, h.z, u.r, 'eroi'));
        ev(h.x, h.z);
        break;
      case 'linea': {
        // la linea si ferma contro i muri
        let len = u.r;
        for (let d = 0.5; d <= u.r; d += 0.25)
          if (this.solidAt(h.x + fx * d, h.z + fz * d)) {
            len = d;
            break;
          }
        const foes = this.units.filter((f) => {
          if (f.dead || f.team === 'eroi') return false;
          const dx = f.x - h.x;
          const dz = f.z - h.z;
          const along = dx * fx + dz * fz;
          const side = Math.abs(dx * fz - dz * fx);
          return along > -0.3 && along < len + f.r && side < 0.75 + f.r;
        });
        hitMany(foes);
        ev(h.x, h.z, { tx: h.x + fx * len, tz: h.z + fz * len, r: len });
        break;
      }
      case 'meteora':
        this.addZone({ kind: 'esplosione', x: tx, z: tz, r: u.r, delay: 0.5, t: 0.05, dmg, once: true, color: u.color, mods: u, style: u.style });
        ev(h.x, h.z);
        break;
      case 'grappolo': {
        const n = u.n ?? 4;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
          const d = i === 0 ? 0 : 1.3 + Math.random() * 1.2;
          let x = tx + Math.cos(a) * d;
          let z = tz + Math.sin(a) * d;
          if (this.solidAt(x, z)) {
            x = tx;
            z = tz;
          }
          this.addZone({ kind: 'esplosione', x, z, r: u.r, delay: 0.45 + i * 0.18, t: 0.05, dmg, once: true, color: u.color, mods: u, style: u.style });
        }
        ev(h.x, h.z);
        break;
      }
      case 'pioggia':
        this.addZone({ kind: 'pioggia', x: tx, z: tz, r: u.r, delay: 0.15, t: u.t ?? 3, tick: 0.35, dmg, slow: u.slow ? 0.4 : 0, color: u.color, mods: { drain: u.drain, burn: u.burn, bleed: u.bleed }, pull: u.pull, style: u.style });
        ev(h.x, h.z);
        break;
      case 'raffica': {
        const n = u.n ?? 5;
        const spread = n > 6 ? 0.14 : 0.2;
        for (let i = 0; i < n; i++) {
          const a = Math.atan2(fx, fz) + (i - (n - 1) / 2) * spread;
          this.shoot(h, u.proj ?? 'magia', Math.sin(a), Math.cos(a), 13, dmg, { r: 0.28, life: u.r / 13, pierce: u.pierce, push: u.push ?? 0, color: u.color, stun: u.stun, freeze: u.freeze, slow: u.slow ? 0.45 : 0 });
        }
        // il veleno e il sangue dei proiettili passano dagli effetti a terra
        if (u.burn || u.bleed)
          for (const f of this.units.filter((f) => !f.dead && f.team !== 'eroi' && dist(h.x, h.z, f.x, f.z) < u.r)) {
            const dx = f.x - h.x;
            const dz = f.z - h.z;
            const l = Math.hypot(dx, dz) || 1;
            if ((dx * fx + dz * fz) / l > 0.75) this.uniqueHit(h, f, { burn: u.burn, bleed: u.bleed });
          }
        ev(h.x, h.z);
        break;
      }
      case 'catena': {
        const hit = new Set<number>();
        let from: { x: number; z: number } = h;
        const pts: [number, number][] = [[h.x, h.z]];
        for (let i = 0; i < (u.n ?? 4); i++) {
          let best: Unit | null = null;
          let bd = u.r;
          for (const f of this.units) {
            if (f.dead || f.team === 'eroi' || hit.has(f.id)) continue;
            const d = dist(from.x, from.z, f.x, f.z);
            if (d < bd && this.los(from.x, from.z, f.x, f.z)) {
              bd = d;
              best = f;
            }
          }
          if (!best) break;
          hit.add(best.id);
          hitMany([best]);
          pts.push([best.x, best.z]);
          from = best;
        }
        if (pts.length < 2) return false;
        this.events.push({ k: 'fulmine', pts, color: u.color });
        ev(h.x, h.z, { tx: pts[pts.length - 1][0], tz: pts[pts.length - 1][1], n: pts.length - 1 });
        break;
      }
      case 'aura': {
        const foes = this.foesInRadius(h.x, h.z, u.r, 'eroi');
        if (u.pull)
          for (const f of foes) {
            if (f.boss) continue;
            const d = dist(h.x, h.z, f.x, f.z) || 1;
            const k = Math.max(0, d - h.r - f.r - 0.2);
            for (let i = 0; i < 8; i++) this.move(f, ((h.x - f.x) / d) * k * 0.12, ((h.z - f.z) / d) * k * 0.12);
          }
        if (u.mul > 0) hitMany(foes);
        else for (const f of foes) this.uniqueHit(h, f, u);
        if (u.heal) this.healTeam(u.heal);
        if (u.shield) h.shield = Math.max(h.shield, h.maxHp * u.shield);
        if (u.buff) h.buffs.push({ id: u.id, t: u.t ?? 5, atk: u.buff.atk, spd: u.buff.spd, def: u.buff.def, lifesteal: u.buff.drain } as Buff);
        ev(h.x, h.z);
        break;
      }
      case 'evoca': {
        const n = u.n ?? 1;
        for (let i = 0; i < n; i++) {
          const a = Math.atan2(fz, fx) + (i - (n - 1) / 2) * 1.1;
          this.summon(u.summon ?? 'lupo', h.x + Math.cos(a) * 1.2, h.z + Math.sin(a) * 1.2, 14);
        }
        if (u.shield) h.shield = Math.max(h.shield, h.maxHp * u.shield);
        if (u.buff) h.buffs.push({ id: u.id, t: u.t ?? 6, atk: u.buff.atk, spd: u.buff.spd, def: u.buff.def } as Buff);
        ev(h.x, h.z);
        break;
      }
      case 'scatto':
        h.dash = { vx: fx * 16, vz: fz * 16, t: u.r / 16, dmg, push: u.push ?? 0.6, bleed: false, hit: new Set(), kind: 'unico', color: u.color, mods: u };
        ev(h.x, h.z);
        break;
      case 'balzo': {
        const t = aim.target && dist(h.x, h.z, aim.target.x, aim.target.z) < 8 ? aim.target : null;
        const spot = t ? this.freeSpot(t.x - fx * (t.r + h.r), t.z - fz * (t.r + h.r), h.r) : this.freeSpot(h.x + fx * 3, h.z + fz * 3, h.r);
        h.leap = { fx: h.x, fz: h.z, tx: spot.x, tz: spot.z, t: 0, max: 0.42, dmg, u };
        ev(h.x, h.z, { tx: spot.x, tz: spot.z });
        break;
      }
    }
    // anelli, meteore e linee che proteggono o curano (Muro di pietra, Crescendo, Kraken...)
    if (u.shape !== 'aura' && u.shape !== 'evoca') {
      if (u.heal) this.healTeam(u.heal);
      if (u.shield) h.shield = Math.max(h.shield, h.maxHp * u.shield);
    }
    this.events.push({ k: 'scuoti', amount: u.shape === 'aura' || u.shape === 'evoca' ? 0.25 : 0.4 });
    return true;
  }

  useUlt(): boolean {
    if (!this.canUseUlt()) return false;
    const slot = this.team[this.active];
    slot.ult = 0;
    this.startCast(slot.def.ultimate.id, 2, slot.def.ultimate.name, true);
    return true;
  }

  private releaseUlt(id: string) {
    const h = this.hero;
    const atk = this.atkOf(h);
    const aim = this.aimDir(10);
    h.face = Math.atan2(aim.x, aim.z);
    // le supreme dei nuovi eroi girano sul motore delle tecniche
    const kit = TECH_DEF_BY_ID[id];
    if (kit) {
      const tx = aim.target ? aim.target.x : h.x + aim.x * 4;
      const tz = aim.target ? aim.target.z : h.z + aim.z * 4;
      if (!this.useUnique(kit, h, aim, atk, tx, tz) && kit.shape === 'catena') this.healTeam(0.05);
      this.events.push({ k: 'scuoti', amount: 0.6 });
      return;
    }
    switch (id) {
      case 'forgia':
        h.buffs.push({ id: 'forgia', t: 6, def: 0.6, burnOnHit: true });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 2, color: '#ff6a00' });
        break;
      case 'pioggia': {
        const t = aim.target;
        this.addZone({ kind: 'pioggia', x: t ? t.x : h.x, z: t ? t.z : h.z, r: 3.3, delay: 0, t: 3, tick: 0.25, dmg: atk * 0.5, color: '#d9f99d' });
        break;
      }
      case 'muro':
        h.buffs.push({ id: 'muro', t: 5, dr: 0.7 });
        for (const f of this.foesInRadius(h.x, h.z, 8, 'eroi')) {
          this.wake(f);
          f.awake = true;
          if (!f.boss) {
            const dx = h.x - f.x;
            const dz = h.z - f.z;
            const l = Math.hypot(dx, dz) || 1;
            for (let i = 0; i < 8; i++) this.move(f, (dx / l) * 0.3, (dz / l) * 0.3);
          }
        }
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 8, color: '#9fc7ff' });
        break;
      case 'giardino':
        this.addZone({ kind: 'giardino', x: h.x, z: h.z, r: 3.6, delay: 0, t: 6, tick: 0.5, heal: 0.045, slow: 0.5, color: '#7dff9a' });
        break;
      case 'lame':
        h.channel = { kind: 'lame', t: 3, tick: 0 };
        break;
      case 'tempesta': {
        let from = { x: h.x, z: h.z };
        const pts: [number, number][] = [[h.x, h.z]];
        const hit = new Set<number>();
        for (let i = 0; i < 8; i++) {
          const t = this.units
            .filter((u) => !u.dead && u.team === 'mostri' && !hit.has(u.id) && dist(from.x, from.z, u.x, u.z) < 7)
            .sort((a, b) => dist(from.x, from.z, a.x, a.z) - dist(from.x, from.z, b.x, b.z))[0];
          if (!t) break;
          hit.add(t.id);
          this.damage(h, t, atk * 1.7);
          pts.push([t.x, t.z]);
          from = t;
        }
        this.events.push({ k: 'fulmine', pts, color: '#9ad1ff' });
        this.events.push({ k: 'suono', s: 'fulmine' });
        break;
      }
      case 'terremoto':
        [0, 0.28, 0.56].forEach((delay, i) =>
          this.addZone({ kind: 'onda', x: h.x, z: h.z, r: 2.6 + i * 1.2, delay, t: 0.05, dmg: atk * 1.4, stun: 0.6, once: true, color: '#c2a878' }),
        );
        break;
      case 'branco':
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          this.summon('lupo-feroce', h.x + Math.cos(a), h.z + Math.sin(a), 12);
        }
        break;
      case 'bomba': {
        const t = aim.target;
        const x = t ? t.x : h.x + aim.x * 3;
        const z = t ? t.z : h.z + aim.z * 3;
        this.addZone({ kind: 'esplosione', x, z, r: 3.8, delay: 0.9, t: 0.05, dmg: atk * 4.2, once: true, color: '#ffb703' });
        break;
      }
      case 'luce':
        for (const f of this.foesInRadius(h.x, h.z, 4.2, 'eroi')) this.damage(h, f, atk * 2.1);
        this.healTeam(0.3);
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 4.2, color: '#fff1a8' });
        break;
      case 'sete':
        h.buffs.push({ id: 'sete', t: 6, lifesteal: 0.5, rate: 0.5 });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.6, color: '#ff3355' });
        break;
      case 'inverno':
        for (const f of this.foesInRadius(h.x, h.z, 7, 'eroi')) {
          this.damage(h, f, atk * 1.1);
          this.freezeU(f, 3);
        }
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 7, color: '#bde0fe' });
        this.events.push({ k: 'suono', s: 'gelo' });
        break;
      case 'mille-fulmini': {
        for (const f of this.foesInRadius(h.x, h.z, 9, 'eroi')) {
          this.damage(h, f, atk * 2.3);
          this.events.push({ k: 'fulmine', pts: [[f.x, f.z - 0.01], [f.x + this.rng.range(-0.3, 0.3), f.z - 6]], color: '#ffe066' });
        }
        this.events.push({ k: 'suono', s: 'fulmine' });
        this.events.push({ k: 'scuoti', amount: 0.4 });
        break;
      }
      case 'banchetto':
        this.healTeam(0.5);
        h.buffs.push({ id: 'banchetto', t: 8, atk: 0.3 });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 2.5, color: '#ffd166' });
        break;
      case 'esercito':
        h.buffs.push({ id: 'esercito', t: 10 });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          this.summon('scheletro', h.x + Math.cos(a) * 1.2, h.z + Math.sin(a) * 1.2, 14);
        }
        break;
      case 'supernova':
        for (const f of this.foesInRadius(h.x, h.z, 10, 'eroi')) this.freezeU(f, 3);
        this.addZone({ kind: 'supernova', x: h.x, z: h.z, r: 10, delay: 1.4, t: 0.05, dmg: atk * 3.6, once: true, color: '#f72585' });
        break;
      case 'forma-drago': {
        const extra = h.maxHp * 0.5;
        h.maxHp += extra;
        h.hp += extra;
        h.buffs.push({ id: 'forma-drago', t: 8, atk: 0.6, explodeOnHit: true, giant: true });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 3, color: '#ff7b00' });
        this.events.push({ k: 'scuoti', amount: 0.5 });
        break;
      }
    }
  }

  private cone(h: Unit, aim: { x: number; z: number }, range: number, half: number, fn: (u: Unit) => void) {
    const a0 = Math.atan2(aim.x, aim.z);
    for (const f of this.foesInRadius(h.x, h.z, range, h.team)) {
      let da = Math.atan2(f.x - h.x, f.z - h.z) - a0;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) <= half || dist(h.x, h.z, f.x, f.z) < f.r + h.r + 0.3) fn(f);
    }
  }

  private shoot(
    src: Unit,
    kind: Projectile['kind'],
    dx: number,
    dz: number,
    speed: number,
    dmg: number,
    o: { r?: number; life?: number; pierce?: boolean; push?: number; stun?: number; freeze?: number; slow?: number; color?: string; splash?: { r: number; mul: number }; look?: ShotLook; style?: UniqueStyle; homing?: number; bounce?: number; wave?: number } = {},
  ) {
    const l = Math.hypot(dx, dz) || 1;
    this.projectiles.push({
      id: this.nextId++,
      team: src.team,
      kind,
      x: src.x + (dx / l) * (src.r + 0.1),
      z: src.z + (dz / l) * (src.r + 0.1),
      vx: (dx / l) * speed,
      vz: (dz / l) * speed,
      r: o.r ?? 0.2,
      dmg,
      life: o.life ?? 1,
      pierce: o.pierce ?? false,
      hit: new Set(),
      push: o.push ?? 0,
      stun: o.stun ?? 0,
      freeze: o.freeze ?? 0,
      slow: o.slow ?? 0,
      src: src.id,
      color: o.color ?? '#ffffff',
      splash: o.splash,
      look: o.look,
      style: o.style,
      homing: o.homing,
      bounce: o.bounce,
      wave: o.wave,
    });
  }

  private addZone(z: Partial<Zone> & Pick<Zone, 'kind' | 'x' | 'z' | 'r'>, team: Team = 'eroi') {
    this.zones.push({
      id: this.nextId++,
      team,
      delay: 0,
      t: 1,
      tick: 0.5,
      tickT: 0,
      dmg: 0,
      heal: 0,
      slow: 0,
      stun: 0,
      once: false,
      done: false,
      src: this.hero.id,
      color: '#ffffff',
      ...z,
    });
  }

  // ───────────────────────── attacco base ─────────────────────────

  private basicAttack(u: Unit, target: Unit | null) {
    // senza bersaglio si colpisce l'aria davanti a sé (attacco a comando)
    const t = target ?? ({ x: u.x + Math.sin(u.face) * (u.range + 0.5), z: u.z + Math.cos(u.face) * (u.range + 0.5), r: 0 } as Unit);
    if (target) u.face = Math.atan2(t.x - u.x, t.z - u.z);
    u.atkAnim = 0;
    const atk = this.atkOf(u);
    if (u.kind === 'eroe') {
      const def = this.slotOf(u).def;
      const p = def.passive.id;
      // combo di tre colpi: il terzo è un colpo finale più forte
      u.combo = this.time - u.comboT > 1.6 ? 1 : (u.combo % 3) + 1;
      u.comboT = this.time;
      const finale = u.combo === 3;
      const fin = finale && def.finisher ? TECH_DEF_BY_ID[def.finisher] : undefined;
      // ogni eroe ha il suo attacco base (basicatk.ts): stessa classe, colpo diverso
      const prof = basicProfile(def.id, def.attack);
      if (fin && this.finisherStrike(u, target, t, def, fin, atk)) {
        // il colpo finale tutto suo è già partito
      } else if (def.attack === 'mischia') {
        this.basicMelee(u, target, def, prof, finale, atk);
      } else {
        this.basicRanged(u, t, def, prof, finale, atk);
      }
      u.hitCount += 1;
      if (p === 'scarica' && u.hitCount % 4 === 0 && target) this.chain(u, target, 3, atk * 0.8);
    } else if (u.kind === 'evocato') {
      if (u.ranged) {
        this.shoot(u, 'dardo', t.x - u.x, t.z - u.z, 11, atk, { r: 0.18, life: 0.8, color: '#9fe7ff' });
      } else {
        this.damage(u, t, atk, { fromHit: true });
      }
    }
  }

  /** Attacco base in mischia di un eroe, secondo il suo profilo: forma, portata, colpi, effetti. */
  private basicMelee(u: Unit, target: Unit | null, def: HeroDef, prof: BasicProfile, finale: boolean, atk: number) {
    const color = this.dartColor(def.id);
    const mul = prof.mul ?? 1;
    const reach = prof.reach ?? 0;
    const hits = finale ? 1 : prof.hits ?? 1;
    const combo = u.combo;
    // affondi e katane: un piccolo scatto verso il bersaglio
    if (prof.lunge && target) {
      const l = dist(u.x, u.z, target.x, target.z) || 1;
      const gap = l - target.r - u.r - 0.25;
      if (gap > 0.05) this.move(u, ((target.x - u.x) / l) * Math.min(gap, prof.lunge), ((target.z - u.z) / l) * Math.min(gap, prof.lunge));
    }
    const strike = (k: number, second: boolean) => {
      if (u.dead) return;
      const dir = { x: Math.sin(u.face), z: Math.cos(u.face) };
      let marks = 0;
      const mark = (f: Unit, big: boolean) => {
        this.basicEffects(u, f, prof, atk, combo);
        if (marks++ < 2) this.events.push({ k: 'tocco', x: f.x, z: f.z, style: prof.style, color, big, fx: dir.x, fz: dir.z, da: def.id, n: combo });
      };
      this.swing = { hit: new Set(), at: [] };
      if (finale) {
        this.cone(u, dir, u.range + 1.1 + reach, Math.PI / 2.4, (f) => {
          this.swing?.hit.add(f.id);
          this.swing?.at.push(f);
          this.damage(u, f, atk * 1.5, { fromHit: true });
          this.push(u, f, 1.1 + (prof.push ?? 0));
          mark(f, true);
        });
      } else {
        const dmg = atk * mul * k;
        const tgt = target && !target.dead && dist(u.x, u.z, target.x, target.z) < u.range + target.r + u.r + 1.4 ? target : null;
        if (tgt) {
          this.meleeHit(u, tgt, dmg);
          mark(tgt, false);
        } else {
          this.cone(u, dir, u.range + 0.6 + reach, Math.PI / 4, (f) => {
            this.meleeHit(u, f, dmg);
            mark(f, false);
          });
        }
        // spazzate larghe e affondi che trapassano: anche chi sta accanto o dietro prende il colpo
        if (prof.cleave) {
          const cl = prof.cleave;
          this.cone(u, dir, u.range + 0.5 + reach, cl.arc, (f) => {
            if (this.swing?.hit.has(f.id)) return;
            this.swing?.hit.add(f.id);
            this.swing?.at.push(f);
            this.damage(u, f, atk * cl.mul * k, { fromHit: true });
            mark(f, false);
          });
        }
      }
      if (def.area) this.areaSplash(u, def.area, finale ? atk * 1.5 : atk * mul * k, finale);
      // la spinta in più arriva dopo l'onda d'urto, così l'onda parte da dove stava il nemico
      if (prof.push && !finale) for (const f of this.swing.at) if (!f.dead) this.push(u, f, prof.push);
      this.swing = null;
      this.events.push({ k: 'fendente', x: u.x, z: u.z, face: u.face, r: u.range + (finale ? 1.1 : 0.5) + reach, color, big: finale, flip: finale ? false : second ? combo !== 2 : combo === 2, shape: prof.swing, style: prof.style });
      // onda che corre avanti dal colpo (il ventaglio di Zaira)
      if (prof.wave && !second) {
        const wv = prof.wave;
        this.shoot(u, 'dardo', dir.x, dir.z, wv.speed, atk * wv.mul * (finale ? 1.5 : 1), { r: wv.r * (finale ? 1.3 : 1), life: 3 / wv.speed, pierce: wv.pierce, color, look: wv.look, style: prof.style });
      }
    };
    strike(1 / hits, false);
    // pugnalate doppie: il secondo colpo arriva subito dopo
    for (let i = 1; i < hits; i++) this.later((prof.gap ?? 0.1) * i, () => strike(1 / hits, true));
    if (finale) {
      this.events.push({ k: 'suono', s: prof.finSound ?? 'finale' });
      this.events.push({ k: 'scuoti', amount: 0.12 });
    } else this.events.push({ k: 'suono', s: prof.sound });
  }

  /** Attacco base a distanza: forma, numero e regole dei proiettili dal profilo dell'eroe. */
  private basicRanged(u: Unit, t: { x: number; z: number }, def: HeroDef, prof: BasicProfile, finale: boolean, atk: number) {
    const p = def.passive.id;
    const spec: ShotSpec = (finale ? prof.fin : prof.shot) ?? prof.shot!;
    const area = def.area;
    const base = Math.atan2(t.x - u.x, t.z - u.z);
    const kind: Projectile['kind'] = def.attack === 'freccia' ? 'freccia' : finale ? 'stella' : 'dardo';
    for (let i = 0; i < spec.n; i++) {
      const a = base + (spec.n > 1 ? -spec.spread / 2 + (spec.spread * i) / (spec.n - 1) : 0);
      this.shoot(u, kind, Math.sin(a), Math.cos(a), spec.speed, atk * spec.mul, {
        r: spec.r,
        // chi insegue fa un giro più lungo: vive un po' di più
        life: ((u.range + (finale ? 1.5 : 1)) / spec.speed) * (spec.homing ? 1.35 : 1),
        pierce: spec.pierce || p === 'polvere',
        slow: Math.max(spec.slow ?? 0, p === 'brina' ? 0.3 : 0),
        push: spec.push,
        freeze: spec.freeze,
        color: this.dartColor(def.id),
        splash: def.attack === 'freccia' ? undefined : finale && area ? { r: area.r * 1.3, mul: area.mul } : area,
        look: spec.look,
        style: prof.style,
        homing: spec.homing,
        bounce: spec.bounce,
        wave: spec.wave,
      });
    }
    this.events.push({ k: 'suono', s: finale ? prof.finSound ?? 'finale' : prof.sound });
  }

  /** Gli effetti propri dell'attacco base di un eroe su chi viene colpito. */
  private basicEffects(u: Unit, f: Unit, prof: BasicProfile, atk: number, combo: number) {
    if (f.dead) return;
    const a = this.atkOf(u);
    if (prof.burn) this.burnU(f, prof.burn[0], a * prof.burn[1]);
    if (prof.bleed) {
      f.bleed = Math.max(f.bleed, prof.bleed[0]);
      f.bleedDps = Math.max(f.bleedDps, a * prof.bleed[1]);
    }
    if (prof.slow) this.slowU(f, prof.slow[0], prof.slow[1]);
    if (prof.stun2 && combo === 2) this.stun(f, prof.stun2);
    if (prof.heal) {
      // la cura va all'alleato più ferito fra l'eroe e le sue evocazioni vicine
      let best = u;
      for (const o of this.units) if (!o.dead && o.team === u.team && o.hp / o.maxHp < best.hp / best.maxHp && dist(o.x, o.z, u.x, u.z) < 6) best = o;
      if (best.hp < best.maxHp) this.heal(best, atk * prof.heal, true);
    }
  }

  /** Colpi che arrivano un attimo dopo (la seconda pugnalata). */
  private delayed: { t: number; fn: () => void }[] = [];
  private later(t: number, fn: () => void) {
    this.delayed.push({ t, fn });
  }

  /** Terzo colpo della combo dei nuovi eroi: una piccola tecnica con la firma dell'eroe, senza carica. */
  private finisherStrike(u: Unit, target: Unit | null, t: { x: number; z: number }, def: HeroDef, fin: UniqueDef, atk: number): boolean {
    const fx = Math.sin(u.face);
    const fz = Math.cos(u.face);
    const aim = { x: fx, z: fz, target };
    const tx = target ? t.x : u.x + fx * Math.min(4, fin.r + 1);
    const tz = target ? t.z : u.z + fz * Math.min(4, fin.r + 1);
    if (!this.useUnique(fin, u, aim, atk, tx, tz)) return false;
    if (def.attack === 'mischia') this.events.push({ k: 'fendente', x: u.x, z: u.z, face: u.face, r: u.range + 1.1, color: this.dartColor(def.id), big: true, flip: false });
    this.events.push({ k: 'suono', s: 'finale' });
    this.events.push({ k: 'scuoti', amount: 0.15 });
    return true;
  }

  dartColor(id: string) {
    switch (id) {
      case 'nina':
        return '#9bff8a';
      case 'selene':
        return '#bfe9ff';
      case 'pip':
        return '#ffd166';
      case 'orso':
        return '#bde0fe';
      case 'corvo':
        return '#b98cff';
      case 'astra':
        return '#f0c8ff';
      // ogni eroe ha il suo colore: scie, onde e scintille non sono mai solo bianche
      case 'bruno':
        return '#ff9a3d';
      case 'lia':
        return '#8ff0b0';
      case 'tobia':
        return '#9fc7ff';
      case 'grigio':
        return '#ff5a7a';
      case 'ferro':
        return '#e0c88a';
      case 'mira':
        return '#ffd27a';
      case 'ada':
        return '#fff1a8';
      case 'vesper':
        return '#ff4d8a';
      case 'kaito':
        return '#7ad7ff';
      case 'fiamma':
        return '#ff7a2a';
      case 'ignazio':
        return '#ff5a1f';
      case 'nerea':
        return '#5ad8ff';
      case 'brando':
        return '#a8d870';
      case 'cassio':
        return '#ffd060';
      case 'dagna':
        return '#ffb35c';
      case 'sirio':
        return '#ffe9a0';
      case 'zaira':
        return '#ffcf7a';
      case 'thalassa':
        return '#3ad8ff';
      case 'elios':
        return '#ffe066';
      default:
        return '#ffe9c0';
    }
  }

  private meleeHit(u: Unit, t: Unit, atk: number) {
    this.swing?.hit.add(t.id);
    this.swing?.at.push(t);
    this.damage(u, t, atk, { fromHit: true });
    // ogni colpo dell'eroe sposta un po' il nemico: si sente che lo hai preso
    if (u.kind === 'eroe' && !t.dead) this.push(u, t, 0.32);
    this.events.push({ k: 'suono', s: 'colpo' });
    if (this.hasBuff(u, (b) => b.burnOnHit)) this.burnU(t, 3, atk * 0.3);
    if (this.passive(u) === 'brina') this.slowU(t, 1.5, 0.3);
    if (this.hasBuff(u, (b) => b.explodeOnHit)) {
      for (const f of this.foesInRadius(t.x, t.z, 1.6, u.team)) if (f !== t) this.damage(u, f, atk * 0.5, { canCrit: false });
      this.events.push({ k: 'boom', x: t.x, z: t.z, r: 1.6, color: '#ff7b00' });
    }
  }

  /**
   * Attacco base ad area: ogni nemico colpito manda un'onda d'urto che ferisce chi gli sta attorno.
   * Ogni nemico subisce al massimo un colpo per fendente (diretto o di rimbalzo).
   */
  private areaSplash(u: Unit, area: { r: number; mul: number }, atk: number, big: boolean) {
    const sw = this.swing;
    if (!sw || !sw.at.length) return;
    const r = big ? area.r * 1.3 : area.r;
    const done = new Set(sw.hit);
    for (const c of sw.at) {
      for (const f of this.foesInRadius(c.x, c.z, r, u.team)) {
        if (done.has(f.id)) continue;
        done.add(f.id);
        this.damage(u, f, atk * area.mul, { canCrit: false });
        if (!f.dead) this.push(c, f, big ? 0.9 : 0.5);
      }
    }
    const c = sw.at[0];
    this.events.push({ k: 'urto', x: c.x, z: c.z, r, color: this.dartColor(this.slotOf(u).def.id), big });
    if (big) this.events.push({ k: 'scuoti', amount: 0.18 });
  }

  private chain(u: Unit, first: Unit, n: number, dmg: number) {
    let from = { x: first.x, z: first.z };
    const pts: [number, number][] = [[u.x, u.z], [first.x, first.z]];
    const hit = new Set([first.id]);
    for (let i = 0; i < n; i++) {
      const t = this.units
        .filter((o) => !o.dead && o.team !== u.team && !hit.has(o.id) && dist(from.x, from.z, o.x, o.z) < 5)
        .sort((a, b) => dist(from.x, from.z, a.x, a.z) - dist(from.x, from.z, b.x, b.z))[0];
      if (!t) break;
      hit.add(t.id);
      this.damage(u, t, dmg, { canCrit: false });
      pts.push([t.x, t.z]);
      from = t;
    }
    this.events.push({ k: 'fulmine', pts, color: '#ffe066' });
  }

  // ───────────────────────── ciclo ─────────────────────────

  step(dt: number) {
    if (this.state !== 'gioco') return;
    this.time += dt;
    if (this.riparoT > 0) this.riparoT -= dt;
    this.stepPlayer(dt);

    this.flowT -= dt;
    if (this.flowT <= 0) {
      this.flowT = 0.25;
      // nel mondo aperto basta la zona attorno all'eroe: i mostri più lontani non lo inseguono
      const n = this.d.w * this.d.h;
      if (!this.flowBuf || this.flowBuf.dist.length !== n) this.flowBuf = { dist: new Int32Array(n), q: new Int32Array(n) };
      this.flow = bfs(this.d, Math.floor(this.hero.x), Math.floor(this.hero.z), this.open ? 60 : Infinity, this.flowBuf);
    }

    if (!this.p2) this.flow2 = null;
    else if ((this.flow2T -= dt) <= 0) {
      // sfasata da quella di sopra: mai due conti nello stesso passo
      this.flow2T = this.flowT < 0.06 ? 0.12 : 0.25;
      const n = this.d.w * this.d.h;
      if (!this.flowBuf2 || this.flowBuf2.dist.length !== n) this.flowBuf2 = { dist: new Int32Array(n), q: new Int32Array(n) };
      this.flow2 = bfs(this.d, Math.floor(this.p2.hero.x), Math.floor(this.p2.hero.z), this.open ? 60 : Infinity, this.flowBuf2);
    }

    this.updateHero(dt);
    this.stepP2(dt);
    if (this.duel) this.duelTick(dt);
    if (this.delayed.length) {
      for (const d of this.delayed) d.t -= dt;
      const due = this.delayed.filter((d) => d.t <= 0);
      this.delayed = this.delayed.filter((d) => d.t > 0);
      for (const d of due) d.fn();
    }
    if (this.open) this.updateCamps(dt);
    if (this.open && this.carSim) caravanStep(this, this.carSim, dt);
    const hx = this.hero.x;
    const hz = this.hero.z;
    const h2 = this.p2?.hero;
    for (const u of [...this.units]) {
      if (u.dead || u === this.hero || u === h2) continue;
      // nel mondo aperto i mostri lontani e tranquilli restano fermi: non costano nulla
      if (this.open && !u.awake && !u.returning && !ERRANTE_BY_ID[u.defId] && Math.abs(u.x - hx) + Math.abs(u.z - hz) > 30 && (!h2 || Math.abs(u.x - h2.x) + Math.abs(u.z - h2.z) > 30)) continue;
      this.tickStatus(u, dt);
      if (u.dead) continue;
      if (u.kind === 'compagno') updatePet(this, u, dt);
      else if (u.kind === 'evocato') this.updateAlly(u, dt);
      else this.updateEnemy(u, dt);
    }
    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updatePickups(dt);
    this.updateProps();
    this.separate();
    this.units = this.units.filter((u) => !u.dead || u === this.hero || u === h2);
    if (!this.hero.dead) this.team[this.active].hp = this.hero.hp;

    // le scale le prende chi ospita; se qui c'è solo l'amico, lui
    const chi = this.hostVia ? this.p2?.hero : this.hero;
    if (this.state === 'gioco' && !this.open && this.stairsOpen && chi && !chi.dead && dist(chi.x, chi.z, this.d.stairs.x + 0.5, this.d.stairs.y + 0.5) < 0.75) {
      this.state = 'scale';
      this.events.push({ k: 'suono', s: 'scale' });
    }
  }

  private tickStatus(u: Unit, dt: number) {
    u.atkAnim += dt;
    u.castAnim += dt;
    u.hitFlash = Math.max(0, u.hitFlash - dt);
    u.stun = Math.max(0, u.stun - dt);
    u.immuneT = Math.max(0, u.immuneT - dt);
    u.freeze = Math.max(0, u.freeze - dt);
    u.slow = Math.max(0, u.slow - dt);
    u.blockT = Math.max(0, u.blockT - dt);
    if (u.ifr) u.ifr = Math.max(0, u.ifr - dt);
    if (u.poiseMax) {
      if ((u.stagger ?? 0) > 0) {
        u.stagger = Math.max(0, u.stagger! - dt);
        if (u.stagger === 0) u.poise = u.poiseMax;
      } else {
        u.poiseWait = (u.poiseWait ?? 0) - dt;
        if (u.poiseWait <= 0 && (u.poise ?? 0) < u.poiseMax) u.poise = Math.min(u.poiseMax, (u.poise ?? 0) + u.poiseMax * 0.3 * dt);
      }
    }
    if (u.burn > 0) {
      u.burn -= dt;
      if (Math.floor((u.burn + dt) * 2) !== Math.floor(u.burn * 2)) this.damage(null, u, u.burnDps * 0.5, { canCrit: false, dot: true });
    }
    if (u.bleed > 0 && !u.dead) {
      u.bleed -= dt;
      if (Math.floor((u.bleed + dt) * 2) !== Math.floor(u.bleed * 2)) this.damage(null, u, u.bleedDps * 0.5, { canCrit: false, dot: true });
    }
    if ((u.poison ?? 0) > 0 && !u.dead) {
      const p = u.poison!;
      u.poison = p - dt;
      if (Math.floor(p * 2) !== Math.floor(u.poison * 2)) this.damage(null, u, (u.poisonDps ?? 0) * 0.5, { canCrit: false, dot: true, color: '#7dff5a' });
      if (u.poison <= 0) u.poison = u.poisonDps = 0;
    }
    for (const b of u.buffs) b.t -= dt;
    if (u.buffs.some((b) => b.t <= 0)) {
      for (const b of u.buffs) {
        if (b.t > 0) continue;
        // un altro scudo ancora attivo non si spegne insieme a questo
        if (b.shield && !u.buffs.some((o) => o.shield && o.t > 0)) u.shield = 0;
        if (b.giant) {
          u.maxHp = this.slotOf(u)?.stats.hp ?? u.maxHp;
          u.hp = Math.min(u.hp, u.maxHp);
        }
      }
      u.buffs = u.buffs.filter((b) => b.t > 0);
    }
    u.scale = this.hasBuff(u, (b) => b.giant) ? 1.6 : u.small ? 0.62 : 1;
    if (u.life !== Infinity) {
      u.life -= dt;
      if (u.life <= 0) {
        u.dead = true;
        this.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.6, color: '#9fe7ff' });
      }
    }
  }

  private updateHero(dt: number) {
    const h = this.hero;
    const slot = this.team[this.active];
    this.tickStatus(h, dt);
    if (h.dead) return;
    if (slot.def.passive.id === 'radici' || slot.def.passive.id === 'acqua-viva') this.heal(h, h.maxHp * 0.015 * dt, false);
    // mentre salta, carica o scatta la corsa si ferma, ma fame e fiato vanno avanti
    if (h.leap || h.cast || h.dash || h.roll) this.tickNeeds(dt, false);
    h.dodgeCd = Math.max(0, (h.dodgeCd ?? 0) - dt);
    if (h.riposte) h.riposte = Math.max(0, h.riposte - dt);
    // al riparo di un avamposto, dopo un attimo di quiete, le ferite si chiudono piano
    if (h.hp < h.maxHp && this.time - (h.colpitoT ?? -9) > 3 && avampostoAt(this.d, h.x, h.z)) this.heal(h, h.maxHp * 0.015 * dt, false);

    // sulla scala della Torre di Guardia: la salita la disegna la vista, intanto si resta fermi
    if ((h.climb ?? 0) > 0) {
      h.climb = Math.max(0, h.climb! - dt);
      h.moving = false;
      this.input.dodge = this.input.attackTap = false;
      this.attackBuf = 0;
      return;
    }

    // in barca, o mentre si sale e si sbarca (barca.ts)
    if ((h.nave || this.input.barca) && naveStep(this, h, dt)) return;
    // in sella, o mentre si sale e si scende (cavalcature.ts)
    if ((h.mount || this.input.sella) && rideStep(this as unknown as RideWorld, h, dt)) return;

    // Capriola: parte veloce e rallenta (la distanza resta quella), poi si rialza
    if (h.roll) {
      const r = h.roll;
      const k0 = r.t / r.max;
      r.t += dt;
      const k1 = Math.min(1, r.t / r.max);
      // spazio percorso con velocità che cala in modo lineare: s(k) = 2k - k²
      const ds = 2 * (k1 - k0) - (k1 * k1 - k0 * k0);
      this.move(h, r.vx * r.max * ds, r.vz * r.max * ds);
      h.moving = true;
      if (k1 >= 1) h.roll = null;
      this.input.dodge = false;
      return;
    }

    // Salto ad arco: la posizione segue la parabola, il colpo arriva all'atterraggio
    if (h.leap) {
      const lp = h.leap;
      lp.t += dt;
      const k = Math.min(1, lp.t / lp.max);
      // parte veloce e rallenta un poco prima di toccare terra
      const e = k * (1.5 - 0.5 * k);
      h.x = lp.fx + (lp.tx - lp.fx) * e;
      h.z = lp.fz + (lp.tz - lp.fz) * e;
      h.moving = false;
      if (k >= 1) {
        h.x = lp.tx;
        h.z = lp.tz;
        h.leap = null;
        for (const f of this.foesInRadius(h.x, h.z, lp.u ? lp.u.r : 2.2, 'eroi')) {
          this.damage(h, f, lp.dmg, { fromHit: true });
          if (lp.u) this.uniqueHit(h, f, lp.u, lp.dmg);
          else this.stun(f, 0.8);
          this.push(h, f, 0.6);
        }
        if (lp.u) this.events.push({ k: 'unico-colpo', style: lp.u.style, color: lp.u.color, x: h.x, z: h.z, r: lp.u.r });
        this.events.push({ k: 'boom', x: h.x, z: h.z, r: 2.2, color: '#ffb35c' });
        this.events.push({ k: 'atterraggio', x: h.x, z: h.z, r: 2.2 });
        this.events.push({ k: 'suono', s: 'tonfo' });
        this.events.push({ k: 'scuoti', amount: 0.4 });
      }
      return;
    }

    // Carica di un'abilità: fermo, girato verso il bersaglio; alla fine parte l'effetto
    if (h.cast) {
      h.cast.t += dt;
      h.moving = false;
      const aim = this.aimDir(h.cast.which === 2 ? 10 : 9);
      if (aim.target) {
        const want = Math.atan2(aim.x, aim.z);
        let da = want - h.face;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        h.face += da * Math.min(1, dt * 10);
      }
      if (h.cast.t >= h.cast.max) this.releaseCast();
      return;
    }

    // Scatto (carica, squarcio)
    if (h.dash) {
      const ds = h.dash;
      ds.t -= dt;
      const steps = 3;
      for (let i = 0; i < steps; i++) {
        this.move(h, (ds.vx * dt) / steps, (ds.vz * dt) / steps);
        for (const f of this.foesInRadius(h.x, h.z, h.r + 0.5, 'eroi')) {
          if (ds.hit.has(f.id)) continue;
          ds.hit.add(f.id);
          this.damage(h, f, ds.dmg);
          if (ds.push) this.push(h, f, ds.push);
          if (ds.kind === 'scudo' || ds.kind === 'unico') {
            const l = Math.hypot(ds.vx, ds.vz) || 1;
            this.events.push({ k: 'impatto-scudo', x: f.x, z: f.z, fx: ds.vx / l, fz: ds.vz / l, color: ds.color ?? '#9fc7ff' });
          }
          if (ds.mods) this.uniqueHit(h, f, ds.mods);
          if (ds.bleed) {
            f.bleed = 3;
            f.bleedDps = this.atkOf(h) * 0.35;
          }
        }
      }
      h.moving = true;
      if (ds.t <= 0) h.dash = null;
      return;
    }

    // seduti a un tavolo: si resta fermi finché non ci si muove, si attacca o si para
    if (this.seat) {
      const inp = this.input;
      if (Math.hypot(inp.mx, inp.mz) > 0.1 || inp.attack || inp.attackTap || inp.block || h.dead || h.stun > 0) this.standUp();
      else {
        h.x = this.seat.x;
        h.z = this.seat.z;
        h.face = this.seat.face;
        h.moving = false;
        // ci si riposa: la resistenza torna in fretta e la vita sale piano
        const n = this.needs;
        n.sta = Math.min(STA_MAX, n.sta + STA_MAX * 0.12 * dt);
        if (n.exhausted && n.sta >= 35) n.exhausted = false;
        this.heal(h, h.maxHp * 0.015 * dt, false);
        return;
      }
    }
    const frozen = h.stun > 0 || h.freeze > 0;
    if (this.input.dodge) {
      this.input.dodge = false;
      if (!frozen && !h.channel && (h.dodgeCd ?? 0) <= 0) {
        if (this.seat) this.standUp();
        this.startRoll(h);
        if (h.roll) return;
      }
    }
    // Parata: tenendo premuto si alza la guardia; i primi istanti valgono una parata perfetta.
    // Dopo averla abbassata serve un attimo prima che torni la finestra perfetta (niente pressioni a raffica).
    h.parryT = Math.max(0, h.parryT - dt);
    h.parryCd = Math.max(0, h.parryCd - dt);
    if (this.input.block && !frozen && !h.cast && !h.channel) {
      if (h.guard <= 0) {
        if (h.parryCd <= 0) h.parryT = 0.26;
        this.events.push({ k: 'guardia', id: h.id, x: h.x, z: h.z });
      }
      h.guard += dt;
      this.input.attackTap = false;
      this.attackBuf = 0;
    } else if (h.guard > 0) {
      h.guard = 0;
      h.parryCd = 0.4;
    }
    const mx = frozen ? 0 : this.input.mx;
    const mz = frozen ? 0 : this.input.mz;
    const ml = Math.hypot(mx, mz);
    h.moving = ml > 0.1;
    const sprint = this.tickNeeds(dt, h.moving && !!this.input.sprint && h.guard <= 0 && !h.channel);
    if (h.moving) {
      const s = ((this.speedOf(h) * dt * Math.min(1, ml)) / ml) * (h.guard > 0 ? 0.45 : sprint ? SPRINT_MUL : 1);
      this.move(h, mx * s, mz * s);
      this.aim = { x: mx / ml, z: mz / ml };
      h.face = Math.atan2(mx, mz);
    }

    // Canalizzazioni
    if (h.channel && !frozen) {
      const c = h.channel;
      c.t -= dt;
      c.tick -= dt;
      if (c.tick <= 0) {
        const atk = this.atkOf(h);
        if (c.kind === 'soffio') {
          c.tick = 0.15;
          const aim = this.aimDir(5);
          if (!h.moving) h.face = Math.atan2(aim.x, aim.z);
          const dir = { x: Math.sin(h.face), z: Math.cos(h.face) };
          this.cone(h, dir, 3.6, Math.PI / 4, (f) => {
            this.damage(h, f, atk * 0.4, { canCrit: false });
            this.burnU(f, 2, atk * 0.2);
          });
        } else {
          c.tick = 0.2;
          for (const f of this.foesInRadius(h.x, h.z, 2.3, 'eroi')) this.damage(h, f, atk * 0.6);
          this.events.push({ k: 'suono', s: 'colpo' });
        }
      }
      if (c.t <= 0) h.channel = null;
    }

    h.attackCd -= dt;
    if (this.autoAttack) {
      // Attacco automatico al nemico più vicino a portata (vecchia modalità).
      if (!frozen && h.attackCd <= 0 && h.channel?.kind !== 'lame') {
        const reach = h.range + (h.ranged ? 0 : 0.2);
        const t = this.nearestFoe(h.x, h.z, reach, 'eroi');
        if (t) {
          this.basicAttack(h, t);
          h.attackCd = 1 / (h.rate * (1 + this.buffSum(h, 'rate')));
        }
      }
      return;
    }
    // Attacco a comando: tenendo premuto continua la combo; una pressione resta in memoria
    // per 0,3 s se il colpo non è ancora pronto, così nessun tocco va perso.
    if (this.input.attackTap) {
      this.attackBuf = 0.3;
      this.input.attackTap = false;
    }
    this.attackBuf = Math.max(0, this.attackBuf - dt);
    if (!frozen && h.guard <= 0 && (this.input.attack || this.attackBuf > 0) && h.attackCd <= 0 && h.channel?.kind !== 'lame') {
      // l'esecuzione parte con un tocco nuovo, non tenendo premuto (così non interrompe la combo)
      const tapped = this.attackBuf > 0;
      this.attackBuf = 0;
      const ex = tapped ? this.executionTarget(h) : null;
      if (ex) {
        this.execute(h, ex);
        return;
      }
      const t = this.softTarget(h);
      if (t && !h.ranged) {
        // un piccolo passo verso il bersaglio se è appena fuori portata
        const gap = dist(h.x, h.z, t.x, t.z) - t.r - h.r - h.range;
        if (gap > 0) {
          const l = dist(h.x, h.z, t.x, t.z) || 1;
          this.move(h, ((t.x - h.x) / l) * Math.min(gap, 0.6), ((t.z - h.z) / l) * Math.min(gap, 0.6));
        }
      }
      this.basicAttack(h, t);
      h.attackCd = 1 / (h.rate * (1 + this.buffSum(h, 'rate')));
    }
  }

  /**
   * Mira assistita: il nemico a portata più "davanti" all'eroe. Guarda dove sta camminando
   * o dove guardava, e perdona un po' la distanza (un passo in più per la mischia).
   */
  private softTarget(h: Unit): Unit | null {
    const reach = h.ranged ? h.range + 0.5 : h.range + 1.3;
    const fx = Math.sin(h.face);
    const fz = Math.cos(h.face);
    let best: Unit | null = null;
    let bs = Infinity;
    for (const u of this.units) {
      if (u.dead || (u.team === h.team && !this.duelFoe(u, h))) continue;
      const dx = u.x - h.x;
      const dz = u.z - h.z;
      const d = Math.hypot(dx, dz) - u.r - h.r;
      if (d > reach) continue;
      const cos = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1);
      // dietro le spalle solo se è proprio addosso
      if (cos < -0.2 && d > 0.6) continue;
      const score = d + (1 - cos) * 1.6;
      if (score < bs && this.los(h.x, h.z, u.x, u.z)) {
        bs = score;
        best = u;
      }
    }
    return best;
  }

  private updateAlly(u: Unit, dt: number) {
    if (u.stun > 0 || u.freeze > 0) return;
    const h = this.hero;
    u.attackCd -= dt;
    const t = this.nearestFoe(u.x, u.z, u.ranged ? u.range : 7, 'eroi');
    if (t) {
      const d = dist(u.x, u.z, t.x, t.z) - t.r - u.r;
      if (d <= u.range) {
        u.moving = false;
        if (u.attackCd <= 0) {
          this.basicAttack(u, t);
          u.attackCd = 1 / u.rate;
        }
      } else if (u.spd > 0) {
        this.stepToward(u, t.x, t.z, this.speedOf(u) * dt);
      }
    } else if (u.spd > 0) {
      const d = dist(u.x, u.z, h.x, h.z);
      if (d > 12) {
        const p = this.freeSpot(h.x, h.z, u.r);
        u.x = p.x;
        u.z = p.z;
      } else if (d > 2.2) this.stepToward(u, h.x, h.z, this.speedOf(u) * dt);
      else u.moving = false;
    }
  }

  /** Va verso un punto: dritto se lo vede, altrimenti segue il campo di flusso verso l'eroe. */
  /** Va dritto fin là senza sfiorare muri con le spalle? (chi è largo gira attorno agli spigoli per tempo) */
  private passa(u: Unit, tx: number, tz: number): boolean {
    if (!this.los(u.x, u.z, tx, tz)) return false;
    if (!u.elite && !u.boss) return true;
    const l = dist(u.x, u.z, tx, tz) || 1, r = this.spalle(u) * 0.95;
    const ox = (-(tz - u.z) / l) * r, oz = ((tx - u.x) / l) * r;
    return this.los(u.x + ox, u.z + oz, tx + ox * 0.6, tz + oz * 0.6) && this.los(u.x - ox, u.z - oz, tx - ox * 0.6, tz - oz * 0.6);
  }

  /** da che parte un boss sta girando attorno a un ostacolo */
  private giro = new WeakMap<Unit, number>();
  /**
   * Al chiuso un boss non passa dai varchi stretti che vanno bene agli altri: se la via dritta è chiusa
   * gira attorno alla colonna, scelto un lato lo tiene. Torna la direzione da prendere.
   */
  private aggira(u: Unit, tx: number, tz: number): { x: number; z: number } | null {
    if (this.passa(u, tx, tz)) {
      this.giro.delete(u);
      return null;
    }
    const a0 = Math.atan2(tz - u.z, tx - u.x);
    const libera = (a: number) => [0.35, 0.8, 1.3].every((q) => !this.collides(u.x + Math.cos(a) * q, u.z + Math.sin(a) * q, u.r));
    const lato = this.giro.get(u);
    const cerca = (s: number) => {
      for (let k = lato ? 0 : 1; k <= 7; k++) if (libera(a0 + (s * k * Math.PI) / 8)) return k;
      return 99;
    };
    const s = lato ?? (cerca(1) <= cerca(-1) ? 1 : -1);
    const k = cerca(s);
    if (k > 7) {
      if (lato) this.giro.set(u, -s);
      return null;
    }
    this.giro.set(u, s);
    return { x: Math.cos(a0 + (s * k * Math.PI) / 8), z: Math.sin(a0 + (s * k * Math.PI) / 8) };
  }

  private stepToward(u: Unit, tx: number, tz: number, step: number, useFlow = true) {
    const via = u.boss && !this.open ? this.aggira(u, tx, tz) : null;
    if (via) {
      u.face = Math.atan2(via.x, via.z);
      u.moving = this.move(u, via.x * step, via.z * step);
      return;
    }
    let dx = tx - u.x;
    let dz = tz - u.z;
    if (useFlow && !this.passa(u, tx, tz)) {
      const cx = Math.floor(u.x);
      const cz = Math.floor(u.z);
      const b = this.p2?.hero;
      const flow = b && this.flow2 && dist(tx, tz, b.x, b.z) < dist(tx, tz, this.hero.x, this.hero.z) ? this.flow2 : this.flow;
      const here = flow[cz * this.d.w + cx];
      let best = here < 0 ? Infinity : here;
      let bx = -1;
      let bz = -1;
      for (let oz = -1; oz <= 1; oz++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oz) continue;
          const nx = cx + ox;
          const nz = cz + oz;
          if (tileAt(this.d, nx, nz) !== FLOOR) continue;
          if (ox && oz && (tileAt(this.d, cx + ox, cz) !== FLOOR || tileAt(this.d, cx, cz + oz) !== FLOOR)) continue;
          const v = flow[nz * this.d.w + nx];
          if (v >= 0 && v < best) {
            best = v;
            bx = nx;
            bz = nz;
          }
        }
      }
      if (bx >= 0) {
        dx = bx + 0.5 - u.x;
        dz = bz + 0.5 - u.z;
      }
    }
    const l = Math.hypot(dx, dz);
    if (l < 0.001) return;
    u.face = Math.atan2(dx, dz);
    u.moving = this.move(u, (dx / l) * step, (dz / l) * step);
  }

  private enemyTarget(u: Unit): Unit {
    const h = this.nearHero(u);
    if (this.hasBuff(h, (b) => b.id === 'muro')) return h;
    let best = h;
    let bd = dist(u.x, u.z, h.x, h.z);
    for (const o of this.units) {
      if ((o.kind !== 'evocato' && o.kind !== 'compagno') || o.dead || petResting(o) || (!u.arena && this.sicura(o.x, o.z))) continue;
      const d = dist(u.x, u.z, o.x, o.z);
      if (d < bd - 1) {
        bd = d;
        best = o;
      }
    }
    return best;
  }

  private updateEnemy(u: Unit, dt: number) {
    if ((u.entra ?? 0) > 0) {
      // l'entrata in scena: fermo al suo posto, rivolto all'eroe
      u.entra = Math.max(0, u.entra! - dt);
      u.moving = false;
      const h = this.nearHero(u);
      u.face = Math.atan2(h.x - u.x, h.z - u.z);
      return;
    }
    const err = ERRANTE_BY_ID[u.defId];
    if (err && this.open) {
      // il gigante errante: cammina sul suo giro, si annuncia, combatte, e non entra mai nel villaggio
      const px = u.x;
      const pz = u.z;
      if (!this.barruRoam(u, dt, err)) this.updateEnemyCore(u, dt);
      if (nearVillage(u.x, u.z)) {
        u.x = px;
        u.z = pz;
        u.moving = false;
      }
      this.confine(u, px, pz);
      this.barruSteps(u, dt);
      return;
    }
    const px = u.x;
    const pz = u.z;
    this.updateEnemyCore(u, dt);
    this.confine(u, px, pz);
  }

  private updateEnemyCore(u: Unit, dt: number) {
    const def = ENEMY_BY_ID[u.defId];
    const h = this.nearHero(u);
    // al sicuro (villaggio o avamposto): nessun mostro, boss compresi, ci insegue dentro
    const safe = this.open && !u.arena && this.sicura(h.x, h.z) && !this.sicura(u.x, u.z);
    // Mondo aperto: chi si allontana troppo da casa, o perde l'eroe, rinuncia e torna al campo.
    if (this.open && (u.camp >= 0 || (u.returning > 0 && !u.arena))) {
      if (u.returning > 0) {
        u.returning -= dt;
        const dh = dist(u.x, u.z, u.homeX, u.homeZ);
        if (dh < 0.6 || u.returning <= 0) {
          if (dh >= 0.6) {
            const p = this.freeSpotNear(u.homeX, u.homeZ, u.r);
            u.x = p.x;
            u.z = p.z;
          }
          u.returning = 0;
          u.hp = u.maxHp;
          u.moving = false;
        } else this.stepToward(u, u.homeX, u.homeZ, this.speedOf(u) * 1.3 * dt, false);
        return;
      }
      // Il boss non lascia la sua arena: oltre un certo raggio dalla tana torna indietro.
      const far = u.boss ? dist(u.x, u.z, u.homeX, u.homeZ) > 12 || dist(u.x, u.z, h.x, h.z) > 16 : dist(u.x, u.z, u.homeX, u.homeZ) > 16 || dist(u.x, u.z, h.x, h.z) > 15;
      if (u.awake && (far || h.dead || safe)) {
        u.awake = false;
        u.returning = u.boss ? 8 : 7;
        u.state = 'idle';
        u.cast = null;
        return;
      }
    } else if (this.open && u.awake && (!u.boss || safe) && u.kind !== 'evocato' && (safe || h.dead || dist(u.x, u.z, h.x, h.z) > 18)) {
      // mostri senza campo (evocati dai boss, melme divise): smettono di inseguire; davanti a una
      // zona sicura tornano da dove sono venuti, e si rimettono in forze
      u.awake = false;
      u.state = 'idle';
      if (safe) u.returning = 7;
      u.moving = false;
      return;
    }
    if (!u.awake) {
      if (safe) return;
      const d = dist(u.x, u.z, h.x, h.z);
      // la salamandra è cieca: sente i passi, chi sta fermo le può stare quasi accanto
      if (d < (u.boss ? 7.5 : def.shape === 'salamandra' && !h.moving ? 2.4 : 8 * wakeMul(h)) && this.los(u.x, u.z, h.x, h.z)) this.wake(u);
      else return;
    }
    if (u.stun > 0 || u.freeze > 0) {
      u.moving = false;
      return;
    }
    const t = this.enemyTarget(u);
    const d = dist(u.x, u.z, t.x, t.z);
    const reach = u.range + u.r + t.r;
    const spd = this.speedOf(u) * dt;
    u.attackCd -= dt;
    u.aiT -= dt;
    u.aiT2 -= dt;

    if (def.ai === 'boss') {
      this.updateBoss(u, def, t, dt);
      return;
    }
    if (u.trait === 'evocatore' && u.eliteT !== undefined) {
      u.eliteT -= dt;
      if (u.eliteT <= 0) {
        u.eliteT = SUMMON_EVERY;
        this.eliteSummon(u, def);
      }
    }

    // Carica dell'orco: mira, poi scatta.
    if (u.state === 'carica-mira') {
      u.stateT -= dt;
      u.moving = false;
      if (u.stateT <= 0) {
        u.state = 'carica';
        u.stateT = 0.55;
      }
      return;
    }
    if (u.state === 'carica') {
      u.stateT -= dt;
      const moved = this.move(u, u.dirX * u.spd * 3.4 * dt, u.dirZ * u.spd * 3.4 * dt);
      u.moving = true;
      if (dist(u.x, u.z, t.x, t.z) < u.r + t.r + 0.2) {
        this.damage(u, t, this.atkOf(u) * 1.6);
        this.push(u, t, 1.5);
        u.state = 'idle';
      }
      if (u.stateT <= 0 || !moved) u.state = 'idle';
      return;
    }
    if (def.ai === 'carica' && u.aiT2 <= 0 && d > 2.5 && d < 7 && this.los(u.x, u.z, t.x, t.z)) {
      u.aiT2 = this.rng.range(4, 6);
      u.state = 'carica-mira';
      u.stateT = 0.6;
      const l = d || 1;
      u.dirX = (t.x - u.x) / l;
      u.dirZ = (t.z - u.z) / l;
      u.face = Math.atan2(u.dirX, u.dirZ);
      this.addZone({ kind: 'avviso', x: u.x + u.dirX * 3, z: u.z + u.dirZ * 3, r: 0.9, delay: 0.6, t: 0.01, once: true, color: '#ff5555' }, 'mostri');
      return;
    }

    // Sciamano: cura gli alleati vicini.
    if (def.ai === 'sciamano' && u.aiT <= 0) {
      u.aiT = 4.5;
      let healed = false;
      for (const o of this.units) {
        if (o.team !== 'mostri' || o.dead || o === u || dist(o.x, o.z, u.x, u.z) > 6) continue;
        if (o.hp < o.maxHp) {
          this.heal(o, o.maxHp * 0.25);
          healed = true;
        }
      }
      if (healed) {
        u.castAnim = 0;
        this.events.push({ k: 'boom', x: u.x, z: u.z, r: 6, color: '#c77dff' });
      }
    }

    if (u.ranged) {
      const sees = this.los(u.x, u.z, t.x, t.z);
      if (d > u.range - 0.5 || !sees) this.stepToward(u, t.x, t.z, spd);
      else if (d < 3.2) {
        // Indietreggia
        const l = d || 1;
        u.moving = this.move(u, (-(t.x - u.x) / l) * spd * 0.8, (-(t.z - u.z) / l) * spd * 0.8);
        u.face = Math.atan2(t.x - u.x, t.z - u.z);
      } else u.moving = false;
      if (sees && d <= u.range && u.attackCd <= 0) {
        u.attackCd = 1 / u.rate;
        u.atkAnim = 0;
        u.face = Math.atan2(t.x - u.x, t.z - u.z);
        if (def.ai === 'sciamano') this.shoot(u, 'magia', t.x - u.x, t.z - u.z, 6.5, this.atkOf(u), { r: 0.28, life: 1.3, slow: 0.35, color: '#c77dff' });
        else if (def.shape === 'cristallino') this.shoot(u, 'magia', t.x - u.x, t.z - u.z, 8, this.atkOf(u), { r: 0.26, life: 1.1, slow: 0.2, color: '#9fe7ff' });
        else if (def.shape === 'rospo') this.shoot(u, 'magia', t.x - u.x, t.z - u.z, 7, this.atkOf(u), { r: 0.26, life: 1.1, slow: 0.25, color: '#b6f23a' });
        // la lanterna sputa un lapillo lento e grosso che scoppia dove arriva
        else if (def.shape === 'lanterna') this.shoot(u, 'fuoco', t.x - u.x, t.z - u.z, 6, this.atkOf(u) * 0.8, { r: 0.32, life: 1.25, color: '#ffb84a', splash: { r: 1.1, mul: 0.5 } });
        else this.shoot(u, 'osso', t.x - u.x, t.z - u.z, 9, this.atkOf(u), { r: 0.2, life: 1, color: '#f1e9d2' });
      }
      return;
    }

    // Mischia (topi, scheletri, melme, ragni, pipistrelli, orchi)
    if (u.state === 'attacco') {
      u.stateT -= dt;
      u.moving = false;
      if (u.stateT <= 0) {
        u.state = 'idle';
        u.atkAnim = 0;
        // i mostri alternano due colpi diversi (solo l'animazione cambia)
        u.combo = u.combo === 1 ? 2 : 1;
        const sound: SoundId = def.shape === 'melma' ? 'melma' : def.shape === 'pipistrello' ? 'ali' : def.shape === 'scheletro' || def.shape === 'ossario' ? 'ossa' : def.shape === 'automa' ? 'ingranaggio' : def.shape === 'orco' || def.shape === 'golem-roccia' || def.shape === 'cinghiale' ? 'tonfo' : def.shape === 'fantasma' ? 'gelo' : 'morso';
        this.events.push({ k: 'suono', s: sound });
        this.events.push({ k: 'fendente', id: u.id, x: u.x, z: u.z, face: u.face, r: u.range + u.r + 0.3, color: def.accent, big: u.elite || def.shape === 'orco' || def.shape === 'automa' || def.shape === 'golem-roccia', flip: u.id % 2 === 0 });
        if (dist(u.x, u.z, t.x, t.z) <= reach + 0.35) this.damage(u, t, this.atkOf(u));
      }
      return;
    }
    // in branco: al massimo tre alla volta addosso allo stesso eroe, gli altri lo accerchiano
    // aspettando il loro turno (e chi è più vicino lascia il posto quando cade)
    if (!u.elite && d < reach + 2.2) {
      let close = 0;
      for (const o of this.units) {
        if (o === u || o.dead || o.team !== 'mostri' || o.ranged || !o.awake) continue;
        const od = dist(o.x, o.z, t.x, t.z);
        if (od < d && od < reach + 0.9) close++;
      }
      if (close >= 3) {
        const a = Math.atan2(u.x - t.x, u.z - t.z) + dt * 0.7 * (u.id % 2 ? 1 : -1);
        const rr = reach + 1.4;
        this.stepToward(u, t.x + Math.sin(a) * rr, t.z + Math.cos(a) * rr, spd * 0.75, false);
        u.face = Math.atan2(t.x - u.x, t.z - u.z);
        return;
      }
    }
    if (d <= reach) {
      u.moving = false;
      u.face = Math.atan2(t.x - u.x, t.z - u.z);
      if (u.attackCd <= 0) {
        u.attackCd = 1 / u.rate;
        u.state = 'attacco';
        // colpi pesanti: carica più lunga e un cerchio rosso a terra dove arriverà il colpo
        const heavy = u.elite || def.shape === 'orco' || def.shape === 'automa' || def.shape === 'golem-roccia' || def.shape === 'cinghiale';
        u.stateT = heavy ? 0.62 : 0.38;
        if (heavy) {
          const rr = (u.range + u.r) * 0.6;
          this.addZone({ kind: 'avviso', x: u.x + Math.sin(u.face) * rr, z: u.z + Math.cos(u.face) * rr, r: rr + 0.35, delay: u.stateT, t: 0.01, once: true, color: '#ff5555' }, 'mostri');
        }
        // la vera animazione parte al colpo: qui si carica
        u.castAnim = 0;
        this.events.push({ k: 'carica-colpo', id: u.id });
      }
      return;
    }
    if (def.ai === 'volante') {
      // Volo a zig-zag
      const l = d || 1;
      const px = -(t.z - u.z) / l;
      const pz = (t.x - u.x) / l;
      const wob = Math.sin(this.time * 5 + u.id) * 0.8;
      const tx = t.x + px * wob * Math.min(d, 3);
      const tz = t.z + pz * wob * Math.min(d, 3);
      this.stepToward(u, tx, tz, spd);
      return;
    }
    this.stepToward(u, t.x, t.z, spd);
  }

  /** racconta a chi disegna la mossa appena scelta: tempi e bersaglio veri, presi da quello che ha messo in campo */
  private dichiara(u: Unit, n: number, prima: number) {
    if (ERRANTE_BY_ID[u.defId]) return; // i giganti hanno i loro gesti (render/barru.ts)
    let w = u.state === 'salto' || u.state === 'carica-mira' ? u.stateT : Infinity;
    let onda = false;
    if (w === Infinity)
      for (let i = prima; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (z.dmg > 0 && z.delay < w) (w = z.delay), (onda = z.kind === 'onda');
      }
    const tipo = u.state === 'salto' ? 'salto' : u.state === 'carica-mira' ? 'corsa' : w === Infinity ? 'subito' : onda ? 'onda' : 'zona';
    this.events.push({ k: 'mossa', id: u.id, n, w: w === Infinity ? 0 : w, tipo, x: tipo === 'salto' ? u.dirX : u.x, z: tipo === 'salto' ? u.dirZ : u.z });
  }

  private updateBoss(u: Unit, def: EnemyDef, t: Unit, dt: number) {
    const enraged = u.hp < u.maxHp * 0.5;
    const cdMul = enraged ? 0.65 : 1;
    const atk = this.atkOf(u);
    const d = dist(u.x, u.z, t.x, t.z);
    const reach = u.range + u.r + t.r;

    if (u.state === 'gesto') {
      // il gesto "ma che vuoi?": fermo, rivolto all'eroe, mentre il colpo avvisato si carica
      u.stateT -= dt;
      u.moving = false;
      u.face = Math.atan2(t.x - u.x, t.z - u.z);
      if (u.stateT <= 0) u.state = 'idle';
      return;
    }
    if (u.state === 'carica-mira' || u.state === 'salto') {
      u.stateT -= dt;
      u.moving = false;
      if (u.stateT <= 0) {
        if (u.state === 'carica-mira') {
          u.state = 'carica';
          u.stateT = 0.8;
        } else {
          // Atterraggio del salto (regina ragno)
          const p = this.freeSpot(u.dirX, u.dirZ, u.r);
          u.x = p.x;
          u.z = p.z;
          u.state = 'idle';
        }
      }
      return;
    }
    if (u.state === 'carica') {
      u.stateT -= dt;
      const moved = this.move(u, u.dirX * 10 * dt, u.dirZ * 10 * dt);
      u.moving = true;
      for (const o of this.units) {
        if (o.team === 'eroi' && !o.dead && dist(o.x, o.z, u.x, u.z) < u.r + o.r + 0.1) {
          this.damage(u, o, atk * 1.8);
          this.push(u, o, 2);
          u.state = 'idle';
          break;
        }
      }
      if (u.stateT <= 0 || !moved) {
        if (!moved) {
          this.stun(u, 1.2);
          this.events.push({ k: 'scuoti', amount: 0.3 });
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Stordito!', color: '#ffd166' });
        }
        u.state = 'idle';
      }
      return;
    }
    if (u.state === 'attacco') {
      u.stateT -= dt;
      if (u.stateT <= 0) {
        u.state = 'idle';
        if (dist(u.x, u.z, t.x, t.z) <= reach + 0.5) this.damage(u, t, atk);
      }
      return;
    }

    // Mosse speciali a turno
    if (u.aiT <= 0) {
      u.aiT = this.rng.range(4.5, 6) * cdMul;
      u.castAnim = 0;
      const move = u.aiT2 > 0 ? 0 : 1;
      u.aiT2 = move ? 3 : 0;
      const prima = this.zones.length;
      this.bossSpecial(u, def, t, move, enraged);
      this.dichiara(u, move, prima);
      if (u.rank) this.rankStrike(u, def, t, enraged);
      return;
    }

    if (d <= reach) {
      u.moving = false;
      u.face = Math.atan2(t.x - u.x, t.z - u.z);
      if (u.attackCd <= 0) {
        u.attackCd = 1 / u.rate;
        u.state = 'attacco';
        u.stateT = 0.55;
        u.atkAnim = 0;
        this.events.push({ k: 'carica-colpo', id: u.id });
        const rr = (u.range + u.r) * 0.6;
        this.addZone({ kind: 'avviso', x: u.x + Math.sin(u.face) * rr, z: u.z + Math.cos(u.face) * rr, r: rr + 0.4, delay: u.stateT, t: 0.01, once: true, color: '#ff4040' }, 'mostri');
      }
    } else {
      this.stepToward(u, t.x, t.z, this.speedOf(u) * (enraged ? 1.2 : 1) * dt);
    }
  }

  /**
   * Il colpo in più dei boss che tornano (rivincite): dopo ogni mossa speciale, una corona di
   * scoppi del colore del boss si accende attorno all'eroe e scoppia poco dopo (anticipata, si
   * schiva). Dal grado III anche un'onda che parte dal boss, al grado V una raggiera di colpi.
   */
  private rankStrike(u: Unit, def: EnemyDef, t: Unit, enraged: boolean) {
    const r = u.rank ?? 0;
    if (r <= 0) return;
    const atk = this.atkOf(u);
    const n = 3 + Math.min(4, r) + (enraged ? 1 : 0);
    const off = this.rng.range(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2;
      this.addZone({ kind: 'esplosione', x: t.x + Math.cos(a) * 2.3, z: t.z + Math.sin(a) * 2.3, r: 1.05, delay: 1.7 + i * 0.07, t: 0.05, dmg: atk * 0.85, stun: 0.25, once: true, color: def.accent, style: 'vuoto' }, 'mostri');
    }
    if (r >= 3) this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 3.4 + r * 0.15, delay: 2.4, t: 0.05, dmg: atk * 1.2, once: true, color: def.accent, style: 'ombra' }, 'mostri');
    if (r >= 5) this.delayed.push({ t: 2.9, fn: () => {
      if (u.dead) return;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.shoot(u, 'magia', Math.sin(a), Math.cos(a), 5.5, atk * 0.6, { r: 0.3, life: 2, color: def.accent });
      }
    } });
  }

  /** Il campione evocatore chiama piccoli della sua razza (al massimo SUMMON_MAX in giro). */
  private eliteSummon(u: Unit, def: EnemyDef) {
    let near = 0;
    for (const o of this.units) if (o.team === 'mostri' && !o.dead && o.small && dist(o.x, o.z, u.x, u.z) < 10) near++;
    const n = Math.min(2, SUMMON_MAX - near);
    if (n <= 0) return;
    u.castAnim = 0;
    const col = TRAITS.evocatore.color;
    this.events.push({ k: 'boom', x: u.x, z: u.z, r: 1.4 * u.scale, color: col });
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const p = this.freeSpotNear(u.x + Math.cos(a) * 1.6, u.z + Math.sin(a) * 1.6, def.radius * 0.65);
      const m = this.spawnEnemy(def, p.x, p.z, floorScale(u.tier), true, u.tier);
      m.awake = true;
      m.coins = 0;
      m.homeX = u.homeX;
      m.homeZ = u.homeZ;
      this.events.push({ k: 'boom', x: m.x, z: m.z, r: 0.7, color: col });
    }
  }

  private bossSpecial(u: Unit, def: EnemyDef, t: Unit, move: number, enraged: boolean) {
    const atk = this.atkOf(u);
    const aimAt = (x: number, z: number) => {
      const l = dist(u.x, u.z, x, z) || 1;
      u.dirX = (x - u.x) / l;
      u.dirZ = (z - u.z) / l;
      u.face = Math.atan2(u.dirX, u.dirZ);
    };
    const minion = (id: string, n: number) => {
      const e = ENEMY_BY_ID[id];
      for (let i = 0; i < n; i++) {
        const a = this.rng.range(0, Math.PI * 2);
        const m = this.spawnEnemy(e, u.x + Math.cos(a) * 2, u.z + Math.sin(a) * 2);
        const p = this.freeSpot(m.x, m.z, m.r);
        m.x = p.x;
        m.z = p.z;
        m.awake = true;
        m.coins = 0;
        this.events.push({ k: 'boom', x: m.x, z: m.z, r: 0.8, color: def.accent });
      }
    };
    const ring = (n: number, kind: Projectile['kind'], speed: number, color: string, k = 0.8) => {
      const off = this.rng.range(0, Math.PI);
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        this.shoot(u, kind, Math.sin(a), Math.cos(a), speed, atk * k, { r: 0.3, life: 2.2, color });
      }
    };
    const errante = ERRANTE_BY_ID[def.id];
    if (errante) {
      errante.special({
        atk,
        u,
        t,
        move,
        enraged,
        rng: this.rng,
        zone: (z) => this.addZone(z, 'mostri'),
        ring,
        minion,
        aimAt,
        text: (s, color) => this.events.push({ k: 'testo', x: u.x, z: u.z + 0.5, text: s, color }),
        shake: (amount) => this.events.push({ k: 'scuoti', amount }),
        palla: (pts) => this.events.push({ k: 'gigante', what: 'palla', chi: def.id, id: u.id, x: u.x, z: u.z, pts }),
        fx: (what, ph, tx, tz) => this.events.push({ k: 'gigante', what, chi: def.id, id: u.id, x: u.x, z: u.z, ph, tx, tz }),
        later: (t, fn) => this.delayed.push({ t, fn: () => !u.dead && fn() }),
      });
      return;
    }
    if (def.id === 'boss-vigilio') {
      // boss finale della storia: tre fasi (src/game/vigilio.ts)
      vigilioSpecial({ atk, u, t, move, enraged, rng: this.rng, zone: (z) => this.addZone(z, 'mostri'), ring, minion, aimAt, text: (s, color) => this.events.push({ k: 'testo', x: u.x, z: u.z, text: s, color }), shake: (amount) => this.events.push({ k: 'scuoti', amount }) });
      return;
    }
    if (def.id === 'boss-custode') {
      const aiutanti = this.units.filter((o) => o.team === 'mostri' && !o.dead && o.defId === 'automa').length;
      custodeSpecial({ atk, u, t, move, enraged, rng: this.rng, aiutanti, zone: (z) => this.addZone(z, 'mostri'), minion, aimAt, text: (s, color) => this.events.push({ k: 'testo', x: u.x, z: u.z - 2.6, text: s, color }), shake: (amount) => this.events.push({ k: 'scuoti', amount }) });
      return;
    }
    switch (def.shape) {
      case 'boss-ratto':
        if (move === 0) {
          minion('topo', enraged ? 4 : 3);
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Squitt!', color: def.accent });
        } else {
          aimAt(t.x, t.z);
          u.state = 'carica-mira';
          u.stateT = 0.8;
          this.addZone({ kind: 'avviso', x: u.x + u.dirX * 4, z: u.z + u.dirZ * 4, r: 1.3, delay: 0.8, t: 0.01, once: true, color: '#ff5555' }, 'mostri');
        }
        break;
      case 'boss-cavaliere':
        if (move === 0) {
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 3.2, delay: 0.9, t: 0.05, dmg: atk * 1.6, once: true, color: '#ff4d4d' }, 'mostri');
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Attento!', color: '#ff8080' });
        } else {
          ring(enraged ? 16 : 12, 'osso', 6, '#f1e9d2');
        }
        break;
      case 'boss-ragno':
        if (move === 0) {
          for (let i = 0; i < (enraged ? 3 : 2); i++) {
            const x = t.x + this.rng.range(-2, 2);
            const z = t.z + this.rng.range(-2, 2);
            this.addZone({ kind: 'ragnatela', x, z, r: 1.6, delay: 0.5, t: 5, tick: 0.25, slow: 0.55, dmg: atk * 0.1, color: '#e0e0ff' }, 'mostri');
          }
          minion('ragno', 2);
        } else {
          u.state = 'salto';
          u.stateT = 1.0;
          u.dirX = t.x;
          u.dirZ = t.z;
          this.addZone({ kind: 'salto', x: t.x, z: t.z, r: 2.2, delay: 1.0, t: 0.05, dmg: atk * 1.8, once: true, color: '#ff0054' }, 'mostri');
        }
        break;
      case 'boss-ares':
        if (move === 0) {
          // si acquatta, scodinzola e balza sopra di te: atterra in un'esplosione di brace
          // e lascia una corona di pozze di fuoco tutt'intorno
          u.state = 'salto';
          u.stateT = 1.1;
          u.face = Math.atan2(t.x - u.x, t.z - u.z);
          u.dirX = t.x;
          u.dirZ = t.z;
          this.addZone({ kind: 'salto', x: t.x, z: t.z, r: 2.3, delay: 1.1, t: 0.05, dmg: atk * 1.8, stun: 0.4, once: true, color: '#ff8a1e' }, 'mostri');
          const n = enraged ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const an = (i / n) * Math.PI * 2 + this.rng.range(0, 0.6);
            this.addZone({ kind: 'lava', x: t.x + Math.cos(an) * 2.9, z: t.z + Math.sin(an) * 2.9, r: 1.0, delay: 1.3, t: 3.5, tick: 0.5, dmg: atk * 0.3, color: '#ff6a1a' }, 'mostri');
          }
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Ares si acquatta…', color: def.accent });
        } else {
          // ruggito di brace: un ventaglio di palle di fuoco, poi un'onda di calore che ti respinge
          aimAt(t.x, t.z);
          const base = Math.atan2(t.x - u.x, t.z - u.z);
          const n = enraged ? 9 : 7;
          for (let i = 0; i < n; i++) {
            const an = base + (i / (n - 1) - 0.5) * 1.3;
            this.shoot(u, 'fuoco', Math.sin(an), Math.cos(an), 6.5, atk * 0.75, { r: 0.32, life: 1.8, color: '#ff8a1e' });
          }
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 3.8, delay: 1.0, t: 0.05, dmg: atk * 1.4, once: true, color: '#ffb347' }, 'mostri');
          if (enraged) minion('diavoletto', 2);
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'ROOOAAAR!', color: '#ffe066' });
        }
        break;
      case 'boss-golem':
        if (move === 0) {
          for (let i = 0; i < (enraged ? 4 : 3); i++) {
            const x = t.x + this.rng.range(-2.5, 2.5);
            const z = t.z + this.rng.range(-2.5, 2.5);
            this.addZone({ kind: 'lava', x, z, r: 1.5, delay: 1.0, t: 4, tick: 0.5, dmg: atk * 0.35, color: '#ff6b00' }, 'mostri');
          }
        } else {
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 4.2, delay: 1.0, t: 0.05, dmg: atk * 1.7, stun: 0.5, once: true, color: '#ff6b00' }, 'mostri');
          ring(enraged ? 14 : 10, 'fuoco', 5.5, '#ff8c42', 0.7);
        }
        break;
      case 'boss-scorpione':
        if (move === 0) {
          // il pungiglione si pianta nella sabbia: geyser di sabbia in fila verso di te
          aimAt(t.x, t.z);
          const n = enraged ? 7 : 5;
          for (let i = 1; i <= n; i++) {
            const d = 1.2 + i * 1.25;
            this.addZone({ kind: 'esplosione', x: u.x + u.dirX * d, z: u.z + u.dirZ * d, r: 1.35, delay: 0.7 + i * 0.13, t: 0.05, dmg: atk * 1.3, stun: 0.25, once: true, color: '#e8c070', style: 'sabbia' }, 'mostri');
          }
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'La sabbia trema!', color: def.accent });
        } else {
          // spruzzo di aculei d'oro tutto attorno, e dalla sabbia escono i suoi figli
          ring(enraged ? 16 : 12, 'dardo', 6, '#ffd23f', 0.7);
          if (enraged) minion('scorpione', 2);
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 3, delay: 0.8, t: 0.05, dmg: atk * 1.4, once: true, color: '#ffb347', style: 'sabbia' }, 'mostri');
        }
        break;
      case 'boss-wyrm':
        if (move === 0) {
          // soffio di brina: un ventaglio di schegge di ghiaccio che congelano
          aimAt(t.x, t.z);
          const n = enraged ? 9 : 7;
          const base = Math.atan2(u.dirX, u.dirZ);
          for (let i = 0; i < n; i++) {
            const a = base + (i / (n - 1) - 0.5) * 1.1;
            this.shoot(u, 'gelo', Math.sin(a), Math.cos(a), 6.5, atk * 0.75, { r: 0.32, life: 1.6, freeze: 0.9, color: '#bfe8ff' });
          }
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Soffio di brina!', color: def.accent });
        } else {
          // pioggia di stalattiti attorno a te, poi un'onda di gelo
          for (let i = 0; i < (enraged ? 5 : 4); i++) {
            const x = t.x + this.rng.range(-2.6, 2.6);
            const z = t.z + this.rng.range(-2.6, 2.6);
            this.addZone({ kind: 'esplosione', x, z, r: 1.3, delay: 1.0 + i * 0.12, t: 0.05, dmg: atk * 1.2, stun: 0.4, once: true, color: '#bfe8ff', style: 'gelo' }, 'mostri');
          }
          if (enraged) this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 3.6, delay: 1.1, t: 0.05, dmg: atk * 1.3, once: true, color: '#9fe7ff', style: 'gelo' }, 'mostri');
        }
        break;
      case 'boss-troll':
        if (move === 0) {
          // la clava si abbatte: tre onde d'urto in fila davanti a lui, e la volta perde massi
          aimAt(t.x, t.z);
          for (let i = 1; i <= (enraged ? 4 : 3); i++) {
            const d = i * 1.6;
            this.addZone({ kind: 'esplosione', x: u.x + u.dirX * d, z: u.z + u.dirZ * d, r: 1.5, delay: 0.75 + i * 0.16, t: 0.05, dmg: atk * 1.35, stun: 0.45, once: true, color: '#c8a878', style: 'sabbia' }, 'mostri');
          }
          for (let i = 0; i < (enraged ? 4 : 2); i++) this.addZone({ kind: 'esplosione', x: t.x + this.rng.range(-3, 3), z: t.z + this.rng.range(-3, 3), r: 1.1, delay: 1.3 + i * 0.15, t: 0.05, dmg: atk, stun: 0.3, once: true, color: '#8a7a6a', style: 'sabbia' }, 'mostri');
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'GRUMOLO SCHIACCIA!', color: def.accent });
        } else {
          // ruggito: chiama i goblin e fa tremare la grotta tutt'intorno
          minion('goblin', enraged ? 3 : 2);
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 4, delay: 1.0, t: 0.05, dmg: atk * 1.5, stun: 0.5, once: true, color: '#d8c878' }, 'mostri');
        }
        break;
      case 'boss-cristallo':
        if (move === 0) {
          // pioggia di schegge: una raggiera di cristalli taglienti, poi spuntoni dal pavimento
          ring(enraged ? 16 : 12, 'magia', 6, '#9fe7ff', 0.65);
          for (let i = 0; i < (enraged ? 5 : 3); i++) {
            this.addZone({ kind: 'esplosione', x: t.x + this.rng.range(-2.4, 2.4), z: t.z + this.rng.range(-2.4, 2.4), r: 1.2, delay: 1.0 + i * 0.14, t: 0.05, dmg: atk * 1.2, stun: 0.3, once: true, color: '#c8a8ff', style: 'gelo' }, 'mostri');
          }
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Il cristallo canta…', color: def.accent });
        } else {
          // si richiude e risplende: nasce un cristallo vivente, un'onda di luce ti spinge via
          minion('cristallino', enraged ? 2 : 1);
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 4.4, delay: 1.1, t: 0.05, dmg: atk * 1.6, slow: 0.4, once: true, color: '#e0b0ff', style: 'gelo' }, 'mostri');
        }
        break;
      case 'boss-verme':
        if (move === 0) {
          // si inabissa e riemerge sotto di te: la sabbia si gonfia, poi esplode
          aimAt(t.x, t.z);
          this.addZone({ kind: 'esplosione', x: t.x, z: t.z, r: 2, delay: 1.1, t: 0.05, dmg: atk * 1.8, stun: 0.6, once: true, color: '#e8c070', style: 'sabbia' }, 'mostri');
          for (let i = 0; i < (enraged ? 6 : 4); i++) {
            const a = (i / (enraged ? 6 : 4)) * Math.PI * 2;
            this.addZone({ kind: 'esplosione', x: t.x + Math.cos(a) * 2.6, z: t.z + Math.sin(a) * 2.6, r: 1.1, delay: 1.5, t: 0.05, dmg: atk, once: true, color: '#d8a860', style: 'sabbia' }, 'mostri');
          }
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'La terra si apre!', color: def.accent });
        } else {
          // sputa acido a ventaglio e lascia pozze che bruciano
          const base = Math.atan2(t.x - u.x, t.z - u.z);
          const n = enraged ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const a = base + (i / (n - 1) - 0.5) * 1.0;
            this.shoot(u, 'magia', Math.sin(a), Math.cos(a), 6.5, atk * 0.7, { r: 0.3, life: 1.5, slow: 0.3, color: '#d6ff4a' });
          }
          for (let i = 0; i < 2; i++) this.addZone({ kind: 'lava', x: t.x + this.rng.range(-2, 2), z: t.z + this.rng.range(-2, 2), r: 1.4, delay: 0.9, t: 4, tick: 0.5, dmg: atk * 0.3, color: '#b6f23a' }, 'mostri');
          if (enraged) minion('verme', 1);
        }
        break;
      case 'boss-spore':
        if (move === 0) {
          // nubi di spore velenose che restano a terra e rallentano
          for (let i = 0; i < (enraged ? 4 : 3); i++) {
            const x = t.x + this.rng.range(-2.4, 2.4);
            const z = t.z + this.rng.range(-2.4, 2.4);
            this.addZone({ kind: 'lava', x, z, r: 1.6, delay: 0.9, t: 5, tick: 0.5, slow: 0.4, dmg: atk * 0.3, color: '#7dffb0' }, 'mostri');
          }
          minion('fungo', enraged ? 3 : 2);
          this.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Respira, piccolo…', color: def.accent });
        } else {
          // le radici esplodono dal terreno tutto attorno, e una corona di spore parte a raggiera
          this.addZone({ kind: 'onda', x: u.x, z: u.z, r: 4, delay: 1.0, t: 0.05, dmg: atk * 1.6, stun: 0.5, once: true, color: '#b46aff', style: 'veleno' }, 'mostri');
          ring(enraged ? 14 : 10, 'magia', 5, '#7dffb0', 0.65);
        }
        break;
    }
  }

  private swing: { hit: Set<number>; at: Unit[] } | null = null;

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.homing) this.steer(p, dt);
      const steps = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vz) * dt) / 0.25));
      for (let s = 0; s < steps && p.life > 0; s++) {
        p.x += (p.vx * dt) / steps;
        p.z += (p.vz * dt) / steps;
        // i colpi nemici si spengono sul confine delle zone sicure
        if (this.open && p.team === 'mostri' && this.riparo(p.x, p.z)) {
          p.life = 0;
          this.events.push({ k: 'boom', x: p.x, z: p.z, r: 0.35, color: '#9fe7ff' });
          break;
        }
        if (this.solidAt(p.x, p.z)) {
          p.life = 0;
          if (p.kind === 'pugno' || p.kind === 'fuoco') this.events.push({ k: 'boom', x: p.x, z: p.z, r: 0.6, color: p.color });
          break;
        }
        for (const u of this.units) {
          if (u.dead || p.hit.has(u.id)) continue;
          if (u.team === p.team && !(this.duel && u.kind === 'eroe' && u.id !== p.src && this.duelFoe(u, this.units.find((o) => o.id === p.src) ?? null))) continue;
          if (dist(p.x, p.z, u.x, u.z) > u.r + p.r) continue;
          p.hit.add(u.id);
          const src = this.units.find((o) => o.id === p.src) ?? null;
          this.damage(src && !src.dead ? src : null, u, p.dmg, { fromHit: true, canCrit: p.team === 'eroi' });
          if (p.push) this.push(p, u, p.push);
          if (p.stun) this.stun(u, p.stun);
          if (p.freeze) this.freezeU(u, p.freeze);
          if (p.slow) this.slowU(u, 1.5, p.slow);
          if (p.kind === 'pugno') this.events.push({ k: 'boom', x: p.x, z: p.z, r: 0.8, color: '#7ae7ff' });
          if (p.splash) {
            for (const f of this.foesInRadius(u.x, u.z, p.splash.r, p.team)) {
              if (f === u || p.hit.has(f.id)) continue;
              this.damage(src && !src.dead ? src : null, f, p.dmg * p.splash.mul, { canCrit: false });
            }
            this.events.push({ k: 'urto', x: u.x, z: u.z, r: p.splash.r, color: p.color, big: p.r > 0.3 });
          }
          if (p.style) {
            const l = Math.hypot(p.vx, p.vz) || 1;
            this.events.push({ k: 'tocco', x: u.x, z: u.z, style: p.style, color: p.color, big: p.r > 0.3, fx: p.vx / l, fz: p.vz / l, da: p.look });
          }
          // l'ingranaggio rimbalza sul nemico più vicino (danno al 40%)
          if (p.bounce && p.bounce > 0 && !p.pierce) {
            // salta su chi l'esplosione non ha già preso
            const sr = p.splash?.r ?? 0;
            const next = this.foesInRadius(u.x, u.z, 3.5, p.team)
              .filter((f) => !p.hit.has(f.id) && dist(u.x, u.z, f.x, f.z) > sr)
              .sort((a, b) => dist(u.x, u.z, a.x, a.z) - dist(u.x, u.z, b.x, b.z))[0];
            if (next) {
              const sp = Math.hypot(p.vx, p.vz);
              const d = dist(u.x, u.z, next.x, next.z) || 1;
              p.vx = ((next.x - u.x) / d) * sp;
              p.vz = ((next.z - u.z) / d) * sp;
              p.x = u.x;
              p.z = u.z;
              p.bounce -= 1;
              p.dmg *= 0.4;
              // l'esplosione resta al primo bersaglio: il rimbalzo colpisce solo chi prende in pieno
              p.splash = undefined;
              p.life = d / sp + 0.25;
              break;
            }
          }
          if (!p.pierce) {
            p.life = 0;
            break;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  /** I proiettili che inseguono piegano piano verso il nemico più vicino davanti a loro. */
  private steer(p: Projectile, dt: number) {
    const sp = Math.hypot(p.vx, p.vz) || 1;
    const fx = p.vx / sp;
    const fz = p.vz / sp;
    let best: Unit | null = null;
    let bs = Infinity;
    for (const f of this.foesInRadius(p.x, p.z, 4.5, p.team)) {
      if (p.hit.has(f.id)) continue;
      const dx = f.x - p.x;
      const dz = f.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      // solo chi sta davanti: niente giri della morte
      if ((dx * fx + dz * fz) / d < 0.1) continue;
      if (d < bs) {
        bs = d;
        best = f;
      }
    }
    if (!best) return;
    const want = Math.atan2(best.x - p.x, best.z - p.z);
    let da = want - Math.atan2(fx, fz);
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const a = Math.atan2(fx, fz) + Math.max(-p.homing! * dt, Math.min(p.homing! * dt, da));
    p.vx = Math.sin(a) * sp;
    p.vz = Math.cos(a) * sp;
  }

  private updateZones(dt: number) {
    for (const z of this.zones) {
      if (z.delay > 0) {
        z.delay -= dt;
        if (z.delay > 0) continue;
        if (z.kind === 'supernova' || z.kind === 'esplosione' || z.kind === 'stella' || z.kind === 'salto' || z.kind === 'onda') {
          this.events.push({ k: 'boom', x: z.x, z: z.z, r: z.r, color: z.color });
          this.events.push({ k: 'detonazione', kind: z.kind, x: z.x, z: z.z, r: z.r, color: z.color, team: z.team, style: z.style });
          this.events.push({ k: 'suono', s: 'esplosione' });
          this.events.push({ k: 'scuoti', amount: z.kind === 'supernova' ? 0.7 : z.kind === 'onda' ? 0.3 : 0.45 });
        }
      }
      z.t -= dt;
      if (z.once) {
        if (!z.done) {
          z.done = true;
          const src = z.team === 'eroi' ? this.heroOf(z.src) : this.units.find((u) => u.boss && !u.dead) ?? null;
          if (z.dmg > 0) {
            for (const u of this.units) {
              if (u.dead || u.team === z.team) continue;
              if (dist(z.x, z.z, u.x, u.z) > z.r + u.r) continue;
              if (z.team === 'mostri' && this.protetto(u)) continue;
              const got = this.damage(src, u, z.dmg, { canCrit: z.team === 'eroi' });
              if (z.stun && !((u.ifr ?? 0) > 0)) this.stun(u, z.stun);
              if (z.mods && src) this.uniqueHit(src, u, z.mods, typeof got === 'number' ? got : z.dmg);
            }
          }
        }
        continue;
      }
      // vortici e buchi neri: i nemici scivolano verso il centro
      if (z.pull && z.delay <= 0) {
        for (const u of this.units) {
          if (u.dead || u.team === z.team || u.boss || (z.team === 'mostri' && this.protetto(u))) continue;
          const d = dist(z.x, z.z, u.x, u.z);
          if (d > z.r * 1.7 || d < 0.35) continue;
          const k = Math.min(d - 0.3, z.pull * dt);
          this.move(u, ((z.x - u.x) / d) * k, ((z.z - u.z) / d) * k);
        }
      }
      z.tickT -= dt;
      if (z.tickT > 0) continue;
      z.tickT = z.tick;
      for (const u of this.units) {
        if (u.dead) continue;
        const inside = dist(z.x, z.z, u.x, u.z) <= z.r + u.r * 0.5;
        if (!inside || (z.team === 'mostri' && this.protetto(u))) continue;
        if (u.team === z.team) {
          if (z.heal > 0) this.heal(u, u.maxHp * z.heal);
        } else {
          if (z.dmg > 0) this.damage(z.team === 'eroi' ? this.heroOf(z.src) : null, u, z.dmg, { canCrit: false });
          if (z.slow > 0) this.slowU(u, z.tick + 0.3, z.slow);
          if (z.mods && z.team === 'eroi') this.uniqueHit(this.heroOf(z.src), u, z.mods, z.dmg);
        }
      }
    }
    this.zones = this.zones.filter((z) => z.delay > 0 || z.t > 0);
  }

  // ───────────────────────── pozioni e oggetti della mappa ─────────────────────────

  /**
   * Fame e resistenza del giocatore che si sta muovendo. Restituisce true se in questo istante
   * sta correndo davvero (c'è fiato e la fame non lo blocca).
   */
  /** a bordo si riposa: il fiato torna come camminando */
  tickNave(dt: number) {
    this.tickNeeds(dt, false);
  }
  private tickNeeds(dt: number, wantSprint: boolean): boolean {
    const n = this.needs;
    const h = this.hero;
    for (const b of n.boosts) {
      b.t -= dt;
      if (b.regen && !h.dead) this.heal(h, h.maxHp * b.regen * dt, false);
    }
    if (n.boosts.some((b) => b.t <= 0)) n.boosts = n.boosts.filter((b) => b.t > 0);
    const free = n.boosts.some((b) => b.staFree);
    const sprint = wantSprint && !n.exhausted && (n.sta > 0 || free);
    if (sprint && !n.sprinting) this.events.push({ k: 'atterraggio', x: h.x, z: h.z, r: 0.6 });
    n.sprinting = sprint;
    if (sprint) {
      if (!free) n.sta = Math.max(0, n.sta - STA_DRAIN * dt);
      n.staWait = 0.8;
      if (n.sta <= 0 && !free) {
        n.exhausted = true;
        n.sprinting = false;
        this.events.push({ k: 'stanco', x: h.x, z: h.z });
      }
    } else {
      n.staWait = Math.max(0, n.staWait - dt);
      if (n.staWait <= 0 && n.sta < STA_MAX) {
        const regen = STA_REGEN * (1 + n.boosts.reduce((a, b) => a + (b.staRegen ?? 0), 0)) * (n.hunger < HUNGER_LOW || n.thirst < HUNGER_LOW ? 0.5 : 1) * (h.moving ? 0.7 : 1);
        n.sta = Math.min(STA_MAX, n.sta + regen * dt);
      }
      if (n.exhausted && n.sta >= 35) n.exhausted = false;
    }
    // in due ognuno ha le sue (e chi è in un menu, al riparo, non le consuma).
    // Scendono sempre allo stesso ritmo: correre consuma solo la resistenza.
    if (!this.safe && !h.dead && !this.sheltered.has(this.team)) {
      const bh = n.hunger;
      const bt = n.thirst;
      n.hunger = Math.max(0, n.hunger - HUNGER_DRAIN * dt);
      n.thirst = Math.max(0, n.thirst - THIRST_DRAIN * dt);
      if (bh >= HUNGER_LOW && n.hunger < HUNGER_LOW && n.warned > HUNGER_LOW) {
        n.warned = HUNGER_LOW;
        this.events.push({ k: 'fame', level: 'bassa' });
      }
      if (bt >= HUNGER_LOW && n.thirst < HUNGER_LOW && n.warnedT > HUNGER_LOW) {
        n.warnedT = HUNGER_LOW;
        this.events.push({ k: 'fame', level: 'sete' });
      }
      if (n.hunger <= 0 || n.thirst <= 0) {
        // digiuno o sete: si perde un po' di vita, ma da sole non abbattono nessuno
        n.starveT += dt;
        if (n.starveT >= 4) {
          n.starveT = 0;
          const thirsty = n.thirst <= 0;
          if (thirsty ? n.warnedT > 0 : n.warned > 0) {
            if (thirsty) n.warnedT = 0;
            else n.warned = 0;
            this.events.push({ k: 'fame', level: thirsty ? 'secco' : 'vuota' });
          }
          const floor = h.maxHp * 0.15;
          if (h.hp > floor) {
            h.hp = Math.max(floor, h.hp - h.maxHp * 0.02);
            h.hitFlash = 0.15;
            this.events.push({ k: 'testo', x: h.x, z: h.z, text: thirsty ? 'Sete!' : 'Fame!', color: thirsty ? '#7fd6ff' : '#ffb347' });
          }
        }
      }
      if (n.hunger > HUNGER_LOW) n.warned = 100;
      if (n.thirst > HUNGER_LOW) n.warnedT = 100;
    }
    return n.sprinting;
  }

  /** Si può usare questo oggetto adesso? (null = sì, altrimenti il perché) */
  itemBlock(id: string): string | null {
    const it = ITEM_BY_ID[id];
    if (!it) return 'Oggetto sconosciuto';
    const h = this.hero;
    const n = this.needs;
    if (h.dead && !it.revive) return 'L’eroe in campo è a terra';
    if (it.lancio) return this.safe ? 'Qui non serve' : null;
    const fallen = this.team.some((s) => !s.alive);
    const useful =
      (it.heal && h.hp < h.maxHp - 1) || (it.revive && fallen) || (it.sta && n.sta < STA_MAX - 1) || (it.food && n.hunger < HUNGER_MAX - 1) || (it.drink && n.thirst < THIRST_MAX - 1) || it.boost;
    if (!useful) return it.kind === 'cibo' ? 'Sei già sazio' : it.kind === 'bevanda' ? 'Non hai sete' : 'Non serve adesso';
    return null;
  }

  /** Usa un oggetto della bisaccia (chi chiama lo toglie dall'inventario se va a buon fine). */
  useItem(id: string): boolean {
    if (this.itemBlock(id)) return false;
    const it = ITEM_BY_ID[id];
    if (it.lancio) return this.throwTool(it.lancio, it.name);
    const h = this.hero;
    const n = this.needs;
    if (it.revive) {
      for (const s of this.team) {
        if (s.alive) continue;
        s.alive = true;
        s.hp = Math.round(s.stats.hp * it.revive);
      }
      if (h.dead) {
        this.units = this.units.filter((u) => u !== h);
        this.hero = this.spawnHero(this.active, h.x, h.z);
      }
      this.events.push({ k: 'boom', x: this.hero.x, z: this.hero.z, r: 3, color: '#ffb347' });
      this.events.push({ k: 'scuoti', amount: 0.3 });
    }
    const hero = this.hero;
    if (it.heal) this.heal(hero, hero.maxHp * it.heal);
    if (it.sta) {
      n.sta = Math.min(STA_MAX, n.sta + it.sta);
      if (n.sta >= 35) n.exhausted = false;
    }
    if (it.food) n.hunger = Math.min(HUNGER_MAX, n.hunger + it.food);
    if (it.drink) n.thirst = Math.min(THIRST_MAX, n.thirst + it.drink);
    if (it.boost) {
      n.boosts = n.boosts.filter((b) => b.id !== it.boost!.id);
      n.boosts.push({ ...it.boost, t: it.boost.max });
    }
    if (it.kind === 'pozione') {
      hero.burn = 0;
      hero.bleed = 0;
    }
    const color = it.boost?.color ?? (it.kind === 'cibo' ? '#ffcf6a' : it.kind === 'bevanda' ? '#9fe7ff' : '#ff5d73');
    this.events.push({ k: 'consumo', id, kind: it.kind, x: hero.x, z: hero.z, color, name: it.name });
    this.events.push({ k: 'suono', s: it.kind === 'cibo' ? 'cibo' : 'pozione' });
    return true;
  }

  canUsePotion(): boolean {
    return this.run.potions > 0 && !this.hero.dead && this.hero.hp < this.hero.maxHp;
  }

  usePotion(): boolean {
    if (!this.canUsePotion()) return false;
    const h = this.hero;
    this.run.potions -= 1;
    this.heal(h, h.maxHp * POTION_HEAL);
    h.buffs.push({ id: 'pozione', t: 4, dr: 0.15 });
    h.burn = 0;
    h.bleed = 0;
    this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1, color: '#ff5d73' });
    this.events.push({ k: 'suono', s: 'pozione' });
    return true;
  }

  /** seduti su una sedia della locanda: posto e direzione */
  seat: { x: number; z: number; face: number; propId: number } | null = null;

  /** Ci si alza dalla sedia (muovendosi, attaccando o parando). */
  standUp() {
    if (!this.seat) return;
    const s = this.seat;
    this.seat = null;
    this.hero.sit = false;
    // un passo avanti, così non si resta dentro la sedia
    this.hero.x = s.x + Math.sin(s.face) * 0.15;
    this.hero.z = s.z + Math.cos(s.face) * 0.15;
    this.events.push({ k: 'atterraggio', x: this.hero.x, z: this.hero.z, r: 0.4 });
  }

  /**
   * Una dormita: tutta la squadra in piedi e in piena salute, stati negativi via, resistenza piena.
   * Con un prezzo (la stanza della locanda) paga prima: false se non bastano le monete.
   */
  rest(cost = 0, x = this.hero.x, z = this.hero.z): boolean {
    if (cost > 0 && !this.spend(cost)) return false;
    const h = this.hero;
    for (const s of this.team) {
      s.alive = true;
      s.hp = s.stats.hp;
      s.faithUsed = false;
    }
    h.hp = h.maxHp;
    h.burn = h.bleed = h.stun = h.freeze = h.slow = 0;
    const n = this.needs;
    n.sta = STA_MAX;
    n.exhausted = false;
    this.events.push({ k: 'riposo', x, z });
    this.events.push({ k: 'suono', s: 'terme' });
    return true;
  }

  /** L'oggetto usabile più vicino all'eroe (i vasi si rompono da soli). */
  nearProp(): Prop | null {
    const h = this.hero;
    let best: Prop | null = null;
    let bd = 1.35;
    // sulla scala della Torre di Guardia non si usa niente finché non si arriva
    if ((h.climb ?? 0) > 0) return null;
    for (const p of this.props) {
      // quasi tutti sono lontani: si scartano subito (questo giro si fa più volte a fotogramma)
      if (Math.abs(p.x - h.x) >= bd || Math.abs(p.z - h.z) >= bd) continue;
      // i bauli del secondo giocatore li tiene il suo salvataggio: per lui un baule aperto da chi ospita è ancora chiuso
      if ((p.used && !(this.flipped && p.kind === 'scrigno')) || p.kind === 'vaso' || p.kind === 'barile') continue;
      // in barca non si usa quello che sta a riva
      if (h.nave) continue;
      // seduti, le sedie non chiedono di sedersi di nuovo: ci si alza muovendosi
      if (this.seat && p.kind === 'sedia') continue;
      // in cima alla Torre di Guardia si usano solo le cose della terrazza, e da terra solo quelle di terra
      if (onTower(this.d, p.x, p.z) !== onTerrace(this.d, h.x, h.z)) continue;
      const d = dist(p.x, p.z, h.x, h.z);
      if (d < bd) (bd = d), (best = p);
    }
    return best;
  }

  /** Testo del pulsante "usa" per un oggetto, con il costo se serve. */
  propLabel(p: Prop): string {
    if (p.kind === 'altare' && p.variant) return `${PROP_INFO.altare.action}: ${ALTAR_INFO[p.variant].text}`;
    if (p.kind === 'ingresso' && p.name) return `Entra: ${p.name}`;
    if (p.kind === 'scrigno') return 'Apri il baule';
    if (p.cost) return `${PROP_INFO[p.kind].action} (${p.cost} monete)`;
    return PROP_INFO[p.kind].action;
  }

  private bless(name: string, b: Partial<RunBonus>) {
    const r = this.run.bonus;
    for (const k of Object.keys(b) as (keyof RunBonus)[]) r[k] = Math.round((r[k] + (b[k] ?? 0)) * 1000) / 1000;
    r.cdr = Math.min(0.5, r.cdr);
    this.run.blessings.push(name);
    this.applyRunBonus(this.hero);
  }

  private spend(cost: number): boolean {
    // il secondo giocatore paga dal suo borsello, sul suo telefono, prima di mandare il comando
    if (this.flipped) return true;
    const bank = coinBank ? Math.max(0, coinBank.coins()) : 0;
    if (this.coins + this.run.coins + bank < cost) return false;
    let left = cost;
    const fromFloor = Math.min(this.coins, left);
    this.coins -= fromFloor;
    left -= fromFloor;
    const fromRun = Math.min(Math.max(0, this.run.coins), left);
    this.run.coins -= fromRun;
    left -= fromRun;
    if (left > 0 && coinBank) coinBank.take(left);
    return true;
  }

  useProp(p: Prop): boolean {
    if (p.used) return false;
    const h = this.hero;
    const say = (text: string, color: string) => this.events.push({ k: 'oggetto', id: p.id, kind: p.kind, text, color, x: p.x, z: p.z });
    switch (p.kind) {
      case 'altare': {
        const a = ALTAR_INFO[p.variant ?? 'forza'];
        const v = p.variant ?? 'forza';
        this.bless(a.name, v === 'forza' ? { atk: 0.08 } : v === 'pietra' ? { dr: 0.06 } : v === 'furia' ? { rate: 0.08 } : v === 'occhio' ? { crit: 0.04 } : { spd: 0.06 });
        say(`${a.text} per questa discesa`, a.color);
        this.events.push({ k: 'suono', s: 'altare' });
        break;
      }
      case 'terme':
        if (this.run.springUsed) {
          say('Le terme sono già fredde: si usano una volta per discesa', '#9fb0c4');
          return false;
        }
        this.run.springUsed = true;
        for (const s of this.team) if (s.alive) s.hp = s.stats.hp;
        h.hp = h.maxHp;
        h.burn = h.bleed = h.slow = 0;
        say('Vita della squadra al massimo!', '#7dffb0');
        this.events.push({ k: 'suono', s: 'terme' });
        this.events.push({ k: 'danno', x: h.x, z: h.z, amount: h.maxHp, crit: false, team: 'eroi', heal: true });
        break;
      case 'fontana': {
        const slot = this.team[this.active];
        slot.ult = ULT_MAX;
        say('Suprema pronta!', '#c77dff');
        this.events.push({ k: 'suono', s: 'magia' });
        break;
      }
      case 'altare-sangue':
        h.hp = Math.max(1, h.hp - h.maxHp * 0.3);
        this.events.push({ k: 'danno', x: h.x, z: h.z, amount: Math.round(h.maxHp * 0.3), crit: false, team: 'eroi' });
        this.bless('Patto di sangue', { atk: 0.12, lifesteal: 0.05 });
        say('Attacco +12% e furto di vita +5% per questa discesa', '#ff3355');
        this.events.push({ k: 'suono', s: 'maledizione' });
        break;
      case 'bara': {
        const pool = Object.values(ENEMY_BY_ID).filter((e) => !e.boss && e.from <= Math.max(2, this.floor) && e.ai !== 'melma');
        const def = pool[Math.floor(this.rng.range(0, pool.length))] ?? ENEMY_BY_ID.scheletro;
        const spot = this.freeSpot(p.x, p.z + 1, 0.5);
        const e = this.spawnEnemy(def, spot.x, spot.z);
        this.makeElite(e, 3.2);
        e.awake = true;
        say('Un campione maledetto si risveglia!', '#c77dff');
        this.events.push({ k: 'suono', s: 'maledizione' });
        this.events.push({ k: 'scuoti', amount: 0.3 });
        break;
      }
      case 'pozzo': {
        if (!this.spend(p.cost)) {
          say(`Servono ${p.cost} monete`, '#ffd166');
          return false;
        }
        const roll = this.rng.range(0, 1);
        if (roll < 0.3) {
          this.run.potions = Math.min(MAX_POTIONS, this.run.potions + 2);
          say('+2 pozioni', '#ff5d73');
        } else if (roll < 0.55) {
          this.bless('Desiderio di forza', { atk: 0.06, crit: 0.02 });
          say('Attacco +6% e critico +2% per questa discesa', '#ffd166');
        } else if (roll < 0.8) {
          this.bless('Desiderio di quiete', { cdr: 0.08 });
          say('Abilità più rapide dell’8% per questa discesa', '#9fe7ff');
        } else {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            this.pickups.push({ id: this.nextId++, kind: 'moneta', x: p.x + Math.cos(a) * 1.2, z: p.z + Math.sin(a) * 1.2, value: Math.ceil((p.cost * 2.5) / 12), t: -0.3, open: false });
          }
          say('Il pozzo restituisce il doppio!', '#ffd166');
        }
        this.events.push({ k: 'suono', s: 'moneta' });
        break;
      }
      case 'incudine':
        if (!this.spend(p.cost)) {
          say(`Servono ${p.cost} monete`, '#ffd166');
          return false;
        }
        this.bless('Lama affilata', { atk: 0.1, crit: 0.02 });
        say('Armi affilate: attacco +10% per questa discesa', '#ffb35c');
        this.events.push({ k: 'suono', s: 'campana' });
        break;
      case 'statua': {
        const fallen = this.team.filter((s) => !s.alive);
        if (fallen.length) {
          for (const s of fallen) {
            s.alive = true;
            s.hp = s.stats.hp * 0.5;
          }
          say(fallen.length > 1 ? 'Gli eroi caduti tornano in piedi!' : `${fallen[0].def.name} torna in piedi!`, '#fff1a8');
        } else {
          this.bless('Benedizione dei caduti', { dr: 0.04 });
          say('Nessuno da salvare: danni subiti −4% per questa discesa', '#fff1a8');
        }
        this.events.push({ k: 'suono', s: 'campana' });
        break;
      }
      case 'tomo':
        h.hp = Math.max(1, h.hp - h.maxHp * 0.12);
        this.bless('Sapere proibito', { cdr: 0.12 });
        say('Abilità più rapide del 12% per questa discesa', '#8a5aff');
        this.events.push({ k: 'suono', s: 'maledizione' });
        break;
      case 'portale': {
        const sx = this.d.stairs.x + 0.5;
        const sz = this.d.stairs.y + 0.5;
        const spot = this.freeSpot(sx + 1.5, sz + 1.5, h.r);
        this.events.push({ k: 'teletrasporto', x: h.x, z: h.z });
        h.x = spot.x;
        h.z = spot.z;
        this.events.push({ k: 'teletrasporto', x: h.x, z: h.z });
        say('Il portale ti porta vicino alle scale', '#9fe7ff');
        this.events.push({ k: 'suono', s: 'portale' });
        break;
      }
      case 'calderone':
        if (this.run.potions >= MAX_POTIONS) {
          say('Hai già tutte le pozioni che puoi portare', '#ff5d73');
          return false;
        }
        this.run.potions += 1;
        say('+1 pozione', '#ff5d73');
        this.events.push({ k: 'suono', s: 'pozione' });
        break;
      case 'braciere':
        h.buffs.push({ id: 'braciere', t: 30, burnOnHit: true, atk: 0.1 });
        say('Armi in fiamme per 30 s', '#ff8a3d');
        this.events.push({ k: 'suono', s: 'fuoco' });
        break;
      case 'vaso':
        break;
      case 'casa':
        // la casa non si consuma: ogni volta si entra
        this.events.push({ k: 'casa' });
        return false;
      case 'letto': {
        // a casa si sceglie prima la sveglia: poi ci pensa la schermata del letto
        if (this.chiediOra && !this.flipped) {
          this.events.push({ k: 'mobile', what: 'letto', propId: p.id });
          return false;
        }
        // una dormita: tutta la squadra in piedi e in piena salute, stati negativi via
        const fallen = this.team.filter((s) => !s.alive).length;
        this.rest(0, p.x, p.z);
        say(fallen ? 'Una bella dormita: tutti in piedi e in piena salute' : 'Una bella dormita: la squadra è in piena salute', '#9fe7ff');
        return false;
      }
      case 'stanza': {
        // la stanza della locanda: si paga ad Antonella e ci si sveglia come nuovi
        if (!this.rest(p.cost, p.x, p.z)) {
          say(`Una stanza costa ${p.cost} monete`, '#ff5d73');
          return false;
        }
        say('Lenzuola pulite e un sonno profondo: squadra in piena salute e piena di forze', '#9fe7ff');
        this.events.push({ k: 'mobile', what: 'stanza', propId: p.id });
        return false;
      }
      case 'sedia': {
        // la sedia dell'altro giocatore è occupata
        if (this.seat || h.dead || this.p2?.seat?.propId === p.id) return false;
        const face = p.face ?? 0;
        this.seat = { x: p.x, z: p.z, face, propId: p.id };
        h.sit = true;
        h.x = p.x;
        h.z = p.z;
        h.face = face;
        h.moving = false;
        h.dash = null;
        this.events.push({ k: 'suono', s: 'sedia' });
        return false;
      }
      case 'scala':
      case 'botola': {
        // la Torre di Guardia: si sale (o si scende) dalla scala esterna; la salita animata la
        // disegna la vista, qui si arriva subito in cima (o ai piedi) e si resta fermi per la durata
        const t = watchtowerOf(this.d);
        if (!t || h.dead || (h.climb ?? 0) > 0) return false;
        if (this.seat) this.standUp();
        const up = p.kind === 'scala';
        const to = up ? t.top : t.foot;
        h.x = to.x + 0.5;
        h.z = to.y + 0.5;
        // in cima si guarda verso le panchine, giù verso il villaggio
        h.face = up ? Math.PI / 2 : 0;
        h.moving = false;
        h.dash = null;
        h.roll = null;
        h.climb = CLIMB_SECS;
        this.events.push({ k: 'suono', s: 'scale' });
        return false;
      }
      case 'freccette':
        // il bersaglio apre i giochi della locanda (freccette 301, dadi, carte…): li gestisce il gioco
        this.events.push({ k: 'mobile', what: 'freccette', name: p.name, propId: p.id });
        return false;
      case 'camino':
        h.buffs = h.buffs.filter((b) => b.id !== 'camino');
        h.buffs.push({ id: 'camino', t: 120, atk: 0.08, dr: 0.05 });
        this.events.push({ k: 'boom', x: p.x, z: p.z - 0.6, r: 1.6, color: '#ff9a3d' });
        say('Ti scaldi al fuoco: attacco +8% e danni subiti −5% per 2 minuti', '#ffb35c');
        this.events.push({ k: 'suono', s: 'fuoco' });
        return false;
      case 'cucina':
      case 'pietra':
      case 'bacheca':
      case 'misterioso':
      case 'carovana':
      case 'albo':
        // fornelli, pietre del viaggio, bacheca e incontri: li gestisce il gioco (finestre e premi)
        this.events.push({ k: 'mobile', what: p.kind, name: p.name, propId: p.id });
        return false;
      case 'fondatori':
      case 'discesa':
        // il pozzo apre l'elenco dei piani; la scala porta giù se il piano è aperto per chi la usa
        this.events.push({ k: 'mobile', what: p.kind, name: p.key, propId: p.id });
        return false;
      case 'fonte': {
        // una bevuta a testa per discesa: vita piena, bruciature e sangue spariti
        if (this.flipped ? p.used2 : p.used) {
          say('La fonte è asciutta: tornerà piena alla prossima discesa', '#9fb0c4');
          return false;
        }
        if (this.flipped) p.used2 = true;
        for (const s of this.team) if (s.alive) s.hp = s.stats.hp;
        h.hp = h.maxHp;
        h.burn = h.bleed = h.slow = 0;
        say('L’acqua dei Fondatori: vita della squadra al massimo', '#9fe8ff');
        this.events.push({ k: 'suono', s: 'terme' });
        this.events.push({ k: 'danno', x: h.x, z: h.z, amount: h.maxHp, crit: false, team: 'eroi', heal: true });
        if (this.flipped) return true;
        break;
      }
      case 'targa':
        // sala dei trofei: la finestra con l'elenco dei cimeli, aperta su questo
        this.events.push({ k: 'mobile', what: 'targa', name: p.key, propId: p.id });
        return false;
      case 'armadio':
      case 'baule':
      case 'libreria':
      case 'mappe':
      case 'diario':
      case 'forziere':
        // questi mobili aprono una finestra del gioco (vestiti, armi, libri, mappa, salvataggi)
        this.events.push({ k: 'mobile', what: p.kind });
        return false;
      case 'botti': {
        h.buffs = h.buffs.filter((b) => b.id !== 'sidro');
        h.buffs.push({ id: 'sidro', t: 120, spd: 0.08, rate: 0.06 });
        this.events.push({ k: 'boom', x: p.x, z: p.z - 0.4, r: 1.2, color: '#ffcf6a' });
        say('Un boccale di sidro: velocità +8% e attacchi più rapidi per 2 minuti', '#ffcf6a');
        this.events.push({ k: 'suono', s: 'pozione' });
        return false;
      }
      case 'uscita':
        this.events.push({ k: 'esci' });
        return false;
      case 'scrigno':
        // il bottino lo decide chi gioca (inventario e salvataggio): qui si apre il coperchio.
        // Il secondo giocatore apre il suo baule: per chi ospita resta chiuso (ognuno ha il suo bottino)
        if (!this.flipped) p.used = true;
        this.events.push({ k: 'scrigno', key: p.key ?? `p${p.id}`, tier: p.tier ?? this.floor, name: p.name ?? 'Baule', rich: !!p.rich, x: p.x, z: p.z, propId: p.id });
        this.events.push({ k: 'suono', s: 'forziere' });
        return true;
      case 'ingresso':
        this.events.push({ k: 'edificio', id: p.bld ?? 0 });
        return false;
    }
    p.used = true;
    this.events.push({ k: 'boom', x: p.x, z: p.z, r: 1.2, color: '#ffe9a8' });
    return true;
  }

  /** Arnesi da combattimento: l'eroe lancia davanti a sé (verso il nemico mirato, se c'è). */
  private throwTool(kind: 'bomba' | 'olio' | 'fumo' | 'tagliola', name: string): boolean {
    const h = this.hero;
    if (h.dead) return false;
    const aim = this.aimDir(7);
    const reach = kind === 'tagliola' ? 0.9 : aim.target ? Math.min(6, dist(h.x, h.z, aim.target.x, aim.target.z)) : 4;
    const x = h.x + aim.x * reach;
    const z = h.z + aim.z * reach;
    h.face = Math.atan2(aim.x, aim.z);
    h.atkAnim = 0;
    const atk = this.atkOf(h);
    if (kind === 'bomba') {
      this.addZone({ kind: 'esplosione', x, z, r: 2.4, delay: 0.75, t: 0.05, dmg: atk * 3.2, stun: 1.2, once: true, color: '#ffb347', src: h.id }, 'eroi');
    } else if (kind === 'olio') {
      this.addZone({ kind: 'lava', x, z, r: 1.8, delay: 0.4, t: 5, tick: 0.5, dmg: atk * 0.55, color: '#ff7a1a', src: h.id }, 'eroi');
    } else if (kind === 'fumo') {
      this.addZone({ kind: 'esplosione', x, z, r: 2.8, delay: 0.35, t: 0.05, dmg: atk * 0.3, stun: 2.6, once: true, color: '#9aa0a8', src: h.id }, 'eroi');
      this.addZone({ kind: 'ragnatela', x, z, r: 2.8, delay: 0.35, t: 3.5, tick: 0.5, slow: 0.5, color: '#8a9098', src: h.id }, 'eroi');
    } else {
      this.addZone({ kind: 'ragnatela', x, z, r: 0.9, delay: 0.2, t: 20, tick: 0.25, slow: 0.95, dmg: atk * 0.15, color: '#b0a090', src: h.id }, 'eroi');
    }
    this.events.push({ k: 'testo', x: h.x, z: h.z, text: name, color: '#ffd8a0' });
    this.events.push({ k: 'suono', s: 'vento' });
    return true;
  }

  /** Barili di polvere: un colpo (o una freccia) li accende, poco dopo saltano in aria. */
  private igniteBarrels() {
    const h = this.hero;
    if (h.atkAnim > 0.02 || h.dead) return;
    for (const p of this.props) {
      if (p.used || p.kind !== 'barile') continue;
      const dx = p.x - h.x;
      const dz = p.z - h.z;
      const d = Math.hypot(dx, dz);
      const reach = h.ranged ? h.range + 0.5 : h.range + h.r + 0.6;
      if (d > reach) continue;
      let da = Math.atan2(dx, dz) - h.face;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > (h.ranged ? 0.35 : 1.1) && d > 0.9) continue;
      p.used = true;
      const atk = this.atkOf(h);
      const pid = p.id;
      this.delayed.push({ t: 0.55, fn: () => this.events.push({ k: 'oggetto', id: pid, kind: 'vaso', text: '', color: '#8a5a2a' }) });
      this.addZone({ kind: 'esplosione', x: p.x, z: p.z, r: 2.7, delay: 0.55, t: 0.05, dmg: atk * 4, stun: 1, once: true, color: '#ff8c2a', src: h.id }, 'eroi');
      this.events.push({ k: 'testo', x: p.x, z: p.z, text: 'Ssssss…', color: '#ffb347' });
    }
  }

  /** I vasi si rompono passandoci accanto o colpendoli. */
  private updateProps() {
    const h = this.hero;
    this.igniteBarrels();
    for (const p of this.props) {
      if (p.used || p.kind !== 'vaso') continue;
      if (dist(p.x, p.z, h.x, h.z) > 0.8) continue;
      p.used = true;
      this.events.push({ k: 'oggetto', id: p.id, kind: 'vaso', text: '', color: '#cfa57a' });
      this.events.push({ k: 'suono', s: 'vaso' });
      const roll = this.rng.range(0, 1);
      if (roll < 0.08) this.pickups.push({ id: this.nextId++, kind: 'pozione', x: p.x, z: p.z, value: 1, t: 0, open: false });
      else if (roll < 0.7) {
        const n = 1 + Math.floor(this.rng.range(0, 3));
        for (let i = 0; i < n; i++) this.pickups.push({ id: this.nextId++, kind: 'moneta', x: p.x + this.rng.range(-0.4, 0.4), z: p.z + this.rng.range(-0.4, 0.4), value: 1 + Math.floor(this.floor / 3), t: -0.2, open: false });
      }
    }
  }

  /** forzieri e armi degli altari già presi dal secondo giocatore (i suoi premi sono suoi: per chi ospita restano) */
  p2Taken = new Set<number>();

  /**
   * Monete, pozioni, cibo, armi e forzieri. In due li raccoglie anche il secondo giocatore: forzieri
   * e armi degli altari danno a ognuno il suo premio (col suo salvataggio), il resto va a chi è più vicino.
   */
  private updatePickups(dt: number) {
    const host = this.hero;
    const p2 = this.p2 && !this.p2.hero.dead && !this.sheltered.has(this.p2.team) ? this.p2.hero : null;
    const asP2 = (fn: () => void) => {
      this.flip();
      try {
        fn();
      } finally {
        this.flip();
      }
    };
    // chi è al riparo (in un menu, o dentro casa mentre l'amico esplora) non raccoglie niente
    const hostAway = this.sheltered.has(this.team);
    for (const p of this.pickups) {
      p.t += dt;
      const d = hostAway ? Infinity : dist(p.x, p.z, host.x, host.z);
      if (p.kind === 'forziere') {
        if (!p.open && d < 1.1) {
          p.open = true;
          if (p.idx !== undefined && this.open) this.events.push({ k: 'forziere', idx: p.idx, x: p.x, z: p.z });
          this.events.push({ k: 'suono', s: 'forziere' });
          this.events.push({ k: 'boom', x: p.x, z: p.z, r: 1.2, color: '#ffd166' });
          const n = 8;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            this.pickups.push({ id: this.nextId++, kind: 'moneta', x: p.x + Math.cos(a) * 0.9, z: p.z + Math.sin(a) * 0.9, value: Math.ceil(p.value / n), t: -0.4, open: false });
          }
          if (this.rng.chance(0.35)) this.pickups.push({ id: this.nextId++, kind: 'cibo', x: p.x, z: p.z + 0.9, value: 0.2, t: 0, open: false });
        }
        // il secondo giocatore apre il suo forziere: l'arma la decide il suo salvataggio
        if (p2 && p.idx !== undefined && this.open && !this.p2Taken.has(p.id) && dist(p.x, p.z, p2.x, p2.z) < 1.1) {
          this.p2Taken.add(p.id);
          const idx = p.idx;
          asP2(() => {
            this.events.push({ k: 'forziere', idx, x: p.x, z: p.z });
            this.events.push({ k: 'suono', s: 'forziere' });
            this.events.push({ k: 'boom', x: p.x, z: p.z, r: 1.2, color: '#ffd166' });
          });
        }
        continue;
      }
      // le armi degli altari: ognuno prende la sua copia
      if (p.kind === 'arma' && p2 && !this.p2Taken.has(p.id) && p.t >= 0.35 && dist(p.x, p.z, p2.x, p2.z) < 0.9) {
        this.p2Taken.add(p.id);
        const item = p.item ?? '';
        asP2(() => {
          this.events.push({ k: 'arma', id: item, x: p.x, z: p.z });
          this.events.push({ k: 'suono', s: 'altare' });
          this.events.push({ k: 'boom', x: p.x, z: p.z, r: 2, color: ARMA_BY_ID[item]?.glow ?? '#ffe9a0' });
        });
      }
      if (p.t < 0.35) continue;
      // monete, pozioni e cibo vanno verso l'eroe più vicino (gli oggetti delle missioni solo a chi ospita)
      const d2 = p2 && p.kind !== 'reliquia' && p.kind !== 'arma' ? dist(p.x, p.z, p2.x, p2.z) : Infinity;
      const mine = d2 < d;
      const h = mine ? p2! : host;
      const dd = mine ? d2 : d;
      if (dd < 2.6 && p.kind !== 'arma') {
        const k = Math.min(1, (dt * 9) / Math.max(dd, 0.2));
        p.x += (h.x - p.x) * k;
        p.z += (h.z - p.z) * k;
      }
      if (dd < (p.kind === 'arma' ? 0.9 : 0.55)) {
        p.open = true;
        const take = () => {
          if (p.kind === 'moneta') {
            // vicini: valgono per tutti e due; lontani: solo per chi le raccoglie
            this.coins += p.value;
            const o = this.p2;
            if (o && !this.hostVia && dist(this.hero.x, this.hero.z, o.hero.x, o.hero.z) < INSIEME) o.coins += p.value;
            this.events.push({ k: 'suono', s: 'moneta' });
          } else if (p.kind === 'reliquia') {
            this.events.push({ k: 'raccolto', item: p.item ?? '', x: p.x, z: p.z });
            this.events.push({ k: 'suono', s: 'altare' });
          } else if (p.kind === 'arma') {
            this.events.push({ k: 'arma', id: p.item ?? '', x: p.x, z: p.z });
            this.events.push({ k: 'suono', s: 'altare' });
            this.events.push({ k: 'boom', x: p.x, z: p.z, r: 2, color: ARMA_BY_ID[p.item ?? '']?.glow ?? '#ffe9a0' });
          } else if (p.kind === 'pozione') {
            if (this.run.potions < MAX_POTIONS) {
              this.run.potions += 1;
              this.events.push({ k: 'testo', x: h.x, z: h.z, text: '+1 pozione', color: '#ff5d73' });
            } else this.heal(h, h.maxHp * 0.2);
            this.events.push({ k: 'suono', s: 'pozione' });
          } else {
            this.heal(h, h.maxHp * p.value);
            this.events.push({ k: 'suono', s: 'cibo' });
          }
        };
        if (mine) asP2(take);
        else take();
      }
    }
    this.pickups = this.pickups.filter((p) => p.kind === 'forziere' || !p.open);
  }

  /** griglia per la separazione: chiave della cella → unità dentro */
  private sepGrid = new Map<number, Unit[]>();
  private flowBuf: { dist: Int32Array; q: Int32Array } | null = null;
  private flowBuf2: { dist: Int32Array; q: Int32Array } | null = null;

  /**
   * Le unità non si compenetrano. Prima si confrontavano tutte con tutte (centinaia di
   * migliaia di coppie con i campi della mappa grande): ora solo quelle nelle celle vicine.
   */
  private separate() {
    const CELL = 2.5;
    const grid = this.sepGrid;
    for (const list of grid.values()) list.length = 0;
    // le celle visitate si accumulavano per tutta la partita: ogni tanto si riparte puliti
    if (grid.size > 160) grid.clear();
    const { x: hx, z: hz } = this.hero;
    const h2 = this.p2?.hero;
    const key = (cx: number, cz: number) => (cx + 1024) * 4096 + (cz + 1024);
    for (const u of this.units) {
      // un eroe al riparo (nascosto sulla soglia) non fa da ostacolo invisibile
      // i compagni animali non spingono nessuno: non bloccano mai l'eroe né la strada
      if (u.dead || u.kind === 'compagno' || (u.kind === 'eroe' && u.pteam && this.sheltered.has(u.pteam))) continue;
      // i mostri lontani che dormono non si muovono: non c'è niente da separare
      if (this.open && !u.awake && !u.returning && u.kind !== 'eroe' && Math.abs(u.x - hx) + Math.abs(u.z - hz) > 32 && (!h2 || Math.abs(u.x - h2.x) + Math.abs(u.z - h2.z) > 32)) continue;
      const k = key(Math.floor(u.x / CELL), Math.floor(u.z / CELL));
      let list = grid.get(k);
      if (!list) grid.set(k, (list = []));
      list.push(u);
    }
    const pair = (a: Unit, b: Unit) => {
      if (a.dead || b.dead) return;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const min = a.r + b.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 === 0) return;
      const d = Math.sqrt(d2);
      const over = (min - d) / 2;
      const nx = dx / d;
      const nz = dz / d;
      const wa = a.boss ? 0.1 : a.kind === 'eroe' ? 0.35 : 1;
      const wb = b.boss ? 0.1 : b.kind === 'eroe' ? 0.35 : 1;
      this.move(a, -nx * over * wa, -nz * over * wa);
      this.move(b, nx * over * wb, nz * over * wb);
    };
    for (const [k, list] of grid) {
      if (!list.length) continue;
      const cx = Math.floor(k / 4096) - 1024;
      const cz = (k % 4096) - 1024;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pair(list[i], list[j]);
      // celle vicine: solo metà dei vicini, così ogni coppia si controlla una volta
      for (const [ox, oz] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
        const other = grid.get(key(cx + ox, cz + oz));
        if (!other || !other.length) continue;
        for (const a of list) for (const b of other) pair(a, b);
      }
    }
  }

  // ───────────────────────── interrogazioni per l'interfaccia ─────────────────────────

  aliveFoes(): number {
    return this.units.filter((u) => u.team === 'mostri' && !u.dead).length;
  }

  /** Il campione sveglio più vicino all'eroe (per la barra col nome nell'HUD), entro 14 m. */
  eliteNear(): Unit | null {
    let best: Unit | null = null;
    let bd = 14;
    const h = this.hero;
    for (const u of this.units) {
      if (!u.elite || u.dead || !u.awake || u.team !== 'mostri') continue;
      const d = dist(u.x, u.z, h.x, h.z);
      if (d < bd) (bd = d), (best = u);
    }
    return best;
  }

  boss(): Unit | null {
    if (this.open) return this.units.find((u) => u.boss && !u.dead && u.awake && dist(u.x, u.z, this.hero.x, this.hero.z) < 22) ?? null;
    return this.units.find((u) => u.id === this.bossId && !u.dead) ?? null;
  }

  /** Mette sulla mappa gli oggetti delle missioni (solo quelli che servono ancora). */
  addQuestItems(list: { item: string; x: number; y: number }[]) {
    for (const it of list) {
      if (this.pickups.some((p) => p.kind === 'reliquia' && p.x === it.x + 0.5 && p.z === it.y + 0.5)) continue;
      this.pickups.push({ id: this.nextId++, kind: 'reliquia', item: it.item, x: it.x + 0.5, z: it.y + 0.5, value: 0, t: 0, open: false });
    }
  }

  /** Mette sugli altari le armi leggendarie non ancora prese. */
  addWeaponAltars(list: { arma: string; x: number; y: number }[]) {
    for (const it of list) {
      if (this.pickups.some((p) => p.kind === 'arma' && p.item === it.arma)) continue;
      this.pickups.push({ id: this.nextId++, kind: 'arma', item: it.arma, x: it.x + 0.5, z: it.y + 0.5, value: 0, t: 0, open: false });
    }
  }

  /** Toglie gli oggetti di missione che non servono più. */
  dropQuestItems(item: string) {
    this.pickups = this.pickups.filter((p) => !(p.kind === 'reliquia' && p.item === item));
  }

  /**
   * Aggiorna statistiche e abilità della squadra (nuovo livello di fama, tecnica equipaggiata)
   * senza perdere vita in proporzione, ricariche e suprema. Con `heal` tutti tornano in forze.
   */
  refreshTeam(slots: HeroSlot[], heal = false) {
    // se l'eroe in campo cambia arma il suo modello va rifatto: gli diamo un id nuovo
    const rebuild = slots[this.active] && gearKey(slots[this.active]) !== gearKey(this.team[this.active]);
    slots.forEach((n, i) => {
      const s = this.team[i];
      if (!s || s.def.id !== n.def.id) return;
      const ratio = i === this.active && !this.hero.dead ? this.hero.hp / this.hero.maxHp : s.hp / s.stats.hp;
      if (s.skill.id !== n.skill.id) s.skillCd = 0;
      if (s.skill2?.id !== n.skill2?.id) s.skillCd2 = 0;
      s.stats = n.stats;
      s.skill = n.skill;
      s.skill2 = n.skill2;
      s.level = n.level;
      s.arma = n.arma;
      s.gear = n.gear;
      s.skin = n.skin;
      s.tal = n.tal; // --- talenti e compagni ---
      if (heal && s.alive) s.hp = s.stats.hp;
      else s.hp = Math.max(s.alive ? 1 : 0, Math.round(s.stats.hp * Math.min(1, ratio)));
    });
    const old = this.hero;
    if (old.dead) return;
    this.units = this.units.filter((u) => u !== old);
    const u = this.spawnHero(this.active, old.x, old.z);
    u.face = old.face;
    if (!rebuild) u.id = old.id;
    // chi sale in barca è già smontato: i due stati non stanno mai insieme
    carryNave(old, u);
    carryMount(old, u);
    this.hero = u;
  }

  /** Riporta la squadra in piedi e in forze (respawn al villaggio, guaritrice). */
  /** Rientra con l'eroe scelto in un punto (uscendo di casa): vita e stato vengono dalla squadra. */
  rejoin(active: number, x: number, z: number, face = 0) {
    const old = this.hero;
    this.units = this.units.filter((u) => u !== old);
    const first = this.team.findIndex((s) => s.alive);
    this.active = this.team[active]?.alive ? active : Math.max(0, first);
    const u = this.spawnHero(this.active, x, z);
    u.face = face;
    this.hero = u;
    this.hostVia = false;
    this.calma();
    this.state = 'gioco';
  }

  /** I mostri svegli smettono di inseguire; chi sta combattendo con l'altro giocatore continua. */
  private calma() {
    const b = this.p2 && !this.p2.hero.dead ? this.p2.hero : null;
    for (const m of this.units) if (m.team === 'mostri' && m.awake && !m.boss && !(b && dist(m.x, m.z, b.x, b.z) < 16)) (m.awake = false), (m.returning = 6);
  }

  /** L'eroe che ha creato un'area: quello del secondo giocatore, se è suo, sennò il primo. */
  private heroOf(id: number): Unit {
    const h2 = this.p2?.hero;
    return h2 && h2.id === id ? h2 : this.hero;
  }

  /** Terra amica (villaggio di Pietranera e avamposti alleati): i mostri non entrano e non colpiscono. */
  sicura(x: number, z: number): boolean {
    return zonaSicura(this.d, x, z);
  }
  /** questo mondo ha gli avamposti (la mappa intera) */
  private get avamposti() {
    return isOverworld(this.d) && !!this.d.avamposti;
  }
  /** Zona sicura davvero: durante un duello l'arena del villaggio non ripara nessuno. */
  private riparo(x: number, z: number): boolean {
    if (!this.sicura(x, z)) return false;
    return !!avampostoAt(this.d, x, z) || (!this.duel && !this.units.some((u) => u.arena && !u.dead));
  }
  /** Eroi, compagni ed evocati al riparo: niente danni, storditi o rallentati dai nemici. */
  private protetto(u: Unit): boolean {
    return this.open && u.team === 'eroi' && this.riparo(u.x, u.z);
  }
  private avvisoT = -9;
  /** Dalla zona sicura non si colpisce chi sta fuori (né di persona, né mandando avanti gli animali). */
  private daDentro(src: Unit, tgt: Unit): boolean {
    if (src.team !== 'eroi' || tgt.team !== 'mostri' || this.sicura(tgt.x, tgt.z)) return false;
    let no = this.riparo(src.x, src.z);
    if (!no && src.kind !== 'eroe') {
      const b = this.p2?.hero;
      no = this.riparo(this.hero.x, this.hero.z) && (!b || b.dead || this.riparo(b.x, b.z));
    }
    if (no && this.time - this.avvisoT > 1.5) {
      this.avvisoT = this.time;
      this.events.push({ k: 'testo', x: tgt.x, z: tgt.z, text: 'Dalla zona sicura non si colpisce', color: '#9fe7ff' });
    }
    return no;
  }
  /** Un mostro non mette piede in una zona sicura (chi per qualche motivo c'è già, può uscirne). */
  private vietato(u: Unit, x: number, z: number): boolean {
    return this.open && u.team === 'mostri' && !u.arena && this.sicura(x, z) && !this.sicura(u.x, u.z);
  }
  /** Dopo un salto o un'apparizione: se è finito in una zona sicura torna sul confine. */
  private confine(u: Unit, px: number, pz: number) {
    if (!this.open || u.arena || !this.sicura(u.x, u.z) || this.sicura(px, pz)) return;
    let k = 1;
    while (k > 0 && this.sicura(px + (u.x - px) * k, pz + (u.z - pz) * k)) k -= 0.04;
    k = Math.max(0, k);
    u.x = px + (u.x - px) * k;
    u.z = pz + (u.z - pz) * k;
  }
  /** Chi cammina dritto senza badare ai muri (Barrù) gira attorno agli avamposti. */
  private gira(u: Unit, m: number, passo: number) {
    if (!this.avamposti) return;
    const { a, d } = piuVicino(u.x, u.z);
    if (d >= m) return;
    const f = fuoriDa(a, u.x, u.z, m);
    // si scivola di lato lungo la cinta, sempre dalla stessa parte, finché la strada è libera
    const l = Math.hypot(f.x - a.x, f.z - a.y) || 1;
    const tx = -(f.z - a.y) / l;
    const tz = (f.x - a.x) / l;
    u.x = f.x + tx * passo;
    u.z = f.z + tz * passo;
    if (distanza(a, u.x, u.z) < 0.5) ({ x: u.x, z: u.z } = fuoriDa(a, u.x, u.z, m));
  }

  /** L'eroe più vicino a un mostro (in due giocatori i mostri scelgono chi inseguire). */
  private nearHero(u: Unit): Unit {
    const a = this.hero;
    const b = this.p2?.hero;
    // chi è al riparo (in un menu, o rimasto sulla soglia mentre l'amico è altrove) non si insegue
    // (e nemmeno chi è in una zona sicura, se l'altro è fuori)
    const away = (h: Unit) => h.dead || (!!h.pteam && this.sheltered.has(h.pteam)) || (!u.arena && this.sicura(h.x, h.z));
    if (!b || away(b)) return a;
    if (away(a)) return b;
    return dist(u.x, u.z, a.x, a.z) <= dist(u.x, u.z, b.x, b.z) ? a : b;
  }

  /** La carta (squadra) di un eroe: in due giocatori ognuno ha la sua. */
  // ───────────────────────── talenti e compagni ─────────────────────────
  // --- talenti e compagni --- (le regole stanno in talents.ts e pets.ts: qui solo gli agganci)

  /** Talento "finitura": danni in più ai nemici quasi a terra. */
  private talentExecute(src: Unit | null, tgt: Unit): number {
    if (!src || src.kind !== 'eroe' || tgt.team !== 'mostri' || tgt.hp > tgt.maxHp * 0.35) return 0;
    return this.slotOf(src)?.tal?.execute ?? 0;
  }

  /** Talento: la parata perfetta cura. */
  private talentParry(tgt: Unit) {
    const f = this.slotOf(tgt)?.tal?.parryHeal ?? 0;
    if (f > 0) this.heal(tgt, tgt.maxHp * f);
  }

  /** Effetti dei talenti dopo un colpo andato a segno (dato o preso da un eroe). */
  private talentHit(src: Unit | null, tgt: Unit, dmg: number, opts: { fromHit?: boolean }) {
    if (dmg <= 0) return;
    if (src && src.kind === 'eroe' && tgt.team === 'mostri') {
      const tal = this.slotOf(src)?.tal;
      if (!tal) return;
      if (tal.lifesteal > 0) this.heal(src, dmg * tal.lifesteal, false);
      if (tal.ult > 0) {
        const slot = this.slotOf(src);
        slot.ult = Math.min(ULT_MAX, slot.ult + (dmg / Math.max(1, src.atk)) * 6.5 * tal.ult);
      }
      if (tgt.hp > 0) {
        // il terzo colpo della combo stordisce
        if (tal.stun3 > 0 && opts.fromHit && src.combo === 3) this.stun(tgt, tal.stun3);
        // i colpi delle abilità (tutto ciò che non è l'attacco base) incendiano
        if (tal.skillBurn > 0 && !opts.fromHit) this.burnU(tgt, 3, src.atk * tal.skillBurn);
      } else if (tal.killHeal > 0) this.heal(src, src.maxHp * tal.killHeal);
    } else if (tgt.kind === 'eroe' && src && src.team === 'mostri') {
      const tal = this.slotOf(tgt)?.tal;
      if (!tal) return;
      if (tal.ult > 0) {
        const slot = this.slotOf(tgt);
        slot.ult = Math.min(ULT_MAX, slot.ult + (dmg / tgt.maxHp) * 70 * tal.ult);
      }
      // spine: chi colpisce si prende una parte del danno (senza padrone: niente catene di effetti)
      if (tal.thorns > 0 && !src.dead) this.damage(null, src, dmg * tal.thorns, { canCrit: false, color: '#b6c8ff' });
    }
  }

  private petApiCache: PetApi | null = null;
  /** Accesso ristretto al motore per i compagni animali (pets.ts). */
  get petApi(): PetApi {
    return (this.petApiCache ??= {
      newUnit: (defId, x, z) => this.baseUnit('eroi', 'compagno', defId, x, z),
      move: (u, dx, dz) => this.move(u, dx, dz),
      stun: (u, t) => this.stun(u, t),
      slow: (u, t, amt) => this.slowU(u, t, amt),
      burn: (u, t, dps) => this.burnU(u, t, dps),
      freeze: (u, t) => this.freezeU(u, t),
      push: (src, u, amount) => this.push(src, u, amount),
      freeSpot: (x, z, r) => this.freeSpotNear(x, z, r),
      coins: (x, z, value) => this.pickups.push({ id: this.nextId++, kind: 'moneta', x, z, value, t: -0.3, open: false }),
      solid: (x, z) => this.solidAt(x, z),
      blocked: (x, z, r) => this.collides(x, z, r),
      rand: () => this.rng.next(),
    });
  }
  // --- fine talenti e compagni ---

  slotOf(u: Unit): HeroSlot {
    return (u.pteam ?? this.team)[u.slot];
  }

  /**
   * Scambia i campi del giocatore 1 con quelli del 2: tutto il codice dell'eroe (abilità, combo,
   * cambio eroe, passive) funziona così per entrambi senza essere duplicato. Gli eventi nati
   * mentre si muove il secondo giocatore vengono marcati `p2`.
   */
  private flip() {
    const p = this.p2!;
    const me = { team: this.team, active: this.active, hero: this.hero, input: this.input, swapCd: this.swapCd, attackBuf: this.attackBuf, aim: this.aim, seat: this.seat, run: this.run, coins: this.coins, floor: this.floor, autoAim: this.autoAim };
    this.run = p.run;
    this.coins = p.coins;
    this.floor = p.floor;
    this.autoAim = p.autoAim;
    this.team = p.team;
    this.active = p.active;
    this.hero = p.hero;
    this.input = p.input;
    this.swapCd = p.swapCd;
    this.attackBuf = p.attackBuf;
    this.aim = p.aim;
    this.seat = p.seat ?? null;
    Object.assign(p, me);
    if (!this.flipped) {
      this.flipped = true;
      this.flipMark = this.events.length;
    } else {
      this.flipped = false;
      for (let i = this.flipMark; i < this.events.length; i++) (this.events[i] as GameEvent & { p2?: boolean }).p2 = true;
    }
  }

  /** Il secondo giocatore mangia o beve qualcosa della sua bisaccia (arriva come messaggio). */
  useItemP2(id: string): boolean {
    if (!this.p2) return false;
    this.flip();
    try {
      return this.useItem(id);
    } finally {
      this.flip();
    }
  }

  /** Fa girare fn dal punto di vista del giocatore a cui appartiene l'eroe u. */
  private asOwner(u: Unit, fn: () => void) {
    if (this.p2 && u.pteam && u.pteam !== this.team) {
      this.flip();
      try {
        fn();
      } finally {
        this.flip();
      }
    } else fn();
  }

  /** Il secondo giocatore entra in partita accanto al primo, con la sua squadra. */
  addPlayer2(team: HeroSlot[], active?: number, quiet = false) {
    if (this.p2) this.removePlayer2(true);
    const first = active !== undefined && team[active]?.alive ? active : Math.max(0, team.findIndex((s) => s.alive));
    const z = ZAINI.get(team) ?? { run: newRunState(), coins: 0, needs: newNeeds(), autoAim: this.autoAim };
    this.needsByTeam.set(team, z.needs);
    this.p2 = { run: z.run, coins: z.coins, autoAim: z.autoAim, floor: this.floor, team, active: first, hero: null as unknown as Unit, input: { mx: 0, mz: 0, attack: false, attackTap: false, skill: false, skill2: false, ult: false, swap: null, use: false, potion: false, block: false }, swapCd: 0, attackBuf: 0, aim: { x: 0, z: 1 } };
    const host = this.hero;
    const spot = this.freeSpotNear(host.x + 1, host.z + 0.6, 0.4);
    this.flip();
    this.hero = this.spawnHero(this.active, spot.x, spot.z);
    this.hero.face = host.face;
    accantoABordo(host, this.hero);
    if (!quiet) {
      this.events.push({ k: 'boom', x: spot.x, z: spot.z, r: 1.6, color: '#9fe7ff' });
      this.events.push({ k: 'testo', x: spot.x, z: spot.z, text: 'Giocatore 2!', color: '#9fe7ff' });
    }
    this.flip();
    return this.p2.hero;
  }

  /** La squadra del secondo giocatore cambia (armi, armature): stessa regola di refreshTeam. */
  refreshTeam2(slots: HeroSlot[]) {
    if (!this.p2) return;
    this.flip();
    this.refreshTeam(slots);
    this.flip();
  }

  removePlayer2(quiet = false) {
    if (!this.p2) return;
    const h = this.p2.hero;
    h.dead = true;
    h.sit = false;
    this.units = this.units.filter((u) => u !== h);
    if (!quiet) this.events.push({ k: 'boom', x: h.x, z: h.z, r: 1.2, color: '#ffffff' });
    this.sheltered.delete(this.p2.team);
    ZAINI.set(this.p2.team, { run: this.p2.run, coins: this.p2.coins, needs: this.needsOf(this.p2.team), autoAim: this.p2.autoAim });
    this.p2 = null;
  }

  /** Il secondo giocatore ha viaggiato con una pietra: riappare accanto a quella di arrivo. */
  teleportP2(x: number, z: number) {
    const p = this.p2;
    if (!p || p.hero.dead) return;
    const h = p.hero;
    delete h.nave;
    this.events.push({ k: 'teletrasporto', x: h.x, z: h.z });
    const spot = this.freeSpotNear(x, z, h.r);
    h.x = spot.x;
    h.z = spot.z;
    this.events.push({ k: 'teletrasporto', x: h.x, z: h.z });
    this.events.push({ k: 'boom', x: h.x, z: h.z, r: 2.6, color: '#5ef0ff' });
  }

  /** Comandi, ricariche e panchina del giocatore che si sta muovendo. */
  private stepPlayer(dt: number) {
    this.swapCd = Math.max(0, this.swapCd - dt);
    const inp = this.input;
    if (this.hero.nave) naveInput(this);
    if (this.hero.mount) rideInput(this as unknown as RideWorld, this.hero);
    if (inp.swap !== null) {
      this.doSwap(inp.swap);
      inp.swap = null;
    }
    if (inp.skill) {
      this.useSkill(0);
      inp.skill = false;
    }
    if (inp.skill2) {
      this.useSkill(1);
      inp.skill2 = false;
    }
    if (inp.ult) {
      this.useUlt();
      inp.ult = false;
    }
    if (inp.potion) {
      this.usePotion();
      inp.potion = false;
    }
    if (inp.use) {
      // anche il secondo giocatore usa tutto (ognuno coi suoi: forziere, cucina, vestiti, monete);
      // solo gli incontri sulla strada restano di chi ospita
      const near = this.nearProp();
      const p = !this.flipped || (near && !HOST_ONLY_PROPS.has(near.kind)) ? near : null;
      if (p) this.useProp(p);
      inp.use = false;
    }
    // Ricariche delle abilità per tutta la squadra; la panchina recupera vita.
    this.team.forEach((s, i) => {
      s.skillCd = Math.max(0, s.skillCd - dt);
      s.skillCd2 = Math.max(0, s.skillCd2 - dt);
      if (i !== this.active && s.alive) s.hp = Math.min(s.stats.hp, s.hp + s.stats.hp * 0.012 * dt);
    });
  }

  /**
   * Dove si rialza il secondo giocatore: accanto all'amico se combattevano insieme, sennò per conto
   * suo (nel luogo sicuro più vicino, o all'ingresso se è in un edificio).
   */
  private risveglio(io: Unit, amico: Unit): { spot: { x: number; z: number }; conHost: boolean } {
    if (!amico.dead && !this.hostVia && dist(io.x, io.z, amico.x, amico.z) < 20) return { spot: this.freeSpotNear(amico.x + 1, amico.z + 0.6, 0.4), conHost: true };
    let x = this.d.start.x + 0.5;
    let z = this.d.start.y + 0.5;
    if (this.avamposti) {
      const { a, d } = piuVicino(io.x, io.z);
      if (d < dist(io.x, io.z, x, z)) (x = a.x + 0.5), (z = a.y + 1.5);
    }
    return { spot: this.freeSpotNear(x, z, 0.4), conHost: false };
  }

  /** Il secondo giocatore è stato curato (Mirta, la locanda): tutta la sua squadra in piedi e in forze. */
  curaP2() {
    if (!this.p2) return;
    this.flip();
    try {
      if (this.hero.dead) {
        const h = this.hero;
        for (const t of this.team) t.alive = true;
        this.units = this.units.filter((u) => u !== h);
        this.hero = this.spawnHero(this.active, h.x, h.z);
        this.p2Respawn = 0;
      }
      this.rest();
    } finally {
      this.flip();
    }
  }

  /** Il secondo giocatore: si muove, combatte e, se cade con tutta la squadra, torna dopo un po'. */
  private stepP2(dt: number) {
    if (!this.p2) return;
    this.flip();
    try {
      if (this.hero.dead && this.p2Respawn > 0) {
        this.p2Respawn -= dt;
        if (this.p2Respawn <= 0) {
          for (const s of this.team) {
            s.alive = true;
            s.hp = Math.round(s.stats.hp * 0.6);
            s.faithUsed = false;
          }
          const host = this.p2!.hero;
          const { spot, conHost } = this.risveglio(this.hero, host);
          this.units = this.units.filter((u) => u !== this.hero);
          this.active = 0;
          this.hero = this.spawnHero(0, spot.x, spot.z);
          if (conHost) accantoABordo(host, this.hero);
          this.events.push({ k: 'boom', x: spot.x, z: spot.z, r: 2, color: '#fff1a8' });
          this.events.push({ k: 'testo', x: spot.x, z: spot.z, text: 'Di nuovo in piedi!', color: '#fff1a8' });
        }
        return;
      }
      this.stepPlayer(dt);
      this.updateHero(dt);
      if (!this.hero.dead) this.team[this.active].hp = this.hero.hp;
    } finally {
      this.flip();
    }
  }

  restoreTeam(x?: number, z?: number) {
    for (const s of this.team) {
      s.alive = true;
      s.hp = s.stats.hp;
      s.faithUsed = false;
    }
    const h = this.hero;
    const px = x ?? h.x;
    const pz = z ?? h.z;
    if (h.dead) {
      this.units = this.units.filter((u) => u !== h);
      this.hero = this.spawnHero(this.active, px, pz);
    } else {
      delete h.nave;
      h.x = px;
      h.z = pz;
      h.hp = h.maxHp;
      h.burn = h.bleed = h.stun = h.freeze = 0;
    }
    this.team[this.active].hp = this.hero.hp;
    // i mostri che inseguivano tornano a casa
    this.calma();
    this.state = 'gioco';
  }
}

// ───────────────────────── squadra ─────────────────────────

export function makeSlot(heroId: string, level: number, skin: string, skillId?: string, opts: { skill2?: string; grimoire?: readonly string[]; fame?: number; arma?: string; gear?: (GearDef | undefined)[]; hideGear?: boolean; talents?: readonly string[] } = {}): HeroSlot {
  const def = heroById(heroId);
  // l'arma arriva come chiave: l'id da solo o l'id con la forgia (grado, elemento, gemme)
  const arma = armaFromKey(opts.arma);
  const fit = arma && arma.cls === def.attack ? arma : undefined;
  const tal = opts.talents?.length ? talentFx(heroId, opts.talents) : undefined;
  const raw = withGear(withWeapon(effectiveStats(def, level, opts.fame ?? 1), fit), opts.gear ?? []);
  const stats = tal ? applyTalentStats(raw, tal) : raw;
  const [skill, skill2] = equippedPair(def, level, skillId, opts.skill2, opts.grimoire ?? []);
  const gear = opts.hideGear ? [] : (opts.gear ?? []).filter((g): g is GearDef => !!g && !!GEAR_BY_ID[g.id]);
  return { def, skill, skill2, skillCd2: 0, skin, level, stats, hp: stats.hp, alive: true, skillCd: 0, ult: 0, faithUsed: false, arma: fit, gear, ...(tal ? { tal } : {}) };
}

/** Tra un piano e l'altro: chi è in piedi recupera un po' di vita. */
export function restBetweenFloors(team: HeroSlot[]) {
  for (const s of team) {
    if (s.alive) s.hp = Math.min(s.stats.hp, s.hp + s.stats.hp * 0.2);
  }
}
