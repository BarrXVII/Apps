// Quello che sta fermo attorno alla battaglia: palme, cespugli, scogli, casse, staccionata, ponti.
import * as THREE from 'three';
import { Fig, box, caps, cil, doppia, giro, lama, pelle, sasso, sfera, toro, tubo } from './figure';

const TR = '#b98a5c', TR_S = '#8a6040', LEGNO = '#a5683a', LEGNO_S = '#6d4028', CORDA = '#d9b77a';
const nuovo = () => new Fig().osso('anca', 0, 0, 0);

/** fronda di palma: nervatura che ricade, foglioline ai lati, un po' piegata a V */
const fronda = (L: number, cade: number) => doppia(pelle(7, 2, (u, v) => { const a = (v - 0.5) * 2, w = 0.36 * Math.sin(Math.min(1, u * 1.12 + 0.08) * 3.0) * (1 - 0.16 * Math.abs(Math.sin(u * 22))); return [a * w, 0.42 * Math.sin(u * 2.1) - cade * u * u - Math.abs(a) * w * 0.55, u * L]; }), 0.012);

export function palma(foglie: string[], seme: number) {
  const f = nuovo(), px = (t: number) => 0.55 * t * t * (seme % 2 ? 1 : -1), H = 2.5;
  // tronco ad anelli, ognuno un po' svasato
  for (let i = 0; i < 8; i++) { const t = i / 8; f.p('anca', cil(0.2 - t * 0.07, 0.155 - t * 0.055, H / 8 + 0.05, 7), i % 2 ? TR : TR_S, { x: px(t + 0.06), y: t * H + H / 16, rz: -px(1) * t * 0.7, mat: 'legno' }); }
  const cx = px(1), n = 9;
  for (let i = 0; i < n; i++) f.p('anca', fronda(1.55 + (i % 3) * 0.2, 0.75 + (i % 2) * 0.35), foglie[i % foglie.length], { x: cx, y: H - 0.02, ry: (i / n) * 6.283 + seme, mat: 'foglia' });
  for (let i = 0; i < 4; i++) f.p('anca', fronda(1.0, 0.1), foglie[(i + 1) % foglie.length], { x: cx, y: H + 0.02, ry: i * 1.57 + 0.5 + seme, rx: -0.55, mat: 'foglia' });
  for (let i = 0; i < 3; i++) f.p('anca', sfera(0.14, 6), '#6b4330', { x: cx + Math.cos(i * 2.1) * 0.17, y: H - 0.16, z: Math.sin(i * 2.1) * 0.17, mat: 'pelo' });
  return f.geometria();
}
export function cespuglio(c: string[]) {
  const f = nuovo();
  for (const [x, y, z, r, k] of [[0, 0.32, 0, 0.5, 0], [0.45, 0.22, 0.1, 0.36, 1], [-0.42, 0.24, 0.05, 0.38, 2], [0.1, 0.24, 0.38, 0.36, 1], [-0.1, 0.58, -0.1, 0.34, 2]]) f.p('anca', new THREE.IcosahedronGeometry(r, 1), c[k], { x, y, z, sy: 0.85, mat: 'foglia' });
  for (let i = 0; i < 9; i++) f.p('anca', lama([[0, 0], [0.12, 0.2], [0, 0.42], [-0.12, 0.2]], 0.02, 0), c[i % 3], { x: Math.cos(i * 0.7) * 0.42, y: 0.32, z: Math.sin(i * 0.7) * 0.42, ry: 1.57 - i * 0.7, rx: 0.8, mat: 'foglia' });
  return f.geometria();
}
export function scoglio(seme: number, c = '#a9a3ab') { return nuovo().p('anca', sasso(0.5, seme, 1), c, { mat: 'pietra', y: 0.08 }).p('anca', sasso(0.27, seme + 3, 1), '#c0b6b4', { x: 0.4, y: 0.0, z: 0.16, mat: 'pietra' }).geometria(); }
export function ciuffo(c: string, c2: string) {
  const f = nuovo();
  for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.34 + (i % 3) * 0.11; f.p('anca', pelle(3, 1, (u, v) => [(v - 0.5) * 0.1 * (1 - u), u * h, u * u * 0.2]), i % 2 ? c : c2, { x: Math.sin(a) * 0.07, z: Math.cos(a) * 0.07, ry: a, netto: true }).p('anca', pelle(3, 1, (u, v) => [-(v - 0.5) * 0.1 * (1 - u), u * h, u * u * 0.2]), i % 2 ? c : c2, { x: Math.sin(a) * 0.07, z: Math.cos(a) * 0.07, ry: a, netto: true }); }
  return f.geometria();
}
export function fiore(c: string) {
  const f = nuovo().p('anca', cil(0.015, 0.02, 0.28, 5), '#5d9a45', { y: 0.14 });
  for (let i = 0; i < 6; i++) f.p('anca', sfera(0.075, 7), c, { x: Math.cos(i * 1.047) * 0.09, y: 0.29, z: Math.sin(i * 1.047) * 0.09, sy: 0.4 });
  return f.p('anca', sfera(0.055, 7), '#ffcf3a', { y: 0.32 }, 0.2).geometria();
}
export function stella() { const p: number[][] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, r = i % 2 ? 0.1 : 0.27; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return nuovo().p('anca', lama(p, 0.03, 0.04), '#ff7a4a', { y: 0.05, rx: -1.571, mat: 'pietra' }).geometria(); }
export function conchiglia() { return nuovo().p('anca', pelle(12, 5, (u, v) => { const a = (u - 0.5) * 2.6; return [Math.sin(a) * v * 0.26, 0.03 + Math.sin(v * 2.6) * 0.09 + Math.cos(u * 60) * 0.012 * v, -Math.cos(a) * v * 0.26 + 0.12]; }), '#ffd9c4', {}).geometria(); }
/** roba persa dalle navi: casse, barili, un forziere */
export function carico(t: number) {
  const f = nuovo();
  if (t === 0) { f.p('anca', box(0.8, 0.72, 0.8, 0.05), '#b87a43', { y: 0.33, ry: 0.3, mat: 'legno' }); for (const s of [-1, 1]) f.p('anca', box(0.88, 0.12, 0.88, 0.03), LEGNO_S, { y: 0.33 + s * 0.31, ry: 0.3, mat: 'legno' }); f.p('anca', giro([[0, 0], [0.24, 0], [0.31, 0.27], [0.31, 0.42], [0.24, 0.7], [0, 0.7]], 14), LEGNO, { x: 0.85, y: 0, z: 0.25, mat: 'legno' }).p('anca', toro(0.29, 0.035, 14), '#59627e', { x: 0.85, y: 0.18, z: 0.25, rx: 1.571 }).p('anca', toro(0.29, 0.035, 14), '#59627e', { x: 0.85, y: 0.52, z: 0.25, rx: 1.571 }); }
  if (t === 1) { f.p('anca', box(0.95, 0.42, 0.6, 0.05), LEGNO, { y: 0.24, mat: 'legno' }).p('anca', new THREE.CylinderGeometry(0.3, 0.3, 0.93, 14, 1, false, 0, Math.PI), LEGNO_S, { y: 0.52, z: -0.2, rz: 1.571, ry: 0, rx: -0.75, mat: 'legno' }); for (const x of [-0.36, 0.36]) f.p('anca', box(0.1, 0.46, 0.65, 0.02), '#ffbf3c', { x, y: 0.24, mat: 'oro' }); for (let i = 0; i < 12; i++) f.p('anca', cil(0.09, 0.09, 0.03, 9), '#ffd24a', { x: (i % 4) * 0.2 - 0.3, y: 0.48 + (i % 3) * 0.03, z: 0.05 + Math.floor(i / 4) * 0.1, rx: 0.4 * Math.sin(i * 3), rz: 0.4 * Math.cos(i * 5), mat: 'oro' }); for (const [x, z] of [[0.7, 0.4], [-0.6, 0.55], [0.3, 0.62]]) f.p('anca', cil(0.09, 0.09, 0.03, 9), '#ffd24a', { x, y: 0.03, z, mat: 'oro' }); }
  if (t === 2) { f.p('anca', caps(0.14, 1.5, 9), TR, { y: 0.13, rz: 1.571, ry: 0.2, mat: 'legno' }).p('anca', caps(0.08, 0.5, 7), TR_S, { x: 0.45, y: 0.32, z: 0, rz: -0.7, mat: 'legno' }).p('anca', caps(0.06, 0.35, 7), TR_S, { x: -0.4, y: 0.25, z: 0.12, rx: 0.8, mat: 'legno' }); }
  return f.geometria();
}
export const palo = () => nuovo().p('anca', cil(0.13, 0.16, 0.95, 7), LEGNO, { y: 0.35, mat: 'legno' }).p('anca', cil(0.09, 0.14, 0.08, 7), '#d69a5c', { y: 0.86, mat: 'legno' }).p('anca', toro(0.16, 0.04, 8), CORDA, { y: 0.62, rx: 1.571, mat: 'corda' }).p('anca', toro(0.155, 0.035, 8), CORDA, { y: 0.55, rx: 1.571, mat: 'corda' }).geometria();
/** corda lasca fra due pali, lunga L lungo z */
export const cordaLasca = (L: number, giu = 0.2, y = 0.6, r = 0.045) => nuovo().p('anca', tubo(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [0, y - Math.sin(t * Math.PI) * giu, (t - 0.5) * L]; }), r, 10, 6), CORDA, { mat: 'corda' }).geometria();
export const palone = (s: number) => nuovo().p('anca', cil(0.2 * s, 0.25 * s, 1.9, 11), LEGNO, { y: 0.0, mat: 'legno' }).p('anca', cil(0.13 * s, 0.21 * s, 0.12, 11), '#d69a5c', { y: 1.0, mat: 'legno' }).p('anca', toro(0.23 * s, 0.05, 14), CORDA, { y: 0.72, rx: 1.571, mat: 'corda' }).p('anca', toro(0.225 * s, 0.045, 14), CORDA, { y: 0.63, rx: 1.571, mat: 'corda' }).geometria();
export const asse = (L: number) => nuovo().p('anca', box(L, 0.15, 0.345, 0.05), '#ffffff', { mat: 'legno', netto: true }).geometria();

