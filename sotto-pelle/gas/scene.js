// Il video sul gas dei palloncini: si ride, e intanto si scoprono i nervi. 174 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=174,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const CIE=[.35,.80,1],COR=[1,.34,.32],GIA=[1,.80,.18],BIA=[.96,.98,1],VER=[.3,1,.45],NOT=[.05,.07,.16],COL=[COR,CIE,GIA];
const base_=(L,o,k=1)=>{luce(L,[1.1*k,1.1*k,1.12*k],[.6*k,1.2*k,1.9*k],[.14,.16,.24],[.08,.08,.12],[.010,.014,.034],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.007,.010,.028]};

function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),le=m('lentiggini',te),ma=m('maglia',col),PA=[...Array(9)].map((_,i)=>m(['pal_r','pal_c','pal_g'][i%3])),fi=s(900),mu=s(1500),sc=s(1500),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34,k=Math.floor((x+y)/3)%2;mu.put(X,Y,-4.4,.355,...(k?[.07,.10,.22]:[.045,.065,.15]),0,0,1,.9)}mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,gon=0,su=0,via=0;const ri=Math.abs(sin(t*19));
    if(!fin){ // ride, poi la testa si gonfia e si stacca verso l'alto
      const r=ss(.3,.5,b);gon=ss(1.2,3.0,b)*.17+.05*dopo(b,1.25,5);su=ss(1.5,3.1,b)*.42;e=faccia_(['felice',1],['sveglio',.3*(1-r)],['sforzo',.35*r]);e.hair=0;e.jaw=.10+r*(.38+.28*ri);e.open=mix(.9,.34,r);e.openL=0;e.eye=1+.14*ss(1.3,1.5,b);if(b>1.3)e.open=.95;e.gx=.3*sin(b*3);
      rx=-.10-.07*ri*r;ry=-.2+.28*ss(.3,3.2,b);rz=.10*sin(b*PI)*r+.08*su*sin(t*3);en=inn(3.15,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.25,ss(.5,3.2,b)),vic),mix(.1,.0,vic),mix(2.9,mix(8.8,7.7,ss(.5,3.1,b))-.7*back(1.25,1.4,b)*(1-ss(1.8,2.5,b)),vic));mira=V(0,mix(.1,.05,vic)+su*.3,.3);o.fuoco=mix(pos.z-.8,.7,en);o.radiale=.22*(1-out(0,.4,b))+.42*en;o.aberr=.004+.006*p;o.su=250*(1-en);
    }else{ // ride ancora; i palloncini scoppiano; non sente piu' la faccia
      const sm=ss(1.85,2.15,b);e=faccia_(['felice',1-sm],['sforzo',.35*(1-sm)],['paura',.55*sm]);e.hair=0;e.jaw=(1-sm)*(.10+.34*ri)+.10*sm;e.open=mix(.36,.95,sm);e.openL=-.45*sm;e.eye=1+.06*sm;e.gx=sm*.35*sin(b*4);e.gy=-.2*sm;
      rx=mix(-.08-.06*ri,.06,sm);ry=-.14+.25*ss(0,3.6,b);rz=.10*sin(b*PI)*(1-sm)+.10*sm;const z=mix(3.0,8.1,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(.5,-.3,b/4),0,z);mira=V(0,0,.3);via=sm;o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.28,.60,.34);u.uPelle.value.set(.72,.40,.34);te.m[0].u.uTinta.value.set(.55,.66,1);te.m[0].u.uTintaK.value=.30*via;col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.set(1+gon+.014*p,1+gon*.9+.014*p,1+gon);te.position.y=.80+su*.55;ma.position.y=.80;
    PA.forEach((x,i)=>{const l=i%2?1:-1,X=l*(1.15+.55*((i*.37)%1)),Z=-1.5-.9*((i*.61)%1),Y0=.9+1.5*((i*.53)%1),tp=fin?.5+i*.19:99,vivo=b<tp;const Y=Y0+.12*sin(t*1.8+i)+(fin?0:-4*(1-out(.05*i,.6+.05*i,b,3)));x.position.set(X+.08*sin(t*1.3+i*2),Y,Z);x.rotation.set(.08*sin(t*2+i),0,.12*sin(t*1.5+i));x.scale.setScalar(.72*(1+.03*p));x.visible=vivo;for(let k=0;k<50;k++){const q=k/50;fi.put(X+.08*sin(t*1.3+i*2)*(1-q)+.10*sin(q*7+t*2+i)*q,Y-.72-q*3.2,Z,vivo?.022:0,.8,.85,.95,.1)}
      if(fin&&!vivo){const f=(b-tp)*BAR;for(let k=0;k<110;k++){const a=hash(k+i*50)*TAU,w=hash(k*3+i)*2-1,qz=Math.sqrt(1-w*w),F=(1-Math.exp(-f*6))*(.6+1.3*hash(k*5+i));sc.put(X+cos(a)*qz*F,Y+w*F-1.6*f*f,Z+sin(a)*qz*F,.075*cl(1.3-f),...COL[i%3],.5,f*8+k,k)}}});fi.fine();
    if(!fin)for(let i=0;i<500;i++){const f=(hash(i)+t*.14)%1;sc.put((hash(i*5)-.5)*5,3-6*f,-3.2+2.6*hash(i*7),.035+.03*hash(i*9),...COL[i%3],.15,t*2+i,i)}sc.fine();pulviscolo(po,140,t,[.8,.9,1]);po.fine();
    punto(L,0,[-2.0,1.6,-1.5],[.5,1.5,2.7],2.3);punto(L,1,[2.0,1.0,-1.5],[2.7,.9,.7],2.2);punto(L,2,[-.9,.9+.3*sin(b),1.9],[2.0,1.6,.9],1.3);punto(L,3,[2.1,-.5,2],[.6,.6,1.1],1.8);luce(L,[1.15,1.08,1.02],[.6,1.1,1.7],[.15,.15,.20],[.08,.08,.11],[.010,.012,.026],.03,8);L.uKey.value.set(-.5,.65,.7).normalize();o.sfondo=[.007,.009,.020];
    cam.position.copy(pos);if(en>0){const Y=-.34+su*.8;cam.position.lerp(V(0,Y,1.02),en);mira.lerp(V(0,Y,.3),ss(3.1,3.45,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:-.04)*sin(b*2.1));scossa(cam,t,.006*p+(fin?.03*Math.max(...PA.map((_,i)=>dopo(b,.5+i*.19,14))):0));
  }}}

