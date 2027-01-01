import { clamp } from '../core/util';
import { solve, type Build, type Joints } from './rig';
import { MOVES, type Limb } from '../game/moves';
import type { Pose } from './poses';

/**
 * Come colpisce ognuno. Ritmo da animazione a mano: ci si carica in fretta, si resta fermi in tensione,
 * il colpo parte in due fotogrammi e la posa finale resta tenuta.
 *
 * Una posa è scritta così (un trattino basso lascia il valore com'è):
 *   busto piega testa torsione bacino avanti | braccio vicino | braccio lontano | piede vicino | piede lontano | giro capriola arma
 * Torsione sopra 0: petto verso chi guarda. Sotto 0: schiena. Giro 90: di spalle; 180: voltato all'indietro.
 */
type P = Partial<Pose>;
const CAMPI: (keyof Pose)[][] = [['lean', 'bend', 'head', 'tw', 'hy', 'hx'], ['aN', 'rN'], ['aF', 'rF'], ['nx', 'ny', 'tN'], ['fx', 'fy', 'tF'], ['yaw', 'rot', 'wp']];
export function leggi(s: string): P {
  const p: P = {};
  s.split('|').forEach((g, i) => g.trim().split(/\s+/).forEach((v, k) => { if (v && v !== '_') p[CAMPI[i][k]] = Number(v); }));
  return p;
}
/** carica e colpo; il resto (tenuta e rientro) segue da solo */
type Mossa = [carica: string, colpo: string];
export interface Gesto {
  /** colpi propri, per nome della mossa */
  m: Record<string, Mossa>;
  /** per tutto il resto: mano, piede, magia */
  mano: Mossa; piede: Mossa; magia: Mossa;
  /** posa per cui passa tornando in guardia */
  coda: string;
  /** quanto la posa finale continua a muoversi mentre è tenuta */
  scivola: number;
}
export const GESTI: Record<string, Gesto> = {
  // karate basso e largo: anche ferme, pugno al fianco, schiena che si apre nel montante
  kael: {
    m: {
      jab: ['16 14 -6 -.9 .7 -.14|-52 .62|64 .34|-.6|.34', '20 2 -8 1.2 .74 .2|-62 .56|_|-.74 0 -30|.56'],
      cross: ['4 10 -4 1.25 .68 -.18|-70 .6|96 .9|-.56|.44', '34 6 -16 -1.25 .72 .3|_|-74 .56|-.8 0 -46|.6'],
      uppercut: ['50 34 -26 1.1 .5 -.04|-24 .74|100 .46|-.6|.5', '-14 -20 -18 -1.25 1 .22|_|-30 .66|-.42 .06 -60|.3'],
      frontkick: ['14 24 -4 .9 .74 -.1|60 .4|96 .46|-.12 .44 20|.12', '-34 -6 26 .5 .9 .1|-84 .8|66 .4|_|-.02'],
      knee: ['30 16 -10 1 .66 -.16|96 .9|122 .94|-.66 0 -30|.34', '-20 -12 10 -.8 _ _|-70 .7|-40 .76|_|.16 0 -40'],
      roundhouse: ['24 20 -6 -1.1 .64 -.1|40 .7|-60 .8|-.66 0 -30|.3', '-52 -4 40 -1.2 .86 .06|-104 .92|84 .44|_|-.08'],
    },
    mano: ['20 18 -8 1.1 .66 -.14|-60 .6|92 .6|-.6|.44', '26 4 -12 -1.1 .74 .24|_|-70 .56|-.76 0 -40|.58'],
    piede: ['20 20 -4 1 .7 -.08|50 .6|90 .5|-.5 .2 0|.24', '-40 -6 30 -.8 .88 .08|-90 .9|70 .44|_|-.04'],
    magia: ['26 20 -10 1.25 .56 -.24|-46 .66|96 .92|-.66|.5', '34 4 -18 -1.2 .64 .3|_|-70 .7|-.9 0 -50|.66'], coda: '8 6 -2 .8 .74 .1|-40 .4|60 .6', scivola: 1,
  },
  // assassina: rasoterra, di spalle, braccia come lame rovesciate
  nyx: {
    m: {
      jab: ['56 26 -46 -1.1 .42 -.1|-110 .9|10 .6|-.8 0 -40|.34', '44 6 -40 1.25 .5 .22|-124 1|_|-.96 0 -50|.46'],
      elbow: ['36 20 -20 1.2 .46 -.2|100 .3|-80 .9|-.7|.4', '_ -10 -20 _ _ _|_|-120 .96|-.86 0 -56|_'],
      backfist: ['30 30 10 .6 .48 -.1|60 .5|100 .4|-.3|.4|150', '30 -10 -24 -.9 .56 .2|_|-136 1|-.84 0 -50|.4'],
      lowkick: ['50 20 -40 1.2 .44 -.14|-30 .95|40 .9|-.8 0 -40|.3', '30 24 -30 -1 .5 -.1|-60 1|18 1|_|-.06'],
      sidekick: ['58 30 -30 .9 .5 -.1|10 1|30 .9|-.1 .4 30|.1|60', '-74 -10 60 .9 .8 .02|-24 1|-90 .7|_|-.12|360'],
      spinheel: ['64 24 10 .8 .52 0|14 1|0 1|-.5 .3 -20|.2|130', '-64 -14 40 -.6 .76 .06|-30 1|-110 .9|_|-.1'],
    },
    mano: ['46 24 -36 1.1 .46 -.14|-100 .9|60 .4|-.8 0 -40|.4', '38 0 -34 -1.1 .54 .2|_|-128 .98|-.94 0 -50|.46'],
    piede: ['56 24 -30 1 .46 -.1|10 1|30 .9|-.6 .1 -20|.26', '-60 -10 50 -.7 .7 0|-26 1|-100 .8|_|-.1'],
    magia: ['58 30 -40 -1 .44 -.1|-120 .9|-90 .9|-.8|.4', '30 -10 -30 -1.1 .6 .2|_|-130 1|-.9 0 -50|.5'], coda: '48 24 -40 .7 .46 .06|-90 .8|20 .9', scivola: .6,
  },
  // montagna: gira tutto il tronco, il pugno parte da dietro la schiena
  boro: {
    m: {
      hook: ['-6 12 -10 1.4 .7 -.2|-104 .94|70 .6|-.56|.5', '34 26 -10 -1.35 .74 .26|_|-96 .8|-.7 0 -30|.6'],
      elbow: ['24 30 0 1.3 .6 -.2|80 .4|30 .9|-.6|.4', '_ 10 -14 _ _ _|_|-60 .9|-.8 0 -30|_'],
      hammer: ['-34 -30 -18 .1 1.02 -.16|218 .96|196 .96|-.36 .06 -50|.42', '70 40 -20 -.3 .5 .2|_|_|-.66 0 -20|.6'],
      frontkick: ['-8 20 6 .3 .82 -.1|-50 .7|60 .7|-.06 .6 40|.1', '-30 14 24 -.2 .9 .1|-70 .9|-40 .8|_|-.06'],
      knee: ['34 26 -10 .3 .64 -.2|110 .98|126 .98|-.66 0 -30|.3', '-10 24 10 0 _ _|30 .7|40 .7|_|.1'],
      sidekick: ['28 34 -10 1.1 .68 -.06|100 .4|110 .4|-.2 .5 20|.14', '-50 0 44 1.1 .86 .1|-20 .9|-110 .8|_|-.1'],
    },
    mano: ['10 20 -8 1.35 .64 -.2|-90 .9|80 .6|-.6|.46', '40 26 -14 -1.3 .68 .24|_|-90 .8|-.74 0 -30|.6'],
    piede: ['16 30 -4 .8 .7 -.1|90 .5|100 .5|-.3 .4 20|.16', '-40 6 34 .3 .86 .08|-60 .9|-70 .8|_|-.08'],
    magia: ['-32 -28 -20 0 1 -.16|210 1|196 1|-.4|.42', '66 36 -24 0 .48 .14|_|_|-.7|.62'], coda: '38 34 -20 .2 .66 .1|24 .9|40 .9', scivola: 1.4,
  },
  // danza classica: dritta, collo lungo, una mano sempre dietro
  vesna: {
    m: {
      jab: ['-14 -10 8 -.8 .96 -.1|-60 .5|40 .4|-.12 0 -40|.12', '8 -12 -10 1.2 .98 .16|-96 .92|_|-.5 0 -60|.26'],
      backfist: ['-6 6 14 .3 .92 -.06|60 .4|90 .4|-.1|.14|110', '-8 -20 -6 -.9 1 .12|_|-104 1|-.52 .1 -60|.12'],
      palm: ['-18 -16 14 .8 .8 -.24|40 .4|30 .4|-.44|.3', '16 -14 -14 -.2 .86 .2|_|_|-.8 .06 -60|.44'],
      sidekick: ['-4 8 0 .6 1 -.04|100 .4|-60 .5|-.02 .72 60|.02', '-56 -20 44 .8 .98 .04|-130 1|60 .9|_|-.06 .03 -50'],
      roundhouse: ['6 -6 -8 -1 .98 -.04|-120 .9|60 .8|-.4 .16 -50|.04', '-62 -16 52 -1 .98 .02|-150 1|110 .8|_|-.06 .04 -50'],
      axe: ['-20 -20 10 -.2 1.02 0|-110 1|110 .9|.34 1.9 90|0 .04 -40', '18 -6 -8 -.6 .82 .16|-120 1|-70 .9|_|-.2'],
    },
    mano: ['-14 -12 10 .8 .92 -.14|-70 .5|50 .4|-.2 0 -40|.2', '10 -14 -10 -1 .96 .18|_|-104 1|-.56 0 -60|.26'],
    piede: ['-4 0 0 .7 1 -.04|-110 .9|80 .8|-.2 .4 -40|.02', '-54 -18 46 -.8 .98 .02|-140 1|90 .9|_|-.06 .03 -50'],
    magia: ['-22 -18 10 .9 .96 -.14|-130 .9|-40 .5|-.3|.16', '10 -12 -10 -1 .98 .16|_|-110 1|-.5 0 -60|.24'], coda: '-8 -10 2 .8 1 .04|-60 .6|90 .8', scivola: .5,
  },
  // elettrico: snodato, busto indietro, mani aperte, colpi a frusta
  volt: {
    m: {
      jab: ['-26 14 22 -1 .74 -.2|20 .8|30 .5|-.4|.5 0 24', '26 -16 -20 1.25 .8 .26|-140 .74|_|-.7 0 -50|.4'],
      cross: ['-30 20 30 1.2 .7 -.24|-20 .4|50 .9|-.36|.6 0 26', '40 -14 -30 -1.3 .78 .3|_|-160 .8|-.6 .16 -60|.5'],
      hook: ['20 30 -20 1.4 .56 -.2|-130 .8|30 .6|-.6|.46', '6 -20 -4 -1.4 .8 .24|_|-120 .5|-.5 .1 -60|.54'],
      lowkick: ['-20 20 10 1 .7 -.1|80 .5|-30 .7|-.56 .3 -40|.2', '-34 24 26 -1 .78 0|-120 .8|100 .5|_|-.1'],
      frontkick: ['-20 30 16 .4 .86 -.14|-60 .4|30 .4|-.1 .7 0|.08', '-50 -20 44 -.6 .88 .06|-150 .8|150 .7|_|-.06'],
      spinheel: ['20 24 -10 .8 .6 0|-50 .7|80 .4|-.2 .2|.2|170', '-60 -20 50 -.7 .9 .04|-150 .9|60 .8|_|-.06'],
    },
    mano: ['-24 18 20 1.2 .7 -.2|-40 .5|40 .8|-.4|.54 0 24', '32 -14 -24 -1.25 .8 .28|_|-150 .8|-.62 .1 -60|.48'],
    piede: ['-20 24 14 .8 .74 -.1|-70 .6|60 .5|-.4 .4 -20|.16', '-46 -10 40 -.8 .86 .04|-140 .8|120 .6|_|-.08'],
    magia: ['-34 -10 26 1.1 .72 -.2|-150 .9|60 .5|-.4|.6 0 24', '30 -10 -24 -1.2 .8 .28|_|-160 .9|-.66 .1 -60|.5'], coda: '-24 16 18 1 .78 -.04|-30 .9|20 .9', scivola: 1.6,
  },
  // tai chi: cerchi larghi, peso basso, si alza su una gamba come una gru
  oryn: {
    m: {
      elbow: ['-6 0 4 1.1 .66 -.2|50 .3|110 .8|-.56|.36', '_ -6 -8 _ _ _|_|84 .4|-.7|_'],
      backfist: ['6 4 0 .4 .62 -.1|40 .6|140 .6|-.4|.3|90', '-6 -4 4 -.8 .7 .14|_|-94 .9|-.62|.3'],
      palm: ['-14 -4 8 .9 .6 -.28|-60 .5|60 .4|-.6|.24 .1 20', '14 -2 -8 -.1 .62 .26|_|_|-.86|.6'],
      frontkick: ['0 0 0 .6 1 0|150 .7|40 .7|.04 .86 -20|0', '-20 -8 16 -.2 .98 .04|-110 .9|130 .9|_|-.04'],
      lowkick: ['8 6 0 .9 .58 -.1|-40 .8|130 .7|-.6|.26', '-10 0 8 -.8 .6 -.06|-90 .9|140 .7|_|-.2'],
      flipkick: ['40 30 -10 .4 .46 0|-60 .9|-20 .9|-.4|.36', '_|_|_|_|_'],
    },
    mano: ['-8 0 6 1 .62 -.22|-60 .5|100 .7|-.6|.3', '10 0 -6 -.9 .66 .2|_|-90 .8|-.78|.5'],
    piede: ['4 2 0 .8 .8 -.04|-70 .8|130 .7|-.2 .5 -10|.06', '-30 -6 24 -.6 .92 .02|-110 .9|130 .9|_|-.08'],
    magia: ['-10 -6 6 .7 .6 -.2|-110 .9|110 .9|-.62|.34', '14 0 -8 -.4 .6 .22|_|-60 .7|-.84|.56'], coda: '0 4 0 .6 .68 .02|60 .5|110 .7', scivola: .8,
  },
  // bestia: mani a terra, salta fuori dall'accucciata, graffia tornando indietro
  mirta: {
    m: {
      hook: ['66 30 -60 1.2 .44 -.16|-90 1|20 1|-.76 0 -30|.36', '44 -14 -44 -1.3 .6 .28|_|-60 1|-.96 .1 -60|.5'],
      elbow: ['60 34 -56 1 .42 -.24|70 .4|24 1|-.8 0 -40|.3', '_ -10 -30 _ _ _|_|10 1|-.9 .1 -60|_'],
      flipkick: ['70 30 -66 .3 .42 -.1|10 1|30 1|-.7 0 -40|.3', '_|_|_|_|_'],
      lowkick: ['60 24 -56 1.1 .42 -.16|0 1|40 1|-.8 0 -30|.26', '56 20 -56 -.8 .46 -.1|-14 1|34 1|_|-.14'],
      spinheel: ['70 20 -30 .6 .5 0|6 1|26 1|-.6 .1 -30|.16|140', '80 0 -70 -.4 .74 0|10 1|-20 1|_|-.06'],
      axe: ['30 30 -10 .4 .6 -.1|20 .9|40 .9|.2 1.2 60|-.04', '56 24 -50 -.4 .56 .16|-70 1|30 1|_|-.4 0 -30'],
    },
    mano: ['64 30 -58 1.1 .44 -.18|-80 1|20 1|-.78 0 -34|.34', '46 -10 -44 -1.2 .58 .26|_|-50 1|-.94 .1 -60|.48'],
    piede: ['62 24 -56 .9 .46 -.12|6 1|34 1|-.7 .1 -30|.22', '60 10 -56 -.6 .56 0|0 1|30 1|_|-.1'],
    magia: ['70 34 -66 .4 .42 -.1|0 1|30 1|-.8|.4', '40 -20 -46 -1.1 .66 .22|_|-80 1|-.9 .06 -60|.5'], coda: '62 26 -60 .5 .5 .02|0 1|28 1', scivola: 1.2,
  },
  // samurai: fermo e raccolto, poi il taglio attraversa tutto il quadro e la lama resta tesa
  kenji: {
    m: {
      fendente: ['10 8 -10 -1.2 .7 -.16|170 .5|150 .5|-.6|.44|0 0 262', '46 20 -30 -1.2 .56 .24|_|-90 .7|-.9 0 -40|.6'],
      risalita: ['56 30 -44 1.2 .5 -.14|-60 .8|-10 .5|-.76 0 -30|.44|0 0 -96', '-16 -14 6 -1 .9 .2|_|-70 .8|-.6 0 -56|.36'],
      mulinello: ['34 24 -10 1.2 .5 -.1|-70 .7|-50 .6|-.6|.5|150 0 -110', '44 10 -30 -1.1 .54 .3|_|-110 .9|-.96 0 -50|.62'],
      frontkick: ['10 10 -6 .8 .8 -.12|-60 .8|-20 .5|-.1 .56 10|.1|0 0 -80', '-26 0 18 .4 .88 .08|-80 .9|20 .5|_|-.02|0 0 -100'],
      knee: ['26 16 -12 .9 .66 -.18|-70 .8|60 .7|-.6 0 -30|.34|0 0 -80', '-8 0 0 -.4 _ _|-110 .9|60 .6|_|.14|0 0 -120'],
      sidekick: ['16 20 -8 .8 .74 -.08|-50 .8|80 .4|-.1 .6 20|.1|0 0 -70', '-54 -6 46 .8 .88 .06|-140 .9|-50 .8|_|-.1|0 0 -150'],
    },
    mano: ['24 14 -16 1.2 .64 -.18|-80 .5|70 .5|-.64|.44|0 0 -90', '36 6 -24 -1.2 .64 .26|_|-96 .7|-.86 0 -40|.58'],
    piede: ['20 16 -8 .8 .72 -.1|-60 .8|60 .5|-.4 .3 0|.2|0 0 -80', '-40 -4 30 .2 .84 .06|-120 .9|-20 .6|_|-.06|0 0 -130'],
    magia: ['40 24 -30 1.25 .5 -.2|-70 .6|-40 .5|-.7 0 -30|.5|0 0 -110', '40 8 -26 -1.2 .56 .28|_|-100 .9|-.94 0 -46|.62'], coda: '14 6 -8 .4 .7 .1|40 .6|50 .5|_|_|0 0 60', scivola: .4,
  },
  // onda: colpi che cominciano dai piedi e finiscono in un arco, mai una linea dritta
  marea: {
    m: {
      backfist: ['24 30 -10 .4 .6 -.1|-20 .8|20 .8|-.3|.3|70', '-30 -30 -16 -.8 .84 .14|_|-150 1|-.7 0 -60|.2'],
      cross: ['-30 -20 -14 1.2 .72 -.2|-140 .9|120 .8|-.5|.4 0 20', '30 24 -20 -1.2 .76 .26|_|-170 .96|-.84 .1 -60|.44'],
      palm: ['-34 -30 -20 .6 .7 -.26|-160 .9|-120 .9|-.5|.36 .06 20', '40 30 -30 -.4 .7 .22|_|_|-.9 .12 -60|.5'],
      roundhouse: ['30 30 0 -.8 .68 -.04|-90 .9|-120 .9|-.6 .1 -40|.16', '-70 -30 40 -1.1 .9 0|-170 1|50 .9|_|-.1 0 -40'],
      lowkick: ['20 24 0 1.1 .56 -.1|-130 1|100 .9|-.7|.24', '-40 -20 10 -.8 .56 -.1|-170 .96|90 .9|_|-.24'],
      flipkick: ['50 40 -20 .4 .46 0|-140 1|-110 1|-.4|.4', '_|_|_|_|_'],
    },
    mano: ['-20 -16 -10 1 .66 -.2|-140 .9|100 .8|-.5|.4', '20 20 -20 -1.1 .74 .24|_|-160 .96|-.84 .08 -60|.44'],
    piede: ['26 26 0 .6 .66 -.06|-120 .95|-90 .9|-.5 .1 -40|.2', '-60 -26 34 -.9 .84 0|-168 1|70 .9|_|-.12'],
    magia: ['30 34 -10 .8 .5 -.2|-60 .9|-30 .9|-.7|.4', '-10 -24 -20 -1.1 .84 .2|_|-160 1|-.76 0 -60|.4'], coda: '-16 -14 -8 .7 .86 .02|-120 .9|140 .8', scivola: 1.8,
  },
  // lottatore: pose per il pubblico, petto e braccia enormi
  toro: {
    m: {
      cross: ['-20 -22 8 1.35 .82 -.2|-110 .8|100 .7|-.46|.46', '36 10 -20 -1.3 .74 .28|_|-120 .6|-.76 0 -40|.6'],
      hook: ['-10 -14 0 1.45 .78 -.22|-130 1|80 1|-.5|.46', '20 20 -6 -1.4 .76 .26|_|-130 .56|-.66 0 -40|.6'],
      palm: ['-30 -30 -10 .1 .92 -.26|-100 1|100 1|-.5|.4', '44 20 -34 -.1 .66 .28|_|_|-.88 0 -40|.62'],
      knee: ['-10 -10 0 .2 .8 -.2|120 1|130 1|-.6 0 -20|.34', '-24 -26 -10 0 _ _|-120 .56|128 .56|_|.12'],
      frontkick: ['-16 -10 6 .2 .92 -.1|-126 .56|130 .56|-.06 .7 30|.06', '-34 -20 26 0 .92 .08|-110 .96|100 .9|_|-.04'],
      sidekick: ['20 26 -10 1 .7 -.1|-60 .5|130 .5|-.3 .3 10|.12', '-60 -14 50 .9 .84 .1|-126 .56|-40 .9|_|-.12'],
    },
    mano: ['-18 -20 4 1.35 .8 -.22|-120 .9|96 .8|-.5|.44', '30 14 -16 -1.3 .74 .28|_|-126 .56|-.76 0 -40|.6'],
    piede: ['0 0 0 .6 .84 -.1|-120 .56|128 .56|-.2 .4 10|.1', '-46 -16 38 .4 .88 .08|-116 .9|60 .9|_|-.08'],
    magia: ['-30 -28 -8 .2 .92 -.2|-130 .9|140 .9|-.5|.44', '46 24 -30 -.6 .62 .28|_|-120 .6|-.86|.62'], coda: '-16 -16 4 .2 .9 0|-126 .56|128 .56', scivola: 1,
  },
  // re: non si piega mai, muove un braccio solo e il mantello fa il resto
  azrak: {
    m: {
      backfist: ['-6 -6 0 .8 1 -.06|60 .34|-20 .9|-.2|.2|50', '4 -10 -10 -1.2 1 .12|_|-60 1|-.44 0 -30|.36'],
      hook: ['-12 -10 6 1.4 .98 -.1|-96 1|30 .9|-.24|.24', '16 -4 -14 -1.4 .94 .2|_|-50 1|-.56 0 -36|.44'],
      hammer: ['-20 -18 -6 -.6 1.04 -.08|186 1|170 .8|-.2 0 -20|.22', '40 14 -30 -1 .72 .18|_|_|-.6 0 -30|.5'],
      sidekick: ['-6 0 0 .4 1.02 0|-30 .94|30 .94|.06 .74 40|0', '-26 -10 20 .4 1 .04|-44 1|-20 1|_|-.04'],
      roundhouse: ['4 0 -6 -.9 1 -.04|-40 1|20 1|-.3 .2 -30|.04', '-40 -12 32 -1 1 0|-70 1|-30 1|_|-.06'],
      axe: ['-14 -10 4 0 1.04 0|-60 1|60 1|.3 1.8 80|0', '14 -8 -20 -.4 .86 .14|-80 1|80 1|_|-.24'],
    },
    mano: ['-10 -8 4 1.2 1 -.08|-90 1|26 .9|-.22|.22', '12 -6 -12 -1.3 .96 .16|_|-56 1|-.5 0 -30|.4'],
    piede: ['-4 -2 0 .5 1.02 -.02|-40 1|34 1|-.1 .5 10|.02', '-32 -10 26 -.4 1 .02|-64 1|-24 1|_|-.05'],
    magia: ['-16 -12 -4 0 1.02 -.06|-150 .96|150 .96|-.2|.2', '10 -8 -14 -1.2 .98 .14|_|-70 1|-.46|.4'], coda: '-6 -6 -4 .4 1 .04|-40 .94|40 .94', scivola: .3,
  },
  // cacciatrice: schiocca il braccio come una frusta, un ginocchio quasi a terra
  zaira: {
    m: {
      backfist: ['34 20 -24 .5 .54 -.14|30 .6|60 .9|-.7 0 -40|.4|60', '-24 -16 4 -1 .74 .1|_|-40 .4|-.5|.56 0 14'],
      elbow: ['50 24 -44 1.1 .5 -.24|84 .3|80 1|-.86 0 -50|.36', '_ -6 -24 _ _ _|_|-30 .4|-.94 0 -56|_'],
      palm: ['40 34 -30 .8 .46 -.24|-40 .5|-10 .5|-.76 0 -50|.36', '30 -16 -30 .1 .6 .26|_|_|-1 0 -60|.5'],
      sidekick: ['44 26 -30 .8 .6 -.1|40 .8|100 .9|-.3 .3|.14', '-40 10 34 1 .8 .06|-140 .7|94 1|_|-.14 0 -20'],
      lowkick: ['36 10 -30 1.1 .5 -.14|-140 .8|90 1|-.8 0 -40|.3', '10 10 -10 -.8 .52 -.1|-150 .8|50 1|_|-.24 0 -20'],
      axe: ['-24 -24 -10 .2 .94 -.04|-140 1|160 1|.3 1.7 80|0 0 -30', '46 20 -40 -.4 .58 .2|-120 .9|30 1|_|-.36 0 -40'],
    },
    mano: ['42 24 -34 1 .5 -.2|-50 .5|76 1|-.8 0 -46|.38', '14 -8 -20 -1.1 .64 .2|_|-36 .4|-.84 0 -50|.54'],
    piede: ['38 20 -28 .9 .56 -.12|-120 .8|96 1|-.5 .1 -30|.24', '-24 6 20 -.4 .72 .04|-144 .8|84 1|_|-.2 0 -20'],
    magia: ['44 26 -40 -.9 .5 -.18|-120 .9|60 1|-.84 0 -44|.4', '-10 -16 -10 -1 .74 .18|_|-130 .8|-.7|.5'], coda: '20 10 -20 .8 .62 0|-120 .6|70 1', scivola: .9,
  },
  // marionetta: si affloscia, poi un filo lo strattona; gomiti alti, mani morte
  fosco: {
    m: {
      backfist: ['44 50 50 .3 .8 -.04|10 .96|20 .96|-.1|.12|100', '-24 -30 -30 -.7 1.02 .1|_|160 .6|-.4 .12 -70|.1 0 -30'],
      hook: ['50 46 56 .8 .76 -.1|-20 .9|140 .5|-.16|.16', '-10 -30 -34 -1.2 1.02 .14|_|150 .56|-.34 .2 -70|.2'],
      palm: ['56 60 60 .2 .72 -.16|0 1|10 1|-.2|.2', '-14 -40 -40 -.1 1 .2|_|_|-.5 .24 -80|.16 0 -40'],
      frontkick: ['50 50 50 .4 .9 -.04|4 1|14 1|-.02 .3 -50|.06', '-44 -34 -10 -.2 1.02 0|-150 .6|158 .6|_|-.04 .05 -50'],
      spinheel: ['50 50 40 .5 .8 0|0 1|10 1|-.1 .1|.1|120', '-50 -30 -20 -.5 1 0|-160 .7|170 .7|_|-.06 .05 -50'],
      sidekick: ['46 50 50 .6 .86 -.02|140 .5|0 1|0 .5 -40|.02', '-66 -20 -20 .7 1 0|-156 .6|-80 .6|_|-.08 .05 -50'],
    },
    mano: ['50 50 54 .5 .76 -.08|-10 .94|130 .5|-.16|.16', '-14 -32 -34 -.9 1.02 .14|_|152 .56|-.4 .18 -70|.16 0 -30'],
    piede: ['48 50 50 .5 .86 -.02|4 1|10 1|-.06 .3 -50|.06', '-52 -28 -16 -.2 1.01 0|-154 .6|160 .6|_|-.06 .05 -50'],
    magia: ['50 54 56 .2 .76 -.06|10 1|14 1|-.12|.14', '-20 -34 -36 -.7 1.04 .06|_|166 .7|-.2 .1 -70|.12 .06 -50'], coda: '24 34 30 .3 .94 .02|110 .6|90 .6', scivola: 2.2,
  },
  // pugile: schiva sotto, rientra col fianco, l'altra mano non lascia mai la mascella
  sahir: {
    m: {
      jab: ['10 30 14 .4 .68 -.1|138 .34|120 .34|-.44 0 -20|.4', '14 16 0 1.35 .74 .2|140 .34|_|-.72 0 -46|.46'],
      cross: ['34 40 -4 1.3 .56 -.12|120 .3|80 .5|-.5|.5', '40 16 -10 -1.35 .66 .3|_|134 .34|-.74 0 -64|.56'],
      hook: ['40 46 -14 1.45 .5 -.06|20 .42|130 .34|-.5|.56', '0 24 10 -1.45 .74 .22|_|138 .34|-.54 .04 -76|.54'],
      knee: ['30 34 -6 .9 .62 -.16|124 .4|116 .6|-.6 0 -30|.34', '-6 20 10 -.6 _ _|130 .34|40 .6|_|.14'],
      lowkick: ['4 30 14 1 .66 -.08|134 .34|126 .36|-.6 .1 -30|.26', '-20 26 24 -.8 .7 0|-40 .7|136 .34|_|-.08'],
      roundhouse: ['14 34 10 .9 .68 -.04|132 .34|124 .36|-.56 .1 -30|.22', '-44 14 44 -1.1 .84 .04|-70 .8|138 .34|_|-.08'],
    },
    mano: ['34 42 -8 1.35 .54 -.1|60 .36|130 .34|-.5|.52', '24 20 -2 -1.4 .68 .26|_|136 .34|-.68 0 -70|.56'],
    piede: ['14 32 8 .9 .66 -.08|132 .34|124 .36|-.56 .1 -30|.26', '-34 18 34 -.8 .8 .02|-56 .76|138 .34|_|-.08'],
    magia: ['40 46 -10 1.4 .48 -.12|-30 .5|130 .34|-.56|.56', '34 14 -10 -1.4 .6 .28|_|134 .34|-.8 0 -60|.6'], coda: '20 36 4 .6 .62 .04|136 .34|122 .36', scivola: 1.1,
  },
  // rockstar: chitarra come un'ascia, ginocchio a terra, testa che scuote i capelli
  dissa: {
    m: {
      risalita: ['56 30 20 1.2 .5 -.1|-70 .9|-30 .7|-.7 0 -40|.54|0 0 -110', '-34 -26 -20 -.8 .86 .16|_|160 .9|-.7|.44 0 20'],
      fendente: ['-34 -30 -26 -.4 .96 -.14|200 .9|180 .7|-.3 .3 -60|.24|0 0 250', '60 34 30 -.9 .54 .2|_|-50 1|-.8 0 -50|.56'],
      mulinello: ['20 20 30 1.1 .54 -.08|-90 .8|-70 .7|-.7|.6|160 0 -120', '10 -10 34 -1 .52 .24|_|-150 1|-1 0 -50|.66'],
      sidekick: ['-20 -10 20 .7 .8 -.1|10 .5|60 .6|-.1 .6 30|.1', '-66 -24 -30 .9 .82 .06|20 .5|-150 1|_|-.14'],
      frontkick: ['30 30 40 .4 .78 -.1|0 .5|40 .7|-.2 .5 -10|.1', '-56 -30 -20 0 .84 .04|0 .5|164 1|_|-.1'],
      roundhouse: ['30 26 40 -.9 .64 -.06|-20 .6|-90 .9|-.7 .1 -40|.3', '-74 -20 -10 -1.1 .84 .02|-20 .6|-160 1|_|-.14'],
    },
    mano: ['-24 -14 -20 1.1 .8 -.16|-60 .7|120 .9|-.5|.5 0 24', '40 24 30 -1.1 .62 .22|_|-140 1|-.84 0 -50|.56'],
    piede: ['20 20 36 .5 .74 -.08|0 .5|50 .7|-.4 .3 -20|.16', '-64 -24 -20 -.2 .84 .04|0 .5|-156 1|_|-.12'],
    magia: ['-40 -30 -30 .3 .72 -.12|20 .5|176 1|-.7|.6', '34 26 40 -1 .54 .2|_|-150 1|-.94 0 -50|.62'], coda: '-24 -10 24 .5 .74 0|10 .5|60 .8', scivola: 1.5,
  },
  // orologio: gambe unite, braccia dritte come lancette, si muove a scatti di quadrante
  ora: {
    m: {
      jab: ['0 0 0 -1 1 -.04|0 1|180 1|-.06|.08', '4 -4 -4 1.25 1 .14|-90 1|_|-.3 0 -50|.1'],
      backfist: ['0 0 0 .4 1 0|180 1|0 1|-.06|.06|90', '0 -6 0 -1 1.02 .1|_|-90 1|-.24 .16 -70|.04 .04 -50'],
      palm: ['-6 -4 0 .8 .96 -.12|-150 1|150 1|-.1|.1', '10 -8 -8 -.1 .98 .18|_|_|-.5 .2 -70|.14 0 -30'],
      roundhouse: ['0 0 0 -1 1.02 0|180 1|0 1|-.2 .1 -60|0 .04 -50', '-60 0 56 -1 1.02 0|-150 1|30 1|_|-.02 .06 -56'],
      sidekick: ['0 0 0 .7 1.02 0|90 1|-90 1|0 .8 60|0 .04 -50', '-62 0 60 .8 1.02 0|-150 1|118 1|_|-.03 .06 -56'],
      flipkick: ['20 10 0 .2 .7 0|-90 1|90 1|-.1|.1', '_|_|_|_|_'],
    },
    mano: ['-4 0 0 1 1 -.06|-90 1|180 1|-.08|.08', '6 -6 -6 -1.1 1.01 .14|_|-90 1|-.36 .1 -60|.1 0 -30'],
    piede: ['0 0 0 .6 1.02 0|180 1|90 1|-.06 .4 -40|0 .04 -50', '-50 0 50 -.4 1.02 0|-150 1|90 1|_|-.02 .06 -56'],
    magia: ['0 0 0 .2 1.02 0|180 1|180 1|-.05|.06', '4 -6 -4 -1.1 1.02 .1|_|-90 1|-.2 .1 -60|.06 .04 -50'], coda: '0 0 0 .6 1 0|-90 1|90 1', scivola: 0,
  },
};

