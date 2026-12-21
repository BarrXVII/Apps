// Creature a due gambe e bestie: goblin, troll, ghoul, annegato, yeti, sciamano, scheletri, mummia,
// cinghiale, topo, rospo, Re dei Ratti e Ares. Il corpo è un volume solo; il dorso, che è la parte
// che la camera di gioco vede di più, ha sempre un disegno suo e toni che staccano.
import * as THREE from 'three';
import { palpebre } from './viso';
import { at, group, shade, type Kit, type Rig } from './models';
import { curve, decal, onProfile, oval, profile, ribbon, sheet, wrap, type V3 } from './forme-corpi';
import { BONE, IRON, LEATHER, METAL, WOOD, hand, hat, mix } from './umani';
import { bocca, cinghia, cinta, coda, corpo, limb, occhi, orecchio, piede, spike, stracci, testa, tufts, zampe, type Ctx } from './mostri';

/** il punto più lontano di un'arma, nello spazio del braccio: da lì parte la scia */
export function punta(arm: THREE.Object3D, w: THREE.Object3D) {
  const tip = new THREE.Vector3(0, -0.8, 0);
  const inv = new THREE.Matrix4();
  arm.updateMatrixWorld(true);
  inv.copy(arm.matrixWorld).invert();
  const b = new THREE.Box3().setFromObject(w).applyMatrix4(inv);
  let best = 0;
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const l = Math.hypot(x, y, z); if (l > best) (best = l), tip.set((b.min.x + b.max.x) / 2, y, z); }
  return tip;
}

/** collare o corona di aculei/ciuffi attorno a un cerchio inclinato */
export function raggiera(n: number, r: number, y: number, z: number, out: number, up: number, back: number, w: number, a0 = 0, a1 = Math.PI * 2): [V3, V3, number][] {
  return Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.2 ? n : n - 1); return [[Math.sin(a) * r, y, z + Math.cos(a) * r], [Math.sin(a) * out, up, Math.cos(a) * out + back], w] as [V3, V3, number]; });
}

// ─────────── bestie ───────────

export function cinghiale(x: Ctx): Rig {
  const { k, body } = x;
  const c = mix(x.c, '#c08a58', 0.26);
  const dark = shade(x.c, 0.5), light = mix(c, '#e8c8a0', 0.3), bristle = '#241812';
  // spalle altissime, groppa bassa: la sagoma del cinghiale
  body.add(k.loft([
    { p: [0, 0.47, -0.52], w: 0.12, d: 0.14, l: 0.85 }, { p: [0, 0.48, -0.4], w: 0.22, d: 0.22, l: 0.95 }, { p: [0, 0.48, -0.2], w: 0.27, d: 0.25 },
    { p: [0, 0.52, 0.02], w: 0.3, d: 0.3, l: 1.03 }, { p: [0, 0.57, 0.2], w: 0.29, d: 0.33, l: 1.06 }, { p: [0, 0.57, 0.36], w: 0.22, d: 0.26, l: 1.04 }, { p: [0, 0.55, 0.46], w: 0.17, d: 0.19 },
  ], c, undefined, { seg: 11 }));
  body.add(k.loft([{ p: [0, 0.34, -0.36], w: 0.14, d: 0.1 }, { p: [0, 0.3, 0.0], w: 0.2, d: 0.12 }, { p: [0, 0.32, 0.28], w: 0.18, d: 0.14 }], light, undefined, { seg: 8 }));
  // manto scuro sul dorso con il bordo a punte, e la cresta di setole
  body.add(k.loft([{ p: [0, 0.6, -0.46], w: 0.08, d: 0.07 }, { p: [0, 0.66, -0.25], w: 0.15, d: 0.09 }, { p: [0, 0.76, 0.0], w: 0.19, d: 0.1 }, { p: [0, 0.85, 0.18], w: 0.18, d: 0.1 }, { p: [0, 0.78, 0.38], w: 0.11, d: 0.08 }], dark, undefined, { seg: 8 }));
  tufts(k, body, Array.from({ length: 10 }, (_, i) => { const u = i / 9; const z = 0.36 - u * 0.78; const y = 0.86 + Math.sin(Math.min(1, u * 1.9) * Math.PI) * 0.08 - u * 0.2; return [[(i % 2 ? 0.035 : -0.035), y, z], [(i % 2 ? 0.03 : -0.03), 0.17 - u * 0.07, -0.12], 0.06] as [V3, V3, number]; }), bristle, mix(bristle, '#a07048', 0.35));
  for (const s of [-1, 1]) tufts(k, body, Array.from({ length: 5 }, (_, i) => [[s * (0.17 + (i < 3 ? 0.03 : 0)), 0.68 - Math.abs(i - 1) * 0.02, 0.26 - i * 0.15], [s * 0.05, -0.08, -0.11], 0.05] as [V3, V3, number]), dark, shade(c, 0.75));
  // cicatrice ricucita e freccia spezzata
  const P = (z: number, y: number): V3 => [0.3 + 0.004, y, z];
  body.add(limb(k, [P(-0.12, 0.6), P(0.0, 0.55), P(0.1, 0.48)], [0.004, 0.011, 0.004], '#d8a088', { n: 4, seg: 5 }));
  body.add(at(k.cyl(0.011, 0.011, 0.26, '#8a6a44', {}, 5), -0.11, 0.86, -0.12, -0.5, 0, 0.35));
  for (const r of [0, Math.PI / 2]) body.add(at(k.box(0.05, 0.07, 0.005, r ? '#c03a2a' : '#e8dcc0'), -0.155, 0.965, -0.178, -0.5, r, 0.35));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0.03, -0.14], w: 0.15, d: 0.17, l: 0.95 }, { p: [0, 0.02, 0.0], w: 0.165, d: 0.16 }, { p: [0, -0.02, 0.13], w: 0.12, d: 0.12, l: 1.06 }, { p: [0, -0.055, 0.25], w: 0.085, d: 0.08, l: 1.08 }, { p: [0, -0.06, 0.34], w: 0.078, d: 0.07, l: 1.05 }], c, undefined, { seg: 10 }));
  head.add(k.loft([{ p: [0, -0.06, 0.325], w: 0.09, d: 0.078 }, { p: [0, -0.058, 0.365], w: 0.085, d: 0.072, l: 1.15 }], '#dc9c8c', undefined, { seg: 9, b: 0.004 }));
  for (const s of [-1, 1]) {
    head.add(at(k.sph(0.018, '#3a1414', {}, 6), s * 0.032, -0.055, 0.368));
    head.add(k.loft([{ p: [s * 0.07, 0.075, 0.13], w: 0.012 }, { p: [s * 0.098, 0.088, 0.105], w: 0.022 }, { p: [s * 0.125, 0.1, 0.07], w: 0.01 }], '#ff3a2a', x.P('#ff3a2a', 2), { seg: 6 }));
    head.add(limb(k, [[s * 0.045, 0.092, 0.145], [s * 0.1, 0.125, 0.105], [s * 0.15, 0.145, 0.04]], [0.016, 0.026, 0.012], bristle, { seg: 5 }));
    head.add(at(orecchio(k, 0.062, 0.14, dark, '#b07868'), s * 0.115, 0.12, -0.06, -0.35, s * 0.4, -s * 0.55));
  }
  tufts(k, head, [[[0, 0.17, 0.02], [0, 0.11, -0.1], 0.05], [[-0.05, 0.16, -0.05], [-0.03, 0.1, -0.11], 0.05], [[0.05, 0.16, -0.05], [0.03, 0.1, -0.11], 0.05]], bristle);
  const jaw = group(k.loft([{ p: [0, 0, -0.03], w: 0.1, d: 0.045 }, { p: [0, -0.008, 0.1], w: 0.075, d: 0.036 }, { p: [0, 0, 0.2], w: 0.05, d: 0.026, l: 1.1 }], light, undefined, { seg: 8 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.075, 0.0, 0.14], [s * 0.135, 0.045, 0.17], [s * 0.135, 0.17, 0.13]], 0.028, x.a, { seg: 6 }), spike(k, [[s * 0.045, 0.01, 0.17], [s * 0.05, 0.035, 0.18], [s * 0.048, 0.06, 0.18]], 0.012, x.a, { seg: 4 }));
  at(jaw, 0, -0.13, 0.1);
  head.add(jaw);
  at(head, 0, 0.56, 0.52, 0.18, 0, 0);
  body.add(head);
  coda(x, body, 4, 0.07, [0.024, 0.014, 0.012], dark, [0, 0.56, -0.52], 2.3, 0.25, (s, l) => tufts(k, s, [[[0, -l, 0], [0, -0.09, 0], 0.024]], bristle));
  const legs = zampe(x, 0.3, 0.068, dark, '#17110d', [[-0.17, 0.24], [0.17, 0.24], [-0.17, -0.32], [0.17, -0.32]], { top: 1.45, foot: 0.85 });
  return x.done({ head, jaw, extraLegs: legs, height: 0.95, hover: 0, kind: 'quadrupede', style: 'morso' });
}

/** testa di ratto: muso lungo, baffi, incisivi e orecchie rosa; usata dal topo e dal Re dei Ratti */
function testaRatto(x: Ctx, fur: string, pink: string, eye: string, s: number) {
  const { k } = x;
  const head = new THREE.Group();
  const S = (v: number) => v * s;
  const dark = shade(fur, 0.55), light = mix(fur, '#f0e0d0', 0.35);
  head.add(k.loft([{ p: [0, S(0.0), S(-0.14)], w: S(0.11), d: S(0.115), l: 0.9 }, { p: [0, S(0.01), S(-0.02)], w: S(0.155), d: S(0.14) }, { p: [0, S(-0.01), S(0.1)], w: S(0.115), d: S(0.105), l: 1.06 }, { p: [0, S(-0.035), S(0.21)], w: S(0.066), d: S(0.06), l: 1.08 }, { p: [0, S(-0.045), S(0.3)], w: S(0.034), d: S(0.032), l: 1.08 }], fur, undefined, { seg: 10 }));
  head.add(k.loft([{ p: [0, S(-0.07), S(0.0)], w: S(0.11), d: S(0.07) }, { p: [0, S(-0.075), S(0.14)], w: S(0.07), d: S(0.045) }, { p: [0, S(-0.065), S(0.27)], w: S(0.035), d: S(0.025) }], light, undefined, { seg: 8 }));
  head.add(k.loft([{ p: [0, S(0.07), S(-0.12)], w: S(0.07), d: S(0.06) }, { p: [0, S(0.1), S(0.0)], w: S(0.07), d: S(0.055) }, { p: [0, S(0.055), S(0.12)], w: S(0.036), d: S(0.032) }, { p: [0, S(0.005), S(0.24)], w: S(0.018), d: S(0.016) }], dark, undefined, { seg: 7 }));
  head.add(at(k.sph(S(0.034), pink, {}, 7), 0, S(-0.035), S(0.325)));
  for (const q of [-1, 1]) {
    head.add(k.loft([{ p: [q * S(0.05), S(0.05), S(0.135)], w: S(0.012) }, { p: [q * S(0.082), S(0.065), S(0.1)], w: S(0.028) }, { p: [q * S(0.115), S(0.075), S(0.055)], w: S(0.012) }], eye, x.P(eye, 1.9), { seg: 7 }));
    head.add(limb(k, [[q * S(0.03), S(0.068), S(0.15)], [q * S(0.085), S(0.103), S(0.1)], [q * S(0.13), S(0.115), S(0.03)]], [S(0.014), S(0.02), S(0.01)], dark, { seg: 5 }));
    head.add(at(orecchio(k, S(0.1), S(0.19), fur, pink, true), q * S(0.11), S(0.09), S(-0.05), -0.2, q * 0.35, -q * 0.45));
    for (const [y, r] of [[-0.03, 0.12], [-0.05, -0.12]]) head.add(at(k.box(S(0.17), S(0.007), S(0.007), '#efe6d8'), q * S(0.12), S(y), S(0.23), 0, q * 0.45, q * r));
    head.add(k.loft([{ p: [q * S(0.013), S(-0.08), S(0.285)], w: S(0.013) }, { p: [q * S(0.013), S(-0.14), S(0.28)], w: S(0.01), d: S(0.006), l: 1.1 }], '#f2e4a0', undefined, { seg: 5 }));
    tufts(k, head, [[[q * S(0.12), S(-0.04), S(-0.02)], [q * S(0.06), S(-0.05), S(-0.07)], S(0.045)]], light);
  }
  const jaw = group(k.loft([{ p: [0, 0, 0], w: S(0.06), d: S(0.03) }, { p: [0, S(0.004), S(0.15)], w: S(0.028), d: S(0.018), l: 1.1 }], light, undefined, { seg: 7 }));
  at(jaw, 0, S(-0.1), S(0.08));
  head.add(jaw);
  return { head, jaw };
}

export function topo(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const dark = shade(c, 0.5), light = mix(c, '#f4e4d4', 0.38);
  body.add(k.loft([
    { p: [0, 0.29, -0.4], w: 0.08, d: 0.08, l: 0.85 }, { p: [0, 0.32, -0.3], w: 0.18, d: 0.17, l: 0.96 }, { p: [0, 0.34, -0.14], w: 0.21, d: 0.21 },
    { p: [0, 0.33, 0.04], w: 0.185, d: 0.185, l: 1.04 }, { p: [0, 0.33, 0.2], w: 0.14, d: 0.145, l: 1.06 }, { p: [0, 0.35, 0.3], w: 0.1, d: 0.11 },
  ], c, undefined, { seg: 10 }));
  body.add(k.loft([{ p: [0, 0.2, -0.28], w: 0.11, d: 0.07 }, { p: [0, 0.19, 0.0], w: 0.13, d: 0.08 }, { p: [0, 0.25, 0.24], w: 0.09, d: 0.08 }], light, undefined, { seg: 8 }));
  // striscia scura arruffata lungo la schiena: si legge dall'alto
  body.add(k.loft([{ p: [0, 0.42, -0.37], w: 0.05, d: 0.05 }, { p: [0, 0.505, -0.2], w: 0.1, d: 0.06 }, { p: [0, 0.49, 0.0], w: 0.09, d: 0.05 }, { p: [0, 0.45, 0.24], w: 0.05, d: 0.05 }], dark, undefined, { seg: 7 }));
  tufts(k, body, Array.from({ length: 7 }, (_, i) => [[(i % 2 ? 0.05 : -0.05), 0.5 - Math.abs(i - 3) * 0.018, 0.2 - i * 0.09], [(i % 2 ? 0.05 : -0.05), 0.05, -0.1], 0.045] as [V3, V3, number]), dark, shade(c, 0.75));
  // morso ricucito sul fianco
  body.add(limb(k, [[0.196, 0.4, -0.2], [0.212, 0.35, -0.12], [0.204, 0.3, -0.04]], [0.004, 0.012, 0.004], '#e0908c', { n: 4, seg: 5 }));
  const { head, jaw } = testaRatto(x, c, a, '#ff5a3a', 1);
  at(head, 0, 0.39, 0.37, 0.05, 0, 0);
  body.add(head);
  coda(x, body, 8, 0.095, [0.04, 0.03, 0.022, 0.008], a, [0, 0.29, -0.4], 1.35, 0.13);
  const legs = zampe(x, 0.2, 0.046, c, a, [[-0.11, 0.16], [0.11, 0.16], [-0.14, -0.22], [0.14, -0.22]], { claw: '#f0e4d0', top: 1.5, foot: 1.15 });
  return x.done({ head, jaw, extraLegs: legs, height: 0.6, hover: 0, kind: 'quadrupede', style: 'morso' });
}

