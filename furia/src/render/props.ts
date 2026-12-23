import { TAU } from '../core/util';
import type { ArenaId } from '../game/arenas';
import type { BossId } from '../game/boss';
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
export const pugno = (sab = false) => fai('pugno' + sab, 84, 84, (c) => {
  P(c, 'M-60 -124 L58 -124 L66 -40 C96 -30 104 0 98 34 C96 70 74 96 40 104 L-46 104 C-82 94 -100 66 -98 30 C-100 -6 -88 -34 -66 -44 Z', '#7d6450', 7);
  P(c, 'M-60 -124 L-6 -124 L-14 -40 C-40 -34 -60 0 -56 40 C-60 70 -50 92 -40 104 L-46 104 C-82 94 -100 66 -98 30 C-100 -6 -88 -34 -66 -44 Z', '#5a4436', 0);
  P(c, 'M30 -36 C70 -30 88 0 82 34 C78 60 66 80 40 90 C60 60 66 0 30 -36 Z', '#b08c68', 0);
  c.strokeStyle = INK; c.lineWidth = 6; for (const x of [-52, -6, 40]) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x - 2, 100); c.stroke(); }
  P(c, 'M-86 14 C-60 -8 40 -10 84 12 L80 34 C30 16 -40 16 -84 36 Z', '#9a7a5c');
  c.strokeStyle = '#ffb45a'; c.lineWidth = 5; for (const l of [[-30, -116, -10, -80, -34, -50], [30, -110, 14, -70, 40, -44], [-70, 50, -58, 70, -64, 86], [10, 44, 20, 66, 10, 84]]) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.lineTo(l[4], l[5]); c.stroke(); }
  if (sab) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.62; c.fillStyle = '#ffc45a'; c.fillRect(-130, -130, 260, 260); c.globalAlpha = 1; }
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

