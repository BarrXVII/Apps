import { foglioVuoto } from './pix';
import { DEG, TAU, clamp, lerp, mix, rgba, type V } from '../core/util';
import type { Joints } from '../anim/rig';
import { ELEM, type FighterDef, type FighterId } from '../game/fighters';
import type { WeaponKind } from '../game/moves';
import { Chain } from './cloth';

type Ctx = CanvasRenderingContext2D;

/** Colori di un personaggio; ogni variante sbloccabile ne cambia alcuni. */
export interface Skin { skin: string; hair: string; a: string; b: string; c: string; d: string; glow: string }
const S = (skin: string, hair: string, a: string, b: string, c: string, d: string, glow: string): Skin => ({ skin, hair, a, b, c, d, glow });
/** a tessuto principale, b secondo tessuto, c accento, d cuoio e metallo */
export const SKINS: Record<FighterId, Skin[]> = {
  kael: [S('#d99a6c', '#3a1512', '#2b2430', '#1c1820', '#d8352a', '#e9d9c0', '#ff7a1f'), S('#8a5638', '#20202a', '#e8e2d6', '#b9b0a2', '#ff9d1c', '#5b4636', '#ffb02e'), S('#c98f6b', '#e9ecf2', '#16324f', '#0e2035', '#35c4ff', '#d7e4ef', '#35c4ff')],
  nyx: [S('#e4b79a', '#241a33', '#2a2140', '#191329', '#9a4dff', '#5d5470', '#b36bff'), S('#c98f6b', '#c8203c', '#1c1c22', '#101014', '#ff3355', '#6a6a78', '#ff3355'), S('#8a5638', '#f0f0f6', '#d9dbe6', '#a8acc0', '#35d0b0', '#4b5064', '#35d0b0')],
  boro: [S('#b97b52', '#c2571f', '#5d4030', '#3f2b21', '#c98a4b', '#7d8088', '#ffb35a'), S('#7f8a94', '#2f3a44', '#39424a', '#252c33', '#59c1a7', '#a5b0b8', '#59f0c5'), S('#d9a27c', '#ece5d8', '#7d2230', '#54151f', '#e8c34a', '#b48b3c', '#ffd35a')],
  vesna: [S('#f2cdb8', '#dfe9f7', '#4d86c9', '#2b5593', '#d6f1ff', '#e9f3fb', '#7fdcff'), S('#d9a27c', '#1f2440', '#2b2350', '#1b1636', '#b58bff', '#d9d1f2', '#b58bff'), S('#f2cdb8', '#f2b8c9', '#f0f3f8', '#c4cbd8', '#ff7ba3', '#ffffff', '#ff9dc0')],
  volt: [S('#cf9a74', '#28d9e8', '#262a33', '#171a21', '#ffd52e', '#8f99a8', '#ffe04a'), S('#8a5638', '#ff4fa0', '#1d2340', '#12162b', '#ff4fa0', '#a8b0c8', '#ff6fc0'), S('#cf9a74', '#9dff4a', '#e6e8ec', '#b4b9c2', '#57d92e', '#5a626e', '#9dff4a')],
  oryn: [S('#c98f64', '#f0ede6', '#d9782a', '#a9511a', '#7a2f1c', '#caa14c', '#8ff5d2'), S('#a86f49', '#d9d9e2', '#2f6e62', '#1d4c44', '#e8c34a', '#8d6b34', '#8ff5d2'), S('#c98f64', '#2c2c34', '#d8d2c2', '#a9a290', '#b0262e', '#6e5a3a', '#ffe9a8')],
  mirta: [S('#a8683f', '#3a1f14', '#4a7a2c', '#2f5520', '#b7e04a', '#7a5230', '#9dff4a'), S('#c98f6b', '#e06a2c', '#8a3a1c', '#5f2512', '#ffb52e', '#54402c', '#ffb52e'), S('#8a5638', '#d94f9a', '#5a2c6e', '#3c1c4c', '#ff8fd0', '#6b5a78', '#ff8fd0')],
  kenji: [S('#dba783', '#17151c', '#ece6dc', '#c4bbad', '#c81e3a', '#2a2430', '#ff3f5a'), S('#dba783', '#e8e8ee', '#22242e', '#15161d', '#35c4ff', '#8e96a6', '#35c4ff'), S('#b97b52', '#4a2416', '#3c5a46', '#28402f', '#e8c34a', '#2d2620', '#ffe04a')],
  marea: [S('#b87a56', '#0f7d8c', '#12609a', '#0c4270', '#5cf0e0', '#d9b978', '#38e0ff'), S('#e4b79a', '#ff7a5c', '#e85a4a', '#b23a34', '#ffd9a0', '#f3e2c4', '#ffa06a'), S('#8a5638', '#dfe9f7', '#4a3a9a', '#2f256b', '#b58bff', '#c7c0e8', '#9d8bff')],
  toro: [S('#b9764c', '#17151c', '#c81e2e', '#8a121f', '#ffc22e', '#f3e2c4', '#ffc22e'), S('#d99a6c', '#17151c', '#1c5fc8', '#123f8a', '#f0f0f6', '#d8dce6', '#7fc8ff'), S('#8a5638', '#17151c', '#1f9c56', '#146b3a', '#ff7a1f', '#f3e2c4', '#7dffa8')],
  azrak: [S('#5a3a6e', '#1a0f24', '#2a1a38', '#180e22', '#e0359d', '#6e5a86', '#ff4fc0'), S('#3a5a4e', '#0f241c', '#1a382c', '#0e2219', '#35e09a', '#5a8674', '#4fffb0'), S('#8a8a96', '#24242c', '#d9d4cc', '#a8a298', '#e8b34a', '#f0e8d8', '#ffd35a')],
  zaira: [S('#9c5f3c', '#5a2a1c', '#1f6f74', '#14484f', '#ffb347', '#c9c3b8', '#4ff0d8'), S('#d9a27c', '#f0e6d2', '#8a2f3a', '#5c1c28', '#ffe08a', '#6a5a50', '#ffb347'), S('#6e4028', '#17151c', '#e8dcc0', '#b5a27e', '#d8432f', '#7a5230', '#ff7a4a')],
  fosco: [S('#e8d2c4', '#2a1420', '#6e1838', '#2a1626', '#f0788c', '#f4ece0', '#ff8fa4'), S('#cfc4d8', '#e8e4f0', '#2c3560', '#171c38', '#8fb4ff', '#e9e4d6', '#8fb4ff'), S('#b98a6a', '#17151c', '#e9e2d2', '#5a4a3a', '#e0a83a', '#3a2a24', '#ffd35a')],
  sahir: [S('#8a5434', '#2a1812', '#c89a4c', '#8a6428', '#e4552e', '#f2dfb4', '#ffd98a'), S('#5e3a28', '#17151c', '#3a5a8a', '#24395c', '#ffd23d', '#e8e2d4', '#9fd0ff'), S('#c98f64', '#6a4020', '#7a3a52', '#4e2236', '#7fe0c0', '#f0e4d0', '#7fe0c0')],
  dissa: [S('#e4b79a', '#ff4fb0', '#241c30', '#15101e', '#8f5cff', '#c3ccda', '#ff5cc8'), S('#8a5638', '#5cff9a', '#2a2a30', '#17171c', '#5cff9a', '#d8c060', '#8affb8'), S('#f2cdb8', '#ffd23d', '#8a1c2c', '#54101c', '#2fb8ff', '#d0d6e2', '#7fd8ff')],
  ora: [S('#d9b8a4', '#dfe4f6', '#3a48a8', '#222a6e', '#e8c660', '#f0eee6', '#a8beff'), S('#8a5638', '#17151c', '#7a2a6a', '#4c1844', '#f0b0d8', '#f0e4ec', '#ff9de0'), S('#c98f6b', '#a8522c', '#2a6a5a', '#184438', '#f0e0a0', '#e8efe8', '#9fffd8')],
};
export const FEMALE = new Set<FighterId>(['nyx', 'vesna', 'mirta', 'marea', 'zaira', 'dissa', 'ora']);
/** i colori di chi combatte: una variante del lottatore, o quelli scelti da chi l'ha creato */
export const pelle = (id: FighterId, sk: number, tinte?: string[]): Skin => (tinte ? S(tinte[0], tinte[1], tinte[2], tinte[3], tinte[4], tinte[5], tinte[6]) : SKINS[id][sk] ?? SKINS[id][0]);

/** Un arto come tubo morbido: centro, normali e profilo dei muscoli lungo tutta la lunghezza. */
interface Tube { p: V[]; n: V[]; f: number[]; b: number[]; len: number }
type Prof = [number, number, number][]; // t, davanti, dietro
const at = (pr: Prof, t: number): [number, number] => {
  for (let i = 1; i < pr.length; i++) if (t <= pr[i][0]) {
    const a = pr[i - 1], b = pr[i]; let k = (t - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k);
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  }
  const l = pr[pr.length - 1]; return [l[1], l[2]];
};
const LEG: Prof = [[0, 12, 13], [0.14, 14.5, 14], [0.3, 13.5, 11.5], [0.45, 9.6, 8.6], [0.52, 9.4, 8], [0.63, 7.4, 11], [0.72, 6.8, 10], [0.86, 5.6, 6.2], [1, 5.2, 5.6]];
const ARM: Prof = [[0, 8.5, 9.5], [0.1, 11, 11.5], [0.27, 9.4, 9.2], [0.44, 6.4, 6.6], [0.52, 6.6, 6.6], [0.62, 7.9, 7.4], [0.8, 5.9, 5.6], [1, 4.3, 4.3]];

const N = 7;
function tube(a: V, m: V, c: V, pr: Prof, k: number): Tube {
  const p: V[] = [], t: number[] = [];
  // due ossa con l'angolo smussato vicino all'articolazione
  const q = 0.72, m1 = { x: lerp(a.x, m.x, q), y: lerp(a.y, m.y, q) }, m2 = { x: lerp(c.x, m.x, q), y: lerp(c.y, m.y, q) };
  const e = (s: number) => ({ x: lerp(m.x, (m1.x + m2.x) / 2, s), y: lerp(m.y, (m1.y + m2.y) / 2, s) });
  for (let i = 0; i < N; i++) { const s = (i / (N - 1)); p.push({ x: lerp(a.x, m1.x, s), y: lerp(a.y, m1.y, s) }); t.push(s * q * 0.5); }
  p.push(e(0.24)); t.push(0.5);
  for (let i = N - 1; i >= 0; i--) { const s = (i / (N - 1)); p.push({ x: lerp(c.x, m2.x, s), y: lerp(c.y, m2.y, s) }); t.push(1 - s * q * 0.5); }
  const n: V[] = [], f: number[] = [], b: number[] = [];
  for (let i = 0; i < p.length; i++) {
    const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1;
    n.push({ x: dy / d, y: -dx / d });
    const w = at(pr, t[i]); f.push(w[0] * k); b.push(w[1] * k);
  }
  return { p, n, f, b, len: p.length };
}
/** traccia la fascia del tubo fra due indici e due quote (-1 dietro, 1 davanti) */
function band(c: Ctx, t: Tube, i0: number, i1: number, o0 = -1, o1 = 1, grow = 0, cap = true) {
  const pt = (i: number, o: number): V => {
    const w = o >= 0 ? t.f[i] * o + (o === 1 ? grow : 0) : t.b[i] * o - (o === -1 ? grow : 0);
    return { x: t.p[i].x + t.n[i].x * w, y: t.p[i].y + t.n[i].y * w };
  };
  c.beginPath();
  const A: V[] = [], B: V[] = [];
  for (let i = i0; i <= i1; i++) { A.push(pt(i, o1)); B.push(pt(i, o0)); }
  smooth(c, A, true);
  const e = A[A.length - 1], g = B[B.length - 1];
  if (cap && o0 === -1 && o1 === 1) {
    const d = { x: -t.n[i1].y, y: t.n[i1].x }, r = Math.hypot(e.x - g.x, e.y - g.y) * 0.42;
    c.bezierCurveTo(e.x + d.x * r, e.y + d.y * r, g.x + d.x * r, g.y + d.y * r, g.x, g.y);
  } else c.lineTo(g.x, g.y);
  smooth(c, B.reverse(), false);
  if (cap && o0 === -1 && o1 === 1) {
    const a = A[0], b = B[B.length - 1], d = { x: t.n[i0].y, y: -t.n[i0].x }, r = Math.hypot(a.x - b.x, a.y - b.y) * 0.42;
    c.bezierCurveTo(b.x + d.x * r, b.y + d.y * r, a.x + d.x * r, a.y + d.y * r, a.x, a.y);
  }
  c.closePath();
}
function smooth(c: Ctx, p: V[], move: boolean) {
  if (move) c.moveTo(p[0].x, p[0].y); else c.lineTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
  c.lineTo(p[p.length - 1].x, p[p.length - 1].y);
}
const poly = (c: Ctx, p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };

const INK = '#120d18';
/** toni caldi in luce e freddi in ombra: dà volume senza sfumature pesanti */
const shade = (c: string) => mix(c, '#241338', 0.42);
const deep = (c: string) => mix(c, '#160c26', 0.64);
const lite = (c: string) => mix(c, '#fff0d8', 0.3);

export interface Look {
  def: FighterDef; s: Skin; j: Joints;
  wk: WeaponKind | ''; open: boolean; mood: 'calm' | 'atk' | 'hurt' | 'ko'; head: number;
  /** 0..1 pelle di pietra, congelato, carica di energia */
  stone: number; ice: number; t: number;
}

