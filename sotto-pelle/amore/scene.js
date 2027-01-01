// Il video sull'innamorarsi: il cervello in tilt. 172 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=172,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const ROS=[1,.10,.26],FUC=[1,.24,.56],ROC=[1,.62,.74],ORO=[1,.74,.26],TEA=[.10,.72,.72],BIA=[1,.96,.94],VIN=[.16,.03,.08],NOT=[.06,.035,.10];
const CU=['.##.##.','#######','#######','.#####.','..###..','...#...'];
const base_=(L,o,k=1)=>{luce(L,[1.2*k,1.02*k,1.0*k],[1.8*k,.5*k,1.0*k],[.19,.12,.17],[.10,.06,.09],[.022,.008,.018],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.018,.006,.015]};
// un cuoricino a cubetti, girato di a
const PU=.074;
const cuore=(s,x,y,z,d,c,em=0,a=0,r=0)=>{for(let j=0;j<6;j++)for(let i=0;i<7;i++)if(CU[j][i]=='#'){const X=(i-3)*d,Y=(2.5-j)*d,x1=X*cos(r)-Y*sin(r),y1=X*sin(r)+Y*cos(r);s.put(x+x1*cos(a),y+y1,z-x1*sin(a),d*1.02,...c,em,0,a)}};

function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),or=m('orecchini',te),ma=m('maglia',col),fr=m("freccia",te),mu=s(1500),cu=s(1400),sc=s(900),po=s(140),lu=s(160);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);ma.u.uMat.value=1;fr.scale.setScalar(.92);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34;mu.put(X,Y,-4.4,.355,...((x+(y>>1))%5==0?[.20,.05,.11]:[.10,.035,.075]),0,0,1,.9)}mu.fine();
  for(let i=0;i<160;i++){const q=(i%40)/39,k=i/40|0;lu.put(-3.2+6.4*q,1.0+k*1.0-.5*sin(q*PI),-3.9,.10,...(i%2?ORO:FUC),1.0,i,0)}lu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b),q0=1.25;L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,am=1,vib=0;
    if(!fin){ // annoiata; zac, la freccia; pupille enormi
      const sc_=ss(q0,q0+.05,b),in_=ss(1.7,2.1,b),f=(b-q0)*BAR;am=in_;vib=Math.exp(-Math.max(0,f)*5)*sc_;
      e=faccia_(['sonno',.75*(1-sc_)],['scossa',sc_*(1-in_)],['felice',in_*.9],['sveglio',in_*.35]);e.hair=0;e.eye=1+.16*sc_;e.pup=mix(e.pup,PU,in_);e.gx=b<1.05?.45*sin(b*2.6):b<q0?-.7:.08*sin(b*6);e.gy=b<q0?.1:0;e.jaw=mix(e.jaw,.22+.12*p,in_);if(b<1.05)e.jaw=.05;e.openL=0;
      const go=inn(.95,q0,b,1.5);fr.position.set(mix(-7,.53,b<q0?go:1),mix(1.0,.35,b<q0?go:1),mix(2.2,.08,b<q0?go:1));fr.rotation.set(0,mix(.35,0,go),mix(-.14,.05,go)+.16*sin(t*60)*vib);fr.visible=b>.95;
      rx=mix(.10,-.10,in_)+.03*sin(b*5);ry=mix(-.22,.10,ss(0,3.4,b))-.20*vib;rz=mix(.16,-.14,in_)-.25*vib+.06*sin(b*PI*2)*in_;en=inn(3.15,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(.5,mix(.40,-.15,ss(.5,3.2,b)),vic),mix(.1,.12,vic),mix(2.9,mix(8.7,7.1,ss(.5,3.1,b))-.9*back(1.25,1.4,b)*(1-ss(1.8,2.5,b)),vic));mira=V(0,mix(.1,.12,vic),.3);o.fuoco=mix(pos.z-.8,.5,en);o.radiale=.22*(1-out(0,.4,b))+.40*en+.12*vib;o.aberr=.004+.012*vib+.004*p*in_;o.lampo=.45*dopo(b,q0,12);o.lampoC=[1,.45,.65];o.su=250*(1-en);
    }else{ // persa; poi "visualizzato" e nessuna risposta
      const no=ss(2.35,2.45,b),pa=ss(3.1,3.3,b);am=1-.7*no;e=faccia_(['felice',.9*(1-no)],['sveglio',.3*(1-no)],['scossa',.55*no*(1-pa)],['paura',.5*no*(1-pa)],['felice',.55*pa]);e.hair=0;e.eye=1.06;e.pup=mix(PU,mix(PU*.45,PU,pa),no);e.jaw=mix(.20+.10*p,.12,no);e.gx=mix(.1*sin(b*3),0,no);e.gy=mix(.15,-.35,no*(1-pa));e.openL=-.5*ss(3.35,3.42,b)*(1-ss(3.6,3.7,b))*0;
      fr.position.set(.53,.35,.08);fr.rotation.set(0,0,.05+.03*sin(t*30)*p);fr.visible=true;vib=.3*dopo(b,2.4,4);rx=mix(-.10,.08,no*(1-pa));ry=.16*sin(b*1.6)*(1-no);rz=mix(.12*sin(b*PI),.02,no)-.12*pa;const z=mix(3.0,8.1,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(-.5,.3,b/4),.08,z);mira=V(0,.08,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b))+.06*dopo(b,2.4,6);o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(mix(.30,.62,am),mix(.17,.10,am),mix(.08,.20,am));u.uPelle.value.set(.46,.20,.15);col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.014*p*am);
    // cuoricini che orbitano e salgono
    for(let k=0;k<7;k++){const a=t*1.5+k*TAU/7;cuore(cu,cos(a)*1.45,.75+.28*sin(a*2+k),sin(a)*1.2,.042*am*(1+.3*p),k%2?ROS:FUC,.9)}for(let k=0;k<30;k++){const f=(hash(k)+t*.13*(1+hash(k*3)))%1;cuore(cu,(hash(k*5)-.5)*5+.25*sin(t*2+k),-2.8+5.8*f,-3+2*hash(k*7),(.03+.05*hash(k*9))*am*sin(f*PI),[ROS,FUC,ROC][k%3],.35,t+k)}cu.fine();
    schegge(sc,900,fin?0:(b-q0)*BAR,[-.9,.95,-.1],[ROS,FUC,ORO],{v:5.5,g:3,vita:1,sz:.09,em:1.4});sc.fine();pulviscolo(po,140,t,[1,.6,.7]);po.fine();
    punto(L,0,[-2.0,1.6,-1.5],[2.6,.5+.2*p,1.2],2.3);punto(L,1,[2.0,1.0,-1.5],[.4,1.5,1.6],2.2);punto(L,2,[-.7,.9+.3*sin(b),1.9],[1.9+.8*am,1.4,1.3],1.4);punto(L,3,[2.1,-.5,2],[1.3,.5,.3],1.8);luce(L,[1.45,1.28,1.15],[1.6,.5,1.0],[.20,.15,.19],[.10,.07,.09],[.020,.008,.016],.03,8);L.uKey.value.set(-.5,.6,.75).normalize();o.sfondo=[.014,.005,.012];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(-.262,.07,.92),en);mira.lerp(V(-.27,.06,.5),ss(3.1,3.45,b))}cam.lookAt(mira);cam.rotateZ((fin?-.02:.03)*sin(b*2.1));scossa(cam,t,.004*p+.09*vib);
  }}}

