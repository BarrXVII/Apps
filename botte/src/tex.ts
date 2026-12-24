import * as T from 'three';

/** Texture disegnate a mano libera dal codice: poche righe di pixel, bordi netti, colori sporchi. */
let seme = 7;
export const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const fra = (a: number, b: number) => a + (b - a) * caso();
type C = CanvasRenderingContext2D;

function tela(w: number, h: number, f: (c: C) => void, metri = 1, netto = true): T.CanvasTexture {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const c = k.getContext('2d')!; f(c);
  const t = new T.CanvasTexture(k);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace;
  if (netto) t.magFilter = T.NearestFilter;
  t.anisotropy = 4;
  t.repeat.set(1 / metri, 1 / metri);
  return t;
}
const tinta = (r: number, g: number, b: number, k = 1) => `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
function sporco(c: C, w: number, h: number, n: number, a = 0.25, col = '0,0,0') {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${col},${fra(0, a)})`;
    c.fillRect(fra(-4, w) | 0, fra(-4, h) | 0, fra(1, w / 9) | 0, fra(1, h / 22) | 0);
  }
}
function venature(c: C, x: number, y: number, w: number, h: number, verticale: boolean, n: number) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${caso() < 0.7 ? '15,6,2' : '255,190,120'},${fra(0.05, 0.24)})`;
    if (verticale) c.fillRect((x + fra(0, w)) | 0, (y + fra(0, h * 0.7)) | 0, 1, fra(h * 0.1, h * 0.6) | 0);
    else c.fillRect((x + fra(0, w * 0.7)) | 0, (y + fra(0, h)) | 0, fra(w * 0.1, w * 0.6) | 0, 1);
  }
}

export function creaTexture() {
  const legno = (r: number, g: number, b: number) => tela(64, 64, (c) => {
    c.fillStyle = tinta(r, g, b); c.fillRect(0, 0, 64, 64);
    venature(c, 0, 0, 64, 64, true, 70); sporco(c, 64, 64, 26, 0.2);
  }, 0.8);
  const stoffa = (r: number, g: number, b: number) => tela(64, 64, (c) => {
    c.fillStyle = tinta(r, g, b); c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { c.fillStyle = `rgba(${caso() < 0.5 ? '0,0,0' : '255,180,150'},${fra(0, 0.12)})`; c.fillRect(x, y, 2, 2); }
    sporco(c, 64, 64, 22, 0.28);
  }, 0.9);
  return {
    pavimento: tela(256, 256, (c) => {
      const n = 14, w = 256 / n;
      for (let i = 0; i < n; i++) {
        let y = -fra(0, 90);
        while (y < 256) {
          const h = fra(50, 120), k = caso() < 0.14 ? 0.36 : fra(0.68, 1.12);
          c.fillStyle = tinta(118, 78, 50, k); c.fillRect((i * w) | 0, y | 0, Math.ceil(w), Math.ceil(h));
          venature(c, i * w, Math.max(0, y), w, h, true, 12);
          c.fillStyle = 'rgba(12,5,2,.85)'; c.fillRect((i * w) | 0, y | 0, Math.ceil(w), 1); c.fillRect((i * w) | 0, y | 0, 1, Math.ceil(h));
          c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect((i * w + 3) | 0, (y + 3) | 0, 1, 1); c.fillRect((i * w + w - 4) | 0, (y + 3) | 0, 1, 1);
          y += h;
        }
      }
      sporco(c, 256, 256, 60, 0.22);
    }, 2.3),
    parati: tela(128, 128, (c) => {
      c.fillStyle = tinta(164, 132, 92); c.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 16) { c.fillStyle = 'rgba(80,52,30,.16)'; c.fillRect(x, 0, 7, 128); }
      for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) {
        c.fillStyle = 'rgba(92,52,30,.3)'; const o = (y / 16) % 2 ? 8 : 0;
        c.fillRect(x + o + 2, y + 5, 3, 6); c.fillRect(x + o, y + 7, 7, 2);
      }
      for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(50,28,12,${fra(0.05, 0.18)})`; c.fillRect(fra(0, 128) | 0, 0, fra(1, 5) | 0, fra(20, 128) | 0); }
      sporco(c, 128, 128, 60, 0.16, '40,20,8');
    }, 1.7),
    boiserie: tela(128, 128, (c) => {
      for (let i = 0; i < 12; i++) {
        const x = (i * 128) / 12, k = fra(0.6, 1.15);
        c.fillStyle = tinta(98, 60, 36, k); c.fillRect(x | 0, 0, 11, 128);
        venature(c, x, 0, 10, 128, true, 14);
        c.fillStyle = 'rgba(8,3,1,.9)'; c.fillRect(x | 0, 0, 1, 128);
        c.fillStyle = 'rgba(255,190,130,.14)'; c.fillRect((x | 0) + 1, 0, 1, 128);
      }
    }, 1.2),
    soffitto: tela(64, 64, (c) => {
      for (let i = 0; i < 4; i++) { c.fillStyle = tinta(74, 48, 30, fra(0.7, 1)); c.fillRect(0, i * 16, 64, 16); venature(c, 0, i * 16, 64, 16, false, 14); c.fillStyle = '#0a0402'; c.fillRect(0, i * 16, 64, 1); }
    }, 1.6),
    legno: legno(112, 66, 38), scuro: legno(74, 40, 24), chiaro: legno(168, 122, 76),
    rosso: stoffa(116, 34, 26), verde: stoffa(58, 74, 48), panna: stoffa(196, 176, 140), blu: stoffa(48, 58, 92), nero: stoffa(34, 30, 30),
    sacco: tela(64, 64, (c) => { c.fillStyle = '#241d1a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${caso() < 0.5 ? '190,160,130' : '0,0,0'},${fra(0.05, 0.3)})`; c.beginPath(); c.moveTo(fra(0, 64), fra(0, 64)); c.lineTo(fra(0, 64), fra(0, 64)); c.stroke(); } }),
    metallo: tela(64, 64, (c) => { c.fillStyle = '#8d8a84'; c.fillRect(0, 0, 64, 64); sporco(c, 64, 64, 50, 0.2); sporco(c, 64, 64, 14, 0.4, '120,60,20'); }),
    maiolica: tela(64, 64, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? tinta(188, 176, 148, fra(0.85, 1)) : tinta(66, 84, 78, fra(0.85, 1)); c.fillRect(x * 16, y * 16, 16, 16); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x * 16, y * 16, 16, 1); c.fillRect(x * 16, y * 16, 1, 16); } sporco(c, 64, 64, 30, 0.25); }, 1.4),
    pietra: tela(64, 64, (c) => { c.fillStyle = '#17110f'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { const k = fra(0.6, 1.1); c.fillStyle = tinta(118, 92, 78, k); c.fillRect(x * 18 + (y % 2) * 9 + 1, y * 11 + 1, 16, 9); } sporco(c, 64, 64, 30, 0.3); }, 1),
    libri: tela(128, 64, (c) => {
      c.fillStyle = '#0c0604'; c.fillRect(0, 0, 128, 64);
      for (let r = 0; r < 2; r++) { let x = 0; while (x < 128) { const w = fra(3, 8) | 0, h = fra(20, 29) | 0; const t = [[120, 40, 28], [150, 116, 66], [60, 66, 48], [92, 60, 38], [44, 48, 70], [168, 150, 112]][(caso() * 6) | 0]; c.fillStyle = tinta(t[0], t[1], t[2], fra(0.6, 1)); c.fillRect(x, r * 32 + 32 - h, w, h); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, r * 32 + 32 - h, 1, h); c.fillStyle = 'rgba(230,190,110,.6)'; if (w > 4) c.fillRect(x + 2, r * 32 + 36 - h, w - 3, 2); x += w; } }
    }, 1),
    tappeto: tela(192, 128, (c) => tappeto(c, 192, 128, ['#7d6a44', '#4c1c14', '#c0a468', '#2c2a20']), 1),
    tondo: tela(160, 160, (c) => { tappeto(c, 160, 160, ['#6d3322', '#c79a55', '#33201a', '#a5793f']); }, 1),
    erba: tela(64, 64, (c) => { c.fillStyle = '#3a4a26'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${caso() < 0.5 ? '70,92,60' : '4,8,4'},${fra(0.1, 0.5)})`; c.fillRect(fra(0, 64) | 0, fra(0, 64) | 0, 1, fra(1, 5) | 0); } }, 2),
    /** Grana grigia che si moltiplica sui colori dei vertici: pelle, pelo, vestiti. */
    pelle: tela(64, 64, (c) => {
      c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${caso() < 0.55 ? '70,30,20' : '255,255,255'},${fra(0.03, 0.17)})`; c.fillRect(fra(-6, 64) | 0, fra(-6, 64) | 0, fra(2, 15) | 0, fra(1, 5) | 0); }
    }, 1),
    pelo: tela(64, 64, (c) => { c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 460; i++) { c.fillStyle = `rgba(${caso() < 0.6 ? '0,0,0' : '255,240,220'},${fra(0.08, 0.45)})`; c.fillRect(fra(0, 64) | 0, fra(-6, 64) | 0, 1, fra(4, 13) | 0); } }, 1),
    vetro: tela(32, 32, (c) => { c.fillStyle = '#0e1622'; c.fillRect(0, 0, 32, 32); c.strokeStyle = 'rgba(150,180,210,.35)'; for (const o of [4, 9, 26]) { c.beginPath(); c.moveTo(o, 32); c.lineTo(o + 16, 0); c.stroke(); } }),
    // paese
    ciottoli: tela(128, 128, (c) => { c.fillStyle = '#4a4034'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 12; y++) for (let x = -1; x < 11; x++) { c.fillStyle = tinta(156, 138, 112, fra(0.66, 1.08)); c.fillRect(x * 12.8 + (y % 2) * 6 + 1, y * 10.7 + 1, 11, 9); } sporco(c, 128, 128, 70, 0.18); }, 2.4),
    tegole: tela(64, 64, (c) => { c.fillStyle = '#2a1008'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { c.fillStyle = tinta(164, 78, 48, fra(0.65, 1.1)); c.fillRect(x * 8 + (y % 2) * 4 + 1, y * 8, 7, 7); } sporco(c, 64, 64, 20, 0.25); }, 0.24),
    cipresso: tela(16, 16, (c) => { c.fillStyle = '#2a4426'; c.fillRect(0, 0, 16, 16); sporco(c, 16, 16, 30, 0.3); }, 1),
    colle: tela(32, 32, (c) => { c.fillStyle = '#5a7040'; c.fillRect(0, 0, 32, 32); sporco(c, 32, 32, 40, 0.18); }, 0.2),
    // locali dell'arcade
    damasco: tela(128, 128, (c) => { c.fillStyle = tinta(46, 70, 54); c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) { const o = (y / 32) % 2 ? 16 : 0; c.fillStyle = 'rgba(150,150,84,.3)'; c.fillRect((x + o + 13) % 128, y + 5, 6, 21); c.fillRect((x + o + 8) % 128, y + 10, 16, 3); c.fillRect((x + o + 10) % 128, y + 18, 12, 3); } sporco(c, 128, 128, 80, 0.2); }, 1.6),
    intonaco: tela(128, 128, (c) => { c.fillStyle = tinta(186, 128, 78); c.fillRect(0, 0, 128, 128); sporco(c, 128, 128, 120, 0.1); sporco(c, 128, 128, 80, 0.12, '255,210,150'); for (let i = 0; i < 3; i++) { const x = fra(6, 80) | 0, y = fra(10, 90) | 0; for (let k = 0; k < 9; k++) { c.fillStyle = tinta(140, 66, 42, fra(0.6, 1)); c.fillRect(x + (k % 3) * 10 + ((k / 3) | 0) % 2 * 4, y + ((k / 3) | 0) * 6, 9, 5); } } }, 2.4),
    velluto: tela(64, 64, (c) => { for (let x = 0; x < 64; x++) { const k = 0.55 + 0.45 * Math.abs(Math.sin((x / 64) * Math.PI * 4)); c.fillStyle = tinta(112, 22, 24, k); c.fillRect(x, 0, 1, 64); } sporco(c, 64, 64, 20, 0.15); }, 1.3),
    tenda: tela(64, 64, (c) => { for (let x = 0; x < 64; x++) { const k = 0.4 + 0.75 * Math.abs(Math.sin((x / 64) * Math.PI * 3)) ** 1.5; c.fillStyle = tinta(150, 24, 22, k); c.fillRect(x, 0, 1, 64); } c.fillStyle = 'rgba(210,160,70,.7)'; c.fillRect(0, 60, 64, 3); }, 0.9),
    moquette: tela(128, 128, (c) => { c.fillStyle = tinta(62, 20, 30); c.fillRect(0, 0, 128, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + (y % 2) * 16, Y = y * 32; c.fillStyle = tinta(150, 104, 44); for (let i = 0; i < 8; i++) { c.fillRect((X + 8 + i) % 128, Y + 16 - i, 1, 2 * i + 1); c.fillRect((X + 24 - i) % 128, Y + 16 - i, 1, 2 * i + 1); } c.fillStyle = tinta(30, 44, 70); c.fillRect((X + 13) % 128, Y + 13, 7, 7); } sporco(c, 128, 128, 90, 0.25); }, 2.2),
    tovaglia: tela(64, 64, (c) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const n = (x % 2) + (y % 2); c.fillStyle = n === 2 ? '#8e1c18' : n ? '#bf6a5e' : '#d9cdb8'; c.fillRect(x * 8, y * 8, 8, 8); } sporco(c, 64, 64, 14, 0.14, '90,40,10'); }, 0.75),
    cotto: tela(128, 128, (c) => { c.fillStyle = '#1c0e08'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = tinta(134, 74, 48, fra(0.68, 1.1)); c.fillRect(x * 16 + 1, y * 16 + 1, 15, 15); } sporco(c, 128, 128, 70, 0.22); }, 2.2),
    mattoni: tela(64, 64, (c) => { c.fillStyle = '#120b09'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { c.fillStyle = tinta(84, 48, 38, fra(0.5, 1)); c.fillRect(x * 16 + (y % 2) * 8 + 1, y * 8 + 1, 15, 7); } sporco(c, 64, 64, 30, 0.3); }, 1.3),
  };
}
export type Texture = ReturnType<typeof creaTexture>;