/** Vestiti mossi dalla fisica, uno per personaggio in campo. */
export class Wardrobe {
  chains: { c: Chain; at: (j: Joints) => V; rest: V; kind: string }[] = [];
  constructor(public id: FighterId) {
    const add = (kind: string, at: (j: Joints) => V, n: number, len: number, rest: V, g = 0.35, drag = 0.9, st = 0) => this.chains.push({ c: new Chain(n, len, g, drag, st), at, rest, kind });
    const back = (j: Joints, x: number, y: number): V => { const c = Math.cos(j.headA), s = Math.sin(j.headA); return { x: j.head.x + x * c - y * s, y: j.head.y + x * s + y * c }; };
    const hip = (x: number, y = -4) => (j: Joints): V => ({ x: j.hip.x + x, y: j.hip.y + y });
    switch (id) {
      case 'kael': add('fascia', (j) => back(j, -15, -7), 9, 8.5, { x: -1, y: 0.2 }, 0.2, 0.92, 0.12); add('fascia2', (j) => back(j, -15, -5), 8, 8, { x: -1, y: 0.5 }, 0.24, 0.92, 0.1); add('cintura', hip(5), 5, 9, { x: 0.1, y: 1 }); add('cintura', hip(9), 4, 9, { x: 0.3, y: 1 }); break;
      case 'nyx': add('coda', (j) => back(j, -11, -12), 11, 8.5, { x: -1, y: 0.4 }, 0.28, 0.92, 0.12); add('sciarpa', (j) => ({ x: j.neck.x - 7, y: j.neck.y + 5 }), 12, 10, { x: -1, y: 0.1 }, 0.14, 0.94, 0.16); add('sciarpa2', (j) => ({ x: j.neck.x - 7, y: j.neck.y + 7 }), 10, 9.5, { x: -1, y: 0.4 }, 0.18, 0.94, 0.12); break;
      case 'boro': add('pelle', hip(10, 0), 5, 11, { x: 0.2, y: 1 }, 0.5, 0.86); add('pelle', hip(-12, 0), 5, 11, { x: -0.2, y: 1 }, 0.5, 0.86); break;
      case 'vesna': add('treccia', (j) => back(j, -13, 2), 12, 7.5, { x: -0.4, y: 1 }, 0.36, 0.92, 0.05); add('falda', hip(-10), 8, 11, { x: -0.5, y: 1 }, 0.34, 0.9, 0.06); add('falda', hip(-2), 8, 10.5, { x: -0.2, y: 1 }, 0.36, 0.9, 0.04); break;
      case 'volt': add('cavo', (j) => ({ x: j.chest.x - 14, y: j.chest.y + 6 }), 7, 8, { x: -0.8, y: 1 }, 0.4, 0.9); break;
      case 'oryn': add('barba', (j) => back(j, 8, 13), 7, 7, { x: 0.2, y: 1 }, 0.3, 0.88, 0.04); add('veste', hip(-9), 7, 11, { x: -0.3, y: 1 }, 0.36, 0.9, 0.04); add('veste', hip(8), 6, 11, { x: 0.2, y: 1 }, 0.36, 0.9, 0.04); add('fuscia', (j) => ({ x: j.chest.x - 12, y: j.chest.y + 4 }), 7, 9, { x: -1, y: 0.6 }, 0.22, 0.93, 0.1); break;
      case 'mirta': add('capelli', (j) => back(j, -12, -6), 9, 8.5, { x: -0.7, y: 0.8 }, 0.3, 0.91, 0.08); add('capelli', (j) => back(j, -13, 0), 8, 8.5, { x: -0.6, y: 1 }, 0.32, 0.91, 0.06); add('foglie', hip(8), 5, 9, { x: 0.2, y: 1 }); add('foglie', hip(-10), 5, 9, { x: -0.3, y: 1 }); break;
      case 'kenji': add('codino', (j) => back(j, -9, -16), 6, 6.5, { x: -1, y: 0.5 }, 0.26, 0.9, 0.1); add('hakama', hip(-10), 7, 11.5, { x: -0.3, y: 1 }, 0.4, 0.88, 0.05); add('haori', (j) => ({ x: j.chest.x - 11, y: j.chest.y + 10 }), 8, 10, { x: -0.7, y: 1 }, 0.24, 0.93, 0.08); break;
      case 'marea': add('onda', (j) => back(j, -11, -9), 11, 8.5, { x: -0.8, y: 0.7 }, 0.2, 0.93, 0.1); add('onda', (j) => back(j, -13, -2), 10, 8.5, { x: -0.7, y: 0.9 }, 0.22, 0.93, 0.08); add('velo', hip(-9), 8, 10.5, { x: -0.6, y: 1 }, 0.22, 0.93, 0.08); break;
      case 'toro': add('mantellina', (j) => ({ x: j.chest.x - 16, y: j.chest.y - 2 }), 8, 9.5, { x: -0.8, y: 0.9 }, 0.26, 0.92, 0.08); break;
      case 'azrak': add('mantello', (j) => ({ x: j.chest.x - 14, y: j.chest.y - 4 }), 13, 11.5, { x: -0.7, y: 1 }, 0.26, 0.93, 0.1); add('mantello2', (j) => ({ x: j.chest.x - 4, y: j.chest.y - 6 }), 13, 11.5, { x: -0.4, y: 1 }, 0.28, 0.93, 0.08); add('lembo', hip(6), 7, 11, { x: 0.1, y: 1 }); break;
      case 'zaira': add('treccione', (j) => back(j, -13, -4), 11, 8.5, { x: -0.7, y: 0.8 }, 0.3, 0.92, 0.08); add('pelo', (j) => ({ x: j.chest.x - 15, y: j.chest.y }), 6, 9, { x: -0.8, y: 0.8 }, 0.3, 0.9, 0.1); add('coda', hip(-11), 8, 8.5, { x: -0.9, y: 0.5 }, 0.24, 0.92, 0.12); break;
      case 'fosco': add('frac', hip(-9), 9, 11, { x: -0.6, y: 1 }, 0.3, 0.92, 0.07); add('frac', hip(-3), 9, 10.5, { x: -0.3, y: 1 }, 0.34, 0.9, 0.05); add('fiocco', (j) => ({ x: j.neck.x + 5, y: j.neck.y + 6 }), 4, 6, { x: 0.3, y: 1 }, 0.3, 0.9, 0.05); break;
      case 'sahir': add('telo', (j) => back(j, -13, -4), 11, 9, { x: -1, y: 0.3 }, 0.18, 0.93, 0.14); add('telo2', (j) => back(j, -13, 0), 8, 8.5, { x: -0.9, y: 0.6 }, 0.22, 0.93, 0.1); add('fusciacca', hip(7), 6, 9, { x: 0.2, y: 1 }, 0.36, 0.9); break;
      case 'dissa': add('catena', hip(8, 2), 6, 6.5, { x: 0, y: 1 }, 0.5, 0.92); add('camicia', hip(-10), 6, 9, { x: -0.4, y: 1 }, 0.36, 0.9, 0.05); break;
      case 'ora': add('manto', (j) => ({ x: j.chest.x - 11, y: j.chest.y + 4 }), 12, 11.5, { x: -0.5, y: 1 }, 0.24, 0.93, 0.08); add('gonna', hip(-8), 9, 11, { x: -0.4, y: 1 }, 0.32, 0.9, 0.05); add('gonna', hip(6), 8, 11, { x: 0.2, y: 1 }, 0.34, 0.9, 0.04); break;
    }
  }
  step(j: Joints, x: number, y: number, dir: number, wind: number, floor = 0) {
    this.chains.forEach((q, i) => { const a = q.at(j); q.c.step({ x: x + a.x * dir, y: y + a.y }, { x: q.rest.x * dir, y: q.rest.y }, wind * (0.8 + Math.sin(performance.now() / 260 + i * 1.7) * 0.5), floor - 2); });
  }
  reset() { for (const q of this.chains) q.c.reset(); }
}

/** nastro lungo una catena, più stretto in punta */
function ribbon(c: Ctx, p: V[], w0: number, w1: number, col: string, sh: string, ink = true, split = false) {
  const A: V[] = [], B: V[] = [], M: V[] = [];
  for (let i = 0; i < p.length; i++) {
    const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, k = i / (p.length - 1), w = lerp(w0, w1, k) / 2;
    A.push({ x: p[i].x + (dy / d) * w, y: p[i].y - (dx / d) * w }); B.push({ x: p[i].x - (dy / d) * w, y: p[i].y + (dx / d) * w }); M.push(p[i]);
  }
  c.beginPath(); smooth(c, A, true);
  if (split) { const l = p[p.length - 1], q = p[p.length - 2]; c.lineTo(lerp(l.x, q.x, 0.9), lerp(l.y, q.y, 0.9)); }
  smooth(c, B.slice().reverse(), false); c.closePath();
  if (ink) { c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke(); }
  c.fillStyle = col; c.fill();
  c.beginPath(); smooth(c, M, true); smooth(c, B.slice().reverse(), false); c.closePath(); c.fillStyle = sh; c.fill();
}

export function drawBody(c: Ctx, L: Look, W: Wardrobe, ox: number, oy: number, dir: number) {
  const { j, def, s } = L, id = def.id, K = def.build.bulk, fem = FEMALE.has(id);
  const mk = Math.pow(K, 0.8);
  const chain = (kind: string) => W.chains.filter((q) => q.kind === kind).map((q) => q.c.p.map((p) => ({ x: (p.x - ox) * dir, y: p.y - oy })));
  const far = (col: string) => mix(col, '#1a1030', 0.34);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // ---- dietro a tutto
  if (id === 'azrak') cape(c, chain('mantello')[0], chain('mantello2')[0], s.b, s.c);
  if (id === 'toro') { const m = chain('mantellina')[0]; ribbon(c, m, 20, 46, s.a, shade(s.a)); ribbon(c, m.map((p) => ({ x: p.x + 1, y: p.y })), 3, 5, s.c, shade(s.c), false); }
  if (id === 'nyx') { ribbon(c, chain('sciarpa2')[0], 11, 7, shade(s.c), deep(s.c), true, true); ribbon(c, chain('sciarpa')[0], 13, 8, s.c, shade(s.c), true, true); }
  if (id === 'kael') { ribbon(c, chain('fascia2')[0], 6, 4.5, shade(s.c), deep(s.c), true, true); ribbon(c, chain('fascia')[0], 6.5, 5, s.c, shade(s.c), true, true); }
  if (id === 'marea' || id === 'mirta') { const h = chain(id === 'marea' ? 'onda' : 'capelli'); ribbon(c, h[1], 17, 3, shade(s.hair), deep(s.hair)); ribbon(c, h[0], 20, 4, s.hair, shade(s.hair)); if (id === 'marea') ribbon(c, h[0].map((p) => ({ x: p.x + 2, y: p.y - 3 })), 3, 1, s.c, s.c, false); }
  if (id === 'vesna') for (const f of chain('falda')) ribbon(c, f, 17, 25, s.b, deep(s.b));
  if (id === 'marea') ribbon(c, chain('velo')[0], 14, 30, rgba(s.c, 0.75), rgba(s.a, 0.8));
  if (id === 'kenji') { ribbon(c, chain('haori')[0], 20, 26, s.c, shade(s.c)); }
  if (id === 'oryn') ribbon(c, chain('fuscia')[0], 9, 11, s.c, shade(s.c), true, true);
  if (id === 'volt') ribbon(c, chain('cavo')[0], 4, 4, s.d, shade(s.d));

  if (id === 'zaira') { ribbon(c, chain('coda')[0], 7, 15, s.d, shade(s.d)); ribbon(c, chain('treccione')[0], 16, 5, s.hair, shade(s.hair)); { const q = chain('treccione')[0]; for (const i of [3, 6, 9]) { c.beginPath(); c.arc(q[i].x, q[i].y, 3.6, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); c.fill(); } } ribbon(c, chain('pelo')[0], 26, 20, s.d, shade(s.d), true, true); }
  if (id === 'fosco') for (const f of chain('frac')) ribbon(c, f, 15, 20, s.a, shade(s.a), true, true);
  if (id === 'sahir') { ribbon(c, chain('telo2')[0], 10, 8, shade(s.c), deep(s.c), true, true); ribbon(c, chain('telo')[0], 12, 10, s.c, shade(s.c), true, true); }
  if (id === 'dissa') ribbon(c, chain('camicia')[0], 22, 26, s.c, shade(s.c), true, true);
  if (id === 'ora') { orologio(c, j, s, L.t); ribbon(c, chain('manto')[0], 22, 38, s.b, deep(s.b)); ribbon(c, chain('manto')[0].map((p) => ({ x: p.x - 1, y: p.y })), 2, 4, s.c, s.c, false); }

  const back = j.back;
  // ---- arto lontano: braccio e gamba
  arm(c, L, back ? 'N' : 'F', true, far, mk);
  leg(c, L, 'F', true, far, mk, fem, chain);
  leg(c, L, 'N', false, (x) => x, mk, fem, chain);
  torso(c, L, mk, fem, chain);
  neckHead(c, L, chain);
  arm(c, L, back ? 'F' : 'N', false, (x) => x, mk);
}

/** quadrante sospeso dietro la testa, con le lancette che girano */
function orologio(c: Ctx, j: Joints, s: Skin, t: number) {
  const x = j.head.x - 7, y = j.head.y - 4, R = 33; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.strokeStyle = s.c; c.lineWidth = 5; c.stroke(); c.strokeStyle = shade(s.c); c.lineWidth = 2; c.beginPath(); c.arc(x, y, R - 3, 0.4, 3.4); c.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.strokeStyle = i % 3 ? s.c : s.glow; c.lineWidth = i % 3 ? 2.4 : 4; c.beginPath(); c.moveTo(x + Math.cos(a) * (R - 8), y + Math.sin(a) * (R - 8)); c.lineTo(x + Math.cos(a) * (R - 3), y + Math.sin(a) * (R - 3)); c.stroke(); }
  for (const [a, l] of [[t * 0.05, 29], [t * 0.008 - 1, 23]]) { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); c.strokeStyle = s.glow; c.lineWidth = 2.6; c.stroke(); }
}

function cape(c: Ctx, a: V[], b: V[], col: string, acc: string) {
  c.beginPath(); smooth(c, b, true);
  const e = b[b.length - 1], f = a[a.length - 1];
  // orlo strappato
  for (let i = 1; i <= 5; i++) { const k = i / 5; c.lineTo(lerp(e.x, f.x, k - 0.1), lerp(e.y, f.y, k - 0.1) + (i % 2 ? 13 : 2)); }
  smooth(c, a.slice().reverse(), false); c.closePath();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = shade(col); c.fill();
  c.save(); c.clip(); c.globalAlpha *= 0.8;
  for (let i = 0; i < 4; i++) { const k = 0.2 + i * 0.22; c.beginPath(); smooth(c, a.map((p, n) => ({ x: lerp(p.x, b[n].x, k), y: lerp(p.y, b[n].y, k) })), true); c.strokeStyle = i % 2 ? deep(col) : mix(col, acc, 0.35); c.lineWidth = 5; c.stroke(); }
  c.restore();
}

function limb(c: Ctx, t: Tube, col: string, i0 = 0, i1 = t.len - 1, grow = 0, ink = true) {
  band(c, t, i0, i1, -1, 1, grow, i1 - i0 > 3);
  if (ink) { c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(); }
  c.fillStyle = col; c.fill();
  band(c, t, i0, i1, -1, -0.12, grow, false); c.fillStyle = shade(col); c.fill();
}
/** segni dei muscoli: brevi pieghe scure e un filo di luce */
function muscle(c: Ctx, t: Tube, col: string, i0: number, i1: number, o: number, w = 1.6) {
  c.beginPath(); smooth(c, Array.from({ length: i1 - i0 + 1 }, (_, i) => { const n = i0 + i, q = o * (o > 0 ? t.f[n] : t.b[n]); return { x: t.p[n].x + t.n[n].x * q, y: t.p[n].y + t.n[n].y * q }; }), true);
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}

