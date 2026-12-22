// Generatore dei piani: stanze, corridoi, colonne, torce, forzieri e mostri. Solo dati, niente grafica.
import { Rng } from './rng';
import { bossForFloor, enemiesForFloor, isBossFloor } from './enemies';

export const WALL = 0;
export const FLOOR = 1;
export const PILLAR = 2;

export interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Theme {
  id: string;
  name: string;
  floor: string;
  floor2: string;
  wall: string;
  wallTop: string;
  fog: string;
  light: string;
}

export const THEMES: Theme[] = [
  { id: 'catacombe', name: 'Catacombe', floor: '#4a4f5c', floor2: '#42464f', wall: '#2c303a', wallTop: '#5b6172', fog: '#0d0f16', light: '#ffb766' },
  { id: 'fogne', name: 'Fogne antiche', floor: '#3e5148', floor2: '#374840', wall: '#24302a', wallTop: '#4f6b5c', fog: '#08110d', light: '#c8ff9e' },
  { id: 'volte', name: 'Volte delle tele', floor: '#4b3f55', floor2: '#43384c', wall: '#2a2231', wallTop: '#64547a', fog: '#0e0912', light: '#e0a8ff' },
  { id: 'magma', name: 'Cuore di magma', floor: '#55392f', floor2: '#4b3229', wall: '#2e1d18', wallTop: '#7a4a35', fog: '#140705', light: '#ff8a3d' },
];

export function themeForFloor(floor: number): Theme {
  return THEMES[Math.floor((floor - 1) / 5) % THEMES.length];
}

export interface Spawn {
  x: number;
  y: number;
  enemyId: string;
  room: number;
}

/** Cose della mappa con cui si interagisce. */
export type PropKind =
  | 'pietra'
  | 'bacheca'
  | 'carovana'
  | 'misterioso'
  | 'altare'
  | 'terme'
  | 'vaso'
  | 'fontana'
  | 'altare-sangue'
  | 'bara'
  | 'pozzo'
  | 'incudine'
  | 'statua'
  | 'tomo'
  | 'portale'
  | 'calderone'
  | 'braciere'
  | 'casa'
  // dentro la casa
  | 'letto'
  | 'camino'
  | 'cucina'
  | 'armadio'
  | 'baule'
  | 'libreria'
  | 'mappe'
  | 'diario'
  | 'forziere'
  | 'botti'
  | 'uscita'
  // nel mondo e negli edifici: bauli da saccheggiare e porte degli edifici
  | 'scrigno'
  | 'ingresso'
  // nel municipio: l'albo degli eroi (mostri e boss sconfitti)
  | 'albo'
  // nella locanda: sedie e sgabelli, il letto delle stanze, il bersaglio delle freccette
  | 'sedia'
  | 'stanza'
  | 'freccette'
  // barili di polvere da sparo: si colpiscono ed esplodono addosso ai mostri
  | 'barile'
  // la Torre di Guardia del villaggio: la scala per salire e il varco dei merli per scendere
  | 'scala'
  | 'botola'
  // in casa, nella sala dei trofei: la targa davanti a un cimelio (sala.ts)
  | 'targa'
  // i sotterranei (sotterranei.ts): il pozzo nel villaggio, la scala per il piano sotto, la fonte che ristora
  | 'fondatori'
  | 'discesa'
  | 'fonte';

export type AltarKind = 'forza' | 'pietra' | 'furia' | 'occhio' | 'vento';

export interface PropSpot {
  x: number;
  y: number;
  kind: PropKind;
  variant?: AltarKind;
  /** bauli: chiave del salvataggio, livello del bottino e nome; porte: edificio */
  key?: string;
  tier?: number;
  name?: string;
  bld?: number;
  rich?: boolean;
  /** sedie: da che parte guarda chi si siede */
  face?: number;
}

export interface DungeonData {
  floor: number;
  w: number;
  h: number;
  tiles: Uint8Array;
  rooms: Room[];
  start: { x: number; y: number };
  stairs: { x: number; y: number };
  torches: { x: number; y: number; nx: number; ny: number }[];
  chests: { x: number; y: number }[];
  props: PropSpot[];
  spawns: Spawn[];
  boss: boolean;
  theme: Theme;
}

export function tileAt(d: Pick<DungeonData, 'w' | 'h' | 'tiles'>, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= d.w || y >= d.h) return WALL;
  return d.tiles[y * d.w + x];
}

export function walkable(d: Pick<DungeonData, 'w' | 'h' | 'tiles'>, x: number, y: number): boolean {
  return tileAt(d, x, y) === FLOOR;
}

function carve(tiles: Uint8Array, w: number, x: number, y: number) {
  tiles[y * w + x] = FLOOR;
}

function carveRoom(tiles: Uint8Array, w: number, r: Room) {
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) carve(tiles, w, x, y);
}

