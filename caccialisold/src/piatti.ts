/** I piatti di maiolica delle caselle e il piano del tabellone, dipinti in codice. */
import { CASELLE, ZONE, type Ambito } from './dati';
import { LATO, MAZZO, PIATTO, POSTO, SCRITTA, anello } from './tavola';
import { BLU, BLU2, CREMA, FIGURE, OCRA, casa, fiore, foglia, torre, type C } from './pennello';
import { larga, scrivi } from './lettere';
const FIG = ['pecora', 'borgo', 'croco', 'rocca', 'monte', 'vaso', 'duomo', 'voce', 'fortezza', 'sbarra', 'rosa', 'pino', 'ponte', 'voce', 'guerriero', 'bivio', 'uva', 'castello', 'trabocco', 'abbazia', 'golfo', 'lupo', 'presentosa', 'torri', 'neve', 'lago', 'orso', 'cuore', 'lumi', 'acquedotto', 'confetti', 'rocce', 'spiga', 'obelisco', 'voce'];
const SPECIALI: Record<string, string> = { raduno: '#a5781f', bottega: '#2c5aa8', carta: '#9c3d5d', casello: '#5f6672', campo: '#5f9440', bivio: '#a36b35', bufera: '#5f87ab', sagra: '#c4471f' };
export const coloreCasella = (i: number) => CASELLE[i].zona !== undefined ? ZONE[CASELLE[i].zona!].colore : SPECIALI[CASELLE[i].tipo];

/** ogni ambiente ha il suo motivo sul bordo: onde, cime, foglie, losanghe */
function bordo(c: C, col: string, a: Ambito | null, R: number) {
  c.fillStyle = col; c.beginPath(); c.arc(0, 0, R, 0, 6.3); c.arc(0, 0, R * 0.8, 0, 6.3, true); c.fill(); c.strokeStyle = BLU; c.lineWidth = R * 0.02; for (const r of [0.985, 0.8]) { c.beginPath(); c.arc(0, 0, R * r, 0, 6.3); c.stroke(); }
  const n = a === 'mare' ? 24 : a === 'monte' ? 22 : a === 'valle' ? 18 : 20; c.fillStyle = c.strokeStyle = CREMA; c.lineWidth = R * 0.028;
  for (let i = 0; i < n; i++) {
    c.save(); c.rotate(i / n * 6.2832); c.translate(0, -R * 0.89); c.beginPath(); const u = R * 0.048;
    if (a === 'mare') { c.arc(0, u * 0.5, u * 1.15, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); } else if (a === 'monte') { c.moveTo(-u * 1.3, u); c.lineTo(0, -u * 1.1); c.lineTo(u * 1.3, u); c.fill(); }
    else if (a === 'valle') { c.ellipse(-u * 0.6, 0, u * 0.5, u * 1.3, 0.6, 0, 6.3); c.ellipse(u * 0.9, 0, u * 0.5, u * 1.3, -0.6, 0, 6.3); c.fill(); } else if (a === 'citta') { c.moveTo(0, -u * 1.2); c.lineTo(u, 0); c.lineTo(0, u * 1.2); c.lineTo(-u, 0); c.fill(); } else { c.arc(0, 0, u * 0.6, 0, 6.3); c.fill(); }
    c.restore();
  }
}
const spezza = (n: string, max: number): string[] => { if (n.length <= max || !n.includes(' ')) return [n]; const p = n.split(' '); let m = [n], d = 99; for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), k = Math.abs(a.length - b.length); if (k < d) { d = k; m = [a, b]; } } return m; };
/** figura in alto, nome nella fascia, prezzo sotto */
export function piatto(i: number, lato = 320, testo = true): HTMLCanvasElement {
  const t = document.createElement('canvas'); t.width = t.height = lato; const c = t.getContext('2d')!, R = lato / 2, q = CASELLE[i]; c.translate(R, R);
  const g = c.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, '#fffdf4'); g.addColorStop(0.75, CREMA); g.addColorStop(1, '#e9dbb8'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.3); c.fill();
  bordo(c, coloreCasella(i), q.zona !== undefined ? ZONE[q.zona].ambito : null, R * 0.99);
  c.save(); if (testo) c.translate(0, -R * 0.27); const k = R * (testo ? 0.0098 : 0.0142); c.scale(k, k); c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = BLU; c.fillStyle = CREMA; FIGURE[FIG[i]](c); c.restore();
  if (testo) {
    const r = spezza(q.nome, 12); let f = R * 0.2; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b2d57'; const y0 = R * (r.length > 1 ? 0.25 : 0.32);
    do c.font = `800 ${f}px "Alegreya Sans", sans-serif`; while (r.some((s, n) => c.measureText(s).width > 2 * Math.sqrt((R * 0.77) ** 2 - (y0 + (n + 0.35) * f * 0.9) ** 2) - 2) && (f -= 1) > 12);
    r.forEach((s, n) => c.fillText(s, 0, y0 + n * f * 0.92)); if (q.prezzo) { c.font = `800 ${R * 0.2}px "Alegreya Sans", sans-serif`; c.fillStyle = '#9a4a12'; c.fillText(String(q.prezzo), 0, R * 0.64); }
  }
  return t;
}
const cache = new Map<number, string>();
export const piattoUrl = (i: number) => { let u = cache.get(i); if (!u) cache.set(i, (u = piatto(i, 200, false).toDataURL())); return u; };

