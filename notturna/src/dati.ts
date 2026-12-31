/** Le auto e i rivali. Le potenze sono in m/s² e m/s. */
export interface Scheda { id: string; nome: string; detta: string; vmax: number; spinta: number; tenuta: number; deriva: number; /** Quanto dura il NOS. */ nos?: number; colori: string[] }
export const AUTO: Scheda[] = [
  { id: 'goblin', nome: 'Folletto V12', detta: 'La più equilibrata. Perdona gli errori.', vmax: 64, spinta: 15, tenuta: 27, deriva: 1, colori: ['#0c6b3a', '#a30d12', '#c9cdd2', '#101114', '#c25a06'] },
  { id: 'saba', nome: 'Saba 95', detta: 'Scatta come una fionda, ma in cima cede.', vmax: 61.5, spinta: 18, tenuta: 28, deriva: 1.05, colori: ['#d08a00', '#5a0c8c', '#0b3f9e', '#d6d8da', '#0f1012'] },
  { id: 'azura', nome: 'Azzurra GT', detta: 'Lunga e veloce: vola sul rettilineo.', vmax: 66.5, spinta: 13.5, tenuta: 25.5, deriva: 0.95, colori: ['#5e0710', '#0a2a52', '#8d949b', '#14251c', '#b79b63'] },
  { id: 'tokii', nome: 'Abisso GT7', detta: 'Nata per derapare: carica il turbo prima.', vmax: 63.5, spinta: 14.5, tenuta: 26, deriva: 1.3, colori: ['#d9dcdf', '#0a5fb4', '#b0145a', '#15171a', '#6fae0c'] },
];
export const RIVALI = [
  { nome: 'Nerone', auto: 'tokii', colore: '#101216', bravura: 1 },
  { nome: 'La Vipera', auto: 'saba', colore: '#4e0a86', bravura: 0.985 },
  { nome: 'Sforza', auto: 'azura', colore: '#6a0a12', bravura: 0.968 },
  { nome: 'Mezzaluna', auto: 'goblin', colore: '#c3c7cc', bravura: 0.95 },
  { nome: 'Ruggine', auto: 'saba', colore: '#b8590a', bravura: 0.93 },
];
export const GIRI = 3, DT = 1 / 120;
