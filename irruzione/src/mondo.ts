/** Il mondo solido: scatole, porte che girano, raggi, proiettili che passano i materiali, movimento e percorsi. Nessuna grafica qui dentro. */
import type { Scatola } from './geometria';
import type { Materia } from './pianta';
export interface V { x: number; y: number; z: number }
/** Una scatola che gira attorno a un cardine verticale: le porte. Le sue misure sono viste dal cardine. */
export interface Girevole extends Scatola { cx: number; cz: number; ang: number }
export interface Colpo { t: number; fine: number; n: V; s: Scatola; girevole?: Girevole }
/** Quanta spinta toglie ogni metro di materiale, e quanta ne toglie comunque solo a entrarci. Un proiettile da pistola parte da 1. */
export const RESISTE: Record<Materia, { metro: number; fisso: number }> = { cartongesso: { metro: 1.6, fisso: 0.05 }, legno: { metro: 3.6, fisso: 0.12 }, stoffa: { metro: 1.1, fisso: 0.05 }, carta: { metro: 0.5, fisso: 0.02 }, vetro: { metro: 1, fisso: 0.04 }, ceramica: { metro: 6, fisso: 0.35 }, metallo: { metro: 2, fisso: 0.6 }, mattone: { metro: 14, fisso: 0.5 }, cemento: { metro: 25, fisso: 2 }, terra: { metro: 6, fisso: 0.2 }, carne: { metro: 1.6, fisso: 0.12 } };
export const spessoreCosto = (m: Materia, metri: number) => RESISTE[m].fisso + RESISTE[m].metro * metri;

