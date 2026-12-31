// Il video sul telefono a letto: chi pesca chi. 168 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,faville,schegge,pulviscolo,regia} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=168,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const AZ=[.22,.62,1],ROS=[1,.22,.52],GIA=[1,.80,.20],MEN=[.25,1,.68],VIO=[.58,.36,1],TINTE=[AZ,ROS,GIA,MEN,VIO];
const CUO=['.##.##.','#######','#######','.#####.','..###..','...#...'],STE=['...#...','...#...','.#####.','#######','.#####.','.##.##.','##...##'],FUL=['...###.','..###..','.###...','######.','..###..','.###...','.#.....'],FAC=['.#####.','##.#.##','#######','##...##','.#####.'],SEG=[CUO,STE,FUL,FAC];
const tinta=q=>TINTE[((q%5)+5)%5];

// ---------- lui, sotto le coperte, luce dello schermo in faccia
function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),oc=m('occhiali',te),ca=m('cappuccio',te),fe=m('felpa',col),tl=m('telefono'),mu=s(1500),ri=s(260,te),pol=s(900),dit=s(260),st=s(90);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);fe.position.set(0,.80,.15);fe.u.uMat.value=1;ca.u.uMat.value=1;
  for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=(x-14.5)*.38,Y=(y-21)*.34,fin=X>.75&&X<2.4&&Y>.9&&Y<3.6;mu.put(X,Y,-4.4-(fin?.3:0),.355,...(fin?[.05,.07,.15]:[.085,.075,.12]),0,0,1,.9)}for(let i=0;i<60;i++)mu.put(.62+(i%2)*1.98,.8+(i>>1)*.095,-4.05,.11,.20,.17,.24,0);mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,acc=1,sc=b*4,giu=0,alba=0;const n=Math.floor(sc),sw=out(0,.35,sc%1,3);
    if(!fin){
      const sb=ss(1.3,1.5,b)*(1-ss(2.0,2.2,b)),ipn=ss(2.3,2.6,b);e=faccia_(['sonno',.8],['sbadiglio',sb],['sveglio',ipn*.8]);e.hair=0;e.eye=1+.06*ipn;e.gx=-.12;e.gy=mix(-.55,-.35,ipn);e.jaw=Math.max(e.jaw,.16*ipn);if(!sb)e.open=Math.max(e.open,.5);
      rx=.10-.16*sb+.02*sin(b*3)-.04*ipn;ry=-.16+.20*ss(0,3.3,b);rz=-.09+.05*sin(b*1.7);en=inn(3.2,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(.5,mix(.35,-.15,ss(.5,3.2,b)),vic),mix(-.4,-.02,vic),mix(2.8,mix(8.3,6.7,ss(.5,3.2,b)),vic));mira=V(0,mix(-.2,0,vic),.3);o.fuoco=mix(pos.z-.95,.35,en);o.radiale=.22*(1-out(0,.4,b))+.40*en;o.su=250*(1-en);
    }else{ // le tre passate: lo mette giu'... e lo riprende
      const gi=ss(.9,1.25,b)*(1-back(2.45,2.7,b)),cad=ss(1.2,1.8,b)*(1-ss(2.1,2.25,b)),sv=ss(2.15,2.3,b);giu=gi;alba=1;acc=1-gi;e=faccia_(['sonno',1],['dorme',cad],['sveglio',sv*(1-ss(2.7,3.2,b))],['sonno',ss(3.0,3.5,b)*.6]);e.hair=0;e.eye=1;e.gx=mix(-.1,.8*(sv-ss(2.45,2.7,b)),sv);e.gy=mix(-.5,-.3,gi);e.jaw=.08+.05*ss(3,3.5,b);
      rx=.12+.16*cad-.04*sv;ry=.12-.16*ss(0,3.6,b)+.10*sv*(1-ss(2.6,3,b));rz=.07+.09*cad;const z=mix(3.0,7.9,out(0,.8,b,4))-1.0*ss(1,4,b);pos=V(mix(-.4,.3,b/4),-.02,z);mira=V(0,0,.3);o.fuoco=z-.9;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);o.sat=mix(.95,1.1,acc);
    }
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.25,.32,.45);u.uPelle.value.set(.52,.32,.27);col.rotation.set(rx,ry,rz);fe.rotation.set(-rx*.8,-ry*.6,-rz*.7);
    const c0=tinta(n),c1=tinta(n-1),C=c0.map((v,i)=>mix(c1[i],v,sw));
    tl.position.set(-.42,mix(-1.22,-3.4,giu)+.02*sin(t*3)+.03*(1-sw),2.05);tl.rotation.set(-.42,-.16,.10);tl.scale.setScalar(.80);
    // pollice che scorre
    for(let i=0;i<260;i++){const q=(i%65)/65,a=(i/65|0)*TAU/4+q*9,r=.085*(1-.2*q);dit.put(-.42+.52-.36*q+cos(a)*r,mix(-1.35,-3.6,giu)+.30*q+.22*(sw-.5)*q+sin(a)*r,2.28+.08*q-.02,.062,.72,.47,.38,0,a,0)}dit.fine();
    // riflesso del video nelle lenti
    if(acc>.05)for(const k of [-1,1])for(let i=0;i<8;i++)for(let j=0;j<11;j++){const x=(i-3.5)*.046,y=(j-5)*.040;if(Math.hypot(x,y)>.205||(i>1&&i<6&&j>1&&j<8))continue;const yy=(j/11+1-sw)%1;ri.put(k*.295+x,.045+y,1.035-.30*Math.pow(.295+k*x*k,2)+.0,.030,...(yy<sw?c0:c1),(1.0+.9*p)*acc,0,1)}ri.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*.10*(1+hash(i*3)))%1,a=(hash(i*5)-.5)*1.5;pol.put(-.42+a*(.3+2.2*f),mix(-.85,1.2,f)+.0,2.0-1.9*f,(.011+.014*hash(i*7))*acc,...C,.9*acc*(1-f)*sin(Math.min(1,f*5)*PI*.5),t+i,i)}pol.fine();
    for(let i=0;i<90;i++)st.put(.85+hash(i)*1.45,1.0+hash(i*3)*2.5,-4.66,.03+.03*hash(i*5),.9,.95,1,(1.2+.8*sin(t*2+i))*(1-alba));st.fine();
    const k=acc;punto(L,0,[-.35,-1.0,2.1],C.map(v=>v*(5.5+2.2*p)*k),1.7);punto(L,1,[1.6,2.3,-3.6],alba?[1.2,.8,.7]:[.3,.45,1.0],2.2);punto(L,2,[-1.6,.6,1.6],C.map(v=>v*1.6*k),1.5);punto(L,3,[1.9,.6,1.2],alba?[1.0,.62,.45]:[.25,.25,.6],2);
    luce(L,alba?[.62,.55,.58]:[.40,.42,.62],alba?[1.3,.7,.5]:[.35,.45,1.3],alba?[.16,.14,.17]:[.10,.10,.17],[.08,.06,.09],[.010,.010,.022],.03,8);L.uKey.value.set(.5,.7,.6).normalize();o.sfondo=[.006,.006,.016];
    cam.position.copy(pos);if(en>0){S.updateMatrixWorld();const q=V(-.295,.045,1.03).applyMatrix4(te.matrixWorld),w=V(-.295,.045,1.30).applyMatrix4(te.matrixWorld);cam.position.lerp(w,en);mira.lerp(q,ss(3.15,3.5,b));o.fuoco=Math.max(.2,cam.position.distanceTo(q))}cam.lookAt(mira);scossa(cam,t,.003*p*k);
  }}}

