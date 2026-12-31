// Il video sulla cocaina: la dopamina che non va piu' via, le arterie strette, il cuore fuori giri, poi il buio. 178 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from '../motore.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=178,BEAT=60/BPM,BAR=4*BEAT,BATTUTE=25,DURATA=BATTUTE*BAR;
const TAU=Math.PI*2,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),colpo=b=>Math.exp(-((b*4)%1)*4.5);
const base=()=>({sfondo:[.008,.008,.02],fuoco:5,apertura:.8,bagliore:.7,espo:.80,su:230,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.85,sat:1.14,ombra:1,centro:[.5,.5]});
const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])},nuovaCam=(f=30)=>new THREE.PerspectiveCamera(f,9/16,.03,200);
const scossa=(c,t,k)=>{c.position.x+=Math.sin(t*61)*k;c.position.y+=Math.cos(t*73)*k;c.rotation.z+=Math.sin(t*47)*k*.3};
const luce=(L,k,r,a,a2,f,fd,f0)=>{L.uKeyC.value.set(...k);L.uRimC.value.set(...r);L.uAmb.value.set(...a);L.uAmb2.value.set(...a2);L.uFog.value.set(...f);L.uFogD.value=fd;L.uFog0.value=f0};
const ORO=[1,.68,.14],GHI=[.62,.92,1],ROS=[1,.06,.10];
const taglio=(o,b,en,c1,c2)=>{o.radiale+=.3*(1-out(0,.22,b))+.5*en;o.lampo=Math.max(o.lampo,.75*(1-ss(0,.12,b)),.8*inn(.7,1,en));o.lampoC=b<.5?c1:en>0?c2:o.lampoC;o.su*=1-en};
const dopo=(b,q,k)=>b>=q?Math.exp(-(b-q)*k):0;

