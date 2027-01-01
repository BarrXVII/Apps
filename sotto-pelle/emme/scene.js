// Il video sulla pasticca della festa: la citta' consuma tutta la corrente, poi il blackout. 176 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=176,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const LIM=[.66,1,.14],VIO=[.50,.20,1],ARA=[1,.46,.10],ORO=[1,.74,.18],FUC=[1,.24,.62],TUR=[.12,.85,.85],BIA=[.97,.97,1],GRI=[.34,.35,.42],COL=[LIM,VIO,ARA,FUC,TUR];
const base_=(L,o,k=1)=>{luce(L,[1.1*k,1.05*k,1.08*k],[1.1*k,.5*k,2.0*k],[.17,.13,.23],[.09,.08,.10],[.016,.008,.034],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.012,.006,.028]};
const CUO=['.##.##.','#######','#######','.#####.','..###..','...#...'];

function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),st=m('stelline',te),ma=m('maglia',col),mu=s(1500),lu=s(900),fe=s(900),po=s(140),on=s(600);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34;mu.put(X,Y,-4.8,.355,...((x*7+y*13)%5==0?[.14,.07,.26]:[.07,.045,.15]),0,0,1,.9)}mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,lu_=1,gri=0;
    if(!fin){ // pupille che si aprono, luci della festa che salgono, tutto troppo bello
      const su=ss(1.2,1.5,b);lu_=.35+.25*ss(.3,.5,b)+.75*su+.25*p*su;e=faccia_(['felice',.35+.65*su],['sveglio',su*.6]);e.hair=0;e.pup=mix(.040,.082,ss(1.2,2.0,b));e.eye=1+.18*su;e.jaw=.05+su*(.12+.16*p)+.05*sin(t*27)*su;e.gx=.35*sin(b*2.2)*(1-.5*su);e.gy=.1;
      rx=-.05-.05*p*su;ry=-.30+.40*ss(.3,3.2,b);rz=.13*sin(b*PI)*mix(.3,1,su);en=inn(3.1,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(.5,mix(.35,-.20,ss(.5,3.2,b)),vic),mix(.1,.06,vic),mix(2.9,mix(8.7,7.2,ss(.5,3.1,b))-.9*back(1.25,1.4,b)*(1-ss(1.8,2.5,b)),vic));mira=V(0,mix(.1,.06,vic),.3);o.fuoco=mix(pos.z-.8,.5,en);o.radiale=.22*(1-out(0,.4,b))+.40*en+.04*p*su;o.aberr=.004+.012*p*su;o.lampo=.4*dopo(b,1.25,10);o.lampoC=[.8,1,.5];o.su=250*(1-en);
    }else{ // luci spente, stelline grigie, sguardo nel vuoto
      const k=ss(1.9,2.0,b);gri=ss(0,.1,b)*.75+.25*k;lu_=mix(.30,.13,k);if(b>1.5&&b<1.95)lu_*=sin(t*50)>0?1:.35;e=faccia_(['sonno',.85],['paura',.18],['sforzo',.15*k]);e.hair=0;e.pup=.05;e.eye=1;e.jaw=.05;e.gx=mix(.2*sin(b*2),-.1,k);e.gy=-.25;e.open=mix(.60,.46,k)*(Math.abs(b-2.9)<.06?.1:1);rx=mix(.05,.16,ss(.5,3,b));ry=mix(.14,-.10,b/4);rz=mix(.04,.12,ss(1,3,b));const z=mix(3.0,8.1,out(0,.8,b,4))-1.2*ss(1,4,b);pos=V(mix(-.5,.3,b/4),.02,z);mira=V(0,.02,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.50,.30,.72);u.uPelle.value.set(.66,.34,.30);for(const x of [te.m[0],ma,st]){x.u.uTinta.value.set(.42,.44,.52);x.u.uTintaK.value=gri*(x===st?.95:.55)}st.u.uEmis.value=(1-gri)*(.15+.3*p*lu_);col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.016*p*(1-gri));
    // ruota panoramica di luci dietro la testa
    for(let k=0;k<12;k++)for(let i=0;i<60;i++){const a=k/12*TAU+t*.35*(1-gri),r=.5+i/60*2.2,a2=(k+i/60)/12*TAU+t*.35*(1-gri);const c=COL[k%5],f=(.25+1.5*Math.pow(.5+.5*sin(r*4-t*9+k),2))*lu_*(1-gri);lu.put(cos(i<30?a:a2)*(i<30?r*1.6:2.75),.5+sin(i<30?a:a2)*(i<30?r*1.6:2.75),-3.9,.085,...c.map(v=>mix(v,.20,gri)),f,0,0)}lu.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*(fin?.03:.14))%1;fe.put((hash(i*5)-.5)*5.5+.2*sin(t+i),3-6*f,-3.4+3.0*hash(i*7),.030+.035*hash(i*9),...COL[i%5].map(v=>mix(v,.30,gri)),.25*lu_*(1-gri),t*2+i,i)}fe.fine();pulviscolo(po,140,t,[.8,.8,1]);po.fine();
    for(let k=0;k<3&&!fin;k++){const f=((b*4+k)%3)/3;for(let i=0;i<120;i++){const a=i/120*TAU,r=1+2.6*f;on.put(cos(a)*r,.1+sin(a)*r,-1.8,.05*(1-f)*ss(1.25,1.4,b),...COL[(k+Math.floor(b*4))%5],1.6*(1-f),0,0)}}on.fine();
    const q=Math.floor(b*4),c=COL[q%5],d=COL[(q+2)%5],l=lu_*(1-gri*.8);punto(L,0,[-2.0,1.6,-1.5],c.map(v=>.3+2.6*v*l),2.3);punto(L,1,[2.0,1.0,-1.5],d.map(v=>.3+2.6*v*l),2.2);punto(L,2,[-.8,.9+.3*sin(b),1.9],fin?[.75,.80,1.0]:[2.0*lu_,1.6*lu_,1.6*lu_],1.4);punto(L,3,[2.1,-.5,2],[.9*l,.4*l,1.4*l],1.8);const K=fin?mix(.85,.66,ss(1.9,2,b)):mix(.7,1.1,lu_);luce(L,[1.1*K,1.02*K,1.0*K],[1.2*l,.5*l,2.0*l],[.16,.14,.20],[.09,.08,.10],[.014,.009,.026],.03,8);L.uKey.value.set(-.5,.65,.7).normalize();o.sfondo=fin?[.006,.006,.010]:[.010,.006,.022];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(.262,.08,.92),en);mira.lerp(V(.27,.06,.5),ss(3.05,3.4,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:.06)*sin(b*2.1));scossa(cam,t,fin?.002:.010*p*lu_);
  }}}

