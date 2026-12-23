// La stalla di Ulderico: tettoia di legno alta davanti e bassa dietro (così dalla camera si vedono le
// bestie), quattro poste con la paglia, insegna col ferro di cavallo, abbeveratoio, fieno e selle.
// Il fermo è una mesh sola a colori per vertice, col materiale del resto del mondo. Nelle poste stanno
// le cavalcature: vive solo testa, collo e coda, e solo quando si è vicini.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { OverworldData } from '../game/overworld';
import { STABLE_H, STABLE_W, YARD_THINGS } from '../game/stalla';
import { MOUNTS } from '../game/cavalcature';
import { Kit, at, shade } from './models';
import { retroizeScene } from './retro';
import { sheet, type V3 } from './forme-corpi';
import { limb } from './mostri';
import { solidMat, type MondoScene } from './mondo';
import { fascia, fasciaDi } from './forme';
import { materialeLiquido } from './acqua';
import type { OverworldScene } from './overworld';
import { buildMount, type MountRig } from './cavalcature';

const LEGNO = ['#8a5c36', '#77502f', '#9a6a40', '#664427'];
const TETTO = ['#7a4a2c', '#8a5632', '#6a3f26', '#94603a'];
const PIETRA = ['#8a8478', '#7a7468', '#989184'];
const PAGLIA = ['#d8b45a', '#c49c46', '#e6c878'];

/** Fonde i pezzi in una mesh sola, col colore nei vertici e la luce dipinta dall'alto. */
function fondi(g: THREE.Group, mat: THREE.Material): THREE.Mesh {
  g.updateMatrixWorld(true);
  const list: THREE.BufferGeometry[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()) as THREE.BufferGeometry;
    q.applyMatrix4(m.matrixWorld);
    const c = (m.material as THREE.MeshStandardMaterial).color;
    const own = q.getAttribute('color');
    const nr = q.getAttribute('normal');
    const n = q.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const l = 1 + 0.14 * nr.getY(i);
      col[i * 3] = c.r * l * (own ? own.getX(i) : 1);
      col[i * 3 + 1] = c.g * l * (own ? own.getY(i) : 1);
      col[i * 3 + 2] = c.b * l * (own ? own.getZ(i) : 1);
    }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // legno, pietra e stoffa con la loro grana, come il resto del villaggio
    let r = 0, gg = 0, b = 0;
    for (let i = 0; i < n; i++) (r += col[i * 3]), (gg += col[i * 3 + 1]), (b += col[i * 3 + 2]);
    fascia(q, fasciaDi('#' + TMPC.setRGB(Math.min(1, r / n), Math.min(1, gg / n), Math.min(1, b / n)).getHexString()));
    const uv = q.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) uv.setX(i, uv.getX(i) / 8);
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
    list.push(q);
  });
  const geo = mergeGeometries(list, false)!;
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const TMPC = new THREE.Color();
const caso = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Asse di legno lunga, coi bordi consumati: da un punto all'altro, larga `w` e spessa `d`. */
function asse(k: Kit, a: V3, b: V3, w: number, d: number, c: string, side: V3) {
  const m = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  return k.loft([{ p: a, w: w * 0.96, d, n: 5, l: 0.92 }, { p: m(0.5), w, d, n: 5, l: 1.02 }, { p: b, w: w * 0.95, d, n: 5, l: 1.08 }], c, undefined, { seg: 8, side, a: 0.002, b: 0.002 });
}

function palo(k: Kit, x: number, z: number, h: number, w: number, c: string) {
  return k.loft([{ p: [x, 0, z], w: w * 1.5, n: 4, l: 0.7 }, { p: [x, 0.16, z], w: w * 1.42, n: 4, l: 0.85 }, { p: [x, 0.2, z], w, n: 4 }, { p: [x, h, z], w: w * 0.94, n: 4, l: 1.1 }], c, undefined, { seg: 8, a: 0, b: 0.002 });
}

