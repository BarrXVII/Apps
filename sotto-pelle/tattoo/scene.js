// Il video sul tatuaggio: l'inchiostro prigioniero nelle cellule. 174 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,faville,schegge,pulviscolo,regia} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=174,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const INK=[.10,.16,.62],IN2=[.22,.40,1],MAG=[1,.20,.50],TEA=[.15,.92,.85],CRE=[1,.90,.78],CAR=[.86,.38,.36];
const FLASH=['..##...##..','.####.####.','###########','###########','###########','.#########.','..#######..','...#####...','....###....','.....#.....'];// cuore

// ---------- lei, in studio di notte
function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),gi=m('gioie',te),ca=m('canotta',col),ma=m('macchinetta'),ag=s(60),mu=s(1500),qu=s(1300),ta=s(260,col),go=s(500),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ca.position.set(0,.80,.15);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++)mu.put((x-14.5)*.38,(y-21)*.34,-4.4-.05*hash(x+y*31),.355,...((x+y)%2?[.10,.13,.17]:[.075,.09,.125]),0,0,1,.9);mu.fine();
  // disegni appesi: pixel di vecchi soggetti
  const Q=[[-1.45,2.3,['..#..','.###.','#####','.###.','..#..'],MAG],[1.55,2.5,['#...#','.#.#.','..#..','.#.#.','#...#'],TEA],[-1.5,.7,['.###.','#.#.#','#####','.###.','.#.#.'],CRE],[1.6,.8,['..#..','..#..','#.#.#','#.#.#','.###.'],IN2]];for(const [X,Y,M,c] of Q){for(let j=0;j<9;j++)for(let i=0;i<8;i++)qu.put(X+(i-3.5)*.135,Y+(j-4)*.135,-4.1,.13,...((i==0||i==7||j==0||j==8)?[.10,.08,.08]:[.55,.50,.44]),.02,0,1,.9);pixel(M,(i,j)=>qu.put(X+i*.135,Y+j*.135,-4.0,.13,...c.map(v=>v*.7),.12))}
  for(let i=0;i<360;i++){const a=i/360*TAU,R=.62;qu.put(0+cos(a)*R*3.0,3.3+sin(a)*R*.5,-3.7,.07,...MAG,2.2,a,0)}qu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,vib=0,dis=1,mpos=[9,0,0],giu=1;
    if(!fin){ // sicura di se'; l'ago tocca a 1.25: stringe i denti
      const to=ss(1.2,1.3,b),fe=ss(2.4,2.6,b);vib=to*(1-ss(3.7,3.9,b));e=faccia_(['furbo',1],['paura',.5*ss(.85,1.0,b)*(1-to)],['sforzo',to],['scossa',fe*.45]);e.hair=0;e.eye=1+.10*fe;e.jaw=mix(e.jaw,.16+.10*Math.abs(sin(t*33)),to);e.gx=mix(-.2,.8,ss(.8,.95,b))*(1-fe*.9);e.gy=-.55*ss(.8,.95,b)*(1-fe);e.open=mix(e.open,.62+.35*fe,to);if(b>1.9&&b<2.0)e.open=.03;
      rx=-.10-.05*to+.012*sin(t*61)*vib;ry=-.24+.10*ss(0,1,b)-.12*to+.012*sin(t*71)*vib;rz=.06+.08*to+.010*sin(t*67)*vib;en=inn(3.25,4,b,3);dis=ss(1.3,3.6,b);
      const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.35,ss(.5,3,b)),vic),mix(.1,-.10,vic),mix(2.8,mix(8.1,6.6,ss(.6,3.1,b)),vic)-.7*back(1.2,1.32,b)*(1-ss(1.6,2.4,b)));mira=V(0,mix(.1,-.10,vic),.3);
      const a=inn(.55,1.25,b,2),tr=vib*.012;mpos=[mix(1.9,.07,a)+.18*sin(dis*36)*vib+sin(t*90)*tr,mix(-1.6,-1.0,a)-.42*dis+cos(t*83)*tr,mix(1.9,.36,a)];giu=vib;o.fuoco=mix(pos.z-.75,.7,en);o.radiale=.22*(1-out(0,.4,b))+.42*en+.10*dopo(b,1.25,5);o.aberr=.004+.008*vib*p;o.su=250*(1-en);
    }else{ // guarita: il disegno vive
      const oc=ss(1.7,1.8,b)*(1-ss(2.15,2.25,b)),so=ss(.5,.9,b);e=faccia_(['deciso',1],['felice',so*.7],['furbo',ss(2.3,2.7,b)]);e.hair=0;e.eye=1;e.jaw=.05+.10*so*(1-ss(2.3,2.7,b));e.open=mix(e.open,.62,.5);e.openL=-.62*oc;e.gx=.15*sin(b*2);rx=-.12+.05*sin(b*1.5);ry=.22-.36*ss(0,3.6,b);rz=-.05+.09*ss(1,3,b);const z=mix(3.0,7.7,out(0,.8,b,4))-1.2*ss(1,4,b);pos=V(mix(.5,-.3,b/4),-.12,z);mira=V(0,-.12,.3);o.fuoco=z-.7;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.10,.55,.42);u.uPelle.value.set(.72,.34,.27);col.rotation.set(rx*.8,ry*.8,rz*.7);te.rotation.set(rx*.2,ry*.2,rz*.3);
    ma.visible=!fin;ma.scale.setScalar(.36);const D=V(.74,-.36,.50).normalize();ma.quaternion.setFromUnitVectors(V(0,1,0),D);ma.rotateY(.9);ma.position.set(mpos[0]+D.x*1.02,mpos[1]+D.y*1.02,mpos[2]+D.z*1.02);
    {const N=60;for(let i=0;i<N;i++){const q=i/N*.30+.05*giu*Math.abs(sin(t*78));if(!fin)ag.put(mpos[0]+D.x*q,mpos[1]+D.y*q,mpos[2]+D.z*q,.026,.85,.88,.95,.5)}ag.fine()}
    // disegno sul collo, che si riempie dove passa l'ago
    let n=0;pixel(FLASH,(i,j)=>{const x=i*.046+.10,y=-1.20+j*.046,z=Math.sqrt(Math.max(.01,.405*.405-x*x))-.145+.80*0,ok=(n++)/80<dis,bo=FLASH[Math.round(4.5-j)][Math.round(i+5)-1]!='#'||FLASH[Math.round(4.5-j)][Math.round(i+5)+1]!='#';ta.put(x,y+.80,z+.15,ok?.050:0,...(bo?INK:MAG),fin?(.25+.9*p*ss(2.6,3,b)):.25+(Math.abs(n/80-dis)<.06?2:0),x*2,0)});ta.fine();
    schegge(go,0,0,[0,0,0],[INK]);for(let i=0;i<500;i++){const f=(hash(i)+t*2.4)%1,a=hash(i*3)*TAU,v=.2+.9*hash(i*5);go.put(mpos[0]+cos(a)*v*f*.8,mpos[1]+sin(a)*v*f*.8-.5*f*f,mpos[2]-.05+v*f*.6,(.014+.022*hash(i*7))*(1-f)*vib,...(i%3?INK:MAG),i%3?.4:1.6,f*8+i,i)}go.fine();pulviscolo(po,140,t,[1,.8,.8]);po.fine();
    punto(L,0,[-1.9,1.7,-1.8],[3.6+p,.7,1.8],2.2);punto(L,1,[1.9,1.0,-1.6],[.4,2.6+p,2.6],2);punto(L,2,[1.2,-1.0,2.0],[1.6+1.6*vib,1.3+1.3*vib,1.2+1.6*vib],1.3);punto(L,3,[-2.2,-.6,2],[1.4,.3,.8],1.7);luce(L,[1.35,1.20,1.15],[1.7,.4,1.1],[.16,.15,.20],[.12,.06,.09],[.014,.010,.018],.03,8);L.uKey.value.set(.45,.75,.7).normalize();o.sfondo=[.008,.008,.014];
    cam.position.copy(pos);if(en>0){const c=V(.05,-1.20,.55);cam.position.lerp(c,en);mira.lerp(V(.05,-1.20,0),ss(3.2,3.55,b))}cam.lookAt(mira);scossa(cam,t,fin?.002:.004*p+.004*vib);
  }}}