// ---------- lo scanner: una luce affetta il cuore acceso
function scanner(){
  const {S,L,cam,m,s}=nuova(),an=m('scanner'),cu=s(2400),pi=s(900),pa=s(1500),sc=s(600);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.74,2,b);L.uTime.value=t;an.position.set(0,.25,0);an.rotation.set(0,0,0);const zl=.9*sin(b*TAU*.75-PI/2);
    let n=0;for(let z=-7;z<=7;z++)for(let y=-8;y<=8;y++)for(let x=-8;x<=8&&n<2400;x++){const X=x/7,Y=y/7,Z=z/7,q=X*X+1.9*Z*Z+Math.pow(Y*1.12-.62*Math.sqrt(Math.abs(X)+1e-6)+.10,2);if(q>.62||q<.30)continue;const pu=1+.10*p,vz=Z*.9,ac=cl(1-Math.abs(vz-zl*.7)*4);n++;cu.put(X*.86*pu*cos(b*1.6)+Z*.86*sin(b*1.6),.25+Y*.86*pu,Z*.86*cos(b*1.6)-X*.86*sin(b*1.6),.118,...(ac>.3?[1,.75,.60]:hash(n)<.15?FUC:[.75,.05,.18]),ac*1.5+.12,0,b*1.6)}cu.fine();
    for(let i=0;i<900;i++){const a=i/900*TAU*3,r=1.18-.0*i;pi.put(cos(a)*r,.25+sin(a)*r,zl,.045,...FUC,2.2,a,0)}pi.fine();for(let i=0;i<600;i++){const a=hash(i)*TAU-t*2.4,r=2.1+1.6*hash(i*3);sc.put(cos(a)*r,.25+sin(a)*r,-.8+1.6*hash(i*5),.03+.05*hash(i*7),...(i%3?ROC:TEA),.8,a,i)}sc.fine();piano(pa,-1.9,(i,j)=>(i+j)%2?[.13,.07,.13]:[.09,.05,.10]);pa.fine();
    base_(L,o);punto(L,0,[-2.6,2,2.6],[2.0,1.5,1.9],2.8);punto(L,1,[2.6,.6,2.6],[.5,1.7,1.8],2.5);punto(L,2,[0,.25,1.3],[2.6+p,.5,1.0],1.7);punto(L,3,[0,1,-2.6],[2.4,.6,1.4],3);
    giro(cam,mix(.55,-.50,b/2),mix(17,14.4,out(0,.9,b)),mix(1.7,.1,b/2),[0,.15],mix(-.12,.12,b/2));entra(cam,en,[0,.25,1.5],[0,.25,0]);scossa(cam,t,.010*p);o.fuoco=Math.max(.7,cam.position.length()-.8);o.radiale=.03*p;taglio(o,b,en,FUC,ORO);
  }}}

