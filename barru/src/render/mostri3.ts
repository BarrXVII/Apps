// Creature volanti, di pietra, di cristallo, di melma e d'altro mondo, con i loro boss: pipistrello,
// diavoletto, avvoltoio, falena, golem, cristalli, melma, ragni, scorpioni, vermi, funghi, fantasmi,
// il Cavaliere d'Ossa (e Vigilio), il Wyrm di Brina e la Madre delle Spore. Più le evocazioni.
import * as THREE from 'three';
import { at, group, shade, type Kit, type Rig } from './models';
import { decal, onProfile, oval, profile, ribbon, sheet, wrap, type V3 } from './forme-corpi';
import { BONE, LEATHER, METAL, mix } from './umani';
import { bocca, cinta, coda, limb, occhi, orecchio, spike, stracci, testa, tufts, zampe, type Ctx } from './mostri';
import { cranio, punta, raggiera } from './mostri2';

// ─────────── ali ───────────

/**
 * Ala a membrana: braccio, dita e pelle tesa tra le punte con i festoni. `tips` sono le punte
 * delle dita (a destra), `elbow` il polso da cui partono.
 */
export function alaMembrana(k: Kit, side: number, elbow: V3, tips: readonly V3[], c: string, bone: string, o: { w?: number; fest?: number; base?: V3; m?: Parameters<Kit['mat']>[1]; tone?: (u: number, v: number) => number | string } = {}) {
  const g = new THREE.Group();
  const w = o.w ?? 0.03;
  const M = (p: V3): V3 => [side * p[0], p[1], p[2]];
  g.add(limb(k, [[0, 0, 0], M([elbow[0] * 0.5, elbow[1] * 0.62, elbow[2] * 0.5]), M(elbow)], [w * 1.7, w * 1.15, w], bone, { n: 4, seg: 6 }));
  for (const t of tips) g.add(limb(k, [M(elbow), M([(elbow[0] + t[0]) * 0.52, (elbow[1] + t[1]) * 0.5 + 0.035, (elbow[2] + t[2]) * 0.5]), M(t)], [w * 0.85, w * 0.6, w * 0.22], bone, { n: 4, seg: 5 }));
  g.add(spike(k, [M(elbow), M([elbow[0] + 0.01, elbow[1] + w * 2, elbow[2]]), M([elbow[0] + 0.03, elbow[1] + w * 4, elbow[2] + w])], w * 0.6, BONE, { seg: 4 }));
  const n = tips.length;
  // la membrana va dal corpo (tutto il fianco) alle punte: u segue il bordo, v va dalla radice al bordo
  const all: V3[] = [...tips, o.base ?? [0.02, -0.16 * (o.fest ?? 1), 0]];
  const f = (u: number, v: number): V3 => {
    const q = u * n;
    const i = Math.min(n - 1, Math.floor(q));
    const t = q - i;
    const a = all[i], b = all[i + 1];
    const sag = 1 - Math.sin(t * Math.PI) * 0.17;
    const e: V3 = [(a[0] + (b[0] - a[0]) * t) * sag, (a[1] + (b[1] - a[1]) * t) * sag, a[2] + (b[2] - a[2]) * t];
    const k0 = Math.max(0, 1 - u * 1.15);
    const r: V3 = [elbow[0] * k0, elbow[1] * k0, elbow[2] * k0];
    return [side * (r[0] + (e[0] - r[0]) * v), r[1] + (e[1] - r[1]) * v, r[2] + (e[2] - r[2]) * v - Math.sin(v * Math.PI) * Math.sin(t * Math.PI) * w];
  };
  g.add(k.geo(sheet(side > 0 ? (u, v) => f(1 - u, v) : f, n * 3, 3, 0.008, c, (u, v) => o.tone?.(u, v) ?? 0.72 + v * 0.42), o.m));
  return g;
}

/** Ala di penne: braccio, copritrici chiare e remiganti lunghe che si aprono a ventaglio. */
export function alaPenne(k: Kit, side: number, L: number, c: string, dark: string, light: string, n = 8) {
  const g = new THREE.Group();
  g.add(limb(k, [[0, 0, 0], [side * L * 0.3, 0.05, 0.03], [side * L * 0.55, 0.03, 0.02]], [0.055, 0.045, 0.03], c, { n: 4, seg: 7 }));
  const row = (cnt: number, len0: number, len1: number, w: number, y: number, col: (i: number) => string, x0: number, x1: number, a0: number, a1: number) => {
    for (let i = 0; i < cnt; i++) {
      const t = i / (cnt - 1);
      const px = (x0 + (x1 - x0) * t) * L;
      const len = (len0 + (len1 - len0) * Math.pow(t, 1.2)) * L;
      const an = a0 + (a1 - a0) * t;
      const dx = Math.sin(an), dz = -Math.cos(an);
      const F = (u: number, v: number): V3 => { const ww = w * L * (v > 0.75 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((v - 0.75) / 0.27, 2))) : 0.8 + v * 0.26); const s = (u - 0.5) * 2 * ww; return [side * (px + dx * v * len - dz * s), y - v * 0.03 - i * 0.0025, 0.03 + dz * v * len + dx * s]; };
      g.add(k.geo(sheet(side > 0 ? F : (u, v) => F(1 - u, v), 2, 4, 0.008, col(i), (u, v) => (u === 0.5 ? 1.12 : 0.9) * (1.1 - v * 0.35))));
    }
  };
  row(n, 0.42, 0.62, 0.075, -0.012, (i) => (i % 2 ? dark : shade(dark, 1.25)), 0.08, 0.56, 0.05, 1.15);
  row(Math.max(4, n - 2), 0.22, 0.3, 0.075, 0.012, (i) => (i % 2 ? c : light), 0.08, 0.52, 0.05, 1.0);
  return g;
}

export function pipistrello(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const fur = mix(c, '#8a70a8', 0.3), dark = shade(c, 0.6), light = mix(c, '#c8b0e0', 0.45);
  body.add(k.loft([{ p: [0, -0.2, -0.02], w: 0.05, l: 0.8 }, { p: [0, -0.1, 0], w: 0.12, d: 0.11, l: 0.92 }, { p: [0, 0.04, 0.0], w: 0.16, d: 0.145, l: 1.02 }, { p: [0, 0.14, 0.02], w: 0.12, d: 0.11, l: 1.1 }], fur, undefined, { seg: 10 }));
  body.add(k.loft([{ p: [0, -0.12, 0.06], w: 0.06, d: 0.05 }, { p: [0, 0.02, 0.085], w: 0.1, d: 0.07 }, { p: [0, 0.12, 0.08], w: 0.07, d: 0.05 }], light, undefined, { seg: 8 }));
  tufts(k, body, [...raggiera(10, 0.11, 0.14, 0.01, 0.075, 0.025, 0, 0.05)], light, fur);
  tufts(k, body, [[[0, 0.08, -0.12], [0, 0.02, -0.08], 0.045], [[0, 0.0, -0.13], [0, -0.03, -0.08], 0.045], [[0, -0.09, -0.1], [0, -0.06, -0.06], 0.04]], dark);
  const head = new THREE.Group();
  const R = 0.135;
  const T = testa(k, R, [[-0.75, 0.5, 0.5, 0.15, 0.8], [-0.35, 0.92, 0.88, 0.08, 0.95], [0.1, 1.04, 0.98, 0, 1.04], [0.55, 0.88, 0.86, -0.04, 1.1], [0.88, 0.45, 0.45, -0.06, 1.16]], fur);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.42 * R, y: 0.1 * R, w: 0.25 * R, h: 0.22 * R, c: a, tilt: 0.3, brow: dark, browT: 0.14 * R });
  // foglia nasale e orecchie enormi
  head.add(k.loft([{ p: [0, -0.28 * R, 0.98 * R], w: 0.2 * R, d: 0.12 * R }, { p: [0, -0.08 * R, 1.08 * R], w: 0.16 * R, d: 0.09 * R, l: 1.1 }, { p: [0, 0.18 * R, 1.06 * R], w: 0.03 * R }], mix(fur, '#e8a0a8', 0.45), undefined, { seg: 7 }));
  for (const s of [-1, 1]) {
    head.add(at(orecchio(k, 0.085, 0.27, fur, a), s * 0.085, 0.085, -0.02, 0.12, s * 0.3, -s * 0.3));
    head.add(spike(k, [[s * 0.03, -0.075, 0.115], [s * 0.031, -0.11, 0.118], [s * 0.028, -0.145, 0.112]], 0.012, '#fbf4e0', { seg: 4 }));
  }
  const jaw = group(k.loft([{ p: [0, 0, -0.01], w: 0.06, d: 0.02 }, { p: [0, 0, 0.06], w: 0.04, d: 0.02, l: 1.1 }], '#4a1424', undefined, { seg: 7 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.022, 0.01, 0.055], [s * 0.022, 0.03, 0.058], [s * 0.02, 0.045, 0.055]], 0.008, '#fbf4e0', { seg: 4 }));
  at(jaw, 0, -0.085, 0.055);
  head.add(jaw);
  at(head, 0, 0.23, 0.05);
  body.add(head);
  const wing = (s: number) => at(alaMembrana(k, s, [0.34, 0.22, -0.03], [[0.76, 0.16, -0.08], [0.7, -0.14, -0.12], [0.44, -0.27, -0.1]], mix(c, a, 0.16), dark, { w: 0.022 }), s * 0.11, 0.06, -0.03);
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  for (const s of [-1, 1]) { body.add(limb(k, [[s * 0.055, -0.15, 0.0], [s * 0.065, -0.23, 0.02]], [0.026, 0.014], dark, { seg: 5 })); for (const t of [-1, 0, 1]) body.add(spike(k, [[s * 0.065 + t * 0.014, -0.225, 0.02], [s * 0.065 + t * 0.022, -0.26, 0.04], [s * 0.065 + t * 0.022, -0.29, 0.03]], 0.008, BONE, { seg: 4 })); }
  return x.done({ head, jaw, wings, height: 0.6, hover: 0.95, kind: 'volante', style: 'morso' });
}

export function diavoletto(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const dark = shade(c, 0.55), light = mix(c, '#ff9a50', 0.35);
  // monello panciuto con la brace che gli arde nella pancia
  body.add(k.loft([{ p: [0, -0.2, 0], w: 0.09, d: 0.085, l: 0.8 }, { p: [0, -0.1, 0.012], w: 0.155, d: 0.145, l: 0.95 }, { p: [0, 0.03, 0.01], w: 0.145, d: 0.13, l: 1.04 }, { p: [0, 0.13, 0], w: 0.11, d: 0.095, l: 1.1 }, { p: [0, 0.18, 0], w: 0.05, d: 0.05 }], c, undefined, { seg: 10 }));
  body.add(k.loft([{ p: [0, -0.06, 0.125], w: 0.085 }, { p: [0, -0.06, 0.158], w: 0.07 }], dark, undefined, { seg: 9 }), k.loft([{ p: [0, -0.06, 0.15], w: 0.06 }, { p: [0, -0.06, 0.168], w: 0.05 }], a, x.P(a, 1.6), { seg: 9 }));
  tufts(k, body, [[[0, 0.12, -0.08], [0, 0.03, -0.08], 0.035], [[0, 0.02, -0.12], [0, 0.0, -0.085], 0.035], [[0, -0.08, -0.12], [0, -0.03, -0.07], 0.03]], dark);
  for (const s of [-1, 1]) {
    // braccine e gambe con gli artigli
    body.add(limb(k, [[s * 0.11, 0.09, 0], [s * 0.19, 0.0, 0.05], [s * 0.15, -0.09, 0.13]], [0.045, 0.034, 0.034], c, { n: 4, seg: 7 }));
    for (const t of [-1, 0, 1]) body.add(spike(k, [[s * 0.15 + t * 0.022, -0.095, 0.145], [s * 0.15 + t * 0.028, -0.125, 0.17], [s * 0.15 + t * 0.026, -0.155, 0.165]], 0.012, '#2a1410', { seg: 4 }));
    body.add(limb(k, [[s * 0.07, -0.16, 0], [s * 0.1, -0.25, 0.03], [s * 0.08, -0.33, -0.01]], [0.055, 0.036, 0.024], dark, { n: 4, seg: 7 }), k.loft([{ p: [s * 0.08, -0.335, -0.02], w: 0.025, d: 0.018 }, { p: [s * 0.085, -0.34, 0.05], w: 0.035, d: 0.014 }], '#2a1410', undefined, { seg: 6 }));
  }
  // codina a freccia
  body.add(limb(k, [[0, -0.14, -0.1], [0.05, -0.2, -0.24], [0.13, -0.1, -0.32], [0.12, 0.04, -0.3]], [0.03, 0.022, 0.016, 0.014], c, { n: 6, seg: 6 }), k.loft([{ p: [0.12, 0.03, -0.3], w: 0.012 }, { p: [0.12, 0.055, -0.3], w: 0.045, d: 0.014 }, { p: [0.12, 0.13, -0.3], w: 0.003 }], a, x.P(a, 1.2), { seg: 5 }));
  const head = new THREE.Group();
  const R = 0.155;
  const T = testa(k, R, [[-0.8, 0.42, 0.45, 0.2, 0.8], [-0.4, 0.86, 0.82, 0.1, 0.95], [0.05, 1.04, 0.96, 0, 1.04], [0.5, 0.92, 0.86, -0.04, 1.1], [0.86, 0.5, 0.5, -0.06, 1.16]], c);
  head.add(T.mesh);
  occhi(x, head, T.surf, { x: 0.4 * R, y: 0.12 * R, w: 0.27 * R, h: 0.22 * R, c: '#ffe070', tilt: 0.38, brow: dark, browT: 0.14 * R, slit: true });
  head.add(k.loft([{ p: [0, 0.02 * R, 0.95 * R], w: 0.09 * R }, { p: [0, -0.2 * R, 1.14 * R], w: 0.15 * R, l: 1.1 }, { p: [0, -0.3 * R, 1.0 * R], w: 0.1 * R, l: 0.75 }], light, undefined, { seg: 6 }));
  for (const s of [-1, 1]) {
    head.add(spike(k, [[s * 0.45 * R, 0.6 * R, 0.1 * R], [s * 1.05 * R, 1.05 * R, 0.1 * R], [s * 0.95 * R, 1.75 * R, 0.35 * R]], 0.045, '#3a2420', { seg: 7, tip: a }));
    head.add(k.geo(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * (0.9 + t * 0.95) * R, (0.0 + (v - 0.5) * 0.62 * (1 - t) + t * 0.45) * R, (-0.1 - t * 0.35) * R]; }, 3, 2, 0.1 * R, c, (u) => ((s > 0 ? u : 1 - u) < 0.5 ? 0.68 : 1.1))));
  }
  // ciuffo di fiamma fra le corna
  head.add(k.loft([{ p: [0, 0.8 * R, -0.05 * R], w: 0.05 }, { p: [0, 1.15 * R, -0.05 * R], w: 0.065 }, { p: [0.01, 1.6 * R, -0.15 * R], w: 0.035 }, { p: [0, 2.05 * R, -0.35 * R], w: 0.003 }], '#ff7a1a', x.P('#ff7a1a', 1.5), { seg: 7 }), k.loft([{ p: [0, 0.9 * R, 0.12 * R], w: 0.03 }, { p: [0, 1.2 * R, 0.14 * R], w: 0.04 }, { p: [0, 1.65 * R, 0.02 * R], w: 0.003 }], '#ffd860', x.P('#ffd860', 1.6), { seg: 6 }));
  const jaw = group(k.loft([{ p: [0, 0, -0.01], w: 0.075, d: 0.022, l: 0.85 }, { p: [0, 0, 0.075], w: 0.05, d: 0.022, l: 1.05 }], c, undefined, { seg: 8 }));
  bocca(k, head, T.surf, -0.46 * R, 0.42 * R, 0.12 * R, 5, -1, '#2a0a0a', 0.3);
  at(jaw, 0, -0.68 * R, 0.3 * R);
  head.add(jaw);
  at(head, 0, 0.29, 0.03);
  body.add(head);
  const wing = (s: number) => at(alaMembrana(k, s, [0.28, 0.24, -0.04], [[0.64, 0.24, -0.1], [0.66, -0.06, -0.12], [0.42, -0.22, -0.08]], mix(c, '#ff5a20', 0.35), dark, { w: 0.022, m: { emissive: a, ei: 0.12 } }), s * 0.08, 0.08, -0.08);
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const em = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; em.add(at(k.loft([{ p: [0, -0.015, 0], w: 0.006 }, { p: [0, 0, 0], w: 0.014 }, { p: [0, 0.035, 0], w: 0.002 }], a, x.P(a, 1.8), { seg: 5 }), Math.sin(t) * 0.38, 0.0 + (i % 3) * 0.14, Math.cos(t) * 0.38)); }
  x.spin.push(em);
  body.add(em);
  return x.done({ head, jaw, wings, height: 0.6, hover: 0.9, kind: 'volante', style: 'artiglio' });
}

