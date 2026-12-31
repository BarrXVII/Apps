// Il video sulla marijuana: chiave falsa, tempo fermo, ricordi persi, fame, cantiere, omini che affondano, frenata in ritardo. 170 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from '../motore.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=170,BEAT=60/BPM,BAR=4*BEAT,BATTUTE=25,DURATA=BATTUTE*BAR;
const TAU=Math.PI*2,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),colpo=b=>Math.exp(-((b*4)%1)*4.5);
const base=()=>({sfondo:[.008,.008,.02],fuoco:5,apertura:.8,bagliore:.7,espo:.80,su:230,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.85,sat:1.14,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])},nuovaCam=(f=30)=>new THREE.PerspectiveCamera(f,9/16,.03,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};
const luce=(L,k,r,a,a2,f,fd,f0)=>{L.uKeyC.value.set(...k);L.uRimC.value.set(...r);L.uAmb.value.set(...a);L.uAmb2.value.set(...a2);L.uFog.value.set(...f);L.uFogD.value=fd;L.uFog0.value=f0};
const VER=[.16,.95,.48],ARA=[1,.48,.10],LIL=[.66,.40,1];
const taglio=(o,b,en,c1,c2)=>{o.radiale+=.3*(1-out(0,.22,b))+.5*en;o.lampo=Math.max(o.lampo,.75*(1-ss(0,.12,b)),.8*inn(.7,1,en));o.lampoC=b<.5?c1:en>0?c2:o.lampoC;o.su*=1-en};
const dopo=(b,q,k)=>b>=q?Math.exp(-(b-q)*k):0;

// ---------- lui, in camera, davanti alla lampada di lava
function camera_(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=new Testa(L),cu=modello('cuffie',L),bu=modello('maglia',L),mu=new Sciame(1700,L),la=new Sciame(1500,L),fu=new Sciame(2600,L),po=new Sciame(160,L),col=new THREE.Group();
  col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);col.add(te);bu.u.uMat.value=1;S.add(col,cu,bu,mu,la,fu,po);cu.position.set(0,-.10,-.02);cu.scale.setScalar(1.08);
  {let k=0;for(let y=0;y<46;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.36,Y=(y-22.5)*.34,s=Math.floor((x+100)/3)%2,h=hash(k*3);mu.set(k++,X,Y,-4.4-.04*h,.345,...(s?[.13,.09,.20]:[.10,.07,.155]),0,0,1,.9)}
   for(let q=0;q<3;q++){const [cx,cy,w,h,c]=[[-1.35,1.9,5,7,[.55,.20,.10]],[1.75,2.5,5,5,[.12,.34,.36]],[1.6,.2,4,6,[.42,.30,.10]]][q];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const m=(x-(w-1)/2)**2+(y-(h-1)/2)**2<4;mu.set(k++,cx+(x-(w-1)/2)*.22,cy+(y-(h-1)/2)*.22,-4.1,.215,...(m?c.map(v=>Math.min(1,v*1.9)):c),0,0,1,.9)}}for(;k<1700;k++)mu.set(k,0,-60,0,0,0,0,0);mu.fatto()}
  const FACCIA=[],LX=-1.42,LY=-.55;
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,fumo=0,en=0,ros=.85,sp=0;
    if(!fin){
      // 0..4: soffia fuori il fumo, ride, poi si perde; ci si tuffa nella nuvola
      const sof=ss(0,.15,b)*(1-ss(.75,1.0,b)),rid=ss(1.35,1.5,b)*(1-ss(2.3,2.5,b)),per=ss(2.4,2.7,b),se=Math.sin(b*TAU*4);
      e=faccia_(['sonno',1],['felice',rid*.75],['sonno',per*.4]);e.hair=0;e.eye=1;e.open=mix(.42,.50,rid)-.10*per+.04*Math.sin(t*2);e.low=mix(.5,.7,rid);e.jaw=mix(.10,.42,sof)+rid*(.16+.20*Math.max(0,se));e.smile=mix(-.1,1.15,rid)*(1-sof)-.1*per;e.gx=per*.8*Math.sin(b*3.2);e.gy=.25*per;e.pup=.050;if((b>1.1&&b<1.2)||(b>2.72&&b<2.92))e.open=.03;
      rx=-.10*sof+.03+rid*.05*se-.10*per;ry=-.12+.24*ss(0,3.4,b);rz=.07*Math.sin(b*1.6)+.10*per;fumo=1;en=inn(3.2,4,b,2.6);
      const vic=out(0,.55,b,4);pos=V(mix(.3,mix(.45,-.35,ss(.5,3.3,b)),vic),mix(-.35,.0,vic),mix(2.6,mix(8.3,7.3,ss(.6,3.3,b)),vic));mira=V(0,mix(-.3,.12,vic),.3);pos.lerp(V(0,-.35,2.2),en);
      o.fuoco=mix(pos.z-.75,1.2,en);o.radiale=.22*(1-out(0,.4,b))+.35*en+.05*p*rid;o.su=250*(1-en);o.lampo=.95*inn(.72,1,en);o.lampoC=[.10,.34,.20];o.sat=1.15;
    }else{
      // 0..4: rallenta, rallenta, si ferma
      sp=ss(1.6,2.1,b);const lt=b<2?b:2+.35*(1-Math.exp(-(b-2)*1.4));
      e=faccia_(['sonno',1],['dorme',.35*ss(.6,2,b)]);e.hair=0;e.eye=1;e.open=mix(.42,.22,ss(0,2,b));e.low=.6;e.jaw=.16+.05*Math.sin(lt*7);e.smile=-.2;e.gx=.25*Math.sin(lt*2);e.gy=-.1;e.pup=.05;
      rx=.02+.16*ss(0,2.2,b);ry=.12-.22*ss(0,3.6,b);rz=.06*Math.sin(lt*1.8)+.05;const z=mix(3.0,8.1,out(0,.8,b,4))-1.0*ss(1,4,b);pos=V(mix(-.5,.3,ss(0,4,b)),.02,z);mira=V(0,.06,.3);o.fuoco=z-.75;o.radiale=.35*(1-out(0,.3,b));o.sat=mix(1.1,.45,sp);o.ombra=1-ss(3.86,4,b);o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;fumo=.35;
    }
    te.volto(e);const u=te.m[0].u;u.uOcchi.value=ros;u.uOcchiC.value.set(2.6,.10,.06);u.uIride.value.set(.10,.22,.10);u.uPelle.value.set(.46,.20,.13);col.rotation.set(rx,ry,rz);bu.rotation.set(0,ry*.2,rz*.15);cu.rotation.set(0,ry*.25,rz*.2);
    const T=fin?(b<2?t:(21+2)*BAR+(1-Math.exp(-(b-2)*1.4))*.35*BAR):t;
    // lampada: bolle calde che salgono
    for(let i=0;i<1500;i++){if(i<1100){const j=i%6,f=(hash(j*3)+T*.13*(1+.5*hash(j)))%1,cy=LY-1.05+2.3*Math.sin(f*PI),r=(.17+.13*hash(j*7))*(1+.2*Math.sin(T*2+j)),a=hash(i)*TAU,z=hash(i*5)*2-1,q=Math.sqrt(1-z*z),w=.42-.10*Math.abs(cy-LY);la.set(i,LX+Math.max(-w,Math.min(w,Math.sin(T*.7+j*2)*.16+Math.cos(a)*q*r)),cy+Math.sin(a)*q*r*1.25,-2.3+z*r,.085,...ARA,1.5+.8*p*(1-sp),a,i)}else{const g=i-1100,a=g*2.4,up=g<200,q=g%200/200;la.set(i,LX+Math.cos(a)*(.50-.20*q),up?LY-1.30-q*.62:LY+1.28+q*.34,-2.3+Math.sin(a)*(.50-.20*q),.10,.55,.50,.60,.05,a,0)}}la.fatto();
    for(let i=0;i<2600;i++){const f=fin?(hash(i)+T*.05)%1:0;if(!fin){const n=hash(i)*.95,d=b-n;if(d<0){fu.set(i,0,-50,0,0,0,0,0);continue}const v=1-Math.exp(-d*2.2),a=hash(i*3)*TAU,r=(.08+1.35*hash(i*5))*v+.25*d*hash(i*7),gon=1+1.6*en;fu.set(i,Math.cos(a)*r*1.05*gon+.10*Math.sin(t+i),-.52+.10*v+Math.sin(a)*r*.75*gon-.12*d+.05*Math.sin(t*1.3+i*2),.95+v*(.9+1.5*hash(i*9))-.10*d+en*.3,(.022+.060*hash(i*11)*v)*(i%3?.75:1)*(1-ss(.35,1.15,d)*(i%9?1:.45)+1.9*ss(3.0,3.8,b)*hash(i*13)),...(i%5?[.50,.60,.56]:VER),i%5?.05:.35,t*.6+i,i,.7+.3*hash(i))}else fu.set(i,(hash(i*3)-.5)*5,-3+f*7,-1.8+hash(i*5)*3.2*(Math.abs((hash(i*3)-.5)*5)>1.1?1:-.2),(.02+.05*hash(i*7))*(i%3?0:1)*Math.sin(f*PI),.45,.52,.50,.05,T*.5+i,i)}fu.fatto();
    for(let i=0;i<160;i++)po.set(i,(hash(i)-.5)*6+Math.sin(T*.4+i)*.3,(hash(i*3)-.5)*7,-3+hash(i*7)*5,.012+.016*hash(i*9),1,.8,.5,.25,T+i);po.fatto();
    const k=1-.75*sp;punto(L,0,[LX,LY+.3,-1.6],[(5+1.6*p)*k,(2+.6*p)*k,.4*k],1.9);punto(L,1,[2.3,.4,1.3],[1.3*k,.6*k,2.8*k],1.9);punto(L,2,[-2.3,-.6,1.9],[2.2*k,.9*k,.25*k],1.6);punto(L,3,[0,-.4,2.6],fin?[.1,.3,.2]:[.2,1.1,.6],1.3);
    luce(L,[1.30*mix(1,.6,sp),1.12*mix(1,.65,sp),1.05*mix(1,.8,sp)],[1.3*k,.6*k,2.0*k],[.18,.15,.26],[.13,.07,.07],[.016,.012,.026],.03,8);L.uKey.value.set(.5,.65,.75).normalize();o.sfondo=[.012,.008,.020];o.apertura=.95;cam.position.copy(pos);cam.lookAt(mira);cam.rotateZ(.035*Math.sin(b*1.4)*(1-sp));scossa(cam,t,fin?0:.004*p);
  }}}

