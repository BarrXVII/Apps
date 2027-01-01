// Il campo: due spiagge, un fiume, tre ponti di corda. In basso la riva verde, in alto quella del tramonto.
import * as THREE from 'three';
import { APERTA, CORSIA, FIUME, MX, MZ, PONTE_GIU, PONTI, caso, type Campo, type Partita } from './sim';
import { POSTI } from './carte';
import { asse, carico, cespuglio, ciuffo, conchiglia, corallo, cordaLasca, fiore, lanterna, lastra, lucciolo, mucchio, palma, palo, palone, pino, scoglio, stella } from './oggetti';
import { materiale } from './tessuti';
import type { Effetti } from './effetti';

interface Riva { a: string; b: string; scura: string; chiara: string; sab: string; sab2: string; bagnata: string; foglie: string[]; fiori: string[] }
/** luce, cielo e mare di ogni arena. Le regole non cambiano: cambia l'aria */
export const ARIA: Record<Campo, { cielo: string; sole: string; fs: number; su: string; giu: string; fc: number; mare: [string, string, string]; schiuma: string; nome: string }> = {
  isola: { cielo: '#8fd8e2', sole: '#fff0cf', fs: 2.7, su: '#dcecff', giu: '#94809c', fc: 1.55, mare: ['#00264d', '#14a5b8', '#4fd8e6'], schiuma: '#f8ffff', nome: 'Isola al sole' },
  notte: { cielo: '#1d2a5c', sole: '#a9b9ff', fs: 1.75, su: '#8796ff', giu: '#5a3f7c', fc: 1.5, mare: ['#050b33', '#1c4a96', '#5f8cf0'], schiuma: '#bcd0ff', nome: 'Notte di luna' },
  neve: { cielo: '#cfe4f2', sole: '#fff3e2', fs: 2.25, su: '#e8f3ff', giu: '#8f9cc4', fc: 1.5, mare: ['#0c3b63', '#3f93bd', '#a8e2f2'], schiuma: '#ffffff', nome: 'Baia di ghiaccio' },
  marea: { cielo: '#ffcf9e', sole: '#ffd9a0', fs: 2.6, su: '#ffe6d6', giu: '#7f7fa8', fc: 1.5, mare: ['#053a5c', '#0fb0a6', '#7df0d4'], schiuma: '#fffdf0', nome: 'Banco della marea' },
};
const SPONDE: Partial<Record<Campo, Riva[]>> = {
  notte: [
    { a: '#4f9a86', b: '#3d8078', scura: '#2a5a62', chiara: '#7cc79a', sab: '#c9bfae', sab2: '#a89c98', bagnata: '#7d7386', foglie: ['#2f7f7a', '#3f9a80', '#27636c'], fiori: ['#8ff5e0', '#c9a6ff'] },
    { a: '#8a6ba0', b: '#755a8f', scura: '#523e70', chiara: '#b48cc0', sab: '#cbb3ae', sab2: '#ab9298', bagnata: '#7f6a80', foglie: ['#9c4a86', '#b8608c', '#743a78'], fiori: ['#ffc98a', '#ff9ad8'] }],
  neve: [
    { a: '#eaf4fb', b: '#d3e6f3', scura: '#a9c8de', chiara: '#ffffff', sab: '#d9cfc6', sab2: '#bfb6b6', bagnata: '#93a3b4', foglie: ['#2f7566', '#3b8a72', '#276055'], fiori: ['#7fd0ff', '#ffffff'] },
    { a: '#f6ecf0', b: '#e6d6e2', scura: '#c6aec6', chiara: '#ffffff', sab: '#dccdc4', sab2: '#c3b2b4', bagnata: '#9c94ac', foglie: ['#7a4a70', '#8f5a7c', '#643c62'], fiori: ['#ffb0c8', '#ffffff'] }],
  marea: [
    { a: '#a9c95a', b: '#8db54e', scura: '#5f8f44', chiara: '#d8e57e', sab: '#ffe3b0', sab2: '#f0c88a', bagnata: '#cfa068', foglie: ['#3fa06a', '#5cbb62', '#2f8862'], fiori: ['#ff9f7a', '#fff2c8'] },
    { a: '#ee9a6a', b: '#dc8058', scura: '#b05a48', chiara: '#ffc48c', sab: '#ffd6b0', sab2: '#eeb48c', bagnata: '#c98a68', foglie: ['#e0556a', '#f27a5a', '#b83f60'], fiori: ['#ffe9a0', '#d85aa0'] }],
};
const RIVA_ISOLA: Riva[] = [
  { a: '#8fcf52', b: '#6fb544', scura: '#4c9038', chiara: '#c4ea73', sab: '#f3d998', sab2: '#e2bd74', bagnata: '#c79c5c', foglie: ['#4fa046', '#6cbb4a', '#3b8a44'], fiori: ['#fff6df', '#ff8fb0'] },
  { a: '#e6a24a', b: '#d3853a', scura: '#a85e2e', chiara: '#ffd07a', sab: '#f2c79a', sab2: '#dca274', bagnata: '#b8784f', foglie: ['#d9542f', '#f0862f', '#b53a34'], fiori: ['#ffe9b0', '#c2407a'] },
];
const N_ASSI = 9, ASSI = PONTI.length * N_ASSI;
const LX = 32, LZ = 64;

