// Il video sul dopo sbornia: il corpo che si riavvia male. 170 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=170,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const ORO=[1,.74,.20],VIO=[.52,.24,.80],TOS=[.50,1,.14],ROS=[1,.30,.48],ACQ=[.35,.75,1],SEN=[.92,.68,.18];
// luci di base: alba malata, viola e senape
const base_=(L,o,k=1)=>{luce(L,[1.15*k,1.02*k,.92*k],[1.0*k,.6*k,1.5*k],[.17,.14,.19],[.10,.08,.07],[.018,.011,.022],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.014,.009,.019]};

function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),tr=m('trucco',te),hg=g(te),ca=m('cappello',hg),ma=m('maglia',col),mu=s(1500),co=s(500),fe=s(900),st=s(300),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);hg.position.set(.36,.90,.34);hg.scale.setScalar(.66);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34;mu.put(X,Y,-4.4,.355,...(x%4<2?[.15,.10,.19]:[.12,.08,.155]),0,0,1,.9)}mu.fine();
  for(let i=0;i<500;i++){const q=(i%100)/99,k=i/100|0,x=-3.4+q*6.8;co.put(x,2.6+k*.35-.9*sin(q*PI*(2+k%2))*.5-.2*k,-3.9+k*.1,.085,...[ORO,ROS,VIO][k%3],.25,i,0)}co.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,lu=1,bot=1;
    if(!fin){ // apre un occhio, la luce la colpisce, la testa martella
      const ap=ss(.45,.7,b),sc=ss(1.25,1.32,b);lu=.45+.0*ap+1.25*sc;bot=mix(.4,1.35,ss(1.2,1.5,b));
      e=faccia_(['dorme',1],['sonno',ap],['paura',sc*(1-ss(1.6,1.9,b))*.8],['sforzo',ss(1.6,1.9,b)]);e.hair=0;e.openL=b<1.2?-.5*ap:0;e.open=b<.45?.04:b<1.25?.40:b<1.6?.95:.34+.16*Math.abs(sin(b*3));e.jaw=Math.max(e.jaw,.10+.16*p*sc);e.ba=mix(e.ba,-.35,.5);e.gx=.25*sin(b*2.3);e.gy=-.1;e.eye=1+.07*p*bot;
      rx=.20-.24*ap+.10*ss(1.6,2,b)-.05*p*bot;ry=-.34+.40*ss(.3,3.2,b);rz=.30-.16*ap-.20*ss(1.25,1.5,b)+.03*sin(b*5);en=inn(3.25,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.25,ss(.5,3.2,b)),vic),mix(.1,.04,vic),mix(2.9,mix(8.6,7.0,ss(.5,3.1,b))-.8*back(1.25,1.4,b)*(1-ss(1.7,2.3,b)),vic));mira=V(0,mix(.1,.05,vic),.3);o.fuoco=mix(pos.z-.8,.7,en);o.radiale=.22*(1-out(0,.4,b))+.42*en+.05*p*sc;o.aberr=.005+.010*p*sc;o.lampo=.45*dopo(b,1.25,12);o.lampoC=[1,.85,.55];o.su=250*(1-en);
    }else{ // giura "mai piu'", poi le torna il sorrisetto
      const pr=ss(.1,.4,b),vi=ss(2.1,2.35,b),fu=ss(2.55,2.85,b);lu=1;bot=1-.8*vi;e=faccia_(['deciso',pr*.7],['sonno',.5*(1-vi)],['sveglio',vi*(1-fu)*.8],['furbo',fu],['felice',fu*.35]);e.hair=0;e.eye=1;e.open=mix(e.open,.62,.4);e.openL=-.62*ss(3.1,3.2,b)*(1-ss(3.5,3.6,b));e.gx=mix(0,.75,vi*(1-fu));e.gy=mix(0,-.5,vi*(1-fu));e.jaw=.06+.25*(ss(.28,.34,b)-ss(.5,.6,b)+ss(.62,.68,b)-ss(.85,1,b))+.08*fu;
      rx=.05+.05*sin(b*1.5)-.03*p*bot;ry=(1-vi)*.30*sin(Math.max(0,b-.3)*9)*Math.exp(-Math.max(0,b-.3)*1.2)+.05;rz=.06-.14*fu;const z=mix(3.0,8.0,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(.5,-.3,b/4),-.0,z);mira=V(0,0,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.34,.24,.14);u.uPelle.value.set(.70,.40,.34);col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.022*p*bot);hg.rotation.set(.10+.05*p*bot,.3,-.72-.05*sin(t*9)*p);
    // stelline del mal di testa, che girano
    for(let k=0;k<5;k++){const a=t*2.2+k*TAU/5,X=cos(a)*1.25,Z=sin(a)*1.05,Y=1.02+.10*sin(a*2);pixel(['..#..','#####','.###.','.#.#.'],(i,j)=>st.put(X+i*.055,Y+j*.055+.05*p,Z,.055*ss(1.3,1.6,fin?9:b)*(fin?bot:1),...ORO,1.1+p,0,0))}st.fine();
    // coriandoli rimasti a terra e nell'aria
    for(let i=0;i<900;i++){const f=(hash(i)+t*.05*(1+hash(i*3)))%1;fe.put((hash(i*5)-.5)*5+.2*sin(t+i),3-6*f,-3.4+hash(i*7)*3.0,.03+.035*hash(i*9),...[ORO,ROS,VIO,ACQ][i%4],.15,t*2+i,i)}fe.fine();pulviscolo(po,140,t,[1,.85,.6]);po.fine();
    // lame di luce dalla tapparella
    punto(L,0,[-2.0,1.8,-1.6],[1.6*lu,.8*lu,2.2*lu],2.3);punto(L,1,[1.9,1.0,-1.6],[2.8*lu,1.6*lu,.5*lu],2.2);punto(L,2,[-.9,.9+.3*sin(b),1.9],[2.2*lu,1.7*lu,.9*lu],1.3);punto(L,3,[2.2,-.6,2],[.8,.35,.9],1.8);luce(L,[1.15*lu,1.0*lu,.80*lu],[1.0,.6,1.4],[.15,.12,.17],[.09,.07,.08],[.014,.010,.018],.03,8);L.uKey.value.set(-.6,.6,.7).normalize();o.sfondo=[.010,.007,.014];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(.02,.42,1.02),en);mira.lerp(V(.02,.45,.4),ss(3.15,3.5,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:.05)*sin(b*2.1));scossa(cam,t,.012*p*bot);
  }}}

