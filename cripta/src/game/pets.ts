// Compagni animali: chi sono, cosa costano, come seguono la squadra e come aiutano in battaglia.
// Niente grafica (il modello è in render/pets.ts). Il motore (combat.ts) chiama `updatePet` per
// ogni unità di tipo 'compagno' e passa da `World.petApi` per muoverla e colpire.
import type { GameEvent, HeroSlot, Unit, World } from './combat';
import type { Profile } from './save';
import type { Offer, Bought } from './shops';

export type PetSpecies = 'lupo' | 'corvo' | 'gatto' | 'cinghiale' | 'gufo' | 'draghetto' | 'ares';

export interface PetDef {
  id: PetSpecies;
  name: string;
  /** nome che riceve appena comprato */
  defaultName: string;
  desc: string;
  /** il suo dono, in breve */
  perk: string;
  price: number;
  fame: number;
  /** vita e attacco come frazione di quelli dell'eroe che segue */
  hp: number;
  atk: number;
  spd: number;
  r: number;
  /** portata del morso o dello sputo (caselle oltre i raggi) */
  range: number;
  /** attacchi al secondo */
  rate: number;
  crit: number;
  /** vola: passa sopra muri e alberi */
  fly: boolean;
  color: string;
  /** non si compra: è un dono (Ares lo lascia alla sua sconfitta) */
  gift?: boolean;
}

export const PETS: PetDef[] = [
  { id: 'lupo', name: 'Lupo grigio', defaultName: 'Zanna', desc: 'Fedele e instancabile, morde e non molla.', perk: 'Il morso rallenta i nemici.', price: 600, fame: 1, hp: 0.55, atk: 0.22, spd: 4.4, r: 0.3, range: 0.45, rate: 1.1, crit: 0.05, fly: false, color: '#9aa5b1' },
  { id: 'corvo', name: 'Corvo', defaultName: 'Gracchio', desc: 'Vola avanti, becca gli occhi e porta a casa tutto ciò che luccica.', perk: 'Trova monete mentre esplori.', price: 500, fame: 1, hp: 0.3, atk: 0.15, spd: 5, r: 0.22, range: 0.5, rate: 1.4, crit: 0.08, fly: true, color: '#2a2a33' },
  { id: 'gatto', name: 'Gatto selvatico', defaultName: 'Ombra', desc: 'Silenzioso, sornione, artigli come rasoi.', perk: 'Colpi critici frequenti.', price: 700, fame: 3, hp: 0.4, atk: 0.2, spd: 4.6, r: 0.24, range: 0.4, rate: 1.5, crit: 0.35, fly: false, color: '#8a6a48' },
  { id: 'cinghiale', name: 'Cinghialetto', defaultName: 'Tartufo', desc: 'Piccolo ma testardo: carica a testa bassa.', perk: 'La carica spinge via i nemici.', price: 800, fame: 4, hp: 0.8, atk: 0.22, spd: 4, r: 0.32, range: 0.4, rate: 0.8, crit: 0.05, fly: false, color: '#6b4a34' },
  { id: 'gufo', name: 'Gufo reale', defaultName: 'Saggio', desc: 'Vede al buio e sente l’oro sotto terra.', perk: 'Cura piano la squadra e fiuta i tesori.', price: 900, fame: 5, hp: 0.35, atk: 0.12, spd: 4.6, r: 0.24, range: 0.5, rate: 1, crit: 0.05, fly: true, color: '#b08a5a' },
  { id: 'draghetto', name: 'Draghetto di brace', defaultName: 'Favilla', desc: 'Un cucciolo di drago dei Picchi di Cenere. Sputa scintille.', perk: 'Sputa fuoco che brucia.', price: 1600, fame: 8, hp: 0.5, atk: 0.24, spd: 4.4, r: 0.28, range: 2.6, rate: 0.9, crit: 0.05, fly: true, color: '#c8452a' },
  { id: 'ares', name: 'Aresino di brace', defaultName: 'Aresino', desc: 'Il cucciolo di Ares: un micio arancione tigrato con un fuoco tutto suo, azzurro come una fiamma fatua. Ti ha scelto dopo che hai battuto suo padre.', perk: 'Le zampate accendono fiamme azzurre che bruciano anche chi sta attorno al bersaglio.', price: 0, fame: 0, hp: 0.6, atk: 0.26, spd: 4.8, r: 0.27, range: 0.45, rate: 1.3, crit: 0.2, fly: false, color: '#ff8c1a', gift: true },
];
export const PET_BY_ID = Object.fromEntries(PETS.map((p) => [p.id, p])) as Record<PetSpecies, PetDef>;

