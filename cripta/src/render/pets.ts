// Compagni animali: modelli low poly fatti di forme semplici (stesso stile e contorno dei mostri)
// e animazioni procedurali naturali: passo sincronizzato con la strada fatta (niente piedi che
// scivolano), corpo che ondeggia, coda e orecchie che seguono con una molla, respiro da fermo,
// morso con anticipazione, scatto e ritorno morbido; gli uccelli battono le ali e si posano.
import * as THREE from 'three';
import type { Unit } from '../game/combat';
import { EVO_SCALE, EVO_TIME, PET_ACC_BY_ID, PET_BY_ID, type PetFx, type PetSpecies } from '../game/pets';
import { Kit, at, group, outline, compactRig, type Rig } from './models';
import { backOut, clamp01, easeInOutSine, easeOutCubic, recoilCurve } from './motion';

export interface PetRig extends Rig {
  species: PetSpecies;
  /** zampe: anteriore sinistra, anteriore destra, posteriore sinistra, posteriore destra */
  paws: THREE.Object3D[];
  ears: THREE.Object3D[];
  /** segmenti della coda, dal primo alla punta (ognuno figlio del precedente) */
  tail: THREE.Object3D[];
  /** ali: sinistra, destra */
  flaps: THREE.Object3D[];
  fly: boolean;
  /** altezza di volo */
  air: number;
  /** passo: quanta strada per un ciclo completo delle zampe */
  stride: number;
  legLen: number;
  /** fiammelle che guizzano e faville che girano (il cucciolo di Ares, le forme evolute) */
  flames?: THREE.Object3D[];
  /** forma del corpo: decide passo, posa e attacco */
  form: PetForm;
  /** sfasamento del passo di ogni zampa (radianti); senza, trotto a diagonali */
  gait?: number[];
  /** chele dello scorpione (si aprono e si chiudono quando punge) */
  claws?: THREE.Object3D[];
  /** forma evoluta */
  evo: boolean;
}

export type PetForm = 'quad' | 'bird' | 'drago' | 'ragno' | 'scorpione' | 'fungo' | 'verme';

type Opts = Parameters<Kit['mat']>[1];

/** pivot vuoto in una posizione, con i pezzi dentro */
function pivot(x: number, y: number, z: number, ...children: THREE.Object3D[]) {
  return at(group(...children), x, y, z);
}

function eyes(k: Kit, head: THREE.Object3D, x: number, y: number, z: number, r: number, color = '#120c0a', glint = '#fff6e0', o?: Opts) {
  for (const s of [-1, 1]) {
    head.add(at(k.sph(r, color, o, 6), s * x, y, z));
    head.add(at(k.sph(r * 0.38, glint, { emissive: glint, ei: 0.6 }, 4), s * x + s * r * 0.2, y + r * 0.35, z + r * 0.7));
  }
}

/** collare o bandana al collo */
function accessory(k: Kit, body: THREE.Object3D, acc: string | undefined, x: number, y: number, z: number, r: number, tilt: number) {
  const a = acc ? PET_ACC_BY_ID[acc] : undefined;
  if (!a) return;
  const g = new THREE.Group();
  if (a.kind === 'collare') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 4, 10), k.mat(a.color, { rough: 0.6 }));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    if (a.id === 'collare-borchie') for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      g.add(at(k.sph(0.017, '#e0c060', { metal: 0.7, rough: 0.3 }, 4), Math.cos(ang) * (r + 0.02), 0, Math.sin(ang) * (r + 0.02)));
    }
    // medaglietta
    g.add(at(k.cyl(0.03, 0.03, 0.012, '#e8c860', { metal: 0.7, rough: 0.3 }, 6), 0, -0.035, r + 0.01, Math.PI / 2, 0, 0));
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 4, 10), k.mat(a.color));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    // il triangolo che pende sul petto
    const tri = k.cone(r * 0.9, r * 1.3, a.color, {}, 3);
    tri.scale.set(1, 1, 0.25);
    g.add(at(tri, 0, -r * 0.55, r * 0.75, Math.PI, 0, 0));
    g.add(at(k.box(0.03, 0.03, 0.03, '#f0e0c0'), 0, -r * 0.4, r * 0.95));
  }
  g.rotation.x = tilt;
  body.add(at(g, x, y, z, tilt, 0, 0));
}

interface QuadSpec {
  color: string;
  belly: string;
  dark: string;
  len: number;
  bw: number;
  bh: number;
  legLen: number;
  legW: number;
  head: number;
  snout: number;
  ear: 'punta' | 'gatto' | 'piccole' | 'tonde';
  tailSegs: number;
  tailLen: number;
  tailW: number;
  tailUp: number;
  eye: string;
  /** occhi che brillano (cuccioli magici e forme evolute) */
  eyeGlow?: boolean;
}

/** Quadrupede: torace, testa con muso e mandibola, orecchie, quattro zampe, coda a segmenti. */
function quadruped(k: Kit, s: QuadSpec) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hipY = s.legLen;
  const midY = hipY + s.bh * 0.45;
  // tronco: torace un po' più alto del bacino
  body.add(at(k.box(s.bw, s.bh, s.len * 0.62, s.color), 0, midY + 0.01, s.len * 0.12));
  body.add(at(k.box(s.bw * 0.9, s.bh * 0.88, s.len * 0.5, s.color), 0, midY - 0.005, -s.len * 0.2));
  body.add(at(k.box(s.bw * 0.7, s.bh * 0.3, s.len * 0.7, s.belly), 0, midY - s.bh * 0.42, 0));
  // dorso più scuro
  body.add(at(k.box(s.bw * 0.6, s.bh * 0.12, s.len * 0.75, s.dark), 0, midY + s.bh * 0.5, -0.01));
  // zampe: perno all'anca, il pezzo pende verso il basso
  const paws: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const leg = pivot(x * s.bw * 0.32, hipY + 0.03, z * s.len * 0.3, at(k.box(s.legW, s.legLen + 0.03, s.legW, s.color), 0, -s.legLen / 2, 0), at(k.box(s.legW * 1.15, 0.05, s.legW * 1.3, s.dark), 0, -s.legLen + 0.01, 0.01));
    paws.push(leg);
    body.add(leg);
  }
  // testa
  const headY = midY + s.bh * 0.45;
  const head = pivot(0, headY, s.len * 0.42);
  head.add(at(k.box(s.head, s.head * 0.85, s.head * 0.9, s.color), 0, 0, 0));
  head.add(at(k.box(s.head * 0.5, s.head * 0.38, s.snout, s.color), 0, -s.head * 0.12, s.head * 0.4 + s.snout * 0.45));
  head.add(at(k.box(s.head * 0.18, s.head * 0.14, 0.05, '#1a1210'), 0, -s.head * 0.02, s.head * 0.45 + s.snout * 0.9));
  // guance chiare
  head.add(at(k.box(s.head * 0.7, s.head * 0.3, s.head * 0.5, s.belly), 0, -s.head * 0.3, s.head * 0.2));
  eyes(k, head, s.head * 0.24, s.head * 0.12, s.head * 0.44, s.head * 0.1, s.eye, '#fff6e0', s.eyeGlow ? { emissive: s.eye, ei: 0.9 } : undefined);
  const jaw = pivot(0, -s.head * 0.3, s.head * 0.35, at(k.box(s.head * 0.42, s.head * 0.12, s.snout * 0.9, s.belly), 0, -0.01, s.snout * 0.45));
  head.add(jaw);
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    if (s.ear === 'tonde') {
      // orecchie tonde da topo: un disco sottile col dentro rosa
      const disc = k.sph(s.head * 0.26, s.color, {}, 8);
      disc.scale.set(1, 1, 0.3);
      const inner = k.sph(s.head * 0.17, '#e8a8b0', {}, 7);
      inner.scale.set(1, 1, 0.3);
      const ear = pivot(x * s.head * 0.36, s.head * 0.38, -s.head * 0.05, at(disc, 0, s.head * 0.2, 0), at(inner, 0, s.head * 0.2, s.head * 0.05));
      ear.rotation.z = -x * 0.35;
      ears.push(ear);
      head.add(ear);
      continue;
    }
    const h = s.ear === 'piccole' ? s.head * 0.32 : s.head * 0.6;
    const cone = k.cone(s.ear === 'gatto' ? s.head * 0.2 : s.head * 0.16, h, s.ear === 'piccole' ? s.dark : s.color, {}, 4);
    const inner = k.cone(s.head * 0.08, h * 0.6, '#d89a8a', {}, 3);
    const ear = pivot(x * s.head * 0.3, s.head * 0.4, -s.head * 0.08, at(cone, 0, h / 2, 0), at(inner, 0, h * 0.35, s.head * 0.05));
    ear.rotation.z = -x * (s.ear === 'piccole' ? 0.7 : 0.18);
    ears.push(ear);
    head.add(ear);
  }
  body.add(head);
  // coda: una catena, ogni segmento figlio del precedente
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  const segL = s.tailLen / s.tailSegs;
  for (let i = 0; i < s.tailSegs; i++) {
    const w = s.tailW * (1 - (i / s.tailSegs) * 0.55);
    const seg = pivot(0, i === 0 ? midY + s.bh * 0.3 : 0, i === 0 ? -s.len * 0.45 : -segL, at(k.box(w, w, segL + 0.02, i === s.tailSegs - 1 ? s.belly : s.color), 0, 0, -segL / 2));
    seg.rotation.x = i === 0 ? -s.tailUp : -s.tailUp * 0.25;
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  return { root, body, head, jaw, ears, paws, tail, headY, midY };
}

interface BirdSpec {
  color: string;
  belly: string;
  dark: string;
  size: number;
  head: number;
  beak: string;
  beakLen: number;
  wing: number;
  eye: string;
  eyeR: number;
  tufts?: boolean;
  eyeGlow?: boolean;
}