/* ---------- il piano ---------- */
/** sagoma a smerli, come un vassoio di ceramica */
export function sagoma(f = 0, n = 420): [number, number][] { return Array.from({ length: n }, (_, k) => { const p = anello(k / n * perim), o = 1.15 + PIATTO + f + 0.13 * Math.abs(Math.sin(k / n * Math.PI * 40)); return [p.x + p.nx * o, p.z + p.nz * o] as [number, number]; }); }
const perim = (() => { let l = 0; for (let s = 0.01; s < 200; s += 0.01) { const a = anello(0), b = anello(s); if (s > 20 && Math.hypot(a.x - b.x, a.z - b.z) < 0.006) { l = s; break; } } return l; })();
interface Aria { cielo: [string, string]; sole: string; neve: number; prato: [string, string, string]; mare: [string, string]; chioma: string; lettere: [string, string] }
const ARIE: Aria[] = [
  { cielo: ['#a9d9ef', '#eaf6e4'], sole: '#ffe27a', neve: 0.45, prato: ['#8cc268', '#a9d47c', '#6fae55'], mare: ['#57b3cf', '#2d83b4'], chioma: '#f2a9c4', lettere: ['#f3a81f', '#d8452b'] },
  { cielo: ['#6cc4f0', '#fdeebb'], sole: '#fff3a0', neve: 0.12, prato: ['#d9c35c', '#e8d67e', '#9cb64c'], mare: ['#35c3d6', '#1678b8'], chioma: '#3f9448', lettere: ['#ffc12e', '#e8622a'] },
  { cielo: ['#f2b98a', '#fbe3bd'], sole: '#ff9d4d', neve: 0.22, prato: ['#c98b46', '#dba95c', '#9c7a3c'], mare: ['#4f9bb0', '#2a6690'], chioma: '#cf5a26', lettere: ['#e88b21', '#a5263c'] },
  { cielo: ['#9db7d8', '#e6eef6'], sole: '#fff8e8', neve: 1, prato: ['#eef3f7', '#ffffff', '#cddbe6'], mare: ['#5a8fb5', '#2e5f8f'], chioma: '#dfeaf2', lettere: ['#58b2e6', '#2455a4'] },
];
export const PX = 64;
/** il piano del tabellone in una stagione */
export function piano(st: number): HTMLCanvasElement {
  const A = ARIE[st], t = document.createElement('canvas'), mx = LATO.x + 0.3, mz = LATO.z + 0.3; t.width = Math.round(mx * 2 * PX); t.height = Math.round(mz * 2 * PX); const c = t.getContext('2d')!; c.scale(PX, PX); c.translate(mx, mz); c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#f6ead0'; c.fillRect(-mx, -mz, mx * 2, mz * 2);
  const via = (f: number) => { c.beginPath(); for (let i = 0; i <= 200; i++) { const p = anello(i / 200 * perim, f); c.lineTo(p.x, p.z); } c.closePath(); };
  // cornice: tralcio blu cobalto con fiori
  c.strokeStyle = BLU; c.lineWidth = 0.09; via(2); c.stroke(); c.lineWidth = 0.035; via(1.84); c.stroke();
  const N = 64; for (let i = 0; i < N; i++) { const s = (i + 0.5) / N * perim, p = anello(s, 1.42 + (i % 2 ? 0.1 : -0.1)), an = Math.atan2(p.nz, p.nx); c.save(); c.translate(p.x, p.z); c.rotate(an); c.scale(0.0095, 0.0095); c.lineWidth = 3; c.strokeStyle = BLU; c.globalAlpha = 0.5; if (i % 4 === 0) fiore(c, 0, 0, 15, OCRA); else { foglia(c, 0, 0, 1.2, 34, BLU2); foglia(c, 0, 0, -1.2, 34, BLU2); } c.restore(); }
  // corsia dell'anello e scorciatoia
  c.strokeStyle = '#e2c78f'; c.lineWidth = 1.5; via(0); c.stroke(); c.strokeStyle = '#eed9ab'; c.lineWidth = 1.24; via(0); c.stroke();
  // centro: un solo paesaggio, dal Gran Sasso al mare
  c.save(); via(-1.12); c.clip(); const cielo = c.createLinearGradient(0, -10.2, 0, -1); cielo.addColorStop(0, A.cielo[0]); cielo.addColorStop(1, A.cielo[1]); c.fillStyle = cielo; c.fillRect(-7, -11, 14, 22);
  const so = c.createRadialGradient(3.4, -8.7, 0.1, 3.4, -8.7, 2.6); so.addColorStop(0, A.sole); so.addColorStop(0.28, A.sole); so.addColorStop(0.34, A.sole + '66'); so.addColorStop(1, A.sole + '00'); c.fillStyle = so; c.fillRect(0, -11, 7, 6);
  const cime = (y: number, h: number, col: string, om: string, k: number, neve: number) => { const P: [number, number][] = []; for (let x = -7; x <= 7.01; x += 0.5) { const q = Math.abs(Math.sin(x * 0.9 + k)) * 0.6 + Math.abs(Math.sin(x * 2.3 + k * 2)) * 0.25 + Math.exp(-((x + 1.4 * Math.cos(k)) ** 2) / 3) * 0.9; P.push([x, y - q * h]); } c.fillStyle = col; c.beginPath(); c.moveTo(-7, 11); P.forEach(([a, b]) => c.lineTo(a, b)); c.lineTo(7, 11); c.fill(); P.forEach(([a, b], i) => { if (!i || i === P.length - 1) return; const s = P[i + 1]; c.fillStyle = om; c.beginPath(); c.moveTo(a, b); c.lineTo(s[0], s[1]); c.lineTo(a + 0.28, y + 0.4); c.fill(); if (b < P[i - 1][1] && b < s[1] && neve > 0.05) { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(a, b - 0.02); c.lineTo(a - 0.34 * neve - 0.12, b + 0.75 * neve + 0.15); c.lineTo(a - 0.05, b + 0.5 * neve + 0.05); c.lineTo(a + 0.16, b + 0.8 * neve + 0.1); c.lineTo(a + 0.3 * neve + 0.12, b + 0.55 * neve + 0.12); c.fill(); } }); };
  cime(-6.7, 1.3, '#9db6d6', '#8ba6ca', 2.2, A.neve * 0.8); cime(-6.1, 1.5, '#7f9cc2', '#6a88b2', 0.3, A.neve);
  const colle = (y: number, a: number, k: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(-7, 11); for (let x = -7; x <= 7; x += 0.25) c.lineTo(x, y + Math.sin(x * 0.7 + k) * a + Math.sin(x * 1.9 + k) * a * 0.25); c.lineTo(7, 11); c.fill(); };
  colle(-5.7, 0.35, 1, A.prato[2]); colle(-3.9, 0.3, 2.6, A.prato[1]); colle(-0.6, 0.35, 0.4, A.prato[0]); colle(1.5, 0.3, 2, A.prato[1]); colle(4.9, 0.3, 4, A.prato[2]);
  // filari, borgo e alberi dipinti
  c.strokeStyle = A.prato[2]; c.lineWidth = 0.06; c.globalAlpha = 0.7; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(2.2 + i * 0.5, -0.1); c.quadraticCurveTo(2.6 + i * 0.55, 0.7, 2.9 + i * 0.62, 1.35); c.stroke(); } c.globalAlpha = 1;
  c.save(); c.translate(-3.5, 0.75); c.scale(0.019, 0.019); c.lineWidth = 2.4; c.strokeStyle = BLU; casa(c, -28, 0, 26, 22); casa(c, 30, 2, 26, 24); torre(c, 12, 0, 14, 52); casa(c, -6, 4, 26, 32); c.restore();
  const albero = (x: number, z: number, r: number) => { c.strokeStyle = '#7a5233'; c.lineWidth = r * 0.3; c.beginPath(); c.moveTo(x, z); c.lineTo(x, z - r * 1.3); c.stroke(); c.fillStyle = A.chioma; for (const [a, b] of [[0, -2], [-0.6, -1.4], [0.6, -1.45]]) { c.beginPath(); c.arc(x + a * r, z + b * r, r * 0.75, 0, 6.3); c.fill(); } c.fillStyle = '#ffffff44'; c.beginPath(); c.arc(x - r * 0.3, z - r * 2.1, r * 0.35, 0, 6.3); c.fill(); };
  for (const [x, z, r] of [[-5, 1.1, 0.24], [-4.7, 1.6, 0.2], [0.9, 0.5, 0.22], [1.35, 0.72, 0.18], [4.9, 1.9, 0.24], [-5.1, 5.1, 0.22], [5, 5.3, 0.2]]) albero(x, z, r);
  // la costa: spiaggia e Adriatico sotto la Majella
  const riva = (f: number) => { c.beginPath(); c.moveTo(-7, 11); for (let x = -7; x <= 7; x += 0.2) c.lineTo(x, 9.15 + f + Math.sin(x * 0.9) * 0.16); c.lineTo(7, 11); }; c.fillStyle = '#f0d9a0'; riva(-0.32); c.fill(); const ma = c.createLinearGradient(0, 8.8, 0, 10.4); ma.addColorStop(0, A.mare[0]); ma.addColorStop(1, A.mare[1]); c.fillStyle = ma; riva(0); c.fill();
  c.restore();
  // scorciatoia
  c.strokeStyle = '#e2c78f'; const sc = () => { c.beginPath(); const P = [15, 21, 22, 23, 24].map((i) => POSTO[i]); c.moveTo(P[0].x, P[0].z); for (let i = 1; i < P.length; i++) c.lineTo(P[i].x, P[i].z); c.stroke(); }; c.lineWidth = 1.1; sc(); c.strokeStyle = '#eed9ab'; c.lineWidth = 0.86; sc();
  c.strokeStyle = BLU; c.lineWidth = 0.06; via(-1.12); c.stroke(); c.lineWidth = 0.03; via(-1.2); c.stroke();
  // rosette sotto i mazzi
  for (const x of [MAZZO.x, -MAZZO.x]) { c.save(); c.translate(x, MAZZO.z); c.fillStyle = '#fff6dfcc'; c.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.2832, r = 1.2 + 0.09 * Math.abs(Math.sin(a * 6)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.strokeStyle = BLU; c.lineWidth = 0.05; c.stroke(); c.restore(); }
  // la scritta
  const a1 = "'Ngul", a2 = 'a mammt', lw = SCRITTA.x1 - SCRITTA.x0 - 0.5, h2 = Math.min(1.16, lw / larga(a2)), h1 = h2 * 1.16; scrivi(c, a1, -0.15, SCRITTA.z0 + h1 * 1.62 + 0.2, h1, A.lettere, 0.05); scrivi(c, a2, 0, SCRITTA.z1 - 0.3, h2, A.lettere, 0.05);
  return t;
}