export class Mondo {
  scatole: Scatola[] = []; girevoli: Girevole[] = [];
  constructor(s: Scatola[]) { this.scatole = s; }
  /** Il primo ostacolo lungo il raggio. `vede`: i vetri non fermano lo sguardo. */
  raggio(o: V, d: V, max: number, vede = false, salta?: Scatola): Colpo | null {
    let m: Colpo | null = null, t = max;
    const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const s of this.scatole) { if (s.spenta || s === salta || (vede && s.m === 'vetro')) continue; const h = lastra(o.x, o.y, o.z, ix, iy, iz, s, t); if (h) { t = h.t; m = { t, fine: h.f, n: normale(h.a, d), s }; } }
    for (const g of this.girevoli) { if (g.spenta || g === salta || (vede && g.m === 'vetro')) continue; const c = Math.cos(g.ang), q = Math.sin(g.ang), px = o.x - g.cx, pz = o.z - g.cz, lx = px * c - pz * q, lz = px * q + pz * c, dx = d.x * c - d.z * q, dz = d.x * q + d.z * c; const h = lastra(lx, o.y, lz, 1 / (dx || 1e-9), iy, 1 / (dz || 1e-9), g, t); if (h) { t = h.t; const n = normale(h.a, { x: dx, y: d.y, z: dz }); m = { t, fine: h.f, n: { x: n.x * c + n.z * q, y: n.y, z: -n.x * q + n.z * c }, s: g, girevole: g }; } }
    return m;
  }
  libero(a: V, b: V, vede = true) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); return l < 0.01 || !this.raggio(a, { x: x / l, y: y / l, z: z / l }, l - 0.02, vede); }
  /** Tutti gli ostacoli fino a dove arriva la spinta: serve per proiettili e per sapere quanto un suono passa. */
  attraversa(o: V, d: V, max: number, spinta: number) {
    const l: { c: Colpo; entra: number; esce: number; resta: number }[] = []; let t = 0; let salta: Scatola | undefined;
    for (let k = 0; k < 12; k++) { const p = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }, c = this.raggio(p, d, max - t, false, salta); if (!c) break; const sp = Math.max(0.004, c.fine - Math.max(0, c.t)), costo = spessoreCosto(c.s.m, sp); spinta -= costo; l.push({ c, entra: t + c.t, esce: t + c.fine, resta: spinta }); if (spinta <= 0) break; t += c.fine + 0.002; salta = c.s; }
    return l;
  }
  /** Quanto materiale c'è tra due punti (per ovattare i suoni). */
  muri(a: V, b: V) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return this.attraversa(a, { x: x / l, y: y / l, z: z / l }, l, 99).reduce((s, q) => s + (q.c.s.m === 'vetro' ? 0.3 : q.c.girevole ? 0.6 : 1), 0); }
  /** Un cilindro che scivola contro gli ostacoli. */
  sposta(p: V, dx: number, dz: number, r: number, alto = 1.75, passo = 0.3, porte = true) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.6)));
    for (let k = 0; k < n; k++) { p.x += dx / n; p.z += dz / n;
      for (let giro = 0; giro < 3; giro++) { let mosso = false;
        for (const s of this.scatole) { if (s.spenta || s.y1 < p.y + passo || s.y0 > p.y + alto) continue; const qx = Math.max(s.x0, Math.min(s.x1, p.x)), qz = Math.max(s.z0, Math.min(s.z1, p.z)); let ex = p.x - qx, ez = p.z - qz, d = Math.hypot(ex, ez); if (d >= r) continue;
          if (d < 1e-6) { const l = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], i = l.indexOf(Math.min(...l)); if (i < 2) p.x = i ? s.x1 + r : s.x0 - r; else p.z = i === 3 ? s.z1 + r : s.z0 - r; } else { ex /= d; ez /= d; p.x = qx + ex * r; p.z = qz + ez * r; } mosso = true; }
        if (porte) for (const g of this.girevoli) { if (g.spenta) continue; const c = Math.cos(g.ang), q = Math.sin(g.ang), x = p.x - g.cx, z = p.z - g.cz; let lx = x * c - z * q, lz = x * q + z * c; const qx = Math.max(g.x0, Math.min(g.x1, lx)), qz = Math.max(g.z0, Math.min(g.z1, lz)), d = Math.hypot(lx - qx, lz - qz); if (d >= r) continue; if (d < 1e-6) lz = lz > (g.z0 + g.z1) / 2 ? g.z1 + r : g.z0 - r; else { lx = qx + ((lx - qx) / d) * r; lz = qz + ((lz - qz) / d) * r; } p.x = g.cx + lx * c + lz * q; p.z = g.cz - lx * q + lz * c; mosso = true; }
        if (!mosso) break; } }
  }
  /** C'è qualcosa di basso davanti, con posto per atterrare dall'altra parte? Quanto è alto e dove si arriva. */
  scavalca(p: V, dx: number, dz: number, entro = 0.8): { x: number; z: number; h: number; mezzo: V } | null {
    const l = Math.hypot(dx, dz); if (l < 1e-3) return null; dx /= l; dz /= l; let h = 0, da = -1; for (let t = 0.1; t < 2.7; t += 0.1) { const x = p.x + dx * t, z = p.z + dz * t; let q = 0; for (const s of this.scatole) if (!s.spenta && s.y1 > 0.3 && s.y0 < 1.9 && x > s.x0 - 0.23 && x < s.x1 + 0.23 && z > s.z0 - 0.23 && z < s.z1 + 0.23) q = Math.max(q, s.y1); if (q > 1.18) return null; if (q) { if (da < 0) { if (t > entro) return null; da = t; } h = Math.max(h, q); } else if (da >= 0) { const o = { x: p.x, y: 1.5, z: p.z }, a = { x, y: 1.5, z }; return this.libero(o, a, false) && h > 0.38 ? { x, z, h, mezzo: { x: p.x + dx * (da + 0.35), y: h, z: p.z + dz * (da + 0.35) } } : null; } } return null; }
  /** Una pallina (schegge, pezzi di corpo) che resta fuori dagli ostacoli. Restituisce true se ha toccato. */
  fuori(p: V, r: number) { let t = false;
    for (const g of this.girevoli) { if (g.spenta || p.y > g.y1 + r || p.y < g.y0 - r) continue; const c = Math.cos(g.ang), q = Math.sin(g.ang), x = p.x - g.cx, z = p.z - g.cz, lx = x * c - z * q; let lz = x * q + z * c; if (lx < g.x0 - r || lx > g.x1 + r || lz < g.z0 - r || lz > g.z1 + r) continue; lz = lz > (g.z0 + g.z1) / 2 ? g.z1 + r : g.z0 - r; p.x = g.cx + lx * c + lz * q; p.z = g.cz - lx * q + lz * c; t = true; }
    if (p.y < r) { p.y = r; t = true; }
    for (const s of this.scatole) { if (s.spenta || s.m === 'vetro' || p.x < s.x0 - r || p.x > s.x1 + r || p.y < s.y0 - r || p.y > s.y1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; const l = [p.x - s.x0, s.x1 - p.x, p.y - s.y0, s.y1 - p.y, p.z - s.z0, s.z1 - p.z]; let i = 0; for (let k = 1; k < 6; k++) if (l[k] < l[i]) i = k; if (l[i] < -r) continue; if (i === 0) p.x = s.x0 - r; else if (i === 1) p.x = s.x1 + r; else if (i === 2) p.y = s.y0 - r; else if (i === 3) p.y = s.y1 + r; else if (i === 4) p.z = s.z0 - r; else p.z = s.z1 + r; t = true; }
    return t; }
}
const Rl = { t: 0, f: 0, a: 0 };
function lastra(x: number, y: number, z: number, ix: number, iy: number, iz: number, s: Scatola, max: number) {
  let a = (s.x0 - x) * ix, b = (s.x1 - x) * ix, e = Math.min(a, b), u = Math.max(a, b), asse = 0;
  a = (s.y0 - y) * iy; b = (s.y1 - y) * iy; let m = Math.min(a, b); if (m > e) { e = m; asse = 1; } u = Math.min(u, Math.max(a, b)); if (u < e) return null;
  a = (s.z0 - z) * iz; b = (s.z1 - z) * iz; m = Math.min(a, b); if (m > e) { e = m; asse = 2; } u = Math.min(u, Math.max(a, b));
  if (u < Math.max(e, 0) || e >= max || e < 0) return null; Rl.t = e; Rl.f = u; Rl.a = asse; return Rl;
}
const normale = (a: number, d: V): V => ({ x: a === 0 ? -Math.sign(d.x) : 0, y: a === 1 ? -Math.sign(d.y) : 0, z: a === 2 ? -Math.sign(d.z) : 0 });

