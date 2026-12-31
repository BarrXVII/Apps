// Le scene del film. Il tempo e' in battute (b): ogni cosa cade sul colpo di cassa.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from './motore.js';
trama.value=1;
export const BPM=168, BEAT=60/BPM, BAR=4*BEAT, BATTUTE=23, DURATA=BATTUTE*BAR;
const TAU=Math.PI*2, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const colpo=b=>Math.exp(-((b*4)%1)*4.5);            // 1 sul battito, poi cala
const base=()=>({sfondo:[.02,.01,.03],fuoco:5,apertura:.8,bagliore:.8,espo:.80,su:0,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.75,sat:1.12,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])};
const orienta=(m,d)=>m.quaternion.setFromUnitVectors(V(1,0,0),V(...d).normalize());
const FOVV=30; const nuovaCam=()=>new THREE.PerspectiveCamera(FOVV,9/16,.05,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};

// ---------- il ragazzo al bancone (apertura e chiusura)
function bar(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam();
  const uomo=modello('uomo',L),bic=modello('bicchiere',L),acc=modello('accendino',L),sig=modello('sigaretta',L),pos=modello('posacenere',L);
  const fiamma=new Sciame(150,L),fumo=new Sciame(420,L),citta=new Sciame(260,L),scaf=new Sciame(1500,L);
  S.add(uomo,bic,acc,sig,pos,fiamma,fumo,citta,scaf);
  // locale dietro: mensole di bottiglie e luci
  let k=0; for(let r=0;r<5;r++)for(let j=0;j<20;j++){const x=(j-9.5)*.62+hash(r*31+j)*.2,y=-3.2+r*1.75,h=3+Math.floor(hash(j*7+r)*3),c=[[.05,.35,.30],[.5,.18,.03],[.05,.12,.45],[.40,.05,.12]][Math.floor(hash(j*3+r*11)*4)];
    for(let q=0;q<h+3&&k<1500;q++){const s=q<h?.30:.13;scaf.set(k++,x,y+(q<h?q*.27:h*.27+(q-h)*.12),-6.5,s,...c,q<h?.55:.2,0,1,.7)}}
  for(;k<1500;k++){const r=k%5,x=(hash(k)*2-1)*7;scaf.set(k,x,-3.45+r*1.75,-6.5+hash(k*3)*.5,.24,.10,.05,.05,0,0,1)} scaf.fatto();
  for(let i=0;i<260;i++){const c=[[1,.45,.10],[.1,.6,1],[1,.18,.35]][i%3],e=3+hash(i)*9;citta.set(i,(hash(i*3)-.5)*13,(hash(i*7)-.5)*15,-8-hash(i*5)*4,.05+.05*hash(i*9),...c,hash(i*11)<.5?e:0)} citta.fatto();
  const boc=[-.10,-.47,.82];
  return {S,cam,L,upd(b,t,o,fin){
    const p=colpo(b),u=uomo.u; L.uTime.value=t;
    L.uKey.value.set(-.6,.65,.75).normalize();
    if(!fin){
      // --- apertura, b 0..4
      const beve=ss(1.0,1.42,b)*(1-ss(1.78,2.02,b)); const su=back(.62,1.05,b)*(1-inn(1.8,2.12,b));
      bic.visible=b>.6&&b<2.15; bic.position.set(mix(.62,.12,beve),mix(-3.2,mix(-1.12,-.86,beve),su),mix(1.25,1.36,beve)); bic.rotation.set(mix(.10,-.62,beve),mix(-.25,-.10,beve),mix(-.10,.06,beve)); bic.scale.setScalar(.92);
      const cade=out(2.05,2.42,b,2), gir=(1-cade)*9; sig.visible=b>2.02; const d=[-.46,-.20+.03*Math.sin(t*5),.86];
      orienta(sig,d); sig.position.set(mix(-.9,boc[0],cade),boc[1]-(1-cade)*2.0+Math.sin(cade*Math.PI)*.35,mix(1.7,boc[2],cade)); sig.rotateY(gir);
      const punta=[boc[0]+d[0]*.98,boc[1]+d[1]*.98,boc[2]+d[2]*.98];
      const ac=back(2.45,2.82,b)*(1-inn(3.22,3.5,b)); acc.visible=b>2.4&&b<3.55; acc.scale.setScalar(.92); acc.position.set(punta[0]-.01,mix(-3.2,punta[1]-.70,ac),punta[2]+.02); acc.rotation.set(.12,.35,.05);
      const fu=ss(2.88,2.94,b)*(1-ss(3.2,3.28,b)); acc.position.y-=(1-ss(2.80,2.9,b))*.05;
      for(let i=0;i<150;i++){const a=(hash(i)+t*2.6*(.7+hash(i*3)*.5))%1,w=.085*(1-a)*Math.sin(Math.min(1,a*4)*1.57);const an=hash(i*5)*TAU;fiamma.set(i,acc.position.x-.0+Math.cos(an)*w+Math.sin(t*22+a*6)*.02*a,acc.position.y+.36+a*.42,acc.position.z+Math.sin(an)*w,(.052*(1-a)+.008)*fu,1,mix(.62,.20,a),mix(.22,.02,a),4.5)} fiamma.fatto();
      const bra=ss(2.98,3.12,b)*(1+.5*p); sig.u.uBrace.value=bra*1.3; u.uOcchi.value=.75+.0*p; const acceso=ss(3.42,3.5,b)*(1-.25*ss(3.55,3.8,b)); u.uOcchi.value+=acceso*(1.9+.7*p); u.uOcchiC.value.set(.25,1.4,2.6);
      const chius=Math.max(ss(3.22,3.32,b)*(1-ss(3.40,3.45,b)),ss(1.2,1.3,b)*(1-ss(1.7,1.8,b))*.75,b<.62&&b>.52?Math.sin((b-.52)*31.4):0); u.uPalp.value=chius;
      u.uTintaK.value=0;
      punto(L,0,[acc.position.x,acc.position.y+.6,acc.position.z+.25],[9*fu*(1+.25*Math.sin(t*40)),4*fu,1*fu],.55);
      punto(L,1,punta,[3*bra,.9*bra,.15*bra],.35); punto(L,2,[0,.1,1.5],[acceso*.6,acceso*4,acceso*8],.55); punto(L,3,[2.6,-.6,1.2],[2.2+p,.75,.12],1.7);
      for(let i=0;i<420;i++){const v=ss(3.0,3.2,b),a=(hash(i)+t*.42)%1;fumo.set(i,punta[0]+Math.sin(a*7+t*2)*.12*a+(hash(i*3)-.5)*.35*a,punta[1]+a*1.9,punta[2]-a*.35+(hash(i*7)-.5)*.3*a,(.018+.032*a)*(1-a)*v*1.4,.42,.47,.58,.12,t+i)} fumo.fatto();
      pos.visible=false;
      uomo.rotation.set(mix(0,-.12,beve)+.02*Math.sin(t*1.7),-.10+.05*Math.sin(t*.9)-.10*ss(2.3,2.8,b),.02*Math.sin(t*1.3));
      const vicino=out(0,.55,b,4), entra=inn(3.6,4.0,b,3);
      const z=mix(2.6,mix(6.9,6.35,ss(.6,3.5,b)),vicino); cam.position.set(mix(.0,mix(.55,-.35,ss(.5,3.4,b)),vicino),mix(.10,-.12,vicino),z);
      let tg=V(0,mix(.06,.02,vicino),.3); const pt=V(...punta); cam.position.lerp(pt.clone().add(V(-.05,.02,.16)),entra); tg.lerp(pt,ss(3.55,3.85,b)); cam.lookAt(tg);
      scossa(cam,t,.006*p+.05*acceso*Math.exp(-Math.max(0,b-3.45)*14));
      o.fuoco=mix(cam.position.z-.75,cam.position.distanceTo(pt),ss(3.5,3.75,b)); o.apertura=1.0; o.radiale=.22*(1-out(0,.4,b))+entra*.45; o.lampo=entra>.75?(entra-.75)*4:0; o.lampoC=[1,.62,.22];
      o.occhi=acceso;
    }else{
      // --- chiusura, b 0..4: di nuovo lui, occhi spenti
      const sp=ss(1.6,2.05,b); bic.visible=acc.visible=false; sig.visible=true; pos.visible=true;
      const d=[-.50,-.26-.06*sp,.82]; orienta(sig,d); sig.position.set(...boc); sig.u.uBrace.value=(1.25+.5*p)*(1-.65*sp); fiamma.u.uChiudi.value=0; for(let i=0;i<150;i++)fiamma.set(i,0,0,0,0,0,0,0);fiamma.fatto();
      const punta=[boc[0]+d[0]*.98,boc[1]+d[1]*.98,boc[2]+d[2]*.98];
      const tic=1-sp*(.5+.5*Math.sign(Math.sin(b*70)))*(b<2.05?1:1); u.uOcchi.value=b<2.05?(1.6+.4*p)*Math.max(.15,tic)*(1-.6*sp):.0; u.uOcchiC.value.set(.25,1.4,2.6); u.uPalp.value=mix(0,.46,ss(1.8,2.3,b))+(b>3.0&&b<3.1?.4*Math.sin((b-3)*31.4):0);
      pos.position.set(.22,-1.36,1.45); pos.scale.setScalar(.40); pos.rotation.y=.5+t*.12;
      punto(L,0,punta,[2.6*(1-.6*sp),.8,.12],.4); punto(L,1,[.18,-.9,2.1],[2.4,1.3,.6],.8); punto(L,2,[0,.1,1.5],[0,2.2*(1-sp),4.2*(1-sp)],.5); punto(L,3,[2.6,-.6,1.2],[2.0+p,.65,.12],1.7);
      L.uKeyC.value.set(mix(2.2,1.35,sp),mix(1.8,1.35,sp),mix(1.5,1.55,sp));
      for(let i=0;i<420;i++){const da=i%3==0,a=(hash(i)+t*.30)%1,q=da?[pos.position.x+.25,-1.25,1.45]:punta;fumo.set(i,q[0]+Math.sin(a*6+t*1.5+(da?2:0))*.15*a+(hash(i*3)-.5)*.35*a,q[1]+a*(da?.95:2.1),q[2]-a*.3+(hash(i*7)-.5)*.3*a,(.016+.036*a)*(1-a)*1.4,.42,.47,.58,.12,t+i)} fumo.fatto();
      uomo.rotation.set(.05+.10*sp,-.12+.22*ss(0,3,b),.03*Math.sin(t)); 
      const z=mix(3.0,7.2,out(0,.7,b,4))-.35*ss(2,4,b); cam.position.set(mix(-.5,.35,ss(0,4,b)),mix(0,.12,out(0,.7,b)),z); cam.lookAt(0,-.18,.3); scossa(cam,t,.005*p*(1-sp)+.03*Math.exp(-Math.abs(b-2)*20));
      o.fuoco=z-.75;o.su=120; o.apertura=.9; o.radiale=.35*(1-out(0,.3,b)); o.sat=mix(1.12,.62,sp); o.ombra=1-ss(3.85,4,b); o.lampo=.7*(1-ss(0,.12,b)); o.lampoC=[1,.6,.2];
    }
    L.uRimC.value.set(.35,1.25,2.5); L.uAmb.value.set(.20,.24,.42); L.uAmb2.value.set(.20,.09,.05); L.uFogD.value=.035; L.uFog0.value=5.5; L.uFog.value.set(.025,.03,.07); o.sfondo=[.012,.014,.035]; o.vign=.8; o.bagliore=.75;
    o.occhiPos=()=>[V(-.262,.05,.75),V(.262,.05,.75)].map(v=>v.applyMatrix4(uomo.matrixWorld).project(cam));
  }}}

