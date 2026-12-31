// Le scene del secondo film: stessa ossatura del primo (volto, tuffo, viaggio, ritorno), nel buio, a 174 bpm.
// Verde acido = caffeina, viola = adenosina (il sonno). Il tempo e' in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from '../motore.js';
import {Testa,faccia_} from './attori.js';
trama.value=1;
export const BPM=174, BEAT=60/BPM, BAR=4*BEAT, BATTUTE=25, DURATA=BATTUTE*BAR;
const TAU=Math.PI*2, PI=Math.PI, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const colpo=b=>Math.exp(-((b*4)%1)*4.5);            // 1 sul battito, poi cala
const base=()=>({sfondo:[.02,.01,.03],fuoco:5,apertura:.8,bagliore:.8,espo:.80,su:0,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.75,sat:1.12,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])};
const orienta=(m,d)=>m.quaternion.setFromUnitVectors(V(1,0,0),V(...d).normalize());
const FOVV=30; const nuovaCam=()=>new THREE.PerspectiveCamera(FOVV,9/16,.05,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};


// ---------- lui, in cucina al buio (apertura e chiusura)
function cucina(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=new Testa(L),bu=modello('busto',L),tz=modello('tazza_mano',L),mo=modello('moka',L),va=new Sciame(520,L),citta=new Sciame(300,L),scaf=new Sciame(1700,L),fu=new Sciame(120,L),col=new THREE.Group();
  col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);col.add(te);bu.u.uMat.value=1;S.add(col,bu,tz,mo,va,citta,scaf,fu);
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

// ---------- il chicco nel vortice della tostatura
function chicco(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),ch=modello('chicco',L),pio=[...Array(90)].map(()=>modello('chicchino',L)),fuo=new Sciame(2200,L),sc=new Sciame(1000,L);S.add(ch,...pio,fuo,sc);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),r=ss(.98,1.04,b),en=inn(1.62,2,b),sp=b>=1?Math.exp(-(b-1)*3):0;L.uTime.value=t;
    ch.position.y=.15+.12*Math.sin(t*3);ch.rotation.set(-.25+.15*Math.sin(t*2),mix(-.7,.45,out(0,1.6,b)),.95+t*.10+.5*r);ch.scale.setScalar(1.18+.09*p);ch.u.uBrace.value=1.0+1.4*p+.8*r;
    pio.forEach((c,i)=>{const u=(hash(i)+b*.42*(1+.4*hash(i*3)))%1,a=i*2.4+t*(3.4-1.6*u)+u*5,R=1.75+2.6*Math.pow(u,1.4)+.35*hash(i*5);c.position.set(Math.cos(a)*R,mix(-5.4,6.2,u),Math.sin(a)*R*.9);c.rotation.set(t*3+i,t*2.2+i,i);c.scale.setScalar(.22+.15*hash(i*7))});
    for(let i=0;i<2200;i++){const f=(hash(i)+t*(1.0+.7*hash(i*3)))%1,a=hash(i*5)*TAU+f*2.2,R=mix(3.4,.6+1.2*r,Math.pow(f,.7))*Math.sqrt(hash(i*7)),v2=hash(i*9)<r*.75;fuo.set(i,Math.cos(a)*R,-5.6+f*(4.6+1.6*p),Math.sin(a)*R*.8,(.26*(1-f)+.03)*(.4+hash(i*11)),...(v2?[mix(.8,.15,f),1,.10]:[1,mix(.62,.10,f),mix(.16,.02,f)]),2.4*(1-f*.8),t*5+i,i)}fuo.fatto();
    for(let i=0;i<1000;i++){const ph=(b*4+hash(i)*.25)%1,ba=Math.floor(b*4+hash(i)*.25),h=j=>hash(i*7.3+ba*91+j),a=h(1)*TAU,z=h(2)*2-1,q=Math.sqrt(1-z*z),v=(1.0+2.8*h(3)*h(3))*(1-Math.pow(1-ph,2.2)),v2=h(5)<.25+.5*r;sc.set(i,Math.cos(a)*q*v,Math.sin(a)*q*v+ph*.6,z*v+.3,(.028+.05*h(4))*(1-ph),...(v2?[.4,1,.15]:[1,.42,.05]),h(6)<.7?3.2*(1-ph):.05,ph*8*h(7),i)}sc.fatto();
    punto(L,0,[.3,.2,1.9],[2.6+2.6*p,1.1+.9*p+2*r,.25],1.0);punto(L,1,[0,-4.2,1],[7*(1-.6*r)+2*p,2.6+3*r,.3],3.0);punto(L,2,[2,2.4,2],[1.3,.9,.6],2);punto(L,3,[-2.6,-1,1.6],[1.2+.4*r,.5+2*r,.3],2);
    L.uKeyC.value.set(1.5,1.2,.95);L.uRimC.value.set(mix(2.4,.8,r),mix(1.0,2.4,r),.3);L.uAmb.value.set(.20,.14,.14);L.uFogD.value=.06;L.uFog0.value=10;L.uFog.value.set(.030,.014,.010);o.sfondo=r>.5?[.007,.018,.008]:[.022,.009,.005];
    const a=mix(-.5,.4,b/2);cam.position.set(Math.sin(a)*10,mix(2.6,-.8,b/2),Math.cos(a)*mix(11.6,9.8,out(0,.5,b)));cam.position.lerp(V(0,.15,.5),en);cam.lookAt(0,.1,en>.96?-3:0);scossa(cam,t,.03*p+.06*sp);
    o.fuoco=mix(cam.position.length()-.7,1.4,en);o.apertura=.75;o.radiale=.30*(1-out(0,.3,b))+.05*p+.5*en;o.lampo=Math.max(.9*(1-ss(0,.13,b)),.45*Math.exp(-Math.max(0,b-1)*22)*(b>=1?1:0),.7*inn(.8,1,en));o.lampoC=b<.5?[1,.45,.12]:b<1.5?[.45,1,.2]:[.10,.04,.02];o.bagliore=.62;o.aberr=.004+.010*p;o.su=150*(1-en);
  }}}

