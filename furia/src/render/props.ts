import { TAU } from '../core/util';
import type { WeaponKind } from '../game/moves';
import { weapon } from './body';
import { U, pixela, tela, type Ctx } from './pix';

/** Oggetti delle supreme e dell'arena, disegnati una volta e portati sulla griglia dei pixel. */
const memo = new Map<string, HTMLCanvasElement>();
/** le misure dentro `f` sono in pixel del gioco per 3 */
function fai(k: string, w: number, h: number, f: (c: Ctx) => void, tinte = 14): HTMLCanvasElement {
  let v = memo.get(k); if (v) return v;
  const [cv, c] = tela(w, h, true); c.scale(1 / 3, 1 / 3); c.translate((w * 3) / 2, (h * 3) / 2); c.lineJoin = 'round'; c.lineCap = 'round'; f(c); c.setTransform(1, 0, 0, 1, 0, 0); pixela(cv, c, tinte, 0.3, 0.5); memo.set(k, (v = cv)); return v;
}
const INK = '#120d18';
const P = (c: Ctx, d: string, f: string, w = 5) => { const p = new Path2D(d); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(p); } c.fillStyle = f; c.fill(p); };

export const drago = (cs: readonly string[]) => fai('drago' + cs[1], 58, 46, (c) => {
  P(c, 'M-60 -6 C-78 -34 -60 -60 -34 -52 C-40 -62 -36 -66 -30 -68 C-20 -56 -6 -50 8 -46 C34 -44 58 -26 78 -14 C84 -8 80 0 70 0 L30 6 L64 14 C70 22 58 30 44 28 C16 32 -14 40 -34 30 C-50 24 -58 12 -60 -6 Z', cs[2]);
  P(c, 'M-52 -8 C-62 -34 -44 -48 -24 -42 C6 -40 40 -26 70 -10 C56 -4 34 0 12 0 C-12 0 -30 10 -36 20 C-46 14 -50 4 -52 -8 Z', cs[1], 0);
  P(c, 'M-36 -34 C-10 -36 20 -28 44 -16 C20 -20 -14 -24 -36 -34 Z', cs[0], 0);
  P(c, 'M26 6 L32 18 L38 5 L44 16 L50 3 L56 12 L62 1 Z M22 8 L16 20 L12 8 Z', '#ffffff', 0);
  P(c, 'M-2 -26 L18 -18 L4 -14 Z', '#ffffff', 3);
  P(c, 'M-30 -48 C-46 -64 -66 -64 -80 -56 C-62 -52 -52 -44 -44 -34 Z M-50 -30 C-66 -38 -80 -30 -86 -22 C-72 -24 -62 -18 -56 -8 Z', cs[0]);
});
export const testaSerpe = (cs: readonly string[]) => fai('serpe' + cs[1], 60, 44, (c) => {
  P(c, 'M-70 -10 C-60 -50 -20 -56 10 -44 C40 -38 66 -22 80 -8 C78 2 60 2 34 2 L-4 6 L40 14 C56 18 50 28 34 30 C0 36 -40 36 -64 18 Z', cs[2]);
  P(c, 'M-62 -10 C-50 -42 -16 -46 10 -36 C38 -30 60 -18 72 -8 C40 -6 0 -6 -20 6 C-36 14 -56 10 -62 -10 Z', cs[1], 0); P(c, 'M-40 -30 C-10 -40 30 -28 50 -16 C20 -22 -14 -24 -40 -30 Z', cs[0], 0);
  P(c, 'M30 2 L36 14 L42 2 Z M46 1 L52 11 L58 0 Z', '#ffffff', 0); P(c, 'M2 -26 L22 -18 L6 -14 Z', '#fff7b0', 3);
  P(c, 'M-30 -44 L-52 -66 L-50 -42 L-78 -52 L-66 -26 L-88 -22 L-66 -8 Z', cs[0]);
});
/** anello del corpo, raggio in pixel */
export const anello = (cs: readonly string[], r: number) => fai(`seg${cs[1]}${r}`, r * 2 + 6, r * 2 + 6, (c) => {
  const R = r * 3; c.fillStyle = INK; c.beginPath(); c.arc(0, 0, R + 3, 0, TAU); c.fill(); c.fillStyle = cs[2]; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = cs[1]; c.beginPath(); c.arc(0, -R * 0.22, R * 0.76, 0, TAU); c.fill(); c.fillStyle = cs[0]; c.beginPath(); c.ellipse(0, -R * 0.55, R * 0.42, R * 0.24, 0, 0, TAU); c.fill();
});
export const pugno = () => fai('pugno', 84, 84, (c) => {
  P(c, 'M-60 -124 L58 -124 L66 -40 C96 -30 104 0 98 34 C96 70 74 96 40 104 L-46 104 C-82 94 -100 66 -98 30 C-100 -6 -88 -34 -66 -44 Z', '#7d6450', 7);
  P(c, 'M-60 -124 L-6 -124 L-14 -40 C-40 -34 -60 0 -56 40 C-60 70 -50 92 -40 104 L-46 104 C-82 94 -100 66 -98 30 C-100 -6 -88 -34 -66 -44 Z', '#5a4436', 0);
  P(c, 'M30 -36 C70 -30 88 0 82 34 C78 60 66 80 40 90 C60 60 66 0 30 -36 Z', '#b08c68', 0);
  c.strokeStyle = INK; c.lineWidth = 6; for (const x of [-52, -6, 40]) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x - 2, 100); c.stroke(); }
  P(c, 'M-86 14 C-60 -8 40 -10 84 12 L80 34 C30 16 -40 16 -84 36 Z', '#9a7a5c');
  c.strokeStyle = '#ffb45a'; c.lineWidth = 5; for (const l of [[-30, -116, -10, -80, -34, -50], [30, -110, 14, -70, 40, -44], [-70, 50, -58, 70, -64, 86], [10, 44, 20, 66, 10, 84]]) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.lineTo(l[4], l[5]); c.stroke(); }
}, 20);
export const palmo = (cs: readonly string[]) => fai('palmo' + cs[1], 76, 92, (c) => {
  const D = 'M-50 128 C-74 90 -86 50 -80 20 L-104 -20 C-108 -38 -90 -42 -80 -30 L-56 6 L-58 -84 C-58 -104 -34 -104 -32 -84 L-26 -20 L-20 -108 C-18 -128 6 -128 6 -108 L6 -22 L18 -98 C22 -116 44 -112 42 -94 L32 -14 L52 -62 C60 -78 80 -70 74 -52 L58 10 C62 60 48 100 36 128 Z';
  P(c, D, cs[1], 7); c.save(); c.clip(new Path2D(D)); P(c, 'M-50 128 C-74 90 -86 50 -80 20 L-60 20 C-60 70 -40 100 -20 128 Z', cs[2], 0); P(c, 'M-14 60 C10 40 40 40 54 20 L60 60 C40 90 10 100 -14 60 Z', cs[0], 0); c.strokeStyle = cs[0]; c.lineWidth = 6; for (const [x, y] of [[-46, -90], [-8, -114], [32, -100], [64, -58]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x * 0.8, y * 0.3); c.stroke(); } c.restore();
  c.strokeStyle = cs[2]; c.lineWidth = 5; c.beginPath(); c.arc(-6, 44, 26, 0, TAU); c.moveTo(-6, 26); c.lineTo(-6, 62); c.moveTo(-24, 44); c.lineTo(12, 44); c.stroke();
});
export const masso = (r = 10) => fai('masso' + r, r * 2 + 8, r * 2 + 8, (c) => { const k = r / 10; c.scale(k, k); P(c, 'M-28 6 L-22 -20 L0 -30 L24 -18 L30 8 L10 28 L-16 26 Z', '#6b4a3c'); P(c, 'M-22 -20 L0 -30 L24 -18 L6 -8 Z', '#a87a58', 0); P(c, 'M30 8 L10 28 L6 -8 L24 -18 Z', '#3a2430', 0); });
export const trave = () => fai('trave', 72, 22, (c) => { c.fillStyle = INK; c.fillRect(-106, -32, 212, 62); c.fillStyle = '#c8553a'; c.fillRect(-102, -28, 204, 54); c.fillStyle = '#ff9a5a'; c.fillRect(-102, -28, 204, 10); c.fillStyle = '#6e2a30'; c.fillRect(-102, 14, 204, 12); c.fillStyle = '#ffd23d'; for (let x = -96; x < 100; x += 36) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x + 14, -16); c.lineTo(x + 28, -16); c.lineTo(x + 14, 12); c.fill(); } }, 12);
export const ghiacciolo = () => fai('ghiacciolo', 14, 34, (c) => { P(c, 'M-16 -46 L16 -46 L10 0 L0 46 L-9 4 Z', '#58b8f0'); P(c, 'M-12 -44 L0 -44 L-2 20 L-7 2 Z', '#e8fbff', 0); });
export function arma(k: WeaponKind, giro: number): HTMLCanvasElement {
  const n = ((Math.round(giro) % 16) + 16) % 16;
  return fai(`arma${k}${n}`, 96, 96, (c) => { c.scale(3 / U, 3 / U); const a = (n / 16) * 360, r = (a * Math.PI) / 180, l = 34; weapon(c, k, { x: -Math.sin(r) * l, y: -Math.cos(r) * l }, a, null); }, 16);
}
