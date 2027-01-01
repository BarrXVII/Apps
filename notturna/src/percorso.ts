/** Dalle strade toccate sulla mappa a un circuito: trova il giro più corto che le attraversa tutte senza ripassare da nessuna parte, poi ne arrotonda gli angoli quanto basta per un'auto da corsa. Nessuna grafica. */
import type { Rilievo } from './terreno';
/** f: fondo (0 asfalto, 1 pietra, 2 sterrato). c: corsie. */ export interface Tratta { a: number; b: number; p: number[]; nome: string; l: number; f: number; c: number }
/** f: piani; h: altezza al colmo; t: tetto (0 piano, 1 due falde, 2 padiglione, 3 una falda, 4 falde incrociate); g: verso in cui scende la falda; c, k: colore di muri e tetto; m: tetto in lamiera; b: mattoni; y: da che altezza parte; e: servizio pubblico. */
export interface Edificio { p: number[]; h: number; t: number; u: string; f: number; c?: string; k?: string; g?: number; m?: number; b?: number; q?: number; y?: number; e?: string; torre?: number }
export interface Dati { scala: number; incroci: [number, number][]; tratti: Tratta[]; edifici: Edificio[]; negozi: [number, number, string][]; /** Terzo valore: 1 olivo, 2 conifera. */ alberi: [number, number, number][]; lampioni: [number, number][]; pali: [number, number][]; cavi: number[][]; strisce: [number, number][]; confini: [number, number][]; /** t: 0 ringhiera, 1 muro, 2 siepe, 3 guardrail. */ recinti: { p: number[]; t: number; h: number }[]; /** t: 0 verde, 1 vigna, 2 oliveto, 3 bosco. */ campi: { p: number[]; t: number }[]; /** x, z, raggio, altezza. */ serbatoi: [number, number, number, number][]; rilievo: Rilievo }
export interface Tracciato { punti: [number, number][]; vie: string[]; /** Di che tratto è ogni punto. */ di: number[]; archi: number[]; /** Sterzata massima, 1/m. */ stretta: number; lunga: number }
export const LARGA = 4.9, RAGGIO = 14, MINIMO = 480, MASSIMO = 5200; const PASSO = 2;
const lungo = (p: number[]) => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
/** Il verso in cui si parte da un capo, guardando una decina di metri avanti. */
const verso = (p: number[], fine: boolean) => { const n = p.length / 2, q = (i: number) => (fine ? n - 1 - i : i) * 2, x = p[q(0)], z = p[q(0) + 1]; let i = 1; while (i < n - 1 && Math.hypot(p[q(i)] - x, p[q(i) + 1] - z) < 11) i++; return Math.atan2(p[q(i)] - x, p[q(i) + 1] - z); };
const scarto = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
type Passo = [number, boolean]; // tratto, e se va percorso al contrario
export class Rete {
  l: number[]; private da: { e: number; r: boolean }[][]; private g: [number, number][]; /** Strade che stanno in almeno un giro: le altre sono vicoli ciechi. */ buone: boolean[];
  constructor(public d: Dati) {
    this.l = d.tratti.map((t) => lungo(t.p)); this.g = d.tratti.map((t) => [verso(t.p, false), verso(t.p, true)]); this.da = d.incroci.map(() => []); d.tratti.forEach((t, e) => { if (t.a === t.b) return; this.da[t.a].push({ e, r: false }); this.da[t.b].push({ e, r: true }); });
    // un tratto sta in un giro se togliendolo i suoi due capi restano collegati
    this.buone = d.tratti.map((t, e) => { if (t.a === t.b) return false; const visti = new Set([t.a]), coda = [t.a]; while (coda.length) for (const q of this.da[coda.pop()!]) { if (q.e === e) continue; const n = this.arriva(q.e, q.r); if (n === t.b) return true; if (!visti.has(n)) { visti.add(n); coda.push(n); } } return false; });
  }
  private arriva(e: number, r: boolean) { const t = this.d.tratti[e]; return r ? t.a : t.b; }
  private parte(e: number, r: boolean) { const t = this.d.tratti[e]; return r ? t.b : t.a; }
  /** Curva troppo stretta fra due tratti di fila? */
  private gira([e, r]: Passo, [f, s]: Passo) { return scarto(this.g[e][r ? 0 : 1] + Math.PI, this.g[f][s ? 1 : 0]) < 2.2; }
  /** Dal tratto in corso fino a uno dei traguardi, evitando gli incroci già usati. */
  private tappa(da: Passo, mete: Passo[], chiusi: Set<number>, peso: number[]): Passo[] | null {
    const k = (p: Passo) => p[0] * 2 + (p[1] ? 1 : 0), fine = new Set(mete.map(k)), costo = new Map<number, number>(), prima = new Map<number, Passo>(), fatti = new Set<number>(), coda: Passo[] = []; let q = da, base = 0;
    for (let primo = true; ; primo = false) { if (!primo) { if (!coda.length) break; let m = 0; for (let i = 1; i < coda.length; i++) if (costo.get(k(coda[i]))! < costo.get(k(coda[m]))!) m = i; [q] = coda.splice(m, 1); const kq = k(q); if (fatti.has(kq)) continue; fatti.add(kq); base = costo.get(kq)!; if (fine.has(kq)) { const via: Passo[] = [q]; let x: Passo | undefined = prima.get(kq); while (x) { via.unshift(x); x = prima.get(k(x)); } return via; } }
      for (const o of this.da[this.arriva(...q)]) { const p: Passo = [o.e, o.r], kp = k(p); if (o.e === q[0] || !this.buone[o.e] || (chiusi.has(this.arriva(...p)) && !fine.has(kp)) || !this.gira(q, p)) continue; const c = base + this.l[o.e] * peso[o.e]; if (c < (costo.get(kp) ?? Infinity)) { costo.set(kp, c); if (primo) prima.delete(kp); else prima.set(kp, q); coda.push(p); } } }
    return null;
  }
  private anello(ordine: number[], r0: boolean, peso: number[]): Passo[] | null {
    const via: Passo[] = [[ordine[0], r0]], inizio = this.parte(ordine[0], r0), visti = new Set([inizio, this.arriva(ordine[0], r0)]); let restano = ordine.slice(1); const aggiungi = (t: Passo[]) => { for (const p of t) { const n = this.arriva(...p); if (visti.has(n)) return false; visti.add(n); via.push(p); restano = restano.filter((e) => e !== p[0]); } return true; };
    while (restano.length) { const e = restano[0], t = this.tappa(via[via.length - 1], [[e, false], [e, true]], visti, peso); if (!t || !aggiungi(t)) return null; }
    const ultimo = this.tappa(via[via.length - 1], [via[0]], new Set([...visti].filter((n) => n !== inizio)), peso); if (!ultimo) return null; ultimo.pop(); for (const p of ultimo) { const n = this.arriva(...p); if (n !== inizio && visti.has(n)) return null; visti.add(n); via.push(p); } return via.length > 1 ? via : null;
  }
  /** Perché l'ultima ricerca non è riuscita. */ motivo: 'lungo' | 'chiuso' = 'chiuso';
  /** Il circuito che passa per tutte le strade scelte, o null. */
  cerca(ordine: number[]): Tracciato | null {
    if (!ordine.length || ordine.some((e) => !this.buone[e])) return null; let seme = 11; const r = () => ((seme = (seme * 16807) % 2147483647) / 2147483647), trovati = new Map<string, { v: Passo[]; l: number }>(), caro = this.l.map(() => 1); this.motivo = 'chiuso';
    for (let k = 0; k < 60; k++) { const peso = this.l.map((_, e) => caro[e] * (k < 2 ? 1 : 1 + r() * r() * 7)), v = this.anello(ordine, k % 2 === 1, peso); if (!v) continue; const c = v.map((p) => p[0]).sort((a, b) => a - b).join(), l = v.reduce((s, p) => s + this.l[p[0]], 0); if (l >= MASSIMO) this.motivo = 'lungo'; /* isolato troppo piccolo: la prossima volta si gira più largo */ if (l <= MINIMO) for (const p of v) if (!ordine.includes(p[0])) caro[p[0]] *= 2.5; if (l > MINIMO && l < MASSIMO && !trovati.has(c)) trovati.set(c, { v, l }); }
    for (const { v } of [...trovati.values()].sort((a, b) => a.l - b.l).slice(0, 14)) { const t = this.traccia(v); if (t) return t; } return null;
  }
  /** Aggiunge una strada provando a infilarla in ogni punto del giro. */
  aggiungi(ordine: number[], e: number): { ordine: number[]; t: Tracciato } | null { let m: { ordine: number[]; t: Tracciato } | null = null; for (let i = Math.min(1, ordine.length); i <= ordine.length; i++) { const o = [...ordine.slice(0, i), e, ...ordine.slice(i)], t = this.cerca(o); if (t && (!m || t.lunga < m.t.lunga)) m = { ordine: o, t }; } return m; }
  private traccia(v: Passo[]): Tracciato | null {
    const g: { x: number; z: number; e: number }[] = []; for (const [e, r] of v) { const p = this.d.tratti[e].p, n = p.length / 2; for (let i = 0; i < n - 1; i++) { const q = (r ? n - 1 - i : i) * 2; g.push({ x: p[q], z: p[q + 1], e }); } }
    let c = passi(g); for (let k = 0; k < 5; k++) c = c.map((q, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length]; return { x: (a.x + b.x + 2 * q.x) / 4, z: (a.z + b.z + 2 * q.z) / 4, e: q.e }; });
    let max = 1; for (let giro = 0; giro < 40 && max > 1 / RAGGIO; giro++) { for (let k = 0; k < 14; k++) { const n = c.length, w = new Float32Array(n); for (let i = 0; i < n; i++) if (piega(c, i) > 0.9 / RAGGIO) for (let j = -7; j <= 7; j++) { const h = (i + j + n) % n; w[h] = Math.max(w[h], 1 - Math.abs(j) / 8); } c = c.map((q, i) => { if (!w[i]) return q; const a = c[(i + n - 3) % n], b = c[(i + 3) % n], f = w[i] * 0.5; return { x: q.x + ((a.x + b.x) / 2 - q.x) * f, z: q.z + ((a.z + b.z) / 2 - q.z) * f, e: q.e }; }); } c = passi(c); max = 0; for (let i = 0; i < c.length; i++) max = Math.max(max, piega(c, i)); }
    if (max > 1.15 / RAGGIO) return null; const N = c.length; if (N * PASSO < MINIMO * 0.9) return null;
    // due pezzi di pista non devono toccarsi
    const lato = 12, celle = new Map<string, number[]>(); c.forEach((q, i) => { const k = `${Math.floor(q.x / lato)},${Math.floor(q.z / lato)}`; celle.set(k, [...(celle.get(k) ?? []), i]); }); for (let i = 0; i < N; i += 2) { const q = c[i], a = Math.floor(q.x / lato), b = Math.floor(q.z / lato); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) for (const j of celle.get(`${a + x},${b + z}`) ?? []) { const s = Math.abs(i - j), d = Math.min(s, N - s); if (d > 24 && Math.hypot(c[j].x - q.x, c[j].z - q.z) < LARGA * 2 + 2) return null; } }
    // la partenza sta dove dietro c'è più dritto per la griglia
    let m = 1e9, i0 = 0; for (let i = 0; i < N; i += 2) { let k = 0; for (let j = -32; j <= 22; j++) k += piega(c, (i + j + N) % N) ** 2 * (j < 0 ? 1.6 : 1); if (k < m) { m = k; i0 = i; } } c = [...c.slice(i0), ...c.slice(0, i0)];
    return { punti: c.map((q) => [q.x, q.z]), vie: c.map((q) => this.d.tratti[q.e].nome), di: c.map((q) => q.e), archi: v.map((p) => p[0]), stretta: max, lunga: N * PASSO };
  }
}
/** La strada più vicina a un punto della mappa. */
export function vicina(d: Dati, x: number, z: number, max = 60, ok: (e: number) => boolean = () => true) { let m = max, r = -1; d.tratti.forEach((t, e) => { if (!ok(e)) return; for (let i = 2; i < t.p.length; i += 2) { const q = alTratto(x, z, t.p[i - 2], t.p[i - 1], t.p[i], t.p[i + 1]); if (q < m) { m = q; r = e; } } }); return r; }
export const alTratto = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const inverti = (t: Tracciato): Tracciato => ({ ...t, punti: [t.punti[0], ...t.punti.slice(1).reverse()], vie: [t.vie[0], ...t.vie.slice(1).reverse()], di: [t.di[0], ...t.di.slice(1).reverse()] });
type Q = { x: number; z: number; e: number };
const piega = (c: Q[], i: number) => { const n = c.length, a = c[(i + n - 2) % n], b = c[i], d = c[(i + 2) % n], g = Math.atan2(d.x - b.x, d.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z); return Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) / Math.max(1, (Math.hypot(b.x - a.x, b.z - a.z) + Math.hypot(d.x - b.x, d.z - b.z)) / 2); };
/** Ripassa l'anello con punti alla stessa distanza. */
function passi(g: Q[]): Q[] { let tot = 0; const l = [0]; for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length]; tot += Math.hypot(b.x - a.x, b.z - a.z); l.push(tot); } const N = Math.max(8, Math.round(tot / PASSO)), o: Q[] = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * tot; while (l[j + 1] <= s && j < g.length - 1) j++; const t = (s - l[j]) / (l[j + 1] - l[j] || 1), a = g[j], b = g[(j + 1) % g.length]; o.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, e: a.e }); } return o; }
