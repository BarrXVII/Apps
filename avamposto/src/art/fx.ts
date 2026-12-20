// Sprite degli effetti: niente forme geometriche piene, solo pixel irregolari, sfumati e animati.

import { Painter, type Canvas } from './pix';
import { mulberry32 } from '../core/util';

const cache = new Map<string, Canvas>();
function once(key: string, fn: () => Canvas): Canvas {
  let c = cache.get(key);
  if (!c) { c = fn(); cache.set(key, c); }
  return c;
}

/** Vampata di sparo: raggi irregolari a stella, nucleo bianco, bordi arancio. */
export function muzzleSprite(v: number): Canvas {
  return once('muzzle' + v, () => {
    const S = 15, p = new Painter(S, S), r = mulberry32(70 + v), c = 7;
    const rays = 5 + v;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + r() * 0.5;
      const len = 3 + r() * 4 + (Math.abs(Math.cos(a)) > 0.8 ? 3 : 0);
      for (let d = 0; d < len; d++) {
        const t = d / len;
        p.px(c + Math.cos(a) * d, c + Math.sin(a) * d * 0.7, t < 0.3 ? '#fffbe0' : t < 0.65 ? '#ffd24a' : '#ff8a2a');
      }
    }
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5 - r() * 2) p.px(c + x, c + y, x * x + y * y < 2 ? '#ffffff' : '#fff2a0');
    return p.c;
  });
}

/** Scia del proiettile: testa incandescente e coda che sfuma. */
export function tracerSprite(): Canvas {
  return once('tracer', () => {
    const p = new Painter(22, 3);
    for (let x = 0; x < 22; x++) {
      const t = x / 21;
      const a = Math.pow(t, 1.6);
      p.px(x, 1, `rgba(255,${Math.round(150 + 100 * t)},${Math.round(60 + 160 * t)},${a.toFixed(2)})`);
      if (t > 0.7) { p.px(x, 0, `rgba(255,230,160,${(a * 0.4).toFixed(2)})`); p.px(x, 2, `rgba(255,230,160,${(a * 0.4).toFixed(2)})`); }
    }
    p.px(21, 1, '#ffffff');
    return p.c;
  });
}

/** Macchia di sangue a terra: gocce raggruppate, forma diversa per variante. */
export function splatSprite(v: number, col: 'red' | 'green' | 'oil' = 'red'): Canvas {
  return once(`splat${v}${col}`, () => {
    const S = 18, p = new Painter(S, S), r = mulberry32(300 + v * 7 + col.length);
    const pal = col === 'green' ? ['#6a8a2a', '#4f6a1e', '#8aa83a'] : col === 'oil' ? ['#1e1a1e', '#2e2a2e', '#151215'] : ['#7a1414', '#5a0e0e', '#981c1c'];
    const n = 5 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = r() * 5;
      p.blob(9 + Math.cos(a) * d, 9 + Math.sin(a) * d * 0.7, 1 + Math.floor(r() * 3), 1 + Math.floor(r() * 2), pal[i % 2]);
    }
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = 5 + r() * 4; p.px(9 + Math.cos(a) * d, 9 + Math.sin(a) * d * 0.7, pal[2]); }
    return p.c;
  });
}

/** Fiamma: 8 fotogrammi da bianco-giallo a fumo scuro. */
export function flameSprite(frame: number, v = 0): Canvas {
  return once(`flame${frame}_${v}`, () => {
    const S = 14, p = new Painter(S, S), r = mulberry32(400 + frame * 13 + v * 101);
    const t = frame / 7;
    const pal = t < 0.2 ? ['#fffbe0', '#ffe68a', '#ffc24a'] : t < 0.45 ? ['#ffd24a', '#ff9a2a', '#f06a1a'] : t < 0.7 ? ['#f06a1a', '#c8401a', '#8a2a14'] : ['#5a4a44', '#3e3432', '#2a2422'];
    const rad = 3 + t * 3.5;
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      const x = 7 + Math.cos(a) * d, y = 7 + Math.sin(a) * d * 0.9 - (1 - t) * 1.5;
      p.px(x, y, pal[d < rad * 0.4 ? 0 : d < rad * 0.75 ? 1 : 2]);
    }
    return p.c;
  });
}

/** Sbuffo di fumo o polvere: nuvola granulosa con bordo a puntini. */
export function puffSprite(v: number, tone: 'smoke' | 'dust' | 'acid' | 'steam' = 'smoke'): Canvas {
  return once(`puff${v}${tone}`, () => {
    const S = 14, p = new Painter(S, S), r = mulberry32(500 + v * 17 + tone.length * 3);
    const pal = tone === 'dust' ? ['#a08a66', '#8a7656', '#b8a27a'] : tone === 'acid' ? ['#8ab83a', '#6a9a2a', '#a8d84a'] : tone === 'steam' ? ['#d8dde2', '#b8bec4', '#eef2f4'] : ['#6a6460', '#57524e', '#7d7672'];
    for (let i = 0; i < 4; i++) {
      const cx = 7 + (r() - 0.5) * 5, cy = 7 + (r() - 0.5) * 4, rad = 2 + r() * 2.5;
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const d = (x * x + y * y) / (rad * rad);
        if (d < 1 && (d < 0.55 || r() < 0.5)) p.px(cx + x, cy + y, pal[d < 0.3 ? 2 : d < 0.7 ? 0 : 1]);
      }
    }
    return p.c;
  });
}

