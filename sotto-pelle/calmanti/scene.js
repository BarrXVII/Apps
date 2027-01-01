// Il video su calmante e alcol: due mani sullo stesso interruttore, e la luce che si abbassa. 168 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=168,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const PET=[.06,.42,.40],AMB=[1,.60,.14],CRE=[1,.92,.76],ROS=[1,.14,.13],BLU=[.16,.42,1],NOT=[.02,.05,.06];
const base_=(L,o,k=1)=>{luce(L,[1.15*k,1.05*k,.90*k],[.3*k,1.5*k,1.4*k],[.15,.16,.16],[.08,.09,.09],[.007,.020,.022],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.005,.014,.016]};
const N3={'1':['.#.','##.','.#.','.#.','###'],'2':['##.','..#','.#.','#..','###'],'+':['...','.#.','###','.#.','...'],'=':['...','###','...','###','...'],'0':['###','#.#','#.#','#.#','###'],'?':['##.','..#','.#.','...','.#.'],'3':['##.','..#','.#.','..#','##.'],'7':['###','..#','.#.','.#.','.#.'],'9':['###','#.#','###','..#','###']};

function lei(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),oc=m('occhiali',te),ma=m('maglia',col),pa=s(1500),lam=s(1400),po=s(140),pi=s(900);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);ma.position.set(0,.80,.15);
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,lu=1;
    if(!fin){ // calma, sorride; poi la luce cala e lei si spegne con lei
      const so=ss(1.25,2.3,b),sc=b>1.25&&b<1.6?(sin(t*45)>0?.4:0):0;lu=mix(1,.42,so)-sc;e=faccia_(['felice',.55*(1-so)],['sonno',so*.95]);e.hair=0;if(so<.1)e.open=.85;if(Math.abs(b-.9)<.06)e.open=.1;e.jaw=.04+.05*so;e.gx=.25*sin(b*2);
      rx=mix(-.05,.16,so);ry=-.28+.36*ss(.3,3.2,b);rz=.05*sin(b*PI/2)+.12*so;en=inn(3.1,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.2,ss(.5,3.2,b)),vic),mix(.1,.05,vic),mix(2.9,mix(8.6,7.2,ss(.5,3.1,b))-.5*back(1.25,1.4,b)*(1-ss(1.8,2.5,b)),vic));mira=V(0,mix(.1,.05,vic),.3);o.fuoco=mix(pos.z-.8,.5,en);o.radiale=.22*(1-out(0,.4,b))+.40*en;o.aberr=.004+.006*p;o.su=250*(1-en);
    }else{ // due scatti d'interruttore: il secondo spegne tutto
      const k1=ss(1.5,1.56,b),k2=ss(2.25,2.31,b);lu=mix(mix(.85,.38,k1),.05,k2);e=faccia_(['felice',.3*(1-k1)],['sonno',k1*(1-k2)],['dorme',k2]);e.hair=0;if(b<1.45)e.open=.80;e.jaw=.04+.07*k2;e.gx=.15*sin(b*2);rx=mix(0,mix(.10,.30,ss(2.25,3.0,b)),k1);ry=mix(.16,-.10,b/4);rz=mix(.03,.18,ss(1.5,3.2,b));const z=mix(3.0,8.1,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(.5,-.25,b/4),.02,z);mira=V(0,0,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.28,.46,.52);u.uPelle.value.set(.70,.38,.34);col.rotation.set(rx,ry,rz);ma.rotation.set(-rx*.8,-ry*.6,-rz*.7);te.scale.setScalar(1+.012*p*lu);oc.position.y=-.05*ss(.1,.3,rx);
    for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34,k=(Math.abs((x%6)-3)+Math.abs((y%8)-4)*.75)<1.6,g_=.35+1.2*lu*Math.exp(-Math.hypot(X-1.75,Y-1.15)*.8);pa.put(X,Y,-3.6,.355,...(k?[.34,.24,.09]:[.05,.17,.16]).map(v=>v*g_),0,0,1,.9)}pa.fine();
    for(let i=0;i<1400;i++){if(i<1000){const c=i%40,l=i/40|0,a=c/40*TAU,q=l/25;lam.put(1.75+cos(a)*mix(.34,.62,1-q),.95+q*.62,-2.3+sin(a)*mix(.34,.62,1-q),.072,...AMB,.12+1.1*lu,0,a)}else{const q=(i-1000)/400;lam.put(1.75+(hash(i)-.5)*.10,mix(-3,.95,q),-2.3+(hash(i*3)-.5)*.10,.07,.30,.20,.10,.02)}}lam.fine();pulviscolo(po,140,t,[1,.85,.6]);po.fine();for(let i=0;i<900;i++){const f=(hash(i)+t*1.3)%1;pi.put((hash(i*3)-.5)*6,3.4-6.8*f,-3.1,0,0,0,0)}pi.fine();
    const l=Math.max(.03,lu);punto(L,0,[1.75,1.1,-1.4],[3.0*l,1.7*l,.55*l],2.5);punto(L,1,[-2.1,1.0,-1.5],[.15,.9*(.4+.6*l),.95*(.4+.6*l)],2.3);punto(L,2,[1.4,.7,2.0],[1.9*l,1.3*l,.7*l],1.7);punto(L,3,[-2.1,-.3,2],[.15,.55,.60],1.9);const K=mix(.34,1,l);luce(L,[1.05*K,.98*K,.90*K],[.25,1.0,1.0],[.12*K+.04,.13*K+.05,.13*K+.06],[.06,.07,.07],[.006,.014,.015],.03,8);L.uKey.value.set(.45,.65,.7).normalize();o.sfondo=[.004,.010,.011];
    cam.position.copy(pos);if(en>0){const Y=-.42;cam.position.lerp(V(.10,Y+.05,1.0),en);mira.lerp(V(.05,Y,.3),ss(3.05,3.45,b))}cam.lookAt(mira);cam.rotateZ((fin?.02:-.03)*sin(b*2.1)+(fin?0:.06*ss(1.5,3,b)));scossa(cam,t,.004*p*lu+(fin?.02*(dopo(b,1.5,12)+dopo(b,2.25,12)):0));
  }}}

