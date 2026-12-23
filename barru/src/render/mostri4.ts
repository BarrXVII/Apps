// Le creature dei sotterranei (game/sotterranei.ts): la salamandra cieca della cisterna, il mucchio
// d'ossa e la lanterna errante dell'ossario, gli automi di bronzo delle fucine e Ottone, il loro
// guardiano. Stessi attrezzi degli altri mostri (mostri.ts).
import * as THREE from 'three';
import { at, group, shade, type Rig } from './models';
import { decal, oval, onProfile, profile, ribbon, sheet, type V3 } from './forme-corpi';
import { coda, limb, spike, stracci, testa, tufts, type Ctx } from './mostri';
import { mix } from './umani';

const BRONZO = { metal: 0.45, rough: 0.46 };
const LUCIDO = { metal: 0.6, rough: 0.34 };

// ─────────── la salamandra cieca ───────────

/** Pallida e lucida, ventre a terra, ciuffi di branchie rosse ai lati della testa e coda a pinna. */
export function salamandra(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const umido = { rough: 0.32 };
  const dorso = mix(c, '#b88a98', 0.45), ventre = mix(c, '#ffffff', 0.45);
  body.add(k.loft([
    { p: [0, 0.27, -0.5], w: 0.1, d: 0.1, l: 0.85 }, { p: [0, 0.28, -0.32], w: 0.17, d: 0.14 }, { p: [0, 0.29, -0.08], w: 0.21, d: 0.16, l: 1.02 },
    { p: [0, 0.3, 0.16], w: 0.215, d: 0.165, l: 1.05 }, { p: [0, 0.31, 0.38], w: 0.18, d: 0.145, l: 1.04 }, { p: [0, 0.33, 0.5], w: 0.13, d: 0.11 },
  ], c, umido, { seg: 12 }));
  body.add(k.loft([{ p: [0, 0.17, -0.3], w: 0.12, d: 0.06 }, { p: [0, 0.16, 0.05], w: 0.16, d: 0.07 }, { p: [0, 0.18, 0.36], w: 0.13, d: 0.06 }], ventre, umido, { seg: 8 }));
  // sella rosata sul dorso con le costole che si leggono sotto la pelle
  body.add(k.loft([{ p: [0, 0.36, -0.42], w: 0.05, d: 0.04 }, { p: [0, 0.405, -0.2], w: 0.1, d: 0.048 }, { p: [0, 0.43, 0.08], w: 0.12, d: 0.05 }, { p: [0, 0.42, 0.34], w: 0.09, d: 0.045 }], dorso, umido, { seg: 7 }));
  for (let i = 0; i < 6; i++) { const z = -0.3 + i * 0.12, w = 0.15 + Math.sin((i / 5) * Math.PI) * 0.045; for (const s of [-1, 1]) body.add(limb(k, [[s * w * 0.35, 0.445, z], [s * w * 0.92, 0.39, z + 0.02], [s * w * 1.24, 0.27, z + 0.03]], [0.01, 0.017, 0.006], dorso, { seg: 5, m: umido })); }
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0, -0.12], w: 0.11, d: 0.09 }, { p: [0, 0.015, 0.02], w: 0.185, d: 0.105, l: 1.04 }, { p: [0, 0.01, 0.17], w: 0.19, d: 0.085, l: 1.08 }, { p: [0, -0.005, 0.28], w: 0.12, d: 0.055, l: 1.12 }], c, umido, { seg: 11 }));
  // al posto degli occhi due macchie chiuse sotto la pelle
  for (const s of [-1, 1]) head.add(at(k.sph(0.022, '#6a4a5a', { rough: 0.3 }, 6), s * 0.115, 0.082, 0.13), at(k.sph(0.012, '#3a1c26', {}, 5), s * 0.045, 0.045, 0.31));
  // branchie: tre rami per lato, piumati, che ondeggiano
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const L = 0.3 - i * 0.03, su = 0.16 - i * 0.12;
    g.add(limb(k, [[0, 0, 0], [s * L * 0.5, su * 0.8, -0.04], [s * L, su, -0.12]], [0.028, 0.02, 0.005], a, { seg: 6, m: x.P(a, 0.35) }));
    tufts(k, g, [0.35, 0.55, 0.75, 0.95].flatMap((u): [V3, V3, number][] => [[[s * L * u, su * u, -0.1 * u], [s * 0.02, 0.085, -0.03], 0.02], [[s * L * u, su * u, -0.1 * u], [s * 0.02, -0.075, -0.03], 0.02]]), mix(a, '#ff9aa8', 0.35), a);
    x.sway.push(g);
    head.add(at(g, s * 0.15, 0.03 + i * -0.02, -0.02 - i * 0.04));
  }
  const jaw = group(k.loft([{ p: [0, 0, -0.02], w: 0.15, d: 0.035, l: 0.85 }, { p: [0, 0, 0.13], w: 0.155, d: 0.035 }, { p: [0, 0.004, 0.25], w: 0.09, d: 0.026, l: 1.1 }], ventre, umido, { seg: 9 }), k.loft([{ p: [0, 0.026, 0.0], w: 0.12, d: 0.01 }, { p: [0, 0.026, 0.21], w: 0.07, d: 0.01 }], '#a83a50', undefined, { seg: 7 }));
  for (let i = 0; i < 7; i++) { const t = -1.15 + (i / 6) * 2.3; jaw.add(spike(k, [[Math.sin(t) * 0.135, 0.02, 0.09 + Math.cos(t) * 0.13], [Math.sin(t) * 0.137, 0.045, 0.092 + Math.cos(t) * 0.13], [Math.sin(t) * 0.13, 0.068, 0.088 + Math.cos(t) * 0.13]], 0.011, '#fff4e8', { seg: 4 })); }
  at(jaw, 0, -0.07, 0.02);
  head.add(jaw);
  at(head, 0, 0.36, 0.56);
  body.add(head);
  coda(x, body, 5, 0.17, [0.1, 0.075, 0.05, 0.03, 0.012], c, [0, 0.28, -0.46], 1.62, -0.05, undefined, umido);
  // la pinna corre sopra ogni segmento
  x.wag.forEach((g, i) => g.add(k.geo(sheet((u, v) => [0, -0.17 * u, -(0.05 + v * (0.1 + Math.sin(((i + u) / 5) * Math.PI) * 0.06))], 3, 2, 0.008, mix(a, c, 0.45), (_u, v) => 0.8 + v * 0.4))));
  const zampe = [[-1, 0.3], [1, 0.3], [-1, -0.3], [1, -0.3]].map(([s, z]) => {
    const g = group(limb(k, [[0, 0.02, 0], [s * 0.12, 0.03, 0.01], [s * 0.2, -0.1, 0.02], [s * 0.23, -0.21, 0.04]], [0.062, 0.05, 0.036, 0.03], c, { seg: 7, m: umido, n: 5 }));
    for (const d of [-0.5, -0.1, 0.35, 0.8]) g.add(limb(k, [[s * 0.23, -0.205, 0.04], [s * (0.27 + Math.cos(d) * 0.03), -0.21, 0.07 + Math.sin(d) * 0.04], [s * (0.25 + Math.cos(d) * 0.1), -0.222, 0.06 + Math.sin(d) * 0.12]], [0.017, 0.013, 0.014], ventre, { seg: 5, m: umido }));
    body.add(at(g, s * 0.13, 0.24, z));
    return g;
  });
  return x.done({ head, jaw, extraLegs: zampe, height: 0.75, hover: 0, kind: 'quadrupede', style: 'morso' });
}

