import * as T from 'three';
import { caso } from './tex';
import { sasso, sfaccetta, facce } from './poli';

interface Scheggia { p: T.Vector3; v: T.Vector3; q: T.Quaternion; a: T.Vector3; s: T.Vector3; vita: number; tot: number; g: number; rimb: number }
interface Fumo { p: T.Vector3; v: T.Vector3; r: number; cr: number; vita: number; tot: number; col: T.Color; op: number; a: number }
const NS = 260, NF = 90;
const fra = (a: number, b: number) => a + (b - a) * caso();

/** Schegge, scintille e fumo: tutto in due sole chiamate di disegno. */
export class Effetti {
  private scie: { m: T.Mesh; t: number }[] = []; private nScia = 0; private sc0!: T.Scene;
  /** Scia di un proiettile: sottile e brevissima. */
  scia(a: T.Vector3, b: T.Vector3) { let x = this.scie[this.nScia++ % 10]; if (!x) { x = { m: new T.Mesh(new T.CylinderGeometry(0.004, 0.0015, 1, 4, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, blending: T.AdditiveBlending, depthWrite: false })), t: 0 }; this.scie.push(x); this.sc0.add(x.m); } x.t = 0.07; x.m.visible = true; x.m.position.copy(b); x.m.lookAt(a); x.m.scale.set(1, 1, a.distanceTo(b)); }
  private passaScie(dt: number) { for (const x of this.scie) if (x.m.visible) { x.t -= dt; (x.m.material as T.MeshBasicMaterial).opacity = Math.max(0, x.t / 0.07) * 0.7; if (x.t <= 0) x.m.visible = false; } }
  private sch: T.InstancedMesh; private ls: Scheggia[] = []; private fum: T.InstancedMesh; private lf: Fumo[] = []; private vela: T.InstancedBufferAttribute; private luci: T.InstancedMesh; private ll: Scheggia[] = [];
  raggio = new T.PointLight(0xffffff, 0, 9, 1.6); private colpoLuce = 0;
  constructor(sc: T.Scene) {
    this.sc0 = sc;
    const g = sfaccetta(new T.TetrahedronGeometry(1, 0), 0.15); g.scale(0.35, 1, 0.3);
    this.sch = new T.InstancedMesh(g, facce(new T.MeshLambertMaterial({ flatShading: true })), NS); this.luci = new T.InstancedMesh(g, new T.MeshBasicMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }), NS);
    const q = sasso(0.42, 0.34, 1, 0.12, 0.06); q.setAttribute('vela', (this.vela = new T.InstancedBufferAttribute(new Float32Array(NF), 1)));
    const mf = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, flatShading: true, emissive: 0x2a2622 }); mf.onBeforeCompile = (x) => { x.vertexShader = 'attribute float vela; varying float vV;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vV = vela;'); x.fragmentShader = 'varying float vV;\n' + x.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vV * smoothstep(.12, .9, length(vViewPosition));'); };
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
  lampo(p: T.Vector3, col: number, i: number) { this.raggio.position.copy(p); this.raggio.color.set(col); this.colpoLuce = i * 0.45; }
  aggiorna(dt: number, _cam: T.Camera, gr: number) {
    this.passaScie(dt);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), nero = new T.Color(0, 0, 0);
    for (const [l, me] of [[this.ls, this.sch], [this.ll, this.luci]] as const) {
      l.forEach((x, i) => {
        if (x.vita > 0) { x.vita -= dt; x.v.y -= x.g * gr * dt; x.p.addScaledVector(x.v, dt); if (x.p.y < 0.02 && x.v.y < 0) { x.p.y = 0.02; x.v.y *= -x.rimb; x.v.x *= 0.6; x.v.z *= 0.6; x.a.multiplyScalar(0.4); } q.setFromAxisAngle(s.copy(x.a).normalize(), x.a.length() * dt); x.q.premultiply(q); }
        const k = x.vita > 0 ? Math.min(1, (x.vita / x.tot) * 3) : 0; m.compose(x.p, x.q, s.copy(x.s).multiplyScalar(k)); me.setMatrixAt(i, m);
      }); me.count = l.length; me.instanceMatrix.needsUpdate = true;
    }
    this.lf = this.lf.filter((x) => (x.vita -= dt) > 0); const c = new T.Color(), giro = new T.Quaternion(), asse = new T.Vector3();
    this.lf.forEach((x, i) => { const k = x.vita / x.tot; x.p.addScaledVector(x.v, dt); x.v.multiplyScalar(Math.exp(-1.6 * dt)); giro.setFromAxisAngle(asse.set(Math.sin(x.a), 1, Math.cos(x.a)).normalize(), x.a * 3 + (1 - k) * 1.6); q.copy(giro); const r = x.r * (1 + (1 - k) * x.cr * 1.6) * Math.min(1, k * 2.2); m.compose(x.p, q, s.setScalar(r * 2)); this.fum.setMatrixAt(i, m); this.fum.setColorAt(i, c.copy(x.col).lerp(nero, 0.05 + (1 - k) * 0.2)); this.vela.setX(i, x.op * 0.6 * Math.min(1, k * 1.8) * Math.min(1, (1 - k) * 9)); });
    this.fum.count = this.lf.length; this.fum.instanceMatrix.needsUpdate = true; this.vela.needsUpdate = true; if (this.fum.instanceColor) this.fum.instanceColor.needsUpdate = true;
    this.colpoLuce *= Math.exp(-7 * dt); this.raggio.intensity = this.colpoLuce;
  }
  pulisci() { this.ls = []; this.lf = []; this.ll = []; }
}

