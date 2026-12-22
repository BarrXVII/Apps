/**
 * Icone pixel 12×12 dei compagni (al posto delle emoji degli animali). Ogni forma è una griglia:
 * k contorno, a pelo, b scuro, c chiaro, e occhio, w bianco, f colore del potere, punto trasparente.
 * La tavolozza viene dalla specie (e cambia nella forma evoluta).
 */
import { PET_BY_ID, type PetSpecies } from '../game/pets';

type Shape = 'felino' | 'canino' | 'cinghiale' | 'roditore' | 'corvo' | 'gufo' | 'drago' | 'ragno' | 'scorpione' | 'fungo' | 'verme' | 'pietra' | 'troll' | 'teschio' | 'automa';

const SHAPES: Record<Shape, string[]> = {
  felino: [
    '.k........k.',
    'kak......kak',
    'kafk....kfak',
    'kaaakkkkaaak',
    'kabaaaaaabak',
    'kaeeaaaaeeak',
    'kaewaaaaewak',
    'kaaaakkaaaak',
    'kcccaaaaccck',
    '.kccckkccck.',
    '..kkcccckk..',
    '....kkkk....',
  ],
  canino: [
    '.k........k.',
    'kbk......kbk',
    'kaak....kaak',
    'kaaakkkkaaak',
    'kaaaaaaaaaak',
    'kaewaaaaweak',
    'kaaaaccaaaak',
    '.kaaccccaak.',
    '..kaccccak..',
    '..kcckkcck..',
    '...kcccck...',
    '....kkkk....',
  ],
  teschio: [
    '.k........k.',
    'kwk......kwk',
    'kwwk....kwwk',
    'kwwwkkkkwwwk',
    'kwwwwwwwwwwk',
    'kwkfkwwkfkwk',
    'kwkkkwwkkkwk',
    '.kwwwbbwwwk.',
    '..kwwwwwwk..',
    '..kwbwbwbk..',
    '...kwwwwk...',
    '....kkkk....',
  ],
  cinghiale: [
    '............',
    '.kk......kk.',
    'kbbk....kbbk',
    '.kaakkkkaak.',
    'kaaaaaaaaaak',
    'kaekaaaakeak',
    'kaaaaaaaaaak',
    'kwakccccakwk',
    'kwkcbccbckwk',
    '.kkccccccck.',
    '..kkkkkkkk..',
    '............',
  ],
  roditore: [
    '....f.f.f...',
    '.kk.fffff.kk',
    'kcck.kkk.kck',
    'kcckaaaakcck',
    '.kkaaaaaakk.',
    '.kaeeaaeeak.',
    '.kaewaaweak.',
    '..kaaaaaak..',
    '..kaacbaak..',
    '...kacbak...',
    '....kwwk....',
    '.....kk.....',
  ],
  corvo: [
    '....kkkk....',
    '...kaaaak...',
    '..kaaaaaak..',
    '.kaaewaaaak.',
    '.kaaeeaaaak.',
    'kkkkaaaaaak.',
    'kffkaaaaaak.',
    '.kkkbaaaaak.',
    '...kbbaaak..',
    '...kbbbbak..',
    '....kkkkk...',
    '............',
  ],
  gufo: [
    '.k........k.',
    'kbk......kbk',
    'kaakkkkkkaak',
    'kaccaaaaccak',
    'kceecaaceeck',
    'kcewcffcewck',
    'kaccakkaccak',
    '.kaaacfaaak.',
    '.kaacbbcaak.',
    '..kabccbak..',
    '...kkaakk...',
    '.....kk.....',
  ],
  drago: [
    'kw........wk',
    '.kw......wk.',
    '..kkkkkkkk..',
    '.kaaaaaaaak.',
    'kaaeeaaeeaak',
    'kaaewaaweaak',
    'kaaaaaaaaaak',
    'kabaccccabak',
    '.kaccbbccak.',
    '.kcfcccfcck.',
    '..kkcccckk..',
    '....kkkk....',
  ],
  ragno: [
    'k..........k',
    '.k..kkkk..k.',
    '..kkaaaakk..',
    'kkkaaccaakkk',
    '...kaccak...',
    'kkkkaaaakkkk',
    '..kbeeeebk..',
    'kkkbewwebkkk',
    '...kbbbbk...',
    '..k.kffk.k..',
    '.k...kk...k.',
    'k..........k',
  ],
  scorpione: [
    '.....kkk....',
    '....kfffk...',
    '.....kkak...',
    'kk....kak.kk',
    'kak..kak.kak',
    '.kak.kak.ak.',
    '..kakaaaak..',
    '...kaeaeak..',
    '..kkaaaaakk.',
    '.k.kbbbbk.k.',
    'k..kaaaak..k',
    '....kkkk....',
  ],
  fungo: [
    '...kkkkkk...',
    '..kawaaawak.',
    '.kaaaawaaaak',
    'kawaaaaaaawk',
    'kaaawaaawaak',
    'kkkkkkkkkkkk',
    '..kcccccck..',
    '..kcecceck..',
    '..kcccccck..',
    '..kccbbcck..',
    '..kkcccckk..',
    '...kk..kk...',
  ],
  verme: [
    '....kkkk....',
    '...kaaaak...',
    '..kaeaaeak..',
    '..kawaawak..',
    '..kkbbbbkk..',
    '..kkwwwwkk..',
    '..kkbbbbkk..',
    '...kaaaak...',
    '...kffffk...',
    '..kaaaaaak..',
    '..kffffffk..',
    '...kkkkkk...',
  ],
  automa: [
    '...kk..kk...',
    '..kcakkack..',
    '...kakkak...',
    '..kkkaakkk..',
    '.kbccccccbk.',
    'kaaaaaaaaaak',
    'kakeekkeekak',
    'kakewkkewkak',
    'kaaaaaaaaaak',
    'kbakbkkbkabk',
    '.kbaffffabk.',
    '..kkkkkkkk..',
  ],
  pietra: [
    '..kk.ff.kk..',
    '.kbbkffkbbk.',
    'kbaakkkkaabk',
    'kaaaaaaaaaak',
    'kaeeaaaaeeak',
    'kaeeaaaaeeak',
    'kaaaabbaaaak',
    'kbaaaaaaaabk',
    'kbbakffkabbk',
    '.kbbkffkbbk.',
    '..kkbbbbkk..',
    '....kkkk....',
  ],
  troll: [
    '............',
    'kk...kk...kk',
    'kak.kbbk.kak',
    '.kakaaaakak.',
    '..kaaaaaak..',
    '.kaeeaaeeak.',
    '.kaewaaweak.',
    '.kaaabbaaak.',
    '.kwaccccawk.',
    '.kwkcbbckwk.',
    '..kkcccckk..',
    '....kkkk....',
  ],
};