// ---------- la brace
function brace(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),sig=modello('sigarettona',L),raggi=new Sciame(1720,L),anello=new Sciame(64,L),sc=new Sciame(900,L);S.add(sig,raggi,anello,sc);
  const dir=V(-.62,-.50,.60).normalize();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),r=ss(.98,1.04,b),en=inn(1.62,2,b);L.uTime.value=t;
    orienta(sig,dir.toArray()); sig.position.set(.42,.35,0); sig.scale.setScalar(.86+.04*p); sig.u.uBrace.value=1.1+1.1*p; sig.u.uEsp.value=.0;
    const ta=[.42+dir.x*.75,.35+dir.y*.75,dir.z*.75];
    let k=0;const col=[mix(1,.85,r),mix(.40,.03,r),mix(.04,.05,r)],gir=t*.35+r*(b-1)*4.5;
    for(let i=0;i<40;i++){const a=i/40*TAU+gir;for(let j=0;j<43;j++){const q=2.15+j*.20,alt=i%2;raggi.set(k++,Math.cos(a)*q,Math.sin(a)*q,-2.2-j*.05+(alt?.28:0)+.35*Math.sin(j*.7-t*9)*.3,.215*(1+q*.06),...(alt?col:[col[0]*.30,col[1]*.16,.02]),alt?.12+.8*Math.exp(-Math.abs(j-((b*4)%1)*30)*.35):.06,a,1.5708,1)}} raggi.fatto();
    for(let i=0;i<64;i++){const a=i/64*TAU-t*.5;const on=(i+Math.floor(b*16))%4==0?4:.7;anello.set(i,Math.cos(a)*2.05,Math.sin(a)*2.05,-1.6,.12,1,mix(.75,.22,r),mix(.3,.16,r),on*(1+p*.5),a)} anello.fatto();
    for(let i=0;i<900;i++){const ph=(b*4+hash(i)*.25)%1,batt=Math.floor(b*4+hash(i)*.25),h=j=>hash(i*7.3+batt*91+j),a=h(1)*TAU,z=h(2)*2-1,q=Math.sqrt(1-z*z),v=(.6+2.7*h(3)*h(3))*(1-Math.pow(1-ph,2.2));
      sc.set(i,ta[0]+Math.cos(a)*q*v+dir.x*.2,ta[1]+Math.sin(a)*q*v-ph*ph*.3,ta[2]+z*v+.1,(.028+.05*h(4))*(1-ph)*(i<900?1:0),1,mix(.42,.10,h(5)*.6+r*.4),.05,h(6)<.7?3.2*(1-ph):.05,ph*8*h(7),i)} sc.fatto();
    punto(L,0,[ta[0]-.15,ta[1]-.1,ta[2]+.5],[6+4*p,1.6+1.1*p,.25],.95); punto(L,1,[0,0,-1.3],[3*(1-r)+3,1.6*(1-r),.2],1.6); punto(L,2,[2,2.4,2],[1.6,1.1,.7],2);
    L.uKeyC.value.set(1.5,1.15,.85); L.uRimC.value.set(mix(2.4,2.4,r),mix(1.3,.3,r),.2); L.uAmb.value.set(.30,.15,.10); L.uFogD.value=.03; L.uFog0.value=5; L.uFog.value.set(.10,.02,.01); o.sfondo=[.05,.012,.006];
    const a=mix(-.4,.32,b/2); cam.position.set(Math.sin(a)*9.6,mix(-.9,.35,b/2),Math.cos(a)*mix(9.9,9.0,out(0,.5,b))); const T=V(...ta); const g=V(0,-.02,0).lerp(T,ss(1.5,1.8,b)); cam.position.lerp(T.clone().add(V(0,0,-.1)),en); cam.lookAt(en>.96?T.clone().add(V(0,0,-3)):g); scossa(cam,t,.03*p);
    o.fuoco=mix(cam.position.distanceTo(T),2,en); o.apertura=.75; o.radiale=.30*(1-out(0,.3,b))+.06*p+.5*en; o.lampo=Math.max(.9*(1-ss(0,.13,b)),.55*Math.exp(-Math.max(0,b-1)*22)*(b>=1?1:0)); o.lampoC=b<.5?[1,.62,.22]:[1,.12,.08]; o.ombra=1-.95*ss(1.93,2,b); o.bagliore=.62; o.aberr=.004+.010*p;
  }}}

