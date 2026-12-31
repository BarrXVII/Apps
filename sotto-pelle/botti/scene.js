// Il video sui botti: si segue l'onda d'urto dalla miccia fin dentro l'orecchio. 176 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from '../motore.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=176,BEAT=60/BPM,BAR=4*BEAT,BATTUTE=25,DURATA=BATTUTE*BAR;
const TAU=Math.PI*2,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),colpo=b=>Math.exp(-((b*4)%1)*4.5);
const base=()=>({sfondo:[.008,.008,.02],fuoco:5,apertura:.8,bagliore:.75,espo:.80,su:250,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.8,sat:1.14,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])},nuovaCam=(f=30)=>new THREE.PerspectiveCamera(f,9/16,.05,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};
const luce=(L,k,r,a,a2,f,fd,f0)=>{L.uKeyC.value.set(...k);L.uRimC.value.set(...r);L.uAmb.value.set(...a);L.uAmb2.value.set(...a2);L.uFog.value.set(...f);L.uFogD.value=fd;L.uFog0.value=f0};
const ORO=[1,.70,.16],FUX=[1,.14,.45],GHI=[.35,.85,1],COL=[ORO,FUX,GHI];
const taglio=(o,b,en,c1,c2)=>{o.radiale+=.3*(1-out(0,.22,b))+.5*en;o.lampo=Math.max(o.lampo,.8*(1-ss(0,.12,b)),.8*inn(.7,1,en));o.lampoC=b<.5?c1:en>0?c2:o.lampoC;o.su*=1-en};
// fuoco d'artificio: n cubetti che si aprono a sfera e ricadono
function scoppio(s,i0,n,c,f,r,col,dim){for(let i=0;i<n;i++){const a=hash(i*3.1+i0)*TAU,z=hash(i*5.7+i0)*2-1,q=Math.sqrt(1-z*z),g=i%3,v=r*(.86+.14*hash(i*7))*(1-Math.pow(1-cl(f),3))*(1-g*.07),v0=f>=0&&f<1.25?1:0;s.set(i0+i,c[0]+Math.cos(a)*q*v,c[1]+Math.sin(a)*q*v-f*f*r*.28,c[2]+z*v,v0*dim*(1.2-g*.25)*Math.max(0,1-f*.8),...col,3.4*Math.max(0,1-f*.85)*(f>.6?.4+.6*(Math.sin(i*9+f*70)>0):1),f*6+i,i)}}

