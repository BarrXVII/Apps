// Armi: ogni lama è un volume affilato (dorso, filo e sguscio con toni diversi), ogni asta è
// legno vero che si stringe e si allarga, con fasciature e ghiere. Sono costruite con la punta
// verso -y: in mano guardano avanti, e la testa di lance e bastoni è quella che colpisce.
import * as THREE from 'three';
import type { Skin, Weapon } from '../game/heroes';
import { at, group, shade, type Kit } from './models';
import { sheet, type V3 } from './forme-corpi';
import { BONE, IRON, LEATHER, METAL, WOOD, glowOf, mix, skull } from './umani';
import { limb, spike } from './mostri';

type MatOpt = Parameters<Kit['mat']>[1];
const STEEL = '#c2c9d6';
const EDGE = '#eef3fa';

/** Lama: sezione a losanga che si stringe verso la punta, con lo sguscio scuro e il filo chiaro. */
function lama(k: Kit, pts: readonly (readonly [number, number, number])[], thick: number, c: string, m: MatOpt, z = 0.05) {
  // pts: [y, scostamento x, mezza larghezza]
  const g = new THREE.Group();
  const n = pts.length - 1;
  g.add(k.loft(pts.map(([y, x, w], i) => ({ p: [x, y, z] as V3, w, d: thick * (1 - (i / n) * 0.5), l: 0.86 + (i / n) * 0.32 })), c, m, { seg: 4, spin: Math.PI / 4, a: 0.001, b: 0.03 }));
  return g;
}
/** sguscio: una riga scura (o accesa) al centro della lama, su tutti e due i lati */
function sguscio(k: Kit, pts: readonly (readonly [number, number])[], w: number, t: number, c: string, m: MatOpt, z = 0.05) {
  return k.loft(pts.map(([y, x], i) => ({ p: [x, y, z] as V3, w: w * (i === pts.length - 1 ? 0.3 : 1), d: t })), c, m, { seg: 4, a: 0.001, b: 0.001 });
}
/** impugnatura fasciata, da y0 (in alto) a y1 */
export function presa(k: Kit, y0: number, y1: number, r: number, c = LEATHER, z = 0) {
  const n = 7;
  return k.loft(Array.from({ length: n }, (_, i) => ({ p: [0, y0 + ((y1 - y0) * i) / (n - 1), z] as V3, w: r * (i % 2 ? 1.14 : 0.92), l: i % 2 ? 1.3 : 0.8 })), c, undefined, { seg: 6 });
}
/** ghiera o anello di metallo attorno a un'asta */
export function ghiera(k: Kit, y: number, h: number, r: number, c: string, m: MatOpt = METAL, z = 0) {
  return k.loft([{ p: [0, y + h / 2, z], w: r * 0.92, l: 0.85 }, { p: [0, y, z], w: r * 1.08, l: 1.2 }, { p: [0, y - h / 2, z], w: r * 0.92 }], c, m, { seg: 8, a: 0.001, b: 0.001 });
}
/** asta di legno un po' viva, con la presa di cuoio dove sta la mano */
export function asta(k: Kit, top: number, bottom: number, r: number, c = WOOD) {
  const L = top - bottom;
  return group(
    k.loft([{ p: [0, top, 0], w: r * 0.85, l: 0.8 }, { p: [0.006, top - L * 0.3, 0], w: r }, { p: [-0.005, top - L * 0.6, 0.003], w: r * 0.95, l: 1.05 }, { p: [0, bottom, 0], w: r * 1.12, l: 1.12 }], c, undefined, { seg: 7 }),
    presa(k, 0.08, -0.1, r * 1.22),
  );
}

