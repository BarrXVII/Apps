// Persone: eroi con tutte le skin, abitanti, mercanti e bambini. Un corpo solo, continuo e
// rastremato (busto, braccia, gambe, testa scolpiti ad anelli), su cui si appoggiano i vestiti:
// ogni stoffa segue il profilo del busto e ogni segno del viso è un ritaglio sulla pelle.
import { FELPA, FELPA_S, cappuccioGiuFelpa, lacci, stemma } from './felpa';
import * as THREE from 'three';
import type { Extra, HairStyle, Hat, HeroDef, Skin } from '../game/heroes';
import type { GearDef } from '../game/gear';
import { at, group, shade, type Kit, type Rig } from './models';
import { berretto, minuto } from './berretto';
import { E, creaViso, type Taglio, type Umore, type Viso } from './viso';
import { curve, decal, loft, onProfile, oval, profile, ribbon, sheet, wrap, type Profile, type Ring, type V3 } from './forme-corpi';

type MatOpt = Parameters<Kit['mat']>[1];

export const IRON = '#565a66';
export const LEATHER = '#4a3324';
export const BONE = '#d8ccb0';
export const WOOD = '#5a4028';
export const METAL = { rough: 0.35, metal: 0.55 };
const INK = '#1a1012';

export function mix(a: string, b: string, t: number) {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}
/** Un colore scuro alzato di luce, con la stessa tinta. */
export function chiara(c: string) {
  const o = { h: 0, s: 0, l: 0 };
  new THREE.Color(c).getHSL(o, THREE.SRGBColorSpace);
  return o.l < 0.27 ? '#' + new THREE.Color().setHSL(o.h, Math.min(1, o.s * 1.08), 0.11 + o.l * 0.62, THREE.SRGBColorSpace).getHexString() : c;
}
export function glowOf(s: Skin, ei = 1): NonNullable<MatOpt> {
  return s.glow ? { emissive: s.glow, ei } : {};
}

// ───────────────────────── testa ─────────────────────────

/** Forma della testa in frazioni del raggio: mento stretto, guance piene, fronte ampia. */
const HEAD_ROWS = [
  { y: -0.95, w: 0.3, d: 0.26, n: 2, z: 0.24 },
  { y: -0.82, w: 0.55, d: 0.55, n: 2.1, z: 0.15 },
  { y: -0.52, w: 0.83, d: 0.82, n: 2.2, z: 0.05 },
  { y: -0.18, w: 0.98, d: 0.95, n: 2.2, z: 0.01 },
  { y: 0.2, w: 1.02, d: 1.0, n: 2.15, z: -0.01 },
  { y: 0.55, w: 0.9, d: 0.9, n: 2.1, z: -0.03 },
  { y: 0.84, w: 0.58, d: 0.6, n: 2, z: -0.05 },
];

export type Riga = { y: number; w: number; d: number; n: number; z: number };
/** Le righe della testa infittite con una curva morbida: la superficie vera del viso. */
export function liscia(rows: readonly Riga[], n = 17): Riga[] {
  const at1 = (i: number) => rows[Math.max(0, Math.min(rows.length - 1, i))];
  const out: Riga[] = [];
  for (let j = 0; j < n; j++) {
    const f = (j / (n - 1)) * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(f)), t = f - i;
    const [a, b, c, d] = [at1(i - 1), at1(i), at1(i + 1), at1(i + 2)];
    const h = (q: keyof Riga) => { const m0 = (c[q] - a[q]) / 2, m1 = (d[q] - b[q]) / 2; const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m1; };
    out.push({ y: h('y'), w: h('w'), d: h('d'), n: h('n'), z: h('z') });
  }
  return out;
}

/** una sfumatura dipinta sulla pelle: centro, raggi, colore, quanto copre, inclinazione */
export type Tinta = { x: number; y: number; w: number; h: number; c: string; k: number; rot?: number; /** peli: coprono la pelle e la sua luce */ pelo?: boolean };

/** Ossa e carne del viso: ognuno ha le sue (1 = medio per le larghezze; il resto in raggi). */
export interface Ossa {
  /** larghezze: zigomi, mascella, mento; e quanto scende il mento */
  zigomi: number;
  mascella: number;
  mento: number;
  lungo: number;
  /** rilievi: orbite incavate, arcata sopra gli occhi, zigomi, guance piene, mento in fuori */
  orbita: number;
  arcata: number;
  zig: number;
  guance: number;
  fuori: number;
  /** incavo sotto lo zigomo e spigolo della mandibola */
  incavo: number;
  angolo: number;
  /** larghezza di tutto il viso (1 = normale) */
  largo?: number;
  /** 0 = mento e mandibola disegnati, 1 = contorno tondo e continuo dagli zigomi al mento, senza punta */
  tondo?: number;
  /** naso: larghezza, sporgenza, lunghezza, gobba (+) o insellato (-), punta in su */
  nw: number;
  nl: number;
  nh: number;
  gobba: number;
  insu: number;
}
export const OSSA: Ossa = { zigomi: 1, mascella: 1, mento: 1, lungo: 0, orbita: 0.055, arcata: 0.02, zig: 0.025, guance: 0.01, fuori: 0.05, incavo: 0.02, angolo: 0.02, nw: 0.1, nl: 0.13, nh: 0.3, gobba: 0, insu: 0 };

/** La testa di uno: le righe comuni con le sue larghezze, infittite. */
export function righeDi(o: Ossa): Riga[] {
  // mento piatto, mandibola quasi dritta fino all'angolo, zigomi nel punto più largo, tempie più strette
  const k = [o.mento, o.mento * 0.75 + 0.25 * o.mascella, o.mascella, o.zigomi, 1, 1, 1];
  const w0 = [0.33, 0.55, 0.81, 0.985, 0.98, 0.88, 0.57];
  const righe = liscia(HEAD_ROWS.map((r, i) => ({ ...r, w: w0[i] * k[i] * (i < 6 ? o.largo ?? 1 : 1), y: r.y - (i === 0 ? o.lungo : i === 1 ? o.lungo * 0.75 : i === 2 ? o.lungo * 0.25 : 0) })), 23);
  const t = o.tondo ?? 0;
  if (!t) return righe;
  // sotto gli zigomi il contorno segue un arco: scende pieno, curva piano e il mento chiude tondo e corto
  const W = 0.965 * (o.largo ?? 1) * o.zigomi, c = -0.06, h = c - righe[0].y;
  return righe.map((r) => {
    if (r.y >= c) return r;
    const q = Math.min(1, (c - r.y) / h), arco = W * Math.pow(1 - Math.pow(q * 0.965, 1.8), 0.54);
    // dall'alto è la sporgenza del mento che fa la punta: rientra piano, e la sezione resta larga davanti
    const cala = 0.13 * t * Math.pow(q, 3);
    return { ...r, w: r.w + (arco - r.w) * t, d: r.d - cala * 0.35, z: r.z - cala * 0.65, n: r.n + (2.5 - 0.3 * q - r.n) * t };
  });
}
/** Quanto la carne sporge (o rientra) in un punto del viso. */
export function rilievoDi(o: Ossa, T: { x: number; y: number; w: number; by: number }) {
  const g = (dx: number, dy: number, w: number, h: number) => Math.exp(-((dx / w) ** 2 + (dy / h) ** 2));
  return (x: number, y: number) => {
    const a = Math.abs(x);
    return -o.orbita * (g(a - T.x + 0.02, y - T.y - 0.03, T.w * 1.25, 0.17) + 0.45 * g(a - 0.17, y - T.y - 0.05, 0.09, 0.14))
      + o.arcata * g(a - T.x + 0.03, y - T.by - 0.03, 0.27, 0.085)
      + o.zig * g(a - 0.6, y + 0.17, 0.2, 0.1)
      - o.incavo * g(a - 0.62, y + 0.42, 0.17, 0.12)
      + o.angolo * (g(a - 0.62, y + 0.66, 0.2, 0.09) + 0.6 * g(a - 0.36, y + 0.8, 0.2, 0.08))
      + o.guance * g(a - 0.46, y + 0.36, 0.24, 0.19)
      + 0.03 * g(x, y + 0.5, 0.26, 0.15)
      + o.fuori * g(x, y + 0.82 + o.lungo * 0.8, 0.22 * o.mento + 0.04, 0.14);
  };
}
/** Il colore della pelle in un punto, con tutte le sfumature dipinte. */
export function pelleDi(skin: string, tinte: readonly Tinta[]) {
  const base = new THREE.Color(skin);
  const cs = tinte.map((q) => new THREE.Color(q.c));
  return (x: number, y: number, c = new THREE.Color()) => {
    c.copy(base);
    tinte.forEach((q, i) => {
      const dx = x - q.x, dy = y - q.y, a = q.rot ?? 0;
      const u = (dx * Math.cos(a) + dy * Math.sin(a)) / q.w, v = (-dx * Math.sin(a) + dy * Math.cos(a)) / q.h;
      const d = u * u + v * v;
      // la barba copre piena e sfuma solo al bordo, le ombre della pelle sfumano dal centro
      const e = (q.pelo ? Math.exp(-(d * d) * 1.1) : Math.exp(-d * 1.6)) * q.k;
      if (e > 0.01) c.lerp(cs[i], e);
    });
    return c;
  };
}

/**
 * La testa: davanti i punti sono fitti (ci si scolpiscono orbite, zigomi e mento e ci si dipingono
 * ombre e guance: niente ritagli sovrapposti), dietro sono radi perché li coprono i capelli.
 */
/** Piega della bocca a riposo. In gioco si guarda dall'alto e una bocca piatta pare un broncio:
 *  chi non è severo di suo (piega negativa) tiene gli angoli un filo su. */
const riposo = (sr = 0.012) => (sr < 0 ? sr : Math.max(0.04, sr));

export function testaUmana(k: Kit, R: number, rows: readonly Riga[], skin: string, tinte: readonly Tinta[], luce: (y: number) => number, rel?: (x: number, y: number) => number, m0?: MatOpt) {
  const az: number[] = [];
  const A = 24;
  for (let i = 0; i <= A; i++) az.push(-1.35 + (i / A) * 2.7);
  for (let i = 1; i < 8; i++) az.push(1.35 + (i / 8) * (Math.PI * 2 - 2.7));
  const m = az.length, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const base = new THREE.Color(skin), c = new THREE.Color(), pelle = pelleDi(skin, tinte.filter((q) => !q.pelo)), peli = pelleDi('#ffffff', tinte.filter((q) => q.pelo).map((q) => ({ ...q, c: '#000000' })));
  const pc = new THREE.Color(tinte.find((q) => q.pelo)?.c ?? '#000000'), m1 = new THREE.Color();
  const push = (x: number, y: number, z: number, davanti: boolean) => {
    pos.push(x * R, y * R, z * R);
    if (davanti) pelle(x, y, c);
    else c.copy(base);
    c.multiplyScalar(luce(y));
    if (davanti) c.lerp(pc, 1 - peli(x, y, m1).r);
    col.push(c.r, c.g, c.b);
  };
  for (const r of rows) {
    const e = 2 / r.n;
    for (const a of az) {
      const sa = Math.sin(a), ca = Math.cos(a), x = Math.sign(sa) * Math.pow(Math.abs(sa), e) * r.w;
      push(x, r.y, r.z + Math.sign(ca) * Math.pow(Math.abs(ca), e) * r.d + (rel && ca > 0 ? rel(x, r.y) * Math.min(1, ca * 2.2) : 0), ca > 0.1);
    }
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + ((i + 1) % m); idx.push(a, b, b + m, a, b + m, a + m); }
  const giu = pos.length / 3;
  push(0, rows[0].y - 0.05, rows[0].z, false);
  push(0, rows[rows.length - 1].y + 0.14, rows[rows.length - 1].z, false);
  const top = (rows.length - 1) * m;
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(giu, j, i, giu + 1, top + i, top + j); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return k.geo(g, m0);
}

/** eroi col viso fine */
const DOLCI = new Set(['lia', 'nina', 'selene', 'mira', 'ada', 'vesper', 'fiamma', 'astra', 'nerea', 'dagna', 'zaira', 'thalassa']);

/** Punto sulla testa: azimut 0 = davanti, altezza in raggi, sollevato di `lift` raggi. */
function onHead(R: number, az: number, y: number, lift: number): V3 {
  const top = 0.98;
  let w: number, d: number, z: number;
  if (y > 0.84) {
    const k = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.84) / (top - 0.84), 1.4)));
    [w, d, z] = [0.58 * k, 0.6 * k, -0.05];
  } else {
    const q = profile(HEAD_ROWS).at(y);
    [w, d, z] = [q.w, q.d, q.z];
  }
  const up = y > 0.6 ? lift * Math.min(1, (y - 0.6) / 0.35) : 0;
  return [Math.sin(az) * (w + lift) * R, (y + up) * R, (Math.cos(az) * (d + lift) + z) * R];
}

/** Una ciocca: nasce larga, segue la testa per i punti dati (azimut, altezza, sollevamento) e finisce a punta. */
function lock(k: Kit, R: number, path: readonly (readonly [number, number, number])[], w: number, color: string, thick = 0.4, tip = 0.12) {
  const pts = curve(path.map(([a, y, l]) => onHead(R, a, y, l)), 5);
  const mid = path[Math.floor(path.length / 2)][0];
  const n = pts.length - 1;
  return k.loft(
    pts.map((p, i) => {
      const u = i / n;
      const ww = w * R * (u < 0.35 ? 0.75 + u * 0.7 : 1 - (u - 0.35) * (1 - tip) * 1.5);
      return { p, w: Math.max(w * R * tip, ww), d: Math.max(w * R * tip, ww) * thick, l: 1.16 - u * 0.34 };
    }),
    color,
    undefined,
    { seg: 6, side: [Math.cos(mid), 0, -Math.sin(mid)] },
  );
}

interface Shell {
  c: THREE.Vector3;
  R: number;
}

const HAIRED_BACK = new Set<HairStyle>(['lunghi']);

function hairOf(k: Kit, head: THREE.Group, sway: THREE.Object3D[], R: number, style: HairStyle, c: string, trim: string, mode: 'libera' | 'cappello' | 'fascia' | 'coperta') {
  const under = mode === 'coperta' || mode === 'fascia';
  const lo = shade(c, 0.74);
  const hi = mix(shade(c, 1.35), '#fff0d0', 0.05);
  // sotto la tesa di un cappello le ciocche partono più in basso, dentro la fascia
  const top = mode === 'cappello' ? 0.56 : 0.86;
  const add = (...m: THREE.Object3D[]) => head.add(...m);
  if (mode !== 'coperta') {
    // calotta: aderente alla testa, con l'attaccatura alta sulla fronte e bassa sulla nuca
    const L = under ? 0.0 : style === 'boccoli' ? 0.05 : style === 'rasati' ? 0.04 : mode === 'cappello' ? 0.07 : 0.1;
    const rows: [number, number, number, number, number][] = [
      // y, w, d, z, luce
      [-0.62, 0.62, 0.44, -0.42, 0.7],
      [-0.3, 0.86, 0.58, -0.42, 0.78],
      [0.05, 0.98, 0.66, -0.36, 0.88],
      [0.36, 0.98, style === 'rasati' ? 0.94 : 0.8, style === 'rasati' ? -0.09 : -0.2, 0.98],
      [0.62, 0.86, 0.86, style === 'rasati' ? -0.01 : -0.06, 1.06],
      [0.86, 0.58, 0.6, -0.06, 1.14],
    ];
    add(k.loft(rows.map(([y, w, d, z, l]) => ({ p: [0, (y + (y > 0.5 ? L * 0.7 : 0)) * R, (z + (under ? 0.05 : 0)) * R] as V3, w: (w + L) * R, d: (d + L) * R, l })), c, undefined, { seg: 14, a: R * 0.1, b: R * 0.16 }));
  }
  const fringe = (list: readonly (readonly [number, number, number, number, number])[], w = 0.3) => {
    // [azimut alla radice, azimut in punta, altezza in punta, larghezza relativa, tono]
    for (const [a0, a1, y1, ww, tone] of list) add(lock(k, R, [[a0, top, mode === 'cappello' ? 0.02 : 0.1], [(a0 + a1) / 2, top * 0.5 + 0.23, mode === 'cappello' ? 0.09 : 0.15], [a1, y1, 0.07]], w * ww, tone > 0 ? hi : tone < 0 ? lo : c));
  };
  if (under) {
    // sotto un cappuccio o un elmo esce solo il ciuffo (e i capelli lunghi sul davanti)
    if (style !== 'rasati' && mode === 'coperta') fringe([[-0.75, -0.8, 0.3, 0.85, -1], [0.7, 0.78, 0.3, 0.85, -1], [-0.3, -0.42, 0.38, 1, 0], [0.12, 0.0, 0.42, 1, 1], [0.45, 0.44, 0.34, 0.95, 0]]);
    if (style === 'lunghi' || style === 'ricci' || style === 'coda') for (const x of [-1, 1]) add(sideLock(k, R, x, style === 'lunghi' ? -1.5 : -0.75, c, mode === 'coperta'));
    return;
  }
  // riga in mezzo e ciocche che si aprono come una tenda: corte sulla fronte, lunghe alle tempie, mai sugli occhi
  const tendina = (giu = 0) => {
    const t = mode === 'cappello' ? 0.02 : 0.08;
    for (const [a0, am, a1, y1, w, tone] of [
      [0.05, 0.3, 0.52, 0.4, 0.26, 1], [0.1, 0.5, 0.82, 0.16, 0.27, 0], [0.16, 0.7, 1.08, -0.2, 0.26, 1],
      [-0.05, -0.34, -0.6, 0.35, 0.27, 0], [-0.1, -0.54, -0.88, 0.1, 0.27, 1], [-0.16, -0.72, -1.1, -0.24, 0.26, 0],
    ] as const)
      add(lock(k, R, [[a0, top, t], [am * (1 - giu), top - (top - y1) * 0.35, t + 0.08], [a1 * (1 - giu), y1 + 0.12 - giu, 0.1], [a1 * (1 - giu), y1 - giu, 0.05]], w * (1 + giu), tone > 0 ? hi : c, 0.3));
  };
  switch (style) {
    case 'rasati':
      return;
    case 'corti':
      fringe([[-0.95, -1.0, 0.08, 0.95, -1], [0.95, 1.02, 0.08, 0.95, -1], [-0.2, -0.68, 0.3, 1.05, 0], [0.1, -0.3, 0.38, 1.1, 1], [0.35, 0.1, 0.4, 1.05, 0], [0.55, 0.52, 0.34, 1, 1]]);
      // ciuffo sulla sommità e ciocche sulla nuca
      for (const [a, l] of [[2.4, 0.2], [3.14, 0.2], [-2.4, 0.2]] as const) add(lock(k, R, [[a, 0.7, 0.1], [a, 0.3, 0.2], [a, -0.35, l]], 0.34, lo));
      add(lock(k, R, [[2.6, 0.92, 0.05], [1.2, 0.95, 0.2], [0.5, 0.85, 0.3]], 0.26, hi, 0.5));
      break;
    case 'lunghi':
      tendina();
      for (const x of [-1, 1]) add(sideLock(k, R, x, -1.45, x > 0 ? c : shade(c, 0.92)));
      break;
    case 'coda': {
      fringe([[-0.1, -0.78, 0.24, 1.15, 0], [0.08, -0.36, 0.42, 1, 1], [0.24, 0.5, 0.36, 1.1, 0], [0.4, 0.95, 0.1, 1.05, -1]]);
      for (const x of [-1, 1]) add(sideLock(k, R, x, -0.55, lo));
      const tail = new THREE.Group();
      at(tail, 0, R * 0.52, -R * 1.02);
      const pts = curve([[0, 0, 0.02], [0, R * 0.12, -R * 0.42], [0, -R * 0.5, -R * 0.72], [0, -R * 1.35, -R * 0.5], [0, -R * 1.95, -R * 0.62]], 7);
      const ww = [0.16, 0.3, 0.42, 0.44, 0.38, 0.3, 0.2, 0.06];
      tail.add(k.loft(pts.map((p, i) => ({ p, w: ww[i] * R, d: ww[i] * R * 0.75, l: 1.12 - i * 0.05 })), c, undefined, { seg: 8 }));
      tail.add(k.loft([{ p: [0, R * 0.02, -R * 0.06], w: R * 0.22 }, { p: [0, R * 0.09, -R * 0.24], w: R * 0.24 }], trim, undefined, { seg: 8 }));
      head.add(tail);
      sway.push(tail);
      break;
    }
    case 'spinosi':
      // ciuffi a punta, tutti pettinati all'indietro
      for (const [a, y, dx, dy, dz, w, t] of [
        [0, 0.72, 0.05, 0.95, 0.25, 0.32, 1], [-0.75, 0.66, -0.5, 0.75, 0.0, 0.32, 0], [0.75, 0.66, 0.55, 0.75, 0.0, 0.32, 0],
        [0, 0.95, 0, 0.75, -0.55, 0.38, 1], [-1.6, 0.4, -0.75, 0.35, -0.35, 0.34, -1], [1.6, 0.4, 0.75, 0.35, -0.35, 0.34, -1],
        [-2.5, 0.5, -0.4, 0.3, -0.8, 0.38, 0], [2.5, 0.5, 0.4, 0.3, -0.8, 0.38, 0], [3.14, 0.2, 0, -0.1, -0.85, 0.42, -1],
      ] as const) {
        const b = onHead(R, a, y, -0.04);
        add(k.loft([{ p: b, w: w * R, l: 0.9 }, { p: [b[0] + dx * R * 0.4, b[1] + dy * R * 0.4, b[2] + dz * R * 0.4], w: w * R * 0.72 }, { p: [b[0] + dx * R * 0.92, b[1] + dy * R * 0.8, b[2] + dz * R * 0.92], w: R * 0.03, l: 1.2 }], t > 0 ? hi : t < 0 ? lo : c, undefined, { seg: 5 }));
      }
      fringe([[-0.5, -0.62, 0.34, 0.8, 0], [-0.1, -0.2, 0.4, 0.8, 1], [0.3, 0.3, 0.38, 0.8, 0], [0.75, 0.78, 0.26, 0.8, -1], [-0.95, -0.98, 0.2, 0.8, -1]]);
      break;
    case 'ricci': {
      // massa di riccioli: palle di misure diverse, più chiare in alto, che lasciano libero il viso
      const seedy = [0.34, 0.4, 0.3, 0.38, 0.33];
      let i = 0;
      for (const [y, az, n] of [[0.72, 0.5, 5], [0.42, 1.25, 7], [0.02, 1.55, 6], [-0.35, 1.9, 5], [1.0, 0.2, 3]] as const)
        for (let j = 0; j < n; j++, i++) {
          const u = j / (n - 1);
          const a = y > 0.9 ? (j / n) * Math.PI * 2 : y > 0.6 ? (j / n) * Math.PI * 2 + az : az + u * (Math.PI * 2 - az * 2);
          const p = onHead(R, a, Math.min(0.9, y), 0.08);
          const r = seedy[i % 5] * R;
          add(k.loft([{ p: [p[0], p[1] - r * 0.62, p[2]], w: r * 0.66, l: 0.78 }, { p: [p[0], p[1] + 0.001, p[2]], w: r }, { p: [p[0], p[1] + r * 0.62, p[2]], w: r * 0.66, l: 1.16 }], i % 3 ? c : hi, undefined, { seg: 7 }));
        }
      fringe([[-0.5, -0.45, 0.5, 0.95, 0], [0.45, 0.4, 0.5, 0.95, 0], [0, 0, 0.56, 0.95, 1]], 0.34);
      break;
    }
    case 'selvaggi':
      // criniera: ciocche grosse e disordinate, larghe ai lati e lunghe sul collo
      fringe([[-0.3, -0.75, 0.26, 1.2, 0], [0, -0.32, 0.4, 1.1, 1], [0.25, 0.3, 0.36, 1.15, 0], [0.5, 0.85, 0.18, 1.15, 1]], 0.32);
      for (const [a, y0, y1, l, t] of [[1.35, 0.5, -0.45, 0.42, 0], [-1.35, 0.5, -0.45, 0.42, 0], [1.9, 0.4, -0.75, 0.4, -1], [-1.9, 0.4, -0.75, 0.4, -1], [2.5, 0.5, -0.95, 0.35, 0], [-2.5, 0.5, -0.95, 0.35, 0], [3.14, 0.5, -1.0, 0.3, -1]] as const)
        add(lock(k, R, [[a, y0, 0.08], [a, (y0 + y1) / 2, 0.28], [a, y1, l]], 0.44, t < 0 ? lo : c, 0.5));
      for (const x of [-1, 1]) add(lock(k, R, [[x * 0.4, 0.92, 0.05], [x * 0.9, 0.92, 0.25], [x * 1.3, 0.78, 0.45]], 0.34, hi, 0.55));
      break;
    case 'boccoli':
      boccoli(k, head, sway, R, c);
      break;
    case 'chignon':
      tendina(0.1);
      for (const x of [-1, 1]) add(lock(k, R, [[x * 0.75, 0.7, 0.06], [x * 1.2, 0.36, 0.1], [x * 1.42, -0.12, 0.05]], 0.34, x > 0 ? c : lo, 0.3), lock(k, R, [[x * 0.95, 0.5, 0.06], [x * 1.16, 0.05, 0.12], [x * 1.12, -0.42, 0.06]], 0.13, hi, 0.5));
      add(k.loft([{ p: [0, R * 0.62, -R * 0.52], w: R * 0.3, l: 0.8 }, { p: [0, R * 0.86, -R * 0.66], w: R * 0.46 }, { p: [0, R * 1.14, -R * 0.8], w: R * 0.44, l: 1.12 }, { p: [0, R * 1.3, -R * 0.88], w: R * 0.24, l: 1.2 }], c, undefined, { seg: 9 }));
      add(k.loft([{ p: [0, R * 0.7, -R * 0.57], w: R * 0.42 }, { p: [0, R * 0.79, -R * 0.62], w: R * 0.43 }], trim, undefined, { seg: 9 }));
      break;
  }
  if (HAIRED_BACK.has(style)) {
    // capelli sciolti sulla schiena: una massa sola con le onde e le punte sfrangiate
    const back = new THREE.Group();
    at(back, 0, R * 0.1, -R * 0.72);
    const g = sheet(
      (u, v) => {
        const a = (0.5 - u) * 2;
        const y = -2.15 + v * 2.55 + (1 - v) * (Math.abs(Math.sin(u * 13)) * 0.3 + Math.abs(a) * 0.35);
        const bow = Math.sin(v * Math.PI) * 0.12;
        return [a * R * (0.72 + bow + v * 0.16), y * R, (-0.5 + (1 - v) * 0.3 + a * a * 0.42 - bow + Math.cos(u * 25) * 0.035) * R];
      },
      8, 5, R * 0.2, c, (u, v) => (0.72 + v * 0.42) * (Math.cos(u * 25) > 0 ? 1.08 : 0.92),
    );
    back.add(k.geo(g));
    head.add(back);
    sway.push(back);
  }
}

