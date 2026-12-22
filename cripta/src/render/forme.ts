// Le forme del mondo: un piccolo "banco da falegname" per fare modelli low poly curati.
// - spigoli smussati (veri, alla misura giusta) su assi, blocchi, pali e botti;
// - tinte dipinte sui vertici: spigoli chiari, facce in alto più luminose, base in ombra, e una
//   leggera differenza tra un pezzo e l'altro, così ogni materiale ha 3-4 toni;
// - un solo materiale con una texture a fasce (legno, pietra, intonaco, liscio) per tutto ciò che
//   è costruito: case, mobili, merce e monumenti finiscono in poche mesh, divise a riquadri.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { makeTex, valueNoise } from './pixel';

export type Fascia = 'legno' | 'pietra' | 'intonaco' | 'liscio';
const FASCE: Fascia[] = ['legno', 'pietra', 'intonaco', 'liscio'];

/** numero fisso tra 0 e 1 per una terna: gli stessi oggetti a ogni avvio */
export function caso(a: number, b: number, c = 0): number {
  let h = Math.imul(Math.round(a * 8) + 11, 374761393) ^ Math.imul(Math.round(b * 8) + 7, 668265263) ^ Math.imul(Math.round(c * 8) + 3, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ───────────────────────── texture e materiali ─────────────────────────

let fasce: THREE.Texture | null = null;
/** 256×256: quattro fasce alte 64 pixel che si ripetono in orizzontale (64 pixel per casella) */
function fasceTex(): THREE.Texture {
  if (fasce) return fasce;
  const N = 256, B = 64;
  fasce = makeTex(N, N, (px, rnd) => {
    const largo = valueNoise(rnd, 8), n = valueNoise(rnd, 32), f = valueNoise(rnd, 64);
    const v = new Float32Array(N * N);
    const nodi = Array.from({ length: 7 }, (_, i) => [i * 36 + rnd() * 20, 8 + rnd() * 48, 2 + rnd() * 1.6]);
    for (let y = 0; y < B; y++)
      for (let x = 0; x < N; x++) {
        // legno: fibre lunghe e sottili che si allargano attorno ai nodi
        let dn = 99, rn = 1;
        for (const [a, b, r] of nodi) {
          const dx = Math.abs(((x - a + N * 1.5) % N) - N / 2), d = Math.hypot(dx / 2.6, y - b);
          if (d < dn) (dn = d), (rn = r);
        }
        const g = Math.sin(y * 0.95 + (largo(x / 32, y / 8) - 0.5) * 9 + n(x / 8, y / 8) * 1.8 + (dn < 11 ? (11 - dn) * 0.55 : 0));
        let k = 0.93 + (g > 0.62 ? -0.085 : g < -0.7 ? 0.05 : 0) + (f(x / 4, y / 2) - 0.5) * 0.07 + (n(x / 8, y / 4) - 0.5) * 0.07;
        if (dn < rn) k *= dn < rn * 0.55 ? 0.62 : 0.78;
        v[y * N + x] = k;
        // pietra: grana fine a tre toni, butteri con l'orlo in luce
        k = 0.86 + Math.round(n(x / 8, y / 8) * 4) * 0.035 + (f(x / 4, y / 4) - 0.5) * 0.12 + (rnd() - 0.5) * 0.035;
        v[(B + y) * N + x] = k;
        // intonaco: passate larghe della cazzuola
        v[(2 * B + y) * N + x] = 0.93 + Math.round(n(x / 8, y / 4) * 4) * 0.018 + (f(x / 4, y / 4) - 0.5) * 0.04;
        // liscio: solo un velo di pennello
        v[(3 * B + y) * N + x] = 0.945 + (n(x / 8, y / 8) - 0.5) * 0.06 + (f(x / 4, y / 4) - 0.5) * 0.03;
      }
    const per = (b: number, x: number, y: number, k: number) => {
      if (y < 0 || y >= B) return;
      v[(b * B + Math.floor(y)) * N + (((Math.floor(x) % N) + N) % N)] *= k;
    };
    for (let i = 0; i < 190; i++) {
      const x = rnd() * N, y = rnd() * B, r = rnd() < 0.2 ? 1 : 0;
      for (let a = 0; a <= r; a++) for (let b = 0; b <= r; b++) per(1, x + a, y + b, 0.8);
      per(1, x, y + r + 1, 1.12);
      per(1, x + r, y + r + 1, 1.12);
    }
    const crepa = (b: number, q: number, k: number) => {
      let x = rnd() * N, y = rnd() * B, a = rnd() * 6.3;
      for (let i = 0; i < q; i++) {
        per(b, x, y, k);
        per(b, x, y + 1, 1.07);
        a += (rnd() - 0.5) * 1;
        x += Math.cos(a);
        y += Math.sin(a);
      }
    };
    for (let i = 0; i < 9; i++) crepa(1, 10 + rnd() * 16, 0.7);
    for (let i = 0; i < 4; i++) crepa(2, 8 + rnd() * 12, 0.85);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, v[y * N + x], y < B ? 0.03 : y >= 2 * B && y < 3 * B ? 0.015 : 0);
  }, 83);
  // da lontano si sfuma invece di luccicare
  fasce.generateMipmaps = true;
  fasce.minFilter = THREE.LinearMipmapLinearFilter;
  fasce.anisotropy = 4;
  fasce.wrapS = THREE.RepeatWrapping;
  fasce.repeat.set(8, 1);
  fasce.userData.shared = true;
  return fasce;
}

/**
 * Materiale di tutto ciò che è costruito: colori ai vertici per la texture a fasce. Niente
 * `flatShading`: ogni faccia ha già la sua normale, e sulle facce sottili non nascono righe chiare.
 */
export const fattoMat = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: fasceTex(), ...o });
export const metalloMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.65, emissive: '#3a2600', emissiveIntensity: 0.35, map: fasceTex() });
export const luceMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

