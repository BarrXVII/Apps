// Gli interni degli edifici del mondo: case abbandonate, chiese e torri. Ogni edificio ha sempre
// la stessa pianta (seme fisso), con i suoi mostri e i suoi bauli. Si entra dalla porta in basso.
import { generaSotto, pianoDi } from './sotterranei';
import { FLOOR, WALL, type PropSpot, type Spawn } from './dungeon';
import { ENEMY_BY_ID } from './enemies';
import type { Deco, Furn, HouseData } from './house';
import type { Building } from './overworld';
import { REGIONS } from './overworld';
import { Rng } from './rng';

const THEMES = {
  rovina: { id: 'rovina', name: 'Casa abbandonata', floor: '#5a4030', floor2: '#4e382a', wall: '#8a7a62', wallTop: '#3a2a1c', fog: '#0c0907', light: '#ffb070' },
  chiesa: { id: 'chiesa', name: 'Chiesa', floor: '#5c5a62', floor2: '#504e56', wall: '#7a7480', wallTop: '#3a3640', fog: '#08080c', light: '#c8d8ff' },
  torre: { id: 'torre', name: 'Torre', floor: '#56504a', floor2: '#4a4540', wall: '#6e665c', wallTop: '#352f2a', fog: '#0a0806', light: '#ffc080' },
  grotta: { id: 'grotta', name: 'Grotta', floor: '#3a3430', floor2: '#332e2a', wall: '#4a4440', wallTop: '#24201c', fog: '#050404', light: '#9fd0ff' },
};

/** Mostri delle grotte, per boss: goblin e troll nell'antro, cristalli viventi in miniera, vermi nella tana. */
export const CAVE_POOL: Record<string, string[]> = {
  'boss-troll': ['goblin', 'goblin', 'pipistrello', 'troll'],
  'boss-cristallo': ['cristallino', 'goblin', 'cristallino', 'golem-roccia'],
  'boss-verme': ['verme', 'scorpione', 'verme', 'goblin'],
  'boss-ares': ['diavoletto', 'scheletro', 'diavoletto', 'ghoul'],
};

/**
 * Una grotta: una catena di caverne tonde collegate da gallerie tortuose, dalla bocca in basso fino
 * alla sala del boss in alto, con due caverne laterali per i tesori. Stessa grotta a ogni visita
 * (seme fisso); il boss non torna una volta sconfitto, i mostri sì.
 */