function leg(c: Ctx, L: Look, side: 'N' | 'F', isFar: boolean, tone: (s: string) => string, mk: number, fem: boolean, chain: (k: string) => V[][]) {
  const { j, s, def } = L, id = def.id;
  const hi = side === 'N' ? j.hiN : j.hiF, kn = side === 'N' ? j.knN : j.knF, an = side === 'N' ? j.anN : j.anF, fa = side === 'N' ? j.ftN : j.ftF;
  const base = Math.pow(mk, 0.92) * (def.build.leg / 96), t = tube(hi, kn, an, fem ? LEG.map(([a, f, b]) => [a, f * (a < 0.3 ? 1.08 : 1.04), b * (a < 0.3 ? 1.12 : 1.04)]) as Prof : LEG, base);
  const n = t.len - 1, sk = tone(s.skin), A = tone(s.a), B = tone(s.b), C = tone(s.c), D = tone(s.d);
  const bare = id === 'toro' || id === 'mirta' || id === 'marea' || id === 'sahir' || id === 'zaira';
  foot(c, L, an, kn, fa, tone, base);
  if (bare) {
    limb(c, t, sk); muscle(c, t, shade(sk), 3, 6, 0.3); muscle(c, t, lite(sk), 1, 5, 0.66, 2.2); muscle(c, t, lite(sk), 9, 12, 0.6, 1.6);
  }
  const baggy = (i1: number, g0: number, g1: number, col: string) => {
    const w: Tube = { ...t, f: t.f.map((v, i) => v + lerp(g0, g1, i / i1) + (i === 7 ? 1.6 : 0)), b: t.b.map((v, i) => v + lerp(g0, g1, i / i1) + Math.sin(i * 1.4) * 0.6) };
    limb(c, w, col, 0, i1);
    // pieghe
    c.strokeStyle = deep(col); c.lineWidth = 1.5;
    for (const [i, o] of [[6, -0.7], [8, 0.8], [8, -0.8], [11, 0.5]] as const) { if (i > i1) continue; const p = t.p[i], m = t.n[i], q = o * w.f[i]; c.beginPath(); c.moveTo(p.x + m.x * q, p.y + m.y * q); c.quadraticCurveTo(p.x + m.x * q * 0.4 + 3, p.y + m.y * q * 0.4 + 3, p.x - m.x * q * 0.2, p.y - m.y * q * 0.2 + 5); c.stroke(); }
    muscle(c, w, lite(col), 1, Math.min(6, i1), 0.72, 2);
    return w;
  };
  switch (id) {
    case 'kael': { baggy(12, 3, 5, A); limb(c, t, D, 12, n, 1.6); wraps(c, t, 12, n, tone(shade(s.d))); band(c, t, 1, 11, 0.6, 0.86, 3, false); c.fillStyle = C; c.fill(); break; }
    case 'nyx': { limb(c, t, A); muscle(c, t, lite(A), 1, 6, 0.6, 2); limb(c, t, D, 9, n, 1.6); muscle(c, t, C, 9, n, 0.4, 2); limb(c, t, B, 4, 5, 1.6); if (!isFar) { const p = t.p[4]; c.fillStyle = D; poly(c, [p.x - 3, p.y - 8, p.x + 5, p.y - 8, p.x + 4, p.y + 8, p.x - 2, p.y + 8]); c.fill(); } break; }
    case 'boro': { baggy(9, 2, 4, A); limb(c, t, D, 9, n, 3.4); for (const i of [9, 11, 13]) muscle(c, t, C, i, Math.min(n, i + 1), 0.2, 3); break; }
    case 'vesna': { limb(c, t, D); muscle(c, t, '#ffffff', 1, 6, 0.6, 2); limb(c, t, A, 8, n, 2); limb(c, t, D, 8, 8, 4); muscle(c, t, C, 9, n, 0.3, 1.8); break; }
    case 'volt': { baggy(11, 2, 3, A); band(c, t, 1, 11, -0.2, 0.1, 0, false); c.fillStyle = C; c.fill(); limb(c, t, B, 6, 8, 3.2); muscle(c, t, D, 6, 8, 0.5, 2.4); limb(c, t, B, 11, n, 2.6); break; }
    case 'oryn': { baggy(11, 4, 5, B); limb(c, t, s.d === D ? D : D, 11, n, 1); wraps(c, t, 11, n, shade(D)); break; }
    case 'mirta': { limb(c, t, A, 0, 2, 2); limb(c, t, D, 9, n, 1.4); wraps(c, t, 9, n, deep(D)); limb(c, t, C, 4, 4, 1.4); break; }
    case 'kenji': { const g = baggy(12, 5, 13, isFar ? A : A); void g; band(c, t, 0, 11, 0.2, 0.34, 4, false); c.fillStyle = shade(A); c.fill(); limb(c, t, D, 12, n, 1); break; }
    case 'marea': { limb(c, t, A, 0, 3, 1.6); limb(c, t, A, 8, n, 1.6); muscle(c, t, C, 8, n, 0.3, 2.4); muscle(c, t, C, 0, 3, 0.3, 2.4); break; }
    case 'toro': { limb(c, t, A, 0, 3, 2.6); limb(c, t, D, 6, 8, 2.6); limb(c, t, A, 8, n, 3); muscle(c, t, C, 8, n, 0.1, 3); break; }
    case 'azrak': { limb(c, t, B); limb(c, t, D, 1, 5, 3); limb(c, t, D, 8, n, 3.4); muscle(c, t, C, 9, n, 0.2, 2.2); muscle(c, t, C, 1, 5, 0.3, 1.8); const p = t.p[7], m = t.n[7]; c.fillStyle = D; c.strokeStyle = INK; c.lineWidth = 2; poly(c, [p.x - 9, p.y + 7, p.x + m.x * 26 - 2, p.y + m.y * 26 - 10, p.x + 8, p.y + 10]); c.stroke(); c.fill(); break; }
    case 'zaira': { limb(c, t, A, 0, 4, 2.4); muscle(c, t, C, 1, 4, 0.2, 2); limb(c, t, B, 9, n, 2); limb(c, t, D, 8, 9, 5); wraps(c, t, 10, n, C); break; }
    case 'fosco': { limb(c, t, B, 0, n, 0.6); muscle(c, t, C, 1, n, 0.05, 1.8); muscle(c, t, lite(B), 1, 6, 0.65, 1.8); limb(c, t, D, 11, n, 1.6); for (const i of [11, 13]) muscle(c, t, INK, i, Math.min(n, i + 1), 0.1, 2); break; }
    case 'sahir': { baggy(7, 5, 9, A); band(c, t, 0, 7, -0.25, 0.1, 0, false); c.fillStyle = C; c.fill(); limb(c, t, D, 11, n, 1.4); wraps(c, t, 11, n, shade(D)); break; }
    case 'dissa': { limb(c, t, B); for (const i of [2, 4, 5]) muscle(c, t, sk, i, i + 1, isFar ? 0.1 : 0.4, 3); muscle(c, t, lite(B), 1, 6, 0.75, 1.8); limb(c, t, A, 9, n, 3.4); for (const i of [9, 11, 13]) muscle(c, t, D, i, Math.min(n, i + 1), 0.1, 2.4); break; }
    case 'ora': { limb(c, t, D, 0, n, 0.4); limb(c, t, A, 9, n, 1.8); muscle(c, t, C, 9, n, 0.3, 2); limb(c, t, C, 9, 9, 3); break; }
  }
  // stoffa davanti alla gamba vicina
  if (!isFar) {
    if (id === 'kenji') ribbon(c, chain('hakama')[0].slice(0, 6), 16, 24, s.a, shade(s.a));
    if (id === 'ora') { const v = chain('gonna'); ribbon(c, v[0], 22, 34, s.a, shade(s.a)); ribbon(c, v[1].slice(0, 7), 16, 22, mix(s.a, '#ffffff', 0.1), s.a); }
    if (id === 'oryn') { const v = chain('veste'); ribbon(c, v[0], 22, 28, s.a, shade(s.a)); }
  }
}
function wraps(c: Ctx, t: Tube, i0: number, i1: number, col: string) {
  c.strokeStyle = col; c.lineWidth = 1.5;
  for (let i = i0; i < i1; i++) { const p = t.p[i], q = t.p[i + 1], m = t.n[i]; c.beginPath(); c.moveTo(p.x + m.x * t.f[i], p.y + m.y * t.f[i]); c.lineTo(q.x - m.x * t.b[i], q.y - m.y * t.b[i]); c.stroke(); }
}

function foot(c: Ctx, L: Look, a: V, kn: V, ang: number, tone: (s: string) => string, k: number) {
  const { s, def } = L, id = def.id;
  // il piede segue un po' lo stinco quando è staccato da terra
  const sh = Math.atan2(a.x - kn.x, a.y - kn.y), r = ang + (Math.abs(ang) > 0.02 ? -sh * 0.25 : 0);
  c.save(); c.translate(a.x, a.y); c.rotate(r); c.scale(k * 1.05, k * 1.05);
  const bare = id === 'kael' || id === 'oryn' || id === 'marea' || id === 'sahir';
  const col = tone(bare ? s.skin : id === 'nyx' || id === 'azrak' || id === 'boro' ? s.d : id === 'vesna' || id === 'toro' || id === 'dissa' || id === 'ora' ? s.a : id === 'mirta' ? s.d : s.b);
  c.beginPath(); c.moveTo(-6.4, -6); c.bezierCurveTo(-9.6, 0, -9.4, 6.6, -5, 7); c.lineTo(17, 7); c.bezierCurveTo(23.5, 7, 22, 0.6, 16, -0.6); c.bezierCurveTo(10, -2, 7.4, -3.6, 5.8, -6.6); c.closePath();
  c.strokeStyle = INK; c.lineWidth = 2.7; c.stroke(); c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(-8, 3); c.lineTo(19, 3.4); c.lineTo(17, 7); c.lineTo(-5, 7); c.closePath(); c.fillStyle = bare ? shade(col) : tone(id === 'volt' ? '#e8ecf2' : id === 'dissa' ? s.d : deep(col)); c.fill();
  if (id === 'volt') { c.fillStyle = tone(s.c); poly(c, [4, -4, 14, 0, 12, 2, 2, 0]); c.fill(); }
  if (id === 'azrak') { c.fillStyle = tone(s.d); c.strokeStyle = INK; c.lineWidth = 1.6; poly(c, [15, -1, 29, 5, 16, 7]); c.stroke(); c.fill(); }
  if (bare) { c.strokeStyle = deep(col); c.lineWidth = 1; for (const x of [14, 17]) { c.beginPath(); c.moveTo(x, 1.6); c.lineTo(x + 1, 4.6); c.stroke(); } }
  c.restore();
}

