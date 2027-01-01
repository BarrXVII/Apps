// Il video sul pesce crudo: nel boccone c'e' un passeggero. 176 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=176,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const SAL=[1,.40,.18],WAS=[.52,1,.24],BLU=[.10,.26,.62],BIA=[.97,.97,.94],ROS=[1,.14,.15],GIA=[1,.80,.14],VER=[1,.68,.62],GHI=[.60,.88,1];
const base_=(L,o,k=1)=>{luce(L,[1.15*k,1.05*k,1.0*k],[.5*k,.9*k,2.0*k],[.15,.15,.20],[.08,.08,.11],[.008,.013,.030],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.006,.010,.024]};
const luci4=(L,c=[1.5,1.25,1.1],r=2)=>{punto(L,0,[-2.5,2,2.6],[2.6,1.2,.7],2.8);punto(L,1,[2.5,.8,2.6],[.6,1.2,2.7],2.6);punto(L,2,[0,.2,2.3],c,r);punto(L,3,[0,1,-2.6],[.6,1.5,.5],3)};
// verme: curva C(q)->[x,y,z], anelli di cubetti; testa con occhietti e bocca
function verme(s,C,{n=120,j=10,r=.13,c=VER,em=.10,occhi=1,d=1}={}){for(let i=0;i<=n;i++){const q=i/n,P=C(q),Q=C(Math.min(1,q+.006)),O=q>.99?C(q-.006):P,T=[Q[0]-O[0],Q[1]-O[1],Q[2]-O[2]],l=Math.hypot(...T)||1;T.forEach((_,k)=>T[k]/=l);let U=Math.abs(T[2])<.9?[-T[1],T[0],0]:[1,0,0];const lu=Math.hypot(...U)||1;U=U.map(v=>v/lu);const W=[T[1]*U[2]-T[2]*U[1],T[2]*U[0]-T[0]*U[2],T[0]*U[1]-T[1]*U[0]],R=r*Math.min(1,.35+q*9,.45+(1-q)*9);for(let k=0;k<j;k++){const a=k/j*TAU,x=cos(a)*R,y=sin(a)*R;s.put(P[0]+U[0]*x+W[0]*y,P[1]+U[1]*x+W[1]*y,P[2]+U[2]*x+W[2]*y,R*TAU/j*1.25*d,...c.map(v=>v*(i%6<1?.62:1)),em,a,i)}if(occhi&&i==Math.round(n*.955))for(const e of [-1,1]){for(let h=0;h<14;h++){const u=(hash(h)-.5)*.11,v=(hash(h*3)-.5)*.11;s.put(P[0]+e*r*.55+u,P[1]+r*.35+v,P[2]+r*.95,.055,1,1,1,.2)}s.put(P[0]+e*r*.55,P[1]+r*.35,P[2]+r*1.28,.075,.02,.02,.03,0)}}}