export function generateCave(b: Building, withEnemies: boolean, bossDown: boolean): HouseData {
  const rng = new Rng(0xca7e + b.id * 104729);
  const W = 38;
  const H = 46;
  const tiles = new Uint8Array(W * H).fill(WALL);
  const walls = new Uint8Array(W * H).fill(1);
  const open = (x: number, y: number) => {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 1) return;
    tiles[y * W + x] = FLOOR;
    walls[y * W + x] = 0;
  };
  const blob = (cx: number, cy: number, r: number) => {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        // bordo irregolare: il raggio cambia con l'angolo
        const a = Math.atan2(y - cy, x - cx);
        const rr = r * (0.85 + 0.15 * Math.sin(a * 3 + cx) + 0.08 * Math.sin(a * 5 + cy));
        if (Math.hypot(x - cx, y - cy) <= rr) open(x, y);
      }
  };
  const tunnel = (ax: number, ay: number, bx: number, by: number, w = 1.3) => {
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(len * 2);
    const bend = rng.range(-3, 3);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const off = Math.sin(t * Math.PI) * bend;
      const px = ax + (bx - ax) * t + (-(by - ay) / len) * off;
      const py = ay + (by - ay) * t + ((bx - ax) / len) * off;
      blob(px, py, w);
    }
  };
  // la catena principale: bocca, quattro caverne a zig-zag, la sala del boss
  const rooms: { x: number; y: number; r: number }[] = [{ x: W / 2, y: H - 5, r: 3.4 }];
  for (let i = 0; i < 4; i++) rooms.push({ x: i % 2 ? rng.range(W * 0.62, W - 8) : rng.range(8, W * 0.38), y: H - 12 - i * 7.2, r: rng.range(3.4, 4.6) });
  const bossRoom = { x: W / 2, y: 8, r: 6 };
  rooms.push(bossRoom);
  rooms.forEach((r) => blob(r.x, r.y, r.r));
  for (let i = 0; i < rooms.length - 1; i++) tunnel(rooms[i].x, rooms[i].y, rooms[i + 1].x, rooms[i + 1].y);
  // due caverne laterali col tesoro, dal lato opposto
  const sides: { x: number; y: number; r: number }[] = [];
  for (const k of [1, 3]) {
    const from = rooms[k];
    const sx = from.x < W / 2 ? W - 7 : 7;
    const side = { x: sx, y: from.y + rng.range(-2, 2), r: 2.6 };
    sides.push(side);
    blob(side.x, side.y, side.r);
    tunnel(from.x, from.y, side.x, side.y, 1.1);
  }
  // la bocca si apre in basso, larga due caselle
  const cx = Math.floor(W / 2);
  const door = { x: cx - 1, y: H - 1 };
  for (let y = H - 3; y < H; y++) for (const x of [cx - 1, cx]) (tiles[y * W + x] = FLOOR), (walls[y * W + x] = 0);
  // pareti rosicchiate: qualche casella di muro accanto al pavimento si apre (allargare non divide mai)
  for (let y = 3; y < H - 3; y++)
    for (let x = 3; x < W - 3; x++) {
      if (tiles[y * W + x] !== WALL) continue;
      const nb = (tiles[y * W + x - 1] === FLOOR ? 1 : 0) + (tiles[y * W + x + 1] === FLOOR ? 1 : 0) + (tiles[(y - 1) * W + x] === FLOOR ? 1 : 0) + (tiles[(y + 1) * W + x] === FLOOR ? 1 : 0);
      if (nb >= 2 && rng.chance(0.35)) walls[y * W + x] = 2; // segnata: si apre dopo il giro
    }
  for (let i = 0; i < W * H; i++) if (walls[i] === 2) (tiles[i] = FLOOR), (walls[i] = 0);
  // stalagmiti nelle caverne grandi (mai nelle gallerie né nella sala del boss)
  for (const r of rooms.slice(1, -1)) {
    const n = rng.int(1, 2);
    for (let k = 0; k < n; k++) {
      const a = rng.range(0, Math.PI * 2);
      const x = Math.round(r.x + Math.cos(a) * r.r * 0.55);
      const y = Math.round(r.y + Math.sin(a) * r.r * 0.55);
      // non chiude passaggi: tutt'attorno dev'essere pavimento
      let ok = true;
      for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1 && ok; ox++) if (tiles[(y + oy) * W + x + ox] !== FLOOR) ok = false;
      if (ok) (tiles[y * W + x] = WALL), (walls[y * W + x] = 1);
    }
  }

  const props: PropSpot[] = [];
  const chest = (x: number, y: number, i: number, rich: boolean) => {
    const fx = Math.round(x);
    const fy = Math.round(y);
    tiles[fy * W + fx] = FLOOR;
    walls[fy * W + fx] = 0;
    props.push({ x: fx, y: fy, kind: 'scrigno', key: bldChestKey(b.id, i), tier: b.tier, rich, name: rich ? 'Tesoro della grotta' : 'Forziere del minatore' });
  };
  sides.forEach((sd, i) => chest(sd.x, sd.y, i, false));
  chest(bossRoom.x, bossRoom.y - 4, 2, true);
  props.push({ x: cx, y: H - 2, kind: 'uscita' });

  const spawns: Spawn[] = [];
  const pool = CAVE_POOL[b.boss ?? ''] ?? REGIONS[b.region].enemies;
  if (withEnemies)
    rooms.slice(1, -1).forEach((r, ri) => {
      const n = 2 + (ri >= 2 ? 1 : 0);
      for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
        const x = Math.round(r.x + rng.range(-r.r * 0.6, r.r * 0.6));
        const y = Math.round(r.y + rng.range(-r.r * 0.6, r.r * 0.6));
        if (tiles[y * W + x] !== FLOOR || spawns.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) < 2)) continue;
        spawns.push({ x, y, enemyId: rng.pick(pool), room: ri });
        k++;
      }
    });
  if (b.boss && !bossDown) spawns.push({ x: Math.round(bossRoom.x), y: Math.round(bossRoom.y), enemyId: b.boss, room: 9 });

  return {
    house: true,
    style: 'grotta',
    name: b.name,
    bld: b.id,
    floor: b.tier,
    w: W,
    h: H,
    tiles,
    walls,
    rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2 }],
    start: { x: cx, y: H - 3 },
    stairs: { x: -50, y: -50 },
    torches: [],
    chests: [],
    props,
    spawns,
    boss: !!(b.boss && !bossDown),
    theme: { ...THEMES.grotta, name: b.name },
    furniture: [],
    decor: [],
    door,
  };
}

/** Chiave del baule numero i dell'edificio (per il salvataggio). */
export const bldChestKey = (b: number, i: number) => `b${b}-${i}`;