function martello(){
  const {S,L,cam,m,s}=nuova(),ma=m('martello'),pa=s(1700),sc=s(1600),cr=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b),z=Math.abs(sin(t*38)),ar=inn(0,.25,b,2),u=dopo(b,.25,5);L.uTime.value=t;const on=b>.25;ma.position.set(-.1+sin(t*71)*.03*(on?1:0),mix(6,.95,ar)+.20*z*(on?1:0),0);ma.rotation.set(0,mix(-.6,.5,b/2),.07+.03*sin(t*53));ma.scale.setScalar(.95);
    piano(pa,-1.75,(i,j,x,zz)=>{const r=Math.hypot(x+.1,zz),cre=r<.5+2.6*b&&Math.abs(sin(Math.atan2(zz,x+.1)*3.5+sin(r*4)*.9))<.13;return cre?[.06,.04,.07]:[.42,.36,.40].map(v=>v*(.75+.35*hash(i*3+j*17)))},{f:(x,zz,i,j)=>{const r=Math.hypot(x+.1,zz);return -.30*Math.exp(-r*r*3)*(on?1:0)+.14*hash(i*7+j)*Math.exp(-r*.5)*(on?Math.abs(sin(t*30+i*3+j)):0)+.2*u*sin(r*5-b*30)*Math.exp(-r*.5)}});pa.fine();
    for(let i=0;i<1600;i++){const f=(t*2.1+hash(i))%1,h=j=>hash(i*3+Math.floor(t*2.1+hash(i))*17+j),a=h(1)*TAU,v=1+4*h(2);sc.put(-.1+cos(a)*v*f,-1.6+(2+4.5*h(3))*f-6*f*f,sin(a)*v*f,on?(.03+.13*h(4)*h(4))*(1-f*.6):0,...(h(5)<.15?ORO:h(5)<.3?ROS:[.50,.44,.48]),h(5)<.3?1.6*(1-f):.03,f*10,i)}sc.fine();
    for(let k=0;k<3;k++){const f=((b*4+k)%3)/3;for(let i=0;i<160;i++){const a=i/160*TAU,r=.4+4*f;cr.put(-.1+cos(a)*r,-1.55,sin(a)*r,.07*(1-f)*(on?1:0),...ROS,2*(1-f),a,0)}}cr.fine();
    base_(L,o);punto(L,0,[-2.4,1.8,2.4],[2.6+p,1.6,.5],2.5);punto(L,1,[2.4,1.2,2.2],[1.3,.7,2.6+p],2.4);punto(L,2,[-.1,-1.2,1.5],[3*z,1.4*z,.9*z],1.5);punto(L,3,[0,1,-2.6],[1.8,.7,2.2],3);
    giro(cam,mix(.5,-.45,b/2),mix(17.5,14.2,out(0,.9,b)),mix(2.6,-.3,b/2),[0,.1],mix(-.14,.14,b/2));entra(cam,en,[-.1,-.6,1.4],[-.1,-1.8,0]);scossa(cam,t,(on?.035:0)+.15*u);o.fuoco=Math.max(.7,cam.position.length()-.5);o.radiale=.05*p+.10*u;o.aberr=.005+.008*p;taglio(o,b,en,[1,.85,.55],ACQ);
  }}}

