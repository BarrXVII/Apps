// Particelle, segni a terra e detriti. Due soli disegni per tutte le particelle:
// quelle che sommano luce (fuoco, scintille) e quelle che coprono (fumo, crepe, polvere).
import * as THREE from 'three';
import { FIUME, caso } from './sim';

export const TEX = { alone: 0, fumo: 1, scia: 2, fiamma: 3, crepa: 4, rune: 5, stella: 6, foglia: 7, bruciato: 8, goccia: 9, onda: 10, fiocco: 11, piuma: 12, fulmine: 13, scheggia: 14, mira: 15, fendente: 16, bolla: 17, moneta: 18, spora: 19, zampillo: 20 } as const;
type Tex = keyof typeof TEX;

function atlante() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 5;
  const g = c.getContext('2d')!, r = caso(7);
  const cella = (t: Tex, f: () => void) => { const i = TEX[t]; g.save(); g.beginPath(); g.rect((i % 5) * S, Math.floor(i / 5) * S, S, S); g.clip(); g.translate((i % 5) * S + S / 2, Math.floor(i / 5) * S + S / 2); f(); g.restore(); };
  const sfuma = (x: number, y: number, R: number, a: number) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.4, `rgba(255,255,255,${a * 0.45})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  cella('alone', () => sfuma(0, 0, 60, 1));
  cella('fumo', () => { // nuvoletta da fumetto: più palle con l'ombra sotto
    for (const [x, y, R] of [[0, 8, 34], [-24, 12, 22], [24, 10, 24], [-12, -14, 26], [14, -16, 22]]) { g.fillStyle = '#c9c9d2'; g.beginPath(); g.arc(x, y + 3, R, 0, 7); g.fill(); }
    for (const [x, y, R] of [[-2, 2, 30], [-24, 6, 17], [22, 4, 19], [-12, -18, 22], [13, -20, 18]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  });
  cella('scia', () => { const q = g.createLinearGradient(0, -60, 0, 60); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -62); g.quadraticCurveTo(15, -36, 3, 62); g.lineTo(-3, 62); g.quadraticCurveTo(-15, -36, 0, -62); g.fill(); });
  cella('fiamma', () => { for (const [k, a] of [[1, 0.55], [0.72, 0.8], [0.42, 1]]) { g.globalAlpha = a; g.beginPath(); g.moveTo(0, 54); g.bezierCurveTo(-46 * k, 50, -36 * k, 4, -14 * k, -10 * k); g.bezierCurveTo(-18 * k, -28 * k, 2, -44 * k, 6 * k, -58 * k); g.bezierCurveTo(10 * k, -30 * k, 40 * k, -8 * k, 36 * k, 24); g.bezierCurveTo(32 * k, 46, 18 * k, 54, 0, 54); g.fill(); } });
  cella('crepa', () => { for (let i = 0; i < 9; i++) { let a = (i / 9) * 6.28 + r() * 0.4, x = 0, y = 0, w = 9; const L = 34 + r() * 26; for (let d = 0; d < L; d += 9) { const nx = x + Math.cos(a) * 9, ny = y + Math.sin(a) * 9; g.lineWidth = Math.max(1, w * (1 - d / L)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); if (r() < 0.35) { const b = a + (r() < 0.5 ? 0.8 : -0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(b) * 12, ny + Math.sin(b) * 12); g.stroke(); } x = nx; y = ny; a += (r() - 0.5) * 0.9; } } });
  cella('rune', () => { for (let i = 0; i < 10; i++) { g.save(); g.rotate((i / 10) * 6.283); g.translate(0, -50); g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 7); g.lineTo(i % 2 ? 6 : -6, -7); g.lineTo(i % 3 ? 6 : 0, 7); if (i % 4) { g.moveTo(-7, 0); g.lineTo(7, -2); } g.stroke(); g.restore(); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, L = 0.12 + r() * 0.3; g.globalAlpha = 0.4 + r() * 0.6; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.arc(0, 0, 34 + r() * 6, a, a + L); g.stroke(); } });
  cella('stella', () => { sfuma(0, 0, 26, 0.9); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, R = i % 2 ? 7 : 58; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fill(); });
  cella('foglia', () => { g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(34, -6, 0, 46); g.quadraticCurveTo(-34, -6, 0, -46); g.fill(); });
  cella('bruciato', () => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 26; sfuma(Math.cos(a) * d, Math.sin(a) * d, 14 + r() * 20, 0.5); } });
  cella('goccia', () => { g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(8, -10, 24, 4, 24, 18); g.arc(0, 18, 24, 0, Math.PI); g.bezierCurveTo(-24, 4, -8, -10, 0, -40); g.fill(); });
  cella('onda', () => { // pennellata rotta di polvere, mai un anello pieno
    for (let i = 0; i < 150; i++) { const a = r() * 6.283, R = 46 + r() * 13; g.globalAlpha = 0.15 + r() * 0.75; g.lineWidth = 1 + r() * 4.5; g.beginPath(); g.arc(0, 0, R, a, a + 0.05 + r() * 0.3); g.stroke(); } });
  cella('fiocco', () => { g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * 6.283); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-13, -44); g.lineTo(0, -30); g.lineTo(13, -44); g.moveTo(-9, -24); g.lineTo(0, -13); g.lineTo(9, -24); g.stroke(); g.restore(); } });
  cella('piuma', () => { g.beginPath(); g.moveTo(0, 54); g.quadraticCurveTo(-28, 10, -4, -54); g.quadraticCurveTo(26, -8, 0, 54); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; for (const y of [-12, 8, 26]) { g.beginPath(); g.moveTo(2, y); g.lineTo(24, y - 12); g.stroke(); } });
  cella('fulmine', () => { const p = [[4, -62], [-12, -26], [6, -20], [-10, 14], [8, 18], [-4, 62]]; for (const [w, a] of [[16, 0.22], [8, 0.6], [3.5, 1]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); } });
  cella('scheggia', () => { g.fillStyle = '#d5d5dd'; g.beginPath(); g.moveTo(-30, 24); g.lineTo(-18, -26); g.lineTo(20, -34); g.lineTo(34, 12); g.lineTo(4, 34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-18, -26); g.lineTo(20, -34); g.lineTo(8, -4); g.fill(); });
  cella('mira', () => { g.lineWidth = 5; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; g.beginPath(); g.arc(0, 0, 57, a, a + 0.27); g.stroke(); } const q = g.createRadialGradient(0, 0, 20, 0, 0, 57); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(255,255,255,.35)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 55, 0, 7); g.fill(); });
  cella('fendente', () => { // falce di luce: spessa in testa, sfilacciata in coda
    for (let i = 0; i < 26; i++) { const k = i / 25, R = 54 - k * 22; g.globalAlpha = (1 - k) * 0.5; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 8, R, -2.75 + k * 0.7 + r() * 0.12, -0.3 - k * 0.25); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.arc(0, 8, 54, -2.3, -0.32); g.stroke(); });
  cella('bolla', () => { g.lineWidth = 5; g.globalAlpha = 0.9; g.beginPath(); g.arc(0, 0, 44, 0.4, 5.6); g.stroke(); g.globalAlpha = 0.22; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.ellipse(-16, -20, 11, 7, -0.7, 0, 7); g.fill(); });
  cella('moneta', () => { g.fillStyle = '#c9c9c9'; g.beginPath(); g.arc(0, 3, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -2, 36, 0, 7); g.fill(); g.fillStyle = '#d2d2d2'; g.beginPath(); g.moveTo(0, -20); g.lineTo(15, -2); g.lineTo(0, 16); g.lineTo(-15, -2); g.fill(); });
  cella('spora', () => { sfuma(0, 0, 50, 0.7); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); });
  cella('zampillo', () => { for (let i = 0; i < 9; i++) { const x = (i - 4) * 9, h = 56 - Math.abs(i - 4) * 9; const q = g.createLinearGradient(0, 58, 0, -h); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x * 0.5 - 7, 58); g.quadraticCurveTo(x - 6, 0, x * 1.25, -h); g.quadraticCurveTo(x + 6, 0, x * 0.5 + 7, 58); g.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return t;
}

export interface Grano {
  x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; g?: number; frena?: number;
  vita: number; attesa?: number; da: number; a?: number; col: string; col2?: string; tex: Tex; alfa?: number; rot?: number; vr?: number;
  /** disteso per terra */ terra?: boolean; /** girato lungo la velocità */ lungo?: boolean; /** somma luce */ luce?: boolean; sale?: number; alto?: number; /** si vede per un solo fotogramma */ attimo?: boolean;
}
interface Vivo extends Required<Omit<Grano, 'col' | 'col2'>> { c1: THREE.Color; c2: THREE.Color; t: number }

const colori = new Map<string, THREE.Color>();
const col = (s: string) => { let c = colori.get(s); if (!c) colori.set(s, (c = new THREE.Color(s))); return c; };

class Strato {
  mesh: THREE.Mesh; vivi: Vivo[] = [];
  private g = new THREE.InstancedBufferGeometry();
  private a: Record<string, THREE.InstancedBufferAttribute> = {};
  constructor(private max: number, tex: THREE.Texture, luce: boolean) {
    const q = new THREE.PlaneGeometry(1, 1);
    this.g.index = q.index; this.g.setAttribute('position', q.attributes.position); this.g.setAttribute('uv', q.attributes.uv);
    for (const [n, k] of [['iP', 3], ['iC', 4], ['iD', 4]] as [string, number][]) { this.a[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); this.a[n].setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, this.a[n]); }
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: tex } }, transparent: true, depthWrite: false, blending: luce ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 iP; attribute vec4 iC, iD; varying vec2 vU; varying vec4 vC;
      void main(){ vC=iC; float f=iD.z; vec2 b=uv; b.y=1.0-b.y; vU=(vec2(mod(f+0.001,5.0),floor(f/5.0+0.001))+clamp(b,0.01,0.99))/5.0; vU.x=(floor(mod(f+0.001,5.0))+clamp(b.x,0.01,0.99))/5.0; vU.y=1.0-vU.y;
        float s=sin(iD.y),c=cos(iD.y); vec2 p=position.xy; p.y*=abs(iD.w)>9.0?abs(iD.w)-9.0:1.0; p=mat2(c,s,-s,c)*p*iD.x;
        if(iD.w<0.0){ gl_Position=projectionMatrix*viewMatrix*vec4(iP+vec3(p.x,0.0,-p.y),1.0); }
        else { vec4 v=viewMatrix*vec4(iP,1.0); v.xy+=p; v.z+=0.4; gl_Position=projectionMatrix*v; } }`,
      fragmentShader: `uniform sampler2D t; varying vec2 vU; varying vec4 vC; void main(){ vec4 k=texture2D(t,vU); float a=k.a*vC.a; if(a<0.004) discard; gl_FragColor=vec4(vC.rgb*mix(0.75,1.0,(k.r-0.75)*4.0),a);\n#include <colorspace_fragment>\n}`,
    });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = luce ? 6 : 5;
  }
  passo(dt: number, incl: number) {
    const P = this.a.iP.array as Float32Array, C = this.a.iC.array as Float32Array, D = this.a.iD.array as Float32Array;
    let n = 0;
    const v = this.vivi;
    for (let i = 0; i < v.length; i++) {
      const p = v[i];
      if (p.attesa > 0) { p.attesa -= dt; v[n++] = p; continue; }
      if (p.attimo) { if (p.t < 0) continue; p.t = -1; v[n++] = p; continue; }
      p.t += dt;
      if (p.t >= p.vita) continue;
      const f = Math.exp(-p.frena * dt);
      p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      if (p.y < 0.05 && !p.terra && p.g > 0) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
      v[n++] = p;
    }
    v.length = n;
    // chi sta per terra va disegnato per primo
    let k = 0;
    for (const giro of [true, false]) for (const p of v) {
      if (p.terra !== giro || p.attesa > 0 || k >= this.max) continue;
      const t = Math.max(0, p.t / p.vita), cr = 1 - (1 - t) * (1 - t), s = p.da + (p.a - p.da) * cr, a = p.alfa * Math.min(1, p.sale ? p.t / p.sale : 1) * (t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45);
      const rot = p.lungo ? Math.atan2(p.vy * incl - p.vz * Math.sqrt(1 - incl * incl), p.vx) - Math.PI / 2 : p.rot;
      P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z;
      C[k * 4] = p.c1.r + (p.c2.r - p.c1.r) * t; C[k * 4 + 1] = p.c1.g + (p.c2.g - p.c1.g) * t; C[k * 4 + 2] = p.c1.b + (p.c2.b - p.c1.b) * t; C[k * 4 + 3] = a;
      D[k * 4] = s; D[k * 4 + 1] = rot; D[k * 4 + 2] = TEX[p.tex]; D[k * 4 + 3] = (p.terra ? -1 : 1) * (p.alto === 1 ? 1 : 9 + p.alto);
      k++;
    }
    this.g.instanceCount = k;
    for (const x of Object.values(this.a)) { x.clearUpdateRanges(); x.addUpdateRange(0, k * x.itemSize); x.needsUpdate = true; }
  }
}