function center(r: Room) {
  return { x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) };
}

function carveCorridor(tiles: Uint8Array, w: number, h: number, a: Room, b: Room, rng: Rng) {
  const ca = center(a);
  const cb = center(b);
  const horizFirst = rng.chance(0.5);
  const hline = (y: number, x0: number, x1: number) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      carve(tiles, w, x, y);
      if (y + 1 < h - 1) carve(tiles, w, x, y + 1);
    }
  };
  const vline = (x: number, y0: number, y1: number) => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
      carve(tiles, w, x, y);
      if (x + 1 < w - 1) carve(tiles, w, x + 1, y);
    }
  };
  if (horizFirst) {
    hline(ca.y, ca.x, cb.x);
    vline(cb.x, ca.y, cb.y);
  } else {
    vline(ca.x, ca.y, cb.y);
    hline(cb.y, ca.x, cb.x);
  }
}

/** Distanze a passi (4 direzioni) da un punto; -1 = irraggiungibile. */
/**
 * Distanze a passi da (sx, sy). `maxD` ferma la ricerca oltre quella distanza (il resto resta -1);
 * `buf` riusa gli stessi array a ogni chiamata, così non si crea spazzatura per il raccoglitore.
 */
export function bfs(d: Pick<DungeonData, 'w' | 'h' | 'tiles'>, sx: number, sy: number, maxD = Infinity, buf?: { dist: Int32Array; q: Int32Array }): Int32Array {
  const n = d.w * d.h;
  const dist = buf && buf.dist.length === n ? buf.dist.fill(-1) : new Int32Array(n).fill(-1);
  if (!walkable(d, sx, sy)) return dist;
  const q = buf && buf.q.length === n ? buf.q : new Int32Array(n);
  let head = 0;
  let tail = 0;
  q[tail++] = sy * d.w + sx;
  dist[sy * d.w + sx] = 0;
  while (head < tail) {
    const i = q[head++];
    const nd = dist[i] + 1;
    if (nd > maxD) continue;
    const x = i % d.w;
    const y = (i / d.w) | 0;
    if (x > 0 && dist[i - 1] < 0 && d.tiles[i - 1] === FLOOR) (dist[i - 1] = nd), (q[tail++] = i - 1);
    if (x < d.w - 1 && dist[i + 1] < 0 && d.tiles[i + 1] === FLOOR) (dist[i + 1] = nd), (q[tail++] = i + 1);
    if (y > 0 && dist[i - d.w] < 0 && d.tiles[i - d.w] === FLOOR) (dist[i - d.w] = nd), (q[tail++] = i - d.w);
    if (y < d.h - 1 && dist[i + d.w] < 0 && d.tiles[i + d.w] === FLOOR) (dist[i + d.w] = nd), (q[tail++] = i + d.w);
  }
  return dist;
}

export function allFloorReachable(d: Pick<DungeonData, 'w' | 'h' | 'tiles'>, sx: number, sy: number): boolean {
  const dist = bfs(d, sx, sy);
  for (let i = 0; i < d.tiles.length; i++) if (d.tiles[i] === FLOOR && dist[i] < 0) return false;
  return true;
}

function overlaps(a: Room, b: Room, pad: number) {
  return a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.y - pad < b.y + b.h && a.y + a.h + pad > b.y;
}

function placeTorches(d: DungeonData, rng: Rng) {
  for (const r of d.rooms) {
    const cands: { x: number; y: number; nx: number; ny: number }[] = [];
    for (let x = r.x; x < r.x + r.w; x++) {
      if (tileAt(d, x, r.y - 1) === WALL) cands.push({ x, y: r.y - 1, nx: 0, ny: 1 });
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      if (tileAt(d, r.x - 1, y) === WALL) cands.push({ x: r.x - 1, y, nx: 1, ny: 0 });
      if (tileAt(d, r.x + r.w, y) === WALL) cands.push({ x: r.x + r.w, y, nx: -1, ny: 0 });
    }
    rng.shuffle(cands);
    const n = Math.min(cands.length, r.w * r.h > 60 ? 3 : 2);
    const used: { x: number; y: number }[] = [];
    for (const c of cands) {
      if (used.length >= n) break;
      if (used.some((u) => Math.abs(u.x - c.x) + Math.abs(u.y - c.y) < 4)) continue;
      used.push(c);
      d.torches.push(c);
    }
  }
}

function addPillars(d: DungeonData, r: Room, rng: Rng) {
  if (r.w < 8 || r.h < 8) return;
  const pts = [
    { x: r.x + 2, y: r.y + 2 },
    { x: r.x + r.w - 3, y: r.y + 2 },
    { x: r.x + 2, y: r.y + r.h - 3 },
    { x: r.x + r.w - 3, y: r.y + r.h - 3 },
  ];
  for (const p of pts) {
    if (!rng.chance(0.7)) continue;
    const i = p.y * d.w + p.x;
    d.tiles[i] = PILLAR;
    if (!allFloorReachable(d, d.start.x, d.start.y)) d.tiles[i] = FLOOR;
  }
}