// ---------- il distributore si svuota in un colpo
function palline(){
  const {S,L,cam,m,s}=nuova(),di=m('distributore'),ve=s(700),bo=s(2600),vo=s(2600),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b),vu=ss(.45,1.65,b);L.uTime.value=t;const sh=b>.4?.025:0;di.position.set(sin(t*60)*sh,-.15,0);di.rotation.set(0,.25*sin(b*2),.03*sin(t*43)*(b>.4?1:0));di.scale.setScalar(1.02);
    for(let i=0;i<700;i++){const v=1-2*(i+.5)/700,a=i*2.4,q=Math.sqrt(1-v*v);if(v<-.75||v>.85)continue;ve.put(cos(a)*q*.98,.62+v*.98,sin(a)*q*.98,.032,.8,.9,1,.3,0,a)}ve.fine();
    for(let k=0;k<95;k++){const h=j=>hash(k*3.3+j),y=-.72+1.45*(k/95),r=Math.sqrt(Math.max(0,.72-y*y))*Math.sqrt(h(1)),a=h(2)*TAU+(b>.4?t*3*h(3):0),c=COL[k%5];if(k/95>1-vu)continue;const X=cos(a)*r,Y=.62+y+(b>.4?.05*sin(t*30+k):0),Z=sin(a)*r;for(let i=0;i<26;i++){const v=1-2*(i+.5)/26,w=i*2.4,q=Math.sqrt(1-v*v);bo.put(X+cos(w)*q*.125,Y+v*.125,Z+sin(w)*q*.125,.085,...c,.22,w,i)}}bo.fine();
    for(let k=0;k<95;k++){const h=j=>hash(k*5.7+j),t0=.45+1.2*(k/95),f=(b-t0)*BAR;if(f<0)continue;const a=(h(1)-.5)*2.6,v=1.5+3.4*h(2);let Y=-1.25+(2.8+3*h(3))*f-5.5*f*f;const X=sin(a)*v*f*1.1,Z=.9+cos(a)*v*f*.7;if(Y<-1.6)Y=-1.6+.25*Math.abs(sin(f*9+k))*Math.exp(-f*2);const c=COL[k%5];for(let i=0;i<26;i++){const q_=1-2*(i+.5)/26,w=i*2.4,q=Math.sqrt(1-q_*q_);vo.put(X+cos(w)*q*.125,Y+q_*.125,Z+sin(w)*q*.125,.085,...c,.35,w,i)}}vo.fine();
    piano(pa,-1.82,(i,j)=>(i+j)%2?[.15,.09,.28]:[.08,.05,.17]);pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[1.4,2.2,.6],2.8);punto(L,1,[2.5,.8,2.6],[1.4,.7,3.0],2.6);punto(L,2,[0,-.8,2.4],[2.2+p,1.2,1.2],2);punto(L,3,[0,1,-2.6],[2.2,.7,2.0],3);
    giro(cam,mix(.45,-.45,b/2),mix(17,14.6,out(0,.9,b)),mix(.2,1.9,b/2),[0,.05],mix(-.12,.12,b/2));entra(cam,en,[0,.6,1.9],[0,.6,0]);scossa(cam,t,.010*p+.03*(b>.45?1:0));o.fuoco=Math.max(.7,cam.position.length()-.9);taglio(o,b,en,LIM,ARA);
  }}}