// ---------- due martelli sullo stesso pulsante
function pulsante(){
  const {S,L,cam,m,s}=nuova(),bp=m('base_pul'),ta=m('tasto'),A=m('mart_a'),B_=m('mart_b'),pa=s(1500),sc=s(900),on=s(700);bp.position.set(0,-.95,0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q1=.5,q2=1,en=inn(1.78,2,b),u1=dopo(b,q1,5),u2=dopo(b,q2,4),sp=b>=q2?1:0;L.uTime.value=t;const gi=.13*ss(q1,q1+.03,b)+.15*ss(q2,q2+.03,b);ta.position.set(0,-.72-gi,0);ta.rotation.set(0,0,0);ta.u.uEmis.value=sp?0:.15+.25*p;ta.u.uTinta.value.set(.10,.03,.03);ta.u.uTintaK.value=.45*ss(q1,q1+.05,b)*.5+.5*sp;
    const mv=(x,l,q)=>{const sw=b<q?mix(.35,1.35,ss(q-.45,q-.15,b))*(1-inn(q-.14,q,b,3)):.0+.35*dopo(b,q+.02,3)*Math.abs(sin((b-q)*14));const px=l*2.3,py=1.0;x.rotation.set(0,0,l*(1.05-sw*1.0));const r=1.85,a=l*(1.05-sw);x.position.set(px-sin(a)*r*1.0*1,py-.02-cos(a)*r*1+.62-gi*.8+(b<q?0:0),.15);x.scale.setScalar(.95)};mv(A,-1,q1);mv(B_,1,q2);A.rotation.z*=-1;B_.rotation.z*=-1;A.position.x=-2.3+Math.abs(sin(A.rotation.z))*1.85;B_.position.x=2.3-Math.abs(sin(B_.rotation.z))*1.85;
    for(let i=0;i<700;i++){const q=i<350?q1:q2,f=(b-q)*BAR,a=i*TAU/350*3,r=1.4+5*f;on.put(cos(a)*r,-1.2+.1*sin(a*9),sin(a)*r,f>0?.07*cl(1-f*1.4):0,...(i<350?CRE:AMB),1.4*cl(1-f*1.4),0,0)}on.fine();schegge(sc,900,(b-(b<q2?q1:q2))*BAR,[0,-.4,.3],[AMB,CRE,ROS],{v:6,g:5,vita:.8,sz:.07,em:1.2});sc.fine();piano(pa,-1.68,(i,j)=>((i+j)%2?[.10,.22,.21]:[.05,.12,.12]),{f:(x,z)=>.12*(u1+u2)*sin(Math.hypot(x,z)*4-t*20)});pa.fine();
    base_(L,o,sp?mix(1,.45,ss(q2,q2+.15,b)):1);const l=sp?.35:1;punto(L,0,[-2.5,2,2.6],[2.4*l,1.6*l,.8*l],2.8);punto(L,1,[2.5,.8,2.6],[.5*l,1.7*l,1.6*l],2.6);punto(L,2,[0,.1,1.5],[2.4*(1-sp)+.3,.5,.4],1.9);punto(L,3,[0,1,-2.6],[.3*l,1.4*l,1.4*l],3);
    giro(cam,mix(.35,-.35,b/2),mix(16.5,14.3,out(0,.9,b)),mix(5.0,3.6,b/2),[0,-.2],mix(-.10,.10,b/2));entra(cam,en,[0,1.4,1.0],[0,-.8,0]);scossa(cam,t,.008*p+.09*u1+.15*u2);o.fuoco=Math.max(.7,cam.position.length()-.8);o.radiale=.06*(u1+u2);o.ombra=1-.2*sp;taglio(o,b,en,ROS,[.0,.02,.02]);
  }}}

