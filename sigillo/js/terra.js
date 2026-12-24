// Il terreno: la stessa altezza calcolata qui (per oggetti e passi) e nella scheda grafica (per prato e zolle).
import * as THREE from 'three';

export const MAXF = 4;
export const fossi = { uTr: { value: [] }, uTd: { value: new Array(MAXF).fill(0) } };
for (let i = 0; i < MAXF; i++) fossi.uTr.value.push(new THREE.Vector4(0, 0, 0, 0));
export const MAXB = 3; // crateri lasciati dalla meteora: x, z, raggio, profondità
fossi.uCr = { value: Array.from({ length: MAXB }, () => new THREE.Vector4(0, 0, 1, 0)) };
/** Valori letti da tutti i materiali. uUm: quanto il cielo è viola, tempesta, inferno, gelo. uGh: brina (x, z, raggio, forza). */
export const comuni = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uUm: { value: new THREE.Vector4(0, 0, 0, 0) }, uFl: { value: 0 }, uGh: { value: new THREE.Vector4(0, 0, 0, 0) }, uBr: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0.6, -1) } };
export const PIAZZA = { x: 10, z: 7, r: 9.5 };
export const viaX = z => 8 + 5 * Math.sin(z * 0.07), viaZ = x => 5 + 4 * Math.sin(x * 0.06), fiumeZ = x => -62 + 9 * Math.sin(x * 0.035);
/** Distanza dal sentiero più vicino. */
export const suVia = (x, z) => Math.min(Math.abs(x - viaX(z)), Math.abs(z - viaZ(x)), Math.max(0, Math.hypot(x - PIAZZA.x, z - PIAZZA.z) - PIAZZA.r + 1));
export const LARGO = 4.6, ACQUA = -1.7;

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function base(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.7 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05) + 0.4 * Math.sin(x * 0.11 + z * 0.07);
  h += ss(125, 235, r) * (19 + 9 * Math.sin(x * 0.03 + 1) * Math.cos(z * 0.026));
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
  for (const c of fossi.uCr.value) if (c.w > 0.01) s = Math.max(s, c.w * (1 - ss(c.z * 0.25, c.z, Math.hypot(x - c.x, z - c.y) + 0.4 * Math.sin(x * 1.3) * Math.sin(z * 1.1))));
  return s;
}
export const alt = (x, z) => base(x, z) - scavo(x, z);

export const RUMORE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;
const GLSL = `
uniform vec4 uTr[${MAXF}];uniform float uTd[${MAXF}];uniform float uT,uBr;uniform vec2 uC;uniform vec4 uGh;uniform vec4 uCr[${MAXB}];
float baseH(vec2 p){float r=length(p);
 float h=.7*sin(p.x*.045+1.3)*cos(p.y*.05)+.4*sin(p.x*.11+p.y*.07);
 h+=smoothstep(125.,235.,r)*(19.+9.*sin(p.x*.03+1.)*cos(p.y*.026));
 float d=abs(p.y+62.-9.*sin(p.x*.035));
 return mix(h,-3.3,1.-smoothstep(4.,11.,d));}
float scavo(vec2 p){float s=0.;for(int i=0;i<${MAXF};i++){vec4 t=uTr[i];vec2 d=p-t.xy;float sx=sin(t.z),cz=cos(t.z);
 float a=dot(d,vec2(sx,cz)),c=abs(d.x*cz-d.y*sx)+.35*sin(a*.9)+.2*sin(a*2.3+1.);
 s=max(s,uTd[i]*(1.-smoothstep(${(LARGO * 0.62).toFixed(2)},${LARGO.toFixed(2)},c))*smoothstep(0.,2.5,a)*(1.-smoothstep(t.w-3.,t.w,a)));}
 for(int i=0;i<${MAXB};i++){vec4 c=uCr[i];s=max(s,c.w*(1.-smoothstep(c.z*.25,c.z,distance(p,c.xy)+.4*sin(p.x*1.3)*sin(p.y*1.1))));}return s;}
float brina(vec2 p){return uGh.w*(1.-smoothstep(uGh.z-3.,uGh.z,distance(p,uGh.xy)+1.4*sin(p.x*.9)*sin(p.y*.8)));}
float piazza(vec2 p){return 1.-smoothstep(${(PIAZZA.r - 0.5).toFixed(1)},${(PIAZZA.r+.3).toFixed(1)},distance(p,vec2(${PIAZZA.x.toFixed(1)},${PIAZZA.z.toFixed(1)}))+.5*sin(p.x*1.9)*sin(p.y*1.7));}
float H(vec2 p){return baseH(p)-scavo(p);}
float sentiero(vec2 p){float a=abs(p.x-(8.+5.*sin(p.y*.07))),b=abs(p.y-(5.+4.*sin(p.x*.06)));return max(1.-smoothstep(.9,1.8,min(a,b)),piazza(p));}
${RUMORE}`;