/**
 * Un ricciolo: una ciocca sottile che scende lungo la sua curva a elica, liscia e continua,
 * con la luce che gira insieme alle spire. `giro` è il raggio dell'elica.
 */
export function ricciolo(k: Kit, R: number, path: readonly V3[], w: number, giro: number, c: string, turns: number, ph: number) {
  const n = Math.round(turns * 4.4) + 2;
  const pts = curve(path.map(([x, y, z]) => [x * R, y * R, z * R] as V3), n);
  return k.loft(
    pts.map((p, i) => {
      const u = i / n;
      const a = ph + u * turns * Math.PI * 2;
      const e = Math.min(1, u * 3.5) * giro * R * (1 - u * 0.25);
      const fat = u < 0.15 ? 0.8 + u * 1.3 : u > 0.8 ? 1 - (u - 0.8) * 4.4 : 1;
      return { p: [p[0] + Math.cos(a) * e, p[1], p[2] + Math.sin(a) * e] as V3, w: Math.max(0.006, w * fat * R), l: 1 + 0.3 * Math.sin(a + 0.6) };
    }),
    c,
    undefined,
    { seg: 5, side: [1, 0, 0] },
  );
}

/** Ricci raccolti: capelli tirati indietro a onde, coda alta e piena con l'elastico, due ciuffi che incorniciano il viso. */
function boccoli(k: Kit, head: THREE.Group, sway: THREE.Object3D[], R: number, c: string) {
  const hi = mix(c, '#7a5a44', 0.3), mid = mix(c, '#5e4636', 0.18), lo = shade(c, 0.72);
  // onde che corrono dalla fronte alla coda: solchi larghi e morbidi, da leggere dall'alto
  for (const [az, col] of [[-1.05, mid], [-0.7, hi], [-0.35, mid], [0, hi], [0.35, c], [0.7, hi], [1.05, mid]] as const) {
    const s = Math.sin(az);
    const pts = curve([onHead(1, az, 0.52, 0.02), onHead(1, az * 0.92, 0.8, 0.075), [s * 0.42, 1.1, -0.22], [s * 0.3, 1.0, -0.7], [s * 0.1, 0.72, -0.98]], 7);
    head.add(k.loft(pts.map((p, i) => ({ p: [(p[0] + Math.sin(i * 1.7 + az * 3) * 0.03) * R, p[1] * R, p[2] * R] as V3, w: [0.07, 0.15, 0.18, 0.18, 0.17, 0.15, 0.12, 0.06][i] * R, d: [0.04, 0.07, 0.08, 0.08, 0.08, 0.08, 0.07, 0.05][i] * R, l: 0.95 + 0.12 * Math.sin(i * 1.7) })), col, undefined, { seg: 6, side: [Math.cos(az), 0, 0.0001] }));
  }
  // la nuca: ciocche tirate in su dal collo verso l'elastico, a due toni come sulla cima
  for (const [az, y0, col] of [[1.62, 0.12, hi], [2.05, -0.32, c], [2.5, -0.58, hi], [2.93, -0.68, mid], [-2.93, -0.68, hi], [-2.5, -0.58, mid], [-2.05, -0.32, hi], [-1.62, 0.12, c]] as const) {
    const y1 = (y0 + 0.62) / 2;
    const m = az > 0 ? az + (Math.PI - az) * 0.3 : az - (Math.PI + az) * 0.3;
    const pts = curve([onHead(1, az, y0, 0.03), onHead(1, az, y0 + (y1 - y0) * 0.6, 0.1), onHead(1, m, y1 + 0.12, 0.13), [Math.sin(m) * 0.12, 0.68, -1.0]], 5);
    head.add(k.loft(pts.map((p, i) => ({ p: [p[0] * R, p[1] * R, p[2] * R] as V3, w: [0.08, 0.17, 0.19, 0.17, 0.13, 0.06][i] * R, d: [0.05, 0.075, 0.08, 0.08, 0.07, 0.05][i] * R, l: 1.05 + 0.14 * Math.sin(i * 1.9 + az) })), col, undefined, { seg: 6, side: [Math.cos(az), 0, -Math.sin(az)] }));
  }
  // la frangia: riccioli che partono dalla riga e cadono verso i lati, corti in mezzo e lunghi alle tempie.
  // Abbassano la fronte e incorniciano gli occhi; uno più lungo degli altri scende verso il sopracciglio
  for (const [a0, a1, y0, y1, w, col, ph] of [
    [0.1, 0.26, 0.8, 0.44, 0.075, hi, 0], [0.3, 0.52, 0.78, 0.31, 0.085, mid, 1.4], [0.52, 0.8, 0.74, 0.2, 0.09, hi, 3], [0.74, 1.0, 0.7, 0.02, 0.095, c, 4.4],
    [-0.08, -0.2, 0.8, 0.47, 0.07, mid, 2], [-0.28, -0.46, 0.78, 0.38, 0.085, hi, 3.6], [-0.5, -0.78, 0.74, 0.22, 0.09, c, 0.8], [-0.74, -1.0, 0.7, 0.0, 0.095, hi, 2.6],
  ] as const)
    head.add(ricciolo(k, R, [onHead(1, a0, y0, 0.05), onHead(1, a0 + (a1 - a0) * 0.45, y0 + (y1 - y0) * 0.4, 0.13), onHead(1, a1, y1 + 0.1, 0.12), onHead(1, a1 * 0.97, y1, 0.07)], w, 0.055, col, 1.25, ph));
  // i due ciuffi: tre riccioli intrecciati per lato, dalle tempie alle clavicole, davanti alle orecchie scoperte
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    at(g, 0, 0.3 * R, 0.1 * R);
    g.userData.sway = -0.18;
    const P = (x: number, y: number, z: number): V3 => [s * x, y - 0.3, z - 0.1];
    for (const [dx, y1, col, ph] of [[0, -1.02, hi, 0], [0.06, -0.84, mid, 2.6]] as const)
      g.add(ricciolo(k, R, [P(0.66 + dx, 0.58, 0.6), P(0.87 + dx, 0.2, 0.6), P(0.86 + dx, -0.3, 0.64), P(0.76 + dx * 1.4, y1, 0.78)], 0.115, 0.095, col, 2.2, ph + s));
    head.add(g);
    sway.push(g);
  }
  // la coda: parte alta, sale un poco e ricade sopra il cappuccio; un'anima scura e i riccioli che le girano attorno
  const tail = new THREE.Group();
  at(tail, 0, 0.7 * R, -0.95 * R);
  tail.userData.sway = 0.5;
  const C: V3[] = [[0, 0, 0], [0, 0.18, -0.28], [0, -0.04, -0.62], [0, -0.62, -0.76], [0, -1.26, -0.82]];
  tail.add(k.loft(curve(C.map(([x, y, z]) => [x * R, y * R, z * R] as V3), 6).map((p, i) => ({ p, w: [0.16, 0.26, 0.34, 0.36, 0.33, 0.24, 0.05][i] * R, d: [0.16, 0.24, 0.28, 0.28, 0.25, 0.18, 0.05][i] * R })), lo, undefined, { seg: 7 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const q = (r: number, j: number): V3 => [C[j][0] + Math.cos(a) * r, C[j][1] + (j < 2 ? Math.sin(a) * r : j === 2 ? Math.sin(a) * r * 0.7 : 0), C[j][2] + (j > 2 ? Math.sin(a) * r : j === 2 ? -Math.sin(a) * r * 0.4 : 0)];
    tail.add(ricciolo(k, R, [q(0.08, 0), q(0.24, 1), q(0.32, 2), q(0.36, 3), [Math.cos(a) * 0.3, C[4][1] - 0.06 - (i % 3) * 0.14, C[4][2] + Math.sin(a) * 0.24]], 0.145, 0.13, [hi, c, mid, hi, mid][i], 2.6, i * 1.3));
  }
  // l'elastico rosso
  tail.add(k.loft([{ p: [0, 0.0, 0.03 * R], w: 0.2 * R }, { p: [0, 0.05 * R, -0.08 * R], w: 0.23 * R, l: 1.2 }, { p: [0, 0.1 * R, -0.18 * R], w: 0.2 * R }], '#c8323c', undefined, { seg: 9 }));
  head.add(tail);
  sway.push(tail);
}

/** Il cappuccio del parka abbassato: sacca sulla schiena foderata di pelo e un collare pieno di pelliccia marrone. */
function cappuccioGiu(k: Kit, body: THREE.Group, s: Skin, top: number) {
  const pelo = ['#6a452c', '#80563a', '#573722', '#8f6444'], punta = '#d8bb96';
  const c = mix(s.main, '#8090c0', 0.1);
  // sacca: si gonfia dietro le spalle e pende sulla schiena
  body.add(k.loft([{ p: [0, top - 0.37, -0.2], w: 0.07, d: 0.03, l: 0.68 }, { p: [0, top - 0.28, -0.27], w: 0.16, d: 0.085, l: 0.84 }, { p: [0, top - 0.17, -0.295], w: 0.225, d: 0.125, l: 1 }, { p: [0, top - 0.06, -0.245], w: 0.24, d: 0.14, l: 1.15 }], c, undefined, { seg: 12 }));
  // la fodera di pelo scuro che si vede dentro, guardando dall'alto
  body.add(k.loft([{ p: [0, top - 0.05, -0.215], w: 0.225, d: 0.135 }, { p: [0, top - 0.02, -0.215], w: 0.2, d: 0.115, l: 1.1 }], '#432a1a', undefined, { seg: 12, b: -0.03 }));
  // collare: davanti si apre a V, sale sulle spalle e gira largo sull'orlo della sacca
  const half: V3[] = [[0.085, top - 0.15, 0.205], [0.165, top - 0.07, 0.18], [0.24, top - 0.015, 0.08], [0.268, top + 0.005, -0.06], [0.262, top - 0.005, -0.2], [0.19, top - 0.03, -0.33], [0.075, top - 0.045, -0.385], [0, top - 0.048, -0.392]];
  const N = 22;
  const path = curve([...half, ...half.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z] as V3)], N);
  body.add(k.loft(path.map((p, i) => ({ p, w: 0.062 * (i === 0 || i === N ? 0.6 : 1), d: 0.056 * (i === 0 || i === N ? 0.6 : 1), l: 0.85, c: pelo[(i * 3) % 4] })), pelo[0], undefined, { seg: 7, side: [0, 1, 0] }));
  // ciuffi morbidi: pochi, larghi e tondi, sovrapposti come ciocche di pelo, con la punta beige
  for (let i = 0; i <= N; i++) {
    const p = path[i];
    const o = new THREE.Vector3(p[0], 0, p[2] + 0.05).normalize();
    for (const up of i % 2 ? [0.95, -0.25] : [0.35]) {
      const l = 0.1 + ((i * 7) % 3) * 0.01;
      const d = new THREE.Vector3(o.x, up, o.z).normalize();
      const sw = ((i * 5) % 3 - 1) * 0.02;
      const q = (t: number, dr: number): V3 => [p[0] + d.x * l * t - o.z * sw * t, p[1] + d.y * l * t - dr, p[2] + d.z * l * t + o.x * sw * t];
      body.add(k.loft([{ p: q(0.1, 0), w: 0.05, d: 0.04, l: 0.82 }, { p: q(0.6, 0.002), w: 0.05, d: 0.036 }, { p: q(1, 0.016), w: 0.026, d: 0.02, c: mix(pelo[(i + (up > 0.5 ? 1 : 0)) % 4], punta, 0.75) }], pelo[(i + (up > 0.5 ? 1 : 0)) % 4], undefined, { seg: 5, side: [-o.z, 0, o.x], b: 0.012 }));
    }
  }
}

/** Ciocca laterale che scende davanti all'orecchio fino a `y1` raggi. */
function sideLock(k: Kit, R: number, x: number, y1: number, c: string, tucked = false) {
  const pts = tucked ? curve([[x * 0.62 * R, 0.5 * R, 0.72 * R], [x * 0.84 * R, 0.0, 0.62 * R], [x * 0.82 * R, y1 * 0.55 * R, 0.66 * R], [x * 0.66 * R, y1 * R, 0.78 * R]], 5) : curve([[x * 0.86 * R, 0.5 * R, 0.34 * R], [x * 1.1 * R, 0.0, 0.22 * R], [x * 1.02 * R, (y1 * 0.55) * R, 0.24 * R], [x * 0.86 * R, y1 * R, 0.34 * R]], 5);
  const ww = [0.2, 0.26, 0.27, 0.24, 0.18, 0.05];
  return k.loft(pts.map((p, i) => ({ p, w: ww[i] * R, d: ww[i] * R * 0.7, l: 1.1 - i * 0.07 })), c, undefined, { seg: 6, side: [0.3, 0, 1] });
}

interface FaceOpt {
  /** eroe o nome dell'abitante: sceglie il taglio degli occhi */
  id: string;
  R: number;
  skin: Skin;
  hairC: string;
  iris: string;
  face: Set<string>;
  masked: boolean;
  /** abitanti: tratti più marcati, si leggono dall'alto */
  readable: boolean;
  /** orecchini a cerchio, per chi ce li ha */
  hoops?: boolean;
  /** viso di bambino: occhi grandi e guance piene */
  soft: boolean;
}

type Volto = Partial<Taglio> & Partial<Ossa> & {
  /** base: donna, uomo, bambino (se manca la dicono i tratti del personaggio) */
  b?: 'D' | 'U' | 'B';
  /** bocca: larghezza, spessore delle labbra, sorriso, apertura, altezza, colore */
  bw?: number;
  lt?: number;
  sr?: number;
  ap?: number;
  boy?: number;
  labbra?: string;
  /** rossore delle guance */
  rosa?: number;
  /** quanto si vedono gli anni di chi ha le rughe (0..1) */
  eta?: number;
  /** quanto le punte dei baffi girano in su */
  ricciolo?: number;
};
/**
 * Occhi grandi ma non enormi: ognuno è largo circa un quarto del viso, l'iride riempie quasi tutta l'apertura,
 * la palpebra ne copre la cima e sotto non resta bianco. A riposo nessuno è sbarrato.
 */
