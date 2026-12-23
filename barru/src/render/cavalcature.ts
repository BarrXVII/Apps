// Le cavalcature: destriero, lupo gigante, cinghiale da sella e cervo della luna. Stessi attrezzi
// delle altre bestie (forme.ts, mostri.ts, il Kit di models.ts), ma con le zampe a due pezzi: lo
// zoccolo segue il terreno (vedi `andatura`), quindi in appoggio resta fermo dove tocca.
// Coordinate: avanti è +z, terra a y = 0. `sella` è il punto dove si siede chi cavalca.
import * as THREE from 'three';
import { Kit, at, compactRig, group, outline, shade, type Rig } from './models';
import { profile, sheet, type V3 } from './forme-corpi';
import { minuto } from './berretto';
import { limb, orecchio, spike, tufts } from './mostri';
import { IRON, METAL, mix } from './umani';
import type { MountId } from '../game/cavalcature';

/** Una zampa: anca (nelle coordinate del busto), pezzo di sopra e pezzo di sotto con le loro lunghezze. */
export interface Zampa {
  hip: THREE.Vector3;
  su: THREE.Object3D;
  giu: THREE.Object3D;
  a: number;
  b: number;
  /** +1: il ginocchio va avanti (davanti); -1: il garretto va indietro (dietro) */
  piega: 1 | -1;
  /** 0 = destra dietro… indice nella tabella delle andature: DS, DD, AS, AD */
  i: number;
}

export interface MountRig {
  id: MountId;
  root: THREE.Group;
  /** busto: beccheggia, rolla e sobbalza; dentro ci sono collo, coda e sella */
  body: THREE.Group;
  collo: THREE.Object3D;
  testa: THREE.Object3D;
  /** ciocche della criniera, pellicce e frange che arrivano in ritardo */
  criniera: THREE.Object3D[];
  coda: THREE.Object3D[];
  zampe: Zampa[];
  sella: THREE.Vector3;
  /** i due anelli del morso, nelle coordinate della testa */
  morso: [THREE.Vector3, THREE.Vector3];
  /** quanto è larga la schiena dove si siede chi cavalca (le gambe si aprono di conseguenza) */
  larga: number;
  /** altezza del centro del busto a riposo: attorno a questo punto beccheggia */
  perno: number;
  altezza: number;
  /** pesantezza dell'andatura: ampiezza del beccheggio e del rimbalzo */
  peso: number;
  mats: THREE.MeshStandardMaterial[];
  /** lucciole attorno (cervo): girano piano */
  faville: THREE.Object3D | null;
}

