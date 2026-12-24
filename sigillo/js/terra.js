// Il terreno: la stessa altezza calcolata qui (per oggetti e passi) e nella scheda grafica (per prato e zolle).
import * as THREE from 'three';
import { illumina, luce, specchio, CIELO_R, CAUSTICA } from './luce.js';

export const MAXF = 4;
export const fossi = { uTr: { value: [] }, uTd: { value: new Array(MAXF).fill(0) } };
for (let i = 0; i < MAXF; i++) fossi.uTr.value.push(new THREE.Vector4(0, 0, 0, 0));
export const MAXB = 3; // crateri lasciati dalla meteora: x, z, raggio, profondità
fossi.uCr = { value: Array.from({ length: MAXB }, () => new THREE.Vector4(0, 0, 1, 0)) };
/** Valori letti da tutti i materiali. uUm: quanto il cielo è viola, tempesta, inferno, gelo. uGh: brina (x, z, raggio, forza). */
export const comuni = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uUm: { value: new THREE.Vector4(0, 0, 0, 0) }, uFl: { value: 0 }, uGh: { value: new THREE.Vector4(0, 0, 0, 0) }, uBr: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0.6, -1) } };
comuni.uPieno = { value: 0 }; // quanto sono pieni i fiumi scavati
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
  const terra = new THREE.Mesh(g, aggancia(new THREE.MeshStandardMaterial({ color: 0xffffff }), s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nvarying vec3 vP;varying float vS;`)
      .replace('#include <beginnormal_vertex>', `vec2 q=position.xz;float h0=H(q);vec3 objectNormal=normalize(vec3(H(q-vec2(.6,0.))-H(q+vec2(.6,0.)),1.2,H(q-vec2(0.,.6))-H(q+vec2(0.,.6))));`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x,h0,position.z);vP=transformed;vS=scavo(q);`);
  }, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\n${CAUSTICA}\nuniform float uPieno;varying vec3 vP;varying float vS;
      vec2 hh(vec2 p){return vec2(h21(p),h21(p+17.3));}
      // lastre a poligoni: x = distanza dalla fuga, y = numero della pietra, zw = posizione dentro la pietra
      vec4 lastre(vec2 p){vec2 n=floor(p),f=fract(p),mr,mg;float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(hh(n+g)-.5)*.62-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
       md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j),r=g+.5+(hh(n+g)-.5)*.62-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec4(md,h21(n+mg+5.),mr);}
      // prato a triangoli: ogni faccia ha la sua tinta
      float triangoli(vec2 p){vec2 q=vec2(p.x+p.y*.577,p.y*1.155),i=floor(q),f=fract(q);return h21(i+step(1.,f.x+f.y)*31.7);}`)
      .replace('#include <color_fragment>', `
      float n=fbm(vP.xz*.35),n2=vn(vP.xz*3.);
      vec3 erba=mix(vec3(.045,.19,.03),vec3(.13,.36,.05),n)*(.8+.35*n2);
      vec3 terr=mix(vec3(.4,.2,.1),vec3(.58,.33,.17),n2*.6+.4*vn(vP.xz*.8));
      float px=length(fwidth(vP.xz)),pz=piazza(vP.xz);vec4 sa=lastre(vP.xz*2.3);float sasso=step(.62,sa.y)*smoothstep(.1,.1+px*3.+.02,sa.x);terr*=.88+.24*triangoli(vP.xz*1.3);terr=mix(terr,mix(vec3(.42,.37,.33),vec3(.62,.56,.5),fract(sa.y*17.))*(1.+.5*(sa.w-sa.z)),sasso);
      terr*=1.-.22*smoothstep(.55,.75,vn(vP.xz*vec2(2.1,1.7)+9.));
      erba*=.82+.36*vn(vP.xz*11.);erba*=.84+.32*triangoli(vP.xz*.62);erba=mix(erba,vec3(.27,.29,.06),smoothstep(.6,.8,fbm(vP.xz*.11+4.))*.55);
      float lastra=0.,cu=0.,pietra=0.;if(pz>.001){vec4 la=lastre(vP.xz*.95);float fu=.028;lastra=smoothstep(fu,fu+.02+px*1.4,la.x);cu=la.y;pietra=la.x;float sm=smoothstep(.1,.1+px*1.4+.01,la.x); // bordo smussato e faccia piana
       vec3 pi=mix(vec3(.38,.38,.43),vec3(.62,.57,.52),cu)*(.93+.14*vn(vP.xz*17.))*(1.+.22*(la.w-la.z));pi*=mix(1.+.3*clamp((la.w-la.z)*5.,-1.,1.),1.,sm);terr=mix(terr,mix(vec3(.15,.125,.1),pi,lastra),pz);}
      float st=sentiero(vP.xz+(n2-.5)*.5);
      float sc=scavo(vP.xz);
      vec3 c=mix(erba,terr,st);
      c=mix(c,mix(vec3(.2,.09,.045),vec3(.42,.2,.1),.5+.5*sin(vP.y*7.+n2*3.)),smoothstep(.06,.3,sc));
      float bh=baseH(vP.xz),riva=1.-smoothstep(-1.6,-.9,bh+n2*.25);
      vec3 sab=mix(vec3(.62,.44,.24),vec3(.42,.27,.14),fbm(vP.xz*.8))*(.75+.5*vn(vP.xz*26.));sab=mix(sab,vec3(.36,.33,.3)*(.5+vn(vP.xz*9.)),smoothstep(.66,.74,vn(vP.xz*4.3)));
      c=mix(c,sab,riva);
      // altezza dei dettagli: fughe, sassi, zolle, dune di sabbia
      float gr=vn(vP.xz*13.),fi=vn(vP.xz*34.),alt_=n2*.05+gr*.03+fi*.01;
      alt_=mix(alt_,sasso*.05+gr*.022+fi*.012-.03*smoothstep(.0,.06,.06-abs(vn(vP.xz*1.7)-.5)),st);
      alt_=mix(alt_,smoothstep(0.,.14,pietra)*.03+gr*.008,pz);
      alt_=mix(alt_,sin((vP.x*.5+vP.z)*5.+n*9.)*.018+fi*.008+smoothstep(.62,.76,vn(vP.xz*4.3))*.07,riva);
      float ruv=mix(.95,.88,st);ruv=mix(ruv,.62+.25*gr,pz);
      // pozzanghere: lisce e piatte, riflettono il cielo
      float poz=max(pz*smoothstep(.55,.63,vn(vP.xz*.5+7.)*.8+n*.2),st*(1.-pz)*smoothstep(.72,.78,vn(vP.xz*.42+31.)))*(1.-riva)*(1.-smoothstep(.02,.1,sc));
      c*=1.-.55*poz;alt_*=1.-poz;ruv=mix(ruv,.05,poz);
      float umido=riva*(1.-smoothstep(-1.62,-1.3,bh));c*=1.-.45*umido;ruv=mix(ruv,.3,umido);
      float sott=max(1.-smoothstep(${(ACQUA - 0.25).toFixed(2)},${(ACQUA - 0.02).toFixed(2)},vP.y),uPieno*smoothstep(1.1,1.7,sc));alt_*=.5;float met=0.,pas=0.,spes=0.,fondo=sott>.01?sott*(caustica(vP.xz*.55,uT*.7)*2.6-.12):0.;
      float bru=0.,cal=0.;for(int i=0;i<${MAXB};i++){vec4 k=uCr[i];float dd=distance(vP.xz,k.xy)/k.z,w=step(.01,k.w);bru=max(bru,w*(1.-smoothstep(.7,1.6,dd+n*.4)));cal=max(cal,w*(1.-smoothstep(.2,1.1,dd)));}
      c=mix(c,vec3(.03,.022,.02)*(1.+n2),bru*.92);
      float ge=brina(vP.xz);c=mix(c,mix(vec3(.55,.8,.95),vec3(.95,1.,1.),n2*.6+n*.5),ge*.9);
      diffuseColor.rgb=c;float crepa=1.-smoothstep(0.,.07,abs(fbm(vP.xz*1.1)-.47));alt_+=bru*.06*vn(vP.xz*5.)-crepa*cal*.05;ruv=mix(ruv,.35,ge);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(2.6,.75,.12)*crepa*cal*uBr+vec3(.05,.12,.16)*ge;');
    illumina(s, { bordo: 0 });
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
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nattribute vec4 aO;varying vec4 vG4;\n#define vG vG4.rgb`)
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
      float zo=vn(w*.09+aO.z);vG=mix(vG,zo>.6?vec3(.95,.3,.6):zo>.42?vec3(.98,.8,.2):aO.z>.5?vec3(.45,.4,.95):vec3(.95,.9,.95),fiore*step(.4,y));vG=mix(vG,vec3(.72,.92,1.),brina(w)*(.55+.45*y));vG4.a=y*y*step(.01,k);`);
  }, s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG4;\n#define vG vG4.rgb')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vG;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      // luce che attraversa i fili guardando verso il sole
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=directLight.color*vG*RECIPROCAL_PI*vG4.a*(.2+2.6*pow(saturate(dot(-geometryViewDir,directLight.direction)),3.));');
  }));
  prato.receiveShadow = true; prato.frustumCulled = false; scene.add(prato);

  // Acqua del fiume e dei fossi scavati dal Viola.
  const acqua = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...comuni, ...fossi, ...luce, ...specchio },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform sampler2D tR;uniform mat4 uTM;uniform float uRq;${GLSL}${CIELO_R}
    float onde(vec2 p){return fbm(p*.9+vec2(uT*.4,uT*.16))*.6+vn(p*3.1-vec2(uT*.9,uT*.3))*.13;}
    void main(){vec2 p=vW.xz;vec3 V=cameraPosition-vW;float d=length(V);V/=d;float e=.05+d*.004,o=onde(p);
    float dh=vW.y-H(p);if(dh<-.02)discard;float calma=.3/(1.+d*.07);
    vec3 N=normalize(vec3((o-onde(p+vec2(e,0.)))/e*calma*.35,1.,(o-onde(p+vec2(0.,e)))/e*calma*.35));
    float F=.03+.97*pow(1.-max(dot(N,V),0.),4.2);vec3 R=reflect(-V,N);R.y=abs(R.y);
    vec3 ci=cieloR(R,.02);vec4 q=uTM*vec4(vW,1.);vec2 u=q.xy/q.w+N.xz*vec2(.55,.9)/(1.+d*.05);vec3 ri=mix(ci,texture2D(tR,clamp(u,.003,.997)).rgb,uRq);
    float lu=dot(uCa,vec3(.4))+dot(uSc,vec3(.12));vec3 corpo=mix(vec3(.10,.24,.2),vec3(.012,.075,.11),1.-exp(-max(dh,0.)*1.1))*lu*1.5;
    float a=1.-exp(-max(dh,0.)*.85);float A=mix(a,1.,F);vec3 c=mix(corpo*a,ri,F)/max(A,.001);
    float g=pow(max(dot(R,uSl),0.),520.);c+=uSc*g*9.;
    float sch=smoothstep(.62,.8,vn(p*5.+uT*.5)+.5*(1.-smoothstep(0.,.22,dh)))*(1.-smoothstep(.05,.3,dh));c=mix(c,vec3(.85,.9,.92)*lu*1.6,sch*.7);A=max(A,sch*.7);
    float ge=brina(p);c=mix(c,vec3(.62,.85,.95)*(.7+.4*o),ge);A=mix(A,1.,ge);gl_FragColor=vec4(c,A*smoothstep(-.02,.05,dh));}`,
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
    m.visible = q > 0.02 && t.w > 4; if (i === 0) comuni.uPieno.value = 0; if (m.visible) comuni.uPieno.value = Math.max(comuni.uPieno.value, q);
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
    side: THREE.BackSide, depthWrite: false, uniforms: { ...comuni, ...luce },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform float uT,uFl;uniform vec4 uUm;uniform vec3 uDir,uSl,uSc,uCa,uCz;${RUMORE}
    float stelle(vec3 d){vec2 p=vec2(atan(d.x,d.z)*70.,d.y*95.),i=floor(p),f=fract(p)-.5;float h=h21(i);return smoothstep(.93,1.,h)*smoothstep(.34,0.,length(f-(vec2(h21(i+5.),h21(i+9.))-.5)*.5))*(.55+.45*sin(uT*(2.+h*5.)+h*90.))*smoothstep(-.02,.12,d.y);}
    vec3 gira(vec3 F,vec3 d){vec3 X=normalize(cross(vec3(0,1,0),F));return vec3(dot(d,X),dot(d,cross(F,X)),dot(d,F));}
    void pianeta(inout vec3 v,vec3 d,vec3 F,float R,vec3 a,vec3 b,float an){vec3 q=gira(F,d);if(q.z<0.)return;vec2 p=q.xy/q.z/R;float r=length(p);vec2 e=vec2(p.x*.94+p.y*.34,(p.y*.94-p.x*.34)*3.4);float re=length(e),al=an*smoothstep(1.35,1.42,re)*smoothstep(2.25,2.1,re)*(.45+.55*vn(vec2(re*17.,1.)));bool dav=e.y<0.;
     if(!dav)v=mix(v,b*1.1,al*step(1.,r));v+=a*exp(-max(r-1.,0.)*7.)*.5*step(1.,r);
     if(r<1.){vec3 n=vec3(p,sqrt(1.-r*r));float l=max(dot(n,normalize(vec3(-.5,.6,.6))),0.);float s=fbm(vec2(n.x*1.5,n.y*5.)+fbm(n.xy*4.));v=mix(a*.5,b,s)*(l*1.15+.04)+b*pow(1.-n.z,3.)*.6;}
     if(dav)v=mix(v,b*1.1,al);}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
    float so=max(dot(d,uSl),0.);vec3 c=mix(uCa*1.12,uCz,smoothstep(0.,.55,y));c+=uSc*(pow(so,5.)*.22+pow(so,40.)*.45);
    vec2 p=d.xz/(d.y+.22)*1.5+uT*.006;float n=fbm(p*1.6+fbm(p*3.)*.5);
    float k=smoothstep(.52,.62,n)*smoothstep(.04,.2,d.y);
    c=mix(c,mix(vec3(.62,.5,.56),vec3(1.05,.98,.92),smoothstep(.54,.72,n))*(.85+uSc*.25)+uSc*pow(so,9.)*(1.-smoothstep(.54,.66,n))*1.1,k*.9);c+=uSc*(1.-k*.6)*(smoothstep(.99955,.9997,so)*22.+pow(so,900.)*5.);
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
  return { prato, cielo, riempi, acque: [fiume, ...nastri], nastri };
}
