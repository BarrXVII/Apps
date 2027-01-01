// Il video sugli energy drink: energia presa in prestito. 176 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,faville,schegge,pulviscolo,regia} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=176,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const LIM=[.66,1,.10],GIA=[1,.90,.25],ARA=[1,.42,.08],BIA=[.92,1,.85],ROS=[1,.14,.08],PET=[.05,.22,.24],Y_=V(0,1,0);
// fulmine spezzato tra due punti, cambia forma a ogni passo
function fulmine(s,n,a,b,seme,c,k=1,sz=.05,am=.5){for(let i=0;i<n;i++){const q=i/n*9,j=Math.floor(q),f=q-j,w=z=>z<=0||z>=9?[0,0,0]:[(hash(seme+z*3)-.5)*am,(hash(seme+z*5)-.5)*am,(hash(seme+z*7)-.5)*am*.6],p=w(j),r=w(j+1),P=[0,1,2].map(d=>mix(a[d],b[d],i/n)+mix(p[d],r[d],f));s.put(...P,sz*k,...c,4.2*k,i,i)}}

// ---------- lui, in garage di notte
function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),gi=m('giacca',col),G=g(),la=m('lattina',G),di=s(330,G),mu=s(1500),ne=s(700),fu=s(700),sp=s(900),po=s(140);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);gi.position.set(0,.80,.15);G.scale.setScalar(.44);
  for(let y=0;y<44;y++)for(let x=0;x<30;x++)mu.put((x-14.5)*.38,(y-21)*.34,-4.4-(y%5==0?.14:0),.355,...(y%5==0?[.03,.05,.055]:[.075,.115,.125]),0,0,1,.9);mu.fine();
  for(let k=0;k<4;k++)for(let i=0;i<110;i++){const q=i/110*4.2;ne.put((k-1.5)*1.35+(k<2?1:-1)*0-(q-2.1)*.0+(Math.abs(q-2.1)-1)*.35,q-.6,-3.9,.085,...(k%2?LIM:ARA),1.9,0,1)}ne.fine();
  for(let j=0;j<4;j++)for(let i=0;i<82;i++){const q=i/82,a=mix(-.5,2.9,q),r=.70+.05*hash(i*7+j),k=i%3;di.put(sin(a)*r,(j-1.5)*.30-.05+(k-1)*.085,cos(a)*(r+.02),.135,.80,.55,.44,0,a,0,.9)}di.fine();
  const posa=(d,p)=>[new THREE.Quaternion().setFromUnitVectors(Y_,V(...d).normalize()),V(...p)];
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,car=0,q,P,spe=1;
    const A=posa([-.10,.95,.28],[.62,-1.50,1.55]),BE=posa([-.16,-.34,-.95],[.05,-.34,1.50]),T_=posa([0,.42,.9],[0,-.55,2.35]);
    if(!fin){
      const be=ss(.95,1.25,b)*(1-ss(2.05,2.3,b)),sc=ss(2.25,2.32,b),tu=ss(2.85,3.2,b);car=sc;
      e=faccia_(['sonno',1],['beve',ss(1.1,1.25,b)],['scossa',sc]);e.hair=sc*(.95+.10*sin(t*47));e.open=b<2.2?e.open:mix(1.15,1.0,ss(2.6,3,b));e.gx=.1+sc*.18*sin(t*31);e.jaw=mix(e.jaw,.55,sc);if(b<.7)e.gy=-.35;e.eye=1+.30*sc;
      rx=.12-.24*be+.02*sin(t*53)*sc-.05*sc;ry=.16-.18*ss(0,2.5,b)+.02*sin(t*59)*sc;rz=.08*(1-sc)+.015*sin(t*67)*sc;
      q=A[0].clone().slerp(BE[0],be).slerp(T_[0],tu);P=A[1].clone().lerp(BE[1],be).lerp(T_[1],tu);P.y+=.16*sin(be*PI)*(1-be);P.x+=.012*sin(t*61)*sc;
      en=inn(3.25,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.2,ss(.5,3,b)),vic),mix(.1,-.10,vic),mix(2.9,mix(8.4,7.0,ss(.5,2.2,b))-.9*back(2.25,2.4,b)*(1-ss(2.7,3.1,b)),vic));mira=V(0,mix(.1,-.10,vic),.3);o.fuoco=mix(pos.z-mix(.8,2.2,tu),.5,en);o.radiale=.22*(1-out(0,.4,b))+.42*en+.16*dopo(b,2.25,5);o.aberr=.004+.010*sc*p;o.lampo=.5*dopo(b,2.25,16);o.lampoC=LIM;o.su=250*(1-en);
    }else{ // a mille, poi si spegne tutto
      const vi=1-ss(1.15,1.7,b),cr=ss(1.9,2.6,b),no=ss(2.9,3.5,b),sf=b>.9&&b<1.7?hash(Math.floor(t*17))<.45?.25:1:1;car=vi*sf;spe=b<1.7?sf:.34;
      const tic=vi*Math.exp(-Math.pow((((b*4)%2)-.5)/.14,2));e=faccia_(['scossa',vi],['sonno',1-vi],['dorme',no]);e.hair=vi*(.9+.1*sin(t*47));e.openL=-.75*tic;e.gx=.25*sin(t*23)*vi+.1;e.jaw=mix(.10,.42,vi)+.16*no;e.eye=1+.26*vi;if(!no)e.open=Math.max(e.open-.10*cr,.18);
      rx=.02*sin(t*53)*vi+.14*(1-vi)+.26*no;ry=-.14+.20*ss(0,3.6,b)+.02*sin(t*59)*vi;rz=.02*sin(t*67)*vi-.12*(1-vi)-.12*no;
      q=A[0].clone();P=A[1].clone();P.y-=2.2*inn(1.9,2.6,b,2);P.x+=.015*sin(t*61)*vi;q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-1.3*ss(1.9,2.4,b)));
      const z=mix(3.0,7.9,out(0,.8,b,4))-.9*ss(1,4,b);pos=V(mix(.4,-.3,b/4),-.10,z);mira=V(0,-.10,.3);o.fuoco=z-.8;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);o.sat=mix(.85,1.14,car);o.aberr=.004+.008*vi*p;
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(...(car>.5?[.55,.85,.12]:[.30,.40,.22]));u.uPelle.value.set(.74,.42,.33);col.rotation.set(rx,ry,rz);gi.rotation.set(-rx*.8,-ry*.6,-rz*.7);G.quaternion.copy(q);G.position.copy(P);G.updateMatrixWorld();
    const top=V(0,1.1,.2).applyMatrix4(G.matrixWorld);
    // spruzzo dell'apertura, fulmini tra i capelli
    for(let i=0;i<700;i++){const f=(b-.7)*BAR*1.3-hash(i)*.35,a=hash(i*3)*TAU,v=.3+.9*hash(i*5);fu.put(top.x+cos(a)*v*f*.7,top.y+(1.3+1.8*hash(i*7))*f-2.6*f*f,top.z+sin(a)*v*f*.6,!fin&&f>0&&f<.9?(.018+.035*hash(i*9))*(1-f):0,...(i%3?LIM:BIA),.9,f*8+i,i)}fu.fine();
    if(car>.3)for(let k=0;k<7;k++){const sm=Math.floor(t*19)*7+k*13,a=mix(-1.2,1.2,hash(sm)),c=mix(-1.5,1.5,hash(sm+1));if(hash(sm+2)<.35){for(let i=0;i<90;i++)sp.put(0,-90,0,0,0,0,0);continue}fulmine(sp,90,[sin(a)*.75,.75+cos(a)*.55,.35],[sin(c)*1.7,.75+cos(c)*1.5,.1],sm,hash(sm+4)<.5?LIM:BIA,car,.024,.30)}sp.fine();pulviscolo(po,140,t,[.8,1,.6]);po.fine();
    punto(L,0,[-1.9,1.7,-1.8],[2.6*spe,1.4*spe,.3*spe],2.2);punto(L,1,[1.9,1.2,-1.7],[1.6*spe+p*spe,2.6*spe+p*spe,.4*spe],2.2);punto(L,2,[0,1.9,1.5],LIM.map(v=>v*(2.2+2.5*p)*car),1.6);punto(L,3,[-2.1,-.4,2],[.25,.9*spe,1.1*spe],1.8);luce(L,[1.15*spe,1.14*spe,1.05*spe],[.8*spe,1.5*spe,.9*spe],[.12,.16,.17],[.06,.09,.09],[.008,.014,.016],.03,8);L.uKey.value.set(.45,.75,.7).normalize();o.sfondo=[.005,.011,.013];
    cam.position.copy(pos);if(en>0){const hw=V(0,1.0,.20).applyMatrix4(G.matrixWorld),d=V(0,1,0).applyQuaternion(G.quaternion);cam.position.lerp(hw.clone().addScaledVector(d,.10),en);mira.lerp(hw,ss(3.15,3.5,b));o.fuoco=Math.max(.15,cam.position.distanceTo(hw))}cam.lookAt(mira);scossa(cam,t,.004*p*car+.03*dopo(b,2.25,5)*(fin?0:1));
  }}}