// ---------- sul tetto, la notte di capodanno
function tetto(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=new Testa(L),be=modello('berretto',L),bu=modello('piumino',L),pm=modello('petardo_mano',L),sc=new Sciame(500,L),fi=new Sciame(260,L),citta=new Sciame(3400,L),luc=new Sciame(90,L),fu=new Sciame(1500,L),neve=new Sciame(260,L),col=new THREE.Group();
  be.u.uMat.value=1;bu.u.uMat.value=0;col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);be.position.copy(te.position);be.position.y-=.05;be.rotation.x=-.06;col.add(te,be);S.add(col,bu,pm,sc,fi,citta,luc,fu,neve);
  let k=0;for(let p=0;p<17;p++){const x=(p-8)*1.05+hash(p)*.4,h=5+Math.floor(hash(p*3)*13),w=2+Math.floor(hash(p*7)*2),z=-9-hash(p*5)*4;for(let j=0;j<h&&k<3400;j++)for(let i=0;i<w*2+1&&k<3400;i++){const fin=i%2==1&&j%2==1,acc=fin&&hash(p*31+j*7+i)<.55,c=acc?[[1,.72,.30],[1,.55,.20],[.5,.8,1]][Math.floor(hash(j+p+i)*3)]:[.05,.055,.10];citta.set(k++,x+i*.27,-6.2+j*.30,z,.265,...c,acc?1.5:0,0,1,.8)}}for(;k<3400;k++)citta.set(k,0,-50,0,0,0,0,0);citta.fatto();
  for(let i=0;i<90;i++){const u=i/89,x=-4+u*8;luc.set(i,x,2.45-Math.sin((u*3%1)*PI)*.55,-3.6,i%4?.035:.15,...(i%4?[.05,.05,.05]:COL[(i/4|0)%3]),i%4?0:3.2)}luc.fatto();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx=0,ry=0,rz=0,mira,pos,fia=1,tip,fl=[0,0,0];
    const M0=(x,y,z,a,c)=>{pm.position.set(x,y,z);pm.rotation.set(...a);pm.updateMatrixWorld();return V(.02,mix(1.22,.80,c),.02).applyMatrix4(pm.matrixWorld)};
    if(!fin){
      // 0..4: guarda la miccia, conta, capisce che e' tardi; la telecamera si butta nella scintilla
      const su=back(-.25,.25,b),pau=ss(2.45,2.6,b);tip=M0(.62,mix(-3,-1.28,su)+.03*p+.12*pau,1.45,[.10,-.35+.05*Math.sin(t*3),-.10+.03*Math.sin(t*31)*pau],ss(.2,3.9,b));
      e=faccia_(['felice',1],['furbo',ss(.7,.9,b)],['felice',ss(1.5,1.65,b)],['sveglio',ss(2.4,2.5,b)],['paura',ss(3.0,3.12,b)]);e.gx=mix(.9,1.0,p);e.gy=-.75;if(b>1.05&&b<1.5){e.gx=0;e.gy=0}if((b>1.0&&b<1.05)||(b>2.3&&b<2.36))e.open=.04;e.hair=0;e.eye=mix(1,e.eye,.6);
      rx=.05-.10*pau+.03*Math.sin(t*2)-.04*p;ry=.16-.20*ss(1.0,1.1,b)+.22*ss(1.45,1.6,b)-.18*pau;rz=.05*Math.sin(b*PI)+.02*Math.sin(t*57)*pau;
      const vic=out(0,.55,b,4),en=inn(3.3,4,b,3);pos=V(mix(.35,mix(.45,-.25,ss(.5,3.4,b)),vic),mix(-.2,.02,vic),mix(3.2,mix(8.4,7.2,ss(.6,3.4,b)),vic)-.5*ss(2.45,2.55,b));mira=V(mix(.3,.02,vic),mix(-.2,.14,vic),.3);pos.lerp(tip.clone().add(V(.02,.03,.22)),en);mira.lerp(tip,ss(3.1,3.6,b));
      o.fuoco=mix(pos.z-.75,Math.max(.25,pos.distanceTo(tip)),ss(3.1,3.5,b));o.radiale=.22*(1-out(0,.4,b))+.45*en+.05*p*pau;o.lampo=.9*inn(.75,1,en);o.lampoC=ORO;o.su=250*(1-en);
      for(const [q,i] of [[.0,0],[1.5,1],[2.5,2]])if(b>q)fl[i]=Math.exp(-(b-q)*2.5);[0,1,2,3].forEach(i=>scoppio(fu,i*375,375,[[-2.6,2.2],[2.7,3.0],[-1.6,3.6],[2.2,1.4]][i].concat(-8),(b-[.15,1.35,2.35,2.9][i])/1.3,2.4,COL[i%3],.09));
    }else{
      // 0..4: la festa continua, lui non sente piu'
      const T=[0,.5,.875,1.5,2.0,2.5,3.0,3.25];fia=0;pm.visible=true;tip=M0(.95,-6,1.4,[0,0,0],1);
      const cap=ss(.5,.8,b);e=faccia_(['scossa',1],['sveglio',ss(.4,.7,b)],['paura',ss(1.0,1.4,b)*.55],['sonno',ss(2.4,3.0,b)*.6]);e.hair=0;e.eye=mix(1,e.eye,.5);e.jaw=mix(.35,.10,ss(.3,1,b));e.gx=b<1.4?-.9*ss(.75,.85,b):b<2.2?.9:0;e.gy=0;e.pup=.030;if((b>1.38&&b<1.44)||(b>2.2&&b<2.27)||(b>3.2&&b<3.27))e.open=.05;
      ry=-.30*ss(.7,.9,b)*(1-ss(1.35,1.5,b))+.30*ss(1.4,1.55,b)*(1-ss(2.2,2.4,b));rx=.02+.06*ss(2.4,3.2,b);rz=.05*Math.sin(b*2);
      [0,1,2,3].forEach(i=>{let q=-1;T.forEach((a,j)=>{if(j%4==i&&b>a)q=j});const x=q<0?0:(hash(q*3)-.5)*6.2,y=q<0?0:1.6+hash(q*7)*2.4,f=q<0?-1:(b-T[q])/1.25;scoppio(fu,i*375,375,[x,y,-8],f,2.7,COL[Math.max(q,0)%3],.10);if(q>=0&&f<1)fl[q%3]=Math.max(fl[q%3],Math.exp(-f*3))});
      const z=mix(3.0,8.0,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(-.5,.30,ss(0,4,b)),.02,z);mira=V(0,.12,.3);o.fuoco=z-.75;o.radiale=.35*(1-out(0,.3,b));o.sat=mix(1.1,.72,ss(0,2,b));o.ombra=1-ss(3.88,4,b);o.lampo=.95*(1-ss(0,.25,b));o.lampoC=[1,1,1];o.aberr=.004+.004*Math.sin(t*3);
    }
    fu.fatto();te.volto(e);te.m[0].u.uIride.value.set(.42,.22,.07);col.rotation.set(rx,ry,rz);bu.rotation.set(0,ry*.25,rz*.2);
    for(let i=0;i<500;i++){const ph=(b*4*(1+.3*hash(i))+hash(i))%1,n=Math.floor(b*4*(1+.3*hash(i))+hash(i)),h=j=>hash(i*7.3+n*13+j),a=h(1)*TAU,z=h(2)*2-1,q=Math.sqrt(1-z*z),v=(.15+1.05*h(3)*h(3))*(1-Math.pow(1-ph,2.4));sc.set(i,tip.x+Math.cos(a)*q*v,tip.y+Math.abs(Math.sin(a))*q*v*1.1-ph*ph*.5,tip.z+z*v,(.012+.026*h(4))*(1-ph)*fia,1,mix(.45,.85,h(5)),mix(.10,.5,h(5)),4.5*(1-ph),ph*8,i)}sc.fatto();
    for(let i=0;i<260;i++){const m=i<120&&fia,a=(hash(i)+t*(m?.6:.30))%1,q=m?[tip.x,tip.y,tip.z]:[.05,-.50,.95],v=m?1:0;fi.set(i,q[0]+Math.sin(a*7+t*2)*.10*a+(hash(i*3)-.5)*.4*a,q[1]+a*(m?1.6:.35),q[2]+(m?0:a*.9)+(hash(i*7)-.5)*.2*a,(.016+.036*a)*(1-a)*v,.50,.54,.66,.10,t+i)}fi.fatto();
    for(let i=0;i<260;i++){const f=(hash(i)+t*.06*(1+hash(i*3)))%1;neve.set(i,(hash(i*5)-.5)*7+Math.sin(t+i)*.2,4.5-f*9,-4+hash(i*7)*6.5,.018+.022*hash(i*9),.85,.9,1,.12,t+i)}neve.fatto();
    punto(L,0,[tip.x,tip.y+.1,tip.z+.35],[fia*(6+2.5*Math.sin(t*43)),fia*3.2,fia*.6],.75);punto(L,1,[-2.4,1.8,1.8],[.4+6*fl[1],.3+1*fl[1],.7+2.8*fl[1]],2);punto(L,2,[2.4,2.0,1.6],[.3+1.8*fl[2],.5+4.6*fl[2],.9+6*fl[2]],2);punto(L,3,[0,2.6,2.0],[.5+6*fl[0],.4+4.2*fl[0],.3+1*fl[0]],1.8);
    luce(L,fin?[1.15,1.15,1.4]:[1.45,1.25,1.2],[.6,.6,2.0],[.20,.22,.42],[.10,.08,.13],[.012,.014,.045],.02,8);L.uKey.value.set(-.55,.65,.75).normalize();o.sfondo=[.006,.007,.024];o.apertura=1;cam.position.copy(pos);cam.lookAt(mira);scossa(cam,t,.006*p*(fin?0:1));
  }}}