export function avvoltoio(x: Ctx): Rig {
  const { k, body, c } = x;
  const dark = shade(c, 0.6), light = mix(c, '#c8a880', 0.35), ruff = '#efe4d0', pink = '#d88a78';
  body.add(k.loft([{ p: [0, -0.04, -0.3], w: 0.06, d: 0.05, l: 0.85 }, { p: [0, 0, -0.18], w: 0.13, d: 0.12, l: 0.95 }, { p: [0, 0.02, 0.0], w: 0.175, d: 0.16, l: 1.02 }, { p: [0, 0.05, 0.13], w: 0.14, d: 0.13, l: 1.06 }, { p: [0, 0.09, 0.2], w: 0.08, d: 0.08 }], c, undefined, { seg: 10 }));
  body.add(k.loft([{ p: [0, -0.07, -0.12], w: 0.08, d: 0.06 }, { p: [0, -0.065, 0.06], w: 0.11, d: 0.08 }, { p: [0, 0.0, 0.18], w: 0.08, d: 0.07 }], light, undefined, { seg: 8 }));
  // collare di piume bianche: il segno che si riconosce dall'alto
  tufts(k, body, Array.from({ length: 13 }, (_, i) => { const t = (i / 13) * Math.PI * 2; return [[Math.sin(t) * 0.085, 0.1 + Math.cos(t) * 0.075, 0.19 - Math.cos(t) * 0.02], [Math.sin(t) * 0.085, Math.cos(t) * 0.075, -0.05], 0.045] as [V3, V3, number]; }), ruff, '#d0c0a8');
  // coda a ventaglio
  for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.22; body.add(k.geo(sheet((u, v) => { const L = 0.1 + v * 0.26; const w = 0.035 * (0.7 + v * 0.5); return [Math.sin(t) * L + (u - 0.5) * 2 * w, -0.03 - v * 0.03 - Math.abs(i - 2) * 0.004, -0.2 - Math.cos(t) * L]; }, 2, 3, 0.01, i % 2 ? dark : c, (_u, v) => 1.1 - v * 0.35))); }
  for (const s of [-1, 1]) { body.add(limb(k, [[s * 0.07, -0.1, -0.02], [s * 0.08, -0.2, 0.0], [s * 0.075, -0.26, 0.02]], [0.045, 0.026, 0.014], light, { n: 4, seg: 6 })); for (const t of [-1, 0, 1]) body.add(spike(k, [[s * 0.075 + t * 0.012, -0.255, 0.025], [s * 0.075 + t * 0.028, -0.285, 0.06], [s * 0.075 + t * 0.03, -0.32, 0.055]], 0.012, '#d8b060', { seg: 4 })); }
  const head = new THREE.Group();
  // collo nudo a esse, testa pelata, becco a uncino
  head.add(limb(k, [[0, -0.09, -0.06], [0, 0.02, 0.02], [0, 0.1, 0.0], [0, 0.15, 0.05]], [0.05, 0.042, 0.04, 0.05], pink, { n: 6, seg: 8 }));
  head.add(k.loft([{ p: [0, 0.17, -0.03], w: 0.055, l: 0.95 }, { p: [0, 0.19, 0.05], w: 0.075, d: 0.07 }, { p: [0, 0.175, 0.13], w: 0.05, d: 0.048, l: 1.08 }], pink, undefined, { seg: 9 }));
  head.add(limb(k, [[0, 0.18, 0.13], [0, 0.185, 0.2], [0, 0.155, 0.26], [0, 0.1, 0.265]], [0.04, 0.036, 0.026, 0.005], '#e8c070', { n: 6, seg: 7, tip: '#3a2c22', flat: 1.15 }));
  for (const s of [-1, 1]) { head.add(at(k.sph(0.02, '#ffb02a', x.P('#ff8a1a', 1.7), 7), s * 0.056, 0.205, 0.09), limb(k, [[s * 0.03, 0.235, 0.125], [s * 0.065, 0.24, 0.085], [s * 0.075, 0.235, 0.03]], [0.01, 0.014, 0.006], shade(pink, 0.6), { seg: 5 })); }
  tufts(k, head, [[[0, 0.24, 0.0], [0, 0.045, -0.06], 0.02], [[0.015, 0.22, -0.05], [0.01, 0.02, -0.06], 0.02]], dark);
  const jaw = group(limb(k, [[0, 0, 0], [0, -0.005, 0.06], [0, 0.004, 0.105]], [0.024, 0.02, 0.006], shade('#e8c070', 0.8), { seg: 6 }));
  at(jaw, 0, 0.145, 0.13);
  head.add(jaw);
  at(head, 0, 0.12, 0.24);
  body.add(head);
  const wing = (s: number) => at(alaPenne(k, s, 0.92, c, dark, light), s * 0.12, 0.07, 0.06);
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  return x.done({ head, jaw, wings, height: 0.6, hover: 1.05, kind: 'volante', style: 'artiglio' });
}

export function falena(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const fur = '#e4dcf0', dark = shade(c, 0.5);
  body.add(k.loft(Array.from({ length: 9 }, (_, i) => ({ p: [0, -0.01 - i * 0.004, -0.02 - i * 0.042] as V3, w: (i % 2 ? 0.066 : 0.056) * (1 - i * 0.075), c: i % 4 === 1 ? a : i % 2 ? mix(c, '#ffffff', 0.12) : dark })), c, undefined, { seg: 8 }));
  body.add(k.loft([{ p: [0, 0, -0.03], w: 0.06 }, { p: [0, 0.01, 0.05], w: 0.092 }, { p: [0, 0.015, 0.13], w: 0.07 }], fur, undefined, { seg: 9 }));
  tufts(k, body, [...raggiera(10, 0.07, 0.03, 0.06, 0.05, 0.03, -0.03, 0.04), ...raggiera(8, 0.045, 0.06, 0.05, 0.03, 0.04, -0.03, 0.035)], fur, '#c0b4d8');
  for (const z of [0.09, 0.04, -0.01]) for (const s of [-1, 1]) body.add(limb(k, [[s * 0.05, -0.04, z], [s * 0.11, -0.05, z], [s * 0.12, -0.15, z + 0.02]], [0.012, 0.01, 0.004], dark, { n: 4, seg: 4 }));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0, -0.05], w: 0.055 }, { p: [0, 0.005, 0.015], w: 0.075, d: 0.065 }, { p: [0, -0.005, 0.07], w: 0.045, d: 0.04 }], fur, undefined, { seg: 8 }));
  for (const s of [-1, 1]) {
    head.add(at(k.sph(0.04, '#22143a', { rough: 0.2, emissive: a, ei: 0.12 }, 8), s * 0.058, 0.01, 0.035), at(k.sph(0.016, a, x.P(a, 1.8), 6), s * 0.074, 0.024, 0.065));
    // antenne a pettine: una piuma vera, curva
    head.add(k.geo(sheet((u, v) => { const w = 0.038 * Math.sin((0.12 + v * 0.86) * Math.PI); return [s * (0.025 + v * 0.13 + Math.sin(v * 2) * 0.02) + (u - 0.5) * 2 * w, 0.05 + Math.sin(v * 1.7) * 0.16, 0.04 + v * 0.03 - Math.abs(u - 0.5) * 0.02]; }, 2, 6, 0.006, mix(a, '#ffffff', 0.4), (u) => (u === 0.5 ? 0.6 : 1.1))));
  }
  const jaw = group(limb(k, [[0, 0, 0], [0, -0.04, 0.03], [0, -0.05, 0.005], [0, -0.03, 0.0]], [0.009, 0.008, 0.007, 0.005], dark, { n: 6, seg: 5 }));
  at(jaw, 0, -0.03, 0.065);
  head.add(jaw);
  at(head, 0, 0.03, 0.19);
  body.add(head);
  // ali grandi, dipinte: bordo scuro, fascia chiara e due "occhi" che spaventano; si leggono dall'alto
  const wing = (s: number) => {
    const g = new THREE.Group();
    const ala = (R0: (t: number) => number, a0: number, a1: number, y: number, col: string) => {
      const F = (u: number, v: number): V3 => { const t = a0 + (a1 - a0) * u; const r = R0(u) * v; return [s * Math.cos(t) * r, y + Math.sin(v * Math.PI) * 0.018, Math.sin(t) * r]; };
      g.add(k.geo(sheet(s > 0 ? (u, v) => F(1 - u, v) : F, 9, 5, 0.007, col, (u, v) => (v > 0.94 ? '#2a1c3c' : v > 0.72 && v < 0.9 ? mix(col, '#f0e8ff', 0.4) : (0.75 + v * 0.35) * (Math.round(u * 9) % 3 === 0 ? 0.78 : 1.08)))));
    };
    ala((u) => 0.62 - Math.pow(Math.abs(u - 0.35), 1.5) * 0.4, 0.95, -0.28, 0.004, mix(c, '#9a80c8', 0.4));
    ala((u) => 0.46 + Math.sin(u * Math.PI) * 0.03 + (u > 0.6 && u < 0.85 ? 0.05 : 0), -0.18, -1.35, -0.008, mix(c, '#9a80c8', 0.15));
    const eye = (px: number, z: number, r: number, y: number) => { for (const [f, col, m] of [[1, '#22143a', undefined], [0.72, a, x.P(a, 0.9)], [0.36, '#22143a', undefined]] as const) g.add(at(k.cyl(r * f, r * f, 0.006, col, m, 10), s * px, y + (1 - f) * 0.008, z)); };
    eye(0.4, 0.14, 0.078, 0.028);
    eye(0.26, -0.24, 0.056, 0.014);
    return at(g, s * 0.05, 0.03, 0.05);
  };
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const sp = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; sp.add(at(k.sph(0.013, a, x.P(a, 1.6), 5), Math.sin(t) * 0.42, -0.1 + (i % 3) * 0.12, Math.cos(t) * 0.42)); }
  x.spin.push(sp);
  body.add(sp);
  return x.done({ head, jaw, wings, height: 0.55, hover: 1.1, kind: 'volante', style: 'morso' });
}

// ─────────── pietra, lava, cristallo ───────────

/** Masso sfaccettato: anelli irregolari a pochi lati, chiaro sopra e scuro sotto. */
function masso(k: Kit, r: number, h: number, c: string, seed: number, o: { d?: number; m?: Parameters<Kit['mat']>[1]; seg?: number } = {}) {
  const j = (i: number) => 0.92 + 0.14 * Math.abs(Math.sin(seed * 7.3 + i * 2.7));
  const d = o.d ?? r;
  return k.loft([{ p: [0, -h * 0.5, 0], w: r * 0.62 * j(1), d: d * 0.62 * j(2), l: 0.62 }, { p: [r * 0.05 * Math.sin(seed), -h * 0.18, 0], w: r * j(3), d: d * j(4), l: 0.9 }, { p: [0, h * 0.18, r * 0.05 * Math.cos(seed)], w: r * 0.96 * j(5), d: d * 0.96 * j(6), l: 1.08 }, { p: [0, h * 0.46, 0], w: r * 0.56 * j(7), d: d * 0.56 * j(8), l: 1.28 }], c, o.m, { seg: o.seg ?? 7, spin: seed, a: h * 0.05, b: h * 0.06 });
}

