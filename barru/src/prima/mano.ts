// Una mano vera: palmo, quattro dita con tre falangi, pollice opponibile, nocche e unghie.
// Forma base della SINISTRA (`q` = 1): dita verso -z, dorso verso +y, palmo verso -y, pollice verso +x.
// La destra (`q` = -1) è lo specchio. Il polso sta in POLSO.
import * as THREE from 'three';
import type { Kit } from '../render/models';

export interface Presa {
  /** quanto si chiude ogni dito, dall'indice al mignolo: 0 = teso, 1 = pugno */
  dita: [number, number, number, number];
  /** 0 = pollice aperto di lato, 1 = chiuso sopra le dita */
  pollice: number;
  /** stringe un manico che passa sotto il palmo: le dita e il pollice gli girano attorno */
  manico?: boolean;
  /** quanto si allargano le dita */
  apre?: number;
}
export const GRANDE = 1.22;
export const POLSO = new THREE.Vector3(0, 0, 0.052).multiplyScalar(GRANDE);
/** x e z dell'attacco, le tre falangi, lo spessore */
const DITA: [number, number, number, number, number, number][] = [
  [0.0335, -0.05, 0.043, 0.027, 0.021, 0.0122],
  [0.0115, -0.055, 0.047, 0.031, 0.022, 0.0126],
  [-0.0110, -0.051, 0.043, 0.028, 0.021, 0.0119],
  [-0.0320, -0.041, 0.034, 0.021, 0.018, 0.0104],
];
type P = [number, number, number];
const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Le articolazioni di un dito, dall'attacco alla punta, e le direzioni delle falangi. */
function dito(i: number, c: number, apre: number, q: number, manico = false) {
  const [x, z, a, b, d] = DITA[i], lato = (x > 0 ? x : x * 1.15) * apre * 9 * (1 - c * 0.8), punti: P[] = [[x * q, 0.004, z]], dir: P[] = [];
  let ang = 0.05;
  [a, b, d].forEach((l, n) => {
    ang += manico ? [0.7, 0.78, 0.66][n] * (1 + i * 0.03) : c * [1.42, 1.72, 1.05][n];
    const v: P = [Math.sin(lato) * q * Math.cos(ang), -Math.sin(ang), -Math.cos(ang) * Math.cos(lato)], o = punti[n];
    dir.push(v);
    punti.push([o[0] + v[0] * l, o[1] + v[1] * l, o[2] + v[2] * l]);
  });
  return { punti, dir, r: DITA[i][5] };
}
/** Dov'è la punta dell'indice (serve a chi scrive nell'aria). */
export const puntaIndice = (pr: Presa, q = 1) => new THREE.Vector3(...dito(0, pr.dita[0], pr.apre ?? 0, q).punti[3]).multiplyScalar(GRANDE);