// ---------- il tunnel di video senza fondo
function tunnel(){
  const {S,L,cam,s}=nuova(46),ca=s(5200),li=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b);L.uTime.value=t;const passo=Math.floor(b*4)+out(0,.55,(b*4)%1,3),V_=passo*2.6+b*b*3;
    for(let k=0;k<34;k++){const lato=k%4,z0=((k*1.05-V_)%35.7+35.7)%35.7,z=3-z0,id=k+Math.floor((k*1.05-V_)/35.7)*-34,c=tinta(id),M=SEG[((id%4)+4)%4],ri_=.12*sin(k*5+t*2),a=lato*PI/2+PI/4*0+Math.floor(k/4)*.21,R=2.0+.35*hash(k),X=cos(a)*R,Y=sin(a)*R*1.35,inc=-a;
      for(let j=0;j<13;j++)for(let i=0;i<9;i++){const x=(i-4)*.155,y=(j-6)*.155,bo=i==0||i==8||j==0||j==12;ca.put(X+x*cos(ri_)-y*sin(ri_),Y+x*sin(ri_)+y*cos(ri_),z,.150,...(bo?[.34,.36,.46]:c.map(v=>v*(.26+.22*(j/13)))),bo?.05:.28,0,1,.95)}
      pixel(M,(i,j)=>ca.put(X+i*.155*cos(ri_)-(j*.155)*sin(ri_),Y+i*.155*sin(ri_)+j*.155*cos(ri_),z+.12,.145,...c.map(v=>.35+.6*v),.30+.35*p,0,1))}ca.fine();
    for(let i=0;i<900;i++){const f=((hash(i)*30-V_*2)%30+30)%30,a=hash(i*3)*TAU,R=.7+3.6*hash(i*5);li.put(cos(a)*R,sin(a)*R*1.4,4-f,.03+.04*hash(i*7),...tinta(i),1.8,0,1)}li.fine();
    const c=tinta(Math.floor(b*4));punto(L,0,[0,0,2],c.map(v=>v*(1.3+1.0*p)),3);punto(L,1,[0,2.4,-3],[1.2,1.4,2.6],3);punto(L,2,[0,-2.4,-3],[2.2,.8,1.8],3);punto(L,3,[0,0,-9],[2,2,3],4);luce(L,[.9,.9,1.05],[.6,.7,1.6],[.18,.18,.26],[.12,.10,.16],[.010,.010,.030],.07,5);o.sfondo=[.006,.006,.020];
    cam.position.set(.35*sin(b*2.2),.4*cos(b*1.8),6.2-1.2*b);cam.lookAt(0,0,-6);cam.rotateZ(mix(-.35,.45,b/2));scossa(cam,t,.012*p);o.fuoco=7;o.radiale=.015+.045*p;o.aberr=.003+.004*p;taglio(o,b,en,AZ,GIA);o.su=0;
  }}}