/** Colosso di pietra: golem di roccia, Cuore di Lava e Colosso di Cristallo hanno la stessa ossatura. */
function colosso(x: Ctx, o: { rock: string; glow: string; boss: boolean; crystal: boolean }): Rig {
  const { k, body } = x;
  const { rock, glow } = o;
  const lit = mix(rock, '#fff0e0', 0.13), dark = shade(rock, 0.62), moss = '#6a9a3a';
  const G = (ei = 1.5) => x.P(glow, ei);
  const leg = (s: number) => {
    const g = group(at(masso(k, 0.16, 0.3, rock, s + 1), 0, -0.08, 0), at(masso(k, 0.145, 0.24, dark, s + 2), 0, -0.28, 0.01));
    g.add(k.loft([{ p: [0, -0.46, -0.12], w: 0.12, d: 0.05, l: 0.75 }, { p: [0, -0.43, 0.0], w: 0.17, d: 0.09, n: 3 }, { p: [0, -0.44, 0.14], w: 0.18, d: 0.07, n: 3, l: 1.1 }, { p: [0, -0.46, 0.22], w: 0.12, d: 0.045, l: 1.2 }], rock, undefined, { seg: 8 }));
    g.add(k.geo(ribbon([[-0.03, -0.02], [0.03, -0.1], [-0.02, -0.18], [0.02, -0.28]], o.boss ? 0.05 : 0.03, () => 0.155, 0.01, glow, 0.6, 0.2), G()));
    return at(g, s * 0.22, 0.52, 0);
  };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  body.add(at(masso(k, 0.27, 0.24, dark, 3, { d: 0.21 }), 0, 0.55, 0));
  // busto a cuneo: petto enorme, vita stretta
  const T = [[0.55, 0.2, 0.17, 0, 0.62], [0.72, 0.29, 0.25, 0.01, 0.85], [0.94, 0.42, 0.32, 0.02, 1], [1.13, 0.44, 0.3, -0.02, 1.12], [1.28, 0.27, 0.2, -0.05, 1.28]] as const;
  body.add(k.loft(T.map(([y, w, d, z, l], i) => ({ p: [0, y, z] as V3, w: w * (i % 2 ? 1.02 : 1), d, n: 2.8, l })), rock, undefined, { seg: 9 }));
  const P = profile(T.map(([y, w, d, z]) => ({ y, w, d, z, n: 2.8 })));
  const zf = (px: number, y: number) => onProfile(P, px, y)[2];
  // nucleo nel petto con le crepe che partono a raggiera (davanti e, più sottili, dietro)
  const core = o.crystal ? k.mesh(new THREE.OctahedronGeometry(0.13).scale(0.8, 1.25, 0.7), glow, G(1.5)) : k.loft([{ p: [0, 0, -0.05], w: o.boss ? 0.17 : 0.13 }, { p: [0, 0, 0.03], w: o.boss ? 0.145 : 0.11 }], glow, G(1.6), { seg: 9, b: 0.03 });
  body.add(k.loft([{ p: [0, 0.98, zf(0, 0.98) - 0.03], w: o.boss ? 0.22 : 0.19 }, { p: [0, 0.98, zf(0, 0.98) + 0.03], w: o.boss ? 0.19 : 0.16 }], dark, undefined, { seg: 9, b: -0.02 }), at(core, 0, 0.98, zf(0, 0.98) + 0.03));
  const cr = (pts: [number, number][], w: number, back = false) => { const m = k.geo(ribbon(pts, w * (o.boss ? 1.55 : 1.15), (px, y) => (back ? zf(px, y) + 0.01 : zf(px, y)), 0.014, glow, 0.9, 0.15), G()); if (back) m.rotation.y = Math.PI; body.add(m); };
  cr([[-0.15, 1.04], [-0.24, 1.06], [-0.3, 1.14], [-0.36, 1.12]], 0.036);
  cr([[0.15, 1.02], [0.24, 1.1], [0.29, 1.06], [0.37, 1.13]], 0.036);
  cr([[-0.08, 0.84], [-0.14, 0.77], [-0.1, 0.7], [-0.15, 0.62]], 0.032);
  cr([[0.1, 0.84], [0.13, 0.75], [0.09, 0.68], [0.12, 0.6]], 0.032);
  cr([[0, 1.24], [-0.07, 1.12], [0.05, 0.98], [-0.03, 0.82], [0.04, 0.68]], 0.05, true);
  if (o.crystal) {
    // cresta di cristalli sulla schiena: un sole di lame
    for (const [px, y, r, h, rz] of [[0, 1.22, 0.1, 0.56, 0], [-0.17, 1.18, 0.09, 0.48, 0.45], [0.17, 1.18, 0.09, 0.48, -0.45], [-0.3, 1.08, 0.075, 0.38, 0.85], [0.3, 1.08, 0.075, 0.38, -0.85], [-0.08, 0.98, 0.07, 0.32, 0.2], [0.1, 0.96, 0.07, 0.3, -0.25]] as const) {
      const col = (px * 10) % 3 > 0.5 || px === 0 ? x.c : x.a;
      body.add(at(k.loft([{ p: [0, -0.06, 0], w: r * 0.75, l: 0.8 }, { p: [0, h * 0.62, 0], w: r, l: 1.08 }, { p: [0, h, 0], w: 0.006, l: 1.3 }], col, { emissive: x.c, ei: 0.35, rough: 0.25 }, { seg: 6 }), px, y, -0.22, -0.55, 0, rz));
    }
  } else {
    // massi sulle spalle e sulla gobba, col muschio (roccia) o le punte di ossidiana (lava)
    for (const [px, y, z, r, sd] of [[-0.24, 1.3, -0.12, 0.17, 1], [0.23, 1.31, -0.13, 0.18, 2], [0, 1.28, -0.23, 0.17, 3], [-0.12, 1.08, -0.31, 0.15, 4], [0.14, 1.06, -0.31, 0.14, 5]] as const) {
      body.add(at(masso(k, r, r * 1.35, sd % 2 ? lit : rock, sd), px, y, z));
      if (o.boss) body.add(spike(k, [[px, y + r * 0.4, z], [px * 1.15, y + r * 1.5, z - r * 0.6], [px * 1.25, y + r * 2.5, z - r * 1.4]], r * 0.42, '#241a1c', { tip: glow, seg: 5 }));
      else body.add(k.loft([{ p: [px, y + r * 0.42, z], w: r * 0.95, d: r * 0.9, l: 0.7 }, { p: [px, y + r * 0.68, z], w: r * 0.7, d: r * 0.66, l: 1.15 }], moss, undefined, { seg: 8, spin: sd, b: 0.02 }));
    }
  }
  const arm = (s: number) => {
    const g = group(at(masso(k, 0.2, 0.3, lit, s + 5), s * 0.03, 0.0, 0), at(masso(k, 0.12, 0.26, dark, s + 6), s * 0.05, -0.22, 0.0), at(masso(k, 0.19, 0.36, rock, s + 7), s * 0.05, -0.47, 0.04));
    g.add(k.geo(ribbon([[s * 0.05 - 0.05, -0.36], [s * 0.05 + 0.04, -0.42], [s * 0.05 - 0.02, -0.5], [s * 0.05 + 0.03, -0.6]], o.boss ? 0.055 : 0.034, () => 0.225, 0.008, glow, 0.7, 0.2), G()));
    if (o.crystal) {
      // lame di cristallo al posto delle mani e sulle spalle
      for (const [dx, h, r] of [[0, 0.42, 0.085], [-0.09, 0.28, 0.055], [0.09, 0.3, 0.055]] as const) g.add(k.loft([{ p: [s * 0.05 + dx * 0.6, -0.6, 0.05], w: r * 0.7, l: 0.85 }, { p: [s * 0.05 + dx, -0.62 - h * 0.4, 0.07], w: r, d: r * 0.6 }, { p: [s * 0.05 + dx * 1.2, -0.62 - h, 0.09], w: 0.006, l: 1.3 }], dx ? x.a : x.c, { emissive: x.c, ei: 0.35, rough: 0.25 }, { seg: 6 }));
      for (const [dx, h] of [[0.02, 0.26], [0.12, 0.2]] as const) g.add(spike(k, [[s * dx, 0.1, -0.02], [s * (dx + 0.05), 0.1 + h * 0.5, -0.05], [s * (dx + 0.08), 0.1 + h, -0.1]], 0.05, x.c, { m: { emissive: x.c, ei: 0.35, rough: 0.25 } }));
    } else {
      g.add(k.loft([{ p: [s * 0.05, -0.6, 0.05], w: 0.15, d: 0.14, n: 3, l: 0.9 }, { p: [s * 0.05, -0.72, 0.06], w: 0.17, d: 0.15, n: 3 }, { p: [s * 0.05, -0.82, 0.06], w: 0.12, d: 0.11, n: 3, l: 0.75 }], dark, undefined, { seg: 7 }));
      for (let i = 0; i < 3; i++) g.add(at(masso(k, 0.05, 0.13, lit, i + s), s * 0.05 + (i - 1) * 0.1, -0.75, 0.19));
      if (o.boss) g.add(at(k.loft([{ p: [0, -0.02, 0], w: 0.05 }, { p: [0, 0.03, 0], w: 0.04 }], glow, G(1.6), { seg: 7 }), s * 0.05, -0.835, 0.06));
    }
    return at(g, s * 0.52, 1.14, 0);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // testa incassata tra le spalle: arcata di pietra, occhi accesi e mascella a blocco
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, -0.12, 0.02], w: 0.12, d: 0.12, n: 3, l: 0.7 }, { p: [0, -0.02, 0.02], w: 0.17, d: 0.16, n: 3, l: 0.92 }, { p: [0, 0.09, 0.0], w: 0.175, d: 0.165, n: 3, l: 1.08 }, { p: [0, 0.18, -0.02], w: 0.1, d: 0.1, n: 3, l: 1.25 }], o.crystal ? dark : rock, undefined, { seg: 8 }));
  const fz = () => 0.168;
  head.add(k.geo(ribbon([[-0.13, 0.035], [0, 0.02], [0.13, 0.035]], 0.075, fz, 0.007, '#0e0a0c', 0.7, 0.7)));
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.072, 0.03, 0.04, 0.024, 2.4, 8, s * 0.28), fz, 0.015, glow), G(1.9)));
    head.add(limb(k, [[s * 0.01, 0.062, 0.185], [s * 0.09, 0.09, 0.165], [s * 0.17, 0.115, 0.09]], [0.026, 0.038, 0.02], lit, { seg: 5 }));
  }
  let jaw: THREE.Object3D | undefined;
  if (o.boss && !o.crystal) {
    // Cuore di Lava: corna ricurve e mascella con la bocca di magma
    for (const s of [-1, 1]) head.add(spike(k, [[s * 0.12, 0.14, -0.02], [s * 0.3, 0.24, -0.04], [s * 0.3, 0.52, 0.02]], 0.07, '#2a1e20', { seg: 7, tip: glow }));
    jaw = group(k.loft([{ p: [0, -0.02, -0.04], w: 0.14, d: 0.04, n: 3, l: 0.75 }, { p: [0, -0.02, 0.12], w: 0.12, d: 0.045, n: 3 }], rock, undefined, { seg: 8 }), k.loft([{ p: [0, 0.022, 0.0], w: 0.1, d: 0.012 }, { p: [0, 0.022, 0.13], w: 0.085, d: 0.012 }], glow, G(1.7), { seg: 7 }));
    for (const t of [-0.07, -0.02, 0.03, 0.075]) jaw.add(spike(k, [[t, 0.02, 0.145], [t, 0.045, 0.15], [t, 0.075, 0.145]], 0.018, '#2a1e20', { seg: 4 }));
    at(jaw, 0, -0.11, 0.06);
    head.add(jaw);
  } else {
    head.add(k.geo(ribbon([[-0.07, -0.062], [0, -0.07], [0.07, -0.062]], 0.03, () => 0.155, 0.01, o.crystal ? glow : '#0e0a0c', 0.7, 0.7), o.crystal ? G(1.5) : undefined));
    if (o.crystal) for (const [px, h, rz] of [[0, 0.34, 0], [-0.08, 0.26, 0.35], [0.08, 0.26, -0.35], [-0.14, 0.18, 0.75], [0.14, 0.18, -0.75]] as const) head.add(at(k.loft([{ p: [0, -0.03, 0], w: 0.034, l: 0.85 }, { p: [0, h * 0.6, 0], w: 0.044 }, { p: [0, h, 0], w: 0.004, l: 1.3 }], px ? x.c : x.a, { emissive: x.c, ei: 0.4, rough: 0.25 }, { seg: 5 }), px, 0.15, -0.02, -0.15, 0, rz));
    else head.add(k.loft([{ p: [0, 0.14, -0.02], w: 0.15, d: 0.14, l: 0.75 }, { p: [0, 0.2, -0.03], w: 0.1, d: 0.1, l: 1.2 }], moss, undefined, { seg: 8, b: 0.02 }));
  }
  at(head, 0, 1.34, 0.17);
  body.add(head);
  if (o.boss) {
    // schegge che gli ruotano attorno
    const orb = new THREE.Group();
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; const m = o.crystal ? k.mesh(new THREE.OctahedronGeometry(0.05).scale(0.7, 1.6, 0.7), i % 2 ? x.a : x.c, x.P(x.c, 0.9)) : i % 2 ? masso(k, 0.06, 0.09, rock, i) : at(k.sph(0.03, glow, G(1.7), 6), 0, 0, 0); orb.add(at(m, Math.sin(t) * 0.86, 0.55 + (i % 3) * 0.32, Math.cos(t) * 0.86)); }
    x.spin.push(orb);
    body.add(orb);
  }
  body.scale.setScalar(o.boss ? (o.crystal ? 1.7 : 1.65) : 1);
  return x.done({ legL, legR, armL, armR, head, jaw, height: o.boss ? 2.9 : 1.7, hover: 0, kind: 'umano', style: 'schianto', tip: o.crystal ? new THREE.Vector3(0, -1.0, 0.1) : undefined });
}
export function golemRoccia(x: Ctx) {
  return colosso(x, { rock: mix(x.c, '#4a3a2c', 0.22), glow: x.a, boss: false, crystal: false });
}
export function bossGolem(x: Ctx) {
  return colosso(x, { rock: mix(x.c, '#8a6a60', 0.22), glow: x.a, boss: true, crystal: false });
}
export function bossCristallo(x: Ctx) {
  return colosso(x, { rock: '#4a4468', glow: '#e8f8ff', boss: true, crystal: true });
}

export function cristallino(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const m = { emissive: c, ei: 0.3, rough: 0.2 };
  const gem = (r: number, h: number, col: string, mm = m) => k.loft([{ p: [0, -h * 0.42, 0], w: r * 0.3, l: 0.62 }, { p: [0, -h * 0.1, 0], w: r, l: 0.9 }, { p: [0, h * 0.18, 0], w: r * 0.92, l: 1.1 }, { p: [0, h * 0.58, 0], w: 0.005, l: 1.4 }], col, mm, { seg: 6, spin: 0.52 });
  // cristallo madre con il nucleo che traspare sul davanti, e i figli attorno
  const head = new THREE.Group();
  head.add(gem(0.24, 0.9, c));
  for (const [t, r, h, y, col] of [[0.75, 0.12, 0.5, -0.12, a], [-0.8, 0.11, 0.46, -0.14, c], [2.2, 0.12, 0.52, -0.1, c], [-2.3, 0.11, 0.48, -0.12, a], [3.14, 0.1, 0.4, -0.16, c]] as const) head.add(at(gem(r, h, col, { emissive: col, ei: 0.3, rough: 0.2 }), Math.sin(t) * 0.2, y, Math.cos(t) * 0.17, Math.cos(t) * 0.42, 0, -Math.sin(t) * 0.42));
  const z = (px: number, y: number) => 0.207 - Math.abs(px) * 0.34 - Math.abs(y - 0.0) * 0.1;
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.085, 0.075, 0.056, 0.05, 2.3, 9, s * 0.3), z, 0.012, '#1a2a48')), k.geo(decal(oval(s * 0.085, 0.073, 0.038, 0.032, 2.2, 8, s * 0.3), z, 0.02, '#ffffff'), x.P('#bff4ff', 1.5)));
    head.add(limb(k, [[s * 0.025, 0.115, 0.215], [s * 0.09, 0.15, 0.185], [s * 0.15, 0.165, 0.14]], [0.014, 0.02, 0.008], '#2a4a78', { seg: 5 }));
  }
  head.add(k.geo(ribbon([[-0.05, -0.035], [-0.02, -0.05], [0.02, -0.035], [0.05, -0.05]], 0.02, z, 0.013, '#1a2a48', 0.6, 0.6)));
  at(head, 0, 0.62, 0);
  body.add(head);
  // base di roccia spaccata da cui è nato, sospesa sotto di lui
  const base = new THREE.Group();
  for (const [t, r, y] of [[0, 0.09, 0.14], [1.3, 0.11, 0.1], [2.6, 0.08, 0.15], [3.9, 0.1, 0.09], [5.2, 0.085, 0.13]] as const) base.add(at(masso(k, r, r * 1.3, '#5a5470', t), Math.sin(t) * 0.17, y, Math.cos(t) * 0.17));
  body.add(base);
  const orb = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; orb.add(at(k.mesh(new THREE.OctahedronGeometry(0.045).scale(0.65, 1.6, 0.65), i % 2 ? a : c, x.P(c, 0.8)), Math.sin(t) * 0.46, 0.55 + (i % 2) * 0.24, Math.cos(t) * 0.46)); }
  x.spin.push(orb);
  body.add(orb);
  return x.done({ head, height: 1.3, hover: 0.25, kind: 'fantasma', style: 'incanto' });
}

// ─────────── melma, funghi, vermi ───────────

