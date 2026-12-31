// Il video sul peperoncino: un incendio che non esiste. 172 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,faville,schegge,pulviscolo,regia} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=172,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const FU=[1,.30,.04],GI=[1,.72,.12],AC=[.25,.70,1],BI=[1,.97,.90];

// ---------- lui, in cucina di notte, con il peperoncino in mano
function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),ba=m('bandana',te),bf=m('baffi',te),bu=m('maglia'),p1=m('pepe'),p2=m('pepe_morso'),mu=s(1500),lu=s(900),su=s(70,te),va=s(900),po=s(140);col.add(te);bu.u.uMat.value=1;col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++)mu.put((x-14.5)*.38+(y%2)*.19,(y-21)*.34,-4.2-.06*hash(x+y*31),.355,...(hash(x*3+y*17)<.5?[.20,.085,.055]:[.15,.06,.045]),0,0,1,.9);mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,ros=0,sud=0,vap=0,mo=1.5,pep=1,pq=[.62,-.62,1.55],pr=[0,0,0];
    if(!fin){ // guarda il peperoncino, morde a 1.5, silenzio, poi esplode a 2.25
      const mor=b>=1.5,avv=inn(.95,1.42,b,2),fer=ss(1.55,1.7,b),ur=back(2.2,2.35,b);ros=ss(1.75,2.5,b);sud=ss(2.0,2.8,b);vap=ss(2.25,2.4,b);
      e=faccia_(['furbo',1],['felice',.4*ss(.6,.8,b)],['deciso',avv*.6],['scossa',fer],['urlo',ur]);e.hair=0;e.eye=mix(1,1.22,Math.max(fer*.6,ur));e.jaw=mor?mix(.10+.25*Math.max(0,sin(b*TAU*4))*(b<1.75?1:0),1.45+.12*sin(t*40),ur):.75*avv;e.gx=mix(.75*(1-avv),0,fer);e.gy=mix(-.5,0,fer);e.pup=mix(.045,.026,ur);
      rx=.05-.05*avv-.16*ur+.02*sin(t*50)*ur;ry=.20*(1-avv)-.05+.03*sin(t*37)*ur;rz=.08*sin(b*PI)*(1-ur)+.03*sin(t*43)*ur;en=inn(3.3,4,b,3);
      const vic=out(0,.55,b,4);pos=V(mix(.6,mix(.4,-.2,ss(.5,3,b)),vic),mix(-.5,-.02,vic),mix(2.8,mix(8.2,6.9,ss(.5,3.2,b)),vic)-1.1*back(2.2,2.32,b)*(1-ss(2.5,3.1,b)));mira=V(0,mix(-.3,.05,vic),.3);
      mo=mor?2:1;pep=b<2.25?1:0;const k=avv;pq=[mix(1.05,.60,k),mix(-.75,-.36,k)-(mor?.5*inn(1.8,2.3,b):0),1.10];pr=[0,.3,mix(.55,-1.25,k)];
      o.fuoco=mix(pos.z-.8,.8,en);o.radiale=.22*(1-out(0,.4,b))+.40*en+.16*dopo(b,2.25,5);o.aberr=.004+.012*ur*p;o.su=250*(1-en);o.lampo=.35*dopo(b,2.25,16);o.lampoC=FU;
    }else{ // passata: sudato, sorride... e ne prende un altro
      const vo=ss(1.75,2.05,b),mor=b>=2.9,avv=inn(2.4,2.85,b,2);ros=.55*(1-.5*ss(0,2,b))+.35*ss(3.1,3.7,b);sud=1;vap=(1-ss(.3,1.4,b))*.6+ss(3.2,3.4,b);
      e=faccia_(['sforzo',1-ss(.3,.7,b)],['felice',ss(.4,.8,b)],['furbo',vo],['deciso',avv*.6],['scossa',ss(3.1,3.25,b)]);e.hair=0;e.eye=1+.15*ss(3.1,3.2,b);e.jaw=mor?.10+.22*Math.max(0,sin(b*TAU*4))*(b<3.15?1:0):mix(.20+.10*sin(t*9)*(1-vo),.80,avv);e.gx=.75*vo*(1-avv);e.gy=-.4*vo*(1-avv);
      rx=.04-.04*avv;ry=-.10+.22*vo*(1-avv);rz=.06*sin(b*2);const z=mix(3.0,8.0,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(-.4,.3,b/4),.0,z);mira=V(0,.03,.3);pep=b>1.7&&b<3.5?1:0;mo=mor?2:1;const s_=back(1.7,2.0,b);pq=[mix(1.05,.60,avv),mix(-3,mix(-.75,-.36,avv),s_)-(mor?2.5*inn(3.05,3.5,b):0),1.10];pr=[0,.3,mix(.55,-1.25,avv)];o.fuoco=z-.75;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.30,.17,.07);u.uPelle.value.set(mix(.50,.72,ros),mix(.26,.12,ros),mix(.15,.07,ros));u.uTinta.value.set(1,.10,.05);u.uTintaK.value=.50*ros*(.85+.15*p);col.rotation.set(rx,ry,rz);bu.rotation.set(0,ry*.25,rz*.2);
    p1.visible=pep&&mo==1;p2.visible=pep&&mo==2;for(const q of [p1,p2]){q.position.set(...pq);q.rotation.set(...pr);q.scale.setScalar(.52)}
    for(let i=0;i<70;i++){const f=(hash(i)+t*(.12+.3*hash(i*3)*hash(i*5)))%1,x=(hash(i*7)-.5)*1.2,y=.55-f*1.3;su.put(x*(1-.12*f),y,(y>.30?.80:y>-.05&&Math.abs(x)<.44?-3:.78)-.62*x*x*(y<-.3?1.5:1)-(y<-.4?.12:0)+.02,(.018+.026*hash(i*9))*sud,.7,.9,1,.35,0,1)}su.fine();
    for(let i=0;i<900;i++){const l=i%2?1:-1,f=(hash(i)+t*1.5)%1,k=i<520;if(k)va.put(l*(.86+1.7*f),-.02+.35*f*f+.5*f*(hash(i*3)-.4),-.1+(hash(i*5)-.5)*.7*f,(.03+.15*f)*(1-f)*vap*1.3,.95,.90,.86,.25,t*4+i,i);else va.put((hash(i*3)-.5)*.35*(1+f*3),-.52-f*.25+(hash(i*7)-.5)*f*.9,.85+f*2.6,(.02+.07*f)*(1-f)*vap*(fin||i%2?0:1)*1.5,...(i%3?FU:GI),1.5*(1-f),t*5+i,i)}va.fine();
    for(let i=0;i<900;i++){const j=i%9,x=(j-4)*.62,y=1.9-.5*cos((j-4)*.35)+.3,a=hash(i)*TAU,z=hash(i*5)*2-1,q=Math.sqrt(1-z*z),r=.15;lu.put(x+cos(a)*q*r,y+sin(a)*q*r*1.25,-3.5+z*r,.07,...(j%2?GI:FU),1.6+1.4*p*((j+Math.floor(b*4))%2),a,i)}lu.fine();
    pulviscolo(po,140,t,[1,.7,.4]);po.fine();
    punto(L,0,[-1.9,1.5,-1.6],[4+p,1.8,.4],2);punto(L,1,[1.9,1.5,-1.6],[4+p,1.4,.3],2);punto(L,2,[-2.2,-.5,2.0],[1.6+2.6*ros*(.6+.4*p),.5,.15],1.7);punto(L,3,[0,-.55,1.9],vap&&!fin?[4+2*p,1.3,.2]:[.4,.3,.3],1.1);
    luce(L,[1.35,1.15,1.0],[1.5,.55,.25],[.17,.13,.17],[.13,.06,.05],[.020,.010,.012],.03,8);L.uKey.value.set(.5,.7,.72).normalize();o.sfondo=[.013,.006,.008];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(0,-.56,.62),en);mira.lerp(V(0,-.56,-.4),ss(3.25,3.6,b))}cam.lookAt(mira);scossa(cam,t,fin?.003:.004*p+.022*dopo(b,2.25,2));
  }}}

