// I banchi dei mercanti degli avamposti: provviste (tettoia a strisce e merce della terra), rastrelliera
// con le due armi uniche vere, e il banco dei sei mestieri in più. Tutto finisce nella mesh ferma
// dell'avamposto (`F`) e in quella delle luci (`V`): nessun disegno e nessun materiale in più.
import * as THREE from 'three';
import type { AvampostoId, Pezzo } from '../game/avamposti';
import { ARMI_AVAMPOSTI } from '../game/armi-avamposti';
import { SPECIALI, type SpecialeId } from '../game/mercanti';
import { Forme, blocco, cristallo, fascia, masso, ramo, rullo, tornito, type Posa } from './forme';
import { buildWeapon } from './models';

type P3 = [number, number, number];
export interface Tinte { legno: string; legnoS: string; legnoC: string; pietra: string; tela: string; tela2: string; luce: string; neve?: boolean }

const FERRO = '#33312f';
const ORO = '#f0c050';
const CORDA = '#c8b080';
const no: Posa = { ombra: false };

/** Falda di stoffa a strisce, con la balza smerlata davanti. */
function tettoia(F: Forme, x: number, w: number, zd: number, yd: number, zf: number, yf: number, a: string, b: string, neve?: boolean) {
  const n = Math.max(4, Math.round(w / 0.36));
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + (i + 0.5) * s, c = i % 2 ? a : b;
    const len = Math.hypot(zf - zd, yd - yf), rx = Math.atan2(yd - yf, zf - zd);
    F.pezzo(blocco(s + 0.004, 0.035, len + 0.04, 0), cx, (yd + yf) / 2, (zd + zf) / 2, c, { rx, p: { giu: 0.92, su: 1.06 } });
    F.pezzo(tornito([[0, -0.018], [s * 0.5, -0.018], [s * 0.5, 0.018], [0, 0.018]], 10, 1, 1.15), cx, yf - 0.1, zf + 0.01, c, { rx: Math.PI / 2, p: { giu: 0.84, su: 1.02 } });
    F.pezzo(blocco(s, 0.12, 0.036, 0), cx, yf - 0.045, zf + 0.012, c, no);
  }
  if (neve) F.pezzo(blocco(w * 0.94, 0.09, Math.hypot(zf - zd, yd - yf) * 0.5, 0.04), x, yd - 0.02, zd + (zf - zd) * 0.27, '#eef4fa', { rx: Math.atan2(yd - yf, zf - zd) });
}

/** cassetta bassa inclinata verso chi compra, piena di roba */
function cassetta(F: Forme, x: number, y: number, z: number, w: number, d: number, c: string, metti: (px: number, py: number, pz: number, i: number) => void, nx = 3, nz = 2) {
  const rx = 0.3;
  F.pezzo(blocco(w, 0.05, d, 0), x, y + 0.08, z, c, { f: 'legno', rx });
  for (const q of [-1, 1]) {
    F.pezzo(blocco(0.035, 0.13, d, 0), x + (q * w) / 2, y + 0.12, z, c, { f: 'legno', rx, ombra: false });
    F.pezzo(blocco(w + 0.035, 0.13, 0.035, 0), x, y + 0.115 - (q * d * Math.sin(rx)) / 2, z + (q * d * Math.cos(rx)) / 2, c, { f: 'legno', rx, ombra: false });
  }
  for (let i = 0; i < nx * nz; i++) {
    const a = ((i % nx) + 0.5) / nx - 0.5, b = (Math.floor(i / nx) + 0.5) / nz - 0.5;
    metti(x + a * w * 0.86, y + 0.15 - b * d * Math.sin(rx), z + b * d * 0.8, i);
  }
}
const sacco = (F: Forme, x: number, z: number, s: number, c: string, dentro: string, y = 0) => {
  F.pezzo(tornito([[0, 0], [0.19 * s, 0], [0.23 * s, 0.12 * s], [0.2 * s, 0.3 * s], [0.23 * s, 0.34 * s], [0.19 * s, 0.35 * s]], 9), x, y, z, c, { p: { giu: 0.7, su: 1.1 } });
  F.pezzo(tornito([[0.19 * s, 0], [0.12 * s, 0.06 * s], [0, 0.08 * s]], 9), x, y + 0.32 * s, z, dentro, no);
};
const bottiglia = (F: Forme, x: number, y: number, z: number, c: string, s = 1) => {
  F.pezzo(tornito([[0, 0], [0.06 * s, 0], [0.065 * s, 0.12 * s], [0.025 * s, 0.18 * s], [0.025 * s, 0.25 * s], [0, 0.25 * s]], 7), x, y, z, c, no);
  F.pezzo(rullo(0.02 * s, 0.02 * s, 0.04 * s, 5), x, y + 0.265 * s, z, '#c8a070', no);
};
const pagnotta = (F: Forme, x: number, y: number, z: number, s = 1, c = '#d0924a', ry = 0) => {
  F.pezzo(tornito([[0, 0], [0.1 * s, 0.01], [0.115 * s, 0.05 * s], [0.07 * s, 0.1 * s], [0, 0.11 * s]], 8, 1.35, 0.9), x, y, z, c, { ry, ombra: false });
  for (const q of [-0.05, 0.03]) F.pezzo(blocco(0.018, 0.012, 0.12 * s, 0), x + q * s, y + 0.1 * s, z, '#f0d8a0', { ry: ry + 0.4, ombra: false });
};
const pesce = (F: Forme, x: number, y: number, z: number, c: string, s = 1, o: Posa = {}) => F.pezzo(tornito([[0, -0.22 * s], [0.05 * s, -0.13 * s], [0.07 * s, 0], [0.035 * s, 0.13 * s], [0.015 * s, 0.16 * s], [0.07 * s, 0.24 * s], [0, 0.22 * s]], 6, 0.6, 1), x, y, z, c, { rx: Math.PI / 2, ombra: false, ...o });
const fungo = (F: Forme, x: number, y: number, z: number, c: string, s = 1) => {
  F.pezzo(rullo(0.03 * s, 0.03 * s, 0.1 * s, 6), x, y + 0.05 * s, z, '#f0e4d4', no);
  F.pezzo(tornito([[0, 0.02], [0.095 * s, 0], [0.085 * s, 0.045 * s], [0, 0.095 * s]], 8), x, y + 0.08 * s, z, c, no);
  F.pezzo(blocco(0.022, 0.012, 0.022, 0), x + 0.03 * s, y + 0.155 * s, z + 0.02 * s, '#f8ecd8', no);
};
function pentola(F: Forme, x: number, y: number, z: number, r: number, zuppa: string, pezzetti: string[]) {
  F.pezzo(tornito([[0, 0], [r * 0.7, 0], [r, r * 0.45], [r * 0.94, r * 1.05], [r * 1.06, r * 1.12], [r * 0.9, r * 1.14], [r * 0.86, r * 0.95]], 12), x, y, z, FERRO, { p: { giu: 0.8, su: 1.25 } });
  F.pezzo(tornito([[r * 0.88, 0], [0, 0.012]], 12), x, y + r * 0.98, z, zuppa, no);
  pezzetti.forEach((c, i) => F.pezzo(masso(i + 5, r * 0.16, r * 0.1, r * 0.16, 8), x + Math.cos(i * 2.3) * r * 0.5, y + r * 1.0, z + Math.sin(i * 2.3) * r * 0.5, c, no));
  F.pezzo(ramo([[x + r * 0.3, y + r * 0.9, z], [x + r * 1.05, y + r * 1.9, z - r * 0.3]], [0.018, 0.022], 5), 0, 0, 0, '#9a6a3e', no);
}
const ciotole = (F: Forme, x: number, y: number, z: number, n: number, c: string) => { for (let i = 0; i < n; i++) F.pezzo(tornito([[0, 0], [0.06, 0], [0.1, 0.055], [0.085, 0.055], [0.05, 0.015], [0, 0.015]], 9), x, y + i * 0.03, z, c, no); };