export function weapon(k: Kit, w: Weapon, s: Skin): THREE.Object3D {
  const glow = glowOf(s, 0.8);
  const blade = s.glow ? mix(s.trim, '#ffffff', 0.2) : STEEL;
  const bm = { ...METAL, ...(s.glow ? { emissive: s.glow, ei: 0.35 } : {}) };
  const gm = { ...METAL, ...glow };
  const lit = s.glow ?? s.trim;
  const litM = { emissive: lit, ei: 1.3 };
  switch (w) {
    case 'nessuna':
      return new THREE.Group();
    case 'martello': {
      // mazza da forgia: manico fasciato, testa sfaccettata col muso piatto e la penna a cuneo
      const g = group(asta(k, 0.1, -0.52, 0.03), ghiera(k, -0.47, 0.05, 0.05, s.trim, gm));
      const X: V3 = [0, 1, 0];
      g.add(k.loft([
        { p: [-0.2, -0.58, 0], w: 0.088, d: 0.088, n: 5, l: 0.8 },
        { p: [-0.16, -0.58, 0], w: 0.108, d: 0.108, n: 5, l: 1.1 },
        { p: [-0.08, -0.58, 0], w: 0.108, d: 0.108, n: 5 },
        { p: [-0.05, -0.58, 0], w: 0.078, d: 0.082, n: 5, l: 0.78 },
        { p: [0.05, -0.58, 0], w: 0.078, d: 0.082, n: 5, l: 0.85 },
        { p: [0.09, -0.58, 0], w: 0.1, d: 0.1, n: 5, l: 1.05 },
        { p: [0.17, -0.58, 0], w: 0.05, d: 0.088, n: 4, l: 1.1 },
        { p: [0.25, -0.58, 0], w: 0.012, d: 0.07, n: 4, l: 1.35 },
      ], mix(IRON, '#a8b0c0', 0.25), METAL, { seg: 8, side: X, a: 0.002, b: 0.002 }));
      // fascia runica al centro e muso lucidato dai colpi
      g.add(k.loft([{ p: [-0.036, -0.58, 0], w: 0.094, d: 0.098, n: 5 }, { p: [0.036, -0.58, 0], w: 0.094, d: 0.098, n: 5 }], s.trim, gm, { seg: 8, side: X, a: 0.002, b: 0.002 }));
      g.add(k.loft([{ p: [-0.198, -0.58, 0], w: 0.07, d: 0.07, n: 5 }, { p: [-0.208, -0.58, 0], w: 0.066, d: 0.066, n: 5 }], '#d8dee8', METAL, { seg: 8, side: X, a: 0.001, b: 0.001 }));
      return g;
    }
    case 'serratura': {
      // Maglio di Ottone: la cassa di una serratura, con la toppa accesa sulle due facce, i chiavistelli che
      // sporgono ai lati (sono loro che battono) e l'arco del lucchetto in cima; manico a canna di chiave
      const OT = '#c08038', CH = '#e8b460', SC = '#5e3a1c', M = { metal: 0.5, rough: 0.42 }, L = { metal: 0.65, rough: 0.3 }, luce = s.glow ?? '#8fe8ff';
      const X: V3 = [0, 1, 0], y = -0.6;
      const g = group(asta(k, 0.1, -0.5, 0.03), k.loft([{ p: [0, -0.42, 0], w: 0.036 }, { p: [0, -0.5, 0], w: 0.052, l: 1.1 }], CH, L, { seg: 8, a: 0.002, b: 0.002 }));
      g.add(at(k.mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 10), CH, L), 0, 0.135, 0));
      // cassa bombata col bordo ribattuto
      g.add(k.loft([{ p: [0, y, -0.078], w: 0.128, d: 0.128, n: 4, l: 0.9 }, { p: [0, y, -0.06], w: 0.145, d: 0.145, n: 4 }, { p: [0, y, 0.06], w: 0.145, d: 0.145, n: 4 }, { p: [0, y, 0.078], w: 0.128, d: 0.128, n: 4, l: 1.12 }], OT, M, { seg: 12, a: 0.002, b: 0.002 }));
      g.add(k.loft([{ p: [0, y, -0.02], w: 0.154, d: 0.154, n: 4 }, { p: [0, y, 0.02], w: 0.154, d: 0.154, n: 4 }], SC, M, { seg: 12, a: 0.002, b: 0.002 }));
      for (const q of [-1, 1]) {
        // mascherina tonda, toppa di luce e quattro ribattini
        g.add(k.loft([{ p: [0, y, q * 0.072], w: 0.088 }, { p: [0, y, q * 0.09], w: 0.08, l: 1.15 }], CH, L, { seg: 14, a: 0.001, b: 0.001 }));
        g.add(k.loft([{ p: [0, y + 0.022, q * 0.084], w: 0.031 }, { p: [0, y + 0.022, q * 0.096], w: 0.028 }], luce, { emissive: luce, ei: 1.5 }, { seg: 9, a: 0.001, b: 0.001 }));
        g.add(k.loft([{ p: [0, y + 0.015, q * 0.09], w: 0.012, d: 0.005 }, { p: [0, y - 0.052, q * 0.09], w: 0.026, d: 0.005 }], luce, { emissive: luce, ei: 1.5 }, { seg: 4, a: 0.001, b: 0.001 }));
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(at(k.sph(0.013, CH, L, 5), sx * 0.097, y + sy * 0.097, q * 0.078));
        // chiavistelli: gola scura, corpo squadrato, muso smussato e lucido
        g.add(k.loft([{ p: [q * 0.13, y, 0], w: 0.074, d: 0.062, n: 4, l: 0.7 }, { p: [q * 0.165, y, 0], w: 0.066, d: 0.056, n: 4, l: 0.8 }], SC, M, { seg: 8, side: X, a: 0.001, b: 0.001 }));
        g.add(k.loft([{ p: [q * 0.16, y, 0], w: 0.09, d: 0.07, n: 5, l: 0.92 }, { p: [q * 0.235, y, 0], w: 0.094, d: 0.073, n: 5, l: 1.05 }, { p: [q * 0.26, y, 0], w: 0.08, d: 0.06, n: 5, l: 1.25 }], CH, L, { seg: 8, side: X, a: 0.002, b: 0.002 }));
      }
      // l'arco del lucchetto, oltre la testa
      g.add(limb(k, [[-0.082, y - 0.12, 0], [-0.088, y - 0.2, 0], [-0.05, y - 0.262, 0], [0, y - 0.282, 0], [0.05, y - 0.262, 0], [0.088, y - 0.2, 0], [0.082, y - 0.12, 0]], [0.024, 0.024, 0.023, 0.023, 0.023, 0.024, 0.024], '#cfc6b4', { n: 12, seg: 7, m: L }));
      for (const q of [-1, 1]) g.add(k.loft([{ p: [q * 0.083, y - 0.125, 0], w: 0.037 }, { p: [q * 0.084, y - 0.155, 0], w: 0.034, l: 1.15 }], CH, L, { seg: 8, a: 0.001, b: 0.001 }));
      return g;
    }
    case 'arco': {
      // arco ricurvo: i flettenti si assottigliano, si piegano avanti e tornano indietro fino alla corda
      const g = new THREE.Group();
      const cy = -0.06;
      for (const q of [1, -1]) {
        g.add(limb(k, [[0, cy, 0.075], [0, cy + q * 0.12, 0.1], [0, cy + q * 0.24, 0.05], [0, cy + q * 0.31, -0.045], [0, cy + q * 0.36, -0.03]], [0.026, 0.024, 0.02, 0.013, 0.009], mix(s.second, '#8a5a34', 0.45), { n: 7, seg: 6, flat: 0.7, l: [0.9, 1.15, 1.05, 1.2] }));
        g.add(k.loft([{ p: [0, cy + q * 0.1, 0.098], w: 0.028 }, { p: [0, cy + q * 0.14, 0.093], w: 0.027 }], s.trim, gm, { seg: 6, a: 0.001, b: 0.001 }));
        g.add(k.loft([{ p: [0, cy + q * 0.325, -0.042], w: 0.017 }, { p: [0, cy + q * 0.36, -0.03], w: 0.013 }, { p: [0, cy + q * 0.385, -0.015], w: 0.004 }], s.trim, gm, { seg: 5 }));
      }
      g.add(presa(k, cy + 0.065, cy - 0.065, 0.029, LEATHER, 0.078));
      g.add(at(k.box(0.009, 0.65, 0.009, '#efe6d0', glow), 0, cy, -0.044));
      return g;
    }
    case 'spada-scudo': {
      const g = lama(k, [[-0.16, 0, 0.034], [-0.22, 0, 0.042], [-0.45, 0, 0.038], [-0.66, 0, 0.033], [-0.76, 0, 0.012]], 0.014, blade, bm);
      g.add(sguscio(k, [[-0.2, 0], [-0.42, 0], [-0.6, 0]], 0.009, 0.0165, shade(blade, 0.55), bm));
      // guardia che si apre a coda di rondine, impugnatura e pomo
      for (const x of [-1, 1]) g.add(limb(k, [[0, -0.155, 0.05], [x * 0.06, -0.155, 0.05], [x * 0.11, -0.18, 0.05]], [0.021, 0.02, 0.026], s.trim, { m: gm, seg: 6, l: [1, 1, 1.2] }));
      g.add(presa(k, 0.0, -0.13, 0.021, LEATHER, 0.05), at(k.sph(0.034, s.trim, gm, 7), 0, 0.02, 0.05), at(k.sph(0.02, lit, litM, 6), 0, -0.155, 0.072));
      return g;
    }
    case 'pugnali':
      return dagger(k, s, blade, bm);
    case 'bastone-fiori': {
      // ramo nodoso che si biforca e tiene un fiore di tomba col cuore acceso
      const g = group(asta(k, 0.42, -0.42, 0.026), limb(k, [[0, -0.4, 0], [0.05, -0.5, 0.01], [0.035, -0.6, 0.0]], [0.028, 0.02, 0.007], WOOD, { n: 4, seg: 6 }), limb(k, [[0, -0.4, 0], [-0.055, -0.48, -0.01], [-0.06, -0.57, 0.01]], [0.026, 0.017, 0.006], WOOD, { n: 4, seg: 6 }));
      const c: V3 = [0, -0.56, 0];
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
        const a = ((i + ring * 0.5) / 6) * Math.PI * 2;
        const r = ring ? 0.075 : 0.125;
        const dy = ring ? -0.085 : -0.035;
        g.add(k.loft([{ p: [c[0], c[1], c[2]], w: 0.014, d: 0.008, l: 0.7 }, { p: [Math.sin(a) * r * 0.6, c[1] + dy * 0.5, Math.cos(a) * r * 0.6], w: 0.036, d: 0.009 }, { p: [Math.sin(a) * r, c[1] + dy, Math.cos(a) * r], w: 0.006, d: 0.005, l: 1.35 }], ring ? mix(s.trim, '#ffffff', 0.3) : s.trim, undefined, { seg: 6, side: [Math.cos(a), 0, -Math.sin(a)] }));
      }
      const hc = s.glow ?? '#ffe07a';
      g.add(at(k.sph(0.036, hc, { emissive: hc, ei: 1.2 }, 7), 0, c[1] - 0.035, 0));
      for (const [y, x] of [[-0.3, 1], [-0.22, -1]]) g.add(k.loft([{ p: [x * 0.02, y, 0], w: 0.004 }, { p: [x * 0.055, y - 0.025, 0.01], w: 0.022, d: 0.006 }, { p: [x * 0.09, y - 0.06, 0], w: 0.003 }], '#5a8a3a', undefined, { seg: 5, side: [0, 0, 1] }));
      return g;
    }
    case 'bastone-vento': {
      // bastone col vortice: una voluta di metallo che stringe una perla d'aria, e due piume legate
      const g = group(asta(k, 0.42, -0.4, 0.025), ghiera(k, -0.39, 0.05, 0.036, s.trim, gm));
      const pts = Array.from({ length: 13 }, (_, i): V3 => { const a = -0.4 + (i / 12) * 5.4; const r = 0.125 - (i / 12) * 0.045; return [Math.sin(a) * r, -0.55 + Math.cos(a) * r, 0]; });
      g.add(limb(k, pts, [0.026, 0.024, 0.02, 0.006], s.trim, { m: gm, seg: 6, side: [0, 0, 1], l: [0.8, 1.2] }), at(k.sph(0.052, lit, litM, 8), 0, -0.555, 0));
      for (const x of [-1, 1]) g.add(k.loft([{ p: [x * 0.03, -0.37, 0.01], w: 0.005 }, { p: [x * 0.06, -0.3, 0.02], w: 0.02, d: 0.006, l: 1.1 }, { p: [x * 0.07, -0.21, 0.02], w: 0.003 }], mix(s.trim, '#ffffff', 0.45), undefined, { seg: 5 }));
      return g;
    }
    case 'pugni':
      return group(k.loft([{ p: [0, -0.16, 0], w: 0.115, d: 0.115, n: 3.5, l: 0.8 }, { p: [0, -0.24, 0], w: 0.142, d: 0.142, n: 3.5 }, { p: [0, -0.36, 0], w: 0.15, d: 0.15, n: 3.5, l: 1.08 }, { p: [0, -0.45, 0], w: 0.12, d: 0.125, n: 3.5, l: 0.9 }], s.second, glow, { seg: 10 }), k.loft([{ p: [0, -0.2, 0], w: 0.138, d: 0.138, n: 3.5 }, { p: [0, -0.255, 0], w: 0.156, d: 0.156, n: 3.5, l: 1.2 }], s.trim, gm, { seg: 10, a: 0.001, b: 0.001 }));
    case 'lancia': {
      // lancia: foglia larga d'acciaio, alette alla base, nastro del colore dell'eroe
      const g = group(asta(k, 0.6, -0.46, 0.022), ghiera(k, -0.44, 0.06, 0.034, s.trim, gm));
      g.add(lama(k, [[-0.45, 0, 0.018], [-0.53, 0, 0.062], [-0.62, 0, 0.05], [-0.76, 0, 0.012]], 0.017, blade, bm, 0), sguscio(k, [[-0.47, 0], [-0.58, 0], [-0.7, 0]], 0.008, 0.0195, shade(blade, 0.55), bm, 0));
      for (const x of [-1, 1]) g.add(spike(k, [[x * 0.02, -0.44, 0], [x * 0.075, -0.45, 0], [x * 0.095, -0.5, 0]], 0.018, blade, { m: bm, flat: 0.6 }));
      g.add(k.geo(sheet((u, v) => [0.022 + (1 - v) * 0.12, -0.4 + u * 0.05 + Math.sin(v * 6) * 0.012 + (1 - v) * 0.07, 0.02 + Math.sin(v * 5) * 0.02], 1, 5, 0.006, mix(s.trim, '#b02a2a', s.glow ? 0 : 0.4)), glow));
      return g;
    }
    case 'chiave': {
      // chiave inglese gigante: bocca aperta davanti, ingranaggio d'ottone all'impugnatura
      const c = mix(IRON, '#b0b8c6', 0.3);
      const g = group(k.loft([{ p: [0, 0.06, 0], w: 0.026, d: 0.022, n: 4, l: 0.8 }, { p: [0, -0.2, 0], w: 0.034, d: 0.024, n: 4 }, { p: [0, -0.44, 0], w: 0.046, d: 0.03, n: 4, l: 1.1 }, { p: [0, -0.5, 0], w: 0.09, d: 0.036, n: 3.5, l: 1.1 }, { p: [0, -0.56, 0], w: 0.086, d: 0.036, n: 3.5, l: 1.05 }], c, METAL, { seg: 8 }));
      for (const x of [-1, 1]) g.add(limb(k, [[x * 0.06, -0.53, 0], [x * 0.095, -0.6, 0], [x * 0.055, -0.69, 0]], [0.042, 0.038, 0.02], c, { m: METAL, seg: 6, flat: 0.8, l: [1, 1.15, 1.35] }));
      g.add(k.loft([{ p: [0, -0.06, -0.026], w: 0.085, f: 0.13 }, { p: [0, -0.06, 0.026], w: 0.085, f: 0.13, l: 1.15 }], s.trim, gm, { seg: 24, folds: 8, a: 0, b: 0 }), at(k.cyl(0.03, 0.03, 0.065, shade(s.trim, 0.55), METAL, 8), 0, -0.06, 0, Math.PI / 2, 0, 0), presa(k, 0.08, -0.0, 0.03));
      return g;
    }
    case 'mazza-sacra': {
      // stella del mattino benedetta: globo sfaccettato con le lame a raggiera
      const g = group(asta(k, 0.1, -0.46, 0.027), ghiera(k, -0.43, 0.06, 0.042, s.trim, gm));
      const mc = mix(s.trim, '#ffffff', 0.1);
      g.add(k.loft([{ p: [0, -0.47, 0], w: 0.045, l: 0.8 }, { p: [0, -0.52, 0], w: 0.095 }, { p: [0, -0.58, 0], w: 0.1, l: 1.1 }, { p: [0, -0.65, 0], w: 0.055, l: 1.25 }], mc, gm, { seg: 9 }));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const c = Math.cos(a), q = Math.sin(a); const y = -0.55 + (i % 2 ? 0.02 : -0.02); g.add(spike(k, [[c * 0.085, y, q * 0.085], [c * 0.125, y, q * 0.125], [c * 0.175, y, q * 0.175]], 0.024, STEEL, { m: METAL })); }
      g.add(spike(k, [[0, -0.63, 0], [0, -0.68, 0], [0, -0.74, 0]], 0.024, STEEL, { m: METAL }));
      return g;
    }
    case 'falce': {
      // falce da mietitore: lama a mezzaluna larga alla radice, filo chiaro, vertebre legate all'asta
      const g = group(asta(k, 0.5, -0.5, 0.024, '#4a3c3a'));
      const N = 9;
      const arc = (u: number, r: number): V3 => { const a = 0.15 + u * 1.75; return [Math.sin(a) * r - 0.02, -0.72 + 0.26 * 1 - Math.cos(a) * 0 - Math.sin(a * 0.5) * 0.02 + (1 - Math.cos(a)) * r * 0.62 - 0.03, 0]; };
      g.add(k.geo(sheet((u, v) => { const wd = 0.105 * Math.pow(1 - u, 0.7) + 0.004; const p = arc(u, 0.34); return [p[0], p[1] - wd * (1 - v) + 0.02, 0.008]; }, N, 2, 0.016, blade, (_u, v) => (v < 0.3 ? 1.35 : 0.85)), bm));
      g.add(k.loft(Array.from({ length: N + 1 }, (_, i) => { const p = arc(i / N, 0.34); return { p: [p[0], p[1] + 0.022, 0] as V3, w: 0.017 * (1 - (i / N) * 0.75) }; }), shade(blade, 0.55), bm, { seg: 5, side: [0, 0, 1] }));
      g.add(ghiera(k, -0.47, 0.07, 0.038, s.trim, gm), at(k.sph(0.024, lit, litM, 6), 0, -0.47, 0.036), spike(k, [[0, -0.5, 0], [0, -0.55, 0], [0, -0.62, 0]], 0.022, blade, { m: bm }));
      return g;
    }
    case 'bastone-ghiaccio': {
      // bastone di brina: artigli di ghiaccio che stringono un cristallo grande
      const im = { emissive: s.glow ?? '#5ab4ff', ei: 0.7, rough: 0.25 };
      const g = group(asta(k, 0.42, -0.42, 0.026, '#9ab4c8'));
      g.add(k.loft([{ p: [0, -0.42, 0], w: 0.02 }, { p: [0, -0.54, 0], w: 0.075, l: 1.1 }, { p: [0, -0.72, 0], w: 0.004, l: 1.4 }], mix(s.trim, '#ffffff', 0.25), im, { seg: 5 }));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; const c = Math.cos(a), q = Math.sin(a); g.add(spike(k, [[c * 0.02, -0.38, q * 0.02], [c * 0.105, -0.46, q * 0.105], [c * 0.085, -0.6, q * 0.085]], 0.026, s.trim, { m: im, seg: 5 })); }
      g.add(ghiera(k, -0.36, 0.04, 0.036, s.trim, gm));
      return g;
    }
    case 'katana': {
      // lama lunga appena curva con la linea di tempra, tsuba tonda e impugnatura intrecciata
      const L: [number, number, number][] = [[-0.15, 0, 0.022], [-0.35, 0.006, 0.023], [-0.55, 0.018, 0.021], [-0.72, 0.036, 0.018], [-0.8, 0.052, 0.006]];
      const g = lama(k, L, 0.011, blade, bm);
      g.add(k.loft(L.map(([y, x, w]) => ({ p: [x - w * 0.62, y - 0.004, 0.05] as V3, w: w * 0.42, d: 0.0075 })), s.glow ?? EDGE, s.glow ? { emissive: s.glow, ei: 1.2 } : METAL, { seg: 4 }));
      g.add(k.loft([{ p: [0, -0.135, 0.05], w: 0.058, d: 0.05 }, { p: [0, -0.155, 0.05], w: 0.06, d: 0.052, l: 1.2 }], s.trim, gm, { seg: 10, a: 0.001, b: 0.001 }), presa(k, 0.05, -0.13, 0.021, mix(s.second, '#2a2a34', 0.5), 0.05), ghiera(k, 0.055, 0.025, 0.023, s.trim, gm, 0.05));
      return g;
    }
    case 'padella': {
      // mannaia della cuoca: lama larga col filo consumato, il foro e il manico coi rivetti
      const g = group(presa(k, 0.04, -0.2, 0.024, WOOD, 0.04));
      const N = 6;
      g.add(k.geo(sheet((u, v) => [-0.035 + v * 0.235 + (v === 1 ? Math.sin(u * Math.PI) * 0.018 : 0), -0.24 - u * 0.3, 0.05], N, 3, 0.02, blade, (_u, v) => (v > 0.9 ? 1.4 : 0.72 + v * 0.3)), bm));
      g.add(k.loft([{ p: [-0.03, -0.2, 0.04], w: 0.024 }, { p: [-0.028, -0.54, 0.04], w: 0.019 }], shade(blade, 0.6), bm, { seg: 5 }));
      for (const [y, z] of [[-0.02, 0.062], [-0.1, 0.062]]) g.add(at(k.sph(0.009, '#d8c890', METAL, 5), 0, y, z));
      // foro per appenderla e la macchia di sugo
      for (const z of [0.0525, 0.0265]) g.add(at(k.cyl(0.016, 0.016, 0.004, '#2a2428', {}, 8), 0.145, -0.29, z, Math.PI / 2, 0, 0));
      g.add(k.loft([{ p: [0.17, -0.44, 0.041], w: 0.036, d: 0.0135 }, { p: [0.19, -0.52, 0.041], w: 0.022, d: 0.0135 }], '#a8242a', undefined, { seg: 6 }));
      return g;
    }
    case 'scettro-ossa': {
      // colonna di vertebre con un teschio cornuto dagli occhi accesi
      const n = 13;
      const g = group(k.loft(Array.from({ length: n }, (_, i) => ({ p: [0, 0.4 - i * 0.068, 0] as V3, w: i % 2 ? 0.034 : 0.018, l: i % 2 ? 1.1 : 0.78 })), BONE, undefined, { seg: 7 }), presa(k, 0.07, -0.08, 0.036));
      const sk = skull(k, 0.092, s.glow ?? s.trim);
      // il teschio guarda in fuori e in su: si vede anche dall'alto
      g.add(at(sk, 0, -0.52, 0.01, -1.05, 0, 0));
      for (const x of [-1, 1]) g.add(spike(k, [[x * 0.065, -0.54, -0.035], [x * 0.15, -0.55, -0.055], [x * 0.17, -0.66, -0.03]], 0.026, '#3a3238', { tip: s.trim }));
      return g;
    }
    case 'globo': {
      // globo astrale: cuore denso dentro il vetro, due orbite sottili con un satellite
      const c = lit;
      const g = group(at(k.sph(0.115, c, { emissive: c, ei: 0.8, opacity: 0.55 }, 10), 0, -0.27, 0.1), at(k.mesh(new THREE.IcosahedronGeometry(0.066, 0), mix(c, '#ffffff', 0.45), { emissive: c, ei: 1.6 }), 0, -0.27, 0.1));
      const r1 = k.mesh(new THREE.TorusGeometry(0.17, 0.011, 4, 20), s.trim, { ...METAL, emissive: c, ei: 0.5 });
      const r2 = k.mesh(new THREE.TorusGeometry(0.155, 0.009, 4, 20), mix(s.trim, '#ffffff', 0.4), { ...METAL, emissive: c, ei: 0.5 });
      g.add(at(r1, 0, -0.27, 0.1, 1.1, 0.3, 0), at(r2, 0, -0.27, 0.1, -0.5, 1.2, 0), at(k.sph(0.024, '#ffffff', litM, 6), 0.165, -0.24, 0.12));
      return g;
    }
    case 'artigli': {
      const g = new THREE.Group();
      g.add(k.loft([{ p: [-0.062, -0.1, 0.052], w: 0.022 }, { p: [0.062, -0.1, 0.052], w: 0.022 }], s.trim, METAL, { seg: 6, side: [0, 1, 0] }));
      for (const x of [-1, 0, 1]) g.add(spike(k, [[x * 0.04, -0.09, 0.055], [x * 0.052, -0.2, 0.085], [x * 0.05, -0.34 - (x ? 0 : 0.03), 0.045]], 0.021, s.glow ? mix(s.trim, '#ffffff', 0.4) : BONE, { m: glow, seg: 5, flat: 0.8 }));
      return g;
    }
    case 'tridente': {
      // tridente degli abissi: tre rebbi curvi con l'ardiglione, corallo e una perla che brilla
      const g = group(asta(k, 0.6, -0.4, 0.022, mix(s.second, '#5a7a8a', 0.4)));
      for (const y of [0.4, 0.22, -0.26]) g.add(ghiera(k, y, 0.04, 0.03, s.trim, gm));
      g.add(k.loft([{ p: [0, -0.37, 0], w: 0.026 }, { p: [0, -0.43, 0], w: 0.05, d: 0.04 }, { p: [0, -0.48, 0], w: 0.03 }], s.trim, gm, { seg: 8 }));
      g.add(spike(k, [[0, -0.46, 0], [0, -0.6, 0], [0, -0.78, 0]], 0.027, blade, { m: bm, flat: 0.7 }));
      for (const x of [-1, 1]) {
        g.add(limb(k, [[0, -0.44, 0], [x * 0.085, -0.45, 0], [x * 0.125, -0.54, 0], [x * 0.11, -0.7, 0]], [0.026, 0.023, 0.021, 0.004], blade, { n: 6, m: bm, seg: 6, flat: 0.75, side: [0, 0, 1], l: [0.8, 1, 1.2, 1.35] }));
        g.add(spike(k, [[x * 0.118, -0.64, 0], [x * 0.15, -0.61, 0], [x * 0.165, -0.57, 0]], 0.013, blade, { m: bm, seg: 4 }));
      }
      g.add(at(k.sph(0.036, lit, litM, 8), 0, -0.43, 0.036), at(k.sph(0.036, lit, litM, 8), 0, -0.43, -0.036));
      return g;
    }
    case 'ascia': {
      // ascia da boscaiolo: manico a esse, lama a mezzaluna col filo largo e lo sperone dietro
      const g = group(limb(k, [[0, 0.12, 0], [0.012, -0.05, 0], [-0.012, -0.32, 0], [0.0, -0.66, 0]], [0.03, 0.026, 0.027, 0.032], WOOD, { n: 6, seg: 7, l: [0.8, 1, 1.1, 1.15] }), presa(k, 0.09, -0.09, 0.033));
      const N = 6;
      g.add(k.geo(sheet((u, v) => { const a = (u - 0.5) * 2; const hh = 0.06 + v * v * 0.15; return [0.02 + v * (0.2 + (1 - a * a) * 0.045), -0.58 - a * hh - v * 0.01, 0.022 * (1 - v)]; }, N, 4, 0.001, blade, (_u, v) => (v > 0.85 ? 1.4 : 0.8 + v * 0.15)), bm));
      g.add(k.geo(sheet((u, v) => { const a = (0.5 - u) * 2; const hh = 0.06 + v * v * 0.15; return [0.02 + v * (0.2 + (1 - a * a) * 0.045), -0.58 - a * hh - v * 0.01, -0.022 * (1 - v)]; }, N, 4, 0.001, blade, (_u, v) => (v > 0.85 ? 1.4 : 0.8 + v * 0.15)), bm));
      g.add(k.loft([{ p: [-0.045, -0.58, 0], w: 0.05, d: 0.034, n: 4, l: 0.8 }, { p: [0.04, -0.58, 0], w: 0.06, d: 0.032, n: 4 }], mix(IRON, '#a8b0c0', 0.2), METAL, { seg: 8, side: [0, 1, 0], b: 0.001 }), spike(k, [[-0.04, -0.58, 0], [-0.1, -0.585, 0], [-0.16, -0.61, 0]], 0.036, IRON, { m: METAL }), ghiera(k, -0.49, 0.04, 0.04, s.trim, gm));
      return g;
    }
    case 'liuto': {
      // liuto: cassa a mandorla di legno a doghe, rosa intagliata, manico col cavigliere piegato
      const wood = mix(s.second, '#a8642e', 0.6);
      const g = new THREE.Group();
      g.add(k.loft([{ p: [0, -0.2, -0.0], w: 0.035, d: 0.022, l: 0.85 }, { p: [0, -0.28, -0.01], w: 0.1, d: 0.06 }, { p: [0, -0.4, -0.015], w: 0.158, d: 0.088, l: 1.05 }, { p: [0, -0.5, -0.012], w: 0.15, d: 0.08, l: 0.95 }, { p: [0, -0.58, -0.004], w: 0.07, d: 0.04, l: 0.8 }], wood, { rough: 0.45 }, { seg: 10 }));
      // tavola armonica chiara davanti
      g.add(k.geo(sheet((u, v) => { const y = -0.575 + v * 0.36; const w = 0.15 * Math.pow(Math.sin(Math.min(1, (0.03 + v * 0.93)) * Math.PI), 0.62) * (v > 0.5 ? 1.12 - v * 0.42 : 0.96); return [(u - 0.5) * 2 * w, y, 0.07 - Math.abs(u - 0.5) * 0.02]; }, 4, 7, 0.05, '#dcae6c', (_u, v) => 0.85 + v * 0.25), { rough: 0.5 }));
      g.add(at(k.cyl(0.042, 0.042, 0.006, '#2a1410', {}, 12), 0, -0.38, 0.074, Math.PI / 2, 0, 0), at(k.mesh(new THREE.TorusGeometry(0.044, 0.007, 4, 14), s.trim, gm), 0, -0.38, 0.076), at(k.box(0.11, 0.022, 0.016, s.trim, gm), 0, -0.505, 0.076));
      g.add(k.loft([{ p: [0, -0.24, 0.045], w: 0.027, d: 0.02, n: 4 }, { p: [0, 0.14, 0.03], w: 0.024, d: 0.018, n: 4, l: 1.1 }], WOOD, undefined, { seg: 6 }), k.loft([{ p: [0, 0.13, 0.03], w: 0.028, d: 0.018, n: 4 }, { p: [0, 0.24, -0.05], w: 0.034, d: 0.016, n: 4, l: 1.15 }], shade(wood, 0.8), undefined, { seg: 6 }));
      for (let i = 0; i < 4; i++) g.add(at(k.box(0.0035, 0.62, 0.0035, '#fff6dc'), -0.014 + i * 0.0095, -0.19, 0.082, 0.03, 0, 0));
      for (let i = 0; i < 3; i++) for (const x of [-1, 1]) g.add(at(k.sph(0.012, BONE, {}, 5), x * 0.046, 0.15 + i * 0.032, 0.012 - i * 0.024));
      return g;
    }
    case 'balestra': {
      // balestra: fusto sagomato, archi d'acciaio piegati, corda, quadrello pronto e staffa
      const g = group(k.loft([{ p: [0, 0.14, -0.02], w: 0.026, d: 0.05, n: 3.5, l: 0.8 }, { p: [0, 0.03, 0.01], w: 0.028, d: 0.04, n: 3.5 }, { p: [0, -0.16, 0.03], w: 0.03, d: 0.034, n: 3.5, l: 1.05 }, { p: [0, -0.5, 0.04], w: 0.026, d: 0.03, n: 3.5, l: 1.15 }], mix(WOOD, '#a06a3a', 0.35), undefined, { seg: 8 }));
      for (const x of [-1, 1]) g.add(limb(k, [[0, -0.47, 0.06], [x * 0.12, -0.46, 0.06], [x * 0.22, -0.39, 0.06], [x * 0.25, -0.33, 0.06]], [0.024, 0.021, 0.015, 0.009], s.trim, { n: 5, m: gm, seg: 5, side: [0, 0, 1], l: [0.85, 1.05, 1.25] }));
      for (const x of [-1, 1]) { const a = new THREE.Vector3(x * 0.245, -0.34, 0.06), b = new THREE.Vector3(0, -0.24, 0.074); const m = k.box(0.007, 0.007, a.distanceTo(b), '#efe6d0'); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize()); g.add(m); }
      g.add(at(k.box(0.012, 0.3, 0.012, '#c8a070'), 0, -0.4, 0.082), spike(k, [[0, -0.54, 0.082], [0, -0.59, 0.082], [0, -0.64, 0.082]], 0.022, s.glow ?? STEEL, { m: gm }));
      g.add(at(k.mesh(new THREE.TorusGeometry(0.036, 0.008, 4, 10), IRON, METAL), 0, -0.545, 0.04, 0, Math.PI / 2, 0), ghiera(k, -0.46, 0.05, 0.042, IRON, METAL, 0.045), limb(k, [[0, -0.02, -0.02], [0, -0.05, -0.06], [0, -0.1, -0.05]], [0.01, 0.01, 0.008], IRON, { m: METAL, seg: 5 }));
      return g;
    }
    case 'ventaglio': {
      // ventaglio da guerra: seta a pieghe dipinta, stecche d'acciaio e punte affilate
      const c = lit;
      const g = new THREE.Group();
      const n = 14;
      const P = (u: number, r: number): V3 => { const a = Math.PI * 1.2 + u * Math.PI * 0.6; return [Math.cos(a) * r, -0.13 + Math.sin(a) * r, 0.02 + (Math.round(u * n) % 2 ? 0.014 : -0.004)]; };
      g.add(k.geo(sheet((u, v) => P(u, 0.12 + v * 0.27), n, 4, 0.006, s.main === '#3a2a1e' ? '#8a2438' : s.main, (u, v) => (v > 0.6 && v < 0.9 ? c : (Math.round(u * n) % 2 ? 1.25 : 0.75) * (0.8 + v * 0.35))), glowOf(s, 0.25)));
      for (let i = 0; i <= 6; i++) { const u = i / 6; const a = P(u, 0.03), b = P(u, 0.4), t = P(u, 0.455); const f = Math.round(u * n) % 2 ? 0.006 : 0.012; g.add(k.loft([{ p: [a[0], a[1], 0.022 + f], w: 0.007 }, { p: [b[0], b[1], 0.022 + f], w: 0.01, l: 1.15 }, { p: [t[0], t[1], 0.022 + f], w: 0.002, l: 1.35 }], STEEL, METAL, { seg: 4, side: [0, 0, 1] })); }
      g.add(at(k.sph(0.026, s.trim, gm, 7), 0, -0.13, 0.03));
      return g;
    }
  }
}