// ───────────────────────── forme di base ─────────────────────────
// Tutte non indicizzate. L'attributo `tono` dice alla pittura che faccia è: 0 faccia, 1 spigolo smussato.

function chiudi(pos: number[], tono: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tono', new THREE.Float32BufferAttribute(tono, 1));
  g.computeVertexNormals();
  return g;
}

function quad(pos: number[], tono: number[], a: number[], b: number[], c: number[], d: number[], t: number) {
  pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 6; i++) tono.push(t);
}

/** Blocco con gli spigoli smussati alla misura vera (44 triangoli; i pezzi sottili restano scatole). */
export function blocco(w: number, h: number, d: number, b = Math.min(0.045, Math.min(w, h, d) * 0.2)): THREE.BufferGeometry {
  const X = w / 2, Y = h / 2, Z = d / 2;
  const pos: number[] = [];
  const tono: number[] = [];
  if (Math.min(w, h, d) < 0.085) b = 0;
  const S = [-1, 1];
  // sei facce
  const f = (ax: 0 | 1 | 2, s: number) => {
    const [u, v] = ax === 0 ? [1, 2] : ax === 1 ? [2, 0] : [0, 1];
    const H = [X, Y, Z];
    const p = (su: number, sv: number) => {
      const o = [0, 0, 0];
      o[ax] = s * H[ax];
      o[u] = su * (H[u] - b);
      o[v] = sv * (H[v] - b);
      return o;
    };
    if (s > 0) quad(pos, tono, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), 0);
    else quad(pos, tono, p(-1, -1), p(-1, 1), p(1, 1), p(1, -1), 0);
  };
  for (const ax of [0, 1, 2] as const) for (const s of S) f(ax, s);
  if (b > 0) {
    // dodici spigoli e otto angoli
    const H = [X, Y, Z];
    const orient = (a: number[], bb: number[], c: number[], dd: number[] | null) => {
      // verso l'esterno: normale concorde col centro della faccia
      const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const out = nx * (a[0] + c[0]) * (1 / X) + ny * (a[1] + c[1]) * (1 / Y) + nz * (a[2] + c[2]) * (1 / Z) > 0;
      if (dd) {
        if (out) quad(pos, tono, a, bb, c, dd, 1);
        else quad(pos, tono, a, dd, c, bb, 1);
      } else {
        pos.push(...a, ...(out ? bb : c), ...(out ? c : bb));
        tono.push(1, 1, 1);
      }
    };
    for (const ax of [0, 1, 2]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const su of S)
        for (const sv of S) {
          const p = (sa: number, k: 0 | 1) => {
            const o = [0, 0, 0];
            o[ax] = sa * (H[ax] - b);
            o[u] = su * (H[u] - (k ? b : 0));
            o[v] = sv * (H[v] - (k ? 0 : b));
            return o;
          };
          orient(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1));
        }
    }
    for (const sx of S) for (const sy of S) for (const sz of S) orient([sx * X, sy * (Y - b), sz * (Z - b)], [sx * (X - b), sy * Y, sz * (Z - b)], [sx * (X - b), sy * (Y - b), sz * Z], null);
  }
  return chiudi(pos, tono);
}

/**
 * Pezzo appoggiato a un muro: solo la faccia davanti (+z) con lo smusso e i quattro fianchi, 18
 * triangoli. Il dorso è dentro il muro e non si disegna.
 */
export function placca(w: number, h: number, d: number): THREE.BufferGeometry {
  const X = w / 2, Y = h / 2, Z = d / 2;
  const b = Math.min(w, h) < 0.07 ? 0 : Math.min(0.03, Math.min(w, h, d * 2) * 0.2);
  const pos: number[] = [];
  const tono: number[] = [];
  const F = [[-X + b, -Y + b, Z], [X - b, -Y + b, Z], [X - b, Y - b, Z], [-X + b, Y - b, Z]];
  const M = [[-X, -Y, Z - b], [X, -Y, Z - b], [X, Y, Z - b], [-X, Y, Z - b]];
  quad(pos, tono, F[0], F[1], F[2], F[3], 0);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    if (b) quad(pos, tono, M[i], M[j], F[j], F[i], 1);
    quad(pos, tono, [M[i][0], M[i][1], -Z], [M[j][0], M[j][1], -Z], M[j], M[i], 0);
  }
  return chiudi(pos, tono);
}

