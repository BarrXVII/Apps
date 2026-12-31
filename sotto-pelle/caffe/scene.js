// Le scene del secondo film: stessa ossatura del primo (volto, tuffo, viaggio, ritorno), nel buio, a 174 bpm.
// Verde acido = caffeina, viola = adenosina (il sonno). Il tempo e' in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame} from '../motore.js';
import {Testa,faccia_} from './attori.js';
export const BPM=174, BEAT=60/BPM, BAR=4*BEAT, BATTUTE=25, DURATA=BATTUTE*BAR;
const TAU=Math.PI*2, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const colpo=b=>Math.exp(-((b*4)%1)*4.5);            // 1 sul battito, poi cala
const base=()=>({sfondo:[.02,.01,.03],fuoco:5,apertura:.8,bagliore:.8,espo:.80,su:0,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.75,sat:1.12,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])};
const orienta=(m,d)=>m.quaternion.setFromUnitVectors(V(1,0,0),V(...d).normalize());
const FOVV=30; const nuovaCam=()=>new THREE.PerspectiveCamera(FOVV,9/16,.05,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};


// ---------- lui, in cucina al buio (apertura e chiusura)
function cucina(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=new Testa(L),bu=modello('busto',L),tz=modello('tazza_mano',L),mo=modello('moka',L),va=new Sciame(520,L),citta=new Sciame(300,L),scaf=new Sciame(1700,L),fu=new Sciame(120,L),col=new THREE.Group();
  col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);col.add(te);S.add(col,bu,tz,mo,va,citta,scaf,fu);
  // mensole con tazze e barattoli, finestra sulla citta'
  let k=0;for(let r=0;r<6;r++)for(let j=0;j<13;j++){const x=(j-6)*.95+hash(r*31+j)*.25,y=-3.9+r*1.55,h=2+Math.floor(hash(j*7+r)*3),c=[[.10,.42,.12],[.30,.12,.50],[.50,.24,.05],[.34,.30,.26],[.06,.20,.22]][Math.floor(hash(j*3+r*11)*5)];
    for(let q=0;q<h;q++)for(let w=0;w<2;w++)if(k<1100)scaf.set(k++,x+w*.27,y+q*.27,-6.4,.26,...c,.05,0,1,.8);if(k<1100)scaf.set(k++,x+.60,y+.27,-6.4,.15,...c,.05,0,1,.8)}
  for(;k<1700;k++){const r=k%6,x=-7+Math.floor(k/6)*.05;scaf.set(k,x,-4.18+r*1.55,-6.5+hash(k*3)*.5,.22,.13,.07,.05,0,0,1)}scaf.fatto();
  for(let i=0;i<300;i++){const c=[[.45,1,.25],[.6,.35,1],[1,.55,.15]][i%3],e=3+hash(i)*9;citta.set(i,(hash(i*3)-.5)*13,(hash(i*7)-.5)*15,-8-hash(i*5)*4,.05+.05*hash(i*9),...c,hash(i*11)<.5?e:0)}citta.fatto();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);let e,rx=0,ry=0,rz=0,acc=0;L.uTime.value=t;
    mo.position.set(1.75,-2.0,-2.6);mo.scale.setScalar(.95);mo.u.uTintaK.value=.75;mo.u.uTinta.value.set(.10,.10,.17);mo.rotation.set(0,-.5,.04*Math.sin(t*40));let vap=[1.55,-.6,-2.6,1];let mira,pos;
    if(!fin){
      // 0..4: sbadiglia, beve, gli si accendono gli occhi, la bocca si apre e ci si entra
      const beve=ss(1.42,1.72,b)*(1-ss(2.18,2.36,b)),su=back(1.05,1.42,b)*(1-inn(2.25,2.55,b)),sco=b>2.62?Math.exp(-(b-2.62)*4.5):0;acc=ss(2.62,2.68,b)*(1-.2*ss(2.8,3.1,b));
      e=faccia_(['sbadiglio',1-ss(.55,.85,b)],['sonno',ss(.62,.9,b)],['beve',ss(1.36,1.5,b)],['sonno',ss(2.28,2.4,b)*.8],['scossa',ss(2.60,2.67,b)],['deciso',ss(2.95,3.15,b)*.8],['urlo',back(3.38,3.66,b)]);
      e.jaw*=1+.05*Math.sin(t*17)*(b<.6?1:0);if(b>1&&b<1.4){e.gx=1.1*ss(1.0,1.1,b);e.gy=-.7*ss(1,1.1,b);e.open+=.15}if(b>1.0&&b<1.06)e.open=.05;e.eye=mix(1,e.eye,.6);e.hair*=.7;
      rx=mix(-.20,.04,ss(.5,.9,b))-.20*beve-.10*sco-.06*ss(3.4,3.7,b)+.02*Math.sin(t*1.7);ry=-.10+.05*Math.sin(t*.9)+.14*ss(1.02,1.12,b)*(1-ss(1.4,1.5,b))+.10*ss(2.7,3.3,b);rz=.06*(1-ss(.5,.9,b))+.02*Math.sin(t*1.3)+.015*Math.sin(t*63)*sco;
      tz.visible=b>1.02&&b<2.58;tz.position.set(mix(.72,.06,beve),mix(-3.5,mix(-1.25,-.93,beve),su),mix(1.30,1.33,beve));tz.rotation.set(mix(.12,-.62,beve),mix(-.3,-.05,beve),mix(-.14,.04,beve));if(tz.visible)vap=[tz.position.x,tz.position.y+.45,tz.position.z,1-beve];
      const vic=out(0,.55,b,4),en=inn(3.5,3.97,b,2.2);pos=V(mix(0,mix(.55,-.35,ss(.5,3.4,b)),vic),mix(-.10,-.05,vic),mix(3.0,mix(8.1,7.0,ss(.6,3.4,b)),vic)-.55*ss(2.6,2.68,b));mira=V(0,mix(-.15,.10,vic),.3);pos.lerp(V(0,-.60,.50),en);mira.lerp(V(0,-.66,-.4),ss(3.4,3.65,b));
      o.fuoco=mix(pos.z-.75,.7,en);o.radiale=.22*(1-out(0,.4,b))+.14*sco+.45*en;o.aberr=.004+.012*sco;o.lampo=Math.max(.20*sco,.9*inn(.8,1,en));o.lampoC=en>.3?[1,.45,.12]:[.5,1,.25];o.su=250*(1-en);o.occhi=acc;o.ombra=1;pos.x+=Math.sin(t*61)*(.006*p+.05*sco);pos.y+=Math.cos(t*73)*(.006*p+.05*sco);
    }else{
      // 0..4: di nuovo lui. Gli occhi sfarfallano e si spengono, la testa cade
      const sp=ss(1.55,2.0,b),tic=1-sp*(.5+.5*Math.sign(Math.sin(b*70))),cade=inn(2.5,2.95,b,2)*(1-back(3.0,3.12,b))+inn(3.35,3.95,b,2);acc=b<2.02?(1+.25*p)*Math.max(.12,tic)*(1-.6*sp):0;
      e=faccia_(['deciso',1],['sonno',sp],['dorme',cade],['sveglio',ss(3.0,3.06,b)*(1-ss(3.18,3.4,b))],['dorme',ss(3.3,3.8,b)]);e.eye=1;
      rx=.03+.08*sp+.34*cade;ry=-.12+.22*ss(0,3,b);rz=.03*Math.sin(t)+.10*cade;tz.visible=true;tz.position.set(.70,-1.42-.10*sp-.12*cade,1.30);tz.rotation.set(.12,-.3,-.12);vap=[.70,-.97-.1*sp-.12*cade,1.3,1-.6*sp];
      const z=mix(3.0,7.7,out(0,.7,b,4))-.5*ss(2,4,b);pos=V(mix(-.5,.35,ss(0,4,b)),.02,z);mira=V(0,.02,.3);const q=.005*p*(1-sp)+.03*Math.exp(-Math.abs(b-2)*20);pos.x+=Math.sin(t*61)*q;pos.y+=Math.cos(t*73)*q;
      o.fuoco=z-.75;o.su=250;o.radiale=.35*(1-out(0,.3,b));o.sat=mix(1.12,.62,sp);o.ombra=1-ss(3.9,4,b);o.lampo=.8*(1-ss(0,.12,b));o.lampoC=[.5,.25,1];o.occhi=acc*.8;o.apertura=.9;
    }
    te.volto(e);col.rotation.set(rx,ry,rz);bu.rotation.set(0,ry*.25,rz*.2);const vi=te.m[0].u;vi.uOcchi.value=.10+acc*(2.3+.7*p);vi.uOcchiC.value.set(.55,2.2,.18);vi.uIride.value.set(.16,.45,.20);
    for(let i=0;i<520;i++){const m=i%3==0||!tz.visible,q=m?[1.55,-.6,-2.6,1]:vap,a=(hash(i)+t*.42)%1;va.set(i,q[0]+Math.sin(a*7+t*2)*.12*a+(hash(i*3)-.5)*.35*(.4+a),q[1]+a*(m?1.9:1.25),q[2]-a*.2+(hash(i*7)-.5)*.3,(.018+.032*a)*(1-a)*1.4*q[3],.42,.50,.46,.12,t+i)}va.fatto();
    for(let i=0;i<120;i++){const a=(hash(i)+t*2.4*(.7+hash(i*3)*.5))%1,an=hash(i*5)*TAU,w=.42*(1-a*.5);fu.set(i,1.75+Math.cos(an)*w,-3.25+a*.35,-2.6+Math.sin(an)*w,.06*(1-a),.15,mix(.35,.8,a),1,4)}fu.fatto();
    punto(L,0,[1.4,-2.2,-.6],[.5,1.3,4],1.3);punto(L,1,[0,.1,1.5],[acc*2.2,acc*7,acc*.7],.55);punto(L,2,[2.6,-.6,1.2],[1.5+.5*p,.35,2.6+p],1.7);punto(L,3,[-2.5,1.2,.4],[.35,1.2,.35],1.5);
    L.uKey.value.set(-.6,.65,.75).normalize();L.uKeyC.value.set(1.75,1.45,1.2);L.uRimC.value.set(1.1,.55,2.4);L.uAmb.value.set(.20,.20,.34);L.uAmb2.value.set(.12,.09,.10);L.uFogD.value=.035;L.uFog0.value=5.5;L.uFog.value.set(.018,.020,.045);o.sfondo=[.010,.010,.026];o.vign=.8;o.bagliore=.75;o.apertura=1;
    cam.position.copy(pos);cam.lookAt(mira);o.occhiPos=()=>[V(-.275,.055,.70),V(.275,.055,.70)].map(v=>v.applyMatrix4(te.matrixWorld).project(cam));
  }}}