const TAGLIO: Taglio = { x: 0.405, y: -0.03, w: 0.222, su: 0.152, giu: 0.084, mandorla: 0.35, tilt: -0.018, colmo: 0.06, iride: 0.148, irisSu: 0.032, pupilla: 0.4, riflesso: 0.19, peso: 0.1, cala: 0, piega: 0.05, cuscino: 0.35, by: 0.28, bt: 0.07, arco: 0.035, severo: 0, bl: 0.48, ciglia: 0.2, borse: 0, labbro: 0.75 };
/** Basi: uomo, donna, bambino, anziano; poi ognuno ha le sue differenze. */
const UOMO: Volto = { largo: 0.97, mascella: 1.04, mento: 1.05, lungo: -0.03, orbita: 0.05, arcata: 0.035, zig: 0.034, guance: 0.004, incavo: 0.02, angolo: 0.03, fuori: 0.06, nw: 0.1, nl: 0.12, nh: 0.25, insu: 0.008, w: 0.212, su: 0.142, giu: 0.08, iride: 0.139, by: 0.255, bt: 0.092, arco: 0.022, bw: 0.215, lt: 0.044, sr: 0.012, boy: -0.485 };
const DONNA: Volto = { tondo: 0.45, largo: 0.95, mascella: 0.84, mento: 0.64, lungo: -0.07, zigomi: 0.96, orbita: 0.03, arcata: 0, zig: 0.034, guance: 0.018, incavo: 0.01, angolo: 0.005, fuori: 0.04, nw: 0.066, nl: 0.082, nh: 0.225, insu: 0.026, w: 0.226, su: 0.158, giu: 0.086, iride: 0.15, mandorla: 0.48, by: 0.278, bt: 0.048, arco: 0.056, bl: 0.45, ciglia: 1.1, ala: 0.6, bw: 0.18, lt: 0.06, labbro: 0.7, sr: 0.03, boy: -0.45 };
const BIMBO: Volto = { largo: 1, mascella: 1, mento: 0.8, lungo: -0.1, orbita: 0.02, arcata: 0, zig: 0, guance: 0.05, incavo: 0, angolo: 0, fuori: 0.02, nw: 0.062, nl: 0.065, nh: 0.2, insu: 0.03, y: -0.06, w: 0.226, su: 0.168, giu: 0.092, iride: 0.158, irisSu: 0.03, mandorla: 0.25, by: 0.28, bt: 0.052, arco: 0.04, bl: 0.42, ciglia: 0.4, bw: 0.155, lt: 0.044, sr: 0.03, boy: -0.45 };
const VECCHIO: Volto = { borse: 0.4, cala: 0.22, peso: 0.13, orbita: 0.055, guance: 0.012, piega: 0.045 };
const VOLTI: Record<string, Volto> = {
  // ── eroi ──
  // fabbro: sopracciglia pesanti, mascella larga, naso grosso con la gobba, occhi buoni
  bruno: { x: 0.39, w: 0.202, su: 0.132, iride: 0.133, orbita: 0.075, arcata: 0.06, by: 0.225, bt: 0.13, bl: 0.5, arco: 0.01, severo: 0.022, mascella: 1.12, mento: 1.22, largo: 1, nw: 0.135, nl: 0.155, gobba: 0.02, zig: 0.04 },
  // arciera: occhi verdi grandi e tondi, viso a cuore, naso piccolo all'insù
  lia: { tondo: 0.4, w: 0.232, su: 0.166, giu: 0.09, iride: 0.156, mandorla: 0.32, by: 0.295, bt: 0.05, mento: 0.58, zig: 0.045, nw: 0.062, nl: 0.068, insu: 0.036, bw: 0.158, lt: 0.056, largo: 0.92, x: 0.395, mascella: 0.8 },
  // scudiero: mascella quadrata, sguardo fermo, naso rotto
  tobia: { w: 0.204, su: 0.13, iride: 0.134, by: 0.235, bt: 0.1, severo: 0.024, arco: 0.012, mascella: 1.14, mento: 1.26, nw: 0.112, nl: 0.14, gobba: 0.016, bw: 0.22, sr: 0, angolo: 0.045, largo: 1 },
  // strega delle radici: viso tondo e furbo, ciglia lunghe, labbra piene
  nina: { tondo: 0.75, b: 'D', largo: 1.01, mandorla: 0.6, tilt: 0.004, w: 0.236, su: 0.162, by: 0.292, bt: 0.04, arco: 0.068, guance: 0.046, mento: 0.76, lungo: -0.1, bw: 0.15, lt: 0.066, sr: 0.034, alzato: 0.025, mascella: 0.96, x: 0.418, nl: 0.07 },
  // ladro: viso asciutto, un occhio solo, sopracciglio alzato
  grigio: { largo: 0.94, mascella: 0.96, mento: 0.9, w: 0.212, su: 0.134, mandorla: 0.5, peso: 0.14, by: 0.25, bt: 0.07, severo: 0.014, incavo: 0.035, zig: 0.045, nw: 0.088, nl: 0.13 },
  // strega dei venti: viso lungo ed elegante, sguardo lento
  selene: { tondo: 0.3, largo: 0.88, lungo: 0.04, mandorla: 0.62, peso: 0.19, w: 0.216, by: 0.282, bt: 0.036, arco: 0.062, mento: 0.6, nw: 0.06, nl: 0.112, insu: 0.016, bw: 0.17, sr: 0.022, x: 0.378, su: 0.138 },
  // cresciuta coi lupi: occhi d'ambra attenti, sopracciglia forti, zigomi larghi
  mira: { tondo: 0.4, largo: 1, w: 0.226, su: 0.146, mandorla: 0.5, by: 0.244, bt: 0.082, arco: 0.032, severo: 0.012, mascella: 1, mento: 0.9, zig: 0.05, nw: 0.092, nl: 0.09, ciglia: 0.6, bw: 0.21, sr: 0.014 },
  // artefice folle: occhi grandi e vispi, naso importante, baffi all'insù
  pip: { largo: 0.97, w: 0.226, su: 0.166, giu: 0.09, iride: 0.15, mandorla: 0.15, peso: 0.06, by: 0.3, bt: 0.075, arco: 0.05, alzato: 0.045, mascella: 0.94, mento: 0.86, guance: 0.025, nw: 0.112, nl: 0.15, nh: 0.24, insu: 0.02, sr: 0.03, ricciolo: 0.13 },
  // suora: occhi dolci e calmi, sopracciglia chiare
  ada: { tondo: 0.65, tilt: -0.02, peso: 0.13, su: 0.142, by: 0.29, bt: 0.034, arco: 0.05, severo: -0.012, mandorla: 0.4, ciglia: 0.8, bw: 0.15, lt: 0.052, rosa: 0.24, sr: 0.024, largo: 0.93, mascella: 0.93, mento: 0.82, w: 0.214, nl: 0.094, x: 0.39 },
  // contessa: occhi a mandorla con la coda, zigomi alti, mento fine, labbra rosso sangue
  vesper: { tondo: 0.25, largo: 0.88, mandorla: 0.8, tilt: 0.012, ala: 1, peso: 0.16, w: 0.228, su: 0.146, by: 0.28, bt: 0.048, arco: 0.07, severo: 0.014, zig: 0.055, incavo: 0.025, mento: 0.46, lungo: -0.04, nw: 0.058, nl: 0.104, insu: 0.012, bw: 0.17, lt: 0.066, sr: 0.022, rosa: 0.12, labbra: '#9a1830', mascella: 0.78, x: 0.39 },
  // il Gelido: arcata pesante, naso largo, sguardo severo
  orso: { w: 0.204, su: 0.13, iride: 0.134, orbita: 0.07, arcata: 0.06, by: 0.228, bt: 0.13, severo: 0.03, arco: 0.006, mascella: 1.1, mento: 1.2, largo: 1, nw: 0.13, nl: 0.145 },
  // spadaccino: giovane, asciutto, occhi decisi
  kaito: { largo: 0.94, mascella: 0.96, mento: 0.86, w: 0.218, su: 0.142, mandorla: 0.5, by: 0.25, bt: 0.072, severo: 0.02, arco: 0.014, orbita: 0.035, nw: 0.082, nl: 0.11, bw: 0.19, sr: 0.004, angolo: 0.02 },
  // cuoca dei dannati: matrona dai capelli rossi, occhi caldi e svegli, guance piene, sorriso furbo
  fiamma: { tondo: 0.7, eta: 0.3, borse: 0.06, cala: 0.05, peso: 0.08, largo: 1, w: 0.228, su: 0.162, giu: 0.088, by: 0.29, bt: 0.056, arco: 0.066, alzato: 0.02, mascella: 0.92, mento: 0.76, guance: 0.05, zig: 0.03, orbita: 0.028, nw: 0.078, nl: 0.095, bw: 0.195, lt: 0.066, sr: 0.036, rosa: 0.4 },
  // re decaduto: viso lungo e nobile, naso aquilino, palpebre fiere, baffi curati
  corvo: { eta: 0.35, borse: 0.12, cala: 0, tilt: 0.004, peso: 0.17, largo: 0.91, lungo: 0.02, mascella: 0.98, mento: 0.96, w: 0.222, su: 0.148, mandorla: 0.5, by: 0.232, bt: 0.084, arco: 0.01, severo: 0.034, alzato: 0.014, bl: 0.5, orbita: 0.045, zig: 0.05, incavo: 0.035, nw: 0.088, nl: 0.15, nh: 0.27, gobba: 0.018, insu: -0.01, bw: 0.18, lt: 0.04, sr: 0.008, boy: -0.5, ricciolo: 0.07, rosa: 0.08 },
  // tessitrice del vuoto: eterea, occhi lunghi e limpidi, viso stretto, labbra pallide
  astra: { tondo: 0.5, largo: 0.91, mandorla: 0.5, w: 0.234, su: 0.17, iride: 0.155, by: 0.292, bt: 0.036, arco: 0.052, mento: 0.48, zig: 0.045, nw: 0.056, nl: 0.062, bw: 0.134, lt: 0.054, sr: 0.018, rosa: 0.16, labbra: '#b06a80', x: 0.424, mascella: 0.78 },
  // pescatrice: abbronzata, occhi d'acqua, sorriso aperto
  nerea: { tondo: 0.5, w: 0.214, su: 0.146, mandorla: 0.35, by: 0.28, bt: 0.066, arco: 0.044, mascella: 0.98, mento: 0.84, nw: 0.08, insu: 0.03, ciglia: 0.7, bw: 0.222, sr: 0.036, largo: 1 },
  // taglialegna: faccia larga e bonaria, sopracciglia rosse folte
  brando: { x: 0.41, w: 0.206, su: 0.14, iride: 0.136, by: 0.248, bt: 0.125, arco: 0.026, severo: 0.004, largo: 1.02, mascella: 1.1, mento: 1.15, nw: 0.13, nl: 0.13, insu: 0.012, guance: 0.022, rosa: 0.24, gobba: 0 },
  // menestrello: bello e sornione, un sopracciglio in su
  cassio: { largo: 0.9, mascella: 0.94, mento: 0.78, w: 0.22, su: 0.15, mandorla: 0.45, peso: 0.13, by: 0.27, bt: 0.064, arco: 0.042, alzato: 0.04, ciglia: 0.4, nw: 0.084, nl: 0.115, sr: 0.03, bw: 0.19, ricciolo: 0.09, lungo: 0.01 },
  // balestriera: faccia tonda e testarda, naso a patata
  dagna: { tondo: 0.45, b: 'D', largo: 1.03, mascella: 1.06, mento: 0.98, guance: 0.045, w: 0.21, su: 0.146, mandorla: 0.25, by: 0.262, bt: 0.084, arco: 0.03, severo: 0.016, nw: 0.104, nl: 0.085, insu: 0.028, ciglia: 0.6, bw: 0.18, sr: 0.014, rosa: 0.34 },
  // astronomo: vecchio saggio, sopracciglia bianche lunghe
  sirio: { eta: 0.9, largo: 0.94, lungo: 0.0, w: 0.214, su: 0.142, by: 0.27, bt: 0.105, arco: 0.04, bl: 0.52, nw: 0.1, nl: 0.15, gobba: 0.012, incavo: 0.04, zig: 0.045 },
  // danzatrice: occhi scuri con la coda lunga, labbra piene
  zaira: { tondo: 0.5, largo: 0.93, mandorla: 0.62, tilt: 0.004, ala: 1.2, ciglia: 1.3, w: 0.236, su: 0.162, by: 0.284, bt: 0.066, arco: 0.066, mento: 0.62, nw: 0.078, nl: 0.118, insu: 0.012, bw: 0.196, lt: 0.08, sr: 0.03, x: 0.396 },
  // regina degli abissi: maestosa, palpebre alte, viso scolpito
  thalassa: { tondo: 0.4, largo: 0.92, lungo: 0.03, mandorla: 0.55, peso: 0.17, w: 0.224, su: 0.142, by: 0.284, bt: 0.046, arco: 0.06, severo: 0.01, zig: 0.055, incavo: 0.022, mento: 0.74, nw: 0.064, nl: 0.118, insu: 0.008, bw: 0.175, sr: 0.016, rosa: 0.14, mascella: 0.96 },
  // arciere del sole: giovane e radioso
  elios: { largo: 0.94, mascella: 0.9, mento: 0.76, w: 0.222, su: 0.158, iride: 0.146, mandorla: 0.35, peso: 0.07, by: 0.268, bt: 0.07, arco: 0.034, orbita: 0.032, nw: 0.08, nl: 0.095, ciglia: 0.4, sr: 0.026, bw: 0.195 },

  // ── abitanti ──
  'Nonna Berta': { tondo: 0.6, b: 'D', eta: 1, w: 0.216, su: 0.152, iride: 0.143, tilt: -0.03, cala: 0.34, peso: 0.12, borse: 0.55, by: 0.29, bt: 0.05, arco: 0.055, ciglia: 0.2, ala: 0, mascella: 0.94, mento: 0.78, guance: 0.035, zig: 0.045, incavo: 0.035, nw: 0.09, nl: 0.125, nh: 0.25, insu: 0.0, bw: 0.18, lt: 0.038, sr: 0.036, labbra: '#b0685e' },
  Mirta: { tondo: 0.75, b: 'D', eta: 0.3, w: 0.222, by: 0.275, bt: 0.052, mascella: 0.98, mento: 0.82, guance: 0.03, rosa: 0.32, nw: 0.074, ciglia: 0.5, ala: 0, sr: 0.03, largo: 1.01, bw: 0.165 },
  Gualtiero: { w: 0.2, su: 0.13, iride: 0.133, by: 0.23, bt: 0.125, severo: 0.018, arcata: 0.05, largo: 1, mascella: 1.12, mento: 1.2, nw: 0.13, nl: 0.14 },
  Corrado: { largo: 0.96, w: 0.206, su: 0.134, by: 0.24, bt: 0.092, severo: 0.026, mascella: 1.06, mento: 1.08, nl: 0.145, gobba: 0.014, incavo: 0.035 },
  'Capitana Ilde': { tondo: 0.3, b: 'D', largo: 0.97, mascella: 0.96, mento: 0.82, w: 0.218, su: 0.148, by: 0.26, bt: 0.066, arco: 0.03, severo: 0.02, ciglia: 0.5, ala: 0.2, nw: 0.074, nl: 0.1, sr: 0.006, angolo: 0.02 },
  Osvaldo: { eta: 0.9, largo: 0.92, lungo: 0.02, w: 0.21, su: 0.14, peso: 0.18, tilt: -0.03, by: 0.275, bt: 0.07, severo: -0.02, incavo: 0.06, zig: 0.05, nl: 0.15, sr: -0.004, rosa: 0.05 },
  Agnese: { tondo: 0.35, b: 'D', w: 0.222, su: 0.142, by: 0.262, bt: 0.062, arco: 0.036, severo: 0.012, mascella: 0.9, mento: 0.72, ciglia: 0.6, sr: 0.018, largo: 0.91, lungo: 0.02, nl: 0.1 },
  Selvaggia: { tondo: 0.5, b: 'D', w: 0.23, su: 0.16, mandorla: 0.55, by: 0.275, bt: 0.062, arco: 0.05, nw: 0.08, lt: 0.072, bw: 0.19, sr: 0.036, mento: 0.68 },
  Fosco: { largo: 0.95, w: 0.224, su: 0.158, mandorla: 0.15, peso: 0.07, by: 0.292, bt: 0.07, arco: 0.045, mascella: 0.94, mento: 0.84, nw: 0.1, nl: 0.15, sr: 0.022 },
  'Maestra Ofelia': { tondo: 0.35, b: 'D', eta: 0.25, largo: 0.89, mandorla: 0.55, peso: 0.13, by: 0.288, bt: 0.046, arco: 0.064, severo: 0.01, zig: 0.045, nl: 0.114, sr: 0.018, labbra: '#9a4a68', lungo: 0.04, su: 0.142 },
  Tancredi: { w: 0.206, su: 0.134, by: 0.24, bt: 0.1, severo: 0.018, mascella: 1.08, mento: 1.12 },
  Rocco: { largo: 1.01, mascella: 1.06, mento: 0.96, guance: 0.045, rosa: 0.3, w: 0.214, su: 0.15, by: 0.285, bt: 0.085, arco: 0.045, nw: 0.12, nl: 0.12, sr: 0.036, ricciolo: 0.12 },
  Ginevra: { tondo: 0.5, b: 'D', largo: 0.93, mandorla: 0.7, w: 0.23, by: 0.286, bt: 0.042, arco: 0.064, mento: 0.58, nw: 0.06, sr: 0.03, x: 0.42 },
  Aurelio: { largo: 0.93, mascella: 0.94, mento: 0.82, w: 0.22, su: 0.15, mandorla: 0.45, peso: 0.14, by: 0.282, bt: 0.058, arco: 0.05, alzato: 0.03, nw: 0.082, nl: 0.125, ricciolo: 0.11, sr: 0.02 },
  // oste e locandiera: fatti da persone vere, i tratti restano i loro
  Fabio: { eta: 0.35, borse: 0.12, cala: 0.08, peso: 0.11, w: 0.212, su: 0.144, by: 0.25, bt: 0.082, arco: 0.026, nw: 0.1, nl: 0.125, sr: 0.03, mascella: 1.02 },
  Antonella: { tondo: 0.6, b: 'D', w: 0.226, su: 0.156, by: 0.276, bt: 0.052, arco: 0.05, mascella: 0.88, mento: 0.7, guance: 0.024, sr: 0.036, bw: 0.19, largo: 0.94, nl: 0.098 },
  'Podestà Ermenegildo': { largo: 1.02, mascella: 1.08, mento: 1.05, guance: 0.05, rosa: 0.28, w: 0.206, su: 0.14, by: 0.27, bt: 0.11, arco: 0.04, alzato: 0.025, nw: 0.128, nl: 0.13 },
  Clelia: { tondo: 0.45, b: 'D', w: 0.232, su: 0.162, by: 0.29, bt: 0.042, arco: 0.05, tilt: -0.024, ciglia: 0.7, ala: 0.2, bw: 0.155, sr: 0.022, largo: 0.89, mascella: 0.8, mento: 0.54, nl: 0.1, x: 0.39 },
  Lucio: { largo: 0.94, mascella: 0.92, mento: 0.82, w: 0.224, su: 0.156, by: 0.276, bt: 0.062, arco: 0.042, orbita: 0.03, nw: 0.082, nl: 0.11, ciglia: 0.4, sr: 0.032 },
  Ortensia: { tondo: 0.6, b: 'D', eta: 0.4, tilt: -0.03, mascella: 0.94, mento: 0.78, guance: 0.03, rosa: 0.38, by: 0.28, bt: 0.058, severo: -0.018, ciglia: 0.3, ala: 0, nw: 0.08, sr: 0.012 },
  Tito: { b: 'B', alzato: 0.02, sr: 0.036, rosa: 0.34 },
  Sandro: { largo: 0.9, mascella: 0.96, mento: 0.8, w: 0.218, su: 0.148, by: 0.264, bt: 0.074, nl: 0.115 },
  'Silvano il Ramingo': { largo: 0.94, incavo: 0.04, w: 0.21, su: 0.138, mandorla: 0.45, by: 0.248, bt: 0.082, severo: 0.014, nl: 0.14, sr: 0.006 },
  Melusina: { b: 'D', eta: 0.8, largo: 0.94, w: 0.226, su: 0.16, mandorla: 0.55, by: 0.292, bt: 0.046, arco: 0.07, severo: 0.016, incavo: 0.035, nw: 0.08, nl: 0.15, gobba: 0.02, insu: -0.01, bw: 0.19, sr: 0.036, labbra: '#6a5a4a' },
  'Il Collezionista': { largo: 0.92, lungo: 0.0, w: 0.216, su: 0.14, mandorla: 0.55, peso: 0.18, by: 0.27, bt: 0.06, arco: 0.05, severo: 0.012, incavo: 0.05, zig: 0.05, nl: 0.14, sr: 0.028, bw: 0.2, rosa: 0.04 },
  Nerino: { largo: 1, w: 0.204, su: 0.138, peso: 0.14, by: 0.255, bt: 0.105, severo: -0.012, nw: 0.13, nl: 0.13, guance: 0.02, rosa: 0.26 },
  Gaspare: { largo: 0.98, w: 0.218, su: 0.154, by: 0.29, bt: 0.078, arco: 0.05, alzato: 0.03, mascella: 0.98, mento: 0.9, nw: 0.11, nl: 0.14, sr: 0.036, ricciolo: 0.09 },
  Lucrezia: { tondo: 0.4, b: 'D', w: 0.224, su: 0.154, mandorla: 0.55, by: 0.284, bt: 0.05, arco: 0.06, alzato: 0.02, mento: 0.66, sr: 0.028, largo: 0.9, lungo: 0.02, nl: 0.108, bw: 0.17 },
  Adelina: { tondo: 0.85, b: 'D', largo: 1.04, mascella: 1.02, mento: 0.86, guance: 0.05, rosa: 0.42, w: 0.222, su: 0.156, by: 0.288, bt: 0.052, nw: 0.078, ciglia: 0.6, ala: 0.2, sr: 0.04, bw: 0.19 },
  Ettore: { w: 0.204, su: 0.13, by: 0.236, bt: 0.11, severo: 0.026, mascella: 1.12, mento: 1.2, largo: 1.03, nw: 0.12, gobba: 0.02 },
  'Mastro Tullio': { w: 0.206, su: 0.14, by: 0.262, bt: 0.11, arco: 0.03, guance: 0.02, nw: 0.125, rosa: 0.22, sr: 0.02 },
  Cinerino: { w: 0.202, su: 0.13, by: 0.23, bt: 0.13, severo: 0.022, arcata: 0.06, nw: 0.138, nl: 0.15, mascella: 1.1, mento: 1.15 },
  Nerina: { tondo: 0.6, b: 'D', w: 0.228, su: 0.16, by: 0.276, bt: 0.058, arco: 0.044, mascella: 0.95, mento: 0.78, ciglia: 0.6, ala: 0.2, rosa: 0.32, sr: 0.026, bw: 0.19, largo: 1, nw: 0.086 },
  Ulderico: { eta: 0.7, w: 0.206, su: 0.142, tilt: -0.024, by: 0.268, bt: 0.115, arco: 0.036, nw: 0.128, nl: 0.13, guance: 0.024, rosa: 0.26 },
  'Ottavia la Serraglista': { b: 'D', w: 0.226, su: 0.158, by: 0.272, bt: 0.064, arco: 0.042, mascella: 1, mento: 0.88, ciglia: 0.6, nw: 0.092, sr: 0.032, bw: 0.216, rosa: 0.32 },
  // ── gente degli avamposti ──
  Nunzia: { b: 'D', tondo: 0.8, largo: 1.01, mascella: 0.98, mento: 0.82, guance: 0.045, rosa: 0.42, w: 0.216, su: 0.152, by: 0.286, bt: 0.056, nw: 0.08, bw: 0.2, sr: 0.036 },
  Oreste: { largo: 1.02, mascella: 1.1, mento: 1.12, w: 0.204, su: 0.136, by: 0.236, bt: 0.115, severo: 0.02, nw: 0.12, nl: 0.13 },
  Bastiano: { eta: 0.6, largo: 1.03, x: 0.39, w: 0.2, su: 0.13, by: 0.23, bt: 0.135, severo: 0.02, arcata: 0.055, nw: 0.138, nl: 0.15, gobba: 0.018, mascella: 1.12, mento: 1.15 },
  Ilaria: { b: 'D', tondo: 0.4, largo: 0.91, w: 0.226, su: 0.158, mandorla: 0.5, by: 0.272, bt: 0.056, arco: 0.044, mento: 0.62, nl: 0.088, bw: 0.175, sr: 0.024 },
  Quinto: { eta: 0.9, largo: 0.95, lungo: 0.01, incavo: 0.045, w: 0.206, su: 0.136, peso: 0.17, by: 0.262, bt: 0.1, severo: -0.01, nw: 0.116, nl: 0.165, gobba: 0.022 },
  Fiorenza: { b: 'D', tondo: 0.55, largo: 0.95, x: 0.415, w: 0.224, su: 0.16, mandorla: 0.35, by: 0.284, bt: 0.052, nw: 0.074, bw: 0.17, sr: 0.03 },
  'Frate Celso': { b: 'U', eta: 0.6, largo: 1.03, guance: 0.05, rosa: 0.34, w: 0.208, su: 0.144, tilt: -0.024, by: 0.28, bt: 0.09, arco: 0.04, severo: -0.016, nw: 0.128, nl: 0.115, sr: 0.03 },
  Mafalda: { b: 'D', tondo: 0.35, largo: 0.9, lungo: 0.03, x: 0.385, w: 0.22, su: 0.142, peso: 0.16, mandorla: 0.6, by: 0.28, bt: 0.042, arco: 0.06, nl: 0.108, mento: 0.62, bw: 0.16, sr: 0.018 },
  Egidio: { largo: 1.01, w: 0.202, su: 0.132, by: 0.24, bt: 0.12, arco: 0.02, severo: 0.012, nw: 0.13, nl: 0.13, mascella: 1.14, mento: 1.2 },
  Dalia: { b: 'D', tondo: 0.35, largo: 0.96, mascella: 0.96, mento: 0.82, w: 0.216, su: 0.146, by: 0.254, bt: 0.07, arco: 0.03, severo: 0.016, nw: 0.08, nl: 0.1, bw: 0.19, sr: 0.008 },
  Samir: { b: 'U', largo: 0.93, mascella: 0.98, mento: 0.92, w: 0.216, su: 0.146, mandorla: 0.5, by: 0.258, bt: 0.092, arco: 0.034, nw: 0.098, nl: 0.142, gobba: 0.014, ciglia: 0.5, sr: 0.032 },
  Leila: { b: 'D', tondo: 0.5, largo: 0.93, w: 0.232, su: 0.158, mandorla: 0.62, ciglia: 1.3, by: 0.274, bt: 0.062, arco: 0.052, nw: 0.074, nl: 0.106, lt: 0.074, sr: 0.024 },
  Astrid: { b: 'D', tondo: 0.35, largo: 0.97, zig: 0.05, w: 0.218, su: 0.15, mandorla: 0.45, by: 0.262, bt: 0.05, arco: 0.034, severo: 0.01, nl: 0.076, insu: 0.034, rosa: 0.38, bw: 0.185, sr: 0.014 },
  Gunnar: { eta: 0.7, largo: 1.04, x: 0.4, w: 0.202, su: 0.136, by: 0.25, bt: 0.13, arco: 0.026, nw: 0.142, nl: 0.125, guance: 0.03, rosa: 0.36, mascella: 1.1, mento: 1.1 },
  Micol: { b: 'D', tondo: 0.7, largo: 0.97, x: 0.41, w: 0.23, su: 0.168, giu: 0.09, mandorla: 0.2, by: 0.298, bt: 0.05, arco: 0.05, nw: 0.066, nl: 0.066, bw: 0.15, sr: 0.03 },
  Folco: { largo: 1.02, w: 0.214, su: 0.15, by: 0.278, bt: 0.1, arco: 0.046, alzato: 0.02, nw: 0.136, nl: 0.112, guance: 0.04, rosa: 0.3, sr: 0.036 },
  Marinella: { b: 'D', tondo: 0.6, largo: 0.99, mascella: 0.95, w: 0.222, su: 0.156, by: 0.276, bt: 0.062, arco: 0.048, nw: 0.084, nl: 0.092, bw: 0.215, lt: 0.066, sr: 0.04 },
  Salvo: { largo: 0.98, w: 0.208, su: 0.138, by: 0.242, bt: 0.11, severo: 0.022, nw: 0.112, nl: 0.145, gobba: 0.016, mascella: 1.08, mento: 1.08 },
  Ruggero: { eta: 1, largo: 0.97, lungo: 0.01, incavo: 0.05, w: 0.2, su: 0.13, peso: 0.16, by: 0.24, bt: 0.12, severo: 0.018, nw: 0.12, nl: 0.16, gobba: 0.02 },
  Costanza: { b: 'D', eta: 0.8, tondo: 0.75, largo: 1, mascella: 0.98, mento: 0.84, guance: 0.034, w: 0.212, su: 0.146, tilt: -0.026, by: 0.28, bt: 0.06, ciglia: 0.3, ala: 0, nw: 0.09, nl: 0.108, sr: 0.03 },
  // Cecilia: occhi scuri e vivi a mandorla morbida, ciglia curate, sopracciglia sottili ad arco, viso tondo e continuo col mento corto,
  // naso piccolo, labbra piene e chiuse in un sorriso lieve
  Cecilia: { b: 'D', tondo: 1, fuori: 0.012, boy: -0.45, x: 0.38, y: -0.06, w: 0.226, su: 0.16, giu: 0.086, mandorla: 0.48, colmo: 0.06, iride: 0.15, irisSu: 0.034, pupilla: 0.38, riflesso: 0.19, by: 0.268, bt: 0.052, arco: 0.066, severo: -0.006, ciglia: 1.25, largo: 0.915, mascella: 0.95, mento: 0.9, lungo: -0.075, zigomi: 0.97, zig: 0.022, guance: 0.022, incavo: 0, angolo: 0, nw: 0.062, nl: 0.078, insu: 0.03, lt: 0.066, labbro: 0.68, sr: 0.036, rosa: 0.32 },
};

/** Espressioni di chi ne ha di sue. */
const esprDi = (id: string): Partial<Record<Umore, readonly number[]>> | undefined => ({
  // Cecilia: anche sorpresa resta morbida, senza sbarrare gli occhi
  Cecilia: { neutra: E(0.05, 0.22, 0, 0, 0, 0.5, 0, 0.004, 0), dolce: E(0.09, 0.32, 0.01, 0, 0.012, 0.8, 0, 0.012, 0), sorpresa: E(-0.1, -0.05, 0.03, 0.03, 0.05, 0.3, 0.075, -0.05, 0), sorriso: E(0.08, 0.4, 0.01, 0, 0.015, 1, 0.1, 0.04, 0.6) },
} as Record<string, Partial<Record<Umore, readonly number[]>>>)[id];

/** Naso: ponte tra gli occhi, dorso, punta e narici, ognuno con la sua forma. Restituisce l'altezza delle narici. */
export function naso(k: Kit, head: THREE.Group, R: number, surf: (x: number, y: number) => number, O: Ossa, skin: string, m0?: MatOpt) {
  const Z = (y: number) => surf(0, y * R);
  const { nw, nl, nh, gobba, insu } = O;
  // naso morbido: comincia sotto gli occhi e sporge piano, senza la colonna in mezzo al viso
  const N0 = 0.06;
  const N = (t: number) => (N0 - t * (nh + N0)) * R;
  head.add(minuto(k.loft([
    { p: [0, N(0), Z(N0) - 0.09 * R], w: 0.08 * R, d: 0.05 * R, l: 1.0 },
    { p: [0, N(0.25), Z(N(0.25) / R) + (nl * 0.054 + gobba * 0.6 - 0.04) * R], w: nw * 0.56 * R, d: 0.06 * R, l: 1.05 },
    { p: [0, N(0.5), Z(N(0.5) / R) + (nl * 0.42 + gobba - 0.022) * R], w: nw * 0.62 * R, d: 0.068 * R, l: 1.1 },
    { p: [0, N(0.72), Z(N(0.72) / R) + nl * 0.74 * R], w: nw * 0.82 * R, d: 0.08 * R, l: 1.12 },
    { p: [0, N(0.86) + insu * 0.5 * R, Z(N(0.86) / R) + nl * R], w: nw * 0.95 * R, d: 0.085 * R, l: 1.08 },
    { p: [0, N(0.98) + insu * R, Z(N(0.98) / R) + nl * 0.66 * R], w: nw * 0.8 * R, d: 0.07 * R, l: 1.25 },
    { p: [0, N(1.07) + insu * R, Z(N(1.07) / R) - 0.02 * R], w: nw * 0.5 * R, d: 0.04 * R, l: 1.35 },
  ], skin, m0, { seg: 10 })));
  const yb = N(0.92) + insu * 0.6 * R;
  for (const x of [-1, 1]) {
    head.add(minuto(k.loft([{ p: [x * nw * 0.7 * R, yb + 0.055 * R, Z(yb / R) - 0.005 * R], w: 0.03 * R }, { p: [x * nw * 1.02 * R, yb, Z(yb / R) + nl * 0.1 * R], w: nw * 0.34 * R, d: nw * 0.5 * R, l: 1.0 }, { p: [x * nw * 0.85 * R, yb - 0.05 * R, Z(yb / R)], w: 0.03 * R, l: 1.3 }], skin, m0, { seg: 7 })));
    head.add(minuto(k.loft([{ p: [x * nw * 0.48 * R, yb - 0.034 * R, Z(yb / R) + nl * 0.6 * R], w: 0.02 * R }, { p: [x * nw * 0.54 * R, yb - 0.056 * R, Z(yb / R) + nl * 0.48 * R], w: 0.024 * R, d: 0.03 * R }], mix(skin, '#8a4434', 0.5), undefined, { seg: 5, b: 0.004 * R })));
  }
  return yb;
}

/**
 * Il viso: orbite, naso, guance e segni sono scolpiti sulla testa; occhi, palpebre, sopracciglia e
 * bocca stanno in una mesh che si muove (render/viso.ts).
 */
