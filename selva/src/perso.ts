/** Gli zaini lasciati a terra quando si cade, e quello che una partita ricorda di un assalto interrotto. */
import type { Cosa, Genere } from './dati';
export type Roba = Partial<Record<Cosa, number>>;
export interface Terra { x: number; y: number; z: number; cose: Roba }
export const MAX_ZAINI = 8;
/** Mette via un nuovo zaino perso: se si è caduti vicino a uno di prima le cose si uniscono, e nessuno sparisce mai. Dice come raccontarlo. */
export function perde<Z extends Terra>(l: Z[], x: number, y: number, z: number, cose: Roba, crea: () => Z, via: (q: Z) => void): string {
  for (const k in cose) if (!(cose[k as Cosa]! > 0)) delete cose[k as Cosa]; const versa = (da: Roba, a: Roba) => { for (const k in da) { const c = k as Cosa; a[c] = (a[c] ?? 0) + da[c]!; } };
  if (!Object.keys(cose).length) return l.length ? `Avevi lo zaino vuoto. ${l.length === 1 ? 'Quello che avevi perso prima è ancora dov’era' : `I ${l.length} che avevi perso prima sono ancora dov’erano`}: guarda la mappa.` : 'Avevi lo zaino vuoto: non hai perso niente.';
  const v = l.find((q) => Math.hypot(q.x - x, q.z - z) < 5 && Math.abs(q.y - y) < 2); if (v) { versa(cose, v.cose); l.splice(l.indexOf(v), 1); l.push(v); return `Le tue cose sono nello zaino che avevi già perso lì. ${l.length > 1 ? `Ne hai ${l.length} a terra: sono` : 'È'} sulla mappa e sulla bussola.`; }
  l.push(crea()); if (l.length > MAX_ZAINI) { const q = l.shift()!; versa(q.cose, l[0].cose); via(q); return `Hai ${l.length} zaini a terra, tutti sulla mappa. Il più vecchio è finito in quello che avevi perso dopo.`; }
  return l.length > 1 ? `Lo zaino è rimasto dove sei caduto. Ora ne hai ${l.length} a terra: sono tutti sulla mappa.` : 'Lo zaino è rimasto dove sei caduto: lo trovi sulla mappa e sulla bussola.';
}
/** Chi stava assalendo quando la partita è stata salvata: tipo, dove, vita. */
export type Assalitore = [Genere, number, number, number];
export const DISTANZA = 34, RESPIRO = 7;
/** Al rientro nessun nemico ricompare addosso: chi era troppo vicino riparte da più lontano, sulla stessa direzione se si può. */
export function riparte(x: number, z: number, io: { x: number; z: number }, libero: (x: number, z: number) => boolean): [number, number] {
  const d = Math.hypot(x - io.x, z - io.z); if (d >= DISTANZA && libero(x, z)) return [x, z]; const g = d > 0.1 ? Math.atan2(z - io.z, x - io.x) : 0; for (let i = 0; i < 24; i++) { const a = g + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26, r = DISTANZA + 2 + (i % 5) * 2, px = io.x + Math.cos(a) * r, pz = io.z + Math.sin(a) * r; if (libero(px, pz)) return [px, pz]; } return [io.x + Math.cos(g) * (DISTANZA + 2), io.z + Math.sin(g) * (DISTANZA + 2)];
}
