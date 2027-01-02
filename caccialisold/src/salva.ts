/** Salvataggi: una partita in casa, una online, le preferenze. Un file rovinato non deve mai bloccare il gioco. */
import { CASELLE, PEDINE, type PedinaId } from './dati';
import { VERSIONE, type Lunghezza, type Stato } from './regole';
import type { Sedia } from './rete/stanza';
const K = 'caccialisold.';
export interface Casa { s: Stato } export type Online = { ruolo: 'oste'; codice: string; gettone: string; sedie: Sedia[]; lung: Lunghezza; s: Stato | null; quando: number } | { ruolo: 'ospite'; codice: string; gettone: string; nome: string; ped: PedinaId; con: string; quando: number };
export interface Gusti { musica: boolean; effetti: boolean; svelto: boolean; calmo: boolean; nome: string; ped: PedinaId; visto: boolean }
export const GUSTI: Gusti = { musica: true, effetti: true, svelto: false, calmo: false, nome: '', ped: 'pecora', visto: false };
const leggi = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(K + k) ?? 'null'); } catch { return null; } };
export const scrivi = (k: 'casa' | 'online' | 'gusti', v: unknown) => { try { if (v === null) localStorage.removeItem(K + k); else localStorage.setItem(K + k, JSON.stringify(v)); } catch { /* memoria piena o vietata: si gioca lo stesso */ } };
export const buono = (s: unknown): s is Stato => { const q = s as Stato | null; return !!q && q.v === VERSIONE && Array.isArray(q.gio) && q.gio.length >= 2 && q.gio.every((g) => Number.isFinite(g.soldi) && !!CASELLE[g.pos] && PEDINE.some((p) => p.id === g.ped)) && !!q.luoghi && typeof q.fase === 'string' && Array.isArray(q.debiti) && Array.isArray(q.cantieri); };
export const casa = (): Stato | null => { const c = leggi('casa') as Casa | null; return c && buono(c.s) && c.s.fase !== 'finita' ? c.s : null; };
export const online = (): Online | null => { const o = leggi('online') as Online | null; if (!o || typeof o.codice !== 'string' || typeof o.gettone !== 'string' || Date.now() - (o.quando ?? 0) > 7 * 864e5) return null; if (o.ruolo === 'oste' && (!Array.isArray(o.sedie) || (o.s && !buono(o.s)))) return null; return o; };
export const gusti = (): Gusti => ({ ...GUSTI, ...(leggi('gusti') as Partial<Gusti> | null ?? {}) });
