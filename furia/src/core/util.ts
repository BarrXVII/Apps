export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export interface V { x: number; y: number }

export const ease = {
  /** parte piano e arriva di colpo: è il colpo che scatta */
  i: (t: number) => t * t * t,
  /** arriva e si posa */
  o: (t: number) => 1 - (1 - t) ** 3,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  /** supera il bersaglio e torna */
  b: (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  l: (t: number) => t,
};
export type Ease = keyof typeof ease;

/** Generatore ripetibile: stesso seme, stessa partita (serve anche ai test). */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = () => number;

export function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
const h2 = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
/** mescola due colori #rrggbb */
export function mix(a: string, b: string, t: number) {
  const A = hex(a), B = hex(b);
  return '#' + h2(lerp(A[0], B[0], t)) + h2(lerp(A[1], B[1], t)) + h2(lerp(A[2], B[2], t));
}
export function rgba(c: string, a: number) {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}
