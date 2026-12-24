/** Il lato crudo: gocce che volano e macchiano, pozze che si allargano, getti dai monconi, brandelli e lente sporca. */
import * as T from 'three';
import { R, mondo, strato, CASA, IO, v3 } from './fisica';
import { caso } from './tex';

const tC = new T.Color(), NG = 340, NM = 900, NP = 200, NB = 90;
const fra = (a: number, b: number) => a + (b - a) * caso(), SU = new T.Vector3(0, 1, 0), AV = new T.Vector3(0, 0, 1);
interface Goccia { p: T.Vector3; v: T.Vector3; r: number; col: T.Color; viva: boolean; muro: number; n: T.Vector3 | null }
interface Macchia { p: T.Vector3; q: T.Quaternion; r: number; fin: number; vel: number; k: number }
interface Brandello { p: T.Vector3; v: T.Vector3; q: T.Quaternion; a: T.Vector3; s: T.Vector3; vita: number; muro: number; n: T.Vector3 | null; col: number; urti: number }
interface Getto { da: () => { p: T.Vector3; d: T.Vector3 } | null; t: number; tot: number; col: number; forza: number; f: number }

/** Carne tagliata: grumo irregolare. Il rumore dipende dal punto, così le facce restano attaccate. */
export function grumo(r: number, y = 1, det = 1, k = 0.25) {
  const g = new T.IcosahedronGeometry(r, det), p = g.getAttribute('position'), s = caso() * 50;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = p.getY(i), z = p.getZ(i), h = Math.sin(Math.round(x * 900) * 12.98 + Math.round(a * 900) * 78.2 + Math.round(z * 900) * 37.7 + s) * 43758.5; const f = 1 + (h - Math.floor(h) - 0.5) * 2 * k; p.setXYZ(i, x * f, a * f * y, z * f); }
  g.computeVertexNormals(); return g;
}
const mats = new Map<number, T.MeshPhongMaterial>();
/** Un materiale per tutta la carne: il colore sta nelle facce, così ogni moncone è un pezzo solo da disegnare. */
function carneMat(luce: number) {
  let m = mats.get(luce); if (!m) { m = new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 90, specular: 0x8a5a50, emissive: 0xffffff, emissiveIntensity: 0.12 + luce }); m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; mats.set(luce, m); } return m;
}
function fondi(l: [T.BufferGeometry, number, T.Matrix4][], luce: number) {
  const p: number[] = [], c: number[] = [], k = new T.Color(); for (const [ge, col, m] of l) { const g = ge.index ? ge.toNonIndexed() : ge; g.applyMatrix4(m); k.set(col); const a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); c.push(k.r, k.g, k.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, carneMat(luce)); return o;
}
const M4 = (x: number, y: number, z: number, rx = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)).setPosition(x, y, z);
export interface Tinta { sangue: number; carne: number; osso: number; luce: number }
/** Un moncone: carne viva, bordo di pelle strappata, osso rotto che spunta e brandelli che penzolano. `verso`: da che parte guarda il taglio. */
export function moncone(r: number, verso: 1 | -1, t: Tinta) {
  const c = t.carne, scuro = new T.Color(c).multiplyScalar(0.45).getHex(), os = t.osso, l: [T.BufferGeometry, number, T.Matrix4][] = [], giro = verso < 0 ? Math.PI : 0;
  const m = (ge: T.BufferGeometry, col: number, y: number, x = 0, z = 0, rx = 0, rz = 0) => l.push([ge, col, M4(x, y * verso, z, rx, rz)]);
  m(grumo(r * 1.04, 0.55, 1, 0.2), scuro, 0); m(grumo(r * 0.8, 0.6, 1, 0.3), c, r * 0.22); m(new T.CylinderGeometry(r * 0.2, r * 0.26, r * 1.1, 5), os, r * 0.6, 0, 0, giro, 0.12);
  for (let i = 0; i < 3; i++) m(new T.ConeGeometry(r * 0.1, r * fra(0.3, 0.6), 3), os, r * 1.25, Math.cos(i * 2.1) * r * 0.13, Math.sin(i * 2.1) * r * 0.13, giro);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + fra(-0.2, 0.2), h = r * fra(0.5, 1.4); m(new T.ConeGeometry(r * fra(0.12, 0.24), h, 3), i % 2 ? c : scuro, r * 0.1 + h * 0.35, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, Math.sin(a) * 0.5 * verso + giro, -Math.cos(a) * 0.5); }
  return fondi(l, t.luce);
}
/** Ferita aperta, da appoggiare sul corpo. */
export function squarcio(r: number, t: Tinta) { const o = fondi([[grumo(r, 1, 1, 0.35), new T.Color(t.carne).multiplyScalar(0.4).getHex(), M4(0, 0, 0)], [grumo(r * 0.62, 1, 0, 0.3), t.sangue, M4(0, 0, r * 0.55)]], t.luce); o.scale.set(1, 1.5, 0.55); return o; }

