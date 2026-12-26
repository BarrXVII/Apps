/** Tutto quello che in paese non si muove: terreno, strade, case, muri, alberi. Si costruisce una volta sola e resta in memoria. */
import * as T from 'three';
import { DISEGNO, FUN, vento } from './poli';
import { ALBERI, AREE, COLLE, EDIFICI, LAMPIONI, LARGO_N, LARGO_P, MURI, PX, PZ, SCALE, VIE, dentroPoli, passeggia, quota, quotaLarga, type Edificio, type P2 } from './tollo';
import { BASE, LOCALI, casaA, lati, suolo } from './pianta';

type V = [number, number, number];
/** Sorte tutta sua: ogni casa ha sempre gli stessi colori, a ogni partita. */
let seme = 7; const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const fra = (a: number, b: number) => a + (b - a) * caso();
/** Di che cosa è fatta una faccia: lo legge lo shader. */
export const G = { liscio: 0, intonaco: 1, pietra: 2, terra: 3, legno: 4, tegole: 5, lastre: 6, mattoni: 7, foglie: 8, finestra: 9, lampada: 10, asfalto: 11, acqua: 12 } as const;
export const sera = { value: 0 };
/** Lato dei quadrati: piccoli dove i particolari si accendono da vicino, grandi per il resto. */
const PASSO = 55, passo = (s: Strato) => (s === 'suolo' || s === 'verde' ? PASSO * 2 : PASSO);
class Sacco { p = new Float32Array(9000); t = new Int16Array(12000); n = 0; serve(k: number) { if ((this.n + k) * 3 <= this.p.length) return; const m = Math.max(this.n + k, this.n * 2), a = new Float32Array(m * 3), b = new Int16Array(m * 4); a.set(this.p.subarray(0, this.n * 3)); b.set(this.t.subarray(0, this.n * 4)); this.p = a; this.t = b; } }
type Strato = 'suolo' | 'case' | 'vicino' | 'lontano' | 'verde';
const sacchi = new Map<string, Sacco>(); let strato: Strato = 'case', cor: V = [1, 1, 1], gr: number = 0;
const COLORI = new Map<number, V>(), rgb = (h: number): V => { let c = COLORI.get(h); if (!c) { const q = new T.Color(h); COLORI.set(h, (c = [q.r, q.g, q.b])); } return c; };
/** I colori della mappa sono nomi secchi ("red", "yellow"): qui diventano tinte da intonaco vecchio. */
const vissuto = (hex: number, max: number, chiaro = 0.86) => { const c = new T.Color(hex), h = { h: 0, s: 0, l: 0 }; c.getHSL(h, T.SRGBColorSpace); return c.setHSL(h.h < 0.02 || h.h > 0.95 ? 0.035 : h.h, Math.min(h.s, max), Math.min(chiaro, Math.max(0.42, h.l)), T.SRGBColorSpace).getHex(); };
/** Da qui in poi si dipinge così. */
function tinta(hex: number, g: number, v = 0.06, k = 1) { const c = rgb(hex), s = k * (1 + fra(-v, v)); cor = [c[0] * s, c[1] * s, c[2] * s]; gr = g; }
const i16 = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
function tri(a: V, b: V, c: V) {
  const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3, W = passo(strato), id = strato + Math.floor(x / W) + ',' + Math.floor(z / W); let s = sacchi.get(id); if (!s) sacchi.set(id, (s = new Sacco())); s.serve(3); const n = s.n;
  s.p.set(a, n * 3); s.p.set(b, n * 3 + 3); s.p.set(c, n * 3 + 6); for (let i = n; i < n + 3; i++) { s.t[i * 4] = i16(cor[0] * 0.8); s.t[i * 4 + 1] = i16(cor[1] * 0.8); s.t[i * 4 + 2] = i16(cor[2] * 0.8); s.t[i * 4 + 3] = i16(gr / 100); } s.n += 3;
}
const quad = (a: V, b: V, c: V, d: V) => { tri(a, b, c); tri(a, c, d); };
/** Cassa girata: centro, mezze misure, asse x sul piano. */
function cassa(x: number, y: number, z: number, hx: number, hy: number, hz: number, ux = 1, uz = 0, facce = 'NSEOA') {
  const P = (a: number, b: number, c: number): V => [x + ux * a * hx - uz * c * hz, y + b * hy, z + uz * a * hx + ux * c * hz];
  if (facce.includes('S')) quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); if (facce.includes('N')) quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)); if (facce.includes('E')) quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)); if (facce.includes('O')) quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)); if (facce.includes('A')) quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)); if (facce.includes('B')) quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1));
}
function tronco(x: number, y: number, z: number, r0: number, r1: number, h: number, n: number, tappo = true) { const g = fra(0, 6); for (let i = 0; i < n; i++) { const a = g - (i / n) * 6.2832, b = g - ((i + 1) / n) * 6.2832, A: V = [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0], B: V = [x + Math.cos(b) * r0, y, z + Math.sin(b) * r0], C: V = [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1], D: V = [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1]; if (r1 > 0.001) { quad(A, B, C, D); if (tappo) tri(D, C, [x, y + h, z]); } else tri(A, B, [x, y + h, z]); } }
const ICO = new T.IcosahedronGeometry(1, 0).attributes.position.array, ICO1 = new T.IcosahedronGeometry(1, 1).attributes.position.array;
/** Chioma: una palla storta, ogni faccia col suo verde. */
function palla(x: number, y: number, z: number, r: number, hex: number, g: number, sy = 0.85, fine = false) { const p = fine ? ICO1 : ICO, s = fra(0, 9), P = (i: number): V => { const a = p[i], b = p[i + 1], c = p[i + 2], k = r * (0.84 + 0.3 * Math.abs(Math.sin(a * 7.1 + b * 5.3 + c * 9.7 + s))); return [x + a * k, y + b * k * sy, z + c * k]; }; for (let i = 0; i < p.length; i += 9) { const su = (p[i + 1] + p[i + 4] + p[i + 7]) / 3; tinta(hex, g, 0.09, 1 + su * 0.22); tri(P(i), P(i + 3), P(i + 6)); } }

