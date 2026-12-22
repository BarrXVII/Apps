// Feste del villaggio: la festaiola col suo banco, le sfide di ogni festa e le ricompense.
// Solo regole (niente grafica né DOM): main.ts le mette in scena, ui/feste.ts disegna i minigiochi.
import { walkable } from './dungeon';
import type { OverworldData } from './overworld';
import { NPCS } from './quests';
import { ITEM_BY_ID, addItem, effectLines, roomFor, stashPut } from './items';
import type { Offer } from './shops';
import type { Profile } from './save';
import { festaKey, type FestaDef } from './calendar';
import { FESTAIOLO } from './schedule';

// la festaiola: arriva in piazza solo nei giorni di festa, col suo banco di cose buone
NPCS[FESTAIOLO] ??= {
  id: FESTAIOLO,
  name: 'Gelsomina',
  title: 'Festaiola',
  look: { base: 'nina', hat: 'chignon', weapon: 'nessuna', main: '#c8385a', second: '#ffd166', trim: '#7dd0ff', skin: '#e0b090', extras: ['borsa'] },
  lines: ['Musica, dolci e lanterne! Una festa senza Gelsomina non è una festa.', 'Vengo da lontano, ma per le feste di Pietranera non manco mai.'],
};

/** Semplice generatore deterministico (stesso anno → stesse zucche per tutti). */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Posti sparsi per il villaggio, su caselle libere, lontani fra loro (zucche nascoste, lanterne). */
export function villageSpots(d: OverworldData, center: { x: number; y: number }, seed: number, n: number, rMin: number, rMax: number, gap: number): { x: number; y: number }[] {
  const r = rng(seed);
  const out: { x: number; y: number }[] = [];
  for (let k = 0; k < 4000 && out.length < n; k++) {
    const a = r() * Math.PI * 2;
    const dist = rMin + r() * (rMax - rMin);
    const x = Math.round(center.x + Math.cos(a) * dist);
    const y = Math.round(center.y + Math.sin(a) * dist);
    if (!walkable(d, x, y) || !walkable(d, x + 1, y) || !walkable(d, x, y + 1)) continue;
    // non dentro le botteghe: le zucche stanno all'aperto
    if (d.houses.some((h) => x >= h.x - 1 && x <= h.x + h.w && y >= h.y - 1 && y <= h.y + h.h)) continue;
    // né davanti al pozzo dei Fondatori, dove si scende nei sotterranei
    if (d.pozzo && Math.hypot(d.pozzo.x - x, d.pozzo.y + 1 - y) < 4) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.y - y) < gap)) continue;
    out.push({ x, y });
  }
  return out;
}

export const HUNT_N = 8;
/** Le zucche della caccia di quest'anno. */
export function pumpkinSpots(d: OverworldData, center: { x: number; y: number }, year: number) {
  return villageSpots(d, center, 7919 * year + 31, HUNT_N, 9, 36, 7);
}

/** Zucche trovate (bit) nella caccia di quest'anno. */
export const huntKey = (f: FestaDef, tempo: number) => `${festaKey(f, tempo)}:zucche`;
export const countBits = (m: number) => {
  let c = 0;
  for (let i = 0; i < 31; i++) if (m & (1 << i)) c++;
  return c;
};

// ───────────────────────── la corsa dei lumini (Notte del Ceppo) ─────────────────────────

export const LUMINI_N = 9;
/** quanto dura la torcia appena accesa e quanto la ravviva ogni lumino (secondi) */
export const TORCIA_SECS = 26;
export const TORCIA_PIU = 9;
/** I lumini di neve di quest'anno: gli stessi per tutti e due. */
export function luminiSpots(d: OverworldData, center: { x: number; y: number }, year: number) {
  return villageSpots(d, center, 6007 * year + 5, LUMINI_N, 8, 27, 7);
}

