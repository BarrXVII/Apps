import { ease, lerp, type Ease } from '../core/util';
import { firma, hafirma } from './firme';
import { gesto, haGesto } from './gesti';

/**
 * Una posa, guardando a destra. "N" è il lato vicino a chi guarda, "F" quello lontano.
 * Angoli in gradi: 0 giù, 90 avanti, 180 su. Le braccia sono (angolo, allungamento 0..1),
 * così interpolando descrivono un arco. I piedi e il bacino sono in unità di gamba, y verso l'alto.
 */
export interface Pose {
  hx: number; hy: number;
  lean: number; bend: number; tw: number; head: number;
  aN: number; rN: number; aF: number; rF: number;
  nx: number; ny: number; fx: number; fy: number;
  tN: number; tF: number;
  rot: number; yaw: number; wp: number;
}
export const KEYS: (keyof Pose)[] = ['hx', 'hy', 'lean', 'bend', 'tw', 'head', 'aN', 'rN', 'aF', 'rF', 'nx', 'ny', 'fx', 'fy', 'tN', 'tF', 'rot', 'yaw', 'wp'];

const base: Pose = {
  hx: 0, hy: 0.9, lean: 9, bend: 8, tw: 0.55, head: 2,
  aN: 88, rN: 0.55, aF: 104, rF: 0.68,
  nx: -0.34, ny: 0, fx: 0.3, fy: 0, tN: -6, tF: 0, rot: 0, yaw: 0, wp: 150,
};
export type Style = 'striker' | 'ronin' | 'ombra' | 'selva' | 'gigante' | 'campione' | 'dama' | 'onda' | 'cyber' | 'monaco' | 're' | 'belva' | 'fili' | 'pugile' | 'rock' | 'orologio';
/** Una guardia per lottatore: la sagoma deve bastare a riconoscerlo. Braccia oltre 0 vanno dietro, 0 lungo il corpo. */
export const STANCE: Record<Style, Pose> = {
  // karate: mano avanti aperta, pugno caricato al fianco
  striker: { ...base, hy: 0.84, lean: 6, tw: 0.75, aN: -34, rN: 0.36, aF: 84, rF: 0.74, nx: -0.44, fx: 0.4 },
  // spada tenuta bassa dietro di sé, mano libera sul fianco
  ronin: { ...base, hy: 0.84, lean: 14, bend: 6, tw: 0.85, head: -4, aN: -32, rN: 0.86, aF: 26, rF: 0.5, nx: -0.5, fx: 0.4, tN: -14, wp: -66 },
  // acquattata, braccio tirato indietro in alto pronto a colpire
  ombra: { ...base, hy: 0.68, lean: 26, bend: 14, tw: 0.8, head: -16, aN: -72, rN: 0.8, aF: 34, rF: 0.82, nx: -0.6, fx: 0.46, tN: -24, wp: -40 },
  // bestia: busto basso, braccia larghe, una mano quasi a terra
  selva: { ...base, hy: 0.66, lean: 42, bend: 20, tw: 0.6, head: -34, aN: -22, rN: 0.92, aF: 24, rF: 1, nx: -0.42, fx: 0.5, tN: -20, wp: 30 },
  // gorilla: spalle curve, braccia pesanti che pendono
  gigante: { ...base, hy: 0.84, lean: 20, bend: 26, tw: 0.4, head: -18, aN: 2, rN: 0.94, aF: 22, rF: 0.9, nx: -0.44, fx: 0.4, wp: 20 },
  // petto in fuori, un braccio alto a chiamare il pubblico e uno sul fianco
  campione: { ...base, hy: 0.93, lean: -7, bend: -10, tw: 0.35, head: 4, aN: -22, rN: 0.66, aF: 148, rF: 0.62, nx: -0.36, fx: 0.36, wp: 0 },
  // dritta, una mano dietro la schiena, l'altra che comanda il gelo
  dama: { ...base, hy: 0.97, lean: -4, bend: -4, tw: 0.75, head: 2, aN: -48, rN: 0.44, aF: 58, rF: 0.86, nx: -0.16, fx: 0.22, tN: -10, wp: 40 },
  // danza: un braccio ad arco sopra la testa, l'altro disteso dietro
  onda: { ...base, hy: 0.9, lean: -2, bend: 10, tw: 0.7, head: -4, aN: -62, rN: 0.92, aF: 158, rF: 0.78, nx: -0.36, fx: 0.3, tN: -30, wp: -30 },
  // sciolto e di profilo: mani basse, peso indietro
  cyber: { ...base, hy: 0.86, lean: -6, bend: 14, tw: 0.9, head: 4, aN: -8, rN: 0.78, aF: 34, rF: 0.62, nx: -0.32, fx: 0.42, tN: -16, wp: 10 },
  // una mano dietro la schiena, il palmo avanti
  monaco: { ...base, hy: 0.86, lean: 0, bend: 2, tw: 0.85, head: 0, aN: -54, rN: 0.4, aF: 94, rF: 0.9, nx: -0.34, fx: 0.4, wp: 130 },
  // re: immobile, braccia aperte e basse, mento alto
  re: { ...base, hy: 0.98, lean: -5, bend: -6, tw: 0.5, head: -4, aN: -26, rN: 0.92, aF: 28, rF: 0.92, nx: -0.2, fx: 0.22, wp: -10 },
  // domatrice: il braccio avanti indica la preda, l'altro tiene la frusta in alto dietro la testa
  belva: { ...base, hy: 0.86, lean: -8, bend: 4, tw: 0.8, head: 2, aN: -128, rN: 0.7, aF: 66, rF: 0.98, nx: -0.48, fx: 0.34, tN: -20, wp: -100 },
  // burattinaio: gomiti alti e mani che pendono, come se tirasse fili
  fili: { ...base, hy: 0.96, lean: 10, bend: 22, tw: 0.3, head: 14, aN: 118, rN: 0.72, aF: 74, rF: 0.8, nx: -0.18, fx: 0.2, wp: 60 },
  // pugile di spalla: braccio avanti basso sul ventre, il destro alla mascella, busto girato
  pugile: { ...base, hy: 0.8, lean: -4, bend: 20, tw: 1.05, head: 14, aN: 142, rN: 0.36, aF: 12, rF: 0.5, nx: -0.5, fx: 0.36, tN: -26, wp: 90 },
  // chitarrista: gambe larghissime, busto indietro, strumento di traverso
  rock: { ...base, hy: 0.76, lean: -14, bend: -4, tw: 0.35, head: 16, aN: 10, rN: 0.44, aF: 48, rF: 0.7, nx: -0.56, fx: 0.52, wp: 122 },
  // lancette: un braccio dritto in alto, uno dritto in basso, piedi uniti
  orologio: { ...base, hy: 1, lean: 0, bend: 0, tw: 0.6, head: 0, aN: -10, rN: 0.98, aF: 176, rF: 0.98, nx: -0.12, fx: 0.14, tN: -4, wp: 0 },
};

