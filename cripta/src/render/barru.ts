// Barrù, il Gigante delle Nebbie: il modello, le sue pose e gli effetti attorno a lui.
//
// Un ragazzone gigante in stile low poly anni '90: cappello trucker nero con il retro a rete color
// crema e la toppa ovale (scritta di fantasia "Barrù" in corsivo), ricci scuri che escono sotto il
// cappello, baffetti e pizzetto, piumino nero a sbuffi lungo fino ai fianchi con il grosso
// cappuccio di pelliccia nera e argento, zip e bottoncini argento, toppa sulla manica sinistra,
// maglia nera e pantaloni scuri. Il suo gesto è la mano alzata a dita raccolte ("ma che vuoi?"):
// lo fa per provocare e prima dei colpi forti. Nebbia ai piedi, occhi che si accendono dalla
// seconda fase. Qui non si toccano i modelli degli altri: models.ts lo chiama dal registro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, at, ENEMY_BUILDERS, type Rig } from './models';
import { berretto, minuto, sbuffi, scritta, stendi } from './berretto';
import { curve, decal, onProfile, oval, profile, sheet, type V3 } from './forme-corpi';
import { limb } from './mostri';
import { METAL, OSSA, hand, mix, naso, pelleDi, ricciolo, righeDi, rilievoDi, testaUmana, type Ossa, type Tinta } from './umani';
import { jaggedGeo, puffTex } from './fxtex';
import { E, creaViso, type Taglio, type Umore } from './viso';
import type { Unit, GameEvent } from '../game/combat';
import type { EnemyDef } from '../game/enemies';
import { BARRU, EYES, MIST, STEP_HEAR_R, barruPhase } from '../game/barru';

/** quanto è grande rispetto al modello base (un eroe è alto circa 1,3) */
export const BARRU_SCALE = 2.75;

const SKIN = '#e0ab86';
const SKIN_D = '#b57f5e';
const STUBBLE = '#3a2416';
const HAIR = ['#5c3d28', '#7a5236', '#46301f'];
const JACKET = '#3d3e46';
const FUR = ['#2d2d33', '#4c4f57', '#37383e', '#70747d'];
const SILVER = '#c9ced6';
const JEANS = '#4a5064';

/** pezzi da animare a parte (avambracci, occhi), per ogni modello di Barrù */
interface Parts {
  chi: string;
  foreL: THREE.Object3D;
  foreR: THREE.Object3D;
  /** le due mani destre: a riposo e a dita raccolte (se ne vede una per volta) */
  riposo?: THREE.Object3D;
  raccolta?: THREE.Object3D;
  /** palleggia invece di fare il gesto con la mano raccolta */
  palla?: boolean;
  eyes: THREE.MeshStandardMaterial;
  /** stato morbido delle pose */
  gw: number;
  talk: number;
  eyeK: number;
}
const PARTS = new WeakMap<Rig, Parts>();
export const diChi = (r: Rig) => PARTS.get(r)?.chi;
export const isBarruRig = (r: Rig) => PARTS.has(r);
/** Registra un modello come gigante errante: pose, occhi delle fasi e caduta li fa questo file. */
export function gigante(rig: Rig, p: Omit<Parts, 'gw' | 'talk' | 'eyeK'>): Rig {
  PARTS.set(rig, { ...p, gw: 0, talk: 0, eyeK: 0 });
  return rig;
}

/** Ossa: mascella squadrata, zigomi alti, arcata marcata, mento forte, naso dritto. */
const BARRU_OSSA: Ossa = { ...OSSA, zigomi: 1.0, mascella: 1.05, mento: 1.12, orbita: 0.08, arcata: 0.05, zig: 0.045, incavo: 0.045, angolo: 0.05, fuori: 0.085, nw: 0.125, nl: 0.165, nh: 0.31, gobba: 0.012 };
/** Occhi duri: palpebre basse, tagliate dalle sopracciglia folte che scendono verso il naso. */
const BARRU_OCCHI: Taglio = { x: 0.39, y: -0.005, w: 0.216, su: 0.152, giu: 0.094, tilt: -0.01, colmo: 0.08, peso: 0.14, cala: 0.1, piega: 0.045, iride: 0.122, pupilla: 0.46, riflesso: 0.18, irisSu: 0.012, by: 0.235, bt: 0.13, arco: 0.012, severo: 0.02, bl: 0.54, ciglia: 0.2, borse: 0.3, alzato: 0.025, ira: 1 };
/** Incazzato è la sua faccia normale; da lì ringhia, ruggisce e soffre. */
const ARRABBIATO: Partial<Record<Umore, readonly number[]>> = {
  // bocca serrata, angoli in giù
  neutra: E(0.0, 0.7, -0.145, 0.055, -0.045, -0.5, 0, 0.055, 0),
  // ghigno: denti stretti
  severa: E(0.02, 0.75, -0.155, 0.055, -0.045, -0.45, 0.085, 0.035, 1),
  concentrata: E(0.22, 0.65, -0.145, 0.05, -0.045, -0.5, 0.07, 0.02, 1),
  sforzo: E(0, 0.6, -0.16, 0.06, -0.045, -0.3, 0.19, 0.045, 1),
  sorpresa: E(-0.1, 0, -0.07, 0.05, 0.02, -0.3, 0.1, -0.03, 0.6),
};