// ---------- la lattina gigante tra i fulmini
function lattina(){
  const {S,L,cam,m,s}=nuova(),la=m('lattina'),go=s(700),fl=s(1300),pa=s(1500),sc=s(900),br=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.5,en=inn(1.72,2,b),y=mix(7,-.05,inn(.1,q0,b,2)),u=dopo(b,q0,5);L.uTime.value=t;const A=b*2.2;la.position.set(0,y+.25*u*Math.abs(cos((b-q0)*26)),0);la.rotation.set(0,A,.06*u*sin((b-q0)*40));la.scale.set(1.75*(1+.06*u),1.75*(1-.08*u),1.75*(1+.06*u));
    for(let i=0;i<700;i++){const a=hash(i)*TAU,f=(hash(i*3)+t*.05*(hash(i*5)>.7?6:1)*hash(i*7))%1,yy=mix(1.5,-1.6,f);go.put(sin(a+A)*1.10,la.position.y+yy,cos(a+A)*1.10,.035+.055*hash(i*9),.75,.95,.95,.18,a,0)}go.fine();
    for(let k=0;k<8;k++){const sm=Math.floor(t*15)*11+k*17,l=k%2?1:-1,on=b>q0&&hash(sm)<.55;for(let i=0;i<1;i++);if(on)fulmine(fl,160,[l*(2.0+hash(sm+1)*1.2),3.6*hash(sm+2)+1.2,-1.4],[l*1.05,(hash(sm+3)-.5)*3,.3],sm,k%3?LIM:GIA,.6+.5*p,.055,.75);else for(let i=0;i<160;i++)fl.put(0,-90,0,0,0,0,0)}fl.fine();
    for(let i=0;i<1500;i++){const r=5.2*Math.sqrt((i+.5)/1500),a=i*2.39996,w=.45*sin(r*4.5-(b-q0)*24)*Math.exp(-r*.35)*u;pa.put(cos(a)*r,-2.25+w,sin(a)*r,.27,...PET.map(c=>c*(.7+.6*hash(i))),r<1.5&&b>q0?.10+.3*p:0,a,0,.9)}pa.fine();schegge(sc,900,(b-q0)*BAR,[0,-1.9,.5],[LIM,GIA,[.3,.5,.5]],{v:8,g:4,vita:1,sz:.12});
    sc.fine();for(let i=0;i<500;i++){const f=(hash(i)+t*.5)%1;br.put((hash(i*3)-.5)*6,-2.2+6*f,(hash(i*5)-.5)*4-.5,(.02+.04*hash(i*7))*(1-f),...LIM,2*(1-f),t*3+i,i)}br.fine();
    punto(L,0,[-2.4,1.6,2.4],[1.4,2.4+p,.9],2.5);punto(L,1,[2.4,1.8,2.0],[3+p,1.3,.3],2.4);punto(L,2,[0,-1.6,2.2],LIM.map(v=>v*(1+3*u+p)),1.8);punto(L,3,[0,1,-2.6],[.6,2.6,2.2],3);luce(L,[1.3,1.3,1.25],[.8,1.9,1.5],[.15,.19,.20],[.07,.11,.10],[.006,.018,.018],.05,12);o.sfondo=[.005,.014,.015];
    giro(cam,mix(-.5,.45,b/2),mix(17,13.8,out(0,.9,b)),mix(-1.4,1.6,b/2),[0,.1],mix(.14,-.12,b/2));entra(cam,en,[0,0,1.8],[0,0,0]);scossa(cam,t,.012*p+.18*u);o.fuoco=Math.max(.7,cam.position.length()-1.1);o.radiale=.12*u+.04*p;o.aberr=.004+.010*u;taglio(o,b,en,LIM,BIA);
  }}}