// ------------------------------------------------------------------ evocazioni e oggetti nuovi
type Tre = readonly string[];
/** lupo di spirito, due fotogrammi di corsa */
export const lupo = (cs: Tre, n: number) => fai(`lupo${cs[1]}${n}`, 74, 46, (c) => {
  const a = n % 2 ? 1 : 0;
  P(c, a ? 'M-58 10 L-86 30 L-94 48 L-80 46 L-66 34 L-40 22 Z M30 14 L58 34 L78 36 L74 46 L52 46 L20 28 Z' : 'M-50 10 L-40 34 L-52 50 L-36 52 L-24 34 L-26 14 Z M34 14 L26 36 L34 52 L18 52 L10 34 L14 16 Z', cs[2]);
  P(c, 'M-60 -8 C-84 -20 -100 -40 -104 -52 C-86 -46 -66 -36 -52 -20 Z', cs[1]);
  P(c, 'M-62 -4 C-50 -28 -10 -30 20 -30 C34 -44 44 -50 52 -62 L62 -46 L72 -60 L76 -40 C92 -34 104 -24 106 -14 L90 -6 L70 -4 C58 10 40 24 10 22 C-20 26 -56 24 -62 -4 Z', cs[1]);
  P(c, 'M-62 -4 C-44 8 0 8 44 -6 C40 14 20 24 10 22 C-20 26 -56 24 -62 -4 Z', cs[2], 0); P(c, 'M-40 -22 C-10 -28 10 -26 22 -28 L4 -16 Z', cs[0], 0);
  P(c, 'M72 -4 L78 6 L84 -5 L90 4 L96 -7 Z', '#ffffff', 0); P(c, 'M70 -34 L84 -30 L74 -24 Z', '#ffffff', 0);
});
export const falco = (cs: Tre, n: number) => fai(`falco${cs[1]}${n}`, 70, 60, (c) => {
  if (n === 0) P(c, 'M-10 -6 C-30 -50 -60 -76 -92 -84 C-84 -50 -60 -10 -20 10 Z M10 -8 C14 -50 34 -78 60 -86 C60 -50 44 -14 24 6 Z', cs[1]); else if (n === 1) P(c, 'M-10 2 C-40 10 -76 30 -92 56 C-56 54 -26 38 -6 16 Z M14 4 C36 14 56 34 62 58 C40 52 20 36 8 16 Z', cs[1]); else P(c, 'M-4 -10 C-40 -30 -70 -30 -98 -18 C-70 -6 -40 8 -10 12 Z', cs[1]);
  if (n < 2) P(c, n ? 'M-10 2 C-40 10 -66 26 -80 44 C-50 40 -26 30 -10 14 Z' : 'M-14 -6 C-30 -40 -54 -62 -78 -70 C-70 -44 -50 -14 -20 4 Z', cs[0], 0);
  P(c, 'M-50 10 L-76 26 L-46 26 C-10 30 30 22 48 2 L68 8 L58 -8 C48 -24 30 -22 20 -12 C-6 -10 -34 -4 -50 10 Z', cs[2]); P(c, 'M-40 10 C-10 -2 18 -4 30 -12 C44 -12 44 2 30 10 C6 18 -20 18 -40 10 Z', cs[1], 0); P(c, 'M52 -8 L70 6 L54 6 Z', '#ffd23d', 3); P(c, 'M38 -10 L46 -8 L40 -4 Z', '#ffffff', 0);
});
/** pupazzo appeso, con le lame al posto delle mani; quattro angoli del giro */
export const burattino = (cs: Tre, n: number) => fai(`bur${cs[1]}${n}`, 96, 92, (c) => {
  const k = [1, 0.55, -0.2, -0.8][n % 4], x = (v: number) => v * k;
  for (const d of [-1, 1]) { P(c, `M${x(d * 20)} -34 L${x(d * 62)} -22 L${x(d * 60)} -8 L${x(d * 18)} -18 Z`, '#c89a66'); P(c, `M${x(d * 58)} -26 L${x(d * 138)} -34 L${x(d * 60)} -4 Z`, '#dfe6f2'); }
  P(c, 'M-16 30 L-22 84 L-34 92 L-8 92 L-4 34 Z M16 30 L22 84 L34 92 L8 92 L4 34 Z', '#8a5a34'); P(c, 'M-26 -40 L26 -40 L20 0 L34 40 L-34 40 L-20 0 Z', cs[1]); P(c, `M${x(-10)} -40 L${x(10)} -40 L${x(14)} 40 L${x(-14)} 40 Z`, cs[0], 0);
  P(c, 'M-24 -58 C-24 -86 24 -86 24 -58 C24 -36 -24 -36 -24 -58 Z', '#f4e4cc'); P(c, `M${x(-12) - 5} -64 h9 v9 h-9 Z M${x(12) - 4} -64 h9 v9 h-9 Z`, INK, 0); P(c, `M${x(-10)} -48 L0 -42 L${x(10)} -48`, cs[1], 3); P(c, 'M-28 -74 L0 -108 L28 -74 Z', cs[2]);
}, 18);
/** lancetta d'orologio che gira */
export const lancetta = (cs: Tre, n: number) => fai(`lanc${cs[1]}${n % 8}`, 74, 74, (c) => { c.rotate((n % 8) * TAU / 8); P(c, 'M-60 -6 L30 -8 L36 -26 L104 0 L36 26 L30 8 L-60 6 L-78 16 L-78 -16 Z', cs[1]); P(c, 'M-60 -5 L30 -6 L38 -18 L96 0 Z', cs[0], 0); c.fillStyle = cs[2]; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.stroke(); c.fill(); P(c, 'M-5 -5 h10 v10 h-10 Z', cs[0], 0); });
/** muro di cristalli dell'elemento */
export const barriera = (cs: Tre) => fai('barr' + cs[1], 60, 82, (c) => { for (const [x, h, l] of [[-44, 120, -16], [44, 130, 18], [-20, 190, -8], [24, 206, 10], [2, 236, 0]]) { P(c, `M${x - 20} 122 L${x - 15 + l} ${122 - h * 0.8} L${x + l} ${122 - h} L${x + 15 + l} ${122 - h * 0.78} L${x + 20} 122 Z`, cs[1]); P(c, `M${x - 18} 122 L${x - 13 + l} ${122 - h * 0.8} L${x + l} ${124 - h} L${x - 3 + l} 122 Z`, cs[0], 0); P(c, `M${x + 8} 122 L${x + 4 + l} ${122 - h * 0.7} L${x + 14 + l} ${122 - h * 0.76} L${x + 19} 122 Z`, cs[2], 0); } });
export const cassa = (n = 0) => fai('cassa' + n, 30, 30, (c) => { c.scale(0.95, 0.95); c.rotate((n % 8) * TAU / 8); weapon(c, 'cassa', { x: 0, y: 27 }, 90, null); });
/** lampione piantato a terra */
export const lampione = () => fai('lampione', 34, 82, (c) => { c.scale(0.98, 0.98); P(c, 'M-22 122 L-16 104 L16 104 L22 122 Z', '#2f3748'); weapon(c, 'palo', { x: 0, y: 74 }, 180, null); }, 12);
/** parete in fondo all'arena: 0 intera, 1 e 2 con le crepe, 3 il buco già fatto */
const PARETE: Record<ArenaId, [string, string, string]> = { tetti: ['#8a6ac8', '#4a3478', '#20143c'], tempio: ['#e8a890', '#a04a4a', '#4a1c34'], vulcano: ['#b0604a', '#5c2a2c', '#22101a'], ghiaccio: ['#e4fbff', '#7cc4e8', '#2a6aa8'], treno: ['#e8b080', '#a8583c', '#4a2234'], giungla: ['#c4d89a', '#6a8a5c', '#24402f'], colosseo: ['#f0cc98', '#b8804e', '#5a3428'], vuoto: ['#e8b0ff', '#8a4ac8', '#30105c'] };
export const parete = (id: ArenaId, st: number) => fai(`par${id}${st}`, 46, 120, (c) => {
  const [a, b, d] = PARETE[id]; c.translate(0, 180);
  for (let y = 0, k = 0; y > -330; y -= 44, k++) for (let x = -58; x < 58; x += 38) { const o = k % 2 ? 19 : 0, X = x + o - 10; if (X > 50) continue; if (st === 3 && y > -250 && y < -10 && Math.abs(X + 18) < 34 + ((k * 13) % 15)) continue; if (y < -286 && (X + k) % 3 === 0) continue; const w = Math.min(36, 60 - X); P(c, `M${X} ${y} h${w} v-42 h${-w} Z`, b, 4); P(c, `M${X} ${y - 42} h${w} v7 h${-w} Z M${X} ${y} h6 v-42 h-6 Z`, a, 0); P(c, `M${X} ${y} h${w} v-6 h${-w} Z`, d, 0); }
  if (st === 1 || st === 2) { c.strokeStyle = INK; c.lineWidth = 6; const r = st === 1 ? [[0, -120, -26, -160, -14, -200], [0, -120, 28, -150], [0, -120, 16, -80, 4, -50]] : [[0, -120, -28, -160, -14, -210, -34, -260], [0, -120, 30, -158, 20, -220], [0, -120, 18, -80, 4, -40, 14, -8], [0, -120, -40, -100, -52, -60], [0, -120, 46, -96, 56, -60]]; for (const l of r) { c.beginPath(); c.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); c.stroke(); } if (st === 2) P(c, 'M-14 -134 L12 -138 L18 -112 L-6 -104 Z', INK, 0); }
}, 12);