export function rospo(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const dark = shade(c, 0.5), light = mix(c, '#f0f0a0', 0.32), belly = '#e4dcae';
  body.add(k.loft([
    { p: [0, 0.24, -0.38], w: 0.14, d: 0.1, l: 0.85 }, { p: [0, 0.29, -0.28], w: 0.29, d: 0.19, l: 0.95 }, { p: [0, 0.33, -0.08], w: 0.39, d: 0.25 },
    { p: [0, 0.34, 0.12], w: 0.38, d: 0.24, l: 1.04 }, { p: [0, 0.35, 0.28], w: 0.3, d: 0.17, l: 1.06 },
  ], c, undefined, { seg: 12 }));
  body.add(k.loft([{ p: [0, 0.18, -0.2], w: 0.24, d: 0.12 }, { p: [0, 0.2, 0.08], w: 0.31, d: 0.17 }, { p: [0, 0.26, 0.29], w: 0.25, d: 0.13 }], belly, undefined, { seg: 10 }));
  // dorso a macchie: striscia chiara al centro, chiazze scure e verruche velenose accese
  body.add(k.loft([{ p: [0, 0.4, -0.35], w: 0.022, d: 0.04 }, { p: [0, 0.55, -0.1], w: 0.05, d: 0.04 }, { p: [0, 0.55, 0.12], w: 0.045, d: 0.04 }, { p: [0, 0.5, 0.27], w: 0.024, d: 0.03 }], light, undefined, { seg: 6 }));
  const top = (px: number, z: number) => 0.33 + 0.25 * Math.sqrt(Math.max(0, 1 - (px / 0.4) ** 2 - ((z + 0.02) / 0.42) ** 2));
  for (const [px, z, r] of [[-0.19, -0.12, 0.09], [0.2, -0.05, 0.1], [-0.2, 0.12, 0.075], [0.17, 0.17, 0.06], [0.13, -0.25, 0.07], [-0.12, -0.28, 0.06]] as const)
    body.add(k.loft([{ p: [px, top(px, z) - 0.03, z], w: r, d: r * 0.9 }, { p: [px * 0.97, top(px, z) + 0.012, z], w: r * 0.75, d: r * 0.66 }], dark, undefined, { seg: 8, b: 0.006 }));
  for (const [px, z, r] of [[-0.19, -0.12, 0.045], [0.2, -0.05, 0.05], [-0.2, 0.13, 0.036], [0.13, -0.25, 0.036], [-0.3, -0.02, 0.03], [0.3, 0.09, 0.03]] as const)
    body.add(k.loft([{ p: [px, top(px, z) - 0.01, z], w: r }, { p: [px, top(px, z) + r * 0.8, z], w: r * 0.75, l: 1.2 }], a, { emissive: a, ei: 0.75 }, { seg: 7, b: r * 0.4 }));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0.0, -0.1], w: 0.26, d: 0.12, l: 0.95 }, { p: [0, 0.015, 0.03], w: 0.29, d: 0.125 }, { p: [0, 0.0, 0.16], w: 0.25, d: 0.1, l: 1.07 }, { p: [0, -0.015, 0.25], w: 0.16, d: 0.065, l: 1.12 }], c, undefined, { seg: 12 }));
  for (const s of [-1, 1]) {
    // occhi a palla in cima alla testa, con la palpebra pesante
    head.add(k.loft([{ p: [s * 0.15, 0.05, 0.03], w: 0.095 }, { p: [s * 0.155, 0.13, 0.035], w: 0.085, l: 1.1 }, { p: [s * 0.155, 0.185, 0.03], w: 0.04, l: 1.15 }], dark, undefined, { seg: 9 }));
    head.add(at(k.sph(0.07, '#ffd000', x.P('#ffd000', 1.6), 9), s * 0.16, 0.12, 0.075));
    head.add(at(k.box(0.075, 0.018, 0.012, '#160a00'), s * 0.163, 0.122, 0.143, 0, s * 0.15, 0));
    head.add(at(k.sph(0.012, '#1e2408', {}, 5), s * 0.045, 0.045, 0.255));
    head.add(k.loft([{ p: [s * 0.24, 0.035, -0.12], w: 0.04 }, { p: [s * 0.27, 0.05, -0.03], w: 0.055, l: 1.1 }, { p: [s * 0.25, 0.03, 0.06], w: 0.03 }], a, x.P(a, 1.1), { seg: 7 }));
  }
  const jaw = group(k.loft([{ p: [0, -0.01, -0.06], w: 0.25, d: 0.075, l: 0.9 }, { p: [0, -0.03, 0.06], w: 0.26, d: 0.095 }, { p: [0, -0.005, 0.18], w: 0.17, d: 0.05, l: 1.08 }], belly, undefined, { seg: 10 }), k.loft([{ p: [0, 0.055, 0.0], w: 0.2, d: 0.014 }, { p: [0, 0.045, 0.17], w: 0.13, d: 0.012 }], '#8a2438', undefined, { seg: 8 }), k.loft([{ p: [0, 0.06, 0.0], w: 0.07, d: 0.022 }, { p: [0, 0.055, 0.17], w: 0.05, d: 0.018, l: 1.1 }], '#f08a9a', undefined, { seg: 7 }));
  at(jaw, 0, -0.07, 0.04);
  head.add(jaw);
  at(head, 0, 0.42, 0.28);
  body.add(head);
  // zampe da rana: davanti dritte coi piedi palmati, dietro la coscia ripiegata
  const legs = ([[-0.27, 0.2], [0.27, 0.2], [-0.33, -0.18], [0.33, -0.18]] as const).map(([px, z], i) => {
    const s = Math.sign(px), H = 0.24;
    const g = group(i < 2 ? limb(k, [[0, 0.06, 0], [s * 0.06, -0.08, 0.02], [s * 0.045, -H + 0.04, 0.03]], [0.08, 0.062, 0.05], c, { n: 4, seg: 8 }) : limb(k, [[-s * 0.06, 0.04, 0.08], [s * 0.06, 0.03, -0.06], [s * 0.11, -0.12, -0.13], [s * 0.1, -H + 0.04, 0.0]], [0.09, 0.115, 0.07, 0.045], c, { n: 6, seg: 8, l: [1.05, 1.12, 0.9] }));
    const fx = i < 2 ? s * 0.045 : s * 0.1;
    for (const t of [-1, 0, 1]) g.add(limb(k, [[fx, -H + 0.03, 0.02], [fx + t * 0.055, -H + 0.022, 0.1], [fx + t * 0.07, -H + 0.018, 0.14]], [0.03, 0.022, 0.026], light, { seg: 6, flat: 0.7 }));
    x.body.add(at(g, px, H, z));
    return g;
  });
  const bubbles = new THREE.Group();
  for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2; bubbles.add(at(k.sph(0.026 + (i % 2) * 0.012, a, x.P(a, 1.3), 7), Math.sin(t) * 0.55, 0.32 + (i % 2) * 0.16, Math.cos(t) * 0.55)); }
  x.spin.push(bubbles);
  body.add(bubbles);
  return x.done({ head, jaw, extraLegs: legs, height: 0.65, hover: 0, kind: 'quadrupede', style: 'morso' });
}

// ─────────── goblin, troll ───────────

/** testa da goblin/troll: naso grosso, mascella sporgente, zanne; `R` la misura */
function ceffo(x: Ctx, R: number, c: string, o: { eye: string; nose: number; ear: number; tusk: number; jawW: number; brow: string }) {
  const { k } = x;
  const head = new THREE.Group();
  const T = testa(k, R, [[-0.85, 0.5, 0.5, 0.25, 0.78], [-0.5, 0.88, 0.8, 0.18, 0.93], [-0.1, 1.0, 0.95, 0.06, 1.02], [0.3, 0.98, 0.95, 0, 1.08], [0.65, 0.8, 0.8, -0.04, 1.14], [0.92, 0.42, 0.45, -0.06, 1.2]], c, 2.3);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.42 * R, y: 0.14 * R, w: 0.24 * R, h: 0.19 * R, c: o.eye, tilt: 0.3, brow: o.brow, browT: 0.15 * R, ei: 1.5 });
  const n = o.nose;
  head.add(k.loft([{ p: [0, 0.14 * R, 0.96 * R], w: 0.09 * R * n }, { p: [0, -0.08 * R, (1.02 + 0.18 * n) * R], w: 0.18 * R * n, l: 1.06 }, { p: [0, -0.26 * R, (1.02 + 0.22 * n) * R], w: 0.23 * R * n, d: 0.19 * R * n, l: 1.12 }, { p: [0, -0.4 * R, 1.08 * R], w: 0.16 * R * n, d: 0.12 * R * n, l: 0.75 }], mix(c, '#d08a60', 0.18), undefined, { seg: 8 }));
  for (const s of [-1, 1]) head.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.9 + t * o.ear) * R, (0.08 + (v - 0.5) * 0.72 * (1 - t) + t * o.ear * 0.3) * R, (-0.05 - t * o.ear * 0.42 + Math.sin(v * Math.PI) * 0.1 * (1 - t)) * R]; }, 4, 3, 0.13 * R, c, (u, v) => ((s > 0 ? u : 1 - u) < 0.6 && Math.abs(v - 0.5) < 0.3 ? 0.62 : 1.08))));
  const J = o.jawW;
  const jaw = group(k.loft([{ p: [0, -0.06 * R, -0.05 * R], w: 0.78 * R * J, d: 0.22 * R, l: 0.78 }, { p: [0, -0.06 * R, 0.4 * R], w: 0.72 * R * J, d: 0.24 * R }, { p: [0, -0.02 * R, 0.68 * R], w: 0.48 * R * J, d: 0.18 * R, l: 1.12 }], c, undefined, { seg: 9 }), k.loft([{ p: [0, 0.14 * R, 0.0], w: 0.55 * R * J, d: 0.05 * R }, { p: [0, 0.14 * R, 0.58 * R], w: 0.38 * R * J, d: 0.05 * R }], '#4a1418', undefined, { seg: 7 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.42 * R * J, 0.06 * R, 0.52 * R], [s * 0.5 * R * J, 0.06 * R + 0.3 * R * o.tusk, 0.62 * R], [s * 0.46 * R * J, 0.06 * R + 0.62 * R * o.tusk, 0.56 * R]], 0.12 * R, '#f0e6cc', { seg: 6 }));
  for (const u of [-0.16, 0.06, 0.24]) jaw.add(spike(k, [[u * R, 0.08 * R, 0.66 * R], [u * R, 0.18 * R, 0.68 * R], [u * R, 0.28 * R, 0.66 * R]], 0.06 * R, '#e0d4a8', { seg: 4 }));
  at(jaw, 0, -0.64 * R, 0.32 * R);
  head.add(jaw);
  return { head, jaw, T };
}

export function goblin(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const vest = '#6a4428', pants = '#3e2c20';
  // piccolo, ingobbito, testone e braccia lunghe
  const b = corpo(x, {
    legH: 0.36, hip: 0.12, leg: [0.095, 0.072, 0.07, 0.056], pants,
    torso: [[0.31, 0.16, 0.14, 0, 0.7], [0.4, 0.2, 0.18, 0.02, 0.85], [0.56, 0.215, 0.185, 0.03, 0.96], [0.72, 0.215, 0.17, 0.0, 1.06], [0.83, 0.17, 0.14, -0.02, 1.14], [0.9, 0.09, 0.09, 0.0, 1.1]],
    sh: [0.25, 0.76], arm: 0.56, armW: [0.082, 0.068, 0.052, 0.068, 0.05], skin: c, hand: 1.25, fwd: 0.05,
  });
  const { P, on } = b;
  // panciotto di cuoio aperto, bretella e cintura con le tasche
  body.add(k.geo(sheet((u, v) => { const ang = 0.55 + (1 - u) * (Math.PI * 2 - 1.1); const y = 0.42 + v * 0.42; const q = P.at(y); return [Math.sin(ang) * (q.w + 0.016), y - (v < 0.05 ? 0.012 * Math.cos(u * 40) : 0), q.z + Math.cos(ang) * (q.d + 0.016)]; }, 14, 4, 0.02, vest, (_u, v) => 0.72 + v * 0.45)));
  body.add(cinta(k, P, 0.36, 0.43, 0.022, LEATHER), k.loft([{ p: on(0, 0.395, 0.02), w: 0.04, d: 0.034, n: 4 }, { p: on(0, 0.395, 0.036), w: 0.036, d: 0.03, n: 4, l: 1.2 }], a, METAL, { seg: 8 }));
  for (const s of [-1, 1]) { const q = on(s * 0.14, 0.38, 0.045); body.add(k.loft([{ p: [q[0], q[1] - 0.07, q[2]], w: 0.032, d: 0.022, l: 0.75 }, { p: [q[0], q[1] - 0.02, q[2]], w: 0.045, d: 0.03 }, { p: [q[0], q[1] + 0.025, q[2]], w: 0.04, d: 0.026, l: 1.2 }], '#7a5434', undefined, { seg: 7 })); }
  // zaino da minatore con la coperta arrotolata e una pepita che spunta: è ciò che si vede da dietro
  body.add(k.loft([{ p: [0, 0.46, -0.24], w: 0.13, d: 0.075, n: 3, l: 0.75 }, { p: [0, 0.62, -0.26], w: 0.15, d: 0.095, n: 3 }, { p: [0, 0.76, -0.23], w: 0.13, d: 0.075, n: 3, l: 1.15 }], '#7a5434', undefined, { seg: 9 }), limb(k, [[-0.18, 0.8, -0.23], [0, 0.81, -0.24], [0.18, 0.8, -0.23]], [0.05, 0.055, 0.05], '#a8483a', { seg: 8, side: [0, 1, 0], l: [0.95, 1.1, 0.95] }));
  body.add(at(k.mesh(new THREE.DodecahedronGeometry(0.045), a, { ...METAL, emissive: a, ei: 0.35 }), 0.07, 0.72, -0.32));
  for (const l of [b.legL, b.legR]) { l.add(k.loft([{ p: [0, -0.335, -0.08], w: 0.055, d: 0.035, l: 0.8 }, { p: [0, -0.31, 0.02], w: 0.075, d: 0.055 }, { p: [0, -0.325, 0.12], w: 0.085, d: 0.042, l: 1.1 }, { p: [0, -0.32, 0.18], w: 0.05, d: 0.04, l: 1.25 }], '#5e4028', undefined, { seg: 8 }), k.loft([{ p: [0, -0.3, 0], w: 0.066 }, { p: [0, -0.22, 0], w: 0.082, l: 1.2 }], '#5e4028', undefined, { seg: 8 })); }
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) for (const y of [-0.42, -0.36]) g.add(k.loft([{ p: [s * 0.02, y - 0.022, 0.035], w: 0.066 }, { p: [s * 0.022, y + 0.018, 0.03], w: 0.072 }], '#b89a70', undefined, { seg: 8, a: 0.001, b: 0.001 }));
  const R = 0.2;
  const { head, jaw } = ceffo(x, R, c, { eye: '#ffe14a', nose: 1.15, ear: 1.25, tusk: 0.55, jawW: 0.9, brow: shade(c, 0.6) });
  // elmetto da minatore con la candela accesa
  head.add(k.loft([{ p: [0, 0.38 * R, -0.03 * R], w: 1.16 * R, d: 1.14 * R, l: 0.75 }, { p: [0, 0.46 * R, -0.03 * R], w: 1.14 * R, d: 1.12 * R, l: 1.1 }, { p: [0, 0.5 * R, -0.03 * R], w: 0.98 * R, d: 0.97 * R, l: 0.85 }, { p: [0, 0.82 * R, -0.04 * R], w: 0.82 * R, d: 0.82 * R }, { p: [0, 1.06 * R, -0.05 * R], w: 0.45 * R, d: 0.45 * R, l: 1.25 }], '#a86c34', METAL, { seg: 12, a: 0.001 }));
  head.add(at(k.cyl(0.03, 0.034, 0.02, '#8a8f9a', METAL, 8), 0, 0.72 * R, 0.86 * R, 0.5, 0, 0), k.loft([{ p: [0, 0.8 * R, 0.88 * R], w: 0.022 }, { p: [0, 1.25 * R, 0.86 * R], w: 0.018 }], '#efe6cc', undefined, { seg: 7 }), k.loft([{ p: [0, 1.28 * R, 0.86 * R], w: 0.008 }, { p: [0, 1.42 * R, 0.86 * R], w: 0.02 }, { p: [0, 1.75 * R, 0.86 * R], w: 0.002 }], '#ffd060', x.P('#ffb030', 1.9), { seg: 6 }));
  at(head, 0, 1.03, 0.1);
  body.add(head);
  // piccone
  const pick = group(limb(k, [[0, 0.14, 0], [0.008, -0.2, 0], [0, -0.48, 0]], [0.022, 0.02, 0.024], WOOD, { n: 4, seg: 7 }), limb(k, [[-0.27, -0.36, 0], [-0.14, -0.45, 0], [0, -0.47, 0], [0.14, -0.45, 0], [0.27, -0.36, 0]], [0.006, 0.026, 0.038, 0.026, 0.006], '#9aa2b0', { n: 8, m: METAL, seg: 6, side: [0, 0, 1], l: [1.25, 0.9, 1.25] }), k.loft([{ p: [0, -0.42, 0], w: 0.036 }, { p: [0, -0.5, 0], w: 0.036 }], shade(a, 0.75), METAL, { seg: 7 }));
  at(pick, 0, b.wristY - 0.06, 0.09, -Math.PI / 2.5, 0, 0);
  b.armR.add(pick);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 1.35, hover: 0, kind: 'umano', style: 'fendente', tip: punta(b.armR, pick) });
}

