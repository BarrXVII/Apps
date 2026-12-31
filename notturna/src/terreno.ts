/** Le quote del terreno. Il gioco ragiona come se il mondo fosse piatto (y = altezza da terra); qui sta quanto è alta la terra in ogni punto. Nessuna grafica. */
export interface Rilievo { x: number; z: number; passo: number; w: number; h: number; /** decimetri */ q: number[] }
interface Pista { p: { x: number; z: number; tx: number; tz: number }[]; N: number; passo: number }
const mezzo = new Float32Array(1), bit = new Uint32Array(mezzo.buffer);
/** A mezza precisione, come la vedrà la scheda video: così ruote e strada combaciano. */
const arrotonda = (v: number) => { mezzo[0] = v; bit[0] = (bit[0] + 0x1000) & 0xffffe000; return mezzo[0]; };
export const TERRENO = {
  /** Griglia fine attorno al circuito; vuota = tutto piano. */ q: new Float32Array(1), w: 1, h: 1, x: 0, z: 0, passo: 1, piano: true, versione: 0, /** Quota tolta a tutto, perché la pista stia attorno allo zero. */ zero: 0, r: null as Rilievo | null,
  /** Quanto è alta la terra in (x, z). */
  alto(x: number, z: number) { if (this.piano) return 0; const { q, w, h, passo } = this, a = Math.max(0, Math.min(w - 1.001, (x - this.x) / passo)), b = Math.max(0, Math.min(h - 1.001, (z - this.z) / passo)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, o = j * w + i; return (q[o] * (1 - u) + q[o + 1] * u) * (1 - v) + (q[o + w] * (1 - u) + q[o + w + 1] * u) * v; },
  /** La collina com'è, senza la strada: curva dolce fra i punti rilevati. */
  collina(x: number, z: number) { const r = this.r!, a = Math.max(1, Math.min(r.w - 3, (x - r.x) / r.passo)), b = Math.max(1, Math.min(r.h - 3, (z - r.z) / r.passo)), i = Math.floor(a), j = Math.floor(b), c = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], u = c(a - i), v = c(b - j); let s = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) s += u[n] * v[m] * r.q[(j - 1 + m) * r.w + i - 1 + n]; return s / 10 - this.zero; },
  spiana() { this.piano = true; this.q = new Float32Array(1); this.w = this.h = 1; this.r = null; this.versione++; },
  /** Scava la strada nella collina: lungo il circuito la carreggiata è in piano di traverso, e ai lati si raccorda. */
  scava(r: Rilievo, P: Pista, larga: number) {
    this.r = r; this.zero = 0; const N = P.N; let y = P.p.map((p) => this.collina(p.x, p.z)); this.zero = Math.round(y.reduce((a, b) => a + b, 0) / N); y = y.map((v) => v - this.zero);
    const liscia = (v: number[], m: number) => { const o: number[] = []; for (let i = 0; i < N; i++) { let s = 0, t = 0; for (let k = -m * 2; k <= m * 2; k++) { const w = Math.exp(-(k * k) / (m * m)); s += v[(i + k + N) % N] * w; t += w; } o.push(s / t); } return o; }; y = liscia(y, 6);
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of P.p) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); } x0 -= 290; z0 -= 290; x1 += 290; z1 += 290; const passo = Math.max(2, (x1 - x0) / 1000, (z1 - z0) / 1000), w = Math.ceil((x1 - x0) / passo) + 1, h = Math.ceil((z1 - z0) / passo) + 1, q = new Float32Array(w * h), so = new Float64Array(w * h), pe = new Float64Array(w * h), di = new Float32Array(w * h).fill(1e9), R = larga + 15;
    for (let i = 0; i < N; i++) { const p = P.p[i], a0 = Math.ceil((p.x - R - x0) / passo), a1 = Math.floor((p.x + R - x0) / passo), b0 = Math.ceil((p.z - R - z0) / passo), b1 = Math.floor((p.z + R - z0) / passo); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const d = (x0 + a * passo - p.x) ** 2 + (z0 + b * passo - p.z) ** 2; if (d > R * R) continue; const o = b * w + a, k = Math.exp(-d / 26); so[o] += y[i] * k; pe[o] += k; if (d < di[o]) di[o] = d; } }
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const o = b * w + a, t = this.collina(x0 + a * passo, z0 + b * passo), d = Math.sqrt(di[o]), k = d > R ? 0 : 1 - Math.max(0, Math.min(1, (d - larga - 3) / 12)), f = k * k * (3 - 2 * k); q[o] = arrotonda(pe[o] ? t + (so[o] / pe[o] - t) * f : t); }
    Object.assign(this, { q, w, h, x: x0, z: z0, passo, piano: false }); this.versione++;
  },
};
export const alto = (x: number, z: number) => TERRENO.alto(x, z);
/** Pendenza andando nella direzione (fx, fz): 0,1 = sale di un metro ogni dieci. */
export const pende = (x: number, z: number, fx: number, fz: number, m = 2.4) => (TERRENO.piano ? 0 : (TERRENO.alto(x + fx * m, z + fz * m) - TERRENO.alto(x - fx * m, z - fz * m)) / (2 * m));