function buildBarru(def: EnemyDef): Rig {
  void def;
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const spin: THREE.Object3D[] = [];

  // ── gambe: jeans scuri con le pieghe al ginocchio, risvolto e scarpe da ginnastica ──
  const leg = (s: number) => {
    const g = new THREE.Group();
    g.add(k.loft([
      { p: [0, -0.445, 0.004], w: 0.082, d: 0.092, l: 0.8 },
      { p: [0, -0.4, 0], w: 0.076, d: 0.086, l: 1.1 },
      { p: [0, -0.33, 0.008], w: 0.086, d: 0.094, l: 0.86 },
      { p: [0, -0.26, 0.014], w: 0.082, d: 0.092, l: 1.18 },
      { p: [0, -0.18, 0.006], w: 0.096, d: 0.104, l: 1 },
      { p: [0, -0.06, 0], w: 0.112, d: 0.122, l: 0.95 },
      { p: [0, 0.05, -0.004], w: 0.112, d: 0.125, l: 0.7 },
    ], JEANS, undefined, { seg: 10 }));
    g.add(k.loft([{ p: [0, -0.456, 0.004], w: 0.09, d: 0.1, l: 0.8 }, { p: [0, -0.43, 0.004], w: 0.096, d: 0.106 }, { p: [0, -0.402, 0.004], w: 0.09, d: 0.1, l: 1.15 }], '#646b80', undefined, { seg: 10, a: 0, b: 0.002 }));
    // cucitura chiara sul fianco
    g.add(limb(k, [[s * 0.112, -0.02, 0], [s * 0.1, -0.18, 0.006], [s * 0.088, -0.33, 0.008], [s * 0.08, -0.4, 0]], [0.006], '#8a90a2', { seg: 4 }));
    // scarpa: tomaia nera, punta di gomma, suola chiara, lacci
    g.add(k.loft([
      { p: [0, -0.462, -0.1], w: 0.058, d: 0.036, l: 0.8 },
      { p: [0, -0.445, -0.045], w: 0.078, d: 0.058, l: 0.95 },
      { p: [0, -0.448, 0.05], w: 0.084, d: 0.054, l: 1.1 },
      { p: [0, -0.462, 0.13], w: 0.09, d: 0.04, l: 1.25 },
      { p: [0, -0.47, 0.185], w: 0.066, d: 0.028, l: 1.3 },
    ], '#565b6b', undefined, { seg: 9, a: 0.01, b: 0.014 }));
    g.add(k.loft([{ p: [0, -0.497, -0.115], w: 0.06, d: 0.02 }, { p: [0, -0.497, 0], w: 0.083, d: 0.02 }, { p: [0, -0.497, 0.13], w: 0.1, d: 0.02 }, { p: [0, -0.495, 0.212], w: 0.064, d: 0.021 }], '#efeadd', undefined, { seg: 8, a: 0.008, b: 0.012 }));
    for (let i = 0; i < 3; i++) g.add(minuto(limb(k, [[-0.036, -0.399 - i * 0.012, 0.045 + i * 0.034], [0, -0.391 - i * 0.012, 0.05 + i * 0.034], [0.036, -0.399 - i * 0.012, 0.045 + i * 0.034]], [0.008], '#efeadd', { seg: 4 })));
    return at(g, s * 0.13, 0.52, 0);
  };
  const legL = leg(-1);
  const legR = leg(1);
  body.add(legL, legR);
  body.add(k.loft([{ p: [0, 0.42, 0], w: 0.17, d: 0.12, l: 0.7 }, { p: [0, 0.55, 0], w: 0.25, d: 0.17 }], JEANS, undefined, { seg: 12 }));

  // ── il piumino: un corpo solo a sbuffi, chiari sul colmo e scuri nelle cuciture ──
  const busto = [
    { p: [0, 0.995, -0.005] as V3, w: 0.235, d: 0.165 },
    { p: [0, 0.89, 0] as V3, w: 0.315, d: 0.21 },
    { p: [0, 0.77, 0.005] as V3, w: 0.31, d: 0.218 },
    { p: [0, 0.65, 0.005] as V3, w: 0.295, d: 0.212 },
    { p: [0, 0.47, 0.002] as V3, w: 0.275, d: 0.195 },
  ];
  body.add(sbuffi(k, busto, 6, JACKET, { seg: 18, gonfia: 0.075, folds: 9 }));
  // elastico in fondo
  body.add(k.loft([{ p: [0, 0.445, 0], w: 0.262, d: 0.184, l: 0.7, f: 0.02 }, { p: [0, 0.465, 0], w: 0.275, d: 0.196, f: 0.02 }, { p: [0, 0.49, 0], w: 0.262, d: 0.186, l: 1.2, f: 0.02 }], '#23252d', undefined, { seg: 18, folds: 9 }));
  const P = profile([{ y: 0.46, w: 0.29, d: 0.206, n: 2 }, { y: 0.65, w: 0.315, d: 0.226, n: 2, z: 0.005 }, { y: 0.85, w: 0.33, d: 0.228, n: 2 }, { y: 0.98, w: 0.27, d: 0.19, n: 2 }]);
  const on = (x: number, y: number, l = 0): V3 => onProfile(P, x, y, l);
  // la patta con la zip: due labbri di stoffa e i dentini d'argento in mezzo
  body.add(k.geo(sheet((u, v) => on((u - 0.5) * 0.095, 0.462 + v * 0.5, 0.012), 2, 8, 0.02, '#4a4d5a', (u, v) => (u === 0.5 ? 0.45 : 0.9 + v * 0.25))));
  for (let i = 0; i < 13; i++) { const p = on(0, 0.478 + i * 0.038, 0.018); body.add(minuto(k.loft([{ p: [p[0], p[1] - 0.009, p[2]], w: 0.0105, d: 0.007 }, { p: [p[0], p[1] + 0.009, p[2]], w: 0.0105, d: 0.007, l: 1.2 }], SILVER, METAL, { seg: 4 }))); }
  body.add(k.loft([{ p: on(0, 0.9, 0.032), w: 0.014, d: 0.007 }, { p: on(0, 0.865, 0.034), w: 0.018, d: 0.007 }, { p: on(0, 0.835, 0.032), w: 0.01, d: 0.006 }], '#e8ecf2', METAL, { seg: 6 }));
  // i due bottoncini automatici, uno sull'altro accanto alla zip
  for (const y of [0.93, 0.84]) { const p = on(0.075, y, 0.014); body.add(k.loft([{ p, w: 0.021 }, { p: [p[0], p[1], p[2] + 0.012], w: 0.017, l: 1.25 }], SILVER, METAL, { seg: 8, b: 0.004 })); }
  // tasche oblique bordate
  for (const x of [-1, 1]) {
    body.add(limb(k, [on(x * 0.115, 0.69, 0.012), on(x * 0.155, 0.63, 0.012), on(x * 0.185, 0.565, 0.01)], [0.014, 0.016, 0.014], '#5a5e6c', { seg: 5 }));
    body.add(minuto(limb(k, [on(x * 0.118, 0.688, 0.024), on(x * 0.155, 0.632, 0.026), on(x * 0.182, 0.57, 0.022)], [0.0055], SILVER, { seg: 4, m: METAL })));
  }
  // la maglia nera che si vede al collo, e il collo
  body.add(k.loft([{ p: [0, 0.95, 0.03], w: 0.16, d: 0.14 }, { p: [0, 1.02, 0.02], w: 0.11, d: 0.105, l: 1.3 }], '#1d1e24', undefined, { seg: 10 }));
  body.add(k.loft([{ p: [0, 0.98, 0.01], w: 0.082, d: 0.08, l: 0.7 }, { p: [0, 1.1, 0.02], w: 0.082, d: 0.082, l: 0.8 }], SKIN, undefined, { seg: 9 }));

  // ── il cappuccio abbassato: sacca imbottita sulla schiena e un collare di pelo folto ──
  body.add(sbuffi(k, [{ p: [0, 1.04, -0.23], w: 0.235, d: 0.135 }, { p: [0, 0.9, -0.27], w: 0.23, d: 0.115 }, { p: [0, 0.74, -0.23], w: 0.11, d: 0.055 }], 3, JACKET, { seg: 14, gonfia: 0.07 }));
  body.add(k.loft([{ p: [0, 1.03, -0.21], w: 0.21, d: 0.12 }, { p: [0, 1.065, -0.21], w: 0.19, d: 0.105, l: 1.15 }], '#2c2e37', undefined, { seg: 12, b: -0.03 }));
  const meta: V3[] = [[0.075, 0.9, 0.245], [0.17, 0.965, 0.22], [0.27, 1.02, 0.11], [0.305, 1.05, -0.03], [0.29, 1.065, -0.17], [0.21, 1.07, -0.3], [0.09, 1.06, -0.365], [0, 1.055, -0.375]];
  const N = 26;
  const giro = curve([...meta, ...meta.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z] as V3)], N);
  body.add(k.loft(giro.map((p, i) => { const e = i === 0 || i === N ? 0.6 : 1; return { p, w: 0.075 * e, d: 0.068 * e, l: 0.9, c: FUR[(i * 3) % 4] }; }), FUR[0], undefined, { seg: 8, side: [0, 1, 0] }));
  // pelo folto in tre giri sovrapposti: ciocche morbide e curve, quasi nere sotto, grigie in mezzo,
  // con la punta d'argento solo a una su due (tutte uguali sembrerebbero petali)
  for (const [giroN, n, up, len, dy] of [[0, 38, -0.6, 0.135, -0.03], [1, 46, 0.0, 0.142, 0.0], [2, 44, 0.75, 0.122, 0.03]] as const)
    for (let i = 0; i < n; i++) {
      const f = ((i + giroN * 0.5) / (n - 1 + (giroN === 1 ? 1 : 0))) * N;
      const i0 = Math.min(N - 1, Math.floor(f)), m = f - i0;
      const p = giro[i0].map((v, j) => v + (giro[i0 + 1][j] - v) * m);
      const o = new THREE.Vector3(p[0], 0, p[2] + 0.06).normalize();
      const h = (i * 7 + giroN * 5 + ((i * i) % 5)) % 11;
      const c = FUR[[0, 2, 1, 0, 3, 2, 0, 1, 2, 3, 1][h]];
      const argento = h % 3 === 1;
      const l = len * (0.78 + (h % 5) * 0.11);
      const d = new THREE.Vector3(o.x, up + ((h % 3) - 1) * 0.3, o.z).normalize();
      const sw = (((h * 3) % 5) - 2) * 0.04;
      const q = (t: number, giu: number): V3 => [p[0] + d.x * l * t - o.z * sw * t * t, p[1] + dy + d.y * l * t - giu, p[2] + d.z * l * t + o.x * sw * t * t];
      const m1 = k.loft([{ p: q(0.05, 0), w: 0.032, d: 0.032, l: 0.55 }, { p: q(0.5, 0.0), w: 0.034, d: 0.028, l: 0.9 }, { p: q(0.86, 0.02), w: 0.022, d: 0.017, c: argento ? '#a2a6ae' : mix(c, '#777a83', 0.3) }, { p: q(1.05, 0.05), w: 0.006, c: argento ? '#d9dce1' : '#777a83' }], c, undefined, { seg: 4, side: [-o.z, 0, o.x], a: null, b: 0 });
      // senza contorno scuro attorno a ogni ciocca: sembrerebbero penne
      body.add(minuto(m1));
    }

  // ── le braccia: maniche a sbuffi, avambraccio separato (per il gesto) ──
  const arm = (side: number) => {
    const g = new THREE.Group();
    g.add(sbuffi(k, [{ p: [-side * 0.05, 0.075, 0], w: 0.1, d: 0.115 }, { p: [side * 0.005, -0.02, 0], w: 0.135, d: 0.142 }, { p: [side * 0.01, -0.17, 0], w: 0.122, d: 0.128 }, { p: [0, -0.31, 0], w: 0.105, d: 0.11 }], 3, JACKET, { seg: 12, gonfia: 0.085 }));
    const fore = new THREE.Group();
    fore.add(sbuffi(k, [{ p: [0, 0.05, 0], w: 0.092 }, { p: [0, -0.06, 0], w: 0.108 }, { p: [0, -0.225, 0], w: 0.086 }], 2, JACKET, { seg: 12, gonfia: 0.09 }));
    // polsino a coste
    fore.add(k.loft([{ p: [0, -0.215, 0], w: 0.07, l: 0.8, f: 0.05 }, { p: [0, -0.24, 0], w: 0.076, f: 0.05 }, { p: [0, -0.272, 0], w: 0.064, l: 1.3, f: 0.05 }], '#23252d', undefined, { seg: 16, folds: 8 }));
    at(fore, 0, -0.3, 0);
    fore.userData.unito = true;
    g.add(fore);
    at(g, side * 0.36, 0.95, 0);
    return { g, fore };
  };
  const L = arm(-1);
  const R = arm(1);
  body.add(L.g, R.g);
  L.fore.add(at(hand(k, -1, -0.262, SKIN, undefined, 1.35), 0, 0, 0, 0, 0.5, 0));
  const riposo = at(hand(k, 1, -0.262, SKIN, undefined, 1.35), 0, 0, 0, 0, -0.5, 0);
  riposo.userData.unito = true;
  const raccolta = manoRaccolta(k, 1);
  raccolta.userData.unito = true;
  raccolta.visible = false;
  R.fore.add(riposo, raccolta);
  // la toppa sulla manica: rettangolo scuro bordato, con la firma chiara
  const manica = (x: number, y: number, l: number): V3 => { const a = x / 0.14; const r = 0.146 + l; return [-Math.cos(a) * r, y - 0.115, Math.sin(a) * r * 1.03]; };
  const toppa = (g: THREE.BufferGeometry) => L.g.add(k.geo(stendi(g, manica)));
  toppa(decal(oval(0, 0, 0.078, 0.052, 5, 12), () => 0, 0.006, '#c4cad4'));
  toppa(decal(oval(0, 0, 0.068, 0.042, 5, 12), () => 0, 0.011, '#1a1b22'));
  for (const s of scritta(0.112, '#f4f0e4', 0.016, 0.36)) toppa(s);

  // ── la testa ──
  const head = new THREE.Group();
  const HR = 0.178;
  const righe = righeDi(BARRU_OSSA);
  const pr = profile(righe);
  const rel = rilievoDi(BARRU_OSSA, BARRU_OCCHI);
  const T = { pr, surf: (x: number, y: number) => (onProfile(pr, x / HR, y / HR)[2] + rel(x / HR, y / HR)) * HR };
  // la pelle dipinta: orbite in ombra, barba leggera su guance e mascella, lati del naso
  const tinte: Tinta[] = [{ x: 0, y: -0.375, w: 0.32, h: 0.07, c: STUBBLE, k: 0.48, pelo: true }];
  for (const s of [-1, 1]) tinte.push(
    { x: s * 0.36, y: 0.16, w: 0.24, h: 0.1, c: SKIN_D, k: 0.6 }, { x: s * 0.17, y: 0.03, w: 0.1, h: 0.16, c: SKIN_D, k: 0.6 }, { x: s * 0.38, y: -0.15, w: 0.2, h: 0.06, c: SKIN_D, k: 0.35 },
    { x: s * 0.86, y: -0.22, w: 0.2, h: 0.4, c: STUBBLE, k: 0.69, pelo: true, rot: -s * 0.2 }, { x: s * 0.62, y: -0.62, w: 0.34, h: 0.24, c: STUBBLE, k: 0.42, pelo: true, rot: s * 0.5 },
    { x: s * 0.55, y: -0.17, w: 0.2, h: 0.1, c: '#c8583c', k: 0.18 });
  // il cipiglio: ombra tra le sopracciglia e pieghe dal naso alla bocca serrata
  tinte.push({ x: 0, y: 0.17, w: 0.13, h: 0.1, c: SKIN_D, k: 0.6 });
  for (const s of [-1, 1]) tinte.push({ x: s * 0.33, y: -0.4, w: 0.045, h: 0.17, c: '#7a4228', k: 0.75, rot: s * 0.45 });
  const luce = (y: number) => (y < -0.4 ? 1.2 + Math.min(1, (-0.4 - y) / 0.5) * 0.3 : 1.06);
  head.add(testaUmana(k, HR, righe, SKIN, tinte, luce, rel, { liscio: true }));
  const pelle = pelleDi(SKIN, tinte);
  const eyes = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, flatShading: true, emissive: new THREE.Color(EYES), emissiveIntensity: 0 });
  eyes.userData.baseEmissive = eyes.emissive.clone();
  eyes.userData.baseEI = 0;
  const { jaw, volto } = viso(k, head, HR, T.surf, eyes, (x, y) => '#' + pelle(x, y).multiplyScalar(luce(y)).getHexString());
  // orecchie
  for (const s of [-1, 1]) head.add(k.loft([{ p: [s * 0.93 * HR, -0.3 * HR, 0.02 * HR], w: 0.05 * HR, d: 0.08 * HR, l: 0.8 }, { p: [s * 1.06 * HR, -0.08 * HR, -0.03 * HR], w: 0.08 * HR, d: 0.17 * HR }, { p: [s * 1.06 * HR, 0.14 * HR, -0.05 * HR], w: 0.07 * HR, d: 0.18 * HR, l: 1.12 }, { p: [s * 0.95 * HR, 0.24 * HR, -0.02 * HR], w: 0.04 * HR, d: 0.1 * HR }], SKIN, undefined, { seg: 7 }));
  // ricci: escono da sotto il cappello sulla fronte, sulle tempie e pieni sulla nuca
  const su = (az: number, y: number, l: number): V3 => { const q = T.pr.at(y); return [Math.sin(az) * (q.w + l), y, Math.cos(az) * (q.d + l) + q.z]; };
  const riccio = (az: number, y0: number, y1: number, w: number, c: string, ph: number, dz = 0) => head.add(ricciolo(k, HR, [su(az, y0, 0.03), su(az + dz * 0.5, (y0 + y1) / 2, 0.15), su(az + dz, y1, 0.09)], w, w * 0.75, c, Math.max(1, (y0 - y1) * 2.2), ph));
  for (const [i, [az, y1]] of ([[-0.92, 0.3], [-0.64, 0.42], [-0.32, 0.44], [0.0, 0.37], [0.34, 0.45], [0.66, 0.42], [0.94, 0.28]] as const).entries()) riccio(az, 0.52, y1, 0.1, HAIR[i % 3], i * 1.9, 0.08);
  for (const s of [-1, 1]) for (const [i, [az, y0, y1]] of ([[1.12, 0.45, -0.16], [1.36, 0.42, -0.02], [1.78, 0.4, -0.3], [2.05, 0.36, -0.52]] as const).entries()) riccio(s * az, y0, y1, 0.125, HAIR[(i + (s > 0 ? 1 : 0)) % 3], i * 2.1 + s);
  head.add(k.loft([{ p: [0, -0.62 * HR, -0.6 * HR], w: 0.6 * HR, d: 0.34 * HR, l: 0.7 }, { p: [0, -0.2 * HR, -0.5 * HR], w: 0.88 * HR, d: 0.6 * HR }, { p: [0, 0.35 * HR, -0.32 * HR], w: 0.98 * HR, d: 0.76 * HR }], HAIR[2], undefined, { seg: 12 }));
  for (let i = 0; i < 9; i++) riccio(2.2 + (i / 8) * (Math.PI * 2 - 4.4), 0.3, -0.62 - (i % 3) * 0.1, 0.15, HAIR[i % 3], i * 1.3, (i % 2 ? 1 : -1) * 0.1);
  const cap = berretto(k, HR, 1.14, 0.56);
  at(cap, 0, 0.042, -0.012, -0.27, 0, 0.03);
  head.add(cap);
  // il mento un po' in su: sfrontato, e dall'alto la visiera non copre tutto il viso
  at(head, 0, 1.235, 0.06, -0.3, 0, 0);
  body.add(head);

  // ── la nebbia ai piedi: sbuffi sfumati stesi a terra che gli girano attorno piano ──
  const mist = nebbia();
  spin.push(mist);
  body.add(mist);

  body.scale.setScalar(BARRU_SCALE);
  const rig: Rig = {
    root,
    body,
    legL,
    legR,
    armL: L.g,
    armR: R.g,
    head,
    jaw,
    viso: volto,
    sway: [],
    spin,
    pulse: [],
    mats: [...k.mats, eyes],
    height: 1.42 * BARRU_SCALE,
    hover: 0,
    kind: 'umano',
    style: 'schianto',
    mass: 3.4,
    tip: new THREE.Vector3(0, -0.42, 0.02),
  };
  return gigante(rig, { chi: BARRU, foreL: L.fore, foreR: R.fore, riposo, raccolta, eyes });
}