// ---------- dentro il petardo
function petardo(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),pe=modello('petardone',L),mi=new Sciame(900,L),gr=new Sciame(2600,L),sc=new Sciame(900,L),pol=new Sciame(500,L);S.add(pe,mi,gr,sc,pol);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b),y=mix(3.4,-.9,ss(0,1.75,b)),cal=ss(1.0,1.9,b);L.uTime.value=t;
    for(let i=0;i<900;i++){const u=i/900,Y=3.6-u*4.4,a=u*150+(i%3)*2.09,r=.10,bru=Y>y;mi.set(i,Math.cos(a)*r+Math.sin(Y*3)*.05,Y,.14+Math.sin(a)*r,bru?.035:.085,...(bru?[.06,.05,.05]:(i%3?[.62,.56,.44]:[.75,.12,.16])),bru?Math.max(0,1.5-(Y-y)*3):0,a,1.57)}mi.fatto();
    for(let i=0;i<2600;i++){const a=hash(i)*TAU,r=.74*Math.sqrt(hash(i*3)),Y=-1.72+3.1*hash(i*5),z=.02+.10*hash(i*7)*(1+p*.6*cal),x=Math.cos(a)*r,d=Math.hypot(x,Y-y),f=Math.exp(-d*d*2.2)*(.7+.5*Math.sin(t*30+i))+cal*cal*hash(i*9)*1.2;gr.set(i,x+Math.sin(t*50+i)*.012*cal,Y+(cal*.06*Math.sin(t*41+i)),z,.055+.05*hash(i*11),mix(.12,1,cl(f)),mix(.12,.50,cl(f)),mix(.14,.08,cl(f)),2.6*cl(f),i,i)}gr.fatto();
    for(let i=0;i<900;i++){const ph=(b*4+hash(i))%1,n=Math.floor(b*4+hash(i)),h=j=>hash(i*7.3+n*31+j),a=h(1)*TAU,v=(.2+1.7*h(3)*h(3))*(1-Math.pow(1-ph,2.2));sc.set(i,Math.cos(a)*v,y+Math.sin(a)*v-ph*ph*.4,.2+h(2)*v*.8,(.02+.045*h(4))*(1-ph),1,mix(.4,.85,h(5)),.15,3.6*(1-ph),ph*8,i)}sc.fatto();
    for(let i=0;i<500;i++)pol.set(i,(hash(i)-.5)*9,(hash(i*3)-.5)*14,-3+hash(i*5)*5,.02+.04*hash(i*7),...COL[i%3],i%4?.2:2.5,t+i);pol.fatto();
    punto(L,0,[0,y,.9],[8+4*p,3.6+1.6*p,.6],1.0);punto(L,1,[0,-.6,1.4],[7*cal,2.2*cal,.3*cal],1.5);punto(L,2,[-2.4,2,2],[1.2,.3,.9],2);punto(L,3,[2.4,-2,2],[.3,.8,1.3],2);
    luce(L,[1.35,1.15,1.05],[.9,.4,1.8],[.17,.15,.26],[.12,.06,.05],[.02,.008,.03],.04,9);o.sfondo=[.012,.006,.022];pe.rotation.set(0,.12*Math.sin(t),0);
    const a=mix(-.55,.40,b/2),z=mix(6.5,11.5,out(0,1.0,b,3))-1.8*ss(1,1.7,b);cam.position.set(Math.sin(a)*z,mix(2.6,-.2,ss(0,1.6,b)),Math.cos(a)*z);cam.position.lerp(V(0,-.5,.5),en);cam.lookAt(0,mix(1.6,-.2,ss(0,1.5,b)),0);cam.rotateZ(mix(.10,-.10,b/2));scossa(cam,t,.012*p+.05*cal*cal);
    o.fuoco=Math.max(.5,cam.position.distanceTo(V(0,0,.1)));o.aberr=.004+.008*p*cal;o.ombra=1-ss(1.90,1.97,b);o.bagliore=.7;taglio(o,b,en,ORO,[1,1,1]);o.lampo*=b>1.5?0:1;
  }}}