/** sentieri della riva di sotto: dal galeone agli avamposti, e da lì ai ponti */
const VIE: [number, number][][] = [[[-3.6, 17], [-6.4, 12.4], [-7.4, 7.6], [-7.2, 1.2]], [[-2.4, 16.6], [0.4, 12.8], [1.3, 9.4], [0, 5], [0, 1.2]], [[-0.6, 17.2], [4.4, 15.6], [7.2, 12.6], [7.4, 6], [7.2, 1.2]]];
const via = (x: number, z: number) => { const s = z > 0 ? 1 : -1, px = x * s, pz = z * s; let m = 99; for (const v of VIE) for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz)); } return m; };
const libero = (x: number, z: number, m: number) => { const s = z > 0 ? 1 : -1; return !POSTI.some((p) => Math.hypot(Math.max(0, Math.abs(p.x - x * s) - (p.id === 'galeone' ? 3 : 0)), p.z - z * s) < 2.2) && via(x, z) > m; };

function terreno(RIVE: Riva[]) {
  const S = 44, c = document.createElement('canvas'); c.width = LX * S; c.height = LZ * S;
  const g = c.getContext('2d')!, r = caso(3), tra = (a: number, b: number) => a + (b - a) * r();
  g.scale(S, S); g.translate(LX / 2, LZ / 2); g.lineCap = g.lineJoin = 'round';
  const macchia = (x: number, z: number, w: number, h: number, col: string, a: number, rot = r() * 3) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(x, z, w, h, rot, 0, 7); g.fill(); };
  /** contorno irregolare: la stessa forma si riusa più larga e più scura per il bordo */
  const forma = (x: number, z: number, w: number, h: number, f: number, m = 0) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, k = 1 + 0.07 * Math.sin(a * 3 + f) + 0.05 * Math.sin(a * 7 + f * 2) + 0.03 * Math.sin(a * 13 + f); g.lineTo(x + Math.cos(a) * (w * k + m), z + Math.sin(a) * (h * k + m)); } g.closePath(); };
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const v = RIVE[i]; g.save(); g.beginPath(); g.rect(-LX / 2, s > 0 ? 0 : -LZ / 2, LX, LZ / 2); g.clip();
    g.globalAlpha = 1; g.fillStyle = v.a; g.fillRect(-LX / 2, -LZ / 2, LX, LZ);
    // prato: grandi chiazze morbide, poi pennellate a ventaglio con ombra sotto
    for (let k = 0; k < 150; k++) macchia(tra(-16, 16), s * tra(0, 32), tra(0.8, 2.6), tra(0.5, 1.5), r() < 0.55 ? v.b : v.chiara, 0.13);
    for (let k = 0; k < 2600; k++) { const x = tra(-16, 16), z = s * tra(1.5, 32), h = tra(0.14, 0.34), n = 3 + Math.floor(r() * 2), ch = r(); for (let j = 0; j < n; j++) { const dx = (j - (n - 1) / 2) * 0.09; g.globalAlpha = 0.34; g.strokeStyle = v.scura; g.lineWidth = 0.075; g.beginPath(); g.moveTo(x + dx * 0.4, z + 0.03); g.quadraticCurveTo(x + dx, z - h * 0.5, x + dx * 2.1, z - h + 0.05); g.stroke(); g.globalAlpha = 0.6; g.strokeStyle = ch < 0.5 ? v.chiara : v.b; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x + dx * 0.4, z); g.quadraticCurveTo(x + dx, z - h * 0.5, x + dx * 2.1, z - h); g.stroke(); } }
    // sabbia: prima l'orlo d'erba in ombra, poi la sabbia, poi le increspature
    const bordo: ((m: number) => void)[] = [];
    bordo.push((m) => { g.beginPath(); g.moveTo(-17, 0); for (let x = -17; x <= 17; x += 0.35) g.lineTo(x, s * (3.1 + m + 0.42 * Math.sin(x * 0.7 + i * 2) + 0.2 * Math.sin(x * 1.9) + 0.09 * Math.sin(x * 5.3))); g.lineTo(17, 0); g.closePath(); });
    for (const p of POSTI) { const G = p.id === 'galeone'; bordo.push((m) => forma(p.x * s + (G ? s * 0.3 : 0), p.z * s, G ? 5.0 : 2.15, G ? 2.6 : 2.0, p.x, m)); }
    // ogni sentiero è una curva sola, spennellata a tondi: niente spigoli dove cambia direzione
    for (const w of VIE) { const cur = new THREE.CatmullRomCurve3(w.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), P = cur.getSpacedPoints(110), R = Math.abs(w[w.length - 1][0]) < 1 ? 1.15 : 0.88; bordo.push((m) => { g.beginPath(); P.forEach((p, k) => { const q = R * (1 + 0.09 * Math.sin(k * 0.33 + w.length) + 0.05 * Math.sin(k * 0.81)) + m; g.moveTo(s * p.x + q, s * p.z); g.arc(s * p.x, s * p.z, q, 0, 6.2832); }); }); }
    for (const [m, col, a] of [[0.34, v.b, 0.55], [0.2, v.scura, 0.7], [0.05, v.sab2, 1], [-0.12, v.sab, 1]] as [number, string, number][]) for (const f of bordo) { g.globalAlpha = a; g.fillStyle = col; f(m); g.fill(); }
    const inSabbia = (x: number, z: number) => Math.abs(z) < 2.8 || via(x, z) < 0.72 || POSTI.some((p) => Math.hypot(Math.max(0, Math.abs(p.x * s - x) - (p.id === 'galeone' ? 2.6 : 0)), p.z * s - z) < 1.75);
    for (let k = 0; k < 5200; k++) { const x = tra(-15, 15), z = s * tra(1.3, 23.5); if (!inSabbia(x, z)) continue; const q = r(); if (q < 0.3) { g.globalAlpha = 0.4; g.strokeStyle = v.sab2; g.lineWidth = 0.055; const w = tra(0.2, 0.55); g.beginPath(); g.moveTo(x - w, z); g.quadraticCurveTo(x - w * 0.4, z - 0.11, x, z); g.quadraticCurveTo(x + w * 0.4, z + 0.09, x + w, z); g.stroke(); g.globalAlpha = 0.5; g.strokeStyle = '#fff4d0'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x - w, z + 0.05); g.quadraticCurveTo(x - w * 0.4, z - 0.06, x, z + 0.05); g.stroke(); } else if (q < 0.85) macchia(x, z, tra(0.015, 0.05), tra(0.015, 0.04), r() < 0.5 ? v.bagnata : '#fff6dc', 0.7); else { const w = tra(0.05, 0.13); macchia(x + 0.02, z + 0.04, w, w * 0.7, v.bagnata, 0.6, 0); macchia(x, z, w, w * 0.72, ['#d9cdbd', '#b9aea8', '#efe3d0'][k % 3], 1, 0); macchia(x - w * 0.25, z - w * 0.25, w * 0.45, w * 0.28, '#ffffff', 0.5, 0); } }
    // bagnasciuga e solco lasciato dal galeone quando si è arenato
    for (const [m, a] of [[2.3, 0.5], [1.95, 0.75]]) { g.globalAlpha = a; g.fillStyle = v.bagnata; g.beginPath(); g.moveTo(-17, 0); for (let x = -17; x <= 17; x += 0.3) g.lineTo(x, s * (m + 0.16 * Math.sin(x * 1.1) + 0.08 * Math.sin(x * 2.9))); g.lineTo(17, 0); g.fill(); }
    { const p = POSTI[3]; for (const [w, h, col, a] of [[4.2, 1.75, v.sab2, 0.8], [3.9, 1.45, v.bagnata, 0.75], [3.6, 1.2, '#4a3a4a', 0.35]] as [number, number, string, number][]) { g.globalAlpha = a; g.fillStyle = col; forma(p.x * s + s * 0.2, p.z * s + 0.15, w, h, 1.3); g.fill(); } }
    { const p = POSTI[1]; for (const [w, col, a] of [[1.95, v.bagnata, 0.9], [1.72, '#2f93b0', 1], [1.5, '#4fc0d0', 1]] as [number, string, number][]) { g.globalAlpha = a; g.fillStyle = col; forma(p.x * s, p.z * s, w, w * 0.92, 2.2); g.fill(); } }
    for (const p of [POSTI[0], POSTI[2]]) macchia(p.x * s, p.z * s + 0.1, 1.35, 1.25, v.bagnata, 0.6, 0);
    g.restore();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