// ---------- la slot machine
function slot(){
  const {S,L,cam,m,s}=nuova(),sl=m('slot'),ru=s(1500),le=s(300),mo=s(1700),lu=s(400),fa=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),FE=[1.25,1.5,2.0],vi=b>=2.0,u=Math.max(...FE.map(q=>dopo(b,q,9)),dopo(b,.375,9)),f=(b-2)*BAR,tr=vi?.03*Math.exp(-(b-2)*1.2):.0;L.uTime.value=t;const X0=sin(t*73)*tr-.30,Y0=.05+cos(t*81)*tr-.05*u;sl.position.set(X0,Y0,0);sl.scale.setScalar(1);
    // tre rulli con i simboli
    for(let r=0;r<3;r++){const fe=FE[r],giro_=b<.375?r*.37:b<fe?(b-.375)*13+r*.37:0,pos=b<fe?giro_%4:-.25*Math.exp(-(b-fe)*16)*cos((b-fe)*60),X=X0+(r-1)*.80;for(let k=-1;k<=1;k++){const id=b<fe?((Math.floor(pos)+k+8)%4):(k==0?0:(k+4+r)%4),y=(k-(b<fe?pos%1:pos))*.86;const M=SEG[id],c=[ROS,GIA,MEN,AZ][id];pixel(M,(i,j)=>{const yy=y+j*.098;if(Math.abs(yy)<.54)ru.put(X+i*.098,Y0+.10+yy,-.10-.22*yy*yy,.096,...c,(b>fe&&k==0?1.1+1.4*p*(vi?1:.4):.45),0,1)})}for(let i=0;i<48;i++)ru.put(X+(i%6-2.5)*.125,Y0+.10+((i/6|0)-3.5)*.135,-.36,.13,.90,.88,.92,.10,0,1)}ru.fine();
    const tira=ss(.05,.375,b)*(1-back(.42,.75,b)),an=mix(.35,2.5,tira);for(let i=0;i<300;i++){const k=i<180;if(k){const q=(i/180)*1.7,a=i*2.4;le.put(X0+1.95+cos(a)*.06,Y0-.30+cos(an)*q+sin(a)*.03,-.30+sin(an)*q+sin(a)*.06,.075,.78,.80,.88,.03)}else{const z=1-2*(i-180)/120,a=i*2.39996,q=Math.sqrt(1-z*z);le.put(X0+1.95+cos(a)*q*.22,Y0-.30+cos(an)*1.85+z*.22,-.30+sin(an)*1.85+sin(a)*q*.22,.075,1,.10,.22,.25)}}le.fine();
    for(let i=0;i<1700;i++){const h=j=>hash(i*3.1+j*7),d=2.0+h(1)*.75,g=(b-d)*BAR;if(g<=0||g>1.2){mo.put(0,-90,0,0,0,0,0);continue}const a=(h(2)-.5)*2.6,v=1.4+3.6*h(3);mo.put(X0+(h(4)-.5)*1.5+sin(a)*v*g,Math.max(-3.2+.7*h(9),-1.40+(1.2+4.2*h(5))*g-6.5*g*g),.4+cos(a)*v*g,.08+.09*h(6),...(i%5?GIA:TINTE[i%4]),.35+(h(7)<.2?1.8:0)+.5*p,g*(6+8*h(8)),i)}mo.fine();
    for(let i=0;i<40;i++){const a=PI*(i+.5)/40;lu.put(X0+cos(a)*1.10,Y0+1.42+sin(a)*1.10,.02,.13,...((i+Math.floor(b*(vi?16:4)))%2?GIA:ROS),(i+Math.floor(b*(vi?16:4)))%2?3:.4,0,1)}pixel(FUL,(i,j)=>lu.put(X0+i*.15,Y0+1.90+j*.15,.05,.145,1,1,1,(vi?2.4:.9)+p,0,1));lu.fine();
    if(vi)schegge(fa,700,f,[X0,.2,.6],[GIA,ROS,AZ],{v:8,g:2,vita:1});fa.fine();
    const e=vi?1.6:1;punto(L,0,[-2.4,2.2,2.4],[2.4*e+p,.7*e,1.8*e],2.5);punto(L,1,[2.4,1.0,2.4],[.5*e,1.6*e+p,2.8*e],2.5);punto(L,2,[X0,-1.4,1.8],vi?[4+2*p,2.8+p,.6]:[1,.7,.3],1.8);punto(L,3,[X0,.1,1.3],[1.4+2*u,1.3+2*u,1.6+2*u],1.2);luce(L,[1.0,.92,1.05],[1.2,.6,1.9],[.15,.12,.22],[.11,.07,.10],[.014,.008,.026],.05,13);L.uKey.value.set(-.45,.65,.75).normalize();o.sfondo=[.014,.006,.024];
    giro(cam,mix(-.55,.48,b/3),mix(19,16.2,out(0,.9,b))-1.2*ss(1.2,2,b)+1.6*ss(2,3,b),mix(-1.6,1.6,b/3),[0,.05],mix(.12,-.12,b/3));scossa(cam,t,.012*p+.05*u+.10*dopo(b,2,4));o.fuoco=cam.position.length()-.3;o.radiale=.05*u+.10*dopo(b,2,5);o.lampo=.4*dopo(b,2,14);taglio(o,b,inn(2.74,3,b),GIA,[.02,.02,.05]);if(b>.5&&b<2.7)o.lampoC=GIA;
  }}}