const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
type Riga = readonly [z: number, y: number, w: number, d: number, l?: number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Superficie del busto: `sul(angolo, z, rilievo)`; angolo 0 = in cima alla schiena, ±π/2 = fianchi. */
function pelle(rows: readonly Riga[]) {
  const P = profile(rows.map(([z, y, w, d]) => ({ y: z, w, d, z: y })));
  return (a: number, z: number, l = 0): V3 => {
    const q = P.at(z);
    return [Math.sin(a) * (q.w + l), q.z + Math.cos(a) * (q.d + l), z];
  };
}

/** Fascia che gira attorno al busto (sottopancia): da un'altezza all'altra della schiena. */
function sottopancia(k: Kit, sul: ReturnType<typeof pelle>, z: number, w: number, c: string, l = 0.014) {
  return k.geo(sheet((u, v) => sul(Math.PI * 2 * (0.5 - u), z + (v - 0.5) * w, l), 20, 1, 0.012, c, (_u, v) => 0.82 + v * 0.3));
}

/** Sottosella: un panno che scende sui fianchi, con l'orlo d'altro colore. */
function panno(k: Kit, sul: ReturnType<typeof pelle>, z0: number, z1: number, a: number, c: string, orlo: string, l = 0.02, punta = 0) {
  const U = [0, 0.07, 0.2, 0.35, 0.5, 0.65, 0.8, 0.93, 1];
  const V = [0, 0.09, 0.35, 0.65, 0.91, 1];
  return k.geo(sheet((p, q) => {
    const u = U[Math.round(p * (U.length - 1))];
    const v = V[Math.round(q * (V.length - 1))];
    const s = (u - 0.5) * 2;
    // gli angoli in basso si allungano: il panno finisce a punta verso dietro
    const giu = Math.abs(s) > 0.8 ? punta * (1 - v) : 0;
    return sul(-s * (a + giu), z0 + (z1 - z0) * v, l + (Math.abs(s) > 0.9 ? 0.012 : 0));
  }, U.length - 1, V.length - 1, 0.016, c, (p, q) => {
    const i = Math.round(p * (U.length - 1));
    const j = Math.round(q * (V.length - 1));
    return i <= 0 || i >= U.length - 1 || j <= 0 || j >= V.length - 1 ? orlo : 0.86 + (1 - Math.abs(p - 0.5) * 2) * 0.24;
  }));
}

/** Sella: seduta incavata, pomo davanti, paletta dietro, staffe appese ai fianchi. */
function sellaDi(k: Kit, body: THREE.Object3D, sul: ReturnType<typeof pelle>, y: number, z: number, w: number, cuoio: string, bordo: string, piede: V3) {
  body.add(k.loft([
    { p: [0, y + 0.035, z - 0.2], w: w * 0.72, d: 0.05, l: 0.8 },
    { p: [0, y + 0.02, z - 0.13], w: w * 0.92, d: 0.062, l: 0.95 },
    { p: [0, y - 0.005, z], w: w * 0.8, d: 0.05, l: 1.05 },
    { p: [0, y + 0.01, z + 0.12], w: w * 0.62, d: 0.055, l: 1.1 },
    { p: [0, y + 0.03, z + 0.18], w: w * 0.4, d: 0.05, l: 1 },
  ], cuoio, undefined, { seg: 10 }));
  // paletta rialzata e pomo
  body.add(k.geo(sheet((u, v) => { const s = (u - 0.5) * 2; return [-s * w * (0.95 - v * 0.12), y + 0.03 + v * 0.13 * (1 - s * s * 0.35), z - 0.19 - v * 0.05 + s * s * 0.05]; }, 6, 2, 0.035, cuoio, (_u, v) => (v === 1 ? bordo : 0.85 + v * 0.3))));
  body.add(k.loft([{ p: [0, y + 0.04, z + 0.17], w: 0.04, l: 0.9 }, { p: [0, y + 0.11, z + 0.19], w: 0.028 }, { p: [0, y + 0.14, z + 0.195], w: 0.045, l: 1.2 }], bordo, undefined, { seg: 7 }));
  for (const s of [-1, 1]) {
    // quartiere di cuoio sul fianco, cinghia e staffa di ferro
    body.add(k.geo(sheet((u, v) => { const zz = z - 0.12 + (s > 0 ? 1 - u : u) * 0.25; return sul(s * (1.0 + (1 - v) * 0.62), zz, 0.04 + v * 0.02); }, 3, 3, 0.02, cuoio, (_u, v) => (v === 0 ? 0.72 : 0.9 + v * 0.18))));
    // la staffa sta dove arriva il piede di chi cavalca
    const p = sul(s * 0.92, z + 0.05, 0.075);
    const x = s * piede[0], yp = piede[1], zp = piede[2];
    body.add(limb(k, [p, [mixN(p[0], x, 0.75), mixN(p[1], yp + 0.1, 0.5), mixN(p[2], zp, 0.6)], [x, yp + 0.1, zp]], [0.016], shade(cuoio, 0.75), { seg: 4, n: 4 }));
    body.add(at(k.mesh(new THREE.TorusGeometry(0.056, 0.012, 5, 10), '#b9bcc8', METAL), x, yp + 0.045, zp, 0, 0, 0));
    body.add(at(k.box(0.11, 0.016, 0.075, '#8a8e9c', METAL), x, yp - 0.008, zp));
  }
}

interface ZampaDef {
  x: number;
  z: number;
  /** altezza dell'anca */
  y: number;
  a: number;
  b: number;
  /** spessori: cima, muscolo, ginocchio, stinco, nodello */
  w: readonly [number, number, number, number, number];
  c: string;
  basso?: string;
  /** calza chiara */
  calza?: string;
  /** zoccolo (colore) o zampa con dita */
  zoccolo?: string;
  dita?: { c: string; unghie: string };
  back: boolean;
  /** unghia spaccata in due (cinghiale, cervo) */
  fesso?: boolean;
  ciuffo?: string;
}

function zampaDi(k: Kit, d: ZampaDef, i: number): Zampa {
  const [w0, w1, w2, w3, w4] = d.w;
  const su = new THREE.Group();
  const giu = new THREE.Group();
  const f = d.back ? 1 : -1;
  su.add(limb(k, d.back
    ? [[0, d.a * 0.32, 0.02], [0, -d.a * 0.12, 0.045], [0, -d.a * 0.55, 0.012], [0, -d.a * 0.86, -0.008], [0, -d.a - 0.012, 0]]
    : [[0, d.a * 0.34, -0.01], [0, -d.a * 0.1, 0.0], [0, -d.a * 0.55, 0.008], [0, -d.a * 0.86, 0.006], [0, -d.a - 0.012, 0]], [w0, w1, w1 * 0.62 + w2 * 0.3, w2, w2 * 0.94], d.c, { seg: 9, flat: 1.3, l: [1.08, 1.04, 0.95, 0.9, 0.86] }));
  const lo = d.basso ?? d.c;
  giu.add(limb(k, [[0, w2 * 0.55, 0], [0, -d.b * 0.16, f * 0.004], [0, -d.b * 0.6, 0], [0, -d.b * 0.8, 0.004], [0, -d.b * 0.92, 0.016]], [w2 * 0.86, w2 * 0.98, w3, w4, w4 * 0.86], lo, { seg: 8, flat: 1.14, l: [0.95, 1, 0.95, 1, 0.92] }));
  if (d.calza) giu.add(k.loft([{ p: [0, -d.b * 0.5, 0], w: w3 * 1.1, d: w3 * 1.2, l: 1 }, { p: [0, -d.b * 0.8, 0.004], w: w4 * 1.12, d: w4 * 1.22, l: 1.05 }, { p: [0, -d.b * 0.9, 0.012], w: w4 * 1.05, l: 0.92 }], d.calza, undefined, { seg: 8, a: 0.002, b: 0.002 }));
  if (d.ciuffo) giu.add(k.loft([{ p: [0, -d.b * 0.7, -0.012], w: w4 * 1.05, l: 0.95 }, { p: [0, -d.b * 0.86, -0.02], w: w4 * 1.55, d: w4 * 1.6, f: 0.14 }, { p: [0, -d.b * 0.93, -0.01], w: w4 * 1.35, f: 0.2, l: 1.1 }], d.ciuffo, undefined, { seg: 12, folds: 6, a: 0.002, b: 0.002 }));
  if (d.zoccolo) {
    if (d.fesso) for (const s of [-1, 1]) giu.add(k.loft([{ p: [s * w4 * 0.52, -d.b + 0.004, 0.03], w: w4 * 0.56, d: w4 * 1.15, l: 0.85 }, { p: [s * w4 * 0.42, -d.b + 0.07, 0.012], w: w4 * 0.46, d: w4 * 0.85, l: 1.25 }], d.zoccolo, undefined, { seg: 7, a: 0.002, b: 0.004 }));
    else giu.add(k.loft([{ p: [0, -d.b + 0.003, 0.026], w: w4 * 1.3, d: w4 * 1.45, l: 0.8 }, { p: [0, -d.b + 0.05, 0.02], w: w4 * 1.12, d: w4 * 1.22, l: 1.1 }, { p: [0, -d.b + 0.085, 0.014], w: w4 * 0.96, d: w4, l: 1.3 }], d.zoccolo, undefined, { seg: 9, a: 0.002, b: 0.004 }));
  }
  if (d.dita) {
    giu.add(k.loft([{ p: [0, -d.b + 0.045, -0.05], w: w4 * 1.05, d: 0.042, l: 0.85 }, { p: [0, -d.b + 0.052, 0.03], w: w4 * 1.4, d: 0.05, l: 1.02 }, { p: [0, -d.b + 0.036, 0.12], w: w4 * 1.3, d: 0.034, l: 1.1 }], d.dita.c, undefined, { seg: 9 }));
    for (const x of [-1, 0, 1]) giu.add(k.loft([{ p: [x * w4 * 0.85, -d.b + 0.032, 0.1], w: w4 * 0.42, d: 0.03, l: 1 }, { p: [x * w4 * 0.92, -d.b + 0.026, 0.165], w: w4 * 0.34, d: 0.022, l: 1.15 }], d.dita.c, undefined, { seg: 6 }), spike(k, [[x * w4 * 0.92, -d.b + 0.03, 0.175], [x * w4 * 0.95, -d.b + 0.024, 0.205], [x * w4 * 0.95, -d.b + 0.008, 0.225]], 0.013, d.dita.unghie, { seg: 4 }));
  }
  return { hip: v3(d.x, d.y, d.z), su, giu, a: d.a, b: d.b, piega: d.back ? -1 : 1, i };
}

/** Occhio grande e lucido di lato alla testa, con palpebra e lampo di luce. */
function occhio(k: Kit, head: THREE.Object3D, s: number, x: number, y: number, z: number, r: number, c: string, palpebra: string, glow?: { emissive: string; ei: number }) {
  head.add(k.loft([{ p: [s * (x - r * 0.7), y, z], w: r * 1.25, d: r * 1.05 }, { p: [s * x, y, z + r * 0.12], w: r * 1.1, d: r * 0.92 }], '#140d0b', undefined, { seg: 10, side: [0, 0, 1], b: r * 0.12 }));
  head.add(minuto(k.loft([{ p: [s * (x + r * 0.05), y - r * 0.05, z + r * 0.16], w: r * 0.8, d: r * 0.68 }, { p: [s * (x + r * 0.16), y - r * 0.05, z + r * 0.18], w: r * 0.62, d: r * 0.52 }], c, glow, { seg: 9, side: [0, 0, 1], b: r * 0.05 })));
  head.add(minuto(k.loft([{ p: [s * (x + r * 0.2), y - r * 0.04, z + r * 0.2], w: r * 0.34, d: r * 0.42 }, { p: [s * (x + r * 0.27), y - r * 0.04, z + r * 0.2], w: r * 0.28, d: r * 0.36 }], '#120a08', undefined, { seg: 7, side: [0, 0, 1], b: 0.002 })));
  head.add(minuto(at(k.sph(r * 0.2, '#ffffff', { emissive: '#ffffff', ei: 0.6 }, 5), s * (x + r * 0.3), y + r * 0.34, z + r * 0.4)));
  // palpebra di sopra: una piega che copre un quarto dell'occhio
  head.add(limb(k, [[s * (x - r * 0.1), y + r * 0.35, z + r * 1.35], [s * (x + r * 0.32), y + r * 0.92, z + r * 0.35], [s * (x + r * 0.1), y + r * 0.7, z - r * 1.15]], [r * 0.24, r * 0.42, r * 0.22], palpebra, { seg: 5, n: 4 }));
}

/** Briglia: capezzina, montante, frontale e i due anelli del morso (dove si attaccano le redini). */
function briglia(k: Kit, head: THREE.Object3D, muso: { y: number; z: number; w: number; d: number }, nuca: { y: number; z: number; w: number; d: number }, c: string, dir = -0.42): [THREE.Vector3, THREE.Vector3] {
  const anello = (p: { y: number; z: number; w: number; d: number }, l: number, t: number, rx: number) => {
    const cs = Math.cos(rx), sn = Math.sin(rx);
    return k.geo(sheet((u, v) => { const a = -u * Math.PI * 2; const Y = Math.cos(a) * (p.d + l); const Z = (v - 0.5) * t; return [Math.sin(a) * (p.w + l) * -1, p.y + Y * cs - Z * sn, p.z + Y * sn + Z * cs]; }, 14, 1, 0.01, c, (_u, v) => 0.85 + v * 0.3));
  };
  head.add(anello(muso, 0.012, 0.03, dir), anello(nuca, 0.012, 0.03, 0.15));
  const out: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const m: V3 = [s * (muso.w + 0.022), muso.y - muso.d * 0.42, muso.z + 0.01];
    head.add(limb(k, [m, [s * (Math.max(muso.w, nuca.w) + 0.02), (muso.y + nuca.y) / 2 - 0.02, (muso.z + nuca.z) / 2], [s * (nuca.w + 0.014), nuca.y + nuca.d * 0.1, nuca.z]], [0.011], c, { seg: 4, n: 4 }));
    head.add(at(k.mesh(new THREE.TorusGeometry(0.026, 0.008, 5, 9), '#d8b040', METAL), m[0] + s * 0.006, m[1], m[2], 0, Math.PI / 2, 0));
    out.push(v3(m[0] + s * 0.012, m[1] - 0.01, m[2]));
  }
  return [out[0], out[1]];
}