/** Insegna: tavola sagomata col ferro di cavallo d'oro. */
function insegna(k: Kit, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2; return [a * 0.98, (v - 0.5) * (0.78 - a * a * 0.16) + (v > 0.5 ? (1 - a * a) * 0.1 : 0), 0.06]; }, 10, 3, 0.1, '#6a4024', (_u, v) => (v === 0 || v === 1 ? '#d8a84a' : 0.9 + v * 0.25))));
  // ferro di cavallo: un arco spesso coi buchi dei chiodi
  const pts: V3[] = Array.from({ length: 11 }, (_, i) => { const a = -2.45 + (i / 10) * 4.9; return [Math.sin(a) * 0.23, Math.cos(a) * 0.25 + 0.02, 0.1]; });
  g.add(k.loft(pts.map((p, i) => ({ p, w: 0.062 - Math.abs(i - 5) * 0.003, d: 0.03, l: 0.95 + Math.sin(i * 0.6) * 0.15 })), '#e6b64c', undefined, { seg: 7, side: [0, 0, 1] }));
  for (const i of [1, 2, 3, 7, 8, 9]) g.add(at(k.box(0.026, 0.05, 0.02, '#4a3014'), pts[i][0], pts[i][1], 0.142));
  for (const s of [-1, 1]) g.add(at(k.sph(0.035, '#e6b64c', {}, 6), s * 0.78, 0.02, 0.085), limb(k, [[s * 0.7, 0.34, 0.02], [s * 0.7, 0.62, 0]], [0.018], '#3a3634', { seg: 4 }));
  return at(g, x, y, z);
}

function balla(k: Kit, x: number, z: number, ry: number, y = 0) {
  const g = new THREE.Group();
  g.add(k.loft([{ p: [-0.46, 0.26, 0], w: 0.25, d: 0.25, n: 5, l: 0.85, f: 0.03 }, { p: [-0.4, 0.27, 0], w: 0.285, d: 0.27, n: 5, f: 0.03 }, { p: [0, 0.28, 0], w: 0.3, d: 0.28, n: 5, l: 1.04, f: 0.04 }, { p: [0.4, 0.27, 0], w: 0.285, d: 0.27, n: 5, f: 0.03 }, { p: [0.46, 0.26, 0], w: 0.25, d: 0.25, n: 5, l: 0.9, f: 0.03 }], PAGLIA[0], undefined, { seg: 16, folds: 8, side: [0, 0, 1], a: 0.01, b: 0.01 }));
  for (const q of [-0.2, 0.2]) g.add(k.loft([{ p: [q - 0.018, 0.28, 0], w: 0.312, d: 0.293, n: 5 }, { p: [q + 0.018, 0.28, 0], w: 0.312, d: 0.293, n: 5, l: 1.2 }], '#8a4a2a', undefined, { seg: 16, side: [0, 0, 1], a: 0.001, b: 0.001 }));
  for (let i = 0; i < 9; i++) { const a = caso(i, x) * 6.28; g.add(limb(k, [[Math.cos(a) * 0.42, 0.52, Math.sin(a) * 0.2], [Math.cos(a) * 0.52, 0.6 + caso(i, 3) * 0.08, Math.sin(a) * 0.32]], [0.014, 0.004], PAGLIA[2], { seg: 4 })); }
  return at(g, x, y, z, 0, ry, 0);
}