// ---------- ghiacciolo: il gas esce gelido
function ghiaccio(){
  const {S,L,cam,m,s}=nuova(),gh=m('ghiacciolo'),br=s(2200),fu=s(1600),sp=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.74,2,b),cr=out(.2,1.3,b,2);L.uTime.value=t;gh.position.set(0,.35,0);gh.rotation.set(0,.35*sin(b*2.4),.08*sin(b*4));gh.scale.setScalar(1.05*(1+.03*p));
    for(let i=0;i<2200;i++){const k=i%22,n=i/22|0,x=(hash(n)-.5)*1.7,top=n%3==0,y=top?1.35+.3*hash(n*3):-.75-.1*hash(n*3),l=(.35+.9*hash(n*5))*cr,q=k/22,a=gh.rotation.y,z=(hash(n*7)-.5)*.5;br.put(x*cos(a)+z*sin(a),top?y+q*l*.35:y-q*l,-x*sin(a)+z*cos(a),.10*(1-q)*(l>.05?1:0),.80,.95,1,.15+.4*q,0,a)}br.fine();
    for(let i=0;i<1600;i++){const f=(hash(i)+t*.45)%1,x=(hash(i*3)-.5)*2;fu.put(x*(1+.8*f)+.2*sin(t*2+i),-.6-2.2*f,(hash(i*5)-.5)*1.8*(1+f),(i%4?0:.03+.07*hash(i*7))*sin(f*PI),.60,.78,.95,.05,t+i,i,.8)}fu.fine();for(let i=0;i<900;i++){const a=hash(i)*TAU,f=(t*.5+hash(i*3))%1,r=.6+4.5*f;sp.put(cos(a)*r,.3+sin(a)*r,-.8+1.6*hash(i*5),.035*(1-f),...BIA,1.2,i,i)}sp.fine();
    base_(L,o);punto(L,0,[-2.4,2,2.6],[.8,1.8,3.0],2.8);punto(L,1,[2.4,.2,2.6],[2.4,1.0,.9],2.5);punto(L,2,[0,.6,2.2],[1.3+p,1.3,1.2],1.9);punto(L,3,[0,1,-2.4],[.5,1.5,3],3);
    giro(cam,mix(.45,-.45,b/2),mix(17,14.4,out(0,.9,b)),mix(-1.0,1.2,b/2),[0,.1],mix(.14,-.14,b/2));entra(cam,en,[0,.5,1.4],[0,.5,0]);scossa(cam,t,.012*p);o.fuoco=Math.max(.7,cam.position.length()-.7);taglio(o,b,en,BIA,CIE);
  }}}