// ---------- il tabellone: 1+1
function tabellone(){
  const {S,L,cam,m,s}=nuova(),ta=s(3600),pa=s(1500),fa=s(700);const TX='1+1=';
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q1=1,en=inn(1.8,2,b),u=dopo(b,q1,4),gi=b>.55&&b<q1,cif=b<.45?'2':gi?'0123790'[Math.floor(t*22)%7]:'?';L.uTime.value=t;const righe=5,W=23,H=9;
    for(let i=0;i<3600;i++){const x=i%46,y=(i/46|0)%26,f=i/1196|0;if(f>0&&!(x==0||x==45||y==0||y==25)){ta.put(0,0,0,0,0,0,0);continue}let C=[.05,.12,.12],e=.02,bo=x<1||x>44||y<1||y>24;if(bo){const a=(x+y+Math.floor(t*12))%3==0;C=a?AMB:[.35,.22,.08];e=a?1.2:.05}else{const gx=x-3,gy=23-y;const put=(ch,x0,s_,c,em)=>{const i_=Math.floor((gx-x0)/s_),j_=Math.floor((gy-3)/s_);if(i_>=0&&i_<3&&j_>=0&&j_<5&&N3[ch][j_][i_]=='#'){C=c;e=em}};const ap=k=>b>.02+k*.09;if(ap(0))put('1',0,2.6,CRE,.9);if(ap(1))put('+',9.4,2.0,AMB,.9);if(ap(2))put('1',16.5,2.6,CRE,.9);if(ap(3))put('=',25.4,1.9,AMB,.9);if(b>.38)put(cif,32.5,2.7,b<.5?CRE:ROS,(b>=q1?1.15+.5*p:1)*(b>.45&&b<.55?.1:1))}
      ta.put((x-22.5)*.098+(u*.04*sin(t*60+y)),(y-12.5)*.098+.15,f*-.10,.097,...C,e,0,0)}ta.fine();
    for(let i=0;i<700;i++){const l=i%2?1:-1,y=-1.7+(i/2|0)/350*.75;fa.put(l*1.5+(hash(i)-.5)*.14,y,(hash(i*3)-.5)*.14,.09,.26,.28,.30,.02)}fa.fine();piano(pa,-1.72,(i,j,x,z)=>{const g=Math.exp(-Math.hypot(x,z-.6)*.6);return b>=q1?[.06+.5*g,.10+.06*g,.10+.05*g]:[.06+.26*g,.12+.2*g,.11+.1*g]});pa.fine();
    base_(L,o,.8);const R=b>=q1;punto(L,0,[0,.4,2.0],R?[2.4+u,.4,.4]:[1.6,1.3,.7],2.2);punto(L,1,[-2.5,2,2.6],[.4,1.5,1.5],2.8);punto(L,2,[2.5,.2,2.6],[1.8,1.1,.5],2.5);punto(L,3,[0,1,-2.6],[.3,1.4,1.4],3);
    giro(cam,mix(-.50,.42,b/2),mix(17.5,15.6,out(0,.9,b)),mix(-1.2,.8,b/2),[0,-.05],mix(.12,-.08,b/2));entra(cam,en,[1.3,.1,1.4],[1.35,.1,0]);scossa(cam,t,.008*p+.10*u+(gi?.02:0));o.fuoco=Math.max(.7,cam.position.length()-.1);o.radiale=.05*u;taglio(o,b,en,AMB,CRE);
  }}}

