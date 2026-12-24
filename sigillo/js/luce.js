// Luce realistica: rilievo, ruvidità, controluce, bordi, riflessi, giochi d'acqua, angoli scuri e nebbia attraversata dal sole.
import * as THREE from 'three';
import { comuni, RUMORE } from './terra.js';

/** Direzione del sole (verso il sole), fissa: basso e un po' davanti a chi comincia, così stoffe e foglie sono in controluce. */
export const SOLE = new THREE.Vector3(0.62, 0.47, -0.63).normalize();
export const luce = { uSl: { value: SOLE }, uSc: { value: new THREE.Color(1, 0.8, 0.55) }, uCa: { value: new THREE.Color(0.6, 0.6, 0.65) }, uCz: { value: new THREE.Color(0.1, 0.26, 0.62) } };

/** Il cielo visto da un riflesso: più la superficie è ruvida, più è sfocato. */
export const CIELO_R = `uniform vec3 uSl,uSc,uCa,uCz;
vec3 cieloR(vec3 d,float r){float k=smoothstep(-.03-r*.7,.05+r*.7,d.y+.04*sin(d.x*23.)*sin(d.z*31.));vec3 c=mix(uCa*vec3(.2,.21,.15),mix(uCa*1.15,uCz,smoothstep(0.,.65,d.y)),k);return c+uSc*pow(max(dot(d,uSl),0.),mix(90.,3.,sqrt(r)))*mix(1.6,.05,r);}`;
/** Rete di luce sul fondo dell'acqua. */
export const CAUSTICA = `float caustica(vec2 p,float T){vec2 q=mod(p*2.1,6.2831853)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float t=T*(1.-3.5/float(n+1));i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005)));}c=1.17-pow(c/4.,1.4);return min(pow(abs(c),8.),1.6);}`;
/** Piega la normale secondo un'altezza in metri calcolata al volo: crepe, venature e tegole prendono luce da sole. */
const RILIEVO = `vec3 rilievo(vec3 p,vec3 N,float h){vec3 sx=dFdx(p),sy=dFdy(p),a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);float gm=length(g),mx=abs(d)*.55;g*=min(1.,mx/max(gm,1e-9));vec3 r=abs(d)*N-g;return dot(r,r)>1e-18?normalize(r):N;}`;

/**
 * Aggiunge le funzioni di luce a uno shader standard di three. Il colore deve aver definito in <color_fragment>:
 * float alt_ (rilievo in metri), ruv (ruvidità), met (metallo), pas (quanta luce attraversa), spes (spessore), fondo (giochi d'acqua).
 */
export function illumina(s, { bordo = 1 } = {}) {
  Object.assign(s.uniforms, luce, { uT: comuni.uT });
  s.fragmentShader = s.fragmentShader
    .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${CIELO_R}\n${RILIEVO}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ruv;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
    .replace('#include <normal_fragment_maps>', 'float vic=1.-smoothstep(14.,60.,length(vViewPosition));if(vic>0.)normal=rilievo(-vViewPosition,normal,alt_*vic);')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {vec3 Lv=directLight.direction,Sc=directLight.color;float contro=saturate(dot(-geometryViewDir,Lv));
     if(pas>0.){vec3 S2=Sc;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      S2=directionalLights[0].color*getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,-spes/230.,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
      #endif
      float dietro=saturate(-dot(normal,Lv)*.8+.2);reflectedLight.directDiffuse+=S2*pow(material.diffuseColor,vec3(.8))*RECIPROCAL_PI*pas*(dietro*.75+pow(contro,4.)*1.5);}
     float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.);reflectedLight.directSpecular+=Sc*fr*(.12+contro*contro)*(material.diffuseColor*.7+.12)*${(0.32 * bordo).toFixed(2)};
     reflectedLight.directDiffuse+=Sc*material.diffuseColor*fondo*RECIPROCAL_PI;}
    #endif
    {vec3 Rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);reflectedLight.indirectSpecular+=cieloR(Rw,material.roughness)*(material.specularColorBlended*material.dfg.x+material.dfg.y)*(1.-.5*material.roughness);}`);
}
/** Materiale semplice (mago, oggetti lisci) con la stessa luce. */
export function standard(colore, { ruv = 0.7, met = 0, pas = 0, trama = 0, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: colore, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;uniform float uT;${RUMORE}`)
      .replace('#include <color_fragment>', `float tr_=vn(vec2(vL.x+vL.z,vL.y)*60.)*.6+vn(vL.xy*23.+vL.z*9.)*.4;float alt_=tr_*${trama.toFixed(4)},ruv=${ruv.toFixed(2)},met=${met.toFixed(2)},pas=${pas.toFixed(2)},spes=.3,fondo=0.;diffuseColor.rgb*=.82+.36*tr_*step(.0001,${trama.toFixed(4)})+.18*step(${trama.toFixed(4)},.0001);`);
    illumina(s, { bordo: 1.6 });
  };
  m.customProgramCacheKey = () => ['std', ruv, met, pas, trama, !!o.flatShading].join(); return m;
}