function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),oc=m('occhiali',te),ma=m('maglia',col),N=g(),ri=m('riso',N),sa=m('salmone',N),al=m('alga',N),b1=m('bacchetta',N),b2=m('bacchetta',N),mu=s(1500),la=s(1800),ve=s(1600),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);sa.position.y=.36;
  for(const [x,l] of [[b1,1],[b2,-1]]){x.position.set(.25,.05,l*.56);x.rotation.set(-.25,PI/2+.35-l*.10,0)}N.scale.setScalar(.34);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34,k=x%7==0||y%8==0;mu.put(X,Y,-3.9,.355,...(k?[.16,.08,.04]:[.05,.07,.13]),0,0,1,.9)}mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0;const mas=Math.pow(Math.abs(sin(b*PI*4)),1.5);
    if(!fin){ // il boccone arriva, sparisce in bocca, mastica contento, poi si blocca
      const ar=ss(.35,1.35,b),dt=b>=1.45,st=ss(2.35,2.5,b);N.visible=b<1.55;N.position.set(mix(1.7,0,ar),mix(-1.5,-.47,ar),mix(1.5,mix(1.35,.5,ss(1.25,1.5,b)),ar));N.rotation.set(.1,mix(-.6,.25,ar),mix(.3,0,ar));
      e=faccia_(['felice',.6*(1-st)],['sveglio',.6*st],['paura',.35*st]);e.hair=0;e.jaw=dt?(1-st)*(.03+.15*mas)+.30*ss(2.9,3.1,b):.42*ss(.7,1.2,b)*(1-ss(1.42,1.5,b));e.open=dt?mix(.55,1,st):.95;if(dt&&st<.1)e.smile=(e.smile||0)+.1;e.gx=mix(.35*(1-ar),.25*sin(b*4),st);e.gy=dt?0:-.5*(1-ar*.3);e.eye=1+.14*st;rx=(dt?.05*mas*(1-st):-.06*ar)-.03*st;ry=.24-.34*ss(.3,3.2,b);rz=.06*sin(b*PI)*(1-st);en=inn(3.15,4,b,3);
      const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.2,ss(.5,3.2,b)),vic),.04,mix(2.9,mix(8.7,7.4,ss(.5,3.1,b))-.8*back(2.4,2.55,b)*(1-ss(2.8,3.1,b)),vic));mira=V(0,mix(0,.06,vic),.3);o.fuoco=mix(pos.z-.9,.6,en);o.radiale=.22*(1-out(0,.4,b))+.42*en;o.aberr=.004+.006*p;o.su=250*(1-en);
    }else{ // sorride; dall'orecchio (dalla bocca) spunta il passeggero e si guardano
      N.visible=false;const k=ss(1.75,2.2,b);e=faccia_(['felice',.7*(1-k)],['paura',.55*k],['sveglio',.3*k]);e.hair=0;e.open=mix(.85,1,k);e.jaw=mix(.05,.30,k);e.gx=.75*k;e.gy=-.40*k;e.eye=1+.14*k;rx=mix(-.03,.04,k);ry=-.16+.24*ss(0,3.6,b);rz=.05*sin(b*PI)*(1-k);const z=mix(3.0,8.1,out(0,.8,b,4))-1.2*ss(1,4,b);pos=V(mix(.5,-.25,b/4),.02,z);mira=V(0,.02,.3);o.fuoco=z-.9;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
      const es=back(1.75,2.25,b);if(b>1.7)verme(ve,q=>{const l=q*es;return [.12+.60*l+.05*sin(l*9-t*6)*l,-.50-.30*sin(l*PI*.9)+.62*l*l*l+.05*sin(l*8-t*5)*l,.58+.62*Math.min(1,l*2.2)-.10*l]},{n:110,r:.055,em:.06,c:[1,.66,.60]})}
    ve.fine();te.volto(e);const u=te.m[0].u;u.uIride.value.set(.36,.24,.10);u.uPelle.value.set(.66,.36,.30);col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.012*p);
    // lanterne di carta
    [[-1.75,1.55],[1.8,1.25],[-2.0,-.7],[2.05,-1.0]].forEach(([x,y],i)=>{const sw=.10*sin(t*1.6+i*2);for(let k=0;k<420;k++){const v=1-2*(k+.5)/420,a=k*2.4,q=Math.pow(1-v*v,.35);la.put(x+sw+cos(a)*q*.44,y+v*.58,-2.3+sin(a)*q*.44,.085,...(Math.abs(v)>.92?[.05,.04,.05]:Math.floor((v+1)*8)%2?[1,.22,.10]:[1,.34,.16]),Math.abs(v)>.92?0:.75+.35*p,0,a)}});la.fine();pulviscolo(po,140,t,[1,.75,.55]);po.fine();
    punto(L,0,[-1.9,1.5,-1.3],[2.8,1.0,.4],2.3);punto(L,1,[1.9,1.1,-1.3],[2.8,1.0,.4],2.2);punto(L,2,[-.8,.9,2.0],[1.5,1.3,1.1],1.5);punto(L,3,[2.1,-.5,2],[.4,.7,1.4],1.9);luce(L,[1.1,1.0,.95],[.6,.9,1.8],[.14,.14,.18],[.08,.08,.10],[.010,.010,.020],.03,8);L.uKey.value.set(-.5,.65,.7).normalize();o.sfondo=[.006,.007,.015];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(0,-.40,1.0),en);mira.lerp(V(0,-.45,.2),ss(3.05,3.45,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:-.04)*sin(b*2.1));scossa(cam,t,.006*p+(fin?.02*dopo(b,1.8,6):.02*dopo(b,2.45,6)));
  }}}