// ---------- la macchinetta
function macchinetta(){
  const {S,L,cam,m,s}=nuova(),ma=m('macchinetta'),ag=s(420),sp=s(1500),pe=s(1600),fu=s(400);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),z=Math.abs(sin(t*50)),x=dopo(b,.5,4);L.uTime.value=t;const X0=sin(t*97)*.02,Y0=.75+cos(t*89)*.02;ma.position.set(-.25+X0,Y0,0);ma.rotation.set(0,mix(-.5,.6,b/2),.08);ma.scale.setScalar(.98*back(-.12,.18,b)*(1+.03*p));
    for(let i=0;i<420;i++){const q=(i%84)/84,k=i/84|0,a=k/5*TAU,r=.055*(k?1:0);ag.put(-.25+.18+X0+cos(a)*r,-1.62-q*1.0-.32*z+Y0*.0-.0,sin(a)*r,.05*(1-q*.35),.80,.85,.92,.35+1.5*p*(1-q))}ag.fine();
    // pelle sotto, con l'onda del colpo
    for(let i=0;i<1600;i++){const r=4.6*Math.sqrt((i+.5)/1600),a=i*2.39996,d=.16*sin(r*5-t*40)*Math.exp(-r*1.0)-.34*z*Math.exp(-r*r*6);pe.put(-.07+cos(a)*r,-2.75+d,sin(a)*r,.21,...(r<.16+.35*ss(.2,1.8,b)?INK:[.80+.1*hash(i),.45,.40]),r<.5?.2:0,a,0,.9)}pe.fine();
    for(let i=0;i<1500;i++){const f=(t*8.6*.5+hash(i))%1,h=j=>hash(i*3+Math.floor(t*4.3+hash(i))*17+j),a=h(1)*TAU,v=.5+3*h(2)*h(2);sp.put(-.07+cos(a)*v*f,-2.62+(1+2.6*h(3))*f-3.6*f*f,sin(a)*v*f,(.03+.07*h(4))*(1-f),...(h(5)<.6?INK:h(5)<.8?MAG:IN2),h(5)<.6?.35:1.8,f*9,i)}sp.fine();
    for(let i=0;i<400;i++){const f=(hash(i)+t*.4)%1;fu.put(.6+(hash(i*3)-.5)*1.2,1.4+f*3,(hash(i*5)-.5),(.02+.05*f)*(1-f),...TEA,1.4*(1-f),t*4+i,i)}fu.fine();
    punto(L,0,[-2.4,1.8,2.2],[2.6+p,.8,1.6],2.4);punto(L,1,[2.4,1.8,1.8],[.4,2.2+p,2.2],2.4);punto(L,2,[-.1,-2.0,1.4],[2.4+2*p,2+p,2.4+2*p],1.4);punto(L,3,[0,1,-2.5],[3,.5,1.6],3);luce(L,[1.3,1.2,1.2],[1.8,.5,1.4],[.17,.16,.22],[.14,.07,.09],[.016,.008,.018],.05,12);o.sfondo=[.012,.007,.016];
    giro(cam,mix(.5,-.4,b/2),mix(16.5,13.6,out(0,.8,b)),mix(1.8,-1.4,b/2),[0,-.2],mix(-.14,.14,b/2));entra(cam,en,[-.1,-2.0,1],[-.1,-3,0]);scossa(cam,t,.014+.014*p+.07*x);o.fuoco=Math.max(.6,cam.position.length()-.4);o.aberr=.005+.008*p;o.radiale=.05*p+.10*x;taglio(o,b,en,[0,0,0],INK);
  }}}

