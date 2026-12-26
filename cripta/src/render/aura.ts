// Avrà Aura, il Gigante del Tramonto: il modello. Felpa viola col cappuccio giù, lacci, tascone e lo stemma
// col sole-pallone, maglietta bianca al collo, catenina, pantaloni neri larghi. Ciuffo scuro
// pettinato all'indietro, sopracciglia folte, baffetti, mosca e pizzetto sul mento, mezzo sorriso.
// Pose, orme e caduta sono quelle dei giganti (barru.ts); qui c'è solo ciò che è suo.
import * as THREE from 'three';
import { Kit, at, ENEMY_BUILDERS, type Rig } from './models';
import { minuto } from './berretto';
import { BARRU_SCALE, gigante } from './barru';
import { onProfile, profile, sheet, type V3 } from './forme-corpi';
import { FELPA, FELPA_S, SOLE, cappuccioGiuFelpa, lacci, stemma } from './felpa';
import { limb } from './mostri';
import { METAL, OSSA, hand, naso, pelleDi, righeDi, rilievoDi, testaUmana, type Ossa, type Tinta } from './umani';
import { E, creaViso, type Taglio, type Umore } from './viso';
import type { EnemyDef } from '../game/enemies';

const SKIN = '#dba582';
const SKIN_D = '#ac7656';
const PELO = '#241712';
const NERO = '#33343c';

/** Viso ovale e pieno, mandibola morbida, naso dritto. */
const AURA_OSSA: Ossa = { ...OSSA, zigomi: 1.0, mascella: 1.02, mento: 1.08, lungo: 0.1, largo: 0.945, orbita: 0.06, arcata: 0.035, zig: 0.02, guance: 0.03, incavo: 0.008, angolo: 0.02, fuori: 0.07, tondo: 0.3, nw: 0.118, nl: 0.15, nh: 0.32 };
const AURA_OCCHI: Taglio = { x: 0.37, y: 0.0, w: 0.19, su: 0.122, giu: 0.078, tilt: 0.004, colmo: 0.04, peso: 0.22, cala: 0.06, piega: 0.05, iride: 0.112, pupilla: 0.44, riflesso: 0.24, irisSu: 0.014, by: 0.245, bt: 0.135, arco: 0.03, severo: 0.0, bl: 0.56, ciglia: 0.25, borse: 0.2, alzato: 0.03 };
/** Sicuro di sé: mezzo sorriso a riposo, ghigno in partita. */
const SFRONTATO: Partial<Record<Umore, readonly number[]>> = {
  neutra: E(0.04, 0.2, -0.03, 0.015, -0.01, 1.15, 0, 0.03, 0),
  severa: E(0.06, 0.4, -0.075, 0.035, -0.02, 0.5, 0.05, 0.03, 1),
  concentrata: E(0.1, 0.4, -0.09, 0.04, -0.02, 0.55, 0.1, 0.03, 1),
};

