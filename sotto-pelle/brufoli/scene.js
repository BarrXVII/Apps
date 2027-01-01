// Schiacciare un brufolo: tu premi, lui scende. 174 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,dopo,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {scenetta,attore,linea,lastra,tubo} from '../regista.js';
import {faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=174,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const ROS=[1,.14,.18],GIA=[1,.84,.22],LIM=[.68,1,.16],BIA=[1,.97,.90],VIO=[.55,.24,1],LAV=[1,.40,.06],PUS=[1,.93,.60],CAR=[.90,.40,.36];
const T={chiave:[1.15,1.0,1.05],bordo:[1.1,.5,1.8],amb:[.15,.11,.17],nebbia:[.018,.006,.024],sfondo:[.012,.004,.018],c:[1.6,1.2,1.1],x:[2.6,.9,.9],y:[1.1,.6,2.4]};

const lei=attore(T,({s,m,te,busto,g})=>{busto().userData.busto=1;m('fascia',te);const B=g(te),br=m('brufolo',B),d1=m('dito',te),d2=m('dito',te),mu=s(1700),sc=s(600),po=s(120);B.position.set(.43,-.20,.665);B.rotation.y=.62;
  for(let y=0;y<44;y++)for(let x=0;x<32;x++){const X=(x-15.5)*.38,Y=(y-21)*.34,k=Math.floor(x/2)+Math.floor(y/2);mu.put(X,Y,-3.9,.355,...(k%2?[.20,.09,.26]:[.13,.06,.19]),0,0,1,.9)}mu.fine();
  return (b,t,o,fin,p)=>{let e,rx=0,ry=0,rz=0,u=0,K=1;const q0=1.75;
    if(!fin){const ar=ss(.4,.95,b),pr=ss(1.0,q0,b)*(b<q0?1:0),vi=b>=q0?out(0,.35,b-q0):0;u=dopo(b,q0,4.5);e=faccia_(['deciso',.6*(1-vi)],['sforzo',.9*pr],['scossa',.75*vi*(1-.4*ss(2.3,3,b))]);e.open=mix(mix(.8,.55,pr),1.1,vi);e.openL=-.2*pr;e.gx=.55;e.gy=-.35;e.jaw=.04+.34*vi*(1-.6*ss(2.2,3,b));ry=-.30+.06*sin(b*3);rz=-.05;rx=.02;K=b<q0?1+.45*pr+.08*sin(t*30)*pr:1.15;
      const a=mix(1.5,0,ar)+1.9*vi,sq=.045*pr;[d1,d2].forEach((d,i)=>{const l=i?1:-1;d.visible=a<1.45;d.position.set(.45+l*(.24-sq)+l*a*.8,-.22+(i?-.05:.05)-a*.5,.80+(i?-.13:.07)+a*.3);d.rotation.set(-.35,l*(1.05),l*.35);d.scale.setScalar(.62)});schegge(sc,420,(b-q0)*BAR,[.46,-.18,.85],[PUS,PUS,ROS],{v:3.2,g:2.4,vita:.8,sz:.045,em:.7});te.m[0].u.uTintaK.value=0}
    else{const q=2.0,c=ss(1.9,2.1,b);d1.visible=d2.visible=false;u=dopo(b,2,5);K=mix(1.35,2.5,back(1.95,2.2,b))*(1+.10*p);e=faccia_(['felice',.5*(1-c)],['paura',.5*c]);e.open=mix(.8,1,c);e.gx=.5*c;e.gy=-.4*c;e.jaw=.06+.25*c;ry=-.32+.05*sin(b*2);rz=-.03}
    br.scale.set(K,K,K*1.1);br.u.uEmis.value=.10+.25*p*(K-1);sc.fine();pulviscolo(po,120,t,[1,.6,.9]);po.fine();return {e,rx,ry,rz,u,zoom:.5*u}}},{iride:[.24,.42,.20],pelle:[.72,.36,.32],tuffo:[.72,-.30,1.35],mira:[.45,-.20,.6],x:[-.2,.35]});

const vulcano=scenetta(T,({m,s})=>{const vu=m('vulcano'),ta=m('tappo'),fu=s(700),pa=s(1500),la=s(700);vu.position.y=-.65;vu.scale.setScalar(1.02);
  return (b,t,o,p)=>{const q=b/2,vi=.012+.03*q;vu.position.x=vi*sin(t*57);vu.scale.setScalar(1.02+.05*q*sin(b*PI*4)*sin(b*PI*4));ta.position.set(vi*2*sin(t*63),.38+.10*q+.12*Math.abs(sin(b*PI*2))*q,0);ta.rotation.set(.1*sin(t*21)*q,0,.14*sin(t*17)*q);ta.scale.setScalar(1.15);
    for(let i=0;i<700;i++){const f=(hash(i)+t*1.1)%1,a=hash(i*3)*TAU,v=.3+1.4*hash(i*5);fu.put(cos(a)*(.34+v*f*q),.35+1.5*f*q-(.9)*f*f,sin(a)*(.34+v*f*q),.09*(1-f)*(hash(i*9)<q*1.1?1:0),...(i%3?LAV:GIA),1.8*(1-f),f*8,i)}fu.fine();piano(pa,-1.75,(i,j)=>CAR.map(v=>v*(.42+.25*hash(i*3+j*7))),{f:(x,z)=>.10*sin(x*1.3)*cos(z*1.1)});pa.fine();return {k:vi*.5}}},{a:[-.4,.35],y:[2.4,1.2],m:[0,-.05,0],c:[ROS,LAV],ep:[0,.8,1.6],em:[0,.4,0],lc:[2.2,1.0,.6]});

const lava=scenetta(T,({m,s})=>{const la=m('lampada'),bl=s(3600),vt=s(1300);
  return (b,t,o,p)=>{la.position.set(0,.15,0);const C=[PUS,[.55,.85,.20],[1,.70,.66]];for(let n=0;n<9;n++){const f=(hash(n*3)+b*.34*(.6+.5*hash(n)))%1,y=-.55+1.75*Math.abs(((f*2)%2)-1),R=(.15+.15*hash(n*7))*(1+.15*sin(t*3+n)),w=.58-.24*(y+.6)/2,x=(w-R)*cos(n*2.4+b*.8)*.8,z=(w-R)*sin(n*2.4+b*.8)*.8;palla(bl,400,x,.15+y,z,R,C[n%3],.35+.2*p,1+.35*sin(t*2+n*2))}bl.fine();
    for(let i=0;i<1300;i++){const q=(i/26|0)/50,a=(i%26)/26*TAU+q*2,w=.66-.28*q;vt.put(cos(a)*w,-.60+q*2.1,sin(a)*w,i%4?.018:.032,.85,.75,1,.35,0,a)}vt.fine();return {}}},{a:[-.5,.5],y:[.8,.4],m:[0,.15,0],c:[LAV,VIO],ep:[0,.3,1.7],em:[0,.25,0],lc:[1.9,1.6,1.0]});

const pressa=scenetta(T,({m,s})=>{const tu=m('tubetto'),pr=s(4200),pu=s(2600);
  return (b,t,o,p)=>{const q0=.5,k=b<q0?inn(0,1,b/q0,2)*.55:.55+.45*out(0,1.2,b-q0),u=dopo(b,q0,5),G=mix(1.75,.46,k);tu.position.set(0,.35,0);tu.rotation.y=PI/2*0;tu.scale.set(mix(1,.50,k),mix(1,1.12,k),1.2);
    for(const l of [-1,1]){const X=l*(G*.5+.30);for(let z=0;z<7;z++)for(let y=0;y<15;y++)for(const e of [0,1]){const x=X+l*(e*.42-.2);pr.put(x,-.60+y*.14,(z-3)*.14,.14,...(y%7<2?GIA:[.34,.34,.44]).map(v=>v*(e?.6:1)),.02)}for(let i=0;i<220;i++){const q=(i/10|0)/22,a=(i%10)/10*TAU;pr.put(X+l*(.3+q*2.6),.38+cos(a)*.17,sin(a)*.17,.115,.72,.76,.84,.04,a,i)}}pr.fine();
    const S=b>q0?Math.min(1,(b-q0)*2.2):0;for(let i=0;i<2600;i++){const su=i%2,f=(i/2|0)/1300,l=f*S;const a=i*2.4,r=.10+.05*sin(f*40)+(su?.05*f:.08*f);if(su)pu.put(.0+cos(a)*r+.18*sin(l*6-t*8)*l,1.50+l*1.5,sin(a)*r,.085*(f<S+.01?1:0)*(S>0?1:0),...PUS,.25,a,i);else pu.put(cos(a)*r+.14*sin(l*7+t*7)*l,-.95-l*1.4,sin(a)*r,.085*(S>0?1:0),...(i%5?PUS:ROS),.22,a,i)}pu.fine();return {u,k:.01*k}}},{a:[.35,-.3],y:[1.6,.6],m:[0,.15,0],c:[VIO,PUS],ep:[0,-.9,1.7],em:[0,-1.4,0]});

const talpa=scenetta(T,({m,s})=>{const ta=m('talpa'),te=s(5200),sc=s(700);ta.scale.setScalar(.92);
  return (b,t,o,p)=>{const k=ss(.1,1.8,b),y=mix(1.55,-.55,k),x=.28*sin(k*7);ta.position.set(x,y,.15);ta.rotation.set(-.10+.1*sin(t*24),.25*sin(b*6),.16*sin(t*16)+.15*cos(k*7));
    const st=[[.98,.70,.56],[.95,.46,.42],[.80,.22,.26],[.62,.12,.20],[.40,.07,.16]];for(let j=0;j<52;j++)for(let i=0;i<42;i++){const X=(i-20.5)*.17,Y=1.75-j*.17,q=cl((1.55-Y)/2.1),tx=.28*sin(q*7),sc_=Math.abs(X-tx)<.70+.06*hash(i*3+j)&&Y>y-.75,L=Math.min(4,Math.max(0,Math.floor((1.75-Y)/1.25+.18*sin(X*3))));if(Y>1.5+.10*sin(X*3))continue;te.put(X,Y,sc_?-.75:.30+.05*hash(i+j*3),.165,...(sc_?st[L].map(v=>v*.30):st[L]),sc_?.0:.03,0,1,.9);if(sc_&&i%2==0)te.put(X,Y,-.5-.2*hash(i*j),.10,...PUS,.25,i,j)}te.fine();
    for(let i=0;i<700;i++){const f=(hash(i)+t*1.8)%1,a=hash(i*3)*TAU;sc.put(x+cos(a)*(.3+1.0*f),y-.85+1.5*f-1.2*f*f,.5+Math.abs(sin(a))*(.3+f),.07*(1-f),...(i%3?CAR:PUS),.15,f*7,i)}sc.fine();return {k:.014}}},{a:[-.25,.25],y:[1.2,-.4],m:[0,-.05,0],c:[PUS,ROS],ep:[.1,-.8,2],em:[0,-1.2,0],lc:[1.9,1.4,1.1]});

const nido=scenetta(T,({m,s,g})=>{const G=g(),ni=m('nido',G),ve=[...Array(34)].map(()=>m('vespa')),al=s(1700),ra=s(900);
  return (b,t,o,p)=>{const q0=.5,u=dopo(b,q0,5),K=ss(0,q0,b);G.position.set(.05*u*sin(t*40),.25,0);G.rotation.set(.06*sin(b*5),b*.3-.3,.10*sin(b*PI*2)+.14*u*sin(t*30));G.scale.setScalar(1+.25*ss(q0,2,b)+.03*p);ni.u.uTinta.value.set(1,.12,.10);ni.u.uTintaK.value=.55*ss(q0,1.8,b);ni.u.uEmis.value=.25*ss(q0,1.8,b)*(.5+.5*p);
    ve.forEach((v,i)=>{const h=j=>hash(i*5.1+j),n=b<q0?(i<4?1:0):cl((b-q0)*3-h(1)*.8+.3);v.visible=n>0;const a=t*(2.4+2*h(2))*(i%2?1:-1)+h(3)*TAU,R=mix(.9,1.5+1.5*h(4),n),y=.25+(h(5)-.5)*3.6*n+.25*sin(t*5+i),x=cos(a)*R,z=sin(a)*R;v.position.set(x,y,z);v.rotation.set(0,-a-(i%2?PI/2:-PI/2),.2*sin(t*9+i));v.scale.setScalar(1.05);if(n>0)for(const e of [-1,1])for(let k=0;k<8;k++){const q=k/8,f=Math.abs(sin(t*60+i));al.put(x-sin(a)*0,y+.10+q*.22*(.3+f),z,.06*(1-q*.5),.85,.92,1,.4,0,k);al.put(x+cos(a+1.57)*e*q*.2,y+.12+q*.10*f,z+sin(a+1.57)*e*q*.2,.055,.85,.92,1,.4,0,k)}});al.fine();
    for(let i=0;i<900;i++){const l=i%18,q=(i/18|0)/50,a=l/18*TAU+t*.3;ra.put(cos(a)*(1.9+q*3),.25+sin(a)*(1.9+q*3),-1.9,.12*(1-q)*ss(q0,1.2,b),...(l%2?ROS:LAV),1.1*(1-q)*(.5+.5*p))}ra.fine();punto;return {u,k:.008*ss(q0,2,b)}}},{a:[.3,-.3],y:[.4,1.0],m:[0,.15,0],c:[ROS,GIA],ep:[0,.1,1.9],em:[.05,-.1,0]});

const meteora=scenetta(T,({s})=>{const te=s(3400),me=s(1900),co=s(1100),st=s(200),de=s(900);
  return (b,t,o,p)=>{const q0=1.875,k=cl(b/q0),e=Math.pow(k,1.7),sp=b>=q0,f=(b-q0)*BAR,u=dopo(b,q0,3),X=mix(2.9,0,e),Y=mix(4.3,-1.0,e),Z=mix(-3.5,0,e),R=.62;
    if(!sp){palla(me,800,X,Y,Z,R,(x,y,z,i)=>hash(i)<.3?[.20,.08,.07]:[.48,.20,.14],.25);for(let i=0;i<1100;i++){const q=hash(i),a=hash(i*3)*TAU,r=R*(1.15-q*.7)*Math.sqrt(hash(i*5)),w=(q*2.4+.1*sin(t*30+i));co.put(X+w*.50+cos(a)*r,Y+w*.95+sin(a)*r*.6,Z-w*.5,.16*(1-q*.8),...(q<.3?GIA:q<.6?LAV:ROS),1.9*(1-q*.7),t*5+i,i)}}me.fine();co.fine();
    schegge(de,900,f,[0,-1.1,0],[CAR,LAV,[.6,.2,.2]],{v:5.5,g:5,vita:1.5,sz:.13,em:.5,su:1});de.fine();const C=sp?Math.min(1,f*9):0;for(let j=0;j<58;j++)for(let i=0;i<58;i++){const x=(i-28.5)*.17,z=(j-32)*.17,r=Math.hypot(x,z),cr=r<1.15?-.75*Math.pow(1-r/1.15,.7):r<1.75?.30*sin((r-1.15)/.6*PI):0,on=sp?.20*sin(r*5-f*14)*Math.exp(-f*2.4-r*.35):0;te.put(x,-1.3+.05*sin(x*2)*cos(z*2)+C*cr+on,z,.168,...(C&&r<1.15?[.50,.12,.16]:C&&r<1.75?[.72,.24,.24]:[.96,.66,.52].map(v=>v*(.80+.18*hash(i*3+j)))),C&&r<.8?.35*Math.exp(-f*.6):0,0,1,.9)}te.fine();for(let i=0;i<200;i++)st.put((hash(i)-.5)*15,-1+hash(i*3)*9,-9,.06,...BIA,.6+.4*sin(t*3+i));st.fine();
    return {u,lampo:.8*dopo(b,q0,7),lampoC:LAV,k:.012*(sp?0:k),dd:.8*ss(q0,3,b)}}},{D:3,a:[-.35,.3],d:[17,15.5],y:[1.6,5.2],m:[0,.0,0],r:[.10,-.06],c:[GIA,ROS],ep:[0,.6,2],em:[0,-1,0],lc:[1.6,1.1,.9]});

const cartello=scenetta(T,({m,s})=>{const ca=m('cartello'),fu=s(900),pi=s(900),pa=s(1500);
  return (b,t,o,p)=>{const Q=[.625,1.25],u=Math.max(...Q.map(q=>dopo(b,q,6))),k=back(0,.3,b);ca.position.set(0,mix(-3,.35,k),0);ca.rotation.set(0,.2*sin(b*2),.05*sin(b*PI*4)+.06*u*sin(t*40));ca.scale.setScalar(1.05);ca.u.uEmis.value=.10+.6*u;
    Q.forEach((q,n)=>{const a=dopo(b,q,7);if(a>.03){let x=(n?1:-1)*2.2,y=4.6;const X1=(n?.35:-.35),Y1=.9;for(let j=0;j<9;j++){const f=(j+1)/9,nx=mix((n?1:-1)*2.2,X1,f)+(j<8?(hash(j*7+n*3+Math.floor(t*24))-.5)*.8:0),ny=mix(4.6,Y1,f);linea(fu,[x,y,.4],[nx,ny,.4],22,.09*a+.02,[1,.95,.75],2.6*a);x=nx;y=ny}}});fu.fine();for(let i=0;i<900;i++){const f=(hash(i)+t*1.6)%1;pi.put((hash(i*3)-.5)*9+f*.6,5-f*8,(hash(i*5)-.5)*5-1,.035,.55,.50,.95,.35,0,0,4)}pi.fine();piano(pa,-1.75,(i,j)=>[.17,.10,.22].map(v=>v*(.7+.6*hash(i+j*7))));pa.fine();return {u,lampo:.45*Math.max(...Q.map(q=>dopo(b,q,12))),lampoC:[.9,.85,1]}}},{a:[.25,-.25],y:[.2,1.0],m:[0,.15,0],c:[ROS,GIA],ep:[0,.6,1.6],em:[0,.4,0]});

const cerotto=scenetta(T,({m,s})=>{const ce=m('cerotto'),pe=s(3600),br=s(900),cu=s(700);
  return (b,t,o,p)=>{const q0=.625,k=b<q0?inn(.1,q0,b,2):1,u=dopo(b,q0,6),sg=b<q0?1:.45;for(let j=0;j<60;j++)for(let i=0;i<56;i++){const x=(i-27.5)*.15,y=(j-29.5)*.15+.1,r=Math.hypot(x,y-.2),z=-.6+.5*Math.exp(-r*r*2.2)*sg+.10*sin(r*6-(b-q0)*26)*u;pe.put(x,y,z,.148,...[.95,.66,.52].map((v,c)=>v*(.86+.12*hash(i*3+j*5))*(c?1-.45*Math.exp(-r*r*1.6)*(b<q0?1:mix(1,.2,ss(q0,1.8,b))):1)),.02,0,1,.9)}pe.fine();
    if(b<q0)palla(br,500,0,.2,-.02,.36,(x,y,z)=>z>.72?PUS:[.95,.20,.18],.15+.2*p);br.fine();ce.position.set(mix(2.4,0,k),mix(2.6,.2,k),mix(3.2,.18,k));ce.rotation.set(mix(-.8,0,k),mix(.9,0,k),mix(1.6,-.42,k)+.05*u*sin(t*40));ce.scale.setScalar(1.12+.10*u);
    for(let n=0;n<7;n++){const f=cl((b-q0)*.9-n*.07),a=n/7*TAU+.3,R=1.1+1.5*f,S=.075*sin(f*PI);if(f<=0||f>=1)continue;['.#.#.','#####','#####','.###.','..#..'].forEach((r,y)=>[...r].forEach((q,x)=>{if(q=='#')cu.put(cos(a)*R+(x-2)*S,.2+sin(a)*R+(2-y)*S,.9,S*1.05,...(n%2?LIM:[1,.45,.7]),.8)}))}cu.fine();return {u}}},{a:[-.3,.3],y:[.8,.2],m:[0,.1,0],c:[VIO,[0,0,0]],ultima:1,lc:[1.8,1.5,1.3]});

const R=[[0,4,lei,0],[4,6,vulcano],[6,8,lava],[8,10,pressa],[10,12,talpa],[12,14,nido],[14,17,meteora],[17,19,cartello],[19,21,cerotto],[21,25,lei,1]];
export const quadro=regia(R,BAR,BATTUTE);