/** 'S' torna in guardia; 'G' e 'R' anche, ma dopo un giro intero su sé stessi o una capriola all'indietro */
type Key = [number, Ease, Partial<Pose> | 'S' | 'G' | 'R'];
export interface Clip { len: number; keys: Key[]; open?: boolean }
const C = (keys: Key[], open = false): Clip => ({ len: keys[keys.length - 1][0], keys, open });

/** Le mosse. Ogni chiave parte dalla precedente; 'S' torna alla guardia del personaggio. */
export const CLIPS = {
  jab: C([
    [5, 'o', { tw: 0.1, aF: 84, rF: 0.34, hx: -0.05, lean: 3 }],
    [9, 'i', { tw: 1, aF: 93, rF: 1, hx: 0.14, lean: 14, aN: -46, rN: 0.4, fx: 0.42, tN: -24 }],
    [12, 'o', { aF: 91, hx: 0.16, lean: 16 }], [23, 'io', 'S']]),
  cross: C([
    [7, 'o', { tw: 1, aN: 36, rN: 0.34, hx: -0.08, lean: 1, hy: 0.82 }],
    [11, 'i', { tw: -1, aN: 95, rN: 1, hx: 0.26, lean: 24, hy: 0.86, aF: -30, rF: 0.42, fx: 0.48, tN: -48 }],
    [15, 'o', { aN: 91, hx: 0.29, lean: 27 }], [29, 'io', 'S']]),
  hook: C([
    [8, 'o', { tw: 1.1, aN: 6, rN: 0.72, lean: -6, hx: -0.08, hy: 0.84 }],
    [13, 'i', { tw: -1.1, aN: 106, rN: 0.84, aF: -44, rF: 0.6, lean: 22, hx: 0.24, fx: 0.46, tN: -50 }],
    [18, 'o', { aN: 150, rN: 0.6, lean: 30, tw: -1.2 }], [32, 'io', 'S']]),
  uppercut: C([
    [9, 'o', { hy: 0.62, tw: 1, aN: 4, rN: 0.55, lean: 30, hx: 0, head: 6, fx: 0.44 }],
    [14, 'i', { hy: 1.02, tw: -0.8, aN: 158, rN: 1, lean: -8, bend: -10, head: -16, hx: 0.24, ny: 0.1, nx: -0.2, tN: -55, aF: -34, rF: 0.7 }],
    [21, 'o', { aN: 172, hy: 1.05, lean: -14 }], [37, 'io', 'S']]),
  elbow: C([
    [6, 'o', { tw: 0.9, aN: 60, rN: 0.3, lean: 0, hx: -0.06 }],
    [11, 'i', { tw: -1.1, aN: 128, rN: 0.36, aF: -20, rF: 0.5, lean: 22, hx: 0.36, fx: 0.56, hy: 0.8, tN: -40 }],
    [15, 'o', { hx: 0.4, lean: 26 }], [29, 'io', 'S']]),
  backfist: C([
    [6, 'o', { tw: 1, yaw: 70, aN: 70, rN: 0.4, aF: 70, rF: 0.4, hy: 0.84 }],
    [13, 'i', { yaw: 338, tw: -0.4, aN: 88, rN: 1, aF: -70, rF: 0.8, lean: 12, hx: 0.22, nx: 0.3, fx: -0.2 }],
    [18, 'o', { yaw: 360, aN: 74, tw: -0.9, lean: 18 }], [33, 'io', 'G']]),
  palm: C([
    [10, 'o', { tw: 0.3, aN: 62, rN: 0.26, aF: 70, rF: 0.26, lean: -5, hx: -0.14, hy: 0.78 }],
    [15, 'i', { tw: -0.1, aN: 88, rN: 0.98, aF: 97, rF: 0.98, lean: 24, hx: 0.36, fx: 0.66, nx: -0.42, tN: -40, hy: 0.78 }],
    [22, 'o', { hx: 0.4, lean: 27 }], [38, 'io', 'S']], true),
  hammer: C([
    [14, 'o', { aN: 206, rN: 0.92, aF: 200, rF: 0.92, lean: -20, bend: -14, hy: 0.98, hx: -0.1, head: -10 }],
    [20, 'i', { aN: 58, rN: 0.96, aF: 64, rF: 0.96, lean: 46, bend: 24, hy: 0.64, hx: 0.24, fx: 0.62, tN: -44, head: 12 }],
    [28, 'o', { lean: 50, hy: 0.6 }], [46, 'io', 'S']]),
  frontkick: C([
    [7, 'o', { nx: 0.14, ny: 0.56, lean: 2, hx: 0.04, tN: 10, hy: 0.92 }],
    [12, 'i', { nx: 1.12, ny: 0.92, lean: -22, tN: 72, hx: 0.16, aN: -50, rN: 0.8, aF: 40, rF: 0.6, tw: -0.2 }],
    [16, 'o', { nx: 1.15, ny: 0.95 }], [23, 'io', { nx: 0.3, ny: 0.46, lean: -4, tN: 10 }], [32, 'io', 'S']]),
  lowkick: C([
    [6, 'o', { nx: -0.52, ny: 0.2, tw: 0.9, lean: 4 }],
    [11, 'i', { nx: 0.92, ny: 0.3, tw: -0.8, lean: -12, hx: 0.1, tN: 30, aN: -58, rN: 0.85, aF: 60, rF: 0.5 }],
    [15, 'o', { nx: 0.86, ny: 0.36 }], [28, 'io', 'S']]),
  roundhouse: C([
    [9, 'o', { nx: -0.5, ny: 0.5, tw: 1, lean: 8, hy: 0.86, aN: 60, rN: 0.5 }],
    [15, 'i', { nx: 0.98, ny: 1.42, tw: -1, lean: -36, hx: 0.12, hy: 0.95, tN: 46, aN: -64, rN: 0.95, aF: 20, rF: 0.5, tF: 0 }],
    [20, 'o', { nx: 0.86, ny: 1.5, lean: -40 }], [29, 'io', { nx: 0.3, ny: 0.5, lean: -6 }], [39, 'io', 'S']]),
  sidekick: C([
    [9, 'o', { nx: 0.1, ny: 0.74, lean: -8, tw: 0.9, hy: 0.92, aN: 90, rN: 0.4 }],
    [14, 'i', { nx: 1.16, ny: 1.04, lean: -46, hx: 0.16, tN: 64, tw: 0.9, aN: 38, rN: 0.95, aF: -70, rF: 0.8 }],
    [20, 'o', { nx: 1.18, ny: 1.06 }], [28, 'io', { nx: 0.3, ny: 0.5, lean: -10 }], [38, 'io', 'S']]),
  spinheel: C([
    [9, 'o', { yaw: 90, nx: 0, ny: 0.3, hy: 0.82, lean: 12, aN: 70, rN: 0.4, aF: 70, rF: 0.4, tw: 0.6 }],
    [17, 'i', { yaw: 320, nx: 1.02, ny: 1.34, lean: -34, hx: 0.14, hy: 0.95, aN: -40, rN: 0.95, aF: 150, rF: 0.8, tN: 60 }],
    [23, 'o', { yaw: 360, nx: 0.6, ny: 1.2, lean: -28 }], [31, 'io', { nx: 0.1, ny: 0.4, lean: 0 }], [42, 'io', 'G']]),
  axe: C([
    [11, 'o', { nx: 0.5, ny: 1.86, lean: -16, hx: 0.04, hy: 0.96, tN: 80, aN: -56, rN: 0.9, aF: 30, rF: 0.8, tw: -0.4 }],
    [18, 'i', { nx: 0.96, ny: 0.3, lean: 22, hx: 0.24, hy: 0.78, tN: 20, aN: -30, rN: 0.8 }],
    [25, 'o', { ny: 0.05, nx: 0.8, hy: 0.7 }], [41, 'io', 'S']]),
  flipkick: C([
    [8, 'o', { hy: 0.56, lean: 32, aN: -20, rN: 0.8, aF: 0, rF: 0.8, fx: 0.3 }],
    [15, 'i', { hy: 1.4, rot: -100, lean: -20, bend: -16, nx: 0.75, ny: 0.75, fx: 0.4, fy: 0.75, aN: 180, rN: 0.9, aF: 170, rF: 0.9, tN: -30 }],
    [24, 'l', { hy: 1.5, rot: -240, nx: 0.35, ny: 0.85, fx: 0.25, fy: 0.9 }],
    [32, 'l', { hy: 0.7, rot: -360, nx: -0.3, ny: 0, fx: 0.3, fy: 0, lean: 26, aN: 40, rN: 0.6, aF: 60, rF: 0.6 }],
    [44, 'io', 'R']]),
  knee: C([
    [6, 'o', { nx: -0.46, ny: 0.1, hx: -0.02, lean: 12, aN: 110, rN: 0.8, aF: 110, rF: 0.9 }],
    [11, 'i', { nx: 0.22, ny: 0.72, hx: 0.42, hy: 1.02, lean: -14, tN: -50, aN: -48, rN: 0.8, aF: -30, rF: 0.8, fx: 0.22, tF: -30 }],
    [16, 'o', { hx: 0.45 }], [30, 'io', 'S']]),
  sweep: C([
    [8, 'o', { hy: 0.46, lean: 26, nx: -0.6, ny: 0.05, fx: 0.24, tw: 1, aN: -10, rN: 0.8 }],
    [14, 'i', { hy: 0.42, lean: -8, nx: 1.06, ny: 0.07, tw: -0.9, tN: 70, aN: -50, rN: 1, aF: 120, rF: 0.8, hx: 0 }],
    [20, 'o', { nx: 1.0, ny: 0.1 }], [35, 'io', 'S']]),
  airpunch: C([
    [7, 'o', { aN: 205, rN: 0.8, tw: 1, lean: -10, nx: -0.4, ny: 0.35, fx: 0.24, fy: 0.45 }],
    [12, 'i', { aN: 52, rN: 1, aF: -70, rF: 0.8, tw: -1, lean: 38, nx: -0.5, ny: 0.4, fx: 0.1, fy: 0.5 }],
    [18, 'o', { aN: 36 }], [30, 'io', { aN: 70, rN: 0.6, lean: 12 }]]),
  airkick: C([
    [6, 'o', { nx: 0.1, ny: 0.75, fx: 0.0, fy: 0.5, lean: 6, aN: 60, rN: 0.6 }],
    [11, 'i', { nx: 1.05, ny: 0.68, fx: -0.05, fy: 0.42, lean: -26, tN: 60, tF: -40, aN: -60, rN: 0.9, aF: 130, rF: 0.85 }],
    [20, 'o', { nx: 1.08 }], [30, 'io', { nx: 0.2, ny: 0.4, lean: 4 }]]),
  flyknee: C([
    [7, 'o', { hy: 0.72, lean: 26, nx: -0.5, aN: 60, rN: 0.5 }],
    [13, 'i', { hy: 1.2, nx: 0.3, ny: 0.86, hx: 0.3, lean: -8, fx: -0.36, fy: 0.45, tN: -40, tF: -60, aN: -50, rN: 0.8, aF: 150, rF: 0.7 }],
    [21, 'o', { hy: 1.24 }], [36, 'io', 'S']]),
  shoulder: C([
    [7, 'o', { hy: 0.74, lean: 14, tw: 0.8, aN: 70, rN: 0.4, hx: -0.12 }],
    [13, 'i', { hy: 0.72, lean: 40, tw: -1.2, aN: 20, rN: 0.4, aF: -50, rF: 0.7, hx: 0.42, fx: 0.7, nx: -0.4, tN: -50 }],
    [21, 'o', { lean: 44 }], [38, 'io', 'S']]),
  slide: C([
    [6, 'o', { hy: 0.5, lean: -6 }],
    [11, 'i', { hy: 0.26, lean: -48, nx: 0.98, ny: 0.1, fx: 0.4, fy: 0.02, tN: 74, aN: -40, rN: 0.95, aF: 140, rF: 0.8 }],
    [24, 'o', { nx: 1.0 }], [40, 'io', 'S']]),
  // armi
  fendente: C([
    [8, 'o', { aN: 196, rN: 0.8, wp: 235, tw: 1, lean: -10, hx: -0.06 }],
    [13, 'i', { aN: 70, rN: 1, aF: -40, rF: 0.7, wp: 84, tw: -1, lean: 24, hx: 0.24, fx: 0.5, tN: -44 }],
    [18, 'o', { aN: 26, wp: 14, lean: 30 }], [32, 'io', 'S']]),
  risalita: C([
    [7, 'o', { aN: 0, rN: 0.8, wp: -40, tw: 1, lean: 18, hy: 0.76 }],
    [13, 'i', { aN: 112, rN: 1, aF: -30, rF: 0.7, wp: 116, tw: -0.8, lean: 4, hx: 0.22, hy: 0.96, tN: -40 }],
    [18, 'o', { aN: 170, wp: 205, lean: -8 }], [33, 'io', 'S']]),
  mulinello: C([
    [10, 'o', { yaw: 60, aN: 190, rN: 0.7, wp: 240, hy: 0.76, lean: 10, tw: 1 }],
    [18, 'i', { yaw: 345, aN: 82, rN: 1, aF: -80, rF: 0.8, wp: 88, tw: -0.8, lean: 30, hx: 0.34, fx: 0.62, hy: 0.76, tN: -40 }],
    [26, 'o', { yaw: 360, aN: 34, wp: 26, lean: 38 }], [44, 'io', 'G']]),
  // speciali
  lancio: C([
    [14, 'o', { tw: 1, aN: 20, rN: 0.4, aF: 50, rF: 0.35, lean: -8, hx: -0.16, hy: 0.76 }],
    [20, 'i', { tw: -0.9, aN: 92, rN: 1, aF: 100, rF: 0.7, lean: 24, hx: 0.3, fx: 0.62, tN: -44, hy: 0.8 }],
    [32, 'o', { hx: 0.33, lean: 27 }], [48, 'io', 'S']], true),
  scaglia: C([
    [16, 'o', { aN: 200, rN: 0.95, aF: 150, rF: 0.7, lean: -14, tw: 1, hy: 0.98, hx: -0.06 }],
    [22, 'i', { aN: 80, rN: 1, aF: 40, rF: 0.6, lean: 20, tw: -0.9, hx: 0.2, hy: 0.88 }],
    [36, 'o', { aN: 74 }], [50, 'io', 'S']], true),
  pugnodrago: C([
    [18, 'o', { tw: 1.2, aN: -30, rN: 0.6, aF: 95, rF: 0.9, lean: 8, hx: -0.2, hy: 0.64, nx: -0.5 }],
    [23, 'i', { tw: -1.1, aN: 93, rN: 1, aF: -30, rF: 0.8, lean: 38, hx: 0.3, hy: 0.76, fx: 0.7, nx: -0.7, ny: 0.1, tN: -60 }],
    [38, 'o', { aN: 92 }], [54, 'io', 'S']]),
  terremoto: C([
    [18, 'o', { aN: 196, rN: 1, aF: 188, rF: 1, lean: -24, bend: -16, hy: 1.04, head: -14, ny: 0.06, tN: -40 }],
    [25, 'i', { aN: 34, rN: 0.98, aF: 42, rF: 0.98, lean: 58, bend: 26, hy: 0.5, hx: 0.1, fx: 0.6, nx: -0.5, head: 0, ny: 0 }],
    [40, 'o', { lean: 60, hy: 0.48 }], [58, 'io', 'S']]),
  ombra: C([
    [12, 'o', { hy: 0.5, lean: 34, aN: 120, rN: 0.4, aF: 100, rF: 0.4, tw: 0.2 }],
    [20, 'o', { hy: 1.1, aN: 215, rN: 0.95, aF: 60, rF: 0.6, lean: -14, tw: 1, ny: 0.4, fy: 0.3, fx: 0.3 }],
    [25, 'i', { hy: 0.7, aN: 40, rN: 1, lean: 40, tw: -1, ny: 0, fy: 0, fx: 0.55, hx: 0.2 }],
    [34, 'o', { aN: 10 }], [48, 'io', 'S']]),
  turbine: C([
    [12, 'o', { yaw: 60, aN: 60, rN: 0.4, aF: 60, rF: 0.4, hy: 0.7, tw: 0.8 }],
    [22, 'i', { yaw: 360, aN: 100, rN: 1, aF: 130, rF: 0.9, tw: -0.8, hy: 0.86, lean: 10, hx: 0.16 }],
    [36, 'o', { aN: 120, aF: 150 }], [50, 'io', 'G']], true),
  artiglio: C([
    [16, 'o', { aN: 90, rN: 1, aF: 60, rF: 0.5, tw: -0.6, lean: 14, hx: 0.12 }],
    [30, 'o', { aN: 96, rN: 0.94, lean: 18 }],
    [38, 'i', { aN: 120, rN: 0.4, tw: 1, lean: -10, hx: -0.12 }],
    [44, 'i', { aN: 92, rN: 1, tw: -1, lean: 24, hx: 0.26 }], [62, 'io', 'S']], true),
  carica: C([
    [16, 'o', { hy: 0.68, lean: 18, bend: 14, aN: 12, rN: 0.62, aF: 30, rF: 0.62, nx: -0.46, fx: 0.46, tw: 0.2, head: 8 }],
    [34, 'io', { hy: 0.64, lean: 24 }],
    [44, 'i', { hy: 1.0, lean: -16, bend: -16, aN: -36, rN: 0.95, aF: 100, rF: 0.9, tw: 0.1, head: -20 }], [60, 'o', { hy: 1.02 }]], true),
  alcielo: C([
    [16, 'o', { aN: 30, rN: 0.5, aF: 30, rF: 0.5, hy: 0.72, lean: 16 }],
    [30, 'i', { aN: 176, rN: 1, aF: 168, rF: 1, hy: 1.0, lean: -12, bend: -10, head: -22 }],
    [90, 'o', { aN: 180, aF: 172 }],
    [98, 'i', { aN: 70, aF: 74, lean: 28, hy: 0.76, head: 6 }], [140, 'o', {}], [160, 'io', 'S']], true),
  // stati
  // ogni colpo subito ha la sua sagoma: testa indietro, piegato in due, girato, spalancato
  hitAlto: C([[3, 'o', { lean: -28, bend: -16, head: -38, tw: -0.6, aN: -44, rN: 0.9, aF: 18, rF: 0.95, hx: -0.12, hy: 0.86, nx: -0.44, fx: 0.24, tF: 16 }], [16, 'io', { lean: -10, head: -10, hx: -0.04, aN: -20 }], [24, 'io', 'S']]),
  hitGiro: C([[3, 'o', { lean: 14, bend: 10, head: 34, tw: 1.3, aN: 70, rN: 0.9, aF: -66, rF: 0.9, hx: -0.14, hy: 0.8, nx: -0.5, fx: 0.18, tN: -30 }], [16, 'io', { lean: 10, head: 12, tw: 0.8, aN: 20, aF: -20 }], [24, 'io', 'S']]),
  hitBasso: C([[3, 'o', { lean: 50, bend: 34, head: 26, tw: 0.4, aN: -58, rN: 0.85, aF: 30, rF: 0.42, hx: -0.2, hy: 0.76, nx: -0.4, fx: 0.24 }], [16, 'io', { lean: 30, head: 12, aN: -20 }], [24, 'io', 'S']]),
  hitForte: C([[4, 'o', { lean: -46, bend: -24, head: -48, tw: -1, yaw: 0, aN: -62, rN: 1, aF: 168, rF: 0.96, hx: -0.24, hy: 0.8, nx: -0.6, fx: 0.16, ny: 0, fy: 0.16, tF: 40 }], [20, 'io', { lean: -16, head: -14, aN: -30, aF: 60, fy: 0 }], [34, 'io', 'S']]),
  // in aria: spinto indietro (a V, arti che restano), lanciato in alto (arco), schiacciato a terra (faccia in giù)
  volo: C([[5, 'o', { rot: 0, lean: 26, bend: 34, head: 26, aN: 62, rN: 0.98, aF: 96, rF: 0.98, nx: 0.7, ny: 0.5, fx: 0.86, fy: 0.72, tN: 30, tF: 30, hy: 0.9, hx: -0.06, tw: 0.3 }], [16, 'io', { lean: -10, bend: -10, head: -20, aN: 172, aF: 140, nx: 0.42, ny: 0.24, fx: 0.7, fy: 0.62, tN: 0 }], [40, 'io', { aN: 196, aF: 168, nx: 0.24, fx: 0.6 }]]),
  voloSu: C([[6, 'o', { rot: 0, lean: -34, bend: -34, head: -40, aN: -78, rN: 1, aF: -36, rF: 0.96, nx: -0.34, ny: 0.1, fx: 0.24, fy: 0.3, tN: -60, tF: -50, hy: 0.96, hx: 0, tw: 0.5 }], [22, 'io', { aN: -130, aF: -80, nx: -0.1, fx: 0.4, fy: 0.5, lean: -20 }], [44, 'io', { aN: -176, aF: 150, lean: -6, bend: -8 }]]),
  voloGiu: C([[5, 'o', { rot: 34, lean: 34, bend: 20, head: 20, aN: -70, rN: 0.95, aF: -30, rF: 0.9, nx: -0.5, ny: 0.24, fx: -0.2, fy: 0.4, tN: -60, tF: -50, hy: 0.7, hx: 0, tw: 0.4 }], [14, 'i', { rot: 84, lean: 6, bend: -6, head: -16, aN: 150, aF: -40, hy: 0.4 }]]),
  // a terra: supino a braccia aperte, sul fianco raccolto, faccia in giù
  terra: C([[8, 'o', { rot: -86, lean: -4, bend: -2, head: -4, hy: 0.14, hx: 0, aN: 172, rN: 0.96, aF: 22, rF: 0.95, nx: 0.34, ny: -0.5, fx: 0.04, fy: -0.84, tN: 10, tF: -20, tw: 0.4 }]]),
  terraFianco: C([[8, 'o', { rot: -88, lean: 14, bend: 22, head: 20, hy: 0.15, hx: 0, aN: 30, rN: 0.55, aF: 176, rF: 0.8, nx: 0.42, ny: -0.36, fx: 0.24, fy: -0.6, tN: -10, tF: -20, tw: 0.2 }]]),
  terraGiu: C([[8, 'o', { rot: 86, lean: -2, bend: -6, head: -14, hy: 0.13, hx: 0, aN: 172, rN: 0.9, aF: -14, rF: 0.9, nx: -0.06, ny: -0.86, fx: -0.24, fy: -0.7, tN: -70, tF: -60, tw: 0.3 }]]),
  // rialzarsi: di mano, di ginocchio, a braccia spinte
  rialzo: C([[12, 'io', { rot: -40, hy: 0.34, lean: 20, bend: 20, nx: 0.3, ny: 0, fx: 0.5, fy: 0, aN: -40, rN: 0.95, aF: 40, rF: 0.6 }], [22, 'io', { rot: 0, hy: 0.54, lean: 34, bend: 16, nx: -0.4, ny: 0, fx: 0.34, fy: 0, aN: -20, rN: 0.8, aF: 20, rF: 0.62 }], [32, 'io', 'S']]),
  rialzoGiu: C([[12, 'io', { rot: 40, hy: 0.36, lean: 26, bend: -10, head: -24, nx: -0.6, ny: 0, fx: -0.2, fy: 0.05, aN: 60, rN: 0.95, aF: 70, rF: 0.9, tN: -50 }], [22, 'io', { rot: 0, hy: 0.5, lean: 50, bend: 14, nx: -0.5, fx: 0.3, fy: 0, aN: 6, rN: 0.98, aF: -20, rF: 0.7 }], [32, 'io', 'S']]),
  parata: C([[4, 'o', { aN: -30, rN: 0.4, aF: 132, rF: 0.5, lean: -4, hy: 0.82, hx: -0.06, tw: 0.4, bend: 12, head: 10 }]]),
  parataBassa: C([[4, 'o', { aN: -36, rN: 0.6, aF: 62, rF: 0.6, lean: 14, hy: 0.5, hx: -0.06, tw: 0.4, bend: 24, head: 2, nx: -0.5, fx: 0.34, tN: -30 }]]),
  parataColpo: C([[3, 'o', { aN: -40, rN: 0.4, aF: 138, rF: 0.44, lean: -14, hy: 0.78, hx: -0.18, tw: 0.4, bend: 16, head: 12 }], [14, 'io', { hx: -0.08, lean: -4, rF: 0.5 }]]),
  deflette: C([[3, 'o', { aF: 122, rF: 0.98, tw: 1, lean: -10, hx: -0.02, aN: -60, rN: 0.8 }], [14, 'io', 'S']], true),
  accucciato: C([[6, 'o', { hy: 0.5, lean: 26, bend: 18, nx: -0.42, fx: 0.32, aN: -40, rN: 0.8, aF: 22, rF: 0.8, head: -12, tN: -26 }]]),
  stacco: C([[4, 'o', { hy: 0.96, lean: 6, bend: -6, nx: -0.22, ny: 0.1, fx: 0.3, fy: 0.34, tN: -50, tF: -20, aN: 160, rN: 0.9, aF: -40, rF: 0.9 }], [18, 'io', { nx: -0.05, ny: 0.38, fx: 0.3, fy: 0.48, aN: -50, aF: 50, rN: 0.85 }]]),
  caduta: C([[10, 'io', { hy: 0.92, lean: 12, nx: -0.24, ny: 0.16, fx: 0.24, fy: 0.2, tN: -34, tF: -20, aN: -100, rN: 0.92, aF: 128, rF: 0.9 }]]),
  scatto: C([[4, 'o', { hy: 0.72, lean: 44, bend: 10, hx: 0.16, nx: -0.72, ny: 0.12, fx: 0.4, fy: 0.1, tN: -70, aN: -62, rN: 0.92, aF: -40, rF: 0.9, head: -30 }], [16, 'io', { fx: 0.2, nx: -0.5 }]]),
  balzo: C([[4, 'o', { hy: 0.84, lean: -14, hx: -0.12, nx: -0.4, ny: 0.16, fx: 0.44, fy: 0.2, tF: 20, aN: -30, rN: 0.8, aF: 60, rF: 0.9 }], [18, 'io', 'S']]),
  capriola: C([[5, 'o', { hy: 0.5, lean: 50, bend: 40, nx: 0.1, ny: 0.2, fx: 0.24, fy: 0.24, rot: 60, aN: 50, rN: 0.5, aF: 50, rF: 0.5, head: 30 }], [18, 'l', { rot: 320 }], [24, 'o', { rot: 360, hy: 0.7, ny: 0, fy: 0, nx: -0.34, fx: 0.3, lean: 20, bend: 8, head: 0 }]]),
  stordito: C([[8, 'o', { hy: 0.8, lean: 16, bend: 30, head: 30, aN: 8, rN: 0.96, aF: 14, rF: 0.96, tw: 0.2, hx: 0.02 }], [30, 'io', { lean: 2, head: 0, hx: -0.08 }], [60, 'io', { lean: 16, head: 30, hx: 0.02 }]]),
  tenuto: C([[8, 'o', { hy: 0.98, lean: -18, bend: -22, head: -34, aN: -20, rN: 0.95, aF: -56, rF: 0.9, nx: -0.16, ny: 0.1, fx: 0.16, fy: 0.24, tN: -60, tF: -50 }], [30, 'io', { lean: -26, aN: 6, aF: -76 }]]),
  // presentazione e vittoria
  entra: C([[1, 'l', { hy: 0.5, lean: 44, bend: 24, aN: 30, rN: 0.9, aF: 60, rF: 0.6, nx: -0.46, fx: 0.4, head: 20 }], [26, 'io', { lean: 46 }], [52, 'io', { hy: 0.96, lean: -4, bend: -6, aN: -20, rN: 0.8, aF: 20, rF: 0.8, head: -8, tw: 0.2, nx: -0.24, fx: 0.24 }], [84, 'b', 'S']]),
  vince: C([[14, 'io', { hy: 0.84, lean: 14, aN: 20, rN: 0.5, aF: 20, rF: 0.6, tw: 0.3 }], [26, 'b', { hy: 1, lean: -10, bend: -10, aN: 178, rN: 0.98, aF: 10, rF: 0.7, head: -18, nx: -0.22, fx: 0.24, tw: -0.3 }], [60, 'io', { hy: 0.98 }]]),
  braccia: C([[18, 'io', { hy: 0.98, lean: -6, aN: 88, rN: 0.32, aF: 96, rF: 0.34, tw: 0.1, head: 6, nx: -0.24, fx: 0.24 }], [60, 'io', { hy: 0.97 }]]),
  // presa: braccia che si chiudono, corpo sollevato sopra la testa, i quattro modi di buttare giù
  afferra: C([[6, 'o', { aN: -20, rN: 0.8, aF: 30, rF: 0.8, lean: -4, hx: -0.06, hy: 0.8, tw: 0.4 }], [10, 'i', { aN: 78, rN: 0.86, aF: 96, rF: 0.86, lean: 26, hx: 0.26, fx: 0.56, hy: 0.78, tN: -40, tw: 0.1 }], [18, 'o', { lean: 30 }], [34, 'io', 'S']], true),
  solleva: C([[6, 'o', { aN: 70, rN: 0.6, aF: 84, rF: 0.6, lean: 22, hy: 0.66, bend: 16 }], [16, 'i', { aN: 172, rN: 0.96, aF: 180, rF: 0.96, lean: -10, bend: -12, hy: 0.98, head: -14, nx: -0.34, fx: 0.34 }], [60, 'o', { hy: 1 }]], true),
  getto: C([[12, 'o', { aN: 60, rN: 0.5, aF: 76, rF: 0.5, lean: -14, tw: 1, hx: -0.14, hy: 0.78 }], [23, 'i', { aN: 90, rN: 1, aF: 100, rF: 0.96, lean: 34, tw: -0.9, hx: 0.34, fx: 0.62, tN: -50, hy: 0.76 }], [32, 'o', { lean: 38 }], [46, 'io', 'S']], true),
  sopra: C([[12, 'o', { aN: 84, rN: 0.5, aF: 92, rF: 0.5, lean: 20, hy: 0.62, bend: 14 }], [23, 'i', { aN: 206, rN: 0.96, aF: 214, rF: 0.96, lean: -58, bend: -34, head: -40, hy: 0.7, hx: -0.1, fx: 0.4, nx: -0.4 }], [32, 'o', { lean: -62 }], [48, 'io', 'S']], true),
  alto: C([[12, 'o', { aN: 40, rN: 0.6, aF: 48, rF: 0.6, lean: 34, hy: 0.58, bend: 18 }], [23, 'i', { aN: 176, rN: 1, aF: 168, rF: 1, lean: -14, bend: -14, hy: 1.04, head: -26, ny: 0.04, tN: -40 }], [34, 'o', { hy: 1.02 }], [46, 'io', 'S']], true),
  // furia: si raccoglie e poi si spalanca urlando
  urlo: C([[10, 'o', { hy: 0.62, lean: 36, bend: 30, head: 30, aN: 40, rN: 0.4, aF: 50, rF: 0.4, nx: -0.4, fx: 0.4 }], [18, 'i', { hy: 1, lean: -22, bend: -26, head: -34, aN: -64, rN: 0.98, aF: 72, rF: 0.98, tw: 0.2, nx: -0.46, fx: 0.46 }], [34, 'o', { hy: 0.98 }], [42, 'io', 'S']], true),
  // barcolla: a un passo dal cadere, aspetta il colpo finale
  barcolla: C([[10, 'o', { hy: 0.74, lean: 24, bend: 34, head: 40, aN: -6, rN: 0.98, aF: 6, rF: 0.98, tw: 0.3, hx: 0.08, nx: -0.2, fx: 0.34, tF: -20 }], [36, 'io', { lean: -14, bend: 10, head: -18, hx: -0.14, aN: 20, aF: -24, nx: -0.4, fx: 0.16 }], [66, 'io', { lean: 24, bend: 34, head: 40, hx: 0.08, aN: -6, aF: 6, nx: -0.2, fx: 0.34 }]]),
  raccogli: C([[6, 'o', { hy: 0.5, lean: 50, aN: 40, rN: 1 }], [16, 'io', 'S']]),
} satisfies Record<string, Clip>;
export type ClipId = keyof typeof CLIPS;