function arm(c: Ctx, L: Look, side: 'N' | 'F', isFar: boolean, tone: (s: string) => string, mk: number) {
  const { j, s, def } = L, id = def.id, fem = FEMALE.has(id);
  const sh = side === 'N' ? j.shN : j.shF, el = side === 'N' ? j.elN : j.elF, ha = side === 'N' ? j.haN : j.haF;
  const k = Math.pow(mk, 1.05) * (fem ? 0.9 : 1.04);
  const t = tube(sh, el, ha, ARM, k), n = t.len - 1;
  const sk = tone(s.skin), A = tone(s.a), B = tone(s.b), C = tone(s.c), D = tone(s.d);
  const holds = side === (j.back ? 'F' : 'N') && !!L.wk && !isFar;
  if (holds) weapon(c, L.wk as WeaponKind, ha, j.wp, id === 'kenji' || id === 'dissa' ? s : null);
  const mech = id === 'volt' && !isFar;
  limb(c, t, mech ? D : sk);
  if (!mech) {
    // deltoide, bicipite, avambraccio
    muscle(c, t, shade(sk), 2, 4, 0.55, 1.5); muscle(c, t, lite(sk), 0, 2, 0.5, 2.4); muscle(c, t, lite(sk), 3, 5, 0.62, 2); muscle(c, t, lite(sk), 9, 11, 0.55, 1.8); muscle(c, t, deep(sk), 7, 8, -0.2, 1.4);
  }
  switch (id) {
    case 'kael': limb(c, t, D, 9, n, 0.9); wraps(c, t, 9, n, shade(D)); if (!isFar) { muscle(c, t, C, 1, 5, 0.05, 2.4); muscle(c, t, C, 2, 4, -0.4, 1.8); } break;
    case 'nyx': limb(c, t, A, 0, 6, 0.4); limb(c, t, B, 8, n, 1); limb(c, t, D, 9, 12, 2); muscle(c, t, C, 9, 12, 0.3, 1.8); break;
    case 'boro': limb(c, t, D, 8, n, 4.4); for (const i of [9, 11, 12]) muscle(c, t, deep(D), i, i + 1, 0.4, 2.4); muscle(c, t, C, 9, 13, -0.1, 2.2); if (!isFar) for (const i of [2, 4]) muscle(c, t, tone('#3f6a7a'), i, i + 1, 0.2, 2.6); break;
    case 'vesna': limb(c, t, A, 0, 12, 1.4); muscle(c, t, C, 1, 11, 0.4, 1.8); limb(c, t, D, 11, n, 3); break;
    case 'volt':
      if (mech) {
        limb(c, t, B, 6, 8, 1.6); limb(c, t, mix(D, '#ffffff', 0.14), 9, 13, 2.4);
        const g = 0.6 + Math.sin(L.t * 0.12) * 0.4; muscle(c, t, mix(s.b, s.glow, g), 1, 5, 0.1, 2.6); muscle(c, t, mix(s.b, s.glow, g), 9, 13, 0.1, 2.8);
        const p = t.p[7]; c.beginPath(); c.arc(p.x, p.y, 4.6, 0, TAU); c.fillStyle = s.glow; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill();
      } else { limb(c, t, B, 10, n, 1.4); }
      break;
    case 'oryn': if (isFar) { limb(c, t, A, 0, 8, 4); } beads(c, t, 13, tone(s.c)); break;
    case 'mirta': limb(c, t, D, 9, n, 0.8); wraps(c, t, 9, n, deep(D)); muscle(c, t, C, 2, 6, 0.1, 2); { const p = t.p[3], m = t.n[3]; c.fillStyle = A; c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p.x - m.x * 9, p.y - m.y * 9, 8, 3.4, Math.atan2(m.y, m.x) + 0.6, 0, TAU); c.stroke(); c.fill(); } break;
    case 'kenji': { const w: Tube = { ...t, f: t.f.map((v, i) => v + 2 + i * 0.5), b: t.b.map((v, i) => v + 2 + i * 1.3) }; limb(c, w, isFar ? A : C, 0, 7); limb(c, t, D, 9, n, 1.4); muscle(c, t, C, 9, 13, 0.2, 1.6); break; }
    case 'marea': limb(c, t, A, 8, n, 1); muscle(c, t, C, 8, 13, 0.3, 2.2); limb(c, t, D, 8, 8, 2); muscle(c, t, tone(s.a), 2, 5, 0.1, 2); break;
    case 'toro': limb(c, t, D, 9, n, 2); wraps(c, t, 9, n, shade(D)); limb(c, t, C, 9, 9, 3); if (!isFar) { muscle(c, t, tone('#5a2a18'), 1, 4, -0.2, 2); muscle(c, t, tone('#5a2a18'), 2, 4, 0.3, 1.6); } break;
    case 'azrak': limb(c, t, B, 0, n, 1); limb(c, t, D, 8, n, 4); muscle(c, t, C, 9, 13, 0.1, 2.4); { const p = t.p[1], m = t.n[1]; c.fillStyle = D; c.strokeStyle = INK; c.lineWidth = 2.2; poly(c, [p.x + 14, p.y + 9, p.x - 4, p.y - 15, p.x - m.x * 30 - 6, p.y - 24, p.x - 17, p.y + 10]); c.stroke(); c.fill(); c.fillStyle = shade(D); poly(c, [p.x + 2, p.y + 9, p.x - 9, p.y - 10, p.x - 17, p.y + 10]); c.fill(); } break;
    case 'zaira': limb(c, t, B, 9, n, 1.6); limb(c, t, D, 8, 9, 4); limb(c, t, C, 3, 3, 1.6); muscle(c, t, C, 10, 13, 0.2, 2); { const p = t.p[1]; ciuffi(c, p.x - 2, p.y - 2, 15, D); } break;
    case 'fosco': limb(c, t, A, 0, 12, 1.8); muscle(c, t, C, 1, 11, 0.4, 1.8); limb(c, t, D, 12, n, 3.2); { const p = t.p[1]; c.fillStyle = C; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y - 4, 13, 7, 0.1, 0, TAU); c.stroke(); c.fill(); c.strokeStyle = shade(C); for (const x of [-7, 0, 7]) { c.beginPath(); c.moveTo(p.x + x, p.y - 9); c.lineTo(p.x + x, p.y + 1); c.stroke(); } } break;
    case 'sahir': limb(c, t, D, 8, n, 1.2); wraps(c, t, 8, n, shade(D)); limb(c, t, C, 3, 3, 1.4); if (!isFar) { muscle(c, t, tone('#f2dfb4'), 1, 3, -0.1, 1.8); muscle(c, t, tone('#f2dfb4'), 4, 6, 0.1, 1.6); } break;
    case 'dissa': limb(c, t, A, 0, 6, 2.2); muscle(c, t, lite(A), 1, 5, 0.6, 2.2); limb(c, t, D, 11, 12, 2); limb(c, t, A, 13, n, 1.4); { const p = t.p[1]; c.fillStyle = D; c.strokeStyle = INK; c.lineWidth = 1.6; for (const x of [-10, -2, 6]) { poly(c, [p.x + x - 3.4, p.y - 6, p.x + x, p.y - 18, p.x + x + 3.4, p.y - 6]); c.stroke(); c.fill(); } } break;
    case 'ora': { const w: Tube = { ...t, f: t.f.map((v, i) => v + 1 + i * 0.7), b: t.b.map((v, i) => v + 1 + i * 1.2) }; limb(c, w, isFar ? B : A, 0, 11); muscle(c, w, C, 10, 11, 0.4, 2.4); limb(c, t, D, 12, n, 1.2); limb(c, t, C, 13, 13, 2.4); break; }
  }
  if (id === 'boro' && !isFar) { const p = t.p[1]; c.fillStyle = D; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.ellipse(p.x - 1, p.y - 3, 19, 15, -0.2, Math.PI * 0.95, Math.PI * 2.1); c.closePath(); c.stroke(); c.fill(); c.fillStyle = lite(D); for (const x of [-9, 0, 9]) { c.beginPath(); c.arc(p.x + x, p.y - 7, 2, 0, TAU); c.fill(); } }
  hand(c, L, t, ha, el, tone, k);
  if (holds) { c.save(); c.translate(ha.x, ha.y); c.restore(); }
}
/** bordo di pelliccia */
function ciuffi(c: Ctx, x: number, y: number, r: number, col: string) {
  c.beginPath(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * TAU, q = i % 2 ? r * 0.78 : r * 1.2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.74); } c.closePath(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); c.fillStyle = col; c.fill();
  c.fillStyle = shade(col); c.beginPath(); c.ellipse(x - r * 0.2, y + r * 0.3, r * 0.75, r * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = lite(col); c.beginPath(); c.ellipse(x + r * 0.2, y - r * 0.36, r * 0.5, r * 0.16, 0, 0, TAU); c.fill();
}
function beads(c: Ctx, t: Tube, i: number, col: string) {
  const p = t.p[i], m = t.n[i];
  for (const o of [-1, -0.4, 0.2, 0.8]) { c.beginPath(); c.arc(p.x + m.x * o * 6, p.y + m.y * o * 6, 2.6, 0, TAU); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.fill(); }
}
function hand(c: Ctx, L: Look, t: Tube, h: V, el: V, tone: (s: string) => string, k: number) {
  const { s, def } = L, id = def.id;
  const a = Math.atan2(h.y - el.y, h.x - el.x), g = id === 'boro' ? 1.5 : id === 'sahir' ? 1.62 : id === 'azrak' ? 1.2 : 1.06;
  const col = tone(id === 'boro' || id === 'azrak' ? s.d : id === 'nyx' ? s.b : id === 'volt' ? s.d : id === 'kael' || id === 'toro' || id === 'fosco' ? s.d : id === 'sahir' ? s.c : id === 'dissa' ? s.a : s.skin);
  c.save(); c.translate(t.p[t.len - 1].x, t.p[t.len - 1].y); c.rotate(a); c.scale(k * g, k * g);
  c.strokeStyle = INK; c.lineWidth = 2.5; c.fillStyle = col;
  if (L.open && !L.wk) {
    c.beginPath(); c.moveTo(-2, -4.6); c.bezierCurveTo(4, -7, 9, -6, 16, -5); c.lineTo(17, -2); c.lineTo(10, -1.4); c.lineTo(18, 1); c.lineTo(17, 3.6); c.lineTo(8, 3.6); c.bezierCurveTo(8, 8, 4, 10, 3, 8); c.lineTo(0, 4.6); c.closePath(); c.stroke(); c.fill();
  } else {
    c.beginPath(); c.moveTo(-3, -5); c.bezierCurveTo(3, -8.4, 11, -7.4, 12.4, -2.4); c.bezierCurveTo(13.4, 2.6, 11, 7.6, 5, 7.6); c.bezierCurveTo(0, 7.8, -3, 5, -3, 4.6); c.closePath(); c.stroke(); c.fill();
    c.fillStyle = shade(col); c.beginPath(); c.moveTo(-2, 1); c.bezierCurveTo(4, 3.6, 9, 3, 12.6, 0.6); c.bezierCurveTo(12.6, 5, 9, 7.6, 5, 7.6); c.bezierCurveTo(0, 7.8, -3, 5, -2, 1); c.fill();
    c.strokeStyle = deep(col); c.lineWidth = 1.2; for (const x of [5.4, 8.6]) { c.beginPath(); c.moveTo(x, -6); c.lineTo(x + 1.4, -1); c.stroke(); }
    if (id === 'sahir') { c.fillStyle = tone(s.d); poly(c, [-3, -5, 1, -6.6, 1, 7, -3, 5]); c.fill(); c.fillStyle = tone(lite(s.c)); c.beginPath(); c.ellipse(7, -4, 3.4, 1.6, 0.2, 0, TAU); c.fill(); }
    if (id === 'azrak') { c.fillStyle = tone(s.d); for (const y of [-4, 1]) { poly(c, [10, y - 2, 20, y + 1, 10, y + 3]); c.fill(); } }
  }
  c.restore();
}