// ---------- il peperoncino aperto a meta'
function sezione(){
  const {S,L,cam,m,s}=nuova(),pe=m('sezione'),fa=s(1500),br=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.68,2,b),x=dopo(b,1,4);L.uTime.value=t;pe.scale.setScalar(.80*back(-.12,.18,b)*(1+.04*p));pe.rotation.set(0,mix(-.7,.45,out(0,1.3,b)),.10*sin(b*PI));pe.position.set(-.12,-.15,0);pe.u.uBrace.value=.12+.35*p+.8*x;pe.u.uGonfia.value=.05*x*sin(t*60);
    faville(fa,1500,b,[FU,GI],{r:3.4,v0:1.5,sz:.06,em:1.7,e:.8,z:.6});fa.fine();for(let i=0;i<500;i++){const f=(hash(i)+t*.25*(1+hash(i*3)))%1;br.put((hash(i*5)-.5)*7+sin(f*7+i)*.3,-6+f*12,-4+hash(i*7)*5,.03+.06*hash(i*9),...(i%2?FU:GI),1.6*sin(f*PI),t*3+i,i)}br.fine();
    punto(L,0,[0,0,2.2],[1.6+p,1.1+.5*p,.7],2);punto(L,1,[-2.6,2.2,1],[1.4,.4,1.8],2);punto(L,2,[2.4,-1.8,1],[4,1,.2],2);punto(L,3,[0,0,-2.4],[5+2*p,1,.2],2.6);luce(L,[1.4,1.2,1.0],[2.4,.6,.2],[.17,.12,.15],[.12,.05,.04],[.020,.006,.006],.05,10);o.sfondo=[.024,.006,.004];
    giro(cam,mix(.35,-.3,b/2),mix(14.5,11.6,out(0,.7,b)),mix(1.6,-1,b/2),[0,.05],mix(-.18,.16,b/2));entra(cam,en,[0,.3,.9],[0,.2,-1]);scossa(cam,t,.012*p+.09*x);o.fuoco=Math.max(.6,cam.position.length()-.3);o.aberr=.004+.018*x;o.radiale=.05*p+.12*x;taglio(o,b,en,FU,FU);
  }}}