// ---------- terreno ----------
const PRATO = [0x68793f, 0x748245, 0x61733a, 0x82864c];
function terra() {
  strato = 'suolo'; const N = 2, onda = (x: number, z: number) => Math.sin(x * 0.043 + Math.sin(z * 0.031) * 2) + Math.sin(z * 0.057 + x * 0.021);
  const giu = (x: number, z: number) => { let k = 0; for (const [a, b] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { const s = suolo(x + a, z + b); if (s === 1 || s === 2 || s === 3) k = Math.max(k, 0.16); if (s === 8) k = 0.4; } return k; };
  const nx = (PX * 2) / N, nz = (PZ * 2) / N, Y = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = i * N - PX, z = j * N - PZ; let y = quota(x, z), lo = y; if (Math.hypot(x + 114, z + 126) < 24) { for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) lo = Math.min(lo, quota(x + a, z + b)); if (y - lo > 1.1) y = lo - 0.1; } Y[j * (nx + 1) + i] = y - 0.015 - giu(x, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = i * N - PX, z = j * N - PZ, k = j * (nx + 1) + i, a: V = [x, Y[k], z], b: V = [x + N, Y[k + 1], z], c: V = [x + N, Y[k + nx + 2], z + N], d: V = [x, Y[k + nx + 1], z + N], o = onda(x, z);
    for (const m of [0, 1]) {
      const cx = m ? x + 0.7 : x + 1.3, cz = m ? z + 1.3 : z + 0.7, s = suolo(cx, cz), ri = Math.max(a[1], b[1], c[1], d[1]) - Math.min(a[1], b[1], c[1], d[1]);
      if (s === 5) tinta(Math.floor((cx * 0.8 + cz * 0.6) / 2.4) & 1 ? 0x9a7f52 : 0x8c9a4c, G.terra, 0.05); else if (s === 6) tinta(0x9a9450, G.terra, 0.08); else if (s === 7) tinta(0x5d6e38, G.terra, 0.1); else if (s === 9) tinta(o > 0 ? 0xc2a658 : 0x9c7e50, G.terra, 0.04);
      else if (s === 4 || s === 1) tinta(0xa39a86, G.asfalto, 0.05); else if (s === 2 || s === 8) tinta(0xa89c88, G.lastre, 0.05); else if (s === 3) tinta(0xa58c64, G.terra, 0.06); else if (ri > 1.7) tinta(0x9a8a62, G.terra, 0.08); else tinta(PRATO[(Math.abs(Math.floor(o * 2.3)) + (caso() < 0.2 ? 1 : 0)) % 4], G.terra, 0.05);
      if (m) tri(a, d, c); else tri(a, c, b);
    }
  }
  // le colline intorno: campi, vigne e uliveti a chiazze
  const Q = LARGO_P, h = (LARGO_N - 1) / 2, campi = [0xa9a455, 0xc4a95c, 0x8f9a4a, 0x7f9444, 0xb59a5e, 0x98a05a, 0x6f8540], P = (i: number, j: number): V => { const x = (i - h) * Q, z = (j - h) * Q, d = Math.abs(x) <= PX && Math.abs(z) <= PZ; return [x, d ? quota(x, z) - 1.6 : quotaLarga(i, j) - (Math.abs(x) < PX + 45 && Math.abs(z) < PZ + 45 ? 0.8 : 0), z]; };
  for (let j = 0; j < LARGO_N - 1; j++) for (let i = 0; i < LARGO_N - 1; i++) { const x = (i - h) * Q, z = (j - h) * Q; if (x >= -PX && x + Q <= PX && z >= -PZ && z + Q <= PZ) continue; const f = campi[Math.floor(Math.abs(Math.sin(i * 12.9 + (j >> 1) * 78.2)) * 7)]; tinta(f, G.terra, 0.05); tri(P(i, j), P(i, j + 1), P(i + 1, j + 1)); tinta(f, G.terra, 0.07); tri(P(i, j), P(i + 1, j + 1), P(i + 1, j)); if (caso() < 0.4) { strato = 'verde'; const a = x + fra(4, 36), b = z + fra(4, 36); if (Math.abs(a) > PX + 4 || Math.abs(b) > PZ + 4) for (let k = 0; k < 4; k++) { const u = a + fra(-9, 9), w = b + fra(-9, 9); palla(u, P(i, j)[1] + (P(i + 1, j + 1)[1] - P(i, j)[1]) * ((u - x + w - z) / 80) + 1.8, w, fra(2, 3.6), 0x5e7d3a, G.liscio); } strato = 'suolo'; } }
  // la Majella in fondo, a sud-ovest
  tinta(0x8a9ab0, G.liscio); for (let i = 0; i < 15; i++) { const a = 2.05 + i * 0.075, r = 680, al = 66 + 42 * Math.sin((i / 14) * Math.PI) + fra(-7, 7), x = Math.cos(a) * r, z = Math.sin(a) * r, w = 125, tx = -Math.sin(a) * w, tz = Math.cos(a) * w, cima: V = [x + tx * fra(-0.2, 0.2), al, z + tz * 0.1], me: V = [x - Math.cos(a) * 40, -8, z - Math.sin(a) * 40]; tinta(0x9db0c4, G.liscio, 0.03); tri([x + tx, -30, z + tz], cima, me); tinta(0xb0c2d2, G.liscio, 0.03); tri(me, cima, [x - tx, -30, z - tz]); }
}
/** Una zona stesa sul terreno, tagliata a quadretti così segue le pendenze. */
function stendi(q: P2[], y: number, dip: () => void) {
  const X = q.map((p) => p[0]), Z = q.map((p) => p[1]), N = 3, taglia = (l: P2[], a: number, v: number, s: number) => { const o: P2[] = []; for (let i = 0; i < l.length; i++) { const p = l[i], n = l[(i + 1) % l.length], dp = (p[a] - v) * s, dn = (n[a] - v) * s; if (dp >= 0) o.push(p); if (dp >= 0 !== dn >= 0) { const t = dp / (dp - dn); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } } return o; };
  for (let x = Math.floor(Math.min(...X) / N) * N; x < Math.max(...X); x += N) { const col = taglia(taglia(q, 0, x, 1), 0, x + N, -1); if (col.length < 3) continue; for (let z = Math.floor(Math.min(...Z) / N) * N; z < Math.max(...Z); z += N) { const c = taglia(taglia(col, 1, z, 1), 1, z + N, -1); if (c.length < 3) continue; dip(); poli(c, (a, b) => quota(a, b) + y); } }
}
/** Un poligono qualsiasi, visto da sopra (o da sotto). */
function poli(q: P2[], y: (x: number, z: number) => number, sotto = false) { const v = q.map((p) => new T.Vector2(p[0], p[1])); let f: number[][]; try { f = T.ShapeUtils.triangulateShape(v, []); } catch { return; } for (const [a, b, c] of f) { const A = q[a], B = q[b], C = q[c], s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(s) < 1e-4) continue; const P = (p: P2): V => [p[0], y(p[0], p[1]), p[1]]; if (s > 0 !== sotto) tri(P(A), P(C), P(B)); else tri(P(A), P(B), P(C)); } }

