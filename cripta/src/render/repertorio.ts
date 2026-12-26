// Le mosse dei mostri e dei boss, scritte come due pose: `c` è la carica (nel verso opposto al colpo),
// `s` è il contatto. belve.ts le recita in cinque tempi e le fa cadere sull'istante del colpo vero.
// Le idee di molte mosse (artigliata, pestone, schianto a terra, affondo, soffio) vengono da pixelfx,
// Copyright (c) 2026 Patch / Hugo Duprez, MIT, riscritte per i modelli del gioco.
import type { UniqueStyle } from '../game/uniques';
import type { TipoTaglio } from './fendente';

/** quanto una parte si sposta dalla posa di riposo; quello che manca resta fermo */
export interface Posa {
  /** busto: avanti (+), torsione (+ porta indietro la spalla destra, quella dell'arma), fianco */
  lean?: number;
  twist?: number;
  roll?: number;
  /** passo avanti (+) o indietro, di lato, in su */
  push?: number;
  side?: number;
  hop?: number;
  /** allungato (+) o schiacciato (-), a volume costante */
  sq?: number;
  headX?: number;
  headY?: number;
  headZ?: number;
  jaw?: number;
  /** braccia: x negativo = davanti e poi in alto; z positivo = in fuori */
  aLx?: number;
  aLz?: number;
  aRx?: number;
  aRz?: number;
  legL?: number;
  legR?: number;
  /** zampe davanti e dietro */
  avanti?: number;
  dietro?: number;
  ali?: number;
  /** coda e mantello: su e di lato */
  codaX?: number;
  codaZ?: number;
}

/** i segni che il fendente a strati non ha: denti che si chiudono e schizzi */
export type Segno = 'zanne' | 'schizzo';
export type Scia = 'polvere' | 'fiato' | 'ombra' | 'spore' | 'brace' | 'gelo';

export interface MossaBestia {
  c: Posa;
  s: Posa;
  /** durata dello scatto prima del contatto, del fermo e del recupero */
  d?: number;
  fermo?: number;
  rec?: number;
  /** altezza dell'arco durante lo scatto (balzi) */
  arco?: number;
  /** giri completi su sé stesso durante lo scatto */
  giro?: number;
  /** pennellata della lama o degli artigli (fendente.ts), col suo verso */
  taglio?: TipoTaglio;
  senso?: 1 | -1;
  segno?: Segno;
  stile?: UniqueStyle;
  colore?: string;
  /** il contatto è a terra davanti (crepe, sassi) e non sul bersaglio */
  terra?: boolean;
  scia?: Scia;
}
type Resto = Omit<MossaBestia, 'c' | 's'>;
const M = (c: Posa, s: Posa, o: Resto = {}): MossaBestia => ({ c, s, ...o });