// ---------- la pelle in sezione: l'inchiostro resta al secondo piano
function pelle(){
  const {S,L,cam,s}=nuova(),NX=46,NY=44,pe=s(NX*NY+NX*18),ag=s(1000),ik=s(1700),sp=s(500),XA=[-1.5,-.75,0,.75,1.5];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b);L.uTime.value=t;let u=0;const A=XA.map((x,i)=>{const f=((b*8-i*.4)%1+1)%1,g=f<.35?back(0,.35,f):1-ss(.45,1,f);return b<.05?0:g});
    const top=x=>{let y=1.25+.07*sin(x*2.2)+.03*sin(x*7);XA.forEach((a,i)=>{const d=x-a;y-=.42*A[i]*Math.exp(-d*d*22)});return y};
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=(i-NX/2+.5)*.112,y0=1.3-j*.112,T=top(x),y=y0+(T-1.3)*Math.max(0,1-j*.055),h=hash(i*13+j*71),c1=j<9,on=sin(x*4.5)*1.6,c2=!c1&&j<30+on*.6,li=j>=9+on*.5-1&&j<9+on*.5+1,c=j<3?[.93,.70,.60]:c1?[mix(.84,.92,h),.50,.44]:c2?[mix(.78,.88,h),.28+.06*h,.32]:[.95,.78+.08*h,.42];const ve=c2&&h<.05,bu=!c1&&!c2&&hash((i>>2)*7+(j>>2)*31)<.5;pe.put(x,y,0-(bu?.05:0),.116,...(li?[.70,.20,.28]:ve?[.30,.35,.85]:c),0,0,1,.75+.25*h)}
    for(let k=0;k<18;k++)for(let i=0;i<NX;i++){const x=(i-NX/2+.5)*.112;pe.put(x,top(x)-.01,-.112*(k+1),.115,.93,.70,.60,0,0,1,.95)}pe.fine();
    XA.forEach((a,i)=>{const y=mix(2.2,.35,A[i]);for(let q=0;q<150;q++){const r=q/150;ag.put(a+(q%2?.02:-.02),y+r*3.6,.16+(q%3-1)*.03,.05+.05*Math.min(1,r*6),.82,.87,.95,.25+(r<.1?1.2*A[i]:0))}});ag.fine();
    // inchiostro che si accumula nel derma, gocce che si perdono in superficie
    for(let i=0;i<1700;i++){const a=XA[i%5],n=hash(i),nas=.06+n*1.5,v=b>nas?1:0,f=cl((b-nas)*4),R=.36*Math.sqrt(hash(i*3))*(1+.5*b/2),w=hash(i*5)*TAU,x=a+cos(w)*R*f,y=-.35+sin(w)*R*1.35*f+.45*(1-f);if(i%6)ik.put(x,y,.10+.10*hash(i*7),.095*v,...(i%7==0?IN2:INK),i%7==0?.9+1.2*p:.18+.3*p,i,i,.7+.3*hash(i));else ik.put(x+(hash(i*9)-.5)*.3,1.35+.2*hash(i*11)+.4*sin(f*PI),.15,.07*v,...INK,.2,i,i)}ik.fine();
    for(let i=0;i<500;i++){const k=i%5,f=(b*8-k*.4+hash(i)*.2)%1,a=hash(i*3)*TAU,v=.4+1.8*hash(i*5);sp.put(XA[k]+cos(a)*v*f*.6,1.0+v*f*1.2-2*f*f,.2+Math.abs(sin(a))*v*f*.5,.05*(1-f)*hash(i*7),...(i%2?INK:MAG),i%2?.3:2,f*8,i)}sp.fine();
    punto(L,0,[0,2.4,1.8],[2+p,1.6+p,1.8+p],2.4);punto(L,1,[-2.4,-.4,2],[.8,1.0,3.0],2);punto(L,2,[2.4,-.4,2],[2.6,.6,1.4],2);punto(L,3,[0,-2.2,2],[1.8,1.2,.5],2);luce(L,[1.2,1.08,1.05],[1.4,.5,1.2],[.18,.14,.18],[.12,.07,.08],[.016,.008,.014],.05,12);o.sfondo=[.012,.006,.012];
    giro(cam,mix(-.5,.4,b/2),mix(14.8,12.4,out(0,.9,b)),mix(3.4,.2,b/2),[0,-.35],mix(.12,-.10,b/2));entra(cam,en,[0,-.4,1],[0,-.4,0]);scossa(cam,t,.012+.02*p);o.fuoco=Math.max(.6,cam.position.length()-.3);o.radiale=.05*p;taglio(o,b,en,INK,INK);
  }}}