// ---------- la chiave falsa
function chiave(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ch=modello('chiave',L),nu=new Sciame(3000,L),sc=new Sciame(900,L);S.add(ch,nu,sc);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),r=ss(.98,1.05,b),en=inn(1.68,2,b),sp=dopo(b,1,4);L.uTime.value=t;ch.scale.setScalar(1.02*back(-.12,.18,b)*(1+.05*p));ch.rotation.set(.12*Math.sin(t*1.4),mix(-1.1,.9,b/2)+TAU*out(.95,1.35,b),.22*Math.sin(b*PI)+.15);ch.position.set(0,.25,0);ch.u.uGonfia.value=.05*sp*Math.sin(t*60);
    for(let i=0;i<3000;i++){const l=i%5,a=hash(i)*TAU+t*(.35-.05*l),R=2.1+l*.75+.5*hash(i*3)-1.6*0,y=-3.6+l*.35+1.0*hash(i*5)+.25*Math.sin(a*3+t*2),su=i%2?1:-1;nu.set(i,Math.cos(a)*R,su>0?y:-y+1.2,Math.sin(a)*R-.5,(.07+.20*hash(i*7))*(1+.10*p),...(r>.5?[.34,.20,.42]:[.18,.36,.28]).map(c=>c*(.6+.6*hash(i*9))),hash(i*11)<.06?1.4+p:.03,t*.4+i,i,.5+.5*hash(i))}nu.fatto();
    for(let i=0;i<900;i++){const ph=(b*4+hash(i)*.3)%1,n=Math.floor(b*4+hash(i)*.3),h=j=>hash(i*7.3+n*91+j),a=h(1)*TAU,v=.5+(1+2.6*h(3)*h(3))*(1-Math.pow(1-ph,2.4));sc.set(i,Math.cos(a)*v,.25+Math.sin(a)*v*1.2,(h(2)-.5)*2*v,(.025+.06*h(4))*(1-ph),...(h(5)<.3?ARA:r>.5?LIL:VER),2.6*(1-ph),ph*8,i)}sc.fatto();
    punto(L,0,[0,.4,2.0],r>.5?[2.2+p,.8,3+1.5*p]:[.6,2.6+1.6*p,1.3],1.7);punto(L,1,[-2.4,2.2,1],[3,1.3,.3],2);punto(L,2,[2.4,-1.6,1],r>.5?[2,.6,3]:[.3,2.2,1.4],2);punto(L,3,[0,0,-2.5],[1.4,1.0,2.6],2.4);
    luce(L,[1.35,1.3,1.2],[1.0,1.2,2.2],[.16,.19,.20],[.10,.07,.08],[.010,.020,.018],.06,10);o.sfondo=r>.5?[.016,.007,.024]:[.006,.018,.013];const a=mix(.30,-.30,b/2);cam.position.set(Math.sin(a)*11,mix(1.8,-1.2,b/2),Math.cos(a)*mix(14.5,11.6,out(0,.7,b)));cam.position.lerp(V(0,.3,1.0),en);cam.lookAt(0,.05,0);cam.rotateZ(mix(.16,-.16,b/2));scossa(cam,t,.012*p+.09*sp);
    o.fuoco=Math.max(.6,cam.position.length()-.3);o.aberr=.004+.018*sp;o.radiale=.05*p+.12*sp;o.lampo=.4*dopo(b,1,20);taglio(o,b,en,[.10,.34,.20],ARA);if(b>.5&&b<1.6)o.lampoC=LIL;
  }}}

