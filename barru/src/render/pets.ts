// Compagni animali: modelli low poly fatti di forme semplici (stesso stile e contorno dei mostri)
// e animazioni procedurali naturali: passo sincronizzato con la strada fatta (niente piedi che
// scivolano), corpo che ondeggia, coda e orecchie che seguono con una molla, respiro da fermo,
// morso con anticipazione, scatto e ritorno morbido; gli uccelli battono le ali e si posano.
import * as THREE from 'three';
import { batti, palpebre } from './viso';
import { minuto } from './berretto';
import type { Unit } from '../game/combat';
import { EVO_SCALE, EVO_TIME, PET_ACC_BY_ID, PET_BY_ID, type PetFx, type PetSpecies } from '../game/pets';
import { Kit, at, group, outline, compactRig, type Rig } from './models';
import { profile, ribbon, sheet, type V3 } from './forme-corpi';
import { alaMembrana } from './mostri3';
import { limb, orecchio, spike, tufts, zampa } from './mostri';
import { METAL, mix } from './umani';
import { shade } from './models';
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

/** Occhi da cucciolo: orlo scuro, iride grande, pupilla e due riflessi; stanno incassati nel muso. */
function eyes(k: Kit, head: THREE.Object3D, x: number, y: number, z: number, r: number, color = '#120c0a', glint = '#fff6e0', o?: Opts, turn = 0.45, pelo?: string) {
  const dark = color === '#120c0a' || color === '#1a0e08' || color === '#1a1010';
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const disc = (w: number, h: number, l: number, c: string, m?: Opts, dx = 0, dy = 0) => g.add(k.loft([{ p: [dx, dy, l - 0.3 * r], w, d: h }, { p: [dx, dy, l], w: w * 0.86, d: h * 0.86 }], c, m, { seg: 9, side: [1, 0, 0], b: r * 0.12 }));
    disc(r * 1.28, r * 1.36, 0, '#1a100e', { rough: 0.3 });
    if (!dark) {
      disc(r, r * 1.08, r * 0.16, color, o);
      disc(r * 0.46, r * 0.8, r * 0.3, '#120a0a', { rough: 0.2 });
    }
    disc(r * 0.34, r * 0.34, r * 0.42, glint, { emissive: glint, ei: 0.6 }, r * 0.32, r * 0.42);
    disc(r * 0.16, r * 0.16, r * 0.42, glint, { emissive: glint, ei: 0.4 }, -r * 0.35, -r * 0.4);
    head.add(at(g, s * x, y, z, -0.12, s * turn, 0));
    if (!pelo) continue;
    // palpebra: a riposo copre appena la cima dell'occhio; quella chiusa si mostra solo quando serve
    const cupola = (y0: number, y1: number, l: number, c: string, tono: (v: number) => number) => k.geo(sheet((u, v) => {
      const yy = y0 + (y1 - y0) * v, xx = (u - 0.5) * 2 * Math.sqrt(Math.max(0.02, 1 - (yy / 1.5) ** 2)) * 1.42;
      return [xx * r, yy * r, (l * Math.sqrt(Math.max(0, 1 - (xx / 1.5) ** 2 - (yy / 1.6) ** 2)) + 0.02) * r];
    }, 6, 4, r * 0.1, c, (_u, v) => tono(v)));
    g.add(minuto(cupola(0.86, 1.45, 0.74, pelo, (v) => 0.8 + v * 0.25)));
    const ch = new THREE.Group();
    ch.add(cupola(-1.4, 1.45, 0.92, pelo, (v) => 0.82 + v * 0.28), limb(k, [[-1.25 * r, -0.05 * r, 0.5 * r], [-0.55 * r, -0.42 * r, 0.9 * r], [0.55 * r, -0.42 * r, 0.9 * r], [1.25 * r, -0.05 * r, 0.5 * r]], [r * 0.08, r * 0.15, r * 0.15, r * 0.08], '#1a100e', { n: 6, seg: 5, side: [0, 1, 0] }));
    palpebre(head).add(at(ch, s * x, y, z, -0.12, s * turn, 0));
  }
}