/** Coda a segmenti fatta di crini: ogni segmento segue il precedente in ritardo. */
function codaDi(k: Kit, body: THREE.Object3D, p: V3, rx: number, segs: readonly { l: number; w0: number; w1: number; c: string; f?: number; bend?: number }[], fine?: (g: THREE.Object3D, l: number) => void): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  let prev = body;
  let len = 0;
  segs.forEach((s, i) => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [0, s.w0 * 0.4, 0], w: s.w0 * 0.92, f: s.f, l: 0.94 }, { p: [0, -s.l * 0.5, 0], w: (s.w0 + s.w1) * 0.53, f: s.f, l: 1.04 }, { p: [0, -s.l, 0], w: s.w1, f: s.f, l: 1.02 }], s.c, undefined, { seg: s.f ? 10 : 8, folds: 5 }));
    if (i) at(g, 0, -len, 0, s.bend ?? 0, 0, 0);
    else at(g, p[0], p[1], p[2], rx, 0, 0);
    if (i === segs.length - 1) fine?.(g, s.l);
    prev.add(g);
    prev = g;
    len = s.l;
    out.push(g);
  });
  return out;
}

interface Pezzi {
  k: Kit;
  body: THREE.Group;
  collo: THREE.Group;
  testa: THREE.Group;
}

// ───────────────────────── destriero ─────────────────────────

