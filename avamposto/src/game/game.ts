// Il motore di gioco: simulazione del mondo, combattimento, IA, avamposto, storia e salvataggi.

import { generateWorld, CORE, PLOTS, type WorldMap, type Prop, type Building, MAP_W, MAP_H } from '../world/map';
import { G, TILE, Wl, PLAYER_WALLS, GROUND_SPEED } from '../world/defs';
import { newActor, enemyActor, ENEMIES, type Actor } from './actors';
import { WEAPONS, CONSUMABLES, rollLoot, bagAdd, bagHas, RECIPES, RES, type Bag, type AmmoType, type Res, type Weapon, type LootRoll } from './items';
import { STAT_KEYS, maxHpOf, newSurvivor, jobPower, xpToNext, PERKS, type Stats, type Survivor, type PerkId, type Job } from './stats';
import { PIECE_BY_ID, canPlace, inTerritory, TERRITORY, type Piece } from './build';
import { VILLAGE, MERCHANTS, raiseVillage, plotById, plotSigns, doorCell } from './village';
import { STORY, STEP_INDEX, ENDINGS, type Line, type Step } from './story';
import { mulberry32, clamp, dist, pick, randInt, angleDiff, type RNG } from '../core/util';
import type { Look } from '../art/characters';
import { sfx, type Sfx } from '../core/audio';

export const HOUR_SEC = 15; // secondi reali per ora di gioco: un giorno dura 6 minuti

export interface PlayerData {
  name: string;
  look: Look;
  stats: Stats;
  level: number;
  xp: number;
  points: number;
  hunger: number;
  thirst: number;
  pack: Bag;
  ammo: Record<AmmoType, number>;
  items: Record<string, number>;
  weapons: string[];
  slots: [string, string, string];
  slot: 0 | 1 | 2;
  mags: Record<string, number>;
  keys: string[];
  survivedToday: boolean;
}

export interface Construction { plot: string; kind: string; t: number; dur: number; }
export interface Contract { id: string; text: string; kind: 'kill' | 'res'; target: string; n: number; got: number; reward: Bag; }
export interface Sos { x: number; y: number; level: number; actor: number; done: boolean; zone: string; }

export interface Outpost {
  lit: boolean;
  level: number;
  stock: Bag;
  ammo: Record<AmmoType, number>;
  built: Record<string, string>; // plot -> kind
  building: Construction[];
  survivors: Survivor[];
  morale: number;
  faloHp: number;
  raid: { kind: string; size: number; announced: boolean; active: boolean; ids: number[]; story?: string } | null;
  threat: number;
  contracts: Contract[];
  sos: Sos[];
  log: string[];
}

export interface Bullet { x: number; y: number; vx: number; vy: number; level: number; dmg: number; team: 'friend' | 'foe'; life: number; pierce: number; owner: number; crit: boolean; hit: Set<number>; knock: number; }
export interface Throwable { x: number; y: number; z: number; vx: number; vy: number; vz: number; level: number; kind: 'molotov' | 'granata' | 'acido'; t: number; owner: number; }
export interface Fire { x: number; y: number; level: number; t: number; r: number; owner: number; }
export interface Pickup { id: number; x: number; y: number; level: number; kind: 'res' | 'ammo' | 'item' | 'weapon' | 'bag'; key: string; n: number; t: number; bag?: Bag; }

export type GEvent =
  | { t: 'fx'; kind: string; x: number; y: number; level: number; a?: number; n?: number; col?: string; s?: number }
  | { t: 'shake'; v: number }
  | { t: 'hitstop'; v: number }
  | { t: 'float'; x: number; y: number; level: number; text: string; col: string; big?: boolean }
  | { t: 'toast'; text: string; icon?: string }
  | { t: 'banner'; title: string; sub: string }
  | { t: 'dialog'; lines: Line[]; choice?: Step['choice']; onChoice?: (id: string) => void; done?: () => void }
  | { t: 'open'; what: string; id?: string }
  | { t: 'quest' }
  | { t: 'death' };

export interface Input { mx: number; my: number; aim: number | null; fire: boolean; interact: boolean; }

let pickupId = 1;

export class Game {
  map!: WorldMap;
  rng: RNG;
  actors: Actor[] = [];
  player!: Actor;
  pd!: PlayerData;
  op!: Outpost;
  bullets: Bullet[] = [];
  throws: Throwable[] = [];
  fires: Fire[] = [];
  pickups: Pickup[] = [];
  events: GEvent[] = [];
  day = 1;
  hour = 9;
  step = 0;
  stepCount = 0;
  flags: Record<string, number | string | boolean> = {};
  explored: Uint8Array = new Uint8Array(MAP_W * MAP_H);
  input: Input = { mx: 0, my: 0, aim: null, fire: false, interact: false };
  hitstop = 0;
  interactT = 0;
  interactKey = '';
  focus: Interaction | null = null;
  spawnAlive: number[] = [];
  spawnDeadDay: number[] = [];
  respawnT = 0;
  time = 0;
  noise: { x: number; y: number; level: number; r: number; t: number }[] = [];
  paused = false;
  buildPiece: string | null = null;
  ghost: { x: number; y: number } | null = null;
  ending = '';
  stepPending = false;
  private spawnTick = 0;
  private aiBudget = 0;
  private lastHour = 9;

  constructor(seed = 1337) {
    this.rng = mulberry32(seed ^ Date.now());
    this.map = generateWorld(seed);
    this.spawnAlive = this.map.spawns.map(() => 0);
    this.spawnDeadDay = this.map.spawns.map(() => -1);
    this.snapshotBase();
  }

  // ===================== AVVIO =====================
  newGame(name: string, stats: Stats, look: Look) {
    this.pd = {
      name, look, stats, level: 1, xp: 0, points: 0, hunger: 85, thirst: 85,
      pack: {}, ammo: { leggere: 0, cartucce: 0, fucile: 0 }, items: {}, weapons: ['fists'], slots: ['fists', '', ''], slot: 0, mags: {}, keys: [], survivedToday: false,
    };
    this.op = {
      lit: false, level: 1, stock: { cibo: 6, acqua: 6 }, ammo: { leggere: 0, cartucce: 0, fucile: 0 }, built: {}, building: [], survivors: [], morale: 60, faloHp: 600,
      raid: null, threat: 0, contracts: [], sos: [], log: [],
    };
    this.makePlayer(97 * TILE + 8, 118 * TILE + 4);
    plotSigns(this.map, new Set());
    this.refreshContracts();
    this.startStep();
  }

  makePlayer(x: number, y: number) {
    const maxHp = this.playerMaxHp();
    this.player = newActor({ team: 'player', kind: 'player', name: this.pd.name, look: this.pd.look, x, y, hp: maxHp, maxHp, speed: 64, r: 5 });
    this.actors.push(this.player);
  }

  playerMaxHp() { return maxHpOf(this.pd.stats, null, this.pd.level); }
  get weapon(): Weapon { return WEAPONS[this.pd.slots[this.pd.slot] || 'fists'] ?? WEAPONS.fists; }

  emit(e: GEvent) { this.events.push(e); }
  toast(text: string, icon?: string) { this.emit({ t: 'toast', text, icon }); }
  fx(kind: string, x: number, y: number, level: number, extra: Partial<{ a: number; n: number; col: string; s: number }> = {}) { this.emit({ t: 'fx', kind, x, y, level, ...extra }); }
  sound(name: Sfx, x: number, y: number, vol = 1) {
    const d = dist(x, y, this.player.x, this.player.y);
    if (d > 420) return;
    sfx(name, vol * clamp(1 - d / 420, 0.15, 1));
  }

  // ===================== CICLO PRINCIPALE =====================
  update(dtReal: number) {
    if (this.paused) return;
    let dt = Math.min(dtReal, 0.05);
    if (this.hitstop > 0) { this.hitstop -= dtReal; dt *= 0.08; }
    this.time += dt;
    this.advanceTime(dt);
    this.updateNeeds(dt);
    this.updatePlayer(dt);
    this.aiBudget = 6;
    for (const a of this.actors) if (a !== this.player) this.updateActor(a, dt);
    this.separate();
    this.updateBullets(dt);
    this.updateThrows(dt);
    this.updateFires(dt);
    this.updatePickups(dt);
    this.updateTurrets(dt);
    this.updateConstruction(dt);
    this.spawnTick -= dt;
    if (this.spawnTick <= 0) { this.spawnTick = 0.5; this.updateSpawns(); this.checkStepPassive(); this.explore(); }
    this.noise = this.noise.filter((n) => (n.t -= dt) > 0);
    this.actors = this.actors.filter((a) => !(a.dead && a.deadT > 25 && a !== this.player));
    if (this.player.dead) {
      this.respawnT -= dtReal;
      if (this.respawnT <= 0) this.respawn();
    }
  }

  get isNight() { return this.hour >= 21 || this.hour < 5.5; }
  /** 0 = pieno giorno, 1 = notte fonda */
  get darkness() {
    const h = this.hour;
    if (h >= 6.5 && h < 18.5) return 0;
    if (h >= 18.5 && h < 21.5) return (h - 18.5) / 3;
    if (h >= 4.5 && h < 6.5) return 1 - (h - 4.5) / 2;
    return 1;
  }

  advanceTime(dt: number) {
    this.hour += dt / HOUR_SEC;
    if (this.hour >= 24) { this.hour -= 24; this.day++; }
    const h = this.hour, l = this.lastHour;
    const crossed = (t: number) => (l < t && h >= t) || (l > h && (t > l || t <= h));
    if (crossed(6)) this.dailyTick();
    if (crossed(17)) this.announceRaid();
    if (crossed(22)) this.startRaid();
    this.lastHour = h;
  }