/** collare o bandana al collo */
function accessory(k: Kit, body: THREE.Object3D, acc: string | undefined, x: number, y: number, z: number, r: number, tilt: number) {
  const a = acc ? PET_ACC_BY_ID[acc] : undefined;
  if (!a) return;
  const g = new THREE.Group();
  if (a.kind === 'collare') {
    // collare di cuoio: una fascia vera col bordo, la fibbia e la medaglietta
    g.add(k.loft([{ p: [0, -0.024, 0], w: r * 0.98, l: 0.75 }, { p: [0, 0, 0], w: r * 1.06, l: 1.1 }, { p: [0, 0.024, 0], w: r * 0.98, l: 0.95 }], a.color, { rough: 0.6 }, { seg: 14, a: 0.001, b: 0.001 }));
    if (a.id === 'collare-borchie') for (let i = 0; i < 9; i++) {
      const ang = ((i + 0.5) / 9) * Math.PI * 2;
      g.add(spike(k, [[Math.sin(ang) * r, 0, Math.cos(ang) * r], [Math.sin(ang) * (r + 0.022), 0, Math.cos(ang) * (r + 0.022)], [Math.sin(ang) * (r + 0.045), 0, Math.cos(ang) * (r + 0.045)]], 0.015, '#ecc860', { m: METAL, seg: 5 }));
    }
    g.add(k.loft([{ p: [0, -0.052, r + 0.002], w: 0.034 }, { p: [0, -0.052, r + 0.016], w: 0.03, l: 1.2 }], '#f0cc58', METAL, { seg: 10 }));
  } else {
    // bandana: il giro attorno al collo e il triangolo che ricade sul petto con le pieghe
    g.add(k.loft([{ p: [0, -0.03, 0], w: r * 1.0, l: 0.75 }, { p: [0, 0, 0], w: r * 1.1, l: 1.1 }, { p: [0, 0.03, 0], w: r * 0.98, l: 0.95 }], a.color, undefined, { seg: 14, a: 0.001, b: 0.001 }));
    g.add(k.geo(sheet((u, v) => { const w = r * 0.95 * Math.max(0.03, v); const px = (u - 0.5) * 2 * w; return [px, -r * 1.25 + v * r * 1.25, Math.sqrt(Math.max(0, r * r * 1.25 - px * px)) + (1 - v) * r * 0.12 + Math.cos(u * 12) * 0.006]; }, 5, 5, 0.012, a.color, (u, v) => (v < 0.2 || Math.abs(u - 0.5) > 0.42 ? 0.6 : 0.82 + v * 0.35))));
    for (const [px, py] of [[0, -0.35], [-0.28, -0.12], [0.28, -0.12]] as const) g.add(at(k.sph(r * 0.085, '#fbf0d4', {}, 5), px * r, py * r, r * 1.12));
    for (const q of [-1, 1]) g.add(limb(k, [[0, 0.01, -r * 1.05], [q * r * 0.3, 0.02, -r * 1.35], [q * r * 0.45, -0.05, -r * 1.5]], [0.02, 0.028, 0.008], a.color, { seg: 5, flat: 0.5 }));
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

type Tipo = 'cane' | 'gatto' | 'cinghiale' | 'ratto' | 'ossa' | 'golem' | 'troll' | 'quarzo' | 'drago';

/** profilo del tronco: [z in frazioni della lunghezza, larghezza, altezza, quota] */
const TRONCO: Record<Tipo, readonly (readonly [number, number, number, number])[]> = {
  cane: [[-0.5, 0.45, 0.5, 0.02], [-0.38, 0.86, 0.88, 0], [-0.12, 0.78, 0.8, -0.02], [0.12, 1.0, 1.05, 0], [0.3, 0.96, 1.08, 0.06], [0.44, 0.66, 0.8, 0.22]],
  gatto: [[-0.5, 0.5, 0.55, 0.02], [-0.36, 0.95, 0.98, 0.02], [-0.1, 0.88, 0.88, 0], [0.14, 0.96, 0.98, 0.01], [0.32, 0.86, 0.95, 0.08], [0.43, 0.6, 0.7, 0.2]],
  cinghiale: [[-0.5, 0.55, 0.6, -0.05], [-0.36, 0.92, 0.9, -0.03], [-0.08, 1.02, 1.0, 0], [0.16, 1.06, 1.14, 0.08], [0.34, 0.86, 0.98, 0.12], [0.44, 0.65, 0.75, 0.15]],
  ratto: [[-0.52, 0.5, 0.5, -0.05], [-0.36, 1.15, 1.12, 0], [-0.1, 1.2, 1.15, 0.03], [0.14, 1.02, 1.0, 0.02], [0.32, 0.8, 0.85, 0.06], [0.43, 0.55, 0.62, 0.14]],
  ossa: [[-0.46, 0.4, 0.35, 0.1], [-0.3, 0.62, 0.5, 0.08], [-0.05, 0.55, 0.5, 0.06], [0.2, 0.62, 0.6, 0.08], [0.42, 0.45, 0.5, 0.2]],
  golem: [[-0.46, 0.62, 0.62, -0.05], [-0.34, 0.92, 0.92, 0], [-0.05, 0.98, 1.0, 0.02], [0.2, 1.24, 1.2, 0.1], [0.38, 1.0, 0.95, 0.14], [0.46, 0.6, 0.6, 0.14]],
  troll: [[-0.44, 0.62, 0.62, -0.08], [-0.32, 0.92, 0.9, -0.02], [-0.05, 1.0, 1.04, 0.02], [0.18, 1.24, 1.24, 0.12], [0.36, 1.05, 1.02, 0.18], [0.45, 0.62, 0.65, 0.2]],
  quarzo: [[-0.48, 0.5, 0.5, -0.02], [-0.34, 0.92, 0.85, 0], [-0.05, 1.05, 0.95, 0.02], [0.2, 1.0, 0.92, 0.02], [0.38, 0.72, 0.72, 0.08], [0.46, 0.5, 0.55, 0.12]],
  drago: [[-0.5, 0.5, 0.55, 0], [-0.36, 0.88, 0.9, 0], [-0.1, 0.98, 0.98, 0], [0.14, 1.0, 1.04, 0.02], [0.32, 0.8, 0.9, 0.12], [0.45, 0.56, 0.66, 0.3]],
};

/**
 * Quadrupede: tronco in un volume solo (groppa, vita, petto, collo), zampe con coscia e garretto,
 * testa grande da cucciolo con muso e mandibola, orecchie a conchiglia, coda a segmenti.
 */
function quadruped(k: Kit, s: QuadSpec, tipo: Tipo) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hipY = s.legLen;
  const midY = hipY + s.bh * 0.45;
  const stone = tipo === 'golem' || tipo === 'quarzo';
  const T = TRONCO[tipo];
  const n = stone ? 3.4 : 2.2;
  body.add(k.loft(T.map(([z, w, h, y], i) => ({ p: [0, midY + y * s.bh, z * s.len] as V3, w: w * s.bw * 0.52, d: h * s.bh * 0.54, n, l: [0.84, 0.96, 1, 1.04, 1.07, 1.05][i] })), s.color, undefined, { seg: stone ? 8 : 11 }));
  if (tipo !== 'ossa') {
    // ventre e petto chiari
    body.add(k.loft([{ p: [0, midY - s.bh * 0.32, -s.len * 0.3], w: s.bw * 0.28, d: s.bh * 0.22 }, { p: [0, midY - s.bh * 0.37, 0], w: s.bw * 0.36, d: s.bh * 0.24 }, { p: [0, midY - s.bh * 0.28, s.len * 0.27], w: s.bw * 0.36, d: s.bh * 0.32 }, { p: [0, midY + s.bh * 0.02, s.len * 0.42], w: s.bw * 0.27, d: s.bh * 0.26 }], s.belly, undefined, { seg: 9 }));
    // dorso scuro che si legge dall'alto: largo sulle spalle, a punta verso la coda
    if (!stone) body.add(k.loft([{ p: [0, midY + s.bh * 0.43, -s.len * 0.44], w: s.bw * 0.12, d: s.bh * 0.1 }, { p: [0, midY + s.bh * 0.44, -s.len * 0.2], w: s.bw * 0.24, d: s.bh * 0.13 }, { p: [0, midY + s.bh * 0.5, s.len * 0.12], w: s.bw * 0.3, d: s.bh * 0.15 }, { p: [0, midY + s.bh * 0.6, s.len * 0.34], w: s.bw * 0.2, d: s.bh * 0.12 }], s.dark, undefined, { seg: 8 }));
  }
  // zampe: perno all'anca, coscia piena e garretto, piede chiaro
  const paws: THREE.Object3D[] = [];
  const paw = tipo === 'gatto' ? s.belly : tipo === 'cane' ? s.belly : s.dark;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const back = z < 0;
    const h = hipY + 0.03;
    const w = s.legW * (stone ? 0.74 : 0.6);
    const leg = stone
      ? group(k.loft([{ p: [0, -h * 0.72, 0], w: w * 0.86, n: 3.4, l: 0.8 }, { p: [0, -h * 0.3, 0], w: w * 1.02, n: 3.4 }, { p: [0, h * 0.25, 0], w: w * 1.05, n: 3.4, l: 1.1 }], s.color, undefined, { seg: 8 }), k.loft([{ p: [0, -h + 0.004, 0.012], w: w * 1.22, n: 3.4, l: 0.75 }, { p: [0, -h * 0.66, 0.008], w: w * 1.12, n: 3.4, l: 1.1 }], s.dark, undefined, { seg: 8, a: 0.002 }))
      : zampa(k, h, w, back ? shade(s.color, 0.92) : s.color, paw, back && tipo !== 'troll', { top: tipo === 'ossa' ? 1 : 1.55, foot: 1.15, claw: tipo === 'drago' || tipo === 'troll' ? '#f2ead8' : undefined });
    paws.push(at(leg, x * s.bw * 0.34, h, z * s.len * 0.3));
    body.add(leg);
  }
  // testa: grande, tonda, con le guance; il muso esce da lì senza gradini
  const headY = midY + s.bh * 0.5;
  const head = pivot(0, headY, s.len * 0.44);
  const H = s.head * 0.5 * 1.16;
  const sn = s.snout + s.head * 0.12;
  if (tipo !== 'ossa') {
    const rn = stone ? 3.2 : 2.2;
    head.add(k.loft([{ p: [0, 0.0, -H * 0.95], w: H * 0.6, d: H * 0.6, n: rn, l: 0.92 }, { p: [0, H * 0.08, -H * 0.4], w: H * 1.02, d: H * 0.95, n: rn, l: 1 }, { p: [0, H * 0.08, H * 0.25], w: H * (tipo === 'gatto' ? 1.14 : 1.05), d: H * 0.98, n: rn, l: 1.05 }, { p: [0, 0, H * 0.72], w: H * 0.82, d: H * 0.78, n: rn, l: 1.08 }, { p: [0, -H * 0.1, H * 0.95], w: H * 0.5, d: H * 0.48, n: rn, l: 1.08 }], s.color, undefined, { seg: stone ? 9 : 12 }));
    // muso
    const mw = tipo === 'cinghiale' ? 0.62 : tipo === 'troll' ? 0.72 : tipo === 'gatto' ? 0.5 : tipo === 'golem' ? 0.7 : 0.5;
    head.add(k.loft([{ p: [0, -H * 0.2, H * 0.6], w: H * mw * 1.15, d: H * 0.46, n: rn }, { p: [0, -H * 0.26, H * 0.72 + sn * 0.55], w: H * mw, d: H * 0.36, n: rn, l: 1.05 }, { p: [0, -H * 0.25, H * 0.72 + sn], w: H * mw * (tipo === 'cinghiale' ? 0.92 : 0.62), d: H * (tipo === 'cinghiale' ? 0.34 : 0.24), n: rn, l: 1.1 }], tipo === 'cane' || tipo === 'gatto' || tipo === 'ratto' ? s.belly : s.color, undefined, { seg: 9 }));
    if (tipo !== 'cinghiale' && tipo !== 'golem') head.add(k.loft([{ p: [0, -H * 0.12, H * 0.7 + sn * 0.86], w: H * 0.17, d: H * 0.12 }, { p: [0, -H * 0.1, H * 0.74 + sn * 1.04], w: H * 0.19, d: H * 0.14, l: 1.3 }], tipo === 'ratto' || tipo === 'gatto' ? '#d8707a' : '#241816', { rough: 0.35 }, { seg: 7 }));
    if (tipo === 'cane' || tipo === 'ratto') head.add(k.loft([{ p: [0, H * 0.72, -H * 0.6], w: H * 0.4, d: H * 0.3 }, { p: [0, H * 0.86, H * 0.05], w: H * 0.46, d: H * 0.28 }, { p: [0, H * 0.4, H * 0.85], w: H * 0.16, d: H * 0.16 }], s.dark, undefined, { seg: 7 }));
    eyes(k, head, H * 0.5, H * 0.24, H * (tipo === 'gatto' ? 0.93 : 0.9), H * (tipo === 'cinghiale' ? 0.22 : 0.27), s.eye, '#fff6e0', s.eyeGlow ? { emissive: s.eye, ei: 0.8 } : undefined, 0.45, s.color);
  }
  const jaw = pivot(0, -H * 0.52, H * 0.5, k.loft([{ p: [0, 0, -H * 0.1], w: H * 0.52, d: H * 0.14, l: 0.85 }, { p: [0, 0, sn * 0.7], w: H * 0.4, d: H * 0.13 }, { p: [0, H * 0.02, H * 0.12 + sn * 0.95], w: H * 0.24, d: H * 0.09, l: 1.12 }], tipo === 'ossa' ? s.color : s.belly, undefined, { seg: 8 }), k.loft([{ p: [0, H * 0.12, 0], w: H * 0.34, d: H * 0.04 }, { p: [0, H * 0.12, sn * 0.86], w: H * 0.2, d: H * 0.04 }], '#c8505c', undefined, { seg: 6 }));
  head.add(jaw);
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    let ear: THREE.Object3D;
    if (s.ear === 'tonde') {
      ear = pivot(x * H * 0.72, H * 0.62, -H * 0.2, orecchio(k, H * 0.68, H * 1.15, s.color, '#eeaab4', true));
      ear.rotation.set(-0.1, x * 0.3, -x * 0.5);
    } else if (s.ear === 'piccole') {
      ear = pivot(x * H * 0.66, H * 0.66, -H * 0.2, tipo === 'golem' || tipo === 'quarzo' ? k.loft([{ p: [0, -0.01, 0], w: H * 0.3, d: H * 0.2, n: 3.4 }, { p: [0, H * 0.42, 0], w: H * 0.14, d: H * 0.12, n: 3.4, l: 1.2 }], s.dark, undefined, { seg: 6 }) : orecchio(k, H * 0.36, H * 0.72, s.dark, '#c89080'));
      ear.rotation.set(-0.1, x * 0.35, -x * 0.7);
    } else {
      ear = pivot(x * H * 0.62, H * 0.7, -H * 0.2, orecchio(k, H * (s.ear === 'gatto' ? 0.5 : 0.42), H * (s.ear === 'gatto' ? 1.05 : 1.2), s.ear === 'gatto' ? s.color : s.dark, '#e0958a'));
      ear.rotation.set(-0.08, x * 0.28, -x * (s.ear === 'gatto' ? 0.28 : 0.2));
    }
    ears.push(ear);
    head.add(ear);
  }
  body.add(head);
  // coda: una catena di tronchi che si continuano, ogni segmento figlio del precedente
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  const segL = s.tailLen / Math.max(1, s.tailSegs);
  const fluffy = tipo === 'cane';
  const W = (u: number) => s.tailW * 0.56 * (fluffy ? 0.75 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.75 : 1 - u * 0.62);
  for (let i = 0; i < s.tailSegs; i++) {
    const r0 = W(i / s.tailSegs), r1 = W((i + 1) / s.tailSegs);
    const last = i === s.tailSegs - 1;
    const seg = pivot(0, i === 0 ? midY + s.bh * 0.26 : 0, i === 0 ? -s.len * 0.46 : -segL, k.loft([{ p: [0, 0, r0 * 0.4], w: r0 * 0.92 }, { p: [0, 0, -segL * 0.5], w: (r0 + r1) / 2, l: 1.03 }, { p: [0, 0, -segL], w: Math.max(0.006, last ? r1 * 0.7 : r1) }], last && tipo !== 'ossa' ? s.belly : s.color, undefined, { seg: 7, b: last ? r1 : undefined }));
    seg.rotation.x = i === 0 ? -s.tailUp : -s.tailUp * 0.25;
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  /** punto sulla pelle del tronco: z in frazioni, giro attorno (0 = dorso) */
  const P = profile(T.map(([z, w, h, y]) => ({ y: z * s.len, w: w * s.bw * 0.52, d: h * s.bh * 0.54, n, z: y * s.bh })));
  const skin = (z: number, a: number, lift = 0): V3 => {
    const q = P.at(z * s.len);
    return [Math.sin(a) * (q.w + lift), midY + q.z + Math.cos(a) * (q.d + lift), z * s.len];
  };
  return { root, body, head, jaw, ears, paws, tail, headY, midY, H, sn, skin };
}