/** Solido di rotazione da un profilo [raggio, quota]; `tono` 1 sui tratti stretti (gli smussi). */
export function tornito(prof: [number, number][], seg = 8, sx = 1, sz = 1): THREE.BufferGeometry {
  const pos: number[] = [];
  const tono: number[] = [];
  const a0 = Math.PI / seg;
  const p = (r: number, y: number, i: number) => {
    const a = a0 + (i / seg) * Math.PI * 2;
    return [Math.sin(a) * r * sx, y, Math.cos(a) * r * sz];
  };
  for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k];
    const [r1, y1] = prof[k + 1];
    const L = Math.hypot(r1 - r0, y1 - y0);
    const t = L < 0.075 && r0 > 0.04 && r1 > 0.04 ? 1 : 0;
    for (let i = 0; i < seg; i++) {
      const a = p(r0, y0, i), b = p(r0, y0, i + 1), c = p(r1, y1, i + 1), d = p(r1, y1, i);
      if (r0 < 1e-5) {
        pos.push(...a, ...c, ...d);
        tono.push(t, t, t);
      } else if (r1 < 1e-5) {
        pos.push(...a, ...b, ...c);
        tono.push(t, t, t);
      } else quad(pos, tono, a, b, c, d, t);
    }
  }
  return chiudi(pos, tono);
}

/** Cilindro (ellittico) con i bordi smussati. */
export function rullo(rx: number, rz: number, h: number, seg = 8): THREE.BufferGeometry {
  const m = Math.min(rx, rz, h / 2);
  const b = m < 0.05 ? 0 : Math.min(0.035, m * 0.22);
  const k = Math.max(rx, rz);
  const H = h / 2;
  const pr: [number, number][] = b ? [[0, -H], [k - b, -H], [k, -H + b], [k, H - b], [k - b, H], [0, H]] : [[0, -H], [k, -H], [k, H], [0, H]];
  return tornito(pr, seg, rx / k, rz / k);
}

/** Tubo rastremato che segue dei punti: rami, radici, gambi. `r` è il raggio a ogni punto. */
export function ramo(pts: [number, number, number][], r: number[], seg = 5): THREE.BufferGeometry {
  const pos: number[] = [];
  const tono: number[] = [];
  const P = pts.map((p) => new THREE.Vector3(...p));
  const rings: number[][][] = [];
  const up = new THREE.Vector3();
  const s = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3();
  s.set(1, 0, 0);
  P.forEach((p, i) => {
    d.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
    up.set(0.13, 0.05, 1).addScaledVector(d, -up.dot(d)).normalize();
    s.crossVectors(up, d).normalize();
    t.crossVectors(d, s);
    const ring: number[][] = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      ring.push([p.x + (s.x * Math.cos(a) + t.x * Math.sin(a)) * r[i], p.y + (s.y * Math.cos(a) + t.y * Math.sin(a)) * r[i], p.z + (s.z * Math.cos(a) + t.z * Math.sin(a)) * r[i]]);
    }
    rings.push(ring);
  });
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < seg; k++) quad(pos, tono, rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k], 0);
  // la punta
  const last = rings[rings.length - 1];
  const e = P[P.length - 1];
  for (let k = 0; k < seg; k++) {
    pos.push(...last[k], ...last[(k + 1) % seg], e.x, e.y, e.z);
    tono.push(0, 0, 0);
  }
  return chiudi(pos, tono);
}

/** Masso sfaccettato: guscio convesso di punti irregolari, mai una sfera. */
export function masso(seed: number, rx: number, ry: number, rz: number, n = 15): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996 + caso(seed, i, 1) * 0.9;
    const k = 0.78 + caso(seed, i, 2) * 0.34;
    pts.push(new THREE.Vector3(Math.cos(a) * r * rx * k, y * ry * (0.86 + caso(seed, i, 3) * 0.2), Math.sin(a) * r * rz * k));
  }
  const g = new ConvexGeometry(pts);
  const N = g.getAttribute('position').count;
  g.setAttribute('tono', new THREE.Float32BufferAttribute(new Float32Array(N), 1));
  return g;
}

/** Cristallo: prisma a sei facce che si stringe, con la punta storta. */
export function cristallo(r: number, h: number, seed = 0, seg = 6): THREE.BufferGeometry {
  const g = tornito([[0, 0], [r * 0.82, 0], [r, h * 0.62], [r * 0.12, h]], seg);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.9) p.setX(i, p.getX(i) + r * (caso(seed, 1) - 0.5) * 0.9);
  g.computeVertexNormals();
  return g;
}

