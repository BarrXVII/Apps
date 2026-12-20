// Il mondo aperto: terreno, muri, edifici a più piani (con tetti che si nascondono), oggetti e zone.

import { G, Wl, type RoofStyle } from './defs';
import { hash2, mulberry32, pick, randInt, type RNG } from '../core/util';

export const MAP_W = 200, MAP_H = 200;

export interface Prop {
  id: number;
  kind: string;
  x: number; y: number; w: number; h: number;
  level: number;
  bld: number; // -1 all'aperto
  blocks: boolean;
  loot?: string; // tabella di bottino (contenitore)
  node?: string; // nodo da raccogliere (albero, rottame, cumulo)
  opened?: boolean;
  regrow?: number; // giorno in cui torna pieno
  tag?: string; // oggetto della storia
  v: number; // variante grafica
  state: number;
  label?: string;
}

export interface Floor { ground: Uint8Array; wall: Uint8Array; }

export interface Building {
  id: number;
  name: string;
  kind: string;
  x: number; y: number; w: number; h: number;
  floors: number;
  roof: RoofStyle;
  upper: Floor[]; // piani dal primo in su
  stairs?: { x: number; y: number }; // coordinate globali della scala che sale dal piano terra
  zone: string;
  tag?: string;
  village?: string;
  fade: number; // trasparenza del tetto (0 visibile, 1 nascosto)
}

export interface Zone { id: string; name: string; x: number; y: number; w: number; h: number; danger: number; kind: string; }

export interface Spawn { x: number; y: number; level: number; kind: string; tag?: string; }

export interface Plot { id: string; x: number; y: number; w: number; h: number; door: 'n' | 's' | 'e' | 'w'; kinds: string[]; }

export const CORE = { x: 80, y: 104 };

export const PLOTS: Plot[] = [
  { id: 'p_casaA', x: 51, y: 89, w: 7, h: 6, door: 's', kinds: ['casa'] },
  { id: 'p_casaB', x: 59, y: 89, w: 7, h: 6, door: 's', kinds: ['casa'] },
  { id: 'p_magazzino', x: 67, y: 89, w: 8, h: 6, door: 's', kinds: ['magazzino'] },
  { id: 'p_armeria', x: 77, y: 89, w: 6, h: 6, door: 's', kinds: ['armeria'] },
  { id: 'p_emporio', x: 85, y: 89, w: 6, h: 6, door: 's', kinds: ['emporio'] },
  { id: 'p_rigattiere', x: 93, y: 89, w: 6, h: 6, door: 's', kinds: ['rigattiere'] },
  { id: 'p_casaC', x: 51, y: 97, w: 7, h: 6, door: 'e', kinds: ['casa'] },
  { id: 'p_infermeria', x: 59, y: 97, w: 8, h: 7, door: 'e', kinds: ['infermeria'] },
  { id: 'p_radio', x: 94, y: 96, w: 6, h: 6, door: 'w', kinds: ['radio'] },
  { id: 'p_casaD', x: 51, y: 107, w: 7, h: 6, door: 'e', kinds: ['casa'] },
  { id: 'p_orto', x: 59, y: 109, w: 8, h: 5, door: 'n', kinds: ['orto'] },
  { id: 'p_pozzo', x: 69, y: 111, w: 4, h: 4, door: 'n', kinds: ['pozzo'] },
  { id: 'p_officina', x: 75, y: 110, w: 8, h: 6, door: 'n', kinds: ['officina'] },
  { id: 'p_caserma', x: 85, y: 110, w: 9, h: 6, door: 'n', kinds: ['caserma'] },
  { id: 'p_laboratorio', x: 96, y: 110, w: 7, h: 6, door: 'n', kinds: ['laboratorio'] },
  { id: 'p_casaE', x: 43, y: 89, w: 7, h: 6, door: 's', kinds: ['casa'] },
  { id: 'p_casaF', x: 43, y: 97, w: 7, h: 6, door: 'e', kinds: ['casa'] },
  { id: 'p_casaG', x: 43, y: 107, w: 7, h: 6, door: 'e', kinds: ['casa'] },
];

export class WorldMap {
  readonly W = MAP_W;
  readonly H = MAP_H;
  ground = new Uint8Array(MAP_W * MAP_H);
  wall = new Uint8Array(MAP_W * MAP_H);
  wallHp = new Float32Array(MAP_W * MAP_H);
  bldGrid = new Int16Array(MAP_W * MAP_H).fill(-1);
  reserved = new Uint8Array(MAP_W * MAP_H); // celle dei lotti del villaggio
  props: Prop[] = [];
  propCell = new Map<number, Prop>(); // chiave: level*MAP_W*MAP_H + y*MAP_W + x
  buildings: Building[] = [];
  zones: Zone[] = [];
  spawns: Spawn[] = [];
  private nextProp = 1;

  idx(x: number, y: number) { return y * MAP_W + x; }
  inside(x: number, y: number) { return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H; }
  key(level: number, x: number, y: number) { return level * MAP_W * MAP_H + y * MAP_W + x; }

  bldAt(x: number, y: number): Building | null {
    if (!this.inside(x, y)) return null;
    const b = this.bldGrid[this.idx(x, y)];
    return b >= 0 ? this.buildings[b] : null;
  }

  groundAt(level: number, x: number, y: number): number {
    if (!this.inside(x, y)) return G.VOID;
    if (level === 0) return this.ground[this.idx(x, y)];
    const b = this.bldAt(x, y);
    if (!b || level >= b.floors) return G.VOID;
    return b.upper[level - 1].ground[(y - b.y) * b.w + (x - b.x)];
  }

  wallAt(level: number, x: number, y: number): number {
    if (!this.inside(x, y)) return Wl.ROCK;
    if (level === 0) return this.wall[this.idx(x, y)];
    const b = this.bldAt(x, y);
    if (!b || level >= b.floors) return Wl.NONE;
    return b.upper[level - 1].wall[(y - b.y) * b.w + (x - b.x)];
  }

  setWall(level: number, x: number, y: number, w: number) {
    if (!this.inside(x, y)) return;
    if (level === 0) { this.wall[this.idx(x, y)] = w; return; }
    const b = this.bldAt(x, y);
    if (b && level < b.floors) b.upper[level - 1].wall[(y - b.y) * b.w + (x - b.x)] = w;
  }

  propAt(level: number, x: number, y: number): Prop | undefined {
    return this.propCell.get(this.key(level, x, y));
  }

  /** La cella blocca il passaggio? (per i compagni le porte costruite sono aperte) */
  solid(level: number, x: number, y: number, friendly = false): boolean {
    if (!this.inside(x, y)) return true;
    const g = this.groundAt(level, x, y);
    if (g === G.VOID) return true;
    const w = this.wallAt(level, x, y);
    if (w !== Wl.NONE && !(friendly && w === Wl.PDOOR)) return true;
    const p = this.propAt(level, x, y);
    return !!p && p.blocks;
  }