  updateNeeds(dt: number) {
    if (this.player.dead) return;
    const res = this.pd.stats.RES;
    const rate = (dt / (HOUR_SEC * 24)) * 100 * (1.25 - res * 0.04);
    this.pd.hunger = Math.max(0, this.pd.hunger - rate * 0.85);
    this.pd.thirst = Math.max(0, this.pd.thirst - rate * 1.25);
    // mangia e beve da solo se ha scorte nello zaino
    if (this.pd.hunger < 30) {
      if ((this.pd.items.scatoletta ?? 0) > 0) this.useItem('scatoletta');
      else if ((this.pd.pack.cibo ?? 0) > 0) { this.pd.pack.cibo!--; this.pd.hunger = Math.min(100, this.pd.hunger + 25); this.toast('Mangi qualcosa dallo zaino', 'cibo'); }
    }
    if (this.pd.thirst < 30) {
      if ((this.pd.items.borraccia ?? 0) > 0) this.useItem('borraccia');
      else if ((this.pd.pack.acqua ?? 0) > 0) { this.pd.pack.acqua!--; this.pd.thirst = Math.min(100, this.pd.thirst + 25); this.toast('Bevi un sorso dallo zaino', 'acqua'); }
    }
    if (this.pd.hunger <= 0 || this.pd.thirst <= 0) {
      if (this.player.hp > 10) this.player.hp -= dt * 1.2;
    } else if (this.pd.hunger > 50 && this.pd.thirst > 50 && this.player.hp < this.player.maxHp && this.player.hurtT <= 0) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + dt * 0.8);
    }
  }

  // ===================== GIOCATORE =====================
  updatePlayer(dt: number) {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.cool = Math.max(0, p.cool - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt * 4);
    if (p.dead) { p.deadT += dt; return; }
    // ricarica
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) this.finishReload();
    }
    const st = this.pd.stats;
    let mx = this.input.mx, my = this.input.my;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    const g = this.map.groundAt(p.level, Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    const sp = 66 * (1 + (st.AGI - 5) * 0.035) * (GROUND_SPEED[g] ?? 1) * (this.building() ? 0.8 : 1);
    p.vx = mx * sp; p.vy = my * sp;
    p.moving = ml > 0.1;
    this.moveActor(p, (p.vx + p.kx) * dt, (p.vy + p.ky) * dt, true);
    p.kx *= Math.pow(0.0005, dt); p.ky *= Math.pow(0.0005, dt);
    if (p.moving) {
      const before = p.walk;
      p.walk += dt * sp * 0.11;
      if (Math.floor(before) !== Math.floor(p.walk) && Math.floor(p.walk) % 2 === 0) { sfx('step', 0.6); this.fx('step', p.x, p.y, p.level); }
    }
    // mira
    const w = this.weapon;
    let aim: number | null = this.input.aim;
    if (aim === null) {
      const t = this.autoTarget(p, w.melee ? 60 : w.range * (0.75 + st.PER * 0.025));
      if (t && (this.input.fire || dist(t.x, t.y, p.x, p.y) < 90)) aim = Math.atan2(t.y - 6 - (p.y - 6), t.x - p.x);
    }
    if (aim === null && p.moving) aim = Math.atan2(my, mx);
    if (aim !== null) p.aim = aim;
    this.setFacing(p);
    if (this.input.fire && !this.buildPiece) this.attack(p);
    // interazione
    this.focus = this.findInteraction();
    if (this.input.interact && this.focus) {
      const f = this.focus;
      if (this.interactKey !== f.key) { this.interactKey = f.key; this.interactT = 0; }
      if (f.dur <= 0) { this.input.interact = false; this.doInteraction(f); this.interactT = 0; }
      else {
        this.interactT += dt;
        if (Math.floor(this.interactT * 4) !== Math.floor((this.interactT - dt) * 4)) {
          if (f.sfx) sfx(f.sfx, 0.7);
          if (f.fxKind) this.fx(f.fxKind, f.x, f.y, p.level);
        }
        if (this.interactT >= f.dur) { this.interactT = 0; this.interactKey = ''; this.input.interact = false; this.doInteraction(f); }
      }
    } else { this.interactT = 0; this.interactKey = ''; }
  }

  setFacing(a: Actor) {
    const c = Math.cos(a.aim), s = Math.sin(a.aim);
    if (Math.abs(c) > Math.abs(s) * 0.9) { a.face = 'side'; a.flip = c < 0; }
    else a.face = s > 0 ? 'down' : 'up';
  }

  building(): boolean { return !!this.buildPiece; }

  autoTarget(a: Actor, range: number): Actor | null {
    let best: Actor | null = null, bd = range;
    for (const e of this.actors) {
      if (e.dead || e.level !== a.level || !this.hostileTo(a, e)) continue;
      const d = dist(e.x, e.y, a.x, a.y);
      if (d < bd && this.los(a.x, a.y - 6, e.x, e.y - 6, a.level)) { bd = d; best = e; }
    }
    return best;
  }

  hostileTo(a: Actor, b: Actor): boolean {
    if (a === b || b.team === 'neutral' || a.team === 'neutral') return false;
    const friendA = a.team === 'player' || a.team === 'ally';
    const friendB = b.team === 'player' || b.team === 'ally';
    if (friendA) return !friendB;
    if (a.team === 'zombie') return b.team !== 'zombie' && !(b.special === 'song' || b.special === 'summon');
    if (a.team === 'hostile') return friendB || (b.team === 'zombie' && !(a.special === 'song' || a.special === 'summon'));
    return false;
  }

  // ===================== MOVIMENTO E COLLISIONI =====================
  moveActor(a: Actor, dx: number, dy: number, friendly: boolean) {
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4) || 1;
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) { a.x += sx; if (this.collides(a, friendly)) a.x -= sx; }
      if (sy) { a.y += sy; if (this.collides(a, friendly)) a.y -= sy; }
    }
  }

  collides(a: Actor, friendly: boolean): boolean {
    const r = Math.min(a.r, 6.5);
    const x0 = Math.floor((a.x - r) / TILE), x1 = Math.floor((a.x + r) / TILE);
    const y0 = Math.floor((a.y - r * 0.6) / TILE), y1 = Math.floor((a.y + r * 0.4) / TILE);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.map.solid(a.level, x, y, friendly)) return true;
    return false;
  }

  separate() {
    const list = this.actors.filter((a) => !a.dead);
    const cell = new Map<number, Actor[]>();
    for (const a of list) {
      const k = (Math.floor(a.x / 24) * 1000 + Math.floor(a.y / 24)) * 4 + a.level;
      const arr = cell.get(k); if (arr) arr.push(a); else cell.set(k, [a]);
    }
    for (const a of list) {
      const cx = Math.floor(a.x / 24), cy = Math.floor(a.y / 24);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const arr = cell.get(((cx + i) * 1000 + cy + j) * 4 + a.level);
        if (!arr) continue;
        for (const b of arr) {
          if (b.id <= a.id) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.r + b.r) * 0.8;
          if (d > 0.01 && d < min) {
            const push = (min - d) / 2, nx = dx / d, ny = dy / d;
            const wa = a === this.player ? 0.2 : 1, wb = b === this.player ? 0.2 : 1;
            this.moveActor(a, -nx * push * wa, -ny * push * wa, a.team !== 'zombie' && a.team !== 'hostile');
            this.moveActor(b, nx * push * wb, ny * push * wb, b.team !== 'zombie' && b.team !== 'hostile');
          }
        }
      }
    }
  }

  los(x0: number, y0: number, x1: number, y1: number, level: number): boolean {
    const d = dist(x0, y0, x1, y1);
    const n = Math.ceil(d / 6);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + 6 + ((y1 - y0) * i) / n;
      if (this.map.blocksShot(level, Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    }
    return true;
  }

  /** A* sulla griglia, con un tetto di nodi. Restituisce i centri delle celle. */
  findPath(a: Actor, tx: number, ty: number, friendly: boolean): { x: number; y: number }[] {
    const m = this.map;
    const sx = Math.floor(a.x / TILE), sy = Math.floor(a.y / TILE);
    let gx = Math.floor(tx / TILE), gy = Math.floor(ty / TILE);
    if (m.solid(a.level, gx, gy, friendly)) {
      let found = false;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!m.solid(a.level, gx + dx, gy + dy, friendly)) { gx += dx; gy += dy; found = true; break; }
      if (!found) return [];
    }
    const W = MAP_W;
    const start = sy * W + sx, goal = gy * W + gx;
    const open: number[] = [start];
    const g = new Map<number, number>([[start, 0]]);
    const f = new Map<number, number>([[start, Math.abs(gx - sx) + Math.abs(gy - sy)]]);
    const from = new Map<number, number>();
    const closed = new Set<number>();
    let nodes = 0;
    while (open.length && nodes < 1800) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (f.get(open[i])! < f.get(open[bi])!) bi = i;
      const cur = open[bi];
      open.splice(bi, 1);
      if (cur === goal) break;
      closed.add(cur);
      nodes++;
      const cx = cur % W, cy = (cur / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (m.solid(a.level, nx, ny, friendly)) continue;
        if (dx && dy && (m.solid(a.level, cx + dx, cy, friendly) || m.solid(a.level, cx, cy + dy, friendly))) continue;
        const nk = ny * W + nx;
        if (closed.has(nk)) continue;
        const ng = g.get(cur)! + (dx && dy ? 1.41 : 1);
        if (ng < (g.get(nk) ?? 1e9)) {
          g.set(nk, ng); from.set(nk, cur);
          f.set(nk, ng + Math.hypot(gx - nx, gy - ny));
          if (!open.includes(nk)) open.push(nk);
        }
      }
    }
    if (!from.has(goal)) return [];
    const path: { x: number; y: number }[] = [];
    let c = goal;
    while (c !== start) { path.push({ x: (c % W) * TILE + 8, y: ((c / W) | 0) * TILE + 10 }); c = from.get(c)!; if (path.length > 400) break; }
    return path.reverse();
  }

  // ===================== COMBATTIMENTO =====================
  attack(a: Actor) {
    if (a.cool > 0 || a.reloadT > 0 || a.dead) return;
    const isP = a === this.player;
    const w = WEAPONS[a.weapon === 'claw' ? 'fists' : isP ? this.pd.slots[this.pd.slot] || 'fists' : a.weapon] ?? WEAPONS.fists;
    const stats = isP ? this.pd.stats : a.survivor?.stats;
    const perk: PerkId | undefined = a.survivor?.perk;
    const agi = stats?.AGI ?? 5;
    if (w.melee) {
      a.cool = w.rate * (1.12 - agi * 0.025);
      a.attackAnim = 1;
      a.squash = 0.25;
      this.sound('swing', a.x, a.y, 0.8);
      this.fx('swing', a.x + Math.cos(a.aim) * 8, a.y - 7 + Math.sin(a.aim) * 6, a.level, { a: a.aim, col: w.id === 'axe' ? 'r' : 'w' });
      const fr = stats?.FOR ?? 5;
      let dmg = w.dmg * (0.7 + fr * 0.07) * (perk === 'bruto' ? 1.4 : 1) * (perk === 'veterano' ? 1.15 : 1);
      if (a.weapon === 'claw') dmg = a.dmg * (1 + a.buff * 0.5);
      let hits = 0;
      for (const e of this.actors) {
        if (e.dead || e.level !== a.level || !this.hostileTo(a, e)) continue;
        const d = dist(e.x, e.y, a.x, a.y);
        if (d > w.range + e.r + (a.weapon === 'claw' ? a.r : 0)) continue;
        if (Math.abs(angleDiff(a.aim, Math.atan2(e.y - a.y, e.x - a.x))) > 1.25 && d > 10) continue;
        const crit = this.rng() < 0.04 + (stats?.SOR ?? 3) * 0.012;
        this.damage(e, dmg * (crit ? 2 : 1), a, { knock: w.knock * (perk === 'bruto' ? 1.6 : 1), angle: a.aim, crit, melee: true });
        hits++;
        if (hits >= 3) break;
      }
      // anche i muri costruiti si possono colpire (zombie in assedio)
      if (hits && isP) { this.emit({ t: 'hitstop', v: w.id === 'axe' ? 0.09 : 0.05 }); this.emit({ t: 'shake', v: w.id === 'axe' ? 0.35 : 0.2 }); }
      return;
    }
    // arma da fuoco
    const magKey = isP ? w.id : '';
    const mag = isP ? (this.pd.mags[magKey] ?? 0) : a.mag;
    if (mag <= 0) {
      if (isP) {
        if ((this.pd.ammo[w.ammo!] ?? 0) > 0) this.startReload();
        else { sfx('empty'); a.cool = 0.3; this.toast(`Niente ${w.ammo === 'leggere' ? '9mm' : w.ammo === 'cartucce' ? 'cartucce' : 'colpi da fucile'}: passa al corpo a corpo`, 'ammo'); this.pd.slot = 0; }
      } else { a.reloadT = w.reload ?? 1.5; a.mag = w.mag ?? 10; }
      return;
    }
    if (isP) this.pd.mags[magKey] = mag - 1; else a.mag--;
    a.cool = w.rate * (1.1 - agi * 0.02);
    a.attackAnim = 1;
    const per = stats?.PER ?? (a.team === 'hostile' ? 4 : 5);
    const spread = w.spread * (1.5 - per * 0.08) * (perk === 'manoferma' ? 0.75 : 1) * (a.moving ? 1.25 : 1);
    const range = w.range * (perk === 'cecchino' ? 1.3 : 1);
    const pellets = w.pellets ?? 1;
    const mx = a.x + Math.cos(a.aim) * 13, my = a.y - 8 + Math.sin(a.aim) * 9;
    for (let i = 0; i < pellets; i++) {
      const ang = a.aim + (this.rng() - 0.5) * spread * 2;
      const crit = this.rng() < 0.03 + per * 0.008 + (stats?.SOR ?? 3) * 0.008 + (perk === 'cecchino' ? 0.08 : 0);
      const team = a.team === 'player' || a.team === 'ally' ? 'friend' : 'foe';
      const dmg = w.dmg * (perk === 'veterano' ? 1.15 : 1) * (team === 'foe' ? 0.6 : 1) * (crit ? 2 : 1);
      const speed = w.id === 'sniper' ? 900 : 620;
      this.bullets.push({ x: mx, y: my, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, level: a.level, dmg, team, life: range / speed, pierce: w.pierce ?? 0, owner: a.id, crit, hit: new Set(), knock: w.knock });
    }
    this.fx('muzzle', mx, my, a.level, { a: a.aim, s: w.id === 'shotgun' || w.id === 'sniper' ? 1.4 : 1 });
    this.fx('casing', a.x, a.y - 8, a.level, { a: a.aim });
    this.sound(w.sound, a.x, a.y);
    this.makeNoise(a.x, a.y, a.level, w.id === 'sniper' ? 300 : 220);
    if (isP) this.emit({ t: 'shake', v: w.id === 'shotgun' ? 0.28 : w.id === 'sniper' ? 0.35 : 0.08 });
  }

  startReload() {
    const w = this.weapon;
    if (w.melee || this.player.reloadT > 0) return;
    if ((this.pd.mags[w.id] ?? 0) >= (w.mag ?? 0)) return;
    if ((this.pd.ammo[w.ammo!] ?? 0) <= 0) { sfx('empty'); return; }
    this.player.reloadT = (w.reload ?? 1.5) * (1.15 - this.pd.stats.AGI * 0.03);
    sfx('reload');
  }

  finishReload() {
    const w = this.weapon;
    if (w.melee || !w.ammo) return;
    const need = (w.mag ?? 0) - (this.pd.mags[w.id] ?? 0);
    const take = Math.min(need, this.pd.ammo[w.ammo]);
    this.pd.ammo[w.ammo] -= take;
    this.pd.mags[w.id] = (this.pd.mags[w.id] ?? 0) + take;
  }

  makeNoise(x: number, y: number, level: number, r: number) { this.noise.push({ x, y, level, r, t: 0.3 }); }

  damage(t: Actor, amount: number, src: Actor | null, o: { knock?: number; angle?: number; crit?: boolean; melee?: boolean; fire?: boolean; boom?: boolean } = {}) {
    if (t.dead) return;
    if (t.team === 'neutral') return;
    if (t === this.player) {
      const dodge = this.pd.stats.AGI * 0.01 + (this.pd.stats.SOR * 0.005);
      if (this.rng() < dodge && !o.boom && !o.fire) { this.emit({ t: 'float', x: t.x, y: t.y - 24, level: t.level, text: 'Schivato!', col: '#9ff' }); return; }
    }
    if (t.survivor?.perk === 'fortunato' && this.rng() < 0.1) return;
    let dmg = amount;
    if (!o.melee && !o.fire) dmg *= 1 - t.armor;
    if (t === this.player || t.team === 'ally') dmg *= 0.85;
    dmg = Math.max(1, Math.round(dmg));
    t.hp -= dmg;
    t.hitFlash = 0.13;
    t.hurtT = 4;
    t.squash = 0.35;
    t.lastHitBy = src?.id ?? 0;
    if (src && t.team !== 'player') { t.target = src.id; t.alert = 8; }
    if (o.knock && o.angle !== undefined) {
      const k = o.knock / (t.boss ? 4 : 1) / t.scale;
      t.kx += Math.cos(o.angle) * k; t.ky += Math.sin(o.angle) * k;
    }
    const zombie = t.team === 'zombie';
    if (!o.fire) {
      this.fx('blood', t.x, t.y - 10 * t.scale, t.level, { a: o.angle ?? 0, n: o.crit ? 10 : 5, col: zombie ? (t.kind === 'gonfio' ? 'green' : 'red') : 'red' });
      this.sound(o.melee ? 'hit' : 'flesh', t.x, t.y, 0.7);
    }
    const big = !!o.crit || dmg >= 60;
    this.emit({ t: 'float', x: t.x + (this.rng() - 0.5) * 8, y: t.y - 22 * t.scale, level: t.level, text: String(dmg) + (o.crit ? '!' : ''), col: t === this.player || t.team === 'ally' ? '#ff6a5a' : o.crit ? '#ffd24a' : '#ffffff', big });
    if (t === this.player) { this.emit({ t: 'shake', v: 0.3 }); sfx('hurt'); }
    if (o.crit && src === this.player) this.emit({ t: 'hitstop', v: 0.07 });
    if (t.hp <= 0) {
      if (t.survivor?.perk === 'superstite' && !t.survivor.injured && !this.flags['sup_' + t.survivor.id + this.day]) {
        this.flags['sup_' + t.survivor.id + this.day] = true;
        t.hp = 1;
        this.emit({ t: 'float', x: t.x, y: t.y - 28, level: t.level, text: 'Resiste!', col: '#ffd24a' });
        return;
      }
      this.die(t, src);
    }
  }

  die(a: Actor, src: Actor | null) {
    a.dead = true;
    a.deadT = 0;
    a.hp = 0;
    const friendSrc = src && (src.team === 'player' || src.team === 'ally');
    if (a.spawnIdx !== undefined) { this.spawnAlive[a.spawnIdx] = 0; this.spawnDeadDay[a.spawnIdx] = this.day; }
    if (a === this.player) {
      this.respawnT = 3.2;
      sfx('die');
      this.emit({ t: 'death' });
      this.emit({ t: 'shake', v: 0.6 });
      // lo zaino resta a terra
      const bag: Bag = { ...this.pd.pack };
      if (Object.values(bag).some((v) => (v ?? 0) > 0)) this.pickups.push({ id: pickupId++, x: a.x, y: a.y, level: a.level, kind: 'bag', key: 'zaino', n: 1, t: 0, bag });
      this.pd.pack = {};
      return;
    }
    if (a.team === 'ally' && a.survivor) {
      // i compagni non muoiono: tornano feriti all'avamposto
      a.survivor.injured = 2;
      a.survivor.squad = false;
      a.survivor.hp = 1;
      this.toast(`${a.survivor.name} è ferito gravemente: torna all'avamposto`, 'medicine');
      a.deadT = 30;
      return;
    }
    const def = ENEMIES[a.kind];
    if (!def) return;
    if (friendSrc) {
      this.gainXp(Math.round(def.xp * (1 + this.pd.stats.INT * 0.04)));
      this.storyEvent('kill', a.kind);
      for (const c of this.op.contracts) if (c.kind === 'kill' && (c.target === a.kind || (c.target === 'zombie' && a.team === 'zombie') || (c.target === 'umano' && a.team === 'hostile'))) c.got = Math.min(c.n, c.got + 1);
    }
    if (def.boss) { this.flags['killed_' + a.kind] = true; this.emit({ t: 'shake', v: 0.8 }); this.emit({ t: 'hitstop', v: 0.18 }); this.fx('bossdeath', a.x, a.y - 10, a.level); }
    // bottino
    if (def.loot && this.rng() < (def.boss ? 1 : a.team === 'hostile' ? 0.85 : 0.35)) this.dropLoot(a.x, a.y, a.level, rollLoot(this.rng, def.loot, this.pd.stats.SOR, def.boss ? 3 : 1, def.boss ? 4 : undefined));
    if (a.team === 'hostile' && def.weapon !== 'device' && this.rng() < 0.12) this.dropLoot(a.x, a.y, a.level, { weapon: def.weapon });
    if (a.special === 'explode') this.explode(a.x, a.y - 6, a.level, 42, 38, a, 'acid');
    this.fx('death', a.x, a.y, a.level, { col: a.team === 'zombie' ? (a.kind === 'gonfio' ? 'green' : 'red') : 'red', s: a.scale });
    if (this.op.raid?.active) this.op.raid.ids = this.op.raid.ids.filter((id) => id !== a.id);
  }

  explode(x: number, y: number, level: number, radius: number, dmg: number, src: Actor | null, kind: 'fire' | 'acid' = 'fire') {
    this.fx(kind === 'acid' ? 'acidboom' : 'explosion', x, y, level, { s: radius / 40 });
    this.sound('boom', x, y);
    this.emit({ t: 'shake', v: kind === 'acid' ? 0.4 : 0.7 });
    this.emit({ t: 'hitstop', v: 0.06 });
    this.makeNoise(x, y, level, 260);
    for (const e of this.actors) {
      if (e.dead || e.level !== level) continue;
      const d = dist(e.x, e.y - 6, x, y);
      if (d > radius) continue;
      if (src && (src.team === 'player' || src.team === 'ally') && (e.team === 'player' || e.team === 'ally') && e !== this.player) continue;
      this.damage(e, dmg * (1 - d / radius * 0.6), src, { knock: 220, angle: Math.atan2(e.y - y, e.x - x), boom: true });
    }
    // danneggia i muri costruiti vicini
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) this.hitWall(level, cx + i, cy + j, dmg * 0.8);
  }

  hitWall(level: number, x: number, y: number, dmg: number) {
    if (level !== 0 || !this.map.inside(x, y)) return;
    const k = this.map.idx(x, y);
    const w = this.map.wall[k];
    if (!PLAYER_WALLS.has(w)) return;
    this.map.wallHp[k] -= dmg;
    this.fx('chunks', x * TILE + 8, y * TILE + 4, 0, { col: w === Wl.PMETAL ? 'metal' : 'wood', n: 3 });
    if (this.map.wallHp[k] <= 0) {
      this.map.wall[k] = Wl.NONE;
      this.fx('wallbreak', x * TILE + 8, y * TILE + 6, 0, { col: w === Wl.PMETAL ? 'metal' : w === Wl.PSAND ? 'stone' : 'wood' });
      this.sound('build', x * TILE, y * TILE);
      this.emit({ t: 'shake', v: 0.25 });
    }
  }

  gainXp(n: number) {
    this.pd.xp += n;
    while (this.pd.xp >= xpToNext(this.pd.level)) {
      this.pd.xp -= xpToNext(this.pd.level);
      this.pd.level++;
      this.pd.points++;
      this.player.maxHp = this.playerMaxHp();
      this.player.hp = this.player.maxHp;
      sfx('level');
      this.fx('levelup', this.player.x, this.player.y, this.player.level);
      this.emit({ t: 'banner', title: `Livello ${this.pd.level}`, sub: 'Hai un punto da dare a una dote' });
    }
    // anche i compagni in squadra crescono
    for (const s of this.op.survivors) if (s.squad) {
      s.xp += Math.round(n * 0.5);
      while (s.xp >= xpToNext(s.level)) { s.xp -= xpToNext(s.level); s.level++; const k = pick(this.rng, STAT_KEYS); if (s.stats[k] < 10) s.stats[k]++; this.toast(`${s.name} sale al livello ${s.level}`, 'level'); }
    }
  }

  // ===================== IA =====================
  updateActor(a: Actor, dt: number) {
    a.hitFlash = Math.max(0, a.hitFlash - dt);
    a.attackAnim = Math.max(0, a.attackAnim - dt * 3);
    a.cool = Math.max(0, a.cool - dt);
    a.hurtT = Math.max(0, a.hurtT - dt);
    a.buff = Math.max(0, a.buff - dt * 0.1);
    if (a.bark) { a.bark.t -= dt; if (a.bark.t <= 0) a.bark = undefined; }
    if (a.dead) { a.deadT += dt; return; }
    if (a.reloadT > 0) { a.reloadT -= dt; }
    if (a.burn > 0) { a.burn -= dt; if (Math.floor(a.burn * 3) !== Math.floor((a.burn + dt) * 3)) this.damage(a, 4, null, { fire: true }); }
    // spinta
    if (Math.abs(a.kx) + Math.abs(a.ky) > 1) {
      this.moveActor(a, a.kx * dt, a.ky * dt, a.team === 'ally');
      a.kx *= Math.pow(0.0008, dt); a.ky *= Math.pow(0.0008, dt);
    }
    // punte
    if (a.team === 'zombie' || a.team === 'hostile') {
      const sp = this.map.propAt(a.level, Math.floor(a.x / TILE), Math.floor(a.y / TILE));
      if (sp && sp.kind === 'spikes' && this.time - a.specialT > 0.6) { a.specialT = this.time; this.damage(a, 12, null, {}); }
    }
    const far = dist(a.x, a.y, this.player.x, this.player.y) > 520;
    if (far && !this.op.raid?.active && a.team !== 'ally') return; // lontano: in pausa
    if (a.team === 'zombie') this.aiZombie(a, dt);
    else if (a.team === 'hostile') this.aiHostile(a, dt);
    else if (a.team === 'ally') this.aiAlly(a, dt);
    else if (a.team === 'neutral') this.aiNeutral(a, dt);
    this.setFacing(a);
  }

  /** Cerca il bersaglio più vicino tra quelli ostili. */
  seek(a: Actor, range: number): Actor | null {
    let best: Actor | null = null, bd = range;
    for (const e of this.actors) {
      if (e.dead || e.level !== a.level || !this.hostileTo(a, e)) continue;
      let d = dist(e.x, e.y, a.x, a.y);
      if (e === this.player && this.flags.stealth) d *= 1.4;
      if (d < bd && (d < 40 || this.los(a.x, a.y - 6, e.x, e.y - 6, a.level))) { bd = d; best = e; }
    }
    return best;
  }

  walkTo(a: Actor, tx: number, ty: number, dt: number, speed: number, friendly: boolean) {
    const direct = this.los(a.x, a.y - 6, tx, ty - 6, a.level) && dist(a.x, a.y, tx, ty) < 220;
    let gx = tx, gy = ty;
    if (!direct) {
      a.pathT -= dt;
      if ((a.pathT <= 0 || !a.path.length) && this.aiBudget > 0) {
        this.aiBudget--;
        a.path = this.findPath(a, tx, ty, friendly);
        a.pathT = 0.8 + this.rng() * 0.6;
      }
      while (a.path.length && dist(a.x, a.y, a.path[0].x, a.path[0].y) < 6) a.path.shift();
      if (a.path.length) { gx = a.path[0].x; gy = a.path[0].y; }
    } else a.path = [];
    const d = dist(a.x, a.y, gx, gy);
    if (d < 2) { a.moving = false; return; }
    const vx = ((gx - a.x) / d) * speed, vy = ((gy - a.y) / d) * speed;
    const ox = a.x, oy = a.y;
    this.moveActor(a, vx * dt, vy * dt, friendly);
    a.moving = true;
    a.walk += dt * speed * 0.11;
    if (!a.attackAnim) a.aim = Math.atan2(vy, vx);
    // bloccato: prova ad aggirare o, se è un muro costruito, lo attacca
    const moved = dist(ox, oy, a.x, a.y);
    if (moved < speed * dt * 0.25) {
      a.stuck += dt;
      if (a.stuck > 0.4 && (a.team === 'zombie' || a.team === 'hostile')) {
        const cx = Math.floor((a.x + Math.cos(a.aim) * 10) / TILE), cy = Math.floor((a.y + Math.sin(a.aim) * 10) / TILE);
        const w = a.level === 0 && this.map.inside(cx, cy) ? this.map.wall[this.map.idx(cx, cy)] : 0;
        if (PLAYER_WALLS.has(w) && a.cool <= 0) {
          a.cool = 1;
          a.attackAnim = 1;
          this.hitWall(0, cx, cy, (a.team === 'zombie' ? a.dmg : 14) * (1 + a.buff) * (a.boss ? 4 : 1));
          this.sound('hit', a.x, a.y, 0.5);
        } else if (a.stuck > 1) { a.path = []; a.pathT = 0; a.stuck = 0; this.moveActor(a, (this.rng() - 0.5) * 8, (this.rng() - 0.5) * 8, friendly); }
      }
    } else a.stuck = 0;
  }

  aiZombie(a: Actor, dt: number) {
    const def = ENEMIES[a.kind];
    // rumore: spari e urla attirano
    for (const n of this.noise) if (n.level === a.level && dist(n.x, n.y, a.x, a.y) < n.r && a.alert <= 0) { a.alert = 6; a.homeX = n.x; a.homeY = n.y; a.state = 'noise'; }
    let t = this.actors.find((x) => x.id === a.target && !x.dead && x.level === a.level) ?? null;
    if (!t || dist(t.x, t.y, a.x, a.y) > def.sight * 2.2) t = this.seek(a, def.sight * (this.isNight ? 1.25 : 1) * (a.alert > 0 ? 1.6 : 1));
    a.target = t?.id ?? 0;
    a.alert = Math.max(0, a.alert - dt);
    const sp = a.speed * (1 + a.buff * 0.6) * (a.burn > 0 ? 1.3 : 1);
    if (a.special === 'scream' && t && this.time - a.specialT > 9) {
      a.specialT = this.time;
      this.sound('scream', a.x, a.y);
      this.fx('scream', a.x, a.y - 14, a.level);
      this.makeNoise(a.x, a.y, a.level, 300);
      for (const z of this.actors) if (z.team === 'zombie' && !z.dead && dist(z.x, z.y, a.x, a.y) < 160) { z.buff = Math.min(1, z.buff + 0.6); z.target = t.id; z.alert = 8; }
    }
    if (a.special === 'charge' && t && this.time - a.specialT > 6 && dist(t.x, t.y, a.x, a.y) < 140) {
      a.specialT = this.time;
      a.state = 'charge';
      a.stateT = 0.9;
      a.aim = Math.atan2(t.y - a.y, t.x - a.x);
      this.fx('dustburst', a.x, a.y, a.level);
      this.sound('groan', a.x, a.y, 1.4);
    }
    if (a.state === 'charge') {
      a.stateT -= dt;
      this.moveActor(a, Math.cos(a.aim) * 190 * dt, Math.sin(a.aim) * 190 * dt, false);
      a.moving = true; a.walk += dt * 20;
      if (Math.floor(a.stateT * 10) % 2 === 0) this.fx('step', a.x, a.y, a.level);
      for (const e of this.actors) if (!e.dead && e.level === a.level && this.hostileTo(a, e) && dist(e.x, e.y, a.x, a.y) < a.r + e.r + 4 && this.time - e.specialT > 0.5) {
        e.specialT = this.time;
        this.damage(e, a.dmg * 1.5, a, { knock: 320, angle: a.aim, melee: true });
      }
      if (a.stateT <= 0) { a.state = 'idle'; this.emit({ t: 'shake', v: 0.3 }); this.fx('dustburst', a.x, a.y, a.level); }
      return;
    }
    if (t) {
      const d = dist(t.x, t.y, a.x, a.y);
      if (d < a.r + t.r + 7) {
        a.moving = false;
        a.aim = Math.atan2(t.y - a.y, t.x - a.x);
        if (a.cool <= 0) {
          a.cool = 1.0 - a.buff * 0.3;
          a.attackAnim = 1;
          a.squash = 0.2;
          this.damage(t, a.dmg * (1 + a.buff * 0.5), a, { knock: 60, angle: a.aim, melee: true });
          if (this.rng() < 0.3) this.sound('groan', a.x, a.y, 0.6);
        }
      } else this.walkTo(a, t.x, t.y, dt, sp, false);
      if (this.rng() < dt * 0.15) this.sound('groan', a.x, a.y, 0.5);
    } else if (this.op.raid?.active && this.op.raid.ids.includes(a.id)) {
      // incursione: puntano il Falò
      const fx = CORE.x * TILE + 16, fy = CORE.y * TILE + 16;
      if (dist(a.x, a.y, fx, fy) < 26) {
        if (a.cool <= 0) { a.cool = 1; a.attackAnim = 1; this.hitFalo(a.dmg * (a.boss ? 3 : 1)); }
      } else this.walkTo(a, fx, fy, dt, sp, false);
    } else if (a.state === 'noise') {
      this.walkTo(a, a.homeX, a.homeY, dt, sp * 0.8, false);
      if (dist(a.x, a.y, a.homeX, a.homeY) < 12 || a.alert <= 0) a.state = 'idle';
    } else {
      // vaga piano
      a.stateT -= dt;
      if (a.stateT <= 0) { a.stateT = 2 + this.rng() * 4; a.state = this.rng() < 0.5 ? 'idle' : 'wander'; a.aim = this.rng() * Math.PI * 2; }
      if (a.state === 'wander') {
        const ox = a.x, oy = a.y;
        this.moveActor(a, Math.cos(a.aim) * sp * 0.35 * dt, Math.sin(a.aim) * sp * 0.35 * dt, false);
        a.moving = dist(ox, oy, a.x, a.y) > 0.05;
        if (!a.moving) a.aim += Math.PI * 0.6;
        a.walk += dt * 3;
        if (dist(a.x, a.y, a.homeX, a.homeY) > 120) a.aim = Math.atan2(a.homeY - a.y, a.homeX - a.x);
      } else a.moving = false;
    }
  }

  aiHostile(a: Actor, dt: number) {
    const def = ENEMIES[a.kind];
    const w = WEAPONS[a.weapon];
    for (const n of this.noise) if (n.level === a.level && dist(n.x, n.y, a.x, a.y) < n.r * 0.8 && a.alert <= 0) { a.alert = 5; a.homeX = n.x; a.homeY = n.y; }
    let t = this.actors.find((x) => x.id === a.target && !x.dead && x.level === a.level) ?? null;
    if (!t || dist(t.x, t.y, a.x, a.y) > def.sight * 1.8) t = this.seek(a, def.sight * (a.alert > 0 ? 1.4 : 1));
    a.target = t?.id ?? 0;
    a.alert = Math.max(0, a.alert - dt);
    // abilità speciali
    if ((a.special === 'song' || a.special === 'summon') && t && this.time - a.specialT > (a.special === 'summon' ? 7 : 11)) {
      a.specialT = this.time;
      this.fx('song', a.x, a.y - 10, a.level);
      this.sound('radio', a.x, a.y);
      const n = a.special === 'summon' ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const ang = this.rng() * Math.PI * 2;
        const zx = a.x + Math.cos(ang) * 50, zy = a.y + Math.sin(ang) * 50;
        if (!this.map.solid(a.level, Math.floor(zx / TILE), Math.floor(zy / TILE))) {
          const z = enemyActor(a.special === 'summon' && i === 0 && this.rng() < 0.3 ? 'corazzato' : pick(this.rng, ['vagante', 'corridore']), zx, zy, a.level);
          z.buff = 1; z.target = t.id; z.alert = 10;
          this.actors.push(z);
          this.fx('rise', zx, zy, a.level);
        }
      }
      for (const z of this.actors) if (z.team === 'zombie' && !z.dead && dist(z.x, z.y, a.x, a.y) < 200) { z.buff = 1; z.target = t.id; }
    }
    if (a.hp < a.maxHp * 0.22 && !a.boss && a.state !== 'flee') { a.state = 'flee'; a.stateT = 3; a.bark = { text: pick(this.rng, ['Ritirata!', 'Copritemi!', 'Basta, basta!']), t: 1.5 }; }
    if (a.state === 'flee' && t) {
      a.stateT -= dt;
      const ang = Math.atan2(a.y - t.y, a.x - t.x);
      this.walkTo(a, a.x + Math.cos(ang) * 60, a.y + Math.sin(ang) * 60, dt, a.speed * 1.1, false);
      if (a.stateT <= 0) a.state = 'fight';
      return;
    }
    if (t) {
      const d = dist(t.x, t.y, a.x, a.y);
      a.aim = Math.atan2(t.y - a.y, t.x - a.x);
      if (!a.bark && this.rng() < dt * 0.08) a.bark = { text: pick(this.rng, a.kind.startsWith('merc') ? ['Contatto!', 'Bersaglio in vista', 'Muoversi!'] : a.special ? ['Il Canto vi chiama', 'Non opponete resistenza'] : ['Dammi lo zaino!', 'Carne fresca!', 'Ehi, falò!']), t: 1.6 };
      if (w.melee) {
        if (d < a.r + t.r + 12) this.attack(a);
        else this.walkTo(a, t.x, t.y, dt, a.speed, false);
      } else {
        const seen = this.los(a.x, a.y - 6, t.x, t.y - 6, a.level);
        const pref = w.range * 0.55;
        if (!seen || d > w.range * 0.9) this.walkTo(a, t.x, t.y, dt, a.speed, false);
        else {
          // si sposta di lato mentre spara
          a.stateT -= dt;
          if (a.stateT <= 0) { a.stateT = 1 + this.rng() * 1.5; a.homeX = this.rng() < 0.5 ? 1 : -1; }
          const side = a.aim + Math.PI / 2 * a.homeX;
          const back = d < pref * 0.6 ? -1 : d > pref ? 1 : 0;
          const vx = Math.cos(side) * a.speed * 0.5 + Math.cos(a.aim) * back * a.speed * 0.6;
          const vy = Math.sin(side) * a.speed * 0.5 + Math.sin(a.aim) * back * a.speed * 0.6;
          this.moveActor(a, vx * dt, vy * dt, false);
          a.moving = true; a.walk += dt * 5;
          if (a.reloadT <= 0 && this.rng() < 0.75) this.attack(a);
        }
      }
    } else if (this.op.raid?.active && this.op.raid.ids.includes(a.id)) {
      this.walkTo(a, CORE.x * TILE + 16, CORE.y * TILE + 16, dt, a.speed, false);
      if (dist(a.x, a.y, CORE.x * TILE + 16, CORE.y * TILE + 16) < 30 && a.cool <= 0) { a.cool = 1; this.hitFalo(15); }
    } else if (a.alert > 0) {
      this.walkTo(a, a.homeX, a.homeY, dt, a.speed * 0.7, false);
    } else a.moving = false;
  }

  aiAlly(a: Actor, dt: number) {
    const s = a.survivor!;
    s.hp = a.hp;
    if (a.hurtT <= 0 && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + dt * 2);
    const w = WEAPONS[a.weapon] ?? WEAPONS.fists;
    const p = this.player;
    const guardDuty = !s.squad && s.job === 'guardia' && (this.isNight || this.op.raid?.active);
    const range = s.squad || guardDuty ? (w.melee ? 110 : w.range * 0.85) : 70;
    const t = this.seek(a, range);
    if (t && (s.squad || guardDuty || dist(t.x, t.y, a.x, a.y) < 50)) {
      const d = dist(t.x, t.y, a.x, a.y);
      a.aim = Math.atan2(t.y - a.y, t.x - a.x);
      if (w.melee) { if (d < a.r + t.r + 14) this.attack(a); else this.walkTo(a, t.x, t.y, dt, a.speed, true); }
      else {
        if (this.los(a.x, a.y - 6, t.x, t.y - 6, a.level) && d < w.range * 0.9) { a.moving = false; if (a.reloadT <= 0) this.attack(a); }
        else this.walkTo(a, t.x, t.y, dt, a.speed, true);
      }
      return;
    }
    if (s.squad) {
      if (a.level !== p.level || dist(a.x, a.y, p.x, p.y) > 420) { this.placeNear(a, p.x, p.y, p.level); return; }
      const idx = this.op.survivors.filter((x) => x.squad).indexOf(s);
      const ang = Math.PI * 0.75 + idx * 0.9;
      const tx = p.x + Math.cos(p.aim + ang) * 22, ty = p.y + Math.sin(p.aim + ang) * 16;
      if (dist(a.x, a.y, tx, ty) > 20) this.walkTo(a, tx, ty, dt, Math.max(a.speed, dist(a.x, a.y, p.x, p.y) > 80 ? 90 : a.speed), true);
      else a.moving = false;
      return;
    }
    // vita all'avamposto
    a.stateT -= dt;
    if (a.stateT <= 0 || a.homeX === 0) {
      a.stateT = 4 + this.rng() * 6;
      const spot = this.jobSpot(s);
      a.homeX = spot.x + (this.rng() - 0.5) * 40;
      a.homeY = spot.y + (this.rng() - 0.5) * 30;
      if (!a.bark && this.rng() < 0.3) a.bark = { text: pick(this.rng, this.barks(s)), t: 2.5 };
    }
    if (dist(a.x, a.y, a.homeX, a.homeY) > 8) this.walkTo(a, a.homeX, a.homeY, dt, a.speed * 0.6, true);
    else { a.moving = false; if (s.job !== 'nessuno' && s.job !== 'guardia' && this.rng() < dt * 0.6) a.attackAnim = 0.6; }
  }

  barks(s: Survivor): string[] {
    const low = this.op.morale < 35;
    if (low) return ['Non ce la faccio più...', 'Abbiamo fame.', 'Quanto durerà?'];
    if (this.isNight) return ['Che silenzio...', 'Hai sentito anche tu?', 'Buonanotte, capo.'];
    const job: Record<Job, string[]> = {
      nessuno: ['Bella giornata, per essere la fine del mondo.', 'Mi serve un lavoro, capo.'],
      esploratore: ['Ho visto una farmacia intatta, forse.', 'Torno prima del tramonto.'],
      guardia: ['Occhi aperti.', 'Stanotte tocca a me.'],
      contadino: ['Le patate crescono!', 'Serve più acqua.'],
      medico: ['Lavati le mani.', 'Chi è il prossimo?'],
      meccanico: ['Passami la chiave del 12.', 'Questo pezzo si aggiusta.'],
      mercante: ['La carovana paga bene.', 'Tutto ha un prezzo.'],
      ricercatore: ['Il segnale ha una struttura...', 'Affascinante e terribile.'],
    };
    return job[s.job].concat(s.unique === 'marta' ? ['Mangia qualcosa, sei pallido.'] : s.unique === 'kira' ? ['Ho contato undici morti sulla statale.'] : []);
  }

  jobSpot(s: Survivor): { x: number; y: number } {
    const at = (plot: string) => { const p = plotById(plot); return { x: (p.x + p.w / 2) * TILE, y: (p.y + p.h + 1) * TILE }; };
    const night = this.hour >= 22 || this.hour < 6;
    if (night && s.job !== 'guardia') {
      const houses = Object.entries(this.op.built).filter(([, k]) => k === 'casa');
      if (houses.length) {
        const i = Math.abs(hashStr(s.id)) % houses.length;
        const p = plotById(houses[i][0]);
        return { x: (p.x + p.w / 2) * TILE, y: (p.y + p.h / 2) * TILE };
      }
      return { x: CORE.x * TILE + 16, y: CORE.y * TILE + 40 };
    }
    const job: Partial<Record<Job, string>> = { contadino: 'p_orto', medico: 'p_infermeria', meccanico: 'p_officina', mercante: 'p_emporio', ricercatore: 'p_laboratorio' };
    const plot = job[s.job];
    if (plot && this.op.built[plot]) return at(plot);
    if (s.job === 'guardia') { const ang = (hashStr(s.id) % 8) / 8 * Math.PI * 2 + this.time * 0.02; return { x: CORE.x * TILE + Math.cos(ang) * 120, y: CORE.y * TILE + Math.sin(ang) * 90 }; }
    if (s.job === 'esploratore' && this.hour > 7 && this.hour < 19) return { x: (CORE.x + 22) * TILE, y: (CORE.y + 14) * TILE };
    return { x: CORE.x * TILE + 16, y: CORE.y * TILE + 36 };
  }

  aiNeutral(a: Actor, dt: number) {
    // i sopravvissuti da salvare si guardano attorno spaventati
    a.stateT -= dt;
    if (a.stateT <= 0) { a.stateT = 1 + this.rng() * 2; a.aim = this.rng() * Math.PI * 2; }
    a.moving = false;
    if (!a.bark && this.rng() < dt * 0.25 && dist(a.x, a.y, this.player.x, this.player.y) < 160) a.bark = { text: a.kind === 'marta' ? 'C\'è qualcuno? Sono quassù!' : a.kind === 'kira' ? 'Slegami, presto!' : 'Aiuto! Di qua!', t: 2 };
  }

  placeNear(a: Actor, x: number, y: number, level: number) {
    for (let i = 0; i < 20; i++) {
      const ang = i * 0.9, d = 14 + i * 2;
      const nx = x + Math.cos(ang) * d, ny = y + Math.sin(ang) * d;
      a.x = nx; a.y = ny; a.level = level;
      if (!this.collides(a, true)) { a.path = []; return; }
    }
    a.x = x; a.y = y; a.level = level;
  }

  // ===================== PROIETTILI, LANCI, FUOCO =====================
  updateBullets(dt: number) {
    for (const b of this.bullets) {
      const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 5);
      for (let s = 0; s < steps && b.life > 0; s++) {
        b.x += (b.vx * dt) / steps; b.y += (b.vy * dt) / steps;
        const tx = Math.floor(b.x / TILE), ty = Math.floor((b.y + 8) / TILE);
        if (this.map.blocksShot(b.level, tx, ty)) {
          b.life = 0;
          this.fx('spark', b.x, b.y, b.level, { a: Math.atan2(b.vy, b.vx) });
          if (b.team === 'foe') this.hitWall(b.level, tx, ty, b.dmg * 0.3);
          break;
        }
        for (const e of this.actors) {
          if (e.dead || e.level !== b.level || b.hit.has(e.id) || e.team === 'neutral') continue;
          const friendT = e.team === 'player' || e.team === 'ally';
          if ((b.team === 'friend') === friendT) continue;
          if (b.team === 'foe') { const owner = this.actors.find((o) => o.id === b.owner); if (owner && !this.hostileTo(owner, e)) continue; }
          if (Math.abs(e.x - b.x) < e.r + 2 && b.y > e.y - 20 * e.scale && b.y < e.y + 2) {
            b.hit.add(e.id);
            this.damage(e, b.dmg, this.actors.find((o) => o.id === b.owner) ?? null, { knock: b.knock, angle: Math.atan2(b.vy, b.vx), crit: b.crit });
            if (b.pierce-- <= 0) { b.life = 0; break; }
          }
        }
      }
      b.life -= dt;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
  }

  throwItem(kind: 'molotov' | 'granata') {
    if ((this.pd.items[kind] ?? 0) <= 0) return;
    this.pd.items[kind]--;
    const p = this.player;
    const t = this.autoTarget(p, 140);
    const tx = t ? t.x : p.x + Math.cos(p.aim) * 90, ty = t ? t.y : p.y + Math.sin(p.aim) * 90;
    const d = Math.max(30, dist(p.x, p.y, tx, ty)), T = 0.6 + d / 400;
    this.throws.push({ x: p.x, y: p.y - 6, z: 10, vx: (tx - p.x) / T, vy: (ty - p.y) / T, vz: 9.8 * 40 * T / 2, level: p.level, kind, t: kind === 'granata' ? 1.2 : 9, owner: p.id });
    p.attackAnim = 1;
    sfx('swing');
  }

  updateThrows(dt: number) {
    for (const t of this.throws) {
      t.vz -= 392 * dt;
      t.z += t.vz * dt;
      const nx = t.x + t.vx * dt, ny = t.y + t.vy * dt;
      if (this.map.blocksShot(t.level, Math.floor(nx / TILE), Math.floor((ny + 6) / TILE))) { t.vx *= -0.4; t.vy *= -0.4; }
      else { t.x = nx; t.y = ny; }
      t.t -= dt;
      if (t.z <= 0) {
        t.z = 0;
        if (t.kind === 'molotov' || t.kind === 'acido') {
          t.t = 0;
          this.fires.push({ x: t.x, y: t.y, level: t.level, t: 6, r: 30, owner: t.owner });
          this.fx('molotov', t.x, t.y, t.level);
          this.sound('boom', t.x, t.y, 0.5);
          this.fx('glass', t.x, t.y, t.level);
        } else { t.vz = Math.abs(t.vz) * 0.35; t.vx *= 0.6; t.vy *= 0.6; if (Math.abs(t.vz) < 20) { t.vz = 0; t.vx *= 0.8; t.vy *= 0.8; } }
      }
      if (t.kind === 'granata' && t.t <= 0) {
        this.explode(t.x, t.y, t.level, 60, 95, this.actors.find((a) => a.id === t.owner) ?? null);
      }
    }
    this.throws = this.throws.filter((t) => t.t > 0);
  }

  updateFires(dt: number) {
    for (const f of this.fires) {
      f.t -= dt;
      if (this.rng() < dt * 30) this.fx('flame', f.x + (this.rng() - 0.5) * f.r * 1.6, f.y + (this.rng() - 0.5) * f.r, f.level);
      for (const e of this.actors) if (!e.dead && e.level === f.level && dist(e.x, e.y, f.x, f.y) < f.r && e.team !== 'neutral') {
        if (e.team === 'player' || e.team === 'ally') { if (this.rng() < dt * 2) this.damage(e, 3, null, { fire: true }); }
        else e.burn = Math.max(e.burn, 3);
      }
    }
    this.fires = this.fires.filter((f) => f.t > 0);
  }

  dropLoot(x: number, y: number, level: number, l: LootRoll) {
    const put = (kind: Pickup['kind'], key: string, n: number) => {
      const ang = this.rng() * Math.PI * 2, d = 4 + this.rng() * 10;
      this.pickups.push({ id: pickupId++, x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d * 0.7, level, kind, key, n, t: 0 });
    };
    for (const [k, v] of Object.entries(l.res ?? {})) if (v) put('res', k, v);
    for (const [k, v] of Object.entries(l.ammo ?? {})) if (v) put('ammo', k, v);
    for (const [k, v] of Object.entries(l.items ?? {})) if (v) put('item', k, v);
    if (l.weapon) put('weapon', l.weapon, 1);
  }

  updatePickups(dt: number) {
    const p = this.player;
    for (const k of this.pickups) {
      k.t += dt;
      if (p.dead || k.level !== p.level || k.t < 0.4) continue;
      const d = dist(k.x, k.y, p.x, p.y);
      if (k.kind === 'weapon' && this.pd.weapons.includes(k.key)) { if (d < 12) { k.n = 0; this.pd.ammo[WEAPONS[k.key].ammo ?? 'leggere'] += 6; this.toast(`Colpi recuperati da ${WEAPONS[k.key].name}`, 'ammo'); sfx('pickup'); } continue; }
      if (d < 36) { k.x += ((p.x - k.x) / d) * Math.min(d, 160 * dt); k.y += ((p.y - k.y) / d) * Math.min(d, 160 * dt); }
      if (d < 8) this.collect(k);
    }
    this.pickups = this.pickups.filter((k) => k.n > 0 && k.t < 300);
  }

  collect(k: Pickup) {
    const p = this.player;
    if (k.kind === 'res') { this.pd.pack[k.key as Res] = (this.pd.pack[k.key as Res] ?? 0) + k.n; this.storyEvent('collect', k.key); }
    else if (k.kind === 'ammo') this.pd.ammo[k.key as AmmoType] += k.n;
    else if (k.kind === 'item') this.pd.items[k.key] = (this.pd.items[k.key] ?? 0) + k.n;
    else if (k.kind === 'weapon') this.giveWeapon(k.key);
    else if (k.kind === 'bag' && k.bag) { bagAdd(this.pd.pack, k.bag); this.toast('Hai recuperato il tuo zaino', 'bag'); }
    this.emit({ t: 'float', x: p.x, y: p.y - 26, level: p.level, text: `+${k.n} ${labelOf(k)}`, col: '#ffe68a' });
    this.fx('pickup', k.x, k.y, k.level);
    sfx(k.key === 'bossoli' ? 'coin' : 'pickup', 0.6);
    k.n = 0;
  }

  giveWeapon(id: string) {
    const w = WEAPONS[id];
    if (!w) return;
    if (!this.pd.weapons.includes(id)) this.pd.weapons.push(id);
    const cur = WEAPONS[this.pd.slots[w.slot]];
    if (!cur || cur.tier < w.tier || cur.id === 'fists') { this.pd.slots[w.slot] = id; if (!w.melee) this.pd.mags[id] = this.pd.mags[id] ?? w.mag ?? 0; }
    this.toast(`Nuova arma: ${w.name}`, 'weapon');
    this.emit({ t: 'banner', title: w.name, sub: 'Arma trovata' });
  }

  updateTurrets(dt: number) {
    for (const pr of this.map.props) {
      if (pr.kind !== 'turret' || pr.level !== 0) continue;
      const st = (pr as Prop & { cool?: number; aim?: number });
      st.cool = (st.cool ?? 0) - dt;
      if (st.cool > 0) continue;
      const x = pr.x * TILE + 8, y = pr.y * TILE + 4;
      let best: Actor | null = null, bd = 150;
      for (const e of this.actors) if (!e.dead && e.level === 0 && (e.team === 'zombie' || e.team === 'hostile')) { const d = dist(e.x, e.y, x, y); if (d < bd && this.los(x, y - 6, e.x, e.y - 6, 0)) { bd = d; best = e; } }
      if (!best) { st.cool = 0.4; continue; }
      if (this.op.ammo.leggere <= 0) { st.cool = 2; if (this.rng() < 0.2) this.emit({ t: 'float', x, y: y - 20, level: 0, text: 'Niente 9mm!', col: '#f88' }); continue; }
      this.op.ammo.leggere--;
      st.cool = 0.32;
      st.aim = Math.atan2(best.y - 8 - y, best.x - x);
      pr.state = st.aim > 0 ? 0 : 1;
      const eng = this.op.survivors.some((s) => s.perk === 'ingegnere') ? 1.3 : 1;
      this.bullets.push({ x: x + Math.cos(st.aim) * 8, y: y - 6 + Math.sin(st.aim) * 8, vx: Math.cos(st.aim) * 620, vy: Math.sin(st.aim) * 620, level: 0, dmg: 14 * eng, team: 'friend', life: 0.3, pierce: 0, owner: this.player.id, crit: false, hit: new Set(), knock: 30 });
      this.fx('muzzle', x + Math.cos(st.aim) * 9, y - 6 + Math.sin(st.aim) * 7, 0, { a: st.aim, s: 0.8 });
      this.sound('smg', x, y, 0.6);
    }
  }

  // ===================== INTERAZIONI =====================
  findInteraction(): Interaction | null {
    const p = this.player;
    if (p.dead || this.buildPiece) return null;
    const px = p.x, py = p.y - 4;
    let best: Interaction | null = null, bd = 26;
    const consider = (it: Interaction | null) => { if (!it) return; const d = dist(px, py, it.x, it.y) - (it.reach ?? 0); if (d < bd) { bd = d; best = it; } };
    // attori
    for (const a of this.actors) {
      if (a.dead || a.level !== p.level || a === p) continue;
      if (a.team === 'neutral') consider({ key: 'npc' + a.id, kind: 'npc', label: a.kind === 'kira' ? 'Slega' : 'Parla', x: a.x, y: a.y - 6, dur: 0, actor: a, reach: 4 });
      else if (a.team === 'ally' && a.survivor) consider({ key: 'sv' + a.id, kind: 'survivor', label: a.survivor.name, x: a.x, y: a.y - 6, dur: 0, actor: a });
    }
    // oggetti vicini
    const cx = Math.floor(px / TILE), cy = Math.floor(py / TILE);
    const seen = new Set<Prop>();
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const pr = this.map.propAt(p.level, cx + i, cy + j);
      if (!pr || seen.has(pr)) continue;
      seen.add(pr);
      consider(this.propInteraction(pr));
    }
    // armi a terra
    for (const k of this.pickups) if (k.kind === 'weapon' && k.level === p.level && !this.pd.weapons.includes(k.key)) consider({ key: 'pk' + k.id, kind: 'pickup', label: `Prendi ${WEAPONS[k.key].name}`, x: k.x, y: k.y, dur: 0, pickup: k });
    return best;
  }

  propInteraction(pr: Prop): Interaction | null {
    const cx = (pr.x + pr.w / 2) * TILE, cy = (pr.y + pr.h / 2) * TILE;
    const base = { x: cx, y: cy, prop: pr, reach: Math.max(pr.w, pr.h) * 6 };
    const tag = pr.tag ?? '';
    const st = this.currentStep();
    if (tag.startsWith('lotto:')) {
      const plot = tag.slice(6);
      const c = this.op.building.find((b) => b.plot === plot);
      return { ...base, key: tag, kind: 'plot', label: c ? 'Cantiere' : 'Lotto edificabile', dur: 0 };
    }
    if (tag && tag !== 'falo' && st && st.target && (st.kind === 'interact' || st.kind === 'multi') && (tag === st.target || (st.kind === 'multi' && tag.startsWith(st.target)))) {
      if (st.kind === 'multi' && pr.state === 1) return null;
      return { ...base, key: tag, kind: 'story', label: storyLabel(tag), dur: tag.startsWith('ripetitore') ? 2 : 0.6, sfx: 'click', fxKind: tag.startsWith('ripetitore') ? 'spark' : undefined };
    }
    switch (tag) {
      case 'falo': return { ...base, key: tag, kind: 'falo', label: this.op.lit ? 'Avamposto' : 'Accendi il Falò', dur: this.op.lit ? 0 : 1.2, sfx: 'chop', fxKind: 'dust' };
      case 'bacheca': return { ...base, key: tag, kind: 'board', label: 'Bacheca', dur: 0 };
      case 'v_magazzino': return { ...base, key: tag, kind: 'stash', label: 'Magazzino', dur: 0 };
      case 'v_officina': return { ...base, key: tag, kind: 'craft', label: 'Officina', dur: 0, station: 'officina' };
      case 'v_laboratorio': return { ...base, key: tag, kind: 'craft', label: 'Laboratorio', dur: 0, station: 'laboratorio' };
      case 'v_infermeria': case 'v_infermeria_banco': return { ...base, key: tag, kind: 'clinic', label: 'Infermeria', dur: 0 };
      case 'v_radio': return { ...base, key: tag, kind: 'radio', label: 'Radio', dur: 0 };
      case 'v_caserma': return { ...base, key: tag, kind: 'squad', label: 'Squadra', dur: 0 };
      case 'v_armeria': case 'v_emporio': case 'v_rigattiere': return { ...base, key: tag, kind: 'shop', label: 'Negozio', dur: 0, shop: { v_armeria: 'gina', v_emporio: 'tobia', v_rigattiere: 'ferro' }[tag] };
      case 'v_pozzo': return { ...base, key: tag, kind: 'well', label: 'Bevi al pozzo', dur: 0.6, sfx: 'click' };
    }
    if (pr.kind === 'stairs') return { ...base, key: 'st' + pr.id, kind: 'stairs', label: pr.state === 1 ? 'Sali' : 'Scendi', dur: 0, reach: 6 };
    if (pr.kind === 'chest') return { ...base, key: 'ch' + pr.id, kind: 'stash', label: 'Magazzino', dur: 0 };
    if (pr.kind === 'workbench') return { ...base, key: 'wb' + pr.id, kind: 'craft', label: 'Banco da lavoro', dur: 0, station: 'banco' };
    if ((pr.kind === 'bed' || pr.kind === 'bunk') && pr.bld < 0 && pr.level === 0 && inTerritory(pr.x, pr.y, CORE, this.op.level)) return { ...base, key: 'bed' + pr.id, kind: 'sleep', label: 'Dormi', dur: 0 };
    if (pr.node && !pr.opened) {
      const fr = this.pd.stats.FOR;
      return { ...base, key: 'n' + pr.id, kind: 'node', label: pr.node === 'albero' ? 'Taglia' : 'Smonta', dur: Math.max(0.6, 2 - fr * 0.12), sfx: pr.node === 'albero' ? 'chop' : 'metal', fxKind: pr.node === 'albero' ? 'chips' : 'sparkhit' };
    }
    if (pr.loot && !pr.opened) return { ...base, key: 'l' + pr.id, kind: 'loot', label: `Fruga ${pr.label ?? ''}`.trim(), dur: Math.max(0.4, 1.2 - this.pd.stats.PER * 0.06), sfx: 'click', fxKind: 'dust' };
    return null;
  }

  doInteraction(f: Interaction) {
    const p = this.player;
    switch (f.kind) {
      case 'node': case 'loot': {
        const pr = f.prop!;
        pr.opened = true;
        pr.regrow = this.day + (f.kind === 'node' ? 3 : 4);
        const luck = this.pd.stats.SOR;
        const bonus = (this.op.survivors.some((s) => s.squad && s.perk === 'ladro') ? 1.4 : 1) * (f.kind === 'node' ? 1 + this.pd.stats.FOR * 0.05 : 1);
        const l = rollLoot(this.rng, pr.node ?? pr.loot!, luck, bonus);
        this.dropLoot(f.x, f.y, p.level, l);
        if (pr.node === 'albero') { pr.state = 1; this.fx('treefall', f.x, f.y, p.level); this.emit({ t: 'shake', v: 0.15 }); }
        else this.fx('lootopen', f.x, f.y - 6, p.level);
        this.gainXp(2);
        if (this.rng() < 0.08 && f.kind === 'node') this.makeNoise(f.x, f.y, p.level, 160);
        break;
      }
      case 'stairs': {
        const pr = f.prop!;
        const b = this.map.buildings[pr.bld];
        if (!b?.stairs) break;
        const up = pr.state === 1;
        const nl = p.level + (up ? 1 : -1);
        const tx = (b.stairs.x + (up ? 0 : 1)) * TILE + 8, ty = (b.stairs.y + 1) * TILE + 10;
        // i compagni vicini salgono con te
        for (const a of this.actors) if (a.team === 'ally' && a.survivor?.squad && !a.dead && dist(a.x, a.y, p.x, p.y) < 120) this.placeNear(a, tx, ty, nl);
        p.level = nl; p.x = tx; p.y = ty;
        sfx('door');
        this.fx('dust', p.x, p.y, p.level);
        break;
      }
      case 'story': this.storyInteract(f.prop!); break;
      case 'falo':
        if (!this.op.lit) {
          if ((this.pd.pack.legno ?? 0) < 5) { this.toast('Servono 5 legna nello zaino', 'legno'); break; }
          this.pd.pack.legno! -= 5;
          this.op.lit = true;
          this.op.faloHp = 600;
          f.prop!.state = 1;
          this.fx('ignite', f.x, f.y, 0);
          sfx('fire'); sfx('quest');
          this.emit({ t: 'banner', title: 'L\'Avamposto', sub: 'Il Falò è acceso: questo è il tuo territorio' });
          this.storyEvent('interact', 'falo');
        } else this.emit({ t: 'open', what: 'outpost' });
        break;
      case 'plot': {
        const plot = f.prop!.tag!.slice(6);
        if (!this.op.lit) { this.toast('Prima accendi il Falò', 'falo'); break; }
        this.emit({ t: 'open', what: 'plot', id: plot });
        break;
      }
      case 'board': this.emit({ t: 'open', what: 'board' }); break;
      case 'stash': this.depositAll(); this.emit({ t: 'open', what: 'stash' }); break;
      case 'craft': this.emit({ t: 'open', what: 'craft', id: f.station }); break;
      case 'clinic': this.emit({ t: 'open', what: 'clinic' }); break;
      case 'radio': this.emit({ t: 'open', what: 'radio' }); break;
      case 'squad': this.emit({ t: 'open', what: 'survivors' }); break;
      case 'shop': this.emit({ t: 'open', what: 'shop', id: f.shop }); break;
      case 'survivor': this.emit({ t: 'open', what: 'survivor', id: f.actor!.survivor!.id }); break;
      case 'npc': this.talkNpc(f.actor!); break;
      case 'pickup': this.collect(f.pickup!); break;
      case 'well': this.pd.thirst = 100; this.toast('Acqua fresca: sete passata', 'acqua'); sfx('pickup'); break;
      case 'sleep': this.sleep(); break;
    }
  }

  // ===================== AVAMPOSTO =====================
  housing(): number {
    let h = 0;
    for (const k of Object.values(this.op.built)) h += VILLAGE[k]?.housing ?? 0;
    for (const pr of this.map.props) if ((pr.kind === 'bed') && pr.bld < 0 && pr.level === 0) h++;
    return h;
  }

  hasVillage(kind: string) { return Object.values(this.op.built).includes(kind); }
  villageCount(kind: string) { return Object.values(this.op.built).filter((k) => k === kind).length; }

  depositAll() {
    let any = false;
    for (const k of RES) { const v = this.pd.pack[k] ?? 0; if (v > 0) { this.op.stock[k] = (this.op.stock[k] ?? 0) + v; any = true; } }
    if (any) { this.pd.pack = {}; sfx('coin'); this.toast('Zaino svuotato nel magazzino', 'stash'); }
    // le munizioni da 9mm in eccesso vanno alle torrette
  }

  /** Risorse disponibili: magazzino + zaino (se sei nel territorio). */
  available(): Bag {
    const b: Bag = { ...this.op.stock };
    bagAdd(b, this.pd.pack);
    return b;
  }

  pay(cost: Bag, factorWood = 1): boolean {
    const real: Bag = { ...cost };
    if (real.legno) real.legno = Math.ceil(real.legno * factorWood);
    if (!bagHas(this.available(), real)) return false;
    for (const k of Object.keys(real) as Res[]) {
      let need = real[k] ?? 0;
      const fromStock = Math.min(need, this.op.stock[k] ?? 0);
      this.op.stock[k] = (this.op.stock[k] ?? 0) - fromStock;
      need -= fromStock;
      this.pd.pack[k] = (this.pd.pack[k] ?? 0) - need;
    }
    return true;
  }

  woodFactor() { return this.op.survivors.some((s) => s.perk === 'falegname' && !s.exiled) ? 0.8 : 1; }

  startVillage(plotId: string, kind: string): string | null {
    const d = VILLAGE[kind];
    if (!d) return 'Edificio sconosciuto';
    if (this.op.built[plotId] || this.op.building.some((b) => b.plot === plotId)) return 'Lotto già usato';
    if (this.op.level < d.level) return `Serve l'avamposto di livello ${d.level}`;
    if (d.story && this.curChapter() < d.story) return 'Non ancora: la storia deve andare avanti';
    if (!this.pay(d.cost, this.woodFactor())) return 'Risorse insufficienti';
    this.op.building.push({ plot: plotId, kind, t: 0, dur: 16 + Object.values(d.cost).reduce((a, b) => a + (b ?? 0), 0) * 0.12 });
    sfx('build');
    this.toast(`Cantiere aperto: ${d.name}`, 'build');
    return null;
  }

  updateConstruction(dt: number) {
    for (const c of this.op.building) {
      const workers = 1 + this.op.survivors.filter((s) => !s.squad && !s.injured && !s.exiled).length * 0.25;
      c.t += dt * workers * (1 + this.pd.stats.FOR * 0.03);
      const plot = plotById(c.plot);
      if (this.rng() < dt * 5) this.fx('construct', (plot.x + this.rng() * plot.w) * TILE, (plot.y + this.rng() * plot.h) * TILE, 0);
      if (this.rng() < dt * 3 && dist(this.player.x, this.player.y, plot.x * TILE, plot.y * TILE) < 300) this.sound('hammer', plot.x * TILE, plot.y * TILE, 0.4);
      if (c.t >= c.dur) {
        this.op.built[c.plot] = c.kind;
        raiseVillage(this.map, plot, c.kind);
        const ppx = Math.floor(this.player.x / TILE), ppy = Math.floor(this.player.y / TILE);
        if (ppx >= plot.x && ppy >= plot.y && ppx < plot.x + plot.w && ppy < plot.y + plot.h && this.collides(this.player, true)) { const [dx, dy] = doorCell(plot); this.player.x = dx * TILE + 8; this.player.y = dy * TILE + 26; }
        this.fx('built', (plot.x + plot.w / 2) * TILE, (plot.y + plot.h / 2) * TILE, 0, { s: plot.w });
        this.emit({ t: 'shake', v: 0.25 });
        sfx('quest');
        const d = VILLAGE[c.kind];
        this.emit({ t: 'banner', title: d.name, sub: 'Costruzione completata' });
        if (d.merchant) this.toast(`${MERCHANTS[d.merchant].name} apre bottega!`, 'shop');
        this.storyEvent('village', c.kind);
        this.checkLevel();
      }
    }
    this.op.building = this.op.building.filter((c) => !this.op.built[c.plot]);
  }

  levelReq(l: number): { text: string; ok: boolean }[] {
    const s = this.op.survivors.filter((x) => !x.exiled).length;
    const r: Record<number, { text: string; ok: boolean }[]> = {
      2: [{ text: 'Falò acceso', ok: this.op.lit }, { text: 'Una Casa', ok: this.hasVillage('casa') }, { text: 'Il Magazzino', ok: this.hasVillage('magazzino') }, { text: '1 sopravvissuto', ok: s >= 1 }],
      3: [{ text: '4 sopravvissuti', ok: s >= 4 }, { text: 'Torre Radio', ok: this.hasVillage('radio') }, { text: 'Infermeria o Orti', ok: this.hasVillage('infermeria') || this.hasVillage('orto') }],
      4: [{ text: '7 sopravvissuti', ok: s >= 7 }, { text: 'Officina', ok: this.hasVillage('officina') }, { text: 'Caserma', ok: this.hasVillage('caserma') }, { text: 'Un negozio', ok: this.hasVillage('armeria') || this.hasVillage('emporio') || this.hasVillage('rigattiere') }],
      5: [{ text: '10 sopravvissuti', ok: s >= 10 }, { text: '3 Case', ok: this.villageCount('casa') >= 3 }, { text: 'Tutti e 3 i negozi', ok: this.hasVillage('armeria') && this.hasVillage('emporio') && this.hasVillage('rigattiere') }],
      6: [{ text: '14 sopravvissuti', ok: s >= 14 }, { text: 'Laboratorio', ok: this.hasVillage('laboratorio') }, { text: 'ECO sconfitto', ok: !!this.ending }],
    };
    return r[l] ?? [];
  }

  checkLevel() {
    while (this.op.level < 6) {
      const req = this.levelReq(this.op.level + 1);
      if (!req.length || !req.every((x) => x.ok)) break;
      this.op.level++;
      sfx('level');
      const names = ['', 'Accampamento', 'Avamposto', 'Villaggio', 'Borgo fortificato', 'Città', 'Città Ribelle'];
      this.emit({ t: 'banner', title: names[this.op.level], sub: `L'avamposto sale al livello ${this.op.level}! Il territorio si allarga.` });
      this.fx('flare', CORE.x * TILE + 16, CORE.y * TILE, 0);
      this.storyEvent('level', String(this.op.level));
    }
  }

  hitFalo(dmg: number) {
    if (!this.op.lit) return;
    this.op.faloHp -= dmg;
    this.fx('sparkhit', CORE.x * TILE + 16, CORE.y * TILE + 10, 0);
    if (this.op.faloHp <= 0) {
      this.op.lit = false;
      const f = this.map.findTag('falo'); if (f) f.state = 0;
      for (const k of RES) this.op.stock[k] = Math.floor((this.op.stock[k] ?? 0) * 0.7);
      this.op.morale = Math.max(0, this.op.morale - 25);
      this.emit({ t: 'banner', title: 'Il Falò si è spento!', sub: 'I nemici hanno saccheggiato il magazzino. Riaccendilo con 5 legna.' });
      sfx('alarm');
    }
  }

  moraleCalc() {
    const s = this.op.survivors.filter((x) => !x.exiled);
    let m = 50;
    if (s.length > this.housing()) m -= (s.length - this.housing()) * 6;
    if ((this.op.stock.cibo ?? 0) <= 0) m -= 20;
    if ((this.op.stock.acqua ?? 0) <= 0) m -= 20;
    m += Math.min(15, this.map.props.filter((p) => (p.kind === 'brazier' || p.kind === 'lamppost') && p.bld < 0).length * 2);
    if (this.map.props.some((p) => p.kind === 'generator')) m += 5;
    if (s.some((x) => x.perk === 'leader')) m += 10;
    if (s.some((x) => x.perk === 'barbiere')) m += 5;
    m += Math.floor(this.pd.stats.CAR * 1.5);
    m += this.villageCount('casa') * 2 + (this.hasVillage('emporio') ? 5 : 0);
    if (this.flags.ottavio === 'esilia') m += 5;
    return clamp(m + Number(this.flags.moraleBonus ?? 0), 0, 100);
  }

  dailyTick() {
    const op = this.op;
    this.pd.survivedToday = false;
    // ricrescono alberi e contenitori
    for (const pr of this.map.props) if (pr.opened && pr.regrow !== undefined && pr.regrow <= this.day) { pr.opened = false; if (pr.node === 'albero') pr.state = 0; }
    // le orde sconfitte tornano col nuovo giorno
    this.spawnDeadDay = this.spawnDeadDay.map((d, i) => (d >= 0 && !this.map.spawns[i].tag ? -1 : d));
    if (!op.lit) return;
    const live = op.survivors.filter((s) => !s.exiled);
    const morale = this.moraleCalc();
    op.morale = Math.round(op.morale * 0.5 + morale * 0.5);
    const mf = 0.6 + op.morale / 100 * 0.7;
    const prod: Bag = {};
    const add = (k: Res, n: number) => { prod[k] = (prod[k] ?? 0) + Math.round(n); };
    for (const s of live) {
      if (s.injured > 0) { s.injured -= this.hasVillage('infermeria') ? 2 : 1; if (s.injured <= 0) { s.injured = 0; s.hp = maxHpOf(s.stats, s.perk, s.level); this.toast(`${s.name} è guarito`, 'medicine'); } continue; }
      if (s.squad) continue;
      const pw = jobPower(s) * mf;
      switch (s.job) {
        case 'esploratore': add('rottami', 3 * pw); add('legno', 3 * pw); if (this.rng() < 0.5) add('stoffa', 2 * pw); if (this.rng() < 0.3) add('componenti', 1 * pw); add('bossoli', 4 * pw); if (this.rng() < 0.12 - s.stats.AGI * 0.008) { s.injured = 2; this.toast(`${s.name} è tornato ferito dall'esplorazione`, 'medicine'); } break;
        case 'contadino': add('cibo', (this.hasVillage('orto') ? 5 : 2) * pw * (live.some((x) => x.perk === 'cuoco') ? 1.3 : 1)); add('acqua', (this.hasVillage('pozzo') ? 4 : 1) * pw); break;
        case 'medico': add('medicine', 1.5 * pw); for (const o of live) if (o.injured > 0) o.injured = Math.max(0, o.injured - 1); break;
        case 'meccanico': add('metallo', 2 * pw); add('rottami', 1 * pw); op.ammo.leggere += Math.round(8 * pw); if (this.rng() < 0.5) add('componenti', 1 * pw); break;
        case 'mercante': add('bossoli', 14 * pw); break;
        case 'ricercatore': this.flags.research = Number(this.flags.research ?? 0) + Math.round(5 * pw); break;
        default: break;
      }
    }
    if (this.hasVillage('pozzo')) add('acqua', 3);
    if (this.hasVillage('orto')) add('cibo', 2);
    add('cibo', this.map.props.filter((p) => p.kind === 'planter').length * 2);
    bagAdd(op.stock, prod);
    // consumi
    const eat = live.filter((s) => !s.squad).length;
    op.stock.cibo = (op.stock.cibo ?? 0) - eat;
    op.stock.acqua = (op.stock.acqua ?? 0) - eat;
    let starving = false;
    if ((op.stock.cibo ?? 0) < 0) { op.stock.cibo = 0; starving = true; }
    if ((op.stock.acqua ?? 0) < 0) { op.stock.acqua = 0; starving = true; }
    if (starving) { op.morale = Math.max(0, op.morale - 10); this.toast('Le scorte sono finite: il morale crolla', 'cibo'); }
    // morale bassissimo: qualcuno se ne va
    if (op.morale < 15 && live.length > 1 && this.rng() < 0.4) {
      const s = live.find((x) => !x.unique && !x.squad);
      if (s) { op.survivors = op.survivors.filter((x) => x !== s); this.removeSurvivorActor(s); this.toast(`${s.name} ha lasciato l'avamposto`, 'warn'); }
    }
    // arrivi via radio
    if (this.hasVillage('radio') && live.length < this.housing() + 2 && this.rng() < 0.3 + this.pd.stats.CAR * 0.04) {
      const s = newSurvivor(this.rng);
      this.recruit(s, true);
      this.toast(`La radio ha guidato ${s.name} fino a noi`, 'radio');
    }
    // nuovi SOS
    this.op.sos = this.op.sos.filter((s) => !s.done && this.day - 0 < 999);
    if (this.op.sos.length < 3) this.newSos();
    if (this.day % 2 === 0) this.refreshContracts();
    op.threat += 1 + live.length * 0.15 + this.op.level * 0.3;
    const sum = Object.entries(prod).filter(([, v]) => (v ?? 0) > 0).map(([k, v]) => `+${v} ${k}`).join(', ');
    this.emit({ t: 'banner', title: `Giorno ${this.day}`, sub: sum ? `Produzione: ${sum}` : 'Assegna un lavoro ai sopravvissuti per produrre risorse' });
    this.checkLevel();
  }

  newSos() {
    const zones = this.map.zones.filter((z) => z.danger >= 1 && z.danger <= 3 && z.kind !== 'strada');
    for (let t = 0; t < 40; t++) {
      const z = pick(this.rng, zones);
      const x = randInt(this.rng, z.x + 2, z.x + z.w - 3), y = randInt(this.rng, z.y + 2, z.y + z.h - 3);
      if (this.map.solid(0, x, y) || this.map.bldAt(x, y) && this.rng() < 0.3) continue;
      if (dist(x, y, CORE.x, CORE.y) < 30) continue;
      this.op.sos.push({ x, y, level: 0, actor: 0, done: false, zone: z.name });
      return;
    }
  }

  announceRaid() {
    if (!this.op.lit || this.op.raid) return;
    const st = this.currentStep();
    let kind = '', size = 0, story: string | undefined;
    if (st?.kind === 'survive') {
      story = st.id;
      kind = st.id === 's3_assalto' ? 'corvi' : st.id === 's5_notte' ? 'sabotaggio' : st.id === 's6_assedio' ? 'aurora' : 'orda';
      size = st.id === 's0_notte' ? 5 : st.id === 's3_assalto' ? 9 : st.id === 's5_notte' ? 16 : st.id === 's6_assedio' ? 22 : 8;
    } else if (this.op.threat >= 6 && this.day >= 3) {
      kind = this.rng() < 0.65 ? 'orda' : this.curChapter() >= 3 ? 'mercenari' : 'corvi';
      size = Math.round(5 + this.op.threat * 0.8 + this.day * 0.5);
      this.op.threat = 0;
    }
    if (!kind) return;
    this.op.raid = { kind, size: Math.min(size, 34), announced: true, active: false, ids: [], story };
    sfx('radio');
    const what = kind === 'orda' ? 'Un\'orda di morti' : kind === 'corvi' ? 'I Corvi' : kind === 'mercenari' ? 'Mercenari della Compagnia Ferro' : kind === 'aurora' ? 'Le forze di Aurora e il Canto' : 'Morti guidati dal Canto';
    this.emit({ t: 'banner', title: 'Incursione stanotte', sub: `${what} attaccheranno alle 22. Rinforza le mura!` });
  }

  startRaid() {
    const r = this.op.raid;
    if (!r || r.active) return;
    r.active = true;
    sfx('alarm');
    if (r.kind === 'sabotaggio') {
      // le mura segate: alcuni muri perdono punti vita
      for (let i = 0; i < this.map.wall.length; i++) if (PLAYER_WALLS.has(this.map.wall[i]) && this.rng() < 0.35) this.map.wallHp[i] *= 0.3;
    }
    const ang = this.rng() * Math.PI * 2;
    const R = TERRITORY[this.op.level - 1] + 14;
    for (let i = 0; i < r.size; i++) {
      const a = ang + (this.rng() - 0.5) * 1.2;
      let kind = 'vagante';
      if (r.kind === 'orda') kind = pick(this.rng, ['vagante', 'vagante', 'corridore', 'cane', this.day > 5 ? 'gonfio' : 'vagante', this.day > 8 ? 'corazzato' : 'corridore']);
      if (r.kind === 'corvi') kind = i === 0 ? 'pistolero' : pick(this.rng, ['predone', 'predone', 'pistolero']);
      if (r.kind === 'mercenari') kind = pick(this.rng, ['mercenario', 'mercenario', 'mercenario_pesante']);
      if (r.kind === 'sabotaggio') kind = i < 2 ? 'agente' : pick(this.rng, ['vagante', 'corridore', 'gonfio', 'urlatore']);
      if (r.kind === 'aurora') kind = i < 4 ? 'agente' : i === 4 ? 'bruto' : pick(this.rng, ['vagante', 'corridore', 'corazzato', 'gonfio', 'soldato_z']);
      for (let t = 0; t < 10; t++) {
        const d = R + this.rng() * 6;
        const x = (CORE.x + Math.cos(a) * d) * TILE, y = (CORE.y + Math.sin(a) * d) * TILE;
        const e = enemyActor(kind, x, y, 0);
        if (this.collides(e, false)) continue;
        e.alert = 0;
        this.actors.push(e);
        r.ids.push(e.id);
        break;
      }
    }
    this.emit({ t: 'banner', title: 'Arrivano!', sub: 'Difendi il Falò' });
  }

  checkRaidEnd() {
    const r = this.op.raid;
    if (!r?.active) return;
    r.ids = r.ids.filter((id) => this.actors.some((a) => a.id === id && !a.dead));
    if (r.ids.length === 0) {
      const story = r.story;
      this.op.raid = null;
      const reward: Bag = { bossoli: 20 + this.day * 3, rottami: 8, metallo: 3 };
      bagAdd(this.op.stock, reward);
      this.op.morale = Math.min(100, this.op.morale + 8);
      sfx('quest');
      this.emit({ t: 'banner', title: 'Incursione respinta!', sub: `+${reward.bossoli} bossoli, +8 rottami, +3 metallo. Il morale sale.` });
      this.gainXp(30 + this.day * 2);
      if (story) this.storyEvent('survive', story);
    } else if (this.hour > 5.5 && this.hour < 12) {
      // all'alba i superstiti si ritirano
      for (const id of r.ids) { const a = this.actors.find((x) => x.id === id); if (a) { a.dead = true; a.deadT = 99; } }
      r.ids = [];
    }
  }

  sleep() {
    if (this.op.raid?.active) { this.toast('Non puoi dormire durante un\'incursione!', 'warn'); return; }
    if (!(this.hour >= 19 || this.hour < 5)) { this.toast('Si dorme solo di sera e di notte', 'sleep'); return; }
    if (this.actors.some((a) => !a.dead && (a.team === 'zombie' || a.team === 'hostile') && dist(a.x, a.y, this.player.x, this.player.y) < 160)) { this.toast('Ci sono nemici vicini!', 'warn'); return; }
    this.emit({ t: 'open', what: 'sleep' });
  }

  /** Fa passare il tempo fino all'evento successivo (incursione o mattino). */
  passNight() {
    const target = this.op.raid && !this.op.raid.active && this.hour < 22 ? 21.95 : 6.05;
    let guard = 0;
    while (Math.abs(this.hour - target) > 0.06 && guard++ < 2000) this.advanceTime(HOUR_SEC * 0.05);
    this.player.hp = this.player.maxHp;
    this.pd.hunger = Math.max(0, this.pd.hunger - 15);
    this.pd.thirst = Math.max(0, this.pd.thirst - 20);
  }

  recruit(s: Survivor, arrive = false) {
    this.op.survivors.push(s);
    sfx('quest');
    this.emit({ t: 'banner', title: `${s.name} si unisce a te`, sub: `${PERKS[s.perk].name}: ${PERKS[s.perk].desc}` });
    const x = arrive ? (CORE.x + 2) * TILE : this.player.x, y = arrive ? (CORE.y + 4) * TILE : this.player.y;
    this.spawnSurvivorActor(s, x, y, arrive ? 0 : this.player.level);
    this.storyEvent('recruit', String(this.op.survivors.length));
    this.checkLevel();
  }

  spawnSurvivorActor(s: Survivor, x: number, y: number, level: number) {
    if (this.actors.some((a) => a.survivor === s && !a.dead)) return;
    const maxHp = maxHpOf(s.stats, s.perk, s.level);
    const a = newActor({ team: 'ally', kind: 'survivor', name: s.name, look: s.look, x, y, level, hp: Math.max(1, s.hp || maxHp), maxHp, speed: 56 * (1 + (s.stats.AGI - 5) * 0.03) * (s.perk === 'corridore' ? 1.15 : 1), weapon: s.weapon, survivor: s, mag: WEAPONS[s.weapon]?.mag ?? 0 });
    this.placeNear(a, x, y, level);
    this.actors.push(a);
  }

  removeSurvivorActor(s: Survivor) { this.actors = this.actors.filter((a) => a.survivor !== s); }

  squadMax() { return 1 + Math.floor(this.pd.stats.CAR / 4) + (this.hasVillage('caserma') ? 1 : 0); }

  setSquad(s: Survivor, on: boolean): string | null {
    if (on && this.op.survivors.filter((x) => x.squad).length >= this.squadMax()) return `Massimo ${this.squadMax()} compagni (dipende dal Carisma)`;
    if (s.injured) return 'È ferito';
    s.squad = on;
    const a = this.actors.find((x) => x.survivor === s);
    if (a && on) this.placeNear(a, this.player.x, this.player.y, this.player.level);
    return null;
  }

  syncSurvivorActors() {
    for (const s of this.op.survivors) {
      const a = this.actors.find((x) => x.survivor === s && !x.dead);
      const want = !s.exiled && s.injured <= 0;
      if (want && !a) this.spawnSurvivorActor(s, (CORE.x + 1) * TILE, (CORE.y + 3) * TILE, 0);
      if (!want && a) this.removeSurvivorActor(s);
      if (a) a.weapon = s.weapon;
    }
  }

  talkNpc(a: Actor) {
    if (a.kind === 'marta' || a.kind === 'kira') {
      const st = this.currentStep();
      const ok = st?.kind === 'talk' && st.target === a.kind;
      if (!ok) { this.emit({ t: 'dialog', lines: [{ who: a.name, text: a.kind === 'marta' ? 'Ti prego, prima liberati dei morti là fuori!' : 'Fai in fretta, prima che torni Rasoio.' }] }); return; }
      if (a.kind === 'marta' && this.actors.some((z) => !z.dead && z.team === 'zombie' && dist(z.x, z.y, a.x, a.y) < 120)) { this.emit({ t: 'dialog', lines: [{ who: 'Marta', text: 'Sono ancora qui sotto! Ammazzali, ti prego!' }] }); return; }
      this.storyEvent('talk', a.kind, a);
      return;
    }
    // sopravvissuto in difficoltà
    const sos = this.op.sos.find((s) => s.actor === a.id);
    if (this.actors.some((z) => !z.dead && (z.team === 'zombie' || z.team === 'hostile') && dist(z.x, z.y, a.x, a.y) < 100)) {
      this.emit({ t: 'dialog', lines: [{ who: a.name, text: 'Prima toglimeli di dosso!' }] });
      return;
    }
    const s = newSurvivor(this.rng, { look: a.look });
    a.dead = true; a.deadT = 99;
    if (sos) sos.done = true;
    this.emit({ t: 'dialog', lines: [{ who: s.name, text: pick(this.rng, ['Pensavo fosse finita. Grazie!', 'Hai un posto per me? So rendermi utile.', 'Ho sentito parlare del tuo falò. Vengo con te.']) }, { who: 'Tu', text: 'Benvenuto all\'Avamposto.' }], done: () => this.recruit(s) });
    this.gainXp(25);
  }

  // ===================== MERCANTI E OFFICINA =====================
  priceMul() { return (1.3 - this.pd.stats.CAR * 0.04) * (this.op.survivors.some((s) => s.perk === 'diplomatico' && !s.exiled) ? 0.8 : 1); }

  buy(merchant: string, i: number): string | null {
    const m = MERCHANTS[merchant];
    const it = m.sells[i];
    const price = Math.round(it.price * this.priceMul());
    if ((this.available().bossoli ?? 0) < price) return 'Non hai abbastanza bossoli';
    if (it.kind === 'weapon' && this.pd.weapons.includes(it.id)) return 'Ce l\'hai già';
    this.pay({ bossoli: price });
    if (it.kind === 'weapon') this.giveWeapon(it.id);
    else if (it.kind === 'item') this.pd.items[it.id] = (this.pd.items[it.id] ?? 0) + it.n;
    else if (it.kind === 'ammo') this.pd.ammo[it.id as AmmoType] += it.n;
    else this.op.stock[it.id as Res] = (this.op.stock[it.id as Res] ?? 0) + it.n;
    sfx('coin');
    return null;
  }

  sell(res: Res, n: number, price: number): string | null {
    if ((this.available()[res] ?? 0) < n) return 'Non ne hai abbastanza';
    this.pay({ [res]: n });
    const got = Math.round(price * n * (1.6 - this.priceMul() * 0.5));
    this.op.stock.bossoli = (this.op.stock.bossoli ?? 0) + got;
    sfx('coin');
    return null;
  }

  craft(id: string): string | null {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) return 'Ricetta sconosciuta';
    if (r.out.weapon && this.pd.weapons.includes(r.out.weapon)) return 'Ce l\'hai già';
    if (r.out.key && this.pd.keys.includes(r.out.key)) return 'Già costruito';
    if (!this.pay(r.cost)) return 'Risorse insufficienti';
    if (r.out.item) this.pd.items[r.out.item] = (this.pd.items[r.out.item] ?? 0) + r.out.n;
    if (r.out.ammo) this.pd.ammo[r.out.ammo] += r.out.n;
    if (r.out.weapon) this.giveWeapon(r.out.weapon);
    if (r.out.key) { this.pd.keys.push(r.out.key); this.storyEvent('craft', r.out.key); }
    this.gainXp(4);
    sfx('hammer');
    return null;
  }

  useItem(id: string) {
    const c = CONSUMABLES[id];
    if (!c || (this.pd.items[id] ?? 0) <= 0) return;
    if (c.throwable) { if (c.throwable !== 'esca') this.throwItem(c.throwable); return; }
    if (c.heal && this.player.hp >= this.player.maxHp) { this.toast('Sei già in piena salute', 'medicine'); return; }
    this.pd.items[id]--;
    const p = this.player;
    if (c.heal) {
      const med = this.op.survivors.some((s) => s.squad && s.perk === 'medicocampo') ? 2 : 1;
      p.hp = Math.min(p.maxHp, p.hp + c.heal * med * (1 + this.pd.stats.INT * 0.03));
      this.fx('heal', p.x, p.y, p.level);
    }
    if (c.food) this.pd.hunger = Math.min(100, this.pd.hunger + c.food);
    if (c.water) this.pd.thirst = Math.min(100, this.pd.thirst + c.water);
    sfx('pickup');
  }

  heal() {
    const cost: Bag = { medicine: 2 };
    if (this.player.hp >= this.player.maxHp) return 'Stai bene';
    if (!this.pay(cost)) return 'Servono 2 medicine';
    this.player.hp = this.player.maxHp;
    this.fx('heal', this.player.x, this.player.y, this.player.level);
    sfx('level');
    return null;
  }

  // ===================== COSTRUZIONE A PEZZI =====================
  occupied(x: number, y: number) {
    return this.actors.some((a) => !a.dead && a.level === 0 && Math.abs(a.x - (x * TILE + 8)) < 12 && Math.abs(a.y - (y * TILE + 8)) < 12);
  }

  placeCheck(piece: Piece, x: number, y: number) {
    if (!this.op.lit) return { ok: false as const, why: 'Prima accendi il Falò' };
    if (this.player.level !== 0) return { ok: false as const, why: 'Solo al piano terra' };
    if (piece.unlock > this.op.level) return { ok: false as const, why: `Serve l'avamposto di livello ${piece.unlock}` };
    if (piece.needs && !this.hasVillage(piece.needs)) return { ok: false as const, why: `Serve: ${VILLAGE[piece.needs].name}` };
    return canPlace(this.map, piece, x, y, CORE, this.op.level, (a, b) => this.occupied(a, b));
  }

  place(pieceId: string, x: number, y: number): string | null {
    const piece = PIECE_BY_ID[pieceId];
    const c = this.placeCheck(piece, x, y);
    if (!c.ok) return c.why;
    if (!this.pay(piece.cost, this.woodFactor())) return 'Risorse insufficienti';
    const m = this.map;
    if (piece.floor !== undefined) m.ground[m.idx(x, y)] = piece.floor;
    else if (piece.wall) { m.wall[m.idx(x, y)] = piece.wall; m.wallHp[m.idx(x, y)] = piece.hp; }
    else if (piece.prop) m.addProp({ kind: piece.prop.kind, x, y, w: piece.prop.w, h: piece.prop.h, level: 0, bld: -1, blocks: piece.prop.blocks, label: piece.prop.label });
    this.fx('place', x * TILE + 8 * (piece.prop?.w ?? 1), y * TILE + 8, 0, { col: piece.wall === Wl.PMETAL ? 'metal' : piece.wall === Wl.PSAND ? 'stone' : 'wood' });
    sfx('hammer');
    this.emit({ t: 'shake', v: 0.06 });
    this.storyEvent('build', piece.wall && piece.wall !== Wl.PSAND && piece.wall !== Wl.PDOOR ? 'muro' : pieceId);
    if (pieceId === 'porta' || pieceId === 'finestra') this.storyEvent('build', 'muro');
    return null;
  }

  /** Demolisce o ripara un pezzo costruito. */
  demolish(x: number, y: number): string | null {
    const m = this.map;
    if (!m.inside(x, y) || !inTerritory(x, y, CORE, this.op.level)) return 'Fuori dal territorio';
    const k = m.idx(x, y);
    const w = m.wall[k];
    if (PLAYER_WALLS.has(w)) {
      const piece = Object.values(PIECE_BY_ID).find((p) => p.wall === w)!;
      m.wall[k] = Wl.NONE;
      bagAdd(this.op.stock, halfCost(piece.cost));
      this.fx('wallbreak', x * TILE + 8, y * TILE + 6, 0, { col: w === Wl.PMETAL ? 'metal' : 'wood' });
      sfx('build');
      return null;
    }
    const pr = m.propAt(0, x, y);
    const piece = pr && Object.values(PIECE_BY_ID).find((p) => p.prop?.kind === pr.kind);
    if (pr && piece && pr.bld < 0 && !pr.tag) {
      m.removeProp(pr);
      bagAdd(this.op.stock, halfCost(piece.cost));
      this.fx('wallbreak', x * TILE + 8, y * TILE + 6, 0, { col: 'wood' });
      sfx('build');
      return null;
    }
    if (m.ground[k] === G.WOOD && m.bldGrid[k] < 0) { m.ground[k] = G.DIRT; bagAdd(this.op.stock, { legno: 1 }); return null; }
    return 'Niente da demolire';
  }

  repairAll(): string | null {
    let cost = 0;
    const m = this.map;
    const fixes: number[] = [];
    for (let i = 0; i < m.wall.length; i++) {
      const w = m.wall[i];
      if (!PLAYER_WALLS.has(w)) continue;
      const piece = Object.values(PIECE_BY_ID).find((p) => p.wall === w)!;
      if (m.wallHp[i] < piece.hp) { cost += Math.ceil((piece.hp - m.wallHp[i]) / 60); fixes.push(i); }
    }
    if (!fixes.length) return 'Tutto in ordine';
    if (!this.pay({ legno: Math.ceil(cost / 2), rottami: Math.ceil(cost / 2) })) return `Servono ${Math.ceil(cost / 2)} legna e ${Math.ceil(cost / 2)} rottami`;
    for (const i of fixes) { const piece = Object.values(PIECE_BY_ID).find((p) => p.wall === m.wall[i])!; m.wallHp[i] = piece.hp; }
    sfx('hammer');
    return null;
  }

  // ===================== SPAWN =====================
  updateSpawns() {
    const p = this.player;
    const px = p.x / TILE, py = p.y / TILE;
    this.checkRaidEnd();
    this.syncSurvivorActors();
    const m = this.map;
    for (let i = 0; i < m.spawns.length; i++) {
      const s = m.spawns[i];
      const d = dist(s.x, s.y, px, py);
      if (this.spawnAlive[i]) {
        if (d > 48) {
          const a = this.actors.find((x) => x.id === this.spawnAlive[i]);
          if (a && !a.boss && a.team !== 'neutral') { this.actors = this.actors.filter((x) => x !== a); this.spawnAlive[i] = 0; }
        }
        continue;
      }
      if (d > 34 || this.spawnDeadDay[i] >= 0) continue;
      if (d < 16 && this.time > 2 && !s.tag && s.level === p.level && !m.bldAt(s.x, s.y)) continue; // non comparire sotto gli occhi
      if (!this.spawnAllowed(s.kind, s.tag)) continue;
      // niente nemici dentro il territorio dell'avamposto
      if (inTerritory(s.x, s.y, CORE, this.op.level) && this.op.lit && ENEMIES[s.kind]?.team !== 'neutral') continue;
      const e = enemyActor(s.kind, s.x * TILE + 8, s.y * TILE + 10, s.level);
      if (this.collides(e, false)) this.placeNear(e, e.x, e.y, s.level);
      e.spawnIdx = i;
      e.tag = s.tag;
      this.actors.push(e);
      this.spawnAlive[i] = e.id;
    }
    // SOS
    for (const s of this.op.sos) {
      if (s.done || s.actor) continue;
      if (dist(s.x, s.y, px, py) > 30) continue;
      const a = enemyActor('rifugiato', s.x * TILE + 8, s.y * TILE + 10, 0);
      a.look = { ...newSurvivor(this.rng).look };
      a.name = 'Sopravvissuto';
      this.placeNear(a, a.x, a.y, 0);
      this.actors.push(a);
      s.actor = a.id;
      for (let k = 0; k < 4; k++) { const z = enemyActor(pick(this.rng, ['vagante', 'vagante', 'corridore']), a.x + (this.rng() - 0.5) * 90, a.y + (this.rng() - 0.5) * 90, 0); this.placeNear(z, z.x, z.y, 0); this.actors.push(z); }
    }
    // zombie vaganti di notte attorno al giocatore
    if (this.isNight && !inTerritory(px, py, CORE, this.op.level)) {
      const z = this.map.zoneAt(Math.floor(px), Math.floor(py));
      const cap = 8 + (z?.danger ?? 1) * 4;
      const near = this.actors.filter((a) => !a.dead && a.team === 'zombie' && dist(a.x, a.y, p.x, p.y) < 400).length;
      if (near < cap && this.rng() < 0.35) {
        const ang = this.rng() * Math.PI * 2, d = 230 + this.rng() * 60;
        const e = enemyActor(pick(this.rng, ['vagante', 'vagante', 'corridore', 'cane', (z?.danger ?? 0) > 2 ? 'gonfio' : 'vagante']), p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, 0);
        if (!this.collides(e, false) && p.level === 0) { e.alert = 4; e.homeX = p.x; e.homeY = p.y; e.state = 'noise'; this.actors.push(e); }
      }
    }
    // pulizia dei vaganti lontani
    this.actors = this.actors.filter((a) => a.spawnIdx !== undefined || a.team === 'player' || a.team === 'ally' || a.team === 'neutral' || a.boss || this.op.raid?.ids.includes(a.id) || dist(a.x, a.y, p.x, p.y) < 700);
  }

  spawnAllowed(kind: string, tag?: string): boolean {
    if (kind === 'marta') return !this.op.survivors.some((s) => s.unique === 'marta');
    if (kind === 'kira') return !this.op.survivors.some((s) => s.unique === 'kira');
    if (ENEMIES[kind]?.boss && this.flags['killed_' + kind]) return false;
    if (tag === 'bunker' && this.flags.ending) return false;
    if (tag === 'fonderia' && this.flags.killed_capitano && kind !== 'capitano') return this.rng() < 0.3;
    if (tag === 'corvi' && this.flags.killed_rasoio) return false;
    return true;
  }

  explore() {
    const p = this.player;
    const cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE);
    for (let j = -12; j <= 12; j++) for (let i = -16; i <= 16; i++) {
      const x = cx + i, y = cy + j;
      if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) this.explored[y * MAP_W + x] = 1;
    }
  }

  respawn() {
    const p = this.player;
    const bed = this.map.props.find((pr) => pr.kind === 'bed' && pr.bld < 0 && pr.level === 0 && this.op.lit);
    p.dead = false;
    p.hp = Math.round(p.maxHp * 0.6);
    p.level = 0;
    if (bed) { p.x = bed.x * TILE + 24; p.y = bed.y * TILE + 20; }
    else if (this.op.lit) { p.x = CORE.x * TILE + 16; p.y = (CORE.y + 3) * TILE; }
    else { p.x = 97 * TILE; p.y = 118 * TILE; }
    this.placeNear(p, p.x, p.y, 0);
    this.pd.hunger = Math.max(this.pd.hunger, 40);
    this.pd.thirst = Math.max(this.pd.thirst, 40);
    this.toast('Ti risvegli. Lo zaino è rimasto dove sei caduto.', 'bag');
  }

  // ===================== STORIA =====================
  currentStep(): Step | undefined { return STORY[this.step]; }
  curChapter() { return this.currentStep()?.chapter ?? 8; }

  startStep() {
    const st = this.currentStep();
    if (!st) return;
    this.stepCount = 0;
    if (st.start) this.emit({ t: 'dialog', lines: st.start });
    if (st.id === 's1_segnale' || st.id === 's2_cassa' || st.id === 's6_assedio') sfx('radio');
    this.emit({ t: 'quest' });
    this.checkStepPassive();
  }

  completeStep() {
    const st = this.currentStep();
    if (!st || this.stepPending) return;
    const next = () => {
      this.stepPending = false;
      if (this.currentStep() !== st) return;
      this.applyStepEffects(st.id);
      this.step++;
      this.gainXp(40 + st.chapter * 15);
      sfx('quest');
      const nst = this.currentStep();
      if (nst && nst.chapter !== st.chapter) this.emit({ t: 'banner', title: `Capitolo ${nst.chapter}`, sub: chapterName(nst.chapter) });
      this.startStep();
    };
    if (st.choice) {
      // la scelta decide gli effetti: si aspetta la risposta (non si salva a metà)
      this.stepPending = true;
      this.emit({
        t: 'dialog', lines: st.end ?? [], choice: st.choice,
        onChoice: (id) => { this.flags[st.id === 's5_ottavio' ? 'ottavio' : 'ending'] = id; if (st.id === 's7_nucleo') this.ending = id; },
        done: next,
      });
      return;
    }
    // senza scelta: la storia avanza subito, il dialogo finale va in coda prima del successivo
    if (st.end) this.emit({ t: 'dialog', lines: st.end });
    next();
  }

  applyStepEffects(id: string) {
    switch (id) {
      case 's0_ambulanza':
        this.giveWeapon('pistol'); this.pd.ammo.leggere += 18; this.pd.mags.pistol = 12; this.pd.items.bende = (this.pd.items.bende ?? 0) + 2; this.pd.slot = 1;
        this.giveWeapon('pipe');
        break;
      case 's1_marta': {
        const a = this.actors.find((x) => x.kind === 'marta');
        const s = newSurvivor(this.rng, { name: 'Marta', look: ENEMIES.marta.look, unique: 'marta', perk: 'medicocampo', stats: { FOR: 3, PER: 6, RES: 5, CAR: 6, INT: 8, AGI: 4, SOR: 4 }, weapon: 'pistol', job: 'medico', bio: 'Infermiera del San Rocco. Ha visto arrivare l\'elicottero bianco.' });
        if (a) { a.dead = true; a.deadT = 99; }
        this.recruit(s);
        this.setSquad(s, true);
        break;
      }
      case 's2_consegna': {
        const s = newSurvivor(this.rng, { name: 'Ottavio', unique: 'ottavio', perk: 'ingegnere', traitor: true, stats: { FOR: 6, PER: 4, RES: 6, CAR: 3, INT: 7, AGI: 3, SOR: 3 }, job: 'meccanico', weapon: 'pipe', bio: 'Meccanico. Arrivato dalla statale. Gentile, forse troppo.' });
        s.look = { skin: '#c8946a', hair: '#4a3020', hairStyle: 'short', gear: 'cap', gearCol: '#3f5a7a', shirt: '#3f5a7a', pants: '#2e3a4a', beard: true, vest: '#5a4a30' };
        this.recruit(s, true);
        break;
      }
      case 's3_kira': {
        const a = this.actors.find((x) => x.kind === 'kira');
        if (a) { a.dead = true; a.deadT = 99; }
        const s = newSurvivor(this.rng, { name: 'Kira', look: ENEMIES.kira.look, unique: 'kira', perk: 'cecchino', stats: { FOR: 4, PER: 9, RES: 5, CAR: 3, INT: 5, AGI: 7, SOR: 5 }, weapon: 'sniper', job: 'guardia', bio: 'Ex vedetta della Base Orione. Tre settimane prigioniera dei Corvi.' });
        this.recruit(s);
        this.setSquad(s, true);
        break;
      }
      case 's4_documenti': break;
      case 's5_notte': {
        // spunta la radio nascosta in una casa del villaggio (o vicino all'officina)
        const plot = Object.entries(this.op.built).find(([, k]) => k === 'casa' || k === 'officina');
        const p = plot ? plotById(plot[0]) : null;
        const bx = p ? p.x + 1 : CORE.x + 3, by = p ? p.y + 1 : CORE.y + 3;
        for (let t = 0; t < 30; t++) { const x = bx + (t % 5), y = by + Math.floor(t / 5); if (!this.map.solid(0, x, y) && !this.map.propAt(0, x, y)) { this.map.addProp({ kind: 'radio', x, y, w: 1, h: 1, level: 0, bld: this.map.bldAt(x, y)?.id ?? -1, blocks: true, tag: 'radio_nascosta', label: 'Assi smosse' }); break; } }
        break;
      }
      case 's5_ottavio': {
        const s = this.op.survivors.find((x) => x.unique === 'ottavio');
        if (s) {
          if (this.flags.ottavio === 'esilia') { s.exiled = true; s.squad = false; this.removeSurvivorActor(s); this.op.survivors = this.op.survivors.filter((x) => x !== s); this.toast('Ottavio lascia l\'avamposto a testa bassa', 'warn'); }
          else { s.traitor = false; this.flags.moraleBonus = -5; this.flags.codici = true; this.toast('Ottavio ti consegna i codici di Aurora: gli agenti saranno più deboli', 'radio'); }
        }
        break;
      }
      case 's6_tessera': this.pd.keys.push('tessera'); break;
      case 's7_bunker': break;
      case 's7_nucleo': {
        this.flags.ending = this.ending || 'distruggi';
        const lines = ENDINGS[String(this.flags.ending)];
        const core = this.map.findTag('nucleo_eco'); if (core) core.state = 1;
        this.emit({ t: 'shake', v: 1 });
        this.fx('explosion', this.player.x, this.player.y - 30, this.player.level, { s: 2 });
        setTimeout(() => this.emit({ t: 'dialog', lines, done: () => { this.emit({ t: 'banner', title: 'FINE... o quasi', sub: this.flags.ending === 'distruggi' ? 'Il Canto tace. La città ribelle è libera.' : 'I morti ora seguono il tuo canto.' }); this.checkLevel(); } }), 400);
        break;
      }
    }
  }

  storyEvent(kind: string, target: string, actor?: Actor) {
    const st = this.currentStep();
    if (!st) return;
    if (kind === 'collect' || kind === 'level' || kind === 'recruit') { this.checkStepPassive(); return; }
    if (kind === 'interact' && st.kind === 'interact' && st.target === target) this.completeStep();
    else if (kind === 'talk' && st.kind === 'talk' && st.target === target) { void actor; this.completeStep(); }
    else if (kind === 'build' && st.kind === 'build' && st.target === target) { this.stepCount++; this.emit({ t: 'quest' }); if (this.stepCount >= (st.n ?? 1)) this.completeStep(); }
    else if (kind === 'village' && st.kind === 'village' && st.target === target) this.completeStep();
    else if (kind === 'kill' && st.kind === 'kill' && st.target === target) this.completeStep();
    else if (kind === 'survive' && st.kind === 'survive' && st.id === target) this.completeStep();
    else if (kind === 'craft' && st.kind === 'craft' && st.target === target) this.completeStep();
    else if (kind === 'multi' && st.kind === 'multi') { this.stepCount++; this.emit({ t: 'quest' }); if (this.stepCount >= (st.n ?? 1)) this.completeStep(); }
  }

  checkStepPassive() {
    const st = this.currentStep();
    if (!st) return;
    const p = this.player;
    if (st.kind === 'collect' && (this.available()[st.target as Res] ?? 0) >= (st.n ?? 1)) this.completeStep();
    else if (st.kind === 'recruit' && this.op.survivors.filter((s) => !s.exiled).length >= (st.n ?? 1)) this.completeStep();
    else if (st.kind === 'level' && this.op.level >= (st.n ?? 1)) this.completeStep();
    else if (st.kind === 'village' && this.hasVillage(st.target!)) this.completeStep();
    else if (st.kind === 'build' && st.target === 'letto' && this.map.props.some((pr) => pr.kind === 'bed' && pr.bld < 0)) this.completeStep();
    else if (st.kind === 'goto') {
      const m = this.marker();
      if (m && dist(m.x, m.y, p.x, p.y) < 110) this.completeStep();
    }
  }

  storyInteract(pr: Prop) {
    const tag = pr.tag!;
    if (tag === 'porta_bunker') {
      if (!this.pd.keys.includes('tessera')) { this.toast('Serve la tessera del comandante', 'key'); return; }
      if (!this.pd.keys.includes('disturbatore')) { this.toast('Dentro il Canto è assordante: serve il Disturbatore', 'key'); return; }
      pr.state = 1; pr.blocks = false;
      this.fx('explosion', (pr.x + 1) * TILE, pr.y * TILE, 0, { s: 0.8 });
      sfx('door');
    }
    if (tag.startsWith('ripetitore')) {
      pr.state = 1;
      this.explode((pr.x + 0.5) * TILE, pr.y * TILE, pr.level, 30, 10, this.player);
      this.storyEvent('multi', tag);
      return;
    }
    if (tag === 'cassa_aurora') { pr.opened = true; const b = this.map.bldAt(pr.x, pr.y); void b; this.map.removeProp(pr); this.pd.keys.push('cassa'); }
    if (tag === 'ambulanza') pr.state = 0;
    this.storyEvent('interact', tag);
  }

  /** Dove punta la freccia della missione. */
  marker(): { x: number; y: number; level: number; label?: string } | null {
    const st = this.currentStep();
    if (!st) return null;
    const m = this.map;
    const propPos = (tag: string) => { const pr = m.props.find((p) => p.tag === tag || (st.kind === 'multi' && p.tag?.startsWith(tag) && p.state === 0)); return pr ? { x: (pr.x + pr.w / 2) * TILE, y: (pr.y + pr.h / 2) * TILE, level: pr.level } : null; };
    switch (st.kind) {
      case 'interact': case 'multi': return propPos(st.target!);
      case 'goto': { const b = m.buildings.find((x) => x.tag === st.target); return b ? { x: (b.x + b.w / 2) * TILE, y: (b.y + b.h) * TILE, level: 0 } : null; }
      case 'talk': {
        const a = this.actors.find((x) => x.kind === st.target && !x.dead);
        if (a) return { x: a.x, y: a.y, level: a.level };
        if (st.target === 'ottavio') { const o = this.actors.find((x) => x.survivor?.unique === 'ottavio'); if (o) return { x: o.x, y: o.y, level: o.level }; }
        const sp = m.spawns.find((s) => s.kind === st.target);
        return sp ? { x: sp.x * TILE, y: sp.y * TILE, level: sp.level } : null;
      }
      case 'kill': {
        const a = this.actors.find((x) => x.kind === st.target && !x.dead);
        if (a) return { x: a.x, y: a.y, level: a.level };
        const sp = m.spawns.find((s) => s.kind === st.target);
        return sp ? { x: sp.x * TILE, y: sp.y * TILE, level: sp.level } : null;
      }
      case 'village': {
        const plot = PLOTS.find((p) => p.kinds.includes(st.target!) && !this.op.built[p.id]);
        return plot ? { x: (plot.x + plot.w / 2) * TILE, y: (plot.y + plot.h / 2) * TILE, level: 0 } : null;
      }
      case 'craft': return propPos('v_laboratorio');
      case 'build': case 'survive': return this.op.lit ? { x: CORE.x * TILE + 16, y: CORE.y * TILE + 16, level: 0 } : null;
      case 'collect': return null;
      case 'recruit': { const s = this.op.sos.find((x) => !x.done); return s ? { x: s.x * TILE, y: s.y * TILE, level: 0 } : null; }
      default: return null;
    }
  }

  stepProgress(): string {
    const st = this.currentStep();
    if (!st) return '';
    if (st.kind === 'collect') return ` (${Math.min(st.n ?? 0, this.available()[st.target as Res] ?? 0)}/${st.n})`;
    if (st.kind === 'build' || st.kind === 'multi') return ` (${this.stepCount}/${st.n})`;
    if (st.kind === 'recruit') return ` (${this.op.survivors.filter((s) => !s.exiled).length}/${st.n})`;
    if (st.kind === 'level') return ` (${this.op.level}/${st.n})`;
    return '';
  }

  refreshContracts() {
    const r = this.rng;
    const list: Contract[] = [];
    const kinds: [string, string, number][] = [['zombie', 'Elimina zombie', 12], ['corridore', 'Elimina corridori', 5], ['umano', 'Elimina predoni o mercenari', 4], ['gonfio', 'Elimina gonfi', 3]];
    const ress: Res[] = ['legno', 'rottami', 'metallo', 'stoffa', 'componenti', 'medicine'];
    for (let i = 0; i < 3; i++) {
      if (i < 2) {
        const [t, txt, n] = pick(r, kinds);
        const nn = n + Math.floor(this.day / 3);
        list.push({ id: 'c' + this.day + i, text: `${txt}: ${nn}`, kind: 'kill', target: t, n: nn, got: 0, reward: { bossoli: 20 + nn * 3, metallo: 2 } });
      } else {
        const res = pick(r, ress);
        const n = res === 'componenti' || res === 'medicine' ? 4 : 15;
        list.push({ id: 'c' + this.day + i, text: `Consegna ${n} ${res}`, kind: 'res', target: res, n, got: 0, reward: { bossoli: 30 + n * 2 } });
      }
    }
    this.op.contracts = list;
  }

  claimContract(i: number): string | null {
    const c = this.op.contracts[i];
    if (!c) return 'Nessun contratto';
    if (c.kind === 'res') { if (!this.pay({ [c.target]: c.n })) return 'Non hai abbastanza materiale'; }
    else if (c.got < c.n) return 'Non ancora completato';
    bagAdd(this.op.stock, c.reward);
    this.op.contracts.splice(i, 1);
    this.gainXp(30);
    sfx('coin');
    return null;
  }

  // ===================== SALVATAGGIO =====================
  save(): string {
    const m = this.map;
    const walls: number[] = [];
    for (let i = 0; i < m.wall.length; i++) if (PLAYER_WALLS.has(m.wall[i])) walls.push(i, m.wall[i], Math.round(m.wallHp[i]));
    const floors: number[] = [];
    for (let i = 0; i < m.ground.length; i++) if (m.ground[i] === G.WOOD && m.bldGrid[i] < 0 && this.baseGround[i] !== G.WOOD) floors.push(i);
    const pieces = m.props.filter((p) => p.bld < 0 && !p.tag && Object.values(PIECE_BY_ID).some((pc) => pc.prop?.kind === p.kind && pc.prop.label === p.label)).map((p) => [p.kind, p.x, p.y]);
    const opened = m.props.filter((p) => p.opened).map((p) => [p.level, p.x, p.y, p.regrow ?? 0]);
    const removed = this.removedTags();
    const states = m.props.filter((p) => p.tag && p.state).map((p) => [p.tag, p.state]);
    const data = {
      v: 1, day: this.day, hour: this.hour, step: this.step, stepCount: this.stepCount, flags: this.flags, ending: this.ending,
      pd: this.pd, op: this.op, px: this.player.x, py: this.player.y, plevel: this.player.level, php: this.player.hp,
      walls, floors, pieces, opened, removed, states, explored: rle(this.explored), spawnDeadDay: this.spawnDeadDay,
    };
    return JSON.stringify(data);
  }

  baseGround: Uint8Array = new Uint8Array(0);
  snapshotBase() { this.baseGround = this.map.ground.slice(); }

  removedTags(): string[] {
    const out: string[] = [];
    if (this.pd.keys.includes('cassa')) out.push('cassa_aurora');
    return out;
  }

  load(json: string) {
    const d = JSON.parse(json);
    this.day = d.day; this.hour = d.hour; this.lastHour = d.hour; this.step = d.step; this.stepCount = d.stepCount ?? 0; this.flags = d.flags ?? {}; this.ending = d.ending ?? '';
    this.pd = d.pd;
    this.op = d.op;
    this.op.raid = null;
    for (const s of this.op.sos) s.actor = 0;
    const m = this.map;
    // villaggio
    for (const [plot, kind] of Object.entries(this.op.built)) raiseVillage(m, plotById(plot), kind);
    plotSigns(m, new Set(Object.keys(this.op.built)));
    for (let i = 0; i < d.walls.length; i += 3) { m.wall[d.walls[i]] = d.walls[i + 1]; m.wallHp[d.walls[i]] = d.walls[i + 2]; }
    for (const i of d.floors) m.ground[i] = G.WOOD;
    for (const [kind, x, y] of d.pieces) {
      const pc = Object.values(PIECE_BY_ID).find((p) => p.prop?.kind === kind);
      if (pc?.prop) m.addProp({ kind, x, y, w: pc.prop.w, h: pc.prop.h, level: 0, bld: -1, blocks: pc.prop.blocks, label: pc.prop.label });
    }
    for (const [level, x, y, regrow] of d.opened) { const pr = m.propAt(level, x, y); if (pr) { pr.opened = true; pr.regrow = regrow; if (pr.node === 'albero') pr.state = 1; } }
    for (const t of d.removed ?? []) { const pr = m.findTag(t); if (pr) m.removeProp(pr); }
    for (const [tag, state] of d.states ?? []) { const pr = m.findTag(tag); if (pr) { pr.state = state; if (tag === 'porta_bunker' && state) pr.blocks = false; } }
    if (this.step > STEP_INDEX['s5_notte'] && this.step <= STEP_INDEX['s5_indizio'] && !m.findTag('radio_nascosta')) this.applyStepEffects('s5_notte');
    const f = m.findTag('falo'); if (f) f.state = this.op.lit ? 1 : 0;
    this.explored = unrle(d.explored, MAP_W * MAP_H);
    if (d.spawnDeadDay?.length === this.spawnDeadDay.length) this.spawnDeadDay = d.spawnDeadDay;
    this.makePlayer(d.px, d.py);
    this.player.level = d.plevel ?? 0;
    this.player.hp = d.php ?? this.player.maxHp;
    this.syncSurvivorActors();
    this.emit({ t: 'quest' });
  }
}