// ─────────── il mucchio d'ossa ───────────

function teschio(x: Ctx, R: number, col: string, luce?: string) {
  const { k } = x;
  const g = new THREE.Group();
  const T = testa(k, R, [[-0.75, 0.42, 0.45, 0.3, 0.8], [-0.4, 0.62, 0.62, 0.22, 0.92], [0, 0.84, 0.88, 0.05, 1], [0.4, 0.94, 0.98, -0.08, 1.08], [0.8, 0.7, 0.74, -0.14, 1.14], [1, 0.32, 0.34, -0.16, 1.16]], col, 2.2, 10);
  g.add(T.mesh);
  for (const s of [-1, 1]) {
    g.add(k.geo(decal(oval(s * 0.36 * R, 0.02 * R, 0.25 * R, 0.25 * R, 2.3, 9, s * 0.2), T.surf, 0.006, '#1a100c')));
    if (luce) g.add(k.geo(decal(oval(s * 0.36 * R, 0.0, 0.11 * R, 0.11 * R, 2, 7), T.surf, 0.014, luce), x.P(luce, 1.9)));
  }
  g.add(k.geo(decal([[-0.09 * R, -0.36 * R], [0.09 * R, -0.36 * R], [0, -0.16 * R]], T.surf, 0.006, '#1a100c')));
  g.add(k.geo(ribbon([[-0.3 * R, -0.56 * R], [0, -0.6 * R], [0.3 * R, -0.56 * R]], 0.06 * R, T.surf, 0.006, '#2a1a12', 0.6, 0.6)));
  for (let i = -2; i <= 2; i++) g.add(k.geo(ribbon([[i * 0.11 * R, -0.48 * R], [i * 0.11 * R, -0.68 * R]], 0.03 * R, T.surf, 0.008, '#3a281c', 0.8, 0.8)));
  return g;
}

