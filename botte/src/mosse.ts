/** Come si muovono pugni, calci e cose tenute in mano, visti dagli occhi. Coordinate della camera delle mani. */
import * as T from 'three';
import type { IdColpo } from './combo';
import type { Presa } from './gesti';

type V3 = [number, number, number];
export interface StatoP { p: V3; r: V3; k: number }
/** Carica, colpo e dopo-colpo di ogni pugno. Sono per la destra: la sinistra è specchiata. */
export const PUGNI: Partial<Record<IdColpo, { su: StatoP; giu: StatoP; oltre?: StatoP }>> = {
  jab: { su: { p: [0.2, -0.13, -0.36], r: [0.6, 0.45, -0.75], k: 900 }, giu: { p: [0.045, -0.055, -0.78], r: [0.16, 0.24, -0.15], k: 2100 } },
  diretto: { su: { p: [0.29, -0.15, -0.27], r: [0.65, 0.5, -1.0], k: 800 }, giu: { p: [0.015, -0.06, -0.82], r: [0.18, 0.26, -0.1], k: 2000 } },
  ganciosx: { su: { p: [0.42, -0.1, -0.34], r: [0.25, 0.75, -0.5], k: 650 }, giu: { p: [0.02, -0.03, -0.6], r: [0.05, 1.28, -0.35], k: 1500 }, oltre: { p: [-0.2, -0.06, -0.5], r: [0.05, 1.6, -0.35], k: 700 } },
  ganciodx: { su: { p: [0.42, -0.1, -0.34], r: [0.25, 0.75, -0.5], k: 650 }, giu: { p: [0.02, -0.03, -0.6], r: [0.05, 1.28, -0.35], k: 1500 }, oltre: { p: [-0.2, -0.06, -0.5], r: [0.05, 1.6, -0.35], k: 700 } },
  montante: { su: { p: [0.21, -0.4, -0.36], r: [0.7, 0.15, -1.9], k: 420 }, giu: { p: [0.03, -0.02, -0.6], r: [1.25, 0.05, -2.75], k: 1200 }, oltre: { p: [0.0, 0.13, -0.52], r: [1.5, 0, -2.85], k: 500 } },
  cazzotto: { su: { p: [0.36, -0.1, -0.14], r: [0.75, 0.55, -1.1], k: 260 }, giu: { p: [0.0, -0.045, -0.76], r: [0.22, 0.3, -0.35], k: 1700 } },
  superman: { su: { p: [0.32, 0.02, -0.2], r: [0.5, 0.5, -0.9], k: 500 }, giu: { p: [0.0, -0.05, -0.86], r: [0.12, 0.2, -0.1], k: 1900 } },
};

