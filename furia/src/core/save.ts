import { FIGHTERS, type FighterId } from '../game/fighters';
export interface Salva {
  volFx: number; volMus: number; scossa: number; lampi: boolean; replay: boolean; mancino: boolean; grandi: number;
  /** vittorie per lottatore: sbloccano i colori */
  vinte: Partial<Record<FighterId, number>>;
  azrak: boolean; record: number; lotte: number; tornei: number; sfide: string[];
  tu: FighterId; tuS: number; lui: FighterId | 'caso'; arena: string; diff: number; need: number; time: number; armi: boolean; trappole: boolean; visto: boolean;
}
const BASE: Salva = { volFx: 0.8, volMus: 0.5, scossa: 1, lampi: true, replay: true, mancino: false, grandi: 1, vinte: {}, azrak: false, record: 0, lotte: 0, tornei: 0, sfide: [], tu: 'kael', tuS: 0, lui: 'caso', arena: 'tetti', diff: 1, need: 2, time: 90, armi: true, trappole: true, visto: false };
const K = 'furia-1';
function leggi(): Salva { try { const v = JSON.parse(localStorage.getItem(K) ?? '{}'); const o = { ...BASE, ...(v && typeof v === 'object' ? v : {}) } as Salva; if (!FIGHTERS.some((f) => f.id === o.tu)) o.tu = 'kael'; if (!Array.isArray(o.sfide)) o.sfide = []; if (!o.vinte || typeof o.vinte !== 'object') o.vinte = {}; return o; } catch { return { ...BASE }; } }
export const sal = leggi();
export function salva() { try { localStorage.setItem(K, JSON.stringify(sal)); } catch { /* memoria piena o privata: si gioca lo stesso */ } }
/** vittorie che servono per il secondo e il terzo colore */
export const COLORI = [0, 2, 5];
export const haColore = (id: FighterId, i: number) => (sal.vinte[id] ?? 0) >= COLORI[i];