/** Toglie i triangoli di un pezzo che stanno dentro gli altri ellissoidi della chioma: non si vedono. */
export interface Lobo { x: number; y: number; z: number; r: number; ry?: number }
export function lobi(L: Lobo[], seed: number, detail = 1, rough = 0.16): THREE.BufferGeometry {
  const pos: number[] = [];
  const inside = (x: number, y: number, z: number, skip: number) =>
    L.some((o, i) => i !== skip && ((x - o.x) / o.r) ** 2 + ((y - o.y) / (o.r * (o.ry ?? 0.85))) ** 2 + ((z - o.z) / o.r) ** 2 < 0.72);
  L.forEach((o, li) => {
    // il grappolo di mezzo ha più facce; quelli attorno ne hanno meno (il profilo lo rompono i ciuffi)
    const g = new THREE.IcosahedronGeometry(1, li === 0 || o.r > 0.38 ? detail : 0);
    const p = g.getAttribute('position');
    const V: number[][] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + (caso(x * 3 + seed, y * 3 + li, z * 3) - 0.5) * 2 * rough;
      // la pancia è più piatta: la chioma poggia sull'ombra, non è una palla
      const yy = y < -0.25 ? -0.25 + (y + 0.25) * 0.55 : y;
      V.push([o.x + x * k * o.r, o.y + yy * k * o.r * (o.ry ?? 0.85), o.z + z * k * o.r]);
    }
    for (let i = 0; i < V.length; i += 3) {
      const a = V[i], b = V[i + 1], c = V[i + 2];
      if ([a, b, c].every((q) => inside(q[0], q[1], q[2], li))) continue;
      // il fondo non si vede mai (la camera guarda dall'alto): via anche quello
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (ny < -0.62 * Math.hypot(nx, ny, nz)) continue;
      pos.push(...a, ...b, ...c);
    }
  });
  return chiudi(pos, new Array(pos.length / 3).fill(0));
}

// ───────────────────────── pittura e coordinate ─────────────────────────

export interface Pittura {
  /** moltiplicatore del colore in basso e in alto (dentro l'altezza del pezzo) */
  giu?: number;
  su?: number;
  /** schiarita degli spigoli smussati */
  bordo?: number;
  /** differenza a caso tra una faccia e l'altra */
  grana?: number;
  /** tinta della base (muschio, terra) mescolata in basso */
  base?: string;
  /** fino a che frazione dell'altezza arriva la tinta di base */
  baseK?: number;
  /** quanto la cima vira al giallo (luce che passa tra le foglie) */
  caldo?: number;
}

const _c = new THREE.Color();
const _b = new THREE.Color();