/** abete carico di neve, per il Picco Brina */
export function pino(foglie: string[], seme: number) {
  const f = nuovo(); f.p('anca', cil(0.12, 0.2, 0.9, 7), TR_S, { y: 0.35, mat: 'legno' });
  for (let i = 0; i < 4; i++) { const r = 1.05 - i * 0.22, y = 0.95 + i * 0.58, n = 9; f.p('anca', new THREE.ConeGeometry(r, 0.95, n), foglie[(i + seme) % foglie.length], { y, ry: i * 0.7 + seme, mat: 'foglia' }); for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + i * 0.7 + seme; f.p('anca', sfera(0.17 - i * 0.02, 7), '#f6fbff', { x: Math.sin(a) * r * 0.86, y: y - 0.36, z: Math.cos(a) * r * 0.86, sy: 0.6 }); } f.p('anca', new THREE.ConeGeometry(r * 0.66, 0.5, n), '#f6fbff', { y: y + 0.27, ry: i * 0.7 + seme }); }
  return f.geometria();
}
/** mucchietto di neve e lastra di ghiaccio */
export const mucchio = () => nuovo().p('anca', sfera(0.4, 12), '#f8fcff', { sy: 0.42 }).p('anca', sfera(0.26, 10), '#e6f1fb', { x: 0.34, z: 0.1, sy: 0.45 }).p('anca', sfera(0.2, 9), '#ffffff', { x: -0.28, z: 0.16, sy: 0.5 }).geometria();
export const lastra = (seme: number) => nuovo().p('anca', sasso(0.85, seme, 1), '#dff3fb', { sy: 0.16, piatto: true }).p('anca', sasso(0.7, seme, 1), '#ffffff', { y: 0.07, sy: 0.13 }).geometria();
/** lanterna su un paletto: la luce è dipinta, non costa niente */
export const lanterna = () => nuovo().p('anca', cil(0.06, 0.09, 1.7, 7), LEGNO, { y: 0.8, mat: 'legno' }).p('anca', box(0.42, 0.07, 0.07, 0.02), LEGNO, { x: 0.14, y: 1.6, mat: 'legno' }).p('anca', box(0.24, 0.3, 0.24, 0.05), '#ffd36a', { x: 0.3, y: 1.34 }, 1).p('anca', new THREE.ConeGeometry(0.22, 0.16, 6), '#3a2c3c', { x: 0.3, y: 1.55, mat: 'metallo' }).p('anca', box(0.28, 0.05, 0.28, 0.02), '#3a2c3c', { x: 0.3, y: 1.17, mat: 'metallo' }).geometria();
/** funghi che brillano di notte */
export const lucciolo = (c: string) => { const f = nuovo(); for (const [x, z, s] of [[0, 0, 1], [0.2, 0.08, 0.65], [-0.15, 0.13, 0.55]]) f.p('anca', cil(0.035 * s, 0.05 * s, 0.26 * s, 6), '#efe6ff', { x, y: 0.12 * s, z }, 0.3).p('anca', new THREE.SphereGeometry(0.15 * s, 10, 5, 0, 6.3, 0, 1.5), c, { x, y: 0.22 * s, z, sy: 0.85 }, 0.85); return f.geometria(); };
/** corallo a rami */
export const corallo = (c: string, seme: number) => { const f = nuovo(); for (let i = 0; i < 6; i++) { const a = i * 1.05 + seme, h = 0.45 + ((i * 7 + seme) % 4) * 0.13, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3; f.p('anca', tubo([[x * 0.2, -0.05, z * 0.2], [x * 0.6, h * 0.5, z * 0.6], [x, h, z]], 0.06, 7, 6), c, { mat: 'pietra' }).p('anca', sfera(0.085, 7), '#ffe9dc', { x, y: h, z }); } return f.geometria(); };