/** La mano del "ma che vuoi?": palmo verso di sé e le cinque dita che si toccano in punta. */
function manoRaccolta(k: Kit, side: number): THREE.Group {
  const g = new THREE.Group();
  const S = 1.5;
  const q = (x: number, y: number, z: number): V3 => [x * S, -0.25 + y * S, z * S];
  g.add(k.loft([{ p: q(0, 0.01, 0), w: 0.036 * S, d: 0.03 * S, l: 0.82 }, { p: q(0, -0.03, -0.004), w: 0.05 * S, d: 0.034 * S }, { p: q(0, -0.072, -0.01), w: 0.052 * S, d: 0.03 * S, l: 1.06 }], SKIN, undefined, { seg: 9 }));
  // quattro dita: le nocche si allargano e le punte si chiudono una sull'altra
  for (let f = 0; f < 4; f++) {
    const x = (f - 1.5) * 0.027;
    const h = [0.004, -0.006, -0.004, 0.01][f];
    g.add(limb(k, [q(x, -0.066, -0.014), q(x * 1.35, -0.108 + h, -0.03), q(x * 0.95, -0.15 + h, -0.014), q(x * 0.28, -0.186 + h * 0.4, 0.016)], [0.0155 * S, 0.0165 * S, 0.0145 * S, 0.0105 * S], SKIN, { seg: 6, l: f % 2 ? [1.02, 1.1, 1.0, 1.22] : [0.86, 0.94, 0.86, 1.14] }));
  }
  g.add(limb(k, [q(side * 0.04, -0.022, 0.014), q(side * 0.05, -0.075, 0.04), q(side * 0.032, -0.13, 0.05), q(side * 0.004, -0.178, 0.032)], [0.018 * S, 0.0185 * S, 0.016 * S, 0.011 * S], SKIN, { seg: 6, l: [0.9, 1, 1.05, 1.2] }));
  return g;
}