// ---------- il pesce nella boccia: l'aria se ne va
function boccia(){
  const {S,L,cam,m,s}=nuova(),pe=m('pesce'),va=s(1500),ac=s(2200),bo=s(300),pa=s(1500),ga=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b),liv=mix(.75,-1.02,ss(.15,1.75,b)),cy=-.15,R=1.5,sl=.07*sin(t*5);L.uTime.value=t;
    for(let i=0;i<1500;i++){const v=1-2*(i+.5)/1500,a=i*2.39996,q=Math.sqrt(1-v*v),bo_=v>.78;if(bo_)continue;va.put(cos(a)*q*R,cy+v*R,sin(a)*q*R,i%3?.034:.05,.70,.90,1,.30,0,a)}for(let i=0;i<90;i++){const a=i/90*TAU;va.put(cos(a)*.95,cy+1.17,sin(a)*.95,.10,.75,.90,1,.25,0,a)}va.fine();
    for(let i=0;i<2200;i++){const su=i<900;if(su){const rr=Math.sqrt(Math.max(.02,R*R-(liv*1.0)**2))*.95,r=rr*Math.sqrt((i+.5)/900),a=i*2.4;ac.put(cos(a)*r,cy+liv+sl*cos(a)*r+.03*sin(r*8-t*9),sin(a)*r,.11,...CIE,.35,a,0)}else{const v=-1+hash(i)*(liv+1.5)/1.5,y=Math.min(liv,v*R),q=Math.sqrt(Math.max(0,R*R-y*y))*.96,a=hash(i*3)*TAU;ac.put(cos(a)*q,cy+y,sin(a)*q,sin(a)*q>.2?(i%3?0:.035):.085,.10,.34,.62,.10,a,0)}}ac.fine();
    const py=cy+Math.max(-1.12,liv-.55)+.04*sin(t*6),an=ss(.8,1.5,b);pe.position.set(.45*sin(t*2.6)*(1-an),py+.10*an*Math.abs(sin(t*14)),.45);pe.rotation.set(an*.9*(1+.2*sin(t*17)),cos(t*2.6)>0||an>.3?0:PI,.15*sin(t*9)+.3*an*sin(t*19));pe.scale.set(1.55,1.55*(1+.05*sin(t*12)),1.55);
    for(let i=0;i<900;i++){const f=(hash(i)+t*.5)%1,a=hash(i*3)*TAU,r=.9*Math.sqrt(hash(i*5))*(1-.3*f);ga.put(cos(a)*r,cy+2.6-f*(2.6-liv-.1),sin(a)*r-.35,(i%2?0:.05+.05*hash(i*7))*sin(f*PI),...COL[i%3].map(v=>v*.8),.25,t+i,i)}ga.fine();for(let i=0;i<300;i++){const f=(hash(i)+t*.8)%1,x=.45*sin(t*2.6)*(1-an)+.4+(hash(i*3)-.5)*.3;bo.put(x,py+f*(cy+liv-py),.4+(hash(i*5)-.5)*.3,.04*(1-an*.8),.9,1,1,.6,0,0)}bo.fine();piano(pa,-1.72,(i,j)=>(i+j)%2?[.10,.14,.30]:[.06,.09,.20]);pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[.7,1.7,3.0],2.8);punto(L,1,[2.5,.6,2.6],[2.5,1.1,.8],2.5);punto(L,2,[0,-.4,2.0],[1.4,1.2,1.0],1.8);punto(L,3,[0,1,-2.6],[.5,1.5,2.8],3);
    giro(cam,mix(-.45,.45,b/2),mix(16.5,13.4,out(0,1,b)),mix(1.8,.2,b/2),[0,-.1],mix(-.12,.12,b/2));entra(cam,en,[0,-.6,1.9],[0,-.9,0]);scossa(cam,t,.010*p+.02*an);o.fuoco=Math.max(.7,cam.position.length()-.9);taglio(o,b,en,CIE,COR);
  }}}