function tappeto(c: C, w: number, h: number, p: string[]) {
  c.fillStyle = p[0]; c.fillRect(0, 0, w, h);
  c.fillStyle = p[1]; c.fillRect(5, 5, w - 10, h - 10);
  c.fillStyle = p[2]; for (let x = 8; x < w - 8; x += 6) { c.fillRect(x, 8, 3, 3); c.fillRect(x, h - 11, 3, 3); } for (let y = 8; y < h - 8; y += 6) { c.fillRect(8, y, 3, 3); c.fillRect(w - 11, y, 3, 3); }
  c.fillStyle = p[0]; c.fillRect(15, 15, w - 30, h - 30);
  // tasselli spezzati, come una trama vecchia
  for (let y = 18; y < h - 20; y += 7) for (let x = 18; x < w - 20; x += 7) if (caso() < 0.72) { c.fillStyle = p[1 + ((caso() * 3) | 0)]; c.fillRect(x, y, 4 + (caso() * 3) | 0, 2 + (caso() * 4) | 0); }
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36;
  for (const [k, col] of [[1, p[3]], [0.9, p[2]], [0.82, p[1]], [0.55, p[2]], [0.48, p[3]], [0.2, p[2]]] as [number, string][]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = R * k * (i % 2 ? 0.92 : 1.04); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); }
  c.fillStyle = p[0]; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillRect(cx + Math.cos(a) * R * 0.68 - 3, cy + Math.sin(a) * R * 0.68 - 3, 6, 6); }
  sporco(c, w, h, 90, 0.3);
}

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
  }, 1, false);
}

