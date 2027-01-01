// Visi: una testa sola, liscia, disegnata come un profilo umano (cranio, zigomi, mascella, mento) su cui crescono naso e labbra.
// Occhi, sopracciglia e bocca sono superfici che seguono la pelle: niente palline appoggiate e niente punte.
import * as THREE from 'three';
import type { Fig } from './figure';
import type { V } from './scultura';

/** L'espressione. Bocca: larga, curva (+ sorride), storta (un angolo più su), apre, denti.
 *  Occhi: palp cala la palpebra, piega la inclina (+ arrabbiato, - preoccupato), sotto alza quella di sotto.
 *  Sopracciglia: dentro e fuori spostano i due capi, arco le incurva; diversi alza solo quella destra */
interface Umore { larga: number; curva: number; storta?: number; apre?: number; denti?: boolean; palp: number; piega?: number; sotto?: number; pup?: number; dentro: number; fuori: number; arco: number; diversi?: number }
export const UMORI = {
  serio: { larga: 0.3, curva: -0.018, palp: 0.26, piega: 0.1, sotto: 0.15, dentro: -0.05, fuori: 0.01, arco: 0.02 },
  furbo: { larga: 0.29, curva: 0.05, storta: 0.045, palp: 0.22, piega: 0.05, sotto: 0.25, dentro: -0.01, fuori: 0.02, arco: 0.05, diversi: 0.07 },
  neutro: { larga: 0.27, curva: 0.0, palp: 0.26, dentro: 0.0, fuori: 0.0, arco: 0.05 },
  matto: { larga: 0.42, curva: 0.1, apre: 0.15, denti: true, palp: 0.0, pup: 0.8, dentro: 0.05, fuori: 0.05, arco: 0.07, diversi: 0.04 },
  fiero: { larga: 0.33, curva: 0.07, storta: 0.03, palp: 0.14, piega: 0.1, sotto: 0.2, dentro: -0.035, fuori: 0.045, arco: 0.045 },
  freddo: { larga: 0.25, curva: -0.008, palp: 0.3, piega: 0.05, dentro: -0.015, fuori: 0.05, arco: 0.03 },
  pauroso: { larga: 0.16, curva: -0.02, apre: 0.11, palp: 0.0, piega: -0.08, pup: 0.78, dentro: 0.13, fuori: -0.01, arco: 0.03 },
  furioso: { larga: 0.36, curva: -0.05, apre: 0.13, denti: true, palp: 0.2, piega: 0.3, sotto: 0.3, pup: 0.85, dentro: -0.11, fuori: 0.07, arco: 0.0 },
  sereno: { larga: 0.28, curva: 0.055, palp: 0.28, sotto: 0.1, dentro: 0.03, fuori: 0.0, arco: 0.06 },
} satisfies Record<string, Umore>;
export interface Viso {
  donna?: boolean; umore: keyof typeof UMORI; w: number; h: number; d: number; c: string; iride: string; ciglia: string;
  /** 0 = affilata, 1 = squadrata */ mascella: number; /** quanto sporge */ mento: number; /** larghezza del mento */ mentone?: number;
  naso: { l: number; w: number; /** + all'insù */ su?: number; gobba?: number }; labbra: string; carnose: number; bocca?: number;
  /** la forma è una sola per tutti (OCCHIO): qui solo l'altezza sul viso */ occhi: { y?: number }; sopra: number; arcata?: number; orecchie: 'umane' | 'grandi' | 'no'; guance?: string; rossore?: number;
  /** lentiggini, barba corta, nei: in unità di viso */ segni?: { x: number; y: number; rx: number; ry: number; c: string; a: number; due?: boolean }[];
  collo?: { collo: number; rCollo: number };
}
/** l'occhio, uguale per tutti: larghezza e altezza in metri, inclinazione, distanza dal centro */
const OCCHIO = { w: 0.053, h: 0.041, tag: 0.1, x: 0.45 };
const mo = THREE.MathUtils.lerp, liscio = THREE.MathUtils.smoothstep;

