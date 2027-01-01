// Il video sulla doccia gelata: l'allarme del corpo. 174 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,luce,scossa,taglio,dopo,nuova,giro,entra,pixel,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=174,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const AZ=[.30,.74,1],GHI=[.75,.94,1],COR=[1,.34,.22],ARA=[1,.58,.16],BLU=[.06,.14,.30],BIA=[1,1,1];
const base_=(L,o,k=1)=>{luce(L,[1.05*k,1.12*k,1.22*k],[.6*k,1.1*k,2.0*k],[.13,.16,.22],[.07,.09,.13],[.007,.016,.032],.05,12);L.uKey.value.set(-.5,.7,.65).normalize();o.sfondo=[.005,.012,.026]};
const neve=(s,n,t,v=1,R=9)=>{for(let i=0;i<n;i++){const f=(hash(i)+t*.10*v*(1+hash(i*3)))%1;s.put((hash(i*5)-.5)*R+.4*sin(t+i),5-10*f,-4+hash(i*7)*6,.025+.05*hash(i*9),.9,.97,1,.35,t+i,i)}};

function lui(){
  const {S,L,cam,m,s,g}=nuova(),col=g(),te=new Testa(L),ba=m('barba',te),sp=m('spalle',col),so=m('soffione'),mu=s(1700),ac=s(2600),va=s(900),gh=s(500,te),sc=s(900);col.add(te);col.position.set(0,-.80,-.15);te.position.set(0,.80,.15);sp.position.set(0,.80,.15);so.position.set(0,2.9,.55);so.rotation.set(.16,0,0);so.scale.setScalar(.62);
  for(let y=0;y<48;y++)for(let x=0;x<32;x++){const f=(x%4==0||y%4==0);mu.put((x-15.5)*.32,(y-23)*.30,-3.4-(f?.08:0),.30,...(f?[.03,.05,.07]:[.10,.23,.32].map(v=>v*(.8+.4*hash((x>>2)*7+(y>>2)*13)))),0,0,1,.9)}mu.fine();
  return {S,cam,L,upd(b,t,o,fin){const p=colpo(b);L.uTime.value=t;let e,rx,ry,rz,pos,mira,en=0,fr=0,br=0,ac_=1;
    if(!fin){ // doccia calda, beato; poi la manopola gira
      const sc_=ss(1.25,1.31,b);fr=sc_;br=sc_*(1-.3*ss(2.6,3.2,b));e=faccia_(['dorme',1],['felice',.55*(1-sc_)],['scossa',sc_],['urlo',sc_*(.5+.5*sin(t*9))*.5]);e.hair=0;e.open=b<1.25?.05:e.open;e.bl+=.06*(1-sc_);e.br+=.06*(1-sc_);e.jaw=b<1.25?.16+.12*Math.abs(sin(b*9)):mix(.5,.9,Math.abs(sin(t*6.5)))+.06*sin(t*50);e.eye=1+.24*sc_;e.gx=.2*sin(t*17)*sc_;
      rx=mix(-.20+.05*sin(b*5),.02,sc_);ry=mix(-.20+.16*sin(b*2.4),.06,sc_);rz=mix(.10*sin(b*4),0,sc_);en=inn(3.1,4,b,3);const vic=out(0,.55,b,4);pos=V(mix(-.5,mix(-.35,.25,ss(.5,3,b)),vic),mix(.1,-.05,vic),mix(2.9,mix(8.7,7.4,ss(.5,2.6,b))-1.0*back(1.25,1.4,b)*(1-ss(1.8,2.6,b)),vic));mira=V(0,mix(.1,-.05,vic),.3);o.fuoco=mix(pos.z-.9,1.2,en);o.radiale=.22*(1-out(0,.4,b))+.35*en+.15*dopo(b,1.25,5);o.aberr=.004+.012*sc_*p;o.lampo=.55*dopo(b,1.25,14);o.lampoC=[.6,.9,1];o.su=250*(1-en);
    }else{ // congelato, trema; poi fa il duro
      const du=ss(1.9,2.3,b),no=ss(3.0,3.15,b);fr=1;ac_=1-ss(.5,.9,b);br=1-.65*du+.5*no;e=faccia_(['paura',.7*(1-du)],['deciso',du],['furbo',du*.6*(1-no)],['sforzo',no*.8]);e.hair=0;e.eye=1+.10*(1-du);e.jaw=(1-du)*(.10+.12*Math.abs(sin(t*38)))+no*(.08+.10*Math.abs(sin(t*38)))+.05;e.gx=.2*sin(b*3);e.openL=-.5*ss(2.5,2.6,b)*(1-ss(2.85,2.95,b));
      rx=.06-.10*du;ry=-.16+.26*ss(0,3.6,b);rz=-.05*du;const z=mix(3.0,8.1,out(0,.8,b,4))-1.1*ss(1,4,b);pos=V(mix(.5,-.3,b/4),-.05,z);mira=V(0,-.05,.3);o.fuoco=z-.9;o.radiale=.35*(1-out(0,.3,b));o.lampo=.8*(1-ss(0,.14,b));o.lampoC=[0,0,0];o.su=250;o.ombra=1-ss(3.86,4,b);
    }
    const tr=.012*br;rx+=tr*sin(t*57);ry+=tr*1.3*sin(t*63);rz+=tr*sin(t*71);
    te.volto(e);const u=te.m[0].u;u.uIride.value.set(.20,.55,.85);u.uPelle.value.set(...[0,1,2].map(i=>mix([.80,.44,.36][i],[.42,.46,.66][i],fr*.75)));for(const x of [te.m[0],sp]){x.u.uTinta.value.set(.45,.62,1);x.u.uTintaK.value=fr*.24}ba.u.uTinta.value.set(.85,.95,1);ba.u.uTintaK.value=fr*(fin?.16:.10);ba.position.y=-.10*e.jaw;ba.scale.y=1+.10*e.jaw;col.rotation.set(rx,ry,rz);sp.rotation.set(-rx*.8,-ry*.6,-rz*.7);
    // acqua: calda e dorata, poi gelida e piena di schegge
    for(let i=0;i<2600;i++){const f=(t*(fr?2.3:1.6)+hash(i))%1,a=hash(i*3)*TAU,r=.85*Math.sqrt(hash(i*5)),x=cos(a)*r,z=.45+sin(a)*r*.8;let X=x,Y=2.75-f*f*2.2-f*2.6,Z=z;const T_=.92;if(Y<T_&&Math.hypot(x,z+.3)<.95){const k=(T_-Y)*.55,d=Math.hypot(x,z+.3)+.01;X=x+x/d*k*.9;Z=z+(z+.3)/d*k*.8;Y-=k*.2;if(Z>1.0&&Math.abs(X)<.62)X+=Math.sign(X||1)*.5}ac.put(X,Y,Z,(fr?.020+.018*hash(i*7):.026)*ac_*(Y<-2.8?0:1)*(fr&&Z>.55&&Math.abs(X)<.72&&i%5?0:1),...(fr?(i%4?AZ:BIA):i%3?[1,.80,.52]:[1,.95,.85]),fr?.35:.45,fr?i:0,0)}ac.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*.22)%1,a=hash(i*3)*TAU;const c=fr<.5;va.put(cos(a)*(1+1.4*f),-1.4+3.6*f,-.9+sin(a)*.9-(c?0:1),(.10+.14*hash(i*5))*sin(f*PI)*(c?.8:.35),...(c?[.55,.42,.34]:[.28,.42,.55]),.05,t*.5+i,i,.8)}va.fine();
    // ghiaccioli sulla barba e sulle sopracciglia
    for(let k=0;k<20;k++){const br_=k>13,q=br_?(k-13.5-3)/3:(k-6.5)/6.5,X=br_?(q<0?-1:1)*(.13+.28*Math.abs(q)):q*.52,Y=br_?.17:-.98-.34*Math.sqrt(Math.max(0,1-q*q)),l=(br_?.05:.10+.34*hash(k*3.7))*(fin?1:ss(1.5,3,b));for(let i=0;i<25;i++){const w=i/25;gh.put(X,Y-w*l,(br_?.90:.84)-.25*q*q,.045*(1-w*.85)*(l>.02?1:0),...GHI,.35+.3*p,0,0)}}gh.fine();
    schegge(sc,900,fin?0:(b-1.25)*BAR,[0,1.0,.5],[AZ,BIA,GHI],{v:5,g:3,vita:.9,sz:.08,em:1.5});sc.fine();
    const w=1-fr;punto(L,0,[-1.9,1.6,-1.4],[.5+2.4*w,1.3+.3*w,3.0*fr+.3],2.3);punto(L,1,[1.9,1.0,-1.4],[.5+2.2*w,1.2,2.6*fr+.3],2.2);punto(L,2,[0,2.0,1.6],[.6+1.8*w,1.3,2.6*fr+.6*w+p*fr],1.6);punto(L,3,[2.1,-.5,2],fr>.5?[1.5,.5,.35]:[1.2,.7,.4],1.8);luce(L,[1.15,1.08+.04*fr,.95+.3*fr],[.7+.7*w,1.1,.6+1.6*fr],[.14,.15,.18],[.08,.08,.10],[mix(.022,.006,fr),.014,mix(.012,.030,fr)],.03,8);L.uKey.value.set(-.45,.75,.7).normalize();o.sfondo=[mix(.018,.004,fr),.012,mix(.012,.026,fr)];
    cam.position.copy(pos);if(en>0){cam.position.lerp(V(.25,2.05,.72),en);mira.lerp(V(0,2.9,.55),ss(3.05,3.5,b))}cam.lookAt(mira);scossa(cam,t,.006*br+.004*p+.04*(fin?0:dopo(b,1.25,5)));
  }}}