// ---------- la serratura: la chiave entra, gira, la porta si apre
function serratura(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),po=new THREE.Group(),se=modello('serratura',L),ch=modello('chiave',L),as=new Sciame(1500,L),lu=new Sciame(2200,L),an=new Sciame(400,L);po.add(se,as);se.position.set(2.5,0,.25);se.scale.setScalar(.95);po.position.set(-2.5,0,0);S.add(po,ch,lu,an);
  {let k=0;for(let y=0;y<50;y++)for(let x=0;x<30;x++){const X=(x-6)*.36,Y=(y-24.5)*.30,v=x%5==0,h=hash(k*3);as.set(k++,X,Y,-.35-(v?.12:0)-.03*h,.35,...(v?[.10,.05,.07]:[.34+.10*h,.17+.05*h,.12]),0,0,1,.9)}as.fatto()}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.62,2,b),ent=inn(.05,.5,b,2),gi=back(.75,.95,b)*.5+back(1.0,1.15,b)*.5,ap=inn(1.2,1.8,b,2),u=Math.max(dopo(b,.5,9),dopo(b,.75,9),dopo(b,1,9)),u2=dopo(b,1.25,5);L.uTime.value=t;po.rotation.y=-1.35*ap;
    ch.visible=ap<.95;ch.scale.setScalar(.80);ch.position.set(0,.22,mix(5.2,1.35,ent));ch.rotation.set(-PI/2,PI*.5*gi,0,'XYZ');ch.rotation.order='XYZ';if(ap>0){const a=-1.35*ap;ch.position.set(-2.5+Math.cos(a)*2.5+Math.sin(a)*1.35,.22,-Math.sin(a)*2.5+Math.cos(a)*1.35);ch.rotation.set(-PI/2,PI*.5,0)}
    for(let i=0;i<2200;i++){const f=(hash(i)+t*(.5+.7*hash(i*3)))%1,a=hash(i*5)*TAU,r=(.4+3.2*hash(i*7));lu.set(i,Math.cos(a)*r*(1+f),Math.sin(a)*r*1.6*(1+f*.6),-7+f*(3+11*ap)*ap-(1-ap)*.5,(.06+.12*hash(i*9))*(ap>.02?1:0)*ss(0,.1,f),...(i%3?ARA:i%2?LIL:VER),2.4,t*4+i,i)}lu.fatto();
    for(let i=0;i<400;i++){const n=b>1?1:b>.75?.75:.5,g=(b-n)*BAR,a=hash(i+n*77)*TAU,v=1.2+5*hash(i*3);an.set(i,Math.cos(a)*(.4+v*g),.2+Math.sin(a)*(.4+v*g)-3*g*g,.7+3*hash(i*5)*g,(g>0&&g<.6&&b<1.3?1:0)*.08*(1-g/.6)*(.3+hash(i*7)),...(i%2?ARA:[1,.85,.5]),3*(1-g/.6),g*9+i,i)}an.fatto();
    punto(L,0,[-1.8,2.2,2.4],[2.6+p,1.4+.5*p,.5],2.4);punto(L,1,[1.8,-1.4,2.4],[.5,1.8+p,1.0],2);punto(L,2,[0,.2,1.6],[1+4*u,.7+2.6*u,.3+u],1.4);punto(L,3,[0,0,-2.2],[9*ap,4.6*ap,2.4*ap],3.4);
    luce(L,[1.15,1.05,1.1],[.9,.6,1.8],[.16,.13,.22],[.10,.06,.07],[.014,.009,.020],.05,14);L.uKey.value.set(-.5,.65,.7).normalize();o.sfondo=[.05*ap+.008,.02*ap+.005,.012];const a=mix(.62,-.05,ss(0,1.5,b));cam.position.set(Math.sin(a)*13,mix(-1.6,.6,b/2),Math.cos(a)*mix(17.5,14.5,out(0,.8,b)));cam.position.lerp(V(.6,0,-1),en);cam.lookAt(.1,.0,0);if(en>.9)cam.lookAt(.6,0,-6);cam.rotateZ(mix(-.10,.08,b/2));scossa(cam,t,.01*p+.10*u+.10*u2);
    o.fuoco=Math.max(1,cam.position.length()-.6);o.radiale=.08*u+.10*u2;o.aberr=.004+.012*u;o.lampo=.3*dopo(b,1.25,14);taglio(o,b,en,ARA,ARA);o.lampoC=b<.5?ARA:[1,.7,.35];
  }}}

