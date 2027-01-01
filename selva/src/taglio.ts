/** Il taglio dell'ascia: un cuneo scavato davvero nel tronco, che si allarga a ogni colpo. Il guscio sparisce nello shader, il legno vivo è una forma a parte. */
import * as T from 'three';
import { Fig, type P3 } from './forme';
import { MATTE, vesti } from './scena';
const BUCO = `for (int i = 0; i < 3; i++) if (uTg[i].w > 0.0 && dot(vTg.xz, vTg.xz) < 1.0 && uTg[i].w * (uTg[i].z - dot(vTg.xz, uTg[i].xy)) - abs(vTg.y - uTy.x) > 0.006) discard; if (uTy.y * (uTy.x - vTg.y) > 0.006) discard;`;
/** Un cuneo: verso in cui entra, colpi presi qui, fin dove arriva e quanto è aperto. */
interface Cuneo { x: number; z: number; n: number; fondo: number; apre: number }
type Giro = [number, number][];
const giri = new Map<string, Giro>();
/** Il contorno del tronco a una certa altezza, preso dalla forma vera. */
export function contorno(g: T.BufferGeometry, y: number, N = 26): Giro {
  const k = `${g.uuid}${y.toFixed(3)}`, gia = giri.get(k); if (gia) return gia; const p = g.attributes.position.array as Float32Array, S: number[][] = [];
  for (let i = 0; i < p.length; i += 9) { const q: number[] = []; let fuori = false; for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, ax = p[i + a * 3], ay = p[i + a * 3 + 1], az = p[i + a * 3 + 2], by = p[i + b * 3 + 1]; if (ax * ax + az * az > 0.8) fuori = true; if (ay < y === by < y) continue; const t = (y - ay) / (by - ay); q.push(ax + (p[i + b * 3] - ax) * t, az + (p[i + b * 3 + 2] - az) * t); } if (!fuori && q.length === 4) S.push(q); }
  let cx = 0, cz = 0; for (const s of S) { cx += (s[0] + s[2]) / 2 / S.length; cz += (s[1] + s[3]) / 2 / S.length; }
  const R = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); let m = 0; for (const s of S) { const ex = s[2] - s[0], ez = s[3] - s[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const ox = s[0] - cx, oz = s[1] - cz, t = (ox * ez - oz * ex) / d, u = (ox * dz - oz * dx) / d; if (t > 0 && u >= -0.001 && u <= 1.001) m = Math.max(m, t); } return m; }), med = [...R].sort((a, b) => a - b)[N >> 1] || 0.3;
  const G: Giro = R.map((r, i) => { const a = (i / N) * Math.PI * 2, q = r < med * 0.6 || r > med * 1.4 ? med : r; return [cx + Math.cos(a) * q, cz + Math.sin(a) * q]; }); if (giri.size > 200) giri.clear(); giri.set(k, G); return G;
}
/** Tiene la parte del contorno con f ≥ 0. */
const taglia = (G: Giro, f: (q: [number, number]) => number): Giro => { const o: Giro = []; G.forEach((a, i) => { const b = G[(i + 1) % G.length], u = f(a), v = f(b); if (u >= 0) o.push(a); if (u >= 0 !== v >= 0) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
/** Una faccia di legno vivo, scheggiata: fuori l'alburno chiaro, dentro il durame. */
function faccia(f: Fig, G: Giro, y: (x: number, z: number) => number, su: number, c: [number, number, number], aspro: number) {
  if (G.length < 3) return; let cx = 0, cz = 0; for (const q of G) { cx += q[0] / G.length; cz += q[1] / G.length; } const V = (x: number, z: number, e: number): P3 => [x, y(x, z) - su * e, z], tri = (a: P3, b: P3, d: P3, k: number, l: [number, number, number]) => { const ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (ny * su > 0) f.tri(a, b, d, k, l); else f.tri(a, d, b, k, [l[0], l[2], l[1]]); };
  const B = G.map((q) => V(q[0], q[1], 0)), M = G.map((q) => { const k = 0.5 + f.r() * 0.2; return V(cx + (q[0] - cx) * k, cz + (q[1] - cz) * k, f.r() * aspro); }), C = V(cx, cz, aspro * 0.6); G.forEach((_, i) => { const j = (i + 1) % G.length, k = f.r() < 0.4 ? c[1] : c[0]; tri(B[i], B[j], M[j], k, [1.7, 1.7, 1.4]); tri(B[i], M[j], M[i], k, [1.7, 1.4, 1.4]); tri(M[i], M[j], C, f.r() < 0.5 ? c[1] : c[2], [1.4, 1.4, 1.1]); });
}
const TUTTO_TAGLIO = { grigio: 'taglio', bruno: 'taglio', chiaro: 'taglio', vivo: 'taglio' } as const;
const nuova = (s: number, v: number) => { const f = new Fig(s, v); f.modo = TUTTO_TAGLIO; return f; };
const legno = (b: boolean): [number, number, number] => (b ? [0xf0dcb0, 0xe4c78f, 0xd0ab70] : [0xe2b473, 0xcf9c58, 0xb87f42]);
export class Taglio {
  n = 0; m: T.Mesh; private vivo: T.Mesh; private cunei: Cuneo[] = []; private u = { uTg: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uTy: { value: new T.Vector2(0, 0) } }; piega = { value: new T.Vector3() }; private G: Giro;
  /** y: altezza del taglio nelle misure dell'albero; q: dove è stato colpito, per chi entra dopo. */
  constructor(private sc: T.Scene, private geo: T.BufferGeometry, readonly y: number, M: T.Matrix4, readonly q: { x: number; y: number; z: number }, private betulla: boolean) {
    this.G = contorno(geo, y); this.u.uTy.value.x = y; this.m = this.fai(geo, this.u.uTy); this.vivo = new T.Mesh(new T.BufferGeometry(), this.pelle(this.u.uTy, true)); /* niente ombra qui: il legno fresco deve staccare dalla corteccia */ this.vivo.receiveShadow = false; this.vivo.frustumCulled = false; this.m.add(this.vivo); this.m.matrixAutoUpdate = false; this.m.matrix = M; sc.add(this.m);
  }
  /** Il legno appena tagliato prende più luce del cielo: resta chiaro anche dal lato in ombra, ma di notte è buio. */
  private pelle(uTy: { value: T.Vector2 }, fresco = false) { return vesti(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }), 'albero', (s) => { s.uniforms.uPiega = this.piega; s.uniforms.uTg = this.u.uTg; s.uniforms.uTy = uTy; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uPiega; varying vec3 vTg;').replace('#include <project_vertex>', 'vTg = position; transformed.xz += uPiega.xy * pow(max(position.y, 0.0) * uPiega.z, 2.0);\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTg; uniform vec4 uTg[3]; uniform vec2 uTy;').replace('#include <clipping_planes_fragment>', BUCO).replace('#include <lights_lambert_fragment>', `if (!gl_FrontFacing) { /* il guscio visto da dentro è legno, mai vuoto; le foglie restano a una faccia */ if (dot(vTg.xz, vTg.xz) > 1.0 || abs(vTg.y - uTy.x) > 1.6) discard; diffuseColor.rgb = vec3(0.4, 0.23, 0.1); }\n#include <lights_lambert_fragment>`); if (fresco) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vec3(4.6, 3.9, 2.9);'); }, fresco ? 'taglio-fresco' : 'taglio'); }
  private fai(g: T.BufferGeometry, uTy: { value: T.Vector2 }) { const m = new T.Mesh(g, this.pelle(uTy)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
  /** Altri colpi, da un lato (dx, dz nelle misure dell'albero): si allarga il cuneo di quel lato, o se ne apre un altro. */
  colpi(n: number, serve: number, dx: number, dz: number) {
    const v = n - this.n; this.n = n; if (v <= 0) return; let c = this.cunei.reduce<Cuneo | null>((m, q) => (!m || q.x * dx + q.z * dz > m.x * dx + m.z * dz ? q : m), null); if (!c || (c.x * dx + c.z * dz < 0.55 && this.cunei.length < 3)) { c = { x: dx, z: dz, n: 0, fondo: 0, apre: 0 }; this.cunei.push(c); } c.n += v;
    this.cunei.forEach((q, i) => { let a = 1e9, b = -1e9; for (const [x, z] of this.G) { const s = x * q.x + z * q.z; a = Math.min(a, s); b = Math.max(b, s); } const d = (b - a) * Math.min(0.84, 0.13 + 0.71 * (q.n / serve)); q.fondo = a + d; q.apre = Math.max(0.075, Math.min(0.24, d * 0.42)) / d; this.u.uTg.value[i].set(q.x, q.z, q.fondo, q.apre); }); this.scava();
  }
  private facce(f: Fig, su: boolean, giu: boolean) { for (const q of this.cunei) { const G = taglia(this.G, ([x, z]) => q.fondo - x * q.x - z * q.z), h = (x: number, z: number) => q.apre * Math.max(0, q.fondo - x * q.x - z * q.z); if (su) faccia(f, G, (x, z) => this.y + h(x, z), -1, legno(this.betulla), 0.03); if (giu) faccia(f, G, (x, z) => this.y - h(x, z), 1, legno(this.betulla), 0.03); } }
  private scava() { const f = nuova(31 + this.n, 0.16); this.facce(f, true, true); this.vivo.geometry.dispose(); this.vivo.geometry = f.geo(); }
  /** Il pezzo di legno che teneva ancora, strappato. */
  private strappo(su: number) { const f = nuova(77, 0.2); let G = this.G; for (const q of this.cunei) G = taglia(G, ([x, z]) => x * q.x + z * q.z - q.fondo); if (G.length > 2) { const c = legno(this.betulla); faccia(f, G, () => this.y, su, [c[1], c[2], c[0]], 0); let cx = 0, cz = 0; for (const q of G) { cx += q[0] / G.length; cz += q[1] / G.length; } for (let i = 0; i < 9; i++) { const q = G[Math.floor(f.r() * G.length)], k = f.r() * 0.85, x = cx + (q[0] - cx) * k, z = cz + (q[1] - cz) * k, h = 0.06 + f.r() * 0.16; f.asta([x, this.y - su * 0.02, z], [x + (f.r() - 0.5) * 0.05, this.y + su * h, z + (f.r() - 0.5) * 0.05], 0.022 + f.r() * 0.02, 0.001, 4, c[Math.floor(f.r() * 3)]); } } const m = new T.Mesh(f.geo(), this.pelle({ value: new T.Vector2(this.y, 0) }, true)); m.castShadow = m.receiveShadow = true; return m; }
  /** L'albero si stacca: restituisce il ceppo, e questa forma diventa la parte che cade. */
  cade(): T.Mesh {
    const p = this.geo.attributes.position, c = this.geo.attributes.color, t = this.geo.attributes.tes, P: number[] = [], C: number[] = [], F: number[] = []; for (let i = 0; i < p.count; i += 3) { let si = false, den = true; for (let j = i; j < i + 3; j++) { if (p.getY(j) < this.y) si = true; if (Math.hypot(p.getX(j), p.getZ(j)) > 1) den = false; } if (!si || !den) continue; for (let j = i; j < i + 3; j++) { P.push(p.getX(j), p.getY(j), p.getZ(j)); C.push(c.getX(j), c.getY(j), c.getZ(j)); F.push(t.getX(j), t.getY(j), t.getZ(j)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('tes', new T.Float32BufferAttribute(F, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); const fermo = this.piega; this.piega = { value: new T.Vector3() }; /* il ceppo tiene la parte sotto: la sua misura non va divisa con la parte che cade, o il legno sparisce */ const sotto = { value: new T.Vector2(this.y, -1) }, ce = this.fai(g, sotto), chiaro = this.pelle(sotto, true); this.piega = fermo; ce.frustumCulled = true; const f = nuova(91, 0.16); this.facce(f, false, true); const v = new T.Mesh(f.geo(), chiaro); ce.add(v, this.strappo(1)); ce.matrixAutoUpdate = false; ce.matrix = this.m.matrix.clone(); this.sc.add(ce);
    this.u.uTy.value.y = 1; this.m.add(this.strappo(-1)); this.m.matrix = this.m.matrix.clone(); return ce;
  }
  via() { this.sc.remove(this.m); libera(this.m, this.geo); }
}
/** Butta via le forme fatte apposta, non quelle in comune. */
export const libera = (m: T.Object3D, tieni?: T.BufferGeometry) => m.traverse((o) => { const q = o as T.Mesh; if (q.geometry && q.geometry !== tieni) q.geometry.dispose(); if (q.material && q.material !== MATTE) (q.material as T.Material).dispose(); });