// ---------- gallerie (bronco pieno di fumo, vena)
function galleria(tipo){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam();cam.fov=58;cam.updateProjectionMatrix();const f=tipo=='fumo',NA=66,NZ=190,PAS=.175;
  const m=new Sciame(NA*NZ,L),pol=new Sciame(1300,L);S.add(m,pol);const cx=z=>Math.sin(z*.22)*.75,cy=z=>Math.cos(z*.17)*.55;
  let k=0;for(let j=0;j<NZ;j++)for(let i=0;i<NA;i++){const z=-j*PAS,a=i/NA*TAU,n=Math.sin(a*3+z*1.1)*.5+Math.sin(a*5-z*2.1+2)*.35+hash(k)*.8-.4,an=f?.34*Math.pow(Math.abs(Math.sin(z*1.6)),3):.13*Math.sin(z*2.2+a*2);const R=2.0+n*.13-an;const h=hash(k*3);
    const c=f?(h>.55+.4*Math.sin(z*.4)?[.13,.13,.15]:[.52,.17+.1*h,.16]):[.62+.2*h,.05,.07];const ao=cl(.62+.35*(-n)+an*.9,.25,1);
    m.set(k,cx(z)+Math.cos(a)*R,cy(z)+Math.sin(a)*R,z,.205,...c,0,a,1.5708*0,ao);k++} m.fatto();
  const es=[...Array(f?7:8)].map(()=>{const e=modello('esagono',L);S.add(e);return e}),gl=f?[]:[...Array(17)].map(()=>{const g=modello('globulo',L);S.add(g);return g});
  return {S,cam,L,upd(b,t,o,q){const p=colpo(b),N=q||1;L.uTime.value=t;const z0=-1-(b/N)*(f?16:15)-.25*p*0;
    cam.position.set(cx(z0)*.9,cy(z0)*.9,z0);cam.lookAt(cx(z0-4),cy(z0-4),z0-4);cam.rotation.z=(f?1:-1)*(.25-b/N*.5);scossa(cam,t,.012*p);
    es.forEach((e,i)=>{const z=z0-2.6-i*.95-.35*Math.sin(t*3+i*2)-(i?0:.0),a=i*2.4+t*1.1,r=i==0?.10:.42+.4*hash(i);e.position.set(cx(z)+Math.cos(a)*r,cy(z)+Math.sin(a)*r-.05,z);e.rotation.set(t*2.1+i,t*1.4+i*2,i);e.scale.setScalar((i==0?.27:.10+.07*hash(i*3))*(1+.14*p))});
    gl.forEach((g,i)=>{const giro=((i*1.13+b/N*13.5*(1+.25*hash(i)))%19),z=z0+1.5-giro-0,a=i*2.399+t*.35,r=.75+.65*hash(i*5);const zz=z0-17+giro;g.position.set(cx(zz)+Math.cos(a)*r,cy(zz)+Math.sin(a)*r,zz);g.rotation.set(t*1.3+i,i*2+t*.7,i*3);g.scale.setScalar(.40+.14*hash(i*9))});
    for(let i=0;i<1300;i++){const z=z0-((hash(i)*18+t*(f?2:5)*(.4+hash(i*2)))%18),a=hash(i*3)*TAU+t*.4*(f?1:0),r=(f?1.55:1.7)*Math.sqrt(hash(i*5));const br=i%9==0;pol.set(i,cx(z)+Math.cos(a)*r,cy(z)+Math.sin(a)*r,z,(f?.045:.03)*(.4+hash(i*7)),...(br?(f?[1,.35,.08]:[.1,.7,1]):(f?[.34,.33,.36]:[.75,.10,.10])),br?3:.08,t*2+i)} pol.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.4],[.3,2.4+1.4*p,5+3*p],.9);punto(L,1,[cx(z0-9),cy(z0-9),z0-9],f?[5+3*p,1.3,.35]:[8+5*p,1.3,.6],3.2);punto(L,2,[cam.position.x,cam.position.y+.6,z0-.6],f?[1.8,1.3,1.2]:[2.6,1.1,.9],1.7);punto(L,3,[cx(z0-5),cy(z0-5)+1,z0-5],f?[1.4,.5,.3]:[2.6,.5,.3],1.6);
    L.uKey.value.set(.2,.9,.5).normalize();L.uKeyC.value.set(.35,.28,.30);L.uRimC.value.set(.15,.10,.22);L.uAmb.value.set(.16,.13,.20);L.uFogD.value=.13;L.uFog0.value=3;L.uFog.value.set(...(f?[.10,.035,.03]:[.20,.012,.014]));o.sfondo=L.uFog.value.toArray();
    o.fuoco=2.7;o.apertura=.9;o.radiale=.02+.04*p;o.su=230;o.bagliore=.8;o.ombra=ss(0,.05,b);o.lampo=f?0:.8*(1-ss(0,.12,b));o.lampoC=[1,.12,.12];
    if(f){const e2=inn(N-.18,N,b);o.radiale+=.4*e2;o.lampo=.8*e2;o.lampoC=[1,.3,.2]}else{const e2=inn(N-.15,N,b);o.radiale+=.4*e2;o.lampo=Math.max(o.lampo,.8*e2);if(b>.5)o.lampoC=[.1,.5,1]}
  }}}

