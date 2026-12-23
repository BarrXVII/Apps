// L'orto del villaggio, da vedere: otto letti rialzati di assi con la terra a solchi, le piante nei
// loro quattro momenti (semi, germogli, piante, frutti), la botte dell'acqua, lo spaventapasseri e
// l'insegna accanto al cancelletto. Le parti ferme sono in due mesh; ogni letto ne ha una sola, che
// si cambia quando la pianta cresce o la terra si bagna. Gocce, terra e luccichii: un solo mazzo di punti.
import * as THREE from 'three';
import { materialeLiquido } from './acqua';
import type { OrtoSpot } from '../game/overworld';
import { Forme, blocco, caso, condivisiMat, masso, ramo, rullo, tornito, type Posa } from './forme';
import { glowTex } from './fxtex';

const LEGNO = '#7a5432', LEGNO_S = '#4e3420', LEGNO_C = '#a07848', PAGLIA = '#e0c070';

/** Foglia piegata a tenda, chiusa sotto: si vede da ogni lato senza facce complanari. */
function foglie(L: [number, number, number, number, number, number, number][]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [x, y, z, dx, dy, dz, w] of L) {
    const l = Math.hypot(dx, dz) || 1;
    const sx = (-dz / l) * w, sz = (dx / l) * w;
    const a = [x - sx * 0.35, y, z - sz * 0.35], b = [x + sx * 0.35, y, z + sz * 0.35];
    const m0 = [x + dx * 0.5 - sx, y + dy * 0.6, z + dz * 0.5 - sz], m1 = [x + dx * 0.5 + sx, y + dy * 0.6, z + dz * 0.5 + sz];
    const c = [x + dx, y + dy, z + dz], up = [x + dx * 0.5, y + dy * 0.6 + w * 0.45, z + dz * 0.5];
    pos.push(...a, ...up, ...m0, ...a, ...b, ...up, ...b, ...m1, ...up, ...m0, ...up, ...c, ...up, ...m1, ...c);
    // sotto
    pos.push(...a, ...m0, ...m1, ...a, ...m1, ...b, ...m0, ...c, ...m1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

type Stadio = 0 | 1 | 2 | 3;
/** 8 posti (due file da quattro) o 4 per le piante grandi */
const POSTI8: [number, number][] = [-0.66, -0.22, 0.22, 0.66].flatMap((x) => [[x, -0.19] as [number, number], [x + 0.04, 0.2] as [number, number]]);
const POSTI4: [number, number][] = [[-0.6, -0.08], [-0.2, 0.1], [0.22, -0.08], [0.62, 0.1]];
const Y = 0.29;
/** le piante sono un po' più grandi del vero: si devono riconoscere dalla distanza di gioco */
const G = 1.4;

const rosetta = (n: number, r: number, h: number, w: number, x: number, y: number, z: number, s: number): [number, number, number, number, number, number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + s * 1.7;
    const k = 0.8 + caso(i, s * 3, 1) * 0.4;
    return [x + Math.cos(a) * 0.02, y, z + Math.sin(a) * 0.02, Math.cos(a) * r * k * G, h * k * G, Math.sin(a) * r * k * G, w * G];
  });

const GIOVANE = '#8ac85a';
function germogli(F: Forme, posti: [number, number][], c = GIOVANE) {
  posti.forEach(([x, z], i) => F.pezzo(foglie(rosetta(2 + (i % 2), 0.08, 0.1, 0.035, x, Y, z, i)), 0, 0, 0, c, { p: { giu: 0.8, su: 1.25 } }));
}

const PIANTE: Record<string, (F: Forme, s: Stadio) => void> = {
  erbe(F, s) {
    if (s < 2) return germogli(F, POSTI8);
    POSTI8.forEach(([x, z], i) => {
      const h = s === 3 ? 0.36 : 0.25;
      F.pezzo(foglie([...rosetta(7, 0.13, h * 0.7, 0.03, x, Y, z, i), ...rosetta(5, 0.06, h, 0.028, x, Y + 0.02, z, i + 9)]), 0, 0, 0, i % 3 === 0 ? '#6a9a6e' : i % 3 === 1 ? '#7ab050' : '#93b87c', { p: { giu: 0.7, su: 1.25 } });
      if (s === 3) for (let k = 0; k < 3; k++) F.pezzo(masso(k + i, 0.042, 0.075, 0.042, 8), x + (k - 1) * 0.08, Y + h * G - 0.02 - (k % 2) * 0.05, z + (k % 2) * 0.05 - 0.02, i % 2 ? '#b48ae0' : '#8aa8f0', { ombra: false });
    });
  },
  carota(F, s) {
    if (s < 2) return germogli(F, POSTI8, '#7ac058');
    POSTI8.forEach(([x, z], i) => {
      const h = s === 3 ? 0.34 : 0.22;
      F.pezzo(foglie([...rosetta(6, 0.12, h, 0.024, x, Y, z, i), ...rosetta(4, 0.05, h * 1.15, 0.02, x, Y, z, i + 5)]), 0, 0, 0, i % 2 ? '#5aa84a' : '#6cba56', { p: { giu: 0.75, su: 1.25 } });
      if (s === 3) F.pezzo(tornito([[0.07, -0.04], [0.085, 0.03], [0.045, 0.08], [0, 0.09]], 7), x, Y, z + 0.02, '#f08a2e');
    });
  },
  cipolla(F, s) {
    if (s < 2) return germogli(F, POSTI8, '#9ac870');
    POSTI8.forEach(([x, z], i) => {
      const h = s === 3 ? 0.46 : 0.34;
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6 + i;
        F.pezzo(ramo([[x, Y, z], [x + Math.cos(a) * 0.04, Y + h * 0.55, z + Math.sin(a) * 0.04], [x + Math.cos(a) * 0.13, Y + h * (0.9 + (k % 2) * 0.12), z + Math.sin(a) * 0.13]], [0.03, 0.028, 0.005], 4), 0, 0, 0, k % 2 ? '#6aa860' : '#82bc6c', { ombra: false });
      }
      if (s === 3) F.pezzo(tornito([[0, -0.03], [0.095, -0.01], [0.105, 0.04], [0.045, 0.1], [0, 0.12]], 8), x, Y, z, '#b04a7a', { p: { su: 1.3 } });
    });
  },
  grano(F, s) {
    const posti: [number, number][] = [];
    for (let i = 0; i < 24; i++) posti.push([-0.79 + (i % 8) * 0.225 + (caso(i, 2) - 0.5) * 0.1, -0.24 + Math.floor(i / 8) * 0.24 + (caso(i, 5) - 0.5) * 0.08]);
    if (s < 2) return germogli(F, posti, '#9cc860');
    posti.forEach(([x, z], i) => {
      const h = (s === 3 ? 0.7 : 0.48) * (0.88 + caso(i, 7) * 0.24);
      const lx = (caso(i, 9) - 0.5) * 0.12;
      const c = s === 3 ? (i % 2 ? '#e0b850' : '#c89a3a') : '#8ab84e';
      F.pezzo(ramo([[x, Y, z], [x + lx * 0.4, Y + h * 0.6, z], [x + lx, Y + h, z + 0.02]], [0.018, 0.016, 0.012], 3), 0, 0, 0, c, { ombra: i % 3 === 0 });
      F.pezzo(foglie([[x, Y + h * 0.25, z, 0.14 * (i % 2 ? 1 : -1), 0.13, 0.04, 0.028]]), 0, 0, 0, c, { ombra: false });
      if (s === 3) F.pezzo(tornito([[0, -0.02], [0.045, 0.03], [0.055, 0.11], [0.03, 0.2], [0, 0.27]], 5), x + lx, Y + h - 0.02, z + 0.02, i % 2 ? '#f4d470' : '#e6bc4c', { rz: -lx * 2, rx: 0.15 });
    });
  },
  fragole(F, s) {
    if (s < 2) return germogli(F, POSTI8);
    POSTI8.forEach(([x, z], i) => {
      F.pezzo(foglie([...rosetta(6, 0.17, 0.1, 0.055, x, Y, z, i), ...rosetta(3, 0.08, 0.17, 0.05, x, Y, z, i + 4)]), 0, 0, 0, i % 2 ? '#4e9a48' : '#5faa50', { p: { giu: 0.75, su: 1.2 } });
      for (let k = 0; k < (s === 3 ? 3 : 2); k++) {
        const a = k * 2.2 + i * 1.3;
        const px = x + Math.cos(a) * 0.17, pz = z + Math.sin(a) * 0.14 + 0.03;
        if (s === 3) F.pezzo(tornito([[0, -0.085], [0.042, -0.045], [0.07, 0.015], [0.048, 0.048], [0, 0.048]], 7), px, Y + 0.11, pz, '#e8303e', { p: { su: 1.35 } });
        else F.pezzo(tornito([[0, 0], [0.065, 0.015], [0, 0.03]], 5), px, Y + 0.2, pz, '#fff6ee', { ombra: false });
      }
    });
  },
  pomodoro(F, s) {
    if (s < 2) return germogli(F, POSTI4);
    POSTI4.forEach(([x, z], i) => {
      const h = s === 3 ? 0.78 : 0.54;
      F.pezzo(rullo(0.018, 0.018, h + 0.12, 5), x, Y + (h + 0.12) / 2, z, LEGNO_C, { f: 'legno' });
      F.pezzo(ramo([[x + 0.02, Y, z], [x - 0.04, Y + h * 0.4, z + 0.03], [x + 0.03, Y + h * 0.75, z + 0.02], [x, Y + h, z]], [0.02, 0.018, 0.015, 0.008], 4), 0, 0, 0, '#5a8a3a');
      const L: [number, number, number, number, number, number, number][] = [];
      for (let k = 0; k < 4; k++) L.push(...rosetta(4, 0.17 - k * 0.02, 0.03, 0.05, x, Y + h * (0.28 + k * 0.23), z, i * 2 + k));
      F.pezzo(foglie(L), 0, 0, 0, i % 2 ? '#4c9240' : '#5aa04a', { p: { giu: 0.75, su: 1.2 } });
      for (let k = 0; k < (s === 3 ? 5 : 3); k++) {
        const a = k * 1.9 + i;
        F.pezzo(masso(k + i * 3, s === 3 ? 0.085 : 0.052, s === 3 ? 0.078 : 0.048, s === 3 ? 0.085 : 0.052, 13), x + Math.cos(a) * 0.14, Y + h * (0.2 + k * 0.16), z + Math.abs(Math.sin(a)) * 0.13 + 0.05, s === 3 ? (k === 3 ? '#f08a3a' : '#e23c28') : '#a8c860', { p: { su: 1.3 } });
      }
    });
  },
  cavolo(F, s) {
    if (s < 2) return germogli(F, POSTI4, '#6ab88a');
    POSTI4.forEach(([x, z], i) => {
      const r = s === 3 ? 0.21 : 0.14;
      F.pezzo(foglie(rosetta(7, r, r * 0.42, 0.1, x, Y, z, i)), 0, 0, 0, '#3f8a62', { p: { giu: 0.75, su: 1.25 } });
      F.pezzo(foglie(rosetta(6, r * 0.68, r * 0.85, 0.085, x, Y + 0.02, z, i + 3)), 0, 0, 0, '#5aa87c', { p: { giu: 0.8, su: 1.25 } });
      F.pezzo(masso(i + 4, r * 0.66, r * 0.6, r * 0.66, 15), x, Y + r * 0.55, z, '#a8dcb4');
    });
  },
  zucca(F, s) {
    if (s < 2) return germogli(F, POSTI4);
    F.pezzo(ramo([[-0.78, Y + 0.02, -0.1], [-0.35, Y + 0.05, 0.12], [0.1, Y + 0.03, -0.14], [0.5, Y + 0.05, 0.1], [0.8, Y + 0.02, -0.05]], [0.022, 0.026, 0.026, 0.022, 0.01], 5), 0, 0, 0, '#5a8a3a');
    const L: [number, number, number, number, number, number, number][] = [];
    for (let k = 0; k < 9; k++) {
      const x = -0.76 + k * 0.19, z = (k % 2 ? 0.2 : -0.22) + (caso(k, 3) - 0.5) * 0.1;
      L.push(...rosetta(3, 0.17, 0.1, 0.09, x, Y + 0.02, z, k));
    }
    F.pezzo(foglie(L), 0, 0, 0, '#4f9446', { p: { giu: 0.75, su: 1.25 } });
    for (const [x, z, r] of [[-0.42, 0.04, 0.29], [0.44, 0.02, 0.25]]) {
      const k = s === 3 ? 1 : 0.42;
      // spicchi: sei grumi attorno al centro, non una palla
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        F.pezzo(masso(i + 2, r * 0.56 * k, r * 0.72 * k, r * 0.56 * k, 14), x + Math.cos(a) * r * 0.5 * k, Y + r * 0.62 * k, z + Math.sin(a) * r * 0.5 * k, s === 3 ? (i % 2 ? '#f0902a' : '#e07a1c') : '#a8b84a', { p: { giu: 0.7, su: 1.25 } });
      }
      F.pezzo(ramo([[x, Y + r * 1.15 * k, z], [x + 0.02, Y + r * 1.5 * k, z], [x + 0.08 * k, Y + r * 1.65 * k, z + 0.02]], [0.036 * k, 0.026 * k, 0.018 * k], 5), 0, 0, 0, '#5a7a34');
    }
  },
};