// ---------- strade ----------
function strade() {
  strato = 'suolo'; for (const a of AREE) { if (a.k === 5) stendi(a.q, 0.005, () => tinta(0xb3a48c, G.lastre, 0.03)); else if (a.k === 6) stendi(a.q, -0.005, () => tinta(0x77716a, G.asfalto, 0.03)); else if (a.k === 7) stendi(a.q, 0.01, () => tinta(0x4d8a62, G.asfalto, 0.03)); }
  VIE.forEach((v, n) => {
    const p = passeggia(v.q, 2), dy = (n % 7) * 0.0022, col = v.s === 1 ? 0xb0a18a : v.s === 2 ? 0xa8a49a : v.s === 3 ? 0xa88f66 : 0x6b6763, g = v.s === 1 ? G.lastre : v.s === 3 ? G.terra : G.asfalto, stesa = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: q.x, z: q.z, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l }; });
    const P = (q: (typeof stesa)[0], u: number, y = 0): V => { const x = q.x + q.nx * u, z = q.z + q.nz * u; return [x, quota(x, z) + dy + y, z]; };
    for (let i = 0; i + 1 < stesa.length; i++) {
      const a = stesa[i], b = stesa[i + 1]; if (Math.abs(a.x) > PX + 6 || Math.abs(a.z) > PZ + 6) continue; const m = v.m;
      for (const [u, w] of [[-m, 0], [0, m]]) { tinta(col, g, 0.025); quad(P(a, w), P(b, w), P(b, u), P(a, u)); } tinta(col, g, 0.02, 0.7); quad(P(a, -m, 0), P(b, -m, 0), P(b, -m, -0.45), P(a, -m, -0.45)); quad(P(b, m, 0), P(a, m, 0), P(a, m, -0.45), P(b, m, -0.45));
      if (v.m >= 3 && i % 3 !== 2) { tinta(0xe8e4d8, G.asfalto, 0.02); quad(P(a, 0.07, 0.012), P(b, 0.07, 0.012), P(b, -0.07, 0.012), P(a, -0.07, 0.012)); }
      // marciapiede, dove non taglia un'altra strada
      if (v.m >= 2.6 && v.s !== 3) for (const s of [-1, 1]) { const c = m + 0.75, mx = (a.x + b.x) / 2 + a.nx * s * c, mz = (a.z + b.z) / 2 + a.nz * s * c, t = suolo(mx, mz); if (t !== 4 || casaA(mx, mz)) continue; const e = m + 0.05, f = m + 1.35, y = 0.11, A = P(a, s * e, y), B = P(b, s * e, y), C = P(b, s * f, y), D = P(a, s * f, y), a0 = P(a, s * e, -0.05), b0 = P(b, s * e, -0.05), c0 = P(b, s * f, -0.3), d0 = P(a, s * f, -0.3); tinta(0xbdb4a4, G.lastre, 0.03); if (s > 0) { quad(D, C, B, A); tinta(0xd4ccbe, G.pietra); quad(b0, a0, A, B); quad(d0, c0, C, D); } else { quad(A, B, C, D); tinta(0xd4ccbe, G.pietra); quad(a0, b0, B, A); quad(c0, d0, D, C); } }
    }
  });
}
/** Gradini veri: ogni pedata larga quanto la scala, alzate di sedici centimetri. */
function scale() {
  strato = 'case'; for (const s of SCALE) {
    const L = s.q.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - s.q[i][0], p[1] - s.q[i][1]), 0), H = s.al - s.da, n = Math.max(2, s.n && s.n < 80 && Math.abs(H) / s.n < 0.22 ? s.n : Math.round(Math.abs(H) / 0.165)), p = passeggia(s.q, L / n), grande = /Scaloni|Mauro/.test(s.nome), col = grande ? 0xd2c6b0 : 0xb8ad9a, m = s.m;
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], y = s.da + (H * (i + 0.5)) / (p.length - 1), l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / (l || 1), uz = (b.z - a.z) / (l || 1); tinta(col, G.pietra, 0.07); const fo = s.nome.startsWith('Scaloni') ? 3.2 : 0.6; cassa((a.x + b.x) / 2, y - fo, (a.z + b.z) / 2, l / 2 + 0.03, fo, m, ux, uz); if (grande) { tinta(col, G.pietra, 0.03, 0.72); const e = H > 0 ? a : b; cassa(e.x, y - 0.035, e.z, 0.02, 0.012, m, ux, uz, 'EO'); } }
    if (!grande) continue; const r = passeggia(s.q, 1.9); for (const v of [-1, 1]) { let prima: V | null = null; r.forEach((q, i) => { const x = q.x - q.dz * v * (m + 0.12), z = q.z + q.dx * v * (m + 0.12), y = s.da + (H * i) / (r.length - 1); tinta(0xc8bca6, G.pietra); { const fo = s.nome.startsWith('Scaloni') ? 3 : 0.65; cassa(x, y + 0.3 - fo, z, 0.96, fo, 0.16, q.dx, q.dz); } tinta(0x2c2a2e, G.liscio); cassa(x, y + 0.65, z, 0.03, 0.5, 0.03, 1, 0, 'NSEO'); if (prima) for (const k of [0.62, 1.12]) { const a = prima, t: V = [x, y, z]; for (const [d, e] of [[0.025, 0], [0, 0.025]]) { quad([a[0], a[1] + k - e, a[2] + d], [t[0], t[1] + k - e, t[2] + d], [t[0], t[1] + k + 0.03, t[2] - d], [a[0], a[1] + k + 0.03, a[2] - d]); quad([a[0], a[1] + k + 0.03, a[2] - d], [t[0], t[1] + k + 0.03, t[2] - d], [t[0], t[1] + k - e, t[2] + d], [a[0], a[1] + k - e, a[2] + d]); } } prima = [x, y, z]; }); }
  }
}
function muraglie() {
  strato = 'case'; const muro = (q: P2[], k: number) => { const p = passeggia(q, 2); for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i], b = p[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = Math.hypot(b.x - a.x, b.z - a.z) / 2; if (Math.abs(x) > PX || Math.abs(z) > PZ) continue; const s = suolo(x, z); if (s === 1 || s === 8 || casaA(x, z)) continue; const u = quota(x - a.dz * 1.3, z + a.dx * 1.3), w = quota(x + a.dz * 1.3, z - a.dx * 1.3), su = Math.max(u, w), giu = Math.min(u, w), dx = a.dx, dz = a.dz;
    if (k === 0 || k === 1 || k === 9) { if (k === 9 && su - giu < 1) continue; const al = su + (k === 1 ? 1.05 : su - giu > 0.8 ? 0.55 : 0.75), ba = giu - 0.5; tinta(k === 1 ? 0xcabfa8 : 0xb4714e, k === 1 ? G.pietra : G.mattoni, 0.03); cassa(x, (al + ba) / 2, z, l + 0.02, (al - ba) / 2, 0.2, dx, dz, 'NSA' + (i ? '' : 'O') + (i + 2 === p.length ? 'E' : '')); tinta(0xd6cbb6, G.pietra); cassa(x, al + 0.05, z, l + 0.02, 0.06, 0.27, dx, dz, 'NSAB'); }
    else if (k === 2) { strato = 'verde'; for (let e = -l + 0.4; e < l; e += 0.8) palla(x + dx * e, quota(x + dx * e, z + dz * e) + 0.6, z + dz * e, 0.62, 0x4e7a34, G.foglie, 1.15); strato = 'case'; }
    else { strato = 'vicino'; tinta(0x3c4640, G.liscio); const y0 = quota(a.x, a.z), y1 = quota(b.x, b.z), g = Math.floor(l * 2 / 0.4); for (let e = 0; e < g; e++) cassa(a.x + (b.x - a.x) * (e / g), y0 + (y1 - y0) * (e / g) + 0.6, a.z + (b.z - a.z) * (e / g), 0.02, 0.6, 0.02, dx, dz, e % 5 ? 'NS' : 'NSEO'); strato = 'case'; tinta(0x3c4640, G.liscio); for (const h of [0.35, 1.1]) { const o = 0.02; quad([a.x - dz * o, y0 + h, a.z + dx * o], [b.x - dz * o, y1 + h, b.z + dx * o], [b.x - dz * o, y1 + h + 0.05, b.z + dx * o], [a.x - dz * o, y0 + h + 0.05, a.z + dx * o]); quad([b.x + dz * o, y1 + h, b.z - dx * o], [a.x + dz * o, y0 + h, a.z - dx * o], [a.x + dz * o, y0 + h + 0.05, a.z - dx * o], [b.x + dz * o, y1 + h + 0.05, b.z - dx * o]); } }
  } }; for (const m of MURI) muro(m.q, m.k); muro([...COLLE, COLLE[0]], 9);
}