// ------------------------------------------------------------------ giganti: testa, mani e busto separati, legati da anelli
export const TINTE_BOSS: Record<BossId, [string, string, string]> = { colosso: ['#d8c49a', '#8a7a62', '#4a3c38'], regina: ['#a8fff0', '#2f9ab0', '#174a78'], divoratore: ['#ff9ae8', '#7a2a9a', '#2c0a48'] };
/** umore: 0 calmo, 1 bocca aperta (raggio), 2 stordito */
export const testaBoss = (id: BossId, um: number) => fai(`tb${id}${um}`, 100, 108, (c) => {
  const [a, b, d] = TINTE_BOSS[id]; c.scale(-1, 1); // guarda a sinistra, verso i lottatori
  if (id === 'colosso') {
    P(c, 'M-96 60 L-108 -20 L-86 -100 L-30 -134 L46 -128 L100 -84 L112 -10 L98 40 L104 92 L60 134 L-20 132 L-70 108 Z', b, 7); P(c, 'M-96 60 L-108 -20 L-86 -100 L-30 -134 L-34 -60 L-50 40 L-20 132 L-70 108 Z', d, 0); P(c, 'M-24 -130 L46 -126 L96 -84 L60 -74 L10 -84 Z', a, 0);
    P(c, 'M4 -52 L104 -40 L112 -16 L2 -20 Z', d, 5); if (um === 2) { c.strokeStyle = '#ffe08a'; c.lineWidth = 7; for (const x of [34, 82]) { c.beginPath(); c.moveTo(x - 11, -8); c.lineTo(x + 11, 12); c.moveTo(x + 11, -8); c.lineTo(x - 11, 12); c.stroke(); } } else { P(c, 'M14 -18 L58 -14 L52 12 L18 8 Z M72 -13 L108 -10 L100 13 L76 11 Z', '#ff8a2a', 5); P(c, 'M26 -10 L48 -8 L44 4 L28 2 Z M82 -7 L98 -6 L94 5 L84 4 Z', '#fff3b0', 0); }
    P(c, 'M52 14 L78 14 L86 48 L48 46 Z', a, 5); if (um === 1) { P(c, 'M10 64 L102 60 L94 118 L20 124 Z', '#ff7a1f', 6); P(c, 'M26 76 L90 72 L82 106 L34 110 Z', '#fff0a0', 0); } else P(c, 'M10 72 L102 66 L98 92 L16 98 Z', INK, 5); P(c, 'M18 74 L34 73 L30 92 L20 92 Z M44 72 L60 71 L58 90 L46 91 Z M72 70 L90 68 L88 88 L74 89 Z', '#f0e4c4', 0);
    P(c, 'M-90 -96 C-70 -150 -20 -152 10 -140 C40 -152 80 -130 92 -96 C70 -104 50 -112 30 -106 C0 -118 -50 -112 -90 -96 Z', '#5a8a3c', 6); P(c, 'M-60 -122 C-30 -140 10 -136 40 -128 C10 -128 -30 -124 -60 -122 Z', '#a8d060', 0); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-60, -40); c.lineTo(-40, 0); c.lineTo(-62, 30); c.moveTo(-40, 0); c.lineTo(-16, 14); c.stroke();
  } else if (id === 'regina') {
    P(c, 'M-40 -60 L-120 -140 L-84 -70 L-140 -80 L-96 -24 L-146 -2 L-92 18 L-130 60 L-60 50 Z', a, 6); P(c, 'M-40 -56 L-98 -118 L-70 -56 L-112 -66 L-80 -16 L-110 -2 L-76 14 L-104 48 L-56 44 Z', '#3ad0c8', 0);
    P(c, 'M-60 80 C-90 20 -80 -70 -20 -100 C30 -120 80 -96 100 -56 C120 -30 146 -14 140 6 C130 22 100 22 70 26 L20 34 L60 48 C90 52 112 56 104 72 C80 100 30 104 -4 96 C-14 120 -40 130 -60 80 Z', b, 7); P(c, 'M-60 80 C-90 20 -80 -70 -20 -100 C-44 -40 -40 30 -4 96 C-14 120 -40 130 -60 80 Z', d, 0); P(c, 'M-6 -98 C40 -108 76 -88 94 -56 C60 -72 24 -76 -6 -98 Z', a, 0);
    P(c, 'M20 34 L70 26 L134 12 L104 66 L60 50 Z', um === 1 ? '#e8ffff' : '#3a0c28', 5); P(c, 'M44 30 L54 52 L64 28 Z M76 26 L84 46 L92 22 Z M106 20 L112 36 L120 15 Z M50 50 L56 36 L66 52 Z M84 58 L88 44 L96 62 Z', '#ffffff', 0);
    if (um === 2) { c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.moveTo(40, -46); c.lineTo(66, -22); c.moveTo(66, -46); c.lineTo(40, -22); c.stroke(); } else { P(c, 'M30 -48 L84 -30 L60 -14 L36 -22 Z', '#ffe04a', 5); P(c, 'M56 -40 L64 -36 L58 -16 L52 -18 Z', INK, 0); }
    P(c, 'M-30 -96 L-44 -142 L-10 -116 L6 -158 L24 -116 L56 -146 L52 -98 C24 -108 -4 -108 -30 -96 Z', '#ffd23d', 6); P(c, 'M-20 -104 L-32 -128 L-8 -108 Z M0 -112 L6 -140 L16 -110 Z', '#fff6c0', 0); c.fillStyle = '#ff5a9a'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(8, -108, 8, 0, TAU); c.stroke(); c.fill(); for (const [x, y] of [[-30, -10], [-20, 24], [-40, 40], [0, -40]]) { c.fillStyle = a; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
  } else {
    P(c, 'M-30 -90 C-80 -120 -110 -150 -118 -160 C-70 -154 -20 -140 10 -104 Z M50 -100 C64 -140 96 -156 130 -160 C116 -130 104 -104 88 -76 Z', d, 6); P(c, 'M60 -100 C72 -128 92 -144 118 -152 C104 -128 92 -104 80 -84 Z', a, 0);
    P(c, 'M-104 0 C-104 -70 -50 -116 20 -112 C90 -110 124 -50 120 10 C118 80 70 130 0 130 C-70 130 -104 70 -104 0 Z', b, 7); P(c, 'M-104 0 C-104 -70 -50 -116 0 -112 C-60 -70 -64 70 0 130 C-70 130 -104 70 -104 0 Z', d, 0); P(c, 'M20 -106 C76 -104 104 -70 110 -30 C84 -66 50 -84 10 -92 Z', a, 0);
    const g = um === 1 ? 1.25 : 1; c.save(); c.translate(24, 46); c.scale(1, g); P(c, 'M-72 -30 C-40 -54 60 -54 92 -24 C96 30 60 66 12 66 C-40 66 -72 30 -72 -30 Z', '#12021e', 6); P(c, 'M-40 10 C-10 -10 40 -10 64 12 C56 44 -30 46 -40 10 Z', um === 1 ? '#ffffff' : '#ff3ab8', 0); P(c, 'M-64 -32 L-50 -2 L-38 -42 L-24 -4 L-10 -48 L6 -6 L20 -48 L36 -4 L48 -44 L62 -2 L74 -34 L88 -20 L60 -52 L-30 -52 Z M-50 34 L-34 14 L-20 54 L-6 22 L10 62 L24 22 L40 56 L54 16 L70 32 L30 70 L-20 70 Z', '#fff0fa', 0); c.restore();
    for (const [x, y, q] of [[-20, -56, 15], [26, -68, 19], [74, -52, 14]]) { c.fillStyle = um === 2 ? '#5a3a70' : '#ffe04a'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(x, y, q, 0, TAU); c.stroke(); c.fill(); if (um !== 2) { c.fillStyle = INK; c.beginPath(); c.ellipse(x + 4, y, q * 0.26, q * 0.8, 0, 0, TAU); c.fill(); } else { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.stroke(); } }
  }
}, 22);
/** 0 pugno chiuso, 1 palmo aperto */
export const manoBoss = (id: BossId, ap: number) => fai(`mb${id}${ap}`, 72, 72, (c) => {
  const [a, b, d] = TINTE_BOSS[id], u = id === 'colosso' ? '#5a8a3c' : id === 'regina' ? '#ffd23d' : '#fff0fa';
  if (ap) { P(c, 'M-84 -30 C-90 -46 -70 -50 -62 -40 L-30 -20 L-88 -2 C-100 4 -96 22 -82 20 L-34 16 L-82 36 C-92 44 -82 58 -70 52 L-24 38 L-50 66 C-54 78 -40 84 -32 76 L10 52 C50 56 90 40 96 4 C98 -36 60 -62 20 -56 L-14 -82 C-26 -92 -40 -80 -32 -68 L-6 -40 Z', b, 7); P(c, 'M-4 -36 L20 -52 C56 -58 90 -34 92 0 C70 -26 40 -34 -4 -36 Z', a, 0); P(c, 'M10 52 C50 56 90 40 96 4 C76 26 50 34 6 34 Z', d, 0); if (id !== 'colosso') P(c, 'M-84 -30 L-104 -40 L-78 -44 Z M-88 0 L-108 8 L-86 20 Z M-82 36 L-98 54 L-72 52 Z', u, 4); }
  else { P(c, 'M-78 -34 C-70 -64 -20 -76 24 -70 C70 -66 98 -40 98 2 C98 44 70 72 22 74 L-50 76 C-84 70 -96 44 -92 14 C-94 -6 -90 -22 -78 -34 Z', b, 7); P(c, 'M-60 -46 C-20 -66 50 -64 84 -26 C50 -42 0 -44 -60 -30 Z', a, 0); P(c, 'M-90 20 C-60 40 40 50 96 10 C92 48 66 72 22 74 L-50 76 C-84 70 -94 44 -90 20 Z', d, 0); c.strokeStyle = INK; c.lineWidth = 6; for (const x of [-52, -14, 24]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x - 4, 70); c.stroke(); } for (const x of [-72, -34, 4, 42]) P(c, `M${x - 13} -22 L${x} -42 L${x + 13} -22 L${x} -8 Z`, u, 4); }
}, 18);
export const bustoBoss = (id: BossId) => fai('bb' + id, 176, 170, (c) => {
  const [a, b, d] = TINTE_BOSS[id]; P(c, 'M-240 250 C-262 120 -254 -60 -180 -130 C-120 -184 -40 -160 10 -190 C90 -220 200 -190 262 -120 L262 250 Z', mix2(b, d), 9); P(c, 'M-240 250 C-262 120 -254 -60 -180 -130 C-150 -100 -170 120 -130 250 Z', d, 0); P(c, 'M-170 -132 C-120 -176 -40 -154 10 -182 C70 -204 140 -200 200 -168 C120 -168 40 -140 -30 -118 C-80 -108 -130 -110 -170 -132 Z', a, 0);
  if (id === 'colosso') { c.strokeStyle = INK; c.lineWidth = 8; for (const l of [[-150, -40, -60, -20, -20, 60], [-60, -20, 40, -60], [-20, 60, 100, 40, 160, 120], [-20, 60, -60, 160]]) { c.beginPath(); c.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); c.stroke(); } P(c, 'M-190 -120 C-140 -180 -80 -170 -40 -160 C-70 -130 -140 -110 -190 -120 Z M60 -196 C110 -214 170 -190 200 -160 C150 -170 100 -170 60 -196 Z', '#5a8a3c', 6); orbita(c, -40, 60, '#ff8a2a', '#fff3b0'); }
  else if (id === 'regina') { for (let y = -90, k = 0; y < 250; y += 46, k++) P(c, `M${-120 - k * 6} ${y} C-60 ${y + 34} 60 ${y + 34} ${150} ${y} L150 ${y + 26} C60 ${y + 56} -60 ${y + 56} ${-120 - k * 6} ${y + 28} Z`, k % 2 ? '#a8e8d8' : '#74c8c4', 4); P(c, 'M-190 -110 L-256 -190 L-170 -160 L-160 -226 L-110 -160 Z', a, 6); orbita(c, -10, -60, '#ff5a9a', '#ffffff'); }
  else { for (const [x, y] of [[-140, -10], [-60, 60], [40, -40], [110, 70], [-100, 150], [20, 160]]) { P(c, `M${x - 34} ${y} C${x - 14} ${y - 26} ${x + 14} ${y - 26} ${x + 34} ${y} C${x + 14} ${y + 24} ${x - 14} ${y + 24} ${x - 34} ${y} Z`, '#ffe04a', 6); P(c, `M${x - 5} ${y - 16} h10 v32 h-10 Z`, INK, 0); } P(c, 'M-200 -120 L-244 -230 L-140 -154 Z M60 -190 L90 -250 L130 -186 Z', a, 6); }
}, 22);
const mix2 = (a: string, b: string) => { const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v * 0.7 + y[i] * 0.3)).join(',')})`; };
const orbita = (c: Ctx, x: number, y: number, a: string, b: string) => { c.strokeStyle = INK; c.lineWidth = 7; c.fillStyle = a; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.stroke(); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(x - 6, y - 6, 14, 0, TAU); c.fill(); };
/** un pezzo di parete che vola via */
export const pezzo = (id: ArenaId, n: number) => fai(`pz${id}${n % 4}${(n >> 2) % 4}`, 18, 18, (c) => { const [a, b, d] = PARETE[id]; c.rotate(((n >> 2) % 4) * 0.4); P(c, n % 2 ? 'M-20 -12 L8 -18 L21 0 L10 17 L-16 14 Z' : 'M-22 -8 L16 -14 L20 10 L-14 16 Z', b, 4); P(c, 'M-18 -10 L8 -15 L15 -4 L-8 -2 Z', a, 0); P(c, 'M-12 12 L10 14 L16 2 Z', d, 0); });
/** tessera della tendina di mattoni fra una zona e l'altra */
export const tessera = (id: ArenaId) => fai('tes' + id, 26, 26, (c) => { const [a, b, d] = PARETE[id]; c.fillStyle = d; c.fillRect(-60, -60, 120, 120); for (const [x, y, w] of [[-39, -39, 78], [-39, -12, 36], [0, -12, 39], [-39, 15, 78]]) { c.fillStyle = b; c.fillRect(x + 2, y + 2, w - 4, 23); c.fillStyle = a; c.fillRect(x + 2, y + 2, w - 4, 4); } }, 14);
const sagome = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** la stessa figura tutta bianca: il lampo di chi è colpito */
export function bianca(im: HTMLCanvasElement) { let s = sagome.get(im); if (!s) { const [cv, c] = tela(im.width, im.height); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, im.width, im.height); sagome.set(im, (s = cv)); } return s; }
