// Scrocchiarsi le dita: non sono le ossa, e' una bolla. 170 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,dopo,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {scenetta,attore,linea,lastra,tubo,numero} from '../regista.js';
import {faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=170,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const OTT=[1,.66,.14],TUR=[.10,.95,.85],BIA=[.96,.97,.94],ROS=[1,.20,.14],ACQ=[.20,.70,.95],COR=[1,.36,.26];
const T={chiave:[1.1,1.1,1.0],bordo:[.2,1.4,1.3],amb:[.11,.16,.17],nebbia:[.004,.020,.026],sfondo:[.003,.013,.018],c:[1.6,1.3,1.0],x:[2.4,1.3,.5],y:[.3,1.9,1.8]};

const lui=attore(T,({s,m,te,busto,S})=>{busto().userData.busto=1;m('berretto',te);const pu=m('pugni',S),mu=s(1700),sc=s(700),po=s(120);
  for(let y=0;y<44;y++)for(let x=0;x<32;x++){const X=(x-15.5)*.38,Y=(y-21)*.34,o=Math.hypot((X+9)%2.6-1.3,(Y+9)%2.6-1.3);mu.put(X,Y,-3.9,.355,...(o<.75?[.06,.34,.40]:o<1.0?[.42,.28,.10]:[.05,.12,.15]),o<.75?.10:0,0,1,.9)}mu.fine();
  return (b,t,o,fin,p)=>{let e,rx=0,ry=0,rz=0,u=0,k=0;
    if(!fin){const A=[1.25,1.75,2.25];u=Math.max(...A.map(q=>dopo(b,q,7)));const te_=Math.max(...A.map(q=>b<q?ss(q-.4,q,b):0));k=ss(.25,.8,b)*(1-ss(2.85,3.15,b));e=faccia_(['furbo',.6],['sforzo',.7*te_],['felice',.8*u]);e.open=mix(.8,.35,te_);e.jaw=.14*u;e.gy=-.45*k;e.gx=.1;rz=.05*sin(b*PI)+.10*u*(b>1.7&&b<2.2?-1:1);rx=.06*te_;ry=.14-.2*ss(.5,3,b);
      pu.position.set(0,mix(-2.6,-.98,k)+.05*te_*sin(t*45)*.3,1.55);pu.rotation.set(-.25+.2*te_,0,.22*sin(b*PI*2)*te_-.25*u*(b>1.7&&b<2.2?-1:1));pu.scale.set(.62*(1-.10*te_+.08*u),.62,.62);pu.visible=k>.01;A.forEach((q,i)=>schegge(sc,110,(b-q)*BAR,[[-.15,.2,0][i],-.70,1.95],[OTT,BIA,TUR],{v:2.6,g:2,vita:.5,sz:.035,em:2,seme:i*50}))}
    else{const q=2.0,q1=b>q;u=dopo(b,q,5);k=ss(.9,1.5,b)*(1-ss(3.2,3.5,b)*0);e=faccia_(['felice',.9*(1-ss(2.3,2.6,b))],['paura',.45*ss(2.3,2.6,b)]);e.open=mix(.8,1,ss(2.3,2.6,b));e.gx=ss(2.3,2.5,b)*(Math.floor(b*3)%2?.8:-.8);e.jaw=.10+.15*u;rz=.06*sin(b*PI);ry=-.12+.05*b;const te_=b<q?ss(q-.5,q,b):0;pu.visible=k>.01;pu.position.set(0,mix(-2.6,-1.02,k),1.55);pu.rotation.set(-.2,0,.2*sin(b*PI*2)*te_+.25*u);pu.scale.setScalar(.62);schegge(sc,300,(b-q)*BAR,[0,-.72,1.95],[OTT,BIA,TUR],{v:3.2,g:2,vita:.6,sz:.04,em:2})}
    sc.fine();pulviscolo(po,120,t,[.5,1,.95]);po.fine();return {e,rx,ry,rz,u,zoom:.35*u}}},{iride:[.30,.18,.08],pelle:[.56,.30,.22],tuffo:[0,-.80,2.3],mira:[0,-.85,1.5]});

const osso=scenetta(T,({m,s})=>{const A=m('osso'),xx=s(900),pa=s(700);
  return (b,t,o,p)=>{const q0=.625,k=b>=q0?back(q0,q0+.2,b):0,u=dopo(b,q0,6);A.position.set(0,.15+.08*sin(b*PI*2),-.1);A.rotation.set(b*1.5,.3*sin(b*3)*(1-k),.5+b*PI*2*(1-ss(0,q0,b))*-1);A.scale.setScalar(1.05);const S=mix(3,1,Math.min(1,k));if(k>0)for(const e of [-1,1])for(let i=0;i<360;i++){const q=(i/12|0)/29-.5,c=i%4,l=(i/4|0)%3;xx.put((q*3.3*.72+((c&1)-.5)*.16-(c>>1)*.0)*S,.15+(e*q*3.3*.72+((c>>1)-.5)*.16)*S,.75+l*.12,.155*S,...ROS,.55+.6*u,.785,i)}xx.fine();for(let i=0;i<700;i++){const f=(hash(i)+t*.12)%1;pa.put((hash(i*3)-.5)*10,-5+f*10,-3-2*hash(i*5),.04+.05*hash(i*7),...TUR,.35,t+i,i)}pa.fine();return {u}}},{a:[.35,-.3],y:[.6,1.2],m:[0,.1,0],c:[OTT,ROS],ep:[0,.15,2.2],em:[0,.15,0]});

const fondo=scenetta(T,({m,s,g})=>{const G=g(),so=m('sottomarino',G),el=m('elica',G),bo=s(900),al=s(1700),pa=s(1500),lu=s(600);el.position.x=-1.72;
  return (b,t,o,p)=>{G.position.set(mix(-3.3,.15,out(0,1.1,b))+.1*sin(b*3),.25+.10*sin(b*PI),0);G.rotation.set(.05*sin(b*4),-.35+.12*b,.06*sin(b*PI+1));G.scale.setScalar(.98);el.rotation.x=t*16;for(let i=0;i<900;i++){const f=(hash(i)+t*.55)%1,pr=i%3;bo.put(pr?G.position.x-1.7-1.6*f+.2*sin(f*9+i):(hash(i*3)-.5)*8,pr?.2+1.6*f*f+.3*(hash(i*5)-.5):-3+f*8,(hash(i*7)-.5)*(pr?.8:5)-(pr?0:1),(.03+.08*hash(i*9))*(1-f*.5),.65,.95,1,.35,f*3,i)}bo.fine();
    for(let n=0;n<17;n++){const x=(n-8)*.55+.2*hash(n),z=-1.6-hash(n*3)*1.6,h=1.2+1.9*hash(n*5);for(let i=0;i<100;i++){const q=i/100;al.put(x+.25*sin(q*4+t*1.6+n)*q+((i%2)-.5)*.10*(1-q),-1.75+h*q,z,.12*(1-q*.6),...(n%3?[.06,.42,.30]:[.55,.22,.30]).map(v=>v*(.5+q)),.05,i*.3,i)}}al.fine();
    for(let i=0;i<600;i++){const q=i/600,r=.25+q*1.1,a=i*2.4;lu.put(G.position.x+1.5+q*3,.2+cos(a)*r*Math.sqrt(hash(i)),sin(a)*r*.5,.025,1,.9,.5,.6*(1-q))}lu.fine();piano(pa,-1.8,(i,j)=>[.30,.26,.16].map(v=>v*(.7+.5*hash(i*3+j*7))),{f:(x,z)=>.12*sin(x*2+z)});pa.fine();return {}}},{a:[-.3,.25],y:[1.0,.3],m:[0,.1,0],c:[ROS,ACQ],ep:[.4,.2,1.8],em:[.4,.2,0],lc:[1.2,1.6,1.7]});

const ventosa=scenetta(T,({m,s})=>{const ve=m('ventosa'),pa=s(2200),sc=s(600),on=s(700);
  return (b,t,o,p)=>{const q0=.875,sp=b>=q0,ti=b<q0?ss(.1,q0,b):0,f=(b-q0)*BAR,u=dopo(b,q0,5);ve.position.set(.0,.15+(sp?.25*sin(f*5)*Math.exp(-f):0),-.95+.20*ti+(sp?1.5*out(0,.3,b-q0):0)+.02*sin(t*60)*ti);ve.rotation.set(-.12,-.42+(sp?.25*sin(f*6)*Math.exp(-f*1.2):0),0);ve.scale.set(1.75*(1-.10*ti),1.75*(1-.10*ti),1.35*(1+.28*ti));
    for(let j=0;j<46;j++)for(let i=0;i<46;i++){const x=(i-22.5)*.2,y=(j-22.5)*.2,r=Math.hypot(x,y-.15),bu=(r<2?ti*.42*Math.pow(cos(r/2*PI/2),2):0)+(sp?.25*sin(r*6-f*22)*Math.exp(-f*3-r*.7):0),g=i%4==0||j%4==0;pa.put(x,y,-1.05+bu,.195,...(g?[.50,.52,.48]:[.08,.40,.42].map(v=>v*(.8+.4*hash((i>>2)*3+(j>>2)*7)))),0,0,1,.8)}pa.fine();
    schegge(sc,600,f,[0,.15,-.6],[BIA,TUR],{v:4.5,g:2,vita:.8,sz:.06,em:.7});sc.fine();for(let i=0;i<700;i++){const a=i*.618*TAU,r=i%3,R=1.4+((b*3+r/3)%1)*1.2;on.put(cos(a)*R,.15+sin(a)*R,-.45,.05*(1-((b*3+r/3)%1))*ti,...OTT,1)}on.fine();return {u,k:.01*ti}}},{a:[.45,.10],y:[1.0,.2],m:[0,.1,0],c:[ACQ,BIA],ep:[0,.15,1.2],em:[0,.15,-1]});

const bolla=scenetta(T,({m,s})=>{const pe=m('pescepalla'),sp=s(1700),on=s(1000),bo=s(600);
  return (b,t,o,p)=>{const q0=.5,k=b<q0?.0:back(q0,q0+.18,b),u=dopo(b,q0,5),K=mix(.52+.03*sin(t*9),1.18,k)*(1+.03*p*k),ry=-.75+.3*sin(b*2);pe.position.set(0,.2+.10*sin(b*PI*1.5),0);pe.rotation.set(.06*sin(b*5),ry,.08*sin(b*4));pe.scale.set(K*(k<.1?1.25:1),K,K);
    const Y=pe.position.y;for(let i=0;i<110;i++){const v=1-2*(i+.5)/110,a=i*2.39996,q=Math.sqrt(1-v*v),d=[cos(a)*q,v,sin(a)*q],c=cos(ry),z=sin(ry);if(d[0]>.72&&Math.abs(d[1])<.5)continue;const X=[d[0]*c+d[2]*z,d[1],-d[0]*z+d[2]*c];for(let j=0;j<9;j++){const r=.93*K+j*.045*cl(k);sp.put(X[0]*r,Y+X[1]*r,X[2]*r,.075*(1-j/10)*cl(k),...(j<3?[.9,.5,.12]:BIA),.1+.4*u,a,i)}}sp.fine();
    for(let i=0;i<1000;i++){const a=i/1000*TAU*4,f=cl((b-q0)*BAR/.7),l=i%4;on.put(cos(a)*(1+f*(3+l*.3)),Y+sin(a)*(1+f*(3+l*.3)),-.2,.10*(1-f)*(b>q0?1:0),...(l%2?TUR:BIA),1.6*(1-f))}on.fine();for(let i=0;i<600;i++){const f=(hash(i)+t*.4)%1;bo.put((hash(i*3)-.5)*8+.15*sin(f*9+i),-4+f*9,-2-2*hash(i*5),.04+.09*hash(i*7),.6,.95,1,.3,0,i)}bo.fine();return {u,lampo:.4*dopo(b,q0,12),lampoC:TUR}}},{a:[-.3,.3],y:[.2,.9],m:[0,.15,0],c:[BIA,OTT],ep:[0,.2,2.2],em:[0,.2,0],lc:[1.5,1.5,1.3]});

const attesa=scenetta(T,({m,s,g})=>{const G=g(),pm=m('parchimetro',G),nu=s(900),mo=s(700),st=s(1500);
  return (b,t,o,p)=>{G.position.set(0,.25,0);G.rotation.set(0,.25*sin(b*2),.03*sin(b*PI*4));G.scale.setScalar(1.02);const mi=Math.max(0,Math.round(20-20*ss(.5,1.8,b)));numero(String(mi).padStart(2,'0'),(x,y)=>{for(let i=0;i<4;i++){const X=x*.115+((i&1)-.5)*.056,Y=1.06+y*.082+((i>>1)-.5)*.04,a=G.rotation.y,Z=.36;nu.put(X*cos(a)+Z*sin(a),.25+Y*1.02,-X*sin(a)+Z*cos(a),.055,...(mi<1?TUR:OTT),1.5+.6*p)}});nu.fine();
    // moneta che entra
    const k=ss(.02,.45,b),mx=mix(2.4,0,k),my=.38+1.5*sin(k*PI),mz=mix(1.6,.38,k);if(k<1)for(let i=0;i<500;i++){const a=i*2.39996,r=.26*Math.sqrt(i/500),w=t*9*(1-k)+PI/2*k;mo.put(mx+cos(a)*r*cos(w),my+sin(a)*r,mz+cos(a)*r*sin(w)+(i%2-.5)*.05,.045,1,.80,.25,.25)}mo.fine();
    for(let j=0;j<50;j++)for(let i=0;i<30;i++)st.put((i-14.5)*.3,-1.85-(j<16?0:.12),4-j*.3,.29,...(j<16?[.24,.27,.28].map(v=>v*(.8+.3*hash((i>>1)*5+(j>>1)))):j==16?[.5,.5,.44]:[.07,.08,.09]),0,0,1);st.fine();return {}}},{a:[.3,-.3],y:[1.0,1.4],m:[0,.15,0],c:[OTT,TUR],ep:[0,1.25,1.5],em:[0,1.25,0]});

const coppa=scenetta(T,({m,s})=>{const co=m('coppa'),fa=s(900),cn=s(1500),pa=s(1500),mu=s(1200);
  return (b,t,o,p)=>{const q0=1.875,sp=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,4),n=Math.min(50,Math.floor(50*ss(.1,1.55,b)));co.visible=b>q0-.28;co.position.set(0,sp?-.10+.25*Math.abs(sin(f*5))*Math.exp(-f*3):mix(5.5,-.10,inn(q0-.28,q0,b,2)),0);co.rotation.set(0,b*1.2-1.9,0);co.scale.setScalar(1.05);
    // prima: i 50 anni si contano a stanghette
    for(let i=0;i<n;i++){const g=i/5|0,k=i%5,cx=(g%2?1:-1)*.85,cy=1.95-Math.floor(g/2)*.72,a=sp?cl(1-f*3):1;if(a<=0)continue;for(let j=0;j<12;j++){const q=j/11-.5;if(k<4)mu.put(cx+(k-1.5)*.27,cy+q*.52,sp?-f*3:0,.085*a,...BIA,.5+.8*dopo(b,.1+1.45*i/50,8));else mu.put(cx+q*1.35,cy+q*.42,(sp?-f*3:0)+.1,.085*a,...OTT,.9)}}mu.fine();
    if(sp)for(let i=0;i<1500;i++){const h=j=>hash(i*3.1+j),a=h(1)*TAU,v=2+4*h(2);cn.put(cos(a)*v*(1-Math.exp(-f*2.2)),1.2+(3+4*h(3))*(1-Math.exp(-f*2.4))*.8-1.3*f*f*(.5+h(4)),sin(a)*v*.5*(1-Math.exp(-f*2.2)),.05+.06*h(5),...[OTT,TUR,ROS,BIA][i%4],.5,t*6+i,i,.5)}cn.fine();
    for(let i=0;i<900;i++){const l=i%18,q=(i/18|0)/50,a=l/18*TAU+t*.35;fa.put(cos(a)*(1.4+q*4),.1+sin(a)*(1.4+q*4),-2.2,.13*(1-q*.5)*(sp?1:0),...(l%2?OTT:COR),.7*(1-q))}fa.fine();piano(pa,-1.75,(i,j)=>(i+j)%2?[.08,.24,.26]:[.05,.15,.17]);pa.fine();return {u,lampo:.5*dopo(b,q0,10),lampoC:OTT,dd:.6*ss(0,q0,b)}}},{D:3,a:[-.25,.30],d:[17.5,16],y:[.4,1.4],m:[0,.2,0],r:[.06,-.08],c:[TUR,OTT],ep:[0,.6,2],em:[0,.5,0]});