// ---------- il robot di latta si scarica
function robot(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),ro=m('robot',G),BR=[m('braccio',G),m('braccio',G)],GA=[m('gamba',G),m('gamba',G)],ch=m('chiave',G),oc=s(200),pa=s(1500),sp_=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),v=Math.pow(1-ss(.1,1.45,b),1.2),fa=34*(Math.min(b,1.45)-Math.min(b,1.45)**2*.33),k=.15+.85*v,gi=ss(1.15,1.55,b),w=sin(fa);L.uTime.value=t;G.position.set(0,-.05+.06*Math.abs(w)*k-.12*gi,0);G.rotation.set(.20*gi,.25*sin(b*2),.07*w*k+.05*gi);ro.rotation.set(0,0,0);
    BR.forEach((x,i)=>{const l=i?1:-1;x.position.set(l*.74,.10,0);x.rotation.set(l*w*.95*k-.15*gi,0,l*.16)});GA.forEach((x,i)=>{const l=i?1:-1;x.position.set(l*.28,-.90,0);x.rotation.set(-l*w*.65*k,0,0)});ch.position.set(.0,-.20,-.62);ch.rotation.set(0,0,-fa*.9);ch.scale.setScalar(1.5);ch.position.x=.0;
    // occhi a lampadina
    G.updateMatrixWorld(true);const q=new THREE.Vector3();for(let i=0;i<200;i++){const l=i%2?1:-1,k_=i>>1,r=.105*Math.sqrt((k_+.5)/100),a=k_*2.4;q.set(l*.19+cos(a)*r,.79+sin(a)*r,.40).applyMatrix4(G.matrixWorld);const ly=sin(a)*r/.105,ch_=ly>1-2*gi*.8;oc.put(q.x,q.y,q.z,.038,...(ch_?[.20,.24,.25]:AMB),ch_?0:(.2+1.8*v)*(b>1.3&&sin(t*40)>0?.3:1),0,G.rotation.y)}oc.fine();
    for(let i=0;i<500;i++){const f=(hash(i)+t*.6)%1;sp_.put((hash(i*3)-.5)*1.2,1.1+1.8*f,(hash(i*5)-.5)*.6,.05*(1-f)*ss(.9,1.3,b)*(i%3?0:1),.55,.62,.62,.1,t+i,i)}sp_.fine();piano(pa,-1.70,(i,j)=>(i+j)%2?[.30,.27,.20]:[.06,.16,.16]);pa.fine();
    base_(L,o,mix(.55,1,v));punto(L,0,[-2.5,2,2.6],[2.5*k,1.6*k,.7*k],2.8);punto(L,1,[2.5,.8,2.6],[.4,1.6*k,1.6*k],2.6);punto(L,2,[0,.6,2.2],[1.8*k,1.3*k,.7*k],1.9);punto(L,3,[0,1,-2.6],[.3,1.3,1.4],3);
    giro(cam,mix(.55,-.35,b/2),mix(16.5,14,out(0,.9,b)),mix(.2,1.3,b/2),[0,.0],mix(-.12,.10,b/2));entra(cam,en,[0,.6,1.7],[0,.6,0]);scossa(cam,t,.010*p*v);o.fuoco=Math.max(.7,cam.position.length()-.7);o.ombra=1-.15*gi;taglio(o,b,en,CRE,NOT);
  }}}

