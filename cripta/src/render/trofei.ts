// I cimeli della sala dei trofei (game/sala.ts): teste e reliquie dei boss sui piedistalli, i pesci
// leggendari sulla parete, le armi sulla rastrelliera, lo stendardo dei campioni e la vetrina delle
// imprese. Tutto ciò che è fermo finisce in tre mesh (solido, metallo, luce): la stanza piena costa
// quasi quanto quella vuota.
import * as THREE from 'three';
import { FISH_DEF, sizeK } from '../game/fish';
import { POSTI_SALA, SOGLIE_CAMPIONI, type SalaData } from '../game/sala';
import { ARMA_BY_ID } from '../game/weapons';
import { TROPHIES } from '../game/bestiary';
import { Forme, blocco, condivisiMat, cristallo, luceMat, masso, ramo, rifinisci, rullo, tornito, type Posa } from './forme';
import { buildWeapon } from './models';

type P3 = [number, number, number];
const LEGNO = '#6a4428', LEGNO_S = '#3e2616', LEGNO_C = '#946a44', OTTONE = '#d0a848', PIETRA = '#8f887c', PIETRA_C = '#b4ac9c', VELLUTO = '#7a2436';
/** bronzo, argento, oro: il bordo del piedistallo cambia con le vittorie */
const GRADI = ['#a8703c', '#b8a070', '#c8ccd4', '#dfe6ee', '#f0c040', '#ffd75a'];

/** Banco di montaggio: un'origine e una scala, tre mesh in cui finisce tutto. */
class Banco {
  solido = new Forme();
  metallo = new Forme();
  luce = new Forme(true);
  private o: P3 = [0, 0, 0];
  private k = 1;
  da(x: number, y: number, z: number, k = 1) {
    this.o = [x, y, z];
    this.k = k;
    return this;
  }
  private put(F: Forme, g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rx: number, ry: number, rz: number, o: Posa) {
    const q = g.index ? g.toNonIndexed() : g;
    if (this.k !== 1) q.scale(this.k, this.k, this.k);
    F.pezzo(q, this.o[0] + x * this.k, this.o[1] + y * this.k, this.o[2] + z * this.k, c, { rx, ry, rz, ...o });
  }
  s(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o: Posa = {}) {
    this.put(this.solido, g, c, x, y, z, rx, ry, rz, o);
  }
  m(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o: Posa = {}) {
    this.put(this.metallo, g, c, x, y, z, rx, ry, rz, o);
  }
  l(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.put(this.luce, g, c, x, y, z, rx, ry, rz, {});
  }
  /** corno o zanna: tubo che si stringe */
  corno(c: string, pts: P3[], r: number[], seg = 6) {
    this.s(ramo(pts, r, seg), c);
  }
}

const occhio = () => new THREE.OctahedronGeometry(0.05, 0);
const S2 = [-1, 1] as const;