/** Ognuno para a modo suo: posa della guardia alzata; il contraccolpo la spinge indietro da solo. */
const PARATE: Record<Style, Partial<Pose>> = {
  striker: {},
  ronin: { aN: 84, rN: 0.6, aF: 44, rF: 0.5, wp: 172, lean: 2, hy: 0.8, tw: 0.2 },
  ombra: { aN: 128, rN: 0.46, aF: -50, rF: 0.8, lean: -12, hy: 0.62, tw: -0.4, head: 14, wp: 60 },
  selva: { aN: 150, rN: 0.5, aF: 10, rF: 0.9, lean: 24, bend: 30, hy: 0.54, head: 4 },
  gigante: { aN: 122, rN: 0.56, aF: 112, rF: 0.6, lean: 10, bend: 24, hy: 0.74, tw: 0.1, head: 16 },
  campione: { aN: -30, rN: 0.8, aF: -14, rF: 0.8, lean: -20, bend: -18, hy: 0.88, tw: 0.1, head: 10 },
  dama: { aN: -54, rN: 0.5, aF: 92, rF: 0.96, lean: -12, bend: -2, hy: 0.94, tw: 0.9, head: 4 },
  onda: { aN: 164, rN: 0.6, aF: 52, rF: 0.7, lean: -14, bend: 14, hy: 0.78, tw: 0.2, head: 6 },
  cyber: { aN: -16, rN: 0.5, aF: 40, rF: 0.36, lean: -30, bend: 6, hy: 0.76, tw: 1, head: 22, fx: 0.5 },
  monaco: { aN: -54, rN: 0.4, aF: 112, rF: 0.66, lean: -6, hy: 0.76, tw: 1, head: 4 },
  re: { aN: -22, rN: 0.92, aF: 86, rF: 1, lean: -8, bend: -4, hy: 0.95, tw: 0.8, head: 2 },
  belva: { aN: -120, rN: 0.8, aF: 120, rF: 0.42, lean: 18, bend: 10, hy: 0.7, tw: 0.7, head: -4 },
  fili: { aN: 60, rN: 0.9, aF: 130, rF: 0.8, lean: -10, bend: 20, hy: 0.88, tw: 0.9, head: 12 },
  pugile: { aN: 136, rN: 0.34, aF: 128, rF: 0.36, lean: 16, bend: 34, hy: 0.7, tw: 0.2, head: 18 },
  rock: { aN: 70, rN: 0.5, aF: 100, rF: 0.6, wp: 176, lean: -10, bend: 0, hy: 0.78, tw: 0.3, head: 8 },
  orologio: { aN: 92, rN: 0.98, aF: 88, rF: 0.5, lean: -8, bend: 0, hy: 0.94, tw: 1, head: 2 },
};

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Pose;
  for (const k of KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

const cache = new Map<string, { t: number; e: Ease; p: Pose }[]>();
function compile(id: ClipId, st: Style, chi: string) {
  const key = id + st + (hafirma(id) || haGesto(id) ? chi : '');
  let c = cache.get(key);
  if (!c) {
    let prev: Pose = STANCE[st];
    c = [{ t: 0, e: 'l' as Ease, p: prev }];
    const via = PARATE[st], alta = { ...CLIPS.parata.keys[0][2] as Partial<Pose>, ...via };
    const keys: Key[] = id === 'parata' ? [[4, 'o', alta]] : id === 'parataColpo' ? [[3, 'o', { ...alta, lean: (alta.lean ?? 0) - 12, hx: -0.2, hy: (alta.hy ?? 0.8) - 0.05, head: (alta.head ?? 0) + 8 }], [14, 'io', alta]] : hafirma(id) ? (firma(id, chi, CLIPS[id].keys) as Key[]) : haGesto(id) ? (gesto(id, chi, STANCE[st], CLIPS[id].keys) as Key[]) : CLIPS[id].keys as Key[];
    for (const [t, e, d] of keys) {
      prev = typeof d === 'string' ? { ...STANCE[st], yaw: d === 'G' ? 360 : 0, rot: d === 'R' ? -360 : 0 } : { ...prev, ...d };
      c.push({ t, e, p: prev });
    }
    cache.set(key, c);
  }
  return c;
}

/** `chi`: colpi, tecniche, dolore, presa e urlo sono diversi per ogni lottatore */
export function sample(id: ClipId, st: Style, t: number, chi = ''): Pose {
  const c = compile(id, st, chi);
  for (let i = 1; i < c.length; i++) {
    if (t <= c[i].t) {
      const a = c[i - 1], b = c[i];
      return lerpPose(a.p, b.p, ease[b.e]((t - a.t) / Math.max(1, b.t - a.t)));
    }
  }
  return { ...c[c.length - 1].p };
}

/** Respiro in guardia: bacino, torace e braccia salgono sfasati, mai tutti insieme. */
export function idle(st: Style, t: number): Pose {
  const s = STANCE[st], w = t * (st === 'cyber' ? 0.12 : st === 'striker' || st === 'selva' || st === 'pugile' || st === 'rock' ? 0.09 : 0.058);
  const bounce = st === 'cyber' ? 0.022 : st === 'striker' ? 0.018 : 0.012;
  return {
    ...s,
    hy: s.hy - bounce + Math.sin(w) * bounce,
    hx: s.hx + Math.sin(w * 0.5) * 0.02,
    lean: s.lean + Math.sin(w - 0.6) * 1.8,
    bend: s.bend + Math.sin(w - 0.9) * 2.2,
    head: s.head - Math.sin(w - 1.3) * 2,
    aN: s.aN + Math.sin(w - 1.2) * 4, aF: s.aF + Math.sin(w - 1.6) * 4,
    rN: s.rN + Math.sin(w - 0.8) * 0.02, rF: s.rF + Math.sin(w - 1) * 0.02,
    wp: s.wp + Math.sin(w - 1.8) * 4,
  };
}

/** Passo legato alla strada fatta (phase in giri), così i piedi non slittano. */
export function walk(st: Style, phase: number, back: boolean): Pose {
  const s = STANCE[st], a = phase * Math.PI * 2;
  const foot = (p: number) => ({ x: Math.cos(p) * 0.36, y: Math.max(0, Math.sin(p)) * 0.17 });
  const n = foot(back ? -a : a), f = foot((back ? -a : a) + Math.PI);
  return {
    ...s, hy: Math.min(s.hy, 0.9) - 0.03 + Math.abs(Math.sin(a)) * 0.04, lean: s.lean + (back ? -7 : 7),
    nx: n.x - 0.02, ny: n.y, fx: f.x + 0.02, fy: f.y, tN: n.y > 0.02 ? -18 : 0, tF: f.y > 0.02 ? -18 : 0,
    tw: s.tw + Math.cos(a) * 0.18, aN: s.aN - Math.cos(a) * 15, aF: s.aF + Math.cos(a) * 15,
  };
}