const cache = new Map<string, THREE.BufferGeometry>();
/** La terra del letto (asciutta o bagnata) con le sue piante: una geometria sola, tenuta da parte. */
function lettoGeo(c: string | undefined, s: number, wet: boolean): THREE.BufferGeometry {
  const key = `${c ?? ''}:${s}:${wet ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const F = new Forme();
  const terra = wet ? '#432a1b' : '#70492a', solco = wet ? '#2e1c12' : '#4e331e';
  F.pezzo(blocco(1.76, 0.2, 0.74, 0.03), 0, 0.14, 0, solco, { f: 'pietra', ombra: false });
// tre porche di terra zappata fra i solchi, con le zolle rotte e qualche sassolino
  const T = wet ? ['#4a2f1e', '#573824', '#3d2618'] : ['#7a5230', '#8c6140', '#684526'];
  for (const z of [-0.22, 0, 0.22]) F.pezzo(ramo([[-0.86, 0.2, z], [-0.45, 0.225, z + 0.015], [0.1, 0.215, z - 0.015], [0.5, 0.23, z + 0.01], [0.86, 0.2, z]], [0.06, 0.095, 0.09, 0.095, 0.06], 7), 0, 0, 0, terra, { f: 'pietra', ombra: false, p: { giu: 0.7, su: 1.15 } });
  for (let i = 0; i < 74; i++) {
    const z = (caso(i, 2, 9) - 0.5) * 0.64, x = (caso(i, 7, 4) - 0.5) * 1.64, k = 0.026 + caso(i, 5, 1) * 0.034;
    // a filo della porca più vicina: le zolle stanno sulla cresta e rotolano nei solchi
    const dz = Math.min(0.09, Math.abs(z - Math.max(-1, Math.min(1, Math.round(z / 0.22))) * 0.22));
    F.pezzo(masso(i, k * 1.35, k * 0.75, k, 9), x, 0.215 + Math.sqrt(0.0083 - dz * dz), z, i % 13 === 0 ? '#9a9080' : T[i % 3], { f: 'pietra', ombra: false, ry: i, p: { giu: 0.6, su: 1.3 } });
  }
  if (c && s === 0) {
    // appena seminato: mucchietti smossi con il seme che si intravede
    for (const [x, z] of POSTI8) {
      F.pezzo(masso(Math.round(x * 20), 0.075, 0.035, 0.07, 11), x, 0.3, z, wet ? '#5a3a26' : '#a07848', { ombra: false });
      F.pezzo(masso(3, 0.018, 0.014, 0.018, 7), x + 0.02, 0.335, z + 0.02, '#f0e0b0', { ombra: false });
    }
  } else if (c && s > 0) PIANTE[c]?.(F, s as Stadio);
  const g = F.fondi()!;
  g.userData.shared = true;
  cache.set(key, g);
  return g;
}

function fermi(d: OrtoSpot): THREE.Group {
  const g = new THREE.Group();
  const F = new Forme(), M = new Forme();
  for (const l of d.letti) {
    const x = l.x + 1, z = l.y + 0.5;
    // cornice di assi coi paletti agli angoli
    for (const q of [-1, 1]) {
      F.asse(1.96, 0.25, 0.09, x, 0.125, z + q * 0.42, q > 0 ? LEGNO : LEGNO_S);
      F.asse(0.09, 0.25, 0.78, x + q * 0.93, 0.125, z, LEGNO_S);
      for (const w of [-1, 1]) F.pezzo(tornito([[0, 0], [0.06, 0], [0.06, 0.3], [0, 0.36]], 6), x + q * 0.94, 0, z + w * 0.42, LEGNO_C, { f: 'legno' });
    }
  }
  // sentierino di lastre fra i letti, dal cancelletto in su
  for (let i = 0; i < 9; i++) F.pezzo(masso(i + 3, 0.34 + caso(i, 1) * 0.1, 0.035, 0.26 + caso(i, 2) * 0.08, 14), d.varco.x + 0.95 + (i % 2 ? 0.34 : -0.34) * (i > 6 ? 0.4 : 1), 0.02, d.varco.y + 0.7 - i * 0.78, i % 2 ? '#a89e8c' : '#968c7c', { f: 'pietra', ombra: false });
  // la botte dell'acqua, con l'annaffiatoio appoggiato
  {
    const x = d.x0 + 1.5, z = d.y0 + 1.5;
    F.pezzo(tornito([[0, 0], [0.27, 0], [0.34, 0.26], [0.34, 0.46], [0.29, 0.72], [0.24, 0.72], [0.24, 0.64], [0, 0.64]], 12), x, 0, z, '#8a5c36', { f: 'legno' });
    for (const [y, r] of [[0.12, 0.315], [0.36, 0.352], [0.6, 0.325]]) M.pezzo(tornito([[r - 0.02, -0.025], [r, -0.02], [r, 0.02], [r - 0.02, 0.025]], 12), x, y, z, '#5a5a64');
    const h2o = new THREE.Mesh(new THREE.CircleGeometry(0.238, 16).rotateX(-Math.PI / 2), materialeLiquido('vasca', '#6ab4dc', 1));
    h2o.position.set(x, 0.655, z);
    g.add(h2o);
    annaffiatoio(M, x + 0.5, 0, z + 0.34, 0.6);
  }
  // spaventapasseri: croce di pali, camicia, mani di paglia, testa di sacco e cappellaccio
  {
    const x = d.x0 + d.w - 1.5, z = d.y0 + 1.5;
    F.pezzo(ramo([[x, 0, z], [x + 0.02, 0.8, z], [x, 1.5, z]], [0.05, 0.045, 0.04], 6), 0, 0, 0, LEGNO_S, { f: 'legno' });
    F.pezzo(ramo([[x - 0.56, 1.06, z + 0.02], [x, 1.12, z], [x + 0.56, 1.02, z + 0.02]], [0.035, 0.04, 0.035], 5), 0, 0, 0, LEGNO_S, { f: 'legno' });
    F.pezzo(tornito([[0.24, 0], [0.22, 0.06], [0.15, 0.24], [0.17, 0.44], [0.1, 0.54], [0, 0.55]], 9, 1, 0.72), x, 0.62, z, '#3f6a8a');
    F.pezzo(tornito([[0.165, 0], [0.172, 0.03], [0.165, 0.06]], 9, 1, 0.76), x, 0.84, z, '#c8a050');
    for (const q of [-1, 1]) {
      F.pezzo(ramo([[x + q * 0.12, 1.1, z], [x + q * 0.32, 1.08, z + 0.02], [x + q * 0.44, 1.05, z + 0.02]], [0.085, 0.08, 0.09], 7), 0, 0, 0, '#4a7898');
      for (let k = 0; k < 5; k++) F.pezzo(ramo([[x + q * 0.44, 1.05, z + 0.02], [x + q * 0.58, 1.0 + (k - 2) * 0.05, z + 0.02 + (k % 2) * 0.05], [x + q * 0.66, 0.97 + (k - 2) * 0.07, z + 0.05]], [0.012, 0.01, 0.003], 3), 0, 0, 0, PAGLIA, { ombra: false });
    }
    F.pezzo(foglie(Array.from({ length: 9 }, (_, i) => [x + Math.cos(i * 0.7) * 0.16, 0.64, z + Math.sin(i * 0.7) * 0.12, Math.cos(i * 0.7) * 0.06, -0.14, Math.sin(i * 0.7) * 0.06, 0.022] as [number, number, number, number, number, number, number])), 0, 0, 0, PAGLIA, { ombra: false });
    F.pezzo(masso(6, 0.17, 0.18, 0.16, 18), x, 1.36, z + 0.01, '#d8bc8a');
    F.pezzo(tornito([[0.1, 0], [0.13, 0.02], [0.1, 0.04]], 8), x, 1.18, z, '#8a5a30');
    for (const q of [-1, 1]) F.pezzo(masso(2, 0.026, 0.03, 0.014, 8), x + q * 0.065, 1.39, z + 0.155, '#2a1a14', { ombra: false });
    F.pezzo(ramo([[x - 0.07, 1.31, z + 0.15], [x, 1.285, z + 0.165], [x + 0.07, 1.31, z + 0.15]], [0.009, 0.011, 0.007], 4), 0, 0, 0, '#6a2a20', { ombra: false });
    F.pezzo(tornito([[0, 0], [0.32, 0.0], [0.33, 0.02], [0.17, 0.05], [0.15, 0.2], [0.09, 0.27], [0, 0.26]], 10), x, 1.47, z, '#8a6430', { rz: 0.12, rx: -0.08 });
    F.pezzo(tornito([[0.165, 0], [0.17, 0.03], [0.16, 0.05]], 10), x, 1.525, z, '#a83a34', { rz: 0.12, rx: -0.08 });
  }
  // l'insegna appesa al palo del cancelletto
  {
    const x = d.varco.x - 0.5, z = d.varco.y + 1.02;
    F.pezzo(ramo([[x - 0.52, 0, z], [x - 0.5, 0.7, z], [x - 0.52, 1.42, z]], [0.065, 0.055, 0.05], 6), 0, 0, 0, LEGNO_S, { f: 'legno' });
    F.pezzo(ramo([[x - 0.6, 1.3, z], [x, 1.33, z], [x + 0.42, 1.3, z]], [0.036, 0.036, 0.024], 5), 0, 0, 0, LEGNO_S, { f: 'legno' });
    for (const q of [-0.24, 0.26]) M.pezzo(rullo(0.011, 0.011, 0.14, 4), x + q, 1.25, z, '#5a5a64', { ombra: false });
    F.asse(0.78, 0.4, 0.06, x + 0.02, 0.99, z, LEGNO_C);
    for (const q of [-1, 1]) F.asse(0.84, 0.05, 0.08, x + 0.02, 0.99 + q * 0.2, z, LEGNO);
    // la carota dipinta in rilievo
    F.pezzo(tornito([[0, -0.15], [0.055, 0.02], [0.05, 0.06], [0, 0.075]], 7, 1, 0.45), x - 0.02, 0.98, z + 0.05, '#f0842a', { rz: 0.7 });
    F.pezzo(foglie([[x - 0.07, 1.03, z + 0.05, -0.12, 0.08, 0.02, 0.03], [x - 0.07, 1.03, z + 0.05, -0.06, 0.13, 0.02, 0.03], [x - 0.07, 1.03, z + 0.05, -0.15, 0.02, 0.02, 0.025]]), 0, 0, 0, '#4a9a40', { ombra: false });
  }
  // un cesto di verdura accanto all'entrata
  {
    const x = d.varco.x + 2.55, z = d.varco.y + 0.85;
    F.pezzo(tornito([[0, 0], [0.19, 0], [0.26, 0.2], [0.27, 0.23], [0.22, 0.22], [0, 0.16]], 10), x, 0, z, '#b08a50', { f: 'legno' });
    for (const [dx, dz, c, r] of [[-0.1, 0.02, '#e23c28', 0.08], [0.09, -0.06, '#e23c28', 0.075], [0.03, 0.1, '#a8dcb4', 0.09], [-0.02, -0.1, '#f0902a', 0.085]] as const) F.pezzo(masso(Math.round(r * 90), r, r * 0.9, r, 13), x + dx, 0.23, z + dz, c);
    F.pezzo(ramo([[x - 0.23, 0.21, z], [x - 0.14, 0.44, z], [x + 0.14, 0.44, z], [x + 0.23, 0.21, z]], [0.018, 0.02, 0.02, 0.018], 5), 0, 0, 0, '#8a6430', { f: 'legno' });
  }
  const C = condivisiMat();
  for (const m of [F.mesh(C.solido), M.mesh(C.metallo)]) if (m) g.add(m);
  return g;
}

/** Annaffiatoio di latta: corpo panciuto, manico ad arco, becco con la rosa. */
function annaffiatoio(F: Forme, x: number, y: number, z: number, ry: number) {
  const P = (g: THREE.BufferGeometry, c: string, o: Posa = {}) => F.pezzo(g.rotateY(ry), x, y, z, c, o);
  P(tornito([[0, 0], [0.13, 0], [0.14, 0.03], [0.135, 0.2], [0.09, 0.24], [0.08, 0.23], [0, 0.18]], 10), '#8fb0b8');
  P(tornito([[0.14, 0], [0.147, 0.012], [0.14, 0.024]], 10).translate(0, 0.1, 0), '#c8a050', { ombra: false });
  P(ramo([[0.1, 0.05, 0], [0.24, 0.16, 0], [0.33, 0.3, 0]], [0.034, 0.024, 0.02], 6), '#7a9aa4');
  P(tornito([[0, 0], [0.055, 0], [0.02, -0.06], [0, -0.06]], 8).rotateZ(-0.9).translate(0.35, 0.32, 0), '#c8a050');
  P(ramo([[-0.11, 0.05, 0], [-0.24, 0.13, 0], [-0.2, 0.28, 0], [-0.04, 0.33, 0], [0.06, 0.24, 0]], [0.014, 0.017, 0.018, 0.017, 0.013], 5), '#7a9aa4');
}

/** L'annaffiatoio da tenere in mano (attaccato al braccio destro). */
export function buildAnnaffiatoio(): THREE.Group {
  const F = new Forme();
  annaffiatoio(F, 0, 0, 0, 0);
  const g = new THREE.Group();
  const m = F.mesh(condivisiMat().metallo)!;
  // il becco guarda avanti, il manico sta nella mano
  m.rotation.y = -Math.PI / 2;
  m.position.set(0, -0.3, 0.04);
  g.add(m);
  return g;
}

export interface LettoVista {
  c?: string;
  s: number;
  wet: boolean;
}

const N = 180;
const VIA = -999;

export class OrtoLayer {
  group = new THREE.Group();
  private letti: { m: THREE.Mesh; key: string; c?: string; s: number; pop: number; x: number; z: number }[] = [];
  private pts: THREE.Points;
  private pos = new Float32Array(N * 3);
  private col = new Float32Array(N * 3);
  private vel = new Float32Array(N * 3);
  private life = new Float32Array(N);
  private grav = new Float32Array(N);
  private next = 0;
  private vivi = 0;
  private t = 0;
  private glint = 0;
  private c = new THREE.Color();

  constructor(readonly spot: OrtoSpot) {
    this.group.add(fermi(spot));
    const M = condivisiMat().solido;
    for (const l of spot.letti) {
      const m = new THREE.Mesh(lettoGeo(undefined, -1, false), M);
      m.position.set(l.x + 1, 0, l.y + 0.5);
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
      this.letti.push({ m, key: '', s: -1, pop: 1, x: l.x + 1, z: l.y + 0.5 });
    }
    const g = new THREE.BufferGeometry();
    this.pos.fill(VIA);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pts = new THREE.Points(g, puntiMat());
    this.pts.frustumCulled = false;
    this.pts.visible = false;
    this.group.add(this.pts);
  }

  /** Aggiorna un letto; se è cambiato davvero (non al primo sguardo) lo si vede: terra, acqua, foglie. */
  set(i: number, v: LettoVista) {
    const l = this.letti[i];
    if (!l) return;
    const key = `${v.c ?? ''}:${v.s}:${v.wet}`;
    if (l.key === key) return;
    const first = !l.key;
    const wasWet = l.key.endsWith('true');
    const c0 = l.c, s0 = l.s;
    l.key = key;
    l.c = v.c;
    l.s = v.s;
    l.m.geometry = lettoGeo(v.c, v.s, v.wet);
    if (first) return;
    if (c0 && !v.c) this.foglieVia(i);
    else if (!c0 && v.c) this.zolle(i);
    else if (s0 !== v.s) l.pop = 0;
    if (v.wet && !wasWet) this.spruzzi(i, 16);
  }

  private punto(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, grav: number, color: string) {
    const i = this.next;
    this.next = (this.next + 1) % N;
    const o = i * 3;
    this.pos[o] = x;
    this.pos[o + 1] = y;
    this.pos[o + 2] = z;
    this.vel[o] = vx;
    this.vel[o + 1] = vy;
    this.vel[o + 2] = vz;
    this.life[i] = life;
    this.grav[i] = grav;
    this.c.set(color);
    this.col[o] = this.c.r;
    this.col[o + 1] = this.c.g;
    this.col[o + 2] = this.c.b;
    this.vivi = Math.max(this.vivi, life);
  }
  /** goccia che parte dal becco e cade ad arco su un punto del letto */
  getto(x: number, y: number, z: number, i: number) {
    const l = this.letti[i];
    const tx = l.x + (Math.random() - 0.5) * 1.5, tz = l.z + (Math.random() - 0.5) * 0.5;
    const T = 0.34 + Math.random() * 0.12, g = 7;
    this.punto(x, y, z, (tx - x) / T, (0.3 - y) / T + (g * T) / 2, (tz - z) / T, T, g, Math.random() < 0.3 ? '#f4fdff' : '#9fd8ff');
  }
  spruzzi(i: number, n = 6) {
    const l = this.letti[i];
    for (let k = 0; k < n; k++) this.punto(l.x + (Math.random() - 0.5) * 1.6, 0.32, l.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.7, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.2, 6, '#9fdcff');
  }
  private zolle(i: number) {
    const l = this.letti[i];
    for (let k = 0; k < 18; k++) this.punto(l.x + (Math.random() - 0.5) * 1.6, 0.3, l.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.1, 1 + Math.random(), (Math.random() - 0.5) * 1.1, 0.45 + Math.random() * 0.2, 6, k % 3 ? '#a87a48' : '#e8d8a0');
  }
  private foglieVia(i: number) {
    const l = this.letti[i];
    for (let k = 0; k < 30; k++) this.punto(l.x + (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 0.3, l.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.8, 1.5 + Math.random() * 1.4, (Math.random() - 0.5) * 1.8, 0.7 + Math.random() * 0.4, 3.4, ['#8ae05a', '#c8f080', '#ffe08a'][k % 3]);
  }

  /** `near`: l'eroe è abbastanza vicino da vederlo (altrimenti non si disegna né si muove niente). */
  tick(dt: number, near: boolean, vento = 1) {
    if (this.group.visible !== near) this.group.visible = near;
    if (!near) return;
    this.t += dt;
    for (let i = 0; i < this.letti.length; i++) {
      const l = this.letti[i];
      if (l.pop < 1) {
        // la pianta spunta con un piccolo rimbalzo, a volume costante
        l.pop = Math.min(1, l.pop + dt * 1.6);
        const e = 1 + Math.sin(l.pop * Math.PI * 3) * 0.16 * (1 - l.pop);
        l.m.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e));
      }
      // respiro del vento: un filo di inclinazione, ognuno coi suoi tempi
      if (l.s > 0) l.m.rotation.x = Math.sin(this.t * 1.3 + i * 0.9) * 0.012 * vento;
    }
    // i letti pronti luccicano: qualche favilla d'oro che sale piano
    this.glint -= dt;
    if (this.glint <= 0) {
      this.glint = 0.16;
      const l = this.letti[Math.floor(Math.random() * this.letti.length)];
      if (l.s === 3) this.punto(l.x + (Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 0.2, l.z + (Math.random() - 0.5) * 0.5, 0, 0.35 + Math.random() * 0.25, 0, 0.9 + Math.random() * 0.4, -0.1, '#ffe08a');
    }
    if (this.vivi <= 0) {
      if (this.pts.visible) this.pts.visible = false;
      return;
    }
    this.pts.visible = true;
    this.vivi -= dt;
    for (let i = 0; i < N; i++) {
      if (this.life[i] <= 0) continue;
      const o = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.pos[o + 1] = VIA;
        continue;
      }
      this.vel[o + 1] -= this.grav[i] * dt;
      this.pos[o] += this.vel[o] * dt;
      this.pos[o + 1] += this.vel[o + 1] * dt;
      this.pos[o + 2] += this.vel[o + 2] * dt;
      if (this.life[i] < 0.25) {
        const k = Math.max(0, 1 - dt * 6);
        this.col[o] *= k;
        this.col[o + 1] *= k;
        this.col[o + 2] *= k;
      }
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    this.pts.geometry.attributes.color.needsUpdate = true;
  }

  /** Per warmUp: gli stessi materiali, un pezzo ciascuno. */
  static warmObjects(): THREE.Object3D[] {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    return [new THREE.Points(g, puntiMat()), buildAnnaffiatoio()];
  }
}

let punti: THREE.PointsMaterial | null = null;
function puntiMat() {
  if (!punti) {
    punti = new THREE.PointsMaterial({ size: 0.21, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex(), toneMapped: false });
    punti.userData.steady = punti.userData.shared = true;
  }
  return punti;
}
