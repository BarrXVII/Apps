/** I tre locali dell'arcade: muri, luci e arredo. Stesse misure della casa, due porte da cui entra la gente. */
import * as T from 'three';
import { R, mondo, strato, CASA, FORI, IO, TUTTO } from './fisica';
import { H, LX, LZ, alone, mobili, DEF, type Casa, type Def, type Mat, type Parte } from './casa';
import { caso, quadro } from './tex';
import { insegna } from './insegne';
import type { Posto } from './mondo';
import { selciato } from './poli';
import { cono, pulviscolo } from './atmosfera';

const P = (s: [number, number, number], p: [number, number, number], m: Mat, tondo = false, r?: [number, number, number]): Parte => ({ s, p, m, tondo, r });
const quattro = (x: number, z: number, h: number, m: Mat, l: number): Parte[] => [[x, z], [-x, z], [x, -z], [-x, -z]].map(([a, b]) => P([l, h, l], [a, h / 2, b], m));
/** Bottiglie in fila su uno scaffale, una diversa dall'altra. */
const fila = (y: number, w: number, z: number): Parte[] => { const l: Parte[] = []; const n = Math.floor(w / 0.15); for (let i = 0; i < n; i++) { const h = 0.17 + ((i * 7) % 5) * 0.022, x = -w / 2 + (i + 0.5) * (w / n), m = (['bottiglia', 'bverde', 'oro', 'bottiglia', 'bverde', 'rossovivo'] as Mat[])[(i * 5 + Math.round(y * 9)) % 6]; l.push(P([0.045, h, 0.05], [x, y + h / 2, z], m, true)); } return l; };