const SHAPE_OF: Record<PetSpecies, Shape> = {
  lupo: 'canino', corvo: 'corvo', gatto: 'felino', cinghiale: 'cinghiale', gufo: 'gufo', draghetto: 'drago', ares: 'felino',
  ratto: 'roditore', ossa: 'teschio', ragnetta: 'ragno', scorpione: 'scorpione', wyrm: 'drago', fungo: 'fungo', golem: 'pietra', troll: 'troll', quarzo: 'pietra', verme: 'verme', chiavetta: 'automa',
};

/** colori dell'icona: [pelo, scuro, chiaro, occhio] (forma base) e quelli della forma evoluta */
const PAL: Record<PetSpecies, [string, string, string, string]> = {
  lupo: ['#8f98a3', '#4e5560', '#d8dde2', '#e0b040'],
  corvo: ['#34343e', '#16161c', '#5a5a68', '#fff6e0'],
  gatto: ['#9a7650', '#4a3424', '#e8d6b8', '#8cd04a'],
  cinghiale: ['#6e4c34', '#3a2618', '#9a7a5c', '#1a0e08'],
  gufo: ['#9a7448', '#5a4028', '#e8d8b0', '#ffb81c'],
  draghetto: ['#b8402a', '#6a1e14', '#f0a050', '#ffd23f'],
  ares: ['#ff8c1a', '#d65a10', '#fff0d4', '#5ad8ff'],
  ratto: ['#c8ccd6', '#8a8e9c', '#f4f0ea', '#ff4a6a'],
  ossa: ['#e8e2d2', '#8a8070', '#cfc6b0', '#b48cff'],
  ragnetta: ['#4ad0c0', '#1e6a64', '#bff6ff', '#ff5aa8'],
  scorpione: ['#3aa86a', '#1e5a3a', '#9ae8b0', '#ffd23f'],
  wyrm: ['#b89cff', '#6a4ab0', '#f0e8ff', '#5ae8ff'],
  fungo: ['#e04a3a', '#c8a878', '#fff0d8', '#1a1010'],
  golem: ['#8a8a94', '#4a4a54', '#6a6a74', '#4dffa0'],
  troll: ['#4a8aa0', '#2a5a6a', '#8ac0c8', '#ffd23f'],
  quarzo: ['#9a8a9a', '#6a5a6a', '#c8b8c8', '#ff7ad8'],
  verme: ['#c8a0e0', '#e0b040', '#f0dcff', '#2a1030'],
  chiavetta: ['#e0966a', '#8a4a2c', '#f8c8a0', '#8fe8ff'],
};
const PAL_EVO: Partial<Record<PetSpecies, [string, string, string, string]>> = {
  lupo: ['#c8d4e0', '#5a7090', '#f4f8ff', '#7ae8ff'],
  corvo: ['#1e1e2a', '#c9902a', '#3a3a4a', '#ffd23f'],
  gatto: ['#3e3050', '#1a1424', '#9a88b8', '#d08cff'],
  cinghiale: ['#4a2e22', '#1e120c', '#8a5a3a', '#ff8a3c'],
  gufo: ['#c8d0e8', '#6a78a8', '#f4f6ff', '#9fe7ff'],
  draghetto: ['#d8502a', '#5a120c', '#ffc060', '#fff0a0'],
  ares: ['#ff9a2a', '#c84a10', '#fff6e0', '#9ff0ff'],
  ratto: ['#eef0f6', '#c9902a', '#ffffff', '#ffd23f'],
  ossa: ['#f6f0e2', '#4a2a6a', '#d8cdb4', '#d8b8ff'],
  ragnetta: ['#d8f4f0', '#2a8a80', '#ffffff', '#7afff0'],
  scorpione: ['#1e7a4a', '#0e3a22', '#6ad89a', '#d8ff5a'],
  wyrm: ['#d0b8ff', '#7a5ae0', '#ffffff', '#9ff0ff'],
  fungo: ['#b0283a', '#c8a878', '#fff4dc', '#1a1010'],
  golem: ['#5e6a6c', '#2e3638', '#4a5456', '#7dffc0'],
  troll: ['#2e7a6a', '#1a4a40', '#7ac0a8', '#e8ff7a'],
  quarzo: ['#e8d8f0', '#a07ab8', '#ffffff', '#ff7ad8'],
  verme: ['#a878d0', '#ffd23f', '#f0dcff', '#ffe07a'],
  chiavetta: ['#d8dce8', '#b8803c', '#ffffff', '#5ad8ff'],
};

const cache = new Map<string, string>();

/** L'icona del compagno come immagine SVG nitida (data URI). */
export function petIconUrl(sp: PetSpecies, evo = false): string {
  const key = `${sp}|${evo ? 1 : 0}`;
  let u = cache.get(key);
  if (u) return u;
  const [a, b, c, e] = (evo && PAL_EVO[sp]) || PAL[sp];
  const col: Record<string, string> = { k: '#1a1010', a, b, c, e, w: '#fffbea', f: PET_BY_ID[sp].fxColor };
  let rects = '';
  SHAPES[SHAPE_OF[sp]].forEach((row, y) => {
    const r = row.padEnd(12, '.').slice(0, 12);
    for (let x = 0; x < 12; x++) {
      const cc = col[r[x]];
      if (cc) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${cc}"/>`;
    }
  });
  u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges">${rects}</svg>`)}`;
  cache.set(key, u);
  return u;
}

/** Le griglie usate (per i test: tutte 12×12, solo lettere della tavolozza). */
export const PET_ICON_SHAPES = SHAPES;