export function troll(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const boss = x.def.shape === 'boss-troll';
  const moss = '#5f9a34', dark = shade(c, 0.62), pale = mix(c, '#d8e0b0', 0.25);
  // montagna curva: gobba più alta della testa, braccia che arrivano alle ginocchia
  const b = corpo(x, {
    legH: 0.36, hip: 0.18, leg: [0.15, 0.115, 0.115, 0.095], pants: '#40301f',
    torso: [[0.31, 0.24, 0.2, 0, 0.66], [0.42, 0.33, 0.28, 0.03, 0.8], [0.6, 0.38, 0.33, 0.05, 0.92], [0.8, 0.39, 0.31, 0.0, 1.02], [0.98, 0.39, 0.29, -0.07, 1.1], [1.13, 0.31, 0.24, -0.11, 1.16], [1.21, 0.17, 0.14, -0.1, 1.2]],
    sh: [0.43, 0.96], arm: 0.78, armW: [0.15, 0.125, 0.09, 0.135, 0.095], skin: c, dark, hand: 1.85, bow: 0.06, fwd: 0.1, squad: 2.2,
  });
  const { P, on } = b;
  // pancia chiara, smagliature e cicatrice
  body.add(k.geo(sheet((u, v) => on((u - 0.5) * 0.46 * Math.sin((0.15 + v * 0.75) * Math.PI), 0.42 + v * 0.46, 0.012), 5, 6, 0.02, pale, (_u, v) => 0.78 + v * 0.35)));
  body.add(k.geo(ribbon([[-0.14, 0.82], [-0.02, 0.76], [0.1, 0.78]], 0.022, (px, y) => on(px, y, 0.012)[2], 0.01, '#a84a3c', 0.2, 0.2)));
  for (const px of [-0.1, -0.03, 0.05]) body.add(k.geo(ribbon([[px, 0.81 - Math.abs(px) * 0.1], [px + 0.015, 0.745]], 0.012, (q, y) => on(q, y, 0.012)[2], 0.014, '#2a1a14')));
  body.add(cinta(k, P, 0.36, 0.46, 0.028, '#6a4a2c'), k.loft([{ p: on(0, 0.41, 0.03), w: 0.07, d: 0.055, n: 4 }, { p: on(0, 0.41, 0.05), w: 0.06, d: 0.046, n: 4, l: 1.2 }], a, METAL, { seg: 8 }));
  stracci(x, body, 0.44, 0.3, '#6a4a2c', 0, 0.38, 0.29, { bow: 0.1 });
  stracci(x, body, 0.46, 0.28, '#5a3e26', 0, 0.38, -0.25, { bow: 0.1, back: true });
  // la gobba: massi e muschio che gli crescono addosso, con i funghi; dall'alto è la sua firma
  for (const [px, y, z, r, m] of [[-0.17, 1.12, -0.24, 0.15, 0], [0.16, 1.14, -0.25, 0.16, 1], [0.0, 1.2, -0.22, 0.13, 0], [-0.03, 0.98, -0.36, 0.17, 1], [0.27, 0.95, -0.27, 0.12, 0], [-0.28, 0.93, -0.27, 0.12, 1]] as const)
    body.add(k.loft([{ p: [px, y - r * 0.6, z], w: r * 0.75, l: 0.7 }, { p: [px, y, z], w: r, n: m ? 2 : 3.2 }, { p: [px, y + r * 0.55, z], w: r * 0.66, n: m ? 2 : 3.2, l: 1.2 }], m ? moss : '#8a8a84', undefined, { seg: m ? 8 : 6, spin: px * 9 }));
  for (const [px, y, z, h] of [[0.06, 1.3, -0.24, 0.09], [-0.12, 1.24, -0.32, 0.07], [0.25, 1.08, -0.33, 0.07]] as const) body.add(k.loft([{ p: [px, y - 0.03, z], w: 0.016 }, { p: [px, y + h * 0.6, z], w: 0.013 }], '#efe6cc', undefined, { seg: 6 }), k.loft([{ p: [px, y + h * 0.5, z], w: 0.045, l: 0.8 }, { p: [px, y + h * 0.75, z], w: 0.04 }, { p: [px, y + h, z], w: 0.014, l: 1.2 }], '#c8482e', undefined, { seg: 8 }));
  for (const l of [b.legL, b.legR]) piede(k, l, 0.36, 0.095, c, '#e8dcb8');
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) {
    g.add(k.loft([{ p: [s * 0.02, -0.62, 0.09], w: 0.112, l: 0.8 }, { p: [s * 0.04, -0.52, 0.07], w: 0.142, l: 1.15 }], LEATHER, undefined, { seg: 9, a: 0.001, b: 0.001 }));
    tufts(k, g, [[[s * 0.06, 0.12, -0.03], [s * 0.05, 0.07, -0.05], 0.06], [[s * 0.12, 0.05, 0.0], [s * 0.1, 0.02, -0.03], 0.055], [[s * 0.08, 0.06, -0.1], [s * 0.05, 0.02, -0.1], 0.055]], moss, shade(moss, 0.7));
  }
  const R = 0.2;
  const { head, jaw } = ceffo(x, R, c, { eye: '#ffd24a', nose: 1.45, ear: 0.7, tusk: 1, jawW: 1.15, brow: moss });
  if (boss) {
    // corona di zanne e di ferro, teschi al collo e mantello di pelle
    head.add(k.loft([{ p: [0, 0.62 * R, -0.04 * R], w: 0.93 * R, d: 0.92 * R, l: 0.8 }, { p: [0, 0.82 * R, -0.05 * R], w: 0.86 * R, d: 0.85 * R, l: 1.15 }], a, METAL, { seg: 12, a: 0.001 }));
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; const sx = Math.sin(t), cz = Math.cos(t); head.add(spike(k, [[sx * 0.84 * R, 0.74 * R, (cz * 0.84 - 0.05) * R], [sx * 1.0 * R, 1.15 * R, (cz * 1.0 - 0.05) * R], [sx * 0.92 * R, (i % 2 ? 1.45 : 1.8) * R, (cz * 0.92 - 0.05) * R]], 0.15 * R, i % 2 ? a : '#f0e6cc', { m: i % 2 ? METAL : undefined })); }
    const cape = new THREE.Group();
    cape.add(k.geo(sheet((u, v) => { const t = (0.5 - u) * 2; return [t * (0.42 + (1 - v) * 0.16), -(1 - v) * 0.86 + (v < 0.01 ? (Math.round(u * 8) % 2 ? 0.1 : 0) : 0), -Math.cos(t * 1.4) * (0.05 + (1 - v) * 0.1) + t * t * 0.1 - Math.cos(u * 25) * 0.02 * (1 - v)]; }, 8, 6, 0.025, '#5c3a26', (u, v) => (0.65 + v * 0.45) * (Math.cos(u * 25) > 0 ? 1.12 : 0.88))));
    at(cape, 0, 0.98, -0.37, 0.12, 0, 0);
    body.add(cape);
    x.sway.push(cape);
    for (let i = 0; i < 5; i++) { const t = -1 + i * 0.5; body.add(at(k.sph(0.055 - Math.abs(t) * 0.008, BONE, {}, 8), ...on(t * 0.22, 1.02 - (1 - t * t) * 0.1, 0.04))); for (const s of [-1, 1]) { const q = on(t * 0.22, 1.02 - (1 - t * t) * 0.1, 0.04); body.add(at(k.sph(0.013, '#1c1010', {}, 5), q[0] + s * 0.018, q[1] + 0.004, q[2] + 0.047)); } }
  }
  at(head, 0, 1.12, 0.17, 0.02, 0, 0);
  body.add(head);
  // mazza: un masso legato a un tronco con le cinghie
  const club = group(limb(k, [[0, 0.12, 0], [0.01, -0.14, 0], [0, -0.44, 0]], [0.04, 0.038, 0.05], WOOD, { n: 4, seg: 7 }), k.loft([{ p: [0, -0.38, 0], w: 0.1, n: 3, l: 0.75 }, { p: [0, -0.5, 0], w: 0.17, n: 3 }, { p: [0, -0.62, 0], w: 0.16, n: 3, l: 1.12 }, { p: [0, -0.72, 0], w: 0.09, n: 3, l: 1.25 }], '#8e8c86', undefined, { seg: 7 }));
  for (const y of [-0.46, -0.58]) club.add(k.loft([{ p: [0, y - 0.016, 0], w: 0.176, n: 3 }, { p: [0, y + 0.016, 0], w: 0.174, n: 3 }], LEATHER, undefined, { seg: 7, a: 0.001, b: 0.001 }));
  for (let i = 0; i < 6; i++) { const t = i * 2.1, y = -0.52 - (i % 3) * 0.06; club.add(spike(k, [[Math.cos(t) * 0.14, y, Math.sin(t) * 0.14], [Math.cos(t) * 0.2, y, Math.sin(t) * 0.2], [Math.cos(t) * 0.25, y, Math.sin(t) * 0.25]], 0.03, boss ? a : '#c8ccd4', { m: METAL })); }
  at(club, 0, b.wristY - 0.09, 0.15, -Math.PI / 2.6, 0, 0);
  b.armR.add(club);
  body.scale.setScalar(boss ? 2.1 : 1.45);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: boss ? 2.9 : 2, hover: 0, kind: 'umano', style: 'schianto', tip: punta(b.armR, club) });
}

// ─────────── non morti ───────────