  /** Blocca i proiettili? */
  blocksShot(level: number, x: number, y: number): boolean {
    if (!this.inside(x, y)) return true;
    const w = this.wallAt(level, x, y);
    if (w === Wl.NONE) {
      const p = this.propAt(level, x, y);
      return !!p && p.blocks && (p.kind === 'machine' || p.kind === 'container' || p.kind === 'shelf' || p.kind === 'shelf_food' || p.kind === 'locker');
    }
    return !(w === Wl.FENCE || w === Wl.SANDBAG || w === Wl.PSAND || w === Wl.WINDOW || w === Wl.PWINDOW || w === Wl.HEDGE);
  }

  addProp(p: Omit<Prop, 'id' | 'v' | 'state'> & { v?: number; state?: number }): Prop | null {
    for (let j = 0; j < p.h; j++)
      for (let i = 0; i < p.w; i++) {
        const x = p.x + i, y = p.y + j;
        if (!this.inside(x, y) || this.propCell.has(this.key(p.level, x, y))) return null;
        if (this.wallAt(p.level, x, y) !== Wl.NONE) return null;
        if (p.level > 0 && this.groundAt(p.level, x, y) === G.VOID) return null;
      }
    const prop: Prop = { v: 0, state: 0, ...p, id: this.nextProp++ };
    this.props.push(prop);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) this.propCell.set(this.key(p.level, p.x + i, p.y + j), prop);
    return prop;
  }

  removeProp(prop: Prop) {
    const i = this.props.indexOf(prop);
    if (i >= 0) this.props.splice(i, 1);
    for (let j = 0; j < prop.h; j++) for (let k = 0; k < prop.w; k++) {
      const key = this.key(prop.level, prop.x + k, prop.y + j);
      if (this.propCell.get(key) === prop) this.propCell.delete(key);
    }
  }

  zoneAt(x: number, y: number): Zone | null {
    for (const z of this.zones) if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return z;
    return null;
  }

  findTag(tag: string): Prop | undefined { return this.props.find((p) => p.tag === tag); }
}

// ======================= GENERAZIONE =======================

type Furn = [kind: string, w: number, h: number, blocks: boolean, loot?: string];

const FURN: Record<string, Furn[]> = {
  casa: [['bed', 1, 2, true], ['shelf', 1, 1, true, 'casa'], ['fridge', 1, 1, true, 'cucina'], ['sofa', 2, 1, true], ['table', 2, 1, true], ['cabinet', 1, 1, true, 'casa'], ['stove', 1, 1, true, 'cucina'], ['bed', 1, 2, true]],
  appartamenti: [['bed', 1, 2, true], ['cabinet', 1, 1, true, 'casa'], ['fridge', 1, 1, true, 'cucina'], ['sofa', 2, 1, true], ['shelf', 1, 1, true, 'casa'], ['table', 2, 1, true]],
  ospedale: [['bed', 1, 2, true], ['medcab', 1, 1, true, 'medico'], ['bed', 1, 2, true], ['desk', 2, 1, true, 'medico'], ['medcab', 1, 1, true, 'medico']],
  polizia: [['locker', 2, 1, true, 'polizia'], ['desk', 2, 1, true, 'polizia'], ['table', 2, 1, true], ['locker', 1, 1, true, 'polizia']],
  supermercato: [['shelf_food', 1, 1, true, 'negozio'], ['shelf_food', 1, 1, true, 'negozio'], ['counter', 2, 1, true, 'negozio']],
  fabbrica: [['machine', 2, 2, true], ['crate', 1, 1, true, 'industria'], ['barrel', 1, 1, true], ['workbench', 2, 1, true, 'officina'], ['woodcrate', 1, 1, true, 'industria']],
  capannone: [['woodcrate', 1, 1, true, 'industria'], ['woodcrate', 2, 1, true, 'negozio'], ['crate', 1, 1, true, 'industria'], ['barrel', 1, 1, true]],
  caserma_mil: [['bunk', 1, 2, true], ['locker', 1, 1, true, 'militare'], ['ammo', 1, 1, true, 'militare'], ['bunk', 1, 2, true]],
  comando: [['desk', 2, 1, true, 'militare'], ['locker', 1, 1, true, 'militare'], ['table', 2, 1, true], ['shelf', 1, 1, true, 'militare']],
  bunker: [['machine', 2, 2, true], ['desk', 2, 1, true, 'aurora'], ['crate_aurora', 1, 1, true, 'aurora'], ['locker', 1, 1, true, 'aurora']],
  predoni: [['bed', 1, 2, true], ['woodcrate', 1, 1, true, 'predoni'], ['barrel', 1, 1, true], ['table', 2, 1, true, 'predoni']],
  stazione: [['shelf_food', 1, 1, true, 'negozio'], ['counter', 2, 1, true, 'casa']],
};

interface BOpts { name: string; kind: string; floors: number; roof: RoofStyle; outer: number; floor: number; upperFloor?: number; door: 'n' | 's' | 'e' | 'w'; doorW?: number; zone: string; furn?: string; tag?: string; village?: string; windows?: boolean; partitions?: boolean; mezzanine?: boolean; }

export function makeBuilding(m: WorldMap, r: RNG, x: number, y: number, w: number, h: number, o: BOpts): Building {
  const b: Building = { id: m.buildings.length, name: o.name, kind: o.kind, x, y, w, h, floors: o.floors, roof: o.roof, upper: [], zone: o.zone, tag: o.tag, village: o.village, fade: 0 };
  m.buildings.push(b);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = m.idx(x + i, y + j);
    m.bldGrid[k] = b.id;
    m.ground[k] = o.floor;
    m.wall[k] = Wl.NONE;
    const pk = m.propAt(0, x + i, y + j);
    if (pk) m.removeProp(pk);
  }
  // piani superiori
  for (let f = 1; f < o.floors; f++) {
    const fl: Floor = { ground: new Uint8Array(w * h).fill(o.upperFloor ?? o.floor), wall: new Uint8Array(w * h) };
    if (o.mezzanine) {
      // ballatoio: solo una fascia lungo i muri, il centro è vuoto e si vede il piano di sotto
      for (let j = 3; j < h - 3; j++) for (let i = 3; i < w - 3; i++) fl.ground[j * w + i] = G.VOID;
    }
    b.upper.push(fl);
  }
  // muri perimetrali
  const doorW = o.doorW ?? 1;
  const doors: [number, number][] = [];
  const dc = o.door === 'n' || o.door === 's' ? Math.floor(w / 2) : Math.floor(h / 2);
  for (let d = 0; d < doorW; d++) {
    const off = dc - Math.floor(doorW / 2) + d;
    if (o.door === 'n') doors.push([x + off, y]);
    if (o.door === 's') doors.push([x + off, y + h - 1]);
    if (o.door === 'w') doors.push([x, y + off]);
    if (o.door === 'e') doors.push([x + w - 1, y + off]);
  }
  const isDoor = (i: number, j: number) => doors.some(([dx, dy]) => dx === i && dy === j);
  for (let f = 0; f < o.floors; f++) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const edge = i === 0 || j === 0 || i === w - 1 || j === h - 1;
      if (!edge) continue;
      const gx = x + i, gy = y + j;
      if (f === 0 && isDoor(gx, gy)) continue;
      const corner = (i === 0 || i === w - 1) && (j === 0 || j === h - 1);
      const win = o.windows !== false && !corner && (i + j * 3 + f) % 4 === 1 && (j === h - 1 || j === 0) && !(f === 0 && (isDoor(gx - 1, gy) || isDoor(gx + 1, gy)));
      m.setWall(f, gx, gy, win ? Wl.WINDOW : o.outer);
    }
  }
  // scale
  let sx = -1, sy = -1;
  if (o.floors > 1) {
    sx = x + w - 3; sy = y + 1;
    b.stairs = { x: sx, y: sy };
  }
  const stairCells = new Set<number>();
  if (sx >= 0) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [-1, 1]]) stairCells.add(m.idx(sx + dx, sy + dy));
  // tramezzi (stanze) per ogni piano
  for (let f = 0; f < o.floors; f++) {
    if (o.partitions !== false && !o.mezzanine) partition(m, r, f, x + 1, y + 1, w - 2, h - 2, stairCells, doors, 0);
    // scale
    if (sx >= 0) {
      if (f < o.floors - 1) m.addProp({ kind: 'stairs', x: f === 0 ? sx : sx + 1, y: sy, w: 1, h: 1, level: f, bld: b.id, blocks: false, state: 1, label: 'Sali' });
      if (f > 0) m.addProp({ kind: 'stairs', x: sx, y: sy, w: 1, h: 1, level: f, bld: b.id, blocks: false, state: 0, label: 'Scendi' });
    }
  }
  // arredi
  if (o.furn) for (let f = 0; f < o.floors; f++) furnish(m, r, b, f, FURN[o.furn] ?? FURN.casa, stairCells, doors);
  // controllo: tutte le celle libere raggiungibili dall'ingresso
  for (let f = 0; f < o.floors; f++) fixReach(m, b, f, f === 0 ? doors[0] : [sx, sy + 1]);
  return b;
}

