// I due eroi che non sono umani: Ferro, il golem di lapidi, e Ignazio, il draghetto.
import * as THREE from 'three';
import { palpebre } from './viso';
import type { Hat, Skin } from '../game/heroes';
import { at, group, shade, type Kit, type Rig } from './models';
import { onProfile, profile, ribbon, sheet, type V3 } from './forme-corpi';
import { BONE, METAL, chiara, glowOf, hat, mix } from './umani';
import { weapon } from './armi';
import { limb, spike, testa } from './mostri';

/** Pietra squadrata coi bordi consumati: una scatola che si stringe e si allarga ad anelli. */
export function pietra(k: Kit, rows: readonly (readonly [number, number, number, number, number])[], c: string, o: { n?: number; seg?: number; m?: Parameters<Kit['mat']>[1] } = {}) {
  // [altezza, mezza larghezza, mezza profondità, avanti, luce]
  return k.loft(rows.map(([y, w, d, z, l]) => ({ p: [0, y, z] as V3, w, d, n: o.n ?? 4.5, l })), c, o.m, { seg: o.seg ?? 8, a: 0.01, b: 0.015 });
}

export function buildGolem(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin): Rig {
  const main = chiara(s.main), second = chiara(s.second);
  const glow = { emissive: s.trim, ei: 1.2 };
  const light = mix(main, '#d8dce8', 0.16);
  // gambe: due blocchi incastrati, il piede largo di lastra
  const leg = (x: number) => at(group(
    pietra(k, [[-0.2, 0.1, 0.11, 0, 0.72], [-0.1, 0.125, 0.135, 0, 0.9], [0.04, 0.115, 0.13, 0, 1]], second),
    pietra(k, [[-0.35, 0.155, 0.19, 0.035, 0.7], [-0.29, 0.155, 0.19, 0.035, 0.95], [-0.19, 0.115, 0.13, 0, 1.15]], shade(main, 0.85)),
  ), x, 0.36, 0);
  const legL = leg(-0.175), legR = leg(0.175);
  body.add(legL, legR);
  // busto a trapezio: largo in alto, stretto in vita, con la schiena gobba
  const T = [[0.36, 0.24, 0.18, 0, 0.68], [0.45, 0.28, 0.2, 0, 0.82], [0.62, 0.33, 0.23, 0.01, 0.95], [0.82, 0.39, 0.25, 0, 1.08], [0.95, 0.35, 0.22, -0.02, 1.2], [1.0, 0.24, 0.16, -0.03, 1.28]] as const;
  body.add(pietra(k, T, main, { n: 3.6, seg: 12 }));
  const P = profile(T.map(([y, w, d, z]) => ({ y, w, d, z, n: 3.6 })));
  const z = (x: number, y: number) => onProfile(P, x, y)[2];
  // dove si allaccia un'armatura: davanti alla lapide, che sporge dal petto
  body.userData.petto = { P, y0: 0.5, y1: 0.93, w: 0.3, lift: 0.078 };
  // lapide in rilievo sul petto, con la cima tonda, la croce accesa e il nome inciso
  const slab = (u: number, v: number): V3 => {
    const a = (u - 0.5) * 2;
    const w = v < 0.62 ? 0.175 : 0.175 * Math.sqrt(Math.max(0.02, 1 - Math.pow((v - 0.62) / 0.38, 2)));
    const y = 0.48 + v * 0.46;
    return [a * w, y, z(0, Math.min(0.9, y)) + 0.05];
  };
  body.add(k.geo(sheet(slab, 4, 9, 0.07, light, (_u, v) => 0.82 + v * 0.35)));
  const ts = (_x: number, y: number) => z(0, Math.min(0.9, y)) + 0.05;
  body.add(k.geo(ribbon([[0, 0.6], [0, 0.86]], 0.048, ts, 0.012, s.trim, 0.85, 0.85), glow), k.geo(ribbon([[-0.085, 0.775], [0.085, 0.775]], 0.048, ts, 0.0145, s.trim, 0.85, 0.85), glow));
  for (const [y, w] of [[0.555, 0.11], [0.52, 0.08]]) body.add(k.geo(ribbon([[-w, y], [w, y]], 0.014, ts, 0.01, shade(main, 0.45), 1, 1)));
  // crepe che brillano, a zig-zag, davanti e sulla schiena
  const crack = (pts: [number, number][], f = 1) => {
    const g = k.geo(ribbon(pts.map(([x, y]) => [x * f, y]), 0.022, (x, y) => z(x, y) + (f < 0 ? 0.03 : 0), 0.012, s.trim, 0.9, 0.2), glow);
    if (f < 0) g.rotation.y = Math.PI;
    body.add(g);
  };
  crack([[-0.2, 0.94], [-0.255, 0.84], [-0.22, 0.75], [-0.27, 0.65]]);
  crack([[0.2, 0.58], [0.245, 0.67], [0.22, 0.76], [0.28, 0.88]]);
  crack([[0.05, 0.9], [-0.04, 0.78], [0.05, 0.66], [0.0, 0.52]], -1);
  // schegge di lapide piantate nella gobba: la sagoma dall'alto
  for (const [x, h, r] of [[-0.17, 0.2, 0.25], [0.03, 0.29, 0.0], [0.2, 0.16, -0.3]] as const) {
    const m = pietra(k, [[-0.06, 0.07, 0.035, 0, 0.7], [h * 0.65, 0.066, 0.03, 0, 1], [h, 0.032, 0.022, 0, 1.3]], light);
    body.add(at(m, x, 0.97, -0.13, -0.32, 0, r));
  }
  if (s.glow) for (const [x, y, w] of [[-0.26, 0.97, 0.1], [0.25, 0.95, 0.12], [0.08, 0.99, 0.08]]) body.add(k.loft([{ p: [x, y - 0.02, 0.05], w, d: w * 0.8 }, { p: [x, y + 0.03, 0.04], w: w * 0.75, d: w * 0.6, l: 1.3 }], shade(s.glow, 0.55), undefined, { seg: 7, b: 0.02 }));
  // braccia: spalla di roccia, avambraccio a mazza con la fascia accesa, dita di pietra e catena
  const arm = (side: number) => {
    const a = new THREE.Group();
    const sh = pietra(k, [[-0.13, 0.13, 0.13, 0, 0.72], [-0.02, 0.175, 0.175, 0, 0.95], [0.08, 0.15, 0.155, 0, 1.15], [0.13, 0.08, 0.09, 0, 1.28]], light, { n: 3.4 });
    sh.rotation.z = -side * 0.22;
    a.add(at(sh, side * 0.02, 0.02, 0, 0, 0, -side * 0.22));
    a.add(pietra(k, [[-0.34, 0.085, 0.085, 0.0, 0.8], [-0.08, 0.1, 0.1, 0, 0.95]], shade(main, 0.8)));
    a.add(pietra(k, [[-0.6, 0.125, 0.125, 0.02, 0.75], [-0.52, 0.17, 0.17, 0.02, 0.92], [-0.4, 0.165, 0.165, 0.01, 1.05], [-0.31, 0.12, 0.12, 0, 1.2]], second));
    a.add(pietra(k, [[-0.425, 0.178, 0.178, 0.012, 1], [-0.385, 0.176, 0.176, 0.01, 1.15]], s.trim, { m: glowOf(s, 1).emissive ? { emissive: s.trim, ei: 0.8 } : glow }));
    for (let i = 0; i < 3; i++) a.add(pietra(k, [[-0.66, 0.036, 0.045, 0.11, 0.8], [-0.56, 0.044, 0.05, 0.12, 1.1]], shade(second, 1.1)).translateX((i - 1) * 0.09));
    for (let i = 0; i < 5; i++) a.add(at(k.mesh(new THREE.TorusGeometry(0.026, 0.009, 4, 7), '#8a90a0', METAL), side * 0.12, -0.13 - i * 0.042, 0.1 - Math.abs(i - 2) * 0.008, i % 2 ? 1.2 : 0, 0.3, 0));
    return at(a, side * 0.5, 0.88, 0);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // testa: un blocco incassato, visiera sporgente e due occhi che ardono nella fessura
  const head = new THREE.Group();
  head.add(pietra(k, [[-0.13, 0.13, 0.12, 0.02, 0.8], [-0.04, 0.165, 0.15, 0.01, 0.95], [0.06, 0.17, 0.155, 0, 1.08], [0.13, 0.15, 0.14, -0.01, 1.2], [0.17, 0.09, 0.09, -0.02, 1.3]], main, { n: 4 }));
  head.add(pietra(k, [[0.045, 0.185, 0.17, 0.012, 0.85], [0.085, 0.188, 0.176, 0.012, 1.25]], light, { n: 4 }));
  head.add(k.geo(ribbon([[-0.125, 0.012], [0.125, 0.012]], 0.062, () => 0.158, 0.006, '#0c0a10', 0.7, 0.7)));
  for (const x of [-1, 1]) head.add(k.geo(ribbon([[x * 0.062 - 0.036, 0.012 + x * 0.006], [x * 0.062 + 0.036, 0.012 - x * -0.006]], 0.038, () => 0.158, 0.013, s.trim, 0.7, 0.7), { emissive: s.trim, ei: 1.7 }));
  for (const x of [-0.05, 0, 0.05]) head.add(k.geo(ribbon([[x, -0.05], [x, -0.1]], 0.016, () => 0.148, 0.008, '#17141c', 1, 0.6)));
  at(head, 0, 1.08, 0.07);
  body.add(head);
  return { root, body, legL, legR, armL, armR, head, mats: k.mats, pulse: k.mats.filter((m) => m.emissiveIntensity >= 1.5), height: 1.2, hover: 0, kind: 'umano', style: 'schianto' };
}

/** Ignazio: draghetto tozzo e fiero, pancia a placche, ali a membrana con le dita d'osso, coda che finisce in fiamma. */
export function buildDragon(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin, hatKind: Hat): Rig {
  const main = chiara(s.main), belly = s.second;
  const glow = glowOf(s, 0.5);
  const eye = s.eyes ?? '#ffd070';
  const dark = shade(main, 0.66), light = mix(main, belly, 0.35);
  const leg = (x: number) => {
    const g = group(limb(k, [[0, 0.1, -0.01], [x * 0.12, 0.0, 0.03], [x * 0.1, -0.12, 0.03], [0, -0.23, 0]], [0.1, 0.13, 0.095, 0.07], main, { seg: 9 }));
    g.add(k.loft([{ p: [0, -0.235, -0.06], w: 0.065, d: 0.04 }, { p: [0, -0.232, 0.04], w: 0.092, d: 0.05, l: 1.1 }, { p: [0, -0.245, 0.12], w: 0.085, d: 0.036, l: 1.15 }], light, undefined, { seg: 8 }));
    for (const q of [-1, 0, 1]) g.add(spike(k, [[q * 0.052, -0.245, 0.13], [q * 0.056, -0.25, 0.17], [q * 0.056, -0.272, 0.195]], 0.019, BONE));
    return at(g, x * 0.16, 0.28, 0);
  };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // corpo a pera, petto in fuori, un volume solo fino al collo
  const T = [[0.27, 0.2, 0.2, 0, 0.72], [0.38, 0.29, 0.29, 0.02, 0.88], [0.54, 0.31, 0.31, 0.03, 1], [0.7, 0.265, 0.26, 0.02, 1.06], [0.84, 0.19, 0.185, 0.02, 1.1], [0.97, 0.145, 0.15, 0.04, 1.12]] as const;
  body.add(k.loft(T.map(([y, w, d, z, l]) => ({ p: [0, y, z] as V3, w, d, l })), main, undefined, { seg: 14 }));
  const P = profile(T.map(([y, w, d, z]) => ({ y, w, d, z, n: 2 })));
  body.userData.petto = { P, y0: 0.5, y1: 0.88, w: 0.2, lift: 0.04 };
  // placche della pancia: fasce larghe sovrapposte come tegole
  for (let i = 0; i < 7; i++) {
    const y0 = 0.31 + i * 0.088;
    const w = [0.15, 0.19, 0.2, 0.185, 0.155, 0.12, 0.1][i];
    body.add(k.geo(sheet((u, v) => onProfile(P, (u - 0.5) * 2 * w, y0 + v * 0.1 - Math.pow((u - 0.5) * 2, 2) * -0.012, 0.022 - v * 0.012), 5, 1, 0.014, mix(belly, '#ffe8b0', 0.22), (_u, v) => (v ? 1.12 : 0.78)), glow));
  }
  // cresta dorsale a lame, dalla nuca alla coda
  for (let i = 0; i < 6; i++) {
    const y = 0.98 - i * 0.125;
    const q = P.at(y);
    const zb = q.z - q.d;
    const h = 0.12 + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.06;
    body.add(k.loft([{ p: [0, y, zb + 0.03], w: 0.018, d: 0.07, l: 0.85 }, { p: [0, y + h * 0.35, zb - h * 0.45], w: 0.014, d: 0.045 }, { p: [0, y + h * 0.55, zb - h], w: 0.003, d: 0.006, l: 1.35 }], s.trim, glow, { seg: 6 }));
  }
  const tail = new THREE.Group();
  at(tail, 0, 0.36, -0.2);
  const tp: V3[] = [[0, 0.02, 0.06], [0, -0.1, -0.16], [0, -0.12, -0.38], [0, 0.02, -0.56], [0, 0.18, -0.6]];
  tail.add(limb(k, tp, [0.17, 0.125, 0.085, 0.055, 0.03], main, { n: 8, seg: 9, l: [1, 0.9, 1.05] }));
  for (const [y, z, h] of [[-0.02, -0.17, 0.1], [-0.04, -0.33, 0.085], [0.04, -0.5, 0.07]]) tail.add(k.loft([{ p: [0, y - 0.02, z], w: 0.014, d: 0.045 }, { p: [0, y + h, z - 0.05], w: 0.003, d: 0.006, l: 1.3 }], s.trim, glow, { seg: 6 }));
  const fl = s.glow ?? '#ff8a2a';
  tail.add(k.loft([{ p: [0, 0.15, -0.6], w: 0.03 }, { p: [0, 0.23, -0.62], w: 0.075, l: 1 }, { p: [0.01, 0.32, -0.62], w: 0.05 }, { p: [0, 0.44, -0.65], w: 0.004, l: 1.3 }], s.trim, { emissive: fl, ei: 1.1 }, { seg: 7 }), k.loft([{ p: [0, 0.19, -0.6], w: 0.02 }, { p: [0, 0.25, -0.585], w: 0.05 }, { p: [0, 0.34, -0.6], w: 0.004 }], '#fff0b0', { emissive: '#ffd070', ei: 1.4 }, { seg: 6 }));
  body.add(tail);
  // ali: braccio, tre dita e la membrana a festoni tesa tra le punte (una lamina vera, piena da tutti i lati)
  const wing = (side: number) => {
    const g = new THREE.Group();
    const tips: V3[] = [[0.62, 0.42, -0.12], [0.68, 0.08, -0.2], [0.52, -0.2, -0.2], [0.2, -0.28, -0.12]];
    const elbow: V3 = [0.3, 0.32, -0.06];
    g.add(limb(k, [[0, 0, 0], [side * 0.17, 0.2, -0.02], [side * elbow[0], elbow[1], elbow[2]]], [0.05, 0.036, 0.034], main, { n: 4, seg: 7 }));
    for (const t of tips.slice(0, 3)) g.add(limb(k, [[side * elbow[0], elbow[1], elbow[2]], [side * (elbow[0] + t[0]) * 0.52, (elbow[1] + t[1]) / 2 + 0.05, (elbow[2] + t[2]) / 2], [side * t[0], t[1], t[2]]], [0.026, 0.018, 0.007], light, { n: 4, seg: 5 }));
    g.add(spike(k, [[side * elbow[0], elbow[1] + 0.02, elbow[2]], [side * 0.31, 0.4, -0.04], [side * 0.36, 0.47, -0.03]], 0.024, BONE));
    const memb = (u: number, v: number): V3 => {
      const f = u * 3;
      const i = Math.min(2, Math.floor(f));
      const m = f - i;
      const a = tips[i], b = tips[i + 1];
      const sag = 1 - Math.sin(m * Math.PI) * 0.2;
      const e: V3 = [(a[0] + (b[0] - a[0]) * m) * sag, (a[1] + (b[1] - a[1]) * m) * (i === 2 ? 1 : sag) , a[2] + (b[2] - a[2]) * m];
      const o: V3 = [elbow[0] * (1 - u), elbow[1] * (1 - u), elbow[2] * (1 - u)];
      return [side * (o[0] + (e[0] - o[0]) * v), o[1] + (e[1] - o[1]) * v, o[2] + (e[2] - o[2]) * v - Math.sin(v * Math.PI) * Math.sin(m * Math.PI) * 0.035];
    };
    g.add(k.geo(sheet(side > 0 ? (u, v) => memb(1 - u, v) : memb, 9, 4, 0.012, belly, (_u, v) => 0.7 + v * 0.45), s.glow ? { emissive: s.glow, ei: 0.25 } : undefined));
    return at(g, side * 0.14, 0.78, -0.14);
  };
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const arm = (x: number) => {
    const g = group(limb(k, [[-x * 0.05, 0.05, -0.02], [0, 0, 0], [x * 0.03, -0.1, 0.01], [0, -0.21, 0.05]], [0.06, 0.075, 0.056, 0.046], main, { n: 5, seg: 8 }), k.loft([{ p: [0, -0.19, 0.045], w: 0.045 }, { p: [0, -0.25, 0.06], w: 0.06, d: 0.05, l: 1.1 }], light, undefined, { seg: 7 }));
    const c = weapon(k, 'artigli', s);
    c.scale.setScalar(0.8);
    g.add(at(c, 0, -0.17, 0.02));
    return at(g, x * 0.26, 0.74, 0.1);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // testa grande: muso corto e largo, arcate fiere, narici, guance a spine e corna
  const head = new THREE.Group();
  at(head, 0, 1.08, 0.08);
  const R = 0.26;
  const H = testa(k, R, [[-0.75, 0.5, 0.5, 0.12, 0.8], [-0.4, 0.86, 0.82, 0.1, 0.95], [0.05, 1.0, 0.94, 0, 1.04], [0.45, 0.92, 0.86, -0.06, 1.1], [0.82, 0.55, 0.56, -0.1, 1.16]], main);
  head.add(H.mesh);
  head.add(k.loft([{ p: [0, -0.04, 0.12], w: 0.17, d: 0.115 }, { p: [0, -0.06, 0.26], w: 0.145, d: 0.088, l: 1.06 }, { p: [0, -0.055, 0.35], w: 0.115, d: 0.072, l: 1.12 }, { p: [0, -0.05, 0.395], w: 0.07, d: 0.045, l: 1.16 }], main, undefined, { seg: 10 }));
  head.add(k.loft([{ p: [0, -0.115, 0.1], w: 0.15, d: 0.045 }, { p: [0, -0.125, 0.26], w: 0.128, d: 0.04 }, { p: [0, -0.115, 0.365], w: 0.09, d: 0.03 }], mix(belly, '#ffe8b0', 0.22), undefined, { seg: 8 }));
  for (const x of [-1, 1]) {
    head.add(k.loft([{ p: [x * 0.05, 0.0, 0.33], w: 0.028 }, { p: [x * 0.052, 0.022, 0.37], w: 0.026, l: 1.2 }], main, undefined, { seg: 6 }), at(k.sph(0.014, '#1c0c0c', {}, 5), x * 0.054, 0.018, 0.395));
    head.add(spike(k, [[x * 0.085, -0.075, 0.33], [x * 0.092, -0.11, 0.34], [x * 0.088, -0.15, 0.33]], 0.016, BONE, { seg: 4 }));
    // occhi grandi e obliqui, orlo scuro e pupilla a fessura
    const O = (w: number, h: number, l: number, c: string, m?: Parameters<Kit['mat']>[1], dx = 0) => head.add(at(k.loft([{ p: [0, -h, 0], w: w * 0.45, d: 0.012 }, { p: [0, 0, 0], w, d: 0.018 }, { p: [0, h, 0], w: w * 0.6, d: 0.012 }], c, m, { seg: 8 }), x * (0.125 + dx), 0.05, 0.196 + l, -0.12, x * 0.5, x * 0.3));
    O(0.064, 0.056, 0, '#1a0c10');
    O(0.05, 0.042, 0.012, eye, { emissive: eye, ei: 1.5 });
    O(0.01, 0.04, 0.026, '#1a0c10', undefined, 0.006);
    // palpebra di scaglie: chiude l'occhio solo quando lo sbatte
    palpebre(head).add(at(k.loft([{ p: [0, -0.06, 0], w: 0.034, d: 0.02, l: 0.85 }, { p: [0, -0.012, 0.006], w: 0.068, d: 0.03 }, { p: [0, 0.06, 0], w: 0.044, d: 0.02, l: 1.2 }], main, undefined, { seg: 9 }), x * 0.125, 0.05, 0.21, -0.12, x * 0.5, x * 0.3), at(k.box(0.115, 0.009, 0.012, '#1a0c10'), x * 0.128, 0.036, 0.242, -0.12, x * 0.5, x * 0.3));
    head.add(limb(k, [[x * 0.05, 0.078, 0.255], [x * 0.13, 0.128, 0.22], [x * 0.22, 0.165, 0.12]], [0.024, 0.036, 0.014], dark, { n: 4, seg: 6 }));
    // corna all'indietro e spine sulle guance
    head.add(spike(k, [[x * 0.13, 0.19, -0.05], [x * 0.2, 0.33, -0.12], [x * 0.19, 0.46, -0.26]], 0.05, BONE, { seg: 7, tip: s.trim }));
    for (const [y, l] of [[-0.02, 0.13], [-0.09, 0.1]]) head.add(spike(k, [[x * 0.22, y, 0.0], [x * (0.24 + l * 0.6), y + 0.01, -0.05], [x * (0.24 + l), y + 0.04, -0.12]], 0.03, s.trim, { m: glow }));
  }
  const ht = hat(k, hatKind, { ...s, main, second: s.second }, 0.25, [], { c: new THREE.Vector3(), R: 0.28 });
  if (ht) head.add(ht);
  body.add(head);
  return { root, body, legL, legR, armL, armR, head, wings, wag: [tail], mats: k.mats, height: 1.3, hover: 0, kind: 'umano', style: 'artiglio' };
}
