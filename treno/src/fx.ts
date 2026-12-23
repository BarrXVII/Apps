import * as T from 'three';
import { Geo, MAT } from './geo';
/** Particelle: scintille (punti additivi), sbuffi e fiamme low poly, schegge con fisica, fulmini. */
const R = (a: number, b: number) => a + Math.random() * (b - a);
const NP = 2200, NS = 420, NK = 260, NF = 420;
interface Pt { x: number; y: number; z: number; vx: number; vy: number; vz: number; v: number; max: number; s: number; g: number; fr: number }
interface Sb extends Pt { rx: number; ry: number; wr: number; c0: T.Color; c1: T.Color; cresce: number; vento: number }
const nuovo = (): Pt => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 0, max: 1, s: 1, g: 0, fr: 0 });
const nuovoS = (): Sb => ({ ...nuovo(), rx: 0, ry: 0, wr: 0, c0: new T.Color(), c1: new T.Color(), cresce: 1, vento: 0 });
const D = new T.Object3D(), C = new T.Color();
class Pool { a: Sb[]; i = 0; m: T.InstancedMesh; constructor(sc: T.Scene, g: T.BufferGeometry, mat: T.Material, public n: number, ombra = false) { this.a = Array.from({ length: n }, nuovoS); this.m = new T.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.castShadow = ombra; this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); sc.add(this.m); } get() { this.i = (this.i + 1) % this.n; return this.a[this.i]; } }