// ---------- la torta: la candelina brucia in un attimo
function torta(){
  const {S,L,cam,m,s}=nuova(),to=m('torta'),ca=s(700),fi=s(900),fu=s(900),pa=s(1500),co=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),H=mix(1.7,.06,ss(.05,1.15,b)),sp=ss(1.15,1.22,b);L.uTime.value=t;to.position.set(0,-.55,0);to.rotation.set(0,b*.9,0);to.scale.setScalar(1.05);
    for(let i=0;i<700;i++){const y=(i/8|0)*.055,a=i%8/8*TAU+y*3;ca.put(cos(a)*.10,.12+y,sin(a)*.10,y<H?.075:0,...(Math.floor((a+y*9)/1.2)%2?COR:BIA),.05,a,0)}ca.fine();const fy=.12+H;
    for(let i=0;i<900;i++){const f=(hash(i)+t*2.2)%1,a=hash(i*3)*TAU,r=.16*sin(Math.min(1,f*1.6+.25)*PI)*(1-f*.4);fi.put(cos(a)*r+.05*sin(t*11+f*5)*f,fy+f*.75*(1+.25*p),sin(a)*r,.085*(1-f*.7)*(1-sp),1,mix(.90,.35,f),mix(.45,.05,f),2.0,t*4+i,i)}fi.fine();
    for(let i=0;i<900;i++){const q=hash(i),f=cl((b-1.15-q*.15)/.75),a=q*9;fu.put((.05+.5*f)*sin(f*6+a)+.1*sin(t+i),fy+.1+2.4*f*(.4+.6*hash(i*3)),(.05+.35*f)*cos(f*6+a),b>1.15+q*.15?.11*(1-f)*hash(i*5)+.02*(1-f):0,.50,.54,.64,.05,f*3+i,i,.8)}fu.fine();for(let i=0;i<700;i++){const f=(hash(i)+t*.10)%1;co.put((hash(i*3)-.5)*9,4-7*f,(hash(i*5)-.5)*6-1,.05*(1-sp*.7),...COL[i%3],.10,t*2+i,i)}co.fine();piano(pa,-1.75,(i,j)=>(i>>1)%2?[.34,.08,.10]:[.40,.36,.34]);pa.fine();
    base_(L,o,mix(1,.55,sp));const F=(1-sp)*(1+.3*sin(t*23));punto(L,0,[0,fy+.5,.5],[4.5*F+.1,2.8*F+.1,.9*F+.1],2.1);punto(L,1,[-2.5,1.6,2.6],[.6,1.5,2.8],2.7);punto(L,2,[2.5,.2,2.6],[1.8*(1-sp)+.3,1.0,.9],2.5);punto(L,3,[0,1,-2.6],[.5,1.3,2.6],3);
    giro(cam,mix(.4,-.4,b/2),mix(15.5,13.4,out(0,1,b)),mix(3.2,1.6,b/2),[0,.15],mix(.10,-.10,b/2));entra(cam,en,[0,.5,1.4],[0,.3,0]);scossa(cam,t,.008*p);o.fuoco=Math.max(.7,cam.position.length()-.6);o.ombra=1-.25*sp;taglio(o,b,en,GIA,[.02,.02,.04]);
  }}}

