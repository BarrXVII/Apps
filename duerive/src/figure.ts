// I personaggi e le costruzioni, fatti a pezzi in codice. Ogni figura diventa una sola
// geometria con le sue ossa, così in campo costa un disegno solo.
import * as THREE from 'three';
import { granaVera, snellisci } from './snello';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { IdFigura } from './carte';
import type { Lato } from './sim';
import { Creta } from './scultura';
import { PERSONE } from './persone';
import { CREATURE } from './creature';
import { MAT, materiale, passoMat, type Mat, type Uni } from './tessuti';

export const SQUADRA = [
  { chiaro: '#38c6d9', base: '#128fb0', scuro: '#0b5f80' },
  { chiaro: '#ff8a5c', base: '#e04a38', scuro: '#98253a' },
] as const;
export const INCHIOSTRO = '#221633';

export type Osso = 'anca' | 'busto' | 'testa' | 'braccioS' | 'manoS' | 'braccioD' | 'manoD' | 'gambaS' | 'gambaD' | 'gambaS2' | 'gambaD2' | 'polsoS' | 'polsoD' | 'piedeS' | 'piedeD' | 'extra' | 'extra2' | 'albero1' | 'albero2' | 'prua' | 'poppa';
interface T { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; s?: number; piatto?: boolean; specchio?: boolean; mir?: boolean; mat?: Mat; /** niente ombra dai vicini */ netto?: boolean }

export const sfera = (r: number, n = 14) => { const k = Math.max(8, Math.round(Math.min(n, r < 0.09 ? 8 : r < 0.16 ? 10 : r < 0.3 ? 13 : 20))); return new THREE.SphereGeometry(r, k, Math.max(6, Math.round(k * 0.7))); };
export const box = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, Math.min(w, h, d) > 0.16 ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cil = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n, 1);
export const caps = (r: number, h: number, n = 10) => new THREE.CapsuleGeometry(r, h, 3, n);
export const toro = (r: number, t: number, n = 18, arco = Math.PI * 2) => new THREE.TorusGeometry(r, t, 7, n, arco);
export const giro = (p: number[][], n = 18) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const tubo = (p: number[][], r: number, n = 12, l = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => new THREE.Vector3(x, y, z))), n, r, l);
/** superficie qualsiasi: f(u, v) con u e v da 0 a 1 */
export const pelle = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => {
  const p: number[] = [], ix: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
/** la stessa superficie vista anche da dietro */
export const doppia = (g0: THREE.BufferGeometry, sp = 0.03) => {
  const g = g0.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, P: number[] = [], Q: number[] = [];
  for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + n.getX(i) * sp, p.getY(i) + n.getY(i) * sp, p.getZ(i) + n.getZ(i) * sp); Q.push(n.getX(i), n.getY(i), n.getZ(i)); }
  for (let i = 0; i < p.count; i += 3) for (const j of [0, 2, 1]) { P.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); Q.push(-n.getX(i + j), -n.getY(i + j), -n.getZ(i + j)); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); return o;
};
/** roccia: sfera grezza coi vertici spostati */
export const sasso = (r: number, seme = 1, det = 1) => {
  const g = new THREE.IcosahedronGeometry(r, det + 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    // facce scalpellate: ogni punto si ferma sul primo dei piani che lo tagliano
    let k = 1; for (let j = 0; j < 11; j++) { const a = seme * 1.7 + j * 2.4, h = 1 - (2 * j + 1) / 11, q = Math.sqrt(1 - h * h), d = x * Math.cos(a) * q + y * h + z * Math.sin(a) * q, l = 0.8 + 0.12 * Math.sin(seme * 3 + j * 5); if (d > l) k = Math.min(k, l / d); }
    p.setXYZ(i, x * r * k, y * r * k, z * r * k);
  }
  g.computeVertexNormals();
  return g;
};
/** masso squadrato e liscio, con gli spigoli tondi: la pietra dei personaggi */
export const masso = (r: number, seme = 1, lati = 4.2) => {
  const g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position, n = g.attributes.normal, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(seme * 2.1) * 0.3, seme * 1.3, Math.cos(seme * 3.7) * 0.28)), q1 = q.clone().invert(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize().applyQuaternion(q); const [x, y, z] = v.toArray(), k = Math.pow(Math.abs(x) ** lati + Math.abs(y) ** lati + Math.abs(z) ** lati, -1 / lati) * 0.88 * r, d = (a: number) => Math.sign(a) * Math.abs(a) ** (lati - 1); w.set(d(x), d(y), d(z)).normalize().applyQuaternion(q1); v.multiplyScalar(k).applyQuaternion(q1); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, w.x, w.y, w.z); }
  return g;
};
/** lamina sagomata: spade, ali, foglie, mantelli */
export const lama = (p: number[][], sp: number, smusso = 0.02) => {
  const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: sp, bevelEnabled: smusso > 0, bevelThickness: smusso, bevelSize: smusso, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -sp / 2);
  return g;
};

/** di che materiale è un colore, se nessuno lo dice */
const DI: Record<string, Mat> = {};
const tinta = (m: Mat, ...c: string[]) => { for (const x of c) DI[x] = m; };