/** La pianta di un edificio. `withEnemies` false se è stato ripulito da poco. */
export function generateInterior(b: Building, withEnemies: boolean, bossDown = false): HouseData {
  if (pianoDi(b.id)) return generaSotto(b, withEnemies, bossDown);
  if (b.kind === 'grotta') return generateCave(b, withEnemies, bossDown);
  const rng = new Rng(0x1e7 + b.id * 7919);
  const W = b.kind === 'chiesa' ? 19 : b.kind === 'torre' ? 17 : 20;
  const H = b.kind === 'chiesa' ? 24 : b.kind === 'torre' ? 17 : 15;
  const tiles = new Uint8Array(W * H).fill(FLOOR);
  const walls = new Uint8Array(W * H);
  const wall = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    tiles[y * W + x] = WALL;
    walls[y * W + x] = 1;
  };
  const furniture: Furn[] = [];
  const decor: Deco[] = [];
  const props: PropSpot[] = [];
  const cx = Math.floor(W / 2);

  if (b.kind === 'torre') {
    // torre rotonda: muro dove si esce dal cerchio
    const r = W / 2 - 0.6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) > r) wall(x, y);
  } else {
    for (let x = 0; x < W; x++) wall(x, 0), wall(x, H - 1);
    for (let y = 0; y < H; y++) wall(0, y), wall(W - 1, y);
  }
  // porta in basso al centro, larga due caselle
  const door = { x: cx - 1, y: H - 1 };
  for (const x of [door.x, door.x + 1]) {
    tiles[door.y * W + x] = FLOOR;
    walls[door.y * W + x] = 0;
  }
  if (b.kind === 'torre') for (let y = H - 3; y < H; y++) for (const x of [door.x, door.x + 1]) (tiles[y * W + x] = FLOOR), (walls[y * W + x] = 0);

  const chestSpots: { x: number; y: number; rich?: boolean }[] = [];
  if (b.kind === 'rovina') {
    // una stanza con un tramezzo crollato a metà, mobili rotti e macerie
    for (let y = 1; y <= 6; y++) if (y !== 3 && y !== 4) wall(7, y);
    for (let x = 1; x <= 7; x++) if (x !== 3 && x !== 4 && x !== 5) wall(x, 6);
    furniture.push(
      { kind: 'letto-rotto', x: 1, y: 1, w: 2, h: 3 },
      { kind: 'casse', x: 5, y: 1, w: 1, h: 1 },
      { kind: 'tavolo-rotto', x: 11, y: 4, w: 3, h: 2 },
      { kind: 'braciere', x: 16, y: 1, w: 2, h: 1 },
      { kind: 'botti', x: 16, y: 10, w: 2, h: 2 },
      { kind: 'casse', x: 1, y: 10, w: 2, h: 1 },
      { kind: 'libreria', x: 18, y: 4, w: 1, h: 3, face: Math.PI },
      { kind: 'macerie', x: 9, y: 9, w: 1, h: 1 },
      { kind: 'macerie', x: 4, y: 11, w: 1, h: 1 },
      { kind: 'macerie', x: 13, y: 11, w: 1, h: 1 },
    );
    decor.push(
      { kind: 'tappeto', x: 9, y: 3, w: 6, h: 4, color: '#4a2a22' },
      { kind: 'finestra', x: 4.5, y: 0 },
      { kind: 'finestra', x: 13.5, y: 0 },
      { kind: 'ragnatela', x: 1, y: 1 },
      { kind: 'ragnatela', x: W - 2, y: 1 },
      { kind: 'ossa', x: 6.5, y: 9.5 },
      { kind: 'sedia', x: 10.5, y: 3.5, face: 0.4 },
      { kind: 'quadro', x: 10.5, y: 0 },
    );
    chestSpots.push({ x: 3, y: 2 }, { x: 15, y: 11 });
  } else if (b.kind === 'chiesa') {
    // navata con le panche a destra e a sinistra, colonne, altare in fondo
    furniture.push({ kind: 'altare', x: cx - 2, y: 3, w: 5, h: 2 });
    furniture.push({ kind: 'candelabro', x: cx - 4, y: 3, w: 1, h: 1 }, { kind: 'candelabro', x: cx + 4, y: 3, w: 1, h: 1 });
    furniture.push({ kind: 'organo', x: 1, y: 1, w: 3, h: 2 });
    furniture.push({ kind: 'sarcofago', x: W - 4, y: 1, w: 3, h: 2 });
    for (let y = 8; y <= 18; y += 2) {
      furniture.push({ kind: 'panca', x: 3, y, w: 5, h: 1 });
      furniture.push({ kind: 'panca', x: cx + 2, y, w: 5, h: 1 });
    }
    for (const y of [6, 11, 16]) furniture.push({ kind: 'colonna', x: 1, y, w: 1, h: 1 }, { kind: 'colonna', x: W - 2, y, w: 1, h: 1 });
    decor.push(
      { kind: 'tappeto', x: cx - 1, y: 6, w: 3, h: H - 8, color: '#6a1a22' },
      { kind: 'vetrata', x: cx + 0.5, y: 0, color: '#c77dff' },
      { kind: 'vetrata', x: 5.5, y: 0, color: '#7fd6ff' },
      { kind: 'vetrata', x: W - 5.5, y: 0, color: '#ffd23f' },
      { kind: 'vetrata', x: 0, y: 13.5, face: Math.PI / 2, color: '#ff6b5c' },
      { kind: 'vetrata', x: W - 1, y: 13.5, face: -Math.PI / 2, color: '#7dff9a' },
      { kind: 'candele', x: cx - 2.5, y: 5.6 },
      { kind: 'candele', x: cx + 3.5, y: 5.6 },
      { kind: 'stendardo', x: 3.5, y: 0, color: '#6a1a22' },
      { kind: 'stendardo', x: W - 3.5, y: 0, color: '#2a3a6a' },
      { kind: 'ragnatela', x: 1, y: H - 2 },
      { kind: 'ossa', x: 2.5, y: 20.5 },
    );
    chestSpots.push({ x: cx, y: 1, rich: true }, { x: 2, y: 20 });
  } else {
    // torre: la scala a chiocciola in mezzo, casse, armi e stendardi lungo il muro
    furniture.push({ kind: 'scala', x: cx - 1, y: 6, w: 3, h: 3 });
    furniture.push(
      { kind: 'rastrelliera', x: 3, y: 4, w: 2, h: 1 },
      { kind: 'casse', x: 12, y: 3, w: 2, h: 1 },
      { kind: 'casse', x: 2, y: 9, w: 1, h: 2 },
      { kind: 'botti', x: 13, y: 9, w: 2, h: 2 },
      { kind: 'braciere', x: cx - 1, y: 2, w: 2, h: 1 },
      { kind: 'tavolo', x: 4, y: 11, w: 2, h: 2 },
    );
    decor.push(
      { kind: 'stendardo', x: cx - 3.5, y: 1, color: '#6a1a22' },
      { kind: 'stendardo', x: cx + 4.5, y: 1, color: '#2a3a6a' },
      { kind: 'tappeto', x: cx - 2, y: 10, w: 5, h: 3, color: '#3a2a4a' },
      { kind: 'ragnatela', x: 3, y: 3 },
      { kind: 'ossa', x: 11.5, y: 12.5 },
      { kind: 'lanterna', x: cx + 0.5, y: 11.5 },
    );
    chestSpots.push({ x: cx + 2, y: 7, rich: true }, { x: 11, y: 12 });
  }
  for (const f of furniture) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) tiles[y * W + x] = WALL;

  chestSpots.forEach((c, i) => {
    tiles[c.y * W + c.x] = FLOOR;
    props.push({ x: c.x, y: c.y, kind: 'scrigno', key: bldChestKey(b.id, i), tier: b.tier, rich: !!c.rich, name: c.rich ? 'Scrigno del tesoro' : undefined });
  });
  props.push({ x: cx, y: H - 2, kind: 'uscita' });

  // mostri della regione, sparsi lontano dalla porta (il primo di torri e chiese è un campione: lo fa il mondo)
  const spawns: Spawn[] = [];
  if (withEnemies) {
    const pool = REGIONS[b.region].enemies.filter((id) => ENEMY_BY_ID[id] && !ENEMY_BY_ID[id].boss);
    const n = b.kind === 'rovina' ? 3 + rng.int(0, 1) : 4 + rng.int(0, 1);
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
      const x = rng.int(1, W - 2);
      const y = rng.int(1, H - 5);
      if (tiles[y * W + x] !== FLOOR || props.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 2) || spawns.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) < 3)) continue;
      spawns.push({ x, y, enemyId: rng.pick(pool), room: 0 });
      k++;
    }
  }

  const theme = THEMES[b.kind];
  return {
    house: true,
    style: b.kind as 'rovina' | 'chiesa' | 'torre',
    name: b.name,
    bld: b.id,
    floor: b.tier,
    w: W,
    h: H,
    tiles,
    walls,
    rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2 }],
    start: { x: cx, y: H - 3 },
    stairs: { x: -50, y: -50 },
    torches: [],
    chests: [],
    props,
    spawns,
    boss: false,
    theme: { ...theme, name: b.name },
    furniture,
    decor,
    door,
  };
}

/** Quanto tempo (secondi di gioco) prima che mostri e bauli tornino. */
export const RESPAWN_SECS = 360;
