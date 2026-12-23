/**
 * Come si prepara ogni abilità: la posa dell'eroe mentre si carica,
 * quanto dura la carica e il colore della luce che raccoglie.
 * L'effetto vero parte solo alla fine della carica (vedi World.releaseCast).
 */
import { TECH_DEF_BY_ID } from './uniques';

export type CastPose =
  /** solleva qualcosa sopra la testa, salta e lo sbatte a terra */
  | 'schianto'
  /** tende l'arco o tira indietro il braccio, poi scocca */
  | 'tiro'
  /** braccia al cielo, la magia sale dal suolo */
  | 'invoca'
  /** si accuccia come una molla, poi scatta */
  | 'scatto'
  /** gonfia il petto all'indietro e soffia */
  | 'soffio'
  /** si piega e urla verso il cielo */
  | 'ruggito'
  /** fa girare il braccio e lancia in avanti */
  | 'lancio'
  /** si chiude dietro lo scudo e si pianta */
  | 'guardia'
  /** si attorciglia su sé stesso e si scatena */
  | 'turbine';

export interface CastDef {
  pose: CastPose;
  /** durata della carica in secondi */
  t: number;
  color: string;
}

const S = 0.6;
const U = 1.0;

export const CAST: Record<string, CastDef> = {
  // abilità degli eroi
  incudine: { pose: 'schianto', t: 0.8, color: '#ff9a3c' },
  raffica: { pose: 'tiro', t: 0.55, color: '#d9f99d' },
  carica: { pose: 'scatto', t: 0.45, color: '#9fc7ff' },
  pozione: { pose: 'invoca', t: 0.5, color: '#7dff9a' },
  ombra: { pose: 'scatto', t: 0.4, color: '#8b7cff' },
  tornado: { pose: 'lancio', t: 0.55, color: '#bde0fe' },
  razzo: { pose: 'tiro', t: 0.6, color: '#ff8a3d' },
  lupo: { pose: 'ruggito', t: 0.55, color: '#cfd8e3' },
  torretta: { pose: 'lancio', t: 0.5, color: '#ffb703' },
  benedizione: { pose: 'invoca', t: 0.55, color: '#ffe28a' },
  squarcio: { pose: 'scatto', t: 0.45, color: '#ff3355' },
  'lancia-gelo': { pose: 'lancio', t: 0.55, color: '#bde0fe' },
  lampo: { pose: 'invoca', t: 0.5, color: '#ffe066' },
  padella: { pose: 'lancio', t: 0.5, color: '#ff7b00' },
  risveglio: { pose: 'invoca', t: S, color: '#b6ff9e' },
  stella: { pose: 'invoca', t: S, color: '#c8b6ff' },
  soffio: { pose: 'soffio', t: 0.55, color: '#ff7b00' },
  // tecniche del Grimorio
  vortice: { pose: 'turbine', t: 0.45, color: '#cfd8e3' },
  balzo: { pose: 'scatto', t: 0.45, color: '#ffd8a0' },
  nova: { pose: 'invoca', t: 0.55, color: '#bde0fe' },
  grandine: { pose: 'tiro', t: 0.55, color: '#e8e2d0' },
  catena: { pose: 'invoca', t: 0.5, color: '#ffe066' },
  sanguisuga: { pose: 'ruggito', t: 0.5, color: '#ff3355' },
  baluardo: { pose: 'guardia', t: 0.5, color: '#cfe3ff' },
  miasma: { pose: 'lancio', t: 0.5, color: '#7fd34e' },
  'dardo-spettrale': { pose: 'invoca', t: 0.5, color: '#c8b6ff' },
  grido: { pose: 'ruggito', t: S, color: '#ff8a3d' },
  meteora: { pose: 'invoca', t: 0.7, color: '#ff6a00' },
  'passo-spettrale': { pose: 'scatto', t: 0.4, color: '#9fe7ff' },
  // tecniche dei mercanti erranti
  'corona-lame': { pose: 'turbine', t: 0.7, color: '#9fffb0' },
  'abbraccio-palude': { pose: 'invoca', t: 0.75, color: '#7fd34e' },
  mietitura: { pose: 'ruggito', t: 0.75, color: '#b98cff' },
  'sentiero-lava': { pose: 'schianto', t: 0.8, color: '#ff5a1a' },
  // supreme
  forgia: { pose: 'schianto', t: U, color: '#ff6a00' },
  pioggia: { pose: 'tiro', t: U, color: '#d9f99d' },
  muro: { pose: 'guardia', t: U, color: '#9fc7ff' },
  giardino: { pose: 'invoca', t: U, color: '#7dff9a' },
  lame: { pose: 'turbine', t: 0.8, color: '#cfd8e3' },
  tempesta: { pose: 'invoca', t: U, color: '#9ad1ff' },
  terremoto: { pose: 'schianto', t: U, color: '#c2a878' },
  branco: { pose: 'ruggito', t: U, color: '#cfd8e3' },
  bomba: { pose: 'lancio', t: U, color: '#ffb703' },
  luce: { pose: 'invoca', t: U, color: '#fff1a8' },
  sete: { pose: 'ruggito', t: U, color: '#ff3355' },
  inverno: { pose: 'invoca', t: U, color: '#bde0fe' },
  'mille-fulmini': { pose: 'invoca', t: U, color: '#ffe066' },
  banchetto: { pose: 'invoca', t: U, color: '#ffd166' },
  esercito: { pose: 'invoca', t: U, color: '#b6ff9e' },
  supernova: { pose: 'invoca', t: 1.2, color: '#f72585' },
  'forma-drago': { pose: 'ruggito', t: U, color: '#ff7b00' },
};

export function castOf(id: string, ult = false): CastDef {
  const u = TECH_DEF_BY_ID[id];
  if (u) return { pose: u.pose, t: u.charge, color: u.color };
  return CAST[id] ?? { pose: 'invoca', t: ult ? U : 0.5, color: '#ffffff' };
}