function secchio(){
  const BU=[[-.55,.35],[.45,.10],[-.20,-.45],[.55,-.62],[.05,.62],[-.62,-.80]],{S,L,cam,m,s}=nuova(),se=m('secchio'),ac=s(2600),pa=s(1500),sup=s(420),go=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b),liv=mix(1.0,-1.0,ss(.1,1.8,b));L.uTime.value=t;se.position.set(0,.15+.04*p,0);se.rotation.set(0,0,.05*sin(b*5));se.scale.setScalar(1.12);
    BU.forEach(([x,y],k)=>{const ap=b>.1+k*.125?1:0,pr=cl((liv-y)*2.2+.35)*ap;for(let i=0;i<400;i++){const f=(t*1.7+hash(i*3+k))%1,w=(hash(i*7)-.5)*.14,v=2.6*pr+.2;ac.put(x*1.12+w+x*.9*f,.15+y*1.12+(hash(i*5)-.5)*.14-4.6*f*f*.72,1.18+v*f*1.15,.15+y*1.12-4.6*f*f*.72<-1.68?0:Math.max(0,.085*pr)*(1-.3*f),...(i%5==0?[.85,.97,1]:ACQ),i%5==0?.8:.22,f*5+i,i)}});ac.fine();
    for(let i=0;i<420;i++){const r=1.18*Math.sqrt((i+.5)/420),a=i*2.4;sup.put(cos(a)*r,.15+liv*1.1+.05*sin(r*6-t*9),sin(a)*r,.13,...ACQ,.25,a,0)}sup.fine();
    piano(pa,-1.75,(i,j,x,z)=>{const po=Math.hypot(x,z-1.8)<.6+1.9*b;return po?[.14,.34,.50]:(Math.abs(sin(x*2.2+sin(z*2.6)*1.3))<.11||Math.abs(sin(z*2.3+sin(x*2)*1.2))<.11)?[.10,.06,.05]:[.42,.29,.20]},{f:(x,z)=>Math.hypot(x,z-1.8)<.6+1.9*b?.03*sin(Math.hypot(x,z-1.8)*7-t*10):0});pa.fine();
    for(let i=0;i<500;i++){const f=(t*1.4+hash(i))%1,a=hash(i*3)*TAU,r=.3+1.4*hash(i*5);go.put(cos(a)*r,-1.6+1.0*f-1.6*f*f,1.9+sin(a)*r*.6,.05*(1-f),.7,.92,1,.5,i,i)}go.fine();
    base_(L,o);punto(L,0,[-2.4,1.9,2.6],[2.2,1.4,.8],2.6);punto(L,1,[2.4,.2,2.4],[.5,1.4+p,2.8+p],2.4);punto(L,2,[0,-1.2,2.6],[.4,1.2,2.2],2);punto(L,3,[0,1,-2.6],[1.4,.7,2.2],3);
    giro(cam,mix(-.5,.42,b/2),mix(16.5,14.0,out(0,.9,b)),mix(3.6,1.2,b/2),[0,-.15],mix(.12,-.10,b/2));entra(cam,en,[0,2.2,.6],[0,0,0]);scossa(cam,t,.014*p);o.fuoco=Math.max(.7,cam.position.length()-1.3);o.radiale=.04*p;taglio(o,b,en,ACQ,TOS);
  }}}