export interface PetAccDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  /** colore per il modello */
  color: string;
  kind: 'collare' | 'bandana';
  atk?: number;
  hp?: number;
  spd?: number;
}
export const PET_ACCS: PetAccDef[] = [
  { id: 'collare', name: 'Collare di cuoio', desc: 'Con la medaglietta: vita del compagno +15%.', price: 120, color: '#7a4a22', kind: 'collare', hp: 0.15 },
  { id: 'collare-borchie', name: 'Collare borchiato', desc: 'Borchie d’ottone: attacco del compagno +15%.', price: 260, color: '#2a2224', kind: 'collare', atk: 0.15 },
  { id: 'bandana-rossa', name: 'Bandana rossa', desc: 'Fa paura a nessuno, ma corre più svelto: velocità +12%.', price: 150, color: '#c0242c', kind: 'bandana', spd: 0.12 },
  { id: 'bandana-blu', name: 'Bandana blu notte', desc: 'Ricamata con le stelle: vita +8% e attacco +8%.', price: 220, color: '#26407a', kind: 'bandana', hp: 0.08, atk: 0.08 },
];
export const PET_ACC_BY_ID = Object.fromEntries(PET_ACCS.map((a) => [a.id, a])) as Record<string, PetAccDef>;

/** Cibo per compagni: fa crescere il legame (e il livello del compagno). */
export const PET_FOOD = { id: 'bocconcino', name: 'Bocconcini di carne', price: 30, bond: 35 } as const;

/** Un compagno posseduto (nel profilo). */
export interface OwnedPet {
  sp: PetSpecies;
  name: string;
  acc?: string;
  /** legame: cresce con carezze e bocconcini, dà i livelli */
  bond: number;
}

/** Quello che serve per far comparire un compagno nel mondo (anche dall'altro giocatore). */
export interface PetSpec {
  sp: PetSpecies;
  name: string;
  acc?: string;
  lvl: number;
}

/** Stato del compagno sull'unità: va anche all'altro giocatore (per disegnarlo). */
export interface PetState {
  sp: PetSpecies;
  name: string;
  acc?: string;
  lvl: number;
  /** secondi (interi) di riposo dopo essere stato abbattuto */
  rest: number;
  /** secondi di coccole (si siede e fa le fusa) */
  pat: number;
}

export const PET_MAX_LVL = 5;
export const BOND_PER_LVL = 100;
export const PET_REST = 20;
export const PET_NAME_MAX = 14;

export function petLevel(bond: number): number {
  return Math.max(1, Math.min(PET_MAX_LVL, 1 + Math.floor(Math.max(0, bond) / BOND_PER_LVL)));
}

export function cleanPetName(s: unknown, fallback: string): string {
  if (typeof s !== 'string') return fallback;
  const t = s.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, PET_NAME_MAX);
  return t || fallback;
}

/** Il compagno attivo del profilo, pronto da far comparire (null: nessuno). */
export function activePetSpec(p: Profile): PetSpec | null {
  const pets = p.pets ?? [];
  const i = p.activePet ?? -1;
  const o = pets[i];
  if (!o) return null;
  return { sp: o.sp, name: o.name, acc: o.acc, lvl: petLevel(o.bond) };
}