// ---------- cuore e polmoni
function torace(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),c=modello('cuore',L),po=modello('polmoni',L),pol=new Sciame(800,L),es=[...Array(9)].map(()=>modello('esagono',L));S.add(c,po,pol,...es);
  const via=new THREE.CatmullRomCurve3([V(-2.4,.7,.6),V(-1.3,1.05,.75),V(-.1,1.15,.95),V(.45,.5,1.15),V(.2,-.3,1.35),V(-.5,-.7,1.3),V(-.7,.3,1.0),V(-.35,1.3,.7),V(.15,2.1,.5),V(.5,3.6,.4)]);
  return {S,cam,L,upd(b,t,o){const fb=(b*2)%1,bt=Math.exp(-fb*5)+.55*Math.exp(-Math.max(0,fb-.3)*7)*(fb>.3?1:0),N=1.25;L.uTime.value=t;c.u.uPulse.value=bt;po.u.uGonfia.value=.05*Math.sin(b*3);po.position.set(0,.1,-1.3);po.scale.setScalar(1.04);c.rotation.set(0,-.25+b*.4,-.06*bt);
    es.forEach((e,i)=>{const q=cl(b/N*1.05-i*.055+.12);e.position.copy(via.getPoint(q));e.position.x+=Math.sin(i*5+t*3)*.08;e.rotation.set(t*3+i,t*2,i);e.scale.setScalar((i?.09:.15)*(1+.2*bt)*ss(0,.03,q)*(1-ss(.97,1,q)))});
    for(let i=0;i<800;i++){const a=hash(i)*TAU,r=1.5+3*hash(i*3);pol.set(i,Math.cos(a+t*.1)*r,(hash(i*5)-.5)*9+Math.sin(t+i)*.1,Math.sin(a)*r-.5,.02+.035*hash(i*7),...(i%5?[.9,.12,.10]:[1,.6,.25]),i%5?.5:3,t+i)} pol.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.3],[.4,4,8],.7);punto(L,1,[0,-.4,2.6],[1.4+3.6*bt,.4+.5*bt,.25],1.7);punto(L,2,[0,1,-2.6],[5,.5,.5],2.6);punto(L,3,[2.6,-1.5,1],[1.8,.35,.9],1.6);
    L.uKeyC.value.set(2.3,1.9,1.75);L.uRimC.value.set(.5,1.0,2.6);L.uAmb.value.set(.20,.17,.30);L.uFogD.value=.07;L.uFog0.value=8;L.uFog.value.set(.09,.01,.025);o.sfondo=[.045,.007,.016];
    const a=mix(.55,-.45,b/N),en=inn(N-.3,N,b),z=mix(15.5,12.6,out(0,.9,b));cam.position.set(Math.sin(a)*z,mix(-.8,.7,b/N),Math.cos(a)*z);const g=V(.1,.35,0);cam.position.lerp(V(.2,-.2,1.6),en);cam.lookAt(g.lerp(V(.2,-.3,0),en));scossa(cam,t,.02*bt);
    o.fuoco=Math.max(.8,cam.position.distanceTo(V(.1,0,.8)));o.apertura=.9;o.radiale=.3*(1-out(0,.25,b))+.03*bt+.45*en;o.lampo=Math.max(.8*(1-ss(0,.12,b)),en*.8);o.lampoC=[1,.2,.15];o.aberr=.004+.008*bt;o.su=230*(1-en);
  }}}