/** Percorsi su una griglia fitta. Le porte si attraversano, ma chi le trova chiuse deve aprirle. */
export class Percorsi {
  readonly q = 0.2; nx: number; nz: number; private ok: Uint8Array; private stretto: Uint8Array;
  constructor(private m: Mondo, private x0: number, private z0: number, x1: number, z1: number, private pav: (x: number, z: number) => boolean) { this.nx = Math.ceil((x1 - x0) / this.q); this.nz = Math.ceil((z1 - z0) / this.q); this.ok = new Uint8Array(this.nx * this.nz); this.stretto = new Uint8Array(this.nx * this.nz); this.rifai(); }
  rifai() { const l = this.m.scatole.filter((s) => !s.spenta && s.y1 > 0.3 && s.y0 < 1.7); for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const x = this.x0 + (i + 0.5) * this.q, z = this.z0 + (j + 0.5) * this.q; let d = 9; for (const s of l) d = Math.min(d, Math.hypot(x - Math.max(s.x0, Math.min(s.x1, x)), z - Math.max(s.z0, Math.min(s.z1, z)))); this.ok[j * this.nx + i] = d > 0.21 && this.pav(x, z) ? 1 : 0; this.stretto[j * this.nx + i] = d < 0.38 ? 1 : 0; } }
  private cella(x: number, z: number) { let i = Math.floor((x - this.x0) / this.q), j = Math.floor((z - this.z0) / this.q); i = Math.max(0, Math.min(this.nx - 1, i)); j = Math.max(0, Math.min(this.nz - 1, j)); if (this.ok[j * this.nx + i]) return j * this.nx + i; let m = -1, md = 1e9; for (let r = 1; r < 8 && m < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= this.nx || J >= this.nz || !this.ok[J * this.nx + I]) continue; const d = a * a + b * b; if (d < md) { md = d; m = J * this.nx + I; } } return m; }
  punto(x: number, z: number) { const c = this.cella(x, z); return c < 0 ? null : { x: this.x0 + ((c % this.nx) + 0.5) * this.q, z: this.z0 + (Math.floor(c / this.nx) + 0.5) * this.q }; }
  trova(ax: number, az: number, bx: number, bz: number, evita?: (x: number, z: number) => number): { x: number; z: number }[] | null {
    const s = this.cella(ax, az), e = this.cella(bx, bz); if (s < 0 || e < 0) return null; const N = this.nx * this.nz, g = new Float32Array(N).fill(1e9), da = new Int32Array(N).fill(-1), ei = e % this.nx, ej = Math.floor(e / this.nx);
    const heap: number[] = [], f = new Float32Array(N); const su = (n: number) => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, giu = () => { const r = heap[0], u = heap.pop()!; if (heap.length) { heap[0] = u; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && f[heap[k + 1]] < f[heap[k]]) k++; if (f[heap[i]] <= f[heap[k]]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return r; };
    g[s] = 0; su(s); const chiuso = new Uint8Array(N);
    while (heap.length) { const n = giu(); if (n === e) break; if (chiuso[n]) continue; chiuso[n] = 1; const i = n % this.nx, j = Math.floor(n / this.nx);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= this.nx || J >= this.nz) continue; const m = J * this.nx + I; if (!this.ok[m] || (a && b && (!this.ok[j * this.nx + I] || !this.ok[J * this.nx + i]))) continue; let c = (a && b ? 1.414 : 1) * (this.stretto[m] ? 1.6 : 1); if (evita) c += evita(this.x0 + (I + 0.5) * this.q, this.z0 + (J + 0.5) * this.q); const t = g[n] + c; if (t < g[m]) { g[m] = t; da[m] = n; f[m] = t + Math.hypot(I - ei, J - ej); su(m); } } }
    if (da[e] < 0 && e !== s) return null; const l: { x: number; z: number }[] = []; for (let n = e; n >= 0 && n !== s; n = da[n]) l.push({ x: this.x0 + ((n % this.nx) + 0.5) * this.q, z: this.z0 + (Math.floor(n / this.nx) + 0.5) * this.q }); l.reverse();
    // taglia gli angoli dove si può andare dritti
    const o: typeof l = []; let p = { x: ax, z: az }, i = 0; while (i < l.length) { let k = Math.min(l.length - 1, i + 14); while (k > i && !this.dritto(p.x, p.z, l[k].x, l[k].z)) k--; o.push(l[k]); p = l[k]; i = k + 1; } return o;
  }
  private dritto(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.1); for (let k = 1; k < n; k++) { const i = Math.floor((ax + ((bx - ax) * k) / n - this.x0) / this.q), j = Math.floor((az + ((bz - az) * k) / n - this.z0) / this.q); if (!this.ok[j * this.nx + i]) return false; } return true; }
}