/** Paglia a terra: un tappeto irregolare coi fili che spuntano. */
function lettiera(k: Kit, x: number, z: number, w: number, d: number, s: number) {
  const g = new THREE.Group();
  // un letto di steli incrociati, uno diverso dall'altro: fitti al centro, radi e sparsi sul bordo
  {
    const P: number[] = [], C: number[] = [], N: number[] = [];
    const col = PAGLIA.map((c) => new THREE.Color(c));
    for (let i = 0; i < 260; i++) {
      const a = caso(i, s + 11) * 6.28, r = Math.sqrt(caso(i, s + 12)) * 1.12, px = x + Math.cos(a) * r * w, pz = z + Math.sin(a) * r * d;
      const b = caso(i, s + 13) * 3.14, l = 0.12 + caso(i, s + 14) * 0.16, e = 0.011 + caso(i, s + 15) * 0.009, y = 0.035 + (1 - Math.min(1, r)) * 0.055 + caso(i, s + 16) * 0.03;
      const dx = Math.cos(b) * l, dz = Math.sin(b) * l, ex = -Math.sin(b) * e, ez = Math.cos(b) * e, su = (caso(i, s + 17) - 0.4) * 0.05;
      const v = [[px - dx - ex, y, pz - dz - ez], [px + dx - ex, y + su, pz + dz - ez], [px + dx + ex, y + su, pz + dz + ez], [px - dx + ex, y, pz - dz + ez]];
      const c = col[i % 3], q = 0.62 + caso(i, s + 18) * 0.6;
      for (const j of [0, 2, 1, 0, 3, 2]) P.push(...v[j]), C.push(c.r * q, c.g * q, c.b * q), N.push(0, 1, 0);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.add(k.geo(q));
  }
  g.add(k.geo(sheet((u, v) => { const a = -u * Math.PI * 2; const r = v * (0.86 + caso(Math.round(u * 14) % 14, s) * 0.22); return [x + Math.cos(a) * r * w, 0.075 - v * 0.055 + caso(u * 9, v + s) * 0.018, z + Math.sin(a) * r * d]; }, 14, 3, 0.02, PAGLIA[1], (u, v) => 0.86 + caso(u * 14, v * 3 + s) * 0.36)));
  for (let i = 0; i < 14; i++) { const a = caso(i, s) * 6.28, r = 0.4 + caso(i, s + 1) * 0.55, px = x + Math.cos(a) * r * w, pz = z + Math.sin(a) * r * d; const b = caso(i, s + 2) * 6.28; g.add(limb(k, [[px, 0.05, pz], [px + Math.cos(b) * 0.09, 0.12 + caso(i, 5) * 0.05, pz + Math.sin(b) * 0.09]], [0.013, 0.004], PAGLIA[i % 3], { seg: 4 })); }
  return g;
}

function abbeveratoio(k: Kit, x: number, z: number, len: number) {
  const g = new THREE.Group();
  // vasca scavata in un tronco: fuori tonda, dentro l'acqua
  g.add(k.loft([{ p: [0, 0.3, -len / 2], w: 0.36, d: 0.26, n: 3, l: 0.8 }, { p: [0, 0.3, -len / 2 + 0.05], w: 0.4, d: 0.29, n: 3 }, { p: [0, 0.3, len / 2 - 0.05], w: 0.4, d: 0.29, n: 3, l: 1.05 }, { p: [0, 0.3, len / 2], w: 0.36, d: 0.26, n: 3, l: 0.9 }], LEGNO[1], undefined, { seg: 12, a: 0.002, b: 0.002 }));
  for (const s of [-1, 1]) {
    g.add(asse(k, [s * 0.35, 0.6, -len / 2 + 0.03], [s * 0.35, 0.6, len / 2 - 0.03], 0.055, 0.035, LEGNO[2], [1, 0, 0]));
    g.add(k.loft([{ p: [0, 0.29, s * (len / 2 - 0.3) - 0.03], w: 0.415, d: 0.3, n: 3 }, { p: [0, 0.29, s * (len / 2 - 0.3) + 0.03], w: 0.415, d: 0.3, n: 3, l: 1.2 }], '#4c4f5a', undefined, { seg: 12, a: 0.001, b: 0.001 }));
    g.add(k.loft([{ p: [0, 0, s * (len / 2 - 0.25)], w: 0.32, d: 0.09, n: 4, l: 0.7 }, { p: [0, 0.14, s * (len / 2 - 0.25)], w: 0.36, d: 0.08, n: 4 }], LEGNO[3], undefined, { seg: 8 }));
  }
  return at(g, x, 0, z);
}

/** Selle in vista sul cavalletto. */
function cavalletto(k: Kit, x: number, z: number) {
  const g = new THREE.Group();
  g.add(k.loft([{ p: [0, 0.78, -0.55], w: 0.09, l: 0.8 }, { p: [0, 0.78, 0.55], w: 0.09, l: 1.1 }], LEGNO[2], undefined, { seg: 8 }));
  for (const s of [-1, 1]) for (const q of [-1, 1]) g.add(limb(k, [[0, 0.78, s * 0.45], [q * 0.26, 0, s * 0.52]], [0.045, 0.04], LEGNO[1], { seg: 6 }));
  for (const [q, c, c2] of [[-0.27, '#7a3a22', '#c98a48'], [0.27, '#3f5a7a', '#d8c08a']] as const) {
    g.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2.7; return [Math.sin(a) * 0.2 * -1, 0.79 + Math.cos(a) * 0.13 + Math.abs(v - 0.5) * 0.1, q + (v - 0.5) * 0.4]; }, 8, 4, 0.03, c, (u, v) => (u === 0 || u === 1 ? c2 : 0.85 + (1 - Math.abs(v - 0.5)) * 0.3))));
  }
  return at(g, x, 0, z);
}