/** Il banco delle provviste, 3×1. Rende il punto da cui sale il fumo di una pentola o di una griglia. */
export function banco(F: Forme, V: Forme, t: Tinte, id: AvampostoId, p: Pezzo): P3 | null {
  const x = p.x + p.w / 2, z = p.y + 0.5, w = p.w - 0.24, Y = 0.74;
  // quattro pali, piano d'assi, mensola dietro e il drappo davanti
  for (const q of [-1, 1]) {
    for (const [dz, h] of [[-0.44, 1.98], [0.36, 0.76]] as const) F.pezzo(tornito([[0.055, -0.05], [0.05, 0.1], [0.045, h]], 7), x + (q * w) / 2, 0, z + dz, t.legnoS, { f: 'legno' });
    // saetta che regge la tettoia: davanti niente pali, la merce resta in vista anche dall'alto
    F.pezzo(ramo([[x + (q * w) / 2, 1.3, z - 0.44], [x + (q * w) / 2, 1.78, z - 0.06]], [0.035, 0.03], 6), 0, 0, 0, t.legnoS, { f: 'legno', ombra: false });
  }
  for (let i = 0; i < 3; i++) F.asse(w + 0.1, 0.06, 0.235, x, Y, z - 0.12 + i * 0.24, i % 2 ? t.legnoC : t.legno);
  F.asse(w, 0.05, 0.2, x, 1.18, z - 0.36, t.legnoC);
  F.asse(w, 0.62, 0.05, x, 0.4, z + 0.36, t.legno);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const cx = x - (w * 0.9) / 2 + ((i + 0.5) * w * 0.9) / n, sw = (w * 0.9) / n;
    F.pezzo(blocco(sw + 0.003, 0.4 + (i % 2) * 0.05, 0.03, 0), cx, 0.57 - (i % 2) * 0.025, z + 0.405, i % 2 ? t.tela : t.tela2, { ombra: false, p: { giu: 0.82, su: 1.06 } });
  }
  tettoia(F, x, w + 0.24, z - 0.68, 2.04, z - 0.02, 1.84, t.tela, t.tela2, t.neve);
  // la lanterna appesa sotto la tettoia
  F.pezzo(rullo(0.012, 0.012, 0.2, 4), x + w * 0.36, 1.66, z - 0.08, FERRO, no);
  F.pezzo(tornito([[0, 0], [0.08, 0.02], [0.03, 0.08], [0, 0.09]], 6), x + w * 0.36, 1.54, z - 0.08, FERRO, no);
  V.pezzo(tornito([[0.05, 0], [0.065, 0.07], [0.05, 0.15]], 6), x + w * 0.36, 1.4, z - 0.08, t.luce);
  const y = Y + 0.03, L = x - w / 2, su = 1.205;
  /** posto sul piano: u da 0 a 1 lungo il banco */
  const X = (u: number) => L + w * u;
  const bott = (cs: string[], u0 = 0.08, passo = 0.09) => cs.forEach((c, i) => bottiglia(F, X(u0 + i * passo), su, z - 0.36, c, 0.95));
  const C = t.legnoC;
  switch (id) {
    case 'prati':
      cassetta(F, X(0.2), y, z + 0.1, 0.72, 0.5, C, (a, b, c, i) => pagnotta(F, a, b, c, 0.92, i % 2 ? '#c87f38' : '#dca050', i));
      // la focaccia grande, tagliata a spicchi, con le spighe
      F.pezzo(rullo(0.34, 0.27, 0.05, 14), X(0.52), y + 0.03, z + 0.1, t.legnoS, no);
      F.pezzo(tornito([[0, 0], [0.29, 0], [0.31, 0.05], [0.26, 0.09], [0, 0.1]], 14, 1, 0.8), X(0.52), y + 0.05, z + 0.1, '#e0a94e', no);
      for (let i = 0; i < 6; i++) F.pezzo(tornito([[0, 0], [0.018, 0.04], [0, 0.13]], 4), X(0.52) + Math.cos(i * 1.05) * 0.08, y + 0.15, z + 0.1 + Math.sin(i * 1.05) * 0.07, '#fff0b0', { rz: Math.PI / 2, ry: -i * 1.05, ombra: false });
      cassetta(F, X(0.83), y, z + 0.1, 0.62, 0.5, C, (a, b, c, i) => F.pezzo(tornito([[0, 0], [0.07, 0.03], [0.075, 0.08], [0.02, 0.12], [0, 0.1]], 8), a, b - 0.02, c, i % 3 ? '#d84a34' : '#a8c04a', no));
      bott(['#f4f0e4', '#e8a83a', '#e8a83a', '#f4f0e4']);
      for (let i = 0; i < 5; i++) F.pezzo(tornito([[0, 0], [0.028, 0.05], [0, 0.2]], 4), X(0.62 + i * 0.05), su, z - 0.36, '#e8c45a', { rz: (i - 2) * 0.12, ombra: false });
      return null;
    case 'bosco':
      cassetta(F, X(0.2), y, z + 0.1, 0.72, 0.5, C, (a, b, c, i) => fungo(F, a, b - 0.02, c, ['#b0703a', '#c89058', '#8a5030'][i % 3], 1.05), 4, 2);
      // castagne nel ceppo cavo, col braciere acceso sotto
      F.pezzo(tornito([[0.2, 0], [0.24, 0.02], [0.24, 0.24], [0.18, 0.25], [0.16, 0.18]], 11), X(0.53), y, z + 0.08, '#6e4a2c', { f: 'legno', ombra: false });
      V.pezzo(tornito([[0.17, 0], [0, 0.02]], 9), X(0.53), y + 0.17, z + 0.08, '#ff8a3a');
      for (let i = 0; i < 10; i++) F.pezzo(masso(i + 3, 0.055, 0.045, 0.05, 9), X(0.53) + Math.cos(i * 2.4) * 0.1 * (i > 1 ? 1 : 0.2), y + 0.21 + (i < 2 ? 0.05 : 0), z + 0.08 + Math.sin(i * 2.4) * 0.1, i % 3 ? '#5e2e1c' : '#8a4a2a', no);
      cassetta(F, X(0.84), y, z + 0.1, 0.6, 0.5, C, (a, b, c, i) => F.pezzo(masso(i, 0.07, 0.065, 0.07, 10), a, b + 0.03, c, i % 2 ? '#c83a34' : '#d86a3a', no));
      bott(['#c8963a', '#7a3a2a', '#c8963a']);
      for (let i = 0; i < 3; i++) F.pezzo(tornito([[0, 0], [0.05, 0.03], [0.06, 0.2], [0.02, 0.28], [0, 0.28]], 7), X(0.6 + i * 0.12), 1.2, z - 0.34, '#9a4a38', no);
      return [X(0.53), 1.2, z];
    case 'palude':
      cassetta(F, X(0.19), y, z + 0.1, 0.66, 0.5, C, (a, b, c, i) => { for (let k = 0; k < 4; k++) F.pezzo(ramo([[a, b - 0.03, c + 0.06], [a + (k - 1.5) * 0.03, b + 0.1, c - 0.08]], [0.016, 0.005], 4), 0, 0, 0, ['#7aa84a', '#5a8a3a', '#a8c070'][(i + k) % 3], no); });
      // il bollitore dell'infuso, con le tazze
      F.pezzo(tornito([[0, 0], [0.17, 0], [0.2, 0.1], [0.12, 0.2], [0.05, 0.23], [0.03, 0.27], [0, 0.28]], 11), X(0.5), y, z + 0.06, '#5a7a5a', { p: { giu: 0.75, su: 1.2 }, ombra: false });
      F.pezzo(ramo([[X(0.5) + 0.16, y + 0.1, z + 0.08], [X(0.5) + 0.25, y + 0.13, z + 0.1], [X(0.5) + 0.3, y + 0.22, z + 0.1]], [0.035, 0.025, 0.02], 6), 0, 0, 0, '#5a7a5a', no);
      F.pezzo(ramo([[X(0.5) - 0.13, y + 0.19, z + 0.06], [X(0.5), y + 0.38, z + 0.06], [X(0.5) + 0.13, y + 0.19, z + 0.06]], [0.014, 0.014, 0.014], 5), 0, 0, 0, '#8a6a3a', no);
      for (let i = 0; i < 3; i++) { F.pezzo(tornito([[0, 0], [0.05, 0], [0.06, 0.09], [0.045, 0.09], [0.04, 0.07]], 8), X(0.62 + i * 0.065), y, z + 0.2 - (i % 2) * 0.14, '#d8ccb0', no); F.pezzo(tornito([[0.045, 0], [0, 0.005]], 8), X(0.62 + i * 0.065), y + 0.075, z + 0.2 - (i % 2) * 0.14, '#9fbf4a', no); }
      for (let i = 0; i < 3; i++) pesce(F, X(0.82 + i * 0.06), y + 0.05, z + 0.08, ['#8a9a7a', '#a8b088'][i % 2], 1);
      bott(['#8ab04a', '#5a9a7a', '#b8a03a', '#8ab04a', '#7a5a9a']);
      return [X(0.5) + 0.3, 1.15, z];
    case 'cimitero':
      cassetta(F, X(0.19), y, z + 0.1, 0.66, 0.5, C, (a, b, c, i) => pagnotta(F, a, b, c, 0.9, '#8a5a34', i * 0.6));
      // pani della veglia: tondi, con la croce chiara, ognuno con la sua candela
      for (let i = 0; i < 4; i++) {
        const a = X(0.42 + i * 0.075), c = z + (i % 2 ? 0.2 : -0.02);
        F.pezzo(tornito([[0, 0], [0.095, 0], [0.105, 0.05], [0.06, 0.1], [0, 0.11]], 10), a, y, c, '#c89a5a', no);
        for (const r of [0, Math.PI / 2]) F.pezzo(blocco(0.15, 0.014, 0.024, 0), a, y + 0.105, c, '#f8ecd0', { ry: r, ombra: false });
      }
      for (const u of [0.38, 0.72]) { F.pezzo(rullo(0.035, 0.035, 0.17, 7), X(u), y + 0.085, z + 0.24, '#f0e6d0', no); V.pezzo(tornito([[0, 0], [0.022, 0.035], [0, 0.1]], 5), X(u), y + 0.175, z + 0.24, '#ffd070'); }
      F.pezzo(rullo(0.2, 0.2, 0.13, 13), X(0.86), y + 0.065, z + 0.06, '#e8c05a', no);
      F.pezzo(rullo(0.14, 0.14, 0.1, 12), X(0.86), y + 0.18, z + 0.04, '#f0d890', no);
      bott(['#6a1e34', '#6a1e34', '#6a1e34', '#a8a08a', '#6a1e34']);
      return null;
    case 'cenere':
      // la griglia: pietra rovente, spiedi e peperoni gonfi
      F.pezzo(blocco(1.0, 0.12, 0.56), X(0.3), y + 0.06, z + 0.06, '#4a4444', { f: 'pietra', ombra: false });
      V.pezzo(blocco(0.86, 0.012, 0.44, 0), X(0.3), y + 0.126, z + 0.06, '#ff6a2a');
      for (let i = 0; i < 9; i++) F.pezzo(blocco(0.024, 0.024, 0.52, 0), X(0.3) - 0.42 + i * 0.105, y + 0.15, z + 0.06, FERRO, no);
      for (let i = 0; i < 4; i++) { const a = X(0.3) - 0.32 + i * 0.2; F.pezzo(tornito([[0, 0], [0.07, 0.01], [0.085, 0.09], [0.06, 0.15], [0, 0.14]], 8), a, y + 0.16, z - 0.03, i % 2 ? '#d8382a' : '#e8882a', no); F.pezzo(rullo(0.012, 0.012, 0.06, 5), a, y + 0.33, z - 0.03, '#5a7a3a', no); V.pezzo(tornito([[0, 0], [0.03, 0.01], [0, 0.03]], 6), a, y + 0.3, z - 0.0, '#ffb04a'); }
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) F.pezzo(blocco(0.1, 0.07, 0.09, 0.02), X(0.3) - 0.24 + k * 0.13, y + 0.18, z + 0.17 + i * 0.1, k % 2 ? '#8a3a24' : '#b05a34', no);
      cassetta(F, X(0.8), y, z + 0.1, 0.74, 0.5, C, (a, b, c, i) => F.pezzo(tornito([[0, 0], [0.05, 0.02], [0.06, 0.09], [0, 0.13]], 7), a, b - 0.02, c, ['#d8382a', '#e8b03a', '#d86a2a'][i % 3], no), 4, 2);
      bott(['#d8a03a', '#c83a2a', '#d8a03a', '#c83a2a']);
      return [X(0.3), 1.25, z];
    case 'dune':
      // cesti di datteri a cono, giare d'acqua fresca, spezie in ciotole
      for (const [u, c] of [[0.12, '#6a3420'], [0.31, '#8a4a24']] as const) {
        F.pezzo(tornito([[0, 0], [0.17, 0], [0.23, 0.13], [0.2, 0.13]], 11), X(u), y, z + 0.1, '#d8b070', no);
        for (let i = 0; i < 15; i++) { const r = i < 8 ? 0.15 : i < 13 ? 0.08 : 0.02, a = i * 0.79; F.pezzo(tornito([[0, -0.05], [0.032, 0], [0, 0.05]], 6), X(u) + Math.cos(a) * r, y + 0.15 + (i < 8 ? 0 : i < 13 ? 0.055 : 0.11), z + 0.1 + Math.sin(a) * r, i % 4 ? c : '#b0683a', { rz: 1.2, ry: a, ombra: false }); }
      }
      ['#d8a02a', '#c84a2a', '#8a9a3a', '#e8d0a0'].forEach((c, i) => { const a = X(0.47 + (i % 2) * 0.09), b = z + (i > 1 ? 0.22 : -0.02); F.pezzo(tornito([[0, 0], [0.07, 0], [0.1, 0.07], [0.09, 0.07]], 9), a, y, b, '#b86a4a', no); F.pezzo(tornito([[0.09, 0], [0, 0.12]], 9), a, y + 0.065, b, c, no); });
      for (let i = 0; i < 3; i++) { F.pezzo(tornito([[0, 0], [0.08, 0], [0.13, 0.13], [0.06, 0.26], [0.08, 0.3], [0.05, 0.3]], 10), X(0.71 + i * 0.105), y, z + 0.1 - (i % 2) * 0.12, i % 2 ? '#3a8a8a' : '#c87a50', no); F.pezzo(tornito([[0.05, 0], [0, 0.004]], 8), X(0.71 + i * 0.105), y + 0.29, z + 0.1 - (i % 2) * 0.12, '#7fd8e0', no); }
      bott(['#58c8c4', '#d8a03a', '#58c8c4', '#b84a5a']);
      return null;
    case 'gelo':
      pentola(F, X(0.3), y, z + 0.06, 0.32, '#c87a34', ['#e8a03a', '#8ab04a', '#d8c08a', '#e8a03a', '#b85a34']);
      ciotole(F, X(0.52), y, z + 0.2, 4, '#9a6a3e');
      ciotole(F, X(0.52), y, z - 0.06, 3, '#8a5a34');
      F.pezzo(tornito([[0.085, 0], [0, 0.006]], 9), X(0.52), y + 0.135, z + 0.2, '#d88a3a', no);
      for (let i = 0; i < 4; i++) pagnotta(F, X(0.66 + (i % 2) * 0.09), y + (i > 2 ? 0.1 : 0), z + 0.22 - Math.floor(i / 2) * 0.2, 0.85, '#8a5630', i);
      for (let i = 0; i < 3; i++) F.pezzo(tornito([[0, 0], [0.05, 0.02], [0.07, 0.12], [0.02, 0.22], [0.035, 0.28], [0, 0.28]], 7), X(0.86) + i * 0.1 - 0.08, y + 0.05, z + 0.06, '#a8583a', { rx: Math.PI / 2 - 0.2, ry: 0.2, ombra: false });
      bott(['#d8a03a', '#f4f0e4', '#d8a03a', '#8ab8d8']);
      return [X(0.3), 1.35, z];
    case 'selva':
      cassetta(F, X(0.19), y, z + 0.1, 0.68, 0.5, C, (a, b, c, i) => fungo(F, a, b - 0.02, c, ['#a8486a', '#7a4a92', '#c8784a'][i % 3], 1.1), 4, 2);
      // spiedi di funghi viola infilati nel ceppo
      F.pezzo(rullo(0.2, 0.16, 0.1, 10), X(0.51), y + 0.05, z + 0.08, '#5e4658', { f: 'legno', ombra: false });
      for (let i = 0; i < 5; i++) { const a = X(0.51) - 0.13 + i * 0.065, b = z + 0.08 + (i % 2) * 0.06 - 0.03; F.pezzo(rullo(0.009, 0.009, 0.46, 4), a, y + 0.32, b, '#e8d8b0', no); for (let k = 0; k < 3; k++) F.pezzo(tornito([[0, 0], [0.05, 0.005], [0.04, 0.045], [0, 0.065]], 7), a, y + 0.22 + k * 0.1, b, k % 2 ? '#c88ae0' : '#8a4ab0', no); }
      for (let i = 0; i < 4; i++) { const a = X(0.72 + (i % 2) * 0.13), b = z + 0.22 - Math.floor(i / 2) * 0.24; F.pezzo(tornito([[0, 0], [0.06, 0], [0.075, 0.1], [0.05, 0.16], [0.05, 0.18], [0, 0.18]], 8), a, y, b, ['#8af0d8', '#d08aff', '#e8a0b8', '#8af0d8'][i], no); F.pezzo(rullo(0.045, 0.045, 0.04, 7), a, y + 0.2, b, '#c8a070', no); }
      bott(['#8a4ab0', '#58c8a4', '#d86a8a', '#8a4ab0']);
      return null;
    case 'porto': {
      // il pescato sul ghiaccio e il cartoccio del fritto col limone
      F.pezzo(blocco(1.24, 0.09, 0.6), X(0.27), y + 0.08, z + 0.08, '#d8ecf4', { rx: 0.16, ombra: false, p: { giu: 0.86, su: 1.06 } });
      for (let i = 0; i < 6; i++) pesce(F, X(0.27) - 0.5 + i * 0.2, y + 0.16, z + 0.08, ['#8fb4c8', '#e0927a', '#7aa0b8', '#c8d0d8'][i % 4], 1.05 + (i % 3) * 0.08, { rx: Math.PI / 2 + 0.16, ry: 0.12 });
      for (let i = 0; i < 7; i++) F.pezzo(masso(i + 30, 0.05, 0.035, 0.05, 7), X(0.27) - 0.56 + i * 0.19, y + 0.13, z + 0.33 - (i % 2) * 0.46, '#f4fcff', no);
      for (let i = 0; i < 3; i++) {
        const a = X(0.6 + i * 0.12), b = z + 0.12;
        F.pezzo(tornito([[0, 0], [0.035, 0], [0.12, 0.26], [0.105, 0.26]], 8), a, y, b, i % 2 ? '#f4ecd8' : '#e8dcc0', no);
        for (let k = 0; k < 6; k++) F.pezzo(masso(k + i * 7, 0.05, 0.035, 0.04, 8), a + Math.cos(k * 1.05) * 0.055, y + 0.27 + (k % 2) * 0.035, b + Math.sin(k * 1.05) * 0.055, k % 3 ? '#e0a03c' : '#c87a2a', no);
        F.pezzo(tornito([[0, -0.012], [0.045, -0.012], [0.045, 0.012], [0, 0.012]], 8), a + 0.03, y + 0.33, b + 0.06, '#f8e050', { rx: 1.1, ombra: false });
      }
      bott(['#d8a03a', '#6a1e34', '#d8a03a', '#7fb8c8']);
      for (let i = 0; i < 4; i++) pesce(F, X(0.52 + i * 0.09), 1.5, z - 0.3, i % 2 ? '#c87a50' : '#a8683e', 0.9, { rx: 0, ry: 1.2 });
      F.pezzo(rullo(0.012, 0.012, 1.0, 4), X(0.655), 1.74, z - 0.3, CORDA, { rz: Math.PI / 2, ombra: false });
      return null;
    }
    case 'valico':
      pentola(F, X(0.24), y, z + 0.06, 0.29, '#b8783a', ['#e8883a', '#e8dcc0', '#8a5aa0', '#e8883a']);
      ciotole(F, X(0.42), y, z + 0.18, 4, '#8a7a68');
      cassetta(F, X(0.63), y, z + 0.1, 0.62, 0.5, C, (a, b, c, i) => { F.pezzo(tornito([[0, 0], [0.045, 0.16], [0, 0.18]], 6), a, b, c + 0.07, ['#e8783a', '#e8dcc0', '#a04a6a'][i % 3], { rx: -Math.PI / 2 + 0.3, ombra: false }); F.pezzo(ramo([[a, b + 0.03, c - 0.1], [a, b + 0.08, c - 0.17]], [0.02, 0.006], 4), 0, 0, 0, '#6a9a4a', no); }, 5, 1);
      F.pezzo(rullo(0.19, 0.19, 0.14, 13), X(0.88), y + 0.07, z + 0.08, '#e0b050', no);
      F.pezzo(blocco(0.16, 0.1, 0.12, 0.02), X(0.88), y + 0.19, z + 0.08, '#f0d890', { ry: 0.5, ombra: false });
      bott(['#6a1e34', '#6a1e34', '#a8a08a']);
      for (let i = 0; i < 4; i++) pagnotta(F, X(0.52 + i * 0.12), su, z - 0.35, 0.8, '#b8783a', 0);
      return [X(0.24), 1.3, z];
    case 'sudest':
      // il samovar del guado, tazze coi sassolini, mele e pesce di fiume
      F.pezzo(tornito([[0, 0], [0.12, 0], [0.08, 0.05], [0.17, 0.14], [0.18, 0.3], [0.1, 0.38], [0.06, 0.46], [0, 0.47]], 12), X(0.5), y, z + 0.02, '#c88a4a', { p: { giu: 0.75, su: 1.25 }, ombra: false });
      F.pezzo(ramo([[X(0.5), y + 0.16, z + 0.18], [X(0.5), y + 0.15, z + 0.28]], [0.025, 0.02], 6), 0, 0, 0, '#e0b050', no);
      for (let i = 0; i < 4; i++) { const a = X(0.36 + i * 0.093), b = z + 0.28; F.pezzo(tornito([[0, 0], [0.045, 0], [0.062, 0.07], [0.048, 0.07], [0.04, 0.055]], 8), a, y, b, '#e8f0ec', no); F.pezzo(tornito([[0.045, 0], [0, 0.004]], 8), a, y + 0.058, b, '#a8c860', no); }
      cassetta(F, X(0.16), y, z + 0.1, 0.62, 0.5, C, (a, b, c, i) => F.pezzo(masso(i + 9, 0.075, 0.07, 0.07, 10), a, b + 0.03, c, i % 2 ? '#a8c04a' : '#d85a3a', no));
      for (let i = 0; i < 4; i++) pesce(F, X(0.76 + i * 0.065), y + 0.05, z + 0.08, i % 2 ? '#88b0a0' : '#b8c8a8', 1.05);
      // il barattolo dei sassolini di Zita
      F.pezzo(tornito([[0, 0], [0.09, 0], [0.095, 0.2], [0.075, 0.23], [0, 0.23]], 9), X(0.75), su, z - 0.36, '#a8d8d0', no);
      bott(['#7ab88a', '#5aa8a0', '#d8c060', '#7ab88a']);
      return [X(0.5), 1.35, z];
    case 'sudovest':
      // frittelle impilate sul ceppo, col miele che cola
      F.pezzo(rullo(0.26, 0.26, 0.12, 12), X(0.5), y + 0.06, z + 0.08, '#8a5a34', { f: 'legno', ombra: false });
      for (let i = 0; i < 9; i++) { const k = i < 5 ? 0 : i < 8 ? 1 : 2, a = i * 1.257, r = k === 0 ? 0.14 : k === 1 ? 0.08 : 0; F.pezzo(tornito([[0.03, 0], [0.085, 0.005], [0.09, 0.03], [0.03, 0.05]], 10), X(0.5) + Math.cos(a) * r, y + 0.12 + k * 0.05, z + 0.08 + Math.sin(a) * r, i % 3 ? '#d8963c' : '#c07a2c', no); }
      F.pezzo(masso(4, 0.08, 0.03, 0.07, 9), X(0.5), y + 0.28, z + 0.08, '#f8c040', no);
      cassetta(F, X(0.17), y, z + 0.1, 0.66, 0.5, C, (a, b, c, i) => F.pezzo(masso(i + 9, 0.075, 0.07, 0.07, 10), a, b + 0.03, c, i % 3 ? '#d8482e' : '#e8a83a', no));
      cassetta(F, X(0.83), y, z + 0.1, 0.62, 0.5, C, (a, b, c, i) => F.pezzo(tornito([[0, 0], [0.045, 0.02], [0.05, 0.06], [0, 0.12]], 8), a, b - 0.02, c, i % 2 ? '#f0e0c8' : '#e8c8a0', no), 4, 2);
      bott(['#e8a83a', '#e8a83a', '#f4f0e4', '#c8963a']);
      return null;
  }
}

