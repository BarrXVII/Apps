/** La mappa: tonda e piccola mentre giri, grande coi nomi se la apri. */
import { LOCALI, PX, PZ, SUOLO } from './pianta';
import { NOMI } from './mondo';
import { AREE, EDIFICI, QUOTE, HX, SCALE, VIE, type P2 } from './tollo';

const K = 3; let foglio: HTMLCanvasElement | null = null;
const COL: Record<string, string> = { casa: '#ffd8a0', pub: '#ffb02a', ristorante: '#5affb0', cinema: '#ff3a5a', mobili: '#5ad0ff', alimentari: '#ffe04a', discoteca: '#ff4ad8', palestra: '#ff7a2a', cella: '#6aa8ff' };
function disegna() {
  if (foglio) return foglio; foglio = document.createElement('canvas'); foglio.width = PX * 2 * K; foglio.height = PZ * 2 * K; const x = foglio.getContext('2d')!; x.scale(K, K); x.translate(PX, PZ);
  // il fondo prende luce dalle pendenze, così si vede dove si sale
  const fo = document.createElement('canvas'), W = PX * 2, H = PZ * 2, COLS = [[62, 78, 42], [0, 0, 0], [0, 0, 0], [108, 92, 66], [92, 84, 70], [88, 84, 44], [84, 88, 48], [38, 64, 32], [120, 108, 90], [104, 92, 50]]; fo.width = W; fo.height = H; const f = fo.getContext('2d')!, im = f.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * HX + i, l = 1 + Math.max(-0.5, Math.min(0.6, (QUOTE[k + 1] - QUOTE[k] + QUOTE[k + HX] - QUOTE[k]) * 1.1)), c = COLS[SUOLO[j * W + i]], q = c[0] ? c : COLS[4], o = (j * W + i) * 4; im.data[o] = q[0] * l; im.data[o + 1] = q[1] * l; im.data[o + 2] = q[2] * l; im.data[o + 3] = 255; } f.putImageData(im, 0, 0); x.drawImage(fo, -PX, -PZ, W, H);
  const via = (q: P2[]) => { x.beginPath(); q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); }; x.lineJoin = x.lineCap = 'round'; for (const a of AREE) if (a.k === 5) { via(a.q); x.fillStyle = '#c0b096'; x.fill(); }
  for (const g of [1, 0]) for (const v of VIE) { via(v.q); x.lineWidth = v.m * 2 + (g ? 1.2 : 0); x.strokeStyle = g ? '#2a2018' : v.s === 1 ? '#c0b096' : v.s === 3 ? '#9a8258' : '#b3a68f'; x.stroke(); }
  for (const s of SCALE) { via(s.q); x.lineWidth = s.m * 2; x.lineCap = 'butt'; x.strokeStyle = '#efe4c8'; x.stroke(); x.setLineDash([0.4, 0.6]); x.strokeStyle = '#6a5a44'; x.stroke(); x.setLineDash([]); }
  for (const e of EDIFICI) { via(e.q); x.closePath(); const l = LOCALI.find((q) => q.e === e); x.fillStyle = l ? COL[l.a] : e.k === 4 || e.k === 5 ? '#efe6d0' : e.k === 6 ? '#e0c890' : e.k ? '#6a5a50' : '#8a3a26'; x.fill(); x.lineWidth = 0.5; x.strokeStyle = '#1a0806'; x.stroke(); }
  return foglio;
}
export interface Segno { x: number; z: number; c: string; r?: number }
/** Il tondo che gira con te: in alto c'è dove guardi. */
export function bussola(k: HTMLCanvasElement, x: number, z: number, yaw: number, segni: Segno[]) {
  const c = k.getContext('2d')!, l = k.width, m = l / 2, s = l / 52; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, l, l); c.save(); c.beginPath(); c.arc(m, m, m - 3, 0, 7); c.clip(); c.fillStyle = '#1c2616'; c.fillRect(0, 0, l, l);
  c.translate(m, m); c.rotate(yaw); c.scale(s, s); c.translate(-x, -z); c.drawImage(disegna(), -PX, -PZ, PX * 2, PZ * 2);
  for (const q of segni) { const d = Math.hypot(q.x - x, q.z - z), f = Math.min(1, 24 / (d || 1)); c.fillStyle = q.c; c.strokeStyle = '#120302'; c.lineWidth = 0.6; c.beginPath(); c.arc(x + (q.x - x) * f, z + (q.z - z) * f, q.r ?? 1.5, 0, 7); c.fill(); c.stroke(); }
  c.restore(); c.save(); c.translate(m, m); c.fillStyle = '#fff3d8'; c.strokeStyle = '#120302'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.stroke(); c.fill(); c.restore();
  c.strokeStyle = '#3a0806'; c.lineWidth = 6; c.beginPath(); c.arc(m, m, m - 3, 0, 7); c.stroke();
}
/** La mappa intera, coi nomi dei posti. */
/** `vicino` mostra solo i dintorni; `pixel` è la larghezza sullo schermo, per scrivere nomi che si leggono. */
export function cartina(x: number, z: number, yaw: number, segni: Segno[], vicino: boolean, pixel: number) {
  const W = vicino ? 270 : PX * 2, H = vicino ? 206 : PZ * 2, x0 = Math.max(-PX, Math.min(PX - W, x - W / 2)), z0 = Math.max(-PZ, Math.min(PZ - H, z - H / 2)), u = W / Math.max(260, pixel);
  const k = document.createElement('canvas'), q = vicino ? 5 : 3; k.width = W * q; k.height = H * q; const c = k.getContext('2d')!; c.imageSmoothingEnabled = true; c.scale(q, q); c.translate(-x0, -z0); c.drawImage(disegna(), -PX, -PZ, PX * 2, PZ * 2);
  for (const s of segni) { c.fillStyle = s.c; c.strokeStyle = '#120302'; c.lineWidth = u; c.beginPath(); c.arc(s.x, s.z, (s.r ?? 1.5) * 3.2 * u, 0, 7); c.fill(); c.stroke(); }
  c.textAlign = 'center'; c.lineJoin = 'round'; const t = (n: string, a: number, b: number, g = 11) => { c.font = `${g}px Creepster, cursive`; c.lineWidth = g * 0.32; c.strokeStyle = '#120302'; c.strokeText(n, a, b); c.fillStyle = '#fff3d8'; c.fillText(n, a, b); };
  // i nomi si spostano finché non si coprono
  const presi: number[][] = []; const metti = (n: string, a: number, b: number, px = 13) => { const g = px * u; if (a < x0 || a > x0 + W || b < z0 || b > z0 + H) return; c.font = `${g}px Creepster, cursive`; const w = c.measureText(n).width + 3 * u; a = Math.max(x0 + w / 2 + u, Math.min(x0 + W - w / 2 - u, a)); for (let i = 0; i < 9; i++) { const y = b + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * g * 0.55, r = [a - w / 2, y - g * 0.85, a + w / 2, y + g * 0.25]; if (presi.some((p) => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1])) continue; presi.push(r); return t(n, a, y, g); } };
  const luoghi = () => { for (const e of LOCALI) metti(NOMI[e.a].replace(/^(Discoteca|Palestra di|Trattoria da|Cinema|Alimentari|Mobili|Bar da) | tua$/, ''), e.x, e.z + 3); }; if (vicino) luoghi(); for (const [n, a, b] of [['Santa Maria', -160, -150], ['Santa Croce', -62, -118], ['Municipio', 96, 128], ['Scuola', -12, 34], ['Scuola', 231, 182], ['Piazza della Liberazione', 100, 88], ['Scaloni', -112, -128], ['Scalinata', 122, 116], ['Via Roma', -34, -38], ['Bosco', 72, -166]] as const) metti(n, a, b, 14); if (!vicino) luoghi();
  c.save(); c.translate(x, z); c.rotate(-yaw); c.scale(2.8 * u, 2.8 * u); c.fillStyle = '#ff3020'; c.strokeStyle = '#fff3d8'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -3); c.lineTo(2.2, 2.4); c.lineTo(0, 1.2); c.lineTo(-2.2, 2.4); c.closePath(); c.fill(); c.stroke(); c.restore(); return k;
}