// ---------- la lingua: un paesaggio di papille che prende fuoco
function lingua(){
  const {S,L,cam,s}=nuova(34),NX=64,NZ=84,li=s(NX*NZ),pi=s(700),fi=s(1700),PA=[];for(let i=0;i<46;i++)PA.push([(hash(i)-.5)*6.6,3-hash(i*3)*9,.26+.22*hash(i*5)]);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q0=.5;L.uTime.value=t;const fro=b<q0?-1:(b-q0)*7.5;
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=(i-NX/2+.5)*.115,z=3.2-j*.115;let y=-.30*x*x*.12+.10*sin(z*1.2+t*2)+.05*sin(x*4+z*2)-.22*Math.exp(-x*x*9),k=0;for(const [a,c,r] of PA){const d=(x-a)*(x-a)+(z-c)*(z-c);if(d<r*r*1.6){const h=.62*Math.pow(Math.max(0,1-d/(r*r*1.6)),.45);if(h>k)k=h}}y+=k;const di=Math.hypot(x,z+.3),ac=cl((fro-di)*1.3),h=hash(i*7+j*131),fl=ac*(.3+.7*Math.pow(.5+.5*sin(t*9+h*20+x*3),2))*(k>.1?1:.4);li.put(x,y-1.2,z,.122,...[mix(.72+.16*k,1,ac),mix(.22+.18*k,.26,ac),mix(.24+.16*k,.05,ac)],fl*(.35+.45*p)*(h<.5?1:.15),0,1,.55+.7*k)}li.fine();
    for(let i=0;i<700;i++){const n=q0-.25+hash(i)*1.4,f=cl((b-n)/.28),x=(hash(i*3)-.5)*5.5*(.2+n),z=2-hash(i*5)*6;pi.put(x,mix(6,-.6,f*f),z,f<1&&f>0?.10+.10*hash(i*7):0,...(i%2?FU:GI),2.4,f*9+i,i)}pi.fine();
    for(let i=0;i<1700;i++){const a=hash(i)*TAU,R=Math.sqrt(hash(i*3))*5,x=cos(a)*R,z=sin(a)*R-.6,f=(hash(i*5)+t*(1+hash(i*7)))%1,v=fro>R?1:0;fi.put(x+.2*sin(f*6+i),-.9+f*(1.5+1.2*hash(i*9)),z,(.11*(1-f)+.02)*v*(i%5<2?1:0),1,mix(.50,.06,f),.03,1.25*(1-f*.6),t*4+i,i)}fi.fine();
    const k=ss(q0,q0+.4,b);punto(L,0,[0,1.4,.5],[1.4+2.4*k+1.2*p*k,1.1+.4*k,.8*(1-k)+.2],3);punto(L,1,[-2.8,1.6,-2],[1.2+4*k,.5+.8*k,.7],2.6);punto(L,2,[2.8,1.6,-2],[1.2+4*k,.5+.8*k,.7],2.6);punto(L,3,[0,2,3],[1.4,.9,.9],2);luce(L,[1.05,.90,.92],[1.5,.5,.5],[.17,.11,.15],[.12,.05,.06],[.03*k+.014,.006,.010],.07,9);o.sfondo=[.018+.03*k,.005,.007];
    cam.position.set(mix(-1.6,1.2,b/2),mix(3.6,2.3,ss(0,1.6,b)),mix(10.5,8.6,ss(0,1.8,b)));cam.lookAt(0,-.55,-.6);cam.rotateZ(mix(.12,-.12,b/2));entra(cam,en,[0,-.2,1],[0,-1,-1]);const u=dopo(b,q0,5);scossa(cam,t,.012*p+.10*u);o.fuoco=mix(8.5,2,en);o.radiale=.10*u;o.lampo=.3*dopo(b,q0,18);taglio(o,b,en,FU,FU);if(b>.4&&b<1.7)o.lampoC=GI;o.su=300*(1-en);
  }}}