export function weapon(c: Ctx, k: WeaponKind, h: V, wp: number, own: Skin | null) {
  c.save(); c.translate(h.x, h.y); c.rotate(Math.PI / 2 - wp * DEG);
  c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round';
  const put = (f: string) => { c.stroke(); c.fillStyle = f; c.fill(); };
  if (k === 'katana') {
    poly(c, [-20, -2.6, 8, -2.6, 8, 2.6, -20, 2.6]); put(own ? own.c : '#3a2a4a');
    c.strokeStyle = '#e8d8b0'; c.lineWidth = 1; for (let x = -17; x < 6; x += 5) { c.beginPath(); c.moveTo(x, -2.4); c.lineTo(x + 3, 2.4); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.ellipse(9, 0, 2.2, 6.4, 0, 0, TAU); put('#d9a53a');
    c.beginPath(); c.moveTo(11, -2.6); c.quadraticCurveTo(55, -7.4, 92, 2.6); c.quadraticCurveTo(56, 0.6, 11, 3); c.closePath(); put('#cfd8e6');
    c.beginPath(); c.moveTo(11, 0); c.quadraticCurveTo(55, -4, 92, 2.6); c.quadraticCurveTo(56, 0.6, 11, 3); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
  } else if (k === 'martello') {
    poly(c, [-22, -2.8, 58, -2.8, 58, 2.8, -22, 2.8]); put('#7a5230');
    c.beginPath(); c.moveTo(50, -19); c.lineTo(76, -21); c.quadraticCurveTo(80, 0, 76, 21); c.lineTo(50, 19); c.quadraticCurveTo(54, 0, 50, -19); put('#8a93a3');
    c.fillStyle = '#c3ccda'; poly(c, [53, -17, 73, -18, 74, -9, 55, -8]); c.fill(); c.fillStyle = '#e0a83a'; poly(c, [57, -20, 62, -20, 62, 20, 57, 20]); c.fill();
  } else if (k === 'lancia') {
    poly(c, [-44, -2, 92, -2, 92, 2, -44, 2]); put('#5a3a28');
    c.beginPath(); c.moveTo(88, 0); c.quadraticCurveTo(94, -8, 120, 0); c.quadraticCurveTo(94, 8, 88, 0); put('#cfd8e6');
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(90, 0); c.quadraticCurveTo(98, 5, 119, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(84, -3); c.quadraticCurveTo(70, 2, 68, 15); c.quadraticCurveTo(80, 10, 88, 3); put('#c8203c');
  } else if (k === 'chitarra') { // impugnata dal manico, il corpo a punte è la testa della mazza
    const a = own?.hair ?? '#ff4fb0', b = own?.d ?? '#c3ccda';
    poly(c, [-24, -3, 36, -3, 36, 3, -24, 3]); put('#5a3a28'); poly(c, [-24, -3, -36, -7, -34, 4, -24, 3]); put(shade(a)); c.fillStyle = b; for (const x of [-34, -30, -27]) c.fillRect(x, -8, 2, 3);
    poly(c, [30, -8, 46, -9, 62, -27, 64, -10, 76, -2, 88, 22, 62, 14, 44, 20, 40, 9, 30, 7]); put(a); c.fillStyle = shade(a); poly(c, [32, 2, 74, 4, 86, 20, 62, 13, 45, 18, 41, 8, 32, 6]); c.fill(); c.fillStyle = lite(a); poly(c, [47, -9, 60, -23, 60, -14, 50, -7]); c.fill();
    c.fillStyle = INK; c.fillRect(44, -4, 5, 8); c.fillRect(56, -4, 5, 8); c.strokeStyle = b; c.lineWidth = 1; for (const y of [-1.6, 0, 1.6]) { c.beginPath(); c.moveTo(-24, y); c.lineTo(64, y); c.stroke(); }
  } else if (k === 'palo') {
    poly(c, [-34, -4, 104, -3.4, 104, 3.4, -34, 4]); put('#4a5468'); c.fillStyle = '#8a97b0'; c.fillRect(-34, -3, 138, 2); poly(c, [-34, -9, -26, -9, -26, 9, -34, 9]); put('#2f3748');
    poly(c, [100, -7, 112, -15, 132, -12, 136, 0, 132, 12, 112, 15, 100, 7]); put('#2f3748'); poly(c, [110, -9, 128, -8, 131, 0, 128, 8, 110, 9]); put('#ffe08a'); c.fillStyle = '#ffffff'; poly(c, [113, -6, 124, -5, 126, -1, 113, -1]); c.fill();
  } else if (k === 'cassa') {
    c.rotate(-(Math.PI / 2 - wp * DEG)); poly(c, [-29, -56, 29, -56, 29, 2, -29, 2]); put('#a8703c'); c.fillStyle = '#7a4c28'; c.fillRect(-29, -20, 58, 22); c.fillStyle = '#d09a58'; c.fillRect(-29, -56, 58, 7); c.fillRect(-29, -56, 7, 58); c.fillStyle = '#5a3620'; c.fillRect(22, -56, 7, 58); c.fillRect(-29, -5, 58, 7); c.strokeStyle = '#d09a58'; c.lineWidth = 6; c.beginPath(); c.moveTo(-20, -6); c.lineTo(20, -47); c.stroke(); c.strokeStyle = '#5a3620'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-22, -28); c.lineTo(22, -28); c.stroke();
  } else {
    c.beginPath(); c.moveTo(-18, -2.6); c.lineTo(34, -5); c.quadraticCurveTo(78, -12, 82, -3); c.lineTo(82, 4); c.quadraticCurveTo(78, 12, 34, 5); c.lineTo(-18, 2.6); c.closePath(); put('#8a5a34');
    c.fillStyle = shade('#8a5a34'); c.beginPath(); c.moveTo(-18, 0); c.lineTo(82, 1); c.quadraticCurveTo(78, 12, 34, 5); c.lineTo(-18, 2.6); c.fill();
    c.strokeStyle = '#2a2430'; c.lineWidth = 1; for (const [x, y] of [[44, -8], [58, -10], [72, -9], [50, 8], [66, 9], [80, -1]]) { poly(c, [x - 3, y * 0.7, x, y * 1.7, x + 3, y * 0.7]); c.fillStyle = '#d3dae4'; c.stroke(); c.fill(); }
  }
  c.restore();
}

function torso(c: Ctx, L: Look, mk: number, fem: boolean, chain: (k: string) => V[][]) {
  const { j, s, def } = L, id = def.id;
  const ux = j.chest.x - j.hip.x, uy = j.chest.y - j.hip.y, l = Math.hypot(ux, uy) || 1;
  const wide = 0.86 + 0.24 * Math.min(1, Math.abs(j.shN.x - j.shF.x) / (def.build.sho * 1.6));
  const k = mk * wide * (fem ? 1.08 : 1.17);
  // schiena come tubo dal bacino al collo
  const p0 = { x: j.hip.x - (ux / l) * 9, y: j.hip.y - (uy / l) * 9 }, p2 = { x: j.chest.x + (ux / l) * 3, y: j.chest.y + (uy / l) * 3 };
  const pr: Prof = fem
    ? [[0, 10, 13], [0.1, 13, 15], [0.24, 12, 12.5], [0.42, 9, 9.4], [0.55, 10, 10.6], [0.72, 17.4, 13], [0.86, 15, 14.4], [1, 7.5, 9]]
    : [[0, 11, 12], [0.1, 13.4, 13.4], [0.24, 13, 12.4], [0.42, 12, 11.4], [0.58, 14.4, 14], [0.74, 19, 17.6], [0.88, 17.6, 18.4], [1, 8.5, 11]];
  const t = tube(p0, j.waist, p2, pr, k), n = t.len - 1;
  // la normale "davanti" del busto punta in basso-avanti: qui il tubo sale, quindi si inverte
  t.n = t.n.map((v) => ({ x: -v.x, y: -v.y }));
  const sk = s.skin;
  const top = id === 'nyx' || id === 'vesna' || id === 'azrak' || id === 'ora' || id === 'fosco' ? s.a : sk;
  limb(c, t, top);
  const P = (i: number, o: number): V => { const w = o >= 0 ? t.f[i] * o : t.b[i] * o; return { x: t.p[i].x + t.n[i].x * w, y: t.p[i].y + t.n[i].y * w }; };
  const line = (pts: V[], col: string, w: number) => { c.beginPath(); smooth(c, pts, true); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const patch = (pts: V[], col: string) => { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); c.closePath(); c.fillStyle = col; c.fill(); };
  if (j.dorso) schiena(c, L, fem, top, t, P, line, patch); else {
  if (top === sk && !fem) {
    // pettorali, addominali, costato
    line([P(10, 0.98), P(9, 0.7), P(9, 0.3), P(10, 0.02)], deep(sk), 2);
    line([P(12, 0.1), P(11, 0.14), P(9, 0.42)], shade(sk), 1.8);
    line([P(12, 0.86), P(11, 0.86), P(10, 0.8)], lite(sk), 3);
    line([P(9, 0.5), P(7, 0.56), P(4, 0.5), P(2, 0.5)], shade(sk), 1.8);
    for (const i of [8, 6, 4]) line([P(i, 0.94), P(i, 0.55), P(i, 0.2)], shade(sk), 1.7);
    for (const i of [7, 5]) line([P(i, 0.82), P(i, 0.66)], lite(sk), 2.4);
    for (const i of [8, 7]) line([P(i, -0.06), P(i - 1, 0.12)], shade(sk), 1.5);
  } else if (fem) { line([P(12, 0.72), P(11, 0.86), P(10, 0.84)], lite(top), 2.6); if (top === sk) { line([P(8, 0.55), P(5, 0.6), P(3, 0.5)], shade(sk), 1.5); line([P(9, 0.94), P(9, 0.4)], shade(sk), 1.6); } }
  switch (id) {
    case 'kael': // tatuaggio del drago sulla schiena e corda
      line([P(12, -0.7), P(10, -0.3), P(8, -0.75), P(6, -0.3)], mix(s.c, sk, 0.25), 3); line([P(11, -0.4), P(10, -0.7)], mix(s.c, sk, 0.25), 2);
      limb(c, t, s.a, 0, 2, 3); limb(c, t, s.c, 2, 3, 2.6); break;
    case 'nyx': patch([P(12, 0.2), P(12, 0.9), P(4, 0.2), P(4, -0.2)], s.b); line([P(13, 0.4), P(9, 0.5), P(3, 0.7)], s.c, 2.2); limb(c, t, s.d, 2, 3, 1.6); limb(c, t, s.b, 0, 1, 1); break;
    case 'boro': line([P(12, -0.4), P(9, 0.2), P(3, 0.6)], INK, 9); line([P(12, -0.4), P(9, 0.2), P(3, 0.6)], s.a, 6.4); { const q = P(9, 0.2); c.beginPath(); c.arc(q.x, q.y, 6, 0, TAU); c.fillStyle = s.d; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); } limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 3, 4); break;
    case 'vesna': patch([P(13, 0.3), P(13, 0.95), P(3, 0.86), P(3, 0.4)], s.d); line([P(12, 0.62), P(8, 0.66), P(3, 0.62)], s.b, 1.8); for (const i of [11, 9, 7, 5]) { const q = P(i, 0.8); c.beginPath(); c.arc(q.x, q.y, 1.6, 0, TAU); c.fillStyle = s.c; c.fill(); } limb(c, t, s.b, 0, 1, 2); limb(c, t, s.c, 2, 3, 1.8); break;
    case 'volt': limb(c, t, s.a, 3, 13, 1.8); patch([P(12, 0.42), P(12, 0.95), P(4, 0.8), P(4, 0.5)], sk); line([P(12, 0.4), P(8, 0.44), P(4, 0.46)], s.c, 3); line([P(11, -0.5), P(7, -0.4)], s.c, 3); limb(c, t, s.b, 0, 2, 2.4); { const q = P(3, 0.7); c.fillStyle = s.glow; poly(c, [q.x - 4, q.y - 4, q.x + 4, q.y - 3, q.x + 3, q.y + 4, q.x - 4, q.y + 3]); c.fill(); } break;
    case 'oryn': patch([P(13, -1.04), P(13, -0.1), P(9, 0.5), P(4, 1.1), P(1, 1.1), P(0, -1.1), P(6, -1.1)], s.a); line([P(13, -0.1), P(9, 0.5), P(4, 1.1)], INK, 5); line([P(13, -0.1), P(9, 0.5), P(4, 1.1)], s.c, 3); line([P(11, -0.6), P(7, -0.2), P(3, -0.4)], shade(s.a), 3); limb(c, t, s.a, 0, 2, 4); limb(c, t, s.c, 2, 3, 3.6);
      for (let i = 0; i < 9; i++) { const q = i / 8, a = P(13, -0.6 + q * 1.5), y = Math.sin(q * Math.PI) * 24; c.beginPath(); c.arc(a.x, a.y + y, 4, 0, TAU); c.fillStyle = i === 4 ? s.d : mix(s.c, '#000000', 0.2); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); c.fill(); } break;
    case 'mirta': limb(c, t, s.a, 9, 12, 1.6); line([P(12, 0.9), P(10, 0.5), P(9, 0.95)], s.c, 2.4); limb(c, t, s.a, 0, 2, 2); limb(c, t, s.d, 2, 3, 2); line([P(8, 0.2), P(6, 0.6), P(4, 0.2)], mix(s.c, sk, 0.4), 2.4); break;
    case 'kenji': limb(c, t, s.c, 3, 13, 2); patch([P(13, 0.2), P(13, 1), P(7, 0.95), P(5, 0.6)], sk); line([P(13, 0.2), P(9, 0.5), P(5, 0.72)], s.a, 4); line([P(12, 0.5), P(10, 0.6), P(9, 0.86)], shade(sk), 1.8); patch([P(12, -0.9), P(12, -0.4), P(9, -0.5), P(9, -0.95)], s.a); limb(c, t, s.a, 0, 2, 4); limb(c, t, s.d, 2, 3, 3); break;
    case 'marea': limb(c, t, s.a, 8, 12, 1.4); limb(c, t, s.a, 0, 3, 1.6); line([P(12, 0.6), P(10, 0.3), P(8, 0.7)], s.c, 2.4); limb(c, t, s.d, 3, 3, 2); line([P(12, -0.4), P(10, -0.6), P(8, -0.3)], s.c, 2); break;
    case 'toro': limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 4, 4); { const q = P(3, 0.5); c.beginPath(); c.ellipse(q.x, q.y, 11, 8.6, 0, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fill(); c.fillStyle = shade(s.c); c.beginPath(); c.arc(q.x, q.y, 4, 0, TAU); c.fill(); } break;
    case 'azrak': patch([P(13, -0.8), P(13, 0.9), P(9, 1.04), P(7, 0.2), P(9, -0.96)], s.d); line([P(13, 0.2), P(10, 0.3), P(7, 0.2)], INK, 2); line([P(12, 0.9), P(9, 0.96)], lite(s.d), 2.6); for (const i of [6, 4]) { patch([P(i, 0.96), P(i, -0.9), P(i - 1, -0.86), P(i - 1, 0.92)], s.d); } { const q = P(10, 0.34), g = 0.7 + Math.sin(L.t * 0.08) * 0.3; c.beginPath(); c.arc(q.x, q.y, 6, 0, TAU); c.fillStyle = mix(s.b, s.glow, g); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); } limb(c, t, s.b, 0, 1, 3); limb(c, t, s.d, 2, 3, 3.6); break;
    case 'zaira': limb(c, t, s.a, 8, 13, 1.8); line([P(12, 0.9), P(10, 0.6), P(8, 0.9)], s.c, 2.4); limb(c, t, s.a, 0, 2, 2.2); limb(c, t, s.b, 2, 3, 2.8); { const q = P(3, 0.7); c.beginPath(); c.arc(q.x, q.y, 4.4, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); c.fill(); } for (let i = 0; i < 5; i++) { const a = P(13, 0.1 + i * 0.2), y = 4 + Math.sin((i / 4) * Math.PI) * 8; c.fillStyle = '#fff6e0'; c.strokeStyle = INK; c.lineWidth = 1.2; poly(c, [a.x - 2.4, a.y + y, a.x + 2.4, a.y + y, a.x, a.y + y + 8]); c.stroke(); c.fill(); } break;
    case 'fosco': patch([P(13, 0.1), P(13, 0.98), P(3, 0.96), P(4, 0.5)], s.d); line([P(13, 0.1), P(9, 0.36), P(3, 0.52)], INK, 5); line([P(13, 0.1), P(9, 0.36), P(3, 0.52)], s.c, 3); for (const i of [10, 7, 4]) { const q = P(i, 0.78); c.beginPath(); c.arc(q.x, q.y, 2, 0, TAU); c.fillStyle = s.b; c.fill(); } line([P(12, -0.5), P(7, -0.4), P(3, -0.6)], shade(s.a), 2.4); limb(c, t, s.b, 0, 2, 2); limb(c, t, s.c, 2, 3, 1.8); break;
    case 'sahir': line([P(11, -0.6), P(9, -0.2), P(10, 0.1)], s.d, 2); line([P(6, 0.4), P(5, 0.8)], s.d, 1.8); limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 4, 3); line([P(3, -0.9), P(3, 0.9)], s.c, 3); { const q = P(3, 0.6); c.beginPath(); c.ellipse(q.x, q.y, 7, 5, 0, 0, TAU); c.fillStyle = s.glow; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); } break;
    case 'dissa': limb(c, t, s.c, 7, 12, 1); limb(c, t, s.b, 0, 2, 2); limb(c, t, s.d, 2, 3, 2.6); patch([P(13, -1.04), P(13, 0.1), P(9, 0.34), P(5, 0.2), P(4, -1.08), P(9, -1.1)], s.a); line([P(13, 0.1), P(9, 0.34), P(5, 0.2)], INK, 3); line([P(12, -0.02), P(9, 0.18), P(6, 0.08)], s.d, 1.8); { const q = P(9, 0.74); c.fillStyle = s.hair; poly(c, [q.x - 5, q.y + 1, q.x + 1, q.y - 6, q.x, q.y - 1, q.x + 5, q.y - 1, q.x - 1, q.y + 7, q.x, q.y + 1]); c.fill(); } break;
    case 'ora': patch([P(13, 0.3), P(13, 0.98), P(8, 0.98), P(4, 0.7), P(8, 0.4)], s.d); line([P(13, 0.3), P(8, 0.4), P(4, 0.7)], s.c, 2.6); limb(c, t, s.a, 0, 1, 2); limb(c, t, s.c, 2, 3, 2.4); { const q = P(10, 0.66); c.beginPath(); c.arc(q.x, q.y, 5.4, 0, TAU); c.fillStyle = s.glow; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(q.x, q.y - 4); c.lineTo(q.x, q.y); c.lineTo(q.x + 3, q.y + 1); c.stroke(); } break;
  }
  }
  void n;
  // cadute davanti ai fianchi
  if (id === 'kael') for (const b of chain('cintura')) ribbon(c, b, 5, 5, s.c, shade(s.c));
  if (id === 'boro') for (const b of chain('pelle')) ribbon(c, b, 18, 24, s.a, shade(s.a));
  if (id === 'oryn') ribbon(c, chain('veste')[1], 17, 20, s.a, shade(s.a));
  if (id === 'mirta') for (const b of chain('foglie')) ribbon(c, b, 13, 3, s.a, shade(s.a));
  if (id === 'azrak') ribbon(c, chain('lembo')[0], 15, 9, s.b, deep(s.b));
  if (id === 'sahir') ribbon(c, chain('fusciacca')[0], 9, 11, s.c, shade(s.c), true, true);
  if (id === 'dissa') { const q = chain('catena')[0]; ribbon(c, q, 3, 3, s.d, shade(s.d)); }
}