interface AsseS { y: number; rx: number; rz: number; vy: number; vz: number; vx: number; x: number; z: number; s: number; ox: number; oz: number }
export class Arena {
  gruppo = new THREE.Group();
  private acqua: THREE.ShaderMaterial;
  private assi: THREE.InstancedMesh[] = []; private corde: { m: THREE.Mesh; ponte: number; giu: number }[] = [];
  private stato: AsseS[] = [];
  private vento = { value: 0 };
  /** cosmo che copre il prato durante le supreme */
  cosmo: THREE.ShaderMaterial; private cosmoM: THREE.Mesh;
  zona: THREE.ShaderMaterial; zonaM: THREE.Mesh;

  private tetti: THREE.Mesh; private alta = 0; private forti: number[] = [0, 0, 0];
  constructor(readonly tema: Campo = 'isola') {
    const RIVE = SPONDE[tema] ?? RIVA_ISOLA, AR = ARIA[tema], neve = tema === 'neve', notte = tema === 'notte', marea = tema === 'marea', C3 = (c: string) => ({ value: new THREE.Color(c).convertLinearToSRGB() });
    const g = this.gruppo, r = caso(11), tra = (a: number, b: number) => a + (b - a) * r();
    const mt = new THREE.MeshLambertMaterial({ map: terreno(RIVE) }); mt.userData.mia = true;
    for (const s of [1, -1]) {
      const L = LZ / 2 - FIUME, p = new THREE.PlaneGeometry(LX, L); p.rotateX(-Math.PI / 2);
      const uv = p.attributes.uv, pos = p.attributes.position;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / LX + 0.5, 1 - ((pos.getZ(i) + s * (FIUME + L / 2)) / LZ + 0.5));
      const m = new THREE.Mesh(p, mt); m.position.z = s * (FIUME + L / 2); m.receiveShadow = true; g.add(m);
    }
    for (const [s, c] of [[1, RIVE[0].a], [-1, RIVE[1].a]] as [number, string][]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), new THREE.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.06, s * (45 + FIUME)); m.receiveShadow = true; g.add(m); }

    this.acqua = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, fondo: C3(AR.mare[0]), basso: C3(AR.mare[1]), rete: C3(AR.mare[2]), spuma: C3(AR.schiuma), agita: { value: 0 }, largo: { value: FIUME } },
      vertexShader: 'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t,agita,largo; uniform vec3 fondo,basso,rete,spuma; varying vec3 p;
      vec3 li(vec3 c){ return pow(c,vec3(2.2)); }
      vec2 h(vec2 q){ return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453); }
      float celle(vec2 q){ vec2 i=floor(q),f=fract(q); float a=1.0,b=1.0; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=0.5+0.45*sin(t*0.9+6.28*h(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      void main(){ vec2 q=vec2(p.x*0.7-t*0.5,p.z*1.15); float e=abs(p.z)/largo;
        vec3 c=mix(mix(li(fondo),li(basso),0.5),li(basso)*1.35,smoothstep(0.1,0.95,e));
        float k2=celle(q*0.5+vec2(3.0-t*0.2,1.0)); c=mix(c,mix(li(fondo),li(basso),0.3),smoothstep(0.3,0.7,k2)*0.5);
        float k=celle(q); c=mix(c,li(rete),smoothstep(0.10+agita*0.08,0.04,k)*0.7); c+=smoothstep(0.035,0.0,k)*0.28*step(0.55,h(floor(q*3.0)).x);
        float s=e+0.07*sin(p.x*2.3+t*1.2)+0.05*sin(p.x*5.3-t*1.9)+0.02*sin(p.x*11.0+t*3.0);
        c=mix(c,mix(li(rete),li(spuma),0.4),smoothstep(0.66,0.78,s)*0.55); float o=0.5+0.5*sin(t*0.9+p.x*0.35); c=mix(c,li(spuma),smoothstep(0.84,0.88,s)+smoothstep(0.05,0.02,abs(s-0.62-o*0.12))*0.75*(1.0-o*0.5));
        gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}`,
    });
    const ac = new THREE.Mesh(new THREE.PlaneGeometry(200, FIUME * 2 + 0.5), this.acqua); ac.rotation.x = -Math.PI / 2; ac.position.y = -0.28; g.add(ac); this.tetti = ac;

    const O = new THREE.Object3D(), C = new THREE.Color(), fermo = materiale().m, mosso = materiale(this.vento).m;
    const semina = (geo: THREE.BufferGeometry, n: number, f: (i: number) => string | null, o: { ombra?: boolean; vento?: boolean } = {}) => {
      const m = new THREE.InstancedMesh(geo, o.vento ? mosso : fermo, n); let k = 0;
      for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); const c = f(i); if (!c) continue; O.updateMatrix(); m.setMatrixAt(k, O.matrix); m.setColorAt(k, C.set(c)); k++; }
      m.count = k; m.castShadow = o.ombra !== false; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m;
    };
    const tono = () => (notte ? ['#d8dcff', '#c4c6f0', '#e6e2ff', '#cfd4f4'] : ['#ffffff', '#ece4e4', '#fff4e2', '#dfe2ea'])[Math.floor(r() * 4)];
    // scogli sulla riva
    for (const k of [1, 2, 4]) semina(scoglio(k), 34, (i) => {
      const s = i % 2 ? 1 : -1, x = -17 + ((i + k * 0.33) / 34) * 34; if (PONTI.some((p) => Math.abs(x - p.x) < p.l + 0.6)) return null;
      O.position.set(x + tra(-0.2, 0.2), -0.2, s * (FIUME + tra(-0.05, 0.2))); O.rotation.set(tra(-0.2, 0.2), r() * 6, 0); O.scale.set(tra(0.8, 1.35), tra(0.65, 1.1), tra(0.7, 1)); return tono();
    });
    // staccionata di corda attorno al campo
    const PZ = 2.3, nz = Math.floor((MZ - 2.6) / PZ), pali: [number, number][] = [];
    for (const s of [1, -1]) for (const l of [1, -1]) for (let i = 0; i <= nz; i++) pali.push([l * (MX + 0.55), s * (2.7 + i * PZ)]);
    semina(palo(), pali.length, (i) => { O.position.set(pali[i][0], 0, pali[i][1]); O.rotation.set(tra(-0.06, 0.06), r() * 6, tra(-0.06, 0.06)); return '#ffffff'; });
    semina(cordaLasca(PZ), pali.length, (i) => { if (i % (nz + 1) === nz) return null; const s = Math.sign(pali[i][1]); O.position.set(pali[i][0], 0, pali[i][1] + s * PZ / 2); return '#ffffff'; }, { ombra: false });
    for (const k of [3, 5]) semina(scoglio(k), 26, (i) => { const s = i % 2 ? 1 : -1; O.position.set(-MX - 0.6 + ((i + (k > 4 ? 0.5 : 0)) / 26) * (MX * 2 + 1.2), -0.05, s * (MZ + 0.9 + tra(-0.1, 0.25))); O.rotation.y = r() * 6; O.scale.set(tra(0.9, 1.4), tra(0.8, 1.3), tra(0.8, 1.2)); return tono(); });
    // palme: folte ai lati e dietro, mai davanti alla vista
    const posti: [number, number, number][] = [];
    for (let i = 0; i < 420 && posti.length < 96; i++) {
      const z = tra(-36, 29), dietro = z < -MZ - 2, x = dietro ? tra(-20, 20) : (r() < 0.5 ? -1 : 1) * (MX + tra(1.7, 8.5));
      if (Math.abs(z) < FIUME + 1.6 || posti.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.1)) continue; posti.push([x, z, tra(0.85, 1.35)]);
    }
    for (const lato of [0, 1]) for (const v of [0, 1]) semina(neve ? pino(RIVE[lato].foglie, v) : palma(RIVE[lato].foglie, v), posti.length, (i) => { const [x, z, s] = posti[i]; if ((z > 0 ? 0 : 1) !== lato || i % 2 !== v) return null; O.position.set(x, -0.05, z); O.rotation.y = r() * 6; O.scale.setScalar(s); return tono(); }, { vento: !neve });
    for (const lato of [0, 1]) semina(cespuglio(RIVE[lato].foglie), 60, () => { const s = lato ? -1 : 1, z = s * tra(3.6, 30), fuori = Math.abs(z) > MZ + 1.5; if (lato === 0 && fuori) return null; O.position.set(fuori ? tra(-14, 14) : (r() < 0.5 ? -1 : 1) * (MX + tra(1.1, 5)), -0.05, z); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.7, 1.25)); return tono(); }, { vento: true });
    // dentro il campo solo cose basse: ciuffi, fiori, conchiglie
    for (const lato of [0, 1]) {
      const s = lato ? -1 : 1, v = RIVE[lato];
      semina(ciuffo(v.scura, v.b), 150, () => { const x = tra(-MX - 1, MX + 1), z = s * tra(3.9, MZ); if (!libero(x, z, 1.35)) return null; O.position.set(x, 0, z); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.7, 1.25)); return '#ffffff'; }, { ombra: false, vento: true });
      v.fiori.forEach((c, n) => semina(neve ? mucchio() : notte ? lucciolo(c) : fiore(c), neve ? 20 : notte && n ? 20 : 34, () => { const x = tra(-MX, MX), z = s * tra(4.2, MZ); if (!libero(x, z, 1.45)) return null; O.position.set(x, 0, z); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.8, 1.3)); return '#ffffff'; }, { ombra: false, vento: !neve }));
    }
    // il segno di ogni arena: lastre alla deriva, lanterne, coralli
    if (neve) for (const k of [1, 3]) semina(lastra(k), 16, (i) => { const x = -15 + ((i + k * 0.2) / 16) * 30; if (PONTI.some((p) => Math.abs(x - p.x) < p.l + 0.9)) return null; O.position.set(x, -0.27, tra(-0.75, 0.75)); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.55, 1)); return '#ffffff'; }, { ombra: false });
    if (notte) semina(lanterna(), 14, (i) => { const l = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 3) * 6.1 + 0.9 * (i < 6 ? -1 : 1); if (Math.abs(z) < 3) return null; O.position.set(l * (MX + 0.15), 0, z); O.rotation.y = l > 0 ? Math.PI : 0; return '#ffffff'; });
    if (marea) for (const [k, c] of [[1, '#ff7f6a'], [2, '#ffb04a'], [3, '#d86ab8']] as [number, string][]) semina(corallo(c, k), 18, (i) => { const s = i % 2 ? 1 : -1, x = -15 + ((i + k * 0.31) / 18) * 30; if (PONTI.some((p) => Math.abs(x - p.x) < p.l + 0.7)) return null; O.position.set(x, -0.12, s * (FIUME + tra(-0.3, 0.55))); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.7, 1.25)); return '#ffffff'; });
    semina(stella(), 26, (i) => { const s = i % 2 ? 1 : -1; O.position.set(tra(-13, 13), 0, s * tra(2, 3)); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.7, 1.1)); return ['#ffffff', '#ffd9a8', '#ffb0b0'][i % 3]; });
    semina(conchiglia(), 30, (i) => { const s = i % 2 ? 1 : -1; O.position.set(tra(-13, 13), 0, s * tra(1.9, 3.1)); O.rotation.y = r() * 6; O.scale.setScalar(tra(0.7, 1.2)); return tono(); });
    // roba persa in mare, accanto ai galeoni e fuori dai bordi
    const G = POSTI[3], roba: [number, number, number, number][] = [[0, G.x + 5.4, G.z + 2.6, 0.4], [1, G.x - 4.6, G.z + 2.7, -0.3], [2, G.x + 8, G.z + 1.4, 0.8], [0, 11.9, 6.4, 2], [2, -12.2, 3.6, 0.3], [1, 12, 16.4, -0.9], [0, -12.1, 13.6, 1]];
    for (const t of [0, 1, 2]) semina(carico(t), 14, (i) => { const q = roba[i % 7], s = i < 7 ? 1 : -1; if (q[0] !== t) return null; O.position.set(q[1] * s, 0, q[2] * s); O.rotation.y = q[3] + (s < 0 ? Math.PI : 0); return '#ffffff'; });

    // ponti: pali fissi, corde, assi una per una
    PONTI.forEach(({ x, l }, b) => {
      const grande = l > 1.5, H = grande ? 0.32 : 0.18;
      semina(palone(grande ? 1.25 : 0.95), 4, (i) => { O.position.set(x + (i & 1 ? 1 : -1) * (l + 0.14), H, (i & 2 ? 1 : -1) * (FIUME + 0.12)); O.rotation.y = i; return '#ffffff'; });
      for (const s of [-1, 1]) for (const y of [0.68, 0.34]) { const m = new THREE.Mesh(cordaLasca(FIUME * 2 + 0.24, 0.16, y, grande ? 0.055 : 0.042), fermo); m.position.set(x + s * (l + 0.14), H, 0); m.castShadow = true; g.add(m); this.corde.push({ m, ponte: b, giu: 0 }); }
      const im = new THREE.InstancedMesh(asse(l * 2 + 0.15), fermo, N_ASSI); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.assi.push(im); g.add(im);
      for (let i = 0; i < N_ASSI; i++) { const oz = -FIUME + 0.02 + (i / (N_ASSI - 1)) * FIUME * 2 - 0.02; this.stato.push({ x, y: 0, z: oz, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, s: 1, ox: x, oz }); im.setColorAt(i, C.set(['#d0945a', '#b87a43', '#e0a868'][(i * 7 + b) % 3])); }
    });
    this.mettiAssi();

    // cosmo delle supreme
    this.cosmo = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Vector2() }, tono: { value: new THREE.Color('#7a3cff') } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t,k; uniform vec2 c; uniform vec3 tono; varying vec2 p;
      float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5453); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 q){ return n(q)*0.5+n(q*2.1+3.0)*0.3+n(q*4.3+7.0)*0.2; }
      void main(){ vec2 d=p-c; float r=length(d), a=atan(d.y,d.x), R=k*58.0, bordo=fb(p*0.7+t*0.4)*3.5;
        float m=smoothstep(R,R-1.6,r+bordo); if(m<0.01) discard;
        vec2 q=mat2(cos(r*0.09-t*0.25),sin(r*0.09-t*0.25),-sin(r*0.09-t*0.25),cos(r*0.09-t*0.25))*d;
        float f=fb(q*0.22+t*0.05), f2=fb(q*0.35-t*0.08+9.0); vec3 col=mix(vec3(0.035,0.02,0.11),tono*0.55,smoothstep(0.42,0.78,f)); col+=mix(tono,vec3(1.0,0.45,0.75),0.6)*pow(f2,3.5)*1.3;
        vec2 g=q*2.2, gi=floor(g); float s=h(gi); vec2 gf=fract(g)-0.5-(vec2(h(gi+3.1),h(gi+7.7))-0.5)*0.6; col+=step(0.8,s)*smoothstep(0.13,0.0,length(gf))*(0.5+0.5*sin(t*5.0+s*60.0))*1.6;
        float orlo=smoothstep(R-3.2,R-1.0,r+bordo)*m; col+=orlo*mix(tono,vec3(1.0),0.5)*1.6;
        gl_FragColor=vec4(col,m*0.96);\n#include <colorspace_fragment>\n}`,
    });
    this.cosmoM = new THREE.Mesh(new THREE.PlaneGeometry(80, 120), this.cosmo); this.cosmoM.rotation.x = -Math.PI / 2; this.cosmoM.position.y = 0.035; this.cosmoM.renderOrder = 1; this.cosmoM.visible = false; g.add(this.cosmoM);

    // dove non si può schierare
    const F = (FIUME + 0.2).toFixed(2), CO = CORSIA.toFixed(2);
    this.zona = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 }, lib: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.0); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float t,k; uniform vec3 lib; varying vec2 p;
      void main(){ if(p.y>${F}||abs(p.x)>${MX}.0||p.y<-${MZ}.0) discard; float l=p.x<-${CO}?lib.x:p.x>${CO}?lib.z:lib.y; if(l>0.5&&p.y<-${F}&&p.y>-${APERTA.toFixed(1)}) discard;
        float r=smoothstep(0.42,0.5,abs(fract((p.x+p.y)*0.6-t*0.25)-0.5)); gl_FragColor=vec4(vec3(0.85,0.16,0.2)*(0.8+r*0.5),(0.26+r*0.16)*k);\n#include <colorspace_fragment>\n}`,
    });
    this.zonaM = new THREE.Mesh(new THREE.PlaneGeometry(MX * 2 + 2, MZ * 2 + 6), this.zona); this.zonaM.rotation.x = -Math.PI / 2; this.zonaM.position.y = 0.05; this.zonaM.renderOrder = 2; this.zonaM.visible = false; g.add(this.zonaM);
  }

  /** libera la memoria della scheda grafica quando si cambia arena */
  butta() { const visti = new Set<THREE.Material>(); this.gruppo.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); visti.add(m.material as THREE.Material); if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose(); }); for (const m of visti) { const t = (m as THREE.MeshLambertMaterial).map; if (t && m.userData.mia) t.dispose(); m.dispose(); } this.gruppo.removeFromParent(); }
  /** quanto è alta l'acqua adesso: 0 normale, 1 marea piena. Chi sta sul ponte grande sale con lei */
  get livello() { return this.alta; }
  crollo(i: number, e: Effetti) {
    for (let k = 0; k < 9; k++) { const s = this.stato[i * 9 + k]; s.vy = 3 + Math.random() * 5; s.vx = (Math.random() - 0.5) * 5; s.vz = (Math.random() - 0.5) * 4; s.s = 1; }
    const { x, l } = PONTI[i];
    e.scossa(0.35 + l * 0.15); e.legni(x, 0.5, 0, 14, 5, true);
    for (let k = 0; k < 5; k++) e.spruzzo(x + (k - 2) * l * 0.4, (Math.random() - 0.5) * 1.6, 9, 7);
    e.polvere(x, FIUME, 7, 0.9); e.polvere(x, -FIUME, 7, 0.9);
  }
  private mettiAssi() {
    const o = new THREE.Object3D();
    this.stato.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(s.rx, 0, s.rz); o.scale.setScalar(Math.max(0.0001, s.s)); o.updateMatrix(); this.assi[Math.floor(i / N_ASSI)].setMatrixAt(i % N_ASSI, o.matrix); });
    for (const m of this.assi) m.instanceMatrix.needsUpdate = true;
  }
  passo(t: number, dt: number, p: Partita | undefined, e: Effetti, peso: (i: number, z: number) => number) {
    this.acqua.uniforms.t.value = t; this.vento.value = t; this.cosmo.uniforms.t.value = t; this.zona.uniforms.t.value = t;
    this.cosmoM.visible = this.cosmo.uniforms.k.value > 0.01; this.zonaM.visible = this.zona.uniforms.k.value > 0.01;
    // marea: l'acqua sale, i ponticelli vanno sotto e quello grande galleggia
    const su = p?.marea.alta ? 1 : 0, arriva = !!p && !su && p.campo === 'marea' && p.marea.detto; this.alta += (su - this.alta) * Math.min(1, dt * 2.2); if (this.alta < 0.002 && !su) this.alta = 0;
    const U = this.acqua.uniforms; U.agita.value += ((arriva || su ? 1 : 0) - U.agita.value) * Math.min(1, dt * 3); const onda = arriva ? Math.sin(t * 9) * 0.03 + 0.06 : 0; this.tetti.position.y = -0.28 + this.alta * 0.5 + onda * (1 - this.alta); this.tetti.scale.y = 1 + this.alta * 0.22; U.largo.value = FIUME * (1 + this.alta * 0.3);
    for (let b = 0; b < 3; b++) { const q = p?.ponti[b]?.forte ?? 0; if ((q > 0) !== (this.forti[b] > 0)) { const C = new THREE.Color(); for (let i = 0; i < N_ASSI; i++) this.assi[b].setColorAt(i, C.set(q > 0 ? ['#ffd277', '#f0b454', '#ffe09a'][(i * 7 + b) % 3] : ['#d0945a', '#b87a43', '#e0a868'][(i * 7 + b) % 3])); this.assi[b].instanceColor!.needsUpdate = true; } this.forti[b] = q; }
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
        s.x = s.ox; s.z = s.oz; s.s = 1; s.y += ((b === 1 ? this.alta * 0.42 : -this.alta * 0.3) - giu * 0.1 - st.crepe * 0.02 * (j % 2) - s.y) * Math.min(1, dt * 14); s.rz += (storto - s.rz) * Math.min(1, dt * 10); s.rx += (storto * 0.6 - s.rx) * Math.min(1, dt * 10);
      }
    }
    this.mettiAssi();
    // le corde cedono col ponte e tornano tese quando è riparato
    for (const c of this.corde) { const giu = (p?.ponti[c.ponte]?.giu ?? 0) > 0.5; c.giu += ((giu ? 1 : 0) - c.giu) * Math.min(1, dt * (giu ? 9 : 5)); c.m.scale.set(1, 1 + c.giu * 0.2, 1); c.m.rotation.x = 0; c.m.visible = c.giu < 0.9; c.m.position.y = (PONTI[c.ponte].l > 1.5 ? 0.32 : 0.18) - c.giu * 1.1 + (c.ponte === 1 ? this.alta * 0.42 : 0); }
  }
  centraCosmo(x: number, z: number, tono: string) { this.cosmo.uniforms.c.value.set(x, z); this.cosmo.uniforms.tono.value.set(tono); }
}