/** Ogni cimelio poggia su y = 0, guarda verso +z ed è largo circa 0,9. */
const CIMELI: Record<string, (B: Banco) => void> = {
  // Re dei Ratti: muso lungo, orecchie rosa, baffi, corona storta
  'boss-ratto'(B) {
    const c = '#6b5b4f', s = '#54463c';
    B.s(masso(3, 0.3, 0.29, 0.3, 20), c, 0, 0.3, -0.05);
    B.s(tornito([[0, 0], [0.19, 0.02], [0.15, 0.2], [0.07, 0.34], [0, 0.37]], 8), c, 0, 0.24, 0.12, Math.PI / 2 + 0.12, 0, 0);
    B.s(masso(5, 0.06, 0.05, 0.05, 10), '#e08a92', 0, 0.2, 0.5);
    for (const x of S2) {
      B.s(tornito([[0, 0], [0.13, 0.01], [0.15, 0.05], [0.11, 0.07], [0, 0.05]], 9), s, x * 0.27, 0.5, -0.06, Math.PI / 2 - 0.2, x * 0.35, 0);
      B.s(tornito([[0, 0], [0.09, 0.005], [0, 0.02]], 8), '#d88a94', x * 0.28, 0.5, 0.01, Math.PI / 2 - 0.2, x * 0.35, 0);
      B.s(blocco(0.13, 0.05, 0.09, 0.02), s, x * 0.12, 0.42, 0.2, 0.2, 0, x * 0.25);
      B.l(occhio(), '#ff4a4a', x * 0.13, 0.36, 0.22);
      for (const q of [-0.1, 0.05, 0.2]) B.s(ramo([[x * 0.06, 0.18, 0.44], [x * 0.24, 0.19 + q * 0.4, 0.5], [x * 0.38, 0.16 + q, 0.46]], [0.008, 0.006, 0.002], 3), '#d8d0c0', 0, 0, 0, 0, 0, 0, { ombra: false });
      B.s(blocco(0.035, 0.09, 0.02, 0), '#f4ecd0', x * 0.022, 0.1, 0.46);
    }
    corona(B, 0.03, 0.55, -0.06, 0.2, '#ffd166', -0.14);
  },
  // Regina delle Volte: capo nero lucido, otto occhi, cheliceri d'osso, tela
  'boss-ragno'(B) {
    const c = '#33233a', s = '#241829';
    B.s(masso(7, 0.36, 0.28, 0.32, 22), c, 0, 0.34, -0.06);
    B.s(masso(9, 0.24, 0.18, 0.18, 16), s, 0, 0.26, 0.2);
    for (const [x, y, r] of [[0.08, 0.36, 1.3], [0.2, 0.4, 1], [0.13, 0.48, 0.8], [0.27, 0.32, 0.7]] as P3[]) for (const q of S2) B.l(new THREE.OctahedronGeometry(0.045 * r, 0), '#ff2a5c', q * x, y, 0.32 - x * 0.45);
    for (const q of S2) {
      B.s(ramo([[q * 0.1, 0.24, 0.32], [q * 0.17, 0.1, 0.42], [q * 0.08, -0.02, 0.42]], [0.07, 0.055, 0.01], 6), '#e8dcc4');
      // due zampe spezzate che escono dal bordo
      B.corno(s, [[q * 0.28, 0.32, -0.05], [q * 0.52, 0.56, 0], [q * 0.6, 0.12, 0.12], [q * 0.62, 0.0, 0.16]], [0.055, 0.045, 0.03, 0.01], 5);
      for (const z of [-0.16, 0.02]) B.corno('#e8dcc4', [[q * 0.12, 0.56, z], [q * 0.16, 0.74, z - 0.03]], [0.035, 0.004], 5);
    }
    B.s(masso(2, 0.1, 0.05, 0.12, 12), '#c0185a', 0, 0.62, -0.08);
  },
  // Cavaliere d'Ossa: elmo nero spaccato, corna d'osso, mezzo teschio che guarda
  'boss-cavaliere'(B) {
    B.s(masso(4, 0.24, 0.26, 0.24, 20), '#e4dcc6', -0.07, 0.32, 0.12);
    B.s(blocco(0.22, 0.12, 0.17, 0.04), '#d6ccb2', -0.04, 0.12, 0.17);
    for (let i = 0; i < 5; i++) B.s(blocco(0.028, 0.06, 0.02, 0), '#fffaf0', -0.12 + i * 0.04, 0.17, 0.27);
    B.s(blocco(0.1, 0.09, 0.05, 0.02), '#1a1216', -0.14, 0.34, 0.31);
    B.l(occhio(), '#ff3a3a', -0.14, 0.34, 0.335);
    // l'elmo copre l'altra metà e la nuca
    B.m(tornito([[0.3, 0], [0.31, 0.22], [0.25, 0.42], [0.1, 0.53], [0, 0.55]], 10), '#3a3a44', 0, 0.12, -0.06);
    B.m(blocco(0.2, 0.42, 0.1, 0.03), '#30303a', 0.13, 0.3, 0.27, 0, 0.35, 0);
    B.s(blocco(0.12, 0.035, 0.03, 0), '#0c0a0e', 0.13, 0.35, 0.33, 0, 0.35, 0);
    B.l(blocco(0.09, 0.02, 0.02, 0), '#ff3a3a', 0.13, 0.35, 0.345, 0, 0.35, 0);
    B.m(blocco(0.05, 0.5, 0.06, 0.015), '#6a1420', 0.0, 0.46, 0.26, -0.35, 0, 0);
    for (const q of S2) B.corno('#dccfae', [[q * 0.24, 0.46, -0.04], [q * 0.46, 0.58, -0.02], [q * 0.56, 0.86, 0.06]], [0.08, 0.06, 0.008]);
    B.m(tornito([[0.24, 0], [0.34, 0.03], [0.32, 0.1], [0.22, 0.1]], 10), '#30303a', 0, 0.0, 0);
  },
  // Cuore di Lava: maschera di basalto con le crepe accese e il nucleo che pulsa
  'boss-golem'(B) {
    const c = '#4a3426', s = '#33231a';
    B.s(masso(11, 0.34, 0.33, 0.28, 22), c, 0, 0.36, -0.04);
    B.s(blocco(0.5, 0.12, 0.22, 0.05), s, 0, 0.5, 0.12, 0.1);
    B.s(blocco(0.34, 0.14, 0.24, 0.05), s, 0, 0.14, 0.12);
    for (const q of S2) {
      B.l(blocco(0.11, 0.05, 0.05, 0.01), '#ffb02e', q * 0.12, 0.4, 0.22, 0, 0, q * 0.25);
      B.corno(s, [[q * 0.2, 0.6, -0.04], [q * 0.32, 0.8, -0.02], [q * 0.3, 1.0, 0.06]], [0.1, 0.07, 0.01], 5);
      B.l(ramo([[q * 0.31, 0.5, 0.08], [q * 0.3, 0.36, 0.14], [q * 0.24, 0.24, 0.2]], [0.018, 0.024, 0.012], 4), '#ff7a1a');
    }
    B.l(ramo([[0, 0.66, 0.14], [0.03, 0.6, 0.2], [-0.02, 0.54, 0.24]], [0.014, 0.022, 0.012], 4), '#ff7a1a');
    B.l(new THREE.OctahedronGeometry(0.075, 0), '#ffd84a', 0, 0.27, 0.24);
    for (let i = 0; i < 4; i++) B.s(blocco(0.05, 0.07, 0.05, 0.01), '#ffcf8a', -0.105 + i * 0.07, 0.2, 0.22);
  },
  // Imperatore delle Sabbie: coda arcuata col pungiglione e una chela ai piedi
  'boss-scorpione'(B) {
    const c = '#a8742a', s = '#7c521a';
    const pts: P3[] = [[-0.12, 0.08, -0.2], [-0.2, 0.3, -0.24], [-0.2, 0.55, -0.2], [-0.08, 0.76, -0.1], [0.08, 0.84, 0.06]];
    B.s(ramo(pts, [0.13, 0.13, 0.12, 0.11, 0.09], 7), s);
    pts.forEach((p, i) => B.s(masso(i + 2, 0.19 - i * 0.012, 0.165 - i * 0.008, 0.18 - i * 0.012, 18), i % 2 ? c : '#b8843a', ...p));
    B.s(masso(9, 0.15, 0.13, 0.15, 14), s, 0.15, 0.8, 0.17);
    B.corno('#2a1a10', [[0.18, 0.78, 0.24], [0.2, 0.66, 0.34], [0.17, 0.5, 0.35]], [0.06, 0.04, 0.004]);
    B.l(new THREE.OctahedronGeometry(0.03, 0), '#ffe14a', 0.17, 0.5, 0.35);
    // chela aperta
    B.s(masso(6, 0.19, 0.13, 0.17, 16), c, 0.2, 0.14, 0.12);
    B.corno(c, [[0.24, 0.16, 0.18], [0.36, 0.2, 0.32], [0.24, 0.18, 0.46]], [0.09, 0.07, 0.01]);
    B.corno(s, [[0.12, 0.12, 0.2], [0.08, 0.13, 0.36], [0.18, 0.15, 0.46]], [0.075, 0.055, 0.01]);
    B.s(masso(7, 0.13, 0.09, 0.13, 14), s, 0.02, 0.09, -0.04);
  },
  // Wyrm di Brina: testa di drago azzurra, corna di ghiaccio, narici e zanne
  'boss-wyrm'(B) {
    const c = '#4f86b8', s = '#38628c', g = '#d8f2ff';
    B.s(masso(5, 0.27, 0.24, 0.3, 20), c, 0, 0.4, -0.08);
    B.s(blocco(0.26, 0.16, 0.4, 0.05), c, 0, 0.36, 0.26, 0.12);
    B.s(blocco(0.2, 0.08, 0.32, 0.03), s, 0, 0.21, 0.22, 0.25);
    B.s(ramo([[0, 0.3, -0.12], [0, 0.12, -0.16], [0, 0.0, -0.08]], [0.2, 0.19, 0.24], 8), s);
    for (const q of S2) {
      B.s(blocco(0.12, 0.05, 0.2, 0.02), s, q * 0.13, 0.5, 0.1, 0.1, q * -0.2, q * 0.35);
      B.l(occhio(), '#e8fbff', q * 0.16, 0.43, 0.17);
      B.s(masso(3, 0.035, 0.03, 0.035, 8), s, q * 0.07, 0.42, 0.45);
      B.corno(g, [[q * 0.16, 0.54, -0.1], [q * 0.28, 0.74, -0.22], [q * 0.3, 0.98, -0.2]], [0.075, 0.05, 0.004]);
      B.corno(g, [[q * 0.24, 0.42, -0.1], [q * 0.42, 0.44, -0.22]], [0.055, 0.004]);
      for (const z of [0.22, 0.34, 0.43]) B.s(tornito([[0.022, 0], [0, 0.08]], 4), '#fffaf0', q * 0.105, 0.3, z, Math.PI);
    }
    for (let i = 0; i < 4; i++) B.s(cristallo(0.045 - i * 0.005, 0.2 - i * 0.03, i), g, 0, 0.6 - i * 0.05, -0.02 - i * 0.1, -0.5);
    B.s(masso(8, 0.16, 0.04, 0.12, 12), '#f4fbff', 0.02, 0.62, -0.06);
  },
  // Madre delle Spore: il cappello viola con le macchie che brillano e i piccoli attorno
  'boss-spore'(B) {
    B.s(tornito([[0, 0], [0.17, 0], [0.12, 0.18], [0.13, 0.34], [0, 0.36]], 9), '#d8c8b0');
    B.s(tornito([[0.13, 0], [0.42, -0.05], [0.46, 0.03], [0.4, 0.17], [0.24, 0.31], [0, 0.37]], 11), '#6a3a8a', 0, 0.36, 0);
    B.s(tornito([[0.13, 0.02], [0.41, -0.02], [0.13, 0.06]], 11), '#e0a8f0', 0, 0.33, 0);
    for (const [a, r, y, k] of [[0.3, 0.3, 0.6, 1.2], [1.5, 0.37, 0.53, 1], [2.4, 0.22, 0.67, 1], [-0.6, 0.36, 0.55, 0.9], [4, 0.3, 0.6, 1.1], [1, 0.12, 0.72, 0.8]]) B.l(new THREE.OctahedronGeometry(0.05 * k, 0), '#7dffb0', Math.sin(a) * r, y, Math.cos(a) * r);
    for (const q of S2) B.l(occhio(), '#7dffb0', q * 0.065, 0.24, 0.12);
    for (const [x, z, k] of [[-0.3, 0.2, 0.42], [0.3, 0.16, 0.36], [0.18, 0.34, 0.26]]) {
      B.s(tornito([[0, 0], [0.09, 0], [0.07, 0.4], [0, 0.4]], 6).scale(k, k, k), '#d8c8b0', x, 0, z);
      B.s(tornito([[0.1, 0], [0.32, -0.03], [0.3, 0.12], [0, 0.26]], 8).scale(k, k, k), '#8a4ab8', x, 0.36 * k, z);
    }
  },
  // Re Troll Grumolo: testone verde, zanne in su, orecchie a sventola, corona di denti
  'boss-troll'(B) {
    const c = '#55704e', s = '#3f553a';
    B.s(masso(6, 0.33, 0.33, 0.3, 24), c, 0, 0.36, -0.04);
    B.s(blocco(0.4, 0.2, 0.24, 0.07), c, 0, 0.17, 0.1);
    B.s(masso(4, 0.1, 0.1, 0.12, 12), '#6a8860', 0, 0.35, 0.25);
    B.s(blocco(0.42, 0.08, 0.14, 0.03), s, 0, 0.48, 0.17, 0.15);
    B.s(blocco(0.26, 0.03, 0.03, 0), '#241a1a', 0, 0.2, 0.22);
    for (const q of S2) {
      B.l(occhio(), '#ffd23f', q * 0.13, 0.42, 0.22);
      B.corno('#f0e6c8', [[q * 0.13, 0.17, 0.22], [q * 0.17, 0.27, 0.29], [q * 0.15, 0.4, 0.28]], [0.045, 0.036, 0.004]);
      B.s(ramo([[q * 0.27, 0.36, -0.04], [q * 0.45, 0.42, -0.08], [q * 0.56, 0.38, -0.12]], [0.08, 0.06, 0.006], 5), c);
    }
    B.m(tornito([[0.26, 0], [0.28, 0.02], [0.27, 0.08], [0.25, 0.08]], 11), '#c8962e', 0, 0.52, -0.04);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      B.s(tornito([[0.045, 0], [0, 0.17 + (i % 2) * 0.05]], 5), '#f0e6c8', Math.sin(a) * 0.262, 0.58, -0.04 + Math.cos(a) * 0.262);
    }
  },
  // Colosso di Cristallo: un ventaglio di prismi attorno al volto di pietra
  'boss-cristallo'(B) {
    B.s(masso(9, 0.24, 0.26, 0.2, 18), '#3a3a4a', 0, 0.32, 0.06);
    B.s(blocco(0.3, 0.07, 0.12, 0.025), '#2a2a38', 0, 0.42, 0.2);
    for (const q of S2) B.l(blocco(0.09, 0.04, 0.03, 0), '#c8f4ff', q * 0.1, 0.35, 0.22, 0, 0, q * 0.2);
    for (const [x, z, h, r, t] of [[0, -0.14, 0.86, 0.12, 0], [-0.2, -0.12, 0.7, 0.1, 0.32], [0.2, -0.12, 0.66, 0.1, -0.35], [-0.34, -0.06, 0.48, 0.08, 0.62], [0.35, -0.06, 0.46, 0.08, -0.66]]) {
      B.s(cristallo(r, h, Math.round(x * 20)), '#7fd6ff', x * 0.6, 0.1, z, 0, 0, t, { p: { giu: 0.75, su: 1.5 } });
      B.l(cristallo(r * 0.3, h * 0.55, 3), '#e8fbff', x * 0.6 + Math.sin(-t) * h * 0.32, 0.1 + h * 0.34, z + r * 0.8, 0, 0, t);
    }
    for (const [x, z] of [[-0.3, 0.26], [0.28, 0.28], [0.06, 0.36]]) B.s(cristallo(0.05, 0.2, 2), '#d8a8ff', x, 0, z, 0.2, 0, x);
    B.l(new THREE.OctahedronGeometry(0.06, 0), '#e0b0ff', 0, 0.52, 0.18);
  },
  // Grande Verme: la bocca tonda, due giri di denti e la gola che brilla
  'boss-verme'(B) {
    const c = '#b8784a', s = '#8f5834';
    B.s(tornito([[0, 0], [0.24, 0], [0.27, 0.1], [0.22, 0.13], [0.28, 0.22], [0.23, 0.27], [0, 0.27]], 11), s, 0, 0, -0.08);
    B.s(tornito([[0.05, -0.2], [0.26, -0.18], [0.33, 0.02], [0.35, 0.14], [0.27, 0.2], [0.2, 0.08], [0, 0]], 12), c, 0, 0.46, 0.02, Math.PI / 2 - 0.25);
    B.l(tornito([[0, 0.005], [0.15, 0.01], [0, 0.03]], 9), '#ff8a3a', 0, 0.44, 0.08, Math.PI / 2 - 0.25);
    for (const [n, r, l, z] of [[12, 0.27, 0.15, 0.2], [8, 0.17, 0.1, 0.12]])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + n;
        const x = Math.sin(a), y = Math.cos(a);
        B.s(ramo([[x * r, 0.46 + y * r, z + y * 0.05], [x * r * 0.86, 0.46 + y * r * 0.86, z + l + y * 0.05]].map((p) => [p[0], p[1], p[2]] as P3), [0.035, 0.003], 4), '#f4ead0');
      }
    for (const q of S2) for (const y of [0.62, 0.36]) B.l(new THREE.OctahedronGeometry(0.03, 0), '#ffd23f', q * 0.33, y, 0.1);
  },
  // Ares: la testa del gatto rosso, orecchie a punta, strisce, baffi e braci
  'boss-ares'(B) {
    const c = '#d9853b', s = '#a85a20', w = '#f6e2c0';
    B.s(masso(12, 0.32, 0.28, 0.27, 24), c, 0, 0.32, -0.04);
    B.s(masso(8, 0.17, 0.1, 0.12, 16), w, 0, 0.2, 0.2);
    B.s(masso(3, 0.04, 0.03, 0.03, 8), '#d86a6a', 0, 0.27, 0.31);
    for (const q of S2) {
      B.s(tornito([[0, 0], [0.13, 0], [0.1, 0.12], [0, 0.28]], 4, 1, 0.5), c, q * 0.2, 0.5, -0.06, 0, 0, q * -0.25);
      B.s(tornito([[0, 0], [0.075, 0], [0, 0.17]], 4, 1, 0.4), '#f0a890', q * 0.2, 0.52, -0.005, 0, 0, q * -0.25);
      B.l(tornito([[0, -0.05], [0.055, 0], [0, 0.05]], 6, 1, 0.5), '#9fe07a', q * 0.13, 0.36, 0.22);
      B.s(blocco(0.018, 0.075, 0.02, 0), '#14100c', q * 0.13, 0.36, 0.25);
      B.s(blocco(0.13, 0.035, 0.05, 0.01), s, q * 0.13, 0.43, 0.2, 0.2, 0, q * 0.3);
      for (const y of [0.27, 0.19]) B.s(blocco(0.12, 0.03, 0.05, 0.01), s, q * 0.27, y + 0.06, 0.08, 0, q * 0.7, q * 0.2);
      for (const d of [-0.05, 0.02, 0.09]) B.s(ramo([[q * 0.1, 0.22, 0.29], [q * 0.32, 0.22 + d, 0.34], [q * 0.48, 0.2 + d * 1.8, 0.28]], [0.008, 0.006, 0.002], 3), '#fff8ea', 0, 0, 0, 0, 0, 0, { ombra: false });
    }
    for (const x of [-0.07, 0, 0.07]) B.s(blocco(0.035, 0.03, 0.15, 0.01), s, x, 0.575 - Math.abs(x) * 0.3, 0.04, 0.35);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      B.l(tornito([[0, 0], [0.05, 0.05], [0.03, 0.13], [0, 0.22]], 5), i % 2 ? '#ff9a2e' : '#ffd24a', Math.sin(a) * 0.4, 0, Math.cos(a) * 0.32 - 0.02);
    }
  },
  // Vigilio: la corona del Re Senza Sepolcro sospesa sul cappuccio vuoto
  'boss-vigilio'(B) {
    B.s(tornito([[0.34, 0], [0.33, 0.14], [0.26, 0.34], [0.25, 0.52], [0.14, 0.66], [0, 0.7]], 10), '#2c2840', 0, 0, -0.06);
    B.s(tornito([[0, -0.02], [0.17, 0], [0.19, 0.03], [0.13, 0.05], [0, 0.0]], 10, 1, 1.35), '#0e0c18', 0, 0.36, 0.16, Math.PI / 2 - 0.12);
    for (const q of S2) {
      B.l(occhio(), '#7dffcf', q * 0.075, 0.38, 0.215);
      B.corno('#cdbf9a', [[q * 0.22, 0.5, -0.06], [q * 0.4, 0.62, -0.06], [q * 0.46, 0.84, 0]], [0.06, 0.045, 0.005]);
    }
    B.m(tornito([[0.32, 0], [0.36, 0.03], [0.32, 0.08], [0.29, 0.08]], 11), '#3a7a68', 0, 0.02, -0.06);
    B.l(new THREE.OctahedronGeometry(0.05, 0), '#7dffcf', 0, 0.09, 0.28);
    corona(B, 0, 0.68, -0.06, 0.21, '#c9a03a', 0.1);
  },
  // Barrù: il berretto gigante su una testa di legno, con i ricci e un ciuffo di nebbia
  'boss-barru'(B) {
    const nero = '#34343e', crema = '#e6dcc4';
    B.s(tornito([[0, 0], [0.26, 0], [0.16, 0.05], [0.12, 0.16], [0, 0.16]], 9), LEGNO);
    B.s(masso(5, 0.4, 0.34, 0.38, 22), LEGNO_C, 0, 0.42, -0.02);
    // ricci castani che escono sotto il bordo
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      if (Math.cos(a) > 0.86) continue;
      B.s(masso(i + 3, 0.12, 0.11, 0.12, 11), i % 2 ? '#4a3020' : '#3a2418', Math.sin(a) * 0.45, 0.46 + (i % 3) * 0.03, -0.02 + Math.cos(a) * 0.42);
    }
    // calotta: davanti nera, dietro in rete crema
    const cal = (c: string, a0: number, a1: number, r: number) => {
      const g = tornito([[r, 0], [r * 1.02, 0.16], [r * 0.86, 0.33], [r * 0.45, 0.43], [0, 0.45]], 14);
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      const keep: number[] = [];
      for (let i = 0; i < p.count; i += 3) {
        const cx = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), cz = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2);
        const an = Math.atan2(cx, cz);
        if (an >= a0 && an <= a1) for (let j = 0; j < 3; j++) keep.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j));
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
      q.computeVertexNormals();
      B.s(q, c, 0, 0.55, -0.02);
    };
    cal(nero, -1.2, 1.2, 0.47);
    cal(crema, 1.2, Math.PI, 0.465);
    cal(crema, -Math.PI, -1.2, 0.465);
    for (let i = 0; i < 9; i++) {
      // la rete: coste scure sulla parte crema
      const a = 1.45 + i * 0.42;
      B.s(ramo([[Math.sin(a) * 0.475, 0.57, -0.02 + Math.cos(a) * 0.475], [Math.sin(a) * 0.42, 0.86, -0.02 + Math.cos(a) * 0.42], [Math.sin(a) * 0.2, 0.985, -0.02 + Math.cos(a) * 0.2]], [0.011, 0.011, 0.008], 3), '#b8ac90', 0, 0, 0, 0, 0, 0, { ombra: false });
    }
    B.s(masso(2, 0.05, 0.03, 0.05, 10), nero, 0, 1.01, -0.02);
    // visiera curva con le cuciture bianche
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) / 3;
      const len = 0.42 * (1 - u * u * 0.28);
      B.s(blocco(0.17, 0.045, len, 0), nero, u * 0.37, 0.565 - u * u * 0.09, 0.4 + len / 2 - Math.abs(u) * 0.1, 0.16, u * 0.12, -u * 0.42);
      B.s(blocco(0.09, 0.008, 0.02, 0), '#f4efe2', u * 0.37, 0.545 - u * u * 0.09, 0.4 + len - 0.05 - Math.abs(u) * 0.1, 0.16, u * 0.12, -u * 0.42, { ombra: false });
    }
    // toppa ovale nera col bordo crema e un ghirigoro
    B.s(tornito([[0, 0], [0.17, 0], [0.18, 0.012], [0.165, 0.024], [0, 0.024]], 14, 1, 0.66), crema, 0, 0.76, 0.42, Math.PI / 2 - 0.3);
    B.s(tornito([[0, 0], [0.145, 0], [0, 0.012]], 14, 1, 0.62), '#141418', 0, 0.764, 0.443, Math.PI / 2 - 0.3);
    B.s(ramo([[-0.1, 0.75, 0.466], [-0.06, 0.8, 0.452], [-0.03, 0.74, 0.47], [0.01, 0.79, 0.456], [0.04, 0.745, 0.469], [0.1, 0.785, 0.457]], [0.01, 0.012, 0.011, 0.012, 0.011, 0.005], 4), crema, 0, 0, 0, 0, 0, 0, { ombra: false });
  },
};