// ---------- dentro il soffione: pioggia di ghiaccio verso la camera
function soffione(){
  const {S,L,cam,m,s}=nuova(40),so=m('soffione'),gh=s(2200),ac=s(1500),st=s(400);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.72,2,b);L.uTime.value=t;so.rotation.set(-PI*.5+.12*sin(b*3),0,0);so.rotation.order='ZXY';so.rotation.z=b*.9;so.position.set(0,.35,-2.2);so.scale.setScalar(1.35*(1+.03*p));
    for(let i=0;i<2200;i++){const f=(t*.85*(1+.4*hash(i*9))+hash(i))%1,a=hash(i*3)*TAU,r=1.9*Math.sqrt(hash(i*5)),k=1+1.5*f,Z=-1.9+f*12,gr=i%6==0;gh.put(cos(a)*r*k,.35+sin(a)*r*k,Z,(gr?.09+.11*hash(i*7):.035)*ss(0,.06,f)*(1-ss(.45,.64,f)),...(gr?GHI:i%2?AZ:BIA),gr?.08:.55,f*(gr?9:0)+i,i)}gh.fine();
    for(let i=0;i<1500;i++){const f=(t*1.7+hash(i))%1,a=hash(i*3)*TAU,r=1.8*Math.sqrt(hash(i*5))*(1+1.5*f);ac.put(cos(a)*r,.35+sin(a)*r,-1.9+f*12,.028,...AZ,1.2,0,0)}ac.fine();for(let i=0;i<400;i++){const a=hash(i)*TAU,r=4+5*hash(i*3);st.put(cos(a)*r,sin(a)*r*1.4,-6,.20+.3*hash(i*5),...BLU,0,t*.1+i,i)}st.fine();
    base_(L,o);punto(L,0,[-2.4,2,1],[.6,1.5+p,3.0],2.6);punto(L,1,[2.4,-1.4,1],[2.2,.7,.5],2.4);punto(L,2,[0,.3,1.2],[1.2+p,1.8+p,2.6+p],2);punto(L,3,[0,0,-4],[.4,1.4,3],3);
    cam.position.set(.7*sin(b*2),.1+.5*cos(b*1.7),mix(9.5,7.0,out(0,1.4,b)));cam.lookAt(0,.2,-2);cam.rotateZ(mix(-.35,.35,b/2));scossa(cam,t,.02+.02*p);o.fuoco=cam.position.z+1.6;o.radiale=.04+.06*p+.0;o.aberr=.005+.006*p;taglio(o,b,en,[.6,.9,1],COR);o.su=200*(1-en);
  }}}