export function ghoul(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const pale = mix(c, '#f0f0dc', 0.28), dark = shade(c, 0.55), rag = '#4e3a2e';
  // scheletrico e curvo: costole, vertebre, braccia lunghissime con gli artigli
  const b = corpo(x, {
    legH: 0.44, hip: 0.1, leg: [0.075, 0.05, 0.052, 0.036], dark: shade(c, 0.85),
    torso: [[0.4, 0.13, 0.1, -0.02, 0.7], [0.5, 0.125, 0.095, -0.015, 0.82], [0.6, 0.11, 0.085, 0.0, 0.88], [0.74, 0.17, 0.135, 0.03, 1], [0.88, 0.2, 0.145, 0.05, 1.1], [0.97, 0.15, 0.11, 0.075, 1.14], [1.03, 0.07, 0.065, 0.12, 1.1]],
    sh: [0.225, 0.9], arm: 0.72, armW: [0.066, 0.05, 0.042, 0.054, 0.036], skin: c, hand: 0, bow: 0.055, fwd: 0.1,
  });
  const { P } = b;
  // costole in rilievo: archi continui dallo sterno alla schiena, e la spina dorsale a creste
  for (let i = 0; i < 4; i++) { const y = 0.68 + i * 0.058; const q = P.at(y); for (const s of [-1, 1]) body.add(limb(k, Array.from({ length: 6 }, (_, j): V3 => { const t = 0.12 + (j / 5) * 2.5; return [s * Math.sin(t) * (q.w + 0.004), y - Math.sin(t) * 0.02 + (j > 3 ? 0.02 : 0), q.z + Math.cos(t) * (q.d + 0.004)]; }), [0.012, 0.016, 0.01], pale, { seg: 5, side: [0, 1, 0] })); }
  tufts(k, body, Array.from({ length: 7 }, (_, i) => { const y = 0.52 + i * 0.075; const q = P.at(y); return [[0, y, q.z - q.d + 0.01], [0, 0.035, -0.07], 0.036] as [V3, V3, number]; }), pale, dark);
  body.add(k.geo(sheet((u, v) => { const t = Math.PI - 0.55 + (u) * 1.1; const y = 0.6 + v * 0.36; const q = P.at(y); return [Math.sin(t) * (q.w + 0.008), y, q.z + Math.cos(t) * (q.d + 0.008)]; }, 4, 5, 0.01, dark)));
  body.add(cinta(k, P, 0.44, 0.5, 0.016, '#6a5638'));
  stracci(x, body, 0.28, 0.27, rag, 0, 0.46, 0.115, { bow: 0.05 });
  stracci(x, body, 0.3, 0.24, rag, 0, 0.46, -0.14, { bow: 0.05, back: true });
  for (const l of [b.legL, b.legR]) { l.add(at(k.sph(0.05, pale, {}, 7), 0, -0.21, 0.03)); piede(k, l, 0.44, 0.05, c, '#241a16'); }
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) {
    g.add(at(k.sph(0.045, pale, {}, 7), s * 0.066, -0.34, 0.005));
    g.add(k.loft([{ p: [0, -0.61, 0.1], w: 0.036 }, { p: [0, -0.68, 0.115], w: 0.052, d: 0.032 }, { p: [0, -0.72, 0.12], w: 0.046, d: 0.028 }], c, undefined, { seg: 7 }));
    for (const t of [-1, 0, 1]) g.add(limb(k, [[t * 0.034, -0.71, 0.12], [t * 0.05, -0.79, 0.145], [t * 0.05, -0.85, 0.13]], [0.016, 0.013, 0.011], c, { n: 4, seg: 5 }), spike(k, [[t * 0.05, -0.84, 0.132], [t * 0.052, -0.91, 0.125], [t * 0.048, -0.97, 0.085]], 0.014, '#2a201c', { seg: 4, tip: '#8a2a2a' }));
  }
  const R = 0.155;
  const head = new THREE.Group();
  const T = testa(k, R, [[-0.55, 0.5, 0.62, 0.42, 0.85], [-0.2, 0.86, 0.95, 0.2, 0.98], [0.15, 0.98, 1.0, 0.04, 1.04], [0.5, 1.0, 1.0, -0.08, 1.1], [0.85, 0.72, 0.74, -0.14, 1.16], [1.06, 0.36, 0.4, -0.18, 1.2]], c, 2.2);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.42 * R, y: 0.16 * R, w: 0.24 * R, h: 0.2 * R, c: a, tilt: 0.32, brow: dark, browT: 0.14 * R, socket: '#1c1214', dot: false });
  head.add(k.geo(decal([[0, -0.02 * R], [0.13 * R, -0.26 * R], [-0.13 * R, -0.26 * R]], T.surf, 0.007, '#1c1214')));
  for (const s of [-1, 1]) head.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.88 + t * 0.62) * R, (0.2 + (v - 0.5) * 0.6 * (1 - t) + t * 0.4) * R, (-0.1 - t * 0.4) * R]; }, 3, 2, 0.1 * R, c, (u) => ((s > 0 ? u : 1 - u) < 0.5 ? 0.7 : 1.1))));
  // ciocche unte che scendono dalla nuca
  tufts(k, head, [[[0, 0.98 * R, -0.35 * R], [0, 0.02, -0.12], 0.045], [[-0.06, 0.8 * R, -0.75 * R], [-0.03, -0.14, -0.08], 0.05], [[0.06, 0.8 * R, -0.75 * R], [0.03, -0.14, -0.08], 0.05], [[0, 0.6 * R, -1.0 * R], [0, -0.19, -0.05], 0.05]], '#2e2826', '#4a4440');
  for (let i = 0; i < 5; i++) head.add(spike(k, [[(i - 2) * 0.17 * R, -0.42 * R, (1.05 - Math.abs(i - 2) * 0.06) * R], [(i - 2) * 0.17 * R, -0.6 * R, (1.08 - Math.abs(i - 2) * 0.06) * R], [(i - 2) * 0.17 * R, (-0.72 - (i % 2 ? 0 : 0.14)) * R, (1.04 - Math.abs(i - 2) * 0.06) * R]], 0.07 * R, '#efe6cc', { seg: 4 }));
  const jaw = group(k.loft([{ p: [0, -0.02, 0.0], w: 0.62 * R, d: 0.14 * R, l: 0.8 }, { p: [0, -0.02, 0.6 * R], w: 0.5 * R, d: 0.16 * R }, { p: [0, -0.012, 0.92 * R], w: 0.32 * R, d: 0.12 * R, l: 1.12 }], c, undefined, { seg: 8 }), k.loft([{ p: [0, 0.004, 0.1 * R], w: 0.45 * R, d: 0.04 * R }, { p: [0, 0.004, 0.82 * R], w: 0.28 * R, d: 0.04 * R }], '#5a1218', undefined, { seg: 7 }));
  for (const t of [-0.2, 0, 0.2]) jaw.add(spike(k, [[t * R, 0.0, 0.88 * R], [t * R, 0.02, 0.92 * R], [t * R, 0.05, 0.9 * R]], 0.06 * R, '#e0d4b0', { seg: 4 }));
  at(jaw, 0, -0.66 * R, 0.12 * R);
  head.add(jaw);
  at(head, 0, 1.13, 0.17, 0.02, 0, 0);
  body.add(head);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 1.15, hover: 0, kind: 'umano', style: 'artiglio' });
}

export function annegato(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const pale = mix(c, '#e8f0d8', 0.32), dark = shade(c, 0.6), rag = '#5a553c';
  const b = corpo(x, {
    legH: 0.46, hip: 0.13, leg: [0.11, 0.09, 0.09, 0.078], pants: rag,
    torso: [[0.42, 0.2, 0.17, 0, 0.7], [0.54, 0.29, 0.26, 0.03, 0.84], [0.7, 0.33, 0.3, 0.06, 0.96], [0.86, 0.29, 0.25, 0.04, 1.04], [1.0, 0.25, 0.18, 0, 1.1], [1.09, 0.15, 0.13, 0.01, 1.12]],
    sh: [0.31, 0.97], arm: 0.68, armW: [0.095, 0.082, 0.068, 0.085, 0.07], skin: c, hand: 1.45, bow: 0.04, fwd: 0.12,
  });
  const { P, on } = b;
  // pancia gonfia e livida con le vene, camicia strappata aperta
  body.add(k.geo(sheet((u, v) => on((u - 0.5) * 0.4 * Math.sin((0.2 + v * 0.65) * Math.PI), 0.52 + v * 0.36, 0.01), 5, 5, 0.02, pale, (_u, v) => 0.8 + v * 0.3)));
  for (const [q0, q1] of [[[0.06, 0.62], [0.13, 0.74]], [[-0.03, 0.58], [-0.1, 0.7]], [[0.1, 0.78], [0.04, 0.86]]]) body.add(k.geo(ribbon([q0, [(q0[0] + q1[0]) / 2 + 0.02, (q0[1] + q1[1]) / 2], q1] as [number, number][], 0.013, (px, y) => on(px, y, 0.01)[2], 0.009, '#4a7a86', 0.8, 0.2)));
  body.add(k.geo(sheet((u, v) => { const t = 0.8 + (1 - u) * (Math.PI * 2 - 1.6); const y = 0.5 + v * 0.56 + (v < 0.01 ? (Math.round(u * 14) % 2 ? 0.07 : 0) : 0); const q = P.at(y); return [Math.sin(t) * (q.w + 0.018), y, q.z + Math.cos(t) * (q.d + 0.018)]; }, 14, 5, 0.018, rag, (u, v) => (0.7 + v * 0.42) * (Math.round(u * 14) % 2 ? 0.92 : 1.08))));
  // rete da pesca e alghe che gli pendono dalle spalle e dalla schiena
  for (const [px, f, l] of [[-0.2, 1, 0.34], [-0.1, 1, 0.24], [0.22, 1, 0.3], [-0.16, -1, 0.42], [0.0, -1, 0.5], [0.15, -1, 0.38]] as const) { const p = on(px, 0.99, 0.03, f); body.add(k.geo(sheet((u, v) => { const w = 0.026 * Math.sin((0.12 + v * 0.8) * Math.PI) + 0.008; const y = p[1] - (1 - v) * l; const q = on(px, Math.max(0.5, y), 0.035, f); return [px + (u - 0.5) * 2 * w * f + Math.sin(v * 7 + px * 20) * 0.015, y, q[2] + f * Math.sin(v * 5) * 0.008]; }, 1, 6, 0.006, a, (_u, v) => 0.75 + v * 0.7))); }
  body.add(cinta(k, P, 0.46, 0.52, 0.02, '#6a5230'));
  // catena alla caviglia con la palla di ferro
  for (const l of [b.legL, b.legR]) piede(k, l, 0.46, 0.078, c, '#5a6a48');
  b.legL.add(k.loft([{ p: [0, -0.39, 0], w: 0.1 }, { p: [0, -0.34, 0], w: 0.1, l: 1.2 }], IRON, METAL, { seg: 8 }), at(k.sph(0.095, IRON, METAL, 9), -0.06, -0.37, -0.33));
  for (let i = 0; i < 4; i++) b.legL.add(at(k.mesh(new THREE.TorusGeometry(0.024, 0.009, 4, 7), '#7a8090', METAL), -0.012 * i, -0.38 - Math.sin(i) * 0.01, -0.12 - i * 0.04, i % 2 ? 1.4 : 0.2, 0.3, 0));
  // cirripedi sulla spalla e granchietto
  const barn = (p: THREE.Object3D, q: V3, r: number, rz: number) => p.add(at(k.loft([{ p: [0, -0.01, 0], w: r }, { p: [0, r * 0.9, 0], w: r * 0.55, l: 1.15 }], '#d8d0b8', undefined, { seg: 6, b: -0.008 }), q[0], q[1], q[2], 0, 0, rz));
  for (const [q, r, z] of [[[-0.03, 0.08, 0.03], 0.035, 0.4], [[-0.07, 0.05, -0.02], 0.028, 0.8], [[-0.02, 0.075, -0.04], 0.026, 0.2]] as [V3, number, number][]) barn(b.armL, q, r, z);
  const crab = group(k.loft([{ p: [0, -0.012, 0], w: 0.05, d: 0.036, l: 0.8 }, { p: [0, 0.012, 0], w: 0.055, d: 0.04 }, { p: [0, 0.03, 0], w: 0.03, d: 0.024, l: 1.2 }], '#e0522c', undefined, { seg: 8 }));
  for (const s of [-1, 1]) { crab.add(limb(k, [[s * 0.04, 0.005, 0.02], [s * 0.075, 0.015, 0.035], [s * 0.065, 0.02, 0.07]], [0.01, 0.01, 0.02], '#f06a3a', { seg: 5 }), at(k.sph(0.01, '#141014', {}, 5), s * 0.018, 0.04, 0.03)); for (const z of [-0.02, 0.005]) crab.add(limb(k, [[s * 0.045, 0, z], [s * 0.08, 0.012, z * 1.5], [s * 0.095, -0.02, z * 1.8]], [0.007, 0.006, 0.003], '#c84420', { seg: 4 })); }
  b.armR.add(at(crab, 0.02, 0.1, 0.0, 0, 0.4, -0.15));
  const head = new THREE.Group();
  const R = 0.185;
  const T = testa(k, R, [[-0.8, 0.55, 0.55, 0.12, 0.8], [-0.5, 0.92, 0.86, 0.08, 0.93], [-0.1, 1.06, 1.0, 0.02, 1.02], [0.3, 1.0, 0.96, 0, 1.08], [0.65, 0.82, 0.82, -0.03, 1.12], [0.92, 0.42, 0.44, -0.05, 1.16]], c);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.4 * R, y: 0.1 * R, w: 0.23 * R, h: 0.23 * R, c: '#d8ffe8', tilt: -0.12, brow: dark, browT: 0.11 * R, socket: '#33505a', ei: 1.3, dot: false });
  for (const s of [-1, 1]) head.add(k.geo(decal(oval(s * 0.4 * R, -0.24 * R, 0.24 * R, 0.07 * R, 2, 8), T.surf, 0.007, '#54707a')));
  bocca(k, head, T.surf, -0.46 * R, 0.4 * R, 0.1 * R, 3, -1, '#1a1a1c', -0.25);
  // capelli bagnati incollati alla testa
  for (const [t, y1] of [[-1.3, -0.5], [-0.85, -0.1], [-0.35, 0.35], [0.25, 0.4], [0.8, 0.0], [1.3, -0.5], [2.2, -0.9], [3.1, -1.0], [-2.2, -0.9]] as const) head.add(limb(k, [[Math.sin(t) * 0.2 * R, 0.98 * R, (Math.cos(t) * 0.2 - 0.05) * R], [Math.sin(t) * 0.95 * R, 0.6 * R, Math.cos(t) * 0.95 * R], [Math.sin(t) * 1.1 * R, y1 * R, Math.cos(t) * 1.08 * R]], [0.05, 0.055, 0.012], '#2c3a30', { n: 5, seg: 5, flat: 0.45, side: [Math.cos(t), 0, -Math.sin(t)] }));
  const jaw = group(k.loft([{ p: [0, -0.02, 0.0], w: 0.55 * R, d: 0.14 * R, l: 0.8 }, { p: [0, -0.02, 0.62 * R], w: 0.45 * R, d: 0.15 * R, l: 1.05 }], c, undefined, { seg: 8 }));
  at(jaw, 0, -0.68 * R, 0.26 * R);
  head.add(jaw);
  at(head, 0, 1.24, 0.06, 0.12, 0, 0.12);
  body.add(head);
  const bubbles = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; bubbles.add(at(k.sph(0.018 + (i % 2) * 0.01, '#d8f4ff', { opacity: 0.45, emissive: '#6ac8e0', ei: 0.8 }, 5), Math.sin(t) * 0.42, 0.8 + (i % 3) * 0.25, Math.cos(t) * 0.38)); }
  x.spin.push(bubbles);
  body.add(bubbles);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 1.4, hover: 0, kind: 'umano', style: 'schianto' });
}