type K = [number, string, P | string];
type Azione = { a: [number, number]; limb: Limb; also?: Limb };
/** le mosse che si possono personalizzare, cercate per animazione */
const AZIONI = new Map<string, Azione>(Object.values(MOVES).map((m) => [m.clip, m as Azione]));
/** le tecniche: si carica a modo proprio, il gesto resta riconoscibile */
const MAGIE = new Set(['lancio', 'scaglia', 'pugnodrago', 'terremoto', 'ombra', 'turbine', 'artiglio', 'carica', 'alcielo']);
/** gli spostamenti prendono solo il portamento delle braccia e della testa */
const PASSI = new Set(['scatto', 'balzo', 'stacco', 'caduta', 'accucciato']);
export const haGesto = (id: string) => AZIONI.has(id) || MAGIE.has(id) || PASSI.has(id);

const MEDIO: Build = { leg: 92, torso: 58, arm: 66, bulk: 1, sho: 14, head: 16 };
const PIEDE = (l: Limb) => l === 'anN' || l === 'anF' || l === 'knN';
const punto = (j: Joints, p: Pose, l: Limb) => (l === 'arma' ? { x: j.haN.x + Math.sin((p.wp * Math.PI) / 180) * 80, y: j.haN.y + Math.cos((p.wp * Math.PI) / 180) * 80 } : j[l]);
const mano = (l: Limb): 'haN' | 'haF' | 'elN' | null => (l === 'arma' || l === 'haN' ? 'haN' : l === 'haF' ? 'haF' : l === 'elN' ? 'elN' : null);