// ---------- le foto della serata diventano nere una a una
function foto(){
  const {S,L,cam,m,s,g}=nuova(),F=[...Array(6)].map(()=>{const G=g();return G}),fo=s(5200),fi=s(500),mo=s(300),mu=s(1500);
  const DI=[(x,y)=>Math.hypot(x,y+.02)<.30?(Math.abs(y+.12+.5*x*x-.02)<.05&&Math.abs(x)<.18||Math.hypot(Math.abs(x)-.11,y-.08)<.05?[.1,.08,.06]:[1,.78,.2]):[.16,.55,.60],(x,y)=>y<-.12?[.10,.22,.30]:Math.hypot(x,y+.05)<.22?[1,.55,.2]:[.95,.35-.3*y,.35],(x,y)=>{const X=Math.abs(x),Y=y+.03;return (X*X+Math.pow(1.15*Y-Math.sqrt(X)*.42,2)<.075)?[1,.2,.3]:[.98,.86,.80]},(x,y)=>Math.abs(x)<.06+.16*Math.max(0,y+.02)&&y>-.02&&y<.3||(Math.abs(x)<.03&&y>-.26&&y<0)||(Math.abs(y+.27)<.03&&Math.abs(x)<.14)?[.95,.85,.55]:[.25,.12,.40],(x,y)=>{for(const k of [-1,0,1])if(Math.hypot(x-k*.2,y-.04*(k?0:1))<.11)return [.95,.72,.55];return y<-.08&&Math.abs(x)<.33?[[.9,.3,.2],[.2,.6,.4],[.3,.4,.9]][Math.floor((x+.33)/.221)]:[.15,.18,.35]},(x,y)=>(Math.floor((x+y)*9)%2==0&&Math.hypot(x,y)<.34)?[1,.8,.3]:[.10,.30,.28]];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b),T=[.35,.6,.85,1.05,1.2,1.35];L.uTime.value=t;let n=0;
    for(let k=0;k<6;k++){const c=k%2,r=k/2|0,X=c?.98:-.98,Y=1.35-r*1.18,az=(c?-1:1)*.08+.10*sin(t*2+k*1.7),q=ss(T[k],T[k]+.14,b),u=dopo(b,T[k],9);for(let j=0;j<29;j++)for(let i=0;i<29;i++){const x=(i-14)*.038,y=(j-14)*.038-.0,cor=Math.abs(x)>.43||y>.44||y<-.36;let C=cor?[.92,.90,.84]:DI[k](x*.95,(y-.04)*.95);if(!cor){const ma=hash(i*3.1+j*7.7)*.5+Math.hypot(x,y)*.6;const br=q>ma*.9;C=br?[.018,.018,.022]:C.map(v=>v*.95);}const xx=x*cos(az)-y*sin(az),yy=x*sin(az)+y*cos(az);fo.put(X+xx,Y+yy-.45*0,.15+.18*u+.06*sin(t*2+k)*(y-.5),.0395,...C,cor?.02:.10*(1-q),0,0);n++}}fo.fine();
    for(let i=0;i<500;i++){const l=i%3,x=((i/3|0)/166-.5)*5;fi.put(x,1.95-l*1.18-.10*cos(x*1.1)+.02*sin(t*2+l),.12,.05,.50,.36,.18,0)}fi.fine();for(let i=0;i<300;i++){const k=i%6;mo.put((k%2?.98:-.98)+(hash(i)-.5)*.07,1.90-(k/2|0)*1.18+(hash(i*3)-.5)*.20,.20+(hash(i*5)-.5)*.1,.05,...AMB,.05)}mo.fine();
    for(let y=0;y<50;y++)for(let x=0;x<30;x++)mu.put((x-14.5)*.36,(y-24.5)*.30,-1.0,.33,...(x%5==0?[.16,.10,.05]:[.10,.065,.035]).map(v=>v*(.8+.4*hash(y*3+x*7))),0,0,.0,1);mu.fine();
    const sp=ss(.3,1.5,b);base_(L,o,mix(1,.45,sp));const l=mix(1,.25,sp);punto(L,0,[-1.8,1.8,2.4],[2.4*l,1.5*l,.6*l],2.6);punto(L,1,[1.9,-.6,2.4],[.5*l,1.5*l,1.5*l],2.5);punto(L,2,[0,.5,2.2],[1.5*l,1.2*l,.9*l],2);punto(L,3,[0,-1.4,1.6],[.2,.7,.75],2.2);
    giro(cam,mix(-.42,.42,b/2),mix(16,14.8,out(0,.9,b)),mix(.6,-.6,b/2),[0,.15],mix(.10,-.10,b/2));entra(cam,en,[.95,-.95,1.3],[.98,-1.0,0]);scossa(cam,t,.006*p+.02*Math.max(...T.map(q=>dopo(b,q,12))));o.fuoco=Math.max(.7,cam.position.length()-.2);taglio(o,b,en,CRE,[.0,.0,.0]);
  }}}

