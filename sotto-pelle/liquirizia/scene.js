// Il video sulla liquirizia: dolce fuori, nera dentro. 172 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=172,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const ROS=[1,.22,.52],MEN=[.38,1,.82],NER=[.035,.03,.05],BIA=[.97,.96,1],GIA=[1,.80,.16],ACQ=[.20,.70,1];
const base_=(L,o,k=1)=>{luce(L,[1.1*k,1.05*k,1.1*k],[1.9*k,.5*k,1.1*k],[.17,.14,.19],[.09,.09,.11],[.024,.007,.020],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.016,.005,.014]};
const luci4=(L,c=[1.4,1.2,1.3],r=1.9)=>{punto(L,0,[-2.5,2,2.6],[2.6,.9,1.6],2.8);punto(L,1,[2.5,.8,2.6],[.6,1.9,1.7],2.6);punto(L,2,[0,.2,2.3],c,r);punto(L,3,[0,1,-2.6],[2.2,.5,1.3],3)};

function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),ba=m('basco',te),st=m('bastone',te),ma=m('maglia',col),mu=s(1500),ca=s(1500),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);ba.rotation.set(-.10,0,-.10);ba.position.set(0,.02,-.02);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34,k=Math.floor((x+2)/4)%2;mu.put(X,Y,-3.8,.355,...(k?[.19,.035,.10]:[.06,.05,.075]),0,0,1,.9)}mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,br=0;const mas=Math.pow(Math.abs(sin(b*PI*4)),1.5);
    if(!fin){ // mastica il bastoncino, sempre piu' in fretta, e si accorge che qualcosa non va
      const sh=ss(2.0,2.3,b);e=faccia_(['felice',.55*(1-sh)],['sveglio',.7*sh],['paura',.25*sh]);e.hair=0;e.jaw=mix(.05+.13*mas,.34,sh);e.open=mix(.82,1,sh);e.gy=-.35*(1-sh);e.gx=.2*sin(b*2);e.eye=1+.14*sh;rx=-.03+.05*mas*(1-sh)-.06*sh;ry=.30-.42*ss(.3,3.2,b);rz=.07*sin(b*PI);en=inn(3.1,4,b,3);br=ss(1.95,2.15,b);
      const vic=out(0,.55,b,4);pos=V(mix(.5,mix(.35,-.2,ss(.5,3.2,b)),vic),mix(.05,.06,vic),mix(2.9,mix(8.7,7.4,ss(.5,3.1,b))-.7*back(2.0,2.15,b)*(1-ss(2.5,3.1,b)),vic));mira=V(0,mix(.0,.08,vic),.3);o.fuoco=mix(pos.z-.8,.6,en);o.radiale=.22*(1-out(0,.4,b))+.42*en;o.aberr=.004+.006*p;o.su=250*(1-en);
      st.visible=b<2.1;st.position.set(.10,-.47-.06*mas,mix(.86,-.15,ss(.2,2.0,b)));st.rotation.set(.15+.10*mas,.22,t*.6);
    }else{ // sorride ancora; la lingua e' nera; poi il dubbio
      st.visible=false;const k=ss(1.9,2.1,b);e=faccia_(['felice',.8*(1-k)],['sforzo',.45*k],['paura',.25*k]);e.hair=0;if(k<.1)e.open=.9;e.jaw=mix(.12+.04*p,.16,k);e.gx=mix(.1,.45*sin(b*3),k);e.gy=-.1*k;rx=mix(-.03,.10,k);ry=-.18+.28*ss(0,3.6,b);rz=.05*sin(b*PI)*(1-k)-.07*k;br=1;const z=mix(3.0,8.3,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(-.5,.3,b/4),.03,z);mira=V(0,.05,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);}
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.22,.62,.52);u.uPelle.value.set(.74,.42,.40);if(te.m[1]){te.m[1].u.uTinta.value.set(.02,.015,.03);te.m[1].u.uTintaK.value=.72*br}col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.014*p);
    // caramelle che piovono dietro: tonde, quadrate, righe
    for(let k=0;k<30;k++){const h=j=>hash(k*4.3+j),f=(h(1)+t*.09)%1,X=(h(2)-.5)*5.6,Y=3.4-6.8*f,Z=-3.2+1.6*h(3),T=k%3,a=t*(h(4)-.5)*2+k;for(let i=0;i<50;i++){const x=(i%5-2)*.075,y=(i/5|0)%5*.075-.15,z=(i>=25?1:0)*.075,l=(i/5|0)%5;let C=T==0?(l==2?BIA:l%2?NER:ROS):T==1?(l%2?NER:MEN):(Math.hypot(x,y)<.09?NER:GIA);ca.put(X+x*cos(a)-y*sin(a),Y+x*sin(a)+y*cos(a),Z+z,T==2&&Math.hypot(x,y)>.19?0:.078,...C.map(v=>v*(fin&&b>1.9?.5:.9)),.04,0,0)}}ca.fine();pulviscolo(po,140,t,[1,.7,.85]);po.fine();
    const d=fin?mix(1,.5,ss(1.9,2.1,b)):1;punto(L,0,[-2.0,1.6,-1.5],[2.8*d,.7*d,1.6*d],2.3);punto(L,1,[2.0,1.0,-1.5],[.6*d,2.2*d,1.8*d],2.2);punto(L,2,[-.8,.9,2.0],[1.6*d,1.3*d,1.3*d],1.5);punto(L,3,[2.1,-.5,2],[1.1*d,.5,.9],1.8);luce(L,[1.15*d,1.05*d,1.05*d],[1.6*d,.5*d,1.1*d],[.15,.13,.17],[.08,.08,.10],[.018,.006,.015],.03,8);L.uKey.value.set(-.5,.65,.7).normalize();o.sfondo=[.011,.004,.010];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(0,-.40,1.0),en);mira.lerp(V(0,-.45,.2),ss(3.05,3.45,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:.05)*sin(b*2.1));scossa(cam,t,.006*p+(fin?0:.02*dopo(b,2.05,6)));
  }}}