// ---------- il nigiri gigante si solleva: sotto c'e' qualcuno
function nigiri(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),ri=m('riso',G),sa=m('salmone',G),pa=s(1500),ve=s(1600),ri2=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,k=back(q0,q0+.3,b),en=inn(1.78,2,b),u=dopo(b,q0,5);L.uTime.value=t;G.position.set(0,-.72,0);G.rotation.set(0,.5-.5*ss(0,1.6,b)+.1*sin(b*3),0);G.scale.setScalar(1.18*(1+.03*p));const tr=b>.5&&b<q0?.03*sin(t*55):0;sa.position.set(tr-.55*k,.38+1.05*k+tr,-.10*k);sa.rotation.set(-.15*k,0,.55*k);
    if(k>.01)verme(ve,q=>{const a=q*TAU*1.6,r=.50*(1-q*.35);return q<.72?[cos(a)*r*1.1+.1,-.28+q*.15+.03*sin(t*9+q*9),sin(a)*r*.6+.15]:[cos(.72*TAU*1.6)*.41*1.1+.1+(q-.72)*.9*sin(t*4),-.18+(q-.72)*3.4*k,sin(.72*TAU*1.6)*.25+.15+(q-.72)*1.3]},{n:140,r:.105*k,em:.12});ve.fine();
    schegge(ri2,500,(b-q0)*BAR,[0,-.3,0],[BIA,BIA,SAL],{v:3.5,g:4,vita:.9,sz:.07,em:.1});ri2.fine();piano(pa,-1.72,(i,j)=>[.34,.19,.09].map(v=>v*(.65+.35*hash((j>>1)*7)+.15*hash(i*3+j))));pa.fine();
    base_(L,o);luci4(L,[1.7,1.3,1.1],2.1);giro(cam,mix(-.45,.35,b/2),mix(16,13.2,out(0,1,b)),mix(3.0,1.8,b/2),[0,-.15],mix(.12,-.10,b/2));entra(cam,en,[0,.3,1.8],[0,.1,0]);scossa(cam,t,.008*p+.07*u);o.fuoco=Math.max(.7,cam.position.length()-.8);taglio(o,b,en,SAL,WAS);
  }}}

// ---------- carta d'identita' del verme: danza sotto la lente
function lente(){
  const {S,L,cam,m,s}=nuova(),ve=s(3000),le=s(1500),sf=s(1200),pu=s(300);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),sv=ss(.15,1.1,b);L.uTime.value=t;
    verme(ve,q=>{const a=q*TAU*2.4*(1-sv*.72)+t*1.2*(1-sv),r=.25+.75*q,sx=(q-.5)*2.3,sy=.55*sin(q*8-t*6)+.1;return [mix(cos(a)*r,sx,sv),mix(sin(a)*r,sy,sv)+.05,mix(0,.25*cos(q*8-t*6),sv)+.1]},{n:200,j:12,r:.17,em:.10});ve.fine();
    const lx=.08*sin(b*3),ly=.08*cos(b*4)+.05;for(let i=0;i<1500;i++){if(i<1100){const a=i/1100*TAU*3,r=1.72+.05*(i%3);le.put(lx+cos(a)*r,ly+sin(a)*r,.55+.06*((i%5)-2),.11,...GIA.map(v=>v*.75),.06,0,a)}else{const q=(i-1100)/400,w=i*2.4;le.put(lx+(1.72+q*1.5)*cos(-.85)+cos(w)*.12,ly+(1.72+q*1.5)*sin(-.85),.55+sin(w)*.12,.13,.42,.16,.07,.02,0,i)}}le.fine();
    for(let i=0;i<1200;i++){const a=i*2.39996,r=Math.sqrt(i/1200)*1.66;sf.put(lx+cos(a)*r,ly+sin(a)*r,-.75,.10,...(Math.hypot(r)>1.5?[.10,.25,.16]:[.07,.16,.12]),.10+.12*p,0,0)}sf.fine();for(let i=0;i<300;i++)pu.put((hash(i)-.5)*13,(hash(i*3)-.5)*14,-5,.05+.05*hash(i*5),...WAS,.35+.3*sin(t*3+i));pu.fine();
    base_(L,o);luci4(L,[1.5,1.4,1.2],2.2);giro(cam,mix(.35,-.35,b/2),mix(17,14.6,out(0,.9,b)),mix(-.8,.8,b/2),[0,.05],mix(-.10,.10,b/2));entra(cam,en,[1.0,.1,1.7],[1.0,.1,0]);scossa(cam,t,.010*p);o.fuoco=Math.max(.7,cam.position.length()-.3);taglio(o,b,en,WAS,BIA);
  }}}