/** Uccello: corpo a uovo, testa, becco, due ali a perno sulla spalla, coda a ventaglio. */
function bird(k: Kit, s: BirdSpec) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const y = 0.12 + s.size * 0.6;
  const torso = k.sph(s.size * 0.5, s.color, {}, 8);
  torso.scale.set(0.85, 0.9, 1.2);
  body.add(at(torso, 0, y, 0));
  const belly = k.sph(s.size * 0.4, s.belly, {}, 7);
  belly.scale.set(0.8, 0.85, 1);
  body.add(at(belly, 0, y - s.size * 0.08, s.size * 0.12));
  // zampette
  for (const x of [-1, 1]) {
    body.add(at(k.box(0.025, 0.14, 0.025, '#3a3028'), x * s.size * 0.15, 0.07, 0.02));
    body.add(at(k.box(0.05, 0.02, 0.08, '#3a3028'), x * s.size * 0.15, 0.01, 0.04));
  }
  const head = pivot(0, y + s.size * 0.45, s.size * 0.32);
  head.add(at(k.sph(s.head, s.color, {}, 8), 0, 0, 0));
  const beak = k.cone(s.head * 0.32, s.beakLen, s.beak, {}, 4);
  head.add(at(beak, 0, -s.head * 0.15, s.head * 0.85 + s.beakLen * 0.4, Math.PI / 2, 0, 0));
  eyes(k, head, s.head * 0.45, s.head * 0.15, s.head * 0.68, s.eyeR, s.eye, '#ffffff', s.eye === '#120c0a' ? undefined : { emissive: s.eye, ei: s.eyeGlow ? 0.9 : 0.35 });
  const ears: THREE.Object3D[] = [];
  if (s.tufts)
    for (const x of [-1, 1]) {
      const ear = pivot(x * s.head * 0.5, s.head * 0.7, -s.head * 0.1, at(k.cone(s.head * 0.18, s.head * 0.6, s.dark, {}, 4), 0, s.head * 0.25, 0));
      ear.rotation.z = -x * 0.35;
      ears.push(ear);
      head.add(ear);
    }
  body.add(head);
  const flaps: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const w = pivot(x * s.size * 0.38, y + s.size * 0.15, 0);
    w.add(at(k.box(s.wing, 0.035, s.size * 0.62, s.color), x * s.wing * 0.5, 0, -0.02));
    w.add(at(k.box(s.wing * 0.55, 0.03, s.size * 0.45, s.dark), x * s.wing * 0.95, -0.005, -0.08));
    // a riposo l'ala sta chiusa lungo il fianco, verso la coda
    w.rotation.z = -x * 0.4;
    w.rotation.y = x * 1.3;
    flaps.push(w);
    body.add(w);
  }
  const tail = [pivot(0, y - s.size * 0.05, -s.size * 0.5, at(k.box(s.size * 0.42, 0.03, s.size * 0.5, s.dark), 0, 0, -s.size * 0.22))];
  tail[0].rotation.x = 0.25;
  body.add(tail[0]);
  return { root, body, head, ears, flaps, tail, y };
}

/** Dove si attaccano gli effetti del potere della forma evoluta. */
interface Anchors {
  /** punti lungo il dorso: [genitore, x, y, z] */
  back: [THREE.Object3D, number, number, number][];
  /** orecchie, corna, cappello: una fiammella o una gemma in cima */
  tops: [THREE.Object3D, number, number, number][];
  /** punta della coda (o del corpo) */
  tip?: [THREE.Object3D, number, number, number];
  /** anello di faville attorno al corpo */
  orbit: [THREE.Object3D, number, number];
}

/** Skin della forma evoluta: colori nuovi (le forme restano quelle del cucciolo, solo più grandi). */
const EVO_SKIN: Partial<Record<PetSpecies, Partial<QuadSpec & BirdSpec>>> = {
  lupo: { color: '#c8d4e0', belly: '#f4f8ff', dark: '#5a7090', eye: '#7ae8ff', eyeGlow: true },
  corvo: { color: '#1e1e2a', belly: '#2c2a3a', dark: '#c9902a', beak: '#ffd23f', eye: '#ffd23f', eyeGlow: true },
  gatto: { color: '#3e3050', belly: '#9a88b8', dark: '#1a1424', eye: '#d08cff', eyeGlow: true },
  cinghiale: { color: '#4a2e22', belly: '#8a5a3a', dark: '#1e120c', eye: '#ff8a3c', eyeGlow: true },
  gufo: { color: '#c8d0e8', belly: '#f4f6ff', dark: '#6a78a8', beak: '#3a3a50', eye: '#9fe7ff', eyeGlow: true },
  draghetto: { color: '#d8502a', belly: '#ffc060', dark: '#5a120c', eye: '#fff0a0', eyeGlow: true },
  ares: { color: '#ff9a2a', belly: '#fff6e0', dark: '#c84a10', eye: '#9ff0ff', eyeGlow: true },
  ratto: { color: '#eef0f6', belly: '#ffffff', dark: '#c9902a', eye: '#ffd23f' },
  ossa: { color: '#f6f0e2', belly: '#d8cdb4', dark: '#4a2a6a', eye: '#d8b8ff' },
  ragnetta: { color: '#d8f4f0', belly: '#ffffff', dark: '#2a8a80', eye: '#7afff0' },
  scorpione: { color: '#1e7a4a', belly: '#6ad89a', dark: '#0e3a22', eye: '#d8ff5a' },
  wyrm: { color: '#d0b8ff', belly: '#ffffff', dark: '#7a5ae0', eye: '#9ff0ff' },
  fungo: { color: '#b0283a', belly: '#fff4dc', dark: '#ffd23f', eye: '#1a1010' },
  golem: { color: '#5e6a6c', belly: '#4a5456', dark: '#2e3638', eye: '#7dffc0' },
  troll: { color: '#2e7a6a', belly: '#7ac0a8', dark: '#1a4a40', eye: '#e8ff7a' },
  quarzo: { color: '#e8d8f0', belly: '#ffffff', dark: '#a07ab8', eye: '#ff7ad8' },
  verme: { color: '#a878d0', belly: '#f0dcff', dark: '#ffd23f', eye: '#ffe07a' },
};

/** colori del potere: [esterno, medio, cuore] */
const FX_PAL: Record<PetFx, [string, string, string]> = {
  morso: ['#cfe8ff', '#e8f4ff', '#ffffff'],
  brina: ['#5ab4ff', '#a8e4ff', '#f0fcff'],
  piume: ['#c9902a', '#ffd23f', '#fff6c0'],
  ombra: ['#6a2ab8', '#b98cff', '#f0e0ff'],
  braci: ['#d8400c', '#ff9a3c', '#fff0a0'],
  luna: ['#6a8ae0', '#cfe4ff', '#ffffff'],
  fuoco: ['#c8200c', '#ff8a3c', '#fff0a0'],
  fatuo: ['#1e7bff', '#6ad0ff', '#f0fcff'],
  oro: ['#c9902a', '#ffd23f', '#fffbe0'],
  spettro: ['#5a2ab0', '#b48cff', '#f4ecff'],
  tela: ['#4ad0c0', '#bff6ff', '#ffffff'],
  veleno: ['#2a9a2a', '#9dff5a', '#f0ffd0'],
  aurora: ['#7a5ae0', '#c8a8ff', '#a8fff0'],
  spore: ['#c8a020', '#ffe07a', '#fffbe0'],
  smeraldo: ['#0e9a5a', '#4dffa0', '#e0fff0'],
  muschio: ['#3a8a2a', '#9be15d', '#efffd0'],
  quarzo: ['#d04a9a', '#ffb8e8', '#ffffff'],
  sabbia: ['#c08a3a', '#ffd9a0', '#fff6e0'],
};
/** come si mostra il potere addosso */
const AURA: Record<PetFx, 'fiamma' | 'cristallo' | 'scintilla' | 'bolla'> = {
  morso: 'cristallo', brina: 'cristallo', aurora: 'cristallo', quarzo: 'cristallo', smeraldo: 'cristallo',
  fuoco: 'fiamma', fatuo: 'fiamma', braci: 'fiamma', spettro: 'fiamma', ombra: 'fiamma',
  oro: 'scintilla', piume: 'scintilla', luna: 'scintilla', tela: 'scintilla',
  veleno: 'bolla', spore: 'bolla', muschio: 'bolla', sabbia: 'bolla',
};

/** fiammella a tre (o due) strati, che guizza: è luce, niente contorno */
function flameOf(k: Kit, pal: [string, string, string], h: number, w: number, layers = 3) {
  const g = group(at(k.cone(w, h, pal[0], { emissive: pal[0], ei: 1.6 }, 5), 0, h / 2, 0), at(k.cone(w * 0.62, h * 0.74, pal[1], { emissive: pal[1], ei: 2 }, 5), 0, h * 0.38, 0.004));
  if (layers > 2) g.add(at(k.cone(w * 0.34, h * 0.46, pal[2], { emissive: pal[2], ei: 2.4 }, 4), 0, h * 0.24, 0.008));
  return g;
}

/** gemma a punta (ottaedro allungato): brina, quarzo, smeraldo */
function crystalOf(k: Kit, pal: [string, string, string], h: number, w: number) {
  const c = k.mesh(new THREE.OctahedronGeometry(w, 0), pal[1], { emissive: pal[0], ei: 1.3, rough: 0.3 });
  c.scale.set(1, h / w / 2, 1);
  const core = k.mesh(new THREE.OctahedronGeometry(w * 0.5, 0), pal[2], { emissive: pal[2], ei: 2 });
  core.scale.set(1, h / w / 2, 1);
  return group(at(c, 0, h / 2, 0), at(core, 0, h / 2, 0.002));
}

/** stellina che brilla: due ottaedri piatti incrociati */
function sparkOf(k: Kit, pal: [string, string, string], r: number) {
  const a = k.mesh(new THREE.OctahedronGeometry(r, 0), pal[1], { emissive: pal[1], ei: 2 });
  a.scale.set(0.45, 1.3, 0.45);
  const b = k.mesh(new THREE.OctahedronGeometry(r * 0.8, 0), pal[2], { emissive: pal[2], ei: 2.4 });
  b.scale.set(1.3, 0.4, 0.4);
  return group(a, b);
}

/** bolla o spora luminosa */
function bubbleOf(k: Kit, pal: [string, string, string], r: number) {
  return group(k.sph(r, pal[1], { emissive: pal[0], ei: 1.4 }, 6), at(k.sph(r * 0.4, pal[2], { emissive: pal[2], ei: 2.2 }, 4), r * 0.35, r * 0.35, r * 0.5));
}

