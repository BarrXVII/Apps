/** La barra in basso: cinque attrezzi a scelta, gli altri si aprono tenendo premuto. */
import type { Attrezzo } from './dati';
export const TUTTI: Attrezzo[] = ['ascia', 'mazza', 'roncola', 'frantuma', 'piccozza', 'lancia', 'arco', 'balestra', 'torcia', 'canna', 'fischietto', 'fotocamera', 'progetto']; export const IN_BARRA = 5;
const K = 'selva-barra', DI_SOLITO: Attrezzo[] = ['ascia', 'progetto', 'torcia', 'mazza', 'lancia', 'arco', 'roncola', 'balestra', 'frantuma', 'piccozza', 'canna', 'fotocamera', 'fischietto'];
let scelti: Attrezzo[] = []; try { const v: unknown = JSON.parse(localStorage.getItem(K) ?? '[]'); if (Array.isArray(v)) scelti = [...new Set(v.filter((q): q is Attrezzo => TUTTI.includes(q as Attrezzo)))].slice(0, IN_BARRA); } catch { /* si usa quella di solito */ }
/** I cinque da mostrare, fra quelli che si hanno. */
export function barra(att: Attrezzo[]): Attrezzo[] { const ho = TUTTI.filter((a) => att.includes(a)); if (ho.length <= IN_BARRA) return ho; const r = scelti.filter((a) => ho.includes(a)); for (const a of DI_SOLITO) { if (r.length >= IN_BARRA) break; if (ho.includes(a) && !r.includes(a)) r.push(a); } return r; }
/** Mette un attrezzo in una casella; se era già in un'altra, le due si scambiano. */
export function metti(att: Attrezzo[], casella: number, a: Attrezzo) { const r = barra(att), i = r.indexOf(a); if (casella < 0 || casella >= r.length) return; if (i >= 0) r[i] = r[casella]; r[casella] = a; scelti = r; try { localStorage.setItem(K, JSON.stringify(r)); } catch { /* vale per adesso */ } }