function fabbrica(){
  const {S,L,cam,m,s}=nuova(),fa=m('fabbrica'),BO=[0,1,2].map(()=>m('bottiglia')),BI=[0,1,2].map(()=>m('bidone')),na=s(900),fu=s(900),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b),q=b*4,u=Math.exp(-((q%1))*6);L.uTime.value=t;fa.position.set(sin(t*63)*.02,.05,0);fa.scale.set(1+.05*u,1-.06*u,1+.05*u);
    const pas=(k)=>{const f=q%1,mv=out(0,.5,f,3);return Math.floor(q)+mv+k};
    BO.forEach((x,k)=>{const X=-4.9+((pas(k)%3+3)%3)*1.35;x.position.set(X,-.36+.10*u,.0);x.rotation.set(0,t,.10*u*sin(t*30));x.scale.setScalar(.78);x.visible=X<-.9});BI.forEach((x,k)=>{const X=.9+((pas(k)%3+3)%3)*1.35;x.position.set(X,-.50+.10*u,0);x.rotation.set(0,-.25,0);x.scale.setScalar(.85);x.visible=X>1.0});
    for(let i=0;i<900;i++){const k=i%90,r=i/90|0,mv=((k*.13-((Math.floor(q)+out(0,.5,q%1,3))*1.35))%11.7+11.7)%11.7-5.85;na.put(mv,-1.10,(r-4.5)*.13,.125,...(Math.floor((mv+((Math.floor(q)+out(0,.5,q%1,3))*1.35)+60)/.45)%2?[.11,.10,.14]:[.17,.15,.20]),0,0,1,.9)}na.fine();
    for(let i=0;i<900;i++){const k=i%2,f=(hash(i)+t*.9)%1,ve=f<.5?1:1;fu.put((k?.15:-.55)+(hash(i*3)-.5)*(.25+1.3*f)+.3*f,2.25+(k?-.25:0)+2.2*f,-.1+(hash(i*5)-.5)*(.25+1.2*f),(.08+.18*f)*(1-f)*ve,...(i%3?[.35,.62,.18]:TOS),i%3?.10:.9*(1-f),t+i,i)}fu.fine();
    piano(pa,-1.75,(i,j)=>(i+j)%2?[.16,.13,.19]:[.11,.09,.14]);pa.fine();
    base_(L,o);punto(L,0,[-2.8,1.6,2.4],[2.4,1.5,.6],2.6);punto(L,1,[2.6,-.2,2.0],TOS.map(v=>v*(2.2+1.5*u)),2.2);punto(L,2,[0,.4,1.9],TOS.map(v=>v*(1.3+2*u)),1.5);punto(L,3,[0,1,-2.6],[1.6,.6,2.2],3);
    giro(cam,mix(-.50,.45,b/2),mix(18.5,15.6,out(0,.9,b)),mix(2.2,.6,b/2),[mix(-.6,.5,b/2),.15],mix(.10,-.10,b/2));entra(cam,en,[0,.4,1.3],[0,.4,0]);scossa(cam,t,.008+.05*u);o.fuoco=Math.max(.6,cam.position.length()-.8);o.radiale=.05*u;taglio(o,b,en,TOS,TOS);
  }}}