/** Colpi base, due o tre per forma, a giro. */
export const BASE: Record<string, MossaBestia[]> = {
  // ── piccoli e veloci ──
  topo: [
    M({ lean: 0.1, push: -0.24, sq: -0.28, headZ: -0.05, codaX: 0.5, avanti: -0.4, dietro: 0.4 }, { push: 0.62, sq: 0.2, jaw: 1, headZ: 0.08, avanti: -0.9, dietro: 0.8, codaX: -0.3 }, { d: 0.08, arco: 0.16, fermo: 0.05, rec: 0.2, segno: 'zanne' }),
    M({ lean: -0.8, push: -0.1, hop: 0.06, avanti: -1.3, headX: 0.4 }, { lean: 0.22, push: 0.45, avanti: 0.7, headX: -0.1, jaw: 0.6 }, { d: 0.09, fermo: 0.05, rec: 0.22, taglio: 'artigli' }),
  ],
  lupo: [
    // balzo alla gola
    M({ lean: -0.12, push: -0.32, sq: -0.26, headX: 0.35, headZ: -0.06, jaw: 0.2, avanti: -0.5, dietro: 0.55, codaX: 0.4 }, { lean: -0.05, push: 0.85, sq: 0.16, headX: -0.15, headZ: 0.1, jaw: 1, avanti: -1.1, dietro: 0.9, codaX: -0.4 }, { d: 0.15, arco: 0.42, segno: 'zanne', scia: 'polvere' }),
    M({ lean: -0.75, push: -0.12, avanti: -1.5, headX: 0.3, dietro: 0.5 }, { lean: 0.2, push: 0.5, avanti: 0.6, sq: -0.1, jaw: 0.6 }, { d: 0.11, taglio: 'artigli' }),
    // azzanna di lato e strattona
    M({ lean: 0.08, twist: 0.55, push: -0.15, sq: -0.14, headY: 0.6, jaw: 0.5, dietro: 0.3 }, { twist: -0.5, push: 0.5, headY: -0.7, roll: 0.22, jaw: 1, headZ: 0.1, avanti: -0.5 }, { d: 0.1, fermo: 0.06, segno: 'zanne', colore: '#e8f0ff' }),
  ],
  goblin: [
    // il piccone gira sopra la testa e si pianta
    M({ lean: -0.32, twist: 0.35, push: -0.14, aRx: -2.9, aRz: 0.2, aLx: -0.7, aLz: 0.5, legL: -0.4, legR: 0.3, sq: 0.08 }, { lean: 0.55, twist: -0.3, push: 0.35, aRx: -0.5, aLx: 0.6, legL: 0.5, legR: -0.6, sq: -0.14 }, { d: 0.09, taglio: 'verticale', stile: 'roccia' }),
    M({ twist: 0.95, lean: 0.1, aRx: -1.3, aRz: 1.3, aLx: -0.8, sq: -0.14, push: -0.1 }, { twist: -0.9, lean: 0.25, aRx: -1.4, aRz: -0.6, aLx: 0.5, push: 0.4, legR: -0.6, legL: 0.4 }, { d: 0.1, taglio: 'taglio' }),
  ],
  ghoul: [
    M({ lean: 0.35, twist: 0.6, push: -0.2, sq: -0.22, aRx: 0.7, aRz: 0.9, aLx: -0.9, headX: -0.4, jaw: 0.6 }, { lean: 0.35, twist: -0.7, push: 0.62, aRx: -1.8, aRz: -0.5, aLx: 0.7, headX: -0.3, jaw: 1, legL: 0.6, legR: -0.7 }, { d: 0.08, fermo: 0.05, taglio: 'artigli', colore: '#d8ffb0' }),
    M({ lean: 0.35, twist: -0.6, push: -0.2, sq: -0.22, aLx: 0.7, aLz: 0.9, aRx: -0.9, headX: -0.4, jaw: 0.6 }, { lean: 0.35, twist: 0.7, push: 0.62, aLx: -1.8, aLz: -0.5, aRx: 0.7, headX: -0.3, jaw: 1, legR: 0.6, legL: -0.7 }, { d: 0.08, fermo: 0.05, taglio: 'artigli', senso: 1, colore: '#d8ffb0' }),
    M({ lean: 0.5, push: -0.25, sq: -0.32, aRx: 0.9, aLx: 0.9, jaw: 0.4 }, { lean: 0.15, push: 0.8, aRx: -1.9, aLx: -1.9, aLz: 0.3, aRz: 0.3, jaw: 1, legL: 0.9, legR: 0.7 }, { d: 0.15, arco: 0.45, segno: 'zanne', colore: '#d8ffb0', scia: 'polvere' }),
  ],
  // ── chi vola: sale, si ferma, picchia ──
  pipistrello: [
    M({ hop: 0.45, push: -0.35, lean: -0.5, ali: 0.9, headX: 0.5 }, { hop: -0.4, push: 0.75, lean: 0.85, ali: -0.7, jaw: 1, sq: 0.12 }, { d: 0.12, fermo: 0.04, rec: 0.24, segno: 'zanne', colore: '#ff8a9a' }),
    M({ side: 0.35, roll: -0.7, push: -0.15, ali: 0.6 }, { side: -0.25, roll: 0.7, push: 0.6, ali: -0.3, jaw: 0.8, hop: -0.25 }, { d: 0.12, fermo: 0.04, rec: 0.22, giro: 1, taglio: 'taglio', colore: '#ff8aa8' }),
  ],
  avvoltoio: [
    M({ hop: 0.65, push: -0.4, lean: -0.7, ali: 1, headX: 0.6 }, { hop: -0.45, push: 0.7, lean: -0.45, ali: 0.5, jaw: 0.8 }, { d: 0.15, fermo: 0.06, rec: 0.3, taglio: 'artigli', colore: '#ffe0b0', scia: 'polvere' }),
    M({ lean: -0.3, headZ: -0.12, headX: -0.5, push: -0.2, ali: 0.5 }, { lean: 0.6, headZ: 0.22, headX: 0.5, push: 0.55, hop: -0.25, ali: 0.2, jaw: 1 }, { d: 0.08, taglio: 'affondo' }),
  ],
  falena: [
    M({ hop: 0.25, push: -0.3, ali: 1.1, lean: -0.4, sq: -0.1 }, { push: 0.45, ali: -1.1, lean: 0.45, hop: -0.15 }, { d: 0.12, segno: 'schizzo', stile: 'natura', colore: '#d8ff8a', scia: 'spore' }),
    M({ hop: 0.4, twist: -0.6, push: -0.2, ali: 0.7 }, { hop: -0.3, push: 0.65, lean: 0.7, ali: -0.4, jaw: 1 }, { d: 0.13, giro: 1, taglio: 'affondo', colore: '#d8ff8a', scia: 'spore' }),
  ],
  diavoletto: [
    M({ hop: 0.3, push: -0.35, lean: -0.5, ali: 0.8, sq: -0.15 }, { hop: -0.3, push: 0.7, lean: 0.4, ali: -0.6, jaw: 1 }, { d: 0.13, arco: 0.2, taglio: 'artigli', stile: 'fuoco', colore: '#ffa03a', scia: 'brace' }),
    // gonfia il petto e sputa una vampata
    M({ sq: 0.12, lean: -0.55, headX: -0.5, push: -0.2, ali: 0.6, jaw: 0.2 }, { lean: 0.5, headX: 0.2, push: 0.35, hop: -0.2, jaw: 1, ali: -0.4, sq: -0.1 }, { d: 0.08, fermo: 0.12, segno: 'schizzo', stile: 'fuoco', colore: '#ff9a2a', scia: 'brace' }),
  ],
  fantasma: [
    // si raccoglie e ti attraversa
    M({ push: -0.4, lean: -0.35, sq: 0.18, aLx: -2.6, aRx: -2.6, aLz: 0.5, aRz: 0.5, headX: -0.3 }, { push: 1.0, lean: 0.75, sq: 0.1, aLx: -1.5, aRx: -1.5, jaw: 1, codaX: 0.8 }, { d: 0.14, fermo: 0.05, rec: 0.4, segno: 'schizzo', stile: 'spettro' }),
    M({ twist: 0.9, push: -0.2, hop: 0.2, aRx: -2.4, aRz: 0.9, aLx: -0.5 }, { twist: -0.9, push: 0.55, hop: -0.1, aRx: -1.1, aRz: -0.6, aLx: 0.5, jaw: 0.9 }, { d: 0.11, taglio: 'artigli', colore: '#a8dcff' }),
  ],
  // ── molli ──
  melma: [
    // si schiaccia, salta e ricade di peso
    M({ sq: -0.42, push: -0.1 }, { sq: -0.34, push: 0.75 }, { d: 0.17, arco: 0.85, fermo: 0.08, rec: 0.42, segno: 'schizzo', terra: true, stile: 'veleno' }),
    M({ sq: -0.25, push: -0.3, lean: -0.35 }, { sq: 0.3, push: 0.5, lean: 0.6 }, { d: 0.1, fermo: 0.06, rec: 0.4, segno: 'schizzo' }),
  ],
  fungo: [
    // testata col cappello e nuvola di spore
    M({ lean: -0.5, push: -0.2, sq: 0.1 }, { lean: 0.85, push: 0.5, sq: -0.18 }, { d: 0.1, fermo: 0.1, segno: 'schizzo', stile: 'veleno', scia: 'spore' }),
    M({ sq: -0.38, lean: 0.08 }, { sq: 0.3, push: 0.25, hop: 0.08 }, { d: 0.08, fermo: 0.12, rec: 0.4, segno: 'schizzo', stile: 'natura', colore: '#a8ffc8', scia: 'spore' }),
  ],
  verme: [
    M({ lean: -0.6, sq: 0.14, headX: -0.3, jaw: 0.6 }, { lean: 1.05, push: 0.3, headX: 0.3, jaw: 1 }, { d: 0.12, fermo: 0.1, segno: 'zanne', scia: 'polvere' }),
    // frustata di lato con tutto il corpo
    M({ roll: 0.6, twist: 0.5, sq: -0.12, jaw: 0.2 }, { roll: -0.7, twist: -0.5, lean: 0.4, push: 0.4, jaw: 1 }, { d: 0.12, taglio: 'taglio', stile: 'sabbia', colore: '#ffb878' }),
  ],
  // ── otto zampe ──
  ragno: [
    // si impenna e pianta le zampe davanti
    M({ lean: -0.7, push: -0.25, hop: 0.08, avanti: -1.0, jaw: 0.5 }, { lean: 0.22, push: 0.55, avanti: 0.55, jaw: 1 }, { d: 0.09, taglio: 'verticale', stile: 'veleno', colore: '#b8ff7a' }),
    M({ sq: -0.3, push: -0.3, headX: 0.3, dietro: 0.25 }, { push: 0.8, sq: 0.1, lean: -0.1, avanti: -0.6, jaw: 1 }, { d: 0.14, arco: 0.4, segno: 'zanne', colore: '#e0c8ff' }),
  ],
  scorpione: [
    // la coda si carica indietro e scatta sopra la testa
    M({ lean: -0.16, push: -0.15, codaX: -0.28, aLz: 0.35, aRz: 0.35, sq: -0.12 }, { lean: 0.3, push: 0.42, codaX: 0.34, aLz: -0.1, aRz: -0.1, jaw: 0.8 }, { d: 0.08, fermo: 0.1, taglio: 'verticale', stile: 'veleno', colore: '#ffb04a' }),
    // chele a tenaglia
    M({ push: -0.2, aLx: -0.8, aRx: -0.8, aLz: 0.7, aRz: 0.7, lean: -0.2 }, { push: 0.5, aLx: 0.1, aRx: 0.1, aLz: -0.4, aRz: -0.4, jaw: 1 }, { d: 0.09, taglio: 'doppio', stile: 'acciaio' }),
  ],
  granchio: [
    M({ push: -0.25, lean: -0.25, aLz: 0.8, aRz: 0.8, aLx: -0.7, aRx: -0.7, sq: -0.12 }, { push: 0.5, lean: 0.12, aLz: -0.45, aRz: -0.45, aLx: -0.2, aRx: -0.2 }, { d: 0.08, fermo: 0.11, segno: 'zanne', stile: 'acciaio', colore: '#ffe0c0' }),
    M({ twist: 0.55, side: -0.25, aRx: -1.7, roll: 0.25 }, { twist: -0.4, side: 0.1, push: 0.45, aRx: 0.35, roll: -0.12, lean: 0.25 }, { d: 0.1, taglio: 'verticale', terra: true, stile: 'roccia' }),
  ],
  salamandra: [
    // giro su sé stessa: frusta con la coda
    M({ twist: -0.7, sq: -0.18, push: -0.1, codaZ: -0.35 }, { push: 0.4, codaZ: 0.35, lean: 0.05 }, { d: 0.18, giro: 1, fermo: 0.06, rec: 0.32, taglio: 'falce', senso: 1, scia: 'polvere' }),
    M({ push: -0.3, headZ: -0.12, sq: -0.2, headX: 0.3 }, { push: 0.7, headZ: 0.14, jaw: 1, sq: 0.12, avanti: -0.5, dietro: 0.5 }, { d: 0.09, segno: 'zanne', colore: '#ffd8e0' }),
  ],
  ossario: [
    // si ammucchia e crolla in avanti come una frana
    M({ sq: 0.24, lean: -0.45, push: -0.15, jaw: 0.5 }, { sq: -0.3, lean: 0.55, push: 0.5, jaw: 1, avanti: -0.6 }, { d: 0.13, fermo: 0.12, rec: 0.45, terra: true, stile: 'ossa' }),
    M({ headX: 0.5, headZ: -0.15, push: -0.2, sq: -0.2 }, { headX: -0.2, headZ: 0.35, push: 0.45, jaw: 1 }, { d: 0.09, segno: 'zanne', stile: 'ossa' }),
  ],
  // ── a due gambe, con un'arma o le mani ──
  scheletro: [
    M({ lean: -0.22, twist: 0.55, push: -0.12, aRx: -2.5, aRz: 0.6, aLx: 0.5, aLz: 0.4, legL: -0.3, legR: 0.3, jaw: 0.4 }, { lean: 0.35, twist: -0.6, push: 0.35, aRx: -0.4, aRz: -0.5, aLx: 0.7, legL: 0.5, legR: -0.6, jaw: 1 }, { d: 0.09, taglio: 'taglio', colore: '#d8c8a0' }),
    M({ lean: -0.1, twist: 0.5, push: -0.28, aRx: 0.8, aRz: 0.2, aLx: -0.9, sq: -0.12 }, { lean: 0.35, twist: -0.4, push: 0.55, aRx: -1.6, aRz: -0.1, aLx: 0.5, legR: -0.8, legL: 0.6, jaw: 0.8 }, { d: 0.08, taglio: 'affondo', colore: '#d8c8a0' }),
  ],
  mummia: [
    // braccia rigide che sbattono dall'alto
    M({ lean: -0.35, push: -0.15, aLx: -2.7, aRx: -2.7, aLz: 0.2, aRz: 0.2, headX: -0.35 }, { lean: 0.5, push: 0.4, aLx: -0.8, aRx: -0.8, headX: 0.2, jaw: 0.8, legL: 0.4, legR: -0.4 }, { d: 0.12, fermo: 0.1, rec: 0.45, taglio: 'verticale', stile: 'sabbia', colore: '#e8cf90' }),
    M({ twist: -0.9, aLx: -1.4, aLz: 1.1, lean: -0.1, aRx: -0.6 }, { twist: 0.8, aLx: -1.5, aLz: -0.6, lean: 0.2, push: 0.4, aRx: 0.4 }, { d: 0.11, fermo: 0.08, rec: 0.42, taglio: 'falce', senso: 1, stile: 'sabbia', colore: '#e8cf90' }),
  ],
  annegato: [
    // manata dal basso, poi abbraccio dall'alto
    M({ lean: 0.35, twist: 0.5, aRx: 0.9, aLx: 0.6, headX: -0.5, sq: -0.14, push: -0.15 }, { lean: 0.05, twist: -0.4, aRx: -2.3, aLx: -0.8, push: 0.5, headX: -0.3, jaw: 1, sq: 0.12 }, { d: 0.11, fermo: 0.08, rec: 0.42, taglio: 'montante', colore: '#7ad8c0' }),
    M({ lean: -0.4, aLx: -2.4, aRx: -2.4, aLz: 0.8, aRz: 0.8, jaw: 0.6, push: -0.1 }, { lean: 0.6, aLx: -1.2, aRx: -1.2, aLz: -0.35, aRz: -0.35, push: 0.5, jaw: 1 }, { d: 0.12, fermo: 0.12, rec: 0.42, segno: 'schizzo', colore: '#a8ffe0' }),
  ],
  // ── pesanti ──
  orco: [
    M({ lean: -0.38, twist: 0.25, push: -0.18, aRx: -2.9, aRz: 0.1, aLx: -2.5, aLz: 0.1, legL: -0.35, legR: 0.25, sq: 0.08, headX: -0.3 }, { lean: 0.7, twist: -0.15, push: 0.35, aRx: -0.7, aLx: -0.6, legL: 0.5, legR: -0.7, sq: -0.2, jaw: 1 }, { d: 0.11, fermo: 0.13, rec: 0.55, taglio: 'verticale', terra: true, stile: 'roccia', colore: '#ffb878' }),
    M({ twist: 1.1, lean: 0.15, aRx: -1.2, aRz: 1.2, aLx: -0.9, sq: -0.14, push: -0.1 }, { twist: -1.0, lean: 0.28, aRx: -1.4, aRz: -0.6, aLx: 0.6, push: 0.35, legR: -0.7, legL: 0.5, jaw: 1 }, { d: 0.13, fermo: 0.12, rec: 0.5, taglio: 'falce', stile: 'roccia', colore: '#ffb878' }),
  ],
  troll: [
    M({ lean: -0.42, push: -0.2, aRx: -3.0, aRz: 0.1, aLx: -1.0, aLz: 0.6, sq: 0.1, legL: -0.35, legR: 0.3, headX: -0.3 }, { lean: 0.72, push: 0.35, aRx: -0.7, aLx: 0.6, sq: -0.22, legL: 0.5, legR: -0.7, jaw: 1 }, { d: 0.11, fermo: 0.14, rec: 0.6, taglio: 'verticale', terra: true, stile: 'roccia' }),
    // la clava raso terra, strappata in su
    M({ lean: 0.45, twist: 0.9, aRx: 0.9, aRz: 0.7, aLx: -0.8, sq: -0.2, push: -0.1 }, { lean: -0.15, twist: -0.75, aRx: -2.3, aRz: -0.3, aLx: 0.6, push: 0.4, sq: 0.14, jaw: 1 }, { d: 0.13, fermo: 0.12, rec: 0.55, taglio: 'montante', stile: 'roccia' }),
  ],
  yeti: [
    // i pugni sopra la testa, poi giù insieme
    M({ lean: -0.45, push: -0.1, aLx: -2.9, aRx: -2.9, aLz: -0.15, aRz: -0.15, sq: 0.14, headX: -0.4, jaw: 0.7 }, { lean: 0.75, push: 0.35, aLx: -0.7, aRx: -0.7, sq: -0.24, jaw: 1, legL: 0.4, legR: -0.5 }, { d: 0.11, fermo: 0.14, rec: 0.55, terra: true, stile: 'gelo' }),
    // schiaffo a due mani
    M({ aLx: -1.5, aRx: -1.5, aLz: 1.3, aRz: 1.3, lean: -0.25, push: -0.2 }, { aLx: -1.5, aRx: -1.5, aLz: -0.6, aRz: -0.6, lean: 0.3, push: 0.45, jaw: 1 }, { d: 0.1, fermo: 0.14, rec: 0.5, taglio: 'doppio', stile: 'gelo' }),
  ],
  'golem-roccia': [
    M({ twist: 0.8, lean: -0.15, aRx: 0.9, aRz: 0.5, aLx: -1.0, push: -0.22, sq: -0.08 }, { twist: -0.7, lean: 0.35, aRx: -1.6, aLx: 0.6, push: 0.5, legR: -0.6, legL: 0.5 }, { d: 0.13, fermo: 0.16, rec: 0.65, taglio: 'affondo', stile: 'roccia' }),
    M({ lean: -0.35, aLx: -2.9, aRx: -2.9, sq: 0.08, push: -0.12 }, { lean: 0.6, aLx: -0.7, aRx: -0.7, sq: -0.12, push: 0.3 }, { d: 0.13, fermo: 0.17, rec: 0.7, terra: true, stile: 'roccia' }),
  ],
  automa: [
    // il braccio rientra come un pistone, poi parte tutto dritto
    M({ twist: 0.75, aRx: -1.5, aRz: 0.3, push: -0.32, lean: -0.15, aLx: -0.7 }, { twist: -0.55, aRx: -1.6, push: 0.65, lean: 0.25, aLx: 0.5, legR: -0.7, legL: 0.6 }, { d: 0.06, fermo: 0.16, rec: 0.55, taglio: 'affondo', stile: 'acciaio' }),
    // si avvita come una trottola a molla
    M({ twist: -0.7, aRx: -1.5, aLx: -1.5, aLz: 1.2, aRz: 1.2 }, { aRx: -1.5, aLx: -1.5, aLz: 1.2, aRz: 1.2, push: 0.35 }, { d: 0.2, giro: 1, fermo: 0.1, rec: 0.55, taglio: 'giro', senso: 1, stile: 'acciaio', scia: 'polvere' }),
  ],
  cinghiale: [
    // incornata dal basso verso l'alto
    M({ lean: 0.3, push: -0.32, headX: 0.55, sq: -0.16, dietro: 0.4, avanti: -0.2 }, { lean: -0.4, push: 0.6, headX: -0.75, hop: 0.12, avanti: -0.9, dietro: 0.5, sq: 0.1 }, { d: 0.11, fermo: 0.11, rec: 0.42, taglio: 'montante', scia: 'polvere' }),
    M({ twist: 0.5, headY: 0.5, push: -0.2, sq: -0.14, avanti: -0.5 }, { twist: -0.45, headY: -0.6, push: 0.5, roll: 0.2, jaw: 0.8 }, { d: 0.11, fermo: 0.1, rec: 0.4, taglio: 'taglio' }),
  ],
  // ── da lontano ──
  arciere: [M({ lean: -0.12, twist: 0.6, aLx: -1.55, aRx: -1.5, aRz: 0.75, legL: -0.35, legR: 0.35, headY: -0.45 }, { lean: -0.2, twist: 0.5, aLx: -1.6, aRx: -0.8, aRz: 1.1, push: -0.1, headY: -0.35 }, { d: 0.03, fermo: 0.1, rec: 0.35 })],
  sciamano: [M({ lean: -0.25, aRx: -2.8, aLx: -2.2, aLz: 0.6, aRz: 0.3, hop: 0.1, sq: 0.08, headX: -0.3 }, { lean: 0.35, aRx: -1.5, aLx: -0.4, push: 0.2, sq: -0.1 }, { d: 0.05, fermo: 0.12, rec: 0.35 })],
  rospo: [M({ sq: 0.24, lean: -0.3, headX: -0.3, push: -0.1 }, { sq: -0.24, lean: 0.2, push: 0.2, jaw: 1, headX: 0.1 }, { d: 0.05, fermo: 0.12, rec: 0.35 })],
  cristallino: [M({ sq: -0.22, twist: -1.2, hop: 0.05 }, { sq: 0.22, hop: 0.2, twist: 1.6 }, { d: 0.05, fermo: 0.08, rec: 0.4 })],
  lanterna: [M({ aRx: 0.8, twist: 0.5, lean: -0.15, hop: 0.12, aLx: -0.4 }, { aRx: -1.8, twist: -0.4, lean: 0.3, push: 0.2, aLx: 0.4 }, { d: 0.06, fermo: 0.1, rec: 0.38, scia: 'brace' })],
  // ── boss: colpo base ──
  'boss-ratto': [
    M({ lean: -0.35, twist: 0.6, aRx: -2.7, aRz: 0.4, aLx: -0.6, aLz: 0.6, push: -0.2, headX: -0.3 }, { lean: 0.55, twist: -0.6, aRx: -0.7, aLx: 0.6, push: 0.45, jaw: 1, legL: 0.5, legR: -0.6 }, { d: 0.12, fermo: 0.13, rec: 0.5, taglio: 'verticale', terra: true, stile: 'roccia', colore: '#ffd166' }),
    M({ lean: 0.3, push: -0.32, sq: -0.16, aLx: 0.7, aRx: 0.7, jaw: 0.4 }, { lean: 0.6, push: 0.8, jaw: 1, headZ: 0.15, aLx: -1.4, aRx: -1.4 }, { d: 0.12, arco: 0.3, fermo: 0.12, rec: 0.5, segno: 'zanne', colore: '#fff0c0' }),
  ],
  'boss-cavaliere': [
    M({ lean: -0.25, twist: 0.8, aRx: -2.4, aRz: 0.9, aLx: 0.4, push: -0.2, legL: -0.3, legR: 0.3 }, { lean: 0.4, twist: -0.8, aRx: -0.5, aRz: -0.5, aLx: 0.7, push: 0.4, legL: 0.6, legR: -0.7, jaw: 1 }, { d: 0.11, fermo: 0.13, rec: 0.5, taglio: 'taglio', colore: '#ff5a4a' }),
    M({ lean: -0.1, twist: 0.6, aRx: 0.9, push: -0.42, sq: -0.1, aLx: -1.1 }, { lean: 0.4, twist: -0.4, aRx: -1.6, push: 0.85, aLx: 0.6, legR: -0.9, legL: 0.7, jaw: 1 }, { d: 0.09, fermo: 0.14, rec: 0.5, taglio: 'affondo', colore: '#ff5a4a' }),
    M({ twist: 0.9, aRx: -1.4, aRz: 1.3, sq: -0.12 }, { aRx: -1.5, aRz: 1.1, push: 0.35, lean: 0.15 }, { d: 0.22, giro: -1, fermo: 0.1, rec: 0.5, taglio: 'giro', colore: '#ff5a4a', scia: 'polvere' }),
  ],
  'boss-ragno': [
    M({ lean: -0.6, push: -0.3, avanti: -1.1, jaw: 0.6 }, { lean: 0.25, push: 0.7, avanti: 0.6, jaw: 1 }, { d: 0.11, fermo: 0.14, rec: 0.5, taglio: 'verticale', terra: true, stile: 'veleno', colore: '#ff4a7a' }),
    M({ push: -0.4, headX: 0.25, sq: -0.14, jaw: 0.4 }, { push: 0.9, headX: -0.2, jaw: 1, lean: -0.08, avanti: -0.7 }, { d: 0.12, fermo: 0.13, rec: 0.5, segno: 'zanne', stile: 'veleno', colore: '#ffb0c8' }),
  ],
  'boss-scorpione': [
    M({ lean: -0.16, push: -0.25, codaX: -0.26, aLz: 0.4, aRz: 0.4 }, { lean: 0.28, push: 0.6, codaX: 0.32, jaw: 1 }, { d: 0.09, fermo: 0.16, rec: 0.55, taglio: 'verticale', terra: true, stile: 'veleno', colore: '#ffc03a' }),
    M({ aLx: -0.9, aRx: -0.9, aLz: 0.8, aRz: 0.8, push: -0.3, lean: -0.2 }, { aLx: 0, aRx: 0, aLz: -0.45, aRz: -0.45, push: 0.7, lean: 0.1, jaw: 1 }, { d: 0.09, fermo: 0.14, rec: 0.5, taglio: 'doppio', stile: 'acciaio', colore: '#ffc03a' }),
  ],
  'boss-wyrm': [
    M({ headX: 0.35, headZ: -0.25, lean: -0.15, push: -0.3, ali: 0.5, jaw: 0.3 }, { headX: -0.1, headZ: 0.4, lean: 0.15, push: 0.7, ali: -0.3, jaw: 1 }, { d: 0.1, fermo: 0.14, rec: 0.55, segno: 'zanne', stile: 'gelo', colore: '#dff6ff' }),
    M({ lean: -0.45, avanti: -1.1, ali: 0.9, push: -0.15, jaw: 0.5 }, { lean: 0.18, avanti: 0.35, ali: -0.6, push: 0.45, jaw: 0.8 }, { d: 0.13, fermo: 0.15, rec: 0.55, taglio: 'artigli', terra: true, stile: 'gelo' }),
  ],
  'boss-spore': [
    M({ lean: -0.3, aLx: -2.6, aRx: -2.6, aLz: 0.3, aRz: 0.3, sq: 0.1, push: -0.1 }, { lean: 0.42, aLx: -0.7, aRx: -0.7, sq: -0.16, push: 0.35, jaw: 1 }, { d: 0.13, fermo: 0.13, rec: 0.55, terra: true, stile: 'natura' }),
    M({ twist: 0.7, aRx: -1.4, aRz: 1.2, lean: -0.1 }, { twist: -0.7, aRx: -1.4, aRz: -0.5, lean: 0.3, push: 0.35, jaw: 1 }, { d: 0.13, fermo: 0.12, rec: 0.55, taglio: 'falce', stile: 'veleno', colore: '#b46aff' }),
  ],
  'boss-golem': [
    M({ twist: 0.75, lean: -0.15, aRx: 1.0, aRz: 0.5, aLx: -1.0, push: -0.25 }, { twist: -0.65, lean: 0.35, aRx: -1.6, aLx: 0.6, push: 0.6, legR: -0.6, legL: 0.5, jaw: 1 }, { d: 0.12, fermo: 0.17, rec: 0.6, taglio: 'affondo', stile: 'fuoco' }),
    M({ lean: -0.35, aLx: -2.9, aRx: -2.9, sq: 0.08, push: -0.12 }, { lean: 0.6, aLx: -0.7, aRx: -0.7, sq: -0.12, push: 0.35, jaw: 1 }, { d: 0.12, fermo: 0.18, rec: 0.65, terra: true, stile: 'fuoco' }),
  ],
  'boss-cristallo': [
    M({ twist: 0.8, aRx: -1.4, aRz: 1.2, lean: -0.15, push: -0.2 }, { twist: -0.75, aRx: -1.4, aRz: -0.5, lean: 0.35, push: 0.5, jaw: 1 }, { d: 0.12, fermo: 0.17, rec: 0.6, taglio: 'falce', stile: 'gelo', colore: '#b890ff' }),
    M({ lean: -0.35, aLx: -2.9, aRx: -2.9, sq: 0.08, push: -0.1 }, { lean: 0.6, aLx: -0.7, aRx: -0.7, sq: -0.12, push: 0.3, jaw: 1 }, { d: 0.12, fermo: 0.18, rec: 0.65, terra: true, stile: 'gelo', colore: '#c8a8ff' }),
  ],
  'boss-verme': [
    M({ lean: -0.4, sq: 0.08, headX: -0.3, jaw: 0.6 }, { lean: 0.62, push: 0.3, headX: 0.25, jaw: 1 }, { d: 0.13, fermo: 0.16, rec: 0.6, segno: 'zanne', terra: true, stile: 'sabbia' }),
    M({ twist: 0.8, lean: -0.1, roll: 0.35, jaw: 0.4 }, { twist: -0.6, lean: 0.4, roll: -0.35, push: 0.3, jaw: 1 }, { d: 0.15, fermo: 0.13, rec: 0.6, taglio: 'falce', stile: 'sabbia', colore: '#e8a85a' }),
  ],
  'boss-ares': [
    M({ lean: -0.42, push: -0.2, avanti: -1.5, headX: 0.3, jaw: 0.4, codaX: -0.12 }, { lean: 0.12, push: 0.6, avanti: 0.5, sq: -0.1, jaw: 0.7, codaX: 0.1 }, { d: 0.1, fermo: 0.12, rec: 0.42, taglio: 'artigli', stile: 'fuoco', colore: '#ff9a2a', scia: 'brace' }),
    M({ push: -0.45, sq: -0.2, headX: 0.3, dietro: 0.4, jaw: 0.2, codaX: -0.1 }, { push: 1.0, sq: 0.1, jaw: 1, avanti: -1.0, dietro: 0.8, codaX: 0.14 }, { d: 0.14, arco: 0.5, fermo: 0.12, rec: 0.42, segno: 'zanne', stile: 'fuoco', colore: '#ffe0a0', scia: 'brace' }),
    // giravolta: la coda di brace spazza
    M({ twist: -0.7, sq: -0.12, codaZ: -0.12 }, { push: 0.25, codaZ: 0.16 }, { d: 0.2, giro: 1, fermo: 0.08, rec: 0.42, taglio: 'giro', senso: 1, colore: '#ff7a1a', scia: 'brace' }),
  ],
  'boss-barru': [
    M({ lean: -0.3, twist: 0.5, aRx: -2.8, aRz: 0.3, aLx: -0.8, aLz: 0.5, push: -0.15 }, { lean: 0.42, twist: -0.4, aRx: -0.8, aLx: 0.5, push: 0.4, legL: 0.5, legR: -0.6 }, { d: 0.12, fermo: 0.17, rec: 0.55, taglio: 'verticale', terra: true, stile: 'roccia', colore: '#cfd8e3' }),
    // manrovescio
    M({ twist: -0.9, aLx: -1.4, aLz: 1.1, aRx: -0.6, lean: -0.1 }, { twist: 0.8, aLx: -1.5, aLz: -0.6, aRx: 0.5, lean: 0.25, push: 0.4 }, { d: 0.12, fermo: 0.15, rec: 0.55, taglio: 'falce', senso: 1, colore: '#cfd8e3' }),
    // calcione
    M({ legR: 1.0, lean: 0.12, aLx: -0.8, aRx: 0.7, push: -0.15 }, { legR: -1.5, lean: -0.3, aLx: 0.7, aRx: -0.8, push: 0.45 }, { d: 0.11, fermo: 0.15, rec: 0.55, taglio: 'montante', stile: 'roccia', colore: '#cfd8e3' }),
  ],
  'boss-aura': [
    // schiacciata dall'alto a due mani
    M({ lean: -0.32, aRx: -3.0, aLx: -2.8, aLz: -0.15, aRz: -0.1, push: -0.1, sq: 0.1 }, { lean: 0.48, aRx: -0.5, aLx: -0.5, push: 0.4, sq: -0.12, legL: 0.5, legR: -0.6 }, { d: 0.11, fermo: 0.16, rec: 0.5, taglio: 'verticale', terra: true, stile: 'sacro', colore: '#ffc52e' }),
    // passaggio di petto: spinge in avanti con le due braccia
    M({ lean: -0.15, aRx: -0.9, aLx: -0.9, aRz: 0.5, aLz: -0.5, push: -0.25 }, { lean: 0.3, aRx: -1.6, aLx: -1.6, aRz: -0.1, aLz: 0.1, push: 0.5, legR: -0.6, legL: 0.4 }, { d: 0.1, fermo: 0.14, rec: 0.45, taglio: 'affondo', stile: 'stelle', colore: '#ffc52e' }),
    // giro sul perno e gomito
    M({ twist: -0.95, aRx: -1.3, aRz: 0.9, lean: -0.05, push: -0.1 }, { twist: 0.9, aRx: -1.4, aRz: -0.5, lean: 0.22, push: 0.4, legL: -0.5 }, { d: 0.12, fermo: 0.14, rec: 0.5, taglio: 'falce', senso: 1, colore: '#8d62d8' }),
  ],
  'boss-vigilio': [
    M({ lean: -0.3, aRx: -3.0, aLx: -2.7, aLz: -0.2, aRz: -0.1, push: -0.15, sq: 0.08 }, { lean: 0.5, aRx: -0.6, aLx: -0.6, push: 0.45, sq: -0.12, legL: 0.6, legR: -0.6, jaw: 1 }, { d: 0.1, fermo: 0.15, rec: 0.5, taglio: 'verticale', terra: true, stile: 'spettro' }),
    M({ twist: -0.95, aRx: -1.5, aRz: -0.9, lean: -0.05, push: -0.25 }, { twist: 0.9, aRx: -1.4, aRz: 1.2, lean: 0.28, push: 0.55, legR: 0.6, legL: -0.6 }, { d: 0.12, fermo: 0.13, rec: 0.5, taglio: 'falce', senso: 1 }),
    M({ push: -0.45, lean: -0.1, aRx: 0.8, twist: 0.5, aLx: -1.4 }, { push: 0.95, lean: 0.35, aRx: -1.6, twist: -0.4, aLx: 0.7, legR: -0.9, legL: 0.7, jaw: 1 }, { d: 0.09, fermo: 0.14, rec: 0.5, taglio: 'affondo' }),
  ],
  'boss-custode': [
    M({ twist: 0.7, aRx: -1.5, aRz: 0.4, push: -0.35, aLx: -0.7 }, { twist: -0.5, aRx: -1.6, push: 0.75, lean: 0.22, aLx: 0.5, legR: -0.6, legL: 0.5 }, { d: 0.06, fermo: 0.18, rec: 0.6, taglio: 'affondo', stile: 'acciaio', colore: '#8fe8ff' }),
    M({ lean: -0.3, aRx: -2.9, aRz: 0.2, sq: 0.06, push: -0.1 }, { lean: 0.5, aRx: -0.7, push: 0.4, sq: -0.12, jaw: 1 }, { d: 0.11, fermo: 0.18, rec: 0.6, taglio: 'verticale', terra: true, stile: 'acciaio', colore: '#8fe8ff' }),
  ],
};
// il re dei troll sa anche pestare il piede
BASE['boss-troll'] = [...BASE.troll, M({ legR: -1.3, lean: -0.3, aLx: -1.2, aRx: -1.2, aLz: 0.8, aRz: 0.8, sq: 0.06 }, { legR: 0.1, lean: 0.35, aLx: 0.3, aRx: 0.3, sq: -0.2, push: 0.25, jaw: 1 }, { d: 0.1, fermo: 0.15, rec: 0.55, terra: true, stile: 'roccia' })];