// ---------- la torre di legnetti che crolla
function torre(){
  const {S,L,cam,m,s}=nuova(),N=27,B=[...Array(N)].map(()=>m('legno')),pa=s(1500),po=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1,f=(b-q0)*BAR,on=f>0,u=dopo(b,q0+.28,4),en=inn(1.82,2,b),od=ss(.2,q0,b);L.uTime.value=t;const P=i=>{const l=i/3|0,c=i%3-1,r=l%2;return [r?0:c*.52,-1.56+l*.335,r?c*.52:0,r?0:PI/2]};
    B.forEach((x,i)=>{const [X,Y,Z,r]=P(i),l=i/3|0,inc=.045*od*sin(t*7)*l*.5+.10*od*l*.16*od;const h=j=>hash(i*5.1+j);x.scale.setScalar(1);if(!on||l<2){const esce=i==7||i==12||i==17?out(.15+.18*(i%3),.5+.18*(i%3),b,2)*1.9:0;x.position.set(X+inc*(l/2)+(r==0?0:0)+(esce&&r==0?esce*(i%2?1:-1)*0+esce*.0:0)+(r?0:0),Y,Z+(esce&&esce*1.1));x.rotation.set(0,r,-inc*.25);if(esce)x.scale.setScalar(1-.999*ss(.5,.8,b))}else{const v=1.2+2.6*h(1),y=Math.max(-1.55,Y+(1.2*h(2))*f-5.2*f*f);x.position.set(X+.45*l*.16+(l*.42*f+(h(3)-.35)*v*f)*1.1,y,Z+(h(4)-.4)*v*f*1.3);const g=y<=-1.55?.4:1;x.rotation.set((h(5)-.5)*9*f*g,r+(h(6)-.5)*5*f*g,-(1.5+5*h(7))*f*g)}});
    piano(pa,-1.75,(i,j)=>[.12,.10,.20].map(v=>v*(.7+.5*hash(i*3+j*7))),{f:(x,z)=>.16*u*sin(Math.hypot(x,z)*4-f*20)});pa.fine();schegge(po,900,(b-q0-.22)*BAR,[.6,-1.5,.2],[[.84,.62,.36],BIA,COR],{v:5,g:3,vita:1,sz:.07,em:.1});po.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[2.6,1.4,.7],2.8);punto(L,1,[2.5,.8,2.6],[.6,1.6,2.9],2.6);punto(L,2,[0,0,2.4],[1.3,1.1,1.0],2);punto(L,3,[0,1,-2.6],[2.0,.7,.8],3);
    giro(cam,mix(-.5,.4,b/2),mix(16.5,14.2,out(0,.9,b)),mix(-.6,1.8,b/2),[0,-.1],mix(.06,-.06,b/2)+.14*od*sin(b*7)*(on?.3:1));entra(cam,en,[0,-.8,1.8],[0,-1.4,0]);scossa(cam,t,.008*p+.14*u);o.fuoco=Math.max(.7,cam.position.length()-.5);o.radiale=.08*u;taglio(o,b,en,COR,[.02,.02,.05]);
  }}}

// ---------- la pila B12 si spegne
function pila(){
  const {S,L,cam,m,s}=nuova(),pi=m('pila'),ba=s(700),sc=s(1100),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),liv=5-Math.min(5,Math.floor(Math.max(0,b-.15)/.25)),sp=liv==0?1:0,c=liv>3?VER:liv>1?GIA:COR,lam=liv==1?(sin(t*40)>0?1:.2):1;L.uTime.value=t;const a=.35*sin(b*2.6);pi.position.set(sp?.03*sin(t*50)*dopo(b,1.4,3):0,.05,0);pi.rotation.set(0,a,.05*sin(b*5));pi.scale.setScalar(1.1);pi.u.uTinta.value.set(.3,.35,.5);pi.u.uTintaK.value=.55*sp;
    for(let k=0;k<5;k++)for(let j=0;j<3;j++)for(let i=0;i<9;i++){const on=k<liv,x=(i-4)*.075,y=-1.32+k*.245+j*.07,z=.93;ba.put(x*cos(a)+z*sin(a),y,-x*sin(a)+z*cos(a),.072,...(on?c:[.05,.06,.09]),on?1.5*lam:0,0,a)}ba.fine();
    for(let i=0;i<1100;i++){const f=(hash(i)+t*.8)%1,an=hash(i*3)*TAU,r=.9+2.2*f;sc.put(cos(an)*r*.9,.2+1.9*(1-f)*hash(i*5)-2.2*f*f+.5,sin(an)*r*.7,.07*(1-f)*(sp?0:1),...c,1.3*(1-f),f*7,i)}sc.fine();piano(pa,-1.78,(i,j,x,z)=>{const r=Math.hypot(x,z),g=Math.exp(-r*.5)*(liv/5)*lam;return [0,1,2].map(q=>[.06,.08,.14][q]+c[q]*.25*g)});pa.fine();
    base_(L,o,mix(1,.55,sp));const k=.4+.6*liv/5;punto(L,0,[0,-.6,2.2],c.map(v=>v*2.6*k*lam*(1-sp)),2);punto(L,1,[-2.5,2,2.6],[.7,1.6,2.9],2.8);punto(L,2,[2.5,.8,2.6],[2.0,1.1,.8],2.5);punto(L,3,[0,1,-2.6],[.5,1.3,2.8],3);
    giro(cam,mix(.45,-.35,b/2),mix(16.5,14.2,out(0,.9,b)),mix(1.9,.2,b/2),[0,.1],mix(-.12,.12,b/2));entra(cam,en,[0,.3,1.6],[0,.3,0]);scossa(cam,t,.008*p+.05*dopo(b,1.4,6));o.fuoco=Math.max(.7,cam.position.length()-.9);o.ombra=1-.2*sp;taglio(o,b,en,VER,GIA);
  }}}