// ---------- lui, nel bagno di un locale
function bagno(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),te=new Testa(L),oc=modello('occhiali',L),bu=modello('chiodo',L),mu=new Sciame(1500,L),ne=new Sciame(420,L),su=new Sciame(46,L),po=new Sciame(220,L),col=new THREE.Group();
  col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);te.add(oc,su);col.add(te);S.add(col,bu,mu,ne,po);
  {let k=0;for(let y=0;y<50;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.42,Y=(y-24.5)*.30,r=hash(k*3),ro=r<.03;mu.set(k++,X+(y%2)*.21,Y,-3.6-(ro?.25:0)-.05*hash(k),.29,...(ro?[.03,.03,.04]:r<.2?[.10,.20,.23]:[.15,.27,.30]),0,0,1,.9)}mu.fatto()}
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,acc=1,pupa=.045,giu=0;
    if(!fin){
      // 0..4: occhiali scuri, poi scivolano giu' e sotto le pupille sono enormi
      giu=back(1.5,1.75,b);pupa=mix(.050,.088,ss(1.7,2.2,b));const ner=ss(2.2,2.5,b),se=Math.sin(b*TAU*4)>0?1:0;
      e=faccia_(['furbo',1],['sveglio',ss(1.5,1.62,b)],['scossa',ss(2.45,2.55,b)*.7]);e.hair=0;e.eye=mix(1,e.eye,.6);e.jaw=.05+.14*se*(b<1.5?1:.35)+.30*ner*(.6+.4*Math.sin(t*27));e.smile=mix(.6,-.35,ner)+.35*Math.sin(t*11)*ner;
      if(b>1.8&&b<2.12)e.gx=-1;else if(b>2.12&&b<2.42)e.gx=1;else e.gx=.10*Math.sin(t*37)*ner;e.gy=.05;if(b>2.10&&b<2.15)e.open=.05;
      rx=.03-.05*p*(b<1.5?1:.4)-.06*giu;ry=-.16+.20*ss(0,1.5,b)-.10*ss(1.8,1.9,b)+.20*ss(2.12,2.2,b)-.12*ss(2.42,2.6,b)+.012*Math.sin(t*71)*ner;rz=.05*Math.sin(b*PI)*(1-ner)+.014*Math.sin(t*63)*ner;
      const vic=out(0,.55,b,4),en=inn(3.25,4,b,3);pos=V(mix(-.4,mix(-.5,.30,ss(.5,3.2,b)),vic),mix(.15,.0,vic),mix(3.0,mix(8.3,6.9,ss(.6,3.2,b)),vic)-.9*back(1.5,1.75,b)*(1-ss(2.0,2.4,b)));mira=V(0,.10,.3);o.en=en;
      o.fuoco=pos.z-.8;o.radiale=.22*(1-out(0,.4,b))+.12*dopo(b,1.55,6)+.40*en;o.aberr=.004+.010*ner*p;o.su=250*(1-en);o.ombra=1-ss(3.93,4,b);
    }else{
      // 0..4: e' finita. Neon che muore, occhi pesanti, trema
      const sp=ss(1.0,1.5,b),cade=inn(2.7,3.8,b,2);acc=(b<1.5?(Math.sin(b*61)>-.2+1.1*sp?1:.12):.10)*(1-.4*cade);pupa=mix(.07,.030,ss(.3,1.2,b));
      e=faccia_(['paura',.55],['sonno',ss(.9,1.6,b)],['dorme',cade*.8]);e.hair=0;e.eye=1;e.jaw=.10+.04*Math.sin(t*31);e.gx=b<.9?.5*Math.sin(b*9):-.1;e.gy=mix(0,-.5,sp);
      rx=.04+.12*sp+.20*cade;ry=.10-.18*ss(0,3,b);rz=.03+.07*cade+.007*Math.sin(t*67);const z=mix(3.0,8.1,out(0,.8,b,4))-1.0*ss(1,4,b);pos=V(mix(.5,-.3,ss(0,4,b)),.05,z);mira=V(0,.06,.3);o.fuoco=z-.75;o.radiale=.35*(1-out(0,.3,b));o.sat=mix(.95,.50,sp);o.ombra=1-ss(3.86,4,b);o.lampo=.7*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;
    }
    oc.visible=!fin;oc.position.set(0,.02-.20*giu,.02+.07*giu);oc.rotation.set(.16*giu,0,.03*giu);te.volto(e);const u=te.m[0].u;u.uPup.value=pupa;u.uIride.value.set(.16,.42,.55);u.uPelle.value.set(.66,.36,.25);col.rotation.set(rx,ry,rz);bu.rotation.set(0,ry*.25,rz*.2);
    for(let i=0;i<46;i++){const v=fin?.6:ss(1.9,2.6,b),f=(hash(i)+t*(.10+.25*hash(i*3)*hash(i*5)))%1,x=(hash(i*7)-.5)*1.15,y=.58-f*1.25;su.set(i,x*(1-.12*f),y,(y>.30?.80:y>-.05&&Math.abs(x)<.42?-3:.78)-.62*x*x*(y<-.3?1.5:1)-(y<-.4?.12:0)+.02,(.018+.020*hash(i*9))*v,.7,.9,1,.30,0,1)}su.fatto();
    for(let i=0;i<420;i++){const u=i/420*4,s=Math.floor(u),f=u-s,w=1.32,h=2.3,X=s==0?mix(-w,w,f):s==1?w:s==2?mix(w,-w,f):-w,Y=(s==0?h:s==2?-h:s==1?mix(h,-h,f):mix(-h,h,f))+.45,k=acc*(1.4+1.1*p);ne.set(i,X,Y,-3.05,.085,...(acc>.3?ROS:[.35,.06,.08]),k*1.7)}ne.fatto();
    for(let i=0;i<220;i++)po.set(i,(hash(i)-.5)*6+Math.sin(t*.6+i)*.2,(hash(i*3)-.5)*7+((t*.10*hash(i*5))%1),-2.5+hash(i*7)*5,.012+.018*hash(i*9),.8,.9,1,.12,t+i);po.fatto();
    punto(L,0,[-1.9,.9,-1.2],[acc*(5+2*p),acc*.5,acc*.7],1.8);punto(L,1,[1.9,.9,-1.2],[acc*(5+2*p),acc*.5,acc*.7],1.8);punto(L,2,[-2.2,-.6,2.0],[acc*(1.8+.8*p),.15,.3],1.8);punto(L,3,[1.8,1.6,2.4],[.35,.9,1.1],2.0);
    luce(L,fin?[.80,.95,1.05]:[1.25,1.3,1.35],[1.6*acc+.2,.25,.5],[.15,.19,.24],[.12,.06,.08],[.010,.014,.020],.03,8);L.uKey.value.set(.45,.75,.70).normalize();o.sfondo=[.006,.009,.013];
    cam.position.copy(pos);if(!fin&&o.en>0){S.updateMatrixWorld();const m=V(.275,.055,.62).applyMatrix4(te.matrixWorld),q=V(.275,.06,.93).applyMatrix4(te.matrixWorld);cam.position.lerp(q,o.en);mira.lerp(m,ss(3.2,3.55,b));o.fuoco=mix(o.fuoco,Math.max(.12,cam.position.distanceTo(m)-.08),ss(3.2,3.5,b))}
    cam.lookAt(mira);scossa(cam,t,fin?.002:.005*p*(1-(o.en||0))+.012*dopo(b,1.55,8));
  }}}

