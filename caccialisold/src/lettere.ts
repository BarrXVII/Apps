/** Lettering fatto da noi: ogni lettera è un gesto di pennello, non un carattere. Linea di base a 0, verso l'alto è negativo. */
import { BLU } from './pennello';
const G: Record<string, [number, string]> = {
  a: [1.0, 'M.78 -.7C.6 -1.04 .05 -1 .05 -.48C.05 .06 .58 .1 .78 -.38M.8 -.95C.74 -.5 .74 -.1 .98 -.05'],
  c: [0.84, 'M.76 -.76C.5 -1.1 .05 -.95 .05 -.45C.05 .1 .55 .1 .8 -.18'],
  C: [1.28, 'M1.14 -1.3C.9 -1.88 .05 -1.62 .05 -.75C.05 .15 .85 .15 1.2 -.3'],
  i: [0.46, 'M.16 -.92C.1 -.4 .1 0 .4 -.05M.2 -1.36L.21 -1.34'],
  l: [0.5, 'M.17 -1.66C.1 -.8 .05 0 .44 -.05'],
  s: [0.8, 'M.7 -.82C.4 -1.12 .05 -.9 .12 -.66C.2 -.44 .72 -.5 .68 -.2C.62 .1 .2 .08 .03 -.14'],
  o: [0.95, 'M.45 -.95C-.1 -.95 -.05 .03 .43 .03C.96 .03 .95 -.95 .41 -.94'],
  d: [1.02, 'M.74 -.65C.55 -1.0 .05 -.95 .05 -.45C.05 .08 .6 .1 .76 -.4M.84 -1.66C.74 -.8 .74 -.05 1.0 -.05'],
  N: [1.34, 'M.08 .02C.15 -.5 .12 -1.1 .2 -1.5C.45 -1 .8 -.5 1.03 -.02C1.05 -.6 1.1 -1.1 1.24 -1.62'],
  g: [0.98, 'M.76 -.7C.6 -1.0 .05 -.98 .05 -.5C.05 0 .6 0 .77 -.42M.82 -.95C.8 -.3 .95 .62 .46 .66C.2 .68 -.02 .5 .0 .3'],
  u: [1.02, 'M.1 -.92C.02 -.4 .08 .02 .38 .02C.65 .02 .76 -.4 .78 -.92C.75 -.5 .74 -.05 1.0 -.04'],
  m: [1.4, 'M.1 -.92C.12 -.6 .1 -.3 .1 0M.1 -.5C.2 -1.05 .62 -1.05 .62 -.55L.62 0M.62 -.5C.72 -1.05 1.14 -1.05 1.14 -.55C1.14 -.2 1.12 0 1.36 -.04'],
  t: [0.72, 'M.36 -1.42C.3 -.7 .2 .03 .62 0M.02 -.9C.25 -.86 .5 -.9 .74 -.97'],
  "'": [0.34, 'M.22 -1.62C.28 -1.45 .22 -1.28 .08 -1.18'], ' ': [0.5, ''],
};
export const larga = (t: string) => [...t].reduce((a, l) => a + G[l][0] + 0.12, 0);
/** scrive `t` centrato in x: `h` è quanto vale un'unità; le lettere ballano un poco, come dipinte */
export function scrivi(c: CanvasRenderingContext2D, t: string, x: number, y: number, h: number, col: [string, string], curva = 0.1) {
  const W = larga(t), passi: [number, string, number, number][] = [[0.62, '#00000033', 0.05, 0.09], [0.56, BLU, 0, 0], [0.4, '#fff6df', 0, 0], [0.27, '', 0, 0], [0.06, '#ffffffb0', -0.05, -0.06]];
  c.save(); c.lineCap = c.lineJoin = 'round'; const g = c.createLinearGradient(0, -1.5, 0, 0.3); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  for (const [w, s, dx, dy] of passi) { let p = -W / 2; [...t].forEach((l, i) => { const m = (p + G[l][0] / 2) / (W / 2); c.save(); c.translate(x + (p + dx) * h, y + (dy + curva * m * m * 2.2 + (i % 2 ? 0.05 : -0.04)) * h); c.rotate(curva * m * 0.9 + (i % 3 - 1) * 0.025); c.scale(h, h); c.lineWidth = w; c.strokeStyle = s || g; if (G[l][1]) c.stroke(new Path2D(G[l][1])); c.restore(); p += G[l][0] + 0.12; }); }
  c.restore();
}