function lavatrice(){
  const {S,L,cam,m,s}=nuova(),la=m('lavatrice'),pn=s(1500),sc=s(900),pa=s(1500),ve=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.74,2,b),g_=ss(0,1.2,b);L.uTime.value=t;const k=.02+.10*g_;const X=sin(t*41)*k+.25*sin(b*9)*g_,Y=Math.abs(sin(t*29))*k*1.3,R=.05*sin(t*37)*g_+.07*sin(b*9)*g_;la.position.set(X,-.05+Y,0);la.rotation.set(0,.10*sin(t*23)*g_,R);la.scale.set(1+.02*p,1-.02*p,1);
    const an=-(b*9+b*b*9);for(let i=0;i<1500;i++){const r0=Math.sqrt(hash(i)),a=hash(i*3)*TAU+an*(1.2-.4*r0),r=.92*r0,tz=.05+.75*(1-r0)*.3+.18*sin(a*3+t*6);const c=i%9==0?ROS:i%7==0?ORO:i%5==0?[.85,.9,.4]:[.36+.2*hash(i*7),.70,.14];const px=cos(a)*r,py=-.25+sin(a)*r;pn.put(X+px-py*R,-.05+Y+py+px*R,tz+.25,.10+.06*hash(i*5),...c,i%5==0?.7:.16,a,i)}pn.fine();
    for(let i=0;i<900;i++){const f=(t*1.8+hash(i))%1,a=hash(i*3)*TAU-t*4,v=1+2.4*hash(i*5);sc.put(X+cos(a)*(1+v*f),-.3+sin(a)*(1+v*f)-2.2*f*f,1.15+1.4*f*hash(i*7),(.03+.08*hash(i*9))*(1-f)*g_,...(i%3?TOS:[.95,1,.8]),i%3?.5:.9,f*9,i)}sc.fine();
    for(let k=0;k<5;k++){const f=(b*1.1+k/5)%1;for(let i=0;i<90;i++){const q=i/90,x=X-1.2+k*.6+.14*sin(q*9+t*6);ve.put(x,1.9+f*2+q*.9,.3,.07*sin(f*PI)*(1-Math.abs(q-.5)),.55,.9,.25,.7,0,0)}}ve.fine();
    piano(pa,-1.75,(i,j)=>((i>>1)+(j>>1))%2?[.50,.47,.52]:[.13,.11,.17],{f:(x,z)=>.05*p*sin(x*3+z*3)});pa.fine();
    base_(L,o);punto(L,0,[-2.4,1.8,2.6],[1.9,1.3,2.4],2.6);punto(L,1,[2.4,1.2,2.4],[2.6+p,1.5,.5],2.5);punto(L,2,[X,-.3,1.9],TOS.map(v=>v*(1.6+1.6*p)),1.5);punto(L,3,[0,1,-2.6],[1.4,.6,2.2],3);
    giro(cam,mix(.50,-.42,b/2),mix(17.5,14.2,out(0,1,b)),mix(1.2,-.2,b/2),[0,.1],mix(-.14,.14,b/2)+.05*sin(b*9)*g_);entra(cam,en,[0,-.3,1.6],[0,-.3,0]);if(en>0)cam.rotateZ(-3*en);scossa(cam,t,.012+.05*g_);o.fuoco=Math.max(.6,cam.position.length()-1.1);o.radiale=.05*g_;o.aberr=.004+.010*g_;taglio(o,b,en,TOS,[.9,.85,1]);
  }}}

function cuscino(){
  const {S,L,cam,m,s}=nuova(),A=m('cuscino_a'),B_=m('cuscino_b'),pi=s(2600),st=s(240),zz=s(200);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,f=(b-q0)*BAR,on=b>=q0,u=dopo(b,q0,4),en=inn(1.78,2,b),ti=on?0:ss(.35,q0,b);L.uTime.value=t;const ap=on?.25+1.1*out(0,1.3,f):.06*ti;A.position.set(-ap+sin(t*60)*.03*ti,.2*Math.abs(sin(b*PI*2))*(on?0:.5)-(on?.5*f*f:0),0);B_.position.set(ap+sin(t*66)*.03*ti,A.position.y,0);A.rotation.set(0,.15,on?.9*f:0);B_.rotation.set(0,-.15,on?-.9*f:0);const q=1+.06*ti;A.scale.set(q,1/q,q);B_.scale.copy(A.scale);
    for(let i=0;i<2600;i++){const k=i%3,pu=i/3|0,h=j=>hash(pu*3.1+j*7),a=h(1)*TAU,v=1.2+4.4*h(2),w=h(3)*2-1,qz=Math.sqrt(1-w*w),F=1-Math.exp(-Math.max(0,f)*3.2),X=cos(a)*qz*v*F+.25*sin(t*2+pu)*F,Y=sin(a)*qz*v*F*1.1-.45*f*f*h(4)*1.5,Z=w*v*F*.8,r=t*(1+3*h(5))+pu;pi.put(X+cos(r)*(k-1)*.075,Y+sin(r)*(k-1)*.075,Z,on?(k==1?.085:.06):0,.97,.95,1,.10,r,pu)}pi.fine();
    for(let i=0;i<240;i++)st.put((hash(i)-.5)*13,(hash(i*3)-.5)*14,-7,.04+.05*hash(i*5),.8,.7,1,.9+.6*sin(t*3+i));st.fine();
    for(let k=0;k<3;k++){const g_=(b*1.2+k/3)%1;pixel(['####','..#.','.#..','####'],(i,j)=>zz.put(1.2+k*.1+g_*1.1+i*.10,1.2+g_*1.8+j*.10,.6,on?0:.10*sin(g_*PI),.75,.6,1,1.2,0,1))}zz.fine();
    base_(L,o);punto(L,0,[-2.4,1.8,2.6],[1.3,1.1,2.8+p],2.7);punto(L,1,[2.4,-.8,2.4],[2.6+p,1.1,1.5],2.5);punto(L,2,[0,0,2.2],[1+3*u,.9+2.5*u,1.1+2.6*u],2);punto(L,3,[0,0,-2.4],[1.2,.8,3.0],3.2);
    giro(cam,mix(-.42,.42,b/2),mix(15.5,13.4,out(0,.8,b))+1.5*ss(.8,1.8,b),mix(-1.2,1.4,b/2),[0,0],mix(.14,-.12,b/2));entra(cam,en,[0,0,1],[0,0,-1]);scossa(cam,t,.012*p+.16*u);o.fuoco=Math.max(.7,cam.position.length()-.4);o.radiale=.12*u;o.lampo=.4*dopo(b,q0,14);taglio(o,b,en,[.9,.85,1],[.02,.02,.03]);if(b>.5&&en==0)o.lampoC=[1,.95,1];
  }}}

