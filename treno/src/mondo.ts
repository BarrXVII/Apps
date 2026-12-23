import * as T from 'three';
import { Geo, MAT } from './geo';
import { caso } from './sim';
/** Il paesaggio che scorre: pezzi di terreno riciclati, montagne lontane, cielo e neve. */
export interface Clima { alto: number; basso: number; nebbia: number; sole: number; ombra: number; terra: number; neve: number; monte: number; cima: number; fs: number; aurora: number; fiocchi: number; stelle: number; dir: [number, number, number]; solePos: [number, number] }
export const CLIMI: Clima[] = [
  { alto: 0x34508c, basso: 0xffb27a, nebbia: 0xe9a98c, sole: 0xffcf9a, ombra: 0x6f7fc4, terra: 0x7d6ea6, neve: 0xf4e4ea, monte: 0x7d6a9c, cima: 0xffdcc8, fs: 2.7, aurora: 0, fiocchi: 0.45, stelle: 0.15, dir: [-14, 17, 13], solePos: [-0.35, 0.1] },
  { alto: 0x081433, basso: 0x2f7f8c, nebbia: 0x2a5f78, sole: 0xa9d8ff, ombra: 0x3a5f9e, terra: 0x27486b, neve: 0xc4e2f2, monte: 0x1f3f63, cima: 0x9fd0e6, fs: 2.1, aurora: 1, fiocchi: 0.7, stelle: 1, dir: [10, 20, 10], solePos: [0.45, 0.32] },
  { alto: 0x2a1a2c, basso: 0xb4533f, nebbia: 0x7d4a4d, sole: 0xffa27c, ombra: 0x6a5578, terra: 0x54405a, neve: 0xd9c7cd, monte: 0x46344a, cima: 0xb98a88, fs: 2.4, aurora: 0, fiocchi: 1, stelle: 0, dir: [16, 14, 12], solePos: [0.2, 0.07] },
  { alto: 0x3b9fe0, basso: 0xfff0c2, nebbia: 0xd6efe6, sole: 0xfff0c8, ombra: 0x8fc0d8, terra: 0x5f9a4a, neve: 0x9ccc5c, monte: 0x5f9db0, cima: 0xeaf6e8, fs: 3, aurora: 0, fiocchi: 0, stelle: 0, dir: [-10, 20, 12], solePos: [-0.2, 0.25] },
];
const LUNGO = 64, QUANTI = 5;
const rum = (x: number, z: number) => Math.sin(x * 0.0982 * 1 + z * 0.13) * 0.5 + Math.sin(x * 0.0982 * 2 - z * 0.21 + 1.3) * 0.32 + Math.sin(x * 0.0982 * 5 + z * 0.37 + 0.4) * 0.16; // periodico su 64
export const quota = (x: number, z: number) => { const a = Math.abs(z), lon = Math.max(0, Math.min(1, (a - 15) / 20)); return rum(x, z) * 0.22 * Math.min(1, Math.max(0, a - 2.4)) + lon * lon * (4.5 + rum(x, z) * 5) * (z > 0 ? 0.35 : 1); };