// ---------- il filo: la guaina si sbriciola, poi il corto
function filo(){
  const {S,L,cam,m,s}=nuova(),ra=s(2600),gu=s(3600),sc=s(1800),ar=s(900),st=s(300);
  const X=q=>mix(-4.2,4.2,q),Y=(q,t)=>.35*sin(q*7+t*1.2)+.1,Z=(q,t)=>.35*cos(q*5+t);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,3),en=inn(2.82,3,b);L.uTime.value=t;const al=.5+.5*Math.exp(-Math.max(0,f)*0);
    for(let i=0;i<2600;i++){const k=i%7,q=(i/7|0)/371,a=k<6?k/6*TAU+q*40:0,r=k<6?.20:0;if(on&&Math.abs(q-.5)<.045*out(0,.3,f)){ra.put(0,0,0,0,0,0,0);continue}const pu=Math.exp(-Math.pow((((q*3-t*1.9)%1)+1)%1*4,2));ra.put(X(q),Y(q,t)+cos(a)*r,Z(q,t)+sin(a)*r,.145,1,.52,.22,(on?.03:.10+1.4*pu),a,0)}ra.fine();
    for(let i=0;i<3600;i++){const k=i%24,l=i/24|0,q=l/150,a=k/24*TAU,d=Math.abs(q-.5)*2,h=hash(i*1.7),te=.35+d*1.5+h*.35,g=(b-te)*BAR,via=g>0&&d<.86,r=.48,x=X(q),y=Y(q,t)+cos(a)*r,z=Z(q,t)+sin(a)*r,st_=Math.floor(q*18)%2;if(via){const v=1+2*h;gu.put(x+(hash(i*3)-.5)*v*g*1.4,y+cos(a)*v*g-3.2*g*g,z+sin(a)*v*g,.13*cl(1.5-g),...(st_?GIA:[.95,.60,.12]),.02,g*6,i)}else gu.put(x+(g>-.3&&d<.86?.03*sin(t*60+i):0),y,z,.135,...(st_?GIA:[.95,.60,.12]),.02,a,0)}gu.fine();
    const n=b>.9?(on?1:ss(.9,1.8,b)):0;for(let i=0;i<900;i++){const k=i%9,w=i/9|0,sd=Math.floor(t*22)+k*7,q0_=.3+.4*hash(sd),l=w/100,a=hash(sd*3)*TAU,am=(on?1.9:.9)*sin(l*PI);const q=on?.455+l*.09:q0_+l*.12;ar.put(X(q),Y(q,t)+cos(a)*(.25+am*.55)+(hash(w+sd*9)-.5)*.35*sin(l*PI),Z(q,t)+sin(a)*(.25+am*.55)+(hash(w*3+sd)-.5)*.3,.045*n*(hash(sd*5)<(on?.9*Math.exp(-Math.max(0,f-.3)*2)+.1:.6)?1:0),.65,.85,1,2.6,0,0)}ar.fine();
    schegge(sc,1800,f,[0,.1,.2],[GIA,BIA,CIE],{v:8,g:4,vita:1.2,sz:.10,em:1.6});sc.fine();for(let i=0;i<300;i++)st.put((hash(i)-.5)*14,(hash(i*3)-.5)*15,-7,.05+.05*hash(i*5),.4,.6,1,.7+.5*sin(t*3+i));st.fine();
    base_(L,o,on?.75:1);const z=on?Math.exp(-Math.max(0,f)*2.2)*3:0;punto(L,0,[-2.5,2,2.6],[2.4,1.5,.7],2.8);punto(L,1,[2.5,-1,2.6],[.6,1.5,2.9],2.7);punto(L,2,[0,.1,1.6],[1.0+z,1.0+z,1.1+z*1.2],2);punto(L,3,[0,1,-2.6],[.5,1.3,2.8],3);
    giro(cam,mix(-.65,.45,b/3),mix(15.5,13.8,out(0,1.2,b))-1.2*ss(2,3,b),mix(-1.6,1.6,b/3),[mix(-1.2,0,ss(0,1.7,b)),.05],mix(.28,-.18,b/3));entra(cam,en,[0,.1,1.2],[0,.1,-1]);scossa(cam,t,.008*p+.18*u+.015*n);o.fuoco=Math.max(.7,cam.position.length()-.4);o.radiale=.07*u;o.aberr=.004+.012*u;o.lampo=.45*dopo(b,q0,9);taglio(o,b,en,GIA,[.02,.02,.04]);if(b>.5&&en==0)o.lampoC=[.7,.9,1];
  }}}