// ---------- il chicco che brucia
function chicco(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ch=modello('chicco',L),pio=[...Array(16)].map(()=>modello('chicchino',L)),raggi=new Sciame(1720,L),anello=new Sciame(64,L),sc=new Sciame(1000,L);S.add(ch,...pio,raggi,anello,sc);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),r=ss(.98,1.04,b),en=inn(1.62,2,b),sp=b>=1?Math.exp(-(b-1)*3):0;L.uTime.value=t;
    ch.rotation.set(-.25+.15*Math.sin(t*2),mix(-.7,.45,out(0,1.6,b)),.95+t*.10+.5*r);ch.scale.setScalar(1.18+.09*p);ch.u.uBrace.value=1.0+1.4*p+.8*r;
    let k=0;const col=[mix(1,.35,r),mix(.42,1,r),mix(.05,.10,r)],gir=t*.35+r*(b-1)*4.5;
    for(let i=0;i<40;i++){const a=i/40*TAU+gir;for(let j=0;j<43;j++){const q=2.35+j*.20,alt=i%2;raggi.set(k++,Math.cos(a)*q,Math.sin(a)*q,-2.2-j*.05+(alt?.28:0)+.1*Math.sin(j*.7-t*9),.215*(1+q*.06),...(alt?col:[col[0]*.22,col[1]*.16,.03]),alt?.10+.7*Math.exp(-Math.abs(j-((b*4)%1)*30)*.35):.05,a,1.5708,1)}}raggi.fatto();
    for(let i=0;i<64;i++){const a=i/64*TAU-t*.5,on=(i+Math.floor(b*16))%4==0?4:.7;anello.set(i,Math.cos(a)*2.2,Math.sin(a)*2.2,-1.6,.12,mix(1,.5,r),mix(.65,1,r),mix(.2,.2,r),on*(1+p*.5),a)}anello.fatto();
    for(let i=0;i<1000;i++){const ph=(b*4+hash(i)*.25)%1,ba=Math.floor(b*4+hash(i)*.25),h=j=>hash(i*7.3+ba*91+j),a=h(1)*TAU,z=h(2)*2-1,q=Math.sqrt(1-z*z),v=(1.0+2.8*h(3)*h(3))*(1-Math.pow(1-ph,2.2)),v2=h(5)<.25+.5*r;sc.set(i,Math.cos(a)*q*v,Math.sin(a)*q*v-ph*ph*.3,z*v+.3,(.028+.05*h(4))*(1-ph),...(v2?[.4,1,.15]:[1,.42,.05]),h(6)<.7?3.2*(1-ph):.05,ph*8*h(7),i)}sc.fatto();
    pio.forEach((c,i)=>{const f=(hash(i)+b*.55)%1,a=i*2.4;c.position.set(Math.cos(a)*(1.5+1.1*hash(i*3)),6-f*12,-1+2.4*hash(i*5));c.rotation.set(t*2+i,t*1.4+i,i);c.scale.setScalar(.16+.12*hash(i*7))});
    punto(L,0,[.3,.2,1.7],[4+4*p,1.6+1.2*p+3*r,.25],1.0);punto(L,1,[0,0,-1.3],[3*(1-r)+1.2,1.6+2*r,.3],1.6);punto(L,2,[2,2.4,2],[1.6,1.1,.7],2);punto(L,3,[-2,-1.5,1.6],[.7+.6*r,.4+2*r,.5],1.6);
    L.uKeyC.value.set(1.7,1.3,.95);L.uRimC.value.set(mix(2.4,.8,r),mix(1.2,2.4,r),.3);L.uAmb.value.set(.24,.15,.12);L.uFogD.value=.03;L.uFog0.value=5;L.uFog.value.set(.05,.022,.010);o.sfondo=r>.5?[.010,.026,.010]:[.036,.014,.006];
    const a=mix(-.4,.32,b/2);cam.position.set(Math.sin(a)*9.6,mix(-.9,.35,b/2),Math.cos(a)*mix(11.0,9.4,out(0,.5,b)));cam.position.lerp(V(0,0,.5),en);cam.lookAt(0,0,en>.96?-3:0);scossa(cam,t,.03*p+.06*sp);
    o.fuoco=mix(cam.position.length()-.7,1.4,en);o.apertura=.75;o.radiale=.30*(1-out(0,.3,b))+.06*p+.5*en;o.lampo=Math.max(.9*(1-ss(0,.13,b)),.55*Math.exp(-Math.max(0,b-1)*22)*(b>=1?1:0),.7*inn(.8,1,en));o.lampoC=b<.5?[1,.45,.12]:b<1.5?[.45,1,.2]:[1,.5,.15];o.bagliore=.62;o.aberr=.004+.010*p;o.su=150*(1-en);
  }}}