function destriero(x: Pezzi) {
  const { k, body, collo, testa } = x;
  const C = '#a5623a', DK = '#2b1b18', CR = '#f3e6d2', LT = mix(C, '#f0c89a', 0.32), LO = shade(C, 0.62);
  const rows: Riga[] = [[-0.74, 0.9, 0.08, 0.1, 0.84], [-0.66, 0.92, 0.185, 0.21, 0.94], [-0.5, 0.915, 0.255, 0.265, 1.02], [-0.3, 0.88, 0.25, 0.25, 1], [-0.06, 0.865, 0.258, 0.258, 1], [0.2, 0.88, 0.262, 0.275, 1.04], [0.4, 0.93, 0.225, 0.27, 1.08], [0.54, 0.97, 0.155, 0.2, 1.04], [0.62, 0.99, 0.09, 0.12, 1]];
  const sul = pelle(rows);
  body.add(k.loft(rows.map(([z, y, w, d, l]) => ({ p: [0, y, z] as V3, w, d, l })), C, undefined, { seg: 14 }));
  // ventre più chiaro e petto con i due muscoli
  body.add(k.loft([{ p: [0, 0.74, -0.44], w: 0.13, d: 0.08 }, { p: [0, 0.68, -0.1], w: 0.19, d: 0.09 }, { p: [0, 0.69, 0.22], w: 0.185, d: 0.1 }, { p: [0, 0.8, 0.46], w: 0.12, d: 0.09 }], LT, undefined, { seg: 9 }));
  for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.07, 0.98, 0.52], w: 0.075, d: 0.08, l: 1.05 }, { p: [s * 0.085, 0.86, 0.56], w: 0.095, d: 0.085, l: 1.12 }, { p: [s * 0.08, 0.76, 0.5], w: 0.06, d: 0.06, l: 0.95 }], C, undefined, { seg: 8 }));
  // groppa divisa in due: si legge dall'alto
  for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.1, 1.08, -0.62], w: 0.075, d: 0.07 }, { p: [s * 0.125, 1.105, -0.48], w: 0.11, d: 0.09, l: 1.08 }, { p: [s * 0.12, 1.07, -0.32], w: 0.075, d: 0.06 }], C, undefined, { seg: 8 }));

  // collo arcuato e possente
  at(collo, 0, 1.0, 0.46);
  collo.add(k.loft([
    { p: [0, -0.16, -0.06], w: 0.15, d: 0.21, l: 0.98 }, { p: [0, 0.04, 0.05], w: 0.145, d: 0.205, l: 1.02 }, { p: [0, 0.22, 0.14], w: 0.12, d: 0.17, l: 1.04 }, { p: [0, 0.38, 0.2], w: 0.1, d: 0.14, l: 1.05 }, { p: [0, 0.5, 0.25], w: 0.092, d: 0.115, l: 1.03 },
  ], C, undefined, { seg: 11 }));
  at(testa, 0, 0.5, 0.26, 0.1);
  collo.add(testa);
  testa.add(k.loft([
    { p: [0, 0.035, -0.1], w: 0.085, d: 0.1, l: 0.95 }, { p: [0, 0.035, 0.0], w: 0.118, d: 0.138, l: 1.02 }, { p: [0, 0.0, 0.11], w: 0.11, d: 0.128, l: 1.05 }, { p: [0, -0.07, 0.24], w: 0.08, d: 0.09, l: 1.06 }, { p: [0, -0.135, 0.36], w: 0.07, d: 0.075, l: 1.04 }, { p: [0, -0.165, 0.42], w: 0.072, d: 0.07, l: 0.95 },
  ], C, undefined, { seg: 11 }));
  // muso scuro e morbido, narici, bocca; lista bianca dalla fronte al naso
  testa.add(k.loft([{ p: [0, -0.15, 0.385], w: 0.077, d: 0.077, l: 1.25 }, { p: [0, -0.18, 0.45], w: 0.076, d: 0.066, l: 1.1 }, { p: [0, -0.2, 0.49], w: 0.052, d: 0.042, l: 1 }], '#5a3a30', undefined, { seg: 10 }));
  testa.add(k.loft([{ p: [0, 0.168, 0.02], w: 0.026, d: 0.014 }, { p: [0, 0.118, 0.13], w: 0.045, d: 0.018 }, { p: [0, 0.012, 0.26], w: 0.032, d: 0.017 }, { p: [0, -0.068, 0.38], w: 0.04, d: 0.014 }], CR, undefined, { seg: 7 }));
  for (const s of [-1, 1]) {
    testa.add(minuto(k.loft([{ p: [s * 0.045, -0.155, 0.478], w: 0.017, d: 0.022 }, { p: [s * 0.052, -0.152, 0.494], w: 0.012, d: 0.016 }], '#1c0e0c', undefined, { seg: 7, b: 0 })));
    testa.add(minuto(limb(k, [[0, -0.232, 0.474], [s * 0.045, -0.226, 0.455], [s * 0.073, -0.2, 0.4]], [0.005, 0.006, 0.003], '#1c0e0c', { seg: 4 })));
    // ganascia tonda
    testa.add(k.loft([{ p: [s * 0.075, -0.02, -0.01], w: 0.05, d: 0.07 }, { p: [s * 0.095, -0.035, 0.03], w: 0.06, d: 0.085, l: 1.06 }, { p: [s * 0.075, -0.06, 0.09], w: 0.035, d: 0.055 }], C, undefined, { seg: 8 }));
    occhio(k, testa, s, 0.112, 0.06, 0.1, 0.034, '#5a3214', LO);
    testa.add(at(orecchio(k, 0.05, 0.15, C, '#e0b89a'), s * 0.06, 0.145, -0.05, -0.1, s * 0.25, -s * 0.18));
  }
  const morso = briglia(k, testa, { y: -0.1, z: 0.315, w: 0.077, d: 0.086 }, { y: 0.055, z: -0.045, w: 0.108, d: 0.125 }, '#4a2618');
  // criniera: ciocche larghe che cadono tutte dalla stessa parte, e il ciuffo sulla fronte
  const criniera: THREE.Object3D[] = [];
  const crine = [[0.53, 0.115, 0.2], [0.42, 0.055, 0.24], [0.3, -0.0, 0.27], [0.17, -0.07, 0.27], [0.03, -0.15, 0.24]] as const;
  crine.forEach(([y, z, l], i) => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [-0.045, 0.0, 0.0], w: 0.07, d: 0.04, l: 0.9 }, { p: [0.03, 0.035, -0.01], w: 0.085, d: 0.05, l: 1.25 }, { p: [0.11, -l * 0.3, -0.02], w: 0.085, d: 0.036, l: 1.05 }, { p: [0.15, -l * 0.72, -0.035], w: 0.06, d: 0.028, l: 0.95 }, { p: [0.14, -l * 1.08, -0.06], w: 0.006, l: 1.3 }], i % 2 ? '#38241e' : DK, undefined, { seg: 7, side: [0, 0, 1] }));
    collo.add(at(g, 0, y + 0.02, z));
    criniera.push(g);
  });
  const ciuffo = group(k.loft([{ p: [0, 0.0, -0.05], w: 0.05, d: 0.035 }, { p: [0.005, 0.045, 0.02], w: 0.055, d: 0.032, l: 1.25 }, { p: [0.025, 0.005, 0.09], w: 0.036, d: 0.02 }, { p: [0.03, -0.055, 0.135], w: 0.004, l: 1.3 }], DK, undefined, { seg: 7 }));
  testa.add(at(ciuffo, 0, 0.145, 0.0));
  criniera.push(ciuffo);
  const coda = codaDi(k, body, [0, 1.04, -0.7], 0.75, [{ l: 0.13, w0: 0.045, w1: 0.075, c: DK }, { l: 0.24, w0: 0.08, w1: 0.105, c: '#33201b', f: 0.07, bend: -0.4 }, { l: 0.24, w0: 0.102, w1: 0.055, c: DK, f: 0.1, bend: -0.12 }], (g, l) => g.add(k.loft([{ p: [0, -l + 0.02, 0], w: 0.056 }, { p: [0, -l - 0.09, 0.01], w: 0.03, l: 1.1 }, { p: [0, -l - 0.18, 0.03], w: 0.004, l: 1.3 }], DK, undefined, { seg: 7 })));
  // bardatura: panno rosso orlato d'oro, sella di cuoio, pettorale con la borchia
  body.add(panno(k, sul, -0.42, 0.24, 1.42, '#a82f2c', '#e6b64c', 0.018, 0.22));
  body.add(sottopancia(k, sul, -0.02, 0.07, '#4a2618'));
  sellaDi(k, body, sul, 1.155, -0.08, 0.17, '#7a4526', '#c98a48', [0.375, 0.84, 0.05]);
  body.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2; const z = 0.6 - a * a * 0.42; const p = sul(a * 1.52, z, 0.02 + (v - 0.5) * 0.012); return [p[0], 0.93 + a * a * 0.05 + (v - 0.5) * 0.06, z + (1 - a * a) * 0.075]; }, 10, 1, 0.012, '#7a4526', (_u, v) => 0.85 + v * 0.35)));
  body.add(at(k.sph(0.034, '#e6b64c', METAL, 8), 0, 0.93, 0.685));
  const W = [0.135, 0.13, 0.06, 0.042, 0.044] as const;
  const fr = { y: 0.68, a: 0.355, b: 0.375, z: 0.36, c: C, basso: DK, zoccolo: '#3a2c28', back: false };
  const bk = { y: 0.72, a: 0.37, b: 0.4, z: -0.52, c: C, basso: DK, zoccolo: '#3a2c28', back: true };
  return { morso, criniera, coda, sella: v3(0, 1.165, -0.07), larga: 0.26, perno: 0.9, altezza: 1.75, peso: 1, zampe: [zampaDi(k, { ...bk, x: -0.15, w: [0.15, 0.155, 0.068, 0.046, 0.046], calza: CR }, 0), zampaDi(k, { ...bk, x: 0.15, w: [0.15, 0.155, 0.068, 0.046, 0.046], calza: CR }, 1), zampaDi(k, { ...fr, x: -0.145, w: W, calza: CR }, 2), zampaDi(k, { ...fr, x: 0.145, w: W }, 3)], faville: null };
}

// ───────────────────────── lupo gigante ─────────────────────────