type Punto = (i: number, o: number) => V;
/** il busto visto da dietro: spina, scapole, il retro del costume e un segno che è solo suo */
function schiena(c: Ctx, L: Look, fem: boolean, top: string, t: Tube, P: Punto, line: (p: V[], col: string, w: number) => void, patch: (p: V[], col: string) => void) {
  const { s, def } = L, id = def.id, sk = s.skin, a = Math.atan2(t.p[10].x - t.p[6].x, -(t.p[10].y - t.p[6].y));
  const segno = (i: number, o: number, k: number, f: () => void) => { const q = P(i, o); c.save(); c.translate(q.x, q.y); c.rotate(a); c.scale(k, k); f(); c.restore(); };
  const disco = (r: number, col: string, orlo = true) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); if (orlo) { c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); } c.fillStyle = col; c.fill(); };
  const forma = (d: string, col: string, orlo = 2) => { const q = new Path2D(d); if (orlo) { c.strokeStyle = INK; c.lineWidth = orlo; c.stroke(q); } c.fillStyle = col; c.fill(q); };
  const nuda = () => {
    line([P(13, 0.05), P(9, 0.02), P(5, 0.05), P(2, 0.05)], deep(sk), 2);
    line([P(12, 0.72), P(10, 0.42), P(8, 0.56)], shade(sk), fem ? 1.8 : 2.6); line([P(12, -0.66), P(10, -0.36), P(8, -0.52)], shade(sk), fem ? 1.8 : 2.6);
    line([P(12, 0.88), P(11, 0.66)], lite(sk), 2.6); line([P(12, -0.4), P(11, -0.5)], lite(sk), 2.2);
    if (!fem) { line([P(8, 0.86), P(6, 0.5), P(4, 0.3)], shade(sk), 1.8); line([P(8, -0.8), P(6, -0.44), P(4, -0.24)], shade(sk), 1.8); }
  };
  if (top === sk) nuda(); else { line([P(13, 0.05), P(8, 0.02), P(3, 0.05)], shade(top), 2.2); line([P(12, 0.7), P(10, 0.44), P(8, 0.6)], shade(top), 2); line([P(12, -0.62), P(10, -0.36), P(8, -0.5)], shade(top), 2); line([P(12, 0.9), P(10, 0.86)], lite(top), 2.4); }
  switch (id) {
    case 'kael': segno(9, 0.02, 1, () => { forma('M-2 -15 C10 -16 12 -5 3 -2 C-6 1 -8 6 0 9 C5 11 9 9 10 5 C12 13 3 18 -5 13 C-14 7 -9 -2 -1 -5 C5 -7 3 -11 -3 -10 L-7 -13 Z', s.c, 0); forma('M-3 -16 L-9 -19 L-6 -13 L-11 -11 L-3 -9 Z', s.glow, 0); }); limb(c, t, s.a, 0, 2, 3); limb(c, t, s.c, 2, 3, 2.6); break;
    case 'nyx': patch([P(13, 0.3), P(9, 0.08), P(3, 0.3), P(3, -0.3), P(9, -0.08), P(13, -0.3)], s.b); segno(9, 0, 1, () => forma('M3 -11 C-9 -9 -9 8 3 10 C-3 5 -3 -6 3 -11 Z', s.c, 0)); line([P(12, 0.8), P(4, -0.7)], s.d, 2.2); limb(c, t, s.d, 2, 3, 1.6); limb(c, t, s.b, 0, 1, 1); break;
    case 'boro': line([P(12, 0.8), P(9, 0), P(3, -0.8)], INK, 9); line([P(12, 0.8), P(9, 0), P(3, -0.8)], s.a, 6.4); segno(9, 0.02, 1, () => { forma('M-11 5 L-6 -8 L5 -10 L11 -1 L7 9 L-5 10 Z', s.d); forma('M-6 -8 L0 0 L-5 10 L-11 5 Z', shade(s.d), 0); }); limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 3, 4); break;
    case 'vesna': for (const i of [11, 9, 7, 5]) { line([P(i, 0.24), P(i - 1, -0.24)], s.c, 1.6); line([P(i, -0.24), P(i - 1, 0.24)], s.c, 1.6); } segno(12, 0, 0.9, () => { for (let q = 0; q < 6; q++) { c.rotate(TAU / 6); forma('M-1 0 L-1 -8 L0 -10 L1 -8 L1 0 Z', s.d, 0); } }); limb(c, t, s.b, 0, 1, 2); limb(c, t, s.c, 2, 3, 1.8); break;
    case 'volt': limb(c, t, s.a, 3, 13, 1.8); line([P(12, 0.6), P(4, 0.5)], s.b, 3); line([P(12, -0.6), P(4, -0.5)], s.b, 3); segno(9, 0, 1.1, () => forma('M3 -13 L-7 2 L-1 2 L-4 13 L8 -3 L1 -3 Z', s.c)); limb(c, t, s.b, 0, 2, 2.4); break;
    case 'oryn': patch([P(13, -1.04), P(13, 1.04), P(6, 1.1), P(0, 1.1), P(0, -1.1), P(6, -1.1)], s.a); line([P(12, 0.6), P(8, 0.2), P(4, 0.7)], shade(s.a), 3); line([P(11, -0.6), P(7, -0.2), P(3, -0.5)], shade(s.a), 3); segno(9, 0, 1, () => { c.strokeStyle = s.c; c.lineWidth = 3; c.beginPath(); for (let q = 0; q < 26; q++) { const w = q * 0.42, r = 1 + q * 0.42; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.stroke(); }); limb(c, t, s.a, 0, 2, 4); limb(c, t, s.c, 2, 3, 3.6); break;
    case 'mirta': limb(c, t, s.a, 9, 12, 1.6); segno(8, 0, 1, () => { for (const [x, y, r] of [[0, -9, 0], [-5, -2, -0.9], [5, 0, 0.9], [0, 6, 3.1]]) { c.save(); c.translate(x, y); c.rotate(r); forma('M0 5 C-5 0 -4 -6 0 -9 C4 -6 5 0 0 5 Z', s.a, 1.4); c.restore(); } }); line([P(6, 0.7), P(4, 0.1), P(3, 0.6)], mix(s.c, sk, 0.4), 2.4); limb(c, t, s.a, 0, 2, 2); limb(c, t, s.d, 2, 3, 2); break;
    case 'kenji': limb(c, t, s.c, 3, 13, 2); line([P(13, 0), P(3, 0)], shade(s.c), 2.4); segno(9, 0, 1, () => { disco(11, s.a); disco(7.4, s.c, false); forma('M-7 3 C-3 -3 3 4 7 -3 L7 2 C3 8 -3 1 -7 7 Z', s.a, 0); }); limb(c, t, s.a, 0, 2, 4); segno(2, 0, 1, () => forma('M-9 -4 L0 0 L9 -4 L8 5 L0 2 L-8 5 Z', s.d)); limb(c, t, s.d, 2, 3, 3); break;
    case 'marea': limb(c, t, s.a, 11, 12, 1.4); line([P(12, 0.6), P(9, 0.1), P(6, 0.5)], s.c, 2.4); line([P(12, -0.6), P(9, -0.1), P(6, -0.5)], s.c, 2.4); segno(8, 0, 1, () => forma('M-10 4 C-8 -8 4 -10 8 -3 C4 -5 0 -3 2 1 C5 5 10 2 11 0 C10 9 -4 11 -10 4 Z', s.a, 1.6)); limb(c, t, s.a, 0, 3, 1.6); limb(c, t, s.d, 3, 3, 2); break;
    case 'toro': segno(10, 0, 1.15, () => { forma('M-13 -9 C-11 -2 -7 -1 -5 -3 L5 -3 C7 -1 11 -2 13 -9 C15 1 9 5 5 5 L3 13 L-3 13 L-5 5 C-9 5 -15 1 -13 -9 Z', mix(s.a, sk, 0.2), 0); }); limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 4, 4); break;
    case 'azrak': patch([P(13, -1), P(13, 1), P(9, 1.06), P(8, 0), P(9, -1.06)], s.d); for (const i of [11, 9, 7, 5, 3]) segno(i, 0, 1 - (11 - i) * 0.05, () => forma('M-6 3 L0 -9 L6 3 L0 6 Z', i % 4 === 3 ? s.c : s.d)); limb(c, t, s.b, 0, 1, 3); limb(c, t, s.d, 2, 3, 3.6); break;
    case 'zaira': limb(c, t, s.a, 8, 13, 1.8); line([P(12, 0.5), P(9, -0.2), P(5, -0.7)], INK, 6); line([P(12, 0.5), P(9, -0.2), P(5, -0.7)], s.b, 3.6); segno(7, 0.36, 0.9, () => { disco(3.6, s.c, false); for (const [x, y] of [[-6, -5], [-2, -8], [3, -8], [7, -4]]) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); } }); limb(c, t, s.a, 0, 2, 2.2); limb(c, t, s.b, 2, 3, 2.8); break;
    case 'fosco': line([P(13, 0.4), P(8, 0.2), P(1, 0.3)], shade(s.a), 3); line([P(13, -0.4), P(8, -0.2), P(1, -0.3)], shade(s.a), 3); segno(8, 0, 1, () => { c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; for (const x of [-8, 0, 8]) { c.beginPath(); c.moveTo(x, -20); c.lineTo(x * 0.6, 3); c.stroke(); } forma('M-11 0 L11 0 L11 3 L2 3 L2 11 L-2 11 L-2 3 L-11 3 Z', s.c); }); limb(c, t, s.b, 0, 2, 2); segno(2, 0, 1, () => { disco(2.4, s.c); }); break;
    case 'sahir': segno(9, 0, 1, () => { for (let q = 0; q < 8; q++) { c.rotate(TAU / 8); forma('M-2 -5 L0 -13 L2 -5 Z', s.d, 0); } disco(5, s.d, false); disco(2.6, sk, false); }); limb(c, t, s.a, 0, 2, 3); limb(c, t, s.d, 2, 4, 3); line([P(3, -0.9), P(3, 0.9)], s.c, 3); break;
    case 'dissa': limb(c, t, s.b, 0, 2, 2); limb(c, t, s.d, 2, 3, 2.6); patch([P(13, -1.04), P(13, 1.04), P(8, 1.06), P(4, 1), P(4, -1.08), P(9, -1.1)], s.a); line([P(4, 1), P(4, -1.08)], INK, 3); segno(9, 0, 1.05, () => { forma('M-9 -3 C-9 -14 9 -14 9 -3 C9 1 6 3 5 4 L5 9 L-5 9 L-5 4 C-6 3 -9 1 -9 -3 Z', s.hair); forma('M-6 -3 L-1 -4 L-2 1 L-6 1 Z M6 -3 L1 -4 L2 1 L6 1 Z', INK, 0); c.strokeStyle = INK; c.lineWidth = 1.3; for (const x of [-2, 1, 4]) { c.beginPath(); c.moveTo(x - 1, 5); c.lineTo(x - 1, 9); c.stroke(); } }); for (const o of [0.86, -0.86]) line([P(12, o), P(11, o)], s.d, 3); break;
    case 'ora': segno(9, 0, 1.1, () => { for (let q = 0; q < 8; q++) { c.rotate(TAU / 8); forma('M-2.4 -7 L-2 -12 L2 -12 L2.4 -7 Z', s.c, 1.2); } disco(8, s.c); disco(4, s.glow, false); }); limb(c, t, s.a, 0, 1, 2); limb(c, t, s.c, 2, 3, 2.4); break;
  }
}
/** cosa copre la nuca di ognuno */
const NUCA: Record<FighterId, 'hair' | 'skin' | 'a' | 'c' | 'd'> = { kael: 'hair', nyx: 'hair', boro: 'skin', vesna: 'hair', volt: 'hair', oryn: 'hair', mirta: 'hair', kenji: 'hair', marea: 'hair', toro: 'a', azrak: 'd', zaira: 'd', fosco: 'hair', sahir: 'c', dissa: 'hair', ora: 'hair' };
function nuca(c: Ctx, L: Look) {
  const id = L.def.id, col = L.s[NUCA[id]], sotto = id === 'oryn' || id === 'fosco';
  const q = new Path2D(sotto ? 'M-15 -8 L18 -8 C18 2 15 10 9 14 C4 16 -6 14 -10 9 C-15 4 -16 -2 -15 -8 Z' : 'M-16 -7 C-14 -21 14 -21 17 -8 C20 1 17 10 11 15 L8 11 L5 17 L1 12 L-3 16 L-6 10 L-11 11 C-16 5 -17 -1 -16 -7 Z');
  c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(q); c.fillStyle = col; c.fill(q); c.save(); c.clip(q); c.fillStyle = shade(col); c.fill(new Path2D('M-20 -20 L-6 -20 C-10 -6 -4 8 4 20 L-20 20 Z'));
  c.strokeStyle = id === 'boro' ? shade(col) : deep(col); c.lineWidth = 1.7; for (const x of id === 'boro' ? [1] : [-7, 0, 7, 12]) { c.beginPath(); c.moveTo(x * 0.6, id === 'boro' ? 4 : -13); c.quadraticCurveTo(x * 1.3, 0, x, 14); c.stroke(); }
  c.strokeStyle = lite(col); c.lineWidth = 2.6; c.beginPath(); c.moveTo(4, -13); c.quadraticCurveTo(12, -12, 14, -4); c.stroke(); c.restore();
}

function neckHead(c: Ctx, L: Look, chain: (k: string) => V[][]) {
  const { j, s, def } = L, id = def.id, fem = FEMALE.has(id), K = def.build.head / 16 * L.head;
  const sk = id === 'nyx' ? s.b : id === 'fosco' ? s.d : s.skin;
  // collo
  const w = fem ? 5 : 7 * Math.pow(def.build.bulk, 0.6);
  c.beginPath(); c.moveTo(j.chest.x - w * 1.5, j.chest.y - 1); c.quadraticCurveTo(j.neck.x - w, j.neck.y, j.head.x - w * 0.8, j.head.y + 4); c.lineTo(j.head.x + w * 0.7, j.head.y + 6); c.quadraticCurveTo(j.neck.x + w * 0.8, j.neck.y, j.chest.x + w * 1.1, j.chest.y + 1); c.closePath();
  c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fillStyle = shade(sk); c.fill();
  if (id === 'vesna') { c.beginPath(); c.ellipse(j.chest.x + 1, j.chest.y - 2, 15, 7, 0.1, 0, TAU); c.fillStyle = s.d; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); }
  if (id === 'nyx') { c.beginPath(); c.ellipse(j.neck.x, j.neck.y + 4, 13, 7.6, 0.1, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fill(); c.beginPath(); c.ellipse(j.neck.x - 2, j.neck.y + 6, 10, 4, 0.1, 0, TAU); c.fillStyle = shade(s.c); c.fill(); }
  if (id === 'vesna') { const tr = chain('treccia')[0]; ribbon(c, tr, 11, 5, s.hair, shade(s.hair)); c.strokeStyle = shade(s.hair); c.lineWidth = 1.6; for (let i = 1; i < tr.length - 1; i++) { const p = tr[i], q = tr[i + 1]; c.beginPath(); c.moveTo(p.x - 4, p.y); c.lineTo(q.x + 2, q.y); c.lineTo(p.x + 4.4, p.y); c.stroke(); } const e = tr[tr.length - 1]; c.beginPath(); c.arc(e.x, e.y, 3.6, 0, TAU); c.fillStyle = s.c; c.fill(); }
  if (id === 'zaira') ciuffi(c, j.chest.x - 3, j.chest.y - 2, 19, s.d);
  if (id === 'fosco') { ribbon(c, chain('fiocco')[0], 14, 18, '#ffffff', '#c9c0d0', true, true); }
  if (id === 'dissa') { c.beginPath(); c.ellipse(j.neck.x, j.neck.y + 2, 9, 3.6, 0.1, 0, TAU); c.fillStyle = s.d; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); }
  if (id === 'kenji') ribbon(c, chain('codino')[0], 9, 2, s.hair, shade(s.hair));
  if (id === 'nyx') { ribbon(c, chain('coda')[0], 12, 2, s.hair, shade(s.hair)); }

  c.save(); c.translate(j.head.x, j.head.y); c.rotate(j.headA); c.scale(K * (j.back ? -1 : 1) * 1.04, K * 1.04);
  face(c, L, fem); if (j.nuca) nuca(c, L);
  c.restore();
  if (id === 'oryn') { const b = chain('barba')[0]; ribbon(c, b, 15, 3, s.hair, shade(s.hair)); }
}