// ---------- la testa in sezione
function cervello(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=modello('testa',L),st=new Sciame(700,L),sci=new Sciame(1100,L),es=[...Array(8)].map(()=>modello('esagono',L));S.add(te,st,sci,...es);
  const via=new THREE.CatmullRomCurve3([V(-.55,-2.6,.65),V(-.46,-1.6,.65),V(-.30,-.7,.65),V(-.15,.1,.75),V(.0,.55,.82)]);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),arr=ss(.62,.72,b);L.uTime.value=t;te.rotation.y=0;
    es.forEach((e,i)=>{const q=cl(b*1.45-i*.07);e.position.copy(via.getPoint(q));e.position.x+=Math.sin(i*4+t*4)*.10*(i?1:0);e.rotation.set(t*3+i,t*2+i,0);e.scale.setScalar((i?.075:.15)*(1+.2*p))});
    for(let i=0;i<700;i++){st.set(i,(hash(i)-.5)*12,(hash(i*3)-.5)*16,-3-hash(i*5)*6,.02+.03*hash(i*7),.2,.6,1,hash(i*9)<.4?3.5:.4)} st.fatto();
    for(let i=0;i<1100;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),x=cl((b-.66)*2.2-hash(i*5)*.25),r=.25+1.35*x;sci.set(i,Math.cos(a)*q*r,.58+Math.sin(a)*q*r*.8,.45+Math.abs(z)*r*.5,(x>0?1:0)*.042*(1-x*.8)*(.4+hash(i*11)),...(i%3?[.1,.75,1]:[1,.75,.2]),3*(1-x),t*3+i)} sci.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.3],[.4,4.5,9],.65);punto(L,1,[0,.75,1.5],[arr*(2.6+3*p),arr*(1.1+1.2*p),arr*.3],1.0);punto(L,2,[-2,-2,1.6],[.2,.9,2.4],2);punto(L,3,[1.9,1.6,1.2],[1.5,.7,.7],1.4);
    L.uKeyC.value.set(1.9,1.75,1.9);L.uRimC.value.set(.3,1.3,3.4);L.uAmb.value.set(.16,.25,.50);L.uFogD.value=.05;L.uFog0.value=9;L.uFog.value.set(.01,.02,.07);o.sfondo=[.006,.010,.040];
    const en=inn(.78,1,b),a=mix(-.5,.22,b),z=mix(12,10.2,b);cam.position.set(Math.sin(a)*z,mix(-2.0,.6,out(0,.8,b)),Math.cos(a)*z);const g=V(.05,mix(-.9,.12,out(0,.7,b)),0);cam.position.lerp(V(0,.6,1.0),en);g.lerp(V(0,.6,0),en);cam.lookAt(g);scossa(cam,t,.012*p);
    o.fuoco=Math.max(.7,cam.position.distanceTo(V(0,.3,.55)));o.apertura=.8;o.radiale=.3*(1-out(0,.2,b))+.45*en;o.lampo=Math.max(.8*(1-ss(0,.12,b)),en*.7);o.lampoC=b<.5?[.1,.5,1]:[.75,.35,.8];o.bagliore=.8;o.su=230*(1-en);
  }}}

