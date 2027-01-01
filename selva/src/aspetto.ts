/** Chi sei sull'isola: sei personaggi pronti, e ogni colore si può cambiare. */
import { ABITI, MIO, type Vestito } from './scheletro';
export const PARTI_A = ['giacca', 'calzoni', 'cappello', 'zaino', 'pelle', 'capelli', 'taglio'] as const; export type ParteA = (typeof PARTI_A)[number];
export const COLORI: Record<ParteA, number[]> = { giacca: [0xc4552a, 0x2f8a86, 0x4a6b3a, 0x8f2f3a, 0x3a4f8a, 0xd9a13a, 0x6b4a8a, 0xe2ddcf], calzoni: [0x46505a, 0x5a4a5e, 0x6b5238, 0x2f3a33, 0x8a7f6a, 0x2a2c33], cappello: [0x2f5d6b, 0xd9973a, 0x8f2f3a, 0x3d4a33, 0xe2ddcf, 0x2a2c33], zaino: [0x3f6a45, 0xa8443c, 0x3a4f8a, 0x8a6a45, 0xd9a13a, 0x3a3d42], pelle: [0xf0c8a8, 0xd6a07c, 0xc98f6c, 0xa86f4a, 0x7d4f33, 0x553524], capelli: [0x3a2618, 0x17130f, 0x7a4a26, 0xb5532a, 0xd9b36a, 0xb9b6ae], taglio: [0, 1, 2, 3, 4] };
export const NOMI_A: Record<ParteA, string> = { giacca: 'Giacca', calzoni: 'Pantaloni', cappello: 'Cappello', zaino: 'Zaino', pelle: 'Pelle', capelli: 'Colore capelli', taglio: 'Taglio' }; export const TAGLI = ['Corti', 'Lunghi', 'Coda', 'Barba', 'Trecce'];
export const PERSONE: { n: string; a: number[] }[] = [{ n: 'Escursionista', a: [0, 0, 0, 0, 2, 0, 0] }, { n: 'Guida', a: [1, 1, 1, 1, 1, 2, 2] }, { n: 'Boscaiolo', a: [3, 2, 3, 3, 1, 3, 3] }, { n: 'Dottoressa', a: [7, 0, 4, 1, 4, 1, 4] }, { n: 'Pescatrice', a: [5, 2, 0, 2, 0, 4, 1] }, { n: 'Notturno', a: [6, 5, 5, 5, 3, 1, 0] }];
const scuro = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
/** Pulisce una scelta arrivata da fuori; null se non è buona. */
export const scelta = (v: unknown): number[] | null => (Array.isArray(v) && v.length === PARTI_A.length && v.every((n, i) => Number.isInteger(n) && n >= 0 && n < COLORI[PARTI_A[i]].length) ? (v as number[]) : null);
export function abito(a: number[]): Vestito { const c = (i: number) => COLORI[PARTI_A[i]][a[i]]; return { giacca: c(0), polsino: scuro(c(0), 0.66), calzoni: c(1), scarpe: 0x5a3d28, cappello: c(2), zaino: c(3), pelle: c(4), capelli: c(5), taglio: a[6] }; }
const K = 'selva-aspetto'; export const MIA: { a: number[] | null } = { a: null };
try { MIA.a = scelta(JSON.parse(localStorage.getItem(K) ?? 'null')); } catch { /* niente memoria */ }
export const scegli = (a: number[]) => { MIA.a = scelta(a) ?? MIA.a; try { localStorage.setItem(K, JSON.stringify(MIA.a)); } catch { /* piena */ } };
export const mia = () => MIA.a ?? PERSONE[MIO.n].a;
export const mioAbito = (): Vestito => (MIA.a ? abito(MIA.a) : ABITI[MIO.n]);
