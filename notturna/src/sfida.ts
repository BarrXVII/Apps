/** La sfida a un amico: pista, tempo e giro stanno tutti nel link, senza server. Quello che arriva da fuori si controlla pezzo per pezzo. */
import { AUTO } from './dati'; import { Fantasma, type Giro } from './fantasma'; import { MAPPE } from './mappe/indice';
export const SITO = 'https://barrxvii.github.io/Apps/notturna/';
export interface Sfida { nome: string; luogo: string; strade: number[]; contrario: boolean; giro: Giro }
export const pulito = (s: unknown) => String(s ?? '').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const crea = (s: Sfida) => `${SITO}#sfida=${encodeURIComponent([1, pulito(s.nome), s.luogo, s.strade.join('.'), s.contrario ? 1 : 0, Math.round(s.giro.t * 100), s.giro.auto, s.giro.colore.slice(1), s.giro.d].join('~'))}`;
export function leggi(hash: string): Sfida | null {
  const m = /^#sfida=(.+)$/.exec(hash); if (!m || m[1].length > 9000) return null; let p: string[]; try { p = decodeURIComponent(m[1]).split('~'); } catch { return null; } if (p.length !== 9 || p[0] !== '1') return null;
  const [, nome, luogo, vie, verso, t, auto, colore, d] = p, strade = vie ? vie.split('.').map(Number) : [], sec = Number(t) / 100;
  if ((luogo !== 'citta' && !Object.hasOwn(MAPPE, luogo)) || (luogo !== 'citta' && !strade.length) || strade.length > 80 || strade.some((n) => !Number.isInteger(n) || n < 0 || n > 9999) || !(sec > 5 && sec < 600) || !AUTO.some((a) => a.id === auto) || !/^[0-9a-f]{6}$/i.test(colore) || !Fantasma.leggi(d)) return null;
  return { nome: pulito(nome) || 'Un amico', luogo, strade, contrario: verso === '1', giro: { t: sec, d, auto, colore: `#${colore}` } };
}