/** Ritratti storti appesi al muro. */
export function quadro(i: number) {
  return tela(48, 64, (c) => {
    c.fillStyle = ['#2b2118', '#1d2622', '#33201c'][i % 3]; c.fillRect(0, 0, 48, 64); sporco(c, 48, 64, 30, 0.3);
    if (i % 3 === 2) { c.fillStyle = '#6d6a50'; c.fillRect(0, 40, 48, 24); c.fillStyle = '#c9b27a'; c.fillRect(30, 10, 8, 8); c.fillStyle = '#17120e'; c.fillRect(8, 26, 14, 16); c.beginPath(); c.moveTo(5, 27); c.lineTo(15, 16); c.lineTo(25, 27); c.fill(); }
    else { c.fillStyle = '#100b09'; c.fillRect(8, 44, 32, 20); c.fillStyle = '#b79a78'; c.fillRect(16, 16, 16, 24); c.fillStyle = '#1a0f0a'; c.fillRect(14, 11, 20, 8); c.fillStyle = '#000'; c.fillRect(18, 25, 4, 4); c.fillRect(26, 25, 4, 4); c.fillRect(20, 34, 9, i % 2 ? 1 : 3); }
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
  return tela(64, 64, (c) => { for (let i = 0; i < 16; i++) { const x = fra(20, 44), y = fra(20, 44), r = fra(9, 19), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } }, 1, false);
}

/** Insegna al neon: tubo chiaro dentro, alone colorato intorno. */
export function insegna(testo: string, col: string) {
  return tela(512, 176, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 176); c.textAlign = 'center'; c.textBaseline = 'middle'; let px = 130; do { c.font = `${px}px "Permanent Marker"`; px -= 6; } while (c.measureText(testo).width > 440);
    c.shadowColor = col; c.strokeStyle = col; c.lineJoin = 'round'; for (const [b, l] of [[34, 9], [14, 7]]) { c.shadowBlur = b; c.lineWidth = l; c.strokeText(testo, 256, 92); } c.shadowBlur = 0; c.strokeStyle = '#fff6e8'; c.lineWidth = 2.5; c.strokeText(testo, 256, 92);
  }, 1, false);
}