/** Pulisce la parte dei compagni di un profilo caricato. */
export function cleanPets(p: Profile): void {
  const raw = Array.isArray(p.pets) ? p.pets : [];
  p.pets = raw
    .filter((o): o is OwnedPet => !!o && typeof o === 'object' && typeof (o as OwnedPet).sp === 'string' && !!PET_BY_ID[(o as OwnedPet).sp])
    .slice(0, 20)
    .map((o) => ({ sp: o.sp, name: cleanPetName(o.name, PET_BY_ID[o.sp].defaultName), acc: typeof o.acc === 'string' && PET_ACC_BY_ID[o.acc] ? o.acc : undefined, bond: typeof o.bond === 'number' && isFinite(o.bond) ? Math.max(0, Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond)) : 0 }));
  for (const o of p.pets) if (o.acc === undefined) delete o.acc;
  const a = p.activePet;
  p.activePet = typeof a === 'number' && Number.isInteger(a) && a >= 0 && a < p.pets.length ? a : p.pets.length ? 0 : undefined;
  if (p.activePet === undefined) delete p.activePet;
  p.petFood = typeof p.petFood === 'number' && isFinite(p.petFood) ? Math.max(0, Math.min(99, Math.floor(p.petFood))) : 0;
  p.petAccs = Array.isArray(p.petAccs) ? [...new Set(p.petAccs.filter((x) => typeof x === 'string' && PET_ACC_BY_ID[x]))] : [];
  // il dono di Ares è uno solo: se ne restassero due (salvataggi vecchi), tiene il primo
  const firstAres = p.pets.findIndex((o) => o.sp === 'ares');
  if (firstAres >= 0) {
    p.aresCub = true;
    const act = p.pets[p.activePet ?? -1];
    p.pets = p.pets.filter((o, i) => o.sp !== 'ares' || i === firstAres);
    const ai = act ? p.pets.indexOf(act) : -1;
    p.activePet = ai >= 0 ? ai : p.pets.length ? 0 : undefined;
    if (p.activePet === undefined) delete p.activePet;
  }
  if (p.aresCub !== true) delete p.aresCub;
}

/** Ares sconfitto: la prima volta lascia il suo cucciolo, che si unisce subito alla squadra. */
export function giveAresCub(p: Profile): string | null {
  if (p.aresCub) return null;
  const d = PET_BY_ID.ares;
  const pets = (p.pets ??= []);
  if (pets.some((o) => o.sp === 'ares')) {
    p.aresCub = true;
    return null;
  }
  p.aresCub = true;
  pets.push({ sp: 'ares', name: d.defaultName, bond: 0 });
  p.activePet = pets.length - 1;
  return d.defaultName;
}

/** Un bocconcino al compagno attivo: più legame. */
export function feedPet(p: Profile): string | null {
  const o = (p.pets ?? [])[p.activePet ?? -1];
  if (!o) return 'Non hai un compagno';
  if ((p.petFood ?? 0) <= 0) return 'Non hai bocconcini: li vende Ottavia';
  const before = petLevel(o.bond);
  p.petFood = (p.petFood ?? 0) - 1;
  o.bond = Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond + PET_FOOD.bond);
  const after = petLevel(o.bond);
  return after > before ? `${o.name} sale al livello ${after}!` : null;
}

/** Una carezza: un po' di legame. */
export function patPet(p: Profile): boolean {
  const o = (p.pets ?? [])[p.activePet ?? -1];
  if (!o) return false;
  const before = petLevel(o.bond);
  o.bond = Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond + 4);
  return petLevel(o.bond) > before;
}

// ───────────────────────── bottega di Ottavia ─────────────────────────

export function petOffers(p: Profile): Offer[] {
  const out: Offer[] = [];
  const owned = new Set((p.pets ?? []).map((o) => o.sp));
  for (const d of PETS) {
    if (d.gift) continue;
    out.push({
      id: `pet:${d.id}`,
      name: d.name,
      desc: `${d.desc} ${d.perk}`,
      price: d.price,
      tag: 'compagno',
      owned: owned.has(d.id),
      locked: p.fame < d.fame ? `serve fama ${d.fame}` : undefined,
    });
  }
  out.push({ id: 'pet-food', name: PET_FOOD.name, desc: `Rafforzano il legame: il compagno sale di livello. Ne hai ${p.petFood ?? 0}.`, price: PET_FOOD.price, tag: 'cibo', locked: (p.petFood ?? 0) >= 99 ? 'ne hai troppi' : undefined });
  for (const a of PET_ACCS) out.push({ id: `acc:${a.id}`, name: a.name, desc: a.desc, price: a.price, tag: a.kind, owned: (p.petAccs ?? []).includes(a.id) });
  return out;
}