const bancone: Def = { nome: 'bancone', massa: 58, rompi: 8, euro: 480, parti: [P([1.5, 1, 0.5], [0, 0.52, 0], 'boiserie'), P([1.54, 0.08, 0.68], [0, 1.06, 0.04], 'legno'), P([1.5, 0.06, 0.08], [0, 0.22, 0.32], 'oro')] };
const spina: Def = { nome: 'spina', massa: 6, rompi: 6, euro: 220, parti: [P([0.12, 0.34, 0.12], [0, 0.17, 0], 'oro', true), P([0.44, 0.1, 0.12], [0, 0.38, 0], 'oro'), ...[-0.15, 0, 0.15].flatMap((x, i) => [P([0.03, 0.17, 0.04], [x, 0.5, 0.05], (['rossovivo', 'nero', 'panna'] as Mat[])[i]), P([0.025, 0.09, 0.03], [x, 0.3, 0.09], 'metallo')])] };
const bottigliera: Def = { nome: 'bottigliera', massa: 46, rompi: 7, euro: 640, parti: [P([1.6, 0.9, 0.42], [0, 0.45, 0], 'scuro'), P([1.6, 1.4, 0.04], [0, 1.6, -0.17], 'specchio'), P([0.06, 1.4, 0.32], [0.79, 1.6, -0.04], 'scuro'), P([0.06, 1.4, 0.32], [-0.79, 1.6, -0.04], 'scuro'), P([1.64, 0.1, 0.4], [0, 2.32, 0], 'legno'), ...[0.91, 1.38, 1.85].flatMap((y) => [P([1.52, 0.04, 0.28], [0, y, -0.03], 'legno'), ...fila(y + 0.02, 1.4, -0.02)])] };
const alto: Def = { nome: 'sgabello', massa: 7, rompi: 7, euro: 70, parti: [P([0.21, 0.09, 0.2], [0, 0.76, 0], 'rosso', true), P([0.035, 0.7, 0.035], [0, 0.37, 0], 'metallo', true), P([0.2, 0.03, 0.22], [0, 0.015, 0], 'metallo', true), P([0.13, 0.025, 0.13], [0, 0.28, 0], 'oro', true)] };
const tondo: Def = { nome: 'tavolo tondo', massa: 19, rompi: 6, euro: 170, parti: [P([0.55, 0.06, 0.56], [0, 0.76, 0], 'legno', true), P([0.06, 0.7, 0.08], [0, 0.38, 0], 'scuro', true), P([0.7, 0.05, 0.1], [0, 0.03, 0], 'scuro'), P([0.1, 0.05, 0.7], [0, 0.03, 0], 'scuro')] };
const boccale: Def = { nome: 'boccale', massa: 0.9, rompi: 4.5, euro: 6, parti: [P([0.05, 0.12, 0.045], [0, 0.06, 0], 'birra', true), P([0.052, 0.03, 0.052], [0, 0.135, 0], 'bianco', true), P([0.02, 0.08, 0.02], [0.065, 0.07, 0], 'birra')] };
const biliardo: Def = { nome: 'biliardo', massa: 120, rompi: 9.5, euro: 1600, parti: [P([2.3, 0.16, 1.2], [0, 0.76, 0], 'scuro'), P([2.16, 0.02, 1.06], [0, 0.85, 0], 'feltro'), ...[-1, 1].flatMap((v) => [P([2.4, 0.1, 0.12], [0, 0.88, v * 0.58], 'legno'), P([0.12, 0.1, 1.1], [v * 1.14, 0.88, 0], 'legno')]), ...quattro(0.98, 0.44, 0.7, 'scuro', 0.15), ...[[0.3, 0.1], [0.42, -0.05], [-0.5, 0.2], [0.55, 0.14], [-0.2, -0.25]].map(([x, z], i) => P([0.03, 0.06, 0.035], [x, 0.885, z], (['rossovivo', 'oro', 'bianco', 'blu', 'nero'] as Mat[])[i], true))] };
const jukebox: Def = { nome: 'jukebox', massa: 48, rompi: 7.5, euro: 1200, luce: { y: 1, col: 0xff4a7a, i: 9 }, parti: [P([0.86, 1.25, 0.5], [0, 0.63, 0], 'legno'), P([0.7, 0.24, 0.46], [0, 1.36, 0], 'legno'), P([0.6, 0.46, 0.03], [0, 1.05, 0.26], 'schermo'), P([0.07, 1.1, 0.04], [0.38, 0.65, 0.26], 'neon'), P([0.07, 1.1, 0.04], [-0.38, 0.65, 0.26], 'neon'), P([0.62, 0.07, 0.04], [0, 1.36, 0.25], 'neon'), P([0.56, 0.4, 0.03], [0, 0.42, 0.26], 'oro')] };
const barile: Def = { nome: 'barile', massa: 26, rompi: 7.5, euro: 90, parti: [P([0.6, 0.42, 0.72], [0, 0.21, 0], 'chiaro', true), P([0.72, 0.42, 0.6], [0, 0.63, 0], 'chiaro', true), P([0.73, 0.05, 0.73], [0, 0.42, 0], 'metallo', true), P([0.65, 0.05, 0.63], [0, 0.08, 0], 'metallo', true)] };
const imbandito: Def = { nome: 'tavolo', massa: 21, rompi: 6, euro: 210, parti: [P([1.2, 0.05, 1], [0, 0.77, 0], 'tovaglia'), P([1.22, 0.24, 0.02], [0, 0.66, 0.5], 'tovaglia'), P([1.22, 0.24, 0.02], [0, 0.66, -0.5], 'tovaglia'), P([0.02, 0.24, 1], [0.61, 0.66, 0], 'tovaglia'), P([0.02, 0.24, 1], [-0.61, 0.66, 0], 'tovaglia'), ...quattro(0.5, 0.4, 0.74, 'scuro', 0.07)] };
const piatto: Def = { nome: 'piatto', massa: 0.8, rompi: 4.2, euro: 12, parti: [P([0.26, 0.025, 0.18], [0, 0.013, 0], 'bianco', true), P([0.1, 0.035, 0.16], [0, 0.04, 0], 'sugo', true)] };
const pizza: Def = { nome: 'piatto', massa: 0.9, rompi: 4.2, euro: 15, parti: [P([0.34, 0.02, 0.32], [0, 0.01, 0], 'bianco', true), P([0.3, 0.03, 0.3], [0, 0.033, 0], 'crosta', true), P([0.25, 0.012, 0.25], [0, 0.05, 0], 'sugo', true), ...[[0.05, 0.04], [-0.06, 0.03], [0, -0.07]].map(([x, z]) => P([0.045, 0.012, 0.05], [x, 0.061, z], 'oro'))] };
const acquario: Def = { nome: 'acquario', massa: 52, rompi: 6, euro: 900, luce: { y: 1.3, col: 0x3aa8ff, i: 6 }, parti: [P([1.5, 0.75, 0.5], [0, 0.38, 0], 'scuro'), P([1.44, 0.62, 0.42], [0, 1.08, 0], 'acqua'), P([1.52, 0.07, 0.5], [0, 1.42, 0], 'nero'), ...[[0.4, 1.1], [-0.2, 1.22], [-0.45, 0.98], [0.1, 0.95]].map(([x, y], i) => P([0.13, 0.06, 0.02], [x, y, 0.215], i % 2 ? 'oro' : 'arancio')), ...[-0.5, 0.25, 0.55].map((x) => P([0.03, 0.34, 0.02], [x, 0.96, 0.214], 'verdefoglia', false, [0, 0, x * 0.4]))] };
const fornelli: Def = { nome: 'fornelli', massa: 70, rompi: 9.5, euro: 1500, parti: [P([1.3, 0.88, 0.62], [0, 0.44, 0], 'metallo'), P([1.3, 0.05, 0.64], [0, 0.91, 0], 'nero'), P([0.9, 0.4, 0.03], [0, 0.42, 0.32], 'nero'), P([0.8, 0.04, 0.04], [0, 0.68, 0.35], 'bianco'), P([0.17, 0.22, 0.17], [-0.32, 1.04, 0], 'metallo', true), P([0.12, 0.06, 0.12], [0.3, 0.97, 0.05], 'brace', true)] };
const pentola: Def = { nome: 'pentola', massa: 3.4, rompi: 99, euro: 40, parti: [P([0.32, 0.2, 0.3], [0, 0.1, 0], 'metallo', true), P([0.33, 0.02, 0.33], [0, 0.21, 0], 'metallo', true), P([0.42, 0.03, 0.04], [0, 0.16, 0], 'nero')] };
const pianta: Def = { nome: 'pianta', massa: 9, rompi: 6, euro: 55, parti: [P([0.4, 0.36, 0.28], [0, 0.18, 0], 'crosta', true), P([0.04, 0.5, 0.05], [0, 0.6, 0], 'scuro', true), ...[0, 1, 2, 3, 4, 5, 6].map((i): Parte => P([0.12, 0.62, 0.03], [Math.sin(i * 0.9) * 0.17, 0.95 + (i % 3) * 0.1, Math.cos(i * 0.9) * 0.17], 'verdefoglia', false, [Math.cos(i * 0.9) * 0.6, 0, -Math.sin(i * 0.9) * 0.6]))] };
const poltroncine: Def = { nome: 'poltroncine', massa: 24, rompi: 7, euro: 260, parti: [...[-0.33, 0.33].flatMap((x) => [P([0.54, 0.13, 0.5], [x, 0.44, 0], 'velluto'), P([0.54, 0.62, 0.12], [x, 0.76, -0.26], 'velluto', false, [-0.14, 0, 0])]), ...[-0.66, 0, 0.66].map((x) => P([0.08, 0.62, 0.52], [x, 0.31, -0.02], 'nero'))] };
const popcorn: Def = { nome: 'carretto', massa: 34, rompi: 6.5, euro: 700, luce: { y: 1.5, col: 0xffc860, i: 10 }, parti: [P([0.9, 0.55, 0.6], [0, 0.55, 0], 'rossovivo'), P([0.8, 0.62, 0.5], [0, 1.18, 0], 'vetroc'), P([0.72, 0.26, 0.44], [0, 0.98, 0], 'mais'), P([0.96, 0.12, 0.66], [0, 1.55, 0], 'rossovivo'), P([0.7, 0.1, 0.4], [0, 1.65, 0], 'oro'), ...[-0.4, 0.4].map((x) => P([0.44, 0.06, 0.44], [x * 1.2, 0.24, 0.05], 'oro', true, [0, 0, Math.PI / 2])), P([0.5, 0.04, 0.05], [-0.65, 0.76, 0], 'oro')] };
const cestino: Def = { nome: 'popcorn', massa: 0.8, rompi: 4, euro: 8, parti: [P([0.13, 0.17, 0.19], [0, 0.085, 0], 'rossovivo', true), P([0.18, 0.05, 0.13], [0, 0.19, 0], 'mais', true)] };
const cabinato: Def = { nome: 'cabinato', massa: 54, rompi: 7.5, euro: 1100, luce: { y: 1.4, col: 0x5a7aff, i: 8 }, parti: [P([0.7, 0.95, 0.72], [0, 0.48, 0], 'nero'), P([0.7, 0.85, 0.4], [0, 1.36, -0.16], 'nero'), P([0.72, 0.18, 0.55], [0, 1.82, -0.08], 'neon'), P([0.54, 0.44, 0.03], [0, 1.38, 0.05], 'schermoc', false, [-0.2, 0, 0]), P([0.64, 0.07, 0.34], [0, 1.0, 0.22], 'blu', false, [0.15, 0, 0]), P([0.03, 0.1, 0.03], [-0.15, 1.08, 0.24], 'rossovivo', true)] };
const paletto: Def = { nome: 'paletto', massa: 4, rompi: 99, euro: 60, parti: [P([0.26, 0.04, 0.3], [0, 0.02, 0], 'oro', true), P([0.05, 0.9, 0.05], [0, 0.48, 0], 'oro', true), P([0.09, 0.08, 0.06], [0, 0.96, 0], 'oro', true)] };

