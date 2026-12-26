/** Tollo com'è: strade, case, muri, scale e quote. Mappa © OpenStreetMap contributors (ODbL), quote dai Terrain Tiles.
 *  x va a est, z a sud, in metri veri. L'altezza 0 è a 130 metri sul mare. */
import grezzo from './tollo.json?raw';
export type P2 = [number, number];
interface Dati { h: string; l: number[]; case: [number[], number, number, number, number, number, number, number, string][]; vie: [number[], number, number, string][]; scale: [number[], number, number, number, number, string][]; muri: [number[], number][]; colle: number[]; aree: [number[], number, string][]; alberi: number[]; lampioni: number[]; panchine: number[] }
const D = JSON.parse(grezzo) as Dati;
const punti = (l: number[]): P2[] => { const r: P2[] = []; for (let i = 0; i < l.length; i += 2) r.push([l[i] / 10, l[i + 1] / 10]); return r; };
export const PX = 330, PZ = 252, HX = PX * 2 + 1, HZ = PZ * 2 + 1;
/** Una quota al metro, in metri. */
export const QUOTE = (() => { const b = atob(D.h), o = new Float32Array(HX * HZ); let i = 0; for (let j = 0; j < HZ; j++) { let v = 0; for (let k = 0; k < HX; k++) { let d = b.charCodeAt(i++); if (d === 127) { v = b.charCodeAt(i) | (b.charCodeAt(i + 1) << 8); if (v > 32767) v -= 65536; i += 2; } else { if (d > 127) d -= 256; v += d; } o[j * HX + k] = v / 50; } } return o; })();
export function quota(x: number, z: number) {
  const a = Math.min(HX - 1.001, Math.max(0, x + PX)), b = Math.min(HZ - 1.001, Math.max(0, z + PZ)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * HX + i;
  return (QUOTE[k] * (1 - u) + QUOTE[k + 1] * u) * (1 - v) + (QUOTE[k + HX] * (1 - u) + QUOTE[k + HX + 1] * u) * v;
}
/** Le colline intorno, un punto ogni 40 metri. */
export const LARGO_N = 49, LARGO_P = 40, quotaLarga = (i: number, j: number) => D.l[j * LARGO_N + i] / 10;
export interface Edificio { q: P2[]; h: number; mh: number; tetto: number; ct: number; c: number; piani: number; k: number; nome: string; x: number; z: number; r: number }
/** `k`: 0 casa, 1 capannone, 2 tettoia, 3 torre dell'acqua, 4 chiesa, 5 campanile, 6 municipio. */
export const EDIFICI: Edificio[] = D.case.map(([l, h, mh, tetto, ct, c, piani, k, nome]) => { const q = punti(l), x = q.reduce((s, p) => s + p[0], 0) / q.length, z = q.reduce((s, p) => s + p[1], 0) / q.length; return { q, h: h / 10, mh: mh / 10, tetto, ct, c, piani, k, nome, x, z, r: Math.max(...q.map((p) => Math.hypot(p[0] - x, p[1] - z))) }; });
export interface Via { q: P2[]; m: number; s: number; nome: string }
/** `m` è mezza larghezza; `s`: 0 asfalto, 1 lastricato, 2 cemento, 3 terra. */
export const VIE: Via[] = D.vie.map(([l, m, s, nome]) => ({ q: punti(l), m: m / 10, s, nome }));
export interface Scala { q: P2[]; m: number; n: number; da: number; al: number; nome: string }
export const SCALE: Scala[] = D.scale.map(([l, m, n, da, al, nome]) => ({ q: punti(l), m: nome.includes('Mauro') ? 2.4 : m / 10, n, da: da / 100, al: al / 100, nome }));
export const MURI = D.muri.map(([l, k]) => ({ q: punti(l), k })), COLLE = punti(D.colle), AREE = D.aree.map(([l, k, nome]) => ({ q: punti(l), k, nome }));
export const ALBERI = punti(D.alberi), LAMPIONI = punti(D.lampioni), PANCHINE = punti(D.panchine);
export function dentroPoli(q: P2[], x: number, z: number) { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; } return r; }
/** Distanza da un tratto. */
export function daTratto(x: number, z: number, a: P2, b: P2) { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
/** Passa ogni cella di un metro a meno di `m` da una linea. */
export function lungo(q: P2[], m: number, f: (i: number, j: number, d: number) => void) { for (let s = 0; s + 1 < q.length; s++) { const a = q[s], b = q[s + 1], i0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - m + PX)), i1 = Math.min(PX * 2 - 1, Math.ceil(Math.max(a[0], b[0]) + m + PX)), j0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - m + PZ)), j1 = Math.min(PZ * 2 - 1, Math.ceil(Math.max(a[1], b[1]) + m + PZ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = daTratto(i + 0.5 - PX, j + 0.5 - PZ, a, b); if (d <= m) f(i, j, d); } } }
export function riempi(q: P2[], f: (i: number, j: number) => void) { const X = q.map((p) => p[0]), Z = q.map((p) => p[1]), i0 = Math.max(0, Math.floor(Math.min(...X) + PX)), i1 = Math.min(PX * 2 - 1, Math.ceil(Math.max(...X) + PX)), j0 = Math.max(0, Math.floor(Math.min(...Z) + PZ)), j1 = Math.min(PZ * 2 - 1, Math.ceil(Math.max(...Z) + PZ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (dentroPoli(q, i + 0.5 - PX, j + 0.5 - PZ)) f(i, j); }
/** Punti a passo costante lungo una linea, con la direzione. */
export function passeggia(q: P2[], passo: number) { const r: { x: number; z: number; dx: number; dz: number; s: number }[] = []; let s = 0; const L = q.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0), n = Math.max(1, Math.round(L / passo)); let i = 0, fatto = 0; for (let k = 0; k <= n; k++) { s = Math.min(L, (k / n) * L); for (;;) { const l = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); if (s <= fatto + l + 1e-6 || i + 2 >= q.length) { const t = l ? Math.min(1, (s - fatto) / l) : 0, dx = (q[i + 1][0] - q[i][0]) / (l || 1), dz = (q[i + 1][1] - q[i][1]) / (l || 1); r.push({ x: q[i][0] + dx * t * l, z: q[i][1] + dz * t * l, dx, dz, s }); break; } fatto += l; i++; } } return r; }