/** Una duna d'ossa che si trascina: teschi impastati, costole come zampe e una candela che non cade mai. */
export function ossario(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const scuro = mix(shade(c, 0.42), '#3a2416', 0.35);
  body.add(k.loft([{ p: [0, 0.03, 0], w: 0.5, d: 0.44, l: 0.5 }, { p: [0, 0.2, -0.02], w: 0.44, d: 0.38, l: 0.66 }, { p: [0, 0.45, -0.05], w: 0.32, d: 0.28, l: 0.78 }, { p: [0, 0.68, -0.07], w: 0.16, d: 0.15, l: 0.9 }], scuro, undefined, { seg: 14, folds: 7, spin: 0.3 }));
  // femori e omeri infilati a raggiera, teste tonde ai capi
  for (let i = 0; i < 26; i++) {
    const t = i * 2.4, y = 0.07 + (i / 26) * 0.6, r = 0.52 - y * 0.5, l = 0.2 + (i % 3) * 0.05;
    const g = group(limb(k, [[-l, 0, 0], [-l * 0.6, 0, 0], [l * 0.6, 0.01, 0], [l, 0, 0]], [0.042, 0.022, 0.022, 0.042], i % 3 ? c : shade(c, 0.86), { seg: 6 }));
    for (const s of [-1, 1]) for (const q of [-1, 1]) g.add(at(k.sph(0.03, i % 3 ? c : shade(c, 0.86), {}, 5), s * l, q * 0.022, 0));
    body.add(at(g, Math.sin(t) * r, y, Math.cos(t) * r * 0.9, 0.2 * ((i % 3) - 1), t + Math.PI / 2 + ((i % 4) - 1.5) * 0.4, ((i % 5) - 2) * 0.25));
  }
  // teschi affioranti
  for (const [px, y, z, r, ry, rz] of [[-0.3, 0.2, 0.27, 0.13, -0.5, 0.35], [0.32, 0.26, 0.2, 0.125, 0.75, -0.4], [0.05, 0.13, 0.43, 0.12, 0.1, 0.2], [-0.35, 0.34, -0.14, 0.12, -1.9, 0.2], [0.2, 0.42, -0.24, 0.12, 2.6, -0.2], [-0.12, 0.2, -0.38, 0.13, 3.3, 0.1]] as const) body.add(at(teschio(x, r, shade(c, 0.95)), px, y, z, -0.15, ry, rz));
  // costole lunghe: le zampe con cui rema
  const rami = [[-1, 0.18], [1, 0.18], [-1, -0.14], [1, -0.14]].map(([s, z]) => {
    const g = new THREE.Group();
    for (const o of [-0.05, 0.05]) g.add(limb(k, [[0, 0.1, o], [s * 0.2, 0.2, o * 1.4], [s * 0.36, 0.06, o * 1.8], [s * 0.4, -0.2, o * 1.6]], [0.032, 0.03, 0.022, 0.005], c, { seg: 5, n: 7 }));
    body.add(at(g, s * 0.3, 0.2, z));
    return g;
  });
  // la testa vera: il teschio grande con gli occhi accesi e la mandibola
  const head = new THREE.Group();
  head.add(teschio(x, 0.2, mix(c, '#ffffff', 0.18), a));
  const jaw = group(k.loft([{ p: [0, 0, -0.05], w: 0.1, d: 0.03, l: 0.8 }, { p: [0, 0, 0.06], w: 0.105, d: 0.032 }, { p: [0, 0.01, 0.13], w: 0.065, d: 0.028, l: 1.1 }], c, undefined, { seg: 8 }));
  for (let i = -2; i <= 2; i++) jaw.add(spike(k, [[i * 0.028, 0.02, 0.135 - Math.abs(i) * 0.012], [i * 0.028, 0.036, 0.137 - Math.abs(i) * 0.012], [i * 0.028, 0.05, 0.135 - Math.abs(i) * 0.012]], 0.011, '#fff4dc', { seg: 4 }));
  at(jaw, 0, -0.155, 0.03);
  head.add(jaw);
  // la candela: cera colata sul cranio, fiamma a goccia
  head.add(limb(k, [[0.02, 0.17, -0.03], [0.02, 0.24, -0.03], [0.02, 0.33, -0.03]], [0.075, 0.042, 0.036], '#f4e6c4', { seg: 8 }));
  for (const [t, l] of [[0.4, 0.1], [1.9, 0.14], [3.3, 0.08], [4.8, 0.12]] as const) head.add(limb(k, [[0.02 + Math.sin(t) * 0.04, 0.3, -0.03 + Math.cos(t) * 0.04], [0.02 + Math.sin(t) * 0.075, 0.2, -0.03 + Math.cos(t) * 0.075], [0.02 + Math.sin(t) * 0.12, 0.2 - l * 0.4, -0.03 + Math.cos(t) * 0.12]], [0.012, 0.017, 0.012], '#fff2d4', { seg: 5 }));
  const f = group(k.loft([{ p: [0, 0, 0], w: 0.018 }, { p: [0, 0.045, 0], w: 0.034 }, { p: [0.004, 0.11, 0], w: 0.016 }, { p: [0.01, 0.17, 0], w: 0.002 }], a, x.P(a, 2.2), { seg: 7 }));
  x.sway.push(f);
  head.add(at(f, 0.02, 0.335, -0.03));
  at(head, 0, 0.78, 0.14);
  body.add(head);
  return x.done({ head, jaw, extraLegs: rami, height: 1.15, hover: 0, kind: 'quadrupede', style: 'morso' });
}