function partition(m: WorldMap, r: RNG, f: number, x: number, y: number, w: number, h: number, keep: Set<number>, doors: [number, number][], depth: number) {
  if (depth > 2) return;
  const canV = w >= 8, canH = h >= 7;
  if (!canV && !canH) return;
  const vertical = canV && (!canH || w > h || r() < 0.5);
  const near = (gx: number, gy: number) => doors.some(([dx, dy]) => Math.abs(dx - gx) + Math.abs(dy - gy) <= 1) || keep.has(m.idx(gx, gy));
  if (vertical) {
    const cx = x + randInt(r, 3, w - 4);
    const gap = y + randInt(r, 0, h - 1);
    let bad = false;
    for (let j = 0; j < h; j++) if (near(cx, y + j)) bad = true;
    if (bad) return;
    for (let j = 0; j < h; j++) if (y + j !== gap) m.setWall(f, cx, y + j, Wl.CONCRETE);
    partition(m, r, f, x, y, cx - x, h, keep, doors, depth + 1);
    partition(m, r, f, cx + 1, y, x + w - cx - 1, h, keep, doors, depth + 1);
  } else {
    const cy = y + randInt(r, 3, h - 4);
    const gap = x + randInt(r, 0, w - 1);
    let bad = false;
    for (let i = 0; i < w; i++) if (near(x + i, cy)) bad = true;
    if (bad) return;
    for (let i = 0; i < w; i++) if (x + i !== gap) m.setWall(f, x + i, cy, Wl.CONCRETE);
    partition(m, r, f, x, y, w, cy - y, keep, doors, depth + 1);
    partition(m, r, f, x, cy + 1, w, y + h - cy - 1, keep, doors, depth + 1);
  }
}

function furnish(m: WorldMap, r: RNG, b: Building, f: number, list: Furn[], keep: Set<number>, doors: [number, number][]) {
  const tries = Math.round((b.w * b.h) / 7);
  for (let t = 0; t < tries; t++) {
    const [kind, fw, fh, blocks, loot] = list[t % list.length];
    for (let a = 0; a < 12; a++) {
      const x = b.x + 1 + Math.floor(r() * (b.w - 1 - fw)), y = b.y + 1 + Math.floor(r() * (b.h - 1 - fh));
      let ok = true, touchesWall = false;
      for (let j = -1; j <= fh && ok; j++) for (let i = -1; i <= fw; i++) {
        const gx = x + i, gy = y + j;
        const inner = i >= 0 && j >= 0 && i < fw && j < fh;
        if (inner) {
          if (m.wallAt(f, gx, gy) !== Wl.NONE || m.groundAt(f, gx, gy) === G.VOID || keep.has(m.idx(gx, gy)) || m.propAt(f, gx, gy)) { ok = false; break; }
          // niente davanti alle porte (anche dei tramezzi)
          if (doors.some(([dx, dy]) => Math.abs(dx - gx) + Math.abs(dy - gy) <= 1)) { ok = false; break; }
        } else if (m.wallAt(f, gx, gy) !== Wl.NONE && (i === -1 || j === -1 || i === fw || j === fh)) touchesWall = true;
      }
      if (!ok || !touchesWall) continue;
      // non bloccare i varchi dei tramezzi: nessuna cella libera tra due muri accanto
      if (blocksGap(m, f, x, y, fw, fh)) continue;
      m.addProp({ kind, x, y, w: fw, h: fh, level: f, bld: b.id, blocks, loot, v: Math.floor(r() * 3) });
      break;
    }
  }
}

function blocksGap(m: WorldMap, f: number, x: number, y: number, w: number, h: number) {
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const gx = x + i, gy = y + j;
    if (i >= 0 && j >= 0 && i < w && j < h) continue;
    if (m.wallAt(f, gx, gy) !== Wl.NONE) continue;
    // cella di passaggio: muri su due lati opposti
    const wl = m.wallAt(f, gx - 1, gy) !== Wl.NONE, wr = m.wallAt(f, gx + 1, gy) !== Wl.NONE;
    const wu = m.wallAt(f, gx, gy - 1) !== Wl.NONE, wd = m.wallAt(f, gx, gy + 1) !== Wl.NONE;
    if ((wl && wr) || (wu && wd)) return true;
  }
  return false;
}