/** Cuoce una mesh qualsiasi dentro la mesh ferma dell'avamposto (o in quella delle luci, se brilla). */
function cuoci(F: Forme, V: Forme, o: THREE.Object3D, M: THREE.Matrix4) {
  o.updateMatrixWorld(true);
  const m4 = new THREE.Matrix4();
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    const own = g.getAttribute('color') as THREE.BufferAttribute | undefined;
    const forte = mat.emissive && mat.emissive.getHex() !== 0 && mat.emissiveIntensity >= 0.8;
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', g.getAttribute('position'));
    q.setAttribute('normal', g.getAttribute('normal'));
    g = q;
    m4.multiplyMatrices(M, m.matrixWorld);
    g.applyMatrix4(m4);
    const nr = g.getAttribute('normal'), n3 = nr.count, col = new Float32Array(n3 * 3);
    for (let i = 0; i < n3; i++) {
      // i metalli qui non riflettono: si dipinge la luce dall'alto, come sugli altri pezzi
      const l = forte ? 1 : 0.9 + nr.getY(i) * 0.14 + nr.getZ(i) * 0.12;
      col[i * 3] = mat.color.r * l * (own && mat.vertexColors ? own.getX(i) : 1);
      col[i * 3 + 1] = mat.color.g * l * (own && mat.vertexColors ? own.getY(i) : 1);
      col[i * 3 + 2] = mat.color.b * l * (own && mat.vertexColors ? own.getZ(i) : 1);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (forte) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n3 * 2), 2));
      V.parts.push(g);
    } else {
      fascia(g, 'liscio');
      F.parts.push(g);
    }
  });
}