const trappola=scenetta(T,({m,s,g})=>{const G=g(),tr=m('trappola',G),h=g(G),mo=m('molla',h),fo=m('formaggio',G),sc=s(500),pa=s(1500);h.position.set(0,.17,0);fo.position.set(.95,.40,0);
  return (b,t,o,p)=>{const q0=.625,sp=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,5),k=sp?Math.min(1,f/.05):0;G.position.set(0,-.35+(sp?.8*Math.max(0,sin(f*6))*Math.exp(-f*2.2):0),0);G.rotation.set(.55+.1*sin(b*3),-.5+b*.25,.12*u*sin(t*30)+(b<q0?.01*sin(t*50)*b:0));G.scale.setScalar(1.12);h.rotation.z=mix(PI-.12,.10,k);fo.scale.set(1,sp?.45:1,1);fo.position.y=sp?.24:.40;schegge(sc,500,f,[.8,0,.3],[[1,.8,.2],BIA],{v:4.5,g:4,vita:.9,sz:.07,em:.5});sc.fine();piano(pa,-1.75,(i,j)=>[.34,.22,.12].map(v=>v*(.6+.4*hash((i>>1)*9)+.1*hash(i+j*5))));pa.fine();return {u}}},{a:[-.3,.3],y:[2.6,1.8],m:[0,-.1,0],c:[OTT,ROS],ep:[.4,.1,1.9],em:[.3,-.2,0]});