function lupo(x: Pezzi, ares = false) {
  const { k, body, collo, testa } = x;
  const [C, DK, LT, BL, EYE] = ares ? ['#262a36', '#12141c', '#3a4258', '#4a5874', '#6ad0ff'] : ['#76839a', '#3a4257', '#b9c4d2', '#e8ecf0', '#ffc53a'];
  const rows: Riga[] = [[-0.7, 0.8, 0.07, 0.09, 0.85], [-0.6, 0.83, 0.165, 0.19, 0.95], [-0.42, 0.84, 0.195, 0.215, 1], [-0.15, 0.82, 0.19, 0.2, 1], [0.1, 0.81, 0.225, 0.25, 1.03], [0.32, 0.84, 0.24, 0.27, 1.05], [0.48, 0.9, 0.19, 0.22, 1.05], [0.58, 0.95, 0.12, 0.15, 1.02]];
  const sul = pelle(rows);
  body.add(k.loft(rows.map(([z, y, w, d, l]) => ({ p: [0, y, z] as V3, w, d, l })), C, undefined, { seg: 13 }));
  body.add(k.loft([{ p: [0, 0.68, -0.42], w: 0.1, d: 0.07 }, { p: [0, 0.63, -0.05], w: 0.135, d: 0.08 }, { p: [0, 0.6, 0.24], w: 0.165, d: 0.11 }, { p: [0, 0.72, 0.5], w: 0.13, d: 0.13 }], BL, undefined, { seg: 9 }));
  // dorso scuro a punta e fianchi chiari: tre fasce nette viste dall'alto
  body.add(k.loft([{ p: [0, 0.93, -0.64], w: 0.06, d: 0.06 }, { p: [0, 1.005, -0.46], w: 0.12, d: 0.07 }, { p: [0, 0.985, -0.18], w: 0.1, d: 0.062 }, { p: [0, 1.01, 0.08], w: 0.13, d: 0.08 }, { p: [0, 1.08, 0.3], w: 0.15, d: 0.09 }], DK, undefined, { seg: 8 }));
  for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.14, 0.88, -0.52], w: 0.04, d: 0.08 }, { p: [s * 0.165, 0.87, -0.28], w: 0.045, d: 0.08 }, { p: [s * 0.19, 0.86, 0.05], w: 0.05, d: 0.09 }], LT, undefined, { seg: 7 }));
  // collare di pelo enorme a pieghe
  body.add(k.loft([{ p: [0, 0.84, 0.22], w: 0.3, d: 0.33, f: 0.12, l: 0.74 }, { p: [0, 0.9, 0.38], w: 0.285, d: 0.31, f: 0.1, l: 1 }, { p: [0, 0.98, 0.54], w: 0.2, d: 0.22, f: 0.05, l: 1.14 }], LT, undefined, { seg: 24, folds: 12, a: 0, b: 0 }));
  const criniera: THREE.Object3D[] = [];
  for (const [z, y, h] of [[0.46, 1.17, 0.2], [0.3, 1.17, 0.19], [0.14, 1.09, 0.15]] as const) {
    const g = new THREE.Group();
    tufts(k, g, [[[0, 0, 0], [0, h, -0.2], 0.11], [[-0.1, -0.03, 0.0], [-0.1, h * 0.7, -0.17], 0.085], [[0.1, -0.03, 0.0], [0.1, h * 0.7, -0.17], 0.085]], DK, shade(DK, 1.25), 5);
    body.add(at(g, 0, y - 0.03, z));
    criniera.push(g);
  }
  at(collo, 0, 1.0, 0.5);
  collo.add(k.loft([{ p: [0, -0.08, -0.05], w: 0.16, d: 0.19 }, { p: [0, 0.06, 0.08], w: 0.145, d: 0.165, l: 1.05 }, { p: [0, 0.17, 0.17], w: 0.13, d: 0.14, l: 1.06 }], C, undefined, { seg: 10 }));
  at(testa, 0, 0.19, 0.22, 0.12);
  collo.add(testa);
  testa.add(k.loft([{ p: [0, 0.0, -0.17], w: 0.13, d: 0.13, l: 0.9 }, { p: [0, 0.028, -0.05], w: 0.188, d: 0.17 }, { p: [0, 0.02, 0.08], w: 0.172, d: 0.152, l: 1.05 }, { p: [0, -0.026, 0.19], w: 0.104, d: 0.096, l: 1.08 }, { p: [0, -0.044, 0.33], w: 0.08, d: 0.068, l: 1.06 }, { p: [0, -0.05, 0.45], w: 0.06, d: 0.05 }], C, undefined, { seg: 11 }));
  testa.add(k.loft([{ p: [0, -0.072, 0.13], w: 0.11, d: 0.066 }, { p: [0, -0.08, 0.3], w: 0.085, d: 0.05 }, { p: [0, -0.076, 0.45], w: 0.06, d: 0.04 }], BL, undefined, { seg: 8 }));
  testa.add(k.loft([{ p: [0, 0.076, -0.16], w: 0.11, d: 0.1 }, { p: [0, 0.104, 0.0], w: 0.13, d: 0.1 }, { p: [0, 0.062, 0.16], w: 0.06, d: 0.06 }, { p: [0, 0.01, 0.36], w: 0.034, d: 0.03 }], DK, undefined, { seg: 8 }));
  testa.add(at(k.sph(0.04, '#15101a', { rough: 0.35 }, 8), 0, -0.018, 0.492));
  for (const s of [-1, 1]) {
    testa.add(at(orecchio(k, 0.076, 0.22, DK, '#a8727a'), s * 0.112, 0.135, -0.075, -0.1, s * 0.35, -s * 0.2));
    // occhi d'ambra obliqui sotto l'arcata, con la pupilla
    testa.add(k.loft([{ p: [s * 0.064, 0.064, 0.166], w: 0.024 }, { p: [s * 0.112, 0.088, 0.13], w: 0.037 }, { p: [s * 0.158, 0.114, 0.074], w: 0.017 }], '#1a1218', undefined, { seg: 7 }));
    testa.add(minuto(k.loft([{ p: [s * 0.074, 0.067, 0.18], w: 0.016 }, { p: [s * 0.114, 0.088, 0.148], w: 0.028 }, { p: [s * 0.15, 0.108, 0.1], w: 0.012 }], EYE, { emissive: EYE, ei: 0.9 }, { seg: 7 })));
    testa.add(minuto(at(k.sph(0.0125, '#120a08', {}, 6), s * 0.112, 0.088, 0.172)));
    testa.add(limb(k, [[s * 0.034, 0.098, 0.168], [s * 0.104, 0.137, 0.126], [s * 0.17, 0.168, 0.044]], [0.02, 0.026, 0.014], DK, { seg: 5 }));
    testa.add(spike(k, [[s * 0.05, -0.1, 0.405], [s * 0.052, -0.14, 0.415], [s * 0.05, -0.178, 0.405]], 0.017, '#f6eed8', { seg: 5 }));
    testa.add(minuto(limb(k, [[0, -0.094, 0.49], [s * 0.05, -0.1, 0.44], [s * 0.088, -0.085, 0.28]], [0.005, 0.007, 0.003], '#1a1218', { seg: 4 })));
    tufts(k, testa, [[[s * 0.155, -0.02, 0.0], [s * 0.1, -0.08, -0.09], 0.065], [[s * 0.14, -0.085, 0.02], [s * 0.06, -0.11, -0.08], 0.058]], LT, C, 5);
  }
  // mandibola ferma, un filo di lingua
  testa.add(k.loft([{ p: [0, -0.13, 0.1], w: 0.092, d: 0.045, l: 0.85 }, { p: [0, -0.142, 0.26], w: 0.07, d: 0.034 }, { p: [0, -0.13, 0.42], w: 0.046, d: 0.025, l: 1.08 }], BL, undefined, { seg: 8 }));
  const morso = briglia(k, testa, { y: -0.05, z: 0.275, w: 0.092, d: 0.088 }, { y: 0.03, z: -0.12, w: 0.165, d: 0.16 }, '#5a3826', -0.12);
  const coda = codaDi(k, body, [0, 0.9, -0.66], 0.82, [{ l: 0.16, w0: 0.07, w1: 0.115, c: C, f: 0.06 }, { l: 0.24, w0: 0.12, w1: 0.145, c: C, f: 0.09, bend: -0.15 }, { l: 0.22, w0: 0.142, w1: 0.09, c: LT, f: 0.09, bend: 0.12 }], (g, l) => g.add(k.loft([{ p: [0, -l + 0.02, 0], w: 0.092 }, { p: [0, -l - 0.08, 0], w: 0.055, l: 1.1 }, { p: [0, -l - 0.17, 0], w: 0.004 }], BL, undefined, { seg: 8 })));
  // bardatura da cacciatori: panno verde, pelliccia arrotolata dietro la sella, borse
  body.add(panno(k, sul, -0.36, 0.14, 1.3, '#2f6b4a', '#d9c48a', 0.034, 0.18));
  body.add(sottopancia(k, sul, -0.02, 0.07, '#5a3826', 0.03));
  sellaDi(k, body, sul, 1.075, -0.12, 0.16, '#6a4028', '#d0a060', [0.345, 0.76, 0.01]);
  body.add(k.loft([-0.2, -0.1, 0, 0.1, 0.2].map((X, i) => ({ p: [X, 1.105, -0.41] as V3, w: 0.068 + (i % 2) * 0.008, l: 0.92 + (i % 2) * 0.16 })), '#a98a62', undefined, { seg: 8, side: [0, 0, 1] }));
  for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.13, 1.1, -0.41], w: 0.074 }, { p: [s * 0.15, 1.1, -0.41], w: 0.074 }], '#5a3826', undefined, { seg: 8, side: [0, 0, 1], a: 0.001, b: 0.001 }));
  const U = { c: BL, unghie: '#2a2430' };
  const fr = { y: 0.62, a: 0.32, b: 0.34, z: 0.32, c: C, basso: LT, dita: U, back: false, w: [0.12, 0.118, 0.062, 0.05, 0.052] as const };
  const bk = { y: 0.65, a: 0.335, b: 0.365, z: -0.46, c: C, basso: LT, dita: U, back: true, w: [0.13, 0.138, 0.062, 0.046, 0.05] as const };
  return { morso, criniera, coda, sella: v3(0, 1.085, -0.11), larga: 0.215, perno: 0.82, altezza: 1.6, peso: 0.9, zampe: [zampaDi(k, { ...bk, x: -0.135 }, 0), zampaDi(k, { ...bk, x: 0.135 }, 1), zampaDi(k, { ...fr, x: -0.15 }, 2), zampaDi(k, { ...fr, x: 0.15 }, 3)], faville: null };
}

