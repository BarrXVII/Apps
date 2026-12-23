// La carovana in viaggio (game/caravan.ts): il carro col telone, le ruote grandi che girano, il bue
// che lo tira camminando e il mercante a cassetta con le redini. Low poly anni '90 come il resto.
// Un solo modello, costruito la prima volta e poi solo spostato: nessun materiale nuovo in gioco
// (warmObjects lo mette nel warmUp della vista).
import * as THREE from 'three';
import { Kit, at, compactRig, outline, shade, type Rig } from './models';
import { curve, profile, sheet, type V3 } from './forme-corpi';
import { puffTex } from './fxtex';
import { minuto } from './berretto';
import { limb, tufts } from './mostri';
import { buildHuman, mix } from './umani';
import { sguardo, type Viso } from './viso';
import { heroById, type Skin } from '../game/heroes';
import type { CarView } from '../game/caravan';

const WOOD = ['#a06a3c', '#825432', '#654328', '#bc8450'];
const CLOTH = ['#efe4ca', '#dccfae'];
const STRIPE = '#b23c30';
const IRON = '#4c4f5a';
const OX = { manto: '#b4875a', crema: '#efe2cc', scuro: '#40301f' };
const COAT = '#3f7450';
const SKIN = '#dca988';

export interface CaravanHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, color: THREE.Color, g: number): void;
  lowFx(): boolean;
}

interface Model {
  root: THREE.Group;
  cart: THREE.Group;
  wheels: THREE.Object3D[];
  legs: THREE.Object3D[];
  oxHead: THREE.Object3D;
  tail: THREE.Object3D;
  driver: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  testa: THREE.Object3D;
  viso?: Viso;
  lamp: THREE.Object3D;
  ring: THREE.Mesh;
  bar: THREE.Group;
  barFill: THREE.Mesh;
  mats: THREE.Material[];
}

const WHEEL_R = 0.44;

/** Il mercante: stesso corpo e stesso viso degli abitanti, seduto, col cappellaccio e la barba grigia. */
function mercante(k: Kit) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const base = heroById('bruno');
  const def = { ...base, hat: 'nessuno' as const, chest: 'cappotto' as const, face: ['rughe' as const], look: { hair: 'rasati' as const, color: '#8d8378', iris: '#4a3420' }, cape: false, outfit: ['barba' as const], build: 'umano' as const };
  const skin: Skin = { id: 'npc', name: '', rarity: 'comune', main: COAT, second: '#5a4632', trim: '#c89a3a', skin: SKIN };
  const vuoto = () => new THREE.Group();
  const rig = buildHuman(k, def, skin, [], root, body, { weapon: () => ({ main: vuoto(), off: null, offPose: 0, runes: null }) });
  // seduto a cassetta: ginocchia in avanti, le mani che tengono le redini
  rig.legL!.rotation.set(-1.32, 0.12, 0);
  rig.legR!.rotation.set(-1.32, -0.12, 0);
  // il cappellaccio: tesa larga che ondeggia, cupola ammaccata, nastro rosso e una penna
  const R = 0.29;
  const h = new THREE.Group();
  h.add(k.geo(sheet((u, v) => { const t = -u * Math.PI * 2; const r = (1.0 + (1 - v) * (0.66 - 0.2 * Math.max(0, Math.cos(t)))) * R; return [Math.sin(t) * r, (0.44 + (1 - v) * (0.04 + Math.cos(t * 2) * 0.1)) * R, Math.cos(t) * r - 0.03 * R]; }, 16, 2, 0.05 * R, '#7a4e2c', (_u, v) => 1.12 - v * 0.35)));
  h.add(k.loft([{ p: [0, 0.4 * R, -0.03 * R], w: 1.08 * R, d: 1.08 * R, l: 0.8 }, { p: [0, 0.85 * R, -0.03 * R], w: 0.98 * R, d: 0.96 * R }, { p: [0, 1.2 * R, -0.05 * R], w: 0.82 * R, d: 0.74 * R, l: 1.12, f: 0.05 }, { p: [0, 1.3 * R, -0.06 * R], w: 0.6 * R, d: 0.5 * R, l: 1.2, f: 0.08 }], '#7a4e2c', undefined, { seg: 14, folds: 2, b: -0.12 * R }));
  h.add(k.loft([{ p: [0, 0.5 * R, -0.03 * R], w: 1.1 * R, d: 1.1 * R, l: 0.85 }, { p: [0, 0.72 * R, -0.03 * R], w: 1.05 * R, d: 1.04 * R, l: 1.15 }], STRIPE, undefined, { seg: 14, a: 0.001, b: 0.001 }));
  h.add(k.geo(sheet((u, v) => { const w = Math.sin(Math.min(1, 0.1 + v * 0.9) * Math.PI) * 0.16; return [(1.06 + v * 0.12) * R, (0.55 + v * 1.0) * R, (0.1 - v * 0.75 + (0.5 - u) * w * 2) * R]; }, 2, 5, 0.02 * R, '#e8dcc0', (u, v) => (v > 0.75 ? '#c23a2a' : u === 0.5 ? 0.7 : 1))));
  // calato all'indietro: dall'alto la tesa non copre gli occhi
  h.rotation.x = -0.3;
  h.position.set(0, 0.02, -0.03);
  rig.head!.add(h);
  // sciarpa e catena da mercante con la moneta d'oro
  body.add(k.loft(curve([[0.13, 0.86, 0.1], [0.16, 0.89, -0.03], [0, 0.9, -0.13], [-0.16, 0.89, -0.03], [-0.1, 0.84, 0.13], [0.05, 0.78, 0.18]], 12).map((p) => ({ p, w: 0.045, d: 0.035 })), '#c8963a', undefined, { seg: 6, side: [0, 1, 0] }));
  root.scale.setScalar(0.86);
  return { root, armL: rig.armL!, armR: rig.armR!, legL: rig.legL!, legR: rig.legR!, head: rig.head!, viso: rig.viso, sway: rig.sway ?? [] };
}