// ---------- flipper: la dopamina fa punti
function flipper(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),PF=[[-1.0,1.0],[1.0,1.15],[0,-.05]],FU=PF.map(([x,y])=>{const q=m('fungo',G);q.position.set(x,y,0);q.scale.setScalar(1.15);return q}),PA=[m('paletta',G),m('paletta',G)],ta=s(2600,G),pl=s(160,G),sc=s(700,G),lu=s(300,G),nu=s(300,G);PA[0].position.set(-1.25,-2.0,.12);PA[1].position.set(1.25,-2.0,.12);
  const TA=[[0,-1.9],[-1.0,1.0],[1.0,1.15],[0,-.05],[1.0,1.15],[-1.0,1.0],[0,-.05],[-1.0,1.0],[.2,-1.9],[1.0,1.15],[-1.0,1.0],[1.0,1.15],[0,-.05],[1,1.15],[-1,1],[0,-.05],[0,-1.9]];
  for(let j=0;j<50;j++)for(let i=0;i<36;i++){const x=(i-17.5)*.13,y=(j-25)*.13+.1,bo=i<2||i>33||j>47;const d=Math.hypot(x,y-.4),r=Math.floor(d*2.2+.2*sin(Math.atan2(x,y-.4)*8))%2;ta.put(x,y,bo?.12:-.10,.13,...(bo?[.62,.40,.16]:r?[.22,.04,.14]:[.07,.05,.16]),0,0,0,bo?2.6:.9)}ta.fine();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),q=b*8,n=Math.floor(q),f=q-n,A=TA[n%17],B_=TA[(n+1)%17];L.uTime.value=t;G.rotation.set(-.62,0,.04*sin(b*3));G.position.set(0,.35,0);const of=(P,Q)=>{const d=Math.hypot(Q[0]-P[0],Q[1]-P[1])||1,k=P[1]>-1.5?.72:.1;return[P[0]+(Q[0]-P[0])/d*k,P[1]+(Q[1]-P[1])/d*k]},a=of(A,B_),c=of(B_,A),X=mix(a[0],c[0],f),Y=mix(a[1],c[1],f);palla(pl,160,X,Y,.30,.21,[.92,.90,.98],.10);pl.fine();const u=Math.exp(-f*5);
    FU.forEach((x,i)=>{const h=(A[0]==PF[i][0]&&A[1]==PF[i][1])?u:0;x.scale.set(1.15+.22*h,1.15+.22*h,1.15-.15*h);x.u.uEmis.value=.5*h});const su=[0,8,16].includes(n%17)?u:(n%8==7?ss(.7,1,f):0);PA[0].rotation.z=mix(-.50,.45,su);PA[1].rotation.z=PI-mix(-.50,.45,su);
    for(let i=0;i<700;i++){const a_=hash(i+n*13)*TAU,v=.3+1.9*hash(i*3+n);sc.put(A[0]+cos(a_)*v*(.3+f),A[1]+sin(a_)*v*(.3+f),.3+1.3*f*hash(i*5)-f*f,(.04+.05*hash(i*7))*(1-f),...[ORO,ROS,FUC,TEA][i%4],1.4,f*9,i)}sc.fine();for(let i=0;i<120;i++){const q_=i/120*4,l=Math.floor(q_),w=(q_-l)*2-1,x=l==0?w*2.1:l==1?2.1:l==2?-w*2.1:-2.1,y=.0+(l==0?3.05:l==1?-w*3:l==2?-3.1:w*3);const on=(i+n)%3==0;lu.put(x,y,.36,.10,...(on?ORO:[.35,.10,.16]),on?2:.1,0,0)}lu.fine();
    for(let k=0;k<5;k++){const h=(b*1.6+k/5)%1,x=(hash(k+Math.floor(b*1.6+k/5)*7)-.5)*2.6;pixel(['.#....###.###','###..#.#.#.#.','.#...#.#.#.#.'.slice(0,13),'.....###.###.'.slice(0,13)],(i,j)=>{if(i<3&&j<3&&j>=0)nu.put(x+i*.10,.2+h*2.0+j*.10,.9+h*.8,.10*sin(h*PI),...ORO,1.3,0,0)})}nu.fine();
    base_(L,o);punto(L,0,[-2.4,2.2,2.6],[2.4,1.0,1.4],2.8);punto(L,1,[2.4,0,2.6],[.5,1.7,1.8],2.5);punto(L,2,[X,Y*.8+.35,1.6],[1.8+u,1.3+u,.9],1.4);punto(L,3,[0,2,-2.2],[2.2,.5,1.3],3);
    giro(cam,mix(-.34,.34,b/2),mix(17,14.6,out(0,.9,b)),mix(-.6,1.4,b/2),[0,.30],mix(.14,-.14,b/2));entra(cam,en,[0,.3,1.8],[0,.4,0]);scossa(cam,t,.045*u);o.fuoco=Math.max(.7,cam.position.length()-.4);o.radiale=.03*u;o.aberr=.004+.005*u;taglio(o,b,en,ORO,ROS);
  }}}