// ---------- la cascata di caffe' nello stomaco
function stomaco(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(44),NX=74,NZ=84,la=new Sciame(NX*NZ,L),pa=new Sciame(5200,L),ca=new Sciame(3400,L),sp=new Sciame(1300,L),mo=[...Array(16)].map(()=>modello('caffeina',L));S.add(la,pa,ca,sp,...mo);
  for(let i=0;i<5200;i++){const a=mix(-PI-.15,.15,hash(i)),y=-2.4+Math.pow(hash(i*3),.8)*11,pl=Math.pow(Math.abs(Math.sin(a*7+Math.sin(y*.9)*1.1)),.6),R=8.6-1.5*pl+.35*hash(i*5)-Math.max(0,y-3)*.35;pa.set(i,Math.cos(a)*R,y,Math.sin(a)*R-3,.50+.22*hash(i*7),.62+.14*pl,.17+.06*pl,.17,0,a,1.57,cl(.30+.7*pl))}pa.fatto();
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.68,2,b);L.uTime.value=t;let k=0;
    for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const X=(x-NX/2+.5)*.21,Z=5-z*.21,r=Math.hypot(X,Z+3),y=.10*Math.sin(X*2.2+t*4)+.09*Math.cos(Z*1.9-t*3)+.55*Math.exp(-r*.35)*Math.sin(r*2.6-t*13)+.9*Math.exp(-r*r*.9),cr=Math.sin(X*1.7+Math.sin(Z*1.3+t)*1.6)*Math.cos(Z*1.4-t*.7)>.42||r<1.1;la.set(k++,X,-2.35+y,Z,r<7.9?.215:0,...(cr?[.72,.42,.16]:[.13,.055,.025]),cr?.05:0,0,1,cl(.55+y*.8))}la.fatto();
    for(let i=0;i<3400;i++){const f=(hash(i)+t*(1.5+.5*hash(i*3)))%1,a=hash(i*5)*TAU,R=(.50+.16*Math.sin(f*9+t*6))*Math.sqrt(hash(i*7))*(1+.4*f*f);ca.set(i,Math.cos(a)*R+.12*Math.sin(f*5+t*4),mix(8.5,-2.2,f*f*.6+f*.4),-3+Math.sin(a)*R,.13+.10*hash(i*9),...(hash(i*11)<.22?[.80,.50,.20]:[.20,.085,.035]),hash(i*13)<.06?.9:.02,f*9+i,i)}ca.fatto();
    for(let i=0;i<1300;i++){const f=(b*4*.5+hash(i))%1,a=hash(i*3)*TAU,v=(1+4.2*hash(i*5))*f,g=i%5==0;sp.set(i,Math.cos(a)*v,-2.1+(2.6+3.4*hash(i*7))*f*(1-f)*2.2,-3+Math.sin(a)*v,(.05+.11*hash(i*9))*(1-f),...(g?[.45,1,.15]:[.45,.22,.08]),g?2.4:.05,f*8+i,i)}sp.fatto();
    mo.forEach((m,i)=>{const e=i<6;if(e){const f=(i/6+t*.75)%1;m.position.set(.25*Math.sin(i*5),mix(8,-2.2,f*f),-2.5);m.scale.setScalar(.34)}else{const a=i*2.4+t*.5,R=1.8+3.2*hash(i);m.position.set(Math.cos(a)*R,-1.85+.22*Math.sin(t*4+i)+.3*Math.exp(-R*.35)*Math.sin(R*2.6-t*13),-3+Math.sin(a)*R);m.scale.setScalar(.42*(1+.12*p))}m.rotation.set(t*(e?5:1.2)+i,t*(e?4:.9)+i*2,i)});
    punto(L,0,[0,-.6,-1.4],[1.4+.9*p,3.8+2.4*p,.6],2.4);punto(L,1,[-4.5,3.5,-2],[4,1.1,.5],4);punto(L,2,[4.5,1.5,1],[2.6,1.0,.5],3.4);punto(L,3,[0,6.5,-1],[2.2,1.3,.6],3);
    L.uKey.value.set(-.3,.85,.5).normalize();L.uKeyC.value.set(1.1,.85,.7);L.uRimC.value.set(1.3,.55,.4);L.uAmb.value.set(.20,.10,.10);L.uFogD.value=.055;L.uFog0.value=9;L.uFog.value.set(.050,.012,.010);o.sfondo=[.022,.006,.006];
    const a=mix(-.55,.45,b/2);cam.position.set(Math.sin(a)*8.5,mix(5.6,.6,out(0,1.6,b,2)),-3+Math.cos(a)*mix(13.2,10.8,ss(0,1.7,b)));cam.position.lerp(V(0,-2.6,-2.6),en);cam.lookAt(0,mix(-.6,.2,b/2),-3);cam.rotateZ(mix(.14,-.12,b/2));scossa(cam,t,.03*p);
    o.fuoco=10.2-2*en;o.apertura=.7;o.radiale=.3*(1-out(0,.2,b))+.5*en;o.lampo=Math.max(.85*(1-ss(0,.14,b)),.9*inn(.7,1,en));o.lampoC=b<.5?[.10,.04,.02]:[.05,.02,.08];o.aberr=.004+.007*p;o.su=230*(1-en);
  }}}