// ---------- la trottola perde l'equilibrio
function trottola(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),tr=m('trottola',G),pa=s(1500),sc=s(900),sp=s(500);tr.position.set(0,1.28,0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.35,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),en=inn(1.8,2,b),ba=Math.pow(cl(b/q0),2.4)*.85,a=t*(8-3*cl(b/q0)),rt=on?0:0;L.uTime.value=t;G.rotation.order='YXZ';if(!on){G.rotation.set(ba,a,0);tr.rotation.set(0,t*(26-14*b)-a,0);G.position.set(.3*sin(b*3),-1.55,.2*cos(b*3))}else{const ro=(1-Math.exp(-f*2))*.9,z=mix(.85,1.42,back(0,.18,f));G.rotation.set(z,.5+ro,0);G.position.set(.3*sin(q0*3)-.55*(1-Math.exp(-f*2)),-1.55+.35*(z-.85)/.57,.1);tr.rotation.set(0,-ro*3,0)}G.scale.setScalar(1.08);
    schegge(sc,900,f,[.5,-1.4,.4],[CRE,PET,AMB],{v:4,g:4,vita:.8,sz:.06,em:.3});sc.fine();for(let i=0;i<500;i++){const q=(hash(i)+t*2)%1,w=a+hash(i*3)*6,r=.15+1.3*q;sp.put(G.position.x+cos(w)*r,-1.5+.35*q,G.position.z+sin(w)*r,on?0:.035*(1-q),...AMB,2*(1-q),0,0)}sp.fine();
    piano(pa,-1.70,(i,j,x,z)=>{const r=Math.hypot(x,z),k=Math.floor(r*2.2)%2;return k?[.07,.20,.19]:[.26,.20,.10]},{f:(x,z)=>.12*u*sin(Math.hypot(x,z)*4-f*20)});pa.fine();
    base_(L,o);punto(L,0,[-2.5,2,2.6],[2.4,1.6,.7],2.8);punto(L,1,[2.5,.8,2.6],[.4,1.7,1.6],2.6);punto(L,2,[0,.2,2.4],[1.5,1.2,.9],2);punto(L,3,[0,1,-2.6],[.3,1.4,1.4],3);const ub=ss(.3,1.4,b);
    giro(cam,mix(.4,-.4,b/2),mix(16.5,14.2,out(0,.9,b)),mix(2.6,1.2,b/2),[0,-.25],mix(-.05,.05,b/2)+.14*ub*sin(t*2.6));entra(cam,en,[0,-.6,1.8],[0,-1.2,0]);scossa(cam,t,.008*p+.12*u);o.fuoco=Math.max(.7,cam.position.length()-.6);o.aberr=.004+.014*ub;taglio(o,b,en,AMB,CRE);
  }}}

