// Creta: corpi, visi e capelli si modellano unendo forme morbide in una sola superficie continua.
// Niente pezzi appoggiati: dove due forme si toccano si fondono, e le giunture si piegano come pelle.
import type { Fig, Osso } from './figure';
import type { Mat } from './tessuti';

export type V = [number, number, number];
export interface Op { c?: string; m?: Mat; /** quanto si fonde con quello che c'è già */ k?: number; /** anche dall'altra parte del corpo */ due?: boolean; /** scava invece di aggiungere */ via?: boolean; rx?: number; ry?: number; rz?: number }
interface Prim { uovo: boolean; o: Osso; c: string; m: Mat; k: number; via: boolean; sx: number; a: V; b: V; r1: number; r2: number; r3: number; q?: number[]; lim: number; cx: number; cy: number; cz: number }
interface Macchia { p: V; r: number; c: string; a: number }
export interface Pelle { pos: Float32Array; nor: Float32Array; chi: Uint16Array; pesi: { o: Osso; w: number }[][]; ix: Uint32Array; ao?: Float32Array }
const scolpite = new Map<string, Pelle>();
const altro = (o: Osso) => o.replace(/([SD])(2?)$/, (_, l: string, n: string) => (l === 'S' ? 'D' : 'S') + n) as Osso;