/** che cosa fa la mossa speciale, dal lato delle regole: ne decide i tempi */
export type TipoMossa = 'salto' | 'corsa' | 'onda' | 'zona' | 'subito';

const PESTONE = M({ lean: -0.4, aLx: -2.9, aRx: -2.9, sq: 0.16, legR: -0.5, headX: -0.35, hop: 0.1 }, { lean: 0.65, aLx: -0.6, aRx: -0.6, sq: -0.26, jaw: 1, legL: 0.4, legR: -0.4 }, { d: 0.17, arco: 0.7, fermo: 0.2, rec: 0.7 });
const RUGGITO = M({ lean: 0.4, aLx: -0.5, aRx: -0.5, sq: -0.2, headX: 0.4 }, { lean: -0.38, aLx: -1.7, aRx: -1.7, aLz: 1.1, aRz: 1.1, sq: 0.14, headX: -0.4, jaw: 1 }, { d: 0.12, fermo: 0.55, rec: 0.5 });
const CORSA = M({ lean: 0.2, push: -0.5, sq: -0.2, headX: 0.4, avanti: -0.4, dietro: 0.6, aLx: 0.9, aRx: 0.9 }, { lean: 0.5, push: 0.2, jaw: 1, aLx: 1.1, aRx: 1.1, sq: 0.08 }, { d: 0.08, fermo: 0.7, rec: 0.35, scia: 'polvere' });
const SOFFIO = M({ lean: -0.3, headX: -0.35, sq: 0.16, headZ: -0.2, ali: 0.7, aLx: -0.6, aRx: -0.6, aLz: 0.8, aRz: 0.8 }, { lean: 0.32, headX: 0.12, headZ: 0.35, sq: -0.1, jaw: 1, push: 0.25, ali: -0.2, avanti: -0.2 }, { d: 0.08, fermo: 0.55, rec: 0.5 });
const BALZO = M({ sq: -0.3, push: -0.3, headX: 0.35, dietro: 0.6, avanti: -0.5, codaX: -0.1, jaw: 0.3, aLx: 0.8, aRx: 0.8, lean: 0.25 }, { sq: -0.24, avanti: -0.3, jaw: 1, lean: 0.12 }, { d: 0.01, fermo: 0.18, rec: 0.5 });