// ---------- la fisarmonica che ansima
function fiato(){
  const {S,L,cam,m,s}=nuova(),A=m('fisa'),B_=m('fisa'),ma=s(3000),ar=s(1200),pa=s(1500);B_.scale.x=-1;
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b);L.uTime.value=t;let w;if(b<.5)w=mix(.15,1.25,out(.05,.4,b,3));else w=.55+.55*cos((b-.5)*TAU*4);const v=b<.5?0:-sin((b-.5)*TAU*4),W=.60+.88*w,bu=.35*sin(b*4);
    const X=q=>q*W,Y=q=>.25-.34*q*q*w+.05*sin(t*40)*0,an=q=>-.55*q*w;A.position.set(-W-.42,Y(1),0);A.rotation.set(0,.0,.35*w);B_.position.set(W+.42,Y(1),0);B_.rotation.set(0,0,-.35*w);A.scale.setScalar(1.12);B_.scale.set(-1.12,1.12,1.12);
    for(let k=0;k<20;k++){const q=(k/19)*2-1,pi=k%2,r=pi?1:.86,x=X(q),y=Y(q),a=an(q);for(let i=0;i<150;i++){const u=(i/150)*4,l=Math.floor(u),f=(u-l)*2-1;let yy=l==0?1.28:l==1?f*1.28:l==2?-1.28:-f*1.28,zz=l==0?f*.78:l==1?.78:l==2?-f*.78:-.78;yy*=r;zz*=r;ma.put(x-yy*sin(a),y+yy*cos(a),zz,.125,...(pi?[.95,.90,.84]:[.55,.07,.14]),pi?.03:0,0,1,pi?1:.55)}}ma.fine();
    for(let i=0;i<1200;i++){const f=(b*4+hash(i)*.5)%1,l=i%2?1:-1,a=(hash(i*3)-.5)*1.2,d=v>0?f:1-f,R=1.1+3*d;ar.put(l*(W*.2+R*.55*cos(a)),1.55+R*.55+.3*sin(a*3),sin(a)*R*.6,(.03+.06*hash(i*7))*sin(f*PI)*(b>.1?1:0),...(i%3?GHI:AZ),.7,f*4+i,i)}ar.fine();piano(pa,-1.75,(i,j)=>(i+j)%2?[.08,.15,.24]:[.05,.10,.17]);pa.fine();
    base_(L,o);punto(L,0,[-2.6,1.8,2.4],[.7,1.7+p,3.0],2.7);punto(L,1,[2.6,1,2.4],[2.8+p,1.0,.6],2.5);punto(L,2,[0,.2,2.4],[1.6,1.3,1.3],2);punto(L,3,[0,1,-2.6],[.4,1.4,3],3);
    giro(cam,mix(-.45,.42,b/2),mix(17.0,15.0,out(0,.9,b)),mix(1.8,.0,b/2),[0,.1],mix(.12,-.12,b/2));entra(cam,en,[0,.2,1.4],[0,.2,0]);scossa(cam,t,.012*p+.03*(b>.5?Math.abs(v):0));o.fuoco=Math.max(.7,cam.position.length()-.9);o.radiale=.05*Math.abs(v)*(b>.5?1:0);taglio(o,b,en,COR,COR);
  }}}