const gatto=scenetta(T,({m,s})=>{const ga=m('gatto'),on=s(900),fu=s(900),pa=s(1500);
  return (b,t,o,p)=>{const q0=.5,k=b>=q0?back(q0,q0+.15,b):0,u=dopo(b,q0,5),tr=.02*sin(t*55)*cl(k);ga.position.set(tr-.05,mix(-.28,.10,k)+.45*Math.max(0,sin(cl((b-q0)/.35)*PI)),0);ga.rotation.set(0,-.62+.15*sin(b*3),tr);ga.scale.set(mix(1.05,1.0,k),mix(.72,1.10,k),mix(.9,1.06,k));for(let i=0;i<900;i++){const l=i%3,q=((i/3|0)/300-.5)*1.5,R=.3+((t*2.4+l/3)%1)*1.8;on.put(1.0+cos(q)*R,.15+sin(q)*R,.95,.06*(1-(R-.3)/1.9)*cl(k),...ROS,1.2)}on.fine();for(let i=0;i<900;i++){const l=i%12,q=(i/12|0)/75,a=l/12*PI+.05;fu.put(-.1+cos(a)*(1.7+q*1.6),.2+sin(a)*(1.7+q*1.6),-.7,.11*(1-q)*cl(k)*(.5+.6*p),...(l%2?OTT:COR),1*(1-q))}fu.fine();piano(pa,-1.50,(i,j)=>(i>>1)%2?[.30,.10,.10]:[.10,.28,.28]);pa.fine();return {u}}},{a:[.3,-.3],y:[.9,.6],m:[0,.1,0],c:[ROS,[0,0,0]],ultima:1});

const R=[[0,4,lui,0],[4,6,osso],[6,8,fondo],[8,10,ventosa],[10,12,bolla],[12,14,attesa],[14,17,coppa],[17,19,trappola],[19,21,gatto],[21,25,lui,1]];
export const quadro=regia(R,BAR,BATTUTE);
export {lui,ventosa,bolla,coppa,gatto};