/** Gli effetti del potere addosso alla forma evoluta (o all'Aresino base, che il fuoco ce l'ha già). */
function aura(k: Kit, fx: PetFx, a: Anchors, flames: THREE.Object3D[], big: number) {
  const pal = FX_PAL[fx];
  const kind = AURA[fx];
  const piece = (h: number, top = false) =>
    kind === 'fiamma' ? flameOf(k, pal, h, h * 0.32, top ? 3 : 2) : kind === 'cristallo' ? crystalOf(k, pal, h, h * 0.22) : kind === 'scintilla' ? sparkOf(k, pal, h * 0.32) : bubbleOf(k, pal, h * 0.26);
  const lit = (o: THREE.Object3D, parent: THREE.Object3D, x: number, y: number, z: number, rx = 0) => {
    const g = pivot(x, y, z, o);
    g.rotation.x = rx;
    g.userData.steady = kind !== 'fiamma';
    flames.push(g);
    parent.add(g);
  };
  // la base di ogni pezzo affonda un poco nel pelo: nasce dal corpo, non galleggia sopra
  a.back.forEach(([p, x, y, z], i) => {
    const h = (0.11 - i * 0.012) * big;
    lit(piece(h), p, x, y - h * (kind === 'bolla' || kind === 'scintilla' ? 0.1 : 0.35), z, kind === 'fiamma' ? -0.35 : -0.2);
  });
  for (const [p, x, y, z] of a.tops) lit(piece(0.07 * big), p, x, y - 0.07 * big * 0.3, z);
  if (a.tip) lit(piece(0.15 * big, true), a.tip[0], a.tip[1], a.tip[2], a.tip[3], kind === 'fiamma' ? -0.5 : 0);
  // faville che girano attorno al corpo
  const [op, oy, orad] = a.orbit;
  const orbit = pivot(0, oy, 0);
  orbit.userData.orbit = true;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const o = kind === 'fiamma' ? flameOf(k, pal, 0.07, 0.022, 2) : kind === 'cristallo' ? crystalOf(k, pal, 0.07, 0.018) : kind === 'scintilla' ? sparkOf(k, pal, 0.03) : bubbleOf(k, pal, 0.025);
    orbit.add(at(o, Math.cos(ang) * orad, 0.03 + (i % 2) * 0.06, Math.sin(ang) * orad));
  }
  op.add(orbit);
  flames.push(orbit);
}