// ---------- la rotella che si srotola
function rotella(){
  const {S,L,cam,m,s}=nuova(),ro=s(5600),pa=s(1500),zu=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),sr=ss(.35,1.6,b);L.uTime.value=t;const N=700,Lg=40,r0=.16,pas=.155/TAU*1.55;let tot=Lg,rest=tot*(1-.62*sr),cx=mix(-.1,-.55,sr),cy=.35,rot=b*1.2+sr*9;
    const th=l=>(-r0+Math.sqrt(r0*r0+2*pas*l))/pas,thM=th(rest),rM=r0+pas*thM;for(let i=0;i<N;i++){const l=i/N*tot;let x,y,z=0,nx,ny;if(l<rest){const q=th(l),r=r0+pas*q,a=q-thM+PI/2*3;x=cx+cos(a)*r;y=cy+sin(a)*r;nx=cos(a);ny=sin(a)}else{const d=(l-rest);x=cx+d*.42;y=cy-rM+.16*sin(d*1.3-t*6)*Math.min(1,d*.3);z=d*.03;nx=0;ny=-1}for(let j=0;j<8;j++){const k=j%4,w=j>>2;const C=j==0||j==7?[.20,.17,.27]:NER;ro.put(x+nx*(w-.5)*.10,y+ny*(w-.5)*.10,z+(k-1.5)*.105,.112,...C,.0,0,Math.atan2(ny,nx),.7)}}
    ro.fine();palla(zu,500,cx,cy,.05,.17,i=>ROS,.25);zu.fine();piano(pa,-1.75,(i,j)=>(i+j)%2?[.34,.06,.18]:[.13,.05,.10]);pa.fine();base_(L,o);luci4(L,[1.8+p,1.3,1.5]);L.uKey.value.set(-.3,.6,.9).normalize();
    giro(cam,mix(-.45,.45,b/2),mix(16.5,14.6,out(0,.9,b)),mix(-.6,1.2,b/2),[0,.05],mix(.12,-.12,b/2));entra(cam,en,[-.5,.4,1.4],[-.5,.35,0]);scossa(cam,t,.010*p);o.fuoco=Math.max(.7,cam.position.length()-.4);taglio(o,b,en,ROS,MEN);
  }}}

