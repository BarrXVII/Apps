// Mostri e boss: corpi scolpiti ad anelli (render/forme.ts), non pile di palle e scatole. Ogni
// creatura ha una sagoma sua: spalle, collo, anche e zampe sono un volume continuo, e pelo,
// placche, stracci e facce ci si appoggiano sopra. Qui stanno gli attrezzi comuni e le creature.
import * as THREE from 'three';
import type { EnemyDef } from '../game/enemies';
import { at, group, shade, type Kit, type Rig } from './models';
import { curve, decal, onProfile, oval, profile, ribbon, sheet, wrap, type LoftOpts, type Profile, type Ring, type V3 } from './forme-corpi';
import { palpebre } from './viso';
import { BONE, IRON, LEATHER, METAL, WOOD, hand, mix } from './umani';
import { annegato, bossAres, bossRatto, cinghiale, ghoul, goblin, mummia, rospo, scheletro, sciamano, topo, troll, yeti } from './mostri2';
import { automa, bossCustode, lanterna, ossario, salamandra } from './mostri4';
import { avvoltoio, bossCristallo, bossGolem, bossSpore, cavaliere, cristallino, diavoletto, falena, fantasma, fungo, golemRoccia, melma, pipistrello, ragno, scorpione, verme, wyrm } from './mostri3';

export type MatOpt = Parameters<Kit['mat']>[1];

export interface Ctx {
  k: Kit;
  def: EnemyDef;
  root: THREE.Group;
  body: THREE.Group;
  c: string;
  a: string;
  sway: THREE.Object3D[];
  wag: THREE.Object3D[];
  spin: THREE.Object3D[];
  /** materiale luminoso che pulsa (occhi, rune, lava) */
  P(col: string, ei?: number): { emissive: string; ei: number };
  done(r: Omit<Rig, 'root' | 'body' | 'mats'>): Rig;
}

// ───────────────────────── attrezzi ─────────────────────────

/** Arto, corno, coda: una curva con i suoi spessori (e, volendo, la luce) da un capo all'altro. */
export function limb(k: Kit, pts: readonly V3[], ws: readonly number[], c: string, o: { m?: MatOpt; seg?: number; flat?: number; l?: readonly number[]; tip?: string; n?: number } & LoftOpts = {}) {
  const n = o.n ?? pts.length - 1;
  const cp = n === pts.length - 1 ? pts : curve(pts, n);
  const at1 = (a: readonly number[], u: number) => {
    const f = u * (a.length - 1);
    const i = Math.min(a.length - 2, Math.floor(f));
    return a.length === 1 ? a[0] : a[i] + (a[i + 1] - a[i]) * (f - i);
  };
  return k.loft(cp.map((p, i): Ring => { const u = i / n; const w = at1(ws, u); return { p, w, d: w * (o.flat ?? 1), l: o.l ? at1(o.l, u) : 1.08 - u * 0.2, c: o.tip && u > 0.72 ? o.tip : undefined }; }), c, o.m, { seg: o.seg ?? 7, side: o.side, a: o.a, b: o.b, folds: o.folds, spin: o.spin });
}

/** Corno, zanna o artiglio: parte grosso, si piega e finisce a punta più chiara. */
export function spike(k: Kit, pts: readonly V3[], w: number, c = BONE, o: { m?: MatOpt; seg?: number; flat?: number; tip?: string } = {}) {
  const n = Math.max(3, pts.length + 1);
  return limb(k, pts, [w, w * 0.8, w * 0.5, 0.004], c, { n, seg: o.seg ?? 5, m: o.m, flat: o.flat, l: [0.78, 1, 1.15, 1.25], tip: o.tip, b: 0.002 });
}

/** Ciuffi di pelo (o aculei) lungo una linea di punti: ogni ciuffo si piega nella direzione data. */
export function tufts(k: Kit, parent: THREE.Object3D, list: readonly (readonly [V3, V3, number])[], c: string, c2 = shade(c, 0.78), seg = 4) {
  list.forEach(([p, d, w], i) => parent.add(k.loft([{ p: [p[0] - d[0] * 0.2, p[1] - d[1] * 0.2, p[2] - d[2] * 0.2], w, l: 0.85 }, { p: [p[0] + d[0] * 0.45, p[1] + d[1] * 0.45, p[2] + d[2] * 0.45], w: w * 0.66 }, { p: [p[0] + d[0], p[1] + d[1], p[2] + d[2]], w: 0.004, l: 1.2 }], i % 2 ? c2 : c, undefined, { seg, b: 0 })));
}

/** Testa scolpita: righe [altezza, larghezza, profondità, avanti, luce] in frazioni di R. */
export function testa(k: Kit, R: number, rows: readonly (readonly [number, number, number, number, number])[], c: string, n = 2.3, seg = 14) {
  const pr = profile(rows.map(([y, w, d, z]) => ({ y, w, d, z, n })));
  const mesh = k.loft(rows.map(([y, w, d, z, l]) => ({ p: [0, y * R, z * R] as V3, w: w * R, d: d * R, n, l })), c, undefined, { seg, a: R * 0.06, b: R * 0.12 });
  const surf = (x: number, y: number) => onProfile(pr, x / R, y / R)[2] * R;
  return { mesh, surf, pr, R };
}

type Surf = (x: number, y: number) => number;

/**
 * Occhi di mostro: incavo scuro, luce che pulsa, pupilla e arcata sopracciliare in rilievo.
 * Tutto segue la superficie del viso, niente blocchi davanti agli occhi.
 */