export interface Interaction {
  key: string;
  kind: string;
  label: string;
  x: number; y: number;
  dur: number;
  prop?: Prop;
  actor?: Actor;
  pickup?: Pickup;
  station?: string;
  shop?: string;
  reach?: number;
  sfx?: Sfx;
  fxKind?: string;
}

function storyLabel(tag: string) {
  const L: Record<string, string> = {
    ambulanza: 'Fruga nell\'ambulanza', radio_stazione: 'Ascolta la radio', cassa_aurora: 'Prendi la cassa', documento_eco: 'Leggi i documenti', tessera: 'Fruga la scrivania',
    registrazione: 'Ascolta il registratore', porta_bunker: 'Apri la porta blindata', nucleo_eco: 'Avvicinati al nucleo', radio_nascosta: 'Solleva le assi', v_radio: 'Consegna la cassa',
  };
  return tag.startsWith('ripetitore') ? 'Sabota il ripetitore' : L[tag] ?? 'Usa';
}

export function chapterName(c: number) { return ['Risveglio', 'Il primo fuoco', 'Voci nella radio', 'Il Re dei Corvi', 'Il Canto', 'La talpa', 'Progetto ECO', 'L\'ultima frequenza', 'La città ribelle'][c] ?? ''; }

function labelOf(k: Pickup) {
  if (k.kind === 'res') return k.key;
  if (k.kind === 'ammo') return k.key === 'leggere' ? '9mm' : k.key === 'cartucce' ? 'cartucce' : 'colpi fucile';
  if (k.kind === 'item') return CONSUMABLES[k.key]?.name.toLowerCase() ?? k.key;
  if (k.kind === 'weapon') return WEAPONS[k.key]?.name ?? k.key;
  return 'zaino';
}

function halfCost(c: Bag): Bag { const o: Bag = {}; for (const k of Object.keys(c) as Res[]) o[k] = Math.floor((c[k] ?? 0) / 2); return o; }
function hashStr(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

function rle(a: Uint8Array): number[] { const out: number[] = []; let cur = a[0], n = 0; for (let i = 0; i < a.length; i++) { if (a[i] === cur) n++; else { out.push(cur, n); cur = a[i]; n = 1; } } out.push(cur, n); return out; }
function unrle(r: number[] | undefined, len: number): Uint8Array { const a = new Uint8Array(len); if (!r) return a; let i = 0; for (let k = 0; k < r.length; k += 2) { a.fill(r[k], i, i + r[k + 1]); i += r[k + 1]; } return a; }

export type { Building };