// ---------- la calamita: non un'emozione soltanto, una spinta
function calamita(){
  const {S,L,cam,m,s}=nuova(),ca=m('calamita'),cu=s(3200),li=s(1200),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b);L.uTime.value=t;ca.position.set(sin(t*61)*.02,1.15+.06*p,0);ca.rotation.set(0,.4*sin(b*3),.05*sin(b*5));ca.scale.setScalar(.92);
    for(let k=0;k<90;k++){const c=.15+1.5*hash(k),l=k%2?1:-1,a=hash(k*3)*TAU,r=1.2+2.3*hash(k*5),f=cl((b-c+.55)/.55),F=f*f*f,an=f>=1,tx=l*.79+(hash(k*7)-.5)*.75,ty=-.18-.62*hash(k*9),tz=(hash(k*11)-.5)*.9,x0=cos(a)*r,z0=sin(a)*r*.8;cuore(cu,mix(x0,tx,F),mix(-1.62,ty,F)+.9*sin(f*PI)*.4+(an?.02*sin(t*50+k):0),mix(z0,tz,F),.052+.026*hash(k*13),[ROS,FUC,ROC,CR_][k%4],.05,F*6+k,F*3+k)}cu.fine();
    for(let i=0;i<1200;i++){const k=i%12,q=(i/12|0)/100,l=k%2?1:-1,w=(k>>1)*.42+.25,f=(q+t*.7)%1,y=mix(-1.7,.0,f);li.put(l*(.79+w*sin(f*PI)*1.2),y,(k%3-1)*.35,.045*sin(f*PI),...FUC,1.5,0,0)}li.fine();piano(pa,-1.75,(i,j)=>[.15,.07,.12].map(v=>v*(.7+.5*hash(i*3+j*7))),{f:(x,z,i,j)=>.10*Math.exp(-(x*x+z*z)*.25)*Math.abs(sin(t*20+i+j))});pa.fine();
    base_(L,o);punto(L,0,[-2.6,2,2.6],[2.5,1.1,1.3],2.8);punto(L,1,[2.6,.4,2.6],[.5,1.7,1.8],2.5);punto(L,2,[0,-.8,1.8],[2.4+p,.7,1.1],2);punto(L,3,[0,1,-2.6],[2.2,.5,1.4],3);
    giro(cam,mix(.45,-.45,b/2),mix(17,14.6,out(0,.9,b)),mix(.3,2.0,b/2),[0,.1],mix(-.12,.12,b/2));entra(cam,en,[0,.4,1.6],[0,1.4,0]);scossa(cam,t,.010*p+.012);o.fuoco=Math.max(.7,cam.position.length()-.5);taglio(o,b,en,ROS,TEA);
  }}}
const CR_=[.80,.78,.86];