function buildAura(def: EnemyDef): Rig {
  void def;
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ── gambe: pantaloni neri larghi che si ammucchiano sulla caviglia, scarpe bianche e viola ──
  const leg = (s: number) => {
    const g = new THREE.Group();
    g.add(k.loft([
      { p: [0, -0.452, 0.006], w: 0.088, d: 0.1, l: 0.62 },
      { p: [0, -0.425, 0.01], w: 0.108, d: 0.12, l: 1.15, f: 0.03 },
      { p: [0, -0.395, 0.004], w: 0.096, d: 0.106, l: 0.72, f: 0.03 },
      { p: [0, -0.36, 0.008], w: 0.108, d: 0.118, l: 1.15, f: 0.03 },
      { p: [0, -0.28, 0.014], w: 0.108, d: 0.118, l: 0.9 },
      { p: [0, -0.225, 0.016], w: 0.114, d: 0.126, l: 1.2 },
      { p: [0, -0.12, 0.004], w: 0.122, d: 0.132, l: 1 },
      { p: [0, 0.05, -0.004], w: 0.122, d: 0.13, l: 0.74 },
    ], NERO, undefined, { seg: 12, folds: 5 }));
    g.add(limb(k, [[s * 0.124, 0.0, 0], [s * 0.12, -0.16, 0.006], [s * 0.112, -0.3, 0.01], [s * 0.104, -0.4, 0.006]], [0.006], '#4b4d58', { seg: 4 }));
    g.add(k.loft([
      { p: [0, -0.462, -0.1], w: 0.06, d: 0.038, l: 0.84 },
      { p: [0, -0.442, -0.045], w: 0.08, d: 0.06, l: 0.95 },
      { p: [0, -0.448, 0.05], w: 0.086, d: 0.056 },
      { p: [0, -0.462, 0.13], w: 0.092, d: 0.042, l: 1.04 },
      { p: [0, -0.47, 0.19], w: 0.068, d: 0.03, l: 1.04 },
    ], '#e6e0d6', undefined, { seg: 10, a: 0.01, b: 0.014 }));
    g.add(k.loft([{ p: [0, -0.497, -0.118], w: 0.062, d: 0.02 }, { p: [0, -0.497, 0], w: 0.085, d: 0.02 }, { p: [0, -0.497, 0.13], w: 0.102, d: 0.02 }, { p: [0, -0.495, 0.216], w: 0.066, d: 0.021 }], FELPA_S, undefined, { seg: 8, a: 0.008, b: 0.012 }));
    for (const q of [-1, 1]) g.add(minuto(limb(k, [[q * 0.08, -0.478, 0.0], [q * 0.086, -0.452, 0.04], [q * 0.07, -0.428, 0.07]], [0.012, 0.014, 0.01], FELPA, { seg: 5 })));
    for (let i = 0; i < 3; i++) g.add(minuto(limb(k, [[-0.036, -0.4 - i * 0.012, 0.06 + i * 0.032], [0, -0.391 - i * 0.012, 0.066 + i * 0.032], [0.036, -0.4 - i * 0.012, 0.06 + i * 0.032]], [0.008], SOLE, { seg: 4 })));
    return at(g, s * 0.135, 0.52, 0);
  };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  body.add(k.loft([{ p: [0, 0.41, 0], w: 0.18, d: 0.13, l: 0.7 }, { p: [0, 0.55, 0], w: 0.26, d: 0.18 }], NERO, undefined, { seg: 12 }));

  // ── la felpa: larga, morbida, con le pieghe che cadono sull'elastico ──
  body.add(k.loft([
    { p: [0, 0.505, 0.002], w: 0.262, d: 0.186, l: 0.62, f: 0.012 },
    { p: [0, 0.53, 0.006], w: 0.302, d: 0.222, l: 0.86, f: 0.026 },
    { p: [0, 0.575, 0.008], w: 0.314, d: 0.232, l: 1.04, f: 0.02 },
    { p: [0, 0.65, 0.006], w: 0.31, d: 0.226, l: 0.98, f: 0.01 },
    { p: [0, 0.76, 0.004], w: 0.316, d: 0.226 },
    { p: [0, 0.86, 0.002], w: 0.322, d: 0.222, l: 1.06 },
    { p: [0, 0.93, 0], w: 0.3, d: 0.204, l: 1.12 },
    { p: [0, 0.985, 0], w: 0.235, d: 0.17, l: 1.15 },
    { p: [0, 1.015, 0], w: 0.16, d: 0.135, l: 1.05 },
  ], FELPA, undefined, { seg: 22, folds: 7, b: 0.004 }));
  body.add(k.loft([{ p: [0, 0.44, 0], w: 0.258, d: 0.184, l: 0.75, f: 0.018 }, { p: [0, 0.475, 0], w: 0.272, d: 0.196, f: 0.018 }, { p: [0, 0.512, 0], w: 0.264, d: 0.19, l: 1.15, f: 0.018 }], FELPA_S, undefined, { seg: 26, folds: 13 }));
  const P = profile([{ y: 0.5, w: 0.3, d: 0.222, n: 2, z: 0.006 }, { y: 0.58, w: 0.318, d: 0.236, n: 2, z: 0.008 }, { y: 0.65, w: 0.313, d: 0.229, n: 2, z: 0.006 }, { y: 0.76, w: 0.318, d: 0.228, n: 2, z: 0.004 }, { y: 0.86, w: 0.324, d: 0.224, n: 2 }, { y: 0.93, w: 0.302, d: 0.206, n: 2 }, { y: 1.0, w: 0.21, d: 0.16, n: 2 }]);
  const on = (x: number, y: number, l = 0): V3 => onProfile(P, x, y, l);
  // il tascone a marsupio, con le due aperture oblique
  body.add(k.geo(sheet((u, v) => { const w = 0.185 - Math.max(0, v - 0.3) * 0.11; return on((u - 0.5) * 2 * w, 0.515 + v * 0.125, 0.012 + Math.sin(u * Math.PI) * 0.006); }, 10, 5, 0.016, FELPA, (_u, v) => 0.82 + v * 0.26)));
  body.add(minuto(limb(k, [on(-0.108, 0.641, 0.024), on(0, 0.643, 0.03), on(0.108, 0.641, 0.024)], [0.0055], FELPA_S, { seg: 4, n: 6 })));
  for (const s of [-1, 1]) body.add(limb(k, [on(s * 0.108, 0.64, 0.02), on(s * 0.146, 0.59, 0.02), on(s * 0.184, 0.55, 0.014)], [0.009, 0.011, 0.009], FELPA_S, { seg: 5 }));
  body.add(...stemma(k, (x, y) => on(x, y)[2], 0.775, 0.083, 0.005));
  // maglietta bianca, collo e catenina
  body.add(k.loft([{ p: [0, 0.95, 0.035], w: 0.165, d: 0.15, l: 0.8 }, { p: [0, 1.005, 0.03], w: 0.135, d: 0.128, l: 0.96 }, { p: [0, 1.032, 0.024], w: 0.112, d: 0.112 }], '#f2eee6', undefined, { seg: 14, b: 0.002 }));
  body.add(k.loft([{ p: [0, 1.0, 0.012], w: 0.092, d: 0.09, l: 0.76 }, { p: [0, 1.12, 0.02], w: 0.088, d: 0.086, l: 0.86 }], SKIN, undefined, { seg: 11 }));
  body.add(minuto(k.loft(Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.5) * 5.4; return { p: [Math.sin(a) * 0.108, 1.066 - Math.cos(a) * 0.022, 0.018 + Math.cos(a) * 0.108] as V3, w: i % 2 ? 0.0075 : 0.005 }; }), '#e8bf52', METAL, { seg: 5, side: [0, 1, 0] })));
  body.add(...cappuccioGiuFelpa(k, [[0.03, 0.925, 0.222], [0.1, 0.975, 0.2], [0.185, 1.03, 0.115], [0.225, 1.065, -0.01], [0.22, 1.085, -0.13], [0.15, 1.09, -0.225], [0, 1.085, -0.262]], 0.05, { y: 1.05, z: -0.24, w: 0.2 }));
  body.add(...lacci(k, on, 0.05, 0.925, 0.835, 0.008));

  // ── le braccia: maniche larghe, pieghe al gomito, polsini a coste ──
  const arm = (side: number) => {
    const g = new THREE.Group();
    g.add(k.loft([
      { p: [-side * 0.055, 0.07, 0], w: 0.1, d: 0.122, l: 1.15 },
      { p: [side * 0.0, 0.0, 0], w: 0.132, d: 0.14, l: 1.1 },
      { p: [side * 0.012, -0.1, 0], w: 0.126, d: 0.13 },
      { p: [side * 0.01, -0.19, 0], w: 0.114, d: 0.12, l: 0.9 },
      { p: [side * 0.006, -0.235, 0], w: 0.122, d: 0.128, l: 1.14, f: 0.02 },
      { p: [0, -0.275, 0], w: 0.108, d: 0.114, l: 0.76, f: 0.02 },
      { p: [0, -0.32, 0], w: 0.108, d: 0.114, l: 1 },
    ], FELPA, undefined, { seg: 13, folds: 5 }));
    // cucitura calata della spalla
    g.add(minuto(limb(k, Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6 - 0.5) * 3.4; return [side * (0.006 + Math.cos(a) * 0.012) + side * 0.02, 0.012 + Math.cos(a) * 0.075, Math.sin(a) * 0.138]; }), [0.005], FELPA_S, { seg: 4 })));
    const fore = new THREE.Group();
    fore.add(k.loft([
      { p: [0, 0.05, 0], w: 0.098, l: 0.9 },
      { p: [0, -0.03, 0], w: 0.112, l: 1.08 },
      { p: [0, -0.11, 0], w: 0.104, l: 0.94 },
      { p: [0, -0.16, 0], w: 0.11, l: 1.12, f: 0.03 },
      { p: [0, -0.195, 0], w: 0.092, l: 0.76, f: 0.03 },
      { p: [0, -0.222, 0], w: 0.1, l: 1.06, f: 0.02 },
      { p: [0, -0.24, 0], w: 0.078, l: 0.66 },
    ], FELPA, undefined, { seg: 13, folds: 5 }));
    fore.add(k.loft([{ p: [0, -0.23, 0], w: 0.074, l: 0.8, f: 0.05 }, { p: [0, -0.255, 0], w: 0.078, f: 0.05 }, { p: [0, -0.284, 0], w: 0.068, l: 1.25, f: 0.05 }], FELPA_S, undefined, { seg: 16, folds: 8 }));
    const mano = at(hand(k, side, -0.274, SKIN, undefined, 1.35), 0, 0, 0, 0, -side * 0.5, 0);
    fore.add(mano);
    at(fore, 0, -0.3, 0);
    fore.userData.unito = true;
    g.add(fore);
    at(g, side * 0.35, 0.93, 0);
    return { g, fore };
  };
  const L = arm(-1), R = arm(1);
  body.add(L.g, R.g);

  // ── la testa ──
  const head = new THREE.Group();
  const HR = 0.178;
  const righe = righeDi(AURA_OSSA);
  const pr = profile(righe);
  const rel = rilievoDi(AURA_OSSA, AURA_OCCHI);
  const surf = (x: number, y: number) => (onProfile(pr, x / HR, y / HR)[2] + rel(x / HR, y / HR)) * HR;
  const tinte: Tinta[] = [];
  for (const s of [-1, 1]) tinte.push(
    { x: s * 0.37, y: 0.15, w: 0.24, h: 0.1, c: SKIN_D, k: 0.5 }, { x: s * 0.16, y: 0.02, w: 0.09, h: 0.17, c: SKIN_D, k: 0.45 }, { x: s * 0.38, y: -0.14, w: 0.2, h: 0.055, c: SKIN_D, k: 0.3 },
    { x: s * 0.56, y: -0.2, w: 0.2, h: 0.12, c: '#c8583c', k: 0.16 }, { x: s * 0.9, y: 0.12, w: 0.09, h: 0.24, c: PELO, k: 0.6, pelo: true });
  // un velo di barba sotto i baffi e attorno al mento
  tinte.push({ x: 0, y: -0.38, w: 0.3, h: 0.05, c: PELO, k: 0.38, pelo: true }, { x: 0, y: -0.9, w: 0.32, h: 0.14, c: PELO, k: 0.45, pelo: true });
  const luce = (y: number) => (y < -0.4 ? 1.2 + Math.min(1, (-0.4 - y) / 0.5) * 0.25 : 1.06);
  head.add(testaUmana(k, HR, righe, SKIN, tinte, luce, rel, { liscio: true }));
  const pelle = pelleDi(SKIN, tinte);
  const eyes = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, flatShading: true, emissive: new THREE.Color(SOLE), emissiveIntensity: 0 });
  eyes.userData.baseEmissive = eyes.emissive.clone();
  eyes.userData.baseEI = 0;
  const volto = creaViso(k, {
    R: HR, surf, skin: SKIN, iris: '#4a2c17', brow: PELO, line: '#1c110d', lip: '#b4695a', irisMat: eyes,
    pelle: (x, y) => '#' + pelle(x, y).multiplyScalar(luce(y)).getHexString(), taglio: AURA_OCCHI, espr: SFRONTATO, liscio: true, gote: false,
    bocca: { y: -0.5, w: 0.225, t: 0.056, sorriso: 0.03, aperta: 0 },
  });
  volto.umore = 'neutra';
  head.add(volto.gruppo);
  naso(k, head, HR, surf, AURA_OSSA, SKIN, { liscio: true });
  // il puntino chiaro in fondo al sopracciglio
  {
    const x = 0.6 * HR, y = 0.245 * HR;
    head.add(minuto(k.loft([{ p: [x, y, surf(x, y) + 0.02 * HR], w: 0.03 * HR }, { p: [x, y, surf(x, y) + 0.085 * HR], w: 0.022 * HR, l: 1.3 }], '#e8edf4', METAL, { seg: 6 })));
  }
  // baffetti sottili, staccati in mezzo, che scendono appena oltre gli angoli della bocca
  for (const s of [-1, 1]) {
    const p: V3[] = ([[0.035, -0.385], [0.15, -0.362], [0.27, -0.395], [0.345, -0.455]] as const).map(([x, y]) => [s * x * HR, y * HR, surf(s * x * HR, y * HR) + 0.026 * HR]);
    head.add(minuto(limb(k, p, [0.018 * HR, 0.033 * HR, 0.027 * HR, 0.007 * HR], PELO, { seg: 6, n: 7, side: [0, 1, 0] })));
  }
  // la mascella: la mosca sotto il labbro e, staccato, il pizzetto corto sul mento
  const jaw = new THREE.Group();
  const J = -0.4;
  jaw.add(minuto(k.geo(barba(surf, HR, J, -0.615, -0.745, (v) => 0.1 * (1 - v * 0.5), 0.045))));
  jaw.add(minuto(k.geo(barba(surf, HR, J, -0.795, -1.07, (v) => 0.29 * Math.sqrt(Math.max(0.1, 1 - (v * 0.92) ** 3)) * (0.8 + 0.2 * Math.min(1, v * 3)), 0.11))));
  at(jaw, 0, J * HR, 0, 0, 0, 0);
  head.add(jaw);
  for (const s of [-1, 1]) head.add(k.loft([{ p: [s * 0.95 * HR, -0.26 * HR, 0.0], w: 0.05 * HR, d: 0.09 * HR, l: 0.8 }, { p: [s * 1.06 * HR, -0.06 * HR, -0.04 * HR], w: 0.085 * HR, d: 0.18 * HR }, { p: [s * 1.08 * HR, 0.16 * HR, -0.06 * HR], w: 0.075 * HR, d: 0.19 * HR, l: 1.1 }], SKIN, { liscio: true }, { seg: 8 }));
  capelli(k, head, HR, (y) => pr.at(y));
  at(head, 0, 1.262, 0.045, -0.14, 0, 0.02);
  body.add(head);

  body.scale.setScalar(BARRU_SCALE);
  const rig: Rig = {
    root, body, legL, legR, armL: L.g, armR: R.g, head, jaw, viso: volto,
    sway: [], spin: [], pulse: [], mats: [...k.mats, eyes],
    height: 1.5 * BARRU_SCALE, hover: 0, kind: 'umano', style: 'schianto', mass: 3.2,
    tip: new THREE.Vector3(0, -0.42, 0.02),
  };
  return gigante(rig, { chi: 'boss-aura', foreL: L.fore, foreR: R.fore, eyes, palla: true });
}