export function melma(x: Ctx): Rig {
  const { k, body, c, a } = x;
  // goccia di gelatina: pozza, corpo e ciuffo sono un volume solo; dentro galleggiano ossa e tesori
  const gel = (o: number, ei: number) => ({ opacity: o, rough: 0.12, emissive: c, ei });
  body.add(k.loft([{ p: [0, 0.01, 0], w: 0.56, f: 0.07, l: 0.55 }, { p: [0, 0.05, 0], w: 0.53, f: 0.07, l: 0.7 }, { p: [0, 0.1, 0], w: 0.44, f: 0.03, l: 0.8 }], c, gel(0.8, 0.1), { seg: 20, folds: 5, a: 0, b: null }));
  body.add(k.loft([{ p: [0, 0.08, 0], w: 0.43, l: 0.72 }, { p: [0, 0.22, 0.01], w: 0.46, d: 0.44, l: 0.9 }, { p: [0, 0.38, 0.0], w: 0.4, d: 0.38, l: 1.05 }, { p: [0.01, 0.53, -0.02], w: 0.27, d: 0.26, l: 1.25 }, { p: [0.03, 0.63, -0.05], w: 0.14, d: 0.14, l: 1.45 }, { p: [0.07, 0.72, -0.1], w: 0.05, l: 1.7 }], c, gel(0.6, 0.22), { seg: 14, a: null, b: 0.03 }));
  // riflesso lucido in cima e cuore più denso
  body.add(k.loft([{ p: [-0.15, 0.44, 0.2], w: 0.07, d: 0.03 }, { p: [-0.12, 0.52, 0.16], w: 0.05, d: 0.025 }], '#ffffff', { opacity: 0.75, emissive: '#ffffff', ei: 0.5 }, { seg: 7 }));
  const inner = new THREE.Group();
  const sk = cranio({ ...x, P: (col: string, ei?: number) => ({ emissive: col, ei: ei ?? 1 }) }, 0.1, '#e0d6b8', a, 0.6);
  inner.add(at(sk.g, 0.08, 0.06, -0.02, 0.4, 0.6, 0.35));
  inner.add(limb(k, [[-0.24, 0.06, -0.12], [-0.12, 0.0, -0.07], [0.0, -0.05, -0.02]], [0.034, 0.018, 0.034], '#e0d6b8', { n: 5, seg: 6 }), at(k.cyl(0.042, 0.042, 0.012, '#ffd24a', { ...METAL, emissive: '#c89020', ei: 0.4 }, 9), -0.1, -0.08, 0.14, 1.1, 0, 0.4), at(k.cyl(0.036, 0.036, 0.012, '#ffd24a', { ...METAL, emissive: '#c89020', ei: 0.4 }, 9), -0.02, -0.13, 0.1, 0.5, 0, 0.9));
  inner.add(at(group(at(k.box(0.03, 0.2, 0.012, '#c2c9d6', METAL), 0, 0.12, 0), at(k.box(0.1, 0.022, 0.026, '#a8843a', METAL), 0, 0, 0), at(k.box(0.022, 0.08, 0.022, LEATHER), 0, -0.05, 0)), 0.16, -0.04, -0.14, 0.4, 0.5, 1.0));
  at(inner, 0, 0.28, 0);
  x.spin.push(inner);
  body.add(inner);
  const bub = new THREE.Group();
  for (let i = 0; i < 6; i++) bub.add(at(k.sph(0.022 + (i % 3) * 0.013, mix(c, '#ffffff', 0.6), { opacity: 0.75, emissive: c, ei: 0.6 }, 6), Math.sin(i * 2.4) * 0.27, 0.2 + (i % 4) * 0.13, Math.cos(i * 2.4) * 0.26));
  x.spin.push(bub);
  body.add(bub);
  // muso: due occhi tondi golosi e una boccaccia larga coi denti
  const head = new THREE.Group();
  const S = (px: number, y: number) => 0.05 - px * px * 1.15 - y * y * 0.6 - Math.max(0, y) * 0.35;
  const dk = shade(c, 0.22);
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.115, 0.075, 0.068, 0.07, 2.2, 11), S, 0.014, dk)), k.geo(decal(oval(s * 0.112, 0.075, 0.052, 0.054, 2.1, 10), S, 0.021, '#ffe44d'), x.P('#ffe44d', 1.1)), k.geo(decal(oval(s * 0.106, 0.07, 0.016, 0.04, 2, 7), S, 0.028, '#1a1400')));
    head.add(limb(k, [[s * 0.035, 0.128, 0.052], [s * 0.115, 0.168, 0.0], [s * 0.19, 0.155, -0.04]], [0.014, 0.024, 0.01], shade(c, 0.5), { seg: 6, side: [0, 1, 0] }));
  }
  head.add(k.geo(decal([[-0.17, -0.02], [-0.08, -0.045], [0, -0.05], [0.08, -0.045], [0.17, -0.02], [0.13, -0.1], [0.06, -0.14], [-0.06, -0.14], [-0.13, -0.1]], S, 0.016, dk)));
  head.add(k.geo(decal(oval(0.01, -0.115, 0.055, 0.028, 2, 8), S, 0.023, '#d85a8a')));
  for (let i = 0; i < 6; i++) { const px = -0.12 + i * 0.048; const y = -0.034 - (1 - Math.abs(px) / 0.17) * 0.012; head.add(k.geo(decal([[px - 0.015, y], [px + 0.015, y], [px, y - (i % 2 ? 0.028 : 0.04)]], S, 0.026, '#f6f0d8'))); }
  at(head, 0, 0.36, 0.385);
  body.add(head);
  return x.done({ head, height: 0.75, hover: 0, kind: 'melma', style: 'morso' });
}

/** cappello di fungo: calotta, lamelle sotto, chiazze che seguono la curva */
function cappello(x: Ctx, g: THREE.Object3D, R: number, h: number, c: string, under: string, spots: readonly (readonly [number, number, number])[], spotC: string, y0: number, m?: Parameters<Kit['mat']>[1]) {
  const { k } = x;
  const rows = [[0, 1.0], [0.08, 1.06], [0.3, 1.0], [0.55, 0.82], [0.78, 0.54], [0.94, 0.25]] as const;
  g.add(k.loft(rows.map(([y, w], i) => ({ p: [0, y0 + y * h, 0] as V3, w: w * R, l: [0.62, 0.8, 0.98, 1.1, 1.2, 1.28][i], f: i < 2 ? 0.02 : 0 })), c, m, { seg: 18, folds: 6, a: null, b: h * 0.05 }));
  // lamelle: un disco a pieghe più chiaro sotto l'orlo
  g.add(k.loft([{ p: [0, y0 + 0.01, 0], w: R * 1.0, l: 0.55, f: 0.0 }, { p: [0, y0 - h * 0.1, 0], w: R * 0.55, l: 0.95, f: 0.1 }], under, undefined, { seg: 32, folds: 16, a: null, b: -0.01 }));
  const pr = profile(rows.map(([y, w]) => ({ y: y0 + y * h, w: w * R, d: w * R, n: 2 })));
  for (const [t, v, r] of spots) {
    // chiazza: calottina bombata inclinata come la superficie
    const y = y0 + v * h;
    const w = pr.at(y).w;
    const w2 = pr.at(y + 0.02 * h).w;
    const nrm = new THREE.Vector3(Math.sin(t), (w - w2) / (0.02 * h) , Math.cos(t)).normalize();
    const o = k.loft([{ p: [0, -r * 0.18, 0], w: r, l: 0.9 }, { p: [0, r * 0.14, 0], w: r * 0.78, l: 1.12 }], spotC, spotC === x.a ? { emissive: spotC, ei: 0.55 } : undefined, { seg: 8, b: r * 0.08 });
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
    o.position.set(Math.sin(t) * w, y, Math.cos(t) * w);
    g.add(o);
  }
}

export function fungo(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const skin = '#efe4cc';
  // gambo panciuto che si allarga ai piedi, con la gonnellina
  body.add(k.loft([{ p: [0, 0.03, 0], w: 0.27, d: 0.25, l: 0.68, f: 0.05 }, { p: [0, 0.12, 0], w: 0.28, d: 0.26, l: 0.86, f: 0.03 }, { p: [0, 0.3, 0.01], w: 0.235, d: 0.22, l: 1 }, { p: [0, 0.48, 0], w: 0.19, d: 0.18, l: 1.08 }], skin, undefined, { seg: 14, folds: 7 }));
  for (const s of [-1, 1]) {
    body.add(k.loft([{ p: [s * 0.13, 0.035, -0.02], w: 0.085, d: 0.04, l: 0.8 }, { p: [s * 0.14, 0.045, 0.12], w: 0.1, d: 0.05 }, { p: [s * 0.14, 0.035, 0.22], w: 0.07, d: 0.034, l: 1.12 }], '#c8b08a', undefined, { seg: 8 }));
    body.add(limb(k, [[s * 0.19, 0.36, 0.02], [s * 0.31, 0.29, 0.06], [s * 0.33, 0.2, 0.13]], [0.055, 0.045, 0.052], skin, { n: 4, seg: 7 }));
  }
  const head = new THREE.Group();
  const S = (px: number, y: number) => 0.225 - px * px * 1.6 - Math.max(0, y) * 0.12;
  for (const s of [-1, 1]) {
    head.add(k.geo(decal(oval(s * 0.088, 0.02, 0.056, 0.066, 2.3, 11), S, 0.012, '#22141a')), k.geo(decal(oval(s * 0.088, 0.014, 0.034, 0.042, 2, 9), S, 0.019, a), x.P(a, 1.3)), k.geo(decal(oval(s * 0.1, 0.042, 0.013, 0.014, 2, 6), S, 0.026, '#ffffff', undefined), { emissive: '#ffffff', ei: 0.7 }));
    head.add(k.geo(decal(oval(s * 0.15, -0.055, 0.03, 0.018, 2, 7), S, 0.01, '#e88a90')));
    head.add(limb(k, [[s * 0.03, 0.078, 0.238], [s * 0.09, 0.105, 0.222], [s * 0.15, 0.1, 0.19]], [0.011, 0.018, 0.008], '#8a6a50', { seg: 5, side: [0, 1, 0] }));
  }
  bocca(k, head, S, -0.07, 0.075, 0.034, 3, -1, '#3a1420', 0.25);
  at(head, 0, 0.33, 0);
  body.add(head);
  body.add(k.loft([{ p: [0, 0.42, 0], w: 0.29, d: 0.28, f: 0.09, l: 0.75 }, { p: [0, 0.47, 0], w: 0.25, d: 0.24, f: 0.06, l: 1.05 }, { p: [0, 0.51, 0], w: 0.2, d: 0.19 }], mix(skin, c, 0.25), undefined, { seg: 22, folds: 11, a: null, b: null }));
  cappello(x, body, 0.5, 0.42, mix(c, '#c070e8', 0.18), '#d8c4e0', [[0.35, 0.36, 0.085], [-0.6, 0.55, 0.075], [1.35, 0.5, 0.09], [2.3, 0.32, 0.08], [3.1, 0.62, 0.085], [-1.6, 0.34, 0.08], [-2.5, 0.52, 0.065], [0.4, 0.8, 0.06], [2.0, 0.84, 0.055]], '#f6ecff', 0.5);
  const sp = new THREE.Group();
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; sp.add(at(k.sph(0.017 + (i % 2) * 0.006, a, x.P(a, 1.5), 6), Math.sin(t) * 0.56, 0.55 + (i % 4) * 0.12, Math.cos(t) * 0.56)); }
  x.spin.push(sp);
  body.add(sp);
  return x.done({ head, height: 0.85, hover: 0, kind: 'melma', style: 'morso' });
}

export function bossSpore(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const skin = '#e0d4bc', bark = '#7a6248', vio = mix(c, '#b060d8', 0.25);
  const leg = (s: number) => { const g = group(limb(k, [[0, 0.1, 0], [s * 0.03, -0.12, 0.01], [0, -0.3, 0]], [0.16, 0.13, 0.12], bark, { seg: 9 })); for (const t of [-1.2, -0.4, 0.4, 1.2, 2.6]) g.add(limb(k, [[Math.sin(t) * 0.06, -0.24, Math.cos(t) * 0.06], [Math.sin(t) * 0.15, -0.32, Math.cos(t) * 0.15], [Math.sin(t) * 0.24, -0.35, Math.cos(t) * 0.24]], [0.06, 0.042, 0.01], bark, { n: 4, seg: 6 })); return at(g, s * 0.2, 0.37, 0); };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // tronco di madre: largo in basso, vita, petto; una gonna di micelio
  body.add(k.loft([{ p: [0, 0.3, 0], w: 0.31, d: 0.28, f: 0.03, l: 0.66 }, { p: [0, 0.45, 0.01], w: 0.35, d: 0.31, l: 0.85 }, { p: [0, 0.68, 0.02], w: 0.31, d: 0.27, l: 1 }, { p: [0, 0.9, 0.01], w: 0.28, d: 0.24, l: 1.08 }, { p: [0, 1.05, 0], w: 0.2, d: 0.19, l: 1.1 }], skin, undefined, { seg: 14, folds: 7 }));
  for (const f of [0, Math.PI]) stracci(x, body, 0.62, 0.36, mix(vio, skin, 0.35), 0, 0.52, f ? -0.24 : 0.26, { bow: 0.16, back: !!f, flare: 0.14, rag: 0.4 });
  // grembo che cova: spore accese dentro una fessura
  body.add(k.geo(sheet((u, v) => { const w = 0.1 * Math.sin((0.08 + v * 0.84) * Math.PI); return [(u - 0.5) * 2 * w, 0.44 + v * 0.36, 0.3 - Math.abs(v - 0.4) * 0.06 - Math.abs(u - 0.5) * 0.03]; }, 4, 7, 0.02, '#3a1c48', undefined)));
  for (const [px, y, r] of [[0, 0.55, 0.045], [-0.04, 0.63, 0.034], [0.04, 0.64, 0.032], [0, 0.71, 0.028]] as const) body.add(at(k.sph(r, a, x.P(a, 1.4), 8), px, y, 0.3));
  // funghetti parassiti sulle spalle e sulla schiena
  for (const [px, y, z, r] of [[-0.27, 0.92, -0.12, 0.09], [0.26, 0.98, -0.12, 0.075], [0.1, 0.8, -0.27, 0.085], [-0.13, 0.66, -0.29, 0.07], [0.32, 0.6, 0.02, 0.06]] as const) body.add(k.loft([{ p: [px, y - 0.07, z], w: r * 0.35 }, { p: [px, y, z], w: r * 0.3 }], skin, undefined, { seg: 6 }), k.loft([{ p: [px, y - 0.01, z], w: r, l: 0.75 }, { p: [px, y + r * 0.4, z], w: r * 0.8 }, { p: [px, y + r * 0.75, z], w: r * 0.3, l: 1.2 }], a, { emissive: a, ei: 0.45 }, { seg: 9 }));
  const arm = (s: number) => { const g = group(limb(k, [[-s * 0.04, 0.06, 0], [s * 0.05, -0.12, 0], [s * 0.08, -0.34, 0.03], [s * 0.02, -0.58, 0.1]], [0.11, 0.095, 0.075, 0.095], bark, { n: 6, seg: 8, l: [1.15, 1, 0.9] })); for (const t of [-1, 0, 1]) g.add(limb(k, [[s * 0.02 + t * 0.05, -0.56, 0.12], [s * 0.02 + t * 0.09, -0.7, 0.18], [s * 0.02 + t * 0.07, -0.82, 0.13]], [0.036, 0.028, 0.006], bark, { n: 5, seg: 5 })); g.add(k.loft([{ p: [s * 0.07, 0.05, 0], w: 0.13, l: 0.7 }, { p: [s * 0.08, 0.1, 0], w: 0.12 }, { p: [s * 0.08, 0.17, 0], w: 0.05, l: 1.25 }], vio, undefined, { seg: 10 })); return at(g, s * 0.32, 0.92, 0); };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  const head = new THREE.Group();
  const S = (px: number, y: number) => 0.2 - px * px * 1.8 - Math.max(0, y) * 0.1;
  head.add(k.loft([{ p: [0, -0.16, 0], w: 0.13, l: 0.85 }, { p: [0, -0.06, 0], w: 0.19 }, { p: [0, 0.08, 0], w: 0.2, l: 1.06 }, { p: [0, 0.27, 0], w: 0.17 }], skin, undefined, { seg: 12 }));
  occhi(x, head, S, { x: 0.085, y: 0.03, w: 0.054, h: 0.05, c: a, tilt: 0.35, brow: '#5a3a68', browT: 0.02, ei: 1.7 });
  bocca(k, head, S, -0.08, 0.1, 0.045, 5, -1, '#2a1020', 0.25);
  cappello(x, head, 0.66, 0.44, vio, '#c8a8d8', [[0.2, 0.34, 0.1], [-0.7, 0.52, 0.09], [1.1, 0.42, 0.11], [1.9, 0.6, 0.085], [2.7, 0.34, 0.1], [3.4, 0.58, 0.1], [-1.5, 0.34, 0.11], [-2.4, 0.42, 0.09], [0.4, 0.78, 0.075], [2.4, 0.84, 0.07], [-1.6, 0.76, 0.075]], a, 0.24);
  // velo di filamenti che pende dall'orlo del cappello
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; if (Math.cos(t) > 0.72) continue; const L = 0.2 + ((i * 7) % 5) * 0.045; head.add(limb(k, [[Math.sin(t) * 0.62, 0.25, Math.cos(t) * 0.62], [Math.sin(t) * 0.63, 0.25 - L * 0.5, Math.cos(t) * 0.63], [Math.sin(t) * 0.6, 0.25 - L, Math.cos(t) * 0.6]], [0.028, 0.022, 0.012], i % 3 ? mix(vio, skin, 0.3) : a, { n: 3, seg: 5, m: i % 3 ? undefined : { emissive: a, ei: 0.5 } })); }
  const jaw = group(k.loft([{ p: [0, 0, 0], w: 0.09, d: 0.03 }, { p: [0, 0, 0.09], w: 0.06, d: 0.025 }], skin, undefined, { seg: 7 }));
  at(jaw, 0, -0.17, 0.08);
  head.add(jaw);
  at(head, 0, 1.16, 0.02);
  body.add(head);
  const sp = new THREE.Group();
  for (let i = 0; i < 14; i++) { const t = i * 2.4; sp.add(at(k.sph(0.024 + (i % 3) * 0.007, a, x.P(a, 1.5), 6), Math.sin(t) * (0.85 + (i % 2) * 0.22), 0.35 + (i % 5) * 0.27, Math.cos(t) * (0.85 + (i % 2) * 0.22))); }
  x.spin.push(sp);
  body.add(sp);
  body.scale.setScalar(1.75);
  return x.done({ legL, legR, armL, armR, head, jaw, height: 3.0, hover: 0, kind: 'umano', style: 'schianto' });
}