/** Dà a una geometria non indicizzata il colore ai vertici: base in ombra, cima e spigoli in luce. */
export function dipingi(g: THREE.BufferGeometry, color: string, o: Pittura = {}, k = 1): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const nm = g.getAttribute('normal');
  const tn = g.getAttribute('tono');
  g.computeBoundingBox();
  const y0 = g.boundingBox!.min.y;
  const H = Math.max(1e-4, g.boundingBox!.max.y - y0);
  const giu = o.giu ?? 0.8, su = o.su ?? 1.1, bordo = o.bordo ?? 1.22, grana = o.grana ?? 0.07;
  _c.set(color).multiplyScalar(k);
  if (o.base) _b.set(o.base).multiplyScalar(k);
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const r = 1 + (caso(cx * 5, cy * 5, cz * 5) - 0.5) * 2 * grana;
    for (let j = 0; j < 3; j++) {
      const t = (p.getY(i + j) - y0) / H;
      let m = (giu + (su - giu) * t) * r;
      const ny = nm.getY(i + j);
      m *= 1 + ny * 0.07;
      if (tn && tn.getX(i + j) > 0.5) m *= ny < -0.3 ? 0.85 : bordo;
      const mix = o.base ? Math.max(0, 1 - t / (o.baseK ?? 0.4)) : 0;
      const q = (i + j) * 3;
      const w = (o.caldo ?? 0) * t;
      col[q] = (_c.r + (_b.r - _c.r) * mix) * m * (1 + w);
      col[q + 1] = (_c.g + (_b.g - _c.g) * mix) * m;
      col[q + 2] = (_c.b + (_b.b - _c.b) * mix) * m * (1 - w * 0.5);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Coordinate di texture a proiezione: `rip` ripetizioni per casella, uguali su ogni faccia. */
export function proietta(g: THREE.BufferGeometry, rip = 0.8): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    [a, b, c].forEach((q, j) => {
      const u = ay > ax && ay > az ? q.x : ax > az ? q.z : q.x;
      const v = ay > ax && ay > az ? q.z : q.y;
      uv[(i + j) * 2] = u * rip;
      uv[(i + j) * 2 + 1] = v * rip;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Coordinate nella texture a fasce: la venatura corre lungo il lato più lungo della faccia. */
export function fascia(g: THREE.BufferGeometry, f: Fascia) {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  g.computeBoundingBox();
  const mn = g.boundingBox!.min;
  const S = [g.boundingBox!.max.x - mn.x, g.boundingBox!.max.y - mn.y, g.boundingBox!.max.z - mn.z];
  const m = [mn.x, mn.y, mn.z];
  const nm = g.getAttribute('normal');
  const off = caso(S[0] * 31, S[1] * 17, S[2] * 13);
  const v0 = FASCE.indexOf(f) * 0.25;
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(nm.getX(i)), ny = Math.abs(nm.getY(i)), nz = Math.abs(nm.getZ(i));
    let [u, v] = nx > ny && nx > nz ? [2, 1] : ny > nz ? [0, 2] : [0, 1];
    if (S[v] > S[u]) [u, v] = [v, u];
    const vs = Math.max(1, S[v]);
    for (let j = 0; j < 3; j++) {
      const q = [p.getX(i + j), p.getY(i + j), p.getZ(i + j)];
      uv[(i + j) * 2] = (q[u] - m[u]) * 0.25 + off;
      uv[(i + j) * 2 + 1] = 1 - (v0 + 0.004 + 0.242 * Math.min(1, Math.max(0, (q[v] - m[v]) / vs)));
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ───────────────────────── cantiere ─────────────────────────

export interface Posa {
  /** false = decorazione a filo di muro o minuta: si vede ma non entra nel giro delle ombre */
  ombra?: boolean;
  rx?: number; ry?: number; rz?: number; k?: number; f?: Fascia; p?: Pittura; ord?: THREE.EulerOrder }

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Raccoglie pezzi dipinti e li fonde in una mesh (o in una per riquadro del mondo). */
export class Forme {
  parts: THREE.BufferGeometry[] = [];
  constructor(private luce = false) {}
  /** aggiunge un pezzo già in misura vera, girato e spostato */
  pezzo(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: Posa = {}): this {
    let q = g.index ? g.toNonIndexed() : g;
    if (q === g) q = g.clone();
    if (!q.getAttribute('normal')) q.computeVertexNormals();
    if (!this.luce) fascia(q, o.f ?? 'liscio');
    else q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 2), 2));
    _e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, o.ord ?? 'XYZ');
    _q.setFromEuler(_e);
    q.applyMatrix4(_m.compose(_p.set(x, y, z), _q, _s.set(1, 1, 1)));
    // la pittura si fa a pezzo già girato: la luce viene sempre dall'alto
    const kk = (o.k ?? 1) * (this.luce ? 1 : 0.96 + caso(x * 3, z * 3, y * 3) * 0.1);
    dipingi(q, color, this.luce ? { giu: 1, su: 1, bordo: 1, grana: 0 } : o.p, kk);
    if (this.luce) this.piatto(q, color, o.k ?? 1);
    q.deleteAttribute('tono');
    for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) q.deleteAttribute(n);
    q.computeBoundingBox();
    const bb = q.boundingBox!;
    const diag = Math.hypot(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
    q.userData.ombra = o.ombra ?? diag > 0.42;
    this.parts.push(q);
    return this;
  }
  private piatto(q: THREE.BufferGeometry, color: string, k: number) {
    const c = q.getAttribute('color') as THREE.BufferAttribute;
    _c.set(color).multiplyScalar(k);
    for (let i = 0; i < c.count; i++) c.setXYZ(i, _c.r, _c.g, _c.b);
  }
  asse(w: number, h: number, d: number, x: number, y: number, z: number, color: string, o: Posa = {}) {
    return this.pezzo(blocco(w, h, d), x, y, z, color, { f: 'legno', ...o });
  }
  sasso(w: number, h: number, d: number, x: number, y: number, z: number, color: string, o: Posa = {}) {
    return this.pezzo(blocco(w, h, d), x, y, z, color, { f: 'pietra', ...o });
  }
  get empty() {
    return !this.parts.length;
  }
  /** svuota e fonde in una geometria compatta */
  fondi(parts = this.parts): THREE.BufferGeometry | null {
    if (!parts.length) return null;
    // prima i pezzi che fanno ombra, poi le decorazioni: nel giro delle ombre si disegna solo la testa
    const si = parts.filter((p) => p.userData.ombra !== false), no = parts.filter((p) => p.userData.ombra === false);
    const g = mergeGeometries([...si, ...no], false)!;
    g.userData = { ombraN: si.reduce((n, p) => n + p.getAttribute('position').count, 0) };
    for (const p of parts) p.dispose();
    compatta(g, this.luce);
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat: THREE.Material): THREE.Mesh | null {
    const g = this.fondi();
    this.parts = [];
    if (!g) return null;
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = !this.luce;
    ombraCorta(m);
    return m;
  }
  /** una mesh per riquadro di `lato` caselle: fuori dallo schermo non si disegna */
  riquadri(mat: THREE.Material, lato = 24): THREE.Mesh[] {
    const cells = new Map<string, THREE.BufferGeometry[]>();
    for (const p of this.parts) {
      p.computeBoundingBox();
      const b = p.boundingBox!;
      const key = Math.floor((b.min.x + b.max.x) / 2 / lato) + ',' + Math.floor((b.min.z + b.max.z) / 2 / lato);
      const l = cells.get(key);
      if (l) l.push(p);
      else cells.set(key, [p]);
    }
    this.parts = [];
    const out: THREE.Mesh[] = [];
    for (const l of cells.values()) {
      const m = new THREE.Mesh(this.fondi(l)!, mat);
      m.castShadow = m.receiveShadow = !this.luce;
      ombraCorta(m);
      out.push(m);
    }
    return out;
  }
}

/** Un triangolo solo di una geometria (stessi attributi): per compilare lo shader basta quello. */
export function assaggio(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const q = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a);
  if (g.index) q.setIndex(g.index);
  q.setDrawRange(0, 3);
  return q;
}