// ---------- undici zollette sulla bilancia
function zucchero(){
  const {S,L,cam,m,s}=nuova(),bi=m('bilancia'),Z=[...Array(11)].map(()=>m('zolletta')),la=s(90),gr=s(1500),pi=s(1500),PO=[];[4,3,2,1,1].forEach((n,r)=>{for(let i=0;i<n;i++)PO.push([(i-(n-1)/2)*.60,r])});
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b);L.uTime.value=t;let u=0,n=0;const qi=i=>.22+i*.122;for(let i=0;i<11;i++){u=Math.max(u,dopo(b,qi(i),12));if(b>=qi(i))n++}const gi=-.10*u-.012*n,Y0=-1.35;bi.position.set(0,Y0+gi*.5,0);bi.scale.set(1,1-.05*u,1);bi.rotation.z=.02*u*sin(t*60);
    Z.forEach((z,i)=>{const [x,r]=PO[i],q=qi(i),c=inn(q-.17,q,b,2),f=b-q,yy=Y0+gi*.5+.86+r*.545;z.visible=b>q-.17;z.scale.set(1.03*(1+.14*(f>0?Math.exp(-f*16):0)),1.03*(1-.18*(f>0?Math.exp(-f*16):0)),1.03);z.position.set(x,mix(yy+5.5,yy,c),0);z.rotation.set((1-c)*3,(hash(i)-.5)*.5+(1-c)*4,(hash(i*3)-.5)*.10)});
    const a=mix(.1,2.75,n/11)+.18*u*sin(t*50);for(let i=0;i<90;i++){const q=i/90*.50;la.put(sin(a)*q,Y0-.52+gi*.5+cos(a)*q,.80,.05,1,.10,.06,.5)}la.fine();
    for(let k=0;k<11;k++){const [x,r]=PO[k];schegge(gr,136,(b-qi(k))*BAR,[x,Y0+.65+r*.545,.3],[[1,1,.97],[.85,.9,.85]],{v:3.6,g:4,vita:.7,sz:.05,em:.5,seme:k*40})}gr.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pi.put((i-24.5)*.30,-2.66-.02*hash(i+j*50),4.5-j*.30,.29,...((i+j)%2?[.10,.15,.16]:[.05,.075,.08]),0,0,1,.9);pi.fine();
    punto(L,0,[-2.4,2.0,2.6],[2.2,2.0,1.5],2.6);punto(L,1,[2.4,.8,2.4],[1.1+p,2.0+p,.3],2.4);punto(L,2,[0,-1.2,2.4],[2.2+2*u,1+u,.3],1.9);punto(L,3,[0,1,-2.6],[.4,2.0,2.0],3);luce(L,[1.05,1.05,1.0],[.8,1.7,1.5],[.13,.17,.18],[.07,.10,.09],[.006,.016,.018],.05,13);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.005,.013,.015];
    giro(cam,mix(.50,-.42,b/2),mix(16.5,14.6,out(0,.9,b)),mix(1.8,.9,b/2),[0,mix(-.6,-.1,ss(.3,1.5,b))],mix(-.10,.10,b/2));entra(cam,en,[0,-.2,1.2],[0,-.2,0]);scossa(cam,t,.010*p+.05*u);o.fuoco=Math.max(.6,cam.position.length()-.3);o.radiale=.05*u;taglio(o,b,en,BIA,GIA);
  }}}

