// Tutte le particelle in un solo disegno: fumo (copre) e luce (si somma), scelti dal valore "som". Ognuna è un sasso di luce o di fumo a facce.
import * as THREE from 'three';
const N = 2600, V = (x, y, z) => new THREE.Vector3(x, y, z), R = () => Math.random() - 0.5;
export class Fumo {
  constructor(scene) {
    this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.d = new Float32Array(N * 3); this.st = Array.from({ length: N }, () => ({ vita: 0 })); this.i = 0;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aD', new THREE.BufferAttribute(this.d, 3));
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 600 } },
      vertexShader: `attribute vec4 aC;attribute vec3 aD;varying vec4 vC;varying vec2 vS;varying float vP;uniform float uH;
      void main(){vC=aC;vS=aD.yz;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float g=aD.x*uH/max(.2,-v.z),m=aD.y>.5?3.5:3.;vP=clamp(g,m,900.);vC.a*=min(1.,g/m)*smoothstep(.5,2.2,-v.z);if(aD.y<.5)vC.a*=1.-smoothstep(.3,.8,g/uH);gl_PointSize=vP;if(aC.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec4 vC;varying vec2 vS;varying float vP;
      float h(float n){return fract(sin(n*91.7+vS.y*37.)*4375.5);}
      // una faccia del poligono: x = quanto si è dentro (in raggi), y = numero della faccia, z = verso in cui guarda
      vec3 faccia(vec2 u,float N){float w=6.2831853/N,a=atan(u.y,u.x)+vS.y*6.28,i=floor(a/w),t=a-i*w,r0=.74+.26*h(mod(i,N)),r1=.74+.26*h(mod(i+1.,N));
       float R=r0*r1*sin(w)/(r0*sin(t)+r1*sin(w-t));return vec3(1.-length(u)/R,mod(i,N),sin((i+.5)*w-vS.y*6.28));}
      void main(){vec2 u=(gl_PointCoord-.5)*2.;u.y=-u.y;float e=2.2/vP;
      if(vS.x>.5){ // luce: scheggia a quattro punte con le facce accese in modo diverso, e un alone morbido
       vec3 f=faccia(u,vP<14.?4.:6.);float d=smoothstep(0.,e,f.x),k=.55+.6*h(f.y+3.)+.8*smoothstep(.5,.75,f.x);float a=(d*k*.75+pow(max(0.,1.-length(u)),2.)*.35)*vC.a;gl_FragColor=vec4(vC.rgb*a,0.);}
      else{ // fumo: nuvoletta low poly, chiara sopra e scura sotto
       vec3 f=faccia(u,7.),g=faccia(u*1.9-vec2(.12,.3),5.);float a=smoothstep(0.,e*1.5+.1,f.x)*vC.a;float l=.8+.2*f.z+.1*(h(f.y)-.5);if(g.x>0.)l=1.02+.12*g.z+.08*(h(g.y+9.)-.5);gl_FragColor=vec4(vC.rgb*l*a,a);}
      }`,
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