export function yeti(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const blue = '#3f7898', shadeC = mix(c, '#7a9cc0', 0.2);
  const b = corpo(x, {
    legH: 0.42, hip: 0.19, leg: [0.17, 0.14, 0.14, 0.12], dark: mix(c, '#7a9cc0', 0.2),
    torso: [[0.36, 0.28, 0.23, 0, 0.72], [0.5, 0.36, 0.29, 0.02, 0.84], [0.72, 0.39, 0.32, 0.03, 0.94], [0.96, 0.45, 0.34, -0.02, 1.02], [1.17, 0.45, 0.31, -0.07, 1.06], [1.32, 0.33, 0.24, -0.08, 1.08], [1.4, 0.18, 0.16, -0.05, 1.08]],
    sh: [0.48, 1.16], arm: 0.92, armW: [0.18, 0.155, 0.125, 0.16, 0.12], skin: c, hand: 2.1, handC: blue, bow: 0.07, fwd: 0.1, squad: 2.2,
  });
  const { on } = b;
  // petto nudo azzurro e pelliccia a ciocche: file di ciuffi che si sovrappongono come tegole
  body.add(k.geo(sheet((u, v) => on((u - 0.5) * 0.44 * Math.sin((0.2 + v * 0.62) * Math.PI), 0.72 + v * 0.42, 0.012), 5, 5, 0.02, blue, (_u, v) => 0.8 + v * 0.45)));
  const pelo: [V3, V3, number][] = [];
  for (const [y, n, len] of [[0.56, 7, 0.26], [0.88, 7, 0.28], [1.2, 6, 0.26]] as const) for (let i = 0; i < n; i++) {
    const t = 0.75 + (i / (n - 1)) * (Math.PI * 2 - 1.5);
    const q = b.P.at(y);
    pelo.push([[Math.sin(t) * q.w * 0.98, y, q.z + Math.cos(t) * q.d * 0.98], [Math.sin(t) * 0.05, -len, Math.cos(t) * 0.05], 0.16]);
  }
  tufts(k, body, pelo, c, shadeC);
  // spuntoni di ghiaccio sulle spalle e lungo la schiena: accesi, si vedono dall'alto
  const ice = { emissive: a, ei: 0.55, rough: 0.25 };
  for (const [px, y, z, h, r] of [[0, 1.36, -0.2, 0.32, 0.075], [-0.17, 1.32, -0.24, 0.26, 0.065], [0.18, 1.3, -0.23, 0.28, 0.065], [0.02, 1.16, -0.36, 0.24, 0.06], [-0.12, 1.05, -0.36, 0.17, 0.045]] as const) body.add(spike(k, [[px, y, z], [px * 1.1, y + h * 0.5, z - h * 0.3], [px * 1.25, y + h, z - h * 0.5]], r, mix(a, '#ffffff', 0.45), { m: ice, seg: 5 }));
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) {
    const w: [V3, V3, number][] = [];
    for (const [y, r, l] of [[-0.02, 0.16, 0.27], [-0.46, 0.14, 0.27]] as const) for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2 + y; w.push([[s * 0.05 + Math.sin(t) * r, y, 0.04 + Math.cos(t) * r], [Math.sin(t) * 0.05, -l, Math.cos(t) * 0.05], 0.15]); }
    tufts(k, g, w, c, shadeC);
    for (const [px, h] of [[0.04, 0.22], [0.13, 0.17]]) g.add(spike(k, [[s * px, 0.13, -0.03], [s * (px + 0.05), 0.13 + h * 0.5, -0.06], [s * (px + 0.06), 0.13 + h, -0.12]], 0.05, mix(a, '#ffffff', 0.45), { m: ice }));
  }
  for (const l of [b.legL, b.legR]) { piede(k, l, 0.42, 0.115, blue, '#e8f4ff'); tufts(k, l, Array.from({ length: 4 }, (_, i) => { const t = (i / 4) * Math.PI * 2 + 0.6; return [[Math.sin(t) * 0.11, -0.18, Math.cos(t) * 0.12], [Math.sin(t) * 0.04, -0.17, Math.cos(t) * 0.04], 0.13] as [V3, V3, number]; }), c, shadeC); }
  const head = new THREE.Group();
  const R = 0.2;
  const T = testa(k, R, [[-0.85, 0.5, 0.5, 0.24, 0.8], [-0.5, 0.86, 0.82, 0.16, 0.95], [-0.05, 0.98, 0.94, 0.04, 1.05], [0.4, 0.95, 0.9, -0.03, 1.1], [0.8, 0.62, 0.64, -0.08, 1.15]], blue);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.38 * R, y: 0.12 * R, w: 0.2 * R, h: 0.16 * R, c: '#c8f0ff', tilt: 0.3, brow: '#f4f8ff', browT: 0.16 * R });
  head.add(k.loft([{ p: [0, 0.0, 0.94 * R], w: 0.14 * R }, { p: [0, -0.2 * R, 1.06 * R], w: 0.2 * R, d: 0.12 * R, l: 0.8 }], shade(blue, 0.7), undefined, { seg: 7 }));
  tufts(k, head, [...raggiera(7, 0.92 * R, 0.05 * R, -0.08 * R, 0.09, -0.15, 0.0, 0.14, 0.95, Math.PI * 2 - 0.95), ...raggiera(5, 0.6 * R, 0.62 * R, -0.05 * R, 0.09, 0.04, -0.04, 0.13), [[0, 0.8 * R, 0.1 * R], [0, 0.13, -0.08], 0.08], [[-0.05, 0.75 * R, 0.4 * R], [-0.02, 0.06, 0.05], 0.06], [[0.05, 0.75 * R, 0.4 * R], [0.02, 0.06, 0.05], 0.06]], c, shadeC);
  for (const s of [-1, 1]) head.add(spike(k, [[s * 0.62 * R, 0.62 * R, -0.05 * R], [s * 1.2 * R, 1.0 * R, -0.1 * R], [s * 1.15 * R, 1.65 * R, 0.05 * R]], 0.05, '#d8c8a0', { seg: 6, tip: '#fff8e8' }));
  const jaw = group(k.loft([{ p: [0, -0.02, 0], w: 0.62 * R, d: 0.17 * R, l: 0.8 }, { p: [0, -0.02, 0.55 * R], w: 0.5 * R, d: 0.17 * R, l: 1.05 }], blue, undefined, { seg: 8 }), k.loft([{ p: [0, 0.012, 0.05 * R], w: 0.42 * R, d: 0.05 * R }, { p: [0, 0.012, 0.55 * R], w: 0.32 * R, d: 0.05 * R }], '#1a2a3a', undefined, { seg: 7 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.32 * R, 0.0, 0.58 * R], [s * 0.36 * R, 0.05, 0.64 * R], [s * 0.34 * R, 0.1, 0.6 * R]], 0.018, '#ffffff'));
  tufts(k, jaw, [[[0, -0.04, 0.4 * R], [0, -0.15, 0.03], 0.075], [[-0.06, -0.035, 0.3 * R], [-0.02, -0.11, 0.02], 0.06], [[0.06, -0.035, 0.3 * R], [0.02, -0.11, 0.02], 0.06]], c, shadeC);
  at(jaw, 0, -0.66 * R, 0.3 * R);
  head.add(jaw);
  at(head, 0, 1.44, 0.14);
  body.add(head);
  const snow = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; snow.add(at(k.mesh(new THREE.OctahedronGeometry(0.026), '#ffffff', { emissive: a, ei: 0.9 }), Math.sin(t) * 0.72, 0.5 + (i % 3) * 0.36, Math.cos(t) * 0.72)); }
  x.spin.push(snow);
  body.add(snow);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 1.8, hover: 0, kind: 'umano', style: 'schianto' });
}

export function sciamano(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const robe = '#3e2650', trim = '#c8b078';
  const leg = (s: number) => { const g = group(limb(k, [[0, 0.04, 0], [0, -0.12, 0.005], [0, -0.26, 0]], [0.07, 0.055, 0.045], c, { seg: 7 })); piede(k, g, 0.3, 0.05, c, '#2a2020'); return at(g, s * 0.1, 0.3, 0); };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // veste a campana con le pieghe, orlo ricamato e mantellina di pelo
  const P = profile([{ y: 0.12, w: 0.31, d: 0.28 }, { y: 0.35, w: 0.25, d: 0.22 }, { y: 0.55, w: 0.2, d: 0.17 }, { y: 0.72, w: 0.21, d: 0.16 }, { y: 0.8, w: 0.12, d: 0.11 }]);
  body.add(k.loft([{ p: [0, 0.1, 0], w: 0.32, d: 0.29, f: 0.06, c: trim, l: 0.85 }, { p: [0, 0.145, 0], w: 0.315, d: 0.285, f: 0.06, c: trim, l: 1.1 }, { p: [0, 0.15, 0], w: 0.305, d: 0.275, f: 0.06, l: 0.65 }, { p: [0, 0.35, 0], w: 0.255, d: 0.225, f: 0.04, l: 0.85 }, { p: [0, 0.55, 0], w: 0.2, d: 0.17, l: 1 }, { p: [0, 0.72, 0], w: 0.21, d: 0.16, l: 1.15 }, { p: [0, 0.82, 0.01], w: 0.1, d: 0.09, l: 1.1 }], robe, undefined, { seg: 18, folds: 9, a: -0.05 }));
  body.add(cinta(k, P, 0.48, 0.55, 0.016, '#6a4a2c'));
  // rune accese sulla veste, davanti e dietro
  const run = x.P(a, 1.5);
  for (const f of [1, -1]) for (const [px, y] of [[-0.1, 0.3], [0, 0.25], [0.1, 0.3]] as const) { const g = k.geo(ribbon([[px - 0.02, y - 0.04], [px, y + 0.03], [px + 0.02, y - 0.04]], 0.013, (q, yy) => onProfile(P, q, yy)[2] + 0.014, 0.008, a, 0.7, 0.7), run); if (f < 0) g.rotation.y = Math.PI; body.add(g); }
  body.add(k.loft([{ p: [0, 0.6, 0], w: 0.29, d: 0.235, f: 0.08, l: 0.65 }, { p: [0, 0.68, 0], w: 0.275, d: 0.215, f: 0.08, l: 0.95 }, { p: [0, 0.78, 0], w: 0.19, d: 0.16, f: 0.05, l: 1.2 }], '#8a7a68', undefined, { seg: 22, folds: 11, a: 0.001 }));
  // penne e ossa sulla schiena: un ventaglio che spunta dietro la testa
  for (let i = 0; i < 7; i++) { const t = -1.05 + (i / 6) * 2.1; const L = 0.42 + (i === 3 ? 0.1 : i % 2 ? 0.05 : 0); body.add(k.geo(sheet((u, v) => { const w = 0.034 * Math.sin(Math.min(1, 0.15 + v * 0.95) * Math.PI) + 0.004; const r = 0.08 + v * L; return [Math.sin(t) * r + (u - 0.5) * 2 * w * Math.cos(t), 0.66 + Math.cos(t) * r - (u - 0.5) * 2 * w * Math.sin(t), -0.2 - v * 0.1]; }, 2, 4, 0.01, i % 2 ? a : '#2c2436', (_u, v) => (v > 0.75 ? '#efe2c0' : 0.8 + v * 0.5)))); }
  const neck = Array.from({ length: 7 }, (_, i): V3 => { const t = -1.1 + (i / 6) * 2.2; return [Math.sin(t) * 0.17, 0.73 - Math.cos(t) * 0.07, 0.03 + Math.cos(t) * 0.19]; });
  body.add(limb(k, neck, [0.008, 0.008], LEATHER, { seg: 4, side: [0, 1, 0] }));
  for (const i of [1, 2, 3, 4, 5]) body.add(spike(k, [neck[i], [neck[i][0], neck[i][1] - 0.04, neck[i][2] + 0.015], [neck[i][0], neck[i][1] - 0.085, neck[i][2] + 0.008]], 0.018, BONE));
  const arm = (s: number) => {
    const g = group(k.loft([{ p: [0, -0.29, 0.03], w: 0.092, l: 0.7 }, { p: [s * 0.012, -0.16, 0], w: 0.07, l: 0.95 }, { p: [0, -0.02, 0], w: 0.07, l: 1.12 }, { p: [-s * 0.02, 0.05, 0], w: 0.05, l: 1.2 }], robe, undefined, { seg: 8, a: -0.04 }), k.loft([{ p: [0, -0.3, 0.032], w: 0.096 }, { p: [0, -0.27, 0.028], w: 0.092, l: 1.2 }], trim, undefined, { seg: 8, a: -0.02, b: 0.001 }), at(hand(k, s, 0, c, undefined, 1.15), 0, -0.3, 0.035));
    return at(g, s * 0.24, 0.72, 0.02);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // maschera d'osso dipinta sopra il muso verde, corna e orecchie lunghe
  const head = new THREE.Group();
  const R = 0.19;
  const T = testa(k, R, [[-0.85, 0.5, 0.5, 0.15, 0.8], [-0.4, 0.9, 0.86, 0.06, 0.95], [0.1, 1.02, 0.98, 0, 1.03], [0.55, 0.88, 0.88, -0.03, 1.1], [0.9, 0.45, 0.48, -0.05, 1.16]], c);
  head.add(T.mesh);
  const M = (px: number, y: number) => T.surf(px, y) + 0.032;
  head.add(k.geo(sheet((u, v) => { const y = (-0.85 + v * 1.6) * R; const w = (0.42 + Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62) * 0.42) * R; const px = (u - 0.5) * 2 * w; return [px, y, M(px, y) + (Math.abs(u - 0.5) < 0.2 ? 0.02 * Math.sin(v * Math.PI) : 0)]; }, 6, 7, 0.024, '#e6dcc4', (_u, v) => 0.78 + v * 0.35)));
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.36 * R, 0.14 * R, 0.2 * R, 0.17 * R, 2.4, 9, s * 0.3), M, 0.012, '#140c14')), k.geo(decal(oval(s * 0.36 * R, 0.14 * R, 0.12 * R, 0.09 * R, 2, 8, s * 0.3), M, 0.018, a), x.P(a, 1.9)));
    for (const dy of [0, 0.17]) head.add(k.geo(ribbon((s > 0 ? [[0.22, -0.2 - dy], [0.42, -0.16 - dy], [0.6, -0.08 - dy]] : [[-0.6, -0.08 - dy], [-0.42, -0.16 - dy], [-0.22, -0.2 - dy]]).map(([p, q]) => [p * R, q * R]), 0.08 * R, M, 0.011, '#c02a2a')));
    head.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.92 + t * 1.15) * R, (0.05 + (v - 0.5) * 0.62 * (1 - t) + t * 0.42) * R, (-0.1 - t * 0.4) * R]; }, 4, 2, 0.1 * R, c, (u, v) => ((s > 0 ? u : 1 - u) < 0.6 && v === 0.5 ? 0.62 : 1.05))));
    head.add(spike(k, [[s * 0.55 * R, 0.72 * R, 0.1 * R], [s * 1.2 * R, 1.15 * R, 0.05 * R], [s * 1.45 * R, 2.0 * R, 0.2 * R]], 0.05, '#4a3a34', { seg: 7, tip: trim }));
  }
  head.add(k.geo(ribbon([[0, 0.72 * R], [0, -0.1 * R]], 0.1 * R, (p, q) => M(p, q) + 0.018, 0.008, '#c02a2a', 0.8, 0.3)));
  for (let i = 0; i < 5; i++) head.add(k.geo(decal([[(i - 2) * 0.13 * R - 0.05 * R, -0.52 * R], [(i - 2) * 0.13 * R + 0.05 * R, -0.52 * R], [(i - 2) * 0.13 * R, -0.72 * R]], M, 0.012, '#140c14')));
  at(head, 0, 0.98, 0.05, -0.08, 0, 0);
  body.add(head);
  // bastone nodoso con la sfera d'anima stretta fra gli artigli, davanti a lui
  const staff = group(limb(k, [[0, 0.4, 0], [0.015, 0.1, 0], [-0.01, -0.2, 0], [0, -0.42, 0]], [0.022, 0.022, 0.026, 0.02], WOOD, { n: 6, seg: 7 }));
  for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; staff.add(spike(k, [[Math.cos(t) * 0.015, 0.36, Math.sin(t) * 0.015], [Math.cos(t) * 0.085, 0.45, Math.sin(t) * 0.085], [Math.cos(t) * 0.06, 0.6, Math.sin(t) * 0.06]], 0.022, WOOD)); }
  staff.add(at(k.sph(0.062, a, x.P(a, 1.4), 9), 0, 0.51, 0));
  for (const s of [-1, 1]) staff.add(k.loft([{ p: [s * 0.02, 0.34, 0.01], w: 0.004 }, { p: [s * 0.05, 0.27, 0.02], w: 0.016, d: 0.005 }, { p: [s * 0.06, 0.19, 0.02], w: 0.003 }], '#efe2c0', undefined, { seg: 5 }));
  at(staff, 0, -0.32, 0.08, 0.25, 0, 0);
  armR.add(staff);
  const orbit = new THREE.Group();
  for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2; orbit.add(at(k.mesh(new THREE.OctahedronGeometry(0.028).scale(0.6, 1.5, 0.6), a, x.P(a, 1.8)), Math.sin(t) * 0.52, 0.6 + (i % 2) * 0.22, Math.cos(t) * 0.52)); }
  x.spin.push(orbit);
  body.add(orbit);
  return x.done({ legL, legR, armL, armR, head, height: 1.15, hover: 0, kind: 'umano', style: 'incanto' });
}