// ---------- la spina nella presa
function spina(){
  const {S,L,cam,m,s}=nuova(),sp=m('spina'),pr=m('presa'),ca=s(600),fl=s(1400),sc=s(1300),mu=s(1200);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,on=b>=q0,u=dopo(b,q0,4),k=inn(.35,q0,b,3),en=inn(1.74,2,b);L.uTime.value=t;const tr=on?.035:0,X=mix(mix(-3.6,-1.55,ss(0,.35,b)),-.20,k)+sin(t*83)*tr-.10*(1-k)*0,Y=.25+cos(t*91)*tr;sp.position.set(X,Y,0);sp.rotation.set(on?0:.25*sin(b*9)*(1-k),0,(1-k)*.14*sin(b*7));sp.scale.setScalar(1.12);pr.position.set(1.12+.08*u,.25,0);pr.scale.setScalar(1.12);
    for(let i=0;i<600;i++){const q=i/600,a=i*2.4,x=X-1.4-q*3.6,y=Y-1.5*Math.pow(q,1.6)+.28*sin(q*9-b*4)*q,en_=on?Math.max(0,Math.cos((q*5+b*9)*TAU*.5)):0;ca.put(x+cos(a)*.03,y+sin(a)*.15,cos(a)*.15,.13,...(en_>.75?LIM:[.10,.12,.13]),en_>.75?1.2:0,a,0)}ca.fine();
    for(let j=0;j<40;j++)for(let i=0;i<30;i++)mu.put(1.62,(j-19.5)*.26,(i-20)*.26,.25,...((j%4==0||(i+(j>>2)*2)%5==0)?[.035,.05,.055]:[.10,.15,.16]),0,0,1,.9);mu.fine();
    for(let n=0;n<7;n++){const sm=Math.floor(t*17)*13+n*19,a=hash(sm)*TAU,r=1.6+2.2*hash(sm+1);if(on&&hash(sm+2)<.45+.5*u)fulmine(fl,200,[.75,.25,.3],[.75-Math.abs(cos(a))*r*.8,.25+sin(a)*r,.4+hash(sm+3)*1.2],sm,n%3?LIM:GIA,.7+.4*p,.05,.7);else for(let i=0;i<200;i++)fl.put(0,-90,0,0,0,0,0)}fl.fine();
    schegge(sc,600,(b-q0)*BAR,[.7,.25,.3],[LIM,GIA,BIA],{v:9,g:3,vita:1,sz:.10,em:1.5});if(on)for(let i=0;i<380;i++){const f=(hash(i)+t*2.2)%1,a=hash(i*3)*TAU,v=1+2.6*hash(i*5);sc.put(.7-Math.abs(cos(a))*v*f,.25+sin(a)*v*f-1.6*f*f,.5+v*f*.5*hash(i*7),.05*(1-f),...(i%2?GIA:LIM),1.5*(1-f),f*8,i)}sc.fine();
    const l=on?.7+.5*Math.abs(sin(t*43)):0;punto(L,0,[.55,.3,1.4],LIM.map(v=>v*(1.5*l+2.5*u)),1.7);punto(L,1,[-2.6,2.0,2.2],[2.4,1.1,.25],2.6);punto(L,2,[-1,-1.8,2.4],[.3,1.5,1.7],2.4);punto(L,3,[-.5,.5,-2.4],[.5,2.2,1.8],3);luce(L,[1.1,1.1,1.05],[.8,1.7,1.4],[.13,.17,.18],[.06,.10,.09],[.006,.016,.018],.05,13);L.uKey.value.set(-.55,.6,.7).normalize();o.sfondo=[.004,.012,.014];
    giro(cam,mix(-.62,-.10,b/2),mix(16.5,13.6,out(0,1,b)),mix(1.9,-.3,b/2),[-.15,.15],mix(.12,-.12,b/2));entra(cam,en,[.3,.25,1.2],[.8,.25,0]);scossa(cam,t,.012*p+.16*u+(on?.018:0));o.fuoco=Math.max(.6,cam.position.length()-.5);o.radiale=.15*u;o.aberr=.004+.016*u;o.lampo=.3*dopo(b,q0,16);taglio(o,b,en,GIA,[1,.35,.1]);if(b>.5&&en==0)o.lampoC=LIM;
  }}}