export function mano(k: Kit, q: 1 | -1, pr: Presa, pelle: string): THREE.Group {
  const g = new THREE.Group(), pelleC = new THREE.Color(pelle), hex = (c: THREE.Color) => `#${c.getHexString()}`;
  const scura = hex(pelleC.clone().multiplyScalar(0.86)), unghia = hex(pelleC.clone().lerp(new THREE.Color('#ffe9dc'), 0.55));
  const S = (r: number, c: string, p: P, s: P) => {
    const m = k.sph(r, c, {}, 8) as THREE.Object3D;
    m.position.set(...p);
    m.scale.set(...s);
    g.add(m);
    return m;
  };
  // palmo: stretto al polso, largo e piatto alle nocche
  g.add(k.loft([
    { p: [0, 0, 0.066], w: 0.0275, d: 0.021, n: 2.4 },
    { p: [0, 0, 0.04], w: 0.031, d: 0.0225, n: 2.5 },
    { p: [0.001 * q, -0.001, 0.012], w: 0.041, d: 0.0225, n: 2.8 },
    { p: [0.001 * q, 0.001, -0.022], w: 0.0455, d: 0.02, n: 3 },
    { p: [0.001 * q, 0.003, -0.05], w: 0.0435, d: 0.0165, n: 3 },
    { p: [0.001 * q, 0.003, -0.06], w: 0.036, d: 0.011, n: 3 },
  ], pelle, undefined, { seg: 12 }));
  // il cuscinetto dalla parte del mignolo
  S(0.02, pelle, [-0.026 * q, -0.012, 0.018], [0.85, 0.7, 1.7]);
  for (let i = 0; i < 4; i++) {
    const { punti: n, dir, r } = dito(i, pr.dita[i], pr.apre ?? 0, q, pr.manico);
    const giu: P = [n[0][0] * 0.96, 0.002, n[0][2] + 0.016];
    g.add(k.loft([
      { p: giu, w: r * 0.95 },
      { p: n[0], w: r * 1.14 },
      { p: mix(n[0], n[1], 0.5), w: r * 1.0 },
      { p: mix(n[0], n[1], 0.88), w: r * 1.04 },
      { p: mix(n[1], n[2], 0.14), w: r * 1.02 },
      { p: mix(n[1], n[2], 0.55), w: r * 0.92 },
      { p: mix(n[1], n[2], 0.92), w: r * 0.94 },
      { p: mix(n[2], n[3], 0.3), w: r * 0.9 },
      { p: mix(n[2], n[3], 0.72), w: r * 0.84 },
      { p: n[3], w: r * 0.45 },
    ], pelle, undefined, { seg: 9 }));
    // nocca, appena più scura
    S(r * 0.95, scura, [n[0][0], 0.0085, n[0][2] + 0.004], [0.9, 0.62, 1]);
    // l'unghia sta sul dorso dell'ultima falange
    const v = new THREE.Vector3(...dir[2]), x = new THREE.Vector3(1, 0, 0), su = new THREE.Vector3().crossVectors(x, v).normalize();
    if (su.y * 1 + su.z * -Math.abs(v.y) < 0) su.negate();
    const c = new THREE.Vector3(...mix(n[2], n[3], 0.66)).addScaledVector(su, r * 0.62), m = S(r * 0.72, unghia, [c.x, c.y, c.z], [0.95, 0.42, 1.3]);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(su, v.clone().negate()).normalize(), su, v.clone().negate()));
  }
  // pollice: nasce dal polso con la sua eminenza, e chiudendosi passa sotto il palmo
  const o = pr.pollice, Q = (a: P): P => [a[0] * q, a[1], a[2]];
  const F = pr.manico, base = Q([0.018, -0.008, 0.034]), mcp = Q(F ? [0.047, -0.044, 0.01] : mix([0.055, -0.014, 0.0], [0.046, -0.03, -0.004], o)), ip = Q(F ? [0.041, -0.088, -0.01] : mix([0.071, -0.02, -0.031], [0.036, -0.054, -0.032], o)), cima = Q(F ? [0.024, -0.105, -0.038] : mix([0.078, -0.024, -0.058], [0.01, -0.062, -0.046], o));
  g.add(k.loft([
    { p: base, w: 0.016 },
    { p: mix(base, mcp, 0.45), w: 0.0195 },
    { p: mix(base, mcp, 0.92), w: 0.0158 },
    { p: mix(mcp, ip, 0.45), w: 0.0138 },
    { p: mix(mcp, ip, 0.92), w: 0.0145 },
    { p: mix(ip, cima, 0.4), w: 0.0142 },
    { p: mix(ip, cima, 0.8), w: 0.0115 },
    { p: cima, w: 0.006 },
  ], pelle, undefined, { seg: 9 }));
  const v = new THREE.Vector3(...cima).sub(new THREE.Vector3(...ip)).normalize();
  const su = new THREE.Vector3(q * (0.9 - 0.7 * o), 0.45 - 1.35 * o, -0.15 - 0.5 * o).addScaledVector(v, -new THREE.Vector3(q * (0.9 - 0.7 * o), 0.45 - 1.35 * o, -0.15 - 0.5 * o).dot(v)).normalize();
  const c = new THREE.Vector3(...mix(ip, cima, 0.6)).addScaledVector(su, 0.0092), m = S(0.0092, unghia, [c.x, c.y, c.z], [0.95, 0.4, 1.3]);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(su, v.clone().negate()).normalize(), su, v.clone().negate()));
  g.scale.setScalar(GRANDE);
  return g;
}