// ---------- gola e vena
function galleria(tipo){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam();cam.fov=58;cam.updateProjectionMatrix();const f=tipo=='fumo',NA=66,NZ=190,PAS=.175;
  const m=new Sciame(NA*NZ,L),pol=new Sciame(1300,L);S.add(m,pol);const cx=z=>Math.sin(z*.22)*.75,cy=z=>Math.cos(z*.17)*.55;
  let k=0;for(let j=0;j<NZ;j++)for(let i=0;i<NA;i++){const z=-j*PAS,a=i/NA*TAU,n=Math.sin(a*3+z*1.1)*.5+Math.sin(a*5-z*2.1+2)*.35+hash(k)*.8-.4,an=f?.34*Math.pow(Math.abs(Math.sin(z*1.6)),3):.13*Math.sin(z*2.2+a*2);const R=2.0+n*.13-an;const h=hash(k*3);
    const c=f?(h>.55+.4*Math.sin(z*.4)?[.16,.07,.03]:[.46,.16+.1*h,.13]):[.62+.2*h,.05,.07];const ao=cl(.62+.35*(-n)+an*.9,.25,1);
    m.set(k,cx(z)+Math.cos(a)*R,cy(z)+Math.sin(a)*R,z,.205,...c,0,a,1.5708*0,ao);k++} m.fatto();
  const es=[...Array(f?7:8)].map(()=>{const e=modello('caffeina',L);S.add(e);return e}),gl=f?[]:[...Array(17)].map(()=>{const g=modello('globulo',L);S.add(g);return g});
  return {S,cam,L,upd(b,t,o,q){const p=colpo(b),N=q||1;L.uTime.value=t;const z0=-1-(b/N)*(f?16:15)-.25*p*0;
    cam.position.set(cx(z0)*.9,cy(z0)*.9,z0);cam.lookAt(cx(z0-4),cy(z0-4),z0-4);cam.rotation.z=(f?1:-1)*(.25-b/N*.5);scossa(cam,t,.012*p);
    es.forEach((e,i)=>{const z=z0-2.6-i*.95-.35*Math.sin(t*3+i*2)-(i?0:.0),a=i*2.4+t*1.1,r=i==0?.10:.42+.4*hash(i);e.position.set(cx(z)+Math.cos(a)*r,cy(z)+Math.sin(a)*r-.05,z);e.rotation.set(t*2.1+i,t*1.4+i*2,i);e.scale.setScalar((i==0?.27:.10+.07*hash(i*3))*(1+.14*p))});
    gl.forEach((g,i)=>{const giro=((i*1.13+b/N*13.5*(1+.25*hash(i)))%19),z=z0+1.5-giro-0,a=i*2.399+t*.35,r=.75+.65*hash(i*5);const zz=z0-17+giro;g.position.set(cx(zz)+Math.cos(a)*r,cy(zz)+Math.sin(a)*r,zz);g.rotation.set(t*1.3+i,i*2+t*.7,i*3);g.scale.setScalar(.40+.14*hash(i*9))});
    for(let i=0;i<1300;i++){const z=z0-((hash(i)*18+t*(f?2:5)*(.4+hash(i*2)))%18),a=hash(i*3)*TAU+t*.4*(f?1:0),r=(f?1.55:1.7)*Math.sqrt(hash(i*5));const br=i%9==0;pol.set(i,cx(z)+Math.cos(a)*r,cy(z)+Math.sin(a)*r,z,(f?.045:.03)*(.4+hash(i*7)),...(br?(f?[1,.35,.08]:[.35,1,.2]):(f?[.40,.20,.09]:[.75,.10,.10])),br?3:.08,t*2+i)} pol.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.4],[1.6+.8*p,5+3*p,.9],.9);punto(L,1,[cx(z0-9),cy(z0-9),z0-9],f?[5+3*p,1.3,.35]:[8+5*p,1.3,.6],3.2);punto(L,2,[cam.position.x,cam.position.y+.6,z0-.6],f?[1.8,1.3,1.2]:[2.6,1.1,.9],1.7);punto(L,3,[cx(z0-5),cy(z0-5)+1,z0-5],f?[1.4,.6,.2]:[2.2,.4,.4],1.6);
    L.uKey.value.set(.2,.9,.5).normalize();L.uKeyC.value.set(.35,.28,.30);L.uRimC.value.set(.15,.10,.22);L.uAmb.value.set(.16,.13,.20);L.uFogD.value=.13;L.uFog0.value=3;L.uFog.value.set(...(f?[.085,.035,.012]:[.15,.008,.020]));o.sfondo=L.uFog.value.toArray();
    o.fuoco=2.7;o.apertura=.9;o.radiale=.02+.04*p;o.su=230;o.bagliore=.8;o.ombra=ss(0,.05,b);o.lampo=f?0:.8*(1-ss(0,.12,b));o.lampoC=[1,.12,.12];
    if(f){const e2=inn(N-.18,N,b);o.radiale+=.4*e2;o.lampo=.8*e2;o.lampoC=[1,.45,.12]}else{const e2=inn(N-.15,N,b);o.radiale+=.4*e2;o.lampo=Math.max(o.lampo,.8*e2);if(b>.5)o.lampoC=[.35,1,.2]}
  }}}