// ---------- la maschera: si finge un ormone
function maschera(){
  const {S,L,cam,m,s}=nuova(),ma=m('maschera'),pl=s(900),te=s(2600),lu=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,en=inn(1.78,2,b),k=out(.3,q0,b,3),u=dopo(b,q0,5);L.uTime.value=t;const gi=b<q0?(1-k)*5:.25*sin((b-q0)*5);
    // pallina nera di glicirrizina che si mette la maschera
    palla(pl,900,0,.15+.04*sin(t*5),-.15,1.0+.05*u,(x,y,z,i)=>i%9==0?ROS:[.07,.06,.09],0);pl.fine();ma.position.set(mix(3.4,0,k),.15+.04*sin(t*5)+1.2*(1-k)*sin(k*PI),mix(2.5,.55,k));ma.rotation.set(.05*sin(t*3),gi,.10*sin(b*6)*k);ma.scale.setScalar(1.05*(1+.08*u));
    // sipario
    for(let i=0;i<2600;i++){const l=i%2?1:-1,x=i%2?(i>>1)%26:(i>>1)%26,y=(i>>1)/26|0,ap=mix(.35,1,out(0,.6,b)),X=l*(mix(.1,1.5,ap)+x*.13*mix(1,.72,ap)),z=-1.9+.20*sin(x*1.5+y*.04+t);te.put(X,3.1-y*.135,z,.15,...(x%6<1?[.65,.35,.06]:[.52,.04,.13]),0,0,0)}te.fine();for(let i=0;i<700;i++){const a=i/700*TAU,r=1.75+.1*(i%3);lu.put(cos(a)*r,.15+sin(a)*r*1.08,-1.5,i%7==0?.085:0,...GIA,(Math.floor(i/7+t*14)%3==0?2.2:.4),0,0)}lu.fine();
    base_(L,o);luci4(L,[2.0,1.6,1.3],2.2);punto(L,3,[0,3,-.6],[2.4,1.2,.8],3);
    giro(cam,mix(.40,-.40,b/2),mix(16.5,13.8,out(0,1,b)),mix(1.2,-.3,b/2),[0,.1],mix(-.10,.10,b/2));entra(cam,en,[.42,.45,1.7],[.42,.4,0]);scossa(cam,t,.008*p+.06*u);o.fuoco=Math.max(.7,cam.position.length()-.9);taglio(o,b,en,GIA,ROS);
  }}}

// ---------- la spugna che si gonfia
function spugna(){
  const {S,L,cam,m,s}=nuova(),sp=m('spugna'),ac=s(1800),sa=s(900),pa=s(1500),go=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),k=mix(.52,1.32,ss(.15,1.55,b))+.05*p*(b<1.6?1:0);L.uTime.value=t;sp.position.set(0,-.05,0);sp.rotation.set(.12,.5+.5*sin(b*1.7),.06*sin(b*4));sp.scale.set(k*(1+.04*sin(t*7)),k*(1-.04*sin(t*7)),k);sp.u.uTinta.value.set(.15,.50,.85);sp.u.uTintaK.value=.42*ss(.2,1.5,b);
    for(let i=0;i<1800;i++){const a=hash(i)*TAU,w=hash(i*3)*2-1,f=(hash(i*5)+t*.9)%1,r=mix(4.2,.5*k,f),q=Math.sqrt(1-w*w);ac.put(sin(a+f*1.2)*q>.35&&i%3?99:cos(a+f*1.2)*q*r,w*r*1.1,sin(a+f*1.2)*q*r*.8,.085*sin(f*PI)*(1-ss(1.5,1.7,b)*.7),...ACQ,.45,t+i,i)}ac.fine();for(let i=0;i<900;i++){const a=hash(i*7)*TAU,w=hash(i*11)*2-1,f=(hash(i*13)+t*.7)%1,r=mix(4.5,.5*k,f),q=Math.sqrt(1-w*w);sa.put(cos(a-f)*q*r,w*r,sin(a-f)*q*r*.8,i%2?0:.075*sin(f*PI),...BIA,.5,f*6,i)}sa.fine();
    for(let i=0;i<500;i++){const f=(hash(i)+t*1.1)%1;go.put((hash(i*3)-.5)*2*k,-.6*k-1.3*f*f,(hash(i*5)-.5)*1.1*k,.05*ss(1.1,1.5,b),...ACQ,.5,0,0,2)}go.fine();piano(pa,-1.78,(i,j,x,z)=>[.06,.13,.20].map(v=>v*(.7+.5*hash(i*3+j*7))+.10*Math.exp(-Math.hypot(x,z)*.7)*ss(.9,1.6,b)));pa.fine();
    base_(L,o);luci4(L,[1.3,1.4,1.5]);punto(L,0,[-2.5,2,2.6],[.7,1.5,2.8],2.8);
    giro(cam,mix(.4,-.4,b/2),mix(16.5,14.6,out(0,.9,b)),mix(-.4,1.7,b/2),[0,-.05],mix(-.12,.12,b/2));entra(cam,en,[0,.2,1.9],[0,.0,0]);scossa(cam,t,.008*p);o.fuoco=Math.max(.7,cam.position.length()-1);taglio(o,b,en,ACQ,BIA);
  }}}