/** Comprato alla bottega di Ottavia (le monete sono già state tolte). */
export function buyPetOffer(id: string, p: Profile): Bought | string {
  if (id.startsWith('pet:')) {
    const d = PET_BY_ID[id.slice(4) as PetSpecies];
    if (!d || d.gift) return 'Non c’è più';
    const pets = (p.pets ??= []);
    pets.push({ sp: d.id, name: d.defaultName, bond: 0 });
    // il primo compagno viene subito con te; gli altri aspettano nel serraglio di casa
    if (p.activePet === undefined) p.activePet = pets.length - 1;
    return { msg: `${d.name} è tuo! Si chiama ${d.defaultName}: puoi cambiargli nome toccandolo`, pet: true };
  }
  if (id === 'pet-food') {
    p.petFood = (p.petFood ?? 0) + 1;
    return { msg: `Bocconcini: ne hai ${p.petFood}` };
  }
  if (id.startsWith('acc:')) {
    const a = PET_ACC_BY_ID[id.slice(4)];
    if (!a) return 'Non c’è più';
    (p.petAccs ??= []).push(a.id);
    // va subito al compagno attivo se non ha già qualcosa addosso
    const o = (p.pets ?? [])[p.activePet ?? -1];
    if (o && !o.acc) o.acc = a.id;
    return { msg: `${a.name}: ${o && o.acc === a.id ? `lo indossa ${o.name}` : 'mettilo dal menu del compagno'}`, pet: true };
  }
  return 'Non c’è più';
}

// ───────────────────────── nel mondo ─────────────────────────

/** Accessi al motore che servono ai compagni (vedi World.petApi). */
export interface PetApi {
  newUnit(defId: string, x: number, z: number): Unit;
  move(u: Unit, dx: number, dz: number): boolean;
  stun(u: Unit, t: number): void;
  slow(u: Unit, t: number, amt: number): void;
  burn(u: Unit, t: number, dps: number): void;
  push(src: { x: number; z: number }, u: Unit, amount: number): void;
  freeSpot(x: number, z: number, r: number): { x: number; z: number };
  coins(x: number, z: number, value: number): void;
  solid(x: number, z: number): boolean;
  /** un cerchio di raggio r lì tocca un muro */
  blocked(x: number, z: number, r: number): boolean;
  rand(): number;
}

/** stato interno (non va in rete): velocità della molla, bersaglio, tempi */
interface Mem {
  vx: number;
  vz: number;
  tgt: number;
  hitT: number;
  rest: number;
  perkT: number;
  stuckT: number;
  lastD: number;
  healT: number;
}
const MEM = new WeakMap<Unit, Mem>();
function mem(u: Unit): Mem {
  let m = MEM.get(u);
  if (!m) MEM.set(u, (m = { vx: 0, vz: 0, tgt: -1, hitT: -1, rest: 0, perkT: 20, stuckT: 0, lastD: 0, healT: 0 }));
  return m;
}

const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

/** L'eroe in campo del giocatore a cui appartiene il compagno. */
export function leaderOf(w: World, u: Unit): Unit | null {
  if (u.pteam === w.team) return w.hero;
  if (w.p2 && u.pteam === w.p2.team) return w.p2.hero;
  return null;
}

/** Il compagno di una squadra nel mondo, se c'è. */
export function petOf(w: World, team: HeroSlot[]): Unit | null {
  return w.units.find((u) => u.kind === 'compagno' && u.pteam === team && !u.dead) ?? null;
}