// ---------- due orsi che si abbracciano
function orsi(){
  const {S,L,cam,m,s}=nuova(),A=m('orso_a'),B_=m('orso_b'),cu=s(1300),pa=s(1500),ra=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,k=inn(.1,q0,b,2),on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,5),en=inn(1.78,2,b);L.uTime.value=t;const d=on?.56+.10*Math.exp(-f*7)*cos(f*30):mix(2.9,.56,k),sq=.10*u,pas=on?0:Math.abs(sin(b*PI*4))*.25,dn=on?.10*sin(b*PI*2):0;A.position.set(-d,-.25+pas,0);B_.position.set(d,-.25+pas,0);A.rotation.set(0,PI/2-.55*(on?1:.5),dn-.06*(on?1:0));B_.rotation.set(0,-PI/2+.55*(on?1:.5),dn+.06*(on?1:0));A.rotation.order=B_.rotation.order='ZYX';A.scale.set(1+sq,1-sq,1+sq);B_.scale.copy(A.scale);
    for(let c=0;c<30;c++){const g_=(hash(c)+t*.45)%1,X=(hash(c*3)-.5)*3.4,sz=(.045+.05*hash(c*5))*sin(g_*PI)*ss(q0,q0+.15,b);for(let j=0;j<6;j++)for(let i=0;i<7;i++)if(CUO[j][i]=='#')cu.put(X+.2*sin(t*2+c)+(i-3)*sz,.2+2.8*g_+(2.5-j)*sz,.4+(hash(c*7)-.5)*1.5,sz*1.03,...[FUC,ARA,LIM][c%3],.55,0,0)}cu.fine();
    for(let i=0;i<900;i++){const k_=i%18,q=(i/18|0)/50,a=k_/18*TAU+t*.5;ra.put(cos(a)*(1.9+q*4.5),.1+sin(a)*(1.9+q*4.5),-2.6,.17*(1-q*.6)*(on?1:0)*ss(0,.15,f),...(k_%2?ORO:FUC),.55*(1-q),0,1)}ra.fine();piano(pa,-1.75,(i,j)=>[.20,.10,.34].map(v=>v*(.7+.5*hash(i*3+j*7))));pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[2.6,1.5,.6],2.8);punto(L,1,[2.5,.8,2.6],[1.4,.8,2.8],2.6);punto(L,2,[0,.4,2.4],[1.6+u,1.2+u,1.1],2);punto(L,3,[0,1,-2.2],[2.4,.7,1.8],3);
    giro(cam,mix(-.38,.38,b/2),mix(16.5,13.6,out(0,1,b)),mix(1.5,.2,b/2),[0,.0],mix(.12,-.12,b/2));entra(cam,en,[0,.2,1.6],[0,.1,0]);scossa(cam,t,.008*p+.06*u);o.fuoco=Math.max(.7,cam.position.length()-.6);taglio(o,b,en,ARA,FUC);
  }}}