/** Scia del colpo corpo a corpo: falce di pixel che sfuma dal bordo d'attacco. */
export function smearSprite(frame: number, col = 'w'): Canvas {
  return once(`smear${frame}${col}`, () => {
    const S = 34, p = new Painter(S, S), r = mulberry32(600 + frame);
    const c = S / 2, R = 14;
    const span = 0.9 + frame * 0.55;
    for (let i = 0; i < 160; i++) {
      const t = r();
      const a = -span / 2 + t * span;
      const thick = 1 + t * 4;
      const d = R - r() * thick;
      const alpha = Math.pow(t, 1.3);
      const tint = col === 'w' ? `rgba(255,255,240,${alpha.toFixed(2)})` : col === 'r' ? `rgba(255,120,90,${alpha.toFixed(2)})` : `rgba(140,255,220,${alpha.toFixed(2)})`;
      p.px(c + Math.cos(a) * d, c + Math.sin(a) * d, tint);
    }
    return p.c;
  });
}

/** Scintilla a quattro punte (raccolte, livelli, oggetti preziosi). */
export function glintSprite(v: number, col = '#ffe68a'): Canvas {
  return once(`glint${v}${col}`, () => {
    const p = new Painter(9, 9);
    const L = 2 + v;
    for (let i = -L; i <= L; i++) { p.px(4 + i, 4, i === 0 ? '#ffffff' : col); p.px(4, 4 + i, i === 0 ? '#ffffff' : col); }
    if (v > 0) { p.px(3, 3, col); p.px(5, 5, col); p.px(3, 5, col); p.px(5, 3, col); }
    return p.c;
  });
}

/** Frammenti di detriti (legno, metallo, pietra, carne). */
export function chunkSprite(v: number, mat: 'wood' | 'metal' | 'stone' | 'flesh' | 'glass'): Canvas {
  return once(`chunk${v}${mat}`, () => {
    const p = new Painter(5, 5), r = mulberry32(700 + v * 5 + mat.length);
    const pal = mat === 'wood' ? ['#9b7244', '#6a4a2a'] : mat === 'metal' ? ['#8d939b', '#5d636b'] : mat === 'stone' ? ['#8a857a', '#5f5b53'] : mat === 'glass' ? ['#bfe4ee', '#7fb0c0'] : ['#8a2020', '#5a1010'];
    for (let i = 0; i < 9; i++) p.px(1 + Math.floor(r() * 3), 1 + Math.floor(r() * 3), pal[i % 2]);
    return p.c;
  });
}

/** Bossolo d'ottone. */
export function casingSprite(): Canvas {
  return once('casing', () => { const p = new Painter(3, 2); p.px(0, 0, '#e8c860'); p.px(1, 0, '#c8a040'); p.px(2, 0, '#8a6a20'); p.px(0, 1, '#a88030'); return p.c; });
}

/** Luce morbida per la notte: alone radiale a gradini (pixel), usata per sottrarre il buio. */
export function lightSprite(radius: number, warm = true): Canvas {
  return once(`light${radius}${warm}`, () => {
    const S = radius * 2, p = new Painter(S, S);
    const g = p.x.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    p.x.fillStyle = g;
    p.x.fillRect(0, 0, S, S);
    return p.c;
  });
}

/** Alone colorato additivo (fuochi, schermi, energia). */
export function glowSprite(radius: number, col: string): Canvas {
  return once(`glow${radius}${col}`, () => {
    const S = radius * 2, p = new Painter(S, S);
    const g = p.x.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    p.x.fillStyle = g;
    p.x.fillRect(0, 0, S, S);
    return p.c;
  });
}

/** Onda d'urto fatta di granelli di polvere disposti ad anello irregolare. */
export function shockSprite(frame: number): Canvas {
  return once('shock' + frame, () => {
    const S = 64, p = new Painter(S, S), r = mulberry32(800 + frame);
    const R = 8 + frame * 3.2;
    for (let i = 0; i < 140; i++) {
      const a = r() * Math.PI * 2, d = R + (r() - 0.5) * 5;
      const al = (1 - frame / 8) * (0.4 + r() * 0.6);
      p.px(32 + Math.cos(a) * d, 32 + Math.sin(a) * d * 0.6, `rgba(${r() < 0.5 ? '210,190,150' : '255,220,150'},${al.toFixed(2)})`);
    }
    return p.c;
  });
}

/** Onda del "Canto" (energia acustica): archi d'onda frastagliati color acqua. */
export function songSprite(frame: number): Canvas {
  return once('song' + frame, () => {
    const S = 48, p = new Painter(S, S), r = mulberry32(900 + frame);
    for (let k = 0; k < 3; k++) {
      const R = 5 + ((frame * 2 + k * 6) % 20);
      for (let i = 0; i < 50; i++) {
        const a = r() * Math.PI * 2;
        const wob = Math.sin(a * 6 + frame) * 1.5;
        p.px(24 + Math.cos(a) * (R + wob), 24 + Math.sin(a) * (R + wob) * 0.6, `rgba(62,240,192,${(1 - R / 26).toFixed(2)})`);
      }
    }
    return p.c;
  });
}