// ---------- il collo: vertebre schiacciate da 27 chili
function collo(){
  const {S,L,cam,m,s}=nuova(),VE=[0,1,2,3,4,5,6].map(()=>m('vertebra')),DI=[0,1,2,3,4,5].map(()=>m('disco')),pe=m('peso'),sc=s(1000),po=s(250);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.75,cad=inn(.45,q0,b,2),su=b>=q0,u=dopo(b,q0,5),pi=su?1-.18*Math.exp(-(b-q0)*6)*cos((b-q0)*45):0,cu=.06+.115*pi+.012*sin(t*30)*(su?1:0);L.uTime.value=t;let x=-.95,y=-2.75,a=.12;const pas=.60*(1-.13*pi);
    VE.forEach((v,i)=>{v.position.set(x,y,0);v.rotation.set(0,PI*.5,0);v.rotation.order='ZYX';v.rotation.z=-a;v.scale.setScalar(.90-.035*i);v.u.uTinta.value.set(1,.12,.10);v.u.uTintaK.value=pi*(.15+.35*p)*(i>2?1:.4);const dx=sin(a)*pas,dy=cos(a)*pas;if(i<6){const d=DI[i];d.position.set(x+dx*.5,y+dy*.5,0);d.rotation.order='ZYX';d.rotation.set(0,PI*.5,-a-cu*.5);d.scale.set(.88-.035*i+.12*pi,(1-.35*pi),.88-.035*i+.12*pi);d.u.uEmis.value=.25+pi*(.6+.8*p);d.u.uTinta.value.set(1,.3,.15);d.u.uTintaK.value=.75*pi}x+=dx;y+=dy;a+=cu});
    pe.position.set(x+.55*pi*0+.15,mix(5.5,y+.72,cad)-.05*u,0);pe.rotation.set(0,.12*sin(t),-a*.55*cad);pe.scale.setScalar(.82);
    schegge(sc,800,(b-q0)*BAR,[x,y+.2,.2],[[.95,.88,.75],ROS,AZ],{v:6,g:4,vita:.9});for(let i=0;i<200;i++){const f=(hash(i)+t*1.6)%1,k=i%6;sc.put(DI[k].position.x+(hash(i*3)-.5)*1.3*(1+f),DI[k].position.y+(hash(i*5)-.5)*.3,.5+f*.6,.05*(1-f)*(su?1:0),...ROS,2.2*(1-f),t+i,i)}sc.fine();pulviscolo(po,250,t,[.6,.8,1],8);po.fine();
    punto(L,0,[-2.4,1.8,2.6],[1.2,1.8+p,3.0],2.6);punto(L,1,[2.4,0,2.4],[2.6+(su?p*2:0),.6,1.0],2.4);punto(L,2,[x+.3,y+.1,1.8],[1+5*u+(su?p:0),.8+2*u,.6+u],1.5);punto(L,3,[0,0,-2.6],[.6,1.2,3.0],3);luce(L,[1.15,1.12,1.15],[.7,.9,2.2],[.15,.15,.22],[.09,.07,.12],[.010,.010,.028],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.007,.007,.022];
    giro(cam,mix(-.6,.35,b/2),mix(17,14.4,out(0,.9,b)),mix(1.8,-.8,b/2),[.25,.05],mix(-.10,.12,b/2));scossa(cam,t,.012*p+.20*u);o.fuoco=cam.position.length()-.4;o.radiale=.14*u;o.aberr=.004+.016*u;o.lampo=.3*dopo(b,q0,16);taglio(o,b,inn(1.72,2,b),[.02,.02,.05],AZ);if(b>.4&&b<1.7)o.lampoC=[1,.9,.8];
  }}}