interface Pezzo { inv: THREE.Matrix4; c: THREE.Vector3; h: THREE.Vector3; mondo: THREE.Vector3; r: number; da: number; a: number; netto: boolean; pelle: boolean }
export class Fig {
  crete: Creta[] = [];
  /** nome per ritrovare le superfici già scolpite; grana: più alta, meno triangoli */
  constructor(public nome = '', public grana = 1) {}
  ossa: { nome: Osso; padre: number; p: THREE.Vector3 }[] = [];
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private oss: number[] = []; private pes: number[] = []; private pez: number[] = []; private pezzi: Pezzo[] = [];
  osso(nome: Osso, x: number, y: number, z: number, padre?: Osso) { this.ossa.push({ nome, padre: padre ? this.ossa.findIndex((o) => o.nome === padre) : -1, p: new THREE.Vector3(x, y, z) }); return this; }
  /** aggiunge un pezzo; luce > 0 = si accende da solo (occhi, rune, braci) */
  p(osso: Osso, g0: THREE.BufferGeometry, colore: string, t: T = {}, luce = 0): this {
    const s = t.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(t.x ?? 0, t.y ?? 0, t.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0, 'YXZ')), new THREE.Vector3((t.sx ?? 1) * s, (t.sy ?? 1) * s, (t.sz ?? 1) * s));
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (t.piatto) g.computeVertexNormals();
    // la vena segue il lato lungo del pezzo; ogni triangolo si proietta sul lato che guarda
    g.computeBoundingBox(); const bb = g.boundingBox!, dim = bb.getSize(new THREE.Vector3()), lungo = dim.x >= dim.y && dim.x >= dim.z ? 0 : dim.y >= dim.z ? 1 : 2;
    const mat = t.mat ?? DI[colore] ?? 'liscio', passo = passoMat(mat), l = g.attributes.position, nl = g.attributes.normal, uv: number[] = [], sp = this.pezzi.length * 0.377;
    for (let i = 0; i < l.count; i += 3) {
      const n = [0, 1, 2].map((k) => Math.abs(nl.getComponent(i, k) + nl.getComponent(i + 1, k) + nl.getComponent(i + 2, k))), N = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2;
      const U = lungo !== N ? lungo : (N + 1) % 3, V = 3 - N - U;
      for (let j = 0; j < 3; j++) uv.push(l.getComponent(i + j, U) * passo * s + sp, l.getComponent(i + j, V) * passo * s + sp * 1.7);
    }
    g.applyMatrix4(m);
    if (t.mir) {
      // allo specchio: x cambia segno e i triangoli si girano, così restano rivolti in fuori
      for (const a of [g.attributes.position, g.attributes.normal] as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) {
        const v = [0, 2, 1].map((j) => [-a.getX(i + j), a.getY(i + j), a.getZ(i + j)]);
        v.forEach((w, j) => a.setXYZ(i + j, w[0], w[1], w[2]));
      }
      for (let i = 0; i < uv.length; i += 6) { const [a, b] = [uv[i + 2], uv[i + 3]]; uv[i + 2] = uv[i + 4]; uv[i + 3] = uv[i + 5]; uv[i + 4] = a; uv[i + 5] = b; }
      m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    }
    const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(colore), i0 = Math.max(0, this.ossa.findIndex((o) => o.nome === osso)), da = this.pos.length / 3;
    g.computeBoundingBox(); g.computeBoundingSphere();
    const b = g.boundingBox!, h = Math.max(0.001, b.max.y - b.min.y);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const q = (p.getY(i) - b.min.y) / h, o = luce ? 1 : 0.84 + 0.2 * q;
      // verso il basso il colore vira un po' al viola: ombra colorata, non grigia
      this.col.push(c.r * o * (0.95 + 0.05 * q), c.g * o * (0.92 + 0.08 * q), c.b * o * (1.05 - 0.05 * q)); this.oss.push(i0, 0, 0, 0); this.pes.push(1, 0, 0, 0); this.pez.push(uv[i * 2], uv[i * 2 + 1], MAT[mat], luce);
    }
    this.pezzi.push({ inv: m.clone().invert(), c: bb.getCenter(new THREE.Vector3()), h: dim.multiplyScalar(0.5).max(new THREE.Vector3(0.07, 0.07, 0.07)), mondo: g.boundingSphere!.center.clone(), r: g.boundingSphere!.radius, da, a: da + p.count, netto: !!t.netto || luce > 0.6, pelle: mat === 'pelle' });
    if (t.specchio) this.p(osso.endsWith('S') ? ((osso.slice(0, -1) + 'D') as Osso) : osso, g0, colore, { ...t, specchio: false, mir: true }, luce);
    return this;
  }
  /** come p(), ma ogni vertice ha il suo colore: guance, lentiggini, barba corta */
  tinta(osso: Osso, g: THREE.BufferGeometry, colore: (x: number, y: number, z: number, c: THREE.Color) => void, mat: Mat) {
    const da = this.pos.length / 3, c = new THREE.Color(); this.p(osso, g, '#ffffff', { mat });
    for (let i = da; i < this.pos.length / 3; i++) { colore(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], c); this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b; }
    return this;
  }
  /** dove due pezzi si toccano c'è ombra: ogni vertice guarda quanto è vicino ai pezzi attorno */
  private ombre() {
    const v = new THREE.Vector3();
    this.pezzi.forEach((A, i) => {
      if (A.netto) return;
      const forte = A.pelle ? 0.16 : 0.44;
      const vic = this.pezzi.filter((B, j) => j !== i && !B.netto && B.mondo.distanceTo(A.mondo) < A.r + B.r * 1.3 && B.r > 0.06);
      for (let k = A.da; k < A.a; k++) {
        let o = 0;
        for (const B of vic) { v.set(this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2]).applyMatrix4(B.inv).sub(B.c).divide(B.h); const d = v.length(); if (d < 1.42) o = Math.max(o, (1.42 - Math.max(1, d)) / 0.42); }
        const f = 1 - o * forte; this.col[k * 3] *= f; this.col[k * 3 + 1] *= f * (1 - o * 0.05); this.col[k * 3 + 2] *= Math.min(1, f * (1 + o * 0.1));
      }
    });
  }
  /** creta(): superficie nuova da modellare; va chiusa con fine() */
  creta(passo?: number, d?: ConstructorParameters<typeof Creta>[2]) { return new Creta(this, passo, d); }
  private cuoci() {
    const nomi = new Map(this.ossa.map((o, i) => [o.nome, i])), c = new THREE.Color(), t = new THREE.Color();
    for (const k of this.crete) {
      const S = k.superficie, ao = k.ombre(this.crete), n = S.chi.length;
      interface Vt { p: number[]; n: number[]; a: number; w: { o: Osso; w: number }[] }
      const vt = (j: number): Vt => ({ p: [S.pos[j * 3], S.pos[j * 3 + 1], S.pos[j * 3 + 2]], n: [S.nor[j * 3], S.nor[j * 3 + 1], S.nor[j * 3 + 2]], a: ao[j], w: S.pesi[j] });
      const ch = Array.from({ length: n }, (_, i) => ({ c: k.tinge?.(S.pos[i * 3], S.pos[i * 3 + 1], S.pos[i * 3 + 2]) ?? k.prim[S.chi[i]].c, m: k.prim[S.chi[i]].m })), tagli = new Map<number, Vt>();
      const tri = (v: Vt[], col: string, m: Mat) => {
        const N = [0, 1, 2].map((q) => Math.abs(v[0].n[q] + v[1].n[q] + v[2].n[q])), A = N[0] > N[1] && N[0] > N[2] ? 0 : N[1] > N[2] ? 1 : 2, U = A === 1 ? 0 : 1, W = 3 - A - U, p = passoMat(m);
        for (const q of v) {
          c.set(col); for (const s of k.macchie) { const d = Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1], q.p[2] - s.p[2]) / s.r; if (d < 1) c.lerp(t.set(s.c), s.a * (1 - d * d)); }
          this.pos.push(...q.p); this.nor.push(...q.n); this.col.push(c.r * q.a, c.g * q.a * (0.94 + 0.06 * q.a), c.b * q.a); this.pez.push(q.p[U] * p, q.p[W] * p, MAT[m], 0);
          for (let i = 0; i < 4; i++) { const w = q.w[i]; this.oss.push(w ? nomi.get(w.o) ?? 0 : 0); this.pes.push(w?.w ?? 0); }
        }
      };
      /** il punto del lato dove cambia colore: il bordo viene dritto e non a denti */
      const taglia = (i: number, j: number): Vt => {
        if (i > j) [i, j] = [j, i]; const id = i * n + j, g = tagli.get(id); if (g) return g; const A = vt(i), B = vt(j), mix = (u: number[], v: number[], h: number) => u.map((x, q) => x + (v[q] - x) * h); let lo = 0, hi = 1;
        for (let s = 0; s < 7; s++) { const h = (lo + hi) / 2, p = mix(A.p, B.p, h); if (k.chiave(p[0], p[1], p[2]).c === ch[i].c) lo = h; else hi = h; }
        const h = Math.max(0.04, Math.min(0.96, lo)), w = new Map<Osso, number>(); for (const q of A.w) w.set(q.o, q.w * (1 - h)); for (const q of B.w) w.set(q.o, (w.get(q.o) ?? 0) + q.w * h); const L = [...w].map(([o, x]) => ({ o, w: x })).sort((x, y) => y.w - x.w).slice(0, 4), T = L.reduce((x, y) => x + y.w, 0); L.forEach((q) => (q.w /= T));
        const r = { p: mix(A.p, B.p, h), n: mix(A.n, B.n, h), a: A.a + (B.a - A.a) * h, w: L }; tagli.set(id, r); return r;
      };
      for (let i = 0; i < S.ix.length; i += 3) {
        const v = [S.ix[i], S.ix[i + 1], S.ix[i + 2]], u = [0, 1, 2].find((q) => ch[v[q]].c !== ch[v[(q + 1) % 3]].c && ch[v[q]].c !== ch[v[(q + 2) % 3]].c && ch[v[(q + 1) % 3]].c === ch[v[(q + 2) % 3]].c);
        if (u === undefined) { tri(v.map(vt), ch[v[0]].c, ch[v[0]].m); continue; }
        const [a, b, d] = [v[u], v[(u + 1) % 3], v[(u + 2) % 3]], x = taglia(a, b), y = taglia(a, d); tri([vt(a), x, y], ch[a].c, ch[a].m); tri([x, vt(b), vt(d)], ch[b].c, ch[b].m); tri([x, vt(d), y], ch[b].c, ch[b].m);
      }
    }
  }
  geometria() {
    this.ombre(); this.cuoci();
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('pez', new THREE.Float32BufferAttribute(this.pez, 4));
    const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    si.set(this.oss); sw.set(this.pes);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- pezzi comuni ----------

export const PELLE = ['#f5b78e', '#c98258', '#8d5638'];

// ---------- i protagonisti ----------

export type Costruttore = (f: Fig, q: (typeof SQUADRA)[number]) => void;
const FERRO = '#b9c3d6', FERRO_S = '#7c88a5', PIETRA = '#d8cbb8', PIETRA_S = '#a99a90', CORDA = '#d9b77a', LEGNO = '#a5683a', LEGNO_S = '#6d4028', ORO = '#ffc23c', CUOIO = '#8a5130';

tinta('metallo', FERRO, FERRO_S, '#e8eefb', '#8f9bb8', '#7d87a6', '#59627e'); tinta('oro', ORO); tinta('legno', LEGNO, LEGNO_S, '#c98a4a', '#b87a43', '#8a5a3c'); tinta('cuoio', CUOIO, '#4b2b25', '#3b2540', '#c98a4a'); tinta('pietra', '#8b8fa3', '#6c6f88', '#9aa0b5', '#6d4b3c', PIETRA, PIETRA_S);
tinta('pelle', ...PELLE, '#c07a68'); tinta('stoffa', '#4a4668', '#6b4a3a', '#7a3b2a', '#3d3557', '#2e2a4e', '#e9e4ff', '#e8c48a'); tinta('pelo', '#d9722b', '#d8622a', '#d63f1e', '#f0602c', '#e6e3ff', '#c9c4f5', '#7a4a3a', '#54302c', '#3a1c30', '#c9501f', '#8c2413', '#5a2a1c'); tinta('scaglie', '#3a3658', '#565182'); tinta('foglia', '#6fae4a', '#8fce5a'); tinta('corda', '#fff1d6', '#d9b77a'); tinta('tela', '#f6e8c8');
for (const q of SQUADRA) tinta('stoffa', q.chiaro, q.base, q.scuro);

const FIGURE: Record<string, Costruttore> = {
  ...PERSONE,
  ...CREATURE,
  golem(f, q) {
    const R = '#8b8fa3', S = '#6c6f88', M = '#6fae4a';
    f.osso('anca', 0, 0.75, 0).osso('busto', 0, 0.95, 0, 'anca').osso('testa', 0, 1.75, 0.35, 'busto').osso('braccioS', 0.85, 1.65, 0, 'busto').osso('manoS', 1.12, 1.0, 0.1, 'braccioS').osso('braccioD', -0.85, 1.65, 0, 'busto').osso('manoD', -1.12, 1.0, 0.1, 'braccioD').osso('gambaS', 0.4, 0.75, 0, 'anca').osso('gambaD', -0.4, 0.75, 0, 'anca').osso('extra', 0, 2, -0.3, 'busto');
    f.p('busto', masso(0.86, 2), R, { y: 1.45, sx: 1.12, sz: 0.88 }).p('anca', masso(0.52, 3), S, { y: 0.85, sx: 1.2 });
    f.p('gambaS', masso(0.33, 4), S, { x: 0.42, y: 0.52, specchio: true }).p('gambaS', masso(0.38, 5), R, { x: 0.45, y: 0.22, z: 0.08, sy: 0.7, specchio: true });
    f.p('braccioS', masso(0.44, 6), R, { x: 0.98, y: 1.62, specchio: true }).p('manoS', masso(0.32, 7), S, { x: 1.14, y: 1.02, specchio: true }).p('manoS', masso(0.46, 8), R, { x: 1.18, y: 0.62, z: 0.12, specchio: true });
    f.p('testa', masso(0.42, 9), R, { y: 1.88, z: 0.42, sx: 1.15 }).p('testa', box(0.74, 0.2, 0.24, 0.09), S, { y: 2.02, z: 0.74 });
    f.p('testa', sfera(0.12, 14), '#fff3a8', { x: 0.17, y: 1.87, z: 0.8, sz: 0.5, specchio: true }, 1);
    f.p('busto', box(0.5, 0.8, 0.08, 0.03), q.base, { y: 1.12, z: 0.78, rx: 0.14 }).p('busto', lama([[0, 0.24], [0.15, 0], [0, -0.24], [-0.15, 0]], 0.05), ORO, { y: 1.14, z: 0.84, rx: 0.14 }, 0.5).p('busto', lama([[0, 0.1], [0.07, 0], [0, -0.1], [-0.07, 0]], 0.05), q.scuro, { y: 1.14, z: 0.88, rx: 0.14 });
    f.p('braccioS', toro(0.42, 0.09, 26), q.base, { x: 1.02, y: 1.45, rx: 1.57, specchio: true });
    f.p('busto', sfera(0.42, 16), M, { x: 0.35, y: 2.12, z: -0.15, sy: 0.4 }).p('braccioD', sfera(0.36, 16), M, { x: -1.0, y: 1.94, sy: 0.45 }).p('extra', cil(0.05, 0.08, 0.42, 6), LEGNO, { x: 0.3, y: 2.36, z: -0.2, rz: -0.2 }).p('extra', sfera(0.3, 14), '#8fce5a', { x: 0.36, y: 2.68, z: -0.2 });
  },
  balestra(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 1.05, 0, 'anca').osso('testa', 0, 1.2, 0, 'busto');
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; f.p('anca', box(0.2, 1.15, 0.2, 0.05), LEGNO, { x: Math.cos(a) * 0.5, y: 0.5, z: Math.sin(a) * 0.5, rx: -Math.sin(a) * 0.35, rz: Math.cos(a) * 0.35 }); }
    f.p('anca', cil(0.5, 0.62, 0.22, 24), LEGNO_S, { y: 0.96 }).p('anca', toro(0.56, 0.07, 28), q.base, { y: 0.98, rx: 1.57 }).p('anca', cil(0.82, 0.9, 0.18, 30), '#8b8fa3', { y: 0.08 });
    f.p('busto', box(0.32, 0.26, 1.7, 0.08), LEGNO, { y: 1.34, z: 0.1 }).p('busto', box(0.4, 0.36, 0.4, 0.08), q.base, { y: 1.34, z: -0.55 });
    f.p('busto', toro(0.85, 0.085, 18, 2.2), FERRO, { y: 1.4, z: 0.1, rx: -1.57, rz: 0.47 + Math.PI, sx: 1 }).p('busto', cil(0.02, 0.02, 1.42, 4), '#fff1d6', { y: 1.42, z: 0.38, rz: 1.57 });
    f.p('busto', cil(0.05, 0.05, 1.5, 6), LEGNO_S, { y: 1.52, z: 0.35, rx: 1.57 }).p('busto', new THREE.ConeGeometry(0.14, 0.36, 6), FERRO, { y: 1.52, z: 1.2, rx: 1.57 });
    f.p('busto', cil(0.03, 0.03, 0.8, 5), LEGNO_S, { y: 1.8, z: -0.65 }).p('busto', lama([[0, 0], [0.55, -0.14], [0, -0.36]], 0.04), q.chiaro, { y: 2.18, z: -0.65 });
  },
  fungaia(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 0.3, 0, 'anca').osso('testa', 0, 1.1, 0, 'busto');
    f.p('anca', sasso(0.9, 3), '#6d4b3c', { y: 0.1, sy: 0.4, piatto: true });
    f.p('busto', giro([[0, 0], [0.7, 0], [0.58, 0.4], [0.5, 0.95], [0.55, 1.2], [0, 1.2]], 14), '#ffe7c2', { y: 0.1 });
    f.p('busto', giro([[0, 0], [0.26, 0.02], [0.3, 0.3], [0.22, 0.52], [0, 0.6]], 10), INCHIOSTRO, { y: 0.2, z: 0.36, sz: 0.8 }).p('busto', toro(0.27, 0.06, 12, 3.3), LEGNO, { y: 0.48, z: 0.6, rz: -0.08 }).p('busto', sfera(0.07, 7), '#ffe86b', { x: 0.1, y: 0.5, z: 0.58, specchio: true }, 1);
    f.p('testa', giro([[0.3, -0.05], [1.08, -0.14], [1.22, -0.08], [1.29, 0.06], [1.27, 0.22], [1.18, 0.42], [1.02, 0.62], [0.8, 0.8], [0.52, 0.94], [0.26, 1.01], [0, 1.03]], 32), q.base, { y: 1.22 }).p('testa', giro([[0, 0], [1.1, -0.06]], 14), '#f3c79a', { y: 1.12, rx: Math.PI, sy: 0.3 });
    for (const [a, r, y, s] of [[1.2, 0.95, 1.72, 0.24], [2.8, 0.9, 1.76, 0.2], [4.4, 0.98, 1.7, 0.26], [5.8, 0.92, 1.76, 0.2], [0.3, 0.35, 2.14, 0.22]]) f.p('testa', sfera(s, 9), '#fff6e0', { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sy: 0.45 });
    for (const [x, z, s] of [[0.85, 0.35, 0.5], [-0.8, 0.5, 0.4], [-0.75, -0.5, 0.55]]) f.p('anca', cil(0.09 * s * 2, 0.12 * s * 2, 0.5 * s, 7), '#ffe7c2', { x, y: 0.4, z }).p('anca', new THREE.SphereGeometry(0.42 * s, 10, 6, 0, 6.3, 0, 1.6), q.chiaro, { x, y: 0.4 + 0.2 * s, z });
  },
  meteora(f) {
    f.osso('anca', 0, 0, 0);
    f.p('anca', sasso(0.8, 5, 2), '#5a3340', { piatto: true }).p('anca', sasso(0.74, 9, 2), '#ff8a1e', { s: 1.04, piatto: true, ry: 1 }, 1).p('anca', sasso(0.8, 5, 1), '#7a4148', { s: 0.98, ry: 2, piatto: true });
  },
  gelo(f) {
    f.osso('anca', 0, 0, 0);
    const g = (r: number, h: number) => { const a = new THREE.ConeGeometry(r, h * 0.35, 6), b = cil(r, r * 0.7, h * 0.65, 6); a.translate(0, h * 0.82, 0); b.translate(0, h * 0.325, 0); return [a, b]; };
    for (const [x, z, rx, rz, r, h, c] of [[0, 0, 0, 0, 0.32, 1.7, '#bff4ff'], [0.3, 0.1, 0.2, -0.5, 0.24, 1.2, '#7fdcff'], [-0.3, 0.1, 0.2, 0.5, 0.24, 1.25, '#8fe3ff'], [0.1, -0.3, -0.5, -0.15, 0.22, 1.2, '#5cc4f5'], [-0.05, 0.35, 0.6, 0.1, 0.2, 0.8, '#dffaff']] as [number, number, number, number, number, number, string][]) for (const k of g(r, h)) f.p('anca', k, c, { x, z, rx, rz, y: -0.7, piatto: true }, 0.35);
  },
  // ---------- le difese arenate ----------
  /** coffa: un albero maestro piantato nella sabbia, con la cesta della vedetta in cima */
  coffa(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 0, 0, 'anca').osso('extra', 0, 3.1, -0.4, 'busto');
    f.p('anca', sasso(1.0, 3, 2), '#e2c48c', { y: -0.12, sy: 0.42, mat: 'liscio' }); for (const [x, z, r, k] of [[0.72, 0.42, 0.3, 1], [-0.75, 0.3, 0.26, 2], [0.2, 0.8, 0.22, 5], [-0.4, -0.75, 0.3, 7]]) f.p('anca', sasso(r, k), '#9aa0b5', { x, y: 0.12, z });
    f.p('busto', cil(0.2, 0.31, 2.75, 14), LEGNO, { y: 1.45 }); for (const y of [0.75, 1.75]) f.p('busto', toro(0.27 - y * 0.02, 0.05, 16), FERRO_S, { y, rx: 1.571 }).p('busto', toro(0.265 - y * 0.02, 0.045, 16), CORDA, { y: y + 0.14, rx: 1.571 });
    // sartie: quattro corde tese dalla cesta ai picchetti, coi gradini davanti
    for (const s of [-1, 1]) { f.p('busto', tubo([[s * 0.24, 2.6, 0.3], [s * 0.5, 1.3, 0.62], [s * 0.72, 0.15, 0.85]], 0.032, 8, 5), CORDA).p('busto', tubo([[s * 0.4, 2.6, -0.3], [s * 0.95, 0.1, -0.6]], 0.03, 4, 5), CORDA).p('anca', cil(0.06, 0.04, 0.4, 7), LEGNO_S, { x: s * 0.72, y: 0.16, z: 0.86, rz: s * -0.3 }); }
    for (let i = 0; i < 6; i++) { const t = (i + 0.7) / 6.4, w = 0.25 + (1 - t) * 0.45; f.p('busto', cil(0.035, 0.035, w * 2, 6), LEGNO_S, { y: 0.2 + t * 2.3, z: 0.86 - t * 0.52, rz: 1.571 }); }
    // cesta a doghe con due cerchi e il parapetto della squadra
    f.p('busto', cil(0.8, 0.62, 0.16, 16), LEGNO_S, { y: 2.78 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; f.p('busto', box(0.33, 0.68, 0.09, 0.035), i % 2 ? LEGNO : '#b87a43', { x: Math.sin(a) * 0.79, y: 3.12, z: Math.cos(a) * 0.79, ry: a, rx: 0.13 }); }
    f.p('busto', toro(0.8, 0.045, 24), FERRO_S, { y: 2.96, rx: 1.571 }).p('busto', toro(0.86, 0.075, 24), q.base, { y: 3.46, rx: 1.571, mat: 'legno' });
    for (const x of [-0.36, 0.36]) f.p('busto', lama([[-0.24, 0.26], [0.24, 0.26], [0.22, -0.1], [0, -0.34], [-0.22, -0.1]], 0.05), x < 0 ? q.base : q.chiaro, { x, y: 3.12, z: 0.86, ry: x * 0.9 }).p('busto', sfera(0.07, 9), ORO, { x: x * 1.05, y: 3.14, z: 0.92 });
    f.p('busto', cil(0.045, 0.05, 1.7, 8), LEGNO_S, { y: 4.1, z: -0.76, x: -0.35 }).p('busto', sfera(0.09, 9), ORO, { y: 4.98, z: -0.76, x: -0.35 });
    f.p('extra', doppia(pelle(10, 4, (u, v) => [u * 1.15, -v * (0.62 - 0.18 * u * Math.abs(v - 0.5) * 2) + 0.05 * Math.sin(u * 6), 0.09 * Math.sin(u * 7)]), 0.02), q.base, { x: -0.33, y: 4.88, z: -0.76 }).p('extra', sfera(0.12, 9), '#fff6e0', { x: 0.1, y: 4.6, z: -0.7, sz: 0.3, mat: 'stoffa' });
    f.p('busto', cil(0.09, 0.09, 0.2, 8), '#ffd76a', { x: 0.62, y: 3.72, z: 0.5 }, 0.95).p('busto', new THREE.ConeGeometry(0.14, 0.13, 8), FERRO_S, { x: 0.62, y: 3.88, z: 0.5 }).p('busto', cil(0.12, 0.12, 0.05, 8), FERRO_S, { x: 0.62, y: 3.6, z: 0.5 });
  },
  /** zattera: tronchi legati che galleggiano in una pozza, col cannone di bronzo sull'affusto */
  zattera(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 0.5, 0, 'anca').osso('testa', 0, 1.0, 0, 'busto').osso('extra', -1.05, 0.5, -0.95, 'anca');
    for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.4, L = 2.75 - Math.abs(i - 3) * 0.2 + (i % 2) * 0.22; f.p('anca', cil(0.215, 0.215, L, 12), i % 2 ? LEGNO : '#b87a43', { x: (i % 2) * 0.08, y: 0.18, z, rz: 1.571 }); for (const s of [-1, 1]) f.p('anca', cil(0.17, 0.17, 0.03, 12), '#efc98f', { x: (i % 2) * 0.08 + s * L * 0.502, y: 0.18, z, rz: 1.571, mat: 'liscio' }); }
    for (const x of [-0.95, 0.95]) f.p('anca', box(0.24, 0.12, 2.75, 0.05), LEGNO_S, { x, y: 0.42 }).p('anca', tubo([[x + 0.17, 0.44, 1.3], [x + 0.17, 0.5, 0], [x + 0.17, 0.44, -1.3]], 0.045, 8, 6), CORDA).p('anca', tubo([[x - 0.17, 0.44, 1.3], [x - 0.17, 0.5, 0], [x - 0.17, 0.44, -1.3]], 0.045, 8, 6), CORDA);
    for (const [x, z] of [[1.12, 1.0], [-1.1, 1.02]]) f.p('anca', giro([[0, 0], [0.24, 0], [0.31, 0.25], [0.31, 0.4], [0.24, 0.65], [0, 0.65]], 16), LEGNO, { x, y: 0.38, z }).p('anca', toro(0.285, 0.035, 16), FERRO_S, { x, y: 0.55, z, rx: 1.571 }).p('anca', toro(0.285, 0.035, 16), FERRO_S, { x, y: 0.86, z, rx: 1.571 }).p('anca', cil(0.22, 0.22, 0.04, 14), x > 0 ? q.base : INCHIOSTRO, { x, y: 1.02, z });
    for (const [x, y, z] of [[1.0, 0.55, -0.85], [1.28, 0.55, -0.6], [0.95, 0.55, -0.5], [1.08, 0.85, -0.66]]) f.p('anca', sfera(0.18, 14), '#59627e', { x, y, z });
    // cannone: gira tutto sul perno
    f.p('busto', cil(0.72, 0.78, 0.14, 20), q.base, { y: 0.54, mat: 'legno' }).p('busto', toro(0.74, 0.045, 24), ORO, { y: 0.6, rx: 1.571 });
    f.p('busto', lama([[-0.62, 0], [0.55, 0], [0.55, 0.3], [0.2, 0.62], [-0.15, 0.55], [-0.62, 0.32]], 0.13), LEGNO, { x: 0.36, y: 0.66, ry: -1.571, specchio: true });
    for (const z of [0.4, -0.42]) f.p('busto', cil(0.23, 0.23, 0.12, 16), LEGNO_S, { x: 0.5, y: 0.82, z, rz: 1.571, specchio: true }).p('busto', sfera(0.08, 9), ORO, { x: 0.57, y: 0.82, z, sx: 0.6, specchio: true });
    f.p('testa', giro([[0, -0.72], [0.12, -0.7], [0.1, -0.58], [0.3, -0.5], [0.36, -0.36], [0.335, 0.1], [0.27, 0.75], [0.25, 0.98], [0.33, 1.02], [0.34, 1.14], [0.22, 1.16], [0.17, 1.12], [0.16, 0.8]], 22), '#d98f3a', { y: 1.28, rx: 1.42, mat: 'oro' });
    for (const [y, r] of [[-0.3, 0.375], [0.14, 0.34], [0.72, 0.285]]) f.p('testa', toro(r, 0.045, 22), ORO, { y: 1.28 + y * 0.15, z: y * 0.99, rx: -0.15 });
    f.p('testa', cil(0.16, 0.16, 0.05, 14), INCHIOSTRO, { y: 1.44, z: 1.06, rx: 1.42 }).p('testa', tubo([[0, 1.62, -0.28], [0.03, 1.78, -0.32], [0.1, 1.86, -0.38]], 0.025, 6, 5), CORDA).p('testa', sfera(0.05, 8), '#ffcf3a', { x: 0.1, y: 1.87, z: -0.39 }, 1);
    f.p('testa', lama([[0, 0.14], [0.12, 0], [0, -0.14], [-0.12, 0]], 0.05), q.chiaro, { y: 1.68, z: 0.12, rx: -1.45, mat: 'liscio' }, 0.3);
    f.p('anca', cil(0.045, 0.05, 1.9, 8), LEGNO_S, { x: -1.05, y: 1.35, z: -0.95 }).p('anca', sfera(0.08, 9), ORO, { x: -1.05, y: 2.34, z: -0.95 }).p('extra', doppia(pelle(10, 4, (u, v) => [u * 0.95, -v * (0.6 - 0.28 * u) - u * 0.12 + 0.05 * Math.sin(u * 6), 0.08 * Math.sin(u * 7)]), 0.02), q.base, { x: -1.03, y: 2.24, z: -0.95 });
  },
  /** il galeone: scafo a fasciame, castello di poppa, due alberi. Si spezza un pezzo alla volta */
  galeone(f, q) {
    const B = '#a4633a', CH = '#f6e8c8';
    // sezione dello scafo: a va da poppa (-1) a prua (1), v dalla chiglia (0) al bordo (1)
    const larg = (a: number) => a > 0 ? 1.42 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.75) : 1.42 - 0.3 * Math.pow(-a, 2.2), alto = (a: number) => 1.75 + 0.75 * Math.pow(Math.abs(a), 2.6) + (a < 0 ? 0.25 * -a : 0), X = (a: number, v: number) => a * 3.35 + (a > 0 ? a * v * 0.45 : a * v * 0.12);
    const H = (a: number, v: number, s = 1, fuori = 0): [number, number, number] => [X(a, v), -0.35 + (alto(a) + 0.35) * v, s * (larg(a) * (0.32 + 0.68 * Math.pow(v, 0.55)) * (v > 0.75 ? 1 - (v - 0.75) * 0.22 : 1) + fuori)];
    f.osso('anca', 0, 0, 0).osso('busto', 0, 0, 0, 'anca').osso('albero1', 0.15, 1.6, 0, 'busto').osso('extra', 0.15, 4.4, 0, 'albero1').osso('albero2', 1.95, 1.8, 0, 'busto').osso('prua', 3.1, 2.2, 0, 'busto').osso('poppa', -2.4, 2.6, 0, 'busto');
    for (const s of [1, -1]) {
      const A = (u: number) => (s > 0 ? u * 2 - 1 : 1 - u * 2);
      f.p('busto', pelle(30, 10, (u, v) => H(A(u), v, s)), B, { mat: 'legno' });
      f.p('busto', pelle(30, 2, (u, v) => { const [x, y, z] = H(A(u), 0.02 + v * 0.3, s, 0.02); return [x, y, z]; }), '#5d3a36', { mat: 'legno', netto: true });
      // fasce: una dipinta coi colori della squadra, due cordoni d'oro, il bordo in alto
      f.p('busto', pelle(30, 1, (u, v) => H(A(u), 0.66 + v * 0.12, s, 0.035)), q.base, { mat: 'legno', netto: true });
      for (const [v, r, c] of [[0.64, 0.045, ORO], [0.8, 0.045, ORO], [1.0, 0.085, LEGNO_S], [0.42, 0.05, LEGNO_S]] as [number, number, string][]) f.p('busto', tubo(Array.from({ length: 24 }, (_, i) => H((i / 23) * 1.94 - 0.97, v, s, 0.03)), r, 46, 6), c);
      // bocche dei cannoni
      for (const a of [-0.42, -0.1, 0.22, 0.52]) { const [x, y, z] = H(a, 0.55, s, 0); f.p('busto', box(0.46, 0.42, 0.14, 0.04), ORO, { x, y, z }).p('busto', box(0.33, 0.3, 0.17, 0.02), INCHIOSTRO, { x, y, z }).p('busto', cil(0.1, 0.12, 0.5, 14), '#59627e', { x, y, z: z + s * 0.2, rx: 1.571 }).p('busto', toro(0.105, 0.03, 14), '#59627e', { x, y, z: z + s * 0.44 }).p('busto', box(0.44, 0.05, 0.34, 0.02), q.scuro, { x, y: y + 0.29, z: z + s * 0.17, rx: s * 0.35, mat: 'legno' }); }
      for (let i = 0; i < 13; i++) { const a = -0.34 + i * 0.092, [x, y, z] = H(a, 1, s, -0.05); f.p('busto', cil(0.035, 0.045, 0.34, 7), LEGNO, { x, y: y + 0.2, z }); }
      f.p('busto', tubo(Array.from({ length: 12 }, (_, i) => { const [x, y, z] = H(-0.36 + i * 0.104, 1, s, -0.05); return [x, y + 0.38, z]; }), 0.05, 22, 6), LEGNO_S);
    }
    f.p('busto', pelle(28, 6, (u, v) => { const a = u * 1.9 - 0.95, w = larg(a) * 0.93; return [X(a, 0.85), 1.55 + 0.4 * Math.pow(Math.abs(a), 3), w - v * 2 * w]; }), '#c98a4f', { mat: 'legno' });
    f.p('busto', tubo([[-3.3, -0.3, 0], [0, -0.42, 0], [2.7, -0.2, 0], [3.5, 0.9, 0], [3.86, 2.35, 0]], 0.13, 30, 7), LEGNO_S);
    // squarcio nella fiancata: assi divelte e buio dentro
    { const [x, y, z] = H(0.36, 0.28, 1, 0.02); f.p('busto', sfera(0.36, 14), '#2a1826', { x, y, z: z - 0.06, sx: 1.4, sy: 0.8, sz: 0.35, netto: true }); for (let i = 0; i < 6; i++) f.p('busto', box(0.5, 0.1, 0.05, 0.02), i % 2 ? LEGNO : '#c98a4f', { x: x + Math.cos(i * 1.05) * 0.46, y: y + Math.sin(i * 1.05) * 0.27, z: z + 0.07, rz: i * 1.05 + 0.3, ry: 0.35, mat: 'legno' }); }
    f.p('busto', pelle(8, 10, (u, v) => { const [x, y, z] = H(-1, v, 1); return [x, y, z * (1 - u * 2)]; }), B, { mat: 'legno' }).p('poppa', box(0.1, 0.2, 2.3, 0.05), ORO, { x: -3.52, y: 2.0 });
    // stiva, barili e casse sul ponte
    f.p('busto', box(0.8, 0.14, 0.9, 0.04), LEGNO_S, { x: 1.05, y: 1.66 }); for (const z of [-0.22, 0, 0.22]) f.p('busto', box(0.64, 0.05, 0.07, 0.02), LEGNO, { x: 1.05, y: 1.75, z }); f.p('busto', giro([[0, 0], [0.18, 0], [0.23, 0.2], [0.18, 0.42], [0, 0.42]], 14), LEGNO, { x: -0.6, y: 1.6, z: 0.85 }).p('busto', toro(0.21, 0.025, 14), FERRO_S, { x: -0.6, y: 1.72, z: 0.85, rx: 1.571 }).p('busto', box(0.42, 0.38, 0.38, 0.03), '#b87a43', { x: -0.55, y: 1.78, z: -0.75, ry: 0.4 });
    // castello di poppa: cabina, finestre accese, ponte del capitano
    f.p('poppa', pelle(1, 1, (u, v) => [-1.42, 1.5 + v * 1.15, 1.12 - u * 2.24]), LEGNO, { mat: 'legno' }).p('poppa', box(1.95, 0.16, 2.35, 0.06), '#c98a4f', { x: -2.5, y: 2.7, mat: 'legno' }).p('poppa', box(0.14, 0.24, 2.5, 0.05), ORO, { x: -1.5, y: 2.66 });
    f.p('poppa', box(0.1, 0.78, 0.5, 0.04), q.scuro, { x: -1.38, y: 1.98, mat: 'legno' }).p('poppa', sfera(0.045, 8), ORO, { x: -1.32, y: 1.96, z: 0.15 }); for (const z of [-0.7, 0.7]) f.p('poppa', box(0.08, 0.4, 0.36, 0.03), ORO, { x: -1.39, y: 2.1, z }).p('poppa', box(0.1, 0.29, 0.25, 0.02), '#ffdf8a', { x: -1.38, y: 2.1, z }, 0.95);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const x = -3.05 + i * 0.5; f.p('poppa', box(0.36, 0.42, 0.1, 0.04), ORO, { x, y: 2.2, z: s * (1.2 - (2 - i) * 0.05) }).p('poppa', box(0.24, 0.3, 0.13, 0.02), '#ffdf8a', { x, y: 2.2, z: s * (1.2 - (2 - i) * 0.05) }, 0.95); } for (let i = 0; i < 6; i++) f.p('poppa', cil(0.035, 0.045, 0.36, 7), LEGNO, { x: -3.35 + i * 0.36, y: 2.95, z: s * 1.08 }); f.p('poppa', box(2.0, 0.09, 0.12, 0.04), q.base, { x: -2.48, y: 3.15, z: s * 1.08, mat: 'legno' }); }
    f.p('poppa', box(0.12, 0.7, 2.25, 0.05), q.base, { x: -3.5, y: 3.05, mat: 'legno' }).p('poppa', lama([[-1.1, 0], [1.1, 0], [0.8, 0.35], [0.3, 0.42], [0, 0.72], [-0.3, 0.42], [-0.8, 0.35]], 0.12), ORO, { x: -3.52, y: 3.36, ry: 1.571 });
    for (const z of [-0.95, 0.95]) f.p('poppa', cil(0.04, 0.05, 0.6, 7), FERRO_S, { x: -3.55, y: 3.6, z }).p('poppa', cil(0.13, 0.1, 0.27, 10), '#ffd76a', { x: -3.55, y: 4.02, z }, 1).p('poppa', new THREE.ConeGeometry(0.19, 0.2, 10), ORO, { x: -3.55, y: 4.24, z }).p('poppa', cil(0.15, 0.15, 0.05, 10), ORO, { x: -3.55, y: 3.87, z });
    f.p('poppa', cil(0.05, 0.07, 0.5, 8), LEGNO_S, { x: -1.85, y: 3.0 }).p('poppa', toro(0.28, 0.035, 18), LEGNO, { x: -1.78, y: 3.25, ry: 1.571 }); for (let i = 0; i < 4; i++) f.p('poppa', cil(0.022, 0.022, 0.76, 6), LEGNO, { x: -1.78, y: 3.25, rx: i * 0.785 });
    // albero maestro con la vela gonfia a strisce
    const vela = (w: number, h: number, pan: number) => doppia(pelle(14, 10, (u, v) => { const a = (u - 0.5) * 2, strappo = v > 0.92 ? 0.09 * Math.sin(u * 23) : 0; return [0.06 + pan * Math.sin(v * 2.6 + 0.25) * (1 - a * a * 0.55), -v * h * (1 + 0.05 * a * a) + strappo, -a * w * (1 - 0.1 * Math.sin(v * 3.14))]; }), 0.025);
    const albero = (o: Osso, x: number, y0: number, h: number, w: number, hv: number) => {
      f.p(o, cil(0.1, 0.17, h, 12), LEGNO, { x, y: y0 + h / 2 }); for (const k of [0.25, 0.6]) f.p(o, toro(0.155 - k * 0.04, 0.035, 14), FERRO_S, { x, y: y0 + h * k, rx: 1.571 });
      f.p(o, cil(0.065, 0.065, w * 2 + 0.4, 9), LEGNO_S, { x: x + 0.12, y: y0 + h * 0.9, rx: 1.571 });
      const c = o === 'albero1' ? 'extra' : o; f.p(c, vela(w, hv, 0.5), CH, { x: x + 0.12, y: y0 + h * 0.88 }); for (const z of [-0.55, 0.55]) f.p(c, doppia(pelle(4, 10, (u, v) => { const a = z + (u - 0.5) * 0.3, aa = a; return [0.1 + 0.5 * Math.sin(v * 2.6 + 0.25) * (1 - aa * aa * 0.55), -v * hv * 0.99 * (1 + 0.05 * aa * aa), -aa * w * (1 - 0.1 * Math.sin(v * 3.14))]; }), 0.045), q.base, { x: x + 0.12, y: y0 + h * 0.88, mat: 'tela', netto: true });
      for (const z of [-1, 1]) f.p(o, tubo([[x, y0 + h * 0.96, 0], [x - 0.25, y0 + h * 0.4, z * 0.7], [x - 0.35, y0 + 0.15, z * 1.2]], 0.022, 8, 5), CORDA);
    };
    albero('albero1', 0.15, 1.5, 3.7, 1.3, 1.75); albero('albero2', 1.95, 1.6, 2.7, 0.95, 1.25);
    f.p('albero1', cil(0.34, 0.24, 0.26, 14), LEGNO_S, { x: 0.15, y: 4.98 }).p('albero1', toro(0.34, 0.035, 16), q.base, { x: 0.15, y: 5.12, rx: 1.571, mat: 'legno' }).p('albero1', cil(0.03, 0.04, 0.7, 7), LEGNO_S, { x: 0.15, y: 5.5 }).p('albero1', doppia(pelle(10, 3, (u, v) => [-u * 1.0, -v * (0.46 - 0.3 * u) - u * 0.08 + 0.04 * Math.sin(u * 7), 0.08 * Math.sin(u * 7)]), 0.02), q.chiaro, { x: 0.14, y: 5.82 });
    // bompresso, fiocco e polena d'oro
    f.p('prua', cil(0.06, 0.11, 1.7, 10), LEGNO, { x: 4.35, y: 2.85, rz: -1.15 }).p('prua', tubo([[2.05, 4.1, 0], [3.6, 3.5, 0], [5.05, 3.2, 0]], 0.022, 8, 5), CORDA).p('prua', doppia(pelle(6, 6, (u, v) => { const k = 1 - v; return [2.5 + u * 2.3 * (0.25 + 0.75 * v), 4.0 - v * 1.15 + u * v * 0.28 - u * 0.75 * k * 0.3, 0.28 * Math.sin(u * 3.14) * Math.sin(v * 3.0)]; }), 0.02), q.chiaro, { mat: 'tela' });
    f.p('prua', sfera(0.2, 12), ORO, { x: 4.0, y: 2.2, sx: 1.2 }).p('prua', new THREE.ConeGeometry(0.13, 0.42, 8), ORO, { x: 4.25, y: 2.22, rz: -1.5 }).p('prua', lama([[0, 0], [-0.55, 0.42], [-0.75, 0.2], [-0.5, -0.12]], 0.06), ORO, { x: 3.95, y: 2.25, z: 0.16, ry: 0.25 }).p('prua', lama([[0, 0], [-0.55, 0.42], [-0.75, 0.2], [-0.5, -0.12]], 0.06), ORO, { x: 3.95, y: 2.25, z: -0.16, ry: -0.25 });
    // ancora appesa a prua
    { const [x, y, z] = H(0.8, 0.8, 1, 0.12); f.p('busto', cil(0.045, 0.045, 0.7, 8), FERRO_S, { x, y: y - 0.3, z }).p('busto', toro(0.26, 0.05, 14, 3.14), FERRO_S, { x, y: y - 0.42, z, rz: Math.PI }).p('busto', toro(0.08, 0.025, 12), FERRO_S, { x, y: y + 0.1, z }).p('busto', cil(0.03, 0.03, 0.36, 7), LEGNO, { x, y: y - 0.02, z, rz: 1.571 }); }
  },
};