/** Cranio grande con la mandibola che batte: orbite profonde, zigomi, denti veri. */
export function cranio(x: Ctx, r: number, col: string, eyeCol: string, ei = 1.8) {
  const { k } = x;
  const g = new THREE.Group();
  const T = testa(k, r, [[-0.62, 0.42, 0.5, 0.3, 0.78], [-0.36, 0.62, 0.7, 0.2, 0.9], [-0.05, 0.92, 0.92, 0.05, 1], [0.3, 1.02, 1.04, -0.05, 1.05], [0.68, 0.84, 0.88, -0.08, 1.1], [0.95, 0.42, 0.48, -0.1, 1.14]], col, 2.2);
  g.add(T.mesh);
  for (const s of [-1, 1]) {
    g.add(k.geo(decal(oval(s * 0.36 * r, 0.08 * r, 0.27 * r, 0.25 * r, 2.4, 10, s * 0.2), T.surf, 0.006, '#140c0e')));
    g.add(k.geo(decal(oval(s * 0.35 * r, 0.07 * r, 0.12 * r, 0.12 * r, 2, 7), T.surf, 0.013, eyeCol), x.P(eyeCol, ei)));
    // zigomo e arcata
    g.add(limb(k, [[s * 0.42 * r, -0.26 * r, 0.8 * r], [s * 0.72 * r, -0.2 * r, 0.58 * r], [s * 0.88 * r, -0.05 * r, 0.2 * r]], [0.08 * r, 0.1 * r, 0.06 * r], col, { seg: 5 }));
    g.add(limb(k, [[s * 0.1 * r, 0.32 * r, 1.0 * r], [s * 0.4 * r, 0.42 * r, 0.93 * r], [s * 0.74 * r, 0.32 * r, 0.66 * r]], [0.07 * r, 0.09 * r, 0.05 * r], mix(col, '#ffffff', 0.15), { seg: 5 }));
  }
  g.add(k.geo(decal([[0, -0.12 * r], [0.12 * r, -0.36 * r], [-0.12 * r, -0.36 * r]], T.surf, 0.008, '#140c0e')));
  const teeth = (p: THREE.Object3D, n: number, y: number, h: number, z: number) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 2; p.add(at(k.box(0.13 * r, h * r, 0.09 * r, mix(col, '#ffffff', 0.4)), u * 0.36 * r, y * r, (z - u * u * 0.16) * r)); } };
  teeth(g, 6, -0.62, 0.17, 0.84);
  const jaw = group(limb(k, [[-0.62 * r, 0.12 * r, -0.35 * r], [-0.52 * r, -0.12 * r, 0.25 * r], [-0.25 * r, -0.16 * r, 0.62 * r], [0.25 * r, -0.16 * r, 0.62 * r], [0.52 * r, -0.12 * r, 0.25 * r], [0.62 * r, 0.12 * r, -0.35 * r]], [0.07 * r, 0.13 * r, 0.14 * r, 0.14 * r, 0.13 * r, 0.07 * r], col, { n: 9, seg: 6, side: [0, 1, 0], l: [0.85, 1, 0.85] }));
  teeth(jaw, 5, 0.0, 0.15, 0.68);
  at(jaw, 0, -0.76 * r, 0.12 * r);
  g.add(jaw);
  return { g, jaw, T };
}

/** Osso lungo: sottile in mezzo e con le teste ai capi. */
const osso = (k: Kit, a: V3, b: V3, w: number, c: string) => {
  const m = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return k.loft([{ p: m(0), w: w * 1.35 }, { p: m(0.14), w: w * 1.2, l: 1.05 }, { p: m(0.3), w: w * 0.72 }, { p: m(0.72), w: w * 0.7, l: 0.92 }, { p: m(0.88), w: w * 1.2 }, { p: m(1), w: w * 1.25, l: 0.95 }], c, undefined, { seg: 6 });
};
/** mano di ossa con tre dita */
const manoOssa = (k: Kit, g: THREE.Object3D, y: number, z: number, c: string) => {
  g.add(k.loft([{ p: [0, y, z], w: 0.024 }, { p: [0, y - 0.045, z + 0.008], w: 0.04, d: 0.02 }], c, undefined, { seg: 6 }));
  for (const t of [-1, 0, 1]) g.add(limb(k, [[t * 0.026, y - 0.045, z + 0.01], [t * 0.034, y - 0.085, z + 0.035], [t * 0.03, y - 0.105, z + 0.055]], [0.012, 0.01, 0.007], c, { seg: 4 }));
};

export function scheletro(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const archer = x.def.shape === 'arciere';
  const eye = archer ? '#b6ff5a' : '#ff8a3a';
  const lo = shade(c, 0.72);
  const L = 0.5;
  const leg = (s: number) => { const g = group(osso(k, [0, 0.0, 0], [s * 0.01, -L * 0.48, 0.02], 0.036, c), at(k.sph(0.036, c, {}, 7), s * 0.01, -L * 0.49, 0.026), osso(k, [s * 0.01, -L * 0.5, 0.02], [0, -L * 0.92, 0], 0.03, c)); g.add(k.loft([{ p: [0, -L + 0.03, -0.045], w: 0.03, d: 0.024 }, { p: [0, -L + 0.032, 0.03], w: 0.04, d: 0.024 }, { p: [0, -L + 0.02, 0.12], w: 0.05, d: 0.016, l: 1.1 }], c, undefined, { seg: 6 })); return at(g, s * 0.095, L, 0); };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // bacino, colonna a vertebre e gabbia toracica ad archi continui
  body.add(k.loft([{ p: [0, 0.47, 0], w: 0.06, d: 0.045, l: 0.75 }, { p: [0, 0.52, 0], w: 0.12, d: 0.065 }, { p: [0, 0.565, -0.01], w: 0.13, d: 0.055, l: 1.1 }], c, undefined, { seg: 9 }));
  body.add(k.loft(Array.from({ length: 11 }, (_, i) => ({ p: [0, 0.55 + i * 0.045, -0.03 - Math.sin((i / 10) * Math.PI) * 0.025] as V3, w: i % 2 ? 0.032 : 0.02, l: i % 2 ? 1.1 : 0.7 })), c, undefined, { seg: 6 }));
  body.add(k.loft([{ p: [0, 0.72, 0.105], w: 0.014 }, { p: [0, 0.8, 0.12], w: 0.024, d: 0.014 }, { p: [0, 0.94, 0.095], w: 0.028, d: 0.016, l: 1.1 }], c, undefined, { seg: 6 }));
  for (let i = 0; i < 5; i++) { const y = 0.71 + i * 0.054; const w = [0.125, 0.15, 0.16, 0.15, 0.12][i]; for (const s of [-1, 1]) body.add(limb(k, [[0.0, y + 0.025, -0.05], [s * w * 0.75, y + 0.03, -0.075], [s * w, y + 0.0, 0.0], [s * w * 0.72, y - 0.018, 0.085], [s * 0.018, y + 0.005, 0.112]], [0.014, 0.018, 0.018, 0.013], i % 2 ? c : mix(c, '#ffffff', 0.12), { n: 6, seg: 5, side: [0, 1, 0] })); }
  // ombra dentro la gabbia: si leggono le costole anche da lontano
  body.add(k.loft([{ p: [0, 0.69, 0], w: 0.085, d: 0.05 }, { p: [0, 0.82, 0.005], w: 0.118, d: 0.065 }, { p: [0, 0.95, 0], w: 0.08, d: 0.05 }], '#1e1618', undefined, { seg: 8 }));
  for (const s of [-1, 1]) body.add(limb(k, [[0, 0.965, 0.075], [s * 0.1, 0.99, 0.05], [s * 0.2, 0.97, 0]], [0.014, 0.018, 0.024], c, { seg: 5, side: [0, 1, 0] }), k.geo(sheet((u, v) => { const t = s > 0 ? 1 - u : u; return [s * (0.05 + t * 0.12 * (0.5 + v * 0.5)), 0.8 + v * 0.16, -0.105 - t * 0.0]; }, 2, 2, 0.014, lo)));
  const arm = (s: number) => { const g = group(at(k.sph(0.042, c, {}, 7), 0, 0, 0), osso(k, [0, -0.01, 0], [s * 0.025, -0.24, -0.01], 0.029, c), at(k.sph(0.03, c, {}, 6), s * 0.025, -0.25, -0.01), osso(k, [s * 0.022, -0.26, -0.008], [0, -0.45, 0.03], 0.024, c)); manoOssa(k, g, -0.45, 0.03, c); return at(g, s * 0.215, 0.955, 0); };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  const P = profile([{ y: 0.44, w: 0.13, d: 0.08 }, { y: 0.6, w: 0.13, d: 0.08 }]);
  body.add(cinta(k, P, 0.545, 0.595, 0.012, LEATHER), k.loft([{ p: [0, 0.57, 0.088], w: 0.03, d: 0.026, n: 4 }, { p: [0, 0.57, 0.1], w: 0.026, d: 0.022, n: 4, l: 1.2 }], '#b09050', METAL, { seg: 8 }));
  stracci(x, body, 0.25, 0.24, archer ? shade(a, 1.2) : '#6a4a34', 0, 0.55, 0.095, { bow: 0.05 });
  stracci(x, body, 0.26, 0.22, archer ? a : '#5a3e2c', 0, 0.55, -0.095, { bow: 0.05, back: true });
  const head = new THREE.Group();
  const sk = cranio(x, 0.16, c, eye);
  head.add(sk.g);
  at(head, 0, 1.18, 0.03);
  body.add(head);
  body.add(k.loft([{ p: [0, 0.98, -0.02], w: 0.026 }, { p: [0, 1.08, 0.0], w: 0.024 }], c, undefined, { seg: 6 }));
  if (archer) {
    // cappuccio logoro, mantellina, mantello strappato, faretra e arco d'osso
    const cl = mix(a, '#5a7a44', 0.35);
    head.add(k.geo(sheet((u, v) => { const t = 0.85 + (1 - u) * (Math.PI * 2 - 1.7) - Math.max(0, v - 0.7) * 0; const f = 1.05 - Math.max(0, v - 0.62) * 1.9; const t2 = f + (1 - u) * (Math.PI * 2 - f * 2); void t; const y = -0.16 + v * 0.36; const r = v > 0.75 ? 0.2 * Math.sqrt(Math.max(0.08, 1 - Math.pow((v - 0.75) / 0.27, 2))) : 0.2 + (v < 0.15 ? 0.015 : 0); return [Math.sin(t2) * r, y, Math.cos(t2) * r * 1.08 - 0.015 - Math.sin((1 - u) * Math.PI) * 0.03]; }, 12, 6, 0.016, cl, (u, v) => (0.68 + v * 0.5) * (0.92 + 0.1 * Math.cos(u * 25)))));
    head.add(limb(k, [[0, 0.17, -0.1], [0, 0.18, -0.24], [0, 0.08, -0.33]], [0.12, 0.075, 0.012], cl, { n: 4, seg: 7 }));
    body.add(k.loft([{ p: [0, 0.8, 0], w: 0.29, d: 0.21, f: 0.07, l: 0.65 }, { p: [0, 0.9, 0], w: 0.255, d: 0.18, f: 0.04, l: 0.9 }, { p: [0, 1.03, 0], w: 0.12, d: 0.12, l: 1.2 }], cl, undefined, { seg: 16, folds: 8, a: 0.001 }));
    const cape = stracci(x, body, 0.42, 0.68, cl, 0, 0.94, -0.17, { bow: 0.1, back: true, flare: 0.25, rag: 0.3 });
    cape.rotation.x = 0.12;
    const q = group(limb(k, [[0, -0.18, 0], [0, 0.05, 0], [0, 0.17, 0]], [0.04, 0.05, 0.058], '#7a5434', { seg: 7 }));
    for (const [px, z] of [[-0.02, 0.01], [0.022, -0.01], [0.0, 0.026]]) { q.add(at(k.box(0.01, 0.2, 0.01, '#a08050'), px, 0.22, z)); for (const r of [0, 1.57]) q.add(at(k.box(0.004, 0.07, 0.034, r ? '#e8ffc0' : '#9ad05a'), px, 0.3, z, 0, r, 0)); }
    body.add(at(q, 0.11, 0.86, -0.24, -0.1, 0, -0.4));
    const bow = new THREE.Group();
    for (const s of [1, -1]) bow.add(limb(k, [[0, 0, 0.02], [0, s * 0.16, 0.05], [0, s * 0.3, -0.02], [0, s * 0.36, 0.02]], [0.02, 0.018, 0.013, 0.006], BONE, { n: 6, seg: 6 }));
    bow.add(at(k.box(0.007, 0.62, 0.007, '#e8e0c8'), 0, 0, -0.022), k.loft([{ p: [0, -0.05, 0.02], w: 0.025 }, { p: [0, 0.05, 0.02], w: 0.025 }], LEATHER, undefined, { seg: 6 }));
    at(bow, 0, -0.51, 0.07, -0.25, 0, 0);
    armL.add(bow);
    return x.done({ legL, legR, armL, armR, head, jaw: sk.jaw, height: 1.32, hover: 0, kind: 'umano', style: 'tiro' });
  }
  // cotta sbrindellata su una spalla, spallaccio, spada arrugginita e scudo tondo a doghe
  const on = (px: number, y: number, l = 0, f = 1): V3 => onProfile(profile([{ y: 0.55, w: 0.13, d: 0.09 }, { y: 0.8, w: 0.165, d: 0.115 }, { y: 1.0, w: 0.17, d: 0.09 }]), px, y, l, f);
  for (const f of [1, -1]) body.add(cinghia(k, on, 0.13, 0.96, -0.12, 0.6, 0.05, '#6a4a30', 0.014, f));
  const pad = group(k.loft([{ p: [0, -0.05, 0], w: 0.085, d: 0.095, l: 0.75 }, { p: [0, 0.0, 0], w: 0.1, d: 0.11 }, { p: [0, 0.055, 0], w: 0.055, d: 0.065, l: 1.25 }], '#8a6248', METAL, { seg: 8, a: 0.001 }), spike(k, [[0, 0.05, 0], [0.02, 0.1, 0], [0.035, 0.16, 0]], 0.022, '#c0c6d0', { m: METAL }));
  armR.add(at(pad, 0.01, 0.01, 0, 0, 0, -0.3));
  const sword = group(k.loft([[-0.06, 0.026], [-0.2, 0.03], [-0.42, 0.026], [-0.54, 0.006]].map(([y, w], i) => ({ p: [i === 2 ? 0.006 : 0, y, 0] as V3, w, d: 0.009, l: i % 2 ? 1.1 : 0.85 })), '#b09a8c', METAL, { seg: 4, spin: Math.PI / 4 }), limb(k, [[-0.075, -0.06, 0], [0, -0.045, 0], [0.075, -0.06, 0]], [0.013, 0.017, 0.013], '#a07a3a', { m: METAL, seg: 5 }), k.loft([{ p: [0, -0.05, 0], w: 0.017 }, { p: [0, 0.06, 0], w: 0.017 }], LEATHER, undefined, { seg: 6 }), at(k.sph(0.024, '#a07a3a', METAL, 6), 0, 0.075, 0));
  at(sword, 0, -0.51, 0.06, -Math.PI / 2.5, 0, 0);
  armR.add(sword);
  const sh = new THREE.Group();
  sh.add(k.loft([{ p: [0, 0, 0], w: 0.19, l: 0.8 }, { p: [0, 0, 0.03], w: 0.165, l: 1.05 }], '#8a5a34', undefined, { seg: 14, side: [1, 0, 0], a: 0.004, b: 0.02 }), at(k.mesh(new THREE.TorusGeometry(0.183, 0.018, 5, 16), '#8a8f9a', METAL), 0, 0, 0.018), k.loft([{ p: [0, 0, 0.03], w: 0.062 }, { p: [0, 0, 0.07], w: 0.045, l: 1.2 }], '#8a8f9a', METAL, { seg: 9, b: 0.02 }));
  for (const px of [-0.1, -0.035, 0.035, 0.1]) sh.add(at(k.box(0.007, 0.3 - Math.abs(px) * 0.7, 0.008, '#4a2c1a'), px, 0, 0.038));
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; sh.add(at(k.sph(0.015, '#d8dce4', METAL, 5), Math.cos(t) * 0.183, Math.sin(t) * 0.183, 0.036)); }
  at(sh, -0.03, -0.38, 0.09, 0, -0.35, 0);
  armL.add(sh);
  return x.done({ legL, legR, armL, armR, head, jaw: sk.jaw, height: 1.3, hover: 0, kind: 'umano', style: 'fendente', tip: punta(armR, sword) });
}