// ---------- lo scoppio sopra i tetti
function bum(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(42),ci=new Sciame(5200,L),fu=new Sciame(5400,L),on=new Sciame(1500,L),pz=new Sciame(700,L);S.add(ci,fu,on,pz);const B=[];
  for(let x=-6;x<7;x++)for(let z=-9;z<4;z++)if(B.length<150){const d=Math.hypot(x,z);B.push([x*1.5+hash(x*7+z)*.3,z*1.5,d<1.6?1:2+Math.floor(hash(x*31+z*17)*6*(.5+d*.13))])}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.65,2,b),f=b*BAR,R=f*9;L.uTime.value=t;let k=0;
    for(const [x,z,h] of B){const d=Math.hypot(x,z),q=R-d,sp=q>0?Math.exp(-q*.8)*Math.sin(q*3)*.35:0,sm=q>0&&q<5;for(let j=0;j<h&&k<5200;j++)for(let i=0;i<4&&k<5200;i++){const dx=(i%2-.5)*.5,dz=(i<2?-.5:.5)*.5,ac=hash(k*3)<.45,luz=ac&&(q<0||(!sm&&hash(k*7)<.35));ci.set(k++,x+dx+x/(d+1)*sp*j*.4,-3.6+j*.5+Math.max(0,sp)*.5,z+dz,.485,...(luz?[1,.65,.25]:[.09,.10,.17]),luz?1.3:0,0,1,.55+.45*j/h)}}for(;k<5200;k++)ci.set(k,0,-60,0,0,0,0,0);ci.fatto();
    scoppio(fu,0,2400,[0,.4,0],b/1.7,4.6,ORO,.17);scoppio(fu,2400,1800,[0,.4,0],(b-.25)/1.5,3.4,FUX,.16);scoppio(fu,4200,1200,[0,.4,0],(b-.5)/1.4,5.6,GHI,.13);fu.fatto();
    for(let i=0;i<1500;i++){const g=i%3,a=i/1500*TAU*3+g,r=Math.max(0,R-g*.35),y=g==2?1:0;on.set(i,Math.cos(a)*r,y?.4+Math.sin(a)*r*.9:-2.9+.15*Math.sin(a*9),y?0:Math.sin(a)*r,.13*(1-cl(R/20))*(r>0?1:0),.85,.95,1,2.2*(1-cl(R/16)),a,1)}on.fatto();
    for(let i=0;i<700;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),v=(3+11*hash(i*5))*(1-Math.exp(-f*1.6));pz.set(i,Math.cos(a)*q*v,.4+Math.sin(a)*q*v-f*f*1.4,z*v+f*2,.05+.15*hash(i*7),...(i%2?[.75,.08,.09]:[.72,.58,.42]),.05,f*9+i,i)}pz.fatto();
    const g=Math.exp(-b*2.2);punto(L,0,[0,.6,0],[14*g+1.5,9*g+.6,3*g+.3],4.5);punto(L,1,[0,1,0],[5*Math.exp(-Math.abs(b-.4)*3),.8*Math.exp(-Math.abs(b-.4)*3),2.4*Math.exp(-Math.abs(b-.4)*3)],5);punto(L,2,[0,1.5,0],[1*Math.exp(-Math.abs(b-.75)*3),3*Math.exp(-Math.abs(b-.75)*3),4*Math.exp(-Math.abs(b-.75)*3)],5);punto(L,3,[0,6,6],[.4,.4,.9],5);
    luce(L,[.45,.45,.75],[.4,.4,1.2],[.12,.13,.28],[.06,.05,.08],[.012,.010,.040],.035,12);o.sfondo=[.006,.005,.022];
    const a=mix(-.35,.45,b/2);cam.position.set(Math.sin(a)*15,mix(1.2,4.4,ss(0,1.8,b)),Math.cos(a)*mix(11,16.5,out(0,.7,b,3)));cam.position.lerp(V(0,.6,2),en);cam.lookAt(0,-.2,0);cam.rotateZ(mix(-.12,.10,b/2));scossa(cam,t,.45*Math.exp(-b*3.2)+.02*p);
    o.fuoco=Math.max(2,cam.position.length()-1);o.apertura=.45;o.radiale=.40*Math.exp(-b*4)+.03*p;o.aberr=.004+.030*Math.exp(-b*3);o.bagliore=.62;taglio(o,b,en,[1,1,1],[.8,.9,1]);o.lampo=Math.max(o.lampo,1-ss(.0,.22,b));o.su=120*(1-en);
  }}}

// ---------- l'onda arriva all'orecchio
function orecchio(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ea=modello('orecchio',L),on=new Sciame(3000,L),pol=new Sciame(600,L);S.add(ea,on,pol);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.45,2,b,2.6),cen=V(-.10,-.22,.1);L.uTime.value=t;const fb=(b*4)%1;ea.scale.setScalar(1.42*(1+.035*Math.exp(-fb*6)*Math.sin(fb*30)));ea.rotation.set(.04*Math.sin(t*2),.10*Math.sin(t*1.3)-.05*p,.03*p);
    for(let i=0;i<3000;i++){const an=i%6,j=(i/6|0),a=j/500*TAU,f=(an/6+b*1.0)%1,z=mix(9,-.4,f),r=mix(4.6,.24,Math.pow(f,1.25))*(1+.03*Math.sin(a*12+t*20)),c=an%3==0?FUX:an%3==1?GHI:[.95,.97,1];on.set(i,-.14+Math.cos(a)*r,-.31+Math.sin(a)*r,z,mix(.10,.028,f)*(1-ss(.93,1,f))*ss(0,.12,f)*(1+.5*p),...c,1.7,a,1)}on.fatto();
    for(let i=0;i<600;i++){const f=(hash(i)+b*.8*(1+hash(i*3)))%1,a=hash(i*5)*TAU,r=(1.2+3*hash(i*7))*mix(1,.35,f);pol.set(i,Math.cos(a)*r,Math.sin(a)*r*1.4,mix(8,-1,f),.02+.05*hash(i*9),...(i%3?[.6,.62,.75]:[.75,.10,.12]),i%5?.15:2,t*4+i,i)}pol.fatto();
    punto(L,0,[-.2,-.2,1.6],[.5+1.4*p,.25+.5*p,.6+1.2*p],1.0);punto(L,1,[-2.6,1.8,2.2],[2.2,.5,1.2],1.6);punto(L,2,[2.6,-1,1.6],[.5,1.6,2.4],2);punto(L,3,[-.23,-.2,-.6],[3,.3,.3],.6);
    luce(L,[2.3,1.75,1.55],[.7,1.2,2.6],[.11,.10,.22],[.07,.04,.07],[.020,.010,.045],.05,10);o.sfondo=[.012,.007,.032];
    L.uKey.value.set(-.75,.62,.38).normalize();const a=mix(-.62,.30,ss(0,1.7,b)),z=mix(7,13.6,out(0,.8,b,3))-1.2*ss(.8,1.5,b);cam.position.set(Math.sin(a)*z,mix(1.4,-.3,b/2),Math.cos(a)*z);const C=cen.clone().multiplyScalar(1.42);cam.position.lerp(V(C.x,C.y,.1),en);cam.lookAt(V(0,0,0).lerp(V(C.x,C.y,-2),ss(1.35,1.7,b)));cam.rotateZ(.5*en);scossa(cam,t,.03*p);
    o.fuoco=Math.max(.5,cam.position.distanceTo(V(0,0,.3)));o.aberr=.004+.010*p;o.radiale+=.03*p;taglio(o,b,en,[.8,.9,1],[.5,.05,.12]);
  }}}