// ---------- cuore
function torace(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),c=modello('cuore',L),po=modello('polmoni',L),pol=new Sciame(800,L),es=[...Array(9)].map(()=>modello('caffeina',L));S.add(c,po,pol,...es);
  const via=new THREE.CatmullRomCurve3([V(-2.4,.7,.6),V(-1.3,1.05,.75),V(-.1,1.15,.95),V(.45,.5,1.15),V(.2,-.3,1.35),V(-.5,-.7,1.3),V(-.7,.3,1.0),V(-.35,1.3,.7),V(.15,2.1,.5),V(.5,3.6,.4)]);
  return {S,cam,L,upd(b,t,o){const fb=(b*2)%1,bt=Math.exp(-fb*5)+.55*Math.exp(-Math.max(0,fb-.3)*7)*(fb>.3?1:0),N=1.25;L.uTime.value=t;c.u.uPulse.value=bt;po.u.uGonfia.value=.05*Math.sin(b*3);po.position.set(0,.1,-1.3);po.scale.setScalar(1.04);c.rotation.set(0,-.25+b*.4,-.06*bt);
    es.forEach((e,i)=>{const q=cl(b/N*1.05-i*.055+.12);e.position.copy(via.getPoint(q));e.position.x+=Math.sin(i*5+t*3)*.08;e.rotation.set(t*3+i,t*2,i);e.scale.setScalar((i?.09:.15)*(1+.2*bt)*ss(0,.03,q)*(1-ss(.97,1,q)))});
    for(let i=0;i<800;i++){const a=hash(i)*TAU,r=1.5+3*hash(i*3);pol.set(i,Math.cos(a+t*.1)*r,(hash(i*5)-.5)*9+Math.sin(t+i)*.1,Math.sin(a)*r-.5,.02+.035*hash(i*7),...(i%5?[.9,.12,.10]:[1,.6,.25]),i%5?.5:3,t+i)} pol.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.3],[2,6.5,1.2],.7);punto(L,1,[0,-.4,2.6],[1.4+3.6*bt,.4+.5*bt,.25],1.7);punto(L,2,[0,1,-2.6],[5,.5,.5],2.6);punto(L,3,[2.6,-1.5,1],[1.4,.3,1.6],1.6);
    L.uKeyC.value.set(2.3,1.9,1.75);L.uRimC.value.set(.7,1.9,.7);L.uAmb.value.set(.20,.17,.30);L.uFogD.value=.07;L.uFog0.value=8;L.uFog.value.set(.09,.01,.025);o.sfondo=[.045,.007,.016];
    const a=mix(.55,-.45,b/N),en=inn(N-.3,N,b),z=mix(15.5,12.6,out(0,.9,b));cam.position.set(Math.sin(a)*z,mix(-.8,.7,b/N),Math.cos(a)*z);const g=V(.1,.35,0);cam.position.lerp(V(.2,-.2,1.6),en);cam.lookAt(g.lerp(V(.2,-.3,0),en));scossa(cam,t,.02*bt);
    o.fuoco=Math.max(.8,cam.position.distanceTo(V(.1,0,.8)));o.apertura=.9;o.radiale=.3*(1-out(0,.25,b))+.03*bt+.45*en;o.lampo=Math.max(.8*(1-ss(0,.12,b)),en*.8);o.lampoC=[1,.2,.15];o.aberr=.004+.008*bt;o.su=230*(1-en);
  }}}