// ---------- tostapane: ti surriscaldi
function tostapane(){
  const {S,L,cam,m,s}=nuova(),to=m('tostapane'),T=[m('toast'),m('toast')],fi=s(1600),fu=s(900),br=s(600),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,5),en=inn(1.78,2,b),ca=ss(0,q0,b);L.uTime.value=t;to.position.set(sin(t*70)*.02*ca*(on?.3:1),-.72-.06*u,0);to.rotation.set(0,.5*sin(b*2)-.1,0);to.scale.set(1+.05*u,1-.08*u,1+.05*u);to.u.uTinta.value.set(1,.16,.03);to.u.uTintaK.value=.45*ca*(on?.6:1);const a=to.rotation.y;
    T.forEach((x,i)=>{const z=i?.27:-.27,y=on?mix(-.35,.80+.22*i,Math.sin(Math.min(1,f*2.1)*PI/2))+.10*sin(t*3+i*2):-.35+.03*sin(t*40+i);x.position.set(z*sin(a)+(on?(i?.62:-.62)*Math.min(1,f*2):0),y,z*cos(a)+(on?.75*Math.min(1,f*2):0));x.rotation.set(on?.3*sin(f*3):0,a+(on?f*(i?1.3:-1.2):0),on?(i?-.25:.25)*Math.min(1,f*2):0);x.u.uTinta.value.set(.05,.03,.02);x.u.uTintaK.value=.35*ss(.3,q0+.3,b)});
    for(let i=0;i<1600;i++){const g_=(hash(i)+t*1.9)%1,sl=i%2,toa=on&&i%8<2,z=sl?.27:-.27;let X,Y,Z;if(toa){const k=i%2,x=T[k].position;X=x.x+(hash(i*3)-.5)*1.2;Y=x.y-.1+.6*hash(i*5)+g_*1.1;Z=x.z-.15+(hash(i*7)-.5)*.1}else{const q=(hash(i*3)-.5)*1.9;X=q*cos(a)+z*sin(a);Y=-.25+g_*(.5+.9*ca*(on?.35:1));Z=-q*sin(a)+z*cos(a)}fi.put(X+.1*sin(t*9+i),Y,Z,(toa?.085:.12)*(1-g_)*ca*(toa?ss(.05,.3,f):1),1,mix(.80,.15,g_),mix(.25,.02,g_),1.7*(1-g_*.5),t*4+i,i)}fi.fine();
    for(let i=0;i<900;i++){const g_=(hash(i)+t*.5)%1;fu.put((hash(i*3)-.5)*(1+2.2*g_)+.2*sin(t+i),.6+3.4*g_,(hash(i*5)-.5)*(1+1.5*g_)-.5,(.05+.20*g_)*sin(g_*PI)*ca,.20,.17,.24,0,t+i,i,.8)}fu.fine();for(let i=0;i<600;i++){const g_=(hash(i)+t*.8)%1;br.put((hash(i*3)-.5)*4*(.4+g_),-.3+4*g_,(hash(i*5)-.5)*2,.035*(1-g_)*ca,...ARA,3*(1-g_),i,i)}br.fine();piano(pa,-1.72,(i,j)=>(i+j)%2?[.36,.30,.34]:[.10,.08,.18]);pa.fine();
    base_(L,o);punto(L,0,[0,.5,1.2],[4*ca+u,1.7*ca,.4*ca],2.3);punto(L,1,[-2.5,1.8,2.6],[1.3,1.7,1.4],2.8);punto(L,2,[2.5,.2,2.6],[1.5,.8,2.8],2.5);punto(L,3,[0,1,-2.6],[2.6*ca,.7,.8],3);
    giro(cam,mix(.42,-.42,b/2),mix(16.5,14.6,out(0,.9,b)),mix(2.4,.8,b/2),[0,.15],mix(-.12,.12,b/2));entra(cam,en,[0,1.0,1.6],[0,.9,0]);scossa(cam,t,.008*p+.02*ca+.08*u);o.fuoco=Math.max(.7,cam.position.length()-.6);o.radiale=.05*u;taglio(o,b,en,ORO,[.3,.7,1]);
  }}}