// ---------- dentro la pupilla: il cristallo, bianco e poi rosso
function cristallo(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),cr=modello('cristallo',L),fi=new Sciame(4200,L),sc=new Sciame(1300,L),an=new Sciame(360,L);S.add(cr,fi,sc,an);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),r=ss(.98,1.05,b),en=inn(1.65,2,b),sp=dopo(b,1,3);L.uTime.value=t;cr.rotation.set(.12*Math.sin(t),t*.9+1.2*r,.10*Math.sin(t*1.3));cr.scale.setScalar((.98+.07*p)*back(-.12,.18,b));cr.position.y=.05;cr.u.uBrace.value=.05+r*(2.2+2.6*p);cr.u.uTinta.value.set(1.0,.05,.08);cr.u.uTintaK.value=.50*r;
    // fibre dell'iride tutt'intorno, che si stringono sul colpo
    for(let i=0;i<4200;i++){const a=(i%140)/140*TAU+.10*Math.sin(Math.floor(i/140)*.8+i%7),j=Math.floor(i/140),R=3.1+j*.21-.22*p*(1-j/30),z=-3.6-j*.05+.5*Math.sin(a*9+j*.5)*.3,h=hash(i%140*3);fi.set(i,Math.cos(a)*R,Math.sin(a)*R,z,.16+.05*h,...(r>.5?[.50+.3*h,.03,.06]:[.10+.12*h,.38+.25*h,.55+.3*h]),(j<3?1.3:.10)*(.5+p)+(hash(i)<.05?.8:0),a,0,.4+.6*h)}fi.fatto();
    for(let i=0;i<1300;i++){const ph=(b*4+hash(i)*.25)%1,n=Math.floor(b*4+hash(i)*.25),h=j=>hash(i*7.3+n*91+j),a=h(1)*TAU,z=h(2)*2-1,q=Math.sqrt(1-z*z),v=.6+(1.2+3.4*h(3)*h(3))*(1-Math.pow(1-ph,2.4));sc.set(i,Math.cos(a)*q*v,Math.sin(a)*q*v*1.25,z*v,(.025+.075*h(4)*h(4))*(1-ph),...(r>.5&&h(5)<.7?ROS:[.85,.95,1]),h(6)<.5?2.6*(1-ph):.25,ph*8,i)}sc.fatto();
    for(let i=0;i<360;i++){const a=i/360*TAU,q=(b*4)%1,R=.8+4.4*out(0,1,q,2);an.set(i,Math.cos(a)*R,Math.sin(a)*R,.2,.05*(1-q),...(r>.5?ROS:GHI),3*(1-q),a,0)}an.fatto();
    punto(L,0,[0,0,2.2],r>.5?[5+4*p,.4,.5]:[1.6+p,2.2+p,2.6+p],1.6);punto(L,1,[-2.4,2.2,1],[.5,1.2,2.2],2);punto(L,2,[2.4,-1.6,1],r>.5?[4,.2,.4]:[.4,1.0,1.8],2);punto(L,3,[0,0,-2.4],r>.5?[4+3*p,.2,.3]:[.6,1.6,2.2],2.2);
    luce(L,[1.3,1.35,1.5],r>.5?[2.2,.2,.4]:[.8,1.4,2.4],[.16,.18,.24],[.08,.06,.09],[.008,.010,.02],.05,10);o.sfondo=r>.5?[.022,.003,.006]:[.005,.010,.018];
    const a=mix(-.35,.35,b/2);cam.position.set(Math.sin(a)*10,mix(-1.4,.9,b/2),Math.cos(a)*mix(13.6,10.6,out(0,.7,b)));cam.position.lerp(V(0,.1,.9),en);cam.lookAt(0,.05,0);cam.rotateZ(mix(-.22,.16,b/2));scossa(cam,t,.012*p+.10*sp);
    o.fuoco=Math.max(.6,cam.position.length()-.8);o.aberr=.004+.02*sp;o.lampo=.45*dopo(b,1,20);o.lampoC=ROS;o.radiale=.05*p+.12*sp;taglio(o,b,en,[0,0,0],ORO);if(b>.5&&b<1.6)o.lampoC=ROS;
  }}}