/** testa in uno spazio suo: origine al centro, guarda a destra, raggio circa 16 */
function face(c: Ctx, L: Look, fem: boolean) {
  const { s, def, mood } = L, id = def.id, sk = s.skin;
  const P = (d: string) => new Path2D(d);
  const ink = (p: Path2D, f: string, w = 2.4) => { c.strokeStyle = INK; c.lineWidth = w; c.stroke(p); c.fillStyle = f; c.fill(p); };
  const fill = (p: Path2D, f: string) => { c.fillStyle = f; c.fill(p); };
  const hairBack = id === 'marea' || id === 'mirta' || id === 'vesna' || id === 'ora' || id === 'zaira';
  if (hairBack) ink(P('M2 -19 C-14 -20 -20 -8 -18 4 C-17 11 -12 13 -8 11 L2 0 Z'), shade(s.hair));
  const heavy = id === 'boro' || id === 'toro' || id === 'azrak';
  // profilo di tre quarti
  const skull = fem
    ? P('M-13 -4 C-14 -15 -5 -18 2 -18 C10 -18 14 -12 14 -6 L14.4 -3 L17 1.6 L14.6 3.4 L15 6 L13.6 7 L13.4 9 C12.6 12.6 9.6 14 7.4 13.4 C3 12 -3 9 -5 6 C-9 6 -13 2 -13 -4 Z')
    : heavy
      ? P('M-14 -4 C-15 -15 -6 -18.4 2 -18 C10 -18 14.4 -13 14.4 -7 L15.6 -5 L18.6 2 L15.6 3.4 L16 6 L15 7.4 L15.4 11 C14.6 16 10 17 6 16.4 C0 15.4 -5 12 -7 8 C-11 7 -14 2 -14 -4 Z')
      : P('M-13.4 -4 C-14.4 -15 -5 -18.4 2 -18 C10 -18 14 -13 14 -7 L15 -4.6 L18 1.8 L15 3.4 L15.4 6 L14.2 7.2 L14.4 10 C13.6 14.4 10 15.2 7 14.6 C1 13.4 -4 10 -6 7 C-10 6.4 -13.4 2 -13.4 -4 Z');
  ink(skull, sk);
  c.save(); c.clip(skull);
  fill(P('M-16 -20 L-2 -20 C-5 -8 -2 2 4 8 L16 12 L16 20 L-16 20 Z'), shade(sk));
  fill(P('M9 -3 L15 -5 L15 -3 L10 0 Z'), shade(sk)); // incavo dell'occhio
  fill(P('M13.4 -1 L17.4 1.6 L14 2.6 Z'), shade(sk));
  c.restore();
  // orecchio
  if (id !== 'nyx' && id !== 'azrak' && id !== 'toro' && id !== 'ora') { ink(P('M-5 -4 C-9 -6 -10 1 -6 4 C-4 5 -3 2 -3 0 Z'), sk, 1.8); fill(P('M-6 -2 C-8 -1 -7 2 -5.4 2.6 Z'), deep(sk)); }
  // occhio e sopracciglio
  const glow = id === 'nyx' || id === 'azrak' || mood === 'atk';
  if (mood === 'ko') { c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(7, -4); c.lineTo(12, -1); c.moveTo(12, -4.4); c.lineTo(7, -0.6); c.stroke(); }
  else if (mood === 'hurt') { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(6.4, -4.4); c.lineTo(11.4, -2.4); c.lineTo(6.8, -0.8); c.stroke(); }
  else {
    fill(P('M5.6 -3.4 C8 -5.4 11.6 -5 13 -3 C11.4 -0.8 8 -0.6 5.6 -3.4 Z'), glow ? mix(s.glow, '#ffffff', 0.5) : '#fbf7f2');
    if (!glow) { c.beginPath(); c.ellipse(10.4, -2.9, 1.5, 2, 0, 0, TAU); c.fillStyle = mix(s.glow, INK, 0.55); c.fill(); }
    c.strokeStyle = INK; c.lineWidth = fem ? 1.9 : 1.6; c.beginPath(); c.moveTo(5, -3.6); c.quadraticCurveTo(9, -6, 13.4, -3.2); c.stroke();
    if (fem) { c.beginPath(); c.moveTo(5.4, -3.6); c.lineTo(3, -5.2); c.stroke(); }
  }
  c.strokeStyle = id === 'vesna' || id === 'oryn' ? shade(s.hair) : id === 'volt' ? s.hair : mix(s.hair, INK, 0.5); c.lineWidth = fem ? 1.9 : 3; c.beginPath(); c.moveTo(4.6, mood === 'hurt' ? -8.6 : -7.8); c.quadraticCurveTo(9, -9.6, 14.2, mood === 'hurt' ? -8.6 : -6.2); c.stroke();
  // bocca
  c.strokeStyle = deep(sk); c.lineWidth = 1.7;
  if (mood === 'atk' || mood === 'hurt') { fill(P('M8.6 6.4 L15 5.6 C14.6 10 10 10.4 8.6 6.4 Z'), '#3a0c18'); fill(P('M9.4 6.6 L14.8 6 L14.4 7.4 L10 7.8 Z'), '#ffffff'); }
  else { c.beginPath(); c.moveTo(9, 7.6); c.quadraticCurveTo(12, 8, 14.6, 6.6); c.stroke(); if (fem) { c.strokeStyle = mix(sk, '#b0203c', 0.5); c.lineWidth = 2; c.beginPath(); c.moveTo(11.4, 6.8); c.lineTo(15, 6.2); c.stroke(); } }

  const H = s.hair, HS = shade(H), HL = mix(H, '#ffffff', 0.28);
  switch (id) {
    case 'kael':
      ink(P('M14 -10 C18 -15 19 -21 17 -27 C14 -23 12 -22 10 -21 C11 -27 9 -32 4 -36 C4 -30 1 -27 -2 -25 C-5 -30 -10 -33 -17 -34 C-14 -30 -13 -27 -13 -24 C-18 -26 -24 -26 -30 -23 C-24 -20 -21 -17 -20 -14 C-24 -13 -28 -10 -31 -5 C-24 -6 -20 -4 -18 0 C-17 5 -12 5 -9 1 C-9 -4 -7 -7 -3 -9 C3 -11 9 -11 14 -10 Z'), H);
      fill(P('M-8 -14 C-9 -20 -11 -22 -13 -24 C-18 -26 -24 -26 -30 -23 C-24 -20 -21 -17 -20 -14 C-24 -13 -28 -10 -31 -5 C-24 -6 -20 -4 -18 0 C-17 5 -12 5 -9 1 C-9 -4 -7 -7 -3 -9 Z'), HS);
      for (const d of ['M17 -27 C14 -23 12 -22 10.6 -21 C12 -18 13 -17 14 -16 C16 -19 17 -23 17 -27 Z', 'M4 -36 C4 -31 2 -28 0 -26 C2 -24 4 -23 6 -23 C7 -28 6 -32 4 -36 Z', 'M-17 -34 C-14 -30 -13 -27 -12.6 -24 C-10 -23 -9 -23 -7 -24 C-8 -29 -12 -32 -17 -34 Z', 'M-30 -23 C-25 -21 -22 -18 -20.6 -15 C-18 -16 -17 -17 -16 -19 C-20 -23 -25 -24 -30 -23 Z', 'M-31 -5 C-25 -7 -21 -5 -18.6 -2 C-17 -4 -17 -6 -18 -9 C-23 -10 -28 -8 -31 -5 Z']) fill(P(d), s.glow);
      ink(P('M-14.4 -9 C-6 -12.6 6 -14 14.4 -11.6 L14.8 -8 C6 -10.6 -6 -8.6 -14 -4.6 Z'), s.c, 1.8); fill(P('M-14.4 -9 L-4 -12 L-4 -8.6 L-14 -4.6 Z'), shade(s.c));
      break;
    case 'nyx': // maschera e frangia
      ink(P('M1 0 C6 2.6 12 2 17.4 0.6 L15.4 9 C13 14.6 8 15 4 13 C-1 11 -6 8 -8 3 Z'), s.b, 2); fill(P('M1 0 C2 6 6 11 11 14 C7 15 3 13 0 11.6 C-4 9 -6 7 -8 3 Z'), deep(s.b)); c.strokeStyle = s.c; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2, 2.6); c.quadraticCurveTo(9, 5, 16.6, 3); c.stroke();
      ink(P('M14 -8 C16 -18 8 -23 -1 -22 C-13 -21 -18 -11 -15 -1 C-12 6 -8 6 -6 2 C-6 -4 -3 -8 2 -10 L4 -4 L8 -11 L10 -6 Z'), H); fill(P('M-2 -21 C-13 -20 -18 -11 -15 -1 C-12 6 -8 6 -6 2 C-9 -6 -8 -15 -2 -21 Z'), HS); fill(P('M0 -19 C5 -20 9 -18 11 -14 C6 -16 3 -16 -1 -15 Z'), mix(H, s.c, 0.5));
      ink(P('M-10 -16 L-15 -13 L-12 -9 L-7 -12 Z'), s.c, 1.6);
      break;
    case 'boro':
      ink(P('M-6 2 C-2 8 4 6 8 6.4 L16.6 5 C18 12 16 20 12 25 C9 30 4 27 0 26 C-6 22 -10 12 -9 4 Z'), H); fill(P('M-6 2 C-2 12 2 20 8 27 C4 28 2 27 0 26 C-6 22 -10 12 -9 4 Z'), HS); c.strokeStyle = HS; c.lineWidth = 1.8; for (const x of [6, 11]) { c.beginPath(); c.moveTo(x, 9); c.quadraticCurveTo(x + 2, 17, x - 1, 24); c.stroke(); }
      ink(P('M5 20 L12 20 L11 24 L6 24 Z'), s.c, 1.4); fill(P('M9 5 L17 3.6 L17 6 L10 8 Z'), HL);
      if (mood === 'atk') fill(P('M10 7 L15 6.4 L14 9 Z'), '#ffffff');
      c.strokeStyle = '#3f6a7a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-8, -13); c.lineTo(0, -9); c.lineTo(-4, -4); c.moveTo(-2, -16); c.lineTo(6, -12); c.stroke();
      c.strokeStyle = lite(sk); c.lineWidth = 2.6; c.beginPath(); c.moveTo(3, -15.4); c.quadraticCurveTo(9, -15, 11, -11.6); c.stroke();
      break;
    case 'vesna':
      ink(P('M14.4 -7 C16 -17 10 -23 0 -23 C-12 -23 -19 -13 -17 -1 C-14 6 -10 5 -8 0 C-7 -6 -2 -10 6 -13 C6 -9 9 -8 14.4 -7 Z'), H); fill(P('M-4 -22 C-14 -20 -19 -12 -17 -1 C-14 6 -10 5 -8 0 C-10 -8 -9 -16 -4 -22 Z'), HS);
      ink(P('M15 -10 L18 -19 L12 -16 L10 -26 L5 -18 L-1 -27 L-2 -17 L-9 -22 L-7 -13 C1 -16 9 -14 15 -10 Z'), s.c, 1.8); fill(P('M10 -26 L5 -18 L8 -15 Z'), '#ffffff'); { c.beginPath(); c.arc(6.4, -15.4, 2.2, 0, TAU); c.fillStyle = s.glow; c.fill(); }
      break;
    case 'volt':
      ink(P('M10 -14 C17 -20 17 -26 13 -31 C11 -28 8 -27 6 -27 C7 -31 4 -36 -2 -38 C-2 -33 -5 -31 -7 -30 C-8 -34 -12 -36 -17 -35 C-14 -31 -15 -28 -16 -26 C-19 -27 -22 -26 -25 -23 C-20 -20 -18 -16 -17 -9 C-10 -14 0 -16 10 -14 Z'), H); fill(P('M-6 -15 C-10 -21 -13 -24 -16 -26 C-19 -27 -22 -26 -25 -23 C-20 -20 -18 -16 -17 -9 C-13 -12 -10 -14 -6 -15 Z'), HS); fill(P('M4 -16 C10 -20 12 -25 13 -31 C17 -26 17 -20 10 -14 Z'), HL); c.strokeStyle = HS; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, -30); c.quadraticCurveTo(-4, -22, 0, -17); c.moveTo(6, -27); c.quadraticCurveTo(4, -21, 5, -16); c.stroke();
      c.strokeStyle = mix(sk, H, 0.35); c.lineWidth = 4; c.beginPath(); c.moveTo(-11, -8); c.lineTo(-10, -2); c.stroke();
      ink(P('M-7 -7 L17 -8.4 L18.4 -2 L15 0.6 L5 0 L2 -2 L-7 -2 Z'), s.b, 2); { const g = c.createLinearGradient(3, 0, 18, 0); g.addColorStop(0, s.c); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, s.glow); c.fillStyle = g; c.fill(P('M4 -6 L16 -7 L17 -3 L14.4 -1 L6 -1.6 Z')); }
      if (mood === 'hurt' || mood === 'ko') { c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, -7); c.lineTo(11, -4); c.lineTo(9, -1); c.stroke(); }
      break;
    case 'oryn':
      ink(P('M4 6 C8 4 13 4 17 5.4 C16 9 13 9 12 8 C9 9 6 9 4 6 Z'), H, 1.6);
      ink(P('M-4 4 C0 9 4 8 7 9 L14 9.4 C15 16 12 18 8 18 C2 18 -5 12 -4 4 Z'), H, 2); fill(P('M-4 4 C-2 11 3 15 8 18 C2 18 -5 12 -4 4 Z'), HS);
      ink(P('M-30 -8 C-20 -14 -8 -24 0 -31 C8 -24 20 -15 31 -9 C20 -4 -18 -3 -30 -8 Z'), '#d9b566', 2.6); fill(P('M-30 -8 C-20 -14 -8 -24 0 -31 C-2 -22 -6 -12 -8 -5 C-16 -5 -25 -6 -30 -8 Z'), '#a37b3a');
      c.strokeStyle = '#8d6528'; c.lineWidth = 1.2; for (const x of [-20, -10, 2, 12, 21]) { c.beginPath(); c.moveTo(0, -30); c.lineTo(x, -6); c.stroke(); } fill(P('M-14 -5 L14 -5.4 L14 -2 L-13 0 Z'), 'rgba(20,10,30,.45)');
      break;
    case 'mirta':
      ink(P('M14 -8 C17 -18 9 -24 -1 -23 C-13 -22 -20 -12 -18 1 C-17 8 -11 10 -9 5 C-9 -3 -4 -8 3 -12 C6 -8 10 -8 14 -8 Z'), H); fill(P('M-4 -22 C-15 -20 -20 -11 -18 1 C-17 8 -11 10 -9 5 C-11 -5 -10 -14 -4 -22 Z'), HS);
      for (const [x, y, r] of [[-9, -20, -0.9], [-2, -24, -0.3], [6, -23, 0.3], [-15, -13, -1.4]]) { c.save(); c.translate(x, y); c.rotate(r); ink(P('M0 3 C-5 -2 -4 -10 0 -14 C4 -10 5 -2 0 3 Z'), s.a, 1.8); fill(P('M0 3 C-5 -2 -4 -10 0 -14 Z'), shade(s.a)); c.restore(); }
      { c.beginPath(); c.arc(8, -17, 4, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); c.fill(); c.beginPath(); c.arc(8, -17, 1.6, 0, TAU); c.fillStyle = '#fff3a0'; c.fill(); }
      c.strokeStyle = s.c; c.lineWidth = 2; c.beginPath(); c.moveTo(3, 1.4); c.lineTo(8, 2.6); c.moveTo(3.4, 4); c.lineTo(7.4, 4.8); c.stroke();
      break;
    case 'kenji':
      ink(P('M14 -9 C15 -18 8 -23 -2 -22 C-13 -21 -18 -12 -15 0 C-13 5 -9 4 -8 0 C-7 -6 -4 -9 0 -11 L1 -2 L5 -11 L8 -5 L10 -11 Z'), H); fill(P('M-4 -21 C-14 -19 -18 -11 -15 0 C-13 5 -9 4 -8 0 C-10 -7 -9 -15 -4 -21 Z'), HS); fill(P('M-2 -19 C4 -20 8 -18 11 -13 C6 -16 2 -16 -3 -15 Z'), mix(H, '#8a90b0', 0.5));
      ink(P('M-13 -20 L-6 -24 L-4 -18 L-10 -14 Z'), s.c, 1.8);
      c.strokeStyle = mix(sk, '#a03040', 0.6); c.lineWidth = 1.7; c.beginPath(); c.moveTo(6, -1); c.lineTo(4, 7); c.stroke();
      break;
    case 'marea':
      ink(P('M14.6 -7 C17 -17 10 -24 0 -23.6 C-13 -23 -20 -13 -18 1 C-16 8 -11 9 -9 3 C-8 -4 -3 -9 2 -12 C5 -5 10 -6 14.6 -7 Z'), H); fill(P('M-4 -23 C-15 -21 -20 -12 -18 1 C-16 8 -11 9 -9 3 C-11 -6 -10 -15 -4 -23 Z'), HS); c.strokeStyle = s.c; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -17); c.quadraticCurveTo(0, -24, 9, -18); c.stroke();
      ink(P('M-7 -1 C-14 -4 -17 -2 -20 -6 C-18 2 -16 6 -6 6 Z'), s.c, 1.6); ink(P('M4 -20 C6 -26 11 -28 15 -27 C13 -23 13 -19 9 -17 Z'), s.d, 1.6);
      { c.beginPath(); c.arc(-4.6, 6.4, 2, 0, TAU); c.fillStyle = s.d; c.fill(); }
      break;
    case 'toro': { // maschera da lottatore con le corna
      ink(P('M-15 -3 C-16 -17 -6 -20 2 -20 C11 -20 16 -14 15.6 -8 L18 2 L15 3 L6 2 L4 7 L8 15 C1 15.6 -5 12 -7 8 C-12 7 -15 2 -15 -3 Z'), s.a, 2.2); fill(P('M-15 -3 C-16 -17 -6 -20 -2 -20 C-6 -10 -4 0 4 7 L8 15 C1 15.6 -5 12 -7 8 C-12 7 -15 2 -15 -3 Z'), shade(s.a));
      fill(P('M2 -20 L6 -20 L9 -8 L6 -9 Z'), s.c); ink(P('M4 -4 C7 -8 13 -8 15.4 -4 C13 0 7 1 4 -4 Z'), s.c, 1.4);
      if (mood === 'ko' || mood === 'hurt') { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -5); c.lineTo(13, -2); c.moveTo(13, -5); c.lineTo(6, -2); c.stroke(); } else fill(P('M6 -4 C8 -6 12 -6 13.6 -4 C12 -2 8 -1.6 6 -4 Z'), mood === 'atk' ? mix(s.glow, '#ffffff', 0.6) : '#ffffff'); if (mood === 'calm') { c.beginPath(); c.arc(11, -3.9, 1.5, 0, TAU); c.fillStyle = INK; c.fill(); }
      ink(P('M-3 -18 C-4 -26 2 -32 10 -33 C7 -28 7 -24 6 -19 Z'), s.d, 2); fill(P('M-3 -18 C-4 -26 2 -32 10 -33 C3 -28 1 -24 1 -18 Z'), shade(s.d)); ink(P('M-12 -14 C-18 -18 -19 -26 -15 -31 C-13 -26 -9 -23 -5 -18 Z'), shade(s.d), 2); break;
    }
    case 'azrak':
      ink(P('M-16 -2 C-18 -18 -6 -22 3 -21 C12 -20 16 -14 16.4 -8 L19 -4 L13 -4.6 L6 -6 L8 1 L17 2 L14 13 L8 19 C0 18 -8 12 -10 7 C-14 5 -16 2 -16 -2 Z'), s.d, 2.4); fill(P('M-16 -2 C-18 -18 -6 -22 -2 -21 C-8 -10 -6 6 8 19 C0 18 -8 12 -10 7 C-14 5 -16 2 -16 -2 Z'), shade(s.d));
      fill(P('M5 -5.4 L17 -3.6 L16 1.4 L8 0.6 Z'), INK); if (mood !== 'ko') { fill(P('M7 -3.6 L16 -2 L14.6 0.4 L8.6 -0.6 Z'), s.glow); fill(P('M10 -2.6 L15 -1.6 L14 0 L11 -0.6 Z'), '#ffffff'); }
      c.strokeStyle = INK; c.lineWidth = 1.6; for (const x of [9, 11.6, 14]) { c.beginPath(); c.moveTo(x, 4.6); c.lineTo(x - 0.8, 12); c.stroke(); }
      ink(P('M4 -19 C4 -30 12 -38 22 -39 C16 -33 14 -26 13 -15 Z'), s.b, 2.2); fill(P('M7 -20 C8 -29 14 -35 22 -39 C16 -33 14 -26 13 -15 Z'), s.c); ink(P('M-11 -15 C-20 -20 -24 -32 -19 -41 C-16 -32 -10 -27 -3 -21 Z'), s.b, 2.2); fill(P('M-9 -17 C-16 -22 -20 -32 -19 -41 C-16 -32 -10 -27 -3 -21 Z'), mix(s.c, s.b, 0.4));
      break;
    case 'zaira': // cappuccio con orecchie e muso di lupo
      ink(P('M14 -7 C10 -12 4 -13 -2 -11 C-7 -8 -8 -2 -9 4 C-10 10 -15 9 -16 3 L-16 -8 L8 -17 Z'), H);
      ink(P('M19 -12 C22 -15 21 -19 17 -21 C14 -28 6 -31 -2 -30 C-15 -29 -23 -18 -22 -4 C-22 4 -20 11 -16 16 C-14 10 -14 2 -12 -4 C-8 -12 2 -15 19 -12 Z'), s.d, 2.4); fill(P('M-2 -30 C-15 -29 -23 -18 -22 -4 C-22 4 -20 11 -16 16 C-15 6 -17 -14 -2 -30 Z'), shade(s.d));
      ink(P('M-9 -27 L-15 -44 L1 -31 Z'), s.d, 2.2); fill(P('M-8 -29 L-12.6 -39 L-2 -31 Z'), s.c); ink(P('M3 -29 L4 -45 L13 -28 Z'), shade(s.d), 2.2); fill(P('M6 -30 L6 -40 L11 -29 Z'), shade(s.c));
      fill(P('M17 -21 L22 -18 L19 -15 L16 -17 Z'), INK); fill(P('M8 -22 L13 -21 L9 -19 Z'), s.glow); for (const x of [6, 11, 16]) fill(P(`M${x} -13.6 L${x + 3} -13 L${x + 1} -8 Z`), '#ffffff');
      c.strokeStyle = s.c; c.lineWidth = 2; c.beginPath(); c.moveTo(3, 2); c.lineTo(8, 3); c.moveTo(3, 4.8); c.lineTo(8, 5.4); c.stroke();
      break;
    case 'fosco': { // cilindro, maschera di porcellana crepata
      const m = P('M1 -12 C8 -14 14 -12 15 -6 L18.4 1.8 L15.4 3.6 L15.6 9 C14 14.6 9 15 6 14 C2 10 -1 0 1 -12 Z'); ink(m, '#fbf6f0', 2); fill(P('M1 -12 C0 -2 3 8 6 14 C3 12 -1 6 -1 -2 Z'), '#c9bccb');
      ink(P('M4.6 -4 C7 -7.6 12 -7.4 14 -4 C11 -1 8 -0.8 4.6 -4 Z'), INK, 0.6); fill(P('M8 -5 L12 -4.4 L10 -2.4 Z'), s.glow); fill(P('M6 -1 L10 -0.6 L7.4 8 Z'), s.c); c.strokeStyle = INK; c.lineWidth = 1.7; c.beginPath(); if (mood === 'hurt' || mood === 'ko') { c.moveTo(8, 11); c.quadraticCurveTo(11, 6.6, 15, 8.6); } else { c.moveTo(7, 6.4); c.quadraticCurveTo(11, 12, 15.6, 6); } c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(11, -13); c.lineTo(12.4, -9.6); c.lineTo(10.6, -8); c.stroke();
      ink(P('M4 -12 C-2 -12 -5 -6 -6 2 C-8 7 -13 6 -15 0 C-17 -8 -14 -16 -6 -18 Z'), H, 2); ink(P('M-24 -10 C-14 -16 12 -19 25 -15 C27 -13 24 -10 20 -10 C8 -12 -10 -9 -20 -6 C-25 -6 -26 -8 -24 -10 Z'), s.b, 2.4);
      ink(P('M-15 -13 L-20 -46 C-10 -51 8 -52 17 -48 L15 -15 C6 -17 -6 -16 -15 -13 Z'), s.b, 2.4); fill(P('M-15 -13 L-20 -46 C-17 -48 -13 -49 -9 -49.6 L-7 -15 Z'), deep(s.b)); fill(P('M8 -47 L13 -46.6 L12 -26 L8 -25 Z'), mix(s.b, '#ffffff', 0.24)); ink(P('M-15.6 -17 L-17 -26 C-6 -29 6 -29.6 15.8 -27 L15.2 -17.6 C6 -19.6 -6 -19 -15.6 -17 Z'), s.c, 1.6);
      break;
    }
    case 'sahir': // turbante, barba corta
      ink(P('M-6 3 C-2 8 3 7 7 7.4 L15 6.4 C15.6 12 14 17 9 17.6 C2 17 -5 12 -6 3 Z'), H, 1.8); fill(P('M8.6 8.6 L14 8 L13 10.4 L10 10.6 Z'), '#ffffff');
      ink(P('M-17 -4 C-21 -14 -17 -26 -4 -29 C8 -31 18 -23 17 -11 C10 -9 0 -9 -6 -6 C-9 -2 -13 0 -17 -4 Z'), s.c, 2.4); fill(P('M-4 -29 C-17 -26 -21 -14 -17 -4 C-14 -1 -11 -1 -9 -3 C-14 -12 -12 -22 -4 -29 Z'), shade(s.c));
      c.strokeStyle = shade(s.c); c.lineWidth = 2.2; for (const d of ['M-12 -24 C0 -18 10 -16 17 -14', 'M-17 -14 C-6 -14 4 -20 11 -27', 'M-16 -8 C-8 -11 0 -13 6 -10']) c.stroke(P(d)); { c.beginPath(); c.ellipse(9, -17, 3.6, 4.6, 0.2, 0, TAU); c.fillStyle = s.glow; c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); c.fill(); }
      c.strokeStyle = s.d; c.lineWidth = 1.8; c.beginPath(); c.moveTo(4, 1); c.lineTo(9, 2.4); c.stroke();
      break;
    case 'dissa': // cresta, tempie rasate, occhio dipinto
      c.strokeStyle = mix(sk, H, 0.42); c.lineWidth = 6; c.beginPath(); c.moveTo(-9, -12); c.quadraticCurveTo(-12, -5, -10, 1); c.stroke();
      ink(P('M12 -13 C16 -22 17 -31 22 -36 C14 -36 10 -33 7 -30 C8 -37 6 -42 2 -47 C-2 -41 -5 -37 -7 -32 C-10 -37 -15 -40 -21 -41 C-19 -34 -19 -30 -19 -26 C-23 -28 -28 -27 -32 -24 C-25 -20 -21 -15 -17 -4 C-12 -13 0 -17 12 -13 Z'), H); fill(P('M-17 -4 C-21 -15 -25 -20 -32 -24 C-28 -27 -23 -28 -19 -26 C-14 -20 -11 -16 -8 -13 C-12 -11 -15 -8 -17 -4 Z'), HS); for (const d of ['M22 -36 C16 -34 13 -30 11 -24 C14 -24 16 -26 17 -28 Z', 'M2 -47 C-1 -40 0 -34 2 -28 C5 -33 5 -40 2 -47 Z', 'M-21 -41 C-19 -34 -16 -30 -12 -26 C-12 -32 -16 -37 -21 -41 Z']) fill(P(d), HL);
      fill(P('M4 -2 L14 -1.6 L10 4 L9 0.6 L6 3 Z'), s.c); for (const [x, y] of [[-6.6, 3.4], [-8, 0.6], [14, 5]]) { c.beginPath(); c.arc(x, y, 1.5, 0, TAU); c.fillStyle = s.d; c.fill(); }
      break;
    case 'ora': // caschetto d'argento, diadema a ingranaggio, monocolo
      ink(P('M15 -5 C18 -17 10 -24 0 -23.6 C-13 -23 -21 -13 -20 1 C-20 9 -17 15 -10 16 C-5 15 -5 9 -6 3 C-6 -4 -3 -8 2 -11 L6 -6 L9 -11 L12 -6 Z'), H); fill(P('M-4 -23 C-16 -20 -21 -12 -20 1 C-20 9 -17 15 -10 16 C-13 6 -13 -12 -4 -23 Z'), HS); fill(P('M0 -20 C6 -21 10 -18 12 -13 C7 -17 3 -17 -2 -16 Z'), '#ffffff');
      { c.save(); c.translate(3, -20); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillStyle = s.c; c.fillRect(-1.8, -9, 3.6, 5); } c.beginPath(); c.arc(0, 0, 5.4, 0, TAU); c.fillStyle = s.c; c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); c.fill(); c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fillStyle = s.glow; c.fill(); c.restore(); }
      c.strokeStyle = s.c; c.lineWidth = 1.9; c.beginPath(); c.arc(9.4, -2.8, 5.4, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(4, -1); c.quadraticCurveTo(-1, 6, -5, 8); c.stroke();
      break;
  }
  void HL;
}