function pickSpawnTile(d: DungeonData, r: Room, rng: Rng, taken: Set<number>): { x: number; y: number } | null {
  for (let tries = 0; tries < 30; tries++) {
    const x = rng.int(r.x + 1, r.x + r.w - 2);
    const y = rng.int(r.y + 1, r.y + r.h - 2);
    const i = y * d.w + x;
    if (d.tiles[i] !== FLOOR || taken.has(i)) continue;
    if (x === d.stairs.x && y === d.stairs.y) continue;
    taken.add(i);
    return { x, y };
  }
  return null;
}

export function generateFloor(floor: number, seed: number): DungeonData {
  const rng = new Rng(seed ^ (floor * 0x9e3779b1));
  return isBossFloor(floor) ? bossFloor(floor, rng) : normalFloor(floor, rng);
}

function normalFloor(floor: number, rng: Rng): DungeonData {
  for (let attempt = 0; attempt < 20; attempt++) {
    // mappe grandi: crescono un po' scendendo
    const size = 50 + Math.min(floor, 14);
    const w = size;
    const h = size;
    const tiles = new Uint8Array(w * h);
    const rooms: Room[] = [];
    const want = 10 + Math.min(Math.floor(floor / 2), 4);
    for (let i = 0; i < 600 && rooms.length < want; i++) {
      const rw = rng.int(6, 12);
      const rh = rng.int(6, 10);
      const r = { x: rng.int(2, w - rw - 3), y: rng.int(2, h - rh - 3), w: rw, h: rh };
      if (rooms.some((o) => overlaps(o, r, 3))) continue;
      rooms.push(r);
    }
    if (rooms.length < 8) continue;
    for (const r of rooms) carveRoom(tiles, w, r);

    // Albero di copertura minimo (Prim) sui centri, più un anello per non avere solo vicoli ciechi.
    const inTree = [0];
    const edges: [number, number][] = [];
    while (inTree.length < rooms.length) {
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (const a of inTree) {
        for (let b = 0; b < rooms.length; b++) {
          if (inTree.includes(b)) continue;
          const ca = center(rooms[a]);
          const cb = center(rooms[b]);
          const dd = Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y);
          if (dd < bestD) (bestD = dd), (best = [a, b]);
        }
      }
      if (!best) break;
      edges.push(best);
      inTree.push(best[1]);
    }
    for (let k = 0; k < 4; k++) {
      const a = rng.int(0, rooms.length - 1);
      const b = rng.int(0, rooms.length - 1);
      if (a !== b) edges.push([a, b]);
    }
    for (const [a, b] of edges) carveCorridor(tiles, w, h, rooms[a], rooms[b], rng);

    const startRoom = rng.int(0, rooms.length - 1);
    const start = center(rooms[startRoom]);
    const d: DungeonData = {
      floor,
      w,
      h,
      tiles,
      rooms,
      start,
      stairs: start,
      torches: [],
      chests: [],
      props: [],
      spawns: [],
      boss: false,
      theme: themeForFloor(floor),
    };
    const dist = bfs(d, start.x, start.y);
    let far = -1;
    let farRoom = startRoom;
    rooms.forEach((r, i) => {
      const c = center(r);
      const dd = dist[c.y * w + c.x];
      if (dd > far) (far = dd), (farRoom = i);
    });
    if (far < 20) continue;
    d.stairs = center(rooms[farRoom]);

    rooms.forEach((r, i) => {
      if (i !== startRoom && i !== farRoom) addPillars(d, r, rng);
    });
    if (!allFloorReachable(d, start.x, start.y)) continue;
    placeTorches(d, rng);

    const taken = new Set<number>();
    const pool = enemiesForFloor(floor);
    rooms.forEach((r, i) => {
      if (i === startRoom) return;
      const area = r.w * r.h;
      const base = 2 + Math.floor(floor * 0.3) + (area > 55 ? 1 : 0);
      const n = Math.min(8, base + rng.int(0, 1));
      for (let k = 0; k < n; k++) {
        const t = pickSpawnTile(d, r, rng, taken);
        if (!t) break;
        // Lontano dall'ingresso.
        if (Math.abs(t.x - start.x) + Math.abs(t.y - start.y) < 7) continue;
        const e = rng.weighted(pool, (p) => p.weight * (p.from === floor ? 1.4 : 1));
        d.spawns.push({ x: t.x, y: t.y, enemyId: e.id, room: i });
      }
      if (i !== farRoom && rng.chance(0.35)) {
        const t = pickSpawnTile(d, r, rng, taken);
        if (t) d.chests.push(t);
      }
    });
    placeProps(d, rng, taken, startRoom, farRoom);
    return d;
  }
  throw new Error('Impossibile generare il piano');
}