// ---------- la vasca: la dopamina entra e va via. Poi arriva il tappo
function vasca(fase){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),va=modello('vasca',L),ta=modello('tappo',L),NX=58,NY=20,NZ=14,ac=new Sciame(NX*(NY+NZ),L),ca=new Sciame(1300,L),sc=new Sciame(1500,L),pv=new Sciame(1500,L),tr=new Sciame(2200,L);S.add(va,ta,ac,ca,sc,pv,tr);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b),q0=.5,ch=fase==1?(b>=q0?1:0):fase==2?1:0,f=(b-q0)*BAR,urto=fase==1?dopo(b,q0,6):0;L.uTime.value=t;
    const lv=fase==0?mix(-.05,-.55,ss(.2,2,b))+.06*p:fase==1?mix(-.62,.30,ss(.55,2,b)):.52+.05*p,HW=y=>2.50*Math.sqrt(Math.max(0,1-Math.pow((.6-y)/1.6,2)));
    ta.visible=fase>0;ta.position.set(0,fase==1?mix(6,-.86,inn(.05,q0,b,2))-.05*urto:-.86,-.14);ta.scale.setScalar(1.05*(1+.35*urto));
    let k=0;const onda=x=>.07*Math.sin(x*3+t*9)+.05*Math.sin(x*5.3-t*12)+(ch?.05*p*Math.cos(x*4):-.34*Math.exp(-x*x*5))+(fase==2?.10*Math.sin(x*2.2+t*7):0);
    for(let i=0;i<NX;i++){const X=(i-NX/2+.5)*.088,yf=-1.0+1.6*(1-Math.sqrt(Math.max(0,1-Math.pow(X/2.5,2)))),top=lv+onda(X);for(let j=0;j<NY;j++){const y=top-j*.088,ok=y>yf+.02&&Math.abs(X)<2.46;const g=hash(k*3);ac.set(k++,X,y,-.05,ok?.084:0,1,mix(.52,.80,g),mix(.04,.22,g),(j<2?1.1+1.1*p:.18+.4*p*(g>.7))-(fase==2?.10:0),0,1,fase==2?.75+.25*g:.95)}
      for(let j=0;j<NZ;j++){const z=-.13-j*.088,y=top+.05*Math.sin(z*4+t*6),ok=Math.pow(X/Math.max(.1,HW(Math.min(y,.58))),2)+Math.pow(z/1.18,2)<1;ac.set(k++,X,y,z,ok?.088:0,1,.68,.16,1.0+1.0*p,0,1)}}ac.fatto();
    // getto dall'alto e scarico in basso
    for(let i=0;i<1300;i++){if(i<700){const a=(hash(i)+t*(1.8+hash(i*3)))%1,r=.16*Math.sqrt(hash(i*5))*(1+.5*a);ca.set(i,-1.25+Math.cos(i)*r,mix(5.2,lv,a*a*.5+a*.5),-.45+Math.sin(i)*r,.07+.06*hash(i*7),1,mix(.5,.8,hash(i*9)),.12,1.3,i+t*5,i)}else{const a=(hash(i)+t*(1.3+hash(i*3)))%1,r=.18*Math.sqrt(hash(i*5)),v=ch?0:1;ca.set(i,Math.cos(i)*r,-1.05-a*a*3.8,-.06+Math.sin(i)*r*.4,(.07+.06*hash(i*7))*v,1,.62,.14,1.5*(1-a*.6),i+t*6,i)}}ca.fatto();
    for(let i=0;i<1500;i++){const g=Math.max(0,f),a=hash(i)*TAU,v=1+5*hash(i*3);if(fase==1)sc.set(i,Math.cos(a)*v*g,-.7+(2+5*hash(i*5))*g-7*g*g,.1+Math.abs(Math.sin(a))*v*g,(g>0?1:0)*(.04+.08*hash(i*7))*Math.max(0,1-g*1.1),...(i%3?GHI:ORO),2.2*Math.max(0,1-g),g*8+i,i);else sc.set(i,(hash(i)-.5)*8,(hash(i*3)-.5)*12+((t*.3*(1+hash(i)))%1),-3+hash(i*5)*6,i<260?.03+.03*hash(i*7):0,...ORO,1.2,t+i)}sc.fatto();
    // pavimento di piastrelle; nella piena sale l'oro
    for(let i=0;i<1500;i++){const x=i%50,z=Math.floor(i/50),X=(x-24.5)*.46,Z=-.25-z*.46;pv.set(i,X,-1.90-.03*hash(i),Z,fase==2&&z>99?0:.44,...((x+z)%2?[.10,.15,.20]:[.05,.07,.11]),0,0,1,.8)}pv.fatto();
    for(let i=0;i<2200;i++){if(fase<2){tr.set(i,0,-50,0,0,0,0,0);continue}const s=i%2?1:-1;if(i<1300){const a=(hash(i)+t*(1.0+.6*hash(i*3)))%1,w=(hash(i*5)-.5);const fr=i%5==0;tr.set(i,fr?w*4.6:s*(2.55+a*.9+.2*w),.72-2.7*a*a+.35*a,fr?.15+a*1.5:-.6+w*1.5,(.09+.09*hash(i*7))*ss(0,.25,b),1,mix(.5,.8,hash(i*9)),.12,1.3,t*7+i,i)}else{const x=(i-1300)%50,z=Math.floor((i-1300)/50),X=(x-24.5)*.30,Z=4.6-z*.42;tr.set(i,X,-2.05+1.0*ss(.1,1.8,b)+.14*Math.sin(X*2+t*6)+.10*Math.cos(Z*2.4-t*5),Z,.30,1,mix(.45,.70,hash(i)),.08,.10+.35*p*hash(i*3)+(hash(i*5)<.06?1.4:0),0,1,.55+.45*Math.sin(X*2+t*6))}}tr.fatto();
    const g=fase==2?.55:.35+.5*cl((lv+.7));punto(L,0,[0,1.4,1.0],[3.4*g+1.2*p,2.1*g+.7*p,.35*g],2.4);punto(L,1,[0,-1.2,1.4],ch?[.6,1.6+5*urto,2.2+6*urto]:[2.4,1.4,.2],1.6);punto(L,2,[-3.4,2.4,2],[.5,1.1,1.8],2.6);punto(L,3,[3.4,2.4,1.5],[.4,.8,1.5],2.6);
    luce(L,[1.15,1.2,1.3],[.8,1.2,2.0],[.15,.18,.25],[.11,.09,.08],[.008,.012,.022],.05,13);L.uKey.value.set(-.4,.75,.65).normalize();o.sfondo=[.005,.009,.017];
    const a=fase==0?mix(-.42,.25,b/2):fase==1?mix(.34,-.20,b/2):mix(-.30,.30,b/2),z=fase==0?mix(17,14.6,ss(0,1.7,b)):fase==1?mix(9.5,14.8,out(.45,.9,b)):mix(13.6,16.2,ss(0,1.7,b)),y=fase==0?mix(.4,2.0,b/2):fase==1?mix(3.6,1.4,ss(0,1.5,b)):mix(2.0,4.2,b/2);cam.position.set(Math.sin(a)*z,y,Math.cos(a)*z);const m=V(0,fase==1?mix(-.4,-.3,b):-.45,0);
    cam.position.lerp(fase==0?V(0,-1.4,.7):V(0,.8,1.2),en);cam.lookAt(m);cam.rotateZ(mix(.10,-.10,b/2)*(fase==1?-1:1));scossa(cam,t,.012*p+.20*urto+(fase==2?.03*p:0));
    o.fuoco=Math.max(.6,cam.position.distanceTo(V(0,-.2,0)));o.radiale=.16*urto+(fase==2?.05*p:0);o.aberr=.004+.02*urto;o.lampo=.45*dopo(b,q0,26)*(fase==1?1:0);o.lampoC=[.9,1,1];taglio(o,b,en,fase==1?[.02,.03,.05]:ORO,fase==2?ROS:[.02,.03,.05]);if(fase==1&&b>.45&&b<1.5)o.lampoC=[.9,1,1];o.bagliore=fase==2?.6:.66;
  }}}