// ───────────────────────── cinghiale da sella ─────────────────────────

function cinghiale(x: Pezzi) {
  const { k, body, collo, testa } = x;
  const C = '#8f6242', DK = '#4a3024', BR = '#241713', LT = '#c39a72', IV = '#f2e6c8';
  const rows: Riga[] = [[-0.68, 0.72, 0.1, 0.12, 0.84], [-0.58, 0.74, 0.215, 0.235, 0.94], [-0.38, 0.75, 0.285, 0.29, 1], [-0.12, 0.76, 0.3, 0.3, 1], [0.14, 0.8, 0.32, 0.345, 1.03], [0.36, 0.84, 0.31, 0.37, 1.05], [0.52, 0.84, 0.24, 0.3, 1.04], [0.62, 0.82, 0.17, 0.21, 1]];
  const sul = pelle(rows);
  body.add(k.loft(rows.map(([z, y, w, d, l]) => ({ p: [0, y, z] as V3, w, d, l })), C, undefined, { seg: 14 }));
  body.add(k.loft([{ p: [0, 0.54, -0.42], w: 0.16, d: 0.1 }, { p: [0, 0.5, -0.02], w: 0.225, d: 0.12 }, { p: [0, 0.54, 0.34], w: 0.2, d: 0.15 }], LT, undefined, { seg: 9 }));
  // manto scuro sul dorso e gobba delle spalle
  body.add(k.loft([{ p: [0, 0.93, -0.6], w: 0.09, d: 0.07 }, { p: [0, 1.0, -0.38], w: 0.17, d: 0.075 }, { p: [0, 1.03, -0.1], w: 0.19, d: 0.075 }, { p: [0, 1.12, 0.18], w: 0.21, d: 0.1 }, { p: [0, 1.17, 0.38], w: 0.18, d: 0.11 }, { p: [0, 1.06, 0.54], w: 0.1, d: 0.09 }], DK, undefined, { seg: 9 }));
  for (const s of [-1, 1]) tufts(k, body, [0.44, 0.3, 0.16].map((z, i) => [[s * 0.24, 1.0 - i * 0.03, z], [s * 0.08, -0.13, -0.15], 0.075] as [V3, V3, number]), DK, shade(DK, 1.3), 5);
  // cresta di setole a gruppi: davanti alta, dietro la sella bassa
  const criniera: THREE.Object3D[] = [];
  for (const [z, y, h] of [[0.5, 1.13, 0.2], [0.35, 1.24, 0.24], [0.2, 1.21, 0.2]] as const) {
    const g = new THREE.Group();
    tufts(k, g, [[[-0.03, 0, 0.04], [-0.03, h, -0.12], 0.07], [[0.035, -0.01, -0.02], [0.04, h * 0.9, -0.15], 0.07], [[0, 0, -0.07], [0, h * 0.8, -0.16], 0.06]], BR, '#5a3c2c', 5);
    body.add(at(g, 0, y - 0.03, z));
    criniera.push(g);
  }
  at(collo, 0, 0.88, 0.54);
  collo.add(k.loft([{ p: [0, -0.02, -0.12], w: 0.2, d: 0.25 }, { p: [0, -0.02, 0.04], w: 0.19, d: 0.22, l: 1.03 }, { p: [0, -0.04, 0.14], w: 0.17, d: 0.19, l: 1.02 }], C, undefined, { seg: 11 }));
  at(testa, 0, -0.03, 0.16, 0.16);
  collo.add(testa);
  testa.add(k.loft([{ p: [0, 0.02, -0.1], w: 0.17, d: 0.18, l: 0.95 }, { p: [0, 0.02, 0.04], w: 0.185, d: 0.18 }, { p: [0, -0.025, 0.18], w: 0.138, d: 0.138, l: 1.05 }, { p: [0, -0.066, 0.32], w: 0.102, d: 0.098, l: 1.07 }, { p: [0, -0.078, 0.42], w: 0.094, d: 0.086, l: 1.05 }], C, undefined, { seg: 12 }));
  testa.add(k.loft([{ p: [0, -0.078, 0.4], w: 0.11, d: 0.096, l: 0.95 }, { p: [0, -0.075, 0.455], w: 0.106, d: 0.09, l: 1.12 }], '#dc9c8c', undefined, { seg: 10, b: 0.004 }));
  testa.add(k.loft([{ p: [0, -0.16, 0.06], w: 0.11, d: 0.06, l: 0.9 }, { p: [0, -0.18, 0.22], w: 0.085, d: 0.045 }, { p: [0, -0.17, 0.37], w: 0.06, d: 0.032, l: 1.1 }], LT, undefined, { seg: 9 }));
  tufts(k, testa, [[[0, 0.19, 0.05], [0, 0.14, -0.13], 0.07], [[-0.07, 0.175, -0.02], [-0.04, 0.13, -0.14], 0.065], [[0.07, 0.175, -0.02], [0.04, 0.13, -0.14], 0.065]], BR, '#5a3c2c', 5);
  for (const s of [-1, 1]) {
    testa.add(minuto(at(k.sph(0.022, '#3a1414', {}, 7), s * 0.04, -0.07, 0.456)));
    occhio(k, testa, s, 0.142, 0.085, 0.135, 0.032, '#c8862a', DK);
    testa.add(limb(k, [[s * 0.06, 0.12, 0.18], [s * 0.125, 0.155, 0.135], [s * 0.18, 0.17, 0.05]], [0.022, 0.034, 0.016], BR, { seg: 5 }));
    testa.add(at(orecchio(k, 0.08, 0.17, DK, '#b07868'), s * 0.13, 0.145, -0.06, -0.3, s * 0.4, -s * 0.6));
    // zanne enormi con l'anello d'ottone
    testa.add(spike(k, [[s * 0.085, -0.15, 0.3], [s * 0.185, -0.12, 0.38], [s * 0.225, 0.0, 0.4], [s * 0.195, 0.12, 0.35]], 0.042, IV, { seg: 7 }));
    testa.add(at(k.mesh(new THREE.TorusGeometry(0.036, 0.011, 5, 10), '#d8b040', METAL), s * 0.187, -0.112, 0.38, 0.55, s * 0.5, 0.4));
  }
  const morso = briglia(k, testa, { y: -0.05, z: 0.275, w: 0.115, d: 0.112 }, { y: 0.03, z: -0.055, w: 0.172, d: 0.178 }, '#5a2a1c', -0.18);
  const coda = codaDi(k, body, [0, 0.86, -0.66], 0.6, [{ l: 0.1, w0: 0.032, w1: 0.022, c: DK }, { l: 0.09, w0: 0.022, w1: 0.018, c: DK, bend: -0.5 }, { l: 0.07, w0: 0.018, w1: 0.016, c: DK, bend: 0.5 }], (g, l) => tufts(k, g, [[[0, -l, 0], [0, -0.13, 0], 0.036], [[0.01, -l, 0.01], [0.03, -0.1, 0.02], 0.026]], BR));
  // bardatura da guerra: panno blu a scacchi d'oro, piastra sulla fronte, sella con le borchie
  body.add(panno(k, sul, -0.46, 0.1, 1.28, '#2c5a92', '#e0b84c', 0.03, 0.16));
  body.add(sottopancia(k, sul, -0.1, 0.09, '#5a2a1c', 0.022));
  sellaDi(k, body, sul, 1.095, -0.17, 0.18, '#7a3a22', '#e0b84c', [0.43, 0.79, -0.04]);
  testa.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2; const z = 0.03 + v * 0.24; return [-a * (0.075 - v * 0.03), 0.205 - v * 0.115 - a * a * 0.03 + 0.008, z]; }, 4, 4, 0.02, IRON, (u, v) => (u === 0.5 ? 1.9 : 1.35) - v * 0.2), METAL));
  for (const s of [-1, 1]) {
    // spallacci di piastra sulle spalle del cinghiale
    body.add(k.geo(sheet((u, v) => sul(s * (0.95 + (1 - v) * 0.62), 0.24 + (s > 0 ? 1 - u : u) * 0.24, 0.04 + Math.sin(u * Math.PI) * 0.03), 5, 4, 0.02, '#6a7080', (_u, v) => (v === 0 ? '#c9a24a' : 1.1 + v * 0.5)), METAL));
    body.add(at(k.sph(0.022, '#e0b84c', METAL, 7), ...sul(s * 1.25, 0.36, 0.085)));
  }
  const fr = { y: 0.54, a: 0.27, b: 0.3, z: 0.34, c: C, basso: DK, zoccolo: '#1c1412', fesso: true, back: false, w: [0.15, 0.145, 0.074, 0.052, 0.052] as const };
  const bk = { y: 0.56, a: 0.285, b: 0.315, z: -0.42, c: C, basso: DK, zoccolo: '#1c1412', fesso: true, back: true, w: [0.155, 0.165, 0.074, 0.05, 0.05] as const };
  return { morso, criniera, coda, sella: v3(0, 1.105, -0.16), larga: 0.305, perno: 0.76, altezza: 1.45, peso: 1.15, zampe: [zampaDi(k, { ...bk, x: -0.17 }, 0), zampaDi(k, { ...bk, x: 0.17 }, 1), zampaDi(k, { ...fr, x: -0.185 }, 2), zampaDi(k, { ...fr, x: 0.185 }, 3)], faville: null };
}