// ---------- la camera d'aria pompata fino al bozzo
function gomma(){
  const {S,L,cam,m,s}=nuova(),po=m('pompa'),st=m('stantuffo'),go=s(5200),tu=s(700),pa=s(1500),sc=s(700);po.position.set(1.15,-.55,.9);po.scale.setScalar(1.0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.82,2,b),q=cl(b*4%1),col=Math.pow(1-Math.abs(2*((b*2)%1)-1),.8),n=ss(0,1.8,b),r=mix(.16,.40,n)+.05*p*n,R=1.18,bz=ss(.8,1.8,b);L.uTime.value=t;st.position.set(1.15,.72+.62*(1-col),.9);
    for(let i=0;i<5200;i++){const u=(i%130)/130*TAU,v=(i/130|0)/40*TAU,g=Math.exp(-Math.pow(((u-2.2+TAU)%TAU>PI?(u-2.2+TAU)%TAU-TAU:(u-2.2+TAU)%TAU)/.42,2)),rr=r*(1+1.0*g*bz)*(1+.03*sin(t*40)*bz),x=cos(u)*(R+cos(v)*rr),y=sin(u)*(R+cos(v)*rr),st_=Math.abs(cos(v))>.0&&((i%130)%10<1);go.put(x-.25,y+.25,sin(v)*rr,mix(.062,.095,n)*(1+.7*g*bz),...(g*bz>.3?[mix(.20,1,g*bz),.10,.20]:st_?[.20,.18,.26]:[.085,.075,.11]),g*bz*.35,0,i)}go.fine();
    for(let i=0;i<700;i++){const q=i/700,X=mix(1.15,-.25+R*cos(-.9)*1.0,q),Y=mix(-1.35,.25+R*sin(-.9),q)-.25*sin(q*PI),Z=mix(.9,0,q);tu.put(X,Y,Z,.085*(1+.6*Math.exp(-Math.pow((q-((b*2)%1))*9,2))),...MEN.map(v=>v*.8),.06,0,0)}tu.fine();for(let i=0;i<700;i++){const f=(hash(i)+t*1.6)%1,a=2.2+(hash(i*3)-.5)*.8;sc.put(-.25+cos(a)*(R+.7+1.4*f),.25+sin(a)*(R+.7+1.4*f),(hash(i*5)-.5)*.5,.05*(1-f)*ss(1.1,1.6,b),1,.35,.3,1.6*(1-f),t,i)}sc.fine();piano(pa,-1.70,(i,j)=>(i+j)%2?[.16,.15,.20]:[.09,.08,.12]);pa.fine();
    base_(L,o);luci4(L,[1.8+bz,1.1,1.2],2);giro(cam,mix(-.38,.38,b/2),mix(17,14.6,out(0,.9,b)),mix(.2,1.5,b/2),[0,.05],mix(.12,-.12,b/2));entra(cam,en,[-.9,1.3,1.9],[-1.0,1.25,0]);scossa(cam,t,.010*p+.035*bz);o.fuoco=Math.max(.7,cam.position.length()-.5);taglio(o,b,en,ROS,GIA);
  }}}