const scaffale: Def = { nome: 'scaffale', massa: 34, rompi: 6.5, euro: 260, parti: [P([1.5, 1.9, 0.04], [0, 0.95, -0.2], 'chiaro'), P([0.05, 1.9, 0.42], [0.74, 0.95, 0], 'chiaro'), P([0.05, 1.9, 0.42], [-0.74, 0.95, 0], 'chiaro'), ...[0.12, 0.62, 1.12, 1.62].flatMap((y, r) => [P([1.46, 0.04, 0.4], [0, y, 0], 'legno'), ...[-0.6, -0.42, -0.24, -0.06, 0.12, 0.3, 0.48, 0.63].map((x, i): Parte => { const h = 0.16 + ((i * 3 + r) % 4) * 0.05; return P(i % 3 ? [0.14, h, 0.2] : [0.06, h, 0.07], [x, y + 0.02 + h / 2, 0.04], (['rossovivo', 'panna', 'bverde', 'oro', 'blu', 'crosta', 'bianco'] as Mat[])[(i * 2 + r * 3) % 7], i % 3 === 0); })])] };
const cassetta: Def = { nome: 'cassetta', massa: 5, rompi: 6, euro: 12, parti: [P([0.62, 0.04, 0.42], [0, 0.03, 0], 'chiaro'), P([0.62, 0.2, 0.03], [0, 0.12, 0.2], 'chiaro'), P([0.62, 0.2, 0.03], [0, 0.12, -0.2], 'chiaro'), P([0.03, 0.2, 0.42], [0.3, 0.12, 0], 'chiaro'), P([0.03, 0.2, 0.42], [-0.3, 0.12, 0], 'chiaro'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Parte => P([0.06, 0.12, 0.065], [-0.21 + (i % 4) * 0.14, 0.19, i < 4 ? -0.08 : 0.08], i % 3 ? 'rossovivo' : 'fogliame', true))] };
const panchina: Def = { nome: 'panchina', massa: 28, rompi: 8.5, euro: 120, parti: [P([1.7, 0.06, 0.45], [0, 0.45, 0], 'legno'), P([1.7, 0.3, 0.05], [0, 0.8, -0.22], 'legno', false, [-0.15, 0, 0]), P([0.08, 0.95, 0.5], [0.7, 0.45, -0.02], 'nero'), P([0.08, 0.95, 0.5], [-0.7, 0.45, -0.02], 'nero')] };
const bidone: Def = { nome: 'bidone', massa: 9, rompi: 9, euro: 40, parti: [P([0.52, 0.8, 0.44], [0, 0.4, 0], 'metallo', true), P([0.56, 0.06, 0.56], [0, 0.83, 0], 'metallo', true), P([0.1, 0.05, 0.1], [0, 0.88, 0], 'nero', true)] };
const saccone: Def = { nome: 'sacco da boxe', massa: 60, rompi: 60, euro: 160, parti: [P([0.62, 0.12, 0.62], [0, 0.06, 0], 'nero', true), P([0.1, 0.5, 0.1], [0, 0.35, 0], 'metallo', true), P([0.24, 1.15, 0.24], [0, 1.15, 0], 'rosso', true), P([0.25, 0.1, 0.25], [0, 1.45, 0], 'panna', true), P([0.25, 0.1, 0.25], [0, 0.85, 0], 'nero', true)] };
const manubrio: Def = { nome: 'manubrio', massa: 9, rompi: 99, euro: 30, parti: [P([0.34, 0.05, 0.05], [0, 0.09, 0], 'metallo'), P([0.1, 0.18, 0.18], [0.16, 0.09, 0], 'nero'), P([0.1, 0.18, 0.18], [-0.16, 0.09, 0], 'nero')] };
const panca: Def = { nome: 'panca', massa: 30, rompi: 12, euro: 140, parti: [P([0.36, 0.12, 1.3], [0, 0.45, 0], 'rosso'), P([0.4, 0.4, 0.08], [0, 0.2, 0.5], 'metallo'), P([0.4, 0.4, 0.08], [0, 0.2, -0.5], 'metallo'), P([0.06, 1, 0.06], [0.42, 0.5, -0.5], 'metallo'), P([0.06, 1, 0.06], [-0.42, 0.5, -0.5], 'metallo'), P([1.7, 0.05, 0.05], [0, 1.03, -0.5], 'metallo'), P([0.1, 0.42, 0.42], [0.72, 1.03, -0.5], 'nero'), P([0.1, 0.42, 0.42], [-0.72, 1.03, -0.5], 'nero')] };
const cassa: Def = { nome: 'cassa', massa: 32, rompi: 8, euro: 380, parti: [P([0.8, 1.5, 0.6], [0, 0.75, 0], 'nero'), P([0.3, 0.05, 0.3], [0, 0.45, 0.3], 'metallo', true, [Math.PI / 2, 0, 0]), P([0.3, 0.05, 0.3], [0, 1.1, 0.3], 'metallo', true, [Math.PI / 2, 0, 0]), P([0.5, 0.04, 0.04], [0, 1.42, 0.3], 'neon')] };
const consolle: Def = { nome: 'consolle', massa: 48, rompi: 8, euro: 900, parti: [P([2, 1, 0.7], [0, 0.5, 0], 'nero'), P([2.1, 0.06, 0.8], [0, 1.03, 0], 'metallo'), P([0.24, 0.05, 0.24], [-0.6, 1.08, 0], 'scuro', true), P([0.24, 0.05, 0.24], [0.6, 1.08, 0], 'scuro', true), P([0.4, 0.05, 0.4], [0, 1.08, 0], 'schermoc'), P([1.8, 0.05, 0.05], [0, 0.6, 0.36], 'neon')] };
const sbarre = (w: number): Def => ({ nome: 'sbarre', massa: 70, rompi: 14, euro: 0, fermo: true, parti: [P([w, 0.08, 0.08], [0, 0.1, 0], 'metallo'), P([w, 0.08, 0.08], [0, 1.2, 0], 'metallo'), P([w, 0.08, 0.08], [0, 2.3, 0], 'metallo'), ...Array.from({ length: Math.round(w / 0.17) + 1 }, (_, i) => P([0.035, 2.3, 0.035], [-w / 2 + (i * w) / Math.round(w / 0.17), 1.2, 0], 'metallo'))] });
const branda: Def = { nome: 'branda', massa: 24, rompi: 9, euro: 40, parti: [P([0.85, 0.08, 1.9], [0, 0.42, 0], 'metallo'), P([0.8, 0.14, 1.8], [0, 0.52, 0], 'blu'), P([0.6, 0.12, 0.35], [0, 0.64, -0.7], 'panna'), ...quattro(0.38, 0.85, 0.4, 'metallo', 0.05)] };
export const ALTRI: Record<string, Def> = { saccone, manubrio, panca, cassa, consolle, branda,  bancone, spina, bottigliera, alto, tondo, boccale, biliardo, jukebox, barile, imbandito, piatto, pizza, acquario, fornelli, pentola, pianta, poltroncine, popcorn, cestino, cabinato, paletto, scaffale, cassetta, panchina, bidone };