// ---------- l'arteria che si strozza
function arteria(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),NA=44,NX=108,tu=new Sciame(NA*NX,L),gl=new Sciame(1500,L),an=new Sciame(900,L),sc=new Sciame(700,L);S.add(tu,gl,an,sc);const ST=[.25,.5,.75,1.0];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.70,2,b);L.uTime.value=t;let st=0,urto=0;ST.forEach(q=>{st+=.215*back(q,q+.09,b);urto=Math.max(urto,dopo(b,q,14))});
    const rag=x=>1.55*(1-st*Math.exp(-x*x*.55))+.06*Math.sin(x*2-t*8)*(1-st*.7)+.30*cl(st)*Math.exp(-Math.pow(x+2.6,2)*.5);let k=0;
    for(let i=0;i<NX;i++){const x=(i-NX/2+.5)*.135,r=rag(x);for(let j=0;j<NA;j++){const a=mix(-.40,PI+.40,j/(NA-1))+PI*.5,int=j<2||j>NA-3,h=hash(k*3),rr=r+.05*(h-.5)+.05*Math.sin(j*1.3+x*3);const blu=ss(.45,.85,st)*Math.exp(-x*x*.3);tu.set(k++,x,Math.cos(a+PI*.5+PI*.5)*rr,-Math.abs(Math.sin(a+PI))*rr*(int?.9:1),.155,...(int?[1,.42,.36]:[mix(.62+.16*h,.34,blu),mix(.07+.04*h,.05,blu),mix(.09,.26,blu)]),int?.25:.02,0,1,.75+.25*h)}}tu.fatto();
    // globuli: scorrono, poi si ammassano prima della strozzatura
    for(let i=0;i<1500;i++){const f=(hash(i)+t*mix(.75,.10,cl(st))*(.7+.5*hash(i*3)))%1,blocco=i<1050?cl(st*1.1):0,x0=mix(-7,7,f),x=mix(x0,-1.0-3.6*Math.pow(hash(i*13),1.3)+.05*Math.sin(t*9+i),blocco),r=Math.max(.02,rag(x)-.20)*Math.sqrt(hash(i*5)),a=hash(i*7)*TAU,oss=i%6==0;gl.set(i,x,Math.cos(a)*r,-Math.abs(Math.sin(a))*r*.9-.02,.10+.13*hash(i*9),...(oss?[1,.45,.35]:[.85,.05,.07]),oss?.9+.8*p:.12,t*2+i,i)}gl.fatto();
    // fascia bianca di ghiaccio che stringe
    for(let i=0;i<900;i++){const g=i%6,a=i/900*TAU*6,r=rag(0)+.24+.05*(g%2)+(1-back(.05,.27,b))*3,x=(g-2.5)*.15;an.set(i,x+.03*Math.sin(a*5),Math.cos(a)*r,Math.sin(a)*r,.15,.72,.90,1,.22+1.3*urto,a,1.57)}an.fatto();
    for(let i=0;i<700;i++){let n=0;ST.forEach((q,j)=>{if(b>q)n=j+1});const g=n?(b-ST[n-1])*BAR:9,a=hash(i+n*31)*TAU,v=1+4*hash(i*3+n);sc.set(i,(hash(i*5)-.5)*1,Math.cos(a)*(rag(0)+v*g),Math.sin(a)*(rag(0)+v*g)+g,(g<.6?1:0)*.09*(1-g/.6)*(.3+hash(i*7)),...GHI,2.4*(1-g/.6),g*9+i,i)}sc.fatto();
    punto(L,0,[-2.6,.4,1.8],[4.6+3*p,.6,.4],1.8);punto(L,1,[0,1.2,2.2],[.6,1.6+2.5*urto,2.2+3*urto],1.7);punto(L,2,[3.4,0,1.8],[1.4*(1-st*.8),.2,.3],1.8);punto(L,3,[-4,2.4,1],[1.8,.3,.4],2.5);
    luce(L,[1.15,.95,.95],[.7,.9,1.9],[.17,.11,.15],[.11,.04,.06],[.016,.004,.010],.05,12);L.uKey.value.set(-.35,.7,.75).normalize();o.sfondo=[.014,.003,.008];
    const a=mix(-.55,.35,b/2);cam.position.set(Math.sin(a)*18,mix(2.4,-.6,b/2),Math.cos(a)*mix(21,17,out(0,1.0,b)));cam.position.lerp(V(-1.6,0,.9),en);cam.lookAt(mix(.5,.35,b/2),0,-.3);cam.rotateZ(mix(.62,.86,b/2));scossa(cam,t,.012*p+.10*urto);
    o.fuoco=Math.max(.6,cam.position.length()-.6);o.radiale=.10*urto;o.aberr=.004+.012*urto;taglio(o,b,en,ORO,ROS);
  }}}