/** Rimuove gli arredi che chiudono stanze: ogni cella libera dell'edificio deve essere raggiungibile. */
export function fixReach(m: WorldMap, b: Building, f: number, start: [number, number]) {
  for (let iter = 0; iter < 30; iter++) {
    const seen = new Set<number>();
    const q: [number, number][] = [start];
    seen.add(m.idx(start[0], start[1]));
    while (q.length) {
      const [cx, cy] = q.pop()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < b.x || ny < b.y || nx >= b.x + b.w || ny >= b.y + b.h) continue;
        const k = m.idx(nx, ny);
        if (seen.has(k) || m.solid(f, nx, ny)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    let fixed = false;
    for (let j = 1; j < b.h - 1 && !fixed; j++) for (let i = 1; i < b.w - 1 && !fixed; i++) {
      const gx = b.x + i, gy = b.y + j;
      if (m.wallAt(f, gx, gy) !== Wl.NONE || m.groundAt(f, gx, gy) === G.VOID) continue;
      const p = m.propAt(f, gx, gy);
      if (p && p.blocks) continue;
      if (seen.has(m.idx(gx, gy))) continue;
      // cella chiusa: togli un arredo bloccante vicino
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const pp = m.propAt(f, gx + dx, gy + dy);
        if (pp && pp.blocks && pp.kind !== 'stairs' && !pp.tag) { m.removeProp(pp); fixed = true; break; }
      }
      if (!fixed) {
        // apri un varco nel tramezzo più vicino
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const wx = gx + dx, wy = gy + dy;
          if (wx > b.x && wy > b.y && wx < b.x + b.w - 1 && wy < b.y + b.h - 1 && m.wallAt(f, wx, wy) === Wl.CONCRETE) { m.setWall(f, wx, wy, Wl.NONE); fixed = true; break; }
        }
      }
    }
    if (!fixed) return;
  }
}

function fillRect(m: WorldMap, x: number, y: number, w: number, h: number, g: number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m.inside(x + i, y + j)) m.ground[m.idx(x + i, y + j)] = g;
}

function road(m: WorldMap, x: number, y: number, w: number, h: number, sidewalk = true) {
  const horiz = w > h;
  fillRect(m, x, y, w, h, G.ROAD);
  if (horiz) {
    if (h >= 4) for (let i = 0; i < w; i += 3) { const k = m.idx(x + i, y + Math.floor(h / 2) - 1); if (m.inside(x + i, y)) m.ground[k] = G.ROADLINE; }
    if (sidewalk) { fillRect(m, x, y - 1, w, 1, G.SIDEWALK); fillRect(m, x, y + h, w, 1, G.SIDEWALK); }
  } else {
    if (sidewalk) { fillRect(m, x - 1, y, 1, h, G.SIDEWALK); fillRect(m, x + w, y, 1, h, G.SIDEWALK); }
  }
}

function wallRect(m: WorldMap, x: number, y: number, w: number, h: number, wl: number, gaps: [number, number][] = []) {
  for (let i = 0; i < w; i++) for (const j of [0, h - 1]) if (!gaps.some(([gx, gy]) => gx === x + i && gy === y + j)) m.wall[m.idx(x + i, y + j)] = wl;
  for (let j = 0; j < h; j++) for (const i of [0, w - 1]) if (!gaps.some(([gx, gy]) => gx === x + i && gy === y + j)) m.wall[m.idx(x + i, y + j)] = wl;
}

function free(m: WorldMap, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const gx = x + i, gy = y + j;
    if (!m.inside(gx, gy)) return false;
    const k = m.idx(gx, gy);
    if (m.wall[k] || m.bldGrid[k] >= 0 || m.propCell.has(m.key(0, gx, gy)) || m.reserved[k]) return false;
    const g = m.ground[k];
    if (g === G.ROAD || g === G.ROADLINE || g === G.WATER) return false;
  }
  return true;
}

function scatter(m: WorldMap, r: RNG, x0: number, y0: number, w: number, h: number, n: number, kind: string, pw: number, ph: number, extra: Partial<Prop> = {}, onRoad = false) {
  let placed = 0;
  for (let t = 0; t < n * 8 && placed < n; t++) {
    const x = x0 + Math.floor(r() * (w - pw)), y = y0 + Math.floor(r() * (h - ph));
    let ok = true;
    for (let j = -1; j <= ph && ok; j++) for (let i = -1; i <= pw; i++) {
      const gx = x + i, gy = y + j;
      if (!m.inside(gx, gy)) { ok = false; break; }
      const k = m.idx(gx, gy);
      const inner = i >= 0 && j >= 0 && i < pw && j < ph;
      if (m.wall[k] || m.bldGrid[k] >= 0 || m.reserved[k] || (inner && m.propCell.has(m.key(0, gx, gy)))) { ok = false; break; }
      const g = m.ground[k];
      if (inner && g === G.WATER) { ok = false; break; }
      if (inner && !onRoad && (g === G.ROAD || g === G.ROADLINE)) { ok = false; break; }
      if (inner && onRoad && g !== G.ROAD && g !== G.ROADLINE) { ok = false; break; }
    }
    if (!ok) continue;
    if (m.addProp({ kind, x, y, w: pw, h: ph, level: 0, bld: -1, blocks: true, v: Math.floor(r() * 7), ...extra })) placed++;
  }
  return placed;
}

function zoneDefs(m: WorldMap) {
  m.zones = [
    { id: 'avamposto', name: 'L\'Avamposto', x: 40, y: 86, w: 64, h: 32, danger: 0, kind: 'avamposto' },
    { id: 'periferia', name: 'Borgo Salici', x: 6, y: 6, w: 96, h: 78, danger: 1, kind: 'periferia' },
    { id: 'centro', name: 'Città Vecchia', x: 112, y: 6, w: 86, h: 86, danger: 2, kind: 'centro' },
    { id: 'industria', name: 'Zona Industriale', x: 112, y: 128, w: 86, h: 68, danger: 3, kind: 'industria' },
    { id: 'militare', name: 'Base Militare Orione', x: 6, y: 130, w: 92, h: 66, danger: 4, kind: 'militare' },
    { id: 'corvi', name: 'Fortezza dei Corvi', x: 158, y: 94, w: 40, h: 26, danger: 3, kind: 'predoni' },
    { id: 'bosco', name: 'Bosco Nero', x: 6, y: 84, w: 34, h: 44, danger: 1, kind: 'bosco' },
    { id: 'statale', name: 'Statale 9', x: 0, y: 118, w: 200, h: 8, danger: 1, kind: 'strada' },
    { id: 'campi', name: 'Campi Bruciati', x: 104, y: 92, w: 54, h: 36, danger: 1, kind: 'campi' },
  ];
}

export function generateWorld(seed = 1337): WorldMap {
  const m = new WorldMap();
  const r = mulberry32(seed);
  zoneDefs(m);
  // erba con chiazze secche e terra
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const n = hash2(x >> 3, y >> 3, 1) * 0.6 + hash2(x >> 1, y >> 1, 2) * 0.4;
    m.ground[m.idx(x, y)] = n > 0.78 ? G.DIRT : n > 0.6 ? G.DRYGRASS : G.GRASS;
  }
  // bordo del mondo: rocce e siepi
  for (let i = 0; i < MAP_W; i++) for (const j of [0, 1, MAP_H - 2, MAP_H - 1]) { m.wall[m.idx(i, j)] = Wl.ROCK; m.wall[m.idx(j, i)] = Wl.ROCK; }

  // riserva dei lotti del villaggio
  for (const p of PLOTS) for (let j = -1; j <= p.h; j++) for (let i = -1; i <= p.w; i++) if (m.inside(p.x + i, p.y + j)) m.reserved[m.idx(p.x + i, p.y + j)] = 1;

  // strade principali
  road(m, 2, 120, 196, 4);
  road(m, 104, 2, 4, 196);
  // spiazzo dell'avamposto
  fillRect(m, 42, 87, 62, 31, G.DIRT);
  for (let y = 87; y < 118; y++) for (let x = 42; x < 104; x++) if (hash2(x, y, 9) < 0.35) m.ground[m.idx(x, y)] = G.DRYGRASS;
  fillRect(m, 70, 96, 22, 13, G.GRAVEL);

  genOutpost(m, r);
  genSuburbs(m, r);
  genDowntown(m, r);
  genIndustry(m, r);
  genMilitary(m, r);
  genRaiders(m, r);
  genNature(m, r);
  return m;
}

