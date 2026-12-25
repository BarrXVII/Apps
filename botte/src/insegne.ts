/** Le insegne dei locali: tavole dipinte di fuori, una diversa per ogni posto, e lettere luminose dentro. */
import * as T from 'three';
import type { Posto } from './mondo';
type C = CanvasRenderingContext2D;
export const FONTI = ['Lobster', 'Alfa Slab One', 'Anton', 'Monoton'];
interface Stile { testo: string; sotto: string; font: string; fondo: string; fondo2: string; lettere: string; ombra: string; bordo: string; icona: (c: C) => void; neon?: string }
const giro = (c: C, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const pieno = (c: C, col: string, f: () => void) => { c.fillStyle = col; c.beginPath(); f(); c.fill(); };
const poli = (c: C, col: string, p: number[]) => pieno(c, col, () => { for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); });
// icone in un quadrato da -50 a 50
const boccale = (c: C) => { c.strokeStyle = '#fff2d0'; c.lineWidth = 9; c.beginPath(); c.arc(24, 6, 17, -1.3, 1.3); c.stroke(); poli(c, '#e8a020', [-28, -18, 22, -18, 18, 42, -24, 42]); poli(c, '#ffc84a', [-22, -14, -10, -14, -12, 36, -19, 36]); for (const [x, y, r] of [[-22, -22, 12], [-6, -28, 14], [12, -24, 13], [22, -18, 9]]) { giro(c, x, y, r); c.fillStyle = '#fff8e8'; c.fill(); } };
const pizza = (c: C) => { poli(c, '#d8933c', [-42, -30, 42, -30, 36, -16, -36, -16]); poli(c, '#ffd36a', [-36, -17, 36, -17, 0, 46]); for (const [x, y] of [[-14, -6], [13, -4], [-1, 16]]) { giro(c, x, y, 8); c.fillStyle = '#c42a1a'; c.fill(); } poli(c, '#3f8a3a', [-4, -10, 6, -14, 4, -4]); };
const pellicola = (c: C) => { c.save(); c.rotate(-0.12); c.fillStyle = '#17120f'; c.fillRect(-42, -14, 84, 52); c.fillStyle = '#fff2d8'; for (let i = 0; i < 5; i++) poli(c, i % 2 ? '#17120f' : '#fff2d8', [-42 + i * 17, -34, -25 + i * 17, -34, -31 + i * 17, -18, -48 + i * 17, -18]); poli(c, '#e02a1a', [-10, -2, 18, 12, -10, 27]); c.restore(); };
const sedia = (c: C) => { c.fillStyle = '#f4d9a0'; c.fillRect(-24, -42, 9, 84); c.fillRect(-24, 2, 48, 10); c.fillRect(16, 2, 9, 40); c.fillRect(-24, -40, 40, 9); c.fillRect(-24, -20, 38, 8); poli(c, '#c42a1a', [-26, -6, 26, -6, 26, 3, -26, 3]); };
const mela = (c: C) => { pieno(c, '#d8281c', () => { c.ellipse(-12, 10, 24, 28, 0, 0, 7); c.ellipse(12, 10, 24, 28, 0, 0, 7); }); pieno(c, '#ff7a5a', () => c.ellipse(-20, 0, 6, 11, 0.4, 0, 7)); c.fillStyle = '#4a2a14'; c.fillRect(-3, -34, 6, 20); pieno(c, '#4f9a3a', () => c.ellipse(16, -28, 16, 8, -0.5, 0, 7)); };
const palla = (c: C) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const x = (i - 3) * 13, y = (j - 3) * 13; if (Math.hypot(x, y) > 40) continue; c.fillStyle = ['#ff8af0', '#fff0ff', '#8a6aff', '#6ae0ff'][(i * 3 + j * 5) % 4]; c.fillRect(x - 6, y - 6, 11, 11); } };
const guantone = (c: C) => { pieno(c, '#d0201a', () => { c.ellipse(4, -10, 34, 28, 0, 0, 7); }); pieno(c, '#a8140f', () => c.ellipse(-25, 4, 12, 19, 0.3, 0, 7)); c.fillStyle = '#d0201a'; c.fillRect(-20, 6, 46, 18); c.fillStyle = '#fff2d8'; c.fillRect(-21, 24, 48, 17); };
const fiamma = (c: C) => { pieno(c, '#e8541c', () => { c.moveTo(0, -48); c.bezierCurveTo(34, -14, 34, 26, 0, 34); c.bezierCurveTo(-34, 26, -28, -6, 0, -48); }); pieno(c, '#ffd050', () => { c.moveTo(2, -18); c.bezierCurveTo(18, 6, 16, 28, 0, 32); c.bezierCurveTo(-18, 26, -14, 6, 2, -18); }); poli(c, '#e8c050', [-26, 36, 26, 36, 18, 48, -18, 48]); };
const cuore = (c: C) => { pieno(c, '#d0201a', () => { c.moveTo(0, 38); c.bezierCurveTo(-60, -4, -30, -46, 0, -18); c.bezierCurveTo(30, -46, 60, -4, 0, 38); }); };
const S: Partial<Record<Posto, Stile>> = {
  casa: { testo: 'Casa mia', sotto: 'NON BUSSARE', font: 'Lobster', fondo: '#6b3f22', fondo2: '#4a2814', lettere: '#ffe9bf', ombra: '#24110a', bordo: '#2a140a', icona: cuore },
  pub: { testo: 'Bar da Gina', sotto: 'BIRRE E RISSE DAL 1974', font: 'Lobster', fondo: '#1f4a34', fondo2: '#12301f', lettere: '#ffd56a', ombra: '#07170e', bordo: '#c8973a', icona: boccale },
  ristorante: { testo: 'Trattoria Gino', sotto: 'CUCINA CASERECCIA', font: 'Lobster', fondo: '#9a2018', fondo2: '#6a100c', lettere: '#fff0d0', ombra: '#360605', bordo: '#e2b458', icona: pizza },
  cinema: { testo: 'CINEMA', sotto: 'STASERA: SANGUE E ARENA', font: 'Anton', fondo: '#1c1626', fondo2: '#0e0a14', lettere: '#ffdf70', ombra: '#a01418', bordo: '#d0281e', icona: pellicola, neon: '#ffca50' },
  mobili: { testo: 'MOBILI IVO', sotto: 'SI ROMPE? SI RICOMPRA', font: 'Alfa Slab One', fondo: '#1c5a7c', fondo2: '#0f3a54', lettere: '#fff2d8', ombra: '#06202f', bordo: '#e8c878', icona: sedia },
  alimentari: { testo: 'Alimentari', sotto: 'DA PINA', font: 'Lobster', fondo: '#f1dfb6', fondo2: '#dcc28c', lettere: '#a8201a', ombra: '#ffffff', bordo: '#2f6a3a', icona: mela },
  discoteca: { testo: 'BABILONIA', sotto: 'DISCOTECA', font: 'Monoton', fondo: '#1a0b2a', fondo2: '#0c0516', lettere: '#ff7ae6', ombra: '#5a12a0', bordo: '#8a4aff', icona: palla, neon: '#ff4ad8' },
  palestra: { testo: 'PALESTRA', sotto: 'DUILIO BOXE', font: 'Anton', fondo: '#e0882a', fondo2: '#b8601a', lettere: '#1c1210', ombra: '#ffcf80', bordo: '#1c1210', icona: guantone },
  cella: { testo: 'CARABINIERI', sotto: 'STAZIONE', font: 'Alfa Slab One', fondo: '#101c40', fondo2: '#080f26', lettere: '#ffffff', ombra: '#c01a1a', bordo: '#c8ccd8', icona: fiamma },
};
function carta(w: number, h: number, f: (c: C) => void) { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')!); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const usura = (c: C, w: number, h: number) => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.09})` : `rgba(255,240,210,${r() * 0.07})`; c.fillRect(r() * w, r() * h, 20 + r() * 160, 1 + r() * 2.5); } for (let i = 0; i < 46; i++) { const a = r() < 0.5, x = r() * w, y = a ? (r() < 0.5 ? r() * 14 : h - r() * 14) : r() * h; c.fillStyle = `rgba(40,20,10,${0.15 + r() * 0.3})`; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k) * (2 + r() * 9), y + Math.sin(k) * (2 + r() * 6)); c.fill(); } };
/** Lettere grandi con spessore, ombra e filo chiaro sopra. */
function lettere(c: C, s: Stile, x: number, y: number, max: number, alto: number) {
  let px = alto; do { c.font = `${px}px "${s.font}"`; px -= 3; } while (c.measureText(s.testo).width > max); const sp = Math.max(3, px * 0.055); c.lineJoin = 'round';
  c.fillStyle = s.ombra; for (let i = Math.ceil(sp); i > 0; i--) c.fillText(s.testo, x + i, y + i); c.fillStyle = s.lettere; c.fillText(s.testo, x, y);
}
function tavola(s: Stile) {
  return carta(1024, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, s.fondo); g.addColorStop(1, s.fondo2); c.fillStyle = g; c.fillRect(0, 0, 1024, 256); usura(c, 1024, 256);
    c.strokeStyle = s.bordo; c.lineWidth = 9; c.strokeRect(17, 17, 990, 222); c.lineWidth = 3; c.strokeRect(31, 31, 962, 194); c.save(); c.translate(128, 130); c.scale(1.55, 1.55); s.icona(c); c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle'; lettere(c, s, 604, 112, 720, 158); c.fillStyle = s.lettere; c.font = '600 34px "Barlow Condensed"'; if ('letterSpacing' in c) (c as C & { letterSpacing: string }).letterSpacing = '7px'; c.fillText(s.sotto, 604, 199); });
}
const tonda = (s: Stile) => carta(256, 256, (c) => { giro(c, 128, 128, 126); c.fillStyle = s.bordo; c.fill(); giro(c, 128, 128, 112); c.fillStyle = s.fondo; c.fill(); c.lineWidth = 3; c.strokeStyle = s.bordo; giro(c, 128, 128, 102); c.stroke(); c.translate(128, 128); c.scale(1.65, 1.65); s.icona(c); });
/** Tavola sopra la porta con due faretti, più il tondo a bandiera che si legge dai vicoli. */
export function insegnaFuori(a: Posto, sera: boolean, m: { ferro: T.Material; legno: T.Material }, alto = 5) {
  const s = S[a], g = new T.Group(); if (!s) return g; const W = 4.3, H = 1.075, luce = sera ? 1 : 0, agg = (geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const t = tavola(s), dip = new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 + luce * (s.fondo > '#d' ? 0.38 : 0.72) }); const bordo = new T.MeshLambertMaterial({ color: s.bordo, flatShading: true });
  agg(new T.BoxGeometry(W + 0.12, H + 0.12, 0.12), bordo, 0, 0, 0); agg(new T.PlaneGeometry(W, H), dip, 0, 0, 0.063).castShadow = false;
  for (const x of [-1.35, 1.35]) { agg(new T.CylinderGeometry(0.018, 0.018, 0.5, 5), m.ferro, x, H / 2 + 0.17, 0.22, 1.15); agg(new T.ConeGeometry(0.13, 0.17, 8, 1, true), new T.MeshLambertMaterial({ color: 0x1c1a1e, side: T.DoubleSide, flatShading: true }), x, H / 2 + 0.24, 0.46, 0.5); agg(new T.IcosahedronGeometry(0.05, 0), new T.MeshBasicMaterial({ color: sera ? new T.Color(3, 2.1, 1.1) : new T.Color(0.9, 0.85, 0.7) }), x, H / 2 + 0.18, 0.43).castShadow = false; }
  if (s.neon) { const n = new T.MeshBasicMaterial({ color: new T.Color(s.neon).multiplyScalar(sera ? 2.6 : 1.25) }), L = W + 0.34, A = H + 0.34; for (const y of [-A / 2, A / 2]) agg(new T.CylinderGeometry(0.022, 0.022, L, 6), n, 0, y, 0.06, 0, 0, Math.PI / 2).castShadow = false; for (const x of [-L / 2, L / 2]) agg(new T.CylinderGeometry(0.022, 0.022, A, 6), n, x, 0, 0.06).castShadow = false; }
  const by = alto > 5 ? 0.75 : 0.35, bx = W / 2 + 0.75, tt = tonda(s), disco = new T.MeshLambertMaterial({ map: tt, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: 0.08 + luce * 0.7 }); agg(new T.CylinderGeometry(0.022, 0.022, 0.95, 5), m.ferro, bx, by + 0.5, 0.42, Math.PI / 2); agg(new T.CylinderGeometry(0.37, 0.37, 0.07, 20), bordo, bx, by, 0.52, 0, 0, Math.PI / 2); for (const v of [-1, 1]) agg(new T.CircleGeometry(0.35, 20), disco, bx + v * 0.037, by, 0.52, 0, (v * Math.PI) / 2).castShadow = false; for (const z of [0.36, 0.68]) agg(new T.CylinderGeometry(0.008, 0.008, 0.2, 4), m.ferro, bx, by + 0.42, z);
  return g;
}
/** Lettere luminose per gli interni: tubo pieno, contorno bianco caldo, alone largo ma non impastato. Sfondo nero, si somma alla scena. */
export function insegna(testo: string, col: string) {
  const f = testo.length < 6 || /DA |BAR/.test(testo) ? 'Lobster' : testo === 'BABILONIA' ? 'Monoton' : /MOBILI|CASERMA/.test(testo) ? 'Alfa Slab One' : 'Anton', t = f === 'Lobster' ? testo.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase()) : testo;
  return carta(1024, 352, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 352); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; let px = 230; do { c.font = `${px}px "${f}"`; px -= 5; } while (c.measureText(t).width > 850);
    c.globalCompositeOperation = 'lighter'; c.shadowColor = col; c.shadowBlur = 60; c.globalAlpha = 0.55; c.fillStyle = col; c.fillText(t, 512, 180); c.globalAlpha = 1; c.shadowBlur = 0; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#120a08'; c.fillText(t, 512, 180); const g = c.createLinearGradient(0, 90, 0, 270); g.addColorStop(0, '#fff'); g.addColorStop(0.2, col); g.addColorStop(1, col); c.globalAlpha = 0.86; c.fillStyle = g; c.fillText(t, 512, 180); c.globalAlpha = 1; c.strokeStyle = '#fff4e0'; c.lineWidth = f === 'Monoton' ? 1 : 2.5; c.strokeText(t, 512, 180);
  });
}
