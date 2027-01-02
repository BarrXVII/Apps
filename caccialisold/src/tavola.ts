/** La forma del tabellone: numeri puri, così i test controllano che niente si sovrapponga. x = destra, z = verso chi gioca.
 *  Le caselle sono conci di maiolica accostati, con i fianchi che si incastrano; verso l'esterno ogni zona ha il suo profilo. */
import { BIVIO, CASELLE, MARE, MONTE, RADUNO, RIUNIONE } from './dati';
/** profondità del concio; metà larghezza e altezza della linea di mezzo; raggio degli angoli */
export const FONDO = 2.5, AX = 6.1, AZ = 11.3, ANG = 1.9, PUNTA = 0.3, CORNICE = 0.32, ANGOLI = [RADUNO, 5, BIVIO, RIUNIONE];
const lx = 2 * (AX - ANG), lz = 2 * (AZ - ANG), q = Math.PI / 2 * ANG;
export const PERIM = 2 * (lx + lz) + 4 * q;
/** punto sull'anello arrotondato (`f` più in fuori) a distanza s, dall'inizio del lato alto in senso orario */
export function anello(s: number, f = 0) {
  s = ((s % PERIM) + PERIM) % PERIM; const lati: [number, number, number, number, number][] = [[lx, -AX + ANG, -AZ, 1, 0], [lz, AX, -AZ + ANG, 0, 1], [lx, AX - ANG, AZ, -1, 0], [lz, -AX, AZ - ANG, 0, -1]], ang: [number, number][] = [[AX - ANG, -AZ + ANG], [AX - ANG, AZ - ANG], [-AX + ANG, AZ - ANG], [-AX + ANG, -AZ + ANG]];
  for (let i = 0; i < 4; i++) { const [l, x, z, dx, dz] = lati[i]; if (s < l) return { x: x + dx * s + dz * f, z: z + dz * s - dx * f, nx: dz, nz: -dx }; s -= l; if (s < q) { const a = -Math.PI / 2 + i * Math.PI / 2 + s / ANG, nx = Math.cos(a), nz = Math.sin(a); return { x: ang[i][0] + nx * (ANG + f), z: ang[i][1] + nz * (ANG + f), nx, nz }; } s -= q; }
  return { x: 0, z: 0, nx: 0, nz: 0 };
}
export type Punto = [number, number];
export interface Posto { x: number; z: number; nx: number; nz: number }
/** i nomi lunghi hanno un concio più largo */
const PESO: Record<number, number> = { 1: 1.12, 2: 1.06, 3: 0.94, 4: 1.02, 7: 0.9, 8: 1.1, 9: 0.94, 10: 1.1, 11: 0.96, 12: 1.06, 13: 0.9, 16: 0.9, 17: 0.94, 18: 1.06, 19: 1.14, 20: 0.96, 25: 1.1, 27: 0.96, 28: 1.1, 29: 0.96, 30: 1.1, 31: 0.94, 32: 0.98, 33: 1.04, 34: 0.9 };
const TRATTO: [number, number][] = CASELLE.map(() => [0, 0]);
{ let s = 0; const fila = (a: number, b: number, l: number) => { let t = 0; for (let i = a; i <= b; i++) t += PESO[i] ?? 1; for (let i = a; i <= b; i++) { const w = l * (PESO[i] ?? 1) / t; TRATTO[i] = [s, s + w]; s += w; } }; fila(1, 4, lx); fila(5, 5, q); fila(6, 14, lz); fila(BIVIO, BIVIO, q); fila(MARE, 20, lx); fila(RIUNIONE, RIUNIONE, q); fila(25, 34, lz); fila(RADUNO, RADUNO, q); }
/** la scorciatoia della Majella: tre conci in fila dentro l'anello, fra i prati e il mare */
const VIA = { z: 6.85, w: 2.2, h: 2.0 }, corsia = (s: number, f: number) => ({ x: 1.5 * VIA.w - s, z: VIA.z - f });
/** profili: v va da 0 a 1 lungo il bordo, il risultato è quanto sporge (0..1). Nati da quello che si trova nel luogo */
const arco = (v: number, n: number) => Math.sqrt(Math.max(0, 1 - (2 * ((v * n) % 1) - 1) ** 2)), punte = (v: number, P: [number, number][]) => { for (let i = 1; i < P.length; i++) if (v <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (v - a) / (c - a || 1); } return 0; };
const PROFILI: Record<string, (v: number) => number> = {
  cime: (v) => punte(v, [[0, 0], [0.24, 0.66], [0.34, 0.4], [0.55, 1], [0.7, 0.42], [0.8, 0.62], [1, 0]]),
  torri: (v) => punte(v, [[0, 0.25], [0.02, 0.9], [0.2, 0.9], [0.22, 0.4], [0.39, 0.4], [0.41, 0.9], [0.59, 0.9], [0.61, 0.4], [0.78, 0.4], [0.8, 0.9], [0.98, 0.9], [1, 0.25]]),
  pini: (v) => 0.3 * arco(v, 1) + 0.6 * arco(v, 5), stemma: (v) => 0.28 * Math.min(1, v * 9, (1 - v) * 9) + 0.72 * (1 - Math.abs(2 * v - 1)) ** 2.2, grappolo: (v) => 0.5 * arco(v, 1) + 0.45 * arco(v, 3),
  onde: (v) => { const x = (v * 2) % 1; return x < 0.72 ? 0.15 + 0.85 * Math.sin(x / 0.72 * Math.PI / 2) ** 1.5 : 0.15 + 0.85 * ((1 - x) / 0.28) ** 2; }, petali: (v) => 0.9 * arco(v, 2), zampa: (v) => 0.14 + 0.28 * Math.sin(Math.PI * v) + 0.5 * arco(v, 4), cuore: (v) => 0.92 * arco(v, 2) * (v < 0.5 ? 1 - 0.3 * v : 0.7 + 0.3 * v), spiga: (v) => 0.25 * Math.sin(Math.PI * v) + 0.65 * (1 - Math.abs(2 * ((v * 4) % 1) - 1)),
  rotolo: (v) => 0.75 * Math.abs(Math.cos(Math.PI * v)) ** 0.7 * Math.min(1, v * 14, (1 - v) * 14), casello: (v) => punte(v, [[0, 0], [0.16, 0.85], [0.84, 0.85], [1, 0]]), altopiano: (v) => 0.55 * Math.sin(Math.PI * v) + 0.35 * Math.sin(Math.PI * v) * Math.sin(v * 9), goccia: (v) => 0.3 * Math.sin(Math.PI * v) + 0.7 * Math.max(0, Math.sin(Math.PI * v)) ** 6, festone: (v) => 0.9 * (1 - arco(v, 3)) * Math.min(1, v * 20, (1 - v) * 20),
  rosone: (v) => 0.85 * arco(v, 5), piatto: (v) => 0.4 * Math.sin(Math.PI * v) + 0.5 * arco(v, 9), frecce: (v) => punte(v, [[0, 0], [0.1, 0.3], [0.12, 0.05], [0.3, 1], [0.48, 0.3], [0.52, 0.3], [0.7, 1], [0.88, 0.05], [0.9, 0.3], [1, 0]]), cristallo: (v) => 0.2 * Math.sin(Math.PI * v) + 0.75 * (1 - Math.abs(2 * ((v * 6) % 1) - 1)) ** 1.3,
};
const DI_Z = ['cime', 'torri', 'pini', 'stemma', 'grappolo', 'onde', 'petali', 'zampa', 'cuore', 'spiga'], DI_T: Record<string, string> = { carta: 'rotolo', casello: 'casello', campo: 'altopiano', bottega: 'goccia', sagra: 'festone', raduno: 'rosone', bivio: 'frecce', bufera: 'cristallo' };
export const FORMA = CASELLE.map((c, i) => i === 5 ? 'piatto' : c.zona !== undefined ? DI_Z[c.zona] : DI_T[c.tipo]);
const fianco = (k: number, u: number) => [0.1, -0.075, 0.055][k % 3] * Math.sin(u * Math.PI * 2);
const interna = (i: number) => i >= MONTE && i < RIUNIONE; export const angolo = (i: number) => ANGOLI.includes(i);
export const POSTO: Posto[] = CASELLE.map((_, i) => { if (interna(i)) return { ...corsia((i - MONTE + 0.5) * VIA.w, 0), nx: 0, nz: 1 }; const [a, b] = TRATTO[i]; return anello((a + b) / 2, angolo(i) ? 0.12 : 0); });
/** contorno del concio, `fuga` è il filo di malta fra un pezzo e l'altro */
export function profilo(i: number, fuga = 0.035): Punto[] {
  const dentro = interna(i), D = dentro ? VIA.h : FONDO, [a, b] = dentro ? [(i - MONTE) * VIA.w, (i - MONTE + 1) * VIA.w] : TRATTO[i], f = (s: number, h: number): Punto => { const p = dentro ? corsia(s, h) : anello(s, h); return [p.x, p.z]; }, P: Punto[] = [], g = PROFILI[FORMA[i]], M = angolo(i) ? 72 : 48, am = PUNTA * (dentro ? 0.62 : 1), A = i === MARE ? BIVIO : i === RIUNIONE ? 20 : (i + CASELLE.length - 1) % CASELLE.length, B = i;
  for (let k = 0; k <= 14; k++) { const u = k / 14; P.push(f(a + fianco(A, u), (u - 0.5) * D)); }
  for (let k = 1; k < M; k++) { const v = k / M; P.push(f(a + (b - a) * v, D / 2 + am * g(v))); }
  for (let k = 14; k >= 0; k--) { const u = k / 14; P.push(f(b + fianco(B, u), (u - 0.5) * D)); }
  for (let k = 11; k > 0; k--) { const v = k / 12; P.push(f(a + (b - a) * v, -D / 2 + (angolo(i) ? 0.045 : 0.09) * Math.sin(Math.PI * v))); }
  return rientra(P, fuga);
}
/** lo stesso contorno, più stretto di d */
export function rientra(P: Punto[], d: number): Punto[] {
  let ar = 0; P.forEach((p, i) => { const r = P[(i + 1) % P.length]; ar += p[0] * r[1] - r[0] * p[1]; }); const v = Math.sign(ar);
  return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (q: Punto, r: Punto): Punto => { const x = r[0] - q[0], z = r[1] - q[1], l = Math.hypot(x, z) || 1; return [-z / l * v, x / l * v]; }, n1 = n(a, p), n2 = n(p, b), m: Punto = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...m) || 1, k = d / Math.max(0.55, l / 2); return [p[0] + m[0] / l * k, p[1] + m[1] / l * k]; });
}
/** bordo della lastra: smerlo basso e regolare, così i profili dei conci restano in vista */
export function sagoma(f = 0): Punto[] { const P: Punto[] = [], n = 60, M = n * 8; for (let k = 0; k < M; k++) { const p = anello(k / M * PERIM, FONDO / 2 + PUNTA + CORNICE - 0.1 + f + 0.09 * Math.abs(Math.sin(k / 8 * Math.PI))); P.push([p.x, p.z]); } return P; }
export const contiene = ([x, z]: Punto, P: Punto[]) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if (b > z !== e > z && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
export const LATO = { x: AX + FONDO / 2 + PUNTA + CORNICE + 0.04, z: AZ + FONDO / 2 + PUNTA + CORNICE + 0.04 };
/** più largo che alto: figura in mezzo e prezzo di lato; altrimenti tutto in colonna */
export const largo = (i: number) => interna(i) || (!angolo(i) && Math.abs(POSTO[i].nx) > 0.5);
/** la costruzione sorge nel paesaggio, attaccata al suo concio: in mare per la costa */
const SPOSTA: Record<number, number> = { 1: 0.42, 3: 0.42, 6: 0.3, 14: -0.5, 25: -0.5 };
export const edificio = (i: number) => { const p = POSTO[i], d = (interna(i) ? VIA.h / 2 + PUNTA * 0.62 : FONDO / 2) + INGOMBRO.edificio + 0.04, v = interna(i) ? { x: p.x, z: p.z - d } : { x: p.x - p.nx * d, z: p.z - p.nz * d }; return { x: v.x, z: v.z + (SPOSTA[i] ?? 0) }; };
/** posti delle pedine: sulla figura, così il nome resta scoperto. Più pedine, più piccole */
type Fila = { s: number; p: Punto[] };
const LARGHI: Fila[] = [{ s: 1.2, p: [[-0.3, -0.26]] }, { s: 1.1, p: [[-0.52, -0.3], [0.52, -0.3]] }, { s: 0.92, p: [[-0.74, -0.24], [0, -0.32], [0.74, -0.24]] }, { s: 0.7, p: [[-0.78, -0.2], [-0.26, -0.3], [0.26, -0.3], [0.78, -0.2]] }], ALTI: Fila[] = [{ s: 1.4, p: [[0, -0.35]] }, { s: 0.84, p: [[-0.31, -0.4], [0.31, -0.4]] }, { s: 0.9, p: [[-0.33, -0.05], [0.33, -0.05], [0, -0.68]] }, { s: 0.84, p: [[-0.31, -0.7], [0.31, -0.7], [-0.31, -0.02], [0.31, -0.02]] }];
export const posti = (i: number, n: number): Fila => { const q = (largo(i) ? LARGHI : ALTI)[Math.max(1, Math.min(4, n)) - 1]; return interna(i) ? { s: q.s * 0.88, p: q.p.map(([x, z]) => [x * 0.88, z] as Punto) } : i > 0 && i < 5 ? { s: q.s, p: q.p.map(([x, z]) => [x, z - (n < 3 ? 0.14 : 0)] as Punto) } : q; };
export const INGOMBRO = { pedina: 0.36, edificio: 0.7 };
/** il centro libero: scritta, gregge, mazzo e conca */
export const SCRITTA = { x0: -3.3, x1: 3.3, z0: -6.7, z1: -0.6 }, MAZZO = { x: -2.35, z: 2.75 }, CONCA = { x: 2.35, z: 2.75 }, PASCOLO = { x: 2.9, z0: 0.35, z1: 1.55 };