// ---------- la clessidra: i granelli restano a mezz'aria
function clessidra(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),cl_=modello('clessidra',L),sa=new Sciame(5200,L),gr=new Sciame(700,L),st=new Sciame(900,L),g=new THREE.Group();g.add(cl_,sa,gr);S.add(g,st);
  const TT=b=>b<1?b-.42*b*b:.58+.02*(1-Math.exp(-(b-1)*3)),prof=y=>Math.max(.02,.05+.90*Math.pow(cl(Math.abs(y)/2),.62)*Math.pow(cl((2.35-Math.abs(y))*2.4),.35));
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),T=TT(b),fer=ss(.7,1.05,b),liv=1.35-T*1.5,giu=-2.05+T*1.7;L.uTime.value=t;let k=0;g.rotation.z=.05*Math.sin(b*PI)*(1-fer)+PI*(1-back(-.05,.30,b));
    for(let i=0;i<5200;i++){const s=i%2,y0=hash(i*3);let y,r;if(s){y=.12+(liv-.12)*y0;r=prof(y)*.94*Math.pow(hash(i*5),.35);y-=.35*(1-r/prof(y))*cl(y)*(y0>.8?1:0)}else{y=-2.05+(giu+2.05)*y0;r=prof(y)*.94*Math.pow(hash(i*5),.35);y+=.55*(1-r/Math.max(.1,prof(y)))*(y0>.75?1:0)}const a=PI+hash(i*7)*PI;sa.set(i,Math.cos(a)*r,y,Math.sin(a)*r*.98,.075+.03*hash(i*9),1,mix(.42,.70,hash(i*11)),mix(.10,.28,hash(i*13)),hash(i*15)<.10?.9+p*(1-fer):.10,i,i,.55+.45*hash(i))}sa.fatto();
    for(let i=0;i<700;i++){const f=(hash(i)+T*4.2)%1,sp=fer*(.05+.24*hash(i*3)),a=hash(i*5)*TAU+t*.3*fer;gr.set(i,Math.cos(a)*(.05+sp),.10-f*(1.95+giu*-.05),-.10-Math.abs(Math.sin(a))*(.05+sp),mix(.05,.085,fer)*(.7+.6*hash(i*7)),1,.66,.22,1.0+1.6*fer*(.5+.5*Math.sin(t*1.6+i)),t*.7*fer+i+f*9,i)}gr.fatto();
    for(let i=0;i<900;i++){const a=hash(i)*TAU,R=2.6+4.5*hash(i*3),y=(hash(i*5)-.5)*12-T*5*(.3+hash(i*7));st.set(i,Math.cos(a+T*.8)*R,((y+60)%12)-6,Math.sin(a+T*.8)*R-1,.03+.10*hash(i*9)*hash(i*9),...(i%3?LIL:ARA),i%4?.15:1.8,T*8+i,i)}st.fatto();
    punto(L,0,[0,.1,1.4],[2.6+1.4*p*(1-fer),1.5+.7*p*(1-fer),.4],1.5);punto(L,1,[-2.6,2.2,1.6],[1.4,.8,3.0],2.2);punto(L,2,[2.6,-1.8,1.6],[.3,1.7,1.2],2.2);punto(L,3,[0,-1.4,1.6],[2.4,1.2,.3],1.6);
    luce(L,[1.15,1.0,1.05],[1.0,.7,2.4],[.16,.13,.26],[.12,.07,.06],[.018,.010,.036],.05,12);o.sfondo=mix(0,1,fer)>.5?[.010,.007,.030]:[.018,.010,.030];const a=mix(-.60,.10,out(0,1,b))+.42*ss(.8,2,b);cam.position.set(Math.sin(a)*14,mix(2.6,-.3,b/2),Math.cos(a)*mix(17.5,14.2,out(0,.8,b))-1.0*ss(1,1.8,b));cam.position.lerp(V(0,-.5,.8),en);cam.lookAt(0,-.05,0);cam.rotateZ(mix(.12,-.10,b/2));scossa(cam,t,.012*p*(1-fer));
    o.fuoco=Math.max(.5,cam.position.length()-.3);o.radiale=.04*p*(1-fer);taglio(o,b,en,ARA,[.9,.85,.7]);
  }}}

