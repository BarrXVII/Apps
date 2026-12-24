import * as T from 'three';
import { caso, sfumo } from './tex';

interface Scheggia { p: T.Vector3; v: T.Vector3; q: T.Quaternion; a: T.Vector3; s: T.Vector3; vita: number; tot: number; g: number; rimb: number }
interface Fumo { p: T.Vector3; v: T.Vector3; r: number; cr: number; vita: number; tot: number; col: T.Color; op: number; a: number }
const NS = 260, NF = 90;
const fra = (a: number, b: number) => a + (b - a) * caso();

/** Schegge, scintille e fumo: tutto in due sole chiamate di disegno. */
export class Effetti {
  private sch: T.InstancedMesh; private ls: Scheggia[] = []; private fum: T.InstancedMesh; private lf: Fumo[] = []; private vela: T.InstancedBufferAttribute; private luci: T.InstancedMesh; private ll: Scheggia[] = [];
  raggio = new T.PointLight(0xffffff, 0, 9, 1.6); private colpoLuce = 0;
  constructor(sc: T.Scene) {
    const g = new T.TetrahedronGeometry(1, 0); g.scale(0.35, 1, 0.3);
    this.sch = new T.InstancedMesh(g, new T.MeshLambertMaterial({ flatShading: true }), NS); this.luci = new T.InstancedMesh(g, new T.MeshBasicMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }), NS);
    const q = new T.PlaneGeometry(1, 1); q.setAttribute('vela', (this.vela = new T.InstancedBufferAttribute(new Float32Array(NF), 1)));
    const mf = new T.MeshBasicMaterial({ map: sfumo(), transparent: true, depthWrite: false }); mf.onBeforeCompile = (x) => { x.vertexShader = 'attribute float vela; varying float vV;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vV = vela;'); x.fragmentShader = 'varying float vV;\n' + x.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vV;'); };
    this.fum = new T.InstancedMesh(q, mf, NF);
    for (const m of [this.sch, this.fum, this.luci]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color()); sc.add(m); }
    this.fum.renderOrder = 5; sc.add(this.raggio);
  }
  schegge(p: T.Vector3, n: number, col: number, o: { v?: number; dir?: T.Vector3; s?: number; g?: number; vita?: number; luce?: boolean; su?: number; sparsi?: number } = {}) {
    const l = o.luce ? this.ll : this.ls, m = o.luce ? this.luci : this.sch, v = o.v ?? 4, s = o.s ?? 0.05, c = new T.Color(col), k = new T.Color(), sp = o.sparsi ?? 0.12;
    for (let i = 0; i < n; i++) {
      const vel = new T.Vector3(fra(-1, 1), fra(-0.6, 1), fra(-1, 1)).normalize().multiplyScalar(fra(0.25, 1) * v); if (o.dir) vel.addScaledVector(o.dir, v * fra(0.3, 1.2)); vel.y += o.su ?? 0;
      const t = (o.vita ?? 1.6) * fra(0.5, 1.2), idx = l.length < NS ? l.length : (caso() * NS) | 0;
      l[idx] = { p: p.clone().add(new T.Vector3(fra(-sp, sp), fra(-sp, sp), fra(-sp, sp))), v: vel, q: new T.Quaternion().setFromEuler(new T.Euler(fra(0, 6), fra(0, 6), 0)), a: new T.Vector3(fra(-1, 1), fra(-1, 1), fra(-1, 1)).normalize().multiplyScalar(fra(3, 16)), s: new T.Vector3(s * fra(0.4, 1.3), s * fra(0.6, 2.6), s * fra(0.4, 1)), vita: t, tot: t, g: o.g ?? 9.8, rimb: 0.35 };
      m.setColorAt(idx, k.copy(c).multiplyScalar(fra(0.7, 1.25))); m.instanceColor!.needsUpdate = true;
    }
  }
  fumo(p: T.Vector3, n: number, col: number, o: { v?: number; r?: number; vita?: number; dir?: T.Vector3; op?: number; su?: number; sparsi?: number } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.lf.length >= NF) this.lf.shift(); const v = o.v ?? 0.8, t = (o.vita ?? 1.6) * fra(0.7, 1.3), sp = o.sparsi ?? 0.15;
      this.lf.push({ p: p.clone().add(new T.Vector3(fra(-sp, sp), fra(-sp, sp), fra(-sp, sp))), v: new T.Vector3(fra(-v, v), fra(-0.2, 0.6) * v + (o.su ?? 0.2), fra(-v, v)).addScaledVector(o.dir ?? new T.Vector3(), fra(0.6, 1.2)), r: (o.r ?? 0.4) * fra(0.6, 1.2), cr: fra(0.6, 1.2), vita: t, tot: t, col: new T.Color(col).multiplyScalar(fra(0.75, 1.1)), op: o.op ?? 0.7, a: fra(0, 6) });
    }
  }
  lampo(p: T.Vector3, col: number, i: number) { this.raggio.position.copy(p); this.raggio.color.set(col); this.colpoLuce = i; }
  aggiorna(dt: number, cam: T.Camera, gr: number) {
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), nero = new T.Color(0, 0, 0);
    for (const [l, me] of [[this.ls, this.sch], [this.ll, this.luci]] as const) {
      l.forEach((x, i) => {
        if (x.vita > 0) { x.vita -= dt; x.v.y -= x.g * gr * dt; x.p.addScaledVector(x.v, dt); if (x.p.y < 0.02 && x.v.y < 0) { x.p.y = 0.02; x.v.y *= -x.rimb; x.v.x *= 0.6; x.v.z *= 0.6; x.a.multiplyScalar(0.4); } q.setFromAxisAngle(s.copy(x.a).normalize(), x.a.length() * dt); x.q.premultiply(q); }
        const k = x.vita > 0 ? Math.min(1, (x.vita / x.tot) * 3) : 0; m.compose(x.p, x.q, s.copy(x.s).multiplyScalar(k)); me.setMatrixAt(i, m);
      }); me.count = l.length; me.instanceMatrix.needsUpdate = true;
    }
    this.lf = this.lf.filter((x) => (x.vita -= dt) > 0); const c = new T.Color(), giro = new T.Quaternion(), asse = new T.Vector3(0, 0, 1);
    this.lf.forEach((x, i) => { const k = x.vita / x.tot; x.p.addScaledVector(x.v, dt); x.v.multiplyScalar(Math.exp(-1.6 * dt)); giro.setFromAxisAngle(asse, x.a + (1 - k)); q.copy(cam.quaternion).multiply(giro); const r = x.r * (1 + (1 - k) * x.cr * 1.6) * Math.min(1, k * 4); m.compose(x.p, q, s.setScalar(r * 2)); this.fum.setMatrixAt(i, m); this.fum.setColorAt(i, c.copy(x.col).lerp(nero, 0.35 + (1 - k) * 0.3)); this.vela.setX(i, x.op * 0.42 * Math.min(1, k * 1.8) * Math.min(1, (1 - k) * 9)); });
    this.fum.count = this.lf.length; this.fum.instanceMatrix.needsUpdate = true; this.vela.needsUpdate = true; if (this.fum.instanceColor) this.fum.instanceColor.needsUpdate = true;
    this.colpoLuce *= Math.exp(-7 * dt); this.raggio.intensity = this.colpoLuce;
  }
  pulisci() { this.ls = []; this.lf = []; this.ll = []; }
}