/** Il bue: schiena dritta, spalle alte, giogaia, muso largo e chiaro, macchie crema sul manto. */
function bue(k: Kit) {
  const ox = new THREE.Group();
  const lo = shade(OX.manto, 0.62);
  ox.add(k.loft([
    { p: [0, 0.83, -0.62], w: 0.12, d: 0.15, l: 0.85 },
    { p: [0, 0.83, -0.52], w: 0.24, d: 0.25, l: 0.96 },
    { p: [0, 0.81, -0.32], w: 0.275, d: 0.29 },
    { p: [0, 0.77, -0.05], w: 0.3, d: 0.315 },
    { p: [0, 0.78, 0.2], w: 0.29, d: 0.33, l: 1.04 },
    { p: [0, 0.83, 0.42], w: 0.235, d: 0.3, l: 1.06 },
    { p: [0, 0.9, 0.58], w: 0.15, d: 0.2, l: 1.02 },
    { p: [0, 0.96, 0.7], w: 0.115, d: 0.15 },
  ], OX.manto, undefined, { seg: 13 }));
  // ventre chiaro, giogaia sotto il collo, garrese alto e la riga scura sulla schiena (si legge dall'alto)
  ox.add(k.loft([{ p: [0, 0.6, -0.42], w: 0.14, d: 0.09 }, { p: [0, 0.53, -0.1], w: 0.215, d: 0.11 }, { p: [0, 0.54, 0.2], w: 0.19, d: 0.12 }, { p: [0, 0.6, 0.44], w: 0.1, d: 0.12 }, { p: [0, 0.72, 0.62], w: 0.045, d: 0.1 }], OX.crema, undefined, { seg: 9 }));
  ox.add(k.loft([{ p: [0, 1.02, -0.02], w: 0.1, d: 0.07 }, { p: [0, 1.07, 0.18], w: 0.15, d: 0.1, l: 1.05 }, { p: [0, 1.05, 0.38], w: 0.1, d: 0.1 }], OX.manto, undefined, { seg: 9 }));
  ox.add(k.loft([{ p: [0, 1.03, -0.56], w: 0.03, d: 0.03 }, { p: [0, 1.085, -0.3], w: 0.055, d: 0.03 }, { p: [0, 1.08, -0.04], w: 0.05, d: 0.03 }, { p: [0, 1.15, 0.18], w: 0.055, d: 0.03 }, { p: [0, 1.12, 0.4], w: 0.05, d: 0.035 }, { p: [0, 1.08, 0.62], w: 0.045, d: 0.03 }], lo, undefined, { seg: 6 }));
  // macchie crema ritagliate sul fianco e sulla groppa
  const fianco = profile([{ y: -0.62, w: 0.12, d: 0.15, z: 0.83 }, { y: -0.52, w: 0.24, d: 0.25, z: 0.83 }, { y: -0.32, w: 0.275, d: 0.29, z: 0.81 }, { y: -0.05, w: 0.3, d: 0.315, z: 0.77 }, { y: 0.2, w: 0.29, d: 0.33, z: 0.78 }, { y: 0.42, w: 0.235, d: 0.3, z: 0.83 }]);
  const sul = (a: number, z: number, l: number): V3 => { const q = fianco.at(z); return [Math.sin(a) * (q.w + l), q.z + Math.cos(a) * (q.d + l), z]; };
  for (const [a, z, w, h] of [[1.25, -0.1, 0.5, 0.17], [0.75, -0.36, 0.42, 0.12], [-1.1, 0.12, 0.5, 0.14], [-1.0, -0.3, 0.5, 0.13], [1.5, 0.28, 0.34, 0.09]] as const)
    ox.add(minuto(k.geo(sheet((u, v) => { const t = u * Math.PI * 2, r = 0.06 + v * (0.94 + Math.sin(u * Math.PI * 6 + a * 5) * 0.16); return sul(a + Math.cos(t) * r * w, z - Math.sin(t) * r * h, 0.012 - v * 0.004); }, 11, 2, 0.004, OX.crema))));
  // anche che sporgono sotto la pelle
  for (const s of [-1, 1]) ox.add(k.loft([{ p: [s * 0.14, 0.99, -0.5], w: 0.05, d: 0.06 }, { p: [s * 0.18, 1.0, -0.4], w: 0.07, d: 0.065, l: 1.1 }, { p: [s * 0.19, 0.95, -0.28], w: 0.05, d: 0.06 }], OX.manto, undefined, { seg: 7 }));

  const oxHead = new THREE.Group();
  oxHead.add(k.loft([
    { p: [0, 0.03, -0.16], w: 0.115, d: 0.13, l: 0.9 },
    { p: [0, 0.05, -0.03], w: 0.155, d: 0.15, l: 1 },
    { p: [0, 0.02, 0.1], w: 0.135, d: 0.135, l: 1.05 },
    { p: [0, -0.05, 0.24], w: 0.1, d: 0.1, l: 1.04 },
    { p: [0, -0.09, 0.32], w: 0.105, d: 0.09 },
  ], OX.manto, undefined, { seg: 11 }));
  oxHead.add(k.loft([{ p: [0, -0.085, 0.3], w: 0.115, d: 0.1, l: 0.95 }, { p: [0, -0.105, 0.38], w: 0.132, d: 0.1, l: 1.05 }, { p: [0, -0.115, 0.44], w: 0.1, d: 0.07, l: 1.1 }], '#ecdcc6', undefined, { seg: 11, b: 0.012 }));
  // lista bianca sulla fronte
  oxHead.add(k.loft([{ p: [0, 0.175, -0.02], w: 0.03, d: 0.022 }, { p: [0, 0.145, 0.1], w: 0.055, d: 0.022 }, { p: [0, 0.06, 0.22], w: 0.045, d: 0.024 }, { p: [0, 0.005, 0.31], w: 0.05, d: 0.02 }], OX.crema, undefined, { seg: 7 }));
  for (const s of [-1, 1]) {
    // narici, bocca, occhio grande con la palpebra
    oxHead.add(minuto(k.loft([{ p: [s * 0.055, -0.075, 0.425], w: 0.026, d: 0.02 }, { p: [s * 0.062, -0.075, 0.452], w: 0.02, d: 0.014 }], '#4a2a22', undefined, { seg: 7, b: 0 })));
    oxHead.add(minuto(limb(k, [[0, -0.15, 0.447], [s * 0.06, -0.155, 0.43], [s * 0.115, -0.14, 0.37]], [0.007, 0.008, 0.004], '#7a5244', { seg: 4 })));
    oxHead.add(k.loft([{ p: [s * 0.1, 0.055, 0.135], w: 0.036, d: 0.04 }, { p: [s * 0.128, 0.062, 0.15], w: 0.031, d: 0.034 }], '#17100c', undefined, { seg: 9, side: [0, 1, 0] }));
    oxHead.add(minuto(at(k.sph(0.0095, '#ffffff', { emissive: '#ffffff', ei: 0.5 }, 5), s * 0.146, 0.077, 0.158)));
    oxHead.add(limb(k, [[s * 0.075, 0.1, 0.17], [s * 0.128, 0.108, 0.145], [s * 0.155, 0.085, 0.09]], [0.012, 0.018, 0.01], lo, { seg: 5 }));
    // corna a lira e orecchie a foglia, aperte di lato
    oxHead.add(limb(k, [[s * 0.075, 0.14, -0.06], [s * 0.2, 0.17, -0.06], [s * 0.3, 0.24, -0.02], [s * 0.315, 0.37, 0.03]], [0.042, 0.038, 0.027, 0.004], '#efe4c8', { n: 6, seg: 7, tip: '#5a4636' }));
    oxHead.add(k.loft([{ p: [s * 0.11, 0.07, -0.08], w: 0.025, d: 0.018 }, { p: [s * 0.2, 0.05, -0.09], w: 0.052, d: 0.02, l: 1.05 }, { p: [s * 0.29, 0.005, -0.1], w: 0.034, d: 0.014 }, { p: [s * 0.33, -0.02, -0.1], w: 0.004 }], lo, undefined, { seg: 6, side: [0, 1, 0] }));
  }
  // ciuffo sulla fronte, anello al naso, collare col campanaccio
  tufts(k, oxHead, [[[0, 0.18, -0.06], [0, 0.02, 0.15], 0.05], [[-0.05, 0.17, -0.06], [-0.045, 0.01, 0.13], 0.042], [[0.05, 0.17, -0.06], [0.045, 0.01, 0.13], 0.042]], lo, OX.scuro, 5);
  oxHead.add(at(k.mesh(new THREE.TorusGeometry(0.032, 0.008, 5, 10), '#d8b040'), 0, -0.135, 0.455, 0.25, 0, 0));
  oxHead.add(k.loft([{ p: [0, -0.02, -0.17], w: 0.145, d: 0.165 }, { p: [0, -0.015, -0.12], w: 0.152, d: 0.17, l: 1.15 }], '#8a3a26', undefined, { seg: 12, a: 0.001, b: 0.001 }));
  oxHead.add(k.loft([{ p: [0, -0.3, -0.12], w: 0.068, d: 0.056, l: 0.85 }, { p: [0, -0.24, -0.13], w: 0.056, d: 0.045 }, { p: [0, -0.19, -0.13], w: 0.034, d: 0.03, l: 1.25 }], '#d8ae3a', undefined, { seg: 8, a: -0.01 }));
  ox.add(at(oxHead, 0, 1.0, 0.76));
  // il giogo: una trave intagliata e i due archi che abbracciano il collo
  ox.add(k.loft([-0.44, -0.36, -0.2, 0, 0.2, 0.36, 0.44].map((x, i) => ({ p: [x, 1.17 + [0.02, 0, 0.035, 0.05, 0.035, 0, 0.02][i], 0.5] as V3, w: [0.035, 0.05, 0.06, 0.052, 0.06, 0.05, 0.035][i], d: 0.052, l: 0.95 + (i % 2) * 0.2 })), WOOD[0], undefined, { seg: 7, side: [0, 1, 0] }));
  for (const x of [-0.29, 0.29]) ox.add(k.loft([{ p: [x - 0.02, 1.185, 0.5], w: 0.066 }, { p: [x + 0.02, 1.185, 0.5], w: 0.066, l: 1.2 }], STRIPE, undefined, { seg: 7, side: [0, 1, 0], a: 0.001, b: 0.001 }));
  ox.add(limb(k, [[-0.2, 1.2, 0.5], [-0.215, 0.9, 0.5], [-0.13, 0.66, 0.52], [0, 0.6, 0.53], [0.13, 0.66, 0.52], [0.215, 0.9, 0.5], [0.2, 1.2, 0.5]], [0.022], WOOD[3], { n: 10, seg: 5, side: [0, 0, 1] }));
  // zampe: coscia, ginocchio, stinco e zoccolo spaccato
  const legs: THREE.Object3D[] = [];
  for (const [x, z, back] of [[-0.18, 0.36, 0], [0.18, 0.36, 0], [-0.17, -0.42, 1], [0.17, -0.42, 1]] as const) {
    const g = new THREE.Group();
    g.add(back
      ? limb(k, [[0, 0.14, 0.02], [0, -0.08, 0.04], [0, -0.28, -0.03], [0, -0.38, -0.06], [0, -0.55, -0.01]], [0.11, 0.125, 0.07, 0.052, 0.05], OX.manto, { seg: 8, flat: 1.3, l: [1, 1.02, 0.9, 0.85, 0.8] })
      : limb(k, [[0, 0.12, 0], [0, -0.1, 0], [0, -0.28, 0.01], [0, -0.36, 0.012], [0, -0.55, 0]], [0.09, 0.098, 0.062, 0.066, 0.05], OX.manto, { seg: 8, flat: 1.2, l: [1, 1.02, 0.94, 0.9, 0.8] }));
    // calza chiara sopra lo zoccolo
    g.add(k.loft([{ p: [0, -0.56, 0], w: 0.056, l: 0.95 }, { p: [0, -0.46, 0], w: 0.056, d: 0.06, l: 1.05 }], OX.crema, undefined, { seg: 8, a: 0.001, b: 0.001 }));
    for (const s of [-1, 1]) g.add(k.loft([{ p: [s * 0.03, -0.612, 0.02], w: 0.036, d: 0.062, l: 0.9 }, { p: [s * 0.027, -0.55, 0.005], w: 0.028, d: 0.048, l: 1.2 }], OX.scuro, undefined, { seg: 6, a: 0.004, b: 0.004 }));
    ox.add(at(g, x, 0.62, z));
    legs.push(g);
  }
  const tail = new THREE.Group();
  tail.add(limb(k, [[0, 0, 0], [0, -0.1, -0.05], [0, -0.3, -0.06], [0, -0.46, -0.03]], [0.034, 0.026, 0.02, 0.018], OX.manto, { n: 5, seg: 6 }));
  tail.add(k.loft([{ p: [0, -0.43, -0.03], w: 0.022 }, { p: [0, -0.52, -0.02], w: 0.05, d: 0.045 }, { p: [0, -0.63, 0], w: 0.006 }], OX.scuro, undefined, { seg: 6 }));
  ox.add(at(tail, 0, 0.96, -0.62));
  return { ox, oxHead, legs, tail };
}

