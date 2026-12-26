// La vista 3D: dungeon, personaggi, proiettili, zone, raccoglibili ed effetti. Legge lo stato del World e lo disegna.
import * as THREE from 'three';
import type { GearDef } from '../game/gear';
import { Sky, daylight, lightAt, newLightRig } from './sky';
import type { PostLook } from './pixel';
import { animateBeam, buildBeam } from './beams';
import { retroizeScene } from './retro';
import { creaFiamma, tempoFiamme } from './fiamma';
import { storyBuilding } from '../game/storymap';
import { muraCripta } from './cripta';
import { altezzaVista, fuori, inquadra, type Quadro } from './inquadra';
import { campioniGrotta, preparaGrotta } from './grotta';
import { generateInterior } from '../game/interiors';
import { campioniLiquidi } from './acqua';
import { QuestMarker, type QuestGoal } from './questmark';
import { houseShopInfo } from '../game/shops';
import { FLOOR, PILLAR, tileAt, type DungeonData } from '../game/dungeon';
import type { GameEvent, Unit, World, Projectile, Zone, Pickup } from '../game/combat';
import { gearKey } from '../game/combat';
import { buildProp, animateProp, type PropView } from './props';
import { StairsPortal } from './portal';
import { blocco, cilindroUV, colonnaUV, masso, proietta, ramo, rifinisci, rullo, tornito } from './forme';
import { ENEMY_BY_ID } from '../game/enemies';
import { heroById, skinOf, RARITY_COLOR, type HeroDef } from '../game/heroes';
import { HERO_KITS } from '../game/uniques';
import { PixFx, type Voce } from './pixelfx';
import './pixelfx-terra';
import { FxMostri } from './fxmostri';
import { SVELA } from './terreno';
import { Fendenti, type Taglio, materialePixel } from './fendente';
import { aPixel, misuraPixel } from './grana';
import { spedisciIstanze } from './spedisci';
import { mossaInCorso, recita, smetti, sobbalzo, type Mossa } from './recita';
import { Abilita, type AbilitaHost } from './abilita';
import { ENTRATA, mosseDi, PARATA, PARATA_PERFETTA, RIALZO } from './mosse';
import { Riserva } from './riserva';
import { Barre, nuovaVita, type Macchia, type Vita } from './barre';
import { calco, liberaOssa, mostro } from './stampi';
import { animateRig, tieniAsta, buildHero, buildSummon, buildWeapon, type Rig, unisciFolla } from './models';
// --- talenti e compagni ---
import { animatePet, buildPet, evoJust, type PetRig } from './pets';
import { EVO_TIME, PETS, type PetFx } from '../game/pets';
import { ARMA_BY_ID } from '../game/weapons';
import { armaFromKey } from '../game/forge';
import { altare, cosciotto, forziere, freccia, moneta, pozione, reliquia } from './oggetti-terra';
import { ELEM_GLOW } from './models';
import { VeinLayer } from './veins';
import { warmTrofei } from './trofei';
import { OrtoLayer } from './orto';
import { veinSpots } from '../game/veins';
import { PixelPipeline, pixelTextures, texColor } from './pixel';
import { backOut, easeInOutSine, easeInQuad, easeOutCubic, reducedMotion } from './motion';
import { avanzaOverworld, buildOverworld, passiOverworld, type OverworldScene } from './overworld';
import { REGIONS, regionOf, type OverworldData } from '../game/overworld';
import { NPCS } from '../game/quests';
import { SkillFx } from './skillfx';
import { makeAura, traitColors, updateAura, warmAura, type Aura } from './elitefx';
import { CaravanView } from './carovana';
import { CARATTERE, sguardo } from './viso';
import { BarruFx, animateBarru, diChi, isBarruRig, type BarruFxHooks } from './barru';
import { pallone } from './aura';
import { ARRIVO, Entrate } from './entrate';
import { Belve, segnoCarica } from './belve';
import { BARRU } from '../game/barru';
import { AURA, ORO, VIOLA } from '../game/aura';
import { errante } from '../game/erranti';
import { animateShot, buildShot } from './basicfx';
import { urta, vesti } from './tiri';
import { columnGeo, discGeo, energyTex, flareTex, glowMat, glowSprite, glowTex, guardGeo, jaggedGeo, puffTex, quadGeo, runeTex, shockTex, spireGeo, streakTex, teleEffetti } from './fxtex';
import { buildHouseView, type HouseView } from './house';
import type { HouseData } from '../game/house';
import { Pippo } from './pippo';
import { SeasonFx, type Passo } from './seasons';
import { BarcheVista, posaArmi } from './barca';
import { barcaDi } from '../game/barca';
import { FestaFx } from './festa';
import { CavalliLayer } from './cavalli';
import { CLIMB_SECS, VEDETTA_H, VEDETTA_SIDE, climbPath, pathAt, pathLengths, propHeight, unitHeight, watchtowerOf } from '../game/vedetta';

/** quanto eroi e abitanti alzano la testa in partita, dove si guarda dall'alto */
const ALZA = 0.22;


/** le mosse dei nuovi eroi: hanno un loro effetto d'arrivo, niente meteora dal cielo */
const KIT_IDS = new Set(HERO_KITS.map((k) => k.id));

interface NpcView {
  id: string;
  rig: Rig;
  x: number;
  z: number;
  face: number;
  /** orari del villaggio: dove deve andare, se cammina, se dorme in casa o è seduto */
  tx?: number;
  tz?: number;
  moving?: boolean;
  asleep?: boolean;
  sit?: boolean;
  label: HTMLDivElement;
  markEl: HTMLSpanElement;
  mark: string;
  blob: THREE.Mesh;
}

interface UnitView {
  rig: Rig;
  /** vita ed equilibrio sopra la testa (barre.ts) */
  bar?: Vita;
  tint: string;
  face: number;
  /** secondi da quando è comparso: i mostri emergono dal pavimento */
  born: number;
  stars?: THREE.Group;
  /** scudo visto l'ultima volta, e quando ha fermato l'ultimo colpo */
  scudo?: number;
  scudoT?: number;
  /** aura dei campioni d'élite e dei boss di grado (elitefx.ts) */
  aura?: Aura;
  /** secondi di bagliore rosso mentre il mostro carica il colpo */
  charge?: number;
  chargeMark?: THREE.Mesh;
  /** mostro con mosse sue (belve.ts): quale, e se è un boss */
  belva?: string;
  capo?: boolean;
  /** boss non ancora entrato in scena: resta invisibile finché non parte la sua entrata */
  celato?: number;
  blob?: Macchia;
  /** secondi di tremolio dopo essere stato colpito (si vede anche durante il fermo-immagine) */
  jolt?: number;
  /** passi: tempo dall'ultimo sbuffo di polvere */
  step?: number;
  /** tempo d'attacco visto l'ultima volta: se torna indietro è partito un colpo nuovo */
  lastAtk?: number;
  lastCast?: number;
  /** scia del salto e dello scatto */
  trail?: number;
  /** sta su una barca: il suo modello segue il beccheggio */
  aBordo?: boolean;
  hero?: boolean;
  /** eroe: chi è e con che skin (in due uno stesso id può passare a un altro eroe: il modello si rifà) */
  heroId?: string;
  heroSkin?: string;
  /** secondi da quando è uscito dalla nuvola del cambio d'eroe */
  poofIn?: number;
  /** Torre di Guardia: quota voluta (0 a terra, in cima sulla terrazza), quota a cui è disegnato ora,
   *  ultima posizione vista e la salita (o discesa) in corso lungo la scala esterna */
  elevWant?: number;
  elevY?: number;
  lastX?: number;
  lastZ?: number;
  climb?: { t: number; path: [number, number, number][]; lens: number[] };
  /** scia luminosa dell'arma durante i colpi */
  ribbon?: { mesh: THREE.Mesh; samples: { a: THREE.Vector3; b: THREE.Vector3; t: number }[]; color: THREE.Color };
  /** le tre mosse d'attacco base (mosse.ts) */
  mosse?: [Mossa, Mossa, Mossa] | null;
  /** colpo in arrivo: secondi al contatto. Fino ad allora il bersaglio non reagisce e resta dov'era */
  attesa?: number;
  /** lampo del colpo, dal contatto */
  lampo?: number;
  /** spinta: di quanto il modello è ancora indietro rispetto a dove le regole l'hanno già messo */
  sx?: number;
  sz?: number;
  ux?: number;
  uz?: number;
  rotolava?: boolean;
  /** compagno animale: specie e accessorio (se cambiano, il modello si rifà) */
  petKey?: string;
}

const RIBBON_N = 18;
const RIBBON_LIFE = 0.16;

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size: number;
  color: THREE.Color;
  /** gravità: 9 di base, negativa per fumo e vapore che salgono */
  g?: number;
  /** polvere o fumo (sbuffo opaco) invece di una luce: deciso dal colore la prima volta */
  puff?: boolean;
  spin?: number;
}

interface Floater {
  el: HTMLDivElement;
  /** quanto sale (le scritte degli oggetti salgono lente e lontano) */
  rise: number;
  /** verso in cui il numero scivola di lato mentre sale (arco) */
  dir: number;
  /** quanto rimbalza comparendo: i critici di più */
  pop: number;
  x: number;
  y: number;
  z: number;
  t: number;
  max: number;
  /** scritte degli oggetti: punto fisso sullo schermo da cui salgono piano */
  sx?: number;
  sy?: number;
}

const MAX_PARTICLES = 1000;
/** il modello di un compagno si rifà quando cambia specie, accessorio o forma (evoluzione) */
const petKeyOf = (u: Unit) => `${u.pet?.sp}|${u.pet?.acc ?? ''}|${u.pet?.evo ? 1 : 0}`;
const PET_FX_COLOR: Record<string, string> = Object.fromEntries(PETS.map((p) => [p.id, p.fxColor]));
/** eroi e abitanti un po' più grandi dei mostri comuni, così si leggono meglio */
const HERO_SCALE = 1.18;
const TORCH_LIGHTS = 3;
/** modelli di mostri tenuti da parte quando escono dallo schermo: il prossimo uguale è già pronto */
const MAX_SCORTA = 28;
/** millesimi per fotogramma da spendere al massimo in modelli nuovi */
const MS_MODELLI = 3;

function at3<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/** Mette una scritta col piede in (x, y). I numeri restano sull'elemento: chi controlla che le scritte non si
 *  tocchino (hud.ts) li legge da lì, senza costringere il browser a rifare l'impaginazione a ogni fotogramma. */
function posaScritta(el: HTMLElement & { posto?: { x: number; y: number } }, x: number, y: number) {
  (el.posto ??= { x: 0, y: 0 }).x = x;
  el.posto.y = y;
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

/** Segna una risorsa come condivisa: `disposeTree` non la libera. */
function shared<T extends { userData: Record<string, unknown> }>(r: T): T {
  r.userData.shared = true;
  return r;
}

/** Toglie un oggetto dalla scena e libera geometrie, materiali e texture che non sono condivisi. */
function disposeTree(root: THREE.Object3D) {
  root.removeFromParent();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mats = m.material as THREE.Material | THREE.Material[] | undefined;
    if (!mats) return;
    for (const mat of Array.isArray(mats) ? mats : [mats]) {
      if (mat.userData.shared) continue;
      const map = (mat as THREE.MeshBasicMaterial).map;
      if (map && !map.userData.shared) map.dispose();
      mat.dispose();
    }
  });
}

type Posto = ReturnType<World['slotOf']>;
const chiaveEroe = (s: Posto) => s.def.id + '|' + gearKey(s);
const modelloEroe = (s: Posto) => {
  const def = heroById(s.def.id);
  return buildHero(def, skinOf(def, s.skin), s.arma, s.gear);
};

/** le frecce volano a decine: una forma sola per tipo */
const frecce = (k: string) => (k === 'osso' ? calco('freccia-osso', () => freccia(0.6, 0.02, '#e8e2d0', '#f8f2e0', 0.15, '#6a7a5a', '#3a4a34')) : calco('freccia', () => freccia(0.6, 0.02, '#9a7450', '#e4eaf2', 0.15)));

export class GameView {
  renderer: THREE.WebGLRenderer;
  private pixel: PixelPipeline;
  scene = new THREE.Scene();
  // piano vicino a 0.5 (la camera non scende mai così vicino): profondità più precisa, niente superfici che si contendono il pixel
  camera = new THREE.PerspectiveCamera(48, 1, 0.5, 80);
  private overlay: HTMLElement;
  /** obiettivo della missione seguita, deciso da main.ts a ogni fotogramma */
  questGoal: QuestGoal | null = null;
  /** --- mondo: panchine e scavi (vedi src/mondo.ts) ---
   * `panorama` 0..1: seduti su una panchina la camera si allontana e si abbassa piano verso il
   * paesaggio, nella direzione `panoDir` (radianti, come `face`); `poseHook` ritocca la posa
   * dell'eroe (lo scavo) dopo l'animazione normale. */
  panorama = 0;
  panoDir = 0;
  private panoK = 0;
  poseHook: ((u: Unit, rig: Rig, dt: number) => void) | null = null;
  private questMark: QuestMarker | null = null;
  /** dentro casa: l'interno e, da parte, il mondo aperto nascosto (non si ricostruisce all'uscita) */
  private house: HouseView | null = null;
  private tower: THREE.Group | null = null;
  private outside: { ow: OverworldScene; owData: OverworldData; bg: THREE.Scene['background']; fog: THREE.Scene['fog']; far: number } | null = null;
  private time = 0;

  // luci
  private hemi = new THREE.HemisphereLight('#9fb4ff', '#2a2018', 1.1);
  private sun = new THREE.DirectionalLight('#ffe7c2', 1.4);
  private heroLight = new THREE.PointLight('#ffb766', 14, 10, 1.3);
  private torchLights: THREE.PointLight[] = [];
  /** cielo del mondo aperto: ora del giorno (0-1, 0 = mezzanotte) e meteo */
  sky = new Sky();
  /** stagioni (terreno, alberi, tetti, petali/lucciole/foglie) e decorazioni delle feste */
  seasonFx = new SeasonFx();
  festaFx = new FestaFx();
  dayPhase = 0.4;
  private skyCols: Record<'t' | 'a' | 'haze' | 'dusk' | 'night' | 'flash' | 'hemiN' | 'sunD', THREE.Color> | null = null;
  /** quanto è notte adesso (0 giorno, 1 notte fonda): lo usano anche le luci delle torce */
  night = 0;
  /** quale torcia illumina ogni luce e quanto è accesa (0..1) */
  private torchSlots: { tr: { x: number; z: number; flame: THREE.Mesh; phase: number } | null; fade: number }[] = Array.from({ length: TORCH_LIGHTS }, () => ({ tr: null, fade: 0 }));

  // dungeon
  private level = new THREE.Group();
  private torches: { x: number; z: number; flame: THREE.Mesh; phase: number; s?: number }[] = [];
  private stairs = new THREE.Group();
  private portal: StairsPortal | null = null;
  /** discesa al piano successivo e arrivo nel nuovo piano */
  private descent: { t: number; spin: number } | null = null;
  private arrival: { t: number } | null = null;
  private zoom = 1;

  // entità
  private units = new Map<number, UnitView>();
  /** eroi che spariscono nel fumo al cambio */
  private poofs: { rig: Rig; t: number; s: number }[] = [];
  /** secondi rimasti in cui un eroe che compare o sparisce fa parte del cambio */
  private swapT = 0;
  private dying: { rig: Rig; t: number; vx: number; vz: number; spin: number; lift: number; attesa?: number; eroe?: boolean; def?: string; boss?: boolean; s0?: number; colpo?: boolean }[] = [];
  /** i colpi a strati (render/fendente.ts): un disegno solo per tutti */
  /** effetti a pixel (pixelfx): vedi pixelfx.ts */
  readonly pixfx = new PixFx(this.scene);
  private abilita: Abilita;
  readonly fendenti = new Fendenti(this.scene);
  /** effetti dei colpi base in attesa del contatto della posa */
  private coda: { t: number; e: GameEvent }[] = [];
  /** quanto manca al contatto per i colpi dell'ultimo `consume`: main.ts ci fa partire il fermo-immagine */
  ritardo = 0;
  /** direzione e forza dell'ultimo colpo ricevuto da ogni mostro: chi muore vola via da lì */
  private lastHit = new Map<number, { dx: number; dz: number; power: number }>();
  /** spinta della camera nella direzione del colpo, e un piccolo zoom sui colpi finali */
  private kick = new THREE.Vector2();
  private punch = 0;
  private realTime = 0;
  private projs = new Map<number, THREE.Object3D>();
  private zones = new Map<number, THREE.Group>();
  private picks = new Map<number, THREE.Object3D>();
  private props = new Map<number, PropView>();
  private heroRing: THREE.Mesh;
  private heroArrow: THREE.Mesh;

  // effetti
  private particles: Particle[] = [];
  private pMesh: THREE.InstancedMesh;
  private puffMesh: THREE.InstancedMesh;
  private hsl = { h: 0, s: 0, l: 0 };
  private bolts: { line: THREE.Line; t: number }[] = [];
  /** cerchi magici a terra: girano, si allargano un poco e svaniscono */
  private circles: { mesh: THREE.Group; t: number; max: number; r: number; spin: number }[] = [];
  private floaters: Floater[] = [];
  /** barriere della parata, una per eroe in guardia */
  private guards = new Map<number, { g: THREE.Group; fade: number; flash: number; spin: number }>();
  /** piccoli effetti animati a funzione: restituiscono false quando hanno finito */
  private tickers: ((dt: number) => boolean)[] = [];
  /** il sistema chiede meno movimento: scossa ridotta */
  calm = reducedMotion();
  /** opzioni: forza della scossa (0-1) e numeri del danno */
  shakeMul = 1;
  showNumbers = true;
  private columns: { mesh: THREE.Mesh; t: number }[] = [];
    private trauma = 0;
  private camTarget = new THREE.Vector3();

  // mondo aperto
  ow: OverworldScene | null = null;
  private owData: OverworldData | null = null;
  private npcs: NpcView[] = [];
  /** Pippo, la calopsite della locanda, con il suo nome sopra e le note che fischietta */
  private pippo: { bird: Pippo; stand: THREE.Group; label: HTMLDivElement; notes: { s: THREE.Sprite; t: number }[]; x: number; z: number } | null = null;
  private noteTex: THREE.CanvasTexture | null = null;
  private pippoSang = false;
  private fogColor = new THREE.Color();
  private smokeT = 0;

  // hub
  private hub = new THREE.Group();
  private hubRigs: Rig[] = [];
  /** mezza larghezza da inquadrare nel menu (più larga con l'amico nella lobby) */
  private hubLargo = 3;
  private shopLabels: { el: HTMLDivElement; x: number; z: number; shop?: string; closed?: boolean }[] = [];
  private hubBanners: THREE.Mesh[] = [];
  private hubFires: THREE.PointLight[] = [];
  private hubMotes: THREE.Points | null = null;
  /** cerchio di rune sotto le statue e monete del tesoro che luccicano */
  private hubRunes: THREE.Object3D[] = [];
  private hubGlints: THREE.Mesh[] = [];
  private hubLabels: HTMLElement[] = [];
  mode: 'hub' | 'gioco' = 'hub';

