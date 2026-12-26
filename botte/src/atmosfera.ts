/** Quello che sta nell'aria: cielo a facce, nuvole, fasci di luce, pulviscolo, foglie, uccelli, fumo dei camini. */
import * as T from 'three';
import { caso } from './tex';
import { facce, sasso, unisci, vento } from './poli';
import { alone } from './casa';

const fra = (a: number, b: number) => a + (b - a) * caso();

/** Volta sfaccettata: `su` allo zenit, `giu` all'orizzonte. */
export function cielo(su: number, giu: number, r: number, stelle: number) {
  const g = new T.IcosahedronGeometry(r, 7), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new T.Color(su), b = new T.Color(giu), k = new T.Color();
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / r, u = Math.min(1, Math.max(0, y * 1.35 + fra(-0.03, 0.03))); k.copy(b).lerp(a, Math.pow(u, 0.6)).multiplyScalar(fra(0.965, 1.035)); for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); const o = new T.Group(), m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; o.add(m);
  if (stelle) { const s = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: new T.Color(1.3, 1.35, 1.6), fog: false }), stelle), q = new T.Matrix4(); for (let i = 0; i < stelle; i++) { const y = fra(0.12, 1), t = fra(0, 6.283), h = Math.sqrt(1 - y * y), z = r * 0.95, d = r * fra(0.0012, 0.0036); s.setMatrixAt(i, q.makeScale(d, d * 1.5, d).setPosition(Math.cos(t) * h * z, y * z, Math.sin(t) * h * z)); } s.frustumCulled = false; o.add(s); }
  return o;
}
export function nuvole(col: number) {
  const o = new T.Group(), m = facce(new T.MeshLambertMaterial({ color: col, flatShading: true, fog: false, emissive: col, emissiveIntensity: 0.4 }));
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + fra(-0.2, 0.2), l: T.BufferGeometry[] = [], n = 4 + ((caso() * 3) | 0); for (let j = 0; j < n; j++) l.push(sasso(fra(2.2, 4) * (1 - Math.abs(j - (n - 1) / 2) / n), 0.2, 1, 0.1, 0.04).scale(1.25, 0.62, 1).translate((j - (n - 1) / 2) * 3.1, fra(-0.3, 0.7), fra(-1, 1))); const x = new T.Mesh(unisci(l), m), d = fra(62, 88); x.position.set(Math.cos(a) * d, fra(27, 42), Math.sin(a) * d); x.rotation.y = -a + Math.PI / 2; o.add(x); }
  return o;
}
const luceMat = () => new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
/** Fascio che entra da un'apertura e si perde nella stanza. */
export function raggio(da: number[], misura: number[], verso: number[], col: number, forza: number) {
  const p: number[] = [], c: number[] = [], k = new T.Color(col), [w, h] = misura, N = 4;
  // più lame parallele: da ogni angolo sembra un volume
  for (let i = 0; i <= N; i++) { const x = da[0] + (i / N - 0.5) * w, V = [[x, da[1] - h / 2, da[2], 1], [x, da[1] + h / 2, da[2], 1], [x + verso[0], da[1] + h / 2 + verso[1], da[2] + verso[2], 0], [x + verso[0], Math.max(0.03, da[1] - h / 2 + verso[1]), da[2] + verso[2], 0]]; for (const j of [0, 1, 2, 0, 2, 3]) { p.push(V[j][0], V[j][1], V[j][2]); c.push(k.r, k.g, k.b, (V[j][3] * forza) / 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const m = new T.Mesh(g, luceMat()); m.renderOrder = 4; return m;
}
/** Cono di luce sotto una lampada. */
export function cono(x: number, y: number, z: number, col: number, alto = 1.7, largo = 1.05) {
  const p: number[] = [], c: number[] = [], k = new T.Color(col), n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, P = (t: number, r: number, yy: number, o: number) => { p.push(Math.cos(t) * r, yy, Math.sin(t) * r); c.push(k.r, k.g, k.b, o * (i % 2 ? 0.075 : 0.055)); }; P(a, 0.1, 0, 1); P(b, 0.1, 0, 1); P(b, largo, -alto, 0); P(a, 0.1, 0, 1); P(b, largo, -alto, 0); P(a, largo, -alto, 0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const m = new T.Mesh(g, luceMat()); m.position.set(x, y, z); m.renderOrder = 4; return m;
}
/** Granelli che galleggiano; con `lampeggia` diventano lucciole. */
export function pulviscolo(n: number, mezzo: number[], centro: number[], col: number, misura: number, lampeggia = false) {
  const p: number[] = []; for (let i = 0; i < n; i++) p.push(centro[0] + fra(-1, 1) * mezzo[0], centro[1] + fra(-1, 1) * mezzo[1], centro[2] + fra(-1, 1) * mezzo[2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const m = new T.PointsMaterial({ map: alone(), color: new T.Color(col).multiplyScalar(lampeggia ? 2.4 : 0.8), size: misura * 2, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  m.onBeforeCompile = (x) => { x.uniforms.vento = vento; x.vertexShader = 'uniform float vento;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 f = position * 7.3; transformed += vec3(sin(vento * .31 + f.y), sin(vento * .23 + f.x) * .6, cos(vento * .27 + f.x + f.z)) * ' + (lampeggia ? '.8' : '.35') + ';').replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n gl_PointSize *= ' + (lampeggia ? 'pow(max(0., sin(vento * 1.7 + position.x * 5. + position.z * 3.)), 2.)' : '.55 + .45 * sin(vento * .9 + position.x * 9. + position.y * 4.)') + ';'); };
  m.customProgramCacheKey = () => 'pulv' + lampeggia; const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
/** Foglie che cadono sempre vicino a chi guarda. */
export function foglie(n: number) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.09, 0.05, 0.012, 0, 0, 0, 0.09, 0, 0, -0.09, 0, 0, 0.09, -0.05, 0.012, 0], 3)); g.computeVertexNormals();
  const o = new T.InstancedMesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true }), n), S = Array.from({ length: n }, () => [fra(0, 32), fra(0, 7), fra(0, 32), fra(0.35, 0.8), fra(0, 6)]), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), u = new T.Vector3(1, 1, 1), v = new T.Vector3(); o.frustumCulled = false;
  S.forEach((_, i) => o.setColorAt(i, new T.Color([0xd88a3a, 0xc8602e, 0xa8b04a, 0xe0b04a][i % 4]))); const giro = (a: number, c: number) => ((((a - c + 16) % 32) + 32) % 32) - 16 + c;
  return { o, muovi: (t: number, occhio: T.Vector3) => { S.forEach(([x, y, z, k, f], i) => { v.set(giro(x + t * 0.5 + Math.sin(t * 1.3 + f) * 0.5, occhio.x), 7 - ((y + t * k) % 7), giro(z + Math.cos(t * 1.1 + f) * 0.5, occhio.z)); o.setMatrixAt(i, m.compose(v, q.setFromEuler(e.set(Math.sin(t * 2 + f) * 0.9, t * 0.8 + f, Math.cos(t * 1.7 + f) * 0.9)), u)); }); o.instanceMatrix.needsUpdate = true; } };
}
export function uccelli(n: number) {
  const g = new T.BufferGeometry(), p = new Float32Array(Math.max(1, n) * 12 * 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x2a2c3a, side: T.DoubleSide })); o.frustumCulled = false; o.visible = n > 0;
  return { o, muovi: (t: number) => { for (let i = 0; i < n; i++) { const a = t * 0.11 + (i < 5 ? i * 0.05 : 2.6 + i * 0.06), r = 34 + (i % 3) * 3, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 17 + Math.sin(t * 0.4 + i) * 1.2 + (i % 2), fx = -Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = Math.sin(a), b = Math.sin(t * 7 + i * 1.7) * 0.5, P = (f: number, s: number, h: number) => [x + fx * f + sx * s, y + h, z + fz * f + sz * s], T0 = P(0.55, 0, 0), C = P(-0.5, 0, 0), A = P(0, 0.16, 0.04), B = P(0, -0.16, 0.04); p.set([...T0, ...A, ...C, ...T0, ...C, ...B, ...P(0.25, 0.1, 0.03), ...P(-0.15, 1.1, b), ...P(-0.2, 0.1, 0.03), ...P(0.25, -0.1, 0.03), ...P(-0.2, -0.1, 0.03), ...P(-0.15, -1.1, b)], i * 36); } g.attributes.position.needsUpdate = true; } };
}
export function fumaioli(posti: number[][]) {
  const N = 11, o = new T.InstancedMesh(sasso(0.36, 0.3, 1, 0.12, 0.05), facce(new T.MeshLambertMaterial({ color: 0xe8e0d8, flatShading: true, transparent: true, opacity: 0.72 })), posti.length * N), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(); o.frustumCulled = false;
  return { o, muovi: (t: number) => { posti.forEach(([x, y, z], j) => { for (let i = 0; i < N; i++) { const u = (t * 0.13 + i / N + j * 0.31) % 1; v.set(x + u * u * 2.6 + Math.sin(t + i) * 0.1, y + u * 3.6, z + Math.sin(i * 2 + t * 0.4) * 0.2 * u); o.setMatrixAt(j * N + i, m.compose(v, q.setFromEuler(e.set(i + t * 0.2, i * 2, t * 0.15)), s.setScalar(Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7 * (0.9 + u * 1.3) + 0.001))); } }); o.instanceMatrix.needsUpdate = true; } };
}