// ---------- il cavatappi entra nella parete
function cavatappi(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),ma=m('manico',G),el=s(2400),pa=s(3600),sc=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),k=ss(.15,1.5,b),gi=k*TAU*5,y=mix(2.05,.72,k);L.uTime.value=t;G.position.set(0,y,.2);G.rotation.set(0,-gi,.04*sin(t*20)*(k<1?1:0));
    for(let i=0;i<2400;i++){const q=(i/10|0)/240,w=(i%10)/10*TAU,a=q*TAU*4.2-gi,r=.27*(1-Math.pow(q,6)*.95),R=.075*(1-Math.pow(q,8)*.8);el.put(cos(a)*(r+cos(w)*R),y-.38-q*1.75+sin(w)*R,.2+sin(a)*(r+cos(w)*R),.062,.78,.82,.88,.06,0,i)}el.fine();
    // parete molle, rosa, in sezione: il buco si vede davanti
    for(let i=0;i<3600;i++){const x=(i%60-29.5)*.125,j=(i/60|0),z=1.4-(j%30)*.14,dist=Math.hypot(x,z-.2),bu=ss(.0,.3,k)*Math.exp(-dist*2.4);if(j<30){const Y=-.55+.10*sin(x*3+t*2)+.07*sin(z*5-t*3)-.30*bu+.18*bu*sin(dist*12-t*12);pa.put(x,dist<.36&&k>.12?-9:Y,z,.15,...(hash(i)<.5?[.86,.28,.30]:[.95,.40,.38]),.04+.5*bu*.4,0,i,.9)}else{const q=(j-30)/30,Y=-.68-q*1.35;const l=Math.floor(q*4+.15*sin(x*4));const buco=Math.abs(x)<.36&&q<k*1.15-.15;pa.put(x,Y,1.45-(buco?.9:0),.13,...(buco?[.30,.02,.05]:[[.90,.34,.34],[.70,.16,.22],[.82,.26,.20],[.55,.10,.18]][Math.min(3,Math.max(0,l))]),buco?.10:.03,0,i,.9)}}pa.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*1.4)%1,a=hash(i*3)*TAU,v=.4+1.5*hash(i*5);sc.put(cos(a)*v*f,-.35+1.7*f-2.1*f*f,.4+sin(a)*v*f*.8,.07*(1-f)*(k>.1&&k<1?1:0),...(i%3?[1,.34,.34]:BIA),.35,f*8,i)}sc.fine();
    base_(L,o);luci4(L,[2.1,1.0,.9],2);giro(cam,mix(-.40,.40,b/2),mix(16.5,13.6,out(0,1,b)),mix(2.8,.8,b/2),[0,-.05],mix(.14,-.14,b/2));entra(cam,en,[0,-.9,2.4],[0,-1.3,0]);scossa(cam,t,.008*p+.03*(k>.05&&k<1?1:0));o.fuoco=Math.max(.7,cam.position.length()-.9);taglio(o,b,en,ROS,[.3,.02,.04]);
  }}}