/** Dove parte il giocatore: x, z, sguardo. */
export const PARTENZA: Record<Exclude<Posto, 'casa' | 'paese'>, [number, number, number]> = { alimentari: [-6.4, 0, -Math.PI / 2], mobili: [-6.4, 0, -Math.PI / 2], pub: [2.4, 0.6, Math.PI / 2 - 0.15], ristorante: [2.9, 0.3, Math.PI / 2], cinema: [4.2, -0.4, 1.95], palestra: [-6.4, 0, -Math.PI / 2], discoteca: [-6.4, 0, -Math.PI / 2], cella: [6.4, -3.2, Math.PI / 2] };

export function costruisci(c: Casa, l: Exclude<Posto, 'casa' | 'paese'>) {
  const alt = l === 'cinema' ? 4.3 : H;
  const pelle: Record<Exclude<Posto, 'casa' | 'paese'>, { su: Mat; giu: Mat; terra: Mat; tetto: Mat }> = { pub: { su: 'damasco', giu: 'boiserie', terra: 'pavimento', tetto: 'soffitto' }, ristorante: { su: 'intonaco', giu: 'legno', terra: 'cotto', tetto: 'soffitto' }, cinema: { su: 'velluto', giu: 'scuro', terra: 'moquette', tetto: 'nero' }, alimentari: { su: 'fac3', giu: 'maiolica', terra: 'cotto', tetto: 'soffitto' }, mobili: { su: 'fac1', giu: 'boiserie', terra: 'pavimento', tetto: 'soffitto' }, palestra: { su: 'mattoni', giu: 'legno', terra: 'pavimento', tetto: 'soffitto' }, discoteca: { su: 'velluto', giu: 'scuro', terra: 'nero', tetto: 'nero' }, cella: { su: 'intonaco', giu: 'pietra', terra: 'cotto', tetto: 'intonaco' } };
  if (c.o.giorno) c.porte.push({ a: 'paese', x: -LX, z: 0, nx: 1, nz: 0 });
  const m = pelle[l]; c.muri = { su: m.su, giu: m.giu, alt };
  c.scatola([2 * LX, 0.2, 2 * LZ], [0, -0.1, 0], m.terra, false);
  mondo.createCollider(R.ColliderDesc.cuboid(30, 1, 30).setTranslation(0, -1, 0).setCollisionGroups(strato(CASA, TUTTO)).setFriction(0.85));
  c.scatola([2 * LX, 0.2, 2 * LZ], [0, alt + 0.1, 0], m.tetto);
  if (l !== 'cinema') for (let x = -7; x < LX; x += 2) c.scatola([0.18, 0.2, 2 * LZ], [x, alt - 0.1, 0], 'scuro', false);
  // due porte: a sinistra e in fondo
  c.tratto('z', -LZ - 0.6, -0.65, -LX, -1); c.tratto('z', 0.65, LZ + 0.6, -LX, -1); c.tratto('z', -0.65, 0.65, -LX, -1, 2.25);
  c.tratto('x', -LX, -0.95, -LZ, -1); c.tratto('x', 0.35, LX, -LZ, -1); c.tratto('x', -0.95, 0.35, -LZ, -1, 2.25);
  c.tratto('x', -LX, LX, LZ, 1); c.tratto('z', -LZ - 0.6, LZ + 0.6, LX, 1);
  for (const v of [-0.7, 0.7]) { c.scatola([0.14, 2.3, 0.12], [-LX + 0.02, 1.15, v], 'legno', false); c.scatola([0.12, 2.3, 0.14], [-0.3 + v, 1.15, -LZ + 0.02], 'legno', false); }
  c.scatola([0.14, 0.12, 1.5], [-LX + 0.02, 2.31, 0], 'legno', false); c.scatola([1.5, 0.12, 0.14], [-0.3, 2.31, -LZ + 0.02], 'legno', false);
  // fuori: vicolo di mattoni, e barriere invisibili
  const terra = new T.Mesh(selciato([[-LX - 1.6, 0, 3.4, 14], [0, -LZ - 1.6, 20, 3.4]]), c.mat.pietra); terra.position.y = -0.08; c.gruppo.add(terra);
  c.scatola([0.3, 5, 26], [-LX - 3.1, 2.5, 0], 'mattoni', false); c.scatola([26, 5, 0.3], [0, 2.5, -LZ - 3.3], 'mattoni', false);
  const muroFori = (hx: number, hy: number, hz: number, x: number, y: number, z: number, con: number) => mondo.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(strato(FORI, con)));
  muroFori(0.1, 1.5, 0.9, -LX - 0.1, 1.5, 0, IO); muroFori(0.9, 1.5, 0.1, -0.3, 1.5, -LZ - 0.1, IO);
  muroFori(0.2, 5, 14, -LX - 2.6, 5, 0, TUTTO); muroFori(14, 5, 0.2, 0, 5, -LZ - 2.8, TUTTO); muroFori(0.2, 5, 14, LX + 5, 5, 0, TUTTO); muroFori(14, 5, 0.2, 0, 5, LZ + 5, TUTTO); muroFori(14, 0.2, 14, 0, alt + 0.6, 0, TUTTO);
  // insegne e quadri
  const appeso = (t: T.Texture, w: number, h: number, x: number, y: number, z: number, ry: number, luce = false, rz = 0) => {
    const o = new T.Group(), p = new T.Mesh(new T.PlaneGeometry(w, h), luce ? new T.MeshBasicMaterial({ map: t, color: new T.Color(1.9, 1.9, 1.9), transparent: true, depthWrite: false, blending: T.AdditiveBlending }) : new T.MeshLambertMaterial({ map: t }));
    p.position.z = 0.032; o.add(p); o.add(new T.Mesh(new T.BoxGeometry(w + 0.1, luce ? h * 0.86 : h + 0.1, 0.05), luce ? c.mat.nero : c.mat.legno)); o.position.set(x, y, z); o.rotation.set(0, ry, rz); c.gruppo.add(o);
  };
  const lampadina = (x: number, z: number, y = alt - 0.55) => { const f = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, alt - y, 4), c.mat.nero); f.position.set(x, (alt + y) / 2, z); const p = new T.Mesh(new T.ConeGeometry(0.24, 0.2, 9, 1, true), c.mat.ombra); p.position.set(x, y + 0.06, z); const b = new T.Mesh(new T.IcosahedronGeometry(0.075, 1), c.mat.luce); b.position.set(x, y - 0.03, z); c.gruppo.add(f, p, b, cono(x, y - 0.05, z, 0xffc070)); };
  c.gruppo.add(pulviscolo(l === 'cinema' ? 160 : 100, [LX, alt / 2, LZ], [0, alt / 2, 0], l === 'cinema' ? 0xbcd4ff : 0xffd8a0, 0.03));
  const punto = (col: number, i: number, x: number, y: number, z: number, tr = 0.06) => { const p = c.lampada(col, i, tr); p.position.set(x, y, z); c.gruppo.add(p); return p; };
  const C = (d: Def, x: number, z: number, ry = 0, y = 0) => c.crea(d, x, y, z, ry);
  const M = mobili;
  if (l === 'pub') {
    for (let i = 0; i < 4; i++) C(bancone, 5.2, -3.6 + i * 1.52, -Math.PI / 2);
    for (let i = 0; i < 3; i++) C(bottigliera, 7.7, -3.6 + i * 1.75, -Math.PI / 2);
    C(spina, 5.2, -1.2, -Math.PI / 2, 1.11); for (let i = 0; i < 4; i++) C(alto, 4.3, -3.4 + i * 1.45, i);
    C(biliardo, -3.6, -2.5, 0.05); C(jukebox, -7.6, 4.3, Math.PI / 2); C(barile, 7.2, 3.6); C(barile, 6.4, 4.6, 1); C(barile, -7.3, -4.7, 2); C(barile, 7.3, 4.5, 3);
    for (const [x, z] of [[-5.4, 2.9], [-1.9, 3.7], [2, 3.9], [2.3, -3.8]]) { C(tondo, x, z, x); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; C(alto, x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95, a); } C(boccale, x + 0.2, z + 0.1, 1, 0.82); C(i2(x) ? boccale : M.vuota, x - 0.18, z - 0.12, 2, 0.82); }
    for (const [z, d] of [[-3.7, boccale], [-2.3, M.vuota], [-0.4, boccale], [0.8, boccale]] as [number, Def][]) C(d, 5.05, z, z, 1.12);
    c.scatola([1.6, 0.16, 0.5], [-3.6, 2.3, -2.5], 'feltro', false); c.scatola([1.3, 0.03, 0.34], [-3.6, 2.21, -2.5], 'luce', false);
    for (const x of [-4.2, -3]) c.scatola([0.015, 0.65, 0.015], [x, 2.7, -2.5], 'nero', false);
    // freccette
    const fr = new T.Group(); [[0.3, 'nero'], [0.25, 'panna'], [0.18, 'rossovivo'], [0.12, 'panna'], [0.05, 'rossovivo']].forEach(([r, k], i) => { const d = new T.Mesh(new T.CylinderGeometry(r as number, r as number, 0.03, 14), c.mat[k as Mat]); d.rotation.x = Math.PI / 2; d.position.z = i * 0.007; fr.add(d); }); fr.position.set(-5.9, 1.75, -LZ + 0.1); c.gruppo.add(fr);
    appeso(insegna('BIRRA', '#ffb02a'), 2.6, 0.9, 0.2, 2.2, LZ - 0.1, Math.PI, true); appeso(insegna('MENARE', '#ff3a5a'), 2.2, 0.76, -LX + 0.1, 2.15, -2.9, Math.PI / 2, true, 0.05);
    appeso(quadro(0), 0.5, 0.66, 2.6, 1.95, -LZ + 0.05, 0, false, 0.1); appeso(quadro(2), 0.8, 0.6, -3.6, 1.9, LZ - 0.05, Math.PI, false, -0.08); appeso(quadro(1), 0.5, 0.66, 4, 1.95, LZ - 0.05, Math.PI);
    lampadina(5.1, -2.4); lampadina(5.1, 0.2); lampadina(-1.9, 3.7); lampadina(0.8, -0.4);
    punto(0xffb45a, 11, 4.2, 2.3, -1.2); punto(0xff9a4a, 11, -1.9, 2.2, 3.4); punto(0x9adf7a, 9, -3.6, 1.95, -2.5); punto(0xff3a5a, 7, -7.2, 2, -2.9, 0.2); c.spot.position.set(0.8, 2.85, 0); c.spot.target.position.set(0.8, 0, 0);
  } else if (l === 'ristorante') {
    const tav: [number, number, number][] = [[-5.6, -3.4, 0], [-5.2, 3.1, 0.1], [-1.7, 3.5, 0], [2, 3.6, -0.1], [2.7, -3.4, 0.05], [-2.9, -0.9, 0.3]];
    tav.forEach(([x, z, r], i) => { C(imbandito, x, z, r); C(M.sedia, x - 0.95, z, Math.PI / 2 + r); C(M.sedia, x + 0.95, z, -Math.PI / 2 + r); if (i % 2) C(M.sedia, x + 0.1, z - 0.85, r); C(i % 2 ? pizza : piatto, x - 0.33, z, 0, 0.8); C(i % 2 ? piatto : pizza, x + 0.33, z + 0.1, 0, 0.8); C(M.vuota, x, z + 0.3, 0, 0.8); if (i === 1 || i === 4) C(M.abat, x, z - 0.3, 0, 0.8); });
    for (let i = 0; i < 3; i++) C(bancone, 5.4, -3.4 + i * 1.52, -Math.PI / 2);
    C(fornelli, 7.6, -3.6, -Math.PI / 2); C(fornelli, 7.6, -2.2, -Math.PI / 2); C(M.credenza, 7.6, -0.5, -Math.PI / 2); C(M.frigo, 7.5, 1.3, -Math.PI / 2);
    C(pentola, 5.4, -3.5, 0, 1.11); C(pentola, 5.35, -0.6, 1, 1.11); C(pizza, 5.3, -2.7, 0, 1.11); C(piatto, 5.35, -2.1, 0, 1.11); C(piatto, 5.35, -1.5, 0, 1.11); C(pentola, 7.6, -0.3, 0, 0.94);
    C(acquario, -7.6, 3.6, Math.PI / 2); C(M.pianoforte, 5.6, 4.9, Math.PI); C(M.sgabello, 5.5, 4, 0.2); C(pianta, -7.4, -4.9); C(pianta, -7.3, -1.4); C(pianta, 0.2, 4.9); C(pianta, 7.4, 3.2); C(pianta, 1.1, -5);
    const cu = c.scatola([LX - 5.4, 0.02, 7], [(LX + 5.4) / 2, 0.018, -1.8], 'maiolica', false); void cu;
    appeso(insegna('DA GINO', '#5affb0'), 3, 1.02, -1.7, 2.1, LZ - 0.1, Math.PI, true); appeso(quadro(2), 1, 0.75, -4.2, 1.95, -LZ + 0.05, 0, false, 0.04); appeso(quadro(1), 0.5, 0.66, 3.6, 1.95, -LZ + 0.05, 0, false, -0.1); appeso(quadro(0), 0.5, 0.66, -LX + 0.05, 1.95, -3, Math.PI / 2);
    lampadina(-5.4, -3.4); lampadina(-1.7, 3.5); lampadina(2.7, -3.4); lampadina(6.4, -2);
    punto(0xffb868, 12, -5.2, 2.2, -3); punto(0xffb868, 12, 0.4, 2.2, 3.2); punto(0xffe2b0, 13, 6.4, 2.3, -1.8); punto(0xffb868, 10, 2.6, 2.2, -3.2); c.spot.position.set(-0.6, 2.85, 0); c.spot.target.position.set(-0.6, 0, 0);
  } else if (l === 'alimentari') {
    for (let i = 0; i < 3; i++) C(bancone, 5, -2.2 + i * 1.52, -Math.PI / 2);
    for (let i = 0; i < 4; i++) { C(scaffale, 7.65, -3.6 + i * 1.65, -Math.PI / 2); C(scaffale, -4.8 + i * 1.62 + (i > 1 ? 1.6 : 0), -5.2, 0); }
    for (const x of [-3.4, -1.7, 0]) { C(scaffale, x, 1.9); C(scaffale, x, 2.36, Math.PI); } C(M.frigo, -5.8, 5.1, Math.PI); C(M.frigo, -5, 5.1, Math.PI);
    for (const [x, z, y] of [[-3, -1.9, 0], [-2.3, -1.9, 0], [-2.65, -1.9, 0.25], [2.4, 4.6, 0], [3.1, 4.6, 0], [2.75, 4.6, 0.25]]) C(cassetta, x, z, 0, y);
    C(M.scatolone, 6.8, 4.7, 0.4); C(M.scatolone, 7.4, 4.3, 1); C(M.sacco, 6.2, 4.9, 1); for (const z of [-2.6, -1.4]) C(cestino2(z), 4.9, z, z, 1.11); C(piatto, 4.9, 0.7, 0, 1.11);
    appeso(insegna('ALIMENTARI', '#ffb02a'), 3, 1.02, LX - 0.1, 2.45, -1, -Math.PI / 2, true); appeso(quadro(2), 0.8, 0.6, 1.5, 1.95, LZ - 0.05, Math.PI);
    lampadina(-1.7, 0.2); lampadina(5, -0.6); lampadina(-5, 3); punto(0xffe0a8, 16, -1.7, 2.3, 0); punto(0xffd090, 15, 5, 2.3, -0.8); punto(0xffe0a8, 10, -5, 2.3, 3.4); c.spot.position.set(1, 2.85, 0); c.spot.target.position.set(1, 0, 0);
  } else if (l === 'mobili') {
    C(bancone, 5.4, -0.7, -Math.PI / 2); C(bancone, 5.4, 0.82, -Math.PI / 2); C(M.abat, 5.4, -1.1, 0, 1.11);
    const E: [string, number, number, number][] = [['divano', -5, -4.6, 0], ['poltrona', -3, -4.4, -0.4], ['tavolino', -4.8, -3.2, 0], ['piantana', -6.6, -4.8, 0], ['tavolo', -4.6, 3.6, 0], ['sedia', -5.4, 4.6, Math.PI], ['sedia', -3.8, 4.6, Math.PI], ['sedia', -5.4, 2.6, 0], ['sedia', -3.8, 2.6, 0], ['libreria', 1.6, -5.2, 0], ['libreria', 3, -5.2, 0], ['credenza', 0.4, 5, Math.PI], ['acquario', 2.6, 5, Math.PI], ['orologio', -1.2, 5.2, Math.PI], ['letto', 7, -4.2, 0], ['mobiletto', 5.8, -5.1, 0], ['jukebox', 7.55, 3.2, -Math.PI / 2], ['pianta', 7.4, 4.8, 0], ['tv', 4.6, 5, Math.PI], ['tondo', 1.4, -2.7, 0], ['alto', 2.3, -2.6, 0], ['alto', 0.6, -2.9, 0], ['poltroncine', 1, 2.5, Math.PI], ['barile', -7.4, 5, 0]];
    for (const [k, x, z, r] of E) C(TUTTI()[k], x, z, r);
    appeso(insegna('MOBILI IVO', '#5ad0ff'), 3.2, 1.1, LX - 0.1, 2.3, 0, -Math.PI / 2, true); for (const [x, i] of [[-4, 0], [-2.4, 2], [4.6, 1]]) appeso(quadro(i), 0.7, 0.92, x, 1.95, -LZ + 0.05, 0);
    lampadina(-4.6, -3); lampadina(-4.6, 3.4); lampadina(1.6, 0); lampadina(5.6, 0); punto(0xffd8a0, 14, -4.6, 2.3, -3); punto(0xffd8a0, 14, -4.6, 2.3, 3.2); punto(0xffe0b0, 15, 5, 2.3, 0); punto(0xffd8a0, 10, 1.4, 2.3, -3); c.spot.position.set(0.6, 2.85, 0); c.spot.target.position.set(0.6, 0, 0);
  } else if (l === 'palestra') {
    // il ring in mezzo: tappeto, pali e corde (le corde non fermano nessuno)
    c.scatola([5.4, 0.02, 5.4], [-1.2, 0.012, 0], 'blu', false); c.scatola([4.6, 0.02, 4.6], [-1.2, 0.02, 0], 'panna', false); for (const x of [-3.9, 1.5]) for (const z of [-2.7, 2.7]) c.scatola([0.14, 1.35, 0.14], [x, 0.67, z], 'rossovivo'); for (const y of [0.5, 0.85, 1.2]) { for (const z of [-2.7, 2.7]) c.scatola([5.3, 0.035, 0.035], [-1.2, y, z], y === 0.85 ? 'bianco' : 'rosso', false); c.scatola([0.035, 0.035, 5.3], [1.5, y, 0], y === 0.85 ? 'bianco' : 'rosso', false); }
    for (const [x, z] of [[3.4, -4], [5, -4], [6.6, -4], [3.4, 4.2]]) C(saccone, x, z, x); C(panca, 5.4, 4, 0.1); C(panca, 7.2, 3.9, -0.1); for (let i = 0; i < 7; i++) C(manubrio, -6.6 + i * 0.75, 5, i % 2); C(bancone, 6, -0.7, -Math.PI / 2); C(bancone, 6, 0.82, -Math.PI / 2); C(M.scatolone, -7.2, -4.8, 0.3); C(alto, 5, 0.3); C(cestino, 7.5, 1.9);
    appeso(insegna('PALESTRA', '#ff7a2a'), 3, 1.02, LX - 0.1, 2.3, 0, -Math.PI / 2, true); appeso(quadro(1), 0.7, 0.92, -5, 1.95, -LZ + 0.05, 0, false, 0.05); appeso(quadro(0), 0.7, 0.92, 1.8, 1.95, LZ - 0.05, Math.PI); lampadina(-1.2, 0); lampadina(5, -3.6); lampadina(5.8, 3.6); lampadina(-5.8, 3.8); punto(0xffe0b0, 9, -1.2, 2.35, 0); punto(0xffb868, 13, 5, 2.3, -3.4); punto(0xffb868, 12, 5.8, 2.3, 3); punto(0xff8a4a, 9, -5.8, 2.2, 3.6); c.spot.position.set(-1.2, 2.85, 0); c.spot.target.position.set(-1.2, 0, 0); c.forzaSpot = 12;
  } else if (l === 'discoteca') {
    // pista a piastrelle che si accendono a tempo
    const pista: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const q = new T.Mesh(new T.PlaneGeometry(0.88, 0.88).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x220022 })); q.position.set(-4.2 + i * 0.92, 0.014, -2.8 + j * 0.92); c.gruppo.add(q); pista.push(q); }
    for (let i = 0; i < 4; i++) C(bancone, 5.4, -3.4 + i * 1.52, -Math.PI / 2); for (let i = 0; i < 3; i++) C(bottigliera, 7.7, -3 + i * 1.75, -Math.PI / 2); for (let i = 0; i < 4; i++) C(alto, 4.4, -3.2 + i * 1.45, i); C(consolle, -1.5, 4.7, Math.PI); C(cassa, -3.6, 4.9, Math.PI); C(cassa, 0.7, 4.9, Math.PI); C(cassa, -7.4, -4.8, 0.6);
    for (const [x, z] of [[-6.8, 3.4], [3, 4], [2.6, -4.6]]) { C(tondo, x, z); C(alto, x + 0.9, z + 0.2); C(alto, x - 0.7, z - 0.6); C(boccale, x + 0.15, z, 1, 0.82); C(M.vuota, x - 0.15, z + 0.1, 1, 0.82); } C(DEF.divano, -5.4, -4.7, 0);
    appeso(insegna('BABILONIA', '#ff4ad8'), 3.6, 1.2, -1.5, 2.2, LZ - 0.1, Math.PI, true); appeso(insegna('BAR', '#4ad8ff'), 1.6, 0.8, LX - 0.1, 2.6, 0.9, -Math.PI / 2, true);
    const palla = new T.Mesh(new T.IcosahedronGeometry(0.42, 2), new T.MeshPhongMaterial({ color: 0xcfd8ff, emissive: 0x334466, shininess: 140, specular: 0xffffff, flatShading: true })); palla.position.set(-1.4, 2.35, 0); c.gruppo.add(palla); const luci = [punto(0xff2ac0, 22, -3.6, 2.3, -1.6, 0), punto(0x2a8aff, 22, 0.6, 2.3, 1.8, 0), punto(0x9a3aff, 14, 5, 2.3, -1, 0), punto(0xffa04a, 9, 6.6, 2.2, 1.6)]; const fasci = [0xff2ac0, 0x2a8aff, 0x4affc0, 0xffd04a].map((k, i) => { const f = cono(0, 0, 0, k, 2.7, 0.7); const o = new T.Group(); o.add(f); o.position.set(-1.4, 2.7, 0); o.userData.i = i; c.gruppo.add(o); return o; });
    c.spot.position.set(-1.4, 2.85, 0); c.spot.target.position.set(-1.4, 0, 0); c.forzaSpot = 14; const col = new T.Color(); let b = -1;
    c.anima = (t) => { palla.rotation.y = t * 0.8; fasci.forEach((f, i) => f.rotation.set(Math.sin(t * 1.3 + i * 1.6) * 0.7, 0, Math.cos(t * 1.1 + i * 1.6) * 0.7)); luci[0].color.setHSL((t * 0.09) % 1, 0.9, 0.6); luci[1].color.setHSL((t * 0.09 + 0.45) % 1, 0.9, 0.6); const k = Math.floor(t * 2.1); if (k !== b) { b = k; pista.forEach((q, i) => { const a = i % 7, e = (i / 7) | 0; q.material.color.copy(col.setHSL(((a * e + k * 3) % 9) / 9, 0.95, (a + e + k) % 2 ? 0.5 : 0.06)); }); } };
  } else if (l === 'cella') {
    // a sinistra l'ufficio, a destra le celle: la tua è quella in basso
    const inferriata = (x: number, z: number, w: number, ry: number) => C(sbarre(w), x, z, ry); void inferriata;
    c.scatola([0.24, alt, 0.9], [3, alt / 2, -5], 'intonaco'); c.scatola([0.24, alt, 0.9], [3, alt / 2, -1.2], 'intonaco'); c.scatola([5, alt, 0.24], [5.5, alt / 2, -0.8], 'intonaco'); c.scatola([0.24, 0.7, 2.9], [3, alt - 0.35, -3.1], 'intonaco'); c.grata = C(sbarre(2.8), 3, -3.1, Math.PI / 2);
    c.scatola([0.24, alt, 1.4], [3, alt / 2, 4.8], 'intonaco'); c.scatola([0.24, alt, 1.3], [3, alt / 2, -0.1], 'intonaco'); c.scatola([0.24, 0.7, 3.6], [3, alt - 0.35, 2.3], 'intonaco'); C(sbarre(1.75), 3, 1.45, Math.PI / 2); C(sbarre(1.75), 3, 3.22, Math.PI / 2);
    C(branda, 7.3, -4.2); C(branda, 7.3, 4); C(cestino, 4, -4.9); C(alto, 4.2, -1.6);
    C(DEF.tavolo, -2.4, -2.6, 0.05); C(M.sedia, -2.4, -3.6, 0); C(M.sedia, -2.4, -1.6, Math.PI); C(M.abat, -1.9, -2.7, 0, 0.8); C(DEF.libreria, -5.4, -5.15); C(DEF.libreria, -3.8, -5.15); C(M.credenza, -1, 5, Math.PI); C(pianta, -7.3, 4.8); C(DEF.divano, -5, 4.6, Math.PI); C(M.scatolone, 1.6, 4.6, 0.4);
    appeso(insegna('CASERMA', '#6aa8ff'), 2.8, 0.96, -2.4, 2.3, -LZ + 0.1, 0, true); appeso(quadro(0), 0.6, 0.8, 0.6, 1.95, -LZ + 0.05, 0); appeso(quadro(2), 0.9, 0.68, -5, 1.95, LZ - 0.05, Math.PI); lampadina(-2.4, -2.4); lampadina(5.4, -3.2); lampadina(-4, 3); lampadina(5.4, 2.6); punto(0xffe0b0, 17, -2.4, 2.3, -1.8); punto(0xbcd4ff, 12, 5.4, 2.3, -3); punto(0xffd8a0, 12, -4, 2.3, 3); punto(0xbcd4ff, 10, 5.4, 2.3, 2.6); c.spot.position.set(-1, 2.85, 0); c.spot.target.position.set(-1, 0, 0);
  } else {
    for (const z of [-3.1, -1.5, 1]) for (const x of [-5.6, -4.2, -2.8, 1.2, 2.6]) if (!(z === 1 && x === 2.6)) C(poltroncine, x, z, 0);
    for (const x of [-7.2, -1.6]) for (const z of [2.9, 1.9]) C(paletto, x, z); for (const x of [-4.9, 1.6]) C(cestino, x, -2.6, 0, 0.02);
    C(popcorn, 7.2, -4.4, -Math.PI / 2); C(bancone, 5.6, -4.4, -Math.PI / 2); C(bancone, 5.6, -2.88, -Math.PI / 2); for (const z of [-4.7, -4.2, -3.2, -2.6]) C(z === -4.2 ? M.vuota : cestino, 5.5, z, z, 1.11);
    C(cabinato, 7.5, 1.2, -Math.PI / 2); C(cabinato, 7.5, 2.1, -Math.PI / 2); C(M.scatolone, 6.9, 4.7, 0.3); C(M.scatolone, 7.4, 3.8, 1); C(M.sacco, 6.1, 4.8, 2); C(pianta, -7.4, -4.8); C(pianta, 4.2, -4.9);
    // schermo con il film, tende ai lati
    const k = document.createElement('canvas'); k.width = 160; k.height = 64; const x = k.getContext('2d')!, t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace;
    const te = new T.Mesh(new T.PlaneGeometry(7.2, 2.9), new T.MeshBasicMaterial({ map: t, color: new T.Color(1.25, 1.3, 1.4) })); te.position.set(-1.6, 2.3, LZ - 0.09); te.rotation.y = Math.PI; c.gruppo.add(te);
    c.scatola([7.6, 0.14, 0.2], [-1.6, 0.78, LZ - 0.08], 'nero', false); for (const v of [-1, 1]) c.scatola([1.1, 3.9, 0.24], [-1.6 + v * 4.2, 2.1, LZ - 0.1], 'tenda', false); c.scatola([9.6, 0.6, 0.3], [-1.6, 4, LZ - 0.12], 'tenda', false);
    for (const [px, i] of [[-6.4, 0], [-4.8, 2], [-3.2, 1], [2, 1], [3.4, 0]]) appeso(quadro(i), 0.8, 1.06, px, 1.85, -LZ + 0.06, 0);
    appeso(insegna('USCITA', '#4aff7a'), 1.3, 0.45, -LX + 0.1, 2.75, 0, Math.PI / 2, true); appeso(insegna('POPCORN', '#ffc02a'), 2, 0.68, LX - 0.1, 2.7, -4, -Math.PI / 2, true); appeso(insegna('USCITA', '#4aff7a'), 1.3, 0.45, -0.3, 2.75, -LZ + 0.1, 0, true);
    // fascio del proiettore
    const fa = new T.Mesh(new T.CylinderGeometry(0.1, 1.9, 10.4, 12, 1, true), new T.MeshBasicMaterial({ color: 0x8fb4e0, transparent: true, opacity: 0.035, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); fa.position.set(-1.6, 3.05, 0); fa.rotation.x = -Math.PI / 2 + 0.14; c.gruppo.add(fa);
    const pr = new T.Sprite(new T.SpriteMaterial({ map: alone(), color: 0xcfe2ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pr.position.set(-1.6, 3.75, -LZ + 0.3); pr.scale.setScalar(0.9); c.gruppo.add(pr); c.scatola([0.6, 0.4, 0.5], [-1.6, 3.75, -LZ + 0.1], 'nero', false);
    punto(0x9ab8ff, 26, -1.6, 2.2, LZ - 1.7, 0.5); punto(0xffa45a, 11, -6.8, 2.7, -3.2); punto(0xffb060, 10, 3.6, 2.6, -2.8); punto(0x4aff7a, 4, -7.2, 2.4, 0); c.spot.position.set(0.6, 4.1, -0.6); c.spot.target.position.set(0.6, 0, -0.6); c.forzaSpot = 40;
    for (const [px, pz] of [[-6.8, -3.2], [3.6, -2.8]]) lampadina(px, pz, 2.9);
    let ora = -1; c.anima = (s) => { const f = Math.floor(s * 9); if (f !== ora) { ora = f; film(x, s); t.needsUpdate = true; } };
  }
  c.porta = c.crea(M.porta, -LX - 0.05, 0, 0, Math.PI / 2); c.porta2 = c.crea(M.porta, -0.3, 0, -LZ - 0.05);
}
const cestino2 = (z: number) => (z < -2 ? boccale : pentola), TUTTI = () => DEF;
const i2 = (x: number) => Math.round(Math.abs(x)) % 2 === 0;

/** Il film in sala: conto alla rovescia, poi due sagome che si pestano al tramonto. */
function film(c: CanvasRenderingContext2D, s: number) {
  const t = s % 26, W = 160, A = 64;
  if (t < 5) { c.fillStyle = '#b8b09c'; c.fillRect(0, 0, W, A); c.strokeStyle = '#2a2620'; c.lineWidth = 2; for (const r of [20, 25]) { c.beginPath(); c.arc(80, 32, r, 0, 7); c.stroke(); } c.fillStyle = 'rgba(40,36,30,.35)'; c.beginPath(); c.moveTo(80, 32); c.arc(80, 32, 60, -1.57, -1.57 + (t % 1) * 6.28); c.fill(); c.fillStyle = '#1a1612'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(5 - Math.floor(t)), 80, 34); }
  else {
    const g = c.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#2a2f5a'); g.addColorStop(0.55, '#c0603a'); g.addColorStop(0.75, '#f0b050'); c.fillStyle = g; c.fillRect(0, 0, W, A); c.fillStyle = '#ffe6a0'; c.beginPath(); c.arc(80, 44, 13, 0, 7); c.fill();
    c.fillStyle = '#5a2a1c'; for (let i = 0; i < 7; i++) { const x = ((i * 34 - t * 6) % 230 + 230) % 230 - 30; c.fillRect(x, 36 - (i % 3) * 4, 16 + (i % 2) * 8, 20); }
    c.fillStyle = '#1a0c08'; c.fillRect(0, 52, W, 12);
    const om = (x: number, v: number, p: number, giu: number) => { c.fillStyle = '#0c0605'; c.fillRect(x - 4, 26 + giu, 8, 15); c.fillRect(x - 3, 18 + giu, 7, 7); c.fillRect(x - 5, 17 + giu, 11, 2); const w = Math.sin(t * 9) * 3; c.fillRect(x - 4 + w * 0.5, 40, 3, 13); c.fillRect(x + 1 - w * 0.5, 40, 3, 13); c.fillRect(v > 0 ? x + 2 : x - 2 - p, 28 + giu, p, 3); };
    const a = Math.sin(t * 6) > 0.2 ? 15 : 5, b = Math.sin(t * 6 + 3) > 0.2 ? 15 : 5; om(66 + Math.sin(t) * 6, 1, a, b > 10 ? 2 : 0); om(94 + Math.sin(t) * 6, -1, b, a > 10 ? 2 : 0);
    if (a > 10 && Math.floor(t * 9) % 3 === 0) { c.fillStyle = '#fff4c0'; for (let i = 0; i < 8; i++) c.fillRect(88 + Math.sin(t) * 6 + Math.cos(i * 0.8) * 7, 26 + Math.sin(i * 0.8) * 7, 2, 2); }
    if (t > 22) { c.fillStyle = '#f0dcb8'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText('FINE', 80, 12); }
  }
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < A; y += 3) c.fillRect(0, y, W, 1); for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,255,255,${caso() * 0.4})`; c.fillRect(caso() * W, 0, 1, A); }
}
