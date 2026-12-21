// Compagni animali: modelli low poly fatti di forme semplici (stesso stile e contorno dei mostri)
// e animazioni procedurali naturali: passo sincronizzato con la strada fatta (niente piedi che
// scivolano), corpo che ondeggia, coda e orecchie che seguono con una molla, respiro da fermo,
// morso con anticipazione, scatto e ritorno morbido; gli uccelli battono le ali e si posano.
import * as THREE from 'three';
import type { Unit } from '../game/combat';
import { PET_ACC_BY_ID, type PetSpecies } from '../game/pets';
import { Kit, at, group, outline, compactRig, type Rig } from './models';
import { clamp01, easeInOutSine, easeOutCubic, recoilCurve } from './motion';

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
  /** fiammelle che guizzano e faville che girano (il cucciolo di Ares) */
  flames?: THREE.Object3D[];
}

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
  ear: 'punta' | 'gatto' | 'piccole';
  tailSegs: number;
  tailLen: number;
  tailW: number;
  tailUp: number;
  eye: string;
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
  eyes(k, head, s.head * 0.24, s.head * 0.12, s.head * 0.44, s.head * 0.1, s.eye);
  const jaw = pivot(0, -s.head * 0.3, s.head * 0.35, at(k.box(s.head * 0.42, s.head * 0.12, s.snout * 0.9, s.belly), 0, -0.01, s.snout * 0.45));
  head.add(jaw);
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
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
  eyes(k, head, s.head * 0.45, s.head * 0.15, s.head * 0.68, s.eyeR, s.eye, '#ffffff', s.eye === '#120c0a' ? undefined : { emissive: s.eye, ei: 0.35 });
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