/** Il viso incazzato: sopracciglia corrugate, sguardo duro, bocca serrata; baffetti e pizzetto. */
function viso(k: Kit, head: THREE.Group, R: number, surf: (x: number, y: number) => number, eyes: THREE.MeshStandardMaterial, pelle: (x: number, y: number) => string) {
  const PELO = '#2c1b11', RIGA = '#1a0f0c';
  // occhi veri: palpebre a mezz'asta, sguardo che segue l'eroe, iridi che si accendono nelle ultime fasi
  const volto = creaViso(k, {
    R, surf, skin: SKIN, iris: '#38210f', brow: PELO, line: RIGA, lip: '#a4604e', irisMat: eyes,
    pelle, taglio: BARRU_OCCHI, espr: ARRABBIATO, liscio: true, gote: false,
    bocca: { y: -0.5, w: 0.25, t: 0.046, sorriso: 0, aperta: 0 },
  });
  volto.umore = 'neutra';
  head.add(volto.gruppo);
  naso(k, head, R, surf, BARRU_OSSA, SKIN, { liscio: true });
  // baffetti sottili, in rilievo
  for (const s of [-1, 1]) {
    const p: V3[] = ([[0.02, -0.385], [0.15, -0.375], [0.27, -0.41], [0.345, -0.49]] as const).map(([x, y]) => [s * x * R, y * R, surf(s * x * R, y * R) + 0.035 * R]);
    head.add(minuto(limb(k, p, [0.028 * R, 0.043 * R, 0.034 * R, 0.01 * R], PELO, { seg: 6, n: 7, side: [0, 1, 0] })));
  }
  // la mascella che si muove col parlare: ci è attaccato il pizzetto, corto e curato. È steso sulla
  // pelle: segue il mento, spesso il giusto per vedersi anche di profilo e dall'alto
  const jaw = new THREE.Group();
  const J = -0.4;
  const NU = 12, NV = 8;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const tinta = new THREE.Color();
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = j / NV, u = (2 * i) / NU - 1;
    // stretto sotto il labbro, largo sul mento, chiuso tondo sotto
    const w = v < 0.55 ? 0.1 + 0.18 * Math.sin((v / 0.55) * Math.PI * 0.5) : 0.28 * Math.sqrt(Math.max(0.12, 1 - ((v - 0.55) / 0.5) ** 3));
    const x = u * w, y = -0.66 - 0.31 * v + u * u * (0.09 * v - 0.03);
    const pieno = Math.max(0, 1 - u ** 4) * Math.min(1, v * 5, (1 - v) * 5 + 0.25);
    const z = surf(x * R, y * R) / R - 0.02 + pieno * (0.075 + 0.15 * v);
    pos.push(x * R, (y - 0.05 * v * v * Math.max(0, 1 - u * u) - J) * R, z * R);
    // i peli: strisce chiare e scure, più scuri ai bordi
    tinta.set(['#4e2e1a', '#3e2413', '#5c3820'][(i * 2 + (j >> 1)) % 3]).multiplyScalar(1.1 - 0.15 * v);
    col.push(tinta.r, tinta.g, tinta.b);
    if (i < NU && j < NV) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const pelo = new THREE.BufferGeometry();
  pelo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pelo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  pelo.setIndex(idx);
  const steso = pelo.toNonIndexed();
  steso.computeVertexNormals();
  jaw.add(minuto(k.geo(steso)));
  at(jaw, 0, J * R, 0, 0.06, 0, 0);
  head.add(jaw);
  return { jaw, volto };
}