/** Fa comparire (o cambia, o toglie con null) il compagno di una squadra accanto al suo eroe. */
export function spawnPet(w: World, team: HeroSlot[], spec: PetSpec | null): Unit | null {
  const old = petOf(w, team);
  const keepPos = old ? { x: old.x, z: old.z, face: old.face } : null;
  if (old) {
    old.dead = true;
    w.units = w.units.filter((u) => u !== old);
  }
  if (!spec || !PET_BY_ID[spec.sp] || !w.open) return null;
  const leader = team === w.team ? w.hero : w.p2 && w.p2.team === team ? w.p2.hero : null;
  if (!leader) return null;
  const d = PET_BY_ID[spec.sp];
  const api = w.petApi;
  const spot = keepPos ?? api.freeSpot(leader.x - Math.sin(leader.face) * 1.2, leader.z - Math.cos(leader.face) * 1.2, d.r);
  const u = api.newUnit(d.id, spot.x, spot.z);
  u.pteam = team;
  u.face = keepPos?.face ?? leader.face;
  u.r = d.r;
  u.awake = true;
  const acc = spec.acc ? PET_ACC_BY_ID[spec.acc] : undefined;
  const lv = Math.max(1, Math.min(PET_MAX_LVL, spec.lvl | 0));
  const slot = team[0];
  const baseHp = slot ? slot.stats.hp : 300;
  const baseAtk = slot ? slot.stats.atk : 30;
  u.maxHp = u.hp = Math.round(baseHp * d.hp * (1 + 0.12 * (lv - 1)) * (1 + (acc?.hp ?? 0)));
  u.atk = baseAtk * d.atk * (1 + 0.1 * (lv - 1)) * (1 + (acc?.atk ?? 0));
  u.def = slot ? slot.stats.def * 0.5 : 2;
  u.spd = d.spd * (1 + (acc?.spd ?? 0));
  u.rate = d.rate;
  u.range = d.range;
  u.crit = d.crit;
  u.ranged = d.range > 1;
  u.attackCd = 0.5;
  u.pet = { sp: d.id, name: cleanPetName(spec.name, d.defaultName), acc: acc?.id, lvl: lv, rest: 0, pat: 0 };
  if (!u.pet.acc) delete u.pet.acc;
  w.units.push(u);
  if (!keepPos) w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.7, color: '#ffe6b8' });
  return u;
}

