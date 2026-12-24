/** Le pistole che si tengono in mano. Origine nell'impugnatura, Y in su, canna verso -X (la mano la porta in avanti). */
import * as T from 'three';
import type { IdFerro } from './ferri';

const lam = (c: number) => new T.MeshLambertMaterial({ color: c, flatShading: true });
const luc = (c: number, s = 40) => new T.MeshPhongMaterial({ color: c, specular: 0x8a8a90, shininess: s, flatShading: true });
export interface Modello { g: T.Group; /** scorre indietro a ogni colpo */ carrello?: T.Group; caricatore?: T.Group; /** si apre per ricaricare */ perno?: T.Group; tamburo?: T.Group; bocca: T.Vector3; espelle: T.Vector3; /** dove si appoggia la sinistra */ appoggio: T.Vector3 }
export function pistola(id: IdFerro): Modello {
  const g = new T.Group(), nero = luc(0x24252b), grigio = luc(0x555a63, 60), scuro = lam(0x121216), legno = lam(0x6a3a1e), acciaio = luc(0x9aa0a8, 80), ottone = luc(0xc89a3a, 60);
  const p = (o: T.Object3D, ge: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rz = 0) => { const k = new T.Mesh(ge, m); k.position.set(x, y, z); k.rotation.z = rz; o.add(k); return k; };
  const b = (x: number, y: number, z: number, sm = 0) => { const q = new T.BoxGeometry(x, y, z); if (sm) { const a = q.getAttribute('position'); for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setZ(i, a.getZ(i) * (1 - sm)); q.computeVertexNormals(); } return q; };
  const c = (r: number, r2: number, l: number, n = 8) => new T.CylinderGeometry(r, r2, l, n).rotateZ(Math.PI / 2);
  const guardia = (x: number, y: number) => { p(g, b(0.05, 0.005, 0.009), nero, x, y); p(g, b(0.005, 0.03, 0.009), nero, x - 0.024, y + 0.014, 0, -0.2); p(g, b(0.005, 0.02, 0.006), acciaio, x + 0.004, y + 0.017, 0, 0.3); };
  const M = (o: Partial<Modello> & Pick<Modello, 'bocca'>): Modello => ({ g, espelle: new T.Vector3(-0.03, 0.085, -0.02), appoggio: new T.Vector3(-0.018, -0.012, 0.03), ...o });
  if (id === 'pistola') {
    p(g, b(0.036, 0.1, 0.027), lam(0x1c1c20), 0.004, -0.004, 0, -0.12); for (const z of [-0.0142, 0.0142]) p(g, b(0.026, 0.075, 0.002), legno, 0.004, -0.004, z, -0.12); p(g, b(0.15, 0.02, 0.026), nero, -0.052, 0.057); guardia(-0.04, 0.02);
    const car = new T.Group(); g.add(car); p(car, b(0.175, 0.03, 0.029, 0.22), grigio, -0.055, 0.082); for (let i = 0; i < 5; i++) p(car, b(0.003, 0.022, 0.0305), scuro, 0.012 + i * 0.0055, 0.08); p(car, b(0.034, 0.008, 0.012), scuro, -0.045, 0.0945, -0.008); p(car, b(0.006, 0.007, 0.004), ottone, -0.135, 0.1); for (const z of [-0.006, 0.006]) p(car, b(0.006, 0.007, 0.004), scuro, 0.025, 0.1, z); p(g, c(0.007, 0.007, 0.012), scuro, -0.146, 0.082);
    const mag = new T.Group(); g.add(mag); p(mag, b(0.038, 0.01, 0.028), nero, 0.013, -0.058, 0, -0.12); p(mag, b(0.024, 0.09, 0.018), grigio, 0.004, -0.004, 0, -0.12); p(mag, c(0.005, 0.005, 0.02, 6), ottone, -0.002, 0.045); return M({ carrello: car, caricatore: mag, bocca: new T.Vector3(-0.155, 0.082, 0) });
  }
  if (id === 'revolver') {
    p(g, b(0.034, 0.08, 0.026), legno, 0.008, -0.01, 0, -0.22); p(g, b(0.04, 0.032, 0.03), legno, 0.02, -0.05, 0, -0.35); p(g, b(0.075, 0.05, 0.02), acciaio, -0.012, 0.062); p(g, b(0.012, 0.02, 0.008), scuro, 0.034, 0.1, 0, -0.6); guardia(-0.035, 0.018); p(g, c(0.011, 0.011, 0.17), acciaio, -0.135, 0.087); p(g, b(0.16, 0.009, 0.01), acciaio, -0.13, 0.1); p(g, c(0.007, 0.007, 0.12, 6), acciaio, -0.11, 0.07); p(g, b(0.012, 0.012, 0.004), ottone, -0.205, 0.108); p(g, c(0.007, 0.007, 0.004), scuro, -0.2205, 0.087); p(g, b(0.075, 0.008, 0.02), acciaio, -0.02, 0.104);
    const pe = new T.Group(); pe.position.set(-0.03, 0.055, 0.012); g.add(pe); const ta = new T.Group(); ta.position.set(0, 0.022, -0.012); pe.add(ta); p(ta, c(0.0235, 0.0235, 0.042, 9), acciaio); for (let i = 0; i < 6; i++) { const a = i * 1.047; p(ta, c(0.0055, 0.0055, 0.0435, 6), ottone, 0.001, Math.cos(a) * 0.0145, Math.sin(a) * 0.0145); p(ta, b(0.026, 0.006, 0.006), scuro, -0.01, Math.cos(a + 0.52) * 0.0225, Math.sin(a + 0.52) * 0.0225); } return M({ perno: pe, tamburo: ta, bocca: new T.Vector3(-0.225, 0.087, 0), espelle: new T.Vector3(-0.03, 0.05, 0.05) });
  }
  if (id === 'mitraglietta') {
    p(g, b(0.036, 0.1, 0.028), lam(0x1a1a1e), 0.004, -0.004, 0, -0.1); p(g, b(0.23, 0.05, 0.034), nero, -0.05, 0.075); p(g, b(0.17, 0.01, 0.02), scuro, -0.05, 0.103); guardia(-0.042, 0.022); p(g, c(0.013, 0.013, 0.07), scuro, -0.195, 0.08); for (let i = 0; i < 4; i++) p(g, c(0.0145, 0.0145, 0.006), grigio, -0.175 - i * 0.013, 0.08); p(g, b(0.09, 0.012, 0.014), grigio, 0.1, 0.062); p(g, b(0.012, 0.07, 0.014), grigio, 0.142, 0.036); p(g, b(0.008, 0.018, 0.005), ottone, -0.15, 0.112);
    const car = new T.Group(); g.add(car); p(car, b(0.045, 0.014, 0.004), acciaio, -0.04, 0.085, -0.0185); p(car, b(0.01, 0.014, 0.014), acciaio, -0.09, 0.109); const mag = new T.Group(); g.add(mag); p(mag, b(0.028, 0.17, 0.02), grigio, -0.002, -0.06, 0, -0.1); p(mag, b(0.034, 0.01, 0.026), scuro, 0.007, -0.148, 0, -0.1); return M({ carrello: car, caricatore: mag, bocca: new T.Vector3(-0.235, 0.08, 0), appoggio: new T.Vector3(-0.115, 0.045, 0) });
  }
  p(g, b(0.034, 0.085, 0.028), legno, 0.012, -0.012, 0, -0.35); p(g, b(0.05, 0.036, 0.032), legno, 0.032, -0.052, 0, -0.5); p(g, b(0.09, 0.05, 0.036), acciaio, -0.02, 0.062); guardia(-0.028, 0.02); for (const z of [-0.011, 0.011]) p(g, b(0.012, 0.018, 0.008), scuro, 0.02, 0.096, z, -0.6);
  const pe = new T.Group(); pe.position.set(-0.062, 0.05, 0); g.add(pe); for (const z of [-0.0145, 0.0145]) { p(pe, c(0.0145, 0.0145, 0.3, 9), nero, -0.15, 0.032, z); p(pe, c(0.0105, 0.0105, 0.003, 9), scuro, -0.301, 0.032, z); p(pe, c(0.0105, 0.0105, 0.004, 8), ottone, 0.0015, 0.032, z); } p(pe, b(0.28, 0.006, 0.008), acciaio, -0.15, 0.046); p(pe, b(0.13, 0.03, 0.044), legno, -0.09, 0.008); for (const x of [-0.05, -0.13]) p(pe, b(0.006, 0.032, 0.046), ottone, x, 0.008);
  return M({ perno: pe, bocca: new T.Vector3(-0.368, 0.082, 0), espelle: new T.Vector3(-0.05, 0.09, 0), appoggio: new T.Vector3(-0.16, 0.035, 0) });
}
/** Come si tengono: impugnatura vista dagli occhi, normale e con la mira. */
export const POSE: Record<IdFerro, { p: [number, number, number]; mira: [number, number, number]; due: boolean }> = {
  pistola: { p: [0.125, -0.175, -0.47], mira: [0, -0.112, -0.42], due: true }, revolver: { p: [0.13, -0.18, -0.46], mira: [0, -0.118, -0.42], due: true }, mitraglietta: { p: [0.135, -0.185, -0.4], mira: [0, -0.124, -0.36], due: true }, canne: { p: [0.14, -0.19, -0.36], mira: [0, -0.115, -0.33], due: true },
};
/** Fiammata: punte irregolari e un nucleo, mai due volte uguale. */
export class Vampa {
  g = new T.Group(); private punte: T.Mesh[] = []; private t = 0; private k = 1;
  constructor() { const m = [0xffc84a, 0xff8a1e, 0xfff2c0].map((c) => new T.MeshBasicMaterial({ color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); for (let i = 0; i < 11; i++) { const q = new T.Mesh(new T.ConeGeometry(0.012, 0.1, 3).translate(0, 0.05, 0), m[i % 3]); this.g.add(q); this.punte.push(q); } this.g.visible = false; }
  spara(k: number) { this.t = 0.055; this.k = k; this.g.visible = true; this.punte.forEach((q, i) => { const a = Math.random() * 6.28, ap = i < 4 ? 0.12 : 0.5 + Math.random() * 0.75, l = (i < 4 ? 1.1 + Math.random() * 0.8 : 0.35 + Math.random() * 0.75) * k; q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-Math.cos(ap), Math.sin(ap) * Math.cos(a), Math.sin(ap) * Math.sin(a))); q.scale.set(0.6 + Math.random() * k, l, 0.6 + Math.random() * k); }); }
  passo(dt: number) { if (!this.g.visible) return; this.t -= dt; if (this.t <= 0) this.g.visible = false; else this.g.scale.setScalar(0.6 + 0.4 * Math.min(1, this.t / 0.03) * this.k); }
}
/** Bossoli: cadono, rimbalzano, tintinnano e restano lì. */
export class Bossoli {
  private m: T.InstancedMesh; private l: { p: T.Vector3; v: T.Vector3; q: T.Quaternion; a: T.Vector3; s: number; fermo: boolean; r: number }[] = []; private i = 0; suona: () => void = () => {};
  constructor(sc: T.Scene) { this.m = new T.InstancedMesh(new T.CylinderGeometry(0.006, 0.0066, 0.024, 6), new T.MeshPhongMaterial({ color: 0xffffff, specular: 0xffe0a0, shininess: 60, flatShading: true }), 70); this.m.count = 0; this.m.frustumCulled = false; this.m.setColorAt(0, new T.Color()); sc.add(this.m); }
  fuori(p: T.Vector3, v: T.Vector3, id: IdFerro) { const k = this.i++ % 70; this.l[k] = { p: p.clone(), v: v.clone(), q: new T.Quaternion().random(), a: new T.Vector3().randomDirection().multiplyScalar(14 + Math.random() * 16), s: id === 'canne' ? 1.9 : id === 'revolver' ? 1.3 : 1, fermo: false, r: 0 }; this.m.setColorAt(k, new T.Color(id === 'canne' ? 0xb02a1c : 0xd8a83c)); this.m.instanceColor!.needsUpdate = true; }
  aggiorna(dt: number, gr: number) { const M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(); let mosso = false; this.l.forEach((x, i) => { if (x.fermo) return; mosso = true; x.v.y -= 9.8 * gr * dt; x.p.addScaledVector(x.v, dt); q.setFromAxisAngle(s.copy(x.a).normalize(), x.a.length() * dt); x.q.premultiply(q); if (x.p.y < 0.035 && x.v.y < 0) { x.p.y = 0.035; if (x.r++ < 1) this.suona(); if (x.v.y > -0.5 || x.r > 4) { x.fermo = true; x.q.setFromEuler(new T.Euler(Math.PI / 2, 0, Math.random() * 6)); } else { x.v.y *= -0.38; x.v.x *= 0.6; x.v.z *= 0.6; x.a.multiplyScalar(0.6); } } M.compose(x.p, x.q, s.setScalar(x.s)); this.m.setMatrixAt(i, M); }); if (mosso) { this.m.count = this.l.length; this.m.instanceMatrix.needsUpdate = true; } }
}