/** Sbuffi di nebbia stesi a terra attorno ai piedi: una mesh sola con la texture sfumata delle particelle. */
let nebbiaGeo: THREE.BufferGeometry | null = null;
let nebbiaMat: THREE.MeshBasicMaterial | null = null;
function nebbia(): THREE.Group {
  if (!nebbiaGeo) {
    const list: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = i < 4 ? 0.14 : 0.3 + (i % 3) * 0.08, s = 0.55 + ((i * 7) % 5) * 0.08;
      list.push(new THREE.PlaneGeometry(s, s).rotateZ(i * 1.7).rotateX(-Math.PI / 2 + 0.1).rotateY(a).translate(Math.sin(a) * r, 0.045 + (i % 4) * 0.022, Math.cos(a) * r));
    }
    nebbiaGeo = mergeGeometries(list)!;
  }
  // nei test non c'è la pagina per dipingere la texture
  nebbiaMat ??= new THREE.MeshBasicMaterial({ map: typeof document === 'undefined' ? null : puffTex(), color: MIST, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(nebbiaGeo, nebbiaMat);
  m.userData.contorno = true;
  m.renderOrder = 2;
  const g = new THREE.Group();
  g.userData.unito = true;
  g.add(m);
  return g;
}

// il registro dei modelli speciali: buildEnemy (models.ts) lo usa per la forma 'boss-barru'
ENEMY_BUILDERS['boss-barru'] = buildBarru;

/** Dopo la posa comune: il gesto "ma che vuoi?", la bocca che parla, gli occhi della fase. */
export function animateBarru(rig: Rig, u: Unit, t: number, dt: number) {
  const p = PARTS.get(rig);
  if (!p) return;
  const k = Math.min(1, dt * 9);
  const gest = u.state === 'gesto' ? 1 : 0;
  p.gw += (gest - p.gw) * k;
  // avambracci appena piegati a riposo (le braccia non pendono rigide)
  p.foreL.rotation.set(-0.22, 0, 0);
  p.foreR.rotation.set(-0.22, 0, 0);
  const w = p.gw;
  if (p.riposo && p.raccolta) {
    p.raccolta.visible = w > 0.35;
    p.riposo.visible = !p.raccolta.visible;
  }
  if (p.palla && w > 0.01 && rig.armR) {
    // carica il tiro: ginocchia molli, il braccio sale alto col pallone e l'altro lo accompagna
    const su = Math.min(1, w * 1.1), molla = Math.sin(t * 9) * 0.05;
    rig.armR.rotation.x = rig.armR.rotation.x * (1 - w) + (-2.55 + molla) * su;
    rig.armR.rotation.z = rig.armR.rotation.z * (1 - w) - 0.12 * w;
    p.foreR.rotation.x = -0.22 * (1 - w) - (0.5 + molla) * w;
    if (rig.armL) {
      rig.armL.rotation.x = rig.armL.rotation.x * (1 - w) - 1.35 * w;
      rig.armL.rotation.z = rig.armL.rotation.z * (1 - w) + 0.3 * w;
    }
    p.foreL.rotation.x = -0.22 - 0.75 * w;
    rig.body.rotation.x -= 0.12 * w;
    if (rig.head) rig.head.rotation.x = -0.18 * w;
  } else if (w > 0.01 && rig.armR) {
    // braccio in avanti, avambraccio dritto in su, la mano raccolta che va su e giù
    const pump = Math.sin(t * 12) * 0.24;
    rig.armR.rotation.x = rig.armR.rotation.x * (1 - w) + (-0.72 + pump * 0.3) * w;
    rig.armR.rotation.z = rig.armR.rotation.z * (1 - w) + 0.2 * w;
    p.foreR.rotation.x = -0.22 * (1 - w) + (-1.8 + pump) * w;
    // l'altro braccio si allarga un po', il busto si tira indietro, la testa si piega di lato
    if (rig.armL) rig.armL.rotation.z = rig.armL.rotation.z * (1 - w) - 0.25 * w;
    p.foreL.rotation.x = -0.22 - 0.5 * w;
    rig.body.rotation.x -= 0.09 * w;
    if (rig.head) {
      rig.head.rotation.z = 0.14 * w * Math.sin(t * 3);
      rig.head.rotation.x = -0.1 * w + Math.sin(t * 12) * 0.03 * w;
    }
  }
  // parla quando provoca o combatte: la mascella si muove a scatti
  const talking = u.awake ? 1 : 0;
  p.talk += (talking - p.talk) * k;
  if (rig.viso) {
    // urla quando fa il gesto, parla quando combatte
    rig.viso.parla = Math.min(1, p.talk * Math.max(0, Math.sin(t * 9.5)) * 0.7 + w * (0.5 + 0.5 * Math.sin(t * 12)));
    rig.viso.umore = w > 0.4 ? 'concentrata' : u.awake ? 'severa' : 'neutra';
  }
  if (rig.jaw) rig.jaw.rotation.x = 0.06 + (rig.viso ? rig.viso.parla : 0) * 0.13;
  // occhi: spenti nella prima fase, poi si accendono (più forte nella terza)
  const ph = barruPhase(u.hp, u.maxHp);
  const target = !u.awake || ph === 1 ? 0 : ph === 2 ? 1.3 : 2.6;
  p.eyeK += (target - p.eyeK) * Math.min(1, dt * 3);
  p.eyes.emissiveIntensity = p.eyeK * (0.85 + Math.sin(t * 7) * 0.15);
}

// ───────────────────────── effetti nella scena ─────────────────────────

export interface BarruFxHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, color: THREE.Color, g?: number): void;
  ring(x: number, z: number, r: number, color: string): void;
  shake(a: number): void;
  lowFx(): boolean;
  /** butta via un modello finito (geometrie e materiali) */
  dispose(rig: Rig): void;
}

const MAX_PRINTS = 48;
const PRINT_LIFE = 26;
const MIST_N = 16;

/**
 * Le orme (istanze di un'unica mesh), la nebbia che gli sale attorno (sprite del pool), il masso
 * lanciato, le scosse dei passi e la caduta lenta alla sconfitta.
 */
/** altezza della mano alzata col masso */
const HAND_Y = 1.6 * BARRU_SCALE;