function faceOf(k: Kit, head: THREE.Group, o: FaceOpt): Viso {
  const { R, skin: s, face } = o;
  const lady = face.has('trucco');
  const dolce = face.has('dolce') || lady;
  const vecchio = face.has('rughe');
  const angry = face.has('cicatrice') || face.has('benda');
  const V = VOLTI[o.id];
  const b = V?.b ?? (o.soft ? 'B' : dolce ? 'D' : 'U');
  const F: Volto = { ...(b === 'B' ? BIMBO : b === 'D' ? DONNA : UOMO), ...(vecchio ? VECCHIO : {}), ...(angry ? { severo: 0.02 } : {}), ...V };
  const T: Taglio = { ...TAGLIO, ...F };
  const O: Ossa = { ...OSSA, ...F };
  const righe = righeDi(O);
  const pr = profile(righe);
  const rel = rilievoDi(O, T);
  const tinte: Tinta[] = [];
  const surf = (x: number, y: number) => onProfile(pr, x / R, y / R)[2] * R + rel(x / R, y / R) * R;
  const put = (g: THREE.Object3D, geo: THREE.BufferGeometry, m?: MatOpt) => g.add(k.geo(geo, m));
  const dec = (g: THREE.Object3D, pts: [number, number][], lift: number, c: string, m?: MatOpt, sh?: (x: number, y: number) => number) => put(g, decal(pts, surf, lift, c, sh), m);
  const rib = (g: THREE.Object3D, pts: [number, number][], t: number, lift: number, c: string, t0?: number, t1?: number, m?: MatOpt) => put(g, ribbon(pts.map(([x, y]) => [x * R, y * R]), t * R, surf, lift, c, t0, t1), m);
  const liscio: MatOpt = { liscio: true }, donna = b !== 'U', eta = vecchio ? F.eta ?? 1 : 0;
  // sulla pelle le ombre sono calde e leggere, mai grigie
  const dark = mix(shade(s.skin, 0.8), '#9a4a30', 0.36);
  // ombretto: la tinta dell'abito se ha colore, altrimenti un vinaccia (il grigio farebbe occhi stanchi)
  const hs = { h: 0, s: 0, l: 0 };
  new THREE.Color(s.trim).getHSL(hs, THREE.SRGBColorSpace);
  const ombretto = hs.s > 0.3 ? mix(shade(s.trim, 0.7), '#7a3444', 0.4) : '#8a4450';
  const ew = T.w * R;
  // ciglia quasi nere per tutti e sopracciglia più scure dei capelli: da lontano è il contrasto che fa lo sguardo
  const line = mix(INK, o.hairC, 0.08);
  const browC = donna ? mix(shade(o.hairC, 0.5), '#3a2218', 0.5) : mix(shade(o.hairC, 0.55), INK, 0.35);
  for (const x of [-1, 1]) {
    if (!(face.has('benda') && x < 0)) {
      // orbita: ombra morbida sotto il sopracciglio e accanto al naso, dove l'occhio è incavato
      const inc = Math.min(1.5, O.orbita / 0.055);
      tinte.push({ x: x * (T.x - 0.03), y: T.y + T.su * 0.9 + 0.03, w: T.w * 1.2, h: 0.1, c: dark, k: 0.3 * inc }, { x: x * (T.x - T.w - 0.02), y: T.y + 0.04, w: 0.1, h: 0.15, c: dark, k: 0.42 * inc }, { x: x * T.x, y: T.y - T.giu - 0.05, w: T.w * 1.05, h: 0.06, c: dark, k: 0.05 * inc });
      if (T.borse) tinte.push({ x: x * T.x, y: T.y - T.giu - 0.085, w: T.w * 0.95, h: 0.05, c: mix(dark, '#6a4a5a', 0.3), k: 0.5 * T.borse });
      if (lady) tinte.push({ x: x * (T.x + 0.02), y: T.y + T.su + 0.05, w: T.w * 1.05, h: 0.09, c: ombretto, k: 0.42 });
    }
    // guance rosate, zigomo in luce e l'ombra sotto, che stringe il viso
    tinte.push({ x: x * 0.54, y: -0.25, w: 0.27, h: 0.17, c: '#ea6a5e', k: F.rosa ?? (donna ? 0.28 : 0.15) }, { x: x * 0.8, y: -0.5, w: 0.18, h: 0.3, c: dark, k: donna ? 0.14 : 0.3, rot: x * 0.5 });
    // orecchie: una conchiglia attaccata alla testa, col cavo più scuro
    const e = (l: number) => (u: number, v: number): V3 => {
      const a = (v - 0.5) * 2;
      return [x * (0.96 + u * 0.2) * R, (-0.04 + a * 0.2 * (1 - u * 0.25)) * R, (0.05 - u * 0.12 + l) * R];
    };
    head.add(k.geo(sheet(x > 0 ? e(0) : (u, v) => e(0)(1 - u, v), 2, 3, R * 0.09, s.skin, (u, v) => (Math.abs(u - 0.5) < 0.3 && Math.abs(v - 0.5) < 0.3 ? 0.68 : 0.95)), liscio));
  }
  if (face.has('barbetta')) {
    // barba corta dipinta sulla pelle: basette, mascella, mento e baffi, con la bocca libera
    const bc = shade(o.hairC, 0.45);
    for (const x of [-1, 1]) tinte.push({ x: x * 0.84, y: -0.24, w: 0.2, h: 0.4, c: bc, k: 0.75, pelo: true, rot: -x * 0.2 }, { x: x * 0.56, y: -0.66, w: 0.42, h: 0.24, c: bc, k: 0.85, pelo: true, rot: x * 0.55 }, { x: x * 0.15, y: -0.385, w: 0.2, h: 0.06, c: bc, k: 0.8, pelo: true });
    tinte.push({ x: 0, y: -0.82, w: 0.5, h: 0.26, c: bc, k: 0.88, pelo: true });
  }
  if (!o.masked) {
    const { nw } = O;
    const yb = naso(k, head, R, surf, O, s.skin, liscio);
    // ombre che scolpiscono: lati del naso, sotto il naso, solco sotto il labbro; mento in luce
    for (const x of [-1, 1]) tinte.push({ x: x * (nw + 0.05), y: -0.14, w: 0.06, h: 0.16, c: dark, k: 0.3 });
    const bo = (F.boy ?? -0.49) + 0.515;
    tinte.push({ x: 0, y: yb / R - 0.085, w: 0.13, h: 0.05, c: dark, k: 0.4 }, { x: 0, y: -0.655 + bo, w: 0.17, h: 0.045, c: dark, k: 0.42 }, { x: 0, y: -0.79 + bo, w: 0.17, h: 0.09, c: '#fff0dc', k: 0.14 });
  }
  // sotto il mento la luce del cielo non arriva: si alza un poco, così la gola non fa una fascia scura
  head.add(testaUmana(k, R, righe, s.skin, tinte, (y) => (y < -0.5 ? 1.36 + Math.min(1, (-0.5 - y) / 0.4) * 0.42 : y < 0.15 ? 1.05 + Math.min(1, (0.15 - y) / 0.5) * 0.31 : 1.05), rel, liscio));
  const pelle = pelleDi(s.skin, tinte);
  const luceDi = (y: number) => (y < -0.5 ? 1.36 : y < 0.15 ? 1.05 + Math.min(1, (0.15 - y) / 0.5) * 0.31 : 1.05);
  const lip = F.labbra ?? (lady ? mix('#a8283e', s.skin, 0.12) : b === 'D' ? mix('#c4485a', s.skin, 0.25) : mix(s.skin, '#a04a40', 0.5));
  const ride = face.has('sorriso');
  const viso = creaViso(k, {
    R, surf, taglio: T, skin: s.skin, pelle: (x, y) => { const c = pelle(x, y).multiplyScalar(luceDi(y)); return '#' + c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHexString(); }, iris: o.iris, brow: browC, line, lip,
    arde: s.eyes ? mix(s.eyes, '#ffffff', 0.05) : undefined,
    senza: face.has('benda') ? -1 : undefined,
    gote: false,
    liscio: true,
    espr: esprDi(o.id),
    bocca: o.masked ? undefined : { y: F.boy ?? -0.49, w: F.bw ?? 0.21, t: F.lt ?? 0.045, sorriso: riposo(F.sr) + (ride ? 0.02 : 0), aperta: F.ap ?? 0 },
  });
  head.add(viso.gruppo);
  if (face.has('cicatrice')) {
    // la cicatrice taglia il sopracciglio e riprende sotto l'occhio: la palpebra resta libera
    const sc = mix(s.skin, '#7a2a24', 0.6);
    for (const l of [[[0.6, 0.5], [0.555, 0.4], [0.53, T.by - 0.03]], [[0.5, T.y - T.giu - 0.05], [0.46, -0.28], [0.4, -0.44]]].slice(0, o.masked ? 1 : 2) as [number, number][][]) rib(head, l, 0.05, 0.0165, sc, 0.35, 0.35);
    for (const [x, y] of o.masked ? [] : [[0.485, -0.2], [0.45, -0.32]]) rib(head, [[x - 0.07, y - 0.025], [x + 0.07, y + 0.025]], 0.03, 0.019, sc);
  }
  if (face.has('pittura') && !o.masked) {
    const pc = s.glow ?? '#a8202a';
    for (const x of [-1, 1]) for (const dy of [0, 0.13]) {
      const l: [number, number][] = [[x * 0.32, -0.3 - dy], [x * 0.56, -0.27 - dy], [x * 0.76, -0.2 - dy]];
      rib(head, x > 0 ? l : l.reverse(), 0.06, 0.02, pc, 0.6, 0.6, s.glow ? { emissive: pc, ei: 0.9 } : undefined);
    }
  }
  if (face.has('benda')) {
    // benda: la toppa sull'occhio e il laccio che gira attorno alla testa
    dec(head, oval(-T.x * R, (T.y + 0.02) * R, ew * 1.18, 0.235 * R, 2.6, 14), 0.02, '#17120f', undefined, (_x, y) => (y > 0 ? 1.6 : 1));
    const band = Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const p = onHead(R, a, 0.3 - Math.sin(a) * 0.24 - Math.cos(a) * 0.02, 0.035);
      return { p, w: 0.05 * R, d: 0.016 * R } as Ring;
    });
    head.add(k.loft(band, '#17120f', undefined, { seg: 4, side: [0, 1, 0], a: null, b: null }));
  }
  if (face.has('baffi') && !o.masked) {
    // nascono sotto il naso e seguono il labbro: ciocche sovrapposte, sottili in punta; `ricciolo` arriccia le punte
    const hc = mix(shade(o.hairC, 0.8), INK, 0.15), su = F.ricciolo ?? 0.06, bo = (F.boy ?? -0.49) + 0.115;
    for (const x of [-1, 1]) for (const [dy, w, l, lung] of [[0, 1.15, 1, 1], [0.012, 0.6, 1.5, 0.72]] as const) {
      const pts = curve([[0.025 * x, bo + 0.02 + dy, 0], [0.14 * x, bo + 0.012 + dy, 0], [0.27 * x * lung, bo - 0.045 + dy, 0], [0.37 * x * lung, bo - 0.075 + dy + su * 0.35, 0], [0.43 * x * lung, bo - 0.06 + dy + su, 0]], 7);
      head.add(k.loft(pts.map(([px, py], i) => ({ p: [px * R, py * R, surf(px * R, py * R) + [0.03, 0.05, 0.055, 0.05, 0.045, 0.04, 0.035, 0.03][i] * R], w: [0.035, 0.05, 0.052, 0.047, 0.038, 0.028, 0.018, 0.006][i] * w * R, d: [0.03, 0.045, 0.045, 0.04, 0.03, 0.024, 0.016, 0.006][i] * R, l: l + 0.06 * Math.sin(i * 2) })), hc, undefined, { seg: 6, side: [0, 1, 0] }));
    }
  }
  if (face.has('rughe')) {
    // fronte, zampe di gallina e pieghe ai lati della bocca, uguali dalle due parti; `eta` dice quante e quanto
    const ruga = mix(s.skin, dark, 0.35 + 0.4 * eta);
    if (eta > 0.6) for (const y of [0.52, 0.61]) rib(head, [[-0.26, y - 0.02], [0, y], [0.26, y - 0.02]], 0.018, 0.005, ruga, 0.2, 0.2);
    for (const x of [-1, 1]) {
      if (!o.masked) rib(head, [[x * 0.2, -0.29], [x * 0.3, -0.38], [x * 0.33, -0.49]], 0.012 + 0.012 * eta, 0.005, ruga, 0.3, 0.2);
      if (!(face.has('benda') && x < 0)) for (const d of eta > 0.6 ? [-0.05, 0.02, 0.085] : [0.0, 0.05]) rib(head, [[x * (T.x + T.w + 0.05), T.y + d * 0.6], [x * (T.x + T.w + 0.13), T.y + d * 1.7]], 0.015, 0.005, ruga, 0.9, 0.2);
    }
  }
  if (face.has('orecchini') && o.hoops) for (const x of [-1, 1]) head.add(at(k.mesh(new THREE.TorusGeometry(R * 0.12, R * 0.028, 5, 12), '#f0cc60', { ...METAL, emissive: '#a87818', ei: 0.35 }), x * 1.12 * R, -0.36 * R, 0.02 * R, 0, Math.PI / 2 - x * 0.5, 0));
  else if (face.has('orecchini')) for (const x of [-1, 1]) head.add(at(k.sph(R * 0.09, '#e8ecf4', METAL, 6), x * 1.1 * R, -0.3 * R, 0.0));

  return viso;
}

function beard(k: Kit, head: THREE.Group, R: number, c: string) {
  // barba folta: parte dalle basette, gira sotto la bocca e scende a ciocche sul petto
  const lo = shade(c, 0.8);
  for (const x of [-1, 1]) head.add(k.loft(curve([[x * 0.98 * R, 0.02 * R, 0.16 * R], [x * 0.92 * R, -0.4 * R, 0.36 * R], [x * 0.6 * R, -0.78 * R, 0.62 * R], [x * 0.2 * R, -0.92 * R, 0.8 * R]], 4).map((p, i) => ({ p, w: [0.12, 0.24, 0.32, 0.34, 0.28][i] * R, d: [0.12, 0.2, 0.26, 0.28, 0.26][i] * R })), c, undefined, { seg: 7, side: [0, 0, 1] }));
  for (const [x, y, w, z, t] of [[0, -1.62, 0.34, 0.66, 1], [-0.32, -1.42, 0.3, 0.6, 0.86], [0.32, -1.42, 0.3, 0.6, 0.86]] as const)
    head.add(k.loft([{ p: [x * 0.7 * R, -0.72 * R, 0.72 * R], w: w * R, d: w * 0.75 * R, l: 1.08 * t }, { p: [x * 1.05 * R, -1.08 * R, 0.74 * R], w: w * 0.92 * R, d: w * 0.6 * R, l: t }, { p: [x * 0.8 * R, y * R, z * R], w: 0.05 * R, l: 0.78 * t }], t === 1 ? c : lo, undefined, { seg: 7 }));
  for (const x of [-1, 1]) head.add(k.loft(curve([[0.03 * x * R, -0.33 * R, 1.0 * R], [0.24 * x * R, -0.41 * R, 0.95 * R], [0.5 * x * R, -0.6 * R, 0.78 * R]], 3).map((p, i) => ({ p, w: [0.09, 0.12, 0.1, 0.03][i] * R, l: 1.2 })), mix(shade(c, 1.3), '#ffb070', 0.06), undefined, { seg: 5, side: [0, 1, 0] }));
}

// ───────────────────────── cappelli ─────────────────────────