/** dove sta chi difende: altezza e, per il galeone, il posto del capitano a poppa */
export const GUARDIA: Partial<Record<IdFigura, { id: IdFigura; x: number; y: number; z: number; s: number }>> = { coffa: { id: 'mozzo', x: 0, y: 2.84, z: 0, s: 0.92 }, galeone: { id: 'capitano', x: -2.45, y: 2.78, z: 0, s: 0.95 } };
/** da dove partono i colpi di ogni difesa */
export const BOCCA: Partial<Record<IdFigura, number>> = { coffa: 3.9, zattera: 1.6, polena: 2.6, galeone: 1.3 };

/** pezzi speciali delle supreme, che non sono carte */
export function speciale(id: 'martello' | 'falco' | 'freccia' | 'bomba' | 'relitto', lato: Lato) {
  const f = new Fig(), q = SQUADRA[lato]; f.osso('anca', 0, 0, 0);
  if (id === 'martello') {
    f.p('anca', cil(0.3, 0.34, 5.2, 10), LEGNO_S, { y: 4.4 }).p('anca', sfera(0.5, 10), ORO, { y: 7.1 }, 0.4);
    for (let i = 0; i < 4; i++) f.p('anca', toro(0.36, 0.09, 12), ORO, { y: 3.4 + i * 0.9, rx: 1.57 }, 0.3);
    f.p('anca', box(3.0, 2.1, 2.1, 0.28), '#7d87a6', { y: 1.05 });
    for (const s of [-1, 1]) f.p('anca', box(0.6, 2.5, 2.5, 0.2), ORO, { x: s * 1.45, y: 1.05 }).p('anca', box(0.12, 1.5, 1.5, 0.05), '#fff0b8', { x: s * 1.78, y: 1.05 }, 1);
    for (const s of [-1, 1]) f.p('anca', lama([[0, 0.8], [0.45, 0], [0, -0.8], [-0.45, 0]], 0.1), '#ffd76a', { y: 1.05, z: s * 1.08 }, 1).p('anca', lama([[0, 0.34], [0.19, 0], [0, -0.34], [-0.19, 0]], 0.1), q.base, { y: 1.05, z: s * 1.16 }, 0.7);
  } else if (id === 'falco') {
    f.ossa = []; f.osso('anca', 0, 0, 0).osso('busto', 0, 0, 0, 'anca').osso('braccioS', 0.25, 0.1, 0, 'busto').osso('manoS', 1.25, 0.1, 0, 'braccioS').osso('braccioD', -0.25, 0.1, 0, 'busto').osso('manoD', -1.25, 0.1, 0, 'braccioD').osso('extra', 0, 0, -0.7, 'busto');
    const A = '#e8fdff', B = '#6fe3ff', C = '#3a9dff';
    f.p('busto', sfera(0.42, 12), B, { sz: 2.1 }, 1).p('busto', sfera(0.34, 12), A, { y: 0.12, z: 0.95 }, 1).p('busto', new THREE.ConeGeometry(0.15, 0.5, 7), ORO, { y: 0.06, z: 1.42, rx: 1.75 }, 1).p('busto', sfera(0.07, 7), INCHIOSTRO, { x: 0.2, y: 0.22, z: 1.16, specchio: true });
    f.p('braccioS', lama([[0, 0.35], [1.05, 0.55], [1.05, -0.55], [0.5, -0.75], [0, -0.5]], 0.08), B, { x: 0.2, y: 0.1, rx: -1.57, specchio: true }, 1);
    f.p('manoS', lama([[0, 0.55], [0.9, 0.35], [1.8, -0.35], [1.1, -0.35], [1.3, -0.9], [0.7, -0.7], [0.75, -1.25], [0.3, -0.85], [0, -0.55]], 0.07), C, { x: 1.25, y: 0.1, rx: -1.57, specchio: true }, 1).p('manoS', lama([[0, 0.5], [0.9, 0.3], [1.5, -0.2], [0, 0.1]], 0.1), A, { x: 1.25, y: 0.12, rx: -1.57, specchio: true }, 1);
    f.p('extra', lama([[-0.2, 0], [0.2, 0], [0.65, -1.5], [0.25, -1.2], [0, -1.7], [-0.25, -1.2], [-0.65, -1.5]], 0.07), C, { z: -0.75, rx: 1.57 }, 1);
  } else if (id === 'freccia') {
    f.p('anca', cil(0.035, 0.035, 0.85, 5), '#fff1d6', { rx: 1.57 }).p('anca', new THREE.ConeGeometry(0.1, 0.26, 5), '#e8eefb', { z: 0.5, rx: 1.57 }).p('anca', box(0.24, 0.02, 0.24, 0.01), q.chiaro, { z: -0.38 }).p('anca', box(0.02, 0.24, 0.24, 0.01), q.chiaro, { z: -0.38 });
  } else if (id === 'bomba') f.p('anca', sfera(0.32, 12), '#33294d').p('anca', sfera(0.1, 7), '#ffcf3a', { y: 0.38 }, 1);
  else {
    // relitto: costole spezzate, assi e un barile che restano dove c'era la difesa
    f.p('anca', sasso(1.05, 4), '#e2c48c', { y: -0.1, sy: 0.32, mat: 'liscio' });
    for (let i = 0; i < 5; i++) f.p('anca', tubo([[-0.75, 0, 0], [-0.8, 0.5, 0], [-0.5, 0.95 + (i % 2) * 0.35, 0]], 0.09, 8, 6), i % 2 ? LEGNO : LEGNO_S, { x: -0.1 + (i % 2) * 0.1, z: -0.75 + i * 0.36 }).p('anca', tubo([[0.75, 0, 0], [0.85, 0.35, 0], [0.7, 0.6 + ((i + 1) % 3) * 0.25, 0]], 0.09, 8, 6), LEGNO_S, { z: -0.7 + i * 0.36 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.4 + (i % 3) * 0.35; f.p('anca', box(1.0 - (i % 3) * 0.2, 0.09, 0.24, 0.03), i % 2 ? LEGNO : '#b87a43', { x: Math.cos(a) * d, y: 0.2 + (i % 4) * 0.09, z: Math.sin(a) * d, ry: a * 1.7, rz: 0.2 * Math.sin(i * 3) }); }
    f.p('anca', pelle(8, 4, (u, v) => [(u - 0.5) * 1.3, 0.34 + 0.14 * Math.sin(u * 7 + v * 3), (v - 0.5) * -0.9]), q.base, { x: 0.2, z: 0.35, ry: 0.5, mat: 'tela' });
  }
  return { g: f.geometria(), f };
}

const pronte = new Map<string, { g: THREE.BufferGeometry; f: Fig }>();
/** gli eroi si guardano da vicino: niente versione sgrossata */
const FINI: IdFigura[] = ['bruna', 'vesper'];
export function figura(id: IdFigura, lato: Lato, grana = FINI.includes(id) ? 1 : 1.45) {
  const k = id + lato + grana;
  let r = pronte.get(k);
  if (!r) { const f = new Fig(id, granaVera(grana)); FIGURE[id](f, SQUADRA[lato]); r = { g: grana > 1 ? snellisci(f.geometria(), id) : f.geometria(), f }; pronte.set(k, r); }
  return r;
}

/** la stessa figura con meno triangoli, per quando in campo è grande quanto un'unghia */
const leggere = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export function leggera(g: THREE.BufferGeometry) { let l = leggere.get(g); if (!l) { const n = (g.index?.count ?? 0) / 3; l = n > 1500 ? snellisci(g.clone(), Math.max(1100, Math.round(n * 0.36))) : g; leggere.set(g, l); } return l; }
export const haLeggera = (g: THREE.BufferGeometry) => leggere.has(g);

export interface Modello { radice: THREE.Group; mesh: THREE.SkinnedMesh; ossa: Partial<Record<Osso, THREE.Bone>>; riposo: Partial<Record<Osso, THREE.Vector3>>; u: Uni; butta: () => void }
/** le persone hanno la testa un po' più grande del vero: da lontano si legge subito chi è */
const TESTONE: Partial<Record<IdFigura, number>> = { scudiero: 1.16, arcieri: 1.18, strega: 1.15, bombardiere: 1.1, bruna: 1.17, vesper: 1.2, mozzo: 1.2, capitano: 1.15, polena: 1.12 };
export const modello = (id: IdFigura, lato: Lato, grana?: number) => { const m = monta(figura(id, lato, grana)); m.ossa.testa?.scale.setScalar(TESTONE[id] ?? 1); return m; };
export function monta({ g, f }: { g: THREE.BufferGeometry; f: Fig }): Modello {
  const ossa: Modello['ossa'] = {}, riposo: Modello['riposo'] = {}, lista: THREE.Bone[] = [];
  f.ossa.forEach((o) => {
    const b = new THREE.Bone(), pp = o.padre >= 0 ? f.ossa[o.padre].p : new THREE.Vector3();
    b.position.copy(o.p).sub(pp); b.rotation.order = 'YXZ';
    if (o.padre >= 0) lista[o.padre].add(b);
    lista.push(b); ossa[o.nome] = b; riposo[o.nome] = b.position.clone();
  });
  const { m, u } = materiale(), mesh = new THREE.SkinnedMesh(g, m), radice = new THREE.Group();
  radice.add(lista[0]); radice.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(lista);
  mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; radice.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  return { radice, mesh, ossa, riposo, u, butta: () => { m.dispose(); sk.dispose(); radice.removeFromParent(); } };
}