// ---------- le banane cadono nella botola: il potassio se ne va
function banane(){
  const {S,L,cam,m,s}=nuova(),N=9,B=[...Array(N)].map(()=>m('banana')),pa=s(2400),bu=s(900),K=s(700);const KK=['#..#','#.#.','##..','#.#.','#..#'];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),ap=out(.3,.55,b,3);L.uTime.value=t;B.forEach((x,i)=>{const t0=.42+i*.125,f=(b-t0)*BAR,c=i%3-1,r=i/3|0,X=c*.95+.25*(r%2),Y=-1.10+r*.58,g=f>0?f*f*9:0;x.position.set(mix(X,X*.35,ss(0,.35,f)),Y-g+.02*sin(t*9+i)*(f<0?ap:0),.15*(i%2)+.3);x.rotation.set(f>0?f*5:0,(hash(i)-.5)*.7,(hash(i*3)-.5)*.5+(f>0?f*4*(i%2?1:-1):0));x.scale.setScalar(.95);x.visible=x.position.y>-2.7});
    for(let i=0;i<2400;i++){const x=(i%48-23.5)*.24,z=3.4-(i/48|0)*.24,d=Math.max(Math.abs(x)/1.0,Math.abs(z-.3)/.62),bo=d<1.75*ap;pa.put(x,-1.55-(bo?0:0),z,bo?0:.233,...(d<2.1*1&&d>1.0&&ap>.2?[.75,.55,.10]:(i%48+(i/48|0))%2?[.20,.08,.17]:[.11,.05,.10]),0,0,1,.9)}pa.fine();
    for(let i=0;i<900;i++){if(i%18>5)continue;const y=-1.7-(i%18)*.22,a=(i/18|0)/50*TAU,w=1.9*ap;bu.put(Math.max(-1,Math.min(1,cos(a)*1.4))*w*.95,y,.3+Math.max(-1,Math.min(1,sin(a)*1.4))*w*.60,.17,...ROS.map(v=>v*Math.exp(-(i%18)*.18)),.55*Math.exp(-(i%18)*.15),0,0)}bu.fine();
    const n=1-cl((b-.42)/1.1);pixel(KK,(x,y)=>{for(let d=0;d<2;d++)K.put(-.25+x*.25,1.55+y*.25,-.6-d*.2,.24,...(y/2.5+.5<n*1.2-.1?GIA:[.16,.13,.18]),y/2.5+.5<n*1.2-.1?.7+.5*p:.0,0,0)});for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(i==1||j==1)K.put(.75+(i-1)*.15,2.0+(j-1)*.15,-.6,.145,...(n>.9?GIA:[.16,.13,.18]),n>.9?.8:0,0,0);K.fine();
    base_(L,o);luci4(L,[1.9,1.5,.9],2.1);punto(L,3,[0,-2.3,.4],[2.6,.5,1.3],2);
    giro(cam,mix(.35,-.35,b/2),mix(17,15,out(0,.9,b)),mix(3.2,5.2,b/2),[0,-.05],mix(-.10,.10,b/2));entra(cam,en,[0,.4,1.0],[0,-3,.3]);scossa(cam,t,.008*p+.02*ap*(b<1.6?1:0));o.fuoco=Math.max(.7,cam.position.length()-.6);taglio(o,b,en,GIA,[.02,.01,.02]);
  }}}

