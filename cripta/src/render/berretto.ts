// Il berretto da camionista di Barrù: davanti nero e alto, dietro in rete color crema, visiera
// curva con le cuciture bianche e la toppa ovale con la scritta "Barrù" a mano (di fantasia).
// Lo porta il gigante e, vinto il premio, qualsiasi eroe.
import * as THREE from 'three';
import type { Kit } from './models';
import { curve, decal, loft, oval, sheet, stroke, type V3 } from './forme-corpi';

export const CREMA = '#efe4c8';
const NERO = '#30323a';

type P2 = readonly [number, number];
/** le lettere di "Barrù" come tratti di penna (larghe 5,7 e alte 2) */
const PENNA: readonly (readonly P2[])[] = [
  [[0.22, 0.02], [0.36, 1], [0.52, 1.95]],
  [[0.1, 1.72], [0.7, 2.08], [1.2, 1.78], [1.0, 1.25], [0.45, 1.06]],
  [[0.45, 1.06], [1.15, 1.02], [1.36, 0.5], [0.95, 0.02], [0.05, 0.12]],
  [[2.42, 0.86], [2.05, 1.02], [1.66, 0.62], [1.74, 0.12], [2.1, 0.06], [2.38, 0.5]],
  [[2.46, 1.0], [2.36, 0.4], [2.5, 0.03], [2.8, 0.3]],
  [[2.8, 0.3], [2.98, 1.05], [3.06, 0.8], [3.36, 0.84], [3.32, 0.25], [3.48, 0.03], [3.72, 0.3]],
  [[3.72, 0.3], [3.9, 1.05], [3.98, 0.8], [4.28, 0.84], [4.24, 0.25], [4.4, 0.03], [4.62, 0.3]],
  [[4.62, 0.3], [4.76, 1.0], [4.68, 0.3], [4.92, 0.02], [5.24, 0.36], [5.36, 1.0]],
  [[5.36, 1.0], [5.26, 0.3], [5.42, 0.03], [5.75, 0.3]],
  [[4.78, 1.78], [5.16, 1.34]],
];