/** Il compagno viene abbattuto: non muore, si sdraia a riposare e poi torna. */
export function petDown(w: World, u: Unit) {
  const m = mem(u);
  if (m.rest > 0) return;
  m.rest = PET_REST;
  m.tgt = -1;
  m.hitT = -1;
  u.hp = 1;
  u.stun = 0;
  u.burn = 0;
  u.bleed = 0;
  u.slow = 0;
  u.moving = false;
  if (u.pet) (u.pet.rest = PET_REST), (u.pet.pat = 0);
  w.events.push({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il compagno'} è stremato e si riposa`, color: '#ffd8a0' });
}

export function petResting(u: Unit): boolean {
  return !!u.pet && u.pet.rest > 0;
}

/** Una carezza: il compagno si siede, fa le fusa e ringrazia. */
export function petPat(w: World, u: Unit) {
  if (!u.pet || u.pet.rest > 0) return;
  u.pet.pat = 2.2;
  mem(u).vx = mem(u).vz = 0;
  u.moving = false;
  const l = leaderOf(w, u);
  if (l) u.face = Math.atan2(l.x - u.x, l.z - u.z);
  w.events.push({ k: 'testo', x: u.x, z: u.z, text: '♥', color: '#ff7aa8' });
}

const PERK_TEXT: Partial<Record<PetSpecies, string>> = { lupo: 'Morso!', gatto: 'Graffio!', cinghiale: 'Carica!', corvo: 'Becco!', gufo: 'Artigli!', draghetto: 'Fuoco!', ares: 'Fuoco fatuo!' };

/** Un passo del compagno: segue l'eroe come una molla, combatte i nemici vicini, usa il suo dono. */
export function updatePet(w: World, u: Unit, dt: number) {
  const p = u.pet;
  const leader = leaderOf(w, u);
  if (!p || !leader) {
    // il suo giocatore se n'è andato
    u.dead = true;
    return;
  }
  const d = PET_BY_ID[p.sp];
  const m = mem(u);
  const api = w.petApi;
  if (p.pat > 0) p.pat = Math.max(0, p.pat - dt);
  // riposo dopo essere stato abbattuto: sdraiato, si rimette piano in forze
  if (m.rest > 0) {
    m.rest -= dt;
    u.hp = Math.min(u.maxHp, 1 + (u.maxHp - 1) * (1 - Math.max(0, m.rest) / PET_REST));
    u.moving = false;
    const s = Math.max(0, Math.ceil(m.rest));
    if (s !== p.rest) p.rest = s;
    // se l'eroe si allontana parecchio, lo raggiunge (sempre sdraiato) per non perdersi
    if (dist(u.x, u.z, leader.x, leader.z) > 16) teleport(w, u, leader, d);
    if (m.rest <= 0) {
      m.rest = 0;
      p.rest = 0;
      u.hp = u.maxHp;
      w.events.push({ k: 'testo', x: u.x, z: u.z, text: `${p.name} è di nuovo in piedi!`, color: '#9fe7ff' });
    }
    return;
  }
  const dl = dist(u.x, u.z, leader.x, leader.z);
  // troppo lontano (salti, pietre del viaggio, porte): ricompare accanto all'eroe
  if (dl > 14 || (dl > 6 && m.stuckT > 1.6) || m.stuckT > 2.5) {
    teleport(w, u, leader, d);
    return;
  }
  // incastrato in un muro o in un albero (spinte, salti): esce nel posto libero più vicino
  if (!d.fly && api.blocked(u.x, u.z, u.r)) {
    const p2 = api.freeSpot(u.x, u.z, u.r);
    u.x = p2.x;
    u.z = p2.z;
  }
  // dono passivo: il gufo cura e fiuta tesori, il corvo trova monete
  perkTick(w, u, leader, d, m, dt);
  if (p.pat > 0) {
    u.moving = false;
    m.vx *= 0.8;
    m.vz *= 0.8;
    return;
  }
  u.attackCd -= dt;
  // il colpo parte dopo la carica (anticipazione dell'animazione)
  if (m.hitT >= 0) {
    m.hitT -= dt;
    if (m.hitT < 0) strike(w, u, d, m);
  }
  const foe = pickFoe(w, u, leader, m);
  let tx: number;
  let tz: number;
  let maxSpd = u.spd * (u.slow > 0 ? 1 - u.slowAmt : 1);
  if (u.stun > 0 || u.freeze > 0) {
    u.moving = false;
    return;
  }
  if (foe) {
    const fd = dist(u.x, u.z, foe.x, foe.z);
    const reach = u.range + u.r + foe.r;
    u.face = Math.atan2(foe.x - u.x, foe.z - u.z);
    if (fd <= reach + 0.05) {
      // a portata: fermo, colpisce quando è pronto
      m.vx *= 0.7;
      m.vz *= 0.7;
      if (u.attackCd <= 0 && m.hitT < 0) {
        u.attackCd = 1 / u.rate;
        u.atkAnim = 0;
        m.hitT = 0.2;
      }
      tx = u.x;
      tz = u.z;
    } else {
      // si avvicina fino alla portata, girando attorno al nemico dal lato dell'eroe
      const k = (fd - reach * 0.85) / fd;
      tx = u.x + (foe.x - u.x) * k;
      tz = u.z + (foe.z - u.z) * k;
      maxSpd *= 1.25;
    }
  } else {
    // posto dietro l'eroe, un po' di lato: non intralcia la strada e resta in vista
    const side = (u.id % 2 ? 1 : -1) * 0.75;
    const f = leader.face;
    const back = leader.moving ? 1.35 : 1.05;
    tx = leader.x - Math.sin(f) * back + Math.cos(f) * side;
    tz = leader.z - Math.cos(f) * back - Math.sin(f) * side;
    // corre di più se è rimasto indietro
    if (dl > 3.5) maxSpd *= 1.6;
    else if (dl > 2) maxSpd *= 1.2;
  }
  // bloccato da un albero o uno spigolo: gira attorno all'ostacolo, di lato
  if (m.stuckT > 0.3 && !d.fly) {
    const ang = (m.stuckT % 2.4 < 1.2 ? 1 : -1) * (u.id % 2 ? 1.2 : -1.2);
    const ox = tx - u.x;
    const oz = tz - u.z;
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    tx = u.x + ox * c - oz * sn;
    tz = u.z + ox * sn + oz * c;
  }
  // molla smorzata verso il punto: parte morbido, frena senza oscillare
  const K = foe ? 30 : 16;
  const C = 2 * Math.sqrt(K) * 0.95;
  m.vx += (K * (tx - u.x) - C * m.vx) * dt;
  m.vz += (K * (tz - u.z) - C * m.vz) * dt;
  const sp = Math.hypot(m.vx, m.vz);
  if (sp > maxSpd) (m.vx *= maxSpd / sp), (m.vz *= maxSpd / sp);
  const speed = Math.min(sp, maxSpd);
  const before = { x: u.x, z: u.z };
  if (speed > 0.05) {
    if (d.fly) {
      u.x += m.vx * dt;
      u.z += m.vz * dt;
    } else api.move(u, m.vx * dt, m.vz * dt);
  }
  const movedD = dist(before.x, before.z, u.x, u.z);
  u.moving = movedD / Math.max(1e-4, dt) > 0.35;
  if (u.moving && !foe) u.face = Math.atan2(m.vx, m.vz);
  else if (!foe && !u.moving && dl < 3) {
    // fermo: si gira piano verso l'eroe
    const want = Math.atan2(leader.x - u.x, leader.z - u.z);
    let da = want - u.face;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    u.face += da * Math.min(1, dt * 3);
  }
  // bloccato contro un muro mentre vorrebbe muoversi
  if (speed > 1 && movedD < speed * dt * 0.3) m.stuckT += dt;
  else if (movedD > speed * dt * 0.6) m.stuckT = Math.max(0, m.stuckT - dt);
}

function teleport(w: World, u: Unit, leader: Unit, d: PetDef) {
  const m = mem(u);
  const spot = w.petApi.freeSpot(leader.x - Math.sin(leader.face) * 1.1, leader.z - Math.cos(leader.face) * 1.1, d.r);
  w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.5, color: '#ffe6b8' });
  u.x = spot.x;
  u.z = spot.z;
  m.vx = m.vz = 0;
  m.stuckT = 0;
  m.tgt = -1;
  w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.6, color: '#ffe6b8' });
}