/** Il modello di un compagno, con il suo accessorio; `evo` per la forma evoluta. */
export function buildPet(sp: PetSpecies, acc?: string, evo = false): PetRig {
  const k = new Kit();
  const flames: THREE.Object3D[] = [];
  let rig: PetRig;
  let anchors: Anchors | null = null;
  const skin = <T extends object>(spec: T): T => (evo ? { ...spec, ...(EVO_SKIN[sp] as Partial<T>) } : spec);
  const base = (r: Omit<PetRig, 'mats' | 'hover' | 'kind' | 'species' | 'evo'>, kind: Rig['kind']): PetRig => ({ ...r, mats: k.mats, hover: 0, kind, species: sp, evo });
  /** punti sul dorso di un quadrupede */
  const quadAnchors = (q: ReturnType<typeof quadruped>, spec: QuadSpec, tops: THREE.Object3D[], topY: number): Anchors => ({
    back: [0.2, -0.02, -0.22].map((f) => [q.body, 0, q.midY + spec.bh * 0.55, spec.len * f] as [THREE.Object3D, number, number, number]),
    tops: tops.map((e) => [e, 0, topY, 0] as [THREE.Object3D, number, number, number]),
    tip: q.tail.length ? [q.tail[q.tail.length - 1], 0, 0.01, -spec.tailLen / spec.tailSegs] : undefined,
    orbit: [q.body, q.midY + spec.bh * 0.2, Math.max(0.3, spec.len * 0.7)],
  });
  if (sp === 'lupo' || sp === 'gatto' || sp === 'cinghiale' || sp === 'ares' || sp === 'ratto' || sp === 'ossa' || sp === 'golem' || sp === 'troll' || sp === 'quarzo') {
    const spec: QuadSpec = skin(
      sp === 'ares'
        ? { color: '#ff8c1a', belly: '#fff0d4', dark: '#d65a10', len: 0.44, bw: 0.17, bh: 0.16, legLen: 0.19, legW: 0.055, head: 0.18, snout: 0.05, ear: 'gatto', tailSegs: 5, tailLen: 0.46, tailW: 0.05, tailUp: -0.75, eye: '#5ad8ff' }
        : sp === 'lupo'
        ? { color: '#8f98a3', belly: '#d8dde2', dark: '#4e5560', len: 0.56, bw: 0.22, bh: 0.22, legLen: 0.25, legW: 0.07, head: 0.2, snout: 0.15, ear: 'punta', tailSegs: 3, tailLen: 0.34, tailW: 0.075, tailUp: 0.5, eye: '#e0b040' }
        : sp === 'gatto'
          ? { color: '#9a7650', belly: '#e8d6b8', dark: '#4a3424', len: 0.42, bw: 0.15, bh: 0.15, legLen: 0.19, legW: 0.05, head: 0.16, snout: 0.05, ear: 'gatto', tailSegs: 4, tailLen: 0.42, tailW: 0.045, tailUp: -0.8, eye: '#8cd04a' }
          : sp === 'ratto'
            ? { color: '#c8ccd6', belly: '#f4f0ea', dark: '#8a8e9c', len: 0.4, bw: 0.14, bh: 0.13, legLen: 0.12, legW: 0.045, head: 0.15, snout: 0.11, ear: 'tonde', tailSegs: 5, tailLen: 0.5, tailW: 0.026, tailUp: 0.15, eye: '#ff4a6a', eyeGlow: true }
            : sp === 'ossa'
              ? { color: '#e8e2d2', belly: '#cfc6b0', dark: '#8a8070', len: 0.48, bw: 0.17, bh: 0.17, legLen: 0.22, legW: 0.05, head: 0.18, snout: 0.13, ear: 'punta', tailSegs: 4, tailLen: 0.36, tailW: 0.035, tailUp: 0.4, eye: '#b48cff', eyeGlow: true }
              : sp === 'golem'
                ? { color: '#8a8a94', belly: '#6a6a74', dark: '#4a4a54', len: 0.46, bw: 0.28, bh: 0.24, legLen: 0.16, legW: 0.1, head: 0.18, snout: 0.04, ear: 'piccole', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#4dffa0', eyeGlow: true }
                : sp === 'troll'
                  ? { color: '#4a8aa0', belly: '#8ac0c8', dark: '#2a5a6a', len: 0.46, bw: 0.26, bh: 0.24, legLen: 0.18, legW: 0.085, head: 0.2, snout: 0.08, ear: 'punta', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#ffd23f' }
                  : sp === 'quarzo'
                    ? { color: '#9a8a9a', belly: '#c8b8c8', dark: '#6a5a6a', len: 0.46, bw: 0.24, bh: 0.18, legLen: 0.13, legW: 0.07, head: 0.16, snout: 0.08, ear: 'piccole', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#ff7ad8', eyeGlow: true }
                    : { color: '#6e4c34', belly: '#9a7a5c', dark: '#3a2618', len: 0.5, bw: 0.28, bh: 0.26, legLen: 0.15, legW: 0.075, head: 0.22, snout: 0.12, ear: 'piccole', tailSegs: 2, tailLen: 0.12, tailW: 0.035, tailUp: 0.2, eye: '#1a0e08' },
    );
    const q = quadruped(k, spec);
    let tops: THREE.Object3D[] = q.ears;
    let topY = 0.1;
    if (sp === 'gatto') {
      // strisce del soriano selvatico e baffi
      for (let i = 0; i < 4; i++) q.body.add(at(k.box(spec.bw + 0.012, 0.03, 0.03, spec.dark), 0, q.midY + spec.bh * 0.35, 0.12 - i * 0.08));
      for (const x of [-1, 1]) q.head.add(at(k.box(0.06, 0.005, 0.005, '#d8d0c0'), x * 0.065, -0.035, 0.11, 0, x * 0.3, 0));
    } else if (sp === 'ares') {
      // il cucciolo di Ares: arancione acceso (il padre è rosso zenzero), e il suo fuoco non è
      // quello rosso del padre ma una fiamma fatua azzurra: in punta alla coda, sulle orecchie,
      // un collarino di fiammelle e tre faville che gli girano attorno
      for (let i = 0; i < 4; i++) q.body.add(at(k.box(spec.bw + 0.014, 0.03, 0.032, spec.dark), 0, q.midY + spec.bh * 0.36, 0.13 - i * 0.08));
      // baffi chiari
      for (const x of [-1, 1]) {
        q.head.add(at(k.box(0.07, 0.005, 0.005, '#fff6e8'), x * 0.075, -0.03, 0.11, 0, x * 0.3, 0));
        q.head.add(at(k.box(0.06, 0.005, 0.005, '#fff6e8'), x * 0.075, -0.045, 0.11, 0, x * 0.3, -x * 0.2));
      }
      // la M sulla fronte del soriano
      for (const x of [-1, 0, 1]) q.head.add(at(k.box(0.012, 0.04, 0.008, spec.dark), x * 0.028, 0.045, 0.083, 0, 0, x * 0.35));
      const blue = (h: number, w: number) =>
        group(
          at(k.cone(w, h, '#1e7bff', { emissive: '#1e6aff', ei: 1.8 }, 5), 0, h / 2, 0),
          at(k.cone(w * 0.68, h * 0.78, '#6ad0ff', { emissive: '#4ac0ff', ei: 2.2 }, 5), 0, h * 0.4, 0.004),
          at(k.cone(w * 0.36, h * 0.48, '#f0fcff', { emissive: '#d8f6ff', ei: 2.6 }, 4), 0, h * 0.25, 0.008),
        );
      const lit = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, rz = 0) => {
        const g = pivot(x, y, z, o);
        g.rotation.set(rx, 0, rz);
        flames.push(g);
        return g;
      };
      for (const e of q.ears) e.add(lit(blue(0.07, 0.022), 0, 0.1, 0));
      const tip = q.tail[q.tail.length - 1];
      tip.add(lit(blue(0.17, 0.05), 0, 0.01, -0.1, -0.5));
      // collarino di fiammelle attorno al collo
      for (let i = 0; i < 5; i++) {
        const ang = (i / 4 - 0.5) * 2.4;
        q.body.add(lit(blue(0.06, 0.018), Math.sin(ang) * spec.bw * 0.55, q.headY - spec.head * 0.55 + Math.cos(ang) * 0.02, spec.len * 0.3, -0.2, -Math.sin(ang) * 0.6));
      }
      // zampette che lasciano un velo azzurro
      for (const paw of q.paws) paw.add(at(k.box(spec.legW * 1.25, 0.012, spec.legW * 1.4, '#6ad0ff', { emissive: '#4ac0ff', ei: 1.4 }), 0, -spec.legLen - 0.005, 0.01));
      // tre faville che orbitano attorno al corpo
      const orbit = pivot(0, q.midY + spec.bh * 0.2, 0);
      orbit.userData.orbit = true;
      for (let i = 0; i < 3; i++) {
        const a3 = (i / 3) * Math.PI * 2;
        orbit.add(at(blue(0.07 - i * 0.01, 0.02), Math.cos(a3) * 0.3, 0.03 + i * 0.05, Math.sin(a3) * 0.3));
      }
      q.body.add(orbit);
      flames.push(orbit);
      // evoluto: le orecchie e la coda ce l'hanno già; si accende anche il dorso
      tops = [];
    } else if (sp === 'cinghiale') {
      // zanne, cresta di setole e grugno rosa
      for (const x of [-1, 1]) q.head.add(at(k.cone(0.018, 0.08, '#f2ead8', {}, 4), x * 0.06, -0.05, 0.26, -0.5, 0, 0));
      q.head.add(at(k.cyl(0.045, 0.05, 0.03, '#d89a8a', {}, 6), 0, -0.03, 0.27, Math.PI / 2, 0, 0));
      for (let i = 0; i < 5; i++) q.body.add(at(k.cone(0.03, 0.09, spec.dark, {}, 4), 0, q.midY + spec.bh * 0.55, 0.18 - i * 0.09, -0.4, 0, 0));
    } else if (sp === 'ratto') {
      // coroncina storta d'oro con tre punte e una gemma, baffi lunghi, denti davanti
      const gold = evo ? '#ffe070' : '#e0b040';
      const crown = pivot(0.01, spec.head * 0.42, 0.0);
      crown.add(at(k.cyl(0.055, 0.05, 0.035, gold, { metal: 0.7, rough: 0.3 }, 7), 0, 0.017, 0));
      for (let i = 0; i < 3; i++) crown.add(at(k.cone(0.017, 0.05, gold, { metal: 0.7, rough: 0.3 }, 4), Math.cos((i / 3) * Math.PI * 2) * 0.042, 0.055, Math.sin((i / 3) * Math.PI * 2) * 0.042));
      crown.add(at(k.sph(0.016, '#ff3a5a', { emissive: '#ff3a5a', ei: 0.7 }, 5), 0, 0.02, 0.05));
      crown.rotation.z = 0.25;
      q.head.add(crown);
      for (const x of [-1, 1]) for (const dy of [0, -0.014]) q.head.add(at(k.box(0.09, 0.004, 0.004, '#fff6e8'), x * 0.06, -0.03 + dy, spec.head * 0.4 + spec.snout * 0.7, 0, x * 0.25, -x * dy * 8));
      q.head.add(at(k.box(0.03, 0.025, 0.01, '#fffbe8'), 0, -spec.head * 0.24, spec.head * 0.45 + spec.snout * 0.85));
      tops = [crown];
      topY = 0.07;
    } else if (sp === 'ossa') {
      // costole: fasce scure tra le ossa, teschio con orbite vuote, un fuoco viola al posto del cuore
      for (let i = 0; i < 4; i++) q.body.add(at(k.box(spec.bw + 0.012, spec.bh * 0.7, 0.022, '#3a2a3a'), 0, q.midY, 0.13 - i * 0.075));
      q.body.add(at(k.box(spec.bw * 0.35, 0.03, spec.len * 0.8, spec.color), 0, q.midY + spec.bh * 0.5, 0));
      for (const x of [-1, 1]) q.head.add(at(k.sph(spec.head * 0.15, '#2a1a2e', {}, 6), x * spec.head * 0.24, spec.head * 0.12, spec.head * 0.4));
      // sul petto, tra le costole davanti: si vede ardere da fuori
      const heart = pivot(0, q.midY - spec.bh * 0.2, spec.len * 0.45, flameOf(k, FX_PAL.spettro, 0.18, 0.06, 3));
      flames.push(heart);
      q.body.add(heart);
      const tipF = pivot(0, 0.01, -spec.tailLen / spec.tailSegs, flameOf(k, FX_PAL.spettro, 0.1, 0.03, 2));
      tipF.rotation.x = -0.5;
      flames.push(tipF);
      q.tail[q.tail.length - 1].add(tipF);
    } else if (sp === 'golem') {
      // pietre squadrate, spalle larghe, cristalli di smeraldo sul dorso e un cuore verde che pulsa
      q.body.add(at(k.box(spec.bw * 1.15, spec.bh * 0.7, spec.len * 0.3, spec.dark), 0, q.midY + 0.04, spec.len * 0.22));
      for (const [x, z, h] of [[-0.06, 0.06, 0.1], [0.07, -0.02, 0.13], [-0.02, -0.12, 0.08]] as const) {
        const c = k.mesh(new THREE.OctahedronGeometry(0.035, 0), evo ? '#7dffc0' : '#2ad88a', { emissive: '#1aa86a', ei: 1.1, rough: 0.3 });
        c.scale.set(1, h / 0.07, 1);
        q.body.add(at(c, x, q.midY + spec.bh * 0.5 + h * 0.4, z, 0.2 * x * 10, 0, -x * 4));
      }
      q.body.add(at(k.sph(0.04, '#4dffa0', { emissive: '#2ae88a', ei: 1.6 }, 6), 0, q.midY, spec.len * 0.31));
      q.head.add(at(k.box(spec.head * 1.1, 0.04, spec.head * 0.3, spec.dark), 0, spec.head * 0.25, spec.head * 0.3));
      tops = [];
    } else if (sp === 'troll') {
      // spalle da gorilla, zanne storte, ciuffi di muschio e la clava nella zampa destra
      q.body.add(at(k.box(spec.bw * 1.25, spec.bh * 0.8, spec.len * 0.32, spec.color), 0, q.midY + 0.05, spec.len * 0.2));
      for (const x of [-1, 1]) q.head.add(at(k.cone(0.02, 0.07, '#f2ead8', {}, 4), x * 0.05, -spec.head * 0.25, spec.head * 0.45 + spec.snout * 0.6, -0.3, 0, x * 0.3));
      q.head.add(at(k.box(spec.head * 0.6, 0.05, spec.head * 0.2, spec.dark), 0, spec.head * 0.25, spec.head * 0.35));
      for (const [x, z] of [[-0.06, 0.1], [0.05, -0.02], [0, -0.13]] as const) q.body.add(at(k.sph(0.05, evo ? '#6ac83a' : '#5a9a3a', {}, 6), x, q.midY + spec.bh * 0.55, z));
      // la clava, stretta nella zampa destra davanti: il manico parte dalla zampa e la testa sporge in avanti
      const club = group(at(k.cyl(0.022, 0.026, 0.2, '#8a5a2a', {}, 6), 0, 0.1, 0), at(k.cyl(0.075, 0.05, 0.15, '#6a4020', {}, 7), 0, 0.25, 0));
      for (let i = 0; i < 4; i++) club.add(at(k.cone(0.016, 0.04, '#e8e0d0', {}, 4), Math.cos(i * 1.57) * 0.07, 0.27, Math.sin(i * 1.57) * 0.07, 0, -i * 1.57, Math.PI / 2));
      club.rotation.x = 1.15;
      q.paws[1].add(at(club, 0.05, -spec.legLen * 0.85, 0.02));
      topY = 0.11;
    } else if (sp === 'quarzo') {
      // guscio di pietra con un grappolo di quarzo rosa che brilla sul dorso
      q.body.add(at(k.box(spec.bw * 1.1, spec.bh * 0.5, spec.len * 0.75, spec.dark), 0, q.midY + spec.bh * 0.35, -0.02));
      const pink = evo ? '#ffd0f0' : '#ff9ad8';
      for (const [x, z, h, rz] of [[0, 0, 0.17, 0], [-0.06, 0.06, 0.12, 0.5], [0.06, -0.05, 0.13, -0.5], [-0.05, -0.1, 0.09, 0.4], [0.05, 0.1, 0.1, -0.4]] as const) {
        const c = k.mesh(new THREE.OctahedronGeometry(0.035, 0), pink, { emissive: '#ff5ac0', ei: 0.9, rough: 0.25 });
        c.scale.set(1, h / 0.07, 1);
        q.body.add(at(c, x, q.midY + spec.bh * 0.6 + h * 0.35, z, 0, 0, rz));
      }
      tops = [];
    } else {
      // collare di pelo sul collo del lupo
      q.body.add(at(k.box(spec.bw * 1.1, spec.bh * 0.9, 0.12, evo ? '#eaf4ff' : '#a8b0ba'), 0, q.midY + 0.03, spec.len * 0.32));
    }
    accessory(k, q.body, acc, 0, q.headY - spec.head * 0.25, spec.len * 0.36, sp === 'gatto' || sp === 'ares' || sp === 'ratto' ? 0.07 : sp === 'lupo' ? 0.11 : sp === 'golem' || sp === 'troll' ? 0.14 : 0.12, -0.35);
    anchors = quadAnchors(q, spec, tops, topY);
    if (!q.tail.length) anchors.tip = [q.body, 0, q.midY + spec.bh * 0.5, -spec.len * 0.4];
    // la coda di Aresino brucia già: niente seconda fiamma in punta
    if (sp === 'ares') delete anchors.tip;
    rig = base({ root: q.root, body: q.body, head: q.head, jaw: q.jaw, extraLegs: q.paws, sway: q.ears, wag: q.tail, height: q.headY + 0.15, paws: q.paws, ears: q.ears, tail: q.tail, flaps: [], fly: false, air: 0, stride: spec.legLen * 2.6, legLen: spec.legLen, style: 'morso', form: 'quad' }, 'quadrupede');
  } else if (sp === 'corvo' || sp === 'gufo') {
    const spec: BirdSpec = skin(
      sp === 'corvo'
        ? { color: '#26262e', belly: '#34343e', dark: '#16161c', size: 0.3, head: 0.1, beak: '#2a2a2a', beakLen: 0.11, wing: 0.26, eye: '#120c0a', eyeR: 0.022 }
        : { color: '#9a7448', belly: '#e0cca0', dark: '#5a4028', size: 0.36, head: 0.15, beak: '#3a3020', beakLen: 0.05, wing: 0.28, eye: '#ffb81c', eyeR: 0.042, tufts: true },
    );
    const b = bird(k, spec);
    if (sp === 'gufo') {
      // dischi facciali e macchie sul petto
      for (const x of [-1, 1]) b.head.add(at(k.cyl(0.07, 0.07, 0.02, evo ? '#ffffff' : '#e8d8b0', {}, 7), x * 0.065, 0.02, 0.11, Math.PI / 2, 0, 0));
      for (let i = 0; i < 3; i++) b.body.add(at(k.box(0.05, 0.02, 0.02, evo ? '#8a9ad0' : '#7a5a38'), (i - 1) * 0.06, b.y - 0.02 - (i % 2) * 0.05, 0.2));
    }
    if (evo)
      // piume luminose in punta alle ali e una cresta sul capo
      for (const w of b.flaps) {
        const side = w.position.x < 0 ? -1 : 1;
        for (let i = 0; i < 3; i++) w.add(at(k.box(0.05, 0.012, 0.14 - i * 0.02, FX_PAL[PET_BY_ID[sp].fx][1], { emissive: FX_PAL[PET_BY_ID[sp].fx][0], ei: 1.3 }), side * (spec.wing * (1.1 + i * 0.12)), -0.004, -0.06 - i * 0.04, 0, side * 0.2, 0));
      }
    accessory(k, b.body, acc, 0, b.y + spec.size * 0.28, spec.size * 0.22, spec.size * 0.22, -0.5);
    anchors = { back: [[b.body, 0, b.y + spec.size * 0.42, -spec.size * 0.1]], tops: [[b.head, 0, spec.head * 0.85, -spec.head * 0.1]], tip: [b.tail[0], 0, 0.02, -spec.size * 0.45], orbit: [b.body, b.y, spec.size * 0.9] };
    rig = base({ root: b.root, body: b.body, head: b.head, wings: b.flaps, sway: b.ears, wag: b.tail, height: b.y + spec.size, paws: [], ears: b.ears, tail: b.tail, flaps: b.flaps, fly: true, air: sp === 'corvo' ? 1.05 : 1.15, stride: 0.3, legLen: 0, style: 'morso', form: 'bird' }, 'volante');
  } else if (sp === 'draghetto' || sp === 'wyrm') {
    // draghetto: lucertola con le ali, corna e coda a punta; vola basso. Il wyrmino è più lungo
    // e sottile, con corna di ghiaccio e ali che sembrano aurora
    const wy = sp === 'wyrm';
    const spec: QuadSpec = skin(
      wy
        ? { color: '#b89cff', belly: '#f0e8ff', dark: '#6a4ab0', len: 0.5, bw: 0.15, bh: 0.15, legLen: 0.12, legW: 0.05, head: 0.16, snout: 0.15, ear: 'piccole', tailSegs: 6, tailLen: 0.62, tailW: 0.06, tailUp: 0.1, eye: '#5ae8ff', eyeGlow: true }
        : { color: '#b8402a', belly: '#f0a050', dark: '#6a1e14', len: 0.46, bw: 0.18, bh: 0.18, legLen: 0.14, legW: 0.06, head: 0.17, snout: 0.13, ear: 'piccole', tailSegs: 4, tailLen: 0.48, tailW: 0.07, tailUp: 0.15, eye: '#ffd23f' },
    );
    const q = quadruped(k, spec);
    const horns: THREE.Object3D[] = [];
    for (const x of [-1, 1]) {
      const horn = at(k.cone(0.025, 0.12, wy ? '#e8fbff' : '#f2ead8', wy ? { emissive: '#8ae8ff', ei: 0.5 } : {}, 4), x * 0.06, 0.1, -0.05, -0.7, 0, 0);
      q.head.add(horn);
      horns.push(horn);
    }
    // punta della coda e scaglie sul dorso
    const tip = q.tail[q.tail.length - 1];
    tip.add(at(k.cone(0.05, 0.1, spec.dark, {}, 3), 0, 0, -0.16, -Math.PI / 2, 0, 0));
    for (let i = 0; i < 4; i++) q.body.add(at(k.cone(0.03, 0.07, wy ? '#e8fbff' : spec.dark, {}, 3), 0, q.midY + spec.bh * 0.55, 0.15 - i * 0.1, -0.3, 0, 0));
    // brace (o brina) in gola
    q.head.add(at(k.sph(0.022, wy ? '#c8f4ff' : '#ff8a3c', { emissive: wy ? '#8ae8ff' : '#ff5a1a', ei: 1.4 }, 5), 0, -0.06, 0.17));
    const flaps: THREE.Object3D[] = [];
    for (const x of [-1, 1]) {
      const w = pivot(x * spec.bw * 0.45, q.midY + spec.bh * 0.4, 0.06);
      w.add(at(k.box(0.06, 0.03, 0.04, spec.dark), x * 0.03, 0, 0));
      w.add(at(k.box(0.3, 0.02, 0.22, wy ? '#8a7ae8' : '#8a2a1c'), x * 0.19, 0, -0.08));
      w.add(at(k.box(0.22, 0.015, 0.14, wy ? '#8ae8ff' : spec.belly, wy ? { emissive: '#5ac8ff', ei: 0.6 } : {}), x * 0.2, -0.008, -0.16));
      w.rotation.z = x * 0.15;
      w.rotation.y = x * 1.1;
      flaps.push(w);
      q.body.add(w);
    }
    accessory(k, q.body, acc, 0, q.headY - spec.head * 0.25, spec.len * 0.36, 0.09, -0.35);
    anchors = { ...quadAnchors(q, spec, [], 0.1), tops: horns.map((h) => [q.head, h.position.x, h.position.y + 0.06, h.position.z - 0.04] as [THREE.Object3D, number, number, number]) };
    rig = base({ root: q.root, body: q.body, head: q.head, jaw: q.jaw, extraLegs: q.paws, wings: flaps, sway: q.ears, wag: q.tail, height: q.headY + 0.15, paws: q.paws, ears: q.ears, tail: q.tail, flaps, fly: true, air: 0.55, stride: 0.4, legLen: spec.legLen, style: 'morso', form: 'drago' }, 'volante');
  } else if (sp === 'ragnetta') {
    const r = spider(k, skin({ color: '#4ad0c0', belly: '#bff6ff', dark: '#1e6a64', eye: '#ff5aa8' }), evo);
    anchors = r.anchors;
    rig = base({ ...r.parts, sway: [], wag: r.parts.tail, extraLegs: r.parts.paws, flaps: [], fly: false, air: 0, stride: 0.22, legLen: 0.12, style: 'morso', form: 'ragno', height: 0.4 }, 'ragno');
    rig.gait = r.gait;
  } else if (sp === 'scorpione') {
    const r = scorpion(k, skin({ color: '#3aa86a', belly: '#9ae8b0', dark: '#1e5a3a', eye: '#ffd23f' }), evo);
    anchors = r.anchors;
    rig = base({ ...r.parts, sway: [], wag: r.parts.tail, extraLegs: [...r.parts.paws, ...r.claws], flaps: [], fly: false, air: 0, stride: 0.24, legLen: 0.1, style: 'morso', form: 'scorpione', height: 0.42 }, 'ragno');
    rig.gait = r.gait;
    rig.claws = r.claws;
  } else if (sp === 'fungo') {
    const r = mushroom(k, skin({ color: '#e04a3a', belly: '#fff0d8', dark: '#ffffff', eye: '#1a1010' }), evo, acc);
    anchors = r.anchors;
    rig = base({ ...r.parts, sway: [], wag: [], extraLegs: r.parts.paws, flaps: [], fly: false, air: 0, stride: 0.2, legLen: 0.1, style: 'morso', form: 'fungo', height: 0.62 }, 'quadrupede');
    rig.gait = [0, Math.PI];
  } else {
    const r = worm(k, skin({ color: '#c8a0e0', belly: '#f0dcff', dark: '#e0b040', eye: '#2a1030' }), evo, acc);
    anchors = r.anchors;
    rig = base({ ...r.parts, sway: [], wag: r.parts.tail, extraLegs: [], flaps: [], fly: false, air: 0, stride: 0.5, legLen: 0, style: 'morso', form: 'verme', height: 0.45 }, 'quadrupede');
  }
  // forma evoluta: porta addosso il suo potere (fiamme, brina, scintille, spore...)
  if (evo && anchors) aura(k, PET_BY_ID[sp].fx, anchors, flames, sp === 'golem' || sp === 'troll' ? 1.3 : 1);
  // un po' più grandi del vero, per leggerli bene accanto agli eroi dalla camera alta
  const size = SIZE[sp] * (evo ? EVO_SCALE : 1);
  const scaler = new THREE.Group();
  scaler.scale.setScalar(size);
  rig.root.remove(rig.body);
  scaler.add(rig.body);
  rig.root.add(scaler);
  rig.height *= size;
  if (flames.length) rig.flames = flames;
  const done = compactRig(rig);
  // il fuoco non ha il contorno nero: è luce, non un oggetto
  for (const f of flames) f.traverse((o) => ((o as THREE.Mesh).isMesh ? (o.userData.contorno = true) : 0));
  return outline(done) as PetRig;
}

interface MiniSpec {
  color: string;
  belly: string;
  dark: string;
  eye: string;
}
type Parts = { root: THREE.Group; body: THREE.Group; head: THREE.Object3D; jaw?: THREE.Object3D; paws: THREE.Object3D[]; ears: THREE.Object3D[]; tail: THREE.Object3D[] };

/** Ragnetta: testa piccola con otto occhietti, addome grande a goccia, otto zampe a due pezzi. */
function spider(k: Kit, s: MiniSpec, evo: boolean) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const y = 0.16;
  const thorax = k.sph(0.09, s.color, {}, 8);
  thorax.scale.set(1, 0.75, 1.05);
  body.add(at(thorax, 0, y, 0.02));
  // addome: perno all'attacco, ondeggia un poco (è la "coda")
  const abd = pivot(0, y + 0.02, -0.06);
  const ab = k.sph(0.13, s.color, {}, 9);
  ab.scale.set(0.95, 0.85, 1.15);
  abd.add(at(ab, 0, 0.03, -0.12));
  // disegno a clessidra sul dorso e una ragnatela bianca
  abd.add(at(k.box(0.05, 0.02, 0.09, s.belly), 0, 0.14, -0.12));
  abd.add(at(k.box(0.09, 0.018, 0.03, s.belly), 0, 0.135, -0.12));
  abd.add(at(k.box(0.06, 0.03, 0.05, s.dark), 0, 0.08, -0.24));
  const tail = [abd];
  body.add(abd);
  const head = pivot(0, y + 0.01, 0.1);
  const hd = k.sph(0.065, s.dark, {}, 8);
  hd.scale.set(1, 0.8, 0.9);
  head.add(hd);
  // otto occhietti: due grandi davanti e sei piccoli attorno
  for (const x of [-1, 1]) {
    head.add(at(k.sph(0.022, s.eye, { emissive: s.eye, ei: 0.9 }, 6), x * 0.025, 0.02, 0.052));
    head.add(at(k.sph(0.008, '#ffffff', { emissive: '#ffffff', ei: 0.6 }, 4), x * 0.028, 0.03, 0.07));
    for (const [dx, dy] of [[0.05, 0.03], [0.045, 0.05], [0.02, 0.055]] as const) head.add(at(k.sph(0.011, s.eye, { emissive: s.eye, ei: 0.7 }, 4), x * dx, dy, 0.04));
  }
  // cheliceri (la "mandibola")
  const jaw = pivot(0, -0.03, 0.05);
  for (const x of [-1, 1]) jaw.add(at(k.cone(0.014, 0.05, s.belly, {}, 4), x * 0.018, -0.015, 0.01, Math.PI, 0, 0));
  head.add(jaw);
  body.add(head);
  // zampe: perno sul torace, il femore sale verso l'esterno, la tibia scende a terra
  const paws: THREE.Object3D[] = [];
  const zs = [0.08, 0.03, -0.02, -0.07];
  for (const x of [-1, 1])
    zs.forEach((z, i) => {
      const leg = pivot(x * 0.07, y, z);
      const spread = (1.5 - i) * 0.35;
      leg.rotation.y = x * spread;
      // femore che sale verso il ginocchio, tibia che scende fino a terra (sono collegati al ginocchio)
      const femur = k.box(0.15, 0.024, 0.024, s.color);
      leg.add(at(femur, x * 0.065, 0.04, 0, 0, 0, x * 0.55));
      leg.add(at(k.sph(0.02, s.dark, {}, 5), x * 0.13, 0.08, 0));
      const tibia = k.box(0.022, 0.24, 0.022, s.dark);
      leg.add(at(tibia, x * 0.16, -0.04, 0, 0, 0, x * 0.25));
      paws.push(leg);
      body.add(leg);
    });
  if (evo) abd.add(at(crystalOf(k, FX_PAL.tela, 0.12, 0.03), 0, 0.15, -0.16));
  // tetrapode alternato: L1 R2 L3 R4 insieme, gli altri in controfase
  const gait = paws.map((_, i) => ((i < 4 ? i : i - 4 + 1) % 2 ? Math.PI : 0));
  const anchors: Anchors = { back: [[abd, 0, 0.16, -0.06], [abd, 0, 0.15, -0.2]], tops: [[head, 0, 0.06, 0]], tip: [abd, 0, 0.05, -0.26], orbit: [body, y + 0.05, 0.32] };
  return { parts: { root, body, head, jaw, paws, ears: [], tail } as Parts, gait, anchors };
}

/** Scorpioncino: corpo piatto a placche, sei zampe, due chele davanti e la coda a ricciolo col pungiglione. */
function scorpion(k: Kit, s: MiniSpec, evo: boolean) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const y = 0.12;
  for (let i = 0; i < 4; i++) body.add(at(k.box(0.17 - i * 0.015, 0.07, 0.07, i % 2 ? s.dark : s.color), 0, y, 0.08 - i * 0.065));
  body.add(at(k.box(0.12, 0.03, 0.26, s.belly), 0, y - 0.035, -0.02));
  const head = pivot(0, y + 0.005, 0.14);
  head.add(at(k.box(0.13, 0.06, 0.08, s.color), 0, 0, 0));
  for (const x of [-1, 1]) {
    head.add(at(k.sph(0.016, s.eye, { emissive: s.eye, ei: 0.9 }, 5), x * 0.03, 0.035, 0.03));
    head.add(at(k.sph(0.006, '#ffffff', { emissive: '#ffffff', ei: 0.6 }, 4), x * 0.032, 0.045, 0.042));
  }
  const jaw = pivot(0, -0.02, 0.04, at(k.box(0.05, 0.015, 0.03, s.dark), 0, 0, 0.01));
  head.add(jaw);
  body.add(head);
  // chele: braccio + pinza con il dito mobile
  const claws: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const arm = pivot(x * 0.07, y, 0.14);
    arm.rotation.y = -x * 0.5;
    arm.add(at(k.box(0.035, 0.035, 0.13, s.color), 0, 0.01, 0.065));
    const pinch = k.box(0.085, 0.06, 0.1, s.belly);
    arm.add(at(pinch, 0, 0.015, 0.165));
    const finger = pivot(x * 0.03, 0.015, 0.2, at(k.box(0.024, 0.03, 0.08, s.belly), 0, 0, 0.035));
    arm.add(at(k.box(0.024, 0.03, 0.08, s.dark), -x * 0.025, 0.015, 0.235));
    arm.add(finger);
    claws.push(arm);
    body.add(arm);
  }
  // sei zampe sottili
  const paws: THREE.Object3D[] = [];
  for (const x of [-1, 1])
    for (const z of [0.05, -0.01, -0.07]) {
      const leg = pivot(x * 0.08, y, z);
      leg.add(at(k.box(0.09, 0.018, 0.018, s.color), x * 0.04, 0.01, 0, 0, 0, x * 0.4));
      leg.add(at(k.box(0.018, 0.14, 0.018, s.dark), x * 0.098, -0.04, 0, 0, 0, x * 0.25));
      paws.push(leg);
      body.add(leg);
    }
  // coda: cinque segmenti che salgono e si piegano in avanti sopra il dorso
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  for (let i = 0; i < 5; i++) {
    const w = 0.06 - i * 0.006;
    const seg = pivot(0, i === 0 ? y + 0.02 : 0, i === 0 ? -0.16 : -0.07, at(k.box(w, w, 0.075, i % 2 ? s.dark : s.color), 0, 0, -0.035));
    // ruotare in avanti sull'asse x alza la coda (punta verso -z): sale e si arriccia sopra il dorso
    seg.rotation.x = i === 0 ? 0.95 : 0.5;
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  const sting = group(at(k.sph(0.035, evo ? '#ffe070' : '#e0b040', { metal: 0.5, rough: 0.35 }, 7), 0, 0, -0.03), at(k.cone(0.014, 0.07, '#fff0a0', { emissive: '#ffd23f', ei: 0.6 }, 4), 0, -0.04, -0.03, Math.PI, 0, 0));
  parent.add(at(sting, 0, 0, -0.075));
  const gait = paws.map((_, i) => ((i % 3) + (i < 3 ? 0 : 1)) % 2 ? Math.PI : 0);
  const anchors: Anchors = { back: [[body, 0, y + 0.05, 0.02], [body, 0, y + 0.05, -0.1]], tops: [], tip: [parent, 0, 0.04, -0.1], orbit: [body, y + 0.08, 0.34] };
  return { parts: { root, body, head, jaw, paws, ears: [], tail } as Parts, gait, claws, anchors };
}