/** striscia di mantello che fascia il tronco da un fianco all'altro, più sottile alle punte */
function fascia(k: Kit, q: ReturnType<typeof quadruped>, z: number, w: number, a1: number, c: string, m?: Opts) {
  for (const x of [-1, 1]) q.body.add(limb(k, [0, 0.33, 0.66, 1].map((u) => { const p = q.skin(z - u * 0.05, a1 * u, 0.002); return [p[0] * x, p[1], p[2]] as V3; }), [w, w * 1.15, w * 0.8, w * 0.1], c, { seg: 5, flat: 0.4, side: [0, 0, 1], m }));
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
  const S = s.size;
  // corpo a goccia in un volume solo, dalla coda al collo
  body.add(k.loft([{ p: [0, y - S * 0.08, -S * 0.62], w: S * 0.1, d: S * 0.08, l: 0.85 }, { p: [0, y - S * 0.03, -S * 0.36], w: S * 0.3, d: S * 0.28, l: 0.95 }, { p: [0, y - S * 0.02, -S * 0.02], w: S * 0.42, d: S * 0.44, l: 1.02 }, { p: [0, y + S * 0.06, S * 0.26], w: S * 0.38, d: S * 0.42, l: 1.06 }, { p: [0, y + S * 0.24, S * 0.42], w: S * 0.22, d: S * 0.24, l: 1.06 }], s.color, undefined, { seg: 11 }));
  body.add(k.loft([{ p: [0, y - S * 0.22, -S * 0.22], w: S * 0.2, d: S * 0.18 }, { p: [0, y - S * 0.16, S * 0.12], w: S * 0.32, d: S * 0.3 }, { p: [0, y + S * 0.02, S * 0.4], w: S * 0.25, d: S * 0.24 }], s.belly, undefined, { seg: 10 }));
  // piume del petto a tegola
  tufts(k, body, [[-0.14, -0.02, 0.36], [0.14, -0.02, 0.36], [0, 0.0, 0.42], [-0.08, -0.14, 0.34], [0.08, -0.14, 0.34]].map(([px, py, pz]) => [[px * S, y + py * S, pz * S], [0, -S * 0.12, S * 0.05], S * 0.085] as [V3, V3, number]), mix(s.belly, s.dark, 0.18), s.belly);
  for (const x of [-1, 1]) {
    body.add(limb(k, [[x * S * 0.16, y - S * 0.3, 0.0], [x * S * 0.17, 0.09, 0.0], [x * S * 0.16, 0.025, 0.012]], [S * 0.1, 0.02, 0.013], s.color === '#26262e' ? '#3a3430' : '#c89a50', { n: 4, seg: 6 }));
    for (const t of [-0.6, 0, 0.6]) body.add(limb(k, [[x * S * 0.16, 0.02, 0.01], [x * S * 0.16 + Math.sin(t) * 0.04, 0.012, 0.012 + Math.cos(t) * 0.045], [x * S * 0.16 + Math.sin(t) * 0.055, 0.005, 0.014 + Math.cos(t) * 0.062]], [0.012, 0.01, 0.004], s.color === '#26262e' ? '#3a3430' : '#c89a50', { seg: 5 }));
  }
  const head = pivot(0, y + S * 0.45, S * 0.32);
  const h = s.head * 1.12;
  head.add(k.loft([{ p: [0, -h * 0.75, -h * 0.05], w: h * 0.72, d: h * 0.68, l: 0.9 }, { p: [0, -h * 0.25, 0], w: h * 0.98, d: h * 0.94, l: 1 }, { p: [0, h * 0.3, 0], w: h * 0.98, d: h * 0.95, l: 1.07 }, { p: [0, h * 0.78, -h * 0.05], w: h * 0.6, d: h * 0.6, l: 1.14 }], s.color, undefined, { seg: 11 }));
  // becco: il corvo lungo e robusto, il gufo corto e a uncino
  if (s.tufts) head.add(limb(k, [[0, h * 0.02, h * 0.86], [0, -h * 0.12, h * 1.12], [0, -h * 0.42, h * 1.06]], [h * 0.17, h * 0.14, 0.004], s.beak, { n: 5, seg: 6 }));
  else head.add(limb(k, [[0, -h * 0.02, h * 0.8], [0, -h * 0.02, h * 0.95 + s.beakLen * 0.5], [0, -h * 0.2, h * 0.9 + s.beakLen]], [h * 0.34, h * 0.24, 0.006], s.beak, { n: 5, seg: 7, flat: 1.2, m: { rough: 0.35 } }));
  if (!s.tufts) eyes(k, head, h * 0.62, h * 0.18, h * 0.62, s.eyeR * 1.35, s.eye === '#120c0a' ? '#8a6ad8' : s.eye, '#ffffff', { emissive: s.eye === '#120c0a' ? '#4a2ab0' : s.eye, ei: s.eyeGlow ? 0.9 : 0.35 }, 0.8, s.color);
  const ears: THREE.Object3D[] = [];
  if (s.tufts)
    for (const x of [-1, 1]) {
      const ear = pivot(x * s.head * 0.5, s.head * 0.7, -s.head * 0.1, spike(k, [[0, -0.01, 0], [x * 0.01, s.head * 0.35, -0.005], [x * 0.03, s.head * 0.78, -0.03]], s.head * 0.24, s.dark, { seg: 6 }));
      ear.rotation.z = -x * 0.35;
      ears.push(ear);
      head.add(ear);
    }
  body.add(head);
  const flaps: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const w = pivot(x * S * 0.38, y + S * 0.15, 0);
    // ala: una lamina bombata col bordo a penne; copritrici chiare, remiganti scure
    const L = s.wing * 1.45, N = 12;
    const F = (u: number, v: number): V3 => {
      const chord = S * (0.62 + 0.28 * Math.sin(u * 2.4)) * (u > 0.85 ? 1 - (u - 0.85) * 2.2 : 1);
      const i = Math.round(u * N);
      const pt = v > 0.99 ? (i % 2 ? -0.16 : 0.06) : 0;
      return [x * u * (L + (v > 0.6 ? 0.1 * L * (v - 0.6) : 0)), 0.03 * Math.sin(u * 2.6) - v * v * 0.02, S * 0.27 - v * chord * (1 + pt) + u * S * 0.04];
    };
    w.add(k.geo(sheet(x > 0 ? (u, v) => F(u, 1 - v) : (u, v) => F(1 - u, 1 - v), N, 5, 0.022, s.color, (u, v) => { const c = 1 - v; const uu = x > 0 ? u : 1 - u; return c > 0.7 ? (Math.round(uu * N) % 2 ? s.dark : shade(s.dark, 1.35)) : c > 0.38 ? mix(s.color, s.belly, 0.28) : shade(s.color, 1.12); })));
    // a riposo l'ala sta chiusa lungo il fianco, verso la coda
    w.rotation.z = -x * 0.4;
    w.rotation.y = x * 1.3;
    flaps.push(w);
    body.add(w);
  }
  const fan = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.2; fan.add(k.geo(sheet((u, v) => { const l = v * S * (0.62 - Math.abs(i - 2) * 0.05); const ww = S * 0.075 * (0.7 + v * 0.55) * (v > 0.95 ? 0.6 : 1); return [Math.sin(t) * l + (u - 0.5) * 2 * ww, -Math.abs(i - 2) * 0.005, 0.02 - Math.cos(t) * l]; }, 2, 4, 0.012, i % 2 ? s.dark : shade(s.color, 0.85), (_u, v) => 1.12 - v * 0.3))); }
  const tail = [pivot(0, y - S * 0.05, -S * 0.5, fan)];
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
  ares: { color: '#ff7d12', belly: '#ffe9b8', dark: '#a8340a', eye: '#aef4ff', eyeGlow: true },
  ratto: { color: '#f2c246', belly: '#fff8dc', dark: '#a8680e', eye: '#ff3a5a' },
  ossa: { color: '#f6f0e2', belly: '#d8cdb4', dark: '#4a2a6a', eye: '#d8b8ff' },
  ragnetta: { color: '#d8f4f0', belly: '#ffffff', dark: '#2a8a80', eye: '#7afff0' },
  scorpione: { color: '#1e7a4a', belly: '#6ad89a', dark: '#0e3a22', eye: '#d8ff5a' },
  wyrm: { color: '#d0b8ff', belly: '#ffffff', dark: '#7a5ae0', eye: '#9ff0ff' },
  fungo: { color: '#b0283a', belly: '#fff4dc', dark: '#ffd23f', eye: '#1a1010' },
  golem: { color: '#5e6a6c', belly: '#4a5456', dark: '#2e3638', eye: '#7dffc0' },
  troll: { color: '#2e7a6a', belly: '#7ac0a8', dark: '#1a4a40', eye: '#e8ff7a' },
  quarzo: { color: '#e8d8f0', belly: '#ffffff', dark: '#a07ab8', eye: '#ff7ad8' },
  verme: { color: '#6a35c4', belly: '#ffd98a', dark: '#ffc21f', eye: '#ffe07a' },
  chiavetta: { color: '#cdd4e2', belly: '#eef2fa', dark: '#b8803c', eye: '#5ad8ff', eyeGlow: true },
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
  molla: ['#3ab0d8', '#8fe8ff', '#f0fdff'],
};
/** come si mostra il potere addosso */
const AURA: Record<PetFx, 'fiamma' | 'cristallo' | 'scintilla' | 'bolla'> = {
  morso: 'cristallo', brina: 'cristallo', aurora: 'cristallo', quarzo: 'cristallo', smeraldo: 'cristallo',
  fuoco: 'fiamma', fatuo: 'fiamma', braci: 'fiamma', spettro: 'fiamma', ombra: 'fiamma',
  oro: 'scintilla', piume: 'scintilla', luna: 'scintilla', tela: 'scintilla', molla: 'scintilla',
  veleno: 'bolla', spore: 'bolla', muschio: 'bolla', sabbia: 'bolla',
};

/** fiammella a tre (o due) strati, che guizza: è luce, niente contorno */
function flameOf(k: Kit, pal: [string, string, string], h: number, w: number, layers = 3) {
  const lingua = (hh: number, ww: number, z: number, c: string, ei: number) => k.loft([{ p: [0, 0, z], w: ww * 0.55 }, { p: [0, hh * 0.25, z], w: ww }, { p: [0, hh * 0.6, z - hh * 0.06], w: ww * 0.55 }, { p: [0, hh, z - hh * 0.2], w: 0.002 }], c, { emissive: c, ei }, { seg: 6 });
  const g = group(lingua(h, w, 0, pal[0], 1.4), lingua(h * 0.72, w * 0.66, w * 0.45, pal[1], 1.7));
  if (layers > 2) g.add(lingua(h * 0.44, w * 0.36, w * 0.8, pal[2], 1.8));
  return g;
}