// ---------- il timpano preso a colpi
function timpano(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),N=74,me=new Sciame(N*N,L),bo=new Sciame(2600,L),on=new Sciame(1500,L),sp=new Sciame(700,L);S.add(me,bo,on,sp);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.68,2,b),R0=2.35;L.uTime.value=t;let k=0;const T=[0,.25,.5,.75,1,1.125,1.25,1.375,1.5,1.625,1.75,1.875];
    const def=(x,y,r)=>{let z=0;for(const q of T){const f=(b-q)*BAR;if(f>0&&f<.8)z-=(q>=1?.75:.55)*Math.exp(-f*5)*Math.cos(f*22-r*2.6)*Math.pow(cl(1-(r/R0)*(r/R0)),1)}return z-.55*(1-r/R0)};
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-N/2+.5)*.066,y=(j-N/2+.5)*.066,r=Math.hypot(x,y),v=r<R0?1:0,d=v?def(x,y,r):0,a=Math.atan2(y,x),ven=Math.abs(Math.sin(a*7+Math.sin(r*5)*.8+r*2))<.13&&r>.5?1:0,man=Math.abs(x*.94+y*.34+.02)<.10&&y>-.35&&y<2.0?1:0,c=man?[.98,.90,.74]:ven?[.80,.10,.14]:[.86,.52+.10*Math.sin(r*18),.50];me.set(k++,x,y,d+(man?.05:0),v*.066,...c,.03+.10*p*(1-r/R0),0,1,cl(.62+d*.5+.3*hash(k)))}me.fatto();
    for(let i=0;i<2600;i++){const a=hash(i)*TAU,q=hash(i*3),r=R0+.05+q*2.6,n=Math.sin(a*5+q*4)*.18;bo.set(i,Math.cos(a)*r,Math.sin(a)*r,.1+q*2.2+n,.17+.10*hash(i*5),.46+.18*hash(i*7),.13+.07*hash(i*9),.12,0,a,1.57,cl(.45+.5*q))}bo.fatto();
    for(let i=0;i<1500;i++){const g=i%5,a=(i/5|0)/300*TAU,f=(b*4+g/5)%1,z=mix(6.5,.1,f),r=mix(.4,1.9,f)*(1+.05*Math.sin(a*10+t*30));on.set(i,Math.cos(a)*r,Math.sin(a)*r,z,.045*(1-ss(.9,1,f))*ss(0,.1,f),...(g%2?FUX:[.9,.95,1]),2.0,a,1)}on.fatto();
    for(let i=0;i<700;i++){const f=(b*4+hash(i)*.2)%1,a=hash(i*3)*TAU,v=(.4+3*hash(i*5))*(1-Math.pow(1-f,2));sp.set(i,Math.cos(a)*v,Math.sin(a)*v,-.3+hash(i*7)*2.4*f,(.02+.05*hash(i*9))*(1-f),1,.75,.7,1.2*(1-f),f*8+i,i)}sp.fatto();
    punto(L,0,[0,0,1.8],[2.4+5*p,1.4+2.2*p,1.4+2.6*p],1.6);punto(L,1,[0,0,-1.6],[4+3*p,.8,.6],2.2);punto(L,2,[-2.5,2.4,2.8],[1.2,1.6,2.6],2);punto(L,3,[2.6,-2.2,2.6],[2.6,.4,1.1],2);
    luce(L,[1.15,1.0,1.0],[1.0,.5,1.3],[.20,.13,.20],[.14,.05,.06],[.07,.008,.018],.05,9);o.sfondo=[.030,.005,.012];const a=mix(.62,-.50,b/2);cam.position.set(Math.sin(a)*11.5,mix(-1.6,1.4,b/2),Math.cos(a)*mix(13.4,11.4,ss(0,1.6,b)));cam.position.lerp(V(0,0,.6),en);cam.lookAt(0,0,0);cam.rotateZ(mix(.18,-.14,b/2));scossa(cam,t,.055*p);
    o.fuoco=Math.max(.6,cam.position.length()-.1);o.aberr=.004+.016*p;o.radiale+=.06*p;taglio(o,b,en,[.5,.05,.12],[1,.9,.75]);
  }}}

