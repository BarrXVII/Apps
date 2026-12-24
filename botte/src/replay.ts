/** Moviola: il colpo più bello, ripreso da fuori mentre succede e rivisto a fine notte. */
import * as T from 'three';
import { R, mondo, strato, CASA, IO } from './fisica';
import { Corpo } from './rig';
import { vestitoFisso } from './gente';
import type { Texture } from './tex';

const COL = 4, RIG = 5, N = COL * RIG, W = 448, H = 252, OGNI = 0.058;
export class Moviola {
  private rt = new T.WebGLRenderTarget(COL * W, RIG * H, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  private cam = new T.PerspectiveCamera(52, W / H, 0.05, 40); private fatti = 0; private t = 0; private gira = false; private io: Corpo | null = null; private centro = new T.Vector3(); private seguito: (() => T.Vector3) | null = null;
  punti = 0; titolo = ''; sc = new T.Scene(); private u = { img: { value: this.rt.texture }, f: { value: 0 }, n: { value: 1 }, k: { value: 1 } };
  constructor() {
    this.sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D img; uniform float f,n,k; vec3 q(float i){ i=min(i,n-1.); vec2 c=vec2(mod(i,${COL}.),floor(i/${COL}.)); vec2 p=clamp(vec2(v.x,.5+(v.y-.5)/k),.003,.997); return texture2D(img,(c+p)/vec2(${COL}.,${RIG}.)).rgb; } void main(){ float i=floor(f); if(abs(v.y-.5)>.5*k){ gl_FragColor=vec4(.012,.004,.002,1.); return; } gl_FragColor=vec4(mix(q(i),q(i+1.),smoothstep(.25,.75,f-i)),1.); }` })));
  }
  azzera() { this.punti = 0; this.fatti = 0; this.gira = false; this.io = null; }
  get pronta() { return this.fatti >= 8; }
  get frame() { return this.fatti; }
  /** Parte solo se il colpo vale più di quello già in memoria. */
  riprendi(punti: number, titolo: string, io: T.Vector3, yaw: number, dir: T.Vector3, segui: () => T.Vector3, scena: T.Scene, tex: Texture) {
    if (punti <= this.punti || (this.gira && punti < this.punti * 1.3)) return; this.punti = punti; this.titolo = titolo; this.fatti = 0; this.t = OGNI; this.gira = true; this.seguito = segui;
    if (!this.io || this.io.radice.parent !== scena) { this.io = new Corpo('gente', tex, 75, 0, vestitoFisso('tu', 'cliente')); this.io.radice.visible = false; scena.add(this.io.radice); }
    const c = this.io; c.radice.position.copy(io).setY(0); c.radice.rotation.y = yaw + Math.PI; c.verso({ petto: [0.35, 0.8, 0], testa: [-0.25, -0.6, 0], brR: [-1.45, 0, 0.25], avR: [-0.08, 0, 0], brL: [-0.6, 0, 0.35], avL: [-1.7, 0, 0], coL: [-0.65, 0, 0.05], stL: [0.6, 0, 0], coR: [0.5, 0, 0], stR: [0.25, 0, 0], giu: 0.08 }, 1, 60); c.anima(0);
    // di lato, dalla parte dove c'è più spazio
    const m = io.clone().addScaledVector(dir, 1.1).setY(1.25), lato = new T.Vector3(-dir.z, 0, dir.x); let b = -1; for (const s of [1, -1]) for (const [d, a] of [[0, 0.5], [-0.5, 0.35], [0.6, 0.6]]) { const v = lato.clone().multiplyScalar(s).addScaledVector(dir, d).setY(a * 0.6).normalize(), h = mondo.castRay(new R.Ray(m, v), 3.6, true, undefined, strato(IO, CASA)), l = Math.min(3.6, h ? h.timeOfImpact - 0.25 : 3.6); if (l > b + 0.3) { b = l; this.cam.position.copy(m).addScaledVector(v, Math.max(0.6, l)); } }
    this.centro.copy(m);
  }
  scatta(dt: number, ren: T.WebGLRenderer, scena: T.Scene) {
    if (!this.gira) return; this.t += dt; if (this.t < OGNI) return; this.t %= OGNI; const i = this.fatti++, x = (i % COL) * W, y = Math.floor(i / COL) * H, c = this.io!;
    const p = this.seguito!(); if (Number.isFinite(p.x)) this.centro.lerp(p.clone().lerp(c.radice.position.clone().setY(1.2), 0.35), 0.3); this.cam.lookAt(this.centro); this.cam.updateMatrixWorld(); c.radice.visible = true;
    this.rt.viewport.set(x, y, W, H); this.rt.scissor.set(x, y, W, H); this.rt.scissorTest = true; ren.setRenderTarget(this.rt); ren.clear(); ren.render(scena, this.cam); c.radice.visible = false; if (this.fatti >= N) this.gira = false;
  }
  mostra(u: number, aspetto: number) { this.u.k.value = aspetto / (W / H); this.u.n.value = this.fatti; this.u.f.value = Math.max(0, Math.min(1, u)) * (this.fatti - 1); }
}