// ---------- gamba ----------
/** t (0-1), caviglia, verso della punta del piede, verso della suola, verso del ginocchio, anca */
type TG = [number, V3, V3, V3, V3, V3];
const VIA: TG = [0, [0.2, -0.98, -0.2], [0, 0, -1], [0, -1, 0], [0, 0.3, -1], [0.17, -0.85, 0]];
const fine = (h: V3 = [0.17, -0.85, 0]): TG => [1, [0.2, -1, -0.24], [0, 0, -1], [0, -1, 0], [0, 0.3, -1], h];
export const CALCI: Partial<Record<IdColpo, TG[]>> = {
  frontale: [VIA, [0.24, [0.12, -0.44, -0.4], [0, 0.45, -1], [0, -0.7, -0.7], [0, 1, -0.3], [0.15, -0.66, -0.02]], [0.42, [0.03, -0.14, -0.92], [0.05, 1, 0.12], [0, 0.1, -1], [0.1, 1, 0.1], [0.12, -0.5, -0.2]], [0.56, [0.03, -0.15, -0.9], [0.05, 1, 0.05], [0, 0.05, -1], [0.1, 1, 0.1], [0.12, -0.5, -0.2]], [0.76, [0.14, -0.5, -0.42], [0, 0.3, -1], [0, -0.8, -0.6], [0, 1, -0.3], [0.15, -0.66, -0.02]], fine()],
  basso: [VIA, [0.22, [0.5, -0.5, -0.24], [0.2, -0.2, -1], [0.5, -0.8, 0.2], [0.7, 0.3, -1], [0.18, -0.7, -0.02]], [0.42, [0.06, -0.33, -0.8], [-0.75, -0.1, -0.7], [0.1, -1, 0.1], [0.6, 0.6, -0.6], [0.16, -0.62, -0.12]], [0.58, [-0.28, -0.36, -0.64], [-1, -0.1, 0], [0.1, -1, 0.1], [0.2, 0.7, -0.8], [0.12, -0.64, -0.12]], fine()],
  girato: [VIA, [0.26, [0.56, -0.3, -0.2], [0.4, 0, -1], [0.6, -0.5, 0.5], [0.7, 0.4, -0.8], [0.2, -0.56, -0.04]], [0.44, [0.08, -0.05, -0.78], [-0.75, 0.05, -0.75], [0.5, -0.2, 0.6], [0.7, 0.55, -0.4], [0.18, -0.44, -0.16]], [0.6, [-0.36, -0.1, -0.56], [-1, 0, 0.1], [0, -0.4, 0.9], [0.1, 0.8, -0.7], [0.1, -0.5, -0.14]], [0.8, [-0.1, -0.62, -0.46], [-0.4, -0.1, -1], [0, -1, 0.1], [0, 0.6, -0.8], [0.14, -0.74, -0.04]], fine()],
  volante: [VIA, [0.12, [0.16, -0.42, -0.44], [0, 0.45, -1], [0, -0.6, -0.8], [0, 1, -0.3], [0.2, -0.62, -0.05]], [0.22, [0.09, -0.2, -0.95], [0.14, 1, 0.12], [0, 0.1, -1], [0.3, 1, 0.1], [0.24, -0.5, -0.12]], [0.42, [0.11, -0.24, -0.92], [0.14, 1, 0.1], [0, 0.1, -1], [0.3, 1, 0.1], [0.24, -0.52, -0.12]], [0.7, [0.2, -0.62, -0.42], [0, 0.3, -1], [0, -0.8, -0.6], [0, 1, -0.3], [0.2, -0.7, -0.02]], fine()],
  ginocchiata: [VIA, [0.22, [0.18, -0.95, 0.04], [0, -0.2, -1], [0, -1, 0.2], [0, 0.4, -1], [0.16, -0.72, 0.12]], [0.45, [0.09, -0.66, -0.4], [0, -0.8, -0.6], [0, -0.6, 0.8], [0, 1, -0.7], [0.13, -0.52, -0.2]], [0.6, [0.1, -0.68, -0.38], [0, -0.8, -0.6], [0, -0.6, 0.8], [0, 1, -0.7], [0.13, -0.54, -0.18]], fine()],
  pestone: [VIA, [0.32, [0.1, 0.02, -0.46], [0, 1, -0.2], [0, -0.1, -1], [0.3, 1, 0], [0.18, -0.4, -0.06]], [0.5, [0.0, -0.05, -1.0], [0.06, 1, 0.05], [0, 0, -1], [0.3, 1, 0], [0.12, -0.42, -0.24]], [0.66, [0.0, -0.05, -0.98], [0.06, 1, 0.05], [0, 0, -1], [0.3, 1, 0], [0.12, -0.42, -0.24]], fine()],
};
const LC = 0.46, LS = 0.47, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), Y = new T.Vector3(0, 1, 0), m4 = new T.Matrix4();
const mesc = (l: TG[], t: number, i: 1 | 2 | 3 | 4 | 5, o: T.Vector3) => { let n = 0; while (n < l.length - 2 && t > l[n + 1][0]) n++; const A = l[n], B = l[n + 1], u = T.MathUtils.clamp((t - A[0]) / (B[0] - A[0]), 0, 1), e = u * u * (3 - 2 * u); return o.set(...A[i]).lerp(d.set(...B[i]), e); };
export class Gamba {
  g = new T.Group(); private coscia = new T.Group(); private stinco = new T.Group(); private piede = new T.Group(); /** punta del piede, per scintille e sangue */ punta = new T.Vector3(); mosse: { id: IdColpo; t: number; dur: number } | null = null;
  private pelli: T.Mesh[] = []; private puliti: Float32Array[] = [];
  constructor(faccia: (m: T.MeshLambertMaterial) => T.Material) {
    const mat = faccia(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })), nero = new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide });
    const anello = (an: [number, number, number, number, number][], n = 8) => { // y, raggio x, raggio z, spostamento z, colore
      const p: number[] = [], q: number[] = [], k = new T.Color(), v = (i: number, j: number) => { const [y, rx, rz, z] = an[i], g = ((j % n) / n) * 6.2832 + 0.39; return [Math.cos(g) * rx, y, Math.sin(g) * rz + z]; }; const tri = (x: number[], y: number[], z: number[], col: number) => { p.push(...x, ...z, ...y); k.set(col).multiplyScalar(0.9 + Math.abs(Math.sin(p.length * 7.13)) * 0.2); for (let i = 0; i < 3; i++) q.push(k.r, k.g, k.b); };
      for (let i = 0; i < an.length - 1; i++) for (let j = 0; j < n; j++) { tri(v(i, j), v(i + 1, j), v(i, j + 1), an[i][4]); tri(v(i, j + 1), v(i + 1, j), v(i + 1, j + 1), an[i][4]); }
      for (let j = 0; j < n; j++) { tri([0, an[0][0], an[0][3]], v(0, j), v(0, j + 1), an[0][4]); const u = an.length - 1; tri([0, an[u][0], an[u][3]], v(u, j + 1), v(u, j), an[u][4]); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); return g; };
    const J = 0x2f4468, J2 = 0x24365a, mette = (o: T.Group, g: T.BufferGeometry) => { const m = new T.Mesh(g, mat), k = new T.Mesh(g, nero); m.frustumCulled = k.frustumCulled = false; k.scale.set(1.035, 1.01, 1.035); o.add(m, k); this.pelli.push(m); this.puliti.push((g.getAttribute('color').array as Float32Array).slice()); };
    // origine in alto, il pezzo scende lungo -Y
    mette(this.coscia, anello([[0.05, 0.085, 0.09, 0, J], [-0.12, 0.092, 0.095, 0, J2], [-0.3, 0.076, 0.08, 0, J], [-0.43, 0.066, 0.07, 0.004, J2], [-0.49, 0.05, 0.055, 0, J]]));
    mette(this.stinco, anello([[0.03, 0.055, 0.06, 0, J2], [-0.06, 0.066, 0.07, 0.006, J], [-0.2, 0.062, 0.068, 0.012, J2], [-0.36, 0.056, 0.06, 0, J], [-0.42, 0.062, 0.066, 0, J2], [-0.435, 0.062, 0.066, 0, 0x4a628c], [-0.45, 0.04, 0.045, 0, 0xd8d0c0]]));
    // scarpa: la punta va verso -Z, la suola sotto
    const sc = new T.Group(), sez = (z: number, w: number, h: number) => [[-w, -0.045, z], [w, -0.045, z], [w * 0.92, h * 0.55 - 0.03, z], [w * 0.55, h - 0.03, z], [-w * 0.55, h - 0.03, z], [-w * 0.92, h * 0.55 - 0.03, z]], S = [sez(0.075, 0.036, 0.075), sez(0.05, 0.046, 0.11), sez(-0.02, 0.046, 0.112), sez(-0.09, 0.05, 0.072), sez(-0.16, 0.05, 0.056), sez(-0.205, 0.03, 0.038)], P: number[] = [], C: number[] = [], k = new T.Color();
    const tri = (x: number[], y: number[], z: number[], col: number) => { P.push(...x, ...z, ...y); k.set(col); for (let i = 0; i < 3; i++) C.push(k.r, k.g, k.b); };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const u = (j + 1) % 6, col = j === 0 ? 0x2a1c16 : j === 3 ? (i > 0 && i < 4 ? 0xe8dcc0 : 0x8c2418) : i === 4 ? 0xe8dcc0 : 0x9c2a1c; tri(S[i][j], S[i][u], S[i + 1][j], col); tri(S[i][u], S[i + 1][u], S[i + 1][j], col); }
    for (const [i, inv] of [[0, 1], [5, 0]]) for (let j = 1; j < 5; j++) inv ? tri(S[i][0], S[i][j + 1], S[i][j], 0x8c2418) : tri(S[i][0], S[i][j], S[i][j + 1], 0xe8dcc0);
    const gs = new T.BufferGeometry(); gs.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gs.setAttribute('color', new T.Float32BufferAttribute(C, 3)); gs.computeVertexNormals(); mette(sc, gs);
    const su = new T.Mesh(new T.BoxGeometry(0.108, 0.02, 0.285).translate(0, -0.053, -0.066), new T.MeshLambertMaterial({ color: 0xd8cbb0, flatShading: true })); sc.add(su); for (let i = 0; i < 6; i++) sc.add(new T.Mesh(new T.BoxGeometry(0.09, 0.008, 0.022).translate(0, -0.065, 0.05 - i * 0.045), new T.MeshLambertMaterial({ color: 0x6a5a48, flatShading: true }))); this.piede.add(sc);
    this.g.add(this.coscia, this.stinco, this.piede); this.g.visible = false;
  }
  sporca(k: number, col: number) { const q = new T.Color(col), x = new T.Color(); this.pelli.forEach((m, n) => { if (n === 0) return; const c = m.geometry.getAttribute('color'), p = m.geometry.getAttribute('position'); for (let i = 0; i < c.count; i += 3) if (Math.random() < k * (n === 2 ? 1 : p.getY(i) < -0.2 ? 0.7 : 0.25)) for (let j = i; j < i + 3; j++) { x.fromBufferAttribute(c, j).lerp(q, 0.6); c.setXYZ(j, x.r, x.g, x.b); } c.needsUpdate = true; }); }
  lava() { this.pelli.forEach((m, n) => { const c = m.geometry.getAttribute('color'); (c.array as Float32Array).set(this.puliti[n]); c.needsUpdate = true; }); }
  tira(id: IdColpo, dur: number) { this.mosse = { id, t: 0, dur }; }
  passo(dt: number) {
    const q = this.mosse; if (!q) { this.g.visible = false; return; } q.t += dt; const u = q.t / q.dur; if (u >= 1) { this.mosse = null; this.g.visible = false; return; } this.g.visible = true; const l = CALCI[q.id]!;
    const an = mesc(l, u, 1, new T.Vector3()), pun = mesc(l, u, 2, new T.Vector3()).normalize(), suo = mesc(l, u, 3, new T.Vector3()).normalize(), gi = mesc(l, u, 4, new T.Vector3()), h = mesc(l, u, 5, new T.Vector3());
    const L = Math.min(a.subVectors(an, h).length(), LC + LS - 0.01); a.normalize(); an.copy(h).addScaledVector(a, L); gi.addScaledVector(a, -gi.dot(a)).normalize(); const x = (LC * LC - LS * LS + L * L) / (2 * L), y = Math.sqrt(Math.max(0, LC * LC - x * x)), k = h.clone().addScaledVector(a, x).addScaledVector(gi, y);
    const osso = (o: T.Group, da: T.Vector3, v: T.Vector3) => { o.position.copy(da); b.subVectors(da, v).normalize(); c.crossVectors(gi, b).normalize(); d.crossVectors(c, b); m4.makeBasis(c, b, d); o.quaternion.setFromRotationMatrix(m4); }; osso(this.coscia, h, k); osso(this.stinco, k, an);
    const su = suo.negate(), z = pun.clone().negate(); su.addScaledVector(z, -su.dot(z)).normalize(); m4.makeBasis(c.crossVectors(su, z).normalize(), su, z); this.piede.quaternion.setFromRotationMatrix(m4); this.piede.position.copy(an); this.punta.copy(an).addScaledVector(pun, 0.12); void Y;
  }
}