// ---------- il cervello visto come una citta' di notte, sotto una pioggia di caffeina
function citta(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(40),NX=120,NZ=110,te=new Sciame(NX*NZ,L),ma=new Sciame(1800,L),sc=new Sciame(1500,L),M=14,mo=[...Array(M)].map(()=>modello('caffeina',L));S.add(te,ma,sc,...mo);
  const piega=(x,z)=>{const u=x*.75+1.7*Math.sin(z*.45)+1.0*Math.sin(x*.55+z*.75),w=z*.85+1.7*Math.sin(x*.5)+.8*Math.cos(z*.8-x*.4);return Math.sin(u*1.7+2.1*Math.sin(w))};
  // due emisferi come un'isola: cupola, fessura in mezzo, pieghe con le strade accese nei solchi
  const cup=(X,Z)=>1-Math.pow(X/(4.9-.35*Math.max(0,(-Z-3)*.12)),2)-Math.pow((Z+3)/6.6,2),alt=(X,Z)=>{const d=Math.max(0,cup(X,Z)),v=Math.max(Math.pow(1-Math.abs(piega(X,Z)),1.7),Math.exp(-X*X*7));return [3.3*Math.sqrt(d)-v*(.55+.25*d)-1.5*Math.exp(-X*X*5)*d,v]};
  const G=[];for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const X=(x-NX/2+.5)*.13,Z=4.15-z*.13;if(cup(X,Z)>0){const [h,v]=alt(X,Z);G.push([X,Z,h,v])}}
  const cad=i=>{const n=.15+i*.105;return [n,(hash(i*3+1)<.5?-1:1)*(1+2.4*hash(i*5+1)),-6.2+hash(i*7+2)*6.6]};
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b);L.uTime.value=t;let k=0;
    for(const [X,Z,h,v] of G){let ac=0,al=0;for(let i=0;i<M;i++){const [n,x,z]=cad(i),f=b-n;if(f<=0)continue;const d=Math.hypot(X-x,Z-z),R=f*7;ac=Math.max(ac,cl((R-d)*1.2)*Math.exp(-d*.30));al+=.35*Math.exp(-Math.pow((d-R)*1.3,2))*Math.exp(-f*2.5)}
      const lum=v>.60&&hash(k*3)<.7,str=lum?(.5+.5*Math.sin(t*6-Z*1.5+hash(k)*4)):0;te.set(k,X,-2.6+h+al,Z,.150,...(lum?(ac>.25?[.45,1,.15]:[.66,.45,1]):[mix(.66,.44,ac),mix(.30,.46,ac),mix(.42,.32,ac)]),lum?.7+(ac>.25?2.4:1.5)*str:al*.5+ac*.05*p,0,1,cl(1.05-.85*v));k++}for(;k<NX*NZ;k++)te.set(k,0,-90,0,0,0,0,0);te.fatto();
    let q=0;mo.forEach((m,i)=>{const [n,x,z]=cad(i),f=b-n,y0=-2.6+alt(x,z)[0]+.35,y=f<0?y0-f*22:y0;m.visible=y<13;m.position.set(x+(f<0?f*3:0),y+(f>0?.12*p:0),z);m.rotation.set(-PI/2*ss(-.02,.1,f)+(f<0?t*7:0),f<0?t*5:0,i+(f>0?t*.4:0));m.scale.setScalar(.50*(1+(f>0?.5*Math.exp(-f*9):0)));for(let j=0;j<128;j++){const u=j/128,sc_=f<0?1:Math.max(0,1-f*9);ma.set(q++,x+(f<0?f*3:0)-u*.7*0+(hash(j+i*9)-.5)*.35*(1-u),y+u*4.8,z+(hash(j*3+i)-.5)*.35*(1-u),.15*(1-u)*sc_*(m.visible?1:0),.45,1,.15,2.6*(1-u),j,j)}});for(;q<1800;q++)ma.set(q,0,-50,0,0,0,0,0);ma.fatto();
    for(let i=0;i<1500;i++){const j=i%M,[n,x,z]=cad(j),f=(b-n)*BAR,a=hash(i)*TAU,v=1+4.5*hash(i*3);sc.set(i,x+Math.cos(a)*v*f,-2.2+alt(x,z)[0]+(3+4*hash(i*5))*f-6*f*f,z+Math.sin(a)*v*f,(f>0&&f<1?1:0)*.10*(1-f)*(.4+hash(i*7)),...(i%3?[.5,1,.2]:[.7,.5,1]),2.6*(1-f),f*8+i,i)}sc.fatto();
    punto(L,0,[0,1.5,-3],[.5+.3*p,1.1+1.0*p,.4],3.2);punto(L,1,[-6,1,-6],[1.6,.7,3.8],3.4);punto(L,2,[6,.5,1],[1.8,.6,2.4],3);punto(L,3,[0,-1,5],[.9,.4,1.8],3);
    L.uKey.value.set(-.6,.6,-.3).normalize();L.uKeyC.value.set(1.15,.85,.95);L.uRimC.value.set(.7,.4,1.7);L.uAmb.value.set(.10,.08,.20);L.uFogD.value=.075;L.uFog0.value=30;L.uFog.value.set(.022,.012,.060);o.sfondo=[.010,.006,.032];
    const an=mix(-.75,.55,b/2),di=mix(16,27,out(0,.8,b,2))-3*ss(1,1.7,b),el=mix(.55,.92,ss(0,1.5,b));cam.position.set(Math.sin(an)*Math.cos(el)*di,Math.sin(el)*di-1,-3+Math.cos(an)*Math.cos(el)*di);cam.position.lerp(V(0,.4,-3),en);cam.lookAt(0,-.6,-3);cam.rotateZ(mix(.16,-.14,b/2));scossa(cam,t,.035*p);
    o.fuoco=Math.max(1,cam.position.distanceTo(V(0,.8,-2)));o.apertura=.75;o.radiale=.3*(1-out(0,.2,b))+.04*p+.5*en;o.lampo=Math.max(.9*(1-ss(0,.14,b)),.9*inn(.7,1,en));o.lampoC=[.05,.02,.08];o.aberr=.004+.008*p;o.su=230*(1-en);
  }}}