/** le gambe non si staccano dal bacino e un piede a terra resta a terra */
function reggi(p: Pose) {
  if (Math.abs(p.rot) > 5) return;
  p.hy = Math.min(p.hy, 1.06);
  for (const [x, y] of [['nx', 'ny'], ['fx', 'fy']] as const) {
    if (p[y] > 0.12) continue;
    const dy = p.hy - p[y] - 0.08, m = Math.sqrt(Math.max(0.0016, 0.98 - dy * dy));
    p[x] = clamp(p[x], p.hx - m, p.hx + m);
  }
  // le mani si appoggiano a terra, non ci entrano
  for (let n = 0; n < 8; n++) { const j = solve(p, MEDIO); let ok = true; if (j.haN.y > 0) { p.rN = Math.max(0.3, p.rN - 0.09); ok = p.rN <= 0.3; } if (j.haF.y > 0) { p.rF = Math.max(0.3, p.rF - 0.09); ok &&= p.rF <= 0.3; } if (ok) break; }
}
/** qualunque cosa faccia il corpo, il colpo arriva dove arrivava: conta per le distanze e per l'equilibrio */
function mira(p: Pose, rif: Pose, az: Azione) {
  const R = solve(rif, MEDIO);
  for (let giro = 0; giro < 6; giro++) {
    reggi(p);
    for (const l of az.also ? [az.limb, az.also] : [az.limb]) {
      const q = mano(l); if (!q || q === 'elN') continue;
      const j = solve(p, MEDIO), s = q === 'haN' ? j.shN : j.shF, k = Math.cos((p.rot * Math.PI) / 180), z = Math.sin((p.rot * Math.PI) / 180), x0 = R[q].x - s.x, y0 = R[q].y - s.y, x = x0 * k + y0 * z, y = y0 * k - x0 * z, r = Math.hypot(x, y) / MEDIO.arm;
      const [A, L] = q === 'haN' ? (['aN', 'rN'] as const) : (['aF', 'rF'] as const); let a = (Math.atan2(x, y) * 180) / Math.PI; while (a < p[A] - 180) a += 360; while (a > p[A] + 180) a -= 360;
      p[A] = a; p[L] = clamp(r, 0.3, 1);
    }
    const j = solve(p, MEDIO), a = punto(j, p, az.limb), b = punto(R, rif, az.limb), ex = b.x - a.x, ey = b.y - a.y;
    if (Math.hypot(ex, ey) < 5) break;
    p.hx += clamp(ex / MEDIO.leg, -0.16, 0.16) * 0.7; if (!PIEDE(az.limb) || az.limb === 'knN') p.hy = clamp(p.hy - (ey / MEDIO.leg) * 0.5, 0.3, 1.06);
  }
  reggi(p);
}