// ---------- il pendolo di Newton perde il ritmo e si ferma
function pendolo(){
  const {S,L,cam,m,s}=nuova(),N=5,B=[...Array(N)].map(()=>m('sfera')),te=s(1500),fr=s(900),pa=s(1500),on=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,fe=b>=q0,en=inn(2.84,3,b),ca=ss(.8,1.6,b);L.uTime.value=t;const H=1.95,Y=1.65;let colp=0;
    B.forEach((x,i)=>{let a=0;const X=(i-2)*.735;if(!fe){const q=(b*2)%1*2,ar=.95;const reg=i==0?(q<1?-sin(q*PI)*ar:0):i==4?(q>=1?sin((q-1)*PI)*ar:0):0,caos=(sin(t*(5+i*1.7)+i*2)*.34+sin(t*(8.3-i)+i)*.20);a=mix(reg,caos,ca)}else a=.10*Math.exp(-(b-q0)*3)*sin(t*9+i);x.position.set(X+sin(a)*H,Y-cos(a)*H,0);x.rotation.set(0,0,a);x.scale.setScalar(1);x.u.uTinta.value.set(.08,.06,.10);x.u.uTintaK.value=fe?.55:0;for(const l of [-1,1])for(let k=0;k<50;k++){const q=k/50;te.put(mix(X,X+sin(a)*(H-.42),q),mix(Y,Y-cos(a)*(H-.42),q),l*.55*(1-q),.028,...BIA,.25,0,0)}});te.fine();
    colp=!fe&&ca<.3?Math.exp(-((b*4)%2%1)*6):0;for(let i=0;i<900;i++){const l=i%2?1:-1,k=i>>1;let x,y,z=l*.55;if(k<250){x=mix(-2.1,2.1,k/250);y=Y}else if(k<350){x=-2.1;y=mix(Y,-1.55,(k-250)/100)}else{x=2.1;y=mix(Y,-1.55,(k-350)/100)}fr.put(x,y,z,.11,...ROS.map(v=>v*.75),.04,0,0)}fr.fine();
    for(let i=0;i<900;i++){const g_=((i%3)/3+b*2)%1,a=i/900*TAU*3,r=.6+3.4*g_;on.put(cos(a)*r,-.3+sin(a)*r,-.9,fe?0:.045*(1-g_),...(ca>.5?ROS:MEN),1.0*(1-g_),0,0)}on.fine();piano(pa,-1.68,(i,j)=>(i+j)%2?[.12,.17,.18]:[.07,.07,.10]);pa.fine();
    const k=fe?.42:1;base_(L,o,k);luci4(L,[1.5*k,1.3*k,1.4*k],2);for(let i=0;i<4;i++)L.uPC.value[i].multiplyScalar?.(fe?.55:1);
    giro(cam,mix(-.5,.4,b/3),mix(17.5,15.6,out(0,1.2,b))-1.2*ss(1.9,3,b),mix(-.8,1.4,b/3),[0,.0],mix(.10,-.06,b/3)+.10*ca*sin(t*3)*(fe?Math.exp(-(b-q0)*3):1));entra(cam,en,[0,-.3,1.6],[0,-.3,0]);scossa(cam,t,.010*colp+.03*ca*(fe?0:1)+.10*dopo(b,q0,6));o.fuoco=Math.max(.7,cam.position.length()-.4);o.aberr=.004+.012*ca*(fe?0:1);taglio(o,b,en,MEN,[.02,.01,.02]);
  }}}