const CI={5:['###','#..','###','..#','###'],4:['#.#','#.#','###','..#','..#'],3:['###','..#','.##','..#','###'],2:['###','..#','###','#..','###'],1:['.#.','##.','.#.','.#.','###'],0:['###','#.#','#.#','#.#','###']};
function ascensore(){
  const {S,L,cam,m,s}=nuova(),as=m('ascensore'),bt=m('bottiglia'),po=s(4300),ca=s(400),di=s(160),sc=s(1500),sp=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,giu=b<q0,f=(b-q0)*BAR,u=dopo(b,q0,3),en=inn(2.76,3,b);L.uTime.value=t;const P=giu?30*Math.pow(b/q0,2.1):30,vel=giu?cl(b/q0):0,tr=.05*vel;as.position.set(sin(t*77)*tr,cos(t*81)*tr*.6-.45*(giu?0:1)*(1-.3*Math.exp(-f*7)*Math.abs(cos(f*26))),0);as.rotation.set(0,0,(giu?.03*sin(t*19)*vel:.10*out(0,.2,f)));as.scale.set(1+.06*u,1-.10*u,1);bt.position.set(.1,as.position.y-.85+(giu?1.1*ss(.5,1.6,b):0),.15);bt.rotation.set(giu?b*2:0,0,giu?sin(b*3)*.8:1.45);bt.scale.setScalar(.8);
    // pozzo che scorre: piani con porte
    for(let k=0;k<14;k++){const y=((k*2.2+P)%15.4+15.4)%15.4-7.7;for(const l of [-1,1])for(let j=0;j<5;j++)for(let i=0;i<9;i++){const Y=y+(j-2)*.42;if(!giu&&Y<-2.2)continue;po.put(l*(1.75+i*.0),Y,1.0-i*.40,.39,...(j==0?[.62,.44,.16]:[.19,.14,.20].map(v=>v*(.8+.4*hash(i+j*9+k*31)))),0,0,1,.85)}for(let i=0;i<8;i++)for(let j=0;j<5;j++){const Y=y+(j-2)*.42;po.put((i-3.5)*.44,Y,-2.4,.42,...(j==0?[.62,.44,.16]:i>1&&i<6?[.30,.24,.30]:[.17,.12,.18]),j==4&&(i==3||i==4)?1.4:0,0,1,.85)}}po.fine();
    for(let i=0;i<400;i++){const q=i/400*7,ro=!giu||b>.25;ca.put(ro?.12*sin(q*3+t*14)*Math.min(1,q)+(q>1?.4*sin(t*5+q):0):0,as.position.y+1.8+q,0,.075,.55,.52,.60,.05)}ca.fine();
    const n=giu?Math.max(0,5-Math.floor(b/q0*5.01)):0;pixel(CI[n],(i,j)=>{for(let q=0;q<4;q++)di.put(i*.34+(q%2-.5)*.17,as.position.y+.28+j*.34+((q>>1)-.5)*.17,-.52,.165,...(n?ORO:[1,.15,.12]),(n?1.0:.35)+(n?.8:.3)*p,0,1)});di.fine();
    schegge(sc,1100,f,[0,-1.9,.4],[ORO,ROS,[.5,.42,.5]],{v:8,g:4,vita:1.1,sz:.13});if(giu)for(let i=0;i<400;i++){const k=(t*3+hash(i))%1,l=i%2?1:-1;sc.put(l*(1.35+.25*hash(i*3)),-1.3+k*(1.5+4*vel)*hash(i*5),.7+.5*hash(i*7),.055*(1-k)*vel,...ORO,3*(1-k),k*9,i)}sc.fine();
    for(let i=0;i<500;i++){const r=5*Math.sqrt((i+.5)/500),a=i*2.4;sp.put(cos(a)*r,-2.35-(giu?30-P>12?90:30-P:0),sin(a)*r*.8,.42,.20,.15,.20,0,a,0,.9)}sp.fine();
    base_(L,o);const ra=!giu;punto(L,0,[0,.9+as.position.y,1.6],ra?[2+3*u,.5,.3]:[2.6,2.1,1.2],1.8);punto(L,1,[-2,-2,2.2],[1.6+2*vel,1.0+vel,.3],2.2);punto(L,2,[2,2.5,2],[1.2,.7,2.4],2.4);punto(L,3,[0,0,-1.4],ra?[1.8+p,.2,.2]:[1.2,.8,1.2],2.2);if(ra){o.sfondo=[.022,.005,.007];L.uFog.value.set(.026,.006,.010)}
    giro(cam,mix(-.24,.24,b/3),mix(15,13.2,ss(0,1.8,b))-1.0*ss(1.9,3,b),mix(3.4,-1.8,ss(0,1.9,b))+1.6*ss(1.95,2.9,b),[0,.05],mix(.16,-.12,b/3));entra(cam,en,[0,0,1.6],[0,0,0]);scossa(cam,t,.01+.05*vel+.24*u);o.fuoco=Math.max(.7,cam.position.length()-.9);o.radiale=.10*vel*(giu?1:0)+.14*u;o.aberr=.004+.008*vel+.014*u;o.lampo=.45*dopo(b,q0,12);taglio(o,b,en,[.02,.02,.03],SEN);if(b>.5&&en==0)o.lampoC=[1,.4,.3];
  }}}