// ---------- l'allarme antincendio
function allarme(){
  const {S,L,cam,m,s}=nuova(),ca=m('campana'),mu=s(1400),ma=s(260),on=s(900),sp=s(700);for(let y=0;y<44;y++)for(let x=0;x<30;x++)mu.put((x-14.5)*.36,(y-21.5)*.34,-1.0-.04*hash(x+y*30),.345,...((x>>2)+(y>>2)&1?[.17,.16,.20]:[.14,.13,.17]),0,0,1,.85);mu.fine();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q0=.25,su=b>q0?1:0,v=su*sin(t*95),ro=t*9;L.uTime.value=t;ca.position.set(.05*v,.03*su*cos(t*80),0);ca.rotation.set(.03*v,.04*su*cos(t*70),.03*v);ca.scale.setScalar(.92*(1+.05*p*su));
    for(let i=0;i<260;i++){const k=i/260,a=-1.9+(su?.13*Math.max(0,sin(t*47)):.45);if(i<170){const q=k*1.53*1.9;ma.put(2.05-.35*0+cos(a+PI*.5)*q*.6-.35*q,-1.95+q*.55,.55+.04*(i%3),.10,.72,.72,.76,.02)}else{const j=i-170,x=(j%5-2)*.09,y=((j/5|0)%6-2.5)*.09,z=((j/30|0)-1)*.09;ma.put(1.12+x+(su?-.12*Math.max(0,sin(t*47)):.25),-.42+y,.75+z,.10,.92,.72,.28,.05)}}ma.fine();
    for(let i=0;i<900;i++){const j=i%5,f=((t*2.6+j/5)%1),a=hash(i)*TAU,R=1.7+f*3.6;on.put(cos(a)*R,sin(a)*R,.2+.4*sin(a*8+j),.075*(1-f)*su,...(j%2?FU:GI),2.4*(1-f),a,0)}on.fine();schegge(sp,700,(b-q0)*BAR,[1.1,-.4,1],[GI,FU,BI],{v:5,g:3,vita:.7});sp.fine();
    punto(L,0,[cos(ro)*2.8,sin(ro)*2.8,1.6],[su*7,su*.6,su*.3],2.2);punto(L,1,[-cos(ro)*2.8,-sin(ro)*2.8,1.6],[su*7,su*.6,su*.3],2.2);punto(L,2,[0,.5,3],[1.4,1.1,.9],2);punto(L,3,[1.1,-.4,1.6],[4*su*Math.abs(v),2.6*su*Math.abs(v),.6],1);luce(L,[1.1,1.0,1.0],[1.2,.4,.6],[.14,.13,.18],[.10,.06,.06],[.02,.008,.012],.05,13);L.uKey.value.set(-.5,.65,.75).normalize();o.sfondo=[.012,.006,.010];
    giro(cam,mix(-.55,.42,b/2),mix(15.5,12.6,out(0,.9,b)),mix(-1.8,1.4,b/2),[0,0],mix(.14,-.12,b/2));entra(cam,en,[0,0,1.6],[0,0,0]);scossa(cam,t,(.02+.03*p)*su);o.fuoco=Math.max(.6,cam.position.length()-.8);o.aberr=.004+.010*su*p;o.radiale=.06*p*su;taglio(o,b,en,FU,BI);
  }}}