// ---------- il cuore e' un motore: sale di giri, poi si grippa
function motore(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),C=[-1.55,0,1.55].map((x,i)=>{const g=new THREE.Group(),c=modello('cilindro',L),p=modello('pistone',L),r=modello('biella',L);g.add(c,p,r);g.position.set(x,.25,i==1?-.15:0);S.add(g);return {g,c,p,r,x}}),al=new Sciame(1500,L),fi=new Sciame(1500,L),sc=new Sciame(1300,L),fu=new Sciame(500,L);S.add(al,fi,sc,fu);
  return {S,cam,L,upd(b,t,o){const gr=2.62,vivo=b<gr,p=colpo(Math.min(b,gr-.001))*(vivo?1:0),en=0,cal=ss(.6,2.4,b),g=dopo(b,gr,4),bb=Math.min(b,gr);L.uTime.value=t;
    // l'angolo dell'albero accelera: da un giro ogni due colpi a due giri per colpo
    const fase=TAU*(2*bb+1.35*bb*bb),tr=(.012+.05*cal)*(vivo?1:0);let bang=0,k=0;
    C.forEach((c,i)=>{const th=fase+i*TAU/3,cy=-2.55+.62*Math.cos(th),cx=.62*Math.sin(th),l=1.5,y=cy+Math.sqrt(l*l-cx*cx),fuo=vivo?Math.pow(Math.max(0,Math.cos(th-.35)),8):0;bang=Math.max(bang,fuo);c.p.position.set(0,y+.28,-.02);c.r.position.set(0,y+.18,-.02);c.r.rotation.z=Math.atan2(cx,Math.sqrt(l*l-cx*cx));c.g.position.x=c.x+Math.sin(t*83+i)*tr*.5;c.g.position.y=.25+Math.cos(t*97+i*2)*tr;c.c.u.uCaldo.value=0;c.c.u.uTinta.value.set(1.0,.22,.05);c.c.u.uTintaK.value=.45*cal*(vivo?1:Math.max(0,1-(b-gr)*3));c.p.u.uTinta.value.set(.9,.25,.08);c.p.u.uTintaK.value=.35*cal*(vivo?1:0);
      for(let j=0;j<500;j++){const h=hash(j+i*500),h2=hash(j*3+i*77);const a=hash(j*5)*TAU,r=.42*Math.sqrt(h),yy=mix(y+.66,1.38,h2);fi.set(i*500+j,c.x+Math.cos(a)*r,.25+yy+.03*Math.sin(t*40+j),-.03-Math.abs(Math.sin(a))*r,(.05+.11*hash(j*7))*(.15+.85*fuo),1,mix(.30,.85,h2*fuo),mix(.05,.35,fuo*h),.4+3.4*fuo,t*9+j,j)}
      // disco dell'albero motore
      for(let j=0;j<400;j++){const rr=.98*Math.sqrt((j+.5)/400),a=j*2.39996+th,mz=Math.cos(a-th);al.set(k++,c.x+Math.sin(a)*rr,-2.30+Math.cos(a)*rr,-.42-(j%2)*.09,.125,...(rr>.86?[.85,.62,.24]:mz<-.35?[.36,.33,.38]:[.55,.52,.56]),0,-a,0,.6+.4*hash(j))}});
    for(;k<1500;k++){const u=(k-1200)/300,a=k*2.4;al.set(k,mix(-2.6,2.6,u),-2.30+Math.cos(a)*.16,-.62+Math.sin(a)*.16,.13,.55,.50,.52,0,fase,0)}al.fatto();fi.fatto();
    for(let i=0;i<1300;i++){const f=vivo?((b*8+hash(i))%1):(b-gr)*1.6,n=vivo?Math.floor(b*8+hash(i)):99,h=j=>hash(i*7.3+n*31+j),x=C[Math.floor(h(9)*3)].x,a=h(1)*TAU,v=vivo?(.5+2.6*h(3)*h(3)*(.4+cal)):(1.5+6*h(3)),q=1-Math.pow(1-cl(f),2.2);sc.set(i,x+Math.cos(a)*v*q,1.6+Math.sin(a)*v*q*(vivo?.8:1.2)-f*f*(vivo?.6:4),.3+h(2)*v*q*.7,(.025+.07*h(4))*Math.max(0,1-f)*(vivo?.35+cal:1.4),...(h(5)<.5?ORO:ROS),3*Math.max(0,1-f),f*9+i,i)}sc.fatto();
    for(let i=0;i<500;i++){const v=vivo?cal*.6:1,f=(hash(i)+t*.35*(1+hash(i*3)))%1;fu.set(i,C[i%3].x+(hash(i*5)-.5)*(.4+1.6*f)+Math.sin(f*7+i)*.2,1.7+f*3.4,-.3+(hash(i*7)-.5)*(.3+f),(.06+.16*f)*(1-f)*v*1.2,.16,.13,.15,.03,t+i,i)}fu.fatto();
    const lu=vivo?1:.16+1.6*g;punto(L,0,[C[0].x,1.2,1.2],[lu*(1.4+5*bang),lu*(.4+1.7*bang),.2],1.3);punto(L,1,[C[2].x,1.0,1.2],[lu*(1.4+5*p),lu*(.4+1.4*p),.2],1.3);punto(L,2,[0,-2.0,1.8],[lu*1.8,lu*.35,lu*.45],1.8);punto(L,3,[0,3.4,1.5],[lu*(1+2.4*cal),lu*.25,lu*.2],2.2);
    const z0=vivo?1:.45+.4*g;luce(L,[1.2*z0,1.05*z0,1.1*z0],[.7*z0,.8*z0,1.9*z0],[.15,.12,.17],[.10,.04,.05],[.014,.005,.010],.05,13);L.uKey.value.set(-.4,.65,.75).normalize();o.sfondo=[mix(.010,.030,cal*(vivo?1:0)),.003,.008];
    const a=mix(-.55,.50,b/3),z=mix(22,18.6,out(0,.8,b))-1.8*ss(1,2.6,b)+1.6*out(gr,3,b);cam.position.set(Math.sin(a)*z,mix(-1.6,1.7,b/3),Math.cos(a)*z);cam.lookAt(0,-.35,-.1);cam.rotateZ(mix(-.12,.12,b/3));scossa(cam,t,(.010+.05*cal)*(vivo?1:0)+.28*g);
    o.fuoco=cam.position.length()-.3;o.radiale=(.03+.07*cal)*p+.25*g;o.aberr=.004+.012*cal*p+.025*g;o.lampo=.75*dopo(b,gr,16);o.lampoC=[1,.9,.8];o.sat=vivo?1.14:mix(1.1,.55,ss(gr,2.9,b));o.ombra=1-.0*b;taglio(o,b,en,ROS,ROS);if(b>1)o.lampoC=[1,.9,.8];o.su=230;o.ombra=1-ss(2.94,3,b);
  }}}