/** Il modello di un compagno, con il suo accessorio. */
export function buildPet(sp: PetSpecies, acc?: string): PetRig {
  const k = new Kit();
  const flames: THREE.Object3D[] = [];
  let rig: PetRig;
  const base = (r: Omit<PetRig, 'mats' | 'hover' | 'kind' | 'species'>, kind: Rig['kind']): PetRig => ({ ...r, mats: k.mats, hover: 0, kind, species: sp });
  if (sp === 'lupo' || sp === 'gatto' || sp === 'cinghiale' || sp === 'ares') {
    const spec: QuadSpec =
      sp === 'ares'
        ? { color: '#ff8c1a', belly: '#fff0d4', dark: '#d65a10', len: 0.44, bw: 0.17, bh: 0.16, legLen: 0.19, legW: 0.055, head: 0.18, snout: 0.05, ear: 'gatto', tailSegs: 5, tailLen: 0.46, tailW: 0.05, tailUp: -0.75, eye: '#5ad8ff' }
        : sp === 'lupo'
        ? { color: '#8f98a3', belly: '#d8dde2', dark: '#4e5560', len: 0.56, bw: 0.22, bh: 0.22, legLen: 0.25, legW: 0.07, head: 0.2, snout: 0.15, ear: 'punta', tailSegs: 3, tailLen: 0.34, tailW: 0.075, tailUp: 0.5, eye: '#e0b040' }
        : sp === 'gatto'
          ? { color: '#9a7650', belly: '#e8d6b8', dark: '#4a3424', len: 0.42, bw: 0.15, bh: 0.15, legLen: 0.19, legW: 0.05, head: 0.16, snout: 0.05, ear: 'gatto', tailSegs: 4, tailLen: 0.42, tailW: 0.045, tailUp: -0.8, eye: '#8cd04a' }
          : { color: '#6e4c34', belly: '#9a7a5c', dark: '#3a2618', len: 0.5, bw: 0.28, bh: 0.26, legLen: 0.15, legW: 0.075, head: 0.22, snout: 0.12, ear: 'piccole', tailSegs: 2, tailLen: 0.12, tailW: 0.035, tailUp: 0.2, eye: '#1a0e08' };
    const q = quadruped(k, spec);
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
    } else if (sp === 'cinghiale') {
      // zanne, cresta di setole e grugno rosa
      for (const x of [-1, 1]) q.head.add(at(k.cone(0.018, 0.08, '#f2ead8', {}, 4), x * 0.06, -0.05, 0.26, -0.5, 0, 0));
      q.head.add(at(k.cyl(0.045, 0.05, 0.03, '#d89a8a', {}, 6), 0, -0.03, 0.27, Math.PI / 2, 0, 0));
      for (let i = 0; i < 5; i++) q.body.add(at(k.cone(0.03, 0.09, spec.dark, {}, 4), 0, q.midY + spec.bh * 0.55, 0.18 - i * 0.09, -0.4, 0, 0));
    } else {
      // collare di pelo sul collo del lupo
      q.body.add(at(k.box(spec.bw * 1.1, spec.bh * 0.9, 0.12, '#a8b0ba'), 0, q.midY + 0.03, spec.len * 0.32));
    }
    accessory(k, q.body, acc, 0, q.headY - spec.head * 0.25, spec.len * 0.36, sp === 'gatto' || sp === 'ares' ? 0.07 : sp === 'lupo' ? 0.11 : 0.13, -0.35);
    rig = base({ root: q.root, body: q.body, head: q.head, jaw: q.jaw, extraLegs: q.paws, sway: q.ears, wag: q.tail, height: q.headY + 0.15, paws: q.paws, ears: q.ears, tail: q.tail, flaps: [], fly: false, air: 0, stride: spec.legLen * 2.6, legLen: spec.legLen, style: 'morso' }, 'quadrupede');
  } else if (sp === 'corvo' || sp === 'gufo') {
    const spec: BirdSpec =
      sp === 'corvo'
        ? { color: '#26262e', belly: '#34343e', dark: '#16161c', size: 0.3, head: 0.1, beak: '#2a2a2a', beakLen: 0.11, wing: 0.26, eye: '#120c0a', eyeR: 0.022 }
        : { color: '#9a7448', belly: '#e0cca0', dark: '#5a4028', size: 0.36, head: 0.15, beak: '#3a3020', beakLen: 0.05, wing: 0.28, eye: '#ffb81c', eyeR: 0.042, tufts: true };
    const b = bird(k, spec);
    if (sp === 'gufo') {
      // dischi facciali e macchie sul petto
      for (const x of [-1, 1]) b.head.add(at(k.cyl(0.07, 0.07, 0.02, '#e8d8b0', {}, 7), x * 0.065, 0.02, 0.11, Math.PI / 2, 0, 0));
      for (let i = 0; i < 3; i++) b.body.add(at(k.box(0.05, 0.02, 0.02, '#7a5a38'), (i - 1) * 0.06, b.y - 0.02 - (i % 2) * 0.05, 0.2));
    }
    accessory(k, b.body, acc, 0, b.y + spec.size * 0.28, spec.size * 0.22, spec.size * 0.22, -0.5);
    rig = base({ root: b.root, body: b.body, head: b.head, wings: b.flaps, sway: b.ears, wag: b.tail, height: b.y + spec.size, paws: [], ears: b.ears, tail: b.tail, flaps: b.flaps, fly: true, air: sp === 'corvo' ? 1.05 : 1.15, stride: 0.3, legLen: 0, style: 'morso' }, 'volante');
  } else {
    // draghetto: lucertola con le ali, corna e coda a punta; vola basso
    const spec: QuadSpec = { color: '#b8402a', belly: '#f0a050', dark: '#6a1e14', len: 0.46, bw: 0.18, bh: 0.18, legLen: 0.14, legW: 0.06, head: 0.17, snout: 0.13, ear: 'piccole', tailSegs: 4, tailLen: 0.48, tailW: 0.07, tailUp: 0.15, eye: '#ffd23f' };
    const q = quadruped(k, spec);
    for (const x of [-1, 1]) q.head.add(at(k.cone(0.025, 0.12, '#f2ead8', {}, 4), x * 0.06, 0.1, -0.05, -0.7, 0, 0));
    // punta della coda e scaglie sul dorso
    const tip = q.tail[q.tail.length - 1];
    tip.add(at(k.cone(0.05, 0.1, spec.dark, {}, 3), 0, 0, -0.16, -Math.PI / 2, 0, 0));
    for (let i = 0; i < 4; i++) q.body.add(at(k.cone(0.03, 0.07, spec.dark, {}, 3), 0, q.midY + spec.bh * 0.55, 0.15 - i * 0.1, -0.3, 0, 0));
    // brace negli occhi e in gola
    q.head.add(at(k.sph(0.022, '#ff8a3c', { emissive: '#ff5a1a', ei: 1.4 }, 5), 0, -0.06, 0.17));
    const flaps: THREE.Object3D[] = [];
    for (const x of [-1, 1]) {
      const w = pivot(x * spec.bw * 0.45, q.midY + spec.bh * 0.4, 0.06);
      w.add(at(k.box(0.06, 0.03, 0.04, spec.dark), x * 0.03, 0, 0));
      w.add(at(k.box(0.3, 0.02, 0.22, '#8a2a1c'), x * 0.19, 0, -0.08));
      w.add(at(k.box(0.22, 0.015, 0.14, spec.belly), x * 0.2, -0.008, -0.16));
      w.rotation.z = x * 0.15;
      w.rotation.y = x * 1.1;
      flaps.push(w);
      q.body.add(w);
    }
    accessory(k, q.body, acc, 0, q.headY - spec.head * 0.25, spec.len * 0.36, 0.09, -0.35);
    rig = base({ root: q.root, body: q.body, head: q.head, jaw: q.jaw, extraLegs: q.paws, wings: flaps, sway: q.ears, wag: q.tail, height: q.headY + 0.15, paws: q.paws, ears: q.ears, tail: q.tail, flaps, fly: true, air: 0.55, stride: 0.4, legLen: spec.legLen, style: 'morso' }, 'volante');
  }
  // un po' più grandi del vero, per leggerli bene accanto agli eroi dalla camera alta
  const size = SIZE[sp];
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

