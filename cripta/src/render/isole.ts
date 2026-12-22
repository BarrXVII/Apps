// Quello che c'è sulle isole e sulla costa: il pontile e il capanno di Nerina, il faro, il galeone
// spezzato, le grandi conche e l'ostrica del santuario, la tomba nel cerchio di pietre, gli scogli,
// le palme, Nonna Marea. Il fermo è fuso a colori per vertice con i materiali del mondo costruito;
// si muovono solo il fascio del faro, il guscio dell'ostrica, le casse alla deriva e la tartaruga.
import * as THREE from 'three';
import type { OverworldData } from '../game/overworld';
import { rivaAt, type Isola, type IsolaId } from '../game/mare';
import { tartaruga } from '../game/isole';
import { blocco, caso, condivisiMat, cristallo, dipingi, fattoMat, Forme, luceMat, masso, ramo, rullo, tornito, unisci } from './forme';
import { Lato, porta, finestra, tetto, timpano, vesti, type Falda } from './edifici';
import { glowTex } from './fxtex';
import { leafTex } from './worldtex';
import type { OverworldScene } from './overworld';
import { pelo, type MareVista } from './mare';

type P3 = [number, number, number];
const TAU = Math.PI * 2;

/** tavole del fasciame di un relitto fra due ordinate, con quelle che mancano */
function relitto(F: Forme, o: { x: number; z: number; ry: number; rz: number; rx: number; y: number; L: number; larg: (u: number) => number; alt: (u: number) => number; corsi: number; manca: (u: number, t: number, s: number) => boolean; seme: number; lati?: number[] }) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx, o.ry, o.rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const v = new THREE.Vector3();
  const w = (p: P3): P3 => {
    v.set(...p).applyMatrix4(M);
    return [v.x, v.y, v.z];
  };
  // sezione: chiglia al centro, fianchi che si aprono e rientrano in alto
  const sez = (u: number, t: number, s: number): P3 => {
    const b = o.larg(u), h = o.alt(u);
    return [(u - 0.5) * o.L, h * Math.pow(t, 1.25), s * b * Math.pow(Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.5), 0.75) * (1 - Math.max(0, t - 0.8) * 0.5)];
  };
  const N = Math.round(o.L / 0.62);
  for (const s of o.lati ?? [1, -1]) {
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const rotta = 0.72 + caso(i, o.seme, s) * 0.42;
      const pts: P3[] = [];
      for (let k = 0; k <= 5; k++) pts.push(w(sez(u, (k / 5) * Math.min(1.08, rotta), s)));
      F.pezzo(ramo(pts, pts.map((_, k) => 0.11 - k * 0.009), 5), 0, 0, 0, i % 2 ? '#4a3a2e' : '#54412f', { f: 'legno', p: { giu: 0.7, su: 1.15, base: '#4a5a44', baseK: 0.3 } });
    }
    for (let j = 0; j < o.corsi; j++)
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N, t = (j + 0.5) / o.corsi;
        if (o.manca((u0 + u1) / 2, t, s)) continue;
        const a = w(sez(u0 - 0.006, t, s * 1.03)), b = w(sez(u1 + 0.006, t, s * 1.03));
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const h = (o.alt((u0 + u1) / 2) / o.corsi) * 0.98;
        const inc = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
        const c = sez((u0 + u1) / 2, Math.min(1, t + 0.08), s), e = sez((u0 + u1) / 2, Math.max(0, t - 0.08), s);
        const pend = Math.atan2(c[2] - e[2], c[1] - e[1]);
        const k = 0.78 + caso(i, j, o.seme + s) * 0.42;
        F.pezzo(blocco(len, h, 0.075, 0.014), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, ['#6e5a46', '#7a6550', '#625040'][(i * 3 + j) % 3], { f: 'legno', ry: -Math.atan2(b[2] - a[2], b[0] - a[0]), rz: inc, rx: pend + o.rx, ord: 'YZX', k, p: { giu: 0.8, su: 1.12, ...(t < 0.35 ? { base: '#4e6048', baseK: 0.7 } : {}) }, ombra: j === o.corsi - 1 });
      }
  }
  return { w, sez };
}

/** Conchiglia gigante: una spirale che cresce, con la bocca svasata e il labbro lucido. */
function conca(F: Forme, x: number, z: number, k: number, ry: number, c1: string, c2: string, bocca: string) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const W = (p: P3): P3 => [x + (p[0] * c + p[2] * s) * k, p[1] * k, z + (-p[0] * s + p[2] * c) * k];
  const giri = 3.4, N = 34;
  const pts: P3[] = [], r: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = u * giri * TAU + 0.6;
    const q = Math.pow(u, 1.55);
    pts.push(W([1.25 - u * 1.55, 0.62 + Math.sin(a) * q * 0.42 - (1 - u) * 0.16, Math.cos(a) * q * 0.42]));
    r.push((0.035 + q * 0.36) * k);
  }
  for (let q = 0; q < 6; q++) {
    // a tratti di due toni: le striature della crescita
    const a = Math.floor((q / 6) * N), b = Math.floor(((q + 1) / 6) * N);
    F.pezzo(ramo(pts.slice(a, b + 1), r.slice(a, b + 1), 9), 0, 0, 0, q % 2 ? c1 : c2, { p: { giu: 0.66, su: 1.16, grana: 0.05 } });
  }
  // spuntoni sulla spalla dell'ultimo giro
  for (let i = 0; i < 7; i++) {
    const j = N - 1 - i * 1.6 | 0, p = pts[j];
    const u = j / N, a = u * giri * TAU + 0.6;
    const o = W([1.25 - u * 1.55 + 0.05, 0.62 + Math.sin(a) * (Math.pow(u, 1.55) * 0.78 + 0.2), Math.cos(a) * (Math.pow(u, 1.55) * 0.78 + 0.2)]);
    if (o[1] < 0.2) continue;
    F.pezzo(ramo([p, o], [0.13 * k, 0.012 * k], 5), 0, 0, 0, c2, { p: { giu: 0.9, su: 1.2 } });
  }
  // la bocca: un imbuto chiaro che si apre verso chi suona
  const L = pts[N];
  const im: P3[] = [], ir: number[] = [];
  for (let i = 0; i < 4; i++) {
    const o = W([-0.3 - i * 0.16, 0.62 + i * 0.05, 0.3 + i * 0.16]);
    im.push([o[0], Math.max(o[1], 0.3 * k), o[2]]);
    ir.push([0.33, 0.38, 0.46, 0.53][i] * k);
  }
  F.pezzo(ramo([L, ...im], [0.32 * k, ...ir], 10), 0, 0, 0, bocca, { p: { giu: 0.75, su: 1.15 } });
  const f = im[3], d = [f[0] - im[2][0], f[1] - im[2][1], f[2] - im[2][2]];
  F.pezzo(ramo([[f[0] + d[0] * 0.03, f[1] + d[1] * 0.03, f[2] + d[2] * 0.03], [f[0] + d[0] * 0.12, f[1] + d[1] * 0.12, f[2] + d[2] * 0.12]], [0.4 * k, 0.36 * k], 10), 0, 0, 0, '#5a2a3a', { p: { giu: 0.6, su: 0.9 } });
  for (let i = 0; i < 4; i++) F.pezzo(masso(i + 40, 0.3 * k, 0.16 * k, 0.26 * k, 13), x + Math.cos(i * 1.7) * 0.7 * k, 0.05, z + Math.sin(i * 1.7) * 0.5 * k, '#b89a6a', { f: 'pietra' });
}

/** Valva dell'ostrica gigante: coppa a coste, bordo ondulato. Cardine nell'origine, si apre verso +z. */
function valva(giu: boolean): THREE.BufferGeometry {
  const R = 14, A = 28;
  const q: number[] = [];
  const pt = (i: number, j: number, sp: number): P3 => {
    const u = i / R, a = (j / A - 0.5) * 2.7;
    const costa = Math.cos(a * 9.5) * 0.085 * u;
    const rr = 1.62 * u * (1 + Math.cos(a * 9.5) * 0.045 * u) * (0.86 + 0.14 * Math.cos(a));
    // cupola: chiusa al cardine e al bordo; le coste vanno insieme, così le due valve combaciano
    const h = Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.6 * (0.62 + 0.38 * Math.cos(a));
    return [Math.sin(a) * rr, (giu ? -1 : 1) * h + costa + sp * (giu ? 1 : -1) * (1 - u * 0.6), Math.cos(a) * rr];
  };
  for (const sp of [0, 0.09])
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) {
      const a = pt(i, j, sp), b = pt(i, j + 1, sp), c = pt(i + 1, j + 1, sp), d = pt(i + 1, j, sp);
      const f = (sp === 0) !== giu;
      if (f) q.push(...a, ...d, ...c, ...a, ...c, ...b);
      else q.push(...a, ...c, ...d, ...a, ...b, ...c);
    }
  for (let j = 0; j < A; j++) {
    const a = pt(R, j, 0), b = pt(R, j + 1, 0), c = pt(R, j + 1, 0.09), d = pt(R, j, 0.09);
    q.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
  g.computeVertexNormals();
  return g;
}