// ---------- la poltrona del sonno: ci si siede l'adenosina, poi la caffeina le ruba il posto
function poltrona(caffe){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),po=modello('poltrona',L),A=modello('adenosina',L),C=modello('caffeina',L),al=[...Array(caffe?7:4)].map(()=>modello('adenosina',L)),pv=new Sciame(1536,L),po2=new Sciame(1300,L),zz=new Sciame(340,L),fa=new Sciame(700,L);S.add(po,A,C,...al,pv,po2,zz,fa);po.u.uMat.value=0;
  const ZM=[];['11111','00010','00100','01000','11111'].forEach((s,r)=>[...s].forEach((c,i)=>c=='1'&&ZM.push([i-2,2-r])));
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q0=.5,f=(b-q0)*BAR,urto=b>q0?Math.exp(-(b-q0)*7):0,sed=b>q0?1:0;L.uTime.value=t;
    const sq=1+.16*urto*Math.sin((b-q0)*46);po.scale.set(1.25*(2-sq),1.25*sq,1.25*(2-sq));po.position.set(0,-1.75,0);po.rotation.y=.10*Math.sin(b*PI)+.05*urto*Math.sin(t*40);
    const posto=V(0,-.05,.42);
    if(!caffe){C.visible=false;const y=b<q0?mix(8,0,inn(0,q0,b,2)):.0;A.position.set(posto.x,posto.y+y-.22*urto*Math.sin((b-q0)*30)-.12*ss(.7,1.2,b),posto.z);A.rotation.set(b<q0?(q0-b)*9:-.22+.05*Math.sin(t*2),0,.20+(b<q0?(q0-b)*7:.12*ss(.8,1.3,b)+.04*Math.sin(t*1.6)));A.scale.set(.78*(1+.12*urto),.78*(1-.16*urto),.78);
      al.forEach((m,i)=>{const a=i/4*TAU+t*.6;m.position.set(Math.cos(a)*3.0,2.2+.4*Math.sin(t*2+i),Math.sin(a)*2.2-1.2);m.rotation.set(t+i,t*.7+i,i);m.scale.setScalar(.34)})}
    else{const g=Math.max(0,f);A.position.set(posto.x-g*8.5,posto.y-.12+g*7.5-g*g*6.5,posto.z+g*2.4);A.rotation.set(-.22-g*8,g*5,.32+g*9);A.scale.setScalar(.78);A.visible=g<1.4;const h=inn(.12,q0,b,2);C.visible=b>.12;C.position.set(mix(5.5,posto.x,h),posto.y+mix(3.4,0,h)+.10*p*sed-.2*urto*Math.sin((b-q0)*30),mix(3.0,posto.z,h));C.rotation.set((1-h)*7-.12,(1-h)*5,-.10*sed*Math.sin(t*9)+(1-h)*6);C.scale.setScalar(.80*(1+.10*p*sed));
      // le altre arrivano e rimbalzano via
      al.forEach((m,i)=>{const n=.95+i*.125,u=(b-n)/.15,s=i%2?1:-1,h=Math.abs(u);m.visible=u>-1.8&&u<3.6;m.scale.setScalar(.46);m.position.set(s*(u<0?1.0+h*2.2:1.0+h*1.7),.55+(u<0?h*1.3:h*1.6-h*h*.42),.9+(u<0?-h*.5:h*.7));m.rotation.set(h*2,h*3*s,h*4*s)})}
    // pavimento a scacchi, polvere, zeta, faro
    let k=0;for(let z=0;z<32;z++)for(let x=0;x<48;x++){const X=(x-23.5)*.42,Z=4.5-z*.42,r=Math.hypot(X,Z),on=urto*.30*Math.exp(-Math.pow(r-(b-q0)*14,2)*.5),sc=(Math.floor(x/2)+Math.floor(z/2))%2;pv.set(k++,X,-2.05+on-.03*hash(k),Z,.41,...(sc?(caffe?[.13,.24,.14]:[.20,.15,.34]):[.045,.040,.07]),0,0,1,cl(1.05-.05*r))}pv.fatto();
    for(let i=0;i<1300;i++){const g=Math.max(0,f),a=hash(i)*TAU,v=1+3.4*hash(i*3),j=i<800;if(j)po2.set(i,Math.cos(a)*(.5+v*(1-Math.exp(-g*2.2))),-1.6+hash(i*5)*1.6*(1-Math.exp(-g*3)),Math.sin(a)*(.5+v*(1-Math.exp(-g*2.2))),(g>0?1:0)*.12*(.3+hash(i*7))*Math.max(0,1-g*.9),...(caffe?[.45,1,.18]:[.62,.45,.95]),caffe?1.6*Math.max(0,1-g*1.3):.12,g*5+i,i);else po2.set(i,(hash(i)-.5)*8,-2+hash(i*3)*8,(hash(i*5)-.5)*5+Math.sin(t+i)*.1,.02+.025*hash(i*9),.9,.85,.7,.5,t+i)}po2.fatto();
    for(let i=0;i<340;i++){const n=Math.floor(i/17),q=ZM[i%ZM.length]||[0,0],g=(b-.75)*1.9-n*.33,v=!caffe&&n<6&&g>0?ss(0,.12,g)*(1-ss(.75,1,g)):0,s=.075+.045*n;zz.set(i,.75+g*1.0+Math.sin(g*6+n)*.18+q[0]*s,1.0+g*2.0+q[1]*s,.9,s*.95*v,.72,.52,1,1.1)}zz.fatto();
    for(let i=0;i<700;i++){const a=i/700*TAU,g=i%2,R=g?2.75:2.95+.4*(1-Math.exp(-Math.max(0,f)*3))*sed;fa.set(i,Math.cos(a)*R,-1.80,Math.sin(a)*R,g?.05:.07*sed*Math.max(.3,1-f),...(caffe&&sed?[.45,1,.15]:[.66,.42,1]),(1.2+1.4*p),a,1)}fa.fatto();
    const ver=caffe?sed:0,buio=caffe?0:ss(.6,1.4,b);punto(L,0,[0,3.4,2.0],[mix(4.4,1.8,ver)*(1-.55*buio),mix(3.4,4.8,ver)*(1-.62*buio),mix(2.8,1.2,ver)*(1-.2*buio)],2.7);punto(L,1,[0,.4,1.9],ver?[1+.8*p+3*urto,3.2+1.8*p+5*urto,.5]:[1.2+.6*p,.8+.3*p,2.8+1.2*p],1.2);punto(L,2,[-3.6,1.5,2.4],[1.3,.5,2.4],2.2);punto(L,3,[3.6,.5,-1.6],ver?[.8,2.4,.5]:[1.2,.7,2.8],2.4);
    L.uKey.value.set(-.45,.8,.5).normalize();L.uKeyC.value.set(mix(1.25,.55,buio),mix(1.1,.48,buio),mix(1.05,.75,buio));L.uRimC.value.set(1.0,.6,2.0);L.uAmb.value.set(.13,.12,.24);L.uFogD.value=.09;L.uFog0.value=11;L.uFog.value.set(...(ver?[.010,.026,.014]:[.018,.010,.045]));o.sfondo=ver?[.006,.015,.010]:[.010,.006,.028];
    const a=caffe?mix(.62,-.45,b/2):mix(-.60,.35,b/2),z=caffe?mix(10.6,12.6,out(.45,.8,b)):mix(13.6,10.6,ss(.2,1.7,b));cam.position.set(Math.sin(a)*z,mix(3.2,1.2,ss(0,1.6,b)),Math.cos(a)*z);cam.position.lerp(V(0,.1,1.0),en);cam.lookAt(0,-.1,0);cam.rotateZ((caffe?-1:1)*mix(.10,-.10,b/2));scossa(cam,t,.012*p+.16*urto);
    o.fuoco=Math.max(.7,cam.position.distanceTo(V(0,0,.5)));o.apertura=.85;o.radiale=.3*(1-out(0,.2,b))+.16*urto+.5*en;o.aberr=.004+.016*urto;o.lampo=Math.max(.8*(1-ss(0,.13,b)),caffe?.28*urto:.12*urto,.85*inn(.7,1,en));o.lampoC=caffe?(b<.4?[.05,.02,.08]:b<1.5?[.45,1,.2]:[.02,.05,.02]):[.05,.02,.08];o.su=230*(1-en);
  }}}