// ---------- mani guidate: afferrare corpi, spingere, strappare ----------
/** Il palmo va in `p`, guarda verso `n`, le dita puntano a `f`. `c`: quanto stringe (0-1). */
export interface Guida { p: T.Vector3; n: T.Vector3; f: T.Vector3; c: number; gomito?: V3; k?: number; /** messa dalla pistola, non da una scena */ mia?: boolean }
export const guida = (p: T.Vector3, n: V3, f: V3, c = 0.7, gomito?: V3): Guida => ({ p, n: new T.Vector3(...n), f: new T.Vector3(...f), c, gomito });
/** Dita che si chiudono di `c`, pollice compreso. */
export function presaMano(c: number): Presa { return { dita: [0, 1, 2, 3].map((f) => [0.12 + 0.95 * c + f * 0.03, 0.22 + 1.15 * c, 0.15 + 0.65 * c]), apri: [0.12 - 0.1 * c, 0.04 - 0.03 * c, -0.05 + 0.04 * c, -0.14 + 0.1 * c], poll: [[-0.45 - 0.35 * c, 0.75 - 0.45 * c], [-0.05 - 0.1 * c, -0.1 - 0.5 * c], [-0.05, -0.1 - 0.4 * c]], m: new T.Matrix4() }; }
const PALMO = new T.Vector3(0, -0.034, -0.068);
/** Da palmo a polso: dove mettere la mano e come girarla. `sx`: la sinistra vive in uno spazio specchiato. */
export function polso(g: Guida, sx: boolean, pos: T.Vector3, q: T.Quaternion) {
  const y = g.n.clone().negate(), z = g.f.clone().negate(); if (sx) { y.x *= -1; z.x *= -1; } y.normalize(); z.addScaledVector(y, -z.dot(y)).normalize(); q.setFromRotationMatrix(m4.makeBasis(new T.Vector3().crossVectors(y, z), y, z)); pos.copy(PALMO).applyQuaternion(q).negate().add(sx ? a.set(-g.p.x, g.p.y, g.p.z) : g.p);
}