// ---------- la cassetta dei ricordi: il nastro esce e si aggroviglia
function cassetta(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ca=modello('cassetta',L),r1=modello('rocchetto',L),r2=modello('rocchetto',L),bo=new Sciame(1100,L),na=new Sciame(4600,L),pe=new Sciame(260,L),g=new THREE.Group();r1.position.set(-.78,.10,0);r2.position.set(.78,.10,0);g.add(ca,r1,r2,bo);S.add(g,na,pe);
  const curva=(u,j)=>{const a=u*13+j*1.9,R=.7+2.1*u;return [Math.sin(a*1.1+j)*R*.62+.5*Math.sin(u*31+j*3)*u,-.35-3.3*Math.pow(u,1.1)+Math.sin(a*1.7+j*2)*.55*u,.55+Math.cos(a*1.3)*R*.42+.4*u]};
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),ro=ss(.45,.55,b),fu=ss(.5,1.75,b),u0=dopo(b,.5,6),giro=t*(6+16*ro);L.uTime.value=t;g.position.set(.03*Math.sin(t*70)*u0,1.15+.05*Math.sin(t*3),0);g.rotation.set(.10+.12*ro*Math.sin(t*9)*.3,mix(-.45,.35,b/2),.10*Math.sin(b*PI)-.12*ro);g.scale.setScalar(.92*(1+.04*p));r1.rotation.z=giro;r2.rotation.z=giro*(ro?1.4:1);
    for(let i=0;i<1100;i++){const s=i%2?1:-1,R0=s<0?mix(.62,.34,fu):mix(.40,.33,fu),a=hash(i)*TAU,r=mix(.31,R0,Math.sqrt(hash(i*3)));const y=Math.sin(a)*r,x=Math.cos(a)*r;bo.set(i,s*.78+x,.10+y,.10*0-.02,Math.abs(y)<.34&&Math.abs(s*.78+x)<1.15?.055:0,.20,.10,.07,.06,a,0)}bo.fatto();
    for(let i=0;i<4600;i++){const j=i%4,q=Math.floor(i/4)/1150,v=q<fu*1.02,w=curva(q*fu,j),m=.05*Math.sin(t*8+q*20+j);const foto=Math.floor(q*46+j*3)%6==0;na.set(i,w[0]+m,1.05+w[1]*1.0+m,w[2]*.8,v?.088:0,...(foto?[[.95,.60,.22],[.35,.85,.75],[.85,.45,.95]][j%3]:[.62,.34,.20]),foto?.9*(1-ss(1.0,1.8,b))*(1+p)+.05:.16,q*40+t,j,.9)}na.fatto();
    // i ricordi: quadratini di luce che si staccano e svaniscono
    for(let i=0;i<260;i++){const n=.6+hash(i)*1.2,f=(b-n)*1.6,q=hash(i*3),w=curva(q*fu,i%4);pe.set(i,w[0]*(1+f*.6),1.05+w[1]+f*1.4,w[2]*.8+f,(f>0&&f<1?1:0)*.17*(1-f),...[ARA,[.35,.9,.8],LIL][i%3],2.2*(1-f),t*3+i,i)}pe.fatto();
    punto(L,0,[-1.6,2.6,2.2],[3.4+1.4*p,1.8,.6],2.2);punto(L,1,[2.2,.6,2.0],[.4,1.8+p,1.7],2.0);punto(L,2,[0,-1.6,2.4],[2.0,.9,2.6],2.2);punto(L,3,[0,1.2,1.8],[1.2+3*u0,1+2*u0,.8],1.6);
    luce(L,[1.3,1.2,1.15],[1.1,.8,2.2],[.18,.16,.25],[.12,.08,.09],[.012,.014,.026],.05,13);L.uKey.value.set(-.35,.7,.75).normalize();o.sfondo=[.008,.012,.022];const a=mix(.35,-.30,b/2);cam.position.set(Math.sin(a)*14,mix(2.4,-.2,b/2),Math.cos(a)*mix(15.5,17,ss(.4,1.5,b)));cam.position.lerp(V(0,1.0,1.1),en);cam.lookAt(0,mix(.7,-.35,ss(.4,1.4,b)),0);cam.rotateZ(mix(-.12,.12,b/2));scossa(cam,t,.012*p+.12*u0);
    o.fuoco=Math.max(.6,cam.position.length()-.8);o.radiale=.10*u0;o.aberr=.004+.012*ro*p;o.sat=mix(1.16,.7,ss(1.2,1.9,b));taglio(o,b,en,[.9,.85,.7],[1,.6,.2]);
  }}}

// ---------- la fame: il panino cresce a ogni colpo
function panino(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ST=['pane_sotto','insalata','carne','formaggio','pomodoro','carne','formaggio','insalata','pane_sopra'],AL=[.26,.16,.26,.11,.20,.26,.11,.16,.05],M=ST.map(n=>modello(n,L)),br=new Sciame(1100,L),pi=new Sciame(1300,L),bo=new Sciame(300,L);S.add(...M,br,pi,bo);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q=i=>.0+i*.125;L.uTime.value=t;let y=-2.0,urto=0;const sch=dopo(b,q(8)+.06,7);
    M.forEach((m,i)=>{const a=q(i),h=inn(a-.16,a+.05,b,2),pre=1-.10*dopo(b,a+.05,9)*Math.cos((b-a)*40);let s=0;for(let j=i+1;j<M.length;j++)s=Math.max(s,dopo(b,q(j)+.05,12));urto=Math.max(urto,dopo(b,a+.05,14));y+=AL[i]*1.18;m.visible=b>a-.16;m.position.set(0,y+(1-h)*7-.05*s-.12*sch*(i/8),0);m.rotation.y=i*.7+t*.9+(1-h)*5;m.rotation.x=(1-h)*.6;const g=1.0*(1+.03*p);m.scale.set(g*(1+.05*s),g*pre*1.15,g*(1+.05*s));y+=AL[i]*1.18});
    for(let i=0;i<1100;i++){const n=q(Math.floor(hash(i)*9))+.05,f=(b-n)*BAR,a=hash(i*3)*TAU,v=1.5+3.4*hash(i*5),yy=-1.8+(n/.125)*.42;br.set(i,Math.cos(a)*(1.4+v*f),yy+(1.5+3*hash(i*7))*f-6*f*f,Math.sin(a)*(1.4+v*f),(f>0&&f<1.0?1:0)*(.04+.08*hash(i*9)),...[[.95,.70,.35],[.35,.75,.20],[.95,.20,.12],[1,.70,.15]][i%4],.12,f*8+i,i)}br.fatto();
    for(let i=0;i<1300;i++){const r=2.7*Math.sqrt((i+.5)/1300),a=i*2.39996;pi.set(i,Math.cos(a)*r,-2.32+(r>2.35?.10*(r-2.35)*3:0)-.04*dopo(b,.05,8),Math.sin(a)*r,.17,...(r>2.5?ARA:[.80,.78,.84]),r>2.5?.7+.8*p:0,a,0)}pi.fatto();
    for(let i=0;i<300;i++){const f=(hash(i)+t*.22*(1+hash(i*3)))%1;bo.set(i,(hash(i*5)-.5)*2.6*(.5+f)+Math.sin(f*8+i)*.15,-1+f*5,(hash(i*7)-.5)*2,(.03+.08*f)*(1-f)*1.4,.55,.5,.5,.08,t+i,i)}bo.fatto();
    punto(L,0,[-2.6,2.6,2.4],[4.4+1.6*p,2.6+p,.8],2.6);punto(L,1,[2.8,0,2.2],[.4,2.0+p,1.0],2.2);punto(L,2,[0,-1.2,3.0],[2.6,1.3,.5],1.9);punto(L,3,[0,3.5,-2],[1.6,.9,3.2],3);
    luce(L,[1.6,1.4,1.15],[1.2,.8,2.0],[.19,.15,.19],[.13,.08,.06],[.022,.012,.014],.05,13);L.uKey.value.set(-.45,.75,.6).normalize();o.sfondo=[.020,.010,.013];const a=mix(-.5,.5,b/2);cam.position.set(Math.sin(a)*14,mix(1.0,4.2,b/2),Math.cos(a)*mix(13.5,16.6,ss(0,1.1,b)));cam.position.lerp(V(0,.4,1.5),en);cam.lookAt(0,mix(-1.1,-.2,ss(0,1,b)),0);cam.rotateZ(mix(.10,-.12,b/2));scossa(cam,t,.012*p+.07*urto+.08*sch);
    o.fuoco=Math.max(.6,cam.position.length()-1.5);o.radiale=.05*urto+.08*sch;o.aberr=.004+.008*urto;o.lampo=.22*dopo(b,q(8)+.05,16);taglio(o,b,en,[1,.6,.2],[.02,.02,.03]);if(b>.5&&b<1.6)o.lampoC=[1,.8,.4];
  }}}