// ─────────── la lanterna errante ───────────

/** Una lanterna di ferro battuto che cammina da sola: mantello di stracci, catene e il fuoco nella gabbia. */
export function lanterna(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const ferro = '#4a4038', filo = mix(c, '#ffd890', 0.25);
  const head = new THREE.Group();
  // gabbia: tetto a pagoda, sei montanti panciuti, fondo a coppa
  head.add(k.loft([{ p: [0, -0.24, 0], w: 0.07, l: 0.7 }, { p: [0, -0.17, 0], w: 0.17, l: 0.9 }, { p: [0, -0.13, 0], w: 0.185, l: 1.1 }], c, BRONZO, { seg: 6 }));
  head.add(k.loft([{ p: [0, 0.14, 0], w: 0.24, l: 0.72 }, { p: [0, 0.19, 0], w: 0.2 }, { p: [0, 0.27, 0], w: 0.1, l: 1.12 }, { p: [0, 0.33, 0], w: 0.055, l: 1.2 }], c, BRONZO, { seg: 6 }));
  head.add(at(k.mesh(new THREE.TorusGeometry(0.06, 0.016, 5, 10), filo, BRONZO), 0, 0.4, 0));
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.52, S = Math.sin(t), C = Math.cos(t); head.add(limb(k, [[S * 0.16, -0.14, C * 0.16], [S * 0.2, 0, C * 0.2], [S * 0.17, 0.15, C * 0.17]], [0.016, 0.014, 0.016], filo, { seg: 5, m: BRONZO, n: 5 })); head.add(spike(k, [[S * 0.225, 0.15, C * 0.225], [S * 0.27, 0.165, C * 0.27], [S * 0.285, 0.21, C * 0.285]], 0.018, filo, { m: BRONZO })); }
  // il fuoco dentro ha due occhi stretti
  const fuoco = group(k.loft([{ p: [0, -0.13, 0], w: 0.08 }, { p: [0, -0.05, 0], w: 0.125 }, { p: [0, 0.05, 0], w: 0.085 }, { p: [0, 0.14, 0], w: 0.02 }], a, x.P(a, 1.5), { seg: 9 }), k.loft([{ p: [0, -0.11, 0.03], w: 0.045 }, { p: [0, -0.05, 0.05], w: 0.08 }, { p: [0, 0.03, 0.04], w: 0.03 }], '#fff2b0', x.P('#ffe08a', 1.8), { seg: 7 }));
  const prof = profile([{ y: -0.13, w: 0.08, d: 0.08, z: 0 }, { y: -0.05, w: 0.13, d: 0.13, z: 0 }, { y: 0.05, w: 0.1, d: 0.1, z: 0 }, { y: 0.14, w: 0.02, d: 0.02, z: 0 }]);
  for (const s of [-1, 1]) fuoco.add(k.geo(decal(oval(s * 0.045, -0.015, 0.024, 0.034, 2.2, 7, s * 0.5), (px, y) => onProfile(prof, px, y)[2], 0.022, '#5a1c08')));
  head.add(fuoco);
  at(head, 0, 1.12, 0.12);
  body.add(head);
  // il corpo: un bastone ricurvo che regge la gabbia, avvolto negli stracci
  body.add(limb(k, [[0, 0.42, -0.06], [0, 0.85, -0.12], [0, 1.32, -0.13], [0, 1.58, 0.0], [0, 1.54, 0.12]], [0.05, 0.045, 0.036, 0.03, 0.02], '#4a3424', { seg: 7, n: 9 }));
  body.add(k.loft([{ p: [0, 0.5, -0.09], w: 0.13, d: 0.11, l: 0.7 }, { p: [0, 0.72, -0.1], w: 0.15, d: 0.12 }, { p: [0, 0.92, -0.12], w: 0.11, d: 0.09, l: 1.15 }], '#5a4630', undefined, { seg: 12, folds: 7 }));
  stracci(x, body, 0.17, 0.46, '#6a5238', 0, 0.7, 0.02, { flare: 0.7, rag: 0.4 });
  stracci(x, body, 0.17, 0.5, '#4e3c2a', 0, 0.7, -0.2, { flare: 0.7, back: true, rag: 0.4 });
  // catene che pendono con i loro chiodi
  const braccio = (s: number) => {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) g.add(at(k.mesh(new THREE.TorusGeometry(0.032, 0.011, 4, 8), i % 2 ? ferro : filo, BRONZO), s * i * 0.012, -0.05 - i * 0.055, 0, 0, i % 2 ? Math.PI / 2 : 0, 0));
    g.add(spike(k, [[s * 0.07, -0.36, 0], [s * 0.1, -0.45, 0.03], [s * 0.07, -0.55, 0.08]], 0.034, filo, { m: BRONZO, seg: 6 }));
    return at(g, s * 0.16, 0.88, -0.08);
  };
  const armL = braccio(-1), armR = braccio(1);
  body.add(armL, armR);
  const sp = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; sp.add(at(k.sph(0.016, '#ffd88a', x.P(a, 2), 5), Math.sin(t) * 0.36, (i % 3) * 0.1 - 0.05, Math.cos(t) * 0.36)); }
  x.spin.push(sp);
  body.add(at(sp, 0, 1.1, 0.08));
  return x.done({ head, armL, armR, height: 1.35, hover: 0.12, kind: 'fantasma', style: 'schianto', tip: new THREE.Vector3(0, -0.5, 0.08) });
}