export function creaTerra(scene, fili, maglie) {
  const uni = { ...fossi, ...comuni };
  const aggancia = (m, vs, fs) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); vs(s); fs(s); }; return m; };

  const g = new THREE.PlaneGeometry(540, 540, maglie, maglie).rotateX(-Math.PI / 2);
  const terra = new THREE.Mesh(g, aggancia(new THREE.MeshLambertMaterial({ color: 0xffffff }), s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec3 vP;varying float vS;`)
      .replace('#include <beginnormal_vertex>', `vec2 q=position.xz;float h0=H(q);vec3 objectNormal=normalize(vec3(H(q-vec2(.6,0.))-H(q+vec2(.6,0.)),1.2,H(q-vec2(0.,.6))-H(q+vec2(0.,.6))));`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x,h0,position.z);vP=transformed;vS=scavo(q);`);
  }, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec3 vP;varying float vS;`)
      .replace('#include <color_fragment>', `
      float n=fbm(vP.xz*.35),n2=vn(vP.xz*3.);
      vec3 erba=mix(vec3(.045,.19,.03),vec3(.13,.36,.05),n)*(.8+.35*n2);
      vec3 terr=mix(vec3(.4,.2,.1),vec3(.58,.33,.17),n2*.6+.4*vn(vP.xz*.8));
      float sasso=smoothstep(.72,.8,vn(vP.xz*7.));terr=mix(terr,vec3(.5,.45,.4)*(.7+.6*vn(vP.xz*21.)),sasso*.75);
      terr*=1.-.22*smoothstep(.55,.75,vn(vP.xz*vec2(2.1,1.7)+9.));
      erba*=.82+.36*vn(vP.xz*11.);erba=mix(erba,vec3(.27,.29,.06),smoothstep(.6,.8,fbm(vP.xz*.11+4.))*.55);
      vec2 cq=vP.xz*1.25;cq.x+=.5*mod(floor(cq.y),2.);vec2 ci=floor(cq),cf=fract(cq)-.5;float cu=h21(ci);cf+=(vec2(cu,h21(ci+3.))-.5)*.14;
      float lastra=1.-smoothstep(.3,.47,length(pow(abs(cf),vec2(3.)))*1.9+.02);vec3 ciot=mix(vec3(.17,.14,.12),mix(vec3(.4,.39,.42),vec3(.6,.55,.5),cu)*(.78+.4*vn(vP.xz*9.))*(1.+.5*(cf.x-cf.y)),smoothstep(0.,.35,lastra));
      terr=mix(terr,ciot,piazza(vP.xz));
      float st=sentiero(vP.xz+(n2-.5)*.5);
      float sc=scavo(vP.xz);
      vec3 c=mix(erba,terr,st);
      c=mix(c,mix(vec3(.2,.09,.045),vec3(.42,.2,.1),.5+.5*sin(vP.y*7.+n2*3.)),smoothstep(.06,.3,sc));
      c=mix(c,vec3(.5,.4,.24),1.-smoothstep(-1.75,-1.2,baseH(vP.xz)));
      float bru=0.,cal=0.;for(int i=0;i<${MAXB};i++){vec4 k=uCr[i];float dd=distance(vP.xz,k.xy)/k.z,w=step(.01,k.w);bru=max(bru,w*(1.-smoothstep(.7,1.6,dd+n*.4)));cal=max(cal,w*(1.-smoothstep(.2,1.1,dd)));}
      c=mix(c,vec3(.03,.022,.02)*(1.+n2),bru*.92);
      float ge=brina(vP.xz);c=mix(c,mix(vec3(.55,.8,.95),vec3(.95,1.,1.),n2*.6+n*.5),ge*.9);
      diffuseColor.rgb=c;float crepa=1.-smoothstep(0.,.07,abs(fbm(vP.xz*1.1)-.47));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(2.6,.75,.12)*crepa*cal*uBr+vec3(.05,.12,.16)*ge;');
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
      float k=(1.-smoothstep(${(S * 0.36).toFixed(2)},${(S * 0.5).toFixed(2)},ds))*(1.-smoothstep(.1,.5,sentiero(w)))*(1.-smoothstep(.02,.12,scavo(w)))*(.65+.7*vn(w*.23+3.))*smoothstep(-1.3,-.9,baseH(w));
      float fiore=step(.985,aO.w);float hh=(.26+.34*aO.z+.05*fiore)*k;
      float a=aO.w*47.;float y=position.y;
      float vento=sin(uT*1.7+w.x*.35+w.y*.22)*.5+sin(uT*3.1+w.x*.9)*.2;
      float lw=(.022+ds*.0016)*(1.+fiore*.9*step(.4,y))*step(.01,k);
      vec3 transformed=vec3(w.x+cos(a)*position.x*lw+(sin(a)*.3+vento*.28)*y*y*hh,H(w)+y*hh-.02,w.y+sin(a)*position.x*lw+cos(a)*.3*y*y*hh);
      float n=fbm(w*.35);
      vG=mix(vec3(.04,.17,.02),mix(vec3(.2,.5,.06),vec3(.42,.66,.1),aO.z*.6+n*.4),y);
      float zo=vn(w*.09+aO.z);vG=mix(vG,zo>.6?vec3(.95,.3,.6):zo>.42?vec3(.98,.8,.2):aO.z>.5?vec3(.45,.4,.95):vec3(.95,.9,.95),fiore*step(.4,y));vG=mix(vG,vec3(.72,.92,1.),brina(w)*(.55+.45*y));`);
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
  const fiume = new THREE.Mesh(new THREE.PlaneGeometry(540, 48).rotateX(-Math.PI / 2), acqua);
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
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...comuni },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform float uT,uFl;uniform vec4 uUm;uniform vec3 uDir;${RUMORE}
    float stelle(vec3 d){vec2 p=vec2(atan(d.x,d.z)*70.,d.y*95.),i=floor(p),f=fract(p)-.5;float h=h21(i);return smoothstep(.93,1.,h)*smoothstep(.34,0.,length(f-(vec2(h21(i+5.),h21(i+9.))-.5)*.5))*(.55+.45*sin(uT*(2.+h*5.)+h*90.))*smoothstep(-.02,.12,d.y);}
    vec3 gira(vec3 F,vec3 d){vec3 X=normalize(cross(vec3(0,1,0),F));return vec3(dot(d,X),dot(d,cross(F,X)),dot(d,F));}
    void pianeta(inout vec3 v,vec3 d,vec3 F,float R,vec3 a,vec3 b,float an){vec3 q=gira(F,d);if(q.z<0.)return;vec2 p=q.xy/q.z/R;float r=length(p);vec2 e=vec2(p.x*.94+p.y*.34,(p.y*.94-p.x*.34)*3.4);float re=length(e),al=an*smoothstep(1.35,1.42,re)*smoothstep(2.25,2.1,re)*(.45+.55*vn(vec2(re*17.,1.)));bool dav=e.y<0.;
     if(!dav)v=mix(v,b*1.1,al*step(1.,r));v+=a*exp(-max(r-1.,0.)*7.)*.5*step(1.,r);
     if(r<1.){vec3 n=vec3(p,sqrt(1.-r*r));float l=max(dot(n,normalize(vec3(-.5,.6,.6))),0.);float s=fbm(vec2(n.x*1.5,n.y*5.)+fbm(n.xy*4.));v=mix(a*.5,b,s)*(l*1.15+.04)+b*pow(1.-n.z,3.)*.6;}
     if(dav)v=mix(v,b*1.1,al);}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
    vec3 c=mix(vec3(.4,.55,.76),vec3(.07,.24,.66),smoothstep(0.,.55,y));
    vec2 p=d.xz/(d.y+.22)*1.5+uT*.006;float n=fbm(p*1.6+fbm(p*3.)*.5);
    float k=smoothstep(.52,.62,n)*smoothstep(.04,.2,d.y);
    c=mix(c,mix(vec3(.72,.56,.68),vec3(1.05,1.,1.),smoothstep(.54,.72,n)),k*.92);
    vec4 m=uUm;
    if(m.x>.003){ // universo viola
      vec3 v=mix(vec3(.24,.07,.5),vec3(.02,.006,.075),smoothstep(-.05,.5,d.y));float a=fbm(d.xy*2.6+d.z*1.7+uT*.03),b=fbm(d.zy*4.1-d.x*2.+a*1.5-uT*.02);
      v+=vec3(.75,.12,1.1)*smoothstep(.38,.85,a)*.9+vec3(1.2,.3,.75)*smoothstep(.5,.9,b)*.75+vec3(.1,.25,1.)*smoothstep(.55,.9,a*b*2.6)*.6;v*=.55+.8*smoothstep(.3,.6,b);
      v+=stelle(d)*vec3(1.5,1.3,1.9);
      vec3 G=gira(normalize(vec3(.42,.62,-1.)),d);if(G.z>0.){vec2 g=G.xy/G.z;g.y*=1.9;float r=length(g),an=atan(g.y,g.x);float br=.5+.5*cos(an*2.-log(r+.02)*5.+uT*.35);v+=vec3(1.5,.8,1.9)*exp(-r*7.)*(.35+br*1.5)+vec3(2.2,1.7,2.4)*exp(-r*26.);}
      pianeta(v,d,normalize(vec3(-.62,.42,-1.)),.17,vec3(.6,.2,.95),vec3(1.,.55,.8),1.);pianeta(v,d,normalize(vec3(.95,.5,.3)),.11,vec3(.12,.2,.75),vec3(.5,.85,1.2),0.);pianeta(v,d,normalize(vec3(.1,.55,1.)),.2,vec3(.75,.2,.35),vec3(1.2,.7,.5),1.);
      float sc=fract(uT*.4),q=h21(vec2(floor(uT*.4),3.));vec2 l=vec2(atan(d.x,-d.z),d.y);vec2 z=l-vec2((q-.5)*2.2+sc*.8,.85-sc*.45);float t=dot(z,normalize(vec2(-.8,.45)));v+=vec3(2.,1.6,2.4)*smoothstep(.006,0.,abs(dot(z,normalize(vec2(.45,.8)))))*step(0.,t)*exp(-t*9.)*(1.-sc);
      c=mix(c,v,m.x);}
    if(m.y>.003){ // tempesta
      vec2 q=d.xz/(d.y+.3);float r=length(q-vec2(0.,-.9)),an=atan(q.y+.9,q.x);vec2 w=vec2(cos(an+2.2/(r+.35)+uT*.16),sin(an+2.2/(r+.35)+uT*.16))*r;float a=fbm(w*2.1+3.),b=fbm(w*5.+a*2.);
      vec3 v=mix(vec3(.018,.028,.055),vec3(.17,.22,.33),smoothstep(.3,.8,a*.65+b*.4));v+=vec3(.35,.6,1.3)*uFl*smoothstep(.4,.8,b)*.6;v+=vec3(.12,.5,.9)*exp(-r*3.2)*(.5+b);c=mix(c,v,m.y);}
    if(m.z>.003){ // inferno: le nuvole si aprono dove arriva la meteora
      vec2 q=d.xz/(d.y+.25);float a=fbm(q*1.7+uT*.05),b=fbm(q*4.+a*2.-uT*.08),w=max(dot(d,normalize(uDir)),0.);
      vec3 v=mix(vec3(.055,.01,.012),vec3(.42,.07,.02),smoothstep(.35,.8,a));v+=vec3(1.1,.24,.03)*(1.-smoothstep(0.,.05,abs(b-.5)))*.3;v=mix(v,vec3(.75,.17,.03),exp(-abs(d.y)*7.)*.75);
      v+=vec3(.75,.2,.03)*pow(w,24.)*(.4+b)+vec3(.55,.1,.02)*pow(w,6.)*.5;c=mix(c,v,m.z);}
    if(m.w>.003){ // notte di ghiaccio con l'aurora
      vec3 v=mix(vec3(.06,.27,.36),vec3(.006,.022,.07),smoothstep(-.05,.55,d.y))+stelle(d)*vec3(1.1,1.4,1.5);
      for(int i=0;i<3;i++){float f=float(i);vec2 q=d.xz/(d.y+.16)*(1.+f*.25);float x=q.x*.55+fbm(q*.5+uT*.05+f*7.)*2.2;float l=abs(q.y*.4+f*.55+.3-sin(x*1.3+uT*.12+f)*.55);v+=mix(vec3(.05,1.1,.65),vec3(.35,.35,1.4),f*.4+.25*sin(x))*exp(-l*5.)*(.45+.75*vn(vec2(x*9.,f+uT*.4)))*smoothstep(.03,.25,d.y)*.8;}c=mix(c,v,m.w);}
    gl_FragColor=vec4(c,1.);}`,
  }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; scene.add(cielo);
  return { prato, cielo, riempi };
}