/** Quello che stava dentro: due anse che pendono dal taglio. */
export function budella(r: number, t: Tinta) {
  const l: [T.BufferGeometry, number, T.Matrix4][] = [], c = new T.Color(t.carne).lerp(new T.Color(0xe89a8a), t.luce ? 0.1 : 0.55); for (let k = 0; k < 3; k++) { const a = k * 2.3 + fra(0, 1), pt: T.Vector3[] = []; for (let i = 0; i < 7; i++) { const f = i / 6; pt.push(new T.Vector3(Math.cos(a + i * 0.9) * r * (0.35 + f * 0.75), r * (0.35 - f * (1.6 + k * 0.7) + 0.25 * Math.sin(i * 2 + k)), Math.sin(a + i * 0.9) * r * (0.3 + f * 0.6) + r * 0.35)); } l.push([new T.TubeGeometry(new T.CatmullRomCurve3(pt), 14, r * 0.15, 5), c.clone().multiplyScalar(0.75 + k * 0.15).getHex(), new T.Matrix4()]); }
  return fondi(l, t.luce);
}

/** Sagoma schizzata sul piano XY. `cola`: con le colature verso il basso, per i muri. */
function sagoma(cola: boolean) {
  const p: number[] = [], tri = (...v: number[]) => { for (let i = 0; i < 6; i += 2) p.push(v[i], v[i + 1], 0); };
  const n = 18, b = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, r = 0.84 + 0.045 * Math.sin(i * 2.1) + 0.09 * Math.sin(i * 0.9 + 1) + (i === 4 || i === 11 ? 0.28 : 0); return [Math.cos(a) * r, Math.sin(a) * r]; });
  b.forEach((q, i) => { const s = b[(i + 1) % n]; tri(0, 0, q[0], q[1], s[0], s[1]); });
  for (let i = 0; i < 7; i++) { const a = fra(0, 6.28), d = fra(1.1, 1.7), r = fra(0.05, 0.11), x = Math.cos(a) * d, y = Math.sin(a) * d, dx = Math.cos(a) * r * 2, dy = Math.sin(a) * r * 2; tri(x - dx, y - dy, x + dy * 0.5, y - dx * 0.5, x + dx, y + dy); tri(x - dx, y - dy, x + dx, y + dy, x - dy * 0.5, y + dx * 0.5); }
  if (cola) for (const [x, l] of [[-0.42, 1.5], [-0.12, 2.5], [0.2, 1.8], [0.47, 1.15]]) { const w = 0.055; tri(x - w, -0.2, x - w * 0.7, -l, x + w, -0.2); tri(x + w, -0.2, x - w * 0.7, -l, x + w * 0.7, -l); tri(x - w * 1.3, -l + 0.02, x, -l - 0.17, x + w * 1.3, -l + 0.02); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); return g;
}