function build(): Model {
  const k = new Kit();
  const root = new THREE.Group();
  const cart = new THREE.Group();
  root.add(cart);
  // ── il carro: longheroni, pianale di assi, sponde a listelli che si aprono verso l'alto ──
  for (const x of [-1, 1]) cart.add(k.loft([{ p: [x * 0.36, 0.6, -1.5], w: 0.045, d: 0.06, n: 4, l: 0.8 }, { p: [x * 0.36, 0.6, 0.36], w: 0.045, d: 0.06, n: 4 }], WOOD[2], undefined, { seg: 8 }));
  for (let i = 0; i < 7; i++) cart.add(k.loft([{ p: [-0.6, 0.68, -1.3 + i * 0.255], w: 0.118, d: 0.026, n: 5 }, { p: [0.6, 0.68 + (i % 3) * 0.004, -1.3 + i * 0.255], w: 0.118, d: 0.026, n: 5 }], WOOD[i % 2 ? 0 : 3], undefined, { seg: 8, side: [0, 0, 1], a: 0.001, b: 0.001 }));
  for (const x of [-1, 1]) {
    for (let j = 0; j < 3; j++) cart.add(k.loft([-1.46, -1.0, -0.5, 0, 0.34].map((z, i) => ({ p: [x * (0.61 + j * 0.022), 0.755 + j * 0.092 + Math.abs(i - 2) * 0.006 * j, z] as V3, w: 0.022, d: 0.041, n: 4, l: 0.9 + ((i + j) % 2) * 0.16 })), WOOD[[1, 0, 1][j]], undefined, { seg: 8 }));
    // corrimano, montanti e squadrette di ferro
    cart.add(limb(k, [[x * 0.665, 1.02, -1.52], [x * 0.675, 1.0, -1.0], [x * 0.675, 0.995, -0.3], [x * 0.665, 1.03, 0.4]], [0.03, 0.034, 0.034, 0.028], WOOD[3], { n: 5, seg: 6 }));
    for (const z of [-1.36, -0.9, -0.3, 0.24]) {
      cart.add(k.loft([{ p: [x * 0.63, 0.64, z], w: 0.026, d: 0.034, n: 4 }, { p: [x * 0.69, 1.0, z], w: 0.022, d: 0.03, n: 4, l: 1.2 }], WOOD[0], undefined, { seg: 8 }));
      cart.add(minuto(at(k.sph(0.017, '#9a9ca6', {}, 5), x * 0.677, 0.78, z)));
    }
    // le stanghe: escono da sotto il pianale e salgono curve fino al giogo
    cart.add(limb(k, [[x * 0.38, 0.6, 0.1], [x * 0.42, 0.6, 0.7], [x * 0.4, 0.78, 1.4], [x * 0.37, 1.1, 2.0]], [0.042, 0.04, 0.036, 0.03], WOOD[1], { n: 7, seg: 7, l: [0.85, 1.15] }));
    cart.add(k.loft([{ p: [x * 0.38, 1.03, 1.9], w: 0.042 }, { p: [x * 0.374, 1.07, 1.97], w: 0.042 }], STRIPE, undefined, { seg: 7, a: 0.001, b: 0.001 }));
  }
  // sponda di dietro ribassata, col paletto
  for (const [y, w] of [[0.76, 0.6], [0.85, 0.62]] as const) cart.add(k.loft([{ p: [-w, y, -1.49], w: 0.04, d: 0.02, n: 4 }, { p: [w, y, -1.49], w: 0.04, d: 0.02, n: 4 }], WOOD[y > 0.8 ? 0 : 1], undefined, { seg: 8, side: [0, 1, 0], a: 0.001, b: 0.001 }));
  // la cassetta: panca col cuscino, poggiapiedi inclinato
  cart.add(k.loft([{ p: [-0.55, 0.92, 0.1], w: 0.16, d: 0.035, n: 4 }, { p: [0.55, 0.92, 0.1], w: 0.16, d: 0.035, n: 4 }], WOOD[3], undefined, { seg: 8, side: [0, 0, 1], a: 0.001, b: 0.001 }));
  cart.add(k.loft([{ p: [-0.4, 0.965, 0.09], w: 0.12, d: 0.02, l: 0.8 }, { p: [-0.36, 0.975, 0.09], w: 0.145, d: 0.036 }, { p: [0.36, 0.975, 0.09], w: 0.145, d: 0.036 }, { p: [0.4, 0.965, 0.09], w: 0.12, d: 0.02, l: 0.8 }], '#a83e30', undefined, { seg: 9, side: [0, 0, 1] }));
  cart.add(k.geo(sheet((u, v) => [(u - 0.5) * 1.2, 0.66 + v * 0.27, 0.4 + v * 0.13], 4, 2, 0.04, WOOD[0], (u, v) => (v === 0.5 ? 0.75 : 1) * (0.9 + (u * 4 % 2) * 0.1))));

  // ── il telone: tela tesa su quattro archi, che cede un poco tra l'uno e l'altro ──
  const Z0 = -1.4, Z1 = -0.02, YB = 1.0;
  const arco = (u: number, z: number, l: number): V3 => { const a = (u - 0.5) * Math.PI * 1.04; return [Math.sin(a) * (0.665 + l), YB + Math.cos(a) * (0.72 + l), z]; };
  // le righe rosse hanno il bordo netto: due file di punti vicine a ogni cambio di colore
  const VV = [0, 0.08, 0.17, 0.175, 0.29, 0.295, 0.42, 0.5, 0.58, 0.705, 0.71, 0.825, 0.83, 0.92, 1];
  const nv = VV.length - 1;
  cart.add(k.geo(sheet((u, q) => {
    const v = VV[Math.round(q * nv)];
    const t = v * 3;
    const cede = Math.abs(Math.sin(t * Math.PI)) * 0.045;
    const p = arco(u, Z0 + v * (Z1 - Z0), 0.02 - cede);
    // l'orlo in basso fa le onde tra un laccio e l'altro
    return u < 0.01 || u > 0.99 ? [p[0], p[1] - 0.03 + cede * 0.9, p[2]] : p;
  }, 12, nv, 0.018, CLOTH[0], (u, q) => { const v = VV[Math.round(q * nv)]; const su = Math.sin(u * Math.PI); return (v > 0.172 && v < 0.292) || (v > 0.707 && v < 0.827) ? mix('#94302a', '#cf4a3c', su) : 0.8 + su * 0.26 - Math.abs(Math.sin(v * 3 * Math.PI)) * 0.08; })));
  for (const z of [Z0 - 0.02, Z1 + 0.02]) cart.add(k.loft(Array.from({ length: 11 }, (_, i) => ({ p: arco(i / 10, z, 0.0), w: 0.032, l: 0.8 + Math.sin((i / 10) * Math.PI) * 0.4 })), WOOD[1], undefined, { seg: 6, side: [0, 0, 1] }));
  // toppe cucite sulla tela
  for (const [u, z, c] of [[0.36, -0.72, '#c8a868'], [0.63, -0.55, '#8aa07a']] as const) cart.add(minuto(k.geo(sheet((a, b) => { const p = arco(u + (a - 0.5) * 0.1, z - (b - 0.5) * -0.2, 0.026); return [p[0], p[1], p[2]]; }, 2, 2, 0.006, c, (a, b) => (a === 0.5 && b === 0.5 ? 1.1 : 0.9)))));
  // la tenda arrotolata sopra l'uscita e i teli raccolti ai lati
  cart.add(k.loft([-0.42, -0.2, 0, 0.2, 0.42].map((x, i) => ({ p: [x, 1.63 - Math.abs(x) * 0.25, Z0 - 0.03] as V3, w: 0.05 + (i % 2) * 0.014, l: 0.95 + (i % 2) * 0.12 })), CLOTH[1], undefined, { seg: 7, side: [0, 0, 1] }));
  for (const x of [-1, 1]) cart.add(k.loft([{ p: [x * 0.52, 1.5, Z0 + 0.02], w: 0.05 }, { p: [x * 0.6, 1.25, Z0 + 0.02], w: 0.045, l: 0.85 }, { p: [x * 0.62, 1.02, Z0 + 0.02], w: 0.07, l: 1.05 }], CLOTH[1], undefined, { seg: 7, folds: 3 }));

  // ── la merce: barile, sacchi, cassa, tappeti arrotolati, brocche appese ──
  const barile = new THREE.Group();
  barile.add(k.loft([{ p: [0, -0.19, 0], w: 0.135, l: 0.8 }, { p: [0, -0.09, 0], w: 0.17 }, { p: [0, 0.09, 0], w: 0.17, l: 1.05 }, { p: [0, 0.19, 0], w: 0.135, l: 1.2 }], WOOD[3], undefined, { seg: 11, a: -0.012, b: -0.012 }));
  for (const y of [-0.13, 0.0, 0.13]) barile.add(k.loft([{ p: [0, y - 0.014, 0], w: y ? 0.163 : 0.176 }, { p: [0, y + 0.014, 0], w: y ? 0.163 : 0.176 }], IRON, undefined, { seg: 11, a: 0.001, b: 0.001 }));
  cart.add(at(barile, -0.33, 0.89, -1.2));
  for (const [x, z, h, c] of [[0.3, -1.22, 0.36, '#cdb88c'], [0.05, -1.1, 0.3, '#b89a68'], [0.38, -0.86, 0.32, '#d8c8a0']] as const) {
    cart.add(k.loft([{ p: [x, 0.7, z], w: 0.12, d: 0.11, l: 0.75 }, { p: [x, 0.7 + h * 0.35, z], w: 0.155, d: 0.14, l: 0.95 }, { p: [x + 0.01, 0.7 + h * 0.72, z], w: 0.11, d: 0.1, l: 1.08 }, { p: [x, 0.7 + h * 0.86, z], w: 0.045 }, { p: [x, 0.7 + h, z], w: 0.075, l: 1.2 }], c, undefined, { seg: 9, b: -0.02 }));
    cart.add(k.loft([{ p: [x, 0.7 + h * 0.83, z], w: 0.054 }, { p: [x, 0.7 + h * 0.89, z], w: 0.054 }], '#7a5230', undefined, { seg: 7, a: 0.001, b: 0.001 }));
  }
  cart.add(at(k.box(0.36, 0.26, 0.34, WOOD[0]), -0.3, 0.83, -0.62), at(k.box(0.4, 0.05, 0.38, WOOD[2]), -0.3, 0.98, -0.62));
  for (const x of [-0.42, -0.18]) cart.add(at(k.box(0.045, 0.3, 0.37, IRON), x, 0.84, -0.62));
  for (const [y, c, c2] of [[1.06, '#3f6a94', '#e0c070'], [1.15, '#8a3a6a', '#e8d8b0']] as const) {
    const x = -0.3 + (y - 1.06) * 0.8;
    cart.add(k.loft([{ p: [x, y, -0.95], w: 0.055 }, { p: [x, y, -0.93], w: 0.06, c: c2 }, { p: [x, y, -0.88], w: 0.06 }, { p: [x, y, -0.4], w: 0.06 }, { p: [x, y, -0.35], w: 0.06, c: c2 }, { p: [x, y, -0.33], w: 0.055 }], c, undefined, { seg: 8, a: 0, b: 0 }));
  }
  // fuori, sul fianco: padella, brocca di rame e corda; così si capisce che vende di tutto
  cart.add(k.loft([{ p: [0.7, 0.86, -0.12], w: 0.1, d: 0.1 }, { p: [0.735, 0.86, -0.12], w: 0.11, d: 0.11, l: 1.2 }], '#5a5e6a', undefined, { seg: 11, side: [0, 0, 1], b: -0.02 }), limb(k, [[0.715, 0.95, -0.12], [0.71, 1.12, -0.11]], [0.016, 0.013], '#5a5e6a', { seg: 5 }));
  cart.add(k.loft([{ p: [0.735, 0.76, -0.62], w: 0.05, l: 0.8 }, { p: [0.735, 0.83, -0.62], w: 0.076 }, { p: [0.735, 0.91, -0.62], w: 0.04, l: 1.1 }, { p: [0.735, 0.96, -0.62], w: 0.054, l: 1.25 }], '#d07a42', undefined, { seg: 9, b: -0.02 }));
  cart.add(at(k.mesh(new THREE.TorusGeometry(0.085, 0.026, 5, 12), '#c8a868'), -0.72, 0.88, -0.6, 0, Math.PI / 2, 0), at(k.mesh(new THREE.TorusGeometry(0.07, 0.024, 5, 12), '#b08e50'), -0.742, 0.87, -0.585, 0, Math.PI / 2, 0));
  // la lanterna appesa all'arco davanti: gabbia di ferro e fiamma
  const lamp = new THREE.Group();
  lamp.add(limb(k, [[0, 0, 0], [0.012, -0.05, 0], [0, -0.1, 0]], [0.008], IRON, { seg: 4 }));
  lamp.add(k.loft([{ p: [0, -0.16, 0], w: 0.085, l: 0.9 }, { p: [0, -0.115, 0], w: 0.05 }, { p: [0, -0.09, 0], w: 0.018 }], IRON, undefined, { seg: 7 }), k.loft([{ p: [0, -0.33, 0], w: 0.055 }, { p: [0, -0.3, 0], w: 0.08, l: 1.2 }], IRON, undefined, { seg: 7 }));
  lamp.add(k.loft([{ p: [0, -0.3, 0], w: 0.05 }, { p: [0, -0.23, 0], w: 0.062 }, { p: [0, -0.165, 0], w: 0.045 }], '#ffd27a', { emissive: '#ffb347', ei: 1.4 }, { seg: 7 }));
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; lamp.add(limb(k, [[Math.cos(a) * 0.07, -0.305, Math.sin(a) * 0.07], [Math.cos(a) * 0.075, -0.155, Math.sin(a) * 0.075]], [0.008], IRON, { seg: 4 })); }
  cart.add(at(lamp, 0.5, 1.46, 0.04));

  // ── le ruote: cerchione di legno, ferro battuto, mozzo tornito e dieci raggi ──
  const wheels: THREE.Object3D[] = [];
  const cerchio = (r: number, w: number, c: string) => { const t = k.mesh(new THREE.TorusGeometry(r, w, 4, 20), c); t.rotation.y = Math.PI / 2; return t; };
  for (const x of [-1, 1]) {
    const w = new THREE.Group();
    w.add(cerchio(WHEEL_R - 0.03, 0.055, WOOD[0]), cerchio(WHEEL_R + 0.012, 0.05, '#5c606c'));
    w.add(k.loft([{ p: [-0.1, 0, 0], w: 0.06, l: 0.85 }, { p: [-0.05, 0, 0], w: 0.095 }, { p: [0.05, 0, 0], w: 0.095 }, { p: [0.1, 0, 0], w: 0.06, l: 1.1 }], WOOD[1], undefined, { seg: 10, side: [0, 0, 1] }));
    w.add(k.loft([{ p: [x * 0.085, 0, 0], w: 0.066 }, { p: [x * 0.13, 0, 0], w: 0.04, l: 1.2 }], '#7a7e8a', undefined, { seg: 9, side: [0, 0, 1] }));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const q = (r: number): V3 => [0, Math.cos(a) * r, Math.sin(a) * r]; w.add(k.loft([{ p: q(0.07), w: 0.026 }, { p: q(0.2), w: 0.021, l: 1.15 }, { p: q(WHEEL_R - 0.06), w: 0.029 }], WOOD[3], undefined, { seg: 6, side: [1, 0, 0], a: 0, b: 0 })); }
    w.position.set(x * 0.76, WHEEL_R, -0.6);
    root.add(w);
    wheels.push(w);
  }
  cart.add(k.loft([{ p: [-0.74, WHEEL_R, -0.6], w: 0.04 }, { p: [0, WHEEL_R + 0.01, -0.6], w: 0.055 }, { p: [0.74, WHEEL_R, -0.6], w: 0.04 }], WOOD[2], undefined, { seg: 7, side: [0, 0, 1] }));
  for (const x of [-0.36, 0.36]) cart.add(k.loft([{ p: [x, 0.44, -0.6], w: 0.05, d: 0.07, n: 4 }, { p: [x, 0.6, -0.6], w: 0.05, d: 0.13, n: 4 }], WOOD[1], undefined, { seg: 8 }));

  // ── il bue e il mercante ──
  const { ox, oxHead, legs, tail } = bue(k);
  ox.position.set(0, 0, 1.5);
  root.add(ox);
  const m = mercante(k);
  const driver = new THREE.Group();
  // l'anca del modello sta a 0,34-0,4: si abbassa finché è seduto sul cuscino
  m.root.position.set(0, -0.34, 0);
  driver.add(m.root);
  const { armL, armR } = m;
  for (const [a, s] of [[armL, -1], [armR, 1]] as const) a.rotation.set(-0.9, 0, -s * 0.3);
  // le redini: un filo che scende morbido dalle mani fino al morso
  for (const x of [-1, 1]) driver.add(minuto(limb(k, [[x * 0.1, 0.2, 0.34], [x * 0.16, 0.08, 0.8], [x * 0.17, 0.06, 1.4], [x * 0.13, -0.06, 2.12]], [0.011], '#5a3822', { n: 9, seg: 4 })));
  driver.position.set(0, 0.98, 0.1);
  cart.add(driver);
  // ── cerchio di pericolo sotto il carro (durante l'assalto) e la barra della robustezza ──
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.95, 24), new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.5, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.04, -0.3);
  ring.visible = false;
  root.add(ring);
  const bar = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.13), new THREE.MeshBasicMaterial({ color: '#1a1210', transparent: true, opacity: 0.85, depthWrite: false }));
  const fillGeo = new THREE.PlaneGeometry(1.2, 0.07);
  fillGeo.translate(0.6, 0, 0);
  const barFill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, depthWrite: false }));
  barFill.position.set(-0.6, 0, 0.001);
  bar.add(back, barFill);
  bar.position.set(0, 2.1, -0.4);
  bar.visible = false;
  bar.userData.unito = true;
  root.add(bar);
  // ombra morbida sotto
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshBasicMaterial({ map: typeof document === 'undefined' ? null : puffTex(), color: '#000000', transparent: true, opacity: 0.6, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.scale.set(0.95, 1.9, 1);
  blob.position.set(0, 0.02, 0.2);
  root.add(blob);
  // i pezzi fermi di ogni parte si fondono (poche chiamate di disegno), poi il contorno nero
  const rig = { root, body: cart, head: m.head, legL: m.legL, legR: m.legR, armL, armR, sway: [...wheels, ...legs, oxHead, tail, driver, lamp], kind: 'oggetto', height: 1.6, hover: 0, mats: k.mats } as unknown as Rig;
  outline(compactRig(rig, true));
  // niente ombre proiettate: la mappa d'ombra del mondo è ferma, un carro che si muove lascerebbe la scia
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  root.scale.setScalar(1.05);
  const mats: THREE.Material[] = [];
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (m) for (const x of Array.isArray(m) ? m : [m]) if (!mats.includes(x)) mats.push(x);
  });
  return { root, cart, wheels, legs, oxHead, tail, driver, armL, armR, testa: m.head, viso: m.viso, lamp, ring, bar, barFill, mats };
}