// ---------- la grancassa
function grancassa(){
  const {S,L,cam,m,s}=nuova(),ta=m('tamburo'),M=[m('mazza'),m('mazza')],on=s(1500),po=s(900),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.76,2,b);L.uTime.value=t;const fase=x=>x<.75?x*4:3+ (x-.75)*9,q=fase(b),u=Math.exp(-(q%1)*5),n=Math.floor(q);ta.position.set(0,.25,-.1*u);ta.scale.set(1+.05*u,1+.05*u,1-.05*u);ta.rotation.set(0,.06*sin(b*7),.03*u*(n%2?1:-1));ta.u.uEmis.value=.02+.06*u;
    M.forEach((x,k)=>{const l=k?1:-1,mio=n%2==k,h=mio?Math.exp(-(q%1)*4):.5-.5*cos((q%1)*PI);const pr=mio?1-h:0,z=mix(.95,2.3,mio?ss(0,.7,q%1):1-ss(.55,1,q%1)*.999);x.position.set(l*.95,-.55+.25*(z-.95),z);x.rotation.set(1.15,0,l*-.55);x.rotation.order='ZXY';x.scale.setScalar(1.25)});
    for(let k=0;k<3;k++){const f=((q%1)+k)/3,ok=n-k>=0;for(let i=0;i<500;i++){const a=i/500*TAU,r=1.8+3.6*f;on.put(cos(a)*r*(1+.05*sin(a*9+t*20)),.25+sin(a)*r,-.5-k*.2,.085*(1-f)*(ok?1:0),...(k%2?AZ:COR),1.7*(1-f),0,1)}}on.fine();
    for(let i=0;i<900;i++){const f=(q%1)*.9,a=hash(i+n*31)*TAU,v=.6+3.6*hash(i*3+n);po.put(cos(a)*v*(.4+f),.25+sin(a)*v*(.4+f)-f*f,.8+1.8*f*hash(i*5),(.025+.05*hash(i*7))*(1-f),...(i%3?GHI:COR),.7,f*9,i)}po.fine();piano(pa,-1.75,(i,j)=>j%3?[.07,.12,.20]:[.04,.07,.12],{f:(x,z)=>.10*u*sin(Math.hypot(x,z)*4-(q%1)*12)});pa.fine();
    base_(L,o);punto(L,0,[-2.4,2,2.6],[.8,1.7,3.0],2.7);punto(L,1,[2.4,.4,2.6],[2.2,.9,.6],2.5);punto(L,2,[0,.3,2.2],[1+.6*u,.8+.3*u,.9+.3*u],1.9);punto(L,3,[0,1,-2.6],[1.8*u+.4,1.2,2.8],3);
    giro(cam,mix(.50,-.40,b/2),mix(17,14.4,out(0,.9,b)),mix(-.6,1.6,b/2),[0,.15],mix(-.12,.12,b/2));entra(cam,en,[0,.25,1.6],[0,.25,0]);scossa(cam,t,.05*u);o.fuoco=Math.max(.7,cam.position.length()-.8);o.radiale=.025*u;o.aberr=.004+.006*u;taglio(o,b,en,COR,AZ);
  }}}