// ---------- testa in sezione
function cervello(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=modello('testa',L),st=new Sciame(700,L),sci=new Sciame(1100,L),es=[...Array(8)].map(()=>modello('caffeina',L));S.add(te,st,sci,...es);
  const via=new THREE.CatmullRomCurve3([V(-.55,-2.6,.65),V(-.46,-1.6,.65),V(-.30,-.7,.65),V(-.15,.1,.75),V(.0,.55,.82)]);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),arr=ss(.62,.72,b);L.uTime.value=t;te.rotation.y=0;
    es.forEach((e,i)=>{const q=cl(b*1.45-i*.07);e.position.copy(via.getPoint(q));e.position.x+=Math.sin(i*4+t*4)*.10*(i?1:0);e.rotation.set(t*3+i,t*2+i,0);e.scale.setScalar((i?.075:.15)*(1+.2*p))});
    for(let i=0;i<700;i++){st.set(i,(hash(i)-.5)*12,(hash(i*3)-.5)*16,-3-hash(i*5)*6,.02+.03*hash(i*7),.55,.35,1,hash(i*9)<.4?3.5:.4)} st.fatto();
    for(let i=0;i<1100;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),x=cl((b-.66)*2.2-hash(i*5)*.25),r=.25+1.35*x;sci.set(i,Math.cos(a)*q*r,.58+Math.sin(a)*q*r*.8,.45+Math.abs(z)*r*.5,(x>0?1:0)*.042*(1-x*.8)*(.4+hash(i*11)),...(i%3?[.4,1,.2]:[1,.65,.2]),3*(1-x),t*3+i)} sci.fatto();
    const e=es[0].position;punto(L,0,[e.x,e.y,e.z+.3],[2,7,1.2],.65);punto(L,1,[0,.75,1.5],[arr*(2.6+3*p),arr*(1.1+1.2*p),arr*.3],1.0);punto(L,2,[-2,-2,1.6],[1.1,.4,2.6],2);punto(L,3,[1.9,1.6,1.2],[1.5,.7,.7],1.4);
    L.uKeyC.value.set(1.9,1.75,1.9);L.uRimC.value.set(1.3,.6,3.4);L.uAmb.value.set(.26,.17,.48);L.uFogD.value=.05;L.uFog0.value=9;L.uFog.value.set(.025,.010,.06);o.sfondo=[.014,.006,.034];
    const en=inn(.78,1,b),a=mix(-.5,.22,b),z=mix(12,10.2,b);cam.position.set(Math.sin(a)*z,mix(-2.0,.6,out(0,.8,b)),Math.cos(a)*z);const g=V(.05,mix(-.9,.12,out(0,.7,b)),0);cam.position.lerp(V(0,.6,1.0),en);g.lerp(V(0,.6,0),en);cam.lookAt(g);scossa(cam,t,.012*p);
    o.fuoco=Math.max(.7,cam.position.distanceTo(V(0,.3,.55)));o.apertura=.8;o.radiale=.3*(1-out(0,.2,b))+.45*en;o.lampo=Math.max(.8*(1-ss(0,.12,b)),en*.7);o.lampoC=b<.5?[.35,1,.2]:[.55,.25,1];o.bagliore=.8;o.su=230*(1-en);
  }}}

// ---------- il posto dell'adenosina
function recettore(caffe){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),pe=[...Array(5)].map(()=>modello('petalo',L)),e=modello(caffe?'caffeina':'adenosina',L),vec=modello('adenosina',L),rim=[...Array(caffe?6:0)].map(()=>modello('adenosina',L)),N=72,mem=new Sciame(N*N,L),soc=new Sciame(72,L),ion=new Sciame(1000,L),pol=new Sciame(400,L);S.add(...pe,e,vec,...rim,mem,soc,ion,pol);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),cad=inn(.35,.75,b,2.2),scat=b>.75?Math.exp(-(b-.75)*9):0,ap=caffe?0:.34*back(.98,1.3,b)+.05*p*ss(1,1.2,b),en=inn(1.6,2,b);L.uTime.value=t;
    pe.forEach((m,i)=>{const a=i/5*TAU+.3+.35*ap,r=.80+.46*ap;m.position.set(Math.cos(a)*r,-.1+.12*scat,-Math.sin(a)*r);m.rotation.set(0,a,-.24*ap,'YXZ');m.scale.setScalar(.92)});
    let k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-N/2+.5)*.2,z=(j-N/2+.5)*.2-1.2,r=Math.hypot(x,z),on=Math.sin(x*1.5+t*1.1)*.12+Math.cos(z*1.3-t*.9)*.12+.45*Math.exp(-Math.pow((r-(b-.75)*9),2)*1.2)*(b>.75?1:0),h=hash(k),bu=.42*Math.pow(.5+.5*Math.sin(x*2.6+Math.sin(z*1.7)*1.2),2)*Math.pow(.5+.5*Math.cos(z*2.5),1);const v=r>1.95;mem.set(k++,x,-.75+on+bu+(h-.5)*.12,z,v?.205:0,...(caffe?[.10+.06*h,mix(.26,.46,h*.5+bu),mix(.24,.20,bu*2)]:[mix(.24,.40,h*.5+bu),.12+.06*h,mix(.46,.62,bu)]),0,0,0,cl(.45+bu+.3*h))} mem.fatto();
    const ay=1.12+.10*p*(b<.75?1:0); for(let i=0;i<72;i++){const s=Math.floor(i/12),q=(i%12)/12,a0=s/6*TAU+Math.PI/6,a1=(s+1)/6*TAU+Math.PI/6,R=.68+.75*ap;soc.set(i,mix(Math.cos(a0),Math.cos(a1),q)*R,ay-.02,mix(Math.sin(a0),Math.sin(a1),q)*R,.10,...(b<.75?[.95,.62,.45]:caffe?[.4,1,.15]:[.6,.35,1]),b<.75?.25+.8*p:2.2*Math.exp(-(b-.75)*2.2)+.6)} soc.fatto();
    e.scale.setScalar(.60*(1+.25*scat));const giu=0;e.position.set(mix(1.5,0,cad),mix(4.6,1.12,cad)+.25*scat*Math.sin((b-.75)*40)*(b>.75?1:0)-giu*0,mix(1.2,0,cad));e.rotation.set(-Math.PI/2+(1-cad)*6,(1-cad)*4,0);e.position.y+=giu*1.0;
    // l'adenosina gia' seduta viene scalzata; le altre arrivano, sbattono e rimbalzano
    vec.visible=!!caffe;if(caffe){const f=Math.max(0,b-.72)*BAR,q=cl(f/.03);vec.scale.setScalar(.60);vec.position.set(-f*7.5,1.12+.06*p*(1-q)+f*6.5-f*f*6,f*1.6);vec.rotation.set(-Math.PI/2-f*7,f*5,0);
      rim.forEach((r,i)=>{const n=1+i*.125,f=(b-n)/.16,g=i%2?1:-1,h=f<0?-f:f*.9;r.visible=f>-1.6&&f<4;r.scale.setScalar(.40);r.position.set(g*(f<0?h*.5:.25+h*1.5),1.75+(f<0?h*2.6:h*1.5-h*h*.35),.3+(f<0?0:h*.5)*(i%3-1));r.rotation.set(-Math.PI/2+h*2*g,h*3,0)})}
    for(let i=0;i<1000;i++){const v=caffe?0:ss(.8,1.0,b),f=(hash(i)+t*(1.3+hash(i*3)*.6))%1,a=hash(i*5)*TAU+f*2.5,r=mix(.3,3.6,f)*(.4+.6*hash(i*7));ion.set(i,Math.cos(a)*r,mix(.6,-3.4,f),Math.sin(a)*r,(.045+.05*hash(i*9))*v*Math.min(1,f*6),...(i%3?[.6,.35,1]:[.95,.85,1]),i%3?1.3:.8,t*4+i)} ion.fatto();
    for(let i=0;i<400;i++){pol.set(i,(hash(i)-.5)*9,hash(i*3)*6-1,(hash(i*5)-.5)*8,.02+.03*hash(i*7),.45,.4,1,hash(i*9)<.3?4:.4,t+i)} pol.fatto();
    punto(L,0,[e.position.x,e.position.y+.3,e.position.z+.3],caffe?[1.6+2*scat,4+6*scat,.8]:[2+2*scat,1+1*scat,5+5*scat],1.0);punto(L,1,[0,-.4,0],[5*ap*(1+.6*p),1.6*ap,9*ap],1.0);punto(L,2,[-3,2.5,3],[1.6,.6,1.7],2.2);punto(L,3,[3,1,-3],[.5,.5,2.6],2.6);
    L.uKey.value.set(-.4,.85,.5).normalize();L.uKeyC.value.set(1.9,1.4,1.5);L.uRimC.value.set(...(caffe?[.5,2.0,.7]:[1.0,.5,2.6]));L.uAmb.value.set(...(caffe?[.14,.26,.26]:[.22,.15,.42]));L.uFogD.value=.09;L.uFog0.value=8;L.uFog.value.set(...(caffe?[.006,.035,.030]:[.022,.010,.070]));o.sfondo=caffe?[.004,.022,.020]:[.014,.007,.046];
    const a=mix(-.35,.45,b/2),z=mix(12.6,11.2,b/2),el=mix(.62,1.0,ss(.2,1.7,b));cam.position.set(Math.sin(a)*Math.cos(el)*z,Math.sin(el)*z,Math.cos(a)*Math.cos(el)*z);const g=V(0,.42,0);cam.position.lerp(V(0,1.7,.02),en);g.lerp(V(0,-2,0),en);cam.lookAt(g);scossa(cam,t,.01*p+.07*scat);
    o.fuoco=Math.max(1,cam.position.distanceTo(V(0,1,.2)));o.apertura=.95;o.radiale=.3*(1-out(0,.2,b))+.10*scat+.5*en;o.lampo=Math.max(.7*(1-ss(0,.12,b)),.30*scat,.8*inn(.8,1,en));o.lampoC=b<.5?[.5,.3,.9]:caffe?[.5,1,.25]:[.55,.3,1];o.aberr=.004+.014*scat;o.su=260*(1-en);
  }}}