/** Palma: tronco ad anelli che si piega, ciuffo di foglie arcuate a pettine, tre noci. */
function palma(v: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pie = 0.55 + v * 0.35;
  const T: P3[] = [[0, -0.1, 0], [pie * 0.18, 0.7, 0], [pie * 0.5, 1.5, 0.05], [pie * 0.95, 2.3, 0.08], [pie * 1.28, 2.95, 0.05]];
  parts.push(dipingi(ramo(T, [0.24, 0.16, 0.13, 0.115, 0.125], 7), '#8a6e4a', { giu: 0.68, su: 1.1, base: '#6a5a44' }));
  for (let i = 1; i < 11; i++) {
    const u = (i / 11) * 4, k = Math.min(3, Math.floor(u)), f = u - k;
    const p = [0, 1, 2].map((q) => T[k][q] + (T[k + 1][q] - T[k][q]) * f);
    parts.push(dipingi(tornito([[0.12, -0.03], [0.165 - i * 0.003, 0.035], [0.12, 0.05]], 7).translate(p[0], p[1], p[2]), i % 2 ? '#a5865c' : '#75593a'));
  }
  const top = T[4];
  const verde = ['#5f8a34', '#6f9c3c', '#4f7a30'];
  const N = 10;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + v * 0.7, giu = i % 2 ? 0.95 : 0.5, L = i % 2 ? 1.62 : 1.45;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (t: number): P3 => [top[0] + c * L * t, top[1] + 0.08 + Math.sin(t * 2.1) * 0.5 - t * t * (giu + 0.42), top[2] + s * L * t];
    parts.push(dipingi(ramo([at(0), at(0.35), at(0.7), at(1)], [0.035, 0.03, 0.02, 0.006], 4), '#8a9a4a'));
    // foglioline a due file, pendenti, che si accorciano verso la punta
    const pos: number[] = [];
    const M = 16;
    for (let k = 0; k < M; k++) {
      const t = 0.1 + (k / M) * 0.9, p = at(t), q = at(Math.min(1.04, t + 0.046));
      const l = 0.56 * Math.sin(Math.min(1, 0.25 + t) * Math.PI * 0.94) + 0.07;
      for (const d of [-1, 1]) {
        const nx = -s * d, nz = c * d;
        const e: P3 = [p[0] + nx * l + c * 0.2, p[1] - l * 0.52 - 0.02, p[2] + nz * l + s * 0.2];
        pos.push(...p, ...q, ...e, ...p, ...e, ...q);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    parts.push(dipingi(g, verde[i % 3], { giu: 0.6, su: 1.25, caldo: 0.14, grana: 0.1 }));
  }
  for (let i = 0; i < 3; i++) parts.push(dipingi(masso(i + 9, 0.115, 0.125, 0.115, 13).translate(top[0] + Math.cos(i * 2.1) * 0.15, top[1] - 0.09, top[2] + Math.sin(i * 2.1) * 0.15), '#6a4a2a'));
  const g = unisci(parts, 0.8);
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  // le foglie prendono luce dall'alto su tutte e due le facce: niente lame nere
  for (let i = 0; i < n.count; i++) if (g.getAttribute('position').getY(i) > top[1] - 1.2 && n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

function gustoTarta(): { guscio: THREE.BufferGeometry; testa: THREE.BufferGeometry; pinna: THREE.BufferGeometry } {
  const F = new Forme();
  // carapace a piastre: cupola larga con le placche in rilievo, muschio, erba e una palma nana sopra
  F.pezzo(tornito([[0, 1.62], [0.9, 1.52], [1.9, 1.15], [2.6, 0.55], [2.95, 0.05], [3.05, -0.35], [2.5, -0.6], [0, -0.7]].reverse() as [number, number][], 14, 0.86, 1.08), 0, 0, 0, '#5a6a3e', { f: 'pietra', p: { giu: 0.62, su: 1.16, base: '#3a4a40', baseK: 0.35 } });
  const placche: [number, number, number][] = [[0, 0, 1.12], [0, 1.6, 1.08], [0, -1.6, 1.08]];
  for (let i = 0; i < 6; i++) placche.push([Math.cos(i * 1.047 + 0.52) * 1.55, Math.sin(i * 1.047 + 0.52) * 1.75, 1.02]);
  for (let i = 0; i < 12; i++) placche.push([Math.cos(i * 0.5236) * 2.28, Math.sin(i * 0.5236) * 2.86, 0.84]);
  placche.forEach(([px, pz, r], i) => {
    const d = Math.min(1, Math.hypot(px / 2.6, pz / 3.2));
    const h = 1.56 * Math.sqrt(Math.max(0.02, 1 - d * d)) - 0.05;
    F.pezzo(tornito([[0, 0.13], [r * 0.5, 0.11], [r * 0.9, 0.04], [r * 0.98, -0.12], [0, -0.12]].reverse() as [number, number][], 6), px, h, pz, ['#8a7a4a', '#98875a', '#7a6c40'][i % 3], { f: 'pietra', rz: -Math.sin((px / 2.6) * 1.15) * 0.95, rx: Math.sin((pz / 3.2) * 1.15) * 0.95, ry: i * 0.4, ord: 'ZXY', p: { giu: 0.76, su: 1.2 } });
  });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = Math.sqrt(caso(i, 5)) * 1.5;
    F.pezzo(masso(i + 70, 0.34 + caso(i, 2) * 0.24, 0.16, 0.34, 13), Math.cos(a) * r * 0.86, 1.6 * Math.sqrt(1 - (r / 2.9) ** 2) + 0.08, Math.sin(a) * r, i % 3 ? '#5f8a3a' : '#7a9a44', { p: { giu: 0.6, su: 1.2, grana: 0.2 } });
  }
  const p = palma(0.4).scale(0.5, 0.5, 0.5).rotateY(1);
  for (const n of ['uv', 'color']) p.deleteAttribute(n);
  F.pezzo(p, -0.2, 1.62, -0.3, '#6a8a3a', { p: { giu: 0.5, su: 1.4 } });
  // testa: muso rugoso, becco, palpebre pesanti (l'occhio si apre a parte)
  const T = new Forme();
  T.pezzo(ramo([[0, -0.35, -1.0], [0, -0.05, -0.4], [0, 0.28, 0.12], [0, 0.42, 0.5]], [0.5, 0.42, 0.38, 0.36], 9), 0, 0, 0, '#7a8a58', { p: { giu: 0.66, su: 1.12 } });
  T.pezzo(masso(21, 0.52, 0.44, 0.66, 26), 0, 0.5, 0.82, '#86965f', { p: { giu: 0.7, su: 1.18 } });
  T.pezzo(ramo([[0, 0.5, 1.2], [0, 0.38, 1.46], [0, 0.2, 1.52]], [0.3, 0.17, 0.03], 7), 0, 0, 0, '#c8b880');
  for (const s of [-1, 1]) {
    T.pezzo(masso(23, 0.13, 0.13, 0.13, 14), s * 0.4, 0.68, 1.04, '#f2e6c0', { p: { giu: 0.9, su: 1.1 } });
    T.pezzo(masso(24, 0.075, 0.09, 0.06, 12), s * 0.475, 0.68, 1.12, '#1a1410');
    T.pezzo(masso(25, 0.016, 0.018, 0.014, 7), s * 0.52, 0.72, 1.16, '#ffffff', { k: 1.4 });
    // palpebra: a riposo copre mezzo occhio, da vecchia buona
    T.pezzo(tornito([[0.17, 0], [0.155, 0.07], [0.09, 0.14], [0, 0.17]], 8), s * 0.4, 0.71, 1.05, '#6a7a4c', { rz: -s * 0.35, rx: 0.25 });
    for (let i = 0; i < 3; i++) T.pezzo(ramo([[s * 0.42, 0.42 - i * 0.07, 0.7], [s * 0.5, 0.4 - i * 0.07, 0.9]], [0.02, 0.012], 4), 0, 0, 0, '#5a6a40');
  }
  const Q = new Forme();
  Q.pezzo(ramo([[0, 0, 0], [0.7, 0, 0.2], [1.5, -0.05, -0.1], [2.1, -0.1, -0.7]], [0.4, 0.46, 0.32, 0.05], 7).scale(1, 0.32, 1), 0, 0, 0, '#74845a', { p: { giu: 0.7, su: 1.15 } });
  for (let i = 0; i < 7; i++) Q.pezzo(masso(i + 90, 0.13, 0.05, 0.12, 10), 0.35 + (i % 4) * 0.38, 0.13, 0.12 - Math.floor(i / 4) * 0.3, '#94a36c');
  return { guscio: F.fondi()!, testa: T.fondi()!, pinna: Q.fondi()! };
}

function cassaGeo(): THREE.BufferGeometry {
  const F = new Forme();
  F.asse(0.72, 0.56, 0.56, 0, 0.05, 0, '#96703f');
  for (const x of [-1, 1]) for (const z of [-1, 1]) F.asse(0.1, 0.64, 0.1, x * 0.34, 0.05, z * 0.26, '#6e4a2a');
  for (const y of [-0.22, 0.3]) for (const z of [-1, 1]) F.asse(0.8, 0.09, 0.07, 0, y + 0.03, z * 0.28, '#7d5632');
  F.asse(0.82, 0.08, 0.06, 0, 0.06, 0.3, '#7d5632', { rz: 0.62 });
  F.pezzo(tornito([[0, -0.36], [0.2, -0.36], [0.26, -0.1], [0.26, 0.1], [0.2, 0.36], [0, 0.36]], 10), 0.78, 0.02, 0.16, '#8a5a34', { rx: 1.45, rz: 0.3, f: 'legno' });
  for (const q of [-0.2, 0.2]) F.pezzo(tornito([[0.24, -0.03], [0.27, 0], [0.24, 0.03]], 10), 0.78 + q * 0.1, 0.02 + q * 0.12, 0.16 + q, '#4a4a52', { rx: 1.45, rz: 0.3 });
  F.pezzo(ramo([[-0.4, 0.3, 0.2], [-0.1, 0.42, 0.3], [0.3, 0.32, 0.34], [0.6, 0.24, 0.2]], [0.025, 0.028, 0.028, 0.02], 4), 0, 0, 0, '#d8c89c');
  F.pezzo(masso(31, 0.2, 0.06, 0.14, 12), -0.1, 0.36, -0.1, '#3f6a4a');
  return F.fondi()!;
}

export class IsoleVista {
  /** faro acceso, santuario aperto, lente al suo posto: per chi gioca su questo telefono */
  faro = false;
  aperto = false;
  giorno = 0;
  /** casse alla deriva ancora da prendere */
  casse: { i: number; x: number; z: number }[] = [];
  /** la tartaruga alza la testa quando le si parla */
  saluto = 0;
  private fascio: THREE.Group;
  private lampada: THREE.Sprite;
  private apertura = 0;
  private sopra: THREE.Group;
  private perla: THREE.Mesh;
  private perlaLuce: THREE.Sprite;
  private tarta: { g: THREE.Group; testa: THREE.Mesh; pinne: THREE.Mesh[] };
  private casseM: THREE.Mesh[] = [];
  private fasci: THREE.MeshBasicMaterial;
  private campane: { m: THREE.Mesh; t: number }[] = [];
  private luciole: { s: THREE.Sprite; x: number; z: number; f: number }[] = [];
  private faroX: number;
  private faroZ: number;
  accensione = -1;

  constructor(d: OverworldData, statico: THREE.Object3D, private mv: MareVista, ow: Pick<OverworldScene, 'lamps' | 'houses'>, flame: (c: string) => THREE.Mesh) {
    const m = mv.mare;
    const F = new Forme(), L = new Forme(true);
    const I = (id: IsolaId) => m.isole.find((q) => q.id === id) as Isola;
    const fiamma = (x: number, y: number, z: number, c = '#ffb766', k = 0.8) => {
      const f = flame(c);
      f.scale.setScalar(k);
      f.position.set(x, y, z);
      statico.add(f);
      ow.lamps.push({ x, z, flame: f });
    };
    const lanterna = (x: number, y: number, z: number, c = '#ffb766') => {
      F.pezzo(tornito([[0, 0.17], [0.13, 0.11], [0.11, 0.08], [0, 0.08]], 6), x, y, z, '#3a3634');
      F.pezzo(tornito([[0, -0.15], [0.1, -0.15], [0.12, -0.11], [0, -0.11]], 6), x, y, z, '#3a3634');
      for (let i = 0; i < 4; i++) F.pezzo(blocco(0.018, 0.22, 0.018, 0), x + Math.cos(i * 1.57 + 0.78) * 0.1, y, z + Math.sin(i * 1.57 + 0.78) * 0.1, '#3a3634');
      fiamma(x, y - 0.02, z, c, 0.62);
    };
    const palo = (x: number, z: number, y0: number, y1: number, r = 0.11) => {
      F.pezzo(ramo([[x, y0, z], [x + 0.02, (y0 + y1) / 2, z], [x, y1, z]], [r * 1.12, r, r * 0.96], 7), 0, 0, 0, '#5e4630', { f: 'legno', p: { giu: 0.55, su: 1.12, base: '#3a4a34', baseK: 0.55 } });
      F.pezzo(tornito([[0, 0.03], [r * 0.7, 0.03], [r * 1.02, 0]].reverse() as [number, number][], 7), x, y1, z, '#8a6e4e');
    };

    // ── il pontile ──
    {
      const p = m.molo, z0 = p.y0 + 0.02, z1 = p.y1 + 0.98, x0 = p.x0 - 1.4, x1 = p.x1 + 1;
      const n = Math.round((x1 - x0) / 0.3);
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * 0.3, k = caso(i, 1);
        F.asse(0.275, 0.07, z1 - z0 + (k - 0.5) * 0.16, x, 0.03 + (k - 0.5) * 0.014, (z0 + z1) / 2 + (caso(i, 2) - 0.5) * 0.06, ['#9a7448', '#8c683e', '#a88052', '#7e5c36'][Math.floor(k * 4)], { rz: (caso(i, 3) - 0.5) * 0.02 });
      }
      for (const z of [z0 + 0.16, z1 - 0.16]) F.asse(x1 - x0, 0.14, 0.12, (x0 + x1) / 2, -0.15, z, '#5e4630');
      for (let x = p.x0 + 1.4, i = 0; x < x1; x += 2.35, i++)
        for (const z of [z0 - 0.02, z1 + 0.02]) {
          const alto = (i + (z > z0 ? 1 : 0)) % 2 ? 0.62 : 0.26;
          palo(x, z, -1.7, alto);
          if (alto > 0.5) for (let q = 0; q < 3; q++) F.pezzo(tornito([[0.11, -0.03], [0.142, 0], [0.11, 0.03]], 8), x, 0.36 + q * 0.055, z, q % 2 ? '#d8c89c' : '#c0ac7c');
        }
      // corda lenta fra i pali alti
      for (const [a, b] of [[p.x0 + 3.75, p.x0 + 8.45]] as const) F.pezzo(ramo([[a, 0.52, z0], [a + 1.2, 0.3, z0], [(a + b) / 2, 0.22, z0], [b - 1.2, 0.3, z0], [b, 0.52, z0]], [0.024, 0.024, 0.024, 0.024, 0.024], 4), 0, 0, 0, '#cbb98a');
      // lampione in fondo, casse, nassa, remi di scorta
      const lx = x1 - 0.42, lz = z0 + 0.32;
      F.pezzo(ramo([[lx, -0.1, lz], [lx, 1.2, lz], [lx + 0.04, 1.9, lz + 0.06], [lx + 0.02, 2.1, lz + 0.38]], [0.075, 0.06, 0.05, 0.035], 6), 0, 0, 0, '#4a3626', { f: 'legno' });
      lanterna(lx + 0.02, 1.86, lz + 0.4);
      const cz = z0 + 0.42;
      for (const [x, y, s, r] of [[p.x0 + 2.1, 0.24, 0.48, 0.2], [p.x0 + 2.66, 0.2, 0.4, -0.3], [p.x0 + 2.2, 0.66, 0.36, 0.5]] as const) {
        F.asse(s, s, s, x, y, cz, '#96703f', { ry: r });
        for (const q of [-1, 1]) F.asse(s * 1.05, s * 0.15, s * 1.05, x, y + q * s * 0.43, cz, '#6e4a2a', { ry: r });
      }
      for (let i = 0; i < 5; i++) F.pezzo(ramo([[p.x0 + 5.5 + i * 0.14, 0.02, cz - 0.24], [p.x0 + 5.5 + i * 0.14, 0.34, cz - 0.12], [p.x0 + 5.5 + i * 0.14, 0.34, cz + 0.12], [p.x0 + 5.5 + i * 0.14, 0.02, cz + 0.24]], [0.02, 0.02, 0.02, 0.02], 4), 0, 0, 0, '#a8803e');
      for (const y of [0.05, 0.34]) for (const z of [-0.12, 0.12]) F.asse(0.62, 0.03, 0.03, p.x0 + 5.78, y, cz + z * (y > 0.2 ? 1 : 2), '#8a6632');
      // scaletta verso la barca
      for (const x of [p.bx + 0.95, p.bx + 1.35]) F.asse(0.07, 1.1, 0.07, x, -0.5, z1 + 0.09, '#6e4a2a');
      for (let i = 0; i < 3; i++) F.asse(0.46, 0.06, 0.1, p.bx + 1.15, -0.2 - i * 0.28, z1 + 0.12, '#8a6438');
    }

    // ── il capanno di Nerina: assi verniciate, tetto di tegole blu, rete ad asciugare ──
    {
      const c = m.molo.capanno;
      const X0 = c.x + 0.12, X1 = c.x + c.w - 0.12, Z0 = c.y + 0.12, Z1 = c.y + c.h - 0.12, h = 1.5, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
      const B = new Forme(), V = new Forme(true), Tg = new Forme();
      const muro = '#5f8f92';
      B.pezzo(blocco(X1 - X0, h, Z1 - Z0, 0.02), cx, h / 2, cz, muro, { f: 'legno', p: { giu: 0.7, su: 1.05 } });
      const S = new Lato(B, 'x', Z1, 1), W = new Lato(B, 'z', X0, -1), E = new Lato(B, 'z', X1, 1);
      for (const [Q, a, b] of [[S, X0, X1], [W, Z0, Z1], [E, Z0, Z1]] as const) vesti(Q, a, b, h, 'legno', muro);
      porta(S, cx + 0.65, 0.68, 1.1, '#c8483a', false);
      finestra(S, new Lato(V, 'x', Z1, 1), cx - 0.75, 0.86, 0.5, 0.46, '#e8dcc0', true);
      finestra(E, new Lato(V, 'z', X1, 1), cz, 0.86, 0.42, 0.42, '#e8dcc0', false);
      const fald: Falda = { cx, cz, y: h, span: c.h + 0.5, len: c.w + 0.5, h: 1.15, lungoX: true };
      tetto(Tg, B, fald, { tavola: '#e8dcc0' });
      for (const e of [-1, 1]) timpano(B, fald, e, 0.28, 'legno', muro, V);
      // insegna: un pesce di legno sopra la porta; salvagente di sughero; rete stesa sui pali
      B.pezzo(ramo([[-0.34, 0, 0], [-0.1, 0.02, 0], [0.16, 0, 0], [0.3, 0, 0]], [0.03, 0.12, 0.09, 0.03], 6).scale(1, 1, 0.45), cx + 0.65, 1.42, Z1 + 0.16, '#e0a050', { f: 'legno' });
      B.pezzo(ramo([[0.24, 0, 0], [0.42, 0.1, 0]], [0.03, 0.06], 4), cx + 0.65, 1.42, Z1 + 0.16, '#e0a050');
      B.pezzo(ramo([[0.24, 0, 0], [0.42, -0.1, 0]], [0.03, 0.06], 4), cx + 0.65, 1.42, Z1 + 0.16, '#e0a050');
      const an: P3[] = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.2, Math.sin((i / 12) * TAU) * 0.2, 0]);
      B.pezzo(ramo(an, an.map(() => 0.06), 6), cx - 0.02, 0.78, Z1 + 0.12, '#e8dcc0');
      const mesh: THREE.Mesh[] = [];
      for (const [q, mt] of [[B, fattoMat()], [Tg, fattoMat({ color: '#3a5a78', roughness: 0.85, shadowSide: THREE.DoubleSide })], [V, luceMat()]] as const) {
        const me = q.mesh(mt);
        if (me) (statico.add(me), mesh.push(me));
      }
      ow.houses.push({ meshes: [], top: mesh, x0: c.x - 0.3, x1: c.x + c.w + 0.3, z0: c.y, z1: c.y + c.h, fade: 1, fadeTop: 1, open: false });
      const nx = c.x + c.w + 0.9, nz = c.y + 0.4;
      for (const x of [nx, nx + 2]) F.pezzo(ramo([[x, 0, nz], [x + 0.03, 0.7, nz], [x, 1.3, nz]], [0.06, 0.05, 0.045], 6), 0, 0, 0, '#6e4a2a', { f: 'legno' });
      F.pezzo(ramo([[nx, 1.24, nz], [nx + 1, 1.1, nz], [nx + 2, 1.24, nz]], [0.02, 0.02, 0.02], 4), 0, 0, 0, '#cbb98a');
      for (let i = 0; i <= 8; i++) {
        const x = nx + 0.12 + i * 0.22, y = 1.22 - Math.sin((i / 8) * Math.PI) * 0.12;
        F.pezzo(ramo([[x, y, nz], [x + 0.05, y * 0.6, nz + 0.05], [x - 0.02, 0.3 + (i % 3) * 0.05, nz + 0.08]], [0.011, 0.011, 0.011], 3), 0, 0, 0, '#7fa8a0', { ombra: false });
      }
      for (let i = 0; i < 4; i++) {
        const y = 0.42 + i * 0.2;
        F.pezzo(ramo([[nx + 0.12, y, nz + 0.05], [nx + 1, y - 0.1, nz + 0.07], [nx + 1.88, y, nz + 0.05]], [0.01, 0.01, 0.01], 3), 0, 0, 0, '#7fa8a0', { ombra: false });
      }
      for (let i = 0; i < 4; i++) F.pezzo(masso(i + 3, 0.075, 0.075, 0.075, 12), nx + 0.3 + i * 0.46, 1.13, nz + 0.05, i % 2 ? '#e0a050' : '#c8483a');
    }

    // ── a ogni isola il suo ormeggio: bitta, palo con la lanterna e la campana del traghetto ──
    for (const q of m.isole) {
      const o = q.ormeggio, x = o.x + 0.5, z = o.y + 0.5;
      const px = x + 0.55, pz = z - 0.6;
      F.pezzo(ramo([[px, -0.2, pz], [px, 1.3, pz], [px, 2.1, pz]], [0.09, 0.07, 0.06], 6), 0, 0, 0, '#5a4028', { f: 'legno' });
      F.pezzo(ramo([[px - 0.55, 1.95, pz], [px, 2.02, pz], [px + 0.5, 1.95, pz]], [0.035, 0.05, 0.035], 5), 0, 0, 0, '#6e4a2a', { f: 'legno' });
      F.pezzo(ramo([[px, 1.5, pz], [px - 0.36, 1.95, pz]], [0.03, 0.03], 4), 0, 0, 0, '#6e4a2a');
      lanterna(px + 0.46, 1.72, pz, q.id === 'senzanome' ? '#7af0dc' : '#ffb766');
      const cam = new Forme();
      cam.pezzo(tornito([[0, 0], [0.05, -0.01], [0.09, -0.08], [0.11, -0.22], [0.17, -0.31], [0.15, -0.33], [0, -0.28]].reverse() as [number, number][], 9), 0, 0, 0, '#d8a848', { p: { giu: 0.8, su: 1.25 } });
      cam.pezzo(masso(1, 0.035, 0.05, 0.035, 9), 0, -0.34, 0, '#4a4a52');
      const cm = cam.mesh(condivisiMat().metallo)!;
      cm.position.set(px - 0.46, 1.9, pz);
      cm.castShadow = false;
      mv.vivo.add(cm);
      this.campane.push({ m: cm, t: 9 });
      F.pezzo(tornito([[0, 0.42], [0.15, 0.42], [0.17, 0.36], [0.1, 0.3], [0.11, 0.02], [0.18, -0.1], [0, -0.1]].reverse() as [number, number][], 8), x - 0.5, 0, z + 0.2, '#6a5238', { f: 'legno' });
      for (let i = 0; i < 3; i++) F.pezzo(tornito([[0.1, -0.025], [0.135, 0], [0.1, 0.025]], 8), x - 0.5, 0.12 + i * 0.05, z + 0.2, '#cbb98a');
    }

    // ── scogli affioranti ──
    m.scogli.forEach((q, i) => {
      const n = 2 + (i % 3);
      for (let k = 0; k < n; k++) {
        const r = q.r * (k ? 0.55 : 1), a = i + k * 2.2, o = k ? q.r * 0.62 : 0;
        F.pezzo(masso(i * 7 + k, r * 0.95, r * (k ? 0.7 : 1.05), r * 0.8, 18), q.x + Math.cos(a) * o, -0.32 + (k ? -0.08 : 0.1), q.z + Math.sin(a) * o, '#5c5f62', { f: 'pietra', p: { giu: 0.42, su: 1.2, base: '#2f4a3a', baseK: 0.62 } });
      }
      // guano e patelle in cima: si vedono da lontano
      F.pezzo(masso(i + 300, q.r * 0.42, 0.09, q.r * 0.36, 11), q.x, -0.2 + q.r * 0.98, q.z, '#c8ccc4', { f: 'pietra' });
    });

    // ── il faro ──
    const fq = I('faro');
    const X = (this.faroX = fq.x + 1.5), Z = (this.faroZ = fq.y - 3.5);
    {
      const B = new Forme(), V = new Forme(true);
      const H = 6.4;
      B.pezzo(tornito([[0, 0], [1.62, 0], [1.66, 0.12], [1.5, 0.55], [1.34, 0.62], [0, 0.62]], 14), X, 0, Z, '#7c766d', { f: 'pietra', p: { giu: 0.66, su: 1.1 } });
      for (let i = 0; i < 14; i++) B.sasso(0.5, 0.26, 0.22, X + Math.sin(i * 0.449) * 1.6, 0.14, Z + Math.cos(i * 0.449) * 1.6, i % 2 ? '#8d867c' : '#6f6a63', { ry: i * 0.449 });
      const rag = (y: number) => 1.26 - (y / H) * 0.44 + Math.pow(Math.max(0, 1 - y / 1.6), 2) * 0.12;
      const fasce = 8;
      for (let i = 0; i < fasce; i++) {
        const y0 = 0.6 + (i / fasce) * (H - 0.6), y1 = 0.6 + ((i + 1) / fasce) * (H - 0.6);
        const rosso = i === 2 || i === 3 || i === 6;
        B.pezzo(tornito([[rag(y0), y0], [rag(y1), y1]], 14), X, 0, Z, rosso ? '#a8443a' : '#d8d2c4', { f: 'intonaco', p: { giu: 0.82, su: 1.05, grana: 0.1 } });
        // intonaco caduto: conci di pietra che spuntano
        for (let k = 0; k < 5; k++) {
          const a = caso(i, k, 3) * TAU, y = y0 + caso(k, i, 4) * (y1 - y0);
          B.sasso(0.2 + caso(i, k, 5) * 0.22, 0.13, 0.08, X + Math.sin(a) * (rag(y) - 0.005), y, Z + Math.cos(a) * (rag(y) - 0.005), '#8d867c', { ry: a, k: 0.8 + caso(k, i) * 0.4 });
        }
      }
      // ballatoio con le mensole e la ringhiera, camera della lente, cupola con la banderuola
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        B.pezzo(ramo([[Math.sin(a) * 0.8, H - 0.5, Math.cos(a) * 0.8], [Math.sin(a) * 1.12, H - 0.1, Math.cos(a) * 1.12]], [0.05, 0.075], 4), X, 0, Z, '#7c766d');
      }
      B.pezzo(tornito([[0.7, H - 0.08], [1.2, H - 0.08], [1.26, H - 0.02], [1.26, H + 0.08], [1.2, H + 0.12], [0, H + 0.12]], 14), X, 0, Z, '#9a9388', { f: 'pietra' });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        B.pezzo(rullo(0.018, 0.018, 0.46, 5), X + Math.sin(a) * 1.18, H + 0.34, Z + Math.cos(a) * 1.18, '#3a3634');
      }
      const cer: P3[] = Array.from({ length: 15 }, (_, i) => [Math.sin((i / 14) * TAU) * 1.18, 0, Math.cos((i / 14) * TAU) * 1.18]);
      for (const y of [H + 0.56, H + 0.34]) B.pezzo(ramo(cer, cer.map(() => (y > H + 0.5 ? 0.028 : 0.016)), 4), X, y, Z, '#3a3634');
      B.pezzo(tornito([[0, H + 0.1], [0.62, H + 0.1], [0.66, H + 0.16], [0.62, H + 0.34], [0, H + 0.34]], 10), X, 0, Z, '#a8443a');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        B.pezzo(rullo(0.03, 0.03, 0.9, 5), X + Math.sin(a) * 0.56, H + 0.78, Z + Math.cos(a) * 0.56, '#3a3634');
      }
      B.pezzo(tornito([[0.52, H + 1.2], [0.72, H + 1.2], [0.72, H + 1.27], [0.6, H + 1.42], [0.34, H + 1.66], [0.1, H + 1.78], [0.08, H + 1.86], [0.14, H + 1.94], [0.08, H + 2.02], [0, H + 2.04]], 10), X, 0, Z, '#a8443a', { p: { giu: 0.8, su: 1.2 } });
      B.pezzo(rullo(0.02, 0.02, 0.6, 5), X, H + 2.3, Z, '#3a3634');
      B.pezzo(ramo([[-0.24, 0, 0], [0.1, 0, 0], [0.3, 0.02, 0]], [0.01, 0.05, 0.005], 4), X, H + 2.42, Z, '#c8a040');
      const S = new Lato(B, 'x', Z + 1.36, 1), G = new Lato(V, 'x', Z + 1.36, 1);
      porta(S, X, 0.76, 1.24, '#3f5a6a', true);
      for (const [y, r] of [[2.55, 1.14], [4.35, 1.0]] as const) finestra(new Lato(B, 'x', Z + r - 0.06, 1), new Lato(V, 'x', Z + r - 0.06, 1), X + (y > 3 ? 0.22 : -0.16), y, 0.32, 0.5, null, false, '#7c766d', '#2a3a48');
      void G;
      const mesh: THREE.Mesh[] = [];
      for (const [q, mt] of [[B, fattoMat()], [V, luceMat()]] as const) {
        const me = q.mesh(mt);
        if (me) (statico.add(me), mesh.push(me));
      }
      ow.houses.push({ meshes: [], top: mesh, x0: X - 1.6, x1: X + 1.6, z0: Z - 3.2, z1: Z + 1.5, fade: 1, fadeTop: 1, open: false });
    }
    // fascio e lampada (si accendono col mistero)
    this.fasci = new THREE.MeshBasicMaterial({ map: fascioTex(), color: '#ffe9b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    this.fasci.userData.steady = true;
    this.fascio = new THREE.Group();
    this.fascio.position.set(X, 7.15, Z);
    for (const k of [0, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, 1, 1);
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      // un ventaglio che si allarga e scende piano verso l'acqua
      p.setXYZ(0, -0.25, 0, 0.3);
      p.setXYZ(1, 0.25, 0, 0.3);
      p.setXYZ(2, -4.6, -6.6, 34);
      p.setXYZ(3, 4.6, -6.6, 34);
      const me = new THREE.Mesh(g, this.fasci);
      me.rotation.y = k * Math.PI;
      me.frustumCulled = false;
      this.fascio.add(me);
    }
    mv.vivo.add(this.fascio);
    const am = new THREE.SpriteMaterial({ map: glowTex(), color: '#ffdf9a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    am.userData.steady = true;
    this.lampada = new THREE.Sprite(am);
    this.lampada.position.set(X, 7.2, Z);
    this.lampada.scale.setScalar(4);
    mv.vivo.add(this.lampada);

    // ── la casa del guardiano, senza tetto da anni; il leggio col diario ──
    {
      const x0 = fq.x - 7, z0 = fq.y - 1, w = 4, h = 3;
      const muro = '#b8ae9a';
      const conci = (a: P3, b: P3, alt: (u: number) => number) => {
        const L0 = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L0 / 0.42), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n, H = alt(u), r = Math.max(1, Math.round(H / 0.25));
          for (let j = 0; j < r; j++) {
            const o = (j % 2) * 0.12;
            F.sasso(L0 / n - 0.015, 0.245, 0.3, a[0] + (b[0] - a[0]) * u + Math.cos(ry) * o * 0.4, (j + 0.5) * 0.25, a[2] + (b[2] - a[2]) * u - Math.sin(ry) * o * 0.4, muro, { ry, k: 0.72 + caso(i, j, a[0]) * 0.5, ombra: j === r - 1 });
          }
        }
      };
      const rovina = (s: number) => (u: number) => 0.6 + Math.abs(Math.sin(u * 5 + s)) * 0.85 + caso(u * 9, s) * 0.3;
      conci([x0 + 0.2, 0, z0 + 0.2], [x0 + w - 0.2, 0, z0 + 0.2], (u) => 1.5 - u * 0.5 + caso(u * 8, 1) * 0.3);
      conci([x0 + 0.2, 0, z0 + 0.3], [x0 + 0.2, 0, z0 + h - 0.2], rovina(1));
      conci([x0 + w - 0.2, 0, z0 + 0.3], [x0 + w - 0.2, 0, z0 + h - 0.2], rovina(3));
      conci([x0 + 0.3, 0, z0 + h - 0.2], [x0 + 1.3, 0, z0 + h - 0.2], () => 0.8);
      conci([x0 + 2.5, 0, z0 + h - 0.2], [x0 + w - 0.3, 0, z0 + h - 0.2], () => 0.55);
      F.asse(w - 0.7, 0.05, h - 0.7, x0 + w / 2, 0.02, z0 + h / 2, '#5e4a36');
      F.asse(3.1, 0.12, 0.13, x0 + 1.9, 0.62, z0 + 1.4, '#4a3626', { rz: 0.36, ry: 0.4 });
      F.asse(2.2, 0.11, 0.12, x0 + 2.2, 0.2, z0 + 1.8, '#3e2e22', { rz: -0.08, ry: -0.7 });
      // letto di ferro, stufa, camino
      F.asse(0.7, 0.16, 1.2, x0 + 0.85, 0.24, z0 + 1.1, '#7a7468');
      F.pezzo(tornito([[0, 0], [0.24, 0], [0.26, 0.1], [0.24, 0.5], [0.16, 0.56], [0.07, 0.6], [0.07, 1.4], [0, 1.4]], 8), x0 + 3.2, 0, z0 + 0.8, '#4a4a52');
      // il leggio fuori dalla porta, col diario aperto sotto un vetro
      const lx = fq.x - 4.5, lz = fq.y + 1.75;
      F.pezzo(ramo([[lx, 0, lz], [lx, 0.5, lz], [lx, 0.86, lz]], [0.12, 0.06, 0.07], 6), 0, 0, 0, '#5a4028', { f: 'legno' });
      F.asse(0.66, 0.05, 0.46, lx, 0.94, lz + 0.04, '#6e4a2a', { rx: 0.5 });
      for (const s of [-1, 1]) F.pezzo(blocco(0.26, 0.04, 0.34, 0.01), lx + s * 0.135, 0.99, lz + 0.03, '#efe4c4', { rx: 0.5, rz: s * -0.08 });
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.pezzo(blocco(0.18, 0.006, 0.012, 0), lx + s * 0.135, 1.045 - i * 0.034, lz - 0.055 + i * 0.062, '#6a5a44', { rx: 0.5, ombra: false });
      for (let i = 0; i < 9; i++) F.pezzo(masso(i + 500, 0.24 + caso(i, 1) * 0.2, 0.16, 0.22, 13), x0 + caso(i, 2) * w, 0.05, z0 + h + 0.1 + caso(i, 3) * 0.5, '#8d867c', { f: 'pietra' });
    }

    // ── il galeone: poppa col castello ancora in piedi, prua squarciata, albero di traverso ──
    {
      const q = I('galeone');
      const scuro = '#5a4636';
      // prua, su un fianco: le ordinate escono dalla sabbia come costole
      relitto(F, { x: q.x - 4.3, y: -0.28, z: q.y + 5, ry: 0.06, rx: 0, rz: 0.05, L: 7.6, corsi: 7, seme: 3, larg: (u) => 1.55 * Math.pow(Math.sin(Math.min(1, u * 1.5 + 0.06) * Math.PI * 0.5), 0.7), alt: (u) => 2.05 + (1 - u) * 0.75, manca: (u, t, s) => (s > 0 ? t > 0.5 || caso(u * 40, t * 30, 1) < 0.3 : t > 0.86) || u > 0.78 + t * 0.12 || caso(u * 60, t * 40, s) < 0.12 });
      // poppa, dritta: scafo pieno, coperta, castello con la porta e la balconata
      const px = q.x + 5.5, pz = q.y + 4.6;
      const B = new Forme(), V = new Forme(true);
      relitto(B, { x: px, y: -0.22, z: pz, ry: Math.PI / 2, rx: 0, rz: -0.07, L: 4.6, corsi: 7, seme: 9, larg: (u) => 2.0 - Math.abs(u - 0.4) * 0.6, alt: () => 2.2, manca: (u, t, s) => u > 0.88 - t * 0.1 + caso(t * 30, s) * 0.08 || caso(u * 50, t * 30, s + 5) < 0.06 });
      // specchio di poppa verso chi guarda: parete dipinta, finestre, porta della cabina, balcone
      const S = new Lato(B, 'x', q.y + 6.86, 1), G = new Lato(V, 'x', q.y + 6.86, 1);
      for (let j = 0; j < 9; j++) B.asse(3.5 - Math.abs(j - 5) * 0.09, 0.27, 0.16, px, 0.12 + j * 0.265, q.y + 6.8 + (j % 2) * 0.015, j > 5 ? '#6a3a34' : j % 2 ? '#6e5a46' : '#7a6550', { k: 0.85 + caso(j, 4) * 0.3 });
      for (const s of [-1, 1]) B.pezzo(ramo([[px + s * 1.62, 0, q.y + 6.9], [px + s * 1.76, 1.3, q.y + 6.95], [px + s * 1.6, 2.6, q.y + 6.9], [px + s * 1.7, 3.0, q.y + 6.86]], [0.13, 0.12, 0.11, 0.05], 6), 0, 0, 0, '#c8a040', { f: 'legno', p: { giu: 0.6, su: 1.1 } });
      porta(S, px, 0.78, 1.16, '#4a3020', false);
      for (const s of [-1, 1]) finestra(S, G, px + s * 1.02, 1.55, 0.52, 0.5, null, false, '#c8a040', '#7affd0');
      B.asse(3.7, 0.13, 0.5, px, 2.52, q.y + 6.72, '#7a6550');
      for (let i = 0; i < 9; i++) if (i !== 3 && i !== 4) B.pezzo(tornito([[0, 0], [0.05, 0], [0.03, 0.1], [0.055, 0.2], [0.03, 0.32], [0.05, 0.4], [0, 0.4]], 6), px - 1.6 + i * 0.4, 2.58, q.y + 6.86, '#c8a040');
      B.asse(1.2, 0.08, 0.12, px - 1.2, 3.0, q.y + 6.86, '#7a6550');
      B.asse(1.8, 0.08, 0.12, px + 0.95, 2.98, q.y + 6.86, '#7a6550', { rz: -0.05 });
      for (let i = 0; i < 12; i++) if (i !== 7 && i !== 4) B.asse(0.27, 0.08, 3.6 - (i % 3) * 0.25, px - 1.55 + i * 0.28, 2.42, pz + 0.3, i % 2 ? '#7a6550' : '#6e5a46', { k: 0.8 + caso(i, 8) * 0.35, rx: 0.07 });
      // lanterna di poppa spenta, timone, lampada verde dei morti dentro
      B.pezzo(ramo([[px, 2.6, q.y + 6.9], [px, 3.4, q.y + 6.95]], [0.05, 0.03], 5), 0, 0, 0, '#c8a040');
      B.pezzo(tornito([[0, 0.5], [0.05, 0.42], [0.18, 0.32], [0.2, 0.06], [0.1, 0], [0, 0]].reverse() as [number, number][], 6), px, 3.4, q.y + 6.95, '#8a7a4a');
      const mesh: THREE.Mesh[] = [];
      for (const [f, mt] of [[B, fattoMat()], [V, luceMat()]] as const) {
        const me = f.mesh(mt);
        if (me) (statico.add(me), mesh.push(me));
      }
      ow.houses.push({ meshes: [], top: mesh, x0: q.x + 2.4, x1: q.x + 8.6, z0: q.y + 3.4, z1: q.y + 7, fade: 1, fadeTop: 1, open: false });
      // chiglia che unisce le due metà, sepolta; albero caduto con la coffa e la vela a brandelli
      F.pezzo(ramo([[q.x - 8.2, 0.1, q.y + 5], [q.x - 2, 0.02, q.y + 5], [q.x + 3.4, 0.06, q.y + 4.7]], [0.16, 0.18, 0.15], 6), 0, 0, 0, scuro, { f: 'legno' });
      F.pezzo(ramo([[q.x - 0.4, 0.05, q.y + 3.4], [q.x - 2.4, 1.5, q.y + 2.4], [q.x - 5.2, 3.3, q.y + 1.4]], [0.2, 0.17, 0.12], 7), 0, 0, 0, '#6a5440', { f: 'legno' });
      F.pezzo(ramo([[q.x - 4.6, 2.2, q.y + 0.2], [q.x - 3.6, 2.35, q.y + 1.9], [q.x - 2.6, 2.4, q.y + 3.7]], [0.06, 0.09, 0.06], 6), 0, 0, 0, '#5a4636', { f: 'legno' });
      const tela: number[] = [];
      const K = 7;
      const tp = (i: number, j: number): P3 => {
        const u = i / K, w = (j / 4) * (0.62 + caso(i, 7) * 0.55);
        return [q.x - 4.5 + u * 1.8 + Math.sin(u * 7) * 0.07 * w * 3, 2.2 + u * 0.18 - w * 1.5, q.y + 0.35 + u * 3.2 + Math.sin(j * 1.4 + i) * 0.1];
      };
      for (let i = 0; i < K; i++) for (let j = 0; j < 4; j++) {
        if (j === 3 && i % 3 === 1) continue;
        const a = tp(i, j), b = tp(i + 1, j), c = tp(i + 1, j + 1), e = tp(i, j + 1);
        tela.push(...a, ...b, ...c, ...a, ...c, ...e, ...a, ...c, ...b, ...a, ...e, ...c);
      }
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.Float32BufferAttribute(tela, 3));
      F.pezzo(tg, 0, 0, 0, '#b8b09c', { f: 'intonaco', p: { giu: 0.66, su: 1.05, grana: 0.12 } });
      // polena: una sirena consumata, rivolta al mare; àncora mezza sepolta, cannone, botti
      F.pezzo(ramo([[q.x - 8.4, 1.6, q.y + 5], [q.x - 9.0, 1.95, q.y + 5], [q.x - 9.35, 2.5, q.y + 5], [q.x - 9.4, 2.8, q.y + 5]], [0.2, 0.19, 0.16, 0.09], 7), 0, 0, 0, '#a8925e', { f: 'legno' });
      F.pezzo(masso(61, 0.16, 0.19, 0.16, 16), q.x - 9.42, 2.92, q.y + 5, '#b8a06a', { f: 'legno' });
      F.pezzo(ramo([[q.x - 9.3, 2.98, q.y + 5], [q.x - 9.05, 2.7, q.y + 5.02], [q.x - 8.85, 2.3, q.y + 5]], [0.14, 0.13, 0.03], 6), 0, 0, 0, '#7a6438', { f: 'legno' });
      const ax = q.x + 8.8, az = q.y + 6.9;
      F.pezzo(ramo([[ax, 0, az], [ax + 0.3, 0.8, az - 0.1], [ax + 0.55, 1.5, az - 0.2]], [0.1, 0.085, 0.07], 6), 0, 0, 0, '#5a4a44', { f: 'pietra' });
      F.pezzo(ramo([[ax - 0.75, 0.55, az + 0.1], [ax - 0.4, 0.1, az + 0.05], [ax, 0, az], [ax + 0.5, 0, az], [ax + 0.85, 0.3, az]], [0.03, 0.09, 0.11, 0.09, 0.03], 6), 0, 0, 0, '#5a4a44', { f: 'pietra' });
      F.pezzo(ramo([[ax + 0.2, 1.35, az - 0.5], [ax + 0.52, 1.4, az - 0.18], [ax + 0.8, 1.45, az + 0.15]], [0.05, 0.07, 0.05], 5), 0, 0, 0, '#5e4630', { f: 'legno' });
      F.pezzo(tornito([[0, -0.75], [0.15, -0.75], [0.2, -0.6], [0.15, -0.1], [0.13, 0.55], [0.18, 0.66], [0.18, 0.75], [0.09, 0.75], [0.08, 0.5], [0, 0.5]], 10), q.x + 1.5, 0.2, q.y + 6.2, '#3f4448', { rx: Math.PI / 2 - 0.12, rz: 0.7, ord: 'YXZ', ry: 0.7, p: { giu: 0.8, su: 1.25 } });
      for (const [x, z, r] of [[1.0, 1.9, 0.4], [2.2, 7.2, 1.2], [-1.3, 7.3, 2.2]] as const) F.pezzo(tornito([[0, -0.32], [0.2, -0.32], [0.27, -0.08], [0.27, 0.08], [0.2, 0.32], [0, 0.32]], 10), q.x + x, 0.2, q.y + z, '#7a5a3a', { f: 'legno', rx: Math.PI / 2, ord: 'YXZ', ry: r });
    }

    // ── l'atollo: le tre conche e l'ostrica del santuario ──
    {
      const q = I('atollo');
      for (const p of m.posti) {
        if (!p.id.startsWith('conca-')) continue;
        const x = p.x, z = p.z - 1.1;
        if (p.id === 'conca-gigante') conca(F, x, z, 1.3, 0.5, '#e8dcc4', '#b88a5a', '#f0b8a0');
        else if (p.id === 'conca-bimbo') conca(F, x, z, 0.68, 0.7, '#a8d0d8', '#5a94a4', '#f4ecd8');
        else conca(F, x, z, 0.98, 0.4, '#f0c0c0', '#c8788a', '#ffe0d0');
      }
      const x = q.x + 0.5, z = q.y - 0.5;
      // base di corallo a rami, con la lastra incisa davanti
      F.pezzo(tornito([[0, 0], [1.5, 0], [1.42, 0.16], [1.1, 0.3], [0, 0.34]], 12), x, 0, z, '#c8a888', { f: 'pietra', p: { giu: 0.7, su: 1.1 } });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + 0.2, r = 1.5 + caso(i, 3) * 0.25, h = 0.5 + caso(i, 4) * 0.55;
        if (Math.cos(a - Math.PI / 2) > 0.86) continue;
        const c = ['#d8687a', '#e08a5a', '#c8a0d0'][i % 3];
        const X0 = x + Math.cos(a) * r, Z0 = z + Math.sin(a) * r * 0.92;
        F.pezzo(ramo([[X0, -0.1, Z0], [X0 + Math.cos(a) * 0.05, h * 0.55, Z0], [X0 + Math.cos(a) * 0.16, h, Z0 + Math.sin(a) * 0.1]], [0.075, 0.055, 0.03], 5), 0, 0, 0, c);
        for (const k of [-1, 1]) F.pezzo(ramo([[X0, h * 0.42, Z0], [X0 + Math.sin(a) * 0.2 * k, h * 0.75, Z0 - Math.cos(a) * 0.2 * k]], [0.045, 0.02], 4), 0, 0, 0, c, { k: 1.1 });
      }
      F.sasso(1.0, 0.12, 0.6, x, 0.24, z + 1.62, '#8d9a98', { rx: 0.55 });
      for (let i = 0; i < 3; i++) F.pezzo(blocco(0.7 - (i % 2) * 0.16, 0.012, 0.035, 0), x, 0.375 - i * 0.075, z + 1.55 + i * 0.13, '#3f5a5e', { rx: 0.55, ombra: false });
      const C = condivisiMat().solido;
      const vm = (giu: boolean) => {
        const f = new Forme();
        f.pezzo(valva(giu), 0, 0, 0, giu ? '#b0a8b8' : '#c4bccc', { f: 'intonaco', p: { giu: 0.74, su: 1.16, grana: 0.05 } });
        return f.mesh(C)!;
      };
      const sotto = vm(true);
      sotto.position.set(x, 0.72, z - 0.75);
      statico.add(sotto);
      this.sopra = new THREE.Group();
      this.sopra.position.set(x, 0.76, z - 0.75);
      const vs = vm(false);
      vs.castShadow = false;
      this.sopra.add(vs);
      mv.vivo.add(this.sopra);
      const pf = new Forme();
      pf.pezzo(masso(4, 0.3, 0.3, 0.3, 34), 0, 0, 0, '#eef6f4', { p: { giu: 0.8, su: 1.2, grana: 0.02 } });
      this.perla = pf.mesh(condivisiMat().metallo)!;
      this.perla.castShadow = false;
      this.perla.position.set(x, 0.72, z + 0.1);
      const pl = new THREE.SpriteMaterial({ map: glowTex(), color: '#8affea', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      pl.userData.steady = true;
      this.perlaLuce = new THREE.Sprite(pl);
      this.perlaLuce.position.set(x, 0.85, z + 0.2);
      this.perlaLuce.scale.setScalar(2.4);
      mv.vivo.add(this.perla, this.perlaLuce);
    }

    // ── Isola Senza Nome: la pietra di Livia, la sciabola, il cerchio che brilla ──
    {
      const q = I('senzanome');
      const x = q.x + 0.5, z = q.y - 1.5;
      F.pezzo(tornito([[0, 0], [1.35, 0], [1.3, 0.1], [0, 0.14]], 12, 1, 0.8), x, 0, z + 0.4, '#5c6a68', { f: 'pietra' });
      F.pezzo(masso(77, 0.62, 0.95, 0.22, 24), x, 0.86, z - 0.12, '#8a9a98', { f: 'pietra', p: { giu: 0.6, su: 1.18, base: '#3a6a5a', baseK: 0.45 } });
      F.sasso(1.2, 0.2, 0.9, x, 0.2, z + 0.62, '#76857f', { ry: 0.04 });
      for (let i = 0; i < 5; i++) L.pezzo(blocco(0.05, 0.12, 0.02, 0), x - 0.2 + i * 0.1, 1.12, z + 0.105, '#7af0dc', { k: 0.9 });
      L.pezzo(blocco(0.4, 0.022, 0.02, 0), x, 0.92, z + 0.115, '#7af0dc', { k: 0.6 });
      // la sciabola del capitano, piantata di lato
      F.pezzo(ramo([[x + 1.0, 0.02, z + 0.5], [x + 1.02, 0.5, z + 0.48], [x + 1.1, 0.95, z + 0.42]], [0.012, 0.045, 0.04], 4).scale(1, 1, 1), 0, 0, 0, '#c8d4d8');
      F.pezzo(ramo([[x + 0.92, 0.98, z + 0.4], [x + 1.12, 1.0, z + 0.42], [x + 1.28, 0.96, z + 0.44]], [0.025, 0.04, 0.025], 5), 0, 0, 0, '#c8a040');
      F.pezzo(ramo([[x + 1.12, 1.0, z + 0.42], [x + 1.18, 1.26, z + 0.38]], [0.034, 0.04], 5), 0, 0, 0, '#4a2a22');
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4, r = 0.95 + caso(i, 2) * 0.55;
        F.pezzo(ramo([[x + Math.cos(a) * r, 0, z + 0.5 + Math.sin(a) * r * 0.75], [x + Math.cos(a) * r, 0.2, z + 0.5 + Math.sin(a) * r * 0.75]], [0.012, 0.01], 3), 0, 0, 0, '#5a9a7a', { ombra: false });
        L.pezzo(masso(i, 0.06, 0.045, 0.06, 9), x + Math.cos(a) * r, 0.23, z + 0.5 + Math.sin(a) * r * 0.75, i % 2 ? '#bafcf0' : '#e8d8ff', { k: 0.95 });
      }
      for (let k = 0; k < 7; k++) {
        const a = 0.45 + (k / 7) * TAU;
        const X0 = Math.round(q.x + Math.cos(a) * 4.6) + 0.5, Z0 = Math.round(q.y - 1 + Math.sin(a) * 4.2) + 0.5;
        if (d.obj[Math.floor(Z0) * d.w + Math.floor(X0)] !== 17) continue;
        const h = 1.5 + caso(k, 4) * 0.8;
        F.pezzo(masso(k + 210, 0.42, h * 0.62, 0.3, 22), X0, h * 0.5, Z0, '#6a7a7c', { f: 'pietra', ry: a, rz: (caso(k, 6) - 0.5) * 0.2, p: { giu: 0.55, su: 1.15, base: '#2f5a4e', baseK: 0.5 } });
        for (let i = 0; i < 3; i++) L.pezzo(blocco(0.09 + (i % 2) * 0.08, 0.035, 0.02, 0), X0 + (i - 1) * 0.02, h * 0.45 + i * 0.17, Z0 + 0.3, '#7af0dc', { k: 0.75, rz: (i - 1) * 0.5 });
      }
      for (let i = 0; i < 12; i++) {
        const a = i * 0.9 + 0.3, r = 8 + caso(i, 9) * 4, X0 = q.x + Math.cos(a) * r, Z0 = q.y + Math.sin(a) * r;
        if (rivaAt(m, X0, Z0) < 1.2 || d.obj[Math.floor(Z0) * d.w + Math.floor(X0)]) continue;
        for (let k = 0; k < 3; k++) L.pezzo(cristallo(0.07 + k * 0.02, 0.34 + caso(i, k) * 0.35, i + k), X0 + (k - 1) * 0.14, -0.02, Z0 + (k % 2) * 0.1, k % 2 ? '#5ad0e8' : '#8a7af0', { k: 0.62, rz: (k - 1) * 0.35 });
      }
    }

    for (const f of [...F.riquadri(fattoMat(), 20), ...L.riquadri(luceMat(), 20)]) statico.add(f);

    // ── palme: una mesh a istanze per isola e per forma ──
    // stessa grana di foglia degli alberi (e quindi gli stessi programmi già pronti)
    const grana = leafTex();
    grana.wrapS = grana.wrapT = THREE.RepeatWrapping;
    grana.generateMipmaps = true;
    grana.minFilter = THREE.LinearMipmapLinearFilter;
    const pm = new THREE.MeshStandardMaterial({ map: grana, vertexColors: true, roughness: 0.95, shadowSide: THREE.DoubleSide });
    pm.color.setScalar(1.35);
    pm.userData.steady = true;
    // la chioma che copre chi gioca si dirada (la stessa trama fitta a ogni fotogramma: niente ordinamenti)
    pm.onBeforeCompile = (sh) => {
      sh.uniforms.uEroe = this.eroe;
      sh.vertexShader = 'uniform vec2 uEroe;\nvarying float vCopre;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vCopre = 0.0;
  #ifdef USE_INSTANCING
    vCopre = 1.0 - smoothstep(1.3, 2.4, length(uEroe - instanceMatrix[3].xz + vec2(0.0, 1.8)));
  #endif`);
      sh.fragmentShader = 'varying float vCopre;\n' + sh.fragmentShader.replace('#include <map_fragment>', `if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < vCopre * 0.72) discard;
#include <map_fragment>`);
    };
    pm.customProgramCacheKey = () => 'palma';
    for (const q of m.isole)
      for (const v of [0, 1]) {
        const l = m.palme.filter((p) => Math.hypot(p.x - q.x, p.z - q.y) < q.r + 3 && Math.floor(p.k * 10) % 2 === v);
        if (!l.length) continue;
        const me = new THREE.InstancedMesh(palma(v * 0.7), pm, l.length);
        const o = new THREE.Object3D();
        l.forEach((p, i) => {
          o.position.set(p.x, 0, p.z);
          o.rotation.y = p.k;
          o.scale.setScalar(p.h);
          o.updateMatrix();
          me.setMatrixAt(i, o.matrix);
          me.setColorAt(i, new THREE.Color().setScalar(0.88 + caso(i, v) * 0.24));
        });
        me.castShadow = me.receiveShadow = true;
        me.computeBoundingSphere();
        statico.add(me);
      }
    this.palmaMat = pm;

    // ── Nonna Marea ──
    {
      const g = gustoTarta(), C = condivisiMat().solido;
      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const guscio = new THREE.Mesh(g.guscio, C), testa = new THREE.Mesh(g.testa, C);
      testa.position.set(0, -0.35, 3.2);
      testa.scale.setScalar(1.35);
      const pinne = [0, 1, 2, 3].map((i) => {
        const p = new THREE.Mesh(g.pinna, C);
        p.position.set(i % 2 ? 1.9 : -1.9, -0.42, i < 2 ? 1.75 : -1.8);
        p.scale.set(i % 2 ? 1 : -1, 1, 1).multiplyScalar(i < 2 ? 1 : 0.66);
        return p;
      });
      // specchiare con scala negativa girerebbe le facce: si gira la geometria una volta
      const spec = g.pinna.clone().scale(-1, 1, 1);
      const ps = spec.getAttribute('position') as THREE.BufferAttribute, pn = spec.getAttribute('normal') as THREE.BufferAttribute;
      const cl = spec.getAttribute('color') as THREE.BufferAttribute, uv = spec.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < ps.count; i += 3)
        for (const at of [ps, pn, cl, uv]) {
          const n = at.itemSize, a = at.array;
          for (let k = 0; k < n; k++) {
            const t = a[(i + 1) * n + k];
            a[(i + 1) * n + k] = a[(i + 2) * n + k];
            a[(i + 2) * n + k] = t;
          }
        }
      pinne.forEach((p, i) => {
        if (i % 2 === 0) {
          p.geometry = spec;
          p.scale.x = Math.abs(p.scale.x);
        }
      });
      root.add(guscio, testa, ...pinne);
      root.visible = false;
      mv.vivo.add(root);
      this.tarta = { g: root, testa, pinne };
    }
    const cg = cassaGeo();
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(cg, condivisiMat().solido);
      c.visible = false;
      c.rotation.order = 'YXZ';
      mv.vivo.add(c);
      this.casseM.push(c);
    }
    // lucciole di spore sull'isola senza nome
    const lm = new THREE.SpriteMaterial({ map: glowTex(), color: '#9affea', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    lm.userData.steady = true;
    const sn = I('senzanome');
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(lm);
      s.scale.setScalar(0.16 + caso(i, 1) * 0.12);
      s.visible = false;
      mv.vivo.add(s);
      this.luciole.push({ s, x: sn.x + (caso(i, 2) - 0.5) * 18, z: sn.y + (caso(i, 3) - 0.5) * 16, f: i * 1.7 });
    }
  }
  private palmaMat: THREE.Material;
  /** dove sta chi gioca: le palme davanti si diradano */
  readonly eroe = { value: new THREE.Vector2(-99, -99) };

  /** la campana dell'isola più vicina suona */
  rintocco(x: number, z: number) {
    let b = this.campane[0], bd = 1e9;
    for (const c of this.campane) {
      const dd = Math.hypot(c.m.position.x - x, c.m.position.z - z);
      if (dd < bd) ((bd = dd), (b = c));
    }
    if (b && bd < 6) b.t = 0;
  }

  frame(dt: number, t: number, cx: number, cz: number, notte: number) {
    if (!this.mv.vicino) return;
    const near = (x: number, z: number, r: number) => Math.abs(x - cx) < r && Math.abs(z - cz) < r;
    // faro: la lampada si accende crescendo, poi il fascio gira piano; di giorno si vede appena
    const lm = this.lampada.material as THREE.SpriteMaterial;
    if (this.accensione >= 0) this.accensione += dt;
    const on = this.faro ? (this.accensione >= 0 ? Math.min(1, Math.max(0, (this.accensione - 0.9) / 1.6)) : 1) : 0;
    lm.opacity += (on * (0.55 + notte * 0.4) - lm.opacity) * Math.min(1, dt * 4);
    this.lampada.scale.setScalar(2.6 + notte * 2 + Math.sin(t * 11) * 0.08 + (this.accensione >= 0 && this.accensione < 4 ? Math.sin(Math.min(1, this.accensione / 4) * Math.PI) * 5 : 0));
    this.lampada.visible = lm.opacity > 0.01 && near(this.faroX, this.faroZ, 46);
    this.fasci.opacity += (on * (0.09 + notte * 0.34) - this.fasci.opacity) * Math.min(1, dt * 2);
    this.fascio.visible = this.fasci.opacity > 0.01 && near(this.faroX, this.faroZ, 64);
    this.fascio.rotation.y = t * 0.42;
    // ostrica: il coperchio si solleva con un piccolo rimbalzo
    const v = this.aperto ? 1 : 0;
    this.apertura += (v - this.apertura) * Math.min(1, dt * 0.9);
    const a = this.apertura;
    this.sopra.rotation.x = -(0.05 + a * 0.95) - Math.sin(t * 0.8) * 0.02;
    this.perlaLuce.material.opacity = a * (0.45 + Math.sin(t * 2.2) * 0.12);
    this.perla.position.y = 0.66 + a * 0.12 + Math.sin(t * 1.3) * 0.03 * a;
    const at = near(this.sopra.position.x, this.sopra.position.z, 26);
    this.sopra.visible = this.perla.visible = at;
    this.perlaLuce.visible = at && a > 0.02;
    // campane
    for (const c of this.campane) {
      c.t += dt;
      const f = Math.exp(-c.t * 0.9);
      c.m.rotation.z = Math.sin(c.t * 9) * 0.75 * f + Math.sin(t * 1.1 + c.m.position.x) * 0.05;
      c.m.visible = near(c.m.position.x, c.m.position.z, 28);
    }
    // casse: galleggiano mezze sommerse, girano su sé stesse
    this.casseM.forEach((o, i) => {
      const c = this.casse[i];
      o.visible = !!c && near(c.x, c.z, 26);
      if (!o.visible) return;
      const y = pelo(this.mv.mare, c.x, c.z, t), e = 0.5;
      o.position.set(c.x, y + 0.02, c.z);
      o.rotation.set((y - pelo(this.mv.mare, c.x, c.z + e, t)) * 1.6 + 0.12, t * 0.12 + i * 2, (pelo(this.mv.mare, c.x + e, c.z, t) - y) * 1.6 + 0.1);
    });
    // Nonna Marea respira, nuota sul posto e, se la si saluta, alza la testa e guarda
    const T = tartaruga(this.giorno), g = this.tarta;
    g.g.visible = near(T.x, T.z, 30);
    if (g.g.visible) {
      this.saluto = Math.max(0, this.saluto - dt * 0.22);
      const s = Math.sin(Math.min(1, this.saluto) * Math.PI);
      const y = pelo(this.mv.mare, T.x, T.z, t);
      g.g.position.set(T.x, y * 0.6 - 0.28 + Math.sin(t * 0.55) * 0.09 + s * 0.22, T.z);
      g.g.rotation.set(Math.sin(t * 0.55 + 0.6) * 0.03 - s * 0.05, T.f + Math.sin(t * 0.1) * 0.12, Math.sin(t * 0.4) * 0.025);
      g.testa.position.y = -0.35 + Math.sin(t * 0.55 + 0.4) * 0.07 + s * 0.55;
      g.testa.rotation.x = 0.1 - s * 0.42 + Math.sin(t * 0.5) * 0.05;
      g.testa.rotation.y = Math.sin(t * 0.27) * 0.3 * (1 - s);
      g.pinne.forEach((p, i) => {
        const l = i % 2 ? 1 : -1, k = Math.sin(t * 0.9 + (i < 2 ? 0 : 1.5));
        p.rotation.set(0.1 * k, l * (0.18 + k * 0.28), -l * (0.12 + k * 0.2));
      });
    }
    for (const l of this.luciole) {
      l.s.visible = near(l.x, l.z, 24);
      if (l.s.visible) l.s.position.set(l.x + Math.sin(t * 0.4 + l.f) * 1.3, 0.7 + Math.sin(t * 0.7 + l.f * 2) * 0.5, l.z + Math.cos(t * 0.33 + l.f) * 1.1);
    }
  }

  campioni(): THREE.Object3D[] {
    const g = new THREE.PlaneGeometry(1, 1);
    const p = new THREE.InstancedMesh(palma(0), this.palmaMat, 1);
    p.setMatrixAt(0, new THREE.Matrix4());
    p.setColorAt(0, new THREE.Color('#fff'));
    p.castShadow = p.receiveShadow = true;
    // three.js tiene un solo materiale per le ombre: il programma "senza texture" nasce solo quando un
    // pezzo semplice viene dopo uno a istanze. Qui succede apposta, non in mezzo al gioco
    const liscio = new THREE.Mesh(blocco(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: '#888888' }));
    liscio.material.userData.steady = true;
    liscio.castShadow = true;
    return [new THREE.Mesh(g, this.fasci), new THREE.Sprite(this.lampada.material), new THREE.Sprite(this.perlaLuce.material), p, liscio, new THREE.Mesh(blocco(0.3, 0.3, 0.3), condivisiMat().metallo)];
  }
}

let fT: THREE.CanvasTexture | null = null;
/** fascio di luce: pieno vicino alla lampada, sfumato ai lati e in fondo */
function fascioTex(): THREE.CanvasTexture {
  if (fT) return fT;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  const im = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 64; x++) {
      const u = (x + 0.5) / 32 - 1, v = y / 127;
      const a = Math.pow(Math.max(0, 1 - u * u), 1.6) * Math.pow(1 - v, 1.25) * (0.82 + 0.18 * Math.sin(u * 13 + v * 3));
      const k = (y * 64 + x) * 4;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.round(a * 255);
      im.data[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  fT = new THREE.CanvasTexture(c);
  return fT;
}