/** Il carro della carovana nella scena: segue lo stato (di chi ospita o arrivato all'amico). */
export class CaravanView {
  private m: Model | null = null;
  private x = 0;
  private z = 0;
  private face = 0;
  private moved = 0;
  private speed = 0;
  private t = 0;
  private hpShown = 1;
  private hit = 0;
  private allarme = false;
  private dust = new THREE.Color('#b8a27e');
  private chip = new THREE.Color('#8a5a32');
  private fresh = true;
  private qInv = new THREE.Quaternion();
  private barCols = [new THREE.Color('#ffb347'), new THREE.Color('#ff7a3a'), new THREE.Color('#ff3a3a')];

  constructor(
    private scene: THREE.Scene,
    private hooks: CaravanHooks,
  ) {}

  private model(): Model {
    if (!this.m) {
      this.m = build();
      this.m.root.visible = false;
      this.scene.add(this.m.root);
    }
    return this.m;
  }

  /** gli oggetti da compilare prima di giocare */
  warmObjects(): THREE.Object3D[] {
    const m = this.model();
    const c = m.root.clone();
    c.visible = true;
    c.traverse((o) => (o.visible = true));
    return [c];
  }

  clear() {
    if (this.m) this.m.root.visible = false;
    this.fresh = true;
  }