// ---------- il termometro impazzito
function termometro(){
  const {S,L,cam,s}=nuova(),ve=s(2600),me=s(2400),sc=s(1700),vp=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.25,rot=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,5),liv=mix(-1.1,2.75,ss(.05,.5,b)*.55+.45*inn(.5,q0,b,2)),tr=rot?0:.05*ss(.5,q0,b);L.uTime.value=t;const X0=sin(t*75)*tr,Y0=cos(t*83)*tr;
    // vetro: tubo aperto davanti e bulbo
    for(let j=0;j<62;j++)for(let i=0;i<20;i++){const a=PI+(i+.5)/20*PI,y=-1.2+j*.072,h=hash(i+j*20),g=rot&&y>-.2;const w=g?f*(2+6*h):0;ve.put(X0+cos(a)*.50*(1+w*1.1)+(g?(h-.5)*w:0),Y0+y+(g?(h-.2)*w-4*f*f:0),sin(a)*.50*(1+w)+(g?w*1.6*(hash(h*99)-.3):0),.085*(g?Math.max(0,1-f*.7):1),.62,.80,.90,.10+(rot?.4*u:0),g?f*9*h:0,i)}for(let i=0;i<900;i++){const z=1-2*(i+.5)/900,a=i*2.39996,q=Math.sqrt(1-z*z);if(sin(a)*q<.25)ve.put(X0+cos(a)*q*.92,Y0-1.85+z*.92,sin(a)*q*.92,.105,.62,.80,.90,.10)}ve.fine();
    for(let i=0;i<1100;i++){const r=.80*Math.cbrt(hash(i)),a=hash(i*3)*TAU,z=hash(i*5)*2-1,q=Math.sqrt(1-z*z);me.put(X0+cos(a)*q*r,Y0-1.85+z*r,-Math.abs(sin(a)*q*r)+.05,.12,1,.10,.05,.5+1.2*p,i,i,.7)}for(let i=0;i<1300;i++){const y=mix(-1.2,liv,hash(i)),r=.37*Math.sqrt(hash(i*3)),a=hash(i*5)*TAU,h=hash(i*7);if(!rot)me.put(X0+cos(a)*r,Y0+y,sin(a)*r-.02,.11,1,mix(.06,.42,cl((y+1)/4)),.04,.6+1.2*p+.8*cl(y/2),i,i,.8);else{const v=2+8*h;me.put(cos(a)*v*f*.6,-.2+(3+7*hash(i*9))*f-7*f*f,sin(a)*v*f*.6,.13*Math.max(0,1-f*.6),1,.20,.04,1.4*Math.max(0,1-f),f*9,i)}}me.fine();
    // tacche ai lati e lineetta dei 43 gradi
    for(let k=0;k<16;k++){const y=-1.1+k*.27,l=k%5==0?6:3;for(let i=0;i<l;i++)sc.put(X0+.78+i*.10,Y0+y,-.15,.075,...(k>9?FU:BI),k>9?.9+p:.25)}for(let i=0;i<14;i++)sc.put(X0-.72-i*.085,Y0+1.60,-.1,.085,...GI,2+1.6*p);schegge(sc,900,f,[0,1,.2],[[.7,.9,1],FU,GI],{v:8,g:5,vita:1.1,sz:.11,su:1.2});sc.fine();
    for(let i=0;i<500;i++){const h=(hash(i)+t*.5)%1;vp.put((hash(i*3)-.5)*1.4*(1+h*2)+sin(h*6+i)*.2,1.8+h*3.4,-.3+(hash(i*5)-.5),(.05+.15*h)*(1-h)*ss(.4,1.2,b)*1.3,.5,.4,.38,.06,t+i,i)}vp.fine();
    punto(L,0,[0,-1.7,1.8],[5+2*p,.8,.3],1.8);punto(L,1,[0,mix(-1,2.4,ss(0,q0,b)),1.6],[4+2*p+8*u,1.4+4*u,.3+2*u],1.6);punto(L,2,[-3,2,2],[.5,.9,1.8],2.4);punto(L,3,[3,-1,2],[1.6,.5,.3],2);luce(L,[1.1,1.05,1.1],[1.0,1.0,1.8],[.14,.14,.20],[.12,.05,.05],[.018,.008,.014],.05,13);o.sfondo=[mix(.010,.035,ss(0,q0,b)),.006,.012];
    giro(cam,mix(.5,-.35,b/2),mix(16.5,13.4,out(0,1.1,b))+1.4*out(q0,2,b),mix(-1.6,1.5,b/2),[0,.25],mix(-.14,.12,b/2));scossa(cam,t,.012*p+.04*ss(.5,q0,b)*(rot?0:1)+.22*u);o.fuoco=cam.position.length()-.3;o.radiale=.05*p+.2*u;o.aberr=.004+.022*u;o.lampo=.6*dopo(b,q0,14);taglio(o,b,inn(1.72,2,b),BI,[.02,.01,.01]);if(b>.5&&b<1.72)o.lampoC=GI;
  }}}