/** Il nemico da attaccare: solo quelli già in battaglia vicino all'eroe (non sveglia i campi). */
function pickFoe(w: World, u: Unit, leader: Unit, m: Mem): Unit | null {
  if (m.tgt >= 0) {
    const t = w.units.find((o) => o.id === m.tgt);
    if (t && !t.dead && t.team === 'mostri' && t.awake && dist(t.x, t.z, leader.x, leader.z) < 8) return t;
    m.tgt = -1;
  }
  let best: Unit | null = null;
  let bd = 7;
  for (const o of w.units) {
    if (o.dead || o.team !== 'mostri' || !o.awake || o.returning) continue;
    const dl = dist(o.x, o.z, leader.x, leader.z);
    if (dl > 6.5) continue;
    const dd = dist(o.x, o.z, u.x, u.z);
    if (dd < bd) (bd = dd), (best = o);
  }
  if (best) m.tgt = best.id;
  return best;
}

/** Il colpo arriva: danno e dono della specie. */
function strike(w: World, u: Unit, d: PetDef, m: Mem) {
  const t = w.units.find((o) => o.id === m.tgt);
  if (!t || t.dead) return;
  const api = w.petApi;
  if (dist(u.x, u.z, t.x, t.z) > u.range + u.r + t.r + 0.5) return;
  let mul = 1;
  if (d.id === 'cinghiale') mul = 1.2;
  if (d.id === 'draghetto') mul = 0.7;
  const dmg = w.damage(u, t, u.atk * mul, { fromHit: true, color: d.id === 'draghetto' ? '#ff8a3c' : d.id === 'ares' ? '#6ad0ff' : '#ffe6b8' });
  if (dmg <= 0 || t.dead) return;
  if (d.id === 'lupo') api.slow(t, 2, 0.4);
  else if (d.id === 'cinghiale') {
    api.push(u, t, 1.3);
    api.stun(t, 0.3);
  } else if (d.id === 'draghetto') {
    api.burn(t, 3, u.atk * 0.3);
    w.events.push({ k: 'boom', x: t.x, z: t.z, r: 0.5, color: '#ff8a3c' });
  } else if (d.id === 'ares') {
    // zampata di fuoco fatuo: il bersaglio prende fuoco e la fiammata azzurra lambisce chi gli sta attorno
    api.burn(t, 3, u.atk * 0.25);
    w.events.push({ k: 'boom', x: t.x, z: t.z, r: 1.1, color: '#6ad0ff' });
    for (const o of w.units) {
      if (o === t || o.dead || o.team !== t.team || o.kind === 'compagno') continue;
      if (dist(o.x, o.z, t.x, t.z) > 1.6 + o.r) continue;
      w.damage(u, o, u.atk * 0.45, { fromHit: true, color: '#6ad0ff' });
      if (!o.dead) api.burn(o, 2, u.atk * 0.15);
    }
  }
  if (api.rand() < 0.12) w.events.push({ k: 'testo', x: u.x, z: u.z, text: PERK_TEXT[d.id] ?? '!', color: '#ffe6b8' });
  w.events.push({ k: 'suono', s: d.id === 'draghetto' || d.id === 'ares' ? 'fuoco' : d.fly ? 'ali' : 'morso' });
}