// ---------- la pentola a pressione
function pentola(){
  const {S,L,cam,m,s}=nuova(),pe=m('pentola'),co=m('coperchio'),va=s(1900),fu=s(1000),pi=s(1500),sc=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),k=ss(.1,1.5,b),q0=1.5,bo=b>=q0,u=dopo(b,q0,4),f=(b-q0)*BAR,en=inn(1.78,2,b);L.uTime.value=t;const tr=.012+.05*k*(bo?.3:1),gf=1+.07*k*(1-ss(q0,q0+.1,b))+.02*p,sal=bo?0:Math.abs(sin(t*37))*.16*k;pe.position.set(sin(t*79)*tr,-.35+cos(t*87)*tr*.6,0);pe.scale.set(gf,1,gf);pe.u.uTinta.value.set(1,.16,.04);pe.u.uTintaK.value=.45*k*(1-u*.3);co.position.set(pe.position.x+(bo?1.0*f:0),.36+pe.position.y+.35-.05+sal+(bo?9*f-3*f*f:0),0);co.rotation.set(bo?f*5:0,0,sal*.35*sin(t*23)+(bo?f*3:0));co.scale.setScalar(1);
    // vapore dai bordi e dalla valvola
    for(let i=0;i<1900;i++){const v=i%3==0,w=(hash(i)+t*(v?2.6:1.5))%1,a=hash(i*3)*TAU,r=1.45;if(bo){const g=f,vv=3+8*hash(i*5),A=(hash(i*7)-.5)*1.3;va.put(sin(A)*vv*g+cos(a)*.9,.3+cos(A)*vv*g,sin(a)*.9+(hash(i*9)-.5)*vv*g*.5,(.08+.22*hash(i*11))*Math.max(0,1-g*1.2),.90,.97,.92,.25,g*5+i,i)}else if(v)va.put((hash(i*5)-.5)*.5*w+pe.position.x,1.55+2.6*w,(hash(i*7)-.5)*.5*w,(.05+.16*w)*(1-w)*k*1.6,.90,.97,.92,.35,w*4+i,i);else va.put(cos(a)*(r+1.3*w*k),.35+.5*w*(hash(i*5)-.2),sin(a)*(r+1.3*w*k),(.04+.12*w)*(1-w)*k*1.5*(.4+.9*p),.90,.97,.92,.30,w*4+i,i)}va.fine();
    for(let i=0;i<1000;i++){const w=(hash(i)+t*2.2)%1,a=hash(i*3)*TAU,r=1.15*(.5+.5*hash(i*5));fu.put(cos(a)*r*(1+.2*w),-2.35+.75*w,sin(a)*r*(1+.2*w),.15*(1-w),...(w<.35?[.25,.75,1]:[1,mix(.7,.2,w),.06]),1.7*(.6+.7*k),w*4+i,i)}fu.fine();schegge(sc,500,f,[0,.5,.3],[LIM,BIA,ARA],{v:8,g:3,vita:.9});sc.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pi.put((i-24.5)*.30,-2.5,4.5-j*.30,.29,...((i%6==0||j%6==0)?[.03,.04,.045]:[.10,.14,.15]),0,0,1,.9);pi.fine();
    punto(L,0,[0,-2.0,1.9],[3.4+p,1.2,.25],2.1);punto(L,1,[-2.4,2,2.4],[1.1,1.9,1.5],2.6);punto(L,2,[2.4,.8,2.4],[1.3+p,2.2+p,.3],2.4);punto(L,3,[0,1.4,-2.6],[.6,2.0,1.9],3);luce(L,[1.1,1.08,1.02],[1.0,1.6,1.3],[.13,.16,.17],[.10,.08,.06],[.012,.015,.015],.05,13);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.008,.012,.013];
    giro(cam,mix(.45,-.40,b/2),mix(17,13.9,out(0,1.3,b)),mix(.6,2.6,b/2),[0,.1],mix(-.12,.12,b/2));entra(cam,en,[0,2.0,1.4],[0,0,0]);scossa(cam,t,.012*p+.028*k*(bo?0:1)+.17*u);o.fuoco=Math.max(.7,cam.position.length()-1.2);o.radiale=.13*u;o.aberr=.004+.014*u;o.lampo=.35*dopo(b,q0,14);taglio(o,b,en,[1,.35,.1],BIA);
  }}}