/** Funghetto: gambo con la faccia, cappello rosso a pois, due zampette e due braccini. */
function mushroom(k: Kit, s: MiniSpec, evo: boolean, acc?: string) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const y = 0.1;
  body.add(at(k.cyl(0.085, 0.1, 0.2, s.belly, {}, 8), 0, y + 0.1, 0));
  // cappello: è la "testa", si inclina e annuisce
  const head = pivot(0, y + 0.2, 0);
  const cap = k.sph(0.17, s.color, {}, 10);
  cap.scale.set(1, 0.62, 1);
  head.add(at(cap, 0, 0.04, 0));
  head.add(at(k.cyl(0.165, 0.12, 0.03, s.belly, {}, 10), 0, 0, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = i % 2 ? 0.1 : 0.06;
    const dot = k.sph(0.028 - (i % 2) * 0.006, s.dark, evo ? { emissive: '#ffd23f', ei: 0.8 } : {}, 5);
    dot.scale.set(1, 0.45, 1);
    // appoggiati sulla superficie del cappello (mezzo ellissoide), un filo sopra
    const sy = 0.04 + 0.17 * 0.62 * Math.sqrt(Math.max(0, 1 - (r / 0.17) ** 2));
    head.add(at(dot, Math.cos(a) * r, sy - 0.002, Math.sin(a) * r, Math.sin(a) * r * 3, 0, -Math.cos(a) * r * 3));
  }
  head.add(at(k.sph(0.03, s.dark, evo ? { emissive: '#ffd23f', ei: 0.8 } : {}, 5), 0, 0.142, 0));
  body.add(head);
  // faccia sul gambo
  for (const x of [-1, 1]) {
    body.add(at(k.sph(0.02, s.eye, {}, 6), x * 0.035, y + 0.14, 0.085));
    body.add(at(k.sph(0.007, '#ffffff', { emissive: '#ffffff', ei: 0.6 }, 4), x * 0.038, y + 0.15, 0.1));
    body.add(at(k.sph(0.014, '#ff9aa0', {}, 5), x * 0.06, y + 0.115, 0.08));
  }
  const jaw = pivot(0, y + 0.1, 0.09, at(k.box(0.03, 0.012, 0.01, '#6a2020'), 0, 0, 0));
  body.add(jaw);
  // braccini (come orecchie: si muovono con la molla)
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const arm = pivot(x * 0.09, y + 0.14, 0, at(k.box(0.025, 0.08, 0.025, s.belly), 0, -0.04, 0), at(k.sph(0.018, s.belly, {}, 5), 0, -0.085, 0));
    arm.rotation.z = x * 0.4;
    ears.push(arm);
    body.add(arm);
  }
  const paws: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const leg = pivot(x * 0.045, y + 0.01, 0, at(k.box(0.04, 0.1, 0.045, s.belly), 0, -0.05, 0), at(k.box(0.05, 0.025, 0.07, '#c8a878'), 0, -0.1, 0.01));
    paws.push(leg);
    body.add(leg);
  }
  accessory(k, body, acc, 0, y + 0.06, 0, 0.1, 0);
  const anchors: Anchors = { back: [], tops: [[head, 0.08, 0.1, -0.05], [head, -0.08, 0.1, 0.03]], tip: [head, 0, 0.16, 0], orbit: [body, y + 0.12, 0.3] };
  return { parts: { root, body, head, jaw, paws, ears, tail: [] } as Parts, anchors };
}

