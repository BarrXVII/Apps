// Gli avamposti alleati: dodici posti amici, ognuno fatto con quello che la sua terra offre.
// In comune hanno ciò che li fa riconoscere da lontano: lo stendardo turchese con la pietra d'oro,
// le lanterne ai due lati di ogni ingresso e il fuoco acceso con la pentola sopra.
// Ogni avamposto è una mesh sola per le cose ferme e una per le luci; casa e torretta stanno a parte
// perché si velano quando coprono l'eroe. Si muovono solo gli stendardi, e solo da vicino.
import { vivo } from './fermo';
import * as THREE from 'three';
import type { OverworldData } from '../game/overworld';
import type { AvampostoId, AvampostoPosto, Pezzo } from '../game/avamposti';
import type { MondoScene } from './mondo';
import type { OverworldScene } from './overworld';
import { Forme, blocco, caso, cristallo, fattoMat, luceMat, masso, ramo, rullo, tornito, type Posa } from './forme';
import { banco, merce, rastrelliera } from './banchi';
import { Lato, comignolo, finestra, porta, tetto, timpano, vesti, type Falda } from './edifici';

type P3 = [number, number, number];
type Cinta = 'graticcio' | 'tronchi' | 'corda' | 'ferro' | 'basalto' | 'crudo' | 'neve' | 'funghi' | 'molo' | 'secco' | 'gabbioni' | 'cataste';
type Torre = 'legno' | 'pietra' | 'crudo' | 'fungo';

interface Tema {
  legno: string;
  legnoS: string;
  legnoC: string;
  pietra: string;
  tela: string;
  tela2: string;
  luce: string;
  cinta: Cinta;
  torre: Torre;
  /** copertura di casa e torretta */
  tetto: string;
  muro: string;
  stile: 'legno' | 'pietra' | 'graticcio' | 'intonaco';
  neve?: boolean;
}

const BASE = { legno: '#7d5230', legnoS: '#4a3020', legnoC: '#9a6a3e', pietra: '#8d867c', luce: '#ffb75a' };
const TEMI: Record<AvampostoId, Tema> = {
  prati: { ...BASE, tela: '#d8b45a', tela2: '#f0e4c0', cinta: 'graticcio', torre: 'legno', tetto: '#d0a24a', muro: '#e6d6b0', stile: 'graticcio' },
  bosco: { ...BASE, legno: '#6e4a2c', legnoC: '#8a6038', tela: '#4a6a3a', tela2: '#7a8a4a', cinta: 'tronchi', torre: 'legno', tetto: '#5a6a34', muro: '#8a5c36', stile: 'legno' },
  palude: { ...BASE, legno: '#665840', legnoS: '#3c3426', legnoC: '#86754e', tela: '#5a6a4a', tela2: '#8a8a5a', luce: '#ffcf5a', cinta: 'corda', torre: 'legno', tetto: '#5f6a3c', muro: '#75684a', stile: 'legno' },
  cimitero: { ...BASE, pietra: '#7c7a80', legno: '#5a4636', tela: '#4a4668', tela2: '#8a86a8', luce: '#ffd890', cinta: 'ferro', torre: 'pietra', tetto: '#4c5266', muro: '#8c8a92', stile: 'pietra' },
  cenere: { ...BASE, pietra: '#4a4444', legno: '#54382a', legnoS: '#2e221c', legnoC: '#6e4a34', tela: '#8a3a28', tela2: '#c8683a', luce: '#ff8a3a', cinta: 'basalto', torre: 'pietra', tetto: '#7a2e24', muro: '#5a5252', stile: 'pietra' },
  dune: { ...BASE, pietra: '#c8a878', legno: '#9a7448', legnoS: '#6a4a2c', legnoC: '#c09a62', tela: '#c84a48', tela2: '#f0d8a0', cinta: 'crudo', torre: 'crudo', tetto: '#d8b880', muro: '#dcbc88', stile: 'intonaco' },
  gelo: { ...BASE, legno: '#6a5648', legnoS: '#42362e', legnoC: '#8a7462', pietra: '#8a929c', tela: '#4a6a8a', tela2: '#c8d4e0', cinta: 'neve', torre: 'legno', tetto: '#e6eef6', muro: '#7a6250', stile: 'legno', neve: true },
  selva: { ...BASE, legno: '#5e4658', legnoS: '#3a2c3a', legnoC: '#86647a', tela: '#7a4a92', tela2: '#c8a0d8', luce: '#a8ffe0', cinta: 'funghi', torre: 'fungo', tetto: '#a8486a', muro: '#e6d8c4', stile: 'intonaco' },
  porto: { ...BASE, legno: '#8a6e50', legnoS: '#54422f', legnoC: '#ab8d68', tela: '#3a6a8a', tela2: '#f0e8d4', cinta: 'molo', torre: 'legno', tetto: '#3f6f86', muro: '#d8ccb4', stile: 'legno' },
  valico: { ...BASE, pietra: '#8a8078', tela: '#7a5a44', tela2: '#c8b088', cinta: 'secco', torre: 'pietra', tetto: '#6a5a58', muro: '#968c80', stile: 'pietra' },
  sudest: { ...BASE, legno: '#7a6240', legnoC: '#a08a58', tela: '#4a7a74', tela2: '#c8c090', cinta: 'gabbioni', torre: 'legno', tetto: '#b09a5a', muro: '#b8a47c', stile: 'graticcio' },
  sudovest: { ...BASE, legno: '#8a5a34', legnoC: '#b8804c', tela: '#a8483a', tela2: '#e8d0a0', cinta: 'cataste', torre: 'legno', tetto: '#8a4a2c', muro: '#a8703e', stile: 'legno' },
};

const NEVE = '#eef4fa';
const CORDA = '#c8b080';
const FERRO = '#33312f';
const TURCHESE = '#2c94a0';
const ORO = '#f0c050';

/** Foglio di stoffa (o altro) su una griglia di punti, visibile da tutti e due i lati. */
function telo(fn: (u: number, v: number) => P3, nu: number, nv: number, sp = 0.02): THREE.BufferGeometry {
  const pos: number[] = [];
  const g = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => new THREE.Vector3(...fn(i / nu, j / nv))));
  const n = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
      n.subVectors(c, a).cross(e.subVectors(d, b)).normalize().multiplyScalar(sp / 2);
      const p = (q: THREE.Vector3, s: number) => pos.push(q.x + n.x * s, q.y + n.y * s, q.z + n.z * s);
      for (const q of [a, b, c, a, c, d]) p(q, 1);
      for (const q of [a, c, b, a, d, c]) p(q, -1);
    }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.computeVertexNormals();
  return o;
}

const L = (o: Posa = {}): Posa => ({ f: 'legno', ...o });
const S = (o: Posa = {}): Posa => ({ f: 'pietra', ...o });

/** palo tondo, dritto, con la testa smussata (o a punta) */
const palo = (F: Forme, x: number, z: number, h: number, r: number, c: string, punta = 0, o: Posa = {}) =>
  F.pezzo(tornito(punta ? [[r * 1.08, -0.05], [r, 0.1], [r * 0.94, h - punta], [0, h]] : [[r * 1.08, -0.05], [r, 0.1], [r * 0.94, h - r * 0.4], [r * 0.7, h], [0, h]], 7), x, 0, z, c, L({ p: { giu: 0.6, su: 1.12 }, ...o }));
/** asta fra due punti */
const asta = (F: Forme, a: P3, b: P3, r: number, c: string, o: Posa = {}, seg = 6) =>
  F.pezzo(ramo([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [r, r, r * 0.92], seg), 0, 0, 0, c, L(o));
/** corda che pende fra due punti */
const corda = (F: Forme, a: P3, b: P3, giu: number, c = CORDA, r = 0.022) => {
  const n = 5;
  const pts = Array.from({ length: n + 1 }, (_, i): P3 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n - Math.sin((i / n) * Math.PI) * giu, a[2] + ((b[2] - a[2]) * i) / n]);
  F.pezzo(ramo(pts, pts.map(() => r), 4), 0, 0, 0, c, { ombra: false });
};

/** Lanterna di ferro coi vetri accesi: appesa (con la catenella) o poggiata. */
function lanterna(F: Forme, V: Forme, x: number, y: number, z: number, luce: string, s = 1, appesa = 0) {
  F.pezzo(tornito([[0, 0], [0.1 * s, 0], [0.1 * s, 0.03 * s], [0.07 * s, 0.05 * s]], 6), x, y, z, FERRO);
  V.pezzo(tornito([[0.058 * s, 0.04 * s], [0.078 * s, 0.1 * s], [0.064 * s, 0.22 * s]], 6), x, y, z, luce);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.78;
    F.pezzo(blocco(0.018 * s, 0.2 * s, 0.018 * s, 0), x + Math.cos(a) * 0.082 * s, y + 0.13 * s, z + Math.sin(a) * 0.082 * s, FERRO, { ombra: false });
  }
  F.pezzo(tornito([[0.11 * s, 0.22 * s], [0.06 * s, 0.29 * s], [0.02 * s, 0.31 * s], [0, 0.34 * s]], 6), x, y, z, FERRO);
  if (appesa) F.pezzo(ramo([[x, y + 0.3 * s, z], [x, y + 0.3 * s + appesa, z]], [0.012, 0.012], 4), 0, 0, 0, FERRO, { ombra: false });
}

/** Lo stendardo alleato: telo turchese a coda di rondine, orlo d'oro, la pietra del viaggio ricamata. */
function stendardo(F: Forme, w: number, h: number) {
  const onda = (u: number, v: number) => Math.sin(u * 3.4 + v * 2.2) * 0.045 * v;
  const giu = (u: number) => 1 - (0.5 - Math.abs(u - 0.5)) * 0.42;
  F.pezzo(telo((u, v) => [(u - 0.5) * w, -v * h * giu(u), onda(u, v)], 8, 5, 0.02), 0, 0, 0, TURCHESE, { p: { giu: 0.82, su: 1.08, grana: 0.03 } });
  for (const s of [0, 1]) F.pezzo(telo((u, v) => [(s - 0.5) * w * 0.98 + (u - 0.5) * 0.06, -v * h, onda(s, v) + 0.004], 1, 5, 0.034), 0, 0, 0, ORO, { ombra: false });
  F.pezzo(telo((u, v) => [(u - 0.5) * w, -h * giu(u) + v * 0.06, onda(u, 1) + 0.004], 8, 1, 0.034), 0, 0, 0, ORO, { ombra: false });
  // la pietra: rombo d'oro col cuore chiaro, tre raggi sopra
  const ey = -h * 0.4;
  for (const [k, c, z] of [[1, ORO, 0.045], [0.55, '#c8fbff', 0.06]] as const) F.pezzo(blocco(w * 0.3 * k, w * 0.3 * k, 0.03, 0), 0, ey, z, c, { rz: Math.PI / 4, ombra: false });
  for (const a of [-0.6, 0, 0.6]) F.pezzo(blocco(0.03, w * 0.16, 0.03, 0), Math.sin(a) * w * 0.34, ey + Math.cos(a) * w * 0.34, 0.045, ORO, { rz: -a, ombra: false });
}

// ───────────────────────── cinta ─────────────────────────

/** Un tratto di cinta: `at(s)` dà il punto a distanza s dall'inizio, con la direzione del muro. */
interface Tratto {
  len: number;
  at(s: number): { x: number; z: number; a: number };
  /** capi liberi (un ingresso): lì vanno i pilastri */
  capi: [boolean, boolean];
}

function tratti(p: AvampostoPosto): Tratto[] {
  const out: Tratto[] = [];
  const { def } = p;
  if (def.box) {
    const b = def.box;
    const lato = (list: number[], f: (u: number) => { x: number; z: number; a: number }, salda: (u: number) => boolean) => {
      list.sort((m, n) => m - n);
      for (let i = 0; i < list.length; ) {
        let j = i;
        while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++;
        const u0 = list[i] + (salda(list[i]) ? 0.5 : 0), u1 = list[j] + 1 - (salda(list[j]) ? 0.5 : 0);
        out.push({ len: u1 - u0, at: (s) => f(u0 + s), capi: [!salda(list[i]), !salda(list[j])] });
        i = j + 1;
      }
    };
    const ang = (y: number) => y === b.y0 || y === b.y1;
    lato(p.cinta.filter((c) => c.x === b.x0).map((c) => c.y), (u) => ({ x: b.x0 + 0.5, z: u, a: -Math.PI / 2 }), ang);
    for (const y of [b.y0, b.y1]) lato(p.cinta.filter((c) => c.y === y).map((c) => c.x), (u) => ({ x: u, z: y + 0.5, a: 0 }), (x) => x === b.x0);
    return out;
  }
  const cx = def.x + 0.5, cz = def.y + 0.5, R = def.r;
  const A = p.cinta.map((c) => Math.atan2(c.y - def.y, c.x - def.x)).sort((a, b) => a - b);
  if (!A.length) return out;
  // si parte da un varco, così nessun tratto è spezzato a metà
  const buco = 1.75 / R;
  let k0 = A.findIndex((a, i) => a - (i ? A[i - 1] : A[A.length - 1] - Math.PI * 2) > buco);
  if (k0 < 0) k0 = 0;
  const G = A.map((_, i) => A[(i + k0) % A.length] + (i + k0 >= A.length ? Math.PI * 2 : 0));
  for (let i = 0; i < G.length; ) {
    let j = i;
    while (j + 1 < G.length && G[j + 1] - G[j] <= buco) j++;
    const a0 = G[i] - 0.45 / R, a1 = G[j] + 0.45 / R;
    out.push({ len: (a1 - a0) * R, at: (s) => ({ x: cx + Math.cos(a0 + s / R) * R, z: cz + Math.sin(a0 + s / R) * R, a: -(a0 + s / R) - Math.PI / 2 }), capi: [true, true] });
    i = j + 1;
  }
  return out;
}