// ---------- il castello sotto assedio
function castello(){
  const {S,L,cam,m,s}=nuova(),ca=m('castello'),gr=m('grata'),on=s(3600),fr=s(900),to=s(800),st=s(120);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q0=.5,u=Math.max(dopo(b,.75,7),dopo(b,1.0,7),dopo(b,1.25,7),dopo(b,1.5,7)),ch=dopo(b,q0,6);L.uTime.value=t;const tr=.05*u;ca.position.set(sin(t*80)*tr,.05+cos(t*70)*tr,-.6);gr.position.set(ca.position.x,mix(1.4,-.72,inn(.15,q0,b,2))+ca.position.y+.06*ch,-.30-.12*u);
    // marea d'inchiostro che carica a ogni colpo
    for(let i=0;i<3600;i++){const x=(i%60-29.5)*.115,k=Math.floor(i/60),z=4.6-k*.0-(k/60)*4.3,av=mix(4.4,.05,ss(.0,.72,b))-.35*sin(Math.max(0,b-.75)*TAU*4)*(b>.75?1:0),h=hash(i*3),cr=Math.exp(-Math.pow((z-av-.15)/.55,2)),die=z>av-.1?1:0,y=-2.35+(.35+.25*sin(x*2+t*5)*.5+.12*sin(z*4+t*8))*die+cr*(1.25+.5*sin(x*3.1+t*6)+.5*u)*(.7+.6*h*.5);on.put(x+.08*sin(t*5+k),y+.1*h,z,die||cr>.1?.135:0,...(h<.07?IN2:INK.map(c=>c*(.7+.6*h))),h<.07?1.3+p:.10+.35*cr,t*.5*cr+i,i,.6+.5*h)}on.fine();
    for(let i=0;i<900;i++){const q=[.75,1,1.25,1.5][i%4],f=(b-q)*BAR,a=hash(i)*PI,v=1+3.6*hash(i*3);fr.put((hash(i*5)-.5)*3+cos(a)*v*f*.5,-1.2+sin(a)*v*f*1.4-4*f*f,.3+v*f*.6,f>0&&f<.8?(.05+.10*hash(i*7))*(1-f):0,...(i%3?INK:i%2?[.6,.35,.36]:IN2),i%3?.3:1,f*9+i,i)}fr.fine();
    for(let i=0;i<800;i++){const j=i%4,X=[-1.75,1.75,-.95,.95][j],Y=j<2?2.75:-.35,f=(hash(i)+t*1.7)%1;to.put(X+(hash(i*3)-.5)*.22*(1-f)+ca.position.x,Y+f*.75,(j<2?-.6:.15)+(hash(i*5)-.5)*.2,.11*(1-f),1,mix(.75,.2,f),.12,2.4,t*4+i,i)}to.fine();for(let i=0;i<120;i++)st.put((hash(i)-.5)*14,(hash(i*3)-.2)*10,-9,.05*hash(i*5)+.02,1,.85,.9,.8+sin(t*3+i)*.4);st.fine();
    punto(L,0,[-1.75,2.9,.6],[4+p,1.9,.5],1.9);punto(L,1,[1.75,2.9,.6],[4+p,1.9,.5],1.9);punto(L,2,[0,-.9,2.2],[.6,.9+u,3.2+3*u],2.2);punto(L,3,[0,-.4,-1.6],[3.4,1.6,.5],1.8);luce(L,[1.0,.88,.95],[.7,.7,2.0],[.15,.12,.20],[.08,.07,.13],[.016,.010,.026],.05,13);L.uKey.value.set(-.5,.7,.6).normalize();o.sfondo=[.014,.007,.022];
    giro(cam,mix(.42,-.42,b/2),mix(18.5,15.4,out(0,.9,b)),mix(3.4,-.6,b/2),[0,0],mix(-.10,.10,b/2));entra(cam,en,[0,-.8,2],[0,-.8,0]);scossa(cam,t,.012*p+.08*u+.06*ch);o.fuoco=Math.max(.8,cam.position.length()-.8);o.radiale=.07*u;o.aberr=.004+.008*u;taglio(o,b,en,INK,INK);
  }}}

