// Le ventiquattro armi degli avamposti: una sagoma tutta sua per ognuna, da riconoscere anche da
// lontano (un'ancora, un remo, una lanterna su un'asta, un corno). Stesse regole di armi.ts: punta
// verso -y, impugnatura attorno allo zero, archi nel piano y-z. Ogni pezzo tocca il suo vicino.
import { fenicottero } from '../prima/modelli';
import * as THREE from 'three';
import type { Skin } from '../game/heroes';
import type { Sagoma } from '../game/armi-avamposti';
import { at, group, shade, type Kit } from './models';
import { asta, ghiera, presa } from './armi';
import type { V3 } from './forme-corpi';
import { BONE, IRON, LEATHER, METAL, mix } from './umani';
import { limb, spike } from './mostri';

type MatOpt = Parameters<Kit['mat']>[1];
type P2 = readonly [number, number];
const ACCIAIO = '#bcc4d0';
const FILO = '#eef3fa';
const CORDA = '#d8c498';

/** Lastra sagomata: contorno nel piano x-y, spessa `t`, centrata in z. */
function lastra(k: Kit, pts: readonly P2[], t: number, c: string, m?: MatOpt, z = 0) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(0, 0, z - t / 2);
  g.deleteAttribute('uv');
  return k.mesh(g, c, m);
}
/** Lama piatta fra un dorso e un filo: corpo più spesso, taglio sottile e chiaro che sporge. */
function taglio(k: Kit, dorso: readonly P2[], filo: readonly P2[], c: string, m: MatOpt, z = 0, t = 0.026, orlo = FILO, om: MatOpt = METAL) {
  const dentro = filo.map(([x, y], i): P2 => { const d = dorso[Math.round((i / (filo.length - 1)) * (dorso.length - 1))]; return [x + (d[0] - x) * 0.24, y + (d[1] - y) * 0.24]; });
  return group(lastra(k, [...dorso, ...[...dentro].reverse()], t, c, m, z), lastra(k, [...dorso, ...[...filo].reverse()], t * 0.4, orlo, om, z));
}
const arco = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
/** tondino dritto fra due punti */
function filo(k: Kit, a: V3, b: V3, r: number, c: string, m?: MatOpt) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const q = k.box(r, r, A.distanceTo(B), c, m);
  q.position.copy(A).add(B).multiplyScalar(0.5);
  q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.sub(A).normalize());
  return q;
}
/** catena: anelli infilati uno nell'altro, un po' di taglio e un po' di piatto */
function catena(k: Kit, a: V3, b: V3, n: number, r: number, c: string) {
  const g = new THREE.Group();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  for (let i = 0; i < n; i++) {
    const m = k.mesh(new THREE.TorusGeometry(r, r * 0.3, 4, 8), c, METAL);
    m.position.copy(A).addScaledVector(d, (i + 0.5) / n);
    m.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i % 2) * 1.571));
    m.scale.y = Math.max(1, (d.length() / n / r) * 0.72);
    g.add(m);
  }
  return g;
}
/** le legature di spago attorno a un'asta */
const legature = (k: Kit, y: number, r: number, c = CORDA, z = 0) => ghiera(k, y, 0.045, r, c, {}, z);