/** colpo scritto per la mano vicina, rovesciato quando colpisce quella lontana */
const specchia = (p: P): P => { const o = { ...p }; delete o.aN; delete o.rN; delete o.aF; delete o.rF; if (p.aN !== undefined) o.aF = p.aN; if (p.rN !== undefined) o.rF = p.rN; if (p.aF !== undefined) o.aN = p.aF; if (p.rF !== undefined) o.rN = p.rF; if (p.tw !== undefined) o.tw = -p.tw; return o; };
const senza = (p: P, ...k: (keyof Pose)[]): P => { const o = { ...p }; for (const x of k) delete o[x]; return o; };
const verso = (a: Pose, b: P, q: number): Pose => { const o = { ...a }; for (const k in b) { const x = k as keyof Pose; o[x] = a[x] + (b[x]! - a[x]) * q; } return o; };

export function gesto(id: string, chi: string, guardia: Pose, keys: readonly K[]): K[] {
  const G = GESTI[chi]; if (!G) return [...keys];
  // pose intere della mossa di base
  let q = guardia; const B = keys.map(([t, e, d]) => { q = typeof d === 'string' ? { ...guardia, yaw: d === 'G' ? 360 : 0, rot: d === 'R' ? -360 : 0 } : { ...q, ...d }; return { t, e, d, p: q }; });
  const coda = leggi(G.coda), fine = B[B.length - 1], az = AZIONI.get(id);
  if (PASSI.has(id)) return B.map(({ t, e, d, p }) => { if (typeof d === 'string') return [t, e, d]; const k = verso(p, senza({ aN: coda.aN, aF: coda.aF, rN: coda.rN, rF: coda.rF, tw: coda.tw }), 0.55); k.lean += (coda.lean ?? 0) * 0.12; reggi(k); return [t, e, k]; });
  if (!az) {
    const [c0, c1] = G.magia.map(leggi), su = id === 'alcielo', ferma = id === 'carica' || su;
    return B.map(({ t, e, d, p }, i) => {
      if (typeof d === 'string') return [t, e, d];
      const n = i === 0 ? (ferma ? verso(p, senza(c0, 'yaw', 'rot', 'wp', 'nx', 'fx'), su ? 0.35 : 0.7) : { ...verso(verso(p, senza(c0, 'yaw', 'rot', 'aN', 'rN', 'aF', 'rF', 'hy'), 0.7), { aN: c0.aN, rN: c0.rN, aF: c0.aF, rF: c0.rF, hy: c0.hy }, id === 'pugnodrago' ? 0.7 : id === 'lancio' ? 0.55 : 0.3), yaw: p.yaw }) : verso(p, senza(c1, 'aN', 'rN', 'hx', 'yaw', 'rot', 'wp', ...(ferma || id === 'turbine' ? (['aF', 'rF', 'lean', 'hy', 'nx', 'fx'] as const) : [])), id === 'terremoto' ? 0.3 : 0.6);
      reggi(n); return [t, e, n];
    });
  }
  const piede = PIEDE(az.limb), sua = G.m[id], lon = az.limb === 'haF', aria = id.startsWith('air'), basso = id === 'sweep' || id === 'slide', giro = id === 'flipkick';
  let [c, k] = (sua ?? (piede ? G.piede : G.mano)).map(leggi);
  if (!sua) {
    if (lon) { c = specchia(c); k = specchia(k); }
    const via: (keyof Pose)[] = ['yaw', 'rot', ...(az.limb === 'arma' ? [] : ['wp' as const])];
    if (aria || basso || id === 'flyknee') via.push('hy', 'hx', 'nx', 'ny', 'tN', 'fx', 'fy', 'tF');
    if (piede) via.push('nx', 'ny', 'tN');
    c = senza(c, ...via); k = senza(k, ...via, 'nx', 'ny', 'tN', 'wp');
    if (az.also) { delete k.aF; delete k.rF; delete k.aN; delete k.rN; }
    if (basso) { delete k.lean; delete k.bend; }
  }
  if (giro) { const x = leggi(G.piede[1]); k = { tw: x.tw, head: x.head }; }
  const n1 = B.findIndex((x) => x.t >= az.a[0]), prima = B[Math.max(0, n1 - 1)], colpo = B[n1], [a0, a1] = az.a, forza = sua ? 1 : 0.8;
  const car = verso(prima.p, c, forza); if (c.yaw === undefined) car.yaw = prima.p.yaw;
  const snap = Math.max(3, a0 - 3), su = Math.max(2, Math.round(snap * 0.6)), teso = { ...car, hy: car.hy - 0.025, hx: car.hx - 0.03, lean: car.lean + (car.lean > 0 ? 3 : -3), tw: car.tw * 1.06 };
  reggi(car); reggi(teso);
  const out: K[] = [[su, 'o', car], [snap, 'io', teso]];
  const pieno = verso(colpo.p, k, forza); if (k.yaw === undefined) pieno.yaw = colpo.p.yaw; if (!giro && !aria && id !== 'flyknee') mira(pieno, colpo.p, az); else reggi(pieno);
  const sale = giro || id === 'uppercut' || id === 'risalita'; // chi sale passa dal basso all'alto mentre colpisce
  out.push([sale ? colpo.t : a0, sale ? 'i' : 'o', pieno]);
  // la posa finale resta tenuta, con un piccolo assestamento
  let ult = pieno, tt = a0;
  for (let i = n1 + 1; i < B.length - 1; i++) {
    const x = B[i], y = B[i - 1]; const n = { ...ult };
    if (x.t <= a1 + 6 || giro) for (const f in n) { const g = f as keyof Pose; n[g] = ult[g] + (x.p[g] - y.p[g]); } else Object.assign(n, verso(x.p, senza(coda, 'hy', 'wp'), 0.5));
    if (!giro) { reggi(n); if (x.t <= a1) mira(n, x.p, az); }
    out.push([x.t, x.e, n]); ult = n; tt = x.t;
  }
  if (typeof fine.d !== 'string') { out.push([fine.t, fine.e, verso(fine.p, { aN: coda.aN, aF: coda.aF, tw: coda.tw }, 0.5)]); return out; }
  const r = fine.t - tt, s = G.scivola, y = ult.yaw;
  if (r > 9 && !giro) {
    const h = { ...ult, lean: ult.lean + 2.4 * s, bend: ult.bend + 2 * s, head: ult.head + 3 * s, tw: ult.tw * (1 + 0.05 * s), hy: ult.hy - 0.012 * s }; reggi(h); out.push([tt + Math.round(r * 0.34), 'o', h]);
  }
  const z = verso({ ...guardia, yaw: y > 180 ? 360 : 0, rot: giro ? -360 : 0 }, senza(coda, ...(giro ? (['hy'] as const) : [])), 0.85); reggi(z);
  out.push([tt + Math.round(r * 0.7), 'io', z], [fine.t, 'io', y > 180 ? 'G' : fine.d]);
  return out;
}