export function occhi(x: Ctx, head: THREE.Object3D, surf: Surf, o: { x: number; y: number; w: number; h: number; c: string; ei?: number; slit?: boolean; dot?: boolean; tilt?: number; brow?: string; browT?: number; socket?: string; single?: number; pelle?: string }) {
  const { k } = x;
  const tilt = o.tilt ?? 0.3;
  for (const s of o.single ? [o.single] : [-1, 1]) {
    head.add(k.geo(decal(oval(s * o.x, o.y, o.w * 1.35, o.h * 1.4, 2.3, 10, s * tilt), surf, 0.004, o.socket ?? '#120a0c')));
    head.add(k.geo(decal(oval(s * o.x, o.y, o.w, o.h, 2.2, 10, s * tilt), surf, 0.011, o.c), x.P(o.c, o.ei ?? 1.7)));
    if (o.slit) head.add(k.geo(decal(oval(s * o.x, o.y, o.w * 0.16, o.h * 0.9, 2, 6), surf, 0.017, '#16080a')));
    else if (o.dot !== false) head.add(k.geo(decal(oval(s * o.x - s * o.w * 0.12, o.y - o.h * 0.05, o.w * 0.3, o.h * 0.42, 2, 6), surf, 0.017, '#16080a')));
    if (o.brow) {
      // palpebra chiusa: si vede solo quando sbatte gli occhi
      const p = palpebre(head), pel = o.pelle ?? x.c;
      p.add(k.geo(decal(oval(s * o.x, o.y, o.w * 1.38, o.h * 1.45, 2.3, 12, s * tilt), surf, 0.024, pel, (_px, py) => (py > o.y ? 1.08 : 0.86))));
      p.add(k.geo(ribbon([-1, -0.5, 0, 0.5, 1].map((u) => [s * o.x + u * o.w * 1.15, o.y - o.h * 0.35 * (1 - u * u) + s * u * Math.tan(tilt) * o.w * 0.9] as [number, number]), o.h * 0.26, surf, 0.031, '#160c0c', 0.4, 0.4)));
      const t = o.browT ?? o.h * 0.5;
      const Q = (u: number): V3 => { const px = s * (o.x + (u - 0.5) * o.w * 3); const py = o.y + o.h * 1.15 + (u - 0.45) * Math.tan(tilt) * o.w * 3; return [px, py, surf(px, py) + t * 0.15]; };
      head.add(limb(k, [Q(0), Q(0.35), Q(0.7), Q(1)], [t * 0.75, t, t * 0.85, t * 0.25], o.brow, { seg: 5, side: [0, 1, 0], l: [0.95, 1.1, 1.1, 1] }));
    }
  }
}

/** bocca: linea scura coi denti che spuntano; `w` metà larghezza */
export function bocca(k: Kit, head: THREE.Object3D, surf: Surf, y: number, w: number, t: number, teeth: number, up: number, col = '#1c0a0c', bend = -0.2) {
  const L = [-1, -0.5, 0, 0.5, 1].map((u) => [u * w, y + bend * w * u * u] as [number, number]);
  head.add(k.geo(ribbon(L, t, surf, 0.006, col, 0.5, 0.5)));
  for (let i = 0; i < teeth; i++) {
    const u = teeth === 1 ? 0 : -0.8 + (i / (teeth - 1)) * 1.6;
    const px = u * w, py = y + bend * w * u * u;
    const h = t * (i % 2 ? 0.75 : 1.05);
    head.add(k.geo(decal([[px - w * 0.07, py + up * t * 0.45], [px + w * 0.07, py + up * t * 0.45], [px, py + up * t * 0.45 - up * h]], surf, 0.0115, '#f0e6cc')));
  }
}

/** stracci di stoffa che ondeggiano: una falda unica col bordo strappato */
export function stracci(x: Ctx, parent: THREE.Object3D, w: number, len: number, c: string, px: number, py: number, pz: number, o: { bow?: number; back?: boolean; flare?: number; rag?: number } = {}) {
  const g = new THREE.Group();
  const f = o.back ? -1 : 1;
  const n = 8;
  g.add(x.k.geo(sheet((u, v) => {
    const a = (u - 0.5) * 2;
    const rag = v < 0.01 ? (((Math.round(u * n) * 53) % 7) / 7) * len * (o.rag ?? 0.32) : 0;
    return [a * w * (0.5 + (1 - v) * (o.flare ?? 0.12)) * f, -(1 - v) * len + rag, f * (-(a * a) * (o.bow ?? 0.06) + (1 - v) * 0.03 + Math.cos(u * Math.PI * n) * 0.01 * (1 - v))];
  }, n, 4, 0.014, c, (u, v) => (0.66 + v * 0.42) * (Math.cos(u * Math.PI * n) > 0 ? 1.12 : 0.88))));
  x.sway.push(g);
  parent.add(at(g, px, py, pz));
  return g;
}

/** Coda a segmenti: tronchi di cono che si continuano l'uno nell'altro (ogni segmento segue in ritardo). */
export function coda(x: Ctx, parent: THREE.Object3D, n: number, len: number, w: readonly number[], c: string, p: V3, rx: number, bend: number, tip?: (last: THREE.Object3D, len: number) => void, m?: MatOpt) {
  let prev = parent;
  const W = (u: number) => { const f = u * (w.length - 1); const i = Math.min(w.length - 2, Math.floor(f)); return w[i] + (w[i + 1] - w[i]) * (f - i); };
  for (let i = 0; i < n; i++) {
    const r0 = W(i / n), r1 = W((i + 1) / n);
    const s = group(x.k.loft([{ p: [0, r0 * 0.35, 0], w: r0 * 0.93, l: 0.95 }, { p: [0, -len * 0.5, 0], w: (r0 + r1) / 2, l: 1.02 }, { p: [0, -len, 0], w: r1, l: 1.02 }], c, m, { seg: 7 }));
    if (i === 0) at(s, p[0], p[1], p[2], rx, 0, 0);
    else at(s, 0, -len, 0, bend, 0, 0);
    if (i === n - 1) tip?.(s, len);
    prev.add(s);
    prev = s;
    x.wag.push(s);
  }
}