// ---------- la casa "in fiamme": le fiamme sono di cartone
function teatro(){
  const {S,L,cam,m,s}=nuova(),ca=m('casa'),fi=s(2600),pa=s(1500),so=s(300),FI=['....#....','....##...','...###...','...###.#.','.#.####..','.##.###..','.########','#########','##oooo###','#ooooooo#','#oo...oo#','.#ooooo#.'],P=[];for(let k=0;k<5;k++)P.push([(k-2)*1.0,.25+.4*(k%2),.62+.30*((k*2)%5)/4,k]);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,rot=ss(q0-.02,q0+.02,b);L.uTime.value=t;ca.scale.setScalar(1.0);ca.position.set(0,-.05,-.7);let u=0;
    P.forEach(([x,z,sc,k])=>{const c=q0+.10+k%5*.10,an=PI*.5*(b<c?0:1-Math.exp(-(b-c)*0)*Math.pow(1-cl((b-c)/.22),2))*(b<c?0:1),vi=1-rot;u=Math.max(u,dopo(b,c+.18,12));pixel(FI,(i,j,q)=>{const Y=(j+5.5)*.165*sc*(1+.10*vi*sin(t*13+k*2+i)),X=i*.165*sc+.10*vi*sin(t*9+j*.7+k)*(j+5)/11;const y=Y*cos(an),zz=Y*sin(an);fi.put(x+X,-1.88+y+.05,z+.25+zz,.168*sc,...(q=='o'?GI:FU),vi*(q=='o'?.9:.55)*(1+.6*p)+.04,an,1.57);if((i+j)%2==0)fi.put(x+X,-1.88+y+.05*cos(an)-.0,z+.25+zz-.10*cos(an)+.0,.165*sc,.62,.44,.26,0,an,1.57)})});fi.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pa.put((i-24.5)*.30,-2.02-.02*hash(i+j*50),4.5-j*.30,.29,...(j%3?[.30,.17,.10]:[.24,.13,.08]),0,0,1,.85);pa.fine();
    for(let i=0;i<300;i++){const f=(hash(i)+t*.4)%1;so.put((hash(i*3)-.5)*3+sin(f*7+i)*.3,f*5,-.7+(hash(i*5)-.5),(.05+.13*f)*(1-f)*(1-rot)*1.4,.22,.17,.17,.05,t+i,i)}so.fine();
    const k=1-rot;punto(L,0,[-1,.0,1.6],[3.4*k+p*1.4*k,1.2*k,.2*k],2.4);punto(L,1,[1.2,.3,1.6],[3.4*k+p*1.4*k,1.1*k,.2*k],2.4);punto(L,2,[-2.6,3.4,3],[2.4*rot,2.2*rot,2.0*rot],3.4);punto(L,3,[2.6,3.4,3],[2.4*rot,2.2*rot,2.0*rot],3.4);const z0=mix(.5,1.1,rot);luce(L,[1.2*z0,1.1*z0,1.05*z0],[1.4*k+.5,.5,.4+.8*rot],[.13,.12,.16],[.12,.07,.05],[.018*k+.006,.007,.010],.05,14);L.uKey.value.set(-.35,.75,.7).normalize();o.sfondo=[.025*k+.005,.006,.008];
    giro(cam,mix(-.45,.40,b/2),mix(17.5,14.8,out(0,.8,b)),mix(.4,3.2,ss(.4,1.8,b)),[0,-.35],mix(-.08,.06,b/2));scossa(cam,t,.012*p*k+.05*u);o.fuoco=cam.position.length()-.8;o.radiale=.04*p*k+.04*u;o.sat=mix(1.18,.95,rot);taglio(o,b,inn(1.74,2,b),[.02,.01,.01],AC);
  }}}

// ---------- l'idrante: sudore e lacrime
function idrante(){
  const {S,L,cam,m,s}=nuova(),id=m('idrante'),ac=s(4200),pa=s(1400),sc=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.5,ap=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),sal=2.1*ss(q0,2.9,b);L.uTime.value=t;const tr=ap?.025+.03*p:.03*ss(.1,q0,b);id.position.set(sin(t*71)*tr,-.35+cos(t*83)*tr+(ap?.12*u:0),0);id.rotation.set(0,.25+.03*sin(t*50)*u,.03*sin(t*61)*tr*10);id.scale.setScalar(.92*(1-.05*u+(ap?0:.05*ss(.2,q0,b)*(1+sin(t*40)*.3))));
    for(let i=0;i<4200;i++){const h=j=>hash(i*3.3+j*7),k=i%5,v=(h(1)+t*(1.1+.5*h(2)))%1,T=v*1.15,c=ap&&f>T*.6?1:0;let x,y,z;if(k<3){const l=k%2?1:-1;x=l*(1.0+(3.0+1.2*h(3))*T);y=-.30+(2.6+1.8*h(4))*T-5.2*T*T+(h(5)-.5)*.35;z=(h(6)-.5)*(.25+1.6*T)}else{const a=h(3)*TAU,w=(.3+1.5*h(4))*T;x=cos(a)*w;y=1.0+(5.2+2.6*h(5))*T-6.5*T*T;z=sin(a)*w}if(y<-2.3+sal*.4){y=-2.3+sal*.4+.1*h(7);}ac.put(x,y,z,(.05+.10*h(8))*c*(1-.3*v),...(h(9)<.25?BI:[mix(.12,.35,h(10)),mix(.50,.80,h(10)),1]),h(9)<.25?.9:.35+.3*p,t*6+i,i)}ac.fine();
    for(let j=0;j<28;j++)for(let i=0;i<50;i++){const x=(i-24.5)*.30,z=4.2-j*.32,w=ss(q0,q0+.7,b);pa.put(x,-2.45+w*(sal*.4+.08*sin(x*2.4+t*7)+.07*cos(z*2-t*6)),z,.31,...(w>.4?[.10+.08*hash(i+j*50),.42+.2*hash(i*3+j),.80]:[.15,.13,.15]),w*(hash(i*7+j*11)<.10?1.2:.10),0,1,.9)}pa.fine();schegge(sc,900,f,[0,.9,.2],[AC,BI,[.9,.7,.2]],{v:7,g:6,vita:.9,su:1.3,sz:.12});sc.fine();
    punto(L,0,[-2.4,1.8,2.4],[1.6,2.4+p,3.6+p],2.6);punto(L,1,[2.4,.4,2.4],[1.2,2.0+p,3.2+p],2.6);punto(L,2,[0,-1.2,2.4],[2.6,1.2,.7],2);punto(L,3,[0,2.6,.8],[ap?1+6*u:.4,ap?2+6*u:.3,ap?3+6*u:.3],2.4);luce(L,[1.2,1.2,1.3],[.6,1.3,2.4],[.14,.17,.25],[.08,.07,.10],[.006,.014,.028],.05,13);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.004,.010,.022];
    giro(cam,mix(-.55,.55,b/3),mix(14,11.4,out(0,.8,b))+1.8*ss(q0,1.6,b),mix(-1.2,2.0,b/3),[0,.10],mix(.12,-.12,b/3));scossa(cam,t,.012*p+.16*u);o.fuoco=cam.position.length()-.7;o.radiale=.04*p+.16*u;o.aberr=.004+.016*u;o.lampo=.4*dopo(b,q0,16);taglio(o,b,inn(2.74,3,b),AC,AC);if(b>.45&&b<2.7)o.lampoC=BI;
  }}}