export const CARICA = CORSA;

/** Mosse speciali dei boss: [prima, seconda], oppure per tipo quando il boss ne ha tante. */
export const SPECIALI: Record<string, { 0?: MossaBestia; 1?: MossaBestia } & Partial<Record<TipoMossa, MossaBestia>>> = {
  'boss-ratto': { 0: { ...RUGGITO, fermo: 0.7 }, 1: CORSA },
  'boss-cavaliere': {
    // la spada sale con due mani e si pianta nel terreno
    0: M({ lean: -0.3, aRx: -3.0, aLx: -2.8, aLz: -0.2, aRz: -0.1, sq: 0.12, headX: -0.35 }, { lean: 0.6, aRx: -0.6, aLx: -0.6, aLz: -0.2, sq: -0.22, push: 0.2, legL: 0.6, legR: -0.5, jaw: 1 }, { d: 0.14, arco: 0.45, fermo: 0.28, rec: 0.6 }),
    1: M({ lean: 0.4, aLx: -0.7, aRx: -0.7, sq: -0.2, aLz: -0.4, aRz: -0.4 }, { lean: -0.3, aLx: -1.4, aRx: -1.4, aLz: 1.4, aRz: 1.4, sq: 0.18, headX: -0.4, jaw: 1 }, { d: 0.08, fermo: 0.35, rec: 0.55 }),
  },
  'boss-ragno': {
    // l'addome si alza sopra la testa e lancia la seta
    0: M({ lean: 0.2, sq: -0.12, dietro: 0.2 }, { lean: 0.6, hop: 0.35, push: -0.1, dietro: -0.3, jaw: 0.8 }, { d: 0.14, fermo: 0.3, rec: 0.55 }),
    1: BALZO,
  },
  'boss-ares': { 0: BALZO, 1: M({ lean: -0.5, avanti: -1.4, headX: -0.3, jaw: 1, codaX: -0.12, sq: 0.08 }, { lean: 0.15, avanti: 0.4, sq: -0.18, jaw: 1, push: 0.15, codaX: 0.12 }, { d: 0.13, fermo: 0.25, rec: 0.55, scia: 'brace' }) },
  // strappa la terra e la scaglia in alto
  'boss-golem': { 0: M({ lean: 0.5, aLx: 0.3, aRx: 0.3, sq: -0.16, aLz: 0.4, aRz: 0.4 }, { lean: -0.32, aLx: -2.7, aRx: -2.7, aLz: 0.4, aRz: 0.4, sq: 0.12, jaw: 1 }, { d: 0.16, fermo: 0.3, rec: 0.7, scia: 'brace' }), 1: PESTONE },
  'boss-scorpione': {
    0: M({ lean: -0.2, codaX: -0.3, push: -0.25, aLz: 0.5, aRz: 0.5 }, { lean: 0.3, codaX: 0.36, push: 0.4, jaw: 1 }, { d: 0.09, fermo: 0.4, rec: 0.6 }),
    1: M({ sq: -0.2, twist: -0.6, codaZ: -0.12, aLz: 0.6, aRz: 0.6 }, { codaZ: 0.14, sq: 0.06, jaw: 1 }, { d: 0.34, giro: 2, fermo: 0.15, rec: 0.6, scia: 'polvere' }),
  },
  'boss-wyrm': { 0: { ...SOFFIO, scia: 'gelo' }, 1: M({ lean: -0.42, ali: 1.0, avanti: -0.9, headX: -0.3, hop: 0.25 }, { lean: 0.1, ali: -0.7, avanti: 0.2, sq: -0.14, jaw: 1 }, { d: 0.16, arco: 0.6, fermo: 0.25, rec: 0.7, scia: 'gelo' }) },
  'boss-spore': { 0: M({ sq: -0.24, lean: 0.12, aLx: 0.4, aRx: 0.4 }, { sq: 0.24, lean: -0.15, aLx: -1.5, aRx: -1.5, aLz: 1.2, aRz: 1.2, jaw: 1 }, { d: 0.12, fermo: 0.35, rec: 0.7, scia: 'spore' }), 1: M({ lean: -0.3, aLx: -2.8, aRx: -2.8, sq: 0.1 }, { lean: 0.6, aLx: -0.5, aRx: -0.5, sq: -0.2, jaw: 1 }, { d: 0.14, fermo: 0.35, rec: 0.7, scia: 'spore' }) },
  'boss-troll': {
    0: M({ lean: -0.45, push: -0.2, aRx: -3.0, aLx: -2.6, aLz: -0.2, sq: 0.14, headX: -0.35, legR: -0.4 }, { lean: 0.75, push: 0.45, aRx: -0.7, aLx: -0.6, sq: -0.26, jaw: 1, legL: 0.6, legR: -0.7 }, { d: 0.14, arco: 0.35, fermo: 0.3, rec: 0.7 }),
    1: PESTONE,
  },
  'boss-cristallo': { 0: M({ lean: 0.35, aLx: -0.9, aRx: -0.9, aLz: -0.4, aRz: -0.4, sq: -0.18 }, { lean: -0.25, aLx: -2.2, aRx: -2.2, aLz: 1.0, aRz: 1.0, sq: 0.18, jaw: 1 }, { d: 0.12, fermo: 0.35, rec: 0.7 }), 1: { ...PESTONE, arco: 0.4 } },
  // si inabissa e riemerge di colpo
  'boss-verme': { 0: M({ hop: -3.6, sq: -0.1, lean: 0.35 }, { hop: 0.15, sq: 0.22, lean: -0.2, jaw: 1, headX: -0.4 }, { d: 0.14, fermo: 0.25, rec: 0.7, scia: 'polvere' }), 1: M({ lean: -0.35, sq: 0.14, headX: -0.3 }, { lean: 0.5, sq: -0.08, headX: 0.2, jaw: 1, push: 0.2 }, { d: 0.08, fermo: 0.55, rec: 0.5 }) },
  'boss-vigilio': {
    salto: { ...BALZO, fermo: 0.25 },
    onda: M({ lean: -0.2, aRx: -3.0, aLx: -2.8, sq: 0.14, hop: 0.45, headX: -0.4 }, { lean: 0.6, aRx: -0.6, aLx: -0.6, sq: -0.24, jaw: 1, legL: 0.6, legR: -0.5 }, { d: 0.14, arco: 0.2, fermo: 0.3, rec: 0.6, scia: 'ombra' }),
    zona: M({ twist: 0.7, lean: -0.2, aRx: -0.4, aRz: 0.7, aLx: -2.6, aLz: 0.4 }, { twist: -0.4, lean: 0.35, aLx: -1.4, aRx: 0.4, push: 0.25, jaw: 1, legL: 0.5, legR: -0.5 }, { d: 0.12, fermo: 0.4, rec: 0.6, scia: 'ombra' }),
    subito: M({}, { lean: -0.25, aLx: -1.7, aRx: -1.7, aLz: 1.3, aRz: 1.3, sq: 0.12, headX: -0.4, jaw: 1, hop: 0.2 }, { d: 0.1, fermo: 0.4, rec: 0.6, scia: 'ombra' }),
  },
  'boss-custode': {
    onda: PESTONE,
    corsa: CORSA,
    zona: M({ lean: -0.25, aRx: -2.9, aLx: -0.8, aLz: 0.5, sq: 0.08, twist: 0.3 }, { lean: 0.55, aRx: -0.6, aLx: 0.4, sq: -0.16, twist: -0.25, jaw: 1 }, { d: 0.12, fermo: 0.35, rec: 0.7 }),
    subito: RUGGITO,
  },
};