export class Fx {
  private p: Pt[] = Array.from({ length: NP }, nuovo); private pi = 0; private pos = new Float32Array(NP * 3); private col = new Float32Array(NP * 3); private dim = new Float32Array(NP); private pc = new Float32Array(NP * 3);
  punti: T.Points<T.BufferGeometry, T.ShaderMaterial>; private sb: Pool; private fi: Pool; private sc: Pool;
  private bolt: { m: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; v: number; max: number }[] = [];
  luci: { l: T.PointLight; v: number; f: number }[] = []; scossa = 0; vento = 0;
  constructor(private s: T.Scene) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('color', new T.BufferAttribute(this.col, 3)); g.setAttribute('dim', new T.BufferAttribute(this.dim, 1));
    this.punti = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { px: { value: 1 } }, vertexShader: 'attribute float dim;attribute vec3 color;varying vec3 c;uniform float px;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=dim*px*1250./-m.z;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.7);float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*a*1.25+m*pow(a,4.)*.8,a*m*.75);}' }));
    this.punti.frustumCulled = false; this.punti.renderOrder = 5; s.add(this.punti);
    const bianco = (r: number, d: number, ruv: number) => new Geo().ico(r, 0xffffff, 0, 0, 0, { ruv, ombra: 0.18 }, d).geoS()!;
    this.sb = new Pool(s, bianco(1, 1, 0.45), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), NS);
    this.fi = new Pool(s, bianco(1, 0, 0.4), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), NF);
    this.sc = new Pool(s, new Geo().add(new T.TetrahedronGeometry(1), 0xffffff, 0, 0, 0, { ruv: 0.8, sy: 0.55, sz: 0.6 }).geoS()!, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), NK, true);
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); m.visible = false; m.frustumCulled = false; s.add(m); this.bolt.push({ m, v: 0, max: 1 }); }
    for (let i = 0; i < 3; i++) { const l = new T.PointLight(0xffaa55, 0, 24, 1.6); s.add(l); this.luci.push({ l, v: 0, f: 0 }); }
  }
  luce(x: number, y: number, z: number, c: number, f = 260, v = 0.35) { const o = this.luci.sort((a, b) => a.v - b.v)[0]; o.l.position.set(x, y, z); o.l.color.set(c); o.f = f; o.v = v; }
  scintilla(x: number, y: number, z: number, vx: number, vy: number, vz: number, vita: number, s: number, c: number, g = 14, fr = 0.6) { const i = this.pi = (this.pi + 1) % NP, p = this.p[i]; Object.assign(p, { x, y, z, vx, vy, vz, v: vita, max: vita, s, g, fr }); C.set(c); this.pc[i * 3] = C.r; this.pc[i * 3 + 1] = C.g; this.pc[i * 3 + 2] = C.b; }
  sbuffo(x: number, y: number, z: number, vx: number, vy: number, vz: number, vita: number, s: number, c0: number, c1 = c0, cresce = 2, vento = 1, g = -0.6) { const p = this.sb.get(); Object.assign(p, { x, y, z, vx, vy, vz, v: vita, max: vita, s, g, fr: 1.3, rx: R(0, 6), ry: R(0, 6), wr: R(-1, 1), cresce, vento }); p.c0.set(c0); p.c1.set(c1); }
  fiamma(x: number, y: number, z: number, vx: number, vy: number, vz: number, vita: number, s: number, c0 = 0xfff1a8, c1 = 0xd8341c, vento = 0.5) { const p = this.fi.get(); Object.assign(p, { x, y, z, vx, vy, vz, v: vita, max: vita, s, g: -5, fr: 1.6, rx: R(0, 6), ry: R(0, 6), wr: R(-4, 4), cresce: 0.6, vento }); p.c0.set(c0); p.c1.set(c1); }
  scheggia(x: number, y: number, z: number, vx: number, vy: number, vz: number, vita: number, s: number, c: number) { const p = this.sc.get(); Object.assign(p, { x, y, z, vx, vy, vz, v: vita, max: vita, s, g: 22, fr: 0.2, rx: R(0, 6), ry: R(0, 6), wr: R(-11, 11), cresce: 1, vento: 0.7 }); p.c0.set(c); p.c1.set(c); }
  sfera(n: number, f: (x: number, y: number, z: number, i: number) => void) { for (let i = 0; i < n; i++) { const a = R(0, 6.283), u = R(-0.2, 1), q = Math.sqrt(1 - u * u); f(Math.cos(a) * q, u, Math.sin(a) * q, i); } }
  esplosione(x: number, y: number, z: number, r: number, c: [number, number] = [0xfff1a8, 0xd8341c], detriti = 0x4a4350) {
    const k = r / 3;
    this.sfera(Math.round(16 * k + 6), (a, b, d) => this.fiamma(x + a * k, y + b * k, z + d * k, a * R(4, 11) * k, b * R(3, 11) * k, d * R(4, 11) * k, R(0.25, 0.6), R(0.45, 1.05) * k, c[0], c[1]));
    this.sfera(Math.round(9 * k), (a, b, d) => this.sbuffo(x + a * k, y + b, z + d * k, a * 4 * k, b * 5 + 1.5, d * 4 * k, R(0.7, 1.5), R(0.4, 0.8) * k, 0xe07a3c, 0x8a8494, 2));
    this.sfera(Math.round(22 * k), (a, b, d) => this.scintilla(x, y, z, a * R(6, 20) * k, b * R(6, 18) * k + 2, d * R(6, 20) * k, R(0.35, 0.95), R(0.1, 0.26), c[0]));
    this.sfera(Math.round(7 * k), (a, b, d) => this.scheggia(x, y, z, a * R(4, 12), b * 11 + 4, d * R(4, 12), R(0.7, 1.3), R(0.12, 0.32), detriti));
    this.polvere(x, z, r * 0.8, Math.round(9 * k)); this.scintilla(x, y + 0.4, z, 0, 0, 0, 0.16, 5.5 * k, c[1], 0); this.luce(x, y + 1.5, z, c[1], 240 * k, 0.35);
  }
  polvere(x: number, z: number, r: number, n: number, c = 0xf2f8ff) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-0.2, 0.2); this.sbuffo(x + Math.cos(a) * r * 0.4, 0.3, z + Math.sin(a) * r * 0.4, Math.cos(a) * r * R(2, 3.4), R(1.5, 4), Math.sin(a) * r * R(2, 3.4), R(0.45, 0.9), R(0.25, 0.5), c, c, 1.6, 1, 5); } }
  fulmine(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, w: number, vita: number, c = 0x8fe0ff, rami = 0) {
    const o = this.bolt.sort((p, q) => p.v - q.v)[0], A = new T.Vector3(a.x, a.y, a.z), B = new T.Vector3(b.x, b.y, b.z), L = A.distanceTo(B), n = Math.max(4, Math.min(18, Math.round(L * 1.1))), pts: T.Vector3[] = [];
    for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); if (i && i < n) { const j = L * 0.06 + 0.12; p.x += R(-j, j); p.y += R(-j, j); p.z += R(-j, j); } pts.push(p); }
    const pos: number[] = [], col: number[] = [], K = new T.Color(c), dir = B.clone().sub(A).normalize();
    for (const lato of [new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0).cross(dir).lengthSq() < 0.05 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)]) { const u = lato.clone().cross(dir).normalize(); if (u.lengthSq() < 0.1) continue; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = pts[i], q = pts[i + 1], e = u.clone().multiplyScalar(w * s), p1 = p.clone().add(e), q1 = q.clone().add(e); for (const [v, f] of [[p, 1], [q, 1], [p1, 0], [q, 1], [q1, 0], [p1, 0]] as [T.Vector3, number][]) { pos.push(v.x, v.y, v.z); if (f) col.push(1, 1, 1); else col.push(K.r * 0, K.g * 0.0, K.b * 0.0); } } }
    o.m.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.m.geometry = g; o.m.material.color.set(c); o.m.visible = true; o.v = o.max = vita;
    for (let i = 0; i < rami; i++) { const p = pts[1 + Math.floor(Math.random() * (n - 1))]; this.fulmine(p, { x: p.x + R(-3, 3), y: Math.max(0, p.y - R(1.5, 4)), z: p.z + R(-3, 3) }, w * 0.5, vita * 0.7, c); }
  }
  pulisci() { for (const p of this.p) p.v = 0; for (const q of [this.sb, this.fi, this.sc]) for (const p of q.a) p.v = 0; }
  aggiorna(dt: number, px: number) {
    this.punti.material.uniforms.px.value = px;
    for (let i = 0; i < NP; i++) { const p = this.p[i]; if (p.v <= 0) { this.dim[i] = 0; continue; } p.v -= dt; const f = Math.exp(-p.fr * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += (p.vx - this.vento * 0.45) * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.08 && p.g > 0) { p.y = 0.08; p.vy *= -0.35; } const k = Math.max(0, p.v / p.max); this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.dim[i] = p.s * Math.sqrt(k); this.col[i * 3] = this.pc[i * 3] * k; this.col[i * 3 + 1] = this.pc[i * 3 + 1] * k; this.col[i * 3 + 2] = this.pc[i * 3 + 2] * k; }
    for (const k of ['position', 'color', 'dim']) this.punti.geometry.attributes[k].needsUpdate = true;
    for (const [q, tipo] of [[this.sb, 0], [this.fi, 1], [this.sc, 2]] as [Pool, number][]) {
      for (let i = 0; i < q.n; i++) { const p = q.a[i]; if (p.v <= 0) { D.scale.setScalar(0); D.position.set(0, -50, 0); D.updateMatrix(); q.m.setMatrixAt(i, D.matrix); continue; }
        p.v -= dt; const f = Math.exp(-p.fr * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += (p.vx - this.vento * p.vento) * dt; p.y += p.vy * dt; p.z += p.vz * dt; const lim = p.s * 0.4; if (p.y < lim && p.g > 0) { p.y = lim; p.vy *= -0.4; p.wr *= 0.6; } p.rx += p.wr * dt; p.ry += p.wr * dt * 0.7;
        const k = 1 - Math.max(0, p.v / p.max), s = tipo === 2 ? p.s * Math.min(1, (1 - k) * 4) : p.s * (1 + (p.cresce - 1) * k) * Math.min(1, k * 9 + 0.25) * Math.pow(1 - k, tipo ? 0.7 : 0.5);
        D.position.set(p.x, p.y, p.z); D.rotation.set(p.rx, p.ry, 0); D.scale.setScalar(Math.max(0, s)); D.updateMatrix(); q.m.setMatrixAt(i, D.matrix); C.copy(p.c0).lerp(p.c1, tipo ? Math.min(1, k * 1.5) : k); q.m.setColorAt(i, C); }
      q.m.instanceMatrix.needsUpdate = true; q.m.instanceColor!.needsUpdate = true;
    }
    for (const b of this.bolt) if (b.m.visible) { b.v -= dt; if (b.v <= 0) b.m.visible = false; else b.m.material.opacity = (b.v / b.max) * R(0.55, 1); }
    for (const l of this.luci) { l.v = Math.max(0, l.v - dt); l.l.intensity = l.f * Math.min(1, l.v * 4); }
    this.scossa = Math.max(0, this.scossa - dt * 1.7);
  }
}
void MAT;