export class Sangue {
  private g: T.InstancedMesh; private gocce: Goccia[] = []; private terra: T.InstancedMesh; private muri: T.InstancedMesh; private lt: Macchia[] = []; private lm: Macchia[] = []; private it = 0; private im = 0; private br: T.InstancedMesh; private lb: Brandello[] = []; private getti: Getto[] = [];
  private m4 = new T.Matrix4(); private s = new T.Vector3(); private q = new T.Quaternion(); private sporcoT = true; private sporcoM = true;
  constructor(private sc: T.Scene, public pieno: boolean) {
    const lucido = () => new T.MeshPhongMaterial({ color: 0xffffff, shininess: 70, specular: 0x4a3030, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const a = new T.OctahedronGeometry(1, 0); a.scale(0.5, 1.3, 0.5);
    this.g = new T.InstancedMesh(a, new T.MeshPhongMaterial({ flatShading: true, shininess: 80, specular: 0x886060 }), NG); this.terra = new T.InstancedMesh(sagoma(false), lucido(), NM); this.muri = new T.InstancedMesh(sagoma(true), lucido(), NP);
    this.br = new T.InstancedMesh(grumo(1, 0.7, 0, 0.35), new T.MeshPhongMaterial({ flatShading: true, shininess: 80, specular: 0x886060 }), NB);
    for (const m of [this.g, this.terra, this.muri, this.br]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color()); sc.add(m); } this.terra.receiveShadow = this.muri.receiveShadow = true; this.br.castShadow = true;
  }
  /** Quando e dove, tirando dritto, si sbatte contro un muro. */
  private davanti(p: T.Vector3, v: T.Vector3): [number, T.Vector3 | null] {
    const l = Math.hypot(v.x, v.z); if (l < 0.6) return [1e9, null]; const h = mondo.castRayAndGetNormal(new R.Ray(p, { x: v.x / l, y: 0, z: v.z / l }), 6, true, undefined, strato(IO, CASA));
    return h ? [h.timeOfImpact / l, v3(h.normal)] : [1e9, null];
  }
  private col(c: number) { return new T.Color(c).multiplyScalar(fra(0.6, 1.1)); }
  schizza(p: T.Vector3, n: number, col: number, o: { dir?: T.Vector3; v?: number; r?: number; su?: number; apri?: number } = {}) {
    if (!this.pieno) return; const v = o.v ?? 3, ap = o.apri ?? 0.6;
    for (let i = 0; i < n; i++) {
      const vel = new T.Vector3(fra(-1, 1), fra(-0.5, 1), fra(-1, 1)).multiplyScalar(ap * v * fra(0.3, 1)); if (o.dir) vel.addScaledVector(o.dir, v * fra(0.35, 1.25)); vel.y += (o.su ?? 0.8) * fra(0.3, 1.2);
      const [t, no] = this.davanti(p, vel), g: Goccia = { p: p.clone(), v: vel, r: (o.r ?? 0.02) * fra(0.5, 1.6), col: this.col(col), viva: true, muro: t, n: no }; let k = this.gocce.findIndex((x) => !x.viva); if (k < 0) k = this.gocce.length < NG ? this.gocce.length : (caso() * NG) | 0; this.gocce[k] = g; this.g.setColorAt(k, g.col);
    }
    if (this.g.instanceColor) this.g.instanceColor.needsUpdate = true;
  }
  macchiaTerra(x: number, z: number, r: number, col: T.Color, vel = 9) {
    if (!this.pieno) return; const i = this.it++ % NM, q = new T.Quaternion().setFromUnitVectors(AV, SU).premultiply(new T.Quaternion().setFromAxisAngle(SU, fra(0, 6.28)));
    this.lt[i] = { p: new T.Vector3(x, 0.028 + (i % 40) * 0.0002, z), q, r: r * 0.35, fin: r, vel, k: 1 }; this.terra.setColorAt(i, tC.copy(col).multiplyScalar(0.52)); this.terra.instanceColor!.needsUpdate = true; this.sporcoT = true;
  }
  private macchiaMuro(p: T.Vector3, n: T.Vector3, r: number, col: T.Color) {
    if (Math.abs(n.y) > 0.5) return; const i = this.im++ % NP, x = new T.Vector3().crossVectors(SU, n).normalize(); const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, SU, n));
    this.lm[i] = { p: p.clone().addScaledVector(n, 0.03 + (i % 30) * 0.0003), q, r, fin: r, vel: 0, k: 0.15 }; this.muri.setColorAt(i, tC.copy(col).multiplyScalar(0.62)); this.muri.instanceColor!.needsUpdate = true; this.sporcoM = true;
  }
  /** Pozza che si allarga piano sotto un corpo. */
  pozza(x: number, z: number, r: number, col: number) { this.macchiaTerra(x, z, r, new T.Color(col).multiplyScalar(0.8), 0.28); }
  brandelli(p: T.Vector3, n: number, col: number, osso: number, o: { dir?: T.Vector3; v?: number; r?: number } = {}) {
    if (!this.pieno) return; const v = o.v ?? 4;
    for (let i = 0; i < n; i++) { const vel = new T.Vector3(fra(-1, 1), fra(0, 1.1), fra(-1, 1)).multiplyScalar(v * 0.7); if (o.dir) vel.addScaledVector(o.dir, v * fra(0.3, 1)); const [t, no] = this.davanti(p, vel), bi = i % 4 === 3, r = (o.r ?? 0.045) * fra(0.5, 1.3); const k = this.lb.length < NB ? this.lb.length : (caso() * NB) | 0;
      this.lb[k] = { p: p.clone(), v: vel, q: new T.Quaternion().setFromEuler(new T.Euler(fra(0, 6), fra(0, 6), 0)), a: new T.Vector3(fra(-1, 1), fra(-1, 1), fra(-1, 1)).multiplyScalar(14), s: new T.Vector3(r * (bi ? 0.35 : 1), r * (bi ? 0.35 : 0.8), r * (bi ? 1.5 : 1.2)), vita: 26, muro: t, n: no, col, urti: 0 }; this.br.setColorAt(k, bi ? new T.Color(osso) : this.col(col)); }
    this.br.instanceColor!.needsUpdate = true;
  }
  getto(da: Getto['da'], sec: number, col: number, forza = 3) { if (this.pieno) this.getti.push({ da, t: sec, tot: sec, col, forza, f: 0 }); }
  aggiorna(dt: number, gr: number) {
    if (dt <= 0) return; const { m4, s, q } = this;
    for (const g of this.getti) { g.t -= dt; const k = Math.max(0, g.t / g.tot), polso = Math.max(0, Math.sin(g.t * 11)) ** 2; g.f += dt * (14 + 95 * polso) * (0.25 + k); const x = g.f >= 1 ? g.da() : null; if (g.f >= 1) { if (!x) g.t = 0; else this.schizza(x.p, Math.min(8, Math.floor(g.f)), g.col, { dir: x.d, v: g.forza * (0.35 + 0.65 * k) * (0.5 + 0.7 * polso), apri: 0.13, su: 0.3, r: 0.017 }); g.f %= 1; } }
    this.getti = this.getti.filter((g) => g.t > 0);
    this.gocce.forEach((g, i) => {
      if (g.viva) { g.v.y -= 9.8 * gr * dt; g.p.addScaledVector(g.v, dt); g.muro -= dt;
        if (g.p.y < 0.03) { g.viva = false; if (caso() < 0.6) this.macchiaTerra(g.p.x, g.p.z, g.r * fra(2.6, 5.5), g.col); }
        else if (g.muro <= 0 && g.n) { g.viva = false; if (g.p.y < 3) this.macchiaMuro(g.p, g.n, g.r * fra(2.4, 5), g.col); } else if (g.p.y > 9) g.viva = false; }
      if (g.viva) { q.setFromUnitVectors(SU, s.copy(g.v).normalize()); m4.compose(g.p, q, s.set(g.r, g.r * (1 + g.v.length() * 0.16), g.r)); } else m4.makeScale(0, 0, 0); this.g.setMatrixAt(i, m4);
    }); this.g.count = this.gocce.length; this.g.instanceMatrix.needsUpdate = true;
    if (this.sporcoT) { this.sporcoT = false; this.lt.forEach((x, i) => { if (x.fin - x.r > 0.002) { x.r += (x.fin - x.r) * (1 - Math.exp(-x.vel * dt)); this.sporcoT = true; } this.terra.setMatrixAt(i, m4.compose(x.p, x.q, s.set(x.r, x.r, 1))); }); this.terra.count = this.lt.length; this.terra.instanceMatrix.needsUpdate = true; }
    if (this.sporcoM) { this.sporcoM = false; this.lm.forEach((x, i) => { if (x.k < 0.99) { x.k += (1 - x.k) * (1 - Math.exp(-0.7 * dt)); this.sporcoM = true; } this.muri.setMatrixAt(i, m4.compose(x.p, x.q, s.set(x.r, x.r * (0.7 + 0.6 * x.k), 1))); }); this.muri.count = this.lm.length; this.muri.instanceMatrix.needsUpdate = true; }
    this.lb.forEach((b, i) => {
      if (b.vita > 0) { b.vita -= dt; if (b.urti < 4) { b.v.y -= 9.8 * gr * dt; b.p.addScaledVector(b.v, dt); b.muro -= dt; q.setFromAxisAngle(s.copy(b.a).normalize(), b.a.length() * dt); b.q.premultiply(q); if (b.muro <= 0 && b.n) { this.macchiaMuro(b.p, b.n, fra(0.08, 0.16), this.col(b.col)); b.v.reflect(b.n).multiplyScalar(0.25); b.muro = 1e9; } if (b.p.y < b.s.y * 0.6 + 0.02 && b.v.y < 0) { b.p.y = b.s.y * 0.6 + 0.02; b.v.y *= -0.3; b.v.x *= 0.5; b.v.z *= 0.5; b.a.multiplyScalar(0.4); if (b.urti++ < 2) this.macchiaTerra(b.p.x, b.p.z, fra(0.06, 0.13), this.col(b.col)); } } }
      this.br.setMatrixAt(i, m4.compose(b.p, b.q, s.copy(b.s).multiplyScalar(Math.max(0, Math.min(1, b.vita)))));
    }); this.br.count = this.lb.length; this.br.instanceMatrix.needsUpdate = true;
  }
  get quanto() { return { terra: this.lt.length, muri: this.lm.length, gocce: this.gocce.filter((g) => g.viva).length }; }
  butta() { for (const m of [this.g, this.terra, this.muri, this.br]) { this.sc.remove(m); m.geometry.dispose(); m.dispose(); } }
}

