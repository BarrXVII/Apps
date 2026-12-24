import * as T from 'three';

/** Texture disegnate a mano libera dal codice: poche righe di pixel, bordi netti, colori sporchi. */
let seme = 7;
export const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const fra = (a: number, b: number) => a + (b - a) * caso();
type C = CanvasRenderingContext2D;

function tela(w: number, h: number, f: (c: C) => void, metri = 1): T.CanvasTexture {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const c = k.getContext('2d')!; f(c);
  const t = new T.CanvasTexture(k);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.repeat.set(1 / metri, 1 / metri);
  return t;
}
const esa = (r: number, g: number, b: number, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/** Un colore pieno per ogni materiale: i toni li mettono le facce. Bianco = il disegno porta i suoi colori. */
export const COLORI = {
  pavimento: 0x97694a, parati: 0x6f9a82, boiserie: 0x86563c, soffitto: 0x7f6650, legno: 0x96603a, scuro: 0x55301c, chiaro: 0xc99258, rosso: 0xb23a2c, verde: 0x3f7a58, panna: 0xe6d6b0, blu: 0x3a6188, nero: 0x24202a, sacco: 0xb09468, metallo: 0x9aa4ac, maiolica: 0xffffff, pietra: 0x9c948a, libri: 0xb0603a, erba: 0x7fa648, vetro: 0x9cc8d8, ciottoli: 0x9e8f7c, tegole: 0xc4603a, cipresso: 0x3d7048, colle: 0x86a860, damasco: 0x2f6a56, intonaco: 0xe8d4ae, velluto: 0xa02a34, tenda: 0xb8242c, moquette: 0xffffff, tovaglia: 0xe8dcc8, cotto: 0xb87456, mattoni: 0xb8593c, pelle: 0xffffff, pelo: 0xffffff,
};
export type Texture = typeof COLORI;
export const creaTexture = () => COLORI;

/** Scritta fatta con la vernice sul muro, con le colature. */
export function scritta(testo: string, col = '#b3120c') {
  return tela(512, 256, (c) => {
    c.clearRect(0, 0, 512, 256); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
    let px = 150; do { c.font = `${px}px "Permanent Marker"`; px -= 8; } while (c.measureText(testo).width > 470);
    c.save(); c.translate(256, 112); c.rotate(-0.05); c.fillText(testo, 0, 0); c.restore();
    const d = c.getImageData(0, 0, 512, 256).data;
    for (let i = 0; i < 26; i++) { const x = (caso() * 512) | 0, y = (90 + caso() * 80) | 0; if (d[(y * 512 + x) * 4 + 3] > 100) c.fillRect(x, y, 3 + ((caso() * 3) | 0), 30 + caso() * 70); }
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(0,0,0,${caso()})`; c.fillRect(caso() * 512, caso() * 256, 1 + caso() * 7, 1 + caso() * 3); }
  });
}

/** Quadri fatti di triangoli: un ritratto, un vaso, un paesaggio. */
export function quadro(i: number) {
  return tela(192, 256, (c) => {
    const fondo = [[52, 78, 84], [120, 62, 44], [232, 178, 116]][i % 3], P = (x: number, y: number) => [x * 24 + (x && x < 8 ? fra(-7, 7) : 0), y * 25.6 + (y && y < 10 ? fra(-7, 7) : 0)], g = Array.from({ length: 11 }, (_, y) => Array.from({ length: 9 }, (_, x) => P(x, y)));
    const col = (x: number, y: number) => { let k = fondo; const dx = x - 4, dy = y - 4;
      if (i % 3 === 0) { if (y > 6.6 && Math.abs(dx) < y - 4.4) k = [122, 44, 40]; if (Math.hypot(dx / 1.5, (dy - 0.4) / 2.1) < 1) k = [222, 164, 118]; if (Math.hypot(dx / 1.9, (dy + 1.5) / 1.3) < 1) k = [60, 36, 26]; }
      else if (i % 3 === 1) { if (y > 7) k = [186, 128, 74]; if (Math.hypot(dx, dy) < 2.7) k = (x * 3 + y * 5) % 3 < 1.2 ? [226, 92, 62] : (x + y) % 2 < 1 ? [240, 190, 90] : [92, 132, 78]; if (Math.abs(dx) < 1.2 && y > 6 && y < 8.7) k = [62, 104, 140]; }
      else { if (Math.hypot(x - 5.6, y - 2.6) < 1.1) k = [255, 236, 180]; if (y > 4.4 - Math.sin(x * 0.9)) k = [104, 122, 132]; if (y > 6.2 + Math.sin(x * 1.3) * 0.6) k = [104, 142, 78]; if (y > 8.2) k = [70, 108, 66]; }
      const l = fra(0.84, 1.14); return esa(k[0] * l, k[1] * l, k[2] * l); };
    const tri = (l: number[][], f: string) => { c.fillStyle = c.strokeStyle = f; c.beginPath(); l.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); c.stroke(); };
    for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) { tri([g[y][x], g[y][x + 1], g[y + 1][x]], col(x + 0.33, y + 0.33)); tri([g[y][x + 1], g[y + 1][x + 1], g[y + 1][x]], col(x + 0.67, y + 0.67)); }
  });
}
export function crepa() {
  return tela(128, 128, (c) => {
    c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(12,6,4,.95)';
    for (let i = 0; i < 11; i++) { let a = (i / 11) * 6.28 + fra(-0.2, 0.2), x = 64, y = 64; const n = 3 + ((caso() * 4) | 0); for (let k = 0; k < n; k++) { c.lineWidth = 5 - k; c.beginPath(); c.moveTo(x, y); a += fra(-0.6, 0.6); x += Math.cos(a) * 13; y += Math.sin(a) * 13; c.lineTo(x, y); c.stroke(); } }
    c.fillStyle = 'rgba(20,10,6,.9)'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; c.lineTo(64 + Math.cos(a) * fra(8, 18), 64 + Math.sin(a) * fra(8, 18)); } c.fill();
  });
}
export function sfumo() {
  // uno sbuffo sfaccettato: spicchi di tono diverso, più chiari in alto
  return tela(96, 96, (c) => { const n = 9, r = Array.from({ length: n }, () => fra(34, 45)), P = (i: number, k: number) => { const a = (i / n) * 6.2832; return [48 + Math.cos(a) * r[i % n] * k, 48 + Math.sin(a) * r[i % n] * k]; }; for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0.55], [0.55, 1]]) { const l = 205 - Math.sin(((i + 0.5) / n) * 6.2832) * 40 + fra(-14, 14); c.fillStyle = esa(l, l, l, a ? 0.62 : 0.85); c.beginPath(); for (const [x, y] of [P(i, a), P(i, b), P(i + 1, b), P(i + 1, a)]) c.lineTo(x, y); c.fill(); } }, 1);
}

/** Insegna al neon: tubo chiaro dentro, alone colorato intorno. */
export function insegna(testo: string, col: string) {
  return tela(512, 176, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 176); c.textAlign = 'center'; c.textBaseline = 'middle'; let px = 130; do { c.font = `${px}px "Permanent Marker"`; px -= 6; } while (c.measureText(testo).width > 440);
    c.shadowColor = col; c.strokeStyle = col; c.lineJoin = 'round'; for (const [b, l] of [[34, 9], [14, 7]]) { c.shadowBlur = b; c.lineWidth = l; c.strokeText(testo, 256, 92); } c.shadowBlur = 0; c.strokeStyle = '#fff6e8'; c.lineWidth = 2.5; c.strokeText(testo, 256, 92);
  });
}