function genOutpost(m: WorldMap, r: RNG) {
  // stazione di servizio in rovina con la radio
  makeBuilding(m, r, 94, 103, 8, 5, { name: 'Stazione di servizio', kind: 'stazione', floors: 1, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, door: 'w', zone: 'avamposto', furn: 'stazione', partitions: false });
  { const old = m.propAt(0, 99, 104); if (old) m.removeProp(old); }
  m.addProp({ kind: 'radio', x: 99, y: 104, w: 1, h: 1, level: 0, bld: m.bldAt(99, 104)!.id, blocks: true, tag: 'radio_stazione', label: 'Radio' });
  // il Falò spento: cuore dell'avamposto
  m.addProp({ kind: 'falo', x: CORE.x, y: CORE.y, w: 2, h: 2, level: 0, bld: -1, blocks: true, tag: 'falo', label: 'Falò', state: 0 });
  m.addProp({ kind: 'board', x: CORE.x + 4, y: CORE.y - 1, w: 2, h: 1, level: 0, bld: -1, blocks: true, tag: 'bacheca', label: 'Bacheca' });
  m.addProp({ kind: 'flag', x: CORE.x - 3, y: CORE.y - 1, w: 1, h: 1, level: 0, bld: -1, blocks: true, label: 'Bandiera' });
  // ambulanza schiantata dove ti risvegli
  m.addProp({ kind: 'ambulance', x: 96, y: 115, w: 3, h: 2, level: 0, bld: -1, blocks: true, tag: 'ambulanza', label: 'Ambulanza', state: 1 });
  m.addProp({ kind: 'barrier', x: 101, y: 116, w: 2, h: 1, level: 0, bld: -1, blocks: true });
  // qualche rottame e albero per iniziare a raccogliere
  for (const [x, y] of [[66, 97], [73, 107], [90, 100], [68, 104]]) m.addProp({ kind: 'junk', x, y, w: 1, h: 1, level: 0, bld: -1, blocks: true, node: 'cumulo', label: 'Cumulo di rottami' });
  for (const [x, y] of [[45, 115], [48, 113], [100, 99], [98, 94], [42, 104], [102, 108]]) m.addProp({ kind: 'tree', x, y, w: 1, h: 1, level: 0, bld: -1, blocks: true, node: 'albero', label: 'Albero', v: Math.floor(r() * 3) });
  m.addProp({ kind: 'wreck', x: 86, y: 116, w: 3, h: 2, level: 0, bld: -1, blocks: true, node: 'rottame', label: 'Auto bruciata' });
  m.spawns.push({ x: 99, y: 108, level: 0, kind: 'vagante' }, { x: 60, y: 116, level: 0, kind: 'vagante' });
}

function house(m: WorldMap, r: RNG, x: number, y: number, door: 'n' | 's', zone: string, tag?: string) {
  const w = randInt(r, 8, 11), h = randInt(r, 7, 9);
  if (!free(m, x - 1, y - 1, w + 2, h + 2)) return null;
  const floors = r() < 0.45 || tag ? 2 : 1;
  const b = makeBuilding(m, r, x, y, w, h, {
    name: tag ? 'Casa dei Ferri' : pick(r, ['Villetta', 'Casa a schiera', 'Villino', 'Casa colonica']),
    kind: 'casa', floors, roof: pick(r, ['red', 'slate', 'green', 'red'] as RoofStyle[]), outer: r() < 0.7 ? Wl.BRICK : Wl.WOODW,
    floor: pick(r, [G.WOOD, G.TILES, G.CARPET]), upperFloor: G.WOOD, door, zone, furn: 'casa', tag,
  });
  // giardino
  const gy = door === 's' ? y + h : y - 2;
  if (r() < 0.6) m.addProp({ kind: pick(r, ['bush', 'trash', 'barrel']), x: x + randInt(r, 0, w - 1), y: gy, w: 1, h: 1, level: 0, bld: -1, blocks: true, v: randInt(r, 0, 3) });
  // zombie dentro
  const n = randInt(r, 0, 2);
  for (let i = 0; i < n; i++) m.spawns.push({ x: x + randInt(r, 1, w - 2), y: y + randInt(r, 1, h - 2), level: floors > 1 && r() < 0.5 ? 1 : 0, kind: ((k) => k < 0.7 ? 'vagante' : k < 0.86 ? 'corridore' : k < 0.95 ? 'cane' : 'bambola')(r()) });
  return b;
}

function genSuburbs(m: WorldMap, r: RNG) {
  const ys = [22, 46, 70], xs = [30, 58, 84];
  for (const y of ys) road(m, 6, y, 98, 3);
  for (const x of xs) road(m, x, 6, 3, 78);
  road(m, 6, 82, 98, 3);
  let marta = false;
  // lotti: righe di case sopra e sotto ogni strada
  for (const sy of ys.concat([82])) {
    for (let x = 8; x < 100; x += 12) {
      if (xs.some((rx) => x + 11 > rx - 1 && x < rx + 4)) continue;
      // casa sopra la strada (porta a sud)
      if (sy > 22 || true) {
        const tag = !marta && sy === 46 && x > 60 ? 'casa_marta' : undefined;
        const b = house(m, r, x + randInt(r, 0, 1), sy - 11, 's', 'periferia', tag);
        if (b && tag) {
          marta = true;
          m.spawns.push({ x: b.x + 2, y: b.y + 2, level: 1, kind: 'marta', tag: 'marta' });
          for (let i = 0; i < 5; i++) m.spawns.push({ x: b.x + randInt(r, -2, b.w + 1), y: b.y + b.h + randInt(r, 1, 3), level: 0, kind: 'vagante', tag: 'marta_z' });
        }
      }
      if (sy < 82) house(m, r, x + randInt(r, 0, 1), sy + 4, 'n', 'periferia');
    }
  }
  // auto, alberi e rifiuti per strada
  scatter(m, r, 6, 6, 98, 80, 24, 'car', 3, 2, { node: 'rottame', label: 'Auto abbandonata' }, true);
  scatter(m, r, 6, 6, 98, 80, 40, 'tree', 1, 1, { node: 'albero', label: 'Albero' });
  scatter(m, r, 6, 6, 98, 80, 14, 'junk', 1, 1, { node: 'cumulo', label: 'Cumulo di rottami' });
  scatter(m, r, 6, 6, 98, 80, 10, 'dumpster', 2, 1, { loot: 'casa', label: 'Cassonetto' });
  scatter(m, r, 6, 6, 98, 80, 8, 'corpse', 1, 1, { blocks: false, loot: 'casa', label: 'Cadavere' });
  for (let i = 0; i < 26; i++) m.spawns.push({ x: randInt(r, 8, 100), y: randInt(r, 8, 82), level: 0, kind: r() < 0.85 ? 'vagante' : 'corridore' });
}