// ───────────────────────── cervo della luna ─────────────────────────

function cervo(x: Pezzi) {
  const { k, body, collo, testa } = x;
  const C = '#8fb0c4', DK = '#4d6a86', BL = '#eef6fa', LUCE = '#9beeff', G = { emissive: '#4fd0ff', ei: 0.75 };
  const rows: Riga[] = [[-0.68, 0.96, 0.07, 0.09, 0.88], [-0.6, 0.98, 0.16, 0.185, 0.96], [-0.42, 0.975, 0.2, 0.215, 1.02], [-0.15, 0.94, 0.195, 0.2, 1], [0.12, 0.93, 0.215, 0.235, 1.03], [0.34, 0.97, 0.2, 0.245, 1.06], [0.48, 1.03, 0.14, 0.18, 1.05], [0.56, 1.07, 0.085, 0.11, 1.02]];
  const sul = pelle(rows);
  body.add(k.loft(rows.map(([z, y, w, d, l]) => ({ p: [0, y, z] as V3, w, d, l })), C, undefined, { seg: 13 }));
  body.add(k.loft([{ p: [0, 0.82, -0.42], w: 0.1, d: 0.065 }, { p: [0, 0.77, -0.05], w: 0.135, d: 0.07 }, { p: [0, 0.78, 0.24], w: 0.14, d: 0.09 }, { p: [0, 0.9, 0.46], w: 0.1, d: 0.1 }], BL, undefined, { seg: 9 }));
  body.add(k.loft([{ p: [0, 1.14, -0.6], w: 0.04, d: 0.035 }, { p: [0, 1.175, -0.4], w: 0.06, d: 0.035 }, { p: [0, 1.13, -0.1], w: 0.05, d: 0.035 }, { p: [0, 1.17, 0.14], w: 0.055, d: 0.04 }, { p: [0, 1.22, 0.36], w: 0.05, d: 0.04 }], DK, undefined, { seg: 6 }));
  // macchie di luna: tre file di gocce che brillano sui fianchi
  for (const s of [-1, 1]) for (const [a, z, r] of [[0.95, -0.52, 0.032], [1.2, -0.44, 0.026], [0.85, -0.42, 0.024], [1.42, -0.52, 0.024], [1.45, 0.24, 0.028], [1.12, 0.3, 0.032], [0.9, 0.22, 0.022], [1.35, 0.36, 0.022]] as const)
    body.add(minuto(k.geo(sheet((u, v) => { const t = -s * u * Math.PI * 2; const p = 0.02 + v * 0.98; return sul(s * (a + (Math.cos(t) * r * p) / 0.2), z + Math.sin(t) * r * p * 1.3, 0.007 - v * 0.003); }, 8, 1, 0.003, LUCE), G)));
  // collo alto con la gorgiera bianca
  at(collo, 0, 1.06, 0.42);
  collo.add(k.loft([{ p: [0, -0.14, -0.06], w: 0.12, d: 0.17, l: 0.98 }, { p: [0, 0.06, 0.04], w: 0.105, d: 0.15 }, { p: [0, 0.26, 0.1], w: 0.085, d: 0.115, l: 1.04 }, { p: [0, 0.46, 0.15], w: 0.078, d: 0.095, l: 1.05 }], C, undefined, { seg: 10 }));
  collo.add(k.loft([{ p: [0, -0.18, 0.1], w: 0.05, d: 0.05, f: 0.1 }, { p: [0, -0.02, 0.17], w: 0.11, d: 0.085, f: 0.13 }, { p: [0, 0.16, 0.19], w: 0.095, d: 0.075, f: 0.1, l: 1.02 }, { p: [0, 0.36, 0.205], w: 0.06, d: 0.045 }], BL, undefined, { seg: 14, folds: 7 }));
  at(testa, 0, 0.47, 0.17, 0.12);
  collo.add(testa);
  testa.add(k.loft([{ p: [0, 0.03, -0.09], w: 0.082, d: 0.092, l: 0.95 }, { p: [0, 0.035, 0.01], w: 0.115, d: 0.122, l: 1.02 }, { p: [0, 0.0, 0.11], w: 0.098, d: 0.105, l: 1.05 }, { p: [0, -0.05, 0.22], w: 0.064, d: 0.068, l: 1.07 }, { p: [0, -0.085, 0.33], w: 0.05, d: 0.05, l: 1.04 }], C, undefined, { seg: 11 }));
  testa.add(k.loft([{ p: [0, -0.095, 0.3], w: 0.056, d: 0.052, l: 0.96 }, { p: [0, -0.105, 0.365], w: 0.048, d: 0.043, l: 1.05 }], BL, undefined, { seg: 9 }), at(k.sph(0.028, '#22304a', { rough: 0.35 }, 7), 0, -0.078, 0.392));
  // mezzaluna sulla fronte
  testa.add(minuto(k.geo(sheet((u, v) => { const a = -1.9 + u * 3.8; const r = 0.036 - v * 0.016 * Math.cos(a / 1.25); const X = Math.sin(a) * r; const Y = -Math.cos(a) * r; return [-X, 0.12 - Y * 0.2 + 0.012, 0.09 - Y * 0.95]; }, 9, 1, 0.004, LUCE), G)));
  const criniera: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    occhio(k, testa, s, 0.107, 0.055, 0.095, 0.036, '#2a4a9a', DK, { emissive: '#2a5ad0', ei: 0.35 });
    // orecchie a foglia, larghe e orizzontali
    testa.add(k.loft([{ p: [s * 0.075, 0.09, -0.05], w: 0.022, d: 0.018 }, { p: [s * 0.15, 0.125, -0.07], w: 0.05, d: 0.02, l: 1.05 }, { p: [s * 0.225, 0.135, -0.09], w: 0.034, d: 0.014 }, { p: [s * 0.27, 0.13, -0.1], w: 0.004 }], C, undefined, { seg: 7, side: [0, 0, 1] }));
    testa.add(minuto(k.loft([{ p: [s * 0.1, 0.095, -0.045], w: 0.012, d: 0.012 }, { p: [s * 0.16, 0.115, -0.055], w: 0.03, d: 0.012 }, { p: [s * 0.225, 0.125, -0.08], w: 0.01, d: 0.006 }], '#e6c8d8', undefined, { seg: 6, side: [0, 0, 1] })));
    // palco: un ramo grande che si apre a lira con quattro punte che brillano
    const A: V3[] = [[s * 0.05, 0.13, -0.02], [s * 0.1, 0.25, -0.1], [s * 0.22, 0.4, -0.16], [s * 0.3, 0.58, -0.12], [s * 0.27, 0.76, -0.02]];
    testa.add(limb(k, A, [0.034, 0.03, 0.025, 0.02, 0.005], '#dfeef4', { n: 9, seg: 7, tip: LUCE, l: [0.8, 1.15] }));
    const punta = (p: V3, q: V3, r: V3, w: number) => {
      testa.add(limb(k, [p, q, r], [w, w * 0.8, 0.004], '#dfeef4', { n: 4, seg: 6, tip: LUCE, l: [0.9, 1.2] }));
      testa.add(minuto(limb(k, [[(q[0] + r[0] * 2) / 3, (q[1] + r[1] * 2) / 3, (q[2] + r[2] * 2) / 3], r], [w * 0.5, 0.008], LUCE, { m: { emissive: '#6fe0ff', ei: 1.3 }, seg: 5 })));
    };
    punta([s * 0.075, 0.2, -0.06], [s * 0.1, 0.27, 0.05], [s * 0.1, 0.38, 0.12], 0.022);
    punta([s * 0.19, 0.37, -0.155], [s * 0.21, 0.45, -0.04], [s * 0.19, 0.56, 0.02], 0.02);
    punta([s * 0.26, 0.47, -0.15], [s * 0.36, 0.55, -0.18], [s * 0.41, 0.68, -0.14], 0.018);
    punta([s * 0.3, 0.6, -0.115], [s * 0.2, 0.68, -0.13], [s * 0.15, 0.78, -0.1], 0.016);
  }
  // ciocche sul garrese, lunghe e argentee
  for (const [y, z] of [[0.36, 0.055], [0.2, -0.01], [0.04, -0.09]] as const) {
    const g = new THREE.Group();
    tufts(k, g, [[[0, 0, 0], [0, 0.06, -0.17], 0.055], [[-0.03, -0.01, 0], [-0.07, 0.0, -0.15], 0.045], [[0.03, -0.01, 0], [0.07, 0.0, -0.15], 0.045]], BL, '#c4dcea', 5);
    collo.add(at(g, 0, y, z));
    criniera.push(g);
  }
  const morso = briglia(k, testa, { y: -0.045, z: 0.205, w: 0.07, d: 0.076 }, { y: 0.045, z: -0.04, w: 0.1, d: 0.112 }, '#4a3a78');
  const coda = codaDi(k, body, [0, 1.06, -0.65], 1.0, [{ l: 0.09, w0: 0.05, w1: 0.062, c: C }, { l: 0.1, w0: 0.064, w1: 0.05, c: BL, bend: 0.2 }], (g, l) => g.add(k.loft([{ p: [0, -l + 0.01, 0], w: 0.052 }, { p: [0, -l - 0.09, 0], w: 0.004, l: 1.1 }], BL, undefined, { seg: 7 })));
  // bardatura: panno viola con l'orlo d'argento, sella chiara, frange che ondeggiano
  body.add(panno(k, sul, -0.36, 0.18, 1.36, '#5b4296', '#dfe6f2', 0.018, 0.26));
  body.add(sottopancia(k, sul, -0.02, 0.06, '#4a3a78'));
  sellaDi(k, body, sul, 1.155, -0.1, 0.155, '#7d6aa8', '#e6ecf6', [0.345, 0.84, 0.03]);
  const faville = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; faville.add(minuto(at(k.loft([{ p: [0, -0.022, 0], w: 0.004 }, { p: [0, 0, 0], w: 0.018 }, { p: [0, 0.034, 0], w: 0.003 }], LUCE, { emissive: '#8feaff', ei: 1.5 }, { seg: 5 }), Math.sin(t) * 0.62, 0.7 + (i % 3) * 0.34, Math.cos(t) * 0.72))); }
  faville.userData.unito = true;
  const fr = { y: 0.8, a: 0.4, b: 0.44, z: 0.32, c: C, basso: C, calza: BL, zoccolo: '#2c3a58', fesso: true, back: false, w: [0.105, 0.1, 0.05, 0.034, 0.036] as const };
  const bk = { y: 0.83, a: 0.415, b: 0.465, z: -0.48, c: C, basso: C, calza: BL, zoccolo: '#2c3a58', fesso: true, back: true, w: [0.12, 0.125, 0.052, 0.034, 0.036] as const };
  return { morso, criniera, coda, sella: v3(0, 1.165, -0.09), larga: 0.215, perno: 0.95, altezza: 2.25, peso: 0.85, zampe: [zampaDi(k, { ...bk, x: -0.115 }, 0), zampaDi(k, { ...bk, x: 0.115 }, 1), zampaDi(k, { ...fr, x: -0.11 }, 2), zampaDi(k, { ...fr, x: 0.11 }, 3)], faville };
}