// ---------- la saliera che affoga
function saliera(){
  const {S,L,cam,m,s}=nuova(),sa=m('saliera'),ac=s(2600),go=s(900),sl=s(1200),bo=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),lv=mix(-1.9,.85,ss(.0,1.3,b)),on_=(x,z)=>.14*sin(x*1.8+t*3.4)+.10*sin(z*2.4-t*2.7+x)+.05*sin(x*5+t*6);L.uTime.value=t;const gal=ss(.25,.8,b),giu=ss(1.0,1.85,b);sa.position.set(.10*sin(t*2),mix(-.45,lv+.1,gal*.75)-1.3*giu+.08*sin(t*3)*gal,0);sa.rotation.set(.15*sin(t*1.7)*gal,b*.5,gal*(.25+.25*sin(t*2.1))+.5*giu);sa.scale.setScalar(1.12);
    for(let i=0;i<2600;i++){const nx=52,x=(i%nx-25.5)*.19,z=2.6-(i/nx|0)*.19*.58*1.7,y=on_(x,z);ac.put(x,lv+y,z,z>.9?0:.19,...(y>.14?[.70,.92,1]:[.10,.42,.78]),y>.14?.35:.12,0,1,z>.9?1:1.2)}ac.fine();
    for(let i=0;i<1200;i++){const f=(hash(i)+t*.35)%1,a=hash(i*3)*TAU,r=.2+1.9*f*hash(i*5);sl.put(sa.position.x+cos(a)*r,sa.position.y+.4-1.3*f+.2*sin(t*2+i),sin(a)*r*.7,.055*(1-f)*gal,.95,.97,1,.5*(1-f),t+i,i)}sl.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*1.3)%1;go.put((hash(i*3)-.5)*5,4.5-(4.5-lv)*f,(hash(i*5)-.5)*3-.5,.045,...TUR,.7,0,0,3)}go.fine();for(let i=0;i<700;i++){const f=(hash(i)+t*.7)%1;if(i%3){bo.put(0,0,0,0,0,0,0);continue}bo.put((hash(i*3)-.5)*4+.1*sin(t*5+i),-2.6+(lv+2.5)*f,(hash(i*5)-.5)*2+.6,.03+.05*hash(i*7),.6,.9,1,.5,0,0)}bo.fine();
    base_(L,o);punto(L,0,[-2.5,2.4,2.6],[.6,1.9,2.6],2.9);punto(L,1,[2.5,1.2,2.6],[1.5,.7,2.9],2.6);punto(L,2,[0,.0,2.2],[1.3+p*.4,1.3,1.5],2);punto(L,3,[0,-1.2,-1],[.2,1.3,2.4],3);
    giro(cam,mix(-.40,.40,b/2),mix(16.5,14,out(0,1,b)),mix(1.6,.3,b/2),[0,-.05],mix(.12,-.12,b/2)+.05*sin(t*1.6));entra(cam,en,[0,-.7,1.7],[0,-.8,0]);scossa(cam,t,.008*p);o.fuoco=Math.max(.7,cam.position.length()-.8);taglio(o,b,en,TUR,VIO);
  }}}

// ---------- matrioske: dentro non sai cosa c'e'
function matrioske(){
  const {S,L,cam,m,s}=nuova(),N=3,G=[...Array(N)].map(()=>m('matr_giu')),U=[...Array(N)].map(()=>m('matr_su')),pu=s(900),ra=s(900),pa=s(1500),PD=['.####.','##..##','....##','...##.','..##..','......','..##..'];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),T=[.25,.55,.85],q1=.95;L.uTime.value=t;for(let i=0;i<N;i++){const k=1.18*Math.pow(.74,i),a=out(T[i],T[i]+.45,b,3),x=(i%2?1:-1)*1.35*a*(1+.15*i),su=i==0?0:0;const att=i==0||b>=T[i-1]-.02;G[i].visible=U[i].visible=att;const sh=b<T[i]&&b>T[i]-.2?.03*sin(t*70):0,y0=-.30+(1.18-k)*-1.10;G[i].position.set(x*.0+sh+(a>0?(i%2?1:-1)*1.15*out(T[i]+.15,T[i]+.6,b):0),y0-.7*out(T[i]+.15,T[i]+.6,b)*(i<2?1:1)*.35,-i*.0-(a>0?.9*out(T[i]+.15,T[i]+.6,b):0));U[i].position.set(x+sh,y0+1.9*sin(Math.min(1,a)*PI/2*1.0)-.5*ss(T[i]+.4,T[i]+1,b),-.5*a);U[i].rotation.set(0,a*2.5,(i%2?-1:1)*1.1*a);G[i].rotation.set(0,.2*sin(b*4),0);G[i].scale.setScalar(k);U[i].scale.setScalar(k)}
    const k=back(q1,q1+.25,b),a=.5*sin(b*5);for(let d=0;d<3;d++)for(let j=0;j<7;j++)for(let i=0;i<6;i++)if(PD[j][i]=='#'){const s_=.235*k*(1+.07*p),x=(i-2.5)*s_,y=(3-j)*s_,z=(d-1)*s_;pu.put(x*cos(a)+z*sin(a),.15+y,-x*sin(a)+z*cos(a)+.6,s_*1.01,...(d==2?LIM:[.22,.50,.05]),d==2?.55:.1,0,a)}pu.fine();
    for(let i=0;i<900;i++){const k_=i%12,q=(i/12|0)/75,w=k_/12*TAU-t*.6;ra.put(cos(w)*(1.3+q*4.5),.15+sin(w)*(1.3+q*4.5),-2.8,.16*(1-q*.6)*k,...(k_%2?VIO:LIM),.45*(1-q),0,1)}ra.fine();piano(pa,-1.85,(i,j)=>[.26,.13,.10].map(v=>v*(.65+.5*hash(j*7+(i>>2)*3))));pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[2.5,1.5,.8],2.8);punto(L,1,[2.5,.8,2.6],[1.5,.8,2.9],2.6);punto(L,2,[0,.2,2.6],[1.2,1.4+.5*k,.9],2);punto(L,3,[0,1,-2.2],[1.0,1.8,.5],3);
    giro(cam,mix(.35,-.35,b/2),mix(16,14.2,out(0,.9,b)),mix(.2,1.4,b/2),[0,.05],mix(-.10,.10,b/2));entra(cam,en,[0,.2,1.9],[0,.2,0]);scossa(cam,t,.010*p+.05*Math.max(...T.map(q=>dopo(b,q,9))));o.fuoco=Math.max(.7,cam.position.length()-.7);taglio(o,b,en,FUC,[.02,.01,.04]);
  }}}