// ---------- la spia del sonno sale, ma qualcuno ci ha attaccato sopra la caffeina
function spia(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),NT=56,arc=new Sciame(NT*9,L),pan=new Sciame(3600,L),lam=new Sciame(620,L),ago=new Sciame(120,L),sc=new Sciame(900,L),mo=[...Array(5)].map(()=>modello('caffeina',L));S.add(arc,pan,lam,ago,sc,...mo);
  {let k=0;for(let y=0;y<60;y++)for(let x=0;x<60;x++){const X=(x-29.5)*.30,Y=(y-29.5)*.30,r=Math.hypot(X,Y),bo=r>3.35&&r<3.75;pan.set(k++,X,Y,(bo?-.1:r<3.35?-.75:-.42)-.05*hash(k),.295,...(bo?[.55,.56,.60]:r<3.35?[.035,.035,.06]:[.13,.12,.15]),0,0,1,r<3.35?.6:1)}pan.fatto()}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),liv=mix(.42,.97,ss(.7,1.6,b))+.02*p,cop=[.50,.625,.75,.875,1.0],cos=b>.5?1:0;L.uTime.value=t;let k=0,urto=0;cop.forEach(n=>{if(b>n)urto=Math.max(urto,Math.exp(-(b-n)*16))});
    for(let i=0;i<NT;i++){const u=i/(NT-1),a=mix(225,-45,u)*PI/180,on=u<=liv,c=u>.82?[1,.22,.25]:[.62,.40,1];for(let j=0;j<9;j++){const R=2.25+j*.105;arc.set(k++,Math.cos(a)*R,Math.sin(a)*R,-.35+(on?.10+.10*p*(j/9):0),.10,...(on?c:[.13,.12,.19]),on?.8+1.5*p*u:0,a,0)}}arc.fatto();
    const aa=mix(225,-45,liv+.012*Math.sin(t*50))*PI/180;for(let i=0;i<120;i++){const u=i/120*2.05;ago.set(i,Math.cos(aa)*u+(i%2?.05:-.05)*Math.sin(aa),Math.sin(aa)*u-(i%2?.05:-.05)*Math.cos(aa),-.12,.12*(1-u*.25),1,.92,.85,.8,aa,0)}ago.fatto();
    // spia rotonda con una Z, lampeggia sotto le molecole
    for(let i=0;i<620;i++){const r=1.02*Math.sqrt(i/620),a=i*2.39996,X=Math.cos(a)*r,Y=Math.sin(a)*r,z=(Math.abs(Y-.42)<.13&&Math.abs(X)<.5)||(Math.abs(Y+.42)<.13&&Math.abs(X)<.5)||(Math.abs(Y-X*.95)<.17&&Math.abs(Y)<.45);lam.set(i,X,Y,.05+.06*(1-r),.10,...(z?[1,.92,1]:[1,.20,.32]),(z?1.6:1.3)*(.25+1.1*p)*(1-.55*cos*ss(.9,1.1,b)),0,1)}lam.fatto();
    const D=[[0,.12,.85],[-.72,.58,1.05],[.74,-.42,1.12],[.62,.66,1.25],[-.68,-.55,1.32]];mo.forEach((m,i)=>{const f=b-cop[i],h=f<0?cl(1+f/.22):1;m.visible=f>-.22;m.position.set(D[i][0]+(1-h)*(i%2?-5:5),D[i][1]+(1-h)*4,mix(8,D[i][2]*.55,h));m.rotation.set((1-h)*6+.12*Math.sin(t*3+i),(1-h)*5,i*1.3+(1-h)*4);m.scale.setScalar((i?.60:.78)*(1+.45*(f>0?Math.exp(-f*22):0)+.04*p))});
    for(let i=0;i<900;i++){const n=cop[i%5],f=(b-n)*BAR,d=D[i%5],a=hash(i)*TAU,v=1.2+4.4*hash(i*3);sc.set(i,d[0]+Math.cos(a)*v*f,d[1]+Math.sin(a)*v*f-2*f*f,.7+2.5*hash(i*5)*f,(f>0&&f<.9?1:0)*.09*(1-f/.9)*(.4+hash(i*7)),...(i%4?[.5,1,.18]:[1,.4,.5]),2.6*(1-f/.9),f*9+i,i)}sc.fatto();
    punto(L,0,[0,0,1.6],[4.4*p*(1-.7*cos)+.8*cos,.8+3.2*cos+1.6*p*cos,1.0*(1-cos)+.5],1.5);punto(L,1,[-3,3,2.4],[1.4,1.0,2.6],2.4);punto(L,2,[3,-2.6,2.2],[1.0+2.4*ss(.9,1.6,b),.7,1.8],2.2);punto(L,3,[2.4,2.6,1.6],[2.6*ss(1,1.6,b)*(.5+p),.4,.7],1.6);
    L.uKey.value.set(-.5,.7,.6).normalize();L.uKeyC.value.set(1.15,1.05,1.15);L.uRimC.value.set(.7,.5,1.5);L.uAmb.value.set(.13,.12,.22);L.uFogD.value=.06;L.uFog0.value=13;L.uFog.value.set(.010,.008,.030);o.sfondo=[.006,.005,.020];
    const a=mix(-.62,.48,b/2);cam.position.set(Math.sin(a)*13,mix(-2.4,1.4,b/2),Math.cos(a)*mix(17,14.8,out(0,.9,b)));cam.position.lerp(V(0,.1,1.4),en);cam.lookAt(0,-.05,0);cam.rotateZ(mix(-.14,.10,b/2));scossa(cam,t,.012*p+.10*urto);
    o.fuoco=Math.max(.8,cam.position.length()-.4);o.apertura=.85;o.radiale=.3*(1-out(0,.2,b))+.08*urto+.5*en;o.aberr=.004+.012*urto;o.lampo=Math.max(.8*(1-ss(0,.13,b)),.10*urto,.8*inn(.7,1,en));o.lampoC=b<.4?[.02,.05,.02]:b<1.5?[.5,1,.3]:[.05,.02,.08];o.su=240*(1-en);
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
const R=[[0,4,lui,0],[4,6,chicco()],[6,8,stomaco()],[8,10,citta()],[10,12,poltrona(false)],[12,14,poltrona(true)],[14,16,spia()],[16,18,meta()],[18,21,muro()],[21,25,lui,1]];
export const TAGLI=R.map(r=>r[0]);
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();if(o.occhiPos)o.proietta=o.occhiPos();return {S:r[2].S,cam:r[2].cam,o,b}}
