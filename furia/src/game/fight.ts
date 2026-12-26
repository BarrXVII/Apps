import { clamp, lerp, type V } from '../core/util';
import { CLIPS, STANCE, idle, lerpPose, sample, walk, type ClipId, type Pose } from '../anim/poses';
import { solve, type Joints } from '../anim/rig';
import { ABILITY, FINALI, FIGHTERS, SUPERS, SUPER_INTRO, defDi, supDi, type AbilityId, type Chi, type Elem, type FighterDef, type FighterId } from './fighters';
import { BMAX, BOSS, BX, TEMPI, type BossDef, type BossId, type BossS } from './boss';
import { MOVES, WEAPONS, type Move, type MoveId, type WeaponKind } from './moves';
import { WALL, arenaOf, type ArenaDef, type ArenaId } from './arenas';

/** Comandi di un fotogramma, un bit ciascuno: viaggiano in rete così come sono. */
export const IN = { L: 1, R: 2, U: 4, D: 8, P: 16, K: 32, G: 64, S: 128, X: 256, F: 512, A: 1024 } as const;

export type St =
  | 'entra' | 'idle' | 'walk' | 'crouch' | 'air' | 'dash' | 'back' | 'atk' | 'airatk' | 'cast' | 'guard' | 'gstun' | 'parry'
  | 'hit' | 'volo' | 'terra' | 'rialzo' | 'stord' | 'gelo' | 'tenuto' | 'sup' | 'vince' | 'perde' | 'ko'
  | 'grab' | 'prende' | 'furia' | 'barcolla';

export interface Fr {
  /** 2 è il gigante */
  i: 0 | 1 | 2;
  /** chi della squadra sta combattendo, e la vita di tutti (quella di chi è dentro sta in `hp`) */
  m: number; hps: number[];
  x: number; y: number; vx: number; vy: number; dir: 1 | -1;
  hp: number; en: number; gd: number;
  st: St; t: number; clip: ClipId; mv: MoveId | ''; ab: AbilityId | '';
  /** colpo già a segno: 0 no, 1 sì, 2 parato */
  ct: number; chain: number; jumps: number;
  stun: number; cb: number; cbT: number; jug: number; bnc: number;
  inv: number; arm: number; burn: number; poi: number; chill: number;
  gT: number; prev: number; bp: number; bk: number; bs: number; bx: number; bd: number; tapL: number; tapR: number;
  wk: WeaponKind | ''; wu: number;
  ph: number; rot: number; rv: number; down2: number;
  pose: Pose; from: Pose; bt: number; bn: number;
  best: number; dealt: number; parries: number; prese: number;
  /** attesa prima di un altro cambio o aiuto; furia: fotogrammi rimasti e chi l'ha già usata; vita di poco fa */
  aC: number; fuT: number; fuU: number; hs: number[];
}
export interface Ent {
  id: number; k: string; own: number; x: number; y: number; vx: number; vy: number; t: number; life: number;
  r: number; h: number; hits: number; rh: number; el: Elem; d: number; wk: WeaponKind | '';
  /** per chi entra ad aiutare: cosa sta facendo e da quanto */
  m: number; mt: number;
}
export interface Hit {
  dmg: number; w: 'l' | 'm' | 'h'; push: number; lift?: number; el?: Elem; low?: boolean; trip?: boolean; giu?: boolean; unb?: boolean;
  burn?: number; poi?: number; chill?: number; freeze?: number; shock?: number; melee?: boolean; ability?: boolean; big?: boolean; wall?: boolean;
}
export type Ev =
  | { t: 'hit'; x: number; y: number; w: 'l' | 'm' | 'h'; dir: number; el: Elem | ''; who: number; big: boolean; arma: boolean; dmg: number }
  | { t: 'block'; x: number; y: number; dir: number; who: number }
  | { t: 'parry'; x: number; y: number; who: number }
  | { t: 'break' | 'jump' | 'land' | 'dash' | 'step' | 'slam' | 'wall' | 'getup' | 'pick' | 'spezza' | 'freeze' | 'shatter' | 'armor'; x: number; y: number; who: number }
  | { t: 'whoosh'; x: number; y: number; who: number; w: 'l' | 'm' | 'h' }
  | { t: 'cast'; ab: AbilityId; n: number; x: number; y: number; x2: number; y2: number; who: number }
  | { t: 'ent'; k: string; what: 'via' | 'fine' | 'avviso' | 'colpo'; x: number; y: number; r: number; el: Elem }
  | { t: 'super' | 'superhit' | 'superend'; who: number; n: number; x: number; y: number }
  | { t: 'ko'; who: number; x: number; y: number; dir: number; pow: number }
  | { t: 'fase'; f: Phase; round: number; win: number }
  | { t: 'crowd'; x: number; y: number }
  | { t: 'grab' | 'lancio' | 'libero' | 'furia' | 'cambio' | 'crepa' | 'zona' | 'finisci' | 'rimbalzo'; who: number; x: number; y: number; dir: number }
  | { t: 'fuori'; who: number; x: number; y: number; dir: number; pow: number }
  | { t: 'fin'; who: number; n: number; x: number; y: number }
  | { t: 'bhit'; who: number; x: number; y: number; w: 'l' | 'm' | 'h'; dir: number; el: Elem | ''; dmg: number; crit: boolean }
  | { t: 'boss'; f: 'avviso' | 'urto' | 'spazza' | 'raggio' | 'crollo' | 'su'; x: number; y: number };
export type Phase = 'entra' | 'lotta' | 'ko' | 'fine';

export interface Mods { luna?: boolean; energia?: boolean; turbo?: boolean; testone?: boolean; mortale?: boolean }
export interface Opts {
  /** solo i nomi, oppure le squadre complete (uno o due per parte) */
  chars?: [FighterId, FighterId]; squadre?: [Chi[], Chi[]]; aiuti?: [Chi | null, Chi | null]; boss?: BossId;
  arena: ArenaId; seed: number;
  /** round da vincere */
  need: number; time: number; armi: boolean; trappole: boolean;
  mods: Mods; training?: boolean;
  /** vita iniziale del primo giocatore (sopravvivenza) e forza dell'avversario */
  hp0?: number; mul1?: number;
  /** false: l'ultimo colpo chiude subito, senza il momento del colpo finale */
  finali?: boolean;
}
export interface State {
  n: number; seed: number; phase: Phase; pt: number; round: number; wins: [number, number]; win: number;
  time: number; stop: number; f: [Fr, Fr]; e: Ent[]; eid: number; hz: number; wz: number;
  sup: { own: 0 | 1; t: number; bl: boolean; ox: number; vx: number } | null;
  /** colpo finale: prima si aspetta (t < 0), poi va in scena */
  fin: { own: 0 | 1; t: number; go: boolean; fx: number; fy: number; oy: number } | null;
  /** oltre la parete: zona, crepe a sinistra e a destra, passaggio in corso */
  zona: 0 | 1; muro: [number, number]; tr: { t: number; who: 0 | 1; lato: number } | null;
  b: Fr | null; bo: BossS | null;
}

const clone = <T>(v: T): T => {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(clone) as T;
  const o = {} as Record<string, unknown>;
  for (const k in v) o[k] = clone(v[k]);
  return o as T;
};
export const cloneState = (s: State) => clone(s);

const BUF = 9;
const HURT = new Set<St>(['hit', 'volo', 'stord', 'gelo', 'tenuto', 'gstun']);
/** prima della presa si può ancora scappare */
export const LIBERA = 15;
export const FURIA = 440, SOGLIA = 0.22, ATTESA = -200;
const NIENTE: ArenaDef['platforms'] = [];
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

export class Fight {
  s: State;
  ev: Ev[] = [];
  arena: ArenaDef;
  /** schede delle due squadre; la terza è il gigante */
  rose: FighterDef[][]; aiuti: (FighterDef | null)[]; boss: BossDef | null;
  constructor(public o: Opts) {
    this.arena = arenaOf(o.arena); this.boss = o.boss ? BOSS.find((b) => b.id === o.boss)! : null;
    const q = o.squadre ?? (o.chars!.map((id) => [{ id, sk: 0 }]) as [Chi[], Chi[]]);
    this.rose = q.map((l) => l.map(defDi)); this.aiuti = (o.aiuti ?? [null, null]).map((c) => (c ? defDi(c) : null));
    if (this.boss) this.rose[2] = [{ ...FIGHTERS[2], hp: this.boss.hp, name: this.boss.name, elem: this.boss.elem, blade: undefined }];
    this.s = {
      n: 0, seed: o.seed | 0 || 7, phase: 'entra', pt: 0, round: 1, wins: [0, 0], win: -1, time: o.time * 60, stop: 0,
      f: [this.make(0), this.make(1)], e: [], eid: 1, hz: 420, wz: 300, sup: null, fin: null, zona: 0, muro: [0, 0], tr: null, b: null, bo: null,
    };
    if (o.hp0 !== undefined) this.s.f[0].hp = o.hp0;
    this.prepara();
  }
  def(i: number): FighterDef { return i === 2 ? this.rose[2][0] : this.rose[i][this.s.f[i].m]; }
  /** le schede di chi sta combattendo adesso */
  get defs(): [FighterDef, FighterDef] { return [this.def(0), this.def(1)]; }
  get squadra() { return this.rose[0].length > 1; }
  /** contro chi combatte: l'altro, o il gigante */
  nem(i: number): Fr { return this.s.b ?? this.s.f[1 - i]; }
  /** tutto fermo per una messa in scena */
  get scena() { return !!this.s.sup || !!this.s.fin?.go || !!this.s.tr; }
  maxHp(i: number) { return this.def(i).hp; }
  /** vita di tutta la squadra, 0..1 */
  vita(i: number) { const f = this.s.f[i]; let a = 0, b = 0; this.rose[i].forEach((d, m) => { a += Math.max(0, m === f.m ? f.hp : f.hps[m]); b += d.hp; }); return a / b; }
  private make(i: 0 | 1 | 2): Fr {
    const d = this.rose[i][0], pose = { ...STANCE[d.style] }, boss = !!this.boss;
    return {
      i, m: 0, hps: this.rose[i].map((q) => q.hp), x: boss ? (i ? -170 : -330) : i ? 190 : -190, y: 0, vx: 0, vy: 0, dir: i && !boss ? -1 : 1, hp: d.hp, en: 25, gd: 100,
      st: 'entra', t: 0, clip: 'entra', mv: '', ab: '', ct: 0, chain: 0, jumps: 0, stun: 0, cb: 0, cbT: 0, jug: 0, bnc: 0,
      inv: 0, arm: 0, burn: 0, poi: 0, chill: 0, gT: 99, prev: 0, bp: 0, bk: 0, bs: 0, bx: 0, bd: 0, tapL: 0, tapR: 0,
      wk: d.blade ?? '', wu: 0, ph: 0, rot: 0, rv: 0, down2: 0, pose, from: pose, bt: 0, bn: 0, best: 0, dealt: 0, parries: 0, prese: 0,
      aC: 0, fuT: 0, fuU: 0, hs: [d.hp, d.hp, d.hp, d.hp],
    };
  }
  /** inizio round o zona nuova: oggetti al loro posto, gigante in piedi */
  private prepara() {
    const s = this.s; s.e = [];
    if (this.boss) { if (!s.b) { s.b = this.make(2); s.b.x = BX - 90; s.b.dir = -1; s.b.st = 'idle'; s.bo = { st: 'attesa', t: 0, hx: BX - 190, hy: -240, ox: BX + 130, oy: -230, kx: BX - 20, ky: -430, tx: 0, eq: 100, n: 0, bis: 0, hits: 0 }; } return; }
    if (!this.o.armi) return;
    const L = s.zona ? [[-300, 'cassa'], [330, 'cassa'], [-470, 'palo']] : [[-470, 'cassa'], [480, 'cassa'], [this.arena.platforms.length ? 200 : 320, 'palo']];
    for (const [x, k] of L as [number, WeaponKind][]) this.oggetto(x, 0, k);
  }
  private oggetto(x: number, y: number, k: WeaponKind) { const e = this.spawn('ogg', -1, x, y, 0, y < 0 ? 2 : 0, 1e6, 26, 60, 'oro'); e.wk = k; }
  rnd() {
    this.s.seed = (Math.imul(this.s.seed, 1103515245) + 12345) & 0x7fffffff;
    return (this.s.seed >>> 8) / 0x800000;
  }
  /** quanto corre il tempo: rallenta sul KO, accelera col modificatore Turbo */
  get rate() {
    const s = this.s, turbo = this.o.mods.turbo ? 1.15 : 0.9;
    if (s.phase === 'ko' && s.pt < 34) return 0.28;
    return turbo;
  }
  joints(f: Fr): Joints { return solve(f.pose, this.def(f.i).build); }
  height(f: Fr) {
    if (f.i === 2) return f.y < 0 ? 120 : this.s.bo!.st === 'crollo' || this.s.b!.x < BX - 100 ? 190 : 470;
    const b = this.def(f.i).build, full = b.leg * 0.9 + b.torso + b.head * 2;
    if (f.st === 'terra') return 34;
    if (f.st === 'crouch' || f.mv === 'sweep' || f.mv === 'slide' || (f.st === 'guard' && f.down2)) return full * 0.64;
    return full;
  }
  tip(f: Fr, limb: Move['limb'], j = this.joints(f)): V {
    let p: V = limb === 'arma' ? j.haN : j[limb];
    if (limb === 'arma') {
      const l = f.wk ? WEAPONS[f.wk].len : 20, a = (f.pose.wp * Math.PI) / 180;
      p = { x: p.x + Math.sin(a) * l, y: p.y + Math.cos(a) * l };
    }
    return { x: f.x + p.x * f.dir, y: f.y + p.y };
  }

  set(f: Fr, st: St, clip: ClipId | '' = '', blend = 5) {
    f.st = st; f.t = 0; f.from = { ...f.pose, yaw: wrap(f.pose.yaw), rot: wrap(f.pose.rot) }; f.bt = 0; f.bn = blend;
    if (clip) f.clip = clip;
    if (st !== 'atk' && st !== 'airatk') { f.mv = ''; }
    if (st !== 'cast') f.ab = '';
    if (st !== 'volo') f.rot = 0;
    if (f.wk === 'cassa' && (st === 'volo' || st === 'ko' || st === 'gelo')) { f.wk = this.mia(f); this.ev.push({ t: 'spezza', x: f.x, y: f.y - 140, who: f.i }); }
  }

