// Il campo: la riva verde in basso, la riva d'autunno in alto, il fiume e i due ponti.
import * as THREE from 'three';
import { FIUME, MX, MZ, PONTE_GIU, PONTI, caso, type Partita } from './sim';
import { POSTI } from './carte';
import { materialeContorno } from './figure';
import type { Effetti } from './effetti';

const RIVE = [
  { a: '#9ccb5b', b: '#8dbf52', bordo: '#6fa347', chioma: ['#4f9a4b', '#66ad4a', '#3f8450'], fiore: ['#fff6df', '#ffd84d', '#ff9fb8'] },
  { a: '#e3b865', b: '#d8a957', bordo: '#b98444', chioma: ['#d9632f', '#e88a34', '#b8452f'], fiore: ['#fff0c8', '#e2542f', '#a63a3a'] },
];
const ASSI = PONTI.length * 9;
const LX = 26, LZ = 48;

/** sentieri della riva di sotto: dalla rocca agli avamposti, e da lì ai ponti */
const VIE: [number, number][][] = [[[-4.3, 12.6], [-6.9, 9], [-6.9, 5.6], [-6.8, 1.2]], [[-4.3, 12.6], [-1.6, 10.4], [0.7, 7], [0, 4], [0, 1.2]], [[-4.3, 12.6], [1.5, 12.8], [6.6, 9.2], [6.8, 1.2]]];
const libero = (x: number, z: number, m: number) => { const s = z > 0 ? 1 : -1, px = x * s, pz = z * s; return !POSTI.some((p) => Math.hypot(p.x - px, p.z - pz) < 2.3) && !VIE.some((v) => v.slice(1).some((b, i) => { const a = v[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz) < m; })); };