const FATTE: Record<MountId, (x: Pezzi) => Omit<MountRig, 'id' | 'root' | 'body' | 'collo' | 'testa' | 'mats'>> = { destriero, lupo, cinghiale, cervo, ares: (x) => lupo(x, true) };

/**
 * Costruisce la cavalcatura. `ferma` = quelle in mostra nella stalla: le zampe si fondono col busto,
 * restano vive solo testa, collo e coda (un terzo delle chiamate di disegno).
 */
export function buildMount(id: MountId, ferma = false): MountRig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  const collo = new THREE.Group();
  const testa = new THREE.Group();
  root.add(body);
  body.add(collo);
  const m = FATTE[id]({ k, body, collo, testa });
  for (const z of m.zampe) {
    z.su.position.copy(z.hip);
    z.su.add(z.giu);
    z.giu.position.set(0, -z.a, 0);
    (ferma ? body : root).add(z.su);
    piega(z, 0, -z.hip.y);
  }
  if (m.faville) root.add(m.faville);
  const vive: THREE.Object3D[] = ferma ? [collo, testa, m.coda[0]] : [collo, testa, ...m.criniera, ...m.coda, ...m.zampe.flatMap((z) => [z.su, z.giu])];
  const rig = { root, body, sway: vive, kind: 'quadrupede', height: m.altezza, hover: 0, mats: k.mats } as unknown as Rig;
  outline(compactRig(rig, true));
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  for (const o of [collo, testa, ...m.criniera, ...m.coda]) o.userData.r0 = o.rotation.clone();
  return { ...m, id, root, body, collo, testa, mats: rig.mats };
}

/** Piega la zampa perché lo zoccolo arrivi a (dy, dz) dall'anca: due ossa, soluzione esatta. */
export function piega(z: Zampa, dz: number, dy: number) {
  const max = (z.a + z.b) * 0.998;
  const L = Math.min(max, Math.max(Math.abs(z.a - z.b) + 0.02, Math.hypot(dz, dy)));
  const dir = Math.atan2(-dz, -dy);
  const A = Math.acos(Math.max(-1, Math.min(1, (z.a * z.a + L * L - z.b * z.b) / (2 * z.a * L))));
  const B = Math.acos(Math.max(-1, Math.min(1, (z.a * z.a + z.b * z.b - L * L) / (2 * z.a * z.b))));
  z.su.rotation.x = dir - z.piega * A;
  z.giu.rotation.x = z.piega * (Math.PI - B);
}