function pezzo(i: number, k: number, c: Clima): T.Group {
  const r = caso(i * 91 + k * 17 + 3), g = new Geo();
  const col = (h: number) => h;
  // terreno
  const NX = 32, zs: number[] = []; for (let z = -78; z <= 40; z += Math.abs(z) < 16 ? 2 : z < -40 ? 5 : 3) zs.push(z);
  const pos: number[] = [], colr: number[] = [], A = new T.Color(c.terra), B = new T.Color(c.neve), C = new T.Color();
  const P = (a: number, b: number): [number, number, number] => { const z = zs[b], x = a * (LUNGO / NX), bordo = a === 0 || a === NX; const jx = bordo ? 0 : (Math.sin(a * 12.9 + z * 7.1 + i) * 0.5), y = quota(x, z); return [x + jx - LUNGO / 2, y, z + (bordo ? 0 : Math.cos(a * 5.3 + z * 3.7 + i) * 0.4)]; };
  const tri = (a: number[], b: number[], d: number[]) => { pos.push(...a, ...b, ...d); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = ny / Math.hypot(nx, ny, nz); const t = Math.max(0, Math.min(1, (n - 0.72) * 4)) * (0.9 + r() * 0.1); C.copy(A).lerp(B, t); for (let q = 0; q < 3; q++) colr.push(C.r, C.g, C.b); };
  for (let a = 0; a < NX; a++) for (let b = 0; b < zs.length - 1; b++) { const p = P(a, b), q = P(a + 1, b), s = P(a, b + 1), u = P(a + 1, b + 1); if ((a + b) % 2) { tri(p, s, q); tri(q, s, u); } else { tri(p, s, u); tri(p, u, q); } }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); tg.computeVertexNormals();
  const terra = new T.Mesh(tg, MAT); terra.receiveShadow = true;
  // binari e traversine
  const linea = (z: number) => { for (let x = 0; x < 40; x++) g.box(0.5, 0.14, 2.6, 0x4d3a33, -LUNGO / 2 + 0.8 + x * 1.6, 0.06, z, { ry: (r() - 0.5) * 0.05 }); g.box(LUNGO, 0.14, 0.13, 0x8f98a6, 0, 0.2, z - 0.95).box(LUNGO, 0.14, 0.13, 0x8f98a6, 0, 0.2, z + 0.95); };
  linea(0); if (k === 2) linea(-9.5);
  const N = c.neve, y = (x: number, z: number) => quota(x + LUNGO / 2, z) - 0.15;
  const roccia = (x: number, z: number, s: number) => { g.ico(s, c.monte, x, y(x, z) + s * 0.3, z, { ruv: s * 0.5, sy: 0.8, ry: r() * 6 }).ico(s * 0.72, N, x + s * 0.1, y(x, z) + s * 0.75, z, { ruv: s * 0.3, sy: 0.35, ombra: 0.08 }); };
  const pino = (x: number, z: number, s: number, v: number) => { const h = y(x, z), a = r() * 6; g.cil(0.16 * s, 0.24 * s, 1.2 * s, 5, 0x4a352d, x, h + 0.5 * s, z); for (let q = 0; q < 3; q++) { const R = (1.5 - q * 0.38) * s, Y = h + (1.7 + q * 1.15) * s; g.cono(R, 1.8 * s, 6, v, x, Y, z, { ry: a + q, ombra: 0.45, ruv: 0.1 }); if (k !== 3) g.cono(R * 0.68, 1 * s, 6, N, x, Y + 0.42 * s, z, { ry: a + q, ombra: 0.12, ruv: 0.12 }); } };
  // sponde: niente di alto vicino alla camera
  const dove = (min: number, max: number) => ({ x: (r() - 0.5) * (LUNGO - 4), z: -(min + r() * (max - min)) });
  for (let q = 0; q < 7; q++) { const p = dove(17, 50); roccia(p.x, p.z, 0.8 + r() * 1.8); }
  for (let q = 0; q < 5; q++) { const x = (r() - 0.5) * 60; roccia(x, 14.5 + r() * 5, 0.35 + r() * 0.45); }
  for (const x of [-20, 1, 22]) if (k !== 3) { const h = y(x, -14); g.box(0.24, 6.5, 0.24, 0x4a3a35, x, h + 3.2, -14).box(0.18, 0.18, 2, 0x4a3a35, x, h + 5.6, -14).box(0.3, 0.14, 2.1, N, x, h + 5.76, -14, { ombra: 0 }).ico(0.13, 0xffd98a, x, h + 5.2, -13.2, { luce: true }); }
  if (k === 0) {
    for (let q = 0; q < 9; q++) { const p = dove(18, 60); pino(p.x, p.z, 0.8 + r() * 0.7, 0x5d5a86); }
    for (let q = 0; q < 4; q++) { const p = dove(20, 45), h = y(p.x, p.z); for (let e = 0; e < 3; e++) g.cono(0.7 + r() * 0.5, 3 + r() * 3.5, 5, 0xa9c8ee, p.x + e * 1.1, h + 1.2, p.z + r() * 1.5, { rz: (r() - 0.5) * 0.5, ombra: 0.45 }); }
    if (i % 2 === 0) { const x = -8, z = -30, h = y(x, z); g.box(12, 3, 4, 0x6b4b4a, x, h + 1.4, z, { rz: 0.16, st: 1.2, ruv: 0.2 }).box(3, 2.4, 3, 0xb98d6d, x - 3.5, h + 4, z, { rz: 0.16 }).cil(0.18, 0.25, 8, 5, 0x4a3a35, x + 1.5, h + 6, z, { rz: 0.3 }).box(4, 0.4, 3.4, N, x + 2, h + 3.4, z, { rz: 0.16, ruv: 0.3 }).box(0.6, 0.6, 0.06, 0xffc76a, x - 3.5, h + 4.1, z + 1.55, { luce: true, rz: 0.16 }); }
    else { const x = 12, z = -26, h = y(x, z); g.box(3.4, 2.4, 3, 0x7a5344, x, h + 1.2, z).cono(2.9, 2, 4, N, x, h + 3.3, z, { ry: Math.PI / 4, ombra: 0.15 }).box(0.7, 0.8, 0.08, 0xffc76a, x + 0.6, h + 1.4, z + 1.52, { luce: true }).box(0.5, 1.4, 0.5, 0x5a4a4a, x - 1, h + 3.7, z); }
  } else if (k === 1) {
    for (let q = 0; q < 30; q++) { const p = dove(16.5, 62); pino(p.x, p.z, 1 + r() * 1.5, [0x1f5a5c, 0x1b4a57, 0x2a6b5e][q % 3]); }
    for (let q = 0; q < 6; q++) { const p = dove(16, 30), h = y(p.x, p.z); g.cono(0.28, 1.2, 5, 0x6fffe0, p.x, h + 0.5, p.z, { luce: true, rz: (r() - 0.5) * 0.6 }).cono(0.2, 0.8, 5, 0x4fe0ff, p.x + 0.4, h + 0.35, p.z + 0.2, { luce: true, rz: -0.4 }); }
  } else if (k === 2) {
    for (let q = 0; q < 9; q++) { const p = dove(22, 60), h = y(p.x, p.z), w = 4 + r() * 4, H = 8 + r() * 17, rz = (r() - 0.5) * 0.22, cc = [0x5f5468, 0x6d5a66, 0x4e475c][q % 3];
      g.box(w, H, w * 0.8, cc, p.x, h + H / 2 - 2, p.z, { rz, ruv: 0.3, ombra: 0.5 }).box(w * 0.55, H * 0.25, w * 0.45, cc, p.x - w * 0.15 - rz * H / 2, h + H * 1.08 - 2, p.z, { rz, ruv: 0.5 }).box(w * 1.02, 0.5, w * 0.84, N, p.x - rz * H / 2, h + H - 1.9, p.z, { rz, ruv: 0.3, ombra: 0 });
      for (let e = 0; e < H / 2.2; e++) for (let f = 0; f < 3; f++) if (r() < 0.62) { const yy = e * 2.1 - H / 2 + 2.4, xx = (f - 1) * w * 0.28; g.box(w * 0.16, 1, 0.08, r() < 0.13 ? 0xff8a4a : 0x2a2433, p.x + xx * Math.cos(rz) - yy * Math.sin(rz), h + H / 2 - 2 + yy, p.z + w * 0.405, { rz, luce: r() < 0.13 ? true : undefined, ombra: 0 }); } }
    for (let q = 0; q < 4; q++) { const p = dove(16.5, 21), h = y(p.x, p.z); g.box(1.9, 0.7, 1, [0x8a4a42, 0x4c6a7a, 0x9a8450][q % 3], p.x, h + 0.5, p.z, { ry: r() * 3, rz: 0.15 }).box(1.1, 0.5, 0.95, N, p.x, h + 1, p.z, { ruv: 0.2 }); }
  } else {
    for (let q = 0; q < 14; q++) { const p = dove(17, 60), h = y(p.x, p.z), s = 1 + r() * 0.8; g.cil(0.2 * s, 0.3 * s, 2.2 * s, 5, 0x7a5236, p.x, h + s, p.z).ico(1.4 * s, [0x5fae4a, 0x7cc24f, 0x4c9a52][q % 3], p.x, h + 2.9 * s, p.z, { ruv: 0.5 }).ico(0.9 * s, 0x8fd05a, p.x + 0.7 * s, h + 3.5 * s, p.z, { ruv: 0.3 }); }
    for (let q = 0; q < 50; q++) { const z = (r() < 0.3 ? 1 : -1) * (3.5 + r() * 14), x = (r() - 0.5) * 62; g.ico(0.18 + r() * 0.12, [0xff6b5a, 0xffd84f, 0xffffff, 0xc98af0][q % 4], x, y(x, z) + 0.35, z); }
  }
  void col; const gr = g.mesh(MAT); gr.add(terra); return gr;
}