/** Disegna con ombra, luce di contorno e stati, su una tela d'appoggio. */
export class BodyPainter {
  private a = foglioVuoto();
  private b = foglioVuoto();
  /** riquadro usato dall'ultima posa, in pixel della tela */
  box = [0, 0, 1, 1];
  // in memoria centrale: ogni posa viene riletta pixel per pixel, dalla scheda video sarebbe lento
  private ac = this.a.getContext('2d', { willReadFrequently: true })!;
  private bc = this.b.getContext('2d', { willReadFrequently: true })!;
  /** i pixel del riquadro, letti senza copie intermedie */
  leggi(x: number, y: number, w: number, h: number) { return this.ac.getImageData(x, y, w, h).data; }
  static R = 250;
  size = 0; scale = 0;
  resize(scale: number) {
    const n = Math.ceil(BodyPainter.R * 2 * scale);
    if (n === this.size) return;
    this.size = n; this.scale = n / (BodyPainter.R * 2);
    this.a.width = this.a.height = this.b.width = this.b.height = n;
  }
  /** tela pronta: il centro corrisponde al punto (cx, cy) del mondo */
  paint(L: Look, W: Wardrobe, ox: number, oy: number, cx: number, cy: number, dir: number, light: { rim: string; side: number; amb: string; k: number }, flash = 0, flashCol = '#ffffff', nudo = false): HTMLCanvasElement {
    const c = this.ac, n = this.size, R = BodyPainter.R, s = this.scale;
    // si lavora solo sul riquadro occupato: articolazioni, stoffe, e margine più largo per chi ha un'arma in mano
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const m = L.wk || L.def.blade ? 165 : 62;
    for (const p of Object.values(L.j) as unknown[]) if (p && typeof p === 'object' && 'x' in p && 'y' in p) { const q = p as { x: number; y: number }, x = q.x * dir + ox - cx, y = q.y + oy - cy; x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); y0 = Math.min(y0, y - m); y1 = Math.max(y1, y + m); }
    for (const h of W.chains) for (const q of h.c.p) { x0 = Math.min(x0, q.x - cx - 26); x1 = Math.max(x1, q.x - cx + 26); y0 = Math.min(y0, q.y - cy - 26); y1 = Math.max(y1, q.y - cy + 26); }
    const bx = clamp(Math.floor((x0 + R) * s), 0, n), by = clamp(Math.floor((y0 + R) * s), 0, n), bw = clamp(Math.ceil((x1 + R) * s), 0, n) - bx, bh = clamp(Math.ceil((y1 + R) * s), 0, n) - by; this.box = [bx, by, bw, bh];
    if (bw < 1 || bh < 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); this.box = [0, 0, 1, 1]; return this.a; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, n, n);
    c.setTransform(s * dir, 0, 0, s, (R + (ox - cx)) * s, (R + (oy - cy)) * s);
    drawBody(c, L, W, ox, oy, dir);
    c.setTransform(1, 0, 0, 1, 0, 0); if (nudo) return this.a; // le luci le mette chi riduce a pixel, in un passaggio solo
    // colore dell'ambiente
    c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, n * 0.3, 0, n * 0.86); g.addColorStop(0, rgba(light.amb, light.k * 0.4)); g.addColorStop(1, rgba(light.amb, Math.min(0.9, light.k * 1.5)));
    c.fillStyle = g; c.fillRect(bx, by, bw, bh);
    if (L.stone > 0) { c.globalAlpha = L.stone * 0.75; c.fillStyle = '#8a7763'; c.fillRect(bx, by, bw, bh); c.globalAlpha = L.stone; c.strokeStyle = '#3a2c22'; c.lineWidth = 2 * s; for (let i = 0; i < 26; i++) { const x = (i * 137) % n, y = (i * 211) % n; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 * s, y + 13 * s); c.lineTo(x + 14 * s, y + 34 * s); c.stroke(); } }
    if (L.ice > 0) { c.globalAlpha = L.ice * 0.6; c.fillStyle = '#9fe4ff'; c.fillRect(bx, by, bw, bh); }
    // luce di contorno: la sagoma meno se stessa spostata
    const b = this.bc; b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, n, n); b.drawImage(this.a, bx, by, bw, bh, bx, by, bw, bh);
    b.globalCompositeOperation = 'destination-out'; b.drawImage(this.a, bx, by, bw, bh, bx - light.side * 3 * s, by + 2.6 * s, bw, bh);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = light.rim; b.fillRect(bx, by, bw, bh);
    c.globalAlpha = 0.85; c.drawImage(this.b, bx, by, bw, bh, bx, by, bw, bh);
    if (flash > 0) { c.globalAlpha = clamp(flash, 0, 1); c.fillStyle = flashCol; c.fillRect(bx, by, bw, bh); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    return this.a;
  }
}
export const glowOf = (def: FighterDef) => ELEM[def.elem];