const SIZE: Record<PetSpecies, number> = { lupo: 1.45, gatto: 1.3, cinghiale: 1.35, corvo: 1.3, gufo: 1.25, draghetto: 1.4, ares: 1.4 };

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

/**
 * Posa del compagno a ogni fotogramma. `t` è il tempo del gioco (si ferma col fermo-immagine),
 * `dt` il passo. La radice è già stata messa al suo posto dalla vista.
 */
export function animatePet(rig: PetRig, u: Unit, t: number, dt: number) {
  const ud = rig.root.userData as { pm?: PetMotion };
  const s = (ud.pm ??= { lx: u.x, lz: u.z, phase: 0, speed: 0, walk: 0, air: rig.fly ? 1 : 0, idle: 0, yaw: rig.root.rotation.y, yawV: 0, tail: 0, tailV: 0, ear: 0, earV: 0, lastBob: 0, lie: 0, sit: 0, hopT: 9, lastT: t, seed: (u.id * 0.618) % 1 });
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

  for (const o of [rig.body, rig.head, rig.jaw, ...rig.paws, ...rig.ears, ...rig.tail, ...rig.flaps]) reset(o);
  const body = rig.body;
  const head = rig.head!;

  // respiro: il petto si gonfia (volume quasi costante)
  body.scale.set(1 + breath * 0.012, 1 + breath * 0.025, 1 - breath * 0.008);

  // ── volo: sale, batte le ali, si posa quando resta fermo ──
  let airK = 0;
  if (rig.fly) {
    const wantAir = lying ? 0 : rig.species === 'draghetto' ? (sitting ? 0.35 : 1) : u.moving || s.idle < 1.4 || u.atkAnim < 0.8 ? 1 : 0;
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
      const foldZ = rig.species === 'draghetto' ? side * 0.15 : -side * 0.4;
      const foldY = side * (rig.species === 'draghetto' ? 1.1 : 1.3);
      w.rotation.z = foldZ * (1 - airK) + side * (0.15 + flap * 0.85 * glide + (1 - glide) * 0.2) * airK;
      w.rotation.y = foldY * (1 - airK);
      // chiusa, la punta si ripiega sotto: l'ala si accorcia
      w.scale.set(0.55 + 0.45 * airK, 1, 1);
      // carezza: un frullo di contentezza
      w.rotation.z += side * Math.sin(t * 22) * 0.12 * sit;
    });
    // a terra: saltelli del corvo, testa che gira del gufo
    if (airK < 0.2 && !lying && !sitting && rig.species !== 'draghetto') {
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
  if (!rig.fly || rig.species === 'draghetto') {
    const g = rig.fly ? 1 - airK : 1;
    const amp = 0.8 * walk * g;
    rig.paws.forEach((l, i) => {
      const off = i === 0 || i === 3 ? 0 : Math.PI;
      l.rotation.x += Math.sin(ph + off) * amp;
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
  const wagA = sitting ? 0.55 : rig.species === 'gatto' || rig.species === 'ares' ? 0.12 : rig.species === 'cinghiale' ? 0.5 : 0.22;
  const target = -s.yawV * 0.14;
  s.tailV += ((target - s.tail) * 70) * dt - s.tailV * Math.min(1, dt * 10);
  s.tail += s.tailV * dt;
  rig.tail.forEach((seg, i) => {
    const delay = i * 0.7;
    seg.rotation.y += Math.sin(t * wagF - delay + s.seed * 3) * wagA * (1 - lie) + s.tail * (1 + i * 0.4) + lie * (i ? 0.6 : 0.9);
    // la coda del gatto disegna una S lenta; quella del lupo si alza quando è contento
    if (rig.species === 'gatto' || rig.species === 'ares') seg.rotation.x += Math.sin(t * 1.3 - delay) * 0.12;
    seg.rotation.x += sit * (i === 0 ? -0.35 : 0) + lie * (i === 0 ? -0.3 : 0.05) + walk * (i === 0 ? 0.15 : 0);
  });

  // ── attacco: carica, scatto in avanti a bocca aperta, ritorno ──
  if (lg !== 0 || bite !== 0) {
    if (rig.fly && rig.species !== 'draghetto') {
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
  if (sit > 0 && (!rig.fly || rig.species === 'draghetto')) {
    body.rotation.x -= 0.42 * sit;
    body.position.y += 0.03 * sit;
    rig.paws.forEach((l, i) => (l.rotation.x += i < 2 ? 0.42 * sit : -1.1 * sit));
    head.rotation.x += 0.3 * sit;
  }
  head.rotation.z += Math.sin(t * 2.1) * 0.25 * sit;
  if (rig.jaw) rig.jaw.rotation.x += Math.max(0, Math.sin(t * 3)) * 0.25 * sit;

  // ── sdraiato a riposare: pancia a terra, zampe raccolte, muso sulle zampe ──
  if (lie > 0) {
    if (!rig.fly || rig.species === 'draghetto') {
      body.position.y -= rig.legLen * 0.8 * lie;
      rig.paws.forEach((l, i) => (l.rotation.x += (i < 2 ? -1.35 : 1.35) * lie));
    } else body.position.y -= 0.08 * lie;
    head.rotation.x += 0.4 * lie;
    head.position.y -= 0.05 * lie;
    body.rotation.z += 0.12 * lie;
  }
  // fiamma fatua: le fiammelle guizzano ognuna col suo ritmo, le faville girano attorno;
  // quando riposa sdraiato il fuoco si abbassa, quando attacca divampa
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
      const k = t * 13 + i * 1.9 + s.seed * 10;
      const h = (1 + 0.22 * Math.sin(k) + 0.1 * Math.sin(k * 1.7 + 0.6)) * low * flare;
      const w = 1 - 0.1 * Math.sin(k + 1.1);
      f.scale.set(w, h, w);
    });
  }
}