export class BarruFx {
  /** inquadratura del gigante (0..1): la camera si allarga e guarda un po' verso di lui quando è vicino */
  camK = 0;
  camX = 0;
  camZ = 0;
  private prints: THREE.InstancedMesh;
  private printAge = new Float32Array(MAX_PRINTS).fill(PRINT_LIFE);
  private printPos: { x: number; z: number; face: number }[] = Array.from({ length: MAX_PRINTS }, () => ({ x: 0, z: 0, face: 0 }));
  private nextPrint = 0;
  private mist: { s: THREE.Sprite; t: number; max: number; vx: number; vz: number; vy: number; s0: number }[] = [];
  private rock: THREE.Mesh;
  private rockFly: { x0: number; z0: number; x1: number; z1: number; t: number; max: number } | null = null;
  private dying: { rig: Rig; t: number; boom: boolean } | null = null;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private sc = new THREE.Vector3();
  private col = { mist: new THREE.Color(MIST), dust: new THREE.Color('#a8987e'), eyes: new THREE.Color(EYES), dark: new THREE.Color('#6a6a72'), stone: new THREE.Color('#8a8070') };
  /** dov'è Barrù (per la nebbia attorno): aggiornato a ogni fotogramma */
  private at: { x: number; z: number; ph: number; awake: boolean } | null = null;