  private blobGeo = shared(new THREE.CircleGeometry(0.42, 8));
  private blobMat = shared(new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.5, depthWrite: false }));
  private barre = new Barre(this.scene, this.blobGeo, this.blobMat);
  private tmp = new THREE.Vector3();
  /** orientamento fisso del sole (dalla direzione -5, 12, 6) e il suo inverso, per allineare l'ombra ai texel */
  private sunRot = new THREE.Matrix4().lookAt(new THREE.Vector3(-5, 12, 6), new THREE.Vector3(), new THREE.Vector3(0, 1, 0));
  private sunInv = this.sunRot.clone().transpose();
  /** verso il sole (o la luna): fisso nei sotterranei, segue l'ora nel mondo aperto */
  private sunDir = new THREE.Vector3(-5, 12, 6).normalize();
  private sunDirSet = new THREE.Vector3(-5, 12, 6).normalize();
  private rig = newLightRig();
  private post: PostLook = { bloom: 0, bloomThr: 1, grade: new THREE.Color(1, 1, 1), lift: new THREE.Color() };
  private lookSet = false;
  private shadowAge = 0;
  private shadowDirty = true;
  private firmaRaccolte = 0;
  /** qualità bassa: niente ombre, bagliore e raggi */
  private lowFx = false;
  /** quanto sono bagnati strade e fango (pioggia), si asciuga piano */
  private wet = 0;
  private projA = new THREE.Vector3();
  private sunSnap = new THREE.Vector3();
  private dummy = new THREE.Object3D();

  /** carica e rilascio delle abilità: incudine, esplosioni, crepe, schegge */
  private skillFx: SkillFx;
  /** Barrù, il gigante errante: orme, nebbia, masso, caduta (render/barru.ts) */
  private barruFx: BarruFx;
  /** gli stessi effetti per Avrà Aura, col suo pallone (render/aura.ts) */
  private auraFx: BarruFx;
  /** le entrate in scena dei boss (render/entrate.ts) */
  readonly entrate: Entrate;
  /** le mosse di mostri e boss: attacchi, comparse, barcollamenti, morti */
  private belve: Belve;
  private alberiGiu = 0;
  private fxMostri!: FxMostri;
  private scenaQui: { x0: number; x1: number; z0: number; z1: number; k: number } | null = null;
  /** un suono chiesto da un effetto */
  onSuono: ((s: string) => void) | null = null;
  /** le barche sul mare (render/barca.ts) */
  barche: BarcheVista | null = null;
  private luceMare = { dir: new THREE.Vector3(0, 1, 0), key: new THREE.Color(), sky: new THREE.Color(), glint: 1, glintPow: 200, pioggia: 0 };
  private schiumaCol = new THREE.Color();
  private luceTmp = new THREE.Color();
  /** la carovana in viaggio (render/carovana.ts) */
  private carView: CaravanView;
  // --- cavalcature ---
  cavalli: CavalliLayer;
  /** zoccolo a terra (k 0..1) o verso della bestia (k = -1): i suoni li fa src/cavalli.ts */
  onZoccolo: ((id: string, x: number, z: number, k: number) => void) | null = null;
  private solido: World | null = null;
  /** quanto si è in sella (morbido): la camera si allarga e guarda avanti */
  private rideK = 0;
  private rideX = 0;
  private rideZ = 0;

  constructor(canvas: HTMLCanvasElement, overlay: HTMLElement) {
    this.overlay = overlay;
    const fxHost: AbilitaHost = {
      scene: this.scene,
      emit: (p) => {
        if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
        this.particles.push(p);
      },
      ring: (x, z, r, c) => this.ring(x, z, r, c),
      fendenti: this.fendenti,
      recita: (id, m, c, r) => this.mossaDi(id, m, c, r),
      sobbalzo: (id, dx, dz, f) => this.sobbalza(id, dx, dz, f),
      magicCircle: (x, z, r, c, m) => this.magicCircle(x, z, r, c, m),
      column: (x, z, c) => this.column(x, z, c),
      shake: (tr, pu = 0) => {
        this.trauma = Math.min(1, this.trauma + tr * (this.calm ? 0.3 : 1) * this.shakeMul);
        if (pu && !this.calm) this.punch = Math.max(this.punch, pu);
      },
      nemici: (x, z, r) => (this.solido?.units ?? []).filter((u) => u.team === 'mostri' && !u.dead && Math.hypot(u.x - x, u.z - z) < r + u.r),
      dopo: (t, fn) => (t > 0 ? this.dopo(t, fn) : fn()),
      ogni: (fn) => void this.tickers.push(fn),
      corpo: (id) => this.units.get(id)?.rig.root.position ?? null,
      cosa: (nome, x, z, dir, n) => this.skillFx.cosa(nome, x, z, dir, n),
      lascia: (id) => {
        const v = this.units.get(id);
        if (v) smetti(v.rig);
      },
    };
    this.skillFx = new SkillFx(fxHost);
    this.abilita = new Abilita(this.pixfx, fxHost);
    this.entrate = new Entrate(this.scene, {
      spark: (x, y, z, vx, vy, vz, max, size, color, g) => this.spark(x, y, z, vx, vy, vz, max, size, color, g),
      impatto: (style, color, x, z, r) => this.skillFx.styleImpact(style, color, x, z, r),
      shake: (a, pu = 0) => {
        this.trauma = Math.min(1, this.trauma + a * this.shakeMul);
        if (pu && !this.calm) this.punch = Math.max(this.punch, pu);
      },
      suono: (s) => this.onSuono?.(s),
      lowFx: () => this.lowFx,
      camera: () => this.camera,
    });
    this.fxMostri = new FxMostri(this.pixfx);
    this.belve = new Belve({
      fx: this.fxMostri,
      spark: (x, y, z, vx, vy, vz, max, size, color, g) => this.spark(x, y, z, vx, vy, vz, max, size, color, g),
      tocco: (s, c, x, z, fx, fz, big) => this.skillFx.basicHit(s, c, x, z, fx, fz, big),
      tonfo: (x, z, fx, fz, f, c) => this.skillFx.tonfo(x, z, fx, fz, f, c),
      shake: (a) => (this.trauma = Math.min(1, this.trauma + a * (this.calm ? 0.3 : 1) * this.shakeMul)),
      lowFx: () => this.lowFx,
      fendenti: this.fendenti,
      camera: () => this.camera,
      scene: this.scene,
    });
    const passi: BarruFxHooks = {
      spark: (x, y, z, vx, vy, vz, max, size, color, g) => this.spark(x, y, z, vx, vy, vz, max, size, color, g),
      ring: (x, z, r, c) => this.ring(x, z, r, c),
      shake: (a) => (this.trauma = Math.min(1, this.trauma + a * (this.calm ? 0.3 : 1) * this.shakeMul)),
      lowFx: () => this.lowFx,
      dispose: (rig) => this.disposeRig(rig),
    };
    this.barruFx = new BarruFx(this.scene, passi);
    this.auraFx = new BarruFx(this.scene, passi, AURA, VIOLA, ORO, pallone(0.52));
    this.carView = new CaravanView(this.scene, {
      spark: (x, y, z, vx, vy, vz, max, size, color, g) => this.spark(x, y, z, vx, vy, vz, max, size, color, g),
      lowFx: () => this.lowFx,
    });
    this.cavalli = new CavalliLayer(
      this.scene,
      {
        spark: (x, y, z, vx, vy, vz, max, size, color, g) => this.spark(x, y, z, vx, vy, vz, max, size, color, g),
        lowFx: () => this.lowFx,
        solid: (x, z) => this.solido?.solidAt(x, z) ?? false,
        passo: (id, x, z, k) => this.onZoccolo?.(id, x, z, k),
        voce: (id, x, z) => this.onZoccolo?.(id, x, z, -1),
      },
    );
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      // sulla tela arriva solo l'ultimo passaggio, un foglio piatto: la profondità sarebbe memoria sprecata
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    // nel gioco pubblicato non si rileggono i messaggi di ogni shader: è un'attesa in più per ognuno
    // (in sviluppo e nelle prove con vite gli errori si vedono ancora)
    this.renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
    this.pixel = new PixelPipeline(this.renderer);
    // Il telefono può perdere la grafica (memoria piena, app in secondo piano). three.js la
    // ricrea da solo, ma le texture dipinte e poi liberate (il terreno) vanno ridipinte.
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    // ombre del sole e della luna solo nel mondo aperto, per alberi, case e rocce: sotto i
    // personaggi resta la macchia scura degli anni '90
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.pixfx.avvia(this.renderer);

    this.scene.add(this.hemi, this.sun, this.sun.target, this.heroLight);
    this.scene.add(this.sky.group);
    this.sky.group.visible = false;
    this.sun.castShadow = false;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -21;
    sc.right = 21;
    sc.top = 21;
    sc.bottom = -21;
    sc.near = 1;
    sc.far = 90;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;
    for (let i = 0; i < TORCH_LIGHTS; i++) {
      const l = new THREE.PointLight('#ffb766', 0, 7, 1.4);
      this.torchLights.push(l);
      this.scene.add(l);
    }

    this.scene.add(this.level, this.hub);

    // particelle a pixel: punti di luce a due gradini e sbuffi di polvere a retino, sempre rivolti alla camera
    const glowM = materialePixel(false), puffM = materialePixel(true);
    this.pMesh = new THREE.InstancedMesh(quadGeo(), glowM, MAX_PARTICLES);
    this.puffMesh = new THREE.InstancedMesh(quadGeo(), puffM, MAX_PARTICLES);
    this.scene.onBeforeRender = (r, _s, cam) => misuraPixel(r as THREE.WebGLRenderer, cam);
    for (const pm of [this.pMesh, this.puffMesh]) {
      pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      pm.setColorAt(0, new THREE.Color('#ffffff'));
      pm.count = 0;
      pm.frustumCulled = false;
      pm.renderOrder = 6;
      this.scene.add(pm);
    }
    this.puffMesh.renderOrder = 5;

    this.heroRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    this.heroRing.rotation.x = -Math.PI / 2;
    this.heroArrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));
    this.heroArrow.rotation.x = Math.PI / 2;
    this.scene.add(this.heroRing, this.heroArrow);
    this.heroRing.visible = this.heroArrow.visible = false;

    this.resize();
  }

  private sizeW = 0;
  private sizeH = 0;
  /** misura della tela in pixel CSS, letta solo quando cambia: rileggerla per ogni nome
   *  sopra le teste costringeva il browser a ricalcolare l'impaginazione decine di volte a fotogramma */
  private cssW = 1;
  private cssH = 1;
  private readCss() {
    const c = this.renderer.domElement;
    this.cssW = c.clientWidth || this.sizeW || 1;
    this.cssH = c.clientHeight || this.sizeH || 1;
  }
  private sizeCheck = 0;

  /** Dimensioni vere dello schermo: dopo lo schermo intero o la rotazione il browser a volte le aggiorna in ritardo. */
  private screenSize() {
    const vv = window.visualViewport;
    const w = Math.max(window.innerWidth, document.documentElement.clientWidth, vv ? Math.round(vv.width * vv.scale) : 0);
    const h = Math.max(window.innerHeight, document.documentElement.clientHeight, vv ? Math.round(vv.height * vv.scale) : 0);
    return { w, h };
  }

  /** qualità dalle opzioni: cambia la grandezza dei pixel del gioco */
  setDetail(d: number) {
    this.lowFx = d < 0.9;
    this.fendenti.leggero = this.lowFx;
    this.pixfx.leggero = this.lowFx;
    this.pixel.fx = !this.lowFx;
    if (this.pixel.detail === d) return;
    this.pixel.detail = d;
    this.resize();
  }

  resize() {
    const { w, h } = this.screenSize();
    this.sizeW = w;
    this.sizeH = h;
    this.pixel.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.readCss();
  }

  // ───────────────────────── hub ─────────────────────────

  /** `amico`: nella lobby, l'eroe in uso dell'altro giocatore sta accanto ai propri, col suo nome */
  showHub(mia: { def: HeroDef; skin: string; arma?: string; gear?: readonly GearDef[] }[], amico: { nome: string; def: HeroDef; skin: string; arma?: string; gear?: readonly GearDef[] } | null = null) {
    const team = amico ? [...mia, amico] : mia;
    this.hubLargo = team.length > 3 ? 3.9 : 3;
    this.sky.group.visible = false;
    this.clearWorld();
    this.mode = 'hub';
    this.clearGame();
    this.level.clear();
    this.hub.clear();
    this.hubRigs = [];
    this.hubFires = [];
    this.hubMotes = null;
    this.hubRunes = [];
    this.hubGlints = [];
    this.clearHubLabels();
    this.scene.background = new THREE.Color('#0e0c16');
    this.scene.fog = new THREE.Fog('#0e0c16', 10, 26);
    const tex = pixelTextures();
    const floorMat = new THREE.MeshStandardMaterial({ color: '#2a2535', roughness: 0.9, flatShading: true });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.2, 40), floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    this.hub.add(floor);
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.05, 0.95), new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.9, flatShading: true }), 400);
    let n = 0;
    for (let x = -8; x <= 8; x++)
      for (let z = -8; z <= 8; z++) {
        if (x * x + z * z > 64) continue;
        this.dummy.position.set(x, 0.02, z);
        this.dummy.rotation.set(0, ((x * 7 + z * 13) & 3) * (Math.PI / 2), 0);
        this.dummy.updateMatrix();
        tiles.setMatrixAt(n, this.dummy.matrix);
        tiles.setColorAt(n, new THREE.Color().setHSL(0.72, 0.14, 0.21 + ((x + z) & 1) * 0.04 + Math.random() * 0.03));
        n++;
      }
    tiles.count = n;
    tiles.receiveShadow = true;
    this.hub.add(tiles);
    this.dummy.rotation.set(0, 0, 0);
    // pilastri e torce sullo sfondo
    for (const x of [-4.5, 4.5]) {
      const p = new THREE.Mesh(colonnaUV(4, 1.25), new THREE.MeshStandardMaterial({ map: tex.pillar, color: texColor('#4a4358'), flatShading: true }));
      p.position.set(x, 2, -3.2);
      p.castShadow = true;
      this.hub.add(p);
      const flame = this.flame('#ffb766');
      flame.position.set(x, 2.6, -2.65);
      this.hub.add(flame);
      this.torches.push({ x, z: -2.6, flame, phase: Math.random() * 10 });
    }
    this.buildHubHall(tex);
    // tutto ciò che è fermo si smussa, si dipinge e si fonde: meno disegni e più rilievo
    rifinisci(this.hub, new Set<THREE.Object3D>([floor, tiles, ...this.torches.map((q) => q.flame), ...this.hubBanners, ...this.hubGlints, ...this.hubRunes, ...(this.hubMotes ? [this.hubMotes] : [])]));
    const slots = team.length > 3 ? [-2.85, -0.95, 0.95, 2.85] : [-1.85, 0, 1.85];
    team.forEach((m, i) => {
      const suo = amico !== null && m === amico;
      const ped = new THREE.Mesh(cilindroUV([[0, -0.15], [0.86, -0.15], [0.84, -0.06], [0.76, -0.02], [0.74, 0.08], [0.78, 0.12], [0.74, 0.15], [0, 0.15]], 12), new THREE.MeshStandardMaterial({ map: tex.cap, color: texColor('#544b66'), flatShading: true }));
      ped.position.set(slots[i], 0.15, team.length > 3 ? (i === 1 || i === 2 ? 0.3 : 0) : i === 1 ? 0.3 : 0);
      ped.receiveShadow = ped.castShadow = true;
      this.hub.add(ped);
      const ringColor = suo ? '#9fe7ff' : RARITY_COLOR[m.def.rarity];
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 4, 24), new THREE.MeshBasicMaterial({ color: ringColor, toneMapped: false }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(slots[i], 0.27, ped.position.z);
      this.hub.add(ring);
      const arma = armaFromKey(m.arma);
      const rig = buildHero(m.def, skinOf(m.def, m.skin), arma && arma.cls === m.def.attack ? arma : undefined, m.gear);
      rig.root.position.set(slots[i], 0.3, ped.position.z);
      rig.root.rotation.y = -slots[i] * 0.18;
      rig.root.scale.setScalar(1.28);
      this.hub.add(rig.root);
      this.hubRigs.push(rig);
      // nome sopra la statua, centrato sulla sua testa
      const label = document.createElement('div');
      label.className = 'hub-label';
      label.textContent = m.def.name;
      label.style.color = RARITY_COLOR[m.def.rarity];
      // dell'amico si legge il suo nome: l'eroe si riconosce guardandolo
      if (suo) {
        label.textContent = amico.nome;
        label.style.color = '#9fe7ff';
        label.classList.add('amico');
      }
      this.overlay.append(label);
      this.hubLabels.push(label);
    });
    this.sun.position.set(3, 9, 7);
    this.sun.target.position.set(0, 0, 0);
    this.heroLight.position.set(0, 3, 3.5);
    this.heroLight.intensity = 30;
    this.sun.intensity = 2.2;
    this.heroLight.color.set('#ffc98a');
    this.hemi.intensity = 1.6;
  }

  /**
   * La sala della cripta dietro le statue: muro con archi e vetrata, stendardi, bracieri,
   * candele, teschi, catene, statue di guardiani, una scala che scende e polvere nella luce della luna.
   */
  private buildHubHall(tex: ReturnType<typeof pixelTextures>) {
    const H = this.hub;
    const stone = (c: string, map = tex.brick) => new THREE.MeshStandardMaterial({ map, color: texColor(c), roughness: 0.95, flatShading: true });
    const plain = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
    const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T => {
      o.position.set(x, y, z);
      o.rotation.y = ry;
      o.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).castShadow = (c as THREE.Mesh).receiveShadow = true;
      });
      H.add(o);
      return o;
    };
    const wallMat = stone('#3e3850');
    // muro curvo di fondo, fatto a segmenti: ogni segmento ha un arco cieco
    const segs = 9;
    for (let i = 0; i < segs; i++) {
      const a = -1.25 + (i / (segs - 1)) * 2.5;
      const r = 7.2;
      const x = Math.sin(a) * r;
      const z = -Math.cos(a) * r + 1.2;
      const seg = new THREE.Group();
      seg.add(at3(new THREE.Mesh(new THREE.BoxGeometry(2.7, 6, 0.6), wallMat), 0, 3, 0));
      // nicchia ad arco più scura con candela
      const niche = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.2), plain('#14111c'));
      seg.add(at3(niche, 0, 2.1, 0.32));
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 10, 1, false, 0, Math.PI), plain('#14111c'));
      archTop.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      seg.add(at3(archTop, 0, 3.0, 0.32));
      // lesena tra due archi
      seg.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 0.4), stone('#4a4360', tex.pillar)), 1.35, 3, 0.25));
      seg.add(at3(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 0.8), stone('#544b66', tex.cap)), 0, 6.0, 0.1));
      if (i % 2 === 0 && i !== 4) {
        // teschio nella nicchia
        const skull = new THREE.Group();
        skull.add(new THREE.Mesh(masso(5, 0.17, 0.16, 0.18, 18), plain('#d8ccb0')));
        skull.add(at3(new THREE.Mesh(blocco(0.17, 0.09, 0.13, 0.025), plain('#d8ccb0')), 0, -0.13, 0.06));
        for (const ex of [-0.06, 0.06]) skull.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), plain('#120c0c')), ex, 0.0, 0.15));
        seg.add(at3(skull, 0, 1.36, 0.42));
      } else if (i !== 4) {
        const c = this.candle(0.22);
        seg.add(at3(c, 0, 1.2, 0.42));
      }
      put(seg, x, 0, z, -a);
    }
    // vetrata centrale con la luna: luce fredda che entra di sbieco
    const win = new THREE.Group();
    win.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.1), new THREE.MeshBasicMaterial({ color: '#3a5a9a', toneMapped: false })), 0, 0, 0));
    const winTop = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#3a5a9a', toneMapped: false }));
    win.add(at3(winTop, 0, 1.3, 0.001));
    win.add(at3(new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: '#dfe8ff', toneMapped: false })), 0.15, 0.9, 0.06));
    for (const x of [-0.4, 0.4]) win.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.9, 0.06), plain('#1a1622')), x, 0.3, 0.07));
    for (const y of [-0.5, 0.4]) win.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), plain('#1a1622')), 0, y, 0.07));
    put(win, 0, 3.4, -5.65);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.9, 6.5, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#8fb0ff', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    beam.position.set(0, 2.4, -3.2);
    beam.rotation.x = -0.6;
    H.add(beam);
    const moon = new THREE.PointLight('#8fb0ff', 14, 12, 1.6);
    moon.position.set(0, 3.2, -4.6);
    H.add(moon);
    // stendardi appesi ai lati, con un'onda lenta
    this.hubBanners = [];
    for (const [x, c] of [[-3.3, '#6a1424'], [3.3, '#6a1424'], [-5.6, '#2a1e4a'], [5.6, '#2a1e4a']] as const) {
      const g = new THREE.Group();
      g.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), plain('#2a2018')), 0, 0, 0)).rotation.z = Math.PI / 2;
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.4, 1, 6), plain(c, { side: THREE.DoubleSide }));
      cloth.position.y = -1.25;
      g.add(cloth);
      g.add(at3(new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), plain('#c9a227', { side: THREE.DoubleSide, emissive: '#5a4210' })), 0, -0.9, 0.01));
      const z = -Math.sqrt(Math.max(0, 6.8 * 6.8 - x * x)) + 1.6;
      put(g, x, 5.2, z, -Math.asin(x / 7.2));
      this.hubBanners.push(cloth);
    }
    // bracieri accesi davanti al muro
    for (const x of [-3.2, 3.2]) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(tornito([[0, 0], [0.3, 0], [0.26, 0.1], [0.1, 0.2], [0.08, 0.5], [0.13, 0.58], [0.08, 0.66], [0.12, 0.85], [0, 0.85]], 8), plain('#45404e', { metalness: 0.4 })));
      b.add(new THREE.Mesh(tornito([[0, 0.82], [0.2, 0.86], [0.4, 1.04], [0.46, 1.18], [0.5, 1.2], [0.48, 1.27], [0.4, 1.25], [0.36, 1.14], [0, 1.14]], 10), plain('#5a5464', { metalness: 0.5 })));
      b.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 8), plain('#ff8a2a', { emissive: '#ff6a10', emissiveIntensity: 1.5 })), 0, 1.2, 0));
      put(b, x, 0, -1.9);
      const flame = this.flame('#ff9a3c');
      flame.scale.setScalar(1.6);
      flame.position.set(x, 1.45, -1.9);
      H.add(flame);
      this.torches.push({ x, z: -1.9, flame, phase: Math.random() * 10, s: 1.6 });
      const l = new THREE.PointLight('#ff8a3a', 9, 6, 1.8);
      l.position.set(x, 1.8, -1.9);
      H.add(l);
      this.hubFires.push(l);
    }
    // statue dei guardiani incappucciati con la spada, ai due lati
    for (const sx of [-1, 1]) {
      const st = new THREE.Group();
      // guardiano di pietra: piedistallo, veste a pieghe, cappuccio, mani sull'elsa
      const pz = (geo: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0) => st.add(at3(new THREE.Mesh(geo, plain(c)), x, y, z));
      const A = '#6a647c', B = '#4c475a', C = '#8a849c';
      pz(blocco(1.06, 0.2, 1.06, 0.04), B, 0, 0.1, 0);
      pz(blocco(0.88, 0.4, 0.88, 0.04), A, 0, 0.4, 0);
      pz(blocco(1.0, 0.1, 1.0, 0.03), C, 0, 0.64, 0);
      pz(tornito([[0, 0], [0.46, 0], [0.42, 0.14], [0.29, 0.9], [0.36, 1.35], [0.2, 1.55], [0, 1.56]], 9, 1, 0.8), A, 0, 0.69, 0);
      for (let k = 0; k < 5; k++) pz(ramo([[-0.3 + k * 0.15, 0.02, 0.36 - Math.abs(k - 2) * 0.05], [-0.18 + k * 0.09, 0.9, 0.24 - Math.abs(k - 2) * 0.02]], [0.06, 0.035], 4), k % 2 ? B : C, 0, 0.69, 0);
      pz(tornito([[0.54, 0], [0.44, 0.8], [0.4, 1.4], [0.2, 1.6]], 8, 1, 0.6), B, 0, 0.7, -0.14);
      pz(tornito([[0.24, 0], [0.31, 0.1], [0.28, 0.3], [0.14, 0.5], [0.02, 0.68]], 8), C, 0, 2.14, -0.02);
      pz(masso(3, 0.19, 0.2, 0.15, 14), '#0a0810', 0, 2.36, 0.09);
      for (const q of [-1, 1]) {
        pz(masso(q + 4, 0.2, 0.16, 0.2, 13), C, q * 0.37, 2.06, 0);
        pz(ramo([[q * 0.4, 2.02, 0], [q * 0.44, 1.72, 0.18], [q * 0.07, 1.74, 0.42]], [0.14, 0.12, 0.08], 6), A);
      }
      pz(tornito([[0, 0], [0.09, 0.14], [0.08, 0.98], [0, 0.98]], 4, 1, 0.35), C, 0, 0.7, 0.46);
      pz(blocco(0.42, 0.08, 0.1, 0.02), C, 0, 1.7, 0.46);
      pz(rullo(0.04, 0.04, 0.2, 6), B, 0, 1.84, 0.46);
      put(st, sx * 4.9, 0, -2.6, -sx * 0.5);
    }
    // scala che scende nella cripta, dietro le statue a sinistra
    for (let i = 0; i < 5; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.5), stone('#3a3448', tex.cap));
      put(step, -6.4 + i * 0.12, 0.09 + (4 - i) * 0.18, 0.2 - i * 0.5, 0.9);
    }
    // catene che pendono dall'alto
    for (const [x, z, n] of [[-2.4, -3.6, 7], [2.6, -3.8, 9], [-6.0, -1.0, 6]] as const) {
      for (let i = 0; i < n; i++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 4, 8), plain('#4a4650', { metalness: 0.6 }));
        link.position.set(x, 6 - i * 0.12, z);
        link.rotation.y = (i % 2) * (Math.PI / 2);
        H.add(link);
      }
    }
    // candele sparse sul pavimento, ossa e qualche teschio
    for (const [x, z] of [[-2.9, 1.2], [-3.4, 0.6], [3.0, 1.1], [3.5, 0.4], [-1.0, -1.6], [1.1, -1.7], [-4.2, -0.6], [4.3, -0.8]] as const) {
      const c = this.candle(0.18 + ((x * 13) % 3 + 3) % 3 * 0.08);
      c.position.set(x, 0, z);
      H.add(c);
    }
    for (const [x, z, r] of [[-3.8, 1.5, 0.4], [3.9, 1.6, 2.2], [-4.6, 0.2, 1.1]] as const) {
      const skull = new THREE.Group();
      skull.add(new THREE.Mesh(masso(6, 0.15, 0.14, 0.16, 18), plain('#cfc2a6')));
      skull.add(at3(new THREE.Mesh(blocco(0.14, 0.07, 0.1, 0.02), plain('#cfc2a6')), 0, -0.1, 0.07));
      for (const ex of [-0.05, 0.05]) skull.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), plain('#120c0c')), ex, 0, 0.13));
      skull.add(at3(new THREE.Mesh(ramo([[-0.24, 0, 0], [0, 0.015, 0], [0.24, 0, 0]], [0.045, 0.028, 0.045], 6), plain('#cfc2a6')), 0.2, -0.1, -0.2)).rotation.y = 0.6;
      put(skull, x, 0.14, z, r);
    }
    // ragnatele negli angoli alti
    for (const sx of [-1, 1]) {
      const web = new THREE.Mesh(new THREE.CircleGeometry(1.1, 6, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8c8d8', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, wireframe: true }));
      web.position.set(sx * 1.4, 5.9, -5.4);
      web.rotation.z = sx > 0 ? Math.PI / 2 : Math.PI;
      H.add(web);
    }
    this.buildHubTreasures(put, plain);
    // polvere che fluttua nella luce
    const N = 90;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = Math.random() * 5;
      pos[i * 3 + 2] = -4 + Math.random() * 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.hubMotes = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe2b0', size: 0.05, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    H.add(this.hubMotes);
  }

  /**
   * Il bottino della compagnia ai lati della sala: un baule aperto pieno d'oro, una rastrelliera
   * d'armi, botti, casse e sacchi, un leggio col grimorio, un tappeto e il cerchio di rune sotto le statue.
   */
  private buildHubTreasures(
    put: <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry?: number) => T,
    plain: (c: string, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial,
  ) {
    const H = this.hub;
    const gold = plain('#ffcf4a', { metalness: 0.7, roughness: 0.35, emissive: '#5a3a08', emissiveIntensity: 0.6 });
    const wood = plain('#7a4a24');
    const darkWood = plain('#4a2c14');
    const iron = plain('#6a6a76', { metalness: 0.6, roughness: 0.4 });
    // ── baule del tesoro, aperto, con un mucchio d'oro e gioielli (a sinistra) ──
    const chest = new THREE.Group();
    chest.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.5, 0.64), darkWood), 0, 0.27, 0));
    for (let i = 0; i < 3; i++) chest.add(at3(new THREE.Mesh(blocco(1.12, 0.17, 0.72, 0.025), i % 2 ? plain('#94602f') : wood), 0, 0.1 + i * 0.18, 0));
    for (const x of [-0.53, 0.53]) for (const z of [-0.33, 0.33]) chest.add(at3(new THREE.Mesh(blocco(0.1, 0.58, 0.1, 0.02), iron), x, 0.29, z));
    for (const x of [-0.42, 0.42]) chest.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.57, 0.72), iron), x, 0.28, 0));
    // coperchio a botte spalancato all'indietro
    const lid = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * Math.PI;
      const t = new THREE.Mesh(blocco(1.1, 0.05, 0.2, 0.015), i % 2 ? plain('#94602f') : wood);
      t.position.set(0, Math.sin(a) * 0.3, 0.34 - Math.cos(a) * 0.34);
      t.rotation.x = -Math.atan2(Math.cos(a) * 0.3, Math.sin(a) * 0.34);
      lid.add(t);
      for (const x of [-0.42, 0.42]) {
        const b = t.clone();
        b.geometry = blocco(0.09, 0.035, 0.21, 0.01);
        b.material = iron;
        b.position.set(x, Math.sin(a) * 0.33, 0.34 - Math.cos(a) * 0.37);
        lid.add(b);
      }
    }
    lid.position.set(0, 0.55, -0.35);
    lid.rotation.x = -1.9;
    chest.add(lid);
    // mucchio d'oro che trabocca
    const heap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gold);
    heap.scale.set(1, 0.45, 0.65);
    chest.add(at3(heap, 0, 0.52, 0));
    for (let i = 0; i < 18; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), gold);
      const a = i * 2.4;
      const r = 0.55 + (i % 4) * 0.12;
      c.position.set(Math.cos(a) * r, 0.02 + (i % 3) * 0.01, Math.sin(a) * r * 0.7 + 0.35);
      c.rotation.set((i % 5) * 0.4, a, (i % 3) * 0.5);
      chest.add(c);
      if (i % 3 === 0) {
        c.material = gold.clone();
        this.hubGlints.push(c);
      }
    }
    // gemme
    for (const [x, z, col] of [[-0.2, 0.05, '#ff3a5c'], [0.18, -0.08, '#3ae0ff'], [0.05, 0.12, '#7dff9a']] as const) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8, roughness: 0.2 }));
      chest.add(at3(gem, x, 0.72, z));
      this.hubGlints.push(gem);
    }
    put(chest, -5.7, 0, -0.4, 0.7);
    const goldLight = new THREE.PointLight('#ffc34a', 3, 3, 2);
    goldLight.position.set(-5.6, 1, -0.2);
    H.add(goldLight);
    // ── rastrelliera d'armi con spade, ascia e scudo tondo (a destra) ──
    const rack = new THREE.Group();
    for (const x of [-0.6, 0.6]) rack.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), darkWood), x, 0.75, 0));
    for (const y of [0.4, 1.3]) rack.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.12), darkWood), 0, y, 0));
    for (const x of [-0.35, 0, 0.35]) {
      const sword = new THREE.Group();
      sword.add(at3(new THREE.Mesh(tornito([[0, 0], [0.05, 0], [0.045, 0.78], [0, 0.94]], 4, 1, 0.35), plain('#d8dce8', { metalness: 0.8, roughness: 0.25 })), 0, 0.1, 0));
      sword.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.05), gold), 0, 0.08, 0));
      sword.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), darkWood), 0, -0.06, 0));
      sword.rotation.z = x * 0.15;
      rack.add(at3(sword, x, 0.32, 0.07));
    }
    const shield = new THREE.Mesh(tornito([[0, -0.03], [0.4, -0.03], [0.42, 0], [0.3, 0.05], [0, 0.08]], 12), plain('#7a1a2c'));
    shield.rotation.x = Math.PI / 2 - 0.2;
    rack.add(at3(shield, 0.85, 0.55, 0.2));
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), gold);
    rack.add(at3(boss, 0.85, 0.56, 0.25));
    put(rack, 5.8, 0, -0.9, -0.75);
    // ── botti, casse e sacchi vicino al muro ──
    const barrel = (x: number, z: number, s = 1) => {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(tornito([[0, 0.03], [0.27, 0.03], [0.28, 0], [0.31, 0], [0.37, 0.28], [0.37, 0.52], [0.31, 0.8], [0.28, 0.8], [0.27, 0.77], [0, 0.77]], 11), wood));
      for (const [y, r] of [[0.09, 0.335], [0.27, 0.375], [0.53, 0.375], [0.71, 0.335]]) b.add(at3(new THREE.Mesh(tornito([[r - 0.01, -0.025], [r + 0.012, -0.02], [r + 0.012, 0.02], [r - 0.01, 0.025]], 11), iron), 0, y, 0));
      b.scale.setScalar(s);
      put(b, x, 0, z);
    };
    barrel(-6.6, -1.6);
    barrel(-6.1, -2.2, 0.9);
    barrel(6.6, -1.9);
    const crate = (x: number, z: number, y = 0, ry = 0) => {
      const c = new THREE.Group();
      c.add(at3(new THREE.Mesh(blocco(0.64, 0.56, 0.64, 0.02), plain('#9a6a38')), 0, 0.3, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        c.add(at3(new THREE.Mesh(blocco(0.1, 0.6, 0.1, 0.02), darkWood), sx * 0.31, 0.3, sz * 0.31));
        c.add(at3(new THREE.Mesh(blocco(0.68, 0.09, 0.08, 0.018), wood), 0, 0.3 + sx * 0.26, sz * 0.32));
        c.add(at3(new THREE.Mesh(blocco(0.08, 0.09, 0.68, 0.018), wood), sx * 0.32, 0.3 + sz * 0.26, 0));
      }
      c.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.06), darkWood), 0, 0.3, 0.36)).rotation.z = 0.7;
      put(c, x, y, z, ry);
    };
    crate(6.1, -2.6, 0, 0.3);
    crate(6.2, -2.55, 0.6, 0.9);
    for (const [x, z] of [[-6.9, -0.6], [7.0, -0.3]] as const) {
      put(new THREE.Mesh(tornito([[0, 0], [0.3, 0], [0.35, 0.16], [0.28, 0.42], [0.1, 0.54], [0.17, 0.68], [0, 0.64]], 9, 1, 0.88), plain('#c4a674')), x, 0, z);
      put(new THREE.Mesh(tornito([[0.105, -0.03], [0.13, 0], [0.105, 0.03]], 8), plain('#7a5630')), x, 0.54, z);
    }
    // ── leggio con il grimorio aperto che brilla ──
    const lect = new THREE.Group();
    lect.add(new THREE.Mesh(tornito([[0, 0], [0.3, 0], [0.28, 0.08], [0.13, 0.14], [0.08, 0.4], [0.14, 0.5], [0.08, 0.6], [0.09, 0.9], [0.2, 0.98], [0, 0.98]], 8), plain('#5a3820')));
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.45), darkWood);
    top.rotation.x = -0.5;
    lect.add(at3(top, 0, 1.02, 0));
    for (const sx of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.36), plain('#f2e6c8', { emissive: '#ffd890', emissiveIntensity: 0.4 }));
      page.rotation.set(-0.5, 0, sx * 0.12);
      lect.add(at3(page, sx * 0.13, 1.07, 0.02));
    }
    put(lect, -4.4, 0, -2.4, 0.5);
    const bookLight = new THREE.PointLight('#c8a0ff', 2.5, 2.5, 2);
    bookLight.position.set(-4.4, 1.4, -2.2);
    H.add(bookLight);
    // ── tappeto rosso con bordo d'oro davanti alle statue ──
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 5.2), plain('#6a1424'));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.055, 2.4);
    rug.receiveShadow = true;
    H.add(rug);
    for (const sx of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 5.2), plain('#c9a227', { emissive: '#3a2a08' }));
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(sx * 0.9, 0.058, 2.4);
      H.add(edge);
    }
    // ── cerchio di rune sotto le statue: gira piano e respira ──
    const runeTex = (() => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const g = cv.getContext('2d')!;
      g.translate(128, 128);
      g.strokeStyle = '#9fd8ff';
      g.lineWidth = 3;
      for (const r of [118, 100, 60]) {
        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = '#9fd8ff';
      g.font = 'bold 18px serif';
      g.textAlign = 'center';
      const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
      for (let i = 0; i < 24; i++) {
        g.save();
        g.rotate((i / 24) * Math.PI * 2);
        g.fillText(glyphs[i], 0, -104);
        g.restore();
      }
      // stella a sei punte nel mezzo
      g.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2;
        const b = a + Math.PI / 6;
        if (i === 0) g.moveTo(Math.sin(a) * 96, -Math.cos(a) * 96);
        else g.lineTo(Math.sin(a) * 96, -Math.cos(a) * 96);
        g.lineTo(Math.sin(b) * 62, -Math.cos(b) * 62);
      }
      g.stroke();
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const runes = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 48),
      new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    runes.rotation.x = -Math.PI / 2;
    runes.position.set(0, 0.06, 0.15);
    H.add(runes);
    this.hubRunes.push(runes);
    // ── lanterne appese alle catene ──
    for (const [x, z] of [[-2.4, -3.6], [2.6, -3.8]] as const) {
      const lan = new THREE.Group();
      lan.add(at3(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 6), iron), 0, 0.2, 0));
      lan.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 6), new THREE.MeshBasicMaterial({ color: '#ffcf7a', toneMapped: false })), 0, 0, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        lan.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.32, 0.025), iron), Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14));
      }
      lan.position.set(x, z === -3.6 ? 5.0 : 4.75, z);
      H.add(lan);
      const l = new THREE.PointLight('#ffb35a', 3, 4, 2);
      l.position.copy(lan.position);
      H.add(l);
      this.hubFires.push(l);
    }
    // ── muschio e calcinacci lungo il muro ──
    for (let i = 0; i < 16; i++) {
      const a = -1.3 + (i / 15) * 2.6;
      const r = 6.4 + (i % 3) * 0.2;
      const rock = new THREE.Mesh(masso(i, 0.16 + (i % 4) * 0.06, 0.11 + (i % 3) * 0.04, 0.14 + (i % 4) * 0.05, 12), plain('#5a5470'));
      rock.position.set(Math.sin(a) * r, 0.06, -Math.cos(a) * r + 1.2);
      rock.rotation.y = i * 2;
      H.add(rock);
      if (i % 2 === 0) {
        const moss = new THREE.Mesh(new THREE.CircleGeometry(0.22 + (i % 3) * 0.1, 7), plain('#2a4a2a'));
        moss.rotation.x = -Math.PI / 2;
        moss.position.set(Math.sin(a + 0.08) * (r - 0.3), 0.054, -Math.cos(a + 0.08) * (r - 0.3) + 1.2);
        H.add(moss);
      }
    }
  }

  /** candela con cera, stoppino e una fiammella che tremola */
  private candle(h: number) {
    const g = new THREE.Group();
    g.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 6), new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.7, flatShading: true })), 0, h / 2, 0));
    g.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 6), new THREE.MeshStandardMaterial({ color: '#d8ccb0', flatShading: true })), 0, 0.015, 0));
    const f = this.flame('#ffb347');
    f.scale.setScalar(0.4);
    f.position.y = h + 0.06;
    g.add(f);
    this.torches.push({ x: 0, z: 0, flame: f, phase: Math.random() * 10, s: 0.4 });
    return g;
  }

  // ───────────────────────── partita ─────────────────────────

  private clearGame() {
    for (const v of this.units.values()) {
      this.disposeRig(v.rig);
      this.dropExtras(v);
    }
    this.units.clear();
    this.svuotaScorta();
    for (const o of this.projs.values()) disposeTree(o);
    this.projs.clear();
    for (const o of this.zones.values()) disposeTree(o);
    this.zones.clear();
    for (const o of this.picks.values()) disposeTree(o);
    this.picks.clear();
    for (const p of this.props.values()) disposeTree(p.root);
    this.props.clear();
    for (const d of this.dying) this.disposeRig(d.rig);
    this.barruFx.clear();
    this.auraFx.clear();
    this.barche?.clear();
    this.carView.clear();
    this.cavalli.clear();
    for (const p of this.poofs) this.disposeRig(p.rig);
    this.poofs = [];
    this.dying = [];
    for (const b of this.bolts) disposeTree(b.line);
    this.bolts = [];
    for (const c of this.circles) disposeTree(c.mesh);
    this.circles = [];
    for (const c of this.columns) disposeTree(c.mesh);
    this.columns = [];
    this.coda = [];
    this.particles = [];
    this.skillFx.clear();
    this.pixfx.pulisci();
    this.abilita.pulisci();
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    for (const gv of this.guards.values()) gv.g.removeFromParent();
    this.guards.clear();
    this.torches = [];
    for (const tl of this.torchSlots) (tl.tr = null), (tl.fade = 0);
    this.heroRing.visible = this.heroArrow.visible = false;
    this.barre.nascondi();
    this.guardaSquadra = 0;
  }

  private dropExtras(v: UnitView) {
    // tolti dalla scena E liberati: prima restavano in memoria (barre, stelline, bolle…)
    for (const o of [v.stars, v.aura?.root, v.chargeMark]) if (o) disposeTree(o);
    v.aura = undefined;
    if (v.ribbon) {
      v.ribbon.mesh.removeFromParent();
      v.ribbon.mesh.geometry.dispose();
      (v.ribbon.mesh.material as THREE.Material).dispose();
      v.ribbon = undefined;
    }
  }

  private scorta = new Map<string, Rig[]>();
  private scorte = 0;
  /** gli eroi della squadra, già costruiti per il cambio */
  private riserva = new Riserva((r) => this.buttaRig(r));
  private guardaSquadra = 0;
  /** chi aspetta in squadra si costruisce appena si entra in scena, non quando lo si chiama a metà della lotta */
  private preparaSquadra(w: World) {
    if (this.guardaSquadra-- > 0) return;
    for (const [i, s] of w.team.entries()) if (i !== w.active && this.riserva.prepara(chiaveEroe(s), () => modelloEroe(s))) return;
    this.guardaSquadra = 60;
  }
  /** Il mostro esce dallo schermo: il suo modello si tiene per il prossimo dello stesso tipo (rifarlo costa). */
  private riponi(v: UnitView, u: Unit) {
    const puro = u.team === 'mostri' && u.kind !== 'compagno' && !u.boss && !u.elite && v.tint === '' && v.born > 0.5;
    if (!puro || this.scorte >= MAX_SCORTA) return this.disposeRig(v.rig);
    v.rig.root.removeFromParent();
    const l = this.scorta.get(u.defId);
    if (l) l.push(v.rig);
    else this.scorta.set(u.defId, [v.rig]);
    this.scorte++;
  }

  private svuotaScorta() {
    for (const l of this.scorta.values()) for (const r of l) this.disposeRig(r);
    this.scorta.clear();
    this.scorte = 0;
  }

  private disposeRig(rig: Rig) {
    // ogni modello ha geometrie e materiali suoi: vanno liberati, altrimenti ogni mostro
    // ucciso (o uscito dallo schermo) lasciava qualche geometria in memoria per sempre
    if (this.riserva.riponi(rig)) return;
    this.buttaRig(rig);
  }

  private buttaRig(rig: Rig) {
    liberaOssa(rig.root);
    disposeTree(rig.root);
  }

  setDungeon(d: DungeonData) {
    this.sky.group.visible = false;
    this.mode = 'gioco';
    this.clearGame();
    this.clearWorld();
    this.hub.clear();
    this.hubRigs = [];
    this.clearHubLabels();
    this.level.clear();
    const th = d.theme;
    this.scene.background = new THREE.Color(th.fog);
    this.scene.fog = new THREE.Fog(th.fog, 12, 30);
    this.hemi.intensity = 1.15;
    this.sun.intensity = 1.5;
    this.hemi.color.set('#9fb4ff');
    this.sun.color.set('#ffe7c2');
    this.heroLight.color.set(th.light);
    this.heroLight.intensity = 16;
    this.heroLight.distance = 10;

    this.buildLevel(d, this.level);

    this.camTarget.set(d.start.x + 0.5, 0, d.start.y + 0.5);
  }

  /** Pavimento, muri, colonne, torce e scale di un piano (dentro `parent`). */
  private buildLevel(d: DungeonData, parent: THREE.Object3D) {
    const th = d.theme;
    let pillars = 0;
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (tileAt(d, x, y) === PILLAR) pillars++;
    const pillarMesh = new THREE.InstancedMesh(colonnaUV(), new THREE.MeshStandardMaterial({ map: pixelTextures().pillar, color: texColor(th.wallTop), roughness: 0.9, flatShading: true }), Math.max(1, pillars));
    pillarMesh.receiveShadow = true; // l'ombra ai piedi è dipinta sul pavimento
    let seed = d.floor * 977;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let pi = 0;
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1, 1, 1);
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        if (tileAt(d, x, y) !== PILLAR) continue;
        this.dummy.position.set(x + 0.5, 0.95, y + 0.5);
        this.dummy.updateMatrix();
        pillarMesh.setMatrixAt(pi++, this.dummy.matrix);
      }
    parent.add(...muraCripta(d, th));
    if (pillars) parent.add(pillarMesh);

    // Detriti, ossa e funghi qua e là
    const debris = new THREE.InstancedMesh(proietta(masso(3, 0.13, 0.09, 0.11, 11)), new THREE.MeshStandardMaterial({ color: th.wallTop, flatShading: true }), 300);
    let di = 0;
    for (let y = 0; y < d.h && di < 300; y++)
      for (let x = 0; x < d.w && di < 300; x++) {
        if (tileAt(d, x, y) !== FLOOR || rnd() > 0.07) continue;
        this.dummy.position.set(x + 0.2 + rnd() * 0.6, 0.02, y + 0.2 + rnd() * 0.6);
        this.dummy.rotation.set(rnd() * 3, rnd() * 3, 0);
        const s = 0.6 + rnd() * 1.2;
        this.dummy.scale.set(s, s * 0.6, s);
        this.dummy.updateMatrix();
        debris.setMatrixAt(di++, this.dummy.matrix);
      }
    debris.count = di;
    debris.receiveShadow = true;
    parent.add(debris);

    // Torce
    for (const t of d.torches) {
      const x = t.x + 0.5 + t.nx * 0.56;
      const z = t.y + 0.5 + t.ny * 0.56;
      // torcia nel suo braccio: piastra al muro, anello di ferro, manico fasciato e coppa
      const stick = new THREE.Group();
      const legno = new THREE.MeshStandardMaterial({ color: '#6a4630', flatShading: true }), ferro = new THREE.MeshStandardMaterial({ color: '#4a4650', flatShading: true });
      const pz = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, zz = 0) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(0, y, zz);
        o.castShadow = true;
        stick.add(o);
      };
      pz(tornito([[0, -0.2], [0.028, -0.18], [0.04, 0.1], [0, 0.12]], 6), legno, 0);
      pz(tornito([[0.03, 0.06], [0.05, 0.08], [0.075, 0.17], [0.05, 0.17], [0, 0.12]], 7), ferro, 0);
      pz(tornito([[0.035, -0.02], [0.055, 0], [0.035, 0.02]], 7), ferro, -0.04);
      pz(blocco(0.12, 0.26, 0.04, 0.015), ferro, -0.04, -0.13);
      pz(blocco(0.04, 0.04, 0.12, 0), ferro, -0.04, -0.07);
      stick.position.set(x, 0.78, z);
      stick.rotation.set(0.35, Math.atan2(t.nx, t.ny), 0, 'YXZ');
      rifinisci(stick, new Set());
      const flame = this.flame(th.light);
      flame.position.set(x + t.nx * 0.07, 1.03, z + t.ny * 0.07);
      parent.add(stick, flame);
      this.torches.push({ x, z, flame, phase: rnd() * 10 });
    }

    // Scale
    this.stairs = new THREE.Group();
    const sx = d.stairs.x + 0.5;
    const sz = d.stairs.y + 0.5;
    // pozzo rotondo con una scala a chiocciola che scende nel buio
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), new THREE.MeshBasicMaterial({ color: '#020203' }));
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 0.012;
    this.stairs.add(hole);
    // vera di conci attorno al pozzo
    const conci = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const c = new THREE.Mesh(blocco(0.38, 0.1 + (i % 3) * 0.02, 0.24, 0.025), new THREE.MeshStandardMaterial({ color: new THREE.Color(th.wallTop).multiplyScalar(0.85 + (i % 2) * 0.3) }));
      c.position.set(Math.cos(a) * 0.9, 0.04, Math.sin(a) * 0.9);
      c.rotation.y = Math.PI / 2 - a;
      conci.add(c);
    }
    rifinisci(conci, new Set());
    this.stairs.add(conci);
    const stepMat = new THREE.MeshStandardMaterial({ color: th.wallTop, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.2), stepMat);
      const a = i * 0.75;
      st.position.set(Math.cos(a) * 0.5, -0.02 - i * 0.07, Math.sin(a) * 0.5);
      st.rotation.y = -a;
      st.material = stepMat.clone();
      (st.material as THREE.MeshStandardMaterial).color.multiplyScalar(1 - i * 0.14);
      this.stairs.add(st);
    }
    this.portal = new StairsPortal(th.wallTop, d.boss);
    this.stairs.add(this.portal.root);
    this.stairs.position.set(sx, 0, sz);
    parent.add(this.stairs);
  }

  /** Torre dell'Infinito: il mondo aperto resta da parte, come entrando in un edificio. */
  enterTower(d: DungeonData) {
    this.sky.group.visible = false;
    if (this.tower) {
      // piano nuovo: via quello vecchio
      this.clearGame();
      this.disposeGroup(this.tower);
      this.tower = null;
    } else {
      if (!this.ow || !this.owData || this.house) return;
      this.clearGame();
      this.questMark?.dispose();
      this.questMark = null;
      this.outside = { ow: this.ow, owData: this.owData, bg: this.scene.background, fog: this.scene.fog, far: this.camera.far };
      this.ow.group.visible = false;
      for (const n of this.npcs) {
        n.rig.root.visible = false;
        n.blob.visible = false;
        n.label.hidden = true;
      }
      for (const sl of this.shopLabels) sl.el.hidden = true;
      this.ow = null;
      this.owData = null;
      this.stowLayers();
    }
    this.tower = new THREE.Group();
    this.buildLevel(d, this.tower);
    this.tower.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.userData.steady = true;
    });
    this.level.add(this.tower);
    this.shadowDirty = true;
    const th = d.theme;
    this.scene.background = new THREE.Color(th.fog);
    this.scene.fog = new THREE.Fog(th.fog, 14, 34);
    this.hemi.color.set('#d8d0ff');
    this.hemi.groundColor.set('#2a2018');
    this.hemi.intensity = 1.1;
    this.sun.color.set('#ffe7c2');
    this.sun.intensity = 1.2;
    this.heroLight.color.set(th.light);
    this.heroLight.intensity = 9;
    this.heroLight.distance = 11;
    this.camTarget.set(d.start.x + 0.5, 0, d.start.y + 0.5);
  }

  private disposeGroup(g: THREE.Object3D) {
    g.removeFromParent();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mm of Array.isArray(m.material) ? m.material : [m.material]) mm.dispose();
    });
  }

  /** Esce dalla torre: torna il mondo aperto. */
  leaveTower() {
    if (!this.tower || !this.outside) return;
    this.clearGame();
    this.disposeGroup(this.tower);
    this.tower = null;
    this.restoreOutside();
  }

  private clearWorld() {
    this.questMark?.dispose();
    this.questMark = null;
    for (const n of this.npcs) {
      n.rig.root.removeFromParent();
      n.blob.removeFromParent();
      n.label.remove();
    }
    for (const sl of this.shopLabels) sl.el.remove();
    this.shopLabels = [];
    this.npcs = [];
    if (this.pippo) {
      this.pippo.bird.root.removeFromParent();
      this.pippo.stand.removeFromParent();
      this.pippo.label.remove();
      for (const n of this.pippo.notes) n.s.removeFromParent();
      this.pippo = null;
    }
    this.ow = null;
    this.owData = null;
    this.stowLayers();
    this.stowed = null;
    this.hemi.color.set('#9fb4ff');
    this.hemi.groundColor.set('#2a2018');
    this.sun.color.set('#ffe7c2');
    this.heroLight.distance = 10;
    this.camera.far = 80;
    this.camera.updateProjectionMatrix();
  }

  /** Mondo aperto: terreno, vegetazione, villaggio e NPC, con la luce del giorno. */
  setOverworld(d: OverworldData) {
    this.finisciPreparazione(d);
    this.mode = 'gioco';
    this.clearGame();
    this.clearWorld();
    this.hub.clear();
    this.hubRigs = [];
    this.clearHubLabels();
    this.level.clear();
    this.portal = null;
    this.stairs = new THREE.Group();
    this.owData = d;
    this.ow = buildOverworld(d, (c) => this.flame(c));
    this.level.add(this.ow.group);
    // mare: ciò che si muove sta fuori dal gruppo fermo
    if (this.ow.mare) {
      this.level.add(this.ow.mare.vivo);
    }
    // vene di minerale e cristallo (la forgia le svuota e le riempie: vedi src/forgia.ts)
    this.veins = new VeinLayer(veinSpots(d));
    this.level.add(this.veins.group);
    // l'orto condiviso del villaggio (lo aggiorna src/paese.ts)
    this.orto = new OrtoLayer(d.orto);
    this.level.add(this.orto.group);
    for (const l of this.ow.lamps) this.torches.push({ x: l.x, z: l.z, flame: l.flame, phase: Math.random() * 10 });
    const r = REGIONS[regionOf(d, d.start.x, d.start.y)];
    this.fogColor.set(r.fog).lerp(new THREE.Color('#a8b8c8'), 0.55);
    this.scene.background = this.fogColor.clone();
    this.scene.fog = new THREE.Fog(this.fogColor.clone(), 20, 44);
    this.camera.far = 60;
    this.camera.updateProjectionMatrix();
    this.hemi.color.set('#cfe0ff');
    this.hemi.groundColor.set('#4a4030');
    this.hemi.intensity = 0.95;
    this.sun.color.set('#fff0d0');
    this.sun.intensity = 1.25;
    this.heroLight.color.set('#ffd9a0');
    this.heroLight.intensity = 3;
    // il primo fotogramma prende subito luce e nebbia dell'ora giusta (di notte niente schermo chiaro che poi scurisce)
    this.skySnap = true;
    for (const n of d.npcs) {
      const def = NPCS[n.id];
      if (!def) continue;
      const rig = this.corpoNpc(n.id);
      rig.root.visible = true;
      const x = n.x + 0.5;
      const z = n.y + 0.5;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = n.face;
      this.scene.add(rig.root);
      const blob = new THREE.Mesh(this.blobGeo, this.blobMat);
      blob.rotation.x = -Math.PI / 2;
      blob.position.set(x, 0.02, z);
      blob.renderOrder = 1;
      this.scene.add(blob);
      const markEl = document.createElement('span');
      markEl.className = 'npc-mark';
      const label = document.createElement('div');
      label.className = def.shop ? 'npc-label shop' : 'npc-label';
      label.append(markEl, document.createTextNode(def.name));
      this.overlay.append(label);
      this.npcs.push({ id: n.id, rig, x, z, face: n.face, label, markEl, mark: '', blob });
    }
    // Pippo, la calopsite della locanda: i suoi posti preferiti sui mobili, lontani dal muro
    // di fondo (lì la parete lo nasconderebbe alla telecamera dall'alto)
    const inn = d.houses.find((hs) => hs.shop === 'taverna' && hs.open);
    if (inn) {
      const P = (x: number, y: number, z: number) => ({ x: inn.x + x, y, z: inn.y + z });
      const stand = Pippo.buildStand(inn.x + 2.5, 0.92, inn.y + 3.5);
      const bird = new Pippo([P(2.5, 1.47, 3.5), P(5, 0.76, 6.5), P(14, 0.76, 8.5), P(13.5, 1.72, 2.5), P(4.5, 0.76, 8.5), P(14, 0.76, 6.5), P(6.5, 0.94, 3.5)]);
      this.scene.add(stand, bird.root);
      const label = document.createElement('div');
      label.className = 'npc-label';
      label.textContent = 'Pippo';
      this.overlay.append(label);
      this.pippo = { bird, stand, label, notes: [], x: inn.x + inn.w / 2, z: inn.y + inn.h / 2 };
    }
    // nomi delle botteghe sopra le insegne
    for (const hs of d.houses) {
      if (!hs.shop) continue;
      const el = document.createElement('div');
      el.className = 'shop-label';
      el.textContent = houseShopInfo(hs.shop).name;
      el.style.color = houseShopInfo(hs.shop).color;
      el.hidden = true;
      this.overlay.append(el);
      this.shopLabels.push({ el, x: hs.x + hs.w / 2, z: hs.door === 2 ? hs.y : hs.y + hs.h, shop: hs.shop });
    }
    this.camTarget.set(d.start.x + 0.5, 0, d.start.y + 0.5);
  }

  /** Entra in casa: il mondo aperto si nasconde (resta pronto per l'uscita) e si accende l'interno. */
  enterHouse(d: HouseData) {
    this.sky.group.visible = false;
    if (!this.ow || !this.owData || this.house) return;
    this.clearGame();
    this.questMark?.dispose();
    this.questMark = null;
    this.outside = { ow: this.ow, owData: this.owData, bg: this.scene.background, fog: this.scene.fog, far: this.camera.far };
    this.ow.group.visible = false;
    for (const n of this.npcs) {
      n.rig.root.visible = false;
      n.blob.visible = false;
      n.label.hidden = true;
    }
    for (const sl of this.shopLabels) sl.el.hidden = true;
    this.ow = null;
    this.owData = null;
    this.stowLayers();
    this.sottoQui = d.sotto ? d : null;
    this.house = buildHouseView(d, (c) => this.flame(c));
    // l'interno è fermo come il mondo fuori: niente vertici agganciati né texture affini,
    // che facevano "scivolare" il pavimento a ogni passo
    this.house.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.userData.steady = true;
    });
    this.level.add(this.house.group);
    // la luce del camino prende il posto dell'ultima torcia: col numero di luci sempre uguale
    // i programmi già pronti restano validi (prima si ricompilavano tutti a ogni ingresso)
    if (this.house.fire.parent) this.torchLights[TORCH_LIGHTS - 1].visible = false;
    for (const f of this.house.flames) this.torches.push({ x: f.x, z: f.z, flame: f.flame, phase: Math.random() * 10, s: f.s });
    // luce calda e bassa: il fuoco, le lanterne e la luce delle finestre fanno il resto.
    // Le chiese sono fredde e azzurrine, le torri e le case abbandonate più buie.
    const st = d.style ?? 'casa';
    const L = {
      casa: { bg: '#0a0705', hemi: '#ffd8b0', ground: '#3a2414', hi: 0.7, sun: '#ffe2b8', si: 0.45, hero: '#ffc890', he: 2.2 },
      rovina: { bg: '#070504', hemi: '#c8b090', ground: '#2a1c10', hi: 0.8, sun: '#d8c8b0', si: 0.45, hero: '#ffc890', he: 3.8 },
      chiesa: { bg: '#05060a', hemi: '#a8b8e8', ground: '#1c1a2a', hi: 0.5, sun: '#c8d8ff', si: 0.35, hero: '#e0e8ff', he: 3 },
      torre: { bg: '#060504', hemi: '#d8c0a0', ground: '#241a12', hi: 0.52, sun: '#e8d0b0', si: 0.3, hero: '#ffc080', he: 3.4 },
      // grotta: buio blu-verde, i cristalli e le torce fanno la luce; la lanterna dell'eroe conta
      grotta: { bg: '#040405', hemi: '#a8c4dc', ground: '#2a2218', hi: 1.7, sun: '#c0d4ee', si: 1.05, hero: '#ffc890', he: 6.5 },
      // sotterranei: la città sepolta è murata e calda di torce, più scura negli angoli
      sotterraneo: { bg: '#050506', hemi: '#c8c4c0', ground: '#2a221c', hi: 1.45, sun: '#d8d4d0', si: 0.95, hero: '#ffc890', he: 5.5 },
    }[st];
    this.scene.background = new THREE.Color(L.bg);
    this.scene.fog = new THREE.Fog(L.bg, 22, 44);
    this.hemi.color.set(L.hemi);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hi;
    this.sun.color.set(L.sun);
    this.sun.intensity = L.si;
    this.heroLight.color.set(L.hero);
    this.heroLight.intensity = L.he;
    this.heroLight.distance = 10;
    this.camTarget.set(d.start.x + 0.5, 0, d.start.y + 0.5);
    this.shadowDirty = true;
  }

  private vicina: { d: HouseData; fatta: boolean } | null = null;
  private vicinaT = 0;
  /** A pochi passi da una grotta la si costruisce, due millisecondi per fotogramma: entrando è già lì. */
  private preparaVicina(x: number, z: number, dt: number) {
    if (!this.owData) return this.preparaSotto(x, z, dt);
    if (this.time >= this.vicinaT || this.time < this.vicinaT - 1) {
      this.vicinaT = this.time + 0.4;
      let best: OverworldData['buildings'][number] | null = null, bd = 26;
      for (const b of this.owData.buildings) {
        if (b.kind !== 'grotta') continue;
        const q = Math.hypot(b.door.x - x, b.door.y - z);
        if (q < bd) (bd = q), (best = b);
      }
      // il pozzo dei Fondatori: il piano dove è più probabile che si scenda
      const w = this.owData.pozzo;
      if (w && Math.hypot(w.x - x, w.y - z) < Math.min(bd, 16)) best = this.sottoAtteso(null, this.owData) ?? best;
      if (!best) this.vicina = null;
      else if (this.vicina?.d.bld !== best.id) this.vicina = { d: generateInterior(best, false, true), fatta: false };
    }
    if (this.vicina && !this.vicina.fatta) this.vicina.fatta = preparaGrotta(this.vicina.d, (c) => this.flame(c), Math.max(2, Math.min(12, dt * 120)));
  }

  /** sotterranei: numero del piano dove si scenderà da qui (null: dal pozzo), o null se è chiuso. Lo decide main.ts. */
  prossimoSotto: (da: number | null) => number | null = () => null;
  private sottoAtteso(da: number | null, d: OverworldData) {
    const id = this.prossimoSotto(da);
    return id === null ? null : (storyBuilding(d, id) ?? null);
  }
  /** Giù nei sotterranei, vicino alla scala si costruisce già il piano sotto. */
  private preparaSotto(x: number, z: number, dt: number) {
    const d = this.house && this.outside ? this.sottoQui : null;
    if (!d || !this.outside) return;
    if (this.time >= this.vicinaT || this.time < this.vicinaT - 1) {
      this.vicinaT = this.time + 0.4;
      const g = d.props.find((p) => p.kind === 'discesa');
      if (!g || Math.hypot(g.x - x, g.y - z) > 15) return;
      const b = this.sottoAtteso(d.bld ?? null, this.outside.owData);
      if (b && this.vicina?.d.bld !== b.id) this.vicina = { d: generateInterior(b, false, true), fatta: false };
    }
    if (this.vicina?.d.sotto && this.vicina.d.bld !== d.bld && !this.vicina.fatta) this.vicina.fatta = preparaGrotta(this.vicina.d, (c) => this.flame(c), Math.max(2, Math.min(8, dt * 90)));
  }
  private sottoQui: HouseData | null = null;

  /** Esce di casa: via l'interno, torna il mondo aperto così com'era. */
  leaveHouse() {
    if (!this.house || !this.outside) return;
    this.clearGame();
    this.house.group.removeFromParent();
    // la grotta appena lasciata si stacca e resta pronta per il rientro
    for (const g of this.house.group.children.filter((o) => o.userData.grotta)) g.removeFromParent();
    this.house.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh && !(o as THREE.Points).isPoints) return;
      m.geometry.dispose();
      for (const mm of Array.isArray(m.material) ? m.material : [m.material]) {
        // quelli condivisi col mondo restano: buttarli farebbe ricompilare i loro programmi al rientro
        if (mm.userData.shared) continue;
        (mm as THREE.MeshStandardMaterial).map?.dispose();
        (mm as THREE.MeshStandardMaterial).lightMap?.dispose();
        mm.dispose();
      }
    });
    this.house = null;
    this.torchLights[TORCH_LIGHTS - 1].visible = true;
    this.restoreOutside();
  }

  /** Rimette il mondo aperto com'era prima di entrare (casa, edificio o torre). */
  private restoreOutside() {
    if (!this.outside) return;
    const o = this.outside;
    this.outside = null;
    this.shadowDirty = true;
    this.ow = o.ow;
    this.owData = o.owData;
    this.ow.group.visible = true;
    // tornano anche le vene (prima sparivano dopo la prima visita in casa) e l'orto
    this.veins = this.stowed?.veins ?? null;
    this.orto = this.stowed?.orto ?? null;
    this.stowed = null;
    for (const l of [this.veins, this.orto]) if (l) this.level.add(l.group);
    for (const n of this.npcs) {
      n.rig.root.visible = true;
      n.blob.visible = true;
    }
    for (const l of this.ow.lamps) this.torches.push({ x: l.x, z: l.z, flame: l.flame, phase: Math.random() * 10 });
    this.scene.background = o.bg;
    this.scene.fog = o.fog;
    this.camera.far = o.far;
    this.camera.updateProjectionMatrix();
    this.hemi.color.set('#cfe0ff');
    this.hemi.groundColor.set('#4a4030');
    this.hemi.intensity = 0.95;
    this.sun.color.set('#fff0d0');
    this.sun.intensity = 1.25;
    this.heroLight.color.set('#ffd9a0');
    this.heroLight.intensity = 3;
    this.skySnap = true;
  }

  get indoors() {
    return !!this.house || !!this.tower;
  }

  /** Vita della casa: il fuoco che tremola, braci e vapore che salgono, pulviscolo nella luce. */
  private frameHouse(dt: number) {
    const hv = this.house;
    if (!hv) return;
    const t = this.time;
    const flick = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 6.3) * 0.1 + Math.sin(t * 23) * 0.05;
    hv.fire.intensity = (hv.style === 'chiesa' ? 9 : hv.style === 'casa' ? 22 : 14) * flick;
    hv.coals.color.setRGB(1, 0.3 + Math.sin(t * 3) * 0.08 + Math.sin(t * 7.1) * 0.05, 0.08);
    if (hv.style !== 'chiesa' && Math.random() < dt * 9) {
      const e = hv.embers;
      this.particles.push({ x: e.x + (Math.random() - 0.5) * 1.0, y: e.y, z: e.z, vx: (Math.random() - 0.5) * 0.3, vy: 0.9 + Math.random() * 0.8, vz: 0.1 + Math.random() * 0.25, life: 0, max: 0.9 + Math.random() * 0.7, size: 0.035 + Math.random() * 0.03, color: new THREE.Color(Math.random() < 0.6 ? '#ffb03a' : '#ff5a1a'), g: -0.3 });
    }
    if (hv.hasSteam && Math.random() < dt * 6) {
      const s = hv.steam;
      this.particles.push({ x: s.x + (Math.random() - 0.5) * 0.3, y: s.y, z: s.z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 0.15, vy: 0.5 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.15, life: 0, max: 1.4 + Math.random() * 0.6, size: 0.09 + Math.random() * 0.07, color: new THREE.Color('#f4f0ea'), g: -0.1 });
    }
    const p = hv.motes.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) {
      let y = p.getY(j) + dt * (0.04 + (j % 5) * 0.015);
      if (y > 2.8) y = 0.1;
      p.setY(j, y);
      p.setX(j, p.getX(j) + Math.sin(t * 0.6 + j) * dt * 0.06);
    }
    p.needsUpdate = true;
    hv.shafts.forEach((m, i) => ((m.material as THREE.MeshBasicMaterial).opacity = 0.11 + Math.sin(t * 0.7 + i) * 0.03));
    // i pesci dell'acquario nuotano avanti e indietro, girandosi alle pareti del vetro
    for (const f of hv.fishes) {
      const ph = (f.userData.phase as number) + t * 0.5;
      const L = 0.32;
      f.position.x = (f.userData.x0 ??= f.position.x) * 0 + Math.sin(ph) * L;
      f.position.y = (f.userData.y0 ??= f.position.y) + Math.sin(ph * 2.3) * 0.05;
      f.rotation.y = Math.cos(ph) > 0 ? 0 : Math.PI;
    }
  }

  /** Segni sopra gli NPC: "!" missione nuova, "?" da consegnare. */
  setNpcMarks(marks: Record<string, string>) {
    for (const n of this.npcs) {
      const m = marks[n.id] ?? '';
      if (m === n.mark) continue;
      n.mark = m;
      n.markEl.textContent = m;
      n.markEl.className = `npc-mark${m === '?' ? ' ready' : m ? ' new' : ''}`;
    }
  }

  /** Orari del villaggio: un abitante va (camminando) in un posto, dorme in casa o si siede. */
  placeNpc(id: string, x: number, z: number, face: number, moving: boolean, asleep: boolean, sit: boolean) {
    const n = this.npcs.find((v) => v.id === id);
    if (!n) return;
    // salto lungo (si sveglia in casa, arriva la festaiola): niente scivolata attraverso il villaggio
    if (n.tx === undefined || Math.hypot(x - n.x, z - n.z) > 3) {
      n.x = x;
      n.z = z;
    }
    n.tx = x;
    n.tz = z;
    n.face = face;
    n.moving = moving;
    n.asleep = asleep;
    n.sit = sit;
  }

  /** Botteghe chiuse per la notte: l'insegna lo dice. */
  setClosedShops(closed: Set<string>) {
    for (const sl of this.shopLabels) {
      const c = !!sl.shop && closed.has(sl.shop);
      if (c === !!sl.closed) continue;
      sl.closed = c;
      sl.el.classList.toggle('closed', c);
      sl.el.dataset.closed = c ? 'Chiuso, torna domattina' : '';
    }
  }

  // --- storia: scene dei boss e visioni ---
  /** camera da cinema: guarda qui invece che l'eroe, più o meno vicina (null = segue l'eroe) */
  cine: { x: number; z: number; zoom: number; svelta?: number } | null = null;
  /** seppia delle visioni (0-1) */
  setSepia(k: number) {
    this.pixel.setSepia(k);
  }

  /** La camera salta subito sull'eroe (dopo un respawn lontano). */
  snapCamera(x: number, z: number) {
    this.camTarget.set(x, 0, z);
  }

  private camminano: Passo[] = [];
  /** chi lascia orme nella neve: eroi, mostri a terra e abitanti (lista riusata) */
  private chiCammina(w: World): readonly Passo[] {
    const l = this.camminano;
    let n = 0;
    const metti = (id: number | string, x: number, z: number, s: number) => {
      const p = (l[n] ??= { id, x, z, s });
      p.id = id;
      p.x = x;
      p.z = z;
      p.s = s;
      n++;
    };
    if (this.seasonFx.neve > 0.3) {
      for (const u of w.units) if (!u.dead && !u.nave) metti(u.id, u.x, u.z, Math.min(2.4, u.scale || 1));
      for (const q of this.npcs) if (!q.asleep) metti(q.id, q.x, q.z, 1);
    }
    l.length = n;
    return l;
  }

  private skySnap = false;
  private torchWarm = new THREE.Color('#ff8a38');

  private frameWorld(dt: number, w: World) {
    const d = this.owData;
    if (!d || !this.ow) return;
    const hx = w.hero.x;
    const hz = w.hero.z;
    // la nebbia prende il colore della regione in cui sei, poi l'ora del giorno e il meteo la cambiano
    const r = REGIONS[regionOf(d, hx, hz)];
    const day = daylight(this.dayPhase);
    if (this.skySnap) this.night = 1 - day;
    else this.night += ((1 - day) - this.night) * Math.min(1, dt * 2);
    const n = this.night;
    this.sky.update(dt, this.camTarget.x, this.camTarget.z, this.time, false);
    this.ow.mondo.animate(this.time, dt, this.camTarget.x, this.camTarget.z);
    this.preparaVicina(this.camTarget.x, this.camTarget.z, dt);
    const L = this.sky.look();
    // colori riusati: nessun oggetto nuovo a ogni fotogramma
    const C = (this.skyCols ??= { t: new THREE.Color(), a: new THREE.Color(), haze: new THREE.Color('#a8b8c8'), dusk: new THREE.Color('#d8865a'), night: new THREE.Color('#0a0f1e'), flash: new THREE.Color('#e8f0ff'), hemiN: new THREE.Color('#5a6ab0'), sunD: new THREE.Color('#ff9a5a') });
    const target = C.t.set(r.fog).lerp(C.haze, r.tier >= 6 ? 0.25 : 0.55);
    if (L.fogTint) target.lerp(C.a.set(L.fogTint), L.fogMix);
    // luce dell'ora: arco del sole (oro all'alba e al tramonto, bianco a mezzogiorno), poi la luna
    const R = lightAt(this.dayPhase, this.rig);
    this.seasonFx.luce(R, target);
    target.lerp(C.dusk, R.golden * 0.4);
    target.lerp(C.night, n * 0.38);
    if (this.sky.flash > 0) target.lerp(C.flash, this.sky.flash * 0.8);
    this.fogColor.lerp(target, this.skySnap ? 1 : Math.min(1, dt * (this.sky.flash > 0 ? 12 : 1.5)));
    (this.scene.background as THREE.Color).copy(this.fogColor);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(this.fogColor);
    if (this.skySnap) {
      fog.near = L.fogNear * (1 - n * 0.1);
      fog.far = L.fogFar * (1 - n * 0.05);
      this.skySnap = false;
    }
    fog.near += (L.fogNear * (1 - n * 0.1) + this.panoK * 10 - fog.near) * Math.min(1, dt);
    fog.far += (L.fogFar * (1 - n * 0.05) + this.panoK * 30 - fog.far) * Math.min(1, dt);
    this.camera.far = 60 + this.panoK * 40;
    // il cielo (luce ambiente) è sempre un po' blu: le ombre del sole caldo si leggono bluastre
    // il brutto tempo toglie soprattutto il sole: il cielo resta, così l'ombra non diventa nera
    this.hemi.intensity = R.hemiI * (1 - L.dim * 0.5) + this.sky.flash * 1.6;
    this.hemi.color.copy(R.sky);
    this.hemi.groundColor.copy(R.ground);
    // con le nuvole il sole si vede meno: la luce diretta cala più di quella del cielo
    this.sun.intensity = R.keyI * Math.max(0.15, 1 - L.dim * 1.6);
    this.sun.color.copy(R.key);
    // l'ombra cambia direzione a piccoli passi (lightAt è già a gradini)
    if (!this.sunDir.equals(R.dir)) {
      this.sunDir.copy(R.dir);
      this.sunRot.lookAt(this.sunDir, this.projA.set(0, 0, 0), THREE.Object3D.DEFAULT_UP);
      this.sunInv.copy(this.sunRot).transpose();
      this.shadowDirty = true;
    }
    if (this.sun.castShadow !== !this.lowFx) this.shadowDirty = true;
    this.sun.castShadow = !this.lowFx;
    this.heroLight.intensity = 3 + 8 * n;
    this.heroLight.distance = 10 + 4 * n;
    // raggi, bagliore e tonalità per l'ultimo passaggio
    const P = this.post;
    const clouds = Math.max(0, 1 - L.dim * 4);
    P.bloom = R.bloom;
    P.bloomThr = R.bloomThr;
    P.grade.copy(R.grade);
    P.lift.copy(R.lift);
    this.pixel.setLook(P);
    this.lookSet = true;
    // pozzanghere: si riempiono con la pioggia e si asciugano piano
    this.wet = Math.max(0, Math.min(1, this.wet + (L.rain > 0.3 ? dt / 25 : -dt / 120)));
    if (this.ow.waterMat) {
      const u = this.ow.waterMat.uniforms;
      u.time.value = this.time;
      u.lDir.value.copy(R.dir);
      u.lCol.value.copy(R.key).multiplyScalar(Math.max(0.15, 1 - L.dim * 1.6));
      u.glint.value = R.glint * clouds + 0.4;
      u.glintPow.value = R.glintPow;
      u.skyCol.value.copy(R.sky).multiplyScalar(R.hemiI * (1 - L.dim * 0.5));
      u.wet.value = this.wet;
    }
    this.frameMare(dt, w, R, L.dim, L.rain, clouds);
    // fumo dai comignoli e dal cratere
    this.smokeT += dt;
    if (this.smokeT > 0.12) {
      this.smokeT = 0;
      for (const s of this.ow.smoke) {
        if (Math.abs(s.x - hx) > 16 || Math.abs(s.z - hz) > 13) continue;
        this.particles.push({ x: s.x, y: s.y, z: s.z, vx: 0.15 + Math.random() * 0.1, vy: 0.6 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.1, life: 0, max: 1.6, size: 0.1 + Math.random() * 0.08, color: new THREE.Color(s.color), g: -0.15 });
      }
    }
    // NPC: respirano, guardano l'eroe quando è vicino, nome sopra la testa
    const W = this.sizeW;
    const H = this.sizeH;
    this.updatePippo(dt, hx, hz, W, H);
    // segno della missione seguita: fascio, frecce a terra ed etichetta con la distanza
    this.questMark ??= new QuestMarker(this.scene, this.overlay);
    this.questMark.update(this.questGoal, hx, hz, this.camera, this.time, W, H);
    // le case davanti all'eroe (tra lui e la camera) diventano trasparenti: non lo nascondono mai
    // le botteghe aperte, quando ci entri, sbiadiscono tetto e muro davanti: si vede tutto l'interno
    const setFade = (list: THREE.Mesh[], f: number) => {
      for (const m of list) {
        const mat = m.material as THREE.MeshStandardMaterial;
        // il tetto a tegole ha più strati uno sull'altro: da velato pesa meno, così sotto si vede
        const op = f < 1 ? f * ((m.userData.velo as number | undefined) ?? 1) : 1;
        if (mat.opacity === op && mat.transparent === f < 1) continue;
        mat.transparent = f < 1;
        mat.opacity = op;
        mat.depthWrite = f >= 1;
        mat.needsUpdate = true;
      }
    };
    const step = (cur: number, want: number) => {
      if (Math.abs(cur - want) < 0.01) return want;
      const n = cur + (want - cur) * Math.min(1, dt * 8);
      return Math.abs(n - want) < 0.02 ? want : n;
    };
    for (const hs of this.ow.houses) {
      const inShop = hs.open && hx > hs.x0 + 0.5 && hx < hs.x1 - 0.5 && hz > hs.z0 && hz < hs.z1;
      const sc = this.entrate.ora;
      const cover = (!inShop && hx > hs.x0 && hx < hs.x1 && hz < hs.z1 && hz > hs.z0 - 4.5) || (!!sc && sc.x > hs.x0 - 1.5 && sc.x < hs.x1 + 1.5 && sc.z < hs.z1 && sc.z > hs.z0 - 6);
      const wantTop = inShop ? 0.1 : cover ? 0.28 : 1;
      const wantRest = cover ? 0.28 : 1;
      if (hs.fadeTop !== wantTop) setFade(hs.top, (hs.fadeTop = step(hs.fadeTop, wantTop)));
      if (hs.fade !== wantRest) setFade(hs.meshes, (hs.fade = step(hs.fade, wantRest)));
    }
    for (const sl of this.shopLabels) {
      const dd = Math.hypot(sl.x - hx, sl.z - hz);
      if (dd > 11) {
        if (!sl.el.hidden) sl.el.hidden = true;
        continue;
      }
      this.tmp.set(sl.x, 2.75, sl.z).project(this.camera);
      sl.el.hidden = this.tmp.z > 1 || Math.abs(this.tmp.x) > 1.1 || Math.abs(this.tmp.y) > 1.1;
      posaScritta(sl.el, (this.tmp.x * 0.5 + 0.5) * W, (-this.tmp.y * 0.5 + 0.5) * H);
    }
    let folla = 0;
    this.giro ^= 1;
    for (const n of this.npcs) {
      if (n.tx !== undefined && n.tz !== undefined) {
        // passo morbido verso il punto degli orari (chi si unisce in due riceve l'ora a scatti)
        const k = Math.min(1, dt * 8);
        n.x += (n.tx - n.x) * k;
        n.z += (n.tz - n.z) * k;
        n.rig.root.position.x = n.blob.position.x = n.x;
        n.rig.root.position.z = n.blob.position.z = n.z;
      }
      // fuori dallo schermo non si anima niente: in piazza, alle feste, ci sono venti persone
      const near = Math.abs(n.x - hx) < 15 && Math.abs(n.z - hz) < 12 && this.inVista(n.x, n.z);
      if (near) folla++;
      this.inScene(n.rig.root, near && !n.asleep);
      this.inScene(n.blob, near && !n.asleep);
      n.label.classList.toggle('sleep', !!n.asleep);
      const vs = n.rig.viso;
      if (vs) vs.fermo = !near || !!n.asleep;
      if (!near) {
        if (!n.label.hidden) n.label.hidden = true;
        continue;
      }
      const dd = Math.hypot(n.x - hx, n.z - hz);
      // chi cammina guarda dove va; chi è seduto non si gira verso l'eroe
      const want = n.moving || n.sit ? n.face : dd < 4 ? Math.atan2(hx - n.x, hz - n.z) : n.face;
      let diff = want - n.rig.root.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      n.rig.root.rotation.y += diff * Math.min(1, dt * (n.moving ? 7 : 5));
      if (vs) {
        n.rig.insu = n.asleep ? 0 : ALZA;
        // guarda l'eroe quando gli passa vicino: un attimo di sorpresa, poi la faccia del suo carattere
        const visto = dd < 5.5 && !n.sit;
        if (visto && !vs.guarda && dd < 3.5) (vs.lampo = n.id === 'cecilia' ? 'sorriso' : 'sorpresa'), (vs.lampoT = n.id === 'cecilia' ? 1.6 : 0.45);
        if (dd < 7) sguardo(vs, n.x, n.z, hx, hz, n.rig.root.rotation.y + (n.rig.head?.rotation.y ?? 0));
        else vs.guarda = null;
        const notte = this.night > 0.8;
        const car = CARATTERE[n.id];
        vs.umore = dd < 4.5 ? (car ?? 'sorriso') : notte && !n.sit ? 'stanca' : n.sit ? (car === 'dolce' ? car : 'sorriso') : car === 'sorriso' || car === 'dolce' ? 'neutra' : (car ?? 'neutra');
      }
      // chi dà le spalle alla camera non mostra il viso: non si disegna nemmeno
      if (vs) vs.gruppo.visible = Math.cos(n.rig.root.rotation.y + (n.rig.head?.rotation.y ?? 0)) > -0.45;
      // nella folla chi è fermo e un po' distante si muove un fotogramma sì e uno no (il tempo non si perde)
      const riposa = this.follaPrima > 9 && !n.moving && dd > 4.5 && (folla & 1) === this.giro;
      if (!riposa) animateRig(n.rig, n.moving ? this.time * 0.78 : this.time + n.x, !!n.moving, 9, 9);
      if (riposa) {
        // resta com'era
      } else if (n.sit && !n.moving) {
        // seduto al tavolo della locanda, come l'eroe sulle sedie
        const rig = n.rig;
        if (rig.legL) rig.legL.rotation.x = -1.45;
        if (rig.legR) rig.legR.rotation.x = -1.4;
        rig.body.position.y -= 0.3;
        rig.body.position.z = -0.05;
        if (rig.armL) rig.armL.rotation.x = -0.75;
        if (rig.armR) rig.armR.rotation.x = -0.7;
        tieniAsta(rig, 0.3);
      }
      // giorno di festa: chi è in piazza balla sul posto, ognuno col suo tempo
      const balla = !riposa && !n.moving && !n.sit && this.festaFx.balla(n.x, n.z);
      const salto = balla ? Math.abs(Math.sin(this.time * 3.3 + n.x)) : 0;
      if (!riposa) {
        n.rig.root.position.y = salto * 0.13;
        n.rig.root.rotation.z = balla ? Math.sin(this.time * 3.3 + n.x) * 0.07 : 0;
      }
      if (balla) {
        const su = Math.max(0, Math.sin(this.time * 0.8 + n.z));
        if (n.rig.armL) n.rig.armL.rotation.x = -0.3 - su * 2.3 - salto * 0.3;
        if (n.rig.armR) n.rig.armR.rotation.x = -0.3 - su * 2.3 - salto * 0.3;
      }
      // la scritta non si disegna sopra la Torre di Guardia quando la torre copre chi la porta
      const hidden = this.behindTower(n.x, 2.5, n.z);
      this.tmp.set(n.x, 2.5, n.z).project(this.camera);
      const off = hidden || this.tmp.z > 1 || Math.abs(this.tmp.x) > 1.1 || Math.abs(this.tmp.y) > 1.1;
      n.label.hidden = off || (dd > 9 && !n.mark);
      if (!n.label.hidden) {
        posaScritta(n.label, (this.tmp.x * 0.5 + 0.5) * W, (-this.tmp.y * 0.5 + 0.5) * H);
        n.label.classList.toggle('far', dd > 4);
      }
    }
    this.follaPrima = folla;
  }

  /** Mare, isole e barche: prende la luce dell'ora e del tempo come l'acqua dei laghi. */
  private frameMare(dt: number, w: World, R: { dir: THREE.Vector3; key: THREE.Color; sky: THREE.Color; hemiI: number; glint: number; glintPow: number }, dim: number, rain: number, clouds: number) {
    const mare = this.ow?.mare;
    if (!mare || !this.barche) return;
    const L = this.luceMare;
    L.dir.copy(R.dir);
    L.key.copy(R.key).multiplyScalar(Math.max(0.15, 1 - dim * 1.6));
    L.sky.copy(R.sky).multiplyScalar(R.hemiI * (1 - dim * 0.5));
    L.glint = R.glint * clouds + 0.4;
    L.glintPow = R.glintPow;
    L.pioggia = rain;
    this.schiumaCol.copy(L.sky).multiplyScalar(0.7).add(this.luceTmp.copy(L.key).multiplyScalar(0.3));
    mare.freddo = this.seasonFx.neve;
    mare.frame(dt, this.time, this.camTarget.x, this.camTarget.z, L, this.fogColor);
    this.ow!.isole?.eroe.value.set(w.hero.x, w.hero.z);
    this.ow!.isole?.frame(dt, this.time, this.camTarget.x, this.camTarget.z, this.night);
    this.barche.notte = this.night;
    this.barche.frame(dt, this.time, w.units, w.hero, this.camTarget.x, this.camTarget.z, this.schiumaCol);
  }

  /** Il viso di chi combatte: guarda il bersaglio più vicino, e con poca vita si vede la stanchezza. */
  private volto(u: Unit, rig: Rig, w: World) {
    const vs = rig.viso!;
    let best: Unit | null = null;
    let bd = 100;
    for (const o of w.units) {
      if (o.dead || o === u || o.team === u.team) continue;
      const d = (o.x - u.x) ** 2 + (o.z - u.z) ** 2;
      if (d < bd) (bd = d), (best = o);
    }
    if (best) sguardo(vs, u.x, u.z, best.x, best.z, rig.root.rotation.y, u.kind === 'eroe' && best.boss ? 0.6 : u.boss ? -0.7 : 0);
    else vs.guarda = null;
    if (u.kind !== 'eroe') return;
    rig.insu = ALZA;
    const k = u.hp / u.maxHp;
    vs.stanco = k < 0.35 ? 1 - k / 0.35 : 0;
    vs.umore = k < 0.3 ? 'stanca' : best && bd < 36 ? 'severa' : 'neutra';
  }

  /** quanti abitanti si vedono (adesso e al fotogramma prima), e il turno di chi si muove nella folla */
  private follaPrima = 0;
  private giro = 0;
  /** Una persona in (x, z) può comparire sullo schermo (con un po' di margine). */
  private inVista(x: number, z: number): boolean {
    this.tmp.set(x, 0.9, z).project(this.camera);
    return this.tmp.z < 1 && Math.abs(this.tmp.x) < 1.2 && Math.abs(this.tmp.y) < 1.35;
  }

  /** Il punto (x, y, z) è nascosto alla camera dal corpo della Torre di Guardia (chi è sopra no). */
  private behindTower(x: number, y: number, z: number): boolean {
    const t = this.owData ? watchtowerOf(this.owData) : undefined;
    if (!t) return false;
    const x0 = t.x0, x1 = t.x0 + VEDETTA_SIDE, z0 = t.y0, z1 = t.y0 + VEDETTA_SIDE;
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return false;
    const o = this.camera.position;
    const dx = x - o.x, dy = y - o.y, dz = z - o.z;
    let t0 = 0, t1 = 1;
    const slab = (p: number, d: number, lo: number, hi: number) => {
      if (Math.abs(d) < 1e-6) return p >= lo && p <= hi;
      let a = (lo - p) / d, b = (hi - p) / d;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
      return t0 <= t1;
    };
    return slab(o.x, dx, x0, x1) && slab(o.y, dy, 0, VEDETTA_H + 1.2) && slab(o.z, dz, z0, z1);
  }

  /** true una volta per ogni fischio di Pippo sentito da vicino: chi gioca suona il fischio */
  takePippoWhistle(): boolean {
    const w = this.pippoSang;
    this.pippoSang = false;
    return w;
  }

  /** Pippo vola, fischietta e lascia note musicali che salgono e svaniscono. */
  private updatePippo(dt: number, hx: number, hz: number, W: number, H: number) {
    const p = this.pippo;
    if (!p) return;
    const near = Math.abs(p.x - hx) < 18 && Math.abs(p.z - hz) < 14;
    this.inScene(p.bird.root, near);
    this.inScene(p.stand, near);
    if (!near) {
      p.label.hidden = true;
      p.bird.takeWhistle();
      return;
    }
    p.bird.update(dt, this.time);
    const b = p.bird.root.position;
    if (p.bird.takeWhistle()) {
      if (Math.hypot(b.x - hx, b.z - hz) < 12) this.pippoSang = true;
      if (!this.noteTex) {
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const g = c.getContext('2d')!;
        g.font = 'bold 26px serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = 4;
        g.strokeStyle = '#1a1410';
        g.strokeText('♪', 16, 17);
        g.fillStyle = '#fff3d0';
        g.fillText('♪', 16, 17);
        this.noteTex = new THREE.CanvasTexture(c);
        this.noteTex.magFilter = THREE.NearestFilter;
      }
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.noteTex, transparent: true, depthWrite: false }));
        s.scale.setScalar(0.32);
        s.position.set(b.x + 0.1, b.y + 0.45, b.z);
        this.scene.add(s);
        p.notes.push({ s, t: -i * 0.35 });
      }
    }
    for (const n of p.notes) {
      n.t += dt;
      const k = Math.max(0, n.t);
      n.s.visible = n.t >= 0;
      n.s.position.y += k > 0 ? dt * 0.7 : 0;
      n.s.position.x += Math.sin(n.t * 6) * dt * 0.5;
      (n.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - k / 1.4);
    }
    for (const n of p.notes.filter((x) => x.t > 1.4)) {
      n.s.removeFromParent();
      n.s.material.dispose();
    }
    p.notes = p.notes.filter((x) => x.t <= 1.4);
    // il nome sopra la testa, come gli abitanti, solo da vicino
    const dd = Math.hypot(b.x - hx, b.z - hz);
    this.tmp.set(b.x, b.y + 1.5, b.z).project(this.camera);
    const off = this.tmp.z > 1 || Math.abs(this.tmp.x) > 1.1 || Math.abs(this.tmp.y) > 1.1;
    p.label.hidden = off || dd > 6;
    if (!p.label.hidden) {
      p.label.style.transform = `translate(${((this.tmp.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-this.tmp.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
      p.label.classList.toggle('far', dd > 3.5);
    }
  }


  /**
   * Prepara in anticipo i programmi della scheda video: un esemplare minuscolo di ogni mostro,
   * dei fasci di luce e degli effetti viene disegnato per tre fotogrammi e poi tolto.
   * Così il primo incontro con un mostro nuovo o il primo colpo non fanno scattare il gioco.
   * I materiali non si distruggono: i loro programmi restano pronti.
   */
  /** le vene del mondo aperto (null fuori dal mondo aperto) */
  veins: VeinLayer | null = null;
  /** l'orto del villaggio (null fuori dal mondo aperto) */
  orto: OrtoLayer | null = null;
  /** vene e orto messi da parte mentre si è in casa, in un edificio o nella torre */
  private stowed: { veins: VeinLayer | null; orto: OrtoLayer | null } | null = null;
  private stowLayers() {
    this.stowed = { veins: this.veins, orto: this.orto };
    this.veins?.group.removeFromParent();
    this.orto?.group.removeFromParent();
    this.veins = this.orto = null;
  }

  /** corpi degli abitanti: si fanno una volta e si riusano ogni volta che si torna nel mondo */
  private corpiNpc = new Map<string, Rig>();
  private corpoNpc(id: string): Rig {
    let rig = this.corpiNpc.get(id);
    if (rig) return rig;
    const def = NPCS[id];
    const base = heroById(def.look.base);
    const fake: HeroDef = { ...base, hat: def.look.hat, weapon: def.look.weapon, chest: def.look.chest ?? base.chest, face: def.look.face ?? base.face, look: def.look.hair, cape: false, outfit: [] };
    rig = buildHero(fake, { id: 'npc', name: def.name, rarity: 'comune', main: def.look.main, second: def.look.second, trim: def.look.trim, skin: def.look.skin, hat: def.look.hat, extras: def.look.extras, specs: def.look.specs, badge: def.look.badge });
    // gli abitanti un po' più grandi degli eroi: si riconoscono meglio dall'alto
    rig.root.scale.setScalar(HERO_SCALE * 1.12);
    // niente ombra vera, come eroi e mostri: la mappa d'ombra è ferma, chi cammina lascerebbe la sua indietro
    rig.root.traverse((o) => ((o as THREE.Mesh).isMesh ? (o.castShadow = false) : 0));
    unisciFolla(rig);
    this.corpiNpc.set(id, rig);
    return rig;
  }

  // ───────────────────────── preparazione ─────────────────────────
  // Costruire il mondo, i campioni di ogni materiale e gli shader prendeva il primo fotogramma tutto per sé.
  // Qui è un lavoro a pezzetti: va avanti mentre si guarda il menu (`prepara` con pochi millisecondi a giro)
  // e quello che manca si finisce sotto la schermata di caricamento.

  private prep: { d: OverworldData; giro: Generator<void, void> } | null = null;
  private prontoPer: OverworldData | null = null;
  /** avanzamento vero, 0-1, e che cosa si sta facendo */
  prepK = 0;
  prepVoce = '';
  /** se si deve finire subito (in due, l'amico è già dentro) gli shader si aspettano nel disegno */
  private prepFretta = false;

  pronta(d: OverworldData) {
    return this.prontoPer === d;
  }

  /** Lavora per circa `ms` millisecondi. Vero quando il mondo è pronto. */
  prepara(d: OverworldData, ms: number): boolean {
    if (this.prontoPer === d) return true;
    if (this.prep?.d !== d) this.prep = { d, giro: this.preparaPassi(d) };
    const fine = performance.now() + ms;
    // nel menu pochi campioni per volta: anche la scheda grafica deve restare libera
    this.prepLotto = ms < 40 ? 2 : 6;
    do {
      const finito = this.prep.giro.next().done;
      this.prepSpedisci?.();
      if (finito) {
        this.prep = null;
        this.prontoPer = d;
        this.prepK = 1;
        return true;
      }
    } while (performance.now() < fine && !this.prepAttesa);
    this.prepAttesa = false;
    return false;
  }
  /** manda alla scheda grafica i prossimi campioni, se ha finito quelli di prima */
  private prepSpedisci: (() => void) | null = null;
  private prepLotto = 6;
  /** si aspetta la scheda grafica: inutile girare a vuoto */
  private prepAttesa = false;

  private finisciPreparazione(d: OverworldData) {
    this.prepFretta = true;
    while (!this.prepara(d, 1000));
    this.prepFretta = false;
  }

  private *preparaPassi(d: OverworldData): Generator<void, void> {
    const fase = (k: number, voce: string) => ((this.prepK = k), (this.prepVoce = voce));
    // una scena finta con le stesse luci del mondo: gli shader dipendono da quante sono
    const prova = new THREE.Scene();
    prova.fog = new THREE.Fog('#0e0c16', 10, 26);
    const sole = new THREE.DirectionalLight('#ffffff', 1);
    sole.castShadow = !this.lowFx;
    sole.shadow.mapSize.set(64, 64);
    prova.add(new THREE.HemisphereLight(), sole, sole.target);
    // (torce, eroe, bagliore delle abilità: tutte quelle che restano sempre in scena, non quelle del menu)
    let punti = 0;
    const conta = (q: THREE.Object3D) => {
      if (q === this.hub || q === this.level || !q.visible) return;
      if ((q as THREE.PointLight).isPointLight) punti++;
      q.children.forEach(conta);
    };
    conta(this.scene);
    for (let i = 0; i < punti; i++) prova.add(new THREE.PointLight('#ffffff', 1, 7, 1.4));
    const cam = new THREE.PerspectiveCamera(48, 1, 0.5, 80);
    cam.position.set(0, 2.6, 3.4);
    cam.lookAt(0, 0.6, 0);
    cam.updateMatrixWorld();
    /** chiede alla scheda grafica gli shader di un oggetto, senza aspettarli */
    const compila = (o: THREE.Object3D) => {
      const rt = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(this.pixel.rt);
      this.renderer.compile(o, cam, prova);
      this.renderer.setRenderTarget(rt);
    };
    // Ogni campione si disegna una volta su una tela minuscola: al primo disegno la scheda grafica
    // prepara altre cose, e le ombre hanno i loro shader. Si spedisce a gruppetti, senza aspettare,
    // mentre qui si continua a costruire: il gruppo dopo parte quando il primo è finito.
    const rt = this.pixel.rt;
    const tela = new THREE.WebGLRenderTarget(16, 16, { type: rt.texture.type, samples: rt.samples, resolveDepthBuffer: false });
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const fatti: THREE.Object3D[] = [];
    let coda: THREE.Object3D[] = [];
    let pronti = 0, spediti = 0, attesi = 0;
    let segnale: WebGLSync | null = null;
    // di ogni combinazione (shader, forma dei vertici, velo; e per l'ombra: istanze, facce, ritaglio)
    // basta un esemplare: le altre sono già pronte così
    const visti = new Set<string>();
    const nuovo = (k: string) => !visti.has(k) && !!visti.add(k);
    const shader = (q: THREE.Material) => (this.renderer.properties.get(q) as { currentProgram?: { id: number; isReady(): boolean } }).currentProgram;
    const serve = (o: THREE.Object3D) => {
      const m = o as THREE.InstancedMesh;
      const at = ['position', 'normal', 'uv', 'color'].filter((q) => m.geometry?.attributes[q]).join();
      let si = false;
      for (const q of Array.isArray(m.material) ? m.material : [m.material]) {
        if (nuovo([shader(q)?.id, q.transparent, q.blending, q.depthWrite, at].join())) si = true;
        // (le ombre ritagliate hanno ognuna il loro materiale; tutte le altre le prepara `ombre`)
        if (o.castShadow && q.alphaTest > 0 && nuovo(['ombra', !!m.isInstancedMesh, !!m.instanceColor, q.side, q.shadowSide, !!(q as THREE.MeshBasicMaterial).map, !!(q as THREE.MeshBasicMaterial).alphaMap].join())) si = true;
      }
      return si;
    };
    const libera = () => {
      if (!segnale) return true;
      if (!this.prepFretta && gl.getSyncParameter(segnale, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - attesi < 6000) return false;
      gl.deleteSync(segnale);
      segnale = null;
      pronti = spediti;
      return true;
    };
    this.prepSpedisci = () => {
      if (!coda.length || !libera()) return;
      const ora: THREE.Object3D[] = [], dopo: THREE.Object3D[] = [];
      for (const o of coda) {
        const mats = ([] as THREE.Material[]).concat((o as THREE.Mesh).material);
        if (ora.length >= this.prepLotto || (!this.prepFretta && !mats.every((q) => shader(q)?.isReady() !== false))) dopo.push(o);
        else ora.push(o);
      }
      coda = dopo;
      if (!ora.length) return;
      for (const o of ora) {
        o.visible = true;
        prova.add(o);
      }
      const prima = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(tela);
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(prova, cam);
      this.renderer.setRenderTarget(prima);
      this.pixel.pinPrograms();
      for (const o of ora) o.removeFromParent();
      fatti.push(...ora);
      spediti += ora.length;
      segnale = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      attesi = performance.now();
      gl.flush();
    };
    const metti = (...l: THREE.Object3D[]) => {
      for (const o of l) {
        retroizeScene(o);
        compila(o);
        const pezzi: THREE.Object3D[] = [];
        o.traverse((c) => {
          c.frustumCulled = false;
          if ((c as THREE.Mesh).material) pezzi.push(c);
        });
        // ogni pezzo da solo, al centro della tela
        for (const c of pezzi) {
          for (const f of [...c.children]) f.removeFromParent();
          c.removeFromParent();
          c.position.set(0, 0, 0);
          c.scale.setScalar(1);
          if (serve(c)) coda.push(c);
          else fatti.push(c);
        }
      }
    };

    // Ombre: tutte le cose piene usano lo stesso materiale, che tiene lo shader dell'ultima finché non si
    // passa da istanze a pezzo singolo o viceversa. Qui si provano apposta tutte le combinazioni, in fila,
    // sennò ne capitava una nuova a seconda di che cosa c'era intorno.
    const ombre = () => {
      const geo = new THREE.PlaneGeometry(1, 1);
      const fila: THREE.Mesh[] = [];
      const cosa = (mat: THREE.Material, ist: number) => {
        const m = ist ? new THREE.InstancedMesh(geo, mat, 1) : new THREE.Mesh(geo, mat);
        if (ist) (m as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
        if (ist > 1) (m as THREE.InstancedMesh).setColorAt(0, new THREE.Color('#ffffff'));
        m.castShadow = true;
        // dietro la camera ma sotto il sole: si disegna l'ombra e basta
        m.position.set(0, 0, 4.6);
        fila.push(m);
      };
      for (const side of [THREE.FrontSide, THREE.DoubleSide])
        for (const map of [null, glowTex()]) {
          const mat = new THREE.MeshBasicMaterial({ side, map });
          for (const ist of [0, 1, 2]) {
            cosa(mat, ist ? 0 : 1);
            cosa(mat, ist);
          }
        }
      const prima = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(tela);
      // un giro a vuoto: il conto delle luci arriva alle ombre solo dal disegno dopo
      this.renderer.render(prova, cam);
      prova.add(...fila);
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(prova, cam);
      this.renderer.setRenderTarget(prima);
      this.pixel.pinPrograms();
      for (const m of fila) m.removeFromParent();
      fatti.push(...fila);
    };

    fase(0, 'Sveglio le creature');
    this.seasonFx.prepara(d);
    if (sole.castShadow) ombre();
    yield;
    // quello che vive sempre in scena: particelle, cielo, foglie, orme
    for (const c of this.scene.children) {
      if (c === this.hub || c === this.level) continue;
      retroizeScene(c);
      compila(c);
    }
    yield;
    metti(...VeinLayer.warmObjects());
    yield;
    metti(warmTrofei());
    metti(...OrtoLayer.warmObjects());
    yield;
    metti(...this.seasonFx.warmObjects());
    yield;
    metti(...(yield* this.festaFx.warmPassi(d)));
    yield;
    metti(...campioniGrotta());
    yield;
    metti(...campioniLiquidi());
    yield;
    metti(creaFiamma('#ffffff'), glowSprite(glowTex(), '#ffffff', 1));
    // oggetti a terra: bastano le forme, i materiali li prepara il resto del riscaldamento
    metti(...[moneta(), cosciotto(), pozione(), forziere().base, forziere().lid, altare(), reliquia('fiore-lunare', '#9ad8ff')]);
    yield;
    // armi forgiate (riflessi, rune, gemme dell'elemento): pronte prima di uscire dalla forgia
    for (const key of ['mannaia-boscaiolo@5.fuoco.rubino,zaffiro', 'arco-frassino@1..']) {
      const a = armaFromKey(key);
      const def = heroById(a?.cls === 'freccia' ? 'lia' : 'bruno');
      if (a && a.cls === def.attack) metti(buildHero(def, skinOf(def, 'base'), a).root);
      yield;
    }
    // quello che in battaglia nasce di continuo si modella adesso, e così le luci degli effetti
    for (const o of ['moneta', 'cibo', 'pozione', 'forziere'] as const) disposeTree(this.makePickup({ kind: o, x: 0, z: 0 } as Pickup));
    frecce('osso');
    frecce('freccia');
    for (const t of teleEffetti()) this.renderer.initTexture(t);
    yield;
    const mostri = Object.values(ENEMY_BY_ID);
    for (const [i, def] of mostri.entries()) {
      metti(mostro(def).root);
      this.prepK = 0.06 + (0.1 * i) / mostri.length;
      yield;
    }
    // i compagni (base ed evoluti): le gemme, le fiamme e i colori ai vertici si compilano qui
    for (const p of PETS)
      for (const evo of [false, true]) {
        metti(buildPet(p.id, undefined, evo).root);
        yield;
      }
    this.prepK = 0.2;
    metti(buildBeam({ color: '#ffd23f', h: 2, r: 0.3, tier: 2 }));
    // aure dei campioni e dei boss di grado
    metti(warmAura());
    metti(...this.barruFx.warmObjects(), ...this.auraFx.warmObjects());
    yield;
    metti(...this.entrate.warmObjects());
    metti(...this.belve.warmObjects());
    yield;
    metti(...this.carView.warmObjects());
    yield;
    metti(...this.cavalli.warmObjects());
    yield;
    metti(...this.skillFx.warmObjects());
    metti(...this.fendenti.warmObjects());
    metti(...this.pixfx.warmObjects());
    // la luce a quadretti (grana.ts): piatta e in piedi
    metti(glowSprite(glowTex(), '#ffffff', 0.1), new THREE.Mesh(quadGeo(), glowMat(glowTex(), '#ffffff')));
    this.pixfx.caricaTutto();
    yield;
    // le varianti di materiale degli effetti (con o senza texture, doppia faccia, colori ai
    // vertici, maschera alfa, sprite): compilate qui, non alla prima esplosione in battaglia
    // (gli effetti sono "fermi" per la pipeline retrò: niente vertici agganciati, quindi
    // shader diversi da quelli dei modelli; le varianti principali si compilano in tutti e due i modi)
    const wq = new THREE.PlaneGeometry(1, 1);
    const wm: THREE.Material[] = [];
    for (const map of [null, glowTex()])
      for (const toneMapped of [true, false])
        for (const side of [THREE.FrontSide, THREE.DoubleSide])
          for (const vertexColors of [false, true]) wm.push(new THREE.MeshBasicMaterial({ map, toneMapped, side, vertexColors, transparent: true, depthWrite: false }));
    wm.push(new THREE.MeshBasicMaterial({ map: glowTex(), alphaMap: glowTex(), transparent: true, toneMapped: false, side: THREE.DoubleSide }));
    // un colore pieno senza luci, e le cose con la texture del gioco quando svaniscono
    wm.push(new THREE.MeshBasicMaterial(), new THREE.MeshStandardMaterial({ map: glowTex(), transparent: true, flatShading: true }));
    // lenti degli occhiali e vetri degli abitanti, metalli del mondo fermo, l'ombra sotto le cavalcature
    wm.push(new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.45, flatShading: true }), new THREE.MeshStandardMaterial({ flatShading: true, metalness: 0.7 }));
    wm.push(new THREE.MeshBasicMaterial({ map: puffTex(), transparent: true, depthWrite: false }));
    // la campana delle abilità: metallo che svanisce, visto anche da dentro
    wm.push(new THREE.MeshStandardMaterial({ metalness: 0.7, transparent: true, flatShading: true, side: THREE.DoubleSide }));
    for (const toneMapped of [true, false]) wm.push(new THREE.SpriteMaterial({ map: puffTex(), toneMapped, transparent: true, depthWrite: false }));
    // scie e lampi usano geometrie senza normali (solo posizione + uv, o posizione + colore)
    const tri = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const gUv = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    const gCol = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)).setAttribute('color', new THREE.Float32BufferAttribute(tri, 3));
    for (const m of wm) {
      if ((m as THREE.SpriteMaterial).isSpriteMaterial) continue;
      m.userData.steady = true;
      metti(new THREE.Mesh((m as THREE.MeshBasicMaterial).vertexColors ? gCol : gUv, m));
    }
    // un materiale prepara un solo shader per volta: i fogli senza normali (scie, aloni sul mare) e le
    // luci delle finestre, fatte di sola maschera, ne vogliono uno tutto loro
    const senzaNormali = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const lume = new THREE.MeshBasicMaterial({ alphaMap: glowTex(), transparent: true, depthWrite: false });
    const scia = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const scheggia = new THREE.MeshStandardMaterial({ flatShading: true });
    // la scia che gira attorno ai colpi: stessa forma, ma con la luce a quadretti
    const sciaPiena = aPixel(new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    // lo scudo di luce della parata: si preparava alla prima parata, nel mezzo della lotta
    const scudoParata = glowMat(energyTex(), '#ffffff', 0.55, { vertexColors: true });
    for (const m of [senzaNormali, sciaPiena, lume, scia, scheggia]) m.userData.steady = true;
    // il disegno dell'onda d'urto nasceva con la prima colonna di luce, spesso appena entrati nel villaggio
    this.renderer.initTexture(shockTex());
    metti(new THREE.Mesh(gUv, senzaNormali), new THREE.Mesh(gUv, sciaPiena), new THREE.Mesh(guardGeo(), scudoParata), new THREE.Mesh(wq, lume), new THREE.Mesh(gCol, scia), new THREE.Mesh(wq, scheggia));
    for (const steady of [true, false])
      for (const m of wm) {
        const c = steady ? m : m.clone();
        c.userData.steady = steady;
        metti((c as THREE.SpriteMaterial).isSpriteMaterial ? new THREE.Sprite(c as THREE.SpriteMaterial) : new THREE.Mesh(wq, c));
      }
    // vetri e veli dei personaggi (senza grana): entrando in locanda si compilavano lì per lì
    metti(new THREE.Mesh(wq, new THREE.MeshStandardMaterial({ transparent: true })));
    yield;
    // abitanti
    fase(0.24, 'Chiamo gli abitanti');
    for (const n of d.npcs) {
      if (!NPCS[n.id]) continue;
      const rig = this.corpoNpc(n.id);
      retroizeScene(rig.root);
      compila(rig.root);
      // un gemello di ogni pezzo unito, da disegnare una volta come gli altri campioni
      rig.root.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (!m.isSkinnedMesh || !serve(m)) return;
        const c = new THREE.SkinnedMesh(m.geometry, m.material);
        c.bind(m.skeleton, new THREE.Matrix4());
        c.boundingSphere = m.boundingSphere;
        c.frustumCulled = false;
        coda.push(c);
      });
      yield;
    }

    fase(0.32, 'Costruisco Pietranera');
    const tot = passiOverworld(d);
    for (let i = 0; !avanzaOverworld(d, (c) => this.flame(c)); i++) {
      this.prepK = 0.32 + 0.4 * Math.min(1, i / tot);
      if (i > tot * 0.8) this.prepVoce = 'Poso strade, mare e isole';
      yield;
    }
    const ow = buildOverworld(d, (c) => this.flame(c));
    if (ow.mare) {
      retroizeScene(ow.mare.vivo);
      compila(ow.mare.vivo);
    }
    if (ow.mare)
      this.barche ??= new BarcheVista(ow.mare, {
        spruzzo: (x, y, z, vx, vy, vz) => this.spark(x, y, z, vx, vy, vz, 0.55, 0.07, this.schiumaCol, 7),
      });
    // il mondo è fermo: matrici calcolate una volta sola (`ferma` in fermo.ts), le fiamme si aggiornano a mano
    ow.group.userData.retroSkip = false;
    retroizeScene(ow.group);
    ow.group.userData.retroSkip = true;
    yield;
    // la neve si posa anche sui materiali di prova: sono gli stessi shader che si vedranno d'inverno
    for (const o of ow.campioni()) {
      this.seasonFx.innevabile(o);
      metti(o);
      yield;
    }
    metti(...this.seasonFx.provini(ow.group));
    yield;
    // e il mondo vero, ogni pezzo: ciò che sta lontano non deve compilare niente quando ci si arriva
    for (const [i, c] of ow.group.children.entries()) {
      compila(c);
      if (i % 40 === 39) yield;
    }
    metti(...(this.barche?.campioni() ?? []));
    yield;

    // il resto lo fa la scheda grafica: qui si aspetta e basta
    fase(0.74, 'Accendo luci e ombre');
    const da = pronti, mancano = Math.max(1, coda.length + spediti - pronti);
    while (coda.length || !libera()) {
      this.prepK = 0.74 + 0.26 * Math.min(1, (pronti - da) / mancano);
      this.prepAttesa = true;
      yield;
    }
    this.prepSpedisci = null;
    // nel gioco pubblicato three.js non rilegge gli errori degli shader (è un'attesa per ognuno): qui sono
    // tutti finiti, chiederlo non ferma niente, e se uno non va almeno si sa quale
    for (const q of (this.renderer.info.programs ?? []) as unknown as { name: string; cacheKey: string; program: WebGLProgram }[])
      if (!gl.isContextLost() && !gl.getProgramParameter(q.program, gl.LINK_STATUS)) console.error('shader che non parte:', q.name || q.cacheKey.slice(-60), gl.getProgramInfoLog(q.program));
    // i campioni hanno finito: via le loro forme dalla memoria della scheda grafica (gli shader restano)
    tela.dispose();
    sole.dispose();
    for (const o of fatti) {
      const m = o as THREE.InstancedMesh;
      if (m.isInstancedMesh) m.dispose();
      else if (m.isMesh) m.geometry.dispose();
    }
  }

  /** mette o toglie un oggetto dalla scena, senza distruggerlo */
  private inScene(o: THREE.Object3D, on: boolean, parent: THREE.Object3D = this.scene) {
    if (on && !o.parent) parent.add(o);
    else if (!on && o.parent) o.parent.remove(o);
  }

  private flame(color: string): THREE.Mesh {
    return creaFiamma(color);
  }

  // ───────────────────────── eventi ─────────────────────────

  consume(events: GameEvent[]) {
    this.ritardo = 0;
    // colpo base in mischia: il danno è già deciso, ma si vede quando la lama della posa arriva
    let tc = 0;
    for (const e of events) if ((e.k === 'fendente' && e.shape) || e.k === 'esecuzione') tc = Math.max(tc, this.mossaOra(this.eroeQui(e.x, e.z))?.contatto ?? 0);
    if (tc > 0) {
      this.ritardo = tc;
      const ora: GameEvent[] = [];
      for (const e of events) {
        const dopo = e.k === 'colpo' || e.k === 'tocco' || e.k === 'impatto' || e.k === 'elemento' || e.k === 'urto' || e.k === 'morte' || e.k === 'unico' || e.k === 'unico-colpo' || (e.k === 'danno' && e.team === 'mostri');
        if (!dopo) {
          ora.push(e);
          continue;
        }
        this.coda.push({ t: tc, e });
        if (e.k !== 'colpo') continue;
        this.lastHit.set(e.id, { dx: e.dx, dz: e.dz, power: e.power });
      }
      // chi è appena stato colpito non lampeggia e non si sposta finché la lama non arriva
      for (const u of this.solido?.units ?? []) {
        const uv = u.team === 'mostri' && u.hitFlash > 0 ? this.units.get(u.id) : null;
        if (uv && !uv.lampo) uv.attesa = tc;
      }
      this.critico = events.some((e) => e.k === 'danno' && e.crit && e.team === 'mostri');
      this.mostra(ora);
      return;
    }
    this.critico = false;
    this.mostra(events);
    this.abilita.fineLotto();
  }

  private critico = false;
  private uno: GameEvent[] = [];

  /** gli effetti in coda partono al contatto */
  private scorriCoda(dt: number) {
    if (!this.coda.length) return;
    for (const q of this.coda) {
      q.t -= dt;
      if (q.t > 0) continue;
      this.uno[0] = q.e;
      this.mostra(this.uno);
    }
    this.coda = this.coda.filter((q) => q.t > 0);
  }

  /** l'eroe (con mosse a chiavi) che sta in questo punto secondo le regole: anche il compagno in due */
  private eroeQui(x: number, z: number): Unit | null {
    let best: Unit | null = null, bd = 0.6;
    for (const u of this.solido?.units ?? []) {
      if (u.kind !== 'eroe') continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bd && this.units.get(u.id)?.mosse) (bd = d), (best = u);
    }
    return best;
  }
  private mossaOra(u: Unit | null): Mossa | null {
    return (u && this.units.get(u.id)?.mosse?.[(u.combo || 1) - 1]) || null;
  }

  /** Recita una mossa su un'unità e, dato un colore, ne fa partire i tagli col raggio `r` (abilità, boss, scene). */
  mossaDi(id: number, m: Mossa, colore?: string, r = 2, critico = false) {
    const v = this.units.get(id);
    if (!v) return;
    recita(v.rig, m);
    if (colore) this.tagliDi(m, v.rig.root.position.x, v.rig.root.position.z, v.face, r, colore, critico);
  }

  private tagliDi(m: Mossa, x: number, z: number, dir: number, r: number, colore: string, critico: boolean) {
    // le portate lunghe si accorciano un po' a vista: l'arco deve sembrare fatto da quella lama
    r = r > 1.5 ? 1.5 + (r - 1.5) * 0.6 : r;
    for (const t of m.tagli) {
      const av = t.avanti ?? 0;
      const o: Taglio = { ...t, x: x + Math.sin(dir) * av, z: z + Math.cos(dir) * av, dir, r: r * (t.r ?? 1), colore, critico, peso: t.peso ?? m.peso, ritardo: t.da };
      this.fendenti.taglia(o);
    }
    if (m.tonfo > 0 || m.peso >= 0.9) this.dopo(m.contatto, () => this.skillFx.tonfo(x + Math.sin(dir) * r * 0.7, z + Math.cos(dir) * r * 0.7, Math.sin(dir), Math.cos(dir), Math.max(m.tonfo, m.peso * 0.5), colore));
  }

  /** chi viene colpito si piega e torna a molla; dx,dz = verso del colpo nel mondo */
  sobbalza(id: number, dx: number, dz: number, forza: number) {
    const v = this.units.get(id);
    if (v) sobbalzo(v.rig, dx, dz, forza);
  }

  /** fa partire fn fra `t` secondi di gioco */
  private dopo(t: number, fn: () => void) {
    this.tickers.push((dt) => {
      t -= dt;
      if (t > 0) return true;
      fn();
      return false;
    });
  }

  private mostra(events: GameEvent[]) {
    for (const e of events) {
      if (this.abilita.prende(e)) continue;
      switch (e.k) {
        case 'danno':
          if (this.showNumbers || e.team === 'eroi') this.floatText(e.x, 1.4, e.z, e.heal ? `+${e.amount}` : `${e.amount}`, e.heal ? 'heal' : e.team === 'eroi' ? 'hurt' : e.crit ? 'crit' : 'dmg');
          if (!e.heal && (e.crit || e.team === 'eroi')) this.burst(e.x, 0.7, e.z, e.team === 'eroi' ? '#ff5d5d' : '#ffc23a', e.crit ? 7 : 4, 2.5);
          if (!e.heal && e.team === 'eroi' && e.amount > 0) this.ferito(e.x, e.z);
          break;
        case 'testo':
          this.floatText(e.x, 1.9, e.z, e.text, 'info', e.color);
          break;
        case 'boom':
          if ((this.swapT > 0 && e.color === '#ffffff') || this.fxMostri.disegnato(e.x, e.z)) break;
          this.ring(e.x, e.z, e.r, e.color);
          this.burst(e.x, 0.4, e.z, e.color, Math.min(40, 8 + e.r * 6), 2 + e.r * 1.4);
          break;
        case 'fulmine':
          this.bolt(e.pts, e.color);
          break;
        case 'dono-compagno':
          this.petGift(e.fx, e.sx, e.sz, e.x, e.z, e.r, e.color, e.big);
          break;
        case 'evoluzione':
          this.evolution(e.id, e.x, e.z, e.color, e.phase);
          break;
        case 'morte':
          this.burst(e.x, 0.5, e.z, e.color, e.boss ? 80 : 16, e.boss ? 7 : 3.5);
          break;
        case 'gigante':
          this.barruFx.event(e, this.camTarget.x, this.camTarget.z);
          this.auraFx.event(e, this.camTarget.x, this.camTarget.z);
          break;
        case 'scuoti':
          this.trauma = Math.min(1, this.trauma + e.amount);
          break;
        case 'scrigno': {
          // il coperchio si spalanca: lampo, raggi d'oro, monete che saltano fuori e ricadono
          const p = this.props.get(e.propId);
          if (p) p.used = true;
          const gold = e.rich ? '#c77dff' : '#ffd23f';
          this.ring(e.x, e.z, 1.6, gold);
          this.burst(e.x, 0.6, e.z, '#fff3c4', 14, 2);
          for (let i = 0; i < (e.rich ? 26 : 16); i++) {
            if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
            const a = Math.random() * Math.PI * 2;
            const sp = 0.6 + Math.random() * 1.4;
            this.particles.push({ x: e.x, y: 0.6, z: e.z, vx: Math.cos(a) * sp, vy: 3.2 + Math.random() * 2.2, vz: Math.sin(a) * sp, life: 0, max: 0.9 + Math.random() * 0.5, size: 0.07 + Math.random() * 0.05, color: new THREE.Color(i % 3 ? gold : '#fff1a8'), g: 9 });
          }
          // scintille che salgono a colonna, come luce che esce dal baule
          for (let i = 0; i < 22; i++) {
            if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
            this.particles.push({ x: e.x + (Math.random() - 0.5) * 0.5, y: 0.5, z: e.z + (Math.random() - 0.5) * 0.4, vx: 0, vy: 1.5 + Math.random() * 2.5, vz: 0, life: 0, max: 0.8 + Math.random() * 0.6, size: 0.05 + Math.random() * 0.05, color: new THREE.Color(gold), g: -0.5 });
          }
          this.floatText(e.x, 1.6, e.z, e.name, 'object', gold);
          this.trauma = Math.min(1, this.trauma + 0.15);
          break;
        }
        case 'consumo': {
          // mangiato o bevuto: briciole o gocce, un anello del colore dell'effetto, scintille che salgono
          const c = new THREE.Color(e.color);
          this.ring(e.x, e.z, 1.1, e.color);
          for (let i = 0; i < 18; i++) {
            if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
            const a = (i / 18) * Math.PI * 2;
            this.particles.push({ x: e.x + Math.cos(a) * 0.5, y: 0.2 + Math.random() * 0.3, z: e.z + Math.sin(a) * 0.5, vx: -Math.cos(a) * 0.3, vy: 1.2 + Math.random() * 1.4, vz: -Math.sin(a) * 0.3, life: 0, max: 0.7 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.05, color: c, g: -0.4 });
          }
          const crumbs = e.kind === 'cibo' ? '#d8a860' : e.kind === 'bevanda' ? '#bfe8ff' : '#ff8aa0';
          this.burst(e.x, 1.1, e.z, crumbs, 8, 1.4);
          this.floatText(e.x, 1.9, e.z, e.name, 'info', e.color);
          break;
        }
        case 'stanco':
          this.floatText(e.x, 1.9, e.z, 'Senza fiato!', 'info', '#9fe7ff');
          this.burst(e.x, 1.4, e.z, '#e8f4ff', 6, 0.8);
          break;
        case 'oggetto': {
          const p = this.props.get(e.id);
          // la scritta compare sopra l'oggetto, sale piano e svanisce (anche in casa, dove l'oggetto non è un prop del mondo)
          if (e.text && e.x !== undefined && e.z !== undefined) this.floatText(e.x, 1.7, e.z, e.text, 'object', e.color);
          if (!p) break;
          const { x, z } = p.root.position;
          if (e.kind === 'vaso') {
            p.broken = 0;
            this.burst(x, 0.3, z, '#9a6238', 10, 2.5);
          } else {
            p.used = e.kind !== 'pozzo' && e.kind !== 'incudine' ? true : p.used;
            this.ring(x, z, 2.2, e.color);
            this.burst(x, 0.8, z, e.color, 34, 3.5);
            this.column(x, z, e.color);
          }
          break;
        }
        case 'colpo': {
          this.lastHit.set(e.id, { dx: e.dx, dz: e.dz, power: e.power });
          const uv = this.units.get(e.id);
          if (uv) {
            uv.jolt = 0.08 + e.power * 0.02;
            uv.lampo = 0.1 + e.power * 0.015;
            sobbalzo(uv.rig, e.dx, e.dz, e.power === 3 ? 1 : e.power === 2 ? 0.6 : 0.25);
          }
          // la camera fa un piccolo scatto verso dove va il colpo
          const kk = 0.07 + e.power * 0.05;
          this.kick.x += e.dx * kk;
          this.kick.y += e.dz * kk;
          if (e.power === 3) this.punch = Math.max(this.punch, 0.05);
          this.trauma = Math.min(1, this.trauma + (e.power === 3 ? 0.22 : e.power === 2 ? 0.16 : 0.07));
          // scintille e schegge sparate via dal colpo, a cono
          const c = new THREE.Color(e.color);
          const n = 2 + e.power * 3;
          for (let i = 0; i < n; i++) {
            const a = Math.atan2(e.dz, e.dx) + (Math.random() - 0.5) * 1.3;
            const sp = 4 + Math.random() * (3 + e.power * 2);
            this.particles.push({ x: e.x, y: 0.7 + Math.random() * 0.3, z: e.z, vx: Math.cos(a) * sp, vy: 1 + Math.random() * 3, vz: Math.sin(a) * sp, life: 0, max: 0.2 + Math.random() * 0.2, size: 0.035 + Math.random() * 0.045, color: i % 3 ? c : new THREE.Color('#ffffff'), g: 14 });
          }
          // sbuffo di polvere a terra sotto il nemico
          for (let i = 0; i < 1 + e.power * 2; i++) {
            const a = Math.random() * Math.PI * 2;
            this.particles.push({ x: e.x, y: 0.08, z: e.z, vx: Math.cos(a) * 1.2 + e.dx * 1.5, vy: 0.4 + Math.random() * 0.6, vz: Math.sin(a) * 1.2 + e.dz * 1.5, life: 0, max: 0.4 + Math.random() * 0.2, size: 0.08 + Math.random() * 0.06, color: new THREE.Color('#9a8c78'), g: 0.5 });
          }
          break;
        }
        case 'mossa': {
          const u = this.solido?.units.find((o) => o.id === e.id), v = this.units.get(e.id);
          if (u) this.fxMostri.dichiara(u, e.n, e.w);
          if (u && v) this.belve.speciale(u, e.n, e.w, e.tipo, e.x, e.z, v.rig.height);
          break;
        }
        case 'fendente': {
          // i mostri hanno già dato la loro pennellata mentre scattavano
          if (e.id !== undefined && this.units.get(e.id)?.belva) break;
          const u = e.shape ? this.eroeQui(e.x, e.z) : null, m = this.mossaOra(u);
          if (u && m) {
            // la seconda pugnalata è già dentro la mossa della prima
            if (u.atkAnim > 0.05) break;
            this.tagliDi(m, e.x, e.z, e.face, e.r, e.color, this.critico);
          } else this.fendenti.taglia({ x: e.x, z: e.z, dir: e.face, r: Math.max(0.9, e.r), colore: e.color, peso: e.big ? 0.75 : 0.35, incl: e.flip ? 0.35 : -0.25, senso: e.flip ? 1 : -1, largo: e.big ? 0.42 : 0.34, arco: e.big ? 3.3 : 2.5 });
          break;
        }
        case 'tocco':
          if (!urta(this.pixfx, e, this.critico)) this.skillFx.basicHit(e.style, e.color, e.x, e.z, e.fx, e.fz, e.big);
          break;
        case 'impatto':
          this.impact(e.x, e.z, e.color, e.big);
          break;
        case 'elemento':
          this.elemFx(e.el, e.x, e.z, !!e.big, e.pts);
          break;
        case 'urto':
          this.skillFx.areaHit(e.x, e.z, e.r, e.color, e.big);
          break;
        case 'carica-colpo': {
          const v = this.units.get(e.id);
          if (v) v.charge = 0.45;
          break;
        }
        case 'atterraggio': {
          // crepe a stella, polvere e sassi che saltano via
          this.ring(e.x, e.z, e.r, '#ffd8a0');
          this.ring(e.x, e.z, e.r * 0.6, '#ffffff');
          for (let i = 0; i < 26; i++) {
            const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
            const sp = 2 + Math.random() * 3;
            this.particles.push({ x: e.x + Math.cos(a) * 0.4, y: 0.1, z: e.z + Math.sin(a) * 0.4, vx: Math.cos(a) * sp, vy: 0.6 + Math.random() * 1.2, vz: Math.sin(a) * sp, life: 0, max: 0.5 + Math.random() * 0.3, size: 0.07 + Math.random() * 0.07, color: new THREE.Color(i % 3 ? '#9a8c78' : '#6a6058'), g: 4 });
          }
          this.trauma = Math.min(1, this.trauma + 0.2);
          break;
        }
        case 'preparazione':
          {
            const v = this.units.get(e.id), u = this.solido?.units.find((q) => q.id === e.id);
            if (v && u && this.abilita.prepara(e.id, e.skill, u.x, u.z, u.face, e.t, e.color, (m, vel) => recita(v.rig, m, { vel }))) break;
          }
          this.skillFx.startCharge(e.id, e.skill, e.pose, e.color, e.ult);
          break;
        case 'rilascio': {
          if (this.abilita.rilascia(e.id, e.skill, e.x, e.z, e.face, e.color)) break;
          const v = this.units.get(e.id);
          const hand = new THREE.Vector3(e.x, 1.1, e.z);
          if (v?.rig.armR) {
            v.rig.root.updateMatrixWorld(true);
            if (v.rig.asta && v.rig.tip) v.rig.armR.localToWorld(hand.copy(v.rig.tip));
            else v.rig.armR.getWorldPosition(hand);
          }
          this.skillFx.release(e.id, e.pose, e.skill, e.x, e.z, e.face, e.color, e.ult, hand);
          if (v) v.tint = 'x';
          break;
        }
        case 'incudine':
          this.skillFx.anvilImpact(e.x, e.z, e.r);
          break;
        case 'detonazione':
          if (!this.fxMostri.disegnato(e.x, e.z)) this.skillFx.detonate(e.kind, e.x, e.z, e.r, e.color, e.team === 'eroi', e.style);
          break;
        case 'immune':
          this.skillFx.immune(e.id, e.x, e.z, e.color);
          break;
        case 'guardia': {
          // la guardia si alza con un piccolo lampo e polvere ai piedi
          const gv = this.guardOf(e.id);
          gv.flash = Math.max(gv.flash, 0.5);
          this.burst(e.x, 0.15, e.z, '#bcd6f0', 5, 1.2);
          break;
        }
        case 'parata':
          this.parryFx(e.id, e.x, e.z, e.fx, e.fz, e.perfect);
          this.mossaDi(e.id, e.perfect ? PARATA_PERFETTA : PARATA);
          break;
        case 'capriola':
          // sbuffo di polvere alla partenza, dietro l'eroe
          this.burst(e.x - e.fx * 0.3, 0.12, e.z - e.fz * 0.3, '#b8a890', 8, 1.6);
          // l'aria si apre: tre fili di vento nel verso dello scatto
          for (let i = -1; i <= 1; i++) this.fendenti.scheggia(e.x - e.fz * i * 0.28, 0.5 + 0.3 * (i & 1), e.z + e.fx * i * 0.28, e.fx * 5, 0, e.fz * 5, 0.55, 0.02, 0.28, '#d8d0c4', 0.02 + 0.03 * (i + 1));
          break;
        case 'barcolla':
          this.burst(e.x, 1.2, e.z, '#ffe28a', 16, 2.2);
          break;
        case 'esecuzione':
          // lampo rosso, anello che si allarga e una pioggia di scintille sul bersaglio
          {
            const u = this.eroeQui(e.x, e.z), m = this.mossaOra(u), dir = Math.atan2(e.tx - e.x, e.tz - e.z);
            const t = m?.contatto ?? 0;
            // il finale della combo in oro, poi due lame rosse incrociate che attraversano il bersaglio
            if (m) this.tagliDi(m, e.x, e.z, dir, 2, '#ffb14a', true);
            for (const k of [-1, 1]) this.fendenti.taglia({ x: e.tx - Math.sin(dir) * 1.2, z: e.tz - Math.cos(dir) * 1.2, y: 0.9, dir: dir + k * 0.5, r: 2.6, tipo: 'affondo', largo: 0.16, colore: '#ff4a2a', peso: 0.6, ritardo: t + 0.03 + (k + 1) * 0.03, muto: true });
            this.dopo(t, () => {
              this.fendenti.impatto({ x: e.tx, y: 0.9, z: e.tz, dir, colore: '#ff6b4a', peso: 1, critico: true });
              this.burst(e.tx, 1.0, e.tz, '#ff6b4a', 22, 4.5);
            });
          }
          break;
        case 'impatto-scudo':
          this.abilita.urto(e.x, e.z, Math.atan2(e.fx, e.fz), e.color);
          break;
        case 'unico':
          this.skillFx.unique(e);
          break;
        case 'unico-colpo':
          this.skillFx.styleImpact(e.style, e.color, e.x, e.z, e.r);
          break;
        case 'scambio': {
          this.swapT = 0.25;
          const hv = [...this.units.values()].find((v) => v.hero);
          const p = hv?.rig.root.position;
          if (p) this.scambioFx(p.x, p.z);
          break;
        }
        case 'riposo':
          // una dormita: anelli azzurri, scintille che salgono e le "Z" che volano via dal letto
          this.ring(e.x - 1, e.z, 2.4, '#9fe7ff');
          this.burst(e.x - 1, 0.8, e.z, '#bdf2ff', 26, 2.5);
          for (let i = 0; i < 3; i++) setTimeout(() => this.floatText(e.x - 1 + i * 0.3, 1.4 + i * 0.3, e.z, 'Z', 'heal', '#bdf2ff'), i * 260);
          break;
        case 'teletrasporto':
          this.ring(e.x, e.z, 1.6, '#7cf7ff');
          this.burst(e.x, 0.8, e.z, '#7cf7ff', 30, 4);
          this.column(e.x, e.z, '#7cf7ff');
          break;
      }
    }
  }

  /** una particella luminosa dal pool (niente oggetti nuovi oltre al colore) */
  private spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, color: THREE.Color, g = 9) {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({ x, y, z, vx, vy, vz, life: 0, max, size, color, g });
  }

  /**
   * Il dono di un compagno sul bersaglio: ogni potere ha la sua forma. Le scintille d'oro saltano
   * e ricadono, la tela si apre a raggiera, il veleno sale a bolle lente, la brina esplode in
   * schegge e poi nevica, le spore galleggiano, la sabbia zampilla a fontana...
   */
  private petGift(fx: PetFx, sx: number, sz: number, x: number, z: number, r: number, color: string, big: boolean) {
    const c = new THREE.Color(color);
    const white = new THREE.Color('#ffffff');
    const n = Math.round((big ? 1.6 : 1) * (this.lowFx ? 0.5 : 1) * 14);
    const R = Math.random;
    // da lontano (tela, soffio, schegge): una scia di luce dal compagno al bersaglio
    const dx = x - sx;
    const dz = z - sz;
    const far = Math.hypot(dx, dz) > 1.4;
    if (far && (fx === 'tela' || fx === 'aurora' || fx === 'quarzo' || fx === 'fuoco')) {
      for (let i = 0; i < 10; i++) {
        const k = i / 10;
        this.spark(sx + dx * k, 0.55 + Math.sin(k * Math.PI) * 0.3, sz + dz * k, dx * 0.6, 0.2, dz * 0.6, 0.16 + k * 0.12, 0.06, i % 3 ? c : white, 0);
      }
    }
    switch (fx) {
      case 'oro':
      case 'piume':
        // monetine di luce che saltano in alto e ricadono girando
        for (let i = 0; i < n; i++) {
          const a = R() * Math.PI * 2;
          const sp = 0.8 + R() * 1.6;
          this.spark(x, 0.7, z, Math.cos(a) * sp, 2.8 + R() * 2.4, Math.sin(a) * sp, 0.7 + R() * 0.4, 0.05 + R() * 0.04, i % 4 ? c : white, 9);
        }
        this.ring(x, z, r, color);
        break;
      case 'spettro':
      case 'ombra':
        // fiammelle spettrali che salgono a spirale, lente, e un anello che si stringe
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const rr = r * (0.5 + R() * 0.5);
          this.spark(x + Math.cos(a) * rr, 0.2 + R() * 0.4, z + Math.sin(a) * rr, -Math.sin(a) * 1.2 - Math.cos(a) * 0.6, 1 + R() * 1.2, Math.cos(a) * 1.2 - Math.sin(a) * 0.6, 0.8 + R() * 0.4, 0.08 + R() * 0.05, i % 3 ? c : white, -0.8);
        }
        this.ring(x, z, r * 1.2, color);
        break;
      case 'tela':
        // fili di tela a raggiera, che si posano a terra
        for (let s2 = 0; s2 < 8; s2++) {
          const a = (s2 / 8) * Math.PI * 2;
          for (let j = 1; j <= 4; j++) this.spark(x + Math.cos(a) * r * j * 0.25, 0.15 + j * 0.02, z + Math.sin(a) * r * j * 0.25, 0, 0.05, 0, 0.9, 0.04, j % 2 ? white : c, 0);
        }
        this.ring(x, z, r, color);
        break;
      case 'veleno':
      case 'spore':
      case 'muschio':
        // bolle o spore che salgono lente e ondeggiano
        for (let i = 0; i < n; i++) {
          const a = R() * Math.PI * 2;
          const rr = R() * r;
          this.spark(x + Math.cos(a) * rr, 0.3 + R() * 0.5, z + Math.sin(a) * rr, Math.cos(a) * 0.3, 0.6 + R() * 0.9, Math.sin(a) * 0.3, 0.9 + R() * 0.6, 0.07 + R() * 0.06, i % 4 ? c : white, -0.3);
        }
        this.burst(x, 0.6, z, color, 6, 1.2);
        break;
      case 'brina':
      case 'aurora':
      case 'quarzo':
      case 'smeraldo':
        // schegge che schizzano fuori basse e veloci, poi una nevicata che scende piano
        for (let i = 0; i < n; i++) {
          const a = R() * Math.PI * 2;
          const sp = 2 + R() * 3;
          this.spark(x, 0.6, z, Math.cos(a) * sp, 0.6 + R() * 1.4, Math.sin(a) * sp, 0.35 + R() * 0.25, 0.05 + R() * 0.04, i % 3 ? c : white, 6);
        }
        for (let i = 0; i < (n >> 1); i++) this.spark(x + (R() - 0.5) * r * 2, 1.4 + R() * 0.6, z + (R() - 0.5) * r * 2, 0, -0.4, 0, 1 + R() * 0.5, 0.04, white, 0);
        this.ring(x, z, r, color);
        break;
      case 'molla':
        // la molla scatta: due spirali di scintille che si aprono girando, e il clac in cima
        for (let i = 0; i < n * 2; i++) {
          const t = i / (n * 2), a = t * Math.PI * 4 + (i % 2) * Math.PI, q = r * (0.25 + t * 0.6);
          this.spark(x + Math.cos(a) * q, 0.25 + t * 0.9, z + Math.sin(a) * q, -Math.sin(a) * 2.6, 0.7, Math.cos(a) * 2.6, 0.35 + t * 0.3, 0.05 + R() * 0.03, i % 3 ? c : white, 1);
        }
        for (let i = 0; i < 5; i++) this.spark(x, 1.1, z, (R() - 0.5) * 3, 1.6 + R(), (R() - 0.5) * 3, 0.4, 0.06, white, 9);
        this.ring(x, z, r, color);
        break;
      case 'sabbia':
        // la sabbia zampilla a fontana e ricade
        for (let i = 0; i < n * 2; i++) {
          const a = R() * Math.PI * 2;
          const sp = 0.4 + R() * 1.4;
          this.spark(x + Math.cos(a) * 0.2, 0.1, z + Math.sin(a) * 0.2, Math.cos(a) * sp, 3 + R() * 2.5, Math.sin(a) * sp, 0.8 + R() * 0.4, 0.06 + R() * 0.05, i % 5 ? c : white, 9);
        }
        this.ring(x, z, r, color);
        break;
      default:
        // fuoco, fuoco fatuo, braci: lingue di fiamma che salgono e faville
        for (let i = 0; i < n; i++) {
          const a = R() * Math.PI * 2;
          const rr = R() * r * 0.8;
          this.spark(x + Math.cos(a) * rr, 0.2 + R() * 0.3, z + Math.sin(a) * rr, Math.cos(a) * 0.4, 1.6 + R() * 1.8, Math.sin(a) * 0.4, 0.5 + R() * 0.35, 0.09 + R() * 0.06, i % 3 ? c : white, -1.5);
        }
        this.burst(x, 0.7, z, color, 8, 2.2);
        break;
    }
    if (big) this.trauma = Math.min(1, this.trauma + 0.06 * this.shakeMul);
  }

  /**
   * Evoluzione di un compagno. "carica": colonna di luce, cerchio magico a terra e una spirale di
   * scintille che lo avvolge e si stringe (dura quanto la carica). "lampo": l'esplosione bianca,
   * raggi, onda d'urto, una pioggia di scintille del suo potere e una bella scossa.
   */
  private evolution(id: number, x: number, z: number, color: string, phase: 'carica' | 'lampo') {
    const c = new THREE.Color(color);
    const white = new THREE.Color('#ffffff');
    if (phase === 'carica') {
      this.column(x, z, color);
      this.magicCircle(x, z, 1.6, color, EVO_TIME);
      this.ring(x, z, 2, color);
      let t = 0;
      let acc = 0;
      this.tickers.push((dt) => {
        t += dt;
        const v = this.units.get(id);
        const p = v ? v.rig.root.position : null;
        const px = p ? p.x : x;
        const pz = p ? p.z : z;
        const k = Math.min(1, t / EVO_TIME);
        // la spirale si stringe e accelera: anticipazione del lampo
        acc += dt * (this.lowFx ? 30 : 70) * (0.5 + k);
        while (acc >= 1) {
          acc -= 1;
          const a = t * (4 + k * 10) + Math.random() * Math.PI * 2;
          const rr = 1.3 * (1 - k * 0.7);
          this.spark(px + Math.cos(a) * rr, 0.1 + Math.random() * 1.4, pz + Math.sin(a) * rr, -Math.cos(a) * 1.6 - Math.sin(a) * 2, 0.8 + Math.random() * 1.2, -Math.sin(a) * 1.6 + Math.cos(a) * 2, 0.45, 0.05 + Math.random() * 0.04, Math.random() < 0.3 ? white : c, 0);
        }
        this.trauma = Math.min(1, this.trauma + dt * 0.12 * k * this.shakeMul);
        return t < EVO_TIME;
      });
      return;
    }
    evoJust.add(id);
    this.ring(x, z, 3, '#ffffff');
    this.ring(x, z, 2.2, color);
    this.burst(x, 0.8, z, '#ffffff', 30, 5);
    for (let i = 0; i < (this.lowFx ? 40 : 90); i++) {
      const a = Math.random() * Math.PI * 2;
      const el = Math.random() * 1.2;
      const sp = 2.5 + Math.random() * 4;
      this.spark(x, 0.8, z, Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + 1.5, Math.sin(a) * Math.cos(el) * sp, 0.7 + Math.random() * 0.6, 0.06 + Math.random() * 0.06, i % 3 ? c : white, 3);
    }
    const flare = glowSprite(flareTex(), '#ffffff', 3.4, 1);
    flare.position.set(x, 0.9, z);
    this.scene.add(flare);
    const rays: THREE.Sprite[] = [];
    for (let i = 0; i < (this.lowFx ? 6 : 12); i++) {
      const ray = glowSprite(streakTex(), i % 2 ? color : '#fff6e0', 1, 0.9);
      ray.center.set(0.5, 0);
      ray.position.set(x, 0.9, z);
      ray.material.rotation = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      this.scene.add(ray);
      rays.push(ray);
    }
    let t = 0;
    this.tickers.push((dt) => {
      t += dt;
      const k = Math.min(1, t / 0.9);
      flare.scale.setScalar(3.4 * (0.6 + easeOutCubic(k) * 1.2));
      (flare.material as THREE.SpriteMaterial).opacity = 1 - k;
      rays.forEach((ray, i) => {
        ray.scale.set(0.22 * (1 - k), (2.2 + (i % 3) * 0.6) * easeOutCubic(Math.min(1, k * 1.6)), 1);
        (ray.material as THREE.SpriteMaterial).opacity = 0.9 * (1 - k);
      });
      if (k >= 1) {
        for (const o of [flare, ...rays]) {
          o.removeFromParent();
          o.material.dispose();
        }
        return false;
      }
      return true;
    });
    this.trauma = Math.min(1, this.trauma + 0.5 * this.shakeMul);
    this.punch = Math.max(this.punch, 0.06);
  }

  /** Nuvola di fumo del cambio d'eroe: sbuffi grigi che si gonfiano e salgono, con qualche scintilla. */
  /** cambio d'eroe: chi esce si scioglie in schegge che salgono a vite, poca polvere e niente fumo */
  private scambioFx(x: number, z: number) {
    for (let i = 0; i < (this.lowFx ? 10 : 20); i++) {
      const a = i * 0.9, r = 0.25 + (i % 5) * 0.07;
      this.fendenti.scheggia(x + Math.cos(a) * r, 0.2 + i * 0.05, z + Math.sin(a) * r, -Math.sin(a) * 2.2, 3.2, Math.cos(a) * 2.2, 0.16, 0.026, 0.3, i % 3 ? '#fff3c4' : '#ffffff', i * 0.007, 1);
    }
    this.burst(x, 0.12, z, '#b8a890', 8, 2);
    this.trauma = Math.min(1, this.trauma + 0.1);
  }

  // ───────────────────────── parata ─────────────────────────

  private guardOf(id: number) {
    let gv = this.guards.get(id);
    if (!gv) {
      const g = new THREE.Group();
      const col = '#9fd0ff';
      // barriera d'energia curva che scorre, con un secondo strato più stretto e chiaro
      const shell = new THREE.Mesh(guardGeo(), glowMat(energyTex(), col, 0.55, { vertexColors: true }));
      const inner = new THREE.Mesh(guardGeo(0.7, 1.05, 1.3), glowMat(glowTex(), '#e6f4ff', 0.35, { vertexColors: true }));
      shell.position.y = inner.position.y = 0.72;
      // cerchio runico a terra davanti ai piedi e un bagliore al centro della barriera
      const rune = new THREE.Mesh(discGeo(), glowMat(runeTex(), col, 0.5));
      rune.scale.setScalar(0.7);
      rune.position.set(0, 0.03, 0.45);
      const core = glowSprite(flareTex(), '#cfe8ff', 0.9, 0.55);
      core.position.set(0, 0.85, 0.72);
      g.add(shell, inner, rune, core);
      g.userData = { shell, inner, rune, core };
      g.visible = false;
      this.scene.add(g);
      gv = { g, fade: 0, flash: 0, spin: 0 };
      this.guards.set(id, gv);
    }
    return gv;
  }

  private updateGuard(u: Unit, rig: Rig, dt: number) {
    const on = u.guard > 0 && !u.cast && !u.dead;
    if (!on && !this.guards.has(u.id)) return;
    const gv = this.guardOf(u.id);
    // si alza con un piccolo rimbalzo, si abbassa sfumando
    gv.fade = on ? Math.min(1, gv.fade + dt * 9) : Math.max(0, gv.fade - dt * 5);
    gv.flash = Math.max(0, gv.flash - dt * 2.5);
    gv.spin += dt;
    const g = gv.g;
    g.visible = gv.fade > 0.01;
    if (!g.visible) return;
    const p = rig.root.position;
    g.position.set(p.x, 0, p.z);
    g.rotation.y = u.face;
    const k = backOut(gv.fade, 2.2);
    const pulse = 1 + Math.sin(gv.spin * 10) * 0.03;
    g.scale.set(k * pulse, 0.6 + 0.4 * k, k * pulse);
    const { shell, inner, rune, core } = g.userData as Record<string, THREE.Mesh | THREE.Sprite>;
    const bright = gv.fade * (1 + gv.flash * 1.6);
    (shell.material as THREE.MeshBasicMaterial).opacity = 0.5 * bright;
    (inner.material as THREE.MeshBasicMaterial).opacity = 0.25 * bright;
    (rune.material as THREE.MeshBasicMaterial).opacity = 0.45 * gv.fade;
    rune.rotation.z = gv.spin * 1.4;
    (core.material as THREE.SpriteMaterial).opacity = 0.35 * bright;
    core.scale.setScalar(0.7 + gv.flash * 1.2);
    // piccole scintille che salgono lungo la barriera
    if (on && Math.random() < dt * 14) {
      const a = (Math.random() - 0.5) * 1.6 + u.face;
      this.particles.push({ x: p.x + Math.sin(a) * 0.75, y: 0.2 + Math.random() * 0.9, z: p.z + Math.cos(a) * 0.75, vx: 0, vy: 0.9, vz: 0, life: 0, max: 0.45, size: 0.05, color: new THREE.Color('#cfe8ff'), g: 0 });
    }
  }

  /** Il colpo sulla guardia: scintille. La parata perfetta esplode in luce dorata, onda d'urto e camera che sobbalza. */
  private parryFx(id: number, x: number, z: number, fx: number, fz: number, perfect: boolean) {
    const gv = this.guardOf(id);
    gv.flash = 1;
    const hx = x + fx * 0.75;
    const hz = z + fz * 0.75;
    const col = perfect ? '#ffe28a' : '#bfe0ff';
    // scintille che schizzano verso chi ha colpito, a ventaglio
    const c = new THREE.Color(col);
    const n = perfect ? 40 : 14;
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.atan2(fx, fz) + (Math.random() - 0.5) * (perfect ? 2.6 : 1.6);
      const sp = (perfect ? 5 : 3) * (0.4 + Math.random() * 0.8);
      this.particles.push({ x: hx, y: 0.9 + (Math.random() - 0.5) * 0.4, z: hz, vx: Math.sin(a) * sp, vy: 1 + Math.random() * 3, vz: Math.cos(a) * sp, life: 0, max: 0.3 + Math.random() * 0.35, size: 0.04 + Math.random() * 0.05, color: i % 3 ? c : new THREE.Color('#ffffff') });
    }
    const verso = Math.atan2(fx, fz);
    this.fendenti.impatto({ x: hx, y: 0.9, z: hz, dir: verso, colore: col, peso: perfect ? 0.85 : 0.3, critico: perfect });
    // la lama nemica scivola via: due strisciate di metallo di traverso
    for (const k of [-1, 1]) this.fendenti.scheggia(hx, 0.9, hz, fz * k * 5, 1.5, -fx * k * 5, 0.32, 0.03, 0.16, '#ffffff');
    if (perfect) {
      // respinta: un arco d'oro stretto verso chi ha colpito, scariche a terra e una scossa decisa
      this.fendenti.taglia({ x, z, dir: verso, r: 1.7, arco: 2.4, largo: 0.3, senso: 1, incl: 0.55, colore: col, critico: true, peso: 0.8, ritardo: 0.02, durata: 0.07 });
      this.fendenti.scarica(x, z, 1.5, col, 5);
      this.trauma = Math.min(1, this.trauma + 0.35 * this.shakeMul);
      this.punch = Math.max(this.punch, 0.05);
    } else {
      this.trauma = Math.min(1, this.trauma + 0.1 * this.shakeMul);
    }
  }

  private floatText(x: number, y: number, z: number, text: string, kind: string, color?: string) {
    if (this.floaters.length > 40) {
      // si toglie prima un numero di danno: le scritte da leggere (oggetti, avvisi) restano
      const i = Math.max(0, this.floaters.findIndex((f) => f.rise <= 1.2 || f.t > 2));
      const [old] = this.floaters.splice(i, 1);
      old?.el.remove();
    }
    const el = document.createElement('div');
    el.className = `floater ${kind}`;
    el.textContent = text;
    if (color) el.style.color = color;
    this.overlay.appendChild(el);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const slow = kind === 'object';
    // avvisi a parole ("+2 pozioni", il pesce preso…): fermi sullo schermo e leggibili per 3 s
    const info = kind === 'info';
    this.floaters.push({ el, dir: slow || info ? 0 : dir, pop: kind === 'crit' ? 3 : info || slow ? 1.2 : 2, x: slow || info ? x : x + dir * 0.15, y, z, t: 0, max: slow ? 6.5 : info ? Math.max(3, 1.5 + text.length / 14) : 0.8, rise: slow || info ? 1.3 : 1.1 });
  }

  /** particelle delle aure (elitefx.ts) */
  private emitAura = (p: Particle) => {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
  };

  private burst(x: number, y: number, z: number, color: string, n: number, speed: number) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: 1.5 + Math.random() * speed, vz: Math.sin(a) * s, life: 0, max: 0.35 + Math.random() * 0.4, size: 0.06 + Math.random() * 0.07, color: c });
    }
  }

  /** Lampo a stella, alone e schizzi di scintille dove arriva il colpo. */
  /** colori già pronti degli elementi della forgia (niente colori nuovi a ogni scintilla) */
  private elemCols: Record<string, [THREE.Color, THREE.Color, THREE.Color]> = {
    fuoco: [new THREE.Color('#ff6a1a'), new THREE.Color('#ffd166'), new THREE.Color('#ff3a10')],
    ghiaccio: [new THREE.Color('#7cd0ff'), new THREE.Color('#e8fbff'), new THREE.Color('#3a8ae0')],
    fulmine: [new THREE.Color('#ffe14a'), new THREE.Color('#ffffff'), new THREE.Color('#9fe7ff')],
    veleno: [new THREE.Color('#7dff5a'), new THREE.Color('#c8ff9a'), new THREE.Color('#b46aff')],
  };

  /**
   * L'elemento dell'arma forgiata sul bersaglio: lingue di fuoco che salgono, schegge di brina e
   * fiocchi, saette che rimbalzano da un nemico all'altro, bolle e gocce di veleno.
   */
  private elemFx(el: string, x: number, z: number, big: boolean, pts?: [number, number][]) {
    const cols = this.elemCols[el] ?? this.elemCols.fuoco;
    const [c0, c1, c2] = cols;
    const hex = ELEM_GLOW[el] ?? '#ffffff';
    const R = Math.random;
    if (el === 'fulmine' && pts && pts.length > 1) {
      this.bolt(pts, hex);
      return;
    }
    const n = big ? 2 : 1;
    if (el === 'fuoco') {
      this.impact(x, z, hex, big);
      for (let i = 0; i < 10 * n; i++) {
        const a = R() * Math.PI * 2;
        const r = R() * 0.35;
        this.spark(x + Math.cos(a) * r, 0.3 + R() * 0.5, z + Math.sin(a) * r, Math.cos(a) * 0.4, 1.4 + R() * 1.8, Math.sin(a) * 0.4, 0.45 + R() * 0.35, 0.09 + R() * 0.08, i % 3 === 0 ? c1 : i % 3 === 1 ? c0 : c2, -1.6);
      }
      if (big) this.ring(x, z, 1.3, hex);
    } else if (el === 'ghiaccio') {
      this.impact(x, z, hex, big);
      for (let i = 0; i < 9 * n; i++) {
        const a = R() * Math.PI * 2;
        const sp = 2 + R() * 3;
        this.spark(x, 0.7, z, Math.cos(a) * sp, 1 + R() * 2, Math.sin(a) * sp, 0.3 + R() * 0.25, 0.06 + R() * 0.05, i % 2 ? c1 : c0, 8);
      }
      // fiocchi che restano sospesi e scendono piano
      for (let i = 0; i < 6 * n; i++) this.spark(x + (R() - 0.5) * 0.9, 0.6 + R() * 0.9, z + (R() - 0.5) * 0.9, (R() - 0.5) * 0.3, 0.1, (R() - 0.5) * 0.3, 0.8 + R() * 0.5, 0.07, c1, 0.35);
      this.ring(x, z, big ? 1.4 : 0.8, hex);
    } else if (el === 'fulmine') {
      this.impact(x, z, hex, true);
      for (let i = 0; i < 12 * n; i++) {
        const a = R() * Math.PI * 2;
        const sp = 4 + R() * 5;
        this.spark(x, 0.8, z, Math.cos(a) * sp, (R() - 0.3) * 4, Math.sin(a) * sp, 0.12 + R() * 0.12, 0.05 + R() * 0.04, i % 3 ? c0 : c1, 2);
      }
      this.trauma = Math.min(1, this.trauma + 0.05);
    } else {
      this.impact(x, z, hex, big);
      // bolle verdi che salgono gonfiandosi e gocce che cadono
      for (let i = 0; i < 8 * n; i++) {
        const a = R() * Math.PI * 2;
        const r = R() * 0.4;
        this.spark(x + Math.cos(a) * r, 0.4 + R() * 0.4, z + Math.sin(a) * r, Math.cos(a) * 0.2, 0.5 + R() * 0.8, Math.sin(a) * 0.2, 0.6 + R() * 0.5, 0.09 + R() * 0.07, i % 3 === 2 ? c2 : c0, -0.6);
      }
      for (let i = 0; i < 5 * n; i++) this.spark(x + (R() - 0.5) * 0.5, 0.9, z + (R() - 0.5) * 0.5, (R() - 0.5) * 1.2, 1 + R(), (R() - 0.5) * 1.2, 0.5, 0.06, c1, 7);
      if (big) this.ring(x, z, 1.1, hex);
    }
  }

  private impact(x: number, z: number, color: string, big: boolean) {
    // il colpo corre via da chi lo ha dato
    const h = this.solido?.hero;
    const dx = h ? x - h.x : 0, dz = h ? z - h.z : 0;
    const dir = Math.abs(dx) + Math.abs(dz) > 0.2 ? Math.atan2(dx, dz) : Math.random() * 6.28;
    this.fendenti.impatto({ x: x + (Math.random() - 0.5) * 0.2, y: 0.75 + Math.random() * 0.25, z: z + (Math.random() - 0.5) * 0.2, dir, colore: color, peso: big ? 0.8 : 0.35 });
    if (big) this.trauma = Math.min(1, this.trauma + 0.08);
  }

  /** un eroe ferito si piega via da chi lo ha colpito */
  private ferito(x: number, z: number) {
    const w = this.solido;
    if (!w) return;
    let eroe: Unit | null = null, nemico: Unit | null = null, d0 = 0.7, d1 = 9;
    for (const u of w.units) {
      const d = Math.hypot(u.x - x, u.z - z);
      if (u.kind === 'eroe' && d < d0) (d0 = d), (eroe = u);
      else if (u.team === 'mostri' && d < d1) (d1 = d), (nemico = u);
    }
    if (!eroe) return;
    const dx = nemico ? x - nemico.x : -Math.sin(eroe.face), dz = nemico ? z - nemico.z : -Math.cos(eroe.face);
    this.sobbalza(eroe.id, dx, dz, 0.85);
  }

  /** Colonna di energia: fili di luce che scorrono verso l'alto, base che arde, scintille che salgono. */
  private column(x: number, z: number, color: string) {
    const g = new THREE.Group();
    const tex = energyTex();
    const outer = new THREE.Mesh(columnGeo(0.55, 0.8, 4.2), glowMat(tex, color, 0.9, { vertexColors: true }));
    const inner = new THREE.Mesh(columnGeo(0.22, 0.35, 4.6), glowMat(tex, '#ffffff', 0.8, { vertexColors: true }));
    outer.position.y = inner.position.y = 2.1;
    const base = new THREE.Mesh(discGeo(), glowMat(shockTex(), color, 0.9));
    base.position.y = 0.06;
    base.scale.setScalar(1.1);
    g.add(outer, inner, base);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.columns.push({ mesh: g as unknown as THREE.Mesh, t: 0 });
    const c = new THREE.Color(color);
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.2 + Math.random() * 0.6;
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({ x: x + Math.cos(a) * r, y: 0.2 + Math.random() * 1.5, z: z + Math.sin(a) * r, vx: -Math.sin(a) * 1.2, vy: 2.5 + Math.random() * 2.5, vz: Math.cos(a) * 1.2, life: 0, max: 0.6 + Math.random() * 0.5, size: 0.04 + Math.random() * 0.04, color: i % 4 ? c : new THREE.Color('#ffffff'), g: 0 });
    }
  }

  /** Cerchio magico a terra: anelli runici incisi che girano in versi opposti, con un velo di luce. */
  private magicCircle(x: number, z: number, r: number, color: string, max = 0.5) {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(discGeo(), glowMat(runeTex(), color, 0.95));
    const inner = new THREE.Mesh(discGeo(), glowMat(runeTex(), '#ffffff', 0.5));
    inner.scale.setScalar(0.55);
    inner.userData.counter = true;
    const veil = new THREE.Mesh(discGeo(), glowMat(glowTex(), color, 0.35));
    veil.scale.setScalar(0.9);
    inner.position.y = 0.01;
    veil.position.y = -0.005;
    g.add(outer, inner, veil);
    g.position.set(x, 0.07, z);
    g.scale.setScalar(0.01);
    this.scene.add(g);
    this.circles.push({ mesh: g, t: 0, max, r, spin: 2.5 });
  }

  /**
   * Effetti che accompagnano ogni attacco dell'eroe, diversi per arma e per colpo della combo:
   * polvere del passo, scintille dalla mano, cerchi magici, onde dei colpi finali.
   */
  private attackFx(v: UnitView, u: Unit, w: World) {
    const s = w.slotOf(u);
    if (!s) return;
    const el = s.arma?.forge?.el;
    const color = el ? ELEM_GLOW[el] : s.arma?.glow ?? w.dartColor(s.def.id);
    const fx = Math.sin(u.face);
    const fz = Math.cos(u.face);
    const finale = u.combo === 3;
    const dust = (n: number, back: number, sp: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({ x: u.x - fx * back + Math.cos(a) * 0.15, y: 0.06, z: u.z - fz * back + Math.sin(a) * 0.15, vx: -fx * sp + Math.cos(a) * 0.8, vy: 0.4 + Math.random() * 0.6, vz: -fz * sp + Math.sin(a) * 0.8, life: 0, max: 0.35 + Math.random() * 0.2, size: 0.07 + Math.random() * 0.05, color: new THREE.Color('#a89880'), g: 0.8 });
      }
    };
    const hand = () => {
      const p = new THREE.Vector3();
      // bastoni e lance: la luce nasce dalla testa dell'arma, non dalla mano
      if (v.rig.asta && v.rig.tip && v.rig.armR) {
        v.rig.root.updateMatrixWorld(true);
        v.rig.armR.localToWorld(p.copy(v.rig.tip));
      } else (v.rig.armR ?? v.rig.body).getWorldPosition(p);
      return p;
    };
    const m = v.mosse?.[(u.combo || 1) - 1];
    if (s.def.attack === 'mischia') {
      // il piede spinge: polvere dietro
      dust(finale ? 7 : 3, 0.25, finale ? 2.2 : 1.2);
      return;
    }
    // chi tira o incanta: al rilascio un lampo dalla mano, nel verso del colpo, e il rinculo ai piedi
    const magia = s.def.attack !== 'freccia', peso = finale ? 0.75 : 0.3;
    this.lancio = m ? m.contatto * 0.8 : 0;
    if (m) this.tagliDi(m, u.x, u.z, u.face, 2, color, false);
    // il giavellotto parte davvero: la mano resta vuota finché non ne tira fuori un altro
    const asta = s.def.id === 'mira' ? v.rig.asta?.o : null;
    if (asta) {
      this.dopo(this.lancio, () => (asta.visible = false));
      this.dopo(this.lancio + (finale ? 0.45 : 0.3), () => (asta.visible = true));
    }
    this.dopo(this.lancio, () => {
      // la magia sboccia dalla punta del bastone, la freccia dalla corda davanti al petto
      const p = magia ? hand() : new THREE.Vector3(u.x + fx * 0.55, 0.85, u.z + fz * 0.55);
      p.y = Math.max(0.6, p.y);
      this.fendenti.impatto({ x: p.x + fx * 0.15, y: p.y, z: p.z + fz * 0.15, dir: u.face, colore: color, peso: magia ? peso * 0.5 : peso * 0.25, sale: 0 });
      for (let i = 0; i < (finale ? 5 : 2); i++) this.fendenti.scheggia(p.x, p.y, p.z, fx * 4 + (Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.5, fz * 4 + (Math.random() - 0.5) * 2, 0.22, 0.02, 0.18, color);
      dust(finale ? 6 : 1, -0.2, -1);
      if (finale) {
        this.burst(u.x + fx * 0.8, 1, u.z + fz * 0.8, color, 8, 3);
      }
    });
  }
  /** secondi prima che si veda il proiettile appena partito: esce quando la mano lo lascia */
  private lancio = 0;

  /** Onda d'urto a terra: fronte sfrangiato che corre fuori e si dirada, con braci sul bordo. */
  private ring(x: number, z: number, r: number, color: string) {
    this.fendenti.anello(x, z, r, color);
    const c = new THREE.Color(color);
    const n = Math.min(24, Math.round(6 + r * 5));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const sp = r * (1.6 + Math.random() * 0.8);
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({ x: x + Math.cos(a) * 0.3, y: 0.12, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 0.6 + Math.random() * 1.4, vz: Math.sin(a) * sp, life: 0, max: 0.35 + Math.random() * 0.2, size: 0.03 + Math.random() * 0.03, color: c, g: 4 });
    }
  }

  private bolt(pts: [number, number][], color: string) {
    // fulmini veri, con spessore, rami e bagliori (vedi SkillFx.lightning)
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const vertical = Math.abs(bz - az) > 4 && Math.abs(bx - ax) < 1;
      if (vertical) this.skillFx.lightning(new THREE.Vector3(ax + (Math.random() - 0.5) * 1.5, 9, az + (Math.random() - 0.5) * 1.5), new THREE.Vector3(ax, 0, az), color, { width: 0.9, branches: 4, ground: true });
      else this.skillFx.lightning(new THREE.Vector3(ax, 0.75, az), new THREE.Vector3(bx, 0.75, bz), color, { width: 0.75, branches: 2 });
    }
    // lampo e scintille su ogni bersaglio colpito
    for (let i = 1; i < pts.length; i++) {
      // i fulmini dal cielo partono dal bersaglio (primo punto) e salgono
      const sky = Math.abs(pts[i][1] - pts[i - 1][1]) > 4 && Math.abs(pts[i][0] - pts[i - 1][0]) < 1;
      const [px, pz] = sky ? pts[i - 1] : pts[i];
      this.impact(px, pz, color, true);
    }
    this.trauma = Math.min(1, this.trauma + 0.12);
  }

  // ───────────────────────── fotogramma ─────────────────────────

  /** `slow` < 1 durante il fermo-immagine: il mondo quasi si ferma, la camera e i numeri no. */
  /**
   * Dove mettere sul bordo un segno per qualcosa fuori campo: punto sul bordo del riquadro sicuro
   * (lontano dai pannelli dell'HUD) nella direzione della cosa, e l'angolo della freccia.
   * Come per le missioni, un punto lontano si proietta a distanza visibile (oltre il fondo si capovolgeva).
   */
  edgeAt(hx: number, hz: number, x: number, z: number): { x: number; y: number; ang: number } {
    const dx = x - hx, dz = z - hz;
    const d = Math.hypot(dx, dz) || 1;
    const f = Math.min(d, 22) / d;
    this.tmp.set(hx + dx * f, 2, hz + dz * f).project(this.camera);
    const W = this.cssW, H = this.cssH;
    let sx = (this.tmp.x * 0.5 + 0.5) * W;
    let sy = (-this.tmp.y * 0.5 + 0.5) * H;
    if (this.tmp.z > 1) (sx = W - sx), (sy = H - sy);
    const x0 = W * 0.22, x1 = W * 0.78, y0 = H * 0.24, y1 = H * 0.66;
    const cx = W / 2, cy = (y0 + y1) / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const tx = (Math.cos(ang) > 0 ? x1 - cx : x0 - cx) / (Math.cos(ang) || 1e-6);
    const ty = (Math.sin(ang) > 0 ? y1 - cy : y0 - cy) / (Math.sin(ang) || 1e-6);
    const t = Math.min(Math.abs(tx), Math.abs(ty));
    return { x: cx + Math.cos(ang) * t, y: cy + Math.sin(ang) * t, ang };
  }

  /** Punto dello schermo (in pixel CSS) di un punto del mondo; null se fuori campo. */
  screenAt(x: number, y: number, z: number): { x: number; y: number } | null {
    this.tmp.set(x, y, z).project(this.camera);
    if (this.tmp.z > 1 || Math.abs(this.tmp.x) > 1.05 || Math.abs(this.tmp.y) > 1.05) return null;
    const W = this.cssW, H = this.cssH;
    return { x: (this.tmp.x * 0.5 + 0.5) * W, y: (-this.tmp.y * 0.5 + 0.5) * H };
  }

  frame(dt: number, world: World | null, slow = 1) {
    // la tela segue sempre lo schermo: niente bande nere se il browser cambia misura senza avvisare
    const now = performance.now();
    if (now - this.sizeCheck > 500) {
      this.sizeCheck = now;
      const { w, h } = this.screenSize();
      if (w !== this.sizeW || h !== this.sizeH) this.resize();
      else this.readCss();
    }
    const sdt = dt * slow;
    this.time += sdt;
    this.scorriCoda(sdt);
    tempoFiamme.value = this.time;
    this.realTime += dt;
    if (this.mode === 'hub') this.frameHub(sdt);
    else if (world) this.frameGame(sdt, world, dt);
    this.updateFx(sdt);
    if (!this.lookSet) {
      // fuori dal mondo aperto: luce fissa. Nelle case, nelle grotte e nella Torre
      // restano le ombre (stesse luci del mondo aperto = stessi programmi: niente ricompilazioni)
      this.pixel.setLook(null);
      this.sun.castShadow = !!(this.house || this.tower) && !this.lowFx;
      this.sunDir.copy(this.sunDirSet);
    }
    this.lookSet = false;
    this.pixel.render(this.scene, this.camera);
    this.updateFloaters(dt);
  }

  private clearHubLabels() {
    for (const l of this.hubLabels) l.remove();
    this.hubLabels = [];
  }

  private frameHub(dt: number) {
    const t = this.time;
    this.hubRigs.forEach((r, i) => {
      animateRig(r, t + i, false, 9, 9);
      r.root.rotation.y = Math.sin(t * 0.5 + i) * 0.35;
    });
    for (const tr of this.torches) {
      const f = 1 + Math.sin(t * 13 + tr.phase) * 0.12 + Math.sin(t * 7.3 + tr.phase) * 0.08;
      const k = tr.s ?? (tr.flame.userData.s as number | undefined) ?? 1;
      tr.flame.scale.set(f * k, f * 1.1 * k, f * k);
    }
    this.hubFires.forEach((l, i) => (l.intensity = (i < 2 ? 9 : 3) * (1 + Math.sin(t * 11 + i * 2) * 0.12 + Math.sin(t * 5.7 + i) * 0.1)));
    for (const r of this.hubRunes) {
      r.rotation.z = t * 0.08;
      ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(t * 1.3) * 0.08;
    }
    this.hubGlints.forEach((g, i) => {
      const m = g.material as THREE.MeshStandardMaterial;
      // un luccichio che passa sulle monete, una alla volta
      m.emissiveIntensity = 0.6 + Math.max(0, Math.sin(t * 2.2 - i * 0.9)) ** 8 * 2.5;
    });
    this.hubBanners.forEach((b, i) => {
      const p = b.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < p.count; j++) {
        const y = p.getY(j);
        const k = (1.2 - y) / 2.4;
        p.setZ(j, Math.sin(t * 1.6 + y * 2 + i) * 0.08 * k);
      }
      p.needsUpdate = true;
    });
    if (this.hubMotes) {
      const p = this.hubMotes.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < p.count; j++) {
        let y = p.getY(j) + dt * (0.08 + (j % 5) * 0.03);
        if (y > 5) y = 0;
        p.setY(j, y);
        p.setX(j, p.getX(j) + Math.sin(t * 0.7 + j) * dt * 0.05);
      }
      p.needsUpdate = true;
    }
    const aspect = this.camera.aspect;
    // Le tre statue devono stare tutte nell'inquadratura, anche in verticale.
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hHalf = Math.atan(Math.tan(vfov / 2) * aspect);
    const dist = Math.max(6.4, this.hubLargo / Math.tan(hHalf));
    this.camera.position.set(Math.sin(t * 0.1) * 0.4, 1.6 + dist * 0.12, dist);
    this.camera.lookAt(0, aspect < 0.8 ? 0.2 - dist * 0.03 : 0.75, 0);
    this.camera.updateMatrixWorld();
    const W = this.sizeW;
    const H = this.sizeH;
    this.hubRigs.forEach((r, i) => {
      const l = this.hubLabels[i];
      if (!l) return;
      const p = r.root.position;
      this.tmp.set(p.x, p.y + (r.height + 0.35) * r.root.scale.y, p.z).project(this.camera);
      l.style.transform = `translate(${((this.tmp.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-this.tmp.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
    });
    void dt;
  }

  /** inquadratura dei boss: dove si vuole arrivare e dove si è (inquadra.ts) */
  private quadro: Quadro = { k: 1, x: 0, z: 0 };
  private quadroMeta: Quadro = { k: 1, x: 0, z: 0 };
  private quadroT = 0;
  /** Boss sveglio e vicino: la camera si allarga e si sposta quel che serve per vederlo dalla testa ai piedi. */
  private quadroBoss(w: World, real: number, attivo: boolean): Quadro {
    const h = w.hero, q = this.quadro;
    this.quadroT -= real;
    if (this.quadroT <= 0) {
      this.quadroT = 0.15;
      let b: Unit | null = null, bd = 13;
      if (attivo && !h.dead)
        for (const u of w.units) {
          if (!u.boss || u.dead || !u.awake || errante(u.defId)) continue;
          const d = Math.hypot(u.x - h.x, u.z - h.z);
          if (d < bd) (bd = d), (b = u);
        }
      const rig = b && this.units.get(b.id)?.rig;
      if (b && rig) {
        const t = Math.tan((this.camera.fov * Math.PI) / 360), A = this.camera.aspect;
        const D = Math.min(24, Math.max(11.5, 8.6 / (2 * t * A))) * this.zoom;
        const vera = ((rig.root.userData.alta as number | undefined) ??= altezzaVista(rig.root));
        // la punta di una coda lunghissima può uscire: conta il corpo
        const alto = Math.min(rig.height * 1.5, Math.max(rig.height, vera)) * (b.scale || 1) * 1.05;
        const m = this.quadroMeta;
        // si tiene il quadro di prima finché va ancora bene: la camera non insegue ogni passo del boss
        if (m.k === 1 || fuori(m, b.x - h.x, b.z - h.z, alto, b.r * 1.5, D, t, A) > 0.03 || m.k > 1.4) this.quadroMeta = inquadra(b.x - h.x, b.z - h.z, alto, b.r * 1.5, D, t, A);
      } else this.quadroMeta = { k: 1, x: 0, z: 0 };
    }
    const m = this.quadroMeta, f = Math.min(1, real * (m.k > q.k ? 2.6 : 1.3));
    q.k += (m.k - q.k) * f;
    q.x += (m.x - q.x) * f;
    q.z += (m.z - q.z) * f;
    if (m.k === 1 && Math.abs(q.k - 1) + Math.abs(q.x) + Math.abs(q.z) < 0.004) (q.k = 1), (q.x = q.z = 0);
    return q;
  }

  private frameGame(dt: number, w: World, real = dt) {
    const h = w.hero;
    const t = this.time;

    // Camera dall'alto, un po' inclinata; si allontana sugli schermi stretti.
    const cine = this.cine;
    this.entrate.frame(real);
    this.belve.frame(dt);
    this.fxMostri.quieto = this.calm;
    this.fxMostri.frame(dt);
    const follow = cine ? Math.min(1, real * (cine.svelta ?? 2.2)) : Math.min(1, dt * 7);
    // sulla scala della Torre di Guardia la camera segue il corpo che sale, poi la quota della terrazza
    const hc = this.heroClimb;
    // Barrù vicino: la camera guarda un po' verso il gigante e si allarga (render/barru.ts)
    const gf = this.auraFx.camK > this.barruFx.camK ? this.auraFx : this.barruFx;
    const gk = cine || hc ? 0 : gf.camK;
    const gs = gk * gk * (3 - 2 * gk);
    const gdx = gf.camX - h.x;
    const gdz = gf.camZ - h.z;
    // al massimo 3 unità verso di lui: l'eroe resta sempre ben dentro lo schermo
    const gm = gs * Math.min(0.4, 3 / Math.max(0.01, Math.hypot(gdx, gdz)));
    const bq = this.quadroBoss(w, real, !cine && !hc && gk < 0.05);
    this.camTarget.x += ((cine ? cine.x : hc ? hc.x : h.x + gdx * gm + bq.x + this.rideX) - this.camTarget.x) * follow;
    this.camTarget.z += ((cine ? cine.z : hc ? hc.z : h.z + gdz * gm + bq.z + this.rideZ) - this.camTarget.z) * follow;
    // in sella la camera guarda un po' avanti, dove si sta andando (morbida: niente frustate nelle curve)
    this.rideK += ((cine ? 0 : this.cavalli.alto(h.id)) - this.rideK) * Math.min(1, real * 2.6);
    const ahead = this.rideK * (h.moving ? 1.7 : 0);
    this.rideX += (Math.sin(h.face) * ahead - this.rideX) * Math.min(1, real * 2.2);
    this.rideZ += (Math.cos(h.face) * ahead - this.rideZ) * Math.min(1, real * 2.2);
    const wantElev = cine ? 0 : hc ? hc.y : unitHeight(w.d, h.x, h.z);
    this.camElev += (wantElev - this.camElev) * Math.min(1, real * (hc ? 10 : 5));
    if (Math.abs(wantElev - this.camElev) < 0.001) this.camElev = wantElev;
    const ce = this.camElev;
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hHalf = Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    // panchina: la camera indietreggia e si abbassa piano (ease in-out), guardando il paesaggio
    this.panoK += (this.panorama - this.panoK) * Math.min(1, real * (this.panorama > this.panoK ? 0.45 : 1.6));
    const pk = this.panoK * this.panoK * (3 - 2 * this.panoK);
    const distance = Math.min(24, Math.max(11.5, 8.6 / (2 * Math.tan(hHalf)))) * this.zoom * (1 - this.punch) * (1 + pk * 0.85) * (cine ? cine.zoom : 1) * this.entrate.zoom * (1 + gs * 0.42) * (cine ? 1 : bq.k) * (1 + (this.barche?.camK ?? 0) * 0.3) * (1 + this.rideK * 0.1);
    const elev = ((55 - pk * 24 - this.entrate.basso * 15) * Math.PI) / 180;
    // scossa da sinusoidi sommate (non rumore casuale, che ronza): più dolce, sempre leggibile
    const shake = this.trauma * this.trauma * 0.45 * (this.calm ? 0.25 : 1) * this.shakeMul;
    const st = this.time * 34;
    const kx = this.calm ? 0 : this.kick.x;
    const kz = this.calm ? 0 : this.kick.y;
    // la camera si muove a passi di un pixel della grafica a bassa risoluzione: così bordi sottili,
    // recinti e fili d'erba non tremolano mentre cammini (a ogni mezzo pixel cambiavano forma)
    const px = (2 * distance * Math.tan(vfov / 2)) / Math.max(1, this.pixel.height);
    const ctx = Math.round((this.camTarget.x + kx + Math.sin(this.panoDir) * pk * 7) / px) * px;
    const pz = px / Math.sin(elev);
    const ctz = Math.round((this.camTarget.z + kz + Math.cos(this.panoDir) * pk * 7) / pz) * pz;
    this.camera.position.set(
      ctx + (Math.sin(st * 1.7) * 0.6 + Math.sin(st * 3.1) * 0.4) * shake * 0.5,
      ce + Math.sin(elev) * distance + (Math.sin(st * 2.3) * 0.6 + Math.sin(st * 4.3) * 0.4) * shake * 0.5,
      ctz + Math.cos(elev) * distance + Math.sin(st * 1.3) * shake * 0.25,
    );
    this.camera.lookAt(ctx, 0.5 + ce, ctz);
    const sc = this.entrate.ora;
    if (this.ow) {
      // niente alberi davanti a chi entra in scena: si abbassano, e ricrescono quando si torna a giocare
      const k = easeInOutSine(Math.min(1, this.entrate.basso * 1.25));
      if (sc) this.scenaQui = { x0: Math.min(h.x, sc.x) - 3, x1: Math.max(h.x, sc.x) + 3, z0: Math.min(h.z, sc.z) - 0.6, z1: Math.max(h.z, sc.z) + 4.6, k };
      // con gli alberi giù (e poi tornati su) si ridisegna anche la loro ombra, una volta sola
      // via anche l'ombra dipinta sul prato sotto gli alberi nascosti
      if (this.scenaQui) SVELA.zona.value.set(this.scenaQui.x0, this.scenaQui.z0, this.scenaQui.x1, this.scenaQui.z1);
      SVELA.k.value = k;
      const giu = k > 0.98 ? 1 : k > 0 ? this.alberiGiu : 0;
      if (giu !== this.alberiGiu) {
        this.alberiGiu = giu;
        this.shadowDirty = true;
      }
      this.ow.natura.sgombra(k > 0 && this.scenaQui ? { ...this.scenaQui, k } : (this.scenaQui = null));
      this.ow.natura.tick(this.camera, h.x, h.z);
    }
    // scossa, spinta e zoom si smorzano col tempo vero, anche durante il fermo-immagine
    this.trauma = Math.max(0, this.trauma - real * 1.6);
    this.kick.multiplyScalar(Math.exp(-real * 14));
    this.punch *= Math.exp(-real * 10);

    // Luci che seguono l'eroe
    // l'ombra del sole segue l'eroe a passi di un texel della mappa d'ombra: se scivola di
    // frazioni di texel i bordi delle ombre tremolano mentre cammini
    // Le ombre vengono solo da cose ferme (case, alberi, rocce): la mappa d'ombra si ridisegna
    // quando il riquadro si sposta di un passo grosso (~4 unità, sempre un numero intero di
    // texel) o quando il sole cambia posizione, non a ogni fotogramma.
    const snap = this.sunSnap.set(h.x, 0, h.z).applyMatrix4(this.sunInv);
    const tex = (this.sun.shadow.camera.right - this.sun.shadow.camera.left) / this.sun.shadow.mapSize.x;
    const step = Math.max(1, Math.round(4 / tex)) * tex;
    snap.x = Math.round(snap.x / step) * step;
    snap.y = Math.round(snap.y / step) * step;
    // anche lungo il raggio del sole (basta un passo più largo: sposta solo la profondità). Lasciata libera
    // cambiava a ogni metro, e camminando la mappa d'ombra si ridisegnava a ogni fotogramma
    snap.z = Math.round(snap.z / (step * 3)) * step * 3;
    snap.applyMatrix4(this.sunRot);
    this.shadowAge += real;
    if (this.sun.castShadow && ((this.shadowAge > 6 && !this.house && !this.tower) || !this.sun.target.position.equals(snap) || this.shadowDirty)) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowAge = 0;
      this.shadowDirty = false;
    }
    this.sun.target.position.copy(snap);
    this.sun.position.copy(snap).addScaledVector(this.sunDir, 40);
    this.heroLight.position.set(h.x, 2.4 + ce, h.z + 0.4);
    // Le luci delle torce restano attaccate alla loro torcia e si accendono e spengono
    // piano: prima saltavano da una torcia all'altra e il terreno lampeggiava.
    const want = this.torches
      .map((tr) => ({ tr, d: (tr.x - h.x) ** 2 + (tr.z - h.z) ** 2 }))
      .filter((a) => a.d < 300)
      .sort((a, b) => a.d - b.d)
      .slice(0, TORCH_LIGHTS)
      .map((a) => a.tr);
    for (const tl of this.torchSlots) {
      const keep = tl.tr && want.includes(tl.tr);
      tl.fade = Math.max(0, Math.min(1, tl.fade + (keep ? dt : -dt) * 2.5));
      if (!keep && tl.fade <= 0) tl.tr = null;
    }
    for (const tr of want) {
      if (this.torchSlots.some((tl) => tl.tr === tr)) continue;
      const free = this.torchSlots.find((tl) => !tl.tr);
      if (free) free.tr = tr;
    }
    this.torchLights.forEach((l, i) => {
      const tl = this.torchSlots[i];
      if (!tl.tr) {
        l.intensity = 0;
        return;
      }
      const d = Math.sqrt((tl.tr.x - h.x) ** 2 + (tl.tr.z - h.z) ** 2);
      // sfuma anche con la distanza, così nessuna luce si accende di colpo
      const far = 1 - Math.min(1, Math.max(0, (d - 11) / 6));
      l.position.set(tl.tr.x, 1.4, tl.tr.z);
      // di notte più calde e più forti: spiccano sul blu
      l.color.copy((tl.tr.flame.material as THREE.MeshBasicMaterial).color).lerp(this.torchWarm, 0.35 + 0.3 * this.night);
      l.intensity = 7 * (1 + this.night * 2.3) * tl.fade * far * (1 + Math.sin(t * 13 + tl.tr.phase) * 0.08 + Math.sin(t * 7.7 + tl.tr.phase) * 0.06);
    });
    for (const tr of this.torches) {
      const f = 1 + Math.sin(t * 13 + tr.phase) * 0.14 + Math.sin(t * 7.3 + tr.phase) * 0.1;
      const k = tr.s ?? (tr.flame.userData.s as number | undefined) ?? 1;
      tr.flame.scale.set(f * k, f * 1.15 * k, f * k);
      if (Math.abs(tr.x - this.camTarget.x) < 30 && Math.abs(tr.z - this.camTarget.z) < 26) tr.flame.updateMatrixWorld();
    }

    // Scale: cerchio runico, con particelle che salgono quando è aperto
    if (this.portal) {
      this.portal.update(t, dt, w.stairsOpen);
      const near = Math.abs(this.stairs.position.x - h.x) < 14 && Math.abs(this.stairs.position.z - h.z) < 12;
      if (near && w.stairsOpen && Math.random() < 0.5 + this.portal.power) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.4 + Math.random() * 1.3;
        this.particles.push({ x: this.stairs.position.x + Math.cos(a) * r, y: 0.1, z: this.stairs.position.z + Math.sin(a) * r, vx: 0, vy: 0.8 + Math.random() * 0.8, vz: 0, life: 0, max: 1 + Math.random() * 0.6, size: 0.05 + Math.random() * 0.04, color: new THREE.Color(Math.random() < 0.7 ? '#7cf7ff' : '#ffffff'), g: -0.8 });
      }
    }

    // Unità
    const seen = new Set<number>();
    let speso = 0;
    for (const u of w.units) {
      if (u.dead) continue;
      seen.add(u.id);
      let v = this.units.get(u.id);
      // le unità lontane (fuori dallo schermo con ampio margine) non hanno un modello:
      // lo si crea quando si avvicinano e lo si toglie quando escono, senza animazione di morte
      const dx = Math.abs(u.x - this.camTarget.x);
      const dz = Math.abs(u.z - this.camTarget.z);
      if (u.kind !== 'eroe' && (v ? dx > 30 || dz > 26 : dx > 27 || dz > 23)) {
        if (v) {
          this.riponi(v, u);
          this.dropExtras(v);
          this.units.delete(u.id);
        }
        continue;
      }
      // compagno con un collare o una bandana nuovi: il modello si rifà
      let reborn = false;
      if (v && u.kind === 'compagno' && v.petKey !== petKeyOf(u)) {
        this.disposeRig(v.rig);
        this.dropExtras(v);
        this.units.delete(u.id);
        v = undefined;
        reborn = evoJust.has(u.id);
      }
      if (v && u.kind === 'eroe') {
        const s = w.slotOf(u);
        if (s && (v.heroId !== s.def.id || v.heroSkin !== s.skin)) {
          this.disposeRig(v.rig);
          this.dropExtras(v);
          this.units.delete(u.id);
          v = undefined;
        }
      }
      if (!v) {
        // un branco che si avvicina si costruisce un modello alla volta: tutti insieme bloccavano il gioco
        if (u.kind !== 'eroe' && !reborn && speso > MS_MODELLI) continue;
        const da = performance.now();
        v = this.makeUnitView(u, w);
        speso += performance.now() - da;
        // la forma evoluta non sale dal pavimento: compare al posto della vecchia, nel lampo
        if (reborn) v.born = 1;
        this.units.set(u.id, v);
      }
      this.syncUnit(v, u, dt, w);
    }
    for (const [id, v] of this.units) {
      if (seen.has(id)) continue;
      this.units.delete(id);
      this.dropExtras(v);
      if (v.petKey !== undefined) {
        // il compagno cambiato o mandato a casa sparisce in uno sbuffo
        this.poofs.push({ rig: v.rig, t: 0, s: v.rig.root.scale.x });
        continue;
      }
      const caduto = v.hero && w.team.some((t) => t.def.id === v.heroId && !t.alive);
      if (v.hero && this.swapT > 0 && !caduto) {
        // cambio d'eroe: chi esce sparisce nel fumo invece di cadere
        this.poofs.push({ rig: v.rig, t: 0, s: v.rig.root.scale.x });
        continue;
      }
      v.rig.root.rotation.order = 'YXZ';
      // Barrù non vola via: barcolla, cade in ginocchio e crolla in avanti (render/barru.ts)
      if (isBarruRig(v.rig)) {
        (diChi(v.rig) === BARRU ? this.barruFx : this.auraFx).die(v.rig);
        continue;
      }
      // vola via nella direzione dell'ultimo colpo, più lontano se era un colpo finale
      const lh = this.lastHit.get(id);
      this.lastHit.delete(id);
      const hx = v.rig.root.position.x - w.hero.x;
      const hz = v.rig.root.position.z - w.hero.z;
      const hl = Math.hypot(hx, hz) || 1;
      const dx = lh ? lh.dx : hx / hl;
      const dz = lh ? lh.dz : hz / hl;
      const pw = lh ? lh.power : 1;
      const heavy = v.rig.height > 2.2 || v.rig.root.scale.x > 1.3;
      const sp = heavy ? 1 : 3 + pw * 1.6;
      if (v.hero) {
        this.dying.push({ rig: v.rig, t: 0, vx: dx * 4, vz: dz * 4, spin: 0, lift: 0, eroe: true });
        continue;
      }
      this.dying.push({ rig: v.rig, t: 0, def: v.belva, boss: v.capo, attesa: v.attesa, vx: dx * sp, vz: dz * sp, spin: (Math.random() < 0.5 ? -1 : 1) * (heavy ? 0 : 4 + pw * 3), lift: heavy ? 0 : 0.35 + pw * 0.2 });
    }
    this.preparaSquadra(w);
    for (const v of this.units.values()) this.barre.metti(v.bar, v.blob);
    this.barre.scrivi(this.camera);
    // cambio d'eroe: chi esce gira su sé stesso, si rimpicciolisce e sparisce nel fumo
    this.swapT = Math.max(0, this.swapT - dt);
    for (const p of this.poofs) {
      p.t += dt;
      const k = Math.min(1, p.t / 0.28);
      p.rig.root.scale.setScalar(Math.max(0.001, p.s * (1 - easeInQuad(k)) * (1 + Math.sin(k * Math.PI) * 0.15)));
      p.rig.root.rotation.y += dt * 18;
      p.rig.root.position.y = Math.sin(k * Math.PI) * 0.3;
    }
    this.poofs = this.poofs.filter((p) => {
      if (p.t < 0.28) return true;
      this.disposeRig(p.rig);
      return false;
    });
    // morte: crolla all'indietro (chi vola precipita), poi sprofonda nel pavimento
    for (const d of this.dying) {
      // il colpo mortale deve ancora arrivare: resta in piedi fino al contatto
      if (d.attesa && d.attesa > 0) {
        d.attesa -= dt;
        continue;
      }
      d.t += dt;
      const r = d.rig;
      if (d.eroe) {
        this.eroeCade(d, dt);
        continue;
      }
      if (this.belve.muore(d, dt)) continue;
      // lanciato via: rallenta strisciando a terra, con un balzo e una giravolta
      const fly = Math.max(0, 1 - d.t / 0.45);
      r.root.position.x += d.vx * dt * fly;
      r.root.position.z += d.vz * dt * fly;
      if (d.t < 0.4) r.root.position.y = Math.sin((d.t / 0.4) * Math.PI) * d.lift;
      r.root.rotation.y += d.spin * dt * fly;
      if (d.t < 0.45 && Math.random() < 0.5) this.particles.push({ x: r.root.position.x, y: 0.1, z: r.root.position.z, vx: (Math.random() - 0.5) * 0.8, vy: 0.6 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.8, life: 0, max: 0.45, size: 0.07 + Math.random() * 0.05, color: new THREE.Color('#a89880'), g: 1.5 });
      // cade accelerando (gravità), sbatte a terra e rimbalza appena
      const fall = Math.min(1, d.t / 0.35);
      const bounce = d.t > 0.35 && d.t < 0.53 ? Math.sin(((d.t - 0.35) / 0.18) * Math.PI) * 0.1 : 0;
      const ease = easeInQuad(fall) - bounce;
      if (r.hover > 0) r.body.position.y = Math.max(0.1, r.hover * (1 - ease));
      r.root.rotation.x = -ease * (r.kind === 'umano' || r.kind === 'fantasma' ? 1.45 : 0.4);
      r.root.rotation.z = r.kind === 'quadrupede' || r.kind === 'ragno' ? ease * 2.6 : 0;
      if (r.legL) r.legL.rotation.x = ease * 0.5;
      if (r.armL) r.armL.rotation.x = -ease * 1.8;
      if (r.armR) r.armR.rotation.x = -ease * 1.5;
      if (d.t > 0.45) r.root.position.y -= dt * 1.2;
      if (d.t > 0.6) r.root.scale.setScalar(Math.max(0.001, r.root.scale.x * (1 - dt * 6)));
    }
    this.dying = this.dying.filter((d) => {
      if (d.t < (d.eroe ? 1.7 : d.def ? this.belve.durataMorte(d) : 0.85)) return true;
      this.disposeRig(d.rig);
      return false;
    });

    // Anello sotto l'eroe
    const slot = w.team[w.active];
    this.heroRing.visible = this.heroArrow.visible = !h.dead && !h.nave;
    this.heroRing.position.set(h.x, 0.04, h.z);
    (this.heroRing.material as THREE.MeshBasicMaterial).color.set(RARITY_COLOR[slot.def.rarity]);
    this.heroRing.scale.setScalar(h.scale * (1 + this.rideK * 0.35));
    this.heroArrow.position.set(h.x + Math.sin(h.face) * (0.8 + this.rideK * 0.75) * h.scale, 0.06, h.z + Math.cos(h.face) * (0.8 + this.rideK * 0.75) * h.scale);
    this.heroArrow.rotation.set(Math.PI / 2, 0, -h.face + Math.PI);
    this.heroArrow.rotation.order = 'YXZ';
    this.heroArrow.rotation.set(-Math.PI / 2, h.face, 0);

    this.syncProjectiles(w.projectiles, dt);
    this.syncZones(w.zones);
    this.syncPickups(w.pickups);
    this.syncProps(w, dt);
    this.barruFx.frame(dt, w.units, this.camTarget.x, this.camTarget.z);
    this.auraFx.frame(dt, w.units, this.camTarget.x, this.camTarget.z);
    this.solido = w;
    this.cavalli.frame(dt, w.units, this.camTarget.x, this.camTarget.z);
    this.carView.frame(dt, w.open ? w.car : null, this.camTarget.x, this.camTarget.z, this.camera.quaternion);
    if (this.ow) this.frameWorld(dt, w);
    this.seasonFx.frame(this.scene, this.ow?.group ?? null, this.owData, dt, w.hero.x, w.hero.z, this.time, this.night, this.chiCammina(w), this.lowFx);
    this.festaFx.frame(this.scene, this.ow?.group ?? null, this.owData, dt, w.hero.x, w.hero.z, this.time, this.night, this.camera);
    if (this.house) this.frameHouse(dt);
    if (this.descent) this.updateDescent(dt, w);
    if (this.arrival) this.updateArrival(dt, w);
  }

  /** Un eroe a terra: il colpo lo raddrizza, le ginocchia cedono, crolla di fianco e resta lì un momento. */
  private eroeCade(d: { rig: Rig; t: number; vx: number; vz: number }, dt: number) {
    const r = d.rig, t = d.t, p = (a: number, b: number) => easeInOutSine(Math.min(1, Math.max(0, (t - a) / (b - a))));
    const colpo = Math.sin(Math.min(1, t / 0.22) * Math.PI), gin = p(0.16, 0.42), giu = easeInQuad(Math.min(1, Math.max(0, (t - 0.46) / 0.26)));
    const rim = t > 0.72 && t < 0.9 ? Math.sin(((t - 0.72) / 0.18) * Math.PI) * 0.08 : 0;
    const f = Math.max(0, 1 - t / 0.3);
    r.root.position.x += d.vx * f * dt;
    r.root.position.z += d.vz * f * dt;
    const gamba = (r.legL?.position.y ?? 0.35) * r.body.scale.y;
    r.body.position.y = -gamba * 0.62 * gin * (1 - giu * 0.45) + rim;
    r.body.rotation.set(-0.35 * colpo + 0.3 * gin * (1 - giu), 0.5 * giu, 1.5 * giu - rim);
    r.legL?.rotation.set(1.35 * gin, 0, 0);
    r.legR?.rotation.set(1.1 * gin - 0.5 * giu, 0, 0);
    r.armL?.rotation.set(-1.3 * colpo + 0.35 * gin - 0.9 * giu, 0, -0.5 * colpo);
    r.armR?.rotation.set(-1.6 * colpo + 0.3 * gin - 1.6 * giu, 0, 0.6 * colpo + 0.3 * giu);
    if (r.head) r.head.rotation.x = -0.4 * colpo + 0.55 * gin * (1 - giu);
    if (t > 1.4) r.root.scale.multiplyScalar(Math.exp(-dt * 7));
  }

  // ───────────────────────── passaggio di piano ─────────────────────────

  /** Durata della discesa: alla fine lo schermo è nero e si cambia piano. */
  static readonly DESCENT = 1.6;

  startDescent() {
    this.descent = { t: 0, spin: 0 };
    this.arrival = null;
    const { x, z } = this.stairs.position;
    this.ring(x, z, 2.4, '#7cf7ff');
    this.burst(x, 0.3, z, '#7cf7ff', 30, 3);
  }

  startArrival() {
    this.arrival = { t: 0 };
    this.descent = null;
    this.zoom = 0.8;
  }

  private heroRig(w: World): Rig | null {
    return this.units.get(w.hero.id)?.rig ?? null;
  }

  private glowRig(rig: Rig, k: number, color: string) {
    for (const m of rig.mats) {
      m.emissive.set(color);
      m.emissiveIntensity = k;
    }
  }

  private updateDescent(dt: number, w: World) {
    const d = this.descent!;
    d.t += dt;
    const T = GameView.DESCENT;
    const k = Math.min(1, d.t / T);
    const { x: sx, z: sz } = this.stairs.position;
    if (this.portal) this.portal.power = Math.min(1, k * 1.3);
    // la camera scende verso il cerchio
    this.zoom = 1 - 0.32 * (k * k * (3 - 2 * k));
    this.camTarget.x += (sx - this.camTarget.x) * Math.min(1, dt * 4);
    this.camTarget.z += (sz - this.camTarget.z) * Math.min(1, dt * 4);
    const rig = this.heroRig(w);
    if (rig) {
      // 1) l'eroe scivola al centro, 2) si solleva girando, 3) si dissolve in luce
      const slide = Math.min(1, d.t / 0.35);
      const e = slide * slide * (3 - 2 * slide);
      const hx = w.hero.x + (sx - w.hero.x) * e;
      const hz = w.hero.z + (sz - w.hero.z) * e;
      const lift = Math.max(0, (d.t - 0.3) / (T - 0.45));
      const le = Math.min(1, lift);
      rig.root.position.set(hx, le * le * 1.6, hz);
      d.spin += dt * (2 + le * 26);
      rig.root.rotation.y += d.spin;
      const shrink = d.t > T - 0.45 ? Math.max(0.001, 1 - (d.t - (T - 0.45)) / 0.3) : 1;
      rig.root.scale.set(w.hero.scale * shrink * (1 - le * 0.25), w.hero.scale * (shrink + le * 0.6 * shrink), w.hero.scale * shrink * (1 - le * 0.25));
      this.glowRig(rig, le * 1.4, '#bff9ff');
      this.heroRing.visible = this.heroArrow.visible = false;
      // particelle risucchiate a spirale verso l'eroe
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 1.6 + Math.random() * 0.8;
        const px = sx + Math.cos(a) * r;
        const pz = sz + Math.sin(a) * r;
        const sp = 2.5 + le * 4;
        this.particles.push({ x: px, y: 0.15, z: pz, vx: (sx - px) * sp * 0.6 - Math.sin(a) * 2, vy: 1.4 + le * 4, vz: (sz - pz) * sp * 0.6 + Math.cos(a) * 2, life: 0, max: 0.45, size: 0.05 + Math.random() * 0.05, color: new THREE.Color(Math.random() < 0.5 ? '#7cf7ff' : '#e6fdff'), g: -2 });
      }
      // raggi dai cristalli verso l'eroe, sempre più frequenti
      if (this.portal && Math.random() < le * 0.6) {
        const pts = this.portal.crystalPoints();
        const c = pts[Math.floor(Math.random() * pts.length)];
        this.bolt([[c.x, c.z], [hx, hz]], '#bff9ff');
      }
    }
    // colpo finale: anello e lampo quando l'eroe sparisce
    if (d.t - dt < T - 0.2 && d.t >= T - 0.2) {
      this.ring(sx, sz, 4, '#e6fdff');
      this.burst(sx, 1.4, sz, '#bff9ff', 60, 6);
      this.trauma = Math.min(1, this.trauma + 0.35);
    }
  }

  private updateArrival(dt: number, w: World) {
    const a = this.arrival!;
    a.t += dt;
    const h = w.hero;
    this.zoom += (1 - this.zoom) * Math.min(1, dt * 2.2);
    // colonna di luce che cade dal soffitto sull'eroe
    if (a.t - dt <= 0) {
      this.column(h.x, h.z, '#bff9ff');
      this.ring(h.x, h.z, 3, '#7cf7ff');
    }
    if (a.t - dt < 0.22 && a.t >= 0.22) {
      this.burst(h.x, 0.4, h.z, '#7cf7ff', 50, 5);
      this.ring(h.x, h.z, 2, '#ffffff');
      this.trauma = Math.min(1, this.trauma + 0.3);
    }
    const rig = this.heroRig(w);
    if (rig) {
      // l'eroe si materializza: prima una scintilla, poi cresce con un rimbalzo
      const k = Math.min(1, Math.max(0, (a.t - 0.15) / 0.45));
      const over = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 : 1;
      rig.root.scale.setScalar(Math.max(0.001, h.scale * k * over));
      rig.root.position.y = (1 - k) * 0.8;
      this.glowRig(rig, (1 - Math.min(1, a.t / 1)) * 1.4, '#bff9ff');
      if (a.t < 0.6 && Math.random() < 0.8) {
        const ang = Math.random() * Math.PI * 2;
        this.particles.push({ x: h.x + Math.cos(ang) * 0.9, y: 2 + Math.random(), z: h.z + Math.sin(ang) * 0.9, vx: -Math.cos(ang) * 1.5, vy: -3, vz: -Math.sin(ang) * 1.5, life: 0, max: 0.5, size: 0.06, color: new THREE.Color('#e6fdff'), g: 0 });
      }
    }
    if (a.t > 1.1) {
      this.arrival = null;
      this.zoom = 1;
      if (rig) {
        rig.root.position.y = 0;
        for (const m of rig.mats) {
          m.emissive.copy(m.userData.baseEmissive as THREE.Color);
          m.emissiveIntensity = m.userData.baseEI as number;
        }
      }
    }
  }

  private syncProps(w: World, dt: number) {
    // oggetti tolti dal mondo (eventi finiti): via anche dalla scena
    if (this.props.size > w.props.length) {
      const live = new Set(w.props.map((p) => p.id));
      for (const [id, v] of this.props)
        if (!live.has(id)) {
          disposeTree(v.root);
          this.props.delete(id);
        }
    }
    let nuovi = 0;
    for (const p of w.props) {
      let v = this.props.get(p.id);
      if (!v) {
        // chi è lontano si costruisce quando ci si avvicina, ben prima che entri nello schermo
        const lx = Math.abs(p.x - this.camTarget.x), lz = Math.abs(p.z - this.camTarget.z);
        if (w.open && (lx > 40 || lz > 36 || ((lx > 30 || lz > 26) && nuovi >= 1))) continue;
        nuovi++;
        v = buildProp(p);
        // in cima alla Torre di Guardia (panchine e varco della scala): in quota
        v.root.position.y += propHeight(w.d, p.x, p.z);
        v.used = p.used && p.kind !== 'vaso' && p.kind !== 'barile';
        if ((p.kind === 'vaso' || p.kind === 'barile') && p.used) v.root.visible = false;
        // fermi come il resto del mondo: niente vertici che tremano mentre la camera scorre
        v.root.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
          if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.userData.steady = true;
        });
        this.props.set(p.id, v);
        this.scene.add(v.root);
      }
      // solo gli oggetti vicini si animano e fanno particelle; si vedono sempre
      // (spegnerli a distanza li faceva apparire e sparire ai bordi dello schermo)
      const near = Math.abs(p.x - w.hero.x) < 14 && Math.abs(p.z - w.hero.z) < 12;
      // ben oltre il bordo dello schermo si nascondono: la mappa è grande e disegnarli tutti costa
      const far = Math.abs(p.x - this.camTarget.x) > 30 || Math.abs(p.z - this.camTarget.z) > 26;
      const intero = !(v.broken !== undefined && v.broken > 1.2);
      if (v.root.visible !== intero) this.shadowDirty = true; // via anche la sua ombra
      v.root.visible = intero;
      // lontani escono proprio dalla scena: nascosti costavano lo stesso a ogni fotogramma
      this.inScene(v.root, !far);
      // il baule si riempie di nuovo col tempo: il coperchio torna giù
      if (p.kind === 'scrigno') v.used = p.used;
      if (!near) continue;
      animateProp(v, this.time, dt);
      if (v.mist && !v.used && Math.random() < (p.kind === 'scrigno' ? 0.15 : 0.35)) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.6;
        const base = p.kind === 'braciere' ? 1.2 : p.kind === 'calderone' ? 0.95 : p.kind === 'portale' ? 0.3 + Math.random() * 1.6 : 0.3;
        this.particles.push({ x: p.x + Math.cos(a) * r, y: base, z: p.z + Math.sin(a) * r, vx: (Math.random() - 0.5) * 0.3, vy: 0.9 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.3, life: 0, max: 0.7 + Math.random() * 0.6, size: 0.07 + Math.random() * 0.06, color: new THREE.Color(v.mist), g: -0.6 });
      }
    }
  }

  private tmpV = new THREE.Vector3();

  private makeUnitView(u: Unit, w: World): UnitView {
    let rig: Rig;
    if (u.kind === 'eroe') {
      const s = w.slotOf(u);
      rig = this.riserva.prendi(chiaveEroe(s), () => modelloEroe(s));
    } else if (u.kind === 'evocato') rig = buildSummon(u.defId);
    else if (u.kind === 'compagno' && u.pet) rig = buildPet(u.pet.sp, u.pet.acc, !!u.pet.evo);
    else {
      const pronto = u.elite || u.boss ? undefined : this.scorta.get(u.defId)?.pop();
      if (pronto) {
        this.scorte--;
        pronto.root.rotation.set(0, u.face, 0);
        pronto.root.visible = true;
      }
      rig = pronto ?? mostro(ENEMY_BY_ID[u.defId]);
    }
    rig.root.position.set(u.x, 0, u.z);
    rig.root.traverse((o) => {
      // niente ombra vera: sotto i personaggi c'è già la macchia scura (due ombre si vedrebbero doppie)
      if ((o as THREE.Mesh).isMesh) o.castShadow = false;
    });
    this.scene.add(rig.root);
    const v: UnitView = { rig, tint: '', face: u.face, born: u.kind === 'eroe' ? 1 : 0, hero: u.kind === 'eroe' };
    if (this.belve.sua(u)) (v.belva = u.defId), (v.capo = !!u.boss);
    if (u.kind === 'eroe') {
      const s = w.slotOf(u);
      v.heroId = s?.def.id;
      v.heroSkin = s?.skin;
      const d = s && heroById(s.def.id);
      v.mosse = d ? mosseDi(d.id, d.weapon, s.arma?.look) : null;
      rig.recitaColpi = !!v.mosse;
    }
    if (u.kind === 'compagno') v.petKey = petKeyOf(u);
    // il nuovo eroe del cambio esce dalla nuvola di fumo
    if (u.kind === 'eroe' && this.swapT > 0) v.poofIn = 0;
    // le evocazioni escono da terra, da uno sbuffo o dal buio: ognuna il suo arrivo
    if (u.kind === 'evocato') this.abilita.evoca(u.x, u.z, u.defId);
    v.blob = { visible: true, x: u.x, y: 0, z: u.z, s: 1 };
    if (u.team === 'mostri' && !u.boss) v.bar = nuovaVita();
    return v;
  }

  /** quanto è alto un mostro in scena */
  altezza(u: Unit): number {
    return (this.units.get(u.id)?.rig.height ?? 2.4) * (u.scale || 1);
  }

  private syncUnit(v: UnitView, u: Unit, dt: number, w: World) {
    const rig = v.rig;
    v.born += dt;
    // comparsa: emerge dal pavimento con un piccolo rimbalzo
    // sale dal pavimento, supera di poco il livello e si posa
    const rise = Math.min(1, v.born / 0.45);
    // le regole spostano di colpo chi viene spinto: il modello resta lì fino al contatto e poi ci scivola
    if (v.attesa) v.attesa = Math.max(0, v.attesa - dt);
    if (v.lampo) v.lampo = Math.max(0, v.lampo - dt);
    if (u.kind !== 'eroe') {
      const gx = (v.ux ?? u.x) - u.x, gz = (v.uz ?? u.z) - u.z, g = Math.hypot(gx, gz);
      if (g > 0.14 && g < 3 && (v.attesa || v.lampo || v.jolt) && !(v.belva && this.belve.balza(u.id))) {
        v.sx = (v.sx ?? 0) + gx;
        v.sz = (v.sz ?? 0) + gz;
      }
      if (!v.attesa && (v.sx || v.sz)) {
        const k = Math.exp(-dt * 13);
        v.sx = Math.abs(v.sx!) < 0.01 ? 0 : v.sx! * k;
        v.sz = Math.abs(v.sz!) < 0.01 ? 0 : v.sz! * k;
      }
    }
    v.ux = u.x;
    v.uz = u.z;
    rig.root.position.set(u.x + (v.sx ?? 0), rise < 1 && !v.belva ? (backOut(rise, 2.2) - 1) * rig.height * 0.8 : 0, u.z + (v.sz ?? 0));
    // rotazione morbida
    let da = u.face - v.face;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    v.face += da * Math.min(1, dt * 14);
    rig.root.rotation.y = v.face;
    // arma trovata rara o migliore: scintille del suo colore dalla mano
    if (rig.viso) this.volto(u, rig, w);
    if (u.kind === 'eroe' && rig.armR) {
      const arma = w.slotOf(u)?.arma;
      const rate = arma?.glow ? (arma.rarity === 'leggendaria' ? 0.45 : arma.rarity === 'epica' ? 0.3 : arma.rarity === 'rara' ? 0.15 : 0) : 0;
      if (rate && Math.random() < rate) {
        rig.armR.getWorldPosition(this.tmpV);
        this.particles.push({ x: this.tmpV.x + (Math.random() - 0.5) * 0.4, y: Math.max(0.3, this.tmpV.y - 0.3 + Math.random() * 0.3), z: this.tmpV.z + (Math.random() - 0.5) * 0.4, vx: 0, vy: 0.5 + Math.random() * 0.6, vz: 0, life: 0, max: 0.6, size: 0.045, color: new THREE.Color(arma!.glow), g: -0.2 });
      }
      // arma forgiata: l'elemento la avvolge (braci, brina, scintille, gocce), più fitto a ogni grado
      const fg = arma?.forge;
      if (fg && (fg.el || fg.lv >= 2) && Math.random() < (fg.el ? 0.22 : 0) + fg.lv * 0.05 * (this.lowFx ? 0.5 : 1)) {
        rig.armR.getWorldPosition(this.tmpV);
        const R = Math.random;
        const px = this.tmpV.x + (R() - 0.5) * 0.35, py = Math.max(0.25, this.tmpV.y - 0.35 + R() * 0.3), pz = this.tmpV.z + (R() - 0.5) * 0.35;
        const cols = this.elemCols[fg.el ?? ''];
        if (!cols) this.spark(px, py, pz, 0, 0.5 + R() * 0.5, 0, 0.5, 0.04, this.elemCols.fulmine[1], -0.3);
        else if (fg.el === 'fuoco') this.spark(px, py, pz, (R() - 0.5) * 0.3, 0.8 + R() * 0.8, (R() - 0.5) * 0.3, 0.45 + R() * 0.3, 0.07 + R() * 0.05, R() < 0.5 ? cols[0] : cols[1], -1.2);
        else if (fg.el === 'ghiaccio') this.spark(px, py + 0.2, pz, (R() - 0.5) * 0.2, -0.1, (R() - 0.5) * 0.2, 0.9, 0.055, R() < 0.5 ? cols[1] : cols[0], 0.4);
        else if (fg.el === 'fulmine') this.spark(px, py, pz, (R() - 0.5) * 3, (R() - 0.5) * 3, (R() - 0.5) * 3, 0.1 + R() * 0.08, 0.05, R() < 0.6 ? cols[0] : cols[1], 0);
        else this.spark(px, py, pz, (R() - 0.5) * 0.2, -0.2, (R() - 0.5) * 0.2, 0.7, 0.065, R() < 0.7 ? cols[0] : cols[2], 3);
      }
    }
    // colpito: trema sul posto (tempo vero, così si vede anche nel fermo-immagine)
    if (v.jolt && v.jolt > 0) {
      v.jolt -= dt;
      const j = Math.max(0, v.jolt) * 0.5;
      rig.root.position.x += Math.sin(this.realTime * 90) * j;
      rig.root.position.z += Math.cos(this.realTime * 70) * j * 0.5;
    }
    // sbuffi di polvere ai passi dell'eroe
    if (u.kind === 'eroe' && u.moving && !u.mount) {
      v.step = (v.step ?? 0) + dt;
      if (v.step > 0.24) {
        v.step = 0;
        for (let i = 0; i < 2; i++) this.particles.push({ x: u.x - Math.sin(u.face) * 0.2 + (Math.random() - 0.5) * 0.2, y: 0.06 + (v.elevY ?? 0), z: u.z - Math.cos(u.face) * 0.2 + (Math.random() - 0.5) * 0.2, vx: (Math.random() - 0.5) * 0.6, vy: 0.3 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.6, life: 0, max: 0.35, size: 0.06 + Math.random() * 0.03, color: new THREE.Color('#b0a088'), g: 0.6 });
      }
    }
    const sc = u.scale * (u.kind === 'eroe' ? HERO_SCALE : 1);
    const cur = rig.root.scale.x;
    rig.root.scale.setScalar(cur + (sc - cur) * Math.min(1, dt * 6));
    // esce dalla nuvola: salta fuori piccolo e cresce con un rimbalzo, girandosi verso la camera
    if (v.poofIn !== undefined) {
      if (v.poofIn === 0) this.mossaDi(u.id, ENTRATA);
      v.poofIn += dt;
      const k = Math.min(1, v.poofIn / 0.2);
      rig.root.scale.setScalar(sc * (0.55 + 0.45 * easeOutCubic(k)));
      if (k >= 1) {
        v.poofIn = undefined;
        const col = w.dartColor(w.slotOf(u)?.def.id ?? '');
        this.fendenti.taglia({ x: u.x, z: u.z, dir: v.face, r: 1.35, tipo: 'giro', colore: col, peso: 0.35, largo: 0.22, y: 0.35, muto: true });
        this.burst(u.x, 0.1, u.z, '#b8a890', 10, 2);
      }
    }
    const frozen = u.freeze > 0;
    // ogni colpo nuovo dell'eroe porta i suoi effetti; niente cerchi a terra
    if (u.kind === 'eroe') {
      if (u.atkAnim < (v.lastAtk ?? 0) && u.atkAnim < 0.5) {
        if (v.mosse) recita(rig, v.mosse[(u.combo || 1) - 1], { da: u.atkAnim });
        this.attackFx(v, u, w);
      }
      if (u.castAnim < (v.lastCast ?? 99) && !u.castPose) {
        const s = w.slotOf(u);
        const col = s?.arma?.glow ?? w.dartColor(s?.def.id ?? '');
        this.burst(u.x, 1.4, u.z, col, 12, 2.5);
      }
      v.lastAtk = u.atkAnim;
      v.lastCast = u.castAnim;
      // salto e scatti: scia di polvere e di luce
      if ((u.leap || u.dash) && !mossaInCorso(rig)?.sopra) {
        v.trail = (v.trail ?? 0) + dt;
        if (v.trail > 0.025) {
          v.trail = 0;
          const col = u.leap ? '#ffd8a0' : u.dash?.color ?? w.dartColor(w.slotOf(u)?.def.id ?? '');
          this.particles.push({ x: u.x + (Math.random() - 0.5) * 0.3, y: u.leap ? 0.2 + rig.root.position.y : 0.5 + Math.random() * 0.6, z: u.z + (Math.random() - 0.5) * 0.3, vx: 0, vy: 0.3, vz: 0, life: 0, max: 0.3, size: 0.09, color: new THREE.Color(col), g: 0 });
        }
      }
    }
    const guarding = u.kind === 'eroe' && u.guard > 0 && !u.cast;
    // in guardia l'eroe resta nella posa "guardia" a braccia chiuse, con un tremito quando para
    const charge = u.cast ? Math.min(1, u.cast.t / u.cast.max) : guarding ? Math.min(0.98, 0.4 + u.guard * 4) : -1;
    if (v.petKey !== undefined) animatePet(rig as PetRig, u, this.time, frozen ? 0 : dt);
    else {
      // mostri: la carica del colpo (0 → 1) diventa una posa d'anticipazione diversa per ogni tipo
      const tell = u.kind !== 'eroe' && !v.belva && u.state === 'attacco' && u.atkAnim > 1 ? Math.min(1, Math.max(0, 1 - u.stateT / 0.3)) : -1;
      animateRig(rig, frozen ? 0 : this.time + u.id * 0.37, u.moving && !frozen, v.belva ? 9 : u.atkAnim, tell >= 0 || (v.belva && this.belve.recita(u.id)) ? 9 : u.castAnim, u.kind === 'eroe' ? 1 : 0.8 + (u.spd / 5) * 0.4, v.attesa ? 0 : u.hitFlash, u.combo || 1, guarding ? 'guardia' : u.cast?.pose ?? u.castPose, charge, tell);
    }
    if (u.kind === 'eroe') this.updateGuard(u, rig, dt);
    if (u.sit) {
      // seduto: gambe in avanti, bacino giù sulla sedia, braccia appoggiate davanti, respiro tranquillo
      if (rig.legL) rig.legL.rotation.x = -1.45;
      if (rig.legR) rig.legR.rotation.x = -1.4;
      rig.body.position.y -= 0.3;
      rig.body.position.z = -0.05;
      rig.body.rotation.x = -0.06 + Math.sin(this.time * 1.8) * 0.02;
      if (rig.armL) rig.armL.rotation.x = -0.75;
      if (rig.armR) rig.armR.rotation.x = -0.7;
    }
    if (this.barche && (u.nave || u.kind === 'compagno')) {
      const capo = u.nave ? undefined : this.capoABordo(u, w);
      if (u.nave || capo) {
        this.barche.siedi(u, rig, this.time, capo);
        v.aBordo = true;
      }
    }
    // sbarcato: la barca non lo inclina più
    if (v.aBordo && !u.nave && !(u.kind === 'compagno' && this.capoABordo(u, w))) {
      v.aBordo = false;
      posaArmi(rig, false);
      rig.root.rotation.set(0, v.face, 0);
    }
    if (u.kind === 'eroe') this.cavalli.siedi(u, rig, v.face, frozen ? 0 : dt, w.units, w.slotOf(u)?.def.id ?? '');
    this.poseHook?.(u, rig, dt);
    if (errante(u.defId)) {
      animateBarru(rig, u, this.time, frozen ? 0 : dt);
      if (u.defId === AURA) this.auraFx.salto = u.state === 'salto' ? rig.root.position : null;
    }
    if (u.kind === 'eroe') this.abilita.controlla(u.id, !!u.cast, dt);
    if (v.belva && !u.dead) {
      this.belve.posa(u, rig, v.face, frozen ? 0 : dt, this.time);
      if (!u.boss) this.belve.nasce(u, rig, v.born, dt, sc);
    }
    const entra = this.entrate.ora?.id === u.id;
    if (entra) this.entrate.posa(rig, u.id);
    else if (u.boss) {
      // chi non è ancora entrato in scena non si vede da lontano: lo svela la sua entrata, che
      // parte un attimo dopo il risveglio (in due arriva dalla rete)
      if (!u.awake && !u.entrato && u.hp >= u.maxHp && this.entrate.attesa(u.defId)) v.celato = 0.25;
      else if (v.celato) v.celato = Math.max(0, v.celato - dt);
      rig.root.visible = !v.celato;
    }
    if (u.cast) {
      rig.root.updateMatrixWorld(true);
      this.skillFx.updateCharge(u.id, rig, u.x, u.z, v.face, charge, dt, this.time);
    } else if (this.skillFx.isCharging(u.id)) {
      // carica interrotta (cambio d'eroe, morte): via anello e incudine
      this.skillFx.endCharge(u.id, false);
      v.tint = 'x';
    }
    // salto ad arco: sale, si raccoglie in avanti e si allunga scendendo
    const recitaSopra = !!mossaInCorso(rig)?.sopra;
    if (u.leap) rig.root.position.y = Math.sin(Math.min(1, u.leap.t / u.leap.max) * Math.PI) * 1.5;
    if (u.leap && !recitaSopra) {
      const k = Math.min(1, u.leap.t / u.leap.max);
      rig.body.rotation.x += Math.sin(k * Math.PI) * 0.6;
      if (rig.armR) rig.armR.rotation.x = -2.6 + k * 2.2;
      if (rig.armL) rig.armL.rotation.x = -2.4 + k * 2;
      const st = 1 + Math.sin(k * Math.PI) * 0.12;
      rig.body.scale.set(rig.body.scale.x / Math.sqrt(st), rig.body.scale.y * st, rig.body.scale.z / Math.sqrt(st));
    }
    // scatto: tutto proteso in avanti, braccia indietro come chi corre a perdifiato
    if (u.dash && !recitaSopra) {
      rig.body.rotation.x += 0.45;
      if (rig.armR) rig.armR.rotation.x = 0.9;
      if (rig.armL) rig.armL.rotation.x = 0.7;
    }
    // capriola: si raccoglie, fa un giro completo in avanti e si rialza schiacciandosi un poco
    if (u.roll) {
      // tuffo allungato, palla che rotola attorno al suo centro (non attorno ai piedi), e via in piedi
      const k = Math.min(1, u.roll.t / u.roll.max);
      const palla = Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 0.6 || 0;
      const g = easeInOutSine(Math.min(1, k * 1.08)) * Math.PI * 2;
      const c0 = rig.height * 0.42 * rig.body.scale.y, c1 = c0 * (1 - 0.3 * palla);
      rig.body.rotation.set(g, 0, 0);
      rig.body.position.set(0, c1 - Math.cos(g) * c0 * (1 - 0.18 * palla) + Math.sin(k * Math.PI) * 0.12, -Math.sin(g) * c0 * (1 - 0.18 * palla));
      if (rig.legL) rig.legL.rotation.set(-1.9 * palla, 0, 0);
      if (rig.legR) rig.legR.rotation.set(-1.7 * palla, 0, 0);
      if (rig.armL) rig.armL.rotation.set(k < 0.2 ? -2.6 : -1.2, 0, 0.35 * palla);
      if (rig.armR) rig.armR.rotation.set(k < 0.2 ? -2.6 : -1.1, 0, -0.35 * palla);
      const sq = k < 0.2 ? 1.12 : 1 - palla * 0.2;
      rig.body.scale.set(rig.body.scale.x / Math.sqrt(sq), rig.body.scale.y * sq, rig.body.scale.z / Math.sqrt(sq));
      v.rotolava = true;
      v.trail = (v.trail ?? 0) + dt;
      if (v.trail > 0.03) {
        v.trail = 0;
        this.particles.push({ x: u.x + (Math.random() - 0.5) * 0.3, y: 0.08, z: u.z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 0.8, vy: 0.4 + Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.8, life: 0, max: 0.4, size: 0.07, color: new THREE.Color('#b0a088'), g: 0.6 });
      }
    }
    if (!u.roll && v.rotolava) {
      v.rotolava = false;
      recita(rig, RIALZO);
    }
    if (rig.asta && (u.sit || u.leap || u.dash || u.roll)) tieniAsta(rig, u.sit ? 0.3 : 0);
    // barcolla: ondeggia sul posto, la testa ciondola
    if ((u.stagger ?? 0) > 0 && !u.dead && !v.belva) {
      rig.body.rotation.z += Math.sin(this.time * 7 + u.id) * 0.22;
      rig.body.rotation.x += 0.18 + Math.sin(this.time * 4.3) * 0.08;
    }
    // carica con lo scudo: braccio dello scudo puntato avanti (lo scudo di luce lo fa la regia)
    if (u.dash?.kind === 'scudo') {
      if (rig.armL) rig.armL.rotation.x = -1.5;
    }
    // appena emerso si schiaccia un attimo, come chi atterra (volume conservato)
    if (v.born > 0.3 && v.born < 0.6 && !v.belva) {
      const sq = 1 - Math.sin(((v.born - 0.3) / 0.3) * Math.PI) * 0.12;
      const side = 1 / Math.sqrt(sq);
      rig.body.scale.set(rig.body.scale.x * side, rig.body.scale.y * sq, rig.body.scale.z * side);
    }

    // stati sui mostri: fiamme che salgono da chi brucia, brina che cade da chi è rallentato,
    // bolle verdi da chi è avvelenato (particelle del pool, colori già pronti)
    if (u.team === 'mostri' && !u.dead && !frozen) {
      const k = this.lowFx ? 0.5 : 1;
      const R = Math.random;
      const ox = (R() - 0.5) * u.r * 1.6, oz = (R() - 0.5) * u.r * 1.6;
      if (u.burn > 0 && R() < 0.45 * k) this.spark(u.x + ox, 0.25 + R() * 0.5, u.z + oz, (R() - 0.5) * 0.25, 1.1 + R() * 0.9, (R() - 0.5) * 0.25, 0.35 + R() * 0.3, 0.1 + R() * 0.07, R() < 0.5 ? this.elemCols.fuoco[0] : this.elemCols.fuoco[1], -1.8);
      else if (u.slow > 0 && R() < 0.22 * k) this.spark(u.x + ox, 0.9 + R() * 0.4, u.z + oz, (R() - 0.5) * 0.2, -0.15, (R() - 0.5) * 0.2, 0.8, 0.08, R() < 0.5 ? this.elemCols.ghiaccio[1] : this.elemCols.ghiaccio[0], 0.6);
      else if ((u.poison ?? 0) > 0 && R() < 0.3 * k) this.spark(u.x + ox, 0.3 + R() * 0.4, u.z + oz, 0, 0.5 + R() * 0.5, 0, 0.6 + R() * 0.4, 0.09 + R() * 0.06, R() < 0.75 ? this.elemCols.veleno[0] : this.elemCols.veleno[2], -0.5);
    }
    // Colore di stato: colpito, congelato, in fiamme, sotto incantesimo
    let tint = '';
    // lampo del colpo: chiaro ma non pieno, così si vedono ancora forma e dettagli del mostro
    if (!v.attesa && (v.lampo || u.hitFlash > 0)) tint = '#fff0d8';
    else if (frozen) tint = '#5ab4ff';
    else if (u.burn > 0) tint = Math.sin(this.time * 20) > 0 ? '#ff5a00' : '';
    else if (u.bleed > 0) tint = '#8b0000';
    else if ((u.poison ?? 0) > 0) tint = Math.sin(this.time * 12) > 0 ? '#4aff3a' : '';
    else if (u.state === 'carica-mira') tint = '#ff2222';
    // evoluzione: la luce del suo potere lo avvolge sempre di più, fino al bianco del lampo
    const evoT = u.pet?.evoT ?? 0;
    if (evoT > 0) {
      const k = Math.max(0, 1 - evoT / EVO_TIME);
      this.glowRig(rig, 0.25 + k * k * 1.6 + Math.sin(this.time * (10 + k * 25)) * 0.15 * k, k > 0.85 ? '#ffffff' : PET_FX_COLOR[u.pet!.sp] ?? '#ffffff');
      v.tint = 'x';
    } else if (tint !== v.tint) {
      v.tint = tint;
      for (const m of rig.mats) {
        if (tint) {
          m.emissive.set(tint);
          // sull'eroe il lampo è più tenue: con tanti colpi di fila sembrava un fantasma bianco che lampeggia
          m.emissiveIntensity = tint === '#fff0d8' ? (u.team === 'eroi' ? 0.14 : 0.32) : tint === '#ff2222' ? 0.2 : 0.6;
        } else {
          m.emissive.copy(m.userData.baseEmissive as THREE.Color);
          m.emissiveIntensity = m.userData.baseEI as number;
        }
      }
    }

    // Torre di Guardia: sulla terrazza si sta in quota; sulla scala si sale gradino per gradino
    this.towerLift(v, u, rig, w, dt);

    // Barra della vita dei mostri
    if (v.bar) {
      const b = v.bar, staggered = (u.stagger ?? 0) > 0;
      const poiseK = u.poiseMax ? Math.max(0, (u.poise ?? u.poiseMax) / u.poiseMax) : 1;
      b.visible = u.hp < u.maxHp || poiseK < 1 || staggered;
      b.x = u.x;
      b.y = rig.height * u.scale + 0.35 + rig.hover;
      b.z = u.z;
      b.k = Math.max(0, u.hp / u.maxHp);
      b.e = staggered ? 1 : poiseK < 1 ? poiseK : -1;
      b.ce = staggered ? (Math.sin(this.realTime * 18) > 0 ? '#ffffff' : '#ff6b4a') : '#ffc14a';
    }

    // Stelline dello stordimento
    if (u.stun > 0) {
      if (!v.stars) {
        v.stars = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: '#ffe066', toneMapped: false }));
          s.position.set(Math.cos((i / 3) * Math.PI * 2) * 0.3, 0, Math.sin((i / 3) * Math.PI * 2) * 0.3);
          v.stars.add(s);
        }
        this.scene.add(v.stars);
      }
      v.stars.visible = true;
      v.stars.position.set(u.x, rig.height * u.scale + 0.2, u.z);
      v.stars.rotation.y = this.time * 6;
    } else if (v.stars) v.stars.visible = false;

    // Macchia d'ombra: si restringe quando chi vola sale
    if (v.blob) {
      const base = v.elevY ?? 0;
      const lift = rig.hover + Math.max(0, rig.root.position.y - base);
      v.blob.x = rig.root.position.x;
      v.blob.y = 0.03 + base;
      v.blob.z = rig.root.position.z;
      v.blob.s = u.scale * (u.r / 0.4) * Math.max(0.5, 1 - lift * 0.25);
    }

    if (entra) {
      // in scena c'è solo lui: niente barra sulla testa, e l'ombra segue quello che si vede
      if (v.bar) v.bar.visible = false;
      if (v.blob) v.blob.visible = rig.root.visible && rig.root.position.y > -0.2;
    } else if (v.blob && u.boss) v.blob.visible = rig.root.visible;

    // Carica del colpo: quattro unghiate rosse che si stringono sotto il mostro
    if (v.charge !== undefined && v.charge > 0) {
      v.charge -= dt;
      if (!v.chargeMark) {
        v.chargeMark = segnoCarica();
        this.scene.add(v.chargeMark);
      }
      const k = Math.max(0, v.charge / 0.45);
      v.chargeMark.visible = true;
      v.chargeMark.position.set(u.x, 0.06, u.z);
      // si stringe fino al corpo del mostro: quando si chiude, arriva il colpo
      v.chargeMark.scale.setScalar((u.r + 0.25) * 2.2 * (1 + k * 0.55));
      v.chargeMark.rotation.z = k * 0.9;
      (v.chargeMark.material as THREE.MeshBasicMaterial).opacity = 0.95 - k * 0.6;
      if (!tint) for (const m of rig.mats) {
        m.emissive.set('#ff1a1a');
        // appena un velo: la forma e i colori del mostro devono restare leggibili
        m.emissiveIntensity = (1 - k) * 0.16;
      }
      if (v.charge <= 0) {
        v.chargeMark.visible = false;
        v.tint = 'x';
      }
    }

    // Aura dei campioni d'élite (colore del tratto) e dei boss che tornano più forti (corona di gradi)
    if ((u.elite && u.trait) || (u.boss && u.rank)) {
      if (!v.aura) {
        const acc = ENEMY_BY_ID[u.defId]?.accent ?? '#ff4040';
        const [c1, c2] = u.trait ? traitColors(u.trait) : [acc, '#fff1c8'];
        v.aura = makeAura(u.trait ?? null, c1, c2, u.trait ? 3 : u.rank ?? 1, u.boss ? 1.1 + u.r : 0.35 + u.r * 0.9);
        this.scene.add(v.aura.root);
      }
      v.aura.root.visible = !u.dead && rig.root.visible && (!entra || this.entrate.ora!.T > ARRIVO);
      if (!u.dead)
        updateAura(v.aura, rig.root.position.x, rig.root.position.z, rig.height * u.scale + rig.hover, u.boss ? 1 : u.scale, this.time, dt, this.camera, u.moving, this.lowFx, this.emitAura);
    } else if (v.aura) v.aura.root.visible = false;

    // Scudo: si vede solo quando ferma un colpo (chi lo accende ha gia' la sua mossa), cosi' non copre nessuno
    const scudo0 = v.scudo ?? 0;
    if (u.kind === 'eroe' && u.shield !== scudo0) {
      if (u.shield < scudo0 - 1 && this.time - (v.scudoT ?? 0) > 0.25) {
        v.scudoT = this.time;
        this.abilita.scudo(u.x, u.z, rig.root.position, v.face);
      }
      v.scudo = u.shield;
    }

    if (u.kind === 'eroe') this.weaponTrail(v, u, dt, w);
    void w;
  }

  private climbAt = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  /** quota della camera (segue l'eroe in cima alla Torre di Guardia, morbida) */
  private camElev = 0;
  /** l'eroe sulla scala: la camera segue il suo corpo, non la casella d'arrivo */
  private heroClimb: { x: number; z: number; y: number } | null = null;

  /**
   * Torre di Guardia. Chi sta sulla terrazza è disegnato a VEDETTA_H; quando un personaggio passa
   * da terra alla terrazza (o il contrario) la sua figura sale (o scende) la scala esterna: un
   * percorso a velocità costante con partenza e arrivo morbidi, gradino dopo gradino, con le gambe
   * che si alternano e il busto proteso in salita. Vale per tutti, anche per l'amico in due.
   */
  /** compagno accucciato sulla prua: l'eroe a bordo a cui sta incollato */
  private capoABordo(u: Unit, w: World): Unit | undefined {
    for (const h of w.units) {
      if (h.kind !== 'eroe' || h.nave?.st !== 'bordo') continue;
      const b = barcaDi(h);
      if (Math.hypot(b.x + Math.sin(b.f) * 1.35 - u.x, b.z + Math.cos(b.f) * 1.35 - u.z) < 1.1) return h;
    }
    return undefined;
  }

  private towerLift(v: UnitView, u: Unit, rig: Rig, w: World, dt: number) {
    const tw = watchtowerOf(w.d);
    if (!tw) {
      v.elevY = 0;
      return;
    }
    const want = unitHeight(w.d, u.x, u.z);
    if (v.elevWant === undefined) v.elevWant = want;
    else if (want !== v.elevWant) {
      const up = want > v.elevWant;
      const from = { x: v.lastX ?? u.x, z: v.lastZ ?? u.z };
      // solo vicino alla torre è una salita vera; altrimenti (viaggi, caricamenti) si cambia e basta
      const near = (x: number, z: number) => Math.abs(x - (tw.x0 + 3)) < 9 && Math.abs(z - (tw.y0 + 3)) < 10;
      if (near(from.x, from.z) && near(u.x, u.z)) {
        const path = climbPath(tw, from, { x: u.x, z: u.z }, up);
        v.climb = { t: 0, path, lens: pathLengths(path) };
      } else v.climb = undefined;
      v.elevWant = want;
    }
    v.lastX = u.x;
    v.lastZ = u.z;
    const mine = u === w.hero;
    if (!v.climb) {
      rig.root.position.y += want;
      v.elevY = want;
      if (mine) this.heroClimb = null;
      return;
    }
    const c = v.climb;
    c.t += dt;
    const k = Math.min(1, c.t / CLIMB_SECS);
    // ease in-out: si avvia, sale a passo regolare e rallenta arrivando
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const p = pathAt(c.path, c.lens, e, this.climbAt);
    const L = c.lens[c.lens.length - 1];
    const stepPh = e * L * 2.4;
    rig.root.position.x = p.x;
    rig.root.position.z = p.z;
    // un piccolo saltello a ogni gradino (più marcato dove la scala sale)
    const stair = p.y > 0.05 && p.y < VEDETTA_H - 0.05;
    rig.root.position.y += p.y + Math.abs(Math.sin(stepPh * Math.PI)) * (stair ? 0.1 : 0.05);
    if (Math.hypot(p.dx, p.dz) > 0.01) {
      const f = Math.atan2(p.dx, p.dz);
      rig.root.rotation.y = f;
      v.face = f;
    }
    // gambe e braccia che si alternano; in salita il busto si piega in avanti, in discesa indietro
    const sw = Math.sin(stepPh * Math.PI);
    const climbUp = c.path[c.path.length - 1][1] > c.path[0][1];
    if (rig.legL) rig.legL.rotation.x = sw * (stair ? 0.8 : 0.55) - (stair && climbUp ? 0.25 : 0);
    if (rig.legR) rig.legR.rotation.x = -sw * (stair ? 0.8 : 0.55) - (stair && climbUp ? 0.25 : 0);
    if (rig.armL) rig.armL.rotation.x = -sw * 0.5;
    if (rig.armR) rig.armR.rotation.x = sw * 0.5;
    rig.body.rotation.x += stair ? (climbUp ? 0.22 : -0.1) : 0.05;
    v.elevY = p.y;
    if (mine) this.heroClimb = { x: p.x, z: p.z, y: p.y };
    if (k >= 1) {
      v.climb = undefined;
      if (mine) this.heroClimb = null;
    }
  }

  /**
   * Scia dell'arma: un nastro luminoso che segue la lama durante il colpo e sfuma in fretta.
   * Fa vedere tutta la traiettoria del fendente, non solo la posa finale.
   */
  private weaponTrail(v: UnitView, u: Unit, dt: number, w: World) {
    const rig = v.rig;
    // i colpi a chiavi hanno già il loro fendente a strati
    if (v.mosse && (mossaInCorso(rig)?.sopra || (!v.ribbon && u.cast?.pose !== 'turbine' && u.channel?.kind !== 'lame'))) {
      if (v.ribbon) v.ribbon.mesh.visible = false;
      return;
    }
    const melee = rig.style === 'fendente' || rig.style === 'affondo' || rig.style === 'schianto';
    if (!rig.tip || !rig.armR || !melee) return;
    if (!v.ribbon) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RIBBON_N * 2 * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RIBBON_N * 2 * 3), 3));
      const index: number[] = [];
      for (let i = 0; i < RIBBON_N - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(index);
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      mat.userData.steady = true;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.scene.add(mesh);
      const s = w.slotOf(u);
      const el = s?.arma?.forge?.el;
      v.ribbon = { mesh, samples: [], color: new THREE.Color(el ? ELEM_GLOW[el] : s?.arma?.glow ?? w.dartColor(s?.def.id ?? '')) };
    }
    const r = v.ribbon;
    for (const smp of r.samples) smp.t += dt;
    r.samples = r.samples.filter((smp) => smp.t < RIBBON_LIFE);
    const swinging = (!v.mosse && u.atkAnim < (u.combo === 3 ? 0.42 : 0.3)) || (u.cast?.pose === 'turbine') || u.channel?.kind === 'lame';
    if (swinging) {
      rig.root.updateMatrixWorld(true);
      const b = rig.tip.clone();
      const a = rig.tip.clone().multiplyScalar(0.45);
      rig.armR.localToWorld(a);
      rig.armR.localToWorld(b);
      r.samples.push({ a, b, t: 0 });
      if (r.samples.length > RIBBON_N) r.samples.shift();
      // scintille che si staccano dalla punta della lama
      if (Math.random() < 0.5 && this.particles.length < MAX_PARTICLES) this.particles.push({ x: b.x, y: b.y, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 0.5 + Math.random(), vz: (Math.random() - 0.5) * 2, life: 0, max: 0.25, size: 0.03, color: r.color, g: 4 });
    }
    const n = r.samples.length;
    r.mesh.visible = n >= 2;
    if (n < 2) return;
    const pos = r.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const col = r.mesh.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      const smp = r.samples[i];
      pos.setXYZ(i * 2, smp.a.x, smp.a.y, smp.a.z);
      pos.setXYZ(i * 2 + 1, smp.b.x, smp.b.y, smp.b.z);
      // il bordo esterno è più acceso; più è vecchio, più è spento
      const k = (1 - smp.t / RIBBON_LIFE) * (i / (n - 1));
      col.setXYZ(i * 2, r.color.r * k * 0.25, r.color.g * k * 0.25, r.color.b * k * 0.25);
      col.setXYZ(i * 2 + 1, r.color.r * k, r.color.g * k, r.color.b * k);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    r.mesh.geometry.setDrawRange(0, (n - 1) * 6);
  }

  private syncProjectiles(ps: Projectile[], dt: number) {
    const seen = new Set<number>();
    for (const p of ps) {
      seen.add(p.id);
      let o = this.projs.get(p.id);
      if (!o) {
        o = this.makeProjectile(p);
        if (p.look) o.position.set(p.x, 0.75, p.z);
        if (this.lancio > 0 && this.units.get(p.src)?.mosse) o.userData.nasce = this.lancio;
        this.projs.set(p.id, o);
        this.scene.add(o);
        // il colpo di un bastone parte dalla sua testa e in un attimo raggiunge la traiettoria vera
        const r = p.kind === 'tornado' ? undefined : this.units.get(p.src)?.rig;
        if (r?.asta && r.tip && r.armR) {
          r.root.updateMatrixWorld(true);
          const q = r.armR.localToWorld(r.tip.clone());
          q.set(q.x - p.x, q.y - 0.75, q.z - p.z);
          if (q.length() < 2.2) o.userData.via = { q, t: 0 };
        }
      }
      if (o.userData.nasce) {
        o.userData.nasce = Math.max(0, (o.userData.nasce as number) - dt);
        o.visible = o.userData.nasce <= 0;
      }
      o.position.set(p.x, p.kind === 'tornado' ? 0 : 0.75, p.z);
      const via = o.userData.via as { q: THREE.Vector3; t: number } | undefined;
      if (via && via.t < 0.16) {
        o.position.addScaledVector(via.q, (1 - via.t / 0.16) ** 2);
        via.t += dt;
      }
      o.rotation.y = Math.atan2(p.vx, p.vz);
      if (o.userData.gira) (o.userData.voce as Voce).verso(o.rotation.y);
      // attacco base con l'aspetto del suo eroe: animazione e scia proprie
      if (o.userData.tiro) continue;
      if (p.look) {
        animateShot(p, o, dt, (q) => {
          // la scia è un filo di luce; attorno volano poche schegge e foglie a punta, mai palline
          if (Math.random() > 0.35) return;
          this.fendenti.scheggia(q.x, q.y, q.z, q.vx * 1.4 + (Math.random() - 0.5), q.vy + 0.3, q.vz * 1.4 + (Math.random() - 0.5), 0.05 + q.size, 0.012 + q.size * 0.25, 0.2 + q.max * 0.5, q.color, 0, Math.max(0, q.g ?? 0) * 0.4 + 0.6);
        });
        // un tratto a punta per ogni pezzo di strada: sovrapposti fanno una coda che si assottiglia
        const ux = (o.userData.fx as number | undefined) ?? o.position.x, uy = (o.userData.fy as number | undefined) ?? o.position.y, uz = (o.userData.fz as number | undefined) ?? o.position.z;
        const fatto = Math.hypot(o.position.x - ux, o.position.y - uy, o.position.z - uz);
        if (fatto > (p.look === 'lama-vento' ? 0.75 : 0.22) || o.userData.fx === undefined) {
          // Selene: la mezzaluna di vento corre davanti, un taglio corto dopo l'altro
          if (p.look === 'lama-vento' && o.visible) this.fendenti.taglia({ x: o.position.x - Math.sin(o.rotation.y) * p.r * 2, z: o.position.z - Math.cos(o.rotation.y) * p.r * 2, y: o.position.y, dir: o.rotation.y, r: 0.35 + p.r * 2.4, arco: 2.3, largo: 0.34, incl: 0.3, senso: 1, colore: p.color, peso: 0, durata: 0.035, muto: true });
          else if (fatto > 0.22 && fatto < 2 && o.visible) this.fendenti.scheggia((ux + o.position.x) / 2, (uy + o.position.y) / 2, (uz + o.position.z) / 2, o.position.x - ux, o.position.y - uy, o.position.z - uz, fatto * 1.5, 0.06, 0.2, p.color);
          o.userData.fx = o.position.x;
          o.userData.fy = o.position.y;
          o.userData.fz = o.position.z;
        }
        continue;
      }
      for (const ch of o.children) if (ch.userData.spin) (ch as THREE.Sprite).material.rotation += ch.userData.spin * dt;
      // scia: ogni proiettile lascia dietro di sé una coda del suo colore
      const magic = p.kind === 'stella' || p.kind === 'magia' || p.kind === 'fuoco' || p.kind === 'dardo' || p.kind === 'pugno' || p.kind === 'gelo';
      if (Math.random() < (magic ? 0.9 : 0.45)) {
        const c = new THREE.Color(p.kind === 'freccia' ? '#e8e0c8' : p.kind === 'osso' ? '#d9ccb0' : p.color);
        this.particles.push({ x: p.x - p.vx * 0.02, y: 0.75 + (Math.random() - 0.5) * 0.08, z: p.z - p.vz * 0.02, vx: -p.vx * 0.05, vy: 0, vz: -p.vz * 0.05, life: 0, max: magic ? 0.3 : 0.14, size: magic ? 0.08 : 0.04, color: c, g: 0 });
        // le magie perdono anche scintille che cadono di lato
        if (magic && Math.random() < 0.5) this.particles.push({ x: p.x, y: 0.75, z: p.z, vx: (Math.random() - 0.5) * 2, vy: 0.5 + Math.random(), vz: (Math.random() - 0.5) * 2, life: 0, max: 0.35, size: 0.03, color: Math.random() < 0.4 ? new THREE.Color('#ffffff') : c, g: 5 });
      }
    }
    for (const [id, o] of this.projs) {
      if (seen.has(id)) continue;
      const tiro = o.userData.tiro as { voce: Voce | null; fine: () => void } | undefined;
      tiro?.voce?.stop(true);
      (o.userData.voce as Voce | null | undefined)?.stop(!!o.userData.secco);
      if (tiro && o.visible) tiro.fine();
      disposeTree(o);
      this.projs.delete(id);
    }
  }

  private makeProjectile(p: Projectile): THREE.Object3D {
    const g = new THREE.Group();
    g.position.set(p.x, p.kind === 'tornado' ? 0 : 0.75, p.z);
    // i colpi di boss e mostri, poi quelli delle abilita': effetti a pixel che seguono questo gruppo vuoto
    if ((g.userData.voce = this.fxMostri.tiro(p, g.position))) return g;
    const tiro = this.abilita.tiro(p, g.position);
    if (tiro) {
      g.userData.tiro = tiro;
      return g;
    }
    if (p.look) {
      const v = vesti(this.pixfx, p, g, this.lancio > 0 && this.units.get(p.src)?.mosse ? this.lancio : 0);
      if (v?.modello || !v) g.add(buildShot(p));
      g.userData.t = 0;
      g.userData.voce = v?.voce;
      g.userData.secco = true;
      return g;
    }
    switch (p.kind) {
      case 'freccia':
      case 'osso': {
        // freccia di legno e ferro, o d'osso con le piume scure
        const f = frecce(p.kind);
        f.position.z = 0;
        g.add(f);
        break;
      }
      case 'pugno': {
        const rock = new THREE.Mesh(jaggedGeo(0.45), new THREE.MeshStandardMaterial({ color: '#8b8c89', emissive: '#7ae7ff', emissiveIntensity: 0.4, flatShading: true }));
        rock.scale.setScalar(0.22);
        g.add(rock, glowSprite(glowTex(), '#7ae7ff', 0.9, 0.6));
        break;
      }
      case 'gelo': {
        const c = new THREE.Mesh(spireGeo(0.12, 0.8), new THREE.MeshStandardMaterial({ color: '#cdeeff', emissive: '#5ab4ff', emissiveIntensity: 0.9, flatShading: true }));
        c.rotation.x = Math.PI / 2;
        c.position.z = -0.4;
        g.add(c, glowSprite(glowTex(), '#9fd8ff', 0.9, 0.7));
        break;
      }
      default: {
        // globo di energia: nucleo bianco, alone del suo colore e una stella che ruota
        const halo = glowSprite(glowTex(), p.color, p.r * 6, 1);
        const star = glowSprite(flareTex(), p.color, p.r * 7, 0.9);
        star.userData.spin = 8;
        const core = glowSprite(glowTex(), '#ffffff', p.r * 2.6, 1);
        g.add(halo, star, core);
      }
    }
    return g;
  }

  /** il boss sveglio più vicino a una zona: sulla mappa ce ne sono altri che dormono */
  private bossDi = (z: Zone): Unit | null => {
    let m: Unit | null = null, d = Infinity;
    for (const u of this.solido?.units ?? []) {
      if (!u.boss || u.dead || !u.awake) continue;
      const q = (u.x - z.x) ** 2 + (u.z - z.z) ** 2;
      if (q < d) (d = q), (m = u);
    }
    return m;
  };

  private syncZones(zs: Zone[]) {
    const seen = new Set<number>();
    for (const z of zs) {
      seen.add(z.id);
      if (z.team === 'mostri') this.fxMostri.zona(z, this.bossDi);
      let g = this.zones.get(z.id);
      if (!g) {
        g = this.makeZone(z);
        this.zones.set(z.id, g);
        this.scene.add(g);
      }
      if (g.userData.muta) continue;
      const warn = g.userData.warn as THREE.Mesh;
      const fill = g.userData.fill as THREE.Mesh;
      const area = g.userData.area as THREE.Mesh;
      const total = g.userData.delay as number;
      if (z.delay > 0) {
        warn.visible = fill.visible = true;
        area.visible = false;
        const k = total > 0 ? 1 - z.delay / total : 1;
        if (z.team === 'eroi' && (z.kind === 'stella' || z.kind === 'esplosione' || z.kind === 'supernova')) {
          // cosa cade dal cielo: una meteora solo per il fuoco, una stella per le stelle;
          // le altre tecniche (e le mosse dei nuovi eroi) hanno già il loro effetto di arrivo
          const tech = (z.mods as { id?: string } | undefined)?.id;
          const fall = z.kind !== 'esplosione' || !z.style ? z.kind : z.style === 'stelle' ? 'stella' : z.style === 'fuoco' && !(tech && KIT_IDS.has(tech)) ? 'esplosione' : null;
          if (fall) this.skillFx.zoneFall(z.id, fall, z.x, z.z, z.r, z.color, k);
        }
        fill.scale.setScalar(Math.max(0.01, k * z.r * 1.15));
        // il bordo dice dove, il riempimento quando: leggero, così il mostro si vede
        (fill.material as THREE.MeshBasicMaterial).opacity = z.team === 'mostri' ? 0.14 + k * 0.26 : 0.3 + k * 0.4;
        warn.rotation.y += 0.02;
      } else {
        this.skillFx.zoneEnd(z.id);
        warn.visible = fill.visible = false;
        area.visible = !z.once;
        (area.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(this.time * 6) * 0.12;
        area.rotation.y += (area.userData.spin as number) * 0.016;
        if (z.kind === 'pioggia' && Math.random() < 0.8) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * z.r;
          this.particles.push({ x: z.x + Math.cos(a) * r, y: 4, z: z.z + Math.sin(a) * r, vx: 0, vy: -16, vz: 0, life: 0, max: 0.24, size: 0.06, color: new THREE.Color('#eef6c8') });
        }
        if ((z.kind === 'lava' || z.kind === 'giardino') && Math.random() < 0.3) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * z.r;
          this.particles.push({ x: z.x + Math.cos(a) * r, y: 0.1, z: z.z + Math.sin(a) * r, vx: 0, vy: 1.4, vz: 0, life: 0, max: 0.6, size: 0.08, color: new THREE.Color(z.color) });
        }
      }
    }
    for (const [id, g] of this.zones) {
      if (seen.has(id)) continue;
      this.fxMostri.via(id);
      if (g.userData.muta) this.abilita.zonaFine(id);
      else this.skillFx.zoneEnd(id);
      disposeTree(g);
      this.zones.delete(id);
    }
  }

  private makeZone(z: Zone): THREE.Group {
    const g = new THREE.Group();
    g.position.set(z.x, 0.06, z.z);
    if (this.abilita.zona(z)) {
      g.userData.muta = true;
      return g;
    }
    const hostile = z.team === 'mostri';
    const wc = hostile ? '#ff3b3b' : z.color;
    // niente dischi pieni: bordo di luce sfrangiato, velo morbido che si riempie, rune o vapore dentro
    const disc = (map: THREE.Texture, color: string, opacity: number, r: number) => {
      const m = new THREE.Mesh(discGeo(), glowMat(map, color, opacity));
      m.scale.setScalar(r);
      return m;
    };
    const warn = disc(shockTex(), wc, 1, z.r * 1.04);
    const fill = disc(glowTex(), wc, 0.5, z.r * 1.15);
    const area = z.team === 'eroi' ? disc(runeTex(), z.color, 0.6, z.r) : disc(puffTex(), z.color, 0.8, z.r * 1.2);
    area.userData.spin = z.team === 'eroi' ? 0.6 : 0.2;
    fill.position.y = 0.005;
    g.add(warn, fill, area);
    g.userData = { warn, fill, area, delay: z.delay };
    if (z.kind === 'ragnatela') {
      for (let i = 0; i < 6; i++) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(z.r * 2, 0.08), glowMat(glowTex(), '#f0f0ff', 0.6));
        l.rotation.set(-Math.PI / 2, 0, (i / 6) * Math.PI);
        l.position.y = 0.01;
        g.add(l);
      }
    }
    return g;
  }

  private syncPickups(ps: Pickup[]) {
    const seen = new Set<number>();
    // quello che cade a terra o vola verso l'eroe si porta dietro la sua ombra (a mezzi passi)
    let firma = 0;
    for (const p of ps) {
      seen.add(p.id);
      let o = this.picks.get(p.id);
      if (!o) {
        o = this.makePickup(p);
        this.picks.set(p.id, o);
        this.scene.add(o);
      }
      // ben oltre lo schermo escono dalla scena (forzieri e altari hanno decine di pezzi)
      const far = Math.abs(p.x - this.camTarget.x) > 32 || Math.abs(p.z - this.camTarget.z) > 28;
      this.inScene(o, !far);
      if (far) continue;
      if (p.kind === 'forziere') {
        const lid = o.userData.lid as THREE.Object3D;
        lid.rotation.x += ((p.open ? -1.9 : 0) - lid.rotation.x) * 0.2;
        // forziere con un'arma dentro: un fascio dorato lo segnala da lontano
        const beam = o.userData.beam as THREE.Object3D | undefined;
        if (beam) {
          beam.visible = !p.open && !!p.loot;
          if (beam.visible) {
            animateBeam(beam, this.time, this.camera);
            // scintille d'oro che salgono a spirale e qualche moneta di luce
            if (Math.random() < 0.4) {
              const a = Math.random() * Math.PI * 2;
              const r = 0.2 + Math.random() * 0.4;
              this.particles.push({ x: p.x + Math.cos(a) * r, y: 0.3, z: p.z + Math.sin(a) * r, vx: -Math.sin(a) * 0.6, vy: 1.4 + Math.random() * 1.2, vz: Math.cos(a) * 0.6, life: 0, max: 1.1, size: 0.04 + Math.random() * 0.04, color: new THREE.Color(Math.random() < 0.3 ? '#ffffff' : '#ffe28a'), g: -0.3 });
            }
          }
        }
        continue;
      }
      if (p.kind === 'arma') {
        // l'arma fluttua sopra l'altare e gira piano
        const w = o.userData.weapon as THREE.Object3D;
        w.position.y = 1.35 + Math.sin(this.time * 2 + p.id) * 0.1;
        w.rotation.y = this.time * 1.2;
        animateBeam(o.userData.beam as THREE.Object3D, this.time, this.camera);
        // braci di luce che girano attorno all'altare e salgono verso l'arma
        if (Math.random() < 0.5) {
          const a = Math.random() * Math.PI * 2;
          const r = 0.6 + Math.random() * 0.3;
          this.particles.push({ x: p.x + Math.cos(a) * r, y: 0.25, z: p.z + Math.sin(a) * r, vx: -Math.cos(a) * 0.35 - Math.sin(a) * 0.5, vy: 1.3 + Math.random() * 0.8, vz: -Math.sin(a) * 0.35 + Math.cos(a) * 0.5, life: 0, max: 1.1, size: 0.05 + Math.random() * 0.04, color: new THREE.Color(Math.random() < 0.3 ? '#ffffff' : (o.userData.glow as string)), g: -0.2 });
        }
        continue;
      }
      if (o.userData.beam) animateBeam(o.userData.beam as THREE.Object3D, this.time, this.camera);
      const hop = p.t < 0.35 ? Math.sin((Math.max(0, p.t) / 0.35) * Math.PI) * 0.6 : 0;
      o.position.set(p.x, 0.3 + hop + Math.sin(this.time * 4 + p.id) * 0.06, p.z);
      o.rotation.y = this.time * 3 + p.id;
      firma += p.id * (1 + (hop > 0 ? 1 : 0)) + Math.round(p.x * 2) * 7 + Math.round(p.z * 2) * 13;
    }
    if (firma !== this.firmaRaccolte) {
      this.firmaRaccolte = firma;
      this.shadowDirty = true;
    }
    for (const [id, o] of this.picks) {
      if (seen.has(id)) continue;
      disposeTree(o);
      this.picks.delete(id);
    }
  }

  private makePickup(p: Pickup): THREE.Object3D {
    if (p.kind === 'moneta') {
      const m = calco('moneta', moneta);
      m.rotation.x = Math.PI / 2;
      const g = new THREE.Group();
      g.add(m);
      return g;
    }
    if (p.kind === 'cibo') {
      const g = new THREE.Group();
      g.add(calco('cosciotto', cosciotto));
      return g;
    }
    if (p.kind === 'pozione') {
      const g = new THREE.Group();
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5f8a', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
      g.add(calco('pozione', pozione), halo);
      return g;
    }
    if (p.kind === 'arma') {
      // altare di pietra con l'arma leggendaria sospesa sopra e un fascio di luce
      const a = ARMA_BY_ID[p.item ?? ''];
      const glow = a?.glow ?? '#ffe9a0';
      const g = new THREE.Group();
      const step = calco('altare', altare);
      const rune = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 6), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      rune.rotation.x = -Math.PI / 2;
      rune.position.y = 0.2;
      const { obj } = a ? buildWeapon(a) : { obj: new THREE.Group() };
      const holder = new THREE.Group();
      obj.rotation.x = Math.PI; // la punta verso il basso, come piantata nell'aria
      obj.scale.setScalar(1.5);
      holder.add(obj);
      holder.traverse((m) => ((m as THREE.Mesh).isMesh ? (m.castShadow = true) : null));
      const beam = buildBeam({ color: glow, h: 7, r: 0.5, tier: 2 });
      g.add(step, rune, holder, beam);
      g.userData.weapon = holder;
      g.userData.beam = beam;
      g.userData.glow = glow;
      g.position.set(p.x, 0, p.z);
      return g;
    }
    if (p.kind === 'reliquia') {
      // oggetto di missione: luminoso, con un alone, si vede da lontano
      const g = new THREE.Group();
      const col = p.item === 'fiore-lunare' ? '#9ad8ff' : p.item === 'pietra-brace' ? '#ff8a3a' : p.item === 'cristallo-brina' ? '#bfeaff' : p.item === 'spora-lucente' ? '#7dffb0' : '#f2ead2';
      const core = reliquia(p.item, col);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
      const beam = buildBeam({ color: col, h: 2.6, r: 0.24, tier: 0 });
      beam.position.y = -0.3;
      g.add(core, halo, beam);
      g.userData.beam = beam;
      return g;
    }
    const g = new THREE.Group();
    const base = calco('forziere', () => forziere().base), lid = calco('coperchio', () => forziere().lid);
    g.add(base, lid);
    g.userData.lid = lid;
    if (p.loot) {
      const beam = buildBeam({ color: '#ffd23f', h: 5, r: 0.42, tier: 1 });
      g.add(beam);
      g.userData.beam = beam;
    }
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.PI;
    return g;
  }

  private updateFx(dt: number) {
    if (this.tickers.length) {
      // sul posto: chi parte da dentro un altro (dopo, ogni) resta in coda per il prossimo fotogramma
      const T = this.tickers, n = T.length;
      let j = 0;
      for (let i = 0; i < T.length; i++) if (i >= n || T[i](dt)) T[j++] = T[i];
      T.length = j;
    }
    this.skillFx.update(dt);
    this.fendenti.tick(dt);
    this.pixfx.tick(dt);
    // l'energia di colonne e fasci scorre sempre verso l'alto
    energyTex().offset.y -= dt * 1.8;
    // particelle
    let n = 0;
    let np = 0;
    const alive: Particle[] = [];
    const camQ = this.camera.quaternion;
    const fade = new THREE.Color();
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.max) continue;
      p.vy -= (p.g ?? 9) * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.03, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.vx *= 0.96;
      p.vz *= 0.96;
      if (p.puff === undefined) {
        // colori spenti e scuri = polvere, fumo, terra; tutto il resto è luce
        p.color.getHSL(this.hsl);
        p.puff = this.hsl.s < 0.35 && this.hsl.l < 0.72;
        p.spin = (Math.random() - 0.5) * 4;
      }
      const k = 1 - p.life / p.max;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.quaternion.copy(camQ);
      this.dummy.rotateZ(p.life * (p.spin ?? 0));
      if (p.puff) {
        // lo sbuffo si allarga mentre si dirada
        const largo = p.size * (1.5 + (1 - k) * 1.1);
        // la profondità della scala, che un cartello non usa, porta allo shader quanta vita resta
        this.dummy.scale.set(largo, largo, k);
        this.dummy.updateMatrix();
        this.puffMesh.setMatrixAt(np, this.dummy.matrix);
        this.puffMesh.setColorAt(np, fade.copy(p.color).multiplyScalar(0.55 + k * 0.45));
        np++;
      } else {
        // la luce si spegne e si stringe: brilla forte all'inizio
        this.dummy.scale.setScalar(p.size * 2.8 * (0.35 + k * 0.65));
        this.dummy.updateMatrix();
        this.pMesh.setMatrixAt(n, this.dummy.matrix);
        this.pMesh.setColorAt(n, fade.copy(p.color).multiplyScalar(0.25 + k * 0.95));
        n++;
      }
      alive.push(p);
    }
    this.particles = alive;
    this.pMesh.count = n;
    this.puffMesh.count = np;
    this.pMesh.visible = n > 0;
    this.puffMesh.visible = np > 0;
    for (const pm of [this.pMesh, this.puffMesh]) spedisciIstanze(pm);

    for (const c of this.circles) {
      c.t += dt;
      const k = Math.min(1, c.t / c.max);
      c.mesh.scale.setScalar(c.r * backOut(Math.min(1, k * 3), 1.6) * (1 + k * 0.15));
      c.mesh.rotation.y += c.spin * dt;
      for (const m of c.mesh.children) {
        const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.userData.base ??= mat.opacity;
        mat.opacity = (mat.userData.base as number) * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
        // l'anello interno gira al contrario: due ingranaggi di luce
        if (m.userData.counter) m.rotation.y -= c.spin * 2.4 * dt;
      }
      if (k >= 1) {
        disposeTree(c.mesh);
      }
    }
    this.circles = this.circles.filter((c) => c.t < c.max);
    for (const b of this.bolts) {
      b.t += dt;
      (b.line.material as THREE.LineBasicMaterial).opacity = 1 - b.t / 0.3;
    }
    for (const c of this.columns) {
      c.t += dt;
      const k = c.t / 0.9;
      // si accende di scatto, poi si stringe e sale mentre i fili scorrono verso l'alto
      const up = easeOutCubic(Math.min(1, k * 4));
      c.mesh.scale.set(1.2 - k * 0.8, up * (1 + k * 0.4), 1.2 - k * 0.8);
      c.mesh.children.forEach((m, i) => {
        const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.userData.base ??= mat.opacity;
        mat.opacity = (mat.userData.base as number) * (1 - k);
        if (i === 1) m.rotation.y += dt * 3;
      });
    }
    this.columns = this.columns.filter((c) => {
      if (c.t < 0.9) return true;
      this.scene.remove(c.mesh);
      c.mesh.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (!mat) return;
        if (mat.map && !mat.map.userData.shared) mat.map.dispose();
        mat.dispose();
        if (!(o as THREE.Mesh).geometry.userData.shared) (o as THREE.Mesh).geometry.dispose();
      });
      return false;
    });
    this.bolts = this.bolts.filter((b) => {
      if (b.t < 0.3) return true;
      disposeTree(b.line);
      return false;
    });
  }

  private updateFloaters(dt: number) {
    // la misura è già nota: chiederla alla finestra costringe il browser a rifare l'impaginazione
    const w = this.sizeW;
    const h = this.sizeH;
    this.floaters = this.floaters.filter((f) => {
      f.t += dt;
      if (f.t >= f.max) {
        f.el.remove();
        return false;
      }
      const k = f.t / f.max;
      if (f.rise > 1.2) {
        // scritte degli oggetti: ferme sullo schermo dove sono nate, salgono piano solo verso l'alto
        if (f.sx === undefined || f.sy === undefined) {
          this.tmp.set(f.x, f.y, f.z).project(this.camera);
          f.sx = (this.tmp.x * 0.5 + 0.5) * w;
          f.sy = (-this.tmp.y * 0.5 + 0.5) * h;
        }
        const up = k * Math.min(70, h * 0.16);
        const sc = 0.85 + 0.15 * Math.min(1, k / 0.06);
        f.el.style.transform = `translate(${f.sx.toFixed(1)}px, ${(f.sy - up).toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
        f.el.style.opacity = String(k < 0.04 ? k / 0.04 : k > 0.62 ? (1 - k) / 0.38 : 1);
        return true;
      }
      // sale veloce e rallenta, scivolando di lato: un arco, non una linea retta
      const rise = f.rise > 1.2 ? k : easeOutCubic(k);
      this.tmp.set(f.x + f.dir * rise * 0.45, f.y + rise * f.rise, f.z).project(this.camera);
      const x = (this.tmp.x * 0.5 + 0.5) * w;
      const y = (-this.tmp.y * 0.5 + 0.5) * h;
      // compare con un rimbalzo oltre la misura, senza scatti
      const sc = 0.5 + 0.5 * backOut(Math.min(1, k / 0.22), f.pop);
      f.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      // le scritte degli oggetti restano piene per circa 4 secondi e poi sfumano piano
      const fadeFrom = f.rise > 1.2 ? 0.62 : 0.7;
      f.el.style.opacity = String(k > fadeFrom ? (1 - k) / (1 - fadeFrom) : 1);
      return true;
    });
  }
}