/** Zampa d'animale con spalla o coscia, garretto e piede con gli artigli. `back` piega il garretto all'indietro. */
export function zampa(k: Kit, h: number, w: number, c: string, paw: string, back: boolean, o: { claw?: string; top?: number; foot?: number } = {}) {
  const g = new THREE.Group();
  const t = o.top ?? 1.5;
  const f = o.foot ?? 1;
  g.add(back
    ? limb(k, [[0, h * 0.16, 0.0], [0, -h * 0.18, 0.035 * t], [0, -h * 0.5, -0.015], [0, -h * 0.66, -0.045], [0, -h * 0.9, 0.0]], [w * t * 0.8, w * t * 1.08, w * 0.85, w * 0.62, w * 0.6], c, { seg: 8, flat: 1.25, l: [1.1, 1.05, 0.92, 0.85, 0.75] })
    : limb(k, [[0, h * 0.16, -0.01], [0, -h * 0.12, 0.0], [0, -h * 0.45, -0.012], [0, -h * 0.68, 0.008], [0, -h * 0.9, 0.004]], [w * t * 0.75, w * t * 0.98, w * 0.8, w * 0.64, w * 0.64], c, { seg: 8, flat: 1.2, l: [1.1, 1.05, 0.95, 0.88, 0.78] }));
  g.add(k.loft([{ p: [0, -h + w * 0.42, -w * 0.5], w: w * 0.62 * f, d: w * 0.36 }, { p: [0, -h + w * 0.46, w * 0.25], w: w * 0.85 * f, d: w * 0.46, l: 1.05 }, { p: [0, -h + w * 0.34, w * 1.0], w: w * 0.72 * f, d: w * 0.32, l: 1.12 }], paw, undefined, { seg: 7, a: 0.01, b: 0.012 }));
  if (o.claw) for (const x of [-1, 0, 1]) g.add(spike(k, [[x * w * 0.45 * f, -h + w * 0.34, w * 1.05], [x * w * 0.5 * f, -h + w * 0.24, w * 1.35], [x * w * 0.5 * f, -h + 0.006, w * 1.5]], w * 0.13, o.claw, { seg: 4 }));
  return g;
}

/** Quattro zampe sotto un corpo: `pts` = [x, z] delle anche, prima le anteriori. */
export function zampe(x: Ctx, h: number, w: number, c: string, paw: string, pts: readonly (readonly [number, number])[], o: { claw?: string; top?: number; foot?: number; cBack?: string } = {}) {
  return pts.map(([px, z], i) => {
    const l = at(zampa(x.k, h, w, i > 1 ? (o.cBack ?? c) : c, paw, i > 1, o), px, h, z);
    x.body.add(l);
    return l;
  });
}

/** Orecchio appuntito o tondo: una conchiglia col dentro più chiaro. */
export function orecchio(k: Kit, w: number, h: number, c: string, inner: string, round = false) {
  const g = new THREE.Group();
  const e = (s: number, z: number, lift: number) => (u: number, v: number): V3 => {
    const a = (u - 0.5) * 2;
    const ww = round ? Math.sqrt(Math.max(0, 1 - Math.pow(v * 1.7 - 0.7, 2))) : 1 - Math.pow(v, 1.4);
    return [a * w * s * Math.max(0.02, ww), lift + v * h * s, z - a * a * w * 0.45 * (1 - v * 0.5)];
  };
  g.add(k.geo(sheet(e(1, 0, -0.01), 4, 3, w * 0.28, c, (_u, v) => 0.88 + v * 0.3)));
  g.add(k.geo(sheet(e(0.62, w * 0.14, h * 0.08), 4, 3, 0.004, inner)));
  return g;
}

/** Piede nudo con le dita (o gli artigli). */
export function piede(k: Kit, g: THREE.Object3D, L: number, w: number, c: string, claw: string, toes = 3) {
  g.add(k.loft([{ p: [0, -L + w * 0.5, -w * 1.0], w: w * 0.7, d: w * 0.42, l: 0.8 }, { p: [0, -L + w * 0.62, 0], w: w * 0.95, d: w * 0.56, l: 0.95 }, { p: [0, -L + w * 0.42, w * 1.2], w: w * 1.15, d: w * 0.38, l: 1.08 }], c, undefined, { seg: 8 }));
  for (let i = 0; i < toes; i++) {
    const x = (i - (toes - 1) / 2) * w * (2.0 / toes);
    g.add(k.loft([{ p: [x, -L + w * 0.36, w * 1.05], w: w * 0.36, l: 0.95 }, { p: [x * 1.12, -L + w * 0.3, w * 1.6], w: w * 0.3, l: 1.12 }], c, undefined, { seg: 6 }), spike(k, [[x * 1.12, -L + w * 0.32, w * 1.72], [x * 1.15, -L + w * 0.24, w * 2.0], [x * 1.15, -L + 0.008, w * 2.12]], w * 0.16, claw, { seg: 4 }));
  }
}