// ---------- la mano piena di formiche
function formiche(){
  const {S,L,cam,m,s}=nuova(),ma=m('mano'),fo=s(4200),pa=s(700),DI=[[-.58,1.15],[-.20,1.60],[.20,1.55],[.58,1.08]];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),in_=ss(.9,1.8,b);L.uTime.value=t;ma.position.set(0,-.05,0);ma.rotation.set(-.15,.12*sin(b*3)+.02*sin(t*60)*in_,.03*sin(t*55)*(.4+in_));ma.scale.setScalar(1.05);ma.u.uTinta.value.set(.50,.60,.95);ma.u.uTintaK.value=.45*in_;
    for(let k=0;k<52;k++){const h=j=>hash(k*3.9+j),pa_=k%5,q=((h(1)+t*(.16+.10*h(2)))%1),di=DI[k%4],x0=(h(3)-.5)*.5,w=.05*sin(t*6+k*2);let x,y,z;if(pa_<4){y=mix(-2.0,di[1],q);const g=cl((y-.0)/di[1]);x=mix(x0*mix(1,1.7,cl((y+1.6))),di[0]*1.05+di[0]*.2*g,ss(-.3,.35,y))+w;z=y<-.9?.47:y<.25?mix(.44,.30,cl((y+.35)/.6)):.245}else{x=mix(x0,-1.22,q)+w;y=mix(-1.4,.0,q);z=mix(.46,.30,q)}
      const a=Math.atan2(pa_<4?1:1.4,pa_<4?(di[0]*.3*(q>.4&&q<.65?3:.4)):-1.2),R=ma.rotation,sz=.062*(ss(0,.05,q)*(1-ss(.94,1,q)))*(b<.05?0:1)*(h(5)<ss(0,.9,b)+.15?1:0);const pt=(dx,dy,dz,d,c)=>{const X=(x+dx*cos(a)-dy*sin(a))*1.05,Y=(y+dx*sin(a)+dy*cos(a))*1.05,Z_=(z+dz)*1.05,Y1=Y*cos(R.x)-Z_*sin(R.x),Z1=Y*sin(R.x)+Z_*cos(R.x);fo.put(X*cos(R.y)+Z1*sin(R.y),Y1-.05,-X*sin(R.y)+Z1*cos(R.y),d*sz,...c,0,0,0)};const N=[.10,.035,.03];pt(-.10,0,.05,2.0,N);pt(0,0,.05,1.3,N);pt(.085,0,.055,1.6,[.16,.05,.04]);for(let g=0;g<6;g++){const l=g%2?1:-1,u=(g>>1)-1,f=sin(t*34+g*2)*.02;pt(u*.055+f,l*.075,.02,.55,N);pt(u*.075+f*1.6,l*.125,.0,.5,N)}for(const l of [-1,1])pt(.15,l*.035,.07,.45,N)}fo.fine();
    for(let i=0;i<700;i++){const r=6*Math.sqrt((i+.5)/700),a=i*2.4;pa.put(cos(a)*r,sin(a)*r*1.5,-2.2,.44,...(Math.floor(r*1.2)%2?[.10,.15,.30]:[.06,.09,.20]),0,0,a,.9)}pa.fine();
    base_(L,o);punto(L,0,[-2.4,2,2.6],[2.5,1.5,1.0],2.8);punto(L,1,[2.4,0,2.6],[.6,1.5,2.9],2.6);punto(L,2,[0,.2,2.6],[1.5,1.2,1.1],2);punto(L,3,[0,2,-1.2],[.5,1.4,2.8],3);
    giro(cam,mix(.4,-.4,b/2),mix(16.5,13.6,out(0,1,b)),mix(-1.2,1.0,b/2),[0,-.05],mix(-.14,.14,b/2));entra(cam,en,[0,-.3,1.7],[0,-.3,0]);scossa(cam,t,.008*p+.012*in_);o.fuoco=Math.max(.7,cam.position.length()-.5);taglio(o,b,en,[.02,.02,.04],[.05,.12,.25]);
  }}}