// ---------- ti senti carico, ma intanto si accumula
function neurone(sveglio){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ne=modello('neurone',L),nu=new Sciame(1500,L),esp=new Sciame(1500,L),es=[...Array(9)].map(()=>modello('adenosina',L)),ca=[...Array(5)].map(()=>modello('caffeina',L));S.add(ne,nu,esp,...es,...ca);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),cr=mix(.95,1.25,b/2);L.uTime.value=t;ne.rotation.z=.05*Math.sin(t*.7);ne.u.uGonfia.value=.05*p;
    const arr=ss(.2,1.7,b);
    for(let i=0;i<1500;i++){const a=hash(i)*TAU,z=hash(i*3)*2-1,q=Math.sqrt(1-z*z),r=.62*cr*Math.cbrt(hash(i*5))*(1+.22*p);nu.set(i,Math.cos(a+t*.6)*q*r,Math.sin(a+t*.6)*q*r,z*r*.8+.35,(.075+.06*hash(i*7))*cr*.9,mix(.40,.80,hash(i*9)),1,.10,.22+.9*p*hash(i*13),t+i)} nu.fatto();
    for(let i=0;i<1500;i++){const f0=b*2+hash(i)*.5,ph=f0%1,n=Math.floor(f0),h=j=>hash(i*3.7+n*57+j),a=h(1)*TAU,z=h(2)*1.6-.6,q=Math.sqrt(Math.max(0,1-z*z*.8)),v=(1+4.4*h(3))*(1-Math.pow(1-ph,2))*1;
      esp.set(i,Math.cos(a)*q*v,Math.sin(a)*q*v,.4+z*v*.8,(.03+.075*h(4)*h(4)*1.2)*(1-ph)*1.25,mix(.35,.95,h(5)),1,.10,h(6)<.6?1.7*(1-ph):.12,ph*9+i)} esp.fatto();
    es.forEach((e,i)=>{const q=back(.35+i*.14,.62+i*.14,b),a=i*2.4+t*(.35+.1*hash(i)),r=mix(9,1.75+.75*hash(i*3),cl(q));e.visible=q>0;e.position.set(Math.cos(a)*r,Math.sin(a)*r*1.1,.9+.5*Math.sin(i*2+t));e.rotation.set(t*1.3+i,t*.9+i*2,i);e.scale.setScalar((.30+.10*hash(i*7))*(1+.10*p))});
    ca.forEach((e,i)=>{const a=i/5*TAU-t*1.3,r=1.05;e.position.set(Math.cos(a)*r,Math.sin(a)*r,1.0);e.rotation.set(.3*Math.sin(t*3+i),t*2+i,a);e.scale.setScalar(.20*(1+.2*p))});
    punto(L,0,[0,0,1.2],[(1.6+1.6*p)*cr,(3.6+3.6*p)*cr,.3],1.1*cr);punto(L,1,[1.6,2.4,1.9],[1.6*arr,.7*arr,4.5*arr],1.2);punto(L,2,[-1.6,1.8,1.9],[1.4*arr,.7*arr,4*arr],1);punto(L,3,[-2,-3,2],[1.8,.35,1.1],2);
    L.uKeyC.value.set(1.1,.75,.65);L.uRimC.value.set(.9,.5,2.2);L.uAmb.value.set(.17,.13,.30);L.uFogD.value=.06;L.uFog0.value=9;L.uFog.value.set(.018,.010,.045);o.sfondo=[.012,.007,.030];
    const en=inn(1.65,2,b),a=1*mix(-.45,.35,b/2),z=mix(4,13.4,out(0,1.0,b,3));cam.position.set(Math.sin(a)*z,mix(-.9,.6,b/2),Math.cos(a)*z);const g=V(0,.45*.6,0);cam.position.lerp(V(0,0,1.1),en);g.lerp(V(0,0,0),en);cam.lookAt(g);cam.rotateZ(mix(-.12,.12,b/2));scossa(cam,t,.025*p*cr);
    o.fuoco=Math.max(.8,cam.position.distanceTo(V(0,0,.6)));o.apertura=1.0;o.radiale=.35*(1-out(0,.25,b))+.04*p*cr+.45*en;o.lampo=Math.max(.9*(1-ss(0,.14,b)),.85*inn(.7,1,en));o.lampoC=b<1?[.55,1,.2]:[.5,.25,1];o.bagliore=.62;o.aberr=.004+.008*p;o.su=250*(1-en);
  }}}

