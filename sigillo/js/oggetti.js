// Case, torri, alberi: fatti di pezzi convessi, così un piano li taglia davvero e i pezzi crollano.
import * as THREE from 'three';
import { alt, base } from './terra.js';

const FOGLIA = 0, CALDO = 0.3, LUCE = 0.5;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const uCaldo = { value: 0 };

export const materia = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
materia.onBeforeCompile = s => {
  s.uniforms.uCaldo = uCaldo;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vL;uniform float uCaldo;
  float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  float nn=n3(vL*6.);
  if(vColor.a<.1){float f=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(f<.62*n3(vL*8.)+.06)discard;diffuseColor.rgb*=.55+.95*nn;}
  else diffuseColor.rgb*=.86+.28*nn;`)
    .replace('#include <emissivemap_fragment>', `
  if(vColor.a>.4&&vColor.a<.6)totalEmissiveRadiance+=vColor.rgb*1.6;
  if(vColor.a>.2&&vColor.a<.4)totalEmissiveRadiance+=vec3(1.,.62,.2)*uCaldo;`);
};

/* ---------- pezzi ---------- */
function pezzo(geo, colore, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, m = new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), V(1, 1, 1));
  if (o.m) m.premultiply(o.m);
  g.applyMatrix4(m);
  const n = g.attributes.position.count, c = new THREE.Color(colore), k = 0.9 + Math.random() * 0.2, col = new Float32Array(n * 4);
  const P = g.attributes.position.array;
  let lo = 1e9, hi = -1e9;
  if (o.a === FOGLIA) for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  for (let i = 0; i < n; i++) {
    const f = o.a === FOGLIA ? k * (0.6 + 0.75 * (P[i * 3 + 1] - lo) / (hi - lo)) : k;
    col[i * 4] = c.r * f; col[i * 4 + 1] = c.g * f; col[i * 4 + 2] = c.b * f; col[i * 4 + 3] = o.a ?? 1;
  }
  return { pos: P, nor: g.attributes.normal.array, col, cap: new THREE.Color(o.cap ?? colore), foglia: o.a === FOGLIA, nucleo: !!o.nucleo };
}
const box = (w, h, d, c, o) => pezzo(new THREE.BoxGeometry(w, h, d), c, o);
const cil = (a, b, h, s, c, o) => pezzo(new THREE.CylinderGeometry(a, b, h, s), c, o);
const palla = (r, c, o) => { const g = new THREE.IcosahedronGeometry(r, 2); g.scale(1, 0.82, 1); g.computeVertexNormals(); g.attributes.normal.array.set(g.attributes.position.array); g.normalizeNormals(); return pezzo(g, c, { a: FOGLIA, ...o }); };
function prisma(w, h, d, c, o) { // tetto a capanna pieno, colmo lungo x
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return pezzo(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), c, o);
}

/* ---------- costruzioni (coordinate locali, piede a y=0) ---------- */
function torre(R = 2.7, file = 8) {
  const p = [cil(R - 0.25, R - 0.25, file * 1.1 + 1, 12, 0x3a3a42, { p: [0, file * 0.55 - 0.5, 0], nucleo: true, cap: 0x55555e })], G = [0x8b8d93, 0x7a7c84, 0x9a9a9c, 0x84807e];
  for (let r = -1; r < file; r++) for (let i = 0; i < 12; i++) {
    const a = (i + (r & 1) / 2) / 12 * Math.PI * 2;
    p.push(box(2 * Math.PI * R / 12 * 1.02, 1.08, 0.62, G[Math.random() * 4 | 0], { p: [Math.sin(a) * R, r * 1.1 + 0.55, Math.cos(a) * R], r: [0, a, 0], cap: 0xb8b4ac }));
  }
  const H = file * 1.1;
  p.push(cil(R + 0.6, R + 0.3, 0.6, 12, 0x74767e, { p: [0, H + 0.3, 0], cap: 0xb8b4ac }));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; p.push(box(1.1, 0.95, 0.5, 0x8b8d93, { p: [Math.sin(a) * (R + 0.3), H + 1.05, Math.cos(a) * (R + 0.3)], r: [0, a, 0] })); }
  p.push(cil(0.06, 0.08, 3.4, 6, 0x4a3524, { p: [0, H + 2.2, 0] }), box(1.5, 0.85, 0.06, 0xa3262c, { p: [0.78, H + 3.4, 0] }));
  for (const [y, a] of [[2.6, 0.3], [5.2, -0.5]]) p.push(box(0.5, 1.1, 0.2, 0xffb347, { p: [Math.sin(a) * (R + 0.26), y, Math.cos(a) * (R + 0.26)], r: [0, a, 0], a: LUCE }));
  return p;
}
function casa(w = 7, d = 4.6, h = 2.7, camino = true) {
  const p = [box(w - 0.3, h + 0.8, d - 0.3, 0x2a2430, { p: [0, h / 2 - 0.4, 0], nucleo: true, cap: 0x4a3b36 }), box(w + 0.3, 1.4, d + 0.3, 0x77747a, { p: [0, -0.45, 0] })];
  const L = 0x4b2f22, lato = (n, len, m) => {
    const u = len / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const x = -len / 2 + (i + 0.5) * u, y = (j + 0.5) * h / 2;
      p.push(box(u * 0.98, h / 2 * 0.98, 0.16, 0xc9c6d6, { p: [x, y, 0], m, cap: 0xe8dcc8 }));
      if (j && i % 2 === 1) p.push(box(u * 0.55, h / 2 * 0.6, 0.12, 0xffc25a, { p: [x, y, 0.06], m, a: LUCE }), box(0.07, h / 2 * 0.62, 0.05, L, { p: [x, y, 0.13], m }));
      else if (i % 3 === 0) p.push(box(0.12, u * 1.15, 0.1, L, { p: [x, y, 0.08], r: [0, 0, j ? 0.75 : -0.75], m }));
    }
    for (let i = 0; i <= n; i++) p.push(box(0.17, h, 0.14, L, { p: [-len / 2 + i * u, h / 2, 0.06], m }));
    for (const y of [0.09, h / 2, h - 0.09]) p.push(box(len, 0.17, 0.14, L, { p: [0, y, 0.07], m }));
  };
  const M = (x, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z), nl = Math.round(w / 1.15), nc = Math.round(d / 1.15);
  lato(nl, w, M(0, d / 2, 0)); lato(nl, w, M(0, -d / 2, Math.PI)); lato(nc, d, M(w / 2, 0, Math.PI / 2)); lato(nc, d, M(-w / 2, 0, -Math.PI / 2));
  const rh = d * 0.62, sl = Math.hypot(d / 2 + 0.5, rh + 0.25), an = Math.atan2(rh + 0.25, d / 2 + 0.5);
  p.push(prisma(w - 0.1, rh, d, 0xb9b4c4, { p: [0, h, 0], nucleo: true, cap: 0x5a4030 }));
  const T = [0x6d2f33, 0x7c383a, 0x5f282e, 0x74403c];
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
    const t = (j + 0.5) / 4;
    p.push(box((w + 0.8) / 7 * 1.01, 0.17, sl / 4 * 1.12, T[Math.random() * 4 | 0], { p: [-(w + 0.8) / 2 + (i + 0.5) * (w + 0.8) / 7, h - 0.2 + (rh + 0.3) * (1 - t) + 0.12 + j * -0.012, s * (d / 2 + 0.5) * t], r: [s * an, 0, 0], cap: 0xb36a4a }));
  }
  if (camino) for (let i = 0; i < 9; i++) p.push(box(0.95, 0.72, 0.95, [0x6a3a38, 0x7a4540][i & 1], { p: [w / 2 + 0.3, i * 0.72, 0.3] }));
  return p;
}
function albero(s = 1, giallo = false) {
  const p = [], C = giallo ? [0xa8a82a, 0x8f9a22, 0xb9b035] : [0x4f9a24, 0x3f8a22, 0x66ad2c], h = 3 * s;
  for (let i = 0; i < 4; i++) p.push(cil((0.3 - i * 0.045) * s, (0.345 - i * 0.045) * s, h / 3.4, 8, 0x4a3426, { p: [Math.sin(i) * 0.06, (i - 0.1) * h / 3.4, 0], cap: 0xd9b27c }));
  p.push(palla(1.75 * s, C[0], { p: [0, h + 1 * s, 0], cap: 0x7fbf3a }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random(); p.push(palla((1.05 + Math.random() * 0.45) * s, C[i % 3], { p: [Math.cos(a) * 1.45 * s, h + (0.35 + Math.random() * 1.2) * s, Math.sin(a) * 1.45 * s], cap: 0x7fbf3a })); }
  p.push(palla(1.1 * s, C[2], { p: [0.2, h + 2.2 * s, 0], cap: 0x7fbf3a }));
  return p;
}
function rovine() {
  const p = [box(9, 0.9, 5.2, 0xa59a86, { p: [0, -0.1, 0], cap: 0xd2c6ac })];
  for (const z of [-1.9, 1.9]) for (let i = 0; i < 4; i++) {
    const n = z < 0 || i < 3 ? 5 : 2;
    for (let j = 0; j < n; j++) p.push(cil(0.36, 0.38, 0.78, 10, [0xb8ad97, 0xa89d88][j & 1], { p: [-3.6 + i * 2.4, 0.75 + j * 0.78, z], r: [0, j, 0], cap: 0xd8ccb2 }));
    if (n === 5) p.push(box(1, 0.3, 1, 0xb8ad97, { p: [-3.6 + i * 2.4, 4.6, z] }));
    if (n === 5 && i < (z < 0 ? 3 : 2)) p.push(box(2.36, 0.65, 0.85, 0xa89d88, { p: [-2.4 + i * 2.4, 5.08, z], cap: 0xd8ccb2 }));
  }
  return p;
}
function mulino() {
  const p = [cil(1.2, 2, 9, 8, 0x2f2a30, { p: [0, 4, 0], nucleo: true })];
  for (let r = 0; r < 7; r++) for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283, R = 2.25 - r * 0.13;
    p.push(box(R * 0.83, 1.22, 0.3, [0x7a5a44, 0x6c4e3b, 0x866650][(r + i) % 3], { p: [Math.sin(a) * R, r * 1.2 + 0.2, Math.cos(a) * R], r: [0, a, 0], cap: 0xc99a68 }));
  }
  p.push(cil(0.1, 2, 2, 8, 0x7c2f30, { p: [0, 9.2, 0], cap: 0xb36a4a }));
  return p;
}
function pale() {
  const p = [cil(0.3, 0.3, 0.9, 8, 0x4a3426, { r: [Math.PI / 2, 0, 0] })];
  for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationZ(i * Math.PI / 2); p.push(box(0.16, 4.4, 0.12, 0x4a3426, { p: [0, 2.2, 0.2], m }), box(0.95, 3.2, 0.06, 0xd8c8b0, { p: [0.5, 2.7, 0.2], m })); }
  return p;
}
function staccio(n = 6) {
  const p = [];
  for (let i = 0; i <= n; i++) p.push(box(0.14, 1.2, 0.14, 0x5a3f2c, { p: [i * 1.4 - n * 0.7, 0.4, 0] }));
  for (let i = 0; i < n; i++) for (const y of [0.45, 0.8]) p.push(box(1.4, 0.1, 0.07, 0x6a4b34, { p: [i * 1.4 - n * 0.7 + 0.7, y, 0] }));
  return p;
}
const masso = r => { const g = new THREE.IcosahedronGeometry(r, 0); return [pezzo(g, 0x85858c, { p: [0, r * 0.3, 0], cap: 0xc0bdb6 })]; };

/* ---------- taglio di un pezzo convesso ---------- */
function taglia(p, n, w) { // tiene n·x > w in A, il resto in B
  const A = [[], [], []], B = [[], [], []], bordo = [], P = p.pos, d = [0, 0, 0];
  const metti = (O, i) => { O[0].push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); O[1].push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); O[2].push(p.col[i * 4], p.col[i * 4 + 1], p.col[i * 4 + 2], p.col[i * 4 + 3]); };
  const mezzo = (O, i, j, t, segna) => {
    const l = (a, s, k) => a[i * s + k] + (a[j * s + k] - a[i * s + k]) * t;
    const q = [l(P, 3, 0), l(P, 3, 1), l(P, 3, 2)];
    O[0].push(...q); O[1].push(l(p.nor, 3, 0), l(p.nor, 3, 1), l(p.nor, 3, 2)); O[2].push(l(p.col, 4, 0), l(p.col, 4, 1), l(p.col, 4, 2), l(p.col, 4, 3));
    if (segna) bordo.push(q);
  };
  const N = P.length / 3; let su = false, giu = false;
  for (let i = 0; i < N; i++) { const k = P[i * 3] * n.x + P[i * 3 + 1] * n.y + P[i * 3 + 2] * n.z - w; if (k > 1e-4) su = true; else if (k < -1e-4) giu = true; }
  if (!giu) return [p, null]; if (!su) return [null, p];
  for (let f = 0; f < N; f += 3) {
    for (let k = 0; k < 3; k++) d[k] = P[(f + k) * 3] * n.x + P[(f + k) * 3 + 1] * n.y + P[(f + k) * 3 + 2] * n.z - w;
    const pos = d.map(x => x >= 0), c = pos[0] + pos[1] + pos[2];
    if (c === 3 || c === 0) { for (let k = 0; k < 3; k++) metti(c ? A : B, f + k); continue; }
    const s = c === 1 ? pos.indexOf(true) : pos.indexOf(false), i = f + s, j = f + (s + 1) % 3, l = f + (s + 2) % 3;
    const di = d[s], tj = di / (di - d[(s + 1) % 3]), tl = di / (di - d[(s + 2) % 3]), U = c === 1 ? A : B, D = c === 1 ? B : A;
    metti(U, i); mezzo(U, i, j, tj, true); mezzo(U, i, l, tl, true);
    mezzo(D, i, j, tj); metti(D, j); metti(D, l);
    mezzo(D, i, j, tj); metti(D, l); mezzo(D, i, l, tl);
  }
  if (bordo.length > 2) {
    const c = [0, 1, 2].map(k => bordo.reduce((s, q) => s + q[k], 0) / bordo.length);
    const u = Math.abs(n.y) < 0.9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0).cross(n).normalize(), v = n.clone().cross(u);
    const ang = q => { const x = q[0] - c[0], y = q[1] - c[1], z = q[2] - c[2]; return Math.atan2(x * v.x + y * v.y + z * v.z, x * u.x + y * u.y + z * u.z); };
    const o = bordo.map(q => [ang(q), q]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < o.length; i++) {
      const a = o[i][1], b = o[(i + 1) % o.length][1];
      for (const [O, s, t] of [[A, -1, [c, b, a]], [B, 1, [c, a, b]]]) for (const q of t) { O[0].push(...q); O[1].push(n.x * s, n.y * s, n.z * s); O[2].push(p.cap.r, p.cap.g, p.cap.b, CALDO); }
    }
  }
  const fai = O => ({ ...p, pos: new Float32Array(O[0]), nor: new Float32Array(O[1]), col: new Float32Array(O[2]) });
  return [fai(A), fai(B)];
}

/* ---------- mondo di blocchi, crolli e macerie ---------- */
export class Oggetti {
  constructor(scene, fumo, suono, maxMacerie) { Object.assign(this, { scene, fumo, suono, maxMacerie }); this.blocchi = []; this.cadenti = []; this.macerie = []; this.costruisci(); }

  blocco(parti, m4, extra = {}) {
    // I pezzi vengono centrati, così il blocco ruota attorno al proprio centro.
    const bb = new THREE.Box3(), v = V(0, 0, 0);
    for (const p of parti) for (let i = 0; i < p.pos.length; i += 3) bb.expandByPoint(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]));
    const c = bb.getCenter(V(0, 0, 0)); let n = 0;
    for (const p of parti) n += p.pos.length / 3;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4); let k = 0;
    const centrati = parti.map(p => {
      const q = new Float32Array(p.pos.length);
      for (let i = 0; i < q.length; i += 3) { q[i] = p.pos[i] - c.x; q[i + 1] = p.pos[i + 1] - c.y; q[i + 2] = p.pos[i + 2] - c.z; }
      pos.set(q, k * 3); nor.set(p.nor, k * 3); col.set(p.col, k * 4); k += q.length / 3;
      return { ...p, pos: q };
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, materia); mesh.castShadow = mesh.receiveShadow = true;
    m4.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.position.copy(c.applyMatrix4(m4)); mesh.updateMatrixWorld();
    this.scene.add(mesh);
    const s = bb.getSize(V(0, 0, 0));
    return { parti: centrati, mesh, r: g.boundingSphere.radius, largo: Math.max(s.x, s.z) / 2, h: s.y, v: V(0, 0, 0), w: V(0, 0, 0), ...extra };
  }
  pianta(parti, x, z, a = 0, extra, y = 0) {
    const b = this.blocco(parti, new THREE.Matrix4().makeRotationY(a).setPosition(x, base(x, z) + y, z), extra);
    this.blocchi.push(b); return b;
  }
  costruisci() {
    const P = (...a) => this.pianta(...a);
    P(torre(), -9.5, -13); P(casa(), -1, -9.5, 0.12); P(casa(3, 2.6, 1.9, false), -7.2, -7.2, 0.3);
    P(albero(1.5), 5, -17); P(albero(1.25), -15, -9);
    P(rovine(), 22, 2, -0.5);
    const m = P(mulino(), 17, -28, 0.4), pl = P(pale(), 17 + Math.sin(0.4) * 2.1, -28 + Math.cos(0.4) * 2.1, 0.4, { gira: true }, 7.6); m.legato = pl;
    P(casa(6, 4.2, 2.5), -26, -24, 0.7); P(casa(6.5, 4.4, 2.7), 28, -18, -0.6); P(casa(6, 4.4, 2.6), -22, 14, 1.4); P(casa(6, 4.4, 2.6), 14, 28, 2.8);
    P(torre(2.1, 6), 34, -34); P(torre(2.3, 7), -30, 34);
    P(staccio(7), 3, -3.4, 0.06); P(staccio(5), -12, -2, -0.3); P(staccio(6), 16, 14, 1.2);
    for (const [x, z, s, g] of [[13, -12, 1.2], [-20, -16, 1.4], [26, -8, 1.1, 1], [9, -36, 1.6], [-8, -34, 1.5], [-18, -40, 1.7, 1], [-34, -8, 1.5], [36, 6, 1.4], [-14, 6, 1.1, 1], [30, 22, 1.5], [-10, 30, 1.4], [4, 38, 1.5, 1], [-36, 14, 1.5], [22, -44, 1.5], [40, -22, 1.4, 1], [-40, -32, 1.6], [20, 40, 1.3], [-24, 44, 1.4]]) P(albero(s, g), x, z, x);
    for (const [x, z, r] of [[6, 1, 0.6], [-5, 2, 0.45], [12, -5, 0.9], [-18, 0, 1], [18, -16, 1.1], [3, -26, 0.9]]) P(masso(r), x, z, z);
  }
  svuota() { for (const b of [...this.blocchi, ...this.cadenti, ...this.macerie]) { this.scene.remove(b.mesh); b.mesh.geometry.dispose(); } this.blocchi = []; this.cadenti = []; this.macerie = []; }
  ricostruisci() { this.svuota(); this.costruisci(); }

  /** Taglia ciò che sta fra le direzioni da e db viste da occhio. Restituisce quanti oggetti ha tagliato. */
  fendi(occhio, da, db) {
    const n = da.clone().cross(db).normalize(); if (n.y < 0) n.negate();
    const lato = da.clone().cross(db).normalize().cross(da), tot = da.angleTo(db), rel = V(0, 0, 0); let quanti = 0;
    for (const b of [...this.blocchi]) {
      rel.copy(b.mesh.position).sub(occhio); const dist = rel.length();
      if (dist > 80 || Math.abs(rel.dot(n)) > b.r) continue;
      const m = Math.asin(Math.min(1, b.r / dist)) + 0.12, a = Math.atan2(rel.dot(lato), rel.dot(da));
      if (a < -m || a > tot + m) continue;
      const q = b.mesh.quaternion.clone().invert(), nl = n.clone().applyQuaternion(q), w = -rel.dot(n);
      const su = [], giu = [];
      for (const p of b.parti) { const [x, y] = taglia(p, nl, w); if (x) su.push(x); if (y) giu.push(y); }
      if (!su.length || !giu.length) continue;
      quanti++;
      const M = b.mesh.matrixWorld; this.togli(b);
      this.blocchi.push(this.blocco(giu, M));
      const c = this.blocco(su, M); this.stacca(c, n, 0.35 + dist * 0.012);
      if (b.legato && this.blocchi.includes(b.legato)) { const l = b.legato; this.blocchi.splice(this.blocchi.indexOf(l), 1); this.stacca(l, n, 0.5); }
    }
    return quanti;
  }
  togli(b) { const i = this.blocchi.indexOf(b); if (i >= 0) this.blocchi.splice(i, 1); this.scene.remove(b.mesh); b.mesh.geometry.dispose(); }
  stacca(c, n, attesa) {
    const g = V(0, -1, 0).addScaledVector(n, n.y); // discesa lungo il taglio
    if (g.length() < 0.18) g.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    g.normalize(); if (n.y < 0.35) g.copy(n).setY(0.1).normalize();
    Object.assign(c, { t: 0, attesa, n: n.clone(), giu: g, asse: V(0, 1, 0).cross(V(g.x, 0, g.z)).normalize(), libero: false, gira: false });
    this.cadenti.push(c);
  }
  /** Sbriciola un blocco nei suoi pezzi. */
  esplodi(b, spinta, da) {
    const o = b.mesh.position, liberi = this.maxMacerie, parti = b.parti.filter(p => !p.nucleo), salta = Math.max(1, parti.length / (liberi * 0.45)), c = V(0, 0, 0);
    this.fumo.polvere(o, Math.min(26, 6 + b.r * 3), b.r * 0.6, b.parti.some(p => p.foglia) ? [0.5, 0.55, 0.42] : [0.62, 0.58, 0.54]);
    for (let i = 0; i < parti.length; i += salta) {
      const p = parti[i | 0], d = this.blocco([p], b.mesh.matrixWorld);
      if (p.foglia) this.fumo.foglie(d.mesh.position, 10, d.r);
      c.copy(d.mesh.position).sub(o);
      d.v.copy(b.v).add(b.w.clone().cross(c)).add(V(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(2.2));
      if (spinta) d.v.add(d.mesh.position.clone().sub(da).setY(0).normalize().multiplyScalar(spinta * (0.5 + Math.random()))).add(V(0, spinta * (0.4 + Math.random() * 0.7), 0));
      d.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5); d.foglia = p.foglia; d.vita = 0;
      d.mezzo = Math.min(d.r * 0.5, 0.3); d.mesh.castShadow = d.r > 0.5;
      this.macerie.push(d);
    }
    while (this.macerie.length > liberi) { const d = this.macerie.shift(); this.scene.remove(d.mesh); d.mesh.geometry.dispose(); }
    this.scene.remove(b.mesh); b.mesh.geometry.dispose();
  }
  travolgi(p, raggio) {
    let k = 0;
    for (const b of [...this.blocchi]) if (Math.hypot(b.mesh.position.x - p.x, b.mesh.position.z - p.z) < raggio + b.largo * 0.8) { this.blocchi.splice(this.blocchi.indexOf(b), 1); this.esplodi(b, 9, p); k++; if (b.legato && this.blocchi.includes(b.legato)) { this.blocchi.splice(this.blocchi.indexOf(b.legato), 1); this.esplodi(b.legato, 9, p); } }
    return k;
  }
  ruota(m, w, dt) { const l = w.length(); if (l > 1e-4) m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(w.clone().divideScalar(l), l * dt)); }
  passo(dt) {
    for (const b of this.blocchi) if (b.gira) b.mesh.rotateZ(dt * 0.6);
    for (const c of [...this.cadenti]) {
      c.t += dt; const m = c.mesh, p = m.position;
      if (c.t < c.attesa) { p.addScaledVector(c.n, dt * 0.22); m.updateMatrixWorld(); continue; }
      const t = c.t - c.attesa;
      if (!c.libero) { c.v.addScaledVector(c.giu, dt * (1.3 + t * 2.4)); c.w.addScaledVector(c.asse, dt * (0.1 + t * 0.42)); if (t > 1.25) c.libero = true; if (Math.random() < 0.25) this.fumo.polvere(p, 1, c.largo, [0.7, 0.66, 0.6], 0.6); }
      else { c.v.y -= 11 * dt; c.w.addScaledVector(c.asse, dt * 0.8); }
      p.addScaledVector(c.v, dt); this.ruota(m, c.w, dt); m.updateMatrixWorld();
      if (p.y - alt(p.x, p.z) < Math.max(0.5, Math.min(c.h, c.largo * 2) * 0.42) || t > 3.2 || (t > 1.6 && c.v.y < -5)) { this.cadenti.splice(this.cadenti.indexOf(c), 1); this.suono?.crollo(Math.min(1, c.r / 5)); this.colpo?.(Math.min(0.5, c.r / 12)); this.esplodi(c); }
    }
    for (let i = this.macerie.length - 1; i >= 0; i--) {
      const d = this.macerie[i]; d.vita += dt;
      if (d.foglia) { const k = 1 - d.vita / 1.3; if (k <= 0) { this.scene.remove(d.mesh); d.mesh.geometry.dispose(); this.macerie.splice(i, 1); continue; } d.mesh.scale.setScalar(k); }
      const p = d.mesh.position;
      if (d.fermo) { if (p.y - alt(p.x, p.z) > d.mezzo + 0.4) d.fermo = false; else continue; }
      d.v.y -= 13 * dt; p.addScaledVector(d.v, dt); this.ruota(d.mesh, d.w, dt);
      const y = alt(p.x, p.z) + d.mezzo;
      if (p.y < y) { p.y = y; if (d.v.y < -4 && Math.random() < 0.3) this.fumo.polvere(p, 1, 0.3, [0.66, 0.6, 0.52], 0.5); d.v.y *= -0.28; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.62); if (d.v.lengthSq() < 0.12) d.fermo = true; }
    }
  }
}
export function pinete(scene, n) { // bosco lontano, solo sfondo
  const a = new THREE.ConeGeometry(1.9, 4.2, 7).translate(0, 3, 0), b = new THREE.ConeGeometry(1.4, 3.6, 7).translate(0, 5.2, 0), k = a.attributes.position.count, g = new THREE.BufferGeometry();
  for (const t of ['position', 'normal']) { const u = new Float32Array(k * 6); u.set(a.attributes[t].array); u.set(b.attributes[t].array, k * 3); g.setAttribute(t, new THREE.BufferAttribute(u, 3)); }
  g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + k)]);
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n), M = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
  while (i < n) {
    const r = 58 + Math.pow(Math.random(), 1.4) * 115, t = Math.random() * 6.283, x = Math.cos(t) * r, z = Math.sin(t) * r, y = base(x, z); if (y < -0.9) continue;
    const s = 0.8 + Math.random() * 1.1; M.makeScale(s, s * (0.9 + Math.random() * 0.5), s).setPosition(x, y - 0.6, z); m.setMatrixAt(i, M); m.setColorAt(i++, c.setHSL(0.33 + Math.random() * 0.06, 0.45, 0.13 + Math.random() * 0.09));
  }
  m.frustumCulled = false; scene.add(m);
}