function cinta(F: Forme, V: Forme, t: Tema, T: Tratto, cz: number) {
  // verso la camera la cinta è più bassa: non copre chi sta dentro
  const alt = (z: number) => (z > cz + 3 ? 0.72 : 1);
  const giro = (passo: number, f: (q: { x: number; z: number; a: number }, i: number, w: number, s: number) => void) => {
    const n = Math.max(1, Math.round(T.len / passo)), w = T.len / n;
    for (let i = 0; i < n; i++) f(T.at((i + 0.5) * w), i, w, (i + 0.5) * w);
  };
  const neve = (x: number, y: number, z: number, w: number, d: number, a: number) => F.pezzo(blocco(w, 0.08, d, 0.035), x, y, z, NEVE, { ry: a, ombra: false, p: { giu: 0.86, su: 1.05 } });
  switch (t.cinta) {
    case 'tronchi':
      giro(0.33, (q, i) => {
        const h = (1.5 + caso(i, q.x) * 0.24) * alt(q.z);
        palo(F, q.x, q.z, h, 0.16 + caso(q.z, i) * 0.02, [t.legno, t.legnoC, t.legnoS, t.legno][Math.floor(caso(i, 3, q.x) * 4)], 0.26, { ry: i, rz: (caso(i, 7) - 0.5) * 0.06, p: { giu: 0.62, su: 1.15, base: '#4a5a2a', baseK: 0.25 } });
      });
      for (const y of [0.42, 0.98]) giro(1.6, (q, _i, w) => F.asse(w + 0.12, 0.09, 0.07, q.x + Math.sin(q.a) * -0.17, y * alt(q.z), q.z - Math.cos(q.a) * 0.17, t.legnoS, { ry: q.a }));
      break;
    case 'neve':
      giro(0.42, (q, i, w) => {
        const h = (1.32 + caso(i, q.x) * 0.2) * alt(q.z);
        F.pezzo(blocco(w - 0.03, h, 0.17, 0.05), q.x, h / 2, q.z, i % 3 ? t.legno : t.legnoC, L({ ry: q.a, p: { giu: 0.6, su: 1.1, base: '#dfe8f2', baseK: 0.2 } }));
        neve(q.x, h + 0.02, q.z, w - 0.01, 0.23, q.a);
      });
      giro(1.5, (q, i, w) => {
        F.asse(w + 0.1, 0.1, 0.08, q.x, 0.86 * alt(q.z), q.z + (q.z > cz ? 0.12 : 0.12), t.legnoS, { ry: q.a });
        F.pezzo(masso(i + 60, 0.62, 0.2, 0.34, 12), q.x, 0.02, q.z + 0.16, NEVE, { ry: q.a, p: { giu: 0.82, su: 1.04 } });
      });
      break;
    case 'graticcio':
      giro(0.92, (q, i) => {
        const h = 1.12 * alt(q.z);
        palo(F, q.x, q.z, h + 0.12, 0.075, t.legno);
        // un mazzo di spighe legato in cima a un palo sì e uno no
        if (i % 2 === 0) for (let k = 0; k < 7; k++) {
          const a = k * 0.9, r = k ? 0.1 : 0;
          F.pezzo(ramo([[0, 0, 0], [Math.cos(a) * r * 0.4, 0.2, Math.sin(a) * r * 0.4], [Math.cos(a) * r * 1.5, 0.42, Math.sin(a) * r * 1.5]], [0.014, 0.018, 0.034], 4), q.x, h - 0.05, q.z, k % 2 ? '#e8c45a' : '#c89a3a', { ombra: false });
        }
      });
      // vimini intrecciati: passano davanti e dietro ai pali
      for (let r = 0; r < 7; r++) giro(0.46, (q, i, w, s) => {
        const y = (0.16 + r * 0.135) * alt(q.z);
        const a = T.at(Math.max(0, s - w / 2)), b = T.at(Math.min(T.len, s + w / 2));
        const o = ((i >> 1) + r) % 2 ? 0.055 : -0.055, m = i % 2 ? 0.4 : 1;
        const nx = Math.sin(q.a), nz = Math.cos(q.a);
        F.pezzo(ramo([[a.x + nx * o * (1.4 - m), y, a.z + nz * o * (1.4 - m)], [b.x + nx * o * m, y + (caso(i, r) - 0.5) * 0.03, b.z + nz * o * m]], [0.05, 0.046], 4), 0, 0, 0, (i + r) % 3 ? '#a8804a' : '#8a6638', L({ ombra: r === 3 || r === 6 }));
      });
      break;
    case 'corda':
      giro(1.45, (q, i, w, s) => {
        const h = 1.15 * alt(q.z);
        palo(F, q.x, q.z, h, 0.115, i % 2 ? t.legno : t.legnoC, 0, { p: { giu: 0.5, su: 1.1, base: '#4a5a34', baseK: 0.35 }, rz: (caso(i, 5) - 0.5) * 0.09 });
        F.pezzo(tornito([[0.13, 0], [0.145, 0.05], [0.13, 0.1]], 7), q.x, h * 0.62, q.z, CORDA, { ombra: false });
        const b = T.at(s + w);
        if (s + w < T.len) for (const y of [0.36, 0.68, 0.94]) corda(F, [q.x, y * h, q.z], [b.x, y * h, b.z], 0.09, y > 0.9 ? '#d8c08a' : '#9a8458', y > 0.9 ? 0.034 : 0.026);
        if (i % 2 === 0) lanterna(F, V, q.x, h, q.z, i % 4 ? '#b8f07a' : t.luce, 1);
      });
      // canne fitte ai piedi
      giro(0.5, (q, i) => {
        for (let k = 0; k < 3; k++) {
          const x = q.x + (caso(i, k) - 0.5) * 0.5, z = q.z + (caso(k, i) - 0.5) * 0.4, h = 0.5 + caso(i, k, 4) * 0.35;
          F.pezzo(ramo([[x, 0, z], [x + 0.03, h * 0.6, z], [x + (caso(i, 8, k) - 0.5) * 0.22, h, z + 0.05]], [0.03, 0.024, 0.005], 4), 0, 0, 0, k ? '#7a8a44' : '#5e7038', { ombra: false });
        }
      });
      break;
    case 'ferro':
      giro(0.62, (q, i, w) => {
        F.sasso(w - 0.02, 0.22, 0.42, q.x, 0.11, q.z, t.pietra, { ry: q.a, k: 0.8 + caso(i, 1) * 0.3 });
        F.sasso(w - 0.03, 0.2, 0.36, q.x, 0.315, q.z, t.pietra, { ry: q.a, k: 0.85 + caso(i, 2) * 0.3 });
        F.sasso(w + 0.02, 0.08, 0.46, q.x, 0.455, q.z, '#a4a2aa', { ry: q.a });
      });
      giro(0.24, (q, i) => {
        const h = (i % 2 ? 0.62 : 0.72) * (alt(q.z) < 1 ? 0.7 : 1);
        F.pezzo(tornito([[0.02, 0.45], [0.02, 0.45 + h], [0.045, 0.5 + h], [0, 0.62 + h]], 4), q.x, 0, q.z, '#3a3a46', { ombra: i % 3 === 0 });
      });
      for (const y of [0.6, 1.0]) giro(1.2, (q, _i, w) => F.pezzo(blocco(w + 0.05, 0.04, 0.04, 0), q.x, alt(q.z) < 1 ? 0.45 + (y - 0.45) * 0.7 : y, q.z, '#3a3a46', { ry: q.a, ombra: false }));
      giro(3.6, (q, i) => {
        F.sasso(0.5, 1.05 * alt(q.z), 0.5, q.x, 0.52 * alt(q.z), q.z, t.pietra, { ry: q.a });
        F.sasso(0.6, 0.1, 0.6, q.x, 1.08 * alt(q.z), q.z, '#a4a2aa', { ry: q.a });
        // candele consumate sul pilastro
        for (let k = 0; k < 3; k++) {
          const x = q.x + (k - 1) * 0.14, h = 0.1 + caso(i, k) * 0.1, y = 1.13 * alt(q.z);
          F.pezzo(tornito([[0.05, 0], [0.042, h], [0, h]], 6), x, y, q.z + (k % 2) * 0.08, '#e8dcc0', { ombra: false });
          V.pezzo(tornito([[0, 0], [0.022, 0.03], [0, 0.09]], 5), x, y + h, q.z + (k % 2) * 0.08, t.luce);
        }
      });
      break;
    case 'basalto':
      // colonne di basalto a sei facce, con la brace che respira nelle fughe
      giro(0.44, (q, i) => {
        const h = (0.85 + caso(i, q.x) * 0.55) * alt(q.z);
        F.pezzo(tornito([[0.27, -0.04], [0.26, h - 0.05], [0.21, h], [0, h]], 6), q.x, 0, q.z, i % 3 ? t.pietra : '#3a3436', S({ ry: caso(i, 4), p: { giu: 0.5, su: 1.3, bordo: 1.5 } }));
        if (i % 3 === 1) V.pezzo(ramo([[q.x - 0.05, 0.05, q.z + 0.25], [q.x + 0.05, 0.22, q.z + 0.262], [q.x - 0.03, 0.42 * alt(q.z), q.z + 0.255]], [0.028, 0.02, 0.006], 4), 0, 0, 0, '#ff6a24');
      });
      giro(1.3, (q, i) => F.pezzo(masso(i + 20, 0.32, 0.22, 0.28, 11), q.x + Math.sin(q.a) * 0.36, 0.04, q.z + Math.cos(q.a) * 0.36, '#332c2c', S()));
      break;
    case 'crudo':
      // muro di terra cruda: gonfio in basso, tondo in cima, con le travi che spuntano
      giro(0.8, (q, i, w) => {
        const h = (0.95 + Math.sin(i * 1.7) * 0.05) * alt(q.z);
        const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.27, 0], [0.27, 0], [0.22, h * 0.6], [0.17, h * 0.9], [0.08, h], [-0.08, h], [-0.17, h * 0.9], [-0.22, h * 0.6]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: w + 0.04, bevelEnabled: false });
        g.deleteAttribute('uv');
        g.translate(0, 0, -w / 2 - 0.02);
        F.pezzo(g, q.x, 0, q.z, t.muro, { ry: q.a + Math.PI / 2, f: 'intonaco', p: { giu: 0.72, su: 1.1, base: '#b08a58', baseK: 0.3 } });
        if (i % 2) for (const k of [-0.18, 0.18]) F.pezzo(rullo(0.045, 0.045, 0.62, 6), q.x + Math.cos(q.a) * k, h * 0.76, q.z - Math.sin(q.a) * k, t.legnoS, L({ rx: Math.PI / 2, ry: q.a, ord: 'YXZ', ombra: false }));
      });
      // pali con le bandierine di stoffa appese fra l'uno e l'altro
      giro(2.4, (q, i, w, s) => {
        const h = 1.85 * (alt(q.z) < 1 ? 0.8 : 1);
        palo(F, q.x, q.z, h, 0.05, t.legnoC);
        const b = T.at(s + w);
        if (s + w >= T.len) return;
        corda(F, [q.x, h - 0.06, q.z], [b.x, h - 0.06, b.z], 0.24, '#8a6a42', 0.015);
        for (let k = 1; k < 6; k++) {
          const u = k / 6, x = q.x + (b.x - q.x) * u, z = q.z + (b.z - q.z) * u, y = h - 0.07 - Math.sin(u * Math.PI) * 0.24;
          F.pezzo(telo((c, v) => [(c - 0.5) * 0.24 * (1 - v), -v * 0.27, Math.sin(v * 3 + k) * 0.03], 2, 2, 0.012), x, y, z, [t.tela, t.tela2, '#3a8a8a', '#e8a83a'][(k + i) % 4], { ry: q.a, ombra: false });
        }
      });
      break;
    case 'funghi':
      // funghi cresciuti in cerchio, uno accanto all'altro, legati dalle radici
      giro(0.62, (q, i) => {
        const h = (0.62 + caso(i, q.x) * 0.55) * alt(q.z), r = 0.36 + caso(q.z, i) * 0.12;
        const c = ['#a8486a', '#7a4a92', '#c8784a', '#5a6aa8'][Math.floor(caso(i, 9, q.z) * 4)];
        F.pezzo(tornito([[0.17, -0.04], [0.13, h * 0.5], [0.11, h]], 7), q.x, 0, q.z, '#e0d0b8', { p: { giu: 0.62, su: 1.05 } });
        F.pezzo(tornito([[0.1, -0.03], [r, -0.08], [r * 1.04, -0.02], [r * 0.82, 0.14], [r * 0.4, 0.27], [0, 0.31]], 9), q.x, h, q.z, c, { ry: i, rx: (caso(i, 6) - 0.5) * 0.25, rz: (caso(6, i) - 0.5) * 0.25, p: { giu: 0.6, su: 1.18 } });
        for (let k = 0; k < 4; k++) {
          const a = k * 1.9 + i, d = r * (0.35 + (k % 2) * 0.32);
          V.pezzo(tornito([[0.05, 0], [0.035, 0.022], [0, 0.03]], 5), q.x + Math.cos(a) * d, h + 0.24 - d * d * 0.95 / (r * r) * 0.22, q.z + Math.sin(a) * d, k % 2 ? '#d8fff0' : '#9af0d8');
        }
      });
      giro(0.9, (q, i, w, s) => {
        const a = T.at(Math.max(0, s - w * 0.6)), b = T.at(Math.min(T.len, s + w * 0.6));
        F.pezzo(ramo([[a.x, -0.02, a.z], [q.x + 0.05, 0.2 + caso(i, 2) * 0.14, q.z + 0.16], [b.x, -0.02, b.z]], [0.08, 0.075, 0.05], 5), 0, 0, 0, t.legno, L());
      });
      break;
    case 'molo':
      // pali d'ormeggio, traverse e reti stese ad asciugare coi galleggianti
      giro(1.7, (q, i, w, s) => {
        const h = 1.3 * alt(q.z);
        palo(F, q.x, q.z, h, 0.13, i % 2 ? t.legno : t.legnoC, 0, { p: { giu: 0.6, su: 1.1, base: '#5a6a5a', baseK: 0.25 } });
        F.pezzo(tornito([[0.15, 0], [0.165, 0.06], [0.15, 0.12]], 7), q.x, h * 0.78, q.z, CORDA, { ombra: false });
        F.pezzo(tornito([[0.13, 0], [0.12, 0.04], [0, 0.05]], 7), q.x, h, q.z, '#e8e4d8', { ombra: false });
        const b = T.at(s + w);
        if (s + w >= T.len) return;
        for (const y of [0.3, 0.92]) asta(F, [q.x, y * h, q.z], [b.x, y * h, b.z], 0.045, t.legnoS);
        if (i % 3 === 2) return;
        // rete: maglie larghe a rombi, morbide
        const N = 6, M = 3;
        const p = (u: number, v: number): P3 => [q.x + (b.x - q.x) * u, h * (0.95 - v * 0.7) - Math.sin(u * Math.PI) * 0.1, q.z + (b.z - q.z) * u + 0.07 + Math.sin(v * 3) * 0.04];
        for (let k = -M; k < N; k++) for (const d of [1, -1]) {
          const u0 = Math.max(0, k), u1 = Math.min(N, k + M);
          if (u1 <= u0) continue;
          const v = (u: number) => (d > 0 ? (u - k) / M : 1 - (u - k) / M);
          F.pezzo(ramo([p(u0 / N, v(u0)), p((u0 + u1) / 2 / N, v((u0 + u1) / 2)), p(u1 / N, v(u1))], [0.013, 0.013, 0.013], 3), 0, 0, 0, '#d0c49a', { ombra: false });
        }
        for (let k = 0; k < 4; k++) F.pezzo(tornito([[0, -0.06], [0.055, -0.02], [0.055, 0.02], [0, 0.06]], 6), ...p((k + 0.5) / 4, 0.02), k % 2 ? '#d85a3a' : '#f0e8d4', { ombra: false });
      });
      break;
    case 'secco':
      // muro a secco con i merli
      for (let r = 0; r < 4; r++) giro(0.52, (q, i, w, s) => {
        const q2 = T.at(Math.min(T.len - 0.1, Math.max(0.1, s + (r % 2 ? 0.2 : -0.06))));
        const h = 0.24 * alt(q.z);
        F.pezzo(blocco(w * (0.86 + caso(i, r) * 0.16), h - 0.012, 0.46 - r * 0.03, 0.05), q2.x, (r + 0.5) * h, q2.z, t.pietra, S({ ry: q2.a + (caso(i, r, 2) - 0.5) * 0.1, k: 0.72 + caso(r, i) * 0.5, p: { giu: 0.75, su: 1.12, ...(r ? {} : { base: '#5a6a3a', baseK: 0.6 }) } }));
      });
      giro(0.95, (q, i) => i % 2 === 0 && F.pezzo(blocco(0.5, 0.3, 0.38, 0.05), q.x, (0.96 + 0.13) * alt(q.z), q.z, t.pietra, S({ ry: q.a, k: 0.95 + caso(i, 4) * 0.2 })));
      break;
    case 'gabbioni':
      // ceste di vimini piene di sassi, legate a un palo
      giro(0.86, (q, i, w) => {
        const h = 0.82 * alt(q.z), r = w * 0.52;
        F.pezzo(tornito([[r * 0.94, -0.03], [r, h * 0.5], [r * 0.95, h], [r * 0.8, h], [r * 0.78, h - 0.08], [0, h - 0.08]], 10), q.x, 0, q.z, i % 2 ? '#a08a58' : '#8a7446', L({ ry: i, p: { giu: 0.6, su: 1.1 } }));
        for (let k = 0; k < 3; k++) F.pezzo(tornito([[r * 1.0, 0], [r * 1.045, 0.035], [r * 1.0, 0.07]], 10), q.x, h * (0.12 + k * 0.34), q.z, k % 2 ? '#b89e66' : '#6e5a36', { ry: i, ombra: false });
        for (let k = 0; k < 4; k++) F.pezzo(masso(i * 4 + k, 0.18, 0.14, 0.17, 10), q.x + Math.cos(k * 1.6 + i) * r * 0.42, h + 0.03 + (k === 3 ? 0.08 : 0), q.z + Math.sin(k * 1.6 + i) * r * 0.42, ['#8d867c', '#a39c90', '#77726a'][k % 3], S({ ombra: false }));
      });
      break;
    case 'cataste':
      // tronchi coricati uno sull'altro fra coppie di pali: si vedono i tagli freschi
      giro(1.75, (q, i, w, s) => {
        const n = alt(q.z) < 1 ? 3 : 4;
        const a = T.at(s - w / 2 + 0.06), b = T.at(s + w / 2 - 0.06);
        const ry = -Math.atan2(b.z - a.z, b.x - a.x), len = Math.hypot(b.x - a.x, b.z - a.z);
        for (let k = 0; k < n; k++) {
          const r = 0.145 + caso(i, k) * 0.02, l = len * (1 - caso(k, i) * 0.06);
          F.pezzo(rullo(r, r, l, 8), q.x, 0.14 + k * 0.275, q.z + (caso(i, k, 3) - 0.5) * 0.04, k % 2 ? t.legno : '#74502f', L({ rz: Math.PI / 2, ry, ord: 'YXZ' }));
          for (const e of [-1, 1]) F.pezzo(rullo(r * 0.8, r * 0.8, 0.02, 8), q.x + Math.cos(ry) * e * (l / 2 + 0.004), 0.14 + k * 0.275, q.z - Math.sin(ry) * e * (l / 2 + 0.004), '#e0b878', L({ rz: Math.PI / 2, ry, ord: 'YXZ', ombra: false }));
        }
        for (const e of [-0.36, 0.36]) for (const o of [-0.2, 0.2]) palo(F, q.x + Math.cos(ry) * e * len + Math.sin(ry) * o, q.z - Math.sin(ry) * e * len + Math.cos(ry) * o, n * 0.275 + 0.2, 0.05, t.legnoC);
      });
      break;
  }
}