// ---------- cellula spazzino: palla molle con bocca enorme
function mostro(s,X,Y,Z,R,{boc=0,pieno=0,col=[.45,.90,.55],n=1500,t=0,gx=0,gy=0,pal=1,grig=0,sch=0,an=0}){
  for(let i=0;i<n;i++){const v=1-2*(i+.5)/n,a=i*2.39996,q=Math.sqrt(1-v*v),nx=cos(a)*q,ny=v,nz=sin(a)*q,h=hash(i*3);if(nz<-.45)continue;const bm=1+.06*sin(nx*7+t*4)+.06*sin(ny*8-t*3.2)+.05*sin(nz*6+t*5)+(h<.10?.10:0),y=ny*R*bm*(1-sch*.35),x=nx*R*bm*(1+sch*.2);const mx=nx/.62,my=(ny+.22)/(.05+.55*boc),dentro=mx*mx+my*my<1&&nz>.1,orlo=!dentro&&mx*mx/1.25+my*my/(1+.35/(.12+boc))<1&&nz>.1;let c=[mix(col[0],INK[0]*1.4,pieno*(.35+.6*h)),mix(col[1],INK[1]*1.5,pieno*(.35+.6*h)),mix(col[2],INK[2]*1.1,pieno*(.35+.6*h))];const m=(c[0]+c[1]+c[2])/3;c=c.map(k=>mix(k,m*.9+.05,grig));const ca=cos(an),sa=sin(an);let xx=x,yy=y,zz=nz*R*bm;if(dentro){zz=nz*R*.35;c=[.24,.03,.10]}else if(orlo)c=c.map(k=>k*.6);s.put(X+xx*ca-yy*sa,Y+xx*sa+yy*ca,Z+zz,R*(dentro?.10:.088),...c,dentro?.03:.10*(1-grig)+(h<.05?.7*(1-grig):0),a,i,.6+.4*h)}
  for(const k of [-1,1]){const ex=X+k*.34*R,ey=Y+(.46-.15*sch)*R,ez=Z+.80*R;for(let i=0;i<110;i++){const v=1-2*(i+.5)/110,a=i*2.39996,q=Math.sqrt(1-v*v),r=.215*R,z=sin(a)*q;if(z<-.1)continue;const lid=v>pal*2-1,px=cos(a)*q-gx*.4,py=v-gy*.4,pu=px*px+py*py<.17&&z>.3;s.put(ex+cos(a)*q*r,ey+v*r,ez+z*r,.060*R,...(lid?col.map(c=>c*.55):pu?[.02,.02,.05]:[.96,.95,.90]),lid||pu?0:.25*(1-grig),0,1)}}
  for(let i=0;i<8;i++){const f=(i-3.5)/3.5,al=boc>.12?1:0;s.put(X+f*.48*R,Y+(-.20+(.05+.5*boc)*Math.sqrt(1-f*f*.8))*R*.98,Z+R*(.86-.25*f*f),.105*R*al,1,.97,.86,.15,0,1)}
}
function pasto(){
  const {S,L,cam,s}=nuova(),mo=s(2100),ik=s(1500),br=s(500),fo=s(1100);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),m4=(b*4)%1,mor=b<.2?0:Math.pow(Math.max(0,cos(m4*TAU)*.5+.5),1.2),boc=b<.25?mix(0,1,back(.05,.25,b)):.08+.92*mor,pi=ss(.4,1.9,b)*.55;L.uTime.value=t;
    mostro(mo,0,-.05+.10*sin(b*TAU*4),0,1.55*(1+.10*pi),{boc,pieno:pi,t,gx:.4*sin(t*3),gy:.1+.5*mor,pal:.95});mo.fine();
    for(let i=0;i<1500;i++){const v=(hash(i)+b*1.35*(.7+.6*hash(i*3)))%1,A=hash(i*5)*TAU+v*2.6,R=mix(5.4,.15,Math.pow(v,.8)),x=cos(A)*R,y=-.35+sin(A)*R*1.1,z=mix(-1+3*hash(i*7),1.0,v);ik.put(x,y,z,(.07+.15*hash(i*9))*ss(0,.1,v)*(1-ss(.93,1,v)),...(i%6==0?IN2:INK),i%6==0?1.4+p:.22,v*9+i,i)}ik.fine();
    for(let i=0;i<500;i++){const f=(b*4+hash(i)*.15)%1,a=hash(i*3)*TAU,v=1+2.5*hash(i*5);br.put(cos(a)*(.7+v*f),-.4+sin(a)*(.4+v*f)-1.2*f*f,1.2+f*1.5*hash(i*7),.07*(1-f)*(b>.25?1:0),...(i%2?INK:TEA),i%2?.4:1.6,f*8,i)}br.fine();
    for(let i=0;i<1100;i++){const a=hash(i)*TAU,r=3.4+5*hash(i*3);fo.put(cos(a)*r,sin(a)*r*1.3,-3.6-3*hash(i*5)+.3*sin(t+i),.20+.4*hash(i*7),...CAR.map(c=>c*(.35+.4*hash(i*9))),0,t*.2+i,i,.8)}fo.fine();
    punto(L,0,[-2.2,2.2,2.6],[1.6,2.8+p,2.0],2.4);punto(L,1,[2.4,-1.4,2.2],[2.8+p,.6,1.5],2.2);punto(L,2,[0,-.3,1.9],[.8,.9,2.8*mor],1.3);punto(L,3,[0,0,-2.6],[3,.9,1.1],3);luce(L,[1.2,1.2,1.1],[1.8,.6,1.2],[.16,.17,.18],[.12,.07,.09],[.024,.008,.014],.06,11);o.sfondo=[.020,.006,.012];
    giro(cam,mix(-.45,.45,b/2),mix(14.5,11.4,out(0,1,b)),mix(-1.5,1.2,b/2),[0,0],mix(.14,-.14,b/2));entra(cam,en,[0,-.35,1.7],[0,-.4,0]);scossa(cam,t,.016*p);o.fuoco=Math.max(.6,cam.position.length()-1.4);o.radiale=.06*p;taglio(o,b,en,INK,[.02,.01,.04]);
  }}}