// ---------- il mulino: il respiro rallenta, poi si ferma
function mulino(){
  const {S,L,cam,m,s,g}=nuova(),mu=m('mulino'),G=g(),PA=[0,1,2,3].map(i=>{const x=m('pala',G);x.rotation.set(0,0,i*PI/2);return x}),ve=s(1500),er=s(2600),st=s(260),lu=s(400);mu.position.set(0,-.25,0);G.position.set(0,.73,1.0);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.875,en=inn(2.86,3,b),v=b<q0?Math.pow(1-b/q0,1.1):0,fe=b>=q0,f=(b-q0)*BAR;L.uTime.value=t;const A=b<q0?-7.2*(1-Math.pow(1-b/q0,2.1)):-7.2+.05*Math.exp(-f*2)*sin(f*9);G.rotation.set(0,0,A);G.scale.setScalar(.92);const al=fe?(f<.35?(sin(t*70)>0?.6:.05):0):.35+.65*v*(.8+.2*sin(t*5));mu.u.uEmis.value=0;mu.u.uTinta.value.set(.10,.16,.18);mu.u.uTintaK.value=.55*(1-al);
    for(let i=0;i<400;i++){const k=i%4,[x,y]=[[0,.10],[0,-.40],[-.42,-.15],[.42,-.15]][k],h=i>>2,X=x+((h%10)-4.5)*.026,Y=y+((h/10|0)-4.5)*.032,R=.86-.15*(Y+.25+1.5),Z=Math.sqrt(Math.max(.01,R*R-X*X))+.03;lu.put(X,Y,Z,.036,...AMB,1.6*al,0,Math.atan2(X,Z))}lu.fine();
    for(let i=0;i<1500;i++){const l=i%30,k=i/30|0,q=(hash(l)+t*.42*v+b*.25*v)%1,y=(hash(l*3)-.5)*4.6+.4,x=mix(-5,5,q)+k*.055,z=(hash(l*5)-.5)*3+.6;ve.put(x,y+.22*sin(x*1.4+l),z,.035*sin(k/50*PI)*v,.75,1,.96,.8,0,0,2)}ve.fine();
    for(let i=0;i<2600;i++){const x=(hash(i)-.5)*11,z=3-hash(i*3)*9,h=.25+.35*hash(i*5),y=-1.85+.18*sin(x*.9+z*.6);er.put(x+.18*v*sin(t*5+x*2),y+h*.3,z,.11,...[.06,.24,.16].map(c=>c*(.6+.8*hash(i*7))*(.45+.55*al)),0,0,hash(i)*3,h*4)}er.fine();for(let i=0;i<260;i++)st.put((hash(i)-.5)*14,hash(i*3)*9-1,-9,.045+.05*hash(i*5),.8,.95,1,(fe?1.3:.45)+.4*sin(t*3+i));st.fine();
    base_(L,o,mix(.32,1,al));punto(L,0,[-2.5,2,2.6],[2.0*al,1.5*al+.1,.8*al+.15],2.8);punto(L,1,[2.5,.8,2.6],[.3*al,1.5*al+.25,1.5*al+.35],2.6);punto(L,2,[0,-.3,2.2],[2.2*al,1.3*al+.05,.4*al+.08],1.9);punto(L,3,[0,2,-2.6],[.15,.8,1.0],3);if(fe){o.sfondo=[.004,.010,.016]}
    giro(cam,mix(-.55,.30,b/3),mix(17,15.2,out(0,1.2,b))-1.5*ss(1.9,3,b),mix(-1.2,.6,b/3),[0,.0],mix(.14,-.05,b/3));entra(cam,en,[0,.4,2.0],[0,.3,0]);scossa(cam,t,.008*p*v+.02*dopo(b,q0,8));o.fuoco=Math.max(.7,cam.position.length()-.8);o.ombra=1-.25*(fe?ss(0,.5,f):0);taglio(o,b,en,CRE,BLU);
  }}}

// ---------- l'ambulanza
function ambulanza(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),am=m('ambulanza',G),st=s(1700),la=s(700),fa=s(900),pi=s(1100);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),l=Math.floor(b*8)%2,ar=out(0,.5,b,3);L.uTime.value=t;G.position.set(.18*sin(b*4),-.35+.03*Math.abs(sin(t*19)),mix(-9,0,ar));G.rotation.set(.02*sin(t*17),.42+.10*sin(b*4),.03*sin(b*4+1));G.scale.setScalar(1.1);
    for(let i=0;i<1700;i++){const x=((i%34)-16.5)*.34,zz=(((i/34|0)*.34+t*11)%17)-12,li=Math.abs(x)<.2&&Math.floor((i/34|0)/3)%2==0;st.put(x,-1.45,zz,.33,...(li?CRE:[.055,.085,.09]),li?.25:0,0,0,.5)}st.fine();
    for(let i=0;i<700;i++){const d=i%2,a=(hash(i)-.5)*1.3+(t*7)*(d?1:-1),r=5*hash(i*3),c=d?ROS:BLU,w=G.rotation.y;const X=(d?.42:-.42)*1.1,Z=.4;la.put(X*cos(w)+Z*sin(w)+cos(a)*r,.68+.10*(hash(i*5)-.5)*r,G.position.z-X*sin(w)+Z*cos(w)+sin(a)*r,(.11-.015*r)*(d==l?1:.25),...c,(d==l?1.6:.15)*(1-r/5.2),0,0)}la.fine();
    for(let i=0;i<900;i++){const r=hash(i)*3.2,k=i%2?1:-1,w=G.rotation.y,X=k*.70+(hash(i*3)-.5)*.35*r,Z=1.95+r,Y=-.75-.12*r+(hash(i*5)-.5)*.25*r;fa.put(X*cos(w)+Z*sin(w),Y,G.position.z-X*sin(w)+Z*cos(w),.030,1,.95,.75,.55*(1-r/3.3),0,0)}fa.fine();for(let i=0;i<1100;i++){const f=(hash(i)+t*1.6)%1;pi.put((hash(i*3)-.5)*9,4.5-6.3*f,(hash(i*5)-.5)*7,.026,...(l?[.9,.45,.5]:[.45,.6,1]),.3,0,0,4)}pi.fine();
    base_(L,o,.62);const c=l?[3.4,.35,.35]:[.4,.9,3.8];punto(L,0,[l?1.4:-1.4,1.5,1.4],c,2.6);punto(L,1,[l?-2.5:2.5,1.0,2.6],c.map(v=>v*.45),2.6);punto(L,2,[0,.3,3.0],[1.3,1.3,1.2],2.2);punto(L,3,[0,1.5,-2.6],[.3,1.1,1.5],3);
    giro(cam,mix(.30,-.45,b/2),mix(17,14.4,out(0,1,b)),mix(.6,2.0,b/2),[0,-.15],mix(-.14,.12,b/2));entra(cam,en,[.2,.0,2.8],[.2,-.1,0]);scossa(cam,t,.014*p+.01);o.fuoco=Math.max(.7,cam.position.length()-1.2);o.radiale=.04;taglio(o,b,en,BLU,ROS);
  }}}

