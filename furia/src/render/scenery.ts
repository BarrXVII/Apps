import { TAU, lerp, mix, rgba, rng, type Rng } from '../core/util';
import type { ArenaId } from '../game/arenas';
import { arenaOf } from '../game/arenas';
import { MAKE2 } from './zone2';
import { BAYER, U, pixela, tela, type Ctx } from './pix';

/** ogni strato copre x -1000..1000, y -660..160 */
export const X0 = -1000, Y0 = -660, WW = 2000, HH = 820;
interface Layer { cv: HTMLCanvasElement; p: number }
export interface Scene {
  layers: Layer[]; ground: HTMLCanvasElement;
  rim: string; amb: string; k: number; side: number; dust: string; wind: number; fog: string; shadow: number; mirror: number;
  back?: Dipinto; front?: Dipinto;
}
/** ogni strato è dipinto sulla griglia dei pixel e ridotto a poche tinte col retino */
export const layer = (tinte: number, paint: (c: Ctx) => void, y0 = Y0, h = HH) => {
  const [cv, c] = tela(WW / U, h / U, true);
  c.scale(1 / U, 1 / U); c.translate(-X0, -y0); c.lineJoin = 'round'; c.lineCap = 'round'; paint(c); pixela(cv, c, tinte < 1 ? 26 : 34, 1, 0.42); return cv;
};
export const grad = (c: Ctx, y0: number, y1: number, st: [number, string][]) => { const g = c.createLinearGradient(0, y0, 0, y1); for (const [k, s] of st) g.addColorStop(k, s); return g; };
export const all = (c: Ctx, f: CanvasGradient | string) => { c.fillStyle = f; c.fillRect(X0, Y0, WW, HH); };
export const pol = (c: Ctx, p: [number, number][], f?: string | CanvasGradient) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
export const orb = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
export function cloud(c: Ctx, r: Rng, x: number, y: number, w: number, col: string, lit: string, a = 0.5) {
  for (let i = 0; i < 26; i++) { const q = (r() - 0.5) * 2, px = x + q * w, py = y + (r() - 0.5) * w * 0.16 * (1 - Math.abs(q)), s = w * (0.1 + 0.2 * r()) * (1.1 - Math.abs(q)); const g = c.createRadialGradient(px, py - s * 0.3, 0, px, py, s); g.addColorStop(0, rgba(i % 3 ? col : lit, a * 0.5)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2); }
}
/** cresta di monti sfaccettata: faccia in luce e faccia in ombra */
export function ridge(c: Ctx, r: Rng, y: number, amp: number, step: number, col: string, lit: string, base = 160) {
  let x = X0 - 60; const p: [number, number][] = [];
  while (x < X0 + WW + 120) { p.push([x, y - r() * amp]); x += step * (0.6 + r() * 0.9); }
  pol(c, [[X0 - 60, base], ...p, [X0 + WW + 120, base]], col);
  for (let i = 1; i < p.length - 1; i++) if (p[i][1] < p[i - 1][1] && p[i][1] < p[i + 1][1]) { const [a, b] = p[i], h = 60 + r() * amp * 0.8; pol(c, [[a, b], [lerp(a, p[i + 1][0], 0.9), lerp(b, p[i + 1][1], 0.9)], [a + 14 + r() * 20, b + h], [a - 6, b + h * 0.5]], lit); }
}
function tree(c: Ctx, r: Rng, x: number, y: number, a: number, l: number, w: number, col: string, tips: [number, number][], depth = 0) {
  const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + nx) / 2 + (r() - 0.5) * l * 0.3, (y + ny) / 2, nx, ny); c.stroke();
  if (depth > 3) { tips.push([nx, ny]); return; } if (depth > 1) tips.push([nx, ny]);
  for (let i = 0, n = 2 + (r() < 0.4 ? 1 : 0); i < n; i++) tree(c, r, nx, ny, a + (r() - 0.5) * 1.5, l * (0.62 + r() * 0.22), w * 0.62, col, tips, depth + 1);
}
export const blob = (c: Ctx, r: Rng, x: number, y: number, s: number, col: string) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, q = s * (0.75 + r() * 0.45); if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.72); else c.moveTo(x + q, y); } c.closePath(); c.fill(); };
export function rock(c: Ctx, r: Rng, x: number, y: number, w: number, h: number, col: string, lit: string) {
  const t: [number, number][] = [[x - w * 0.5, y], [x - w * 0.42, y - h * (0.5 + r() * 0.2)], [x - w * 0.14, y - h * (0.85 + r() * 0.15)], [x + w * 0.2, y - h * (0.75 + r() * 0.2)], [x + w * 0.46, y - h * 0.4], [x + w * 0.52, y]];
  pol(c, t, col); pol(c, [t[1], t[2], t[3], [x + w * 0.05, y - h * 0.55], [x - w * 0.2, y - h * 0.45]], lit); pol(c, [t[3], t[4], t[5], [x + w * 0.1, y]], mix(col, '#0a0612', 0.35));
}
/** pavimento: bordo in luce, profondità, macchie */
export function slab(c: Ctx, top: string, mid: string, low: string, edge: string) {
  c.fillStyle = grad(c, -26, 160, [[0, top], [0.35, mid], [1, low]]); c.fillRect(X0, -26, WW, 190);
  c.fillStyle = grad(c, -26, -14, [[0, rgba(edge, 0.9)], [1, rgba(edge, 0)]]); c.fillRect(X0, -26, WW, 12);
}
function platforms(c: Ctx, id: ArenaId, paint: (x: number, y: number, w: number) => void) { for (const p of arenaOf(id).platforms) { c.save(); paint(p.x - p.w / 2, p.y, p.w); c.restore(); } }