/** Nel giro delle ombre disegna solo i pezzi grossi (in testa alla geometria): stessa ombra, meno triangoli. */
export function ombraCorta(m: THREE.Mesh) {
  const g = m.geometry;
  const n = g.userData.ombraN as number | undefined;
  if (n === undefined || n === g.getAttribute('position').count) return; // (contato prima di `stringi`)
  if (!n) {
    m.castShadow = false;
    return;
  }
  m.onBeforeShadow = () => g.setDrawRange(0, n);
  m.onAfterShadow = () => g.setDrawRange(0, Infinity);
}

const RIP_U = 8;
/** Normali a 8 bit, colori e coordinate a 16: 26 byte per vertice invece di 44, stessa resa. */
export function compatta(g: THREE.BufferGeometry, luce = false) {
  const nm = g.getAttribute('normal') as THREE.BufferAttribute;
  const a = new Int8Array(nm.count * 4);
  const na = nm.array as Float32Array;
  for (let i = 0, o = 0, p = 0, n = nm.count; i < n; i++, o += 3, p += 4) {
    a[p] = Math.round(na[o] * 127);
    a[p + 1] = Math.round(na[o + 1] * 127);
    a[p + 2] = Math.round(na[o + 2] * 127);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true));
  if (luce) return;
  // la u si divide per RIP_U (la texture si ripete altrettante volte): così sta tra 0 e 1
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const u = new Uint16Array(uv.count * 2);
  const ua = uv.array as Float32Array;
  for (let i = 0; i < u.length; i += 2) {
    u[i] = Math.round(Math.min(1, ua[i] / RIP_U) * 65535);
    u[i + 1] = Math.round(ua[i + 1] * 65535);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true));
  const c = g.getAttribute('color') as THREE.BufferAttribute;
  const b = new Uint16Array(c.count * 3);
  const ca = c.array as Float32Array;
  for (let i = 0; i < b.length; i++) b[i] = Math.min(65535, Math.round(ca[i] * 65535));
  g.setAttribute('color', new THREE.BufferAttribute(b, 3, true));
}

/**
 * Dimezza la memoria delle grandi mesh ferme del mondo: i due triangoli di ogni faccia condividono
 * i vertici (indice a 16 bit) e le posizioni diventano interi a 16 bit attorno al centro della mesh
 * (passo di mezzo millimetro). La forma a schermo è la stessa; la scheda grafica trasforma un terzo
 * di vertici in meno. Solo per mesh in coordinate del mondo, che nessuno sposta o gira più.
 */
export function stringi(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    const g = m.geometry;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.children.length || g.index || g.userData.stretta) return;
    if (m.position.lengthSq() || m.rotation.x || m.rotation.y || m.rotation.z || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1) return;
    const names = Object.keys(g.attributes);
    const P = g.getAttribute('position') as THREE.BufferAttribute;
    const n = P.count;
    if (n < 300 || n % 3 || !(P.array instanceof Float32Array) || !names.every((k) => (g.getAttribute(k) as THREE.BufferAttribute).isBufferAttribute)) return;
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3()), d = g.boundingBox!.getSize(new THREE.Vector3());
    if (Math.hypot(c.x, c.z) < 20) return;
    const A = names.map((k) => g.getAttribute(k) as THREE.BufferAttribute);
    // la grana dà ai due triangoli di una faccia toni appena diversi: si tiene quello del primo
    const T = names.map((k, i) => (k === 'color' ? (A[i].array instanceof Uint16Array ? 7000 : 0.1) : 0));
    const pv = P.array as Float32Array;
    const uguali = (a: number, b: number) => {
      // quasi sempre decide la posizione: si guarda per prima
      if (pv[a * 3] !== pv[b * 3] || pv[a * 3 + 1] !== pv[b * 3 + 1] || pv[a * 3 + 2] !== pv[b * 3 + 2]) return false;
      for (let k = 0; k < A.length; k++) {
        const v = A[k].array, z = A[k].itemSize, tol = T[k];
        for (let j = 0; j < z; j++) if (Math.abs(v[a * z + j] - v[b * z + j]) > tol) return false;
      }
      return true;
    };
    const tieni = new Uint32Array(n);
    const idx = new Uint32Array(n);
    let nv = 0;
    const nuovo = (i: number) => ((tieni[nv] = i), (idx[i] = nv++));
    for (let i = 0; i < n; ) {
      for (let j = 0; j < 3; j++) nuovo(i + j);
      // facce a quattro lati: a b c, a c d
      if (i + 5 < n && uguali(i, i + 3) && uguali(i + 2, i + 4)) {
        idx[i + 3] = idx[i];
        idx[i + 4] = idx[i + 2];
        nuovo(i + 5);
        i += 6;
      } else i += 3;
    }
    const s = Math.max(d.x, d.y, d.z) / 2 || 1;
    names.forEach((k, a) => {
      const q = A[a], z = q.itemSize;
      if (k === 'position') {
        const out = new Int16Array(nv * 4), K = 32767 / s, cx = c.x, cy = c.y, cz = c.z;
        for (let i = 0; i < nv; i++) {
          const o = tieni[i] * 3;
          out[i * 4] = Math.round((pv[o] - cx) * K);
          out[i * 4 + 1] = Math.round((pv[o + 1] - cy) * K);
          out[i * 4 + 2] = Math.round((pv[o + 2] - cz) * K);
        }
        g.setAttribute(k, new THREE.BufferAttribute(out, 4, true));
      } else {
        const out = new (q.array.constructor as Uint16ArrayConstructor)(nv * z);
        const v = q.array;
        for (let i = 0; i < nv; i++) {
          const o = tieni[i] * z, p = i * z;
          out[p] = v[o];
          out[p + 1] = v[o + 1];
          if (z > 2) out[p + 2] = v[o + 2];
        }
        g.setAttribute(k, new THREE.BufferAttribute(out, z, q.normalized));
      }
    });
    g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(idx) : idx, 1));
    g.userData.stretta = true;
    g.boundingBox = null;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), d.length() / 2 / s);
    m.position.copy(c);
    m.scale.setScalar(s);
    m.updateMatrix();
  });
}

