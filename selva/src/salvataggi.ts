/** Quattro partite separate su questo dispositivo, e una copia da portarsi via. */
import type { Salvo } from './gioco';
export const POSTI = 4; const K = 'selva-posto';
/** Il primo posto è quello di sempre, così le partite vecchie restano dove sono. */
export const chiave = (n: number) => (n ? `selva-${n + 1}` : 'selva');
const leggi = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as Salvo | null; } catch { return null; } };
let ora = 0; try { ora = Math.max(0, Math.min(POSTI - 1, Number(localStorage.getItem(K)) || 0)); } catch { /* niente memoria */ }
export const posto = () => ora;
export function usa(n: number) { ora = n; try { localStorage.setItem(K, String(n)); } catch { /* vietato */ } }
export const elenco = () => Array.from({ length: POSTI }, (_, n) => ({ n, s: leggi(chiave(n)) }));
export const partita = () => leggi(chiave(ora));
/** C'è qualcosa da continuare? Se il posto di adesso è vuoto passa al primo pieno. */
export function continuabile() { if (partita()) return true; const q = elenco().find((e) => e.s); if (q) usa(q.n); return !!q; }
export const libero = () => elenco().find((e) => !e.s)?.n ?? -1;
/** Vero se la memoria ha tenuto. */
export function salva(s: Salvo) { try { localStorage.setItem(chiave(ora), JSON.stringify({ ...s, quando: Date.now() })); return true; } catch { return false; } }
export function togli(n: number) { try { localStorage.removeItem(chiave(n)); } catch { /* vietato */ } }
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), ogg = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v), FOTO = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
const parole = (v: unknown) => Array.isArray(v) && v.every((q) => typeof q === 'string');
/** Un file qualsiasi non deve rompere il gioco: si prende solo quello che ha la forma giusta. */
export function valida(t: string): Salvo | null {
  let s: unknown; try { s = JSON.parse(t); } catch { return null; } if (!ogg(s) || s.v !== 1 || !num(s.giorno) || !num(s.ora) || !num(s.notti) || !ogg(s.io) || !ogg(s.borsa) || !ogg(s.conti)) return null; const io = s.io; if (!['x', 'y', 'z', 'g', 'vita', 'fame', 'sete', 'calore'].every((k) => num(io[k])) || !parole(s.att) || !parole(s.doti) || !parole(s.fatti) || !parole(s.aperte)) return null;
  for (const k of ['basi', 'posati', 'tagliati', 'colti']) if (!Array.isArray(s[k])) return null; for (const k of ['borsa', 'conti']) if (!Object.values(s[k] as object).every(num)) return null; if (!(s.posati as unknown[]).every((a) => ogg(a) && typeof a.t === 'string' && num(a.x) && num(a.y) && num(a.z))) return null;
  s.foto = Array.isArray(s.foto) ? s.foto.filter((f) => ogg(f) && num(f.id) && num(f.g) && typeof f.d === 'string' && FOTO.test(f.d)) : []; return s as unknown as Salvo;
}
export const nomeFile = (s: Salvo) => `selva-giorno-${s.giorno}.json`;
/** Manda la copia dove vuole chi gioca: sul telefono il foglio di condivisione, altrove un download. */
export async function esporta(n: number): Promise<string> {
  const s = leggi(chiave(n)); if (!s) return 'Qui non c’è niente'; const f = new File([JSON.stringify(s)], nomeFile(s), { type: 'application/json' }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'Copia pronta'; } catch (e) { if ((e as Error).name === 'AbortError') return ''; } }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); return `Copia scaricata: ${f.name}`;
}
/** Mette la copia nel primo posto vuoto. Dà il messaggio, che comincia con ! se non è andata. */
export async function importa(f: File): Promise<string> { if (f.size > 6e6) return '!Il file è troppo grande per essere una partita'; const s = valida(await f.text()); if (!s) return '!Questo file non è una partita di Selva'; const n = libero(); if (n < 0) return '!Non c’è un posto vuoto: cancella prima una partita'; try { localStorage.setItem(chiave(n), JSON.stringify(s)); } catch { return '!La memoria del telefono è piena'; } usa(n); return `Partita del giorno ${s.giorno} caricata nel posto ${n + 1}`; }