function hat(k: Kit, h: Hat, s: Skin, R: number, sway: THREE.Object3D[], shell: Shell): THREE.Object3D | null {
  const glow = glowOf(s, 0.8);
  const g = new THREE.Group();
  /** calotta sopra la testa: anelli [altezza, gonfiore, spostamento z, luce] in raggi */
  const dome = (rows: readonly (readonly [number, number, number, number])[], c: string, m?: MatOpt, seg = 14, cap = 0.16) =>
    k.loft(rows.map(([y, l, z, t]) => {
      const p = onHead(R, 0, Math.min(0.84, y), 0);
      const q = profile(HEAD_ROWS).at(Math.min(0.84, y));
      return { p: [0, (y + (y > 0.6 ? l * 0.6 : 0)) * R, (z + q.z) * R] as V3, w: (q.w + l) * R, d: (q.d + l) * R + p[2] * 0, l: t };
    }), c, m, { seg, a: 0.002, b: cap * R });
  /** cerchio attorno alla testa */
  const band = (y: number, hh: number, l: number, c: string, m?: MatOpt, tilt = 0) => {
    const q = profile(HEAD_ROWS).at(y);
    const o = k.loft([{ p: [0, -hh / 2 * R, 0], w: (q.w + l) * R, d: (q.d + l) * R, l: 0.85 }, { p: [0, 0, 0], w: (q.w + l + 0.02) * R, d: (q.d + l + 0.02) * R, l: 1.08 }, { p: [0, hh / 2 * R, 0], w: (q.w + l - 0.01) * R, d: (q.d + l - 0.01) * R }], c, m, { seg: 14, a: 0.001, b: 0.001 });
    return at(o, 0, y * R, q.z * R, tilt, 0, 0);
  };
  /** cono curvo (corna, punte, piume): da un punto a un altro passando per la curva */
  const horn = (pts: readonly V3[], w: number, c: string, m?: MatOpt, seg = 6, tipC?: string) => {
    const c5 = curve(pts.map(([x, y, z]) => [x * R, y * R, z * R] as V3), 5);
    return k.loft(c5.map((p, i) => ({ p, w: Math.max(0.012, w * (1 - i / 5.2)) * R, l: 0.85 + i * 0.07, c: tipC && i > 3 ? tipC : undefined })), c, m, { seg });
  };
  switch (h) {
    case 'nessuno':
      return null;
    case 'elmo': {
      // elmo aperto: calotta battuta, tesa, cresta, nasale e paraguance che incorniciano il viso
      const dk = shade(s.trim, 0.62);
      g.add(dome([[0.3, 0.12, -0.03, 0.8], [0.45, 0.13, -0.03, 0.95], [0.65, 0.12, -0.03, 1.08], [0.86, 0.1, -0.03, 1.2]], s.trim, METAL));
      g.add(band(0.3, 0.16, 0.17, dk, METAL));
      g.add(k.loft([{ p: [0, 0.42 * R, 1.02 * R], w: 0.09 * R, d: 0.05 * R }, { p: [0, 0.1 * R, 1.13 * R], w: 0.08 * R, d: 0.045 * R }, { p: [0, -0.14 * R, 1.14 * R], w: 0.05 * R, d: 0.035 * R }], dk, METAL, { seg: 6 }));
      for (const x of [-1, 1]) {
        g.add(k.geo(sheet((u, v) => { const a = x * (1.05 + (x > 0 ? u : 1 - u) * 0.85); return onHead(R, a, -0.52 + v * 0.8 + (1 - v) * (x > 0 ? u : 1 - u) * 0.3, 0.13); }, 3, 3, 0.05 * R, s.trim, (_u, v) => 0.72 + v * 0.35), METAL));
      }
      // cimiero: una cresta di crine che scende sulla nuca
      g.add(k.loft(curve([[0, 1.02 * R, 0.62 * R], [0, 1.32 * R, 0.1 * R], [0, 1.18 * R, -0.6 * R], [0, 0.55 * R, -1.2 * R]], 6).map((p, i) => ({ p, w: 0.1 * R, d: [0.08, 0.2, 0.26, 0.27, 0.25, 0.2, 0.06][i] * R, l: i % 2 ? 1.2 : 0.95 })), mix(s.second, '#b03028', s.glow ? 0 : 0.35), s.glow ? glow : undefined, { seg: 6 }));
      return g;
    }
    case 'elmo-chiuso': {
      // grande elmo a secchio: quadrato coi bordi smussati, tetto piatto, fessura larga che arde,
      // croce di rinforzo, fori del respiro e chiodi. Chiude tutta la testa: niente barba, niente corna
      const dk = shade(s.trim, 0.5), hi = mix(s.trim, '#ffffff', 0.28);
      const N = 4.6;
      const rows: [number, number, number][] = [[-1.0, 1.04, 0.62], [-0.86, 1.1, 0.8], [-0.2, 1.17, 0.94], [0.5, 1.2, 1.04], [0.92, 1.16, 1.02], [1.03, 1.05, 0.62]];
      const zc = 0.02;
      g.add(k.loft(rows.map(([y, w, l]) => ({ p: [0, y * R, zc * R] as V3, w: w * R, d: (w + 0.02) * R, n: N, l })), s.trim, METAL, { seg: 24, a: 0.02 * R, b: 0.06 * R }));
      const largo = (y: number) => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; const [y0, w0] = rows[i], [y1, w1] = rows[i + 1]; return w0 + (w1 - w0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); };
      const zf = (x: number, y: number) => { const w = largo(y / R); return (zc + (w + 0.02) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x / R) / w), N)), 1 / N)) * R; };
      // fasce di ferro: bordo del tetto, sotto gli occhi e orlo svasato sulle spalle
      for (const [y, h, c, l] of [[0.9, 0.17, hi, 0.05], [-0.02, 0.13, dk, 0.045], [-0.93, 0.16, hi, 0.06]] as const)
        g.add(k.loft([-1, 0, 1].map((q) => ({ p: [0, (y + q * h * 0.5) * R, zc * R] as V3, w: (largo(y) + l - (q ? 0.02 : 0)) * R, d: (largo(y) + l + 0.02 - (q ? 0.02 : 0)) * R, n: N, l: q < 0 ? 0.85 : q ? 1 : 1.15 })), c, METAL, { seg: 24, a: 0.001, b: 0.001 }));
      // la costola davanti, dal tetto al mento: con la fascia forma la croce
      for (const [y0, y1] of [[0.56, 0.95], [-0.94, 0.1]]) g.add(k.loft([y0, (y0 + y1) / 2, y1].map((y) => ({ p: [0, y * R, zf(0, y * R) + 0.015 * R] as V3, w: 0.11 * R, d: 0.06 * R, n: 4, l: 1.05 })), dk, METAL, { seg: 8 }));
      // il tetto: due costole in croce e la borchia, così dall'alto non è una lastra vuota
      for (const x of [1, 0]) g.add(k.loft([-1.02, -0.5, 0, 0.5, 1.02].map((u) => ({ p: [x ? u * R : 0, (1.09 - Math.abs(u) * 0.05) * R, ((x ? 0 : u) + zc) * R] as V3, w: 0.1 * R, d: 0.05 * R, n: 4, l: 1 })), hi, METAL, { seg: 6, side: x ? [0, 0, 1] : [1, 0, 0] }));
      g.add(k.loft([{ p: [0, 1.08 * R, zc * R], w: 0.24 * R }, { p: [0, 1.17 * R, zc * R], w: 0.17 * R, l: 1.15 }], dk, METAL, { seg: 10, b: 0.04 * R }));
      // la fessura: una sola, larga e buia, con la luce dentro
      const fessura = (w: number, hh: number, l: number, c: string, m?: MatOpt) => g.add(k.geo(ribbon([-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map((u) => [u * w * R, 0.33 * R]), hh * R, zf, l, c, 0.75, 0.75), m));
      fessura(1.0, 0.38, 0.008, '#07060a');
      if (s.eyes) fessura(0.9, 0.23, 0.0155, mix(s.eyes, '#ffffff', 0.25), { emissive: s.eyes, ei: 1.9 });
      else for (const x of [-1, 1]) g.add(k.geo(decal(oval(x * 0.4 * R, 0.33 * R, 0.17 * R, 0.1 * R, 2.4, 8), zf, 0.0155, '#f0e8d8')), k.geo(decal(oval(x * 0.39 * R, 0.33 * R, 0.07 * R, 0.09 * R, 2, 6), zf, 0.022, '#2a1c14')));
      // fori del respiro in due file e chiodi sulle fasce
      for (const x of [-1, 1]) for (let i = 0; i < 6; i++) g.add(k.geo(decal(oval(x * (0.32 + (i % 3) * 0.2) * R, (-0.36 - Math.floor(i / 3) * 0.24) * R, 0.045 * R, 0.075 * R, 2, 6), zf, 0.008, '#0c0b10')));
      for (const y of [0.9, -0.93]) for (const x of [-0.85, -0.42, 0.42, 0.85]) g.add(at(k.sph(0.05 * R, dk, METAL, 5), x * R, y * R, zf(x * R, y * R) + 0.05 * R));
      // un filo all'indietro: dall'alto, com'è inquadrato il gioco, la fessura si legge
      g.rotation.x = -0.1;
      return g;
    }
    case 'parka':
      // il cappuccio del parka sta abbassato sulle spalle: lo cuce il corpo (cappuccioGiu)
      return null;
    case 'cappuccio': {
      // cappuccio: stoffa che abbraccia la testa, orlo che incornicia il viso e punta che ricade dietro
      const c = s.main;
      const open = (a: number, y: number, l: number): V3 => onHead(R, a, y, l);
      const L = 0.15;
      // il guscio parte dall'orlo (davanti) e gira dietro la testa: u = attorno, v = dal collo alla cima
      const edge = 0.92;
      g.add(k.geo(sheet((u, v) => {
        const y = -0.85 + v * 1.72;
        const a0 = edge - Math.max(0, v - 0.62) * 1.55 - Math.max(0, 0.2 - v) * 0.8;
        const a = a0 + (1 - u) * (Math.PI * 2 - a0 * 2);
        const back = Math.pow(Math.sin((1 - u) * Math.PI), 2);
        const p = open(a, Math.min(0.96, y), L + back * 0.1 * Math.sin(Math.min(1, v * 1.1) * Math.PI));
        return [p[0] * (v < 0.15 ? 0.94 : 1), p[1], p[2]];
      }, 12, 7, 0.05 * R, c, (u, v) => (0.68 + v * 0.45) * (0.86 + 0.14 * Math.cos(u * 25)))));
      // chiusura in cima, tonda
      g.add(k.loft([{ p: [0, 0.66 * R, -0.2 * R], w: (0.8 + L) * R, d: (0.84 + L) * R, l: 1.04 }, { p: [0, 0.88 * R, -0.18 * R], w: (0.62 + L) * R, d: (0.66 + L) * R, l: 1.1 }, { p: [0, 1.04 * R, -0.2 * R], w: (0.4 + L) * R, d: (0.44 + L) * R, l: 1.16 }, { p: [0, 1.13 * R, -0.22 * R], w: 0.24 * R, d: 0.28 * R, l: 1.2 }], c, undefined, { seg: 12, a: null }));
      const rim = Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        // anello dell'apertura: sale sopra la fronte e scende sotto il mento
        const x = Math.sin(t) * 0.94;
        const y = -Math.cos(t) * 0.92 + 0.0;
        const az = Math.atan2(x, 0.62);
        const p = open(az * 0.92, Math.max(-0.88, Math.min(0.9, y)), L + 0.03);
        return p;
      });
      {
        g.add(k.loft([...rim].map((p, i) => ({ p: [p[0], p[1], p[2] + 0.03 * R] as V3, w: 0.085 * R, d: 0.06 * R, l: 0.9 + 0.25 * Math.sin((i / 12) * Math.PI) })), mix(c, s.trim, 0.45), undefined, { seg: 5, side: [1, 0, 0], a: null, b: null }));
        // punta floscia che ricade sulla schiena
        g.add(k.loft(curve([[0, 0.86 * R, -0.55 * R], [0, 0.95 * R, -1.15 * R], [0, 0.62 * R, -1.62 * R], [0, 0.12 * R, -1.7 * R]], 5).map((p, i) => ({ p, w: [0.6, 0.48, 0.34, 0.22, 0.13, 0.04][i] * R, d: [0.5, 0.42, 0.3, 0.2, 0.12, 0.04][i] * R, l: 1.05 - i * 0.07 })), c, undefined, { seg: 8 }));
      }
      // il cappuccio finisce in una mantellina che gira attorno al collo
      g.add(k.loft([{ p: [0, -1.12 * R, -0.05 * R], w: 0.98 * R, d: 0.78 * R, l: 0.75 }, { p: [0, -0.92 * R, -0.08 * R], w: 0.9 * R, d: 0.78 * R }, { p: [0, -0.74 * R, -0.12 * R], w: 0.74 * R, d: 0.7 * R, l: 1.05 }], c, undefined, { seg: 14 }));
      return g;
    }
    case 'cappello-mago': {
      // cappellaccio da strega: tesa larga ondulata, cono alto e molle che si piega all'indietro
      const c = s.second;
      g.add(k.geo(sheet((u, v) => {
        const a = -u * Math.PI * 2;
        const r = 0.8 + v * (0.86 - Math.max(0, Math.cos(a)) * 0.16);
        return [Math.sin(a) * r * R, (0.56 + Math.sin(a * 2 + 0.6) * 0.09 * v + Math.cos(a) * 0.22 * v * v + v * v * 0.04) * R, (Math.cos(a) * r - 0.05) * R];
      }, 18, 2, 0.05 * R, c, (_u, v) => (v > 0.9 ? 1.5 : 1.15 - v * 0.2))));
      const pts = curve([[0, 0.5 * R, -0.05 * R], [0, 1.25 * R, -0.08 * R], [0.05 * R, 2.05 * R, -0.35 * R], [0.12 * R, 2.45 * R, -0.95 * R], [0.1 * R, 2.2 * R, -1.5 * R]], 8);
      const ww = [0.98, 0.93, 0.78, 0.62, 0.46, 0.32, 0.2, 0.12, 0.05];
      g.add(k.loft(pts.map((p, i) => ({ p, w: ww[i] * R, f: i > 1 && i < 6 ? 0.05 : 0, l: i % 2 ? 1.18 : 0.88 })), c, undefined, { seg: 11, folds: 3 }));
      g.add(k.loft([{ p: [0, 0.6 * R, -0.05 * R], w: 1.02 * R, l: 0.8 }, { p: [0, 0.72 * R, -0.055 * R], w: 1.04 * R, l: 1.1 }, { p: [0, 0.86 * R, -0.06 * R], w: 0.99 * R }], s.trim, glow, { seg: 11, a: 0.001, b: 0.001 }));
      // fibbia e pendaglio in punta
      g.add(at(k.box(0.34 * R, 0.3 * R, 0.07 * R, mix(s.trim, '#ffe08a', 0.4), METAL), 0, 0.73 * R, 0.99 * R), at(k.box(0.18 * R, 0.15 * R, 0.09 * R, c), 0, 0.73 * R, 0.99 * R));
      g.add(at(k.sph(0.13 * R, s.trim, glowOf(s, 1.3), 7), 0.1 * R, 2.12 * R, -1.6 * R));
      return g;
    }
    case 'corona': {
      const gold = { rough: 0.25, metal: 0.7, ...glow };
      // corona vera: cerchio svasato con le punte che nascono dal bordo, perle e gemma
      const n = 7;
      g.add(k.geo(sheet((u, v) => {
        const a = -u * Math.PI * 2 + 0.0001;
        const pk = Math.pow(Math.abs(Math.cos((u * n) * Math.PI)), 1.6);
        const r = 0.86 + v * 0.16;
        return [Math.sin(a) * r * R, (0.62 + v * (0.3 + pk * 0.52)) * R, (Math.cos(a) * r - 0.06) * R];
      }, n * 4, 2, 0.07 * R, s.trim, (_u, v) => 0.75 + v * 0.55), gold));
      g.add(at(k.loft([{ p: [0, -0.05 * R, 0], w: 0.93 * R }, { p: [0, 0.05 * R, 0], w: 0.94 * R }], shade(s.trim, 0.65), METAL, { seg: 14 }), 0, 0.64 * R, -0.06 * R));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.add(at(k.sph(0.075 * R, mix(s.trim, '#ffffff', 0.5), METAL, 6), Math.sin(a) * 1.02 * R, 1.47 * R, (Math.cos(a) * 1.02 - 0.06) * R));
      }
      g.add(at(k.mesh(new THREE.OctahedronGeometry(0.17 * R), s.glow ?? '#c81e3a', { emissive: s.glow ?? '#c81e3a', ei: s.glow ? 1.6 : 0.5 }), 0, 0.84 * R, 0.93 * R));
      return g;
    }
    case 'corona-spine': {
      // rovi intrecciati: due rami che si avvolgono, con le spine che spuntano verso l'esterno
      for (const ph of [0, 1]) {
        const pts = Array.from({ length: 17 }, (_, i): V3 => {
          const a = (i / 16) * Math.PI * 2;
          const t = a * 5 + ph * Math.PI;
          return [Math.sin(a) * (1.0 + Math.cos(t) * 0.05) * R, (0.62 + Math.sin(t) * 0.1) * R, (Math.cos(a) * (0.98 + Math.cos(t) * 0.05) - 0.05) * R];
        });
        g.add(k.loft(pts.map((p, i) => ({ p, w: 0.07 * R, l: i % 2 ? 1.2 : 0.8 })), ph ? '#4a3830' : '#33262a', undefined, { seg: 5, side: [0, 1, 0], a: null, b: null }));
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const l = i % 2 ? 0.5 : 0.85;
        const sx = Math.sin(a), cz = Math.cos(a);
        g.add(horn([[sx * 0.98, 0.66, cz * 0.96 - 0.05], [sx * 1.12, 0.66 + l * 0.5, cz * 1.1 - 0.05], [sx * 1.08, 0.66 + l, cz * 1.06 - 0.05]], 0.1, i % 2 ? '#4a3830' : s.trim, i % 2 ? undefined : glow, 4));
      }
      return g;
    }
    case 'bandana': {
      // fascia di stoffa annodata dietro: i capelli restano in vista sopra e sotto
      g.add(band(0.45, 0.26, 0.19, mix(s.second, s.trim, 0.1), undefined, 0.05));
      g.add(k.geo(ribbon([[-0.5, 0.45], [0, 0.5], [0.5, 0.45]].map(([x, y]) => [x * R, y * R]), 0.09 * R, (x, y) => onProfile(profile(HEAD_ROWS), x / R, y / R, 0.23)[2] * R, 0.008, s.trim), glow));
      const tie = new THREE.Group();
      at(tie, 0, 0.42 * R, -1.2 * R);
      tie.add(k.loft([{ p: [0, 0, 0], w: 0.16 * R }, { p: [0, 0, -0.12 * R], w: 0.18 * R }], mix(s.second, s.trim, 0.2), undefined, { seg: 6 }));
      for (const x of [-1, 1]) tie.add(k.geo(sheet((u, v) => [(x * (0.08 + (1 - v) * 0.3) + (0.5 - u) * (0.18 + (1 - v) * 0.16)) * R, (-(1 - v) * (x > 0 ? 0.95 : 0.75) - (u > 0.4 && u < 0.6 && v < 0.1 ? -0.12 : 0)) * R, (-0.1 - (1 - v) * 0.22 + Math.sin(v * 5) * 0.05) * R], 2, 4, 0.03 * R, s.second, (_u, v) => 0.8 + v * 0.4)));
      g.add(tie);
      sway.push(tie);
      return g;
    }
    case 'corna':
      for (const x of [-1, 1]) {
        g.add(horn([[x * 0.62, 0.62, 0.0], [x * 1.18, 0.86, -0.05], [x * 1.5, 1.35, 0.05], [x * 1.3, 1.85, 0.2]], 0.25, BONE, undefined, 7, s.trim));
        if (s.glow) g.add(horn([[x * 1.46, 1.35, 0.06], [x * 1.42, 1.62, 0.12], [x * 1.28, 1.9, 0.22]], 0.16, s.trim, glow, 6));
        g.add(horn([[x * 1.1, 0.88, 0], [x * 1.25, 1.15, 0.22], [x * 1.2, 1.35, 0.35]], 0.11, shade(BONE, 0.85), undefined, 5));
      }
      g.add(band(0.5, 0.16, 0.13, shade(s.second, 0.8)));
      return g;
    case 'cuoco': {
      // toque: fascia alta e la nuvola di stoffa a sbuffi, com'è da sempre il cappello della cuoca
      const w = '#efe8da';
      g.add(k.loft([{ p: [0, 0.5 * R, -0.05 * R], w: 0.98 * R, l: 0.86 }, { p: [0, 1.02 * R, -0.05 * R], w: 0.95 * R }], w, undefined, { seg: 14, a: 0.001 }));
      g.add(k.loft([{ p: [0, 0.52 * R, -0.05 * R], w: 1.01 * R }, { p: [0, 0.68 * R, -0.05 * R], w: 1.0 * R }], '#9c1c24', undefined, { seg: 14, a: 0.001, b: 0.001 }));
      const sbuffo = (x: number, y: number, z: number, r: number, l: number) => g.add(k.loft([[-0.75, 0.62, 0.74], [-0.25, 0.97, 0.9], [0.3, 0.94, 1.04], [0.78, 0.55, 1.12]].map(([q, u, t]) => ({ p: [x * R, (y + q * r) * R, z * R] as V3, w: u * r * R, l: t * l })), w, undefined, { seg: 9, a: 0.12 * r * R, b: 0.22 * r * R }));
      for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.3; sbuffo(Math.sin(t) * 0.62, 1.28 + (i % 2) * 0.07, Math.cos(t) * 0.62 - 0.05, 0.52, i % 2 ? 1 : 0.93); }
      sbuffo(0.04, 1.62, -0.08, 0.66, 1.03);
      return g;
    }
    case 'cilindro': {
      const c = mix(s.second, '#141014', 0.6);
      g.add(k.geo(sheet((u, v) => { const a = -u * Math.PI * 2; const r = 0.8 + v * 0.6; return [Math.sin(a) * r * R, (0.56 + Math.abs(Math.sin(a)) * 0.14 * v * v) * R, (Math.cos(a) * r - 0.04) * R]; }, 16, 2, 0.06 * R, c, (_u, v) => (v > 0.9 ? 1.7 : 1.1))));
      g.add(k.loft([{ p: [0, 0.52 * R, -0.04 * R], w: 0.92 * R, l: 0.8 }, { p: [0, 1.0 * R, -0.05 * R], w: 0.84 * R, l: 1 }, { p: [0, 1.6 * R, -0.09 * R], w: 0.86 * R, l: 1.2 }, { p: [0, 1.9 * R, -0.11 * R], w: 0.95 * R, l: 1.45 }], c, undefined, { seg: 14, b: 0.02 * R }));
      g.add(k.loft([{ p: [0, 0.62 * R, -0.04 * R], w: 0.94 * R }, { p: [0, 0.88 * R, -0.045 * R], w: 0.9 * R, l: 1.15 }], s.trim, glow, { seg: 14, a: 0.001, b: 0.001 }));
      // piumetta infilata nel nastro
      g.add(horn([[0.88, 0.7, 0.15], [1.08, 1.15, 0.0], [1.05, 1.65, -0.25]], 0.13, mix(s.trim, '#ffffff', 0.35), undefined, 5));
      return g;
    }
    case 'chignon':
      // lo spillone che attraversa la crocchia, col ciondolo
      g.add(k.loft([{ p: [-0.75 * R, 1.24 * R, -0.62 * R], w: 0.05 * R }, { p: [0.72 * R, 0.82 * R, -0.95 * R], w: 0.035 * R }], s.trim, { ...METAL, ...glow }, { seg: 5, side: [0, 1, 0] }));
      g.add(at(k.sph(R * 0.12, s.trim, glow, 7), -0.78 * R, 1.25 * R, -0.61 * R));
      return g;
    case 'velo': {
      // velo: scende dalla testa sulle spalle e si apre in fondo, con la fascia chiara sulla fronte
      const c = mix(s.second, s.main, 0.25);
      const v0 = new THREE.Group();
      v0.add(k.geo(sheet((u, v) => {
        const y = -1.6 + v * 2.45;
        const a0 = 0.95 - Math.max(0, v - 0.75) * 1.7;
        const a = a0 + (1 - u) * (Math.PI * 2 - a0 * 2);
        if (y < -0.55) { const p = onHead(R, a, -0.3, 0.17 + (-0.55 - y) * 0.28 + Math.cos(u * 38) * 0.03); return [p[0], y * R, p[2] - (-0.55 - y) * 0.1 * R]; }
        return onHead(R, a, Math.min(0.93, Math.max(-0.3, y)), 0.17).map((q, i) => (i === 1 ? y * R + (v > 0.8 ? (v - 0.8) * 0.5 * R : 0) : q)) as unknown as V3;
      }, 14, 7, 0.05 * R, c, (u, v) => (0.7 + v * 0.45) * (0.9 + 0.12 * Math.cos(u * 38)))));
      v0.add(k.loft([{ p: [0, 0.78 * R, -0.14 * R], w: 0.76 * R, d: 0.76 * R, l: 1.1 }, { p: [0, 1.06 * R, -0.18 * R], w: 0.46 * R, d: 0.5 * R, l: 1.2 }], c, undefined, { seg: 14, a: null, b: 0.08 * R }));
      g.add(v0);
      g.add(k.geo(ribbon([[-0.72, 0.5], [-0.4, 0.62], [0, 0.66], [0.4, 0.62], [0.72, 0.5]].map(([x, y]) => [x * R, y * R]), 0.2 * R, (x, y) => onProfile(profile(HEAD_ROWS), x / R, y / R, 0.2)[2] * R, 0.004, s.trim, 0.8, 0.8), glow));
      return g;
    }
    case 'orecchie':
      for (const x of [-1, 1]) {
        const e = (w: number, z: number, y0: number, y1: number): ((u: number, v: number) => V3) => (u, v) => [(x * (0.56 + v * 0.16) + (u - 0.5) * 2 * w * (1 - v)) * R, (y0 + v * (y1 - y0)) * R, (z - Math.pow((u - 0.5) * 2, 2) * 0.12 * (1 - v) - v * 0.06) * R];
        g.add(k.geo(sheet(e(0.32, 0.06, 0.66, 1.5), 4, 3, 0.1 * R, s.main, (_u, v) => 0.9 + v * 0.3)));
        g.add(k.geo(sheet(e(0.19, 0.09, 0.74, 1.3), 4, 2, 0.02 * R, mix(s.main, '#e88a8a', 0.55))));
      }
      return g;
    case 'pelle-lupo': {
      // la pelle di lupo intera: la testa fa da cappuccio, il pelo scende sulle spalle
      const fur = s.main === s.second ? s.main : mix(s.main, s.trim, 0.2);
      const lo = shade(fur, 0.68);
      g.add(k.geo(sheet((u, v) => {
        const y = -1.25 + v * 2.1;
        const a0 = 1.0 - Math.max(0, v - 0.7) * 1.6;
        const a = a0 + (1 - u) * (Math.PI * 2 - a0 * 2);
        const tuft = v < 0.05 ? (Math.floor(u * 12) % 2 ? -0.22 : 0.1) : 0;
        const p = onHead(R, a, Math.min(0.92, Math.max(-0.35, y)), 0.2 + (y < -0.35 ? (-0.35 - y) * 0.35 : 0) + Math.cos(u * 40) * 0.03);
        return [p[0], (y + tuft) * R + (v > 0.85 ? 0.06 * R : 0), p[2]];
      }, 12, 6, 0.07 * R, fur, (u, v) => (0.7 + v * 0.42) * (0.92 + 0.12 * Math.cos(u * 40)))));
      // cranio e muso del lupo sopra la fronte
      g.add(k.loft([{ p: [0, 0.86 * R, -0.75 * R], w: 0.62 * R, d: 0.42 * R, l: 0.9 }, { p: [0, 1.06 * R, -0.15 * R], w: 0.78 * R, d: 0.4 * R }, { p: [0, 1.06 * R, 0.42 * R], w: 0.66 * R, d: 0.36 * R, l: 1.08 }, { p: [0, 0.92 * R, 0.86 * R], w: 0.38 * R, d: 0.24 * R, l: 1.05 }, { p: [0, 0.84 * R, 1.26 * R], w: 0.24 * R, d: 0.17 * R }], fur, undefined, { seg: 9 }));
      g.add(at(k.sph(0.12 * R, '#120e10', { rough: 0.4 }, 7), 0, 0.92 * R, 1.36 * R));
      for (const x of [-1, 1]) {
        g.add(k.geo(sheet((u, v) => [(x * (0.46 + v * 0.14) + (u - 0.5) * 2 * 0.27 * (1 - v)) * R, (1.28 + v * 0.62) * R, (-0.05 - Math.pow((u - 0.5) * 2, 2) * 0.12 * (1 - v) - v * 0.1) * R], 4, 2, 0.12 * R, lo, (u, v) => (Math.abs(u - 0.5) < 0.3 && v < 0.6 ? 0.6 : 1.2))));
        const ec = s.eyes ?? '#e8c040';
        g.add(at(k.sph(0.085 * R, ec, { emissive: ec, ei: 1 }, 6), x * 0.4 * R, 1.24 * R, 0.68 * R));
        // zanne che pendono sulla fronte
        g.add(horn([[x * 0.22, 0.76, 1.08], [x * 0.22, 0.62, 1.12], [x * 0.2, 0.46, 1.1]], 0.07, BONE, undefined, 5));
      }
      return g;
    }
    case 'occhiali': {
      // occhiali da vista alzati sulla testa: le lenti poggiano sui capelli sopra la fronte e le
      // stanghette corrono sulla calotta fino sopra le orecchie, senza mai bucarla
      const frame = s.specs ?? s.trim;
      const lensM = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.45, flatShading: true, roughness: 0.1, metalness: 0.2 });
      const el = 0.86;
      const dirAt = (x: number) => new THREE.Vector3(x, Math.sin(el), Math.cos(el)).normalize();
      const on = (d: THREE.Vector3, l: number): V3 => { const p = shell.c.clone().addScaledVector(d, shell.R + l); return [p.x, p.y, p.z]; };
      for (const x of [-1, 1]) {
        const lens = new THREE.Group();
        const o = oval(0, 0, 0.29 * R, 0.21 * R, 2.8, 12);
        lens.add(new THREE.Mesh(new THREE.CircleGeometry(0.27 * R, 12).scale(1.02, 0.74, 1), lensM));
        lens.add(k.loft([...o, o[0]].map(([a, b]) => ({ p: [a, b, 0] as V3, w: 0.045 * R })), frame, { rough: 0.4 }, { seg: 5, side: [0, 0, 1], a: null, b: null }));
        const d = dirAt(x * 0.36);
        lens.position.set(...on(d, 0.055 * R));
        lens.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
        g.add(lens);
        const tmp = Array.from({ length: 7 }, (_, i) => on(dirAt(x * 0.7).lerp(new THREE.Vector3(x * 0.98, 0.1, -0.3), i / 6).normalize(), 0.05 * R));
        g.add(k.loft(tmp.map((p) => ({ p, w: 0.04 * R })), frame, { rough: 0.4 }, { seg: 5, side: [0, 1, 0] }));
      }
      g.add(k.loft([on(dirAt(-0.1), 0.06 * R), on(dirAt(0), 0.085 * R), on(dirAt(0.1), 0.06 * R)].map((p) => ({ p, w: 0.04 * R })), frame, { rough: 0.4 }, { seg: 5, side: [0, 1, 0] }));
      return g;
    }
    case 'occhialoni': {
      // occhialoni da meccanico alzati sulla fronte: cinghia di cuoio, ghiere d'ottone e lenti ambra
      g.add(band(0.52, 0.16, 0.16, LEATHER));
      const lc = s.glow ?? '#ffb040';
      for (const x of [-1, 1]) {
        const d = new THREE.Vector3(x * 0.4, 0.42, 1).normalize();
        const p = onHead(R, x * 0.4, 0.56, 0.14);
        const L = (o: number): V3 => [p[0] + d.x * o * R, p[1] + d.y * o * R, p[2] + d.z * o * R];
        g.add(k.loft([{ p: L(-0.08), w: 0.27 * R, l: 0.7 }, { p: L(0.06), w: 0.3 * R }, { p: L(0.15), w: 0.27 * R, l: 1.2 }], s.trim, METAL, { seg: 10, b: 0.001 }));
        g.add(k.loft([{ p: L(0.14), w: 0.2 * R }, { p: L(0.165), w: 0.2 * R }], lc, { emissive: lc, ei: 0.9, rough: 0.2 }, { seg: 10, b: 0.05 * R }));
      }
      return g;
    }
    case 'piume': {
      // cerchietto di feltro con tre piume lunghe che si piegano indietro: i capelli restano in vista
      g.add(band(0.47, 0.26, 0.2, s.second, undefined, 0.05), band(0.4, 0.07, 0.225, s.trim, glow, 0.05));
      const f = (x: number, len: number, c: string, m?: MatOpt) =>
        g.add(k.geo(sheet((u, v) => { const w = Math.sin(Math.min(1, v * 1.15) * Math.PI) * 0.17 + 0.03; const y = 0.45 + Math.sin(v * 1.9) * len; return [(x * (0.35 + v * 0.55) - (u - 0.5) * 2 * w) * R, y * R, (-1.02 - v * len * 0.85 - Math.abs(u - 0.5) * 0.12) * R]; }, 2, 6, 0.03 * R, c, (u, v) => (u === 0.5 ? 0.7 : 0.9 + v * 0.35)), m));
      f(0, 1.05, mix(s.second, '#ffffff', 0.12));
      f(1, 0.85, s.trim, glow);
      f(-1, 0.85, s.main);
      return g;
    }
    case 'aureola':
      // aureola spezzata: un cerchio di luce con la crepa e le schegge
      g.add(at(new THREE.Mesh(new THREE.TorusGeometry(R * 0.82, R * 0.085, 5, 20, Math.PI * 1.68), k.mat(s.trim, { emissive: s.glow ?? s.trim, ei: 1.3 })), 0, R * 1.52, -R * 0.2, Math.PI / 2 + 0.12, 0, 0.6));
      return g;
    case 'cresta':
      // cresta: punte che corrono dalla fronte alla nuca, piegate all'indietro
      for (let i = 0; i < 6; i++) {
        const a = -0.35 + i * 0.4;
        const cy = Math.cos(a), cz = -Math.sin(a);
        const l = 0.62 - Math.abs(i - 2) * 0.08;
        g.add(horn([[0, cy * 0.98, cz * 0.98], [0, cy * (1 + l * 0.6) + 0.05, cz * (1 + l * 0.6) - 0.05], [0, cy * (1 + l), cz * (1 + l) - 0.28]], 0.21, i % 2 ? mix(s.second, '#ffffff', 0.12) : s.second, glowOf(s, 0.4), 5));
      }
      return g;
  }
}

// ───────────────────────── corpo ─────────────────────────

/** Mano chiusa a pugno: palmo, dita piegate e pollice. `y` è il polso. */
function hand(k: Kit, side: number, y: number, c: string, m?: MatOpt, s = 1) {
  const g = new THREE.Group();
  g.add(k.loft([{ p: [0, y + 0.012, 0], w: 0.036 * s, d: 0.04 * s, l: 0.86 }, { p: [0, y - 0.022 * s, 0.004], w: 0.05 * s, d: 0.054 * s }, { p: [0, y - 0.062 * s, 0.008], w: 0.05 * s, d: 0.056 * s, l: 1.04 }, { p: [0, y - 0.088 * s, 0.008], w: 0.036 * s, d: 0.044 * s, l: 0.86 }], c, m, { seg: 8 }));
  // dita: quattro nocche in una forma sola, coi solchi scuri tra l'una e l'altra
  for (let i = 0; i < 3; i++) g.add(k.loft([{ p: [(i - 1) * 0.031 * s, y - 0.03 * s, 0.054 * s], w: 0.0165 * s, l: 1.12 }, { p: [(i - 1) * 0.031 * s, y - 0.074 * s, 0.056 * s], w: 0.0165 * s, l: 0.88 }], c, m, { seg: 5 }));
  g.add(k.loft([{ p: [-side * 0.044 * s, y - 0.012 * s, 0.022 * s], w: 0.019 * s, l: 1.05 }, { p: [-side * 0.056 * s, y - 0.04 * s, 0.046 * s], w: 0.019 * s }, { p: [-side * 0.034 * s, y - 0.056 * s, 0.07 * s], w: 0.014 * s, l: 0.95 }], c, m, { seg: 5 }));
  return g;
}