/** Fonde pezzi già dipinti in una geometria per le istanze (il colore dei vertici fa da ombra). */
export function unisci(parts: THREE.BufferGeometry[], rip = 0.8): THREE.BufferGeometry {
  const P = parts.map((p) => {
    const q = p.index ? p.toNonIndexed() : p;
    if (!q.getAttribute('uv')) proietta(q, rip);
    for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) q.deleteAttribute(n);
    return q;
  });
  return mergeGeometries(P, false)!;
}

// ───────────────────────── rifinitura di modelli già montati ─────────────────────────

const _hsl = { h: 0, s: 0, l: 0 };
/** che materiale è, dal colore: i bruni sono legno, i grigi pietra, il resto tinta unita */
export function fasciaDi(color: string): Fascia {
  _c.set(color).getHSL(_hsl);
  if (_hsl.l > 0.66) return 'liscio';
  if (_hsl.s < 0.22) return 'pietra';
  if (_hsl.h > 0.03 && _hsl.h < 0.13 && _hsl.s < 0.62 && _hsl.l < 0.55) return 'legno';
  return 'liscio';
}

/** La stessa forma con gli spigoli smussati alla misura vera (scatole e cilindri pieni). */
function smussa(g: THREE.BufferGeometry, s: THREE.Vector3, morbido?: number): THREE.BufferGeometry {
  const P = (g as THREE.BoxGeometry).parameters as unknown as Record<string, number> | undefined;
  if (g.type === 'BoxGeometry' && P) return morbido ? blocco(P.width * s.x, P.height * s.y, P.depth * s.z, morbido) : blocco(P.width * s.x, P.height * s.y, P.depth * s.z);
  if (g.type === 'CylinderGeometry' && P && !(P.openEnded as unknown as boolean) && P.thetaLength > 6.28) {
    const h = P.height, t = P.radiusTop, b = P.radiusBottom;
    const c = Math.min(0.03, Math.max(t, b) * 0.2, h * 0.25);
    const seg = P.radialSegments;
    const pr: [number, number][] = [[0, -h / 2]];
    if (b > 0.05) pr.push([b - c, -h / 2], [b, -h / 2 + c]);
    else if (b > 0) pr.push([b, -h / 2]);
    if (t > 0.05) pr.push([t, h / 2 - c], [t - c, h / 2]);
    else if (t > 0) pr.push([t, h / 2]);
    pr.push([0, h / 2]);
    return tornito(pr, seg).rotateY(-Math.PI / seg).scale(s.x, s.y, s.z);
  }
  const q = g.index ? g.toNonIndexed() : g.clone();
  q.scale(s.x, s.y, s.z);
  if (!g.getAttribute('tono')) q.computeVertexNormals();
  return q;
}

let condivisi: { solido: THREE.Material; metallo: THREE.Material } | null = null;
/** I due materiali di mobili e oggetti: gli stessi programmi del mondo costruito. */
export function condivisiMat() {
  if (!condivisi) {
    condivisi = { solido: fattoMat(), metallo: fattoMat({ roughness: 0.4, metalness: 0.55 }) };
    for (const m of [condivisi.solido, condivisi.metallo]) m.userData.steady = m.userData.shared = true;
  }
  return condivisi;
}

/**
 * Rifinisce un modello fatto di tante mesh: smussa, dipinge luce e ombra e fonde le parti ferme in
 * una o due mesh. `vivi` sono le parti che il gioco muove o accende: restano com'erano, e ciò che
 * sta dentro un gruppo vivo (il coperchio del baule) si fonde per conto suo e lo segue.
 */