/** Ultimo passaggio sull'immagine: lampo giallo, bianco e nero, sbandamento da ubriachi, grana. */
export class Pellicola {
  rt: T.WebGLRenderTarget; sc = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: T.ShaderMaterial;
  u: Record<'sat' | 'lampo' | 'aber' | 'ebbro' | 'tinta' | 'male' | 'tempo' | 'grana' | 'nero' | 'freddo', T.IUniform<number>>;
  constructor() {
    this.rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.NearestFilter });
    this.u = { sat: { value: 1 }, lampo: { value: 0 }, aber: { value: 0 }, ebbro: { value: 0 }, tinta: { value: 0 }, male: { value: 0 }, tempo: { value: 0 }, grana: { value: 1 }, nero: { value: 0 }, freddo: { value: 0 } };
    this.mat = new T.ShaderMaterial({
      uniforms: { ...this.u, img: { value: this.rt.texture } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D img; uniform float sat,lampo,aber,ebbro,tinta,male,tempo,grana,nero,freddo;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 gira(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),o=cos(a); return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o); }
      vec3 film(vec3 x){ x*=1.32; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 c=v-.5, p=v; float e=ebbro;
        p+=vec2(sin(v.y*5.+tempo*1.3),cos(v.x*4.+tempo*1.1))*.011*e; float r2=dot(c,c);
        vec2 ca=c*(.004+.02*aber)*(.3+r2*3.);
        vec3 k=vec3(texture2D(img,p+ca).r,texture2D(img,p).g,texture2D(img,p-ca).b);
        if(e>.02){ vec2 d=vec2(sin(tempo*.9),cos(tempo*.7)*.4)*.022*e; k=mix(k,(texture2D(img,p+d).rgb+texture2D(img,p-d).rgb)*.5,min(.62,e*.8)); }
        k=film(k*vec3(.9,1.05,1.04));
        if(tinta>.01) k=mix(k,clamp(gira(k*1.15,sin(tempo*1.4)*2.2),0.,1.),tinta*.65);
        k=mix(vec3(dot(k,vec3(.34,.5,.16))),k,.8); k=mix(k,k*vec3(.72,.98,1.25),freddo*.5);
        float l=dot(k,vec3(.34,.5,.16)); vec3 bn=vec3(smoothstep(.0,.62,pow(l,.72)))*.66; k=mix(bn,k,sat);
        k*=1.-smoothstep(.16,.62,r2)*.72;
        k=mix(k,vec3(.72,.03,.0)*(.3+l),clamp(male*smoothstep(.05,.42,r2),0.,.6));
        k=pow(k,vec3(1./2.2));
        k+=(h(floor(v*vec2(520.,400.))+fract(tempo)*91.)-.5)*.05*grana;
        k=mix(k,vec3(1.,.93,.62)*(.55+l*1.6),clamp(lampo,0.,1.));
        gl_FragColor=vec4(k*(1.-nero),1.); }`,
    });
    this.sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.mat));
  }
}