/** La corsa: si passa accanto ai lumini prima che la torcia si spenga; ognuno la ravviva. */
export class LuminiGame {
  spots: { x: number; z: number; acceso: boolean }[];
  torcia = TORCIA_SECS;
  accesi = 0;
  over = false;
  constructor(d: OverworldData, center: { x: number; y: number }, year: number) {
    this.spots = luminiSpots(d, center, year).map((s) => ({ x: s.x + 0.5, z: s.y + 0.5, acceso: false }));
  }
  get won() {
    return this.accesi >= this.spots.length;
  }
  update(dt: number, hx: number, hz: number): { x: number; z: number }[] {
    if (this.over) return [];
    this.torcia -= dt;
    const got: { x: number; z: number }[] = [];
    for (const s of this.spots)
      if (!s.acceso && Math.hypot(s.x - hx, s.z - hz) < 1.35) {
        s.acceso = true;
        this.accesi++;
        this.torcia = Math.min(TORCIA_SECS + TORCIA_PIU, this.torcia + TORCIA_PIU);
        got.push(s);
      }
    if (this.won || this.torcia <= 0) this.over = true;
    return got;
  }
}

/** La sfida di questa festa è già stata vinta quest'anno. */
export function festaWon(p: Pick<Profile, 'feste'>, f: FestaDef, tempo: number): boolean {
  return (p.feste?.[festaKey(f, tempo)] ?? 0) >= 1;
}

/** Dà il premio della sfida (una volta per festa all'anno): restituisce il messaggio, o null se già preso. */
export function giveReward(p: Profile, f: FestaDef, tempo: number): string | null {
  if (festaWon(p, f, tempo)) return null;
  p.feste = { ...(p.feste ?? {}), [festaKey(f, tempo)]: 1 };
  p.coins += f.reward.coins;
  let n = 0;
  for (let i = 0; i < f.reward.n; i++) {
    if (addItem(p.inv, f.reward.item, 1)) n++;
    else stashPut(p.stash, f.reward.item, 1);
  }
  const it = ITEM_BY_ID[f.reward.item];
  return `${f.challenge}: vinta! ${f.reward.coins} monete e ${f.reward.n}× ${it.name}${n < f.reward.n ? ' (alcune nel forziere di casa)' : ''}`;
}

/** Il banco della festaiola: solo le cose della festa di oggi. */
export function festaOffers(p: Profile, f: FestaDef): Offer[] {
  return f.goods.map((id) => {
    const it = ITEM_BY_ID[id];
    return { id: `item:${id}`, name: it.name, desc: `${effectLines(it).join(' · ')} · solo alla ${f.name}`, price: it.price, tag: 'festa', locked: roomFor(p.inv, id) <= 0 ? 'bisaccia piena' : undefined };
  });
}

export function buyFesta(p: Profile, f: FestaDef, offer: string): string {
  const o = festaOffers(p, f).find((x) => x.id === offer);
  if (!o) return 'Non c’è più';
  if (o.locked) return o.locked;
  if (p.coins < o.price) return 'Monete insufficienti';
  const id = offer.slice(5);
  if (!addItem(p.inv, id, 1)) return 'La bisaccia è piena';
  p.coins -= o.price;
  return `${ITEM_BY_ID[id].name} nella bisaccia`;
}

// ───────────────────────── gara della zucca gigante ─────────────────────────

export interface Pumpkin {
  farmer: string;
  look: string;
  kg: number;
}

const FARMERS = ['Bortolo', 'Ermelinda', 'Tonio', 'Assunta', 'Gervasio', 'Rosina'];
const LOOKS = ['larga e schiacciata, con la buccia chiara', 'alta e storta, tutta bitorzoli', 'tonda come una luna, verde scuro alla base', 'a forma di pera, con un picciolo enorme', 'liscia e lucida, arancione acceso', 'piena di cicatrici, pesante a vista'];

/** Le tre zucche in gara quest'anno (pesi diversi, la più pesante vince). */
export function pumpkinContest(year: number): Pumpkin[] {
  const r = rng(104729 * year + 7);
  const used = new Set<number>();
  const out: Pumpkin[] = [];
  while (out.length < 3) {
    const i = Math.floor(r() * FARMERS.length);
    if (used.has(i)) continue;
    used.add(i);
    out.push({ farmer: FARMERS[i], look: LOOKS[(i + year) % LOOKS.length], kg: Math.round(180 + r() * 220) });
  }
  // niente pareggi
  if (out[1].kg === out[0].kg) out[1].kg += 7;
  if (out[2].kg === out[0].kg || out[2].kg === out[1].kg) out[2].kg += 13;
  return out;
}

