// Motore: cubetti con spigoli smussati, luce calcolata, sfocato di profondita', bagliori
import * as THREE from 'three';
export {THREE};
export const W=1080,H=1920;
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const out=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p), inn=(a,b,x,p=3)=>Math.pow(cl((x-a)/(b-a)),p);
export const back=(a,b,x)=>{x=cl((x-a)/(b-a))-1;return x*x*(2.7*x+1.7)+1};
export const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const V3=(...a)=>new THREE.Vector3(...a);
export const lerp3=(a,b,t)=>V3(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t));

export const luci=()=>({uTime:{value:0},uKey:{value:V3(-.55,.75,.75).normalize()},uKeyC:{value:V3(2.2,1.8,1.5)},uRim:{value:V3(.8,.35,-.6).normalize()},uRimC:{value:V3(.3,.8,1.6)},
 uAmb:{value:V3(.25,.28,.42)},uAmb2:{value:V3(.12,.07,.08)},uPL:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,1))},uPC:{value:[0,1,2,3].map(()=>V3())},uFog:{value:V3(.02,.01,.03)},uFogD:{value:.05},uFog0:{value:0}});
// trama: 0 = superfici lisce (primo video), 1 = pelle, stoffa, graffi e grana sui cubetti
export const trama={value:0};
const VS=`
attribute vec3 iPos,iCol,iData; attribute vec4 iRot;
uniform float uSize,uTime,uEsp,uPulse,uRiv,uChiudi,uGonfia; uniform vec3 uCen;
varying vec3 vC,vN,vW,vL,vF; varying vec3 vD; varying float vR,vZ,vId; varying vec3 vP; uniform float uTrama; uniform float uJaw,uSorriso,uCapelli,uOcchioS,uBrowA; uniform vec2 uBrow;
float h1(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
vec3 rot(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
void main(){
  float r=h1(iPos); vR=r; vC=pow(iCol,vec3(1.5)); vP=iPos; vD=iData; float k=iData.z; float sc=1.;
  vec3 p=iPos; vec3 q=position; vec3 n=normal;
  #ifdef SCIAME
    sc=iRot.w; float an=iRot.x; vec3 ax=normalize(vec3(sin(iRot.y),cos(iRot.y),sin(iRot.y*2.3)+.01)); q=rot(q,ax,an); n=rot(n,ax,an);
  #else
  if(k>8.5&&k<9.5){ vec3 d=p-vec3(.15,-.5,0.); float w=uPulse; p+=d*w*(.085)*(1.+.5*sin(p.y*3.)); }
  if(k>19.&&k<22.){ float a=k-20.; float g=smoothstep(a-.02,a+.05,uRiv); sc*=g; p.y+=(1.-g)*.5; p+=.035*sin(p.yxz*4.+uTime*3.); }
  if(k>29.5&&k<34.5){ float sx=sign(p.x),ax=abs(p.x);
    if(k<30.5||k>33.5){ float s=smoothstep(.17,.52,ax),lo=mix(-.476,-.80,s),hi=mix(-.462,-.12,s); float w=(k>33.5?1.:1.-smoothstep(lo,hi,p.y))*smoothstep(-.35,.25,p.z);
      float a=uJaw*.62*w,y=p.y+.10,z=p.z+.10; p.y=-.10+y*cos(a)-z*sin(a); p.z=-.10+z*cos(a)+y*sin(a); sc*=1.+1.1*uJaw*w*(1.-w)*4.*step(.17,ax);
      float g=exp(-(pow(ax-.24,2.)+pow(iPos.y+.46,2.)*1.4)/.022); p.y+=g*.10*uSorriso; p.x+=sx*g*.05*uSorriso; float gg=exp(-(pow(ax-.42,2.)+pow(iPos.y+.18,2.))/.03); p.z+=gg*.05*max(uSorriso,0.); p.x*=1.-.10*uJaw*w; if(k>33.5)sc*=smoothstep(.22,.6,uJaw); }
    else if(k<31.5){ vec3 e=vec3(sx*.275,.055,.585); p=e+(p-e)*uOcchioS; sc*=uOcchioS; }
    else if(k<32.5){ p.y+=(sx<0.?uBrow.x:uBrow.y)+uBrowA*(ax-.28); p.z+=.02; }
    else { float t=max(p.y-.62,0.); p+=normalize(vec3(p.x*.9,1.,p.z*.6-.1))*uCapelli*t*(.45+1.1*fract(sin(floor(p.x*5.)*12.9+floor(p.z*5.)*78.2)*437.5)); sc*=1.+uCapelli*t*3.2; } }
  p+=uGonfia*normalize(p-uCen+1e-4)*(.5+r);
  if(uEsp>0.){ vec3 d=normalize(p-uCen+vec3(r-.5,h1(iPos.zxy)-.5,h1(iPos.yzx)-.5)*.9); float e=uEsp*(.35+1.4*r*r+.4*r); p+=d*e; p.y-=uEsp*uEsp*.05; q=rot(q,normalize(vec3(r,.4,1.-r)),uEsp*(r*9.)); n=rot(n,normalize(vec3(r,.4,1.-r)),uEsp*(r*9.)); }
  sc*=1.-uChiudi*smoothstep(r-.05,r+.05,uChiudi*1.1);
  #endif
  #ifdef SCIAME
  vId=fract(float(gl_InstanceID)*.61803)*31.;
  #else
  vId=r*31.; if(k<30.5||k>32.5){ float m=k>29.5&&k<31.?.35:1.; sc*=1.+uTrama*m*(h1(iPos.zxy)-.35)*.5; p+=uTrama*m*uSize*.55*(vec3(r,h1(iPos.yzx),h1(iPos.zxy+3.))-.5); }
  #endif
  vL=position*2.; vF=normal;
  vec4 w=modelMatrix*vec4(p+q*uSize*sc,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  vec4 mv=viewMatrix*w; vZ=-mv.z; gl_Position=projectionMatrix*mv;
}`;
const FS=`
precision highp float;
uniform vec3 uKey,uKeyC,uRim,uRimC,uAmb,uAmb2,uFog,uTinta; uniform float uTime,uFogD,uFog0,uOcchi,uBrace,uCaldo,uEmis,uPalp,uPulse,uTintaK; uniform vec3 uOcchiC; uniform vec4 uPL[4]; uniform vec3 uPC[4];
varying vec3 vC,vN,vW,vL,vF,vD,vP; varying float vR,vZ,vId; uniform float uTrama,uMat; uniform vec2 uGaze,uPalpe; uniform float uBassa,uPup; uniform vec3 uPresa,uIride,uPelle;
float hh(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 a=abs(vL)*(1.-abs(vF)); float e=max(a.x,max(a.y,a.z)); float bev=smoothstep(.70,1.,e);
  vec3 t=vL*(1.-abs(vF)); t*=step(.70,abs(t));
  vec3 n=normalize(vN+ (dot(t,t)>0.? normalize(t)*bev*.85:vec3(0.)));
  vec3 v=normalize(cameraPosition-vW); float k=vD.z; vec3 c=vC; float ao=vD.x;
  if(uPalp>0.&&k>.5&&k<4.5&&vW.y>mix(.25,-.1,uPalp)) {c=vec3(.62,.36,.25);k=0.;}
  float occ=0.; if(k>30.5&&k<31.5){ float sx=sign(vP.x); vec2 q=vP.xy-vec2(sx*.275,.055); float ap=sx<0.?uPalpe.x:uPalpe.y; float su=-.135+.285*ap-.9*q.x*q.x,gi=-.165+.13*uBassa+.6*q.x*q.x; vec2 g=q-uGaze*vec2(.085,.07); float ri=length(g);
    c=vec3(.93,.92,.88); if(ri<.098){occ=.35+.65*smoothstep(.03,.098,ri);if(ri<uPup)occ=0.;}else occ=.10; if(ri<.098)c=uIride*(.7+.6*smoothstep(.03,.098,ri)); if(ri<uPup)c=vec3(.01); if(length(g-vec2(-.032,.038))<.024)c=vec3(1.5);
    if(q.y>su-.022&&q.y<su+.012)c=vec3(.035,.015,.012); else if(q.y>=su||q.y<gi)c=uPelle; if(q.y>su-.022||q.y<gi)occ=0.; }
  float lus=1.;
  if(uTrama>0.&&!(k>30.5&&k<31.5)){
    #ifndef SCIAME
    vec3 P=vP; float n1=vn(P*4.5),n2=vn(P*17.+3.),n3=vn(P*43.);
    if(k>29.5&&k<30.5){ c*=1.+uTrama*((n1-.5)*.30+(n2-.5)*.22); c=mix(c,c*vec3(1.12,.80,.74),uTrama*smoothstep(.50,.85,n1)*.7); c*=1.-uTrama*.38*smoothstep(.66,.80,n3); c=mix(c,c*vec3(.62,.44,.36),uTrama*smoothstep(.80,.88,vn(P*23.+9.))*step(-.25,P.y)*.8); lus=.6+1.3*n2; }
    else if(k>32.5&&k<33.5){ float st=vn(vec3(P.x*30.,P.y*5.,P.z*30.)); c*=1.+uTrama*(st-.45)*1.5; lus=.4+2.*st; }
    else if(uMat>.5&&uMat<1.5){ float x=P.x*13.+sin(P.y*3.)*.3,y=P.y*17.; float v=abs(fract(x)-.5)*2.; float m=fract(y+v*.9); c*=1.+uTrama*(.55*smoothstep(.0,.5,m)*smoothstep(1.,.6,m)-.38*step(.86,v)-.10+(n2-.5)*.35); }
    else if(uMat>1.5&&uMat<2.5){ float g=vn(vec3(P.x*3.,P.y*46.,P.z*3.)); c*=1.+uTrama*((g-.5)*.8+(n1-.5)*.4); lus=.5+1.6*g; }
    else { c*=1.+uTrama*((n1-.5)*.50+(n2-.5)*.50+(n3-.5)*.42); lus=.5+1.4*n2; }
    #endif
    float fw=max(max(fwidth(vL.x),fwidth(vL.y)),fwidth(vL.z)),fa=1.-smoothstep(.16,.55,fw);
    if(fa>0.){ vec3 g=vL*1.3+vId*vec3(3.1,5.7,2.3); float m=vn(g*1.4)*.55+vn(g*4.2)*.45; float gr=smoothstep(.055,.0,abs(vn(g*vec3(1.1,3.6,1.7)+5.)-.5)); c*=1.+uTrama*fa*((m-.5)*1.1-.34*gr); n=normalize(n+uTrama*fa*.75*(vec3(vn(g*3.1+1.7),vn(g*3.1+9.1),vn(g*3.1+4.3))-.5)); lus*=mix(1.,.4+1.3*m,fa); }
  }
  float seam=1.-.42*smoothstep(.86,1.,e);
  vec3 L=mix(uAmb2,uAmb,.5+.5*n.y)*ao;
  float kd=max(dot(n,uKey),0.); L+=uKeyC*kd*mix(.22,1.,vD.y)*mix(.6,1.,ao);
  float rd=max(dot(n,uRim),0.); float fr=pow(1.-max(dot(n,v),0.),2.); L+=uRimC*(rd*.9+fr*.35)*mix(.35,1.,ao);
  float glo=(k>5.5&&k<7.5)?1.:.22; vec3 S=vec3(0.);
  S+=uKeyC*pow(max(dot(n,normalize(uKey+v)),0.),36.)*glo*vD.y; S+=uRimC*pow(max(dot(n,normalize(uRim+v)),0.),20.)*glo*.8;
  for(int i=0;i<4;i++){ vec3 d=uPL[i].xyz-vW; float q=length(d); d/=q; float at=1./(1.+q*q/(uPL[i].w*uPL[i].w)); at*=at*1.0+.0; L+=uPC[i]*at*(max(dot(n,d),0.)*.85+.15)*mix(.5,1.,ao); S+=uPC[i]*at*pow(max(dot(n,normalize(d+v)),0.),24.)*glo; }
  vec3 o=c*L*seam+S*.35*seam*lus;
  if(k>.5&&k<1.5) o=mix(o,uOcchiC*(1.+1.2*bev),clamp(uOcchi,0.,1.))+uOcchiC*max(uOcchi-1.,0.)*2.;
  if(k>1.5&&k<2.5) o+=uOcchiC*max(uOcchi-1.,0.)*3.;
  if(k>2.5&&k<3.5) o+=uOcchiC*max(uOcchi-1.,0.)*.5;
  o+=uOcchiC*uOcchi*occ;
  if(k>6.5&&k<7.5) o+=c*(.22+.2*bev);
  if(k>7.5&&k<8.5){ float f=.55+.45*sin(uTime*7.*(.5+vR)+vR*40.); o+=mix(vec3(.75,.045,.004),vec3(2.6,.62,.06),f*f*vR)*uBrace*(.45+.9*bev); }
  if(k>9.5&&k<10.5) o+=c*(.55+1.5*bev);
  if(k>10.5&&k<11.5) o+=c*vec3(1.5,.45,.3)*uCaldo*(.4+.9*vR);
  if(k>34.5&&k<35.5) o+=c*(.16+.30*bev);
  if(k>35.5&&k<36.5) o+=uPresa*(.5+.5*bev);
  if(k>19.&&k<22.) { o+=c*c*.22+vec3(1.,.55,.12)*pow(fr,1.2)*.9+vec3(1.9,1.5,.9)*(pow(max(dot(n,normalize(uKey+v)),0.),34.)+.7*pow(max(dot(n,normalize(uRim+v)),0.),24.)); }
  #ifdef SCIAME
  o+=c*k;
  #endif
  o+=c*uEmis; o=mix(o,uTinta*(.3+dot(o,vec3(.33))),uTintaK);
  float f=1.-exp(-max(vZ-uFog0,0.)*uFogD); o=mix(o,uFog,f); gl_FragColor=vec4(o,1.);
}`;
const cubo=new THREE.BoxGeometry(1,1,1);
function mat(L,size,def){return new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,defines:def||{},uniforms:{...L,uSize:{value:size},uEsp:{value:0},uPulse:{value:0},uRiv:{value:0},uChiudi:{value:0},uGonfia:{value:0},uCen:{value:V3()},uOcchi:{value:0},uOcchiC:{value:V3(.25,1.5,2.6)},uBrace:{value:0},uCaldo:{value:0},uEmis:{value:0},uPalp:{value:0},uTinta:{value:V3(1,.1,.1)},uTintaK:{value:0},uTrama:trama,uMat:{value:0},...faccia()}})}
export function faccia(){return {uJaw:{value:0},uSorriso:{value:0},uCapelli:{value:0},uOcchioS:{value:1},uBrowA:{value:0},uBrow:{value:new THREE.Vector2()},uGaze:{value:new THREE.Vector2()},uPalpe:{value:new THREE.Vector2(1,1)},uBassa:{value:0},uPup:{value:.045},uPresa:{value:V3()},uIride:{value:V3(.10,.42,.55)},uPelle:{value:V3(.62,.27,.15)}}}
const dati={}; let indice;
export async function carica(){indice=await (await fetch('modelli/indice.json')).json();
  await Promise.all(Object.keys(indice).map(async n=>{const a=new Float32Array(await (await fetch(`modelli/${n}.bin`)).arrayBuffer());
    const b=new THREE.InstancedInterleavedBuffer(a,9,1);const g=new THREE.InstancedBufferGeometry();g.index=cubo.index;g.attributes={position:cubo.attributes.position,normal:cubo.attributes.normal};
    g.setAttribute('iPos',new THREE.InterleavedBufferAttribute(b,3,0));g.setAttribute('iCol',new THREE.InterleavedBufferAttribute(b,3,3));g.setAttribute('iData',new THREE.InterleavedBufferAttribute(b,3,6));g.instanceCount=indice[n].n;dati[n]=g;}))}
