import { FIGHTERS, creatoBuono, type Creato, type FighterId } from '../game/fighters';
export interface Salva {
  volFx: number; volMus: number; scossa: number; lampi: boolean; replay: boolean; mancino: boolean; grandi: number;
  /** vittorie per lottatore: sbloccano i colori */
  vinte: Partial<Record<FighterId, number>>;
  azrak: boolean; record: number; lotte: number; tornei: number; sfide: string[];
  tu: FighterId; tuS: number; lui: FighterId | 'caso'; arena: string; diff: number; need: number; time: number; armi: boolean; trappole: boolean; visto: boolean;
  /** lottatori creati, compagno preferito, capitoli della storia finiti, giganti battuti, sfida del giorno */
  creati: Creato[]; spalla: FighterId | ''; storia: Partial<Record<FighterId, number>>; giganti: string[]; giorno: { d: string; p: number; n: number };
  /** solo per riconoscere gli amici: un numero a caso e il nome che si è scelto */
  mio: string; nome: string; amici: Record<string, { n: string; v: number; p: number }>;
}
const BASE: Salva = { volFx: 0.8, volMus: 0.5, scossa: 1, lampi: true, replay: true, mancino: false, grandi: 1, vinte: {}, azrak: false, record: 0, lotte: 0, tornei: 0, sfide: [], tu: 'kael', tuS: 0, lui: 'caso', arena: 'tetti', diff: 1, need: 2, time: 90, armi: true, trappole: true, visto: false, creati: [], spalla: 'zaira', storia: {}, giganti: [], giorno: { d: '', p: 0, n: 0 }, mio: '', nome: '', amici: {} };
const K = 'furia-1';
function leggi(): Salva { try { const v = JSON.parse(localStorage.getItem(K) ?? '{}'); const o = { ...structuredClone(BASE), ...(v && typeof v === 'object' ? v : {}) } as Salva; if (!FIGHTERS.some((f) => f.id === o.tu)) o.tu = 'kael'; if (!Array.isArray(o.sfide)) o.sfide = []; if (!o.vinte || typeof o.vinte !== 'object') o.vinte = {}; o.creati = (Array.isArray(o.creati) ? o.creati : []).map(creatoBuono).filter((c): c is Creato => !!c).slice(0, 6); for (const k of ['storia', 'amici'] as const) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; if (!Array.isArray(o.giganti)) o.giganti = []; if (!o.giorno || typeof o.giorno.p !== 'number') o.giorno = { d: '', p: 0, n: 0 }; if (typeof o.nome !== 'string') o.nome = ''; if (o.spalla && !FIGHTERS.some((f) => f.id === o.spalla)) o.spalla = 'zaira'; return o; } catch { return structuredClone(BASE); } }
export const sal = leggi();
if (!sal.mio) { sal.mio = Array.from({ length: 12 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); salva(); }
export function salva() { try { localStorage.setItem(K, JSON.stringify(sal)); } catch { /* memoria piena o privata: si gioca lo stesso */ } }
/** vittorie che servono per il secondo e il terzo colore */
export const COLORI = [0, 2, 5];
export const haColore = (id: FighterId, i: number) => (sal.vinte[id] ?? 0) >= COLORI[i];