const QUADRO = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadro = m => { const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s; };

/** Angoli scuri (AO) e nebbia con i raggi: letti dalla profondità, a metà risoluzione, poi stesi sull'immagine. */
export class Aria {
  constructor(sole, tocco) {
    this.sole = sole; this.k = tocco ? 0.4 : 0.5; this.t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = this.u = { ...luce, uT: comuni.uT, tD: { value: null }, tS: { value: null }, uSM: { value: sole.shadow.matrix }, uPI: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uVM: { value: new THREE.Matrix4() }, uDens: { value: 0.01 }, uPx: { value: new THREE.Vector2() }, uAO: { value: 1 }, uNe: { value: 1 } };
    this.a = quadro(new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: u, vertexShader: QUADRO,
      fragmentShader: `varying vec2 vU;uniform sampler2D tD;uniform sampler2DShadow tS;uniform mat4 uSM,uPI,uP,uVM;uniform vec3 uSl,uSc,uCa;uniform vec2 uPx;uniform float uT,uDens,uAO,uNe;${RUMORE}
      vec3 vista(vec2 u){vec4 p=uPI*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
      float sole(vec3 w){vec3 s=(uSM*vec4(w,1.)).xyz;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.||s.z<0.)return 1.;return texture(tS,vec3(s.xy,s.z-.0015));}
      void main(){vec3 p=vista(vU);float D=length(p);float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float ao=1.;if(uAO>0.&&D<70.){ // quanto sono chiusi i dintorni
       vec3 r=vista(vU+vec2(uPx.x,0.)),l=vista(vU-vec2(uPx.x,0.)),a=vista(vU+vec2(0.,uPx.y)),b=vista(vU-vec2(0.,uPx.y));
       vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(a.z-p.z)<abs(b.z-p.z)?a-p:p-b;vec3 n=normalize(cross(dx,dy));
       float R=.75+D*.018,o=0.;vec2 rs=vec2(uP[0][0],uP[1][1])*.5*R/max(-p.z,.4);rs=min(rs,vec2(.22));
       for(int i=0;i<${tocco ? 8 : 12};i++){float q=(float(i)+ig)/${tocco ? 8 : 12}.,an=float(i)*2.399963+ig*6.2831;vec3 v=vista(vU+vec2(cos(an),sin(an))*rs*q)-p;float d2=dot(v,v);o+=max(0.,dot(v,n)/sqrt(d2+1e-4)-.12)*max(0.,1.-d2/(R*R*1.6));}
       ao=pow(clamp(1.-o/${tocco ? 8 : 12}.*2.3,0.,1.),1.35);ao=mix(1.,ao,uAO*(1.-smoothstep(40.,70.,D)));}
      vec3 cam=uVM[3].xyz,d=normalize(mat3(uVM)*p);float L=min(D,75.),st=L/${tocco ? '8' : '12'}.;vec3 S=vec3(0.);float T=1.;
      float c=dot(d,uSl),hg=.12/pow(1.36-1.12*c,1.5)+.06;vec3 amb=uCa*.8;
      if(uNe>0.){for(int i=0;i<${tocco ? 8 : 12};i++){vec3 w=cam+d*(float(i)+ig)*st;float n=vn(w.xz*.09+vec2(uT*.12,-uT*.05)+w.y*.11)*.65+vn(w.xz*.27+w.y*.3-uT*.09)*.35;
        float m=uDens*exp(-max(w.y+1.,0.)*.11)*(.25+1.7*smoothstep(.3,.8,n));float t=exp(-m*st);S+=T*(1.-t)*(amb+uSc*hg*2.6*sole(w));T*=t;}
       if(D>75.){float y0=cam.y+d.y*75.,l2=min(D,420.)-75.,k=max(abs(d.y)*.11,1e-3);float m=uDens*.85*exp(-max(y0+1.,0.)*.11)*(d.y>0.?(1.-exp(-l2*k))/k:l2);float t=exp(-m);S+=T*(1.-t)*(amb+uSc*hg*1.7);T*=t;}}
      gl_FragColor=vec4(S*uNe,mix(1.,T,uNe)*ao);}`,
    }));
    // stesa a piena risoluzione: ogni pixel prende nebbia e ombre solo da vicini alla sua stessa distanza, così i bordi restano netti
    const v = this.v = { tN: { value: this.t.texture }, tC: { value: null }, tD: u.tD, uPx: u.uPx, uK: { value: 0 }, uPI: u.uPI, uUn: { value: new THREE.Vector2() } };
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: v, vertexShader: QUADRO,
      fragmentShader: `varying vec2 vU;uniform sampler2D tN,tC,tD;uniform vec2 uPx,uUn;uniform float uK;uniform mat4 uPI;
      float lon(vec2 u){float z=textureLod(tD,u,0.).r*2.-1.;return min(400.,-(uPI[2][2]*z+uPI[3][2])/(uPI[2][3]*z+uPI[3][3]));}
      void main(){vec3 c=clamp(textureLod(tC,vU,0.).rgb,0.,48.);
      vec3 lo=vec3(48.),hi=vec3(0.);for(int i=0;i<9;i++)if(i!=4){vec3 q=clamp(textureLod(tC,vU+(vec2(i%3,i/3)-1.)*uUn,0.).rgb,0.,48.);lo=min(lo,q);hi=max(hi,q);}c=clamp(c,lo*.92,hi*1.08); // via i pixel isolati, neri o accesi
      if(uK>.5){float z=lon(vU),W=0.;vec4 s=vec4(0.);for(int i=0;i<9;i++){vec2 q=vU+(vec2(i%3,i/3)-1.)*uPx;float w=(exp(-abs(lon(q)-z)/(z*.03+.06))+1e-4);s+=textureLod(tN,q,0.)*w;W+=w;}s/=W;c=c*s.a+s.rgb;}
      gl_FragColor=vec4(c,1.);}` });
    this.b = quadro(m);
  }
  misura(w, h) { const a = Math.max(2, Math.round(w * this.k)), b = Math.max(2, Math.round(h * this.k)); this.t.setSize(a, b); this.v.uUn.value.set(1 / w, 1 / h); this.u.uPx.value.set(1 / a, 1 / b); }
  /** da: scena appena disegnata (con profondità) → a: immagine pulita, con nebbia e ombre se attiva. */
  stendi(ren, da, a, cam, attiva) {
    const u = this.u, v = this.v; attiva = attiva && !!this.sole.shadow.map; v.uK.value = attiva ? 1 : 0; v.tC.value = da.texture; u.tD.value = da.depthTexture;
    if (attiva) { u.tS.value = this.sole.shadow.map.depthTexture; u.uPI.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); u.uVM.value.copy(cam.matrixWorld); ren.setRenderTarget(this.t); ren.render(this.a, camQ); }
    ren.setRenderTarget(a); ren.render(this.b, camQ);
  }
}

/** Riflesso piano: il mondo disegnato una seconda volta, capovolto sotto il pelo dell'acqua. */
export const specchio = { tR: { value: null }, uTM: { value: new THREE.Matrix4() }, uRq: { value: 0 } };
export class Riflesso {
  constructor() { this.t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.c = new THREE.PerspectiveCamera(); specchio.tR.value = this.t.texture; }
  misura(w, h) { this.t.setSize(w, h); }
  disegna(ren, scena, cam, y) {
    const c = this.c, M = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), pos = cam.position.clone().applyMatrix4(M), gu = cam.position.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)).applyMatrix4(M);
    c.position.copy(pos); c.up.set(0, 1, 0).applyQuaternion(cam.quaternion); c.up.y *= -1; c.up.negate(); c.lookAt(gu); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    specchio.uTM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // il piano vicino coincide con l'acqua: niente di ciò che sta sotto entra nel riflesso
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y - 0.05, 0)).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const a = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(this.t); ren.clear(); ren.render(scena, c); ren.shadowMap.autoUpdate = a;
  }
}