/** Ultimo passaggio sull'immagine: bagliore delle luci, lampo giallo, bianco e nero, sbandamento da ubriachi. */
export class Pellicola {
  rt: T.WebGLRenderTarget; sc = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: T.ShaderMaterial;
  u: Record<'sat' | 'lampo' | 'aber' | 'ebbro' | 'tinta' | 'male' | 'tempo' | 'grana' | 'nero' | 'freddo', T.IUniform<number>>;
  private lv = [0, 1].map(() => [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })));
  private sfoca = new T.ShaderMaterial({ uniforms: { img: { value: null as T.Texture | null }, d: { value: new T.Vector2() }, soglia: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D img; uniform vec2 d; uniform float soglia; vec3 t(float i){ vec3 k=min(texture2D(img,v+d*i).rgb,vec3(6.)); return k*mix(1.,smoothstep(.85,1.7,max(k.r,max(k.g,k.b))),soglia); } void main(){ gl_FragColor=vec4(t(0.)*.227+(t(1.385)+t(-1.385))*.316+(t(3.231)+t(-3.231))*.0703,1.); }' });
  // ---------- ombra negli angoli ----------
  /** Occlusione ambientale: a metà risoluzione, dalla sola profondità. Si calcola prima di disegnare le mani. */
  ao = true; private px = { value: new T.Vector2(1, 1) }; private liscio = { value: 0 }; private omK = { value: 0 }; private conMani = { value: 1 }; private om = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType, format: T.RGFormat }));
  private ombra = new T.ShaderMaterial({ uniforms: { pr: { value: null as T.Texture | null }, px: { value: new T.Vector2() }, P: { value: new T.Vector4() }, raggio: { value: 0.55 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform highp sampler2D pr; uniform vec2 px; uniform vec4 P; uniform float raggio;
      float lin(vec2 u){ float d=texture2D(pr,u).r; return P.z*P.w/(P.w-d*(P.w-P.z)); }
      vec3 pos(vec2 u){ float z=lin(u); return vec3((u*2.-1.)*z/P.xy,-z); }
      void main(){ vec3 c=pos(v); float z=-c.z; if(z>26.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec3 l=pos(v-vec2(px.x,0.)),r=pos(v+vec2(px.x,0.)),b=pos(v-vec2(0.,px.y)),t=pos(v+vec2(0.,px.y));
        vec3 dx=abs(r.z-c.z)<abs(l.z-c.z)?r-c:c-l, dy=abs(t.z-c.z)<abs(b.z-c.z)?t-c:c-b; vec3 n=normalize(cross(dx,dy));
        float g=fract(52.9829189*fract(dot(floor(v/px),vec2(.06711056,.00583715))))*6.2831853, s=0., rs=min(.16,raggio*P.y*.5/z); vec2 a=vec2(px.x/px.y,1.);
        for(int i=0;i<10;i++){ float f=(float(i)+.6)/10., w=g+f*15.08; vec3 q=pos(v+vec2(cos(w),sin(w))*a*rs*f)-c; float d2=dot(q,q); s+=max(0.,dot(q,n)-.012-.003*z)*max(0.,1.-d2/(raggio*raggio))/(d2+.012); }
        float o=clamp(1.-s*.085*2.1,0.,1.); gl_FragColor=vec4(mix(o,1.,smoothstep(14.,26.,z)),z,0.,1.); }` });
  private liscia = new T.ShaderMaterial({ uniforms: { img: { value: null as T.Texture | null }, d: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D img; uniform vec2 d; void main(){ vec2 c=texture2D(img,v).rg; float s=c.r*.3,w=.3; for(int i=1;i<=3;i++) for(int k=-1;k<=1;k+=2){ vec2 q=texture2D(img,v+d*float(i*k)).rg; float p=(.27-.06*float(i))*exp(-abs(q.g-c.g)*9./(1.+c.g*.25)); s+=q.r*p; w+=p; } gl_FragColor=vec4(s/w,c.g,0.,1.); }' });
  /** Da chiamare dopo la scena e prima delle mani. `mani`: se poi verranno disegnate sopra. */
  occlude(ren: T.WebGLRenderer, cam: T.PerspectiveCamera, mani: boolean) {
    this.omK.value = this.ao ? 0.85 : 0; this.conMani.value = mani ? 1 : 0; if (!this.ao) return; const e = cam.projectionMatrix.elements, [a, b] = this.om, u = this.ombra.uniforms;
    u.pr.value = this.rt.depthTexture; u.px.value.set(1 / a.width, 1 / a.height); u.P.value.set(e[0], e[5], cam.near, cam.far); const giro = (m: T.ShaderMaterial, t: T.WebGLRenderTarget) => { this.quad.material = m; ren.setRenderTarget(t); ren.render(this.sc, this.cam); };
    giro(this.ombra, a); const l = this.liscia.uniforms; l.img.value = a.texture; l.d.value.set(1 / a.width, 0); giro(this.liscia, b); l.img.value = b.texture; l.d.value.set(0, 1 / a.height); giro(this.liscia, a); ren.setRenderTarget(this.rt);
  }
  constructor() {
    this.rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: 4, depthTexture: new T.DepthTexture(8, 8, T.UnsignedIntType) });
    this.u = { sat: { value: 1 }, lampo: { value: 0 }, aber: { value: 0 }, ebbro: { value: 0 }, tinta: { value: 0 }, male: { value: 0 }, tempo: { value: 0 }, grana: { value: 1 }, nero: { value: 0 }, freddo: { value: 0 } };
    this.mat = new T.ShaderMaterial({
      uniforms: { ...this.u, img: { value: this.rt.texture }, b1: { value: this.lv[0][0].texture }, b2: { value: this.lv[1][0].texture }, om: { value: this.om[0].texture }, pr: { value: this.rt.depthTexture }, omK: this.omK, conMani: this.conMani, px: this.px, liscio: this.liscio }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D img,b1,b2,om,pr; uniform vec2 px; uniform float liscio,omK,conMani,sat,lampo,aber,ebbro,tinta,male,tempo,grana,nero,freddo;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 gira(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),o=cos(a); return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o); }
      vec3 film(vec3 x){ x*=1.32; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 c=v-.5, p=v; float e=ebbro;
        p+=vec2(sin(v.y*5.+tempo*1.3),cos(v.x*4.+tempo*1.1))*.011*e; float r2=dot(c,c);
        vec2 ca=c*(.0012+.02*aber)*(.3+r2*3.);
        vec3 k=vec3(texture2D(img,p+ca).r,texture2D(img,p).g,texture2D(img,p-ca).b);
        { vec2 t=px; vec3 a=min(texture2D(img,p+vec2(t.x,0.)).rgb,3.),b=min(texture2D(img,p-vec2(t.x,0.)).rgb,3.),d=min(texture2D(img,p+vec2(0.,t.y)).rgb,3.),f=min(texture2D(img,p-vec2(0.,t.y)).rgb,3.); const vec3 L=vec3(.3,.59,.11);
          float lc=dot(min(k,3.),L),la=dot(a,L),lb=dot(b,L),ld=dot(d,L),lf=dot(f,L),mx=max(lc,max(max(la,lb),max(ld,lf))),mi=min(lc,min(min(la,lb),min(ld,lf))),co=(mx-mi)/(mx+.06);
          if(liscio>.5&&co>.22){ vec2 g=vec2(lf-ld,la-lb); g/=max(abs(g.x),abs(g.y))+1e-4; k=mix(k,(texture2D(img,p+g*t*.5).rgb+texture2D(img,p-g*t*.5).rgb)*.5,.75); }
          else { vec3 m=(a+b+d+f)*.25; k=max(vec3(0.),k+(min(k,3.)-m)*.32*(1.-smoothstep(.1,.6,co))); } }
        if(e>.02){ vec2 d=vec2(sin(tempo*.9),cos(tempo*.7)*.4)*.022*e; k=mix(k,(texture2D(img,p+d).rgb+texture2D(img,p-d).rgb)*.5,min(.62,e*.8)); }
        if(omK>0.&&(conMani<.5||texture2D(pr,p).r>.9999)){ float o=mix(1.,texture2D(om,p).r,omK); o=mix(o,1.,smoothstep(.55,1.5,max(k.r,max(k.g,k.b)))); k*=mix(vec3(o),vec3(1.),vec3(.12,.04,.0)*(1.-o)); }
        k+=(texture2D(b1,p).rgb*.5+texture2D(b2,p).rgb*.5)*(.3+.7*sat);
        k=film(k*vec3(1.,1.,1.02));
        if(tinta>.01) k=mix(k,clamp(gira(k*1.15,sin(tempo*1.4)*2.2),0.,1.),tinta*.65);
        k=clamp(mix(vec3(dot(k,vec3(.34,.5,.16))),k,1.08),0.,1.); k=mix(k,k*vec3(.72,.98,1.25),freddo*.5);
        float l=dot(k,vec3(.34,.5,.16)); vec3 bn=vec3(smoothstep(.0,.62,pow(l,.72)))*.66; float ro=smoothstep(3.2,6.,k.r/(max(k.g,k.b)+.012))*smoothstep(.05,.14,k.r); bn=mix(bn,vec3(max(k.r,.12)*1.05,.0,.0),ro); k=mix(bn,k,sat);
        k*=1.-smoothstep(.16,.62,r2)*.4;
        k=mix(k,vec3(.72,.03,.0)*(.3+l),clamp(male*smoothstep(.05,.42,r2),0.,.6));
        k=pow(k,vec3(1./2.2));
        k+=(h(floor(v*vec2(520.,400.))+fract(tempo)*91.)-.5)*.014*grana;
        k=mix(k,vec3(1.,.93,.62)*(.55+l*1.6),clamp(lampo,0.,1.));
        gl_FragColor=vec4(k*(1.-nero),1.); }`,
    });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.sc.add(this.quad);
  }
  private quad: T.Mesh;
  misura(w: number, h: number) { this.rt.setSize(w, h); this.px.value.set(1 / w, 1 / h); this.liscio.value = this.rt.samples ? 0 : 1; this.om.forEach((t) => t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1))); this.lv.forEach((l, i) => l.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))))); }
  /** Prende solo quello che brilla, lo sfuma su due misure e manda tutto allo schermo. */
  fine(ren: T.WebGLRenderer) {
    const giro = (a: T.Texture, b: T.WebGLRenderTarget, dx: number, dy: number, soglia: number) => { const u = this.sfoca.uniforms; u.img.value = a; u.d.value.set(dx / b.width, dy / b.height); u.soglia.value = soglia; ren.setRenderTarget(b); ren.render(this.sc, this.cam); };
    this.quad.material = this.sfoca; const [[a, a2], [b, b2]] = this.lv; giro(this.rt.texture, a2, 1, 0, 1); giro(a2.texture, a, 0, 1, 0); giro(a.texture, b2, 1.6, 0, 0); giro(b2.texture, b, 0, 1.6, 0);
    this.quad.material = this.mat; ren.setRenderTarget(null); ren.clear(); ren.render(this.sc, this.cam);
  }
}