export function mummia(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const lo = shade(c, 0.74), hi = mix(c, '#ffffff', 0.25), gold = '#e0ac34', blue = '#2c5aa8';
  // un corpo solo fasciato: ogni giro di benda è un anello che sporge, a toni alterni
  const fascia = (pts: readonly (readonly [number, number, number, number])[], n: number, px = 0) => {
    const pr = profile(pts.map(([y, w, d, z]) => ({ y, w, d, z, n: 2.3 })));
    const y0 = pts[0][0], y1 = pts[pts.length - 1][0];
    const rows: Parameters<Kit['loft']>[0][number][] = [];
    for (let i = 0; i < n; i++) for (const [t, e] of [[0.06, 0.004], [0.5, 0.016], [0.94, 0.0]] as const) { const y = y0 + ((y1 - y0) * (i + t)) / n; const q = pr.at(y); rows.push({ p: [px, y, q.z], w: q.w + e, d: q.d + e, n: 2.3, c: [c, hi, lo][i % 3], l: t < 0.1 ? 0.62 : 1.02 }); }
    return { mesh: k.loft(rows, c, undefined, { seg: 10 }), pr };
  };
  const leg = (s: number) => { const g = new THREE.Group(); g.add(fascia([[-0.4, 0.06, 0.066, 0], [-0.2, 0.076, 0.084, 0.008], [0.04, 0.088, 0.1, 0]], 5).mesh); g.add(k.loft([{ p: [0, -0.4, -0.07], w: 0.055, d: 0.04, l: 0.75 }, { p: [0, -0.385, 0.02], w: 0.068, d: 0.052 }, { p: [0, -0.4, 0.13], w: 0.072, d: 0.036, l: 1.1 }], c, undefined, { seg: 8 })); return at(g, s * 0.115, 0.44, 0); };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  const T = fascia([[0.38, 0.17, 0.12, 0], [0.5, 0.18, 0.135, 0], [0.62, 0.165, 0.12, 0], [0.82, 0.23, 0.155, 0.01], [0.94, 0.21, 0.135, 0], [1.0, 0.09, 0.08, 0]], 9);
  body.add(T.mesh);
  const on = (px: number, y: number, l = 0, f = 1) => onProfile(T.pr, px, y, l, f);
  // collare d'oro e lapislazzuli a semicerchi, scarabeo sul petto, perizoma cerimoniale
  for (const [y, l, col] of [[0.86, 0.036, gold], [0.9, 0.03, blue], [0.935, 0.026, gold]] as const) body.add(k.geo(wrap(T.pr, [y - 0.03, y, y + 0.018], l, col, { a: 0.001, b: 0.001, tone: (_y, i) => ({ l: [0.8, 1.15, 1][i] }) }), col === gold ? METAL : undefined));
  const sp = on(0, 0.76, 0.036);
  body.add(k.loft([{ p: [0, 0.715, sp[2]], w: 0.03, d: 0.018 }, { p: [0, 0.755, sp[2] + 0.008], w: 0.046, d: 0.026 }, { p: [0, 0.795, sp[2]], w: 0.03, d: 0.018, l: 1.2 }], a, x.P(a, 1.3), { seg: 8 }));
  for (const s of [-1, 1]) body.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.04 + t * 0.13), 0.75 + (v - 0.5) * 0.07 * (1 - t * 0.5) + t * 0.05, on(0.04 + t * 0.1, 0.77, 0.034)[2]]; }, 3, 1, 0.012, gold, (_u, v) => 0.8 + v * 0.4), METAL));
  body.add(cinta(k, T.pr, 0.5, 0.56, 0.026, gold, METAL));
  body.add(k.geo(sheet((u, v) => { const w = 0.055 + (1 - v) * 0.03; return [(u - 0.5) * 2 * w, 0.52 - (1 - v) * 0.3, 0.165 + (1 - v) * 0.035]; }, 4, 6, 0.014, blue, (u, v) => (Math.abs(u - 0.5) < 0.2 ? gold : v < 0.2 ? gold : 0.85 + v * 0.3))));
  // bende sciolte che svolazzano
  for (const [px, y, z, w, l, f] of [[-0.16, 0.6, 0.12, 0.05, 0.34, 1], [0.12, 0.7, -0.15, 0.055, 0.5, -1], [-0.08, 0.86, -0.17, 0.05, 0.46, -1]] as const) stracci(x, body, w, l, hi, px, y, z, { bow: 0, back: f < 0, flare: 0, rag: 0.4 });
  const arm = (s: number) => { const g = new THREE.Group(); g.add(fascia([[-0.42, 0.05, 0.052, 0.05], [-0.24, 0.062, 0.064, 0.0], [0.02, 0.08, 0.084, 0], [0.06, 0.05, 0.06, 0]], 6).mesh); g.add(at(hand(k, s, 0, shade('#7a6248', 1), undefined, 1.2), 0, -0.42, 0.055)); g.add(k.loft([{ p: [0, -0.4, 0.05], w: 0.066 }, { p: [0, -0.35, 0.04], w: 0.07, l: 1.2 }], gold, METAL, { seg: 9, a: 0.001, b: 0.001 })); for (const t of [-1, 0, 1]) g.add(spike(k, [[t * 0.03, -0.5, 0.115], [t * 0.034, -0.545, 0.12], [t * 0.032, -0.585, 0.1]], 0.012, '#2a2018', { seg: 4 })); stracci(x, g, 0.045, 0.26, hi, s * 0.05, -0.3, 0.0, { bow: 0, flare: 0, rag: 0.4 }); return at(g, s * 0.275, 0.88, 0); };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // testa fasciata con uno spiraglio nero per gli occhi, e il nemes a strisce blu e oro
  const head = new THREE.Group();
  const R = 0.165;
  const H = fascia([[-0.85 * R, 0.55 * R, 0.55 * R, 0.1 * R], [-0.4 * R, 0.9 * R, 0.88 * R, 0.05 * R], [0.2 * R, 1.0 * R, 0.98 * R, 0], [0.7 * R, 0.8 * R, 0.82 * R, -0.03 * R], [0.98 * R, 0.4 * R, 0.45 * R, -0.04 * R]], 6);
  head.add(H.mesh);
  const hs = (px: number, y: number) => onProfile(H.pr, px, y, 0.012)[2];
  head.add(k.geo(ribbon([[-0.75, 0.1], [-0.35, 0.16], [0, 0.12], [0.35, 0.18], [0.75, 0.1]].map(([p, q]) => [p * R, q * R]), 0.42 * R, hs, 0.008, '#140e10', 0.6, 0.6)));
  for (const s of [-1, 1]) head.add(k.geo(decal(oval(s * 0.36 * R, 0.13 * R, 0.16 * R, 0.12 * R, 2, 8, s * 0.2), hs, 0.015, a), x.P(a, 2)));
  head.add(k.geo(ribbon([[-0.3, -0.42], [0, -0.46], [0.3, -0.42]].map(([p, q]) => [p * R, q * R]), 0.13 * R, hs, 0.008, '#140e10')));
  head.add(k.geo(sheet((u, v) => { const f = 0.95 - Math.max(0, v - 0.72) * 2.2; const t = f + (1 - u) * (Math.PI * 2 - f * 2); const y = (-1.5 + v * 2.55) * R; const r = v > 0.72 ? 1.16 * Math.sqrt(Math.max(0.05, 1 - Math.pow((v - 0.72) / 0.3, 2))) : 1.16 + (0.72 - v) * 0.5; return [Math.sin(t) * r * R, y, (Math.cos(t) * r * (v < 0.4 ? 0.72 : 0.98) - 0.04) * R]; }, 14, 11, 0.018, blue, (_u, v) => (Math.round(v * 11) % 2 ? gold : blue))));
  head.add(k.loft([{ p: [0, 0.4 * R, -0.03 * R], w: 1.13 * R, d: 1.1 * R }, { p: [0, 0.58 * R, -0.03 * R], w: 1.1 * R, d: 1.08 * R, l: 1.2 }], gold, METAL, { seg: 14, a: 0.001, b: 0.001 }));
  // l'ureo: il cobra sulla fronte
  head.add(limb(k, [[0, 0.5 * R, 1.08 * R], [0, 0.85 * R, 1.25 * R], [0, 1.15 * R, 1.05 * R], [0, 1.3 * R, 1.25 * R]], [0.018, 0.026, 0.024, 0.01], gold, { n: 6, m: METAL, seg: 6 }));
  const jaw = group(k.loft([{ p: [0, 0, 0], w: 0.4 * R, d: 0.12 * R, l: 0.8 }, { p: [0, 0, 0.5 * R], w: 0.36 * R, d: 0.13 * R, l: 1.05 }], c, undefined, { seg: 8 }), limb(k, [[0, -0.01, 0.52 * R], [0, -0.09, 0.62 * R], [0, -0.14, 0.72 * R]], [0.022, 0.02, 0.012], gold, { m: METAL, seg: 6 }));
  at(jaw, 0, -0.8 * R, 0.25 * R);
  head.add(jaw);
  at(head, 0, 1.13, 0.02);
  body.add(head);
  const orbit = new THREE.Group();
  for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2; orbit.add(i % 2 ? at(k.mesh(new THREE.OctahedronGeometry(0.026), a, x.P(a, 1.6)), Math.sin(t) * 0.5, 0.75, Math.cos(t) * 0.5) : at(k.loft([{ p: [0, -0.022, 0], w: 0.018 }, { p: [0, 0, 0], w: 0.032, d: 0.026 }, { p: [0, 0.028, 0], w: 0.018, l: 1.3 }], '#2a4a3a', { rough: 0.3 }, { seg: 7 }), Math.sin(t) * 0.52, 0.55, Math.cos(t) * 0.52)); }
  x.spin.push(orbit);
  body.add(orbit);
  return x.done({ legL, legR, armL, armR, head, jaw, height: 1.25, hover: 0, kind: 'umano', style: 'artiglio' });
}

// ─────────── boss di carne e pelo ───────────

export function bossRatto(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const fur2 = shade(c, 0.6), light = mix(c, '#e8d8c0', 0.4), red = '#8a1c2c', pink = '#e8a0a0';
  const b = corpo(x, {
    legH: 0.34, hip: 0.18, leg: [0.15, 0.115, 0.095, 0.075],
    torso: [[0.26, 0.24, 0.2, 0, 0.7], [0.37, 0.38, 0.32, 0.05, 0.86], [0.55, 0.42, 0.37, 0.08, 0.97], [0.74, 0.37, 0.31, 0.04, 1.05], [0.9, 0.33, 0.24, -0.01, 1.1], [1.02, 0.17, 0.16, 0.03, 1.1]],
    sh: [0.39, 0.87], arm: 0.54, armW: [0.145, 0.115, 0.085, 0.11, 0.075], skin: c, dark: fur2, hand: 1.65, handC: pink, fwd: 0.08,
  });
  const { P, on } = b;
  body.add(k.geo(sheet((u, v) => on((u - 0.5) * 0.56 * Math.sin((0.22 + v * 0.6) * Math.PI), 0.36 + v * 0.5, 0.012), 5, 6, 0.02, light, (_u, v) => 0.8 + v * 0.35)));
  body.add(cinta(k, P, 0.32, 0.4, 0.03, '#6a4a2c'), k.loft([{ p: on(0, 0.36, 0.03), w: 0.055, d: 0.045 }, { p: on(0, 0.36, 0.05), w: 0.046, d: 0.036, l: 1.2 }], a, METAL, { seg: 8 }));
  // manto regale rosso col bordo d'ermellino: dalle spalle fino a terra
  const cape = new THREE.Group();
  cape.add(k.geo(sheet((u, v) => { const t = (0.5 - u) * 2; return [t * (0.4 + (1 - v) * 0.2), -(1 - v) * 0.8, -Math.cos(t * 1.4) * (0.06 + (1 - v) * 0.12) + t * t * 0.12 - Math.cos(u * Math.PI * 8) * 0.022 * (1 - v)]; }, 10, 8, 0.02, red, (u, v) => (v < 0.13 || u < 0.06 || u > 0.94 ? '#efe6d4' : (0.62 + v * 0.55) * (Math.cos(u * Math.PI * 8) > 0 ? 1.15 : 0.82)))));
  at(cape, 0, 0.9, -0.3, 0.1, 0, 0);
  body.add(cape);
  x.sway.push(cape);
  body.add(k.loft([{ p: [0, 0.79, 0.01], w: 0.46, d: 0.355, f: 0.05, l: 0.7 }, { p: [0, 0.88, 0], w: 0.43, d: 0.31, f: 0.05, l: 1 }, { p: [0, 0.985, 0.01], w: 0.24, d: 0.2, f: 0.04, l: 1.15 }], '#efe6d4', undefined, { seg: 20, folds: 10, a: 0.001 }));
  for (const [px, f] of [[-0.24, 1], [0.0, 1], [0.24, 1], [-0.2, -1], [0.05, -1], [0.28, -1]]) body.add(at(k.sph(0.026, '#2a2226', {}, 5), px, 0.86, f * (0.325 - px * px * 1.6)));
  const chain = curve([[-0.27, 0.86, 0.29], [0, 0.66, 0.47], [0.27, 0.86, 0.29]], 8);
  body.add(limb(k, chain, [0.018, 0.018], a, { m: METAL, seg: 5, side: [0, 1, 0] }), at(k.mesh(new THREE.OctahedronGeometry(0.065), '#ff4a5a', x.P('#ff2a40', 1.5)), 0, 0.63, 0.49));
  for (const l of [b.legL, b.legR]) piede(k, l, 0.34, 0.07, pink, '#f0e4d0');
  for (const [g, s] of [[b.armL, -1], [b.armR, 1]] as const) { g.add(k.loft([{ p: [s * 0.01, -0.43, 0.07], w: 0.09, l: 0.8 }, { p: [s * 0.018, -0.36, 0.05], w: 0.118, l: 1.15 }], a, METAL, { seg: 9, a: 0.001, b: 0.001 }));
    // spallacci di ferro nero orlati d'oro, con gli aculei: le spalle pesanti del re
    const sp = new THREE.Group();
    at(sp, s * 0.03, 0.03, 0, 0, 0, -s * 0.32);
    sp.add(k.loft([{ p: [0, -0.11, 0], w: 0.2, d: 0.215, l: 0.75 }, { p: [0, -0.01, 0], w: 0.21, d: 0.225 }, { p: [0, 0.1, 0], w: 0.13, d: 0.15, l: 1.25 }], '#3e3a48', METAL, { seg: 10, a: 0.001 }), k.loft([{ p: [0, -0.125, 0], w: 0.21, d: 0.225 }, { p: [0, -0.085, 0], w: 0.215, d: 0.23, l: 1.2 }], a, METAL, { seg: 10, a: 0.001, b: 0.001 }));
    for (const z of [-0.1, 0, 0.1]) sp.add(spike(k, [[s * 0.08, 0.06, z], [s * 0.15, 0.17, z * 1.2], [s * 0.15, 0.28, z * 1.3]], 0.038, '#c8c0b0'));
    g.add(sp);
    for (const t of [-1, 0, 1]) g.add(spike(k, [[t * 0.034, -0.55, 0.15], [t * 0.038, -0.61, 0.16], [t * 0.034, -0.66, 0.13]], 0.014, '#f0e4d0', { seg: 4 })); }
  // scettro con un teschio di gatto? no: un formaggio d'oro trafitto da un pugnale
  const sc = group(limb(k, [[0, 0.2, 0], [0, -0.4, 0]], [0.02, 0.022], a, { m: METAL, seg: 7 }), at(k.mesh(new THREE.DodecahedronGeometry(0.085), a, { ...METAL, emissive: a, ei: 0.3 }), 0, -0.46, 0));
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; sc.add(spike(k, [[Math.cos(t) * 0.07, -0.46, Math.sin(t) * 0.07], [Math.cos(t) * 0.12, -0.47, Math.sin(t) * 0.12], [Math.cos(t) * 0.17, -0.48, Math.sin(t) * 0.17]], 0.026, '#d8dce4', { m: METAL })); }
  at(sc, 0, -0.5, 0.13, -Math.PI / 2.6, 0, 0);
  b.armR.add(sc);
  const { head, jaw } = testaRatto(x, c, pink, '#ff3a2a', 1.4);
  const crown = hat(k, 'corona', { id: 'x', name: '', rarity: 'comune', main: c, second: c, trim: a, skin: c }, 0.17, [], { c: new THREE.Vector3(), R: 0.18 })!;
  crown.traverse((q) => { const m = (q as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.metalness) (q as THREE.Mesh).material = k.mat('#ffffff', { rough: 0.3, metal: 0.4, emissive: a, ei: 0.4, vc: m.vertexColors }); });
  crown.scale.setScalar(1.55);
  head.add(at(crown, 0, 0.075, -0.04, -0.12, 0, 0));
  at(head, 0, 1.13, 0.13, 0.02, 0, 0);
  body.add(head);
  coda(x, body, 9, 0.13, [0.075, 0.045, 0.03, 0.01], pink, [0, 0.38, -0.2], 1.35, 0.14);
  const coins = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; coins.add(at(k.cyl(0.034, 0.034, 0.012, a, { ...METAL, emissive: a, ei: 0.7 }, 9), Math.sin(t) * 0.7, 0.45 + (i % 3) * 0.24, Math.cos(t) * 0.7, 1.2, t, 0)); }
  x.spin.push(coins);
  body.add(coins);
  body.scale.setScalar(1.6);
  return x.done({ legL: b.legL, legR: b.legR, armL: b.armL, armR: b.armR, head, jaw, height: 2.3, hover: 0, kind: 'umano', style: 'schianto', tip: punta(b.armR, sc) });
}