// ---------- saracinesche che si abbassano
function saracinesche(){
  const {S,L,cam,m,s}=nuova(),P=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)P.push([(c-1)*1.95,(r-1)*3.02+.1,r*3+c]);const NE=P.map(()=>m('negozio')),SA=P.map(()=>m('serranda')),mu=s(1400),ne=s(900),sc=s(1100),OR=[4,0,8,2,6,1,7,3,5];
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.8,2,b);L.uTime.value=t;let u=0,ch=0;P.forEach(([x,y,i],k)=>{const q=.25+OR.indexOf(i)*.14,f=b-q,d=f>0?1:inn(q-.14,q,b,2);u=Math.max(u,dopo(b,q,10));if(f>0)ch++;const bo=f>0?.06*Math.exp(-f*14)*Math.abs(cos(f*60)):0;NE[k].position.set(x,y,0);NE[k].u.uEmis.value=0;SA[k].position.set(x,y-.28+(1-d)*.97*1.0+bo,.24);SA[k].scale.set(1,Math.max(.02,d),1);SA[k].visible=d>.03;schegge(sc,120,f*BAR,[x,y-1.2,.5],[COR,ARA,GHI],{v:3,g:3,vita:.6,sz:.06,seme:k*40})});sc.fine();const a=1-ch/9;
    for(let j=0;j<40;j++)for(let i=0;i<35;i++)mu.put((i-17)*.30,(j-19.5)*.30,-.55,.29,...((j%3==0||(i+(j/3|0))%4==0)?[.04,.06,.09]:[.10,.15,.22]),0,0,1,.9);mu.fine();neve(ne,900,t,1.6);ne.fine();
    base_(L,o,mix(.55,1,a));const c=[2.8*a+.1,1.5*a+.1,.5*a+.1];punto(L,0,[-1.9,1.8,1.8],c,2.3);punto(L,1,[1.9,-1.8,1.8],c,2.3);punto(L,2,[0,0,2.0],[.4+2*a,.8+.6*a,2.2-1.6*a],2.2);punto(L,3,[0,4,2],[.4,1.2,2.8],3);
    giro(cam,mix(-.40,.36,b/2),mix(13.5,17.5,ss(0,1.6,b)),mix(-1.4,1.0,b/2),[0,.2],mix(.14,-.10,b/2));entra(cam,en,[0,.1,1.2],[0,.1,0]);scossa(cam,t,.010*p+.05*u);o.fuoco=Math.max(.7,cam.position.length()-.3);o.radiale=.05*u;taglio(o,b,en,AZ,[0,.02,.05]);
  }}}

