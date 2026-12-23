// La Torre dell'Infinito: piani generati uno dopo l'altro, sempre più difficili.
// Ogni 5 piani un custode (boss); dopo ogni custode si può ripartire da lì. Solo dati e regole.
import { FLOOR, generateFloor, type DungeonData, type Theme } from './dungeon';
import { BOSSES, type EnemyDef } from './enemies';
import { Rng } from './rng';

/** Ogni dieci piani la torre cambia volto: marmi, ori e luci diverse. */
export const TOWER_THEMES: Theme[] = [
  { id: 'torre-marmo', name: 'Sale di Marmo', floor: '#8a8478', floor2: '#7c766b', wall: '#5a5248', wallTop: '#c8a858', fog: '#14100c', light: '#ffd27a' },
  { id: 'torre-biblioteca', name: 'Biblioteca Sospesa', floor: '#5a4030', floor2: '#4e3828', wall: '#3a2a1e', wallTop: '#b08a48', fog: '#100a06', light: '#ffc070' },
  { id: 'torre-giardino', name: 'Giardini Pensili', floor: '#4a5a40', floor2: '#425238', wall: '#38402e', wallTop: '#9ac078', fog: '#0a100a', light: '#d8ff9e' },
  { id: 'torre-cristallo', name: 'Volte di Cristallo', floor: '#465a78', floor2: '#3e5070', wall: '#2c3a52', wallTop: '#9fd8ff', fog: '#080c16', light: '#9fe7ff' },
  { id: 'torre-ossidiana', name: 'Troni d’Ossidiana', floor: '#3a2e3e', floor2: '#322836', wall: '#221a26', wallTop: '#d0607a', fog: '#0e0610', light: '#ff8aa8' },
  { id: 'torre-astri', name: 'Osservatorio degli Astri', floor: '#2e3048', floor2: '#282a40', wall: '#1c1e30', wallTop: '#e8d090', fog: '#06060e', light: '#fff1a8' },
];

export function towerTheme(floor: number): Theme {
  return TOWER_THEMES[Math.floor((floor - 1) / 10) % TOWER_THEMES.length];
}

/** Custodi della torre: tutti i boss del mondo, a turno. */
const GUARDIANS: EnemyDef[] = BOSSES;

export function isGuardianFloor(floor: number): boolean {
  return floor % 5 === 0;
}

export function towerGuardian(floor: number): EnemyDef {
  return GUARDIANS[(Math.floor(floor / 5) - 1 + GUARDIANS.length * 10) % GUARDIANS.length];
}

/** Monete date salendo un piano (oltre a quelle dei mostri). */
export function floorReward(floor: number): number {
  return 25 + floor * 8 + (isGuardianFloor(floor) ? 120 + floor * 10 : 0);
}

/** Esperienza della compagnia per ogni piano completato. */
export function floorXp(floor: number): number {
  return 20 + floor * 6 + (isGuardianFloor(floor) ? 80 : 0);
}

/** Livello dello scrigno del custode: più si sale, più è ricco. */
export function guardianChestTier(floor: number): number {
  return Math.min(8, 1 + Math.floor(floor / 5));
}

/**
 * Un piano della torre: il generatore dei piani, con i colori della torre, il custode giusto
 * sui piani dei boss e qualche barile di polvere da far saltare in mezzo ai mostri.
 */
export function towerFloor(floor: number, seed: number): DungeonData {
  const d = generateFloor(floor, seed);
  d.theme = towerTheme(floor);
  if (d.boss) {
    const g = towerGuardian(floor);
    for (const s of d.spawns) s.enemyId = g.id;
    return d;
  }
  const rng = new Rng(seed ^ (floor * 0x51ed27));
  const taken = new Set<number>();
  for (const p of d.props) taken.add(p.y * d.w + p.x);
  for (const s of d.spawns) taken.add(s.y * d.w + s.x);
  for (const c of d.chests) taken.add(c.y * d.w + c.x);
  const want = 2 + Math.min(4, Math.floor(floor / 4));
  let placed = 0;
  for (let tries = 0; tries < 400 && placed < want; tries++) {
    const r = d.rooms[rng.int(0, d.rooms.length - 1)];
    const x = rng.int(r.x + 1, r.x + r.w - 2);
    const y = rng.int(r.y + 1, r.y + r.h - 2);
    const i = y * d.w + x;
    if (d.tiles[i] !== FLOOR || taken.has(i)) continue;
    if (Math.abs(x - d.start.x) + Math.abs(y - d.start.y) < 6) continue;
    if (Math.abs(x - d.stairs.x) + Math.abs(y - d.stairs.y) < 3) continue;
    // un passaggio libero attorno: niente barili che chiudono un corridoio
    let crowded = false;
    for (const o of taken) if (Math.abs((o % d.w) - x) + Math.abs(((o / d.w) | 0) - y) < 2) crowded = true;
    if (crowded) continue;
    let open = 0;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (d.tiles[(y + oy) * d.w + x + ox] === FLOOR) open++;
    if (open < 4) continue;
    taken.add(i);
    d.props.push({ x, y, kind: 'barile' });
    placed++;
  }
  return d;
}

/** Record della torre salvato nel profilo. */
export interface TowerRecord {
  /** piano più alto raggiunto */
  best: number;
  /** ultimo piano del custode sconfitto: si può ripartire dal successivo */
  checkpoint: number;
  /** le salite migliori: piano, data e squadra */
  log: { floor: number; date: string; team: string[] }[];
  /** salite tentate */
  runs: number;
}

export function newTowerRecord(): TowerRecord {
  return { best: 0, checkpoint: 0, log: [], runs: 0 };
}

export function cleanTowerRecord(r: unknown): TowerRecord {
  const o = (r && typeof r === 'object' ? r : {}) as Partial<TowerRecord>;
  const num = (v: unknown) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const log = Array.isArray(o.log)
    ? o.log
        .filter((e) => e && typeof e.floor === 'number' && isFinite(e.floor) && typeof e.date === 'string' && Array.isArray(e.team))
        .map((e) => ({ floor: Math.floor(e.floor), date: e.date.slice(0, 10), team: e.team.filter((t) => typeof t === 'string').slice(0, 3) }))
        .slice(0, 5)
    : [];
  const best = num(o.best);
  return { best, checkpoint: Math.min(num(o.checkpoint), best), log, runs: num(o.runs) };
}

/** Piano raggiunto: aggiorna il record e la ripartenza dopo un custode. */
export function reachFloor(r: TowerRecord, floor: number): boolean {
  const record = floor > r.best;
  if (record) r.best = floor;
  return record;
}

export function guardianDown(r: TowerRecord, floor: number) {
  if (isGuardianFloor(floor) && floor > r.checkpoint) r.checkpoint = floor;
}

/** Fine di una salita: entra nella classifica delle migliori cinque. */
export function logClimb(r: TowerRecord, floor: number, team: string[], date: string) {
  if (floor <= 0) return;
  r.log.push({ floor, date, team: team.slice(0, 3) });
  r.log.sort((a, b) => b.floor - a.floor);
  r.log = r.log.slice(0, 5);
}

/** I piani da cui si può partire: il primo e quello dopo ogni custode già battuto. */
export function startFloors(r: TowerRecord): number[] {
  const out = [1];
  for (let f = 5; f <= r.checkpoint; f += 5) out.push(f + 1);
  return out;
}