// ─────────── gli automi di bronzo ───────────

/** Ruota dentata piena: denti veri, mozzo e raggi. */
function ruota(x: Ctx, r: number, n: number, col: string, sp = 0.035) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const p = (i / n) * Math.PI * 2, q = Math.PI / n;
    for (const [d, R] of [[-0.5, r * 0.86], [-0.3, r], [0.3, r], [0.5, r * 0.86]] as const) { const t = p + d * q * 1.2; if (i || d > -0.5) s.lineTo(Math.cos(t) * R, Math.sin(t) * R); else s.moveTo(Math.cos(t) * R, Math.sin(t) * R); }
  }
  s.closePath();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(t) * r * 0.5, Math.sin(t) * r * 0.5, r * 0.17, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: sp, bevelEnabled: true, bevelThickness: r * 0.04, bevelSize: r * 0.03, bevelSegments: 1, curveSegments: 5 });
  g.translate(0, 0, -sp / 2);
  const o = group(x.k.mesh(g, col, BRONZO));
  o.add(x.k.loft([{ p: [0, 0, -sp], w: r * 0.24 }, { p: [0, 0, sp], w: r * 0.22, l: 1.2 }], shade(col, 0.7), BRONZO, { seg: 7 }));
  return o;
}

/** Ossatura comune: petto a caldaia, spalle a cupola, mani a tenaglia, molle ai ginocchi. */
function telaio(x: Ctx, boss: boolean): Rig {
  const { k, body, c, a } = x;
  const lit = mix(c, '#ffe0a8', 0.35), dark = shade(c, 0.55), verde = '#4f8f7c';
  const M = BRONZO;
  const chiodi = (g: THREE.Object3D, y: number, r: number, d: number, n: number, z0 = 0) => { for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; g.add(at(k.sph(0.016, lit, LUCIDO, 5), Math.sin(t) * r, y, z0 + Math.cos(t) * d)); } };
  const leg = (s: number) => {
    const g = new THREE.Group();
    g.add(limb(k, [[0, 0.02, 0], [0, -0.13, 0]], [0.1, 0.085], c, { seg: 8, m: M, n: 2 }));
    for (let i = 0; i < 4; i++) g.add(at(k.mesh(new THREE.TorusGeometry(0.07, 0.016, 4, 10), i % 2 ? lit : dark, M), 0, -0.15 - i * 0.032, 0, Math.PI / 2 + 0.12, 0, 0));
    g.add(k.loft([{ p: [0, -0.26, 0], w: 0.085, l: 0.8 }, { p: [0, -0.32, 0], w: 0.12 }, { p: [0, -0.44, 0], w: 0.105, l: 1.05 }], c, M, { seg: 8 }));
    g.add(k.loft([{ p: [0, -0.485, -0.13], w: 0.1, d: 0.045, n: 3, l: 0.8 }, { p: [0, -0.46, 0.0], w: 0.135, d: 0.07, n: 3 }, { p: [0, -0.475, 0.14], w: 0.14, d: 0.052, n: 3, l: 1.1 }, { p: [0, -0.49, 0.21], w: 0.1, d: 0.035, n: 3, l: 1.2 }], dark, M, { seg: 9 }));
    return at(g, s * 0.2, 0.53, 0);
  };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // il petto: una caldaia panciuta con le bande e i ribattini
  const T = [[0.5, 0.2, 0.18, 0, 0.62], [0.62, 0.31, 0.27, 0.01, 0.84], [0.82, 0.4, 0.34, 0.03, 0.98], [1.02, 0.42, 0.34, 0.01, 1.08], [1.2, 0.33, 0.27, -0.03, 1.16], [1.3, 0.18, 0.16, -0.04, 1.2]] as const;
  body.add(k.loft(T.map(([y, w, d, z, l]) => ({ p: [0, y, z] as V3, w, d, n: 2.3, l })), c, M, { seg: 14 }));
  const P = profile(T.map(([y, w, d, z]) => ({ y, w, d, z, n: 2.3 })));
  const zf = (px: number, y: number) => onProfile(P, px, y)[2];
  for (const [y, w, d, z] of [[0.66, 0.335, 0.29, 0.012], [1.12, 0.395, 0.32, -0.01]] as const) { body.add(k.loft([{ p: [0, y - 0.025, z], w, d, n: 2.3, l: 0.8 }, { p: [0, y + 0.025, z], w, d, n: 2.3, l: 1.15 }], dark, M, { seg: 14, a: 0.002, b: 0.002 })); chiodi(body, y, w + 0.004, d + 0.004, 12, z); }
  // verderame colato dalle giunture
  for (const [px, y0, l] of [[-0.24, 1.08, 0.2], [0.2, 1.09, 0.13], [0.3, 0.63, 0.08], [-0.1, 0.63, 0.1]] as const) body.add(k.geo(ribbon([[px, y0], [px + 0.01, y0 - l * 0.5], [px - 0.005, y0 - l]], 0.045, zf, 0.008, verde, 0.9, 0.2)));
  // lo sportello: la brace dell'automa, la lanterna del Custode
  const cy = 0.9, cz = zf(0, cy), R = boss ? 0.2 : 0.14;
  body.add(k.loft([{ p: [0, cy, cz - 0.05], w: R * 1.18, l: 0.75 }, { p: [0, cy, cz + 0.03], w: R * 1.08, l: 1.15 }], lit, LUCIDO, { seg: 14, b: -0.02 }));
  body.add(k.loft([{ p: [0, cy, cz - 0.02], w: R * 0.86 }, { p: [0, cy, cz + 0.022], w: R * 0.8 }], a, x.P(a, 1.7), { seg: 12, b: 0.02 }));
  if (boss) {
    // la toppa: la serratura che nessuna chiave apre più, nera sulla luce
    body.add(k.loft([{ p: [0, cy + 0.045, cz + 0.03], w: 0.055 }, { p: [0, cy + 0.045, cz + 0.055], w: 0.05 }], '#1c1410', M, { seg: 9 }), k.loft([{ p: [0, cy + 0.03, cz + 0.043], w: 0.02, d: 0.012 }, { p: [0, cy - 0.11, cz + 0.043], w: 0.046, d: 0.012 }], '#1c1410', M, { seg: 4 }));
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; body.add(at(k.sph(0.022, '#ffe6b0', LUCIDO, 5), Math.sin(t) * R * 1.13, cy + Math.cos(t) * R * 1.13, cz + 0.02)); }
  } else for (const u of [-0.07, 0, 0.07]) body.add(limb(k, [[u, cy - 0.12, cz + 0.028], [u, cy, cz + 0.05], [u, cy + 0.12, cz + 0.028]], [0.013, 0.015, 0.013], dark, { seg: 5, m: M }));
  // sulla schiena: comignoli e l'ingranaggio che gira
  for (const s of [-1, 1]) {
    body.add(limb(k, [[s * 0.2, 1.05, -0.24], [s * 0.22, 1.3, -0.32], [s * 0.21, boss ? 1.62 : 1.48, -0.32]], [0.06, 0.055, 0.062], dark, { seg: 8, m: M }));
    body.add(k.loft([{ p: [s * 0.21, boss ? 1.6 : 1.46, -0.32], w: 0.078, l: 0.9 }, { p: [s * 0.21, boss ? 1.65 : 1.51, -0.32], w: 0.074, l: 1.2 }], lit, M, { seg: 8, b: -0.02 }));
  }
  // gira attorno al suo asse: il perno sta disteso, la ruota dentro in piedi
  const gir = at(group(at(ruota(x, boss ? 0.3 : 0.23, boss ? 14 : 11, lit), 0, 0, 0, -Math.PI / 2, 0, 0)), 0, 0.96, -0.39, Math.PI / 2, 0, 0);
  body.add(gir);
  const arm = (s: number) => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [s * 0.02, -0.11, 0], w: 0.18, l: 0.7 }, { p: [s * 0.02, 0.0, 0], w: 0.2 }, { p: [s * 0.015, 0.11, 0], w: 0.15, l: 1.15 }, { p: [s * 0.01, 0.17, 0], w: 0.06, l: 1.25 }], c, M, { seg: 11 }));
    g.add(k.loft([{ p: [s * 0.02, -0.12, 0], w: 0.193, l: 0.9 }, { p: [s * 0.02, -0.075, 0], w: 0.203, l: 1.2 }], lit, M, { seg: 11, a: 0.002, b: 0.002 }));
    g.add(limb(k, [[s * 0.03, -0.1, 0], [s * 0.05, -0.32, 0.01]], [0.07, 0.06], dark, { seg: 7, m: M, n: 2 }));
    g.add(k.loft([{ p: [s * 0.05, -0.3, 0.01], w: 0.09, l: 0.8 }, { p: [s * 0.055, -0.4, 0.03], w: boss ? 0.16 : 0.13 }, { p: [s * 0.055, -0.58, 0.05], w: boss ? 0.15 : 0.12, l: 1.05 }, { p: [s * 0.055, -0.62, 0.055], w: 0.1, l: 1.15 }], c, M, { seg: 10 }));
    for (const y of [-0.42, -0.56]) g.add(k.loft([{ p: [s * 0.055, y - 0.016, 0.04], w: boss ? 0.168 : 0.136 }, { p: [s * 0.055, y + 0.016, 0.04], w: boss ? 0.17 : 0.138, l: 1.2 }], lit, M, { seg: 10, a: 0.002, b: 0.002 }));
    if (boss && s > 0) {
      // al posto della mano destra, la forma della chiave perduta: canna e tre denti
      g.add(limb(k, [[0.055, -0.6, 0.06], [0.055, -0.9, 0.09], [0.055, -1.22, 0.12]], [0.055, 0.045, 0.05], lit, { seg: 8, m: LUCIDO }));
      for (const [y, l] of [[-0.98, 0.2], [-1.08, 0.13], [-1.18, 0.22]] as const) g.add(k.loft([{ p: [0.055, y, 0.1], w: 0.034, d: 0.034, n: 4 }, { p: [0.055, y, 0.1 + l], w: 0.038, d: 0.03, n: 4, l: 1.15 }], lit, LUCIDO, { seg: 8 }));
      for (const y of [-0.68, -0.78]) g.add(k.loft([{ p: [0.055, y - 0.018, 0.07], w: 0.07 }, { p: [0.055, y + 0.018, 0.07], w: 0.072 }], dark, M, { seg: 9, a: 0.002, b: 0.002 }));
    } else {
      // tenaglia a tre dita
      for (const [t, q] of [[0.5, 0], [2.6, 0], [4.6, 0]] as const) { const S = Math.sin(t + q), C = Math.cos(t + q); g.add(limb(k, [[s * 0.055 + S * 0.05, -0.6, 0.06 + C * 0.05], [s * 0.055 + S * 0.14, -0.71, 0.07 + C * 0.13], [s * 0.055 + S * 0.09, -0.83, 0.08 + C * 0.08]], [0.036, 0.034, 0.012], lit, { seg: 6, m: M, n: 5 })); }
    }
    return at(g, s * 0.47, 1.12, 0);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // la testa: un elmo da palombaro con la feritoia accesa
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, -0.13, 0], w: 0.15, l: 0.7 }, { p: [0, -0.07, 0], w: 0.185 }, { p: [0, 0.05, 0], w: 0.2, l: 1.02 }, { p: [0, 0.16, -0.01], w: 0.155, l: 1.12 }, { p: [0, 0.225, -0.015], w: 0.06, l: 1.2 }], c, M, { seg: 12 }));
  const hz = (px: number) => Math.sqrt(Math.max(0, 0.196 * 0.196 - px * px)) + 0.002;
  head.add(k.geo(ribbon([[-0.14, 0.03], [0, 0.02], [0.14, 0.03]], 0.1, hz, 0.008, '#1a1210', 0.85, 0.85)));
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.07, 0.026, 0.034, 0.03, 2.2, 9), hz, 0.018, a), x.P(a, 1.9)));
    // ghiere attorno alle lenti e viti alle tempie
    head.add(at(k.mesh(new THREE.TorusGeometry(0.046, 0.0115, 5, 12), lit, LUCIDO), s * 0.07, 0.026, hz(0.07) + 0.016, 0, s * 0.36, 0));
    head.add(k.loft([{ p: [s * 0.18, 0.02, 0], w: 0.055, l: 0.8 }, { p: [s * 0.235, 0.02, 0], w: 0.05, l: 1.1 }], dark, M, { seg: 7 }));
  }
  head.add(limb(k, [[-0.13, 0.095, 0.155], [0, 0.112, 0.2], [0.13, 0.095, 0.155]], [0.018, 0.026, 0.018], lit, { seg: 6, m: M, n: 6 }));
  head.add(limb(k, [[0, 0.09, 0.19], [0, 0.225, 0.05], [0, 0.225, -0.09], [0, 0.06, -0.2]], [0.016, 0.026, 0.026, 0.016], lit, { seg: 6, m: M, n: 7 }));
  const jaw = group(k.loft([{ p: [0, 0, -0.02], w: 0.15, d: 0.05, l: 0.75 }, { p: [0, 0, 0.09], w: 0.13, d: 0.052 }, { p: [0, 0.004, 0.135], w: 0.09, d: 0.042, l: 1.12 }], dark, M, { seg: 9 }));
  for (const u of [-0.06, -0.02, 0.02, 0.06]) jaw.add(limb(k, [[u, -0.025, 0.137 - Math.abs(u) * 0.3], [u, 0.03, 0.14 - Math.abs(u) * 0.3]], [0.01, 0.01], lit, { seg: 4, m: M, n: 1 }));
  at(jaw, 0, -0.1, 0.05);
  head.add(jaw);
  if (boss) {
    // corona di chiavi spezzate attorno all'elmo
    for (let i = 0; i < 7; i++) {
      const t = -1.9 + (i / 6) * 3.8, S = Math.sin(t), C = Math.cos(t), h = i % 2 ? 0.2 : 0.29;
      head.add(limb(k, [[S * 0.15, 0.12, -C * 0.13 - 0.01], [S * 0.19, 0.12 + h * 0.6, -C * 0.17 - 0.02], [S * 0.22, 0.12 + h, -C * 0.2 - 0.03]], [0.02, 0.016, 0.017], i % 2 ? '#d8d0c0' : '#e8b860', { seg: 6, m: LUCIDO, n: 3 }));
      head.add(at(k.mesh(new THREE.TorusGeometry(0.042, 0.013, 5, 9), i % 2 ? '#d8d0c0' : '#e8b860', LUCIDO), S * 0.235, 0.16 + h, -C * 0.215 - 0.035, 0, -t, 0));
    }
  }
  at(head, 0, 1.44, 0.07);
  body.add(head);
  if (boss) {
    // il mazzo di chiavi alla cintura e un pezzo di mantello dei Fondatori
    const mazzo = new THREE.Group();
    mazzo.add(at(k.mesh(new THREE.TorusGeometry(0.085, 0.014, 5, 12), lit, LUCIDO), 0, -0.08, 0));
    for (const [rz, l] of [[-0.5, 0.2], [-0.1, 0.26], [0.35, 0.22]] as const) { const q = group(limb(k, [[0, -0.02, 0], [0, -l, 0]], [0.016, 0.016], '#c8c0b0', { seg: 5, m: LUCIDO, n: 1 }), k.loft([{ p: [0, -l + 0.03, 0], w: 0.016, n: 4 }, { p: [0.05, -l + 0.03, 0], w: 0.018, n: 4 }], '#c8c0b0', LUCIDO, { seg: 6 })); mazzo.add(at(q, rz * 0.12, -0.15, 0, 0, 0, rz)); }
    x.sway.push(mazzo);
    body.add(at(mazzo, -0.3, 0.62, 0.17));
    stracci(x, body, 0.36, 0.62, '#2e4a6a', 0, 1.14, -0.27, { back: true, bow: 0.12, rag: 0.4 });
    for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.3, 1.18, -0.2], w: 0.05 }, { p: [s * 0.3, 1.2, -0.24], w: 0.046, l: 1.2 }], '#e8b860', LUCIDO, { seg: 8 }));
  }
  x.spin.push(gir);
  body.scale.setScalar(boss ? 1.72 : 0.98);
  return x.done({ legL, legR, armL, armR, head, jaw, height: boss ? 3 : 1.75, hover: 0, kind: 'umano', style: 'schianto', tip: boss ? new THREE.Vector3(0.05, -1.15, 0.2) : undefined });
}
export const automa = (x: Ctx): Rig => telaio(x, false);
export const bossCustode = (x: Ctx): Rig => telaio(x, true);
