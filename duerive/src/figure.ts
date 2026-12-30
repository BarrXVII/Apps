// I personaggi e le costruzioni, fatti a pezzi in codice. Ogni figura diventa una sola
// geometria con le sue ossa, così in campo costa due disegni: corpo e contorno.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { IdFigura } from './carte';
import type { Lato } from './sim';

export const SQUADRA = [
  { chiaro: '#38c6d9', base: '#128fb0', scuro: '#0b5f80' },
  { chiaro: '#ff8a5c', base: '#e04a38', scuro: '#98253a' },
] as const;
export const INCHIOSTRO = '#221633';

export type Osso = 'anca' | 'busto' | 'testa' | 'braccioS' | 'manoS' | 'braccioD' | 'manoD' | 'gambaS' | 'gambaD' | 'gambaS2' | 'gambaD2' | 'extra';
interface T { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; s?: number; piatto?: boolean; specchio?: boolean; mir?: boolean }

/** le sfere piccole hanno meno facce: a grandezza di gioco non si vede, il telefono sì */
const sfera = (r: number, n = 14) => { const k = Math.max(6, Math.round(Math.min(n, r < 0.13 ? 7 : r < 0.25 ? 9 : n) * 0.9)); return new THREE.SphereGeometry(r, k, Math.max(5, Math.round(k * 0.65))); };
const box = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cil = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n, 1);
const caps = (r: number, h: number, n = 10) => new THREE.CapsuleGeometry(r, h, 2, Math.min(n, 8));
const toro = (r: number, t: number, n = 16, arco = Math.PI * 2) => new THREE.TorusGeometry(r, t, 5, n, arco);
const giro = (p: number[][], n = 14) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** roccia: sfera grezza coi vertici spostati */
const sasso = (r: number, seme = 1, det = 1) => {
  const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.88 + 0.24 * Math.abs(Math.sin(x * 9.1 / r + seme * 3.7) * Math.cos(y * 7.3 / r + seme) + Math.sin(z * 8.7 / r + seme * 2.1) * 0.5) * 0.8;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
};
/** lamina sagomata: spade, ali, foglie, mantelli */
const lama = (p: number[][], sp: number, smusso = 0.02) => {
  const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: sp, bevelEnabled: smusso > 0, bevelThickness: smusso, bevelSize: smusso, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -sp / 2);
  return g;
};