function corona(B: Banco, x: number, y: number, z: number, r: number, c: string, rz: number) {
  B.m(tornito([[r * 0.94, 0], [r, 0.02], [r, 0.08], [r * 0.94, 0.09]], 10), c, x, y, z, 0, 0, rz);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.sin(a) * r * 0.96, pz = Math.cos(a) * r * 0.96;
    B.m(tornito([[0.05, 0], [0.03, 0.09], [0, 0.17]], 4), c, x + px * Math.cos(rz) - 0.07 * Math.sin(rz), y + 0.07 + px * Math.sin(rz), z + pz, 0, a, rz);
    B.l(new THREE.OctahedronGeometry(0.022, 0), i % 2 ? '#ff5a6a' : '#7fd6ff', x + px * 1.06, y + 0.045 + px * Math.sin(rz), z + pz * 1.06);
  }
}

/** Boss senza un cimelio disegnato: la sua ombra in pietra con gli occhi del suo colore. */
function cimelioComune(B: Banco) {
  B.s(masso(8, 0.28, 0.3, 0.26, 20), '#6a6472', 0, 0.32, 0);
  for (const q of S2) {
    B.l(occhio(), '#ffd23f', q * 0.1, 0.36, 0.22);
    B.corno('#d8ccb0', [[q * 0.18, 0.52, 0], [q * 0.34, 0.7, 0], [q * 0.34, 0.9, 0.06]], [0.07, 0.05, 0.005]);
  }
}