// ---------- barattolo di farfalle che salta
function farfalle(){
  const {S,L,cam,m,s}=nuova(),va=s(2200),fa=s(4200),co=s(500),pa=s(1500),W=['..##.','.####','#####','.####','..##.','.###.','..#..'];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),en=inn(1.78,2,b);L.uTime.value=t;const sh=(on?.01:.03+.06*ss(.2,q0,b)),vx=sin(t*57)*sh,vy=Math.abs(sin(t*31))*sh*1.6;
    for(let i=0;i<2200;i++){const q=i/2200;let r=1.15,y,a=i*2.39996;if(i<1500){const c=i%46,l=i/46|0;a=c/46*TAU;y=-1.45+l*.083;r=y>.75?mix(1.15,.82,ss(.75,1.1,y)):1.15;const bo=l<2||l>30||c%23==0;va.put(vx+cos(a)*r,y+vy,sin(a)*r,bo?.085:((c+l)%4==0?.030:0),...(bo?[.72,.88,.92]:[.70,.86,.90]),bo?.10:.25,0,a)}else{const k=(i-1500)/700;r=1.12*Math.sqrt(k);va.put(vx+cos(a)*r,-1.52+vy,sin(a)*r,.09,.60,.74,.80,.03,a,0)}}va.fine();
    for(let i=0;i<500;i++){const r=.92*Math.sqrt((i+.5)/500),a=i*2.4,Y=on?1.28+6*f-5*f*f:1.28+.5*sh*sin(t*60),ro=on?f*7:0,x=cos(a)*r,z=sin(a)*r;co.put(vx+x*cos(ro)+(on?1.2*f:0),Y+vy+x*sin(ro),z,.13,...(Math.floor(a*3)%2?ORO:[.78,.50,.14]),0,a,0)}co.fine();
    for(let k=0;k<46;k++){const h=j=>hash(k*5.3+j),T_=t*(1.6+h(1))+k*9,R=.75*Math.sqrt(h(2)),x0=cos(T_)*R,y0=-.35+.75*sin(T_*1.3+k),z0=sin(T_*.9)*R;let X=x0+vx,Y=y0,Z=z0;if(on){const d=Math.max(0,f-h(3)*.5),F=1-Math.exp(-d*1.8),a=h(4)*TAU,v=1+2.8*h(5);X=mix(x0,cos(a)*v+.4*sin(t*3+k),F);Y=mix(y0,.6+3.2*(h(6)-.25)+.3*sin(t*5+k),F)+1.6*sin(F*PI);Z=mix(z0,sin(a)*v*.8+.6,F)}
      const fl=.95*sin(t*26+k*2),di=T_*.6,sz=.045+.018*h(7),c=[FUC,ROS,ORO,TEA,[.72,.40,1]][k%5];for(const l of [-1,1])for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(W[j][4-i]=='#'||(W[j][i]=='#')){if(W[j][4-i]!='#')continue;const w=(i+.6)*sz*l,x=w*cos(fl),y=Math.abs(w)*sin(fl),z=(j-3)*sz;const e=(i>=3||j==0);fa.put(X+x*cos(di)+z*sin(di),Y+y+z*.35,Z-x*sin(di)+z*cos(di),sz*1.05,...(e?[.07,.04,.08]:c),e?0:.30,0,di)}}fa.fine();piano(pa,-1.75,(i,j)=>j%4?[.24,.11,.08]:[.15,.06,.05]);pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[2.4,1.2,1.4],2.8);punto(L,1,[2.5,.6,2.6],[.6,1.7,1.8],2.6);punto(L,2,[0,.0,0],[1.8+p,1.0,1.2],1.5);punto(L,3,[0,1,-2.6],[2.2,.5,1.4],3);
    giro(cam,mix(-.45,.45,b/2),mix(16.5,14.2,out(0,.9,b))+1.0*ss(1,1.8,b),mix(.4,1.6,b/2),[0,.1],mix(.12,-.12,b/2));entra(cam,en,[0,.5,1.6],[0,.3,0]);scossa(cam,t,.010*p+.10*u);o.fuoco=Math.max(.7,cam.position.length()-.9);o.radiale=.07*u;o.lampo=.3*dopo(b,q0,14);taglio(o,b,en,TEA,FUC);if(b>.5&&en==0)o.lampoC=[1,.8,.6];
  }}}