export function verme(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const boss = x.def.shape === 'boss-verme';
  const n = boss ? 7 : 5;
  const belly = mix(c, '#ffe8d0', 0.4), dark = shade(c, 0.5), plate = boss ? mix(c, '#5a3018', 0.55) : dark;
  // un tubo solo a soffietto che esce dalla terra e si piega in avanti
  const Z = (y: number) => { const i = (y - 0.12) / 0.2; return i * i * 0.013; };
  const top = 0.12 + (n - 1) * 0.2;
  const rows: Parameters<Kit['loft']>[0][number][] = [{ p: [0, -0.03, 0], w: 0.33, l: 0.7 }];
  for (let i = 0; i < n; i++) { const r = 0.31 - i * 0.02; const y = 0.1 + i * 0.2; rows.push({ p: [0, y - 0.09, Z(y - 0.09)], w: r * 0.84, l: 0.6 }, { p: [0, y - 0.03, Z(y - 0.03)], w: r, l: 0.95 }, { p: [0, y + 0.05, Z(y + 0.05)], w: r * 0.98, l: 1.12 }); }
  rows.push({ p: [0, top + 0.1, Z(top + 0.1)], w: 0.19, l: 0.7 });
  body.add(k.loft(rows, c, undefined, { seg: 14 }));
  for (let i = 0; i < n; i++) {
    const r = 0.31 - i * 0.02, y = 0.1 + i * 0.2, z = Z(y);
    // pancia chiara davanti, piastra scura dietro: due facce diverse, si capisce dove guarda
    body.add(k.geo(sheet((u, v) => { const t = (u - 0.5) * 1.5; return [Math.sin(t) * r * 1.02, y - 0.055 + v * 0.12, z + Math.cos(t) * r * 1.02 + 0.006]; }, 4, 1, 0.02, belly, (_u, v) => 0.82 + v * 0.3)));
    body.add(k.geo(sheet((u, v) => { const t = Math.PI + (u - 0.5) * 2.2; return [Math.sin(t) * r * (1.05 - v * 0.02), y - 0.07 + v * 0.15 - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.03, z + Math.cos(t) * r * (1.05 - v * 0.02)]; }, 6, 2, 0.022, plate, (_u, v) => 0.7 + v * 0.6), boss ? { rough: 0.5 } : undefined));
    if (boss) body.add(spike(k, [[0, y, z - r * 1.0], [0, y + 0.08, z - r * 1.35], [0, y + 0.2, z - r * 1.5]], 0.07, a, { tip: '#fff0c0', seg: 6 }));
    for (const s of [-1, 1]) body.add(spike(k, [[s * r * 0.96, y, z - 0.02], [s * (r + 0.06), y - 0.01, z - 0.02], [s * (r + 0.1), y - 0.05, z - 0.03]], 0.024, '#3a2418', { seg: 4 }));
  }
  for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; body.add(at(masso(k, 0.09 + (i % 3) * 0.025, 0.14, i % 2 ? '#9a7850' : '#7a5c3c', i), Math.sin(t) * 0.38, 0.03, Math.cos(t) * 0.38)); }
  const head = new THREE.Group();
  // testa a bulbo con la bocca rotonda: labbro, tre petali di carne, denti in cerchio e gola accesa
  head.add(k.loft([{ p: [0, -0.02, -0.2], w: 0.17, l: 0.85 }, { p: [0, 0.01, -0.07], w: 0.255, l: 1 }, { p: [0, 0.01, 0.08], w: 0.265, l: 1.04 }, { p: [0, 0, 0.2], w: 0.21, l: 1 }, { p: [0, 0, 0.245], w: 0.19, l: 0.7 }], c, undefined, { seg: 14, b: -0.12 }));
  head.add(k.geo(sheet((u, v) => { const t = (u - 0.5) * 2.4; const q = -0.2 + v * 0.36; const r = 0.262 + (v < 0.4 ? -0.06 * (1 - v / 0.4) : 0); return [Math.sin(t) * r, 0.01 + Math.cos(t) * r, -q - 0.0]; }, 6, 3, 0.022, plate, (_u, v) => 0.7 + v * 0.55), boss ? { rough: 0.5 } : undefined));
  const G = x.P(a, 1.5);
  head.add(k.loft([{ p: [0, 0, 0.12], w: 0.1 }, { p: [0, 0, 0.19], w: 0.13 }], '#ff8a3a', G, { seg: 10 }));
  for (const s of [-1, 1]) for (const [y, z, r] of [[0.13, 0.12, 0.03], [0.06, 0.17, 0.023], [0.18, 0.05, 0.02]] as const) head.add(at(k.sph(r * 1.35, '#1a0e0c', {}, 7), s * (0.215 - Math.abs(y - 0.1) * 0.5), y, z), at(k.sph(r, a, x.P(a, 1.8), 7), s * (0.23 - Math.abs(y - 0.1) * 0.5), y + 0.004, z + 0.014));
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; head.add(spike(k, [[Math.sin(t) * 0.17, Math.cos(t) * 0.17, 0.225], [Math.sin(t) * 0.13, Math.cos(t) * 0.13, 0.27], [Math.sin(t) * 0.085, Math.cos(t) * 0.085, 0.26]], 0.024, '#fbf2d8', { seg: 4 })); }
  const jaw = new THREE.Group();
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + Math.PI / 5; const D = (r: number, z: number): V3 => [Math.sin(t) * r, Math.cos(t) * r, z]; jaw.add(k.loft([{ p: D(0.19, 0.16), w: 0.085, d: 0.04, l: 0.8 }, { p: D(0.25, 0.27), w: 0.08, d: 0.032, l: 1.05 }, { p: D(0.24, 0.38), w: 0.012, d: 0.012, l: 1.25 }], mix(c, '#c84a3a', 0.35), undefined, { seg: 7, side: [Math.cos(t), -Math.sin(t), 0] }), spike(k, [D(0.24, 0.35), D(0.23, 0.42), D(0.17, 0.45)], 0.022, '#fbf2d8', { seg: 4 })); }
  head.add(jaw);
  at(head, 0, 0.12 + n * 0.2, n * n * 0.014, 0.12, 0, 0);
  body.add(head);
  x.wag.push(head);
  if (boss) body.scale.setScalar(2.4);
  return x.done({ head, jaw, height: boss ? 3.4 : 1.45, hover: 0, kind: 'melma', style: 'morso' });
}

// ─────────── otto zampe ───────────

export function ragno(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const boss = x.def.shape === 'boss-ragno';
  const base = mix(c, '#7a6a88', 0.2), light = mix(c, '#d8c0d8', 0.4), dark = shade(c, 0.55);
  // addome a goccia con il disegno acceso sul dorso: è la prima cosa che si vede dall'alto
  body.add(k.loft([{ p: [0, 0.36, -0.06], w: 0.1, d: 0.09, l: 0.85 }, { p: [0, 0.41, -0.18], w: 0.25, d: 0.22, l: 0.98 }, { p: [0, 0.44, -0.36], w: 0.33, d: 0.29, l: 1.04 }, { p: [0, 0.41, -0.56], w: 0.27, d: 0.24, l: 1 }, { p: [0, 0.35, -0.7], w: 0.13, d: 0.12, l: 0.9 }, { p: [0, 0.32, -0.78], w: 0.03, d: 0.03 }], base, undefined, { seg: 14 }));
  // clessidra: due gocce che si toccano, e zebrature chiare ai lati
  const M = x.P(a, 1.2);
  body.add(k.loft([{ p: [0, 0.655, -0.17], w: 0.09, d: 0.03 }, { p: [0, 0.728, -0.29], w: 0.05, d: 0.025 }, { p: [0, 0.742, -0.35], w: 0.02, d: 0.02 }, { p: [0, 0.728, -0.42], w: 0.06, d: 0.025 }, { p: [0, 0.655, -0.55], w: 0.1, d: 0.03 }], a, M, { seg: 7 }));
  for (const [z, w, y, r] of [[-0.2, 0.26, 0.42, 0.225], [-0.36, 0.33, 0.44, 0.293], [-0.52, 0.29, 0.42, 0.255]] as const) for (const s of [-1, 1]) body.add(limb(k, Array.from({ length: 4 }, (_, i): V3 => { const t = 0.45 + (i / 3) * 1.1; return [s * Math.sin(t) * (w + 0.004), y + Math.cos(t) * (r + 0.004), z - i * 0.012]; }), [0.008, 0.02, 0.006], light, { seg: 5, flat: 0.5, side: [0, 0, 1] }));
  // peluria rada, filiere
  tufts(k, body, Array.from({ length: 14 }, (_, i) => { const t = i * 2.4, z = -0.16 - (i / 14) * 0.5; const ph = 0.6 + ((i * 5) % 7) * 0.14; const s = Math.sin(t) > 0 ? 1 : -1; return [[s * Math.sin(ph) * 0.31, 0.44 + Math.cos(ph) * 0.27, z], [s * 0.05, 0.05, -0.04], 0.016] as [V3, V3, number]; }), light, dark, 3);
  for (const s of [-1, 1]) body.add(spike(k, [[s * 0.03, 0.33, -0.74], [s * 0.04, 0.31, -0.8], [s * 0.035, 0.33, -0.85]], 0.024, dark));
  body.add(k.loft([{ p: [0, 0.34, -0.1], w: 0.1, d: 0.08, l: 0.9 }, { p: [0, 0.36, 0.0], w: 0.18, d: 0.125 }, { p: [0, 0.36, 0.13], w: 0.17, d: 0.12, l: 1.05 }, { p: [0, 0.36, 0.22], w: 0.11, d: 0.09 }], base, undefined, { seg: 11 }), k.loft([{ p: [0, 0.44, -0.04], w: 0.05, d: 0.03 }, { p: [0, 0.47, 0.05], w: 0.1, d: 0.03 }, { p: [0, 0.46, 0.17], w: 0.05, d: 0.03 }], light, undefined, { seg: 7 }));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0, -0.08], w: 0.1, d: 0.09, l: 0.95 }, { p: [0, 0.01, 0.03], w: 0.14, d: 0.12 }, { p: [0, -0.005, 0.12], w: 0.11, d: 0.1, l: 1.06 }], base, undefined, { seg: 10 }));
  // otto occhi tondi e lucidi: due grandi davanti e sei piccoli attorno
  const E = x.P('#ff3a2a', 1.6);
  for (const [px, y, z, r] of [[0.048, 0.03, 0.125, 0.036], [0.1, 0.06, 0.085, 0.024], [0.045, 0.092, 0.095, 0.02], [0.118, 0.01, 0.075, 0.016]] as const) for (const s of [-1, 1]) head.add(at(k.sph(r * 1.25, '#14080e', { rough: 0.2 }, 7), s * px, y, z), at(k.sph(r, boss ? a : '#ff3a2a', E, 7), s * px * 1.02, y + 0.002, z + r * 0.52, 0.13, 0.21, 0.09));
  for (const s of [-1, 1]) head.add(limb(k, [[s * 0.1, -0.04, 0.08], [s * 0.15, -0.08, 0.17], [s * 0.12, -0.15, 0.22]], [0.024, 0.022, 0.012], light, { n: 4, seg: 6 }));
  const jaw = new THREE.Group();
  for (const s of [-1, 1]) jaw.add(limb(k, [[s * 0.04, 0.02, 0], [s * 0.052, -0.05, 0.035], [s * 0.045, -0.1, 0.03]], [0.036, 0.042, 0.026], dark, { seg: 7 }), spike(k, [[s * 0.045, -0.09, 0.035], [s * 0.05, -0.16, 0.055], [s * 0.022, -0.22, 0.03]], 0.02, boss ? '#fff0e0' : '#e8dcc0', { tip: boss ? a : '#c8ff6a', seg: 5 }));
  at(jaw, 0, -0.05, 0.1);
  head.add(jaw);
  at(head, 0, 0.36, 0.25);
  body.add(head);
  // zampe: anca, femore che sale, tibia che scende a punta, anelli chiari alle giunture
  const leg = (s: number) => {
    const g = new THREE.Group();
    const p: V3[] = [[0, 0, 0], [s * 0.15, 0.15, 0], [s * 0.34, 0.24, 0], [s * 0.52, 0.06, 0], [s * 0.6, -0.17, 0], [s * 0.64, -0.36, 0]];
    g.add(limb(k, p.slice(0, 3), [0.045, 0.036, 0.034], base, { n: 4, seg: 6 }), limb(k, p.slice(2, 4), [0.032, 0.026], base, { seg: 6 }), limb(k, p.slice(3), [0.026, 0.018, 0.004], dark, { n: 4, seg: 5 }));
    for (const [q, r] of [[p[2], 0.042], [p[3], 0.033]] as const) g.add(at(k.sph(r, light, {}, 6), ...q));
    for (const t of [0.35, 0.65]) g.add(spike(k, [[s * (0.34 + 0.18 * t), 0.24 - 0.18 * t, 0], [s * (0.37 + 0.18 * t), 0.29 - 0.18 * t, 0], [s * (0.39 + 0.18 * t), 0.33 - 0.18 * t, 0]], 0.009, light, { seg: 3 }));
    return g;
  };
  const legs: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; const j = i % 4; const l = at(leg(s), s * 0.12, 0.36, 0.16 - j * 0.1, 0, s * (j - 1.4) * 0.42, 0); legs.push(l); body.add(l); }
  if (boss) {
    // Regina: corona d'osso, sacche d'uova che pulsano legate all'addome, un mantello di seta
    for (let i = 0; i < 7; i++) { const t = -1.5 + (i / 6) * 3; const h = i === 3 ? 0.26 : 0.17 - Math.abs(i - 3) * 0.012; head.add(spike(k, [[Math.sin(t) * 0.1, 0.09, 0.02 + Math.cos(t) * 0.03], [Math.sin(t) * 0.14, 0.09 + h * 0.5, 0.01], [Math.sin(t) * 0.13, 0.09 + h, -0.03]], 0.026, BONE, { tip: a })); }
    for (const [px, y, z, r] of [[-0.24, 0.6, -0.44, 0.09], [0.25, 0.58, -0.36, 0.08], [0.17, 0.6, -0.62, 0.075], [-0.12, 0.56, -0.66, 0.07]] as const) body.add(k.loft([{ p: [px, y - r, z], w: r * 0.6, l: 0.8 }, { p: [px, y, z], w: r }, { p: [px, y + r * 0.8, z], w: r * 0.55, l: 1.2 }], '#f4ecdc', { emissive: a, ei: 0.35 }, { seg: 9 }));
    for (const s of [-1, 1]) stracci(x, body, 0.24, 0.3, '#d8d0dc', s * 0.26, 0.42, -0.42, { bow: 0, back: true, flare: 0.05, rag: 0.5 });
    const orb = new THREE.Group();
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; orb.add(at(k.sph(0.018, a, x.P(a, 1.5), 5), Math.sin(t) * 0.68, 0.45 + (i % 3) * 0.14, Math.cos(t) * 0.68 - 0.1)); }
    x.spin.push(orb);
    body.add(orb);
    body.scale.setScalar(2.4);
  }
  return x.done({ head, jaw, extraLegs: legs, height: boss ? 1.6 : 0.6, hover: 0, kind: 'ragno', style: 'morso' });
}