// ---------- la ruota panoramica e il blackout
function ruota(){
  const {S,L,cam,m,s}=nuova(),N=10,CA=[...Array(N)].map((_,i)=>m(['cab_l','cab_f','cab_a'][i%3])),ru=s(2600),ci=s(3200),st=s(260),sc=s(900),R=2.05,Cy=.55;
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,on=b<q0,f=(b-q0)*BAR,u=dopo(b,q0,4),en=inn(2.84,3,b),ac=ss(0,1.6,b);L.uTime.value=t;let lu=on?1:0;if(!on&&f<.45)lu=sin(t*80)>.3?.7*(1-f/.45):0;if(on&&b>1.6)lu=sin(t*60)>-.2?1:.3;const A=on?b*b*1.9+b:q0*q0*1.9+q0+1.2*(1-Math.exp(-Math.max(0,f)*1.6));
    for(let i=0;i<2600;i++){const z=i%2?.30:-.30,j=i>>1;let x,y,c=COL[Math.floor(j/26)%5],em;if(j<620){const a=j/620*TAU+A,r=j%2?R:R*.86;x=cos(a)*r;y=sin(a)*r;c=COL[Math.floor(j/62)%5];em=(.4+1.7*Math.pow(.5+.5*sin(j*.3-t*16),3))*lu}else if(j<1100){const k=(j-620)%12,q=((j-620)/12|0)/40,a=k/12*TAU+A;x=cos(a)*R*q;y=sin(a)*R*q;em=(.15+1.5*Math.pow(.5+.5*sin(q*9-t*14),4))*lu;c=k%2?ORO:FUC}else{const q=(j-1100)/200,l=i%4<2?1:-1;x=l*mix(.05,1.25,q);y=mix(0,-2.35,q);em=.02;c=[.55,.50,.66]}ru.put(x,Cy+y,z,j<1100?.082:.12,...c.map(v=>mix(.12+.1*v,v,lu*.9+.1)),em,0,0)}ru.fine();
    CA.forEach((x,i)=>{const a=i/N*TAU+A;x.position.set(cos(a)*R,Cy+sin(a)*R-.18,0);x.rotation.set(0,0,.22*sin(t*3+i)*(on?ac:Math.exp(-f)));x.scale.setScalar(.85);x.u.uTinta.value.set(.10,.10,.14);x.u.uTintaK.value=.75*(1-lu)});
    // citta' sotto
    for(let i=0;i<3200;i++){const c=i%64,j=i/64|0,bx=c%16,bz=c/16|0,H=3+Math.floor(13*hash(bx*7+bz*13)),x=(bx-7.5)*.62,z=-2.6-bz*.9;if(j>=H*2){continue}const r=j>>1,q=j%2,fi=hash(i*3.7)<.30;ci.put(x+(q-.5)*.26,-2.4+r*.26,z,.25,...(fi?ORO:[.10,.08,.18]).map(v=>v*(fi?mix(.12,1,lu):1)),fi?.55*lu*(hash(i*5+Math.floor(t*3))>.1?1:.2):0,0,1,.95)}ci.fine();
    for(let i=0;i<260;i++)st.put((hash(i)-.5)*15,(hash(i*3))*9-1,-9,.045+.04*hash(i*5),.75,.80,1,(on?.2:1.2)+.4*sin(t*3+i));st.fine();schegge(sc,900,f,[0,Cy,.5],[ORO,LIM,BIA],{v:7,g:4,vita:.9,sz:.07,em:2});sc.fine();
    base_(L,o,mix(.42,1,lu));punto(L,0,[0,Cy,1.6],[2.2*lu,1.6*lu+.1,2.0*lu+.25],2.4);punto(L,1,[-2.5,-1.4,1.6],[2.4*lu,1.2*lu,.5*lu+.15],2.6);punto(L,2,[2.5,2.4,2.4],[.9*lu+.15,1.9*lu+.18,.5*lu+.35],2.7);punto(L,3,[0,-1,-2],[2.2*lu,1.4*lu,.4*lu+.1],3);if(!on){o.sfondo=[.006,.008,.020];L.uFog.value.set(.007,.009,.022)}
    giro(cam,mix(-.45,.42,b/3),mix(18,16,out(0,1.2,b))-1.4*ss(1.9,3,b),mix(-1.6,1.0,b/3),[0,.15],mix(.14,-.10,b/3));entra(cam,en,[0,-.6,1.5],[0,-1,-2]);scossa(cam,t,.010*p*lu+.10*u);o.fuoco=Math.max(.8,cam.position.length()-.3);o.radiale=.06*u;o.aberr=.004+.010*u;taglio(o,b,en,VIO,[.01,.01,.02]);
  }}}