/** Rastrelliera 2×1: le due armi del posto, vere, appese su un pannello rivestito. */
export function rastrelliera(F: Forme, V: Forme, t: Tinte, id: AvampostoId, p: Pezzo) {
  const x = p.x + p.w / 2, z = p.y + 0.5, w = p.w - 0.14, H = 1.86, rx = -0.2;
  const zf = z - 0.12;
  // telaio inclinato all'indietro, coi piedi larghi
  const at = (y: number, dz = 0): [number, number] => [0.12 + y * Math.cos(rx) + dz * Math.sin(-rx), zf + 0.12 - y * Math.sin(-rx) + dz * Math.cos(rx)];
  const pan = (dy: number, h: number, ww: number, d: number, c: string, dz: number, o: Posa = {}) => { const [yy, zz] = at(dy, dz); F.pezzo(blocco(ww, h, d, Math.min(0.02, d * 0.2)), x, yy, zz, c, { rx, ...o }); };
  pan(H / 2, H - 0.16, w - 0.12, 0.05, t.legnoS, 0, { f: 'legno' });
  for (const q of [-1, 0, 1]) {
    const [y0, z0] = at(H / 2);
    F.pezzo(blocco(0.1, H, 0.12, 0.02), x + q * (w / 2 - 0.02), y0, z0 + 0.015, q ? t.legno : t.legnoC, { rx, f: 'legno' });
  }
  for (const q of [-1, 1]) F.asse(0.13, 0.1, 0.82, x + q * (w / 2 - 0.02), 0.05, z - 0.02, t.legnoS);
  pan(H - 0.03, 0.12, w + 0.14, 0.16, t.legnoC, 0.02, { f: 'legno' });
  pan(0.1, 0.1, w, 0.16, t.legnoC, 0.02, { f: 'legno' });
  if (t.neve) pan(H + 0.06, 0.08, w + 0.08, 0.17, '#eef4fa', 0.02);
  // tettuccio di tela corto, per la pioggia: resta dietro alla testa delle armi
  const armi = ARMI_AVAMPOSTI.filter((a) => a.from.kind === 'avamposto' && a.from.posto === id).slice(0, 2);
  armi.forEach((a, i) => {
    const cx = x + (i ? 1 : -1) * (w / 4);
    const [yy, zz] = at(H / 2, 0.035);
    F.pezzo(blocco(w / 2 - 0.16, H - 0.34, 0.02, 0), cx, yy, zz, i ? t.tela2 : t.tela, { rx, ombra: false, p: { giu: 0.7, su: 0.92 } });
    const { obj } = buildWeapon(a);
    const G = new THREE.Group();
    G.add(obj);
    // gli archi vivono nel piano y-z: si girano di fianco; le aste stanno a testa in su
    const box0 = new THREE.Box3().setFromObject(obj), s0 = box0.getSize(new THREE.Vector3());
    if (s0.z > s0.x * 1.3 && a.cls === 'freccia' && s0.x < 0.2) obj.rotation.y = Math.PI / 2;
    if (['remo', 'lanterna', 'badile', 'campana', 'turibolo', 'alabarda', 'conchiglia', 'cappello', 'totem', 'bipenne', 'piccone', 'roncola', 'correggiato'].includes(a.sagoma!)) obj.rotation.z = Math.PI;
    G.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(G), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const k = Math.min((H - 0.3) / s.y, (w / 2 - 0.1) / s.x, 1.9);
    const [ay, az] = at(H / 2 + 0.02, 0.06 + (s.z * k) / 2);
    const M = new THREE.Matrix4().compose(new THREE.Vector3(cx, ay, az), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    cuoci(F, V, G, M);
    G.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) m.geometry.dispose(), (m.material as THREE.Material).dispose(); });
    // i due pioli che la reggono e il cartellino d'oro
    for (const q of [-1, 1]) { const [py, pz] = at(H / 2 - 0.2, 0.1); F.pezzo(rullo(0.018, 0.018, 0.16, 5), cx + q * Math.min(0.09, s.x * k * 0.3), py, pz, t.legnoC, { rx: Math.PI / 2 + rx, ombra: false }); }
    const [ty, tz] = at(0.24, 0.07);
    F.pezzo(blocco(0.3, 0.12, 0.03, 0), cx, ty, tz, ORO, { rx, ombra: false });
  });
}