// ---------- i pinguini attorno al fuoco
function pinguini(){
  const {S,L,cam,m,s}=nuova(),N=12,PI_=[...Array(N)].map(()=>m('pinguino')),fu=s(1000),le=s(300),pa=s(1500),ne=s(900),br=s(250);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),st=out(.05,.9,b,2);L.uTime.value=t;PI_.forEach((x,i)=>{const di=i>=5,n=di?7:5,k=di?i-5:i,a=(k/n)*TAU+(di?.45:.25)+.10*sin(b*2),R=mix(di?5.5:4.4,di?2.45:1.35,out(.02*i,.7+.03*i,b,2)),h=Math.abs(sin(b*TAU*2+i*1.3))*(.28*(1-st)+.05);x.position.set(cos(a)*R,-1.02+h+(di?.0:0),sin(a)*R*.95);x.rotation.set(0,Math.atan2(-cos(a),-sin(a))+.1*sin(t*3+i),.10*sin(b*TAU*2+i)*(1.2-st)+.02*sin(t*55+i));x.scale.setScalar(.72)});
    for(let i=0;i<1000;i++){const f=(hash(i)+t*1.5)%1,a=hash(i*3)*TAU,r=.50*(1-f)*Math.sqrt(hash(i*5));fu.put(cos(a)*r+.12*sin(t*7+f*5)*f,-1.55+f*1.9*(.7+.3*p),sin(a)*r,.17*(1-f)+.02,1,mix(.78,.20,f),mix(.22,.05,f),1.9,t*3+i,i)}fu.fine();for(let i=0;i<300;i++){const k=i%5,a=k/5*TAU,q=(i/5|0)/60-.5;le.put(cos(a)*q*1.3,-1.60+.12*(k%2),sin(a)*q*1.3,.14,.34,.18,.09,0,a,0)}le.fine();
    for(let i=0;i<250;i++){const f=(hash(i)+t*.7)%1;br.put((hash(i*3)-.5)*1.4*(1+f),-1+4*f,(hash(i*5)-.5)*1.2,.04*(1-f),...ARA,3*(1-f),i,i)}br.fine();piano(pa,-1.75,(i,j,x,z)=>{const r=Math.hypot(x,z);return r<1.2?[.35,.36,.40]:[.55,.68,.80].map(v=>v*(.75+.3*hash(i*3+j*7)))},{f:(x,z,i,j)=>.10*hash(i*7+j*3)});pa.fine();neve(ne,900,t,2.4,10);ne.fine();
    base_(L,o,.55);punto(L,0,[0,-.6,0],[6+1.5*p,2.9+p,.7],2.1);punto(L,1,[-2.8,2.4,2.4],[.5,1.3,2.8],3);punto(L,2,[2.8,1.8,2.4],[.5,1.1,2.4],2.8);punto(L,3,[0,-.2,2.4],[1.8,1.0,.5],1.8);
    giro(cam,mix(-.5,.5,b/2),mix(17,14.6,out(0,1.2,b)),mix(5.6,3.8,b/2),[0,-.55],mix(.08,-.08,b/2));entra(cam,en,[0,2.4,.8],[0,-1,0]);scossa(cam,t,.008*p);o.fuoco=Math.max(.7,cam.position.length()-1.2);taglio(o,b,en,[0,.02,.05],[1,.7,.3]);
  }}}

// ---------- il razzo della noradrenalina
function razzo(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),ra=m('razzo',G),fi=s(2200),fu=s(2400),st=s(900),pa=s(700),to=s(900);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=.875,on=ss(.35,q0,b),su=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,2.5),en=inn(2.8,3,b);L.uTime.value=t;const H=su?6*f*f+1.2*f:0,cam_=Math.max(0,H-1.2*Math.exp(-f)),tr=.035*on;G.position.set(sin(t*79)*tr+(su?.25*sin(b*4)*ss(1.2,2,b):0),su?H-.1:0,cos(t*83)*tr);G.rotation.set(0,b*1.1,su?.06*sin(b*4):0);const y0=su?H:0;
    for(let i=0;i<2200;i++){const w=(hash(i)+t*2.9)%1,a=hash(i*3)*TAU,L_=su?4.4:1.3*on,r=(.34+.45*w)*Math.sqrt(hash(i*5));fi.put(G.position.x+cos(a)*r,y0-1.75-w*L_,G.position.z+sin(a)*r,(.20*(1-w)+.03)*on,1,mix(.92,.22,Math.pow(w,.7)),mix(.65,.03,Math.pow(w,.5)),2.0*(1-w*.6),t*4+i,i)}fi.fine();
    for(let i=0;i<2400;i++){const te_=.35+hash(i)*1.2,g_=(b-te_)*BAR,a=hash(i*3)*TAU,v=1.2+4*hash(i*5),F=1-Math.exp(-Math.max(0,g_)*1.6);fu.put(cos(a)*v*F,-2.3+1.6*F*hash(i*7)+.3*sin(i),sin(a)*v*F,g_>0?(.14+.34*hash(i*9))*Math.min(1,g_*4):0,...[.62,.68,.76].map(k=>k*(.6+.4*hash(i*11))),0,i+t*.3,i,.85)}fu.fine();
    for(let i=0;i<900;i++){const Y=((hash(i)*26-cam_*1.0)%26+26)%26-13+cam_;st.put((hash(i*3)-.5)*17,Y,-8+3*hash(i*5),.04+.06*hash(i*7),.85,.95,1,1.2+.6*sin(t*3+i),0,0,1)}st.fine();for(let i=0;i<700;i++){const r=3.6*Math.sqrt((i+.5)/700),a=i*2.4;pa.put(cos(a)*r,-2.45,sin(a)*r,.24,...(r>2.9&&r<3.2?ARA:[.16,.20,.26]),0,a,0,.9)}pa.fine();
    for(let j=0;j<60;j++)for(let k=0;k<2;k++){const X=-1.9-k*.7,Y=-2.2+j*.13;to.put(X,Y,-.6,.13,...(j%8<4?COR:[.85,.87,.9]),.03);if(j%8==0)for(let i=0;i<5;i++)to.put(-1.9-i*.14,Y,-.6,.11,.6,.63,.68,.02)}to.fine();
    base_(L,o);const F=on*(su?1.3:1);punto(L,0,[0,y0-2.3,1.2],[5*F+p*F,2.6*F,.7*F],2.6);punto(L,1,[-2.4,y0+2,2.4],[.6,1.6,3.0],2.8);punto(L,2,[2.4,y0+.6,2.4],[1.4,1.5,1.9],2.5);punto(L,3,[0,y0,-2.4],[.4,1.4,3.0],3);
    const A=mix(-.55,.55,b/3),z=mix(17.5,15.5,ss(0,2.6,b));cam.position.set(sin(A)*z,mix(-.6,1.4,b/3)+cam_,cos(A)*z);cam.lookAt(0,-.15+cam_+(su?0:0),0);cam.rotateZ(.12*sin(b*2));if(en>0){cam.position.lerp(V(0,y0+.5,1.4),en)}scossa(cam,t,.008*p+.03*on+.14*u*(su?1:0));o.fuoco=su?Math.max(.8,z-.7)*(1-en)+.8*en:z-.7;o.radiale=.10*u+(su?.03:0);o.aberr=.004+.008*on;o.lampo=.45*dopo(b,q0,9);taglio(o,b,en,[1,.7,.3],BIA);if(b>.5&&en==0)o.lampoC=[1,.85,.6];
  }}}