/** I pilastri di un ingresso: uguali per materiale al posto, con la lanterna accesa in cima. */
function pilastro(F: Forme, V: Forme, t: Tema, x: number, z: number, basso: boolean): number {
  const h = basso ? 1.45 : 1.75;
  if (t.stile === 'pietra' || t.cinta === 'crudo') {
    const c = t.cinta === 'crudo' ? t.muro : t.pietra;
    for (let k = 0; k < 5; k++) F.sasso(0.52 - k * 0.02 + (k % 2) * 0.03, h / 5 - 0.012, 0.52 - k * 0.02 + (k % 2) * 0.03, x, (k + 0.5) * (h / 5), z, c, { k: 0.8 + caso(k, x) * 0.35, ry: (caso(k, z) - 0.5) * 0.08 });
    F.sasso(0.62, 0.09, 0.62, x, h + 0.045, z, c, { k: 1.2 });
  } else if (t.cinta === 'funghi') {
    F.pezzo(tornito([[0.25, -0.04], [0.16, 0.4], [0.13, h - 0.1]], 8), x, 0, z, '#e6d8c4', { p: { giu: 0.6, su: 1.05 } });
    F.pezzo(tornito([[0.12, -0.05], [0.5, -0.12], [0.54, -0.03], [0.4, 0.18], [0.16, 0.3], [0, 0.3]], 10), x, h - 0.2, z, t.tetto, { p: { giu: 0.6, su: 1.2 } });
    for (let k = 0; k < 6; k++) V.pezzo(tornito([[0.06, 0], [0.04, 0.025], [0, 0.035]], 5), x + Math.cos(k * 1.05) * 0.33, h - 0.03, z + Math.sin(k * 1.05) * 0.33, '#d8fff0');
  } else {
    palo(F, x, z, h + 0.06, 0.17, t.legno, 0, { p: { giu: 0.6, su: 1.12 } });
    for (const y of [0.3, h - 0.32]) F.pezzo(tornito([[0.18, 0], [0.195, 0.06], [0.18, 0.12]], 7), x, y, z, y < 1 ? FERRO : CORDA, { ombra: false });
    for (let k = 0; k < 3; k++) F.pezzo(masso(k + Math.round(x), 0.18, 0.14, 0.16, 10), x + Math.cos(k * 2.1 + z) * 0.24, 0.03, z + Math.sin(k * 2.1 + z) * 0.24, t.pietra, S());
    if (t.neve) F.pezzo(tornito([[0.2, 0], [0.18, 0.07], [0, 0.12]], 7), x, h + 0.03, z, NEVE);
  }
  return h + (t.cinta === 'funghi' ? 0.12 : 0.08);
}

// ───────────────────────── pezzi ─────────────────────────

function falo(F: Forme, V: Forme, t: Tema, x: number, z: number) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    F.pezzo(masso(i + 300, 0.16, 0.13, 0.13, 11), x + Math.cos(a) * 0.52, 0.05, z + Math.sin(a) * 0.52, i % 2 ? t.pietra : '#6e6862', S({ ry: a }));
  }
  F.pezzo(tornito([[0.48, 0], [0.4, 0.035], [0, 0.05]], 10), x, 0, z, '#2c2522', S({ ombra: false }));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3;
    F.pezzo(ramo([[Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42], [Math.cos(a) * 0.06, 0.34, Math.sin(a) * 0.06]], [0.066, 0.05], 6), x, 0, z, i % 2 ? '#4a2e1c' : '#33231a', L());
    V.pezzo(masso(i + 90, 0.07, 0.04, 0.06, 8), x + Math.cos(a + 0.5) * 0.2, 0.08, z + Math.sin(a + 0.5) * 0.2, i % 2 ? '#ff6a1e' : '#ffa53a');
  }
  // treppiede con la pentola di rame, il mestolo e il vapore (lo fa la vista)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.52;
    asta(F, [x + Math.cos(a) * 0.68, 0, z + Math.sin(a) * 0.5], [x - Math.cos(a) * 0.05, 1.42, z - Math.sin(a) * 0.05], 0.034, t.legnoS);
  }
  F.pezzo(ramo([[x, 1.34, z], [x, 1.0, z]], [0.013, 0.013], 4), 0, 0, 0, FERRO, { ombra: false });
  F.pezzo(tornito([[0, 0], [0.15, 0.02], [0.225, 0.13], [0.2, 0.25], [0.235, 0.27], [0.2, 0.27], [0.18, 0.2], [0, 0.2]], 10), x, 0.7, z, '#a8623a', { p: { giu: 0.5, su: 1.2 } });
  F.pezzo(ramo([[x - 0.21, 0.94, z], [x - 0.12, 1.06, z], [x, 1.1, z], [x + 0.12, 1.06, z], [x + 0.21, 0.94, z]], [0.013, 0.013, 0.013, 0.013, 0.013], 4), 0, 0, 0, FERRO, { ombra: false });
  asta(F, [x + 0.05, 0.86, z + 0.02], [x + 0.24, 1.22, z + 0.12], 0.018, t.legnoC, { ombra: false }, 4);
}

/** Casa chiusa, col tetto a tegole, a paglia, di scandole o carico di neve secondo il posto. */
function casa(F: Forme, V: Forme, T: Forme, t: Tema, id: AvampostoId, p: Pezzo): { y: number; x: number; z: number } {
  if (id === 'selva') return casaFungo(F, V, t, p);
  if (id === 'dune') return casaCrudo(F, V, t, p);
  const h = 1.95, I = 0.22;
  const X0 = p.x + I, X1 = p.x + p.w - I, Z0 = p.y + 0.35, Z1 = p.y + p.h - 0.3, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  F.pezzo(blocco(X1 - X0, h, Z1 - Z0, 0.02), cx, h / 2, cz, t.muro, { f: t.stile === 'pietra' ? 'pietra' : t.stile === 'legno' ? 'legno' : 'intonaco', p: { giu: 0.78, su: 1.02 } });
  const Su = new Lato(F, 'x', Z1, 1), W = new Lato(F, 'z', X0, -1), E = new Lato(F, 'z', X1, 1);
  const vS = new Lato(V, 'x', Z1, 1), vW = new Lato(V, 'z', X0, -1), vE = new Lato(V, 'z', X1, 1);
  if (id === 'bosco' || id === 'sudovest' || id === 'gelo') {
    // baita: tronchi coricati che si incrociano agli angoli
    const n = 7, r = h / n / 2;
    for (let k = 0; k < n; k++) {
      const y = (k + 0.5) * r * 2, c = k % 2 ? t.legno : t.legnoC;
      F.pezzo(rullo(r, r * 0.9, X1 - X0 + 0.44, 7), cx, y, Z1 - 0.02, c, L({ rz: Math.PI / 2, k: 0.88 + caso(k, cx) * 0.25 }));
      for (const x of [X0 + 0.02, X1 - 0.02]) F.pezzo(rullo(r, r * 0.9, Z1 - Z0 + 0.4, 7), x, y + r * 0.6 * (k < n - 1 ? 1 : 0), cz, c, L({ rx: Math.PI / 2, k: 0.82 + caso(k, x) * 0.25 }));
      for (const x of [X0 - 0.225, X1 + 0.225]) F.pezzo(rullo(r * 0.8, r * 0.8, 0.02, 8), x, y, Z1 - 0.02, '#d8b078', L({ rz: Math.PI / 2, ombra: false }));
    }
  } else {
    vesti(Su, X0, X1, h, t.stile, t.muro);
    vesti(W, Z0, Z1, h, t.stile, t.muro);
    vesti(E, Z0, Z1, h, t.stile, t.muro);
  }
  const d = id === 'bosco' || id === 'sudovest' || id === 'gelo' ? 0.13 : 0.02;
  const Sd = new Lato(F, 'x', Z1 + d, 1), vD = new Lato(V, 'x', Z1 + d, 1);
  const pietra = t.stile === 'pietra';
  porta(Sd, cx - 0.55, 0.72, 1.24, id === 'valico' ? '#6e3a2a' : id === 'gelo' ? '#3f5a7a' : '#5a3a20', pietra);
  finestra(Sd, vD, cx + 0.72, 1.02, 0.62, 0.52, TURCHESE, !t.neve && id !== 'cenere', pietra ? '#a39c90' : t.legnoS, t.luce);
  finestra(W.su(F), vW, cz + 0.2, 1.05, 0.44, 0.46, null, false, pietra ? '#a39c90' : t.legnoS, t.luce);
  finestra(E.su(F), vE, cz + 0.2, 1.05, 0.44, 0.46, null, false, pietra ? '#a39c90' : t.legnoS, t.luce);
  void vS;
  const f: Falda = { cx, cz, y: h - 0.02, span: Z1 - Z0 + 1.0, len: X1 - X0 + 0.9, h: id === 'gelo' ? 1.5 : 1.25, lungoX: true };
  tetto(T, F, f, { passo: id === 'prati' || id === 'sudest' ? 0.34 : 0.42 });
  for (const e of [-1, 1]) timpano(F, f, e, 0.45, t.stile, t.muro, V);
  if (id === 'gelo') {
    // ghiaccioli lungo la gronda
    for (let i = 0; i < 11; i++) F.pezzo(tornito([[0, -0.12 - caso(i, 3) * 0.2], [0.035, 0]], 5), cx - f.len / 2 + 0.25 + i * ((f.len - 0.5) / 10), h + 0.02, cz + f.span / 2 - 0.03, '#cfe8ff', { ombra: false });
  }
  const chx = cx + (X1 - X0) * 0.28, chz = cz - 0.42, chy = h + f.h + 0.55;
  comignolo(F, chx, h + f.h * 0.55, chy, chz, pietra ? t.pietra : '#97604a');
  // tettoia sulla porta, scalino e botte dell'acqua
  F.asse(1.15, 0.07, 0.62, cx - 0.55, 1.55, Z1 + 0.32, t.legno, { rx: 0.3 });
  for (const s of [-1, 1]) asta(F, [cx - 0.55 + s * 0.46, 1.12, Z1 + 0.05], [cx - 0.55 + s * 0.46, 1.46, Z1 + 0.5], 0.03, t.legnoS, { ombra: false }, 4);
  lanterna(F, V, cx - 0.02, 1.18, Z1 + 0.22, t.luce, 0.8, 0.12);
  return { x: chx, y: chy + 0.3, z: chz };
}