/** Piedistallo: base di pietra, colonna di legno, cuscino di velluto, targa e gemme dei gradi. */
function piedistallo(B: Banco, x: number, z: number, w: number, v: number) {
  const bordo = v > 0 ? GRADI[Math.min(5, v - 1)] : '#6a6058';
  B.da(x, 0, z);
  B.s(blocco(w - 0.08, 0.14, 0.92, 0.035), PIETRA, 0, 0.07, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.2, 0.08, 0.8, 0.025), PIETRA_C, 0, 0.18, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.34, 0.46, 0.64, 0.03), LEGNO, 0, 0.44, 0, 0, 0, 0, { f: 'legno' });
  for (const q of S2) B.s(blocco(0.09, 0.46, 0.09, 0.02), LEGNO_S, q * (w / 2 - 0.18), 0.44, 0.31, 0, 0, 0, { f: 'legno' });
  B.s(blocco(w - 0.14, 0.09, 0.84, 0.03), LEGNO_C, 0, 0.71, 0, 0, 0, 0, { f: 'legno' });
  B.m(blocco(w - 0.1, 0.035, 0.88, 0), bordo, 0, 0.665, 0);
  B.m(blocco(Math.min(0.5, w - 0.5), 0.17, 0.03, 0.006), v > 0 ? OTTONE : '#5a5248', 0, 0.45, 0.335);
  if (!v) return;
  B.s(blocco(w - 0.28, 0.06, 0.68, 0.028), VELLUTO, 0, 0.785, 0);
  // righe incise sulla targa e una gemma per ogni rivincita vinta
  for (const [y, l] of [[0.49, 0.32], [0.44, 0.24]]) B.s(blocco(Math.min(l, w - 0.62), 0.018, 0.008, 0), '#5a4018', 0, y, 0.352, 0, 0, 0, { ombra: false });
  const n = Math.min(5, v - 1);
  for (let i = 0; i < n; i++) B.l(new THREE.OctahedronGeometry(0.028, 0), GRADI[n], (i - (n - 1) / 2) * 0.085, 0.585, 0.34);
}