// ---------- il nodo che si stringe: il dolore
function nodo(){
  const {S,L,cam,m,s}=nuova(),no=s(4600),ra=s(1000),st=s(300);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),T=[0,.5,1,1.5],k=T.reduce((a,q)=>a+.25*back(q,q+.15,b),0),u=Math.max(...T.map(q=>dopo(b,q,6))),K=mix(.60,.31,k),R=.155+.055*k;L.uTime.value=t;const A=.35*sin(b*2)+b*.3;
    const C=w=>{const x=(sin(w)+2*sin(2*w))*K,y=-(cos(w)-2*cos(2*w))*K,z=-sin(3*w)*mix(.45,.30,k);return [x*cos(A)+z*sin(A),y+.1,-x*sin(A)+z*cos(A)]};
    for(let i=0;i<460;i++){const w=i/460*TAU,P=C(w),Q=C(w+.01),T_=[Q[0]-P[0],Q[1]-P[1],Q[2]-P[2]],l=Math.hypot(...T_);T_.forEach((_,j)=>T_[j]/=l);const Ul=Math.hypot(T_[0],T_[1])||1,U=[-T_[1]/Ul,T_[0]/Ul,0],W=[T_[1]*U[2]-T_[2]*U[1],T_[2]*U[0]-T_[0]*U[2],T_[0]*U[1]-T_[1]*U[0]];for(let j=0;j<10;j++){const a=j/10*TAU+w*22,r=R*(1+.14*cos(a*3-w*30));no.put(P[0]+(U[0]*cos(a)+W[0]*sin(a))*r,P[1]+(U[1]*cos(a)+W[1]*sin(a))*r,P[2]+(U[2]*cos(a)+W[2]*sin(a))*r,.112,...(j%5<1?[1,.84,.55]:[mix(.80,1,k),mix(.55,.14,k),mix(.28,.10,k)]),.04+.45*u*k,a,i)}}no.fine();
    for(let i=0;i<1000;i++){const l=i%20,q=(i/20|0)/50,a=l/20*TAU+hash(l)*.2,r=1.7+q*3.2;ra.put(cos(a)*r,.1+sin(a)*r,-.9,.11*(1-q)*u,...(l%2?ROS:GIA),1.3*(1-q),a,0)}ra.fine();for(let i=0;i<300;i++)st.put((hash(i)-.5)*13,(hash(i*3)-.5)*14,-6,.05+.05*hash(i*5),1,.4,.3,.4+.3*sin(t*3+i));st.fine();
    base_(L,o);luci4(L,[1.6+1.2*u,.9,.7],2.2);giro(cam,mix(.3,-.3,b/2),mix(16.5,14.2,out(0,.9,b))-.7*u,mix(-.6,.8,b/2),[0,.1],mix(-.14,.14,b/2));entra(cam,en,[0,.1,1.4],[0,.1,0]);scossa(cam,t,.05*u+.008*p);o.fuoco=Math.max(.7,cam.position.length()-.5);o.radiale=.06*u;taglio(o,b,en,ROS,GIA);
  }}}