/** La casa della selva: un fungo enorme scavato, con la porta tonda e le finestre a oblò. */
function casaFungo(F: Forme, V: Forme, t: Tema, p: Pezzo) {
  const x = p.x + p.w / 2, z = p.y + p.h / 2 - 0.1;
  F.pezzo(tornito([[1.62, -0.04], [1.52, 0.3], [1.3, 0.95], [1.18, 1.7], [1.24, 2.3]], 16), x, 0, z, t.muro, { f: 'intonaco', p: { giu: 0.62, su: 1.06, base: '#6a5a4a', baseK: 0.18 } });
  // gonnellino del gambo
  F.pezzo(tornito([[1.22, 1.92], [1.62, 1.74], [1.66, 1.8], [1.24, 2.06]], 16), x, 0, z, '#d0c0a8', { p: { giu: 0.7, su: 1.1 } });
  const cap = tornito([[1.1, 2.24], [2.12, 2.02], [2.24, 2.1], [2.2, 2.26], [1.85, 2.78], [1.25, 3.22], [0.6, 3.46], [0, 3.52]], 18);
  const q = cap.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getZ(i), q.getX(i)), r = Math.hypot(q.getX(i), q.getZ(i));
    if (r > 1.6) q.setY(i, q.getY(i) + Math.sin(a * 5) * 0.07);
  }
  cap.computeVertexNormals();
  F.pezzo(cap, x, 0, z, t.tetto, { p: { giu: 0.5, su: 1.22, grana: 0.1 } });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    F.pezzo(ramo([[Math.cos(a) * 1.2, 2.2, Math.sin(a) * 1.2], [Math.cos(a) * 2.05, 2.03, Math.sin(a) * 2.05]], [0.03, 0.02], 4), x, 0, z, '#e8d0c0', { ombra: false });
  }
  for (const [a, r, y, s] of [[1.2, 1.55, 2.98, 0.3], [1.9, 1.95, 2.6, 0.24], [0.5, 1.9, 2.66, 0.26], [2.7, 1.5, 3.02, 0.28], [1.6, 0.85, 3.36, 0.26], [3.6, 1.7, 2.86, 0.24], [5.4, 1.4, 3.1, 0.26], [0.1, 0.95, 3.32, 0.2], [2.3, 2.1, 2.36, 0.17], [0.95, 2.13, 2.34, 0.18]] as const)
    F.pezzo(tornito([[s, -0.09], [s * 0.86, 0.03], [s * 0.5, 0.075], [0, 0.09]], 8), x + Math.cos(a) * r, y, z + Math.sin(a) * r, '#fbeedd', { rx: Math.sin(a) * r * 0.36, rz: -Math.cos(a) * r * 0.36, ombra: false });
  // porta tonda con la cornice di radice
  const zf = z + 1.36;
  F.pezzo(tornito([[0, 0], [0.5, 0], [0.5, 0.1], [0, 0.1]], 14), x - 0.32, 0.62, zf - 0.02, '#6a4438', L({ rx: Math.PI / 2 - 0.2 }));
  const cor: P3[] = Array.from({ length: 11 }, (_, i) => { const a = -0.62 + (i / 10) * (Math.PI + 1.24); return [x - 0.32 + Math.cos(a) * 0.55, 0.62 + Math.sin(a) * 0.57, zf + 0.09 - Math.sin(a) * 0.11]; });
  F.pezzo(ramo(cor, cor.map((_, i) => 0.085 + (i % 2) * 0.012), 6), 0, 0, 0, t.legno, L());
  for (const s of [-0.2, 0, 0.2]) F.pezzo(blocco(0.02, 0.86, 0.02, 0), x - 0.32 + s, 0.63, zf + 0.07, '#4a2c24', { rx: -0.2, ombra: false });
  F.pezzo(tornito([[0, 0], [0.045, 0.02], [0, 0.07]], 6), x - 0.02, 0.62, zf + 0.09, ORO, { rx: Math.PI / 2, ombra: false });
  // finestre a oblò
  for (const [a, y] of [[0.62, 1.05], [2.55, 1.15], [0.05, 1.2]] as const) {
    const ca = Math.cos(a), sa = Math.sin(a), R = 1.32;
    const o = { rx: Math.PI / 2, ry: Math.PI / 2 - a, ord: 'YXZ' as const, ombra: false };
    F.pezzo(tornito([[0, 0], [0.29, 0], [0.29, 0.07], [0.21, 0.09], [0.21, 0.03], [0, 0.03]], 12), x + ca * R, y, z + sa * R, t.legno, L(o));
    V.pezzo(tornito([[0, 0], [0.2, 0], [0.2, 0.045], [0, 0.045]], 12), x + ca * R, y, z + sa * R, '#ffd890', o);
    F.pezzo(blocco(0.4, 0.03, 0.03, 0), x + ca * (R + 0.08), y, z + sa * (R + 0.08), t.legno, { ry: Math.PI / 2 - a, ombra: false });
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72 + 0.35;
    if (Math.abs(a - 1.8) < 0.45) continue;
    F.pezzo(ramo([[x + Math.cos(a) * 1.4, 0.3, z + Math.sin(a) * 1.35], [x + Math.cos(a) * 1.75, 0.08, z + Math.sin(a) * 1.55], [x + Math.cos(a + 0.1) * 1.98, -0.04, z + Math.sin(a + 0.1) * 1.78]], [0.16, 0.11, 0.04], 6), 0, 0, 0, '#c8b49a');
  }
  // comignolo storto che esce dal cappello
  F.pezzo(ramo([[x + 0.9, 2.9, z - 0.2], [x + 0.98, 3.5, z - 0.22], [x + 0.9, 3.85, z - 0.2]], [0.17, 0.14, 0.16], 7), 0, 0, 0, '#8a7a72', S());
  lanterna(F, V, x + 0.42, 1.28, zf + 0.12, t.luce, 0.85, 0.3);
  return { x: x + 0.9, y: 4.1, z: z - 0.2 };
}

/** La casa delle dune: cubi di terra cruda, tetto piatto col parapetto, tenda a righe sulla porta. */
function casaCrudo(F: Forme, V: Forme, t: Tema, p: Pezzo) {
  const cubo = (x0: number, x1: number, z0: number, z1: number, h: number) => {
    F.pezzo(blocco(x1 - x0, h, z1 - z0, 0.07), (x0 + x1) / 2, h / 2, (z0 + z1) / 2, t.muro, { f: 'intonaco', p: { giu: 0.76, su: 1.06, base: '#b08a58', baseK: 0.16 } });
    for (const z of [z0 + 0.09, z1 - 0.09]) F.pezzo(blocco(x1 - x0 + 0.06, 0.26, 0.2, 0.06), (x0 + x1) / 2, h + 0.1, z, t.muro, { f: 'intonaco', k: 1.08 });
    for (const x of [x0 + 0.09, x1 - 0.09]) F.pezzo(blocco(0.2, 0.26, z1 - z0 + 0.06, 0.06), x, h + 0.1, (z0 + z1) / 2, t.muro, { f: 'intonaco', k: 1.04 });
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) F.pezzo(tornito([[0.17, 0], [0.13, 0.2], [0, 0.42]], 7), x + (x === x0 ? 0.1 : -0.1), h + 0.2, z + (z === z0 ? 0.1 : -0.1), t.muro, { f: 'intonaco', k: 1.1 });
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.48) F.pezzo(rullo(0.055, 0.055, 0.34, 6), x, h - 0.26, z1 + 0.08, t.legnoS, L({ rx: Math.PI / 2, ombra: false }));
  };
  const X0 = p.x + 0.2, X1 = p.x + p.w - 0.2, Z0 = p.y + 0.3, Z1 = p.y + p.h - 0.35;
  cubo(X0, X1, Z0, Z1, 1.85);
  cubo(X1 - 1.75, X1 - 0.12, Z0 + 0.1, Z0 + 1.35, 2.75);
  const Su = new Lato(F, 'x', Z1, 1), vS = new Lato(V, 'x', Z1, 1);
  const px = X0 + 1.1;
  // porta ad arco
  F.pezzo(new THREE.ExtrudeGeometry(arco(0.42, 1.0), { depth: 0.05, bevelEnabled: false }).deleteAttribute('uv'), px, 0, Z1 + 0.0, '#2f6a6e', L());
  const cor: P3[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [px + Math.cos(a) * 0.5, 0.92 + Math.sin(a) * 0.52, Z1 + 0.06]; });
  F.pezzo(ramo([[px + 0.5, 0, Z1 + 0.06], ...cor, [px - 0.5, 0, Z1 + 0.06]], Array(11).fill(0.075), 5), 0, 0, 0, '#f0dcb0', { f: 'intonaco' });
  for (const y of [0.4, 0.85]) F.pezzo(blocco(0.78, 0.06, 0.03, 0), px, y, Z1 + 0.065, ORO, { ombra: false });
  finestra(Su, vS, X1 - 0.85, 1.0, 0.5, 0.56, '#2f6a6e', false, '#8a5c36', t.luce);
  finestra(new Lato(F, 'x', Z0 + 1.35, 1), new Lato(V, 'x', Z0 + 1.35, 1), X1 - 0.93, 2.3, 0.38, 0.4, null, false, '#8a5c36', t.luce);
  // tenda a righe
  for (let i = 0; i < 6; i++) F.pezzo(telo((u, v) => [px - 0.95 + (i + u) * 0.32, 1.66 - v * 0.34 - Math.sin(v * Math.PI) * 0.05 - (v === 1 ? Math.sin(u * Math.PI) * 0.07 : 0), Z1 + 0.04 + v * 0.95], 2, 4, 0.02), 0, 0, 0, i % 2 ? t.tela2 : t.tela, { ombra: i === 2 || i === 3 });
  for (const s of [-0.88, 0.9]) asta(F, [px + s, 0, Z1 + 0.93], [px + s, 1.34, Z1 + 0.93], 0.035, t.legnoC);
  // scala a pioli per il tetto
  for (const s of [-0.16, 0.16]) asta(F, [X0 + 0.02 - 0.12, 0, Z1 - 0.7 + s], [X0 + 0.12, 2.2, Z1 - 0.7 + s], 0.03, t.legnoS);
  for (let k = 0; k < 6; k++) asta(F, [X0 - 0.07 + k * 0.035, 0.3 + k * 0.32, Z1 - 0.88], [X0 - 0.07 + k * 0.035, 0.3 + k * 0.32, Z1 - 0.52], 0.022, t.legnoC, { ombra: false }, 4);
  return { x: X1 - 0.6, y: 3.2, z: Z0 + 0.5 };
}
const arco = (r: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - 0.05);
  s.absarc(0, h - 0.05, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
};