// ---------- il recettore si apre
function recettore(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),pe=[...Array(5)].map(()=>modello('petalo',L)),e=modello('esagono',L),N=72,mem=new Sciame(N*N,L),soc=new Sciame(72,L),ion=new Sciame(1000,L),pol=new Sciame(400,L);S.add(...pe,e,mem,soc,ion,pol);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),cad=inn(.35,.75,b,2.2),scat=b>.75?Math.exp(-(b-.75)*9):0,ap=back(.98,1.3,b),en=inn(1.6,2,b);L.uTime.value=t;
    pe.forEach((m,i)=>{const a=i/5*TAU+.3+.35*ap,r=.80+.46*ap;m.position.set(Math.cos(a)*r,-.1+.12*scat,-Math.sin(a)*r);m.rotation.set(0,a,-.24*ap,'YXZ');m.scale.setScalar(.92)});
    let k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-N/2+.5)*.2,z=(j-N/2+.5)*.2-1.2,r=Math.hypot(x,z),on=Math.sin(x*1.5+t*1.1)*.12+Math.cos(z*1.3-t*.9)*.12+.45*Math.exp(-Math.pow((r-(b-.75)*9),2)*1.2)*(b>.75?1:0),h=hash(k),bu=.42*Math.pow(.5+.5*Math.sin(x*2.6+Math.sin(z*1.7)*1.2),2)*Math.pow(.5+.5*Math.cos(z*2.5),1);const v=r>1.95;mem.set(k++,x,-.75+on+bu+(h-.5)*.12,z,v?.205:0,mix(.40,.62,h*.5+bu),.10+.05*h,mix(.34,.24,bu*2),0,0,0,cl(.45+bu+.3*h))} mem.fatto();
    const ay=1.12+.10*p*(b<.75?1:0); for(let i=0;i<72;i++){const s=Math.floor(i/12),q=(i%12)/12,a0=s/6*TAU+Math.PI/6,a1=(s+1)/6*TAU+Math.PI/6,R=.68+.75*ap;soc.set(i,mix(Math.cos(a0),Math.cos(a1),q)*R,ay-.02,mix(Math.sin(a0),Math.sin(a1),q)*R,.10,...(b<.75?[.95,.62,.45]:[.15,.8,1]),b<.75?.25+.8*p:2.2*Math.exp(-(b-.75)*2.2)+.6)} soc.fatto();
    e.scale.setScalar(.60*(1+.25*scat));const giu=ss(1.02,1.35,b);e.position.set(mix(1.5,0,cad),mix(4.6,1.12,cad)+.25*scat*Math.sin((b-.75)*40)*(b>.75?1:0)-giu*0,mix(1.2,0,cad));e.rotation.set((1-cad)*6,(1-cad)*4+giu*1.0,0);e.position.y+=giu*1.0-inn(1.35,1.8,b)*3.2;e.scale.multiplyScalar(1-.55*giu);
    for(let i=0;i<1000;i++){const v=ss(1.05,1.2,b),f=(hash(i)+t*(1.3+hash(i*3)*.6))%1,a=hash(i*5)*TAU+f*2.5,r=mix(2.2,.30,Math.pow(f,.6))*(.4+.6*hash(i*7));ion.set(i,Math.cos(a)*r,mix(3.6,-2.2,f*f*.7+f*.3),Math.sin(a)*r,(.045+.05*hash(i*9))*v*Math.min(1,f*6),...(i%3?[1,.72,.20]:[.95,.95,1]),i%3?1.3:.8,t*4+i)} ion.fatto();
    for(let i=0;i<400;i++){pol.set(i,(hash(i)-.5)*9,hash(i*3)*6-1,(hash(i*5)-.5)*8,.02+.03*hash(i*7),.45,.4,1,hash(i*9)<.3?4:.4,t+i)} pol.fatto();
    punto(L,0,[e.position.x,e.position.y+.3,e.position.z+.3],[.2+1*scat,2.4+3*scat,5+6*scat],1.0);punto(L,1,[0,-.4,0],[5*ap*(1+.6*p),2.2*ap,.4*ap],1.0);punto(L,2,[-3,2.5,3],[1.6,.6,1.7],2.2);punto(L,3,[3,1,-3],[.5,.5,2.6],2.6);
    L.uKey.value.set(-.4,.85,.5).normalize();L.uKeyC.value.set(1.9,1.4,1.5);L.uRimC.value.set(.6,.7,2.3);L.uAmb.value.set(.26,.17,.38);L.uFogD.value=.09;L.uFog0.value=8;L.uFog.value.set(.045,.012,.07);o.sfondo=[.03,.009,.05];
    const a=mix(-.35,.45,b/2),z=mix(12.6,11.2,b/2),el=mix(.62,1.0,ss(.2,1.7,b));cam.position.set(Math.sin(a)*Math.cos(el)*z,Math.sin(el)*z,Math.cos(a)*Math.cos(el)*z);const g=V(0,.42,0);cam.position.lerp(V(0,.7,.02),en);g.lerp(V(0,-2,0),en);cam.lookAt(g);scossa(cam,t,.01*p+.07*scat);
    o.fuoco=Math.max(1,cam.position.distanceTo(V(0,1,.2)));o.apertura=.95;o.radiale=.3*(1-out(0,.2,b))+.10*scat+.5*en;o.lampo=Math.max(.7*(1-ss(0,.12,b)),.30*scat,.95*inn(.8,1,en));o.lampoC=b<.5?[.75,.35,.8]:b<1.5?[.4,.8,1]:[1,.7,.2];o.aberr=.004+.014*scat;o.su=260*(1-en);
  }}}

