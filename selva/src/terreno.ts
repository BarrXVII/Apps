/** L'isola: altezze, luoghi, e dove crescono alberi, massi e cespugli. Sempre la stessa, così si impara. */
export const CELLA = 2, LATI = 252, META = (CELLA * LATI) / 2, LAGO = { x: 62, z: -28, r: 34, y: 6.2 };
import { SOTTO, pavimento } from './sotto';
const semi = (n: number) => { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const caso = semi;
const h2 = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const rumore = (x: number, y: number, s = 1) => { const X = Math.floor(x), Y = Math.floor(y), l = (t: number) => t * t * (3 - 2 * t), a = l(x - X), b = l(y - Y); return (h2(X, Y, s) * (1 - a) + h2(X + 1, Y, s) * a) * (1 - b) + (h2(X, Y + 1, s) * (1 - a) + h2(X + 1, Y + 1, s) * a) * b; };
const frat = (x: number, y: number, s: number, o = 4) => { let r = 0, a = 0.5; for (let i = 0; i < o; i++) { r += rumore(x, y, s + i) * a; a *= 0.5; x *= 2.03; y *= 2.03; } return r; };
const li = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface Luogo { id: 'camper' | 'campo' | 'villaggio' | 'vetta' | 'ocra' | 'lago' | 'borgo' | 'segheria' | 'tana'; nome: string; x: number; z: number; r: number }
export const LUOGHI: Luogo[] = [{ id: 'camper', nome: 'Camper', x: -58, z: 138, r: 15 }, { id: 'campo', nome: 'Campo abbandonato', x: 138, z: 62, r: 13 }, { id: 'villaggio', nome: 'Cerchio dei Pallidi', x: -128, z: -48, r: 17 }, { id: 'vetta', nome: 'Stazione in vetta', x: 8, z: -142, r: 11 },
  { id: 'ocra', nome: 'Villaggio dell’Ocra', x: -124, z: 66, r: 19 }, { id: 'lago', nome: 'Villaggio del Lago', x: 14, z: 4, r: 15 }, { id: 'borgo', nome: 'Borgo dei pescatori', x: 172, z: -34, r: 16 }, { id: 'segheria', nome: 'Segheria', x: 74, z: 104, r: 14 }, { id: 'tana', nome: 'Tana dei Pallidi', x: -84, z: -104, r: 13 }];
function grezza(x: number, z: number) {
  const r = Math.hypot(x, z) / META, o = frat(x * 0.011 + 40, z * 0.011 + 7, 11, 3), costa = 1 - li(0.6, 0.93, r + (o - 0.45) * 0.45);
  let h = -7 + costa * (9 + frat(x * 0.013, z * 0.013, 3) * 14 + frat(x * 0.05, z * 0.05, 23, 2) * 3);
  const mx = x - 8, mz = z + 148, m = Math.exp(-(mx * mx + mz * mz) / 5200); h += m * costa * (34 + frat(x * 0.03, z * 0.03, 31, 3) * 22);
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z) + (rumore(x * 0.06, z * 0.06, 9) - 0.5) * 14, k = 1 - li(LAGO.r - 9, LAGO.r + 9, dl); h = Math.max(h, LAGO.y + 1.4 - 9 * li(LAGO.r + 6, LAGO.r + 26, dl)) * (1 - k) + (LAGO.y - 3.4) * k; return h;
}
/** Il peschereccio affondato, in fondo a una fossa a sud. */
export const RELITTO = { x: 54, z: 201 };
const quotaLuogo = new Map(LUOGHI.map((l) => [l.id, Math.max(2.4, grezza(l.x, l.z))]));
function altezza(x: number, z: number) { let h = grezza(x, z); for (const l of LUOGHI) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2) { const k = 1 - li(l.r * 0.75, l.r * 2, d); h = h * (1 - k) + quotaLuogo.get(l.id)! * k; } } { const d = Math.hypot(x - RELITTO.x, z - RELITTO.z); if (d < 25) h -= 9 * (1 - li(9, 25, d)) * (1 - li(-1, 0.2, h)); } return h; }
const H = new Float32Array((LATI + 1) * (LATI + 1)); for (let j = 0; j <= LATI; j++) for (let i = 0; i <= LATI; i++) H[j * (LATI + 1) + i] = altezza(i * CELLA - META, j * CELLA - META) + (h2(i, j, 77) - 0.5) * 0.16;
export const vertice = (i: number, j: number) => H[Math.min(LATI, Math.max(0, j)) * (LATI + 1) + Math.min(LATI, Math.max(0, i))];
/** Altezza del suolo, esattamente quella delle facce disegnate. */
export function quota(x: number, z: number) { if (x > SOTTO) return pavimento(x, z); const h = terra(x, z); return clima.gelo && h < LAGO.y && Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 14 ? LAGO.y : h; }
/** L'acqua che c'è davvero, anche sotto il ghiaccio, e il suo fondo. */
/** Da qui in su la montagna a nord è sempre bianca. */
export const CIMA_DA = 24;
export const inCima = (x: number, z: number) => x < SOTTO && z < -60 && quota(x, z) > CIMA_DA + 2;
export const fondale = (x: number, z: number): { y: number; f: number; dolce: boolean } | null => { if (x > SOTTO) return null; const h = terra(x, z); return Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 14 && h < LAGO.y ? { y: LAGO.y, f: h, dolce: true } : h < 0 ? { y: 0, f: h, dolce: false } : null; };
function terra(x: number, z: number) { const u = (x + META) / CELLA, v = (z + META) / CELLA, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; if (i < 0 || j < 0 || i >= LATI || j >= LATI) return -7; const p = vertice(i, j), q = vertice(i + 1, j), r = vertice(i, j + 1), s = vertice(i + 1, j + 1); return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b); }
export const pendenza = (x: number, z: number) => Math.hypot(quota(x + 1.5, z) - quota(x - 1.5, z), quota(x, z + 1.5) - quota(x, z - 1.5)) / 3;
/** Che tempo fa: il gelo rende il lago camminabile. */
export const clima = { gelo: false };
export const ISOLOTTO = { x: 72, z: -36, r: 8 };
export const inLago = (x: number, z: number) => Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 14 && quota(x, z) < LAGO.y;
/** Livello dell'acqua sopra questo punto, o null se è asciutto. */
export const acqua = (x: number, z: number): { y: number; dolce: boolean } | null => { if (x > SOTTO) return null; const h = quota(x, z); return inLago(x, z) ? { y: LAGO.y, dolce: true } : h < 0 ? { y: 0, dolce: false } : null; };
export const boscoFitto = (x: number, z: number) => rumore(x * 0.018 + 9, z * 0.018, 51) * 0.7 + rumore(x * 0.06, z * 0.06, 52) * 0.3;
export const autunno = (x: number, z: number) => rumore(x * 0.0125 + 3.3, z * 0.0125 + 8.1, 61);

