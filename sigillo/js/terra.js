// Il terreno: la stessa altezza calcolata qui (per oggetti e passi) e nella scheda grafica (per prato e zolle).
import * as THREE from 'three';

export const MAXF = 4;
export const fossi = { uTr: { value: [] }, uTd: { value: new Array(MAXF).fill(0) } };
for (let i = 0; i < MAXF; i++) fossi.uTr.value.push(new THREE.Vector4(0, 0, 0, 0));
export const comuni = { uT: { value: 0 }, uC: { value: new THREE.Vector2() } };
export const LARGO = 4.6, ACQUA = -1.7;

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function base(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.7 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05) + 0.4 * Math.sin(x * 0.11 + z * 0.07);
  h += ss(70, 170, r) * (15 + 9 * Math.sin(x * 0.03 + 1) * Math.cos(z * 0.026));
  const d = Math.abs(z + 62 - 9 * Math.sin(x * 0.035));
  return h + (-3.3 - h) * (1 - ss(4, 11, d));
}
export function scavo(x, z) {
  let s = 0;
  for (let i = 0; i < MAXF; i++) {
    const t = fossi.uTr.value[i], dx = x - t.x, dz = z - t.y, sx = Math.sin(t.z), cz = Math.cos(t.z);
    const a = dx * sx + dz * cz, c = Math.abs(dx * cz - dz * sx) + 0.35 * Math.sin(a * 0.9) + 0.2 * Math.sin(a * 2.3 + 1);
    s = Math.max(s, fossi.uTd.value[i] * (1 - ss(LARGO * 0.62, LARGO, c)) * ss(0, 2.5, a) * (1 - ss(t.w - 3, t.w, a)));
  }
  return s;
}
export const alt = (x, z) => base(x, z) - scavo(x, z);

export const RUMORE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;
const GLSL = `
uniform vec4 uTr[${MAXF}];uniform float uTd[${MAXF}];uniform float uT;uniform vec2 uC;
float baseH(vec2 p){float r=length(p);
 float h=.7*sin(p.x*.045+1.3)*cos(p.y*.05)+.4*sin(p.x*.11+p.y*.07);
 h+=smoothstep(70.,170.,r)*(15.+9.*sin(p.x*.03+1.)*cos(p.y*.026));
 float d=abs(p.y+62.-9.*sin(p.x*.035));
 return mix(h,-3.3,1.-smoothstep(4.,11.,d));}
float scavo(vec2 p){float s=0.;for(int i=0;i<${MAXF};i++){vec4 t=uTr[i];vec2 d=p-t.xy;float sx=sin(t.z),cz=cos(t.z);
 float a=dot(d,vec2(sx,cz)),c=abs(d.x*cz-d.y*sx)+.35*sin(a*.9)+.2*sin(a*2.3+1.);
 s=max(s,uTd[i]*(1.-smoothstep(${(LARGO * 0.62).toFixed(2)},${LARGO.toFixed(2)},c))*smoothstep(0.,2.5,a)*(1.-smoothstep(t.w-3.,t.w,a)));}return s;}
float H(vec2 p){return baseH(p)-scavo(p);}
float sentiero(vec2 p){float a=abs(p.x-(8.+5.*sin(p.y*.07))),b=abs(p.y-(5.+4.*sin(p.x*.06)));return 1.-smoothstep(.8,1.7,min(a,b));}
${RUMORE}`;