// ---------- la notte che vola via sopra una citta'
function notte(){
  const {S,L,cam,s}=nuova(),ci=s(3600),ln=s(1700),st=s(700),CR=[];for(let i=0;i<900;i+=1){const z=1-2*(i+.5)/900;}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.74,2,b),P=ss(.1,1.9,b)*1.35+.15*Math.floor(b*4)/8,gi=ss(1.35,1.9,b);L.uTime.value=t;
    // pianetino di case che ruota
    const R=3.0,ro=-P*2.2;for(let i=0;i<1500;i++){const z=1-2*(i+.5)/1500,a=i*2.39996,q=Math.sqrt(1-z*z);ci.put(cos(a)*q*R*.98,-3.6+sin(a)*q*R*.98,z*R*.98,.27,...[.11,.12,.22].map(v=>v*(1+gi*1.6)),0,a,0,.8)}
    for(let k=0;k<46;k++){const a0=k*.1366*1.0+ro,lz=(hash(k*3)-.5)*2.6,h=2+Math.floor(hash(k*5)*6),ux=cos(a0+PI*.5),uy=sin(a0+PI*.5),R1=Math.sqrt(Math.max(.1,R*R-lz*lz));if(uy<-.2)continue;for(let j=0;j<h*2;j++)for(let q=0;q<4;q++){const r=R1+j*.17+.05,lat=(q%2-.5)*.19,w=((q>>1)-.5)*.19,fin=hash(k*31+j*7+q)<.42;ci.put(ux*r-uy*lat,-3.6+uy*r+ux*lat,lz+w,.185,...(fin&&gi<.6?[1,.78,.35]:[.16+.10*hash(k),.17,.32].map(v=>v*(1+gi*1.4))),fin?1.5*(1-gi):0,a0,0,.9)}}ci.fine();
    // luna e sole sullo stesso arco
    const arc=(ph,rr,n,c,em,cr)=>{const A=PI*1.05-ph*PI*1.1,X=cos(A)*2.7,Y=-1.6+sin(A)*4.0;for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,a=i*2.39996,q=Math.sqrt(1-z*z),bu=cr&&hash(Math.floor(z*5)*7+Math.floor(a*1.0%6.28)*3)<.25;ln.put(X+cos(a)*q*rr,Y+z*rr,-2.6+sin(a)*q*rr,.105*rr,...(bu?c.map(v=>v*.6):c),em,a,i)}return [X,Y]};const M=arc(P*1.0,.80,800,[.80,.86,1],.42,1),So=arc(P-1.05,.95,900,[1,.62,.20],1.5+.8*p,0);ln.fine();
    for(let i=0;i<700;i++){const a=hash(i)*TAU+P*1.1,r=3+7*hash(i*3);st.put(cos(a)*r,-2.6+sin(a)*r*1.3,-7-2*hash(i*5),.035+.05*hash(i*7),.85,.9,1,(1.4+.8*sin(t*3+i))*(1-gi))}st.fine();
    punto(L,0,[M[0],M[1],-.4],[1.2*(1-gi),1.7*(1-gi),3.4*(1-gi)],3);punto(L,1,[So[0],So[1],.2],[6*gi,3*gi,1*gi],3.4);punto(L,2,[0,1,3],[.5+gi,.6+.5*gi,1.2],2.6);punto(L,3,[-2,-1,2],[1.4,.8,.4],2);luce(L,[mix(.6,1.5,gi),mix(.7,1.05,gi),mix(1.1,.75,gi)],[.6,.7,1.9],[mix(.12,.22,gi),.14,.24],[.08,.06,.12],[mix(.008,.05,gi),mix(.010,.022,gi),.036],.04,13);o.sfondo=[mix(.006,.10,gi),mix(.008,.040,gi),mix(.030,.050,gi)];
    cam.position.set(mix(-1.4,1.4,b/2),mix(.6,1.6,b/2),mix(16,13.6,out(0,.8,b)));cam.lookAt(0,.15,0);cam.rotateZ(mix(.16,-.16,b/2));entra(cam,en,[0,0,3],[0,0,-3]);scossa(cam,t,.012*p);o.fuoco=cam.position.z-1;o.radiale=.05*p+.03;taglio(o,b,en,AZ,[1,.75,.45]);
  }}}