export interface Corpo {
  /** altezza dell'anca e distanza tra le gambe */
  legH: number;
  hip: number;
  /** spessori: coscia, ginocchio, polpaccio, caviglia */
  leg: readonly [number, number, number, number];
  /** busto: [altezza, mezza larghezza, mezza profondità, avanti, luce] */
  torso: readonly (readonly [number, number, number, number, number])[];
  /** spalla (x, y) e lunghezza del braccio */
  sh: readonly [number, number];
  arm: number;
  /** spessori: spalla, bicipite, gomito, avambraccio, polso */
  armW: readonly [number, number, number, number, number];
  skin: string;
  /** pelle in ombra (schiena, gambe) */
  dark?: string;
  pants?: string;
  hand?: number;
  handC?: string;
  /** quanto le braccia si allargano dal corpo e pendono in avanti */
  bow?: number;
  fwd?: number;
  squad?: number;
}

/** Corpo a due gambe di qualsiasi stazza: orchi, troll, ghoul, annegati, yeti. Restituisce le parti da animare. */
export function corpo(x: Ctx, o: Corpo) {
  const { k, body } = x;
  const P = profile(o.torso.map(([y, w, d, z]) => ({ y, w, d, z, n: o.squad ?? 2.4 })));
  body.add(k.loft(o.torso.map(([y, w, d, z, l]) => ({ p: [0, y, z] as V3, w, d, n: o.squad ?? 2.4, l })), o.skin, undefined, { seg: 14 }));
  const [t0, t1, t2, t3] = o.leg;
  const leg = (s: number) => {
    const L = o.legH;
    const g = group(limb(k, [[0, 0.05, 0], [s * 0.008, -L * 0.2, 0.01], [s * 0.012, -L * 0.46, 0.02], [s * 0.006, -L * 0.66, -0.006], [0, -L * 0.9, -0.004]], [t0 * 0.95, t0, t1, t2, t3], o.pants ?? o.dark ?? o.skin, { seg: 8, flat: 1.1, l: [0.95, 1.02, 0.98, 0.86, 0.76] }));
    return at(g, s * o.hip, L, 0);
  };
  const legL = leg(-1);
  const legR = leg(1);
  const bow = o.bow ?? 0.03;
  const fw = o.fwd ?? 0;
  const arm = (s: number) => {
    const A = o.arm;
    const w = o.armW;
    const g = new THREE.Group();
    g.add(limb(k, [[-s * w[0] * 0.5, w[0] * 0.35, -0.01], [0, 0, 0], [s * bow, -A * 0.26, fw * 0.1], [s * bow * 1.2, -A * 0.47, -0.012 + fw * 0.2], [s * bow * 0.8, -A * 0.64, 0.012 + fw * 0.6], [0, -A * 0.88, 0.014 + fw]], [w[0] * 0.8, w[0], w[1], w[2], w[3], w[4]], o.skin, { seg: 9, l: [1.15, 1.16, 1.02, 0.95, 0.94, 0.82] }));
    if (o.hand !== 0) {
      const h = hand(k, s, 0, o.handC ?? mix(o.skin, shade(o.skin, 0.7), 0.4), undefined, o.hand ?? 1);
      g.add(at(h, 0, -A * 0.87, 0.01 + fw));
    }
    return at(g, s * o.sh[0], o.sh[1], 0);
  };
  const armL = arm(-1);
  const armR = arm(1);
  body.add(legL, legR, armL, armR);
  const on = (px: number, y: number, l = 0.008, f = 1) => onProfile(P, px, y, l, f);
  return { P, on, legL, legR, armL, armR, wristY: -o.arm * 0.88 };
}

/** cintura (o fascia) che gira attorno al busto */
export function cinta(k: Kit, P: Profile, y0: number, y1: number, l: number, c: string, m?: MatOpt) {
  return k.geo(wrap(P, [y0, (y0 + y1) / 2, y1], l, c, { a: 0.001, b: 0.001, tone: (_y, i) => ({ l: [0.8, 1.15, 0.98][i] }) }), m);
}

/** cinghia di traverso che segue il busto */
export function cinghia(k: Kit, on: (x: number, y: number, l?: number, f?: number) => V3, x0: number, y0: number, x1: number, y1: number, w: number, c: string, l = 0.012, front = 1) {
  return k.geo(sheet((u, v) => { const L = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; const o = (u - 0.5) * w * front; return on(x0 + (x1 - x0) * v + nx * o, y0 + (y1 - y0) * v + ny * o, l, front); }, 1, 7, 0.016, c, (_u, v) => 0.85 + v * 0.3));
}

// ───────────────────────── creature ─────────────────────────

