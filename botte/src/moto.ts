/** Il motorino: quello parcheggiato e il manubrio che vedi quando guidi. Più il bilanciere della palestra. */
import * as T from 'three';
const L = (c: number, e = 0) => new T.MeshLambertMaterial({ color: c, emissive: e, flatShading: true });
const agg = (g: T.Object3D, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
const cil = (a: number, b: number, h: number, n = 10) => new T.CylinderGeometry(a, b, h, n), bx = (x: number, y: number, z: number) => new T.BoxGeometry(x, y, z);
/** Guarda verso -Z, le ruote toccano terra a y = 0. */
export function motorino() {
  const g = new T.Group(), rosso = L(0xc8281a), nero = L(0x17171b), ferro = L(0x8c9096), panna = L(0xefe2c2), sella = L(0x3a2014), luce = new T.MeshBasicMaterial({ color: 0xffe9b0 }), stop = new T.MeshBasicMaterial({ color: 0xff2a14 });
  for (const z of [-0.62, 0.55]) { agg(g, new T.TorusGeometry(0.2, 0.062, 6, 14), nero, 0, 0.26, z, 0, Math.PI / 2); agg(g, cil(0.13, 0.13, 0.05), ferro, 0, 0.26, z, 0, 0, Math.PI / 2); }
  agg(g, bx(0.34, 0.07, 0.6), rosso, 0, 0.3, -0.05); agg(g, bx(0.3, 0.03, 0.5), nero, 0, 0.345, -0.05); // pedana
  agg(g, bx(0.4, 0.62, 0.06), rosso, 0, 0.62, -0.36, -0.22); agg(g, bx(0.12, 0.5, 0.03), panna, 0, 0.64, -0.4, -0.22); // scudo
  agg(g, bx(0.24, 0.1, 0.42), rosso, 0, 0.48, -0.64, 0.1); agg(g, cil(0.028, 0.028, 0.75, 6), ferro, 0, 0.62, -0.48, -0.25); // parafango e piantone
  agg(g, bx(0.36, 0.34, 0.62), rosso, 0, 0.54, 0.44); for (const x of [-0.2, 0.2]) agg(g, new T.IcosahedronGeometry(0.2, 1), rosso, x * 0.9, 0.5, 0.5).scale.set(0.55, 0.85, 1.35); agg(g, bx(0.3, 0.1, 0.7), sella, 0, 0.77, 0.36); agg(g, bx(0.26, 0.08, 0.24), sella, 0, 0.8, 0.6);
  agg(g, bx(0.1, 0.06, 0.03), stop, 0, 0.62, 0.77); agg(g, cil(0.035, 0.045, 0.36, 7), ferro, 0.19, 0.22, 0.62, Math.PI / 2); agg(g, bx(0.2, 0.13, 0.015), panna, 0, 0.45, 0.78);
  agg(g, cil(0.018, 0.018, 0.62, 6), ferro, 0, 0.99, -0.4, 0, 0, Math.PI / 2); for (const x of [-0.27, 0.27]) agg(g, cil(0.026, 0.026, 0.13, 7), nero, x, 0.99, -0.4, 0, 0, Math.PI / 2); agg(g, bx(0.22, 0.14, 0.16), rosso, 0, 0.98, -0.42); agg(g, cil(0.07, 0.07, 0.04), luce, 0, 0.98, -0.51, Math.PI / 2); agg(g, cil(0.055, 0.055, 0.012), panna, 0.3, 1.13, -0.38, Math.PI / 2 - 0.2);
  return g;
}
/** Manubrio visto da chi guida, nello spazio della camera delle mani. `lancetta` gira con la velocità. */
export function manubrioGuida() {
  const g = new T.Group(), rosso = L(0xc8281a), nero = L(0x17171b), ferro = L(0x9a9ea4), panna = L(0xefe2c2);
  agg(g, cil(0.011, 0.011, 0.5, 8), ferro, 0, 0, 0, 0, 0, Math.PI / 2); for (const x of [-0.245, 0.245]) { agg(g, cil(0.0165, 0.0165, 0.12, 8), nero, x, 0, 0, 0, 0, Math.PI / 2); agg(g, bx(0.1, 0.007, 0.012), ferro, x * 0.93, -0.006, -0.045, 0, x > 0 ? 0.2 : -0.2); agg(g, cil(0.005, 0.005, 0.15, 5), ferro, x * 0.72, 0.07, -0.02, 0, 0, x > 0 ? -0.35 : 0.35); agg(g, cil(0.042, 0.042, 0.01, 10), ferro, x * 0.86, 0.155, -0.02, Math.PI / 2 - 0.1); }
  agg(g, bx(0.17, 0.09, 0.13), rosso, 0, 0.005, -0.02); agg(g, cil(0.05, 0.055, 0.02, 14), nero, 0, 0.052, 0.005, 0.5); agg(g, cil(0.044, 0.044, 0.006, 14), panna, 0, 0.063, 0.011, 0.5);
  const perno = new T.Group(); perno.position.set(0, 0.067, 0.013); perno.rotation.x = 0.5; const lancetta = new T.Group(); agg(lancetta, bx(0.005, 0.003, 0.036), rosso, 0, 0.002, -0.014); perno.add(lancetta); g.add(perno);
  return { g, lancetta };
}
export function bilanciere() { const g = new T.Group(), f = L(0x9a9ea4), n = L(0x1c1c22), r = L(0xb01a14); agg(g, cil(0.017, 0.017, 1.1, 8), f, 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { agg(g, cil(0.13, 0.13, 0.035, 12), n, s * 0.37, 0, 0, 0, 0, Math.PI / 2); agg(g, cil(0.1, 0.1, 0.03, 12), r, s * 0.405, 0, 0, 0, 0, Math.PI / 2); } return g; }