export function creaTerra(scene, fili) {
  const uni = { ...fossi, ...comuni };
  const aggancia = (m, vs, fs) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); vs(s); fs(s); }; return m; };

  const g = new THREE.PlaneGeometry(360, 360, 250, 250).rotateX(-Math.PI / 2);
  const terra = new THREE.Mesh(g, aggancia(new THREE.MeshLambertMaterial({ color: 0xffffff }), s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec3 vP;varying float vS;`)
      .replace('#include <beginnormal_vertex>', `vec2 q=position.xz;float h0=H(q);vec3 objectNormal=normalize(vec3(H(q-vec2(.6,0.))-H(q+vec2(.6,0.)),1.2,H(q-vec2(0.,.6))-H(q+vec2(0.,.6))));`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x,h0,position.z);vP=transformed;vS=scavo(q);`);
  }, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec3 vP;varying float vS;`)
      .replace('#include <color_fragment>', `
      float n=fbm(vP.xz*.35),n2=vn(vP.xz*3.);
      vec3 erba=mix(vec3(.045,.19,.03),vec3(.13,.36,.05),n)*(.8+.35*n2);
      vec3 terr=mix(vec3(.42,.2,.09),vec3(.6,.33,.16),n2);
      float st=sentiero(vP.xz+(n2-.5)*.5);
      float sc=scavo(vP.xz);
      vec3 c=mix(erba,terr,st);
      c=mix(c,mix(vec3(.2,.09,.045),vec3(.42,.2,.1),.5+.5*sin(vP.y*7.+n2*3.)),smoothstep(.06,.3,sc));
      c=mix(c,vec3(.5,.4,.24),1.-smoothstep(-1.75,-1.2,baseH(vP.xz)));
      diffuseColor.rgb=c;`);
  }));
  terra.receiveShadow = true; terra.frustumCulled = false; scene.add(terra);

  // Prato: fili che seguono chi guarda, sempre gli stessi nello stesso punto.
  const S = 48, ig = new THREE.InstancedBufferGeometry();
  ig.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.65, 0.5, 0, 0.65, 0.5, 0, 0, 1, 0], 3));
  ig.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(5).fill([0, 1, 0]).flat(), 3));
  ig.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const o = new Float32Array(fili * 4);
  for (let i = 0; i < fili; i++) { o[i * 4] = Math.random() * S; o[i * 4 + 1] = Math.random() * S; o[i * 4 + 2] = Math.random(); o[i * 4 + 3] = Math.random(); }
  ig.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4));
  ig.instanceCount = fili;
  const prato = new THREE.Mesh(ig, aggancia(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nattribute vec4 aO;varying vec3 vG;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `
      vec2 w=mod(aO.xy-uC,${S}.)+uC-${S / 2}.;float ds=distance(w,uC);
      float k=(1.-smoothstep(${(S * 0.36).toFixed(2)},${(S * 0.5).toFixed(2)},ds))*(1.-smoothstep(.1,.5,sentiero(w)))*(1.-smoothstep(.02,.12,scavo(w)))*smoothstep(-1.3,-.9,baseH(w));
      float fiore=step(.985,aO.w);float hh=(.26+.34*aO.z+.05*fiore)*k;
      float a=aO.w*47.;float y=position.y;
      float vento=sin(uT*1.7+w.x*.35+w.y*.22)*.5+sin(uT*3.1+w.x*.9)*.2;
      float lw=(.022+ds*.0016)*(1.+fiore*.9*step(.4,y))*step(.01,k);
      vec3 transformed=vec3(w.x+cos(a)*position.x*lw+(sin(a)*.3+vento*.28)*y*y*hh,H(w)+y*hh-.02,w.y+sin(a)*position.x*lw+cos(a)*.3*y*y*hh);
      float n=fbm(w*.35);
      vG=mix(vec3(.04,.17,.02),mix(vec3(.2,.5,.06),vec3(.42,.66,.1),aO.z*.6+n*.4),y);
      vG=mix(vG,aO.z>.5?vec3(.95,.3,.6):vec3(.95,.85,.95),fiore*step(.4,y));`);
  }, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vG;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  }));
  prato.receiveShadow = true; prato.frustumCulled = false; scene.add(prato);

  // Acqua del fiume e dei fossi scavati dal Viola.
  const acqua = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...comuni, uF: { value: scene.fog.color } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform float uT;uniform vec3 uF;${RUMORE}
    void main(){vec2 p=vW.xz;float a=fbm(p*.7+vec2(uT*.35,uT*.12)),b=vn(p*3.2-vec2(uT*.7,uT*.2));
    vec3 c=mix(vec3(.02,.13,.42),vec3(.1,.36,.75),a);c+=vec3(.75,.9,1.)*smoothstep(.86,.97,b*.6+a*.55+.12);
    float d=distance(vW,cameraPosition);c=mix(c,uF,smoothstep(45.,210.,d));gl_FragColor=vec4(c,.9);}`,
  });
  const fiume = new THREE.Mesh(new THREE.PlaneGeometry(360, 48).rotateX(-Math.PI / 2), acqua);
  fiume.position.set(0, ACQUA, -62); scene.add(fiume);
  const N = 60, nastri = [];
  for (let i = 0; i < MAXF; i++) {
    const bg = new THREE.BufferGeometry(), ix = [];
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3));
    for (let k = 0; k < N; k++) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3);
    bg.setIndex(ix);
    const m = new THREE.Mesh(bg, acqua.clone()); m.material.uniforms = acqua.uniforms; m.material.side = THREE.DoubleSide;
    m.frustumCulled = false; m.visible = false; scene.add(m); nastri.push(m);
  }
  /** Riempie d'acqua il fosso i; q va da 0 (asciutto) a 1 (pieno). */
  function riempi(i, q) {
    const t = fossi.uTr.value[i], m = nastri[i], p = m.geometry.attributes.position;
    m.visible = q > 0.02 && t.w > 4;
    if (!m.visible) return;
    const sx = Math.sin(t.z), cz = Math.cos(t.z);
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * (t.w - 1), x = t.x + sx * a, z = t.y + cz * a, y = base(x, z) - 2.6 + 1.7 * q;
      p.setXYZ(k * 2, x + cz * LARGO * 0.98, y, z - sx * LARGO * 0.98);
      p.setXYZ(k * 2 + 1, x - cz * LARGO * 0.98, y, z + sx * LARGO * 0.98);
    }
    p.needsUpdate = true;
  }

  // Cielo
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...comuni },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform float uT;${RUMORE}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
    vec3 c=mix(vec3(.4,.55,.76),vec3(.07,.24,.66),smoothstep(0.,.55,y));
    vec2 p=d.xz/(d.y+.22)*1.5+uT*.006;float n=fbm(p*1.6+fbm(p*3.)*.5);
    float k=smoothstep(.52,.62,n)*smoothstep(.04,.2,d.y);
    c=mix(c,mix(vec3(.72,.56,.68),vec3(1.05,1.,1.),smoothstep(.54,.72,n)),k*.92);
    gl_FragColor=vec4(c,1.);}`,
  }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; scene.add(cielo);
  return { prato, cielo, riempi };
}