/** Altari, terme, vasi e le altre cose da usare: almeno una decina per piano, sparse nelle stanze. */
function placeProps(d: DungeonData, rng: Rng, taken: Set<number>, startRoom: number, farRoom: number) {
  const free = (room: number) => {
    const r = d.rooms[room];
    // gli oggetti stanno vicino ai muri per non intralciare i combattimenti
    for (let tries = 0; tries < 40; tries++) {
      const edge = rng.int(0, 3);
      const x = edge === 0 ? r.x + 1 : edge === 1 ? r.x + r.w - 2 : rng.int(r.x + 1, r.x + r.w - 2);
      const y = edge === 2 ? r.y + 1 : edge === 3 ? r.y + r.h - 2 : rng.int(r.y + 1, r.y + r.h - 2);
      const i = y * d.w + x;
      if (d.tiles[i] !== FLOOR || taken.has(i)) continue;
      if (Math.abs(x - d.stairs.x) + Math.abs(y - d.stairs.y) < 4) continue;
      if (Math.abs(x - d.start.x) + Math.abs(y - d.start.y) < 2) continue;
      // niente oggetti attaccati: si lascia un passaggio
      let near = false;
      for (const o of taken) if (Math.abs((o % d.w) - x) + Math.abs(((o / d.w) | 0) - y) < 2) near = true;
      if (near) continue;
      taken.add(i);
      return { x, y };
    }
    return null;
  };
  const rooms = d.rooms.map((_, i) => i).filter((i) => i !== startRoom);
  rng.shuffle(rooms);
  let k = 0;
  const nextRoom = () => rooms[k++ % rooms.length];
  const put = (kind: PropKind, room = nextRoom(), variant?: AltarKind) => {
    const t = free(room);
    if (t) d.props.push({ x: t.x, y: t.y, kind, variant });
  };
  const altars: AltarKind[] = ['forza', 'pietra', 'furia', 'occhio', 'vento'];
  rng.shuffle(altars);
  put('altare', nextRoom(), altars[0]);
  if (rng.chance(0.6)) put('altare', nextRoom(), altars[1]);
  if (rng.chance(0.55)) put('terme');
  put('fontana');
  if (rng.chance(0.6)) put('altare-sangue');
  if (d.floor >= 2 && rng.chance(0.7)) put('bara');
  if (rng.chance(0.6)) put('pozzo');
  if (rng.chance(0.55)) put('incudine');
  if (rng.chance(0.5)) put('statua');
  if (rng.chance(0.5)) put('tomo');
  if (rng.chance(0.65)) put('calderone');
  if (rng.chance(0.6)) put('braciere');
  // portale runico: lontano dalle scale, porta vicino a loro
  const portalRoom = rooms.find((i) => i !== farRoom);
  if (portalRoom !== undefined) put('portale', portalRoom);
  // vasi a gruppi
  for (let g = 0; g < 4; g++) {
    const room = nextRoom();
    const n = rng.int(2, 4);
    for (let j = 0; j < n; j++) put('vaso', room);
  }
}

function bossFloor(floor: number, rng: Rng): DungeonData {
  const w = 27;
  const h = 34;
  const tiles = new Uint8Array(w * h);
  const arena: Room = { x: 4, y: 3, w: 19, h: 17 };
  const hall: Room = { x: 10, y: 26, w: 7, h: 5 };
  carveRoom(tiles, w, arena);
  carveRoom(tiles, w, hall);
  for (let y = arena.y + arena.h; y < hall.y; y++) for (let x = 12; x <= 14; x++) carve(tiles, w, x, y);
  const d: DungeonData = {
    floor,
    w,
    h,
    tiles,
    rooms: [arena, hall],
    start: { x: 13, y: 28 },
    stairs: { x: 13, y: 8 },
    torches: [],
    chests: [],
    props: [],
    spawns: [],
    boss: true,
    theme: themeForFloor(floor),
  };
  for (const p of [
    { x: 8, y: 7 },
    { x: 18, y: 7 },
    { x: 8, y: 15 },
    { x: 18, y: 15 },
  ])
    tiles[p.y * w + p.x] = PILLAR;
  placeTorches(d, rng);
  d.props.push({ x: 11, y: 27, kind: 'fontana' }, { x: 15, y: 27, kind: 'calderone' }, { x: 10, y: 30, kind: 'vaso' }, { x: 16, y: 30, kind: 'vaso' });
  d.spawns.push({ x: 13, y: 9, enemyId: bossForFloor(floor).id, room: 0 });
  return d;
}