// ---------- alle 22 ne resta circa meta'
function meta(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),N=8,m=[...Array(N)].map(()=>modello('caffeina',L)),st=new Sciame(900,L),qu=new Sciame(120,L),sch=new Sciame(1200,L),ORD=[1,6,3,4],Q=[.75,1.0,1.25,1.375],P=i=>V((i%2?1:-1)*1.18,2.0-Math.floor(i/2)*1.14,0);S.add(...m,st,qu,sch);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.68,2,b);let bot=0;L.uTime.value=t;
    m.forEach((x,i)=>{const j=ORD.indexOf(i),s=j<0?-1:b-Q[j],c=back(i*.04,.16+i*.04,b);x.position.copy(P(i));x.position.z=(1-cl(c))*6;x.rotation.set(.25*Math.sin(t*2+i),t*1.5*(i%2?-1:1)+i,.2*Math.sin(t+i));x.scale.setScalar(.46*(1+.09*p)*cl(c*1.2));if(s>0)bot=Math.max(bot,Math.exp(-s*14));x.u.uCen.value.set(0,0,0);x.u.uEsp.value=s>0?5*(1-Math.pow(1-cl(s/.6),2.4)):0;x.u.uChiudi.value=s>0?ss(.05,.5,s):0;x.u.uEmis.value=s>0?1.5*Math.exp(-s*10):.05+.10*p;x.visible=s<.55});
    for(let i=0;i<1200;i++){const j=i%4,s=b-Q[j],q=P(ORD[j]),f=cl(s/.6),a=hash(i)*TAU,z=hash(i*3)*2-1,w=Math.sqrt(1-z*z),v=(.4+3*hash(i*5))*(1-Math.pow(1-f,2.4));sch.set(i,q.x+Math.cos(a)*w*v,q.y+Math.sin(a)*w*v-f*f*1.2,z*v,(s>0?1:0)*.075*(1-f)*(.4+hash(i*7)),...(i%3?[.4,1,.15]:[.6,.35,1]),2.4*(1-f),f*9,i)}sch.fatto();
    for(let i=0;i<900;i++)st.set(i,(hash(i)-.5)*13,(hash(i*3)-.5)*17,-3-hash(i*5)*7,.02+.035*hash(i*7),.55,.42,1,hash(i*9)<.4?3.5:.3);st.fatto();
    // quadrante di orologio dietro, la lancetta corre da 17 a 22
    const h=mix(18,22,ss(.35,1.4,b));for(let i=0;i<120;i++){const tac=i<60,a=i/60*TAU;if(tac)qu.set(i,Math.sin(a)*2.35,.29+Math.cos(a)*2.35,-1.6,i%5?.08:.18,.55,.38,1,i/60*12<=h-12&&i/60*12>=5?3:.35);else{const j=i-60,l=j<34,g=l?h/12*TAU:h*TAU,q=(l?j/34*1.25:(j-34)/26*1.85);qu.set(i,Math.sin(g)*q,.29+Math.cos(g)*q,-1.5,l?.17:.11,.95,.90,1,.7,-g,0)}}qu.fatto();
    punto(L,0,[0,1,2.4],[1.2+2*bot,3.4+2*p+5*bot,.8],1.8);punto(L,1,[-2.4,-2,1.5],[1.6,.7,3.6],2);punto(L,2,[2.4,3,1.2],[1.2,.6,3],2);punto(L,3,[0,0,-1.6],[1.4,.7,3.2],2.6);
    L.uKeyC.value.set(1.6,1.6,1.4);L.uRimC.value.set(1.1,.6,2.8);L.uAmb.value.set(.17,.17,.36);L.uFogD.value=.05;L.uFog0.value=10;L.uFog.value.set(.014,.010,.050);o.sfondo=[.009,.006,.034];
    const a=mix(-.4,.35,b/2);cam.position.set(Math.sin(a)*15,mix(1.2,-.4,b/2),Math.cos(a)*mix(18.5,16.6,out(0,.8,b)));cam.position.lerp(V(0,.1,1.2),en);cam.lookAt(0,.12,0);cam.rotateZ(mix(.08,-.08,b/2));scossa(cam,t,.012*p+.09*bot);
    o.fuoco=Math.max(.8,cam.position.length()-.2);o.apertura=.85;o.radiale=.3*(1-out(0,.2,b))+.08*bot+.5*en;o.aberr=.004+.014*bot;o.lampo=Math.max(.8*(1-ss(0,.12,b)),.22*bot,.8*inn(.7,1,en));o.lampoC=[.5,.3,1];o.su=250*(1-en);o.bagliore=.75;
  }}}

