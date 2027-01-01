/** La cassa di chi sviluppa il gioco: si sblocca con un link segreto e solo su quel dispositivo. Qui c'è solo l'impronta del codice, non il codice. */
import { ATTREZZI, COSE, DOTI, type Attrezzo, type Cosa } from './dati';
import type { Posato } from './cantiere';
import type { Gioco } from './gioco';
const ORMA = '8f7f20502860fdb76667be516025628e6c931c3aa1f45adaf20d6e22cb6a0b2d', K = 'selva-dev'; export const DEV = 9;
let si = false; try { si = localStorage.getItem(K) === ORMA; } catch { /* niente memoria */ }
export const dev = () => si;
/** Legge ?dev=codice dal link, lo verifica e lo toglie subito dalla barra. */
export async function sblocca() { const u = new URL(location.href), c = u.searchParams.get('dev'); if (!c) return false; u.searchParams.delete('dev'); history.replaceState(null, '', u); const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('selva/' + c)), h = [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join(''); if (h !== ORMA) return false; si = true; try { localStorage.setItem(K, ORMA); } catch { /* vale per adesso */ } return true; }
const colma = (a: Posato) => { for (const c of Object.keys(COSE) as Cosa[]) a.cose[c] = 999; };
/** La fa comparire davanti a te, o la sposta se c'è già. */
export function cassaDev(G: Gioco) { if (!si) return; const io = G.io, x = io.x - Math.sin(io.g) * 2.2, z = io.z - Math.cos(io.g) * 2.2, y = G.can.suolo(x, z, io.y + 0.6), v = G.can.posati.find((a) => a.segno === DEV); if (v) { G.mur.muove(v, x, y, z, io.g); G.rete?.ev('po', v.id, x, y, z, io.g); colma(v); } else { const a = G.can.metti('cassa', x, y, z, io.g, { segno: DEV }); colma(a); G.spunta(a); } G.ef.scintille(x, y + 0.8, z, 40, 4); G.au.suona('nota'); }
export function attrezziDev(G: Gioco) { for (const a of Object.keys(ATTREZZI) as Attrezzo[]) if (!G.att.includes(a)) G.att.push(a); for (const d of DOTI) if (d !== 'corona' && !G.doti.includes(d)) G.doti.push(d); for (const c of Object.keys(COSE) as Cosa[]) G.borsa[c] = G.max(c); G.io.tronchi = G.maxTronchi; G.sorsi = 4; Object.assign(G.io, { vita: 100, fame: 100, sete: 100, calore: 100, fiato: 100 }); G.au.suona('nota'); G.ui.nota('Zaino pieno, tutti gli attrezzi, tre tronchi in spalla', 'bene'); }
/** Vicino alla cassa i materiali non finiscono mai. */
export const vicinaDev = (G: Gioco) => si && G.can.posati.some((a) => a.segno === DEV && Math.hypot(a.x - G.io.x, a.z - G.io.z) < 80);
let t = 0; export function passoDev(G: Gioco, dt: number) { if (!si || (t -= dt) > 0) return; t = 3; for (const a of G.can.posati) if (a.segno === DEV) { colma(a); a.vita = 200; } }