function genDowntown(m: WorldMap, r: RNG) {
  road(m, 112, 34, 86, 4);
  road(m, 112, 64, 86, 4);
  road(m, 112, 90, 86, 3);
  road(m, 134, 6, 4, 86);
  road(m, 164, 6, 4, 86);
  for (let y = 6; y < 92; y++) for (let x = 110; x < 198; x++) { const k = m.idx(x, y); if (m.ground[k] !== G.ROAD && m.ground[k] !== G.ROADLINE && !m.wall[k]) m.ground[k] = hash2(x, y, 4) < 0.15 ? G.RUBBLE : G.SIDEWALK; }
  const B: [number, number, number, number, Partial<BOpts>][] = [
    [114, 8, 18, 14, { name: 'Ospedale San Rocco', kind: 'ospedale', floors: 2, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, door: 's', doorW: 2, furn: 'ospedale', tag: 'ospedale' }],
    [140, 9, 20, 13, { name: 'Supermercato Zeta', kind: 'supermercato', floors: 1, roof: 'metal', outer: Wl.CONCRETE, floor: G.TILES, door: 's', doorW: 2, furn: 'supermercato', partitions: false }],
    [170, 8, 14, 12, { name: 'Condominio Aurora', kind: 'appartamenti', floors: 3, roof: 'flat', outer: Wl.BRICK, floor: G.WOOD, door: 's', furn: 'appartamenti' }],
    [186, 10, 10, 10, { name: 'Palazzina', kind: 'appartamenti', floors: 2, roof: 'slate', outer: Wl.BRICK, floor: G.CARPET, door: 's', furn: 'appartamenti' }],
    [114, 40, 16, 12, { name: 'Commissariato', kind: 'polizia', floors: 2, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, door: 's', doorW: 2, furn: 'polizia' }],
    [140, 40, 13, 11, { name: 'Condominio Glicine', kind: 'appartamenti', floors: 3, roof: 'red', outer: Wl.BRICK, floor: G.WOOD, door: 'n', furn: 'appartamenti' }],
    [155, 41, 8, 9, { name: 'Farmacia', kind: 'ospedale', floors: 1, roof: 'green', outer: Wl.BRICK, floor: G.TILES, door: 'n', furn: 'ospedale' }],
    [170, 40, 15, 12, { name: 'Hotel Stella', kind: 'appartamenti', floors: 3, roof: 'slate', outer: Wl.CONCRETE, floor: G.CARPET, door: 'n', furn: 'appartamenti' }],
    [114, 70, 15, 11, { name: 'Banca', kind: 'polizia', floors: 1, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, door: 'n', furn: 'polizia' }],
    [140, 70, 18, 12, { name: 'Centro Commerciale', kind: 'supermercato', floors: 2, roof: 'metal', outer: Wl.CONCRETE, floor: G.TILES, door: 'n', doorW: 2, furn: 'supermercato' }],
    [170, 70, 12, 11, { name: 'Scuola Media', kind: 'appartamenti', floors: 2, roof: 'red', outer: Wl.BRICK, floor: G.WOOD, door: 'n', furn: 'casa' }],
    [184, 70, 12, 10, { name: 'Officina Rossi', kind: 'fabbrica', floors: 1, roof: 'metal', outer: Wl.METALW, floor: G.CONCRETE, door: 'n', doorW: 2, furn: 'fabbrica' }],
  ];
  for (const [x, y, w, h, o] of B) {
    const b = makeBuilding(m, r, x, y, w, h, { ...(o as BOpts), zone: 'centro' });
    const n = Math.round((w * h) / 45);
    for (let i = 0; i < n; i++) m.spawns.push({ x: x + randInt(r, 1, w - 2), y: y + randInt(r, 1, h - 2), level: randInt(r, 0, b.floors - 1), kind: pick(r, ['vagante', 'vagante', 'corridore', 'corazzato', 'gonfio']) });
  }
  // la cassa "medica" della storia, al primo piano dell'ospedale, con i predoni di guardia
  const hosp = m.buildings.find((b) => b.tag === 'ospedale')!;
  placeTag(m, hosp, 1, 'crate_aurora', 'cassa_aurora', 'Cassa sigillata');
  for (let i = 0; i < 4; i++) m.spawns.push({ x: hosp.x + 3 + i * 3, y: hosp.y + 5, level: i < 2 ? 1 : 0, kind: i % 2 ? 'pistolero' : 'predone', tag: 'ospedale' });
  scatter(m, r, 110, 6, 88, 86, 30, 'car', 3, 2, { node: 'rottame', label: 'Auto abbandonata' }, true);
  scatter(m, r, 110, 6, 88, 86, 6, 'policecar', 3, 2, { loot: 'polizia', label: 'Auto della polizia' }, true);
  scatter(m, r, 110, 6, 88, 86, 4, 'bus', 6, 2, { node: 'rottame', label: 'Autobus' }, true);
  scatter(m, r, 110, 6, 88, 86, 18, 'barrier', 2, 1);
  scatter(m, r, 110, 6, 88, 86, 12, 'trash', 1, 1, { loot: 'casa', label: 'Sacchi' });
  scatter(m, r, 110, 6, 88, 86, 10, 'corpse', 1, 1, { blocks: false, loot: 'casa', label: 'Cadavere' });
  scatter(m, r, 110, 6, 88, 86, 10, 'lamppost', 1, 1);
  for (let i = 0; i < 40; i++) m.spawns.push({ x: randInt(r, 112, 196), y: randInt(r, 8, 90), level: 0, kind: pick(r, ['vagante', 'vagante', 'vagante', 'corridore', 'urlatore', 'gonfio', 'corazzato']) });
}

function placeTag(m: WorldMap, b: Building, level: number, kind: string, tag: string, label: string, blocks = true) {
  for (let t = 0; t < 200; t++) {
    const x = b.x + 1 + ((t * 7) % (b.w - 2)), y = b.y + 1 + ((t * 3) % (b.h - 2));
    if (m.solid(level, x, y) || m.propAt(level, x, y)) continue;
    if (m.addProp({ kind, x, y, w: 1, h: 1, level, bld: b.id, blocks, tag, label })) { fixReach(m, b, level, level === 0 ? [b.x + Math.floor(b.w / 2), b.y + b.h - 2] : [b.stairs!.x, b.stairs!.y + 1]); return; }
  }
}