/** Pesce impagliato di profilo: la bocca verso destra, i colori della sua specie. */
function pesce(B: Banco, id: string, x: number, y: number, z: number, L: number) {
  const f = FISH_DEF[id];
  if (!f) return;
  const fat = f.shape === 'lungo' ? 0.13 : f.shape === 'tondo' ? 0.24 : 0.18;
  B.da(x, y, z, L);
  const prof: [number, number][] = [[0, -0.5], [fat * 0.42, -0.45], [fat * 0.86, -0.3], [fat, -0.08], [fat * 0.82, 0.16], [fat * 0.36, 0.36], [fat * 0.24, 0.42], [0, 0.43]];
  // il ventre chiaro è un guscio appena più basso
  B.s(tornito(prof, 9, 1, 0.55).rotateZ(Math.PI / 2), f.body, 0, 0.01, 0, 0, 0, 0, { p: { giu: 0.75, su: 1.3 } });
  B.s(tornito(prof.map(([r, q]) => [r * 0.86, q * 0.96]), 9, 1, 0.56).rotateZ(Math.PI / 2), f.belly, 0, -fat * 0.22, 0.012);
  const pinna = (pts: P3[]) => {
    // ventaglio spesso: due facce staccate, mai complanari
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    for (let i = 1; i + 1 < pts.length; i++) {
      for (const d of [0.012, -0.012]) {
        const t = [pts[0], pts[i], pts[i + 1]];
        if (d < 0) t.reverse();
        for (const p of t) pos.push(p[0], p[1], p[2] + d);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    B.s(g, f.fin, 0, 0, 0, 0, 0, 0, { ombra: false });
  };
  pinna([[-0.38, 0, 0], [-0.6, 0.2, 0], [-0.52, 0.05, 0], [-0.52, -0.05, 0], [-0.6, -0.2, 0]]);
  pinna([[0.14, fat * 0.8, 0], [0.04, fat + 0.13, 0], [-0.1, fat + 0.1, 0], [-0.22, fat * 0.6, 0]]);
  pinna([[0.0, -fat * 0.85, 0], [-0.08, -fat - 0.09, 0], [-0.2, -fat * 0.6, 0]]);
  B.s(masso(4, 0.034, 0.034, 0.02, 9), '#fff8e0', 0.34, 0.035, fat * 0.44);
  B.s(masso(4, 0.017, 0.018, 0.012, 7), '#14100c', 0.345, 0.035, fat * 0.44 + 0.018);
  // disegno sulla pelle
  if (f.pattern === 'oro' || f.pattern === 'luce') for (let i = 0; i < 5; i++) B.l(new THREE.OctahedronGeometry(0.016, 0), f.pattern === 'oro' ? '#ffe9a0' : '#bff8ff', 0.18 - i * 0.12, 0.05 - (i % 2) * 0.05, fat * 0.53 * (1 - Math.abs(i - 1.5) * 0.12));
  else for (let i = 0; i < 4; i++) B.s(blocco(0.024, fat * 0.8, 0.014, 0), '#2a3020', 0.16 - i * 0.12, 0.03, fat * 0.52 * (1 - i * 0.09), 0, 0, 0.15, { ombra: false });
}

/** Parete bassa di assi col bordo d'ottone: ci si appende di tutto. */
function pannello(B: Banco, x: number, z: number, w: number, h: number) {
  B.da(x, 0, z);
  B.s(blocco(w, 0.18, 0.7, 0.035), PIETRA, 0, 0.09, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.1, 0.4, 0.56, 0.03), LEGNO_S, 0, 0.38, 0, 0, 0, 0, { f: 'legno' });
  B.s(blocco(w, 0.08, 0.66, 0.025), LEGNO_C, 0, 0.62, 0, 0, 0, 0, { f: 'legno' });
  const n = Math.round((w - 0.3) / 0.42);
  for (let i = 0; i < n; i++) B.s(blocco((w - 0.3) / n - 0.012, h, 0.1, 0.018), i % 2 ? LEGNO : '#5e3c22', -(w - 0.3) / 2 + ((i + 0.5) * (w - 0.3)) / n, 0.66 + h / 2, -0.2, 0, 0, 0, { f: 'legno' });
  for (const q of S2) {
    B.s(tornito([[0.09, 0], [0.09, h + 0.1], [0.12, h + 0.12], [0.06, h + 0.18], [0.09, h + 0.24], [0, h + 0.32]], 8), LEGNO_S, q * (w / 2 - 0.12), 0.66, -0.2, 0, 0, 0, { f: 'legno' });
  }
  B.s(blocco(w - 0.24, 0.1, 0.17, 0.025), LEGNO_C, 0, 0.7 + h, -0.2, 0, 0, 0, { f: 'legno' });
  B.m(blocco(0.7, 0.16, 0.03, 0.006), OTTONE, 0, 0.4, 0.295);
  for (const [y, l] of [[0.43, 0.5], [0.38, 0.36]]) B.s(blocco(l, 0.018, 0.008, 0), '#5a4018', 0, y, 0.312, 0, 0, 0, { ombra: false });
}

/** Tutta la sala. Senza dati: piedistalli vuoti e targhe da incidere. */
export function salaTrofei(s: SalaData | undefined): THREE.Group {
  const group = new THREE.Group();
  const B = new Banco();
  for (const p of POSTI_SALA) {
    const x = p.x + p.w / 2, z = p.y + p.h / 2;
    const [k, id] = p.key.split(':');
    if (k === 'boss') {
      const b = s?.boss[id];
      piedistallo(B, x, z, p.w, b?.v ?? 0);
      if (!b) {
        // un telo sul posto vuoto: si capisce che aspetta qualcuno
        B.s(tornito([[0, 0], [0.3, 0], [0.28, 0.05], [0.12, 0.09], [0, 0.1]], 9), '#6a6258', 0, 0.755, 0);
        continue;
      }
      B.da(x, 0.81, z + (p.w > 1 ? -0.08 : 0), p.w > 1 ? 1.2 : 1.04);
      (CIMELI[id] ?? cimelioComune)(B);
    } else if (k === 'pesci') {
      pannello(B, x, z, p.w - 0.1, 1.42);
      const list = Object.entries(s?.pesci ?? {});
      const all: [string, number][] = [...list, ...(s?.grosso ? [[s.grosso.id, s.grosso.kg] as [string, number]] : [])];
      const at: [number, number][] = [[-1.12, 1.68], [1.12, 1.68], [-1.12, 1.08], [1.12, 1.08]];
      all.slice(0, 4).forEach(([f, kg], i) => {
        const [dx, y] = at[i];
        // la tavoletta sagomata e il pesce, grande quanto pesava per la sua specie
        B.da(x + dx, y, z - 0.12);
        B.s(tornito([[0, 0], [0.86, 0], [0.9, 0.02], [0.84, 0.05], [0, 0.05]], 14, 1, 0.3), LEGNO_C, 0, 0, 0, Math.PI / 2, 0, 0, { f: 'legno' });
        pesce(B, f, x + dx, y, z + 0.0, 1.05 + 0.42 * (kg ? sizeK(f, kg) : 0.4));
      });
      if (!all.length) for (const [dx, y] of at) B.da(x + dx, y, z - 0.13), B.m(ramo([[0, 0.08, 0], [0, 0.03, 0.1], [0, -0.05, 0.12], [0, -0.07, 0.05]], [0.022, 0.02, 0.018, 0.006], 5), OTTONE);
    } else if (k === 'armi') {
      pannello(B, x, z, p.w - 0.1, 1.42);
      const list = s?.armi ?? [];
      const n = Math.max(6, list.length);
      for (let i = 0; i < n; i++) {
        const dx = (i - (n - 1) / 2) * (4.2 / n);
        B.da(x + dx, 0, z);
        // due ganci d'ottone a U: l'arma ci sta dentro
        for (const y of [1.86, 1.1]) for (const q of S2) B.m(ramo([[q * 0.07, y, -0.15], [q * 0.07, y, -0.04], [q * 0.05, y + 0.05, -0.01]], [0.016, 0.016, 0.01], 4), OTTONE, 0, 0, 0, 0, 0, 0, { ombra: false });
        const a = ARMA_BY_ID[list[i]];
        if (!a) continue;
        // solo l'arma: lo scudo della mano sinistra resta all'eroe
        const w = buildWeapon({ look: a.look, glow: a.glow, trim: a.trim }).obj.children[0];
        // tutte alte uguali, dritte contro le assi, con la presa in alto
        const bx = new THREE.Box3().setFromObject(w);
        const sz = bx.getSize(new THREE.Vector3());
        const c = bx.getCenter(new THREE.Vector3());
        const kk = Math.min(1.3 / Math.max(0.2, sz.y), (4.6 / n) / Math.max(0.05, sz.x), 0.42 / Math.max(0.05, sz.z));
        const g = new THREE.Group();
        w.position.sub(c);
        g.add(w);
        g.scale.setScalar(kk);
        g.position.set(x + dx, 1.42, z - 0.13 + (sz.z * kk) / 2);
        rifinisci(g, new Set());
        // si disegnano una volta appena si entra in casa, anche se la sala non è inquadrata: i loro
        // programmi si preparano lì, non camminando verso la rastrelliera
        g.traverse((o) => {
          o.receiveShadow = true;
          o.frustumCulled = false;
          o.onAfterRender = () => {
            o.frustumCulled = true;
            o.onAfterRender = () => {};
          };
        });
        group.add(g);
      }
    } else if (k === 'campioni') {
      // stendardo su un'asta fra due sostegni, con un teschio d'ottone per ogni soglia
      const n = SOGLIE_CAMPIONI.filter((q) => (s?.campioni ?? 0) >= q).length;
      B.da(x, 0, z);
      B.s(blocco(1.7, 0.14, 0.8, 0.035), PIETRA, 0, 0.07, 0, 0, 0, 0, { f: 'pietra' });
      for (const q of S2) {
        B.s(tornito([[0, 0], [0.09, 0], [0.06, 0.14], [0.05, 1.9], [0.09, 1.95], [0, 2.08]], 8), LEGNO_S, q * 0.72, 0.14, -0.1, 0, 0, 0, { f: 'legno' });
        B.m(new THREE.OctahedronGeometry(0.08, 0), OTTONE, q * 0.72, 2.26, -0.1);
      }
      B.s(rullo(0.035, 0.035, 1.5, 7), LEGNO, 0, 1.98, -0.1, 0, 0, Math.PI / 2, { f: 'legno' });
      B.m(blocco(0.5, 0.15, 0.03, 0.006), OTTONE, 0, 0.26, 0.33, -0.3);
      if (n) {
        // stoffa a pieghe, più scura nei solchi, con la punta a coda di rondine
        for (let i = 0; i < 8; i++) {
          const dx = -0.525 + i * 0.15;
          const h = 1.22 + Math.abs(i - 3.5) * 0.07;
          B.s(blocco(0.152, h, 0.05, 0.012), i % 2 ? '#8a1f38' : '#a02a46', dx, 1.94 - h / 2, -0.08 + (i % 2) * 0.03, 0, i % 2 ? 0.12 : -0.12, 0);
          B.s(blocco(0.152, 0.06, 0.055, 0.01), '#e0b850', dx, 1.95 - h, -0.077 + (i % 2) * 0.03, 0, i % 2 ? 0.12 : -0.12, 0);
        }
        B.s(blocco(1.22, 0.07, 0.1, 0.02), '#e0b850', 0, 1.9, -0.07);
        // teschio grande al centro, i traguardi in fila sotto
        teschio(B, x, 1.42, z + 0.0, 1.5, OTTONE);
        for (let i = 1; i < n; i++) teschio(B, x + (i - (n - 1) / 2 - 0.5) * 0.27, 0.98, z + 0.02, 0.72, GRADI[i + 1]);
      }
    } else {
      // vetrina: montanti, tre ripiani e una coppa per ogni impresa
      const n = s?.imprese ?? 0;
      B.da(x, 0, z);
      B.s(blocco(1.8, 0.4, 0.72, 0.035), LEGNO_S, 0, 0.2, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.76, 1.62, 0.06, 0.01), '#5a3a4a', 0, 1.2, -0.3);
      for (const q of S2) for (const zz of [-0.3, 0.3]) B.s(blocco(0.09, 1.66, 0.09, 0.02), LEGNO, q * 0.84, 1.2, zz, 0, 0, 0, { f: 'legno' });
      for (const y of [0.42, 0.96, 1.5]) B.s(blocco(1.68, 0.05, 0.62, 0.01), LEGNO_C, 0, y, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.94, 0.12, 0.82, 0.03), LEGNO_C, 0, 2.06, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.5, 0.12, 0.6, 0.03), LEGNO, 0, 2.17, 0, 0, 0, 0, { f: 'legno' });
      B.m(blocco(0.5, 0.15, 0.03, 0.006), OTTONE, 0, 0.21, 0.37);
      const slots = 21;
      const mostra = Math.min(slots, n ? Math.max(1, Math.round((n / TROPHIES.length) * slots)) : 0);
      for (let i = 0; i < mostra; i++) {
        const riga = Math.floor(i / 7);
        coppa(B, x - 0.69 + (i % 7) * 0.23, [1.525, 0.985, 0.445][riga], z + (i % 2 ? 0.1 : -0.06), 0.8 + ((i * 5) % 3) * 0.13, ['#ffd24a', '#dfe6ee', '#c98a4a'][riga]);
      }
    }
  }
  const M = condivisiMat();
  const a = B.solido.mesh(M.solido), b = B.metallo.mesh(M.metallo), c = B.luce.mesh(luci());
  for (const m of [a, b, c]) if (m) group.add(m);
  return group;
}