// ---------- acqua contro latte
function bicchiere(){
  const {S,L,cam,m,s}=nuova(),bi=m('bicchiere'),li=s(3600),ol=s(1500),ge=s(1100),ta=s(700);for(let i=0;i<700;i++){const r=4.6*Math.sqrt((i+.5)/700),a=i*2.39996;ta.put(cos(a)*r,-1.9,sin(a)*r,.33,.20,.13,.10,0,a,0,.9)}ta.fine();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.74,2,b),la=ss(1.0,1.45,b),liv=mix(-1.4,1.15,ss(.02,.38,b)),u=dopo(b,1,5);L.uTime.value=t;bi.scale.setScalar(1.12*(1+.03*u*sin(t*40)));const g=1.12,fr=mix(1.4,-1.7,la);
    for(let i=0;i<3600;i++){const y=mix(-1.42,liv,hash(i)),r=(.90+.12*(y+1.7)/3.4)*Math.pow(hash(i*3),.35)*.97,a=PI+hash(i*5)*PI,h=hash(i*7),bi_=y>fr+.25*sin(a*5+t*6)?1:0,yy=y>liv-.12?liv+.05*sin(a*4+t*8)+.04*cos(r*9-t*7):y;li.put(cos(a)*r*g,yy*g,sin(a)*r*g*.99,.115,...(bi_?[.97,.94,.88]:[.12+.12*h,.45+.2*h,.85]),bi_?.12:.10+(h<.06?1:0),i,i,.55+.45*h)}li.fine();
    // gocce d'olio piccante: l'acqua le sposta, il latte le porta via
    for(let i=0;i<1500;i++){const j=i%14,x=.62*sin(j*2.4+t*(.8+.2*(j%3))),y=-.9+1.8*((hash(j*3)+.35*sin(t*.9+j))%1+.0)*.9,R=(.15+.09*hash(j*5))*(1-ss(fr+1.5>y?0:1,1,1))*1,pres=y>fr?1-ss(.0,.5,y-fr):1,a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z);const rr=(.15+.10*hash(j*5))*pres;ol.put((x+cos(a)*q*rr)*g,(y*(liv>0?1:.3)+z*rr)*g,-.02+Math.abs(sin(a)*q*rr)*g,.062*(pres>.05?1:0)*ss(.3,.45,b),...(i%3?FU:GI),1.0+1.2*p,a,i)}ol.fine();
    for(let i=0;i<1100;i++){const k=i<700,f=(hash(i)+t*(1.8+hash(i*3)))%1;if(k){const la_=b>.93,v=b<.40||(la_&&b<1.6)?1:0,r=.17*Math.sqrt(hash(i*5))*(1+.4*f);ge.put(-.30+cos(i)*r,mix(5.2,Math.max(liv,-1.3)*g,f*f*.5+f*.5),-.35+sin(i)*r,(.07+.06*hash(i*7))*v,...(la_?BI:AC),la_?.25:.5,t*5+i,i)}}schegge(ge,400,(b-1)*BAR,[0,1.3,.1],[BI],{v:3.4,g:7,vita:.8,su:1.6,sz:.10,em:.4});ge.fine();
    punto(L,0,[-2.4,1.6,2.2],mix(0,1,la)>.5?[2.6,2.5,2.2]:[.6,1.8,3.2],2.4);punto(L,1,[2.4,-.6,2.2],[2.2,1.2,.6],2.2);punto(L,2,[0,.2,1.7],[1.6+p,.7,.3],1.5);punto(L,3,[0,0,-2.4],la>.5?[2,1.9,1.6]:[.4,1.6,3],2.4);luce(L,[1.15,1.15,1.15],[.8,1.3,2.0],[.15,.17,.22],[.11,.08,.07],[.010,.012,.018],.05,12);o.sfondo=[mix(.004,.014,la),mix(.010,.012,la),mix(.020,.014,la)];
    giro(cam,mix(.45,-.35,b/2),mix(14.8,12.4,out(0,.9,b)),mix(2.6,.2,b/2),[0,0],mix(-.12,.12,b/2));entra(cam,en,[0,.2,1.1],[0,0,-1]);scossa(cam,t,.012*p+.06*u);o.fuoco=Math.max(.6,cam.position.length()-.6);o.radiale=.06*u;o.lampo=.25*dopo(b,1,16);taglio(o,b,en,AC,BI);if(b>.5)o.lampoC=BI;
  }}}