// ---------- dopamina, poi l'alcol sullo stesso circuito
function neurone(alcol){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ne=modello('neurone',L),nu=new Sciame(1500,L),esp=new Sciame(1500,L),fl=new Sciame(alcol?2600:1,L),es=[...Array(alcol?7:0)].map(()=>modello('esagono',L));S.add(ne,nu,esp,fl,...es);
  const vA=new THREE.CatmullRomCurve3([V(3.4,5.2,.9),V(1.9,3.4,1.1),V(2.0,1.9,1.0),V(.9,1.1,.9),V(.1,.2,.6)]),vN=new THREE.CatmullRomCurve3([V(-3.2,3.9,.9),V(-1.7,2.6,1.1),V(-1.5,1.2,1.0),V(-.6,.7,.9),V(0,.1,.6)]);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),cr=alcol?1+.75*ss(.3,1.7,b):mix(.8,1.0,b/2);L.uTime.value=t;ne.rotation.z=.05*Math.sin(t*.7);ne.u.uGonfia.value=.05*p;
    const arr=alcol?ss(.25,.6,b):1;
    for(let i=0;i<1500;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),r=.62*cr*Math.cbrt(hash(i*5))*(1+.22*p);nu.set(i,Math.cos(a+t*.6)*q*r,Math.sin(a+t*.6)*q*r,z*r*.8+.35,(.075+.06*hash(i*7))*cr*.9,1,mix(.52,.86,hash(i*9)),.10,.22+.9*p*hash(i*13),t+i)} nu.fatto();
    for(let i=0;i<1500;i++){const f0=b*2+hash(i)*.5,ph=f0%1,n=Math.floor(f0),h=j=>hash(i*3.7+n*57+j),a=h(1)*TAU,z=h(2)*1.6-.6,q=Math.sqrt(Math.max(0,1-z*z*.8)),v=(1+4.4*h(3))*(1-Math.pow(1-ph,2))*(alcol?mix(.75,1.2,ss(.4,1.6,b)):1);
      esp.set(i,Math.cos(a)*q*v,Math.sin(a)*q*v,.4+z*v*.8,(.03+.075*h(4)*h(4)*1.2)*(1-ph)*1.25,1,mix(.45,.85,h(5)),.08,h(6)<.6?1.7*(1-ph):.12,ph*9+i)} esp.fatto();
    if(alcol){for(let i=0;i<2600;i++){const w=hash(i)*.55,f=(hash(i*3)+t*.55)%1,te=cl(b*1.9);const q=vA.getPoint(f),a=hash(i*5)*TAU,r=(.52-.30*f)*Math.sqrt(hash(i*7))*(1+.25*Math.sin(f*14-t*9));const v=f<te?1:0;fl.set(i,q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*.7,q.z+Math.sin(a)*r,(.085+.06*hash(i*9))*v*(1-.4*f),1,mix(.30,.50,hash(i*11)),.02,.22+(hash(i*13)<.12?1.6:0),a+t)} fl.fatto();
      es.forEach((e,i)=>{const f=(i/7+t*.42)%1;e.position.copy(vN.getPoint(f));e.position.x+=Math.sin(i*7)*.18;e.rotation.set(t*3+i,t*2,i);e.scale.setScalar((.13+.05*hash(i))*(1-ss(.85,1,f))*(1+.15*p))})}
    punto(L,0,[0,0,1.2],[(3.6+3.6*p)*cr,(1.3+1.4*p)*cr,.2],1.1*cr);punto(L,1,[1.6,2.4,1.9],alcol?[3.4*arr,1.1*arr,.1]:[1.2,.3,.2],1.2);punto(L,2,[-1.6,1.8,1.9],alcol?[.3,3,6]:[1,.3,1.2],1);punto(L,3,[-2,-3,2],[1.8,.35,1.1],2);
    L.uKeyC.value.set(1.1,.75,.65);L.uRimC.value.set(1.5,.5,1.6);L.uAmb.value.set(.22,.12,.20);L.uFogD.value=.06;L.uFog0.value=9;L.uFog.value.set(.05,.01,.02);o.sfondo=alcol?[.022,.006,.022]:[.045,.010,.010];
    const en=inn(1.65,2,b),a=(alcol?-1:1)*mix(-.45,.35,b/2),z=alcol?mix(11.5,13.6,ss(0,1.6,b)):mix(4,13.4,out(0,1.1,b,3));cam.position.set(Math.sin(a)*z,mix(-.9,.6,b/2),Math.cos(a)*z);const g=V(0,.45*(alcol?1:.4),0);cam.position.lerp(V(0,0,1.1),en);g.lerp(V(0,0,0),en);cam.lookAt(g);cam.rotateZ(mix(-.12,.12,b/2));scossa(cam,t,.025*p*cr);
    o.fuoco=Math.max(.8,cam.position.distanceTo(V(0,0,.6)));o.apertura=1.0;o.radiale=.35*(1-out(0,.25,b))+.04*p*cr+.45*en;o.lampo=Math.max((alcol?.7:.95)*(1-ss(0,.14,b)),.85*inn(.7,1,en));o.lampoC=[1,.68,.2];o.bagliore=.62;o.aberr=.004+.008*p;o.su=250*(1-en);
  }}}