// ---------- limone spremuto: lui si fa la doccia
function limone(){
  const {S,L,cam,m,s}=nuova(),li=m('limone'),ve=s(2000),go=s(1500),pa=s(1500),sp=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),sq=.5+.5*sin(b*TAU*2-1.2);L.uTime.value=t;li.position.set(0,1.45+.08*sq,0);li.rotation.set(PI+.35,b*1.2,.15*sin(b*5));li.scale.set(1+.12*sq,1-.20*sq,1-.10*sq);li.scale.multiplyScalar(.95);
    verme(ve,q=>{const w=.26*sin(q*5-b*TAU*2)*q;return [w+.25*sin(b*PI)*q,-1.60+q*2.0,.25+.18*cos(q*4-b*TAU)*q]},{n:150,j:12,r:.15,em:.10,c:[1,.52,.50]});
    // cuffia da bagno? no: occhiali da sole
    const w=.26*sin(.955*5-b*TAU*2)*.955+.25*sin(b*PI)*.955,hy=-1.60+.955*2.0+.06,hz=.25+.18*cos(.955*4-b*TAU)*.955+.20;for(let i=0;i<90;i++){const e=i%2?1:-1,x=((i>>1)%9-4)*.022,y=((i>>1)/9|0)*.026-.05;ve.put(w+e*.12+x,hy+y,hz+.03,.034,.02,.02,.04,0)}for(let i=0;i<12;i++)ve.put(w+(i-5.5)*.045,hy+.07,hz+.03,.045,.02,.02,.04,0);ve.fine();
    for(let i=0;i<1500;i++){const f=(hash(i)+t*1.5)%1,a=hash(i*3)*TAU,r=.55*Math.sqrt(hash(i*5))*(1+.6*f);go.put(cos(a)*r,1.05-2.7*f*f-.2*f,sin(a)*r-.25,(i%4?0:.055)*(f<.03?0:1),1,.90,.25,.55,0,0,2.2)}go.fine();for(let i=0;i<700;i++){const f=(hash(i)+t*2)%1,a=hash(i*7)*TAU,r=.2+1.1*f;sp.put(cos(a)*r,-1.6+.5*f-.6*f*f,.1+sin(a)*r,.05*(1-f),1,.92,.4,.5)}sp.fine();
    piano(pa,-1.68,(i,j)=>(i+j)%2?[.15,.24,.30]:[.07,.11,.17]);pa.fine();base_(L,o);luci4(L,[1.6,1.5,.8],2.1);
    giro(cam,mix(-.35,.35,b/2),mix(16.5,14.2,out(0,.9,b)),mix(.0,1.2,b/2),[0,.05],mix(.10,-.10,b/2));entra(cam,en,[.1,0,1.9],[.1,-.1,0]);scossa(cam,t,.010*p);o.fuoco=Math.max(.7,cam.position.length()-.4);taglio(o,b,en,GIA,GHI);
  }}}