export function scorpione(x: Ctx): Rig {
  const { k, body, c, a } = x;
  const boss = x.def.shape === 'boss-scorpione';
  const base = mix(c, '#ffd070', 0.12), dark = shade(c, 0.5), light = mix(c, '#fff0b8', 0.4);
  // corazza a lamine: ogni placca copre la successiva, bordo chiaro e solco scuro
  const w = [0.17, 0.25, 0.285, 0.27, 0.235, 0.18, 0.12];
  const rows: Parameters<Kit['loft']>[0][number][] = [];
  w.forEach((r, i) => { const z = 0.36 - i * 0.135; rows.push({ p: [0, 0.29, z + 0.055], w: r * 0.92, d: r * 0.42, l: 0.55 }, { p: [0, 0.3, z + 0.04], w: r, d: r * 0.52, l: 1, c: light }, { p: [0, 0.305, z], w: r * 1.02, d: r * 0.55, l: 1.05 }, { p: [0, 0.3, z - 0.06], w: r * 0.95, d: r * 0.48, l: 0.85 }); });
  body.add(k.loft(rows, base, { rough: 0.5 }, { seg: 12 }));
  // carena centrale scura con le punte
  for (let i = 0; i < 6; i++) { const z = 0.32 - i * 0.135; const h = w[Math.min(6, i)] * 0.55; body.add(spike(k, [[0, 0.29 + h, z], [0, 0.34 + h, z - 0.04], [0, 0.36 + h, z - 0.1]], 0.034, dark, { tip: boss ? a : light })); for (const s of [-1, 1]) body.add(spike(k, [[s * w[i] * 0.95, 0.3, z - 0.02], [s * (w[i] + 0.05), 0.29, z - 0.05], [s * (w[i] + 0.08), 0.26, z - 0.1]], 0.024, dark, { seg: 4 })); }
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0, -0.08], w: 0.18, d: 0.095, l: 0.9 }, { p: [0, 0.01, 0.03], w: 0.18, d: 0.1 }, { p: [0, 0, 0.13], w: 0.12, d: 0.07, l: 1.08 }], base, { rough: 0.5 }, { seg: 11 }));
  const E = x.P(boss ? '#ff4a2a' : a, 1.7);
  for (const s of [-1, 1]) {
    head.add(at(k.sph(0.036, '#1a0e08', {}, 7), s * 0.055, 0.06, 0.095), at(k.sph(0.028, boss ? '#ff4a2a' : a, E, 7), s * 0.057, 0.066, 0.11), at(k.sph(0.016, boss ? '#ff4a2a' : a, E, 6), s * 0.115, 0.045, 0.085));
    head.add(limb(k, [[s * 0.02, 0.095, 0.115], [s * 0.065, 0.112, 0.095], [s * 0.115, 0.1, 0.05]], [0.012, 0.018, 0.008], dark, { seg: 5 }));
  }
  const jaw = new THREE.Group();
  for (const s of [-1, 1]) jaw.add(limb(k, [[s * 0.06, 0, 0], [s * 0.075, -0.01, 0.07], [s * 0.02, -0.015, 0.12]], [0.03, 0.026, 0.005], dark, { n: 4, seg: 6 }));
  at(jaw, 0, -0.035, 0.1);
  head.add(jaw);
  at(head, 0, 0.3, 0.45);
  body.add(head);
  if (boss) {
    // Imperatore: corona d'oro e gemma sul carapace
    for (let i = 0; i < 5; i++) { const t = -1 + i * 0.5; head.add(spike(k, [[t * 0.11, 0.08, -0.03], [t * 0.13, 0.15, -0.05], [t * 0.12, 0.24 - Math.abs(t) * 0.05, -0.08]], 0.028, '#ffd23f', { m: METAL })); }
    body.add(at(k.mesh(new THREE.OctahedronGeometry(0.075).scale(1, 0.5, 1.3), '#ff4a2a', x.P('#ff3a1a', 1.3)), 0, 0.465, 0.08));
  }
  // chele grosse: braccio, avambraccio e due dita ricurve coi dentelli
  const claw = (s: number) => {
    const g = group(limb(k, [[0, 0, 0], [s * 0.12, 0.05, 0.1], [s * 0.15, 0.02, 0.26]], [0.055, 0.046, 0.05], base, { n: 4, seg: 7, m: { rough: 0.5 } }), at(k.sph(0.052, dark, {}, 7), s * 0.15, 0.02, 0.27));
    const f = new THREE.Group();
    f.add(k.loft([{ p: [0, 0, 0], w: 0.055, d: 0.045, l: 0.9 }, { p: [0, 0.01, 0.1], w: 0.115, d: 0.085 }, { p: [0, 0.005, 0.2], w: 0.1, d: 0.075, l: 1.08 }, { p: [0, 0, 0.26], w: 0.055, d: 0.05 }], light, { rough: 0.5 }, { seg: 9 }));
    f.add(limb(k, [[s * 0.06, 0, 0.2], [s * 0.1, 0.005, 0.32], [s * 0.025, 0, 0.44]], [0.052, 0.042, 0.005], dark, { n: 5, seg: 6 }), limb(k, [[-s * 0.055, 0, 0.21], [-s * 0.075, 0.0, 0.3], [-s * 0.012, 0, 0.4]], [0.042, 0.034, 0.005], dark, { n: 5, seg: 6 }));
    for (let i = 0; i < 3; i++) f.add(spike(k, [[s * (0.06 + i * 0.002), 0, 0.27 + i * 0.045], [s * 0.035, 0, 0.275 + i * 0.045], [s * 0.02, 0, 0.28 + i * 0.045]], 0.013, '#fff0c8', { seg: 4 }));
    at(f, s * 0.15, 0.02, 0.28, 0, -s * 0.55, 0);
    g.add(f);
    return at(g, s * 0.17, 0.3, 0.32, 0, s * 0.35, 0);
  };
  const armL = claw(-1), armR = claw(1);
  body.add(armL, armR);
  // coda: sei segmenti a botte che si inarcano sopra la schiena, e il pungiglione gonfio di veleno
  let prev: THREE.Object3D = body;
  let len = 0;
  for (let i = 0; i < 6; i++) {
    const r = 0.092 - i * 0.007;
    const L = 0.142 - i * 0.004;
    const s = group(k.loft([{ p: [0, -0.012, 0], w: r * 0.62, l: 0.6 }, { p: [0, L * 0.22, 0], w: r * 0.95, l: 0.95 }, { p: [0, L * 0.62, 0], w: r, l: 1.08, c: light }, { p: [0, L * 0.95, 0], w: r * 0.66, l: 0.7 }], base, { rough: 0.5 }, { seg: 8 }), spike(k, [[0, L * 0.6, -r * 0.85], [0, L * 0.85, -r * 1.2], [0, L * 1.1, -r * 1.35]], 0.022, dark, { seg: 4 }));
    if (i === 0) at(s, 0, 0.33, -0.46, -0.85, 0, 0);
    else at(s, 0, len, 0, 0.52, 0, 0);
    prev.add(s);
    prev = s;
    len = L * 0.93;
    x.wag.push(s);
  }
  prev.add(k.loft([{ p: [0, 0.1, 0], w: 0.04, l: 0.8 }, { p: [0, 0.17, 0.0], w: 0.085, l: 1 }, { p: [0, 0.25, 0.01], w: 0.07, l: 1.1 }, { p: [0, 0.3, 0.03], w: 0.03 }], a, x.P(a, 1.1), { seg: 8 }), spike(k, [[0, 0.28, 0.025], [0, 0.37, 0.07], [0, 0.39, 0.17]], 0.032, '#2a1810', { seg: 5 }));
  const leg = (s: number) => { const g = group(limb(k, [[0, 0, 0], [s * 0.17, 0.1, 0], [s * 0.34, 0.06, 0]], [0.036, 0.034, 0.028], base, { n: 4, seg: 6 }), limb(k, [[s * 0.33, 0.065, 0], [s * 0.42, -0.1, 0], [s * 0.48, -0.28, 0]], [0.027, 0.02, 0.004], dark, { n: 4, seg: 5 })); g.add(at(k.sph(0.034, light, {}, 6), s * 0.335, 0.065, 0)); return g; };
  const legs: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; const j = i % 4; const l = at(leg(s), s * 0.2, 0.28, 0.2 - j * 0.14, 0, s * (j - 1.5) * 0.3, 0); legs.push(l); body.add(l); }
  if (boss) {
    const orb = new THREE.Group();
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; orb.add(at(k.mesh(new THREE.OctahedronGeometry(0.03), a, x.P(a, 1.4)), Math.sin(t) * 0.72, 0.4 + (i % 3) * 0.16, Math.cos(t) * 0.72)); }
    x.spin.push(orb);
    body.add(orb);
    body.scale.setScalar(2.5);
  }
  return x.done({ head, jaw, armL, armR, extraLegs: legs, height: boss ? 1.5 : 0.6, hover: 0, kind: 'ragno', style: 'artiglio' });
}

// ─────────── spettri e cavalieri ───────────

export function fantasma(x: Ctx): Rig {
  const { k, body, c } = x;
  const G = { opacity: 0.72, emissive: c, ei: 0.38 };
  const eye = '#9fe6ff';
  // sudario che scende dalle spalle e si sfilaccia: un drappo unico con le pieghe
  const robe = new THREE.Group();
  robe.add(k.loft([{ p: [0, 0.98, 0], w: 0.12, d: 0.11, l: 1.25 }, { p: [0, 0.9, 0], w: 0.24, d: 0.18, l: 1.15 }, { p: [0, 0.68, 0], w: 0.23, d: 0.19, f: 0.03, l: 0.98 }, { p: [0, 0.48, -0.01], w: 0.26, d: 0.22, f: 0.07, l: 0.85 }], c, G, { seg: 24, folds: 8, a: null, b: null }));
  // l'orlo si strappa in lingue lunghe e corte che svaniscono nel nulla
  const N = 24;
  robe.add(k.geo(sheet((u, v) => { const t = -u * Math.PI * 2; const i = Math.round(u * N) % N; const L = v < 0.99 ? [0.5, 0.2, 0.36, 0.12, 0.44, 0.18, 0.3, 0.1][i % 8] : 0.5; const y = 0.5 - (1 - v) * L; const r = 1 + 0.07 * Math.cos(t * 8 - Math.PI / 24) + (1 - v) * 0.05; return [Math.sin(t) * 0.262 * r, y, Math.cos(t) * 0.222 * r - 0.01 - (1 - v) * L * 0.2]; }, N, 4, 0.008, c, (_u, v) => 0.5 + v * 0.38), G));
  body.add(robe);
  x.sway.push(robe);
  // cuore di luce e catene che lo stringono
  body.add(at(k.mesh(new THREE.OctahedronGeometry(0.07).scale(0.8, 1.2, 0.8), '#e8fbff', x.P(eye, 1.6)), 0, 0.76, 0.17));
  for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; body.add(at(k.mesh(new THREE.TorusGeometry(0.026, 0.0095, 4, 7), '#5a6070', METAL), u * 0.42, 0.72 - u * 0.24, 0.215 - u * u * 0.42, i % 2 ? 1.2 : 0, 0, 0.5)); }
  body.add(at(k.loft([{ p: [0, -0.04, 0], w: 0.036, d: 0.018, n: 4 }, { p: [0, 0.03, 0], w: 0.036, d: 0.018, n: 4, l: 1.2 }], '#a08a50', METAL, { seg: 8 }), 0.03, 0.655, 0.23));
  const head = new THREE.Group();
  // cappuccio vuoto: dentro c'è solo buio, due occhi di gelo e una bocca che urla
  head.add(k.geo(sheet((u, v) => { const f = 0.8 - Math.max(0, v - 0.6) * 1.5; const t = f + (1 - u) * (Math.PI * 2 - f * 2); const y = -0.22 + v * 0.46; const r = v > 0.7 ? 0.215 * Math.sqrt(Math.max(0.06, 1 - Math.pow((v - 0.7) / 0.32, 2))) : 0.215 - (v < 0.2 ? (0.2 - v) * 0.12 : 0); return [Math.sin(t) * r, y, Math.cos(t) * r * 1.1 - Math.sin((1 - u) * Math.PI) * 0.03]; }, 14, 7, 0.016, c, (_u, v) => 0.75 + v * 0.55), G));
  head.add(limb(k, [[0, 0.19, -0.08], [0, 0.23, -0.24], [0, 0.1, -0.38]], [0.13, 0.08, 0.012], c, { n: 5, seg: 8, m: G }));
  head.add(k.loft([{ p: [0, -0.18, 0.0], w: 0.12, d: 0.13 }, { p: [0, 0, 0.0], w: 0.19, d: 0.185 }, { p: [0, 0.15, 0.0], w: 0.13, d: 0.13 }], '#080a14', undefined, { seg: 10 }));
  const S = (px: number, y: number) => 0.186 - px * px * 2.4 - y * y * 0.9;
  for (const s of [-1, 1]) { head.add(k.geo(decal(oval(s * 0.072, 0.025, 0.042, 0.032, 2.1, 9, s * 0.35), S, 0.014, '#e8fbff'), x.P(eye, 1.7)), k.geo(ribbon([[s * 0.075, -0.005], [s * 0.082, -0.06], [s * 0.078, -0.12]], 0.018, S, 0.012, eye, 0.8, 0.1), x.P(eye, 1.2))); head.add(limb(k, [[s * 0.022, 0.062, 0.19], [s * 0.08, 0.088, 0.17], [s * 0.13, 0.09, 0.13]], [0.008, 0.012, 0.004], '#d8f4ff', { seg: 5, m: x.P(eye, 1.1) })); }
  const jaw = group(k.geo(decal(oval(0, 0, 0.034, 0.05, 2.2, 9), () => 0, 0.0, '#e8fbff'), x.P(eye, 0.9)), k.geo(decal(oval(0, 0, 0.024, 0.038, 2.2, 9), () => 0, 0.006, '#05060c')));
  at(jaw, 0, -0.09, 0.182);
  head.add(jaw);
  at(head, 0, 1.13, 0.02);
  body.add(head);
  const arm = (s: number) => {
    // manica larga e mano d'ossa con gli artigli, manetta con la catena spezzata
    const g = group(k.loft([{ p: [s * 0.05, -0.36, 0.05], w: 0.115, d: 0.1, f: 0.08, l: 0.7 }, { p: [s * 0.03, -0.2, 0.02], w: 0.08, l: 0.95 }, { p: [0, 0, 0], w: 0.075, l: 1.15 }], c, G, { seg: 14, folds: 5, a: -0.06 }));
    g.add(k.loft([{ p: [s * 0.05, -0.33, 0.05], w: 0.026 }, { p: [s * 0.05, -0.43, 0.08], w: 0.042, d: 0.026 }], '#e8eef8', undefined, { seg: 6 }), k.loft([{ p: [s * 0.05, -0.385, 0.06], w: 0.05 }, { p: [s * 0.05, -0.35, 0.052], w: 0.05, l: 1.2 }], '#5a6070', METAL, { seg: 8, a: 0.001, b: 0.001 }));
    for (const t of [-1, 0, 1]) g.add(limb(k, [[s * 0.05 + t * 0.028, -0.42, 0.085], [s * 0.05 + t * 0.045, -0.5, 0.12], [s * 0.05 + t * 0.038, -0.57, 0.1]], [0.012, 0.011, 0.003], '#e8eef8', { n: 4, seg: 4 }));
    let prev: THREE.Object3D = g;
    for (let i = 0; i < 4; i++) { const l = group(at(k.mesh(new THREE.TorusGeometry(0.022, 0.008, 4, 7), '#5a6070', METAL), 0, -0.02, 0, 0, i % 2 ? 1.57 : 0, 0)); at(l, i ? 0 : s * 0.1, i ? -0.038 : -0.38, i ? 0 : 0.05); prev.add(l); prev = l; x.sway.push(l); }
    return at(g, s * 0.24, 0.9, 0.02);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  const orb = new THREE.Group();
  for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2; orb.add(at(k.loft([{ p: [0, -0.035, 0], w: 0.012 }, { p: [0, 0, 0], w: 0.034 }, { p: [0.005, 0.05, 0], w: 0.016 }, { p: [0, 0.11, -0.01], w: 0.002 }], '#d6f4ff', x.P(eye, 1.7), { seg: 6 }), Math.sin(t) * 0.5, 0.72 + (i % 3) * 0.2, Math.cos(t) * 0.5)); }
  x.spin.push(orb);
  body.add(orb);
  return x.done({ head, jaw, armL, armR, height: 1.3, hover: 0.3, kind: 'fantasma', style: 'artiglio' });
}