  /** l'arma che è sua dalla nascita */
  private mia(f: Fr): WeaponKind | '' { return this.def(f.i).blade ?? ''; }

  // ---------------------------------------------------------------- passo
  step(a: number, b: number): Ev[] {
    const s = this.s, [f, g] = s.f;
    this.ev = [];
    s.n++;
    this.read(f, a); this.read(g, b);
    if (s.stop > 0) { s.stop--; return this.ev; }
    if (s.sup && s.sup.t < 0) {
      // primo piano della suprema: tutto fermo tranne chi la lancia
      s.sup.t++;
      const u = s.f[s.sup.own];
      u.t++; this.pose(u);
      return this.ev;
    }
    if (s.tr) { this.passaggio(); return this.ev; }
    s.pt++;
    if (s.phase === 'entra' && s.pt >= (s.round === 1 ? 150 : 84)) this.phase('lotta');
    if (s.bo) this.gigante();
    if (s.sup) this.tickSuper();
    if (s.fin) this.tickFin();
    this.tick(f, this.nem(0)); this.tick(g, this.nem(1));
    if (s.tr) return this.ev;
    this.ents();
    this.bodies(f, g);
    for (const q of s.f) q.x = clamp(q.x, -WALL + 26, WALL - 26);
    this.pose(f); this.pose(g);
    this.contacts(f, this.nem(0)); this.contacts(g, this.nem(1));
    if (s.phase === 'lotta') {
      if (!s.sup && !s.fin) {
        if (!this.o.training) s.time--;
        this.world();
        if (s.time <= 0) this.timeout();
      }
    } else if (s.phase === 'ko') this.afterKo();
    if (this.o.training) for (const q of s.f) if (!HURT.has(q.st) && s.phase === 'lotta') { q.hp = Math.min(this.maxHp(q.i), q.hp + 12); if (!s.sup) q.en = Math.min(100, q.en + 1); q.fuU = 0; }
    if (this.o.mods.energia && !s.sup) for (const q of s.f) q.en = Math.min(100, q.en + 0.35);
    return this.ev;
  }
  private phase(p: Phase) {
    this.s.phase = p; this.s.pt = 0;
    this.ev.push({ t: 'fase', f: p, round: this.s.round, win: this.s.win });
    if (p === 'lotta') for (const f of this.s.f) this.set(f, 'idle', '', 8);
  }
  private read(f: Fr, n: number) {
    const e = n & ~f.prev;
    const dec = (v: number) => (v > 0 ? v - 1 : 0);
    f.bp = e & IN.P ? BUF : dec(f.bp); f.bk = e & IN.K ? BUF : dec(f.bk); f.bs = e & IN.S ? BUF : dec(f.bs);
    f.aC = dec(f.aC); f.bx = e & IN.X ? BUF : this.s.fin && !this.s.fin.go && this.s.fin.own === f.i && f.bx > 0 ? f.bx : dec(f.bx); f.bd = e & IN.F ? BUF : dec(f.bd);
    // doppio tocco avanti o indietro: scatto
    f.tapL = dec(f.tapL); f.tapR = dec(f.tapR);
    if (e & IN.L) { if (f.tapL) f.bd = -BUF; f.tapL = 14; }
    if (e & IN.R) { if (f.tapR) f.bd = BUF; f.tapR = 14; }
    if (f.bd < 0) f.bd++;
    f.gT = n & IN.G ? Math.min(99, e & IN.G ? 0 : f.gT + 1) : 99;
    f.prev = n;
  }

  // ---------------------------------------------------------------- personaggio
  private tick(f: Fr, o: Fr) {
    const s = this.s, fermi = s.phase !== 'lotta' || this.scena || (!!s.fin && s.fin.own !== f.i), n = fermi ? 0 : f.prev, live = !fermi;
    const d = this.def(f.i), sprint = f.fuT > 0 ? 1.16 : 1;
    f.t++; f.bt++;
    if (f.fuT > 0 && live) { f.fuT--; f.en = Math.min(100, f.en + 0.14); }
    if (s.n % 45 === 0) { f.hs.push(f.hp); f.hs.shift(); }
    if (f.inv > 0) f.inv--;
    if (f.arm > 0) f.arm--;
    if (f.chill > 0) f.chill--;
    if (f.cbT > 0 && --f.cbT === 0) { f.cb = 0; f.jug = 0; }
    if (HURT.has(f.st)) f.cbT = 14;
    if (live && f.hp > 1) {
      if (f.burn > 0 && --f.burn % 10 === 0) f.hp = Math.max(1, f.hp - 3);
      if (f.poi > 0 && --f.poi % 10 === 0) f.hp = Math.max(1, f.hp - 4);
    }
    if (f.st !== 'guard' && f.st !== 'gstun' && f.gd < 100) f.gd = Math.min(100, f.gd + 0.25);
    const slow = (f.chill > 0 ? 0.6 : 1) * sprint;
    const ground = this.onGround(f);
    const L = !!(n & IN.L), R = !!(n & IN.R), D = !!(n & IN.D), G = !!(n & IN.G);
    const mx = (R ? 1 : 0) - (L ? 1 : 0);
    let fr = this.arena.fr;

    switch (f.st) {
      case 'idle': case 'walk': case 'crouch': case 'guard': {
        if (!live) { if (f.st !== 'idle') this.set(f, 'idle'); break; }
        if (!ground) { this.set(f, 'air', 'caduta'); break; }
        if (o.st !== 'ko') f.dir = o.x >= f.x ? 1 : -1;
        this.pickup(f);
        if (this.scatena(f)) break;
        if (this.special(f, o, D)) break;
        if (this.chiama(f)) break;
        if (this.dash(f, mx)) break;
        if (G && f.bp > 0 && f.wk !== 'cassa') { f.bp = 0; this.set(f, 'grab', 'afferra', 3); f.ct = 0; f.chain = 0; break; }
        if (f.bp > 0 && this.prendi(f, o)) break;
        if (this.attack(f, o, D, false)) break;
        if (n & IN.U && f.st !== 'guard') { this.jump(f, mx); break; }
        if (G) {
          f.down2 = D ? 1 : 0;
          if (f.st !== 'guard') this.set(f, 'guard', D ? 'parataBassa' : 'parata', 4);
          else { const c = D ? 'parataBassa' : 'parata'; if (f.clip !== c) { const g = f.gT; this.set(f, 'guard', c, 5); f.gT = g; } }
          break;
        }
        if (D) {
          // giù due volte: si scende dalla pedana
          if (f.y < 0 && f.st !== 'crouch' && f.t > 2 && this.platUnder(f)) { f.y += 6; f.vy = 2; this.set(f, 'air', 'caduta'); break; }
          if (f.st !== 'crouch') this.set(f, 'crouch', 'accucciato', 6);
          break;
        }
        if (mx) {
          const back = mx !== f.dir, sp = d.speed * (back ? 0.72 : 1) * slow;
          if (f.st !== 'walk') this.set(f, 'walk', '', 6);
          const k = fr > 0.9 ? 0.07 : 0.35;
          f.vx = lerp(f.vx, mx * sp, k);
          fr = 1;
          const pp = f.ph;
          f.ph = (f.ph + Math.abs(f.vx) / (d.build.leg * 1.5)) % 1;
          if (Math.floor(pp * 2) !== Math.floor(f.ph * 2)) this.ev.push({ t: 'step', x: f.x, y: f.y, who: f.i });
        } else if (f.st !== 'idle') this.set(f, 'idle', '', 8);
        break;
      }
      case 'air': {
        if (f.vy > 0 && f.clip === 'stacco') { const t = f.t; this.set(f, 'air', 'caduta', 10); f.t = t > 90 ? 90 : 0; }
        if (live) {
          f.vx = clamp(f.vx + mx * 0.35 * slow, -d.speed * 1.25, d.speed * 1.25);
          // sulla parete si rimbalza
          if (n & IN.U && !(f.down2 & 4) && Math.abs(f.x) > WALL - 44 && mx === Math.sign(f.x) && !this.boss) { const l = Math.sign(f.x); f.vy = -d.jump * 0.98; f.vx = -l * d.speed * 1.9; f.jumps = 1; f.down2 |= 4; f.dir = -l as 1 | -1; this.set(f, 'air', 'capriola', 3); this.ev.push({ t: 'rimbalzo', who: f.i, x: f.x + l * 20, y: f.y - 60, dir: -l }); break; }
          if (n & IN.U && f.vy > -4 && f.jumps < 2 && f.t > 8 && !(f.down2 & 4)) { f.jumps = 2; f.vy = -d.jump * 0.82; f.vx = mx * d.speed; this.set(f, 'air', 'capriola', 4); this.ev.push({ t: 'jump', x: f.x, y: f.y, who: f.i }); break; }
          f.down2 = n & IN.U ? f.down2 | 4 : f.down2 & ~4;
          if (this.special(f, o, D)) break;
          if (this.attack(f, o, D, true)) break;
        }
        break;
      }
      case 'dash': {
        f.vx = f.dir * d.speed * (f.t < 12 ? 2.7 : 1.4) * slow; fr = 1;
        if (live && f.t > 3) { if (this.special(f, o, D) || this.attack(f, o, D, false, true)) break; if (n & IN.U) { this.jump(f, f.dir); break; } }
        if (f.t >= 17) this.set(f, 'idle', '', 8);
        break;
      }
      case 'back': {
        if (f.t < 10) f.vx = -f.dir * d.speed * 2.3 * slow;
        if (f.t >= 19) this.set(f, 'idle', '', 6);
        break;
      }
      case 'atk': case 'airatk': {
        const m = MOVES[f.mv as MoveId] as Move, len = CLIPS[m.clip].len, air = f.st === 'airatk';
        if (!air) {
          const dist = Math.abs(o.x - f.x) - 62;
          if (m.step && f.t >= 2 && f.t <= m.a[0] + 1) f.vx = f.dir * m.step * clamp(dist / 40, 0.12, 1) * slow;
          else if (f.t > m.a[0]) f.vx *= 0.8;
          if (f.t === m.a[0] - 3) this.ev.push({ t: 'whoosh', x: f.x, y: f.y - 110, who: f.i, w: m.w });
          // a segno (o parato): si concatena
          if (live && f.ct && f.t > m.a[0] + 3) {
            if (this.special(f, o, D)) break;
            if (this.chiama(f)) break;
            if (f.chain < 3 && this.attack(f, o, D, false)) break;
            if (f.ct === 1 && f.mv === 'uppercut' && n & IN.U) { this.jump(f, f.dir); break; }
          }
          if (f.t >= len - 5) { f.chain = 0; this.set(f, 'idle', '', 9); }
        } else {
          if (f.t === m.a[0] - 3) this.ev.push({ t: 'whoosh', x: f.x, y: f.y - 110, who: f.i, w: m.w });
          if (f.t >= len) this.set(f, 'air', 'caduta', 6);
        }
        break;
      }
      case 'cast': this.cast(f, o); fr = 0.82; break;
      case 'grab': {
        if (f.t < 10) f.vx = f.dir * 4.4 * slow;
        const dx = (o.x - f.x) * f.dir;
        if (live && f.t >= 8 && f.t <= 13 && o.i !== 2 && dx > -20 && dx < 112 && Math.abs(o.y - f.y) < 40 && this.onGround(o) && o.inv <= 0 && o.hp > 0 && !['terra', 'rialzo', 'hit', 'volo', 'stord', 'gelo', 'tenuto', 'grab', 'prende', 'sup', 'ko', 'barcolla', 'furia'].includes(o.st)) {
          o.dir = -f.dir as 1 | -1; o.bp = 0; o.chain = 0; this.set(o, 'tenuto', 'tenuto', 6); o.stun = 999; o.vx = o.vy = 0; f.vx = 0; f.prese++;
          this.set(f, 'prende', 'afferra', 0); f.ct = 0; this.ev.push({ t: 'grab', who: f.i, x: o.x, y: o.y - 100, dir: f.dir }); break;
        }
        if (f.t >= 38) this.set(f, 'idle', '', 8);
        break;
      }
      case 'prende': this.lancia(f, o); fr = 0.7; break;
      case 'furia': if (f.t === 18) { this.ev.push({ t: 'furia', who: f.i, x: f.x, y: f.y, dir: f.dir }); if (o.i !== 2 && Math.abs(o.x - f.x) < 190 && !this.scena) this.hit(f, o, { dmg: 10, w: 'm', push: 13, lift: 4, ability: true, el: d.elem }, o.x, o.y - 90); } if (f.t >= 38) this.set(f, 'idle', '', 8); break;
      case 'ko': if (live && this.rose[f.i].length > 1 && f.t >= 84) { const m = f.hps.findIndex((h, q) => q !== f.m && h > 0); if (m >= 0) this.entraIn(f, o, m); } break;
      case 'parry': if (f.t >= 14) this.set(f, 'idle', '', 6); break;
      case 'gstun': fr = 0.88; if (f.t >= f.stun) { this.set(f, live && G ? 'guard' : 'idle', live && G ? 'parata' : '', 5); } break;
      case 'hit': fr = 0.86; if (f.t >= f.stun) this.set(f, 'idle', '', 8); break;
      case 'volo': {
        f.rot += f.rv;
        break;
      }
      case 'terra': if (f.t >= (n & (IN.U | IN.G) ? 12 : 30)) { this.set(f, 'rialzo', f.clip === 'terraGiu' ? 'rialzoGiu' : 'rialzo', 4); f.inv = 40; this.ev.push({ t: 'getup', x: f.x, y: f.y, who: f.i }); } break;
      case 'rialzo': if (f.t >= 30) this.set(f, 'idle', '', 6); break;
      case 'stord': if (f.t >= f.stun) this.set(f, 'idle', '', 10); break;
      case 'gelo': if (f.t >= f.stun) { this.ev.push({ t: 'shatter', x: f.x, y: f.y - 90, who: f.i }); this.set(f, 'idle', '', 8); } break;
      case 'tenuto':
        if (this.scena || f.stun >= 900) break;
        f.vx *= 0.92; if (f.y > -120) f.vy = -1.3; else f.vy = Math.sin(f.t * 0.12) * 0.4;
        if (f.t >= f.stun) { this.launch(f, 0, 2); }
        break;
      default: break;
    }

    // moto
    const held = f.st === 'tenuto' || f.st === 'sup';
    const grav = this.arena.g * (this.o.mods.luna ? 0.62 : 1);
    if (held) { f.x += f.vx; f.y = Math.min(0, f.y + f.vy); }
    else {
      const air = !this.onGround(f) || f.vy < 0;
      if (air && !(f.st === 'cast' && f.vy === 0 && f.ab === 'fulmineo')) f.vy += grav * (f.st === 'volo' ? 0.94 : 1);
      f.x += f.vx;
      const oy = f.y;
      f.y += f.vy;
      if (f.vy >= 0) {
        const fl = this.floorAt(f.x, oy);
        if (f.y >= fl) { const v = f.vy; f.y = fl; if (!(air && this.land(f, v))) f.vy = 0; }
      }
      if (this.onGround(f) && f.st !== 'volo') f.vx *= fr;
      else if (f.st === 'volo') f.vx *= 0.992;
    }
    if (this.boss && f.x > BMAX) { f.x = BMAX; f.vx = Math.min(0, f.vx); }
    if (f.st === 'volo' && Math.abs(f.vx) > 4) for (const e of s.e) if (e.k === 'ogg' && e.wk === 'cassa' && e.y > -10 && f.y > -70 && Math.abs(e.x - f.x) < 36) { e.life = 0; f.vx *= 0.5; f.hp = f.hp > 0 ? Math.max(1, f.hp - 18) : f.hp; this.ev.push({ t: 'spezza', x: e.x, y: -40, who: f.i }); }
    if (Math.abs(f.x) > WALL - 26) {
      const side = Math.sign(f.x);
      f.x = side * (WALL - 26);
      if (f.st === 'volo' && Math.abs(f.vx) > 8.5 && f.bnc < 3) {
        // contro il muro: rimbalza e resta attaccabile
        f.vx = -side * 4.2; f.vy = Math.min(f.vy, -7.4); f.rv *= -0.7; f.bnc = 3; s.stop = 6;
        if (f.hp > 0) f.hp = Math.max(1, f.hp - 24);
        this.ev.push({ t: 'wall', x: f.x + side * 24, y: f.y - 80, who: f.i });
        // la parete si crepa, poi cede: si finisce nella zona accanto
        const q = side < 0 ? 0 : 1;
        if (!s.zona && !this.boss && !this.o.training && !s.fin && s.phase === 'lotta' && f.hp > 0) { if (s.muro[q]) { s.tr = { t: 0, who: f.i as 0 | 1, lato: side }; f.vx = side * 13; f.vy = -4; } else { s.muro[q] = 1; this.ev.push({ t: 'crepa', who: f.i, x: side * WALL, y: f.y - 80, dir: side }); } }
      } else if (f.st !== 'volo') f.vx = 0;
    }
  }
  get pedane() { return this.s.zona || this.boss ? NIENTE : this.arena.platforms; }
  floorAt(x: number, y: number) {
    let fl = 0;
    for (const p of this.pedane) if (Math.abs(x - p.x) < p.w / 2 + 8 && y <= p.y + 1 && p.y < fl) fl = p.y;
    return fl;
  }
  private platUnder(f: Fr) { return this.pedane.some((p) => Math.abs(f.x - p.x) < p.w / 2 + 8 && Math.abs(f.y - p.y) < 2); }
  onGround(f: Fr) { return f.vy >= 0 && f.y >= this.floorAt(f.x, f.y) - 0.01; }
  /** true se rimbalza e resta in aria */
  private land(f: Fr, v: number): boolean {
    f.jumps = 0;
    if (f.st === 'volo') {
      if (v > 8 && f.bnc !== 1 && f.bnc !== 4) {
        f.vy = -v * 0.36; f.y -= 0.1; f.vx *= 0.7; f.bnc = f.bnc === 3 ? 4 : 1;
        this.ev.push({ t: 'slam', x: f.x, y: f.y, who: f.i });
        return true;
      }
      if (f.hp <= 0 || f.st !== 'volo') return false;
      this.set(f, 'terra', f.clip === 'voloGiu' ? 'terraGiu' : f.clip === 'voloSu' ? 'terra' : 'terraFianco', 5); f.inv = 90;
      this.ev.push({ t: 'land', x: f.x, y: f.y, who: f.i });
    } else if (f.st === 'air' || f.st === 'airatk') { this.set(f, 'idle', '', 7); this.ev.push({ t: 'land', x: f.x, y: f.y, who: f.i }); }
    else if (f.st === 'cast' && (f.ab === 'fenice')) this.set(f, 'idle', '', 9);
    return false;
  }
  private jump(f: Fr, mx: number) {
    f.vy = -this.def(f.i).jump * (f.chill ? 0.85 : 1); f.vx = mx * this.def(f.i).speed * 1.05; f.jumps = 1; f.down2 = 4; f.chain = 0; f.y -= 0.1;
    this.set(f, 'air', 'stacco', 3);
    this.ev.push({ t: 'jump', x: f.x, y: f.y, who: f.i });
  }
  private dash(f: Fr, mx: number) {
    if (!f.bd) return false;
    const dir = f.bd < 0 ? -1 : mx || f.dir; f.bd = 0;
    this.set(f, dir === f.dir ? 'dash' : 'back', dir === f.dir ? 'scatto' : 'balzo', 3);
    if (dir !== f.dir) f.inv = Math.max(f.inv, 7);
    this.ev.push({ t: 'dash', x: f.x, y: f.y, who: f.i });
    return true;
  }
  private attack(f: Fr, o: Fr, D: boolean, air: boolean, run = false) {
    const p = f.bp > 0, k = f.bk > 0;
    if (!p && !k) return false;
    if (p && f.wk === 'cassa') { f.bp = f.bk = 0; f.chain = 0; this.set(f, 'cast', 'scaglia', 4); f.ab = 'getta'; f.ct = 0; f.dir = o.x >= f.x ? 1 : -1; return true; }
    const d = this.def(f.i), arma = f.wk && f.wk !== 'cassa' && !(f.wk === d.blade && d.creato) ? f.wk : '';
    let m: MoveId;
    if (air) m = p ? 'airpunch' : 'airkick';
    else if (run) m = arma && p ? 'mulinello' : p ? d.rp : d.rk;
    else if (D && f.chain !== 2) m = p ? (arma ? 'risalita' : d.dp) : d.dk;
    else {
      const c = Math.min(2, f.chain);
      m = p ? (arma ? (['fendente', 'risalita', 'mulinello'] as MoveId[])[c] : d.p[c]) : d.k[c];
    }
    const c = air ? f.chain : D || run ? 3 : f.chain + 1;
    if (!air) f.dir = o.x >= f.x ? 1 : -1;
    f.bp = f.bk = 0;
    this.set(f, air ? 'airatk' : 'atk', MOVES[m].clip, 3);
    f.mv = m; f.ct = 0; f.chain = c;
    return true;
  }
  private special(f: Fr, o: Fr, D: boolean): boolean {
    const s = this.s, d = this.def(f.i);
    if (s.fin && !s.fin.go) {
      if ((f.bx > 0 || f.bs > 0) && this.onGround(f) && s.fin.t > ATTESA + 20) { f.bx = f.bs = 0; f.vx = 0; f.chain = 0; f.dir = o.x >= f.x ? 1 : -1; Object.assign(s.fin, { go: true, t: 0, fx: f.x, fy: 0, oy: 0 }); f.inv = o.inv = 999; s.e = s.e.filter((e) => e.own < 0); this.set(f, 'sup', 'carica', 5); this.ev.push({ t: 'fin', who: f.i, n: -1, x: f.x, y: f.y }); return true; }
      f.bs = 0; return false;
    }
    if (f.bx > 0 && f.en >= 100 && !s.sup && s.phase === 'lotta' && o.hp > 0 && this.onGround(f)) {
      f.bx = 0; f.en = 0; f.vx = 0; f.chain = 0;
      f.dir = o.x >= f.x ? 1 : -1;
      this.set(f, 'sup', 'carica', 5);
      const bl = o.st === 'guard' || (o.st === 'gstun');
      s.sup = { own: f.i as 0 | 1, t: -SUPER_INTRO, bl, ox: o.x, vx: f.x };
      f.inv = 999;
      this.ev.push({ t: 'super', who: f.i, n: 0, x: f.x, y: f.y });
      return true;
    }
    if (f.bs <= 0) return false;
    const ab = D ? d.s2 : d.s1, a = ABILITY[ab];
    if (f.en < a.cost) { f.bs = 0; return false; }
    const air = !this.onGround(f);
    if (air && !['kunai', 'lance', 'fulmineo', 'passo', 'scarica', 'mezzaluna', 'meteore', 'falco', 'sfera', 'scia', 'miraggio', 'pestata', 'rallenta'].includes(ab)) return false;
    f.bs = 0; f.en -= a.cost; f.chain = 0;
    f.dir = o.x >= f.x ? 1 : -1;
    this.set(f, 'cast', a.clip, 4);
    f.ab = ab; f.ct = 0;
    if (air) f.vy = Math.min(f.vy, -2);
    this.ev.push({ t: 'cast', ab, n: 0, x: f.x, y: f.y, x2: o.x, y2: o.y, who: f.i });
    return true;
  }
  private spawn(k: string, own: number, x: number, y: number, vx: number, vy: number, life: number, r: number, h: number, el: Elem, d = 0): Ent {
    const e: Ent = { id: this.s.eid++, k, own, x, y, vx, vy, t: 0, life, r, h, hits: 0, rh: 0, el, d, wk: '', m: 0, mt: 0 };
    this.s.e.push(e);
    this.ev.push({ t: 'ent', k, what: 'via', x, y, r, el });
    return e;
  }