// ---------- la palla da discoteca che va in pezzi
function palla(){
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),B=[],ma=new Sciame(1500,L),lu=new Sciame(700,L),co=new Sciame(900,L),fi=new Sciame(90,L);for(let j=0;j<24;j++){const la=(j+.5)/24*PI,n=Math.max(4,Math.round(Math.sin(la)*50));for(let i=0;i<n&&B.length<1500;i++)B.push([la,i/n*TAU])}S.add(ma,lu,co,fi);
  return {S,cam,L,upd(b,t,o){const q0=1.25,rot=b>=q0?1:0,f=(b-q0)*BAR,p=colpo(b)*(1-rot),en=0,g=dopo(b,q0,5),cad=inn(1.0,q0,b,2);L.uTime.value=t;const cy=.9-1.9*cad,R=1.75,gi=t*1.6;
    for(let i=0;i<1500;i++){if(i>=B.length){ma.set(i,0,-50,0,0,0,0,0);continue}const [la,lo]=B[i],a=lo+gi*(1-rot)+(rot?q0*BAR*1.6*0+17*0:0),n=[Math.sin(la)*Math.cos(a),Math.cos(la),Math.sin(la)*Math.sin(a)],h=hash(i*3),br=Math.pow(Math.max(0,Math.sin(a*3+la*5+t*3)),10)+Math.pow(Math.max(0,Math.sin(a*2-la*7-t*4)),14),e=Math.max(0,f),v=2.0+5.5*h,x=n[0]*(R+v*e*.9),y=cy+n[1]*(R+v*e*.8)-(rot?5.5*e*e:0),z=n[2]*(R+v*e*.7);const te=-3.4;ma.set(i,x,Math.max(te+.1*h,y),z,.205*(1+.05*p),...(br>.35?[1,.95,.9]:[.42,.50,.60]),rot?(h<.2?1.0*Math.max(0,1-e):.0):br*3.2+.05,rot?(y>te?e*(4+9*h):3+h):-a,rot?i:0,.55+.45*h)}ma.fatto();
    // puntini di luce che girano sul fondo
    for(let i=0;i<700;i++){const a=hash(i)*TAU+t*.9,y=(hash(i*3)-.5)*13,X=Math.sin(a)*5.6,Z=-3.4+Math.cos(a)*1.4;lu.set(i,X,y,Z-1.5,.13*(1-rot)*(Z<0||1?1:0),...[[1,.20,.45],[.35,.8,1],ORO][i%3],(1.0+1.8*p)*(1-rot))}lu.fatto();
    for(let i=0;i<900;i++){const fa=(hash(i)+t*.12*(1+hash(i*3)))%1,y=6-fa*9.5;co.set(i,(hash(i*5)-.5)*8+Math.sin(t*2+i)*.2,rot?Math.max(-3.38,y):y,-3+hash(i*7)*6,.05+.05*hash(i*9),...[[1,.2,.45],[.4,.8,1],ORO,[.9,.9,.95]][i%4],(1-rot)*.7+.02,t*4+i,i)}co.fatto();
    for(let i=0;i<90;i++)fi.set(i,.02*Math.sin(i),rot?9:cy+R+.06+i*.09,0,rot?0:.05,.7,.7,.75,.1);fi.fatto();
    const z0=rot?.12+1.2*g:1;punto(L,0,[-2.4,2.6,2.2],[z0*(3+2.4*p),z0*.6,z0*1.2],2.4);punto(L,1,[2.6,1.6,2.2],[z0*.7,z0*(1.8+1.4*p),z0*(2.6+2*p)],2.4);punto(L,2,[0,-1.8,2.6],[z0*2.0,z0*1.4,z0*.35],2);punto(L,3,[0,4,-1.5],[z0*2,z0*1.2,z0*2.4],3);
    luce(L,rot?[.42,.50,.68]:[1.1,1.1,1.2],rot?[.25,.35,.8]:[1.4,.8,2.0],[.10,.12,.20],[.06,.05,.07],[.006,.008,.018],.05,12);L.uKey.value.set(-.35,.8,.6).normalize();o.sfondo=rot?[.003,.004,.010]:[.012,.006,.022];
    const a=mix(-.35,.35,b/2);cam.position.set(Math.sin(a)*13.5,mix(-2.2,1.6,b/2),Math.cos(a)*mix(15,13.2,out(0,.8,b)));cam.lookAt(0,mix(.5,-.9,ss(.9,1.5,b)),0);cam.rotateZ(mix(.12,-.08,b/2));scossa(cam,t,.012*p+.26*g);
    o.fuoco=cam.position.length()-1.2;o.radiale=.05*p+.2*g;o.aberr=.004+.02*g;o.lampo=.6*dopo(b,q0,18);o.sat=rot?mix(1,.55,ss(q0,1.7,b)):1.16;taglio(o,b,en,[0,0,0],[0,0,0]);if(b>.5)o.lampoC=[.9,.95,1];o.ombra=1-ss(1.92,2,b);
  }}}