/** Ares, il Gatto di Brace: un gattone arancio tigrato, muscoloso, col fuoco arancio sulla schiena e sulla coda. */
export function bossAres(x: Ctx): Rig {
  const { k, body, c } = x;
  const stripe = '#8a3c14', cream = '#fbe8c8', dark = shade(c, 0.72);
  const F: [string, string, string] = ['#ff6a14', '#ffb03a', '#fff0b0'];
  const flame = (h: number, w: number) => group(
    k.loft([{ p: [0, -h * 0.05, 0], w: w * 0.6 }, { p: [0, h * 0.25, 0], w }, { p: [0, h * 0.62, -h * 0.1], w: w * 0.55 }, { p: [0, h, -h * 0.28], w: 0.004 }], F[0], x.P(F[0], 1.5), { seg: 7 }),
    k.loft([{ p: [0, 0, w * 0.35], w: w * 0.4 }, { p: [0, h * 0.22, w * 0.42], w: w * 0.62 }, { p: [0, h * 0.5, w * 0.1], w: w * 0.32 }, { p: [0, h * 0.74, -h * 0.08], w: 0.003 }], F[1], x.P(F[1], 1.7), { seg: 6 }),
    k.loft([{ p: [0, 0.01, w * 0.65], w: w * 0.25 }, { p: [0, h * 0.18, w * 0.72], w: w * 0.32 }, { p: [0, h * 0.42, w * 0.5], w: 0.003 }], F[2], x.P(F[2], 1.7), { seg: 5 }),
  );
  body.add(k.loft([
    { p: [0, 0.48, -0.44], w: 0.1, d: 0.11, l: 0.85 }, { p: [0, 0.5, -0.34], w: 0.19, d: 0.19, l: 0.95 }, { p: [0, 0.51, -0.16], w: 0.2, d: 0.19 },
    { p: [0, 0.52, 0.04], w: 0.215, d: 0.21, l: 1.02 }, { p: [0, 0.55, 0.2], w: 0.22, d: 0.225, l: 1.05 }, { p: [0, 0.6, 0.33], w: 0.17, d: 0.18, l: 1.06 }, { p: [0, 0.68, 0.42], w: 0.13, d: 0.14, l: 1.04 },
  ], c, undefined, { seg: 12 }));
  body.add(k.loft([{ p: [0, 0.37, -0.28], w: 0.11, d: 0.07 }, { p: [0, 0.34, 0.02], w: 0.13, d: 0.08 }, { p: [0, 0.42, 0.28], w: 0.13, d: 0.12 }, { p: [0, 0.54, 0.4], w: 0.12, d: 0.11 }, { p: [0, 0.64, 0.5], w: 0.05, d: 0.05 }], cream, undefined, { seg: 9 }));
  // strisce tigrate che fasciano il dorso e scendono sui fianchi
  body.add(k.loft([{ p: [0, 0.66, -0.38], w: 0.035, d: 0.03 }, { p: [0, 0.695, -0.1], w: 0.045, d: 0.035 }, { p: [0, 0.76, 0.18], w: 0.04, d: 0.035 }, { p: [0, 0.8, 0.34], w: 0.02, d: 0.03 }], stripe, undefined, { seg: 6 }));
  [[-0.3, 0.19, 0.19, 0.5], [-0.17, 0.2, 0.195, 0.51], [-0.04, 0.21, 0.2, 0.517], [0.1, 0.22, 0.222, 0.532], [0.22, 0.217, 0.222, 0.556]].forEach(([z, w, d, y]) => { for (const s of [-1, 1]) body.add(limb(k, Array.from({ length: 5 }, (_, i): V3 => { const t = 0.15 + (i / 4) * 1.6; return [s * Math.sin(t) * (w + 0.003), y + Math.cos(t) * (d + 0.003), z - Math.sin(t * 1.4) * 0.03]; }), [0.016, 0.028, 0.02, 0.003], stripe, { seg: 5, side: [0, 0, 1], flat: 0.5 })); });
  // criniera di fuoco lungo la schiena (davanti più alta)
  [[0.3, 0.76, 0.26], [0.16, 0.755, 0.3], [0.0, 0.72, 0.26], [-0.16, 0.69, 0.22], [-0.3, 0.67, 0.18]].forEach(([z, y, h]) => body.add(at(flame(h, h * 0.27), 0, y, z, -0.25, 0, 0)));
  // testone da gatto: guance piene, muso crema, naso rosa e occhi verdi grandi con la fessura
  const head = new THREE.Group();
  const R = 0.215;
  const T = testa(k, R, [[-0.8, 0.5, 0.48, 0.14, 0.8], [-0.48, 0.96, 0.86, 0.08, 0.95], [-0.08, 1.14, 0.96, 0.02, 1.02], [0.32, 1.04, 0.92, -0.02, 1.07], [0.68, 0.78, 0.74, -0.05, 1.12], [0.9, 0.42, 0.44, -0.06, 1.15]], c, 2.2);
  head.add(T.mesh);
  for (const s of [-1, 1]) {
    head.add(k.loft([{ p: [s * 0.16 * R, -0.34 * R, 0.82 * R], w: 0.24 * R }, { p: [s * 0.2 * R, -0.33 * R, 1.02 * R], w: 0.25 * R, d: 0.2 * R, l: 1.05 }, { p: [s * 0.18 * R, -0.32 * R, 1.14 * R], w: 0.14 * R, d: 0.12 * R, l: 1.1 }], cream, undefined, { seg: 8 }));
    // occhi
    const E = (w: number, h: number, l: number, col: string, m?: Parameters<Kit['mat']>[1], dx = 0) => head.add(k.geo(decal(oval(s * (0.45 + dx) * R, 0.1 * R, w * R, h * R, 2.1, 12, s * 0.28), T.surf, l, col, col === '#b8a23a' ? (_a, y) => (y > 0.16 * R ? 0.6 : 1.2) : undefined), m));
    E(0.33, 0.29, 0.004, '#2a1008');
    E(0.27, 0.23, 0.011, '#b8a23a', { emissive: '#8a7418', ei: 0.6 });
    E(0.075, 0.22, 0.018, '#120a06', undefined, -0.02);
    head.add(k.geo(decal(oval(s * 0.45 * R + 0.02, 0.2 * R, 0.06 * R, 0.05 * R, 2, 6), T.surf, 0.024, '#ffffff', undefined), { emissive: '#ffffff', ei: 0.6 }));
    // palpebre: quella che copre appena la cima dell'occhio, e quella chiusa per il battito
    head.add(k.geo(decal(oval(s * 0.46 * R, 0.34 * R, 0.33 * R, 0.1 * R, 2.4, 12, s * 0.3), T.surf, 0.026, c, (_a, y) => (y > 0.34 * R ? 1.05 : 0.8))));
    palpebre(head).add(k.geo(decal(oval(s * 0.45 * R, 0.1 * R, 0.34 * R, 0.3 * R, 2.1, 14, s * 0.28), T.surf, 0.03, c, (_a, y) => (y > 0 ? 1.06 : 0.84))), k.geo(ribbon([-1, -0.5, 0, 0.5, 1].map((u) => [(s * 0.45 + u * 0.29) * R, (0.0 - 0.07 * (1 - u * u) + s * u * 0.085) * R] as [number, number]), 0.05 * R, T.surf, 0.037, '#2a1008', 0.4, 0.4)));
    head.add(limb(k, [[s * 0.16 * R, 0.3 * R, T.surf(0.16 * R, 0.3 * R)], [s * 0.46 * R, 0.44 * R, T.surf(0.46 * R, 0.44 * R)], [s * 0.82 * R, 0.52 * R, T.surf(0.82 * R, 0.52 * R)]], [0.07 * R, 0.1 * R, 0.04 * R], stripe, { seg: 5, side: [0, 1, 0] }));
    // orecchie con la fiamma in punta, baffi lunghi, strisce sulle guance
    const ear = at(orecchio(k, 0.42 * R, 0.78 * R, c, '#e88a78'), s * 0.66 * R, 0.6 * R, -0.1 * R, -0.05, s * 0.3, -s * 0.28);
    ear.add(at(flame(0.4 * R, 0.13 * R), 0, 0.72 * R, 0));
    head.add(ear);
    for (const [y, r] of [[-0.3, 0.1], [-0.4, -0.08]]) head.add(at(k.box(0.75 * R, 0.022 * R, 0.022 * R, '#fff6e6'), s * 0.75 * R, y * R, 0.96 * R, 0, s * 0.25, s * r));
    for (const [y0, y1] of [[0.0, -0.1], [-0.2, -0.32]]) head.add(limb(k, [[s * 1.12 * R, y0 * R, 0.1 * R], [s * 0.98 * R, y1 * R, 0.45 * R], [s * 0.76 * R, (y1 - 0.03) * R, 0.66 * R]], [0.03 * R, 0.07 * R, 0.01 * R], stripe, { seg: 5, side: [0, 1, 0] }));
    tufts(k, head, [[[s * 1.0 * R, -0.35 * R, -0.05 * R], [s * 0.45 * R, -0.35 * R, -0.25 * R], 0.28 * R], [[s * 0.85 * R, -0.6 * R, 0.0], [s * 0.3 * R, -0.42 * R, -0.2 * R], 0.24 * R]], c, cream);
  }
  for (const px of [-0.2, 0, 0.2]) head.add(k.geo(ribbon([[px * R, 0.8 * R], [px * 0.85 * R, 0.42 * R]], 0.1 * R, T.surf, 0.008, stripe, 0.6, 0.15)));
  head.add(k.loft([{ p: [0, -0.2 * R, 1.14 * R], w: 0.04 * R }, { p: [0, -0.12 * R, 1.17 * R], w: 0.1 * R, d: 0.06 * R, l: 1.1 }, { p: [0, -0.06 * R, 1.1 * R], w: 0.09 * R, d: 0.05 * R }], '#e8707a', undefined, { seg: 6 }));
  for (const s of [-1, 1]) head.add(spike(k, [[s * 0.2 * R, -0.45 * R, 1.06 * R], [s * 0.2 * R, -0.62 * R, 1.08 * R], [s * 0.18 * R, -0.8 * R, 1.02 * R]], 0.06 * R, '#fffaf0'));
  const jaw = group(k.loft([{ p: [0, 0, 0], w: 0.4 * R, d: 0.12 * R, l: 0.85 }, { p: [0, 0.0, 0.62 * R], w: 0.27 * R, d: 0.11 * R, l: 1.08 }], cream, undefined, { seg: 8 }), k.loft([{ p: [0, 0.09 * R, 0.1 * R], w: 0.26 * R, d: 0.04 * R }, { p: [0, 0.08 * R, 0.6 * R], w: 0.17 * R, d: 0.04 * R }], '#a02c38', undefined, { seg: 7 }));
  at(jaw, 0, -0.62 * R, 0.32 * R);
  head.add(jaw);
  at(head, 0, 0.8, 0.46);
  body.add(head);
  coda(x, body, 6, 0.13, [0.062, 0.058, 0.055, 0.045], c, [0, 0.54, -0.42], 2.5, 0.12, (s, l) => s.add(at(flame(0.34, 0.095), 0, -l + 0.03, 0, Math.PI, 0, 0)));
  x.wag.forEach((s, i) => s.add(k.loft([{ p: [0, -0.075, 0], w: 0.0635 - i * 0.002 }, { p: [0, -0.04, 0], w: 0.0645 - i * 0.002 }], stripe, undefined, { seg: 7, a: 0.001, b: 0.001 })));
  const legs = zampe(x, 0.36, 0.078, c, cream, [[-0.13, 0.24], [0.13, 0.24], [-0.14, -0.28], [0.14, -0.28]], { claw: '#fffaf0', top: 1.5, foot: 1.05, cBack: dark });
  for (const l of legs) for (const y of [-0.14, -0.21]) l.add(k.loft([{ p: [0, y - 0.012, 0], w: 0.071, d: 0.08 }, { p: [0, y + 0.012, 0], w: 0.073, d: 0.082 }], stripe, undefined, { seg: 8, a: 0.001, b: 0.001 }));
  const em = new THREE.Group();
  for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; em.add(at(k.loft([{ p: [0, -0.02, 0], w: 0.008 }, { p: [0, 0, 0], w: 0.02 }, { p: [0, 0.05, 0], w: 0.002 }], F[1], x.P(F[1], 1.8), { seg: 5 }), Math.sin(t) * 0.62, 0.45 + (i % 3) * 0.24, Math.cos(t) * 0.62)); }
  x.spin.push(em);
  body.add(em);
  body.scale.setScalar(2.1);
  return x.done({ head, jaw, extraLegs: legs, height: 2.6, hover: 0, kind: 'quadrupede', style: 'morso' });
}