  // ---------------------------------------------------------------- abilità
  private cast(f: Fr, o: Fr) {
    const t = f.t, d = this.def(f.i), ab = f.ab as AbilityId, el = d.elem, dir = f.dir;
    const say = (n: number, x = f.x, y = f.y, x2 = o.x, y2 = o.y) => this.ev.push({ t: 'cast', ab, n, x, y, x2, y2, who: f.i });
    const dx = (o.x - f.x) * dir, ady = Math.abs(o.y - f.y);
    const body = (r: number, h: Hit) => { if (!f.ct && dx > -30 && dx < r + 20 && ady < 120) { const q = this.hit(f, o, { ability: true, el, ...h }, o.x - dir * 14, o.y - 100); if (q) f.ct = q; } };
    let len = CLIPS[ABILITY[ab].clip].len - 6;
    switch (ab) {
      case 'pugnodrago':
        if (t === 21) say(1);
        if (t >= 21 && t < 35) { f.vx = f.ct ? f.vx * 0.7 : dir * 18; body(92, { dmg: 118, w: 'h', push: 15, lift: 6.5, burn: 90, big: true, wall: true }); }
        break;
      case 'fenice':
        if (t === 4) f.inv = 12;
        if (t === 12) { f.vy = -14.5; f.vx = dir * 5; f.y -= 0.1; say(1); }
        if (t >= 11 && t < 26) body(86, { dmg: 98, w: 'h', push: 5, lift: 15, burn: 70, big: true });
        len = 80;
        break;
      case 'passo':
        if (t === 9) { f.inv = 16; say(1); }
        if (t === 13) { f.x = clamp(o.x + dir * 66, -WALL + 30, WALL - 30); f.y = o.y; f.vy = 0; f.dir = (o.x >= f.x ? 1 : -1); say(2); }
        if (t > 13 && t < 22) f.vy = 0;
        if (t >= 23 && t < 29) { const q = (o.x - f.x) * f.dir; if (!f.ct && q > -30 && q < 105 && ady < 120) f.ct = this.hit(f, o, { dmg: 92, w: 'h', push: 8, lift: 7, el, ability: true, big: true }, o.x, o.y - 100); }
        break;
      case 'kunai':
        if (t === 20) for (const v of [-2.6, 0, 2.6]) { const e = this.spawn('kunai', f.i, f.x + dir * 50, f.y - 118, dir * 15, v + clamp((o.y - f.y) / 40, -4, 4), 70, 12, 16, el, 34); e.d = 34; }
        break;
      case 'spaccaterra':
        if (t === 24) { say(1, f.x + dir * 60, f.y); this.spawn('roccia', f.i, f.x + dir * 90, 0, dir * 9.5, 0, 62, 40, 100, el, 104); }
        if (t >= 22 && t < 28) body(100, { dmg: 40, w: 'h', push: 4, lift: 9 });
        break;
      case 'pietra': len = 46; if (t === 34) { f.arm = 260; say(1); } break;
      case 'lance':
        if (t === 20 || t === 28 || t === 36) { const l = t === 36; this.spawn(l ? 'lanciona' : 'lancia', f.i, f.x + dir * 40, f.y - 150 + (t - 20) * 3, dir * 17, clamp((o.y - f.y) / 40, -4, 4) + 1.2, 70, 14, 18, el, l ? 40 : 30); }
        len = 50; break;
      case 'fiore': if (t === 24) this.spawn('fiore', f.i, clamp(f.x + dir * clamp(dx, 70, 210), -WALL + 40, WALL - 40), 0, 0, 0, 480, 44, 60, el, 60); break;
      case 'scarica':
        if (t === 20) {
          const ok = dx > 0 && dx < 560 && ady < 110;
          say(1, f.x + dir * 66, f.y - 126, ok ? o.x : f.x + dir * 560, ok ? o.y - 110 : f.y - 126);
          if (ok) f.ct = this.hit(f, o, { dmg: 84, w: 'm', push: 5, shock: 38, el, ability: true, big: true }, o.x, o.y - 110);
        }
        break;
      case 'fulmineo':
        if (t === 9) { say(1); f.inv = 14; }
        if (t >= 10 && t < 19) {
          f.vx = dir * 44; f.vy = 0;
          if (!f.ct && dx < 44 && ady < 130) f.ct = this.hit(f, o, { dmg: 88, w: 'h', push: 3, lift: 8.6, shock: 0, el, ability: true, big: true }, o.x, o.y - 100);
        }
        if (t === 19) { f.vx = dir * 5; say(2); f.dir = o.x >= f.x ? 1 : -1; }
        len = 34; break;
      case 'tornado': if (t === 22) this.spawn('tornado', f.i, f.x + dir * 80, f.y, dir * 5.2, 0, 120, 44, 210, el, 17); break;
      case 'mantra':
        len = 42;
        if (t === 16) {
          say(1);
          for (const e of this.s.e) if (e.own === o.i && Math.abs(e.x - f.x) < 230 && this.isProj(e)) { e.own = f.i; e.vx *= -1.15; e.vy *= 0.4; }
        }
        if (t >= 16 && t < 22 && !f.ct && Math.abs(o.x - f.x) < 165 && ady < 170) f.ct = this.hit(f, o, { dmg: 74, w: 'h', push: 15, lift: 7, el, ability: true, big: true, wall: true }, o.x, o.y - 100);
        break;
      case 'liana':
        if (t === 20) {
          const ok = dx > 0 && dx < 480 && ady < 120;
          say(1, f.x + dir * 60, f.y - 120, ok ? o.x : f.x + dir * 480, ok ? o.y - 110 : f.y - 100);
          if (ok) { f.ct = this.hit(f, o, { dmg: 52, w: 'm', push: 0, el, ability: true, poi: 60 }, o.x, o.y - 110); if (f.ct === 1) f.stun = 1; }
        }
        if (f.ct === 1 && t > 21 && t < 36 && dx > 84) o.vx = -dir * Math.min(30, (dx - 74) * 0.22);
        if (f.ct === 1 && t === 36) { o.vx = 0; o.stun = o.t + 22; len = 38; }
        if (f.ct === 1) len = 38;
        break;
      case 'spore': if (t === 22) this.spawn('spore', f.i, f.x + dir * 60, f.y - 140, (dir * clamp(dx - 60, 30, 260)) / 32, -6, 300, 26, 40, el, 0); break;
      case 'mezzaluna': if (t === 12) this.spawn('mezzaluna', f.i, f.x + dir * 70, f.y - 90, dir * 13.5, 0, 60, 26, 130, el, 88); break;
      case 'iai': len = 46; if (t === 3) say(1); break;
      case 'onda': if (t === 20) this.spawn('onda', f.i, f.x + dir * 80, 0, dir * 8.4, 0, 84, 60, 120, el, 82); break;
      case 'bolla': if (t === 22) this.spawn('bolla', f.i, f.x + dir * 60, f.y - 120, dir * 5.4, 0, 150, 34, 60, el, 24); break;
      case 'presa':
        if (t === 1) f.arm = Math.max(f.arm, 12);
        if (t >= 16 && t <= 21 && !f.ct) {
          f.vx = dir * 7;
          if (dx > -20 && dx < 128 && ady < 60 && o.inv <= 0 && o.st !== 'terra' && o.hp > 0 && !o.arm && o.i !== 2) {
            f.ct = 3; f.arm = 80; o.dir = -dir as 1 | -1; this.set(o, 'tenuto', 'tenuto', 5); o.stun = 999; say(1);
            this.set(f, 'cast', 'hammer', 6); f.ab = 'presa'; f.t = 200;
          }
        }
        if (f.ct === 3) {
          // 200 → 246: solleva, salta, schianta
          const q = t - 200, up = clamp(q / 14, 0, 1);
          o.vx = o.vy = 0;
          if (q === 16) { f.vy = -13; f.y -= 0.1; f.vx = dir * 3; this.ev.push({ t: 'jump', x: f.x, y: f.y, who: f.i }); }
          o.x = lerp(o.x, f.x + dir * 12, 0.4); o.y = Math.min(0, f.y - 150 * up);
          const down = q > 30 && this.onGround(f);
          if (down || q > 90) {
            o.y = Math.min(0, f.y); o.x = f.x + dir * 60; o.stun = 0; o.inv = 0;
            f.ct = 4; f.t = 300; f.vx = 0; say(2, o.x, o.y);
            this.hit(f, o, { dmg: 112, w: 'h', push: 4, lift: 9, el, ability: true, unb: true, big: true }, o.x, o.y - 20);
          }
          len = 9999;
        } else if (f.ct === 4) len = 322;
        break;
      case 'carica':
        if (t === 7) { f.arm = 44; say(1); }
        if (t >= 8 && t < 42) {
          if (!f.ct) { f.vx = dir * 11.5; f.pose.lean = 44; body(84, { dmg: 108, w: 'h', push: 17, lift: 7, big: true, wall: true }); } else f.vx *= 0.7;
          if (t % 8 === 0) this.ev.push({ t: 'step', x: f.x, y: f.y, who: f.i });
        }
        len = f.ct ? 34 : 52; break;
      case 'artiglio':
        if (t === 16) say(1);
        if (t >= 16 && t < 38 && dx > 0 && dx < 520 && !['terra', 'rialzo', 'sup'].includes(o.st) && o.inv <= 0) o.x -= dir * Math.min(o.st === 'guard' ? 4 : 9.5, Math.max(0, dx - 90));
        if (t === 42) { say(2, f.x + dir * 100, f.y - 110); if (dx > -20 && dx < 190 && ady < 160) f.ct = this.hit(f, o, { dmg: 104, w: 'h', push: 11, lift: 8, el, ability: true, big: true, wall: true }, o.x, o.y - 100); }
        break;
      case 'meteore': if (t === 20 || t === 32 || t === 44) this.spawn('nera', f.i, clamp(o.x + (t - 32) * 6 + o.vx * 14, -WALL + 30, WALL - 30), -520, dir * 1.6, 9, 90, 30, 40, el, 52); len = 54; break;
      case 'lupo': if (t === 21) { say(1, f.x + dir * 60, 0); this.spawn('lupo', f.i, f.x + dir * 40, 0, dir * 12.5, 0, 74, 34, 70, el, 80); } break;
      case 'falco': if (t === 20) this.spawn('falco', f.i, f.x + dir * 20, f.y - 180, dir * 2, -7, 130, 26, 50, el, 84); break;
      case 'fili':
        if (t === 16) {
          const ok = dx > 0 && dx < 470 && ady < 150;
          say(1, f.x + dir * 66, f.y - 120, ok ? o.x : f.x + dir * 470, ok ? o.y - 120 : f.y - 160);
          if (ok) { f.ct = this.hit(f, o, { dmg: 24, w: 'm', push: 0, el, ability: true }, o.x, o.y - 110); if (f.ct === 1 && o.arm <= 0 && o.i !== 2 && o.hp > 0) { this.set(o, 'tenuto', 'tenuto', 6); o.stun = 999; o.vx = o.vy = 0; f.ct = 3; } }
        }
        if (f.ct === 3) { if (o.st !== 'tenuto') f.ct = 4; else if (t < 42) { o.vx = o.vy = 0; o.y = lerp(o.y, -210, 0.13); } else { f.ct = 4; say(2, o.x, o.y); this.hit(f, o, { dmg: 82, w: 'h', push: 3, lift: 0.1, giu: true, el, ability: true, unb: true, big: true }, o.x, o.y - 80); o.vy = 19; o.vx = dir * 3; } }
        break;
      case 'marionetta': if (t === 20) this.spawn('marionetta', f.i, clamp(o.x + o.vx * 12, -WALL + 40, WALL - 40), -620, 0, 0, 96, 62, 190, el, 26); break;
      case 'pugnosabbia': if (t === 24) { say(1, f.x + dir * 40, 0); this.spawn('sabbione', f.i, clamp(o.x + o.vx * 8, -WALL + 40, WALL - 40), 0, 0, 0, 74, 54, 190, el, 104); } break;
      case 'miraggio':
        if (t === 3) { f.inv = 18; say(1); this.spawn('miraggio', f.i, f.x, f.y, 0, 0, 74, 46, 190, el, 88).m = f.dir; f.vx = -dir * 15; if (!this.onGround(f)) f.vy = -5; }
        len = 24; break;
      case 'accordo': if (t === 17) this.spawn('suono', f.i, f.x + dir * 70, f.y - 95, dir * 8.4, 0, 76, 30, 60, el, 84); break;
      case 'assolo': len = 78; if (t === 26 || t === 42 || t === 58) { const l = t === 58; say(l ? 3 : t === 26 ? 1 : 2); if (Math.abs(o.x - f.x) < (l ? 220 : 170) && ady < 190) f.ct = this.hit(f, o, l ? { dmg: 60, w: 'h', push: 9, lift: 10, el, ability: true, big: true, wall: true } : { dmg: 26, w: 'm', push: 0.5, el, ability: true }, o.x, o.y - 100) || f.ct; } break;
      case 'rallenta': if (t === 20) this.spawn('lancetta', f.i, f.x + dir * 60, f.y - 105, dir * 11, 0, 80, 24, 80, el, 62); break;
      case 'riavvolgi':
        if (t === 4) { f.inv = 30; say(1); f.vx = -dir * 16; }
        if (t === 16) { const q = Math.min(f.hs[0], f.hp + 130); if (q > f.hp) f.hp = q; f.burn = f.poi = f.chill = 0; say(2); if (Math.abs(o.x - f.x) < 190 && ady < 150) this.hit(f, o, { dmg: 58, w: 'h', push: 9, lift: 5, el, ability: true, big: true }, o.x, o.y - 100); }
        len = 32; break;
      case 'raffica':
        if (t === 12) say(1);
        if (t >= 14 && t <= 50 && dx > 74) f.vx = dir * 6;
        if (t >= 16 && t <= 46 && (t - 16) % 6 === 0 && dx > -30 && dx < 118 && ady < 110) { if (this.hit(f, o, { dmg: 17, w: 'l', push: 1.2, el, ability: true }, o.x - dir * 12, o.y - 86 - ((t * 7) % 50))) { f.ct = 1; o.stun = Math.max(o.stun, 26); } }
        if (t === 56 && dx > -30 && dx < 130 && ady < 110) this.hit(f, o, { dmg: 54, w: 'h', push: 12, lift: 7, el, ability: true, big: true, wall: true }, o.x - dir * 12, o.y - 100);
        len = 74; break;
      case 'pestata':
        if (t === 12) { f.vy = -15.5; f.y -= 0.1; f.vx = clamp((o.x - f.x) / 44, -9, 9); say(1); }
        if (t > 14 && t < 900) { f.vx = clamp(f.vx + clamp((o.x - f.x) / 400, -0.2, 0.2), -9, 9); if (this.onGround(f)) { f.t = 900; f.vx = 0; say(2); if (Math.abs(o.x - f.x) < 140 && ady < 110) f.ct = this.hit(f, o, { dmg: 98, w: 'h', push: 6, lift: 9, el, ability: true, big: true }, o.x, o.y - 60); } }
        len = t >= 900 ? 920 : 9999; if (t > 170 && t < 900) f.t = 919;
        break;
      case 'sfera': if (t === 20) this.spawn('sfera', f.i, f.x + dir * 70, f.y - 112, dir * 10, clamp((o.y - f.y) / 50, -3, 3), 100, 26, 44, el, 90); break;
      case 'scia':
        if (t === 10) { f.inv = 18; say(1); f.vx = 0; }
        if (t >= 11 && t < 19) { f.vx = dir * 40; f.vy = 0; if (!f.ct && Math.abs(dx) < 60 && ady < 130) f.ct = 5; }
        if (t === 19) f.vx = dir * 3;
        if (t === 25 && f.ct === 5) { say(2, o.x, o.y); f.dir = o.x >= f.x ? 1 : -1; f.ct = this.hit(f, o, { dmg: 92, w: 'h', push: 7, lift: 8, el, ability: true, big: true }, o.x, o.y - 100); }
        len = 40; break;
      case 'muro': if (t === 18) { say(1, f.x + dir * 80, 0); this.spawn('muro', f.i, f.x + dir * 84, 0, 0, 0, 130, 26, 210, el, 74); } len = 40; break;
      case 'getta': if (t === 21) { f.wk = this.mia(f); const e = this.spawn('getto', f.i, f.x + dir * 40, f.y - 170, dir * 13, -3 - clamp(dx / 200, 0, 3), 120, 30, 50, 'oro', 92); e.wk = 'cassa'; } break;
    }
    if (f.st === 'cast' && f.t >= len) this.set(f, this.onGround(f) ? 'idle' : 'air', this.onGround(f) ? '' : 'caduta', 9);
  }
  isProj(e: Ent) { return ['kunai', 'lancia', 'lanciona', 'mezzaluna', 'bolla', 'nera', 'tornado', 'onda', 'roccia', 'lupo', 'falco', 'suono', 'lancetta', 'sfera', 'getto'].includes(e.k); }