function indigesto(){
  const {S,L,cam,s}=nuova(),mo=s(2100),ik=s(900),pa=s(1300),po=s(800);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.0,gon=mix(.6,1,ss(0,.8,b)),cad=inn(.80,q0,b,2),u=dopo(b,q0,6),gr=ss(1.1,1.7,b),nau=ss(.15,.4,b)*(1-ss(.8,1,b)),R=1.55*mix(1.0,1.22,ss(.1,.7,b)),y=mix(.55+.12*sin(b*TAU*2),-1.00,cad);L.uTime.value=t;
    mostro(mo,sin(t*34)*.05*nau,y+.05*u,0,R,{boc:.05+.20*nau*Math.abs(sin(t*9))+.12*gr*0,pieno:mix(.55,1,gon),t:t*(1-gr*.95),gx:.5*sin(t*11)*nau,gy:mix(.4,-.4,cad),pal:mix(mix(.95,.65,nau),.42,cad),grig:gr*.7,sch:u*.8*cos((b-q0)*40)+.35*cad,an:.12*sin(t*6)*nau});mo.fine();
    for(let i=0;i<900;i++){const a=hash(i)*TAU+t*(.6+hash(i*3))*(1-gr),z=hash(i*5)*2-1,q=Math.sqrt(1-z*z),r=R*(1.02+.05*sin(t*8+i));ik.put(cos(a)*q*r*1.05,y+z*r*(1-.25*cad),Math.abs(sin(a)*q*r)*.98,.06*(1-gr*.6),...IN2,(1.2+1.6*p)*(1-gr),i,i)}ik.fine();
    for(let i=0;i<1300;i++){const r=5*Math.sqrt((i+.5)/1300),a=i*2.39996,w=.35*sin(r*5-(b-q0)*26)*Math.exp(-r*.5)*u;pa.put(cos(a)*r,-2.45+w,sin(a)*r,.26,...CAR.map(c=>c*(.55+.35*hash(i))),0,a,0,.9)}pa.fine();
    for(let i=0;i<800;i++){const f=(b-q0)*BAR,a=hash(i)*TAU,v=1+4*hash(i*3);po.put(cos(a)*(1.2+v*f),-2.2+1.6*hash(i*5)*f-1.6*f*f,sin(a)*(1.2+v*f),f>0&&f<1?(.06+.12*hash(i*7))*(1-f):0,.75,.45,.42,.05,f*6,i)}po.fine();
    const z0=mix(1,.55,gr);punto(L,0,[-2.4,2.2,2.6],[1.4*z0,2.2*z0,2.2*z0],2.4);punto(L,1,[2.4,-.6,2.4],[2.4*z0,.6*z0,1.4*z0],2.2);punto(L,2,[0,y,2.6],[.5,.7,(2.6+2*p)*(1-gr)+.5],1.8);punto(L,3,[0,2,-2.6],[2.6*z0,.8*z0,1.2*z0],3);luce(L,[1.15*z0,1.1*z0,1.1*z0],[1.4*z0,.6*z0,1.6*z0],[.15,.14,.18],[.11,.06,.08],[.016,.008,.016],.05,12);o.sfondo=[.012,.006,.012];
    giro(cam,mix(.4,-.35,b/2),mix(12.5,15.0,out(0,1.4,b)),mix(-1.4,2.2,ss(.6,1.8,b)),[0,mix(.3,-.5,cad)],mix(-.12,.08,b/2));scossa(cam,t,.012*p*(1-gr)+.16*u);o.fuoco=cam.position.length()-1.2;o.radiale=.14*u;o.sat=mix(1.14,.7,gr);taglio(o,b,inn(1.74,2,b),[.02,.01,.04],[.02,.02,.05]);
  }}}