export const GH = 830; // il terreno copre anche le pedane
type Make = () => Scene;
const MAKE: Record<ArenaId, Make> = {
  tetti: () => {
    const r = rng(11), neon = ['#ff3d8b', '#35e0ff', '#ffd23d', '#9a5cff', '#3dff9a'];
    const city = (c: Ctx, y: number, hmin: number, hmax: number, col: string, win: number, sign: boolean) => {
      for (let x = X0; x < X0 + WW;) {
        const w = 60 + r() * 110, h = hmin + r() * (hmax - hmin); c.fillStyle = grad(c, y - h, y, [[0, col], [1, mix(col, '#5a2a78', 0.45)]]); c.fillRect(x, y - h, w, h + 200);
        c.fillStyle = mix(col, '#8a6ac0', 0.2); c.fillRect(x, y - h, 5, h); if (r() < 0.5) { c.fillStyle = col; c.fillRect(x + w * 0.3, y - h - 26, 4, 28); c.fillRect(x + w * 0.5, y - h - 14, w * 0.3, 16); }
        for (let i = 12; i < w - 12; i += 13) for (let k = 14; k < h - 10; k += 17) if (r() < win) { c.fillStyle = rgba(['#ffd894', '#8fd8ff', '#ff9ac0', '#fff1c9'][Math.floor(r() * 4)], 0.35 + r() * 0.55); c.fillRect(x + i, y - h + k, 6, 8); }
        if (sign && r() < 0.62) {
          const n = neon[Math.floor(r() * 5)], sx = x + w * 0.2, sy = y - h * (0.55 + r() * 0.3), sh = 56 + r() * 60; orb(c, sx + 12, sy + sh / 2, 90, n, 0.5); c.strokeStyle = n; c.lineWidth = 3; c.strokeRect(sx, sy, 24, sh); c.fillStyle = rgba(n, 0.28); c.fillRect(sx, sy, 24, sh); c.strokeStyle = '#ffffff'; c.lineWidth = 2.4;
          for (let k = 12; k < sh - 8; k += 19) { c.beginPath(); c.moveTo(sx + 6, sy + k); c.lineTo(sx + 18, sy + k); c.moveTo(sx + 12, sy + k - 5); c.lineTo(sx + (r() < 0.5 ? 6 : 18), sy + k + 8); c.stroke(); }
        }
        x += w + r() * 14;
      }
    };
    return {
      layers: [
        { p: 0.08, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 60, [[0, '#0b0a24'], [0.5, '#2b1450'], [0.8, '#7a2468'], [1, '#d8486a']])); orb(c, 260, -430, 300, '#b9a5ff', 0.4); c.fillStyle = '#efe6ff'; c.beginPath(); c.arc(260, -430, 62, 0, TAU); c.fill(); c.fillStyle = 'rgba(150,130,200,.35)'; for (const [x, y, q] of [[240, -445, 14], [282, -418, 18], [262, -400, 9]]) { c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); } for (let i = 0; i < 9; i++) cloud(c, r, X0 + r() * WW, -560 + r() * 260, 200 + r() * 160, '#1c1238', '#8a3a80', 0.6); }) },
        { p: 0.22, cv: layer(0.75, (c) => city(c, 40, 260, 470, '#231746', 0.22, false)) },
        { p: 0.45, cv: layer(1, (c) => { city(c, 90, 150, 330, '#150e30', 0.3, true); c.fillStyle = grad(c, -200, 60, [[0, 'rgba(216,72,120,0)'], [1, 'rgba(216,72,120,.4)']]); c.fillRect(X0, -200, WW, 300); }) },
      ],
      ground: layer(1.25, (c) => {
        // cornicione dietro, ringhiera, antenne e unità del tetto
        c.fillStyle = '#1a1230'; c.fillRect(X0, -58, WW, 34); c.fillStyle = '#54407e'; c.fillRect(X0, -60, WW, 5);
        for (const [x, w, h] of [[250, 130, 96], [420, 80, 70], [-760, 120, 90]]) { c.fillStyle = grad(c, -h - 24, -24, [[0, '#4a3b6e'], [1, '#231a3e']]); c.fillRect(x, -h - 24, w, h); c.fillStyle = '#150e28'; for (let i = 8; i < h - 10; i += 9) c.fillRect(x + 10, -h - 24 + i, w - 20, 4); c.fillStyle = '#7e69ad'; c.fillRect(x, -h - 26, w, 4); }
        c.strokeStyle = '#231a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(560, -30); c.lineTo(560, -260); c.stroke(); c.lineWidth = 3; for (const y of [-240, -215, -190]) { c.beginPath(); c.moveTo(524, y); c.lineTo(596, y - 6); c.stroke(); }
        slab(c, '#3a2f5e', '#231b40', '#0d0a1c', '#9a7ce0');
        c.strokeStyle = 'rgba(10,6,24,.6)'; c.lineWidth = 2; for (let x = X0; x < 1000; x += 120) { c.beginPath(); c.moveTo(x * 0.92, -26); c.lineTo(x * 1.16, 160); c.stroke(); } for (const y of [6, 52, 116]) { c.beginPath(); c.moveTo(X0, y); c.lineTo(1000, y); c.stroke(); }
        for (let i = 0; i < 18; i++) { const x = X0 + r() * WW, y = -6 + r() * 120, w = 60 + r() * 130, n = neon[i % 5]; const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(n, 0.4)); g.addColorStop(1, rgba(n, 0)); c.save(); c.translate(x, y); c.scale(w, w * 0.14); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
        platforms(c, 'tetti', (x, y, w) => { // serbatoio dell'acqua
          c.strokeStyle = '#1a1230'; c.lineWidth = 9; for (const q of [26, w - 26]) { c.beginPath(); c.moveTo(x + q, y + 14); c.lineTo(x + q + (q < 50 ? -10 : 10), -24); c.stroke(); } c.lineWidth = 4; c.beginPath(); c.moveTo(x + 26, y + 30); c.lineTo(x + w - 20, -34); c.moveTo(x + w - 26, y + 30); c.lineTo(x + 20, -34); c.stroke();
          c.fillStyle = grad(c, y, y + 20, [[0, '#6a55a0'], [1, '#2a2048']]); c.fillRect(x, y, w, 17); c.fillStyle = '#ff3d8b'; c.fillRect(x, y + 13, w, 3); c.fillStyle = '#b9a5ff'; c.fillRect(x, y, w, 3); orb(c, x + w / 2, y + 16, 110, '#ff3d8b', 0.35);
        });
      }, Y0, GH),
      rim: '#ff8ac6', amb: '#251060', k: 0.26, side: 1, dust: '#6a5a92', wind: -0.35, fog: '#3a1a5a', shadow: 0.5, mirror: 0.22,
      front: (c, t, cam) => { c.strokeStyle = 'rgba(190,200,255,.34)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 90; i++) { const x = cam - 720 + ((i * 173.3 + t * 5) % 1440), y = -560 + ((i * 97.7 + t * 23) % 740); c.moveTo(x, y); c.lineTo(x - 5, y + 24); } c.stroke(); c.beginPath(); c.strokeStyle = 'rgba(200,190,255,.5)'; for (let i = 0; i < 24; i++) { const k = (t * 0.06 + i * 0.37) % 1, x = -640 + ((i * 331 + Math.floor(t * 0.06 + i * 0.37) * 97) % 1280), y = (i * 37) % 90; c.globalAlpha = 1 - k; c.moveTo(x - k * 9, y - Math.sin(k * 3) * 7); c.lineTo(x - k * 12, y - Math.sin(k * 3) * 10); c.moveTo(x + k * 9, y - Math.sin(k * 3) * 7); c.lineTo(x + k * 12, y - Math.sin(k * 3) * 10); } c.stroke(); c.globalAlpha = 1; },
    };
  },
  tempio: () => {
    const r = rng(23);
    return {
      layers: [
        { p: 0.06, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 20, [[0, '#5a4a92'], [0.35, '#c9668a'], [0.7, '#ffae72'], [1, '#ffe3a6']])); orb(c, -180, -250, 420, '#fff0c0', 0.8); c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(-180, -250, 86, 0, TAU); c.fill(); for (let i = 0; i < 10; i++) cloud(c, r, X0 + r() * WW, -520 + r() * 260, 170 + r() * 170, '#c46a8c', '#ffd6a8', 0.55); }) },
        { p: 0.16, cv: layer(0.6, (c) => { ridge(c, r, -200, 200, 170, '#a56a96', '#c98aa2'); c.fillStyle = grad(c, -300, 20, [[0, 'rgba(255,200,150,0)'], [1, 'rgba(255,205,160,.75)']]); c.fillRect(X0, -300, WW, 330); }) },
        { p: 0.34, cv: layer(0.9, (c) => {
          ridge(c, r, -70, 90, 130, '#7a4a7e', '#8f5a88');
          // pagoda
          const pag = (x: number, y: number, s: number) => { for (let i = 0; i < 5; i++) { const w = (190 - i * 26) * s, h = 58 * s, yy = y - i * h; c.fillStyle = '#6a2c4a'; c.fillRect(x - w * 0.34, yy - h, w * 0.68, h); c.fillStyle = '#ffce7a'; for (const q of [-0.2, 0, 0.2]) c.fillRect(x + w * q - 5 * s, yy - h * 0.6, 10 * s, h * 0.36); c.fillStyle = '#4a2148'; c.beginPath(); c.moveTo(x - w * 0.66, yy - h + 8 * s); c.quadraticCurveTo(x - w * 0.36, yy - h - 6 * s, x - w * 0.24, yy - h - 26 * s); c.lineTo(x + w * 0.24, yy - h - 26 * s); c.quadraticCurveTo(x + w * 0.36, yy - h - 6 * s, x + w * 0.66, yy - h + 8 * s); c.closePath(); c.fill(); c.fillStyle = '#ff9d86'; c.fillRect(x - w * 0.6, yy - h + 5 * s, w * 1.2, 2.4 * s); } c.fillStyle = '#4a2148'; c.fillRect(x - 2.5 * s, y - 5 * 58 * s - 80 * s, 5 * s, 60 * s); };
          pag(330, 10, 1); pag(-560, 10, 0.72); c.fillStyle = grad(c, -160, 20, [[0, 'rgba(255,180,150,0)'], [1, 'rgba(255,180,150,.55)']]); c.fillRect(X0, -160, WW, 190);
        }) },
        { p: 0.7, cv: layer(1, (c) => {
          // portale rosso
          const T = (x: number) => { c.fillStyle = '#b5303c'; pol(c, [[x - 172, 10], [x - 150, -268], [x - 128, -268], [x - 140, 10]], grad(c, -270, 0, [[0, '#e0483f'], [1, '#7c1c38']])); pol(c, [[x + 172, 10], [x + 150, -268], [x + 128, -268], [x + 140, 10]], grad(c, -270, 0, [[0, '#e0483f'], [1, '#7c1c38']])); c.fillStyle = '#c8393c'; c.fillRect(x - 168, -226, 336, 18); c.fillStyle = '#2c1830'; c.beginPath(); c.moveTo(x - 226, -306); c.quadraticCurveTo(x, -272, x + 226, -306); c.lineTo(x + 212, -268); c.quadraticCurveTo(x, -250, x - 212, -268); c.closePath(); c.fill(); c.fillStyle = '#e8524a'; c.beginPath(); c.moveTo(x - 210, -276); c.quadraticCurveTo(x, -254, x + 210, -276); c.lineTo(x + 206, -262); c.quadraticCurveTo(x, -240, x - 206, -262); c.closePath(); c.fill(); c.strokeStyle = '#f2dfb8'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 136, -206); c.quadraticCurveTo(x, -160, x + 136, -206); c.stroke(); c.fillStyle = '#fff6e0'; for (const q of [-70, 0, 70]) pol(c, [[x + q, -184 + (q ? -6 : 0)], [x + q + 14, -180], [x + q + 4, -166], [x + q + 16, -148], [x + q - 4, -152]], '#fff6e0'); };
          T(0);
          for (const [x, s] of [[-620, 1.15], [640, 1.1], [-330, 0.7]]) { const tips: [number, number][] = []; tree(c, r, x, 0, -Math.PI / 2 + (r() - 0.5) * 0.4, 96 * s, 26 * s, '#3c2036', tips); for (const col of ['#a8446e', '#e0708e', '#ff9fb0', '#ffc9cc']) for (const [a, b] of tips) blob(c, r, a + (r() - 0.5) * 60 * s, b + (r() - 0.7) * 44 * s, (18 + r() * 26) * s, rgba(col, 0.92)); }
          for (const x of [-210, 230]) { c.fillStyle = '#5a4458'; c.fillRect(x - 11, -70, 22, 60); pol(c, [[x - 30, -104], [x, -132], [x + 30, -104]], '#4a3448'); c.fillStyle = '#ffd27a'; c.fillRect(x - 15, -104, 30, 32); orb(c, x, -88, 90, '#ffc46a', 0.65); c.fillStyle = '#4a3448'; c.fillRect(x - 24, -74, 48, 7); }
        }) },
      ],
      ground: layer(1.25, (c) => { slab(c, '#d59a86', '#8a5668', '#2e1a34', '#ffe0b0'); c.strokeStyle = 'rgba(60,24,50,.42)'; c.lineWidth = 2.4; for (const [y, h] of [[-26, 22], [-4, 34], [30, 50], [80, 80]]) { c.beginPath(); c.moveTo(X0, y); c.lineTo(1000, y); c.stroke(); for (let x = X0 + r() * 60; x < 1000; x += (60 + h) * (0.8 + r() * 0.6)) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x / 1000) * h * 0.5, y + h); c.stroke(); } } for (let i = 0; i < 260; i++) { c.fillStyle = rgba(['#ffb7c4', '#ff8fa8', '#ffd8dc'][i % 3], 0.75); c.beginPath(); c.ellipse(X0 + r() * WW, -20 + r() * 150, 3 + r() * 3, 1.6, r() * 3, 0, TAU); c.fill(); } }, Y0, GH),
      rim: '#ffd7a0', amb: '#5a2050', k: 0.14, side: -1, dust: '#e0b098', wind: -0.22, fog: '#ffb890', shadow: 0.42, mirror: 0,
      front: (c, t, cam) => { for (let i = 0; i < 34; i++) { const x = cam + 700 - ((i * 211 + t * (1.4 + (i % 5) * 0.3)) % 1400), y = -500 + ((i * 131 + t * (0.9 + (i % 4) * 0.3)) % 640), a = t * 0.05 + i; c.save(); c.translate(x + Math.sin(t * 0.03 + i) * 20, y); c.rotate(a); c.scale(1, Math.abs(Math.sin(a * 1.3)) * 0.8 + 0.2); c.fillStyle = i % 3 ? '#ffb3c6' : '#ffe0e4'; c.beginPath(); c.ellipse(0, 0, 5.4, 3.2, 0, 0, TAU); c.fill(); c.restore(); } },
    };
  },
  vulcano: () => {
    const r = rng(37);
    return {
      layers: [
        { p: 0.06, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 60, [[0, '#14060e'], [0.45, '#4a0e18'], [0.8, '#c0361a'], [1, '#ffb03a']])); for (let i = 0; i < 14; i++) cloud(c, r, X0 + r() * WW, -600 + r() * 300, 200 + r() * 180, '#2a0c14', '#d8401c', 0.7); }) },
        { p: 0.18, cv: layer(0.7, (c) => { const v = (x: number, h: number, w: number) => { pol(c, [[x - w, 60], [x - w * 0.5, -h * 0.55], [x - w * 0.16, -h], [x + w * 0.14, -h + 8], [x + w * 0.46, -h * 0.5], [x + w, 60]], grad(c, -h, 40, [[0, '#3a0f18'], [1, '#6a1c18']])); orb(c, x, -h - 10, 230, '#ff7a1f', 0.85); c.strokeStyle = '#ffb83a'; for (const [q, l] of [[-0.06, 0.8], [0.04, 0.95], [0.1, 0.6]]) { c.lineWidth = 9; c.strokeStyle = '#ff5a14'; c.beginPath(); c.moveTo(x + w * q, -h + 4); let yy = -h, xx = x + w * q; while (yy < -h * (1 - l)) { yy += 30; xx += (r() - 0.5) * 34 + q * 30; c.lineTo(xx, yy); } c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#ffe08a'; c.stroke(); } }; v(-60, 430, 420); v(640, 270, 280); v(-760, 300, 300); }) },
        { p: 0.42, cv: layer(0.9, (c) => { ridge(c, r, -110, 130, 90, '#2c0c16', '#4c1418'); c.fillStyle = grad(c, -180, 40, [[0, 'rgba(255,110,30,0)'], [1, 'rgba(255,120,30,.5)']]); c.fillRect(X0, -180, WW, 230); }) },
        { p: 0.7, cv: layer(1, (c) => { for (let i = 0; i < 13; i++) { const x = X0 + i * 165 + r() * 60, h = 110 + r() * 190; if (Math.abs(x) < 240 && h > 180) continue; rock(c, r, x, 20, 80 + r() * 60, h, '#1c0a14', '#3e1420'); c.strokeStyle = rgba('#ff7a1f', 0.8); c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, 10); c.lineTo(x - 10 + r() * 20, -h * 0.3); c.lineTo(x - 14 + r() * 20, -h * 0.55); c.stroke(); } c.fillStyle = grad(c, -60, -10, [[0, 'rgba(255,140,30,0)'], [1, 'rgba(255,170,60,.95)']]); c.fillRect(X0, -60, WW, 50); }) },
      ],
      ground: layer(1.25, (c) => { slab(c, '#4a2630', '#241018', '#0c0408', '#ff9a3a'); for (let i = 0; i < 40; i++) { const x = X0 + r() * WW, y = -12 + r() * 140; let a = x, b = y; c.beginPath(); c.moveTo(a, b); for (let k = 0; k < 6; k++) { a += (r() - 0.45) * 70; b += (r() - 0.5) * 16; c.lineTo(a, b); } c.strokeStyle = 'rgba(255,90,20,.35)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#ff7a1f'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#ffe08a'; c.lineWidth = 1.2; c.stroke(); } for (let i = 0; i < 22; i++) rock(c, r, X0 + r() * WW, 60 + r() * 90, 30 + r() * 60, 14 + r() * 22, '#1a0a10', '#3c1820'); }, Y0, GH),
      rim: '#ff9a3a', amb: '#5a0e18', k: 0.26, side: 1, dust: '#5a3a3a', wind: -0.1, fog: '#7a1c14', shadow: 0.55, mirror: 0,
      back: (c, t) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) orb(c, -900 + i * 200, -20, 120 + Math.sin(t * 0.04 + i) * 26, '#ff6a14', 0.2 + Math.sin(t * 0.05 + i * 2) * 0.06); c.globalCompositeOperation = 'source-over'; },
      front: (c, t, cam) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = cam - 700 + ((i * 197 + Math.sin(t * 0.02 + i) * 40 + 1400) % 1400), y = 100 - ((i * 83 + t * (1.2 + (i % 5) * 0.4)) % 640), s = 1.4 + (i % 4) * 0.8; c.globalAlpha = 0.5 + Math.sin(t * 0.2 + i) * 0.4; c.fillStyle = i % 2 ? '#ff8a2a' : '#ffd070'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    };
  },
  ghiaccio: () => {
    const r = rng(53);
    // un velo di aurora già sfumato per colore: durante la lotta si stira soltanto
    const velo = Object.fromEntries(['#38ffb0', '#4ab0ff', '#c06aff'].map((col) => { const [cv, c] = tela(4, 96, true), g = c.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.75, rgba(col, 1)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, 4, 96); return [col, cv]; }));
    return {
      layers: [
        { p: 0.04, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 40, [[0, '#050b24'], [0.5, '#0f2a56'], [1, '#4f9ac0']])); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() * 2; c.fillRect(X0 + r() * WW, Y0 + r() * 460, s, s); } }) },
        { p: 0.16, cv: layer(0.7, (c) => { ridge(c, r, -120, 130, 130, '#23568c', '#6fb0d8'); c.fillStyle = grad(c, -260, 0, [[0, 'rgba(140,210,240,0)'], [1, 'rgba(150,215,240,.6)']]); c.fillRect(X0, -260, WW, 280); }) },
        { p: 0.4, cv: layer(0.9, (c) => { ridge(c, r, -50, 60, 110, '#174274', '#5f9cc8'); for (let i = 0; i < 70; i++) { const x = X0 + r() * WW, h = 40 + r() * 70, y = -6 - r() * 26; for (let k = 0; k < 4; k++) pol(c, [[x - h * 0.3 * (1 - k * 0.2), y - k * h * 0.22], [x, y - h * 0.42 - k * h * 0.22], [x + h * 0.3 * (1 - k * 0.2), y - k * h * 0.22]], k % 2 ? '#12355e' : '#1c4a78'); pol(c, [[x - 4, y - h * 0.9], [x, y - h * 1.08], [x + 5, y - h * 0.88]], '#e8f8ff'); } }) },
        { p: 0.72, cv: layer(1, (c) => { for (const [x, h, l] of [[-700, 300, 0.2], [-600, 200, -0.2], [-480, 130, 0.35], [520, 170, -0.3], [640, 330, 0.1], [760, 220, 0.3]]) { const w = h * 0.24, tx = x + h * l; pol(c, [[x - w, 10], [tx - w * 0.5, -h * 0.8], [tx, -h], [tx + w * 0.4, -h * 0.76], [x + w, 10]], grad(c, -h, 10, [[0, '#bff0ff'], [1, '#2c74ae']])); pol(c, [[tx, -h], [tx + w * 0.4, -h * 0.76], [x + w, 10], [x + w * 0.2, 10]], 'rgba(20,70,130,.5)'); pol(c, [[x - w * 0.6, 10], [tx - w * 0.3, -h * 0.78], [tx - w * 0.1, -h * 0.84], [x - w * 0.2, 10]], 'rgba(255,255,255,.5)'); orb(c, x, -h * 0.4, h * 0.7, '#7fe0ff', 0.25); } }) },
      ],
      ground: layer(1.25, (c) => { slab(c, '#b5e6f7', '#4a9ac6', '#0f3a6c', '#ffffff'); for (let i = 0; i < 30; i++) { let a = X0 + r() * WW, b = -14 + r() * 150; c.beginPath(); c.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 120; b += (r() - 0.4) * 20; c.lineTo(a, b); } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1 + r() * 1.6; c.stroke(); } for (let i = 0; i < 16; i++) { const x = X0 + r() * WW, y = r() * 120, w = 90 + r() * 150; c.fillStyle = 'rgba(255,255,255,.16)'; pol(c, [[x, y], [x + w, y - 6], [x + w * 0.8, y + 9], [x - 20, y + 12]], 'rgba(255,255,255,.16)'); } }, Y0, GH),
      rim: '#c8fff0', amb: '#0e2a66', k: 0.2, side: -1, dust: '#dff4ff', wind: -0.28, fog: '#2a6a9c', shadow: 0.32, mirror: 0.3,
      back: (c, t, _cam, v) => { // aurora: veli verticali che ondeggiano, solo quelli in vista
        c.imageSmoothingEnabled = false; for (const [col, y, s, ph] of [['#38ffb0', -390, 1, 0], ['#4ab0ff', -430, 0.8, 2], ['#c06aff', -450, 0.7, 4]] as const) for (let x = -760; x < 760; x += 30) { const q = Math.sin(x * 0.006 * s + t * 0.008 + ph) * 46 + Math.sin(x * 0.017 + t * 0.013 + ph) * 18, h = 170 + Math.sin(x * 0.011 + t * 0.017 + ph) * 60, a = 0.24 + 0.12 * Math.sin(x * 0.04 + t * 0.03 + ph); if (x > v[2] || x + 31 < v[0] || y + q > v[3] || y + q + h < v[1]) continue; c.globalAlpha = a; c.drawImage(velo[col], x, y + q, 31, h); } c.globalAlpha = 1; },
      front: (c, t, cam) => { c.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const x = cam + 720 - ((i * 199 + t * (1.6 + (i % 5) * 0.5)) % 1440), y = -560 + ((i * 89 + t * (1.4 + (i % 4) * 0.5)) % 700); c.globalAlpha = 0.45 + (i % 5) * 0.1; c.beginPath(); c.arc(x + Math.sin(t * 0.02 + i) * 14, y, 1.2 + (i % 4) * 0.8, 0, TAU); c.fill(); } c.globalAlpha = 1; },
    };
  },
  treno: () => {
    const r = rng(71);
    const mesa = (c: Ctx, y: number, col: string, lit: string, hmax: number) => { for (let x = X0; x < 1000;) { const w = 110 + r() * 200, h = 60 + r() * hmax; pol(c, [[x, 60], [x + w * 0.08, y - h * 0.6], [x + w * 0.14, y - h], [x + w * 0.84, y - h + 6], [x + w * 0.94, y - h * 0.5], [x + w, 60]], col); pol(c, [[x + w * 0.14, y - h], [x + w * 0.4, y - h + 2], [x + w * 0.34, y - h * 0.4], [x + w * 0.1, y - h * 0.3]], lit); c.fillStyle = rgba('#3a1030', 0.25); for (let k = 0.25; k < 1; k += 0.24) c.fillRect(x + w * 0.1, y - h * k, w * 0.82, 5); x += w * (0.8 + r() * 0.7); } };
    const loopA = layer(0.8, (c) => mesa(c, 0, '#a8483a', '#e07a4a', 260)), loopB = layer(0.9, (c) => mesa(c, 40, '#5c2238', '#8a3444', 130));
    const roll = (c: Ctx, cv: HTMLCanvasElement, off: number) => { const o = off % WW; c.drawImage(cv, X0 - o, Y0, WW, HH); c.drawImage(cv, X0 - o + WW - 1, Y0, WW, HH); };
    return {
      layers: [{ p: 0.04, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 60, [[0, '#2c1a52'], [0.4, '#a83a62'], [0.75, '#ff8a4a'], [1, '#ffd98a']])); orb(c, 300, -150, 420, '#fff0b0', 0.9); c.fillStyle = '#fff3cc'; c.beginPath(); c.arc(300, -150, 74, 0, TAU); c.fill(); for (let i = 0; i < 9; i++) cloud(c, r, X0 + r() * WW, -540 + r() * 280, 210 + r() * 200, '#8a305c', '#ffb87a', 0.55); }) }],
      ground: layer(1.25, (c) => {
        // tetto del vagone
        slab(c, '#8a7a86', '#544a5e', '#241c30', '#ffd9a0'); c.fillStyle = '#3a3046'; c.fillRect(X0, 46, WW, 10); c.fillStyle = '#ffce8a'; c.fillRect(X0, 44, WW, 2.4);
        c.fillStyle = grad(c, 56, 160, [[0, '#7c2436'], [1, '#3a1024']]); c.fillRect(X0, 56, WW, 120);
        for (let x = X0; x < 1000; x += 50) { c.fillStyle = 'rgba(20,12,30,.35)'; c.fillRect(x, -22, 3, 66); c.fillStyle = 'rgba(255,230,200,.2)'; c.fillRect(x + 3, -22, 1.6, 66); c.fillStyle = '#c9bcc4'; for (const y of [-14, 8, 34]) { c.beginPath(); c.arc(x + 9, y, 1.8, 0, TAU); c.fill(); } }
        for (let x = X0 + 30; x < 1000; x += 130) { c.fillStyle = '#ffdf9a'; c.fillRect(x, 78, 76, 50); c.fillStyle = 'rgba(120,40,40,.4)'; c.fillRect(x + 36, 78, 5, 50); c.strokeStyle = '#2a0c1c'; c.lineWidth = 5; c.strokeRect(x, 78, 76, 50); }
        for (const x of [-520, -60, 420]) { c.fillStyle = '#4a4054'; c.fillRect(x - 34, -46, 68, 24); c.fillStyle = '#8a7a8e'; c.fillRect(x - 40, -50, 80, 6); }
      }, Y0, GH),
      rim: '#ffc27a', amb: '#5a1a4a', k: 0.2, side: 1, dust: '#d8a884', wind: -1.5, fog: '#ff9a5a', shadow: 0.45, mirror: 0,
      back: (c, t) => { roll(c, loopA, t * 2.4); c.fillStyle = grad(c, -160, 20, [[0, 'rgba(255,170,100,0)'], [1, 'rgba(255,180,110,.6)']]); c.fillRect(X0, -160, WW, 190); roll(c, loopB, t * 7); for (let i = 0; i < 3; i++) { const x = 1000 - ((t * 26 + i * 760) % 2280); c.fillStyle = '#2a1428'; c.fillRect(x, -330, 13, 340); c.fillRect(x - 34, -312, 80, 9); } c.strokeStyle = 'rgba(42,20,40,.8)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X0, -306); c.lineTo(1000, -306); c.stroke(); },
      front: (c, t, cam) => { c.strokeStyle = 'rgba(255,232,200,.4)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 26; i++) { const x = cam + 800 - ((i * 263 + t * (26 + (i % 5) * 5)) % 1600), y = -470 + ((i * 137) % 610); c.moveTo(x, y); c.lineTo(x + 60 + (i % 4) * 30, y); } c.stroke(); },
    };
  },
  giungla: () => {
    const r = rng(97);
    return {
      layers: [
        { p: 0.06, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 40, [[0, '#0e3a3c'], [0.5, '#2c7a5a'], [1, '#c9e88a']])); orb(c, 100, -430, 460, '#f2ffb0', 0.75); for (let i = 0; i < 60; i++) blob(c, r, X0 + r() * WW, -120 - r() * 300, 60 + r() * 90, rgba(['#2c7a5a', '#3f9466', '#5aae6a'][i % 3], 0.4)); }) },
        { p: 0.2, cv: layer(0.75, (c) => { // piramide a gradoni
          for (let i = 0; i < 7; i++) { const w = 620 - i * 78, y = 10 - i * 50; c.fillStyle = grad(c, y - 50, y, [[0, '#8aa87c'], [1, '#4c7660']]); c.fillRect(-w / 2 - 60, y - 50, w, 52); c.fillStyle = '#b9cf98'; c.fillRect(-w / 2 - 60, y - 50, w, 5); } c.fillStyle = '#2c4c44'; c.fillRect(-96, -390, 72, 50); c.fillStyle = '#6a8f70'; c.fillRect(-150, -404, 180, 16); pol(c, [[-104, 10], [-84, -340], [-36, -340], [-16, 10]], '#9ab888'); c.strokeStyle = '#5a7e66'; c.lineWidth = 3; for (let y = 0; y > -336; y -= 13) { c.beginPath(); c.moveTo(-104 - y * 0.055, y); c.lineTo(-16 + y * 0.055, y); c.stroke(); } c.fillStyle = grad(c, -260, 10, [[0, 'rgba(170,220,130,0)'], [1, 'rgba(180,225,140,.65)']]); c.fillRect(X0, -260, WW, 280);
        }) },
        { p: 0.45, cv: layer(0.9, (c) => { for (let i = 0; i < 15; i++) { const x = X0 + i * 140 + r() * 60, w = 22 + r() * 26; if (Math.abs(x) < 170) continue; pol(c, [[x - w, 20], [x - w * 0.5, -200], [x - w * 0.6, -660], [x + w * 0.6, -660], [x + w * 0.5, -200], [x + w * 1.1, 20]], grad(c, -600, 0, [[0, '#123c34'], [1, '#1f5a42']])); } for (let i = 0; i < 90; i++) { const y = r() < 0.5 ? -660 + r() * 170 : -10 - r() * 60; blob(c, r, X0 + r() * WW, y, 40 + r() * 60, ['#164a38', '#1f6244', '#2c7a4a'][i % 3]); } }) },
        { p: 0.74, cv: layer(1, (c) => { // idolo di pietra e liane
          for (const x of [-560, 560]) { rock(c, r, x, 14, 190, 250, '#3a5a4c', '#6a8c68'); c.fillStyle = '#1c3630'; for (const q of [-34, 26]) pol(c, [[x + q - 16, -164], [x + q + 14, -170], [x + q + 12, -144], [x + q - 14, -140]], '#d9ff6a'); orb(c, x, -152, 90, '#c8ff5a', 0.4); pol(c, [[x - 46, -92], [x + 40, -98], [x + 34, -62], [x - 40, -58]], '#1c3630'); c.fillStyle = '#6a8c68'; for (let k = -34; k < 34; k += 17) c.fillRect(x + k, -94, 11, 13); }
          for (let i = 0; i < 26; i++) { const x = X0 + r() * WW, l = 120 + r() * 230; c.strokeStyle = i % 2 ? '#1f5236' : '#2f6e3c'; c.lineWidth = 3 + r() * 4; c.beginPath(); c.moveTo(x, -660); c.quadraticCurveTo(x + 30, -660 + l * 0.6, x + (r() - 0.5) * 50, -660 + l); c.stroke(); for (let k = 0.2; k < 1; k += 0.16) blob(c, r, x + 12, -660 + l * k, 9, '#3f8a44'); }
          for (let i = 0; i < 44; i++) { const x = X0 + r() * WW, s = 34 + r() * 50; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.42; c.strokeStyle = ['#2f7a3f', '#48983f', '#1f5c3a'][k % 3]; c.lineWidth = 8; c.beginPath(); c.moveTo(x, 4); c.quadraticCurveTo(x + Math.cos(a) * s * 0.6, 4 + Math.sin(a) * s, x + Math.cos(a) * s * 1.4, 4 + Math.sin(a) * s * 0.7); c.stroke(); } }
        }) },
      ],
      ground: layer(1.25, (c) => {
        slab(c, '#7f9a5c', '#46684a', '#14302c', '#e2f59a'); c.strokeStyle = 'rgba(16,44,36,.5)'; c.lineWidth = 3; for (const y of [0, 34, 84]) { c.beginPath(); c.moveTo(X0, y); c.lineTo(1000, y); c.stroke(); for (let x = X0 + r() * 80; x < 1000; x += 90 + r() * 70) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + x * 0.03, y + 40); c.stroke(); } } for (let i = 0; i < 150; i++) { const x = X0 + r() * WW, y = -18 + r() * 150; c.strokeStyle = ['#5f9a3f', '#86ba4a', '#2f6e3c'][i % 3]; c.lineWidth = 2.4; for (const q of [-5, 0, 5]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q * 0.4, y - 9, x + q, y - 13); c.stroke(); } }
        platforms(c, 'giungla', (x, y, w) => { c.fillStyle = grad(c, y, 0, [[0, '#56745a'], [1, '#2c4a40']]); c.fillRect(x + w * 0.38, y + 20, w * 0.24, -y - 40); c.strokeStyle = '#26423a'; c.lineWidth = 3; for (let k = y + 40; k < -26; k += 22) { c.beginPath(); c.moveTo(x + w * 0.38, k); c.lineTo(x + w * 0.62, k); c.stroke(); } pol(c, [[x, y], [x + w, y], [x + w - 12, y + 24], [x + 12, y + 24]], grad(c, y, y + 24, [[0, '#a5bd84'], [1, '#4a6a52']])); for (let k = 0; k < w; k += 16) { c.strokeStyle = k % 32 ? '#4f8a3c' : '#77b04a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + k, y + 2); c.quadraticCurveTo(x + k + 3, y + 16, x + k, y + 20 + r() * 20); c.stroke(); } c.fillStyle = '#d8ee9c'; c.fillRect(x, y - 1, w, 3); });
      }, Y0, GH),
      rim: '#eaffa0', amb: '#0c3a34', k: 0.2, side: -1, dust: '#a8b880', wind: -0.12, fog: '#6ab06a', shadow: 0.42, mirror: 0,
      back: (c, t) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = -420 + i * 210 + Math.sin(t * 0.006 + i) * 22, a = 0.09 + Math.sin(t * 0.012 + i * 2) * 0.04, g = c.createLinearGradient(x, -640, x - 160, 0); g.addColorStop(0, rgba('#f4ffb0', a * 1.7)); g.addColorStop(1, rgba('#f4ffb0', 0)); pol(c, [[x, -660], [x + 70, -660], [x - 90, 0], [x - 250, 0]], g); } c.globalCompositeOperation = 'source-over'; },
      front: (c, t, cam) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = cam - 660 + ((i * 187 + Math.sin(t * 0.013 + i) * 60 + 1320) % 1320), y = -330 + ((i * 61) % 380) + Math.sin(t * 0.02 + i * 1.7) * 30, a = 0.5 + Math.sin(t * 0.07 + i * 3) * 0.5; orb(c, x, y, 9, '#e6ff6a', a); } c.globalCompositeOperation = 'source-over'; },
    };
  },
  colosseo: () => {
    const r = rng(131);
    return {
      layers: [
        { p: 0.05, cv: layer(0.5, (c) => { all(c, grad(c, Y0, 0, [[0, '#3a3a86'], [0.4, '#c0607a'], [0.75, '#ffa35a'], [1, '#ffe2a0']])); orb(c, 0, -290, 440, '#fff0b8', 0.8); for (let i = 0; i < 10; i++) cloud(c, r, X0 + r() * WW, -580 + r() * 240, 190 + r() * 170, '#a84c72', '#ffd09a', 0.55); }) },
        { p: 0.24, cv: layer(0.9, (c) => { // arcate su tre piani, spezzate a destra
          const h0 = (x: number) => (x > 260 ? 420 - (x - 260) * 0.42 - (Math.floor(x / 40) % 2) * 16 : 430); pol(c, [[X0, 20], ...Array.from({ length: 52 }, (_, i): [number, number] => [X0 + i * 40, -h0(X0 + i * 40)]), [1040, 20]], grad(c, -430, 20, [[0, '#e0a068'], [1, '#9a5a54']]));
          for (let f = 0; f < 3; f++) { const y = -20 - f * 132; c.fillStyle = '#f4c284'; c.fillRect(X0, y - 126, WW, 7); for (let x = X0 + 20; x < 1000; x += 88) { if (y - 108 < -h0(x + 60) + 10) continue; c.fillStyle = grad(c, y - 100, y, [[0, '#5a2a48'], [1, '#8a4454']]); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 66); c.arc(x + 27, y - 66, 27, Math.PI, 0); c.lineTo(x + 54, y); c.closePath(); c.fill(); c.strokeStyle = '#f0bc80'; c.lineWidth = 4; c.beginPath(); c.arc(x + 27, y - 66, 29, Math.PI, 0); c.stroke(); c.fillStyle = '#c98a62'; c.fillRect(x + 62, y - 118, 16, 118); c.fillStyle = '#f4c88c'; c.fillRect(x + 62, y - 118, 5, 118); } }
          c.clearRect(700, -700, 0, 0); c.fillStyle = grad(c, -300, 20, [[0, 'rgba(255,190,120,0)'], [1, 'rgba(255,190,120,.5)']]); c.fillRect(X0, -300, WW, 320);
        }) },
        { p: 0.6, cv: layer(1, (c) => { c.fillStyle = grad(c, -160, 0, [[0, '#8a4a50'], [1, '#4c2440']]); c.fillRect(X0, -92, WW, 120); c.fillStyle = '#e8a870'; c.fillRect(X0, -96, WW, 7); c.fillStyle = '#c07a5a'; for (let x = X0; x < 1000; x += 64) c.fillRect(x, -88, 3, 90); for (const x of [-620, -250, 250, 620]) { c.fillStyle = '#4a2438'; c.fillRect(x - 5, -330, 10, 250); pol(c, [[x + 5, -322], [x + 96, -316], [x + 82, -262], [x + 96, -206], [x + 5, -196]], grad(c, -320, -200, [[0, '#7a3ad0'], [1, '#3f1c78']])); pol(c, [[x + 20, -284], [x + 27, -270], [x + 61, -270], [x + 68, -284], [x + 68, -266], [x + 58, -256], [x + 52, -232], [x + 36, -232], [x + 30, -256], [x + 20, -266]], '#ffd27a'); } }) },
      ],
      ground: layer(1.25, (c) => { slab(c, '#f0c088', '#c2865c', '#5c3040', '#fff0c0'); for (let i = 0; i < 420; i++) { c.fillStyle = rgba(i % 2 ? '#8a5444' : '#ffe6b0', 0.35); c.fillRect(X0 + r() * WW, -22 + r() * 170, 3 + r() * 16, 1.6); } for (let i = 0; i < 12; i++) rock(c, r, X0 + r() * WW, 70 + r() * 80, 40 + r() * 50, 16 + r() * 18, '#a8705a', '#f0c490'); }, Y0, GH),
      rim: '#ffe0a0', amb: '#5a2448', k: 0.13, side: 1, dust: '#f0c890', wind: -0.2, fog: '#ffb070', shadow: 0.45, mirror: 0,
      back: (c, t) => { // la folla: teste e braccia che ondeggiano
        for (let row = 0; row < 3; row++) for (let i = 0; i < 62; i++) { const x = -640 + i * 21 + (row % 2) * 10, j = Math.max(0, Math.sin(t * 0.13 + i * 0.35 + row)) * (3 + ((i * 7 + row) % 5)), y = -104 - row * 22 - j, h = (i * 13 + row * 7) % 5; c.fillStyle = ['#7a3a50', '#94505a', '#5c2c4c', '#a8604e', '#6a3a62'][h]; c.beginPath(); c.arc(x, y, 6.4, 0, TAU); c.fill(); c.fillRect(x - 8, y + 5, 16, 16); if ((i + row * 3) % 4 === 0) { c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 6, y + 8); c.lineTo(x - 10, y - 10 - j); c.moveTo(x + 6, y + 8); c.lineTo(x + 11, y - 9 - j); c.stroke(); } } },
      front: (c, t, cam) => { for (let i = 0; i < 20; i++) { const x = cam + 700 - ((i * 241 + t * 1.5) % 1400), y = -60 + ((i * 53) % 170); c.globalAlpha = 0.25; c.fillStyle = '#fff0c8'; c.beginPath(); c.arc(x, y + Math.sin(t * 0.03 + i) * 12, 2, 0, TAU); c.fill(); } c.globalAlpha = 1; },
    };
  },
  vuoto: () => {
    const r = rng(173);
    const isle = (c: Ctx, x: number, y: number, w: number, h: number) => { const n = 9, b: [number, number][] = []; for (let i = 0; i <= n; i++) { const k = i / n; b.push([x + w - w * k, y + 16 + Math.sin(k * Math.PI) * h * (0.6 + r() * 0.5)]); } pol(c, [[x, y], [x + w, y], ...b], grad(c, y, y + h, [[0, '#6a4a92'], [0.4, '#3a2360'], [1, '#160a30']])); for (let i = 1; i < n; i += 2) pol(c, [b[i], b[i + 1], [x + w * (1 - (i + 0.5) / n), y + 12]], 'rgba(160,120,220,.22)'); c.fillStyle = '#c9a5ff'; c.fillRect(x, y - 1, w, 4); };
    return {
      layers: [
        { p: 0.03, cv: layer(0.6, (c) => { all(c, grad(c, Y0, 160, [[0, '#07041a'], [0.5, '#22093e'], [1, '#5a0f56']])); for (let i = 0; i < 16; i++) cloud(c, r, X0 + r() * WW, Y0 + r() * 700, 200 + r() * 260, ['#4a1470', '#7a1a6a', '#16307a'][i % 3], ['#c040a0', '#4a7aff', '#ff70b0'][i % 3], 0.4); for (let i = 0; i < 460; i++) { c.fillStyle = `rgba(255,240,255,${0.25 + r() * 0.75})`; const s = r() * r() * 3.4; c.fillRect(X0 + r() * WW, Y0 + r() * HH, s, s); }
          // pianeta spezzato
          c.save(); c.beginPath(); c.arc(330, -390, 130, 0, TAU); c.fillStyle = grad(c, -520, -260, [[0, '#ff9ad0'], [0.5, '#8a3aa8'], [1, '#1c0a3a']]); c.fill(); c.clip(); for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(255,190,230,.16)'; c.lineWidth = 8 + r() * 10; c.beginPath(); c.moveTo(180, -510 + i * 30); c.quadraticCurveTo(330, -480 + i * 30, 480, -516 + i * 30); c.stroke(); } c.restore(); c.strokeStyle = '#ffd9f0'; c.lineWidth = 3; c.beginPath(); c.moveTo(356, -516); c.lineTo(336, -460); c.lineTo(366, -410); c.lineTo(340, -350); c.lineTo(352, -262); c.stroke(); orb(c, 350, -390, 220, '#ff70c0', 0.35); }) },
        { p: 0.2, cv: layer(0.8, (c) => { for (let i = 0; i < 11; i++) isle(c, X0 + i * 190 + r() * 60, -80 - r() * 360, 50 + r() * 110, 30 + r() * 60); }) },
        { p: 0.5, cv: layer(1, (c) => { for (const [x, h] of [[-690, 300], [-520, 180], [540, 250], [700, 330]]) { c.fillStyle = grad(c, -h, 0, [[0, '#8a66b8'], [1, '#2a1650']]); c.fillRect(x - 22, -h, 44, h); c.fillStyle = '#b98fe8'; c.fillRect(x - 22, -h, 8, h); c.fillStyle = '#6a4a9a'; c.fillRect(x - 34, -h - 14, 68, 16); pol(c, [[x - 22, -h - 14], [x - 6, -h - 40], [x + 8, -h - 20], [x + 22, -h - 14]], '#6a4a9a'); c.fillStyle = '#ff70c0'; for (let k = 30; k < h - 20; k += 44) pol(c, [[x, -k - 12], [x + 7, -k], [x, -k + 12], [x - 7, -k]], '#ff70c0'); orb(c, x, -h * 0.5, 120, '#e0359d', 0.25); } }) },
      ],
      ground: layer(1.25, (c) => {
        isle(c, -760, -26, 1520, 260); slab(c, '#7a5aa8', '#3c2468', '#12072a', '#e0c0ff'); c.strokeStyle = 'rgba(20,6,44,.6)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { let a = X0 + r() * WW, b = -16 + r() * 140; c.beginPath(); c.moveTo(a, b); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 120; b += (r() - 0.4) * 26; c.lineTo(a, b); } c.stroke(); }
        // rune incise
        c.strokeStyle = '#ff70c0'; c.lineWidth = 3; for (let x = -600; x <= 600; x += 150) { orb(c, x, 22, 60, '#ff50b0', 0.35); c.save(); c.translate(x, 22); c.scale(1, 0.34); c.beginPath(); for (let k = 0; k < 4; k++) { const a = r() * TAU, b = r() * TAU; c.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); c.lineTo(Math.cos(b) * 30, Math.sin(b) * 30); } c.stroke(); c.restore(); }
        platforms(c, 'vuoto', (x, y, w) => { isle(c, x, y, w, 66); orb(c, x + w / 2, y + 40, 90, '#e0359d', 0.3); });
      }, Y0, GH),
      rim: '#ff9ade', amb: '#1e0a50', k: 0.26, side: -1, dust: '#a58ad8', wind: 0.12, fog: '#4a1466', shadow: 0.5, mirror: 0.12,
      front: (c, t, cam) => { for (let i = 0; i < 22; i++) { const x = cam - 660 + ((i * 197) % 1320), y = 120 - ((i * 71 + t * (0.5 + (i % 4) * 0.25)) % 640), s = 3 + (i % 5) * 1.8; c.save(); c.translate(x, y); c.rotate(t * 0.01 + i); c.fillStyle = i % 3 ? '#8a66c0' : '#ff8ad0'; pol(c, [[-s, 0], [-s * 0.2, -s], [s, -s * 0.3], [s * 0.5, s * 0.8]]); c.globalAlpha = 0.7; c.fill(); c.restore(); } c.globalAlpha = 1; },
    };
  },
};
const cache = new Map<string, Scene>();
/** zona 1: quella oltre la parete */
export function sceneOf(id: ArenaId, zona: 0 | 1 = 0): Scene {
  const k = id + zona; let s = cache.get(k);
  if (!s) { if (cache.size > 3) cache.clear(); s = (zona ? MAKE2 : MAKE)[id](); cache.set(k, s); }
  return s;
}
/**
 * Animazioni dello sfondo, portate sulla griglia. Un quadro nuovo è pesante: si dipinge a strisce, una per fotogramma,
 * su una tela nascosta, e quando è intero prende il posto del vecchio. Così nessun fotogramma si ferma.
 */
type Dipinto = (c: Ctx, t: number, cam: number, vista: number[]) => void;
const STRISCE = 6, BORDO = 18;
class Vivo { cv: HTMLCanvasElement; c: Ctx; b: HTMLCanvasElement; bc: Ctx; n = -99; ox = 0; oy = 0; k = STRISCE; t = 0; cam = 0; nx = 0; ny = 0; di: unknown = null; constructor() { [this.cv, this.c] = tela(4, 4, true); [this.b, this.bc] = tela(4, 4, true); } }
const vb = new Vivo(), vf = new Vivo();
function striscia(v: Vivo, y: number, a: number, paint: Dipinto) {
  const c = v.bc, w = v.b.width; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, y, w, a); c.clip(); c.clearRect(0, y, w, a); c.setTransform(1 / U, 0, 0, 1 / U, -v.nx, -v.ny); paint(c, v.t, v.cam, [v.nx * U, (v.ny + y) * U, (v.nx + w) * U, (v.ny + y + a) * U]); c.restore();
  const im = c.getImageData(0, y, w, a), d = im.data, x0 = v.nx & 3; let i = 3;
  for (let r = 0; r < a; r++) { const q = ((r + y + v.ny) & 3) << 2; for (let x = 0; x < w; x++, i += 4) { const g = d[i]; if (g) d[i] = g > 150 || g > 210 * BAYER[q | ((x + x0) & 3)] ? 255 : 0; } }
  c.putImageData(im, 0, y);
}
function vivo(v: Vivo, di: unknown, w0: number, h: number, t: number, cam: number, x: number, y0: number, paint: Dipinto) {
  const w = w0 + BORDO * 2, x0 = x - BORDO, nuovo = v.di !== di || Math.abs(v.b.width - w) > 24 || Math.abs(v.b.height - h) > 24 || Math.abs(x0 - v.ox) > 90;
  if (nuovo) v.k = STRISCE;
  if (v.k >= STRISCE && (nuovo || Math.floor(t / 7) !== v.n)) { v.n = Math.floor(t / 7); v.di = di; v.t = t; v.cam = cam; v.nx = x0; v.ny = y0; v.k = 0; if (v.b.width !== w || v.b.height !== h) { v.b.width = w; v.b.height = h; } }
  if (v.k >= STRISCE) return; const a = Math.ceil(v.b.height / STRISCE);
  do { const y = v.k * a; if (y < v.b.height) striscia(v, y, Math.min(a, v.b.height - y), paint); v.k++; } while (nuovo && v.k < STRISCE);
  if (v.k >= STRISCE) { [v.cv, v.b] = [v.b, v.cv]; [v.c, v.bc] = [v.bc, v.c]; v.ox = v.nx; v.oy = v.ny; }
}
/** Sfondo. Il contesto è in pixel di gioco, con (px, py) = angolo in alto a sinistra della vista. */
export function drawBack(c: Ctx, s: Scene, px: number, py: number, w: number, h: number, t: number) {
  const camX = (px + w / 2) * U, up = (py + h) * U - 90;
  s.layers.forEach((l, i) => {
    c.drawImage(l.cv, Math.round((X0 + camX * (1 - l.p)) / U) - px, Math.round((Y0 + up * (1 - l.p) * 0.55) / U) - py);
    if (i === s.layers.length - 1 - (s.layers.length > 2 ? 1 : 0) && s.back) {
      const ox = Math.round(px - (camX * 0.5) / U), oy = Math.round(py - (up * 0.2) / U); vivo(vb, s, w, h, t, camX, ox, oy, s.back); c.drawImage(vb.cv, vb.ox - ox, vb.oy - oy);
    }
  });
}
export const drawGround = (c: Ctx, s: Scene, px: number, py: number) => c.drawImage(s.ground, Math.round(X0 / U) - px, Math.round(Y0 / U) - py);
export function drawFront(c: Ctx, s: Scene, px: number, py: number, w: number, h: number, t: number) {
  if (!s.front) return; vivo(vf, s, w, h, t, (px + w / 2) * U, px, py, s.front); c.drawImage(vf.cv, vf.ox - px, vf.oy - py);
}
/** miniatura per la scelta dell'arena */
export function thumb(id: ArenaId, w: number, h: number): HTMLCanvasElement {
  const [cv, c] = tela(w, h), s = MAKE[id](), px = -Math.round(w / 2), py = 34 - h; vb.n = vf.n = -99;
  drawBack(c, s, px, py, w, h, 200); drawGround(c, s, px, py); vb.n = vf.n = -99; drawFront(c, s, px, py, w, h, 200); vb.n = vf.n = -99; return cv;
}