// ---------- occhiali rosa: le bandiere rosse diventano cuori
function occhiali(){
  const {S,L,cam,m,s}=nuova(),oc=m('occhiali'),le=s(900),ba=s(4300),pa=s(1500),sc=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),en=inn(1.78,2,b);L.uTime.value=t;const Y=on?.55+.10*Math.exp(-f*6)*sin(f*40):mix(6.5,.55,inn(.5,q0,b,2)),Z=3.2;oc.position.set(0,Y,Z);oc.rotation.set(0,0,.03*sin(b*6));oc.scale.setScalar(.72);
    for(let l of [-1,1])for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const x=i/9*.85,y=j/9*.85,ax=Math.abs(x/.98),q=ax*ax+Math.pow((y+.10)/.98*1.15-.78*Math.sqrt(ax+1e-6),2)-.62;if(q<-.06&&(i+j)%2==0)le.put((l*1.08+x)*.72,Y+y*.72,Z,.030,...FUC,.9,0,0)}le.fine();
    const mo=on?out(0,.5,f):0;let n=0;for(let k=0;k<15;k++){const r=k/5|0,c=k%5,X=(c-2)*1.5-.45+(r%2?.75:0),z=1.2-r*1.5,H=1.45+r*1.35+.15*hash(k),ky=-1.7+H;for(let j=0;j<20;j++)ba.put(X,-1.7+j/20*(H+.1),z,.075,.78,.70,.60,0);for(let j=0;j<9;j++)for(let i=0;i<13;i++){const w=.12*sin(i*.6-t*9+k)*(i/13),fx=X+.06+i*.072,fy=ky-j*.075+.06*sin(i*.5-t*8+k)*(i/13);const cx=j<6&&i>=0&&i<13,hx=(i-6)/6.2,hy=(4-j)/4.4,q=hx*hx+Math.pow(hy*1.1-.62*Math.sqrt(Math.abs(hx)+1e-6)+.05,2)<.72;ba.put(mix(fx,X+(i-6)*.078*(1+.14*p),mo),mix(fy,ky-.25+(4-j)*.085*(1+.14*p),mo),z+mix(w,.02*sin(t*4+k),mo),.078*(q?1:1-mo),...(on?[mix(.85,1,mo),mix(.03,.32,mo),mix(.05,.58,mo)]:[.85,.03,.05]),mix(.06,.35,mo),0,0)}}ba.fine();
    schegge(sc,700,f,[0,.5,2.6],[FUC,ROC,ORO],{v:6,g:2,vita:1,sz:.08,em:1});sc.fine();piano(pa,-1.75,(i,j)=>{const h=.7+.5*hash(i*3+j*7);return (on?[.26,.10,.17]:[.12,.11,.14]).map(v=>v*h)});pa.fine();
    base_(L,o);const r=mo;punto(L,0,[-2.6,2,2.4],[2.3,mix(.8,1.1,r),mix(.7,1.7,r)],2.8);punto(L,1,[2.6,1,2.4],[mix(.7,2.0,r),mix(1.0,.7,r),1.5],2.6);punto(L,2,[0,.4,4.6],[1.6,1.2,1.4],1.8);punto(L,3,[0,2,-4],[2.4,.4,mix(.4,1.5,r)],3.4);if(on){o.sfondo=[.050,.012,.034];L.uFog.value.set(.050,.014,.036)}
    giro(cam,mix(.22,-.18,b/2),mix(15,16.6,ss(.6,1.8,b)),mix(.3,1.3,b/2),[0,.1],mix(-.10,.08,b/2));entra(cam,en,[.6,.6,4.2],[.3,.3,0]);scossa(cam,t,.010*p+.12*u);o.fuoco=mix(cam.position.length()-.5,cam.position.length()-2.4,ss(.6,q0,b));o.radiale=.08*u;o.aberr=.004+.010*u;o.lampo=.4*dopo(b,q0,10);taglio(o,b,en,ROS,[.02,.0,.02]);if(b>.5&&en==0)o.lampoC=FUC;
  }}}