// ---------- la pignatta: il premio
function pignatta(){
  const {S,L,cam,m,s,g}=nuova(),pg=g(),pi=m('pignatta',pg),fu=s(80,pg),ba=s(420),ca=s(2200),co=s(700),CO=[[1,.30,.55],[.2,.8,.95],GI,[.55,.90,.25],[.75,.45,1]];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),C=[.25,.5,.75],q0=1.0,rot=b>=q0,f=(b-q0)*BAR;let u=0,osc=0;L.uTime.value=t;C.concat(q0).forEach((c,i)=>{u=Math.max(u,dopo(b,c,9));if(b>c)osc+=(i%2?-1:1)*.38*Math.exp(-(b-c)*3.5)*cos((b-c)*17)});
    pg.position.set(0,4.2,0);pg.rotation.set(0,.25*sin(t*1.5),osc);pi.position.set(0,-4.0,0);pi.rotation.z=.1*sin(t);pi.scale.setScalar(.92*(1-.08*u));pi.u.uCen.value.set(0,0,0);pi.u.uEsp.value=rot?f*6.5:0;pi.u.uChiudi.value=rot?ss(.4,1.1,f):0;for(let i=0;i<80;i++)fu.put(.03*sin(i),-2.1+i*.09,0,.07,.85,.72,.5,.02);fu.fine();
    // bastone
    let a=1.1;C.concat(q0).forEach(c=>{const d=b-c;if(d>-.12)a=d<0?mix(1.1,-.05,inn(-.12,0,d,2)):mix(-.05,1.1,ss(.02,.12,d))});if(b>q0+.1)a=1.1+2*(b-q0);for(let i=0;i<420;i++){const q=(i/420)*3.4,r=.13*Math.sqrt(hash(i)),w=hash(i*3)*TAU,x=q-.0;ba.put(3.9-cos(a)*(3.4-x)*1.0+cos(w)*r*.4,-1.5+sin(a)*(3.4-x)+cos(w)*r+.9,.7+sin(w)*r,.12,...(Math.floor(q*4)%2?[.95,.85,.65]:[.85,.12,.15]),.03,w,i)}ba.fine();
    for(let i=0;i<2200;i++){const h=j=>hash(i*3.1+j*5),A=h(1)*TAU,v=1+6*h(2),F=rot?f:0,x=cos(A)*v*F*.8,y=.2+(2.5+5*h(3))*F-5.5*F*F,z=(h(4)*2-.8)*v*F*.8;ca.put(x,Math.max(-3.4+.3*h(6),y),z,rot?.05+.10*h(5):0,...CO[i%5],.35+(i%7==0?1.6:0)+.5*p,F*(5+9*h(7)),i)}ca.fine();
    for(let i=0;i<700;i++){const w=(hash(i)+t*.12*(1+hash(i*3)))%1;co.put((hash(i*5)-.5)*8+sin(t*2+i)*.2,5.5-w*10,-3.5+hash(i*7)*6,.05+.05*hash(i*9),...CO[i%5],.4,t*4+i,i)}co.fine();
    const e=rot?1+2*dopo(b,q0,3):.8;punto(L,0,[-2.4,2,2.4],[3*e,1.2*e,2*e],2.6);punto(L,1,[2.4,-1,2.4],[.8*e,2.2*e,2.8*e],2.6);punto(L,2,[0,0,2.6],[2*e+p,1.5*e,.5*e],2);punto(L,3,[0,2,-2.5],[2.6,.8,2.8],3);luce(L,[1.35,1.2,1.2],[1.6,.8,1.8],[.18,.15,.22],[.13,.08,.09],[.018,.010,.022],.05,13);o.sfondo=[.014,.007,.018];
    giro(cam,mix(-.4,.4,b/2),mix(17,14.4,out(0,.8,b))+.8*ss(q0,2,b),mix(-1.8,1.2,b/2),[0,.05],mix(.10,-.10,b/2));scossa(cam,t,.012*p+.08*u+.12*dopo(b,q0,5));o.fuoco=cam.position.length()-.6;o.radiale=.05*u+.14*dopo(b,q0,5);o.lampo=.5*dopo(b,q0,14);taglio(o,b,0,BI,[0,0,0]);if(b>.5)o.lampoC=[1,.8,.5];o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,sezione()],[6,8,lingua()],[8,10,allarme()],[10,12,termometro()],[12,14,teatro()],[14,17,idrante()],[17,19,bicchiere()],[19,21,pignatta()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