/** Il banco dei sei mestieri in più, 2×1. */
export function merce(F: Forme, V: Forme, t: Tinte, id: AvampostoId, p: Pezzo) {
  const x = p.x + p.w / 2, z = p.y + 0.5, w = p.w - 0.2;
  const chi = (Object.keys(SPECIALI) as SpecialeId[]).find((k) => SPECIALI[k] === id);
  const piano = (y: number, tela?: string) => {
    for (let i = 0; i < 3; i++) F.asse(w, 0.06, 0.25, x, y, z - 0.25 + i * 0.25, i % 2 ? t.legnoC : t.legno);
    for (const q of [-1, 1]) for (const e of [-1, 1]) F.pezzo(ramo([[x + q * (w / 2 - 0.06), 0, z + e * 0.32], [x + q * (w / 2 - 0.12), y, z + e * 0.24]], [0.045, 0.04], 6), 0, 0, 0, t.legnoS, { f: 'legno' });
    if (tela) {
      F.pezzo(blocco(w + 0.04, 0.025, 0.72, 0), x, y + 0.045, z, tela, { ombra: false });
      F.pezzo(blocco(w + 0.04, 0.36, 0.025, 0), x, y - 0.13, z + 0.37, tela, { ombra: false, p: { giu: 0.75, su: 1.05 } });
      F.pezzo(blocco(w + 0.05, 0.05, 0.03, 0), x, y - 0.29, z + 0.375, ORO, no);
    }
  };
  /** asta alta con la tenda corta dietro: si vede da lontano che è un banco */
  const fondale = (a: string, b: string) => {
    for (const q of [-1, 1]) F.pezzo(tornito([[0.05, -0.05], [0.045, 0.1], [0.04, 1.86]], 7), x + (q * w) / 2, 0, z - 0.42, t.legnoS, { f: 'legno' });
    tettoia(F, x, w + 0.2, z - 0.7, 1.92, z - 0.14, 1.78, a, b);
  };
  switch (chi) {
    case 'semi': {
      fondale('#6a9a4a', '#f0e8c8');
      [['#e8b03a', 0.95], ['#d85a3a', 0.8], ['#6a8a3a', 0.9], ['#f0e0b0', 0.8]].forEach(([c, s], i) => sacco(F, x - w / 2 + 0.24 + i * 0.46, z + 0.24 - (i % 2) * 0.06, s as number, '#cbb27a', c as string));
      // piantine nei vasi, sulla mensola
      F.asse(w, 0.06, 0.32, x, 0.72, z - 0.24, t.legnoC);
      for (const q of [-1, 1]) F.asse(0.07, 0.7, 0.26, x + q * (w / 2 - 0.08), 0.35, z - 0.24, t.legnoS);
      for (let i = 0; i < 5; i++) {
        const a = x - w / 2 + 0.2 + i * 0.35, b = z - 0.22;
        F.pezzo(tornito([[0, 0], [0.07, 0], [0.1, 0.13], [0.11, 0.13], [0.11, 0.16], [0.08, 0.16]], 8), a, 0.75, b, '#b8643e', no);
        for (let k = 0; k < 5; k++) F.pezzo(tornito([[0, 0], [0.035, 0.08], [0, 0.2]], 4, 1, 0.35), a, 0.88, b, k % 2 ? '#5a9a3a' : '#7ab84a', { rx: 0.45, ry: k * 1.257, ord: 'YXZ', ombra: false });
        F.pezzo(masso(i + 2, 0.055, 0.05, 0.055, 9), a, 1.08, b, ['#d85a7a', '#f0c040', '#e8f0f4', '#d85a3a', '#8a6ad0'][i], no);
      }
      break;
    }
    case 'mangimi': {
      fondale('#c88a34', '#f0e0b8');
      // balla di fieno, sacco di bocconcini a osso, cesto di mele, finimenti appesi
      F.pezzo(blocco(0.72, 0.46, 0.5, 0.05), x - 0.5, 0.23, z + 0.02, '#d8b04a', { f: 'legno', p: { giu: 0.75, su: 1.15 } });
      for (const q of [-0.18, 0.18]) F.pezzo(blocco(0.03, 0.475, 0.515, 0), x - 0.5 + q, 0.23, z + 0.02, '#a87a34', no);
      for (let i = 0; i < 9; i++) F.pezzo(ramo([[x - 0.75 + i * 0.065, 0.45, z - 0.1 + (i % 3) * 0.12], [x - 0.78 + i * 0.075, 0.56, z - 0.06 + (i % 3) * 0.12]], [0.01, 0.004], 3), 0, 0, 0, '#f0d070', no);
      const osso = (a: number, b: number, c: number, ry: number) => { F.pezzo(rullo(0.02, 0.02, 0.15, 6), a, b, c, '#f0e6cc', { rz: Math.PI / 2, ry, ombra: false }); for (const q of [-1, 1]) for (const e of [-1, 1]) F.pezzo(masso(3, 0.03, 0.028, 0.03, 8), a + Math.cos(ry) * q * 0.075 + Math.sin(ry) * e * 0.02, b, c - Math.sin(ry) * q * 0.075 + Math.cos(ry) * e * 0.02, '#f0e6cc', no); };
      sacco(F, x + 0.16, z + 0.12, 1.15, '#b8925a', '#8a5a34');
      for (let i = 0; i < 5; i++) osso(x + 0.16 + Math.cos(i * 1.3) * 0.09, 0.47 + (i % 2) * 0.04, z + 0.12 + Math.sin(i * 1.3) * 0.08, i * 0.9);
      F.pezzo(tornito([[0, 0], [0.2, 0], [0.25, 0.24], [0.22, 0.24]], 11), x + 0.66, 0, z + 0.12, '#a8743e', {});
      for (let i = 0; i < 9; i++) F.pezzo(masso(i, 0.075, 0.07, 0.075, 10), x + 0.66 + Math.cos(i * 0.9) * 0.13 * (i < 7 ? 1 : 0.3), 0.24 + (i > 6 ? 0.07 : 0), z + 0.12 + Math.sin(i * 0.9) * 0.13 * (i < 7 ? 1 : 0.3), i % 3 ? '#d8432e' : '#a8c04a', no);
      F.pezzo(rullo(0.018, 0.018, w, 5), x, 1.42, z - 0.4, t.legnoC, { rz: Math.PI / 2, ombra: false });
      ['#c8342a', '#2c94a0', '#e8b03a', '#7a4ab0'].forEach((c, i) => { const a = x - 0.6 + i * 0.4; F.pezzo(new THREE.TorusGeometry(0.12, 0.026, 5, 14), a, 1.29, z - 0.36, c, no); F.pezzo(masso(2, 0.035, 0.035, 0.03, 8), a, 1.16, z - 0.34, ORO, no); });
      break;
    }
    case 'pesca': {
      // la barca-banco: canne in fila, secchi di esche, galleggianti e rocchetti di lenza
      piano(0.62, '#3a6a8a');
      F.pezzo(tornito([[0, 0], [0.23, 0], [0.27, 0.3], [0.23, 0.62], [0.19, 0.62], [0.2, 0.5]], 11), x - w / 2 + 0.12, 0, z - 0.36, t.legnoC, { f: 'legno' });
      for (let i = 0; i < 5; i++) { const a = x - w / 2 + 0.12 + (i - 2) * 0.05; F.pezzo(ramo([[a, 0.1, z - 0.36], [a + (i - 1) * 0.1, 1.5, z - 0.4], [a + (i - 1) * 0.24, 2.25, z - 0.34]], [0.024, 0.016, 0.006], 5), 0, 0, 0, i % 2 ? '#c8a45a' : '#8a5a34', { f: 'legno' }); }
      F.pezzo(tornito([[0, 0], [0.14, 0], [0.17, 0.2], [0.15, 0.2], [0.14, 0.16]], 11), x - 0.35, 0.68, z + 0.06, '#8a98a4', no);
      for (let i = 0; i < 9; i++) F.pezzo(ramo([[x - 0.43 + (i % 3) * 0.07, 0.83, z - 0.02 + Math.floor(i / 3) * 0.06], [x - 0.4 + (i % 3) * 0.07, 0.9, z + Math.floor(i / 3) * 0.06], [x - 0.36 + (i % 3) * 0.07, 0.85, z + 0.03 + Math.floor(i / 3) * 0.05]], [0.016, 0.018, 0.012], 5), 0, 0, 0, i % 2 ? '#d87a6a' : '#b8584a', no);
      F.pezzo(tornito([[0, 0], [0.1, 0], [0.11, 0.14], [0.09, 0.16], [0, 0.16]], 9), x + 0.03, 0.68, z + 0.08, '#a8d8e0', no);
      for (let i = 0; i < 4; i++) V.pezzo(masso(i, 0.025, 0.025, 0.025, 7), x + 0.03 + Math.cos(i * 1.6) * 0.06, 0.86 + (i % 2) * 0.03, z + 0.08 + Math.sin(i * 1.6) * 0.06, '#d8ff8a');
      for (let i = 0; i < 4; i++) { const a = x + 0.27 + (i % 2) * 0.13, b = z - 0.1 + Math.floor(i / 2) * 0.26; F.pezzo(tornito([[0, 0], [0.055, 0.05], [0.055, 0.06], [0, 0.13]], 9), a, 0.68, b, '#f4f0e8', no); F.pezzo(tornito([[0.056, 0], [0, 0.075]], 9), a, 0.74, b, '#d83a2e', no); }
      for (let i = 0; i < 2; i++) { const b = z - 0.12 + i * 0.28; F.pezzo(rullo(0.075, 0.075, 0.1, 10), x + 0.68, 0.73, b, i ? '#58c8c4' : '#e8dcc0', no); for (const q of [0, 0.1]) F.pezzo(rullo(0.095, 0.095, 0.018, 10), x + 0.68, 0.69 + q, b, t.legnoS, no); }
      break;
    }
    case 'forgia': {
      piano(0.6);
      // lingotti a piramide, cristalli in cassetta, la bilancia e la gemma del giorno sul cuscino
      const ling = (a: number, b: number, c: number, col: string) => F.pezzo(blocco(0.24, 0.085, 0.12, 0.02), a, b, c, col, { ombra: false, p: { giu: 0.8, su: 1.25 } });
      for (let i = 0; i < 6; i++) ling(x - 0.62 + (i < 3 ? 0 : 0.0) + (i % 3) * 0.0, 0.67 + (i < 3 ? 0 : 0.085), z - 0.2 + (i % 3) * 0.16, i < 3 ? '#8a7468' : '#a89080');
      for (let i = 0; i < 6; i++) ling(x - 0.32, 0.67 + (i < 3 ? 0 : 0.085), z - 0.2 + (i % 3) * 0.16, i < 3 ? '#c8d0dc' : '#e4eaf2');
      for (let i = 0; i < 3; i++) ling(x - 0.47, 0.84, z - 0.18 + i * 0.16, '#3c3844');
      for (let i = 0; i < 6; i++) F.pezzo(cristallo(0.045, 0.2 + (i % 3) * 0.07, i), x + 0.03 + (i % 3) * 0.1, 0.62, z - 0.12 + Math.floor(i / 3) * 0.2, i % 2 ? '#d8ecf4' : '#a890f0', { rz: ((i % 3) - 1) * -0.25, rx: 0.15, ombra: false });
      F.pezzo(blocco(0.4, 0.07, 0.5, 0), x + 0.13, 0.64, z, t.legnoS, { f: 'legno', ombra: false });
      F.pezzo(rullo(0.018, 0.018, 0.5, 6), x + 0.58, 0.88, z - 0.1, ORO, no);
      F.pezzo(rullo(0.012, 0.012, 0.44, 5), x + 0.58, 1.12, z - 0.1, ORO, { rz: Math.PI / 2 + 0.14, ombra: false });
      for (const q of [-1, 1]) { F.pezzo(ramo([[x + 0.58 + q * 0.21, 1.12 - q * 0.03, z - 0.1], [x + 0.58 + q * 0.21, 0.9 - q * 0.03, z - 0.1]], [0.006, 0.006], 3), 0, 0, 0, CORDA, no); F.pezzo(tornito([[0, 0], [0.09, 0.03], [0.1, 0.045], [0, 0.02]], 9), x + 0.58 + q * 0.21, 0.87 - q * 0.03, z - 0.1, ORO, no); }
      F.pezzo(blocco(0.24, 0.08, 0.2, 0.03), x + 0.6, 0.67, z + 0.2, '#7a2434', no);
      V.pezzo(tornito([[0, 0], [0.07, 0.07], [0.045, 0.11], [0, 0.11]], 6), x + 0.6, 0.71, z + 0.2, '#ff5a6a');
      // carretto di minerale accanto, basso
      for (let i = 0; i < 7; i++) F.pezzo(masso(i + 11, 0.12, 0.1, 0.11, 11), x - 0.55 + i * 0.18, 0.08, z + 0.42 - (i % 2) * 0.05, i % 3 ? '#5a5054' : '#8a5a44', { f: 'pietra' });
      break;
    }
    case 'accessori': {
      fondale('#7a3a8a', '#ffd86a');
      piano(0.62, '#4a2a5a');
      // busti di velluto con le collane, anelli sui coni, uno scrigno aperto
      for (const [i, a] of [-0.6, -0.18].entries()) {
        F.pezzo(tornito([[0, 0], [0.09, 0], [0.04, 0.04], [0.1, 0.13], [0.12, 0.24], [0.045, 0.31], [0.05, 0.37], [0, 0.39]], 10), x + a, 0.67, z - 0.04, i ? '#e8dcc8' : '#2e2440', no);
        F.pezzo(new THREE.TorusGeometry(0.082, 0.014, 5, 14), x + a, 0.93, z + 0.035, ORO, { rx: 0.5, ombra: false });
        V.pezzo(tornito([[0, 0], [0.032, 0.035], [0, 0.07]], 6), x + a, 0.79, z + 0.085, i ? '#6af0e0' : '#ff6a8a');
      }
      for (let i = 0; i < 4; i++) { const a = x + 0.12 + i * 0.12, b = z + 0.2 - (i % 2) * 0.12; F.pezzo(tornito([[0, 0], [0.045, 0], [0, 0.16]], 8), a, 0.67, b, '#f0e4d0', no); F.pezzo(new THREE.TorusGeometry(0.03, 0.01, 4, 10), a, 0.73, b, ORO, { rx: Math.PI / 2, ombra: false }); V.pezzo(masso(1, 0.018, 0.018, 0.018, 7), a, 0.74, b + 0.032, ['#ff5a5a', '#6ab8ff', '#8af07a', '#ffd86a'][i]); }
      F.pezzo(blocco(0.4, 0.18, 0.26, 0.03), x + 0.62, 0.76, z - 0.04, '#7a3a24', { f: 'legno', ombra: false });
      F.pezzo(blocco(0.4, 0.24, 0.05, 0.02), x + 0.62, 0.95, z - 0.2, '#8a4a2a', { rx: -0.35, f: 'legno', ombra: false });
      F.pezzo(blocco(0.42, 0.03, 0.28, 0), x + 0.62, 0.79, z - 0.04, ORO, no);
      for (let i = 0; i < 9; i++) F.pezzo(rullo(0.035, 0.035, 0.016, 8), x + 0.5 + (i % 4) * 0.08, 0.87 + (i > 5 ? 0.02 : 0), z - 0.12 + Math.floor(i / 4) * 0.08, '#ffd75a', { rx: 0.3 * (i % 3), ombra: false });
      break;
    }
    case 'ventura': {
      piano(0.6, '#8a3a2a');
      // mappa aperta con la croce, rotoli, bombe, tagliola e fiaschi d'olio; pala e piccone di lato
      F.pezzo(blocco(0.56, 0.012, 0.42, 0), x - 0.42, 0.665, z + 0.06, '#ecdcb0', { ry: 0.12, ombra: false });
      for (const r of [0.6, -0.97]) F.pezzo(blocco(0.13, 0.012, 0.025, 0), x - 0.32, 0.678, z + 0.12, '#c82a22', { ry: r, ombra: false });
      for (let i = 0; i < 5; i++) F.pezzo(blocco(0.05, 0.01, 0.014, 0), x - 0.6 + i * 0.055, 0.676, z - 0.02 + Math.sin(i * 1.4) * 0.04, '#7a5a34', { ry: i, ombra: false });
      for (let i = 0; i < 3; i++) { F.pezzo(rullo(0.035, 0.035, 0.38, 8), x - 0.46 + i * 0.09, 0.7 + (i === 1 ? 0.055 : 0), z - 0.24, '#e0cc98', { rz: Math.PI / 2, ry: 0.1, ombra: false }); F.pezzo(rullo(0.038, 0.038, 0.04, 8), x - 0.46 + i * 0.09, 0.7 + (i === 1 ? 0.055 : 0), z - 0.24, '#c82a22', { rz: Math.PI / 2, ry: 0.1, ombra: false }); }
      for (let i = 0; i < 4; i++) { const a = x + 0.08 + (i % 2) * 0.2, b = z - 0.14 + Math.floor(i / 2) * 0.24; F.pezzo(tornito([[0, 0], [0.07, 0.03], [0.09, 0.09], [0.07, 0.15], [0.03, 0.175], [0.03, 0.2], [0, 0.2]], 10), a, 0.66, b, '#2e2c34', { p: { giu: 0.8, su: 1.5 }, ombra: false }); F.pezzo(ramo([[a, 0.85, b], [a + 0.03, 0.91, b], [a + 0.07, 0.93, b]], [0.01, 0.009, 0.008], 4), 0, 0, 0, CORDA, no); V.pezzo(masso(i, 0.018, 0.02, 0.018, 7), a + 0.075, 0.935, b, '#ffb03a'); }
      F.pezzo(new THREE.TorusGeometry(0.13, 0.016, 4, 14), x + 0.62, 0.69, z + 0.12, '#8a909a', { rx: Math.PI / 2, ombra: false });
      for (let i = 0; i < 10; i++) { const a = i * 0.628; F.pezzo(tornito([[0.02, 0], [0, 0.075]], 4), x + 0.62 + Math.cos(a) * 0.13, 0.69, z + 0.12 + Math.sin(a) * 0.13, '#c8d0da', no); }
      for (let i = 0; i < 2; i++) bottiglia(F, x + 0.56 + i * 0.16, 0.66, z - 0.2, i ? '#c87a2a' : '#8a9aa8', 1);
      F.pezzo(ramo([[x + w / 2 + 0.02, 0, z + 0.3], [x + w / 2 - 0.05, 1.35, z - 0.35]], [0.026, 0.024], 6), 0, 0, 0, t.legnoC, { f: 'legno' });
      F.pezzo(blocco(0.2, 0.28, 0.035, 0.01), x + w / 2 - 0.055, 1.42, z - 0.38, '#a8b0bc', { rx: -0.4 });
      break;
    }
  }
}