/** Stivale: gambale, collo del piede, punta tonda, suola e risvolto. L = altezza della gamba. */
function bootOf(k: Kit, g: THREE.Group, L: number, c: string, cuff: string, m?: MatOpt, grow = 0, high = 0.56) {
  const e = grow;
  g.add(k.loft([
    { p: [0, -L + 0.045, -0.012], w: 0.071 + e, d: 0.078 + e, l: 0.78 },
    { p: [0, -L + 0.09, -0.004], w: 0.066 + e, d: 0.074 + e, l: 0.9 },
    { p: [0, -L * 0.7, 0.002], w: 0.074 + e, d: 0.08 + e },
    { p: [0, -L * high, 0.004], w: 0.086 + e, d: 0.092 + e, l: 1.12 },
  ], c, m, { seg: 9 }));
  g.add(k.loft([{ p: [0, -L * high - 0.028, 0.004], w: 0.095 + e, d: 0.1 + e, l: 0.85 }, { p: [0, -L * high + 0.012, 0.004], w: 0.1 + e, d: 0.105 + e, l: 1.12 }], cuff, m, { seg: 9, b: 0.004 }));
  // piede: dal tallone alla punta, più largo davanti
  const sole = shade(c, 0.45);
  g.add(k.loft([
    { p: [0, -L + 0.042, -0.092], w: 0.05 + e, d: 0.032 + e, l: 0.75 },
    { p: [0, -L + 0.052, -0.04], w: 0.068 + e, d: 0.044 + e, l: 0.86 },
    { p: [0, -L + 0.052, 0.05], w: 0.076 + e, d: 0.046 + e },
    { p: [0, -L + 0.045, 0.125], w: 0.08 + e, d: 0.038 + e, l: 1.12 },
    { p: [0, -L + 0.038, 0.17], w: 0.054 + e, d: 0.026 + e, l: 1.22 },
  ], c, m, { seg: 8, a: 0.012, b: 0.014 }));
  g.add(k.loft([
    { p: [0, -L + 0.011, -0.1], w: 0.05 + e, d: 0.013 },
    { p: [0, -L + 0.011, 0.0], w: 0.072 + e, d: 0.013 },
    { p: [0, -L + 0.011, 0.12], w: 0.088 + e, d: 0.013 },
    { p: [0, -L + 0.011, 0.182], w: 0.058 + e, d: 0.013 },
  ], sole, undefined, { seg: 6, a: 0.008, b: 0.012 }));
}

/** Gamba intera: coscia e ginocchio in un volume solo, poi lo stivale. */
function legOf(k: Kit, L: number, pants: string, boot: string, big: boolean, plate?: string) {
  const g = new THREE.Group();
  const b = big ? 1.12 : 1;
  g.add(k.loft([
    { p: [0, -L * 0.66, 0.002], w: 0.066 * b, d: 0.072 * b, l: 0.72 },
    { p: [0, -L * 0.48, 0.006], w: 0.074 * b, d: 0.082 * b, l: 0.92 },
    { p: [0, -L * 0.24, 0], w: 0.092 * b, d: 0.1 * b, l: 1.02 },
    { p: [0, 0.02, -0.004], w: 0.096 * b, d: 0.108 * b, l: 0.92 },
  ], pants, undefined, { seg: 9 }));
  bootOf(k, g, L, boot, mix(boot, '#c8a070', 0.3));
  if (plate) g.add(k.loft([{ p: [0, -L * 0.62, 0.082], w: 0.03, d: 0.016 }, { p: [0, -L * 0.46, 0.098], w: 0.062, d: 0.03, l: 1.1 }, { p: [0, -L * 0.32, 0.1], w: 0.036, d: 0.018, l: 1.25 }], plate, METAL, { seg: 7 }));
  return g;
}

export interface HeroParts {
  /** arma in mano, scudo e stile d'attacco: li dà il file delle armi */
  weapon(k: Kit, s: Skin): { main: THREE.Object3D; off: THREE.Object3D | null; offPose: number; runes: THREE.Object3D | null; asta?: boolean };
}

/** capelli e occhi di ogni eroe: restano gli stessi con ogni skin, così il viso si riconosce */
const LOOKS: Record<string, { hair: HairStyle; color: string; iris: string }> = {
  bruno: { hair: 'corti', color: '#4a2a18', iris: '#5a3a1a' },
  lia: { hair: 'coda', color: '#c4572a', iris: '#2f7a3a' },
  tobia: { hair: 'rasati', color: '#2e2018', iris: '#3a5a8a' },
  nina: { hair: 'chignon', color: '#e2b85a', iris: '#4a8ad0' },
  grigio: { hair: 'lunghi', color: '#9a9aa2', iris: '#6a7a8a' },
  selene: { hair: 'lunghi', color: '#dcdcf0', iris: '#7a4ad0' },
  mira: { hair: 'selvaggi', color: '#6a2c1a', iris: '#c08a20' },
  pip: { hair: 'ricci', color: '#e0843a', iris: '#3a7a4a' },
  ada: { hair: 'lunghi', color: '#f0dca0', iris: '#3a8ac8' },
  vesper: { hair: 'lunghi', color: '#1e1420', iris: '#a01a3a' },
  orso: { hair: 'selvaggi', color: '#6e4a28', iris: '#4a6a8a' },
  kaito: { hair: 'spinosi', color: '#1c1c2e', iris: '#c89a20' },
  fiamma: { hair: 'ricci', color: '#d84a22', iris: '#6a3a1a' },
  corvo: { hair: 'lunghi', color: '#26262e', iris: '#5a2a7a' },
  astra: { hair: 'lunghi', color: '#a8baff', iris: '#3a5ad0' },
  nerea: { hair: 'coda', color: '#2a6a7a', iris: '#2aa8c8' },
  brando: { hair: 'selvaggi', color: '#7a3a1a', iris: '#4a6a2a' },
  cassio: { hair: 'ricci', color: '#3a2418', iris: '#8a5a20' },
  dagna: { hair: 'coda', color: '#d86a2a', iris: '#4a7aa8' },
  sirio: { hair: 'lunghi', color: '#e8e8f0', iris: '#e8e0c0' },
  zaira: { hair: 'lunghi', color: '#1a1008', iris: '#c88a20' },
  thalassa: { hair: 'lunghi', color: '#1a7a8a', iris: '#3ad8ff' },
  elios: { hair: 'corti', color: '#f0d070', iris: '#e8a020' },
};