  // ---------------------------------------------------------------- prese, furia, squadra, oggetti
  private lancia(f: Fr, o: Fr) {
    const t = f.t, k = this.def(f.i).lancio, dir = f.dir;
    if (f.ct === 0) {
      if (o.st !== 'tenuto') { this.set(f, 'idle', '', 8); return; }
      o.vx = o.vy = 0; o.x = lerp(o.x, f.x + dir * 62, 0.4); o.y = lerp(o.y, Math.min(0, f.y), 0.4);
      // chi è preso si libera col pugno, se è svelto
      if (t <= LIBERA && t > 2 && o.bp > 0) { o.bp = 0; this.ev.push({ t: 'libero', who: o.i, x: (f.x + o.x) / 2, y: o.y - 110, dir }); this.set(f, 'gstun', 'parataColpo', 3); this.set(o, 'gstun', 'parataColpo', 3); f.stun = o.stun = 20; f.vx = -dir * 9; o.vx = dir * 9; o.inv = f.inv = 12; this.s.stop = 8; return; }
      if (t > LIBERA) { this.set(f, 'prende', k === 'avanti' ? 'getto' : k === 'dietro' ? 'sopra' : k === 'alto' ? 'alto' : 'solleva', 4); f.ct = 1; }
      return;
    }
    if (f.ct === 1) {
      if (o.st !== 'tenuto') { f.ct = 2; return; }
      const q = clamp(t / 22, 0, 1), j = this.joints(f), hx = f.x + ((j.haN.x + j.haF.x) / 2) * dir, hy = f.y + (j.haN.y + j.haF.y) / 2;
      o.vx = o.vy = 0; o.x = lerp(o.x, hx + dir * 16, 0.3 + q * 0.4); o.y = Math.min(0, lerp(o.y, Math.min(0, hy + 96), 0.3 + q * 0.4));
      if (t >= 23) {
        f.ct = 2; o.inv = 0; const el = this.def(f.i).elem;
        this.ev.push({ t: 'lancio', who: f.i, x: o.x, y: o.y - 60, dir });
        if (k === 'dietro') o.x = f.x - dir * 40;
        this.hit(f, o, { dmg: 84, w: 'h', push: k === 'avanti' ? 14 : k === 'dietro' ? 10 : 3, lift: k === 'alto' ? 14 : k === 'giu' ? 0.1 : 6, giu: k === 'giu', el, unb: true, big: true, wall: k === 'avanti' }, o.x, o.y - 80);
        if ((o.st as St) === 'volo') { if (k === 'dietro') { o.vx = -dir * Math.abs(o.vx); o.dir = dir; } if (k === 'giu') o.vy = 17; }
      }
      return;
    }
    if (t >= 40) this.set(f, 'idle', '', 9);
  }
  /** la Furia parte da sola, una volta per lotta, quando la vita è agli sgoccioli */
  private scatena(f: Fr) {
    if (this.boss && f.hp <= 0) return false;
    if (this.s.fin || f.fuU & (1 << f.m) || f.hp <= 0 || f.hp > this.maxHp(f.i) * SOGLIA) return false;
    f.fuU |= 1 << f.m; f.fuT = FURIA; f.inv = 44; f.vx = 0; f.burn = f.poi = f.chill = 0; f.en = Math.min(100, f.en + 25);
    this.set(f, 'furia', 'urlo', 4); return true;
  }
  private altri(f: Fr) { return this.rose[f.i].some((_, m) => m !== f.m && f.hps[m] > 0); }
  /** Aiuto: in squadra ci si dà il cambio, da soli entra un compagno per un colpo */
  private chiama(f: Fr) {
    if (!(f.prev & IN.A) || f.aC > 0 || this.s.fin) return false;
    if (this.rose[f.i].length > 1) {
      if (!this.altri(f)) return false;
      this.entraIn(f, this.nem(f.i), f.hps.findIndex((h, q) => q !== f.m && h > 0)); return true;
    }
    const d = this.aiuti[f.i]; if (!d) return false;
    f.aC = 660; const e = this.spawn('aiuto', f.i, clamp(f.x - f.dir * 230, -WALL + 20, WALL - 20), 0, f.dir * 17, 0, 200, 40, 180, d.elem, 86); e.wk = d.blade ?? '';
    return false;
  }
  private aiuto(e: Ent, f: Fr, o: Fr) {
    const d = this.aiuti[e.own]!, dir = Math.sign(e.vx) || e.d; e.mt++;
    const mv = MOVES[d.k[2]] as Move;
    if (e.m === 0) { e.y = 0; if ((o.x - e.x) * dir < 96 || e.mt > 46) { e.m = 1; e.mt = 0; e.d = dir; e.vx = 0; } }
    else if (e.m === 1) {
      if (e.mt === mv.a[0]) { this.ev.push({ t: 'whoosh', x: e.x, y: -110, who: f.i, w: 'h' }); if ((o.x - e.x) * e.d > -40 && (o.x - e.x) * e.d < 150 && o.y > -210) this.hit(f, o, { dmg: 74, w: 'h', push: 7, lift: 9, el: d.elem, ability: true, big: true }, o.x, o.y - 100); }
      if (e.mt >= mv.a[1] + 12) { e.m = 2; e.mt = 0; e.vx = -e.d * 9; e.vy = -14; }
    } else if (e.mt > 34) e.life = 0;
  }
  private entraIn(f: Fr, o: Fr, m: number) {
    const dir = (Math.sign(o.x - f.x) || f.dir) as 1 | -1; f.hps[f.m] = Math.max(0, f.hp);
    this.ev.push({ t: 'cambio', who: f.i, x: f.x, y: f.y, dir });
    f.m = m; f.hp = f.hps[m]; f.wk = this.mia(f); f.wu = 0; f.gd = 100; f.burn = f.poi = f.chill = f.arm = f.fuT = f.cb = f.jug = f.stun = 0; f.hs = [f.hp, f.hp, f.hp, f.hp]; f.pose = { ...STANCE[this.def(f.i).style] };
    f.dir = dir; f.x = clamp(o.x - dir * 170, -WALL + 40, WALL - 40); f.y = -400; f.vx = dir * 5.4; f.vy = 9; f.jumps = 2; f.down2 = 4; f.inv = 26; f.aC = 260; f.bp = f.bk = f.bs = f.bx = 0;
    this.set(f, 'airatk', 'airkick', 0); f.mv = 'airkick'; f.ct = 0; f.chain = 0;
  }
  /** raccoglie una cassa o strappa un lampione, se l'altro non è addosso */
  private prendi(f: Fr, o: Fr) {
    if (f.wk && f.wk !== this.mia(f)) return false;
    for (const e of this.s.e) if (e.k === 'ogg' && e.life > 0 && e.y === 0 && f.y > -8 && Math.abs(e.x - f.x) < 56 && Math.abs(o.x - f.x) > 120) {
      e.life = 0; f.wk = e.wk; f.wu = WEAPONS[e.wk as WeaponKind].uses; f.bp = 0; f.vx = 0;
      this.set(f, 'rialzo', 'raccogli', 4); f.t = 14; this.ev.push({ t: 'pick', x: e.x, y: f.y - 60, who: f.i }); return true;
    }
    return false;
  }
  /** il colpo oltre la parete: tutto si ferma, si vola di là */
  private passaggio() {
    const s = this.s, q = s.tr!, f = s.f[q.who], o = s.f[1 - q.who]; q.t++;
    if (q.t === 1) this.ev.push({ t: 'zona', who: f.i, x: q.lato * WALL, y: f.y - 80, dir: q.lato });
    if (q.t < 34) { f.x += q.lato * 11; f.y = Math.min(0, f.y + f.vy); f.vy += 0.25; f.rot -= 7; f.t++; f.bt++; this.pose(f); }
    if (q.t === 34) {
      s.zona = 1; this.prepara(); s.hz = 420; s.wz = 420;
      f.x = -q.lato * (WALL - 230); f.y = -330; f.vx = q.lato * 7.5; f.vy = 2; f.bnc = 0; f.hp = Math.max(1, f.hp - 46); f.dir = -q.lato as 1 | -1; this.set(f, 'volo', 'volo', 0); f.rv = -5; f.vx = q.lato * 7.5;
      o.x = -q.lato * (WALL - 70); o.y = -380; o.vx = q.lato * 5; o.vy = 0; o.dir = q.lato as 1 | -1; o.jumps = 2; o.down2 = 4; if (o.st !== 'ko') this.set(o, 'air', 'caduta', 0);
      this.pose(f); this.pose(o);
    }
    if (q.t >= 40) s.tr = null;
  }