export class Mondo {
  g = new T.Group(); sole = new T.DirectionalLight(0xffffff, 3); cieloL = new T.HemisphereLight(0xffffff, 0x445566, 1.6);
  private pezzi: T.Group[] = []; private monti: T.Group[] = []; private cielo: T.Mesh<T.SphereGeometry, T.ShaderMaterial>; private neve: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  stazione = new T.Group(); clima = CLIMI[0]; k = -1; private luceF = new T.Color(); lampo = 0;
  constructor(private scena: T.Scene) {
    scena.add(this.g, this.sole, this.sole.target, this.cieloL); scena.fog = new T.Fog(0xffffff, 45, 170);
    const s = this.sole; s.castShadow = true; s.shadow.mapSize.set(2048, 1024); Object.assign(s.shadow.camera, { left: -34, right: 34, top: 17, bottom: -17, near: 1, far: 80 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.05;
    this.cielo = new T.Mesh(new T.SphereGeometry(400, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Color() }, sp: { value: new T.Vector2() }, t: { value: 0 }, au: { value: 0 }, st: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 a,b,s;uniform vec2 sp;uniform float t,au,st;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.55,y),.7));
vec3 q=normalize(vec3(sp.x,sp.y,-1.));float k=max(dot(v,q),0.);c+=s*(smoothstep(.9985,.9992,k)*.9+pow(k,60.)*.45+pow(k,8.)*.18);
vec2 g=v.xy/max(.2,-v.z+1.2);float e=h(floor(g*160.));c+=st*step(.9965,e)*(.5+.5*sin(t*2.+e*900.))*smoothstep(.05,.3,y);
if(au>0.){for(int i=0;i<3;i++){float f=float(i);float x=v.x*3.+f*1.7;float w=.2+f*.09+n(vec2(x*1.2+t*.06,f*7.+t*.04))*.2;float r=smoothstep(w,w+.012,y)*exp(-(y-w)*8.);r*=.45+.55*n(vec2(x*16.+t*.4,f+t*.2));c+=au*r*mix(vec3(.15,1.,.65),vec3(.55,.3,1.),clamp((y-w)*4.,0.,1.))*.75;}}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }));
    this.cielo.frustumCulled = false; this.cielo.renderOrder = -10; scena.add(this.cielo);
    const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(p, 3));
    this.neve = new T.Points(ng, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: new T.Vector3() }, q: { value: 1 }, px: { value: 1 } },
      vertexShader: 'uniform vec3 o;uniform float px;varying float a;void main(){vec3 p=fract(position+o*vec3(1.,1.,1.))*vec3(90.,26.,60.)-vec3(45.,0.,40.);p.y+=sin(p.x*.4+position.z*20.)*.5;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(.5+position.x)*130./-m.z;a=smoothstep(2.,8.,-m.z);}',
      fragmentShader: 'uniform float q;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.15,d)*q*a*.85);}' }));
    this.neve.frustumCulled = false; scena.add(this.neve);
    this.faiStazione(); this.stazione.visible = false; scena.add(this.stazione);
  }
  private faiStazione() {
    const g = new Geo(); g.box(34, 0.9, 6, 0x8a7a74, 0, 0.45, -5.4).box(34, 0.12, 0.5, 0xe0a83c, 0, 0.95, -2.7);
    g.box(13, 4.6, 4, 0xa8503c, 0, 3.2, -8).box(13.6, 0.5, 4.6, 0xeadfc8, 0, 5.6, -8).cono(6, 3, 4, 0x3d4a5c, 0, 7.3, -8, { ry: Math.PI / 4, sx: 1.6, sz: 0.62 }).cono(4.4, 1.9, 4, 0xeef6ff, 0, 7.95, -8, { ry: Math.PI / 4, sx: 1.6, sz: 0.62, ombra: 0.1 });
    for (const x of [-4.8, -2.4, 2.4, 4.8]) g.box(1.3, 1.9, 0.1, 0xffc76a, x, 3.4, -5.97, { luce: true }).box(0.1, 1.9, 0.16, 0x4a352d, x, 3.4, -5.95).box(1.5, 0.15, 0.3, 0xeadfc8, x, 2.4, -5.9);
    g.box(1.6, 2.6, 0.12, 0x4a352d, 0, 2.2, -5.95).cil(0.9, 0.9, 0.25, 12, 0xeadfc8, 0, 4.8, -5.9, { rx: Math.PI / 2 }).cil(0.75, 0.75, 0.27, 12, 0xfff3d0, 0, 4.8, -5.88, { rx: Math.PI / 2, luce: true }).box(0.08, 0.5, 0.05, SC, 0, 4.98, -5.72).box(0.4, 0.08, 0.05, SC, 0.16, 4.8, -5.72);
    for (const s of [-1, 1]) { for (const x of [9, 12, 15.5]) g.cil(0.13, 0.17, 3.4, 6, 0x3d4a5c, s * x, 2.6, -4.2); g.box(9, 0.2, 4.4, 0x3d4a5c, s * 12, 4.4, -5, { rx: 0.12 }).box(8.6, 0.24, 3.6, 0xeef6ff, s * 12, 4.58, -5.2, { rx: 0.12, ruv: 0.2, ombra: 0.1 }); for (const x of [8.2, 16.4]) g.cil(0.08, 0.1, 3.2, 5, 0x3d4a5c, s * x, 2.5, -3).ico(0.32, 0xffe0a0, s * x, 4.2, -3, { luce: true }); g.box(1.5, 0.9, 1.1, 0x7a5236, s * 7.4, 1.35, -4.6).box(1, 0.7, 1, 0x8d6442, s * 7.6, 2.1, -4.7, { ry: 0.3 }); }
    this.stazione.add(g.mesh());
    // chi aspetta sul marciapiede
    for (let i = 0; i < 11; i++) { const c = [0x4c6a7a, 0x9a4a3c, 0x6c7a4a, 0x7a5a86, 0xb98a4a][i % 5], p = new Geo().box(0.45, 0.8, 0.55, c, 0, 0.55, 0, { st: 0.75 }).ico(0.24, 0xe8b48c, 0, 1.18, 0, { ombra: 0.1 }, 1).cono(0.28, 0.35, 6, [0xd8412f, 0xf3e6cc, 0x24507a][i % 3], 0, 1.42, 0).mesh(); p.position.set(-13 + i * 2.6 + (i % 3) * 0.3, 0.9, -3.5 - (i % 3) * 0.6); p.rotation.y = -Math.PI / 2; p.name = 'gente'; this.stazione.add(p); }
  }
  imposta(k: number) {
    if (k === this.k) return; this.k = k; const c = this.clima = CLIMI[k];
    for (const g of [...this.pezzi, ...this.monti]) { this.g.remove(g); g.traverse((o) => (o as T.Mesh).geometry?.dispose()); }
    this.pezzi = Array.from({ length: QUANTI }, (_, i) => { const p = pezzo(i, k, c); p.position.x = (i - 2) * LUNGO; this.g.add(p); return p; });
    this.monti = [0, 1, 2].map((i) => { const g = new Geo(), r = caso(i + k * 9 + 1); for (let q = 0; q < 9; q++) { const x = (q - 4) * 17 + (r() - 0.5) * 9, h = 16 + r() * 26, z = -100 - r() * 34, R = h * (0.72 + r() * 0.25); g.cono(R, h, 6, c.monte, x, h / 2 - 4, z, { ry: r() * 3, ruv: 2.4, ombra: 0.35 }).cono(R * 0.45, h * 0.44, 6, c.cima, x, h * 0.79 - 4, z + 0.8, { ry: r() * 3, ruv: 2, ombra: 0.15 }); } const m = g.mesh(MAT, false); m.position.x = (i - 1) * 153; this.g.add(m); return m; });
    const u = this.cielo.material.uniforms; u.a.value.set(c.alto); u.b.value.set(c.basso); u.s.value.set(c.sole); u.sp.value.set(...c.solePos); u.au.value = c.aurora; u.st.value = c.stelle;
    (this.scena.fog as T.Fog).color.set(c.nebbia); this.sole.color.set(c.sole); this.sole.intensity = c.fs; this.sole.position.set(...c.dir); this.cieloL.color.set(c.ombra).lerp(new T.Color(0xffffff), 0.35); this.cieloL.groundColor.set(c.terra); this.cieloL.intensity = 1.9;
    this.neve.material.uniforms.q.value = c.fiocchi;
  }
  muovi(dx: number, dt: number, t: number, cam: T.Camera, px: number) {
    for (const p of this.pezzi) { p.position.x -= dx; if (p.position.x < -LUNGO * 2.5) p.position.x += LUNGO * QUANTI; }
    for (const p of this.monti) { p.position.x -= dx * 0.07; if (p.position.x < -230) p.position.x += 459; }
    if (this.stazione.visible) { this.stazione.position.x -= dx; if (this.stazione.position.x < -90) this.stazione.visible = false; }
    this.cielo.position.copy(cam.position); this.cielo.material.uniforms.t.value = t;
    const o = this.neve.material.uniforms.o.value as T.Vector3; o.x -= (dx + dt * 3) / 90; o.y -= dt * 0.16; o.z += dt * 0.03; o.x %= 1; o.y %= 1; this.neve.material.uniforms.px.value = px;
    this.lampo = Math.max(0, this.lampo - dt * 4); this.cieloL.intensity = 1.9 + this.lampo * 3; void this.luceF;
  }
}
const SC = 0x232935;