// ---------- il pianoforte che cade sulla rosa
function pianoforte(){
  const {S,L,cam,m,s}=nuova(),pi=m('piano'),ro=m('rosa'),pa=s(1900),ta=s(900),sc=s(1600),fa=s(900),pe=s(300);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,3),en=inn(2.8,3,b);L.uTime.value=t;const k=inn(1.45,q0,b,2),Y=on?-.42+.35*Math.abs(sin(f*9))*Math.exp(-f*5):mix(mix(7,2.75,out(.45,.95,b)),-.30,k);pi.position.set(0,Y,-.1);pi.rotation.set(on?.05:-.25*(1-k)+.06*sin(b*8)*(1-k),on?.14:mix(-.9,.1,k),on?-.13:.28*sin(b*5)*(1-k));pi.visible=b>.45;pi.scale.setScalar(1.02);
    ro.visible=!on;ro.position.set(0,-.30,.2);ro.rotation.set(.05*sin(b*7),b*.8,.10*sin(b*5)+.10*sin(t*40)*ss(1.4,q0,b));ro.scale.setScalar(1.35);
    const om=ss(.5,q0,b);piano(pa,-1.75,(i,j,x,z)=>{const r=Math.hypot(x,z),ce=on&&r<3.6&&Math.abs(sin(Math.atan2(z,x)*3.5+sin(r*4)*.9))<.13,sh=Math.abs(x)<1.9*om&&Math.abs(z)<1.1*om;return ce?[.03,.01,.03]:(r<1.9?[.52,.34,.38]:[.17,.10,.15]).map(v=>v*(.75+.35*hash(i*3+j*17))*(sh&&!on?.25:1))},{f:(x,z,i,j)=>{const r=Math.hypot(x,z);return on?-.35*Math.exp(-r*r*.35)+.22*hash(i*7+j)*Math.exp(-r*.35)+.3*u*sin(r*4-f*24)*Math.exp(-r*.4):0}});pa.fine();
    for(let i=0;i<70;i++){const h=j=>hash(i*3.7+j),a=h(1)*TAU,v=1.5+3.5*h(2),x=(h(6)-.5)*2.8+cos(a)*v*f,y=-.3+(4+5*h(3))*f-5*f*f,z=.9+sin(a)*v*f*.8,r=f*(6*h(4)-3),ne=i%3==0;for(let q=0;q<6;q++)ta.put(x+(q-2.5)*.10*sin(r+a),Math.max(-1.6,y+(q-2.5)*.10*cos(r+a)),z,on?(ne?.10:.13):0,...(ne?[.05,.04,.06]:BIA),0,r,a)}ta.fine();schegge(sc,1600,f,[0,-1.2,.2],[[.30,.20,.22],ROS,ORO,[.12,.08,.10]],{v:8,g:4,vita:.9,sz:.10,em:.2});sc.fine();
    for(let i=0;i<300;i++){const h=j=>hash(i*2.3+j),a=h(1)*TAU,d=on?f:0,F=1-Math.exp(-d*2);pe.put(cos(a)*3*h(2)*F+.3*sin(t*2+i),-.6+3*h(3)*F-.9*d*d*h(4)*.4+.1*sin(t*3+i),1+sin(a)*2*h(5)*F,on?.07:0,...ROS,.25,t*2+i,i)}pe.fine();
    for(let i=0;i<900;i++){const q=hash(i),a=hash(i*3)*TAU,r=(.35+1.6*q)*Math.sqrt(hash(i*5));fa.put(cos(a)*r+.1*sin(t+i),4.5-6.1*q,sin(a)*r,.022,1,.85,.75,on?.15:.45,i,i)}fa.fine();
    base_(L,o,on?.9:.55);punto(L,0,[0,2.6,1.6],on?[2.2,.5,.6]:[3.2,2.4,2.0],2.6);punto(L,1,[-2.4,mix(2.6,.6,k),2.8],[2.6,1.7,1.6],2.8);punto(L,2,[2.6,.4,2.6],[.5,1.4,1.6],2.5);punto(L,3,[0,1,-2.6],[2.0,.4,1.0],3);
    giro(cam,mix(-.38,.38,b/3),mix(11.5,17,ss(.3,1.1,b))-2.0*ss(1.9,3,b),mix(-.2,2.0,ss(1,2.6,b)),[0,mix(-.35,.55,ss(.3,1.1,b))-.5*ss(1.7,2,b)],mix(.10,-.10,b/3));entra(cam,en,[0,-.2,1.8],[0,-.3,0]);scossa(cam,t,.008*p+.03*om*(on?0:1)+.26*u);o.fuoco=Math.max(.7,cam.position.length()-.6);o.radiale=.06*u;o.aberr=.004+.012*u;o.lampo=.35*dopo(b,q0,10);taglio(o,b,en,[.02,0,.02],FUC);if(b>.5&&en==0)o.lampoC=[1,.5,.5];
  }}}

// ---------- il disco che salta sempre sullo stesso punto
function vinile(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),gi=m('giradischi',G),di=m('disco',G),br=m('braccio',G),on_=s(1200,G),no=s(900),pa=s(700);br.position.set(1.45,.30,-.95);di.position.set(-.35,.20,0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),q=b*4,f=q%1,sa=f<.12?1-f/.12:0;L.uTime.value=t;G.rotation.set(.62,mix(-.35,.35,b/2),.03*sin(b*5));G.position.set(0,.0+.05*p,0);G.scale.setScalar(1.18);di.rotation.y=-(f*2.2+(f<.12?-2.2*(1-f/.12)*.0:0));di.position.y=.20+.03*p;br.rotation.set(-.10*Math.exp(-f*9)+.02*sin(t*40),-1.02+.05*f-.05,0);
    for(let k=0;k<4;k++){const h=((q+k)%4)/4;for(let i=0;i<220;i++){const a=i/220*TAU,r=1.45+1.6*h;on_.put(-.35+cos(a)*r,.3+1.1*h+.06*sin(a*12+t*20)*(1-h),sin(a)*r,.05*(1-h),...(k%2?FUC:TEA),1.3*(1-h),a,0)}}on_.fine();
    for(let k=0;k<9;k++){const h=(b*.9+k/9)%1,x=-.3+1.7*sin(k*2.4+h*3),y=.3+2.6*h,z=.4+cos(k*2)*.8,d=.07*sin(h*PI),c=[FUC,ORO,TEA][k%3];pixel(['...###','...#.#','...#.#','.###.#','####.#'.slice(0,4)+'..','.##...'],(i,j)=>no.put(x+i*d,y+j*d,z,d,...c,.9,0,1))}no.fine();for(let i=0;i<700;i++){const r=6*Math.sqrt((i+.5)/700),a=i*2.4;pa.put(cos(a)*r,-2.3-.1*hash(i),sin(a)*r,.42,...(Math.floor(r*1.3)%2?[.17,.06,.10]:[.10,.04,.09]),0,a,0,.9)}pa.fine();
    base_(L,o);punto(L,0,[-2.5,2.2,2.6],[2.5,1.2,1.5],2.8);punto(L,1,[2.5,1.2,2.6],[.6,1.8,1.9],2.6);punto(L,2,[-.3,1.6,1.4],[2.0+p,1.3,1.3],1.9);punto(L,3,[0,1,-2.6],[2.2,.5,1.4],3);
    giro(cam,mix(.30,-.30,b/2),mix(16,13.6,out(0,.9,b)),mix(2.0,.9,b/2),[0,.15],mix(-.14,.14,b/2));entra(cam,en,[-.3,1.6,1.0],[-.3,.1,0]);scossa(cam,t,.008*p+.05*sa);o.fuoco=Math.max(.7,cam.position.length()-.5);o.aberr=.004+.010*sa;taglio(o,b,en,FUC,[.01,.02,.05]);
  }}}

