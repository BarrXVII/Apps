/** Dove si passa e dove no, i locali e la rete per trovare la strada. Solo numeri, niente grafica: si prova nei test. */
import type { Posto } from './mondo';
import { EDIFICI, MURI, PX, PZ, QUOTE, HX, SCALE, VIE, AREE, dentroPoli, lungo, riempi, type Edificio, type P2 } from './tollo';
export { PX, PZ } from './tollo';
/** x, z, larghezza, profondità */
export type Zona4 = [number, number, number, number];
export const dentro = ([a, b, w, d]: Zona4, x: number, z: number, m = 0) => Math.abs(x - a) < w / 2 + m && Math.abs(z - b) < d / 2 + m;
/** Il parco intorno a Santa Maria e il bosco sotto il paese: di sera ci succedono cose. */
export const CIMITERO: Zona4 = [-196, -166, 74, 22], BOSCO: Zona4 = [72, -166, 90, 60];
const NX = PX * 2, NZ = PZ * 2, LARGO = 0.42;
export class Rete {
  /** 0 libero, 1 casa, 2 ostacolo basso */
  muro = new Uint8Array(NX * NZ); private campi = new Map<number, Uint16Array>(); private coda = new Int32Array(NX * NZ);
  cella(x: number, z: number) { const i = Math.floor(x + PX), j = Math.floor(z + PZ); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  private centro(c: number): P2 { return [(c % NX) + 0.5 - PX, Math.floor(c / NX) + 0.5 - PZ]; }
  segna(i: number, j: number, v: 1 | 2) { const c = j * NX + i; if (v === 1 || !this.muro[c]) this.muro[c] = v; }
  /** `basso`: ci si sbatte ma ci si vede sopra (recinti, pozzi, tombe). */
  blocca(x: number, z: number, hx: number, hz: number, basso = false) { for (let j = Math.max(0, Math.floor(z - hz - LARGO + PZ)); j < Math.min(NZ, z + hz + LARGO + PZ); j++) for (let i = Math.max(0, Math.floor(x - hx - LARGO + PX)); i < Math.min(NX, x + hx + LARGO + PX); i++) if (Math.abs(i + 0.5 - PX - x) < hx + LARGO && Math.abs(j + 0.5 - PZ - z) < hz + LARGO) this.segna(i, j, basso ? 2 : 1); this.campi.clear(); }
  libero(x: number, z: number) { const c = this.cella(x, z); return c >= 0 && !this.muro[c]; }
  /** Cella libera più vicina. */
  private vicina(x: number, z: number) { const c = this.cella(x, z); if (c >= 0 && !this.muro[c]) return c; for (let r = 1; r < 7; r++) { let m = -1, md = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = this.cella(x + i, z + j); if (k >= 0 && !this.muro[k] && i * i + j * j < md) { md = i * i + j * j; m = k; } } if (m >= 0) return m; } return -1; }
  /** Quanti metri mancano per arrivare a (x, z), fino a `raggio` metri di strada. */
  campo(x: number, z: number, raggio = 130) {
    const s = this.vicina(x, z); if (s < 0) return null; const id = s * 2 + (raggio > 130 ? 1 : 0), gia = this.campi.get(id); if (gia) { this.campi.delete(id); this.campi.set(id, gia); return gia; }
    const v = this.campi.size >= 14 ? this.campi.keys().next().value! : -1, f = v >= 0 ? this.campi.get(v)! : new Uint16Array(NX * NZ); if (v >= 0) this.campi.delete(v);
    f.fill(65535); f[s] = 0; const q = this.coda; let a = 0, b = 0; q[b++] = s; while (a < b) { const c = q[a++], i = c % NX, d = f[c] + 1; if (d > raggio) break; for (let k = 0; k < 4; k++) { const n = k === 0 ? (i > 0 ? c - 1 : -1) : k === 1 ? (i < NX - 1 ? c + 1 : -1) : k === 2 ? c - NX : c + NX; if (n >= 0 && n < f.length && !this.muro[n] && f[n] > d) { f[n] = d; q[b++] = n; } } }
    this.campi.set(id, f); return f;
  }
  /** Metri di strada, non in linea d'aria. */
  strada(ax: number, az: number, bx: number, bz: number, raggio = 130) { const f = this.campo(bx, bz, raggio), c = this.vicina(ax, az); return !f || c < 0 || f[c] === 65535 ? Infinity : f[c]; }
  vede(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.4); if (l > 90) return false; for (let i = 1; i < n; i++) if (!this.libero(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
  /** Una casa intera in mezzo: chi sta dietro non si vede proprio. */
  coperto(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.6), px = -(bz - az) / l, pz = (bx - ax) / l; for (const s of [-0.9, 0, 0.9]) { let chiuso = false; for (let i = 1; i < n; i++) { const k = i / n, c = this.cella(ax + (bx - ax) * k + px * s * k, az + (bz - az) * k + pz * s * k); if (c >= 0 && this.muro[c] === 1) { chiuso = true; break; } } if (!chiuso) return false; } return true; }
  /** Il prossimo punto verso cui andare per arrivare da `a` a `b` girando intorno alle case. */
  passo(ax: number, az: number, bx: number, bz: number): P2 {
    if (this.vede(ax, az, bx, bz)) return [bx, bz]; let c = this.vicina(ax, az), f = this.campo(bx, bz); if (f && c >= 0 && f[c] === 65535) f = this.campo(bx, bz, 1200); if (!f || c < 0 || f[c] === 65535) return [bx, bz];
    let meglio = this.centro(c); for (let k = 0; k < 12 && f[c] > 0; k++) { let n = c; for (const j of [c - 1, c + 1, c - NX, c + NX]) if (j >= 0 && j < f.length && f[j] < f[n]) n = j; if (n === c) break; c = n; const p = this.centro(c); if (k > 1 && !this.vede(ax, az, p[0], p[1])) break; meglio = p; }
    return meglio;
  }
}
/** Che terreno c'è, metro per metro: 0 prato, 1 strada, 2 lastricato, 3 terra battuta, 4 cortile, 5 vigna, 6 frutteto, 7 bosco, 8 scala, 9 campo coltivato. */
export const SUOLO = new Uint8Array(NX * NZ);
/** Cellette troppo ripide per camminarci. */
export const RIPIDE = new Uint8Array(NX * NZ);
export const suolo = (x: number, z: number) => { const i = Math.floor(x + PX), j = Math.floor(z + PZ); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : SUOLO[j * NX + i]; };
/** Case vicine a un punto, senza scorrerle tutte. */
const Q = 14, griglia = new Map<number, Edificio[]>(); for (const e of EDIFICI) for (let i = Math.floor((e.x - e.r) / Q); i <= Math.floor((e.x + e.r) / Q); i++) for (let j = Math.floor((e.z - e.r) / Q); j <= Math.floor((e.z + e.r) / Q); j++) { const k = i * 1000 + j, l = griglia.get(k); if (l) l.push(e); else griglia.set(k, [e]); }
export const casaA = (x: number, z: number, tranne?: Edificio) => griglia.get(Math.floor(x / Q) * 1000 + Math.floor(z / Q))?.find((e) => e !== tranne && e.mh < 2 && e.k !== 2 && dentroPoli(e.q, x, z));
/** Un lato di una casa: centro, normale verso fuori, lunghezza. */
export function lati(e: Edificio) { return e.q.map((a, i) => { const b = e.q[(i + 1) % e.q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; }); }

function base() {
  const r = new Rete(), S = SUOLO; const K: Record<number, number> = { 1: 5, 2: 6, 3: 7, 8: 9, 5: 2 };
  for (const e of EDIFICI) if (e.k !== 2 && e.mh < 2) lungo([...e.q, e.q[0]], 4.5, (i, j) => { S[j * NX + i] = 4; });
  for (const a of AREE) if (K[a.k]) riempi(a.q, (i, j) => { S[j * NX + i] = K[a.k]; });
  for (const via of VIE) lungo(via.q, via.m + 0.35, (i, j) => { S[j * NX + i] = via.s === 1 ? 2 : via.s === 3 ? 3 : 1; });
  // dove il terreno strapiomba non si sale, tranne che sulle scale
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * HX + i, a = Math.abs(QUOTE[k + 1] - QUOTE[k]) + Math.abs(QUOTE[k + HX + 1] - QUOTE[k + HX]), b = Math.abs(QUOTE[k + HX] - QUOTE[k]) + Math.abs(QUOTE[k + HX + 1] - QUOTE[k + 1]); if (Math.hypot(a, b) / 2 > 0.82) RIPIDE[j * NX + i] = 1; }
  for (const s of SCALE) { const apre = (q: P2[], m: number) => lungo(q, m, (i, j) => { RIPIDE[j * NX + i] = 0; }); apre(s.q, s.m + 0.2); lungo(s.q, s.m + 0.4, (i, j) => { S[j * NX + i] = 8; }); }
  for (const via of VIE) lungo(via.q, via.m, (i, j) => { RIPIDE[j * NX + i] = 0; });
  for (let c = 0; c < RIPIDE.length; c++) if (RIPIDE[c]) r.muro[c] = 2;
  for (const m of MURI) lungo(m.q, 0.55, (i, j) => { const t = S[j * NX + i]; if (t !== 1 && t !== 8 && t !== 2) r.segna(i, j, 2); });
  for (const e of EDIFICI) { if (e.k === 2 || e.mh >= 2) continue; riempi(e.q, (i, j) => r.segna(i, j, 1)); lungo([...e.q, e.q[0]], LARGO, (i, j) => r.segna(i, j, 1)); }
  return r;
}
export const BASE = base();
/** Una rete nuova con le case già dentro: panchine e alberi si aggiungono dopo. */
export function nuovaRete() { const r = new Rete(); r.muro.set(BASE.muro); return r; }

export interface Locale { a: Posto; x: number; z: number; nx: number; nz: number; e: Edificio; l: number }
/** I locali del gioco hanno nomi inventati e stanno in case vere: per ognuno si cerca la facciata giusta vicino a dove deve stare. */
const DOVE: [Posto, number, number][] = [['pub', 84, 66], ['alimentari', 118, 72], ['ristorante', 58, 92], ['cinema', 128, 98], ['cella', 104, 122], ['casa', 58, 48], ['mobili', 34, 28], ['palestra', 12, 4], ['discoteca', -86, -84]];
export const LOCALI: Locale[] = (() => {
  const presi = new Set<Edificio>(), out: Locale[] = [], centro = [89, 91] as const, zona = BASE.campo(centro[0], centro[1], 900)!, S = SUOLO;
  for (const [a, x, z] of DOVE) {
    let m: Locale | null = null, md = 1e9; for (const e of EDIFICI) { if (e.k !== 0 || e.h < 4 || presi.has(e) || Math.hypot(e.x - x, e.z - z) > 75 || e.nome) continue; for (const l of lati(e)) { if (l.l < 5) continue; const px = l.x + l.nx * 1.6, pz = l.z + l.nz * 1.6, c = BASE.cella(px, pz); if (c < 0 || zona[c] === 65535) continue; let ok = true, via = 99; for (const u of [-1.9, 0, 1.9]) for (const f of [1.1, 2, 3]) if (!BASE.libero(l.x - l.nz * u + l.nx * f, l.z + l.nx * u + l.nz * f)) ok = false; if (!ok) continue; for (let f = 1; f < 12; f++) { const t = S[BASE.cella(l.x + l.nx * f, l.z + l.nz * f)]; if (t === 1 || t === 2) { via = f; break; } } const d = Math.hypot(l.x - x, l.z - z) + via * 3 + (out.some((o) => Math.hypot(o.x - l.x, o.z - l.z) < 11) ? 60 : 0); if (via < 12 && d < md) { md = d; m = { a, x: l.x, z: l.z, nx: l.nx, nz: l.nz, e, l: l.l }; } } }
    if (m) { presi.add(m.e); out.push(m); }
  }
  return out;
})();
/** Dove si esce quando si torna fuori. */
export function soglia(a: Posto): [number, number, number] { const e = LOCALI.find((l) => l.a === a) ?? LOCALI.find((l) => l.a === 'casa')!; return [e.x + e.nx * 1.5, e.z + e.nz * 1.5, Math.atan2(-e.nx, -e.nz)]; }