export function modello(nome,L){const m=new THREE.Mesh(dati[nome],mat(L,indice[nome].h));m.frustumCulled=false;m.u=m.material.uniforms;return m}
// sciame: cubetti sciolti comandati uno per uno
export class Sciame extends THREE.Mesh{
  constructor(n,L){const g=new THREE.InstancedBufferGeometry();g.index=cubo.index;g.setAttribute('position',cubo.attributes.position);g.setAttribute('normal',cubo.attributes.normal);
    const A=k=>new THREE.InstancedBufferAttribute(new Float32Array(n*k),k);const P=A(3),C=A(3),D=A(3),R=A(4);g.setAttribute('iPos',P);g.setAttribute('iCol',C);g.setAttribute('iData',D);g.setAttribute('iRot',R);g.instanceCount=n;
    super(g,mat(L,1,{SCIAME:1}));this.u=this.material.uniforms;this.n=n;this.P=P;this.C=C;this.D=D;this.R=R;this.frustumCulled=false}
  set(i,x,y,z,s,r,g,b,em=0,an=0,ax=i,ao=1){this.P.setXYZ(i,x,y,z);this.C.setXYZ(i,r,g,b);this.D.setXYZ(i,ao,1,em);this.R.setXYZW(i,an,ax,0,s)}
  fatto(){for(const a of [this.P,this.C,this.D,this.R])a.needsUpdate=true}
}
// --- resa finale
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2));const fcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const fsc=new THREE.Scene();fsc.add(fsq);fsq.frustumCulled=false;
const Q=(fs,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 u;'+fs});
export class Resa{
  constructor(canvas,scala){this.w=Math.round(W*scala);this.h=Math.round(H*scala);const R=this.R=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});R.setSize(this.w,this.h,false);R.outputColorSpace=THREE.LinearSRGBColorSpace;
    const rt=(d,o={})=>new THREE.WebGLRenderTarget(Math.ceil(this.w/d),Math.ceil(this.h/d),{type:THREE.HalfFloatType,...o});
    this.a=rt(1,{samples:4});this.a.depthTexture=new THREE.DepthTexture(this.w,this.h,THREE.FloatType);this.d=rt(2);this.b=[4,8,16,32].map(d=>[rt(d),rt(d)]);
    const T=()=>({value:null});
    this.mD=Q(`uniform sampler2D c,z;uniform float n,f,fu,ap,as;float L(vec2 p){float d=texture2D(z,p).x*2.-1.;return 2.*n*f/(f+n-d*(f-n));}
      float K(float q){return clamp((q-fu)/q*ap,-1.,1.);}
      void main(){float q0=L(u),c0=K(q0);vec4 s=vec4(0.);float R=.018;
       for(int i=0;i<34;i++){float r=sqrt((float(i)+.5)/34.);float a=float(i)*2.39996;vec2 o=vec2(cos(a)*as,sin(a))*r*R;vec2 p=u+o;float ck=K(L(p));float w=smoothstep(r-.15,r+.1,ck>c0+.05?min(abs(ck),abs(c0)+.02):abs(ck));vec3 t=min(texture2D(c,p).rgb,vec3(6.));w*=1.+dot(t,vec3(.15));s+=vec4(t*w,w);}
       vec3 b=min(texture2D(c,u).rgb,vec3(6.));gl_FragColor=vec4((s.rgb+b*.02)/(s.a+.02),max(abs(c0),clamp(s.a/20.,0.,1.)*step(.12,s.a/34.)*step(c0,.1)));}`,{c:T(),z:T(),n:{value:.05},f:{value:200},fu:{value:5},ap:{value:1},as:{value:1.78}});
    this.mB=Q('uniform sampler2D c;uniform vec2 d;uniform float so;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/10.);vec3 t=texture2D(c,u+d*float(i)).rgb;if(so>0.){t=min(t,vec3(8.));float l=max(t.r,max(t.g,t.b));t*=max(l-so,0.)/(l+.001);}s+=t*g;w+=g;}gl_FragColor=vec4(s/w,1.);}',{c:T(),d:{value:new THREE.Vector2()},so:{value:0}});
    this.mF=Q(`uniform sampler2D c,s,b0,b1,b2,b3;uniform float esp,bl,ra,ab,fl,vi,tm,sat,ombra;uniform vec3 fc;uniform vec2 ce;
      vec3 S(vec2 p){vec4 q=texture2D(s,p);return mix(texture2D(c,p).rgb,q.rgb,smoothstep(.10,.32,q.a));}
      void main(){vec2 d=u-ce;vec3 o;if(ra>.002){o=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);for(int i=0;i<14;i++){o+=S(ce+d*(1.-ra*(float(i)+j)/14.));}o/=14.;}
       else o=vec3(S(u-d*ab).r,S(u).g,S(u+d*ab).b);
       o+=bl*(texture2D(b0,u).rgb*.35+texture2D(b1,u).rgb*.40+texture2D(b2,u).rgb*.45+texture2D(b3,u).rgb*.40);
       float v=length((u-.5)*vec2(.95,1.05));o*=1.-vi*smoothstep(.28,.80,v);
       o*=esp;o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=clamp(o,0.,1.);float l=dot(o,vec3(.3,.6,.1));o=mix(vec3(l),o,sat);
       o=pow(o,vec3(1./2.2));o=mix(o,o*o*(3.-2.*o),.35);o+=(fract(sin(dot(gl_FragCoord.xy+tm*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;
       o=mix(o,fc,fl);gl_FragColor=vec4(o*ombra,1.);}`,{c:T(),s:T(),b0:T(),b1:T(),b2:T(),b3:T(),esp:{value:.8},bl:{value:.8},ra:{value:0},ab:{value:.004},fl:{value:0},vi:{value:.75},tm:{value:0},sat:{value:1.1},ombra:{value:1},fc:{value:V3(1,1,1)},ce:{value:new THREE.Vector2(.5,.5)}});
  }
  q(m,t){fsq.material=m;this.R.setRenderTarget(t);this.R.render(fsc,fcam)}
  disegna(sc,cam,o){const R=this.R;R.setRenderTarget(this.a);R.setClearColor(new THREE.Color(...o.sfondo),1);R.clear();R.render(sc,cam);
    const D=this.mD.uniforms;D.c.value=this.a.texture;D.z.value=this.a.depthTexture;D.n.value=cam.near;D.f.value=cam.far;D.fu.value=o.fuoco;D.ap.value=o.apertura;this.q(this.mD,this.d);
    let src=this.a.texture;const B=this.mB.uniforms;this.b.forEach(([x,y],i)=>{B.c.value=src;B.so.value=i?0:1.1;B.d.value.set(1/x.width,0);this.q(this.mB,x);B.so.value=0;B.c.value=x.texture;B.d.value.set(0,1/x.height);this.q(this.mB,y);src=y.texture});
    const F=this.mF.uniforms;F.c.value=this.a.texture;F.s.value=this.d.texture;this.b.forEach((b,i)=>F['b'+i].value=b[1].texture);
    F.esp.value=o.espo;F.bl.value=o.bagliore*.62;F.ra.value=o.radiale;F.ab.value=o.aberr;F.fl.value=o.lampo;F.fc.value.set(...o.lampoC);F.vi.value=o.vign;F.tm.value=o.t%7;F.sat.value=o.sat;F.ombra.value=o.ombra;F.ce.value.set(...o.centro);this.q(this.mF,null)}
}