export class Creta {
  prim: Prim[] = []; macchie: Macchia[] = []; superficie!: Pelle;
  constructor(private f: Fig, private passo = 0.045, private d: { c?: string; m?: Mat; k?: number; morbido?: number; /** ombre più tenui, per i visi */ chiara?: boolean } = {}) {}
  private metti(p: Prim, due?: boolean) { this.prim.push(p); if (due) this.prim.push({ ...p, sx: -1, cx: -p.cx, o: altro(p.o) }); return this; }
  /** arto: da a verso b, con due spessori */
  cono(o: Osso, a: V, b: V, r1: number, r2 = r1, t: Op = {}) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return this.metti({ uovo: false, o, c: t.c ?? this.d.c ?? '#fff', m: t.m ?? this.d.m ?? 'liscio', k: t.k ?? this.d.k ?? 0.06, via: !!t.via, sx: 1, a, b, r1, r2, r3: 0, lim: l / 2 + Math.max(r1, r2), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, cz: (a[2] + b[2]) / 2 }, t.due);
  }
  uovo(o: Osso, a: V, r: V, t: Op = {}) {
    let q: number[] | undefined;
    if (t.rx || t.ry || t.rz) { const [cx, sx, cy, sy, cz, sz] = [Math.cos(t.rx ?? 0), Math.sin(t.rx ?? 0), Math.cos(t.ry ?? 0), Math.sin(t.ry ?? 0), Math.cos(t.rz ?? 0), Math.sin(t.rz ?? 0)]; q = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx]; }
    return this.metti({ uovo: true, o, c: t.c ?? this.d.c ?? '#fff', m: t.m ?? this.d.m ?? 'liscio', k: t.k ?? this.d.k ?? 0.06, via: !!t.via, sx: 1, a, b: a, r1: r[0], r2: r[1], r3: r[2], q, lim: Math.max(...r), cx: a[0], cy: a[1], cz: a[2] }, t.due);
  }
  /** catena di coni: ciocche, trecce, code, dita. Il primo punto va messo dentro alla forma da cui nasce */
  filo(o: Osso | Osso[], p: V[], r: number[], t: Op = {}) {
    const n = p.length - 1; if (r.length < 2) r = [r[0], r[0]]; const R = (i: number) => { const x = (i / n) * (r.length - 1), j = Math.min(r.length - 2, Math.floor(x)); return r[j] + (r[j + 1] - r[j]) * (x - j); };
    for (let i = 0; i < n; i++) this.cono(Array.isArray(o) ? o[Math.min(o.length - 1, Math.floor((i / n) * o.length))] : o, p[i], p[i + 1], R(i), R(i + 1), { k: 0.03, ...t });
    return this;
  }
  /** colore sfumato a pennello: guance, labbra, barba corta */
  macchia(p: V, r: number, c: string, a = 0.6, due = false) { this.macchie.push({ p, r, c, a }); if (due) this.macchie.push({ p: [-p[0], p[1], p[2]], r, c, a }); return this; }

  private uno(p: Prim, x: number, y: number, z: number) {
    x *= p.sx;
    if (!p.uovo) { const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], ax = x - p.a[0], ay = y - p.a[1], az = z - p.a[2], t = Math.max(0, Math.min(1, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz + 1e-9))); return Math.sqrt((ax - bx * t) ** 2 + (ay - by * t) ** 2 + (az - bz * t) ** 2) - p.r1 - (p.r2 - p.r1) * t; }
    let u = x - p.a[0], v = y - p.a[1], w = z - p.a[2];
    if (p.q) { const q = p.q; [u, v, w] = [q[0] * u + q[1] * v + q[2] * w, q[3] * u + q[4] * v + q[5] * w, q[6] * u + q[7] * v + q[8] * w]; }
    u /= p.r1; v /= p.r2; w /= p.r3; const k0 = Math.sqrt(u * u + v * v + w * w); u /= p.r1; v /= p.r2; w /= p.r3; const k1 = Math.sqrt(u * u + v * v + w * w);
    return k1 < 1e-6 ? -Math.min(p.r1, p.r2, p.r3) : (k0 * (k0 - 1)) / k1;
  }
  campo(x: number, y: number, z: number) {
    let d = 9;
    for (const p of this.prim) {
      const lon = Math.sqrt((x - p.cx) ** 2 + (y - p.cy) ** 2 + (z - p.cz) ** 2) - p.lim;
      if (p.via) { if (lon > p.k - d + 0.02 && lon > 0.1) continue; const e = -this.uno(p, x, y, z), h = Math.max(0, p.k - Math.abs(d - e)) / p.k; d = Math.max(d, e) + h * h * p.k * 0.25; continue; }
      if (lon > d + p.k) continue;
      const e = this.uno(p, x, y, z), h = Math.max(0, p.k - Math.abs(d - e)) / p.k; d = Math.min(d, e) - h * h * p.k * 0.25;
    }
    return d;
  }
  /** davanti a (x, y), a che z comincia la superficie: serve ad appoggiare bocca e ciglia */
  davanti(x: number, y: number, z1 = 0.8) { let b = z1; for (let i = 0; i < 90; i++) { const d = this.campo(x, y, b); if (d < 0.0008) break; b -= Math.max(0.0015, d * 0.7); } return b; }
  tinge?: (x: number, y: number, z: number) => string | undefined;
  /** di che colore e materiale è un punto: serve a tagliare i triangoli proprio sul confine */
  chiave(x: number, y: number, z: number): { c: string; m: Mat } { let m = 9, q = this.prim[0]; for (const p of this.prim) { if (p.via) continue; const d = this.uno(p, x, y, z); if (d < m) { m = d; q = p; } } return { c: this.tinge?.(x, y, z) ?? q.c, m: q.m }; }
  /** colore deciso da una regola: righe, orli */
  dipingi(f: (x: number, y: number, z: number) => string | undefined) { this.tinge = f; return this; }
  fine() {
    const nome = `${this.f.nome}/${this.f.crete.length}/${this.f.grana}`; this.f.crete.push(this);
    const gia = scolpite.get(nome); if (gia) { this.superficie = gia; return this.f; }
    const s = this.passo * this.f.grana, lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const p of this.prim) if (!p.via) [p.cx, p.cy, p.cz].forEach((c, i) => { lo[i] = Math.min(lo[i], c - p.lim); hi[i] = Math.max(hi[i], c + p.lim); });
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 5), O = lo.map((v) => v - 2 * s), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
    // prima si guarda a blocchi: lontano dalla superficie non serve calcolare niente
    const B = 4; for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) {
      const h = (B - 1) / 2, c = this.campo(O[0] + (x + h) * s, O[1] + (y + h) * s, O[2] + (z + h) * s), vic = Math.abs(c) < s * B * 1.5 + 0.03;
      for (let k = z; k < Math.min(nz, z + B); k++) for (let j = y; j < Math.min(ny, y + B); j++) for (let i = x; i < Math.min(nx, x + B); i++) F[id(i, j, k)] = vic ? this.campo(O[0] + i * s, O[1] + j * s, O[2] + k * s) : c;
    }
    const V: number[] = [], qui = new Int32Array(nx * ny * nz).fill(-1), ix: number[] = [], A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], f = new Float64Array(8);
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      let m = 0; for (let i = 0; i < 8; i++) { f[i] = F[id(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; if (f[i] < 0) m |= 1 << i; } if (!m || m === 255) continue;
      let px = 0, py = 0, pz = 0, c = 0; for (const [a, b] of A) if (f[a] < 0 !== f[b] < 0) { const t = f[a] / (f[a] - f[b]); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
      qui[id(x, y, z)] = V.length / 3; V.push(O[0] + (x + px / c) * s, O[1] + (y + py / c) * s, O[2] + (z + pz / c) * s);
    }
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const d0 = F[id(x, y, z)] < 0, q = (a: number, b: number, c: number, d: number, g: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; g ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
      if (d0 !== F[id(x + 1, y, z)] < 0) q(qui[id(x, y - 1, z - 1)], qui[id(x, y, z - 1)], qui[id(x, y, z)], qui[id(x, y - 1, z)], d0);
      if (d0 !== F[id(x, y + 1, z)] < 0) q(qui[id(x - 1, y, z - 1)], qui[id(x - 1, y, z)], qui[id(x, y, z)], qui[id(x, y, z - 1)], d0);
      if (d0 !== F[id(x, y, z + 1)] < 0) q(qui[id(x - 1, y - 1, z)], qui[id(x, y - 1, z)], qui[id(x, y, z)], qui[id(x - 1, y, z)], d0);
    }
    const N = V.length / 3, nor = new Float32Array(N * 3), chi = new Uint16Array(N), pesi: Pelle['pesi'] = [], e = 0.008, mo = this.d.morbido ?? 0.085;
    for (let i = 0; i < N; i++) {
      let [x, y, z] = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], gx = 0, gy = 0, gz = 0;
      for (let g = 0; g < 2; g++) {
        gx = this.campo(x + e, y, z) - this.campo(x - e, y, z); gy = this.campo(x, y + e, z) - this.campo(x, y - e, z); gz = this.campo(x, y, z + e) - this.campo(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
        if (!g) { const d = Math.max(-s * 0.5, Math.min(s * 0.5, this.campo(x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; }
      }
      V[i * 3] = x; V[i * 3 + 1] = y; V[i * 3 + 2] = z; nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
      let m = 9; const D = this.prim.map((p, j) => { if (p.via) return 9; const d = this.uno(p, x, y, z); if (d < m) { m = d; chi[i] = j; } return d; }), W = new Map<Osso, number>();
      this.prim.forEach((p, j) => { const w = 1 - (D[j] - m) / mo; if (w > 0) W.set(p.o, Math.max(W.get(p.o) ?? 0, w * w)); });
      const L = [...W].map(([o, w]) => ({ o, w })).sort((a, b) => b.w - a.w).slice(0, 4), T = L.reduce((a, b) => a + b.w, 0); L.forEach((q) => (q.w /= T)); pesi.push(L);
    }
    this.superficie = { pos: new Float32Array(V), nor, chi, pesi, ix: new Uint32Array(ix) }; scolpite.set(nome, this.superficie);
    return this.f;
  }
  /** ombra dove due superfici sono vicine: guarda quanto spazio c'è davanti a ogni punto */
  ombre(tutte: Creta[]) {
    const b = this.d.chiara ? 0.8 : 0.52, s = this.superficie; if (s.ao) return s.ao; const n = s.chi.length, ao = (s.ao = new Float32Array(n));
    for (let i = 0; i < n; i++) { let o = 1; for (const h of [0.07, 0.19]) { const x = s.pos[i * 3] + s.nor[i * 3] * h, y = s.pos[i * 3 + 1] + s.nor[i * 3 + 1] * h, z = s.pos[i * 3 + 2] + s.nor[i * 3 + 2] * h; let d = 9; for (const c of tutte) d = Math.min(d, c.campo(x, y, z)); o = Math.min(o, b + (1 - b) * Math.max(0, Math.min(1, d / h + 0.12))); } ao[i] = o; }
    return ao;
  }
}