function dagger(k: Kit, s: Skin, blade: string, bm: MatOpt) {
  const gm = { ...METAL, ...glowOf(s, 0.8) };
  const g = lama(k, [[-0.12, 0, 0.026], [-0.18, 0.004, 0.032], [-0.32, 0.014, 0.025], [-0.44, 0.034, 0.006]], 0.013, blade, bm);
  g.add(sguscio(k, [[-0.14, 0.002], [-0.26, 0.008], [-0.36, 0.018]], 0.007, 0.0155, shade(blade, 0.55), bm));
  for (const x of [-1, 1]) g.add(limb(k, [[0, -0.115, 0.05], [x * 0.045, -0.12, 0.05], [x * 0.065, -0.15, 0.05]], [0.017, 0.015, 0.008], s.trim, { m: gm, seg: 5 }));
  g.add(presa(k, 0.02, -0.1, 0.018, LEATHER, 0.05), at(k.sph(0.022, s.trim, gm, 6), 0, 0.03, 0.05));
  return g;
}

export function offhand(k: Kit, w: Weapon, s: Skin): THREE.Object3D | null {
  if (w === 'spada-scudo') {
    // scudo a mandorla bombato: legno a fasce, bordo di metallo, croce in rilievo e teschio come umbone
    const g = new THREE.Group();
    const half = (v: number) => (v > 0.55 ? 0.2 - Math.pow((v - 0.55) / 0.45, 3) * 0.02 : 0.2 * Math.pow(Math.max(0, v / 0.55), 0.62));
    const f = (l: number, m: number) => (u: number, v: number): V3 => { const a = (u - 0.5) * 2; const wd = half(v) * m + 0.002; return [a * wd, -0.33 + v * 0.6 - (1 - m) * 0.3 * 0 + (v > 0.95 ? (1 - a * a) * 0.03 : 0), 0.05 - a * a * 0.05 - Math.pow((v - 0.6) * 1.2, 2) * 0.05 + l]; };
    g.add(k.geo(sheet(f(0, 1), 6, 8, 0.03, s.second, (u, v) => (Math.floor(u * 6) % 2 ? 0.92 : 1.12) * (0.75 + v * 0.35))));
    // bordo: un tondino che gira tutto attorno
    const F = f(-0.008, 1.02);
    const rim: V3[] = [];
    for (let i = 0; i <= 8; i++) rim.push(F(1, i / 8));
    for (let i = 1; i < 4; i++) rim.push(F(1 - i / 4, 1));
    for (let i = 8; i >= 0; i--) rim.push(F(0, i / 8));
    g.add(k.loft(rim.map((p) => ({ p, w: 0.019 })), s.trim, METAL, { seg: 5, side: [0, 0, 1] }));
    g.add(k.loft([0.08, 0.35, 0.65, 0.97].map((v) => { const p = f(0.006, 1)(0.5, v); return { p, w: 0.026, d: 0.014 }; }), s.trim, METAL, { seg: 6 }), k.loft([0.06, 0.3, 0.5, 0.7, 0.94].map((u) => ({ p: f(0.006, 1)(u, 0.72), w: 0.024, d: 0.014 })), s.trim, METAL, { seg: 6, side: [0, 1, 0] }));
    g.add(at(skull(k, 0.064, s.glow), 0, 0.115, 0.075));
    return at(g, 0, -0.3, 0.13);
  }
  if (w === 'pugnali') return dagger(k, s, s.glow ? mix(s.trim, '#ffffff', 0.2) : STEEL, { ...METAL, ...(s.glow ? { emissive: s.glow, ei: 0.35 } : {}) });
  if (w === 'pugni') return weapon(k, 'pugni', s);
  if (w === 'artigli') return weapon(k, 'artigli', s);
  if (w === 'ventaglio') return at(weapon(k, 'ventaglio', s), 0, -0.05, 0);
  return null;
}