/** La scritta, centrata, larga `w`: ogni tratto si vede da tutt'e due i lati (la penna va e viene). */
export function scritta(w: number, color: string, lift: number, t = 0.24): THREE.BufferGeometry[] {
  const s = w / 5.75;
  return PENNA.map((l) => {
    const pts = (l.length > 2 ? curve(l.map(([x, y]) => [x, y, 0] as V3), (l.length - 1) * 2) : l.map(([x, y]) => [x, y, 0] as V3)).map(([x, y]) => [(x + y * 0.12 - 3) * s, (y - 0.95) * s] as [number, number]);
    const o = stroke(pts, t * s, 0.7, 0.7);
    const n = pts.length;
    const c = new THREE.Color(color);
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    for (const [x, y] of o) pos.push(x, y, lift), col.push(c.r, c.g, c.b);
    for (let i = 0; i < n - 1; i++) {
      const a = i, b = i + 1, d = 2 * n - 2 - i, e = 2 * n - 1 - i;
      idx.push(a, e, d, a, d, b, a, d, e, a, b, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.userData.piatto = true;
    return g;
  });
}

/** Un dettaglio minuto: il contorno scuro lo salta (lo soffocherebbe, e costa il doppio dei triangoli). */
export function minuto(m: THREE.Mesh): THREE.Mesh {
  m.geometry.userData.piatto = true;
  return m;
}

/** Un disegno piatto (x, y, rilievo) steso su una superficie curva. */
export function stendi(g: THREE.BufferGeometry, f: (x: number, y: number, lift: number) => V3): THREE.BufferGeometry {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** Il berretto attorno a una testa di raggio R (centro nell'origine). `gonfio`: quanto è largo rispetto alla testa; `tesa`: lunghezza della visiera. */
export function berretto(k: Kit, R: number, gonfio = 1.12, tesa = 1): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.36;
  /** punto della calotta: azimut (0 = davanti), t da 0 (orlo) a 1 (cima) */
  const cap = (az: number, t: number, lift = 0): V3 => {
    const e = Math.min(1, Math.max(0, t)) * Math.PI * 0.5;
    const front = Math.max(0, Math.cos(az));
    // il davanti è rigido e alto, il dietro scende tondo sulla nuca
    const r = (gonfio + lift) * Math.pow(Math.cos(e), 0.62);
    const h = (0.88 + front * 0.12 + lift) * Math.pow(Math.sin(e), 0.92);
    return [Math.sin(az) * r * R, (y0 - (1 - front) * (1 - t) * 0.12 + h) * R, (Math.cos(az) * r * 1.02 - 0.03) * R];
  };
  const q = 1.5;
  // davanti: due pannelli neri con la cucitura in mezzo
  g.add(k.geo(sheet((u, v) => cap(-q + u * q * 2, v * 0.985), 12, 7, 0.05 * R, NERO, (u, v) => (0.8 + v * 0.55) * (Math.abs(u - 0.5) < 0.03 ? 0.7 : 1))));
  // dietro: rete crema, coi fori a quinconce: piccoli rombi scuri, non un reticolo di righe
  g.add(k.geo(sheet((u, v) => cap(q + u * (Math.PI * 2 - q * 2), v * 0.985), 12, 6, 0.05 * R, CREMA, (_u, v) => 0.84 + v * 0.2)));
  for (let j = 0; j < 7; j++) {
    const n = 15 - j;
    for (let i = 0; i < n; i++) {
      const a = q + ((i + 0.5 + (j % 2) * 0.25) / n) * (Math.PI * 2 - q * 2), t = 0.14 + j * 0.1;
      const w = 0.062 / Math.cos(t * 1.35);
      if (Math.abs(a - Math.PI) < 0.42 && t < 0.36) continue;
      g.add(k.geo(stendi(decal([[-w, 0], [0, -0.034], [w, 0], [0, 0.034]], () => 0, 0.016, '#a8987a'), (x, y, l) => cap(a + x, t + y, l))));
    }
  }
  // nastri che coprono le giunte, orlo e bottone
  const nastro = (pts: V3[], w: number, c: string) => g.add(k.loft(pts.map((p) => ({ p, w: w * R, d: w * 0.55 * R })), c, undefined, { seg: 5, side: [0, 0, 1] }));
  for (const s of [-1, 1]) nastro([0, 0.2, 0.4, 0.6, 0.8, 0.97].map((t) => cap(s * q, t, 0.012)), 0.05, '#3c3e48');
  g.add(k.loft(Array.from({ length: 21 }, (_, i) => { const a = q + (i / 20) * (Math.PI * 2 - q * 2); return { p: cap(a, 0.02, 0.02), w: 0.055 * R, d: 0.03 * R }; }), '#3c3e48', undefined, { seg: 5, side: [0, 1, 0] }));
  g.add(k.loft([{ p: [0, (y0 + 0.86) * R, -0.03 * R], w: 0.12 * R }, { p: [0, (y0 + 0.93) * R, -0.03 * R], w: 0.09 * R, l: 1.3 }], '#3c3e48', undefined, { seg: 8 }));
  // la mezzaluna aperta dietro, con la cinghietta e i suoi bottoncini
  const dietro = (x: number, y: number, l: number): V3 => cap(Math.PI + x / gonfio, y / 1.15, l);
  g.add(k.geo(stendi(decal([[-0.36, 0.05], [0.36, 0.05], [0.31, 0.24], [0.16, 0.38], [-0.16, 0.38], [-0.31, 0.24]], () => 0, 0.03, '#33221a'), dietro)));
  g.add(k.loft([-0.38, -0.2, 0, 0.2, 0.38].map((x) => ({ p: dietro(x, 0.07, 0.055), w: 0.07 * R, d: 0.025 * R })), '#4a4c56', undefined, { seg: 5, side: [0, 1, 0] }));
  for (const x of [-0.22, -0.08, 0.08, 0.22]) g.add(minuto(k.loft([{ p: dietro(x, 0.07, 0.07), w: 0.026 * R }, { p: dietro(x, 0.07, 0.1), w: 0.02 * R }], '#9a9ca8', undefined, { seg: 5 })));
  // visiera: larga, curva verso il basso ai lati
  const vis = (u: number, v: number, l = 0): V3 => {
    const a = (u - 0.5) * 2;
    const w = 0.93 - v * v * 0.2;
    const x = a * w;
    const z0 = Math.sqrt(Math.max(0, gonfio * gonfio - x * x)) * 1.02 - 0.06;
    return [x * R, (y0 + 0.05 - a * a * 0.3 - v * 0.2 * tesa + v * v * 0.04 + l) * R, (z0 + v * (0.86 - a * a * 0.3) * tesa) * R];
  };
  g.add(k.geo(sheet((u, v) => vis(u, 1 - v, 0.035), 10, 4, 0.06 * R, NERO, (u, v) => (0.86 + Math.sin(u * Math.PI) * 0.3) * (v < 0.05 ? 0.8 : 1))));
  // cuciture bianche: punti staccati, tre file che seguono la curva
  for (const v of [0.28, 0.54, 0.8]) for (let i = 0; i < 9; i++) {
    const u = 0.1 + i * 0.089;
    g.add(minuto(k.loft([u, u + 0.03, u + 0.06].map((x) => ({ p: vis(x, v, 0.042), w: 0.017 * R, d: 0.012 * R })), '#f6f2ea', undefined, { seg: 4, a: 0, b: 0 })));
  }
  // orlo consumato: qualche filo chiaro che scappa
  for (let i = 0; i < 9; i++) {
    const u = 0.14 + i * 0.09;
    const a = vis(u, 0.98, 0.005), b = vis(u + ((i % 3) - 1) * 0.016, 1.05 + (i % 2) * 0.03, -0.01);
    g.add(minuto(k.loft([{ p: a, w: 0.03 * R }, { p: b, w: 0.008 * R }], i % 2 ? '#8e909c' : '#b9bac4', undefined, { seg: 4, a: 0, b: 0 })));
  }
  // la toppa: bordo crema, fondo nero, filetto e scritta
  const top = (x: number, y: number, l: number): V3 => cap(x / gonfio, 0.4 + y / 1.35, l);
  const toppa = (geo: THREE.BufferGeometry) => g.add(k.geo(stendi(geo, top)));
  toppa(decal(oval(0, 0, 0.68, 0.43, 2.1, 18), () => 0, 0.03, CREMA));
  toppa(decal(oval(0, 0, 0.6, 0.355, 2.1, 18), () => 0, 0.048, '#15151a'));
  for (const s of scritta(0.98, '#fff6dc', 0.068, 0.34)) toppa(s);
  return g;
}

/** Imbottitura a sbuffi: anelli stretti e scuri nelle cuciture, larghi e chiari sul colmo. */
export function sbuffi(k: Kit, pts: readonly { p: V3; w: number; d?: number }[], n: number, color: string, o: { seg?: number; side?: V3; gonfia?: number; folds?: number } = {}): THREE.Mesh {
  const N = n * 4;
  const G = o.gonfia ?? 0.1;
  const at1 = (u: number) => {
    const f = u * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const a = pts[i], b = pts[i + 1], m = f - i;
    return { p: a.p.map((v, j) => v + (b.p[j] - v) * m) as unknown as V3, w: a.w + (b.w - a.w) * m, d: (a.d ?? a.w) + ((b.d ?? b.w) - (a.d ?? a.w)) * m };
  };
  // la luce viene dall'alto: ogni sbuffo è chiaro sopra e scuro sotto
  const down = pts[0].p[1] > pts[pts.length - 1].p[1];
  return k.geo(loft(Array.from({ length: N + 1 }, (_, i) => {
    const r = at1(i / N);
    const q = i % 4;
    const e = [-G * 0.8, G * 0.55, G, G * 0.6][q];
    const l = down ? [0.42, 1.5, 1.2, 0.78][q] : [0.42, 0.78, 1.2, 1.5][q];
    return { p: r.p, w: r.w * (1 + e), d: r.d * (1 + e), l, f: q === 0 ? 0.035 : 0.02 };
  }), color, { seg: o.seg ?? 14, side: o.side, folds: o.folds ?? 7 }));
}