/** Torretta di guardia: quattro gambe (o un fusto di pietra), terrazza col parapetto e copertura. */
function torretta(F: Forme, V: Forme, T: Forme, t: Tema, p: Pezzo): { x: number; y: number; z: number } {
  const x = p.x + p.w / 2, z = p.y + p.h / 2, H = 2.35;
  if (t.torre === 'fungo') {
    F.pezzo(ramo([[x, -0.05, z], [x + 0.08, 0.8, z], [x - 0.05, 1.6, z], [x, H, z]], [0.62, 0.42, 0.36, 0.5], 11), 0, 0, 0, '#e0d0b8', { p: { giu: 0.62, su: 1.05 } });
    F.pezzo(tornito([[0.3, -0.08], [1.12, -0.16], [1.2, -0.06], [1.16, 0.03], [0, 0.05]], 14), x, H, z, '#7a4a92', { p: { giu: 0.6, su: 1.15 } });
    for (let i = 0; i < 9; i++) {
      const a = -0.3 + i * 0.6;
      palo(F, x + Math.cos(a) * 1.02, z + Math.sin(a) * 1.02, 0.55, 0.035, t.legnoC);
      const g = F.parts[F.parts.length - 1];
      g.translate(0, H, 0);
    }
    const an: P3[] = Array.from({ length: 13 }, (_, i) => { const a = -0.3 + i * 0.4; return [x + Math.cos(a) * 1.02, H + 0.5, z + Math.sin(a) * 1.02]; });
    F.pezzo(ramo(an, an.map(() => 0.035), 5), 0, 0, 0, t.legno, L());
    asta(F, [x, H, z - 0.2], [x, H + 1.5, z - 0.2], 0.08, '#e0d0b8');
    F.pezzo(tornito([[0.1, -0.05], [1.0, -0.2], [1.08, -0.1], [0.86, 0.2], [0.45, 0.42], [0, 0.48]], 14), x, H + 1.5, z - 0.15, t.tetto, { p: { giu: 0.55, su: 1.22 } });
    for (let i = 0; i < 8; i++) V.pezzo(tornito([[0.1, 0], [0.07, 0.035], [0, 0.05]], 6), x + Math.cos(i * 0.8) * (0.5 + (i % 2) * 0.26), H + 1.82 - (i % 2) * 0.14, z - 0.15 + Math.sin(i * 0.8) * (0.5 + (i % 2) * 0.26), i % 2 ? '#c8fff0' : '#fff0d8');
    for (let k = 0; k < 7; k++) F.asse(0.5, 0.06, 0.14, x + 0.3, 0.25 + k * 0.32, z + 0.52 - k * 0.012, t.legnoC, { ombra: false });
    lanterna(F, V, x + 0.62, H + 0.95, z + 0.3, t.luce, 1, 0.25);
    return { x, y: H + 1.95, z: z - 0.15 };
  }
  const pietra = t.torre === 'pietra' || t.torre === 'crudo';
  const c = t.torre === 'crudo' ? t.muro : t.pietra;
  if (pietra) {
    // fusto quadrato a conci, che si stringe salendo
    const n = 9;
    for (let k = 0; k < n; k++) {
      const w = 1.62 - (k / n) * 0.24, h = H / n;
      if (t.torre === 'crudo') {
        if (k % 3 === 0) F.pezzo(blocco(w, h * 3 + 0.01, w, 0.06), x, (k + 1.5) * h, z, c, { f: 'intonaco', p: { giu: 0.9, su: 1.04 } });
        continue;
      }
      F.sasso(w - 0.06, h, w - 0.06, x, (k + 0.5) * h, z, c, { k: 0.7 });
      for (let i = 0; i < 3; i++) {
        const u = ((i + 0.5 + (k % 2 ? 0.18 : -0.12)) / 3 - 0.5) * w * 0.96;
        F.pezzo(blocco(w / 3 - 0.02, h - 0.02, 0.1, 0.03), x + u, (k + 0.5) * h, z + w / 2 - 0.04, c, S({ k: 0.8 + caso(k, i, x) * 0.45, ombra: false }));
        for (const s of [-1, 1]) F.pezzo(blocco(0.1, h - 0.02, w / 3 - 0.02, 0.03), x + s * (w / 2 - 0.04), (k + 0.5) * h, z + u, c, S({ k: 0.75 + caso(i, k, z) * 0.45, ombra: false }));
      }
    }
    // feritoia accesa e porticina
    V.pezzo(blocco(0.12, 0.42, 0.04, 0), x + 0.35, 1.5, z + 0.75, t.luce);
    F.asse(0.55, 1.05, 0.08, x - 0.25, 0.52, z + 0.8, t.legnoS);
    F.sasso(0.75, 0.14, 0.16, x - 0.25, 1.12, z + 0.8, c, { k: 1.2 });
    F.sasso(1.86, 0.16, 1.86, x, H, z, c, { k: 1.12 });
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) asta(F, [x + sx * 0.86, -0.05, z + sz * 0.8], [x + sx * 0.7, H + 0.05, z + sz * 0.66], 0.095, sx * sz > 0 ? t.legno : t.legnoC, {}, 7);
    // croci di sant'Andrea su tre lati
    for (const [a, b] of [[-1, 1], [1, -1]]) {
      asta(F, [x + a * 0.82, 0.35, z + 0.8], [x + b * 0.74, 1.85, z + 0.72], 0.045, t.legnoS);
      for (const s of [-1, 1]) asta(F, [x + s * 0.83, 0.35, z + a * 0.76], [x + s * 0.75, 1.85, z + b * 0.68], 0.045, t.legnoS);
    }
    for (let i = 0; i < 7; i++) F.asse(0.255, 0.07, 1.84, x - 0.78 + i * 0.26, H + 0.06, z, i % 2 ? t.legno : t.legnoC, { k: 0.85 + caso(i, x) * 0.3 });
    // scala a pioli, davanti
    for (const s of [-0.17, 0.17]) asta(F, [x + 0.3 + s, 0, z + 1.12], [x + 0.3 + s, H + 0.35, z + 0.82], 0.035, t.legnoC);
    for (let k = 0; k < 7; k++) F.pezzo(rullo(0.024, 0.024, 0.36, 5), x + 0.3, 0.22 + k * 0.32, z + 1.1 - k * 0.035, t.legnoS, L({ rz: Math.PI / 2, ombra: false }));
  }
  const y = H + (pietra ? 0.08 : 0.1);
  if (t.torre === 'pietra' || t.torre === 'crudo') {
    for (const s of [-1, 1]) for (const u of [-0.72, -0.24, 0.24, 0.72]) {
      const o = t.torre === 'crudo' ? { f: 'intonaco' as const } : { f: 'pietra' as const };
      F.pezzo(blocco(0.32, Math.abs(u) > 0.5 ? 0.42 : 0.3, 0.22, 0.05), x + u, y + 0.17, z + s * 0.8, c, { ...o, k: 1.05 });
      if (Math.abs(u) < 0.5) F.pezzo(blocco(0.22, 0.3, 0.32, 0.05), x + s * 0.8, y + 0.17, z + u, c, { ...o, k: 1.02 });
    }
  } else {
    for (const s of [-1, 1]) {
      F.asse(1.84, 0.08, 0.06, x, y + 0.48, z + s * 0.87, t.legnoS);
      F.asse(0.06, 0.08, 1.8, x + s * 0.88, y + 0.48, z, t.legnoS);
      for (let i = 0; i < 5; i++) {
        if (!(s > 0 && i === 3)) F.asse(0.24, 0.5, 0.045, x - 0.72 + i * 0.36, y + 0.24, z + s * 0.87, i % 2 ? t.legno : t.legnoC, { ombra: false });
        F.asse(0.045, 0.5, 0.24, x + s * 0.88, y + 0.24, z - 0.72 + i * 0.36, i % 2 ? t.legnoC : t.legno, { ombra: false });
      }
    }
  }
  // copertura a quattro falde sui montanti
  const top = y + 1.35;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) asta(F, [x + sx * 0.76, y, z + sz * 0.76], [x + sx * 0.72, top, z + sz * 0.72], 0.05, t.legnoS);
  if (t.torre === 'crudo') {
    for (let i = 0; i < 6; i++) F.pezzo(telo((u, v) => [x - 1.0 + ((i + u) * 2.0) / 6, top + 0.32 - Math.abs(v - 0.5) * 0.5 - Math.sin(((i + u) / 6) * Math.PI) * 0.12, z - 1.0 + v * 2.0], 2, 6, 0.025), 0, 0, 0, i % 2 ? t.tela2 : t.tela, { ombra: i % 2 === 0 });
  } else {
    const fal: Falda = { cx: x, cz: z, y: top - 0.04, span: 2.3, len: 2.2, h: 0.8, lungoX: true };
    tetto(T, F, fal, { passo: 0.3 });
    for (const e of [-1, 1]) timpano(F, fal, e, 0.3, 'legno', t.legno);
  }
  F.pezzo(tornito([[0, 0], [0.16, 0.02], [0.2, 0.14], [0.13, 0.28], [0, 0.3]], 8), x - 0.4, y, z + 0.4, t.legnoC, L());
  lanterna(F, V, x + 0.5, top - 0.5, z + 0.66, t.luce, 1.05, 0.2);
  return { x, y: top + (t.torre === 'crudo' ? 0.3 : 0.74), z };
}

/** Tenda: canadese a due falde aperta verso la camera; a righe, con dentro il giaciglio. */
function tenda(F: Forme, V: Forme, t: Tema, p: Pezzo) {
  const x = p.x + p.w / 2, z0 = p.y + 0.12, z1 = p.y + p.h - 0.12, W = p.w / 2 - 0.18, H = 1.55;
  const N = 5;
  for (const s of [-1, 1])
    for (let i = 0; i < N; i++)
      F.pezzo(telo((u, v) => {
        const zz = z0 + ((i + u) / N) * (z1 - z0);
        const sag = Math.sin(((i + u) / N) * Math.PI) * 0.07;
        return [x + s * W * v, H - sag - (H - 0.08) * Math.pow(v, 0.86), zz];
      }, 2, 5, 0.03), 0, 0, 0, i % 2 ? t.tela2 : t.tela, { p: { giu: 0.72, su: 1.12, grana: 0.04 }, ombra: true });
  // fondo chiuso, e i due lembi davanti raccolti e legati
  F.pezzo(telo((u, v) => [x + (u * 2 - 1) * W * v, H - (H - 0.08) * Math.pow(v, 0.86), z0 + 0.03], 2, 5, 0.03), 0, 0, 0, t.tela, { k: 0.72 });
  for (const s of [-1, 1]) {
    F.pezzo(telo((u, v) => { const e = Math.sin(v * Math.PI) * 0.1; return [x + s * (W * Math.pow(v, 0.9) * (1 - u * 0.42) - e * u + 0.02), H - 0.05 - (H - 0.12) * Math.pow(v, 0.86), z1 + 0.02 + Math.sin(u * 5 + v * 2) * 0.05]; }, 4, 5, 0.025), 0, 0, 0, t.tela2, { p: { giu: 0.75, su: 1.06 } });
    F.pezzo(blocco(0.24, 0.06, 0.12, 0.02), x + s * W * 0.52, H * 0.46, z1 + 0.05, ORO, { rz: s * 0.6, ombra: false });
  }
  for (const z of [z0 - 0.04, z1 + 0.06]) {
    for (const s of [-1, 1]) asta(F, [x + s * 0.34, 0, z], [x - s * 0.05, H + 0.16, z], 0.035, t.legnoS);
    // tiranti coi picchetti
    for (const s of [-1, 1]) {
      const zz = z + (z < p.y + 1 ? -0.12 : 0.14);
      F.pezzo(ramo([[x + s * W * 0.55, H * 0.5, z], [x + s * (W + 0.2), 0.03, zz]], [0.012, 0.012], 4), 0, 0, 0, CORDA, { ombra: false });
      asta(F, [x + s * (W + 0.24), 0, zz], [x + s * (W + 0.17), 0.18, zz], 0.022, t.legnoC, { ombra: false }, 4);
    }
  }
  asta(F, [x, H + 0.03, z0 - 0.12], [x, H + 0.03, z1 + 0.14], 0.035, t.legnoC);
  // dentro: stuoia, pagliericcio con la coperta, cuscino, lumino
  F.pezzo(blocco(W * 1.5, 0.03, z1 - z0 - 0.15, 0.01), x, 0.03, (z0 + z1) / 2 + 0.05, '#6a4a34', { ombra: false });
  F.pezzo(blocco(0.62, 0.16, 1.25, 0.05), x - 0.24, 0.13, (z0 + z1) / 2 + 0.08, '#d8c49a', {});
  F.pezzo(blocco(0.68, 0.09, 0.8, 0.04), x - 0.24, 0.23, (z0 + z1) / 2 + 0.3, TURCHESE, {});
  F.pezzo(blocco(0.46, 0.13, 0.26, 0.05), x - 0.24, 0.26, (z0 + z1) / 2 - 0.36, '#f4ecd8', {});
  lanterna(F, V, x + 0.42, 0.02, z1 - 0.32, t.luce, 1);
  if (t.neve) for (const s of [-1, 1]) F.pezzo(telo((u, v) => [x + s * W * v * 0.46, H + 0.05 - (H - 0.08) * Math.pow(v * 0.46, 0.86), z0 + 0.05 + u * (z1 - z0 - 0.1)], 3, 3, 0.05), 0, 0, 0, NEVE);
}

/** Branda da campo: telaio a X, telo teso, coperta rimboccata e cuscino. */
function branda(F: Forme, t: Tema, p: Pezzo) {
  const x = p.x + p.w / 2, z = p.y + p.h / 2, W = 0.86, D = 0.36;
  for (const s of [-1, 1]) {
    asta(F, [x - W, 0.42, z + s * D], [x + W, 0.42, z + s * D], 0.038, t.legnoC);
    for (const e of [-0.7, 0.7]) asta(F, [x + e, 0, z + s * D], [x + e, 0.42, z - s * D], 0.032, t.legnoS);
  }
  F.pezzo(blocco(W * 2 - 0.08, 0.07, D * 2 - 0.02, 0.02), x, 0.44, z, '#e0d0a8', {});
  F.pezzo(blocco(1.06, 0.1, D * 2 + 0.08, 0.04), x + 0.26, 0.5, z, TURCHESE, { p: { giu: 0.75, su: 1.08 } });
  F.pezzo(blocco(0.14, 0.115, D * 2 + 0.09, 0.04), x - 0.24, 0.505, z, '#f0e8d4', {});
  F.pezzo(blocco(0.09, 0.11, D * 2 + 0.085, 0.02), x + 0.62, 0.5, z, ORO, { ombra: false });
  F.pezzo(blocco(0.36, 0.15, 0.52, 0.06), x - 0.6, 0.53, z, '#f8f2e4', { rz: 0.12 });
}

const botte = (F: Forme, x: number, z: number, h: number, r: number, c: string) => {
  F.pezzo(tornito([[0, 0], [r * 0.82, 0], [r, h * 0.5], [r * 0.82, h], [r * 0.7, h], [r * 0.7, h - 0.05], [0, h - 0.05]], 10), x, 0, z, c, L());
  for (const q of [0.14, 0.36, 0.64, 0.86]) {
    const rr = r * (0.82 + 0.18 * Math.sin(q * Math.PI)) + 0.008;
    F.pezzo(tornito([[rr, -0.03], [rr + 0.012, 0], [rr, 0.03]], 10), x, h * q, z, FERRO, { ombra: false });
  }
};
const cassa = (F: Forme, x: number, y: number, z: number, w: number, ry: number, t: Tema) => {
  const r = (a: number, b: number) => [x + Math.cos(ry) * a + Math.sin(ry) * b, z - Math.sin(ry) * a + Math.cos(ry) * b] as const;
  F.asse(w, w * 0.8, w, x, y + w * 0.4, z, t.legno, { ry });
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    const [a, b] = r((s * w) / 2, (q * w) / 2);
    F.asse(0.08, w * 0.84, 0.08, a, y + w * 0.41, b, t.legnoS, { ry });
  }
  for (const q of [0.12, 0.7]) { const [a, b] = r(0, w / 2 + 0.012); F.asse(w, 0.07, 0.03, a, y + w * q, b, t.legnoC, { ry, ombra: false }); }
};

function casse(F: Forme, t: Tema, id: AvampostoId, p: Pezzo) {
  for (let i = 0; i < p.w; i++) {
    const x = p.x + 0.5 + i, z = p.y + 0.5, v = Math.floor(caso(x, z) * 3 + i) % 3;
    if (v === 0) {
      cassa(F, x - 0.12, 0, z - 0.08, 0.62, 0.15, t);
      cassa(F, x - 0.08, 0.5, z - 0.12, 0.42, -0.3, t);
      F.pezzo(tornito([[0, 0], [0.19, 0], [0.22, 0.14], [0.13, 0.28], [0.1, 0.3], [0.13, 0.36], [0, 0.34]], 8), x + 0.33, 0, z + 0.26, '#cbb27a', {});
    } else if (v === 1) {
      botte(F, x - 0.14, z - 0.1, 0.8, 0.31, t.legno);
      botte(F, x + 0.29, z + 0.24, 0.5, 0.2, t.legnoC);
    } else {
      cassa(F, x, 0, z - 0.05, 0.66, -0.12, t);
      const frutti = id === 'porto' ? ['#a8c0cc', '#8aa8b8', '#c8d8dc'] : id === 'selva' ? ['#c8784a', '#a8486a', '#e8d8c0'] : ['#d8562a', '#e8b03a', '#8ab04a'];
      for (let k = 0; k < 7; k++) F.pezzo(masso(k + Math.round(x), 0.1, 0.09, 0.1, 9), x + ((k % 3) - 1) * 0.17, 0.57 + (k > 5 ? 0.09 : 0), z - 0.05 + (Math.floor(k / 3) - 1) * 0.17, frutti[k % 3], { ombra: false });
    }
  }
}