// ---------- la boccia di neve: -20 e si congela
function neve(){
  const {S,L,cam,m,s}=nuova(),ba=m('basetta'),ve=s(1800),va=s(1300),ne=s(2400),br=s(900),cr=s(1500),pa=s(1500);ba.position.set(0,-1.35,0);ba.scale.setScalar(1.05);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,fe=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),fr=ss(.5,q0,b),en=inn(2.84,3,b),T=fe?q0*BAR:t-0,tt=fe?99.3:t,vi=(1-fr)*.9+.1;L.uTime.value=t;const Cy=.35,R=1.42;
    verme(ve,q=>{const w=.30*sin(q*6-(fe?3:t*7))*q*(fe?.8:vi);return [w+(fe?0:.02*sin(t*60)*fr),-.92+q*1.35,.12*cos(q*5-(fe?1:t*5))*q]},{n:120,j:12,r:.16,c:[mix(1,.20,fr),mix(.52,.55,fr),mix(.50,1,fr)],em:.10+.12*fr});ve.fine();
    for(let i=0;i<1300;i++){const v=1-2*(i+.5)/1300,a=i*2.39996,q=Math.sqrt(1-v*v);if(v<-.86)continue;va.put(cos(a)*q*R,Cy+v*R,sin(a)*q*R,i%2?0:.034+.040*fr*(hash(i)<fr*.45&&sin(a)*q<.6?1:0),.78,.93,1,.28+.25*fr,0,a)}va.fine();
    for(let i=0;i<2400;i++){const h=j=>hash(i*3.1+j),tu=fe?(1-Math.exp(-f*3)):0;let x,y,z;const a=h(1)*TAU+(fe?q0*BAR*6:b*BAR*6)*(.5+h(2)),r=R*.90*Math.cbrt(h(3)),v=Math.sin(h(4)*TAU+(fe?q0*3:b*3)*h(5)*3);const q=Math.sqrt(Math.max(0,1-v*v));x=cos(a)*q*r;y=Cy+v*r;z=sin(a)*q*r;y=mix(y,Cy-R*.62-.2*h(6)+.1*(1-Math.hypot(x,z)/R),tu);const ok=Math.hypot(x,y-Cy,z)<R*.95;ne.put(x,y,z,ok&&i%5<2&&!(z>.1&&Math.hypot(x,y-.2)<.75&&i%3)?.028+.025*h(7):0,1,1,1,.4,t+i,i)}ne.fine();
    for(let i=0;i<900;i++){const a=i/900*TAU*5,l=(.15+.5*hash(i*3))*fr,q=hash(i*7);br.put(cos(a)*1.17,-1.02-l*q*1.1,sin(a)*1.17,.07*(1-q*.6)*fr,...GHI,.45,0,a)}br.fine();
    for(let i=0;i<1500;i++){const l=i%12,q=(i/12|0)/125,a=l/12*TAU+.1,r=1.6+q*3.4*fr,k=Math.floor(q*9);cr.put(cos(a)*r+((i/12|0)%3-1)*.14*((k%2)?1:0)*-sin(a),Cy+sin(a)*r+((i/12|0)%3-1)*.14*((k%2)?1:0)*cos(a),-1.9,.085*(1-q*.5)*(q<fr?1:0),...GHI,.65+1.4*u,0,0)}cr.fine();piano(pa,-1.75,(i,j,x,z)=>[.10,.18,.28].map(v=>v*(.8+.4*hash(i*3+j*7))+.25*fr*Math.exp(-Math.hypot(x,z)*.6)));pa.fine();
    base_(L,o);luci4(L,[1.4,1.6,1.9],2.2);punto(L,0,[-2.5,2,2.6],[mix(2.4,.8,fr),1.5,mix(.8,2.8,fr)],2.8);punto(L,3,[0,1,-2.2],[.5,1.5,2.8],3);
    giro(cam,mix(-.5,.4,b/3),mix(17,15,out(0,1.2,b))-1.2*ss(1.9,3,b),mix(-.4,1.6,b/3),[0,.0],mix(.12,-.08,b/3)+(fe?0:.05*sin(t*11)*(1-fr)));entra(cam,en,[0,.5,1.9],[0,.4,0]);scossa(cam,t,.008*p+.10*u+(fe?0:.02));o.fuoco=Math.max(.7,cam.position.length()-.9);o.radiale=.05*u;o.lampo=.4*dopo(b,q0,9);taglio(o,b,en,GHI,ARAN);if(b>.5&&en==0)o.lampoC=[.8,.95,1];
  }}}
const ARAN=[1,.5,.12];

// ---------- la padella: il pesce salta e si cuoce
function padella(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),pa_=m('padella',G),pe=m('sgombro'),fi=s(1700),fu=s(800),sc=s(700),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),q=b*1,c=q%1,sa=Math.max(0,sin(cl((c-.1)/.75)*PI)),n=Math.floor(q),at=dopo(c,.86,18);L.uTime.value=t;G.position.set(-.35,-.72-.10*Math.exp(-c*9)+.08*ss(0,.1,c),.0);G.rotation.set(.0,-.55,-.16*Math.exp(-c*7));pe.position.set(-.35,-.55+2.15*sa,.0);pe.rotation.set(-PI/2*.55+.3,-.3,(n+ss(.1,.85,c))*TAU*1);pe.scale.setScalar(1.12);pe.u.uTinta.value.set(.72,.36,.10);pe.u.uTintaK.value=.62*ss(.2,1.5,b);
    for(let i=0;i<1700;i++){const f=(hash(i)+t*1.8)%1,a=hash(i*3)*TAU,r=1.25*Math.sqrt(hash(i*5));fi.put(-.35+cos(a)*r*(1+.15*f),-1.60+.75*f*(.5+.7*hash(i*7)),sin(a)*r,.14*(1-f),...(f<.35?[.35,.55,1]:[1,mix(.75,.2,f),.08]),1.4*(1-f*.6),t*3+i,i)}fi.fine();for(let i=0;i<800;i++){const f=(hash(i)+t*.6)%1;fu.put(-.35+(hash(i*3)-.5)*(1.6+1.5*f)+.2*sin(t+i),-.5+3.4*f,-.3+(hash(i*5)-.5)*1.4,i%3?0:(.03+.08*f)*sin(f*PI),.52,.56,.66,.03,t+i,i,.8)}fu.fine();
    for(let i=0;i<700;i++){const f=(hash(i)+t*1.7)%1,a=hash(i*3)*TAU;sc.put(-.35+cos(a)*(.5+1.5*f),-.55+1.5*f-1.9*f*f,sin(a)*(.5+1.4*f),.045*(1-f),1,.82,.35,1.3*(1-f),f,i)}sc.fine();piano(pa,-1.80,(i,j)=>(i+j)%2?[.12,.13,.17]:[.06,.07,.10]);pa.fine();
    base_(L,o);luci4(L,[1.6,1.2,.9],2.1);punto(L,3,[-.35,-1.2,.9],[3.2,1.3,.3],2);giro(cam,mix(.38,-.30,b/2),mix(16.5,14.4,out(0,.9,b)),mix(3.2,1.8,b/2),[0,.0],mix(-.10,.10,b/2));entra(cam,en,[-.3,.6,1.9],[-.3,.2,0]);scossa(cam,t,.008*p+.05*at);o.fuoco=Math.max(.7,cam.position.length()-.6);taglio(o,b,en,ARAN,BIA);
  }}}