/** Lupo: petto profondo e vita stretta, collo folto, muso lungo; il manto è scuro sopra e chiaro sotto. */
function lupo(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const dark = shade(c, 0.6), light = mix(c, '#fff4e0', 0.32), belly = mix(c, '#fff8ea', 0.5);
  // corpo unico dal bacino al collo
  body.add(k.loft([
    { p: [0, 0.52, -0.46], w: 0.075, d: 0.09, l: 0.85 },
    { p: [0, 0.545, -0.36], w: 0.128, d: 0.145, l: 0.95 },
    { p: [0, 0.545, -0.2], w: 0.125, d: 0.138 },
    { p: [0, 0.54, -0.04], w: 0.132, d: 0.15 },
    { p: [0, 0.535, 0.12], w: 0.17, d: 0.2, l: 1.04 },
    { p: [0, 0.565, 0.27], w: 0.172, d: 0.205, l: 1.06 },
    { p: [0, 0.645, 0.38], w: 0.135, d: 0.165, l: 1.06 },
    { p: [0, 0.72, 0.47], w: 0.1, d: 0.12, l: 1.04 },
  ], c, undefined, { seg: 10 }));
  // ventre e petto chiari
  body.add(k.loft([{ p: [0, 0.445, -0.24], w: 0.075, d: 0.05 }, { p: [0, 0.405, 0.02], w: 0.095, d: 0.055 }, { p: [0, 0.4, 0.2], w: 0.115, d: 0.09 }, { p: [0, 0.5, 0.39], w: 0.1, d: 0.1 }, { p: [0, 0.62, 0.46], w: 0.08, d: 0.07 }], belly, undefined, { seg: 8 }));
  // il dorso è ciò che si vede dal gioco: fianchi chiari, una sella quasi nera a punta e la criniera larga
  body.add(k.loft([{ p: [0, 0.6, -0.45], w: 0.05, d: 0.05 }, { p: [0, 0.65, -0.32], w: 0.09, d: 0.055 }, { p: [0, 0.65, -0.17], w: 0.07, d: 0.052 }, { p: [0, 0.665, -0.02], w: 0.105, d: 0.06 }, { p: [0, 0.725, 0.14], w: 0.15, d: 0.075 }, { p: [0, 0.79, 0.3], w: 0.14, d: 0.07 }], shade(c, 0.4), undefined, { seg: 7 }));
  for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.085, 0.6, -0.36], w: 0.03, d: 0.05 }, { p: [s * 0.1, 0.59, -0.18], w: 0.035, d: 0.055 }, { p: [s * 0.13, 0.6, 0.05], w: 0.04, d: 0.06 }, { p: [s * 0.15, 0.62, 0.2], w: 0.035, d: 0.05 }], light, undefined, { seg: 6 }));
  // criniera: un solo collare di pelo largo e chiaro a pieghe, e poche lame scure sulla schiena
  // (tanti ciuffi piccoli, dall'alto, diventano rumore: qui contano tre fasce nette)
  body.add(k.loft([{ p: [0, 0.6, 0.17], w: 0.225, d: 0.245, f: 0.13, l: 0.72 }, { p: [0, 0.65, 0.29], w: 0.2, d: 0.215, f: 0.1, l: 1 }, { p: [0, 0.71, 0.42], w: 0.135, d: 0.15, f: 0.04, l: 1.15 }], mix(c, '#ffffff', 0.34), undefined, { seg: 22, folds: 11, a: 0.0, b: 0.0 }));
  body.add(k.loft([{ p: [0, 0.79, 0.12], w: 0.105, d: 0.05 }, { p: [0, 0.86, 0.26], w: 0.115, d: 0.05 }, { p: [0, 0.87, 0.4], w: 0.06, d: 0.035 }], shade(c, 0.36), undefined, { seg: 7 }));
  tufts(k, body, [[0.16, 0.86, 0.15], [-0.02, 0.73, 0.12], [-0.2, 0.7, 0.1]].map(([z, y, h]) => [[0, y - 0.02, z], [0, h, -0.15], 0.085] as [V3, V3, number]), shade(c, 0.36), shade(c, 0.42));
  // testa: cranio largo, stop marcato e muso che si stringe
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0.0, -0.13], w: 0.1, d: 0.1, l: 0.9 }, { p: [0, 0.02, -0.04], w: 0.138, d: 0.125 }, { p: [0, 0.015, 0.06], w: 0.128, d: 0.112, l: 1.05 }, { p: [0, -0.018, 0.14], w: 0.078, d: 0.072, l: 1.08 }, { p: [0, -0.032, 0.25], w: 0.06, d: 0.05, l: 1.06 }, { p: [0, -0.036, 0.34], w: 0.045, d: 0.038 }], c, undefined, { seg: 9 }));
  head.add(k.loft([{ p: [0, -0.052, 0.1], w: 0.082, d: 0.05 }, { p: [0, -0.058, 0.23], w: 0.063, d: 0.038 }, { p: [0, -0.055, 0.34], w: 0.045, d: 0.03 }], belly, undefined, { seg: 7 }));
  head.add(k.loft([{ p: [0, 0.055, -0.12], w: 0.085, d: 0.075 }, { p: [0, 0.075, 0.0], w: 0.1, d: 0.075 }, { p: [0, 0.045, 0.12], w: 0.045, d: 0.045 }, { p: [0, 0.008, 0.27], w: 0.026, d: 0.022 }], dark, undefined, { seg: 7 }));
  head.add(at(k.sph(0.03, '#15101a', { rough: 0.35 }, 7), 0, -0.012, 0.372));
  for (const s of [-1, 1]) {
    head.add(at(orecchio(k, 0.056, 0.17, dark, '#a86c6c'), s * 0.082, 0.1, -0.055, -0.12, s * 0.35, -s * 0.2));
    // occhi obliqui sotto l'arcata
    head.add(k.loft([{ p: [s * 0.05, 0.05, 0.118], w: 0.016 }, { p: [s * 0.084, 0.068, 0.092], w: 0.025 }, { p: [s * 0.118, 0.088, 0.05], w: 0.012 }], a, x.P(a, 1.9), { seg: 6 }));
    head.add(limb(k, [[s * 0.026, 0.072, 0.118], [s * 0.078, 0.1, 0.086], [s * 0.126, 0.124, 0.03]], [0.014, 0.018, 0.01], shade(c, 0.42), { seg: 5 }));
    head.add(spike(k, [[s * 0.036, -0.072, 0.305], [s * 0.038, -0.1, 0.312], [s * 0.036, -0.13, 0.305]], 0.013, '#f6eed8', { seg: 4 }));
    tufts(k, head, [[[s * 0.115, -0.02, 0.0], [s * 0.07, -0.055, -0.06], 0.045], [[s * 0.1, -0.065, 0.01], [s * 0.04, -0.075, -0.05], 0.04]], light, c);
  }
  const jaw = group(k.loft([{ p: [0, 0, 0.0], w: 0.07, d: 0.034, l: 0.85 }, { p: [0, -0.004, 0.13], w: 0.055, d: 0.026 }, { p: [0, 0.004, 0.24], w: 0.038, d: 0.02, l: 1.1 }], belly, undefined, { seg: 7 }), k.loft([{ p: [0, 0.018, 0.02], w: 0.045, d: 0.012 }, { p: [0, 0.018, 0.21], w: 0.026, d: 0.01 }], '#8a2c38', undefined, { seg: 6 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.028, 0.012, 0.215], [s * 0.029, 0.036, 0.22], [s * 0.027, 0.058, 0.215]], 0.011, '#f6eed8', { seg: 4 }));
  at(jaw, 0, -0.095, 0.075);
  head.add(jaw);
  at(head, 0, 0.77, 0.5, 0.1, 0, 0);
  body.add(head);
  coda(x, body, 3, 0.16, [0.05, 0.092, 0.095, 0.05], c, [0, 0.6, -0.44], 2.25, -0.25, (s, len) => { s.add(k.loft([{ p: [0, -len + 0.01, 0], w: 0.052 }, { p: [0, -len - 0.06, 0], w: 0.034, l: 1.1 }, { p: [0, -len - 0.12, 0], w: 0.004 }], belly, undefined, { seg: 7 })); });
  const legs = zampe(x, 0.4, 0.056, c, light, [[-0.105, 0.25], [0.105, 0.25], [-0.105, -0.33], [0.105, -0.33]], { claw: '#2a2226', cBack: shade(c, 0.9) });
  return x.done({ head, jaw, extraLegs: legs, height: 0.95, hover: 0, kind: 'quadrupede', style: 'morso' });
}