export function sagomaArma(k: Kit, w: Sagoma, s: Skin): THREE.Object3D {
  const luce = s.glow ?? '#ffd76a';
  const lm: MatOpt = { emissive: luce, ei: 1.25 };
  const mm: MatOpt = { ...METAL, emissive: luce, ei: 0.18 };
  switch (w) {
    case 'correggiato': {
      // due bastoni e una catena: il battente chiodato pende storto oltre il manico, col mazzo di spighe
      const g = group(asta(k, 0.34, -0.42, 0.026, '#7d5230'), ghiera(k, -0.4, 0.07, 0.036, s.trim, mm));
      const a: V3 = [0.01, -0.44, 0], b: V3 = [0.1, -0.56, 0];
      g.add(catena(k, a, b, 4, 0.024, '#8a909c'));
      const tx = (u: number): V3 => [0.09 + u * 0.13, -0.55 - u * 0.36, 0];
      g.add(k.loft([0, 0.08, 0.5, 0.92, 1].map((u, i) => ({ p: tx(u), w: [0.036, 0.052, 0.05, 0.058, 0.04][i], l: 0.85 + u * 0.3 })), '#9a6a3e', undefined, { seg: 7 }));
      for (const u of [0.12, 0.88]) g.add(k.loft([{ p: tx(u - 0.05), w: 0.058 }, { p: tx(u + 0.05), w: 0.06 }], s.trim, mm, { seg: 7, a: 0.002, b: 0.002 }));
      for (let i = 0; i < 9; i++) { const p = tx(0.28 + (i % 3) * 0.2), q = i * 2.2, c = Math.cos(q), z = Math.sin(q); g.add(spike(k, [[p[0] + c * 0.035, p[1], z * 0.035], [p[0] + c * 0.075, p[1], z * 0.075], [p[0] + c * 0.1, p[1], z * 0.1]], 0.016, ACCIAIO, { m: METAL, seg: 4 })); }
      for (const x of [-1, 0, 1]) g.add(limb(k, [[0, -0.34, 0.02], [x * 0.05, -0.24, 0.05], [x * 0.09, -0.13, 0.06]], [0.006, 0.013, 0.017, 0.004], luce, { n: 5, seg: 5, m: { emissive: luce, ei: 0.25 } }));
      return g;
    }
    case 'fionda': {
      // forcella di olivo: i rami si aprono avanti, l'elastico torna indietro con la pietra d'ambra
      const y = -0.06;
      const g = group(limb(k, [[0, y, -0.02], [0, y, 0.06], [0, y, 0.13]], [0.036, 0.032, 0.038], '#8a5c36', { seg: 7 }), presa(k, y + 0.055, y - 0.055, 0.04, LEATHER, 0.03));
      for (const q of [1, -1]) {
        g.add(limb(k, [[0, y, 0.1], [0, y + q * 0.1, 0.15], [0, y + q * 0.2, 0.17], [0, y + q * 0.27, 0.25]], [0.034, 0.03, 0.026, 0.024], '#9a6a3e', { n: 7, seg: 7, l: [0.85, 1.15] }));
        g.add(k.loft([{ p: [0, y + q * 0.235, 0.205], w: 0.033 }, { p: [0, y + q * 0.262, 0.238], w: 0.033 }], s.trim, undefined, { seg: 7, a: 0.002, b: 0.002 }));
        g.add(filo(k, [0, y + q * 0.25, 0.225], [0, y + q * 0.03, -0.17], 0.013, '#b83a2a'));
        g.add(limb(k, [[0, y + q * 0.19, 0.17], [0.03, y + q * 0.2, 0.12], [0.02, y + q * 0.24, 0.07]], [0.005, 0.014, 0.003], luce, { n: 4, seg: 4 }));
      }
      g.add(at(k.box(0.05, 0.085, 0.022, LEATHER), 0, y, -0.175), at(k.mesh(new THREE.IcosahedronGeometry(0.036, 0), luce, lm), 0, y, -0.145));
      return g;
    }
    case 'roncola': {
      // gancio largo da boscaiolo: la punta torna indietro, e dal manico storto spunta una foglia
      const g = group(limb(k, [[0, 0.12, 0], [0.016, -0.05, 0], [-0.014, -0.26, 0], [0, -0.42, 0]], [0.03, 0.027, 0.028, 0.034], '#6e4a2c', { n: 6, seg: 7 }), presa(k, 0.09, -0.09, 0.033), ghiera(k, -0.4, 0.07, 0.042, s.trim, METAL));
      const dorso: P2[] = [[-0.035, -0.41], [-0.05, -0.56], [-0.035, -0.7], [0.04, -0.83], [0.15, -0.87], [0.25, -0.81]];
      const fil: P2[] = [[0.05, -0.41], [0.085, -0.52], [0.075, -0.63], [0.1, -0.71], [0.16, -0.75], [0.25, -0.79]];
      g.add(taglio(k, dorso, fil, '#8e979e', METAL, 0, 0.032));
      g.add(lastra(k, [[-0.04, -0.52], [-0.11, -0.55], [-0.12, -0.61], [-0.042, -0.62]], 0.024, '#8e979e', METAL));
      for (const [x, y, q] of [[0.02, -0.24, 1], [-0.02, -0.31, -1]] as const) g.add(limb(k, [[x, y, 0.02], [x + q * 0.05, y - 0.01, 0.04], [x + q * 0.1, y + 0.03, 0.03]], [0.005, 0.026, 0.02, 0.003], luce, { n: 5, seg: 5, flat: 0.3, m: { emissive: luce, ei: 0.3 } }));
      return g;
    }
    case 'arco-corna': {
      // due palchi di cervo legati al centro: i rebbi puntano in avanti
      const y = -0.06, CO = '#d9c7a2';
      const g = group(presa(k, y + 0.075, y - 0.075, 0.034, LEATHER, 0.075));
      for (const q of [1, -1]) {
        g.add(limb(k, [[0, y, 0.075], [0, y + q * 0.13, 0.12], [0, y + q * 0.27, 0.09], [0, y + q * 0.38, -0.02], [0, y + q * 0.42, -0.07]], [0.032, 0.029, 0.024, 0.017, 0.01], CO, { n: 9, seg: 7, l: [0.72, 0.95, 1.12, 1.2] }));
        for (const [a, z, l] of [[0.11, 0.115, 0.12], [0.2, 0.115, 0.15], [0.29, 0.075, 0.13]] as const) g.add(spike(k, [[0, y + q * a, z], [0, y + q * (a + 0.05), z + l * 0.55], [0, y + q * (a + 0.045), z + l]], 0.02, CO, { tip: '#f4ecd8' }));
        g.add(k.loft([{ p: [0, y + q * 0.375, -0.012], w: 0.026 }, { p: [0, y + q * 0.4, -0.042], w: 0.024 }], s.trim, undefined, { seg: 6, a: 0.002, b: 0.002 }));
        g.add(limb(k, [[0.02, y + q * 0.06, 0.09], [0.05, y + q * 0.1, 0.1], [0.05, y + q * 0.16, 0.08]], [0.004, 0.018, 0.003], luce, { n: 4, seg: 4, flat: 0.4, m: { emissive: luce, ei: 0.4 } }));
      }
      g.add(at(k.box(0.01, 0.83, 0.01, '#efe6d0', { emissive: luce, ei: 0.4 }), 0, y, -0.066));
      return g;
    }
    case 'remo': {
      // pala larga di remo cerchiata di ferro, chiodi storti sul bordo e un nodo di giunco
      const g = group(asta(k, 0.5, -0.42, 0.027, '#7a6244'), at(k.cyl(0.024, 0.024, 0.15, '#665840', undefined, 7), 0, 0.5, 0, 0, 0, Math.PI / 2));
      const Pa: P2[] = [[-0.03, -0.38], [-0.075, -0.47], [-0.11, -0.6], [-0.115, -0.76], [-0.085, -0.85], [0.085, -0.85], [0.115, -0.76], [0.11, -0.6], [0.075, -0.47], [0.03, -0.38]];
      g.add(lastra(k, Pa, 0.034, '#9a8058'), lastra(k, [[-0.014, -0.38], [-0.014, -0.8], [0.014, -0.8], [0.014, -0.38]], 0.056, '#7a6244'));
      for (const [y, l] of [[-0.52, 0.105], [-0.79, 0.124]] as const) g.add(at(k.box(l * 2, 0.04, 0.048, '#6a7078', METAL), 0, y, 0));
      for (const q of [-1, 1]) for (const [y, x] of [[-0.58, 0.1], [-0.68, 0.106], [-0.78, 0.108]] as const) g.add(spike(k, [[q * x, y, 0], [q * (x + 0.045), y - 0.01, 0], [q * (x + 0.085), y - 0.03, 0]], 0.019, ACCIAIO, { m: METAL, seg: 5 }));
      for (const x of [-0.05, 0.05]) g.add(spike(k, [[x, -0.84, 0], [x, -0.89, 0], [x * 1.1, -0.94, 0]], 0.019, ACCIAIO, { m: METAL, seg: 5 }));
      for (const z of [-0.026, 0.026]) g.add(at(k.sph(0.022, luce, lm, 6), 0, -0.66, z));
      g.add(legature(k, -0.36, 0.036, '#8a9a5a'), limb(k, [[0.03, -0.36, 0.02], [0.07, -0.29, 0.03], [0.06, -0.2, 0.03]], [0.008, 0.011, 0.003], '#8a9a5a', { n: 4, seg: 4 }));
      return g;
    }
    case 'lanterna': {
      // un uncino di ferro in cima all'asta storta, con la gabbia del fuoco fatuo appesa
      const g = group(asta(k, 0.46, -0.36, 0.026, '#6a5a3c'), ghiera(k, -0.34, 0.06, 0.038, IRON, METAL));
      g.add(limb(k, [[0, -0.34, 0], [0.0, -0.52, 0], [0.06, -0.63, 0], [0.16, -0.6, 0], [0.18, -0.52, 0]], [0.026, 0.02, 0.018, 0.015, 0.01], IRON, { n: 9, m: METAL, seg: 6, side: [0, 0, 1] }));
      const lx = 0.18, ly = -0.42;
      g.add(at(k.mesh(new THREE.TorusGeometry(0.022, 0.007, 4, 8), IRON, METAL), lx, -0.505, 0));
      g.add(k.loft([{ p: [lx, ly - 0.075, 0], w: 0.016 }, { p: [lx, ly - 0.05, 0], w: 0.078, l: 1.15 }, { p: [lx, ly - 0.035, 0], w: 0.07 }], IRON, METAL, { seg: 6, a: 0.002, b: 0.002 }));
      g.add(k.loft([{ p: [lx, ly - 0.04, 0], w: 0.045 }, { p: [lx, ly + 0.02, 0], w: 0.056 }, { p: [lx, ly + 0.075, 0], w: 0.044 }], luce, { emissive: luce, ei: 1.1 }, { seg: 6 }));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(filo(k, [lx + Math.cos(a) * 0.064, ly - 0.045, Math.sin(a) * 0.064], [lx + Math.cos(a) * 0.056, ly + 0.085, Math.sin(a) * 0.056], 0.01, IRON, METAL)); }
      g.add(k.loft([{ p: [lx, ly + 0.07, 0], w: 0.066 }, { p: [lx, ly + 0.095, 0], w: 0.06, l: 0.8 }], IRON, METAL, { seg: 6, a: 0.002, b: 0.004 }));
      g.add(limb(k, [[0, -0.24, 0.02], [0.05, -0.16, 0.04], [0.04, -0.05, 0.05]], [0.008, 0.018, 0.004], '#6a8a4a', { n: 4, seg: 4, flat: 0.4 }));
      return g;
    }
    case 'badile': {
      // la pala del becchino affilata sui due lati, con la tomba incisa e il lumino al collo
      const g = group(asta(k, 0.52, -0.44, 0.024, '#4f4048'), at(k.cyl(0.021, 0.021, 0.17, '#6a5a60', undefined, 7), 0, 0.52, 0, 0, 0, Math.PI / 2));
      g.add(k.loft([{ p: [0, -0.38, 0], w: 0.034 }, { p: [0, -0.5, 0], w: 0.042, d: 0.034, l: 1.1 }, { p: [0, -0.6, 0], w: 0.012, d: 0.022, l: 1.2 }], IRON, METAL, { seg: 8 }));
      const met: P2[] = [[0.03, -0.46], [0.125, -0.48], [0.125, -0.68], [0.095, -0.78], [0, -0.87]];
      const pala = [...met, ...met.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
      g.add(lastra(k, pala, 0.012, FILO, METAL), lastra(k, pala.map(([x, y]): P2 => [x * 0.8, -0.63 + (y + 0.63) * 0.84]), 0.024, '#7d7a90', METAL));
      for (const q of [-1, 1]) g.add(at(k.box(0.08, 0.03, 0.05, '#5e5c70', METAL), q * 0.08, -0.475, 0));
      for (const z of [-0.013, 0.013]) g.add(at(k.box(0.014, 0.13, 0.006, luce, lm), 0, -0.68, z), at(k.box(0.07, 0.014, 0.006, luce, lm), 0, -0.655, z));
      g.add(ghiera(k, -0.3, 0.05, 0.034, s.trim, mm));
      return g;
    }
    case 'fenicottero': {
      // si impugna per le zampe
      const g = new THREE.Group(), f = fenicottero().g;
      f.scale.setScalar(0.6);
      f.rotation.x = Math.PI;
      f.position.y = 0.16;
      g.add(f);
      return g;
    }
    case 'campana': {
      // la campana di bronzo appesa a un giogo di legno: bocca larga e batacchio di luce
      const g = group(asta(k, 0.44, -0.42, 0.026, '#5a4636'), ghiera(k, -0.4, 0.05, 0.036, s.trim, mm));
      g.add(limb(k, [[0, -0.42, 0], [-0.12, -0.45, 0], [-0.15, -0.56, 0], [-0.13, -0.64, 0]], [0.026, 0.024, 0.02, 0.016], '#6a5240', { n: 7, seg: 6, side: [0, 0, 1] }), limb(k, [[0, -0.42, 0], [0.12, -0.45, 0], [0.15, -0.56, 0], [0.13, -0.64, 0]], [0.026, 0.024, 0.02, 0.016], '#6a5240', { n: 7, seg: 6, side: [0, 0, 1] }));
      g.add(at(k.cyl(0.013, 0.013, 0.28, IRON, METAL, 6), 0, -0.605, 0, 0, 0, Math.PI / 2));
      g.add(k.loft([{ p: [0, -0.59, 0], w: 0.03, l: 0.9 }, { p: [0, -0.63, 0], w: 0.062, l: 1.1 }, { p: [0, -0.71, 0], w: 0.078 }, { p: [0, -0.78, 0], w: 0.108, l: 1.15 }, { p: [0, -0.8, 0], w: 0.112, l: 0.8 }], s.trim, { metal: 0.6, rough: 0.3, emissive: luce, ei: 0.12 }, { seg: 12, a: 0.002, b: 0.002 }));
      g.add(k.loft([{ p: [0, -0.7, 0], w: 0.083 }, { p: [0, -0.725, 0], w: 0.087 }], shade(s.trim, 0.6), METAL, { seg: 12, a: 0.001, b: 0.001 }));
      g.add(at(k.sph(0.05, luce, lm, 8), 0, -0.82, 0));
      return g;
    }
    case 'piccone': {
      // testa di basalto a due punte con le vene accese
      const g = group(asta(k, 0.14, -0.58, 0.03, '#54382a'), ghiera(k, -0.47, 0.05, 0.044, s.trim, METAL));
      const X: V3 = [0, 0, 1], B = '#4c4448';
      for (const q of [-1, 1]) g.add(limb(k, [[0, -0.58, 0], [q * 0.13, -0.585, 0], [q * 0.24, -0.55, 0], [q * 0.33, -0.47, 0]], [0.062, 0.054, 0.04, 0.006], B, { n: 6, seg: 5, side: X, flat: 0.8, l: [1, 1.1, 1.3] }));
      g.add(k.loft([{ p: [0, -0.5, 0], w: 0.062, d: 0.058, n: 4 }, { p: [0, -0.58, 0], w: 0.082, d: 0.072, n: 4, l: 1.1 }, { p: [0, -0.65, 0], w: 0.055, d: 0.05, n: 4, l: 1.2 }], '#5a5054', undefined, { seg: 6 }));
      for (const q of [-1, 1]) for (const z of [-1, 1]) g.add(limb(k, [[q * 0.06, -0.585, z * 0.056], [q * 0.13, -0.57, z * 0.05], [q * 0.2, -0.575, z * 0.043], [q * 0.27, -0.535, z * 0.03]], [0.012, 0.009, 0.01, 0.003], luce, { m: lm, seg: 4 }));
      return g;
    }
    case 'turibolo': {
      // il braciere forato appeso a tre catenelle, dentro la brace
      const g = group(asta(k, 0.44, -0.42, 0.025, '#54382a'), ghiera(k, -0.4, 0.05, 0.036, s.trim, mm));
      g.add(limb(k, [[0, -0.42, 0], [0.02, -0.53, 0], [0.1, -0.57, 0], [0.16, -0.53, 0]], [0.024, 0.02, 0.016, 0.012], IRON, { n: 7, m: METAL, seg: 6, side: [0, 0, 1] }));
      const x = 0.16, y = -0.36;
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(catena(k, [x, -0.52, 0], [x + Math.cos(a) * 0.075, y - 0.01, Math.sin(a) * 0.075], 4, 0.013, '#a08060')); }
      g.add(k.loft([{ p: [x, y - 0.02, 0], w: 0.088, l: 1.15 }, { p: [x, y + 0.02, 0], w: 0.092 }, { p: [x, y + 0.08, 0], w: 0.064, l: 0.85 }, { p: [x, y + 0.11, 0], w: 0.03, l: 0.8 }, { p: [x, y + 0.135, 0], w: 0.044 }], s.trim, { metal: 0.55, rough: 0.35, emissive: luce, ei: 0.15 }, { seg: 10, a: 0.002, b: 0.002 }));
      for (let i = 0; i < 7; i++) { const a = i * 0.9; g.add(at(k.mesh(new THREE.IcosahedronGeometry(0.032, 0), i % 2 ? luce : '#ffd070', lm), x + Math.cos(a) * 0.046 * (i ? 1 : 0), y - 0.03 - (i ? 0 : 0.022), Math.sin(a) * 0.046 * (i ? 1 : 0))); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(at(k.box(0.02, 0.034, 0.012, luce, lm), x + Math.cos(a) * 0.086, y + 0.036, Math.sin(a) * 0.086, 0, Math.PI / 2 - a, 0)); }
      return g;
    }
    case 'khopesh': {
      // la spada a falcetto del deserto: dritta, poi una pancia larga che torna con la punta a uncino
      const g = group(presa(k, 0.05, -0.13, 0.024, '#7a3a2a'), ghiera(k, 0.065, 0.035, 0.034, s.trim, mm));
      for (const x of [-1, 1]) g.add(limb(k, [[0, -0.145, 0], [x * 0.05, -0.15, 0], [x * 0.085, -0.18, 0]], [0.024, 0.022, 0.012], '#e0b050', { m: mm, seg: 6 }));
      const dorso: P2[] = [[-0.02, -0.15], [-0.022, -0.34], [0.0, -0.44], [0.075, -0.53], [0.09, -0.64], [0.03, -0.75], [-0.05, -0.8]];
      const fil: P2[] = [[0.024, -0.15], [0.03, -0.32], [0.075, -0.4], [0.16, -0.5], [0.18, -0.65], [0.1, -0.79], [-0.05, -0.82]];
      g.add(taglio(k, dorso, fil, '#d8b468', mm, 0, 0.026));
      for (const z of [-0.016, 0.016]) { g.add(at(k.box(0.012, 0.14, 0.006, s.trim, lm), 0.002, -0.26, z)); g.add(at(k.mesh(new THREE.OctahedronGeometry(0.02), luce, lm), 0.125, -0.58, z)); }
      return g;
    }
    case 'cerbottana': {
      // una canna lunghissima fasciata di rosso, il bocchino d'osso e la piuma in punta
      const g = group(k.loft([{ p: [0, 0.32, 0.03], w: 0.036, l: 0.9 }, { p: [0, 0.27, 0.03], w: 0.026 }, { p: [0, -0.2, 0.03], w: 0.025 }, { p: [0, -0.76, 0.03], w: 0.028, l: 1.1 }], '#c8a468', undefined, { seg: 8 }), k.loft([{ p: [0, -0.76, 0.03], w: 0.036 }, { p: [0, -0.8, 0.03], w: 0.038 }], '#e0b050', mm, { seg: 8, a: 0.002, b: 0.002 }));
      g.add(at(k.cyl(0.02, 0.02, 0.006, '#2a1a14', undefined, 8), 0, -0.804, 0.03), k.loft([{ p: [0, 0.345, 0.03], w: 0.044 }, { p: [0, 0.31, 0.03], w: 0.032 }], BONE, undefined, { seg: 8, a: 0.004, b: 0.002 }));
      for (const y of [0.12, -0.14, -0.4, -0.6]) g.add(ghiera(k, y, 0.05, 0.034, s.trim, {}, 0.03));
      g.add(presa(k, 0.05, -0.1, 0.034, LEATHER, 0.03));
      // la faretra di dardi legata sotto
      g.add(k.loft([{ p: [0.055, -0.2, 0.03], w: 0.036 }, { p: [0.058, -0.36, 0.03], w: 0.03, l: 0.85 }], '#7a3a2a', undefined, { seg: 7 }));
      for (let i = 0; i < 3; i++) g.add(limb(k, [[0.04 + i * 0.015, -0.2, 0.02 + (i % 2) * 0.02], [0.04 + i * 0.02, -0.15, 0.02 + (i % 2) * 0.02], [0.04 + i * 0.028, -0.09, 0.02 + (i % 2) * 0.02]], [0.007, 0.017, 0.004], [luce, '#3a8a8a', '#f0dcb0'][i], { seg: 4, flat: 0.5 }));
      for (const q of [-1, 1]) g.add(limb(k, [[q * 0.02, -0.68, 0.03], [q * 0.08, -0.64, 0.03], [q * 0.12, -0.55, 0.03]], [0.006, 0.026, 0.02, 0.003], q > 0 ? s.trim : '#3a8a8a', { n: 5, seg: 4, flat: 0.25 }));
      return g;
    }
    case 'arco-zanne': {
      // due zanne lisce che si guardano, incise di rune fredde, con il nastro di pelliccia
      const y = -0.06, AV = '#ece4d0';
      const g = group(presa(k, y + 0.07, y - 0.07, 0.038, '#4a5a6a', 0.05));
      for (const q of [1, -1]) {
        g.add(limb(k, [[0, y, 0.05], [0, y + q * 0.14, 0.1], [0, y + q * 0.3, 0.07], [0, y + q * 0.42, -0.02], [0, y + q * 0.46, 0.09]], [0.04, 0.04, 0.032, 0.022, 0.005], AV, { n: 11, seg: 8, l: [0.78, 1, 1.12, 1.2] }));
        for (const a of [0.07, 0.1]) g.add(at(k.sph(0.043, a < 0.08 ? '#dfe6ee' : '#c2ccd8', undefined, 6), 0, y + q * a, 0.073));
        for (const [a, z] of [[0.17, 0.1], [0.23, 0.093], [0.29, 0.075]] as const) g.add(ghiera(k, y + q * a, 0.014, 0.041, luce, lm, z));
        g.add(ghiera(k, y + q * 0.395, 0.03, 0.027, s.trim, METAL, 0.0));
      }
      g.add(at(k.box(0.01, 0.8, 0.01, '#dff2ff', { emissive: luce, ei: 0.6 }), 0, y, -0.005));
      return g;
    }
    case 'bipenne': {
      // due mezzelune di ghiaccio e ferro: la più grossa di tutte
      const g = group(asta(k, 0.16, -0.72, 0.03, '#6a5648'), ghiera(k, -0.46, 0.05, 0.042, s.trim, METAL));
      for (const q of [-1, 1]) {
        const dorso: P2[] = [[q * 0.02, -0.52], [q * 0.05, -0.55], [q * 0.05, -0.61], [q * 0.02, -0.65]];
        const fil: P2[] = arco(q * 0.06, -0.585, 0.19, q > 0 ? 1.12 : Math.PI - 1.12, q > 0 ? -1.12 : Math.PI + 1.12, 8);
        g.add(taglio(k, dorso, fil, '#8494a6', METAL, 0, 0.034, luce, { emissive: luce, ei: 0.45, rough: 0.2 }));
      }
      g.add(k.loft([{ p: [0, -0.5, 0], w: 0.044, n: 4 }, { p: [0, -0.585, 0], w: 0.056, n: 4, l: 1.1 }, { p: [0, -0.67, 0], w: 0.044, n: 4 }], IRON, METAL, { seg: 8 }));
      g.add(k.loft([{ p: [0, -0.69, 0], w: 0.036 }, { p: [0, -0.75, 0], w: 0.026 }, { p: [0, -0.84, 0], w: 0.004, l: 1.3 }], mix(luce, '#ffffff', 0.3), { emissive: luce, ei: 0.5, rough: 0.2 }, { seg: 5 }));
      g.add(at(k.sph(0.042, '#e8edf4', undefined, 6), 0, -0.415, 0), presa(k, 0.13, 0.02, 0.036, '#4a6a8a'));
      return g;
    }
    case 'cappello': {
      // un fungo vero cresciuto sul bastone: cappella larga a pois, lamelle accese e due piccoli di lato
      const g = group(limb(k, [[0, 0.44, 0], [0.03, 0.2, 0], [-0.015, -0.1, 0], [0.01, -0.34, 0], [0, -0.52, 0]], [0.022, 0.026, 0.027, 0.032, 0.046], '#e0d2c0', { n: 9, seg: 8, l: [0.7, 0.9, 1.05] }), presa(k, 0.08, -0.1, 0.034, '#7a4a92'));
      const fungo = (x: number, y: number, z: number, r: number) => {
        g.add(k.loft([{ p: [x, y + r * 0.02, z], w: r * 0.3 }, { p: [x, y - r * 0.02, z], w: r * 0.94, l: 1 }, { p: [x, y - r * 0.1, z], w: r * 0.92 }], luce, { emissive: luce, ei: 0.9 }, { seg: 12, a: 0.001, b: 0.001 }));
        g.add(k.loft([{ p: [x, y - r * 0.03, z], w: r, l: 0.75 }, { p: [x, y - r * 0.16, z], w: r * 1.02 }, { p: [x, y - r * 0.5, z], w: r * 0.78, l: 1.12 }, { p: [x, y - r * 0.8, z], w: r * 0.32, l: 1.25 }], s.trim, undefined, { seg: 12, a: 0.001, b: r * 0.06 }));
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, q = i % 2 ? 0.52 : 0.84; g.add(at(k.sph(r * (i % 2 ? 0.13 : 0.1), '#f4e8dc', undefined, 6), x + Math.cos(a) * r * q, y - r * (i % 2 ? 0.66 : 0.38), z + Math.sin(a) * r * q)); }
      };
      fungo(0, -0.52, 0, 0.18);
      for (const [q, y, r] of [[1, -0.3, 0.062], [-1, -0.2, 0.048]] as const) { g.add(limb(k, [[0, y + 0.08, 0], [q * 0.06, y + 0.06, 0.02], [q * 0.085, y, 0.02]], [0.014, 0.013, 0.013], '#e0d2c0', { n: 4, seg: 6 })); fungo(q * 0.085, y, 0.02, r); }
      return g;
    }
    case 'balestra-spore': {
      // fusto di gambo pallido, i flettenti sono due mensole di fungo, il quadrello è un baccello acceso
      const g = group(limb(k, [[0, 0.16, -0.03], [0, 0.02, 0.0], [0, -0.2, 0.03], [0, -0.48, 0.035]], [0.036, 0.03, 0.032, 0.04], '#d8c8b8', { n: 7, seg: 8, l: [0.72, 1, 1.1] }));
      for (const q of [-1, 1]) {
        const f = [[0, -0.5], [0.09, -0.515], [0.19, -0.48], [0.265, -0.4], [0.27, -0.35], [0.2, -0.37], [0.1, -0.41], [0, -0.42]];
        const sp = f.map(([x, y]): P2 => [x * q, y]);
        g.add(lastra(k, sp, 0.032, s.trim, undefined, 0.055), lastra(k, sp.map(([x, y]): P2 => [x * 0.88, -0.435 + (y + 0.435) * 0.6]), 0.046, luce, { emissive: luce, ei: 0.5 }, 0.055));
        for (const [x, y] of [[0.1, -0.485], [0.18, -0.45]] as const) g.add(at(k.sph(0.016, '#f4e8dc', undefined, 6), q * x, y, 0.075));
        g.add(filo(k, [q * 0.26, -0.365, 0.055], [0, -0.22, 0.072], 0.008, '#efe6d0', { emissive: luce, ei: 0.4 }));
      }
      g.add(k.loft([{ p: [0, -0.22, 0.082], w: 0.008 }, { p: [0, -0.5, 0.082], w: 0.012 }, { p: [0, -0.56, 0.082], w: 0.04 }, { p: [0, -0.61, 0.082], w: 0.036, l: 1.2 }, { p: [0, -0.68, 0.082], w: 0.004, l: 1.3 }], mix(luce, '#8af0d8', 0.4), lm, { seg: 7 }));
      for (const [x, y] of [[0.035, -0.08], [-0.035, -0.02]] as const) g.add(at(k.sph(0.022, s.trim, undefined, 6), x, y, 0.01));
      g.add(ghiera(k, -0.46, 0.04, 0.05, '#7a5a72', {}, 0.04));
      return g;
    }
    case 'ancora': {
      // l'ancora intera: fusto, ceppo di legno, due marre con le patte e la cima arrotolata
      const g = group(k.loft([{ p: [0, 0.13, 0], w: 0.026, n: 4 }, { p: [0, -0.3, 0], w: 0.03, n: 4 }, { p: [0, -0.68, 0], w: 0.042, n: 4, l: 1.1 }], '#6a7684', METAL, { seg: 8 }), presa(k, 0.08, -0.12, 0.036, CORDA));
      g.add(at(k.mesh(new THREE.TorusGeometry(0.052, 0.013, 5, 12), '#6a7684', METAL), 0, 0.185, 0));
      g.add(at(k.cyl(0.026, 0.026, 0.3, '#8a5a34', undefined, 7), 0, -0.24, 0, Math.PI / 2, 0, 0), ghiera(k, -0.24, 0.07, 0.044, s.trim, METAL));
      for (const q of [-1, 1]) {
        g.add(limb(k, [[0, -0.68, 0], [q * 0.12, -0.69, 0], [q * 0.21, -0.62, 0], [q * 0.25, -0.5, 0]], [0.046, 0.04, 0.032, 0.016], '#6a7684', { n: 8, m: METAL, seg: 6, side: [0, 0, 1], l: [0.9, 1.25] }));
        g.add(lastra(k, [[q * 0.15, -0.55], [q * 0.27, -0.41], [q * 0.3, -0.57], [q * 0.235, -0.62]], 0.04, '#aab6c4', METAL));
      }
      g.add(k.loft([{ p: [0, -0.68, 0], w: 0.056 }, { p: [0, -0.74, 0], w: 0.036 }, { p: [0, -0.79, 0], w: 0.004, l: 1.3 }], '#aab6c4', METAL, { seg: 6 }));
      for (const y of [-0.4, -0.44, -0.48]) g.add(ghiera(k, y, 0.036, 0.05, CORDA, {}));
      g.add(limb(k, [[0.04, -0.46, 0.03], [0.1, -0.38, 0.05], [0.08, -0.28, 0.05]], [0.014, 0.014, 0.012], CORDA, { n: 5, seg: 5 }));
      for (const z of [-0.045, 0.045]) g.add(at(k.sph(0.024, luce, lm, 7), 0, -0.6, z));
      return g;
    }
    case 'arpione': {
      // fusto di balestra senza archi: una molla di rame spinge un arpione uncinato, con la cima avvolta
      const g = group(k.loft([{ p: [0, 0.17, -0.03], w: 0.03, d: 0.062, n: 3.5, l: 0.8 }, { p: [0, 0.02, 0.0], w: 0.03, d: 0.04, n: 3.5 }, { p: [0, -0.44, 0.02], w: 0.032, d: 0.03, n: 3.5, l: 1.1 }], '#7d5230', undefined, { seg: 8 }));
      g.add(k.loft([{ p: [0, -0.02, 0.068], w: 0.014 }, { p: [0, -0.68, 0.068], w: 0.015 }], ACCIAIO, METAL, { seg: 6 }));
      const n = 40;
      g.add(limb(k, Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2 * 6; return [Math.cos(a) * 0.034, -0.08 - (i / n) * 0.3, 0.068 + Math.sin(a) * 0.034]; }), [0.009, 0.009], s.trim, { m: mm, seg: 4 }));
      g.add(ghiera(k, -0.42, 0.06, 0.048, IRON, METAL, 0.05), ghiera(k, -0.06, 0.05, 0.048, IRON, METAL, 0.05));
      g.add(spike(k, [[0, -0.64, 0.068], [0, -0.73, 0.068], [0, -0.86, 0.068]], 0.036, '#dfe8f0', { m: METAL, flat: 0.6 }));
      for (const q of [-1, 1]) g.add(spike(k, [[q * 0.012, -0.7, 0.068], [q * 0.065, -0.66, 0.068], [q * 0.085, -0.58, 0.068]], 0.02, '#dfe8f0', { m: METAL, seg: 4 }));
      // rocchetto della cima sul fianco
      g.add(at(k.cyl(0.05, 0.05, 0.05, CORDA, undefined, 10), 0.05, -0.2, 0.01, 0, 0, Math.PI / 2), at(k.cyl(0.062, 0.062, 0.012, '#8a5a34', undefined, 10), 0.08, -0.2, 0.01, 0, 0, Math.PI / 2));
      g.add(limb(k, [[0.05, -0.25, 0.02], [0.09, -0.42, 0.05], [0.02, -0.6, 0.068]], [0.008, 0.008, 0.007], CORDA, { n: 6, seg: 4 }), at(k.sph(0.02, luce, lm, 6), 0, -0.42, 0.105));
      g.add(limb(k, [[0, 0.0, -0.03], [0, -0.05, -0.07], [0, -0.1, -0.02]], [0.01, 0.01, 0.008], IRON, { m: METAL, seg: 5 }));
      return g;
    }
    case 'alabarda': {
      // scure, picca e becco di corvo sulla stessa asta, col pennone del valico
      const g = group(asta(k, 0.56, -0.62, 0.024, '#6a5040'), ghiera(k, -0.44, 0.05, 0.036, s.trim, mm));
      const dorso: P2[] = [[0.02, -0.49], [0.05, -0.52], [0.05, -0.6], [0.02, -0.63]];
      const fil: P2[] = [[0.13, -0.44], [0.205, -0.49], [0.225, -0.56], [0.205, -0.63], [0.13, -0.68]];
      g.add(taglio(k, dorso, fil, '#a8b0bc', METAL, 0, 0.026));
      g.add(spike(k, [[-0.02, -0.56, 0], [-0.1, -0.57, 0], [-0.18, -0.5, 0]], 0.034, '#a8b0bc', { m: METAL, flat: 0.7 }));
      g.add(k.loft([{ p: [0, -0.48, 0], w: 0.036, n: 4 }, { p: [0, -0.64, 0], w: 0.036, n: 4 }], IRON, METAL, { seg: 8 }));
      g.add(k.loft([{ p: [0, -0.64, 0], w: 0.026, d: 0.02 }, { p: [0, -0.72, 0], w: 0.042, d: 0.018 }, { p: [0, -0.92, 0], w: 0.004, l: 1.3 }], '#d8e0ea', METAL, { seg: 4 }));
      const ban: P2[] = [[-0.02, -0.4], [-0.19, -0.37], [-0.14, -0.31], [-0.2, -0.24], [-0.02, -0.22]];
      g.add(lastra(k, ban, 0.012, '#2c94a0'), lastra(k, [[-0.04, -0.33], [-0.075, -0.3], [-0.11, -0.33], [-0.075, -0.36]], 0.02, luce, lm));
      return g;
    }
    case 'corno': {
      // il corno enorme cerchiato d'oro: la nota esce accesa dalla bocca
      const g = new THREE.Group();
      const pts: V3[] = [[0.12, 0.1, 0.02], [0.05, 0.02, 0.05], [0.0, -0.1, 0.07], [0.0, -0.24, 0.08], [0.06, -0.37, 0.09], [0.16, -0.45, 0.1]];
      g.add(limb(k, pts, [0.014, 0.026, 0.044, 0.064, 0.086, 0.118], '#e4d2ac', { n: 12, seg: 10, l: [0.6, 0.85, 1.1, 1.15], side: [0, 0, 1], b: 0.001 }));
      const gir = (i: number, r: number, h: number, c: string, m: MatOpt) => { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[Math.min(5, i + 1)]), d = (i === 5 ? a.clone().sub(new THREE.Vector3(...pts[4])) : b.clone().sub(a)).normalize(); return k.loft([{ p: a.clone().addScaledVector(d, -h).toArray() as V3, w: r }, { p: a.clone().addScaledVector(d, h).toArray() as V3, w: r * 1.06 }], c, m, { seg: 12, side: [0, 0, 1], a: 0.001, b: 0.001 }); };
      g.add(gir(5, 0.122, 0.02, s.trim, mm), gir(3, 0.071, 0.018, s.trim, mm), gir(1, 0.034, 0.014, s.trim, mm), gir(0, 0.026, 0.016, s.trim, mm));
      const fuori = new THREE.Vector3(...pts[5]).addScaledVector(new THREE.Vector3(...pts[5]).sub(new THREE.Vector3(...pts[4])).normalize(), 0.024).toArray() as V3;
      const dir = new THREE.Vector3(...pts[5]).sub(new THREE.Vector3(...pts[4])).normalize();
      g.add(k.loft([{ p: new THREE.Vector3(...fuori).addScaledVector(dir, -0.012).toArray() as V3, w: 0.1 }, { p: new THREE.Vector3(...fuori).addScaledVector(dir, 0.006).toArray() as V3, w: 0.094 }], luce, { emissive: luce, ei: 0.95 }, { seg: 12, side: [0, 0, 1], a: 0.001, b: 0.001 }));
      // la tracolla
      g.add(limb(k, [[0.07, 0.05, 0.02], [-0.1, 0.02, 0.0], [-0.15, -0.15, 0.0], [-0.06, -0.26, 0.05]], [0.012, 0.012, 0.012], '#7a3a2a', { n: 9, seg: 4 }));
      return g;
    }
    case 'conchiglia': {
      // una grande chiocciola di mare in cima all'asta, con la bocca d'acqua accesa e i coralli
      const g = group(asta(k, 0.44, -0.44, 0.025, '#7a8a80'), ghiera(k, -0.42, 0.05, 0.038, '#e0b050', mm));
      const giri = 3.1, N = 30;
      const el = (u: number): V3 => { const a = u * Math.PI * 2 * giri, r = 0.012 + Math.pow(u, 1.7) * 0.082; return [Math.cos(a) * r, -0.84 + u * 0.3, Math.sin(a) * r]; };
      g.add(limb(k, Array.from({ length: N + 1 }, (_, i) => el(i / N)), [0.008, 0.026, 0.05, 0.074], s.trim, { seg: 8, l: [1.25, 1.1, 1, 0.92] }));
      for (let i = 0; i < 7; i++) { const u = 0.62 + i * 0.055, p = el(u), a = u * Math.PI * 2 * giri; const c = Math.cos(a), q = Math.sin(a), r = 0.05 + u * 0.02; g.add(spike(k, [[p[0] + c * r * 0.7, p[1], p[2] + q * r * 0.7], [p[0] + c * (r + 0.03), p[1] - 0.012, p[2] + q * (r + 0.03)], [p[0] + c * (r + 0.065), p[1] - 0.035, p[2] + q * (r + 0.065)]], 0.02, '#f8ecd8', { seg: 5 })); }
      const m = el(1);
      g.add(at(k.sph(0.058, luce, lm, 9), m[0] * 1.35, m[1] + 0.01, m[2] + 0.05));
      for (const q of [-1, 1]) g.add(limb(k, [[0, -0.42, 0], [q * 0.07, -0.46, 0.01], [q * 0.12, -0.54, 0]], [0.018, 0.014, 0.006], '#e0705a', { n: 4, seg: 5 }), limb(k, [[q * 0.07, -0.46, 0.01], [q * 0.12, -0.45, 0.02], [q * 0.15, -0.48, 0.02]], [0.011, 0.009, 0.005], '#e0705a', { n: 3, seg: 5 }));
      return g;
    }
    case 'arco-canna': {
      // tre canne legate, dritte e lunghissime, con le foglie in punta: quasi un'asta incordata
      const y = -0.06, C = '#a8b060';
      const g = group(presa(k, y + 0.06, y - 0.06, 0.036, '#3f6a64', 0.09));
      for (const [i, z, l] of [[0, 0.09, 0.5], [1, 0.118, 0.34], [2, 0.064, 0.4]] as const) for (const q of [1, -1]) {
        g.add(limb(k, [[0, y, z], [0, y + q * l * 0.5, z - 0.018], [0, y + q * l, z - 0.14 * (l / 0.5)]], [0.017, 0.015, 0.012], i === 1 ? '#8a9848' : C, { n: 5, seg: 6, l: [0.85, 1, 1.15] }));
        for (const u of [0.3, 0.62]) { const yy = y + q * l * u; g.add(ghiera(k, yy, 0.014, 0.02, '#6f7a38', {}, z - 0.14 * (l / 0.5) * u * u + 0.004)); }
      }
      for (const q of [1, -1]) {
        for (const a of [0.12, 0.25]) g.add(k.loft([{ p: [0, y + q * (a - 0.016), 0.09 - a * 0.1], w: 0.03, d: 0.046 }, { p: [0, y + q * (a + 0.016), 0.088 - a * 0.1], w: 0.03, d: 0.044 }], CORDA, undefined, { seg: 8, side: [1, 0, 0], a: 0.002, b: 0.002 }));
        for (const w2 of [-1, 1]) g.add(limb(k, [[0, y + q * 0.42, -0.005], [w2 * 0.04, y + q * 0.49, 0.05], [w2 * 0.05, y + q * 0.53, 0.13]], [0.006, 0.02, 0.003], luce, { n: 5, seg: 4, flat: 0.35, m: { emissive: luce, ei: 0.3 } }));
      }
      g.add(at(k.box(0.009, 0.99, 0.009, '#efe6d0', { emissive: luce, ei: 0.5 }), 0, y, -0.049));
      return g;
    }
    case 'sega': {
      // lama di sega larga coi denti veri, manico rosso ad anello
      const g = group(presa(k, 0.07, -0.1, 0.026, '#8a5a34'));
      g.add(limb(k, [[0, 0.07, 0], [-0.075, 0.05, 0], [-0.1, -0.03, 0], [-0.08, -0.11, 0], [0, -0.13, 0]], [0.026, 0.024, 0.024, 0.024, 0.028], s.trim, { n: 9, seg: 6, side: [0, 0, 1] }));
      const den: P2[] = [];
      const n = 9;
      for (let i = 0; i < n; i++) { const y = -0.17 - i * 0.068, x = 0.1 - i * 0.004; den.push([x, y], [x + 0.045, y - 0.05]); }
      const corpo: P2[] = [[-0.05, -0.12], [-0.045, -0.5], [-0.01, -0.8], [0.03, -0.83], [0.064, -0.8]];
      g.add(lastra(k, [...corpo, ...[...den].reverse(), [0.06, -0.12]], 0.014, '#dfe5ec', METAL), lastra(k, [[-0.044, -0.13], [-0.04, -0.5], [-0.008, -0.78], [0.05, -0.78], [0.085, -0.18], [0.055, -0.13]], 0.022, '#9aa4b0', METAL));
      g.add(k.loft([{ p: [-0.05, -0.12, 0], w: 0.022 }, { p: [-0.046, -0.5, 0], w: 0.02 }, { p: [-0.012, -0.8, 0], w: 0.014 }], s.trim, METAL, { seg: 6 }));
      for (const z of [-0.014, 0.014]) for (const y of [-0.17, -0.23]) g.add(at(k.sph(0.013, '#e0b050', METAL, 6), 0.02, y, z));
      for (const z of [-0.013, 0.013]) g.add(at(k.box(0.012, 0.3, 0.006, luce, { emissive: luce, ei: 0.7 }), 0.01, -0.48, z, 0, 0, 0.05));
      return g;
    }
    case 'totem': {
      // tre teste intagliate una sull'altra: lupo, gufo con le ali aperte e orso, occhi di luce
      const g = group(asta(k, 0.44, -0.3, 0.027, '#7d5230'));
      const blocco = (y: number, w: number, h: number, c: string) => k.loft([{ p: [0, y + h / 2, 0], w: w * 0.88, d: w * 0.8, n: 4, l: 0.8 }, { p: [0, y, 0], w, d: w * 0.9, n: 4 }, { p: [0, y - h / 2, 0], w: w * 0.9, d: w * 0.82, n: 4, l: 1.15 }], c, undefined, { seg: 8 });
      const T: [number, number, number, string][] = [[-0.36, 0.062, 0.14, '#a8703e'], [-0.51, 0.074, 0.15, '#c08850'], [-0.68, 0.088, 0.18, '#9a6236']];
      for (const [y, w, h, c] of T) {
        g.add(blocco(y, w, h, c), k.loft([{ p: [0, y + h / 2 + 0.008, 0], w: w * 1.02, d: w * 0.92, n: 4 }, { p: [0, y + h / 2 - 0.012, 0], w: w * 1.02, d: w * 0.92, n: 4 }], s.trim, undefined, { seg: 8, a: 0.001, b: 0.001 }));
        for (const z of [-1, 1]) {
          for (const q of [-1, 1]) g.add(at(k.sph(w * 0.2, luce, lm, 6), q * w * 0.42, y - h * 0.12, z * w * 0.82));
          g.add(spike(k, [[0, y + h * 0.05, z * w * 0.7], [0, y + h * 0.1, z * w * 1.15], [0, y + h * 0.28, z * w * 1.4]], w * 0.3, shade(c, 0.72), { seg: 5 }));
        }
      }
      // orecchie del lupo e dell'orso, ali del gufo
      for (const q of [-1, 1]) {
        g.add(limb(k, [[q * 0.05, -0.5, 0], [q * 0.15, -0.53, 0], [q * 0.22, -0.46, 0]], [0.036, 0.034, 0.006], s.trim, { n: 5, seg: 5, flat: 0.45, side: [0, 0, 1] }), limb(k, [[q * 0.06, -0.49, 0.01], [q * 0.12, -0.48, 0.01], [q * 0.17, -0.41, 0.01]], [0.028, 0.024, 0.005], '#e8d0a0', { n: 4, seg: 5, flat: 0.45, side: [0, 0, 1] }));
        g.add(at(k.sph(0.036, '#9a6236', undefined, 7), q * 0.065, -0.775, 0));
      }
      return g;
    }
  }
}