// ---------- case ----------
const INTONACI = [0xf0d8ac, 0xe8b08a, 0xe8cc7a, 0xe6dcc8, 0xd9a08a, 0xd08a5c, 0xeee6d8, 0xc9c29a, 0xdcc4a0], PERSIANE = [0x4a7a4a, 0x3f6a86, 0x7a4a2c, 0x8a3428, 0x56663a], COPPI = [0xc0603a, 0xb4552f, 0xc97448, 0xa85236];
/** Falde del tetto: ogni falda è un piano, il tetto è il più basso di tutti. */
function falde(e: Edificio) {
  let m = 0, ux = 1, uz = 0; for (const l of lati(e)) if (l.l > m) { m = l.l; ux = -l.nz; uz = l.nx; } let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of e.q) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  if (e.tetto === 1 && b1 - b0 > a1 - a0) { [ux, uz] = [-uz, ux]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; } const la = b1 - b0, lu = a1 - a0, k = e.tetto === 4 ? Math.min(2.2, (e.k === 5 ? 3.4 : 2) / (Math.min(la, lu) / 2)) : e.k === 4 ? 0.5 : e.k === 1 ? 0.24 : Math.min(0.42, 5.4 / la);
  // ogni piano: y = c + gx*x + gz*z
  const B = (s: number) => ({ c: -s * (s > 0 ? b0 : b1) * k, gx: -uz * s * k, gz: ux * s * k }), A = (s: number) => ({ c: -s * (s > 0 ? a0 : a1) * k, gx: ux * s * k, gz: uz * s * k });
  if (e.tetto === 0) return [{ c: 0, gx: 0, gz: 0 }]; if (e.tetto === 1) return [B(1), B(-1)]; if (e.tetto === 3) { const s = Math.min(0.28, 2.4 / la) / k, q = B(1); return [{ c: q.c * s, gx: q.gx * s, gz: q.gz * s }]; } return [A(1), A(-1), B(1), B(-1)];
}
function gonfia(q: P2[], d: number[]): P2[] { const n = q.length; return q.map((p, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), n1: P2 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2: P2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2], d1 = d[(i + n - 1) % n], d2 = d[i], det = n1[0] * n2[1] - n1[1] * n2[0]; if (Math.abs(det) < 0.25) return [p[0] + n2[0] * d2, p[1] + n2[1] * d2]; return [p[0] + (d1 * n2[1] - d2 * n1[1]) / det, p[1] + (d2 * n1[0] - d1 * n2[0]) / det]; }); }
export const LAMPADE: V[] = [], CAMINI: V[] = []; export let MUNICIPIO: { x: number; z: number; nx: number; nz: number; y: number } | null = null;
function casa(e: Edificio) {
  seme = 1 + ((EDIFICI.indexOf(e) * 7919 + 13) % 99991); for (let i = 0; i < 4; i++) caso();
  const L = lati(e), loc = LOCALI.find((l) => l.e === e), alt = e.q.map(([x, z]) => quota(x, z)), min = Math.min(...alt), max = Math.max(...alt), sale = (l: (typeof L)[0]) => { for (let f = 1; f < 14; f++) { const t = suolo(l.x + l.nx * f, l.z + l.nz * f); if (t === 1 || t === 2) return f; } return 99; };
  let iP = loc ? L.findIndex((l) => l.x === loc.x && l.z === loc.z) : -1; if (e.k === 6) { let m = 1e9; L.forEach((l, i) => { const d = Math.hypot(l.x - 97, l.z - 107); if (d < m) { m = d; iP = i; } }); }
  if (iP < 0) { let m = 1e9; L.forEach((l, i) => { if (l.l < 2.2 || !BASE.libero(l.x + l.nx * 1.3, l.z + l.nz * 1.3)) return; const s = sale(l) - l.l * 0.15; if (s < m) { m = s; iP = i; } }); }
  const y0 = iP >= 0 ? quota(L[iP].x, L[iP].z) : (min + max) / 2, base = min - 1, su = Math.max(y0, max - 2.2) + e.h, F = falde(e), tetto = (x: number, z: number) => su + Math.min(...F.map((f) => f.c + f.gx * x + f.gz * z)), piatto = e.tetto === 0;
  const mu = e.c ? vissuto(e.c, 0.46) : (e.k === 1 ? 0xb8b0a2 : e.k === 4 ? 0xd9b48a : e.k === 6 ? 0xd2bd94 : INTONACI[Math.floor(caso() * INTONACI.length)]), pers = PERSIANE[Math.floor(caso() * PERSIANE.length)], mat = e.k === 4 || e.k === 5 || e.k === 3 ? G.mattoni : e.k === 1 ? G.asfalto : caso() < 0.09 && !e.c ? G.pietra : G.intonaco;
  if (e.k === 2) { strato = 'case'; for (const [x, z] of e.q) { tinta(0x6a4a30, G.legno); cassa(x, (quota(x, z) + su) / 2, z, 0.09, (su - quota(x, z)) / 2 + 0.1, 0.09, 1, 0, 'NSEO'); } }
  const muta = L.map((l) => { const v = [0.2, 0.5, 0.8].map((t) => casaA(l.a[0] + (l.b[0] - l.a[0]) * t + l.nx * 0.45, l.a[1] + (l.b[1] - l.a[1]) * t + l.nz * 0.45, e)); return { tutto: v.every(Boolean), alto: Math.min(...v.map((c) => (c ? c.h + quota(c.x, c.z) : -99))) }; });
  strato = 'case'; const ep = (EDIFICI.indexOf(e) % 4) * 0.012;
  if (e.k !== 2) L.forEach((l, i) => {
    // dove il lato attraversa il colmo il muro sale a punta
    const T0 = [0, 1]; for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) { const f = (t: number) => { const x = l.a[0] + (l.b[0] - l.a[0]) * t, z = l.a[1] + (l.b[1] - l.a[1]) * t; return F[a].c - F[b].c + (F[a].gx - F[b].gx) * x + (F[a].gz - F[b].gz) * z; }, p = f(0), q = f(1); if (p * q < 0) T0.push(p / (p - q)); } T0.sort((a, b) => a - b);
    const P = (t: number, y: number, o = 0): V => [l.a[0] + (l.b[0] - l.a[0]) * t + l.nx * o, y, l.a[1] + (l.b[1] - l.a[1]) * t + l.nz * o], cima = (t: number) => { const p = P(t, 0); return tetto(p[0], p[2]) + (piatto ? 0.55 : 0); }, giu = e.mh > 1 ? y0 + e.mh - 0.6 : base;
    if (muta[i].tutto && muta[i].alto > su + 0.5) return;
    for (let k = 0; k + 1 < T0.length; k++) { const t = T0[k], w = T0[k + 1]; if (w - t < 1e-4) continue; tinta(mu, mat, 0.035); quad(P(w, giu, -ep), P(t, giu, -ep), P(t, cima(t), -ep), P(w, cima(w), -ep)); if (piatto) { tinta(mu, mat, 0.03, 0.8); quad(P(t, su - 0.05, -0.2), P(w, su - 0.05, -0.2), P(w, cima(w), -0.2), P(t, cima(t), -0.2)); tinta(0xd6cbb6, G.pietra); quad(P(w, cima(w), 0.05), P(t, cima(t), 0.05), P(t, cima(t), -0.25), P(w, cima(w), -0.25)); quad(P(w, cima(w) - 0.14, 0.05), P(t, cima(t) - 0.14, 0.05), P(t, cima(t), 0.05), P(w, cima(w), 0.05)); } }
    if (muta[i].tutto) return; const h0 = quota(l.a[0], l.a[1]), h1 = quota(l.b[0], l.b[1]); if (e.mh < 1 && e.k !== 1) { tinta(0xb2a48e, G.pietra, 0.04); quad(P(1, base, 0.05), P(0, base, 0.05), P(0, Math.max(h0, y0 - 1) + 0.65, 0.05), P(1, Math.max(h1, y0 - 1) + 0.65, 0.05)); quad(P(1, Math.max(h1, y0 - 1) + 0.65, 0.05), P(0, Math.max(h0, y0 - 1) + 0.65, 0.05), P(0, Math.max(h0, y0 - 1) + 0.7, 0), P(1, Math.max(h1, y0 - 1) + 0.7, 0)); }
    facciata(e, l, i === iP, !!loc && i === iP, y0, su, pers, l.l);
  });
  // tetto
  const col = e.ct && e.ct !== 0x77777a ? vissuto(e.ct, 0.52, 0.56) : piatto ? 0x8a8782 : COPPI[Math.floor(caso() * COPPI.length)], g = piatto || e.k === 1 || e.k === 3 ? G.asfalto : G.tegole, q = piatto ? e.q : gonfia(e.q, muta.map((m) => (m.tutto ? 0.02 : e.k === 2 ? 0.25 : 0.42))), sp = 0.17;
  F.forEach((f, i) => { let p = q; for (let j = 0; j < F.length && p.length > 2; j++) { if (j === i) continue; const d = (v: P2) => F[j].c - f.c + (F[j].gx - f.gx) * v[0] + (F[j].gz - f.gz) * v[1], o: P2[] = []; p.forEach((v, k) => { const n = p[(k + 1) % p.length], a = d(v), b = d(n); if (a >= 0) o.push(v); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([v[0] + (n[0] - v[0]) * t, v[1] + (n[1] - v[1]) * t]); } }); p = o; } if (p.length < 3) return; const y = (x: number, z: number) => su + f.c + f.gx * x + f.gz * z; tinta(col, g, 0.05); poli(p, (x, z) => y(x, z) + (piatto ? 0 : 0.1)); if (!piatto) { tinta(0x7a5638, G.legno, 0.05); poli(p, (x, z) => y(x, z) + 0.1 - sp, true); } });
  if (!piatto) { q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)); tinta(col, G.liscio, 0.05, 0.72); for (let k = 0; k < n; k++) { const P = (t: number, o: number): V => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, tetto(x, z) + 0.1 - o, z]; }; quad(P((k + 1) / n, sp), P(k / n, sp), P(k / n, 0), P((k + 1) / n, 0)); } }); }
  if (e.k === 0 && !piatto && e.h > 4 && caso() < 0.75) { const a = e.q[0], t = fra(0.3, 0.6), x = e.x + (a[0] - e.x) * t, z = e.z + (a[1] - e.z) * t; if (dentroPoli(e.q, x, z)) { const y = tetto(x, z); tinta(0xb4714e, G.mattoni); cassa(x, y + 0.5, z, 0.28, 0.75, 0.28); tinta(0x9a5a3a, G.liscio); cassa(x, y + 1.3, z, 0.36, 0.06, 0.36, 1, 0, 'NSEOAB'); if (caso() < 0.3) CAMINI.push([x, y + 1.7 - quota(x, z), z]); } }
  if (e.k === 5) { tinta(0x2c2a2e, G.liscio); const y = tetto(e.x, e.z); cassa(e.x, y + 0.9, e.z, 0.05, 0.9, 0.05); cassa(e.x, y + 1.25, e.z, 0.4, 0.05, 0.05); }
}
function facciata(e: Edificio, l: ReturnType<typeof lati>[0], porta: boolean, locale: boolean, y0: number, su: number, pers: number, lung: number) {
  // da fuori: `u` verso destra, `y` in su, `o` verso di te
  const ux = l.nz, uz = -l.nx, cas = (u: number, y: number, w: number, h: number, o: number, sp: number, f = 'SEOA') => cassa(l.x + ux * u + l.nx * (o + sp / 2), y, l.z + uz * u + l.nz * (o + sp / 2), w / 2, h / 2, sp / 2, ux, uz, f);
  // la faccia S della cassa guarda verso +z locale, che qui è verso fuori
  const terraA = (u: number) => quota(l.x + ux * u + l.nx * 0.4, l.z + uz * u + l.nz * 0.4), bs = strato;
  if (e.k === 5) { // cella campanaria
    if (lung > 1.6) { tinta(0x241c1a, G.liscio); cas(0, su - 1.5, lung * 0.42, 1.7, 0.02, 0.03, 'SA'); tinta(0xd6cbb6, G.pietra); cas(0, su - 2.4, lung * 0.6, 0.14, 0, 0.12); cas(0, su - 0.15, lung, 0.2, 0, 0.14); } return; }
  if (e.k === 3) { if (lung > 3) { tinta(0x3a3634, G.liscio); for (const h of [4, 8, 12]) cas(0, y0 + h, 0.5, 1.1, 0.01, 0.04, 'S'); } return; }
  if (e.k === 4) {
    if (porta && lung > 4) { const y = terraA(0); tinta(0xd9cbb0, G.pietra); cas(0, y + 1.9, 3.2, 4.2, 0, 0.22); tinta(0x5a3420, G.legno); cas(0, y + 1.6, 2.1, 3.2, 0.2, 0.08); tinta(0x3e2416, G.legno); cas(0, y + 1.6, 0.06, 3.2, 0.27, 0.04, 'S'); for (const a of [-0.5, 0.5]) for (const h of [0.9, 2.3]) { tinta(0x74462a, G.legno); cas(a, y + h, 0.7, 1.05, 0.28, 0.04); } tinta(0xd9cbb0, G.pietra); cas(0, y + 4.15, 3.8, 0.28, 0, 0.42, 'SEOAB'); for (let i = 0; i < 3; i++) cas(0, y + 0.08 + i * 0.15 - 0.1, 5 - i * 0.7, 0.16, 0, 1.5 - i * 0.45);
      const yr = su - 2.6, n = 12; for (const [r, o, c, g] of [[1.15, 0.06, 0xd9cbb0, G.pietra], [0.85, 0.1, 0x3a5a78, G.finestra]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, P = (u: number, v: number): V => [l.x + ux * u + l.nx * o, yr + v, l.z + uz * u + l.nz * o]; tinta(c, g, 0.12); tri(P(0, 0), P(Math.cos(a) * r, Math.sin(a) * r), P(Math.cos(b) * r, Math.sin(b) * r)); }
      for (const v of [-1, 1]) { tinta(0xd0a47a, G.mattoni); cas(v * (lung / 2 - 0.35), (y0 + su) / 2, 0.7, su - y0, 0, 0.18); } tinta(0xd9cbb0, G.pietra); cas(0, su - 0.3, lung, 0.25, 0, 0.2, 'SEOAB'); }
    else if (lung > 5) for (let u = -lung / 2 + 2.4; u < lung / 2 - 1.6; u += 4.2) { tinta(0x2c3a4a, G.finestra); cas(u, su - 3.6, 0.9, 2.4, 0.01, 0.03, 'S'); tinta(0xd9cbb0, G.pietra); cas(u, su - 4.9, 1.3, 0.14, 0, 0.14); cas(u, su - 2.3, 1.3, 0.16, 0, 0.12); } return;
  }
  if (e.k === 1) { if (porta && lung > 2.6) { const y = terraA(0), w = Math.min(lung - 0.6, 3.4), h = Math.min(e.h - 0.4, 3); tinta(0x7a8076, G.liscio); cas(0, y + h / 2, w, h, 0, 0.07); strato = 'vicino'; for (let k = 0; k < h / 0.4 - 1; k++) { tinta(0x666c62, G.liscio); cas(0, y + 0.35 + k * 0.4, w, 0.05, 0.05, 0.05); } strato = bs; } return; }
  if (porta) {
    const y = terraA(0), w = locale ? 1.5 : 1.1, h = locale ? 2.4 : 2.15; tinta(0xcfc2aa, G.pietra); for (const v of [-1, 1]) cas(v * (w / 2 + 0.11), y + h / 2, 0.22, h, 0, 0.16); cas(0, y + h + 0.12, w + 0.6, 0.24, 0, 0.2, 'SEOAB'); cas(0, y + 0.03, w + 0.7, 0.18, 0, 0.45); tinta(locale ? 0x7a3a22 : [0x6a4024, 0x3f5a44, 0x5a3020, 0x7c5a34][Math.floor(caso() * 4)], G.legno); cas(0, y + h / 2 + 0.06, w, h, 0, 0.085, 'S'); strato = 'vicino'; for (const v of [-1, 1]) for (const k of [0.28, 0.72]) cas((v * w) / 4, y + h * k + 0.06, w * 0.36, h * 0.34, 0.085, 0.03); tinta(0xd0a040, G.liscio); cas(w * 0.07, y + 1.05, 0.05, 0.09, 0.09, 0.05); strato = bs;
    if (locale) for (const v of [-1, 1]) { const u = v * (w / 2 + (lung / 2 - w / 2) / 2 + 0.1), sp = Math.min(1.5, lung / 2 - w / 2 - 0.55); if (sp < 0.6) continue; tinta(0x3a2a20, G.legno); cas(u, y + 1.45, sp + 0.16, 1.66, 0, 0.09); tinta(0x5a7a88, G.finestra, 0.02, 1.2); cas(u, y + 1.45, sp, 1.5, 0.08, 0.02, 'S'); }
  }
  const com = e.k === 6, curva = com && lung < 1.9, n = curva ? 1 : Math.max(0, Math.floor((lung - 0.7) / 2.45)); if (!n || lung < (curva ? 0.7 : 1.9)) return; const pas = lung / n, alp = Math.max(2.9, (su - y0) / e.piani), pp = com ? 0x9a9a94 : pers;
  for (let f = 0; f < e.piani; f++) for (let i = 0; i < n; i++) {
    const u = -lung / 2 + pas * (i + 0.5), y = y0 + alp * f + 1.65, w = curva ? lung * 0.72 : com ? 1.5 : 0.95, h = com ? 1.7 : f && e.piani > 1 && caso() < 0.12 ? 1 : 1.3; if (y + h / 2 > su - 0.25 || y - h / 2 < terraA(u) + 0.55 || (porta && y - 1.9 < terraA(0) + 1.4 && Math.abs(u) < (locale ? 9 : 1.4)) || (!com && caso() < 0.1)) continue;
    const balc = f > 0 && porta && Math.abs(u) < pas * 0.7 && lung > 4.5 && !com && !(locale && f < 2), gh = caso(); strato = 'lontano'; tinta(0x4a5c68, G.finestra, 0.15); cas(u, y, w, h, 0, 0.03, 'S'); if (!com) for (const v of [-1, 1]) { tinta(pp, G.liscio, 0.06); cas(u + v * (w / 2 + 0.24), y, 0.46, h, 0, 0.04, 'S'); }
    strato = 'vicino'; tinta(0xe2d8c4, G.pietra); cas(u, y + h / 2 + 0.07, w + 0.24, 0.14, 0, 0.09, 'SAEO'); if (!balc) cas(u, y - h / 2 - 0.05, w + 0.34, 0.1, 0, 0.2); tinta(0x4a5c68, G.finestra, 0.15); cas(u, y, w, h, 0, 0.035, 'S'); tinta(0xe8e0d0, G.liscio); cas(u, y, 0.06, h, 0.03, 0.03, 'SEO'); cas(u, y + h * 0.12, w, 0.05, 0.03, 0.03, 'SA');
    if (!com) for (const v of [-1, 1]) { tinta(pp, G.liscio, 0.05); if (gh < 0.13) { cas(u + v * 0.24, y, 0.46, h, 0.05, 0.05); } else cas(u + v * (w / 2 + 0.24), y, 0.46, h, 0, 0.07); tinta(pp, G.liscio, 0.04, 0.72); const o = gh < 0.13 ? u + v * 0.24 : u + v * (w / 2 + 0.24), q = gh < 0.13 ? 0.101 : 0.071; for (let k = 0; k < 4; k++) cas(o, y - h / 2 + (k + 0.6) * (h / 4.2), 0.34, 0.05, q, 0.004, 'S'); }
    if (balc) { strato = 'case'; tinta(0xc8bca6, G.pietra); cas(u, y - h / 2 - 0.2, 2.3, 0.14, 0, 0.95, 'SEOAB'); strato = 'vicino'; tinta(0x2c2a2e, G.liscio); for (let k = 0; k <= 10; k++) cas(u - 1.1 + k * 0.22, y - h / 2 + 0.35, 0.03, 0.95, 0.88, 0.03, 'SEON'); for (const v of [-1.1, 1.1]) for (let k = 0; k < 4; k++) cas(u + v, y - h / 2 + 0.35, 0.03, 0.95, 0.1 + k * 0.22, 0.03, 'SEON'); cas(u, y - h / 2 + 0.84, 2.28, 0.05, 0.86, 0.06, 'SEONAB'); for (const v of [-1.1, 1.1]) cas(u + v, y - h / 2 + 0.84, 0.05, 0.05, 0, 0.9, 'EOA'); }
    else if (gh > 0.78 && !com) { tinta(0xa8583a, G.liscio); cas(u, y - h / 2 + 0.08, w, 0.18, 0.05, 0.2); for (const v of [-0.3, 0, 0.3]) palla(l.x + ux * (u + v) + l.nx * 0.16, y - h / 2 + 0.27, l.z + uz * (u + v) + l.nz * 0.16, 0.15, [0xd03a4a, 0xe06a8a, 0x6a9a44, 0xe8b040][Math.floor(caso() * 4)], G.liscio); }
    strato = bs;
  }
  if (com && porta) { MUNICIPIO = { x: l.x, z: l.z, nx: l.nx, nz: l.nz, y: y0 }; }
  if (e.k === 0 && lung > 3 && caso() < 0.12) { const u = lung / 2 - 0.5, y = terraA(u) + 2.75; strato = 'vicino'; tinta(0x2c2a2e, G.liscio); cas(u, y + 0.2, 0.05, 0.05, 0, 0.5); tinta(0xffc070, G.lampada); cas(u, y, 0.2, 0.26, 0.38, 0.2, 'SEOAN'); strato = bs; LAMPADE.push([l.x + ux * u + l.nx * 0.48, 2.75, l.z + uz * u + l.nz * 0.48]); }
}

// ---------- verde e arredi ----------
/** Tronchi contro cui si sbatte. */
export const TRONCHI: [number, number, number][] = [];
function albero(x: number, z: number, k: number, tipo: number, urta = true) {
  if (casaA(x, z) || Math.abs(x) > PX - 1 || Math.abs(z) > PZ - 1) return; const s = suolo(x, z); if (s === 1 || s === 8) return; const y = quota(x, z); strato = 'verde'; if (urta) TRONCHI.push([x, z, 0.16 * k + 0.05]);
  if (tipo === 1) { tinta(0x5e452e, G.legno); tronco(x, y - 0.2, z, 0.14 * k, 0.1 * k, 1.1 * k, 5, false); for (let i = 0; i < 4; i++) { tinta(0x3c5c34, G.foglie, 0.08, 1 + i * 0.06); tronco(x, y + (0.7 + i * 1.5) * k, z, (0.85 - i * 0.17) * k, i === 3 ? 0 : (0.62 - i * 0.16) * k, 1.7 * k, 6, false); } }
  else if (tipo === 2) { tinta(0x7a6a50, G.legno); tronco(x, y - 0.2, z, 0.2 * k, 0.14 * k, 1.1 * k, 5, false); for (let i = 0; i < 3; i++) palla(x + Math.sin(i * 2.1 + x) * 0.7 * k, y + (1.75 + i * 0.3) * k, z + Math.cos(i * 2.1 + x) * 0.7 * k, 1.05 * k, 0x8a9a68, G.foglie, 0.8); }
  else { tinta(0x64492f, G.legno); tronco(x, y - 0.2, z, 0.2 * k, 0.12 * k, 2.4 * k, 6, false); for (let i = 0; i < 4; i++) palla(x + Math.sin(i * 2.3 + x) * 0.8 * k, y + (2.7 + i * 0.55) * k, z + Math.cos(i * 2.3 + x) * 0.8 * k, (1.25 - i * 0.14) * k, i % 2 ? 0x6f9a42 : 0x628c3a, G.foglie, 0.88, i === 0); }
}
function verde() {
  for (const [x, z] of ALBERI) if (!davanti(x, z, 9, 4.2)) albero(x, z, fra(0.95, 1.35), 0);
  for (const a of AREE) { const X = a.q.map((p) => p[0]), Z = a.q.map((p) => p[1]), x0 = Math.max(-PX, Math.min(...X)), x1 = Math.min(PX, Math.max(...X)), z0 = Math.max(-PZ, Math.min(...Z)), z1 = Math.min(PZ, Math.max(...Z)), area = Math.max(0, (x1 - x0) * (z1 - z0)); if (!area) continue;
    if (a.k === 3) { const n = Math.min(260, area / 34); for (let i = 0; i < n; i++) { const x = fra(x0, x1), z = fra(z0, z1); if (dentroPoli(a.q, x, z)) albero(x, z, fra(1, 1.8), caso() < 0.2 ? 1 : 0); } }
    else if (a.k === 2) { for (let x = x0 + 2; x < x1; x += 6.5) for (let z = z0 + 2; z < z1; z += 6.5) if (dentroPoli(a.q, x, z)) albero(x + fra(-0.5, 0.5), z + fra(-0.5, 0.5), fra(0.9, 1.25), 2); }
    else if (a.k === 4) { const n = Math.min(24, area / 160); for (let i = 0; i < n; i++) { const x = fra(x0, x1), z = fra(z0, z1); if (dentroPoli(a.q, x, z)) { if (caso() < 0.45) albero(x, z, fra(0.8, 1.2), caso() < 0.5 ? 1 : 0); else { strato = 'verde'; palla(x, quota(x, z) + 0.35, z, fra(0.4, 0.7), 0x5a8a3c, G.foglie, 0.9); } } } }
    else if (a.k === 1) { // filari di Montepulciano
      const c = 0.8, s = 0.6; strato = 'verde'; let tot = 0; for (let v = -500; v < 500 && tot < 900; v += 2.4) for (let u = -500; u < 500; u += 2.6) { const x = v * c - u * s, z = v * s + u * c; if (x < x0 || x > x1 || z < z0 || z > z1 || !dentroPoli(a.q, x, z)) continue; tot++; const y = quota(x, z); tinta(0x7a6248, G.legno); cassa(x, y + 0.75, z, 0.04, 0.85, 0.04, 1, 0, 'NSEO'); palla(x + 0.6 * -s, y + 1.35, z + 0.6 * c, 0.72, caso() < 0.3 ? 0x9a9a3c : 0x6a8f38, G.foglie, 0.62); } } }
  // cipressi e ciuffi nei prati
  for (let i = 0; i < 5200; i++) { const x = fra(-PX, PX), z = fra(-PZ, PZ), s = suolo(x, z); if (s !== 0 && s !== 7) continue; const y = quota(x, z), t = caso(); strato = 'vicino'; if (t < 0.6) for (let k = 0; k < 4; k++) { tinta(0x86a848, G.foglie, 0.15); const a = fra(0, 6), r = 0.14, h = fra(0.2, 0.5), bx = x + fra(-0.2, 0.2), bz = z + fra(-0.2, 0.2); tri([bx - Math.cos(a) * 0.05, y - 0.03, bz - Math.sin(a) * 0.05], [bx + Math.cos(a) * 0.05, y - 0.03, bz + Math.sin(a) * 0.05], [bx + fra(-r, r), y + h, bz + fra(-r, r)]); } else if (t < 0.85) palla(x, y + 0.24, z, 0.09, [0xd8483a, 0xf0e8d8, 0xe8b83a, 0x8a6ac0][Math.floor(caso() * 4)], G.liscio, 0.6); else if (t < 0.985) palla(x, y, z, fra(0.14, 0.4), 0xa89c88, G.pietra, 0.7); else albero(x, z, fra(0.9, 1.4), Math.floor(caso() * 3)); }
}
function arredi() {
  for (const [x, z] of LAMPIONI) { if (casaA(x, z) || davanti(x, z, 7, 1.8)) continue; const y = quota(x, z); strato = 'case'; tinta(0x2e3234, G.liscio); tronco(x, y - 0.2, z, 0.1, 0.05, 4.6, 6); tronco(x, y - 0.1, z, 0.16, 0.12, 0.7, 6); cassa(x, y + 4.42, z, 0.24, 0.04, 0.24); tinta(0xffc070, G.lampada); cassa(x, y + 4.2, z, 0.14, 0.18, 0.14); TRONCHI.push([x, z, 0.13]); LAMPADE.push([x, 4.2, z]); }
  strato = 'case'; const anello = (x: number, z: number, y: number, r: number, h: number, col: number, g: number, n = 16) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; tinta(col, g, 0.07); cassa(x + Math.cos(a) * r, y + h / 2 - 0.3, z + Math.sin(a) * r, (3.1416 * r) / n + 0.05, h / 2 + 0.3, 0.17, -Math.sin(a), Math.cos(a), 'NSEOA'); } }, disco = (x: number, z: number, y: number, r: number, col: number, g: number, n = 16) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; tinta(col, g, 0.08); tri([x, y, z], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r]); } };
  // fontana di piazza della Liberazione
  { const [x, z] = FONTANA, y = quota(x, z); anello(x, z, y, 2.4, 0.62, 0xd2c6b0, G.pietra); disco(x, z, y + 0.46, 2.3, 0x4aa8c8, G.acqua); tinta(0xd2c6b0, G.pietra); tronco(x, y, z, 0.45, 0.3, 1.6, 8); tronco(x, y + 1.5, z, 0.3, 1, 0.3, 10); disco(x, z, y + 1.81, 0.9, 0x5ab8d4, G.acqua, 10); tinta(0xd2c6b0, G.pietra); tronco(x, y + 1.7, z, 0.18, 0.1, 0.7, 6); }
  // vasca, Padre Pio e monumento ai caduti intorno a Santa Maria
  { const x = -136, z = -124, y = quota(x, z); anello(x, z, y, 2.3, 0.5, 0xc8bca6, G.pietra); disco(x, z, y + 0.36, 2.2, 0x6ac0d0, G.acqua); }
  const figura = (x: number, z: number, h: number, col: number) => { const y = quota(x, z); tinta(0xd8ccb6, G.pietra); cassa(x, y + 0.5, z, 0.75, 0.5, 0.75); cassa(x, y + 1.15, z, 0.55, 0.2, 0.55); tinta(col, G.liscio, 0.08); tronco(x, y + 1.3, z, 0.42, 0.26, h * 0.72, 7); palla(x, y + 1.3 + h * 0.84, z, 0.2, col, G.liscio, 1.2); for (const v of [-1, 1]) { tinta(col, G.liscio); cassa(x + v * 0.32, y + 1.3 + h * 0.5, z + 0.12, 0.1, h * 0.17, 0.12); } TRONCHI.push([x, z, 0.85]); }; figura(-145, -123.5, 2, 0x6a5236); figura(-211.4, -152.9, 2.4, 0x4c5a4c);
  { const x = -211.4, z = -157, y = quota(x, z); tinta(0xd8ccb6, G.pietra); cassa(x, y + 2, z, 2.2, 2.4, 0.25); tinta(0x8a2a20, G.liscio); cassa(x, y + 0.9, z + 0.4, 0.8, 0.08, 0.1); }
  // traliccio
  { const x = 16.5, z = -32, y = quota(x, z); tinta(0xc83a2e, G.liscio); for (let i = 0; i < 10; i++) { tinta(i % 2 ? 0xe8e4dc : 0xc83a2e, G.liscio); tronco(x, y + i * 2.5, z, 0.3 - i * 0.022, 0.28 - i * 0.022, 2.5, 4, false); } TRONCHI.push([x, z, 0.4]); }
}
export const FONTANA: P2 = [71.2, 88.2];