export function buildStable(d: OverworldData, group: THREE.Group, ow: Pick<OverworldScene, 'lamps' | 'houses'>, flame: (color: string) => THREE.Mesh): MondoScene {
  const s = d.stalla;
  if (!s) return { animate() {} };
  const k = new Kit();
  const B = new THREE.Group();
  const x0 = s.x0, x1 = s.x0 + STABLE_W, z0 = s.y0, z1 = s.y0 + STABLE_H;
  const HB = 1.95, HF = 3.15;
  const yT = (z: number) => HB + ((z - z0) / (z1 - z0)) * (HF - HB);
  // muro di fondo: zoccolo di sassi a corsi e assi verticali di toni diversi
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) {
    const w = STABLE_W / 12;
    const x = x0 + (i + 0.5 + (r % 2 ? 0.25 : 0)) * w * 0.98;
    B.add(at(k.box(w * 0.94, 0.3, 0.44 + caso(i, r) * 0.08, PIETRA[(i * 2 + r) % 3]), x, 0.16 + r * 0.29, z0 + 0.24));
  }
  for (let i = 0; i < 22; i++) B.add(asse(k, [x0 + 0.25 + i * 0.5, 0.55, z0 + 0.22], [x0 + 0.25 + i * 0.5, HB - 0.05, z0 + 0.22], 0.245, 0.045, LEGNO[(i * 3 + (i >> 2)) % 4], [1, 0, 0]));
  B.add(asse(k, [x0 + 0.05, 1.25, z0 + 0.29], [x1 - 0.05, 1.25, z0 + 0.29], 0.07, 0.04, LEGNO[3], [0, 1, 0]));
  // pali, travi e i divisori delle poste
  const px = [0, 1, 2, 3, 4].map((i) => x0 + 0.25 + (i * (STABLE_W - 0.5)) / 4);
  px.forEach((x, i) => {
    B.add(palo(k, x, z1 - 0.2, yT(z1 - 0.2) - 0.06, 0.1, LEGNO[1]), palo(k, x, z0 + 0.42, yT(z0 + 0.42) - 0.06, 0.09, LEGNO[1]));
    // trave inclinata e saette
    B.add(asse(k, [x, yT(z0) - 0.1, z0 - 0.1], [x, yT(z1) - 0.02, z1 + 0.15], 0.07, 0.08, LEGNO[3], [1, 0, 0]));
    if (i > 0) B.add(limb(k, [[x - 0.55, HF - 0.2, z1 - 0.2], [x - 0.05, HF - 0.75, z1 - 0.2]], [0.05], LEGNO[2], { seg: 6 }));
    if (i < 4) B.add(limb(k, [[x + 0.55, HF - 0.2, z1 - 0.2], [x + 0.05, HF - 0.75, z1 - 0.2]], [0.05], LEGNO[2], { seg: 6 }));
    for (const [y, q] of [[0.42, 0], [0.72, 1], [1.02, 2]] as const) B.add(asse(k, [x, y, z0 + 0.4], [x, y - (q === 2 ? 0.0 : 0), z1 - 0.35], 0.032, 0.125, LEGNO[(i + q) % 3], [1, 0, 0]));
  });
  B.add(asse(k, [x0 - 0.05, HF - 0.12, z1 - 0.2], [x1 + 0.05, HF - 0.12, z1 - 0.2], 0.1, 0.1, LEGNO[3], [0, 1, 0]));
  // tetto a file di scandole sfalsate: si tiene a parte, perché sbiadisce quando copre l'eroe
  const T = new THREE.Group();
  const FILE = 7;
  for (let r = 0; r < FILE; r++) {
    const za = z1 + 0.35 - (r * (STABLE_H + 0.6)) / FILE;
    const zb = za - (STABLE_H + 0.6) / FILE - 0.12;
    for (let i = 0; i < 15; i++) {
      const w = (STABLE_W + 0.5) / 15;
      const x = x0 - 0.25 + (i + 0.5) * w + (r % 2 ? w * 0.22 : -w * 0.1);
      const j = caso(i, r);
      T.add(asse(k, [x, yT(za) + 0.05 + j * 0.03, za + j * 0.09], [x, yT(zb) + 0.02, zb], w * 0.52, 0.035, TETTO[Math.floor(caso(i * 3, r) * 4)], [1, 0, 0]));
    }
  }
  T.add(asse(k, [x0 - 0.35, yT(z1 + 0.33) + 0.02, z1 + 0.36], [x1 + 0.35, yT(z1 + 0.33) + 0.02, z1 + 0.36], 0.09, 0.05, LEGNO[3], [0, 1, 0]));
  T.add(insegna(k, (x0 + x1) / 2, HF - 0.28, z1 + 0.42));

  // le poste: lettiera, mangiatoia col fieno sul muro, targhetta col colore della bestia
  s.poste.forEach((p, i) => {
    B.add(lettiera(k, p.x, p.z - 0.1, 1.05, 1.4, i * 7 + 1));
    B.add(k.loft([{ p: [p.x - 0.7, 0.98, z0 + 0.52], w: 0.2, d: 0.15, n: 3, l: 0.85 }, { p: [p.x + 0.7, 0.98, z0 + 0.52], w: 0.2, d: 0.15, n: 3 }], LEGNO[2], undefined, { seg: 8, side: [0, 0, 1], a: 0.002, b: 0.002 }));
    B.add(k.loft([-0.6, -0.3, 0, 0.3, 0.6].map((q, j) => ({ p: [p.x + q, 1.14 + (j % 2) * 0.04, z0 + 0.54] as V3, w: 0.15, d: 0.09 + (j % 2) * 0.03, f: 0.12 })), PAGLIA[0], undefined, { seg: 10, folds: 5, side: [0, 0, 1] }));
    B.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2; return [p.x + a * 0.3, HF - 0.5 + (v - 0.5) * 0.24, z1 - 0.07 + 0.02]; }, 2, 2, 0.04, MOUNTS[i]?.color ?? '#d8b04a', (u, v) => (u === 0.5 && v === 0.5 ? 1.15 : 0.82))));
    // catena bassa davanti alla posta
    const a = px[i] + 0.1, b = px[i + 1] - 0.1;
    B.add(k.loft(Array.from({ length: 7 }, (_, j) => { const u = j / 6; return { p: [a + (b - a) * u, 0.62 - Math.sin(u * Math.PI) * 0.16, z1 - 0.2] as V3, w: 0.024, l: j % 2 ? 1.25 : 0.8 }; }), '#b08a4a', undefined, { seg: 5, side: [0, 0, 1] }));
  });

  // cortile: fieno, abbeveratoio, cavalletto con le selle, secchio e forcone
  const fieno = YARD_THINGS.filter((q) => q.kind === 'fieno');
  const acqua = YARD_THINGS.filter((q) => q.kind === 'acqua');
  B.add(balla(k, x0 + fieno[0].x + 0.42, z0 + fieno[0].y + 0.55, 0.1), balla(k, x0 + fieno[1].x + 0.5, z0 + fieno[1].y + 0.5, -0.18), balla(k, x0 + 0.95, z0 + fieno[0].y + 0.52, 0.5, 0.54));
  B.add(abbeveratoio(k, x0 + acqua[0].x + 0.5, z0 + (acqua[0].y + acqua[1].y) / 2 + 0.5, 1.85));
  B.add(limb(k, [[x0 + 1.95, 0.02, z0 + 5.15], [x0 + 1.72, 1.3, z0 + 5.02]], [0.022, 0.02], LEGNO[2], { seg: 5 }));
  for (const q of [-0.09, 0, 0.09]) B.add(limb(k, [[x0 + 1.72 + q * 0.3, 1.28, z0 + 5.02], [x0 + 1.71 + q, 1.42, z0 + 5.0], [x0 + 1.69 + q, 1.62, z0 + 4.98]], [0.014, 0.013, 0.005], '#8a8e9a', { seg: 4 }));
  // cavalletto contro la tettoia, fuori dal passaggio
  B.add(cavalletto(k, x1 - 0.35, z0 + 2.2));
  for (const [sx, h] of [[0, 0.28]] as const) B.add(k.loft([{ p: [x1 - 0.42 + sx, 0.0, z1 + 0.32], w: 0.15, l: 0.8 }, { p: [x1 - 0.42 + sx, h, z1 + 0.32], w: 0.19, l: 1.1 }], '#7a8290', undefined, { seg: 10, a: 0, b: -0.05 }));

  const vasca = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.62).rotateX(-Math.PI / 2), materialeLiquido('vasca', '#6ab4dc', 1));
  vasca.position.set(x0 + acqua[0].x + 0.5, 0.605, z0 + (acqua[0].y + acqua[1].y) / 2 + 0.5);
  group.add(vasca);
  const corpo = fondi(B, solidMat());
  const tetto = fondi(T, solidMat());
  tetto.userData.season = 'tetto'; // d'inverno si imbianca (sotto, nelle poste, no)
  group.add(corpo, tetto);
  // lanterna sotto la trave: di notte fa luce vera, come i lampioni
  const f = flame('#ffb766');
  const lx = px[2] + 0.32, lz = z1 + 0.02;
  const L = new THREE.Group();
  L.add(limb(k, [[lx, HF - 0.2, lz], [lx, HF - 0.5, lz]], [0.012], '#3a3634', { seg: 4 }), k.loft([{ p: [lx, HF - 0.62, lz], w: 0.11, l: 0.9 }, { p: [lx, HF - 0.52, lz], w: 0.03 }], '#3a3634', undefined, { seg: 7 }), k.loft([{ p: [lx, HF - 0.96, lz], w: 0.1 }, { p: [lx, HF - 0.92, lz], w: 0.1, l: 1.3 }], '#3a3634', undefined, { seg: 7 }));
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; L.add(limb(k, [[lx + Math.cos(a) * 0.085, HF - 0.94, lz + Math.sin(a) * 0.085], [lx + Math.cos(a) * 0.085, HF - 0.6, lz + Math.sin(a) * 0.085]], [0.01], shade('#3a3634', 1.2), { seg: 4 })); }
  group.add(fondi(L, corpo.material as THREE.Material));
  f.position.set(lx, HF - 0.8, lz);
  group.add(f);
  ow.lamps.push({ x: lx, z: lz, flame: f });
  // tetto (e corpo) si sbiadiscono se l'eroe ci passa dietro
  ow.houses.push({ meshes: [corpo], top: [tetto], x0: x0 - 0.5, x1: x1 + 0.5, z0: z0 - 0.4, z1: z0 + 0.4, fade: 1, fadeTop: 1, open: false });

  // le bestie in mostra: si costruiscono la prima volta che ci si avvicina (già pronte: vedi mostra())
  let vive: { m: MountRig; seme: number }[] | null = null;
  const stallo = new THREE.Group();
  group.add(stallo);
  stallo.visible = false;
  return {
    animate(time, _dt, cx, cz) {
      const near = Math.abs(cx - (x0 + x1) / 2) < 24 && Math.abs(cz - z1) < 20;
      if (stallo.visible !== near) stallo.visible = near;
      if (!near) return;
      if (!vive) {
        // mai più bestie che poste: una di troppo fermava il disegno di tutto il gioco
        vive = mostra().slice(0, s.poste.length).map((m, i) => {
          const p = s.poste[i];
          m.root.position.set(p.x, 0, p.z - 0.05);
          m.root.rotation.y = [0.72, 0.62, -0.66, -0.7][i] ?? 0;
          m.root.scale.setScalar(m.id === 'cervo' ? 0.94 : 1);
          stallo.add(m.root);
          return { m, seme: i * 2.7 + 1 };
        });
        // il mondo fermo salta questo giro: senza, le bestie in mostra avrebbero shader tutti loro
        retroizeScene(stallo);
      }
      for (const { m, seme } of vive) {
        const t = time + seme * 3;
        const rc = m.collo.userData.r0 as THREE.Euler, rt = m.testa.userData.r0 as THREE.Euler, rk = m.coda[0].userData.r0 as THREE.Euler;
        // ogni tanto abbassa il muso al fieno, si guarda attorno, scuote le orecchie, scaccia una mosca
        const giu = Math.max(0, Math.sin(t * 0.23 + seme)) ** 8 * 0.55;
        const guarda = Math.sin(t * 0.33 + seme) * 0.28;
        m.collo.rotation.set(rc.x + giu + Math.sin(t * 1.5) * 0.018, rc.y + guarda * 0.6, rc.z);
        m.testa.rotation.set(rt.x - giu * 0.4 + Math.sin(t * 0.8) * 0.05, rt.y + guarda * 0.7, rt.z + Math.max(0, Math.sin(t * 0.41 + 2)) ** 30 * Math.sin(time * 28) * 0.16);
        m.coda[0].rotation.set(rk.x, rk.y, rk.z + Math.sin(t * 1.2) * 0.2 + Math.max(0, Math.sin(t * 0.6)) ** 14 * Math.sin(time * 10) * 0.45);
        m.body.scale.setScalar(1 + Math.sin(t * 1.7) * 0.006);
      }
    },
  };
}

let pronte: MountRig[] | null = null;
/** Le quattro in mostra: costruite una volta sola, anche prima di giocare (warmUp della vista). */
export function mostra(): MountRig[] {
  return (pronte ??= MOUNTS.filter((m) => m.id !== 'ares').map((m) => buildMount(m.id, true)));
}