// ---------- la dentiera a molla
function denti(){
  const {S,L,cam,m,s,g}=nuova(),G=g(),A=m('denti_su',G),B_=m('denti_giu',G),ch=m('chiave',G),pi=s(260,G),pa=s(1500),sc=s(600),ne=s(700);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),en=inn(1.78,2,b),q=(b*16)%1,ap=Math.abs(sin(b*16*PI)),u=Math.exp(-q*7);L.uTime.value=t;G.position.set(-.15+.22*sin(b*3.2),-.55+.16*Math.abs(sin(b*8*PI)),0);G.rotation.set(0,.35*sin(b*3.2)+.08*sin(t*50),.05*sin(t*47));G.scale.setScalar(.98);A.position.y=.06+.34*ap;A.rotation.x=-.20*ap;B_.position.y=-.06-.10*ap;B_.rotation.x=.05*ap;ch.position.set(1.72,.15,-.2);ch.rotation.set(t*9,0,0);ch.rotation.y=PI/2;ch.scale.setScalar(1.1);
    for(let k=0;k<2;k++)for(let i=0;i<130;i++){const r=.42*Math.sqrt((i+.5)/130),a=i*2.4;pi.put((k?1:-1)*.55+cos(a)*r,-.98-.10*(k==(Math.floor(b*16)%2)?1:0),.35+sin(a)*r*1.5,.10,...ARA,.03,a,0)}pi.fine();
    for(let i=0;i<600;i++){const f=q*.5+.5*hash(i)*q,a=hash(i*3+Math.floor(b*16))*TAU,v=1+2.5*hash(i*5);sc.put(G.position.x+cos(a)*v*(.5+f),-.5+sin(a)*v*f*.8,1.0+f,.05*(1-q)*(hash(i*7)),...(i%2?GHI:BIA),.9,f*9,i)}sc.fine();piano(pa,-1.75,(i,j)=>[.34,.46,.58].map(v=>v*(.6+.4*hash(i*5+j*3))),{f:(x,z,i,j)=>.03*hash(i+j)*sin(t*50+i)});pa.fine();neve(ne,700,t,1.8);ne.fine();
    base_(L,o);punto(L,0,[-2.4,1.8,2.6],[.8,1.7,3.0],2.7);punto(L,1,[2.4,.4,2.6],[2.8+p,1.0,.7],2.5);punto(L,2,[0,-.2,2.4],[1.2,1.3,1.5],2);punto(L,3,[0,1,-2.6],[.4,1.4,3],3);
    giro(cam,mix(-.45,.45,b/2),mix(14.5,12.6,out(0,.9,b)),mix(1.5,.0,b/2),[0,-.3],mix(.10,-.10,b/2));entra(cam,en,[G.position.x,-.5,1.5],[G.position.x,-.5,0]);scossa(cam,t,.018+.02*u);o.fuoco=Math.max(.7,cam.position.length()-1.2);o.radiale=.03*u;taglio(o,b,en,BIA,GHI);
  }}}

