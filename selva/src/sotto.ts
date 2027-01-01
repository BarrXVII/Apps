/** Le grotte: stanno lontano dall'isola, in un posto loro. Qui solo forma e misure, senza disegno. */
import { ALTROVE, CANTINE, stanzaDi, suoloAltrove } from './altrove';
export { ALTROVE } from './altrove';
type Stanza = [x: number, z: number, r: number, h: number, alta: number];
export interface Grotta { id: 'cristalli' | 'ciechi' | 'miniera' | 'tempio'; nome: string; /** la bocca sull'isola e dove guarda */ x: number; z: number; a: number; /** dove sta davvero */ X: number; Z: number; S: Stanza[]; C: [number, number, number][]; mostri: number; seme: number }
export const SOTTO = 600, PIANO = 15;
export const GROTTE: Grotta[] = [
  { id: 'cristalli', nome: 'Grotta dei Cristalli', x: 53, z: -85, a: -0.18, X: 760, Z: -300, mostri: 3, seme: 5, S: [[0, 0, 5, 0, 5], [3, -21, 6.5, -2, 6], [21, -33, 8, -4, 8.5], [-15, -38, 7, -4, 6.5], [4, -58, 13, -7, 14], [33, -57, 6, -6, 5.5]], C: [[0, 1, 2.5], [1, 2, 2.5], [1, 3, 2.3], [2, 4, 2.8], [3, 4, 2.4], [4, 5, 2.4]] },
  { id: 'ciechi', nome: 'Gola dei Ciechi', x: -158, z: 22, a: -1.74, X: 760, Z: 0, mostri: 6, seme: 17, S: [[0, 0, 4.5, 0, 4.6], [-6, -20, 5, -2, 5], [-27, -29, 7.5, -4, 7], [13, -35, 7, -4, 6.5], [-9, -51, 9.5, -6, 9], [-36, -56, 6, -6, 5.5], [16, -63, 8, -8, 8], [-8, -80, 10.5, -10, 11]], C: [[0, 1, 2.3], [1, 2, 2.2], [1, 3, 2.3], [2, 4, 2.4], [3, 4, 2.3], [2, 5, 2.2], [3, 6, 2.2], [4, 7, 2.6], [6, 7, 2.3]] },
  { id: 'miniera', nome: 'Miniera abbandonata', x: 110, z: 95, a: 0.2, X: 760, Z: 300, mostri: 3, seme: 31, S: [[0, 0, 4.5, 0, 4.6], [0, -26, 5, -1.5, 4.8], [24, -28, 6, -3, 5.5], [-22, -30, 6.5, -3, 5.5], [0, -52, 9, -4.5, 8], [25, -56, 6, -5, 5.5]], C: [[0, 1, 2.6], [1, 2, 2.4], [1, 3, 2.4], [1, 4, 2.6], [4, 5, 2.4], [2, 5, 2.3]] },
  /* una fila di sale: tra l'una e l'altra c'è una porta */ { id: 'tempio', nome: 'Tempio sotto il monte', x: -30, z: -110, a: -1.1, X: 760, Z: 600, mostri: 0, seme: 43, S: [[0, 0, 5, 0, 5], [0, -22, 8, -1, 7], [0, -48, 9, -2, 8], [0, -76, 9, -3, 8], [0, -104, 11, -4, 12]], C: [[0, 1, 2.4], [1, 2, 2.2], [2, 3, 2.2], [3, 4, 2.4]] },
];
const h2 = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const ru = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), l = (t: number) => t * t * (3 - 2 * t), a = l(x - X), b = l(y - Y); return (h2(X, Y, s) * (1 - a) + h2(X + 1, Y, s) * a) * (1 - b) + (h2(X, Y + 1, s) * (1 - a) + h2(X + 1, Y + 1, s) * a) * b; };
/** Passo della griglia. */
export const PG = 1.25;
export interface Griglia { x0: number; z0: number; n: number; m: number; /** quanto si è dentro, pavimento, soffitto */ d: Float32Array; f: Float32Array; c: Float32Array }
const fatte = new Map<string, Griglia>();
export function griglia(g: Grotta): Griglia {
  const gia = fatte.get(g.id); if (gia) return gia; const bx = g.S.map((s) => s[0]), bz = g.S.map((s) => s[1]), x0 = g.X + Math.min(...bx) - 18, x1 = g.X + Math.max(...bx) + 18, z0 = g.Z + Math.min(...bz) - 18, z1 = g.Z + Math.max(...bz) + 18, n = Math.ceil((x1 - x0) / PG), m = Math.ceil((z1 - z0) / PG), W = n + 1, d = new Float32Array(W * (m + 1)), f = new Float32Array(d.length), c = new Float32Array(d.length);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = x0 + i * PG - g.X, z = z0 + j * PG - g.Z, no = ru(x * 0.23 + 50, z * 0.23 + 50, g.seme) - 0.5; let e = -99, sw = 0, sh = 0, sa = 0; const met = (q: number, h: number, a: number) => { e = Math.max(e, q); const w = Math.max(0, q + 5) ** 2 + 1e-4; sw += w; sh += w * h; sa += w * a; };
    for (const [sx, sz, r, h, a] of g.S) met(r - Math.hypot(x - sx, z - sz) + no * 3.2, h, a); for (const [A, B, r] of g.C) { const p = g.S[A], q = g.S[B], dx = q[0] - p[0], dz = q[1] - p[1], L = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / L)), cu = Math.sin(t * Math.PI) * 3.2 * (B % 2 ? 1 : -1), l = Math.sqrt(L), cx = p[0] + dx * t - (dz / l) * cu, cz = p[1] + dz * t + (dx / l) * cu; met(r + 0.45 - Math.hypot(x - cx, z - cz) + no * 1.3, p[3] + (q[3] - p[3]) * t, 3.7); }
    const k = j * W + i, h = PIANO + sh / sw + (ru(x * 0.5, z * 0.5, g.seme + 3) - 0.5) * 0.5, w = 1 - Math.min(1, Math.max(0, e) / 1.5), fl = h + w * w * 0.75, t = Math.min(1, Math.max(0, e) / 3), al = (sa / sw) * Math.sqrt(1 - (1 - t) * (1 - t)) * (1 + (ru(x * 0.45 + 9, z * 0.45, g.seme + 7) - 0.5) * 0.45 * t); d[k] = e; f[k] = fl; c[k] = fl + al;
  }
  const o = { x0, z0, n, m, d, f, c }; fatte.set(g.id, o); return o;
}
export const grottaDi = (x: number, z: number) => (x < SOTTO || x > ALTROVE ? null : (GROTTE.find((g) => Math.abs(z - g.Z) < 150) ?? null));
const su = (G: Griglia, V: Float32Array, x: number, z: number) => { const u = (x - G.x0) / PG, v = (z - G.z0) / PG, i = Math.min(G.n - 1, Math.max(0, Math.floor(u))), j = Math.min(G.m - 1, Math.max(0, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j)), W = G.n + 1, p = V[j * W + i], q = V[j * W + i + 1], r = V[(j + 1) * W + i], s = V[(j + 1) * W + i + 1]; return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b); };
export const pavimento = (x: number, z: number) => { if (x > ALTROVE) return suoloAltrove(x, z); const g = grottaDi(x, z); if (!g) return -7; const G = griglia(g); return su(G, G.f, x, z); };
export const soffitto = (x: number, z: number) => { const g = grottaDi(x, z); if (!g) return 1e9; const G = griglia(g); return su(G, G.c, x, z); };
/** Quanti metri mancano alla parete, negativo dentro la roccia. */
export const aria = (x: number, z: number) => { const g = grottaDi(x, z); if (!g) return 99; const G = griglia(g); return su(G, G.d, x, z); };
/** Spinge fuori dalla parete. */
export function parete(q: { x: number; z: number }, r: number) { let hit = false; for (let i = 0; i < 3; i++) { const d = aria(q.x, q.z), m = r + 0.6; if (d >= m) break; const e = 0.6, gx = aria(q.x + e, q.z) - aria(q.x - e, q.z), gz = aria(q.x, q.z + e) - aria(q.x, q.z - e), l = Math.hypot(gx, gz) || 1; q.x += (gx / l) * Math.min(1, m - d); q.z += (gz / l) * Math.min(1, m - d); hit = true; } return hit; }
/** Dove si vede sull'isola chi sta in una grotta. */
/** Dove sono, sull'isola, le bocche dei pozzi (lo scrive pozzi.ts). */
export const BOCCHE: { x: number; z: number }[] = [];
export const inSuperficie = (p: { x: number; z: number }) => { const ca = stanzaDi(p.x, p.z); if (ca >= 0 && CANTINE[ca]) return { x: CANTINE[ca]!.x, z: CANTINE[ca]!.z }; if (p.x > ALTROVE && p.z < 0) { const b = BOCCHE[Math.max(0, Math.min(2, Math.round((p.x - 900) / 60)))]; if (b) return { x: b.x, z: b.z }; } const g = grottaDi(p.x, p.z); return g ? { x: g.x, z: g.z } : { x: p.x, z: p.z }; };
/** Il punto davanti alla bocca, fuori, e quello appena dentro. */
export const fuori = (g: Grotta) => ({ x: g.x + Math.sin(g.a) * 4.6, z: g.z + Math.cos(g.a) * 4.6 });
export const dentro = (g: Grotta) => ({ x: g.X, z: g.Z + 0.4 }), uscita = (g: Grotta) => ({ x: g.X, z: g.Z + g.S[0][2] - 1.2 });