// ---------- lo scudo di caffeina cede e il sonno arriva tutto insieme
function muro(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),NX=5,NY=8,sc=[...Array(NX*NY)].map(()=>modello('caffeina',L)),ad=[...Array(64)].map(()=>modello('adenosina',L)),on=new Sciame(5200,L),bri=new Sciame(900,L);S.add(...sc,...ad,on,bri);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),ced=b-1.5,sal=ced>0?Math.exp(-ced*5):0,pre=ss(0,1.5,b),en=inn(2.62,3,b);L.uTime.value=t;
    sc.forEach((x,i)=>{const X=(i%NX-2+(Math.floor(i/NX)%2?.25:-.25))*1.22,Y=(Math.floor(i/NX)-3.5)*1.12+.5,d=Math.hypot(X,Y-.4),rit=d*.045+(hash(i*3)<.3?-.0:.06*hash(i)),s=ced-rit,sp=(.10+.16*pre)*p*Math.exp(-d*.3)*(ced<0?1:0);
      const f=Math.max(0,s)*BAR;x.position.set(X+X*f*2.2+(hash(i)-.5)*f*3,Y+(Y-.4)*f*1.8+f*1.5-f*f*3,sp+f*(9+5*hash(i*7)));x.rotation.set(f*7*(hash(i*5)-.5)*2+.05*Math.sin(t*50+i)*pre*(ced<0?1:0),f*6*(hash(i*9)-.5)*2,(i%2?.5:0)+f*3);x.scale.setScalar(.60);x.u.uEmis.value=ced<0?.04+.12*p*(1-pre*.6):.0;x.visible=f<1.2});
    ad.forEach((x,i)=>{const X=(hash(i)-.5)*8.5,Y=(hash(i*3)-.5)*12,r=hash(i*5),f=Math.max(0,ced-.03-r*.25)*BAR;const arr=ss(r*.9-.2,r*.9+.25,b);x.position.set(X*(1+f*.15),Y,mix(-14,-1.5-3.2*r+.30*p*pre,arr)+f*(8+6*hash(i*7)));x.rotation.set(t*(.6+hash(i))+i,t*.7+i*2,i);x.scale.setScalar(.62+.35*hash(i*9));x.visible=x.position.z<13});
    for(let i=0;i<5200;i++){const r=hash(i*5),X=(hash(i)-.5)*13,Y=(hash(i*3)-.5)*16,on1=Math.sin(X*1.1+t*4)*.35+Math.cos(Y*.9-t*3)*.35,z0=mix(-12,-3.6-3*r,ss(0,1.2,b)),f=Math.max(0,ced-.04-.05*Math.hypot(X,Y)*.25)*BAR,z=z0+on1+(.35*p)*pre+f*(7+9*hash(i*7)*hash(i*7));on.set(i,X,Y+Math.sin(z*.8+i)*.2,z,(z<12.5?1:0)*(.20+.20*hash(i*9)),mix(.40,.62,hash(i*11)),.20+.12*hash(i*13),1,.10+(hash(i*17)<.06?1.8:.12*p),t*2*(f>0?1:.2)+i,i)}on.fatto();
    for(let i=0;i<900;i++){const f=Math.max(0,ced)*BAR,a=hash(i)*TAU,q=(.5+3*hash(i*3)),v=f*(3+9*hash(i*5));bri.set(i,Math.cos(a)*(q+v*.6),.4+Math.sin(a)*(q+v*.6)-f*f*2,.3+v,(ced>0?1:0)*.10*(.3+hash(i*7))*(1-cl(f/1.3)),.45,1,.15,2.2*(1-cl(f)),f*9+i,i)}bri.fatto();
    const cr=ced<0?1:0;punto(L,0,[0,.5,2.2],[.6*cr+.5*sal,(1.9+1.8*p)*cr+.4*sal,.4+1.6*sal],2.0);punto(L,1,[0,0,-1.4],[1.8+2*pre+1.5*p,.8+.5*pre,5+4*pre],2.6);punto(L,2,[-3,3,2.5],[1.4,.6,3.2],2.2);punto(L,3,[2.6,-3,2.5],[.7,1.3,.6],2);
    L.uKeyC.value.set(.95,.95,1.05);L.uRimC.value.set(1.0,.45,2.6);L.uAmb.value.set(.16,.15,.38);L.uFogD.value=.10;L.uFog0.value=13;L.uFog.value.set(.030,.010,.090);o.sfondo=[.016,.006,.050];
    const a=mix(-.5,.30,ss(0,3,b)),z=mix(16.5,13.2,out(0,.8,b))-1.4*ss(.6,1.5,b)+2.2*out(1.5,1.9,b);cam.position.set(Math.sin(a)*z,mix(1.6,-.6,b/3),Math.cos(a)*z);cam.position.lerp(V(0,.4,3),en);cam.lookAt(0,.4,0);cam.rotateZ(mix(.10,-.12,b/3));scossa(cam,t,.010+.03*pre*p*cr+.20*sal);
    o.fuoco=Math.max(1,ced<0?cam.position.length()-.3:mix(cam.position.length()-.3,7,ss(0,.3,ced)));o.apertura=.8;o.radiale=.3*(1-out(0,.2,b))+.05*p*pre+.10*sal+.5*en;o.aberr=.004+.006*pre*p+.02*sal;o.lampo=Math.max(.8*(1-ss(0,.12,b)),.16*sal,.95*inn(.6,1,en));o.lampoC=[.5,.25,1];o.su=250*(1-en);o.bagliore=.60;o.espo=.50;o.vign=1.0;
  }}}

const lui=cucina();
const R=[[0,4,lui,0],[4,6,chicco()],[6,6.8,galleria('fumo'),.8],[6.8,8,torace()],[8,9,galleria('vena'),1],[9,10,cervello()],[10,12,recettore(false)],[12,14,recettore(true)],[14,16,neurone(true)],[16,18,meta()],[18,21,muro()],[21,25,lui,1]];
export const TAGLI=R.map(r=>r[0]);
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();if(o.occhiPos)o.proietta=o.occhiPos();return {S:r[2].S,cam:r[2].cam,o,b}}
