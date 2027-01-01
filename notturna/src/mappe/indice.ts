/** Le mappe personalizzate. Per aggiungere un paese: scripts/mappa.mjs, e una voce qui. pronti: percorsi già fatti, ognuno coi punti (metri di mappa) delle strade da toccare. */
import type { Dati } from '../percorso';
export interface Mappa { nome: string; portale: string; carica: () => Promise<Dati>; pronti: { nome: string; punti: [number, number][] }[] }
export const MAPPE: Record<string, Mappa> = {
  tollo: { nome: 'Tollo (CH)', portale: 'TOLLO', carica: () => import('./tollo.json').then((m) => m.default as unknown as Dati), pronti: [
    { nome: 'Centro', punti: [[-242, -65], [-403, -169], [-645, 194]] }, { nome: 'Via Mazzini', punti: [[-81, -339], [-242, -65]] }, { nome: 'Via degli Olmi', punti: [[73, 48], [282, 234]] }, { nome: 'Campagna', punti: [[-645, -161], [-952, 145], [-774, 226]] } ] },
};