// ---------- le pecore in coda davanti al cancello chiuso
function pecore(){
  const {S,L,cam,m,s,g}=nuova(),N=7,PE=[...Array(N)].map(()=>m('pecora')),pr=s(1800),ca=s(700),zz=s(500),st=s(160);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),ch=inn(.30,.5,b,2),u0=dopo(b,.5,7);let u=u0;L.uTime.value=t;
    PE.forEach((q,i)=>{let x,y=-1.35,rz=0,z=(i%2-.5)*.7;const arr=.5+i*.21,F=1.05-Math.min(i,6)*.0;if(i==0){const j=cl(b/.55);x=mix(-1.8,4.6,j);y+=2.3*sin(j*PI);rz=mix(.45,-.5,j);z=0}else{const X=.10-((i-1)%3)*1.05,H=Math.floor((i-1)/3)*1.10,d=(b-arr)*BAR;x=mix(-5.5-i,X,out(arr-.75,arr,b,1));y+=H+(d<0?.35*Math.abs(sin(b*TAU*2+i)):.06*Math.abs(sin(b*TAU*2+i)));u=Math.max(u,.6*dopo(b,arr,10));rz=d>0?.16*Math.exp(-d*5)*cos(d*30)+(H?.10*(i%2?1:-1):0):0;z=H?0:z}q.position.set(x,y,z);q.rotation.set(0,.12*sin(t+i),rz);q.scale.setScalar(.70*(1+.03*p))});
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pr.put((i-24.5)*.30,-2.12-.10*hash(i*3+j*7)+.10*sin(i*.35),4.6-j*.30,.29,...[.07+.04*hash(i+j*50),.20+.08*hash(i*5+j),.18],hash(i*11+j*3)<.01?1:0,0,1,.85);
    pr.fine();
    // cancello con lucchetto a forma di telefono
    const y0=mix(3.2,0,ch)+.07*u;for(let k=0;k<7;k++)for(let j=0;j<26;j++)ca.put(1.35,-2.0+j*.125+y0,(k-3)*.42,.13,...(j>23?ROS:[.42,.38,.55]),j>23?.8+p:.03);for(let q=0;q<2;q++)for(let i=0;i<26;i++)ca.put(1.35,-1.35+q*1.6+y0,(i-12.5)*.11,.14,.50,.45,.62,.03);for(let j=0;j<13;j++)for(let i=0;i<8;i++){const bo=i==0||i==7||j==0||j==12;ca.put(1.10,-1.05+j*.11+y0,(i-3.5)*.11,.115,...(bo?[.08,.08,.12]:tinta(Math.floor(b*4)-(j<6?1:0))),bo?0:1.1+1.1*p)}ca.fine();
    for(let k=0;k<5;k++){const f=((b*.8+k/5)%1),X=-.8-f*1.4+.2*sin(f*7),Y=.4+f*2.6,z=.055+.06*f;pixel(['#####','...#.','..#..','.#...','#####'],(i,j)=>zz.put(X+i*z,Y+j*z,.6,z*sin(f*PI),.72,.62,1,1.4,0,1))}zz.fine();for(let i=0;i<160;i++)st.put((hash(i)-.5)*14,(hash(i*3)-.1)*9,-8,.03+.05*hash(i*5),.85,.9,1,1+.6*sin(t*2+i));st.fine();
    const c=tinta(Math.floor(b*4));punto(L,0,[.4,-.2,1.4],c.map(v=>v*(3+2*p)*ch),1.9);punto(L,1,[-2.6,2.6,2.4],[1.2,1.5,3.0],2.8);punto(L,2,[2.6,1,2],[1.6,.6,1.6],2);punto(L,3,[0,1,-2.5],[.8,.9,2.6],3);luce(L,[.95,1.0,1.25],[.7,.8,2.2],[.14,.15,.25],[.07,.09,.12],[.008,.012,.032],.05,13);L.uKey.value.set(-.5,.75,.6).normalize();o.sfondo=[.006,.008,.026];
    giro(cam,mix(-.62,.10,b/2),mix(15.5,13.2,out(0,.9,b)),mix(2.6,.2,b/2),[-.2,-.45],mix(.10,-.08,b/2));scossa(cam,t,.010*p+.07*u);o.fuoco=cam.position.length()-.4;o.radiale=.05*u;taglio(o,b,inn(1.74,2,b),[1,.75,.45],[.02,.02,.05]);
  }}}

// ---------- la sega che accorcia il letto
function sega(){
  const {S,L,cam,m,s,g}=nuova(),A=m('letto_a'),B_=m('letto_b'),se=m('sega'),sc=s(1900),pa=s(1500);B_.u.uMat.value=0;
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.5,ta=ss(.35,q0,b),ca=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,5),v=b>.35&&!ca?1:0;L.uTime.value=t;A.position.set(-.10+(ca?-.05*u:0)+sin(t*70)*.015*v,-.35+cos(t*80)*.015*v,0);B_.position.set(-.10+(ca?.35*f+.05:0),-.35-(ca?Math.min(2.5,3.2*f*f):0),0);B_.rotation.z=ca?-Math.min(1.35,2.1*f):0;
    const y=mix(3.6,mix(1.75,-.75,ta),ss(.0,.35,b))+(ca?3*inn(q0+.1,2.6,b):0);se.position.set(.85,y,mix(1.2,.0,ss(0,.35,b)));se.rotation.set(0,PI*.5,0);se.rotation.order='YXZ';se.rotation.z=-t*26;se.scale.setScalar(.92);
    for(let i=0;i<1900;i++){const h=j=>hash(i*3.3+Math.floor(t*2.3+hash(i))*13+j),g=(t*2.3+hash(i))%1,a=(h(1)-.5)*1.2,w=1.5+4.5*h(2),k=i%3;sc.put(.85+sin(a)*w*g*.5,Math.max(-1.9,mix(.1,-.4,ta)+(1+3.5*h(3))*g-5*g*g),(k?1:-1)*(.3+h(4)*.8)+w*g*.7*(k?1:-1),(.03+.09*h(5))*(1-g*.6)*v,...(k==0?GIA:k==1?[.95,.95,1]:[.32,.42,.85]),k==0?2.6*(1-g):.12,g*9+i,i)}sc.fine();
    for(let j=0;j<30;j++)for(let i=0;i<50;i++)pa.put((i-24.5)*.30,-1.80-.02*hash(i+j*50),4.5-j*.30,.29,...(((i>>1)+(j>>1))%2?[.13,.11,.20]:[.10,.085,.16]),0,0,1,.9);pa.fine();
    punto(L,0,[-2.8,2.2,2.6],[1.0,1.6+p,3.2],2.8);punto(L,1,[2.8,1.6,2.4],[2.6,.7+p*.4,1.6],2.6);punto(L,2,[.85,.2,1.5],[v*(3+3*Math.abs(sin(t*37))),v*(2+2*Math.abs(sin(t*37))),v*.6],1.6);punto(L,3,[0,1,-2.6],[.8,1.0,2.8],3);luce(L,[1.15,1.12,1.22],[.8,.8,2.2],[.16,.15,.24],[.09,.08,.13],[.010,.009,.028],.05,13);L.uKey.value.set(-.45,.75,.6).normalize();o.sfondo=[.007,.006,.022];
    giro(cam,mix(-.72,.42,b/2.2),mix(18,15.6,out(0,.9,b)),mix(4.2,1.6,b/2),[0,-.1],mix(.10,-.10,b/2));scossa(cam,t,.012*p+.022*v+.14*u);o.fuoco=cam.position.length()-.8;o.radiale=.12*u;o.aberr=.004+.006*v;taglio(o,b,inn(1.76,2,b),[.02,.02,.05],[0,0,0]);
  }}}

