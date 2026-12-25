/** La pianta del paese: case, vicoli, piazze e la rete per trovare la strada. Solo numeri, niente grafica. */
import type { Posto } from './mondo';

/** Mezza misura del paese. */
export const PX = 62, PZ = 50;
/** `x, z` centro, `w` larghezza, `d` profondità. */
export type Zona4 = [number, number, number, number];
export type Lato = 'n' | 's' | 'e' | 'o';
export interface Ed { x: number; z: number; w: number; d: number; h: number; lato: Lato; m: string; a?: Posto; ins?: [string, string]; tetto?: number; /** casa dei vicoli */ v?: boolean }
export const CENTRO: Ed[] = [
  { x: -24, z: -18, w: 10, d: 8, h: 4.2, lato: 's', m: 'boiserie', a: 'casa', ins: ['CASA TUA', '#ffd8a0'], tetto: 3 },
  { x: -9, z: -18, w: 12, d: 8, h: 5.6, lato: 's', m: 'fac2', a: 'pub', ins: ['BAR GINA', '#ffb02a'] },
  { x: 6, z: -18, w: 12, d: 8, h: 6.4, lato: 's', m: 'fac1', a: 'ristorante', ins: ['DA GINO', '#5affb0'] },
  { x: 24, z: -16, w: 11, d: 11, h: 7.5, lato: 's', m: 'fac4', a: 'cinema', ins: ['CINEMA', '#ff3a5a'], tetto: 1.4 },
  { x: 25, z: 10, w: 9, d: 12, h: 5.4, lato: 'o', m: 'fac3', a: 'mobili', ins: ['MOBILI IVO', '#5ad0ff'] },
  { x: 5, z: 18, w: 11, d: 8, h: 5.2, lato: 'n', m: 'fac1', a: 'alimentari', ins: ['ALIMENTARI', '#ffd04a'] },
  { x: -9, z: 19, w: 10, d: 8, h: 6.6, lato: 'n', m: 'fac3' }, { x: -24, z: 17, w: 9, d: 10, h: 5.8, lato: 'e', m: 'fac2' }, { x: -29, z: 0, w: 7, d: 9, h: 6.2, lato: 'e', m: 'fac4' },
  { x: 16.5, z: 20, w: 6, d: 7, h: 7.2, lato: 'n', m: 'fac4' },
  { x: 38.6, z: 0.4, w: 10, d: 11, h: 6, lato: 'o', m: 'fac5', a: 'discoteca', ins: ['BABILONIA', '#ff4ad8'], tetto: 1.2 },
  { x: -41.2, z: -0.2, w: 10, d: 9, h: 5.4, lato: 'e', m: 'mattoni', a: 'palestra', ins: ['PALESTRA', '#ff7a2a'], tetto: 1.4 },
  { x: 20, z: -30.2, w: 10, d: 8.4, h: 5.6, lato: 's', m: 'fac7', a: 'cella', ins: ['CASERMA', '#6aa8ff'] },
];
export const CHIESA = { x: -19, z: 36, w: 7, d: 9 }, CAMPANILE = { x: -13.6, z: 38, w: 3.4, d: 3.4 };
/** Aree all'aperto con una loro vita: di sera ci trovi qualcuno. */
export const CIMITERO: Zona4 = [-47, 36.5, 21, 18], BOSCO: Zona4 = [-46.5, -35.8, 22, 20];
export const dentro = ([x, z, w, d]: Zona4, a: number, b: number, bordo = 0) => Math.abs(a - x) < w / 2 + bordo && Math.abs(b - z) < d / 2 + bordo;

const dado = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Rettangoli da riempire di case, `[x0, z0, x1, z1]`. */
const QUARTIERI: Zona4[] = [
  [-33, -46, 13.4, -25], [16, -46, 25, -36.8], [27.6, -46, 58, -25],
  [-34, 26.4, -26.4, 46], [-9.4, 26.4, 58, 46],
  [-58, -22, -36.2, -11.4], [-58, -5.2, -48.8, 5], [-58, 10.6, -36.2, 23],
  [33.4, -22, 58, -11.4], [46.2, -5.6, 58, 6.2], [33.4, 12.2, 58, 23],
];
export interface Pianta { case: Ed[]; vicoli: Zona4[]; corti: Zona4[] }
/** Taglia i quartieri: un vicolo ogni volta che il pezzo è grande, un muro in comune quando è piccolo. */
export function disegna(seme = 7): Pianta {
  const r = dado(seme), p: Pianta = { case: [], vicoli: [], corti: [] }, m = ['fac1', 'fac2', 'fac3', 'fac4', 'fac5', 'fac6', 'fac7', 'fac8', 'mattoni'];
  const taglia = (x0: number, z0: number, x1: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0; if (w <= 10.5 && d <= 10.5) {
      if (w > 6 && d > 6 && r() < 0.09) { p.corti.push([(x0 + x1) / 2, (z0 + z1) / 2, w, d]); return; }
      p.case.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, h: 4.6 + r() * 3.6, lato: 's', m: m[(r() * m.length) | 0], tetto: 1.4 + r() * 1.2, v: true }); return;
    }
    const l = Math.max(w, d), g = l > 13 ? 2.5 + r() * 0.9 : 0, k = 0.42 + r() * 0.16;
    if (w >= d) { const c = x0 + w * k; if (g) p.vicoli.push([c, (z0 + z1) / 2, g, d]); taglia(x0, z0, c - g / 2, z1); taglia(c + g / 2, z0, x1, z1); }
    else { const c = z0 + d * k; if (g) p.vicoli.push([(x0 + x1) / 2, c, w, g]); taglia(x0, z0, x1, c - g / 2); taglia(x0, c + g / 2, x1, z1); }
  };
  for (const q of QUARTIERI) taglia(...q);
  const rete = new Rete(); for (const e of [...CENTRO, ...p.case]) rete.blocca(e.x, e.z, e.w / 2, e.d / 2);
  // ogni porta guarda un vicolo, non un muro
  for (const e of p.case) { const l = (['s', 'n', 'e', 'o'] as Lato[]).map((lato) => ({ lato, k: affaccio({ ...e, lato }, rete) + r() * 0.5 })).sort((a, b) => b.k - a.k); e.lato = l[0].lato; }
  return p;
}
const verso = (l: Lato): [number, number] => [l === 'e' ? 1 : l === 'o' ? -1 : 0, l === 's' ? 1 : l === 'n' ? -1 : 0];
export function porta(e: Ed): [number, number, number, number] { const [nx, nz] = verso(e.lato); return [e.x + (nx * e.w) / 2, e.z + (nz * e.d) / 2, nx, nz]; }
/** Quanto spazio libero c'è davanti a quel lato: 0 murato, 1 aperto. */
export function affaccio(e: Ed, rete: Rete) { const [x, z, nx, nz] = porta(e); return [-0.3, 0, 0.3].reduce((s, k) => s + (rete.libero(x + nx * 1.3 + nz * k * e.w, z + nz * 1.3 + nx * k * e.d) ? 1 / 3 : 0), 0); }