// ---------- il cervello e' un cantiere fino ai 25 anni
function cantiere(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),MA=[],ma=new Sciame(4300,L),po=new Sciame(1500,L),gr=new Sciame(620,L),pi=new Sciame(1300,L);S.add(ma,po,gr,pi);
  // mattoni a forma di testa di profilo: si posano dal basso
  const te=(x,y)=>{const e=((x+.15)/1.55)**2+((y-1.05)/1.45)**2<1,v=x>-.9&&x<1.25-.25*Math.abs(y+.5)&&y>-1.15&&y<1,n=x>1.2&&x<1.68-.55*Math.abs(y-.35)&&y<.75&&y>-.05,c=x>-.75&&x<.42&&y>-2.3&&y<=-1;return e||v||n||c};
  for(let j=0;j<28;j++)for(let i=0;i<24;i++)for(let k=0;k<4;k++){const x=(i-11.5)*.155,y=-2.25+j*.175;if(te(x,y)&&MA.length<4300){const bordo=!te(x-.155,y)||!te(x+.155,y)||!te(x,y+.175)||k==0||k==3;if(bordo)MA.push([x+(j%2)*.03,y,(k-1.5)*.34,j,k])}}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.6,rot=ss(q0,q0+.05,b),f=(b-q0)*BAR,u=dopo(b,q0,5),cres=30*mix(.22,1,ss(0,1.35,b));L.uTime.value=t;let k=0;const VE=Math.sin(t*2);
    for(const [x,y,z,j,kk] of MA){const h=hash(k*3),d=cres-j-h*1.5,ok=d>0,e=ok?back(0,1,d*.7):0,ca=rot&&h<.55,g=Math.max(0,f-h*.25),storto=rot*(h>.55?1:0);ma.set(k++,x*1.05+(ca?(hash(k*7)-.5)*4*g:.05*storto*Math.sin(k)),y+(1-e)*1.6-(ca?4.5*g*g-1.0*g:.04*storto*Math.sin(k*3)),z+(ca?(1+3*hash(k*5))*g:.10*storto*Math.sin(k*5)),ok?.150*(.3+.7*Math.min(1,e)):0,...(rot&&h>.8?[.16,.13,.16]:[.80+.12*h,.34+.12*h,.18]),d<1.4&&ok&&!rot?1.3:.02,ca?g*7*h:.25*storto*h,k,.55+.45*h)}for(;k<4300;k++)ma.set(k,0,-60,0,0,0,0,0);ma.fatto();
    // ponteggio
    k=0;for(let s=0;s<2;s++)for(let i=0;i<5;i++)for(let j=0;j<60&&k<900;j++){const y=-2.5+j*.095,on=j<cres*2.1+4;po.set(k++,(i-2)*.95,y,s&&i>0&&i<4?-1.05:s?1.05:-1.05,on?.07:0,.85,.66,.18,.02,rot*.2*Math.sin(i+t*9)*u,2)}for(let r=0;r<6;r++)for(let i=0;i<100&&k<1500;i++){const y=-1.7+r*.95,on=y<-2.5+cres*.2+.3;po.set(k++,-1.9+i*.0385,y,r==0||r==5?1.05:-1.05,on?.062:0,...(i%12<6&&r%2?[.10,.10,.12]:[.90,.62,.14]),.02,0,1)}po.fatto();
    // gru
    k=0;const yb=3.05,an=.5*Math.sin(b*1.7)+rot*.6*Math.sin(t*5)*u;for(let i=0;i<620;i++){if(i<240){const j=i/4|0,s=i%4;gr.set(i,-2.35+(s%2-.5)*.22,-2.5+j*.095,-.9+((s>>1)-.5)*.22,.075,...VER.map(c=>c*.8+.1),.05,0,1)}else if(i<480){const q=(i-240)/240*4.6-.9;gr.set(i,-2.35+Math.cos(an)*q,yb+(i%2?.12:-.06),-.9+Math.sin(an)*q+(i%2)*.0,.08,...(Math.floor(q*3)%2?[.95,.92,.85]:VER),.08,an,1)}else{const q=2.6+.4*Math.sin(b*3),h=(i-480)/140,x=-2.35+Math.cos(an)*q,z=-.9+Math.sin(an)*q;if(i<560)gr.set(i,x+.15*VE*h,yb-h*3.0,z,.035,.7,.7,.7,.02);else{const c=i-560;gr.set(i,x+.09*VE+((c%5)-2)*.10,yb-1.8-((c/5|0)%3)*.10,z+((c/15|0)-1.5)*.10,.10,.85,.36,.18,.05)}}}gr.fatto();
    for(let i=0;i<1300;i++){const x=i%50,z=Math.floor(i/50);pi.set(i,(x-24.5)*.36,-2.62-.06*hash(i),2.6-z*.36,.35,...(hash(i*3)<.12?[.26,.20,.12]:[.13,.12,.15]),0,0,1,.8)}pi.fatto();
    const z0=rot?.30+1.3*u:1;punto(L,0,[-2.2,2.8,2.6],[(4+1.2*p)*z0,(2.7+.7*p)*z0,1.1*z0],2.6);punto(L,1,[2.5,1.6,2.4],[1.2*z0,2.4*z0,1.7*z0],2.2);punto(L,2,[0,-1.8,2.8],[2.2*z0,1.0*z0,.4*z0],2);punto(L,3,[1.8,3.6,-2],[1.2,.8,3.0],3);
    luce(L,[1.25*mix(1,.5,rot),1.12*mix(1,.5,rot),1.0*mix(1,.7,rot)],[1.0,.7,2.1],[.16,.14,.22],[.11,.08,.08],[.014,.011,.026],.045,14);L.uKey.value.set(-.45,.7,.7).normalize();o.sfondo=[.009,.008,.022];const a=mix(-.62,.50,b/3);cam.position.set(Math.sin(a)*17,mix(-1.4,2.8,b/3),Math.cos(a)*mix(19.5,17.6,out(0,1,b))+1.4*ss(q0,2.6,b));cam.lookAt(0,.25,0);cam.rotateZ(mix(.08,-.08,b/3));scossa(cam,t,.012*p+.22*u);
    o.fuoco=cam.position.length()-1;o.radiale=.03*p+.14*u;o.aberr=.004+.02*u;o.lampo=.45*dopo(b,q0,14);o.sat=mix(1.16,.72,ss(q0,2.4,b));taglio(o,b,0,[.02,.02,.03],[0,0,0]);if(b>.5)o.lampoC=[.3,.9,.55];o.ombra=1-ss(2.93,3,b);
  }}}

