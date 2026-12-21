// Utilità condivise: numeri casuali ripetibili, interpolazioni, curve e molle.

export type RNG = () => number;

export function mulberry32(seed: number): RNG {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash intero di due coordinate, stabile: serve per varianti di tile e decorazioni. */
export function hash2(x: number, y: number, s = 0): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);
export const randInt = (r: RNG, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
export const pick = <T>(r: RNG, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
export function shuffle<T>(r: RNG, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Curve (natural-motion): chi entra rallenta alla fine, chi esce accelera.
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const backOut = (t: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const elasticOut = (t: number) =>
  t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;

/** Molla a passo fisso (natural-motion): stabile anche se il frame rate cala. */
export function spring(k = 170, c = 26, m = 1) {
  let x = 0, v = 0, target = 0, acc = 0;
  return {
    set(to: number) { target = to; },
    jump(to: number) { x = target = to; v = 0; },
    kick(dv: number) { v += dv; },
    step(dt: number) {
      acc += Math.min(dt, 0.1);
      while (acc >= 1 / 120) {
        const a = (-k * (x - target) - c * v) / m;
        v += a / 120; x += v / 120; acc -= 1 / 120;
      }
      return x;
    },
    get value() { return x; },
  };
}

export function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function fmtNum(n: number) {
  return Math.floor(n).toLocaleString('it-IT');
}
