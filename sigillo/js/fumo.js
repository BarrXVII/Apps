// Tutte le particelle in un solo disegno: fumo (copre) e luce (si somma), scelti dal valore "som".
import * as THREE from 'three';
const N = 2600, V = (x, y, z) => new THREE.Vector3(x, y, z), R = () => Math.random() - 0.5;
export class Fumo {
  constructor(scene) {
    this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.d = new Float32Array(N * 3); this.st = Array.from({ length: N }, () => ({ vita: 0 })); this.i = 0;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aD', new THREE.BufferAttribute(this.d, 3));
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 600 } },
      vertexShader: `attribute vec4 aC;attribute vec3 aD;varying vec4 vC;varying vec2 vS;uniform float uH;
      void main(){vC=aC;vS=aD.yz;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(aD.x*uH/max(.2,-v.z),900.);if(aC.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec4 vC;varying vec2 vS;
      float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.;float a;
      if(vS.x>.5)a=pow(max(0.,1.-r),2.2)+smoothstep(.35,.1,r);
      else{float b=n(u*5.+vS.y*40.)*.6+n(u*11.+vS.y*20.)*.4;a=smoothstep(1.,.15,r+(b-.5)*.9);}
      a*=vC.a;if(a<.004)discard;float l=vS.x>.5?1.:.82+.36*(.5-u.y);gl_FragColor=vec4(vC.rgb*a*l,vS.x>.5?0.:a);}`,
    });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o);
  }
  /** som: 1 luce, 0 fumo. s0→s1 dimensione, g gravità, k attrito */
  nasci(x, y, z, v, c, vita, s0, s1, som, a = 1, g = 0, k = 1) {
    const i = this.i = (this.i + 1) % N, s = this.st[i];
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.d[i * 3 + 1] = som; this.d[i * 3 + 2] = Math.random();
    this.c[i * 4] = c[0]; this.c[i * 4 + 1] = c[1]; this.c[i * 4 + 2] = c[2];
    s.v = v; s.vita = s.tot = vita; s.s0 = s0; s.s1 = s1; s.a = a; s.g = g; s.k = k;
  }
  polvere(o, n, r, c, a = 0.8) { for (let i = 0; i < n; i++) this.nasci(o.x + R() * r * 2, o.y + R() * r * 1.4, o.z + R() * r * 2, V(R() * 2.4, Math.random() * 1.6, R() * 2.4), c, 1.4 + Math.random() * 1.6, 0.7 + r * 0.3, 2.2 + r * 0.8, 0, a * 0.55, -0.25, 1.4); }
  foglie(o, n, r) { for (let i = 0; i < n; i++) this.nasci(o.x + R() * r * 2, o.y + R() * r, o.z + R() * r * 2, V(R() * 5, Math.random() * 3, R() * 5), [0.2 + Math.random() * 0.2, 0.5, 0.08], 1.2 + Math.random(), 0.16, 0.1, 0, 1, 4, 1.8); }
  scintille(o, n, f, c, s = 0.16) { for (let i = 0; i < n; i++) this.nasci(o.x, o.y, o.z, V(R(), R(), R()).normalize().multiplyScalar(f * (0.3 + Math.random())), c, 0.4 + Math.random() * 0.8, s, 0.02, 1, 1, 3, 2); }
  passo(dt) {
    for (let i = 0; i < N; i++) {
      const s = this.st[i]; if (s.vita <= 0) { this.c[i * 4 + 3] = 0; continue; }
      s.vita -= dt; const t = 1 - Math.max(0, s.vita) / s.tot, f = Math.exp(-s.k * dt);
      s.v.multiplyScalar(f); s.v.y -= s.g * dt;
      this.p[i * 3] += s.v.x * dt; this.p[i * 3 + 1] += s.v.y * dt; this.p[i * 3 + 2] += s.v.z * dt;
      this.d[i * 3] = s.s0 + (s.s1 - s.s0) * (1 - (1 - t) * (1 - t)); this.c[i * 4 + 3] = s.a * Math.min(1, t * 9) * (1 - t);
    }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true;
  }
}