function armi(F: Forme, t: Tema, p: Pezzo) {
  const x0 = p.x + 0.14, x1 = p.x + p.w - 0.14, z = p.y + 0.5, m = (x0 + x1) / 2;
  for (const x of [x0, x1]) { palo(F, x, z, 1.05, 0.055, t.legnoS); F.asse(0.1, 0.07, 0.6, x, 0.05, z, t.legnoS); }
  for (const [y, d] of [[0.88, 0], [0.32, 0.06]] as const) F.asse(x1 - x0 + 0.12, 0.08, 0.09, m, y, z + d, t.legno);
  const n = p.w > 1 ? 5 : 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.7) / (n + 0.4)) * (x1 - x0), h = 1.6 + caso(i, x) * 0.12;
    asta(F, [x, 0.02, z + 0.24], [x + 0.03, h, z - 0.08], 0.024, t.legnoC, {}, 5);
    F.pezzo(tornito([[0.02, 0], [0.065, 0.07], [0, 0.3]], 4, 1, 0.35), x + 0.03, h - 0.02, z - 0.08, '#c8d0da', { rx: -0.2 });
  }
  // scudi alleati appoggiati davanti
  for (const [x, r] of p.w > 1 ? [[x0 + 0.42, -0.1], [x1 - 0.36, 0.14]] : [[m + 0.12, 0.1]]) {
    F.pezzo(tornito([[0, 0], [0.31, 0], [0.33, 0.04], [0.29, 0.075], [0.1, 0.11], [0, 0.12]], 12), x, 0.35, z + 0.22, TURCHESE, { rx: Math.PI / 2 - 0.25, rz: r, p: { giu: 0.8, su: 1.1 } });
    F.pezzo(tornito([[0.3, 0], [0.345, 0.03], [0.3, 0.085]], 12), x, 0.35, z + 0.215, ORO, { rx: Math.PI / 2 - 0.25, ombra: false });
    F.pezzo(blocco(0.17, 0.17, 0.05, 0), x, 0.38, z + 0.33, ORO, { rx: -0.25, rz: Math.PI / 4, ombra: false });
  }
}

const ruota = (F: Forme, x: number, y: number, z: number, r: number, t: Tema, rx = 0) => {
  F.pezzo(tornito([[r * 0.84, -0.04], [r, -0.045], [r, 0.045], [r * 0.84, 0.04], [r * 0.84, -0.04]], 14), x, y, z, t.legnoS, L({ rx: Math.PI / 2 + rx }));
  for (let i = 0; i < 4; i++) F.asse(r * 1.75, 0.05, 0.04, x, y, z, t.legnoC, { rz: (i * Math.PI) / 4, rx, ombra: false });
  F.pezzo(rullo(0.08, 0.08, 0.14, 8), x, y, z, FERRO, { rx: Math.PI / 2 + rx });
};
function carro(F: Forme, t: Tema, p: Pezzo) {
  const x = p.x + p.w / 2 - 0.15, z = p.y + 0.5;
  for (let i = 0; i < 4; i++) F.asse(1.75, 0.06, 0.205, x, 0.56, z - 0.33 + i * 0.22, i % 2 ? t.legno : t.legnoC);
  for (const s of [-1, 1]) { F.asse(1.8, 0.24, 0.05, x, 0.72, z + s * 0.46, t.legno); for (const e of [-0.8, 0, 0.8]) F.asse(0.07, 0.36, 0.07, x + e, 0.7, z + s * 0.49, t.legnoS); }
  F.asse(0.05, 0.24, 0.9, x - 0.88, 0.72, z, t.legnoC);
  for (const s of [-1, 1]) { ruota(F, x - 0.35, 0.38, z + s * 0.56, 0.38, t); asta(F, [x + 0.85, 0.55, z + s * 0.3], [x + 1.55, 0.12, z + s * 0.26], 0.04, t.legnoS); }
  // carico: sacchi e covoni
  for (let i = 0; i < 5; i++) F.pezzo(tornito([[0, 0], [0.2, 0.02], [0.23, 0.16], [0.12, 0.32], [0.08, 0.35], [0.12, 0.41], [0, 0.39]], 8), x - 0.62 + (i % 3) * 0.44, 0.59 + (i > 2 ? 0.26 : 0), z - 0.14 + (i % 2) * 0.26, i % 2 ? '#cbb27a' : '#b89a62', { ry: i });
}

function legna(F: Forme, t: Tema, p: Pezzo) {
  const n = p.w > 1 ? 6 : 3, r = p.w > 1 ? 0.145 : 0.135, z = p.y + p.h / 2;
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < n - k; i++) {
      const x = p.x + p.w / 2 + (i - (n - k - 1) / 2) * r * 2.02, y = r + k * r * 1.75;
      F.pezzo(rullo(r, r, 0.74, 8), x, y, z, (i + k) % 2 ? t.legno : t.legnoS, L({ rx: Math.PI / 2, ry: 0, k: 0.85 + caso(i, k) * 0.3 }));
      F.pezzo(rullo(r * 0.8, r * 0.8, 0.02, 8), x, y, z + 0.375, '#deb87c', L({ rx: Math.PI / 2, ombra: false }));
      F.pezzo(rullo(r * 0.36, r * 0.36, 0.02, 6), x, y, z + 0.38, '#b88a50', L({ rx: Math.PI / 2, ombra: false }));
    }
  if (t.neve) F.pezzo(blocco(p.w * 0.6, 0.09, 0.7, 0.04), p.x + p.w / 2, r * 5.4, z, NEVE);
  // il ceppo con l'accetta piantata
  if (p.w > 1) return;
  F.pezzo(ramo([[p.x + 0.72, 0.55, z + 0.1], [p.x + 0.96, 0.98, z + 0.2]], [0.028, 0.024], 5), 0, 0, 0, t.legnoC, L());
  F.pezzo(blocco(0.2, 0.13, 0.05, 0.01), p.x + 0.74, 0.62, z + 0.12, '#b8c0ca', { rz: -0.6 });
}

function tavolo(F: Forme, V: Forme, t: Tema, id: AvampostoId, p: Pezzo) {
  const x = p.x + p.w / 2, z = p.y + 0.5, w = p.w - 0.16;
  for (let i = 0; i < 3; i++) F.asse(w, 0.06, 0.24, x, 0.66, z - 0.25 + i * 0.25, i % 2 ? t.legnoC : t.legno);
  for (const s of [-1, 1]) for (const q of [-1, 1]) asta(F, [x + s * (w / 2 - 0.08), 0, z + q * 0.28], [x + s * (w / 2 - 0.14), 0.64, z + q * 0.22], 0.04, t.legnoS);
  if (id === 'porto') {
    // il banco del pesce
    for (let i = 0; i < 6; i++) {
      const fx = x - w / 2 + 0.22 + i * ((w - 0.4) / 5);
      F.pezzo(tornito([[0, -0.2], [0.05, -0.12], [0.065, 0], [0.03, 0.12], [0.012, 0.15], [0.06, 0.22], [0, 0.2]], 6, 0.6, 1), fx, 0.73, z + 0.02, ['#a8c4d0', '#d89a7a', '#8ab0c0'][i % 3], { rx: Math.PI / 2, ry: 0.2, ombra: false });
    }
    return;
  }
  // la mappa della regione, un boccale, una candela
  F.pezzo(telo((u, v) => [x - 0.26 + u * 0.5, 0.7 + (u < 0.1 || u > 0.9 ? 0.03 : 0), z - 0.22 + v * 0.4], 5, 1, 0.01), 0, 0, 0, '#ecdcb0', { ombra: false });
  asta(F, [x - 0.12, 0.72, z - 0.1], [x + 0.12, 0.72, z + 0.08], 0.008, '#b83a2a', { ombra: false }, 3);
  F.pezzo(tornito([[0, 0], [0.06, 0], [0.055, 0.13], [0.045, 0.13], [0.04, 0.02], [0, 0.02]], 7), x + 0.3, 0.69, z + 0.18, '#8a5c36', L({ ombra: false }));
  F.pezzo(tornito([[0.035, 0], [0.03, 0.11], [0, 0.11]], 6), x + 0.3, 0.69, z - 0.18, '#f0e4c8', { ombra: false });
  V.pezzo(tornito([[0, 0], [0.02, 0.03], [0, 0.09]], 5), x + 0.3, 0.8, z - 0.18, '#ffd070');
}

/** scafo aperto o rovesciato: fasciame a corsi, bordo e panche */
function barca(F: Forme, x: number, z: number, ry: number, len: number, w: number, c: string, bordo: string, rovescia = false, y = 0) {
  const G = new Forme();
  const corsi = 5, h = 0.5;
  const larg = (u: number) => Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI), 0.55) * (w / 2);
  const p = (u: number, v: number, s: number): P3 => [(u - 0.5) * len * (0.94 + v * 0.06), h * (v * v * 0.35 + v * 0.65) + Math.pow(Math.abs(u - 0.45) * 2, 2.4) * 0.16 * v, s * larg(u) * Math.pow(Math.sin(v * Math.PI * 0.5), 0.62)];
  for (const s of [-1, 1]) for (let k = 0; k < corsi; k++) G.pezzo(telo((u, v) => p(u, (k + v * 1.08) / corsi, s), 10, 1, 0.035 + (k % 2) * 0.012), 0, 0, 0, c, L({ k: 0.82 + (k % 2) * 0.22 }));
  for (const s of [-1, 1]) { const e = Array.from({ length: 11 }, (_, i) => p(i / 10, 1, s)); G.pezzo(ramo(e, e.map(() => 0.035), 5), 0, 0, 0, bordo, L()); }
  G.pezzo(ramo([[-len * 0.5, h * 0.95, 0], [-len * 0.42, 0.06, 0], [0, -0.01, 0], [len * 0.42, 0.06, 0], [len * 0.52, h + 0.16, 0]], [0.04, 0.05, 0.05, 0.05, 0.045], 5), 0, 0, 0, bordo, L());
  if (!rovescia) for (const u of [0.3, 0.6]) G.asse(0.2, 0.04, larg(u) * 1.75, (u - 0.5) * len, h * 0.72, 0, bordo);
  const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  if (rovescia) M.multiply(new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, h + 0.1, 0));
  for (const g of G.parts) { g.applyMatrix4(M); F.parts.push(g); }
}

function palma(F: Forme, x: number, z: number, h: number, dir: number) {
  const pts: P3[] = Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [x + Math.cos(dir) * u * u * 0.6, h * u, z + Math.sin(dir) * u * u * 0.4]; });
  F.pezzo(ramo(pts, [0.17, 0.12, 0.105, 0.1, 0.095, 0.11], 7), 0, 0, 0, '#9a7448', L({ p: { giu: 0.7, su: 1.1 } }));
  for (let i = 1; i < 9; i++) { const u = i / 9; F.pezzo(tornito([[0.115, 0], [0.14, 0.05], [0.11, 0.06]], 7), x + Math.cos(dir) * u * u * 0.6, h * u, z + Math.sin(dir) * u * u * 0.4, '#7a5a36', { ombra: false }); }
  const [tx, ty, tz] = pts[5];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + dir, r = 1.15 + (i % 3) * 0.14, su = 0.3 - (i % 2) * 0.2;
    F.pezzo(telo((u, v) => {
      const c = (v - 0.5) * 0.44 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI * 0.93), y = ty + su * Math.sin(u * 2.4) - u * u * 0.95 - Math.abs(v - 0.5) * 0.2 * u;
      return [tx + Math.cos(a) * r * u - Math.sin(a) * c, y, tz + Math.sin(a) * r * u + Math.cos(a) * c];
    }, 6, 2, 0.016), 0, 0, 0, i % 2 ? '#5a8a3a' : '#7aa446', { p: { giu: 0.72, su: 1.15 } });
  }
  for (let i = 0; i < 4; i++) F.pezzo(masso(i + 9, 0.09, 0.1, 0.09, 9), tx + Math.cos(i * 1.6) * 0.14, ty - 0.1, tz + Math.sin(i * 1.6) * 0.14, '#c87a2a');
}