// ---------- la staffetta: una muore, un'altra rimangia
function staffetta(){
  const {S,L,cam,s}=nuova(),ms=[s(1500),s(1500),s(1500)],nu=s(1500),pa=s(1500),sp=s(900),CO=[[.45,.90,.55],[1,.62,.25],[.75,.50,1]];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),D=[.5,1.5],X=[-2.6,0,2.6];L.uTime.value=t;let u=0;const D2=[.5,1.5,99];
    for(let k=0;k<3;k++){const mu=D2[k],m=b>=mu,nas=k?D2[k-1]:-9,man=cl((b-nas)/.75),f=(b-mu)*BAR;u=Math.max(u,dopo(b,mu,6));if(m){for(let i=0;i<420;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),v=.9+3*hash(i*5)*f;if(f<.7)ms[k].put(X[k]+cos(a)*q*v,-.6+z*v-2.5*f*f,sin(a)*q*v,.12*(1-f/.7),...CO[k].map(c=>c*.7),.2,f*8,i)}ms[k].fine();continue}
      const vai=k?ss(nas-.25,nas+.15,b):1,gio=k&&b<nas?1:0,mor=gio?.15:Math.pow(Math.max(0,cos(((b*4)%1)*TAU)*.5+.5),1.2)*(man<1?1:0),ag=mu-b<.35?1-(mu-b)/.35:0;mostro(ms[k],X[k]+sin(t*60)*.05*ag,-.6+.10*sin(b*TAU*2+k)+(gio?0:.05),0,.98*(1+.18*ag),{n:1100,col:CO[k],boc:.06+.9*mor,pieno:k==0?.9:man*.9,t:t+k*3,gx:gio?-.8:(man<1?-.5:.3),gy:.1,pal:mix(.95,.35,ag),grig:ag*.8,sch:.2*ag});ms[k].fine()}
    // la nuvola d'inchiostro passa dall'una all'altra
    for(let i=0;i<1500;i++){let x=0,y=-90,z=0,v=0;for(let k=0;k<2;k++){const f=(b-D[k]),g=cl((f-.10-hash(i)*.35)/.35);if(f>=0&&g<1){const a=hash(i*3)*TAU,w=hash(i*5)*2-1,q=Math.sqrt(1-w*w),r=(.3+.9*hash(i*7))*out(0,.12,f)*(1-g);x=mix(X[k],X[k+1]-.2,g*g)+cos(a)*q*r*1.3;y=-.55+w*r*1.3+.8*sin(g*PI)*(hash(i*9)-.2);z=mix(0,1.0,g)+sin(a)*q*r;v=1}}nu.put(x,y,z,(.08+.13*hash(i*11))*v,...(i%6==0?IN2:INK),i%6==0?1.5+p:.25,t*3+i,i)}nu.fine();
    for(let j=0;j<25;j++)for(let i=0;i<60;i++)pa.put((i-29.5)*.32,-1.9-.05*hash(i+j*60)+.05*sin(i*.6+t*2),3-j*.32,.31,...CAR.map(c=>c*(.45+.35*hash(i*3+j))),0,0,1,.9);pa.fine();for(let i=0;i<900;i++){const a=hash(i)*TAU,r=4+6*hash(i*3);sp.put(cos(a)*r,sin(a)*r+1,-5-3*hash(i*5),.2+.4*hash(i*7),...CAR.map(c=>c*.35),0,t*.2+i,i,.8)}sp.fine();
    const cx=mix(X[0],X[1],ss(.45,.95,b))+mix(0,2.6,ss(1.45,1.95,b))+.0;punto(L,0,[cx-1.6,2.4,2.6],[1.8,2.6+p,2],2.6);punto(L,1,[cx+2,-.6,2.6],[2.6+p,.7,1.4],2.4);punto(L,2,[cx,-.4,2.0],[.6,.8+2*u,2.4+3*u],1.7);punto(L,3,[cx,1,-2.8],[3,.9,1.2],3.2);luce(L,[1.2,1.15,1.1],[1.6,.6,1.4],[.16,.15,.18],[.12,.07,.09],[.020,.008,.014],.05,12);o.sfondo=[.016,.006,.012];
    const a=mix(-.35,.35,b/3),z=mix(12.6,10.8,ss(0,2.8,b))+.8*sin(b*PI);cam.position.set(cx+sin(a)*z,mix(1.4,.0,b/3),cos(a)*z);cam.lookAt(cx,-.55,0);cam.rotateZ(.10*sin(b*2.1));scossa(cam,t,.012*p+.10*u);o.fuoco=z-.8;o.radiale=.10*u;o.lampo=.2*u;taglio(o,b,inn(2.74,3,b),[.02,.02,.05],TEA);if(b>.4&&b<2.7)o.lampoC=IN2;
  }}}

// ---------- la metropolitana dei linfonodi
function metropolitana(){
  const {S,L,cam,m,s}=nuova(38),me=m('metro'),tu=s(3400),bi=s(700),ik=s(900),lu=s(300);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.62,2,b,2),arr=out(0,.9,b,2),zt=mix(-26,-1.2,arr)+8*en,d=t*16;L.uTime.value=t;me.position.set(.02*sin(t*40),-.25+.03*sin(t*33),zt);me.rotation.z=.012*sin(t*17);
    for(let i=0;i<3400;i++){const k=Math.floor(i/40),a=(i%40)/40*PI*1.5-PI*.25,z=5-((k*.42-(d*.0))%36),h=hash(i),an=k%6==0,R=2.25-(an?.10:0);tu.put(cos(a)*R,sin(a)*R-.1,z,.31,...(an?[.55,.22,.26]:[.42+.10*h,.17+.05*h,.21]),an&&h<.3?.15:0,a,0,.7+.3*h)}tu.fine();
    for(let i=0;i<700;i++){const k=i<400;if(k){const l=i%2?1:-1;bi.put(l*.72,-1.85,5-(i>>1)*.19,.15,.65,.65,.75,.08)}else{const j=i-400;bi.put((j%10-4.5)*.22,-1.98,5-Math.floor(j/10)*1.2,.21,.25,.15,.14,0)}}bi.fine();
    for(let i=0;i<300;i++){const l=i%2?1:-1,z=5-Math.floor(i/4)*1.9;lu.put(l*1.95,.95+(i%4>1?.1:0),z+(i>>1)%2*.1,.12,...TEA,1.8+1.4*p)}lu.fine();
    // passeggeri: cubetti d'inchiostro attorno e dietro al vetro
    for(let i=0;i<900;i++){if(i<500)ik.put((hash(i)-.5)*1.6,.10+.62*hash(i*3)+.05*sin(t*12+i),zt-.10-.2*hash(i*5),.15,...(i%5==0?IN2:INK),i%5==0?1.2+p:.22,i+sin(t*6+i)*.4,i);else{const f=(hash(i)+t*1.1)%1,a=hash(i*3)*TAU;ik.put(cos(a)*1.6,sin(a)*1.5,zt+2-f*9,.07*(1-f)+.03,...(i%2?IN2:MAG),1.6*(1-f),f*8,i)}}ik.fine();
    punto(L,0,[-.78,-.9,zt+1.5],[4+p,3.7,2.8],2.2);punto(L,1,[.78,-.9,zt+1.5],[4+p,3.7,2.8],2.2);punto(L,2,[0,1.7,1],[.4,2.4+p,2.2],2.4);punto(L,3,[0,.4,zt+.9],[1,1,2.6],1.4);luce(L,[.85,.8,.85],[1.0,.4,1.0],[.14,.10,.14],[.09,.05,.07],[.020,.006,.012],.075,6);L.uKey.value.set(-.3,.6,.8).normalize();o.sfondo=[.016,.005,.010];
    cam.position.set(mix(-.9,.7,b/2),mix(-1.0,.5,b/2),mix(8.6,7.6,b/2));cam.lookAt(0,-.05,-2);cam.rotateZ(mix(.16,-.12,b/2));scossa(cam,t,.012+.02*p+.03*en);o.fuoco=mix(9,Math.max(1,cam.position.z-zt-.3),ss(.3,.8,b));o.radiale=.10*(1-arr)+.03*p;taglio(o,b,en,TEA,[1,.95,.85]);o.su=230*(1-en);
  }}}