function genIndustry(m: WorldMap, r: RNG) {
  road(m, 112, 150, 86, 4);
  road(m, 150, 126, 4, 70);
  fillRect(m, 110, 126, 88, 70, G.CONCRETE);
  road(m, 112, 150, 86, 4, false);
  road(m, 150, 126, 4, 70, false);
  for (let y = 126; y < 196; y++) for (let x = 110; x < 198; x++) if (hash2(x, y, 7) < 0.12 && !m.wall[m.idx(x, y)]) m.ground[m.idx(x, y)] = G.GRAVEL;
  const fond = makeBuilding(m, r, 158, 160, 30, 22, { name: 'Fonderia Vulcano', kind: 'fabbrica', floors: 2, roof: 'metal', outer: Wl.METALW, floor: G.METAL, upperFloor: G.METAL, door: 'n', doorW: 3, zone: 'industria', furn: 'fabbrica', tag: 'fonderia', mezzanine: true, partitions: false });
  makeBuilding(m, r, 114, 130, 22, 15, { name: 'Capannone Logistica', kind: 'capannone', floors: 1, roof: 'metal', outer: Wl.METALW, floor: G.CONCRETE, door: 's', doorW: 3, zone: 'industria', furn: 'capannone', partitions: false });
  makeBuilding(m, r, 158, 130, 18, 14, { name: 'Cartiera', kind: 'fabbrica', floors: 2, roof: 'metal', outer: Wl.CONCRETE, floor: G.CONCRETE, door: 's', doorW: 2, zone: 'industria', furn: 'fabbrica', mezzanine: true, partitions: false });
  makeBuilding(m, r, 180, 130, 14, 12, { name: 'Uffici', kind: 'appartamenti', floors: 2, roof: 'flat', outer: Wl.CONCRETE, floor: G.CARPET, door: 's', zone: 'industria', furn: 'comando' });
  makeBuilding(m, r, 114, 158, 20, 14, { name: 'Magazzino Frigo', kind: 'capannone', floors: 1, roof: 'flat', outer: Wl.CONCRETE, floor: G.CONCRETE, door: 'n', doorW: 2, zone: 'industria', furn: 'capannone' });
  // ripetitori del "Canto" nella fonderia (storia, capitolo 4)
  for (let i = 0; i < 3; i++) {
    const x = fond.x + 5 + i * 9, y = fond.y + 8 + (i % 2) * 6;
    const old = m.propAt(0, x, y); if (old) m.removeProp(old);
    m.addProp({ kind: 'repeater', x, y, w: 1, h: 1, level: 0, bld: fond.id, blocks: true, tag: 'ripetitore' + (i + 1), label: 'Ripetitore' });
  }
  placeTag(m, fond, 1, 'papers', 'documento_eco', 'Documenti', false);
  fixReach(m, fond, 0, [fond.x + 15, fond.y]);
  for (let i = 0; i < 5; i++) m.spawns.push({ x: fond.x + 4 + i * 5, y: fond.y + 4 + (i % 3) * 5, level: i === 4 ? 1 : 0, kind: i === 0 ? 'capitano' : i % 2 ? 'mercenario' : 'mercenario_pesante', tag: 'fonderia' });
  // piazzale dei container
  for (let i = 0; i < 9; i++) scatter(m, r, 112, 176, 40, 18, 1, 'container', 4, 2, { v: i });
  scatter(m, r, 110, 126, 88, 70, 18, 'barrel', 1, 1);
  scatter(m, r, 110, 126, 88, 70, 6, 'toxic', 1, 1);
  scatter(m, r, 110, 126, 88, 70, 14, 'crate', 1, 1, { loot: 'industria', label: 'Cassa' });
  scatter(m, r, 110, 126, 88, 70, 12, 'junk', 1, 1, { node: 'cumulo', label: 'Cumulo di rottami' });
  scatter(m, r, 110, 126, 88, 70, 6, 'truck', 4, 2, { node: 'rottame', label: 'Camion' }, true);
  scatter(m, r, 110, 126, 88, 70, 10, 'tires', 1, 1);
  for (let i = 0; i < 34; i++) m.spawns.push({ x: randInt(r, 112, 196), y: randInt(r, 128, 194), level: 0, kind: pick(r, ['vagante', 'corridore', 'gonfio', 'corazzato', 'urlatore', 'vagante']) });
  m.spawns.push({ x: 140, y: 186, level: 0, kind: 'bruto' });
}

function genMilitary(m: WorldMap, r: RNG) {
  // recinzione con cancello a nord-est verso la statale
  wallRect(m, 8, 134, 88, 60, Wl.FENCE, [[60, 134], [61, 134], [62, 134], [95, 160], [95, 161]]);
  fillRect(m, 9, 135, 86, 58, G.DRYGRASS);
  road(m, 60, 124, 3, 50, false);
  road(m, 20, 170, 70, 3, false);
  for (let y = 135; y < 193; y++) for (let x = 9; x < 95; x++) if (hash2(x, y, 5) < 0.18) m.ground[m.idx(x, y)] = G.SAND;
  makeBuilding(m, r, 14, 140, 18, 9, { name: 'Caserma A', kind: 'caserma_mil', floors: 1, roof: 'camo', outer: Wl.CONCRETE, floor: G.CONCRETE, door: 's', zone: 'militare', furn: 'caserma_mil' });
  makeBuilding(m, r, 14, 152, 18, 9, { name: 'Caserma B', kind: 'caserma_mil', floors: 1, roof: 'camo', outer: Wl.CONCRETE, floor: G.CONCRETE, door: 'n', zone: 'militare', furn: 'caserma_mil' });
  makeBuilding(m, r, 38, 140, 10, 8, { name: 'Armeria', kind: 'caserma_mil', floors: 1, roof: 'flat', outer: Wl.CONCRETE, floor: G.METAL, door: 's', zone: 'militare', furn: 'caserma_mil', partitions: false });
  const hq = makeBuilding(m, r, 66, 138, 18, 13, { name: 'Comando', kind: 'comando', floors: 2, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, upperFloor: G.CARPET, door: 's', doorW: 2, zone: 'militare', furn: 'comando', tag: 'comando' });
  placeTag(m, hq, 1, 'desk', 'tessera', 'Ufficio del comandante');
  placeTag(m, hq, 1, 'radio', 'registrazione', 'Registratore');
  // bunker di Aurora: la porta blindata si apre con la tessera
  const bunk = makeBuilding(m, r, 30, 176, 26, 14, { name: 'Bunker Aurora', kind: 'bunker', floors: 1, roof: 'camo', outer: Wl.CONCRETE, floor: G.METAL, door: 'n', doorW: 2, zone: 'militare', furn: 'bunker', tag: 'bunker' });
  // la porta blindata chiude il varco nel muro nord
  let dx = bunk.x + Math.floor(bunk.w / 2) - 1;
  for (let x = bunk.x + 1; x < bunk.x + bunk.w - 2; x++) if (!m.wall[m.idx(x, bunk.y)] && !m.wall[m.idx(x + 1, bunk.y)]) { dx = x; break; }
  for (let i = 0; i < 2; i++) { m.wall[m.idx(dx + i, bunk.y)] = Wl.NONE; for (const yy of [bunk.y, bunk.y + 1, bunk.y - 1]) { const p = m.propAt(0, dx + i, yy); if (p) m.removeProp(p); } }
  m.addProp({ kind: 'blastdoor', x: dx, y: bunk.y, w: 2, h: 1, level: 0, bld: bunk.id, blocks: true, tag: 'porta_bunker', label: 'Porta blindata' });
  placeTag(m, bunk, 0, 'eco_core', 'nucleo_eco', 'Nucleo ECO');
  m.spawns.push({ x: bunk.x + 13, y: bunk.y + 7, level: 0, kind: 'pastore', tag: 'bunker' });
  for (let i = 0; i < 4; i++) m.spawns.push({ x: bunk.x + 4 + i * 5, y: bunk.y + 4, level: 0, kind: i % 2 ? 'agente' : 'corazzato', tag: 'bunker' });
  scatter(m, r, 10, 136, 84, 56, 14, 'tent', 2, 2);
  scatter(m, r, 10, 136, 84, 56, 8, 'truck', 4, 2, { node: 'rottame', label: 'Camion militare' });
  scatter(m, r, 10, 136, 84, 56, 18, 'ammo', 1, 1, { loot: 'militare', label: 'Cassa di munizioni' });
  scatter(m, r, 10, 136, 84, 56, 10, 'crate', 2, 1, { loot: 'militare', label: 'Cassa militare' });
  // trincee di sacchi
  for (let i = 0; i < 10; i++) {
    const x = randInt(r, 12, 88), y = randInt(r, 162, 190), len = randInt(r, 3, 6), hor = r() < 0.5;
    for (let k = 0; k < len; k++) { const gx = hor ? x + k : x, gy = hor ? y : y + k; const kk = m.idx(gx, gy); if (!m.wall[kk] && m.bldGrid[kk] < 0 && !m.propCell.has(m.key(0, gx, gy))) m.wall[kk] = Wl.SANDBAG; }
  }
  for (let i = 0; i < 30; i++) m.spawns.push({ x: randInt(r, 10, 92), y: randInt(r, 136, 190), level: 0, kind: pick(r, ['soldato_z', 'soldato_z', 'corazzato', 'corridore', 'mercenario', 'vagante']) });
  for (let i = 0; i < 4; i++) m.spawns.push({ x: hq.x + 3 + i * 4, y: hq.y + 5, level: i < 2 ? 1 : 0, kind: i % 2 ? 'mercenario' : 'agente', tag: 'comando' });
}

