/** Pugni, calci e combinazioni: solo regole e numeri, così si provano da soli. */
export type Tasto = 'P' | 'C';
export type IdColpo = 'jab' | 'diretto' | 'ganciosx' | 'ganciodx' | 'montante' | 'cazzotto' | 'superman' | 'basso' | 'frontale' | 'girato' | 'volante' | 'ginocchiata' | 'pestone';
export interface DatiColpo {
  nome: string; dove: 'dx' | 'sx' | 'piede'; dur: number; /** quando arriva, da 0 a 1 */ impatto: number; danno: number; portata: number;
  /** spinta all'indietro se resta in piedi */ spinta: number; /** probabilità di mandarlo a terra e con che forza */ stende: number; vola: number; su: number; critico: number;
  /** parte del corpo preferita, se non si sta mirando altrove */ zona?: 'testa' | 'busto' | 'gambe'; /** quanto gira la testa del giocatore */ rollio: number;
}
export const COLPI: Record<IdColpo, DatiColpo> = {
  jab: { nome: 'Jab', dove: 'sx', dur: 0.27, impatto: 0.34, danno: 0.85, portata: 0, spinta: 2, stende: 0, vola: 0, su: 0, critico: 0.08, rollio: 0.012 },
  diretto: { nome: 'Diretto', dove: 'dx', dur: 0.31, impatto: 0.36, danno: 1.1, portata: 0.1, spinta: 2.8, stende: 0, vola: 0, su: 0, critico: 0.13, rollio: -0.018 },
  ganciosx: { nome: 'Gancio sinistro', dove: 'sx', dur: 0.36, impatto: 0.42, danno: 1.3, portata: -0.05, spinta: 2.6, stende: 0.05, vola: 4, su: 1.5, critico: 0.18, zona: 'testa', rollio: 0.05 },
  ganciodx: { nome: 'Gancio destro', dove: 'dx', dur: 0.36, impatto: 0.42, danno: 1.35, portata: -0.05, spinta: 2.6, stende: 0.05, vola: 4, su: 1.5, critico: 0.18, zona: 'testa', rollio: -0.05 },
  montante: { nome: 'Montante', dove: 'dx', dur: 0.46, impatto: 0.44, danno: 1.9, portata: -0.05, spinta: 2, stende: 0.65, vola: 4.2, su: 4.6, critico: 0.4, zona: 'testa', rollio: -0.03 },
  cazzotto: { nome: 'Cazzotto carico', dove: 'dx', dur: 0.62, impatto: 0.42, danno: 1, portata: 0.5, spinta: 0, stende: 1, vola: 0, su: 0, critico: 0, rollio: -0.04 },
  superman: { nome: 'Pugno in volo', dove: 'dx', dur: 0.5, impatto: 0.36, danno: 1.9, portata: 0.5, spinta: 4, stende: 0.7, vola: 6.5, su: 1.8, critico: 0.35, zona: 'testa', rollio: -0.04 },
  basso: { nome: 'Calcio basso', dove: 'piede', dur: 0.46, impatto: 0.42, danno: 1.3, portata: 0.15, spinta: 1.2, stende: 0.12, vola: 2, su: 2.2, critico: 0.16, zona: 'gambe', rollio: 0.03 },
  frontale: { nome: 'Calcio frontale', dove: 'piede', dur: 0.54, impatto: 0.42, danno: 1.6, portata: 0.45, spinta: 7, stende: 0.3, vola: 6, su: 1.6, critico: 0.14, zona: 'busto', rollio: 0 },
  girato: { nome: 'Calcio girato', dove: 'piede', dur: 0.62, impatto: 0.44, danno: 2.2, portata: 0.3, spinta: 4, stende: 0.75, vola: 6.8, su: 2.4, critico: 0.38, zona: 'testa', rollio: 0.13 },
  volante: { nome: 'Calcio volante', dove: 'piede', dur: 0.8, impatto: 0.22, danno: 3.2, portata: 0.9, spinta: 0, stende: 1, vola: 11.5, su: 3.4, critico: 1, zona: 'busto', rollio: 0.05 },
  ginocchiata: { nome: 'Ginocchiata', dove: 'piede', dur: 0.42, impatto: 0.45, danno: 1.8, portata: 0, spinta: 0, stende: 0, vola: 0, su: 0, critico: 0.25, zona: 'busto', rollio: 0.02 },
  pestone: { nome: 'Pestone', dove: 'piede', dur: 0.5, impatto: 0.5, danno: 2, portata: 0.3, spinta: 0, stende: 0, vola: 0, su: 0, critico: 0.3, rollio: 0 },
};
export interface Combo { nome: string; colpi: IdColpo[] }
/** L'ultimo colpo di ogni combinazione fa molto più male. */
export const COMBO: Record<string, Combo> = {
  PPPP: { nome: 'Uno, due, gancio, montante', colpi: ['jab', 'diretto', 'ganciosx', 'montante'] },
  PPC: { nome: 'Uno, due, calcio girato', colpi: ['jab', 'diretto', 'girato'] },
  PPPC: { nome: 'Tris e sfondata', colpi: ['jab', 'diretto', 'ganciosx', 'frontale'] },
  PCP: { nome: 'Rissa da bar', colpi: ['jab', 'basso', 'montante'] },
  PCC: { nome: 'Spazza e gira', colpi: ['jab', 'basso', 'girato'] },
  CC: { nome: 'Doppio calcio', colpi: ['frontale', 'girato'] },
  CPP: { nome: 'Calcio, gancio, montante', colpi: ['frontale', 'ganciodx', 'montante'] },
  CPC: { nome: 'Sandwich', colpi: ['frontale', 'ganciodx', 'girato'] },
};
/** Quelle che si imparano crescendo: allungano una combinazione che c'è già. */
export const COMBO_NUOVE: Record<string, Combo> = {
  CCP: { nome: 'Tritacarne', colpi: ['frontale', 'girato', 'montante'] },
  PPCC: { nome: 'Ghigliottina', colpi: ['jab', 'diretto', 'girato', 'volante'] },
  PPPPC: { nome: 'Demolizione', colpi: ['jab', 'diretto', 'ganciosx', 'montante', 'frontale'] },
};
export interface Passo { id: IdColpo; storia: string; chiude: Combo | null }
/** Dato quello che si è già tirato, che colpo esce premendo un tasto. */
export function prossimo(storia: string, tasto: Tasto, giu = false, sai: readonly string[] = []): Passo {
  const T: Record<string, Combo> = { ...COMBO }; for (const k of sai) if (COMBO_NUOVE[k]) T[k] = COMBO_NUOVE[k];
  let s = storia + tasto; if (!Object.keys(T).some((k) => k.startsWith(s))) s = tasto;
  const chiude = T[s] ?? null, ch = chiude ?? T[Object.keys(T).find((k) => k.startsWith(s))!], continua = Object.keys(T).some((k) => k !== s && k.startsWith(s)); let id = ch.colpi[s.length - 1];
  if (id === 'frontale' && giu) id = 'basso';
  return { id, storia: chiude && !continua ? '' : s, chiude };
}
/** Secondi per tirare il colpo dopo, prima che la combinazione si perda. */
export const LEGA = 0.75;
export const MOLT_COMBO = 1.6, MOLT_CRITICO = 1.8;