/** Vermicello: testa con le fauci ad anello e un corpo a sei anelli che ondeggia come un'onda. */
function worm(k: Kit, s: MiniSpec, evo: boolean, acc?: string) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const y = 0.11;
  const head = pivot(0, y + 0.06, 0.1);
  const hd = k.sph(0.1, s.color, {}, 9);
  hd.scale.set(1, 0.95, 1.05);
  head.add(hd);
  // fauci: anello di dentini attorno alla bocca
  head.add(at(k.cyl(0.07, 0.08, 0.03, '#5a2040', {}, 8), 0, 0, 0.09, Math.PI / 2, 0, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    head.add(at(k.cone(0.012, 0.035, '#fff4dc', {}, 4), Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.1, Math.PI / 2, 0, 0));
  }
  for (const x of [-1, 1]) {
    head.add(at(k.sph(0.018, s.eye, {}, 5), x * 0.06, 0.06, 0.05));
    head.add(at(k.sph(0.007, '#ffffff', { emissive: '#ffffff', ei: 0.6 }, 4), x * 0.062, 0.07, 0.065));
  }
  // antenne-cornetti di sabbia indurita
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const e = pivot(x * 0.04, 0.08, -0.02, at(k.cone(0.015, 0.06, s.dark, {}, 4), 0, 0.03, 0));
    e.rotation.z = -x * 0.4;
    ears.push(e);
    head.add(e);
  }
  const jaw = pivot(0, -0.02, 0.08, at(k.box(0.06, 0.012, 0.02, s.belly), 0, 0, 0));
  head.add(jaw);
  body.add(head);
  // anelli: catena, ognuno figlio del precedente, con una fascia d'oro
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  for (let i = 0; i < 6; i++) {
    const r = 0.095 - i * 0.01;
    const seg = pivot(0, i === 0 ? y + 0.03 : 0, i === 0 ? 0.02 : -r * 1.5);
    const ball = k.sph(r, i % 2 ? s.color : s.belly, {}, 8);
    ball.scale.set(1, 0.9, 0.9);
    seg.add(at(ball, 0, 0, -r * 0.6));
    seg.add(at(k.cyl(r * 1.02, r * 1.02, 0.02, s.dark, evo ? { emissive: '#c9902a', ei: 0.5, metal: 0.4 } : { metal: 0.4, rough: 0.4 }, 8), 0, 0, -r * 0.6, Math.PI / 2, 0, 0));
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  accessory(k, head, acc, 0, -0.04, -0.03, 0.09, -0.2);
  const anchors: Anchors = { back: [[tail[1], 0, 0.08, -0.05], [tail[3], 0, 0.06, -0.04]], tops: ears.map((e) => [e, 0, 0.06, 0] as [THREE.Object3D, number, number, number]), tip: [parent, 0, 0.02, -0.06], orbit: [body, y + 0.06, 0.38] };
  return { parts: { root, body, head, jaw, paws: [], ears, tail } as Parts, anchors };
}