// ---------- i freni sotto l'alcol
function freni(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),D=[[0,0,0,1],[-3.6,4.0,-5,1],[3.7,4.4,-6.5,1],[-3.9,-4.3,-6,1],[3.8,-3.6,-4.6,1]].map(q=>{const g=new THREE.Group(),f=modello('freno',L),p=modello('pinza',L),c=modello('colata',L);g.add(f,p,c);g.position.set(q[0],q[1],q[2]);S.add(g);return {g,f,p,c}}),sc=new Sciame(600,L),go=new Sciame(600,L);S.add(sc,go);
  return {S,cam,L,upd(b,t,o){const p=colpo(b);L.uTime.value=t;let calda=0;
    D.forEach((d,i)=>{const rit=i*.16,riv=ss(.62+rit,1.55+rit,b),mol=ss(1.05+rit,1.45+rit,b);
      // prima frena a colpi, poi l'alcol la addormenta e il disco gira libero
      const tb=b*4,n=Math.floor(tb),fr=tb-n,ang=b<1.05?(n+out(0,.55,fr,3))*.75:.75*4.2+((b-1.05)*4)*.75+Math.pow(Math.max(0,b-1.2),2)*5.5;
      d.f.rotation.z=-ang*(i%2?-1:1);const st=(1-mol)*p;d.p.position.set(mol*.42,-mol*.18,mol*.25);d.p.rotation.z=-.35*mol+.03*Math.sin(t*3)*mol;d.p.scale.set(1,1,1-.07*st);d.f.u.uCaldo.value=(1-mol)*(.10+1.2*p);d.c.u.uRiv.value=riv;const sal=b-1.8-rit*.6;d.p.u.uCen.value.set(1.55,0,-.1);d.p.u.uEsp.value=sal>0?6.5*(1-Math.pow(1-cl(sal/1.3),2.2)):0;d.p.u.uChiudi.value=ss(.35,1.1,sal);d.g.scale.setScalar(1+(sal>0?.10*Math.exp(-sal*9)+.045*p:0));d.g.rotation.set(-.12,.30-.1*b+(i?.25:0),i*.7);if(!i)calda=st});
    for(let i=0;i<600;i++){const ph=(b*4+hash(i)*.15)%1,a=-.5+hash(i*3)*1.1,v=(1+3.2*hash(i*5))*ph;sc.set(i,1.75+Math.cos(a+1.1)*v,Math.sin(a+1.1)*v-ph*ph*1.5+.3,.35+(hash(i*7)-.3)*v,.045*(1-ph)*(b<1.1?1:0)*(hash(i*9)<.5?1:0),1,.62,.18,5*(1-ph),ph*8+i)} sc.fatto();
    for(let i=0;i<600;i++){const f=(hash(i)+t*.5)%1,v=ss(.6,.9,b);go.set(i,(hash(i*3)-.5)*7,5-f*10,-3+hash(i*5)*5,(.03+.07*hash(i*7))*v,1,.42,.03,.8,t*2+i)} go.fatto();
    const am=ss(.6,1.3,b);punto(L,0,[1.7,.3,1.4],[1.5+6*calda,.5+1.8*calda,.2],1.1);punto(L,1,[-1.2,2.4,2.4],[.8+2.6*am,.5+1.0*am,.2],1.7);punto(L,2,[-2.6,-2,2.2],[.6,.7,2.8],2);punto(L,3,[0,0,-2.5],[1.2,.4,2.6],3);
    L.uKeyC.value.set(1.9,1.55,1.6);L.uRimC.value.set(.55,.7,2.8);L.uAmb.value.set(.20,.17,.42);L.uFogD.value=.11;L.uFog0.value=9;L.uFog.value.set(.018,.012,.06);o.sfondo=[.012,.008,.040];
    const en=inn(2.7,3,b),a=mix(-.55,.42,ss(0,3,b)),z=mix(17,14.2,out(0,.8,b))+.7*ss(1.2,2.6,b);cam.position.set(Math.sin(a)*z,mix(1.8,-.7,b/3),Math.cos(a)*z);cam.position.lerp(V(0,0,.9),en);cam.lookAt(V(.1,.35*(1-en),0));cam.rotateZ(mix(.10,-.12,b/3)+.05*Math.sin(t*2)*am);const bot=b>1.8?Math.exp(-(b-1.8)*7):0;scossa(cam,t,.05*calda+.12*bot);
    o.fuoco=Math.max(.7,cam.position.distanceTo(V(0,0,.4)));o.apertura=.9;o.radiale=.3*(1-out(0,.2,b))+.04*calda+.5*en;o.lampo=Math.max(.8*(1-ss(0,.12,b)),.8*en);o.lampoC=[1,.62,.2];o.bagliore=.72;o.aberr=.004+.010*calda+.006*am+.02*bot;o.lampo=Math.max(o.lampo,.35*bot);o.su=250*(1-en);
  }}}

const chi=bar();
const R=[[0,4,chi,0],[4,6,brace()],[6,6.8,galleria('fumo'),.8],[6.8,8,torace()],[8,9,galleria('vena'),1],[9,10,cervello()],[10,12,recettore()],[12,14,neurone(false)],[14,16,neurone(true)],[16,19,freni()],[19,23,chi,1]];
export const TAGLI=R.map(r=>r[0]);
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();if(o.occhiPos)o.proietta=o.occhiPos();return {S:r[2].S,cam:r[2].cam,o,b}}
