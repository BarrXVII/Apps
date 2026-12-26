// La felpa del Gigante del Tramonto: lo stemma (di fantasia: un sole-pallone sopra la scritta AURA), i
// lacci e il cappuccio abbassato. La porta Avrà Aura e, vinta la partita, qualsiasi eroe.
import * as THREE from 'three';
import type { Kit } from './models';
import { limb } from './mostri';
import { minuto } from './berretto';
import { curve, decal, oval, ribbon, type V3 } from './forme-corpi';

export const FELPA = '#5b3aa6';
export const FELPA_S = '#41287c';
export const SOLE = '#ffc52e';
const BIANCO = '#f7f2ea';

type P2 = [number, number];
/** "AURA" a tratti, lettere alte 1 */
const LETTERE: { w: number; t: P2[][] }[] = [
  { w: 0.86, t: [[[0, 0], [0.4, 1]], [[0.4, 1], [0.8, 0]], [[0.16, 0.34], [0.64, 0.34]]] },
  { w: 0.84, t: [[[0.06, 1], [0.06, 0.34], [0.18, 0.08], [0.38, 0.02]], [[0.38, 0.02], [0.58, 0.08], [0.7, 0.34], [0.7, 1]]] },
  { w: 0.76, t: [[[0.06, 0], [0.06, 1]], [[0.06, 0.96], [0.48, 0.94], [0.58, 0.72], [0.44, 0.5], [0.06, 0.48]], [[0.3, 0.48], [0.62, 0]]] },
  { w: 0.86, t: [[[0, 0], [0.4, 1]], [[0.4, 1], [0.8, 0]], [[0.16, 0.34], [0.64, 0.34]]] },
];

/** Lo stemma sul petto, centrato in `cy`, raggio `r`: il sole-pallone con le cuciture e il nome sul nastro. */
export function stemma(k: Kit, z: (x: number, y: number) => number, cy: number, r: number, lift = 0.006): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const d = (pts: P2[], l: number, c: string, s?: (x: number, y: number) => number) => out.push(minuto(k.geo(decal(pts, z, lift + l, c, s))));
  const riga = (pts: P2[], t: number, l: number, c: string) => out.push(minuto(k.geo(ribbon(pts, t, z, lift + l, c, 1, 1))));
  const P = (x: number, y: number): P2 => [x * r, cy + y * r];
  // raggi: una corona di punte bianche e oro
  const punte = (a: number, b: number): P2[] => Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * Math.PI * 2 + Math.PI / 28; const e = i % 2 ? a : b; return P(Math.cos(q) * e, 0.16 + Math.sin(q) * e); });
  d(punte(1.16, 1.42), 0, BIANCO);
  d(punte(1.02, 1.26), 0.003, SOLE);
  d(oval(0, cy + 0.16 * r, r, r, 2, 26), 0.006, SOLE, (_x, y) => 0.82 + ((y - cy) / r) * 0.22 + 0.1);
  // le cuciture del pallone
  const arco = (f: (t: number) => P2, n = 8) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  riga(arco((t) => P(Math.sin((t - 0.5) * 2.2) * 0.12, 1.12 - t * 1.92)), 0.085 * r, 0.009, FELPA);
  for (const s of [-1, 1]) riga(arco((t) => { const a = (t - 0.5) * 2.1; return P(s * (1.02 - Math.cos(a) * 0.62), 0.16 + Math.sin(a) * 0.84); }), 0.075 * r, 0.009, FELPA);
  riga(arco((t) => P(-0.97 + t * 1.94, 0.34 + Math.sin(t * Math.PI) * 0.13)), 0.075 * r, 0.009, FELPA);
  // il nastro col nome
  const nastro = (w: number, h: number): P2[] => [P(-w, -0.62 - h), P(0, -0.74 - h), P(w, -0.62 - h), P(w + 0.16, -0.6), P(w, -0.62 + h), P(0, -0.74 + h), P(-w, -0.62 + h), P(-w - 0.16, -0.6)];
  d(nastro(1.52, 0.45), 0.012, SOLE);
  d(nastro(1.46, 0.37), 0.015, BIANCO);
  const tot = LETTERE.reduce((a, l) => a + l.w, 0), H = 0.5;
  let x = -tot / 2;
  for (const l of LETTERE) {
    for (const t of l.t) riga(t.map(([u, v]) => { const X = (x + u + 0.04) * 0.74; return P(X, -0.98 + v * H + Math.abs(X) * 0.08); }), 0.13 * r, 0.018, FELPA_S);
    x += l.w;
  }
  return out;
}

/** I due lacci, con il nodo in fondo: `da` è dove escono dal cappuccio, `a` dove finiscono. */
export function lacci(k: Kit, on: (x: number, y: number, l: number) => V3, x: number, da: number, a: number, w: number, lift = 0.02): THREE.Mesh[] {
  return [-1, 1].flatMap((s) => {
    const giu = a + (s > 0 ? 0 : (da - a) * 0.12);
    const pts: V3[] = [on(s * x * 0.8, da, lift), on(s * x * 1.15, (da * 2 + giu) / 3, lift), on(s * x * 0.95, (da + giu * 2) / 3, lift), on(s * x * 1.1, giu, lift)];
    const f = pts[3];
    return [limb(k, pts, [w], '#8a66d6', { seg: 5, n: 8 }), minuto(k.loft([{ p: [f[0], f[1] + w, f[2]], w: w * 1.5 }, { p: [f[0], f[1] - w * 1.2, f[2]], w: w * 1.7 }, { p: [f[0], f[1] - w * 4.5, f[2]], w: w * 1.25, l: 1.2 }], '#8a66d6', undefined, { seg: 5 }))];
  });
}

/** Il cappuccio abbassato: un bordo di stoffa doppia attorno al collo e la sacca sulla schiena. */
export function cappuccioGiuFelpa(k: Kit, meta: readonly V3[], w: number, sacca: { y: number; z: number; w: number }, c = FELPA): THREE.Mesh[] {
  const N = 28;
  const giro = curve([...meta, ...meta.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z] as V3)], N);
  const spesso = (i: number) => 0.62 + Math.sin((i / N) * Math.PI) * 0.62;
  const S = sacca;
  return [
    k.loft([{ p: [0, S.y + 0.02, S.z + 0.05], w: S.w * 0.92, d: S.w * 0.5, l: 1.05, f: 0.02 }, { p: [0, S.y - S.w * 0.35, S.z], w: S.w, d: S.w * 0.52, l: 0.95, f: 0.03 }, { p: [0, S.y - S.w * 0.85, S.z + 0.01], w: S.w * 0.8, d: S.w * 0.4, l: 0.8, f: 0.04 }, { p: [0, S.y - S.w * 1.3, S.z + 0.05], w: S.w * 0.36, d: S.w * 0.2, l: 0.66 }], c, undefined, { seg: 16, folds: 5 }),
    // l'interno in ombra, e il bordo con la piega
    k.loft(giro.map((p, i) => ({ p, w: w * spesso(i), d: w * 0.82 * spesso(i), l: 1 + ((i % 3) - 1) * 0.07 })), c, undefined, { seg: 9, side: [0, 1, 0] }),
    k.loft(giro.map(([x, y, z], i) => { const e = spesso(i); return { p: [x * 0.86, y + w * 0.62 * e, z * 0.86 - 0.004] as V3, w: w * 0.4 * e, d: w * 0.42 * e, l: 1.22 }; }), c, undefined, { seg: 6, side: [0, 1, 0] }),
  ];
}