// ---------- il salvagente lanciato nell'acqua scura
function salvagente(){
  const {S,L,cam,m,s}=nuova(),sa=m('salvagente'),ma=s(2400),sc=s(1000),co=s(500),pi=s(900);const on_=(x,z,t)=>.16*sin(x*1.3+t*2.4)+.10*sin(z*1.9-t*2.0+x*.6);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.5,on=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,3);L.uTime.value=t;const k=cl(b/q0),y=on?-.95+on_(0,.6,t)-.35*Math.exp(-f*3)*cos(f*11):mix(3.2,-.95,k*k)+1.2*sin(k*PI),x=on?0:mix(-3.2,0,k);sa.position.set(x,y,on?.6:mix(3,.6,k));sa.rotation.set(on?-PI/2+.38+.10*sin(t*2.2):-PI/2+.38+(1-k)*7,0,on?.3*b+.08*sin(t*1.7):k*3);sa.rotation.order='YXZ';sa.scale.setScalar(1.05);
    for(let i=0;i<2400;i++){const X=(i%48-23.5)*.24,Z=3.2-(i/48|0)*.24,r=Math.hypot(X,Z-.6),Y=on_(X,Z,t)+(on?.35*Math.exp(-f*1.6)*sin(r*4-f*11)*Math.exp(-r*.35):0),l=Y>.17;ma.put(X,-1.35+Y,Z,.235,...(l?[.45,.85,.82]:[.03,.17,.19]),l?.25:.03,0,0,1.3)}ma.fine();schegge(sc,1000,f,[0,-1.0,.6],[CRE,[.6,.95,.95]],{v:5,g:6,vita:.9,sz:.07,em:.5});sc.fine();
    for(let i=0;i<500;i++){const q=i/500,X=mix(sa.position.x+1.1,4.5,q),Y=mix(sa.position.y+.1,2.6,q*q)+.15*sin(q*9+t*2)*(1-q);co.put(X,Y,mix(sa.position.z,2.6,q),.055,...CRE,.08,q*40,0)}co.fine();for(let i=0;i<900;i++){const g_=(hash(i)+t*1.4)%1;pi.put((hash(i*3)-.5)*9,4.5-6*g_,(hash(i*5)-.5)*7,.024,.5,.8,.8,.2,0,0,4)}pi.fine();
    base_(L,o,.72);punto(L,0,[0,1.6,1.8],[2.6,1.9,1.0],2.5);punto(L,1,[-2.5,.8,2.6],[.3,1.4,1.5],2.6);punto(L,2,[2.5,.2,2.6],[1.8,.9,.3],2.4);punto(L,3,[0,.5,-2.6],[.2,1.2,1.4],3);
    giro(cam,mix(-.38,.38,b/2),mix(16.5,13.6,out(0,1.2,b)),mix(5.5,4.2,b/2),[0,-.6],mix(.10,-.10,b/2)+.04*sin(t*1.5));scossa(cam,t,.006*p+.08*u);o.fuoco=cam.position.length()-.9;taglio(o,b,0,ROS,[0,0,0]);o.ombra=1-ss(1.9,2,b);
  }}}

const io=lei();
const R=[[0,4,io,0],[4,6,pulsante()],[6,8,tabellone()],[8,10,robot()],[10,12,foto()],[12,14,trottola()],[14,17,mulino()],[17,19,ambulanza()],[19,21,salvagente()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
