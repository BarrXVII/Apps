/** Particelle con sagome vere: monete, foglie, petali, fiocchi, schegge, fumo, scintille. Una sola chiamata di disegno. */
import * as T from 'three';
export type Forma = 'luce' | 'scintilla' | 'foglia' | 'petalo' | 'fiocco' | 'fumo' | 'moneta' | 'scheggia' | 'nota';
const ORD: Forma[] = ['luce', 'scintilla', 'foglia', 'petalo', 'fiocco', 'fumo', 'moneta', 'scheggia', 'nota'];
function atlante() {
  const t = document.createElement('canvas'); t.width = 512; t.height = 384; const c = t.getContext('2d')!, q = (i: number, f: () => void) => { c.save(); c.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); f(); c.restore(); }; c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round';
  q(0, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffffffbb'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(-62, -62, 124, 124); });
  q(1, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 56); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#ffffffcc'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; for (const [a, l] of [[0, 56], [1.571, 56], [0.785, 30], [2.356, 30]]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, 5, l, 0); c.quadraticCurveTo(0, -5, -l, 0); c.fill(); c.restore(); } });
  q(2, () => { c.beginPath(); c.moveTo(0, -52); c.bezierCurveTo(40, -20, 30, 26, 0, 44); c.bezierCurveTo(-30, 26, -40, -20, 0, -52); c.fill(); c.strokeStyle = '#0005'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 56); for (const y of [-14, 6, 24]) { c.moveTo(0, y); c.lineTo(17, y - 12); c.moveTo(0, y); c.lineTo(-17, y - 12); } c.stroke(); });
  q(3, () => { c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(-50, 8, -32, -50, -7, -44); c.lineTo(0, -32); c.lineTo(7, -44); c.bezierCurveTo(32, -50, 50, 8, 0, 46); c.fill(); });
  q(4, () => { c.lineWidth = 6; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -52); c.moveTo(-14, -44); c.lineTo(0, -30); c.lineTo(14, -44); c.stroke(); c.restore(); } });
  q(5, () => { for (const [x, y, r] of [[0, 0, 40], [-20, 12, 28], [22, 10, 30], [6, -22, 28], [-16, -14, 26]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ffffff88'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(-62, -62, 124, 124); } });
  q(6, () => { c.beginPath(); c.arc(0, 0, 50, 0, 6.3); c.fill(); c.strokeStyle = '#0006'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 38, 0, 6.3); c.stroke(); c.fillStyle = '#0006'; c.beginPath(); c.moveTo(-22, 16); c.lineTo(-4, -18); c.lineTo(5, -4); c.lineTo(11, -12); c.lineTo(25, 16); c.fill(); });
  q(7, () => { c.beginPath(); c.moveTo(-30, 30); c.lineTo(-42, -8); c.lineTo(-6, -44); c.lineTo(36, -22); c.lineTo(28, 26); c.lineTo(0, 42); c.fill(); c.fillStyle = '#0004'; c.beginPath(); c.moveTo(-30, 30); c.lineTo(0, 0); c.lineTo(28, 26); c.lineTo(0, 42); c.fill(); });
  q(8, () => { c.fillRect(-58, -30, 116, 60); c.fillStyle = '#0005'; c.fillRect(-52, -24, 104, 4); c.fillRect(-52, 20, 104, 4); c.beginPath(); c.arc(20, 0, 17, 0, 6.3); c.fill(); c.fillStyle = '#0007'; c.font = '800 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', -26, 1); });
  const x = new T.CanvasTexture(t); x.flipY = false; x.premultiplyAlpha = true; return x;
}
interface Part { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; vita: number; d0: number; d1: number; g: number; att: number; rot: number; vr: number; f: number; r: number; v: number; b: number; a: number; add: number; suolo: boolean; onda: number; da?: T.Vector3; a2?: T.Vector3; alto: number }
export interface Getto { forma: Forma; n: number; p: T.Vector3; col: string[]; vel?: number; su?: number; sparge?: number; vita?: number; dim?: number; fine?: number; g?: number; att?: number; add?: number; alfa?: number; suolo?: boolean; onda?: number; ritardo?: number; anello?: number; verso?: T.Vector3 }
const MAX = 2600, K = new T.Color();
export class Particelle {
  punti: T.Points; quanto = 1; private p: Part[] = []; private pos = new Float32Array(MAX * 3); private col = new Float32Array(MAX * 4); private ext = new Float32Array(MAX * 4); private u = { m: { value: atlante() }, s: { value: 1 } };
  constructor() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('col', new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('ext', new T.BufferAttribute(this.ext, 4).setUsage(T.DynamicDrawUsage)); g.boundingSphere = new T.Sphere(new T.Vector3(), 999);
    this.punti = new T.Points(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 col,ext;varying vec4 c;varying vec3 e;uniform float s;void main(){c=col;e=ext.yzw;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=ext.x*s/gl_Position.w;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;varying vec3 e;void main(){vec2 p=gl_PointCoord-.5;float k=cos(e.x),n=sin(e.x);p=vec2(k*p.x-n*p.y,n*p.x+k*p.y);if(max(abs(p.x),abs(p.y))>.5)discard;vec2 q=(p+.5+vec2(mod(e.y,4.),floor(e.y/4.)))/vec2(4.,3.);vec4 t=texture2D(m,q);t.rgb/=max(t.a,.004);float a=t.a*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb*t.rgb*a,a*(1.-e.z));}' }));
    this.punti.frustumCulled = false; this.punti.renderOrder = 20;
  }
  scala(altezzaPx: number, fov: number) { this.u.s.value = altezzaPx / (2 * Math.tan(fov * Math.PI / 360)); }
  spara(o: Getto) {
    const n = Math.max(1, Math.round(o.n * this.quanto)); for (let i = 0; i < n && this.p.length < MAX; i++) {
      const a = Math.random() * 6.283, v = (o.vel ?? 2) * (0.35 + Math.random() * 0.8), s = o.sparge ?? 0.1, sa = o.anello ?? 0; K.set(o.col[Math.floor(Math.random() * o.col.length)]);
      const rs = Math.sqrt(Math.random()) * s, an = Math.random() * 6.283, px = o.p.x + Math.cos(an) * rs + Math.cos(a) * sa, pz = o.p.z + Math.sin(an) * rs + Math.sin(a) * sa;
      this.p.push({ x: px, y: o.p.y + Math.random() * s * 0.4, z: pz, vx: Math.cos(a) * v + (o.verso?.x ?? 0), vy: (o.su ?? 2) * (0.5 + Math.random() * 0.7) + (o.verso?.y ?? 0), vz: Math.sin(a) * v + (o.verso?.z ?? 0), t: -(o.ritardo ?? 0) * Math.random(), vita: (o.vita ?? 1) * (0.7 + Math.random() * 0.6), d0: (o.dim ?? 0.25) * (0.7 + Math.random() * 0.6), d1: o.fine ?? 0.3, g: o.g ?? 6, att: o.att ?? 0.8, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 8, f: ORD.indexOf(o.forma), r: K.r, v: K.g, b: K.b, a: o.alfa ?? 1, add: o.add ?? 0, suolo: o.suolo ?? true, onda: o.onda ?? 0, alto: 0 });
    }
  }
  /** monete (o altro) che volano ad arco da un punto all'altro */
  fiume(da: T.Vector3, a: T.Vector3, n: number, forma: Forma, col: string[], durata = 0.9, dim = 0.34) { n = Math.max(3, Math.round(n * this.quanto)); for (let i = 0; i < n && this.p.length < MAX; i++) { K.set(col[i % col.length]); const d = da.clone(), q = a.clone(); d.x += (Math.random() - 0.5) * 0.5; d.z += (Math.random() - 0.5) * 0.5; q.x += (Math.random() - 0.5) * 0.35; q.z += (Math.random() - 0.5) * 0.35; this.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: -i / n * durata * 0.8, vita: durata, d0: dim * (0.8 + Math.random() * 0.4), d1: 0.9, g: 0, att: 0, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, f: ORD.indexOf(forma), r: K.r, v: K.g, b: K.b, a: 1, add: 0, suolo: false, onda: 0, da: d, a2: q, alto: 1.2 + Math.random() * 1.1 + d.distanceTo(q) * 0.16 }); } }
  passo(dt: number) {
    let k = 0; for (let i = 0; i < this.p.length; i++) {
      const q = this.p[i]; q.t += dt; if (q.t >= q.vita) continue; this.p[k++] = q; if (q.t < 0) continue; const u = q.t / q.vita;
      if (q.da && q.a2) { const e = u * u * (3 - 2 * u); q.x = q.da.x + (q.a2.x - q.da.x) * e; q.z = q.da.z + (q.a2.z - q.da.z) * e; q.y = q.da.y + (q.a2.y - q.da.y) * e + Math.sin(u * Math.PI) * q.alto; }
      else { const f = Math.exp(-q.att * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * Math.exp(-q.att * 0.4 * dt) - q.g * dt; q.x += (q.vx + Math.sin(q.t * 3 + q.rot) * q.onda) * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.suolo && q.y < 0.05) { q.y = 0.05; if (q.vy < 0) q.vy *= -0.35; q.vx *= 0.7; q.vz *= 0.7; q.vr *= 0.6; } } q.rot += q.vr * dt;
    } this.p.length = k; let n = 0;
    for (const q of this.p) { if (q.t < 0) continue; const u = q.t / q.vita, i = n * 4; this.pos.set([q.x, q.y, q.z], n * 3); const al = q.a * Math.min(1, u * 9) * (1 - u * u * u); this.col[i] = q.r; this.col[i + 1] = q.v; this.col[i + 2] = q.b; this.col[i + 3] = al; this.ext[i] = q.d0 * (1 + (q.d1 - 1) * u); this.ext[i + 1] = q.rot; this.ext[i + 2] = q.f; this.ext[i + 3] = q.add; n++; }
    const g = this.punti.geometry; g.setDrawRange(0, n); for (const a of ['position', 'col', 'ext']) (g.attributes[a] as T.BufferAttribute).needsUpdate = true;
  }
  get vive() { return this.p.length; }
}
/** crepe spezzate che si aprono sul tabellone e poi si richiudono */
export function crepa(col: string, r: number): { o: T.Mesh; passo: (t: number) => boolean } {
  const v: number[] = [], rag: number[] = [], ramo = (x: number, z: number, a: number, l: number, w: number, d: number) => { let px = x, pz = z; for (let i = 0; i < 5; i++) { a += (Math.random() - 0.5) * 1; const nx = px + Math.cos(a) * l / 5, nz = pz + Math.sin(a) * l / 5, w0 = w * (1 - i / 5), w1 = w * (1 - (i + 1) / 5), ox = -Math.sin(a), oz = Math.cos(a), A = [px + ox * w0, 0, pz + oz * w0], B = [px - ox * w0, 0, pz - oz * w0], C = [nx + ox * w1, 0, nz + oz * w1], D = [nx - ox * w1, 0, nz - oz * w1]; v.push(...A, ...C, ...B, ...B, ...C, ...D); const q = [A, C, B, B, C, D].map((p) => Math.hypot(p[0], p[2]) / r); rag.push(...q); px = nx; pz = nz; if (d && Math.random() < 0.55) ramo(px, pz, a + (Math.random() < 0.5 ? 0.8 : -0.8), l * 0.45, w1 * 0.7, d - 1); } };
  const n = 9; for (let i = 0; i < n; i++) ramo(0, 0, i / n * 6.283 + Math.random() * 0.4, r * (0.6 + Math.random() * 0.45), 0.075, 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('rag', new T.Float32BufferAttribute(rag, 1)); const u = { t: { value: 0 }, c: { value: new T.Color(col) } };
  const o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'attribute float rag;varying float r;void main(){r=rag;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform vec3 c;varying float r;void main(){float f=step(r,t*4.);if(f<.5)discard;float a=1.-smoothstep(.55,1.,t);vec3 k=mix(c*2.2,vec3(.13,.06,.05),smoothstep(0.,.45,t+r*.2));gl_FragColor=vec4(k,a);}' })); o.renderOrder = 6;
  return { o, passo: (t) => { u.t.value = t; return t < 1; } };
}