// ---------- il blocco di ghiaccio si rompe: dopo un po' ci si abitua
function ghiaccio(){
  const C=[[.963,-.554,.268],[.722,.562,1.08],[.937,1.087,-1.231],[-.163,-.039,-1.131],[-1.285,.86,1.257],[.74,-.479,.534],[-.522,.626,-.573],[.735,1.268,1.264],[.995,1.073,.541],[.142,1.1,-1.067],[-.338,.275,-.058],[.761,-.793,-1.138]],{S,L,cam,m,s}=nuova(),G=C.map((c,i)=>m('gh'+i)),so=s(900),ra=s(900),sc=s(1200),pa=s(1500);
  return {S,cam,L,upd(b,t,o){const p=colpo(b),q0=1,K=[.25,.5,.75],on=b>=q0,f=(b-q0)*BAR;let u=dopo(b,q0,4),cr=0;K.forEach(k=>{if(b>=k)cr+=.05;u=Math.max(u,.45*dopo(b,k,9))});L.uTime.value=t;const lu=on?1:.15+cr*3;
    G.forEach((x,i)=>{const c=V(...C[i]),n=c.clone().normalize(),F=on?4.6*(1-Math.exp(-f*1.5)):0;x.position.set(0,.15,0).addScaledVector(c,cr*(1+.3*sin(i))).addScaledVector(V(n.x*1.5,n.y*1.5,n.z*.25-.15),F*(.7+.5*hash(i*3)));if(on)x.position.y-=1.6*f*f;x.rotation.set(on?f*(hash(i)-.5)*5:0,on?f*(hash(i*5)-.5)*5:0,on?f*(hash(i*7)-.5)*4:0);x.scale.setScalar(1.05);x.u.uTinta.value.set(1,.55,.2);x.u.uTintaK.value=.12*lu*(on?.8:1)});
    palla(so,900,0,.15,0,(on?.95+.10*p:.60),(x,y,z,i)=>[1,mix(.42,.72,.5+.5*sin(x*6+t*3+y*5)),.12],1.25);so.fine();
    for(let i=0;i<900;i++){const k=i%12,a=k/12*TAU+t*.4,q=(i/12|0)/75,R=1.3+q*3.4;ra.put(cos(a)*R,.15+sin(a)*R,-.6,(.14*(1-q))*(on?1:0)*ss(0,.25,f),...ARA,1.6*(1-q),0,1)}ra.fine();schegge(sc,1200,f,[0,.15,.3],[GHI,BIA,AZ],{v:8,g:3,vita:1.2,sz:.12,em:.6});sc.fine();piano(pa,-1.9,(i,j)=>[.24,.36,.48].map(v=>v*(.6+.4*hash(i*5+j*3))));pa.fine();
    base_(L,o);punto(L,0,[0,.2,1.6],[3.5*lu+2*u,1.8*lu+u,.5*lu],2.4);punto(L,1,[-2.6,2,2.4],[.6,1.7,3.0],2.7);punto(L,2,[2.6,-.4,2.4],[.5,1.4,2.8],2.5);punto(L,3,[0,1,-2.6],[1.6*lu,1.2,2.4],3);if(on){o.sfondo=[.020,.012,.020];L.uFog.value.set(.026,.016,.024)}
    giro(cam,mix(.5,-.35,b/2),mix(16.5,14.4,out(0,.9,b))+1.2*ss(1,1.9,b),mix(2.2,.6,b/2),[0,.1],mix(-.12,.12,b/2));scossa(cam,t,.010*p+.14*u);o.fuoco=cam.position.length()-1;o.radiale=.11*u;o.aberr=.004+.010*u;o.lampo=.4*dopo(b,q0,12);taglio(o,b,0,GHI,[0,0,0]);if(b>.3)o.lampoC=[1,.85,.6];o.ombra=1-ss(1.9,2,b);
  }}}

const io=lui();
const R=[[0,4,io,0],[4,6,soffione()],[6,8,fiato()],[8,10,grancassa()],[10,12,saracinesche()],[12,14,pinguini()],[14,17,razzo()],[17,19,denti()],[19,21,ghiaccio()],[21,25,io,1]];
export const quadro=regia(R,BAR,BATTUTE);