export function cavaliere(x: Ctx): Rig {
  const { k, body, a } = x;
  const king = x.def.id === 'boss-vigilio';
  const steel = king ? '#4a4468' : '#4c4f5c', lo = shade(steel, 0.6), hi = mix(steel, '#e0e8f8', 0.32), rust = king ? '#c8a040' : '#a8843a';
  const fire = king ? '#7dffcf' : '#ff2a48';
  const M = METAL;
  const leg = (s: number) => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [0, -0.24, 0], w: 0.07, l: 0.7 }, { p: [0, -0.1, 0], w: 0.098, d: 0.105, l: 0.95 }, { p: [0, 0.04, 0], w: 0.092, d: 0.1, l: 1.1 }], steel, M, { seg: 9 }), k.loft([{ p: [0, -0.42, 0], w: 0.07, l: 0.75 }, { p: [0, -0.33, -0.006], w: 0.086, d: 0.092 }, { p: [0, -0.25, 0.0], w: 0.09, l: 1.15 }], steel, M, { seg: 9 }));
    g.add(k.loft([{ p: [0, -0.3, 0.07], w: 0.04, d: 0.02 }, { p: [0, -0.23, 0.095], w: 0.07, d: 0.04, l: 1.15 }, { p: [0, -0.15, 0.09], w: 0.04, d: 0.02, l: 1.3 }], hi, M, { seg: 7 }), spike(k, [[0, -0.23, 0.12], [0, -0.21, 0.18], [0, -0.17, 0.23]], 0.028, hi, { m: M }));
    g.add(k.loft([{ p: [0, -0.42, -0.08], w: 0.055, d: 0.036, l: 0.75 }, { p: [0, -0.405, 0.02], w: 0.078, d: 0.05 }, { p: [0, -0.42, 0.14], w: 0.07, d: 0.034, l: 1.1 }, { p: [0, -0.425, 0.23], w: 0.012, d: 0.012, l: 1.3 }], steel, M, { seg: 8 }));
    return at(g, s * 0.125, 0.46, 0);
  };
  const legL = leg(-1), legR = leg(1);
  body.add(legL, legR);
  // corazza sagomata: spalle larghissime, vita stretta, lame sull'addome
  const T = [[0.44, 0.17, 0.13, 0], [0.55, 0.19, 0.145, 0], [0.64, 0.17, 0.13, 0.005], [0.8, 0.25, 0.175, 0.012], [0.95, 0.275, 0.165, 0], [1.03, 0.16, 0.12, -0.01], [1.08, 0.08, 0.08, 0]] as const;
  const P = profile(T.map(([y, w, d, z]) => ({ y, w, d, z, n: 2.5 })));
  body.add(k.loft(T.map(([y, w, d, z], i) => ({ p: [0, y, z] as V3, w, d, n: 2.5, l: [0.6, 0.72, 0.8, 0.95, 1.08, 1.15, 0.8][i] })), steel, M, { seg: 14 }));
  for (let i = 0; i < 3; i++) body.add(k.geo(wrap(P, [0.5 + i * 0.06, 0.56 + i * 0.06], 0.012 + i * 0.004, i % 2 ? lo : steel, { a: 0.001, b: 0.001, tone: (_y, j) => ({ l: j ? 1.25 : 0.7 }) }), M));
  const on = (px: number, y: number, l = 0, f = 1) => onProfile(P, px, y, l, f);
  // costole di ferro sul petto, teschio-emblema con gli occhi accesi
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) body.add(limb(k, [on(s * 0.03, 0.76 + i * 0.065, 0.014), on(s * 0.13, 0.785 + i * 0.065, 0.016), on(s * 0.215, 0.76 + i * 0.065, 0.012)], [0.018, 0.016, 0.006], hi, { seg: 5, m: M, side: [0, 1, 0] }));
  const em = cranio(x, 0.075, BONE, fire, 1.5);
  body.add(at(em.g, 0, 0.88, 0.185));
  body.add(cinta(k, P, 0.47, 0.54, 0.028, '#3a2a24'), k.loft([{ p: on(0, 0.505, 0.03), w: 0.05, d: 0.045 }, { p: on(0, 0.505, 0.05), w: 0.042, d: 0.036, l: 1.2 }], rust, M, { seg: 8 }));
  const cloth = king ? '#1e6a5c' : '#7a1220';
  stracci(x, body, 0.28, 0.42, cloth, 0, 0.5, 0.165, { bow: 0.04, rag: 0.3 });
  stracci(x, body, 0.3, 0.38, cloth, 0, 0.5, -0.16, { bow: 0.04, rag: 0.3, back: true });
  // mantello lacero che si apre fino a terra: la macchia di colore vista dall'alto
  const cape = new THREE.Group();
  cape.add(k.geo(sheet((u, v) => { const t = (0.5 - u) * 2; const rag = v < 0.01 ? [0, 0.16, 0.03, 0.2, 0.05, 0.14, 0.0, 0.18, 0.04, 0.12, 0.02][Math.round(u * 10)] : 0; return [t * (0.27 + (1 - v) * 0.2), -(1 - v) * 0.96 + rag, -Math.cos(t * 1.4) * (0.03 + (1 - v) * 0.14) + t * t * 0.08 - Math.cos(u * Math.PI * 10) * 0.024 * (1 - v)]; }, 10, 8, 0.02, king ? '#24506a' : '#8a1626', (u, v) => (0.5 + v * 0.6) * (Math.cos(u * Math.PI * 10) > 0 ? 1.18 : 0.8))));
  at(cape, 0, 1.03, -0.16, 0.1, 0, 0);
  body.add(cape);
  x.sway.push(cape);
  // raggiera di lame dietro la nuca
  for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 2.5; const h = 0.32 - Math.abs(i - 3) * 0.035; body.add(spike(k, [[Math.sin(t) * 0.12, 1.02, -0.13], [Math.sin(t) * (0.12 + h * 0.5), 1.02 + Math.cos(t) * h * 0.55, -0.2], [Math.sin(t) * (0.12 + h), 1.02 + Math.cos(t) * h, -0.22]], 0.036, hi, { m: M, flat: 0.5 })); }
  const arm = (s: number) => {
    const g = group(k.loft([{ p: [0, -0.24, 0], w: 0.055, l: 0.7 }, { p: [s * 0.01, -0.12, 0], w: 0.078, l: 0.95 }, { p: [0, 0.0, 0], w: 0.085, l: 1.1 }], steel, M, { seg: 9 }), k.loft([{ p: [0, -0.44, 0.03], w: 0.058, l: 0.75 }, { p: [s * 0.01, -0.33, 0.012], w: 0.084, l: 0.98 }, { p: [s * 0.012, -0.25, 0], w: 0.092, l: 1.25 }], steel, M, { seg: 9 }));
    g.add(spike(k, [[0, -0.24, -0.06], [s * 0.01, -0.21, -0.12], [s * 0.02, -0.15, -0.17]], 0.034, hi, { m: M }));
    // pugno d'arme con le dita ad artiglio
    g.add(k.loft([{ p: [0, -0.44, 0.03], w: 0.05 }, { p: [0, -0.49, 0.04], w: 0.062, d: 0.066 }, { p: [0, -0.54, 0.045], w: 0.046, d: 0.05 }], lo, M, { seg: 8 }));
    for (const t of [-1, 0, 1]) g.add(spike(k, [[t * 0.036, -0.48, 0.095], [t * 0.038, -0.53, 0.115], [t * 0.034, -0.57, 0.09]], 0.018, hi, { m: M, seg: 4 }));
    const p = new THREE.Group();
    at(p, s * 0.035, 0.03, 0, 0, 0, -s * 0.32);
    p.add(k.loft([{ p: [0, -0.14, 0], w: 0.12, d: 0.13, l: 0.6 }, { p: [0, -0.07, 0], w: 0.142, d: 0.152, l: 0.95 }], lo, M, { seg: 9, a: 0.001, b: 0.001 }), k.loft([{ p: [0, -0.075, 0], w: 0.155, d: 0.165, l: 0.8 }, { p: [0, -0.02, 0], w: 0.165, d: 0.172 }, { p: [0, 0.05, 0], w: 0.13, d: 0.14, l: 1.15 }, { p: [0, 0.095, 0], w: 0.07, d: 0.08, l: 1.3 }], steel, M, { seg: 9, a: 0.001 }), k.loft([{ p: [0, -0.085, 0], w: 0.162, d: 0.172 }, { p: [0, -0.06, 0], w: 0.168, d: 0.178 }], king ? '#7dffcf' : a === '#6a040f' ? '#c02a3a' : a, king ? x.P('#7dffcf', 0.8) : M, { seg: 9, a: 0.001, b: 0.001 }));
    for (const [z, h] of [[-0.09, 0.2], [0, 0.28], [0.09, 0.2]] as const) p.add(spike(k, [[s * 0.05, 0.05, z], [s * 0.1, 0.05 + h * 0.5, z * 1.2], [s * 0.1, 0.05 + h, z * 1.35]], 0.036, hi, { m: M }));
    g.add(p);
    return at(g, s * 0.33, 0.97, 0);
  };
  const armL = arm(-1), armR = arm(1);
  body.add(armL, armR);
  // spadone: lama larga scheggiata, sguscio con le rune accese, guardia a corna
  const sword = new THREE.Group();
  sword.add(k.loft([[0.06, 0.055], [0.12, 0.068], [0.5, 0.062], [0.95, 0.056], [1.14, 0.008]].map(([y, w], i) => ({ p: [0, -y, 0] as V3, w, d: 0.018, l: 0.82 + i * 0.1 })), '#aeb6c6', M, { seg: 4, spin: Math.PI / 4 }));
  sword.add(k.loft([{ p: [0, -0.1, 0], w: 0.018, d: 0.021 }, { p: [0, -0.9, 0], w: 0.01, d: 0.018 }], '#3a3e4a', M, { seg: 4 }));
  for (let i = 0; i < 4; i++) sword.add(at(k.mesh(new THREE.OctahedronGeometry(0.026).scale(0.6, 1.4, 0.95), fire, x.P(fire, 1.6)), 0, -0.2 - i * 0.19, 0));
  for (const s of [-1, 1]) sword.add(spike(k, [[0, -0.05, 0], [s * 0.13, -0.05, 0], [s * 0.21, -0.14, 0]], 0.036, lo, { m: M, seg: 6, tip: hi }));
  sword.add(at(k.sph(0.036, fire, x.P(fire, 1.6), 7), 0, -0.05, 0.022), k.loft([{ p: [0, -0.02, 0], w: 0.024 }, { p: [0, 0.18, 0], w: 0.024 }], LEATHER, undefined, { seg: 7 }), at(k.sph(0.04, lo, M, 7), 0, 0.21, 0));
  armR.add(at(sword, 0, -0.49, 0.07, -Math.PI / 2.5, 0, 0));
  // teschio dentro l'elmo aperto, corna enormi
  const sk = cranio(x, 0.145, BONE, fire, 1.9);
  const head = sk.g;
  head.add(k.geo(sheet((u, v) => { const f = 0.62 - Math.max(0, v - 0.7) * 1.4; const t = f + (1 - u) * (Math.PI * 2 - f * 2); const y = -0.17 + v * 0.4; const r = v > 0.62 ? 0.196 * Math.sqrt(Math.max(0.05, 1 - Math.pow((v - 0.62) / 0.4, 2))) : 0.196 - (v < 0.2 ? (0.2 - v) * 0.09 : 0); return [Math.sin(t) * r, y, Math.cos(t) * r * 1.08 - 0.01]; }, 14, 7, 0.02, steel, (_u, v) => 0.65 + v * 0.65), M));
  head.add(k.loft([{ p: [0, 0.09, 0.185], w: 0.028, d: 0.018 }, { p: [0, 0.0, 0.205], w: 0.022, d: 0.016 }, { p: [0, -0.06, 0.2], w: 0.008, d: 0.01 }], hi, M, { seg: 6 }), limb(k, [[-0.13, 0.085, 0.13], [0, 0.11, 0.19], [0.13, 0.085, 0.13]], [0.022, 0.028, 0.022], hi, { n: 5, m: M, seg: 6, side: [0, 1, 0] }));
  for (const s of [-1, 1]) head.add(limb(k, [[s * 0.15, 0.08, -0.02], [s * 0.31, 0.13, -0.05], [s * 0.4, 0.3, 0.0], [s * 0.34, 0.47, 0.08]], [0.062, 0.055, 0.04, 0.005], '#3a2e30', { n: 8, seg: 7, tip: BONE }));
  if (!king) head.add(k.loft([{ p: [0, 0.2, 0.1], w: 0.014, d: 0.03 }, { p: [0, 0.27, 0.0], w: 0.018, d: 0.06 }, { p: [0, 0.22, -0.14], w: 0.014, d: 0.04 }], hi, M, { seg: 6 }));
  at(head, 0, 1.2, 0.03);
  body.add(head);
  const emb = new THREE.Group();
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; emb.add(at(k.loft([{ p: [0, -0.02, 0], w: 0.008 }, { p: [0, 0, 0], w: 0.018 }, { p: [0, 0.05, 0], w: 0.002 }], king ? '#bfffe8' : '#ff6a3a', x.P(fire, 1.8), { seg: 5 }), Math.sin(t) * 0.55, 0.45 + (i % 3) * 0.3, Math.cos(t) * 0.5)); }
  x.spin.push(emb);
  body.add(emb);
  if (king) {
    // corona rovesciata d'oro vecchio sospesa sopra l'elmo, le punte in giù
    const crown = new THREE.Group();
    const n = 7;
    crown.add(k.geo(sheet((u, v) => { const t = -u * Math.PI * 2; const pk = Math.pow(Math.abs(Math.cos(u * n * Math.PI)), 1.6); const r = 0.17 + (1 - v) * 0.02; return [Math.sin(t) * r, 0.08 - (1 - v) * (0.07 + pk * 0.14), Math.cos(t) * r]; }, n * 4, 2, 0.014, '#d8a83a', (_u, v) => 0.8 + v * 0.45), { ...M, emissive: '#7a5a10', ei: 0.5 }));
    head.add(at(crown, 0, 0.42, 0));
    x.spin.push(crown);
    // sette anime incatenate
    const souls = new THREE.Group();
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; souls.add(at(k.loft([{ p: [0, -0.05, 0], w: 0.02 }, { p: [0, 0, 0], w: 0.05 }, { p: [0, 0.055, -0.02], w: 0.026 }, { p: [0, 0.14, -0.05], w: 0.003 }], '#c8fff0', x.P(fire, 1.5), { seg: 7 }), Math.cos(t) * 0.62, 0.7 + Math.sin(i * 1.7) * 0.25, Math.sin(t) * 0.62)); }
    x.spin.push(souls);
    body.add(souls);
  }
  body.scale.setScalar(1.75);
  return x.done({ legL, legR, armL, armR, head, jaw: sk.jaw, height: 2.3, hover: 0, kind: 'umano', style: 'fendente', tip: punta(armR, sword) });
}