// ---------- le insegne dei piaceri che si spengono una a una
function insegne(){
  const I=[[['01100110','11111111','11111111','11111111','01111110','00111100','00011000'],[1,.16,.32]],[['00011111','00010001','00010001','00010001','01110111','11111111','01100110'],[.35,.85,1]],[['11111111','01111110','01011010','00111100','00101100','00011000','00011000'],[1,.66,.14]],[['01011010','00111100','11111111','11111111','01111110','10111101','00011000'],[1,.86,.25]],[['00111100','01000010','10100101','10000001','10100101','10011001','01000010','00111100'],[.45,1,.45]],[['00111100','01111110','11111111','10111101','11000011','11100111','01111110','00111100'],[.80,.50,1]]],OFF=[.875,.5,1.0,.625,1.25,.75];
  const S=new THREE.Scene(),L=luci(),cam=nuovaCam(),mu=new Sciame(2300,L),ne=new Sciame(330,L),sc=new Sciame(720,L);S.add(mu,ne,sc);
  {let k=0;for(let y=0;y<50;y++)for(let x=0;x<46&&k<2300;x++){const h=hash(k*3);mu.set(k++,(x-22.5)*.36+(y%2)*.18,(y-24.5)*.30,-.5-.09*h-(h<.04?.2:0),.30,.13+.09*h,.085+.03*h,.10+.03*h,0,0,1,.8)}mu.fatto()}
  const CX=i=>i%2?1.18:-1.18,CY=i=>2.75-Math.floor(i/2)*2.15;
  return {S,cam,L,upd(b,t,o){const p=colpo(b);L.uTime.value=t;let k=0,urto=0,viv=0;const A=I.map((_,i)=>{const d=b-OFF[i];urto=Math.max(urto,dopo(b,OFF[i],12));const v=d<-.12?1:d<0?(Math.sin(t*90)>0?1:.15):0;viv+=v;return v});
    I.forEach(([M,c],i)=>M.forEach((r,y)=>[...r].forEach((q,x)=>{if(q=='1'&&k<330){const v=A[i];ne.set(k++,CX(i)+(x-3.5)*.215,CY(i)-(y-3)*.215,.02,.19*(1+.05*p*v),...(v>.1?c:[.10,.10,.12]),v*(1.2+1.0*p),0,1)}})));for(;k<330;k++)ne.set(k,0,-50,0,0,0,0,0);ne.fatto();
    for(let i=0;i<720;i++){const j=i%6,f=(b-OFF[j])*BAR,a=hash(i)*TAU,v=.6+3.4*hash(i*3);sc.set(i,CX(j)+(hash(i*5)-.5)*1.2+Math.cos(a)*v*f*.6,CY(j)+(hash(i*7)-.5)*1.2+Math.sin(a)*v*f*.6-3.5*f*f,.15+1.6*hash(i*9)*f,(f>0&&f<1.0?1:0)*.07*(1-f)*(.3+hash(i*11)),...(i%3?[1,.75,.35]:I[j][1]),3*(1-f),f*9+i,i)}sc.fatto();
    const acc=A.map((v,i)=>[v,i]).filter(q=>q[0]>.1);for(let i=0;i<4;i++){const q=acc[Math.floor(i*acc.length/4)];if(q){const c=I[q[1]][1];punto(L,i,[CX(q[1]),CY(q[1]),1.1],c.map(x=>x*(3.2+1.8*p)*q[0]),1.5)}else punto(L,i,[0,0,2],[0,0,0],1)}
    const z0=.25+.75*viv/6;luce(L,[.45*z0,.5*z0,.7*z0],[.3*z0,.3*z0,.8*z0],[.07*z0+.02,.07*z0+.02,.12*z0+.03],[.05,.04,.06],[.004,.004,.010],.05,14);L.uKey.value.set(-.5,.6,.6).normalize();o.sfondo=[.004,.004,.009];
    const a=mix(-.50,.34,b/2);cam.position.set(Math.sin(a)*17,mix(-1.4,1.0,b/2),Math.cos(a)*mix(22,18.5,out(0,1.2,b)));cam.lookAt(0,.62,0);cam.rotateZ(mix(.08,-.08,b/2));scossa(cam,t,.01*p*z0+.05*urto);
    o.fuoco=cam.position.length();o.radiale=.06*urto;o.aberr=.004+.012*urto;o.sat=mix(1.18,.8,ss(.5,1.3,b));o.bagliore=.75;taglio(o,b,0,[0,0,0],[0,0,0]);o.ombra=1-ss(1.72,1.95,b);o.su=225;
  }}}

const lui=bagno();
const R=[[0,4,lui,0],[4,6,cristallo()],[6,8,vasca(0)],[8,10,vasca(1)],[10,12,vasca(2)],[12,14,arteria()],[14,17,motore()],[17,19,palla()],[19,21,insegne()],[21,25,lui,1]];
export const TAGLI=R.map(r=>r[0]);
export function quadro(t){const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]);const o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();return {S:r[2].S,cam:r[2].cam,o,b}}