const SIZE: Record<PetSpecies, number> = { lupo: 1.45, gatto: 1.3, cinghiale: 1.35, corvo: 1.3, gufo: 1.25, draghetto: 1.4, ares: 1.4, ratto: 1.4, ossa: 1.4, ragnetta: 1.45, scorpione: 1.6, wyrm: 1.4, fungo: 1.35, golem: 1.3, troll: 1.3, quarzo: 1.35, verme: 1.4 };

// ───────────────────────── animazione ─────────────────────────

type B = { px: number; py: number; pz: number; rx: number; ry: number; rz: number };
function rest(o: THREE.Object3D): B {
  return (o.userData.pb ??= { px: o.position.x, py: o.position.y, pz: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z }) as B;
}
function reset(o: THREE.Object3D | undefined) {
  if (!o) return;
  const b = rest(o);
  o.position.set(b.px, b.py, b.pz);
  o.rotation.set(b.rx, b.ry, b.rz);
}

interface PetMotion {
  lx: number;
  lz: number;
  phase: number;
  speed: number;
  walk: number;
  air: number;
  idle: number;
  yaw: number;
  yawV: number;
  tail: number;
  tailV: number;
  ear: number;
  earV: number;
  lastBob: number;
  lie: number;
  sit: number;
  hopT: number;
  lastT: number;
  seed: number;
  spin?: number;
  /** comparsa della forma evoluta (0 → 1) */
  born: number;
}

const approach = (v: number, target: number, step: number) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

/** Attacco: carica all'indietro, scatto in avanti, ritorno morbido. Restituisce [arretra/avanza, apertura bocca]. */
function lunge(a: number): [number, number] {
  if (a >= 0.62) return [0, 0];
  if (a < 0.2) {
    const k = easeInOutSine(a / 0.2);
    return [-0.45 * k, 0.2 * k];
  }
  if (a < 0.32) {
    const k = easeOutCubic((a - 0.2) / 0.12);
    return [-0.45 + 1.45 * k, 0.2 + 0.8 * k];
  }
  const k = easeInOutSine((a - 0.32) / 0.3);
  return [1 - k, 1 - k];
}

/** compagni appena evoluti (id dell'unità): la vista li segna al lampo, il modello nuovo entra con un rimbalzo */
export const evoJust = new Set<number>();

/**
 * Posa del compagno a ogni fotogramma. `t` è il tempo del gioco (si ferma col fermo-immagine),
 * `dt` il passo. La radice è già stata messa al suo posto dalla vista.
 */