export function volto(f: Fig, T: V, o: Viso) {
  const { w, h, d } = o, U: Umore = UMORI[o.umore], donna = !!o.donna, M = o.mascella, nl = o.naso.l, nw = o.naso.w, su = o.naso.su ?? 0;
  const ey = o.occhi.y ?? -0.03, ex = OCCHIO.x * w, my = o.bocca ?? -0.585, g = (X: number, Y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((X - cx) / sx) ** 2) - ((Y - cy) / sy) ** 2);
  // ---- forma della testa: larghezza, profondità e centro a ogni altezza
  const sin = (Y: number) => Math.sqrt(Math.max(0, 1 - Y * Y)), E = 2.25;
  // sotto gli occhi il viso resta pieno e si chiude in tondo: mai a V, nemmeno nei più magri
  const tondo = (Y: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(Y), 2.5)), 1 / 2.1);
  const W = (Y: number) => w * (Y > 0 ? sin(Y) * mo(1, 0.97, Y) : tondo(Y) * mo(1, 0.8 + M * 0.14, liscio(-Y, 0.05, 0.95))), D = (Y: number) => d * sin(Y) * (Y > 0 ? 1 : mo(1, 0.84, -Y)), C = (Y: number) => T[2] + d * (Y > 0 ? -0.05 * Y : 0.27 * liscio(-Y, 0.15, 1));
  const rilievo = (X: number, Y: number) => {
    const A = Math.abs(X), n = -0.3 + su * 0.05;
    let z = -0.085 * g(A, Y, ex / w, ey, 0.25, 0.16) + (o.arcata ?? 0.03) * g(A, Y, 0.34, ey + 0.27, 0.34, 0.1) + 0.022 * g(A, Y, 0.5, -0.33, 0.34, 0.28);
    z += nl * (0.12 * g(X, Y, 0, ey - 0.1, 0.105 * nw, 0.2) + 0.19 * Math.exp(-((Math.abs(X) / (0.155 * nw)) ** 2.4) - (Math.abs(Y - n) / 0.125) ** 2.8) + 0.1 * g(A, Y, 0.17 * nw, n - 0.035, 0.085 * nw, 0.07) + (o.naso.gobba ?? 0) * g(X, Y, 0, ey - 0.12, 0.1 * nw, 0.09));
    z += 0.055 * g(X, Y, 0, my, 0.36, 0.17) - 0.028 * g(X, Y, 0, my - 0.15, 0.22, 0.05) + 0.13 * o.mento * g(X, Y, 0, -0.83, 0.36 * (o.mentone ?? 1), 0.17) - 0.02 * g(X, Y, 0, my + 0.13, 0.05, 0.06);
    return z * d;
  };
  const xy = (X: number, Y: number) => [X / w, (Y - T[1]) / h] as const;
  /** la pelle davanti a (x, y) */
  const zf = (x: number, y: number) => { const [X, Y] = xy(x, y), b = W(Y) || 1e-6, c = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / b), E)), 1 / E); return C(Y) + D(Y) * c + rilievo(X, Y) * liscio(c, 0.05, 0.45); };
  const q = f.grana > 1 ? 0.5 : 1, nu = Math.round(92 * q), nv = Math.round(74 * q), pos: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const s = i / nu * 2 - 1, a = Math.PI * (0.45 * s + 0.55 * s * s * s), Y = -Math.cos((j / nv) * Math.PI * 0.998 + 0.003), b = W(Y), S = Math.sin(a), K = Math.cos(a), x = b * Math.sign(S) * Math.pow(Math.abs(S), 2 / E), c = Math.sign(K) * Math.pow(Math.abs(K), 2 / E);
    pos.push(T[0] + x, T[1] + Y * h, K > 0 ? zf(x, T[1] + Y * h) : C(Y) + D(Y) * c);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const testa = new THREE.BufferGeometry(); testa.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); testa.setIndex(ix); testa.computeVertexNormals();
  const base = new THREE.Color(o.c), t = new THREE.Color(), caldo = new THREE.Color(o.guance ?? '#ee7f62'), ro = o.rossore ?? (donna ? 0.42 : 0.28);
  f.tinta('testa', testa, (x, y, z, c) => {
    const [X, Y] = xy(x, y), A = Math.abs(X), av = z > T[2] ? 1 : 0; c.copy(base);
    c.lerp(caldo, av * Math.min(0.6, ro * g(A, Y, 0.58, -0.3, 0.26, 0.17) + ro * 0.7 * g(X, Y, 0, -0.3, 0.17 * nw, 0.12)));
    for (const s of o.segni ?? []) c.lerp(t.set(s.c), av * s.a * g(s.due ? A : X, Y, s.x, s.y, s.rx, s.ry));
    // ombra morbida nell'orbita, sotto il naso e sotto il labbro
    const om = 1 - av * (0.16 * g(A, Y, ex / w * 0.9, ey + 0.12, 0.25, 0.09) + 0.12 * g(A, Y, 0.1 * nw, -0.385 + su * 0.05, 0.1 * nw, 0.03) + 0.1 * g(X, Y, 0, my - 0.14, 0.2, 0.05)); c.r *= om; c.g *= om * om; c.b *= om * om;
  }, 'pelle');
  // ---- strisce che seguono la pelle
  const lembo = (n: number, m: number, p: (u: number, v: number) => [number, number, number], colore: string, luce = 0) => {
    if (f.grana > 1) { n = Math.ceil(n * 0.55); m = Math.max(1, Math.ceil(m * 0.4)); }
    const P: number[] = [], I: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.push(...p(i / n, j / m));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
    const N = G.attributes.normal; let s = 0; for (let i = 0; i < N.count; i++) s += N.getZ(i); if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; G.setIndex(I); G.computeVertexNormals(); }
    f.p('testa', G, colore, { netto: true, mat: 'liscio' }, luce);
  };
  const pelleScura = (k: number) => t.copy(base).multiplyScalar(k).getStyle(), su1 = (v: number) => Math.sin(Math.PI * v);
  // ---- occhi
  for (const l of [1, -1]) {
    const ew = OCCHIO.w, eh = OCCHIO.h, cy = T[1] + ey * h, tag = OCCHIO.tag * ew, alto = l < 0 ? U.diversi ?? 0 : 0, pal = U.palp - alto * 1.6;
    const arc = (s: number, e: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), e)), 0.62);
    // s va dall'angolo interno (-1) a quello esterno (+1)
    const sopra = (s: number) => { const a = eh * arc(s, 2.1), b = eh * (1 - pal * 1.25) + (U.piega ?? 0) * eh * (s - 0.25), k = eh * 0.16, H = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - H * H * k * 0.25 + tag * s; }, sotto = (s: number) => -eh * 0.72 * (1 - (U.sotto ?? 0) * 0.55) * arc(s, 2.3) + tag * s;
    const zo = (x: number, y: number) => zf(x, y) + 0.0035 + d * 0.06 * Math.max(0, 1 - ((x - l * ex) / ew) ** 2 - ((y - cy) / (eh * 1.15)) ** 2);
    const Q = (s: number, v: number, z: number): [number, number, number] => { const x = l * (ex + s * ew), hi = Math.max(sopra(s), sotto(s)), y = cy + mo(sotto(s), hi, v); return [x, y, zo(x, y) + z]; };
    const se = (u: number) => -Math.cos(u * Math.PI);
    lembo(22, 8, (u, v) => Q(se(u), v, 0), '#fffdf8', 0.22);
    const ix0 = -0.05 * ew, iy = -eh * 0.02, ri = Math.min(eh * 0.86, ew * 0.6), cerchio = (r: number, cx: number, cyy: number, z: number, col: string, lu: number) => lembo(28, 5, (u, v) => { const a = u * 6.28319, xx = cx + Math.cos(a) * r * v, s = Math.max(-0.97, Math.min(0.97, xx / ew)), y = Math.max(sotto(s) + 0.0008, Math.min(Math.max(sotto(s), sopra(s)) - 0.0008, cyy + Math.sin(a) * r * v)), x = l * (ex + s * ew); return [x, cy + y, zo(x, cy + y) + z]; }, col, lu);
    cerchio(ri, ix0, iy, 0.0016, t.set(o.iride).multiplyScalar(0.5).getStyle(), 0.1); cerchio(ri * 0.86, ix0, iy, 0.003, o.iride, 0.3); cerchio(ri * 0.5 * (U.pup ?? 1), ix0, iy, 0.0044, '#170f1c', 0);
    const lx = l > 0 ? 1 : -1; cerchio(ri * 0.24, ix0 + lx * ri * 0.34, iy + ri * 0.36, 0.006, '#ffffff', 0.9);
    // bordo della palpebra: si assottiglia ai capi. Nelle donne è più scuro verso l'esterno
    const bo = donna ? 0.0098 : 0.0066, fi = donna ? 1.1 : 1.02;
    lembo(26, 3, (u, v) => { const s = mo(-1.0, fi, u), c = Math.max(-1, Math.min(1, s)), sp = bo * (0.25 + 0.75 * Math.pow(su1(Math.min(1, u * (donna ? 0.82 : 1))), 0.7)) * (u > 0.94 ? (1 - u) / 0.06 : 1), x = l * (ex + s * ew), y = cy + Math.max(sopra(c), sotto(c)) + (s > 1 ? (s - 1) * ew * 0.5 : 0) + (v - 0.3) * sp; return [x, y, zo(x, y) + 0.005 + 0.002 * su1(v)]; }, donna ? '#2c1822' : '#4a2c26');
    // piega sopra la palpebra e bordo di sotto, appena più scuri della pelle
    lembo(20, 2, (u, v) => { const s = mo(-0.8, 0.95, u), x = l * (ex + s * ew), y = cy + sopra(s) + eh * 0.3 + (v - 0.5) * 0.005 * su1(u); return [x, y, zf(x, y) + 0.0035]; }, pelleScura(0.72)); lembo(18, 2, (u, v) => { const s = mo(-0.75, 0.9, u), x = l * (ex + s * ew), y = cy + sotto(s) - (v - 0.2) * 0.0045 * su1(u); return [x, y, zo(x, y) + 0.003]; }, pelleScura(0.66));
    // sopracciglio: pieno vicino al naso, sottile fuori, staccato dall'altro
    lembo(24, 5, (u, v) => { const s = mo(-0.78, 1.28, u), sp = o.sopra * (0.35 + 0.65 * Math.min(1, u * 5)) * (1 - 0.78 * Math.pow(u, 1.7)), cu = h * (mo(U.dentro, U.fuori, u) + U.arco * Math.sin(Math.PI * Math.pow(u, 1.25)) + alto), x = l * (ex + s * ew), y = cy + eh * 0.95 + h * 0.085 + cu + (v - 0.5) * sp; return [x, y, zf(x, y) + 0.003 + sp * 0.34 * su1(v)]; }, o.ciglia);
  }
  // ---- bocca
  const bw = U.larga * w * (donna ? 1 : 1.12), ap = (U.apre ?? 0) * h, cu = (s: number) => T[1] + h * (my + U.curva * (s * s - 0.35) + (U.storta ?? 0) * s * 0.6), K = (s: number) => Math.pow(Math.max(0, 1 - s * s), 0.6);
  const alta = (s: number) => cu(s) + ap * 0.34 * K(s), bassa = (s: number) => cu(s) - ap * 0.66 * K(s), P = (s: number, y: number, z: number): [number, number, number] => [s * bw, y, zf(s * bw, y) + z], ca = o.carnose * h * 0.05, lab = t.set(o.labbra).getStyle(), labS = t.set(o.labbra).multiplyScalar(0.84).getStyle(), SE = (u: number) => -Math.cos(u * Math.PI);
  if (ap) {
    lembo(24, 8, (u, v) => { const s = SE(u); return P(s, mo(bassa(s), alta(s), v), 0.0035); }, '#5a1a26');
    lembo(20, 4, (u, v) => { const s = SE(u) * 0.7; return P(s, mo(bassa(s), mo(bassa(s), alta(s), 0.42), v) + 0.001, 0.005 + 0.003 * su1(v)); }, '#d9606a');
    if (U.denti) lembo(22, 3, (u, v) => { const s = SE(u) * 0.93; return P(s, mo(mo(alta(s), bassa(s), U.curva < 0 ? 0.48 : 0.4), alta(s), v), 0.007); }, '#fffaf0', 0.12);
    if (U.denti && U.curva < 0) lembo(20, 3, (u, v) => { const s = SE(u) * 0.84; return P(s, mo(bassa(s), mo(bassa(s), alta(s), 0.34), v), 0.007); }, '#fff3df', 0.08);
  }
  // labbra: due cuscinetti tondi che muoiono agli angoli, col piccolo arco al centro
  lembo(26, 6, (u, v) => { const s = SE(u), a = ca * 0.8 * K(s) * (1 - 0.3 * Math.exp(-((s / 0.16) ** 2))) * (1 - 0.25 * s * s); return P(s, alta(s) + a * v, 0.0035 + ca * 0.42 * su1(0.15 + v * 0.8) * K(s)); }, labS);
  lembo(26, 6, (u, v) => { const s = SE(u), a = ca * 1.15 * K(s) * (1 - 0.35 * s * s); return P(s, bassa(s) - a * v, 0.0035 + ca * 0.55 * su1(0.15 + v * 0.8) * K(s)); }, lab);
  if (!ap) lembo(26, 2, (u, v) => { const s = mo(-1.05, 1.05, u), c = Math.max(-1, Math.min(1, s)); return P(s, cu(c) + (v - 0.5) * 0.0075 * (0.35 + 0.65 * K(c)), 0.0062 + ca * 0.16 * K(c)); }, '#6b2a30');
  // ---- collo e orecchie, in creta, che entrano nella testa
  const k = f.creta(0.026, { c: o.c, m: 'pelle', k: 0.05, morbido: 0.06, chiara: true }), p = o.collo;
  if (p) k.cono('busto', [0, p.collo - 0.1, -0.02], [0, p.collo - 0.02, -0.01], p.rCollo * 1.3, p.rCollo * 1.05, { k: 0.06 }).cono('testa', [0, p.collo - 0.02, -0.01], [0, T[1] - 0.35 * h, T[2] - 0.16 * d], p.rCollo * 1.05, p.rCollo * 1.02, { k: 0.06 });
  if (o.orecchie !== 'no') {
    const G = o.orecchie === 'grandi' ? 1.45 : 1.08, e: V = [w * 0.985, T[1] - 0.1 * h, T[2] - 0.1 * d];
    k.uovo('testa', [e[0] + 0.01 * G, e[1] + 0.012 * G, e[2]], [0.026 * G, 0.058 * G, 0.042 * G], { due: true, ry: 0.55, k: 0.02 }).uovo('testa', [e[0] + 0.004 * G, e[1] - 0.04 * G, e[2] + 0.008], [0.02 * G, 0.026 * G, 0.022 * G], { due: true, k: 0.025 }).uovo('testa', [e[0] + 0.036 * G, e[1] + 0.014 * G, e[2] + 0.014], [0.016 * G, 0.036 * G, 0.022 * G], { due: true, via: true, ry: 0.55, k: 0.012 });
  }
  k.fine();
}