// ---------- il metronomo che perde il tempo
function metronomo(){
  const {S,L,cam,m,s}=nuova(),me=m('metronomo'),pe=m('pendolo'),on=s(1600),sc=s(500),pi=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),ro=ss(.85,1.1,b),en=inn(1.76,2,b);L.uTime.value=t;let a=.52*cos(b*4*PI);if(ro){const st=Math.floor(b*9),h=hash(st*7+3),h1=hash(st*7-4),f=out(0,.55,(b*9)%1,3),T_=mix((h1-.5)*1.55,(h-.5)*1.55,f);a=mix(a,T_+.05*sin(t*70),ro)}
    const ir=ro*(hash(Math.floor(b*9)*3)<.6?Math.exp(-((b*9)%1)*5):0),bt=ro?ir:p;me.position.set(sin(t*77)*.03*ro,.0,0);me.rotation.set(0,0,.05*a*-1-.03*ir);pe.position.set(me.position.x,-1.15,.70);pe.rotation.set(0,0,-a);pe.scale.setScalar(.98);pe.u.uEmis.value=.1+.5*bt;
    // onde di battito: prima regolari, poi spezzate
    for(let i=0;i<1600;i++){const k=i%4,q=(i>>2)/400*TAU,f=ro<.5?((b*4+k)%4)/4:((b*4+k+hash(k+Math.floor(b*9))*1.6*ro)%4)/4,r=1.3+4.2*f,w=ro*.45*(hash(Math.floor(q*9)+k*7+Math.floor(t*14))-.5);on.put(cos(q)*(r+w),.1+sin(q)*(r*1.25+w),-1.6,.085*(1-f)*(ro>.5&&hash(Math.floor(q*6)+Math.floor(t*12)*3)<.35?0:1),...(ro>.5?ROS:LIM),1.9*(1-f),0,1)}on.fine();
    schegge(sc,500,(b-1)*BAR,[0,.4,.8],[ROS,ARA,GIA],{v:6,g:3,vita:.8});sc.fine();for(let j=0;j<30;j++)for(let i=0;i<50;i++)pi.put((i-24.5)*.30,-2.28-.02*hash(i*3+j),4.5-j*.30,.29,...(j%2?[.13,.085,.05]:[.10,.065,.04]),0,0,1,.9);pi.fine();
    const c=mix(1,.15,ro);punto(L,0,[-2.4,1.8,2.4],[1.4+2*ro,2.2*c+.3,.4],2.5);punto(L,1,[2.4,.6,2.4],[2.0,1.4*c+.3,.5],2.4);punto(L,2,[0,.6,2.2],[1+3*ir,.9,.5],1.9);punto(L,3,[0,1,-2.6],[.6+1.8*ro,1.9*c,1.5*c],3);luce(L,[1.2,1.14,1.02],[1.0+.8*ro,1.6*c+.2,1.3*c+.2],[.15,.16,.16],[.09,.08,.06],[mix(.007,.022,ro),mix(.015,.006,ro),mix(.016,.008,ro)],.05,13);o.sfondo=[mix(.006,.018,ro),mix(.012,.005,ro),mix(.013,.007,ro)];
    giro(cam,mix(-.45,.42,b/2),mix(17.5,14.4,out(0,1.1,b)),mix(1.9,-.4,b/2),[0,.1],mix(.10,-.10,b/2)+.05*ro*sin(b*17));entra(cam,en,[0,.6,1.6],[0,.6,0]);scossa(cam,t,.010*p*(1-ro)+.07*ir);o.fuoco=Math.max(.6,cam.position.length()-.7);o.radiale=.07*ir;o.aberr=.004+.012*ir;taglio(o,b,en,BIA,[1,.9,.25]);
  }}}

// ---------- le montagne russe dello zucchero
function montagne(){
  const {S,L,cam,m,s,g}=nuova(44),G=g(),ca=m('carrello',G),zo=m('zolletta',G),bi=s(3200),st=s(1000),pi=s(900),lu=s(500);zo.position.set(0,.42,0);zo.scale.setScalar(1.5);ca.rotation.y=0;
  const H=q=>8*Math.exp(-Math.pow((q-17)/7.5,2))-13*ss(18,36,q)+1.6*Math.exp(-Math.pow((q-48)/5,2)),X=q=>1.4*sin(q*.10)-1.4*sin(1.7),P=q=>V(X(q),H(q),-q),D=q=>P(q+.25).sub(P(q-.25)).normalize(),Nn=q=>{const d=D(q);return V(0,d.z*-1,d.y).normalize()};
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q=b<1.35?mix(3.5,16.2,Math.pow(b/1.35,1.05)):b<1.6?mix(16.2,18.2,(b-1.35)/.25):18.2+30*Math.pow((b-1.6)/1.4,1.45),gi=ss(1.55,1.9,b),en=inn(2.76,3,b);L.uTime.value=t;const c=P(q),d=D(q),n=Nn(q);
    G.position.copy(c).addScaledVector(n,.62);const M=new THREE.Matrix4().lookAt(V(0,0,0),d,n);G.quaternion.setFromRotationMatrix(M);G.position.y+=b<1.35?.02*Math.abs(sin(b*TAU*4)):.02*sin(t*60);zo.rotation.set(.3*gi*sin(t*17)-.25*gi,.3*sin(t*3),.12*sin(t*(3+20*gi)));zo.position.y=.42+.35*gi*Math.abs(sin(t*9));
    const q1=Math.floor(q/.24)*.24;for(let i=-22;i<175;i++){const Q=q1+i*.24,a=P(Q),w=Nn(Q),k=Math.round(Q/.24),lu_=k%8==0;for(const l of [-1,1]){bi.put(a.x+l*.66,a.y+w.y*.06,a.z+w.z*.06,.17,...(lu_?GIA:[.80,.20,.08]),lu_?2.2+p:.05,0,1);if(k%4==0&&i%2==0){}}if(k%3==0)for(let j=0;j<5;j++)bi.put(a.x+(j-2)*.26,a.y-.10,a.z,.20,.24,.30,.32,0,0,1);if(k%16==0)for(let j=0;j<8;j++)for(const l of [-1,1])bi.put(a.x+l*(.7+j*.05),a.y-.4-j*.62,a.z,.20,.16,.24,.26,0,0,1,.8)}bi.fine();
    for(let i=0;i<1000;i++){const z=((hash(i)*60-q)%60+60)%60,a=hash(i*3)*TAU,r=4+10*hash(i*5);st.put(c.x+cos(a)*r,c.y+sin(a)*r,-q+6-z,.05+.10*hash(i*7),...(i%3?BIA:LIM),.5+1.2*(i%3==0?1:0),i+t,i)}st.fine();
    for(let i=0;i<500;i++){const f=(hash(i)+t*2)%1,l=i%2?1:-1;const a=c.clone().addScaledVector(d,-f*3);lu.put(a.x+l*(.66+.5*f*hash(i*3)),a.y+.15+.8*f*hash(i*5),a.z+.3,.07*(1-f)*(.3+.9*gi),...GIA,3.2*(1-f),f*8,i)}lu.fine();
    const al=mix(0,1,gi);punto(L,0,[c.x-2,c.y+2.4,c.z+2.2],[1.1,1.3,.7],2.8);punto(L,1,[c.x+2,c.y+1,c.z+2.6],[1.2+p*.5,.7,.2],2.6);punto(L,2,[c.x,c.y+1,c.z-4],[1.2+2*al,2.2*(1-al*.8),.4],4);punto(L,3,[c.x,c.y-2,c.z-9],[1+2*al,1.4*(1-al*.8),1.2*(1-al)],5);luce(L,[.9,.88,.8],[.8+al,1.7-al,1.3-al*.9],[.15,.18,.18],[.07,.09,.09],[mix(.008,.030,al),mix(.022,.007,al),mix(.022,.008,al)],.045,7);L.uKey.value.set(-.4,.8,.5).normalize();o.sfondo=[mix(.006,.024,al),mix(.016,.005,al),mix(.017,.006,al)];
    const vie=mix(6.6,6.0,gi),cp=P(q).addScaledVector(d,-vie).addScaledVector(n,mix(2.6,2.7,gi));cam.position.copy(cp);cam.up.set(0,1,0);const mi=P(q).addScaledVector(d,mix(2.5,4.5,gi)).addScaledVector(n,.75);cam.lookAt(mi);cam.rotateZ(.16*sin(b*2.3)+.10*gi*sin(b*9));scossa(cam,t,.008*p+.03*gi);o.fuoco=vie+.6;o.radiale=.03*p+.08*gi;o.aberr=.004+.010*gi;o.su=mix(230,200,gi)*(1-en);taglio(o,b,en,GIA,[0,0,0]);
  }}}