function terreno() {
  const S = 40, c = document.createElement('canvas'); c.width = LX * S; c.height = LZ * S;
  const g = c.getContext('2d')!, r = caso(3);
  g.scale(S, S); g.translate(LX / 2, LZ / 2);
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const v = RIVE[i];
    g.fillStyle = v.bordo; g.fillRect(-LX / 2, s > 0 ? 0 : -LZ / 2, LX, LZ / 2);
    for (let x = -MX; x < MX; x++) for (let z = 0; z < MZ; z++) { g.fillStyle = (x + z) & 1 ? v.a : v.b; g.fillRect(x, s > 0 ? z : -z - 1, 1.02, 1.02); }
    // pennellate: l'erba non è mai di un colore solo
    for (let k = 0; k < 900; k++) { const x = (r() - 0.5) * LX, z = s * r() * LZ / 2; g.globalAlpha = 0.05 + r() * 0.09; g.fillStyle = r() < 0.5 ? '#fff4c0' : v.bordo; g.beginPath(); g.ellipse(x, z, 0.2 + r() * 0.9, 0.08 + r() * 0.25, r() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  // sentieri di terra battuta: dalla rocca alle torrette ai ponti
  const via = (p: [number, number][], w: number, colore: string, a: number) => { for (let k = 0; k < p.length - 1; k++) { const [x0, y0] = p[k], [x1, y1] = p[k + 1], L = Math.hypot(x1 - x0, y1 - y0); for (let d = 0; d < L; d += 0.16) { const t = d / L; g.globalAlpha = a * (0.6 + r() * 0.4); g.fillStyle = colore; g.beginPath(); g.ellipse(x0 + (x1 - x0) * t + (r() - 0.5) * 0.35, y0 + (y1 - y0) * t + (r() - 0.5) * 0.35, w * (0.75 + r() * 0.45), w * (0.6 + r() * 0.35), r() * 3, 0, 7); g.fill(); } } };
  for (const s of [1, -1]) for (const v of VIE) {
    const p = v.map(([x, z]) => [x * s, z * s] as [number, number]), w = Math.abs(v[v.length - 1][0]) < 1 ? 1.35 : 0.9;
    via(p, w, s > 0 ? '#c2a35f' : '#b98a4c', 0.35); via(p, w * 0.72, s > 0 ? '#e6cd8c' : '#f0d294', 0.5);
  }
  for (let k = 0; k < 420; k++) { const v = VIE[Math.floor(r() * 3)], j = Math.floor(r() * (v.length - 1)), t = r(), s = r() < 0.5 ? 1 : -1, x = s * (v[j][0] + (v[j + 1][0] - v[j][0]) * t) + (r() - 0.5) * 1.7, z = s * (v[j][1] + (v[j + 1][1] - v[j][1]) * t); g.globalAlpha = 0.55; g.fillStyle = r() < 0.5 ? '#b8995c' : '#fff0c4'; g.beginPath(); g.ellipse(x, z, 0.05 + r() * 0.1, 0.04 + r() * 0.06, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Arena {
  gruppo = new THREE.Group();
  private acqua: THREE.ShaderMaterial;
  private assi: THREE.InstancedMesh; private assiC: THREE.InstancedMesh;
  private stato: { y: number; rx: number; rz: number; vy: number; vz: number; vx: number; x: number; z: number; s: number; ox: number; oz: number }[] = [];
  private vento = { value: 0 };
  /** cosmo che copre il prato durante le supreme */
  cosmo: THREE.ShaderMaterial; private cosmoM: THREE.Mesh;
  zona: THREE.ShaderMaterial; zonaM: THREE.Mesh;

  constructor() {
    const g = this.gruppo, r = caso(11);
    const mt = new THREE.MeshLambertMaterial({ map: terreno() });
    for (const s of [1, -1]) {
      const L = LZ / 2 - FIUME, p = new THREE.PlaneGeometry(LX, L); p.rotateX(-Math.PI / 2);
      const uv = p.attributes.uv, pos = p.attributes.position;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / LX + 0.5, 1 - ((pos.getZ(i) + s * (FIUME + L / 2)) / LZ + 0.5));
      const m = new THREE.Mesh(p, mt); m.position.z = s * (FIUME + L / 2); m.receiveShadow = true; g.add(m);
    }
    // lontano: prato che continua
    for (const [s, c] of [[1, RIVE[0].bordo], [-1, RIVE[1].bordo]] as [number, string][]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), new THREE.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.06, s * (45 + FIUME)); m.receiveShadow = true; g.add(m); }

    this.acqua = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t; varying vec3 p;
      vec2 h(vec2 q){ return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453); }
      float celle(vec2 q){ vec2 i=floor(q),f=fract(q); float a=1.0,b=1.0; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=0.5+0.45*sin(t*0.9+6.28*h(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      void main(){ vec2 q=vec2(p.x*0.75-t*0.55,p.z*1.25); float e=abs(p.z)/${FIUME.toFixed(2)};
        vec3 c=mix(vec3(0.05,0.42,0.62),vec3(0.13,0.62,0.74),smoothstep(0.1,1.0,e));
        float k=celle(q); c=mix(c,vec3(0.36,0.82,0.88),smoothstep(0.09,0.03,k)*0.75);
        float k2=celle(q*0.55+vec2(3.0-t*0.2,1.0)); c=mix(c,vec3(0.03,0.34,0.55),smoothstep(0.35,0.7,k2)*0.4);
        float s=e+0.07*sin(p.x*3.1+t*1.4)+0.05*sin(p.x*7.3-t*2.1); c=mix(c,vec3(0.93,0.99,1.0),smoothstep(0.86,0.9,s));
        gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}`,
    });
    const ac = new THREE.Mesh(new THREE.PlaneGeometry(160, FIUME * 2 + 0.5), this.acqua); ac.rotation.x = -Math.PI / 2; ac.position.y = -0.32; g.add(ac);

    // sponde di pietra
    const O = new THREE.Object3D(), C = new THREE.Color();
    const semina = (geo: THREE.BufferGeometry, n: number, f: (i: number) => string | null, ombra = true, contorno = true, vento = false) => {
      const mat = new THREE.MeshLambertMaterial({ flatShading: true });
      if (vento) { mat.onBeforeCompile = (s) => { s.uniforms.uV = this.vento; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fz=instanceMatrix[3][0]*0.6+instanceMatrix[3][2]*0.4; transformed.x+=(sin(uV*1.3+fz)+0.4*sin(uV*3.1+fz*2.0))*0.05*max(0.0,position.y);'); }; mat.customProgramCacheKey = () => 'vento'; }
      const m = new THREE.InstancedMesh(geo, mat, n); let k = 0;
      for (let i = 0; i < n; i++) { O.rotation.set(0, 0, 0); O.scale.setScalar(1); const c = f(i); if (!c) continue; O.updateMatrix(); m.setMatrixAt(k, O.matrix); m.setColorAt(k, C.set(c)); k++; }
      m.count = k; m.castShadow = ombra; m.receiveShadow = true; m.frustumCulled = false; g.add(m);
      if (contorno) { const l = geo.clone(); l.setAttribute('liscia', geo.attributes.position.clone()); const a = l.attributes.liscia; for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a as THREE.BufferAttribute, i).normalize(); a.setXYZ(i, v.x, v.y, v.z); } const q = new THREE.InstancedMesh(l, materialeContorno(), k); q.instanceMatrix = m.instanceMatrix; q.frustumCulled = false; g.add(q); }
      return m;
    };
    const sasso = new THREE.DodecahedronGeometry(0.5, 0);
    semina(sasso, 120, (i) => {
      const s = i % 2 ? 1 : -1, x = -17 + (i / 120) * 34 + r() * 0.2;
      if (PONTI.some((p) => Math.abs(x - p.x) < p.l + 0.1)) return null;
      O.position.set(x, -0.12, s * (FIUME + 0.02 + r() * 0.12)); O.rotation.set(r() * 3, r() * 3, r()); O.scale.set(0.5 + r() * 0.4, 0.42 + r() * 0.25, 0.42 + r() * 0.2);
      return ['#a9a3ab', '#c0b6b4', '#8f8a99'][i % 3];
    });
    // muretto attorno al campo
    semina(sasso, 150, (i) => {
      const s = i % 2 ? 1 : -1, z = -MZ - 0.6 + (Math.floor(i / 2) / 75) * (MZ * 2 + 1.2);
      if (Math.abs(z) < FIUME + 0.3) return null;
      O.position.set(s * (MX + 0.35 + r() * 0.1), 0.12, z); O.rotation.set(0, r() * 3, r() * 0.3); O.scale.set(0.62, 0.55 + r() * 0.3, 0.6);
      return ['#c9bca6', '#b0a294', '#ddd0b8'][i % 3];
    });
    semina(sasso, 66, (i) => {
      const s = i % 2 ? 1 : -1; O.position.set(-MX - 0.35 + (Math.floor(i / 2) / 32) * (MX * 2 + 0.7), 0.14, s * (MZ + 0.65 + r() * 0.1)); O.rotation.set(0, r() * 3, r() * 0.3); O.scale.set(0.7, 0.6 + r() * 0.3, 0.6);
      return ['#c9bca6', '#b0a294', '#ddd0b8'][i % 3];
    });
    // alberi fuori dal campo
    const posti: [number, number, number][] = [];
    for (let i = 0; i < 130; i++) {
      const z = -34 + r() * 60, dietro = z < -MZ - 1.5, x = dietro ? (r() - 0.5) * 44 : (r() < 0.5 ? -1 : 1) * (MX + 1.7 + r() * 10);
      if (Math.abs(z) < FIUME + 0.9 || (z > MZ - 1 && Math.abs(x) < MX + 3)) continue;
      if (posti.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.5)) continue;
      posti.push([x, z, 0.8 + r() * 0.65]);
    }
    const tr = new THREE.CylinderGeometry(0.16, 0.24, 1.2, 6); tr.translate(0, 0.6, 0);
    semina(tr, posti.length, (i) => { const [x, z, s] = posti[i]; O.position.set(x, -0.05, z); O.scale.setScalar(s); return '#7a5140'; }, true, false);
    const chioma = new THREE.IcosahedronGeometry(1, 1);
    { const p = chioma.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.9 + 0.2 * Math.abs(Math.sin(p.getX(i) * 5 + p.getY(i) * 7 + p.getZ(i) * 3)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k + 1, p.getZ(i) * k); } chioma.computeVertexNormals(); }
    semina(chioma, posti.length * 2, (i) => { const [x, z, s] = posti[i >> 1], su = i & 1; O.position.set(x + (su ? 0.2 : 0), s * (su ? 1.7 : 0.75), z + (su ? -0.1 : 0)); O.rotation.y = i * 1.7; O.scale.setScalar(s * (su ? 0.72 : 1.02)); return RIVE[z > 0 ? 0 : 1].chioma[(i >> 1) % 3]; }, true, true, true);
    // ciuffi e fiori sui bordi, mai sui sentieri
    const lama = new THREE.ConeGeometry(0.09, 0.42, 3); lama.translate(0, 0.21, 0);
    semina(lama, 520, (i) => { const x = (r() - 0.5) * 21, z = (r() - 0.5) * 36; if (Math.abs(z) < 1.6 || !libero(x, z, 1.3) || (Math.abs(x) < MX && r() < 0.6)) return null; O.position.set(x, 0, z); O.rotation.set((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6); O.scale.setScalar(0.6 + r() * 0.7); const v = RIVE[z > 0 ? 0 : 1]; return i % 3 ? v.bordo : v.b; }, false, false, true);
    const fi = new THREE.OctahedronGeometry(0.12, 0); fi.scale(1, 0.5, 1); fi.translate(0, 0.2, 0);
    semina(fi, 170, (i) => { const x = (r() - 0.5) * 20, z = (r() - 0.5) * 34; if (Math.abs(z) < 1.7 || !libero(x, z, 1.4)) return null; O.position.set(x, 0, z); O.rotation.y = r() * 6; return RIVE[z > 0 ? 0 : 1].fiore[i % 3]; }, false, false, true);

    // ponti: pilastri fissi, assi una per una
    const pil = new THREE.CylinderGeometry(0.2, 0.24, 1.1, 8), pp = new THREE.InstancedMesh(pil, new THREE.MeshLambertMaterial({ color: '#6d4028' }), PONTI.length * 4); let k = 0;
    const pc = pil.clone(); pc.setAttribute('liscia', pil.attributes.normal.clone());
    for (const { x, l } of PONTI) for (const a of [-1, 1]) for (const b of [-1, 1]) { O.position.set(x + a * (l + 0.12), l > 1.5 ? 0.35 : 0.2, b * (FIUME + 0.05)); O.rotation.set(0, 0, 0); O.scale.setScalar(l > 1.5 ? 1.35 : 1); O.updateMatrix(); pp.setMatrixAt(k++, O.matrix); }
    pp.castShadow = true; g.add(pp); const ppc = new THREE.InstancedMesh(pc, materialeContorno(), PONTI.length * 4); ppc.instanceMatrix = pp.instanceMatrix; g.add(ppc);
    const ax = new THREE.BoxGeometry(1, 0.13, 0.33), axc = ax.clone(); axc.setAttribute('liscia', ax.attributes.normal.clone());
    { const p = axc.attributes.position, l = axc.attributes.liscia; for (let i = 0; i < p.count; i++) l.setXYZ(i, Math.sign(p.getX(i)) * 0.7, Math.sign(p.getY(i)) * 0.7, Math.sign(p.getZ(i)) * 0.7); }
    this.assi = new THREE.InstancedMesh(ax, new THREE.MeshLambertMaterial(), ASSI); this.assiC = new THREE.InstancedMesh(axc, materialeContorno(), ASSI); this.assiC.instanceMatrix = this.assi.instanceMatrix;
    this.assi.castShadow = this.assi.receiveShadow = true; this.assi.frustumCulled = this.assiC.frustumCulled = false;
    for (let i = 0; i < ASSI; i++) { const ox = PONTI[Math.floor(i / 9)].x, oz = -FIUME + 0.02 + ((i % 9) / 8) * FIUME * 2 - 0.02; this.stato.push({ x: ox, y: 0.0, z: oz, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, s: 1, ox, oz }); this.assi.setColorAt(i, C.set(['#c98a4f', '#b87a43', '#d69a5c'][(i * 7) % 3])); }
    g.add(this.assi, this.assiC); this.mettiAssi();

    // cosmo delle supreme
    this.cosmo = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Vector2() }, tono: { value: new THREE.Color('#7a3cff') } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t,k; uniform vec2 c; uniform vec3 tono; varying vec2 p;
      float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5453); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 q){ return n(q)*0.5+n(q*2.1+3.0)*0.3+n(q*4.3+7.0)*0.2; }
      void main(){ vec2 d=p-c; float r=length(d), a=atan(d.y,d.x), R=k*44.0, bordo=fb(p*0.7+t*0.4)*3.5;
        float m=smoothstep(R,R-1.6,r+bordo); if(m<0.01) discard;
        vec2 q=mat2(cos(r*0.09-t*0.25),sin(r*0.09-t*0.25),-sin(r*0.09-t*0.25),cos(r*0.09-t*0.25))*d;
        float f=fb(q*0.22+t*0.05), f2=fb(q*0.35-t*0.08+9.0); vec3 col=mix(vec3(0.035,0.02,0.11),tono*0.55,smoothstep(0.42,0.78,f)); col+=mix(tono,vec3(1.0,0.45,0.75),0.6)*pow(f2,3.5)*1.3;
        vec2 g=q*2.2, gi=floor(g); float s=h(gi); vec2 gf=fract(g)-0.5-(vec2(h(gi+3.1),h(gi+7.7))-0.5)*0.6; col+=step(0.8,s)*smoothstep(0.13,0.0,length(gf))*(0.5+0.5*sin(t*5.0+s*60.0))*1.6;
        float orlo=smoothstep(R-3.2,R-1.0,r+bordo)*m; col+=orlo*mix(tono,vec3(1.0),0.5)*1.6;
        gl_FragColor=vec4(col,m*0.96);\n#include <colorspace_fragment>\n}`,
    });
    this.cosmoM = new THREE.Mesh(new THREE.PlaneGeometry(70, 90), this.cosmo); this.cosmoM.rotation.x = -Math.PI / 2; this.cosmoM.position.y = 0.035; this.cosmoM.renderOrder = 1; this.cosmoM.visible = false; g.add(this.cosmoM);

    // dove non si può schierare
    this.zona = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 }, lib: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t,k; uniform vec3 lib; varying vec2 p;
      void main(){ if(p.y>${(FIUME + 0.2).toFixed(2)}||abs(p.x)>9.0||p.y<-16.0) discard; float l=p.x<-3.2?lib.x:p.x>3.2?lib.z:lib.y; if(l>0.5&&p.y<-${(FIUME + 0.2).toFixed(2)}&&p.y>-6.5) discard;
        float r=smoothstep(0.42,0.5,abs(fract((p.x+p.y)*0.6-t*0.25)-0.5)); gl_FragColor=vec4(vec3(0.85,0.16,0.2)*(0.8+r*0.5),(0.26+r*0.16)*k);\n#include <colorspace_fragment>\n}`,
    });
    this.zonaM = new THREE.Mesh(new THREE.PlaneGeometry(20, 40), this.zona); this.zonaM.rotation.x = -Math.PI / 2; this.zonaM.position.y = 0.05; this.zonaM.renderOrder = 2; this.zonaM.visible = false; g.add(this.zonaM);
  }

  crollo(i: number, e: Effetti) {
    for (let k = 0; k < 9; k++) { const s = this.stato[i * 9 + k]; s.vy = 3 + Math.random() * 5; s.vx = (Math.random() - 0.5) * 5; s.vz = (Math.random() - 0.5) * 4; s.s = 1; }
    const { x, l } = PONTI[i];
    e.scossa(0.35 + l * 0.15); e.pietre(x, 0.5, 0, 14, ['#b87a43', '#6d4028', '#d69a5c'], 5, 0.26, true);
    for (let k = 0; k < 5; k++) e.spruzzo(x + (k - 2) * l * 0.4, (Math.random() - 0.5) * 1.6, 9, 7);
    e.polvere(x, FIUME, 7, 0.9); e.polvere(x, -FIUME, 7, 0.9);
  }
  private mettiAssi() {
    const o = new THREE.Object3D();
    this.stato.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(s.rx, 0, s.rz); { const k = Math.max(0.0001, s.s); o.scale.set(k * (PONTI[Math.floor(i / 9)].l * 2 + 0.15), k, k); } o.updateMatrix(); this.assi.setMatrixAt(i, o.matrix); });
    this.assi.instanceMatrix.needsUpdate = true;
  }
  passo(t: number, dt: number, p: Partita | undefined, e: Effetti, peso: (i: number, z: number) => number) {
    this.acqua.uniforms.t.value = t; this.vento.value = t; this.cosmo.uniforms.t.value = t; this.zona.uniforms.t.value = t;
    this.cosmoM.visible = this.cosmo.uniforms.k.value > 0.01; this.zonaM.visible = this.zona.uniforms.k.value > 0.01;
    for (let i = 0; i < ASSI; i++) {
      const b = Math.floor(i / 9), s = this.stato[i], st = p?.ponti[b] ?? { giu: 0, crepe: 0 }, j = i % 9;
      if (st.giu > 0) {
        // le assi tornano una alla volta, nell'ultimo tratto prima della riapertura
        const torna = 3.2 - j * 0.33;
        if (st.giu < torna) {
          if (s.s < 0.02) { s.x = s.ox; s.z = s.oz; s.y = 2.4; s.rx = 0.7; s.rz = -0.3; s.s = 1; s.vy = 0; }
          s.vy -= 16 * dt; s.y += s.vy * dt; if (s.y < 0) { if (s.vy < -1.5) e.polvere(s.x + 1.2, s.z, 1, 0.3); s.y = 0; s.vy *= -0.25; }
          s.rx *= 0.86; s.rz *= 0.86;
        } else if (s.s > 0.01 && st.giu < PONTE_GIU) {
          s.vy -= 17 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.vz * 2 * dt; s.rz += s.vx * 1.4 * dt;
          if (s.y < -0.4) s.s = 0;
        }
      } else {
        const giu = peso(b, s.oz), storto = st.crepe * 0.07 * ((j % 3) - 1);
        s.x = s.ox; s.z = s.oz; s.s = 1; s.y += (-giu * 0.1 - st.crepe * 0.02 * (j % 2) - s.y) * Math.min(1, dt * 14); s.rz += (storto - s.rz) * Math.min(1, dt * 10); s.rx += (storto * 0.6 - s.rx) * Math.min(1, dt * 10);
      }
    }
    this.mettiAssi();
  }
  centraCosmo(x: number, z: number, tono: string) { this.cosmo.uniforms.c.value.set(x, z); this.cosmo.uniforms.tono.value.set(tono); }
}
