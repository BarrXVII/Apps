/** I modi di correre. */
export type Modo = 'gara' | 'eliminazione' | 'derapate' | 'fuga' | 'fantasma';
export const MODI: { id: Modo; nome: string; detta: string }[] = [
  { id: 'gara', nome: 'Gara', detta: 'Sei auto, vince chi arriva primo.' },
  { id: 'eliminazione', nome: 'Eliminazione', detta: 'Ogni venti secondi esce l’ultimo.' },
  { id: 'derapate', nome: 'Derapate', detta: 'Da solo: contano i punti, i muretti li bruciano.' },
  { id: 'fuga', nome: 'Fuga', detta: 'La polizia ti insegue. Resisti senza farti chiudere.' },
  { id: 'fantasma', nome: 'Fantasma', detta: 'Contro il tuo giro migliore.' },
];
export const nomeModo = (m: Modo) => MODI.find((x) => x.id === m)!.nome;
/** Quali modi contano i giri. */ export const aGiri = (m: Modo) => m === 'gara' || m === 'derapate' || m === 'fantasma';
/** Punti di derapata per chilometro: oro, argento, bronzo. */ export const MEDAGLIE = [2600, 1700, 900];
export const PRIMA_USCITA = 28, USCITA = 20, FUGA = 70;
/** Un valore per ogni difficoltà (0 facile, 1 normale, 2 duro), anche a metà strada. */
export const secondo = (l: number, v: number[]) => { const i = Math.min(v.length - 2, Math.max(0, Math.floor(l))); return v[i] + (v[i + 1] - v[i]) * (l - i); };