export function buildHuman(k: Kit, def: HeroDef, skin: Skin, gear: readonly GearDef[], root: THREE.Group, body: THREE.Group, parts: HeroParts): Rig {
  const worn = new Map(gear.map((g) => [g.slot, g]));
  // le stoffe scure si schiariscono un filo restando dello stesso colore: i toni si leggono anche di notte
  const s: Skin = { ...skin, main: chiara(skin.main), second: chiara(skin.second) };
  const hatKind = s.hat ?? def.hat;
  const ex = new Set<Extra>([...(def.outfit ?? []), ...(s.extras ?? [])]);
  const sway: THREE.Object3D[] = [];
  if (def.cape) ex.add('mantello');
  const big = def.build === 'robusto';
  const tiny = def.build === 'piccolo';
  const armored = big || ex.has('spallacci');
  const sc = tiny ? 0.85 : 1;
  const readable = s.id === 'npc';
  const headR = (tiny ? 0.3 : 0.27) * (readable ? 1.1 : 1);
  const legH = (big ? 0.34 : 0.4) * (def.tall ?? 1);
  const torsoH = 0.46;
  const tw = big ? 0.27 : tiny ? 0.2 : 0.215;
  const chest = def.chest ?? (armored ? 'cotta' : 'giaco');
  const lady = (def.face ?? []).includes('trucco') || chest === 'corsetto';
  const main = s.main;
  const second = s.second;
  const boot = mix(LEATHER, s.second, 0.25);

  const plate = armored ? s.trim : undefined;
  const legL = legOf(k, legH, second, boot, big, plate);
  const legR = legOf(k, legH, second, boot, big, plate);
  at(legL, -0.105 * (big ? 1.15 : 1), legH, 0);
  at(legR, 0.105 * (big ? 1.15 : 1), legH, 0);
  body.add(legL, legR);

  // ── busto: bacino, vita, petto e spalle in un volume solo ──
  const waist = big ? 0.98 : lady ? 0.74 : 0.84;
  const P: Profile = profile([
    { y: legH - 0.07, w: tw * 0.84, d: 0.125, n: 2.6 },
    { y: legH + 0.02, w: tw * (big ? 1 : 0.94), d: big ? 0.165 : 0.14, n: 2.6 },
    { y: legH + 0.13, w: tw * waist, d: big ? 0.168 : 0.122, n: 2.4, z: big ? 0.012 : 0 },
    { y: legH + 0.28, w: tw * (big ? 1.04 : 0.98), d: big ? 0.17 : 0.148, n: 2.6, z: lady ? 0.018 : 0.008 },
    { y: legH + 0.39, w: tw * 1.03, d: big ? 0.148 : 0.13, n: 2.7 },
    { y: legH + 0.445, w: tw * 0.78, d: 0.108, n: 2.4, z: -0.004 },
    { y: legH + 0.48, w: 0.088, d: 0.08, n: 2, z: 0 },
  ]);
  const Y = (t: number) => legH + t;
  const TOP = legH + torsoH;
  const puffy = chest === 'piumino' || chest === 'felpa';
  body.add(k.geo(wrap(P, [Y(-0.07), Y(0.02), Y(0.13), Y(0.2), Y(0.28), Y(0.39), Y(0.445), Y(0.48)], puffy ? 0.012 : 0, main, { tone: (_y, i) => ({ l: [0.66, 0.76, 0.86, 0.96, 1.06, 1.16, 1.22, 0.95][i] }) })));
  const on = (x: number, y: number, l = 0.008, f = 1) => onProfile(P, x, y, l + (puffy ? 0.012 : 0), f);
  const zOf = (l = 0) => (x: number, y: number) => on(x, y, l)[2];
  /** ritaglio appoggiato sul petto */
  const mark = (pts: [number, number][], l: number, c: string, m?: MatOpt) => body.add(k.geo(decal(pts, zOf(0), l, c), m));
  const line = (pts: [number, number][], t: number, l: number, c: string, m?: MatOpt, e0 = 1, e1 = 1) => body.add(k.geo(ribbon(pts, t, zOf(0), l, c, e0, e1), m));
  /** pannello di stoffa che segue il petto: metà larghezza alle due altezze, da y0 a y1 */
  const panel = (xc: number, w0: number, w1: number, y0: number, y1: number, l: number, c: string, front = 1, m?: MatOpt, thick = 0.014) =>
    k.geo(sheet((u, v) => { const x = xc + (u - 0.5) * 2 * (w0 + (w1 - w0) * v) * front; return on(Math.max(-tw * 0.99, Math.min(tw * 0.99, x)), y0 + (y1 - y0) * v, l, front); }, 6, 5, thick, c, (_u, v) => 0.8 + v * 0.34), m);
  /** cinghia di traverso, davanti (o dietro) */
  const strap = (x0: number, y0: number, x1: number, y1: number, w: number, c: string, l = 0.016, front = 1) =>
    k.geo(sheet((u, v) => { const L = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / L, ny = -(x1 - x0) / L; const o = (u - 0.5) * w * front; return on(x0 + (x1 - x0) * v + nx * o, y0 + (y1 - y0) * v + ny * o, l, front); }, 1, 6, 0.014, c, (_u, v) => 0.9 + v * 0.25));
  const gold = mix(s.trim, '#e8c050', 0.25);

  switch (chest) {
    case 'grembiule': {
      // grembiule da lavoro: un cuoio solo dal petto alle ginocchia, tasca, bruciature e bretelle
      const o = { h: 0, s: 0, l: 0 };
      new THREE.Color(s.second).getHSL(o, THREE.SRGBColorSpace);
      const c = o.l > 0.6 ? s.second : readable ? '#6a4a34' : '#58402f';
      const ap = new THREE.Group();
      at(ap, 0, Y(0.36), 0);
      const h = 0.36 + legH * 0.66;
      ap.add(k.geo(sheet((u, v) => {
        const y = -h * (1 - v);
        const w = tw * (v > 0.75 ? 0.62 : 0.86 + (1 - v) * 0.12);
        const x = (u - 0.5) * 2 * w;
        const yy = Y(0.36) + y;
        const z = yy > Y(0.02) ? on(x, yy, 0.02)[2] : on(x, Y(0.02), 0.02)[2] + (Y(0.02) - yy) * 0.12 + Math.cos(u * 12) * 0.006;
        return [x, y - (1 - Math.abs(u - 0.5) * 2) * 0.02 * (v < 0.1 ? 1 : 0), z];
      }, 6, 8, 0.018, c, (_u, v) => (v < 0.06 ? 0.55 : 0.78 + v * 0.38))));
      const az = (y: number) => (y > -0.34 ? on(0, Y(0.36) + y, 0.02)[2] : on(0, Y(0.02), 0.02)[2] + (-0.34 - y) * 0.12);
      ap.add(k.geo(sheet((u, v) => [(u - 0.5) * tw * 0.95, -0.36 + (v - 0.5) * 0.12, az(-0.36) + 0.014 - Math.abs(u - 0.5) * 0.02], 2, 1, 0.012, shade(c, 0.78), (_u, v) => 0.85 + v * 0.35)));
      for (const [x, y, r] of [[-0.07, -0.16, 0.024], [0.08, -0.46, 0.028], [-0.05, -0.54, 0.018]] as const) ap.add(k.geo(decal(oval(x, y, r, r * 0.7, 2, 7), (_x, yy) => az(yy), 0.012, shade(c, 0.42))));
      body.add(ap);
      sway.push(ap);
      for (const x of [-1, 1]) {
        body.add(strap(x * tw * 0.5, Y(0.33), x * tw * 0.42, Y(0.445), 0.04, shade(c, 0.85), 0.02));
        body.add(strap(x * tw * 0.42, Y(0.445), -x * tw * 0.5, Y(0.1), 0.04, shade(c, 0.85), 0.012, -1));
        body.add(at(k.sph(0.018, gold, METAL, 6), ...on(x * tw * 0.5, Y(0.335), 0.03)));
      }
      break;
    }
    case 'cotta': {
      // usbergo a maglia col bordo a dente e la sopravveste con l'emblema
      const mail = mix(IRON, s.main, 0.25);
      body.add(k.geo(wrap(P, [Y(-0.06), Y(0.0), Y(0.06), Y(0.12), Y(0.18), Y(0.24), Y(0.3), Y(0.36), Y(0.42), Y(0.455)], 0.012, mail, { tone: (_y, i) => ({ l: i % 2 ? 0.78 + i * 0.05 : 0.98 + i * 0.04, f: i === 0 ? 0.03 : 0 }), folds: 14, seg: 16 }), METAL));
      const tab = panel(0, tw * 0.5, tw * 0.62, Y(0.02), Y(0.42), 0.024, second);
      body.add(tab);
      const ts = zOf(0.024);
      // emblema: croce patente
      for (const [w0, h0] of [[0.024, 0.085], [0.066, 0.022]]) body.add(k.geo(decal([[-w0, -h0], [w0, -h0], [w0 * 0.75, 0], [w0, h0], [-w0, h0], [-w0 * 0.75, 0]].map(([x, y]) => [x, y + Y(0.27)]), ts, w0 > 0.05 ? 0.01 : 0.008, s.trim), METAL));
      for (const x of [-1, 1]) body.add(k.geo(ribbon([[x * tw * 0.47, Y(0.04)], [x * tw * 0.56, Y(0.4)]], 0.014, ts, 0.007, s.trim, 1, 1)));
      break;
    }
    case 'giaco': {
      // giubba trapuntata coi lembi sovrapposti e due bandoliere vere, con fibbie e fiaschette
      body.add(panel(-tw * 0.18, tw * 0.5, tw * 0.56, Y(-0.04), Y(0.41), 0.01, mix(main, '#ffffff', 0.05)));
      line([[tw * 0.3, Y(-0.03)], [tw * 0.36, Y(0.2)], [tw * 0.3, Y(0.4)]], 0.012, 0.026, shade(main, 0.55));
      for (const y of [0.32, 0.22, 0.12]) body.add(at(k.sph(0.014, gold, METAL, 6), ...on(tw * 0.22, Y(y), 0.026)));
      body.add(strap(-tw * 0.82, Y(0.4), tw * 0.8, Y(0.06), 0.044, LEATHER, 0.026), strap(tw * 0.82, Y(0.4), -tw * 0.8, Y(0.06), 0.044, mix(LEATHER, '#a0703c', 0.25), 0.032));
      body.add(strap(-tw * 0.82, Y(0.4), tw * 0.8, Y(0.06), 0.044, LEATHER, 0.014, -1), strap(tw * 0.82, Y(0.4), -tw * 0.8, Y(0.06), 0.044, LEATHER, 0.02, -1));
      body.add(at(k.box(0.06, 0.05, 0.02, s.trim, METAL), ...on(0, Y(0.23), 0.045)));
      break;
    }
    case 'corsetto': {
      // corpetto steccato coi lacci e la scollatura arricciata
      const c = mix(s.second, s.trim, 0.18);
      body.add(k.geo(wrap(P, [Y(0.0), Y(0.06), Y(0.13), Y(0.22), Y(0.3)], 0.012, c, { tone: (_y, i) => ({ l: [0.7, 0.85, 0.95, 1.1, 1.25][i] }) })));
      for (const x of [-0.085, 0.085]) line([[x * 0.8, Y(0.02)], [x, Y(0.29)]], 0.01, 0.0155, shade(c, 0.6));
      for (let i = 0; i < 4; i++) for (const d of [-1, 1]) line([[-0.034 * d, Y(0.06 + i * 0.056)], [0.034 * d, Y(0.1 + i * 0.056)]].sort((a, b) => a[0] - b[0]) as [number, number][], 0.013, d > 0 ? 0.0175 : 0.0195, s.trim);
      // colletto a balza
      body.add(k.geo(wrap(P, [Y(0.315), Y(0.337), Y(0.357)], 0.016, mix(s.trim, main, 0.3), { folds: 11, seg: 22, tone: (_y, i) => ({ f: [0.06, 0.07, 0.04][i], l: [0.8, 1.1, 1.2][i] }) })));
      break;
    }
    case 'saio': {
      // tonaca con la pettorina chiara, lo scapolare e il cordone che pende
      body.add(k.geo(wrap(P, [Y(0.31), Y(0.37), Y(0.42), Y(0.452)], 0.016, '#ece4d4', { tone: (_y, i) => ({ l: [0.82, 1, 1.05, 1.1][i], f: i === 0 ? 0.02 : 0 }), folds: 8, seg: 16 })));
      body.add(panel(0, tw * 0.36, tw * 0.32, Y(-0.06), Y(0.31), 0.014, second));
      const t = zOf(0.014);
      const o = { ...METAL, ...glowOf(s, 0.7) };
      body.add(k.geo(decal([[-0.016, 0], [0.016, 0], [0.013, 0.13], [-0.013, 0.13]].map(([x, y]) => [x, y + Y(0.1)]), t, 0.007, s.trim), o), k.geo(decal([[-0.046, 0.075], [0.046, 0.075], [0.046, 0.102], [-0.046, 0.102]].map(([x, y]) => [x, y + Y(0.1)]), t, 0.009, s.trim), o));
      const rope = curve([[tw * 0.45, Y(0.06), 0.16], [tw * 0.52, Y(-0.06), 0.175], [tw * 0.48, Y(-0.22), 0.18]], 5);
      body.add(k.loft(rope.map((p, i) => ({ p, w: i === 5 ? 0.024 : 0.013, l: i % 2 ? 0.85 : 1.1 })), '#d8c8a0', undefined, { seg: 5 }));
      break;
    }
    case 'veste-rune': {
      // veste incrociata, collo alto svasato e rune che ardono lungo il risvolto
      const rc = s.glow ?? s.trim;
      body.add(strap(-tw * 0.86, Y(0.42), tw * 0.72, Y(0.04), 0.075, mix(second, s.trim, 0.2), 0.012));
      line([[-tw * 0.62, Y(0.42)], [tw * 0.06, Y(0.24)], [tw * 0.86, Y(0.06)]], 0.012, 0.0165, s.trim);
      body.add(k.geo(sheet((u, v) => { const a = 0.75 + (1 - u) * (Math.PI * 2 - 1.5); const r = 0.1 + v * 0.075; return [Math.sin(a) * r * 1.15, Y(0.43) + v * 0.13, Math.cos(a) * r - 0.012]; }, 10, 2, 0.014, shade(main, 0.9), (_u, v) => 0.75 + v * 0.6)));
      for (let i = 0; i < 3; i++) {
        const x = -tw * 0.5 + i * tw * 0.42, y = Y(0.335 - i * 0.1);
        mark([[x, y + 0.028], [x + 0.016, y], [x, y - 0.028], [x - 0.016, y]], 0.03, rc, { emissive: rc, ei: 1.6 });
      }
      break;
    }
    case 'pelli': {
      // pelli cucite: due lembi di pelo che si incrociano sul petto e una collana di zanne
      const f = mix(main, second, 0.2);
      for (const [x, w, y0, y1, t] of [[-0.35, 0.62, 0.02, 0.42, 1], [0.42, 0.5, 0.1, 0.43, 0.84]] as const)
        body.add(k.geo(sheet((u, v) => { const xx = tw * (x + (u - 0.5) * 2 * w * (0.8 + v * 0.25)); const y = Y(y0) + (y1 - y0) * v + (v < 0.05 ? (Math.round(u * 6) % 2 ? -0.03 : 0.012) : 0); return on(Math.max(-tw * 0.98, Math.min(tw * 0.98, xx)), y, 0.016 + (t < 1 ? 0.008 : 0)); }, 6, 4, 0.02, t < 1 ? mix(main, '#d8c8a8', 0.05) : f, (u, v) => t * (0.78 + v * 0.35) * (Math.round(u * 6) % 2 ? 0.9 : 1.08))));
      const neck = Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.3; return on(Math.sin(a) * 0.135, Y(0.415) - Math.cos(a) * 0.075, 0.03); });
      body.add(k.loft(neck.map((p) => ({ p, w: 0.009 })), LEATHER, undefined, { seg: 4, side: [0, 1, 0] }));
      for (let i = 1; i < 8; i++) { const p = neck[i]; const l = i === 4 ? 0.09 : 0.062; body.add(k.loft([{ p: [p[0], p[1], p[2] + 0.004], w: 0.016 }, { p: [p[0], p[1] - l * 0.6, p[2] + 0.012], w: 0.013 }, { p: [p[0], p[1] - l, p[2] + 0.002], w: 0.003 }], BONE, undefined, { seg: 5 })); }
      break;
    }
    case 'kimono': {
      // kimono: risvolti a V che girano sul collo, obi alto annodato
      for (const x of [1, -1]) body.add(strap(x * tw * 0.4, Y(0.44), -x * tw * 0.42, Y(0.1), 0.062, x > 0 ? s.trim : shade(s.trim, 0.88), x > 0 ? 0.012 : 0.018));
      body.add(k.geo(wrap(P, [Y(0.03), Y(0.08), Y(0.14)], 0.022, second, { tone: (_y, i) => ({ l: [0.85, 1.15, 1][i] }) })));
      body.add(k.loft([{ p: on(tw * 0.32, Y(0.085), 0.02), w: 0.042, d: 0.04 }, { p: on(tw * 0.32, Y(0.085), 0.055), w: 0.032, d: 0.03, l: 1.2 }], mix(second, s.trim, 0.35), undefined, { seg: 6 }));
      const kn = new THREE.Group();
      at(kn, ...on(tw * 0.32, Y(0.07), 0.035));
      for (const x of [-1, 1]) kn.add(k.geo(sheet((u, v) => [x * (1 - v) * 0.035 + (u - 0.5) * 0.045, -(1 - v) * (x > 0 ? 0.19 : 0.15), 0.004 + (1 - v) * 0.02], 1, 2, 0.01, mix(second, s.trim, 0.35), (_u, v) => 0.8 + v * 0.3)));
      body.add(kn);
      sway.push(kn);
      break;
    }
    case 'cappotto': {
      // cappotto a doppio petto: risvolti, bottoni d'ottone, code che ondeggiano e l'ingranaggio
      for (const x of [-1, 1]) {
        body.add(k.geo(sheet((u, v) => on(x * (0.012 + v * 0.085 + (x > 0 ? u : 1 - u) * (0.02 + v * 0.05)), Y(0.24) + v * 0.2, 0.016), 2, 3, 0.012, mix(main, '#ffffff', 0.12))));
        for (let i = 0; i < 3; i++) body.add(at(k.sph(0.017, gold, METAL, 6), ...on(x * 0.065, Y(0.22 - i * 0.075), 0.01)));
      }
      line([[0.0, Y(-0.05)], [0.012, Y(0.24)]], 0.012, 0.007, shade(main, 0.5));
      const tails = new THREE.Group();
      at(tails, 0, Y(0.05), 0);
      tails.add(k.geo(sheet((u, v) => { const a = 1.0 + (1 - u) * (Math.PI * 2 - 2.0); const r = 1 + (1 - v) * 0.4; const split = Math.abs(u - 0.5) < 0.05 ? 0.06 : 0; return [Math.sin(a) * (tw + 0.012) * r, -(1 - v) * (legH * 0.78 - split * 2) + 0.0, Math.cos(a) * 0.155 * r]; }, 12, 4, 0.016, main, (u, v) => (0.68 + v * 0.35) * (Math.abs(u - 0.5) < 0.05 ? 0.7 : 1))));
      body.add(tails);
      sway.push(tails);
      const gp = on(-tw * 0.58, Y(0.33), 0.014);
      body.add(k.loft([{ p: [gp[0], gp[1], gp[2] - 0.006], w: 0.038, f: 0.12 }, { p: [gp[0], gp[1], gp[2] + 0.012], w: 0.038, f: 0.12 }], '#d8ac3c', METAL, { seg: 16, folds: 8, a: 0, b: 0 }));
      break;
    }
    case 'felpa':
    case 'piumino': {
      const dk = shade(main, 0.62);
      if (chest === 'piumino') {
        // parka imbottito: salsicciotti gonfi uno sull'altro, orlo e collo alto
        body.add(k.geo(wrap(P, [Y(-0.09), Y(-0.05), Y(0.0), Y(0.012), Y(0.06), Y(0.11), Y(0.122), Y(0.17), Y(0.22), Y(0.232), Y(0.28), Y(0.33), Y(0.342), Y(0.39), Y(0.43)], 0.02, main, { tone: (_y, i) => ({ l: i % 3 === 0 ? 0.6 : 0.86 + i * 0.022, f: 0 }) })));
        for (const y of [0.03, 0.14, 0.25, 0.36]) body.add(k.geo(wrap(P, [Y(y - 0.035), Y(y), Y(y + 0.035)], 0.03, main, { tone: (_y, i) => ({ l: [0.75, 1.02, 1.18][i] * (0.86 + y * 0.6) }), a: 0.001, b: 0.001 })));
        body.add(k.geo(wrap(P, [Y(-0.13), Y(-0.09), Y(-0.05)], 0.034, main, { tone: (_y, i) => ({ l: [0.55, 0.8, 0.9][i] }) })));
      } else {
        // felpa: tessuto morbido con tasca a marsupio, polsini e cappuccio floscio sulla schiena
        body.add(k.geo(wrap(P, [Y(-0.07), Y(-0.03), Y(0.0)], 0.024, shade(main, 0.8), { tone: (_y, i) => ({ l: [0.8, 1.05, 0.95][i] }), folds: 12, seg: 24 })));
        body.add(panel(0, tw * 0.72, tw * 0.5, Y(0.03), Y(0.15), 0.012, shade(main, 0.86)));
        line([[-tw * 0.48, Y(0.152)], [0, Y(0.156)], [tw * 0.48, Y(0.152)]], 0.012, 0.027, dk);
        body.add(k.geo(sheet((u, v) => { const a = 1.0 + (1 - u) * (Math.PI * 2 - 2.0); const r = 0.115 + Math.sin(v * Math.PI) * 0.06; return [Math.sin(a) * r * 1.35, Y(0.36) + v * 0.13 - Math.cos(a) * 0.03, Math.cos(a) * r - 0.05 - Math.sin(v * Math.PI) * 0.02]; }, 10, 3, 0.03, shade(main, 0.9), (_u, v) => 0.7 + v * 0.45)));
        for (const x of [-1, 1]) body.add(k.geo(sheet((u, v) => on(x * (0.02 + (x > 0 ? u : 1 - u) * 0.075 + (1 - v) * 0.0), Y(0.36) + v * 0.085 - (x > 0 ? 1 - u : u) * 0.03, 0.02), 2, 2, 0.014, s.trim)));
      }
      // zip col cursore
      line([[0.008, Y(-0.05)], [0.008, Y(0.4)]], 0.016, 0.022 + (chest === 'piumino' ? 0.02 : 0), chest === 'piumino' ? shade(main, 1.7) : '#9a9aa2', METAL);
      body.add(at(k.box(0.022, 0.04, 0.016, '#c8ced8', METAL), ...on(0.008, Y(0.35), 0.03 + (chest === 'piumino' ? 0.016 : 0))));
      if (chest === 'piumino') {
        for (const x of [-1, 1]) body.add(at(k.box(0.1, 0.02, 0.016, dk), ...on(x * tw * 0.58, Y(0.07), 0.034), 0, x * 0.4, x * 0.25));
        if (hatKind === 'parka') {
          // dolcevita nero sotto la giacca, automatici sulla patta e il cappuccio abbassato
          body.add(k.loft([{ p: [0, Y(0.4), 0.0], w: 0.12, d: 0.12, l: 0.8 }, { p: [0, Y(0.455), 0.0], w: 0.096, d: 0.094 }, { p: [0, Y(0.52), -0.004], w: 0.088, d: 0.086, l: 1.25 }], '#1e1c22', undefined, { seg: 11, b: 0.001 }));
          for (const y of [0.29, 0.18, 0.07, -0.03]) body.add(at(k.sph(0.0115, '#d8dee8', METAL, 6), ...on(-0.035, Y(y), 0.028)));
          cappuccioGiu(k, body, s, TOP);
        } else body.add(k.geo(sheet((u, v) => { const a = 0.42 + (1 - u) * (Math.PI * 2 - 0.84); const r = 0.125 + Math.sin(v * Math.PI) * 0.014; return [Math.sin(a) * r * 1.15, Y(0.415) + v * 0.1, Math.cos(a) * r - 0.006]; }, 12, 3, 0.024, shade(main, 0.95), (_u, v) => 0.75 + v * 0.45)));
      }
      const bc = s.badge ?? s.trim;
      if (chest === 'felpa') {
        if (ex.has('lacci')) {
          for (const x of [-1, 1]) line([[x * 0.05, Y(0.2)], [x * 0.055, Y(0.38)]], 0.014, 0.03, '#f4f0e8');
          // il disegno bianco grande sul petto
          for (const x of [-1, 1]) line([[x * 0.1, Y(0.3)], [x * 0.035, Y(0.275)], [x * 0.1, Y(0.245)]].sort((a, b) => (b[1] - a[1])) as [number, number][], 0.018, 0.0075, bc);
          line([[-0.115, Y(0.2)], [0, Y(0.185)], [0.115, Y(0.2)]], 0.026, 0.0075, bc);
        } else {
          mark(oval(tw * 0.55, Y(0.31), 0.045, 0.05, 3.4, 10), 0.008, '#f0ece4');
          mark(oval(tw * 0.55, Y(0.29), 0.038, 0.022, 3, 8), 0.013, bc);
        }
      }
      break;
    }
    case 'regale': {
      // farsetto regale: pettorale ricamato, due giri di catena d'oro e il medaglione
      body.add(panel(0, tw * 0.44, tw * 0.6, Y(0.02), Y(0.43), 0.01, mix(main, s.trim, 0.22)));
      for (const x of [-1, 1]) line([[x * tw * 0.44, Y(0.03)], [x * tw * 0.6, Y(0.42)]], 0.016, 0.017, gold, METAL);
      for (const [r, dy] of [[0.15, 0.1], [0.11, 0.06]] as const) {
        const ch = Array.from({ length: 11 }, (_, i) => { const a = -1.4 + (i / 10) * 2.8; return on(Math.sin(a) * r, Y(0.43) - Math.cos(a) * dy - 0.02, 0.026); });
        body.add(k.loft(ch.map((p, i) => ({ p, w: i % 2 ? 0.016 : 0.009 })), '#dcb040', METAL, { seg: 5, side: [0, 1, 0] }));
      }
      const gem = s.glow ?? '#c0243e';
      const mp = on(0, Y(0.27), 0.024);
      body.add(k.loft([{ p: [mp[0], mp[1], mp[2] - 0.006], w: 0.052 }, { p: [mp[0], mp[1], mp[2] + 0.014], w: 0.046, l: 1.2 }], '#dcb040', METAL, { seg: 10 }), at(k.mesh(new THREE.OctahedronGeometry(0.03), gem, { emissive: gem, ei: 1.5 }), mp[0], mp[1], mp[2] + 0.022));
      break;
    }
  }
  // colletto e cintura: girano attorno al corpo, non sono blocchi appoggiati
  if (chest !== 'piumino' && chest !== 'felpa') body.add(k.loft([{ p: [0, Y(0.425), -0.002], w: 0.125, d: 0.108, l: 0.8 }, { p: [0, Y(0.465), -0.002], w: 0.105, d: 0.094, l: 1.12 }], shade(main, 0.72), undefined, { seg: 10, b: 0.002 }));
  if (chest !== 'kimono' && chest !== 'piumino') {
    body.add(k.geo(wrap(P, [Y(0.03), Y(0.055), Y(0.085)], 0.022, LEATHER, { tone: (_y, i) => ({ l: [0.8, 1.15, 1][i] }), a: 0.001, b: 0.001 })));
    const b = on(0, Y(0.058), 0.026);
    body.add(k.loft([{ p: [b[0], b[1], b[2]], w: 0.045, d: 0.036, n: 4 }, { p: [b[0], b[1], b[2] + 0.012], w: 0.04, d: 0.031, n: 4, l: 1.25 }], s.trim, METAL, { seg: 8, b: 0.001 }), at(k.box(0.04, 0.026, 0.012, shade(LEATHER, 0.6)), b[0], b[1], b[2] + 0.012));
    if (!ex.has('gonna') && chest !== 'saio') {
      // borsello che pende dalla cintura
      const q = on(-tw * 0.66, Y(0.03), 0.03);
      body.add(at(k.loft([{ p: [0, -0.1, 0], w: 0.034, d: 0.02, l: 0.72 }, { p: [0, -0.055, 0.004], w: 0.05, d: 0.034, l: 0.95 }, { p: [0, -0.01, 0], w: 0.046, d: 0.026, l: 1.1 }], mix(LEATHER, '#a0703c', 0.35), undefined, { seg: 7 }), q[0], q[1], q[2] - 0.004, 0, -0.5, 0), at(k.sph(0.011, s.trim, METAL, 5), q[0] - 0.012, q[1] - 0.045, q[2] + 0.03));
    }
  }

  if (ex.has('tabarro')) {
    // tabarro: due falde di stoffa, davanti e dietro, col bordo colorato
    for (const f of chest === 'grembiule' ? [-1] : [1, -1]) {
      const t = new THREE.Group();
      at(t, 0, Y(0.045), 0);
      const h = legH * 0.86;
      t.add(k.geo(sheet((u, v) => { const x = (u - 0.5) * 2 * tw * (0.52 + (1 - v) * 0.14) * f; return [x, -(1 - v) * h - (v < 0.05 ? (1 - Math.abs(u - 0.5) * 2) * 0.035 : 0), f * (0.158 + (big ? 0.022 : 0) + (1 - v) * 0.05 - Math.abs(u - 0.5) * 0.05 + Math.cos(u * 12.5) * 0.006 * (1 - v))]; }, 6, 6, 0.014, second, (u, v) => (v < 0.14 ? s.trim : u < 0.1 || u > 0.9 ? 0.7 : 0.78 + v * 0.4))));
      body.add(t);
    }
  }
  if (ex.has('gonna')) {
    // veste lunga a campana con le pieghe: scende fino alle caviglie, i piedi spuntano quando cammina
    const hem = 0.05;
    body.add(k.loft([
      { p: [0, hem, 0], w: tw * 1.62, d: 0.31, f: 0.05, c: s.trim, l: 0.85 },
      { p: [0, hem + 0.045, 0], w: tw * 1.6, d: 0.305, f: 0.05, c: s.trim, l: 1.1 },
      { p: [0, hem + 0.05, 0], w: tw * 1.56, d: 0.3, f: 0.05, l: 0.62 },
      { p: [0, legH * 0.45, 0], w: tw * 1.32, d: 0.25, f: 0.045, l: 0.82 },
      { p: [0, legH * 0.8, 0], w: tw * 1.1, d: 0.195, f: 0.02, l: 0.98 },
      { p: [0, Y(0.06), 0], w: tw * 0.95, d: 0.152, l: 1.12 },
    ], main, undefined, { seg: 20, folds: 9, a: -0.06, b: 0.001 }));
  }
  if (ex.has('teschi')) {
    for (const x of [-0.52, 0.55]) {
      const p = on(tw * x, Y(-0.02), 0.045);
      const sk = skull(k, 0.05, s.glow);
      body.add(at(sk, p[0], p[1], p[2], 0, x * 0.5, 0));
    }
  }
  if (ex.has('fiale')) {
    // fiale di vetro infilate nella cintura, col tappo di sughero
    [s.glow ?? '#6aff8a', '#e8486a', '#9a6aff'].forEach((c, i) => {
      const p = on(tw * (0.42 + i * 0.22), Y(0.04), 0.035);
      body.add(k.loft([{ p: [p[0], p[1] - 0.075, p[2]], w: 0.015 }, { p: [p[0], p[1] - 0.05, p[2]], w: 0.021 }, { p: [p[0], p[1] - 0.015, p[2]], w: 0.018, l: 1.2 }], c, { emissive: c, ei: 0.7, rough: 0.2 }, { seg: 6 }), at(k.cyl(0.011, 0.013, 0.022, '#b08850', {}, 6), p[0], p[1] - 0.002, p[2]));
    });
  }
  if (ex.has('libro')) {
    const b = group(at(k.box(0.11, 0.15, 0.05, mix(s.second, '#7a2430', 0.5)), 0, 0, 0), at(k.box(0.1, 0.138, 0.036, '#e8dcc0'), 0.012, 0, 0), at(k.box(0.115, 0.022, 0.056, s.trim, METAL), 0, 0.035, 0), at(k.box(0.115, 0.022, 0.056, s.trim, METAL), 0, -0.035, 0));
    body.add(at(b, tw + 0.035, Y(-0.05), 0.02, 0, Math.PI / 2 - 0.2, 0.1));
  }
  if (ex.has('catene')) {
    // catena di traverso: anelli veri, uno dentro l'altro
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const p = on(-tw * 0.82 + t * tw * 1.64, Y(0.39) - t * 0.3 - Math.sin(t * Math.PI) * 0.05, 0.034);
      body.add(at(k.mesh(new THREE.TorusGeometry(0.019, 0.0065, 4, 7), '#8a90a0', METAL), p[0], p[1], p[2], i % 2 ? 1.1 : 0, 0, -0.75));
    }
  }
  if (ex.has('rune')) {
    const c = s.glow ?? s.trim;
    const m = { emissive: c, ei: 1.6 };
    // runa grande incisa sul petto e tre segni minori
    line([[-0.05, Y(0.37)], [0, Y(0.29)], [0.05, Y(0.37)]], 0.02, 0.036, c, m);
    body.add(k.geo(ribbon([[0, Y(0.38)], [0, Y(0.2)]], 0.02, zOf(0), 0.034, c, 0.6, 0.6), m));
    for (const x of [-1, 1]) mark([[x * 0.075, Y(0.27)], [x * 0.09, Y(0.245)], [x * 0.075, Y(0.22)], [x * 0.06, Y(0.245)]], 0.034, c, m);
  }
  if (ex.has('borsa')) {
    body.add(strap(tw * 0.78, Y(0.42), -tw * 0.92, Y(0.02), 0.038, '#241c1a', 0.04), strap(tw * 0.78, Y(0.42), -tw * 0.92, Y(0.02), 0.038, '#241c1a', 0.03, -1));
    for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.18; body.add(at(k.sph(0.011, '#e0e4ec', METAL, 5), ...on(tw * (0.78 - 1.7 * t), Y(0.42 - 0.4 * t), 0.046))); }
    const bag = group(k.loft([{ p: [0, -0.085, 0], w: 0.07, d: 0.032, n: 3, l: 0.75 }, { p: [0, -0.02, 0], w: 0.088, d: 0.045, n: 3 }, { p: [0, 0.05, 0], w: 0.08, d: 0.036, n: 3, l: 1.15 }], '#352a28', undefined, { seg: 8 }));
    bag.add(k.loft([{ p: [0, -0.02, 0.006], w: 0.076, d: 0.046, n: 3 }, { p: [0, 0.055, 0.002], w: 0.084, d: 0.042, n: 3, l: 1.3 }], '#4a3a36', undefined, { seg: 8 }), at(k.box(0.03, 0.028, 0.014, '#e0e4ec', METAL), 0, -0.018, 0.052));
    body.add(at(bag, -tw - 0.045, Y(-0.02), 0.03, 0, -Math.PI / 2 + 0.35, 0));
  }
  if (ex.has('faretra')) {
    const q = group(k.loft([{ p: [0, -0.2, 0], w: 0.044, l: 0.7 }, { p: [0, 0, 0], w: 0.056 }, { p: [0, 0.18, 0], w: 0.068, l: 1.15 }], mix(LEATHER, '#a0703c', 0.3), undefined, { seg: 8 }));
    q.add(k.loft([{ p: [0, 0.15, 0], w: 0.072 }, { p: [0, 0.19, 0], w: 0.076, l: 1.2 }], s.trim, METAL, { seg: 8, b: 0.001 }), k.loft([{ p: [0, -0.11, 0], w: 0.056 }, { p: [0, -0.08, 0], w: 0.058 }], s.trim, METAL, { seg: 8, a: 0.001, b: 0.001 }));
    const fc = s.glow ?? '#e8e0cc';
    for (const [x, z, h] of [[-0.03, 0.012, 0.31], [0.026, -0.016, 0.29], [0.004, 0.032, 0.34], [0.03, 0.03, 0.27]]) {
      q.add(at(k.box(0.012, 0.2, 0.012, '#8a6a44'), x, h - 0.08, z));
      for (let i = 0; i < 3; i++) q.add(at(k.box(0.004, 0.09, 0.03, i ? fc : mix(s.trim, '#c03030', 0.4)), x + Math.sin(i * 2.1) * 0.012, h, z + Math.cos(i * 2.1) * 0.012, 0, i * 2.1, 0));
    }
    body.add(at(q, 0.07, Y(0.27), -0.235, -0.1, 0, -0.5));
  }

  // ── braccia: spalla, gomito e avambraccio in un volume, polsino e mano ──
  const shoulderY = Y(0.41);
  const sleeve = main;
  const fore = puffy ? main : chest === 'grembiule' || chest === 'pelli' ? s.skin : shade(second, 1.05);
  const metalHand = armored && chest !== 'grembiule' && !readable;
  const arm = (side: number) => {
    const g = new THREE.Group();
    const f = big ? 1.16 : puffy ? 1.2 : lady ? 0.88 : 1;
    const o = side * 0.012;
    g.add(k.loft([
      { p: [0, -0.355, 0.006], w: 0.044 * f, d: 0.048 * f, c: fore, l: 0.86 },
      { p: [o * 0.6, -0.3, 0.004], w: 0.058 * f, d: 0.062 * f, c: fore },
      { p: [o, -0.225, -0.006], w: 0.052 * f, d: 0.056 * f, c: fore, l: 1.05 },
      { p: [o, -0.215, -0.006], w: 0.062 * f, d: 0.066 * f, l: 0.72 },
      { p: [o, -0.14, -0.002], w: 0.066 * f, d: 0.07 * f, l: 0.95 },
      { p: [0, -0.05, 0], w: 0.078 * f, d: 0.084 * f, l: 1.08 },
      { p: [-side * 0.012, 0.012, 0], w: 0.068 * f, d: 0.076 * f, l: 1.18 },
    ], sleeve, undefined, { seg: 9, b: 0.03 }));
    // risvolto della manica al gomito
    g.add(k.loft([{ p: [o, -0.232, -0.006], w: 0.067 * f, d: 0.071 * f, l: 0.85 }, { p: [o, -0.2, -0.006], w: 0.072 * f, d: 0.076 * f, l: 1.15 }], puffy ? shade(main, 0.75) : s.trim, armored ? METAL : undefined, { seg: 9, a: 0.001, b: 0.001 }));
    if (puffy) g.add(k.loft([{ p: [0, -0.362, 0.006], w: 0.05 * f }, { p: [0, -0.325, 0.006], w: 0.056 * f, l: 1.1 }], shade(main, 0.7), undefined, { seg: 9, a: 0.001, b: 0.001 }));
    else {
      // bracciale (di ferro o di cuoio) che si allarga verso il gomito
      const c = metalHand ? IRON : LEATHER;
      g.add(k.loft([{ p: [0, -0.352, 0.006], w: 0.053 * f, d: 0.057 * f, l: 0.8 }, { p: [o * 0.5, -0.3, 0.005], w: 0.066 * f, d: 0.07 * f }, { p: [o * 0.8, -0.265, 0], w: 0.07 * f, d: 0.074 * f, l: 1.25 }], c, metalHand ? METAL : undefined, { seg: 8, a: 0.001, b: 0.001 }));
      g.add(at(k.sph(0.013, s.trim, METAL, 5), side * 0.066 * f, -0.3, 0.012));
    }
    g.add(hand(k, side, -0.35, metalHand ? mix(IRON, '#ffffff', 0.08) : s.skin, metalHand ? METAL : undefined, big ? 1.14 : 1));
    // unghie smaltate di rosso
    if (hatKind === 'parka') for (let i = 0; i < 3; i++) g.add(at(k.sph(0.0125, '#d01c30', { rough: 0.3 }, 5), (i - 1) * 0.031, -0.424, 0.066));
    if (ex.has('spallacci')) {
      // spallaccio a lame: la cupola e due lamine che scendono sul braccio
      const p = new THREE.Group();
      at(p, side * 0.012, 0.005, 0, 0, 0, -side * 0.34);
      p.add(k.loft([{ p: [0, -0.105, 0], w: 0.098, d: 0.108, l: 0.62 }, { p: [0, -0.05, 0], w: 0.112, d: 0.122, l: 0.86 }], shade(s.trim, 0.72), METAL, { seg: 9, a: 0.001, b: 0.001 }));
      p.add(k.loft([{ p: [0, -0.052, 0], w: 0.122, d: 0.132, l: 0.8 }, { p: [0, -0.015, 0], w: 0.128, d: 0.138, l: 1 }, { p: [0, 0.035, 0], w: 0.108, d: 0.118, l: 1.12 }, { p: [0, 0.072, 0], w: 0.062, d: 0.072, l: 1.3 }], s.trim, METAL, { seg: 9, a: 0.001, b: 0.02 }));
      p.add(k.loft([{ p: [0, -0.06, 0], w: 0.129, d: 0.139 }, { p: [0, -0.04, 0], w: 0.132, d: 0.142 }], mix(s.trim, '#ffffff', 0.35), METAL, { seg: 9, a: 0.001, b: 0.001 }));
      g.add(p);
    }
    if (ex.has('spine')) for (const z of [-0.055, 0.0, 0.055]) {
      const h = z === 0 ? 0.2 : 0.14;
      g.add(k.loft([{ p: [side * 0.045, 0.04, z], w: 0.034, l: 0.75 }, { p: [side * (0.06 + h * 0.3), 0.04 + h * 0.55, z * 1.3], w: 0.022 }, { p: [side * (0.06 + h * 0.35), 0.04 + h, z * 1.5], w: 0.004, l: 1.2 }], BONE, undefined, { seg: 5 }));
    }
    return at(g, side * (tw + 0.06), shoulderY, 0);
  };
  const armR = arm(1);
  const armL = arm(-1);
  const w = parts.weapon(k, s);
  // le armi sono costruite con la lama verso -y: ruotandole di -75° la lama punta in avanti
  at(w.main, 0, -0.38, 0.05, -Math.PI / 2.4, 0, 0);
  armR.add(w.main);
  const tip = new THREE.Vector3(0, -0.8, 0);
  {
    // il punto dell'arma più lontano dalla spalla: la sua scia disegna il fendente
    w.main.updateMatrixWorld(true);
    let best = -1;
    const v = new THREE.Vector3();
    w.main.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.parent === w.runes) return;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        const d = v.length();
        if (d > best) (best = d), tip.copy(v);
      }
    });
  }
  let asta: Rig['asta'];
  if (w.asta) {
    // bastoni, lance, falci: l'arma gira sul polso (vedi tieniAsta), quindi resta un pezzo a sé.
    // Servono il calcio (la fine senza testa) e la punta nelle sue coordinate
    w.main.userData.unito = true;
    const inv = w.main.matrixWorld.clone().invert();
    const punta = tip.clone().applyMatrix4(inv);
    let calcio = 0;
    const v = new THREE.Vector3();
    w.main.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.parent === w.runes) return;
      const pos = m.geometry.attributes.position;
      const q = inv.clone().multiply(m.matrixWorld);
      for (let i = 0; i < pos.count; i++) calcio = Math.max(calcio, v.fromBufferAttribute(pos, i).applyMatrix4(q).y);
    });
    asta = { o: w.main, calcio, punta, spalla: shoulderY, su: 1, tot: -2.9 };
  }
  if (w.off) {
    w.off.rotation.x = w.offPose;
    w.off.position.y = -0.38;
    armL.add(w.off);
  }
  body.add(armL, armR);

  if (ex.has('candele')) {
    // candele accese sulla spalla, con la cera che cola
    for (const [x, hh] of [[-0.045, 0.12], [0.03, 0.08], [-0.005, 0.055]]) {
      armL.add(k.loft([{ p: [x, 0.0, x * 0.4], w: 0.032, l: 0.85 }, { p: [x, 0.035, x * 0.4], w: 0.021 }, { p: [x, 0.02 + hh, x * 0.4], w: 0.019, l: 1.1 }], '#efe6cc', undefined, { seg: 6, b: 0.002 }));
      armL.add(k.loft([{ p: [x, 0.03 + hh, x * 0.4], w: 0.008 }, { p: [x, 0.048 + hh, x * 0.4], w: 0.014 }, { p: [x, 0.085 + hh, x * 0.4], w: 0.002 }], '#ffcc55', { emissive: '#ffaa22', ei: 1.8 }, { seg: 5 }));
    }
  }

  // ── testa ──
  const face = new Set<string>(def.face ?? []);
  if (ex.has('barba')) face.delete('barbetta');
  if (!readable && DOLCI.has(def.id)) face.add('dolce');
  const look = def.look ?? LOOKS[def.id] ?? { hair: 'corti' as HairStyle, color: shade(s.second, 0.7), iris: '#4a3020' };
  const head = new THREE.Group();
  at(head, 0, TOP + headR * 0.86, 0);
  // collo: si apre verso le spalle e in alto resta nell'ombra del mento
  head.add(k.loft([{ p: [0, -headR * 1.2, -0.022], w: 0.098, d: 0.08, l: 0.86 }, { p: [0, -headR * 1.04, -0.018], w: 0.08, d: 0.074, l: 0.84 }, { p: [0, -headR * 0.9, -0.012], w: 0.074, d: 0.072, l: 0.7 }, { p: [0, -headR * 0.62, -0.004], w: 0.076, d: 0.074, l: 0.62 }], s.skin, { liscio: true }, { seg: 12 }));
  const masked = ex.has('maschera');
  const viso = faceOf(k, head, { id: readable ? s.name : def.id, R: headR, skin: s, hairC: look.color, iris: look.iris, face, masked, readable, hoops: look.hair === 'boccoli', soft: tiny && !face.has('trucco') && !face.has('rughe') && !face.has('baffi') });
  if (masked) {
    // maschera di stoffa che fascia naso e mento seguendo il viso, col bordo chiaro e il nodo dietro
    head.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 3.7; const y = -0.9 + v * (0.74 + Math.cos(a) * 0.05); return onHead(headR, a, y, 0.055 + Math.max(0, Math.cos(a)) * 0.05 * Math.sin(v * Math.PI) + Math.pow(Math.max(0, Math.cos(a)), 4) * 0.13 * Math.max(0, 1 - Math.abs(v - 0.12) * 2.2)); }, 16, 6, 0.03 * headR, second, (u, v) => (v > 0.99 ? 1.9 : 0.72 + v * 0.45) * (Math.abs(u - 0.5) < 0.04 ? 1.12 : 1))));
  }
  const helm = worn.get('elmo');
  // l'elmo chiuso copre tutto il viso: la barba non spunta
  if (ex.has('barba') && !(hatKind === 'elmo-chiuso' && !helm)) beard(k, head, headR, look.color);
  const crown = !!helm && helm.id.startsWith('corona');
  const closedIn = ['cappuccio', 'velo', 'pelle-lupo'].includes(hatKind);
  const softHelm = !!helm && !crown && /cappuccio/.test(helm.id);
  const mode = helm ? (crown || helm.id === 'berretto-nebbie' ? 'cappello' : softHelm ? 'coperta' : 'fascia') : closedIn ? 'coperta' : hatKind === 'elmo' ? 'fascia' : ['cappello-mago', 'cilindro', 'cuoco', 'corona'].includes(hatKind) ? 'cappello' : 'libera';
  const closed = hatKind === 'elmo-chiuso' && !helm;
  const style: HairStyle = hatKind === 'chignon' ? 'chignon' : look.hair;
  if (!closed) hairOf(k, head, sway, headR, style, look.color, s.trim, mode);
  // la coda e i capelli lunghi restano fuori anche con la bandana
  if (mode === 'fascia' && (style === 'coda' || style === 'lunghi')) tailUnder(k, head, sway, headR, style, look.color, s.trim);
  const ht = helm ? null : hat(k, hatKind, s, headR, sway, { c: new THREE.Vector3(0, headR * 0.12, -headR * 0.06), R: headR * 1.12 });
  if (ht) head.add(ht);
  // il viso guarda un po' in su: dall'alto, com'è inquadrato il gioco, occhi e bocca si leggono
  head.rotation.x = -0.29;
  body.add(head);

  if (ex.has('pelliccia')) {
    // collo di pelliccia: una stola folta che gira sulle spalle, a ciuffi chiari e scuri
    const fur = mix(second, '#b8a080', 0.5);
    body.add(k.loft([{ p: [0, Y(0.33), 0], w: tw * 1.12, d: 0.185, f: 0.07, l: 0.62 }, { p: [0, Y(0.37), 0], w: tw * 1.2, d: 0.2, f: 0.09, l: 0.85 }, { p: [0, Y(0.43), 0], w: tw * 0.98, d: 0.18, f: 0.08, l: 1.05 }, { p: [0, Y(0.475), -0.005], w: tw * 0.6, d: 0.13, f: 0.06, l: 1.25 }], fur, undefined, { seg: 26, folds: 13, a: 0.001, b: 0.001 }));
  }
  let wings: THREE.Object3D[] | undefined;
  if (ex.has('mantello')) {
    // mantello: una stoffa sola che parte dalle spalle, si apre con le pieghe e finisce a brandelli
    const cape = new THREE.Group();
    const len = Math.min(0.8, Y(0.42) - 0.09);
    cape.add(k.geo(sheet((u, v) => {
      const a = (0.5 - u) * 2;
      const w = tw * (1.0 + (1 - v) * 0.62);
      const rag = v < 0.01 ? [0, 0.07, 0.015, 0.09, 0.0, 0.06, 0.02, 0.08, 0.01][Math.round(u * 8)] : 0;
      return [a * w, -(1 - v) * len + rag, -Math.cos(a * 1.35) * (0.02 + (1 - v) * 0.07) + a * a * 0.05 * v - Math.cos(u * Math.PI * 8) * 0.022 * (1 - v * 0.6)];
    }, 8, 6, 0.018, second, (u, v) => (v > 0.97 ? s.trim : (0.7 + v * 0.42) * (Math.cos(u * Math.PI * 8) > 0 ? 1.14 : 0.86)))));
    at(cape, 0, Y(0.42), -0.135 - (big ? 0.03 : 0), 0.1, 0, 0);
    body.add(cape);
    sway.push(cape);
    // il mantello poggia sulle spalle e si chiude davanti col fermaglio
    if (!ex.has('pelliccia')) body.add(k.loft([{ p: [0, Y(0.36), -0.012], w: tw * 1.08, d: 0.16, l: 0.8 }, { p: [0, Y(0.41), -0.012], w: tw * 1.04, d: 0.155 }, { p: [0, Y(0.455), -0.01], w: tw * 0.72, d: 0.125, l: 1.18 }], second, undefined, { seg: 14, a: 0.001, b: 0.001 }));
    const p: V3 = [0, Y(0.4), 0.152];
    body.add(k.loft([{ p, w: 0.036 }, { p: [p[0], p[1], p[2] + 0.018], w: 0.03, l: 1.25 }], s.trim, { ...METAL, ...glowOf(s, 0.8) }, { seg: 8 }));
  }
  if (ex.has('ali-ossa')) {
    // ali strappate: dita d'osso e membrana tesa tra l'una e l'altra
    const c = s.glow ?? s.trim;
    const wing = (side: number) => {
      const g = new THREE.Group();
      const tips: V3[] = [[0.34, 0.36, -0.1], [0.44, 0.08, -0.13], [0.34, -0.2, -0.1]];
      for (const t of tips) g.add(k.loft(curve([[0, 0, 0], [side * t[0] * 0.5, t[1] * 0.5 + 0.07, t[2] * 0.4], [side * t[0], t[1], t[2]]], 4).map((p, i) => ({ p, w: 0.016 - i * 0.003 })), BONE, undefined, { seg: 5 }));
      const geo = new THREE.BufferGeometry();
      const v: number[] = [];
      for (let i = 0; i < 2; i++) { const a = tips[i], b = tips[i + 1]; const m: V3 = [(a[0] + b[0]) * 0.38, (a[1] + b[1]) * 0.42, (a[2] + b[2]) * 0.4]; for (const q of [[0, 0, 0], a, m, [0, 0, 0], m, b]) v.push(side * q[0], q[1], q[2]); }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.6, emissive: new THREE.Color(c), emissiveIntensity: 0.6, flatShading: true })));
      return at(g, side * 0.07, Y(0.36), -0.15);
    };
    wings = [wing(-1), wing(1)];
    body.add(...wings);
  }
  if (s.glow) {
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 24), new THREE.MeshBasicMaterial({ color: s.glow, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    root.add(aura);
  }
  if (worn.size) dressGear(k, worn, { head, body, armL, armR, legL, legR, R: headR, legH, tw, P, Y, sway, big, on });

  body.scale.setScalar(sc);
  const pulse = k.mats.filter((m) => m.emissiveIntensity >= 1.5 && m.emissive.getHex() !== 0);
  return { root, body, legL, legR, armL, armR, head, wings, sway, spin: w.runes ? [w.runes] : undefined, pulse, mats: k.mats, height: (legH + torsoH + headR * 2) * sc, hover: 0, kind: 'umano', tip, asta, viso: closed ? undefined : viso };
}