export function heaviest(list: Pumpkin[]): number {
  let b = 0;
  list.forEach((p, i) => p.kg > list[b].kg && (b = i));
  return b;
}

// ───────────────────────── danza del Disgelo ─────────────────────────

export const DANCE_STEPS = 20;
export const DANCE_GOAL = 12;
/** Passo giusto se toccato entro questa finestra (secondi) dal battito. */
export const DANCE_WINDOW = 0.18;

/** Quale passo si è preso con un tocco al momento `t`: indice del battito giusto, o -1. */
export function danceHit(t: number, beats: number[], taken: Set<number>): number {
  let best = -1;
  let bd = DANCE_WINDOW;
  beats.forEach((b, i) => {
    if (taken.has(i)) return;
    const dd = Math.abs(t - b);
    if (dd <= bd) ((bd = dd), (best = i));
  });
  return best;
}

/** I battiti della danza: un giro di 20 passi con qualche contrattempo. */
export function danceBeats(seed: number, start = 2): number[] {
  const r = rng(seed);
  const out: number[] = [];
  let t = start;
  for (let i = 0; i < DANCE_STEPS; i++) {
    out.push(Math.round(t * 1000) / 1000);
    t += r() < 0.25 ? 0.4 : 0.8;
  }
  return out;
}

// ───────────────────────── lanterne volanti ─────────────────────────

export interface Lantern {
  x: number;
  z: number;
  vx: number;
  vz: number;
  caught: boolean;
  /** quota per il disegno: salgono e scendono piano */
  phase: number;
}

export const LANTERN_N = 14;
export const LANTERN_GOAL = 10;
export const LANTERN_SECS = 120;

/** La caccia alle lanterne: vagano piano per il villaggio, si prendono passandoci sotto. */
export class LanternGame {
  lanterns: Lantern[] = [];
  t = 0;
  caught = 0;
  over = false;
  constructor(
    d: OverworldData,
    private center: { x: number; y: number },
    seed: number,
  ) {
    const spots = villageSpots(d, center, seed, LANTERN_N, 5, 24, 3.5);
    const r = rng(seed + 1);
    for (const s of spots) {
      const a = r() * Math.PI * 2;
      this.lanterns.push({ x: s.x + 0.5, z: s.y + 0.5, vx: Math.cos(a) * 0.6, vz: Math.sin(a) * 0.6, caught: false, phase: r() * 6 });
    }
  }

  get left() {
    return Math.max(0, LANTERN_SECS - this.t);
  }

  /** Avanza di `dt`: restituisce le lanterne prese adesso. */
  update(dt: number, hx: number, hz: number): Lantern[] {
    if (this.over) return [];
    this.t += dt;
    const got: Lantern[] = [];
    for (const l of this.lanterns) {
      if (l.caught) continue;
      // vagano: girano piano, restano sul villaggio (tornano verso la piazza se si allontanano)
      const a = Math.atan2(l.vz, l.vx) + Math.sin(this.t * 0.7 + l.phase) * dt * 0.8;
      const toC = Math.hypot(l.x - this.center.x - 0.5, l.z - this.center.y - 0.5);
      let vx = Math.cos(a) * 0.6;
      let vz = Math.sin(a) * 0.6;
      if (toC > 24) {
        vx += ((this.center.x + 0.5 - l.x) / toC) * 0.5;
        vz += ((this.center.y + 0.5 - l.z) / toC) * 0.5;
      }
      l.vx = vx;
      l.vz = vz;
      l.x += vx * dt;
      l.z += vz * dt;
      l.phase += dt;
      if (Math.hypot(l.x - hx, l.z - hz) < 1.15) {
        l.caught = true;
        this.caught++;
        got.push(l);
      }
    }
    if (this.caught >= LANTERN_GOAL || this.t >= LANTERN_SECS) this.over = true;
    return got;
  }

  get won() {
    return this.caught >= LANTERN_GOAL;
  }
}