/** Doni che non c'entrano col morso: cure del gufo, tesori, monete del corvo. */
function perkTick(w: World, u: Unit, leader: Unit, d: PetDef, m: Mem, dt: number) {
  const ev = (e: GameEvent) => w.events.push(e);
  if (d.id === 'gufo' && !leader.dead && leader.hp < leader.maxHp) {
    m.healT += dt;
    if (m.healT >= 2) {
      m.healT = 0;
      w.heal(leader, leader.maxHp * 0.012 * (1 + 0.1 * ((u.pet?.lvl ?? 1) - 1)));
    }
  }
  m.perkT -= dt;
  if (m.perkT > 0) return;
  const fighting = m.tgt >= 0;
  if (fighting) {
    m.perkT = 5;
    return;
  }
  if (d.id === 'corvo') {
    m.perkT = 35 + w.petApi.rand() * 20;
    if (!leader.moving && w.petApi.rand() < 0.3) return;
    const value = 2 + Math.floor(w.petApi.rand() * (3 + (u.pet?.lvl ?? 1)));
    w.petApi.coins(u.x, u.z, value);
    ev({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il corvo'} ha trovato ${value} monete!`, color: '#ffd23f' });
    ev({ k: 'suono', s: 'moneta' });
  } else if (d.id === 'gufo') {
    m.perkT = 45;
    // il forziere chiuso più vicino entro 40 caselle
    let best: { x: number; z: number } | null = null;
    let bd = 40;
    for (const pk of w.pickups) {
      if (pk.kind !== 'forziere' || pk.open || !pk.loot) continue;
      const dd = dist(pk.x, pk.z, leader.x, leader.z);
      if (dd < bd && dd > 4) (bd = dd), (best = pk);
    }
    if (best) ev({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il gufo'}: tesoro a ${dirName(best.x - leader.x, best.z - leader.z)}!`, color: '#ffd23f' });
  } else m.perkT = 60;
}

/** Punto cardinale verso cui guarda un vettore (z cresce verso sud sulla mappa). */
export function dirName(dx: number, dz: number): string {
  const a = Math.atan2(dx, -dz); // 0 = nord, in senso orario
  const names = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  return names[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}