export function animatePet(rig: PetRig, u: Unit, t: number, dt: number) {
  const ud = rig.root.userData as { pm?: PetMotion };
  const s = (ud.pm ??= { lx: u.x, lz: u.z, phase: 0, speed: 0, walk: 0, air: rig.fly ? 1 : 0, idle: 0, yaw: rig.root.rotation.y, yawV: 0, tail: 0, tailV: 0, ear: 0, earV: 0, lastBob: 0, lie: 0, sit: 0, hopT: 9, lastT: t, seed: (u.id * 0.618) % 1, born: rig.evo && u.pet?.evo && evoJust.has(u.id) ? 0 : 1 });
  if (s.born === 0) evoJust.delete(u.id);
  dt = Math.min(0.05, Math.max(0, dt));
  const dx = u.x - s.lx;
  const dz = u.z - s.lz;
  s.lx = u.x;
  s.lz = u.z;
  let moved = Math.hypot(dx, dz);
  if (moved > 1.2) moved = 0; // ricomparso accanto all'eroe: niente passi giganti
  const inst = dt > 0 ? moved / dt : 0;
  s.speed += (inst - s.speed) * Math.min(1, dt * 10);
  // rotazione della radice: la coda e le ali seguono in ritardo (follow-through)
  let dyaw = rig.root.rotation.y - s.yaw;
  dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  s.yaw = rig.root.rotation.y;
  const yawRate = dt > 0 ? dyaw / dt : 0;
  s.yawV += (yawRate - s.yawV) * Math.min(1, dt * 8);

  const p = u.pet;
  const lying = !!p && p.rest > 0;
  const sitting = !!p && p.pat > 0 && !lying;
  s.lie = approach(s.lie, lying ? 1 : 0, dt * 2.2);
  s.sit = approach(s.sit, sitting ? 1 : 0, dt * 5);
  const lie = easeInOutSine(s.lie);
  const sit = easeInOutSine(s.sit);
  const walkT = clamp01(s.speed / 2.2) * (1 - lie) * (1 - sit);
  s.walk += (walkT - s.walk) * Math.min(1, dt * 9);
  const walk = s.walk;
  s.phase += (moved / rig.stride) * Math.PI * 2;
  const ph = s.phase;
  s.idle = u.moving || u.atkAnim < 0.8 ? 0 : s.idle + dt;
  const [lg, bite] = lunge(u.atkAnim);
  const hit = u.hitFlash > 0 ? recoilCurve(1 - u.hitFlash / 0.15) : 0;
  const breath = Math.sin(t * (lying ? 1.4 : 2.4) + s.seed * 6);

  for (const o of [rig.body, rig.head, rig.jaw, ...rig.paws, ...rig.ears, ...rig.tail, ...rig.flaps, ...(rig.claws ?? [])]) reset(o);
  rig.root.scale.setScalar(1);
  const body = rig.body;
  const head = rig.head!;

  // respiro: il petto si gonfia (volume quasi costante)
  body.scale.set(1 + breath * 0.012, 1 + breath * 0.025, 1 - breath * 0.008);

  // ── volo: sale, batte le ali, si posa quando resta fermo ──
  let airK = 0;
  if (rig.fly) {
    const wantAir = lying ? 0 : rig.form === 'drago' ? (sitting ? 0.35 : 1) : u.moving || s.idle < 1.4 || u.atkAnim < 0.8 ? 1 : 0;
    s.air = approach(s.air, wantAir, dt * (wantAir > s.air ? 2.2 : 1.1));
    airK = easeInOutSine(s.air);
    const flapF = (u.moving ? 13 : 9) * (rig.species === 'gufo' ? 0.7 : 1);
    const fp = t * flapF + s.seed * 10;
    // colpo d'ala verso il basso più rapido di quello verso l'alto
    const flap = Math.sin(fp + 0.45 * Math.sin(fp));
    const glide = rig.species === 'gufo' && u.moving && Math.sin(t * 0.8 + s.seed * 9) > 0.4 ? 0.25 : 1;
    rig.root.position.y += rig.air * airK + Math.sin(t * 2.6 + s.seed * 5) * 0.05 * airK - flap * 0.035 * airK * glide;
    const lean = clamp01(s.speed / 4);
    body.rotation.x += 0.28 * lean * airK;
    body.rotation.z += Math.max(-0.5, Math.min(0.5, -s.yawV * 0.12)) * airK;
    rig.flaps.forEach((w, i) => {
      const side = i === 0 ? -1 : 1;
      // a terra le ali stanno chiuse lungo il fianco, verso la coda; in volo si aprono e battono
      const foldZ = rig.form === 'drago' ? side * 0.15 : -side * 0.4;
      const foldY = side * (rig.form === 'drago' ? 1.1 : 1.3);
      w.rotation.z = foldZ * (1 - airK) + side * (0.15 + flap * 0.85 * glide + (1 - glide) * 0.2) * airK;
      w.rotation.y = foldY * (1 - airK);
      // chiusa, la punta si ripiega sotto: l'ala si accorcia
      w.scale.set(0.55 + 0.45 * airK, 1, 1);
      // carezza: un frullo di contentezza
      w.rotation.z += side * Math.sin(t * 22) * 0.12 * sit;
    });
    // a terra: saltelli del corvo, testa che gira del gufo
    if (airK < 0.2 && !lying && !sitting && rig.form !== 'drago') {
      s.hopT += dt;
      if (s.hopT > 2.2 + s.seed * 2 && rig.species === 'corvo') s.hopT = 0;
      if (s.hopT < 0.28) rig.root.position.y += Math.sin((s.hopT / 0.28) * Math.PI) * 0.09;
      if (rig.species === 'gufo') head.rotation.y += Math.sin(t * 0.45 + s.seed * 7) * 1.3 * (1 - airK);
      else head.rotation.x += Math.max(0, Math.sin(t * 1.7 + s.seed * 4) - 0.85) * 4;
    }
    // le zampe del draghetto penzolano in volo
    rig.paws.forEach((l, i) => (l.rotation.x += 0.7 * airK + Math.sin(t * 3 + i) * 0.12 * airK));
  }

  // ── passo dei quadrupedi: diagonali insieme (trotto), corpo che sale due volte a ciclo ──
  if (!rig.fly || rig.form === 'drago') {
    const g = rig.fly ? 1 - airK : 1;
    const amp = (rig.form === 'ragno' || rig.form === 'scorpione' ? 0.55 : 0.8) * walk * g;
    rig.paws.forEach((l, i) => {
      const off = rig.gait ? rig.gait[i] ?? 0 : i === 0 || i === 3 ? 0 : Math.PI;
      l.rotation.x += Math.sin(ph + off) * amp;
      // le zampe dei ragni si alzano mentre vanno avanti (niente piedi che strisciano)
      if (rig.gait && rig.form !== 'fungo') l.rotation.z += Math.max(0, Math.cos(ph + off)) * 0.25 * walk * g * (l.position.x < 0 ? -1 : 1);
    });
    const bob = (0.5 - 0.5 * Math.cos(ph * 2)) * 0.045 * walk * g;
    body.position.y += bob;
    body.rotation.x += Math.sin(ph * 2) * 0.035 * walk * g;
    // la testa compensa un po' il saliscendi (resta più ferma del corpo)
    head.rotation.x -= Math.sin(ph * 2) * 0.06 * walk * g;
    const bobV = dt > 0 ? (bob - s.lastBob) / dt : 0;
    s.lastBob = bob;
    // orecchie: molla spinta dal saliscendi
    s.earV += (-bobV * 0.6 - s.ear * 60) * dt - s.earV * Math.min(1, dt * 9);
    s.ear += s.earV * dt;
  }

  // da fermo: si guarda attorno, ogni tanto scuote un orecchio
  const calm = (1 - walk) * (1 - lie) * (1 - airK * 0.6);
  if (rig.species !== 'gufo') head.rotation.y += Math.sin(t * 0.6 + s.seed * 11) * 0.35 * calm * (1 - sit);
  const flick = Math.max(0, Math.sin(t * 0.9 + s.seed * 13) - 0.93) * 8;

  // ── coda: scodinzola, segue le curve in ritardo, si arriccia quando dorme ──
  const wagF = sitting ? 15 : u.moving ? 6 : 3;
  const wagA = sitting ? 0.55 : WAG[rig.species] ?? 0.22;
  const target = -s.yawV * 0.14;
  s.tailV += ((target - s.tail) * 70) * dt - s.tailV * Math.min(1, dt * 10);
  s.tail += s.tailV * dt;
  rig.tail.forEach((seg, i) => {
    const delay = i * 0.7;
    seg.rotation.y += Math.sin(t * wagF - delay + s.seed * 3) * wagA * (1 - lie) + s.tail * (1 + i * 0.4) + lie * (i ? 0.6 : 0.9);
    // la coda del gatto disegna una S lenta; quella del lupo si alza quando è contento
    if (rig.species === 'gatto' || rig.species === 'ares' || rig.species === 'ratto') seg.rotation.x += Math.sin(t * 1.3 - delay) * 0.12;
    // il verme striscia: un'onda che corre lungo gli anelli, più ampia quando va veloce
    if (rig.form === 'verme') {
      seg.rotation.y += Math.sin(ph * 1.2 - i * 0.9) * (0.12 + 0.3 * walk) * (1 - lie);
      seg.rotation.x += Math.sin(ph * 1.2 - i * 0.9 + 1.2) * 0.12 * walk;
    }
    seg.rotation.x += sit * (i === 0 ? -0.35 : 0) + lie * (i === 0 ? -0.3 : 0.05) + walk * (i === 0 ? 0.15 : 0);
  });

  // ── attacco: carica, scatto in avanti a bocca aperta, ritorno ──
  if (lg !== 0 || bite !== 0) {
    if (rig.fly && rig.form !== 'drago') {
      // picchiata: sale un poco, poi si tuffa in avanti col becco
      body.position.z += lg * 0.28;
      rig.root.position.y += (lg < 0 ? -lg * 0.25 : -lg * 0.45) * airK;
      body.rotation.x += lg * 0.5;
      rig.flaps.forEach((w, i) => (w.rotation.z += (i === 0 ? -1 : 1) * (lg < 0 ? 0.6 : -0.5) * Math.abs(lg)));
    } else {
      body.position.z += lg * 0.22;
      body.position.y -= Math.max(0, -lg) * 0.08;
      body.rotation.x += lg > 0 ? lg * 0.16 : lg * -0.1;
      head.rotation.x += lg > 0 ? -lg * 0.15 : 0.25 * -lg;
      // zampe anteriori in avanti, posteriori che spingono
      rig.paws.forEach((l, i) => (l.rotation.x += lg > 0 ? (i < 2 ? -0.9 : 0.6) * lg : (i < 2 ? 0.3 : -0.3) * -lg));
    }
    if (rig.jaw) rig.jaw.rotation.x += bite * 0.7;
    // lo scorpione apre le chele caricando e le chiude colpendo; la coda scatta in avanti col pungiglione
    if (rig.claws) rig.claws.forEach((c, i) => (c.rotation.y += (i ? 1 : -1) * (lg < 0 ? -lg * 0.9 : -lg * 0.4)));
    if (rig.form === 'scorpione') rig.tail.forEach((seg, i) => (seg.rotation.x += lg > 0 ? lg * (0.22 + i * 0.05) : lg * 0.2));
    // il verme si tuffa e sbuca sotto il nemico
    if (rig.form === 'verme') body.position.y += lg < 0 ? lg * 0.18 : Math.sin(lg * Math.PI) * 0.12;
    // il fungo si inchina col cappello e sparge le spore
    if (rig.form === 'fungo') head.rotation.x += lg > 0 ? lg * 0.5 : 0;
    // orecchie indietro mentre attacca
    s.ear -= Math.abs(lg) * 0.03;
  }
  // colpito: contraccolpo all'indietro
  if (hit) {
    body.position.z -= hit * 0.07;
    body.rotation.x -= hit * 0.12;
  }

  rig.ears.forEach((e, i) => {
    e.rotation.x += s.ear * 6 - Math.abs(lg) * 0.6 - lie * 0.4 + (i === 0 ? flick : 0);
  });

  // ── seduto per le coccole: davanti su, testa che si inclina ──
  if (sit > 0 && (!rig.fly || rig.form === 'drago') && rig.form !== 'ragno' && rig.form !== 'scorpione' && rig.form !== 'verme') {
    body.rotation.x -= 0.42 * sit;
    body.position.y += 0.03 * sit;
    rig.paws.forEach((l, i) => (l.rotation.x += i < 2 ? 0.42 * sit : -1.1 * sit));
    head.rotation.x += 0.3 * sit;
  }
  head.rotation.z += Math.sin(t * 2.1) * 0.25 * sit;
  if (rig.jaw) rig.jaw.rotation.x += Math.max(0, Math.sin(t * 3)) * 0.25 * sit;

  // ── sdraiato a riposare: pancia a terra, zampe raccolte, muso sulle zampe ──
  if (lie > 0) {
    if (rig.gait && rig.form !== 'fungo') {
      // ragno e scorpione: zampe raccolte sotto il corpo
      body.position.y -= 0.05 * lie;
      rig.paws.forEach((l) => (l.rotation.z += (l.position.x < 0 ? 0.5 : -0.5) * lie));
    } else if (rig.form === 'verme' || rig.form === 'fungo') body.position.y -= 0.04 * lie;
    else if (!rig.fly || rig.form === 'drago') {
      body.position.y -= rig.legLen * 0.8 * lie;
      rig.paws.forEach((l, i) => (l.rotation.x += (i < 2 ? -1.35 : 1.35) * lie));
    } else body.position.y -= 0.08 * lie;
    head.rotation.x += 0.4 * lie;
    head.position.y -= 0.05 * lie;
    body.rotation.z += 0.12 * lie;
  }
  // fiammelle che guizzano ognuna col suo ritmo, gemme e bolle che pulsano piano, faville che
  // girano attorno; quando riposa sdraiato il fuoco si abbassa, quando attacca divampa
  if (rig.flames) {
    const flare = 1 + (u.atkAnim < 0.5 ? (0.5 - u.atkAnim) * 1.2 : 0);
    const low = 1 - 0.55 * lie;
    rig.flames.forEach((f, i) => {
      if (f.userData.orbit) {
        f.rotation.y = t * (2.2 + s.speed * 0.4) + s.seed * 6;
        f.position.y = (rest(f).py ?? 0) + Math.sin(t * 3 + i) * 0.02;
        f.scale.setScalar(low * (0.9 + 0.15 * flare));
        return;
      }
      if (f.userData.steady) {
        // gemme e bolle: respirano e luccicano, senza guizzi
        const p2 = 1 + 0.08 * Math.sin(t * 3 + i * 1.3 + s.seed * 5);
        f.scale.setScalar(p2 * low * (0.9 + 0.1 * flare));
        f.rotation.y = t * 0.8 + i;
        return;
      }
      const k = t * 13 + i * 1.9 + s.seed * 10;
      const h = (1 + 0.22 * Math.sin(k) + 0.1 * Math.sin(k * 1.7 + 0.6)) * low * flare;
      const w = 1 - 0.1 * Math.sin(k + 1.1);
      f.scale.set(w, h, w);
    });
  }
  // evoluzione: si solleva avvolto dalla luce, gira sempre più svelto, si raccoglie e pulsa
  // (anticipazione) finché il lampo lo trasforma; la forma nuova arriva con un rimbalzo
  const evoT = p?.evoT ?? 0;
  if (evoT > 0) {
    const k = clamp01(1 - evoT / EVO_TIME);
    const lift = easeInOutSine(Math.min(1, k * 1.6));
    rig.root.position.y += lift * 0.5 + Math.sin(t * 5) * 0.03 * lift;
    s.spin = (s.spin ?? 0) + dt * (2 + k * k * 22);
    body.rotation.y += s.spin;
    // si raccoglie prima del lampo: schiacciato e poi allungato (volume costante)
    const crouch = k > 0.75 ? Math.sin(((k - 0.75) / 0.25) * Math.PI) : 0;
    const beat = 1 + Math.sin(t * (8 + k * 20)) * 0.04 * k;
    const sy = (1 - crouch * 0.25) * beat;
    body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    rig.paws.forEach((l, i) => (l.rotation.x += (i < 2 ? -0.6 : 0.6) * lift));
    rig.flaps.forEach((w, i) => (w.rotation.z += (i === 0 ? -1 : 1) * Math.sin(t * 18) * 0.5 * lift));
  } else s.spin = 0;
  // appena evoluto: la forma nuova si gonfia con un piccolo rimbalzo
  if (rig.evo && s.born < 1) {
    s.born = Math.min(1, s.born + dt / 0.7);
    rig.root.scale.setScalar(0.75 + 0.25 * backOut(s.born, 2.6));
  }
}

/** quanto scodinzola ognuno (il resto: 0,22) */
const WAG: Partial<Record<PetSpecies, number>> = { gatto: 0.12, ares: 0.12, cinghiale: 0.5, ratto: 0.25, ossa: 0.4, quarzo: 0.3, ragnetta: 0.08, scorpione: 0.05, verme: 0.1, wyrm: 0.18 };