// ---------- l'ombrello bucato: gli integratori non proteggono
function ombrello(){
  const {S,L,cam,m,s}=nuova(),om=m('ombrello'),pi=s(2600),gi=s(500),pa=s(1500),sp=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b);L.uTime.value=t;om.position.set(.04*sin(t*3),.45,0);om.rotation.set(.18,b*.5,.10*sin(b*4)+.03*sin(t*9));om.scale.setScalar(1.05);
    for(let i=0;i<2600;i++){const f=(hash(i)+t*1.7)%1,x=(hash(i*3)-.5)*8,z=(hash(i*5)-.5)*5,r=Math.hypot(x,z),y=5-7*f,co=r<1.55&&y<.45+Math.sqrt(Math.max(0,2.4-r*r))*.84,fo=hash(i*7)<.35;pi.put(x,y,z,co&&!fo?0:.030,.45,.72,1,co?.6:.22,0,0,3)}pi.fine();
    // la pastiglia sotto, che si bagna lo stesso
    for(let i=0;i<500;i++){const v=i/500,l=mix(-.62,.62,hash(i*3)),a=i*2.4,rr=Math.abs(l)>.40?Math.sqrt(Math.max(0,.0576-(Math.abs(l)-.40)**2)):.24;gi.put(.55+l*cos(.5)-cos(a)*rr*sin(.5),-1.20+l*sin(.5)+cos(a)*rr*cos(.5),.35+sin(a)*rr,.085,...(l>0?COR:BIA),.06,0,0)}gi.fine();
    piano(pa,-1.75,(i,j,x,z)=>[.10,.17,.32].map(v=>v*(.8+.5*Math.abs(sin(x*3+z*2+t*3)))),{f:(x,z)=>.04*sin(Math.hypot(x,z)*6-t*9)});pa.fine();for(let i=0;i<900;i++){const f=(t*2+hash(i))%1,c=Math.floor(t*2+hash(i)),x=(hash(i*3+c)-.5)*8,z=(hash(i*5+c)-.5)*5,a=hash(i*7)*TAU;sp.put(x+cos(a)*.25*f,-1.6+.45*f-.6*f*f,z+sin(a)*.25*f,.04*(1-f),.7,.9,1,.5)}sp.fine();
    base_(L,o,.9);punto(L,0,[-2.5,2.4,2.6],[.7,1.6,3.0],2.9);punto(L,1,[2.5,.8,2.6],[2.4,1.2,.9],2.6);punto(L,2,[0,-.8,2.2],[1.5+p*.5,1.2,1.1],1.9);punto(L,3,[0,2,-2.6],[.6,1.5,2.9],3);
    giro(cam,mix(-.4,.4,b/2),mix(16.5,14,out(0,1,b)),mix(.0,1.4,b/2),[0,-.05],mix(.12,-.12,b/2));scossa(cam,t,.010*p);o.fuoco=cam.position.length()-.6;taglio(o,b,0,CIE,[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,ghiaccio()],[6,8,boccia()],[8,10,torta()],[10,12,torre()],[12,14,pila()],[14,17,filo()],[17,19,formiche()],[19,21,ombrello()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