// ---------- occhi spalancati nel buio
function occhi(){
  const {S,L,cam,s}=nuova(),oc=s(5600),nu=s(500),E=[[0,.55,1.0]];for(let i=0;E.length<21&&i<4000;i++){const x=(hash(i*3+1)-.5)*5.2,y=(hash(i*7+2)-.5)*8.6+.3,r=.26+.34*hash(i*11);if(E.every(e=>Math.hypot((e[0]-x)*.8,(e[1]-y)*1.25)>e[2]*1.12+r*1.12))E.push([x,y,r])}
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b);L.uTime.value=t;let ap=0;
    E.forEach(([x,y,r],k)=>{const q=k==0?.12:.35+Math.floor(k*.42)*.125,a=back(q,q+.12,b)*(1-.96*Math.exp(-Math.pow((b-(1.1+hash(k)*.7))/.03,2)));ap+=a;const gx=.32*sin(b*5+hash(k)*1.5)*(b<1.4?1:0),gy=.12*cos(b*4+k),N=k==0?900:Math.round(170+300*(r-.26)),z0=-1.2*hash(k*5)*(k?1:0);const c=k==0?AZ:tinta(k);
      for(let i=0;i<N;i++){const R=Math.sqrt((i+.5)/N),an=i*2.39996,X=cos(an)*R*1.25,Y=sin(an)*R*.95,li=.92*Math.sqrt(Math.max(0,1-Math.pow(X/1.25,2)))*a;if(a<.03)continue;const d=Math.hypot(X-gx,Y-gy),fuori=Math.abs(Y)>li,ve=!fuori&&d>.62&&Math.abs(sin(Math.atan2(Y,X)*7+sin(d*9)))<.16&&d>.72;const cc=fuori?[.10,.07,.16]:d<.22+.05*p?[.01,.01,.02]:d<.50?c:ve?[.95,.22,.25]:[.93,.92,.96];if(fuori&&Math.abs(Y)>li+.17)continue;oc.put(x+X*r,y+Y*r,z0+.35*r*(1-R*R)+(d<.5?.05:0),r*(k==0?.074:.13)*1.12,...(Math.hypot(X-gx+.16,Y-gy-.18)<.09?[1,1,1]:cc),fuori?0:d<.22?0:d<.50?.7+.8*p:.12,0,1,.95)}});oc.fine();
    for(let i=0;i<500;i++)nu.put((hash(i)-.5)*8+sin(t*.6+i)*.2,(hash(i*3)-.5)*12,-2.2-2*hash(i*5),.18+.4*hash(i*7),.055,.045,.10,0,t*.2+i,i,.8);nu.fine();
    const k=cl(ap/8);punto(L,0,[0,.6,2.2],[.8+p*.6,1.4+p*.6,2.6],2.4);punto(L,1,[-2.4,2.6,2],[2*k,.8*k,1.8*k],2.4);punto(L,2,[2.4,-1.6,2],[.6*k,1.6*k,2.4*k],2.4);punto(L,3,[0,-3,2],[1.4*k,.6*k,2*k],2.2);luce(L,[.75,.78,.95],[.6,.5,1.6],[.14,.13,.20],[.09,.07,.13],[.005,.004,.014],.05,12);o.sfondo=[.004,.003,.012];
    giro(cam,mix(-.30,.30,b/2),mix(8.5,15.5,ss(.10,1.2,b)),mix(-.4,.5,b/2),[0,mix(.5,.15,ss(.1,1,b))],mix(-.14,.14,b/2));entra(cam,en,[0,.55,.9],[0,.55,0]);scossa(cam,t,.014*p);o.fuoco=Math.max(.5,cam.position.length()-.3);o.radiale=.05*p;taglio(o,b,en,[0,0,0],[.02,.10,.22]);o.su=mix(120,60,ss(.1,1,b))*(1-en);
  }}}

