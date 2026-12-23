import { ease, lerp, type Ease } from '../core/util';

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
export type Style = 'striker' | 'ombra' | 'gigante' | 'dama' | 'cyber' | 'monaco' | 're';
export const STANCE: Record<Style, Pose> = {
  striker: base,
  ombra: { ...base, hy: 0.78, lean: 20, bend: 14, tw: 0.7, head: -10, aN: 48, rN: 0.6, aF: 98, rF: 0.8, nx: -0.5, fx: 0.42, tN: -18, wp: 60 },
  gigante: { ...base, hy: 0.88, lean: 12, bend: 16, tw: 0.35, head: -4, aN: 52, rN: 0.74, aF: 74, rF: 0.74, nx: -0.42, fx: 0.42, wp: 140 },
  dama: { ...base, hy: 0.94, lean: 2, bend: 3, tw: 0.75, head: 0, aN: 58, rN: 0.55, aF: 98, rF: 0.86, nx: -0.24, fx: 0.24, wp: 120 },
  cyber: { ...base, hy: 0.86, lean: 13, bend: 10, tw: 0.4, aN: 96, rN: 0.5, aF: 112, rF: 0.56, nx: -0.38, fx: 0.26, tN: -14 },
  monaco: { ...base, hy: 0.84, lean: 4, bend: 6, tw: 0.8, aN: 40, rN: 0.42, aF: 102, rF: 0.9, nx: -0.4, fx: 0.38, wp: 130 },
  re: { ...base, hy: 0.95, lean: 0, bend: 2, tw: 0.6, head: 4, aN: 24, rN: 0.86, aF: 40, rF: 0.8, nx: -0.26, fx: 0.24, wp: 100 },
};

type Key = [number, Ease, Partial<Pose> | 'S'];
export interface Clip { len: number; keys: Key[]; open?: boolean }
const C = (keys: Key[], open = false): Clip => ({ len: keys[keys.length - 1][0], keys, open });