  // ---------------------------------------------------------------- colpo finale
  /** l'ultimo colpo dell'ultimo round: l'altro resta in piedi un attimo e barcolla */
  private barcollo(f: Fr, o: Fr) {
    const s = this.s; if (this.o.finali === false || s.fin || this.scena || this.boss || f.hp <= 0 || f.i === 2 || s.wins[f.i] < this.o.need - 1 || this.altri(o)) return false;
    o.hp = 1; o.burn = o.poi = 0; o.arm = 0; o.inv = 26; this.set(o, 'barcolla', 'barcolla', 8); o.vx = 0; o.vy = Math.max(0, o.vy); s.stop = 16;
    s.e = s.e.filter((e) => e.own < 0 && !e.k.startsWith('a_') && e.k !== 'meteora' && e.k !== 'ghiacciolo'); s.fin = { own: f.i, t: ATTESA, go: false, fx: 0, fy: 0, oy: 0 };
    this.ev.push({ t: 'finisci', who: f.i, x: o.x, y: o.y - 100, dir: f.dir }); return true;
  }
  private tickFin() {
    const s = this.s, u = s.fin!, f = s.f[u.own], o = s.f[1 - u.own];
    if (!u.go) { if (++u.t >= 0) this.knockout(o, f.dir, { dmg: 0, w: 'm', push: 4 }, o.x, o.y - 100); return; }
    const D = FINALI[supDi(this.def(f.i))], t = u.t++, dir = f.dir;
    for (const [at, c] of D.clips) if (at === t) this.set(f, 'sup', c, 6);
    for (const [at, m] of D.mosse) if (at === t) {
      if (m === 'vicino') u.fx = o.x - dir * 74; if (m === 'lontano') u.fx = o.x - dir * 220; if (m === 'corri') { u.fx = o.x + dir * 190; this.ev.push({ t: 'fin', who: f.i, n: 21, x: f.x, y: f.y }); }
      if (m === 'dietro') { this.ev.push({ t: 'fin', who: f.i, n: 20, x: f.x, y: f.y }); f.x = u.fx = o.x + dir * 84; f.dir = -dir as 1 | -1; }
      if (m === 'alza') u.oy = -170; if (m === 'salta') { u.fy = -250; u.fx = o.x - dir * 46; } if (m === 'giu') { u.fy = 0; u.oy = 0; }
      u.fx = clamp(u.fx, -WALL + 40, WALL - 40);
    }
    f.vx = f.vy = 0; const giu = u.fy === 0 && f.y < -4; f.x = lerp(f.x, u.fx, 0.24); f.y = Math.min(0, giu ? f.y + 30 : lerp(f.y, u.fy, 0.2));
    if (o.st !== 'ko') { o.vx = o.vy = 0; o.y = Math.min(0, u.oy === 0 && o.y < -4 ? o.y + 30 : lerp(o.y, u.oy, 0.16)); if (u.oy < 0 && o.st !== 'tenuto') { this.set(o, 'tenuto', 'tenuto', 10); o.stun = 999; } }
    const i = D.colpi.indexOf(t);
    if (i >= 0 && o.st !== 'ko') {
      const last = i === D.colpi.length - 1; s.stop = last ? 14 : 5; this.ev.push({ t: 'fin', who: f.i, n: last ? 9 : i, x: o.x, y: o.y - 100 });
      if (last) { o.inv = 0; this.knockout(o, Math.sign(o.x - f.x) || f.dir, { dmg: 0, w: 'h', push: 14, big: true }, o.x, o.y - 90); }
      else { if (o.st !== 'tenuto') { this.set(o, 'tenuto', 'tenuto', 4); o.stun = 999; } o.bt = 0; o.bn = 6; o.from = { ...o.pose, lean: o.pose.lean - 30, head: o.pose.head - 24, hx: o.pose.hx - 0.1 }; }
    }
    if (u.t >= D.len) { s.fin = null; f.y = 0; f.inv = 0; this.set(f, 'vince', this.def(f.i).win, 12); }
  }