// ─────────── Wyrm di Brina ───────────

export function wyrm(x: Ctx): Rig {
  const { k, body, c } = x;
  const blue = mix(c, '#7ac0f0', 0.2), belly = '#d8eefa', dark = shade(c, 0.55), ice = { emissive: '#8fd8ff', ei: 0.4, rough: 0.25 };
  body.add(k.loft([
    { p: [0, 0.52, -0.54], w: 0.12, d: 0.13, l: 0.85 }, { p: [0, 0.54, -0.4], w: 0.21, d: 0.21, l: 0.95 }, { p: [0, 0.54, -0.18], w: 0.245, d: 0.24 },
    { p: [0, 0.57, 0.06], w: 0.26, d: 0.265, l: 1.04 }, { p: [0, 0.62, 0.24], w: 0.21, d: 0.23, l: 1.05 }, { p: [0, 0.73, 0.38], w: 0.14, d: 0.155, l: 1.06 }, { p: [0, 0.88, 0.45], w: 0.115, d: 0.12, l: 1.08 }, { p: [0, 1.03, 0.46], w: 0.1, d: 0.105, l: 1.08 },
  ], blue, undefined, { seg: 13 }));
  // ventre a piastre chiare che sale fino alla gola
  const bz: [number, number, number][] = [[0.36, -0.36, 0.12], [0.325, -0.2, 0.15], [0.31, -0.04, 0.16], [0.335, 0.12, 0.155], [0.42, 0.27, 0.13], [0.57, 0.39, 0.1], [0.73, 0.5, 0.085], [0.88, 0.555, 0.075], [1.0, 0.56, 0.065]];
  for (const [y, z, w] of bz) body.add(k.loft([{ p: [0, y - 0.03, z + (y > 0.4 ? 0.014 : -0.05)], w: w * 0.95, d: 0.035, l: 0.8 }, { p: [0, y + 0.025, z + (y > 0.4 ? 0.02 : 0.05)], w, d: 0.035, l: 1.1 }], belly, undefined, { seg: 8 }));
  // cresta di ghiaccio dalla testa alla coda e chiazze scure sul dorso
  for (const [y, z, h] of [[1.12, 0.36, 0.16], [0.98, 0.33, 0.19], [0.85, 0.24, 0.23], [0.83, 0.08, 0.27], [0.79, -0.1, 0.26], [0.76, -0.27, 0.22], [0.69, -0.43, 0.18]] as const) body.add(k.loft([{ p: [0, y - 0.03, z + 0.02], w: 0.026, d: 0.06, l: 0.8 }, { p: [0, y + h * 0.45, z - h * 0.3], w: 0.022, d: 0.045 }, { p: [0, y + h, z - h * 0.75], w: 0.003, l: 1.35 }], '#e8fbff', ice, { seg: 6 }));
  for (const [z, w, y] of [[0.14, 0.24, 0.72], [-0.04, 0.25, 0.7], [-0.22, 0.235, 0.68], [-0.38, 0.2, 0.65]] as const) for (const s of [-1, 1]) body.add(limb(k, [[s * 0.05, y + 0.09, z], [s * w * 0.7, y + 0.02, z - 0.03], [s * w * 0.99, y - 0.12, z - 0.05]], [0.012, 0.028, 0.004], dark, { n: 4, seg: 5, flat: 0.5, side: [0, 0, 1] }));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, 0.0, -0.13], w: 0.1, d: 0.1, l: 0.95 }, { p: [0, 0.03, -0.01], w: 0.15, d: 0.13 }, { p: [0, 0.015, 0.12], w: 0.12, d: 0.1, l: 1.06 }, { p: [0, -0.01, 0.26], w: 0.088, d: 0.068, l: 1.08 }, { p: [0, -0.01, 0.38], w: 0.07, d: 0.05, l: 1.1 }], blue, undefined, { seg: 11 }));
  for (const s of [-1, 1]) {
    head.add(k.loft([{ p: [s * 0.075, 0.055, 0.115], w: 0.016 }, { p: [s * 0.112, 0.072, 0.07], w: 0.032 }, { p: [s * 0.138, 0.08, 0.015], w: 0.012 }], '#ffffff', x.P('#8fe8ff', 1.7), { seg: 7 }));
    head.add(limb(k, [[s * 0.05, 0.085, 0.14], [s * 0.115, 0.118, 0.07], [s * 0.165, 0.14, -0.03]], [0.018, 0.028, 0.01], dark, { seg: 6 }));
    head.add(at(k.sph(0.014, '#14283a', {}, 5), s * 0.035, 0.025, 0.4));
    // corna di ghiaccio, più grandi le prime
    head.add(limb(k, [[s * 0.09, 0.11, -0.06], [s * 0.15, 0.24, -0.16], [s * 0.14, 0.36, -0.33]], [0.045, 0.036, 0.004], '#e8fbff', { n: 6, seg: 6, m: ice }));
    for (const [y, l] of [[0.02, 0.17], [-0.05, 0.13]] as const) head.add(spike(k, [[s * 0.12, y, -0.04], [s * (0.13 + l * 0.6), y + 0.03, -0.1], [s * (0.13 + l), y + 0.08, -0.2]], 0.03, '#e8fbff', { m: ice }));
    for (const z of [0.24, 0.33]) head.add(spike(k, [[s * 0.066, -0.045, z], [s * 0.07, -0.08, z + 0.005], [s * 0.066, -0.115, z]], 0.013, '#ffffff', { seg: 4 }));
  }
  const jaw = group(k.loft([{ p: [0, 0, 0], w: 0.095, d: 0.036, l: 0.85 }, { p: [0, -0.005, 0.16], w: 0.07, d: 0.032 }, { p: [0, 0, 0.29], w: 0.05, d: 0.024, l: 1.1 }], belly, undefined, { seg: 8 }), k.loft([{ p: [0, 0.03, 0.03], w: 0.06, d: 0.01 }, { p: [0, 0.028, 0.26], w: 0.035, d: 0.008 }], '#6ad8ff', x.P('#6ad8ff', 1.1), { seg: 7 }));
  for (const s of [-1, 1]) jaw.add(spike(k, [[s * 0.04, 0.015, 0.26], [s * 0.042, 0.04, 0.265], [s * 0.04, 0.07, 0.26]], 0.012, '#ffffff', { seg: 4 }));
  tufts(k, jaw, [[[0, -0.025, 0.2], [0, -0.09, -0.02], 0.024], [[0, -0.025, 0.1], [0, -0.07, -0.03], 0.024]], '#e8fbff');
  at(jaw, 0, -0.07, 0.08);
  head.add(jaw);
  at(head, 0, 1.13, 0.5, 0.1, 0, 0);
  body.add(head);
  coda(x, body, 8, 0.19, [0.13, 0.1, 0.07, 0.03], blue, [0, 0.53, -0.52], 1.75, 0.06, (s, l) => { for (const q of [-1, 0, 1]) s.add(spike(k, [[0, -l + 0.02, 0], [q * 0.06, -l - 0.08, 0], [q * 0.09, -l - 0.2 - (q ? 0 : 0.06), 0]], 0.035, '#e8fbff', { m: ice })); });
  x.wag.forEach((s, i) => { if (i < 7) s.add(k.loft([{ p: [0, -0.05, -0.0], w: 0.014, d: 0.03, l: 0.85 }, { p: [0, -0.1, -(0.2 - i * 0.02)], w: 0.003, l: 1.3 }], '#e8fbff', ice, { seg: 5 })); });
  const wing = (s: number) => at(alaMembrana(k, s, [0.34, 0.42, -0.06], [[0.92, 0.5, -0.2], [1.02, 0.12, -0.32], [0.82, -0.14, -0.34], [0.46, -0.24, -0.26]], '#a8dcf4', dark, { w: 0.032, m: { emissive: '#5ab8f0', ei: 0.18 } }), s * 0.14, 0.76, 0.02);
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const legs = zampe(x, 0.4, 0.075, blue, belly, [[-0.17, 0.22], [0.17, 0.22], [-0.18, -0.36], [0.18, -0.36]], { claw: '#ffffff', top: 1.55, foot: 1.2 });
  const orb = new THREE.Group();
  for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; orb.add(at(k.mesh(new THREE.OctahedronGeometry(0.028).scale(0.7, 1.4, 0.7), '#ffffff', x.P('#8fe8ff', 1.4)), Math.sin(t) * 0.8, 0.4 + (i % 3) * 0.3, Math.cos(t) * 0.8)); }
  x.spin.push(orb);
  body.add(orb);
  body.scale.setScalar(2.1);
  return x.done({ head, jaw, wings, extraLegs: legs, height: 2.8, hover: 0, kind: 'quadrupede', style: 'morso' });
}

// ─────────── evocazioni ───────────

/** Torretta: treppiede d'ottone, corpo rotante a botte, canna con la bocca accesa e ingranaggi. */
export function torretta(k: Kit, root: THREE.Group, body: THREE.Group): Rig {
  const brass = '#e0a83a', iron = '#5a6478', cy = '#00f5d4';
  for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.5; body.add(limb(k, [[Math.sin(t) * 0.07, 0.24, Math.cos(t) * 0.07], [Math.sin(t) * 0.24, 0.17, Math.cos(t) * 0.24], [Math.sin(t) * 0.33, 0.02, Math.cos(t) * 0.33]], [0.05, 0.042, 0.032], iron, { n: 4, m: METAL, seg: 6 }), k.loft([{ p: [Math.sin(t) * 0.33, 0.005, Math.cos(t) * 0.33], w: 0.07 }, { p: [Math.sin(t) * 0.33, 0.03, Math.cos(t) * 0.33], w: 0.05, l: 1.2 }], brass, METAL, { seg: 8 })); }
  body.add(k.loft([{ p: [0, 0.18, 0], w: 0.1, l: 0.7 }, { p: [0, 0.24, 0], w: 0.16, f: 0.1 }, { p: [0, 0.29, 0], w: 0.16, f: 0.1, l: 1.2 }], brass, METAL, { seg: 24, folds: 10, b: 0 }));
  const head = new THREE.Group();
  head.add(k.loft([{ p: [0, -0.12, 0], w: 0.12, l: 0.7 }, { p: [0, -0.06, 0], w: 0.18, l: 0.9 }, { p: [0, 0.06, 0], w: 0.185, l: 1.05 }, { p: [0, 0.14, 0], w: 0.12, l: 1.25 }], brass, METAL, { seg: 12 }));
  head.add(k.loft([{ p: [0, -0.02, 0], w: 0.192 }, { p: [0, 0.025, 0], w: 0.194, l: 1.2 }], iron, METAL, { seg: 12, a: 0.001, b: 0.001 }));
  for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) head.add(at(k.sph(0.016, '#fff0c0', METAL, 5), s * 0.165, 0.0, z));
  head.add(k.loft([{ p: [0, 0.01, 0.13], w: 0.085, l: 0.8 }, { p: [0, 0.01, 0.24], w: 0.062 }, { p: [0, 0.01, 0.38], w: 0.055, l: 1.05 }, { p: [0, 0.01, 0.4], w: 0.078, l: 1.15 }, { p: [0, 0.01, 0.46], w: 0.075, l: 1.1 }], iron, METAL, { seg: 10, b: -0.03 }), k.loft([{ p: [0, 0.01, 0.44], w: 0.045 }, { p: [0, 0.01, 0.465], w: 0.04 }], cy, { emissive: cy, ei: 1.5 }, { seg: 8 }));
  head.add(at(k.sph(0.05, cy, { emissive: cy, ei: 1.4 }, 8), 0, 0.165, 0), limb(k, [[-0.1, 0.1, 0], [-0.07, 0.2, 0], [0, 0.23, 0], [0.07, 0.2, 0], [0.1, 0.1, 0]], [0.014, 0.014], iron, { n: 8, m: METAL, seg: 5, side: [0, 0, 1] }));
  // serbatoio di vapore dietro
  head.add(k.loft([{ p: [0, -0.06, -0.19], w: 0.05, l: 0.8 }, { p: [0, 0.02, -0.2], w: 0.068 }, { p: [0, 0.11, -0.19], w: 0.045, l: 1.2 }], '#b0542a', METAL, { seg: 9 }));
  at(head, 0, 0.42, 0);
  body.add(head);
  return { root, body, head, mats: k.mats, height: 0.6, hover: 0, kind: 'torretta' };
}