/** Le mosse. Ogni chiave parte dalla precedente; 'S' torna alla guardia del personaggio. */
export const CLIPS = {
  jab: C([
    [5, 'o', { tw: 0.1, aF: 84, rF: 0.34, hx: -0.05, lean: 3 }],
    [9, 'i', { tw: 1, aF: 93, rF: 1, hx: 0.14, lean: 14, aN: 78, rN: 0.46, fx: 0.42, tN: -24 }],
    [12, 'o', { aF: 91, hx: 0.16, lean: 16 }], [23, 'io', 'S']]),
  cross: C([
    [7, 'o', { tw: 1, aN: 36, rN: 0.34, hx: -0.08, lean: 1, hy: 0.82 }],
    [11, 'i', { tw: -1, aN: 95, rN: 1, hx: 0.26, lean: 24, hy: 0.86, aF: 100, rF: 0.42, fx: 0.48, tN: -48 }],
    [15, 'o', { aN: 91, hx: 0.29, lean: 27 }], [29, 'io', 'S']]),
  hook: C([
    [8, 'o', { tw: 1.1, aN: 6, rN: 0.72, lean: -6, hx: -0.08, hy: 0.84 }],
    [13, 'i', { tw: -1.1, aN: 106, rN: 0.84, lean: 22, hx: 0.24, fx: 0.46, tN: -50 }],
    [18, 'o', { aN: 150, rN: 0.6, lean: 30, tw: -1.2 }], [32, 'io', 'S']]),
  uppercut: C([
    [9, 'o', { hy: 0.62, tw: 1, aN: 4, rN: 0.55, lean: 30, hx: 0, head: 6, fx: 0.44 }],
    [14, 'i', { hy: 1.02, tw: -0.8, aN: 158, rN: 1, lean: -8, bend: -10, head: -16, hx: 0.24, ny: 0.1, nx: -0.2, tN: -55, aF: 40, rF: 0.5 }],
    [21, 'o', { aN: 172, hy: 1.05, lean: -14 }], [37, 'io', 'S']]),
  elbow: C([
    [6, 'o', { tw: 0.9, aN: 60, rN: 0.3, lean: 0, hx: -0.06 }],
    [11, 'i', { tw: -1.1, aN: 128, rN: 0.36, lean: 22, hx: 0.36, fx: 0.56, hy: 0.8, tN: -40 }],
    [15, 'o', { hx: 0.4, lean: 26 }], [29, 'io', 'S']]),
  backfist: C([
    [6, 'o', { tw: 1, yaw: 70, aN: 70, rN: 0.4, aF: 70, rF: 0.4, hy: 0.84 }],
    [13, 'i', { yaw: 338, tw: -0.4, aN: 88, rN: 1, lean: 12, hx: 0.22, nx: 0.3, fx: -0.2 }],
    [18, 'o', { yaw: 360, aN: 74, tw: -0.9, lean: 18 }], [33, 'io', { ...{}, yaw: 360, aN: 80, rN: 0.6, tw: 0.4, lean: 9, hx: 0, nx: -0.3, fx: 0.3 }]]),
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
    [12, 'i', { nx: 1.12, ny: 0.92, lean: -22, tN: 72, hx: 0.16, aN: 40, rN: 0.6, tw: -0.2 }],
    [16, 'o', { nx: 1.15, ny: 0.95 }], [23, 'io', { nx: 0.3, ny: 0.46, lean: -4, tN: 10 }], [32, 'io', 'S']]),
  lowkick: C([
    [6, 'o', { nx: -0.52, ny: 0.2, tw: 0.9, lean: 4 }],
    [11, 'i', { nx: 0.92, ny: 0.3, tw: -0.8, lean: -12, hx: 0.1, tN: 30, aN: 10, rN: 0.8 }],
    [15, 'o', { nx: 0.86, ny: 0.36 }], [28, 'io', 'S']]),
  roundhouse: C([
    [9, 'o', { nx: -0.5, ny: 0.5, tw: 1, lean: 8, hy: 0.86, aN: 60, rN: 0.5 }],
    [15, 'i', { nx: 0.98, ny: 1.42, tw: -1, lean: -36, hx: 0.12, hy: 0.95, tN: 46, aN: -30, rN: 0.8, aF: 110, rF: 0.5, tF: 0 }],
    [20, 'o', { nx: 0.86, ny: 1.5, lean: -40 }], [29, 'io', { nx: 0.3, ny: 0.5, lean: -6 }], [39, 'io', 'S']]),
  sidekick: C([
    [9, 'o', { nx: 0.1, ny: 0.74, lean: -8, tw: 0.9, hy: 0.92, aN: 90, rN: 0.4 }],
    [14, 'i', { nx: 1.16, ny: 1.04, lean: -46, hx: 0.16, tN: 64, tw: 0.9, aN: 60, rN: 0.8, aF: 120, rF: 0.6 }],
    [20, 'o', { nx: 1.18, ny: 1.06 }], [28, 'io', { nx: 0.3, ny: 0.5, lean: -10 }], [38, 'io', 'S']]),
  spinheel: C([
    [9, 'o', { yaw: 90, nx: 0, ny: 0.3, hy: 0.82, lean: 12, aN: 70, rN: 0.4, aF: 70, rF: 0.4, tw: 0.6 }],
    [17, 'i', { yaw: 320, nx: 1.02, ny: 1.34, lean: -34, hx: 0.14, hy: 0.95, aN: 50, rN: 0.9, aF: 130, rF: 0.7, tN: 60 }],
    [23, 'o', { yaw: 360, nx: 0.6, ny: 1.2, lean: -28 }], [31, 'io', { nx: 0.1, ny: 0.4, lean: 0 }], [42, 'io', { yaw: 360, nx: -0.34, ny: 0, lean: 9, hx: 0, aN: 88, rN: 0.55, aF: 104, rF: 0.68, hy: 0.9, tN: -6, tw: 0.55 }]]),
  axe: C([
    [11, 'o', { nx: 0.5, ny: 1.86, lean: -16, hx: 0.04, hy: 0.96, tN: 80, aN: 20, rN: 0.8, tw: -0.4 }],
    [18, 'i', { nx: 0.96, ny: 0.3, lean: 22, hx: 0.24, hy: 0.78, tN: 20, aN: -30, rN: 0.8 }],
    [25, 'o', { ny: 0.05, nx: 0.8, hy: 0.7 }], [41, 'io', 'S']]),
  flipkick: C([
    [8, 'o', { hy: 0.56, lean: 32, aN: -20, rN: 0.8, aF: 0, rF: 0.8, fx: 0.3 }],
    [15, 'i', { hy: 1.4, rot: -100, lean: -20, bend: -16, nx: 0.75, ny: 0.75, fx: 0.4, fy: 0.75, aN: 180, rN: 0.9, aF: 170, rF: 0.9, tN: -30 }],
    [24, 'l', { hy: 1.5, rot: -240, nx: 0.35, ny: 0.85, fx: 0.25, fy: 0.9 }],
    [32, 'l', { hy: 0.7, rot: -360, nx: -0.3, ny: 0, fx: 0.3, fy: 0, lean: 26, aN: 40, rN: 0.6, aF: 60, rF: 0.6 }],
    [44, 'io', { hy: 0.9, lean: 9, aN: 88, rN: 0.55, aF: 104, rF: 0.68 }]]),
  knee: C([
    [6, 'o', { nx: -0.46, ny: 0.1, hx: -0.02, lean: 12, aN: 110, rN: 0.8, aF: 110, rF: 0.9 }],
    [11, 'i', { nx: 0.22, ny: 0.72, hx: 0.42, hy: 1.02, lean: -14, tN: -50, aN: 40, rN: 0.6, aF: 46, rF: 0.6, fx: 0.22, tF: -30 }],
    [16, 'o', { hx: 0.45 }], [30, 'io', 'S']]),
  sweep: C([
    [8, 'o', { hy: 0.46, lean: 26, nx: -0.6, ny: 0.05, fx: 0.24, tw: 1, aN: -10, rN: 0.8 }],
    [14, 'i', { hy: 0.42, lean: -8, nx: 1.06, ny: 0.07, tw: -0.9, tN: 70, aN: -50, rN: 1, aF: 60, rF: 0.5, hx: 0 }],
    [20, 'o', { nx: 1.0, ny: 0.1 }], [35, 'io', 'S']]),
  airpunch: C([
    [7, 'o', { aN: 205, rN: 0.8, tw: 1, lean: -10, nx: -0.4, ny: 0.35, fx: 0.24, fy: 0.45 }],
    [12, 'i', { aN: 52, rN: 1, tw: -1, lean: 38, nx: -0.5, ny: 0.4, fx: 0.1, fy: 0.5 }],
    [18, 'o', { aN: 36 }], [30, 'io', { aN: 70, rN: 0.6, lean: 12 }]]),
  airkick: C([
    [6, 'o', { nx: 0.1, ny: 0.75, fx: 0.0, fy: 0.5, lean: 6, aN: 60, rN: 0.6 }],
    [11, 'i', { nx: 1.05, ny: 0.68, fx: -0.05, fy: 0.42, lean: -26, tN: 60, tF: -40, aN: 20, rN: 0.8, aF: 120, rF: 0.6 }],
    [20, 'o', { nx: 1.08 }], [30, 'io', { nx: 0.2, ny: 0.4, lean: 4 }]]),
  flyknee: C([
    [7, 'o', { hy: 0.72, lean: 26, nx: -0.5, aN: 60, rN: 0.5 }],
    [13, 'i', { hy: 1.2, nx: 0.3, ny: 0.86, hx: 0.3, lean: -8, fx: -0.36, fy: 0.45, tN: -40, tF: -60, aN: 20, rN: 0.6, aF: 130, rF: 0.6 }],
    [21, 'o', { hy: 1.24 }], [36, 'io', 'S']]),
  shoulder: C([
    [7, 'o', { hy: 0.74, lean: 14, tw: 0.8, aN: 70, rN: 0.4, hx: -0.12 }],
    [13, 'i', { hy: 0.72, lean: 40, tw: -1.2, aN: 60, rN: 0.4, hx: 0.42, fx: 0.7, nx: -0.4, tN: -50 }],
    [21, 'o', { lean: 44 }], [38, 'io', 'S']]),
  slide: C([
    [6, 'o', { hy: 0.5, lean: -6 }],
    [11, 'i', { hy: 0.26, lean: -48, nx: 0.98, ny: 0.1, fx: 0.4, fy: 0.02, tN: 74, aN: -40, rN: 0.95, aF: 60, rF: 0.6 }],
    [24, 'o', { nx: 1.0 }], [40, 'io', 'S']]),
  // armi
  fendente: C([
    [8, 'o', { aN: 196, rN: 0.8, wp: 235, tw: 1, lean: -10, hx: -0.06 }],
    [13, 'i', { aN: 70, rN: 1, wp: 84, tw: -1, lean: 24, hx: 0.24, fx: 0.5, tN: -44 }],
    [18, 'o', { aN: 26, wp: 14, lean: 30 }], [32, 'io', 'S']]),
  risalita: C([
    [7, 'o', { aN: 0, rN: 0.8, wp: -40, tw: 1, lean: 18, hy: 0.76 }],
    [13, 'i', { aN: 112, rN: 1, wp: 116, tw: -0.8, lean: 4, hx: 0.22, hy: 0.96, tN: -40 }],
    [18, 'o', { aN: 170, wp: 205, lean: -8 }], [33, 'io', 'S']]),
  mulinello: C([
    [10, 'o', { yaw: 60, aN: 190, rN: 0.7, wp: 240, hy: 0.76, lean: 10, tw: 1 }],
    [18, 'i', { yaw: 345, aN: 82, rN: 1, wp: 88, tw: -0.8, lean: 30, hx: 0.34, fx: 0.62, hy: 0.76, tN: -40 }],
    [26, 'o', { yaw: 360, aN: 34, wp: 26, lean: 38 }], [44, 'io', { yaw: 360, aN: 88, rN: 0.55, wp: 150, lean: 9, hx: 0, hy: 0.9, tw: 0.55, fx: 0.3, tN: -6 }]]),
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
    [36, 'o', { aN: 120, aF: 150 }], [50, 'io', { yaw: 360, aN: 40, rN: 0.42, aF: 102, rF: 0.9, hx: 0, lean: 4, hy: 0.84, tw: 0.8 }]], true),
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
  hitAlto: C([[3, 'o', { lean: -26, bend: -14, head: -34, tw: -0.5, aN: 30, rN: 0.8, aF: 60, rF: 0.8, hx: -0.12, hy: 0.86, fx: 0.2, tF: 14 }], [16, 'io', { lean: -8, head: -8, hx: -0.04 }], [24, 'io', 'S']]),
  hitBasso: C([[3, 'o', { lean: 44, bend: 26, head: 18, tw: 0.4, aN: 50, rN: 0.6, aF: 60, rF: 0.6, hx: -0.18, hy: 0.76 }], [16, 'io', { lean: 24, head: 8 }], [24, 'io', 'S']]),
  hitForte: C([[4, 'o', { lean: -44, bend: -22, head: -46, tw: -1, yaw: 0, aN: -20, rN: 0.95, aF: 110, rF: 0.9, hx: -0.24, hy: 0.8, nx: -0.6, fx: 0.16, ny: 0, fy: 0.12, tF: 40 }], [20, 'io', { lean: -14, head: -12 }], [34, 'io', 'S']]),
  volo: C([[6, 'o', { rot: 0, lean: -30, bend: -24, head: -30, aN: 130, rN: 0.9, aF: 150, rF: 0.85, nx: 0.5, ny: 0.4, fx: 0.66, fy: 0.62, hy: 0.9, hx: 0, tw: 0.3 }], [40, 'io', { aN: 170, aF: 185, nx: 0.35, ny: 0.3, fx: 0.55, fy: 0.5 }]]),
  terra: C([[8, 'o', { rot: -86, lean: -4, bend: -2, head: -4, hy: 0.14, hx: 0, aN: 140, rN: 0.9, aF: 120, rF: 0.85, nx: 0.25, ny: -0.66, fx: 0.06, fy: -0.8, tN: -20, tF: -20, tw: 0.4 }]]),
  rialzo: C([[12, 'io', { rot: -40, hy: 0.36, lean: 24, bend: 20, nx: 0.3, ny: 0, fx: 0.5, fy: 0, aN: 0, rN: 0.8, aF: 60, rF: 0.5 }], [22, 'io', { rot: 0, hy: 0.56, lean: 30, nx: -0.4, ny: 0, fx: 0.34, fy: 0, aN: 40 }], [32, 'io', 'S']]),
  parata: C([[4, 'o', { aN: 128, rN: 0.52, aF: 118, rF: 0.6, lean: 2, hy: 0.84, hx: -0.06, tw: 0, bend: 14, head: 10 }]]),
  parataBassa: C([[4, 'o', { aN: 118, rN: 0.5, aF: 104, rF: 0.6, lean: 18, hy: 0.52, hx: -0.06, tw: 0, bend: 22, head: 6, nx: -0.4, fx: 0.34 }]]),
  parataColpo: C([[3, 'o', { aN: 134, rN: 0.42, aF: 126, rF: 0.48, lean: -8, hy: 0.8, hx: -0.18, tw: 0, bend: 16, head: 12 }], [14, 'io', { hx: -0.08, lean: 2, rN: 0.52, rF: 0.6 }]]),
  deflette: C([[3, 'o', { aF: 122, rF: 0.95, tw: 1, lean: -6, hx: -0.02, aN: 40, rN: 0.4 }], [14, 'io', 'S']], true),
  accucciato: C([[6, 'o', { hy: 0.5, lean: 26, bend: 18, nx: -0.42, fx: 0.32, aN: 84, rN: 0.5, aF: 98, rF: 0.6, head: -8, tN: -26 }]]),
  stacco: C([[4, 'o', { hy: 0.96, lean: 6, bend: -6, nx: -0.22, ny: 0.1, fx: 0.3, fy: 0.34, tN: -50, tF: -20, aN: 150, rN: 0.8, aF: 130, rF: 0.8 }], [18, 'io', { nx: -0.05, ny: 0.38, fx: 0.3, fy: 0.48, aN: 60, aF: 100, rN: 0.6 }]]),
  caduta: C([[10, 'io', { hy: 0.92, lean: 12, nx: -0.24, ny: 0.16, fx: 0.24, fy: 0.2, tN: -34, tF: -20, aN: 130, rN: 0.8, aF: 120, rF: 0.8 }]]),
  scatto: C([[4, 'o', { hy: 0.72, lean: 44, bend: 10, hx: 0.16, nx: -0.72, ny: 0.12, fx: 0.4, fy: 0.1, tN: -70, aN: -34, rN: 0.85, aF: 70, rF: 0.6, head: -26 }], [16, 'io', { fx: 0.2, nx: -0.5 }]]),
  balzo: C([[4, 'o', { hy: 0.84, lean: -14, hx: -0.12, nx: -0.4, ny: 0.16, fx: 0.44, fy: 0.2, tF: 20, aN: 70, rN: 0.7, aF: 88, rF: 0.8 }], [18, 'io', 'S']]),
  capriola: C([[5, 'o', { hy: 0.5, lean: 50, bend: 40, nx: 0.1, ny: 0.2, fx: 0.24, fy: 0.24, rot: 60, aN: 50, rN: 0.5, aF: 50, rF: 0.5, head: 30 }], [18, 'l', { rot: 320 }], [24, 'o', { rot: 360, hy: 0.7, ny: 0, fy: 0, nx: -0.34, fx: 0.3, lean: 20, bend: 8, head: 0 }]]),
  stordito: C([[8, 'o', { hy: 0.8, lean: 16, bend: 30, head: 30, aN: 8, rN: 0.96, aF: 14, rF: 0.96, tw: 0.2, hx: 0.02 }], [30, 'io', { lean: 2, head: 0, hx: -0.08 }], [60, 'io', { lean: 16, head: 30, hx: 0.02 }]]),
  tenuto: C([[8, 'o', { hy: 0.98, lean: -18, bend: -22, head: -34, aN: 60, rN: 0.9, aF: -30, rF: 0.9, nx: -0.16, ny: 0.1, fx: 0.16, fy: 0.24, tN: -60, tF: -50 }], [30, 'io', { lean: -26, aN: 80, aF: -46 }]]),
  // presentazione e vittoria
  entra: C([[1, 'l', { hy: 0.5, lean: 44, bend: 24, aN: 30, rN: 0.9, aF: 60, rF: 0.6, nx: -0.46, fx: 0.4, head: 20 }], [26, 'io', { lean: 46 }], [52, 'io', { hy: 0.96, lean: -4, bend: -6, aN: -20, rN: 0.8, aF: 20, rF: 0.8, head: -8, tw: 0.2, nx: -0.24, fx: 0.24 }], [70, 'io', { aN: 100, rN: 0.4, aF: 110, rF: 0.4 }], [84, 'b', 'S']]),
  vince: C([[14, 'io', { hy: 0.84, lean: 14, aN: 20, rN: 0.5, aF: 20, rF: 0.6, tw: 0.3 }], [26, 'b', { hy: 1, lean: -10, bend: -10, aN: 178, rN: 0.98, aF: 10, rF: 0.7, head: -18, nx: -0.22, fx: 0.24, tw: -0.3 }], [60, 'io', { hy: 0.98 }]]),
  braccia: C([[18, 'io', { hy: 0.98, lean: -6, aN: 88, rN: 0.32, aF: 96, rF: 0.34, tw: 0.1, head: 6, nx: -0.24, fx: 0.24 }], [60, 'io', { hy: 0.97 }]]),
  raccogli: C([[6, 'o', { hy: 0.5, lean: 50, aN: 40, rN: 1 }], [16, 'io', 'S']]),
} satisfies Record<string, Clip>;
export type ClipId = keyof typeof CLIPS;

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Pose;
  for (const k of KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

const cache = new Map<string, { t: number; e: Ease; p: Pose }[]>();
function compile(id: ClipId, st: Style) {
  const key = id + st;
  let c = cache.get(key);
  if (!c) {
    let prev: Pose = STANCE[st];
    c = [{ t: 0, e: 'l' as Ease, p: prev }];
    for (const [t, e, d] of CLIPS[id].keys as Key[]) {
      prev = d === 'S' ? { ...STANCE[st] } : { ...prev, ...d };
      c.push({ t, e, p: prev });
    }
    cache.set(key, c);
  }
  return c;
}

export function sample(id: ClipId, st: Style, t: number): Pose {
  const c = compile(id, st);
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
  const s = STANCE[st], w = t * (st === 'cyber' || st === 'striker' ? 0.1 : 0.062);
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
    tw: s.tw + Math.cos(a) * 0.18, aN: s.aN - Math.cos(a) * 9, aF: s.aF + Math.cos(a) * 9,
  };
}