function tailUnder(k: Kit, head: THREE.Group, sway: THREE.Object3D[], R: number, style: HairStyle, c: string, trim: string) {
  const tail = new THREE.Group();
  at(tail, 0, R * 0.05, -R * 1.02);
  const long = style === 'lunghi';
  const pts = curve([[0, 0.05 * R, 0.1 * R], [0, -0.3 * R, -0.35 * R], [0, -1.1 * R, -0.4 * R], [0, -1.7 * R, -0.3 * R]], 6);
  tail.add(k.loft(pts.map((p, i) => ({ p, w: [0.4, 0.5, 0.52, 0.46, 0.38, 0.26, 0.05][i] * R * (long ? 1.25 : 0.85), d: [0.25, 0.3, 0.3, 0.28, 0.24, 0.18, 0.05][i] * R, l: 1.1 - i * 0.06 })), c, undefined, { seg: 8 }));
  if (!long) tail.add(k.loft([{ p: [0, -0.22 * R, -0.28 * R], w: 0.44 * R, d: 0.32 * R }, { p: [0, -0.34 * R, -0.37 * R], w: 0.44 * R, d: 0.32 * R }], trim, undefined, { seg: 8 }));
  head.add(tail);
  sway.push(tail);
}

/** Teschietto: cranio, zigomi, orbite e denti. `r` è il raggio del cranio. */
export function skull(k: Kit, r: number, glow?: string, c = BONE) {
  const g = new THREE.Group();
  g.add(k.loft([{ p: [0, -0.95 * r, 0.22 * r], w: 0.42 * r, d: 0.42 * r, l: 0.78 }, { p: [0, -0.5 * r, 0.14 * r], w: 0.6 * r, d: 0.66 * r, l: 0.9 }, { p: [0, -0.1 * r, 0.05 * r], w: 0.92 * r, d: 0.92 * r }, { p: [0, 0.35 * r, -0.04 * r], w: 0.96 * r, d: 1.0 * r, l: 1.05 }, { p: [0, 0.78 * r, -0.08 * r], w: 0.6 * r, d: 0.66 * r, l: 1.12 }], c, undefined, { seg: 10 }));
  const z = (x: number, y: number) => 0.95 * r - (x * x + y * y * 0.4) * 0.5 / r;
  const m = glow ? { emissive: glow, ei: 1.5 } : undefined;
  for (const x of [-1, 1]) {
    g.add(k.geo(decal(oval(x * 0.38 * r, 0.02 * r, 0.27 * r, 0.25 * r, 2.3, 8), z, 0.05 * r, '#1a1010')));
    if (m) g.add(k.geo(decal(oval(x * 0.38 * r, 0.02 * r, 0.12 * r, 0.11 * r, 2, 6), z, 0.1 * r, glow!), m));
  }
  g.add(k.geo(decal([[0, -0.2 * r], [0.12 * r, -0.42 * r], [-0.12 * r, -0.42 * r]], z, 0.05 * r, '#1a1010')));
  for (let i = 0; i < 4; i++) g.add(at(k.box(0.13 * r, 0.24 * r, 0.1 * r, shade(c, 1.1)), (i - 1.5) * 0.18 * r, -0.86 * r, 0.62 * r));
  return g;
}

// ───────────────────────── armature indossate ─────────────────────────

interface GearCtx {
  head: THREE.Object3D;
  body: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  R: number;
  legH: number;
  tw: number;
  P: Profile;
  Y: (t: number) => number;
  sway: THREE.Object3D[];
  big: boolean;
  on: (x: number, y: number, l?: number, f?: number) => V3;
}

/**
 * Armature e accessori addosso: ogni pezzo è un guscio costruito sul profilo della sua parte
 * (testa, busto, braccia, gambe) e si muove con lei. I più rari hanno il bordo che brilla.
 */
function dressGear(k: Kit, worn: Map<string, GearDef>, d: GearCtx) {
  const rare = (g: GearDef) => g.rarity === 'epica' || g.rarity === 'leggendaria';
  const soft = (g: GearDef) => /cuoio|cappuccio|giubba|manto|stivali-palude|stivali-sabbia|stivali-radura|contrabbandiere|arciere|ranger|spettro/.test(g.id);
  const mainOf = (g: GearDef) => (soft(g) ? { rough: 0.85 } : METAL);
  const trimOf = (g: GearDef) => (rare(g) ? { ...METAL, emissive: g.trim, ei: g.rarity === 'leggendaria' ? 1.2 : 0.7 } : METAL);
  const { R, P, Y, on, tw } = d;
  const elmo = worn.get('elmo');
  if (elmo) {
    const s: Skin = { id: 'elmo', name: '', rarity: elmo.rarity, main: elmo.color, second: rare(elmo) ? elmo.trim : shade(elmo.color, 0.7), trim: elmo.color, skin: elmo.color };
    const sh = { c: new THREE.Vector3(), R };
    if (elmo.id === 'berretto-nebbie') d.head.add(at(berretto(k, R, 1.13, 0.55), 0, 0.12 * R, -0.04 * R, -0.3, 0, 0)); // calcato all'indietro: dall'alto il viso resta scoperto
    else if (elmo.id.startsWith('corona')) {
      const h = hat(k, 'corona', { ...s, trim: elmo.color, glow: undefined }, R, d.sway, sh)!;
      h.add(at(k.mesh(new THREE.OctahedronGeometry(0.2 * R), elmo.trim, { emissive: elmo.trim, ei: 1.3 }), 0, 0.84 * R, 0.96 * R));
      d.head.add(h);
    } else if (soft(elmo)) d.head.add(hat(k, 'cappuccio', { ...s, trim: elmo.trim }, R, d.sway, sh)!);
    else {
      const h = hat(k, 'elmo', { ...s, trim: elmo.color, second: elmo.trim }, R, d.sway, sh)!;
      // i pezzi rari hanno le alette ai lati e il cerchio acceso
      h.add(k.loft([{ p: [0, 0.32 * R, -0.03 * R], w: 1.22 * R, d: 1.2 * R }, { p: [0, 0.39 * R, -0.03 * R], w: 1.2 * R, d: 1.18 * R }], elmo.trim, trimOf(elmo), { seg: 14, a: 0.001, b: 0.001 }));
      if (rare(elmo)) for (const x of [-1, 1]) h.add(k.geo(sheet((u, v) => [x * (1.12 + v * 0.34) * R, (0.35 + v * 0.75 + (u - 0.5) * 0.3 * (1 - v)) * R, (0.1 - (x > 0 ? u : 1 - u) * 0.5 * (1 - v * 0.6) - v * 0.45) * R], 3, 3, 0.06 * R, elmo.trim, (_u, v) => 0.75 + v * 0.45), trimOf(elmo)));
      d.head.add(h);
    }
  }
  const arm = worn.get('armatura');
  if (arm) {
    const m = mainOf(arm);
    const L = 0.034;
    const felpa = arm.id === 'felpa-tramonto';
    if (felpa) {
      // la felpa di Avrà Aura: elastico in vita, tascone, lo stemma sul petto, lacci e cappuccio
      const st1 = { a: 0.001, b: 0.001 };
      d.body.add(k.geo(wrap(P, [Y(-0.03), Y(0.0), Y(0.05), Y(0.14), Y(0.28), Y(0.38), Y(0.44)], L, FELPA, { tone: (_y, i) => ({ l: [0.7, 0.95, 1.04, 0.98, 1.05, 1.14, 1.18][i], f: i < 3 ? 0.02 : 0 }), folds: 7, seg: 18, ...st1 })));
      d.body.add(k.geo(wrap(P, [Y(-0.09), Y(-0.055), Y(-0.02)], L - 0.008, FELPA_S, { tone: (_y, i) => ({ l: [0.8, 1.05, 1.15][i], f: 0.018 }), folds: 12, seg: 24, ...st1 })));
      d.body.add(k.geo(sheet((u, v) => on((u - 0.5) * 2 * tw * (0.6 - v * 0.2), Y(0.0) + v * 0.1, L + 0.008), 6, 3, 0.012, FELPA, (_u, v) => 0.78 + v * 0.3)));
      d.body.add(...stemma(k, (x, y) => on(x, y, L)[2], Y(0.245), tw * 0.36, 0.006));
      d.body.add(...lacci(k, (x, y, l) => on(x, y, L + l), tw * 0.2, Y(0.41), Y(0.33), 0.007, 0.012));
      d.body.add(...cappuccioGiuFelpa(k, [[0.02, Y(0.4), 0.17], [tw * 0.42, Y(0.43), 0.14], [tw * 0.7, Y(0.47), 0.03], [tw * 0.62, Y(0.5), -0.1], [0, Y(0.505), -0.17]], 0.036, { y: Y(0.46), z: -0.19, w: tw * 0.6 }));
    } else if (soft(arm)) {
      // giubba o manto: lembi incrociati, orlo che scende sui fianchi, fascia e mantella sulla schiena
      d.body.add(k.geo(wrap(P, [Y(-0.1), Y(-0.04), Y(0.04), Y(0.13), Y(0.28), Y(0.39), Y(0.44)], L, arm.color, { tone: (_y, i) => ({ l: [0.6, 0.72, 0.84, 0.92, 1.06, 1.16, 1.2][i], f: i < 2 ? 0.03 : 0 }), folds: 7, seg: 16 }), m));
      const st = (x0: number, y0: number, x1: number, y1: number, w: number, c: string, l: number, mm: MatOpt) => d.body.add(k.geo(sheet((u, v) => { const n = Math.hypot(x1 - x0, y1 - y0); const nx = (y1 - y0) / n, ny = -(x1 - x0) / n, o = (u - 0.5) * w; return on(x0 + (x1 - x0) * v + nx * o, y0 + (y1 - y0) * v + ny * o, l); }, 1, 6, 0.012, c), mm));
      st(tw * 0.62, Y(0.43), -tw * 0.5, Y(0.08), 0.05, arm.trim, L + 0.008, trimOf(arm));
      st(-tw * 0.62, Y(0.43), tw * 0.1, Y(0.24), 0.05, arm.trim, L + 0.014, trimOf(arm));
      d.body.add(k.geo(wrap(P, [Y(0.03), Y(0.06), Y(0.095)], L + 0.012, shade(arm.trim, 0.8), { tone: (_y, i) => ({ l: [0.85, 1.2, 1][i] }), a: 0.001, b: 0.001 }), m));
      const cape = new THREE.Group();
      at(cape, 0, Y(0.42), -0.19 - (d.big ? 0.02 : 0), 0.08, 0, 0);
      cape.add(k.geo(sheet((u, v) => { const a = (0.5 - u) * 2; return [a * tw * (1.05 + (1 - v) * 0.4), -(1 - v) * 0.62 + (v < 0.01 ? Math.abs(a) * 0.05 : 0), -Math.cos(a * 1.3) * (1 - v) * 0.06 + a * a * 0.05 * v - Math.cos(u * Math.PI * 6) * 0.016 * (1 - v)]; }, 6, 5, 0.02, shade(arm.color, 0.9), (_u, v) => (v < 0.05 ? arm.trim : 0.78 + v * 0.35)), m));
      d.body.add(cape);
      d.sway.push(cape);
    } else {
      // corazza: petto e schiena sagomati, spigolo centrale, lame sull'addome e scarselle sui fianchi
      d.body.add(k.geo(wrap(P, [Y(0.14), Y(0.19), Y(0.28), Y(0.37), Y(0.42)], L, arm.color, { tone: (_y, i) => ({ l: [0.68, 0.88, 1.08, 1.2, 1.3][i] }), a: 0.001, b: 0.001 }), m));
      for (let i = 0; i < 3; i++) d.body.add(k.geo(wrap(P, [Y(0.095 - i * 0.055), Y(0.15 - i * 0.055)], L - 0.006 + i * 0.006, shade(arm.color, 0.9 - i * 0.06), { tone: (_y, j) => ({ l: j ? 1.15 : 0.75 }), a: 0.001, b: 0.001 }), m));
      for (const x of [-1, 1]) d.body.add(k.geo(sheet((u, v) => { const p = on((x * 0.55 + (u - 0.5) * 0.7) * tw, Y(-0.02), L + 0.012); return [p[0] * (1 + (1 - v) * 0.12), Y(-0.02) - (1 - v) * 0.13 - (v < 0.1 ? (0.5 - Math.abs(u - 0.5)) * 0.05 : 0), p[2] + (1 - v) * 0.03]; }, 3, 3, 0.016, arm.color, (_u, v) => 0.72 + v * 0.5), m));
      const ridge = [0.16, 0.24, 0.32, 0.4].map((t, i) => { const p = on(0, Y(t), L); return { p: [0, p[1], p[2] - 0.004] as V3, w: [0.02, 0.03, 0.026, 0.014][i], d: 0.018, l: 1.2 }; });
      d.body.add(k.loft(ridge, arm.color, m, { seg: 6 }));
      // bordo del colore della tempra attorno a collo e vita
      d.body.add(k.geo(wrap(P, [Y(0.135), Y(0.16)], L + 0.006, arm.trim, { a: 0.001, b: 0.001 }), trimOf(arm)), k.geo(wrap(P, [Y(0.415), Y(0.438)], L + 0.006, arm.trim, { a: 0.001, b: 0.001 }), trimOf(arm)));
      const g = on(0, Y(0.31), L + 0.018);
      d.body.add(at(k.mesh(new THREE.OctahedronGeometry(0.038), arm.trim, { emissive: arm.trim, ei: rare(arm) ? 1.5 : 0.35 }), ...g));
    }
    for (const [a, side] of [[d.armL, -1], [d.armR, 1]] as const) {
      if (felpa) {
        // maniche morbide coi polsini
        a.add(k.loft([{ p: [0, 0.06, 0], w: 0.084, d: 0.098, l: 1.15 }, { p: [side * 0.012, 0, 0], w: 0.108, d: 0.116, l: 1.08 }, { p: [side * 0.012, -0.12, 0], w: 0.1, d: 0.106 }, { p: [side * 0.01, -0.19, 0], w: 0.104, d: 0.11, l: 1.12 }, { p: [side * 0.01, -0.215, 0], w: 0.092, d: 0.098, l: 0.78 }, { p: [side * 0.01, -0.262, 0], w: 0.092, d: 0.096 }], FELPA, undefined, { seg: 10, a: 0.01, b: 0.001 }), k.loft([{ p: [side * 0.01, -0.258, 0], w: 0.082 }, { p: [side * 0.01, -0.292, 0], w: 0.08, l: 1.2 }], FELPA_S, undefined, { seg: 10, a: 0.001, b: 0.001 }));
        continue;
      }
      const p = new THREE.Group();
      at(p, side * 0.014, 0.008, 0, 0, 0, -side * 0.34);
      p.add(k.loft([{ p: [0, -0.07, 0], w: 0.126, d: 0.134, l: 0.75 }, { p: [0, -0.02, 0], w: 0.138, d: 0.146 }, { p: [0, 0.04, 0], w: 0.116, d: 0.124, l: 1.15 }, { p: [0, 0.082, 0], w: 0.066, d: 0.074, l: 1.3 }], arm.color, m, { seg: 9, a: 0.001, b: 0.02 }));
      p.add(k.loft([{ p: [0, -0.078, 0], w: 0.134, d: 0.142 }, { p: [0, -0.054, 0], w: 0.139, d: 0.147 }], arm.trim, trimOf(arm), { seg: 9, a: 0.001, b: 0.001 }));
      a.add(p);
    }
  }
  const gl = worn.get('guanti');
  if (gl) for (const [a, side] of [[d.armL, -1], [d.armR, 1]] as const) {
    a.add(hand(k, side, -0.35, gl.color, mainOf(gl), d.big ? 1.3 : 1.16));
    const f = d.big ? 1.2 : 1;
    a.add(k.loft([{ p: [0, -0.36, 0.006], w: 0.062 * f, l: 0.8 }, { p: [side * 0.006, -0.3, 0.005], w: 0.079 * f }, { p: [side * 0.01, -0.245, 0], w: 0.088 * f, l: 1.2 }], gl.color, mainOf(gl), { seg: 9, a: 0.001, b: 0.001 }));
    a.add(k.loft([{ p: [side * 0.01, -0.252, 0], w: 0.091 * f }, { p: [side * 0.01, -0.232, 0], w: 0.094 * f }], gl.trim, trimOf(gl), { seg: 9, a: 0.001, b: 0.001 }));
  }
  const st = worn.get('stivali');
  if (st) for (const leg of [d.legL, d.legR]) {
    const g = leg as THREE.Group;
    bootOf(k, g, d.legH, st.color, st.trim, mainOf(st), 0.011, 0.44);
    if (!soft(st)) g.add(k.loft([{ p: [0, -d.legH * 0.52, 0.1], w: 0.034, d: 0.016 }, { p: [0, -d.legH * 0.4, 0.112], w: 0.062, d: 0.03, l: 1.15 }, { p: [0, -d.legH * 0.24, 0.112], w: 0.03, d: 0.014, l: 1.3 }], st.trim, trimOf(st), { seg: 7 }));
  }
  const ring = worn.get('anello');
  if (ring) {
    // anello alla mano dell'arma: la fascetta sulle dita e la gemma accesa
    d.armR.add(at(k.mesh(new THREE.TorusGeometry(0.022, 0.0075, 4, 9), ring.color, METAL), 0, -0.39, 0.062, Math.PI / 2, 0, 0));
    d.armR.add(at(k.mesh(new THREE.OctahedronGeometry(0.02), ring.trim, { emissive: ring.trim, ei: 1.6 }), 0, -0.39, 0.09));
  }
}
export { hat, dressGear, legOf, bootOf, hand };
export type { Shell };
export { loft };