export function rifinisci(root: THREE.Object3D, vivi: Set<THREE.Object3D>) {
  const ancore: THREE.Object3D[] = [root];
  const M = new THREE.Matrix4();
  const s = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  root.traverse((o) => {
    if (o !== root && vivi.has(o)) ancore.push(o);
  });
  for (const a of ancore) {
    const solidi = new Forme(), metalli = new Forme();
    const mappati = new Map<THREE.Material, { m: THREE.Mesh; mx: THREE.Matrix4 }[]>();
    const via: THREE.Mesh[] = [];
    const visita = (o: THREE.Object3D, mx: THREE.Matrix4) => {
      for (const c of [...o.children]) {
        if (vivi.has(c)) continue;
        c.updateMatrix();
        const w = mx.clone().multiply(c.matrix);
        const me = c as THREE.Mesh;
        const mt = me.material as THREE.MeshStandardMaterial;
        const std = me.isMesh && !(me as unknown as THREE.InstancedMesh).isInstancedMesh && mt.isMeshStandardMaterial && !mt.transparent && mt.side === THREE.FrontSide;
        const pietra = std && (mt.map?.userData.pietra as string | undefined);
        if (std && (!mt.map || pietra) && mt.emissive.getHex() === 0 && !me.children.length) {
          w.decompose(p, q, s);
          e.setFromQuaternion(q);
          let col = '#' + mt.color.getHexString();
          if (pietra) col = '#' + _c.set(pietra).multiply(mt.color).getHexString();
          const metal = mt.metalness > 0.3;
          (metal ? metalli : solidi).pezzo(smussa(me.geometry, s, me.userData.morbido), p.x, p.y, p.z, col, { rx: e.x, ry: e.y, rz: e.z, f: metal ? 'liscio' : fasciaDi(col) });
          via.push(me);
        } else if (std && !me.children.length) {
          // con texture o luce proprie: restano col loro materiale, ma in una mesh sola
          const l = mappati.get(mt);
          if (l) l.push({ m: me, mx: w });
          else mappati.set(mt, [{ m: me, mx: w }]);
        } else visita(c, w);
      }
    };
    visita(a, M.identity());
    for (const [mt, l] of mappati) {
      if (l.length < 2) continue;
      const gs = l.map(({ m, mx }) => {
        const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(mx);
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        return g;
      });
      const me = new THREE.Mesh(mergeGeometries(gs, false)!, mt);
      me.castShadow = me.receiveShadow = true;
      a.add(me);
      for (const g of gs) g.dispose();
      for (const { m } of l) via.push(m);
    }
    for (const m of via) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    const C = condivisiMat();
    for (const [f, mt] of [[solidi, C.solido], [metalli, C.metallo]] as const) {
      const me = f.mesh(mt);
      if (me) a.add(me);
    }
  }
}

/** Come `rifinisci`, ma per una mesh sola che deve restare tale (i cocci di un vaso). */
export function rifinisciPezzo(m: THREE.Mesh) {
  const mt = m.material as THREE.MeshStandardMaterial;
  if (!mt.isMeshStandardMaterial || mt.map) return;
  const f = new Forme();
  const c = '#' + mt.color.getHexString();
  f.pezzo(smussa(m.geometry, new THREE.Vector3(1, 1, 1)), 0, 0, 0, c, { f: fasciaDi(c) });
  m.geometry.dispose();
  m.geometry = f.fondi()!;
  m.material = condivisiMat().solido;
}

// ───────────────────────── forme con le coordinate di texture intere ─────────────────────────

/** Scatola smussata con la texture intera su ogni faccia (muri, lastre e cimase a istanze). */
export function scatolaUV(w: number, h: number, d: number, b: number): THREE.BufferGeometry {
  const g = blocco(w, h, d, b);
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j) / w + 0.5, y = p.getY(j) / h + 0.5, z = p.getZ(j) / d + 0.5;
      const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx > nz ? [z, y] : [x, y];
      uv[j * 2] = u;
      uv[j * 2 + 1] = v;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.deleteAttribute('tono');
  return g;
}

/** Solido tornito con la texture avvolta attorno. */
export function cilindroUV(prof: [number, number][], seg: number): THREE.BufferGeometry {
  const g = tornito(prof, seg);
  const p = g.getAttribute('position');
  const ys = prof.map((q) => q[1]);
  const y0 = Math.min(...ys), H = Math.max(...ys) - y0;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const u = [0, 1, 2].map((j) => Math.atan2(p.getX(i + j), p.getZ(i + j)) / (Math.PI * 2) + 0.5);
    // la fetta a cavallo della giunta non torna indietro per tutto il giro
    const m = Math.max(...u);
    for (let j = 0; j < 3; j++) {
      uv[(i + j) * 2] = m - u[j] > 0.5 ? u[j] + 1 : u[j];
      uv[(i + j) * 2 + 1] = (p.getY(i + j) - y0) / H;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.deleteAttribute('tono');
  return g;
}

/** Colonna di cripta: plinto a toro, fusto che si stringe, collarino e capitello svasato. */
export function colonnaUV(h = 1.9, k = 1): THREE.BufferGeometry {
  const H = h / 2;
  return cilindroUV([[0.46 * k, -H], [0.47 * k, -H + 0.12], [0.4 * k, -H + 0.2], [0.35 * k, -H + 0.26], [0.29 * k, H - 0.34], [0.34 * k, H - 0.3], [0.31 * k, H - 0.25], [0.44 * k, H - 0.08], [0.45 * k, H], [0, H]], 10);
}