/** Schizzi sull'obiettivo: colano e svaniscono. Stanno sotto le scritte e lontano dal centro. */
export class Lente {
  private l: { m: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; t: number; tot: number; v: number }[] = []; private n = 0;
  constructor(private cam: T.PerspectiveCamera, sc: T.Object3D) { for (let i = 0; i < 12; i++) { const m = new T.Mesh(sagoma(i % 2 === 0), new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 50; m.visible = false; m.frustumCulled = false; sc.add(m); this.l.push({ m, t: 0, tot: 1, v: 0 }); } }
  sporca(k: number, col: number) {
    for (let i = 0; i < k; i++) { const x = this.l[this.n++ % 12], a = caso() * 6.28, d = fra(0.62, 0.95), h = Math.tan((this.cam.fov * Math.PI) / 360) * 0.3, w = h * this.cam.aspect; x.m.position.set(Math.cos(a) * d * w, Math.sin(a) * d * h, -0.3); x.m.scale.setScalar(h * fra(0.05, 0.15)); x.m.material.color.set(col).multiplyScalar(fra(0.4, 0.8)); x.t = x.tot = fra(1.6, 3.2); x.v = h * fra(0.02, 0.09); x.m.visible = true; }
  }
  aggiorna(dt: number) { for (const x of this.l) if (x.m.visible) { x.t -= dt; x.m.position.y -= x.v * dt; x.m.material.opacity = 0.82 * Math.min(1, (x.t / x.tot) * 1.8); if (x.t <= 0) x.m.visible = false; } }
  pulisci() { for (const x of this.l) x.m.visible = false; }
}