function genRaiders(m: WorldMap, r: RNG) {
  const x0 = 162, y0 = 96, w = 32, h = 22;
  fillRect(m, x0, y0, w, h, G.DIRT);
  wallRect(m, x0, y0, w, h, Wl.SCRAP, [[x0, y0 + 10], [x0, y0 + 11], [x0, y0 + 12]]);
  m.addProp({ kind: 'bus', x: x0 + 3, y: y0 + 3, w: 6, h: 2, level: 0, bld: -1, blocks: true, v: 1, label: 'Bus corazzato' });
  m.addProp({ kind: 'bus', x: x0 + 20, y: y0 + 16, w: 6, h: 2, level: 0, bld: -1, blocks: true, v: 1, label: 'Bus corazzato' });
  makeBuilding(m, r, x0 + 18, y0 + 3, 11, 8, { name: 'Baracca di Rasoio', kind: 'predoni', floors: 1, roof: 'scrap', outer: Wl.SCRAP, floor: G.WOOD, door: 's', zone: 'corvi', furn: 'predoni', tag: 'baracca', partitions: false });
  scatter(m, r, x0 + 1, y0 + 1, w - 2, h - 2, 5, 'tent', 2, 2);
  scatter(m, r, x0 + 1, y0 + 1, w - 2, h - 2, 6, 'woodcrate', 1, 1, { loot: 'predoni', label: 'Cassa dei predoni' });
  scatter(m, r, x0 + 1, y0 + 1, w - 2, h - 2, 5, 'barrel', 1, 1);
  scatter(m, r, x0 + 1, y0 + 1, w - 2, h - 2, 3, 'brazier', 1, 1);
  m.spawns.push({ x: x0 + 23, y: y0 + 6, level: 0, kind: 'rasoio', tag: 'corvi' });
  m.spawns.push({ x: x0 + 25, y: y0 + 5, level: 0, kind: 'kira', tag: 'kira' });
  for (let i = 0; i < 9; i++) m.spawns.push({ x: x0 + 3 + randInt(r, 0, w - 6), y: y0 + 3 + randInt(r, 0, h - 6), level: 0, kind: i % 3 === 0 ? 'pistolero' : 'predone', tag: 'corvi' });
}

function genNature(m: WorldMap, r: RNG) {
  // stagno nel Bosco Nero
  for (let y = 98; y < 114; y++) for (let x = 14; x < 34; x++) {
    const dx = (x - 24) / 10, dy = (y - 106) / 7;
    if (dx * dx + dy * dy + hash2(x, y, 3) * 0.25 < 1) m.ground[m.idx(x, y)] = G.WATER;
    else if (dx * dx + dy * dy < 1.4) m.ground[m.idx(x, y)] = G.SAND;
  }
  scatter(m, r, 4, 84, 38, 36, 70, 'pine', 1, 1, { node: 'albero', label: 'Pino' });
  scatter(m, r, 4, 84, 38, 36, 40, 'tree', 1, 1, { node: 'albero', label: 'Albero' });
  scatter(m, r, 4, 84, 38, 36, 20, 'bush', 1, 1, { blocks: false });
  scatter(m, r, 4, 84, 38, 36, 6, 'rock', 2, 2);
  // campi bruciati a est dell'avamposto
  for (let y = 94; y < 118; y++) for (let x = 110; x < 156; x++) if (hash2(x >> 2, y >> 2, 6) < 0.5 && m.ground[m.idx(x, y)] !== G.ROAD) m.ground[m.idx(x, y)] = hash2(x, y, 8) < 0.5 ? G.FIELD : G.DRYGRASS;
  scatter(m, r, 108, 92, 50, 26, 16, 'deadtree', 1, 1, { node: 'albero', label: 'Albero secco' });
  scatter(m, r, 108, 92, 50, 26, 8, 'wreck', 3, 2, { node: 'rottame', label: 'Auto bruciata' });
  scatter(m, r, 108, 92, 50, 26, 6, 'junk', 1, 1, { node: 'cumulo', label: 'Cumulo di rottami' });
  // statale: auto abbandonate in colonna
  scatter(m, r, 0, 119, 200, 6, 26, 'car', 3, 2, { node: 'rottame', label: 'Auto abbandonata' }, true);
  scatter(m, r, 0, 119, 200, 6, 4, 'bus', 6, 2, { node: 'rottame', label: 'Autobus' }, true);
  // alberi sparsi ovunque nel verde
  scatter(m, r, 2, 2, 196, 196, 80, 'tree', 1, 1, { node: 'albero', label: 'Albero' });
  scatter(m, r, 2, 2, 196, 196, 40, 'bush', 1, 1, { blocks: false });
  for (let i = 0; i < 20; i++) m.spawns.push({ x: randInt(r, 6, 40), y: randInt(r, 86, 126), level: 0, kind: 'vagante' });
  for (let i = 0; i < 18; i++) m.spawns.push({ x: randInt(r, 106, 156), y: randInt(r, 94, 126), level: 0, kind: pick(r, ['vagante', 'corridore', 'predone']) });
}