/** La cosa che si trova solo lì. Restituisce i fuochi da accendere: [x, y, z, colore, grandezza]. */
function speciale(F: Forme, V: Forme, T: Forme, t: Tema, id: AvampostoId, p: Pezzo): [number, number, number, string, number][] {
  const x = p.x + p.w / 2, z = p.y + p.h / 2;
  switch (id) {
    case 'prati': {
      // il forno del pane: cupola d'argilla, bocca accesa, pala e pagnotte
      F.pezzo(tornito([[0.92, 0], [0.9, 0.42], [0.82, 0.48], [0, 0.48]], 14), x, 0, z - 0.1, t.pietra, S());
      for (let i = 0; i < 11; i++) { const a = i * 0.571; F.pezzo(blocco(0.4, 0.2, 0.12, 0.04), x + Math.cos(a) * 0.88, 0.12 + (i % 2) * 0.2, z - 0.1 + Math.sin(a) * 0.88, '#a39c90', S({ ry: Math.PI / 2 - a, k: 0.8 + caso(i, 1) * 0.35, ombra: false })); }
      F.pezzo(tornito([[0.8, 0.46], [0.78, 0.7], [0.62, 1.05], [0.34, 1.26], [0, 1.32]], 14), x, 0, z - 0.1, '#c88a5a', { f: 'intonaco', p: { giu: 0.8, su: 1.1 } });
      F.pezzo(tornito([[0.14, 0], [0.12, 0.42], [0.17, 0.46], [0.1, 0.5]], 8), x + 0.2, 1.12, z - 0.42, '#a86a44', { f: 'intonaco' });
      F.pezzo(new THREE.ExtrudeGeometry(arco(0.3, 0.32), { depth: 0.16, bevelEnabled: false }).deleteAttribute('uv'), x, 0.5, z + 0.56, '#8a5a3c', S());
      V.pezzo(new THREE.ExtrudeGeometry(arco(0.2, 0.26), { depth: 0.02, bevelEnabled: false }).deleteAttribute('uv'), x, 0.52, z + 0.715, '#ff9a3a');
      F.sasso(0.9, 0.08, 0.36, x, 0.48, z + 0.76, '#a39c90');
      for (let i = 0; i < 3; i++) F.pezzo(tornito([[0.0, 0], [0.12, 0.02], [0.13, 0.06], [0.07, 0.12], [0, 0.13]], 8), x - 0.3 + i * 0.28, 0.52, z + 0.84, i % 2 ? '#d89a4a' : '#c07a32', { ombra: false });
      asta(F, [x + 0.85, 0, z + 0.72], [x + 0.72, 1.35, z + 0.35], 0.022, t.legnoC);
      F.asse(0.24, 0.32, 0.03, x + 0.71, 1.45, z + 0.32, t.legno, { rx: -0.2 });
      return [];
    }
    case 'bosco': {
      // bersagli di paglia con le frecce, sul grande ceppo inciso
      for (const [dx, dz, s] of [[-0.42, -0.35, 1], [0.5, 0.15, 0.82]] as const) {
        const cy = 0.95 * s, bx = x + dx, bz = z + dz;
        F.pezzo(tornito([[0, 0], [0.5 * s, 0], [0.52 * s, 0.05], [0.5 * s, 0.17], [0, 0.17]], 14), bx, cy, bz, '#d0a850', L({ rx: Math.PI / 2 - 0.16 }));
        for (const [r, c, q] of [[0.44, '#e8dcc0', 0.175], [0.33, '#c8483a', 0.185], [0.21, '#e8dcc0', 0.195], [0.1, '#c8483a', 0.205]] as const) F.pezzo(tornito([[0, 0], [r * s, 0], [0, 0.004]], 14), bx, cy + q * 0.16, bz + q, c, { rx: Math.PI / 2 - 0.16, ombra: false });
        for (const e of [-1, 1]) asta(F, [bx + e * 0.42 * s, 0, bz + 0.24], [bx + e * 0.1, cy + 0.62 * s, bz - 0.02], 0.04, t.legnoS);
        asta(F, [bx, 0, bz - 0.42], [bx, cy + 0.5 * s, bz - 0.05], 0.04, t.legnoS);
        for (let i = 0; i < 3; i++) {
          const ax = bx + (caso(i, 1, dx) - 0.5) * 0.4 * s, ay = cy + (caso(i, 2, dx) - 0.4) * 0.4 * s;
          asta(F, [ax, ay, bz + 0.18], [ax + 0.04, ay + 0.1, bz + 0.55], 0.012, t.legnoC, { ombra: false }, 4);
          F.pezzo(blocco(0.07, 0.07, 0.12, 0), ax + 0.04, ay + 0.1, bz + 0.55, i % 2 ? '#e8e0d0' : TURCHESE, { rz: 0.78, rx: -0.26, ombra: false });
        }
      }
      return [];
    }
    case 'palude': {
      // la barca di Quinto tirata in secco e l'arco delle lanterne, con le erbe appese
      barca(F, x - 0.1, z + 0.35, 0.08, 2.5, 0.92, t.legno, t.legnoC);
      F.pezzo(blocco(0.16, 0.14, 1.1, 0.03), x - 0.6, 0.05, z + 0.35, t.legnoS, L());
      F.pezzo(blocco(0.16, 0.14, 1.1, 0.03), x + 0.5, 0.05, z + 0.35, t.legnoS, L());
      for (const s of [-1, 1]) asta(F, [x + s * 1.34, 0, z - 0.7], [x + s * 1.22, 2.1, z - 0.7], 0.075, t.legno);
      F.pezzo(ramo([[x - 1.45, 2.02, z - 0.7], [x, 2.24, z - 0.7], [x + 1.45, 2.02, z - 0.7]], [0.06, 0.07, 0.055], 6), 0, 0, 0, t.legnoC, L());
      for (let i = 0; i < 5; i++) {
        const lx = x - 1.0 + i * 0.5, q = 0.16 + (i % 2) * 0.24, y = 2.14 - Math.abs(i - 2) * 0.05;
        if (i % 2 === 0) lanterna(F, V, lx, y - q - 0.36, z - 0.7, ['#ffcf5a', '#b8f07a', '#ff9a4a'][i / 2], 1.15, q);
        else for (let k = 0; k < 5; k++) F.pezzo(ramo([[lx, y - 0.05, z - 0.7], [lx + (k - 2) * 0.05, y - 0.32, z - 0.68], [lx + (k - 2) * 0.085, y - 0.52, z - 0.7]], [0.012, 0.03, 0.006], 4), 0, 0, 0, k % 2 ? '#7a9a4a' : '#a878b8', { ombra: false });
      }
      return [];
    }
    case 'cimitero': {
      // la cappella: navata di pietra, rosone acceso, campaniletto a vela
      const X0 = p.x + 0.45, X1 = p.x + p.w - 0.45, Z0 = p.y + 0.25, Z1 = p.y + p.h - 0.35, h = 2.1, cz = (Z0 + Z1) / 2;
      F.pezzo(blocco(X1 - X0, h, Z1 - Z0, 0.02), x, h / 2, cz, t.muro, S({ p: { giu: 0.75, su: 1.03 } }));
      const Su = new Lato(F, 'x', Z1, 1), vS = new Lato(V, 'x', Z1, 1), W = new Lato(F, 'z', X0, -1), E = new Lato(F, 'z', X1, 1);
      for (const [Lx, a, b] of [[Su, X0, X1], [W, Z0, Z1], [E, Z0, Z1]] as const) vesti(Lx, a, b, h, 'pietra', t.muro);
      const f: Falda = { cx: x, cz, y: h - 0.02, span: X1 - X0 + 0.7, len: Z1 - Z0 + 0.7, h: 1.55, lungoX: false };
      tetto(T, F, f, { passo: 0.36 });
      timpano(F, f, 1, 0.35, 'pietra', t.muro);
      // portale a sesto acuto coi due battenti
      const sesto = (r: number, hh: number) => new THREE.Shape([[-r, 0], [r, 0], [r, hh * 0.55], [r * 0.72, hh * 0.8], [0, hh], [-r * 0.72, hh * 0.8], [-r, hh * 0.55]].map(([a, b]) => new THREE.Vector2(a, b)));
      const est = (s: THREE.Shape, d: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).deleteAttribute('uv');
      F.pezzo(est(sesto(0.6, 1.72), 0.12), x, 0, Z1 + 0.04, '#a8a6b0', S());
      F.pezzo(est(sesto(0.45, 1.5), 0.05), x, 0, Z1 + 0.14, '#5a3a2a', L());
      F.asse(0.03, 1.3, 0.03, x, 0.65, Z1 + 0.2, '#2e1e16', { ombra: false });
      for (const s of [-1, 1]) for (const y of [0.4, 0.95]) F.pezzo(blocco(0.34, 0.05, 0.03, 0), x + s * 0.22, y, Z1 + 0.2, FERRO, { ombra: false });
      F.sasso(1.5, 0.12, 0.5, x, 0.06, Z1 + 0.4, '#9a98a2');
      // rosone
      Su.geo(rullo(0.44, 0.44, 0.1, 14), x, h + 0.42, 0.12, '#a8a6b0', S({ rx: Math.PI / 2 }));
      vS.geo(rullo(0.34, 0.34, 0.04, 14), x, h + 0.42, 0.17, '#ffd27a', { rx: Math.PI / 2 });
      for (let i = 0; i < 4; i++) Su.box(x, h + 0.42, 0.68, 0.04, 0.2, 0.04, '#6e6c76', 'pietra', (i * Math.PI) / 4);
      for (const s of [-1, 1]) for (const Lz of [W, E]) Lz.geo(est(sesto(0.2, 0.95), 0.05), cz + s * 0.55, 0.75, 0.04, '#a8a6b0', S({ ombra: false }));
      // campanile a vela con la campana
      const ty = h + 1.5;
      for (const s of [-1, 1]) F.sasso(0.2, 0.95, 0.36, x + s * 0.34, ty + 0.35, Z1 - 0.2, t.muro);
      F.sasso(1.05, 0.14, 0.46, x, ty + 0.88, Z1 - 0.2, '#a8a6b0');
      F.pezzo(tornito([[0.3, 0], [0, 0.4]], 4), x, ty + 0.94, Z1 - 0.2, t.tetto, { ry: 0 });
      F.pezzo(tornito([[0.2, 0], [0.19, 0.05], [0.12, 0.2], [0.09, 0.32], [0, 0.36]], 10), x, ty + 0.3, Z1 - 0.2, ORO, { p: { giu: 0.7, su: 1.15 } });
      F.pezzo(ramo([[x - 0.3, ty + 0.68, Z1 - 0.2], [x + 0.3, ty + 0.68, Z1 - 0.2]], [0.03, 0.03], 5), 0, 0, 0, t.legnoS);
      for (const s of [-1, 1]) lanterna(F, V, x + s * 0.88, 1.2, Z1 + 0.2, t.luce, 0.95, 0.12);
      return [];
    }
    case 'cenere': {
      // la forgia: fornace di basalto con la bocca di brace, incudine e tinozza
      F.pezzo(tornito([[0.95, 0], [0.88, 0.7], [0.62, 1.35], [0.4, 1.75], [0.42, 2.25], [0.3, 2.25], [0.28, 1.9], [0, 1.9]], 10), x - 0.62, 0, z - 0.1, t.pietra, S({ p: { giu: 0.6, su: 1.25, grana: 0.14 } }));
      F.pezzo(new THREE.ExtrudeGeometry(arco(0.4, 0.4), { depth: 0.2, bevelEnabled: false }).deleteAttribute('uv'), x - 0.62, 0.2, z + 0.68, '#6a5e5a', S());
      V.pezzo(new THREE.ExtrudeGeometry(arco(0.29, 0.34), { depth: 0.02, bevelEnabled: false }).deleteAttribute('uv'), x - 0.62, 0.22, z + 0.885, '#ff7a24');
      for (let i = 0; i < 6; i++) V.pezzo(masso(i + 5, 0.08, 0.05, 0.07, 8), x - 0.85 + i * 0.09, 0.26, z + 0.92, i % 2 ? '#ffc04a' : '#ff5a1a');
      for (const q of [0.95, 1.5]) F.pezzo(tornito([[0.8 - (q - 0.95) * 0.5, 0], [0.84 - (q - 0.95) * 0.5, 0.05], [0.8 - (q - 0.95) * 0.5, 0.1]], 10), x - 0.62, q - 0.1, z - 0.1, FERRO, { ombra: false });
      F.pezzo(tornito([[0.26, 0], [0.24, 0.4], [0, 0.4]], 9), x + 0.6, 0, z + 0.45, t.legnoS, L());
      F.pezzo(blocco(0.62, 0.14, 0.24, 0.03), x + 0.6, 0.6, z + 0.45, '#5a6068', {});
      F.pezzo(blocco(0.24, 0.14, 0.16, 0.03), x + 0.6, 0.47, z + 0.45, '#4a4e56', {});
      F.pezzo(tornito([[0.11, 0], [0, 0.3]], 6), x + 0.9, 0.61, z + 0.45, '#5a6068', { rz: -Math.PI / 2 });
      V.pezzo(blocco(0.34, 0.03, 0.05, 0), x + 0.56, 0.69, z + 0.45, '#ff9a3a', { ry: 0.3 });
      botte(F, x + 1.05, z - 0.4, 0.5, 0.3, t.legno);
      F.pezzo(tornito([[0, 0], [0.24, 0], [0, 0.01]], 10), x + 1.05, 0.46, z - 0.4, '#5a8a9a', { ombra: false });
      return [[x - 0.62, 2.35, z - 0.1, '#ff7a2a', 0.7]];
    }
    case 'dune': {
      // l'oasi: polla d'acqua fra le pietre, due palme, giare
      F.pezzo(tornito([[1.12, 0.035], [0, 0.04]], 18, 1, 0.62), x, 0, z + 0.05, '#2f9aa4', { p: { giu: 0.95, su: 1.05 }, ombra: false });
      F.pezzo(tornito([[0.72, 0.045], [0, 0.05]], 16, 1, 0.6), x - 0.06, 0, z + 0.05, '#58c8c4', { ombra: false });
      for (let i = 0; i < 3; i++) V.pezzo(blocco(0.3 - i * 0.06, 0.006, 0.025, 0), x - 0.4 + i * 0.36, 0.06, z - 0.15 + i * 0.2, '#d8fff4');
      for (let i = 0; i < 17; i++) { const a = (i / 17) * Math.PI * 2; F.pezzo(masso(i + 70, 0.2, 0.14, 0.16, 11), x + Math.cos(a) * 1.2, 0.03, z + 0.05 + Math.sin(a) * 0.78, i % 3 ? '#c8a878' : '#a88a60', S({ ry: a })); }
      palma(F, x - 1.0, z - 0.55, 2.3, 3.6);
      palma(F, x + 1.05, z - 0.4, 1.85, 5.6);
      for (const [dx, dz, s] of [[1.12, 0.72, 1], [0.8, 0.86, 0.72]] as const) F.pezzo(tornito([[0, 0], [0.13 * s, 0], [0.22 * s, 0.2 * s], [0.17 * s, 0.4 * s], [0.08 * s, 0.46 * s], [0.12 * s, 0.53 * s], [0.07 * s, 0.53 * s], [0, 0.44 * s]], 10), x + dx, 0, z + dz, '#b8623a', {});
      for (let i = 0; i < 10; i++) F.pezzo(ramo([[0, 0, 0], [0.02, 0.25, 0], [(caso(i, 1) - 0.5) * 0.2, 0.5 + caso(i, 2) * 0.2, 0]], [0.026, 0.02, 0.005], 4), x - 0.95 + caso(i, 5) * 0.5, 0, z + 0.45 + caso(i, 6) * 0.3, i % 2 ? '#6a9a44' : '#8ab054', { ombra: false });
      return [];
    }
    case 'gelo': {
      // la slitta con le pelli
      for (const s of [-1, 1]) {
        F.pezzo(ramo([[x - 0.95, 0.07, z + s * 0.27], [x + 0.6, 0.06, z + s * 0.27], [x + 0.9, 0.2, z + s * 0.27], [x + 0.95, 0.5, z + s * 0.27]], [0.04, 0.04, 0.04, 0.03], 5), 0, 0, 0, t.legnoS, L());
        for (const e of [-0.6, 0, 0.5]) asta(F, [x + e, 0.07, z + s * 0.27], [x + e, 0.3, z + s * 0.24], 0.03, t.legnoC);
      }
      for (let i = 0; i < 4; i++) F.asse(1.55, 0.05, 0.14, x - 0.12, 0.33, z - 0.24 + i * 0.16, i % 2 ? t.legno : t.legnoC);
      F.pezzo(masso(3, 0.55, 0.2, 0.32, 18), x - 0.3, 0.48, z, '#8a6a52', { p: { giu: 0.6, su: 1.2, grana: 0.2 } });
      F.pezzo(masso(5, 0.34, 0.2, 0.28, 16), x + 0.3, 0.5, z, '#d8d0c4', { p: { giu: 0.7, su: 1.1, grana: 0.16 } });
      for (const e of [-0.45, 0.1]) F.pezzo(ramo([[x + e, 0.36, z - 0.34], [x + e, 0.72, z - 0.05], [x + e, 0.36, z + 0.34]], [0.02, 0.02, 0.02], 4), 0, 0, 0, CORDA, { ombra: false });
      return [];
    }
    case 'selva': {
      // la lampada di spore: un grappolo di funghi che fanno luce attorno a un cristallo
      F.pezzo(cristallo(0.24, 1.35, 3), x, 0, z - 0.1, '#7ae0d0', { p: { giu: 0.8, su: 1.25 } });
      V.pezzo(cristallo(0.13, 0.95, 5), x + 0.26, 0, z + 0.06, '#b8fff0', { rz: -0.24 });
      V.pezzo(cristallo(0.1, 0.72, 7), x - 0.24, 0, z + 0.08, '#d8c0ff', { rz: 0.3 });
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.3, r = 0.58 + (i % 2) * 0.16, h = 0.3 + caso(i, 3) * 0.45, w = 0.2 + caso(3, i) * 0.12, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r * 0.9;
        F.pezzo(ramo([[fx, 0, fz], [fx + Math.cos(a) * 0.04, h * 0.6, fz], [fx + Math.cos(a) * 0.1, h, fz]], [0.075, 0.055, 0.05], 6), 0, 0, 0, '#e8dcc8');
        F.pezzo(tornito([[0.05, -0.02], [w, -0.05], [w * 1.03, 0], [w * 0.7, 0.11], [0, 0.18]], 9), fx + Math.cos(a) * 0.1, h, fz, ['#c8784a', '#a8486a', '#7a4a92'][i % 3], { rz: -Math.cos(a) * 0.2 });
        V.pezzo(tornito([[w * 0.9, 0], [w * 0.86, -0.02], [0.05, -0.02]].reverse() as [number, number][], 9), fx + Math.cos(a) * 0.1, h - 0.045, fz, '#8af0d8');
      }
      return [];
    }
    case 'porto': {
      // rimessa: barca rovesciata sui cavalletti, remi, reti sul telaio, pile di nasse
      for (const s of [-0.7, 0.7]) { for (const e of [-1, 1]) asta(F, [x + s, 0, z + 0.45 + e * 0.42], [x + s, 0.42, z + 0.45 - e * 0.1], 0.05, t.legnoS); F.asse(0.12, 0.09, 1.0, x + s, 0.42, z + 0.45, t.legnoC); }
      barca(F, x, z + 0.45, 0, 2.6, 1.02, '#e8e0cc', '#c8483a', true, 0.36);
      for (const s of [-1, 1]) asta(F, [x + s * 1.38, 0, z - 0.95], [x + s * 1.28, 2.2, z - 0.95], 0.07, t.legno);
      asta(F, [x - 1.42, 2.1, z - 0.95], [x + 1.42, 2.1, z - 0.95], 0.055, t.legnoC);
      const pt = (u: number, v: number): P3 => [x - 1.2 + u * 2.4, 2.08 - v * 1.35 - Math.sin(u * Math.PI * 3) * 0.05 * (1 - v), z - 0.86 + Math.sin(u * 9) * 0.06];
      const N = 12, M = 6;
      for (let k = -M; k < N; k++) for (const d of [1, -1]) {
        const u0 = Math.max(0, k), u1 = Math.min(N, k + M), v = (u: number) => (d > 0 ? (u - k) / M : 1 - (u - k) / M);
        if (u1 > u0) F.pezzo(ramo([0, 0.33, 0.67, 1].map((s) => pt((u0 + (u1 - u0) * s) / N, v(u0 + (u1 - u0) * s))), [0.012, 0.012, 0.012, 0.012], 3), 0, 0, 0, '#5a9a94', { ombra: false });
      }
      for (let k = 0; k < 7; k++) F.pezzo(tornito([[0, -0.07], [0.065, -0.02], [0.065, 0.02], [0, 0.07]], 6), x - 1.1 + k * 0.366, 2.02, z - 0.86, k % 2 ? '#d85a3a' : '#f0e8d4', { ombra: false });
      for (const s of [0, 0.14]) { asta(F, [x + 1.32 + s * 0.3, 0.02, z + 0.6], [x + 1.1 + s, 1.75, z - 0.86], 0.026, t.legnoC); F.asse(0.15, 0.42, 0.03, x + 1.08 + s, 1.86, z - 0.94, '#c8483a', { rx: -0.5 }); }
      return [];
    }
    case 'valico': {
      // il braciere dei segnali sul suo plinto a gradoni
      for (const [w, y] of [[1.7, 0.12], [1.3, 0.35], [0.9, 0.6]] as const) F.sasso(w, 0.24, w, x, y, z, t.pietra, { k: 0.9 + y * 0.2 });
      F.sasso(0.62, 0.7, 0.62, x, 1.06, z, t.pietra);
      F.pezzo(blocco(0.26, 0.26, 0.05, 0), x, 1.08, z + 0.32, ORO, { rz: Math.PI / 4, ombra: false });
      F.pezzo(tornito([[0.2, 0], [0.3, 0.1], [0.62, 0.42], [0.66, 0.5], [0.58, 0.48], [0.3, 0.2], [0, 0.18]], 12), x, 1.4, z, FERRO, { p: { giu: 0.8, su: 1.5 } });
      for (let i = 0; i < 6; i++) { const a = i * 1.05; asta(F, [x + Math.cos(a) * 0.4, 1.7, z + Math.sin(a) * 0.4], [x - Math.cos(a) * 0.05, 2.12, z - Math.sin(a) * 0.05], 0.055, i % 2 ? '#4a2e1c' : '#33231a'); V.pezzo(masso(i + 40, 0.1, 0.06, 0.09, 8), x + Math.cos(a + 0.5) * 0.26, 1.78, z + Math.sin(a + 0.5) * 0.26, i % 2 ? '#ff6a1e' : '#ffa53a'); }
      return [[x, 2.2, z, '#ff9a3c', 1.9]];
    }
    case 'sudest': {
      // il traghetto del guado: canoa sui cavalletti, pagaie, corda del guado arrotolata
      for (const s of [-0.75, 0.75]) { for (const e of [-1, 1]) asta(F, [x + s, 0, z + e * 0.42], [x + s, 0.58, z - e * 0.12], 0.05, t.legnoS); }
      barca(F, x, z, 0, 2.8, 0.78, '#3f8a80', '#e8d8a0', false, 0.42);
      for (const s of [-1, 1]) { asta(F, [x - 0.9, 0.98, z + s * 0.12], [x + 0.9, 1.0, z - s * 0.1], 0.024, t.legnoC); F.pezzo(blocco(0.4, 0.035, 0.17, 0.01), x + 1.02, 1.0, z - s * 0.12, '#e8d8a0', L()); }
      for (let k = 0; k < 4; k++) { const c = Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * Math.PI * 2; return [x + 0.1 + Math.cos(a) * (0.3 - k * 0.02), 0.05 + k * 0.075, z + 0.78 + Math.sin(a) * (0.2 - k * 0.013)]; }); F.pezzo(ramo(c, c.map(() => 0.045), 5), 0, 0, 0, k % 2 ? '#c8b080' : '#b09868'); }
      return [];
    }
    case 'sudovest': {
      // il cavalletto da segantino: il tronco a metà taglio, la sega a due mani, assi e trucioli
      for (const s of [-0.75, 0.75]) for (const e of [-1, 1]) asta(F, [x + s, 0, z + e * 0.36], [x + s, 0.92, z - e * 0.3], 0.055, t.legnoS);
      F.pezzo(rullo(0.24, 0.24, 2.6, 10), x, 0.78, z, t.legno, L({ rz: Math.PI / 2 }));
      for (const s of [-1, 1]) { F.pezzo(rullo(0.2, 0.2, 0.02, 10), x + s * 1.305, 0.78, z, '#e6c080', L({ rz: Math.PI / 2, ombra: false })); F.pezzo(rullo(0.1, 0.1, 0.02, 8), x + s * 1.31, 0.78, z, '#c0904e', L({ rz: Math.PI / 2, ombra: false })); }
      F.pezzo(blocco(0.02, 0.2, 1.25, 0), x + 0.28, 1.02, z, '#c8d0da', {});
      for (const s of [-1, 1]) asta(F, [x + 0.28, 0.95, z + s * 0.62], [x + 0.28, 1.3, z + s * 0.62], 0.03, '#c8483a');
      for (let i = 0; i < 16; i++) F.pezzo(blocco(0.1, 0.02, 0.05, 0), x + 0.28 + (caso(i, 1) - 0.5) * 0.9, 0.015 + (i % 3) * 0.01, z + (caso(i, 2) - 0.5) * 0.8, i % 2 ? '#e8c890' : '#d0a868', { ry: i, ombra: false });
      return [];
    }
  }
}