const LATO = 0.8, NX = Math.ceil((2 * PX) / LATO), NZ = Math.ceil((2 * PZ) / LATO), LARGO = 0.4;
/** Griglia di dove si cammina, con i campi di distanza verso le mete già chieste. */
export class Rete {
  muro = new Uint8Array(NX * NZ); private campi = new Map<number, Uint16Array>(); private coda = new Int32Array(NX * NZ);
  private cella(x: number, z: number) { const i = Math.floor((x + PX) / LATO), j = Math.floor((z + PZ) / LATO); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  private centro(c: number): [number, number] { return [((c % NX) + 0.5) * LATO - PX, (Math.floor(c / NX) + 0.5) * LATO - PZ]; }
  /** `basso`: ci si sbatte ma ci si vede sopra (recinti, pozzi, tombe). */
  blocca(x: number, z: number, hx: number, hz: number, basso = false) { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const [a, b] = this.centro(j * NX + i); if (Math.abs(a - x) < hx + LARGO && Math.abs(b - z) < hz + LARGO) { const c = j * NX + i; if (!basso) this.muro[c] = 1; else if (!this.muro[c]) this.muro[c] = 2; } } this.campi.clear(); }
  libero(x: number, z: number) { const c = this.cella(x, z); return c >= 0 && !this.muro[c]; }
  /** Cella libera più vicina. */
  private vicina(x: number, z: number) { const c = this.cella(x, z); if (c >= 0 && !this.muro[c]) return c; for (let r = 1; r < 8; r++) { let m = -1, md = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = x + i * LATO, b = z + j * LATO, k = this.cella(a, b); if (k >= 0 && !this.muro[k] && i * i + j * j < md) { md = i * i + j * j; m = k; } } if (m >= 0) return m; } return -1; }
  campo(x: number, z: number) {
    const s = this.vicina(x, z); if (s < 0) return null; const gia = this.campi.get(s); if (gia) { this.campi.delete(s); this.campi.set(s, gia); return gia; }
    const f = this.campi.size >= 40 ? this.campi.values().next().value! : new Uint16Array(NX * NZ); if (this.campi.size >= 40) this.campi.delete(this.campi.keys().next().value!);
    f.fill(65535); f[s] = 0; const q = this.coda; let a = 0, b = 0; q[b++] = s; while (a < b) { const c = q[a++], i = c % NX, d = f[c] + 1; for (const n of [i > 0 ? c - 1 : -1, i < NX - 1 ? c + 1 : -1, c - NX, c + NX]) if (n >= 0 && n < f.length && !this.muro[n] && f[n] > d) { f[n] = d; q[b++] = n; } }
    this.campi.set(s, f); return f;
  }
  /** Metri di strada, non in linea d'aria. */
  strada(ax: number, az: number, bx: number, bz: number) { const f = this.campo(bx, bz), c = this.vicina(ax, az); return !f || c < 0 || f[c] === 65535 ? Infinity : f[c] * LATO; }
  vede(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.4); for (let i = 1; i < n; i++) if (!this.libero(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
  /** Una casa intera in mezzo: chi sta dietro non si vede proprio. */
  coperto(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.5), px = -(bz - az) / l, pz = (bx - ax) / l; for (const s of [-0.9, 0, 0.9]) { let chiuso = false; for (let i = 1; i < n; i++) { const k = i / n, c = this.cella(ax + (bx - ax) * k + px * s * k, az + (bz - az) * k + pz * s * k); if (c >= 0 && this.muro[c] === 1) { chiuso = true; break; } } if (!chiuso) return false; } return true; }
  /** Il prossimo punto verso cui andare per arrivare da `a` a `b` girando intorno alle case. */
  passo(ax: number, az: number, bx: number, bz: number): [number, number] {
    if (this.vede(ax, az, bx, bz)) return [bx, bz]; const f = this.campo(bx, bz); let c = this.vicina(ax, az); if (!f || c < 0 || f[c] === 65535) return [bx, bz];
    let meglio = this.centro(c); for (let k = 0; k < 14 && f[c] > 0; k++) { let n = c; for (const j of [c - 1, c + 1, c - NX, c + NX]) if (j >= 0 && j < f.length && f[j] < f[n]) n = j; if (n === c) break; c = n; const p = this.centro(c); if (k > 1 && !this.vede(ax, az, p[0], p[1])) break; meglio = p; }
    return meglio;
  }
}
