/** Un giro registrato in poche centinaia di caratteri: tre byte ogni quinto di secondo (metri fatti, metri di lato, angolo rispetto alla strada). Sta anche in un link. */
import type { Auto } from './fisica'; import { posto, punto } from './pista';
export const OGNI = 0.2; const PASSI = 1500, ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), byte = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
export interface Giro { t: number; d: string; auto: string; colore: string }
export class Registra {
  private b: number[] = []; private s = 0; private n = 0;
  parti(a: Auto) { this.b = []; this.n = 0; const z = a.avanti - Math.round(a.avanti / this.lunga()) * this.lunga(), q = byte(z * 2 + 200); this.b.push(q); this.s = (q - 200) / 2; this.scarto = a.avanti - z; }
  private scarto = 0; constructor(private lunga: () => number) {}
  /** t: secondi dall'inizio del giro. */
  passo(a: Auto, t: number) { if (t < this.n * OGNI || this.n > PASSI) return; const p = punto(a.s), ds = byte((a.avanti - this.scarto - this.s) * 10); if (this.n) this.s += ds / 10; this.b.push(this.n ? ds : 0, byte(a.d * 14 + 128), byte(ang(a.g - Math.atan2(p.tx, p.tz)) * 40 + 128)); this.n++; }
  chiudi() { let s = ''; for (const x of this.b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
}
export class Fantasma {
  private s: number[] = []; private d: number[] = []; private g: number[] = []; readonly dura: number;
  private constructor(b: string) { let s = (b.charCodeAt(0) - 200) / 2; for (let i = 1; i + 2 < b.length; i += 3) { s += b.charCodeAt(i) / 10; this.s.push(s); this.d.push((b.charCodeAt(i + 1) - 128) / 14); this.g.push((b.charCodeAt(i + 2) - 128) / 40); } this.dura = (this.s.length - 1) * OGNI; }
  /** null se il testo non è un giro. */
  static leggi(t: string): Fantasma | null { if (typeof t !== 'string' || t.length < 40 || t.length > PASSI * 4 + 40 || !/^[\w-]+$/.test(t)) return null; try { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return b.length % 3 === 1 ? new Fantasma(b) : null; } catch { return null; } }
  /** Mette l'auto dov'era dopo t secondi. */
  a(t: number, a: Auto) {
    const f = Math.max(0, Math.min(this.s.length - 1.001, t / OGNI)), i = Math.floor(f), k = f - i, q = (v: number[]) => { const p0 = v[Math.max(0, i - 1)], p1 = v[i], p2 = v[i + 1], p3 = v[Math.min(v.length - 1, i + 2)]; return p1 + 0.5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0))); };
    const s = q(this.s), p = posto(s, q(this.d)); a.x = p.x; a.z = p.z; a.g = p.g + q(this.g); a.dir = p.g; a.slitta = q(this.g); a.s = s; a.vel = t > 0 && t < this.dura ? (this.s[i + 1] - this.s[i]) / OGNI : 0;
  }
  /** Quando era a questi metri dal traguardo. */
  tempoA(s: number) { let a = 0, b = this.s.length - 1; if (s <= this.s[0]) return 0; if (s >= this.s[b]) return this.dura; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } return (a + (s - this.s[a]) / Math.max(0.01, this.s[b] - this.s[a])) * OGNI; }
}