// ---------- i tre ossicini e il muscolo che arriva tardi
function ossicini(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ma=modello('martello',L),inc=modello('incudine',L),st=modello('staffa',L),mu=new Sciame(1500,L),pa=new Sciame(1700,L),sp=new Sciame(900,L),fo=new Sciame(1100,L);S.add(ma,inc,st,mu,pa,sp,fo);
  for(let i=0;i<1100;i++){const a=hash(i)*TAU,y=(hash(i*3)-.5)*15,r=5.2+hash(i*5);fo.set(i,Math.cos(a)*r,y,-Math.abs(Math.sin(a))*r,.55+.3*hash(i*7),.24,.07,.13,0,a,1,.4+.5*hash(i*9))}fo.fatto();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.68,2,b),fb=(b*4)%1,k=Math.exp(-fb*5)*Math.cos(fb*9),tar=back(1.25,1.5,b),fre=1-.75*ss(1.3,1.5,b);L.uTime.value=t;
    ma.position.set(-1.35,.55,0);ma.rotation.set(0,.15,.34*k*fre);inc.position.set(-.42,.72,0);inc.rotation.set(0,-.1,-.26*k*fre);st.position.set(.72+.26*k*fre,-.42,.02);st.rotation.set(.15,.1,.05*k);ma.scale.setScalar(1.05);inc.scale.setScalar(1.05);st.scale.setScalar(1.05);
    for(let i=0;i<1700;i++){const a=hash(i)*TAU,r=1.15*Math.sqrt(hash(i*3)),w=.22*k*fre*Math.cos(r*5-fb*8);pa.set(i,1.60+w+(r>.95?.05:0),-.42+Math.cos(a)*r,Math.sin(a)*r,.12,...(r>.95?[.80,.62,.48]:[.35,.62,.78]),.05+.5*p*(1-r)*fre,a,0,.8)}pa.fatto();
    // il muscolo: molle finche' il colpo e' gia' passato, poi si tende
    for(let i=0;i<1500;i++){const u=hash(i),a=hash(i*3)*TAU,A=[.25,-.45,.0],D=[-.9,-3.4,-.8],gr=mix(.07,.30,Math.sin(u*PI))*(1+.35*tar),mol=(1-cl(tar))*.55*Math.sin(u*PI)*Math.sin(t*2+u*3);const q=j=>mix(A[j],D[j],u);mu.set(i,q(0)+Math.cos(a)*gr+mol,q(1)+.1*mol,q(2)+Math.sin(a)*gr,.10,mix(.42,.95,cl(tar)),mix(.12,.10,cl(tar)),.14,.02+.6*cl(tar)*(.5+.5*p),a+u*8,1,.75)}mu.fatto();
    for(let i=0;i<900;i++){const f=(b*4+hash(i)*.15)%1,s=[[-1.0,1.0],[-.05,-.40],[1.6,-.42]][i%3],a=hash(i*3)*TAU,v=(.2+2.6*hash(i*5)*hash(i*7))*(1-Math.pow(1-f,2.2));sp.set(i,s[0]+Math.cos(a)*v,s[1]+Math.sin(a)*v-f*f*.4,.3+(hash(i*9)-.3)*v,(.02+.045*hash(i*11))*(1-f)*fre,...(i%2?ORO:[1,.95,.85]),3.5*(1-f),f*8+i,i)}sp.fatto();
    punto(L,0,[-.9,1.2,1.6],[2.6+4*p*fre,1.5+2*p*fre,.6],1.4);punto(L,1,[1.4,-.4,1.8],[.6,1.6+2.5*p*fre,2.6+3*p*fre],1.4);punto(L,2,[-.6,-2.4,1.2],[1+4*cl(tar),.3,.6],1.5);punto(L,3,[2.4,3,2],[1.3,.4,1.2],2.2);
    luce(L,[1.55,1.4,1.25],[1.3,.5,1.7],[.19,.14,.26],[.13,.05,.09],[.035,.008,.030],.06,10);o.sfondo=[.022,.006,.022];const a=mix(-.55,.50,b/2);cam.position.set(Math.sin(a)*12.6,mix(1.9,-.9,b/2),Math.cos(a)*mix(16.6,14.6,out(0,.9,b)));cam.position.lerp(V(1.4,-.4,.6),en);cam.lookAt(V(.05,-.25,0).lerp(V(2.5,-.42,0),en));cam.rotateZ(mix(-.12,.12,b/2));scossa(cam,t,.05*p*fre);
    o.fuoco=Math.max(.6,cam.position.length()-.2);o.aberr=.004+.012*p*fre;taglio(o,b,en,[1,.9,.75],[.35,.85,1]);
  }}}