  // ---------------------------------------------------------------- gigante
  /** quale pezzo del gigante c'è in quel punto: 2 debole, 1 corpo, 0 niente */
  private parte(x: number, y: number): number {
    const q = this.s.bo!, cr = q.st === 'crollo' && q.t > TEMPI.crollo.giu;
    if (cr && Math.abs(x - q.kx) < 120 && y > q.ky - 110) return 2;
    if (q.st === 'raggio' && q.t < TEMPI.raggio.stop && Math.hypot(x - q.kx, y - q.ky) < 105) return 2;
    if (q.hy > -80 && Math.hypot(x - q.hx, (y - q.hy) * 0.7) < 92) return 2;
    return x > BX - 118 ? 1 : 0;
  }
  private hitBoss(f: Fr | null, h: Hit, x: number, y: number): number {
    const s = this.s, b = s.b!, q = s.bo!; if (!f || b.hp <= 0 || (this.scena && !h.unb) || s.phase !== 'lotta') return 0;
    const cr = q.st === 'crollo', p = h.unb ? 2 : Math.max(this.parte(x, y), h.ability && this.parte(b.x, b.y - 40) === 2 ? 2 : 0) || 1;
    const dmg = h.dmg * this.def(f.i).power * (f.fuT > 0 ? 1.22 : 1) * (this.o.mods.mortale ? 2 : 1) * (p === 2 ? (cr ? 1.7 : 1) : 0.3);
    b.hp -= dmg; f.dealt += dmg; b.cb++; b.cbT = 50; f.best = Math.max(f.best, b.cb); f.en = Math.min(100, f.en + h.dmg * (h.ability ? 0.05 : 0.13)); q.hits++;
    s.stop = Math.max(s.stop, h.w === 'h' ? 7 : 4);
    this.ev.push({ t: 'bhit', who: f.i, x, y, w: h.w, dir: f.dir, el: h.el ?? '', dmg, crit: p === 2 });
    if (!cr && p === 2) q.eq -= dmg * 0.3;
    if (b.hp <= 0) { b.hp = 0; q.st = 'ko'; q.t = 0; s.win = 0; s.wins[0]++; s.stop = 14; s.e = []; this.ev.push({ t: 'boss', f: 'crollo', x: q.kx, y: q.ky }); if (s.sup) s.f[s.sup.own].inv = 0; this.phase('ko'); return 1; }
    if (!cr && q.eq <= 0) { q.st = 'crollo'; q.t = 0; q.eq = 100; this.ev.push({ t: 'boss', f: 'crollo', x: q.kx, y: q.ky }); for (const w of s.f) if (w.hp > 0) w.hp = Math.min(this.maxHp(w.i), w.hp + this.maxHp(w.i) * 0.12); }
    return 1;
  }
  private gigante() {
    const s = this.s, b = s.b!, q = s.bo!, B = this.boss!, fase = b.hp < B.hp * 0.35 ? 2 : b.hp < B.hp * 0.7 ? 1 : 0, vel = 1 + fase * 0.22;
    if (b.cbT > 0 && --b.cbT === 0) b.cb = 0;
    const va = (x: number, y: number, k: number) => { q.hx = lerp(q.hx, x, k); q.hy = lerp(q.hy, y, k); };
    const testa = (x: number, y: number, k: number) => { q.kx = lerp(q.kx, x, k); q.ky = lerp(q.ky, y, k); };
    const fermo = () => { const w = Math.sin(s.n * 0.04) * 10; va(BX - 190, -240 + w, 0.08); q.ox = lerp(q.ox, BX + 130, 0.08); q.oy = lerp(q.oy, -230 - w, 0.08); testa(BX - 20, -430 + w * 0.7, 0.07); };
    const urto = (x: number, r: number, dmg: number, up: number, alto = 100) => { for (const f of s.f) if (f.hp > 0 && Math.abs(f.x - x) < r && f.y > -alto) this.hit(null, f, { dmg: dmg * B.dmg, w: 'h', push: (Math.sign(f.x - x) || -1) * 7, lift: up, el: B.elem, ability: true, big: true }, f.x, f.y - 80); };
    if (this.scena || s.phase !== 'lotta') { if (q.st === 'ko') { q.t++; const k = Math.min(1, q.t / 70); testa(BX - 60, -430 + 400 * k * k, 0.3); va(BX - 230, -30, 0.08); q.ox = lerp(q.ox, BX + 160, 0.08); q.oy = lerp(q.oy, -30, 0.08); } else if (s.phase !== 'lotta') fermo(); this.bersaglio(); return; }
    q.t += 1;
    const vivi = s.f.filter((f) => f.hp > 0), mira = vivi[Math.floor(q.n * 1.7) % Math.max(1, vivi.length)] ?? s.f[0];
    switch (q.st) {
      case 'attesa': fermo(); if (q.t >= 74 / vel) { const L = B.attacchi; q.st = L[(q.n++ + (fase && this.rnd() < 0.4 ? 1 : 0)) % L.length]; q.t = 0; q.tx = mira.x; q.bis = q.st === 'doppio' || (fase === 2 && q.st === 'pugno') ? 1 : 0; q.hits = 0; } break;
      case 'pugno': case 'doppio': {
        const T = TEMPI.pugno; testa(BX - 40, -420, 0.06);
        if (q.t < 46) { q.tx = lerp(q.tx, clamp(mira.x, -WALL + 60, BMAX), 0.12); va(q.tx, -430, 0.12); }
        if (q.t === 46) this.ev.push({ t: 'boss', f: 'avviso', x: q.tx, y: 0 });
        if (q.t > 46 && q.t < T.giu) va(q.tx, -470, 0.2);
        if (q.t >= T.giu && q.t < T.giu + 5) q.hy = lerp(-470, -34, (q.t - T.giu + 1) / 5);
        if (q.t === T.giu + 4) { this.ev.push({ t: 'boss', f: 'urto', x: q.hx, y: 0 }); urto(q.hx, 118, 120, 9); for (const v of fase || q.st === 'doppio' ? [-1, 1] : []) this.spawn('scossa', 2, q.hx + v * 90, 0, v * 8.5, 0, 54, 30, 46, B.elem, 62); }
        if (q.bis && q.t === T.giu + 30) { q.bis = 0; q.t = 16; }
        if (q.t > T.su) fermo(); if (q.t >= T.fine) { q.st = 'attesa'; q.t = 0; } break;
      }
      case 'spazza': {
        const T = TEMPI.spazza;
        if (q.t < T.via) { va(-WALL + 40, -60, 0.09); if (q.t === 26) this.ev.push({ t: 'boss', f: 'avviso', x: -WALL + 60, y: 0 }); }
        else if (q.t < T.stop) { if (q.t === T.via) this.ev.push({ t: 'boss', f: 'spazza', x: q.hx, y: q.hy }); q.hx = lerp(-WALL + 40, BMAX + 10, (q.t - T.via) / (T.stop - T.via)); q.hy = -46; for (const f of s.f) if (f.hp > 0 && Math.abs(f.x - q.hx) < 74 && f.y > -96) this.hit(null, f, { dmg: 104 * B.dmg, w: 'h', push: 13, lift: 7, el: B.elem, ability: true, big: true }, f.x, f.y - 70); }
        else if (q.t === T.stop) q.t = T.stop; if (q.t > T.fine + 26) { q.st = 'attesa'; q.t = 0; } break;
      }
      case 'raggio': {
        const T = TEMPI.raggio; va(BX - 210, -150, 0.06);
        if (q.t < T.via) { testa(BX - 170, -250, 0.07); q.tx = -WALL + 30; if (q.t === 20) this.ev.push({ t: 'boss', f: 'avviso', x: q.kx, y: q.ky }); }
        else if (q.t < T.stop) { if (q.t === T.via) this.ev.push({ t: 'boss', f: 'raggio', x: q.kx, y: q.ky }); q.tx = lerp(-WALL + 30, BMAX - 30, ((q.t - T.via) / (T.stop - T.via)) ** 1.15); if (q.t % 3 === 0) urto(q.tx, 52, 96, 8, 130); }
        else testa(BX - 170, -240, 0.05);
        if (q.t >= T.fine) { q.st = 'attesa'; q.t = 0; } break;
      }
      case 'pioggia': {
        va(BX - 170, -470, 0.1); q.ox = lerp(q.ox, BX + 110, 0.1); q.oy = lerp(q.oy, -470, 0.1); testa(BX - 20, -450, 0.06);
        if (q.t === 10) this.ev.push({ t: 'boss', f: 'avviso', x: 0, y: -400 });
        if (q.t >= TEMPI.pioggia.via && q.t < 90 && (q.t - TEMPI.pioggia.via) % (fase ? 8 : 12) === 0) this.spawn('masso', 2, clamp((this.rnd() < 0.45 ? mira.x : (this.rnd() * 2 - 1) * WALL * 0.8) , -WALL + 50, BMAX), -760, 0, 9, 110, 34, 40, B.elem, 74);
        if (q.t >= TEMPI.pioggia.fine) { q.st = 'attesa'; q.t = 0; } break;
      }
      case 'crollo': {
        const T = TEMPI.crollo; va(BX - 250, -30, 0.1); q.ox = lerp(q.ox, BX + 150, 0.1); q.oy = lerp(q.oy, -40, 0.1);
        if (q.t <= T.giu) testa(BX - 190, -90, q.t / T.giu * 0.4); if (q.t === T.giu) this.ev.push({ t: 'boss', f: 'urto', x: q.kx, y: 0 });
        if (q.t >= T.fine) { q.st = 'attesa'; q.t = 20; this.ev.push({ t: 'boss', f: 'su', x: q.kx, y: q.ky }); } break;
      }
    }
    this.bersaglio();
  }
  /** il punto a cui mirano tecniche e lottatori */
  private bersaglio() {
    const b = this.s.b!, q = this.s.bo!; b.y = 0; b.vx = b.vy = 0; b.inv = 0; b.arm = 0; b.st = 'idle';
    if (q.st === 'crollo') b.x = Math.min(q.kx, BMAX + 20); else if (q.st !== 'spazza' && q.hy > -80) b.x = q.hx; else b.x = BX - 90;
  }

  // ---------------------------------------------------------------- colpi
  private contacts(f: Fr, o: Fr) {
    if ((f.st !== 'atk' && f.st !== 'airatk') || f.ct || !f.mv || this.scena) return;
    const m = MOVES[f.mv] as Move, mia = this.mia(f);
    if (f.t < m.a[0] || f.t > m.a[1] || this.s.phase !== 'lotta') return;
    const j = this.joints(f), h = this.height(o), w = 17 + 11 * this.def(o.i).build.bulk;
    if (o.i === 2) { for (const limb of m.also ? [m.limb, m.also] : [m.limb]) { const p = this.tip(f, limb, j); if (this.parte(p.x + f.dir * 10, p.y)) { f.ct = this.hit(f, o, { dmg: m.dmg, w: m.w, push: 0, melee: true, el: m.w === 'h' && f.chain >= 3 ? this.def(f.i).elem : undefined }, p.x, p.y); return; } } return; }
    for (const limb of m.also ? [m.limb, m.also] : [m.limb]) {
      const tip = this.tip(f, limb, j), rx = f.x + j[limb === 'anN' || limb === 'anF' || limb === 'knN' ? 'hip' : 'chest'].x * f.dir;
      const ry = f.y + j[limb === 'anN' || limb === 'anF' || limb === 'knN' ? 'hip' : 'chest'].y;
      for (const q of [1, 0.75, 0.5]) {
        const x = lerp(rx, tip.x, q) + f.dir * (q === 1 ? 6 : 0), y = lerp(ry, tip.y, q);
        if (Math.abs(x - o.x) < w + 20 && y > o.y - h - 14 && y < o.y + 14) {
          const wp = f.wk && m.limb === 'arma' && f.wk !== mia ? WEAPONS[f.wk] : null;
          const cx = clamp(tip.x, o.x - w, o.x + w), cy = clamp(tip.y, o.y - h + 8, o.y - 14);
          const r = this.hit(f, o, { dmg: m.dmg * (wp ? wp.mul * 1.12 : 1), w: m.w, push: m.push, lift: m.lift, low: m.low, trip: m.trip, giu: m.giu, melee: true, el: m.w === 'h' && f.chain >= 3 ? this.def(f.i).elem : undefined, wall: m.push > 10 }, cx, cy);
          if (r) {
            f.ct = r;
            if (wp && --f.wu <= 0) { f.wk = mia; this.ev.push({ t: 'spezza', x: tip.x, y: tip.y, who: f.i }); }
          }
          return;
        }
      }
    }
  }
  /** 0 a vuoto, 1 a segno, 2 parato. Se `f` è null il colpo viene dall'arena. */
  hit(f: Fr | null, o: Fr, h: Hit, x: number, y: number): number {
    const s = this.s;
    if (s.phase !== 'lotta' || o.hp <= 0 || o.st === 'ko') return 0;
    if (o.i === 2) return this.hitBoss(f, h, x, y);
    if (o.inv > 0 || o.st === 'terra' || o.st === 'rialzo' || (this.scena && !h.unb)) return 0;
    const dir = f ? (Math.sign(o.x - f.x) || f.dir) : Math.sign(h.push) || 1;
    // contrattacco di Kenji
    if (f && o.st === 'cast' && o.ab === 'iai' && !h.unb && o.t >= 3 && o.t < 38 && !h.unb) {
      o.t = 40; o.inv = 24;
      this.ev.push({ t: 'cast', ab: 'iai', n: 2, x: o.x, y: o.y, x2: f.x, y2: f.y, who: o.i });
      if (Math.abs(f.x - o.x) < 260) {
        o.x = clamp(f.x + dir * -58, -WALL + 30, WALL - 30); o.dir = -dir as 1 | -1;
        this.set(o, 'atk', 'fendente', 2); o.mv = 'fendente'; o.t = 13; o.ct = 1; o.chain = 3;
        s.stop = 0;
        this.hit(o, f, { dmg: 138, w: 'h', push: 9, lift: 9, el: 'lama', ability: true, big: true, unb: true }, f.x, f.y - 100);
      }
      return 2;
    }
    const facing = o.dir === -dir;
    const guard = o.st === 'guard' || o.st === 'gstun';
    if (guard && facing && !h.unb && !(h.low && !o.down2)) {
      if (o.gT < 9 && o.st === 'guard') {
        // parata perfetta
        this.ev.push({ t: 'parry', x, y, who: o.i });
        o.en = Math.min(100, o.en + 14); o.parries++; o.gd = 100;
        this.set(o, 'parry', 'deflette', 2);
        s.stop = 12;
        if (f && h.melee) { f.chain = 0; this.set(f, 'stord', 'stordito', 4); f.stun = 40; f.vx = -f.dir * 4; }
        return 2;
      }
      o.gd -= h.dmg * 0.36; o.hp = Math.max(1, o.hp - (h.ability ? h.dmg * 0.12 : 0));
      if (f) f.en = Math.min(100, f.en + h.dmg * 0.05);
      o.en = Math.min(100, o.en + h.dmg * 0.04);
      o.vx = dir * Math.min(9, h.push * 0.7 + 1.5);
      s.stop = 6;
      if (o.gd <= 0) {
        o.gd = 60; this.set(o, 'stord', 'stordito', 4); o.stun = 76; s.stop = 14;
        this.ev.push({ t: 'break', x, y, who: o.i });
      } else {
        const lo = o.down2; this.set(o, 'gstun', lo ? 'parataBassa' : 'parataColpo', 2); o.stun = h.w === 'h' ? 20 : 14; o.down2 = lo;
        this.ev.push({ t: 'block', x, y, dir, who: o.i });
      }
      return 2;
    }
    // danno, ridotto più la combo è lunga
    const fresh = !HURT.has(o.st);
    if (fresh) { o.cb = 0; o.jug = 0; }
    o.cb++; o.cbT = 40;
    const pw = f ? this.def(f.i).power * (f.i === 1 ? this.o.mul1 ?? 1 : 1) * (f.fuT > 0 ? 1.22 : 1) : 1;
    let dmg = h.dmg * pw * Math.max(0.34, 0.9 ** (o.cb - 1)) * (this.o.mods.mortale ? 2 : 1);
    if (o.st === 'gelo') { dmg *= 1.2; this.ev.push({ t: 'shatter', x: o.x, y: o.y - 90, who: o.i }); }
    if (o.arm > 0) dmg *= 0.5;
    o.hp -= dmg;
    if (f) { f.en = Math.min(100, f.en + h.dmg * (h.ability ? 0.05 : 0.13)); f.dealt += dmg; f.best = Math.max(f.best, o.cb); }
    o.en = Math.min(100, o.en + h.dmg * 0.085);
    this.ev.push({ t: 'hit', x, y, w: h.w, dir, el: h.el ?? '', who: o.i, big: !!h.big, arma: !!(f?.wk && h.melee), dmg });
    s.stop = Math.max(s.stop, h.big ? 14 : h.w === 'h' ? 12 : h.w === 'm' ? 9 : 7);
    if (h.burn) o.burn = Math.max(o.burn, h.burn);
    if (h.poi) o.poi = Math.max(o.poi, h.poi);
    if (h.chill) o.chill = Math.max(o.chill, h.chill);
    if (o.hp <= 0) {
      if (this.o.training) o.hp = 1;
      else if (f && this.barcollo(f, o)) return 1;
      else { this.knockout(o, dir, h, x, y); return 1; }
    }
    if (o.arm > 0 && !h.unb) { this.ev.push({ t: 'armor', x, y, who: o.i }); return 1; }
    o.dir = -dir as 1 | -1; o.chain = 0;
    if (h.freeze) { this.set(o, 'gelo', '', 0); o.stun = h.freeze; o.vx = 0; o.chill = h.freeze + 60; this.ev.push({ t: 'freeze', x: o.x, y: o.y, who: o.i }); return 1; }
    const air = !this.onGround(o) || o.st === 'volo' || o.st === 'tenuto';
    const k = 1 / Math.sqrt(this.def(o.i).build.bulk);
    if (h.lift || air) {
      o.jug++;
      this.launch(o, dir * h.push * k, Math.max(air ? 5.6 - Math.min(3, o.jug * 0.5) : 0, (h.lift ?? 0) * (0.86 + 0.14 * k)), h.giu);
      if (h.trip) { o.rv = -4; }
      if (o.jug > 7) o.inv = 60;
    } else if (h.shock) { this.set(o, 'stord', 'stordito', 3); o.stun = h.shock; o.vx = dir * h.push * 0.5; }
    else {
      this.set(o, 'hit', h.w === 'h' ? 'hitForte' : y > o.y - (h.w === 'l' ? 110 : 118) ? 'hitBasso' : o.cb % 2 ? 'hitAlto' : 'hitGiro', 2);
      o.stun = h.w === 'l' ? 19 : h.w === 'm' ? 25 : 32; o.vx = dir * h.push * k * 1.2;
    }
    return 1;
  }
  private launch(o: Fr, vx: number, up: number, giu = false) {
    this.set(o, 'volo', giu ? 'voloGiu' : up > 8.5 ? 'voloSu' : 'volo', 5);
    o.vx = vx; o.vy = -up; o.y -= 0.1; o.bnc = 0;
    // più va veloce, più gira
    o.rot = 0; o.rv = -clamp(2.2 + Math.abs(vx) * 0.34 + up * 0.12, 2.4, 9);
  }
  private knockout(o: Fr, dir: number, h: Hit, x: number, y: number) {
    const s = this.s;
    o.hp = 0; o.dir = -dir as 1 | -1; s.fin = s.fin?.go ? s.fin : null;
    this.set(o, 'ko', '', 1); o.vx = 0; o.fuT = 0;
    const resta = this.boss ? s.f[1 - o.i].hp > 0 : this.altri(o);
    if (resta) { s.stop = 14; this.ev.push({ t: 'fuori', who: o.i, x, y, dir, pow: h.big ? 1.4 : 1 }); return; }
    s.win = 1 - o.i; s.wins[s.win as 0 | 1]++; s.stop = 14;
    this.ev.push({ t: 'ko', who: o.i, x, y, dir, pow: h.big ? 1.5 : h.w === 'h' ? 1.15 : 0.8 });
    if (s.sup) { s.f[s.sup.own].inv = 0; }
    this.phase('ko');
  }
  private timeout() {
    const s = this.s, a = this.boss ? 0 : this.vita(0), b = this.vita(1);
    s.win = Math.abs(a - b) < 0.004 ? -1 : a > b ? 0 : 1;
    if (s.win >= 0) { s.wins[s.win as 0 | 1]++; for (const q of this.boss ? s.f : [s.f[1 - s.win]]) if (q.st !== 'ko') this.set(q, 'perde', 'stordito', 12); }
    this.phase('ko');
    s.pt = 40;
  }
  private afterKo() {
    const s = this.s;
    if (s.pt === 74 && s.win >= 0) {
      for (const w of this.boss ? (s.win ? [] : s.f) : [s.f[s.win]]) if (!s.sup && !s.fin && w.st !== 'ko' && this.onGround(w)) { this.set(w, 'vince', this.def(w.i).win, 10); w.inv = 0; }
    }
    if (s.pt < 200 || s.sup || s.fin) return;
    if (s.win >= 0 && s.wins[s.win as 0 | 1] >= this.o.need) { this.phase('fine'); return; }
    // nuovo round
    if (s.win >= 0) s.round++;
    const keep = s.f.map((f) => ({ en: f.en, best: f.best, dealt: f.dealt, parries: f.parries, prese: f.prese, prev: f.prev, fuU: f.fuU }));
    s.f = [this.make(0), this.make(1)];
    s.f.forEach((f, i) => Object.assign(f, keep[i]));
    s.zona = 0; s.muro = [0, 0]; s.tr = null; this.prepara(); s.sup = null; s.time = this.o.time * 60; s.win = -1; s.hz = 420; s.wz = 300;
    this.phase('entra');
  }