/** Orco: schiena enorme e gobba, testa incassata con la mascella a cassetto, zanne, clava chiodata. */
function orco(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const dark = shade(c, 0.72);
  const pants = '#4a3426';
  const b = corpo(x, {
    legH: 0.46, hip: 0.19, leg: [0.13, 0.105, 0.105, 0.085], pants,
    torso: [[0.4, 0.26, 0.2, 0, 0.7], [0.5, 0.33, 0.26, 0.02, 0.82], [0.68, 0.37, 0.3, 0.05, 0.92], [0.88, 0.4, 0.29, 0.03, 1.04], [1.06, 0.43, 0.27, -0.02, 1.12], [1.2, 0.36, 0.23, -0.04, 1.18], [1.29, 0.17, 0.16, -0.02, 1.1]],
    sh: [0.46, 1.08], arm: 0.72, armW: [0.15, 0.125, 0.085, 0.125, 0.082], skin: c, dark, hand: 1.7, bow: 0.05, fwd: 0.05, squad: 2.3,
  });
  const { P, on } = b;
  // petto e addome: pettorali in luce, ombra sotto e ombelico
  for (const s of [-1, 1]) body.add(k.geo(sheet((u, v) => on((s * 0.17 + (u - 0.5) * 0.27) * 1, 0.9 + v * 0.17 - Math.pow((u - 0.5) * 2, 2) * 0.03, 0.012 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.035), 4, 4, 0.02, mix(c, '#f0f0a0', 0.08), (_u, v) => 0.78 + v * 0.36)));
  body.add(k.geo(decal(oval(0, 0.62, 0.024, 0.032, 2, 7), (px, y) => on(px, y, 0)[2], 0.01, shade(c, 0.4))));
  // cicatrici di tre artigli sul ventre
  for (let i = 0; i < 3; i++) body.add(k.geo(ribbon([[0.1 + i * 0.05, 0.84 - i * 0.012], [0.13 + i * 0.05, 0.77 - i * 0.012], [0.17 + i * 0.05, 0.71 - i * 0.012]], 0.018, (px, y) => on(px, y, 0)[2], 0.008, '#a83a34', 0.2, 0.2)));
  // cinturone col teschio, falda di cuoio e pelliccia
  body.add(cinta(k, P, 0.43, 0.54, 0.03, a));
  stracci(x, body, 0.42, 0.34, mix(a, '#3a2418', 0.35), 0, 0.46, 0.27, { bow: 0.1 });
  stracci(x, body, 0.44, 0.32, mix(a, '#3a2418', 0.5), 0, 0.46, -0.22, { bow: 0.08, back: true });
  body.add(k.loft([{ p: on(0, 0.485, 0.03), w: 0.07, d: 0.062 }, { p: on(0, 0.485, 0.05), w: 0.058, d: 0.05, l: 1.2 }], '#8a8f9a', METAL, { seg: 8 }), at(k.sph(0.032, BONE, {}, 7), ...on(0, 0.49, 0.062)));
  for (const s of [-1, 1]) body.add(k.geo(decal(oval(s * 0.012, 0.492, 0.008, 0.01, 2, 5), () => on(0, 0.49, 0.062)[2] + 0.027, 0.008, '#1a1010')));
  body.add(cinghia(k, on, -0.34, 1.16, 0.3, 0.52, 0.075, LEATHER), cinghia(k, on, -0.34, 1.16, 0.3, 0.52, 0.075, LEATHER, 0.012, -1));
  for (const t of [0.25, 0.5, 0.75]) body.add(at(k.sph(0.018, '#b8a070', METAL, 5), ...on(-0.34 + 0.64 * t, 1.16 - 0.64 * t, 0.02)));
  // stivali fasciati
  for (const l of [b.legL, b.legR]) {
    l.add(k.loft([{ p: [0, -0.4, 0], w: 0.1, l: 0.8 }, { p: [0, -0.3, -0.002], w: 0.112 }, { p: [0, -0.25, 0], w: 0.125, l: 1.15 }], '#5e4630', undefined, { seg: 8, a: 0.001, b: 0.001 }));
    for (const y of [-0.36, -0.3]) l.add(k.loft([{ p: [0, y - 0.014, 0], w: 0.112 }, { p: [0, y + 0.014, 0], w: 0.114 }], '#c8b088', undefined, { seg: 8, a: 0.001, b: 0.001 }));
    l.add(k.loft([{ p: [0, -0.4, -0.1], w: 0.08, d: 0.05, l: 0.8 }, { p: [0, -0.385, 0.03], w: 0.105, d: 0.075 }, { p: [0, -0.4, 0.16], w: 0.11, d: 0.055, l: 1.1 }, { p: [0, -0.415, 0.22], w: 0.075, d: 0.036, l: 1.2 }], '#5e4630', undefined, { seg: 8 }), k.loft([{ p: [0, -0.448, -0.11], w: 0.085, d: 0.014 }, { p: [0, -0.448, 0.1], w: 0.12, d: 0.014 }, { p: [0, -0.448, 0.23], w: 0.08, d: 0.014 }], '#241a14', undefined, { seg: 6 }));
  }
  // bracciali e spallacci: teschio di bestia a destra, cuoio chiodato a sinistra
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) {
    g.add(k.loft([{ p: [s * 0.02, -0.57, 0.05], w: 0.1, l: 0.8 }, { p: [s * 0.04, -0.46, 0.035], w: 0.136, l: 1.1 }], LEATHER, undefined, { seg: 9, a: 0.001, b: 0.001 }));
    for (const y of [-0.55, -0.48]) g.add(k.loft([{ p: [s * 0.025, y - 0.012, 0.045], w: 0.122 }, { p: [s * 0.03, y + 0.012, 0.043], w: 0.126 }], '#c8b088', undefined, { seg: 9, a: 0.001, b: 0.001 }));
    const p = new THREE.Group();
    at(p, s * 0.02, 0.02, 0, 0, 0, -s * 0.3);
    p.add(k.loft([{ p: [0, -0.1, 0], w: 0.17, d: 0.18, l: 0.7 }, { p: [0, 0.0, 0], w: 0.185, d: 0.195 }, { p: [0, 0.09, 0], w: 0.12, d: 0.135, l: 1.2 }], s > 0 ? BONE : '#3a2c26', undefined, { seg: 9, a: 0.001 }));
    for (const z of [-0.09, 0, 0.09]) p.add(spike(k, [[s * 0.07, 0.07, z], [s * 0.13, 0.17, z * 1.2], [s * 0.13, 0.27, z * 1.3]], 0.034, s > 0 ? shade(BONE, 1.05) : '#9aa0ac', { m: s > 0 ? undefined : METAL }));
    if (s > 0) for (const q of [-1, 1]) p.add(k.loft([{ p: [0.09 + q * 0.0, 0.0, 0.155], w: 0.001 }, { p: [0.04 + q * 0.05, -0.015, 0.178], w: 0.024 }, { p: [0.04 + q * 0.05, -0.015, 0.186], w: 0.02 }], '#1a1010', undefined, { seg: 6 }));
    g.add(p);
  }
  // testa: fronte bassa, arcata pesante, mascella larga
  const head = new THREE.Group();
  const R = 0.2;
  const T = testa(k, R, [[-0.85, 0.6, 0.55, 0.3, 0.8], [-0.55, 0.98, 0.86, 0.22, 0.94], [-0.15, 1.02, 0.95, 0.08, 1.02], [0.25, 0.98, 0.94, 0, 1.08], [0.62, 0.8, 0.8, -0.05, 1.14], [0.9, 0.45, 0.48, -0.08, 1.18]], c, 2.5);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.42 * R, y: 0.1 * R, w: 0.21 * R, h: 0.15 * R, c: '#ffd23f', tilt: 0.28, brow: dark, browT: 0.17 * R });
  head.add(k.loft([{ p: [0, 0.12 * R, 0.92 * R], w: 0.1 * R }, { p: [0, -0.12 * R, 1.16 * R], w: 0.22 * R, d: 0.17 * R, l: 1.1 }, { p: [0, -0.26 * R, 1.06 * R], w: 0.19 * R, d: 0.12 * R, l: 0.78 }], c, undefined, { seg: 7 }));
  for (const s of [-1, 1]) {
    // orecchie a punta che escono di lato, una con l'anello
    head.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.92 + t * 0.95) * R, (0.05 + (v - 0.5) * 0.62 * (1 - t) + t * 0.32) * R, (-0.05 - t * 0.35) * R]; }, 3, 2, 0.12 * R, c, (u) => 0.8 + (s > 0 ? u : 1 - u) * 0.35)));
    head.add(k.geo(decal(oval(s * 0.1 * R, -0.2 * R, 0.05 * R, 0.04 * R, 2, 5), () => 1.12 * R, 0.004 + 0.02 * R, '#1c0f0c')));
  }
  head.add(at(k.mesh(new THREE.TorusGeometry(0.032, 0.008, 4, 8), '#d8b040', METAL), 0.32, 0.03, -0.045, 0, 0.6, 0));
  // cresta legata
  head.add(k.loft([{ p: [0, 0.92 * R, -0.12 * R], w: 0.05 }, { p: [0, 1.15 * R, -0.16 * R], w: 0.036 }], '#8a5a2b', undefined, { seg: 7 }), limb(k, [[0, 1.1 * R, -0.15 * R], [0, 1.6 * R, -0.3 * R], [0, 1.7 * R, -0.85 * R], [0, 1.2 * R, -1.25 * R]], [0.03, 0.055, 0.045, 0.004], '#2a1c18', { n: 6, seg: 6 }));
  const jaw = group(k.loft([{ p: [0, -0.012, -0.02], w: 0.165, d: 0.045, l: 0.75 }, { p: [0, -0.012, 0.07], w: 0.158, d: 0.052 }, { p: [0, -0.004, 0.13], w: 0.11, d: 0.042, l: 1.12 }], c, undefined, { seg: 9 }), k.loft([{ p: [0, 0.03, 0.0], w: 0.12, d: 0.01 }, { p: [0, 0.03, 0.11], w: 0.085, d: 0.01 }], '#4a1418', undefined, { seg: 7 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.09, 0.015, 0.11], [s * 0.108, 0.075, 0.125], [s * 0.1, 0.14, 0.11]], 0.026, '#f0e6cc', { seg: 6 }));
  for (const u of [-0.045, 0, 0.045]) jaw.add(spike(k, [[u, 0.02, 0.132], [u, 0.038, 0.136], [u, 0.055, 0.133]], 0.013, '#e8dcc0', { seg: 4 }));
  at(jaw, 0, -0.13, 0.065);
  head.add(jaw);
  at(head, 0, 1.36, 0.13, 0.02, 0, 0);
  body.add(head);
  // clava: tronco nodoso coi chiodi e una fascia di ferro
  const club = group(limb(k, [[0, 0.1, 0], [0, -0.1, 0], [0.01, -0.34, 0], [-0.01, -0.58, 0], [0, -0.74, 0]], [0.032, 0.036, 0.062, 0.115, 0.09], WOOD, { seg: 8, l: [0.8, 0.9, 1, 1.12, 1.2] }), k.loft([{ p: [0, -0.4, 0], w: 0.088 }, { p: [0, -0.45, 0], w: 0.098 }], IRON, METAL, { seg: 8, a: 0.001, b: 0.001 }), k.loft([{ p: [0, 0.08, 0], w: 0.042 }, { p: [0, -0.06, 0], w: 0.042 }], LEATHER, undefined, { seg: 7 }));
  for (let i = 0; i < 7; i++) { const an = i * 2.4, y = -0.52 - (i % 3) * 0.075; club.add(spike(k, [[Math.cos(an) * 0.09, y, Math.sin(an) * 0.09], [Math.cos(an) * 0.13, y - 0.005, Math.sin(an) * 0.13], [Math.cos(an) * 0.175, y - 0.01, Math.sin(an) * 0.175]], 0.02, '#aab0bc', { m: METAL, seg: 4 })); }
  at(club, 0, b.wristY - 0.08, 0.1, -Math.PI / 2.6, 0, 0);
  b.armR.add(club);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 1.6, hover: 0, kind: 'umano', style: 'schianto' });
}