/** Sentieri di terra battuta che serpeggiano per l'isola: 1 al centro, 0 nel prato. */
export const sentiero = (x: number, z: number) => { const f = Math.sin(x * 0.041 + 1.7 * Math.sin(z * 0.029)) + Math.cos(z * 0.047 + 1.4 * Math.sin(x * 0.024)); return 1 - li(0.045, 0.125, Math.abs(f)); };
export type Specie = 'pino' | 'abete' | 'betulla' | 'secco';
export interface Albero { id: number; s: Specie; x: number; y: number; z: number; k: number; g: number; r: number; tronchi: number }
export type Nodo = 'ramo' | 'sasso' | 'felce' | 'bacche' | 'erba' | 'masso' | 'rottame';
export interface Raccolta { id: number; t: Nodo; x: number; y: number; z: number; k: number; g: number }
const libero = (x: number, z: number, m: number) => LUOGHI.every((l) => Math.hypot(x - l.x, z - l.z) > l.r + m);
export const ALBERI: Albero[] = [], NODI: Raccolta[] = [];
{
  const r = semi(4177), P = 4.7; let id = 0;
  for (let z = -META; z < META; z += P) for (let x = -META; x < META; x += P) {
    const X = x + r() * P * 0.9, Z = z + r() * P * 0.9, a = r(), b = r(), k = 0.78 + r() * 0.5, g = r() * 6.283, h = quota(X, Z), f = boscoFitto(X, Z); id++;
    if (h < 1.9 || inLago(X, Z) || Math.hypot(X - LAGO.x, Z - LAGO.z) < LAGO.r + 3 || pendenza(X, Z) > 0.75 || h > 47 || !libero(X, Z, 1) || a > (f - 0.27) * 1.75) continue;
    const au = autunno(X, Z), s: Specie = b < 0.035 ? 'secco' : au > 0.6 && h < 22 ? (b < 0.82 ? 'betulla' : 'pino') : h > 22 || b < 0.45 ? 'abete' : 'pino'; ALBERI.push({ id, s, x: X, y: h - 0.12, z: Z, k, g, r: (s === 'betulla' ? 0.22 : 0.33) * k, tronchi: s === 'secco' ? 2 : s === 'betulla' ? 3 : 4 });
  }
}
{
  const r = semi(915), Q = 7; let id = 0;
  const metti = (t: Nodo, x: number, z: number, k = 1) => { const h = quota(x, z); NODI.push({ id: id, t, x, y: h, z, k, g: r() * 6.283 }); };
  for (let z = -META; z < META; z += Q) for (let x = -META; x < META; x += Q) {
    const X = x + r() * Q, Z = z + r() * Q, a = r(), k = 0.8 + r() * 0.5, h = quota(X, Z), f = boscoFitto(X, Z), p = pendenza(X, Z); id++;
    if (h < 0.9 || inLago(X, Z) || !libero(X, Z, -4) || ALBERI.some((t) => Math.abs(t.x - X) < 1 && Math.abs(t.z - Z) < 1)) continue;
    if (h < 2.2) { if (a < 0.16) metti('ramo', X, Z, k); else if (a < 0.4) metti('sasso', X, Z, k); continue; }
    if (p > 0.6 || h > 30) { if (a < 0.3) metti('masso', X, Z, k * 1.25); else if (a < 0.5) metti('sasso', X, Z, k); continue; }
    if (a < 0.13) metti('ramo', X, Z, k); else if (a < 0.2) metti('sasso', X, Z, k); else if (a < 0.2 + f * 0.24) metti('felce', X, Z, k); else if (a > 0.955) metti('bacche', X, Z, k); else if (a > 0.92 && f < 0.52) metti('erba', X, Z, k); else if (a > 0.895) metti('masso', X, Z, k);
  }
  const gira = (l: Luogo, t: Nodo, n: number, d: number) => { for (let i = 0; i < n; i++) { id++; const g = (i / n) * 6.283 + r() * 0.7, q = d * (0.7 + r() * 0.5); metti(t, l.x + Math.cos(g) * q, l.z + Math.sin(g) * q); } };
  gira(LUOGHI[0], 'ramo', 4, 13); gira(LUOGHI[0], 'sasso', 4, 12); gira(LUOGHI[0], 'rottame', 5, 8); gira(LUOGHI[0], 'felce', 3, 15); gira(LUOGHI[1], 'rottame', 7, 9); gira(LUOGHI[2], 'rottame', 4, 12); gira(LUOGHI[3], 'rottame', 9, 7);
}
/* Niente raccolte dentro alberi, massi, totem o borse: si spostano di poco; se non c'è posto, non ci sono. Gli id non cambiano. */
{
  const largo = (n: Raccolta) => (n.t === 'masso' ? 1.3 * n.k : n.t === 'felce' || n.t === 'bacche' ? 0.7 * n.k : 0.3), fissi = [{ x: -26, z: -25, r: 0.9 }, { x: -123.3, z: -55.6, r: 1.1 }, { x: 11.95, z: -145.25, r: 0.9 }], buoni: Raccolta[] = [], G = new Map<string, Raccolta[]>(), K = (x: number, z: number) => `${Math.floor(x / 5)},${Math.floor(z / 5)}`, A = new Map<string, Albero[]>(); for (const a of ALBERI) { const k = K(a.x, a.z); if (!A.has(k)) A.set(k, []); A.get(k)!.push(a); }
  const ok = (n: Raccolta, x: number, z: number) => { const q = largo(n); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = K(x + i * 5, z + j * 5); if ((A.get(k) ?? []).some((a) => Math.hypot(a.x - x, a.z - z) < a.r + q) || (G.get(k) ?? []).some((b) => Math.hypot(b.x - x, b.z - z) < largo(b) + q)) return false; } return !fissi.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + q); };
  for (const n of [...NODI].sort((a, b) => largo(b) - largo(a))) { let x = n.x, z = n.z, si = ok(n, x, z); for (let d = 0.5; !si && d < 2.6; d += 0.5) for (let g = 0; g < 6.28 && !si; g += 0.785) { const u = n.x + Math.cos(g) * d, v = n.z + Math.sin(g) * d, h = quota(u, v); if (h > 0.9 && !inLago(u, v) && Math.abs(h - n.y) < 0.8 && ok(n, u, v)) { x = u; z = v; si = true; } } if (!si) continue; n.x = x; n.z = z; n.y = quota(x, z); const k = K(x, z); if (!G.has(k)) G.set(k, []); G.get(k)!.push(n); buoni.push(n); }
  buoni.sort((a, b) => a.id - b.id); NODI.length = 0; NODI.push(...buoni);
}
/* L'isolotto spunta per ultimo, così alberi e raccolte restano dov'erano. */
for (let j = 0; j <= LATI; j++) for (let i = 0; i <= LATI; i++) { const x = i * CELLA - META, z = j * CELLA - META, d = Math.hypot(x - ISOLOTTO.x, z - ISOLOTTO.z) + (rumore(x * 0.2, z * 0.2, 91) - 0.5) * 3; if (d < 15) { const k = j * (LATI + 1) + i, h = LAGO.y + 1.9 - Math.max(0, d - 4) * 0.52; if (h > H[k]) H[k] = h; } }
