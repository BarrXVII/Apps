/** La base: pezzi su una griglia, chi regge chi, e cosa crolla quando un pezzo sparisce. */
import { PEZZI, vitaPezzo, type Tipo } from './dati';
export const L = 3, ALTI = 5, MINIMO = 0.16;
export interface Pezzo { t: Tipo; i: number; j: number; l: number; /** lato del muro: 0 lungo x sul bordo z=j, 1 lungo z sul bordo x=i */ d: number; /** quarto di giro, per scale e tetti */ g: number; grado: number; vita: number; aperta?: boolean; /** vernice o rivestimento, 0 = com'è */ fin?: number; s: number }
export type Posto = Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'> & { g?: number };
export interface Scatola { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; p: Pezzo }
const MURI = new Set<Tipo>(['muro', 'porta', 'finestra', 'parapetto', 'arco', 'portone', 'finestrone', 'mezzomuro', 'timpano', 'feritoia', 'oblo', 'pioli', 'levatoio', 'saracinesca']), BASSI = new Set<Tipo>(['parapetto', 'mezzomuro', 'timpano', 'pioli']);
export const eMuro = (t: Tipo) => MURI.has(t);
/** Muri alti fino al soffitto: solo questi reggono quello che sta sopra. */
export const regge = (t: Tipo) => MURI.has(t) && !BASSI.has(t);
const TETTI = new Set<Tipo>(['tetto', 'lucernario', 'colmo', 'angolo', 'padiglione', 'tettocono']), VETRI = new Set<Tipo>(['finestra', 'finestrone', 'feritoia', 'oblo']);
export const eTetto = (t: Tipo) => TETTI.has(t); export const eScala = (t: Tipo) => t === 'scale' || t === 'chiocciola'; const PIANI = new Set<Tipo>(['pavimento', 'balcone', 'pavtri', 'pavtondo', 'ponte']); export const ePiano = (t: Tipo) => PIANI.has(t);
/** Quello che poggia a terra, o su un albero, e regge tutto il resto. */
export const eFondo = (t: Tipo) => t === 'fondamenta' || t === 'palafitta' || t === 'nido';
/** Muri che tagliano la casella invece di stare sul bordo: con quattro curvi si fa una torre. */
export const eCurva = (t: Tipo) => t === 'curvo' || t === 'diagonale';
/** Pavimenti che coprono solo una parte della casella. */
const PARTE = new Set<Tipo>(['pavtri', 'pavtondo']);
export const siApre = (t: Tipo) => t === 'porta' || t === 'portone' || t === 'levatoio' || t === 'saracinesca';
/** Troppo pesanti per le mani: li muove solo l'argano. */
export const daArgano = (t: Tipo) => t === 'levatoio' || t === 'saracinesca';
/** Quanto sporge il ponte levatoio abbassato, e quanto scende in punta. */
export const LEVA = { lungo: 4.4, largo: 2.3, giu: 0.35 };
const mezzo = (t: Tipo) => (t === 'parapetto' ? 0.6 : t === 'mezzomuro' ? 0.75 : t === 'timpano' ? 0.9 : 1.5);
const strato = (t: Tipo) => (eMuro(t) ? 'm' : eCurva(t) ? 'c' : eScala(t) ? 's' : 'p');
export const chiave = (p: Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>) => `${strato(p.t)}${p.i},${p.j},${p.l}${eMuro(p.t) ? ',' + p.d : ''}`;
const SP = 0.3;
export class Base {
  pezzi = new Map<string, Pezzo>(); /** ponti levatoi: abbassati si camminano anche fuori dalla loro casella */ levatoi: Pezzo[] = [];
  constructor(public x: number, public y: number, public z: number, public g: number) {}
  private get c() { return Math.cos(this.g); } private get n() { return Math.sin(this.g); }
  dentro(x: number, z: number): [number, number] { const a = x - this.x, b = z - this.z; return [a * this.c - b * this.n, a * this.n + b * this.c]; }
  fuori(a: number, b: number): [number, number] { return [this.x + a * this.c + b * this.n, this.z - a * this.n + b * this.c]; }
  /** Centro del pezzo, nelle coordinate della base. */
  static centro(p: Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>): [number, number, number] { const y = p.l * L; return eMuro(p.t) ? (p.d ? [p.i * L, y + mezzo(p.t), (p.j + 0.5) * L] : [(p.i + 0.5) * L, y + mezzo(p.t), p.j * L]) : [(p.i + 0.5) * L, y + (eCurva(p.t) ? 1.5 : eScala(p.t) || eTetto(p.t) ? 1 : 0), (p.j + 0.5) * L]; }
  mondo(p: Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>) { const [a, y, b] = Base.centro(p), [x, z] = this.fuori(a, b); return { x, y: this.y + y, z }; }
  private piano(i: number, j: number, l: number) { const p = this.pezzi.get(`p${i},${j},${l}`); return p && !eTetto(p.t) ? p : undefined; }
  private muro(i: number, j: number, l: number, d: number) { const p = this.pezzi.get(`m${i},${j},${l},${d}`); return p && regge(p.t) ? p : undefined; }
  private curva(i: number, j: number, l: number) { return this.pezzi.get(`c${i},${j},${l}`); }
  /** Il pavimento della casella arriva fino a questo bordo? Quelli tondi e a triangolo ne coprono solo due. */
  private bordo(i: number, j: number, l: number, lato: 'x0' | 'x1' | 'z0' | 'z1') { const p = this.piano(i, j, l); return p && (!PARTE.has(p.t) || [['x0', 'z0'], ['z1', 'x0'], ['x1', 'z1'], ['z0', 'x1']][p.g & 3].includes(lato)) ? p : undefined; }
  /** Quanto sarebbe saldo un pezzo messo qui, da 0 a 1. */
  tenuta(p: Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>): number {
    const { i, j, l, d } = p, s = (q?: Pezzo) => q?.s ?? 0; if (eFondo(p.t)) return l === 0 ? 1 : 0;
    if (eMuro(p.t)) { const qui = Math.max(s(this.bordo(i, j, l, d ? 'x0' : 'z0')), s(d ? this.bordo(i - 1, j, l, 'x1') : this.bordo(i, j - 1, l, 'z1'))) * 0.95; return p.t === 'pioli' ? (l ? 0 : qui) : Math.max(qui, l ? s(this.muro(i, j, l - 1, d)) * 0.9 : 0); }
    if (eCurva(p.t)) return Math.max(s(this.piano(i, j, l)) * 0.95, l ? s(this.curva(i, j, l - 1)) * 0.9 : 0);
    if (eScala(p.t)) return s(this.piano(i, j, l)) * 0.95;
    /* il ponte è fatto per stare appeso: si allunga molto più di un pavimento */ const ponte = p.t === 'ponte' ? Math.max(s(this.piano(i - 1, j, l)), s(this.piano(i + 1, j, l)), s(this.piano(i, j - 1, l)), s(this.piano(i, j + 1, l))) * 0.84 : 0; if (l < 1) return Math.max(ponte, Math.max(s(this.piano(i - 1, j, 0)), s(this.piano(i + 1, j, 0)), s(this.piano(i, j - 1, 0)), s(this.piano(i, j + 1, 0))) * 0.55);
    const sotto = Math.max(s(this.muro(i, j, l - 1, 0)), s(this.muro(i, j + 1, l - 1, 0)), s(this.muro(i, j, l - 1, 1)), s(this.muro(i + 1, j, l - 1, 1)), s(this.curva(i, j, l - 1))) * 0.92, vicino = Math.max(s(this.piano(i - 1, j, l)), s(this.piano(i + 1, j, l)), s(this.piano(i, j - 1, l)), s(this.piano(i, j + 1, l))) * 0.55; return Math.max(sotto, vicino, ponte);
  }
  /** Ricalcola chi regge chi. Restituisce i pezzi rimasti senza sostegno, già tolti. */
  assesta(): Pezzo[] {
    for (const p of this.pezzi.values()) p.s = eFondo(p.t) ? 1 : 0;
    for (let giro = 0, mosso = true; mosso && giro < 90; giro++) { mosso = false; for (const p of this.pezzi.values()) { const s = this.tenuta(p); if (s > p.s + 1e-6) { p.s = s; mosso = true; } } }
    const giu: Pezzo[] = []; for (const [k, p] of this.pezzi) if (p.s < MINIMO) { giu.push(p); this.pezzi.delete(k); } if (giu.length) giu.push(...this.assesta()); this.levatoi = [...this.pezzi.values()].filter((p) => p.t === 'levatoio'); return giu;
  }
  puo(p: Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>) { return p.l < ALTI && !this.pezzi.has(chiave(p)) && this.tenuta(p) >= MINIMO && !(ePiano(p.t) && this.pezzi.has(`s${p.i},${p.j},${p.l - 1}`)); }
  metti(t: Tipo, i: number, j: number, l: number, d = 0, g = 0, grado = 0, fin = 0): Pezzo | null { const p: Pezzo = { t, i, j, l, d, g, grado, vita: vitaPezzo(t, grado), s: 0 }; if (fin) p.fin = fin; if (!this.puo(p)) return null; p.s = this.tenuta(p); this.pezzi.set(chiave(p), p); this.assesta(); return p; }
  togli(p: Pezzo): Pezzo[] { this.pezzi.delete(chiave(p)); return this.assesta(); }
  /** Tutti i posti liberi dove un pezzo di questo tipo si aggancerebbe. */
  posti(t: Tipo): Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>[] {
    const o = new Map<string, Pick<Pezzo, 't' | 'i' | 'j' | 'l' | 'd'>>(), prova = (i: number, j: number, l: number, d = 0) => { const p = { t, i, j, l, d }; if (this.puo(p)) o.set(chiave(p), p); };
    for (const p of this.pezzi.values()) { const { i, j, l, d } = p;
      if (t === 'nido') continue; if (eFondo(t)) { if (eFondo(p.t)) { prova(i + 1, j, 0); prova(i - 1, j, 0); prova(i, j + 1, 0); prova(i, j - 1, 0); } }
      else if (eCurva(t)) { if (eFondo(p.t) || ePiano(p.t)) prova(i, j, l); else if (eCurva(p.t)) prova(i, j, l + 1); }
      else if (eMuro(t)) { if (eFondo(p.t) || ePiano(p.t)) { prova(i, j, l, 0); prova(i, j + 1, l, 0); prova(i, j, l, 1); prova(i + 1, j, l, 1); } else if (regge(p.t)) prova(i, j, l + 1, d); }
      else if (eScala(t)) { if (eFondo(p.t) || ePiano(p.t)) prova(i, j, l); }
      else if (eCurva(p.t)) prova(i, j, l + 1); else if (regge(p.t)) { prova(i, j, l + 1); if (d) prova(i - 1, j, l + 1); else prova(i, j - 1, l + 1); } else if (ePiano(p.t) || (eFondo(p.t) && !eTetto(t) && (t === 'ponte' || p.t !== 'fondamenta'))) { prova(i + 1, j, l); prova(i - 1, j, l); prova(i, j + 1, l); prova(i, j - 1, l); }
    } return [...o.values()];
  }
  /** Ingombri solidi di un pezzo, nelle coordinate della base. Scale e tetti si calpestano: vedi suolo(). */
  static scatole(p: Pezzo): Scatola[] {
    const x = p.i * L, z = p.j * L, y = p.l * L, q = SP / 2, S = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Scatola => ({ x0, x1, y0, y1, z0, z1, p });
    const m = (a: number, b: number, y0: number, y1: number) => (p.d ? S(x - q, x + q, y + y0, y + y1, z + a, z + b) : S(x + a, x + b, y + y0, y + y1, z - q, z + q));
    switch (p.t) { case 'fondamenta': return [S(x, x + L, y - 3, y, z, z + L)]; case 'nido': return [S(x, x + L, y - 0.3, y, z, z + L)]; case 'palafitta': return [S(x, x + L, y - 0.3, y, z, z + L), ...[0.2, L - 0.2].flatMap((a) => [0.2, L - 0.2].map((b) => S(x + a - 0.14, x + a + 0.14, y - 6.5, y - 0.3, z + b - 0.14, z + b + 0.14)))];
      case 'curvo': case 'diagonale': { const o: Scatola[] = []; for (let n = 0; n <= 12; n++) { const a = n / 12 * Math.PI / 2, [u, v] = Base.volta(p.g, p.t === 'curvo' ? Math.sin(a) : n / 12, p.t === 'curvo' ? Math.cos(a) : 1 - n / 12); o.push(S(x + u * L - 0.2, x + u * L + 0.2, y, y + L, z + v * L - 0.2, z + v * L + 0.2)); } return o; }
      case 'ponte': return [S(x, x + L, y - 0.2, y, z, z + L), ...(p.g & 1 ? [S(x, x + L, y, y + 1, z, z + 0.1), S(x, x + L, y, y + 1, z + L - 0.1, z + L)] : [S(x, x + 0.1, y, y + 1, z, z + L), S(x + L - 0.1, x + L, y, y + 1, z, z + L)])];
      case 'pavtri': case 'pavtondo': { const o: Scatola[] = []; for (let n = 0; n < 6; n++) { const q0 = n / 6, m = (q0 + 1 / 12), k = p.t === 'pavtri' ? 1 - m : Math.sqrt(1 - m * m), A = Base.volta(p.g, q0, 0), B = Base.volta(p.g, q0 + 1 / 6, k); o.push(S(x + Math.min(A[0], B[0]) * L, x + Math.max(A[0], B[0]) * L, y - 0.2, y, z + Math.min(A[1], B[1]) * L, z + Math.max(A[1], B[1]) * L)); } return o; }
      case 'levatoio': return [m(0, 0.35, 0, L), m(2.65, L, 0, L), m(0.35, 2.65, 2.75, L), ...(p.aperta ? [] : [m(0.35, 2.65, 0, 2.75)])]; case 'saracinesca': return [m(0, 0.35, 0, L), m(2.65, L, 0, L), m(0.35, 2.65, 2.6, L), ...(p.aperta ? [] : [m(0.35, 2.65, 0, 2.6)])];
      case 'pavimento': return [S(x, x + L, y - 0.2, y, z, z + L)]; case 'muro': return [m(0, L, 0, L)]; case 'parapetto': return [m(0, L, 0, 1.15)]; case 'finestra': return [m(0, L, 0, 1.05), m(0, L, 2.05, L), m(0, 0.95, 1.05, 2.05), m(2.05, L, 1.05, 2.05)]; case 'porta': return [m(0, 0.85, 0, L), m(2.15, L, 0, L), m(0.85, 2.15, 2.25, L), ...(p.aperta ? [] : [m(0.85, 2.15, 0, 2.25)])]; 
      case 'arco': return [m(0, 0.55, 0, L), m(2.45, L, 0, L), m(0.55, 2.45, 2.4, L)]; case 'portone': return [m(0, 0.35, 0, L), m(2.65, L, 0, L), m(0.35, 2.65, 2.6, L), ...(p.aperta ? [] : [m(0.35, 2.65, 0, 2.6)])]; case 'finestrone': return [m(0, L, 0, 0.5), m(0, L, 2.6, L), m(0, 0.3, 0.5, 2.6), m(2.7, L, 0.5, 2.6)]; case 'mezzomuro': return [m(0, L, 0, 1.5)];
      case 'feritoia': return [m(0, L, 0, 0.9), m(0, L, 2.1, L), m(0, 1.3, 0.9, 2.1), m(1.7, L, 0.9, 2.1)]; case 'oblo': return [m(0, L, 0, 1.05), m(0, L, 2.05, L), m(0, 1, 1.05, 2.05), m(2, L, 1.05, 2.05)]; case 'chiocciola': return [S(x + 1.38, x + 1.62, y, y + L + 1, z + 1.38, z + 1.62)];
      /* aperto verso chi lo posa, ringhiera sugli altri tre lati */ case 'balcone': { const r = [S(x, x + L, y, y + 1.05, z + L - 0.14, z + L), S(x + L - 0.14, x + L, y, y + 1.05, z, z + L), S(x, x + L, y, y + 1.05, z, z + 0.14), S(x, x + 0.14, y, y + 1.05, z, z + L)]; r.splice((p.g + 2) & 3, 1); return [S(x, x + L, y - 0.2, y, z, z + L), ...r]; }
      /* il lato alto segue il verso del pezzo, come nel disegno */ case 'timpano': return [0, 1, 2, 3, 4, 5].map((k) => m(k * 0.5, k * 0.5 + 0.5, 0, Base.pendio(p, k * 0.5 + 0.25))); default: return []; }
  }
  /** Altezza del timpano a u metri dall'inizio del lato. */
  static pendio(p: Pick<Pezzo, 'd' | 'g'>, u: number) { return 2.1 * ((p.d + p.g) & 1 ? 1 - u / L : u / L); }
  /** Dalle coordinate del disegno (q di lato, k in avanti) a quelle della casella, secondo il verso. */
  static volta(g: number, q: number, k: number): [number, number] { return [[q, k], [k, 1 - q], [1 - q, 1 - k], [1 - k, q]][g & 3] as [number, number]; }
  /** Altezza calpestabile di scale e tetti nel punto (coordinate della base), o null. */
  static rampa(p: Pezzo, a: number, b: number): number | null { if (!eScala(p.t) && !eTetto(p.t)) return null; const u = a / L - p.i, v = b / L - p.j; if (u < 0 || u > 1 || v < 0 || v > 1) return null; const g = p.g & 3, k = [v, u, 1 - v, 1 - u][g], q = [u, 1 - v, 1 - u, v][g], y = p.l * L; switch (p.t) { case 'scale': return y + k * L; case 'chiocciola': { const e = Base.gira(q, k); return e < 0 ? null : y + e * L; } case 'colmo': return y + 0.1 + 2.1 * Math.min(k, 1 - k); case 'angolo': return y + 0.1 + 2.1 * Math.min(k, q); case 'tettocono': { const e = Math.hypot(q, k); return e > 1 ? null : y + 0.1 + 3 * (1 - e); } case 'padiglione': return y + 0.1 + 2.1 * Math.min(k, 1 - k, q, 1 - q); default: return y + 0.1 + k * 2.1; } }
  /** La chiocciola: si entra dal lato verso chi la posa e si gira intorno al palo fino al lato a fianco. Da 0 a 1, o -1 dove non c'è gradino. */
  static gira(q: number, k: number) { const a = (Math.atan2(q - 0.5, -(k - 0.5)) + Math.PI * 2) % (Math.PI * 2), t = (a - Math.PI / 4) / (Math.PI * 1.5); return t < 0 || t > 1 ? -1 : Math.min(1, Math.max(0.03, t / 0.86)); }
  /** Il pavimento più alto sotto i piedi, partendo da y. */
  suolo(x: number, z: number, y: number, gradino = 0.6): number { const [a, b] = this.dentro(x, z), i = Math.floor(a / L), j = Math.floor(b / L); let m = -1e9; for (const k of ['p', 's']) for (let l = 0; l < ALTI; l++) { const p = this.pezzi.get(`${k}${i},${j},${l}`); if (!p) continue; if (PARTE.has(p.t) || p.t === 'tettocono') { const u = a / L - i, v = b / L - j, g = p.g & 3, k1 = [v, u, 1 - v, 1 - u][g], q1 = [u, 1 - v, 1 - u, v][g]; if (p.t === 'pavtri' ? q1 + k1 > 1.04 : Math.hypot(q1, k1) > 1.02) continue; } const h = this.y + (Base.rampa(p, a, b) ?? p.l * L); if (h <= y + gradino && h > m) m = h; }
    for (const p of this.levatoi) { const h = this.tavola(p, a, b); if (h !== null && h <= y + gradino && h > m) m = h; } return m; }
  /** Altezza del ponte levatoio abbassato nel punto, o null. */
  private tavola(p: Pezzo, a: number, b: number): number | null { if (!p.aperta) return null; const w = (p.d ? b - p.j * L : a - p.i * L) - L / 2, e = (p.d ? a - p.i * L : b - p.j * L) * (p.g & 1 ? 1 : -1); return Math.abs(w) > LEVA.largo / 2 || e < -0.2 || e > LEVA.lungo ? null : this.y + p.l * L - LEVA.giu * Math.max(0, e) / LEVA.lungo; }
  /** I pezzi vicini a un punto: bastano per urti e colpi. */
  *vicini(x: number, z: number, r = 1): Generator<Pezzo> { const [a, b] = this.dentro(x, z), i0 = Math.floor((a - r) / L), i1 = Math.floor((a + r) / L) + 1, j0 = Math.floor((b - r) / L), j1 = Math.floor((b + r) / L) + 1; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let l = 0; l < ALTI; l++) for (const k of [`p${i},${j},${l}`, `s${i},${j},${l}`, `c${i},${j},${l}`, `m${i},${j},${l},0`, `m${i},${j},${l},1`]) { const p = this.pezzi.get(k); if (p) yield p; } }
  /** Raggio contro i pezzi: distanza e pezzo colpito. */
  raggio(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, max: number, spioncini = true): { t: number; p: Pezzo } | null {
    const [ox, oz] = this.dentro(o.x, o.z), oy = o.y - this.y, dx = d.x * this.c - d.z * this.n, dz = d.x * this.n + d.z * this.c; let m: { t: number; p: Pezzo } | null = null;
    for (const p of this.pezzi.values()) { const [cx, cy, cz] = Base.centro(p); if ((cx - ox) ** 2 + (cy - oy) ** 2 + (cz - oz) ** 2 > (max + 3) ** 2) continue;
      if (eScala(p.t) || eTetto(p.t)) { for (let t = 0.1; t < max; t += 0.12) { const h = Base.rampa(p, ox + dx * t, oz + dz * t); if (h !== null && Math.abs(oy + d.y * t - h + 0.1) < 0.2) { if (!m || t < m.t) m = { t, p }; break; } } continue; }
      for (const s of spioncini || !VETRI.has(p.t) ? Base.scatole(p) : [{ ...Base.scatole(p)[0], y1: (p.l + 1) * L }]) { let a = 0, b = max; for (const [q, v, lo, hi] of [[ox, dx, s.x0, s.x1], [oy, d.y, s.y0, s.y1], [oz, dz, s.z0, s.z1]] as const) { if (Math.abs(v) < 1e-7) { if (q < lo || q > hi) { a = 1; b = 0; } continue; } let t0 = (lo - q) / v, t1 = (hi - q) / v; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); } if (a <= b && (!m || a < m.t)) m = { t: a, p }; } } return m;
  }
  /** Spinge un cerchio fuori dai muri. Dice contro cosa ha urtato. */
  urta(q: { x: number; z: number }, y: number, h: number, r: number): Pezzo | null {
    let [a, b] = this.dentro(q.x, q.z), hit: Pezzo | null = null; const y0 = y - this.y + 0.45, y1 = y - this.y + h;
    for (const p of this.vicini(q.x, q.z, r + 0.3)) for (const s of Base.scatole(p)) { if (s.y1 <= y0 || s.y0 >= y1) continue; const nx = Math.max(s.x0, Math.min(a, s.x1)), nz = Math.max(s.z0, Math.min(b, s.z1)); let dx = a - nx, dz = b - nz; const e = dx * dx + dz * dz; if (e >= r * r) continue; hit = p; if (e < 1e-8) { const l = [a - s.x0, s.x1 - a, b - s.z0, s.z1 - b], k = l.indexOf(Math.min(...l)); if (k === 0) a = s.x0 - r; else if (k === 1) a = s.x1 + r; else if (k === 2) b = s.z0 - r; else b = s.z1 + r; continue; } const v = Math.sqrt(e); dx /= v; dz /= v; a = nx + dx * r; b = nz + dz * r; }
    if (hit) [q.x, q.z] = this.fuori(a, b); return hit;
  }
  json() { return { x: this.x, y: this.y, z: this.z, g: this.g, p: [...this.pezzi.values()].map((p) => [Object.keys(PEZZI).indexOf(p.t), p.i, p.j, p.l, p.d, p.g, p.grado, Math.round(p.vita), p.aperta ? 1 : 0, ...(p.fin ? [p.fin] : [])]) }; }
  static da(o: ReturnType<Base['json']>) { const b = new Base(o.x, o.y, o.z, o.g), T = Object.keys(PEZZI) as Tipo[]; for (const [t, i, j, l, d, g, grado, vita, ap, fin] of o.p) { const p: Pezzo = { t: T[t], i, j, l, d, g, grado, vita, s: 0, aperta: !!ap }; if (fin) p.fin = fin; b.pezzi.set(chiave(p), p); } b.assesta(); return b; }
}