  // ---------------------------------------------------------------- suprema
  private tickSuper() {
    const s = this.s, u = s.sup!, f = s.f[u.own], o = this.nem(u.own), d = this.def(u.own), io = supDi(d), D = SUPERS[io];
    const t = u.t++;
    for (const [at, c] of D.clips) if (at === t) { this.set(f, 'sup', c, 6); }
    f.vx = f.vy = 0;
    if (s.phase === 'lotta') {
      if (t === 1) { this.set(o, u.bl ? 'gstun' : 'tenuto', u.bl ? 'parataColpo' : 'hitForte', 6); o.stun = 999; o.vx = 0; o.dir = -f.dir as 1 | -1; o.inv = 0; }
      if (D.float && !u.bl && o.st === 'tenuto') {
        const [a, b, h] = D.float;
        if (t === a) { o.clip = 'tenuto'; o.t = 0; o.from = { ...o.pose }; o.bt = 0; o.bn = 14; }
        if (t >= a && t < b) o.y = lerp(o.y, -h - Math.sin(t * 0.14) * 7, 0.1);
      } else if (o.st === 'tenuto' || o.st === 'gstun') { o.vy = Math.min(8, o.vy + 0.7); const fl = this.floorAt(o.x, o.y - 1); if (o.y >= fl) { o.y = fl; o.vy = 0; } }
      // chi carica corre verso il bersaglio
      if (io === 'toro' && t > 40 && t < 58) f.x = lerp(f.x, o.x - f.dir * 70, 0.3);
      if (io === 'toro' && t >= 60 && t < 124) { f.x = lerp(f.x, o.x - f.dir * 14, 0.2); f.y = lerp(f.y, Math.min(0, o.y + 130), 0.2); }
      if (io === 'toro' && t >= 116 && t < 128) { o.y = lerp(o.y, 0, 0.5); f.y = lerp(f.y, 0, 0.5); }
      if (io === 'kenji' && t === 40) f.x = clamp(o.x + f.dir * 120, -WALL + 40, WALL - 40);
      if (io === 'kenji' && t === 84) f.dir = o.x >= f.x ? 1 : -1;
      if (io === 'nyx' && t === 96) { f.x = clamp(o.x + f.dir * 130, -WALL + 40, WALL - 40); f.dir = o.x >= f.x ? 1 : -1; f.dir = -f.dir as 1 | -1; }
      if (io === 'boro' && t === 110) f.x = clamp(o.x - f.dir * 150, -WALL + 40, WALL - 40);
      if (io === 'sahir' && t === 112) f.x = clamp(o.x - f.dir * 110, -WALL + 40, WALL - 40);
      if (io === 'ora' && t === 130) f.x = clamp(o.x - f.dir * 90, -WALL + 40, WALL - 40);
      D.hits.forEach(([at, dmg], i) => {
        if (at !== t || s.phase !== 'lotta') return;
        const last = i === D.hits.length - 1;
        if (o.i === 2) { s.stop = last ? 12 : 3; this.hit(f, o, { dmg: dmg * (last ? 0.9 : 1), w: 'h', push: 0, ability: true, unb: true, big: true, el: d.elem }, o.x, o.y - 100); this.ev.push({ t: 'superhit', who: u.own, n: last ? 9 : i, x: o.x, y: o.y - 100 }); return; }
        o.cb++; o.cbT = 40;
        const k = (f.fuT > 0 ? 1.12 : 1) * (u.bl ? 0.42 : 1) * d.power * (f.i === 1 ? this.o.mul1 ?? 1 : 1) * (this.o.mods.mortale ? 1.6 : 1);
        o.hp -= dmg * k; f.dealt += dmg * k; f.best = Math.max(f.best, o.cb);
        s.stop = last ? 12 : 3;
        this.ev.push({ t: 'superhit', who: u.own, n: last ? 9 : i, x: o.x, y: o.y - 100 });
        if (o.hp <= 0 && !this.o.training) {
          if (last) { this.knockout(o, f.dir, { dmg, w: 'h', push: 14, big: true }, o.x, o.y - 80); return; }
          o.hp = 1;
        } else if (o.hp <= 0) o.hp = 1;
        if (last) {
          if (u.bl) { this.set(o, 'gstun', 'parataColpo', 3); o.stun = 26; o.vx = f.dir * 7; o.gd = Math.max(10, o.gd - 50); }
          else this.launch(o, f.dir * 9, 9);
          if (io === 'vesna') this.ev.push({ t: 'shatter', x: o.x, y: o.y - 90, who: o.i });
        } else { o.bt = 0; o.bn = 5; o.from = { ...o.pose, lean: o.pose.lean - 26, head: o.pose.head - 20, hx: o.pose.hx - 0.08 }; }
      });
    }
    if (u.t >= D.len) {
      s.sup = null; f.inv = 8; f.y = Math.min(0, f.y);
      if (s.phase === 'lotta') { this.set(f, f.y < -2 ? 'air' : 'idle', f.y < -2 ? 'caduta' : '', 12); f.dir = o.x >= f.x ? 1 : -1; }
      else this.set(f, 'vince', d.win, 12);
      if (o.st === 'tenuto') this.launch(o, 0, 1);
      this.ev.push({ t: 'superend', who: u.own, n: 0, x: f.x, y: f.y });
    }
  }