/** Un ciuffo di barba steso sulla pelle tra due altezze, largo `w(v)` e gonfio `alto`. */
function barba(surf: (x: number, y: number) => number, R: number, J: number, y0: number, y1: number, w: (v: number) => number, alto: number): THREE.BufferGeometry {
  const NU = 10, NV = 7, c = new THREE.Color();
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = j / NV, u = (2 * i) / NU - 1;
    const x = u * w(v), y = y0 + (y1 - y0) * v + u * u * 0.05 * v;
    const pieno = Math.max(0, 1 - u ** 4) * Math.min(1, v * 5, (1 - v) * 5 + 0.25);
    pos.push(x * R, (y - J) * R, surf(x * R, y * R) - 0.02 * R + pieno * (0.04 + alto * (0.4 + 0.6 * v)) * R);
    c.set(['#38241b', '#2a1a13', '#442e23'][(i * 2 + (j >> 1)) % 3]);
    col.push(c.r, c.g, c.b);
    if (i < NU && j < NV) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const s = g.toNonIndexed();
  s.computeVertexNormals();
  return s;
}

/** Corti ai lati, lunghi sopra: ciocche che salgono dalla fronte e vanno indietro e di lato. */
function capelli(k: Kit, head: THREE.Group, R: number, at1: (y: number) => { w: number; d: number; z: number }) {
  const C = ['#2c1e18', '#3a2820', '#241812', '#47332a'];
  /** attaccatura: alta sulla fronte, scende sulle tempie e gira dietro l'orecchio fino alla nuca */
  const orlo = (a: number) => { const q = Math.abs(a); return q < 0.95 ? 0.6 + Math.sin(q * 1.9) * 0.045 - q ** 4 * 0.2 : q < 1.35 ? 0.482 - ((q - 0.95) / 0.4) * 0.385 : q < 1.75 ? 0.1 + Math.sin(((q - 1.35) / 0.4) * Math.PI) * 0.16 : 0.1 - Math.min(1, (q - 1.75) / 0.7) * 0.66; };
  const cute = (a: number, v: number, l: number): V3 => {
    const y0 = orlo(a), y = y0 + (0.99 - y0) * Math.sin(v * Math.PI * 0.5), p = at1(Math.min(0.97, y));
    const giu = v > 0.999 ? 0.02 : 1;
    return [Math.sin(a) * (p.w + l) * giu * R, (y + l * v) * R, (Math.cos(a) * (p.d + l) * giu + p.z) * R];
  };
  head.add(k.geo(sheet((u, v) => cute((u - 0.5) * Math.PI * 2, v, 0.035 + v * 0.05), 30, 7, 0.03 * R, C[0], (_u, v) => 0.95 + v * 0.25)));
  // le ciocche: salgono dritte dall'attaccatura, si piegano indietro e finiscono verso la sua sinistra
  const file: [n: number, z: number, y: number, alto: number, lung: number, largo: number][] = [[7, 0.8, 0.66, 0.5, 0.95, 0.6], [6, 0.62, 0.8, 0.46, 1.0, 0.5], [6, 0.25, 0.94, 0.34, 0.9, 0.56], [5, -0.15, 0.98, 0.22, 0.85, 0.5], [5, -0.48, 0.84, 0.12, 0.6, 0.5]];
  file.forEach(([n, z, y, alto, lung, largo], f) => {
    for (let i = 0; i < n; i++) {
      const q = ((i * 7 + f * 3) % 5) / 5, u = Math.max(-1, Math.min(1, ((i + (f % 2) * 0.4) / (n - 1)) * 2 - 1 + (q - 0.4) * 0.12));
      const x = u * largo, zz = z - u * u * 0.3, yy = y - u * u * 0.13;
      const h = alto * (1 - u * u * 0.3) * (0.8 + q * 0.4) * (u < 0 ? 1.08 : 0.95);
      const dx = 0.14 + q * 0.16 + u * 0.06;
      const p: V3[] = [[x, yy - 0.08, zz], [x + dx * 0.1, yy + h * 0.6, zz + 0.09], [x + dx * 0.45, yy + h, zz - lung * 0.18], [x + dx * 0.9, yy + h * 0.86, zz - lung * 0.52], [x + dx * 1.2, yy + h * 0.45 - f * 0.05, zz - lung * (0.86 + q * 0.2)]].map(([a, b, c]) => [a * R, b * R, c * R] as V3);
      head.add(limb(k, p, [0.13 * R, 0.17 * R, 0.17 * R, 0.13 * R, 0.012 * R], C[(i * 3 + f * 2) % 4], { seg: 6, n: 8, flat: 0.55, l: [0.62, 1.05, 1.4, 1.1, 0.8], side: [1, 0, 0] }));
    }
  });
  // un paio di fili scappati sulla fronte
  for (const [x, w] of [[-0.34, 0.035], [-0.46, 0.028]] as const) head.add(minuto(limb(k, [[x * R, 0.6 * R, 0.86 * R], [(x - 0.05) * R, 0.72 * R, 0.96 * R], [(x - 0.16) * R, 0.6 * R, 0.96 * R]], [w * R, w * R, 0.004 * R], C[1], { seg: 4, n: 5 })));
}

/** Il pallone di luce: oro con le cuciture viola. Lo tiene in mano, lo lancia, e sta nella sala dei trofei. */
export function pallone(r: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, 9);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const oro = new THREE.Color(SOLE), chiaro = new THREE.Color('#ffe38a'), viola = new THREE.Color(FELPA_S), c = new THREE.Color();
  for (let t = 0; t < p.count; t += 3) {
    const x = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3 / r, y = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3 / r;
    const riga = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.hypot(Math.abs(x) - 1.15, y) - 0.78));
    c.copy(riga < 0.055 ? viola : (t / 3) % 4 ? oro : chiaro);
    for (let i = 0; i < 3; i++) col.set([c.r, c.g, c.b], (t + i) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

ENEMY_BUILDERS['boss-aura'] = buildAura;