// ---------- il pupazzo ad aria che si sgonfia
function pupazzo(){
  const {S,L,cam,m,s}=nuova(),pu=s(4200),fo=s(500),pa=s(1500),pi=s(1100);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,sg=ss(.55,1.35,b),ar=1-sg,en=inn(1.82,2,b);L.uTime.value=t;
    // colonna che ondeggia; quando manca l'aria si piega e crolla in avanti
    const P=[];let x=0,y=-1.45,z=0,a=0,c=0;const n=46,ds=.073;for(let i=0;i<=n;i++){const q=i/n;P.push([x,y,z,a,c]);a=(.55*sin(t*7-q*4)*q+.25*sin(t*13-q*8)*q)*ar+sg*1.75*ss(.10,.75,q)*(1+.05*sin(t*2));c=sg*.5*q;const d=ds*(1-.25*sg);x+=sin(a)*d*cos(c);y+=cos(a)*d;z+=sin(a)*d*sin(c);y=Math.max(-1.55,y)}
    let k=0;const put=(X,Y,Z,C,e=0,d=.098)=>{if(k<4200){k++;pu.put(X,Y,Z,d,...C,e,0,0)}};const COLP=ARA;
    for(let i=0;i<=n;i++){const [X,Y,Z,A_]=P[i],q=i/n,r=(q>.72?.36+.06*sin((q-.72)/.28*PI):.33)*(1-.42*sg),te=q>.72;for(let j=0;j<26;j++){const w=j/26*TAU,rx=cos(w)*r,rz=sin(w)*r*(1-.35*sg);let C=te?ORO:COLP;const wy=rx;if(te&&rz>0){const h=(q-.72)/.28;if(Math.abs(Math.abs(rx)-.14)<.06&&Math.abs(h-.62)<.12)C=[.05,.03,.06];if(h>.22&&h<.36&&Math.abs(rx)<.19)C=[.55,.05,.12]}put(X+rx*cos(A_),Math.max(-1.62,Y-rx*sin(A_)),Z+rz,C,.05)}}
    for(const l of [-1,1])for(let i=0;i<22;i++){const [X,Y,Z,A_]=P[Math.round(n*.60)],q=i/22,w=l*(1.1+.9*sin(t*9+l-q*3)*ar)-A_*.4,up=ar*(1.2*q+.5*sin(t*8+l*2-q*4)*q),r=.13*(1-.3*sg);for(let j=0;j<9;j++){const g_=j/9*TAU;put(X+l*(.28+q*1.15*(.75+.25*ar))+.02*sin(t),Math.max(-1.62,Y+up*.8-sg*1.3*q+cos(g_)*r),Z+sin(g_)*r,COLP,.05)}}
    for(let i=0;i<90;i++){const [X,Y,Z]=P[n],w=i/90*TAU,h=hash(i);put(X+cos(w*3)*.18*h,Math.max(-1.62,Y+.05+.35*h*ar),Z+sin(w*3)*.18*h,LIM,.25)}pu.fine();
    for(let i=0;i<500;i++){const w=i/500*TAU*5,h=(i/500)*.38;fo.put(cos(w)*.52,-1.72+h,sin(w)*.52,.10,...(i%20<10?[.20,.18,.30]:[.12,.10,.20]),0,0,w)}fo.fine();
    for(let i=0;i<1100;i++){const f=(hash(i)+t*1.5)%1;pi.put((hash(i*3)-.5)*8,4.5-6.3*f,(hash(i*5)-.5)*5,.028*ss(.9,1.4,b),.55,.62,.80,.15,0,0,3)}pi.fine();piano(pa,-1.75,(i,j)=>(Math.floor((i+2)/5)+Math.floor(j/5))%2?[.13,.11,.20]:[.09,.07,.15]);pa.fine();
    base_(L,o,mix(1,.72,sg));punto(L,0,[-2.5,2,2.6],[mix(2.4,.9,sg),mix(1.5,1.0,sg),mix(.6,1.5,sg)],2.8);punto(L,1,[2.5,.8,2.6],[mix(1.4,.6,sg),mix(.8,.8,sg),mix(2.9,1.6,sg)],2.6);punto(L,2,[0,mix(.4,-.8,sg),2.4],[1.6,1.3,1.1],2);punto(L,3,[0,1,-2.6],[mix(2,.5,sg),.8,1.8],3);
    giro(cam,mix(-.4,.4,b/2),mix(16.5,14,out(0,1,b)),mix(.0,1.3,b/2),[.15*sg,mix(.15,-.35,sg)],mix(.10,-.10,b/2));entra(cam,en,[.6,-1.0,1.8],[.6,-1.4,0]);scossa(cam,t,.008*p*ar);o.fuoco=Math.max(.7,cam.position.length()-.5);taglio(o,b,en,[.02,.01,.04],[.4,.5,.8]);
  }}}