  // ---------------------------------------------------------------- proiettili, trappole, armi
  private ents() {
    const s = this.s;
    if (this.scena) return;
    const end = (e: Ent) => { e.life = 0; this.ev.push({ t: 'ent', k: e.k, what: 'fine', x: e.x, y: e.y, r: e.r, el: e.el }); };
    for (const e of s.e) {
      e.t++; e.x += e.vx; e.y += e.vy; if (e.rh > 0) e.rh--;
      const who: Fr[] = e.own < 0 ? s.f : [this.nem(e.own)];
      const over = (f: Fr, r = e.r, h = e.h) => Math.abs(f.x - e.x) < r + 20 && f.y > e.y - h && f.y - this.height(f) < e.y + (e.y < -10 ? h : 6);
      const f0 = e.own >= 0 && e.own < 2 ? s.f[e.own] : null;
      const strike = (f: Fr, h: Hit) => this.hit(f0 && Math.sign(f.x - e.x) !== 0 ? f0 : f0, f, { ability: true, el: e.el, ...h }, f.i === 2 ? e.x : f.x, f.i === 2 ? Math.min(-20, e.y - e.h * 0.4) : clamp(e.y - e.h * 0.4, f.y - 140, f.y - 40));
      // proiettile contro proiettile: si annullano
      if (this.isProj(e) && e.life > 0) for (const q of s.e) if (q !== e && q.own >= 0 && e.own >= 0 && q.own !== e.own && q.life > 0 && this.isProj(q) && q.own < 2 && Math.abs(q.x - e.x) < 26 && Math.abs(q.y - e.y) < 60) { end(e); end(q); }
      if (e.life <= 0) continue;
      switch (e.k) {
        case 'kunai': case 'lancia': case 'lanciona': case 'mezzaluna':
          for (const f of who) if (over(f)) {
            const r = strike(f, { dmg: e.d, w: e.k === 'mezzaluna' ? 'h' : 'm', push: e.k === 'mezzaluna' ? 8 : 3, lift: e.k === 'mezzaluna' ? 6 : undefined, chill: e.el === 'ghiaccio' ? 90 : 0, freeze: e.k === 'lanciona' ? 46 : 0, big: e.k !== 'kunai' && e.k !== 'lancia' });
            if (r) { if (r === 2 && f.st === 'parry') { e.own = f.i; e.vx *= -1.2; e.vy = 0; e.t = 0; } else end(e); }
          }
          if (e.y > -4) end(e);
          break;
        case 'roccia': case 'onda':
          for (const f of who) if (e.hits < 1 && over(f)) { const r = strike(f, e.k === 'onda' ? { dmg: e.d, w: 'h', push: 15, lift: 6, big: true, wall: true } : { dmg: e.d, w: 'h', push: 3, lift: 13, big: true }); if (r) { e.hits++; if (e.k === 'onda') e.life = Math.min(e.life, e.t + 24); } }
          if (Math.abs(e.x) > WALL - 10) end(e);
          break;
        case 'tornado':
          for (const f of who) if (over(f)) {
            f.vx += Math.sign(e.x - f.x) * 0.8;
            if (!e.rh && e.hits < 6) { const r = strike(f, { dmg: e.d, w: 'l', push: 0, lift: 6.4 }); if (r) { e.hits++; e.rh = 11; if (r === 1) { f.x = lerp(f.x, e.x, 0.4); f.vx = e.vx; } } }
          }
          if (e.hits >= 6 || Math.abs(e.x) > WALL - 10) end(e);
          break;
        case 'bolla': {
          const q = who[0];
          e.vy = clamp(e.vy + Math.sign(q.y - 100 - e.y) * 0.12, -2.2, 2.2);
          if (over(q)) { const r = strike(q, { dmg: e.d, w: 'l', push: 0 }); if (r === 1 && q.hp > 0 && q.arm <= 0 && q.i !== 2 && q.st !== 'barcolla') { this.set(q, 'tenuto', 'tenuto', 6); q.stun = 84; q.vx = 0; q.vy = -2; } if (r) end(e); }
          break;
        }
        case 'fiore':
          for (const f of who) if (e.t > 24 && over(f) && f.y > -30) { if (strike(f, { dmg: e.d, w: 'm', push: 0, freeze: 74, big: true })) end(e); }
          break;
        case 'spore':
          if (e.vx) { e.vy += 0.5; if (e.y > -70) { e.vx = e.vy = 0; e.y = -70; e.r = 96; e.h = 100; e.t = 1; this.ev.push({ t: 'ent', k: 'spore', what: 'colpo', x: e.x, y: e.y, r: e.r, el: e.el }); } }
          else for (const f of who) if (over(f) && f.st !== 'terra' && f.inv <= 0) { if (f.poi < 4) f.hp = Math.max(1, f.hp - 12); f.poi = Math.max(f.poi, 80); f.chill = Math.max(f.chill, 10); if (f.cbT === 0 && e.t % 40 === 0) f.hp = Math.max(1, f.hp - 8); }
          break;
        case 'nera': case 'meteora': case 'ghiacciolo': {
          const mine = e.k === 'ghiacciolo';
          let boom = e.y > -14;
          for (const f of who) if (over(f, e.r * 0.8)) boom = true;
          if (boom) {
            for (const f of who) if (Math.abs(f.x - e.x) < 72 && f.y > e.y - 130) this.hit(null, f, { dmg: e.d, w: 'h', push: (Math.sign(f.x - e.x) || 1) * 5, lift: mine ? 5 : 8, el: e.el, ability: true, big: true, burn: e.k === 'meteora' ? 40 : 0, chill: mine ? 100 : 0 }, f.x, f.y - 100);
            end(e);
          }
          break;
        }
        // avvisi dell'arena: prima il segnale, poi il colpo
        case 'a_fulmine': case 'a_geyser': case 'a_fauci': {
          const at = e.k === 'a_fulmine' ? 66 : 62;
          if (e.t === at) this.ev.push({ t: 'ent', k: e.k, what: 'colpo', x: e.x, y: 0, r: e.r, el: e.el });
          const dur = e.k === 'a_geyser' ? 34 : 8;
          if (e.t >= at && e.t < at + dur) for (const f of s.f) if (!(e.hits & (1 << f.i)) && Math.abs(f.x - e.x) < e.r && f.y > (e.k === 'a_geyser' ? -270 : e.k === 'a_fauci' ? -90 : -900)) {
            const r = this.hit(null, f, { dmg: e.d, w: 'h', push: (Math.sign(f.x - e.x) || 1) * 3, lift: e.k === 'a_geyser' ? 15 : 7, el: e.el, ability: true, big: true, burn: e.k === 'a_geyser' ? 80 : 0, poi: e.k === 'a_fauci' ? 60 : 0 }, f.x, f.y - 90);
            if (r) e.hits |= 1 << f.i;
          }
          break;
        }
        case 'a_trave':
          if (e.t === 84) { e.vx = -27; this.ev.push({ t: 'ent', k: e.k, what: 'colpo', x: e.x, y: -170, r: e.r, el: e.el }); }
          if (e.t > 84) for (const f of s.f) if (!(e.hits & (1 << f.i)) && Math.abs(f.x - e.x) < 34 && f.y - this.height(f) < -146) { if (this.hit(null, f, { dmg: e.d, w: 'h', push: -12, lift: 7, el: 'pietra', ability: true, big: true }, f.x, f.y - 160)) e.hits |= 1 << f.i; }
          break;
        case 'lupo': {
          const q = who[0]; if (e.t < 40 && Math.sign(q.x - e.x) === Math.sign(e.vx)) e.vx = clamp(e.vx + Math.sign(e.vx) * 0.12, -15, 15);
          if (e.hits < 1 && over(q) && q.y > -80) { const r = strike(q, { dmg: e.d, w: 'h', push: 5, shock: 44, big: true }); if (r) { e.hits = 1; e.vx *= 0.3; e.life = Math.min(e.life, e.t + 16); } }
          if (Math.abs(e.x) > WALL - 6) end(e); break;
        }
        case 'falco': {
          const q = who[0];
          if (e.t < 36) { e.vx = lerp(e.vx, clamp((q.x - e.x) / 18, -13, 13), 0.12); e.vy = e.y < -380 ? 0 : -7; }
          else if (e.t === 36) { const a = Math.atan2(q.y - 90 - e.y, q.x - e.x); e.vx = Math.cos(a) * 21; e.vy = Math.sin(a) * 21; this.ev.push({ t: 'ent', k: 'falco', what: 'colpo', x: e.x, y: e.y, r: e.r, el: e.el }); }
          if (e.t > 36 && !e.hits && over(q)) { if (strike(q, { dmg: e.d, w: 'h', push: 7, lift: 7, big: true })) { e.hits = 1; e.vy = -9; e.life = Math.min(e.life, e.t + 20); } }
          if (e.y > -8 && e.vy > 0) end(e); break;
        }
        case 'marionetta': {
          if (e.t <= 34) e.y = lerp(-620, 0, (e.t / 34) ** 2);
          if (e.t === 34) this.ev.push({ t: 'ent', k: e.k, what: 'colpo', x: e.x, y: 0, r: e.r, el: e.el });
          if (e.t > 40 && e.t < 84 && !e.rh) for (const q of who) if (e.hits < 4 && over(q)) { const l = e.hits === 3; if (strike(q, l ? { dmg: e.d * 1.5, w: 'h', push: 8, lift: 8, big: true } : { dmg: e.d, w: 'm', push: 0.4 })) { e.hits++; e.rh = 10; } }
          break;
        }
        case 'sabbione':
          if (e.t === 26) this.ev.push({ t: 'ent', k: e.k, what: 'colpo', x: e.x, y: 0, r: e.r, el: e.el });
          if (e.t >= 26 && e.t < 36 && !e.hits) for (const q of who) if (over(q)) { if (strike(q, { dmg: e.d, w: 'h', push: 2, lift: 14, big: true })) e.hits = 1; }
          break;
        case 'miraggio': { const q = who[0]; if ((e.t > 10 && Math.abs(q.x - e.x) < 66 && Math.abs(q.y - e.y) < 90) || e.t >= e.life - 1) { if (Math.abs(q.x - e.x) < 130 && Math.abs(q.y - e.y) < 130) strike(q, { dmg: e.d, w: 'h', push: 9, lift: 8, big: true }); end(e); } break; }
        case 'suono': e.r = 30 + e.t * 0.9; e.h = 60 + e.t * 2; e.vx *= 1.006; for (const q of who) if (over(q)) { const r = strike(q, { dmg: e.d, w: 'h', push: 12, lift: 5, big: true, wall: true }); if (r) end(e); } if (Math.abs(e.x) > WALL) end(e); break;
        case 'sfera': for (const q of who) if (over(q)) { const r = strike(q, { dmg: e.d, w: 'h', push: 9, lift: 6, big: true, freeze: 0 }); if (r === 2 && q.st === 'parry') { e.own = q.i; e.vx *= -1.2; e.t = 0; } else if (r) end(e); } if (e.y > -4 || Math.abs(e.x) > WALL) end(e); break;
        case 'lancetta': for (const q of who) if (over(q)) { const r = strike(q, { dmg: e.d, w: 'm', push: 1, chill: 210, shock: 24, big: true }); if (r === 2 && q.st === 'parry') { e.own = q.i; e.vx *= -1.2; e.t = 0; } else if (r) end(e); } if (Math.abs(e.x) > WALL) end(e); break;
        case 'muro':
          for (const q of s.e) if (q !== e && q.own >= 0 && q.own !== e.own && q.life > 0 && this.isProj(q) && Math.abs(q.x - e.x) < 44) end(q);
          if (e.t > 6 && !e.rh) for (const q of who) if (e.hits < 2 && over(q)) { const p = Math.sign(q.x - e.x) || 1; if (this.hit(f0, q, { dmg: e.d * (e.hits ? 0.5 : 1), w: 'h', push: 13, lift: 5, el: e.el, ability: true, big: true }, q.x - p * 14, q.y - 90)) { e.hits++; e.rh = 40; } }
          break;
        case 'getto': e.vy += 0.42; for (const q of who) if (over(q)) { if (strike(q, { dmg: e.d, w: 'h', push: 9, lift: 7, big: true, el: undefined })) end(e); } if (e.life && (e.y > -8 || Math.abs(e.x) > WALL)) end(e); break;
        case 'scossa': for (const q of s.f) if (!(e.hits & (1 << q.i)) && q.hp > 0 && over(q) && q.y > -50) { if (this.hit(null, q, { dmg: e.d, w: 'm', push: Math.sign(e.vx) * 5, lift: 6, el: e.el, ability: true }, q.x, q.y - 40)) e.hits |= 1 << q.i; } if (e.x > BMAX + 40 || e.x < -WALL) end(e); break;
        case 'masso': if (e.y > -16) { for (const q of s.f) if (q.hp > 0 && Math.abs(q.x - e.x) < 66 && q.y > -130) this.hit(null, q, { dmg: e.d, w: 'h', push: (Math.sign(q.x - e.x) || 1) * 5, lift: 7, el: e.el, ability: true, big: true }, q.x, q.y - 90); end(e); } break;
        case 'aiuto': this.aiuto(e, f0!, who[0]); break;
        case 'ogg': if (e.vy || e.y < 0) { e.vy = Math.min(11, e.vy + 0.5); if (e.y >= 0) { e.y = 0; e.vy = 0; this.ev.push({ t: 'ent', k: 'ogg', what: 'colpo', x: e.x, y: 0, r: 30, el: 'oro' }); } } break;
        case 'arma':
          if (e.vy || e.y < 0) { e.vy = Math.min(9, e.vy + 0.3); const fl = this.floorAt(e.x, e.y - e.vy - 1); if (e.y >= fl) { e.y = fl; e.vy = 0; if (!e.hits) { e.hits = 1; this.ev.push({ t: 'ent', k: 'arma', what: 'colpo', x: e.x, y: e.y, r: 20, el: 'oro' }); } } }
          break;
      }
    }
    s.e = s.e.filter((e) => e.life > 0 && e.t < e.life && Math.abs(e.x) < 1500);
  }
  private pickup(f: Fr) {
    if (f.wk) return;
    for (const e of this.s.e) if (e.k === 'arma' && e.life > 0 && e.y > f.y - 20 && Math.abs(e.x - f.x) < 34 && e.vy === 0) {
      e.life = 0; f.wk = e.wk; f.wu = WEAPONS[e.wk as WeaponKind].uses;
      this.ev.push({ t: 'pick', x: f.x, y: f.y - 60, who: f.i });
      return;
    }
  }
  private world() {
    const s = this.s, a = this.arena, trappola = s.zona ? a.hz2 : a.hazard;
    if (this.boss) return;
    if (this.o.armi && --s.wz <= 0) {
      const crowd = a.id === 'colosseo';
      s.wz = (crowd ? 420 : 760) + this.rnd() * 300;
      if (s.e.filter((e) => e.k === 'arma').length < 2) {
        if (this.rnd() < 0.3 && s.e.filter((e) => e.k === 'ogg').length < 3) this.oggetto((this.rnd() * 2 - 1) * (WALL - 130), -560, 'cassa');
        else {
        const e = this.spawn('arma', -1, (this.rnd() * 2 - 1) * (WALL - 120), -520, 0, 2, 1100, 20, 20, 'oro');
        e.wk = (['katana', 'martello', 'lancia', 'mazza'] as WeaponKind[])[Math.floor(this.rnd() * 4)];
        this.ev.push({ t: 'crowd', x: e.x, y: e.y });
        }
      }
    }
    if (this.o.trappole && trappola && --s.hz <= 0) {
      s.hz = 330 + this.rnd() * 260;
      const t = s.f[this.rnd() < 0.5 ? 0 : 1], x = clamp(t.x + (this.rnd() - 0.5) * 160, -WALL + 60, WALL - 60);
      if (trappola === 'fulmine') this.spawn('a_fulmine', -1, x, 0, 0, 0, 100, 48, 10, 'fulmine', 82);
      if (trappola === 'geyser') this.spawn('a_geyser', -1, x, 0, 0, 0, 130, 46, 10, 'fuoco', 86);
      if (trappola === 'fauci') this.spawn('a_fauci', -1, x, 0, 0, 0, 110, 50, 10, 'veleno', 82);
      if (trappola === 'travi') this.spawn('a_trave', -1, 1050, 0, 0, 0, 170, 30, 10, 'pietra', 90);
      if (trappola === 'ghiaccioli') for (const k of [-1, 0, 1]) { const e = this.spawn('ghiacciolo', -1, clamp(x + k * 110, -WALL + 40, WALL - 40), -640 - (k + 1) * 160, 0, 8.4, 200, 16, 40, 'ghiaccio', 58); e.vy = 8.4; }
      if (trappola === 'meteora') this.spawn('meteora', -1, clamp(x + 120, -WALL + 40, WALL - 40), -760, -1.6, 8, 200, 30, 40, 'vuoto', 78);
    }
  }
  private bodies(f: Fr, g: Fr) {
    const solid = (q: Fr) => !['volo', 'terra', 'ko', 'tenuto', 'sup', 'prende', 'barcolla'].includes(q.st) && !(q.st === 'cast' && (q.ab === 'fulmineo' || q.ab === 'passo' || q.ab === 'scia' || q.ab === 'pestata'));
    if (this.scena || this.boss || !solid(f) || !solid(g) || Math.abs(f.y - g.y) > 110) return;
    const min = clamp(48 * (this.def(0).build.bulk + this.def(1).build.bulk), 84, 98), dx = g.x - f.x;
    if (Math.abs(dx) < min) {
      const p = ((min - Math.abs(dx)) / 2) * 0.85, s = Math.sign(dx) || 1;
      f.x = clamp(f.x - s * p, -WALL + 26, WALL - 26); g.x = clamp(g.x + s * p, -WALL + 26, WALL - 26);
    }
  }

  // ---------------------------------------------------------------- posa
  private pose(f: Fr) {
    const st = this.def(f.i).style, s = this.s;
    let p: Pose;
    switch (f.st) {
      case 'idle': p = idle(st, s.n + f.i * 37); if (f.hp < this.maxHp(f.i) * 0.22) { if (f.fuT > 0) { p.lean -= 4; p.aN -= 14; p.aF -= 14; } else { p.lean += 8; p.bend += 8; p.hy -= 0.03; } } break;
      case 'walk': p = walk(st, f.ph, f.vx * f.dir < 0); break;
      case 'gelo': p = f.pose; break;
      case 'ko': p = f.pose; break;
      default: {
        let t = f.t;
        if (f.clip === 'stordito') t = f.t < 8 ? f.t : 8 + ((f.t - 8) % 52);
        if (f.st === 'cast' && f.ab === 'presa' && f.t >= 200) t = f.t < 300 ? Math.min(14, (f.t - 200)) : 20 + Math.min(8, f.t - 300);
        if (f.clip === 'barcolla') t = f.t < 10 ? f.t : 10 + ((f.t - 10) % 56);
        if (f.st === 'prende' && f.ct === 0) t = Math.min(18, 10 + f.t);
        if (f.st === 'cast' && f.ab === 'pestata') t = f.t < 14 ? f.t : f.t < 900 ? 17 : 25 + Math.min(15, f.t - 900);
        if (f.st === 'cast' && f.ab === 'raffica' && f.t >= 12 && f.t < 50) { const q = (f.t - 12) % 12; p = sample(q < 6 ? 'jab' : 'cross', st, q < 6 ? 6 + q : 5 + q - 6 + 3, this.def(f.i).id); break; }
        if (f.st === 'cast' && f.ab === 'raffica' && f.t >= 50) { p = sample('palm', st, 8 + (f.t - 50), this.def(f.i).id); break; }
        p = sample(f.clip, st, t, this.def(f.i).id);
        if (f.wk && f.st !== 'atk' && f.st !== 'cast' && p.wp === STANCE[st].wp) p.wp += Math.sin(s.n * 0.05) * 3;
        if (f.st === 'volo' && f.clip !== 'voloGiu') p.rot += f.rot;
        if (f.st === 'volo' && f.clip !== 'voloGiu' && f.vy > 0 && f.bnc) p.rot = Math.max(-88, Math.min(p.rot, -70));
      }
    }
    if (f.bt < f.bn) { const k = f.bt / f.bn; p = lerpPose(f.from, p, 1 - (1 - k) * (1 - k)); }
    f.pose = p;
  }
}
