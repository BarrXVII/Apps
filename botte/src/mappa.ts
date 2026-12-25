/** La mappa: tonda e piccola mentre giri, grande coi nomi se la apri. */
import { BOSCO, CAMPANILE, CENTRO, CHIESA, CIMITERO, PX, PZ, type Zona4 } from './pianta';
import { NOMI } from './mondo';
import { PIANTA, LASTRE, VIE } from './paese';

const K = 5; let foglio: HTMLCanvasElement | null = null;
const COL: Record<string, string> = { casa: '#ffd8a0', pub: '#ffb02a', ristorante: '#5affb0', cinema: '#ff3a5a', mobili: '#5ad0ff', alimentari: '#ffe04a', discoteca: '#ff4ad8', palestra: '#ff7a2a', cella: '#6aa8ff' };
function disegna() {
  if (foglio) return foglio; foglio = document.createElement('canvas'); foglio.width = PX * 2 * K; foglio.height = PZ * 2 * K; const x = foglio.getContext('2d')!; x.scale(K, K); x.translate(PX, PZ);
  const r = ([a, b, w, d]: Zona4, c: string, m = 0) => { x.fillStyle = c; x.fillRect(a - w / 2 - m, b - d / 2 - m, w + m * 2, d + m * 2); };
  r([0, 0, PX * 2, PZ * 2], '#2c3a22'); for (const z of [...VIE, ...LASTRE, ...PIANTA.vicoli, ...PIANTA.corti]) r(z, '#8d8172'); r(BOSCO, '#1d4a1c'); r(CIMITERO, '#4a5446');
  for (const e of [...PIANTA.case, ...CENTRO, CHIESA, CAMPANILE]) { const q: Zona4 = [e.x, e.z, e.w, e.d]; r(q, '#1a0806', 0.25); r(q, 'a' in e && e.a ? COL[e.a as string] : e === CHIESA || e === CAMPANILE ? '#efe6d0' : '#7a3222'); }
  x.fillStyle = '#5ac8e8'; x.beginPath(); x.arc(0, 1, 2.6, 0, 7); x.fill(); return foglio;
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
export function cartina(x: number, z: number, yaw: number, segni: Segno[]) {
  const k = document.createElement('canvas'), q = 12; k.width = PX * 2 * q; k.height = PZ * 2 * q; const c = k.getContext('2d')!; c.imageSmoothingEnabled = true; c.scale(q, q); c.translate(PX, PZ); c.drawImage(disegna(), -PX, -PZ, PX * 2, PZ * 2);
  for (const s of segni) { c.fillStyle = s.c; c.strokeStyle = '#120302'; c.lineWidth = 0.4; c.beginPath(); c.arc(s.x, s.z, (s.r ?? 1.5) * 0.9, 0, 7); c.fill(); c.stroke(); }
  c.textAlign = 'center'; c.lineJoin = 'round'; const t = (n: string, a: number, b: number) => { c.font = "4px Creepster, cursive"; c.lineWidth = 1.3; c.strokeStyle = '#120302'; c.strokeText(n, a, b); c.fillStyle = '#fff3d8'; c.fillText(n, a, b); };
  for (const e of CENTRO) if (e.a) { const n = NOMI[e.a].replace(/^(Discoteca|Palestra di|Trattoria da|Cinema|Alimentari|Mobili|Bar da) | tua$/, ''); t(n, e.x, e.z + 1.2); } t('Chiesa', CHIESA.x + 2, CHIESA.z + 1); t('Cimitero', CIMITERO[0], CIMITERO[1] + 1); t('Bosco', BOSCO[0], BOSCO[1] + 1); t('Piazza', 0, -3.4);
  c.save(); c.translate(x, z); c.rotate(-yaw); c.fillStyle = '#ff3020'; c.strokeStyle = '#fff3d8'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -3); c.lineTo(2.2, 2.4); c.lineTo(0, 1.2); c.lineTo(-2.2, 2.4); c.closePath(); c.fill(); c.stroke(); c.restore(); return k;
}