// ---------- il calendario: due settimane che volano via
function calendario(){
  const {S,L,cam,m,s}=nuova(),fo=s(5400),ba=s(900),pa=s(1500);const F={0:['###','#.#','#.#','#.#','###'],1:['.#.','##.','.#.','.#.','###'],2:['##.','..#','.#.','#..','###'],3:['##.','..#','.#.','..#','##.'],4:['#.#','#.#','###','..#','..#'],5:['###','#..','##.','..#','##.'],6:['.##','#..','###','#.#','###'],7:['###','..#','.#.','.#.','.#.'],8:['###','#.#','###','#.#','###'],9:['###','#.#','###','..#','##.']};
  const pag=(n,X,Y,Z,rx,rz,k,passo)=>{const ds=[...String(n)],W=ds.length*4-1;for(let j=0;j<26;j+=passo)for(let i=0;i<24;i+=passo){const gx=Math.floor((i-(24-W*2)/2)/2),gy=Math.floor((19-j)/3);let on=false;const d=Math.floor(gx/4),c=((gx%4)+4)%4;if(gx>=0&&d<ds.length&&c<3&&gy>=0&&gy<5)on=F[ds[d]][gy][c]=='#';const x=(i-11.5)*.088*k,y0=(j-25)*.088*k,y=y0*cos(rx),z=-y0*sin(rx)+.25*rx*Math.pow(y0,2)*.3;fo.put(X+x*cos(rz)-y*sin(rz),Y+x*sin(rz)+y*cos(rz),Z+z,.088*k*passo,...(j>21?ROS:on?NER:[.90,.88,.86]),.03,0,0,.6)}};
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.82,2,b),q=Math.max(0,(b-.12)/.105),n=Math.min(14,1+Math.floor(q)),f=q-Math.floor(q);L.uTime.value=t;pag(n,0,1.35,.02,.03*sin(t*9),0,1,1);for(let k=0;k<5;k++){const v=n-1-k,ff=(f+k)*.105*BAR*3.2;if(v<1||q-(v)>5)continue;const e=(q-v)*.105*BAR;if(e<=0||e>1)continue;pag(v,(v%2?1:-1)*3.6*e,1.35+1.6*e-3.5*e*e,.3+2.6*e,2.4*e*3,(v%2?-1:1)*2.2*e,1,2)}fo.fine();
    for(let i=0;i<900;i++){const x=(i%30-14.5)*.085,y=(i/30|0)*.085;ba.put(x,-1.05+y,-.10,.084,...[.28,.05,.14],0,0,0)}for(let i=0;i<0;i++);ba.fine();piano(pa,-1.70,(i,j)=>[.17,.10,.15].map(v=>v*(.7+.5*hash(i*3+j*7))));pa.fine();
    base_(L,o);luci4(L,[1.5,1.4,1.4],2.1);const fin=n==14;if(fin)punto(L,2,[0,.3,2.3],[2.6,.7,1.0],2.1);giro(cam,mix(.38,-.38,b/2),mix(16.5,13.8,out(0,1,b)),mix(.9,-.3,b/2),[0,.1],mix(-.10,.10,b/2));entra(cam,en,[0,.2,1.5],[0,.2,0]);scossa(cam,t,.008*p+(n<14?.02:0)+.08*dopo(b,1.49,7));o.fuoco=Math.max(.7,cam.position.length()-.2);taglio(o,b,en,BIA,ROS);
  }}}

// ---------- il misirizzi: se smetti, torni dritto
function misirizzi(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),mi=m('misirizzi',G),pa=s(1500),co=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),A=1.25*Math.exp(-b*1.5)*cos(b*PI*2.5);L.uTime.value=t;G.position.set(-A*.95,-.72,0);mi.rotation.set(.05*sin(b*5)*Math.exp(-b),.25*sin(b*1.5),A);mi.scale.setScalar(.98);const k=ss(1.0,1.5,b);for(let i=0;i<700;i++){const f=(hash(i)+t*.35)%1;co.put((hash(i*3)-.5)*6,3.6-5.4*f,(hash(i*5)-.5)*3-.6,.06*k,...[MEN,ROS,GIA][i%3],.25,t*4+i,i)}co.fine();
    piano(pa,-1.70,(i,j,x,z)=>Math.floor(Math.hypot(x,z)*1.6)%2?[.10,.28,.24]:[.20,.06,.13]);pa.fine();base_(L,o);luci4(L,[1.5,1.5,1.4],2);
    giro(cam,mix(-.35,.35,b/2),mix(16.5,14,out(0,1,b)),mix(.3,1.5,b/2),[0,-.1],mix(.14,-.02,b/2));scossa(cam,t,.008*p);o.fuoco=cam.position.length()-.9;taglio(o,b,0,MEN,[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,rotella()],[6,8,maschera()],[8,10,spugna()],[10,12,gomma()],[12,14,banane()],[14,17,pendolo()],[17,19,calendario()],[19,21,misirizzi()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
