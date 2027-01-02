/** Il volo dei dadi, visto dall'alto: x e y sul piano, z verso chi guarda. Tutto calcolato all'indietro dal risultato, così si fermano da soli sulla faccia giusta. */
import * as T from 'three';
export const SMUSSO = 0.14;
export interface Tiro { da: T.Vector3; a: T.Vector2; lato: number; faccia: T.Quaternion; storto: number; giro: number; bocca: T.Vector2 }
/** appena usciti sono piccoli come dentro la conca e crescono venendo verso chi guarda */
export const misura = (u: number) => { const g = Math.min(1, u / 0.24); return 0.4 + 0.6 * g * (2 - g); };
const Z = new T.Vector3(0, 0, 1), asse = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4();
const FINE_A = 0.76, FINE_B = 0.89, Q = Math.PI / 4;
/** quanto deve ancora rotolare: decelera, resta in bilico sullo spigolo, cade sulla faccia e si assesta */
const resto = (u: number, tutto: number) => { if (u < FINE_A) { const k = 1 - u / FINE_A; return Q + (tutto - Q) * (0.68 * k * k + 0.32 * k); } if (u < FINE_B) { const v = (u - FINE_A) / (FINE_B - FINE_A); return Q * (1 - v * v); } const v = Math.min(1, (u - FINE_B) / (1 - FINE_B)); return -0.13 * Math.sin(v * Math.PI) * (1 - v); };
/** quota della caduta e dei due rimbalzi, senza contare l'appoggio */
export const RIMBALZI = [0.26, 0.54, 0.72];
const quota = (u: number, z0: number) => { const [a, b, c] = RIMBALZI; if (u < a) return z0 * (1 - (u / a) ** 2); if (u < b) { const v = (u - a) / (b - a); return z0 * 0.42 * 4 * v * (1 - v); } if (u < c) { const v = (u - b) / (c - b); return z0 * 0.12 * 4 * v * (1 - v); } return 0; };
/** quanto sta alto il centro di un cubo smussato che tocca il piano con quell'orientamento */
export const appoggio = (q: T.Quaternion, lato: number) => { const e = m.makeRotationFromQuaternion(q).elements; return lato * ((0.5 - SMUSSO) * (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) + SMUSSO); };
export function volo(t: Tiro, u: number, pos: T.Vector3, q: T.Quaternion) {
  const dx = t.a.x - t.da.x, dy = t.a.y - t.da.y, L = Math.hypot(dx, dy) || 1, r = t.lato * 0.55, tutto = L / r, f = resto(u, tutto); asse.set(-dy / L, dx / L, 0);
  q1.setFromAxisAngle(asse, -f); q2.setFromAxisAngle(Z, t.storto); q.copy(q1).multiply(q2).multiply(t.faccia); const g = Math.max(0, 1 - u / 0.3); q2.setFromAxisAngle(Z, t.giro * g * g); q.premultiply(q2);
  // in aria si aprono dalla bocca verso le due corsie parallele: da terra in poi non si incrociano più
  const w = Math.max(0, 1 - u / RIMBALZI[0]), x0 = t.a.x - dx / L * resto(0, tutto) * r, y0 = t.a.y - dy / L * resto(0, tutto) * r, ap = w * w;
  pos.set(t.a.x - dx / L * f * r + (t.bocca.x - x0) * ap, t.a.y - dy / L * f * r + (t.bocca.y - y0) * ap, quota(u, t.da.z) + appoggio(q, t.lato));
}
