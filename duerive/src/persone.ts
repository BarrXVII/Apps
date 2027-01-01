// La ciurma e le truppe, modellate in creta. Ognuno ha scheletro, corporatura e viso suoi.
import * as THREE from 'three';
import { INCHIOSTRO, box, caps, cil, doppia, giro, lama, pelle, sasso, sfera, toro, tubo, type Costruttore, type Fig, type Osso } from './figure';
import type { Creta, V } from './scultura';

const FERRO = '#c3ccde', FERRO_S = '#8792ad', LEGNO = '#a5683a', LEGNO_S = '#6d4028', CUOIO = '#8a5130', CUOIO_S = '#54332a', CORDA = '#d9b77a', ORO = '#ffc23c';
const P1 = '#ffc79d', P2 = '#e8a577', P3 = '#b0734c', P4 = '#ffe0c8';

/** corporatura: altezze e spessori. Tutto il resto si appoggia qui */
interface Corpo {
  anca: number; gin: number; hx: number; vita: number; tor: number; sp: number; sx: number; collo: number; testa: V;
  br: number; av: number; largo?: number; /** gambe divaricate */ passo?: number;
  rAnca: V; rVita: [number, number]; rTor: V; coscia: number; polp: number; cav: number; spalla: number; rBr: number; rAv: number; rCollo: number; mano: number; piede: number;
  seno?: number; pancia?: [number, number, number]; sedere?: number;
}
interface Punti extends Corpo { S: V; G: V; P: V; A: V; K: V; C: V; M: V }
export const s2 = (v: V, dx = 0, dy = 0, dz = 0): V => [v[0] + dx, v[1] + dy, v[2] + dz];
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function ossa(f: Fig, c: Corpo): Punti {
  const ap = c.largo ?? 0.22, S: V = [c.sx, c.sp, 0], G: V = [c.sx + Math.sin(ap) * c.br, c.sp - Math.cos(ap) * c.br, -0.01], P: V = [G[0] + Math.sin(ap * 0.55) * c.av, G[1] - Math.cos(ap * 0.55) * c.av, 0.03];
  const A: V = [c.hx, c.anca - 0.04, 0], K: V = [c.hx + (c.passo ?? 0.02), c.gin, 0.015], C: V = [c.hx + (c.passo ?? 0.02) * 1.5, 0.1, -0.01], M: V = s2(P, -0.02, -0.1 * c.mano, 0.02);
  f.osso('anca', 0, c.anca, 0).osso('busto', 0, c.anca + 0.06, 0, 'anca').osso('testa', 0, c.collo, c.testa[2] * 0.5, 'busto');
  for (const l of [1, -1]) { const n = l > 0 ? 'S' : 'D', o = (x: string) => (x + n) as Osso; f.osso(o('braccio'), S[0] * l, S[1], S[2], 'busto').osso(o('mano'), G[0] * l, G[1], G[2], o('braccio')).osso(o('polso'), P[0] * l, P[1], P[2], o('mano')).osso(o('gamba'), A[0] * l, A[1], A[2], 'anca').osso((o('gamba') + '2') as Osso, K[0] * l, K[1], K[2], o('gamba')).osso(o('piede'), C[0] * l, C[1], C[2], (o('gamba') + '2') as Osso); }
  f.osso('extra', 0, c.sp - 0.02, -c.rTor[2] * 0.9, 'busto').osso('extra2', 0, c.anca - 0.02, 0, 'anca');
  return { ...c, S, G, P, A, K, C, M };
}
/** bacino, vita, torace, spalle: g = quanto sta sopra la pelle (stoffa, corazza) */
export function busto(k: Creta, p: Punti, g = 0) {
  k.uovo('anca', [0, p.anca, 0], [p.rAnca[0] + g, p.rAnca[1] + g, p.rAnca[2] + g]);
  if (p.sedere) k.uovo('anca', [p.hx * 0.8, p.anca - 0.02, -p.rAnca[2] * 0.55], [p.sedere + g, p.sedere * 1.05 + g, p.sedere + g], { due: true });
  k.uovo('busto', [0, p.vita, 0], [p.rVita[0] + g, 0.16, p.rVita[1] + g], { k: 0.12 });
  k.uovo('busto', [0, p.tor, 0], [p.rTor[0] + g, p.rTor[1] + g, p.rTor[2] + g], { k: 0.12 });
  if (p.pancia) k.uovo('busto', [0, p.pancia[0], p.pancia[1]], [p.pancia[2] + g, p.pancia[2] * 0.95 + g, p.pancia[2] * 0.9 + g], { k: 0.14 });
  if (p.seno) k.uovo('busto', [p.rTor[0] * 0.45, p.tor + 0.0, p.rTor[2] * 0.62], [p.seno + g, p.seno * 0.95 + g, p.seno + g], { due: true, k: 0.05 });
  else k.uovo('busto', [p.rTor[0] * 0.46, p.tor + p.rTor[1] * 0.28, p.rTor[2] * 0.6], [p.rTor[0] * 0.48 + g, p.rTor[1] * 0.4 + g, p.rTor[2] * 0.45 + g], { due: true, k: 0.05 });
  // trapezi e clavicole: è qui che il collo diventa spalla
  k.cono('busto', [0.02, p.collo - 0.02, -0.03], s2(p.S, -0.04, 0.0, -0.01), p.rCollo * 0.8 + g, p.spalla * 0.72 + g, { due: true, k: 0.1 });
  return k;
}
export function braccia(k: Creta, p: Punti, g = 0, fino = 2, t: { c?: string } = {}) {
  k.uovo('braccioS', s2(p.S, 0.01, -0.02), [p.spalla + g, p.spalla * 1.15 + g, p.spalla + g], { due: true, k: 0.08, ...t });
  const m = mix(p.S, p.G, 0.48); k.cono('braccioS', p.S, m, p.spalla * 0.8 + g, p.rBr + g, { due: true, k: 0.06, ...t });
  if (fino > 0.5) k.cono('braccioS', s2(m, 0, 0, 0.012), p.G, p.rBr * 1.04 + g, p.rBr * 0.76 + g, { due: true, k: 0.05, ...t });
  if (fino > 1) { const a = mix(p.G, p.P, 0.32); k.cono('manoS', p.G, a, p.rBr * 0.76 + g, p.rAv + g, { due: true, k: 0.05, ...t }).cono('manoS', a, p.P, p.rAv + g, p.rAv * 0.68 + g, { due: true, k: 0.05, ...t }); }
  if (fino === 1) orlo(k, 'braccioS', p.S, p.G, 0.97, p.rBr * 0.8 + g, t.c);
  return k;
}
/** cordone di stoffa che chiude una manica o un calzone: il bordo resta pulito */
function orlo(k: Creta, o: Osso, a: V, b: V, u: number, r: number, c?: string) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new THREE.Vector3(0, 0, 1).cross(d).normalize(), h = d.clone().cross(e), m = mix(a, b, u);
  k.filo(o, Array.from({ length: 9 }, (_, i) => { const t = i * 0.7854, x = Math.cos(t) * r, y = Math.sin(t) * r; return [m[0] + e.x * x + h.x * y, m[1] + e.y * x + h.y * y, m[2] + e.z * x + h.z * y] as V; }), [0.021], { due: true, k: 0.012, c });
}
/** mano chiusa a pugno morbido attorno a qualcosa che corre lungo z */
export function mani(f: Fig, p: Punti, c: string, m: 'liscio' | 'pelle' | 'cuoio' | 'metallo' = 'pelle', due = true) {
  const q = p.mano, k = f.creta(0.026, { c, m, k: 0.025, morbido: 0.05 }), [x, y, z] = p.P;
  k.cono('manoS', s2(p.P, 0, 0.09), p.P, p.rAv * 0.6, p.rAv * 0.62, { due }).uovo('polsoS', [x + 0.012 * q, y - 0.075 * q, z + 0.012], [0.043 * q, 0.075 * q, 0.068 * q], { due, k: 0.05 });
  for (let i = 0; i < 4; i++) { const zz = z + (0.066 - i * 0.036) * q, r = (0.0245 - Math.abs(i - 1.2) * 0.0018) * q; k.filo('polsoS', [[x + 0.018 * q, y - 0.12 * q, zz], [x - 0.018 * q, y - 0.163 * q, zz], [x - 0.066 * q, y - 0.15 * q, zz + 0.004], [x - 0.072 * q, y - 0.105 * q, zz + 0.006]], [r, r * 0.86], { due, k: 0.014 }); }
  k.filo('polsoS', [[x - 0.01 * q, y - 0.045 * q, z + 0.055 * q], [x - 0.045 * q, y - 0.075 * q, z + 0.095 * q], [x - 0.07 * q, y - 0.11 * q, z + 0.078 * q]], [0.031 * q, 0.022 * q], { due, k: 0.02 });
  return k.fine();
}
export function gambe(k: Creta, p: Punti, g = 0, fino = 2) {
  const m = mix(p.A, p.K, 0.45); k.cono('gambaS', p.A, m, p.coscia * 1.08 + g, p.coscia * 0.9 + g, { due: true, k: 0.08 }).cono('gambaS', m, p.K, p.coscia * 0.9 + g, p.polp * 0.86 + g, { due: true, k: 0.06 });
  if (fino > 1) { const a = s2(mix(p.K, p.C, 0.3), 0, 0, -0.022); k.uovo('gambaS2', s2(p.K, 0, 0.005, 0.028), [p.polp * 0.72 + g, p.polp * 0.82 + g, p.polp * 0.72 + g], { due: true }).cono('gambaS2', p.K, a, p.polp * 0.82 + g, p.polp + g, { due: true }).cono('gambaS2', a, p.C, p.polp + g, p.cav + g, { due: true }); }
  return k;
}
/** stivale: gambale, collo del piede, punta tonda, tacco e suola */
function stivali(f: Fig, p: Punti, c: string, o: { alto?: number; m?: 'cuoio' | 'metallo'; g?: number; risvolto?: string; suola?: string; solo?: 'S' } = {}) {
  const g = o.g ?? 0.022, L = p.piede, due = !o.solo, k = f.creta(0.036, { c, m: o.m ?? 'cuoio', k: 0.05 }), [x, , z] = p.C, top = mix(p.C, p.K, o.alto ?? 0.6);
  k.cono('gambaS2', s2(top, 0, 0, -0.012), p.C, p.polp * 1.0 + g, p.cav + g * 1.2, { due }).uovo('piedeS', [x, 0.07, z - 0.02], [0.075 * L, 0.075, 0.085 * L], { due });
  k.cono('piedeS', [x, 0.1, z + 0.02], [x + 0.012, 0.066, z + 0.13 * L], 0.074 * L, 0.066 * L, { due }).uovo('piedeS', [x + 0.012, 0.058, z + 0.17 * L], [0.08 * L, 0.058, 0.088 * L], { due }).uovo('piedeS', [x, -0.06, z], [0.4, 0.062, 0.6], { via: true, due, k: 0.01 });
  if (o.risvolto) k.uovo('gambaS2', top, [p.polp * 1.32 + g, 0.045, p.polp * 1.32 + g], { due, c: o.risvolto, k: 0.02 });
  k.fine(); const sp = !o.solo;
  f.p('piedeS', lama(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283, u = Math.sin(a); return [Math.cos(a) * (0.082 - 0.012 * (u < 0 ? 1 : 0) - 0.014 * Math.max(0, -u)) * L, (u * 0.2 + 0.07) * L]; }), 0.03, 0.008), o.suola ?? '#3a2530', { x: x + 0.006, y: 0.018, z, rx: 1.571, specchio: sp, mat: 'cuoio' }).p('piedeS', box(0.11 * L, 0.035, 0.08 * L, 0.012), o.suola ?? '#3a2530', { x, y: 0.018, z: z - 0.055 * L, specchio: sp, mat: 'cuoio' });
}