// ---------- il conto
const LE={S:['###','#..','###','..#','###'],O:['###','#.#','#.#','#.#','###'],N:['#..#','##.#','####','#.##','#..#']},RIGA=[0,1,2,3,4].map(r=>[...'SONNO'].map(l=>LE[l][r]).join('.'));
function conto(){
  const {S,L,cam,m,s}=nuova(),ca=m('cassa'),sc=s(5200),mo=s(700),pi=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b);L.uTime.value=t;const passi=Math.min(8,Math.floor(b*4)+out(0,.5,(b*4)%1,3)),Lg=passi*.72,u=Math.exp(-((b*4)%1)*9);ca.position.set(sin(t*80)*.02*u,-1.55-.05*u,0);ca.scale.set(1+.02*u,1-.03*u,1);
    // scontrino che sale: SONNO, riga, SONNO...
    const h=.082,NR=Math.floor(Lg/h);for(let j=0;j<NR;j++){const y=-.65+Lg-j*h,k=j%11,wa=.20*sin(y*1.7+t*2.2)*Math.max(0,(y+.6)*.25),la=.10*sin(y*1.1+t*1.5)*Math.max(0,(y+.6)*.3);for(let i=0;i<25;i++){const x=i-12,ri=k>=2&&k<7?k-2:-1;let ink=0;if(ri>=0&&i>=2&&i<23)ink=RIGA[ri][i-2]=='#'?1:0;else if(k==9&&i>1&&i<23&&i%2)ink=2;if(sc.k>=5190)break;if(j==0&&i%2)continue;sc.put(x*h+la,y,-.62+wa,h*1.03,...(ink==1?(Math.floor(j/11)==0?[.85,.05,.04]:[.10,.10,.12]):ink==2?[.45,.45,.45]:[.80,.80,.74]),ink==1&&Math.floor(j/11)==0?.35:.04,0,1,.95)}}sc.fine();
    for(let i=0;i<700;i++){const d=Math.floor(hash(i)*7)/4+.02,g=(b-d)*BAR,a=(hash(i*3)-.5)*2.4,v=1.5+3*hash(i*5);mo.put(sin(a)*v*g,-.9+(2+3.5*hash(i*7))*g-6*g*g,.9+cos(a)*v*g*.5,g>0&&g<1?.09*(1-g*.6):0,...(i%3?GIA:LIM),.9,g*11,i)}mo.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pi.put((i-24.5)*.30,-3.02,4.5-j*.30,.29,...((i+j)%2?[.10,.14,.15]:[.06,.085,.09]),0,0,1,.9);pi.fine();
    punto(L,0,[-2.4,1.8,2.6],[1.6,2.0,1.4],2.8);punto(L,1,[2.4,-.4,2.4],[1.2+p,2.2+p,.3],2.4);punto(L,2,[0,-.9,1.8],[2.4+2*u,.9,.25],1.7);punto(L,3,[0,1.5,-2.8],[.5,2.0,1.9],3);luce(L,[1.0,1.0,.96],[.8,1.6,1.4],[.13,.16,.17],[.07,.09,.08],[.006,.015,.017],.05,13);L.uKey.value.set(-.5,.6,.75).normalize();o.sfondo=[.005,.012,.014];
    giro(cam,mix(-.42,.36,b/2),mix(14.5,16.0,ss(0,1.8,b)),mix(.2,1.4,b/2),[0,mix(-1.1,.15,ss(.2,1.6,b))],mix(.10,-.10,b/2));entra(cam,en,[0,1,1],[0,1,-1]);scossa(cam,t,.008*p+.035*u);o.fuoco=Math.max(.6,cam.position.length()-.2);o.radiale=.05*u;taglio(o,b,en,[0,0,0],LIM);
  }}}