function lumaca(){
  const {S,L,cam,m,s}=nuova(),lu=m('lumaca'),la=s(120),pa=s(1500),ba=s(900),st=s(300),er=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),on=.5+.5*sin(b*TAU*2),x=-.75+.55*b;L.uTime.value=t;lu.position.set(x+.06*on,-.62,0);lu.scale.set(1+.07*(on-.5),1-.05*(on-.5),1);lu.rotation.set(0,-.12,.02*sin(b*6));
    // lancette sul guscio: il sole fa un giro mentre lei fa un passo
    const g1=(an,l,w)=>{for(let i=0;i<50;i++){const q=i/50*l;la.put(lu.position.x-.25+sin(an)*q+.07,-.37+cos(an)*q,.66-.10*q*q,w,.10,.07,.12,.05)}};g1(b*TAU*3,.66,.055);g1(b*TAU*.25,.42,.08);la.fine();
    for(let i=0;i<900;i++){const q=hash(i);const X=-5+q*(x+3.6);ba.put(X,-1.60,(hash(i*3)-.5)*.55,.07+.05*hash(i*5),.62,.85,.72,.14+.25*(hash(i*7)<.1?1:0)+.1*p,i,i)}ba.fine();piano(pa,-1.75,(i,j)=>[.20,.25,.16].map(v=>v*(.7+.5*hash(i*3+j*11))));pa.fine();
    for(let i=0;i<300;i++){const X=(hash(i)-.5)*9,Z=-.9-2.6*hash(i*3),H=.3+.9*hash(i*5);for(let j=0;j<3;j++)er.put(X+.10*j*sin(t*2+i),-1.65+H*(j+.5)/3,Z,.12*(1-j*.25),.18+.05*j,.34+.08*j,.20,0,0,0)}er.fine();
    const A=b*PI-PI*.1,sx=-cos(A)*3.0,sy=.2+sin(A)*3.1;palla(st,300,sx,sy,-4.2,.62,[1,.72,.28],1.3);st.fine();
    base_(L,o);const d=cl(sin(A)*1.3);punto(L,0,[sx,sy,-1.0],[3.6*d,2.3*d,.8*d],3);punto(L,1,[-2.4,1.6,2.6],[1.3,.9,2.4],2.6);punto(L,2,[2.2,-.2,2.4],[2.2+p,1.4,.5],2.3);punto(L,3,[0,-1.2,2.2],[.5,1.3,.9],2);o.sfondo=[mix(.010,.05,d),mix(.008,.026,d),mix(.022,.030,d)];L.uFog.value.set(mix(.012,.040,d),mix(.010,.022,d),mix(.026,.030,d));
    giro(cam,mix(.38,-.30,b/2),mix(14.6,13.0,out(0,1,b)),mix(.2,1.1,b/2),[0,-.15],mix(-.08,.08,b/2));entra(cam,en,[x,-.3,1.5],[x-.2,-.37,0]);scossa(cam,t,.008*p);o.fuoco=Math.max(.7,cam.position.length()-.5);taglio(o,b,en,SEN,[.8,.5,1]);
  }}}