interface Viso {
  donna?: boolean;
  w: number; h: number; d: number; c: string; iride: string; ciglia: string;
  mascella: number; mento: number; /** sporge */ ment2?: number; zigomi?: number; naso: { l: number; w: number; giu: number; gobba?: number }; labbra?: string; spesse?: number; sorriso?: number;
  occhi: { x: number; y?: number; r: number; tag?: number; palp?: number }; fronte?: number; cattivo?: number; sopra?: number; orecchie?: 'umane' | 'punta' | 'grandi' | 'no'; guance?: string; collo?: Punti;
}
/** Testa da personaggio: poche forme grandi e pulite. Faccia larga e piatta davanti, mascella a blocco, nasone, occhi grandi, sopracciglia spesse. */
function viso(f: Fig, T: V, o: Viso, extra?: (k: Creta) => void) {
  const { w, h, d } = o, k = f.creta(0.029, { c: o.c, m: 'pelle', k: 0.05, morbido: 0.06, chiara: true }), y = (v: number) => T[1] + v * h, z = (v: number) => T[2] + v * d, x = (v: number) => v * w, n = o.naso, p = o.collo, M = o.mascella, donna = !!o.donna;
  if (p) k.cono('busto', [0, p.collo - 0.1, -0.02], [0, p.collo - 0.02, -0.01], p.rCollo * 1.3, p.rCollo * 1.05, { k: 0.06 }).cono('testa', [0, p.collo - 0.02, -0.01], [0, y(-0.35), z(-0.18)], p.rCollo * 1.05, p.rCollo * 1.05, { k: 0.06 });
  // cranio, guance e mascella: tre volumi fusi, poi il mento come un blocco a sé
  k.uovo('testa', [0, y(0.2), z(-0.06)], [w, h * 0.78, d], { k: 0.08 }).uovo('testa', [0, y(-0.18), z(0.14)], [w * (0.62 + M * 0.38), h * 0.5, d * 0.84], { k: 0.1 });
  k.uovo('testa', [0, y(-0.5), z(0.16)], [w * (0.16 + M * 0.74), h * 0.34, d * 0.76], { k: 0.08 });
  const my = y(-0.74 * o.mento), mz = z(0.56 + (o.ment2 ?? 0) * 0.8); k.uovo('testa', [0, my, mz], [w * (0.12 + 0.38 * M), h * 0.19, d * 0.36], { k: 0.045 });
  k.uovo('testa', [x(0.52), y(-0.22), z(0.52)], [w * 0.34, h * 0.21, d * 0.33], { due: true, k: 0.07 });
  // arcata: una mensola netta sopra gli occhi
  const r = o.occhi.r * (donna ? 1.3 : 1.22), E: V = [Math.max(x(o.occhi.x), r * 1.02), y((o.occhi.y ?? 0.04) + 0.02), z(0.86)];
  if (!donna) k.cono('testa', [x(0.1), E[1] + r * 1.15, z(0.9)], [x(0.66), E[1] + r * 1.1, z(0.66)], 0.046 * (o.fronte ?? 1), 0.036, { due: true, k: 0.035 });
  k.uovo('testa', [E[0], E[1], E[2] + 0.05], [r * 1.12, r * 1.0, 0.055], { via: true, due: true, k: 0.03 });
  // naso: un solo volume, grosso e tondo per gli uomini, piccolo e all'insù per le donne
  const nw = n.w * (donna ? 1.08 : 1.42), nl = n.l * (donna ? 1.0 : 1.35) + 0.012;
  k.filo('testa', [[0, E[1] + r * 0.2, z(0.86)], [0, y(-0.06), z(0.95) + nl * 0.45 + (n.gobba ?? 0)], [0, y(-0.2) - n.giu * 0.8, z(0.93) + nl]], [nw * 0.5, nw * 0.68, nw], { k: 0.028 }); if (!donna) k.uovo('testa', [nw * 0.8, y(-0.22) - n.giu * 0.7, z(0.93) + nl * 0.5], [nw * 0.55, nw * 0.5, nw * 0.6], { due: true, k: 0.018 });
  if (o.orecchie !== 'no') {
    const g = o.orecchie === 'grandi' ? 1.6 : 1.12, e: V = [x(1.0), y(-0.04), z(-0.06)];
    k.uovo('testa', s2(e, 0.012 * g, 0, 0), [0.034, 0.08 * g, 0.054 * g], { due: true, ry: 0.5, k: 0.02 }).uovo('testa', s2(e, 0.046 * g, 0.004, 0.014), [0.024, 0.046 * g, 0.03 * g], { due: true, via: true, ry: 0.5, k: 0.012 });
    if (o.orecchie === 'punta') k.filo('testa', [s2(e, 0.01, 0.03), s2(e, 0.085, 0.09, -0.05), s2(e, 0.175, 0.2, -0.12)], [0.05, 0.034, 0.006], { due: true, k: 0.03 });
  }
  // colore: una sola velatura calda su guance e naso, bordi morbidi
  k.macchia([x(0.6), y(-0.26), z(0.76)], w * 0.42, o.guance ?? '#ee7f62', donna ? 0.42 : 0.3, true).macchia([0, y(-0.2) - n.giu, z(1) + nl], nw * 1.7, '#ee7f62', 0.34);
  // bocca: una linea decisa, più alta da un lato (il ghigno), sopra un labbro pieno
  const sr = (o.sorriso ?? 0.006) + 0.01, by = y(-0.5), bw = x(donna ? 0.3 : 0.42), P = (t: number, dy: number, dz: number): V => { const X = t * bw, Y = by + dy + sr * t * t * 1.3 + t * 0.008; return [X, Y, k.davanti(X, Y, T[2] + 0.6) + dz]; }, lb = o.labbra ?? new THREE.Color(o.c).multiplyScalar(0.8).getStyle(), sp = o.spesse ?? 0.8;
  if (donna) k.filo('testa', [-0.7, -0.25, 0.25, 0.7].map((t) => P(t, 0.012 * sp, -0.004)), [0.011, 0.017 * sp, 0.011], { k: 0.01 }).filo('testa', [-0.6, 0, 0.6].map((t) => P(t, -0.017 * sp, -0.003)), [0.011, 0.02 * sp, 0.011], { k: 0.01 });
  else k.uovo('testa', s2(P(0, -0.034, -0.004)), [bw * 0.55, 0.016, 0.018], { k: 0.02 });
  if (donna) for (const t of [-0.8, -0.5, -0.25, 0, 0.25, 0.5, 0.8]) k.macchia(P(t, -0.002, 0.008), 0.033 * (1 - Math.abs(t) * 0.3), lb, 0.9);
  const riga = [-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map((t) => P(t, 0, donna ? 0.012 * (1 - t * t) + 0.004 : 0.004));
  extra?.(k); k.fine();
  f.p('testa', tubo(riga, donna ? 0.0075 : 0.0115, 14, 6), '#4a1822', { netto: true, mat: 'liscio' }); for (const l of [0, 6]) f.p('testa', sfera(donna ? 0.0085 : 0.014, 7), '#4a1822', { x: riga[l][0], y: riga[l][1] + 0.002, z: riga[l][2], netto: true, mat: 'liscio' });
  // occhi: bianco pieno, iride larga, una sola luce; palpebra dritta e pesante
  const ez = z(0.86) - r * 0.36, cat = o.cattivo ?? 0, px = E[0] - r * 0.05, py = E[1] - r * 0.04, L = { netto: true, mat: 'liscio' } as const;
  f.p('testa', sfera(r, 18), '#ffffff', { x: E[0], y: E[1], z: ez, sz: 0.84, specchio: true, ...L }, 0.3);
  for (const l of [1, -1]) f.p('testa', sfera(r * 0.56, 14), o.iride, { x: l * px, y: py, z: ez + r * 0.56, sz: 0.46, ...L }, 0.35).p('testa', sfera(r * 0.34, 12), '#140c1a', { x: l * px, y: py, z: ez + r * 0.76, sz: 0.3, ...L }).p('testa', sfera(r * 0.17, 8), '#ffffff', { x: l * px + r * 0.2, y: py + r * 0.24, z: ez + r * 0.82, sz: 0.4, ...L }, 1);
  const pal = new THREE.SphereGeometry(r * 1.13, 20, 8, 0, 6.3, 0, 0.95 + (o.occhi.palp ?? 0.1) * 0.8), sc = new THREE.Color(o.c).multiplyScalar(0.84).getStyle(), incl = (o.occhi.tag ?? 0.06) - cat * 0.75;
  f.p('testa', pal, sc, { x: E[0], y: E[1], z: ez, rx: 0.22, rz: incl, sz: 0.88, specchio: true, mat: 'pelle', netto: true });
  if (donna) f.p('testa', tubo([[-r * 0.95, r * 0.16, r * 0.42], [-r * 0.1, r * 0.5, r * 0.92], [r * 0.8, r * 0.34, r * 0.62], [r * 1.5, r * 0.62, r * 0.16]], r * 0.15, 10, 6), '#2a1620', { x: E[0], y: E[1] + r * 0.02, z: ez, rz: incl, specchio: true, ...L });
  // sopracciglia: due blocchi spessi che fanno l'espressione
  const sb = (o.sopra ?? 0.024) * (donna ? 1.05 : 1.45), g = tubo([[-r * 1.0, -cat * 0.07, 0.03], [-r * 0.1, 0.014, 0.036], [r * 0.75, 0.018 + cat * 0.03, 0.006], [r * 1.5, -0.012 + cat * 0.03, -0.06]], sb, 12, 8);
  f.p('testa', g, o.ciglia, { x: E[0], y: E[1] + r * (donna ? 1.16 : 1.24) + sb * 0.6, z: z(0.9) + 0.012, specchio: true, mat: 'liscio', netto: true });
}
/** calotta di capelli che segue il cranio, con l'attaccatura scavata intorno al viso */
function capelli(f: Fig, T: V, o: Viso, c: string, a: { gonfi?: number; su?: number; viso?: number; passo?: number } = {}) {
  const g = a.gonfi ?? 0.045, { w, h, d } = o, k = f.creta(a.passo ?? 0.036, { c, m: 'pelo', k: 0.04, morbido: 0.06 });
  return k.uovo('testa', [0, T[1] + h * 0.24 + (a.su ?? 0), T[2] - d * 0.1], [w + g, h * 0.8 + g, d + g]).uovo('testa', [0, T[1] - h * 0.12, T[2] - d * 0.32], [w + g * 0.8, h * 0.66, d * 0.74 + g]).uovo('testa', [0, T[1] - h * 0.4 + (a.viso ?? 0) + 0.02, T[2] + d * 1.02], [w * 1.0, h * 1.04, d * 1.0], { via: true, k: 0.03 });
}

export const PERSONE: Record<string, Costruttore> = {
  /** ragazzo ben piantato, corazza lucida, elmo aperto con la coda di piume */
  scudiero(f, q) {
    const p = ossa(f, { anca: 0.74, gin: 0.4, hx: 0.135, passo: 0.05, vita: 0.92, tor: 1.14, sp: 1.29, sx: 0.29, collo: 1.38, testa: [0, 1.68, 0.03], br: 0.29, av: 0.27, largo: 0.3, rAnca: [0.21, 0.14, 0.16], rVita: [0.18, 0.14], rTor: [0.245, 0.2, 0.17], coscia: 0.115, polp: 0.085, cav: 0.06, spalla: 0.105, rBr: 0.078, rAv: 0.075, rCollo: 0.09, mano: 1.3, piede: 1.25 });
    gambe(f.creta(0.045, { c: '#4d4a6e', m: 'stoffa' }), p, 0.01).fine(); stivali(f, p, FERRO_S, { m: 'metallo', alto: 0.72, risvolto: FERRO, suola: '#4a5068' });
    f.creta(0.04, { c: FERRO, m: 'metallo' }).uovo('gambaS2', s2(p.K, 0.0, 0.02, 0.05), [0.09, 0.095, 0.07], { due: true }).fine();
    braccia(f.creta(0.045, { c: q.base, m: 'stoffa' }), p, 0.012, 1).fine(); busto(f.creta(0.045, { c: q.base, m: 'stoffa' }), p, -0.022).fine();
    // corazza: petto a spigolo, falde, spallacci a scaglie, bracciali
    f.creta(0.036, { c: FERRO, m: 'metallo', k: 0.05 }).uovo('busto', [0, p.tor + 0.01, 0.0], [0.285, 0.215, 0.215]).uovo('busto', [0, p.vita + 0.03, 0.005], [0.225, 0.15, 0.185]).cono('busto', [0, p.tor + 0.1, 0.17], [0, p.vita + 0.02, 0.17], 0.05, 0.03).uovo('busto', [0, p.sp + 0.1, 0.03], [0.17, 0.12, 0.14], { via: true, k: 0.02 }).uovo('busto', [0, p.vita - 0.13, 0], [0.5, 0.1, 0.4], { via: true, k: 0.015 }).fine();
    f.creta(0.034, { c: FERRO, m: 'metallo', k: 0.02 }).uovo('braccioS', s2(p.S, 0.02, 0.035), [0.15, 0.105, 0.145], { due: true, rz: -0.35 }).uovo('braccioS', s2(p.S, 0.065, -0.06), [0.12, 0.085, 0.125], { due: true, rz: -0.35, c: FERRO_S }).cono('manoS', mix(p.G, p.P, 0.1), mix(p.G, p.P, 0.85), 0.098, 0.075, { due: true }).fine();
    mani(f, p, CUOIO, 'cuoio');
    // gonnellino della squadra e cintura
    f.creta(0.04, { c: q.base, m: 'stoffa', k: 0.05 }).cono('anca', [0, p.anca + 0.1, 0], [0, p.anca - 0.02, 0], 0.18, 0.235).cono('gambaS', [0.1, p.anca, 0.05], [0.15, p.anca - 0.2, 0.09], 0.14, 0.125, { due: true }).cono('gambaS', [0.1, p.anca, -0.05], [0.14, p.anca - 0.19, -0.08], 0.14, 0.12, { due: true }).uovo('anca', [0, p.anca - 0.33, 0], [0.6, 0.12, 0.5], { via: true, k: 0.01 }).fine();
    f.p('busto', toro(0.215, 0.036, 22), CUOIO_S, { y: p.anca + 0.13, rx: 1.571, sy: 0.84, mat: 'cuoio' }).p('busto', box(0.12, 0.1, 0.05, 0.02), ORO, { y: p.anca + 0.13, z: 0.2, mat: 'oro' });
    const V0: Viso = { w: 0.235, h: 0.3, d: 0.245, c: P1, iride: '#3d8fd6', ciglia: '#6a3a1c', mascella: 0.86, mento: 1, ment2: 0.06, naso: { l: 0.035, w: 0.036, giu: 0.0 }, labbra: '#cf7a62', sorriso: 0.012, occhi: { x: 0.42, r: 0.062, palp: 0.15 }, cattivo: 0.3, sopra: 0.026, collo: p, orecchie: 'no', fronte: 1.2 };
    viso(f, p.testa, V0, (k) => k.macchia([0, 1.42, 0.2], 0.15, '#b97950', 0.35));
    const T = p.testa;
    // elmo: calotta, guance, paranuca svasato, paranaso e cresta: un pezzo solo
    f.creta(0.032, { c: FERRO, m: 'metallo', k: 0.03 }).uovo('testa', [0, T[1] + 0.09, T[2] - 0.015], [0.292, 0.285, 0.31]).uovo('testa', [0.225, T[1] - 0.1, 0.06], [0.035, 0.2, 0.12], { due: true, k: 0.03, rz: -0.08 }).uovo('testa', [0, T[1] - 0.16, -0.2], [0.27, 0.075, 0.18], { rx: 0.35 }).uovo('testa', [0, T[1] - 0.17, T[2] + 0.3], [0.178, 0.29, 0.25], { via: true, k: 0.02 }).uovo('testa', [0, T[1] - 0.3, T[2]], [0.21, 0.27, 0.22], { via: true, k: 0.01 }).cono('testa', [0, T[1] + 0.34, 0.12], [0, T[1] + 0.3, -0.2], 0.035, 0.035).cono('testa', [0, T[1] + 0.2, 0.29], [0, T[1] - 0.02, 0.325], 0.03, 0.022).fine();
    f.p('testa', tubo(Array.from({ length: 13 }, (_, i) => { const a = -1.75 + i * 0.29; return [Math.sin(a) * 0.3, T[1] + 0.13 + 0.03 * Math.cos(a), T[2] + Math.cos(a) * 0.315]; }), 0.022, 24, 6), ORO, { mat: 'oro' });
    f.creta(0.036, { c: q.base, m: 'pelo', k: 0.04 }).filo('testa', [[0, T[1] + 0.34, 0.1], [0, T[1] + 0.47, 0.06], [0, T[1] + 0.5, -0.12], [0, T[1] + 0.36, -0.33], [0, T[1] + 0.1, -0.44], [0, T[1] - 0.12, -0.42]], [0.045, 0.085, 0.095, 0.085, 0.03]).filo('testa', [[0, T[1] + 0.4, 0.0], [0.03, T[1] + 0.42, -0.2], [0.04, T[1] + 0.2, -0.4], [0.05, T[1] - 0.02, -0.5]], [0.05, 0.075, 0.02], { c: q.chiaro }).fine();
    f.p('extra', manto(0.36, 0.86, 0.13), q.scuro, { y: p.sp + 0.03, z: -0.2, rx: 0.1, mat: 'stoffa' });
    const [mx, my, mz] = p.M;
    f.p('polsoD', lama([[-0.065, 0], [0.065, 0], [0.075, 0.72], [0, 0.94], [-0.075, 0.72]], 0.02, 0.018), '#eef3ff', { x: -mx, y: my, z: mz + 0.13, rx: 1.571, rz: 1.571, mat: 'metallo' }).p('polsoD', lama([[-0.018, 0], [0.018, 0], [0.012, 0.7], [-0.012, 0.7]], 0.045, 0.008), FERRO_S, { x: -mx, y: my, z: mz + 0.15, rx: 1.571, rz: 1.571, mat: 'metallo' }).p('polsoD', tubo([[0, -0.17, 0.04], [0, -0.09, 0], [0, 0.09, 0], [0, 0.17, 0.04]], 0.03, 10, 7), ORO, { x: -mx, y: my, z: mz + 0.12, mat: 'oro' }).p('polsoD', cil(0.028, 0.028, 0.24, 9), CUOIO_S, { x: -mx, y: my, z: mz, rx: 1.571, mat: 'cuoio' }).p('polsoD', sfera(0.045, 10), ORO, { x: -mx, y: my, z: mz - 0.14, mat: 'oro' });
    // scudo bombato a goccia
    const sc = (R: number, z: number) => pelle(20, 5, (u, v) => { const a = u * 6.2832, r = v * R, b = Math.sin(a) < 0 ? 1.28 : 1; return [Math.cos(a) * r, Math.sin(a) * r * b, z - 0.35 * r * r]; });
    f.p('manoS', doppia(sc(0.36, 0), 0.02), q.base, { x: p.P[0] + 0.115, y: p.P[1] + 0.04, z: 0.07, ry: 1.25, mat: 'legno' }).p('manoS', tubo(Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * 6.2832, b = Math.sin(a) < 0 ? 1.28 : 1; return [Math.cos(a) * 0.36, Math.sin(a) * 0.36 * b, -0.045]; }), 0.036, 40, 7), FERRO, { x: p.P[0] + 0.115, y: p.P[1] + 0.04, z: 0.07, ry: 1.25, mat: 'metallo' }).p('manoS', sfera(0.1, 14), ORO, { x: p.P[0] + 0.14, y: p.P[1] + 0.05, z: 0.08, ry: 1.25, sz: 0.6, mat: 'oro' });
    for (let i = 0; i < 4; i++) f.p('manoS', lama([[0, 0.05], [0.05, 0.16], [0, 0.29], [-0.05, 0.16]], 0.02), q.chiaro, { x: p.P[0] + 0.125, y: p.P[1] + 0.04, z: 0.073, ry: 1.25, rz: i * 1.571, mat: 'metallo' });
  },

  /** ragazza svelta, cappuccio, treccia ramata sulla spalla, arco corto */
  arcieri(f, q) {
    const p = ossa(f, { anca: 0.86, gin: 0.48, hx: 0.095, passo: 0.015, vita: 1.05, tor: 1.24, sp: 1.36, sx: 0.2, collo: 1.45, testa: [0, 1.73, 0.04], br: 0.3, av: 0.29, largo: 0.24, rAnca: [0.175, 0.13, 0.135], rVita: [0.115, 0.095], rTor: [0.165, 0.17, 0.125], coscia: 0.098, polp: 0.07, cav: 0.045, spalla: 0.07, rBr: 0.052, rAv: 0.05, rCollo: 0.06, mano: 1.12, piede: 1.05, seno: 0.075, sedere: 0.1 });
    gambe(f.creta(0.04, { c: '#6b4a3a', m: 'stoffa' }), p, 0.004).fine(); stivali(f, p, CUOIO, { alto: 0.98, risvolto: '#b57a46' });
    braccia(busto(f.creta(0.04, { c: '#f3e3c3', m: 'stoffa' }), p, 0.006), p, 0.012, 2).fine(); mani(f, p, P2);
    // corpetto allacciato e tunica a petali che si apre sui fianchi
    f.creta(0.035, { c: CUOIO, m: 'cuoio', k: 0.05 }).uovo('busto', [0, p.vita, 0], [0.142, 0.17, 0.122]).uovo('busto', [0, p.tor - 0.05, 0.01], [0.178, 0.12, 0.138]).uovo('busto', [0.078, p.tor - 0.02, 0.075], [0.088, 0.078, 0.082], { due: true }).uovo('busto', [0, p.tor + 0.17, 0.05], [0.3, 0.15, 0.3], { via: true, k: 0.015 }).fine();
    for (let i = 0; i < 4; i++) f.p('busto', tubo([[-0.045, 0, 0], [0, -0.012, 0.014], [0.045, 0, 0]], 0.009, 5, 5), '#f3e3c3', { y: p.vita - 0.06 + i * 0.05, z: 0.124, mat: 'corda' });
    f.creta(0.038, { c: q.base, m: 'stoffa', k: 0.05 }).uovo('anca', [0, p.anca + 0.06, 0], [0.18, 0.1, 0.15]).cono('extra2', [0, p.anca, 0.0], [0, p.anca - 0.24, 0.0], 0.15, 0.2).cono('gambaS', [0.07, p.anca, 0.04], [0.15, p.anca - 0.24, 0.1], 0.13, 0.115, { due: true }).cono('gambaS', [0.07, p.anca, -0.05], [0.15, p.anca - 0.26, -0.12], 0.13, 0.12, { due: true }).uovo('anca', [0, p.anca - 0.42, 0], [0.5, 0.16, 0.5], { via: true, k: 0.02 }).fine();
    f.p('anca', toro(0.165, 0.026, 20), CUOIO_S, { y: p.anca + 0.12, rx: 1.45, rz: 0.12, sy: 0.84, mat: 'cuoio' }).p('anca', box(0.09, 0.1, 0.06, 0.025), CUOIO, { x: 0.15, y: p.anca + 0.06, z: 0.08, ry: 0.9, mat: 'cuoio' });
    const T = p.testa, o: Viso = { w: 0.205, h: 0.275, d: 0.215, c: P2, donna: true, iride: '#46a052', ciglia: '#7a3416', mascella: 0.74, mento: 0.96, naso: { l: 0.022, w: 0.026, giu: -0.012 }, labbra: '#b5493f', spesse: 1.15, sorriso: 0.012, occhi: { x: 0.44, r: 0.066, tag: 0.2 }, cattivo: 0.12, sopra: 0.018, orecchie: 'no', collo: p, fronte: 0.6 };
    viso(f, T, o, (k) => { for (const [x, y] of [[0.05, -0.05], [0.085, -0.035], [0.11, -0.06], [0.07, -0.078]]) k.macchia([x, T[1] + y, 0.24], 0.019, '#8f4d2c', 0.75, true); });
    // capelli: frangia che nasce dalla riga e treccia che esce dal cappuccio
    capelli(f, T, o, '#d9662a', { gonfi: 0.03, viso: 0.0 }).filo('testa', [[-0.05, T[1] + 0.25, 0.17], [0.06, T[1] + 0.2, 0.245], [0.155, T[1] + 0.09, 0.215], [0.19, T[1] - 0.06, 0.15]], [0.045, 0.055, 0.045, 0.018]).filo('testa', [[-0.05, T[1] + 0.25, 0.17], [-0.12, T[1] + 0.17, 0.22], [-0.175, T[1] + 0.03, 0.17], [-0.18, T[1] - 0.08, 0.13]], [0.045, 0.045, 0.034, 0.014]).fine();
    const tr = f.creta(0.034, { c: '#d9662a', m: 'pelo', k: 0.02, morbido: 0.05 }); tr.filo('testa', [[0.13, T[1] - 0.1, -0.08], [0.2, T[1] - 0.24, 0.06], [0.19, T[1] - 0.36, 0.14]], [0.06, 0.065, 0.06]);
    for (let i = 0; i < 6; i++) tr.uovo(i < 2 ? 'testa' : 'busto', [0.19 - i * 0.008 + (i % 2 ? 0.02 : -0.02), T[1] - 0.38 - i * 0.068, 0.15 + Math.sin(i * 0.6) * 0.025], [0.058 - i * 0.004, 0.056, 0.05 - i * 0.003], { rz: i % 2 ? 0.6 : -0.6, c: i % 2 ? '#c4541f' : '#d9662a' }); tr.cono('busto', [0.155, T[1] - 0.79, 0.16], [0.15, T[1] - 0.92, 0.17], 0.04, 0.008).fine();
    f.p('busto', toro(0.036, 0.014, 10), q.chiaro, { x: 0.155, y: T[1] - 0.78, z: 0.16, rx: 1.4, mat: 'stoffa' });
    // cappuccio con la punta che ricade e mantellina sulle spalle
    f.creta(0.036, { c: q.scuro, m: 'stoffa', k: 0.06, morbido: 0.1 }).uovo('testa', [0, T[1] + 0.07, T[2] - 0.05], [0.262, 0.295, 0.275]).filo('testa', [[0, T[1] + 0.22, -0.15], [0.0, T[1] + 0.24, -0.34], [0.03, T[1] + 0.12, -0.48]], [0.15, 0.08, 0.025], { k: 0.08 }).cono('testa', [0, T[1] - 0.18, -0.05], [0, p.sp + 0.05, -0.03], 0.18, 0.16).uovo('testa', [0, T[1] - 0.05, T[2] + 0.27], [0.192, 0.3, 0.255], { via: true, k: 0.025 }).fine();
    f.creta(0.036, { c: q.scuro, m: 'stoffa', k: 0.07, morbido: 0.12 }).cono('busto', [0, p.sp + 0.06, -0.02], [0, p.sp - 0.04, -0.01], 0.11, 0.17).cono('busto', [0.05, p.sp + 0.01, -0.01], s2(p.S, 0.04, -0.07), 0.11, 0.11, { due: true }).uovo('busto', [0, p.sp - 0.2, -0.0], [0.6, 0.1, 0.5], { via: true, k: 0.02 }).uovo('busto', [0, p.sp + 0.1, 0.13], [0.09, 0.16, 0.12], { via: true, k: 0.03 }).fine();
    f.p('busto', sfera(0.036, 10), ORO, { y: p.sp - 0.06, z: 0.16, mat: 'oro' });
    f.p('extra', giro([[0, 0], [0.065, 0.01], [0.08, 0.48], [0.088, 0.5], [0.07, 0.5]], 14), CUOIO, { x: 0.12, y: 0.98, z: -0.22, rz: 0.42, mat: 'cuoio' }).p('extra', toro(0.082, 0.014, 14), ORO, { x: -0.06, y: 1.39, z: -0.22, rx: 1.571, ry: 0, rz: 0.42, mat: 'oro' });
    for (let i = 0; i < 4; i++) { const a = i * 1.6; f.p('extra', cil(0.009, 0.009, 0.26, 5), CORDA, { x: -0.09 + Math.cos(a) * 0.03, y: 1.46, z: -0.22 + Math.sin(a) * 0.03, rz: 0.42, mat: 'legno' }).p('extra', lama([[0, 0], [0.034, 0.03], [0.034, 0.13], [0, 0.1], [-0.034, 0.13], [-0.034, 0.03]], 0.006), i % 2 ? '#fff6e0' : q.chiaro, { x: -0.13 + Math.cos(a) * 0.03, y: 1.53, z: -0.22 + Math.sin(a) * 0.03, rz: 0.42, ry: a, mat: 'foglia' }); }
    arco(f, p, 0.52, LEGNO, 'legno', '#fff1d6', 0);
  },

  /** strega alta e sinuosa: abito che si allarga, capelli ondulati fino alla vita, cappello floscio */
  strega(f, q) {
    const p = ossa(f, { anca: 0.9, gin: 0.48, hx: 0.1, vita: 1.1, tor: 1.3, sp: 1.43, sx: 0.2, collo: 1.53, testa: [0, 1.82, 0.05], br: 0.31, av: 0.3, largo: 0.3, rAnca: [0.2, 0.15, 0.155], rVita: [0.115, 0.095], rTor: [0.165, 0.17, 0.125], coscia: 0.1, polp: 0.07, cav: 0.045, spalla: 0.07, rBr: 0.052, rAv: 0.048, rCollo: 0.057, mano: 1.12, piede: 1, seno: 0.092, sedere: 0.1 });
    stivali(f, p, '#3b2540', { alto: 0.4 }); gambe(f.creta(0.05, { c: '#3b2540', m: 'stoffa' }), p, 0).fine();
    // abito: dal petto ai piedi senza interruzioni, con lo strascico e l'orlo acceso
    const v = busto(f.creta(0.042, { c: q.scuro, m: 'stoffa', k: 0.07, morbido: 0.14 }), p, 0.012);
    v.cono('anca', [0, p.anca, 0], [0, 0.55, -0.02], 0.2, 0.25, { k: 0.12 }).cono('gambaS', [0.08, 0.6, 0.04], [0.19, 0.16, 0.1], 0.18, 0.2, { due: true, k: 0.14 }).cono('extra2', [0, 0.55, -0.08], [0, 0.16, -0.24], 0.2, 0.24, { k: 0.14 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; v.cono(Math.sin(a) > 0.3 ? 'gambaS' : Math.sin(a) < -0.3 ? 'gambaD' : 'extra2', [Math.sin(a) * 0.22, 0.6, Math.cos(a) * 0.2 - 0.03], [Math.sin(a) * 0.42, 0.1, Math.cos(a) * 0.38 - 0.05], 0.025, 0.05, { k: 0.05 }); }
    v.uovo('anca', [0, p.sp + 0.15, 0.13], [0.115, 0.22, 0.16], { via: true, k: 0.03 }).uovo('anca', [0, -0.42, 0], [2, 0.5, 2], { via: true, k: 0.02 }).macchia([0, 0.05, 0.2], 0.4, '#ff8a2a', 0.75).macchia([0.35, 0.05, 0], 0.4, '#ff8a2a', 0.7, true).macchia([0, 0.05, -0.35], 0.42, '#ff8a2a', 0.7).fine();
    // maniche a campana
    const mg = braccia(f.creta(0.038, { c: q.base, m: 'stoffa' }), p, 0.012, 1); mg.cono('manoS', p.G, mix(p.G, p.P, 0.95), 0.062, 0.135, { due: true }).cono('manoS', mix(p.G, p.P, 0.8), s2(p.P, 0.05, -0.12, -0.12), 0.09, 0.05, { due: true }).uovo('manoS', s2(p.P, 0.01, -0.09, 0.02), [0.1, 0.12, 0.1], { via: true, due: true, k: 0.02 }).fine();
    mani(f, p, P3); f.p('busto', toro(0.142, 0.03, 22), '#ff9a2e', { y: p.vita - 0.09, rx: 1.45, sy: 0.84, mat: 'cuoio' }, 0.15).p('busto', lama([[0, 0.07], [0.05, 0], [0, -0.07], [-0.05, 0]], 0.03), ORO, { y: p.vita - 0.09, z: 0.13, mat: 'oro' });
    const T = p.testa, o: Viso = { w: 0.2, h: 0.285, d: 0.215, c: P3, donna: true, iride: '#ffa02a', ciglia: '#2a1420', mascella: 0.68, mento: 1.02, ment2: 0.03, zigomi: 1.25, naso: { l: 0.04, w: 0.027, giu: 0.014, gobba: 0.012 }, labbra: '#8c1f3a', spesse: 1.45, sorriso: 0.016, occhi: { x: 0.45, r: 0.062, tag: 0.32, palp: 0.32 }, cattivo: 0.32, sopra: 0.018, orecchie: 'no', collo: p, fronte: 0.7, guance: '#b04a3a' };
    viso(f, T, o, (k) => k.cono('busto', [0, p.collo - 0.1, 0.0], [0, p.tor + 0.06, 0.05], 0.07, 0.09, { k: 0.08 }).uovo('busto', [0.075, p.tor, 0.08], [0.088, 0.085, 0.085], { due: true }).cono('busto', [0.02, p.collo - 0.05, -0.02], [0.17, p.sp - 0.02, -0.01], 0.04, 0.05, { due: true, k: 0.08 }));
    const h = capelli(f, T, o, '#4a2140', { gonfi: 0.045 });
    for (const s of [1, -1]) h.filo(['testa', 'testa', 'extra'], [[s * 0.1, T[1] + 0.2, 0.14], [s * 0.225, T[1] + 0.02, 0.1], [s * 0.2, T[1] - 0.2, 0.06], [s * 0.255, T[1] - 0.42, 0.1], [s * 0.2, T[1] - 0.62, 0.08], [s * 0.25, T[1] - 0.8, 0.07]], [0.05, 0.075, 0.07, 0.065, 0.012]);
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.085; h.filo(['testa', 'extra', 'extra'], [[x, T[1] + 0.05, -0.15], [x * 1.4, T[1] - 0.22, -0.2], [x * 1.3 + 0.04 * Math.sin(i * 2), T[1] - 0.48, -0.22], [x * 1.6, T[1] - 0.74, -0.24 - 0.03 * (i % 2)], [x * 1.4 + 0.03, T[1] - 0.95 + (i % 2) * 0.08, -0.22]], [0.1, 0.1, 0.085, 0.02], { c: i % 2 ? '#4a2140' : '#5f2c50' }); } h.fine();
    // cappello: tesa ondulata, cono che si piega
    f.creta(0.04, { c: q.base, m: 'stoffa', k: 0.05, morbido: 0.12 }).uovo('testa', [0, T[1] + 0.235, 0.02], [0.46, 0.05, 0.46], { rx: -0.1 }).uovo('testa', [0.3, T[1] + 0.21, 0.04], [0.19, 0.05, 0.26], { rz: -0.32, due: true }).filo('testa', [[0, T[1] + 0.24, -0.01], [0, T[1] + 0.42, -0.05], [0.02, T[1] + 0.6, -0.13], [0.06, T[1] + 0.72, -0.26], [0.1, T[1] + 0.7, -0.42]], [0.235, 0.18, 0.12, 0.07, 0.035], { k: 0.05 }).uovo('testa', [0, T[1] + 0.1, 0.0], [0.23, 0.17, 0.24], { via: true, k: 0.01 }).fine();
    f.p('testa', toro(0.222, 0.036, 24), '#ff9a2e', { y: T[1] + 0.315, z: -0.02, rx: 1.45, mat: 'stoffa' }, 0.25).p('testa', box(0.1, 0.09, 0.03, 0.015), ORO, { y: T[1] + 0.33, z: 0.215, rx: -0.15, mat: 'oro' }).p('testa', sfera(0.05, 10), ORO, { x: 0.11, y: T[1] + 0.685, z: -0.45, mat: 'oro' });
    const [mx, my, mz] = p.M; // bastone nodoso che si apre a mano attorno alla brace
    f.p('polsoD', tubo([[-mx, my, mz - 0.62], [-mx - 0.02, my, mz - 0.25], [-mx + 0.01, my, mz + 0.1], [-mx - 0.015, my, mz + 0.45], [-mx, my, mz + 0.84]], 0.034, 22, 8), LEGNO_S, { mat: 'legno' }).p('polsoD', sfera(0.062, 10), LEGNO_S, { x: -mx, y: my, z: mz + 0.82, mat: 'legno' }).p('polsoD', cil(0.042, 0.042, 0.2, 9), CUOIO, { x: -mx, y: my, z: mz, rx: 1.571, mat: 'corda' });
    for (const [dx, dy] of [[0.12, 0.02], [-0.12, 0.03], [0, -0.125], [0.01, 0.12]]) f.p('polsoD', tubo([[-mx, my, mz + 0.82], [-mx + dx, my + dy, mz + 0.93], [-mx + dx * 0.95, my + dy * 0.95, mz + 1.04], [-mx + dx * 0.45, my + dy * 0.45, mz + 1.14]], 0.022, 8, 6), LEGNO_S, { mat: 'legno' });
    f.p('polsoD', sasso(0.095, 2), '#ffb13d', { x: -mx, y: my, z: mz + 0.97 }, 1);
  },

  /** nano panciuto: gambe corte e storte, baffoni a manubrio, occhialoni, bomba sotto braccio */
  bombardiere(f, q) {
    const p = ossa(f, { anca: 0.5, gin: 0.28, hx: 0.155, passo: 0.06, vita: 0.7, tor: 0.95, sp: 1.08, sx: 0.31, collo: 1.13, testa: [0, 1.42, 0.09], br: 0.27, av: 0.25, largo: 0.42, rAnca: [0.25, 0.17, 0.22], rVita: [0.27, 0.23], rTor: [0.28, 0.2, 0.21], coscia: 0.125, polp: 0.1, cav: 0.075, spalla: 0.115, rBr: 0.095, rAv: 0.095, rCollo: 0.125, mano: 1.55, piede: 1.5, pancia: [0.68, 0.1, 0.27] });
    gambe(f.creta(0.045, { c: '#4a4668', m: 'stoffa' }), p, 0.012).fine(); stivali(f, p, CUOIO_S, { alto: 0.75, risvolto: '#c79a5e' });
    braccia(busto(f.creta(0.045, { c: q.base, m: 'stoffa' }), p, 0.01), p, 0.012, 1.0).fine(); braccia(f.creta(0.042, { c: P1, m: 'pelle' }), p, 0, 2).fine(); mani(f, p, CUOIO, 'cuoio'); f.creta(0.036, { c: CUOIO, m: 'cuoio' }).cono('manoS', mix(p.G, p.P, 0.55), mix(p.G, p.P, 0.98), 0.112, 0.086, { due: true }).fine();
    // grembiule da artificiere che gira sulla pancia, bretelle, tascone
    f.creta(0.038, { c: CUOIO, m: 'cuoio', k: 0.05 }).uovo('busto', [0, 0.69, 0.105], [0.292, 0.3, 0.262]).uovo('busto', [0, 0.95, 0.06], [0.2, 0.17, 0.2]).uovo('busto', [0, 0.72, -0.24], [0.6, 0.6, 0.35], { via: true, k: 0.02 }).fine();
    f.p('busto', box(0.24, 0.13, 0.05, 0.025), '#a5683a', { y: 0.6, z: 0.375, rx: 0.12, mat: 'cuoio' }).p('busto', tubo([[0.13, 1.0, 0.2], [0.18, 1.13, 0.04], [0.14, 1.02, -0.18], [0.05, 0.75, -0.24]], 0.026, 14, 6), CUOIO_S, { specchio: true, mat: 'cuoio' }).p('busto', sfera(0.032, 9), ORO, { x: 0.13, y: 1.0, z: 0.225, specchio: true, mat: 'oro' });
    for (let i = 0; i < 3; i++) f.p('busto', cil(0.026, 0.026, 0.14, 9), '#d8482f', { x: -0.06 + i * 0.06, y: 0.68, z: 0.385, mat: 'liscio' });
    const T = p.testa, o: Viso = { w: 0.255, h: 0.275, d: 0.25, c: P1, iride: '#6a4a2a', ciglia: '#b8461c', mascella: 1.02, mento: 0.9, naso: { l: 0.075, w: 0.066, giu: 0.01 }, occhi: { x: 0.4, y: 0.1, r: 0.055, palp: 0.25 }, cattivo: 0.1, sopra: 0.042, orecchie: 'grandi', collo: p, fronte: 1.4, guance: '#e0583f' };
    viso(f, T, o);
    // baffi e barba: nascono sotto il naso e dalla mascella
    f.creta(0.032, { c: '#d8622a', m: 'pelo', k: 0.04, morbido: 0.05 }).filo('testa', [[0, T[1] - 0.105, 0.335], [0.11, T[1] - 0.14, 0.34], [0.24, T[1] - 0.12, 0.27], [0.34, T[1] - 0.02, 0.22], [0.35, T[1] + 0.07, 0.24]], [0.045, 0.072, 0.055, 0.032, 0.012], { due: true }).uovo('testa', [0, T[1] - 0.24, 0.17], [0.215, 0.14, 0.17]).filo('testa', [[0.0, T[1] - 0.26, 0.26], [0, T[1] - 0.42, 0.3], [0.02, T[1] - 0.55, 0.32]], [0.12, 0.075, 0.015]).filo('testa', [[0.1, T[1] - 0.26, 0.2], [0.13, T[1] - 0.38, 0.27], [0.12, T[1] - 0.48, 0.3]], [0.09, 0.055, 0.012], { due: true, c: '#e87a38' }).cono('testa', [0.235, T[1] + 0.0, 0.06], [0.2, T[1] - 0.2, 0.12], 0.045, 0.08, { due: true }).fine();
    f.creta(0.036, { c: CUOIO, m: 'cuoio', k: 0.04 }).uovo('testa', [0, T[1] + 0.1, T[2] - 0.03], [0.29, 0.25, 0.29]).cono('testa', [0.27, T[1] + 0.05, 0.03], [0.275, T[1] - 0.12, 0.05], 0.065, 0.045, { due: true }).uovo('testa', [0, T[1] - 0.14, T[2] + 0.24], [0.225, 0.31, 0.24], { via: true, k: 0.025 }).fine();
    f.p('testa', toro(0.092, 0.034, 18), ORO, { x: 0.105, y: T[1] + 0.235, z: 0.265, rx: -0.55, ry: 0.22, specchio: true, mat: 'oro' }).p('testa', sfera(0.09, 14), '#8fe3ff', { x: 0.105, y: T[1] + 0.235, z: 0.262, rx: -0.55, sz: 0.4, specchio: true, mat: 'liscio' }, 0.3).p('testa', tubo([[0.18, T[1] + 0.22, 0.22], [0.29, T[1] + 0.17, 0.04], [0.2, T[1] + 0.14, -0.2], [0, T[1] + 0.13, -0.26]], 0.024, 14, 6), CUOIO_S, { specchio: true, mat: 'cuoio' });
    const [mx, my, mz] = p.M; f.p('polsoD', sfera(0.24, 22), '#3b3357', { x: -mx - 0.02, y: my - 0.15, z: mz + 0.16, mat: 'metallo' }).p('polsoD', cil(0.066, 0.085, 0.08, 14), FERRO_S, { x: -mx - 0.02, y: my + 0.09, z: mz + 0.2, rx: 0.2, mat: 'metallo' }).p('polsoD', tubo([[-mx - 0.02, my + 0.12, mz + 0.2], [-mx, my + 0.22, mz + 0.22], [-mx + 0.06, my + 0.27, mz + 0.26]], 0.017, 8, 6), CORDA, { mat: 'corda' }).p('polsoD', sfera(0.045, 9), '#ffd04a', { x: -mx + 0.07, y: my + 0.285, z: mz + 0.265 }, 1);
    // zaino di bombe legato alla schiena
    f.p('extra', box(0.42, 0.36, 0.2, 0.07), CUOIO_S, { y: 0.88, z: -0.34, mat: 'cuoio' }).p('extra', sfera(0.13, 16), '#3b3357', { x: 0.12, y: 1.14, z: -0.34, mat: 'metallo' }).p('extra', sfera(0.12, 16), '#3b3357', { x: -0.12, y: 1.12, z: -0.33, mat: 'metallo' }).p('extra', cil(0.03, 0.03, 0.06, 8), FERRO_S, { x: 0.12, y: 1.27, z: -0.34 }).p('extra', cil(0.03, 0.03, 0.06, 8), FERRO_S, { x: -0.12, y: 1.24, z: -0.33 });
  },

  /** Bruna: montagna di muscoli, spalle larghe, treccione rosso, martello più grande di lei */
  bruna(f, q) {
    const p = ossa(f, { anca: 0.88, gin: 0.48, hx: 0.15, passo: 0.06, vita: 1.08, tor: 1.33, sp: 1.5, sx: 0.335, collo: 1.6, testa: [0, 1.9, 0.05], br: 0.34, av: 0.32, largo: 0.36, rAnca: [0.25, 0.16, 0.185], rVita: [0.185, 0.145], rTor: [0.275, 0.22, 0.19], coscia: 0.15, polp: 0.112, cav: 0.07, spalla: 0.14, rBr: 0.112, rAv: 0.098, rCollo: 0.1, mano: 1.5, piede: 1.4, seno: 0.115, sedere: 0.135 });
    gambe(f.creta(0.045, { c: '#4a3f68', m: 'stoffa' }), p, 0.006).fine(); stivali(f, p, CUOIO_S, { alto: 0.75 });
    f.creta(0.036, { c: '#f1e2c8', m: 'pelo', k: 0.04 }).filo('gambaS2', Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 6.283, c = mix(p.C, p.K, 0.74); return [c[0] + Math.cos(a) * 0.115, c[1], c[2] - 0.015 + Math.sin(a) * 0.115] as V; }), [0.052], { due: true }).fine();
    // canotta, pelle nuda sulle braccia: deltoide, bicipite, avambraccio veri
    busto(f.creta(0.042, { c: q.base, m: 'stoffa' }), p, 0.01).uovo('busto', [0, p.sp + 0.14, 0.03], [0.17, 0.17, 0.2], { via: true, k: 0.03 }).uovo('busto', [p.S[0] + 0.05, p.sp + 0.03, 0], [0.13, 0.2, 0.22], { via: true, due: true, k: 0.03 }).fine();
    const b = braccia(f.creta(0.038, { c: P1, m: 'pelle' }), p, 0, 2); b.uovo('braccioS', s2(mix(p.S, p.G, 0.55), 0.0, 0, 0.045), [0.085, 0.12, 0.075], { due: true }).uovo('braccioS', s2(mix(p.S, p.G, 0.5), 0.015, 0, -0.045), [0.08, 0.13, 0.07], { due: true }).cono('busto', [0.03, p.collo - 0.03, -0.02], s2(p.S, -0.03, 0.02), 0.09, 0.1, { due: true, k: 0.1 }).uovo('busto', [0, p.sp - 0.03, 0.02], [0.22, 0.12, 0.15]).macchia(s2(p.S, 0.04, 0.02), 0.2, '#e8896a', 0.3, true).fine();
    f.p('braccioS', tubo(Array.from({ length: 13 }, (_, i) => { const a = i * 0.5236, m = mix(p.S, p.G, 0.42), r = 0.125; return [m[0] + Math.cos(a) * r, m[1] - Math.cos(a) * r * 0.3, m[2] + Math.sin(a) * r]; }), 0.022, 24, 6), ORO, { specchio: true, mat: 'oro' });
    mani(f, p, P1); f.creta(0.036, { c: CUOIO, m: 'cuoio' }).cono('manoS', mix(p.G, p.P, 0.34), mix(p.G, p.P, 0.97), 0.132, 0.104, { due: true }).fine(); for (const t of [0.42, 0.9]) f.p('manoS', toro(0.138 - t * 0.03, 0.02, 20), ORO, { x: mix(p.G, p.P, t)[0], y: mix(p.G, p.P, t)[1], z: mix(p.G, p.P, t)[2], rx: 1.571, specchio: true, mat: 'oro' });
    // spallaccio di pelliccia da un lato, gonna a strisce di cuoio, cinturone
    f.creta(0.038, { c: '#f1e2c8', m: 'pelo', k: 0.05, morbido: 0.12 }).filo('busto', [[-0.02, p.sp + 0.12, -0.12], [0.18, p.sp + 0.12, -0.1], [0.33, p.sp + 0.1, 0.0], [0.24, p.sp + 0.07, 0.14], [0.08, p.sp + 0.0, 0.19]], [0.07, 0.095, 0.11, 0.085, 0.05]).fine();
    f.p('braccioS', doppia(pelle(12, 6, (u, v) => { const a = u * 3.6 - 1.8, r = 0.17 * Math.sin(0.35 + v * 1.25); return [Math.cos(a) * r + 0.02, 0.16 * Math.cos(0.2 + v * 1.35) - 0.02, Math.sin(a) * r]; }), 0.018), ORO, { x: p.S[0] + 0.02, y: p.S[1] + 0.03, rz: -0.3, mat: 'oro' });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, s = Math.sin(a); f.p(s > 0.25 ? 'gambaS' : s < -0.25 ? 'gambaD' : 'extra2', lama([[-0.07, 0], [0.07, 0], [0.082, -0.26], [0, -0.33], [-0.082, -0.26]], 0.02), i % 2 ? CUOIO : q.scuro, { x: s * 0.25, y: p.anca + 0.06, z: Math.cos(a) * 0.205, ry: a, rx: -0.2, mat: 'cuoio' }).p(s > 0.25 ? 'gambaS' : s < -0.25 ? 'gambaD' : 'extra2', sfera(0.022, 8), ORO, { x: s * 0.31, y: p.anca - 0.17, z: Math.cos(a) * 0.265, mat: 'oro' }); }
    f.p('anca', toro(0.235, 0.045, 24), CUOIO_S, { y: p.anca + 0.09, rx: 1.571, sy: 0.82, mat: 'cuoio' }).p('anca', giro([[0, 0.05], [0.08, 0.04], [0.105, 0], [0.08, -0.02]], 18), ORO, { y: p.anca + 0.09, z: 0.2, rx: 1.571, mat: 'oro' }).p('anca', sfera(0.04, 10), q.chiaro, { y: p.anca + 0.09, z: 0.25 }, 0.5);
    const T = p.testa, o: Viso = { w: 0.222, h: 0.295, d: 0.235, c: P1, donna: true, iride: '#3fae5a', ciglia: '#a8321a', mascella: 0.88, mento: 1.0, ment2: 0.08, zigomi: 1.15, naso: { l: 0.034, w: 0.034, giu: -0.008 }, labbra: '#c24a40', spesse: 1.3, sorriso: 0.02, occhi: { x: 0.43, r: 0.064, tag: 0.14, palp: 0.12 }, cattivo: 0.28, sopra: 0.025, orecchie: 'umane', collo: p, fronte: 1 };
    viso(f, T, o, (k) => { for (const [x, y] of [[0.06, -0.06], [0.1, -0.05], [0.12, -0.075]]) k.macchia([x, T[1] + y, 0.27], 0.02, '#c26a42', 0.7, true); k.macchia([-0.12, T[1] - 0.03, 0.24], 0.03, '#fff0e0', 0.5); });
    // capelli raccolti: ciuffo all'indietro e treccia grossa come un braccio
    const h = capelli(f, T, o, '#d63f1e', { gonfi: 0.045, viso: -0.02 });
    h.filo('testa', [[-0.02, T[1] + 0.17, 0.235], [0.04, T[1] + 0.34, 0.24], [0.1, T[1] + 0.4, 0.08], [0.06, T[1] + 0.36, -0.12]], [0.05, 0.085, 0.09, 0.06], { c: '#ee5a2a' }).filo('testa', [[-0.04, T[1] + 0.17, 0.225], [-0.11, T[1] + 0.29, 0.18], [-0.12, T[1] + 0.32, 0.0], [-0.06, T[1] + 0.28, -0.18]], [0.045, 0.07, 0.07, 0.05]).filo('testa', [[0.19, T[1] + 0.1, 0.13], [0.232, T[1] - 0.04, 0.1], [0.225, T[1] - 0.16, 0.1]], [0.045, 0.036, 0.008], { due: true }).filo('testa', [[0, T[1] + 0.12, -0.22], [0, T[1] + 0.14, -0.34], [0, T[1] + 0.02, -0.42]], [0.11, 0.095, 0.085]).fine();
    const t = f.creta(0.038, { c: '#d63f1e', m: 'pelo', k: 0.02, morbido: 0.1 }); for (let i = 0; i < 9; i++) t.uovo('extra', [(i % 2 ? 0.032 : -0.032), T[1] + 0.02 - i * 0.092, -0.43 + 0.05 * Math.sin(i * 0.45)], [0.092 - i * 0.004, 0.082, 0.08 - i * 0.004], { rz: i % 2 ? 0.65 : -0.65, c: i % 2 ? '#d63f1e' : '#ee5a2a' }); t.filo('extra', [[0, T[1] - 0.8, -0.44], [0.0, T[1] - 0.95, -0.46], [0.02, T[1] - 1.05, -0.44]], [0.06, 0.07, 0.01]).fine();
    f.p('extra', toro(0.06, 0.024, 14), ORO, { y: T[1] - 0.8, z: -0.44, rx: 1.571, mat: 'oro' }).p('testa', toro(0.085, 0.024, 16), ORO, { y: T[1] + 0.06, z: -0.4, rx: 0.9, mat: 'oro' });
    const [mx, my, mz] = p.M, H = mz + 0.92; // martello: manico fasciato, testa smussata con le fasce d'oro e la runa
    f.p('polsoD', cil(0.034, 0.038, 1.5, 11), LEGNO_S, { x: -mx, y: my, z: mz + 0.27, rx: 1.571, mat: 'legno' }).p('polsoD', cil(0.045, 0.045, 0.34, 11), CUOIO, { x: -mx, y: my, z: mz, rx: 1.571, mat: 'corda' }).p('polsoD', sfera(0.065, 12), ORO, { x: -mx, y: my, z: mz - 0.5, mat: 'oro' });
    f.p('polsoD', lama([[-0.2, -0.36], [0.2, -0.36], [0.25, -0.24], [0.2, -0.12], [0.2, 0.12], [0.25, 0.24], [0.2, 0.36], [-0.2, 0.36], [-0.25, 0.24], [-0.2, 0.12], [-0.2, -0.12], [-0.25, -0.24]].map(([a, c]) => [c, a]), 0.3, 0.05), '#97a3c2', { x: -mx, y: my, z: H, ry: 0, rx: 0, rz: 1.571, mat: 'metallo' });
    for (const s of [-1, 1]) f.p('polsoD', box(0.38, 0.09, 0.62, 0.035), ORO, { x: -mx, y: my + s * 0.24, z: H, mat: 'oro' }).p('polsoD', lama([[0, 0.12], [0.085, 0], [0, -0.12], [-0.085, 0]], 0.03), '#ffcf5a', { x: -mx + s * 0.205, y: my, z: H, ry: 1.571 }, 1); f.p('polsoD', cil(0.075, 0.075, 0.56, 14), ORO, { x: -mx, y: my, z: H, rx: 1.571, mat: 'oro' });
  },

  /** Vesper: elfo altissimo e sottile, capelli d'argento fino ai fianchi, arco di luce */
  vesper(f, q) {
    const p = ossa(f, { anca: 1.02, gin: 0.56, hx: 0.09, passo: 0.012, vita: 1.23, tor: 1.45, sp: 1.6, sx: 0.225, collo: 1.7, testa: [0, 1.98, 0.045], br: 0.35, av: 0.34, largo: 0.2, rAnca: [0.155, 0.13, 0.12], rVita: [0.115, 0.09], rTor: [0.175, 0.2, 0.12], coscia: 0.092, polp: 0.066, cav: 0.043, spalla: 0.078, rBr: 0.054, rAv: 0.05, rCollo: 0.06, mano: 1.15, piede: 1.1 });
    gambe(f.creta(0.04, { c: '#38325c', m: 'stoffa' }), p, 0.003).fine(); stivali(f, p, '#ece6ff', { alto: 1.02, risvolto: ORO, suola: '#38325c' });
    braccia(busto(f.creta(0.04, { c: '#38325c', m: 'stoffa' }), p, 0.002), p, 0.008, 2).fine(); mani(f, p, '#ece6ff', 'cuoio');
    // giacca lunga: segue il torso, si apre davanti e scende in due code
    f.creta(0.038, { c: q.base, m: 'stoffa', k: 0.06, morbido: 0.12 }).uovo('busto', [0, p.tor, 0], [0.2, 0.225, 0.146]).uovo('busto', [0, p.vita, 0], [0.138, 0.18, 0.113]).cono('busto', [0.03, p.collo - 0.05, -0.03], s2(p.S, 0.02, 0.0), 0.08, 0.1, { due: true }).uovo('anca', [0, p.anca + 0.05, -0.01], [0.175, 0.13, 0.14]).cono('extra2', [0.08, p.anca, -0.07], [0.15, 0.5, -0.17], 0.12, 0.085, { due: true }).cono('extra2', [0.14, p.anca, -0.01], [0.21, 0.6, -0.06], 0.07, 0.07, { due: true }).cono('extra2', [0.15, 0.52, -0.17], [0.17, 0.33, -0.2], 0.08, 0.015, { due: true }).uovo('busto', [0, p.vita - 0.12, 0.2], [0.045, 0.62, 0.17], { via: true, k: 0.02 }).uovo('busto', [0, p.collo + 0.02, 0.06], [0.08, 0.1, 0.12], { via: true, k: 0.02 }).fine();
    f.p('busto', tubo([[0.055, 1.62, 0.13], [0.05, 1.45, 0.155], [0.045, 1.25, 0.118], [0.06, 1.05, 0.135]], 0.012, 14, 5), ORO, { specchio: true, mat: 'oro' }).p('busto', sfera(0.045, 12), q.chiaro, { y: p.sp - 0.04, z: 0.145 }, 0.7).p('busto', toro(0.05, 0.014, 14), ORO, { y: p.sp - 0.04, z: 0.145, mat: 'oro' }).p('anca', toro(0.145, 0.022, 20), '#ece6ff', { y: p.anca + 0.14, rx: 1.5, sy: 0.8, mat: 'cuoio' });
    for (const s of [1, -1]) f.p(s > 0 ? 'braccioS' : 'braccioD', doppia(pelle(6, 6, (u, v) => { const a = (u - 0.5) * 2.4, r = 0.115; return [r * Math.cos(a) + v * 0.13, 0.05 + 0.09 * Math.cos(a) * (1 - v) + v * 0.1, r * Math.sin(a) * (1 - v * 0.8)]; }), 0.012), ORO, { x: p.S[0], y: p.S[1], mir: s < 0, mat: 'oro' });
    const T = p.testa, o: Viso = { w: 0.185, h: 0.29, d: 0.205, c: P4, donna: true, iride: '#7d6bff', ciglia: '#c3bdf0', mascella: 0.7, mento: 1.05, ment2: 0.04, zigomi: 1.2, naso: { l: 0.032, w: 0.022, giu: 0.0 }, labbra: '#c98078', spesse: 1, sorriso: 0.004, occhi: { x: 0.45, r: 0.06, tag: 0.3, palp: 0.25 }, cattivo: 0.22, sopra: 0.015, orecchie: 'punta', collo: p, fronte: 0.8, guance: '#f0a08c' };
    viso(f, T, o);
    const h = capelli(f, T, o, '#e6e2ff', { gonfi: 0.03 }); // riga in mezzo, due bande tese dietro le orecchie, poi una cascata
    h.filo('testa', [[0.01, T[1] + 0.28, 0.13], [0.1, T[1] + 0.2, 0.19], [0.175, T[1] + 0.07, 0.11], [0.185, T[1] - 0.02, -0.02]], [0.034, 0.045, 0.045, 0.04], { due: true });
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.075; h.filo(['testa', 'testa', 'extra', 'extra'], [[x, T[1] + 0.08, -0.12], [x * 1.25, T[1] - 0.2, -0.17], [x * 1.35 + 0.02, T[1] - 0.45, -0.2], [x * 1.2 - 0.03, T[1] - 0.72, -0.22], [x * 1.5, T[1] - 0.98 + Math.abs(i - 2) * 0.09, -0.2]], [0.085, 0.085, 0.078, 0.065, 0.01], { c: i % 2 ? '#d2ccf7' : '#eeebff', k: 0.035 }); }
    h.filo(['testa', 'busto'], [[0.13, T[1] + 0.18, 0.15], [0.19, T[1] - 0.02, 0.13], [0.165, T[1] - 0.24, 0.13], [0.185, T[1] - 0.46, 0.15]], [0.02, 0.03, 0.026, 0.006], { due: true }).fine();
    f.p('testa', tubo([[-0.2, T[1] + 0.09, 0.0], [-0.15, T[1] + 0.15, 0.155], [0, T[1] + 0.13, 0.235], [0.15, T[1] + 0.15, 0.155], [0.2, T[1] + 0.09, 0.0]], 0.014, 22, 6), ORO, { mat: 'oro' }).p('testa', lama([[0, 0.055], [0.026, 0], [0, -0.055], [-0.026, 0]], 0.02), '#8fe9ff', { y: T[1] + 0.13, z: 0.245 }, 0.8);
    for (let i = 0; i < 3; i++) f.p('testa', lama([[0, 0], [0.045, 0.06], [0.03, 0.24 - i * 0.05], [-0.02, 0.1]], 0.012), ORO, { x: 0.185, y: T[1] + 0.12, z: 0.06 - i * 0.045, rz: -0.35 - i * 0.28, ry: 0.9, specchio: true, mat: 'oro' });
    f.p('extra', manto(0.24, 1.0, 0.1), q.scuro, { y: p.sp + 0.02, z: -0.13, rx: 0.06, mat: 'stoffa' });
    arco(f, p, 0.74, ORO, 'oro', '#b8f4ff', 1, q.chiaro);
  },

  /** mozzo: spilungone tutto gomiti, orecchie a sventola, naso all'insù, archibugio troppo lungo */
  mozzo(f, q) {
    const p = ossa(f, { anca: 0.84, gin: 0.46, hx: 0.085, passo: 0.03, vita: 1.0, tor: 1.18, sp: 1.31, sx: 0.185, collo: 1.41, testa: [0, 1.69, 0.06], br: 0.33, av: 0.32, largo: 0.3, rAnca: [0.135, 0.12, 0.11], rVita: [0.11, 0.09], rTor: [0.15, 0.17, 0.11], coscia: 0.075, polp: 0.055, cav: 0.042, spalla: 0.066, rBr: 0.046, rAv: 0.046, rCollo: 0.052, mano: 1.3, piede: 1.3 });
    gambe(f.creta(0.04, { c: P2, m: 'pelle' }), p, 0).fine(); f.creta(0.04, { c: q.scuro, m: 'stoffa', k: 0.05 }).uovo('anca', [0, p.anca, 0], [0.16, 0.13, 0.135]).cono('gambaS', p.A, s2(p.K, 0.0, 0.05), 0.115, 0.105, { due: true }).fine(); stivali(f, p, CUOIO, { alto: 0.25, g: 0.016 });
    const b = braccia(busto(f.creta(0.036, { c: '#f6ecd6', m: 'stoffa' }), p, 0.022), p, 0.02, 1).dipingi((_x, y) => (((y - 0.03) * 10.5) % 1 < 0.45 ? q.base : undefined)); b.fine();
    braccia(f.creta(0.036, { c: P2, m: 'pelle' }), p, 0, 2).fine(); mani(f, p, P2);
    f.creta(0.034, { c: q.base, m: 'stoffa', k: 0.03 }).filo('anca', Array.from({ length: 9 }, (_, i) => { const a = i * 0.7854; return [Math.cos(a) * 0.135, p.anca + 0.09, Math.sin(a) * 0.11] as V; }), [0.036]).filo('extra2', [[0.12, p.anca + 0.09, 0.05], [0.17, p.anca - 0.08, 0.08], [0.19, p.anca - 0.24, 0.07]], [0.03, 0.045, 0.015]).fine();
    const T = p.testa, o: Viso = { w: 0.19, h: 0.285, d: 0.21, c: P2, iride: '#3a7fb8', ciglia: '#4a2a1c', mascella: 0.72, mento: 1.0, naso: { l: 0.052, w: 0.034, giu: -0.03 }, labbra: '#a9553f', sorriso: 0.022, occhi: { x: 0.42, r: 0.068, palp: -0.1 }, cattivo: 0.02, sopra: 0.024, orecchie: 'grandi', collo: p, fronte: 0.7 };
    viso(f, T, o); capelli(f, T, o, '#5a3020', { gonfi: 0.028 }).filo('testa', [[0.05, T[1] + 0.15, 0.17], [0.09, T[1] + 0.1, 0.235], [0.03, T[1] + 0.055, 0.265]], [0.04, 0.034, 0.008]).filo('testa', [[0.17, T[1] + 0.05, 0.06], [0.19, T[1] - 0.06, 0.08]], [0.034, 0.012], { due: true }).filo('testa', [[0, T[1] - 0.1, -0.17], [0, T[1] - 0.24, -0.21], [0.02, T[1] - 0.36, -0.2]], [0.05, 0.04, 0.01]).fine();
    f.creta(0.034, { c: q.base, m: 'stoffa', k: 0.03 }).uovo('testa', [0, T[1] + 0.105, T[2] - 0.035], [0.232, 0.245, 0.248], { rx: -0.1 }).uovo('testa', [0, T[1] - 0.17, T[2] + 0.06], [0.5, 0.27, 0.5], { via: true, k: 0.012, rx: -0.12 }).uovo('testa', [0.05, T[1] + 0.09, -0.2], [0.06, 0.05, 0.05]).filo('testa', [[0.05, T[1] + 0.08, -0.21], [0.13, T[1] - 0.04, -0.28], [0.14, T[1] - 0.18, -0.27]], [0.035, 0.05, 0.012]).filo('testa', [[0.04, T[1] + 0.08, -0.21], [0.02, T[1] - 0.06, -0.29], [-0.04, T[1] - 0.2, -0.26]], [0.035, 0.045, 0.012], { c: q.chiaro }).fine();
    const [mx, my, mz] = p.M; f.p('polsoD', cil(0.028, 0.034, 0.86, 12), FERRO_S, { x: -mx, y: my + 0.02, z: mz + 0.62, rx: 1.571, mat: 'metallo' }).p('polsoD', giro([[0.028, 0], [0.05, 0.1], [0.085, 0.17], [0.065, 0.17], [0.03, 0.08]], 14), ORO, { x: -mx, y: my + 0.02, z: mz + 1.0, rx: 1.571, mat: 'oro' });
    f.creta(0.032, { c: LEGNO, m: 'legno', k: 0.03 }).filo('polsoD', [[-mx, my - 0.02, mz + 0.62], [-mx, my - 0.02, mz + 0.1], [-mx, my - 0.03, mz - 0.1], [-mx, my - 0.1, mz - 0.3], [-mx, my - 0.13, mz - 0.42]], [0.034, 0.042, 0.036, 0.06, 0.078]).fine(); f.p('polsoD', box(0.03, 0.09, 0.05, 0.012), ORO, { x: -mx + 0.03, y: my + 0.05, z: mz + 0.17, rx: -0.4, mat: 'oro' });
  },

  /** capitano: torace a botte, barba a trecce, tricorno, gamba di legno e uncino */
  capitano(f, q) {
    const p = ossa(f, { anca: 0.8, gin: 0.43, hx: 0.15, passo: 0.05, vita: 1.0, tor: 1.24, sp: 1.42, sx: 0.33, collo: 1.48, testa: [0, 1.79, 0.09], br: 0.32, av: 0.3, largo: 0.34, rAnca: [0.23, 0.16, 0.19], rVita: [0.25, 0.21], rTor: [0.3, 0.24, 0.22], coscia: 0.125, polp: 0.09, cav: 0.06, spalla: 0.125, rBr: 0.092, rAv: 0.088, rCollo: 0.115, mano: 1.4, piede: 1.3, pancia: [0.98, 0.07, 0.24] });
    gambe(f.creta(0.045, { c: '#e9dcc0', m: 'stoffa' }), p, 0.01, 1).fine(); stivali(f, p, CUOIO_S, { alto: 0.95, risvolto: CUOIO, solo: 'S' });
    f.p('gambaD2', giro([[0, 0], [0.05, 0], [0.045, 0.12], [0.07, 0.3], [0.105, 0.38], [0.09, 0.4]], 14), LEGNO, { x: -p.C[0], y: 0, z: 0, mat: 'legno' }).p('gambaD2', toro(0.085, 0.018, 14), FERRO_S, { x: -p.C[0], y: 0.33, rx: 1.571, mat: 'metallo' });
    busto(f.creta(0.045, { c: '#f6ecd6', m: 'stoffa' }), p, 0).fine();
    // palandrana aperta: risvolti, falde lunghe, paramani larghi
    const g = braccia(f.creta(0.04, { c: q.base, m: 'stoffa', k: 0.06, morbido: 0.12 }), p, 0.018, 2); g.uovo('busto', [0, p.tor, 0.01], [0.365, 0.3, 0.285]).uovo('busto', [0, p.vita, 0.04], [0.325, 0.25, 0.305]).cono('busto', [0.05, p.collo - 0.05, -0.04], s2(p.S, 0, 0.01), 0.11, 0.13, { due: true }).uovo('anca', [0, p.anca + 0.02, -0.01], [0.275, 0.16, 0.24]).cono('extra2', [0.15, p.anca, -0.06], [0.25, 0.42, -0.15], 0.15, 0.13, { due: true }).cono('gambaS', [0.2, p.anca, 0.04], [0.3, 0.46, 0.04], 0.1, 0.1, { due: true }).uovo('busto', [0, p.vita - 0.1, 0.34], [0.125, 0.9, 0.3], { via: true, k: 0.03 }).uovo('anca', [0, 0.16, 0], [0.9, 0.18, 0.9], { via: true, k: 0.02 }).cono('manoS', mix(p.G, p.P, 0.62), mix(p.G, p.P, 0.98), 0.125, 0.145, { due: true, c: q.scuro }).fine();
    f.p('busto', tubo([[0.12, 1.5, 0.14], [0.15, 1.3, 0.255], [0.14, 1.05, 0.29], [0.13, 0.85, 0.25]], 0.028, 18, 6), ORO, { specchio: true, mat: 'oro' }); for (let i = 0; i < 4; i++) f.p('busto', sfera(0.026, 9), ORO, { x: 0.205, y: 1.34 - i * 0.12, z: 0.235 + (i > 0 ? 0.02 : 0), specchio: true, mat: 'oro' });
    f.p('braccioS', giro([[0, 0.08], [0.1, 0.07], [0.155, 0.0], [0.145, -0.02]], 16), ORO, { x: p.S[0] + 0.02, y: p.S[1] + 0.09, rz: -0.35, specchio: true, mat: 'oro' }); for (let i = 0; i < 9; i++) f.p('braccioS', caps(0.014, 0.07, 5), ORO, { x: p.S[0] + 0.05 + Math.sin(i * 0.4 - 0.05) * 0.125, y: p.S[1] + 0.01, z: Math.cos(i * 0.4 - 0.05) * 0.14, specchio: true, mat: 'corda' });
    f.p('anca', toro(0.25, 0.045, 24), CUOIO_S, { y: p.anca + 0.13, z: 0.03, rx: 1.571, sy: 0.88, mat: 'cuoio' }).p('anca', box(0.15, 0.13, 0.05, 0.02), ORO, { y: p.anca + 0.13, z: 0.27, mat: 'oro' });
    // una mano sola: l'altra è un uncino
    const D = f.creta(0.028, { c: P1, m: 'pelle', k: 0.025 }), [x, y, z] = p.P, m = p.mano; D.uovo('polsoS', [x + 0.012 * m, y - 0.075 * m, z + 0.012], [0.043 * m, 0.075 * m, 0.068 * m]).cono('polsoS', p.P, s2(p.P, 0, -0.05), 0.06, 0.06); for (let i = 0; i < 4; i++) { const zz = z + (0.066 - i * 0.036) * m; D.filo('polsoS', [[x + 0.018 * m, y - 0.12 * m, zz], [x - 0.018 * m, y - 0.163 * m, zz], [x - 0.066 * m, y - 0.15 * m, zz], [x - 0.072 * m, y - 0.105 * m, zz]], [0.024 * m, 0.02 * m], { k: 0.014 }); } D.fine();
    f.p('polsoD', giro([[0, 0.05], [0.08, 0.04], [0.085, -0.04], [0.045, -0.09], [0, -0.1]], 14), FERRO_S, { x: -x, y: y - 0.02, z, mat: 'metallo' }).p('polsoD', tubo([[-x, y - 0.1, z], [-x, y - 0.22, z + 0.0], [-x, y - 0.31, z + 0.08], [-x, y - 0.27, z + 0.18], [-x, y - 0.19, z + 0.19]], 0.026, 16, 8), FERRO, { mat: 'metallo' });
    const T = p.testa, o: Viso = { w: 0.23, h: 0.295, d: 0.24, c: P1, iride: '#3d8fd6', ciglia: '#3a1c24', mascella: 0.95, mento: 1.0, naso: { l: 0.07, w: 0.046, giu: 0.018, gobba: 0.022 }, labbra: '#a9553f', occhi: { x: 0.42, y: 0.06, r: 0.056, palp: 0.25 }, cattivo: 0.35, sopra: 0.04, orecchie: 'umane', collo: p, fronte: 1.5, guance: '#d9583f' };
    viso(f, T, o);
    f.creta(0.034, { c: '#43202e', m: 'pelo', k: 0.04, morbido: 0.06 }).uovo('testa', [0, T[1] - 0.22, 0.17], [0.225, 0.13, 0.17]).cono('testa', [0.215, T[1] + 0.04, 0.07], [0.18, T[1] - 0.18, 0.14], 0.036, 0.09, { due: true }).filo('testa', [[0, T[1] - 0.1, 0.335], [0.1, T[1] - 0.125, 0.325], [0.2, T[1] - 0.09, 0.26], [0.27, T[1] - 0.12, 0.22]], [0.034, 0.05, 0.034, 0.01], { due: true }).filo(['testa', 'busto'], [[0, T[1] - 0.25, 0.26], [0, T[1] - 0.42, 0.34], [0.01, T[1] - 0.6, 0.36], [0, T[1] - 0.74, 0.35]], [0.13, 0.1, 0.075, 0.015]).filo('testa', [[0.1, T[1] - 0.25, 0.22], [0.15, T[1] - 0.4, 0.3], [0.16, T[1] - 0.54, 0.33]], [0.1, 0.06, 0.03], { due: true, c: '#5a2c3c' }).fine();
    f.p('testa', sfera(0.032, 9), ORO, { x: 0.16, y: T[1] - 0.55, z: 0.335, specchio: true, mat: 'oro' });
    capelli(f, T, o, '#43202e', { gonfi: 0.03 }).filo(['testa', 'extra'], [[0.12, T[1] - 0.05, -0.12], [0.19, T[1] - 0.22, -0.1], [0.2, T[1] - 0.38, -0.08]], [0.09, 0.085, 0.03], { due: true }).filo('extra', [[0, T[1] - 0.08, -0.15], [0, T[1] - 0.28, -0.2], [0, T[1] - 0.46, -0.2]], [0.11, 0.1, 0.04]).fine();
    // tricorno: calotta e tesa rialzata in tre punti
    const tesa = (d: number) => pelle(36, 5, (u, v) => { const a = u * 6.2832 * d, r = 0.235 + v * 0.23 * (0.75 + 0.25 * Math.cos(a * 3)); return [Math.sin(a) * r, 0.24 * v * v * (0.75 - 0.55 * Math.cos(a * 3)), Math.cos(a) * r]; });
    f.p('testa', doppia(tesa(1), 0.014), q.scuro, { y: T[1] + 0.17, z: 0.04, mat: 'cuoio' }).p('testa', tubo(Array.from({ length: 37 }, (_, i) => { const a = (i / 36) * 6.2832, r = 0.235 + 0.23 * (0.75 + 0.25 * Math.cos(a * 3)); return [Math.sin(a) * r, 0.24 * (0.75 - 0.55 * Math.cos(a * 3)), Math.cos(a) * r]; }), 0.02, 72, 6), ORO, { y: T[1] + 0.17, z: 0.04, mat: 'oro' });
    f.creta(0.036, { c: q.scuro, m: 'cuoio', k: 0.05 }).uovo('testa', [0, T[1] + 0.2, 0.03], [0.25, 0.2, 0.26]).uovo('testa', [0, T[1] - 0.02, 0.04], [0.6, 0.17, 0.6], { via: true, k: 0.01 }).fine();
    f.creta(0.034, { c: '#fff6e0', m: 'pelo', k: 0.03 }).filo('testa', [[0.2, T[1] + 0.26, 0.06], [0.28, T[1] + 0.5, 0.0], [0.34, T[1] + 0.56, -0.18], [0.34, T[1] + 0.42, -0.34]], [0.03, 0.075, 0.08, 0.015]).fine();
  },

  /** polena: sirena intagliata, il busto si allunga dalla coda, i capelli nascono dalla fronte e avvolgono le spalle */
  polena(f, q) {
    const P = '#f6bf95', OR = '#ffc43e', OR2 = '#eba528';
    f.osso('anca', 0, 0, 0).osso('busto', 0, 1.2, -0.05, 'anca').osso('testa', 0, 2.36, 0.12, 'busto').osso('braccioS', 0.27, 2.2, 0.08, 'busto').osso('manoS', 0.42, 1.93, 0.26, 'braccioS').osso('braccioD', -0.27, 2.2, 0.08, 'busto').osso('manoD', -0.42, 1.93, 0.26, 'braccioD').osso('extra', 0, 1.0, -0.45, 'busto');
    f.creta(0.07, { c: '#eccf98', k: 0.15 }).uovo('anca', [0, 0, 0], [1.15, 0.3, 1.1]).uovo('anca', [0.6, 0.02, 0.6], [0.5, 0.2, 0.4]).uovo('anca', [-0.7, 0.02, -0.4], [0.5, 0.22, 0.5]).uovo('anca', [0, -0.52, 0], [2, 0.5, 2], { via: true, k: 0.02 }).fine();
    const lato = (u: number, v: number): V => { const w = 0.92 * Math.pow(1 - u, 0.6) * (0.5 + 0.5 * v); return [w + 0.05, v * (1.05 + u * 0.4) - 0.05, -0.75 + u * 1.75 + v * 0.12]; };
    for (const s of [0, 1]) { f.p('anca', doppia(pelle(10, 7, (u, v) => lato(u, v)), 0.06), LEGNO, { mir: !!s, mat: 'legno' }); for (const [v, c, m, r] of [[0.5, q.base, 'legno', 0.055], [0.99, ORO, 'oro', 0.07]] as const) f.p('anca', tubo(Array.from({ length: 10 }, (_, i) => { const [x, y, z] = lato(i / 9, v); return [x + 0.04, y, z]; }), r, 20, 7), c, { mir: !!s, mat: m }); }
    f.creta(0.05, { c: LEGNO_S, m: 'legno', k: 0.06 }).filo('anca', [[0, -0.1, 0.98], [0, 0.7, 1.08], [0, 1.3, 1.2], [0, 1.52, 1.08], [0, 1.45, 0.92]], [0.12, 0.12, 0.12, 0.1, 0.05]).fine();
    // coda: esce dalla prua, si stringe in vita; pinna dietro
    f.creta(0.05, { c: q.base, m: 'scaglie', k: 0.12, morbido: 0.15 }).filo('busto', [[0, 0.75, -0.15], [0, 1.1, -0.02], [0, 1.4, 0.03], [0, 1.68, 0.04]], [0.42, 0.38, 0.3, 0.2]).filo('extra', [[0, 0.8, -0.3], [0, 0.85, -0.6], [0, 1.15, -0.8], [0, 1.45, -0.82]], [0.3, 0.2, 0.13, 0.09]).fine();
    f.creta(0.04, { c: q.chiaro, m: 'foglia', k: 0.05 }).filo('extra', [[0, 1.4, -0.82], [0.2, 1.62, -0.86], [0.42, 1.95, -0.92], [0.5, 2.12, -0.9]], [0.07, 0.085, 0.06, 0.01], { due: true }).filo('extra', [[0, 1.42, -0.82], [0.1, 1.65, -0.85], [0.17, 1.9, -0.9]], [0.07, 0.07, 0.01], { due: true }).fine();
    f.p('busto', tubo(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * 6.283; return [Math.cos(a) * 0.222, 1.66 + Math.cos(a * 2) * 0.02, 0.04 + Math.sin(a) * 0.21]; }), 0.034, 32, 7), ORO, { mat: 'oro' });
    // busto, spalle, collo e viso: un'unica pelle
    const T: V = [0, 2.68, 0.16], o: Viso = { w: 0.215, h: 0.29, d: 0.23, c: P, donna: true, iride: '#1fa3b8', ciglia: '#a8641a', mascella: 0.74, mento: 0.98, naso: { l: 0.026, w: 0.026, giu: -0.006 }, labbra: '#d14a58', spesse: 1.5, occhi: { x: 0.44, r: 0.068, tag: 0.2 }, cattivo: -0.05, sopra: 0.018, orecchie: 'no', fronte: 0.6 };
    viso(f, T, o, (k) => { k.cono('busto', [0, 2.2, 0.05], [0, 2.36, 0.09], 0.1, 0.07, { k: 0.08 }).cono('testa', [0, 2.34, 0.09], [0, 2.56, 0.11], 0.068, 0.068).uovo('busto', [0, 1.84, 0.05], [0.18, 0.2, 0.15], { k: 0.1 }).uovo('busto', [0, 2.08, 0.05], [0.215, 0.18, 0.15], { k: 0.1 }).uovo('busto', [0.1, 2.04, 0.14], [0.115, 0.11, 0.11], { due: true }).cono('busto', [0.03, 2.28, 0.04], [0.25, 2.19, 0.06], 0.05, 0.075, { due: true, k: 0.09 });
      k.uovo('braccioS', [0.265, 2.18, 0.07], [0.085, 0.095, 0.085], { due: true }).cono('braccioS', [0.27, 2.17, 0.08], [0.42, 1.93, 0.26], 0.068, 0.052, { due: true }).cono('manoS', [0.42, 1.93, 0.26], [0.2, 2.24, 0.62], 0.052, 0.04, { due: true }); });
    const m = f.creta(0.026, { c: P, m: 'pelle', k: 0.025 }); m.uovo('manoS', [0.165, 2.29, 0.66], [0.05, 0.075, 0.065], { due: true, rz: 0.4 }); for (let i = 0; i < 4; i++) m.filo('manoS', [[0.16, 2.32 - i * 0.028, 0.7], [0.11, 2.36 - i * 0.034, 0.75], [0.05, 2.375 - i * 0.034, 0.745]], [0.024, 0.017], { due: true, k: 0.012 }); m.filo('manoS', [[0.17, 2.34, 0.64], [0.13, 2.41, 0.65], [0.07, 2.44, 0.66]], [0.028, 0.02], { due: true }).fine();
    f.creta(0.034, { c: q.chiaro, m: 'scaglie', k: 0.04 }).uovo('busto', [0.1, 2.04, 0.15], [0.128, 0.12, 0.118], { due: true }).uovo('busto', [0, 1.98, 0.05], [0.225, 0.09, 0.165]).uovo('busto', [0, 2.24, 0.1], [0.4, 0.13, 0.3], { via: true, k: 0.02 }).fine();
    f.p('manoS', toro(0.058, 0.02, 14), ORO, { x: 0.255, y: 2.165, z: 0.53, rx: 0.9, ry: -0.6, specchio: true, mat: 'oro' }).p('busto', tubo([[-0.12, 2.32, 0.08], [-0.07, 2.22, 0.17], [0, 2.17, 0.2], [0.07, 2.22, 0.17], [0.12, 2.32, 0.08]], 0.013, 16, 5), ORO, { mat: 'oro' }).p('busto', sfera(0.04, 10), '#8ff0ff', { y: 2.15, z: 0.215 }, 0.7);
    // chioma: calotta attaccata al cranio, riga di lato, ciocche che partono dalla riga e scendono sulle spalle
    const h = capelli(f, T, o, OR, { gonfi: 0.055 });
    h.filo('testa', [[-0.05, 2.98, 0.24], [0.07, 2.95, 0.33], [0.19, 2.83, 0.3], [0.245, 2.66, 0.2], [0.235, 2.48, 0.16]], [0.055, 0.075, 0.075, 0.07, 0.06]).filo('testa', [[-0.05, 2.98, 0.24], [-0.14, 2.92, 0.3], [-0.225, 2.78, 0.25], [-0.25, 2.62, 0.17], [-0.235, 2.48, 0.14]], [0.055, 0.065, 0.065, 0.065, 0.06]);
    for (const s of [1, -1]) h.filo(['testa', 'busto', 'busto'], [[s * 0.235, 2.5, 0.15], [s * 0.3, 2.32, 0.17], [s * 0.27, 2.12, 0.23], [s * 0.34, 1.93, 0.19], [s * 0.29, 1.74, 0.21], [s * 0.35, 1.58, 0.16]], [0.07, 0.085, 0.085, 0.075, 0.06, 0.01]).filo(['testa', 'busto', 'busto'], [[s * 0.2, 2.62, 0.0], [s * 0.3, 2.35, -0.02], [s * 0.33, 2.1, -0.06], [s * 0.28, 1.85, -0.08], [s * 0.36, 1.62, -0.1]], [0.1, 0.11, 0.1, 0.08, 0.012], { c: OR2 });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.12; h.filo(['testa', 'busto', 'busto'], [[x, 2.75, -0.06], [x * 1.2, 2.45, -0.13], [x * 1.3 + 0.03, 2.15, -0.17], [x * 1.2 - 0.03, 1.85, -0.17], [x * 1.5, 1.5 + (i % 2) * 0.1, -0.16]], [0.12, 0.125, 0.115, 0.095, 0.015], { c: i % 2 ? OR : OR2 }); } h.fine();
    // diadema: cerchio che gira intorno alla chioma, coi rami di corallo saldati sopra
    const cer = (a: number): V => [Math.sin(a) * 0.275, 2.875 + 0.045 * Math.cos(a), 0.105 + Math.cos(a) * 0.29]; f.p('testa', tubo(Array.from({ length: 15 }, (_, i) => cer(-1.75 + i * 0.25)), 0.026, 30, 7), ORO, { mat: 'oro' });
    const c = f.creta(0.03, { c: q.chiaro, m: 'liscio', k: 0.02 }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, b = cer(a), H = 0.27 - Math.abs(i - 3) * 0.045, d: V = [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.22]; c.filo('testa', [s2(b, 0, 0.0, 0), s2(b, d[0] * H * 0.5 + 0.012 * (i % 2 ? 1 : -1), H * 0.55, d[2] * H * 0.5), s2(b, d[0] * H, H, d[2] * H)], [0.034, 0.028, 0.008]); if (i % 2) c.filo('testa', [s2(b, d[0] * H * 0.4, H * 0.45, d[2] * H * 0.4), s2(b, d[0] * H * 0.6 + 0.05, H * 0.72, d[2] * H * 0.6)], [0.022, 0.007]); } c.fine(); f.p('testa', sfera(0.036, 10), '#8ff0ff', { y: 2.925, z: 0.42 }, 0.6);
    // conchiglia a tromba, retta dalle mani, davanti alle labbra
    f.p('testa', giro([[0.0, 0], [0.032, 0.01], [0.05, 0.1], [0.075, 0.2], [0.13, 0.36], [0.235, 0.52], [0.275, 0.56], [0.255, 0.575], [0.2, 0.53], [0.1, 0.36]], 24), '#fff0dc', { y: 2.54, z: 0.42, rx: 1.42, mat: 'liscio' }).p('testa', tubo(Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = t * 15, r = 0.05 + 0.13 * t * t + 0.02, y = 0.05 + t * 0.36; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), 0.017, 60, 5), '#ff9f8a', { y: 2.54, z: 0.42, rx: 1.42, mat: 'liscio' });
  },

  /** funghetto dispettoso: corpo a pera, gambe tozze, cappello tutt'uno con la testa */
  fungacci(f, q) {
    f.osso('anca', 0, 0.3, 0).osso('busto', 0, 0.34, 0, 'anca').osso('testa', 0, 0.74, 0, 'busto').osso('braccioS', 0.22, 0.62, 0, 'busto').osso('manoS', 0.36, 0.48, 0.05, 'braccioS').osso('braccioD', -0.22, 0.62, 0, 'busto').osso('manoD', -0.36, 0.48, 0.05, 'braccioD').osso('gambaS', 0.13, 0.28, 0, 'anca').osso('gambaD', -0.13, 0.28, 0, 'anca').osso('extra', 0, 1, 0, 'testa');
    f.creta(0.04, { c: '#ffe9c8', m: 'pelle', k: 0.09, morbido: 0.08 }).uovo('busto', [0, 0.45, 0.0], [0.29, 0.25, 0.26]).cono('busto', [0, 0.5, 0], [0, 0.9, 0], 0.24, 0.2).cono('gambaS', [0.13, 0.32, 0], [0.15, 0.12, 0.02], 0.12, 0.09, { due: true }).uovo('gambaS', [0.155, 0.075, 0.075], [0.11, 0.075, 0.16], { due: true, c: '#a8754c' }).filo(['braccioS', 'manoS'], [[0.2, 0.64, 0], [0.33, 0.52, 0.03], [0.4, 0.42, 0.1]], [0.085, 0.062, 0.058], { due: true, k: 0.05 }).uovo('manoS', [0.415, 0.37, 0.12], [0.075, 0.08, 0.075], { due: true, k: 0.03 }).filo('manoS', [[0.4, 0.37, 0.16], [0.35, 0.37, 0.21]], [0.035, 0.026], { due: true, k: 0.02 }).filo('busto', [[0, 0.6, 0.23], [0, 0.61, 0.32]], [0.04, 0.05], { k: 0.03 }).filo('busto', [[0, 0.51, 0.235], [0.09, 0.535, 0.215]], [0.02, 0.014], { via: true, due: true, k: 0.015 }).macchia([0.16, 0.6, 0.2], 0.1, '#ff8f70', 0.6, true).macchia([0, 0.5, 0.25], 0.09, '#7a3030', 0.75).fine();
    f.creta(0.044, { c: q.base, m: 'pelle', k: 0.07 }).uovo('testa', [0, 0.98, -0.01], [0.62, 0.42, 0.6]).uovo('testa', [0, 0.58, 0], [0.8, 0.34, 0.8], { via: true, k: 0.06 }).uovo('testa', [0, 0.87, 0], [0.5, 0.1, 0.48], { c: '#f3c79a' }).fine();
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? 0.47 : 0.24, y = 0.98 + 0.42 * Math.sqrt(1 - (r / 0.62) ** 2); f.p('testa', sfera(0.1 - (i % 3) * 0.02, 10), '#fff6e0', { x: Math.cos(a) * r, y: y - 0.012, z: Math.sin(a) * r, sy: 0.35, rx: Math.sin(a) * r * 1.1, rz: -Math.cos(a) * r * 1.1, mat: 'pelle' }); }
    for (const s of [1, -1]) f.p('busto', sfera(0.066, 12), '#fffaf0', { x: s * 0.105, y: 0.7, z: 0.19, sz: 0.6, sy: 1.15 }, 0.3).p('busto', sfera(0.038, 10), '#2a1620', { x: s * 0.098, y: 0.69, z: 0.228, sz: 0.5, sy: 1.2 }).p('busto', sfera(0.013, 6), '#fff', { x: s * 0.098 + 0.014, y: 0.715, z: 0.25 }, 1).p('busto', tubo([[-0.07, -0.025, 0], [0, 0.012, 0.02], [0.07, 0.03, -0.02]], 0.02, 7, 5), '#8a4a2c', { x: s * 0.11, y: 0.79, z: 0.21, mir: s < 0, mat: 'pelo' });
    f.creta(0.036, { c: LEGNO, m: 'legno', k: 0.03 }).filo('manoD', [[-0.4, 0.36, -0.02], [-0.4, 0.37, 0.25], [-0.41, 0.4, 0.46]], [0.03, 0.036, 0.055]).fine(); f.p('manoD', sasso(0.12, 3), '#9aa0b5', { x: -0.41, y: 0.42, z: 0.52, mat: 'pietra' });
  },

  /** cinghiale da sfondamento: gobba di muscoli, criniera, zanne ricurve */
  cinghiale(f, q) {
    const P = '#8a5644', S = '#54302c';
    f.osso('anca', 0, 0.75, 0).osso('busto', 0, 0.8, 0, 'anca').osso('testa', 0, 1.0, 0.55, 'busto').osso('gambaS', 0.24, 0.68, 0.42, 'anca').osso('gambaD', -0.24, 0.68, 0.42, 'anca').osso('gambaS2', 0.23, 0.66, -0.5, 'anca').osso('gambaD2', -0.23, 0.66, -0.5, 'anca').osso('extra', 0, 0.95, -0.82, 'busto');
    f.creta(0.05, { c: P, m: 'pelo', k: 0.13, morbido: 0.12 }).uovo('busto', [0, 0.98, 0.28], [0.43, 0.48, 0.5]).uovo('busto', [0, 0.86, -0.35], [0.36, 0.38, 0.5]).uovo('busto', [0, 1.2, 0.2], [0.24, 0.32, 0.42]).cono('testa', [0, 0.98, 0.6], [0, 0.88, 0.98], 0.36, 0.26).cono('testa', [0, 0.86, 1.0], [0, 0.74, 1.4], 0.23, 0.15).uovo('testa', [0.16, 0.76, 1.02], [0.14, 0.13, 0.2], { due: true })
      .cono('gambaS', [0.24, 0.78, 0.4], [0.27, 0.42, 0.46], 0.2, 0.105, { due: true }).cono('gambaS', [0.27, 0.42, 0.46], [0.27, 0.14, 0.44], 0.1, 0.075, { due: true }).cono('gambaS2', [0.22, 0.78, -0.46], [0.26, 0.42, -0.58], 0.23, 0.11, { due: true }).cono('gambaS2', [0.26, 0.42, -0.58], [0.26, 0.14, -0.5], 0.1, 0.072, { due: true })
      .filo('testa', [[0.2, 1.22, 0.66], [0.32, 1.4, 0.6], [0.38, 1.52, 0.52]], [0.09, 0.08, 0.015], { due: true, k: 0.05, c: S }).filo('extra', [[0, 0.98, -0.78], [0, 1.06, -0.96], [0.05, 0.92, -1.08], [0.05, 0.76, -1.08]], [0.06, 0.035, 0.03, 0.06], { c: S, k: 0.05 }).uovo('testa', [0.17, 1.05, 0.96], [0.075, 0.055, 0.05], { due: true, via: true, k: 0.04 }).macchia([0, 0.6, 0], 0.5, '#5f3a34', 0.6).macchia([0, 0.8, 1.35], 0.28, '#c98573', 0.75).macchia([0.27, 0.2, 0.45], 0.24, S, 0.8, true).macchia([0.26, 0.2, -0.53], 0.24, S, 0.8, true).fine();
    f.creta(0.036, { c: '#cf8b78', m: 'pelle', k: 0.03 }).uovo('testa', [0, 0.735, 1.45], [0.17, 0.145, 0.07], { rx: 0.25 }).uovo('testa', [0.07, 0.74, 1.52], [0.036, 0.05, 0.05], { due: true, via: true, k: 0.02 }).fine();
    f.creta(0.044, { c: S, m: 'pelo', k: 0.04 }).filo('testa', [[0, 1.2, 0.86], [0, 1.44, 0.62], [0, 1.58, 0.35]], [0.06, 0.12, 0.13]).filo('busto', [[0, 1.52, 0.4], [0, 1.6, 0.15], [0, 1.42, -0.2], [0, 1.2, -0.6], [0, 1.02, -0.8]], [0.11, 0.13, 0.1, 0.07, 0.03]).fine(); for (let i = 0; i < 8; i++) f.p('busto', new THREE.ConeGeometry(0.055, 0.26, 6), S, { y: 1.68 - Math.pow(Math.max(0, i - 1), 1.4) * 0.05, z: 0.42 - i * 0.14, rx: -0.75, mat: 'pelo' });
    for (const [o, x, z] of [['gambaS', 0.27, 0.45], ['gambaD', -0.27, 0.45], ['gambaS2', 0.26, -0.49], ['gambaD2', -0.26, -0.49]] as [Osso, number, number][]) f.p(o, giro([[0, 0.13], [0.085, 0.12], [0.11, 0], [0, 0]], 10), INCHIOSTRO, { x, z: z + 0.02, sz: 1.15, mat: 'cuoio' });
    f.p('testa', tubo([[0.13, 0.7, 1.2], [0.25, 0.7, 1.3], [0.3, 0.86, 1.36], [0.26, 1.04, 1.32]], 0.046, 12, 8), '#fff3d6', { specchio: true, mat: 'liscio' }).p('testa', sfera(0.05, 11), '#fff6da', { x: 0.17, y: 1.05, z: 0.965, specchio: true }, 0.4).p('testa', sfera(0.03, 9), '#b01525', { x: 0.175, y: 1.045, z: 1.0, specchio: true }, 0.4).p('testa', tubo([[0.07, 1.06, 1.04], [0.16, 1.13, 1.02], [0.25, 1.17, 0.92]], 0.032, 8, 6), S, { specchio: true, mat: 'pelo' });
    // frontale d'acciaio e gualdrappa cucita che segue il dorso
    f.creta(0.036, { c: FERRO, m: 'metallo', k: 0.03 }).cono('testa', [0, 1.3, 0.74], [0, 0.98, 1.2], 0.11, 0.06).uovo('testa', [0, 0.86, 0.9], [0.24, 0.3, 0.42], { via: true, k: 0.02, rx: 0.5 }).fine(); f.p('testa', new THREE.ConeGeometry(0.055, 0.3, 10), ORO, { y: 1.36, z: 0.95, rx: 0.8, mat: 'oro' });
    f.creta(0.044, { c: q.base, m: 'stoffa', k: 0.1, morbido: 0.12 }).uovo('busto', [0, 0.88, -0.32], [0.4, 0.42, 0.42]).uovo('busto', [0, 1.02, 0.0], [0.4, 0.42, 0.3]).uovo('busto', [0, 0.42, -0.2], [0.8, 0.3, 0.9], { via: true, k: 0.02 }).uovo('busto', [0, 1, 0.42], [0.9, 0.9, 0.3], { via: true, k: 0.02 }).uovo('busto', [0, 1, -0.88], [0.9, 0.9, 0.3], { via: true, k: 0.02 }).fine();
  },

  /** corvo da guerra: petto in fuori, collo di piume, ali a tre file */
  corvi(f, q) {
    const N = '#3f3b63', N2 = '#5d5890';
    f.osso('anca', 0, 0.6, 0).osso('busto', 0, 0.6, 0, 'anca').osso('testa', 0, 0.88, 0.25, 'busto').osso('braccioS', 0.2, 0.76, 0.02, 'busto').osso('manoS', 0.7, 0.8, 0, 'braccioS').osso('braccioD', -0.2, 0.76, 0.02, 'busto').osso('manoD', -0.7, 0.8, 0, 'braccioD').osso('extra', 0, 0.6, -0.4, 'busto');
    f.creta(0.04, { c: N, m: 'scaglie', k: 0.1, morbido: 0.1 }).uovo('busto', [0, 0.6, 0.02], [0.27, 0.27, 0.42], { rx: -0.35 }).uovo('busto', [0, 0.64, 0.2], [0.24, 0.24, 0.22]).cono('testa', [0, 0.8, 0.22], [0, 0.98, 0.36], 0.18, 0.2).uovo('testa', [0, 1.02, 0.38], [0.215, 0.2, 0.24], { m: 'pelo' }).cono('extra', [0, 0.56, -0.3], [0, 0.55, -0.6], 0.15, 0.06).uovo('testa', [0.13, 1.05, 0.56], [0.075, 0.07, 0.06], { due: true, via: true, k: 0.03 }).macchia([0, 0.5, 0.25], 0.32, q.base, 0.95).filo('anca', [[0.1, 0.4, 0.0], [0.11, 0.24, 0.02]], [0.06, 0.03], { due: true }).fine();
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) f.p('anca', tubo([[s * 0.11, 0.25, 0.02], [s * 0.11 + (i - 1) * 0.05, 0.16, 0.1], [s * 0.11 + (i - 1) * 0.07, 0.1, 0.12]], 0.018, 6, 5), '#ffb02e', { mat: 'cuoio' });
    f.creta(0.026, { c: '#ffb02e', m: 'liscio', k: 0.02 }).filo('testa', [[0, 1.02, 0.55], [0, 1.03, 0.72], [0, 0.97, 0.86], [0, 0.89, 0.9]], [0.085, 0.07, 0.04, 0.008]).filo('testa', [[0, 0.95, 0.54], [0, 0.93, 0.68], [0, 0.915, 0.76]], [0.055, 0.04, 0.01], { c: '#d98a1c' }).fine();
    f.p('testa', sfera(0.066, 13), '#fff3c8', { x: 0.125, y: 1.05, z: 0.535, sz: 0.7, specchio: true }, 0.45).p('testa', sfera(0.036, 10), INCHIOSTRO, { x: 0.13, y: 1.05, z: 0.578, sz: 0.6, specchio: true }).p('testa', tubo([[0.05, 1.08, 0.6], [0.13, 1.13, 0.58], [0.21, 1.15, 0.5]], 0.024, 7, 5), N, { specchio: true, mat: 'pelo' });
    f.creta(0.034, { c: FERRO, m: 'metallo', k: 0.03 }).uovo('testa', [0, 1.09, 0.34], [0.24, 0.19, 0.26]).uovo('testa', [0, 0.93, 0.48], [0.4, 0.2, 0.4], { via: true, k: 0.015 }).fine(); f.creta(0.034, { c: q.chiaro, m: 'pelo', k: 0.03 }).filo('testa', [[0, 1.25, 0.42], [0, 1.38, 0.34], [0, 1.4, 0.16], [0, 1.28, 0.0]], [0.035, 0.07, 0.07, 0.012]).fine();
    // ali: avambraccio carnoso e penne una per una
    f.creta(0.036, { c: N2, m: 'scaglie', k: 0.05 }).filo(['braccioS', 'manoS'], [[0.14, 0.76, 0.06], [0.44, 0.82, 0.1], [0.72, 0.8, 0.08], [1.1, 0.8, 0.02]], [0.1, 0.075, 0.06, 0.02], { due: true }).fine();
    const pen = (L: number, w: number) => lama([[0, 0], [w, 0.12 * L], [w * 1.05, 0.7 * L], [0.02, L], [-w * 0.75, 0.75 * L], [-w * 0.7, 0.12 * L]], 0.012, 0.01);
    for (let i = 0; i < 5; i++) f.p('braccioS', pen(0.44 + i * 0.03, 0.075), i % 2 ? N : N2, { x: 0.18 + i * 0.12, y: 0.77, z: 0.03, rx: -1.571, ry: 0, rz: Math.PI + 0.06 * i, specchio: true, mat: 'foglia' }).p('braccioS', pen(0.24, 0.07), q.base, { x: 0.18 + i * 0.12, y: 0.8, z: 0.04, rx: -1.571, rz: Math.PI, specchio: true, mat: 'foglia' });
    for (let i = 0; i < 6; i++) f.p('manoS', pen(0.6 - Math.abs(i - 2.5) * 0.02, 0.07), i % 2 ? N : N2, { x: 0.76 + i * 0.07, y: 0.77, z: 0.03, rx: -1.571, rz: Math.PI + 0.25 + i * 0.22, specchio: true, mat: 'foglia' });
    for (let i = 0; i < 5; i++) f.p('extra', pen(0.52 - Math.abs(i - 2) * 0.05, 0.065), i % 2 ? N2 : N, { x: (i - 2) * 0.035, y: 0.56, z: -0.45, rx: -1.5, rz: Math.PI + (i - 2) * -0.2, mat: 'foglia' });
  },
};