// ---------- il laser fa a pezzi un'ancora
function laser(){
  const AN=['....###....','....#.#....','....###....','.....#.....','..#######..','.....#.....','.....#.....','.....#.....','#....#....#','##...#...##','###..#..###','.####.####.','..#######..','....###....'],{S,L,cam,m,s}=nuova(),la=m('laser'),an=s(1000),fa=s(1100),sc=s(1300),pe=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),C=[.5,.75,1.0,1.25],q0=1.25;L.uTime.value=t;let u=0;C.forEach(c=>u=Math.max(u,dopo(b,c,11)));const rot=b>=q0,f=(b-q0)*BAR,lx=mix(-1.0,.9,.5+.5*sin(b*5.2)),spa=b<1.45&&u>.12?1:0;la.position.set(lx*.5+.2,3.35-.10*u,1.7);la.rotation.set(.55,0,-lx*.12);la.scale.setScalar(.85);
    let k=0;pixel(AN,(i,j)=>{for(let q=0;q<9;q++){const n=k++,h=hash(n*3),x=i*.27+((q%3)-1)*.09,y=-.35+j*.27+(((q/3)|0)-1)*.09,ro=rot?1:0,ev=C.findIndex((c,z)=>h<(z+1)*.10),st=ev>=0&&b>C[ev]?(b-C[ev])*BAR:0,g=ro?Math.max(st,f):st,v=1+3.4*hash(n*5),A=hash(n*7)*TAU;an.put(x+cos(A)*v*g*.7,y+sin(A)*v*g*.7+.6*g-1.6*g*g*hash(n*9),.12+(.4+2*hash(n*11))*g,g>0?.085*Math.max(0,1-g*.75):.098,...(h>.93?IN2:INK),(h>.93?1.2:.16)+1.8*u*(g>0?.6:.3),g*8*h,n)}});an.fine();
    for(let i=0;i<1100;i++){const q=i/1100,x0=lx*.5+.2,y0=2.45,z0=1.2,x1=lx*.7,y1=-.2,w=.05*(1+u);fa.put(mix(x0,x1,q)+(hash(i)-.5)*w,mix(y0,y1,q)+(hash(i*3)-.5)*w,mix(z0,.2,q)+(hash(i*5)-.5)*w,.06*spa,...TEA,4,i,i)}fa.fine();
    C.forEach((c,j)=>schegge(sc,325,(b-c)*BAR,[lx*.5,-.1,.4],[TEA,IN2,MAG],{v:j==3?9:5,g:3,vita:.9,sz:.09,seme:j*50,em:2.6}));sc.fine();for(let j=0;j<50;j++)for(let i=0;i<30;i++)pe.put((i-14.5)*.36,(j-24.5)*.30,-.22-.05*hash(i+j*30),.34,...[.80,.46,.41].map(c=>c*(.72+.25*hash(i*3+j*7))),0,0,1,.9);pe.fine();
    punto(L,0,[lx*.6,.0,1.5],[.6+3*u,1.8+8*u,1.8+7*u],1.9);punto(L,1,[-2.8,2,2.4],[2.2,.7,1.3],2.4);punto(L,2,[2.8,-2,2.2],[1.0,.9,2.4],2.2);punto(L,3,[0,3,2.6],[1,1.4,1.4],1.8);luce(L,[.95,.86,.86],[1.0,.6,1.2],[.13,.11,.14],[.09,.05,.06],[.010,.007,.012],.05,14);L.uKey.value.set(-.6,.6,.55).normalize();o.sfondo=[.008,.006,.010];
    giro(cam,mix(-.5,.4,b/2),mix(17,14,out(0,.9,b))+1.0*ss(q0,2,b),mix(-1.8,1.6,b/2),[0,.05],mix(.12,-.12,b/2));scossa(cam,t,.012*p+.10*u);o.fuoco=cam.position.length()-.2;o.radiale=.07*u;o.aberr=.004+.014*u;o.lampo=.22*u;taglio(o,b,0,[1,.95,.85],[0,0,0]);if(b>.4)o.lampoC=TEA;o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,macchinetta()],[6,8,pelle()],[8,10,castello()],[10,12,pasto()],[12,14,indigesto()],[14,17,staffetta()],[17,19,metropolitana()],[19,21,laser()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