export class Fig {
  ossa: { nome: Osso; padre: number; p: THREE.Vector3 }[] = [];
  private pos: number[] = []; private nor: number[] = []; private lis: number[] = []; private col: number[] = []; private oss: number[] = []; private luce: number[] = [];
  osso(nome: Osso, x: number, y: number, z: number, padre?: Osso) { this.ossa.push({ nome, padre: padre ? this.ossa.findIndex((o) => o.nome === padre) : -1, p: new THREE.Vector3(x, y, z) }); return this; }
  /** aggiunge un pezzo; luce > 0 = si accende da solo (occhi, rune, braci) */
  p(osso: Osso, g0: THREE.BufferGeometry, colore: string, t: T = {}, luce = 0): this {
    let g = g0;
    const s = t.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(t.x ?? 0, t.y ?? 0, t.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0, 'YXZ')), new THREE.Vector3((t.sx ?? 1) * s, (t.sy ?? 1) * s, (t.sz ?? 1) * s));
    g = g.index ? g.toNonIndexed() : g.clone();
    if (t.piatto) g.computeVertexNormals();
    g.applyMatrix4(m);
    if (t.mir) {
      // allo specchio: x cambia segno e i triangoli si girano, così restano rivolti in fuori
      for (const a of [g.attributes.position, g.attributes.normal] as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) {
        const v = [0, 2, 1].map((j) => [-a.getX(i + j), a.getY(i + j), a.getZ(i + j)]);
        v.forEach((w, j) => a.setXYZ(i + j, w[0], w[1], w[2]));
      }
    }
    const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(colore), i0 = Math.max(0, this.ossa.findIndex((o) => o.nome === osso));
    // normale media dei vertici che coincidono: il contorno non si spacca sugli spigoli
    const media = new Map<string, THREE.Vector3>(), chiave = (i: number) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < p.count; i++) { const k = chiave(i), v = media.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); media.set(k, v); }
    for (const v of media.values()) v.normalize();
    g.computeBoundingBox();
    const b = g.boundingBox!, h = Math.max(0.001, b.max.y - b.min.y);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const v = media.get(chiave(i))!; this.lis.push(v.x, v.y, v.z);
      const o = luce ? 1 : 0.8 + 0.24 * ((p.getY(i) - b.min.y) / h);
      this.col.push(c.r * o, c.g * o, c.b * o); this.oss.push(i0); this.luce.push(luce);
    }
    if (t.specchio) this.p(osso.endsWith('S') ? ((osso.slice(0, -1) + 'D') as Osso) : osso, g0, colore, { ...t, specchio: false, mir: true }, luce);
    return this;
  }
  geometria() {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('liscia', new THREE.Float32BufferAttribute(this.lis, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('luce', new THREE.Float32BufferAttribute(this.luce, 1));
    const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = this.oss[i]; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- pezzi comuni ----------

const PELLE = ['#f2b48c', '#c98258', '#8d5638'];
function umano(f: Fig, o: { pelle: string; veste: string; gambe: string; stivali: string; guanti?: string; largo?: number; testa?: number }) {
  const l = o.largo ?? 1, R = o.testa ?? 0.46;
  f.osso('anca', 0, 0.52, 0).osso('busto', 0, 0.62, 0, 'anca').osso('testa', 0, 1.18, 0, 'busto')
    .osso('braccioS', 0.36 * l, 1.05, 0, 'busto').osso('manoS', 0.47 * l, 0.8, 0.04, 'braccioS')
    .osso('braccioD', -0.36 * l, 1.05, 0, 'busto').osso('manoD', -0.47 * l, 0.8, 0.04, 'braccioD')
    .osso('gambaS', 0.17 * l, 0.5, 0, 'anca').osso('gambaD', -0.17 * l, 0.5, 0, 'anca').osso('extra', 0, 1.05, -0.22, 'busto');
  f.p('gambaS', caps(0.14 * l, 0.2), o.gambe, { x: 0.17 * l, y: 0.34, specchio: true });
  f.p('gambaS', box(0.27 * l, 0.22, 0.4, 0.09), o.stivali, { x: 0.18 * l, y: 0.11, z: 0.05, specchio: true });
  f.p('busto', giro([[0, 0], [0.3 * l, 0.02], [0.36 * l, 0.2], [0.34 * l, 0.45], [0.2 * l, 0.62], [0, 0.66]]), o.veste, { y: 0.5, sz: 0.84 });
  f.p('braccioS', caps(0.115, 0.2), o.veste, { x: 0.42 * l, y: 0.95, rz: 0.4, specchio: true });
  f.p('manoS', caps(0.1, 0.12), o.pelle, { x: 0.49 * l, y: 0.75, z: 0.03, rz: 0.1, specchio: true });
  f.p('manoS', sfera(0.14, 10), o.guanti ?? o.pelle, { x: 0.5 * l, y: 0.62, z: 0.05, specchio: true });
  f.p('testa', sfera(R, 18), o.pelle, { y: 1.18 + R * 0.86, sy: 0.96 });
}
function volto(f: Fig, y: number, z: number, o: { occhi?: string; d?: number; s?: number; ciglia?: string; cattivo?: number; bocca?: string; naso?: string } = {}) {
  const d = o.d ?? 0.17, s = o.s ?? 1;
  f.p('testa', sfera(0.105 * s, 12), '#ffffff', { x: d, y, z, sy: 1.25, sz: 0.5, specchio: true }, 0.25);
  f.p('testa', sfera(0.062 * s, 10), o.occhi ?? INCHIOSTRO, { x: d - 0.015, y: y - 0.005, z: z + 0.045 * s, sy: 1.3, sz: 0.5, specchio: true });
  f.p('testa', box(0.2 * s, 0.05 * s, 0.06, 0.02), o.ciglia ?? INCHIOSTRO, { x: d, y: y + 0.16 * s, z: z - 0.005, rz: o.cattivo ?? 0.18, specchio: true });
  if (o.naso) f.p('testa', sfera(0.065, 8), o.naso, { y: y - 0.1, z: z + 0.04 });
  if (o.bocca) f.p('testa', box(0.16, 0.04, 0.04, 0.02), o.bocca, { y: y - 0.21, z: z - 0.02 });
}
const mantello = (w: number, h: number) => lama([[-w * 0.6, 0], [w * 0.6, 0], [w, -h * 0.85], [w * 0.5, -h], [0, -h * 0.9], [-w * 0.5, -h], [-w, -h * 0.85]], 0.05, 0.015);

// ---------- i protagonisti ----------

type Costruttore = (f: Fig, q: (typeof SQUADRA)[number]) => void;
const FERRO = '#b9c3d6', FERRO_S = '#7c88a5', PIETRA = '#d8cbb8', PIETRA_S = '#a99a90', LEGNO = '#a5683a', LEGNO_S = '#6d4028', ORO = '#ffc23c', CUOIO = '#8a5130';

const FIGURE: Record<IdFigura, Costruttore> = {
  scudiero(f, q) {
    umano(f, { pelle: PELLE[0], veste: q.base, gambe: '#4a4668', stivali: FERRO_S, guanti: FERRO });
    f.p('busto', giro([[0.2, 0], [0.4, 0.05], [0.39, 0.3], [0.22, 0.42]]), FERRO, { y: 0.7, sz: 0.86 });
    f.p('busto', box(0.7, 0.1, 0.62, 0.04), CUOIO, { y: 0.62 }).p('busto', box(0.15, 0.14, 0.08, 0.03), ORO, { y: 0.62, z: 0.31 });
    f.p('braccioS', sfera(0.2, 12), FERRO, { x: 0.38, y: 1.06, sy: 0.8, specchio: true });
    volto(f, 1.5, 0.4, { cattivo: 0.2, naso: PELLE[0] });
    f.p('testa', new THREE.SphereGeometry(0.53, 18, 9, 0, 6.3, 0, 1.45), FERRO, { y: 1.58 }).p('testa', toro(0.51, 0.055), FERRO_S, { y: 1.64, rx: 1.57 });
    f.p('testa', box(0.1, 0.34, 0.08, 0.03), FERRO_S, { y: 1.56, z: 0.5 }).p('testa', box(0.13, 0.5, 0.2, 0.05), FERRO, { x: 0.47, y: 1.42, z: 0.12, specchio: true });
    for (let i = 0; i < 5; i++) f.p('testa', sfera(0.17 - i * 0.012, 9), i % 2 ? q.chiaro : q.base, { y: 2.16 - i * 0.12, z: 0.14 - i * 0.15, sz: 1.2, sx: 0.7 });
    f.p('extra', mantello(0.38, 0.85), q.scuro, { y: 1.1, z: -0.33, rx: 0.12 });
    f.p('manoD', lama([[-0.1, 0], [0.1, 0], [0.12, 0.95], [0, 1.2], [-0.12, 0.95]], 0.05), '#e8eefb', { x: -0.5, y: 0.62, z: 0.2, rx: 1.15 }).p('manoD', box(0.42, 0.1, 0.12, 0.04), ORO, { x: -0.5, y: 0.62, z: 0.18, rx: 1.15 });
    f.p('manoS', cil(0.44, 0.44, 0.1, 18), q.base, { x: 0.58, y: 0.74, z: 0.24, rx: 1.45, ry: 0.35 }).p('manoS', toro(0.43, 0.06, 20), FERRO, { x: 0.58, y: 0.74, z: 0.24, rx: -0.12, ry: 0.35 }).p('manoS', sfera(0.15, 10), ORO, { x: 0.61, y: 0.74, z: 0.3, sz: 0.7 });
  },
  arcieri(f, q) {
    umano(f, { pelle: PELLE[1], veste: q.base, gambe: '#6b4a3a', stivali: CUOIO, largo: 0.86 });
    volto(f, 1.5, 0.39, { cattivo: 0.12, ciglia: '#5a2a1c', bocca: '#7a3527' });
    f.p('testa', new THREE.SphereGeometry(0.54, 16, 10, 0, 6.3, 0, 1.75), q.scuro, { y: 1.6, z: -0.07, rx: -0.42 }).p('testa', new THREE.ConeGeometry(0.26, 0.6, 10), q.scuro, { y: 1.95, z: -0.44, rx: -1.0 });
    f.p('testa', sfera(0.42, 12), '#d9722b', { y: 1.72, z: 0.13, sy: 0.55, sx: 1.05 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.p('testa', sfera(0.12 - i * 0.015, 8), '#d9722b', { x: s * 0.4, y: 1.3 - i * 0.16, z: 0.16 });
    f.p('busto', box(0.62, 0.09, 0.56, 0.04), CUOIO, { y: 0.66 }).p('extra', cil(0.13, 0.1, 0.62, 9), CUOIO, { x: -0.12, y: 1.02, z: -0.32, rz: 0.4 });
    for (const x of [-0.05, 0.05, 0]) f.p('extra', new THREE.ConeGeometry(0.06, 0.16, 5), q.chiaro, { x: -0.26 + x, y: 1.4, z: -0.32 + x });
    f.p('manoS', toro(0.52, 0.05, 14, 2.5), LEGNO, { x: 0.5, y: 0.64, z: -0.3, ry: -1.57, rz: 0, rx: 0, sx: 1 }).p('manoS', cil(0.012, 0.012, 0.98, 4), '#fff1d6', { x: 0.5, y: 0.64, z: 0.05 });
  },
  golem(f, q) {
    const R = '#8b8fa3', S = '#6c6f88', M = '#6fae4a';
    f.osso('anca', 0, 0.75, 0).osso('busto', 0, 0.95, 0, 'anca').osso('testa', 0, 1.75, 0.35, 'busto').osso('braccioS', 0.85, 1.65, 0, 'busto').osso('manoS', 1.12, 1.0, 0.1, 'braccioS').osso('braccioD', -0.85, 1.65, 0, 'busto').osso('manoD', -1.12, 1.0, 0.1, 'braccioD').osso('gambaS', 0.4, 0.75, 0, 'anca').osso('gambaD', -0.4, 0.75, 0, 'anca').osso('extra', 0, 2, -0.3, 'busto');
    f.p('busto', sasso(0.86, 2), R, { y: 1.45, sx: 1.12, sz: 0.88, piatto: true }).p('anca', sasso(0.52, 3), S, { y: 0.85, sx: 1.2, piatto: true });
    f.p('gambaS', sasso(0.33, 4), S, { x: 0.42, y: 0.52, piatto: true, specchio: true }).p('gambaS', sasso(0.38, 5), R, { x: 0.45, y: 0.22, z: 0.08, sy: 0.7, piatto: true, specchio: true });
    f.p('braccioS', sasso(0.44, 6), R, { x: 0.98, y: 1.62, piatto: true, specchio: true }).p('manoS', sasso(0.32, 7), S, { x: 1.14, y: 1.02, piatto: true, specchio: true }).p('manoS', sasso(0.46, 8), R, { x: 1.18, y: 0.62, z: 0.12, piatto: true, specchio: true });
    f.p('testa', sasso(0.42, 9), R, { y: 1.88, z: 0.42, sx: 1.15, piatto: true }).p('testa', box(0.66, 0.16, 0.2, 0.05), S, { y: 2.02, z: 0.74 });
    f.p('testa', sfera(0.1, 8), '#fff3a8', { x: 0.17, y: 1.87, z: 0.8, sz: 0.5, specchio: true }, 1);
    f.p('busto', box(0.5, 0.8, 0.08, 0.03), q.base, { y: 1.12, z: 0.78, rx: 0.14 }).p('busto', lama([[0, 0.24], [0.15, 0], [0, -0.24], [-0.15, 0]], 0.05), ORO, { y: 1.14, z: 0.84, rx: 0.14 }, 0.5).p('busto', lama([[0, 0.1], [0.07, 0], [0, -0.1], [-0.07, 0]], 0.05), q.scuro, { y: 1.14, z: 0.88, rx: 0.14 });
    f.p('braccioS', toro(0.42, 0.09, 14), q.base, { x: 1.02, y: 1.45, rx: 1.57, specchio: true });
    f.p('busto', sfera(0.42, 9), M, { x: 0.35, y: 2.12, z: -0.15, sy: 0.4, piatto: true }).p('braccioD', sfera(0.36, 9), M, { x: -1.0, y: 1.94, sy: 0.45, piatto: true }).p('extra', cil(0.05, 0.08, 0.42, 6), LEGNO, { x: 0.3, y: 2.36, z: -0.2, rz: -0.2 }).p('extra', sfera(0.26, 8), '#8fce5a', { x: 0.36, y: 2.68, z: -0.2, piatto: true });
  },
  fungacci(f, q) {
    f.osso('anca', 0, 0.34, 0).osso('busto', 0, 0.36, 0, 'anca').osso('testa', 0, 0.78, 0, 'busto').osso('braccioS', 0.28, 0.72, 0, 'busto').osso('manoS', 0.4, 0.55, 0.05, 'braccioS').osso('braccioD', -0.28, 0.72, 0, 'busto').osso('manoD', -0.4, 0.55, 0.05, 'braccioD').osso('gambaS', 0.15, 0.3, 0, 'anca').osso('gambaD', -0.15, 0.3, 0, 'anca').osso('extra', 0, 1, 0, 'testa');
    f.p('gambaS', box(0.22, 0.26, 0.32, 0.09), '#8a5a3c', { x: 0.16, y: 0.13, z: 0.04, specchio: true });
    f.p('busto', giro([[0, 0], [0.32, 0.03], [0.35, 0.22], [0.27, 0.6], [0.24, 0.75], [0, 0.78]]), '#ffe7c2', { y: 0.24 });
    f.p('braccioS', caps(0.075, 0.2), '#ffe7c2', { x: 0.36, y: 0.64, rz: 0.7, specchio: true }).p('manoS', sfera(0.1, 8), '#ffe7c2', { x: 0.45, y: 0.52, z: 0.06, specchio: true });
    f.p('testa', giro([[0.2, -0.06], [0.62, -0.08], [0.72, 0.02], [0.66, 0.2], [0.42, 0.45], [0, 0.56]], 16), q.base, { y: 1.02 }).p('testa', giro([[0, 0], [0.62, -0.02]], 14), '#f3c79a', { y: 0.95, rx: Math.PI, sy: 0.4 });
    for (const [a, r, y, s] of [[0.5, 0.52, 1.28, 0.15], [2.2, 0.5, 1.3, 0.13], [3.9, 0.54, 1.26, 0.16], [5.2, 0.5, 1.3, 0.12], [1.3, 0.2, 1.52, 0.14]]) f.p('testa', sfera(s, 8), '#fff6e0', { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sy: 0.5 });
    f.p('busto', sfera(0.095, 10), '#fff', { x: 0.13, y: 0.78, z: 0.25, sy: 1.3, sz: 0.5, specchio: true }, 0.25).p('busto', sfera(0.055, 8), INCHIOSTRO, { x: 0.12, y: 0.77, z: 0.295, sy: 1.3, sz: 0.5, specchio: true }).p('busto', box(0.2, 0.05, 0.05, 0.02), '#6d2f2f', { x: 0.13, y: 0.93, z: 0.27, rz: 0.4, specchio: true }).p('busto', box(0.14, 0.09, 0.05, 0.03), '#6d2f2f', { y: 0.6, z: 0.31 });
    f.p('manoD', caps(0.05, 0.5, 6), LEGNO, { x: -0.45, y: 0.56, z: 0.28, rx: 1.3 }).p('manoD', sasso(0.17, 3), '#9aa0b5', { x: -0.45, y: 0.66, z: 0.6, piatto: true });
  },
  cinghiale(f, q) {
    const P = '#7a4a3a', S = '#54302c';
    f.osso('anca', 0, 0.75, 0).osso('busto', 0, 0.8, 0, 'anca').osso('testa', 0, 0.95, 0.6, 'busto').osso('gambaS', 0.28, 0.6, 0.42, 'anca').osso('gambaD', -0.28, 0.6, 0.42, 'anca').osso('gambaS2', 0.28, 0.6, -0.45, 'anca').osso('gambaD2', -0.28, 0.6, -0.45, 'anca').osso('extra', 0, 1, -0.8, 'busto');
    f.p('busto', sfera(0.6, 16), P, { y: 0.92, sz: 1.42, sy: 0.95 }).p('busto', sfera(0.52, 12), S, { y: 1.18, z: 0.12, sy: 0.6, sz: 1.35, sx: 0.55 });
    for (let i = 0; i < 6; i++) f.p('busto', new THREE.ConeGeometry(0.13, 0.42, 5), S, { y: 1.5 - Math.abs(i - 1.5) * 0.045, z: 0.6 - i * 0.24, rx: -0.55 });
    for (const [o, x, z] of [['gambaS', 0.28, 0.45], ['gambaD', -0.28, 0.45], ['gambaS2', 0.28, -0.45], ['gambaD2', -0.28, -0.45]] as [Osso, number, number][]) f.p(o, caps(0.14, 0.3), P, { x, y: 0.42, z }).p(o, cil(0.13, 0.16, 0.18, 8), INCHIOSTRO, { x, y: 0.09, z: z + 0.02 });
    f.p('testa', sfera(0.46, 14), P, { y: 0.98, z: 0.92, sz: 1.05 }).p('testa', cil(0.21, 0.27, 0.36, 12), '#c07a68', { y: 0.86, z: 1.36, rx: 1.45 }).p('testa', sfera(0.045, 6), S, { x: 0.08, y: 0.9, z: 1.54, specchio: true });
    f.p('testa', new THREE.ConeGeometry(0.09, 0.52, 8), '#fff3d6', { x: 0.3, y: 0.98, z: 1.36, rx: 0.35, rz: -0.35, specchio: true });
    f.p('testa', lama([[-0.13, 0], [0.13, 0], [0, 0.36]], 0.06), S, { x: 0.33, y: 1.28, z: 0.76, rz: -0.45, rx: -0.2, specchio: true });
    f.p('testa', sfera(0.08, 8), '#fff', { x: 0.25, y: 1.12, z: 1.24, sz: 0.6, specchio: true }, 0.3).p('testa', sfera(0.045, 8), '#7d1220', { x: 0.25, y: 1.12, z: 1.29, sz: 0.6, specchio: true }).p('testa', box(0.24, 0.07, 0.08, 0.03), S, { x: 0.24, y: 1.23, z: 1.22, rz: 0.45, specchio: true });
    f.p('testa', new THREE.SphereGeometry(0.49, 14, 7, 0, 6.3, 0, 0.95), FERRO, { y: 1.0, z: 0.9, rx: 0.1 }).p('testa', new THREE.ConeGeometry(0.1, 0.36, 7), ORO, { y: 1.6, z: 0.96, rx: 0.25 });
    f.p('busto', new THREE.CylinderGeometry(0.63, 0.63, 0.62, 16, 1, true, -1.9, 3.8), q.base, { y: 0.93, z: -0.12, rx: 1.57, ry: 0, rz: 0, sx: 1.0 }).p('busto', toro(0.62, 0.05, 18), ORO, { y: 0.93, z: 0.2, sy: 0.97 }).p('busto', toro(0.6, 0.05, 18), ORO, { y: 0.93, z: -0.44, sy: 0.97 });
    f.p('extra', caps(0.045, 0.32, 5), S, { y: 1.05, z: -0.98, rx: -0.9 }).p('extra', sfera(0.1, 7), S, { y: 1.2, z: -1.13 });
  },
  strega(f, q) {
    umano(f, { pelle: PELLE[2], veste: q.scuro, gambe: q.scuro, stivali: '#3b2540', largo: 0.9 });
    f.p('anca', giro([[0.2, 0.5], [0.34, 0.42], [0.52, 0.02], [0.44, 0]], 14), q.scuro, { y: 0.12 }).p('anca', toro(0.5, 0.05, 18), '#ff9a2e', { y: 0.16, rx: 1.57 }, 0.6);
    volto(f, 1.48, 0.39, { occhi: '#ff7a1a', cattivo: 0.25, bocca: '#5a1f28', ciglia: '#2a1420' });
    f.p('testa', giro([[0.3, 0.04], [0.92, -0.06], [0.95, 0.02], [0.46, 0.14], [0.4, 0.3], [0.24, 0.66], [0.08, 0.96], [0, 1.0]], 16), q.base, { y: 1.72, rx: -0.12 }).p('testa', sfera(0.15, 8), q.base, { y: 2.7, z: -0.2 }).p('testa', toro(0.44, 0.07, 16), '#ff9a2e', { y: 1.88, rx: 1.45 }, 0.5);
    for (let i = 0; i < 5; i++) { const a = 3.5 + i * 0.62; f.p('testa', sfera(0.2, 8), '#3a1c30', { x: Math.cos(a) * 0.4, y: 1.4 - (i % 2) * 0.12, z: Math.sin(a) * 0.36, sy: 1.6 }); }
    f.p('manoD', cil(0.045, 0.055, 1.5, 7), LEGNO_S, { x: -0.52, y: 0.95, z: 0.14 });
    for (let i = 0; i < 3; i++) f.p('manoD', new THREE.ConeGeometry(0.05, 0.3, 5), LEGNO_S, { x: -0.52 + Math.cos(i * 2.1) * 0.14, y: 1.8, z: 0.14 + Math.sin(i * 2.1) * 0.14, rx: Math.sin(i * 2.1) * 0.4, rz: -Math.cos(i * 2.1) * 0.4 });
    f.p('manoD', sasso(0.17, 2), '#ffb13d', { x: -0.52, y: 1.86, z: 0.14, piatto: true }, 1);
  },
  corvi(f, q) {
    const N = '#3a3658', N2 = '#565182';
    f.osso('anca', 0, 0.6, 0).osso('busto', 0, 0.6, 0, 'anca').osso('testa', 0, 0.9, 0.25, 'busto').osso('braccioS', 0.22, 0.75, 0, 'busto').osso('manoS', 0.72, 0.8, 0, 'braccioS').osso('braccioD', -0.22, 0.75, 0, 'busto').osso('manoD', -0.72, 0.8, 0, 'braccioD').osso('extra', 0, 0.6, -0.35, 'busto');
    f.p('busto', sfera(0.38, 13), N, { y: 0.62, sz: 1.3, sy: 0.95, rx: -0.2 }).p('busto', sfera(0.3, 10), q.base, { y: 0.55, z: 0.17, sz: 1.05 });
    f.p('testa', sfera(0.33, 13), N, { y: 1.0, z: 0.36 }).p('testa', new THREE.ConeGeometry(0.14, 0.46, 8), '#ffb02e', { y: 0.95, z: 0.82, rx: 1.65 });
    f.p('testa', sfera(0.1, 9), '#fff', { x: 0.17, y: 1.04, z: 0.62, sz: 0.5, specchio: true }, 0.4).p('testa', sfera(0.05, 7), INCHIOSTRO, { x: 0.16, y: 1.04, z: 0.67, sz: 0.5, specchio: true });
    f.p('testa', new THREE.SphereGeometry(0.37, 14, 7, 0, 6.3, 0, 1.3), FERRO, { y: 1.05, z: 0.33, rx: -0.2 }).p('testa', box(0.07, 0.24, 0.5, 0.03), q.chiaro, { y: 1.44, z: 0.24, rx: -0.2 });
    f.p('braccioS', lama([[0, 0.14], [0.55, 0.2], [0.55, -0.34], [0.3, -0.4], [0, -0.26]], 0.05), N2, { x: 0.22, y: 0.75, rx: -1.57, specchio: true });
    f.p('manoS', lama([[0, 0.2], [0.5, 0.12], [0.78, -0.12], [0.5, -0.16], [0.56, -0.36], [0.3, -0.3], [0.3, -0.48], [0, -0.34]], 0.05), N, { x: 0.74, y: 0.75, rx: -1.57, specchio: true });
    f.p('extra', lama([[-0.1, 0], [0.1, 0], [0.26, -0.56], [0.08, -0.46], [0, -0.6], [-0.08, -0.46], [-0.26, -0.56]], 0.05), N, { y: 0.6, z: -0.4, rx: 1.4 });
  },
  bombardiere(f, q) {
    umano(f, { pelle: PELLE[0], veste: '#6b4a3a', gambe: '#4a4668', stivali: INCHIOSTRO, guanti: CUOIO, largo: 1.12, testa: 0.44 });
    f.p('busto', giro([[0.3, 0], [0.43, 0.08], [0.41, 0.34], [0.26, 0.44]]), q.base, { y: 0.64, sz: 0.85 });
    volto(f, 1.5, 0.37, { naso: '#e08a6a', ciglia: '#c9501f' });
    f.p('testa', sfera(0.34, 11), '#d8622a', { y: 1.22, z: 0.22, sy: 1.0, sx: 1.2, piatto: true }).p('testa', sfera(0.2, 9), '#d8622a', { x: 0.17, y: 1.36, z: 0.42, sx: 1.4, sy: 0.6, specchio: true });
    f.p('testa', new THREE.SphereGeometry(0.5, 16, 8, 0, 6.3, 0, 1.4), CUOIO, { y: 1.62 }).p('testa', toro(0.13, 0.05, 12), ORO, { x: 0.18, y: 1.86, z: 0.4, rx: -0.5, specchio: true }).p('testa', sfera(0.12, 9), '#9be8ff', { x: 0.18, y: 1.86, z: 0.4, sz: 0.5, specchio: true }, 0.5);
    f.p('extra', sfera(0.3, 12), INCHIOSTRO, { x: 0.2, y: 1.12, z: -0.42 }).p('extra', sfera(0.26, 12), INCHIOSTRO, { x: -0.22, y: 1.02, z: -0.42 });
    f.p('manoD', sfera(0.36, 14), '#33294d', { x: -0.55, y: 0.68, z: 0.32 }).p('manoD', cil(0.1, 0.12, 0.12, 8), FERRO_S, { x: -0.55, y: 1.05, z: 0.32 }).p('manoD', caps(0.03, 0.2, 5), '#e8c48a', { x: -0.55, y: 1.18, z: 0.34, rz: 0.4 }).p('manoD', sfera(0.07, 7), '#ffcf3a', { x: -0.61, y: 1.32, z: 0.34 }, 1);
  },
  bruna(f, q) {
    umano(f, { pelle: PELLE[0], veste: '#7a3b2a', gambe: '#3d3557', stivali: '#4b2b25', guanti: ORO, largo: 1.2, testa: 0.45 });
    f.p('busto', giro([[0.28, 0], [0.45, 0.1], [0.44, 0.36], [0.3, 0.46]]), q.base, { y: 0.62, sz: 0.86 }).p('busto', box(0.42, 0.7, 0.08, 0.03), '#c98a4a', { y: 0.68, z: 0.38 }).p('busto', box(0.86, 0.12, 0.72, 0.05), ORO, { y: 0.6 });
    f.p('braccioS', giro([[0.05, 0.26], [0.26, 0.18], [0.33, 0], [0.3, -0.05], [0.2, 0]], 12), ORO, { x: 0.48, y: 1.06, rz: -0.35, specchio: true }).p('braccioS', sfera(0.12, 8), q.chiaro, { x: 0.52, y: 1.3, specchio: true }, 0.4);
    f.p('manoS', cil(0.16, 0.13, 0.24, 10), ORO, { x: 0.585, y: 0.77, z: 0.03, specchio: true });
    volto(f, 1.5, 0.39, { occhi: '#2b6b3a', cattivo: 0.2, ciglia: '#8c2413', bocca: '#8c3a2a' });
    f.p('testa', new THREE.SphereGeometry(0.51, 16, 10, 0, 6.3, 0, 1.6), '#d63f1e', { y: 1.62, z: -0.05, rx: -0.5 }).p('testa', sfera(0.24, 10), '#d63f1e', { x: 0.14, y: 1.9, z: 0.3, sx: 1.5, sy: 0.6 }).p('testa', toro(0.49, 0.05, 18), ORO, { y: 1.72, z: 0.0, rx: 1.35 });
    for (let i = 0; i < 6; i++) f.p('extra', sfera(0.21 - i * 0.018, 9), i % 2 ? '#f0602c' : '#d63f1e', { x: 0.05 * Math.sin(i), y: 1.62 - i * 0.2, z: -0.55 - Math.sin(i * 0.5) * 0.16 });
    f.p('manoD', cil(0.06, 0.065, 1.7, 8), LEGNO_S, { x: -0.6, y: 0.95, z: 0.1 }).p('manoD', box(0.62, 0.62, 1.02, 0.1), '#8f9bb8', { x: -0.6, y: 1.85, z: 0.1 }).p('manoD', box(0.7, 0.7, 0.16, 0.05), ORO, { x: -0.6, y: 1.85, z: 0.5 }).p('manoD', box(0.7, 0.7, 0.16, 0.05), ORO, { x: -0.6, y: 1.85, z: -0.3 }).p('manoD', box(0.66, 0.26, 0.3, 0.05), '#ffb13d', { x: -0.6, y: 1.85, z: 0.1 }, 1);
  },
  vesper(f, q) {
    umano(f, { pelle: PELLE[1], veste: q.base, gambe: '#2e2a4e', stivali: q.scuro, guanti: '#e9e4ff', largo: 0.88 });
    f.p('busto', giro([[0.24, 0], [0.37, 0.06], [0.35, 0.3], [0.2, 0.42]]), '#e9e4ff', { y: 0.68, sz: 0.86 }).p('busto', sfera(0.1, 8), ORO, { y: 1.0, z: 0.3 }, 0.6).p('anca', giro([[0.24, 0.34], [0.44, 0], [0.38, 0]], 12), q.scuro, { y: 0.36 });
    volto(f, 1.5, 0.39, { occhi: '#6a3fd0', cattivo: 0.14, ciglia: '#b9b6e6', bocca: '#7a3527' });
    f.p('testa', new THREE.SphereGeometry(0.52, 16, 10, 0, 6.3, 0, 1.65), '#e6e3ff', { y: 1.62, z: -0.05, rx: -0.45 }).p('testa', sfera(0.26, 10), '#e6e3ff', { x: -0.2, y: 1.8, z: 0.32, sx: 1.2, sy: 0.55, rz: 0.4 });
    f.p('testa', lama([[0, 0], [0.16, 0.12], [0.52, 0.5], [0.14, 0.34]], 0.05), ORO, { x: 0.42, y: 1.6, z: 0.1, specchio: true }, 0.35);
    for (let i = 0; i < 6; i++) f.p('extra', sfera(0.22 - i * 0.02, 9), i % 2 ? '#c9c4f5' : '#e6e3ff', { x: 0.12 * Math.sin(i * 0.9), y: 1.62 - i * 0.21, z: -0.46 - i * 0.035, sx: 1.25 });
    f.p('extra', lama([[0, 0], [0.3, 0.1], [0.75, -0.3], [0.55, -0.35], [0.65, -0.75], [0.4, -0.65], [0.38, -1.0], [0.1, -0.7]], 0.05), q.chiaro, { x: 0.08, y: 1.2, z: -0.34, ry: 0.35, specchio: true });
    f.p('manoS', toro(0.68, 0.06, 18, 2.6), ORO, { x: 0.5, y: 0.66, z: -0.38, ry: -1.57 }).p('manoS', cil(0.014, 0.014, 1.3, 4), '#b8f4ff', { x: 0.5, y: 0.66, z: 0.0 }, 1).p('manoS', sfera(0.12, 8), q.chiaro, { x: 0.5, y: 0.66, z: 0.3 }, 0.7);
  },
  balestra(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 1.05, 0, 'anca').osso('testa', 0, 1.2, 0, 'busto');
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; f.p('anca', box(0.2, 1.15, 0.2, 0.05), LEGNO, { x: Math.cos(a) * 0.5, y: 0.5, z: Math.sin(a) * 0.5, rx: -Math.sin(a) * 0.35, rz: Math.cos(a) * 0.35 }); }
    f.p('anca', cil(0.5, 0.62, 0.22, 10), LEGNO_S, { y: 0.96 }).p('anca', toro(0.56, 0.07, 14), q.base, { y: 0.98, rx: 1.57 }).p('anca', cil(0.82, 0.9, 0.16, 12), '#8b8fa3', { y: 0.08 });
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
    f.p('testa', giro([[0.3, -0.05], [1.12, -0.12], [1.28, 0.06], [1.12, 0.42], [0.7, 0.85], [0, 1.02]], 18), q.base, { y: 1.22 }).p('testa', giro([[0, 0], [1.1, -0.06]], 14), '#f3c79a', { y: 1.12, rx: Math.PI, sy: 0.3 });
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
  /** torre di guardia: basamento di pietra e gambe di legno incrociate */
  vedetta(f, q) {
    f.osso('anca', 0, 0, 0);
    f.p('anca', cil(1.0, 1.14, 0.5, 9), PIETRA_S, { y: 0.25 }).p('anca', cil(0.86, 0.98, 0.3, 9), PIETRA, { y: 0.6 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) f.p('anca', box(0.24, 2.5, 0.24, 0.06), LEGNO, { x: a * 0.56, y: 1.85, z: b * 0.56, rx: b * -0.07, rz: a * 0.07 });
    for (const s of [-1, 1]) for (const r of [-1, 1]) f.p('anca', box(0.13, 1.75, 0.1, 0.04), LEGNO_S, { y: 1.75, z: s * 0.62, rz: r * 0.72 }).p('anca', box(0.1, 1.75, 0.13, 0.04), LEGNO_S, { x: s * 0.62, y: 1.75, rx: r * 0.72 });
    f.p('anca', box(1.75, 0.2, 1.75, 0.07), LEGNO, { y: 3.1 }).p('anca', box(1.62, 0.06, 1.62, 0.02), q.base, { y: 3.23 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) f.p('anca', box(0.18, 0.75, 0.18, 0.05), LEGNO_S, { x: a * 0.8, y: 3.5, z: b * 0.8 }).p('anca', sfera(0.13, 7), ORO, { x: a * 0.8, y: 3.92, z: b * 0.8 });
    for (const s of [-1, 1]) f.p('anca', box(1.55, 0.12, 0.1, 0.04), LEGNO, { y: 3.66, z: s * 0.8 }).p('anca', box(0.1, 0.12, 1.55, 0.04), LEGNO, { x: s * 0.8, y: 3.66 });
    for (const x of [-0.42, 0.42]) f.p('anca', lama([[-0.27, 0.3], [0.27, 0.3], [0.25, -0.1], [0, -0.38], [-0.25, -0.1]], 0.07), x < 0 ? q.base : q.chiaro, { x, y: 3.42, z: 0.9 }).p('anca', sfera(0.08, 7), ORO, { x, y: 3.46, z: 0.97 });
    f.p('anca', cil(0.04, 0.04, 1.7, 5), LEGNO_S, { x: -0.8, y: 4.5, z: -0.8 }).p('anca', lama([[0, 0], [1.0, -0.16], [0.72, -0.32], [1.0, -0.52], [0, -0.66]], 0.04), q.base, { x: -0.78, y: 5.3, z: -0.8 });
  },
  /** fortino basso e largo, con la palizzata a punta */
  baluardo(f, q) {
    f.osso('anca', 0, 0, 0);
    f.p('anca', cil(1.62, 1.8, 0.5, 8), PIETRA_S, { y: 0.25 }).p('anca', cil(1.36, 1.52, 1.0, 8), PIETRA, { y: 0.9 }).p('anca', cil(1.24, 1.24, 0.1, 8), q.base, { y: 1.42 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.1, h = 1.35 + (i % 3) * 0.12; f.p('anca', cil(0.2, 0.22, h, 7), i % 2 ? LEGNO : '#b87a43', { x: Math.cos(a) * 1.5, y: 0.75 + h / 2, z: Math.sin(a) * 1.5 }).p('anca', new THREE.ConeGeometry(0.2, 0.34, 7), '#e6bd84', { x: Math.cos(a) * 1.5, y: 0.92 + h, z: Math.sin(a) * 1.5 }); }
    f.p('anca', toro(1.6, 0.1, 22), q.base, { y: 1.15, rx: 1.57 }).p('anca', toro(1.64, 0.07, 22), CUOIO, { y: 1.72, rx: 1.57 });
    f.p('anca', cil(0.6, 0.6, 0.12, 18), FERRO_S, { y: 1.42, z: 1.72, rx: 1.45 }).p('anca', cil(0.48, 0.48, 0.14, 18), q.chiaro, { y: 1.43, z: 1.74, rx: 1.45 }).p('anca', sfera(0.18, 9), ORO, { y: 1.44, z: 1.82, sz: 0.6 });
    for (const s of [-1, 1]) f.p('anca', sfera(0.24, 9), INCHIOSTRO, { x: s * 0.78, y: 1.68, z: 0.35 }).p('anca', sfera(0.24, 9), INCHIOSTRO, { x: s * 0.8, y: 1.68, z: -0.15 });
  },
  /** la rocca: gradoni a sei lati, bracieri accesi e un cristallo che è il suo cuore */
  rocca(f, q) {
    f.osso('anca', 0, 0, 0);
    f.p('anca', cil(1.98, 2.14, 0.45, 6), PIETRA_S, { y: 0.22, ry: 0.52 }).p('anca', cil(1.62, 1.86, 1.35, 6), PIETRA, { y: 1.1, ry: 0.52 }).p('anca', cil(1.78, 1.66, 0.26, 6), PIETRA_S, { y: 1.88, ry: 0.52 }).p('anca', cil(1.62, 1.62, 0.1, 6), q.base, { y: 2.03, ry: 0.52 });
    f.p('anca', cil(1.0, 1.16, 0.75, 6), PIETRA, { y: 2.36, ry: 0.52 }).p('anca', cil(1.14, 1.02, 0.2, 6), PIETRA_S, { y: 2.78, ry: 0.52 }).p('anca', cil(1.0, 1.0, 0.08, 6), q.base, { y: 2.91, ry: 0.52 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 1.72, z = Math.sin(a) * 1.72;
      f.p('anca', box(0.5, 2.5, 0.5, 0.1), i % 2 ? PIETRA_S : '#c4b5a4', { x, y: 1.25, z, ry: -a }).p('anca', cil(0.36, 0.2, 0.24, 8), FERRO_S, { x, y: 2.6, z }).p('anca', new THREE.ConeGeometry(0.24, 0.6, 7), '#ffb13d', { x, y: 2.98, z }, 1).p('anca', new THREE.ConeGeometry(0.13, 0.36, 6), '#fff0b8', { x, y: 2.9, z: z + 0.09 }, 1);
    }
    f.p('anca', giro([[0, 0], [0.42, 0], [0.42, 0.55], [0, 0.95]], 10), INCHIOSTRO, { y: 0.4, z: 1.52, sz: 0.35 });
    f.p('anca', lama([[0, 0.5], [0.3, 0.1], [0.2, -0.4], [-0.2, -0.4], [-0.3, 0.1]], 0.18), q.chiaro, { y: 1.62, z: 1.72 }, 0.8);
    for (const s of [-1, 1]) f.p('anca', box(0.5, 1.1, 0.07, 0.03), q.base, { x: s * 0.92, y: 1.2, z: 1.5, ry: s * 0.28 });
  },
};

/** dove poggia i piedi la guardia */
export const ALTEZZA_TORRE = { vedetta: 3.26, baluardo: 1.47, rocca: 2.95 };

// ---------- materiali ----------

let gradini: THREE.DataTexture | undefined;
function rampa() {
  if (!gradini) {
    gradini = new THREE.DataTexture(new Uint8Array([120, 120, 178, 228, 255, 255]), 6, 1, THREE.RedFormat);
    gradini.minFilter = gradini.magFilter = THREE.NearestFilter; gradini.needsUpdate = true;
  }
  return gradini;
}
export interface Uni { lampo: { value: number }; gelo: { value: number }; svanisce: { value: number }; tinta: { value: THREE.Color } }
export function materiale(): { m: THREE.MeshToonMaterial; u: Uni } {
  const u: Uni = { lampo: { value: 0 }, gelo: { value: 0 }, svanisce: { value: 0 }, tinta: { value: new THREE.Color('#ffffff') } };
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampa() });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLampo: u.lampo, uGelo: u.gelo, uTinta: u.tinta });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float luce; varying float vLuce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLuce = luce;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLuce; uniform float uLampo, uGelo; uniform vec3 uTinta;')
      .replace('#include <opaque_fragment>', `
      float bordo = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
      outgoingLight += bordo * smoothstep(-0.2, 0.7, normal.y) * vec3(0.55, 0.5, 0.42);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.5, vLuce);
      float gr = dot(outgoingLight, vec3(0.3, 0.55, 0.15));
      outgoingLight = mix(outgoingLight, vec3(0.28, 0.62, 0.95) * (0.45 + gr) + bordo * 0.7, uGelo * 0.85);
      outgoingLight = mix(outgoingLight, uTinta, uLampo);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'figura';
  return { m, u };
}
export const uContorno = { value: 0.045 };
export function materialeContorno(colore = INCHIOSTRO) {
  const m = new THREE.MeshBasicMaterial({ color: colore, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSpess = uContorno;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 liscia; uniform float uSpess;').replace('#include <begin_vertex>', 'vec3 transformed = position + liscia * uSpess;');
  };
  m.customProgramCacheKey = () => 'contorno';
  return m;
}
export const contorno = materialeContorno();

/** pezzi speciali delle supreme, che non sono carte */
export function speciale(id: 'martello' | 'falco' | 'freccia' | 'bomba' | 'rovine', lato: Lato) {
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
  else for (let i = 0; i < 11; i++) { const a = i * 2.4, d = i ? 0.55 + (i % 3) * 0.32 : 0; f.p('anca', sasso(0.5 - (i % 4) * 0.07, i + 1), ['#d8cbb8', '#b3a294', '#efe4d2'][i % 3], { x: Math.cos(a) * d, y: 0.18 + (i % 2) * 0.12, z: Math.sin(a) * d, piatto: true }); if (i === 5) f.p('anca', box(0.12, 1.3, 0.12, 0.03), LEGNO_S, { x: 0.3, y: 0.7, rz: 0.4 }).p('anca', box(0.5, 0.6, 0.04, 0.02), q.scuro, { x: 0.02, y: 1.0, rz: 0.4 }); }
  return { g: f.geometria(), f };
}

const pronte = new Map<string, { g: THREE.BufferGeometry; f: Fig }>();
export function figura(id: IdFigura, lato: Lato) {
  const k = id + lato;
  let r = pronte.get(k);
  if (!r) { const f = new Fig(); FIGURE[id](f, SQUADRA[lato]); r = { g: f.geometria(), f }; pronte.set(k, r); }
  return r;
}

export interface Modello { radice: THREE.Group; mesh: THREE.SkinnedMesh; ossa: Partial<Record<Osso, THREE.Bone>>; riposo: Partial<Record<Osso, THREE.Vector3>>; u: Uni; butta: () => void }
export const modello = (id: IdFigura, lato: Lato) => monta(figura(id, lato));
export function monta({ g, f }: { g: THREE.BufferGeometry; f: Fig }): Modello {
  const ossa: Modello['ossa'] = {}, riposo: Modello['riposo'] = {}, lista: THREE.Bone[] = [];
  f.ossa.forEach((o) => {
    const b = new THREE.Bone(), pp = o.padre >= 0 ? f.ossa[o.padre].p : new THREE.Vector3();
    b.position.copy(o.p).sub(pp); b.rotation.order = 'YXZ';
    if (o.padre >= 0) lista[o.padre].add(b);
    lista.push(b); ossa[o.nome] = b; riposo[o.nome] = b.position.clone();
  });
  const { m, u } = materiale(), mesh = new THREE.SkinnedMesh(g, m), c = new THREE.SkinnedMesh(g, contorno), radice = new THREE.Group();
  radice.add(lista[0]); radice.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(lista);
  for (const x of [mesh, c]) { x.bind(sk, new THREE.Matrix4()); x.frustumCulled = false; radice.add(x); }
  mesh.castShadow = true;
  return { radice, mesh, ossa, riposo, u, butta: () => { m.dispose(); sk.dispose(); radice.removeFromParent(); } };
}