/** mantello che nasce largo sulle spalle e si apre in pieghe */
export function manto(w: number, h: number, giu: number) { return doppia(pelle(18, 9, (u, v) => { const a = (u - 0.5) * 2, l = w * (0.62 + 0.4 * v); return [-a * l, -v * h * (1 - 0.05 * Math.cos(a * 9)) - a * a * 0.05 * (1 - v), a * a * giu * (1 - v) - 0.16 * v - Math.cos(a * 9 + 0.5) * 0.04 * v]; }), 0.012); }
/** arco ricurvo impugnato nella sinistra: due flettenti con le punte girate, corda, freccia incoccata */
function arco(f: Fig, p: Punti, L: number, c: string, m: 'legno' | 'oro', corda: string, luce: number, gemma?: string) {
  const [x, y, z] = p.M, k = f.creta(0.03, { c, m, k: 0.025 });
  for (const s of [1, -1]) { const P: number[][] = [[x, y, z], [x, y + s * L * 0.22, z + 0.035], [x, y + s * L * 0.62, z - 0.06], [x, y + s * L * 0.92, z - 0.2], [x, y + s * L, z - 0.13]]; f.p('polsoS', tubo(P.slice(0, 3), 0.032, 8, 7), c, { mat: m }).p('polsoS', tubo(P.slice(2), 0.022, 7, 6), c, { mat: m }).p('polsoS', sfera(0.032, 8), c, { x: P[2][0], y: P[2][1], z: P[2][2], mat: m }); }
  k.cono('polsoS', [x, y - 0.08, z], [x, y + 0.08, z], 0.042, 0.042, { c: CUOIO, m: 'corda' }).fine();
  f.p('polsoS', cil(luce ? 0.011 : 0.007, luce ? 0.011 : 0.007, L * 1.84, 5), corda, { x, y, z: z - 0.19, mat: 'corda' }, luce);
  if (gemma) f.p('polsoS', sfera(0.045, 12), gemma, { x, y: y + 0.12, z: z + 0.03 }, 0.8).p('polsoS', sfera(0.045, 12), gemma, { x, y: y - 0.12, z: z + 0.03 }, 0.8);
}