// ───────────────────────── tutto insieme ─────────────────────────

export function* buildAvamposti(d: OverworldData, group: THREE.Group, ow: Pick<OverworldScene, 'lamps' | 'smoke' | 'houses'>, flame: (color: string) => THREE.Mesh): Generator<void, MondoScene> {
  const vivi: { m: THREE.Mesh; f: number }[] = [];
  // tutti gli stendardi hanno la stessa forma: uno grande sulla torretta, piccoli agli ingressi
  const bandiera = (w: number, h: number) => {
    const F = new Forme();
    stendardo(F, w, h);
    F.asse(w + 0.16, 0.05, 0.05, 0, 0.03, 0, '#4a3020');
    return F.fondi()!;
  };
  const stoffa = fattoMat();
  const grande = bandiera(0.95, 1.5), piccola = bandiera(0.56, 0.95);
  const fuoco = (x: number, y: number, z: number, c: string, s: number) => {
    const f = flame(c);
    f.userData.s = s;
    f.scale.setScalar(s);
    f.position.set(x, y, z);
    group.add(f);
    ow.lamps.push({ x, z, flame: f });
  };
  const appendi = (geo: THREE.BufferGeometry, x: number, y: number, z: number, mat: THREE.Material = stoffa) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(vivo(m));
    vivi.push({ m, f: x * 1.3 + z });
    return m;
  };
  const posa = (F: Forme, mat: THREE.Material) => {
    const m = F.mesh(mat);
    if (m) group.add(m);
    return m;
  };
  for (const p of d.avamposti ?? []) {
    const { def } = p, t = TEMI[def.id];
    const F = new Forme(), V = new Forme(true);
    // cinta e ingressi
    for (const T of tratti(p)) {
      cinta(F, V, t, T, def.box ? def.y + 4 : def.y);
      T.capi.forEach((c, e) => {
        if (!c) return;
        const q = T.at(e ? T.len - 0.05 : 0.05);
        const y = pilastro(F, V, t, q.x, q.z, q.z > def.y + 3);
        lanterna(F, V, q.x, y, q.z, t.luce, 1.35);
        // il braccio con lo stendardo verso chi arriva
        const fuori = t.cinta === 'funghi' ? 0.62 : 0.32;
        asta(F, [q.x, y - 0.12, q.z], [q.x, y - 0.12, q.z + fuori - 0.02], 0.03, t.legnoS, { ombra: false }, 5);
        appendi(piccola, q.x, y - 0.18, q.z + fuori);
      });
    }
    for (const q of p.pezzi) {
      const alto = q.k === 'casa' || q.k === 'torretta' || (q.k === 'speciale' && def.id === 'cimitero');
      if (alto) {
        // ciò che può coprire l'eroe si vela da solo: mesh a parte
        const A = new Forme(), B = new Forme(true), T = new Forme();
        let telo: THREE.Mesh | null = null;
        if (q.k === 'casa') {
          const s = casa(A, B, T, t, def.id, q);
          ow.smoke.push({ ...s, color: '#b8b0a8' });
        } else if (q.k === 'torretta') {
          const s = torretta(A, B, T, t, q);
          asta(A, [s.x, s.y - 0.1, s.z], [s.x, s.y + 1.75, s.z], 0.04, t.legnoS);
          A.pezzo(tornito([[0, 0], [0.07, 0.05], [0, 0.2]], 6), s.x, s.y + 1.72, s.z, ORO);
          telo = appendi(grande, s.x + 0.5, s.y + 1.6, s.z + 0.05, fattoMat());
        } else speciale(A, B, T, t, def.id, q);
        const top: THREE.Mesh[] = [posa(A, fattoMat())!];
        const tm = T.empty ? null : posa(T, fattoMat({ color: t.tetto, roughness: 0.85, shadowSide: THREE.DoubleSide }));
        if (tm) {
          tm.userData.season = 'tetto';
          tm.userData.velo = 0.45;
          top.push(tm);
        }
        if (telo) top.push(telo);
        const v = posa(B, luceMat());
        if (v) {
          v.userData.velo = 0.2;
          top.push(v);
        }
        ow.houses.push({ meshes: [], top, x0: q.x - 0.4, x1: q.x + q.w + 0.4, z0: q.y, z1: q.y + q.h, fade: 1, fadeTop: 1, open: false });
        continue;
      }
      if (q.k === 'falo') {
        const x = q.x + 0.5, z = q.y + 0.5;
        falo(F, V, t, x, z);
        fuoco(x, 0.38, z, '#ff9a3c', 1.15);
        ow.smoke.push({ x, y: 1.3, z: z - 0.1, color: '#d8d4cc' });
      } else if (q.k === 'tenda') tenda(F, V, t, q);
      else if (q.k === 'branda') branda(F, t, q);
      else if (q.k === 'casse') casse(F, t, def.id, q);
      else if (q.k === 'armi') armi(F, t, q);
      else if (q.k === 'carro') carro(F, t, q);
      else if (q.k === 'legna') legna(F, t, q);
      else if (q.k === 'tavolo') tavolo(F, V, t, def.id, q);
      else if (q.k === 'banco') {
        const fumo = banco(F, V, t, def.id, q);
        if (fumo) ow.smoke.push({ x: fumo[0], y: fumo[1], z: fumo[2], color: '#e4e0d8' });
      } else if (q.k === 'rastrelliera') rastrelliera(F, V, t, def.id, q);
      else if (q.k === 'merce') merce(F, V, t, def.id, q);
      else if (q.k === 'speciale') for (const f of speciale(F, V, new Forme(), t, def.id, q)) fuoco(...f);
    }
    posa(F, fattoMat());
    posa(V, luceMat());
    yield;
  }
  return {
    animate(t, _dt, cx, cz) {
      for (const { m, f } of vivi) {
        if (Math.abs(m.position.x - cx) > 18 || Math.abs(m.position.z - cz) > 14) continue;
        m.rotation.y = Math.sin(t * 1.1 + f) * 0.16 + Math.sin(t * 2.7 + f) * 0.05;
        m.rotation.x = Math.sin(t * 1.6 + f * 2) * 0.06;
      }
    },
  };
}