// ---------- l'amo con il cuore: abbocca
function amo(){
  const {S,L,cam,m,s,g}=nuova(),am=m('amo'),pe=m('pesce'),es=s(420),bo=s(700),al=s(700),ra=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1.0,pr=b>=q0,u=dopo(b,q0,5),f=(b-q0),su=inn(1.15,1.95,b,2)*7.5,sc=mix(3.2,.55,back(0,.35,b)),dy=sc+(pr?-.12*u+su:.10*sin(b*TAU*2)),X=.25+(pr?.10*sin(t*38)*(1-ss(1.3,1.8,b)):0);L.uTime.value=t;am.position.set(X-.35,dy,0);am.rotation.set(0,.15*sin(t*2)*(pr?0:1),pr?.10*sin(t*29):.05*sin(t*2));am.scale.setScalar(.78);
    const hx=X-.35-.02,hy=dy-.80;if(!pr)pixel(CUO,(i,j)=>{for(let q=0;q<2;q++)es.put(hx+i*.13*cos(t*1.6),hy+j*.13+.06,(q-.5)*.13+i*.13*sin(t*1.6),.13*(1+.12*p),...ROS,1.3+1.4*p,-t*1.6,0)});for(let i=0;i<90;i++)es.put(X-.35+.55+.0,dy+1.55+i*.085,0,.032,.8,.9,1,.5);es.fine();
    const av=inn(.35,q0,b,2);if(!pr){pe.position.set(mix(-4.2,X-1.45,ss(.15,.7,b)*.72+av*.28),hy-.05+.12*sin(b*TAU*2),0);pe.rotation.set(0,.22*sin(t*14)*.6,.10*sin(t*7))}else{pe.position.set(X-1.05+.25*ss(1.05,1.3,b),dy-1.0-.55*ss(1.05,1.3,b),0);pe.rotation.set(0,.30*sin(t*34),mix(.1,1.05,ss(1.05,1.3,b))+.10*sin(t*41))}pe.scale.setScalar(.95);
    for(let i=0;i<700;i++){const f_=(hash(i)+t*.35*(1+hash(i*3)))%1,sf=i<300;if(sf){const g_=(b-q0)*BAR,a=hash(i*5)*TAU,v=1+4*hash(i*7);bo.put(X-.5+cos(a)*v*g_*.7,hy+sin(a)*v*g_*.7+1.5*g_,.4+v*g_*.4,g_>0&&g_<1?(.05+.12*hash(i*9))*(1-g_):0,.75,.92,1,.7,i,i)}else bo.put((hash(i*5)-.5)*6+sin(f_*9+i)*.15,-5+f_*10,-2.5+hash(i*7)*4,.03+.07*hash(i*9),.6,.85,1,.45,i,i)}bo.fine();
    for(let k=0;k<14;k++)for(let j=0;j<50;j++){const q=j/50,h=1.6+2.2*hash(k*3);al.put((k-6.5)*.62+.35*sin(q*4+t*1.6+k)*q,-3.9+q*h,-2.2+1.6*hash(k*7),.17*(1-q*.6),.06,.34+.25*q,.30,.03+.2*q*(k%3==0?1:0),q*2+k,k)}al.fine();
    for(let i=0;i<900;i++){const k=i%6,q=Math.floor(i/6)/150;ra.put(-2.8+k*1.1+(q-.5)*-1.6+.12*sin(t+k),4.6-q*9,-4.2,.24,.10,.34,.55,(.30+.15*sin(t*1.4+k*2))*(1-q),.2,1,.6)}ra.fine();
    punto(L,0,[hx,hy,1.1],pr?[1,1.2,1.6]:[4+3*p,.9+p*.5,2.0+p],1.7);punto(L,1,[-2.2,3,2.4],[.6,2.2,3.2],3);punto(L,2,[2.6,-1,2.4],[.3,1.4,2.2],2.4);punto(L,3,[0,4.5,0],[.8,2.2,3.0],3.4);luce(L,[.95,1.15,1.25],[.4,1.2,2.2],[.11,.18,.26],[.05,.09,.14],[.004,.024,.048],.075,10);L.uKey.value.set(-.25,.9,.5).normalize();o.sfondo=[.003,.018,.038];
    giro(cam,mix(-.40,.35,b/2),mix(16,13.2,out(0,1,b))+1.0*ss(1.1,2,b),mix(-1.4,.6,b/2),[-.2,mix(-.15,.5,ss(1.1,1.9,b))],mix(.10,-.10,b/2));scossa(cam,t,.010*p+.14*u);o.fuoco=cam.position.length()-.2;o.radiale=.12*u;o.lampo=.3*dopo(b,q0,16);taglio(o,b,0,[.02,.10,.22],[0,0,0]);if(b>.5)o.lampoC=[.7,.95,1];o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,tunnel()],[6,9,slot()],[9,11,collo()],[11,13,notte()],[13,15,pecore()],[15,17,sega()],[17,19,occhi()],[19,21,amo()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