// ---------- il prato di cellule: si piega, poi si spezza
function ciglia(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(36),NX=5,NZ=9,ST=9,SG=16,ci=new Sciame(NX*NZ*ST*SG,L),te=new Sciame(NX*NZ*9,L),on=new Sciame(1600,L),pl=new Sciame(700,L);S.add(ci,te,on,pl);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(2.68,3,b),rot=b-1.5;L.uTime.value=t;let k=0,q=0;const fr=rot>0?mix(7,-19,cl(rot/.55)):99;
    for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const X=(x-2)*2.15+(z%2)*1.05-.5,Z=2.6-z*2.3,h0=hash(x*7+z*13),ond=b<1.5?.30*Math.sin(b*TAU*2-Z*.8)+.25*p*Math.sin(Z*1.3-t*9):0,s=rot>0?Math.max(0,(Z<fr?0:(1)*(b-1.5-(7-Z)/26*.55)))*BAR:0,rotta=s>0;const mor=ss(.05,.8,s);
      for(let i=0;i<9;i++){const a=i/8*TAU;te.set(q++,X+(i<8?Math.cos(a)*.50:0),-1.68+(i<8?0:.05),Z+(i<8?Math.sin(a)*.50:0),.56,...(rotta?[mix(.20,.17,mor),mix(.55,.13,mor),mix(.62,.20,mor)]:[.16,.55,.62]),rotta?.0:.10+.35*p,a,1,.7)}
      for(let j=0;j<ST;j++){const v=(j-4),px=X+v*.155,pz=Z+Math.abs(v)*.13-.25,al=1.75-Math.abs(v)*.15+.2*h0,tagl=.28+.25*hash(x*3+z*5+j);for(let g=0;g<SG;g++){const u=g/(SG-1),bend=ond*u*u*1.3,ro=rotta&&u>tagl;let xx=px,yy=-1.42+u*al,zz=pz-bend*1.2,an=0,si=.118*(1-.30*u);yy-=Math.abs(bend)*.25;
          if(ro){const e=hash(k*3),vz=2.5+4*e;xx+=(hash(k*5)-.5)*2.4*s;yy+=(1.4+2.4*hash(k*7))*s-2.2*s*s*.55;zz-=vz*s*.8;an=s*9*(e-.5);yy=Math.max(yy,-1.4)}else if(rotta){zz-=.18*u*mor*3}
          const c=rotta?[mix(1,.42,mor),mix(.86,.34,mor),mix(.45,.40,mor)]:[1,.80+.12*u,.36+.3*u];ci.set(k++,xx,yy,zz,si,...(rotta?c:[c[0]*(.35+.65*u),c[1]*(.22+.70*u),c[2]*(.35+.5*u)]),rotta?.05+1.6*Math.exp(-s*7):.02+.60*Math.pow(u,3)*(.25+.75*p),an,k,.5+.5*u)}}}ci.fatto();te.fatto();
    for(let i=0;i<1600;i++){const g=i%4;let z,sz,c=GHI,y=.4+1.6*hash(i*3);if(rot<0){const f=(b*2+g/4)%1;z=mix(5,-18,f);sz=.055*(1-f)}else{z=fr+hash(i*5)*1.1;y=-1.2+4.4*hash(i*3);sz=fr>-18.9?.13:0;c=i%3?FUX:[1,1,1]}on.set(i,(hash(i)-.5)*13,y+.2*Math.sin(i+t*12),z,sz*(.5+hash(i*7)),...c,2.0,t*6+i,i)}on.fatto();
    for(let i=0;i<700;i++)pl.set(i,(hash(i)-.5)*13,-1+hash(i*3)*6,4-hash(i*5)*18+Math.sin(t+i)*.1,.02+.03*hash(i*7),...(rot>.5?[.45,.42,.55]:[.4,.9,1]),rot>.5?.2:hash(i*9)<.4?2.6:.3,t+i);pl.fatto();
    const vi=rot<0?1:Math.max(.10,1-ss(.1,.8,rot));punto(L,0,[0,1.4,rot>0?fr:1],rot>0&&fr>-18.9?[8,1.6,4]:[1.1*vi,1.0*vi,.6*vi],2.4);punto(L,1,[-3,2,-3],[.6*vi,2.2*vi,2.8*vi],3);punto(L,2,[3,2.4,0],[2.2*vi+.2,.6*vi+.2,1.5*vi+.3],3);punto(L,3,[0,-1,-8],[.6*vi,2*vi,2.6*vi+.3],4);
    luce(L,[mix(.55,1.15,vi),mix(.55,1.0,vi),mix(.7,.9,vi)],[.6,1.0,1.9],[.13,.17,.30],[.05,.09,.12],[.008,.018,.045],.065,9);o.sfondo=[.006,.012,.034];
    const zc=mix(9.6,7.8,ss(0,1.5,b))-2.2*ss(1.8,2.7,b),a=mix(-.35,.32,ss(0,3,b));cam.position.set(Math.sin(a)*8,mix(4.4,3.2,ss(0,1.5,b))+.6*ss(1.6,2.6,b),zc+1.4);cam.position.lerp(V(0,-1.2,-2),en);cam.lookAt(0,-.35,-2.2);cam.rotateZ(mix(.08,-.08,b/3));const bot=rot>0?Math.exp(-rot*5):0;scossa(cam,t,.012*p*vi+.20*bot);
    o.fuoco=mix(9.4,7.4,ss(0,1.5,b));o.apertura=.8;o.aberr=.004+.02*bot;o.radiale+=.14*bot;o.lampo=.45*bot;o.lampoC=FUX;o.sat=mix(1.14,.80,rot>0?ss(.3,1,rot):0);o.su=290;taglio(o,b,en,[.35,.85,1],[.02,.02,.06]);
  }}}