// ---------- materiale ----------
function materiale() {
  const m = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }); m.defines = { FERMO: '' };
  m.onBeforeCompile = (x) => {
    x.uniforms.vento = vento; x.uniforms.sera = sera;
    x.vertexShader = 'attribute vec4 tinta; flat varying vec4 vTinta; varying vec3 vG; uniform float vento;\n' + x.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vTinta = vec4(tinta.rgb / .8, tinta.w * 100.); vG = transformed;
 if (abs(vTinta.w - 8.) < .5) { transformed.x += sin(vento * 1.4 + position.x * .7 + position.y) * .045; transformed.z += cos(vento * 1.1 + position.z * .8) * .045; }
 if (abs(vTinta.w - 12.) < .5) transformed.y += sin(vento * 2.6 + position.x * 3.1) * .03 + sin(vento * 2.1 + position.z * 3.7) * .03;`);
    const D = (k: keyof typeof DISEGNO) => DISEGNO[k].replace('gN(vG*vec3(2.6,.55,2.6)))*.1;', 'gN(vG*vec3(.9,.3,.9)))*.05;').replace(/gr-=\(1\.-smoothstep\(\.0,1\.3,vG\.y\)\)[^;]*;/, '');
    x.fragmentShader = 'flat varying vec4 vTinta; varying vec3 vG; uniform float sera;\n' + FUN + x.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 float tg = floor(vTinta.w + .5), gd = length(vViewPosition), vic = 1. - smoothstep(9., 26., gd), vic2 = 1. - smoothstep(3., 9., gd), vicT = 1. - smoothstep(30., 85., gd), gr = 0.; vec3 nW = normalize(cross(dFdx(vG), dFdy(vG))), gO = abs(nW); if (nW.y < 0.) nW = -nW; float acceso = 0.;
 diffuseColor.rgb *= vTinta.rgb;
 if (tg == 1.) { ${D('intonaco')} } else if (tg == 2.) { ${D('pietra')} } else if (tg == 3.) { ${D('terra')} } else if (tg == 4.) { ${D('legno')} }
 else if (tg == 5.) { vec2 gi = normalize(nW.xz + vec2(1e-4)); float w = dot(vG.xz, gi) / max(.35, nW.y) / .4, r = floor(w), u = dot(vG.xz, vec2(-gi.y, gi.x)) / .27 + mod(r, 2.) * .5, f = fract(w), c = abs(fract(u) - .5) * 2.; gr = ((gH(vec3(floor(u), r, 1.7)) - .5) * .42 + (f - .45) * .24 + (1. - c * c) * .16 - smoothstep(.8, 1., c) * .3 - smoothstep(.86, 1., f) * .4) * vicT + (gN(vG * .5) - .5) * .2; }
 else if (tg == 6.) { vec2 q = mat2(.83, .56, -.56, .83) * vG.xz; float r = floor(q.y / .46), u = q.x / .72 + gH(vec3(r, 3., 1.)) * 3.; float e = max(abs(fract(q.y / .46) - .5) * 1.0, abs(fract(u) - .5) * 1.02); gr = ((gH(vec3(floor(u), r, 2.)) - .5) * .3 - smoothstep(.44, .49, e) * .5 * (1. - smoothstep(10., 32., gd))) * vicT + (gN(vG * 3.) - .5) * .14; }
 else if (tg == 7.) { vec2 t = normalize(vec2(-nW.z, nW.x) + vec2(1e-4)); float y = vG.y / .13, r = floor(y), u = dot(vG.xz, t) / .36 + mod(r, 2.) * .5, e = max(abs(fract(y) - .5) * .96, abs(fract(u) - .5)); gr = ((gH(vec3(floor(u), r, 4.)) - .5) * .34 + smoothstep(.42, .47, e) * .28) * (1. - smoothstep(14., 45., gd)) + (gN(vG * .8) - .5) * .22; }
 else if (tg == 9.) { float h = fract(vTinta.b * 917.3 + vTinta.r * 411.7); acceso = sera * step(.52, h); gr = (gN(vG * 1.3) - .5) * .5 + .15 * step(.5, fract((vG.x + vG.y + vG.z) * .45)); }
 else if (tg == 10.) acceso = sera * 1.7;
 else if (tg == 11.) gr = (gN(vG * .7) - .5) * .16 + (gN(vG * 41.) - .5) * .3 * vic - smoothstep(.66, .7, gN(vG * 1.7)) * .1;
 diffuseColor.rgb *= max(0., 1. + gr * 1.1);`).replace('#include <opaque_fragment>', ` { vec3 nb = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); float fb = 1. - abs(dot(nb, normalize(vViewPosition))); fb *= fb * fb; outgoingLight = outgoingLight * (1. + fb * .5 * vicT) + diffuseColor.rgb * fb * .04; if (tg == 12.) outgoingLight += vec3(.05, .16, .2); outgoingLight = mix(outgoingLight, vec3(1.25, .74, .3), min(1., acceso) * .92) * (tg == 10. ? 1. + acceso : 1.); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tollo'; return m;
}
/** Davanti all'entrata di un locale: niente che copra porta e insegna. */
function davanti(x: number, z: number, fondo: number, largo: number) { return LOCALI.some((l) => { const a = (x - l.x) * l.nx + (z - l.z) * l.nz; return a > -1 && a < fondo && Math.abs((x - l.x) * l.nz - (z - l.z) * l.nx) < largo; }); }
const lavori: (() => void)[] = [terra, strade, scale, muraglie, ...EDIFICI.map((e) => () => casa(e)), verde, arredi];
/** Un pezzetto alla volta mentre sei ancora in casa, così uscire non fa aspettare. Vero se manca ancora qualcosa. */
export function preparaPaese(ms: number) { const t = performance.now(); while (lavori.length && performance.now() - t < ms) lavori.shift()!(); if (!lavori.length && !fatto) paeseFermo(); return !fatto; }
let fatto: { gruppo: T.Group; pezzi: { m: T.Mesh; s: Strato; x: number; z: number }[] } | null = null;
/** Il paese fermo, pronto da mettere in scena. La prima volta si costruisce. */
export function paeseFermo() {
  while (lavori.length) lavori.shift()!(); if (fatto) return fatto;
  const gruppo = new T.Group(), mat = materiale(), prof = new T.MeshDepthMaterial(); prof.defines = { ...(prof.defines ?? {}), FERMO: '' }; const pezzi: { m: T.Mesh; s: Strato; x: number; z: number }[] = []; const e1 = new T.Vector3(), e2 = new T.Vector3(), a = new T.Vector3();
  for (const [id, s] of sacchi) { const t = /^([a-z]+)(-?\d+),(-?\d+)$/.exec(id)!, g = new T.BufferGeometry(), p = s.p.slice(0, s.n * 3), n = new Int8Array(s.n * 4); for (let i = 0; i < s.n; i += 3) { a.fromArray(p, i * 3); e1.fromArray(p, i * 3 + 3).sub(a); e2.fromArray(p, i * 3 + 6).sub(a); e1.cross(e2).normalize(); for (let k = i; k < i + 3; k++) { n[k * 4] = e1.x * 127; n[k * 4 + 1] = e1.y * 127; n[k * 4 + 2] = e1.z * 127; } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 4, true)); g.setAttribute('tinta', new T.BufferAttribute(s.t.slice(0, s.n * 4), 4, true)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.userData.fermo = true; m.customDepthMaterial = prof; const st = t[1] as Strato; m.castShadow = st === 'case' || st === 'verde' || st === 'vicino'; m.receiveShadow = true; m.matrixAutoUpdate = true; gruppo.add(m); pezzi.push({ m, s: st, x: (+t[2] + 0.5) * passo(st), z: (+t[3] + 0.5) * passo(st) }); }
  sacchi.clear(); return (fatto = { gruppo, pezzi });
}
/** Da vicino i particolari, da lontano solo le sagome. */
export function sfoltisci(x: number, z: number) { if (!fatto) return; for (const p of fatto.pezzi) { const d = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) - passo(p.s) / 2; if (p.s === 'vicino') p.m.visible = d < 48; else if (p.s === 'lontano') p.m.visible = d >= 48 && d < 330; else if (p.s === 'verde') p.m.visible = d < 380; } }