/** gemma a punta (ottaedro allungato): brina, quarzo, smeraldo */
function crystalOf(k: Kit, pal: [string, string, string], h: number, w: number) {
  return group(k.loft([{ p: [0, 0, 0], w: w * 0.55, l: 0.8 }, { p: [0, h * 0.55, 0], w, l: 1.05 }, { p: [0, h, 0], w: 0.002, l: 1.35 }], pal[1], { emissive: pal[0], ei: 0.8, rough: 0.25 }, { seg: 6 }), k.loft([{ p: [0, h * 0.1, w * 0.55], w: w * 0.2 }, { p: [0, h * 0.5, w * 0.72], w: w * 0.3 }, { p: [0, h * 0.8, w * 0.4], w: 0.002 }], pal[2], { emissive: pal[2], ei: 1.2 }, { seg: 5 }));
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
    tip: q.tail.length ? [q.tail[q.tail.length - 1], 0, 0.01, spec.tailSegs ? -spec.tailLen / spec.tailSegs : 0] : undefined,
    orbit: [q.body, q.midY + spec.bh * 0.2, Math.max(0.3, spec.len * 0.7)],
  });
  if (sp === 'lupo' || sp === 'gatto' || sp === 'cinghiale' || sp === 'ares' || sp === 'ratto' || sp === 'ossa' || sp === 'golem' || sp === 'troll' || sp === 'quarzo' || sp === 'chiavetta') {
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
                : sp === 'chiavetta'
                ? { color: '#d8845a', belly: '#f0b88a', dark: '#7a4028', len: 0.44, bw: 0.24, bh: 0.22, legLen: 0.17, legW: 0.075, head: 0.19, snout: 0.05, ear: 'piccole', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#8fe8ff', eyeGlow: true }
                : sp === 'troll'
                  ? { color: '#4a8aa0', belly: '#8ac0c8', dark: '#2a5a6a', len: 0.46, bw: 0.26, bh: 0.24, legLen: 0.18, legW: 0.085, head: 0.2, snout: 0.08, ear: 'punta', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#ffd23f' }
                  : sp === 'quarzo'
                    ? { color: '#9a8a9a', belly: '#c8b8c8', dark: '#6a5a6a', len: 0.46, bw: 0.24, bh: 0.18, legLen: 0.13, legW: 0.07, head: 0.16, snout: 0.08, ear: 'piccole', tailSegs: 0, tailLen: 0.1, tailW: 0.05, tailUp: 0, eye: '#ff7ad8', eyeGlow: true }
                    : { color: '#6e4c34', belly: '#9a7a5c', dark: '#3a2618', len: 0.5, bw: 0.28, bh: 0.26, legLen: 0.15, legW: 0.075, head: 0.22, snout: 0.12, ear: 'piccole', tailSegs: 2, tailLen: 0.12, tailW: 0.035, tailUp: 0.2, eye: '#b8743a' },
    );
    const TIPI: Partial<Record<PetSpecies, Tipo>> = { ares: 'gatto', gatto: 'gatto', cinghiale: 'cinghiale', ratto: 'ratto', ossa: 'ossa', golem: 'golem', troll: 'troll', quarzo: 'quarzo', chiavetta: 'golem' };
    const q = quadruped(k, spec, TIPI[sp] ?? 'cane');
    const H = q.H;
    /** baffi: due per lato, sottili, che partono dal muso */
    const baffi = (c: string) => {
      for (const x of [-1, 1]) for (const [dy, r] of [[-0.18, 0.12], [-0.32, -0.12]] as const) q.head.add(at(k.box(H * 0.85, 0.005, 0.005, c), x * H * 0.72, H * dy, H * 0.86, 0, x * 0.3, x * r));
    };
    let tops: THREE.Object3D[] = q.ears;
    let topY = 0.1;
    if (sp === 'gatto' || sp === 'ares') {
      // soriano: strisce che fasciano la schiena e la coda, la M in fronte, baffi e nasino rosa.
      // Aresino è arancione acceso (il padre è rosso zenzero) e il suo fuoco è una fiamma fatua azzurra
      // Aresino evoluto: le strisce diventano vene di fuoco azzurro
      const acceso = sp === 'ares' && evo;
      const riga = acceso ? '#7ad8ff' : spec.dark, rm = acceso ? { emissive: '#2a9aff', ei: 1.1 } : undefined;
      for (const z of [-0.32, -0.16, 0.0, 0.16]) fascia(k, q, z, spec.legW * (acceso ? 0.3 : 0.24), 1.75, riga, rm);
      for (const x of [-1, 0, 1]) q.head.add(limb(k, [[x * H * 0.16, H * 0.98, H * 0.05], [x * H * 0.22, H * 0.8, H * 0.55], [x * H * 0.18, H * 0.52, H * 0.86]], [H * 0.09, H * 0.1, 0.003], riga, { seg: 5, flat: 0.5, m: rm }));
      for (const x of [-1, 1]) for (const dy of [0.0, -0.25]) q.head.add(limb(k, [[x * H * 1.12, H * dy, H * 0.1], [x * H * 1.0, H * (dy - 0.06), H * 0.5], [x * H * 0.8, H * (dy - 0.05), H * 0.72]], [0.004, H * 0.07, 0.003], riga, { seg: 5, m: rm }));
      q.tail.forEach((t, i) => { if (i < q.tail.length - 1) { const r = spec.tailW * 0.56 * (1 - ((i + 0.55) / spec.tailSegs) * 0.62) + 0.003; t.add(k.loft([{ p: [0, 0, -spec.tailLen / spec.tailSegs * 0.35], w: r }, { p: [0, 0, -spec.tailLen / spec.tailSegs * 0.72], w: r }], riga, rm, { seg: 7, a: 0.001, b: 0.001 })); } });
      baffi('#fff6e8');
    }
    if (sp === 'ares') {
      const BLU: [string, string, string] = ['#1e7bff', '#6ad0ff', '#f0fcff'];
      const blue = (h: number, w: number, n = 3) => flameOf(k, BLU, h, w, n);
      const lit = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, rz = 0) => {
        const g = pivot(x, y, z, o);
        g.rotation.set(rx, 0, rz);
        flames.push(g);
        return g;
      };
      for (const e of q.ears) e.add(lit(blue(0.085, 0.026), 0, H * 0.92, -0.004));
      q.tail[q.tail.length - 1].add(lit(evo ? blue(0.3, 0.09) : blue(0.21, 0.06), 0, 0.0, -0.085, -0.5));
      if (evo) {
        // evoluto: criniera da leone tutta di fuoco azzurro attorno al muso, cresta alta sul dorso,
        // zampe che bruciano fino al ginocchio e lingue di fuoco lungo la coda
        const criniera = pivot(0, H * 0.05, -H * 0.35);
        for (let i = 0; i < 11; i++) {
          const t = -2.3 + (i / 10) * 4.6;
          const g = blue(H * (1.15 - Math.abs(t) * 0.12 + (i % 2) * 0.22), H * 0.3);
          at(g, Math.sin(t) * H * 0.88, Math.cos(t) * H * 0.82, (i % 2) * -H * 0.2);
          g.rotation.set(-0.55, 0, -t, 'ZXY');
          criniera.add(g);
        }
        flames.push(criniera);
        q.head.add(criniera);
        for (const [i, paw] of q.paws.entries()) {
          const L = spec.legLen + 0.03;
          paw.add(k.loft([{ p: [0, -L + 0.03, 0.006], w: spec.legW * 0.78, l: 1.1 }, { p: [0, -L * 0.62, i > 1 ? -0.02 : 0.002], w: spec.legW * 0.66, c: '#4ab4ff' }, { p: [0, -L * 0.42, i > 1 ? -0.008 : 0], w: spec.legW * 0.6, c: '#2a78e0', l: 0.9 }], '#c8f4ff', { emissive: '#2a9aff', ei: 0.75 }, { seg: 8, a: 0.001, b: 0.001 }));
          const s1 = paw.position.x < 0 ? -1 : 1;
          paw.add(lit(blue(0.095, 0.026, 2), s1 * spec.legW * 0.55, -L * 0.62, -0.02, -0.5, -s1 * 0.45));
        }
        for (const [i, t] of q.tail.entries()) if (i > 0 && i < q.tail.length - 1) t.add(lit(blue(0.07 + i * 0.015, 0.022, 2), 0, spec.tailW * 0.3, -0.05, -0.5));
      }
      // criniera di fiammelle sul dorso: dall'alto è la prima cosa che si vede
      if (evo) {
        // la cresta dell'evoluto guizza tutta insieme: un gruppo solo, pochi disegni
        const cresta = pivot(0, q.skin(0, 0, -0.012)[1], 0);
        for (const [z, h] of [[0.2, 0.17], [0.05, 0.19], [-0.1, 0.17], [-0.25, 0.14], [-0.38, 0.1]] as const) { const p = q.skin(z, 0, -0.012); cresta.add(at(blue(h, h * 0.28), 0, p[1] - cresta.position.y, p[2], -0.35)); }
        flames.push(cresta);
        q.body.add(cresta);
      } else for (const [z, h] of [[0.26, 0.09], [0.08, 0.1], [-0.12, 0.085]] as const) { const p = q.skin(z, 0, -0.008); q.body.add(lit(blue(h, h * 0.28), p[0], p[1], p[2], -0.35)); }
      // zampette che lasciano un velo azzurro
      for (const paw of q.paws) paw.add(k.loft([{ p: [0, -spec.legLen - 0.026, 0.012], w: spec.legW * 0.8 }, { p: [0, -spec.legLen - 0.014, 0.012], w: spec.legW * 0.72 }], '#6ad0ff', { emissive: '#4ac0ff', ei: 1.1 }, { seg: 9, a: 0.001, b: 0.001 }));
      const orbit = pivot(0, q.midY + spec.bh * 0.2, 0);
      orbit.userData.orbit = true;
      for (let i = 0; i < 3; i++) {
        const a3 = (i / 3) * Math.PI * 2;
        orbit.add(at(blue(0.08 - i * 0.01, 0.022), Math.cos(a3) * 0.3, 0.03 + i * 0.05, Math.sin(a3) * 0.3));
      }
      q.body.add(orbit);
      flames.push(orbit);
      // evoluto: le orecchie, il dorso e la coda ce l'hanno già
      tops = [];
    } else if (sp === 'gatto') {
      topY = H * 0.95;
    } else if (sp === 'cinghiale') {
      // grugno tondo, zannette e cresta di setole; il manto ha le strisce chiare dei cinghialetti
      const nz = H * 0.72 + q.sn;
      q.head.add(k.loft([{ p: [0, -H * 0.25, nz - 0.01], w: H * 0.6, d: H * 0.38 }, { p: [0, -H * 0.25, nz + 0.018], w: H * 0.56, d: H * 0.35, l: 1.15 }], '#e8a494', undefined, { seg: 9 }));
      for (const x of [-1, 1]) {
        q.head.add(at(k.sph(H * 0.11, '#6a2c28', {}, 6), x * H * 0.23, -H * 0.25, nz + 0.022));
        q.head.add(spike(k, [[x * H * 0.5, -H * 0.45, nz * 0.7], [x * H * 0.78, -H * 0.3, nz * 0.82], [x * H * 0.75, H * 0.12, nz * 0.8]], H * 0.15, '#fbf4e0', { seg: 6 }));
        for (const [a0, w] of [[0.55, 0.012], [1.05, 0.011]] as const) q.body.add(limb(k, [-0.36, -0.12, 0.12, 0.3].map((z) => { const p = q.skin(z, a0, 0.002); return [p[0] * x, p[1], p[2]] as V3; }), [0.003, w, w, 0.003], mix(spec.belly, '#f0d8a8', 0.45), { n: 6, seg: 5, flat: 0.5 }));
      }
      tufts(k, q.body, [0.36, 0.24, 0.12, 0, -0.12, -0.26].map((z, i) => { const p = q.skin(z, 0, -0.006); return [[0, p[1] + spec.bh * 0.06, p[2]], [0, 0.085 - i * 0.007, -0.045], 0.032] as [V3, V3, number]; }), spec.dark, shade(spec.color, 1.2));
      topY = H * 0.6;
    } else if (sp === 'ratto') {
      // coroncina storta d'oro con le punte e una gemma, baffi lunghi, denti davanti
      const gold = evo ? '#ffe070' : '#ecb93c';
      const crown = pivot(0.01, H * 0.86, -H * 0.1);
      crown.add(k.geo(sheet((u, v) => { const t = -u * Math.PI * 2; const pk = Math.pow(Math.abs(Math.cos(u * 5 * Math.PI)), 1.5); const r = 0.05 + v * 0.012; return [Math.sin(t) * r, v * (0.03 + pk * 0.045), Math.cos(t) * r]; }, 20, 2, 0.009, gold, (_u, v) => 0.8 + v * 0.45), { ...METAL, emissive: '#c98a1a', ei: 0.4 }));
      crown.add(at(k.sph(0.016, '#ff3a5a', { emissive: '#ff3a5a', ei: 0.7 }, 6), 0, 0.02, 0.055));
      crown.rotation.z = 0.25;
      if (evo) {
        // evoluto: tutto d'oro, corona grande e diritta, mantello rosso d'ermellino e fascette sulla coda
        crown.scale.setScalar(1.55);
        crown.rotation.z = 0.08;
        crown.position.y = H * 0.8;
        q.body.add(k.geo(sheet((u, v) => { const z = 0.3 - (1 - v) * 0.82; const a = (u - 0.5) * 3.0 * (0.85 + (1 - v) * 0.12); const p = q.skin(Math.max(-0.5, z), a, 0.014 + (1 - v) * 0.02 + Math.abs(Math.sin(u * Math.PI * 4)) * 0.006); return [p[0], p[1], p[2] - Math.max(0, -0.5 - z) * spec.len]; }, 12, 7, 0.01, '#b0203a', (u, v) => (v < 0.16 || v > 0.85 || u < 0.09 || u > 0.91 ? '#fff6e4' : 0.8 + Math.abs(Math.sin(u * Math.PI * 4)) * 0.4))));
        const p0 = q.skin(0.36, Math.PI, 0.012);
        q.body.add(at(k.sph(0.026, '#ff3a5a', { emissive: '#ff3a5a', ei: 0.8 }, 7), p0[0], p0[1] + 0.012, p0[2]));
        for (const [i, t] of q.tail.entries()) t.add(k.loft([{ p: [0, 0, -0.035], w: spec.tailW * 0.56 * (1 - (i / 5) * 0.55) + 0.008 }, { p: [0, 0, -0.06], w: spec.tailW * 0.56 * (1 - (i / 5) * 0.55) + 0.007, l: 1.2 }], '#fff0b0', { ...METAL, emissive: '#c9902a', ei: 0.5 }, { seg: 7, a: 0.001, b: 0.001 }));
      }
      q.head.add(crown);
      baffi('#fff6e8');
      for (const x of [-1, 1]) q.head.add(k.loft([{ p: [x * H * 0.09, -H * 0.42, H * 0.6 + q.sn], w: H * 0.085, d: H * 0.05 }, { p: [x * H * 0.09, -H * 0.68, H * 0.58 + q.sn], w: H * 0.075, d: H * 0.04, l: 1.1 }], '#fffbe8', undefined, { seg: 6 }));
      tops = [crown];
      topY = 0.07;
    } else if (sp === 'ossa') {
      // cagnolino di ossa: colonna a vertebre, costole ad arco, teschio col muso lungo e orecchie d'osso;
      // fra le costole arde un fuoco viola al posto del cuore
      const c = spec.color;
      q.body.add(k.loft(Array.from({ length: 13 }, (_, i) => ({ p: [0, q.midY + spec.bh * (0.42 + (i / 12) * 0.16), (-0.46 + (i / 12) * 0.92) * spec.len] as V3, w: i % 2 ? 0.026 : 0.014, l: i % 2 ? 1.1 : 0.7 })), c, undefined, { seg: 6 }));
      for (let i = 0; i < 5; i++) { const z = (0.32 - i * 0.12) * spec.len; const w = spec.bw * [0.42, 0.52, 0.54, 0.48, 0.4][i]; for (const x of [-1, 1]) q.body.add(limb(k, [[0, q.midY + spec.bh * 0.46, z], [x * w * 0.85, q.midY + spec.bh * 0.34, z], [x * w, q.midY, z + 0.01], [x * w * 0.6, q.midY - spec.bh * 0.36, z + 0.02], [x * 0.012, q.midY - spec.bh * 0.44, z + 0.025]], [0.013, 0.016, 0.016, 0.011], i % 2 ? c : mix(c, '#ffffff', 0.25), { n: 6, seg: 5, side: [0, 0, 1] })); }
      q.head.add(k.loft([{ p: [0, 0, -H * 0.85], w: H * 0.5, d: H * 0.5, l: 0.9 }, { p: [0, H * 0.12, -H * 0.3], w: H * 0.98, d: H * 0.9 }, { p: [0, H * 0.08, H * 0.35], w: H * 0.9, d: H * 0.8, l: 1.06 }, { p: [0, -H * 0.16, H * 0.8], w: H * 0.48, d: H * 0.44, l: 1.06 }, { p: [0, -H * 0.24, H * 0.72 + q.sn], w: H * 0.36, d: H * 0.28, l: 1.1 }], c, undefined, { seg: 10 }));
      for (const x of [-1, 1]) {
        q.head.add(k.loft([{ p: [x * H * 0.45, H * 0.18, H * 0.5], w: H * 0.32 }, { p: [x * H * 0.5, H * 0.2, H * 0.74], w: H * 0.27 }], '#22142a', undefined, { seg: 8, side: [1, 0, 0] }), k.loft([{ p: [x * H * 0.5, H * 0.18, H * 0.7], w: H * 0.14 }, { p: [x * H * 0.52, H * 0.18, H * 0.8], w: H * 0.11 }], spec.eye, { emissive: spec.eye, ei: 1.4 }, { seg: 7, side: [1, 0, 0] }));
        for (const dz of [0.35, 0.62, 0.86]) q.head.add(spike(k, [[x * H * 0.3, -H * 0.42, H * 0.6 + q.sn * dz], [x * H * 0.3, -H * 0.52, H * 0.6 + q.sn * dz], [x * H * 0.29, -H * 0.64, H * 0.6 + q.sn * dz]], H * 0.08, '#fffaf0', { seg: 4 }));
      }
      q.head.add(k.loft([{ p: [0, -H * 0.16, H * 0.7 + q.sn], w: H * 0.14 }, { p: [0, -H * 0.17, H * 0.78 + q.sn], w: H * 0.12 }], '#22142a', undefined, { seg: 6 }));
      const heart = pivot(0, q.midY - spec.bh * 0.3, spec.len * 0.14, flameOf(k, FX_PAL.spettro, 0.16, 0.055, 3));
      flames.push(heart);
      q.body.add(heart);
      const tipF = pivot(0, 0.0, -spec.tailLen / spec.tailSegs, flameOf(k, FX_PAL.spettro, 0.13, 0.036, 3));
      tipF.rotation.x = -0.5;
      flames.push(tipF);
      q.tail[q.tail.length - 1].add(tipF);
    } else if (sp === 'golem') {
      // cucciolo di pietra: spallone di roccia, muschio e una cresta di smeraldi che brilla
      const g1 = evo ? '#7dffc0' : '#3ae89a', gm = { emissive: '#1aa86a', ei: 0.75, rough: 0.25 };
      for (const [z, a, r, l] of [[0.24, 0.9, 0.085, 1.12], [0.24, -0.9, 0.08, 1.05], [-0.2, 0.8, 0.07, 0.95], [-0.22, -0.75, 0.075, 1.1], [0.02, 1.15, 0.06, 1]] as const) { const p = q.skin(z, a, -0.02); q.body.add(k.loft([{ p: [p[0], p[1] - r * 0.55, p[2]], w: r * 0.8, n: 3, l: 0.7 * l }, { p: [p[0], p[1], p[2]], w: r, n: 3, l }, { p: [p[0], p[1] + r * 0.55, p[2]], w: r * 0.6, n: 3, l: 1.2 * l }], shade(spec.color, 1.08), undefined, { seg: 6, spin: z * 9 })); }
      for (const [x, z, h, w] of [[0, 0.24, 0.13, 0.038], [-0.05, 0.08, 0.17, 0.045], [0.055, 0.0, 0.19, 0.046], [-0.01, -0.13, 0.16, 0.042], [0.03, -0.3, 0.11, 0.034]] as const) { const p = q.skin(z, 0, -0.02); q.body.add(k.loft([{ p: [x, p[1], p[2]], w: w * 0.7, l: 0.8 }, { p: [x * 1.5, p[1] + h * 0.6, p[2] - 0.01], w, l: 1.05 }, { p: [x * 1.8, p[1] + h, p[2] - 0.02], w: 0.002, l: 1.4 }], g1, gm, { seg: 6 })); }
      const cz = q.skin(0.44, 0)[2];
      q.body.add(k.loft([{ p: [0, q.midY - spec.bh * 0.05, cz + 0.0], w: 0.045 }, { p: [0, q.midY - spec.bh * 0.05, cz + 0.035], w: 0.036 }], '#4dffa0', { emissive: '#2ae88a', ei: 1.5 }, { seg: 7 }));
      q.head.add(limb(k, [[-H * 0.95, H * 0.5, H * 0.5], [0, H * 0.56, H * 0.98], [H * 0.95, H * 0.5, H * 0.5]], [H * 0.16, H * 0.24, H * 0.16], spec.dark, { n: 4, seg: 6, side: [0, 1, 0] }));
      tops = [];
    } else if (sp === 'chiavetta') {
      // cucciolo a molla: lamiera di rame ribattuta, la lanterna nel petto e la chiave grande sulla schiena
      const met = { metal: 0.55, rough: 0.42 }, chiave = evo ? '#ffe08a' : '#e8b860';
      for (const z of [-0.26, 0.02, 0.28]) fascia(k, q, z, 0.034, 1.45, chiave);
      for (const z of [-0.26, 0.02, 0.28]) for (const a of [-1.1, -0.4, 0.4, 1.1]) { const p = q.skin(z, a, 0.016); q.body.add(at(k.sph(0.014, spec.dark, met, 5), p[0], p[1], p[2])); }
      const cz = q.skin(0.44, 0)[2] + 0.02, cy = q.midY - spec.bh * 0.22;
      q.body.add(k.loft([{ p: [0, cy, cz - 0.01], w: 0.062, l: 0.8 }, { p: [0, cy, cz + 0.026], w: 0.056, l: 1.1 }], chiave, met, { seg: 9, b: -0.006 }), k.loft([{ p: [0, cy, cz + 0.004], w: 0.042 }, { p: [0, cy, cz + 0.034], w: 0.032 }], '#8fe8ff', { emissive: '#4ac8ff', ei: 1.5 }, { seg: 8 }));
      // la chiave: canna, anello a trifoglio e due denti
      const y0 = q.skin(-0.08, 0)[1], key = new THREE.Group();
      key.add(limb(k, [[0, -0.02, 0], [0, 0.07, 0], [0, 0.13, 0]], [0.018, 0.015, 0.016], chiave, { seg: 7, m: met }));
      for (const [kx, ky] of [[-0.062, 0.165], [0.062, 0.165], [0, 0.235]]) key.add(at(k.mesh(new THREE.TorusGeometry(0.04, 0.0145, 5, 10), chiave, met), kx, ky, 0));
      key.add(at(k.sph(0.024, spec.dark, met, 6), 0, 0.165, 0));
      at(key, 0, y0, -spec.len * 0.08, 0.08, 0.5, 0);
      q.body.add(key);
      q.tail.push(key);
      // molle attorno alle zampe e visiera a feritoia
      for (const p of q.paws) for (const y of [0.35, 0.52]) p.add(at(k.mesh(new THREE.TorusGeometry(spec.legW * 0.46, 0.0095, 4, 9), chiave, met), 0, -spec.legLen * y, 0, Math.PI / 2 + 0.16, 0, 0));
      q.head.add(limb(k, [[-H * 0.98, H * 0.5, H * 0.42], [0, H * 0.6, H * 0.98], [H * 0.98, H * 0.5, H * 0.42]], [H * 0.13, H * 0.19, H * 0.13], chiave, { n: 4, seg: 6, side: [0, 1, 0], m: met }));
      for (const y of [-0.28, -0.42]) q.head.add(k.geo(ribbon([[-H * 0.36, H * y], [0, H * y], [H * 0.36, H * y]], H * 0.055, () => H * 0.72 + q.sn, 0.004, '#3a1c12', 0.6, 0.6)));
      tops = [];
    } else if (sp === 'troll') {
      // trollino: spalle da gorilla, nasone, zannette storte, muschio e funghetti sulla gobba, clava in mano
      const moss = evo ? '#7ae04a' : '#6cb43c';
      for (const x of [-1, 1]) q.head.add(spike(k, [[x * H * 0.4, -H * 0.55, H * 0.8 + q.sn * 0.5], [x * H * 0.52, -H * 0.3, H * 0.92 + q.sn * 0.55], [x * H * 0.48, H * 0.02, H * 0.86 + q.sn * 0.5]], H * 0.15, '#fbf4e0', { seg: 6 }));
      q.head.add(k.loft([{ p: [0, H * 0.12, H * 0.92], w: H * 0.16 }, { p: [0, -H * 0.08, H * 1.0 + q.sn * 0.75], w: H * 0.32, d: H * 0.26, l: 1.12 }], mix(spec.color, '#e09a7a', 0.25), undefined, { seg: 8 }));
      q.head.add(limb(k, [[-H * 0.85, H * 0.56, H * 0.5], [0, H * 0.6, H * 0.94], [H * 0.85, H * 0.56, H * 0.5]], [H * 0.12, H * 0.18, H * 0.12], spec.dark, { n: 4, seg: 6, side: [0, 1, 0] }));
      for (const [z, a, r] of [[0.26, 0, 0.075], [0.1, 0.55, 0.066], [0.08, -0.6, 0.07], [-0.12, 0.05, 0.072], [-0.28, -0.3, 0.05]] as const) { const p = q.skin(z, a, -0.012); q.body.add(k.loft([{ p: [p[0], p[1] - r * 0.4, p[2]], w: r * 0.9, l: 0.72 }, { p: [p[0], p[1] + r * 0.05, p[2]], w: r }, { p: [p[0], p[1] + r * 0.45, p[2]], w: r * 0.6, l: 1.25 }], moss, undefined, { seg: 8 })); }
      for (const [x, z, h] of [[0.04, 0.16, 0.08], [-0.05, -0.05, 0.06]] as const) { const y0 = q.skin(z, 0)[1] + 0.02; q.body.add(k.loft([{ p: [x, y0, z * spec.len], w: 0.012 }, { p: [x, y0 + h * 0.65, z * spec.len], w: 0.01 }], '#f4ead0', undefined, { seg: 6 }), k.loft([{ p: [x, y0 + h * 0.5, z * spec.len], w: 0.036, l: 0.8 }, { p: [x, y0 + h * 0.8, z * spec.len], w: 0.03 }, { p: [x, y0 + h * 1.05, z * spec.len], w: 0.01, l: 1.2 }], '#e0503a', undefined, { seg: 8 })); }
      // la clava, stretta nella zampa destra davanti: il manico parte dalla zampa e la testa sporge in avanti
      const club = group(limb(k, [[0, -0.02, 0], [0, 0.12, 0], [0.005, 0.26, 0], [0, 0.35, 0]], [0.021, 0.024, 0.07, 0.05], '#8a5a34', { n: 5, seg: 7, l: [0.8, 1, 1.15] }));
      for (let i = 0; i < 5; i++) { const t = i * 1.9; club.add(spike(k, [[Math.cos(t) * 0.05, 0.25 + (i % 2) * 0.04, Math.sin(t) * 0.05], [Math.cos(t) * 0.075, 0.25 + (i % 2) * 0.04, Math.sin(t) * 0.075], [Math.cos(t) * 0.1, 0.25 + (i % 2) * 0.04, Math.sin(t) * 0.1]], 0.015, '#f0e8d4', { seg: 4 })); }
      club.rotation.x = 1.15;
      q.paws[1].add(at(club, 0.05, -spec.legLen * 0.85, 0.02));
      topY = H * 1.0;
    } else if (sp === 'quarzo') {
      // geode che cammina: guscio di pietra spaccato, e dentro un grappolo di quarzo rosa acceso
      const pink = evo ? '#ffd0f0' : '#ff9ad8';
      q.body.add(k.loft([-0.36, -0.18, 0.02, 0.2, 0.34].map((z, i) => { const p = q.skin(z, 0, 0.004); return { p: [0, p[1] - 0.012, p[2]] as V3, w: spec.bw * [0.12, 0.24, 0.27, 0.24, 0.12][i], d: 0.024 }; }), shade(pink, 0.72), { emissive: '#c03a90', ei: 0.25 }, { seg: 7 }));
      for (const x of [-1, 1]) q.body.add(k.geo(sheet((u, v) => { const uu = x > 0 ? 1 - u : u; const z = -0.42 + uu * 0.8; const a = 0.42 + (1 - v) * 1.05 + Math.sin(uu * 15) * 0.05; const p = q.skin(z, a, 0.022 + 0.02 * v); return [p[0] * x, p[1], p[2]]; }, 7, 3, 0.026, spec.dark, (u, v) => (v > 0.9 ? pink : 0.75 + v * 0.4 + (Math.round(u * 7) % 2 ? 0.08 : 0)))));
      for (const [x, z, h, w] of [[0, 0.02, 0.24, 0.05], [-0.055, 0.14, 0.17, 0.04], [0.06, 0.1, 0.18, 0.04], [-0.06, -0.12, 0.18, 0.042], [0.055, -0.14, 0.16, 0.038], [0, 0.27, 0.13, 0.034], [0, -0.28, 0.13, 0.034]] as const) { const p = q.skin(z, 0, -0.02); q.body.add(k.loft([{ p: [x * 0.6, p[1], p[2]], w: w * 0.72, l: 0.82 }, { p: [x * 1.2, p[1] + h * 0.6, p[2] + z * 0.05], w, l: 1.05 }, { p: [x * 1.55, p[1] + h, p[2] + z * 0.1], w: 0.002, l: 1.4 }], h > 0.17 ? pink : mix(pink, '#ffffff', 0.4), { emissive: '#ff5ac0', ei: 0.5, rough: 0.25 }, { seg: 6 })); }
      tops = [];
    } else {
      // lupetto: gorgiera di pelo folto e ciuffo in fronte
      const pc = evo ? '#eaf4ff' : '#c4ccd6';
      const list: [V3, V3, number][] = [];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2 + j * 0.35; const z = 0.4 - j * 0.12; const p = q.skin(z, t, -0.008); list.push([[p[0], p[1], p[2]], [Math.sin(t) * 0.05, Math.cos(t) * 0.035 - 0.012, -0.075], 0.05]); }
      tufts(k, q.body, list.slice(0, 9), pc, spec.color);
      tufts(k, q.body, list.slice(9), spec.color, spec.dark);
      for (const x of [-1, 1]) tufts(k, q.head, [[[x * H * 0.92, -H * 0.2, H * 0.05], [x * H * 0.35, -H * 0.4, -H * 0.35], H * 0.36]], spec.belly);
      tufts(k, q.body, [0.2, 0.04, -0.12, -0.28].map((z) => { const p = q.skin(z, 0, 0.0); return [[0, p[1] + 0.012, p[2]], [0, 0.035, -0.07], 0.034] as [V3, V3, number]; }), spec.dark);
      topY = H * 1.1;
    }
    {
      const c = TRONCO[TIPI[sp] ?? 'cane'][4];
      accessory(k, q.body, acc, 0, q.midY + spec.bh * (c[3] + 0.12), spec.len * 0.38, Math.max(c[1] * spec.bw, c[2] * spec.bh) * 0.5 + 0.012, 0.75);
    }
    anchors = quadAnchors(q, spec, tops, topY);
    if (!q.tail.length) anchors.tip = [q.body, 0, q.midY + spec.bh * 0.5, -spec.len * 0.4];
    // la coda di Aresino brucia già (e da evoluto anche la cresta): niente seconda fiamma
    if (sp === 'ares') (delete anchors.tip, (anchors.back = []));
    rig = base({ root: q.root, body: q.body, head: q.head, jaw: q.jaw, extraLegs: q.paws, sway: q.ears, wag: q.tail, height: q.headY + 0.15, paws: q.paws, ears: q.ears, tail: q.tail, flaps: [], fly: false, air: 0, stride: spec.legLen * 2.6, legLen: spec.legLen, style: 'morso', form: 'quad' }, 'quadrupede');
  } else if (sp === 'corvo' || sp === 'gufo') {
    const spec: BirdSpec = skin(
      sp === 'corvo'
        ? { color: '#26262e', belly: '#34343e', dark: '#16161c', size: 0.3, head: 0.1, beak: '#2a2a2a', beakLen: 0.11, wing: 0.26, eye: '#120c0a', eyeR: 0.022 }
        : { color: '#9a7448', belly: '#e0cca0', dark: '#5a4028', size: 0.36, head: 0.15, beak: '#3a3020', beakLen: 0.05, wing: 0.28, eye: '#ffb81c', eyeR: 0.042, tufts: true },
    );
    const b = bird(k, spec);
    if (sp === 'gufo') {
      // dischi facciali a cuore con gli occhioni, e barre sul petto
      const h = spec.head * 1.12;
      for (const x of [-1, 1]) b.head.add(at(k.loft([{ p: [0, 0, -0.02], w: h * 0.6, l: 0.7 }, { p: [0, 0, 0.004], w: h * 0.58, l: 1 }, { p: [0, 0, 0.012], w: h * 0.42, l: 1.12 }], evo ? '#ffffff' : '#f0e2bc', undefined, { seg: 12, side: [1, 0, 0], b: -0.008 }), x * h * 0.46, h * 0.1, h * 0.8, 0, x * 0.42, 0));
      eyes(k, b.head, h * 0.46, h * 0.1, h * 0.86, h * 0.33, spec.eye, '#ffffff', { emissive: spec.eye, ei: spec.eyeGlow ? 0.9 : 0.35 }, 0.42, spec.color);
      b.head.add(limb(k, [[-h * 0.85, h * 0.72, h * 0.45], [0, h * 0.3, h * 0.98], [h * 0.85, h * 0.72, h * 0.45]], [0.006, h * 0.13, 0.006], spec.dark, { n: 6, seg: 5, side: [0, 1, 0] }));
      tufts(k, b.body, ([[-0.18, 0.1, 0.4], [0, 0.12, 0.46], [0.18, 0.1, 0.4], [-0.1, -0.08, 0.4], [0.1, -0.08, 0.4]] as const).map(([px, py, pz]) => [[px * spec.size, b.y + py * spec.size, pz * spec.size], [0, -0.035, 0.012], 0.022] as [V3, V3, number]), evo ? '#8a9ad0' : '#8a6440');
    }
    if (evo)
      // piume luminose in punta alle ali e una cresta sul capo
      for (const w of b.flaps) {
        const side = w.position.x < 0 ? -1 : 1;
        for (let i = 0; i < 4; i++) w.add(k.loft([{ p: [side * spec.wing * (0.85 + i * 0.16), 0.03, 0.02], w: 0.008 }, { p: [side * spec.wing * (1.0 + i * 0.18), 0.022, -0.09 - i * 0.012], w: 0.026, d: 0.008 }, { p: [side * spec.wing * (1.1 + i * 0.2), 0.0, -0.21 - i * 0.02], w: 0.002 }], FX_PAL[PET_BY_ID[sp].fx][1], { emissive: FX_PAL[PET_BY_ID[sp].fx][0], ei: 1.0 }, { seg: 5 }));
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
    const q = quadruped(k, spec, 'drago');
    const H = q.H;
    const hc = wy ? '#e8fbff' : '#fbf0d8', hm = wy ? { emissive: '#8ae8ff', ei: 0.45 } : undefined;
    const horns: THREE.Object3D[] = [];
    for (const x of [-1, 1]) {
      const horn = pivot(x * H * 0.55, H * 0.75, -H * 0.4, limb(k, [[0, -0.01, 0], [x * 0.02, 0.06, -0.05], [x * 0.012, 0.11, -0.13]], [0.026, 0.02, 0.003], hc, { n: 5, seg: 6, m: hm }));
      q.head.add(horn);
      horns.push(horn);
      // spine sulle guance e narici
      q.head.add(spike(k, [[x * H * 0.9, -H * 0.1, -H * 0.1], [x * H * 1.25, 0, -H * 0.4], [x * H * 1.45, H * 0.2, -H * 0.8]], H * 0.2, wy ? hc : spec.dark, { m: hm }), at(k.sph(H * 0.08, '#2a1210', {}, 5), x * H * 0.2, -H * 0.08, H * 0.68 + q.sn));
    }
    // punta della coda a foglia (di fuoco o di ghiaccio) e lame sul dorso
    const tip = q.tail[q.tail.length - 1];
    const tl = spec.tailLen / spec.tailSegs;
    tip.add(k.loft([{ p: [0, 0, -tl * 0.7], w: 0.014, d: 0.008 }, { p: [0, 0, -tl - 0.035], w: 0.055, d: 0.014 }, { p: [0, 0, -tl - 0.13], w: 0.002, l: 1.3 }], wy ? hc : '#ff9a3a', wy ? hm : { emissive: '#ff5a1a', ei: 0.7 }, { seg: 6 }));
    for (let i = 0; i < 6; i++) { const z = 0.38 - i * 0.15; const p = q.skin(z, 0, -0.01); const h = 0.075 + Math.sin((i / 5) * Math.PI) * 0.035; q.body.add(k.loft([{ p: [0, p[1], p[2] + 0.015], w: 0.012, d: 0.03, l: 0.85 }, { p: [0, p[1] + h, p[2] - 0.035], w: 0.002, l: 1.3 }], wy ? hc : spec.dark, hm, { seg: 5 })); }
    for (const z of [-0.25, -0.05, 0.15]) fascia(k, q, z, 0.014, 1.3, wy ? spec.dark : spec.dark);
    // brace (o brina) in gola
    q.head.add(at(k.sph(0.02, wy ? '#c8f4ff' : '#ff8a3c', { emissive: wy ? '#8ae8ff' : '#ff5a1a', ei: 1.4 }, 5), 0, -H * 0.4, H * 0.75));
    const flaps: THREE.Object3D[] = [];
    for (const x of [-1, 1]) {
      const w = pivot(x * spec.bw * 0.45, q.midY + spec.bh * 0.4, 0.06);
      // ala a membrana distesa di piatto: braccio davanti, tre dita e i festoni dietro
      w.add(alaMembrana(k, x, [0.17, 0.05, 0.06], [[0.4, 0.03, 0.03], [0.43, 0.0, -0.13], [0.3, -0.01, -0.24]], wy ? '#9ac8f4' : spec.belly, spec.dark, { w: 0.02, base: [0.02, -0.01, -0.2], m: wy ? { emissive: '#5a9aff', ei: 0.3 } : undefined, tone: wy ? (u, v) => (v > 0.75 ? '#c8fff4' : mix('#8a7ae8', '#8ae8ff', u) as string) : undefined }));
      w.rotation.z = x * 0.15;
      w.rotation.y = x * 1.1;
      flaps.push(w);
      q.body.add(w);
    }
    accessory(k, q.body, acc, 0, q.midY + spec.bh * 0.3, spec.len * 0.4, 0.44 * spec.bh + 0.012, 0.75);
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
  const size = SIZE[sp] * (MISURA[sp] ?? 1) * (evo ? EVO_SCALE : 1);
  const scaler = new THREE.Group();
  scaler.scale.setScalar(size);
  rig.root.remove(rig.body);
  scaler.add(rig.body);
  rig.root.add(scaler);
  rig.height *= size;
  if (flames.length) rig.flames = flames;
  // le fiammelle e il gruppo della misura si muovono (o scalano) da soli: restano gruppi interi
  scaler.userData.unito = true;
  for (const f of flames) f.userData.unito = true;
  const done = compactRig(rig, true);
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
  body.add(k.loft([{ p: [0, y, -0.07], w: 0.05, d: 0.045, l: 0.9 }, { p: [0, y + 0.004, 0.0], w: 0.092, d: 0.072 }, { p: [0, y, 0.07], w: 0.075, d: 0.06, l: 1.06 }], s.color, undefined, { seg: 10 }));
  // addome: perno all'attacco, ondeggia un poco (è la "coda")
  const abd = pivot(0, y + 0.02, -0.06);
  abd.add(k.loft([{ p: [0, 0.0, 0.0], w: 0.04, l: 0.85 }, { p: [0, 0.03, -0.055], w: 0.115, d: 0.1, l: 1 }, { p: [0, 0.045, -0.14], w: 0.142, d: 0.125, l: 1.05 }, { p: [0, 0.03, -0.225], w: 0.1, d: 0.092 }, { p: [0, 0.01, -0.285], w: 0.02, l: 0.85 }], s.color, undefined, { seg: 12 }));
  // ricamo sul dorso: un cuore di seta e archetti chiari, da vedere dall'alto
  abd.add(k.loft([{ p: [0, 0.128, -0.065], w: 0.022, d: 0.012 }, { p: [0, 0.162, -0.115], w: 0.05, d: 0.014 }, { p: [0, 0.163, -0.15], w: 0.036, d: 0.012 }, { p: [0, 0.12, -0.215], w: 0.006 }], s.belly, evo ? { emissive: '#7adcd0', ei: 0.5 } : undefined, { seg: 7 }));
  for (const x of [-1, 1]) for (const [z, r] of [[-0.08, 0.118], [-0.14, 0.127], [-0.2, 0.108]] as const) abd.add(limb(k, [0.55, 1.0, 1.45].map((t) => [x * Math.sin(t) * (r + 0.017), 0.042 + Math.cos(t) * r, z] as V3), [0.003, 0.012, 0.003], s.dark, { seg: 5, flat: 0.5, side: [0, 0, 1] }));
  const tail = [abd];
  body.add(abd);
  // testona da cucciola: due occhi enormi, sei piccoli attorno e un fiocchetto di seta
  const head = pivot(0, y + 0.01, 0.1);
  head.add(k.loft([{ p: [0, 0.0, -0.045], w: 0.06, d: 0.055 }, { p: [0, 0.012, 0.01], w: 0.09, d: 0.078 }, { p: [0, 0.004, 0.06], w: 0.062, d: 0.055, l: 1.08 }], s.color, undefined, { seg: 10 }));
  eyes(k, head, 0.036, 0.022, 0.066, 0.026, s.eye, '#ffffff', { emissive: s.eye, ei: 0.5 }, 0.35, s.color);
  for (const x of [-1, 1]) for (const [dx, dy, dz] of [[0.072, 0.03, 0.04], [0.056, 0.062, 0.035], [0.022, 0.07, 0.045]] as const) head.add(at(k.sph(0.0115, s.eye, { emissive: s.eye, ei: 0.7 }, 6), x * dx, dy, dz));
  for (const x of [-1, 1]) head.add(k.loft([{ p: [0, 0.09, -0.012], w: 0.007 }, { p: [x * 0.028, 0.1, -0.014], w: 0.02, d: 0.012 }, { p: [x * 0.046, 0.102, -0.014], w: 0.012, d: 0.008 }], '#ffffff', undefined, { seg: 6, side: [0, 1, 0] }));
  // cheliceri (la "mandibola")
  const jaw = pivot(0, -0.03, 0.05);
  for (const x of [-1, 1]) jaw.add(spike(k, [[x * 0.02, 0.012, 0.01], [x * 0.024, -0.012, 0.022], [x * 0.012, -0.04, 0.016]], 0.015, s.belly, { seg: 5 }));
  head.add(jaw);
  body.add(head);
  // zampe: perno sul torace, il femore sale verso l'esterno, la tibia scende a terra in punta
  const paws: THREE.Object3D[] = [];
  const zs = [0.08, 0.03, -0.02, -0.07];
  for (const x of [-1, 1])
    zs.forEach((z, i) => {
      const leg = pivot(x * 0.07, y, z);
      const spread = (1.5 - i) * 0.35;
      leg.rotation.y = -x * spread;
      leg.add(limb(k, [[-x * 0.01, 0, 0], [x * 0.06, 0.055, 0], [x * 0.135, 0.085, 0]], [0.021, 0.02, 0.017], s.color, { n: 4, seg: 6 }), at(k.sph(0.02, s.belly, {}, 6), x * 0.135, 0.084, 0), limb(k, [[x * 0.135, 0.084, 0], [x * 0.18, -0.02, 0], [x * 0.2, -0.156, 0]], [0.016, 0.013, 0.005], s.dark, { n: 4, seg: 5 }));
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
  // corazza a lamine sovrapposte col bordo chiaro
  const rows: Parameters<Kit['loft']>[0][number][] = [];
  [0.075, 0.1, 0.098, 0.084, 0.062].forEach((w, i) => { const z = 0.115 - i * 0.066; rows.push({ p: [0, y - 0.004, z + 0.028], w: w * 0.9, d: w * 0.42, l: 0.6 }, { p: [0, y, z + 0.02], w, d: w * 0.54, c: s.belly }, { p: [0, y + 0.002, z], w: w * 1.02, d: w * 0.56, l: 1.05 }, { p: [0, y, z - 0.03], w: w * 0.94, d: w * 0.48, l: 0.85 }); });
  body.add(k.loft(rows, s.color, { rough: 0.45 }, { seg: 11 }));
  for (let i = 0; i < 4; i++) body.add(spike(k, [[0, y + 0.045, 0.09 - i * 0.066], [0, y + 0.068, 0.075 - i * 0.066], [0, y + 0.08, 0.052 - i * 0.066]], 0.018, s.dark, { seg: 5 }));
  const head = pivot(0, y + 0.005, 0.14);
  head.add(k.loft([{ p: [0, 0, -0.04], w: 0.075, d: 0.04, l: 0.92 }, { p: [0, 0.006, 0.01], w: 0.085, d: 0.048 }, { p: [0, 0, 0.055], w: 0.055, d: 0.034, l: 1.08 }], s.color, { rough: 0.45 }, { seg: 10 }));
  eyes(k, head, 0.036, 0.03, 0.042, 0.021, s.eye, '#ffffff', { emissive: s.eye, ei: 0.5 }, 0.35, s.color);
  const jaw = pivot(0, -0.02, 0.04, k.loft([{ p: [0, 0, -0.01], w: 0.034, d: 0.012 }, { p: [0, 0, 0.03], w: 0.02, d: 0.01 }], s.dark, undefined, { seg: 6 }));
  head.add(jaw);
  body.add(head);
  // chele: braccio + pinza tonda con le due dita ricurve (una nel gruppo mobile)
  const claws: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const arm = pivot(x * 0.07, y, 0.14);
    arm.rotation.y = -x * 0.5;
    arm.add(limb(k, [[0, 0, -0.01], [x * 0.02, 0.016, 0.06], [0, 0.012, 0.125]], [0.026, 0.022, 0.024], s.color, { n: 4, seg: 7 }));
    arm.add(k.loft([{ p: [0, 0.013, 0.11], w: 0.028, d: 0.024, l: 0.9 }, { p: [0, 0.015, 0.155], w: 0.058, d: 0.042 }, { p: [0, 0.015, 0.2], w: 0.052, d: 0.038, l: 1.08 }], s.belly, { rough: 0.45 }, { seg: 9 }));
    const finger = pivot(x * 0.03, 0.015, 0.2, limb(k, [[0, 0, -0.01], [x * 0.016, 0, 0.045], [-x * 0.014, 0, 0.1]], [0.022, 0.019, 0.003], s.dark, { n: 5, seg: 6 }));
    arm.add(limb(k, [[-x * 0.028, 0.015, 0.19], [-x * 0.036, 0.015, 0.24], [-x * 0.008, 0.015, 0.285]], [0.02, 0.016, 0.003], s.dark, { n: 5, seg: 6 }));
    arm.add(finger);
    claws.push(arm);
    body.add(arm);
  }
  const paws: THREE.Object3D[] = [];
  for (const x of [-1, 1])
    for (const z of [0.05, -0.01, -0.07]) {
      const leg = pivot(x * 0.08, y, z);
      leg.rotation.y = -x * (z + 0.01) * 6;
      leg.add(limb(k, [[-x * 0.01, 0, 0], [x * 0.04, 0.03, 0], [x * 0.088, 0.024, 0]], [0.016, 0.016, 0.013], s.color, { n: 4, seg: 6 }), limb(k, [[x * 0.086, 0.025, 0], [x * 0.112, -0.04, 0], [x * 0.122, -0.115, 0]], [0.013, 0.011, 0.004], s.dark, { n: 4, seg: 5 }));
      paws.push(leg);
      body.add(leg);
    }
  // coda: cinque segmenti a botte che salgono e si piegano in avanti sopra il dorso
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  for (let i = 0; i < 5; i++) {
    const w = 0.037 - i * 0.0032;
    const seg = pivot(0, i === 0 ? y + 0.02 : 0, i === 0 ? -0.16 : -0.07, k.loft([{ p: [0, 0, 0.012], w: w * 0.66, l: 0.7 }, { p: [0, 0, -0.018], w: w * 0.98, l: 1 }, { p: [0, 0, -0.05], w, c: s.belly }, { p: [0, 0, -0.074], w: w * 0.7, l: 0.75 }], s.color, { rough: 0.45 }, { seg: 8 }));
    // ruotare in avanti sull'asse x alza la coda (punta verso -z): sale e si arriccia sopra il dorso
    seg.rotation.x = i === 0 ? 0.95 : 0.5;
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  const sting = group(k.loft([{ p: [0, 0, 0.01], w: 0.02, l: 0.85 }, { p: [0, 0, -0.03], w: 0.042 }, { p: [0, -0.008, -0.062], w: 0.026, l: 1.12 }], evo ? '#ffe070' : '#ecb93c', { metal: 0.4, rough: 0.35, emissive: '#c89020', ei: 0.3 }, { seg: 8 }), spike(k, [[0, -0.01, -0.058], [0, -0.045, -0.072], [0, -0.085, -0.055]], 0.018, '#fff0a0', { m: { emissive: '#ffd23f', ei: 0.5 } }));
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
  body.add(k.loft([{ p: [0, y, 0], w: 0.088, l: 0.72 }, { p: [0, y + 0.05, 0], w: 0.108, l: 0.92 }, { p: [0, y + 0.13, 0], w: 0.096, l: 1.03 }, { p: [0, y + 0.21, 0], w: 0.08, l: 1.08 }], s.belly, undefined, { seg: 12 }));
  body.add(k.loft([{ p: [0, y + 0.17, 0], w: 0.118, f: 0.1, l: 0.75 }, { p: [0, y + 0.195, 0], w: 0.1, f: 0.06, l: 1.08 }], shade(s.belly, 0.92), undefined, { seg: 18, folds: 9, a: 0.001, b: 0.001 }));
  // cappello: è la "testa", si inclina e annuisce; bombato, con le lamelle sotto e i pois in rilievo
  const head = pivot(0, y + 0.2, 0);
  const cr = [[0.0, 0.196], [0.022, 0.206], [0.07, 0.186], [0.115, 0.138], [0.145, 0.07]] as const;
  head.add(k.loft(cr.map(([yy, w], i) => ({ p: [0, yy, 0] as V3, w, l: [0.66, 0.84, 1, 1.12, 1.22][i] })), s.color, { rough: 0.5 }, { seg: 16, a: null, b: 0.012 }), k.loft([{ p: [0, 0.004, 0], w: 0.196, l: 0.6 }, { p: [0, -0.014, 0], w: 0.1, f: 0.08, l: 1 }], s.belly, undefined, { seg: 24, folds: 12, a: null, b: -0.004 }));
  const CP = profile(cr.map(([yy, w]) => ({ y: yy, w, d: w, n: 2 })));
  for (const [t, yy, r] of [[0.35, 0.05, 0.034], [1.4, 0.075, 0.03], [2.3, 0.045, 0.036], [3.3, 0.08, 0.03], [4.2, 0.05, 0.034], [5.2, 0.085, 0.028], [0.9, 0.12, 0.026], [3.9, 0.128, 0.024]] as const) {
    const w = CP.at(yy).w;
    const nn = new THREE.Vector3(Math.sin(t), 0.55 + yy * 9, Math.cos(t)).normalize();
    const dot = k.loft([{ p: [0, -0.006, 0], w: r }, { p: [0, 0.006, 0], w: r * 0.8, l: 1.1 }], s.dark, evo ? { emissive: '#ffd23f', ei: 0.7 } : undefined, { seg: 8, b: 0.004 });
    dot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nn);
    dot.position.set(Math.sin(t) * w, yy, Math.cos(t) * w);
    head.add(dot);
  }
  body.add(head);
  // faccia sul gambo: occhioni, guance rosa
  eyes(k, body, 0.042, y + 0.12, 0.088, 0.023, s.eye, '#ffffff', undefined, 0.4, s.belly);
  for (const x of [-1, 1]) body.add(at(k.sph(0.015, '#ff9aa4', {}, 6), x * 0.074, y + 0.085, 0.07));
  const jaw = pivot(0, y + 0.085, 0.1, k.loft([{ p: [0, 0, -0.012], w: 0.018, d: 0.012 }, { p: [0, 0, 0.004], w: 0.015, d: 0.009 }], '#7a2428', undefined, { seg: 7, side: [1, 0, 0] }));
  body.add(jaw);
  // braccini (come orecchie: si muovono con la molla)
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const arm = pivot(x * 0.09, y + 0.12, 0, limb(k, [[-x * 0.01, 0.01, 0], [x * 0.008, -0.045, 0.004], [0, -0.09, 0.014]], [0.024, 0.02, 0.026], s.belly, { n: 4, seg: 7 }));
    arm.rotation.z = x * 0.4;
    ears.push(arm);
    body.add(arm);
  }
  const paws: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const leg = pivot(x * 0.045, y + 0.01, 0, limb(k, [[0, 0.02, 0], [0, -0.09, 0]], [0.034, 0.03], s.belly, { seg: 7 }), k.loft([{ p: [0, -0.094, -0.03], w: 0.032, d: 0.018, l: 0.8 }, { p: [0, -0.09, 0.02], w: 0.044, d: 0.024 }, { p: [0, -0.096, 0.065], w: 0.03, d: 0.014, l: 1.15 }], '#c8925a', undefined, { seg: 8 }));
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
  head.add(k.loft([{ p: [0, -0.01, -0.09], w: 0.078, d: 0.074, l: 0.92 }, { p: [0, 0.004, -0.01], w: 0.115, d: 0.108 }, { p: [0, 0, 0.06], w: 0.102, d: 0.096, l: 1.06 }, { p: [0, -0.008, 0.1], w: 0.074, d: 0.068, l: 1.1 }], s.color, undefined, { seg: 11, b: -0.02 }));
  // boccuccia tonda col labbro chiaro e i dentini in cerchio
  head.add(k.loft([{ p: [0, -0.01, 0.092], w: 0.07, d: 0.064 }, { p: [0, -0.01, 0.112], w: 0.066, d: 0.06, l: 1.12 }], s.belly, undefined, { seg: 11 }), k.loft([{ p: [0, -0.01, 0.1], w: 0.05, d: 0.045 }, { p: [0, -0.01, 0.12], w: 0.047, d: 0.042 }], '#5a2040', undefined, { seg: 10, b: -0.004 }));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    head.add(spike(k, [[Math.cos(a) * 0.05, -0.01 + Math.sin(a) * 0.045, 0.114], [Math.cos(a) * 0.043, -0.01 + Math.sin(a) * 0.039, 0.128], [Math.cos(a) * 0.026, -0.01 + Math.sin(a) * 0.023, 0.13]], 0.011, '#fff4dc', { seg: 4 }));
  }
  eyes(k, head, 0.06, 0.068, 0.062, 0.024, s.eye === '#2a1030' ? '#7a4ab8' : s.eye, '#ffffff', undefined, 0.5, s.color);
  // antenne-cornetti di sabbia indurita
  const ears: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const e = pivot(x * 0.05, 0.09, -0.02, limb(k, [[0, -0.01, 0], [x * 0.006, 0.035, -0.008], [x * 0.02, 0.075, 0.0]], [0.019, 0.015, 0.012], s.dark, { n: 4, seg: 6 }), at(k.sph(0.016, mix(s.dark, '#ffffff', 0.35), {}, 6), x * 0.02, 0.08, 0.001));
    e.rotation.z = -x * 0.4;
    ears.push(e);
    head.add(e);
  }
  if (evo) {
    // evoluto: raggiera d'oro attorno alla testa, come un sole di sabbia
    for (let i = 0; i < 9; i++) {
      const t = -2.1 + (i / 8) * 4.2;
      const q = (r: number, z: number): V3 => [Math.sin(t) * r, Math.cos(t) * r * 0.95, z];
      const l = 0.2 + (i % 2) * 0.045;
      head.add(k.loft([{ p: q(0.09, -0.045), w: 0.03, d: 0.014, l: 0.8 }, { p: q(0.15, -0.055), w: 0.032, d: 0.013 }, { p: q(l, -0.085), w: 0.003, l: 1.4 }], i % 2 ? '#ffb020' : '#ffd860', { emissive: '#ff9a1a', ei: 0.55 }, { seg: 5, side: [Math.cos(t), -Math.sin(t), 0] }));
    }
  }
  const jaw = pivot(0, -0.02, 0.08, k.loft([{ p: [0, -0.045, 0.01], w: 0.04, d: 0.014 }, { p: [0, -0.045, 0.045], w: 0.03, d: 0.012 }], s.belly, undefined, { seg: 7 }));
  head.add(jaw);
  body.add(head);
  // anelli: una catena di cuscinetti che si continuano, dorso colorato, pancia chiara, fascia d'oro
  const tail: THREE.Object3D[] = [];
  let parent: THREE.Object3D = body;
  for (let i = 0; i < 6; i++) {
    const r = 0.1 - i * 0.011;
    const seg = pivot(0, i === 0 ? y + 0.03 : 0, i === 0 ? 0.02 : -r * 1.5);
    seg.add(k.loft([{ p: [0, -0.002, r * 0.35], w: r * 0.72, d: r * 0.68, l: 0.75 }, { p: [0, 0, -r * 0.15], w: r * 1.02, d: r * 0.95 }, { p: [0, 0, -r * 0.95], w: r * 1.0, d: r * 0.92, l: 1.05 }, { p: [0, -0.002, -r * 1.5], w: r * 0.7, d: r * 0.64, l: 0.75 }], i % 2 ? s.color : mix(s.color, s.belly, 0.4), undefined, { seg: 10 }));
    seg.add(k.loft([{ p: [0, 0.001, -r * 0.35], w: r * 1.05, d: r * 0.98 }, { p: [0, 0.001, -r * 0.68], w: r * 1.055, d: r * 0.985, l: 1.2 }], s.dark, evo ? { emissive: '#c9902a', ei: 0.5, metal: 0.4 } : { metal: 0.35, rough: 0.4 }, { seg: 10, a: 0.001, b: 0.001 }));
    if (evo) {
      // lame d'oro sul dorso e occhi di luce sui fianchi
      const h = 0.1 - i * 0.008;
      seg.add(k.loft([{ p: [0, r * 0.85, -r * 0.3], w: 0.014, d: r * 0.42, l: 0.8 }, { p: [0, r * 0.9 + h * 0.5, -r * 0.75], w: 0.011, d: r * 0.26 }, { p: [0, r * 0.9 + h, -r * 1.25], w: 0.002, l: 1.4 }], '#ffc83a', { emissive: '#ff9a1a', ei: 0.55 }, { seg: 5 }));
      for (const x of [-1, 1]) seg.add(k.loft([{ p: [x * r * 0.9, r * 0.12, -r * 0.05], w: r * 0.24 }, { p: [x * r * 1.06, r * 0.14, -r * 0.05], w: r * 0.17 }], '#8ff4ff', { emissive: '#3ad0ff', ei: 1.2 }, { seg: 7, side: [0, 1, 0] }));
    }
    tail.push(seg);
    parent.add(seg);
    parent = seg;
  }
  accessory(k, head, acc, 0, -0.04, -0.03, 0.09, -0.2);
  const anchors: Anchors = { back: [[tail[1], 0, 0.08, -0.05], [tail[3], 0, 0.06, -0.04]], tops: ears.map((e) => [e, 0, 0.06, 0] as [THREE.Object3D, number, number, number]), tip: [parent, 0, 0.02, -0.06], orbit: [body, y + 0.06, 0.38] };
  return { parts: { root, body, head, jaw, paws: [], ears, tail } as Parts, anchors };
}

/** correzione delle proporzioni nuove: ogni compagno resta grande come prima */
const MISURA: Partial<Record<PetSpecies, number>> = { lupo: 0.94, corvo: 0.92, gufo: 0.92, draghetto: 0.92, wyrm: 0.92, ratto: 0.94, ossa: 0.95, fungo: 0.93, golem: 0.86, quarzo: 0.88, chiavetta: 0.88, verme: 0.9, cinghiale: 0.95, troll: 0.95 };
const SIZE: Record<PetSpecies, number> = { lupo: 1.45, gatto: 1.3, cinghiale: 1.35, corvo: 1.3, gufo: 1.25, draghetto: 1.4, ares: 1.4, ratto: 1.4, ossa: 1.4, ragnetta: 1.45, scorpione: 1.6, wyrm: 1.4, fungo: 1.35, golem: 1.3, troll: 1.3, quarzo: 1.35, verme: 1.4, chiavetta: 1.35 };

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
  batti(rig.head, dt, lie > 0.75);
  if (rig.form === 'fungo') batti(rig.body, dt, lie > 0.75);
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

