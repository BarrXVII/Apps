// Una notte in bianco: 24 ore senza dormire. 176 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,dopo,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {scenetta,attore,linea,lastra,tubo,numero} from '../regista.js';
import {faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=176,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const AMB=[1,.62,.12],PET=[.10,.75,.85],BIA=[.96,.97,1],ROS=[1,.14,.10],VER=[.2,1,.45],VIO=[.55,.35,1],RAM=[1,.42,.12];
const T={chiave:[1.15,1.0,.85],bordo:[.3,1.1,1.5],amb:[.13,.15,.18],nebbia:[.006,.016,.022],sfondo:[.004,.011,.016],c:[1.6,1.3,1.0],x:[2.6,1.3,.4],y:[.3,1.5,2.1]};

const lei=attore(T,({s,m,te,busto})=>{busto().userData.busto=1;m('occhiaie',te);m('mascherina',te);const mu=s(1700),ci=s(1600),po=s(120);
  return (b,t,o,fin,p)=>{let e,rx=0,ry=0,rz=0,u=0,alba;
    if(!fin){const cr=ss(1.0,1.75,b)*(1-ss(1.85,1.95,b)),sv=ss(1.85,1.95,b);e=faccia_(['sonno',.35],['dorme',cr],['scossa',.75*sv*(1-.5*ss(2.2,2.9,b))]);e.smile=-.2;e.open=mix(mix(.62,.05,cr),1.1,sv);e.jaw=.28*sv*(1-ss(2.1,2.6,b));e.gx=sv?.25*sin(b*9):.1;e.gy=-.1;rx=.34*cr;rz=.16*cr+.02*sin(b*6);ry=.12-.2*ss(1.9,3,b);u=dopo(b,1.88,5);alba=0}
    else{const k=ss(2.6,3.7,b),n=ss(1.0,1.3,b)*(1-ss(1.55,1.65,b));e=faccia_(['sveglio',.35],['dorme',Math.max(k,n)]);e.smile=-.25;e.open=mix(mix(.9,.06,n),.03,k);e.openL=b<2.6?-.18:0;e.jaw=.28*k;e.gx=.2*sin(b*2);rx=.20*n+.26*k;rz=.10*n+.24*k;ry=-.1;u=dopo(b,1.62,6);alba=1}
    // finestra con il cielo che passa da notte ad alba
    for(let y=0;y<44;y++)for(let x=0;x<36;x++){const X=(x-17.5)*.36,Y=(y-19)*.34,W=Math.abs(Math.abs(X)-.0)<3.0&&Y>-1.3&&Y<4.2,fr=W&&(Math.abs(((X+3)%1.5)-.0)<.18||Math.abs(((Y+1.3)%1.8))<.18);const st=hash(x*7+y*31)<.04;mu.put(X,Y,-3.9,.35,...(W?(fr?[.30,.20,.12]:alba?[mix(1,.35,cl((Y+1)/4)),mix(.50,.30,cl((Y+1)/4)),mix(.20,.50,cl((Y+1)/4))]:st?BIA:[.02,.05,.13]):[.05,.11,.13]),W&&!fr?(alba?.45:st?1.2:.25):0,0,1,.9)}mu.fine();
    if(!alba)palla(ci,800,1.35,1.6,-3.4,.40,(x,y,z,i)=>hash(i)<.14?[.8,.76,.6]:[1,.94,.74],.9);else palla(ci,800,-1.3,mix(.2,.9,ss(0,4,b)),-3.5,.48,[1,.66,.20],1.5);ci.fine();pulviscolo(po,120,t,[1,.8,.5]);po.fine();
    return {e,rx,ry,rz,u,zoom:.5*u}}},{iride:[.16,.48,.26],pelle:[.68,.40,.34],tuffo:[.275,.055,1.05],mira:[.275,.055,.2]});

const tetris=scenetta(T,({s})=>{const te=s(3000),bo=s(900);const F=[[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[1,1],[1,2]],[[0,0],[1,0],[2,0],[2,1]]],C=[AMB,PET,VIO,ROS,VER],W=9,H=13;
  // pila precalcolata
  const P=[],alt=Array(W).fill(0);for(let n=0;n<26;n++){const f=F[Math.floor(hash(n*5+2)*5)],w=Math.max(...f.map(q=>q[0]))+1;let be=0,by=99;for(let x=0;x<=W-w;x++){let y=0;for(const [a,c] of f)y=Math.max(y,alt[x+a]-c);if(y+hash(n*9+x)*.8<by){by=y+hash(n*9+x)*.8;be=x}}let y=0;for(const [a,c] of f)y=Math.max(y,alt[be+a]-c);for(const [a,c] of f)alt[be+a]=Math.max(alt[be+a],y+c+1);if(y<H)P.push({f,x:be,y,c:C[n%5]})}
  return (b,t,o,p)=>{const d=.275;P.forEach((q,n)=>{const q0=.05+n*1.6/P.length,k=cl((b-q0)/.16);if(b<q0)return;const y=q.y+(1-k)*(1-k)*9+(k>=1?0:0);for(const [a,c] of q.f){if(y+c>H+1)continue;for(let i=0;i<8;i++)te.put((q.x+a-(W-1)/2)*d+((i&1)-.5)*.13,-1.55+(y+c)*d+(((i>>1)&1)-.5)*.13,((i>>2)-.5)*.13,.128,...q.c.map(v=>v*(i&2?1:.72)),.18+.35*dopo(b,q0+.16,8),0,0)}});te.fine();
    const al=b>1.55&&sin(t*30)>0;for(let j=0;j<54;j++)for(const x of [-1.42,1.42])for(let z=0;z<2;z++)bo.put(x,-1.78+j*.075,z*.1-.05,.08,...(al?ROS:BIA.map(v=>v*.7)),al?1:.15);for(let i=0;i<39;i++)for(let z=0;z<2;z++)bo.put((i-19)*.075,-1.78,z*.1-.05,.08,...(al?ROS:BIA.map(v=>v*.7)),al?1:.15);bo.fine();return {k:b>1.55?.015:0}}},{a:[-.5,.4],y:[1.4,.4],m:[0,.1,0],c:[AMB,PET],ep:[0,.3,1.8],em:[0,.2,0]});

const filo=scenetta(T,({m,s,g})=>{const G=g(),R=g(G),ru=m('ruota',R),fo=m('forca',G),co=s(1300),sf=s(900);fo.position.y=0;
  return (b,t,o,p)=>{const w=sin(b*PI*2)*.28+.10*sin(b*PI*5),X=mix(-.9,.7,b/2)+.15*sin(b*6),sag=x=>-1.0-.14*(1-x*x/9)+.05*sin(t*7+x*3);G.position.set(X,sag(X)+.97,0);G.rotation.set(.12*sin(b*7),.45,w);R.rotation.z=-X*2.2;G.scale.setScalar(1.0);for(let i=0;i<1200;i++){const q=(i/6|0)/200,x=(q-.5)*7,a=(i%6)/6*TAU+q*60;co.put(x,sag(x)-.10+cos(a)*.055,sin(a)*.055,.065,...(i%6<2?[.95,.75,.45]:[.62,.42,.20]),.05,0,i)}co.fine();
    for(let i=0;i<900;i++){const f=(hash(i)+t*.35)%1,x=(hash(i*3)-.5)*9,z=-2-hash(i*5)*5;sf.put(x,-5+f*10,z,.07*(.3+hash(i*7)),1,.72,.2,.8,f*4,i)}sf.fine();return {}}},{a:[-.3,.3],y:[.2,1.4],m:[0,0,0],r:[.20,-.20],c:[PET,AMB],ep:[.7,.6,2.0],em:[.7,.3,0]});

const citta=scenetta(T,({s})=>{const ca=s(7600),st=s(200);const E=[];for(let z=0;z<5;z++)for(let x=-4;x<=4;x++)E.push({x:x*.66,z:-z*.85+1.2,h:5+Math.floor(hash(x*7+z*13+3)*9+z*1.1),s:hash(x*3+z*11)});
  return (b,t,o,p)=>{const B=E.map((e,i)=>{const q0=.35+e.s*1.25;return b<q0?1:(sin(t*70+i)>0&&b<q0+.07?.6:0)});E.forEach((e,n)=>{for(let j=0;j<e.h;j++)for(let i=0;i<5;i++)for(const l of [0,1]){const w=(i%2==1)&&j%2==1,x=e.x+(l?.25:(i-2)*.105),z=e.z+(l?.0-(i)*.105:.03),on=w&&hash(n*17+i*5+j*3+l)<.8?B[n]:0;ca.put(x,-1.7+j*.19,z,l?.10:.104,...(on?[1,.74,.28]:w?[.04,.06,.09]:[.10,.16,.20].map(v=>v*(.7+.6*e.s))),on*1.3,0,0,1.75)}});ca.fine();for(let i=0;i<200;i++)st.put((hash(i)-.5)*16,-1+hash(i*3)*9,-8,.05,...BIA,(.2+.8*ss(.8,1.8,b))*(.6+.4*sin(t*3+i)));st.fine();return {}}},{a:[-.55,.35],d:[15.5,13.6],y:[4.2,2.6],m:[0,.0,-.3],c:[AMB,[0,0,0]],ep:[0,.4,2.6],em:[0,.2,0],lc:[1,.8,.5]});

const cane=scenetta(T,({m,s,g})=>{const G=g(),ca=m('cane',G),ma=m('mandibola',G),on=s(1400),sc=s(600);ma.position.set(0,-.24,.50);
  return (b,t,o,p)=>{const A=[.25,.5,.75,1,1.25,1.5,1.75],k=Math.max(0,...A.map(q=>b>=q-.05&&b<q+.16?sin(cl((b-q+.05)/.21)*PI):0)),u=Math.max(0,...A.map(q=>dopo(b,q,9)));G.position.set(0,-.05+.12*k,.1+.5*k);G.rotation.set(-.22*k,.22*sin(b*3),.05*sin(t*30)*k);G.scale.setScalar(1.18+.10*k);ma.rotation.x=.16+.70*k;
    for(let i=0;i<1400;i++){const r=i%7,f=((b*4+r/7)%1),a=i*.618*TAU,R=.5+f*2.8;on.put(cos(a)*R,.05+sin(a)*R,1.0-f*1.5,.075*(1-f),...(i%2?ROS:AMB),1.3*(1-f),a,i)}on.fine();for(let i=0;i<90;i++){const f=(hash(i)+t*2.2)%1,a=hash(i*3)*TAU;sc.put(cos(a)*f*1.2,-.35-.9*f*f+sin(a)*f*.5,1.5+f*3*hash(i*5),.05*(1-f)*k,...BIA,.4)}sc.fine();return {u:u*.7}}},{a:[.3,-.3],y:[.2,.8],m:[0,.1,0],c:[ROS,AMB],ep:[0,-.1,2.4],em:[0,-.15,0]});

const trita=scenetta(T,({m,s})=>{const di=m('dischetto'),tr=m('trita'),st=s(3600),sc=s(400);
  return (b,t,o,p)=>{const k=ss(.2,1.7,b),vi=k>0&&k<1?.02:0;tr.position.set(vi*sin(t*80),.05,0);tr.scale.setScalar(1.05);di.position.set(vi*sin(t*60),mix(1.95,.05,k),0);di.rotation.set(0,0,vi*sin(t*50));di.scale.setScalar(1.02);
    for(let j=0;j<18;j++){const x=(j-8.5)*.10,l=k*1.55*(.85+.15*hash(j)),n=70;for(let i=0;i<n;i++){const q=i/n;if(q*1.7>l)break;const y=-.95-q*1.7,c=q*1.7;st.put(x+.10*sin(q*7+j+t*3)*q,y,.10*cos(q*6+j*2+t*2)*q,.085,...(Math.abs(j-8.5)<5.5&&(q*5%1)<.7?[.92,.93,.95]:[.14,.30,.85]),.05,0,i,.9)}}st.fine();
    for(let i=0;i<400;i++){const f=(hash(i)+t*1.5)%1,a=hash(i*3)*TAU;sc.put(cos(a)*(.2+1.3*f),.5+1.2*f-1.6*f*f,sin(a)*(.2+f),.05*(1-f)*(vi?1:0),...(i%2?PET:BIA),.6)}sc.fine();return {k:vi*.5}}},{a:[.4,-.35],y:[2.2,1.0],m:[0,-.05,0],c:[PET,BIA],ep:[0,.9,1.9],em:[0,.5,0]});

const bidone=scenetta(T,({m,s})=>{const bi=m('bidone'),cp=m('coperchio'),ri=s(3000),pa=s(1500),mo=s(400);const R_=(i)=>[[.55,.62,.20],[.72,.34,.16],[.35,.42,.52],[.80,.74,.60],[.30,.20,.34]][i%5];
  return (b,t,o,p)=>{const q0=1.875,q=ss(.2,q0,b),f=(b-q0)*BAR,sp=b>=q0,u=dopo(b,q0,3.5),vi=.03*q*q*(1-sp)*sin(t*50);bi.position.set(vi,-.55,0);bi.rotation.set(0,.3,vi+.10*u*sin(t*25));bi.scale.set(1.02+.06*q*(1-sp)+.03*p*q,1.02,1.02+.06*q*(1-sp));
    cp.position.set(sp?f*1.6:vi*2,sp?.50+5*f-4.5*f*f:.34+.20*q+.05*q*Math.abs(sin(t*23)),sp?f:0);cp.rotation.set(sp?f*7:.14*q*sin(t*19),.2,sp?-f*5:.20*q*sin(t*15));
    const N=46;for(let n=0;n<N;n++){const a=n*2.4,rr=.60*Math.sqrt(hash(n)),y0=-1.2+hash(n*3)*1.4;let x=cos(a)*rr,y=y0+.45*q,z=sin(a)*rr,ro=n;if(sp){const v=1.2+3*hash(n*5);x+=cos(a)*v*f;z+=sin(a)*v*f*.8+.3*f;y=y+(3.5+5*hash(n*7))*f-5.5*f*f;if(y<-1.55){y=-1.55+.1*hash(n)}ro=n+f*5}for(let i=0;i<56;i++){const c=i%8,l=i/8|0;ri.put(x+((c&1)-.5)*.17+cos(ro+l)*.05*l*.3,y+(((c>>1)&1)-.5)*.17+(l-3)*.05,z+((c>>2)-.5)*.17+sin(ro+l)*.05*l*.3,.115,...R_(n).map(v=>v*(.7+.5*hash(i))),.03,ro,i)}}ri.fine();
    for(let i=0;i<30;i++){const a=t*(3+hash(i)*3)+i,rr=.7+.9*hash(i*3);for(let k=0;k<8;k++)mo.put(cos(a)*rr+((k&1)-.5)*.05,.9+.6*sin(t*2+i)+((k>>1&1)-.5)*.05,sin(a)*rr+((k>>2)-.5)*.05,.06,.05,.08,.06,.05,a,k)}mo.fine();piano(pa,-1.78,(i,j)=>(i+j)%2?[.10,.20,.22]:[.07,.13,.15]);pa.fine();return {u,k:.012*q*(1-sp),dd:.8*q-.8*u,lampo:.35*dopo(b,q0,10),lampoC:AMB}}},{D:3,a:[-.4,.4],d:[17,15.3],y:[2.6,1.2],m:[0,.05,0],c:[VER,ROS],ep:[0,.6,2],em:[0,0,0]});

const semaforo=scenetta(T,({m,s})=>{const G=m('semaforo'),lu=s(1500),st=s(2600),ra=s(700);
  return (b,t,o,p)=>{const on=b<.35?2:b<.75?1:0,u=Math.max(dopo(b,.35,7),dopo(b,.75,5)),C=[ROS,AMB,VER],sw=.12*sin(b*4)*Math.exp(-b*.3);G.position.set(sw*.6,.35,0);G.rotation.set(0,.1*sin(b*2),sw);[.80,0,-.80].forEach((y,i)=>{for(let k=0;k<420;k++){const a=k*2.39996,r=Math.sqrt(k/420)*.29,X=cos(a)*r,Y=y+sin(a)*r,x=sw*.6+X*cos(sw)-Y*sin(sw),yy=.35+X*sin(sw)+Y*cos(sw);lu.put(x,yy,.34,.045,...(i==on?C[i]:C[i].map(v=>v*.10)),i==on?1.6+.9*p:.02)}});lu.fine();
    const c=C[on];for(let i=0;i<700;i++){const l=i%20,q=(i/20|0)/35,a=l/20*TAU+t*.3,R=.9+q*2.6;ra.put(cos(a)*R,.35+[.8,0,-.8][on]+sin(a)*R,-.7,.09*(1-q),...c,1.1*(1-q)*(.6+.4*p))}ra.fine();
    const v=b<.75?b*9:.75*9+2*(1-Math.exp(-(b-.75)*4));for(let j=0;j<52;j++)for(let i=0;i<24;i++){const x=(i-11.5)*.3,z=5-j*.34,mz=(j+Math.floor(v))%5;st.put(x,-1.8,z,.30,...(i>10&&i<13&&mz<3?[.95,.9,.75]:i==2||i==21?[.8,.8,.75]:[.075,.085,.095]),0,0,1)}st.fine();return {u:u*.6}}},{a:[-.25,.25],y:[-.2,.9],m:[0,.1,0],c:[VER,ROS],ep:[0,1.1,1.5],em:[0,1.1,0],lc:[1.3,1,.8]});

const luna=scenetta(T,({m,s,g})=>{const G=g(),lu=m('luna',G),be=m('berretto',G),st=s(900),nu=s(2600),ze=s(900);be.position.set(-.05,1.42,0);be.rotation.z=-.25;
  return (b,t,o,p)=>{const k=back(0,.6,b);G.position.set(.15,mix(3.4,.35,k)+.10*sin(b*PI),0);G.rotation.set(0,.25*sin(b*2),.14*sin(b*PI));G.scale.setScalar(1.02);lu.u.uEmis.value=.30;for(let n=0;n<7;n++){const x=(n-3)*.72+.2*sin(t*.8+n),y=-1.45+.22*(n%2)+.06*sin(t+n*2),R=.48+.16*hash(n*3);for(let i=0;i<370;i++){const v=1-2*(i+.5)/370,a=i*2.4,q=Math.sqrt(1-v*v);nu.put(x+cos(a)*q*R,y+v*R*.72,.2*(n%2)+sin(a)*q*R,.105,.42,.60,.74,.06,a,i)}}nu.fine();
    for(let z=0;z<3;z++){const f=(b*.9+z/3)%1,S=.055+.05*f,x0=-.25-f*.5+.2*sin(f*7),y0=.1+f*2.1;['#####','...#.','..#..','.#...','#####'].forEach((r,y)=>[...r].forEach((q,x)=>{if(q=='#')ze.put(x0+x*S-.9,y0+(2-y)*S,.7,S*1.05*(b>.5?1:0)*ss(1,.8,f),1,.86,.4,1.2)}))}ze.fine();for(let i=0;i<900;i++){const l=i%9,c=i/9|0,x=(hash(c)-.5)*9,y=(hash(c*3)-.45)*10,S=.05+.05*hash(c*7),w=.6+.4*sin(t*3+c);st.put(x+(l<5?(l-2)*S:0),y+(l<5?0:(l<7?l-7:l-6)*S),-3,S,1,.9,.6,.8*w)}st.fine();return {}}},{a:[.25,-.25],d:[17,15.5],y:[.2,.6],m:[0,.2,0],c:[BIA,[0,0,0]],ultima:1,lc:[1.7,1.5,1]});

const R=[[0,4,lei,0],[4,6,tetris],[6,8,filo],[8,10,citta],[10,12,cane],[12,14,trita],[14,17,bidone],[17,19,semaforo],[19,21,luna],[21,25,lei,1]];
export const quadro=regia(R,BAR,BATTUTE);