// ---------- tre su dieci affondano
function omini(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),GIU=[1,5,9],P=[],X=[[4,-1.0],[3,.45],[2,1.75],[1,2.9]];let n=0;for(const [q,z] of X)for(let i=0;i<q;i++)P.push([(i-(q-1)/2)*1.12,z-1.2]);const M=P.map(()=>modello('omino',L)),me=new Sciame(5600,L),sc=new Sciame(500,L),bo=new Sciame(260,L);S.add(...M,me,sc,bo);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),Q=[.5,.75,1.0];L.uTime.value=t;let urto=0;const G=P.map((_,i)=>{const j=GIU.indexOf(i);if(j<0)return 0;urto=Math.max(urto,dopo(b,Q[j],10));return ss(Q[j],Q[j]+.95,b)});
    M.forEach((m,i)=>{const g=G[i],[x,z]=P[i],ar=back(-.10+i*.03,.16+i*.03,b),j=GIU.indexOf(i);m.position.set(x+.04*Math.sin(t*20+i)*(g>0&&g<1?1:0),-1.05+(1-ar)*4-g*2.05+.07*p*(g?0:1),z);m.rotation.set(-.25*g,.25*Math.sin(t*1.3+i)+(j>=0?0:-.0),.10*Math.sin(t*14+i)*(g>0&&g<1?1:0));m.scale.setScalar(1.0);m.u.uTinta.value.set(...VER);m.u.uTintaK.value=j<0?0:.75*ss(Q[j]-.02,Q[j]+.05,b)});
    let k=0;for(let zz=0;zz<80;zz++)for(let xx=0;xx<70;xx++){const x=(xx-34.5)*.125,z=2.9-zz*.125;let y=-1.05+.03*Math.sin(x*3+t*2)+.03*Math.cos(z*2.6-t*1.7),l=0;GIU.forEach((g,j)=>{const d=Math.hypot(x-P[g][0],z-P[g][1]),q=b-Q[j];if(q>0){y+=-.30*Math.exp(-d*d*5)*(1-ss(.9,1.2,q))+.13*Math.sin(d*7-q*22)*Math.exp(-d*1.1-q*1.4);l=Math.max(l,Math.exp(-d*d*2.5))}});me.set(k++,x,y,z,.127,...[mix(.05,.10,l),mix(.13,.52,l),mix(.10,.26,l)],l*(.35+.5*p)+(hash(k)<.012?1.2:0),0,1,.7+.3*hash(k))}me.fatto();
    for(let i=0;i<500;i++){const j=i%3,f=(b-Q[j])*BAR,a=hash(i)*TAU,v=.5+1.8*hash(i*3),[x,z]=P[GIU[j]];sc.set(i,x+Math.cos(a)*(.25+v*f),-1+(2+2.6*hash(i*5))*f-6*f*f,z+Math.sin(a)*(.25+v*f),(f>0&&f<.9?1:0)*(.04+.08*hash(i*7)),.12,.55,.28,.5,f*9+i,i)}sc.fatto();
    for(let i=0;i<260;i++){const j=i%3,f=(hash(i)+t*.8)%1,[x,z]=P[GIU[j]],v=b>Q[j]+.3?1:0;bo.set(i,x+(hash(i*3)-.5)*.6,-1+f*.35,z+(hash(i*5)-.5)*.6,.10*Math.sin(f*PI)*v*hash(i*7),.25,.95,.5,.7,i)}bo.fatto();
    punto(L,0,[0,3.2,1.6],[3+p,2.2+.6*p,1.6],3);punto(L,1,[P[1][0],.1,P[1][1]+.6],[.3,G[1]>0?2.6:.1,.9*G[1]],1.1);punto(L,2,[P[5][0],.1,P[5][1]+.7],[.3,G[5]>0?2.6:.1,.9*G[5]],1.1);punto(L,3,[P[9][0],.1,P[9][1]+.8],[.3,G[9]>0?2.6:.1,.9*G[9]],1.1);
    luce(L,[1.25,1.15,1.1],[.8,.6,2.2],[.16,.15,.23],[.08,.09,.08],[.008,.014,.016],.06,13);L.uKey.value.set(-.5,.7,.6).normalize();o.sfondo=[.006,.011,.013];const a=mix(.45,-.35,b/2);cam.position.set(Math.sin(a)*14,mix(7.4,4.6,ss(0,1.7,b)),Math.cos(a)*mix(18,15.4,out(0,1.2,b)));cam.lookAt(0,-.35,.2);cam.rotateZ(mix(-.07,.07,b/2));scossa(cam,t,.012*p+.08*urto);
    o.fuoco=cam.position.length()-.8;o.radiale=.06*urto;o.aberr=.004+.010*urto;taglio(o,b,inn(1.75,2,b)*.0,[0,0,0],[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

// ---------- di notte, in auto: il freno arriva tardi
function strada(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(36),au=modello('auto',L),as=new Sciame(3900,L),la=new Sciame(900,L),mu=new Sciame(700,L),sc=new Sciame(1200,L);S.add(au,as,la,mu,sc);
  // la strada scorre verso z positivo; il muro di barriere arriva
  return {S,cam,L,upd(b,t,o){const q0=1.35,fr=1.10,urt=b>=q0,p=colpo(b),D=x=>{const v=Math.min(x,fr)*26+(x>fr?(Math.min(x,q0)-fr)*21:0);return v},d=D(b),dq=D(q0)+2.45,u=dopo(b,q0,5),f=(b-q0)*BAR;L.uTime.value=t;const fre=b>fr&&!urt;
    au.position.set(.04*Math.sin(t*31)*(fre?2.2:.4),-1.75+(urt?.30*Math.abs(Math.sin(Math.min(f*9,PI)))*Math.exp(-f*3):.015*Math.sin(t*50)),(urt?.55*(1-Math.exp(-f*6)):0));au.rotation.set(fre?-.05:urt?-.24*Math.exp(-f*4):0,PI*0+.09*Math.sin(b*4)*(urt?.3:1)+(fre?.10*Math.sin(t*23):0)+(urt?.22*(1-Math.exp(-f*4)):0),0);au.scale.setScalar(1.05);
    for(let i=0;i<3900;i++){const x=i%30,z=Math.floor(i/30),X=(x-14.5)*.36,s=(z*.36-d)%46.8,Z=9-((z*.36-(d%46.8)+46.8)%46.8),r=Math.abs(X)<2.35,ce=Math.abs(X)<.12&&Math.floor((z)/6)%2==0,bo=Math.abs(Math.abs(X)-2.2)<.16;as.set(i,X,-1.82-(r?0:.10*hash(i)),Z,.35,...(ce||bo?[.90,.88,.75]:r?[.085,.085,.105].map(c=>c*(.8+.4*hash(i))):[.06,.10,.08]),ce?.35:0,0,1,.9)}as.fatto();
    // pali della luce e catarifrangenti
    for(let i=0;i<900;i++){const n=Math.floor(i/60),k=i%60,s=n%2?1:-1,Z=9-((n*6.2-(d%93)+93)%93);if(k<44)la.set(i,s*3.1,-1.8+k*.12,Z,.10,.20,.20,.26,.02);else if(k<56)la.set(i,s*(3.1-(k-44)*.09),3.45,Z,.11,...(k>50?[1,.62,.22]:[.2,.2,.26]),k>50?3.0:.02);else la.set(i,s*2.75,-1.35+(k-56)*.08,Z+2,.09,1,.15,.10,1.6)}la.fatto();
    const zm=-(dq-d)+0;for(let i=0;i<700;i++){const x=i%28,y=Math.floor(i/28)%7,z=Math.floor(i/196),X=(x-13.5)*.17,Y=-1.6+y*.17+(y>3?.0:0),h=hash(i*3),v=urt?1:0,g=Math.max(0,f),bi=Math.floor((x+y)/3)%2;mu.set(i,X+v*(hash(i*5)-.5)*7*g,Y+v*((1+5*hash(i*7))*g-7*g*g>-(Y+1.75)?(1+5*hash(i*7))*g-7*g*g:-(Y+1.75)),(urt?-2.45:zm)-z*.17-v*(2+9*h)*g*(h<.8?1:.2),y<7&&i<588?.165:0,...(bi?[1,.12,.08]:[.95,.93,.88]),bi?.35+.6*p:.12,v*g*9*h,i)}mu.fatto();
    for(let i=0;i<1200;i++){if(urt){const a=hash(i)*TAU,v=1.5+8*hash(i*3);sc.set(i,Math.cos(a)*v*f,-.9+Math.abs(Math.sin(a))*v*f*.8-5*f*f,-2.2+(hash(i*5)-.3)*v*f,(.03+.10*hash(i*7))*Math.max(0,1-f*.9),...(i%3?[.70,.85,.95]:ARA),i%3?.5:3*Math.max(0,1-f),f*9+i,i)}else{const s=i%2?1:-1,g=(hash(i)+t*2.2)%1,v=fre?1:0;sc.set(i,s*.88+(hash(i*3)-.5)*.3,-1.68+g*.9*hash(i*5),1.5+g*3.5,(.04+.12*g)*(1-g)*v*1.6,...(i%4?[.42,.40,.44]:ARA),i%4?.08:2.4*(1-g),g*6+i,i)}}sc.fatto();
    const lz=9-(((0)*6.2-(d%6.2)+6.2)%6.2)-6;punto(L,0,[-2.0,2.9,lz],[4,2.5,.9],2.8);punto(L,1,[2.0,2.9,lz-6.2],[4,2.5,.9],2.8);punto(L,2,[0,-.9,urt?-1.8:-4.2],urt?[1.0+9*u,.7+6*u,.5+3*u]:[4,3.7,2.8],2.3);punto(L,3,[0,-.9,3.1],fre?[8,.5,.3]:[1.6,.12,.10],1.5);
    luce(L,[.50,.55,.80],[.6,.6,1.7],[.10,.11,.20],[.07,.06,.07],[.008,.009,.024],.045,12);L.uKey.value.set(-.4,.8,.5).normalize();o.sfondo=[.005,.006,.018];
    const al=mix(5.4,2.6,ss(0,1.1,b)),di=mix(13.5,10.0,ss(0,1.0,b))+2.5*out(q0,2,b);cam.position.set(mix(-3.4,2.6,ss(0,1.4,b)),al+.8*ss(q0,2,b)-.4,di);cam.lookAt(0,-.75,mix(-4,-1.6,ss(.8,q0,b)));cam.rotateZ(mix(.10,-.10,b/2));scossa(cam,t,.02+.02*p+(fre?.05:0)+.40*u);
    o.fuoco=mix(cam.position.z-.5,cam.position.z,.5);o.radiale=urt?.30*u:.10+.05*p;o.centro=[.5,.58];o.aberr=.005+.03*u+(fre?.006:0);o.lampo=.95*dopo(b,q0,11);o.sat=urt?mix(1.1,.6,ss(q0,1.8,b)):1.12;taglio(o,b,0,[0,0,0],[0,0,0]);if(b>.5)o.lampoC=[1,.96,.9];o.su=210;o.ombra=1-ss(1.86,2,b);
  }}}

const lui=camera_();
const R=[[0,4,lui,0],[4,6,chiave()],[6,8,serratura()],[8,10,clessidra()],[10,12,cassetta()],[12,14,panino()],[14,17,cantiere()],[17,19,omini()],[19,21,strada()],[21,25,lui,1]];
export const TAGLI=R.map(r=>r[0]);
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();return {S:r[2].S,cam:r[2].cam,o,b}}