  constructor(
    private scene: THREE.Scene,
    private hooks: BarruFxHooks,
    /** di quale gigante, il colore dei suoi sbuffi, e il suo pallone (se ne ha uno al posto del masso) */
    private chi: string = BARRU,
    private tinta: string = MIST,
    private lampo: string = EYES,
    private palla?: THREE.BufferGeometry,
  ) {
    this.col.mist.set(tinta);
    this.col.eyes.set(lampo);
    // un'orma: il disegno della suola (tacchetti e tacco), scura e un po' trasparente, piatta sul terreno
    const geo = mergeGeometries([
      ...[0.36, 0.23, 0.1, -0.03].map((z, i) => decal(oval(0, z, [0.17, 0.23, 0.235, 0.2][i], 0.05, 3, 12), () => 0, 0.005, '#ffffff')),
      decal(oval(0, 0.45, 0.1, 0.03, 2.4, 8), () => 0, 0.005, '#ffffff'),
      ...[-0.24, -0.34].map((z) => decal(oval(0, z, 0.17, 0.04, 3, 10), () => 0, 0.005, '#ffffff')),
      decal(oval(0, -0.43, 0.13, 0.035, 2.4, 10), () => 0, 0.005, '#ffffff'),
    ])!.rotateX(-Math.PI / 2).scale(1, 1, -1);
    geo.deleteAttribute('color');
    this.prints = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#2a241c', transparent: true, opacity: 0.42, depthWrite: false }), MAX_PRINTS);
    this.prints.frustumCulled = false;
    this.prints.renderOrder = 1;
    for (let i = 0; i < MAX_PRINTS; i++) this.prints.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
    this.scene.add(this.prints);
    for (let i = 0; i < MIST_N; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: tinta, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false;
      this.scene.add(s);
      this.mist.push({ s, t: 1, max: 1, vx: 0, vz: 0, vy: 0, s0: 1 });
    }
    this.rock = palla ? new THREE.Mesh(palla, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })) : new THREE.Mesh(jaggedGeo(0.28, 71).scale(0.56, 0.5, 0.56), new THREE.MeshStandardMaterial({ color: '#7a7064', roughness: 0.95, flatShading: true }));
    this.rock.visible = false;
    this.scene.add(this.rock);
  }

  /** gli oggetti da compilare prima di giocare (warmUp della vista) */
  warmObjects(): THREE.Object3D[] {
    const s = this.mist[0].s.clone();
    s.visible = true;
    const p = new THREE.Mesh(this.prints.geometry, this.prints.material);
    const r = this.rock.clone();
    r.visible = true;
    return [s, p, r];
  }

  /** via tutto (cambio di mondo) */
  clear() {
    this.printAge.fill(PRINT_LIFE);
    for (let i = 0; i < MAX_PRINTS; i++) this.prints.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
    this.prints.instanceMatrix.needsUpdate = true;
    for (const m of this.mist) (m.s.visible = false), (m.t = m.max);
    this.rock.visible = false;
    this.rockFly = null;
    this.voli.length = 0;
    if (this.dying) this.hooks.dispose(this.dying.rig);
    this.dying = null;
    this.at = null;
  }

  /** Un evento del gigante. `hx`,`hz`: dov'è il mio eroe (per quanto forte arrivano i passi). */
  event(e: Extract<GameEvent, { k: 'gigante' }>, hx: number, hz: number) {
    if (e.chi !== this.chi) return;
    const d = Math.hypot(e.x - hx, e.z - hz);
    const near = Math.max(0, 1 - d / STEP_HEAR_R);
    const R = Math.random;
    switch (e.what) {
      case 'passo': {
        // la terra trema: forte vicino, appena un fremito lontano
        this.hooks.shake(0.03 + near * near * 0.2);
        const face = this.at && Math.hypot(this.at.x - e.x, this.at.z - e.z) < 3 ? this.face : 0;
        const side = e.foot ? 1 : -1;
        const fx = e.x + Math.cos(face) * side * 0.42;
        const fz = e.z - Math.sin(face) * side * 0.42;
        this.addPrint(fx, fz, face);
        if (d < 30) for (let i = 0; i < (this.hooks.lowFx() ? 4 : 9); i++) this.hooks.spark(fx + (R() - 0.5) * 0.8, 0.08, fz + (R() - 0.5) * 0.8, (R() - 0.5) * 2.2, 0.6 + R() * 0.9, (R() - 0.5) * 2.2, 0.5 + R() * 0.3, 0.1 + R() * 0.06, this.col.dust, 2);
        break;
      }
      case 'richiamo':
        this.puffBurst(e.x, e.z, 6, 2.5);
        break;
      case 'entrata':
        // l'entrata: la nebbia esplode attorno, polvere, un anello e la terra che sobbalza
        this.hooks.shake(0.6);
        this.hooks.ring(e.x, e.z, 5.5, this.tinta);
        this.puffBurst(e.x, e.z, MIST_N, 5);
        for (let i = 0; i < (this.hooks.lowFx() ? 18 : 40); i++) {
          const a = R() * Math.PI * 2;
          const s = 3 + R() * 4;
          this.hooks.spark(e.x + Math.cos(a) * 1.2, 0.2, e.z + Math.sin(a) * 1.2, Math.cos(a) * s, 1 + R() * 2.5, Math.sin(a) * s, 0.7 + R() * 0.5, 0.14 + R() * 0.1, R() < 0.6 ? this.col.mist : this.col.dust, 2.5);
        }
        break;
      case 'fase':
        // fase nuova: gli occhi si accendono con un lampo azzurro e la nebbia si alza
        this.hooks.shake(0.5);
        this.hooks.ring(e.x, e.z, 4 + (e.ph ?? 1), this.lampo);
        this.puffBurst(e.x, e.z, 10, 4);
        for (let i = 0; i < 26; i++) {
          const a = R() * Math.PI * 2;
          this.hooks.spark(e.x, 3.6 + R() * 0.6, e.z, Math.cos(a) * 3, R() * 2, Math.sin(a) * 3, 0.6 + R() * 0.4, 0.09, R() < 0.7 ? this.col.eyes : this.col.mist, 1);
        }
        break;
      case 'gesto':
      case 'pestone':
        // la mano raccolta su e giù: sbuffi di nebbia attorno, e per il pestone la polvere
        this.puffBurst(e.x, e.z, 4, 1.5);
        if (e.what === 'pestone') this.hooks.ring(e.x, e.z, 3, '#ff8a6a');
        break;
      case 'palla':
        this.voli = (e.pts ?? []).map(([x, z, t]) => ({ x, z, t }));
        this.voloT = 0;
        this.voloDa.set(e.x, HAND_Y, e.z);
        break;
      case 'masso':
        // strappa un masso e lo lancia ad arco sul bersaglio (che si accende a terra)
        if (e.tx !== undefined && e.tz !== undefined) {
          this.rockFly = { x0: e.x, z0: e.z, x1: e.tx, z1: e.tz, t: -0.55, max: 0.95 };
          for (let i = 0; i < 14; i++) this.hooks.spark(e.x + (R() - 0.5) * 1.5, 0.1, e.z + (R() - 0.5) * 1.5, (R() - 0.5) * 2, 2 + R() * 2, (R() - 0.5) * 2, 0.6, 0.12, this.col.stone, 6);
        }
        break;
      case 'caduta':
        // la caduta vera la fa `die`; qui la nebbia che si apre
        this.puffBurst(e.x, e.z, MIST_N, 3);
        break;
    }
  }

  /** il pallone: i punti dove tocca terra e quando, il tempo passato, da dove è partito */
  private voli: { x: number; z: number; t: number }[] = [];
  private voloT = 0;
  private voloDa = new THREE.Vector3();
  private scia = 0;

  /** Il pallone vola da un rimbalzo all'altro con gli stessi tempi dei colpi; a riposo ci palleggia. */
  private rimbalza(dt: number) {
    const b = this.rock, a = this.at;
    const lampo = (x: number, y: number, z: number, n: number, f: number) => {
      for (let i = 0; i < n; i++) {
        const q = Math.random() * Math.PI * 2;
        this.hooks.spark(x, y, z, Math.cos(q) * f, f * (0.5 + Math.random() * 0.8), Math.sin(q) * f, 0.45 + Math.random() * 0.35, 0.1 + Math.random() * 0.08, i % 3 ? this.col.eyes : this.col.mist, 7);
      }
    };
    let schiaccia = 1;
    if (this.voli.length) {
      const p = this.voli[0], prima = this.voloT;
      this.voloT += dt;
      const inizio = this.voloDa.y > 1 ? Math.max(0.55, p.t - 1.1) : this.inizio;
      const T = this.voloT;
      b.visible = true;
      if (T < inizio) {
        // sta caricando il tiro: il pallone è nella mano alzata
        const f = this.face;
        b.position.set((a?.x ?? this.voloDa.x) + Math.sin(f) * 0.5 - Math.cos(f) * -1, HAND_Y + 0.35, (a?.z ?? this.voloDa.z) + Math.cos(f) * 0.5 - Math.sin(f) * 1);
        this.voloDa.set(b.position.x, HAND_Y, b.position.z);
      } else {
        const k = Math.min(1, (T - inizio) / Math.max(0.05, p.t - inizio));
        const L = Math.hypot(p.x - this.voloDa.x, p.z - this.voloDa.z);
        b.position.set(this.voloDa.x + (p.x - this.voloDa.x) * k, this.voloDa.y * (1 - k) + 0.55 * k + Math.sin(k * Math.PI) * (this.voloDa.y > 1 ? 2.6 : 1.2 + L * 0.35), this.voloDa.z + (p.z - this.voloDa.z) * k);
        this.scia += dt;
        if (this.scia > (this.hooks.lowFx() ? 0.06 : 0.03)) {
          this.scia = 0;
          this.hooks.spark(b.position.x, b.position.y, b.position.z, (Math.random() - 0.5) * 0.6, 0.2, (Math.random() - 0.5) * 0.6, 0.45, 0.2, Math.random() < 0.6 ? this.col.eyes : this.col.mist, 0);
        }
        if (k >= 1) {
          lampo(p.x, 0.3, p.z, this.hooks.lowFx() ? 8 : 18, 3.4);
          this.hooks.shake(0.22);
          this.voloDa.set(p.x, 0.55, p.z);
          this.inizio = Math.max(prima, p.t);
          this.voli.shift();
        }
      }
    } else if (a && !this.salto) {
      // palleggia accanto alla mano destra mentre cammina
      this.voloT += dt;
      const k = (this.voloT * 1.25) % 1, f = this.face, h = Math.abs(Math.sin(k * Math.PI));
      b.visible = true;
      const X = a.x + Math.cos(f) * 1.35 + Math.sin(f) * 0.75, Z = a.z - Math.sin(f) * 1.35 + Math.cos(f) * 0.75, m = Math.min(1, dt * 14);
      b.position.set(b.position.x + (X - b.position.x) * (Math.abs(X - b.position.x) > 6 ? 1 : m), 0.5 + h * 1.15, b.position.z + (Z - b.position.z) * (Math.abs(Z - b.position.z) > 6 ? 1 : m));
      schiaccia = h < 0.16 ? 0.84 : 1;
    } else if (a && this.salto) {
      // la schiacciata: lo porta sopra la testa
      b.visible = true;
      b.position.set(this.salto.x + Math.sin(this.face) * 0.6, this.salto.y + HAND_Y + 0.4, this.salto.z + Math.cos(this.face) * 0.6);
    } else b.visible = false;
    b.scale.set(1 / Math.sqrt(schiaccia), schiaccia, 1 / Math.sqrt(schiaccia));
    b.rotation.x += dt * 6;
    b.rotation.z += dt * 2.5;
  }
  private inizio = 0;
  /** dove si trova mentre è in aria (la schiacciata) */
  salto: { x: number; y: number; z: number } | null = null;

  /** dove guardava Barrù l'ultima volta (le orme vanno nel verso del passo) */
  private face = 0;

  private addPrint(x: number, z: number, face: number) {
    const i = this.nextPrint;
    this.nextPrint = (i + 1) % MAX_PRINTS;
    this.printAge[i] = 0;
    this.printPos[i] = { x, z, face };
  }

  private puffBurst(x: number, z: number, n: number, speed: number) {
    let left = n;
    for (const m of this.mist) {
      if (left <= 0) break;
      if (m.t < m.max * 0.6) continue;
      left--;
      const a = Math.random() * Math.PI * 2;
      this.spawnPuff(m, x + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2, Math.cos(a) * speed, Math.sin(a) * speed, 1.4 + Math.random());
    }
  }

  private spawnPuff(m: BarruFx['mist'][number], x: number, z: number, vx: number, vz: number, max: number) {
    m.t = 0;
    m.max = max;
    m.vx = vx;
    m.vz = vz;
    m.vy = 0.25 + Math.random() * 0.35;
    m.s0 = 1.4 + Math.random() * 1.4;
    m.s.position.set(x, 0.5 + Math.random() * 0.4, z);
    m.s.visible = true;
  }

  /** A ogni fotogramma: orme che svaniscono, nebbia attorno a Barrù, il masso in volo, la caduta. */
  frame(dt: number, units: readonly Unit[], camX: number, camZ: number) {
    // dov'è Barrù (vivo e vicino alla camera)
    this.at = null;
    for (const u of units)
      if (u.defId === this.chi && !u.dead && Math.abs(u.x - camX) < 40 && Math.abs(u.z - camZ) < 40) {
        this.at = { x: u.x, z: u.z, ph: barruPhase(u.hp, u.maxHp), awake: u.awake };
        this.face = u.face;
        break;
      }
    // inquadratura: quando è vicino la camera si allarga per farlo stare tutto (sale piano, scende piano)
    const near = this.at && Math.hypot(this.at.x - camX, this.at.z - camZ) < (this.at.awake ? 26 : 18);
    if (this.at) {
      this.camX = this.at.x;
      this.camZ = this.at.z;
    }
    const want = near ? 1 : 0;
    this.camK += (want - this.camK) * Math.min(1, dt * (want > this.camK ? 1.1 : 0.7));
    if (this.camK < 0.001) this.camK = 0;
    // orme
    let dirty = false;
    for (let i = 0; i < MAX_PRINTS; i++) {
      if (this.printAge[i] >= PRINT_LIFE) continue;
      this.printAge[i] += dt;
      const a = this.printAge[i];
      const p = this.printPos[i];
      // compaiono subito (schiacciate), restano, poi si restringono e spariscono
      const s = a >= PRINT_LIFE ? 0 : a > PRINT_LIFE - 4 ? (PRINT_LIFE - a) / 4 : 1;
      this.q.setFromAxisAngle(this.v.set(0, 1, 0), p.face);
      this.m4.compose(this.v.set(p.x, 0.025, p.z), this.q, this.sc.set(s, 1, s));
      this.prints.setMatrixAt(i, this.m4);
      dirty = true;
    }
    if (dirty) this.prints.instanceMatrix.needsUpdate = true;
    // nebbia: sbuffi che salgono attorno ai suoi piedi, più fitti nelle fasi avanzate
    if (this.at) {
      const rate = (this.at.awake ? 3 + this.at.ph * 2 : 2.2) * (this.hooks.lowFx() ? 0.5 : 1);
      if (Math.random() < rate * dt) {
        const m = this.mist.find((x) => x.t >= x.max);
        if (m) {
          const a = Math.random() * Math.PI * 2;
          const r = 1 + Math.random() * 1.6;
          this.spawnPuff(m, this.at.x + Math.cos(a) * r, this.at.z + Math.sin(a) * r, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 2.4 + Math.random() * 1.2);
        }
      }
    }
    for (const m of this.mist) {
      if (m.t >= m.max) continue;
      m.t += dt;
      const k = m.t / m.max;
      if (k >= 1) {
        m.s.visible = false;
        continue;
      }
      m.s.position.x += m.vx * dt;
      m.s.position.z += m.vz * dt;
      m.s.position.y += m.vy * dt;
      m.vx *= 1 - dt * 1.5;
      m.vz *= 1 - dt * 1.5;
      m.s.scale.setScalar(m.s0 * (0.6 + k * 0.9));
      (m.s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.42;
    }
    if (this.palla) this.rimbalza(dt);
    // il masso: parte dalla mano alzata, vola ad arco e si schianta
    const rf = this.rockFly;
    if (rf) {
      rf.t += dt;
      if (rf.t < 0) {
        // lo tiene alto sopra la testa mentre prende la mira
        this.rock.visible = true;
        this.rock.position.set(rf.x0, HAND_Y + Math.sin(rf.t * 20) * 0.05, rf.z0);
      } else {
        const k = Math.min(1, rf.t / rf.max);
        this.rock.position.set(rf.x0 + (rf.x1 - rf.x0) * k, HAND_Y * (1 - k) + Math.sin(k * Math.PI) * 4 + 0.4 * k, rf.z0 + (rf.z1 - rf.z0) * k);
        this.rock.rotation.x += dt * 7;
        this.rock.rotation.z += dt * 5;
        if (k >= 1) {
          this.rock.visible = false;
          this.rockFly = null;
          this.hooks.shake(0.35);
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * Math.PI * 2;
            this.hooks.spark(rf.x1, 0.3, rf.z1, Math.cos(a) * 4, 2 + Math.random() * 3, Math.sin(a) * 4, 0.7, 0.14, i % 2 ? this.col.stone : this.col.dust, 8);
          }
        }
      }
    }
    if (this.dying) this.fall(dt);
  }

  /**
   * La sconfitta: barcolla, cade in ginocchio, poi crolla in avanti a faccia in giù con una scossa
   * enorme e affonda piano nella sua nebbia. Prende il modello al posto della caduta comune.
   */
  die(rig: Rig) {
    this.voli.length = 0;
    if (this.dying) this.hooks.dispose(this.dying.rig);
    // niente lampo rosso rimasto dalla carica: crolla coi suoi colori
    for (const m of rig.mats) {
      const be = m.userData.baseEmissive as THREE.Color | undefined;
      if (be) m.emissive.copy(be);
      if (typeof m.userData.baseEI === 'number') m.emissiveIntensity = m.userData.baseEI;
    }
    this.dying = { rig, t: 0, boom: false };
  }

  private fall(dt: number) {
    const d = this.dying!;
    d.t += dt;
    const r = d.rig;
    const t = d.t;
    const p = PARTS.get(r);
    if (p) p.eyes.emissiveIntensity = Math.max(0, p.eyes.emissiveIntensity - dt * 2);
    // 0-0,9 s: barcolla; 0,9-1,6 s: in ginocchio; 1,6-2,4 s: crolla avanti; poi affonda
    if (t < 0.9) {
      r.body.rotation.z = Math.sin(t * 9) * 0.08 * (1 - t / 0.9);
      r.body.rotation.x = -0.1 * Math.sin((t / 0.9) * Math.PI);
      if (r.armL) r.armL.rotation.z = -0.4 * Math.sin((t / 0.9) * Math.PI);
      if (r.armR) r.armR.rotation.z = 0.4 * Math.sin((t / 0.9) * Math.PI);
    } else if (t < 1.6) {
      const k = easeInOut((t - 0.9) / 0.7);
      r.body.position.y = -0.5 * k * BARRU_SCALE * 0.5;
      if (r.legL) r.legL.rotation.x = -1.4 * k;
      if (r.legR) r.legR.rotation.x = -1.3 * k;
      r.body.rotation.x = 0.15 * k;
      if (r.head) r.head.rotation.x = 0.35 * k;
    } else {
      const k = Math.min(1, (t - 1.6) / 0.8);
      const e = k * k;
      r.root.rotation.x = e * 1.42;
      if (r.armL) r.armL.rotation.x = -2.2 * e;
      if (r.armR) r.armR.rotation.x = -2.0 * e;
      if (k >= 1 && !d.boom) {
        d.boom = true;
        // lo schianto: scossa enorme, polvere e nebbia che si spandono a terra
        this.hooks.shake(0.9);
        const fx = r.root.position.x + Math.sin(r.root.rotation.y) * 3;
        const fz = r.root.position.z + Math.cos(r.root.rotation.y) * 3;
        this.hooks.ring(fx, fz, 6, this.tinta);
        this.puffBurst(fx, fz, MIST_N, 4);
        for (let i = 0; i < (this.hooks.lowFx() ? 25 : 60); i++) {
          const a = Math.random() * Math.PI * 2;
          const s = 2 + Math.random() * 5;
          this.hooks.spark(fx + Math.cos(a) * 2, 0.15, fz + Math.sin(a) * 2, Math.cos(a) * s, 0.8 + Math.random() * 2, Math.sin(a) * s, 0.9 + Math.random() * 0.6, 0.15 + Math.random() * 0.12, Math.random() < 0.5 ? this.col.dust : this.col.mist, 2);
        }
      }
      if (t > 3.2) r.root.position.y -= dt * 0.9;
      if (t > 4.2) r.root.scale.setScalar(Math.max(0.001, r.root.scale.x * (1 - dt * 3)));
    }
    if (t > 5.2) {
      this.hooks.dispose(r);
      this.dying = null;
    }
  }
}

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