// ---------- il faro nella tempesta
function faro(){
  const {S,L,cam,m,s}=nuova(),fa=m('faro'),ma=s(2600),ra=s(1600),pi=s(1300),sp=s(600);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),on=ss(.5,.62,b),u=dopo(b,.5,4),A=t*2.1+.6;L.uTime.value=t;fa.position.set(0,.0,0);fa.scale.setScalar(.95);fa.u.uEmis.value=0;
    const on_=(x,z)=>.24*sin(x*1.3+t*2.6)+.20*sin(z*1.7-t*2.1+x*.5)+.10*sin(x*3+z*2+t*4);for(let j=0;j<46;j++)for(let i=0;i<56;i++){const x=(i-27.5)*.27,z=5-j*.27,y=on_(x,z),k=cl((y+.4)*1.2);ma.put(x,-1.95+y,z,.27,...(y>.34?[.62,.66,.78]:[.05+.05*k,.07+.11*k,.16+.20*k]),y>.34?.10:0,0,1,1.4)}ma.fine();
    for(let l=0;l<2;l++)for(let i=0;i<800;i++){const d=.4+7*hash(i*3+l),w=(hash(i*5+l)-.5)*.34*d*.55,v=(hash(i*7+l)-.5)*.30*d*.5,a=A+l*PI;ra.put(cos(a)*d-sin(a)*w,1.66+v,sin(a)*d+cos(a)*w,.055*on,1,.80,.50,.75*(1-d/8),i,i)}ra.fine();
    for(let i=0;i<1300;i++){const f=(hash(i)+t*1.5)%1,x=(hash(i*3)-.5)*11;pi.put(x-1.6*f,5-7*f,-3+7*hash(i*5),.032,.55,.66,.85,.18,0,0,2.4)}pi.fine();for(let i=0;i<600;i++){const f=(t*.7+hash(i))%1,a=hash(i*3)*PI;sp.put(cos(a)*(1.1+.9*f),-1.7+1.9*f*hash(i*5)-1.4*f*f,sin(a)*(1.0+.9*f),.07*(1-f),.8,.86,.95,.2,i,i)}sp.fine();
    base_(L,o,.7);punto(L,0,[0,1.7,1.0],[3.2*on+u,2.2*on+u,1.1*on],2.2);punto(L,1,[cos(A)*2.6,1.0,Math.abs(sin(A))*2.6],[2.4*on,1.6*on,.8*on],2.4);punto(L,2,[-2.6,.6,2.6],[1.7,.6,1.0],2.6);punto(L,3,[2.6,1.4,1.6],[.5,1.1,1.9],2.8);o.sfondo=[.010,.009,.024];L.uFog.value.set(.014,.012,.030);
    giro(cam,mix(-.42,.34,b/2),mix(17.5,14.6,out(0,1.1,b)),mix(.0,1.6,b/2),[0,.15],mix(.10,-.08,b/2)+.02*sin(t*2));scossa(cam,t,.008*p+.05*u);o.fuoco=cam.position.length()-.7;o.radiale=.05*u;o.lampo=.3*dopo(b,.5,9);taglio(o,b,0,[.6,.7,1],[0,0,0]);if(b>.4)o.lampoC=[1,.85,.5];o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,scanner()],[6,8,flipper()],[8,10,calamita()],[10,12,farfalle()],[12,14,occhiali()],[14,17,pianoforte()],[17,19,vinile()],[19,21,faro()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