// ---------- la campana da cameriere: dentro c'e' la domanda giusta
function campana(){
  const {S,L,cam,m,s}=nuova(),ca=m('campana'),pi=m('piatto'),sp=s(900),fu=s(800),pa=s(1500),ra=s(900);const SP=['.......#','......##','.....##.','#...##..','##.##...','.###....','..#.....'];pi.position.set(0,-1.35,0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.625,k=back(q0,q0+.3,b),u=dopo(b,q0,5);L.uTime.value=t;ca.position.set(.6*k,-1.28+2.35*k+(b<q0&&b>.35?.03*Math.abs(sin(t*40)):0),-.5*k);ca.rotation.set(-.2*k,.3*b,-.45*k);ca.scale.setScalar(1.05);const A=.45*sin(b*4),K=k*(1+.06*p)*.20;for(let d=0;d<3;d++)pixel(SP,(x,y)=>{const X=x*K,Z=(d-1)*K;sp.put(X*cos(A)+Z*sin(A),-.35+y*K,-X*sin(A)+Z*cos(A)+.3,K*1.01,...(d==2?WAS:[.16,.42,.06]),d==2?.55:.08,0,A)});sp.fine();
    for(let i=0;i<800;i++){const f=cl((b-q0)*BAR/1.1-hash(i)*.25),a=hash(i*3)*TAU,r=.6+1.8*f;fu.put(cos(a)*r,-1.1+.9*f*hash(i*5),sin(a)*r,f>0&&f<1?.16*(1-f)*hash(i*7):0,.75,.82,.88,.05,f*3,i,.8)}fu.fine();for(let i=0;i<900;i++){const l=i%18,q=(i/18|0)/50,a=l/18*TAU+t*.4;ra.put(cos(a)*(1.5+q*4.5),-.2+sin(a)*(1.5+q*4.5),-2.8,.16*(1-q*.6)*cl(k),...(l%2?WAS:[.10,.40,.55]),.40*(1-q),0,1)}ra.fine();
    piano(pa,-1.48,(i,j)=>(Math.floor(i/2)+Math.floor(j/2))%2?[.42,.07,.07]:[.38,.36,.33]);pa.fine();base_(L,o);luci4(L,[1.4,1.6,1.0],2.1);
    giro(cam,mix(.35,-.35,b/2),mix(16.5,13.8,out(0,1.2,b)),mix(2.2,1.0,b/2),[0,-.05],mix(.12,-.06,b/2));scossa(cam,t,.008*p+.05*u);o.fuoco=cam.position.length()-.7;taglio(o,b,0,WAS,[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,nigiri()],[6,8,lente()],[8,10,cavatappi()],[10,12,nodo()],[12,14,limone()],[14,17,neve()],[17,19,padella()],[19,21,campana()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