// ---------- il rubinetto che riempie goccia a goccia
function rubinetto(){
  const {S,L,cam,m,s}=nuova(),ru=m('rubinetto'),bi=s(1500),li=s(700),go=s(300),on=s(500),pa=s(1500);ru.position.set(-.72,1.35,0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q=b*2,n=Math.floor(q),f=q%1;L.uTime.value=t;ru.rotation.set(0,0,0);ru.scale.setScalar(.95);ru.position.y=1.30+.02*sin(t*3);const X=.18,lv=-1.45+.05*n+.02;
    for(let i=0;i<1500;i++){const c=i%40,l=i/40|0,a=c/40*TAU,y=-1.55+l*.055,r=.72+.10*l/37;bi.put(X+cos(a)*r,y,sin(a)*r,l<2||l>35?.085:(c+l)%3==0?.038:0,.75,.85,1,l>35?.35:.28,0,a)}bi.fine();
    for(let i=0;i<700;i++){const r=.70*Math.sqrt(hash(i)),a=i*2.4,y=mix(-1.58,lv,hash(i*3));li.put(X+cos(a)*r,y+.02*sin(r*12-f*16)*(1-f),sin(a)*r,.11,...ORO,.55,a,0)}li.fine();
    const y0=.62,cad=ss(.35,1,f),yy=f<.35?y0-.10*f/.35:mix(y0-.10,lv,cad*cad),sz=f<.35?.10+.10*f/.35:.20;for(let i=0;i<300;i++){const v=1-2*(i+.5)/300,a=i*2.4,w=Math.sqrt(1-v*v),st=v>0?1.9:1;go.put(X+cos(a)*w*sz*(v>0?1-v*.6:1),yy+v*sz*st,sin(a)*w*sz*(v>0?1-v*.6:1),.055,...ORO,1.1,a,i)}go.fine();
    for(let i=0;i<500;i++){const a=i/500*TAU*2,r=(i%2?.3:.5)+1.5*f;on.put(X+cos(a)*r,lv+.05+.5*f,sin(a)*r,n>0?.04*(1-f):0,...ORO,1.4*(1-f),0,0)}on.fine();piano(pa,-1.68,(i,j)=>(i+j)%2?[.12,.10,.22]:[.07,.055,.14]);pa.fine();
    base_(L,o,.75);punto(L,0,[-2.5,2.2,2.6],[1.4,1.0,2.4],2.8);punto(L,1,[2.5,.8,2.6],[.8,1.0,1.8],2.6);punto(L,2,[X,yy,1.0],[1.7,1.2,.4],1.3);punto(L,3,[0,1,-2.6],[1.2,.6,2.0],3);
    giro(cam,mix(.38,-.38,b/2),mix(16.5,13.8,out(0,1.2,b)),mix(1.4,.3,b/2),[0,.05],mix(-.08,.08,b/2));scossa(cam,t,.006*p);o.fuoco=cam.position.length()-.6;taglio(o,b,0,ORO,[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,palline()],[6,8,orsi()],[8,10,tostapane()],[10,12,saliera()],[12,14,matrioske()],[14,17,ruota()],[17,19,pupazzo()],[19,21,rubinetto()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
