import type { ClipId } from '../anim/poses';

export type Limb = 'haN' | 'haF' | 'elN' | 'knN' | 'anN' | 'anF' | 'arma' | 'chest';
/** l leggero, m medio, h pesante (sbalza) */
export type Weight = 'l' | 'm' | 'h';
export interface Move {
  clip: ClipId;
  /** fotogrammi in cui il colpo fa male */
  a: [number, number];
  limb: Limb;
  dmg: number;
  w: Weight;
  push: number;
  /** spinta verso l'alto: > 0 stacca da terra */
  lift?: number;
  /** passo in avanti durante il caricamento */
  step?: number;
  /** passa sotto la guardia in piedi */
  low?: boolean;
  /** fa cadere */
  trip?: boolean;
  /** schiaccia a terra a faccia in giù */
  giu?: boolean;
  /** seconda mano o secondo piede che colpisce */
  also?: Limb;
}
const M = <T extends Record<string, Move>>(m: T) => m;

export const MOVES = M({
  jab: { clip: 'jab', a: [8, 11], limb: 'haF', dmg: 26, w: 'l', push: 2.4, step: 3 },
  cross: { clip: 'cross', a: [10, 14], limb: 'haN', dmg: 36, w: 'm', push: 3.4, step: 4 },
  hook: { clip: 'hook', a: [12, 16], limb: 'haN', dmg: 42, w: 'm', push: 4, step: 3.6 },
  uppercut: { clip: 'uppercut', a: [12, 18], limb: 'haN', dmg: 58, w: 'h', push: 2.2, lift: 12.4, step: 4 },
  elbow: { clip: 'elbow', a: [9, 14], limb: 'elN', dmg: 40, w: 'm', push: 4, step: 6 },
  backfist: { clip: 'backfist', a: [11, 17], limb: 'haN', dmg: 46, w: 'm', push: 5, step: 4 },
  palm: { clip: 'palm', a: [14, 19], limb: 'haN', also: 'haF', dmg: 62, w: 'h', push: 12, lift: 4.6, step: 6 },
  hammer: { clip: 'hammer', a: [18, 23], limb: 'haN', also: 'haF', dmg: 78, w: 'h', push: 6, lift: 6, step: 3, giu: true },
  frontkick: { clip: 'frontkick', a: [11, 15], limb: 'anN', dmg: 38, w: 'm', push: 5, step: 3 },
  lowkick: { clip: 'lowkick', a: [9, 13], limb: 'anN', dmg: 28, w: 'l', push: 2.4, step: 3, low: true },
  roundhouse: { clip: 'roundhouse', a: [13, 19], limb: 'anN', dmg: 60, w: 'h', push: 9, lift: 5.4, step: 3.6 },
  sidekick: { clip: 'sidekick', a: [12, 18], limb: 'anN', dmg: 56, w: 'h', push: 13, lift: 3.6, step: 4 },
  spinheel: { clip: 'spinheel', a: [15, 21], limb: 'anN', dmg: 68, w: 'h', push: 11, lift: 6, step: 4 },
  axe: { clip: 'axe', a: [14, 21], limb: 'anN', dmg: 64, w: 'h', push: 5, lift: 7, step: 3, giu: true },
  flipkick: { clip: 'flipkick', a: [11, 20], limb: 'anN', also: 'anF', dmg: 62, w: 'h', push: 3, lift: 13, step: 2 },
  knee: { clip: 'knee', a: [9, 14], limb: 'knN', dmg: 42, w: 'm', push: 3.4, step: 7 },
  sweep: { clip: 'sweep', a: [12, 19], limb: 'anN', dmg: 40, w: 'm', push: 2, lift: 4.6, low: true, trip: true, step: 2 },
  airpunch: { clip: 'airpunch', a: [10, 18], limb: 'haN', dmg: 44, w: 'm', push: 4 },
  airkick: { clip: 'airkick', a: [9, 21], limb: 'anN', dmg: 48, w: 'm', push: 6 },
  flyknee: { clip: 'flyknee', a: [11, 20], limb: 'knN', dmg: 58, w: 'h', push: 8, lift: 7, step: 9 },
  shoulder: { clip: 'shoulder', a: [10, 19], limb: 'chest', dmg: 60, w: 'h', push: 13, lift: 4, step: 10 },
  slide: { clip: 'slide', a: [9, 24], limb: 'anN', dmg: 46, w: 'm', push: 3, lift: 5, low: true, trip: true, step: 10 },
  fendente: { clip: 'fendente', a: [11, 16], limb: 'arma', dmg: 52, w: 'm', push: 4, step: 4 },
  risalita: { clip: 'risalita', a: [10, 16], limb: 'arma', dmg: 54, w: 'm', push: 3, step: 4 },
  mulinello: { clip: 'mulinello', a: [16, 23], limb: 'arma', dmg: 82, w: 'h', push: 11, lift: 7, step: 5 },
});
export type MoveId = keyof typeof MOVES;

export type WeaponKind = 'katana' | 'martello' | 'lancia' | 'mazza' | 'chitarra' | 'palo' | 'cassa';
/** lunghezza, peso del colpo e quanti colpi regge */
export const WEAPONS: Record<WeaponKind, { len: number; mul: number; uses: number; name: string }> = {
  katana: { len: 92, mul: 1, uses: 9, name: 'Katana' },
  martello: { len: 74, mul: 1.4, uses: 6, name: 'Martello' },
  lancia: { len: 118, mul: 0.95, uses: 8, name: 'Lancia' },
  mazza: { len: 80, mul: 1.15, uses: 8, name: 'Mazza chiodata' },
  chitarra: { len: 74, mul: 1, uses: 99, name: 'Chitarra' },
  palo: { len: 132, mul: 1.3, uses: 5, name: 'Lampione' },
  cassa: { len: 24, mul: 1, uses: 1, name: 'Cassa' },
};