function teschio(B: Banco, x: number, y: number, z: number, k: number, c: string) {
  B.da(x, y, z, k);
  B.m(masso(6, 0.12, 0.11, 0.07, 16), c, 0, 0.03, 0);
  B.m(blocco(0.12, 0.07, 0.07, 0.015), c, 0, -0.08, 0.01);
  for (const q of S2) B.s(masso(3, 0.032, 0.034, 0.02, 9), '#2a1420', q * 0.045, 0.02, 0.06);
  for (const q of [-0.03, 0, 0.03]) B.s(blocco(0.01, 0.045, 0.01, 0), '#2a1420', q, -0.09, 0.048);
}

function coppa(B: Banco, x: number, y: number, z: number, k: number, c: string) {
  B.da(x, y, z, k);
  B.s(blocco(0.12, 0.05, 0.12, 0.012), '#2a1c1a', 0, 0.025, 0);
  B.m(tornito([[0, 0.05], [0.05, 0.05], [0.018, 0.09], [0.022, 0.15], [0.07, 0.2], [0.09, 0.32], [0.075, 0.32], [0.05, 0.22], [0, 0.2]], 8), c);
  for (const q of S2) B.m(ramo([[q * 0.08, 0.3, 0], [q * 0.13, 0.28, 0], [q * 0.12, 0.21, 0], [q * 0.06, 0.2, 0]], [0.011, 0.012, 0.012, 0.01], 4), c, 0, 0, 0, 0, 0, 0, { ombra: false });
}

let luce: THREE.MeshBasicMaterial | null = null;
/** un solo materiale di luce per tutta la sala (e lo stesso programma delle altre luci dipinte) */
function luci() {
  if (!luce) {
    luce = luceMat();
    luce.userData.steady = luce.userData.shared = true;
  }
  return luce;
}

/** Per warmUp: un pezzettino con gli stessi materiali. */
export function warmTrofei(): THREE.Object3D {
  const g = new THREE.Group();
  const B = new Banco();
  B.s(blocco(0.1, 0.1, 0.1), '#888888');
  B.m(blocco(0.1, 0.1, 0.1), '#888888');
  B.l(blocco(0.1, 0.1, 0.1), '#888888');
  const M = condivisiMat();
  for (const m of [B.solido.mesh(M.solido), B.metallo.mesh(M.metallo), B.luce.mesh(luci())]) if (m) g.add(m);
  return g;
}