interface Detrito { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; wx: number; wz: number; s: number; t: number; vita: number; i: number; acqua: boolean; asse: boolean }

export class Effetti {
  gruppo = new THREE.Group();
  private copre: Strato; private luce: Strato;
  private sassi: THREE.InstancedMesh; private assi: THREE.InstancedMesh; private det: Detrito[] = []; private libero = 0;
  trauma = 0; quanti = 1;
  /** quanto è inclinata la vista: serve a girare le scie */
  incl = 0.55;
  r = Math.random;
  constructor() {
    const t = atlante();
    this.copre = new Strato(1100, t, false); this.luce = new Strato(1100, t, true);
    const g = new THREE.DodecahedronGeometry(0.5, 0); g.scale(1, 0.75, 0.85);
    this.sassi = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ flatShading: true }), 220);
    this.sassi.castShadow = true; this.sassi.frustumCulled = false;
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 220; i++) { this.sassi.setMatrixAt(i, z); this.sassi.setColorAt(i, col('#ffffff')); }
    // schegge di legno: lunghe, spezzate in punta
    const l = new THREE.BoxGeometry(1.25, 0.09, 0.24, 3, 1, 1), lp = l.attributes.position; for (let i = 0; i < lp.count; i++) { const px = lp.getX(i); if (Math.abs(px) > 0.6) lp.setX(i, px + (lp.getZ(i) > 0 ? 0.16 : -0.1) * Math.sign(px)); lp.setY(i, lp.getY(i) + Math.abs(px) * 0.05); } l.computeVertexNormals();
    this.assi = new THREE.InstancedMesh(l, new THREE.MeshLambertMaterial({ flatShading: true }), 160); this.assi.castShadow = true; this.assi.frustumCulled = false;
    for (let i = 0; i < 160; i++) { this.assi.setMatrixAt(i, z); this.assi.setColorAt(i, col('#a5683a')); }
    this.gruppo.add(this.copre.mesh, this.luce.mesh, this.sassi, this.assi);
  }
  metti(o: Grano) {
    const s = o.luce ? this.luce : this.copre;
    if (s.vivi.length > 1050 && !o.attimo) return;
    // niente bruciature e crepe che galleggiano sull'acqua
    if (o.terra && !o.attimo && (o.tex === 'bruciato' || o.tex === 'crepa') && Math.abs(o.z) < FIUME) return;
    s.vivi.push({ vx: 0, vy: 0, vz: 0, g: 0, frena: 0, attesa: 0, a: o.da, alfa: 1, rot: 0, vr: 0, terra: false, lungo: false, luce: false, sale: 0, alto: 1, attimo: false, ...o, c1: col(o.col), c2: col(o.col2 ?? o.col), t: 0 });
  }
  tra(a: number, b: number) { return a + (b - a) * this.r(); }
  n(k: number) { return Math.max(1, Math.round(k * this.quanti)); }
  scossa(v: number) { this.trauma = Math.min(1, this.trauma + v); }
  legni(x: number, y: number, z: number, n: number, forza = 5, acqua = false, s = 0.7, colori = ['#a5683a', '#6d4028', '#c08a52', '#8a5130']) { this.pietre(x, y, z, n, colori, forza, s, acqua, true); }
  pietre(x: number, y: number, z: number, n: number, colori: string[], forza = 5, s = 0.4, acqua = false, asse = false) {
    const max = asse ? 160 : 220, dove = asse ? this.assi : this.sassi;
    for (let i = 0; i < this.n(n); i++) {
      const a = this.r() * 6.283, f = forza * this.tra(0.3, 1), k = this.libero++ % max;
      this.det = this.det.filter((d) => d.i !== k || d.asse !== asse);
      this.det.push({ x: x + Math.cos(a) * 0.4, y: y * this.tra(0.3, 1), z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * f, vy: this.tra(0.7, 1.5) * forza, vz: Math.sin(a) * f, rx: a, ry: a * 2, rz: 0, wx: this.tra(-9, 9), wz: this.tra(-9, 9), s: s * this.tra(0.45, 1.3), t: 0, vita: this.tra(1.4, 2.4), i: k, acqua, asse });
      dove.setColorAt(k, col(colori[i % colori.length]));
    }
    dove.instanceColor!.needsUpdate = true;
  }

  // ---------- ricette ----------
  polvere(x: number, z: number, n = 6, s = 0.6, c = '#e9dcc0') {
    for (let i = 0; i < this.n(n); i++) { const a = (i / n) * 6.283 + this.r(), v = this.tra(1, 2.6) * (0.6 + s); this.metti({ x: x + Math.cos(a) * s * 0.4, y: 0.15, z: z + Math.sin(a) * s * 0.4, vx: Math.cos(a) * v, vy: this.tra(0.3, 1.2), vz: Math.sin(a) * v, frena: 4.5, vita: this.tra(0.35, 0.7), da: s * 0.5, a: s * this.tra(1, 1.6), col: c, tex: 'fumo', alfa: 0.85, rot: this.r() * 6, vr: this.tra(-2, 2) }); }
  }
  scintille(x: number, y: number, z: number, n: number, c: string, c2 = c, v = 6, s = 0.5) {
    for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283, f = v * this.tra(0.35, 1); this.metti({ x, y, z, vx: Math.cos(a) * f, vy: this.tra(0.1, 0.9) * v, vz: Math.sin(a) * f, g: 13, frena: 1.5, vita: this.tra(0.25, 0.6), da: s * this.tra(0.6, 1.2), a: 0.1, col: c, col2: c2, tex: 'scia', lungo: true, luce: true }); }
  }
  colpo(x: number, y: number, z: number, c: string, s = 1) {
    this.metti({ x, y, z, vita: 0.16, da: 0.5 * s, a: 1.7 * s, col: '#ffffff', col2: c, tex: 'stella', rot: this.r() * 3, luce: true });
    this.scintille(x, y, z, 4 * s, '#fff3c4', c, 5 * s, 0.42);
  }
  fuoco(x: number, y: number, z: number, r: number, n: number) {
    for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283, d = Math.sqrt(this.r()) * r; this.metti({ x: x + Math.cos(a) * d, y: y + this.tra(0, 0.5), z: z + Math.sin(a) * d, vx: Math.cos(a) * 1.2, vy: this.tra(1.4, 4.5), vz: Math.sin(a) * 1.2, frena: 1.6, vita: this.tra(0.35, 0.85), attesa: this.r() * 0.12, da: this.tra(0.7, 1.5), a: 0.2, col: '#ffd34d', col2: '#ff3a1a', tex: 'fiamma', rot: this.tra(-0.4, 0.4), vr: this.tra(-1.5, 1.5), luce: true }); }
  }
  scoppio(x: number, z: number, r: number, forza = 1) {
    this.metti({ x, y: 0.7, z, vita: 0.22, da: r * 1.2, a: r * 3, col: '#fff6d8', col2: '#ff8a2a', tex: 'alone', luce: true });
    this.metti({ x, y: 0.8, z, vita: 0.2, da: r, a: r * 2.6, col: '#ffffff', col2: '#ffb347', tex: 'stella', rot: this.r(), luce: true });
    this.metti({ x, y: 0.06, z, vita: 0.45, da: r * 0.6, a: r * 2.5, col: '#fff2d0', tex: 'onda', terra: true, alfa: 0.9, rot: this.r() * 6 });
    this.metti({ x, y: 0.045, z, vita: 4, da: r * 1.5, a: r * 1.6, col: '#2a1a22', tex: 'bruciato', terra: true, alfa: 0.75, rot: this.r() * 6 });
    this.fuoco(x, 0.3, z, r * 0.6, 10 * forza); this.scintille(x, 0.6, z, 12 * forza, '#ffe28a', '#ff5a1f', 7 * forza + 2, 0.7);
    for (let i = 0; i < this.n(7 * forza); i++) { const a = this.r() * 6.283, d = this.r() * r * 0.7; this.metti({ x: x + Math.cos(a) * d, y: 0.5, z: z + Math.sin(a) * d, vx: Math.cos(a) * 2, vy: this.tra(1, 3), vz: Math.sin(a) * 2, frena: 2.4, vita: this.tra(0.6, 1.3), attesa: 0.06, da: 0.6, a: r * this.tra(0.6, 1), col: '#6b5563', col2: '#a99aa5', tex: 'fumo', alfa: 0.7, rot: this.r() * 6, vr: this.tra(-1, 1) }); }
  }
  spruzzo(x: number, z: number, n = 10, f = 5) {
    for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283, v = f * this.tra(0.15, 0.5); this.metti({ x, y: 0, z, vx: Math.cos(a) * v, vy: f * this.tra(0.6, 1.2), vz: Math.sin(a) * v, g: 14, vita: this.tra(0.5, 0.9), da: this.tra(0.2, 0.45), a: 0.12, col: '#ffffff', col2: '#8fe0f5', tex: 'goccia', lungo: true, alfa: 0.95 }); }
    this.metti({ x, y: 0.02, z, vita: 0.7, da: 0.5, a: 3.2, col: '#ffffff', tex: 'onda', terra: true, alfa: 0.8 });
  }
  /** acqua che si alza e ricade: polena, tuffi, relitti */
  zampillo(x: number, z: number, s = 1) {
    for (let i = 0; i < 2; i++) this.metti({ x: x + (i - 0.5) * 0.5 * s, y: 0.75 * s, z, vita: 0.42 + i * 0.1, da: 0.8 * s, a: 2.0 * s, alto: 1.25, col: '#ffffff', col2: '#8fe0f5', tex: 'zampillo', alfa: 0.95 });
    this.spruzzo(x, z, 9 * s, 4 + s);
  }
  /** scia dell'arma: una falce che ruota e svanisce */
  fendente(x: number, y: number, z: number, rot: number, s: number, c = '#cfe6ff') { this.metti({ x, y, z, vita: 0.2, da: s * 0.8, a: s * 1.25, col: '#ffffff', col2: c, tex: 'fendente', rot, vr: -5, luce: true }); }
  /** bocca da fuoco: lampo in avanti e fumo che si apre */
  bocca(x: number, y: number, z: number, dx: number, dz: number, s = 1) {
    this.metti({ x: x + dx * 0.3, y, z: z + dz * 0.3, vita: 0.12, da: 0.8 * s, a: 2.2 * s, col: '#ffffff', col2: '#ffb347', tex: 'stella', rot: this.r() * 3, luce: true });
    for (let i = 0; i < this.n(4 * s + 2); i++) { const v = this.tra(1.5, 5) * s; this.metti({ x, y, z, vx: dx * v + this.tra(-0.7, 0.7), vy: this.tra(0.1, 0.9), vz: dz * v + this.tra(-0.7, 0.7), frena: 4, vita: this.tra(0.4, 0.9), da: 0.35 * s, a: this.tra(0.9, 1.5) * s, col: '#fff3e0', col2: '#b9adb8', tex: 'fumo', alfa: 0.75, rot: this.r() * 6, vr: this.tra(-1.5, 1.5) }); }
    for (let i = 0; i < this.n(4 * s); i++) this.metti({ x, y, z, vx: dx * this.tra(4, 9) + this.tra(-2, 2), vy: this.tra(0, 2.5), vz: dz * this.tra(4, 9) + this.tra(-2, 2), g: 9, vita: this.tra(0.15, 0.35), da: 0.45, a: 0.1, col: '#fff0b0', col2: '#ff7a2a', tex: 'scia', lungo: true, luce: true });
  }
  piume(x: number, y: number, z: number, n: number, c: string, f = 3) { for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283; this.metti({ x, y, z, vx: Math.cos(a) * f * this.r(), vy: this.tra(0.3, 1) * f, vz: Math.sin(a) * f * this.r(), g: 3, frena: 2, vita: this.tra(0.6, 1.3), da: this.tra(0.3, 0.55), a: 0.25, col: c, tex: 'piuma', rot: this.r() * 6, vr: this.tra(-5, 5) }); } }
  spore(x: number, y: number, z: number, n: number, c: string) { for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283, v = this.tra(0.6, 2.2); this.metti({ x, y, z, vx: Math.cos(a) * v, vy: this.tra(0.5, 2.4), vz: Math.sin(a) * v, frena: 2.2, vita: this.tra(0.5, 1.2), da: this.tra(0.2, 0.45), a: 0.08, col: '#ffffff', col2: c, tex: 'spora', luce: true }); } }
  monete(x: number, y: number, z: number, n: number, f = 7) { for (let i = 0; i < this.n(n); i++) { const a = this.r() * 6.283, v = f * this.tra(0.1, 0.55); this.metti({ x, y, z, vx: Math.cos(a) * v, vy: f * this.tra(0.7, 1.4), vz: Math.sin(a) * v, g: 15, attesa: this.r() * 0.5, vita: this.tra(1.1, 1.9), da: 0.5, a: 0.42, col: '#ffd35a', col2: '#ffb52e', tex: 'moneta', rot: this.r() * 6, vr: this.tra(-8, 8) }); } }
  anima(x: number, y: number, z: number, c: string, s = 1) {
    this.polvere(x, z, 5, 0.55 * s, '#f5ead6');
    for (let i = 0; i < this.n(5 * s); i++) this.metti({ x: x + this.tra(-0.3, 0.3) * s, y: y * this.r(), z: z + this.tra(-0.3, 0.3) * s, vy: this.tra(1.2, 3), vx: this.tra(-0.6, 0.6), frena: 1, vita: this.tra(0.5, 1), da: 0.45 * s, a: 0.05, col: '#ffffff', col2: c, tex: 'stella', luce: true, vr: 3 });
  }
  gelata(x: number, z: number, r: number) {
    this.metti({ x, y: 0.05, z, vita: 3, da: r * 1.2, a: r * 2.1, col: '#d8f6ff', tex: 'bruciato', terra: true, alfa: 0.75 });
    this.metti({ x, y: 0.07, z, vita: 2.8, da: r, a: r * 1.9, col: '#ffffff', tex: 'crepa', terra: true, alfa: 0.8, rot: this.r() * 6 });
    this.metti({ x, y: 0.9, z, vita: 0.35, da: r, a: r * 2.8, col: '#e6fbff', col2: '#4aa8ff', tex: 'alone', luce: true });
    for (let i = 0; i < this.n(30); i++) { const a = this.r() * 6.283, d = r * Math.sqrt(this.r()); this.metti({ x: x + Math.cos(a) * d, y: this.tra(0.2, 2.8), z: z + Math.sin(a) * d, vx: Math.cos(a) * 1.4, vy: this.tra(-0.6, 0.9), vz: Math.sin(a) * 1.4, frena: 1, vita: this.tra(0.7, 2.2), da: this.tra(0.25, 0.6), a: 0.1, col: '#ffffff', col2: '#7fd4ff', tex: 'fiocco', rot: this.r() * 6, vr: this.tra(-2, 2), luce: i % 2 === 0 }); }
    this.pietre(x, 0.3, z, 12, ['#bff4ff', '#7fdcff', '#ffffff'], 4, 0.3);
  }
  passo(dt: number) {
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    this.copre.passo(dt, this.incl); this.luce.passo(dt, this.incl);
    if (!this.det.length) return;
    const o = new THREE.Object3D();
    this.det = this.det.filter((d) => {
      d.t += dt; d.vy -= 17 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rx += d.wx * dt; d.rz += d.wz * dt;
      const fiume = Math.abs(d.z) < FIUME - 0.2;
      if (d.y < d.s * 0.3 && d.vy < 0) {
        if (fiume && d.acqua) { this.spruzzo(d.x, d.z, 4, 3); d.t = d.vita; }
        else { d.y = d.s * 0.3; d.vy *= -0.38; d.vx *= 0.55; d.vz *= 0.55; d.wx *= 0.5; d.wz *= 0.5; }
      }
      const k = d.t >= d.vita ? 0 : Math.min(1, (d.vita - d.t) * 3);
      o.position.set(d.x, d.y, d.z); o.rotation.set(d.rx, d.ry, d.rz); o.scale.setScalar(d.s * k); o.updateMatrix(); (d.asse ? this.assi : this.sassi).setMatrixAt(d.i, o.matrix);
      return d.t < d.vita;
    });
    this.sassi.instanceMatrix.needsUpdate = this.assi.instanceMatrix.needsUpdate = true;
  }
}