function bowling(){
  const {S,L,cam,m,s}=nuova(),BI=[],bo=m('boccia'),pi=s(1700),sc=s(900),fo=s(900);[1,2,3,4].forEach((n,r)=>{for(let i=0;i<n;i++)BI.push([m('birillo'),(i-(n-1)/2)*.98,-r*.85])});
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,f=(b-q0)*BAR,on=b>=q0,u=dopo(b,q0,4);L.uTime.value=t;const k=inn(.25,q0,b,1.6),zb=on?.4-7*f:mix(9.5,.4,k);bo.position.set(.10*sin(b*5)*(1-k),-1.0,zb);bo.rotation.set(-zb*1.4,0,0);bo.scale.setScalar(.95);bo.visible=b>.2;
    BI.forEach(([x,X,Z],i)=>{const d=f+Z*.045,h=j=>hash(i*5+j);if(d<=0){x.position.set(X,-.72+.02*Math.abs(sin(b*TAU*2+i)),Z);x.rotation.set(0,0,.03*sin(b*12+i)*(1-k))}else{const a=(X*.8+(h(1)-.5)*.9);x.position.set(X+a*5.5*d,Math.max(-1.45,-.72+(4+4*h(2))*d-6.5*d*d),Z+(2.5*h(3)-3.5)*d+ (h(4)<.3?7*d:0));x.rotation.set(d*(8*h(5)-4),d*4,d*(h(6)>.5?9:-9))}});
    piano(pi,-1.75,(i,j,x)=>Math.abs(x)>2.6?[.10,.07,.12]:[.62,.40,.20].map(v=>v*(.75+.4*hash(i*7))),{z0:5.5,nz:34});pi.fine();schegge(sc,900,f,[0,-.8,.2],[ORO,ROS,[.95,.95,1]],{v:9,g:4,vita:1});sc.fine();
    for(let i=0;i<900;i++){const c=i%30,r=i/30|0;fo.put((c-14.5)*.36,-1.6+r*.34,-5,.33,...((c+r)%2?VIO.map(v=>v*.35):[.07,.05,.09]),(c*7+r*3+Math.floor(b*4)*5)%11==0?1.4:0,0,1,.9)}fo.fine();
    base_(L,o);punto(L,0,[-2.4,2,1.8],[2.4,1.0,2.0],2.7);punto(L,1,[2.4,2,1.8],[2.8+p,1.9,.6],2.7);punto(L,2,[0,-.5,1.6],[1+4*u,.9+3*u,1+2*u],1.8);punto(L,3,[0,1,-3.6],[1.6,.7,2.8+p],3);
    giro(cam,mix(-.30,.34,b/2),mix(15.5,13.6,out(0,.9,b)),mix(.6,2.2,b/2),[0,-.15],mix(-.10,.12,b/2));scossa(cam,t,.010*p+.17*u+.02*k*(on?0:1));o.fuoco=mix(cam.position.length()-.3,cam.position.length()-1,0);o.radiale=.12*u;o.aberr=.004+.012*u;o.lampo=.35*dopo(b,q0,14);taglio(o,b,0,[.8,.5,1],[0,0,0]);if(b>.5)o.lampoC=[1,.9,.6];o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,martello()],[6,8,secchio()],[8,10,fabbrica()],[10,12,lavatrice()],[12,14,cuscino()],[14,17,ascensore()],[17,19,lumaca()],[19,21,bowling()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