// ---------- la chiocciola che si spegne
function chiocciola(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),N=9000,NL=300,gu=new Sciame(N,L),lu=new Sciame(NL*3,L),ne=new Sciame(900,L),pol=new Sciame(500,L);S.add(gu,lu,ne,pol);
  const P=u=>{const a=u*TAU*2.6,r=2.35*Math.pow(1-u,.85)+.16;return [Math.cos(a)*r,Math.sin(a)*r,u*1.9-.5,.62*(1-u*.72),a]};
  for(let i=0;i<N;i++){const u=Math.pow((i+.5)/N,.80),[x,y,z,r,a]=P(u),f=i*2.39996,cx=Math.cos(f)*r;const sol=Math.abs(((f%TAU)+TAU)%TAU-1.57)<.42;gu.set(i,x+Math.cos(a)*cx,y+Math.sin(a)*cx,z+Math.sin(f)*r-(sol?.12:0),.115*(1-u*.45),...(sol?[.20,.06,.16]:[.60+.12*Math.sin(u*160),.40,.52]),0,f,1,cl(.55+.4*Math.sin(f)))}gu.fatto();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b),sp=mix(-.03,1.04,Math.floor(ss(.25,1.65,b)*16)/16);L.uTime.value=t;
    for(let i=0;i<NL*3;i++){const u=(i/3|0)/NL,[x,y,z,r,a]=P(u),g=i%3-1,vi=u>sp,ap=cl((sp-u)*14),fio=!vi&&ap<1;lu.set(i,x+Math.cos(a)*g*r*.28,y+Math.sin(a)*g*r*.28,z+r*.98+(vi?.05*p:0),(.085-.03*u)*(vi?1+.3*p:1),...(vi?(g?ORO:[1,.95,.7]):fio?FUX:[.10,.09,.13]),vi?2.0+1.6*p:fio?3*(1-ap):0,a,1)}lu.fatto();
    for(let i=0;i<900;i++){const u0=hash(i*3)*Math.min(1,Math.max(sp,0)),[x,y,z,r]=P(u0),f=(hash(i)+b*1.2)%1,v=sp>0?1:0;ne.set(i,x+(hash(i*5)-.5)*1.2*f,y+(hash(i*7)-.5)*1.2*f-f*f*.6,z+r+f*1.8,.045*(1-f)*v,...(i%3?[.5,.45,.6]:FUX),i%3?.2:2*(1-f),f*7+i,i)}ne.fatto();
    for(let i=0;i<500;i++)pol.set(i,(hash(i)-.5)*12,(hash(i*3)-.5)*17,-4-hash(i*5)*5,.02+.035*hash(i*7),.6,.5,1,hash(i*9)<.4?2.6:.3,t+i);pol.fatto();
    const v=1-cl(sp);punto(L,0,[0,0,3.4],[4.4*v,2.9*v,.9*v],1.8);punto(L,1,[2.4,0,1.6],sp<.35?[3.6,2.3,.7]:[.7,.1,.4],1.6);punto(L,2,[-2.8,2.6,2.2],[1.3,.3,1.1],2.2);punto(L,3,[2.4,-3,2],[.3,.7,1.5],2.2);
    luce(L,[mix(.65,1.35,v),mix(.6,1.15,v),mix(.8,1.2,v)],[.9,.5,2.0],[.16,.14,.32],[.08,.05,.10],[.014,.008,.040],.045,11);o.sfondo=[.009,.006,.028];const a=mix(.55,-.45,b/2);cam.position.set(Math.sin(a)*13.5,mix(-2.2,1.6,b/2),Math.cos(a)*mix(19,16.4,out(0,.8,b)));cam.position.lerp(V(0,0,2.6),en);cam.lookAt(0,0,.3);cam.rotateZ(b*.42);scossa(cam,t,.02*p*v);
    o.fuoco=Math.max(.8,cam.position.length()-.9);o.sat=mix(1.14,.85,1-v);taglio(o,b,en,[.02,.02,.06],[0,0,0]);
  }}}

// ---------- tutto il suono si schiaccia in una riga sola: il fischio
function fischio(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(40),NX=44,NZ=60,ba=new Sciame(NX*NZ,L),li=new Sciame(1400,L);S.add(ba,li);
  return {S,cam,L,upd(b,t,o){const sc=inn(.35,.75,b,2),en=inn(1.75,2,b),p=colpo(b)*(1-sc);L.uTime.value=t;let k=0;
    for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const X=(x-NX/2+.5)*.30,Z=2-z*.30,f=Math.pow(.5+.5*Math.sin(X*2.1+z*.35-t*9),2)*Math.pow(.5+.5*Math.cos(X*.7-z*.21+t*5),1)*(1+.8*p),y=f*2.3*(1-sc);ba.set(k++,X,-1.6+y*.9,Z,.27*(1-.35*sc),...(y>.9?FUX:y>.35?[.7,.2,.8]:[.10,.12,.28]),cl(y-.3)*.9,0,1,.5+.5*cl(y))}ba.fatto();
    for(let i=0;i<1400;i++){const u=i/1400,X=(u-.5)*16,A=mix(1.5*Math.sin(X*2+t*12)*Math.sin(X*.7-t*5),.035*Math.sin(X*26+t*80),sc),tr=ss(.6,.8,b);li.set(i,X,.35+A,.4,.075+.03*tr,...(tr>.5?[.85,.98,1]:GHI),3.2+1.2*tr*(.8+.2*Math.sin(t*90)),0,1)}li.fatto();
    punto(L,0,[0,.6,1.6],[1.2,2.6+2*sc,3.4+2*sc],1.8);punto(L,1,[-3,1,-2],[3*(1-sc),.5,1.6*(1-sc)],3);punto(L,2,[3,1,-4],[.4,.9,1.8],3);punto(L,3,[0,2,-9],[.5,.3,1.2],4);luce(L,[.6,.6,.8],[.4,.5,1.4],[.10,.11,.24],[.05,.05,.10],[.006,.008,.030],.09,7);o.sfondo=[.004,.005,.020];
    cam.position.set(mix(-1.6,.6,b/2),mix(2.2,.9,ss(0,1,b)),mix(9.5,7.4,ss(0,1.8,b)));cam.position.lerp(V(0,.36,.9),en);cam.lookAt(0,mix(-.2,.35,ss(.4,1,b)),-1);cam.rotateZ(mix(.10,-.03,b/2));scossa(cam,t,.02*p);o.fuoco=Math.max(.5,cam.position.z-.4);o.apertura=.7;o.aberr=.004+.006*sc;taglio(o,b,en,[0,0,0],[1,1,1]);
  }}}

const lui=tetto();
const R=[[0,4,lui,0],[4,6,petardo()],[6,8,bum()],[8,10,orecchio()],[10,12,timpano()],[12,14,ossicini()],[14,17,ciglia()],[17,19,chiocciola()],[19,21,fischio()],[21,25,lui,1]];
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();return {S:r[2].S,cam:r[2].cam,o,b}}