/**
 * Misure: ogni creatura è alta e larga come nella versione di prima (colpi e ingombri del gioco
 * non cambiano con il modello). Il fattore corregge le proporzioni nuove; chi manca vale 1.
 */
const MISURA: Record<string, number> = {
  scheletro: 0.94, arciere: 0.93, sciamano: 0.92, ragno: 0.93, rospo: 0.9, ghoul: 0.85, diavoletto: 0.93, scorpione: 0.86, mummia: 0.92, avvoltoio: 0.84,
  fungo: 0.83, troll: 0.92, verme: 0.92, lupo: 0.95, annegato: 0.95, 'boss-ratto': 1.08, 'boss-cavaliere': 0.88, 'boss-ragno': 0.92, 'boss-scorpione': 0.88,
  'boss-wyrm': 1.13, 'boss-spore': 1.05, 'boss-troll': 0.92, 'boss-cristallo': 1.07, 'boss-verme': 0.94, 'boss-ares': 1.2, 'boss-golem': 1.07,
};

export function creatura(x: Ctx): Rig {
  // una forma sconosciuta prende il goblin
  const rig = (MOSTRI[x.def.shape] ?? goblin)(x);
  rig.body.scale.multiplyScalar(MISURA[x.def.shape] ?? 1);
  return rig;
}

export const MOSTRI: Partial<Record<string, (x: Ctx) => Rig>> = {
  lupo,
  orco,
  cinghiale,
  topo,
  rospo,
  goblin,
  troll,
  'boss-troll': troll,
  ghoul,
  annegato,
  yeti,
  sciamano,
  scheletro,
  arciere: scheletro,
  mummia,
  'boss-ratto': bossRatto,
  'boss-ares': bossAres,
  pipistrello,
  diavoletto,
  avvoltoio,
  falena,
  'golem-roccia': golemRoccia,
  'boss-golem': bossGolem,
  salamandra,
  ossario,
  lanterna,
  automa,
  'boss-custode': bossCustode,
  cristallino,
  'boss-cristallo': bossCristallo,
  melma,
  fungo,
  'boss-spore': bossSpore,
  verme,
  'boss-verme': verme,
  ragno,
  'boss-ragno': ragno,
  scorpione,
  'boss-scorpione': scorpione,
  fantasma,
  'boss-cavaliere': cavaliere,
  'boss-wyrm': wyrm,
};