  frame(dt: number, car: CarView | null, camX: number, camZ: number, camQ: THREE.Quaternion) {
    if (!car || Math.abs(car.x - camX) > 46 || Math.abs(car.z - camZ) > 46) {
      if (this.m) this.m.root.visible = false;
      this.fresh = true;
      return;
    }
    const m = this.model();
    m.root.visible = true;
    this.t += dt;
    // si avvicina allo stato in modo morbido (per l'amico arriva 20 volte al secondo)
    if (this.fresh) {
      this.x = car.x;
      this.z = car.z;
      this.face = car.face;
      this.moved = car.moved;
      this.hpShown = car.hp;
      this.fresh = false;
    }
    const k = Math.min(1, dt * 8);
    const px = this.x;
    const pz = this.z;
    this.x += (car.x - this.x) * k;
    this.z += (car.z - this.z) * k;
    let df = car.face - this.face;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    this.face += df * k;
    const step = Math.hypot(this.x - px, this.z - pz);
    this.moved += step;
    this.speed += (step / Math.max(dt, 1e-4) - this.speed) * Math.min(1, dt * 5);
    const walking = this.speed > 0.15;
    m.root.position.set(this.x, 0, this.z);
    m.root.rotation.y = this.face;
    // ruote: girano quanto la strada fatta
    for (const w of m.wheels) w.rotation.x = this.moved / WHEEL_R;
    // il bue cammina: zampe a coppie incrociate, testa che dondola, coda
    const cyc = this.moved * 3.4;
    const amp = walking ? 0.42 : 0;
    m.legs[0].rotation.x = Math.sin(cyc) * amp;
    m.legs[3].rotation.x = Math.sin(cyc) * amp;
    m.legs[1].rotation.x = -Math.sin(cyc) * amp;
    m.legs[2].rotation.x = -Math.sin(cyc) * amp;
    m.oxHead.rotation.x = 0.15 + (walking ? Math.sin(cyc * 2) * 0.06 : Math.sin(this.t * 0.8) * 0.08);
    m.oxHead.rotation.y = walking ? 0 : Math.sin(this.t * 0.37) * 0.25;
    m.tail.rotation.z = Math.sin(this.t * 2.3) * 0.35;
    // il carro sobbalza sulle pietre della strada, il mercante dondola e scuote le redini
    const bump = walking ? Math.abs(Math.sin(this.moved * 2.1)) * 0.03 : 0;
    m.cart.position.y = bump;
    m.cart.rotation.z = walking ? Math.sin(this.moved * 1.3) * 0.025 : 0;
    m.driver.rotation.z = walking ? Math.sin(this.moved * 1.3 + 0.6) * 0.05 : Math.sin(this.t * 0.6) * 0.03;
    const flick = walking ? Math.max(0, Math.sin(this.t * 1.7)) ** 8 * 0.5 : 0;
    m.armL.rotation.x = -0.9 - flick;
    m.armR.rotation.x = -0.9 - flick;
    // il mercante: si guarda attorno, saluta chi si avvicina, si spaventa all'assalto e stringe i denti ai colpi
    const dist = Math.hypot(camX - this.x, camZ - this.z);
    const assalto = car.st === 'assalto';
    const verso = Math.atan2(camX - this.x, camZ - this.z) - this.face;
    const giro = dist < 7 && !assalto ? Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(verso), Math.cos(verso)))) : assalto ? Math.sin(this.t * 2.6) * 0.6 : Math.sin(this.t * 0.5) * 0.22;
    m.testa.rotation.y += (giro - m.testa.rotation.y) * Math.min(1, dt * 5);
    if (m.viso) {
      const v = m.viso;
      v.fermo = dist > 16;
      if (assalto && !this.allarme) (v.lampo = 'sorpresa'), (v.lampoT = 0.9);
      this.allarme = assalto;
      if (this.hit > 0) (v.lampo = 'dolore'), (v.lampoT = 0.2);
      v.umore = assalto ? 'sforzo' : dist < 7 ? 'sorriso' : walking ? 'neutra' : 'stanca';
      if (dist < 9) sguardo(v, this.x, this.z, camX, camZ, this.face + m.testa.rotation.y, -0.2);
      else v.guarda = null;
      v.passo(dt);
    }
    m.lamp.rotation.z = Math.sin(this.t * 2.1) * 0.15 * (walking ? 1 : 0.3);
    // polvere dietro le ruote
    if (walking && !this.hooks.lowFx() && Math.random() < dt * 6) {
      const s = Math.random() < 0.5 ? -1 : 1;
      const cx = Math.cos(this.face);
      const sx = Math.sin(this.face);
      const wx = this.x + cx * s * 0.74 - sx * 0.7;
      const wz = this.z - sx * s * 0.74 - cx * 0.7;
      this.hooks.spark(wx, 0.08, wz, (Math.random() - 0.5) * 0.4 - sx * 0.3, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4 - cx * 0.3, 0.7, 0.1 + Math.random() * 0.06, this.dust, 0.2);
    }
    // l'assalto: cerchio rosso che pulsa, barra della robustezza, schegge quando il carro si rompe
    const attacked = car.st === 'assalto';
    m.ring.visible = attacked;
    if (attacked) {
      const p = 0.5 + Math.sin(this.t * 6) * 0.5;
      (m.ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + p * 0.35;
      m.ring.scale.setScalar(1 + p * 0.06);
    }
    if (car.hp < this.hpShown - 0.004) {
      this.hit = 0.25;
      for (let i = 0; i < (this.hooks.lowFx() ? 2 : 5); i++) {
        const a = Math.random() * Math.PI * 2;
        this.hooks.spark(this.x + Math.cos(a) * 0.6, 0.8, this.z + Math.sin(a) * 0.6, Math.cos(a) * 2, 1.5 + Math.random() * 1.5, Math.sin(a) * 2, 0.6, 0.08 + Math.random() * 0.05, this.chip, 7);
      }
    }
    this.hpShown += (car.hp - this.hpShown) * Math.min(1, dt * 6);
    this.hit = Math.max(0, this.hit - dt);
    m.cart.position.x = this.hit > 0 ? Math.sin(this.t * 70) * 0.03 : 0;
    m.bar.visible = attacked || car.hp < 0.999;
    if (m.bar.visible) {
      m.bar.quaternion.copy(camQ);
      // la barra segue la camera, ma il carro è girato: si toglie la rotazione del carro
      m.bar.quaternion.premultiply(this.qInv.copy(m.root.quaternion).invert());
      m.barFill.scale.x = Math.max(0.001, this.hpShown);
      (m.barFill.material as THREE.MeshBasicMaterial).color.copy(this.barCols[this.hpShown > 0.5 ? 0 : this.hpShown > 0.25 ? 1 : 2]);
    }
  }
}
