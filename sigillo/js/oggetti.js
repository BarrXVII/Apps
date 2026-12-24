// Case, torri, alberi: fatti di pezzi convessi, così un piano li taglia davvero e i pezzi crollano.
import * as THREE from 'three';
import { illumina, CAUSTICA } from './luce.js';
import { alt, base, ACQUA, scavo, comuni, PIAZZA, viaX, viaZ, fiumeZ, suVia } from './terra.js';

// Il canale alfa del colore dice di che materiale è il pezzo: la trama nasce nella scheda grafica.
export const FOGLIA = 0, CALDO = 0.3, LUCE = 0.5, LEGNO = 0.6, PIETRA = 0.7, MURO = 0.8, TEGOLA = 0.9, TELA = 1, STOFFA = 0.11, METALLO = 1.1, SPECCHIO = 1.2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const uCaldo = { value: 0 };

export const materia = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
materia.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uCaldo, uGh: comuni.uGh });
  s.uniforms.uT = comuni.uT; // la stoffa (alfa .11-.19) sventola: l'alfa dice quanto è lontana dall'asta
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vL,vNo,vMo;')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat su=color.a>.105&&color.a<.195?(color.a-.11)/.08:0.,fa=uT*6.-su*7.5+modelMatrix[3].x;if(su>0.)objectNormal=normalize(objectNormal+vec3(cos(fa)*.95*su*objectNormal.z,0.,0.));').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vNo=normal;if(su>0.){transformed.z+=(sin(fa)*.3+sin(fa*.53+transformed.y*3.)*.12)*su;transformed.y+=sin(fa*.7)*.06*su-su*su*.22;}vMo=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vL,vNo,vMo;uniform float uCaldo,uT;${CAUSTICA}uniform vec4 uGh;
  float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  float nn=n3(vL*6.),k0=vColor.a;float alt_=0.,ruv=.82,met=0.,pas=0.,spes=.35,fondo=0.;
  if(vColor.a<.1){diffuseColor.rgb*=.86+.28*n3(vL*2.2);ruv=.78;pas=.5;spes=1.7;}
  else{float k=vColor.a;diffuseColor.rgb*=.95+.1*nn;vec3 an=abs(vNo);vec2 uv=an.y>.6?vL.xz:an.x>.6?vL.zy:vL.xy;
   if(k>.55&&k<.65){float v=n3(vec3(uv*vec2(17.,1.7),3.)),w=n3(vec3(uv*vec2(5.,.7),8.));diffuseColor.rgb*=.62+.5*v+.3*w;alt_=v*.022+w*.012;ruv=.72+.2*v;}
   else if(k>.65&&k<.75){float g=n3(vL*15.),c=smoothstep(.0,.05,abs(n3(vL*2.7+4.)-.5));float mu=smoothstep(.45,.75,n3(vMo*.9)+vNo.y*.28)*.7;diffuseColor.rgb*=(.72+.5*g)*(.55+.45*c);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.17,.035)*(.6+g),mu);alt_=g*.028+c*.05+n3(vL*5.)*.05+mu*.02;ruv=.78+.2*g;}
   else if(k>.75&&k<.85){float m=n3(vL*1.6),g=n3(vL*26.);float cr=smoothstep(.64,.7,n3(vL*1.15+6.));diffuseColor.rgb*=(.86+.2*g)*(.74+.34*m);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.23,.19),cr*.5);alt_=g*.006+n3(vL*7.)*.02-cr*.022;ruv=.93;}
   else if(k>.85&&k<.95){vec2 q=vec2(vL.x*3.3,vL.y*4.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float o=smoothstep(0.,.13,f.x)*smoothstep(1.,.87,f.x)*smoothstep(0.,.2,f.y+.12*sin(f.x*3.14));float tn=n3(vec3(floor(q),2.)*3.7);diffuseColor.rgb*=(.5+.55*o)*(.72+.5*tn);alt_=o*.05+f.y*.02+nn*.012;ruv=.42+.3*tn;}
   else if(k>.1&&k<.2){float u=(k-.11)/.08;if(u>.02&&(u>.66+.4*n3(vec3(vL.y*6.,3.,1.))||(u>.2&&n3(vL*vec3(4.,4.,0.)+vec3(2.,0.,7.))>.86)))discard;alt_=(sin(vL.x*190.)*sin(vL.y*190.))*.0015+n3(vL*9.)*.02;ruv=.85;pas=1.15;}
   else if(k>1.05&&k<1.15){float ru=smoothstep(.46,.58,n3(vL*3.1+1.)*.62+n3(vL*12.)*.38);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.23,.07,.025),vec3(.46,.19,.07),nn),ru);met=1.-ru;ruv=mix(.14+.12*nn,.95,ru);alt_=ru*(.012+.02*n3(vL*24.));}
   else if(k>1.15){vec2 w=vMo.xz*3.;alt_=(sin(w.x*3.+uT*3.)*sin(w.y*2.6-uT*2.4)+sin(length(w)*5.-uT*6.))*.006;ruv=.04;fondo=caustica(vMo.xz*1.4,uT)*.8;}
  }
  alt_*=.55;diffuseColor.rgb=mix(vColor.rgb,diffuseColor.rgb,k0>1.05||k0<.2?1.:.62);
  float ge=uGh.w*(1.-smoothstep(uGh.z-3.,uGh.z,distance(vMo.xz,uGh.xy)+1.6*nn));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.4,.72,.95),vec3(.95,1.,1.),nn*.7+.4*max(vNo.y,0.)),ge*.64);ruv=mix(ruv,.28,ge);alt_+=ge*nn*.03;pas*=1.-ge*.7;
  if(vMo.y<${ACQUA.toFixed(2)}&&k0>.55)fondo=caustica((vMo.xz+vMo.y*.4)*.55,uT*.7)*2.4;`)
    .replace('#include <emissivemap_fragment>', `
  if(vColor.a>.4&&vColor.a<.55)totalEmissiveRadiance+=vColor.rgb*vColor.rgb*3.4;
  if(vColor.a>.2&&vColor.a<.4)totalEmissiveRadiance+=vec3(1.,.62,.2)*uCaldo;`);
  illumina(s);
};

/* ---------- pezzi ---------- */
function pezzo(geo, colore, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); // facce nette
  const m = new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), V(1, 1, 1));
  if (o.m) m.premultiply(o.m);
  g.applyMatrix4(m);
  const n = g.attributes.position.count, c = new THREE.Color(colore), k = 0.9 + Math.random() * 0.2, col = new Float32Array(n * 4);
  const P = g.attributes.position.array, Nn = g.attributes.normal.array, sm = Math.random() * 9;
  let lo = 1e9, hi = -1e9;
  if (o.a === FOGLIA) for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  for (let i = 0; i < n; i++) {
    // ogni faccia ha una sua sfumatura: è quello che fa leggere le sfaccettature
    const fa = 1 + 0.085 * Math.sin(Math.round(Nn[i * 3] * 9) * 2.3 + Math.round(Nn[i * 3 + 1] * 9) * 4.1 + Math.round(Nn[i * 3 + 2] * 9) * 7.7 + sm) + Nn[i * 3 + 1] * 0.05;
    const f = fa * (o.a === FOGLIA ? k * (0.62 + 0.66 * (P[i * 3 + 1] - lo) / (hi - lo)) : k);
    col[i * 4] = c.r * f; col[i * 4 + 1] = c.g * f; col[i * 4 + 2] = c.b * f; col[i * 4 + 3] = typeof o.a === 'function' ? o.a(P[i * 3]) : o.a ?? 1;
  }
  return { pos: P, nor: g.attributes.normal.array, col, cap: new THREE.Color(o.cap ?? colore), foglia: o.a === FOGLIA, nucleo: !!o.nucleo };
}
const box = (w, h, d, c, o) => { const g = new THREE.BoxGeometry(w, h, d), m = Math.min(w, h, d); return pezzo(o?.a === PIETRA && m > 0.2 ? scabro(g, Math.min(0.05, m * 0.06)) : o?.a === TEGOLA ? scabro(g, 0.018) : g, c, o); };
const cil = (a, b, h, s, c, o) => pezzo(new THREE.CylinderGeometry(a, b, h, s), c, o);
/** Sposta un poco i vertici, tutti insieme quelli uguali: bordi irregolari, senza buchi. */
function scabro(g, k) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, sm = Math.random() * 99, h = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233 + sm) * 43758.5453; return x - Math.floor(x) - 0.5; }; for (let i = 0; i < p.length; i += 3) { const a = Math.round(p[i] * 400) + Math.round(p[i + 1] * 400) * 1.7 + Math.round(p[i + 2] * 400) * 2.9; for (let j = 0; j < 3; j++) p[i + j] += h(a, j + 1) * 2 * k; } return g; }
/** Ciuffo di foglie: poche facce grandi, più larghe che alte. */
const palla = (r, c, o = {}) => { const g = new THREE.IcosahedronGeometry(r, r > 0.55 ? 1 : 0); g.scale(1, o.alto || 0.84, 1); return pezzo(scabro(g, r * 0.13), c, { a: FOGLIA, ...o }); };
/** Gonna d'abete: cono con l'orlo a punte che scendono. */
const gonna = (r, h, c, o) => { const g = new THREE.ConeGeometry(r, h, 10, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.round((Math.atan2(p.getX(i), p.getZ(i)) + 7) / 0.6283), k = Math.hypot(p.getX(i), p.getZ(i)) < 0.01 ? 0 : a & 1; p.setX(i, p.getX(i) * (1 - k * 0.24)); p.setZ(i, p.getZ(i) * (1 - k * 0.24)); p.setY(i, p.getY(i) + (k ? h * 0.1 : -h * 0.05)); } return pezzo(g, c, { a: FOGLIA, ...o }); };
function prisma(w, h, d, c, o) { // tetto a capanna pieno, colmo lungo x
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return pezzo(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), c, o);
}

export function fondi(parti) {
  let n = 0, k = 0; for (const p of parti) n += p.pos.length / 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4);
  for (const p of parti) { pos.set(p.pos, k * 3); nor.set(p.nor, k * 3); col.set(p.col, k * 4); k += p.pos.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); return g;
}
export { box, cil, pezzo, palla };

/* ---------- costruzioni (coordinate locali, piede a y=0) ---------- */
const PI = Math.PI, scegli = a => a[Math.random() * a.length | 0], L1 = 0x5a3d2a, L2 = 0x7a5638, OP = { a: PIETRA }, le = (o = {}) => ({ a: LEGNO, cap: 0xd0a070, ...o }), pi = (o = {}) => ({ a: PIETRA, cap: 0xb8b4ac, ...o });
/** Drappo strappato attaccato all'asta in x: tante strisce, così può piegarsi e anche essere tagliato. */
function drappo(x, y, w, h, c, z = 0) { const p = [], n = 8; for (let i = 0; i < n; i++) p.push(box(w / n, h, 0.02, c, { p: [x + (i + 0.5) * w / n, y, z], a: q => STOFFA + 0.08 * Math.min(1, Math.max(0, (q - x) / w)) })); return p; }
const me = (o = {}) => ({ a: METALLO, cap: 0xb0b4bc, ...o });
function stendardo(c = 0xd01a1c) { return [cil(0.05, 0.07, 5, 8, 0xb8bcc8, me({ p: [0, 2.4, 0] })), cil(0.3, 0.4, 0.4, 10, 0x8e9096, pi({ p: [0, 0.12, 0] })), pezzo(new THREE.OctahedronGeometry(0.14), 0xf0c040, me({ p: [0, 5, 0] })), ...drappo(0.06, 4.15, 2.3, 1.35, c)]; }
function braciere() { const p = [cil(0.55, 0.3, 0.42, 12, 0xa8a098, me({ p: [0, 1.05, 0] })), cil(0.44, 0.44, 0.1, 10, 0xff7a1a, { a: LUCE, p: [0, 1.27, 0] }), cil(0.34, 0.45, 0.2, 10, 0x8e9096, pi({ p: [0, 0.06, 0] }))]; for (let i = 0; i < 3; i++) { const a = i * 2.09; p.push(cil(0.035, 0.05, 1.05, 6, 0xb8bcc8, me({ p: [Math.sin(a) * 0.25, 0.5, Math.cos(a) * 0.25], r: [Math.cos(a) * -0.18, 0, Math.sin(a) * 0.18] }))); } return p; }
function scudi() { const p = [box(2.6, 0.12, 0.12, L1, le({ p: [0, 1.15, 0] })), box(2.6, 0.12, 0.12, L1, le({ p: [0, 0.35, 0.1] }))]; for (const x of [-1.25, 1.25]) p.push(box(0.12, 1.4, 0.12, L1, le({ p: [x, 0.6, 0] }))); [0xe4e8f0, 0xd0a050, 0xe4e8f0].forEach((c, i) => { const x = -0.8 + i * 0.8; p.push(cil(0.36, 0.38, 0.07, 18, c, me({ p: [x, 0.75, 0.16], r: [1.45, 0, 0] })), pezzo(new THREE.SphereGeometry(0.13, 14, 10), 0xe8ecf4, me({ p: [x, 0.76, 0.2] }))); }); for (const x of [-0.4, 0.4]) p.push(box(0.08, 1.1, 0.025, 0xe8ecf4, me({ p: [x, 0.95, 0.12] })), box(0.3, 0.06, 0.06, 0xd0a050, me({ p: [x, 1.5, 0.12] })), cil(0.025, 0.025, 0.25, 6, L1, { p: [x, 1.64, 0.12] })); return p; }
function torre(R = 2.7, file = 8) {
  const p = [cil(R - 0.25, R - 0.25, file * 1.1 + 1, 12, 0x3a3a42, { p: [0, file * 0.55 - 0.5, 0], nucleo: true, cap: 0x55555e })], G = [0x9a9ca2, 0x888a92, 0xa9a9ab, 0x938f8d], N = R > 4 ? 16 : 12;
  for (let r = -1; r < file; r++) for (let i = 0; i < N; i++) { const a = (i + (r & 1) / 2) / N * PI * 2; p.push(box(2 * PI * R / N * 1.02, 1.08, 0.62, scegli(G), pi({ p: [Math.sin(a) * R, r * 1.1 + 0.55, Math.cos(a) * R], r: [0, a, 0] }))); }
  const H = file * 1.1;
  p.push(cil(R + 0.6, R + 0.3, 0.6, 12, 0x84868e, pi({ p: [0, H + 0.3, 0] })));
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; p.push(box(R * 0.41, 0.95, 0.5, 0x9a9ca2, pi({ p: [Math.sin(a) * (R + 0.3), H + 1.05, Math.cos(a) * (R + 0.3)], r: [0, a, 0] }))); }
  const cono = R < 2.5, y0 = cono ? 4.6 : 0; if (cono) for (let i = 0; i < 3; i++) p.push(cil((R + 0.85) * (1 - (i + 1) / 3) + 0.05, (R + 0.95) * (1 - i / 3) + 0.12, 1.7, 9, TETTI[1][i], { a: TEGOLA, p: [0, H + 1.35 + i * 1.6, 0], r: [0, i * 0.3, 0], cap: 0xb36a4a }));
  p.push(cil(0.06, 0.08, 4, 6, 0xb8bcc8, me({ p: [0, H + 2.5 + y0, 0] })), ...drappo(0.06, H + 3.7 + y0, 2.7, 1.5, 0xd01a1c));
  for (let y = 2.6, i = 0; y < H - 1; y += 2.6, i++) for (const a of [0.3 - (i & 1) * 0.8, PI + 0.4]) p.push(box(0.5, 1.1, 0.2, 0xffb347, { p: [Math.sin(a) * (R + 0.26), y, Math.cos(a) * (R + 0.26)], r: [0, a, 0], a: LUCE }), box(0.8, 0.18, 0.3, 0x74767e, pi({ p: [Math.sin(a) * (R + 0.3), y - 0.66, Math.cos(a) * (R + 0.3)], r: [0, a, 0] })));
  p.push(box(1.3, 2.1, 0.3, L1, le({ p: [0, 1, R + 0.22] })), box(1.7, 0.3, 0.4, 0x74767e, pi({ p: [0, 2.2, R + 0.24] })), box(0.9, 2.6, 0.05, 0xb3262c, { p: [0, H - 1.9, R + 0.36] }), box(0.4, 0.4, 0.06, 0xf0c040, { p: [0, H - 1.7, R + 0.38], r: [0, 0, PI / 4] }));
  return p;
}
function mura(w) {
  const p = []; for (let r = -1; r < 5; r++) { const n = Math.round(w / 1.5); for (let i = 0; i < n; i++) p.push(box(w / n * 0.99, 0.98, 1, scegli([0x9a9ca2, 0x888a92, 0xa9a9ab]), pi({ p: [-w / 2 + (i + 0.5) * w / n, r + 0.5, 0] }))); }
  for (let i = 0; i < w / 1.6 - 0.5; i++) p.push(box(0.9, 0.8, 0.45, 0x9a9ca2, pi({ p: [-w / 2 + 0.6 + i * 1.6, 5.4, 0.28] }))); return p;
}
const casaH = o => (o.piani || 1) * (o.piani > 1 ? 2.4 : o.h || 2.7);
const TETTI = [[0x8a3a3a, 0x9a4644, 0x743036, 0x8c4a40], [0x3f5a7c, 0x4a688c, 0x36506e, 0x55708c], [0x7a5a3a, 0x8c6a44, 0x684a30, 0x80623c], [0x3f6a4a, 0x4a7a54, 0x365c42, 0x567e56]], MURI = [0xd8d2dc, 0xeed9a8, 0xe0b49c, 0xb8d0d4], FIORI = [0xe04a6a, 0xf0c030, 0xf0f0ff, 0x9a5ae0];
/** Casa a graticcio: pannelli, travi, tegole, porta, fioriere e lanterna sono tutti pezzi veri. */
function casa(o = {}) {
  const w = o.w || 7, d = o.d || 4.6, h = casaH(o), camino = o.camino !== false, f = (o.piani || 1) * 2, m0 = MURI[o.muro || 0], T = TETTI[o.tetto || 0], L = 0x5a3826;
  const p = [box(w - 0.3, h + 0.8, d - 0.3, 0x2a2430, { p: [0, h / 2 - 0.4, 0], nucleo: true, cap: 0x4a3b36 }), box(w + 0.3, 1.4, d + 0.3, 0x8a878c, pi({ p: [0, -0.45, 0] }))];
  const lato = (n, len, m, fr) => {
    const u = len / n, por = fr ? n >> 1 : -1;
    for (let i = 0; i < n; i++) for (let j = 0; j < f; j++) {
      const x = -len / 2 + (i + 0.5) * u, v = h / f, y = (j + 0.5) * v; p.push(box(u * 0.98, v * 0.98, 0.16, m0, { p: [x, y, 0], m, a: MURO, cap: 0xe8dcc8 }));
      if (i === por && j < 2) { if (!j) p.push(box(u * 0.86, v * 1.6, 0.12, [0x7a4a2a, 0x3f6a5a, 0x8a3a3a, 0x4a5a8a][o.tetto || 0], le({ p: [x, v * 0.8, 0.1], m })), box(u * 1.05, 0.16, 0.2, L, le({ p: [x, v * 1.66, 0.12], m })), box(u * 1.2, 0.22, 0.7, 0x9a969a, pi({ p: [x, 0.02, 0.4], m })), box(u * 1.9, 0.1, 1, T[0], { a: TEGOLA, p: [x, v * 1.98, 0.5], r: [0.5, 0, 0], m }), box(0.09, 0.09, 0.85, L, le({ p: [x - u * 0.8, v * 1.72, 0.35], r: [-0.75, 0, 0], m })), box(0.09, 0.09, 0.85, L, le({ p: [x + u * 0.8, v * 1.72, 0.35], r: [-0.75, 0, 0], m })), box(0.07, 0.07, 0.08, 0xf0c040, { a: METALLO, p: [x + u * 0.27, v * 0.8, 0.19], m })); }
      else if (j & 1 && i % 2 === (fr ? (por + 1) % 2 : 1)) {
        p.push(box(u * 0.55, v * 0.6, 0.12, 0xffc25a, { p: [x, y, 0.06], m, a: LUCE }), box(0.07, v * 0.62, 0.05, L, le({ p: [x, y, 0.13], m })), box(u * 0.56, 0.06, 0.05, L, le({ p: [x, y, 0.13], m })));
        for (const s of [-1, 1]) p.push(box(u * 0.2, v * 0.64, 0.06, T[1], le({ p: [x + s * u * 0.39, y, 0.13], m })));
        if (fr) { p.push(box(u * 0.8, 0.18, 0.26, L2, le({ p: [x, y - v * 0.42, 0.24], m }))); for (let k = 0; k < 5; k++) p.push(pezzo(new THREE.IcosahedronGeometry(0.1, 0), k & 1 ? 0x4f9a34 : FIORI[(i + (o.tetto || 0)) % 4], { p: [x + (k - 2) * u * 0.15, y - v * 0.3, 0.26 + (k & 1) * 0.05], m })); }
      } else if (i % 3 === 0) p.push(box(0.12, Math.hypot(u, v) * 0.86, 0.1, L, le({ p: [x, y, 0.08], r: [0, 0, j & 1 ? 0.75 : -0.75], m })));
    }
    for (let i = 0; i <= n; i++) p.push(box(0.17, h, 0.14, L, le({ p: [-len / 2 + i * u, h / 2, 0.06], m }))); for (let j = 0; j <= f; j++) p.push(box(len, 0.17, 0.15, L, le({ p: [0, Math.min(h - 0.09, Math.max(0.09, j * h / f)), 0.07], m })));
  };
  const M = (x, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z), nl = Math.round(w / 1.15), nc = Math.round(d / 1.15);
  lato(nl, w, M(0, d / 2, 0), true); lato(nl, w, M(0, -d / 2, PI)); lato(nc, d, M(w / 2, 0, PI / 2)); lato(nc, d, M(-w / 2, 0, -PI / 2));
  const rh = d * 0.62, sl = Math.hypot(d / 2 + 0.5, rh + 0.25), an = Math.atan2(rh + 0.25, d / 2 + 0.5);
  p.push(prisma(w - 0.1, rh, d, m0, { p: [0, h, 0], nucleo: true, a: MURO, cap: 0x5a4030 }));
  for (const s of [-1, 1]) p.push(cil(0.32, 0.32, 0.1, 10, 0xffc25a, { p: [s * (w / 2 - 0.02), h + rh * 0.42, 0], r: [0, 0, PI / 2], a: LUCE }));
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const t = (j + 0.5) / 4; p.push(box((w + 0.8) / 7 * 1.01, 0.17, sl / 4 * 1.12, scegli(T), { a: TEGOLA, p: [-(w + 0.8) / 2 + (i + 0.5) * (w + 0.8) / 7, h - 0.2 + (rh + 0.3) * (1 - t) + 0.12 - j * 0.012 + (j === 3 ? 0.07 : 0) + Math.abs(i - 3) * 0.035, s * (d / 2 + 0.5) * t], r: [s * (j === 3 ? an * 0.78 : an), 0, 0], cap: 0xb36a4a })); }
  p.push(box(w + 0.9, 0.2, 0.3, T[2], { a: TEGOLA, p: [0, h + rh + 0.2, 0] }));
  if (w > 5.5) { const z = d * 0.3, y = h + rh * 0.34, b = 1.15; for (const x of w > 7 ? [-w * 0.24, w * 0.24] : [w * 0.2]) p.push(box(b, 0.95, 1.1, m0, { a: MURO, p: [x, y + 0.45, z], cap: 0xe8dcc8 }), prisma(1.1, 0.6, b, m0, { a: MURO, p: [x, y + 0.92, z], r: [0, PI / 2, 0] }), box(b * 0.55, 0.62, 0.1, 0xffc25a, { a: LUCE, p: [x, y + 0.5, z + 0.56] }), box(0.06, 0.64, 0.05, L, le({ p: [x, y + 0.5, z + 0.62] })), box(b * 0.56, 0.06, 0.05, L, le({ p: [x, y + 0.5, z + 0.62] })), ...[-1, 1].map(q => box(0.95, 0.12, 1.4, T[1], { a: TEGOLA, p: [x + q * 0.33, y + 1.27, z + 0.05], r: [0, 0, -q * 0.82], cap: 0xb36a4a }))); }
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p.push(roccia(0.34, 0x9a969a, { p: [x * (w / 2 + 0.1), 0.12, z * (d / 2 + 0.1)], r: [0, x + z, 0] }));
  p.push(palla(0.5, 0x4f9a34, { p: [w * 0.36, 0.25, d / 2 + 0.42] }), palla(0.38, 0x79b83a, { p: [w * 0.36 - 0.55, 0.18, d / 2 + 0.45] }));
  if (camino) { const H = h + rh + 0.9, n = Math.ceil(H / 0.72); for (let i = 0; i < n; i++) p.push(box(0.95, 0.72, 0.95, [0x8a5048, 0x9a5c50][i & 1], pi({ p: [w / 2 + 0.3, i * 0.72, 0.3] }))); p.push(box(1.15, 0.2, 1.15, 0x74767e, pi({ p: [w / 2 + 0.3, n * 0.72 - 0.28, 0.3] }))); }
  return p;
}
/** Alberi sfaccettati: tronco storto con radici, chiome a grappoli, abeti a gonne, pioppi alti. tipo: 0 quercia, 1 autunno, 2 ciliegio, 3 abete, 4 pioppo */
function albero(s = 1, tipo = 0) {
  const p = [], T = 0x6b4630, C = [[0x4c9a2a, 0x3a8428, 0x79b83a], [0xe08a2a, 0xc8662a, 0xf0b840], [0xf09ab8, 0xe47aa4, 0xffc8da], [0x2f7a4a, 0x26683f, 0x45955a], [0x7aa83a, 0x5f9634, 0xa0c050]][tipo], h = 3 * s, cap = [0x9fd05a, 0xf0c868, 0xffd8e6, 0x6ab87a, 0xb8d870][tipo];
  const tronco = (n, H, r0, r1, st) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; p.push(cil(r0 + (r1 - r0) * b, r0 + (r1 - r0) * a, H / n * 1.04, 6, T, le({ p: [Math.sin(i * 1.3) * st, (i + 0.5) * H / n - 0.15, Math.cos(i * 1.7) * st], r: [0, i * 0.5, 0] }))); } };
  const radici = r => { for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; p.push(cil(0.03 * s, 0.17 * s, 0.85 * s, 5, T, le({ p: [Math.cos(a) * r, 0.1 * s, Math.sin(a) * r], r: [Math.sin(a) * -0.95, 0, Math.cos(a) * 0.95] }))); } };
  if (tipo === 3) { tronco(2, h * 0.7, 0.26 * s, 0.17 * s, 0.02); radici(0.3 * s); for (let i = 0; i < 5; i++) { const k = 1 - i / 5.6; p.push(gonna(1.95 * s * k + 0.12, 1.75 * s * (0.72 + k * 0.4), C[i % 3], { p: [Math.sin(i * 2) * 0.06, (1.35 + i * 0.98) * s, 0], r: [0, i * 0.7, 0], cap })); } return p; }
  if (tipo === 4) { tronco(2, h * 0.5, 0.22 * s, 0.17 * s, 0.03); radici(0.24 * s); [[0.78, 1.9], [0.98, 3], [0.88, 4.15], [0.6, 5.2]].forEach(([r, y], i) => p.push(palla(r * s, C[i % 3], { p: [Math.sin(i * 2.1) * 0.12, y * s, Math.cos(i * 2.1) * 0.12], alto: 1.25, cap }))); return p; }
  tronco(4, h * 1.12, 0.36 * s, 0.21 * s, 0.07 * s); radici(0.38 * s);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6; p.push(cil(0.06 * s, 0.12 * s, 1.3 * s, 5, T, le({ p: [Math.cos(a) * 0.42 * s, h * 0.93, Math.sin(a) * 0.42 * s], r: [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8] }))); }
  p.push(palla(1.7 * s, C[0], { p: [0, h + 1 * s, 0], cap }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random() * 0.7; p.push(palla((0.95 + Math.random() * 0.4) * s, C[i % 3], { p: [Math.cos(a) * 1.5 * s, h + (0.3 + (i & 1) * 0.55 + Math.random() * 0.3) * s, Math.sin(a) * 1.5 * s], cap })); }
  p.push(palla(1.1 * s, C[2], { p: [0.25 * s, h + 2.15 * s, 0.1], cap })); if (tipo === 0 && s < 1.3) p.push(...frutti(0, h + 0.4 * s, 0, 3 * s, 3 * s, 0xe04030, 9, 0.12)); return p;
}
function betulla() { const p = []; for (let i = 0; i < 8; i++) p.push(cil(0.15 - i * 0.008, 0.165 - i * 0.008, 0.66, 6, i % 3 === 1 ? 0x5a5650 : 0xf0ece2, { a: MURO, p: [Math.sin(i * 0.5) * 0.16, i * 0.62, 0], r: [0, i, 0], cap: 0xe0c090 })); for (let i = 0; i < 7; i++) p.push(palla(0.82 - i * 0.06, [0xa8cc42, 0x8ab83a, 0xd0d850][i % 3], { p: [Math.cos(i * 2.3) * (0.75 - i * 0.07), 3.1 + i * 0.48, Math.sin(i * 2.3) * (0.75 - i * 0.07)] })); return p; }
function rovine() {
  const p = [box(9, 0.9, 5.2, 0xb5aa96, pi({ p: [0, -0.1, 0] }))];
  for (const z of [-1.9, 1.9]) for (let i = 0; i < 4; i++) { const n = z < 0 || i < 3 ? 5 : 2; for (let j = 0; j < n; j++) p.push(cil(0.36, 0.38, 0.78, 10, [0xc8bda7, 0xb8ad98][j & 1], pi({ p: [-3.6 + i * 2.4, 0.75 + j * 0.78, z], r: [0, j, 0] }))); if (n === 5) p.push(box(1, 0.3, 1, 0xc8bda7, pi({ p: [-3.6 + i * 2.4, 4.6, z] }))); if (n === 5 && i < (z < 0 ? 3 : 2)) p.push(box(2.36, 0.65, 0.85, 0xb8ad98, pi({ p: [-2.4 + i * 2.4, 5.08, z] }))); }
  return p;
}
function mulino() {
  const p = [cil(1.2, 2, 9, 8, 0x2f2a30, { p: [0, 4, 0], nucleo: true })];
  for (let r = 0; r < 7; r++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, R = 2.25 - r * 0.13; p.push(box(R * 0.83, 1.22, 0.3, r < 2 ? 0x9a969a : [0x9a7050, 0x8a6246, 0xa87e5a][(r + i) % 3], { a: r < 2 ? PIETRA : LEGNO, p: [Math.sin(a) * R, r * 1.2 + 0.2, Math.cos(a) * R], r: [0, a, 0], cap: 0xc99a68 })); }
  p.push(cil(0.1, 2, 2, 8, 0x8c3a3a, { a: TEGOLA, p: [0, 9.2, 0], cap: 0xb36a4a }), box(1.1, 2, 0.2, L1, le({ p: [0, 1, 2.45] }))); for (const y of [3.6, 6]) p.push(box(0.6, 0.8, 0.12, 0xffc25a, { a: LUCE, p: [0, y, 2.3 - y * 0.1] })); return p;
}
function pale() { const p = [cil(0.3, 0.3, 0.9, 8, L1, { r: [PI / 2, 0, 0] })]; for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationZ(i * PI / 2); p.push(box(0.16, 4.4, 0.12, L1, le({ p: [0, 2.2, 0.2], m })), box(0.95, 3.2, 0.06, 0xe8dcc8, { a: STOFFA, p: [0.5, 2.7, 0.2], m })); for (let k = 0; k < 4; k++) p.push(box(1, 0.07, 0.08, L2, le({ p: [0.5, 1.3 + k * 0.9, 0.24], m }))); } return p; }
function staccio(n = 6) { const p = []; for (let i = 0; i <= n; i++) p.push(box(0.14, 1.2, 0.14, L1, le({ p: [i * 1.4 - n * 0.7, 0.4, 0] }))); for (let i = 0; i < n; i++) for (const y of [0.45, 0.8]) p.push(box(1.4, 0.1, 0.07, L2, le({ p: [i * 1.4 - n * 0.7 + 0.7, y, 0] }))); return p; }
const roccia = (r, c, o) => { const g = new THREE.DodecahedronGeometry(r, 0); g.scale(1.1, 0.78, 0.95); return pezzo(scabro(g, r * 0.14), c, pi(o)); };
const masso = r => [roccia(r, 0xa2a4ae, { p: [0, r * 0.28, 0] }), roccia(r * 0.55, 0x8d909c, { p: [r * 1.0, r * 0.12, r * 0.35], r: [0.4, 2, 0] }), roccia(r * 0.34, 0xb4b4ba, { p: [-r * 0.85, r * 0.05, r * 0.6], r: [0, 1, 0.3] })];
const barile = (x, z, y = 0, s = 1) => [cil(0.33 * s, 0.29 * s, 0.42 * s, 10, 0x9a6a3c, le({ p: [x, y + 0.21 * s, z], r: [PI, 0, 0] })), cil(0.29 * s, 0.33 * s, 0.42 * s, 10, 0x9a6a3c, le({ p: [x, y + 0.63 * s, z] })), ...[0.18, 0.66].map(q => cil(0.335 * s, 0.335 * s, 0.06, 10, 0xb0aca8, me({ p: [x, y + q * s, z] })))];
const cassa = (x, y, z, s, a = 0) => [box(s, s, s, 0xa87c4c, le({ p: [x, y + s / 2, z], r: [0, a, 0] })), box(s * 1.05, s * 0.14, s * 1.05, L1, le({ p: [x, y + s * 0.07, z], r: [0, a, 0] })), box(s * 1.05, s * 0.14, s * 1.05, L1, le({ p: [x, y + s * 0.93, z], r: [0, a, 0] }))];
const ruota = (x, y, z, r = 0.45) => [cil(r, r, 0.1, 14, L1, le({ p: [x, y, z], r: [PI / 2, 0, 0] })), cil(r * 0.25, r * 0.25, 0.18, 8, 0x3a3a44, { p: [x, y, z], r: [PI / 2, 0, 0] })];
const frutti = (x, y, z, w, d, c, n = 14, r = 0.09) => Array.from({ length: n }, () => pezzo(new THREE.IcosahedronGeometry(r, 1), c, { p: [x + (Math.random() - 0.5) * w, y + Math.random() * 0.1, z + (Math.random() - 0.5) * d] }));
function lampione() { return [cil(0.05, 0.09, 2.7, 8, 0x7c808c, me({ p: [0, 1.3, 0] })), cil(0.2, 0.26, 0.3, 8, 0x55555e, pi({ p: [0, 0.1, 0] })), box(0.5, 0.06, 0.06, 0x7c808c, me({ p: [0.2, 2.6, 0] })), box(0.24, 0.34, 0.24, 0xffc860, { a: LUCE, p: [0.42, 2.34, 0] }), cil(0.02, 0.22, 0.16, 4, 0x7c808c, { a: METALLO, p: [0.42, 2.59, 0], r: [0, PI / 4, 0] })]; }
function fontana() {
  const p = [cil(2.3, 2.4, 0.35, 16, 0xa9a9ab, pi({ p: [0, 0.05, 0] })), cil(1.75, 1.75, 0.1, 24, 0x2a6a7a, { a: SPECCHIO, p: [0, 0.62, 0] }), cil(0.3, 0.4, 2, 10, 0xb8b4b0, pi({ p: [0, 1.1, 0] })), cil(1, 0.35, 0.35, 14, 0xc8c4c0, pi({ p: [0, 2, 0] })), cil(0.86, 0.86, 0.06, 14, 0x2a6a7a, { a: SPECCHIO, p: [0, 2.17, 0] }), cil(0.12, 0.2, 0.8, 8, 0xb8b4b0, pi({ p: [0, 2.5, 0] })), pezzo(new THREE.IcosahedronGeometry(0.24, 1), 0xf0c040, me({ p: [0, 3, 0] }))];
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; p.push(box(0.92, 0.55, 0.32, 0xb8b4b0, pi({ p: [Math.sin(a) * 1.95, 0.45, Math.cos(a) * 1.95], r: [0, a, 0] }))); } return p;
}
function bancarella(i = 0) {
  const C = [0xc83a3a, 0x3a6ac8, 0xd89a2a, 0x3a9a5a][i], p = [box(2.6, 0.9, 1, L2, le({ p: [0, 0.45, 0] })), box(2.8, 0.1, 1.2, 0xb88a58, le({ p: [0, 0.93, 0] }))]; for (const x of [-1.3, 1.3]) for (const z of [-0.55, 0.55]) p.push(cil(0.05, 0.05, 2.5, 6, L1, le({ p: [x, 1.25, z] })));
  for (let k = 0; k < 6; k++) p.push(box(0.51, 0.07, 1.8, k & 1 ? 0xf4ecdc : C, { a: STOFFA, p: [-1.28 + k * 0.51, 2.5, 0.1], r: [0.22, 0, 0] }), box(0.51, 0.26, 0.05, k & 1 ? 0xf4ecdc : C, { a: STOFFA, p: [-1.28 + k * 0.51, 2.2, 0.98] }));
  const F = [[0xd83030, 0xf0a030, 0x7ac040], [0x9ab0c8, 0xb0c8d8, 0x8898b0], [0xd8a860, 0xc89048, 0xe8c080], [0xf080a8, 0xf0e050, 0x9a6af0]][i]; F.forEach((c, k) => { const x = -0.85 + k * 0.85; p.push(box(0.75, 0.14, 0.8, L1, le({ p: [x, 1.04, 0.05] })), ...frutti(x, 1.15, 0.05, 0.55, 0.6, c, 12)); }); return p.concat(cassa(1.75, 0, 0.3, 0.5, 0.3), barile(-1.8, 0.2, 0, 0.9));
}
function panca() { return [box(1.7, 0.09, 0.5, 0xa87c4c, le({ p: [0, 0.48, 0] })), box(1.7, 0.4, 0.07, 0xa87c4c, le({ p: [0, 0.85, -0.24], r: [-0.12, 0, 0] })), ...[-0.7, 0.7].map(x => box(0.12, 0.5, 0.45, 0x74767e, pi({ p: [x, 0.22, 0] })))]; }
function festone(w) { const p = [-w / 2, w / 2].map(x => cil(0.06, 0.08, 4.4, 6, L1, le({ p: [x, 2, 0] }))), n = 18; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 4 - Math.sin(t * PI) * 0.9; p.push(box(w / n, 0.03, 0.03, 0x4a4450, { p: [(t - 0.5) * w, y, 0], r: [0, 0, -Math.cos(t * PI) * 0.25] }), i % 3 === 1 ? pezzo(new THREE.IcosahedronGeometry(0.11, 1), 0xffc860, { a: LUCE, p: [(t - 0.5) * w, y - 0.16, 0] }) : pezzo(new THREE.ConeGeometry(0.22, 0.42, 3), [0xe04a4a, 0xf0c030, 0x4a8ae0, 0x5ac06a][i % 4], { a: STOFFA, p: [(t - 0.5) * w, y - 0.22, 0], r: [PI, 0, 0] })); } return p; }
function carro() { const p = [box(2.2, 0.12, 1.2, 0xa87c4c, le({ p: [0, 0.62, 0] })), box(1.8, 0.08, 0.1, L1, le({ p: [1.9, 0.5, 0.4], r: [0, 0, -0.14] })), box(1.8, 0.08, 0.1, L1, le({ p: [1.9, 0.5, -0.4], r: [0, 0, -0.14] }))]; for (const z of [-0.58, 0.58]) p.push(box(2.2, 0.4, 0.07, 0x9a6a3c, le({ p: [0, 0.85, z] })), ...ruota(-0.4, 0.45, z * 1.15)); return p.concat(frutti(0, 0.85, 0, 1.8, 0.9, 0xe08a2a, 26, 0.17)); }
const balla = (x, z, y = 0, a = 0) => [cil(0.62, 0.62, 1.1, 14, 0xd8b04a, le({ p: [x, y + 0.6, z], r: [PI / 2, 0, a] })), ...[-0.3, 0.3].map(q => cil(0.635, 0.635, 0.06, 14, 0x8a5a2a, { p: [x + Math.sin(-a) * -q * 0, y + 0.6, z + q], r: [PI / 2, 0, a] }))];
const balle = () => [...balla(0, 0), ...balla(1.35, 0.2), ...balla(0.66, 0.1, 1.05)], barili = () => [...barile(0, 0), ...barile(0.75, 0.15), ...barile(0.4, -0.6, 0, 0.8)], casse = () => [...cassa(0, 0, 0, 0.8, 0.2), ...cassa(0.95, 0, 0.1, 0.65, -0.3), ...cassa(0.2, 0.8, 0, 0.55, 0.6)];
function legna() { const p = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) p.push(cil(0.15, 0.15, 1.1, 8, 0x7a5638, le({ p: [(i - (4 - r) / 2) * 0.31, 0.15 + r * 0.27, 0], r: [PI / 2, 0, 0] }))); return p; }
function pozzo() { const p = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = (i + (r & 1) / 2) / 9 * PI * 2; p.push(box(0.6, 0.32, 0.26, scegli([0x9a9ca2, 0x888a92]), pi({ p: [Math.sin(a) * 0.8, r * 0.32 + 0.1, Math.cos(a) * 0.8], r: [0, a, 0] }))); } p.push(cil(0.7, 0.7, 0.05, 12, 0x2a6a7a, { a: SPECCHIO, p: [0, 0.6, 0] })); for (const x of [-0.85, 0.85]) p.push(box(0.12, 2.2, 0.12, L1, le({ p: [x, 1.1, 0] }))); p.push(cil(0.07, 0.07, 1.8, 6, L2, le({ p: [0, 1.8, 0], r: [0, 0, PI / 2] })), cil(0.16, 0.13, 0.28, 8, L2, le({ p: [0, 1.25, 0] }))); for (const s of [-1, 1]) p.push(box(2.2, 0.1, 0.95, 0x8a3a3a, { a: TEGOLA, p: [0, 2.35, s * 0.4], r: [s * 0.6, 0, 0] })); return p; }
function cartello() { return [box(0.13, 2, 0.13, L1, le({ p: [0, 0.9, 0] })), box(1.1, 0.3, 0.07, 0xb88a58, le({ p: [0.3, 1.65, 0.08], r: [0, 0, 0.06] })), box(0.95, 0.28, 0.07, 0xb88a58, le({ p: [-0.25, 1.25, 0.08], r: [0, 0, -0.08] })), ...frutti(0, 0.05, 0.1, 0.5, 0.4, 0x5aa034, 6, 0.12)]; }
function aiuola() { const p = [], c = scegli(FIORI); for (let i = 0; i < 7; i++) p.push(box(0.42, 0.24, 0.2, 0xa09aa0, pi({ p: [Math.sin(i * 0.9) * 0.72, 0.05, Math.cos(i * 0.9) * 0.72], r: [0, i * 0.9, 0] }))); for (let i = 0; i < 4; i++) p.push(palla(0.36, 0x4a9a30, { p: [Math.cos(i * 1.6) * 0.3, 0.2, Math.sin(i * 1.6) * 0.3] })); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * 0.65; p.push(pezzo(new THREE.IcosahedronGeometry(0.085, 0), i % 3 ? c : 0xffe070, { p: [Math.cos(a) * r, 0.5 - r * 0.2 + Math.random() * 0.12, Math.sin(a) * r] })); } return p; }
function cespuglio() { const p = []; for (let i = 0; i < 4; i++) p.push(palla(0.5 + Math.random() * 0.3, [0x3f8a28, 0x57a030][i & 1], { p: [Math.cos(i * 1.7) * 0.5, 0.3, Math.sin(i * 1.7) * 0.5] })); if (Math.random() < 0.7) p.push(...frutti(0, 0.75, 0, 1.2, 1.2, scegli([0xd83048, 0x5a5ae0, 0xffffff]), 9, 0.06)); return p; }
function funghi() { const p = []; for (let i = 0; i < 6; i++) { const x = Math.cos(i * 2.2) * 0.5, z = Math.sin(i * 2.2) * 0.5, s = 0.5 + (i % 3) * 0.3; p.push(cil(0.06 * s, 0.09 * s, 0.4 * s, 7, 0xf0e8d8, { p: [x, 0.18 * s, z] }), pezzo(new THREE.SphereGeometry(0.24 * s, 10, 5, 0, 6.3, 0, 1.6), 0xd83838, { p: [x, 0.36 * s, z] })); for (let k = 0; k < 4; k++) p.push(pezzo(new THREE.IcosahedronGeometry(0.035 * s, 0), 0xffffff, { p: [x + Math.cos(k * 1.6) * 0.15 * s, 0.55 * s, z + Math.sin(k * 1.6) * 0.15 * s] })); } return p; }
function orto() { const p = [], c = scegli([0x7ac040, 0xe08a2a, 0x9a4ac0]); for (let r = 0; r < 4; r++) { p.push(box(3.4, 0.22, 0.5, 0x5a3a24, { p: [0, 0.05, r * 0.85 - 1.3] })); for (let i = 0; i < 7; i++) p.push(palla(0.2, 0x5aa83a, { p: [i * 0.48 - 1.45, 0.28, r * 0.85 - 1.3] }), pezzo(new THREE.IcosahedronGeometry(0.11, 0), c, { p: [i * 0.48 - 1.45, 0.36, r * 0.85 - 1.22] })); } return p; }
function bucato() { const p = [-1.6, 1.6].map(x => cil(0.05, 0.06, 2.2, 6, L1, le({ p: [x, 1, 0] }))); p.push(box(3.2, 0.03, 0.03, 0xd8d0c0, { p: [0, 1.95, 0] })); [0xe8e4f0, 0xd85a5a, 0x5a8ad8, 0xf0d060, 0xe8e4f0].forEach((c, i) => p.push(box(0.5, 0.7 + (i & 1) * 0.25, 0.04, c, { a: STOFFA, p: [-1.2 + i * 0.6, 1.58 - (i & 1) * 0.12, 0] }))); return p; }
function spaventapasseri() { return [box(0.1, 2, 0.1, L1, le({ p: [0, 0.9, 0] })), box(1.7, 0.09, 0.09, L1, le({ p: [0, 1.35, 0] })), cil(0.2, 0.36, 0.8, 8, 0x4a6ab0, { p: [0, 1.1, 0] }), box(1.2, 0.2, 0.2, 0x4a6ab0, { p: [0, 1.36, 0] }), pezzo(new THREE.IcosahedronGeometry(0.23, 1), 0xe0c070, { p: [0, 1.75, 0] }), cil(0.42, 0.44, 0.05, 12, 0xa87c3c, le({ p: [0, 1.88, 0] })), cil(0.06, 0.25, 0.4, 10, 0xa87c3c, le({ p: [0, 2.08, 0] })), ...[-0.08, 0.08].map(x => box(0.05, 0.05, 0.04, 0x1a1420, { p: [x, 1.78, 0.21] }))]; }
function statua() { const g = 0xa8aab0, p = [box(1.3, 0.8, 1.3, 0x8e9096, pi({ p: [0, 0.3, 0] })), box(1.05, 0.2, 1.05, g, pi({ p: [0, 0.8, 0] })), cil(0.28, 0.5, 1.3, 10, g, pi({ p: [0, 1.5, 0] })), pezzo(new THREE.IcosahedronGeometry(0.22, 1), g, pi({ p: [0, 2.4, 0] })), cil(0.02, 0.28, 0.5, 8, g, pi({ p: [0, 2.7, 0] })), cil(0.05, 0.05, 2.4, 6, g, pi({ p: [0.45, 2, 0.15] })), pezzo(new THREE.OctahedronGeometry(0.2), 0x7ae0ff, { a: LUCE, p: [0.45, 3.35, 0.15] })]; return p; }
function ponte() { const p = []; for (let i = 0; i < 26; i++) p.push(box(3.4, 0.16, 1, scegli([0xa87c4c, 0x9a6e40, 0xb88a58]), le({ p: [0, 0, i - 12.5] }))); for (const x of [-1.6, 1.6]) { for (let i = 0; i < 14; i++) p.push(box(0.16, 1.15, 0.16, L1, le({ p: [x, 0.5, i * 2 - 13] }))); p.push(box(0.12, 0.12, 26, L2, le({ p: [x, 1, 0] })), box(0.09, 0.09, 26, L2, le({ p: [x, 0.55, 0] }))); for (const z of [-7, 0, 7]) p.push(cil(0.24, 0.28, 5, 8, 0x8a8a92, pi({ p: [x, -2.5, z] }))); } return p; }
const ARREDI = { lampione, barili, casse, legna, carro, aiuola, cespuglio, panca, orto, balle, pozzo, bucato };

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
  constructor(scene, fumo, suono, maxMacerie) { Object.assign(this, { scene, fumo, suono, maxMacerie }); this.modelli = {}; this.blocchi = []; this.cadenti = []; this.macerie = []; this.rapiti = []; this.vento = null; this.costruisci(); }

  /** Pezzi centrati e geometria unita: più blocchi possono condividere lo stesso modello. */
  modello(parti) {
    const bb = new THREE.Box3(), v = V(0, 0, 0);
    for (const p of parti) for (let i = 0; i < p.pos.length; i += 3) bb.expandByPoint(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]));
    const c = bb.getCenter(V(0, 0, 0)), s = bb.getSize(V(0, 0, 0)), centrati = parti.map(p => { const q = new Float32Array(p.pos.length); for (let i = 0; i < q.length; i += 3) { q[i] = p.pos[i] - c.x; q[i + 1] = p.pos[i + 1] - c.y; q[i + 2] = p.pos[i + 2] - c.z; } return { ...p, pos: q }; });
    const g = fondi(centrati); g.computeBoundingSphere();
    return { parti: centrati, g, c, r: g.boundingSphere.radius, largo: Math.max(s.x, s.z) / 2, h: s.y };
  }
  metti(mod, m4, extra = {}) {
    const mesh = new THREE.Mesh(mod.g, materia); mesh.castShadow = mesh.receiveShadow = true;
    m4.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.position.copy(mod.c.clone().applyMatrix4(m4)); mesh.updateMatrixWorld(); this.scene.add(mesh);
    return { parti: mod.parti, mesh, r: mod.r, largo: mod.largo, h: mod.h, v: V(0, 0, 0), w: V(0, 0, 0), ...extra };
  }
  blocco(parti, m4, extra) { return this.metti(this.modello(parti), m4, extra); }
  via(b) { this.scene.remove(b.mesh); if (!b.comune) b.mesh.geometry.dispose(); }
  /** nome: modello condiviso, costruito una volta sola da fai() */
  pianta(nome, fai, x, z, a = 0, extra, y = 0) {
    const m = this.modelli[nome] ||= this.modello(fai()), b = this.metti(m, new THREE.Matrix4().makeRotationY(a).setPosition(x, base(x, z) + y, z), { ...extra, comune: true });
    this.blocchi.push(b); return b;
  }
  costruisci() {
    let seme = 7; const rnd = () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const occ = this.occupato = [], S = (x, z, r) => occ.push([x, z, r]), libero = (x, z, r) => Math.abs(z - fiumeZ(x)) > r + 11 && Math.hypot(x, z) < 122 && occ.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + r), P = (n, f, x, z, a, r = 1, e, y) => { S(x, z, r); return this.pianta(n, f, x, z, a, e, y); };
    S(1.5, 13, 3); // qui comincia chi gioca
    const CASE = [{}, { w: 6, d: 4.2, h: 2.5, tetto: 1 }, { w: 5.6, d: 4.4, piani: 2, tetto: 2 }, { w: 7.4, d: 5, h: 2.8, tetto: 3, muro: 1 }, { w: 5.2, d: 4.6, piani: 2, tetto: 0, muro: 2 }, { w: 6.4, d: 4.4, h: 2.7, tetto: 1, muro: 3 }, { w: 6, d: 5, piani: 2, tetto: 3, muro: 2 }];
    const cs = (i, x, z, a) => { const o = CASE[i], h = casaH(o), w = o.w || 7, d = o.d || 4.6, R = Math.max(w, d) / 2 + 0.7, cx = w / 2 + 0.3; return P('casa' + i, () => casa(o), x, z, a, R, { casa: true, fumo: [x + Math.cos(a) * cx + Math.sin(a) * 0.3, base(x, z) + h + 3.3, z - Math.sin(a) * cx + Math.cos(a) * 0.3] }); };
    // cuore del villaggio
    P('torre', () => torre(), -9.5, -13, 0, 3.6); cs(0, -1, -9.5, 0.12); P('capanno', () => casa({ w: 3, d: 2.6, h: 1.9, camino: false }), -7.2, -7.2, 0.3, 2.2);
    P('albero0', () => albero(1.5), 5, -17, 0, 2); P('albero1', () => albero(1.25), -15, -9, 0, 2);
    P('fontana', fontana, PIAZZA.x, PIAZZA.z, 0, 2.6); P('rovine', rovine, 30, -4, -0.5, 6);
    [0, 1, 2, 3].forEach(i => { const a = [0.55, 1.5, 2.55, 3.55][i], x = PIAZZA.x + Math.sin(a) * 7.4, z = PIAZZA.z + Math.cos(a) * 7.4; P('banco' + i, () => bancarella(i), x, z, a + Math.PI, 1.9); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.35; if (Math.hypot(PIAZZA.x + Math.sin(a) * 9.3 - 1.5, PIAZZA.z + Math.cos(a) * 9.3 - 13) > 7.5) P('lampione', lampione, PIAZZA.x + Math.sin(a) * 9.3, PIAZZA.z + Math.cos(a) * 9.3, a, 0.5); }
    for (const a of [1.2, 2.9, 4.6]) P('panca', panca, PIAZZA.x + Math.sin(a) * 4.4, PIAZZA.z + Math.cos(a) * 4.4, a, 0.9);
    P('festone', () => festone(11), PIAZZA.x, PIAZZA.z - 9.2, 0, 0.1); P('festone', () => festone(11), PIAZZA.x, PIAZZA.z + 9.2, 0, 0.1);
    for (const z of [30, 42, 54, -24, -36]) this.pianta('festone2', () => festone(8.4), viaX(z), z, 0); for (const x of [32, 44, -22, -34, -46]) this.pianta('festone2', () => festone(8.4), x, viaZ(x), PI / 2);
    for (let i = 0; i < 5; i++) { const a = [1.02, 2.05, 3.1, 4.35, 5.25][i], r = 11.6, x = PIAZZA.x + Math.sin(a) * r, z = PIAZZA.z + Math.cos(a) * r; if (Math.hypot(x - 1.5, z - 13) > 7) P('banco' + i % 4, () => bancarella(i % 4), x, z, a + Math.PI, 1.7); }
    const mul = (x, z, a) => { const m = P('mulino', mulino, x, z, a, 3.4), pl = this.pianta('pale', pale, x + Math.sin(a) * 2.1, z + Math.cos(a) * 2.1, a, { gira: true }, 7.6); m.legato = pl; };
    mul(24, -28, 0.4); mul(-46, 28, 1.2); mul(62, 34, -0.8);
    P('torre2', () => torre(2.1, 6), 44, -36, 0, 3); P('torre3', () => torre(2.3, 7), -34, 40, 0, 3);
    // castello oltre il fiume
    { const X = 6, Z = -99; S(X, Z + 4, 15); for (const [x, z] of [[-13, -9], [13, -9], [-13, 8], [13, 8]]) P('torre', () => torre(), X + x, Z + z, 0, 3.6); P('mastio', () => torre(4.2, 13), X, Z - 5, 0, 5.4); for (const [x, z, a] of [[-6.5, -9, 0], [6.5, -9, 0], [-13, -0.5, Math.PI / 2], [13, -0.5, Math.PI / 2], [-8, 8, 0], [8, 8, 0]]) P('mura' + (Math.abs(x) === 8 ? 1 : 0), () => mura(Math.abs(x) === 8 ? 6.4 : 11), X + x, Z + z, a, 3); }
    { const x = viaX(-59), z = fiumeZ(x); this.ponte = { x, z, h: base(x, z + 13) + 0.55 }; const b = this.pianta('ponte', ponte, x, z, 0, { fisso: true }); b.mesh.position.y += this.ponte.h - 0.58 - base(x, z); b.mesh.updateMatrixWorld(); S(x, z, 4); }
    for (const [x, z, a] of [[-2.2, 7.4, 0.2], [14.6, 15.8, 0.1], [19.5, 1.5, -0.2]]) P('stendardo', stendardo, x, z, a, 0.5);
    for (const [x, z] of [[4.6, 8.2], [15.8, 9.6], [viaX(-44) - 3.2, -45], [viaX(-44) + 3.2, -45], [1, -88], [11, -88]]) P('braciere', braciere, x, z, 0, 0.6, { fuoco: [x, base(x, z) + 1.35, z] });
    P('scudi', scudi, -4.6, 5.2, 0.5, 1.4); P('scudi', scudi, 18.4, 12.6, -2, 1.4);
    // scogli nel fiume: si vedono sul fondo e affiorano dal riflesso
    for (let i = 0; i < 46; i++) { const x = (rnd() - 0.5) * 210, z = fiumeZ(x) + (rnd() - 0.5) * 13; if (Math.abs(x - this.ponte.x) > 3.5) this.pianta('scoglio' + i % 4, () => masso(0.7 + (i % 4) * 0.42), x, z, rnd() * 6.28); }
    // case lungo le due strade, rivolte verso la strada
    let k = 1; for (const fila of [0, 1]) for (let s = -112; s <= 112; s += fila ? 9.6 : 8.4) for (const l of [-1, 1]) for (const v of [0, 1]) {
      if (rnd() < (fila ? 0.18 : 0.05) || (fila && Math.abs(s) > (this.leggero ? 58 : 84))) continue; const i = k++ % CASE.length, q = s + rnd() * 3, f = (fila ? 16.4 : 7) + rnd() * 2.2, x = v ? viaX(q) + l * f : q, z = v ? q : viaZ(q) + l * f, a = v ? -l * Math.PI / 2 : l > 0 ? Math.PI : 0;
      if (libero(x, z, 4.15) && suVia(x, z) > 5) { cs(i, x, z, a + (rnd() - 0.5) * 0.2);
        const dx = Math.sin(a), dz = Math.cos(a), lx = Math.cos(a), lz = -Math.sin(a), g = (n, u, w, ro = 0.6, e) => { const X = x + dx * u + lx * w, Z = z + dz * u + lz * w; if (libero(X, Z, ro) && suVia(X, Z) > 1.9) { const o = ARREDI[n]; P(n, o, X, Z, a + (rnd() - 0.5) * 0.4, ro, e); } };
        S(x, z, -20); g('lampione', 4.4, 2.6, 0.4); g(['barili', 'casse', 'legna', 'carro', 'aiuola'][rnd() * 5 | 0], 3.6, -2.8, 0.9); g(['aiuola', 'cespuglio', 'panca', 'barili'][rnd() * 4 | 0], 3.7, 3.9, 0.8); g(['orto', 'balle', 'pozzo', 'bucato'][rnd() * 4 | 0], -5.8, (rnd() - 0.5) * 4, 2); }
    }
    for (const [x, z, a] of [[3, -3.4, 0.06], [-12, -2, -0.3], [-22, 6, 0.2], [30, 16, 1.2], [-14, 24, 0.5]]) P('staccio', () => staccio(6), x, z, a, 1);
    // campagna
    const semina = (n, quanti, r, dmin, chi, e) => { for (let i = 0, g = 0; i < quanti && g < quanti * 12; g++) { const x = (rnd() - 0.5) * 240, z = (rnd() - 0.5) * 240; if (suVia(x, z) < dmin || !libero(x, z, r)) continue; const [m, f] = chi(i++, rnd); P(m, f, x, z, rnd() * 6.28, r, e); } };
    const A = [[1.5, 0], [1.2, 0], [1.25, 3], [1.4, 1], [1.05, 3], [1.35, 2], [1.6, 0], [1.2, 4]], q = this.leggero ? 0.6 : 1;
    semina('alberi', 105 * q | 0, 2.4, 3.6, i => { const v = i % 8; return ['albero' + v, () => albero(...A[v])]; });
    semina('betulle', 26 * q | 0, 1.5, 3, i => ['betulla' + i % 2, betulla]);
    semina('massi', 26, 1.1, 2.6, i => ['masso' + i % 4, () => masso(0.5 + (i % 4) * 0.28)]);
    semina('barili', 22 * q | 0, 0.9, 2, i => [['barili', 'casse', 'legna'][i % 3], [barili, casse, legna][i % 3]]); semina('cespugli', 70 * q | 0, 1, 2.4, i => ['cespuglio' + i % 3, cespuglio]);
    semina('aiuole', 26 * q | 0, 0.9, 2.2, i => ['aiuola' + i % 3, aiuola]);
    semina('funghi', 16, 0.6, 2.6, () => ['funghi', funghi]); semina('balle', 9, 1.8, 6, () => ['balle', balle]); semina('spav', 5, 0.8, 5, () => ['spaventapasseri', spaventapasseri]); semina('statue', 4, 1.2, 4, () => ['statua', statua]);
    for (let i = -100; i <= 100; i += 25) { const x = i + 4, z = viaZ(x) + 2.6; if (libero(x, z, 0.5) && Math.hypot(x - 1.5, z - 13) > 9 && Math.hypot(x - PIAZZA.x, z - PIAZZA.z) > PIAZZA.r) P('cartello', cartello, x, z, rnd() - 0.5, 0.5); }
  }
  svuota() { for (const b of [...this.blocchi, ...this.cadenti, ...this.macerie, ...this.rapiti]) { this.via(b); } this.blocchi = []; this.rapiti = []; this.cadenti = []; this.macerie = []; }
  ricostruisci() { this.svuota(); this.costruisci(); }

  /** Taglia ciò che sta fra le direzioni da e db viste da occhio. Restituisce quanti oggetti ha tagliato. */
  fendi(occhio, da, db) {
    const n = da.clone().cross(db).normalize(); if (n.y < 0) n.negate();
    const lato = da.clone().cross(db).normalize().cross(da), tot = da.angleTo(db), rel = V(0, 0, 0); let quanti = 0;
    for (const b of [...this.blocchi]) {
      rel.copy(b.mesh.position).sub(occhio); const dist = rel.length();
      if (dist > 80 || b.fisso || Math.abs(rel.dot(n)) > b.r) continue;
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
  togli(b) { const i = this.blocchi.indexOf(b); if (i >= 0) this.blocchi.splice(i, 1); this.via(b); }
  stacca(c, n, attesa) {
    attesa += this.attesa || 0;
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
    while (this.macerie.length > liberi) { this.via(this.macerie.shift()); }
    this.via(b);
  }
  /** Stacca da terra ciò che sta entro il raggio: gira attorno a this.vento { c, r(h), alto, buco } finché lascia() non lo libera. */
  rapisci(p, raggio, max = 3) {
    let k = 0; for (const b of [...this.blocchi]) { if (k >= max || this.rapiti.length > 46) break; if (b.fisso || !this.blocchi.includes(b)) continue; const o = b.mesh.position, d = Math.hypot(o.x - p.x, o.z - p.z); if (d > raggio + b.largo * 0.6) continue;
      const su = c => { const i = this.blocchi.indexOf(c); if (i < 0) return; this.blocchi.splice(i, 1); const q = c.mesh.position; Object.assign(c, { a: Math.atan2(q.z - p.z, q.x - p.x), dist: Math.hypot(q.x - p.x, q.z - p.z), sale: 5 + Math.random() * 7, gira: false, t: 0 }); c.w.set(Math.random() - 0.5, Math.random() + 0.4, Math.random() - 0.5).multiplyScalar(2.4); c.mesh.visible = true; this.rapiti.push(c); };
      su(b); if (b.legato) su(b.legato); this.fumo.polvere(o, 6, Math.min(3, b.r), [0.6, 0.55, 0.48]); k++; }
    return k;
  }
  /** I detriti si staccano da terra e salgono, come in un filmato al contrario. */
  solleva(k) { for (const d of this.macerie) { d.fermo = false; d.v.y += 24 * k; d.v.y = Math.min(d.v.y, 6); d.w.multiplyScalar(0.98); } for (const c of this.cadenti) c.v.y += 13 * k; }
  /** Nasconde il mondo appena ricostruito; rinasce() lo fa ricrescere a onda dal centro p. */
  nasconde(p) { return this.blocchi.filter(b => !b.fisso).map(b => { const o = b.mesh.position, r = { b, y: o.y, t: 0.15 + Math.min(1.7, Math.hypot(o.x - p.x, o.z - p.z) * 0.022), via: false }; b.mesh.scale.y = 0.001; o.y -= b.h / 2; b.mesh.updateMatrixWorld(); return r; }); }
  rinasce(l, t, fatto) { for (const r of l) { if (r.fine) continue; const q = t - r.t; if (q < 0) continue; const k = q > 1.1 ? 1 : 1 - Math.exp(-q * 6.5) * Math.cos(q * 10); if (!r.via) { r.via = true; if (r.t < 1) fatto?.(r.b.mesh.position); } r.b.mesh.scale.y = Math.max(0.001, k); r.b.mesh.position.y = r.y - r.b.h / 2 * (1 - k); if (k === 1) r.fine = true; r.b.mesh.updateMatrixWorld(); } }
  /** Fa cadere tutti insieme i pezzi tenuti in attesa. */
  scatta() { for (const c of this.cadenti) if (c.attesa > 3) c.attesa = c.t + Math.random() * 0.35; }
  lascia(spinta = 12) { for (const c of this.rapiti) { Object.assign(c, { t: 0, attesa: 0, libero: true, n: V(0, 1, 0), giu: V(0, -1, 0), asse: c.w.clone().normalize() }); c.v.set(-Math.sin(c.a) * spinta, 2 + Math.random() * 5, Math.cos(c.a) * spinta); this.cadenti.push(c); } this.rapiti = []; this.vento = null; }
  travolgi(p, raggio) {
    let k = 0;
    for (const b of [...this.blocchi]) if (!b.fisso && this.blocchi.includes(b) && Math.hypot(b.mesh.position.x - p.x, b.mesh.position.z - p.z) < raggio + b.largo * 0.8) { this.blocchi.splice(this.blocchi.indexOf(b), 1); this.esplodi(b, 9, p); k++; if (b.legato && this.blocchi.includes(b.legato)) { this.blocchi.splice(this.blocchi.indexOf(b.legato), 1); this.esplodi(b.legato, 9, p); } }
    return k;
  }
  ruota(m, w, dt) { const l = w.length(); if (l > 1e-4) m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(w.clone().divideScalar(l), l * dt)); }
  passo(dt, occhio) {
    if (occhio && (this.giro = (this.giro || 0) + 1) % 8 === 0) for (const b of this.blocchi) { const d = Math.hypot(b.mesh.position.x - occhio.x, b.mesh.position.z - occhio.z); b.mesh.visible = d < (b.r < 1.6 ? 58 : b.r < 3 ? 105 : 220); if (b.fuoco && d < 60) for (let i = 0; i < 4; i++) this.fumo.nasci(b.fuoco[0] + (Math.random() - 0.5) * 0.45, b.fuoco[1], b.fuoco[2] + (Math.random() - 0.5) * 0.45, V((Math.random() - 0.5) * 0.4, 1.5 + Math.random() * 1.3, (Math.random() - 0.5) * 0.4), i ? [3, 1.05, 0.16] : [2.6, 1.6, 0.5], 0.55 + Math.random() * 0.5, 0.62, 0.12, 1, 0.5, -0.5, 0.4); if (b.fumo && d < 75 && Math.random() < 0.3) this.fumo.nasci(b.fumo[0], b.fumo[1], b.fumo[2], V(0.5, 1, 0.1), [0.75, 0.74, 0.78], 4.5, 0.5, 2.6, 0, 0.32, -0.05, 0.2); }
    for (const b of this.blocchi) if (b.gira) b.mesh.rotateZ(dt * 0.6);
    if (this.vento) for (const c of [...this.rapiti]) { const o = this.vento, q = c.mesh.position; c.t += dt; c.a += dt * (o.buco ? 1.1 + c.t * 1.2 : 2.6 + 9 / (3 + c.dist));
      if (o.buco) { const k = Math.min(1, c.t / 2.6), e = k * k; c.dist *= Math.exp(-dt * (0.2 + e * 2.2)); const h = q.y + (o.c.y - q.y) * (1 - Math.exp(-dt * (0.35 + e * 2.4))); q.set(o.c.x + Math.cos(c.a) * c.dist, h, o.c.z + Math.sin(c.a) * c.dist); c.mesh.scale.setScalar(Math.max(0.01, 1 - Math.max(0, k - 0.55) * 2.2)); if (k >= 1) { this.rapiti.splice(this.rapiti.indexOf(c), 1); this.via(c); continue; } }
      else { const h = q.y - o.c.y, R = o.r(h) + c.r * 0.45; c.dist += (R - c.dist) * (1 - Math.exp(-dt * 2.2)); q.set(o.c.x + Math.cos(c.a) * c.dist, Math.min(o.c.y + o.alto, q.y + c.sale * dt * Math.min(1, c.t * 1.6)), o.c.z + Math.sin(c.a) * c.dist); }
      this.ruota(c.mesh, c.w, dt); c.mesh.updateMatrixWorld(); }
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
      if (d.foglia) { const k = 1 - d.vita / 1.3; if (k <= 0) { this.via(d); this.macerie.splice(i, 1); continue; } d.mesh.scale.setScalar(k); }
      const p = d.mesh.position;
      if (d.fermo) { if (p.y - alt(p.x, p.z) > d.mezzo + 0.4) d.fermo = false; else continue; }
      d.v.y -= 13 * dt; p.addScaledVector(d.v, dt); this.ruota(d.mesh, d.w, dt);
      const y = alt(p.x, p.z) + d.mezzo;
      if (p.y < y) { p.y = y; if (d.v.y < -4 && Math.random() < 0.3) this.fumo.polvere(p, 1, 0.3, [0.66, 0.6, 0.52], 0.5); d.v.y *= -0.28; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.62); if (d.v.lengthSq() < 0.12) d.fermo = true; }
    }
  }
}
export function pinete(scene, n) { // bosco lontano, solo sfondo: abeti a tre gonne
  const parti = [[2.1, 3.2, 2], [1.65, 2.9, 3.9], [1.1, 2.6, 5.7]].map(([r, h, y], i) => gonna(r, h, 0xffffff, { p: [0, y, 0], r: [0, i, 0] })), g = fondi(parti); { const c = g.attributes.color, d = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { d[i * 3] = c.getX(i); d[i * 3 + 1] = c.getY(i); d[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(d, 3)); }
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n), M = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
  while (i < n) {
    const r = 104 + Math.pow(Math.random(), 1.4) * 135, t = Math.random() * 6.283, x = Math.cos(t) * r, z = Math.sin(t) * r, y = base(x, z); if (y < -0.9 || suVia(x, z) < 5) continue;
    const s = 1 + Math.random() * 1.3; M.makeScale(s, s * (0.9 + Math.random() * 0.5), s).setPosition(x, y - 0.6, z); m.setMatrixAt(i, M); m.setColorAt(i++, c.setHSL(0.33 + Math.random() * 0.06, 0.42, 0.17 + Math.random() * 0.1));
  }
  m.frustumCulled = false; scene.add(m);
}