// ---------- l'altalena: la lattina pesa piu' dello zaino
function altalena(){
  const {S,L,cam,m,s,g}=nuova(),la=m('lattina'),za=m('zaino'),as=s(900),pe=s(500),pi=s(1500),sc=s(1000),sci=s(500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,f=(b-q0)*BAR,on=b>=q0,u=dopo(b,q0,4),an=on?mix(-.24,.24,out(q0,q0+.09,b,3))+.05*u*sin((b-q0)*50):-.24+.02*sin(b*12)*(b<.6?1:0),K=an,cx=cos(K),sx=sin(K),pt=(x,y)=>[x*cx-y*sx,-1.35+x*sx+y*cx];L.uTime.value=t;
    for(let i=0;i<900;i++){const x=((i%75)-37)*.066,q=Math.floor(i/75),z=(q%6-2.5)*.13,y=q<6?0:.10,[X,Y]=pt(x,y);as.put(X,Y,z,.13,...((i%75)%12<6?LIM.map(v=>v*.85):[.08,.10,.11]),.05,0,1,.9)}as.fine();for(let i=0;i<500;i++){const r=Math.floor(i/50),w=.12+r*.085;pe.put(((i%10)/9-.5)*2*w,-1.48-r*.115,((Math.floor(i/10)%5)-2)*.16,.15,...ARA.map(v=>v*.8),.03,0,1,.85)}pe.fine();
    // a sinistra cade la lattina (an positivo = lato sinistro giu')
    const c=inn(.35,q0,b,2),[lx,ly]=pt(-1.55,1.30);la.position.set(on?lx:-1.50,on?ly+.02:mix(7,pt(-1.55,1.30)[1],c),0);la.rotation.set(0,.4+b*.8,K);la.scale.set(.98*(1+.10*u),.98*(1-.14*u),.98*(1+.10*u));
    const [zx,zy]=pt(1.60,.98);if(on){za.position.set(1.55-.55*f,zy+6.5*f-4.1*f*f+(-.2),.2+.4*f);za.rotation.set(f*3.2,f*2.4,f*-4.5)}else{za.position.set(zx,zy,0);za.rotation.set(0,-.25,K+.03*sin(b*12))}za.scale.setScalar(.80);
    schegge(sc,700,f,[-1.5,-1.9,.4],[LIM,GIA,[.3,.4,.4]],{v:7,g:4,vita:.9,sz:.11});if(on)for(let i=0;i<300;i++){const h=hash(i)*.25,g_=f-h;sc.put(za.position.x+(hash(i*3)-.5)*.9,za.position.y-.8-1.6*h-g_*.5,.2+(hash(i*5)-.5)*.5,g_>0?.08*(1-h*3.6)*Math.max(0,1-f*.9):0,.7,.95,1,1.2,i,i)}sc.fine();
    for(let k=0;k<5;k++)if(on){const g_=f,a=-.6+k*.35,v=2.2+1.1*hash(k*3),X=1.5+sin(a)*v*g_,Y=zy+5*g_*(.7+.5*hash(k*7))-4*g_*g_;for(let i=0;i<90;i++){const x=(i%9-4)*.06,y=(Math.floor(i/9)-4.5)*.06,r=g_*(4+k);sci.put(X+x*cos(r)-y*sin(r),Y+x*sin(r)+y*cos(r),.5+.2*k,.06,...(Math.floor(i/9)%3==1?[.3,.45,.7]:[.92,.92,.86]),.05,r,0)}}sci.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++){const r=Math.hypot((i-24.5)*.3+1.5,(3.5-j*.3)*1.0),w=.25*sin(r*5-(b-q0)*26)*Math.exp(-r*.6)*u;pi.put((i-24.5)*.30,-2.72+w,4.5-j*.30,.29,...((i>>1)%2?[.075,.14,.11]:[.055,.11,.09]),0,0,1,.9)}pi.fine();
    punto(L,0,[-2.4,1.6,2.4],[1.4+2*u,2.3+2*u,.5],2.5);punto(L,1,[2.4,1.8,2.4],[2.6,1.3,.4],2.6);punto(L,2,[0,-1.5,2.4],[.6,1.5+p,1.4],2.2);punto(L,3,[0,1,-2.6],[.5,2.0,2.1],3);luce(L,[1.2,1.18,1.1],[.8,1.7,1.5],[.15,.18,.19],[.07,.10,.09],[.007,.017,.018],.05,13);L.uKey.value.set(-.4,.75,.65).normalize();o.sfondo=[.006,.013,.015];
    giro(cam,mix(.42,-.34,b/2),mix(17.5,15.4,out(0,.9,b))+.8*ss(.75,1.3,b),mix(.4,1.4,b/2),[0,mix(-.5,.45,ss(.7,1.2,b))],mix(-.10,.10,b/2));scossa(cam,t,.010*p+.17*u);o.fuoco=cam.position.length()-.3;o.radiale=.12*u;o.aberr=.004+.012*u;o.lampo=.25*dopo(b,q0,16);taglio(o,b,0,LIM,[0,0,0]);if(b>.5)o.lampoC=BIA;o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,lattina()],[6,8,zucchero()],[8,10,spina()],[10,12,pentola()],[12,14,metronomo()],[14,17,montagne()],[17,19,conto()],[19,21,altalena()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
