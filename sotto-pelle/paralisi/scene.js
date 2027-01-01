// La paralisi nel sonno: la mente e' sveglia, il corpo no. 168 bpm, tempo in battute.
import {THREE,cl,mix,ss,out,inn,back,hash,trama,TAU,PI,V,colpo,sin,cos,punto,dopo,schegge,pulviscolo,regia,piano,palla} from '../comuni.js';
import {scenetta,attore,linea,lastra,tubo} from '../regista.js';
import {faccia_} from '../caffe/attori.js';
trama.value=1;
export const BPM=168,BAR=240/BPM,BATTUTE=25,DURATA=BATTUTE*BAR;
const ROS=[1,.08,.10],IND=[.34,.34,1],BIA=[.92,.94,1],GIA=[1,.76,.24],NER=[.012,.012,.02],CIA=[.45,.85,1];
const T={chiave:[.85,.92,1.25],bordo:[1.5,.35,.6],amb:[.11,.12,.22],nebbia:[.008,.008,.026],sfondo:[.005,.005,.018],c:[1.3,1.3,1.7],x:[2.2,.5,.7],y:[.5,.7,2.6]};
const su=(x)=>{x.userData.busto=1;return x};

const lui=attore(T,({s,te,busto,L})=>{su(busto());const le=s(2600),di=s(2600),po=s(120);
  for(let y=0;y<52;y++)for(let x=0;x<44;x++){const X=(x-21.5)*.24,Y=(y-25)*.22,z=-1.9+.16*sin(X*2.2+Y*1.3)+.10*sin(Y*4-X)+.5*Math.exp(-(X*X+(Y-.2)*(Y-.2))*.35)*-1;le.put(X,Y,z,.235,...((y%9)<1?[.20,.22,.46]:[.34,.38,.62].map(v=>v*.55)),0,0,1,.9)}le.fine();
  return (b,t,o,fin,p)=>{let e,rx=0,ry=0,rz=0,u=0,ma=0;
    if(!fin){const sv=ss(1.2,1.35,b),lo=ss(2.3,2.5,b);e=faccia_(['dorme',1-sv],['sveglio',sv]);if(!sv){e.jaw=.10+.10*sin(b*5);e.open=.03}else{e.smile=-.1;e.jaw=0;e.open=mix(.1,1,ss(1.2,1.3,b));const g=Math.floor(b*4);e.gx=lo?-.5+.1*sin(t*9):[.9,-.9,.8,-.8][g%4];e.gy=lo?.75:[.2,-.2,.5,0][g%4];e.eye=1+.14*lo;e.pup=mix(.04,.028,lo)}rz=.03;ry=-.05;u=Math.max(dopo(b,1.25,5),dopo(b,2.4,5));ma=ss(2.3,3.3,b)*.55}
    else{const g=Math.floor(b*4);e=faccia_(['paura',.35],['sveglio',.6]);e.jaw=.02;e.smile=-.2;e.open=1;e.gx=b<2?[.7,-.7][g%2]:.2*sin(t*8);e.gy=b<2?0:.8;e.eye=1.14;e.pup=.028;rz=-.02;ry=.04;ma=mix(.15,1,ss(0,3.6,b));u=dopo(b,2.25,5)}
    // dita nere e lunghe che scendono dai bordi
    if(ma>0)for(let k=0;k<8;k++){const l=k<4?-1:1,i=k%4,w=sin(t*2.2+k*1.7)*.06,x0=l*1.42,y0=.55-i*.34,L_=ma*(.86+.14*sin(i*2+1));tubo(di,q=>[x0-l*q*L_+w*q,y0+.22*sin(q*2.4)-.18*q*q*(1+i*.5),.85+.45*sin(q*2.8)*ma],{n:46,j:7,r:q=>.075*(1-q*.66)+(Math.abs(q-.5)<.05?.02:0),c:NER})}di.fine();
    pulviscolo(po,120,t,[.5,.55,1]);po.fine();punto(L,0,[-1.9,1.6,1.4],[.5+2.6*ma,.12,.18],2.4);punto(L,1,[1.9,1.2,1.4],[.5+2.2*ma,.12,.25],2.3);punto(L,2,[-.6,.9,2.1],[1.0,1.15,1.7],1.7);punto(L,3,[0,-1.5,2],[.3,.35,1.2],1.8);return {e,rx,ry,rz,u,zoom:.35*ma}}},{iride:[.20,.34,.44],pelle:[.55,.34,.34],tuffo:[.275,.055,1.05],mira:[.275,.055,.2],su:240});

const burattino=scenetta(T,({m,s,g})=>{const G=g(),te=m('b_testa',G),bu=m('b_busto',G),cr=m('b_croce'),A=[0,1,2,3].map(i=>{const a=g(G),x=m('b_arto',a),c=g(a),y=m('b_arto',c);c.position.y=-.62;return [a,c]}),fi=s(700),pa=s(1500),sc=s(300);G.scale.setScalar(1.15);
  return (b,t,o,p)=>{const q0=.875,c=ss(q0,q0+.28,b),f=Math.max(0,(b-q0)*BAR),d=(1-c)*1.0,Y=.15-1.15*inn(0,1,cl((b-q0)/.28),2);G.position.set(0,Y,0);G.rotation.set(.0,.25*sin(b*3)*d,.10*sin(b*PI*4)*d+.25*c);te.position.set(.30*c,.72-.22*c,.12*c);te.rotation.set(.7*c,.3*sin(b*6)*d,-.75*c);bu.rotation.set(0,0,-.35*c);
    [[-.34,.25],[.34,.25],[-.17,-.50],[.17,-.50]].forEach(([x,y],i)=>{const l=x<0?-1:1,w=sin(b*PI*4+i*2.1);A[i][0].position.set(x,y,0);if(i<2){A[i][0].rotation.set(.3*w*d-.5*c,0,l*(mix(1.7+.35*w,.55,c)));A[i][1].rotation.set(-.5*d,0,l*(mix(.8*w,-.5,c)))}else{A[i][0].rotation.set(-.5*w*d-1.3*c,0,l*(.15+.55*c));A[i][1].rotation.set(.6*Math.max(0,w)*d+.5*c,0,l*.1)}});
    const cy=2.55+.06*sin(b*PI*4)+.4*c;cr.position.set(0,cy,0);cr.rotation.set(.12*sin(b*9)*d,.3,.16*sin(b*PI*4));
    for(const [x,y,X] of [[-1.15,.95,-1.25],[1.15,.95,1.25],[0,1.35,0],[-.25,-1,-.6],[.25,-1,.6]]){const w=c*.9;for(let i=0;i<60;i++){const q=i/59,tg=b>=q0,yy=mix(cy,y,q);if(!tg||q<.45)fi.put(mix(X,x,q)+(tg?.15*sin(q*9+t*7+X)*q:0),tg?mix(cy,cy-(cy-y)*.8,q):yy,0,.035,...BIA,.5,0,i)}}fi.fine();
    schegge(sc,300,f,[0,1.6,.1],[BIA,CIA],{v:4,g:3,vita:.7,sz:.05,em:1});sc.fine();piano(pa,-1.75,(i,j)=>i%4==0?[.10,.05,.06]:[.24,.10,.10]);pa.fine();punto;return {u:dopo(b,q0,5)}}},{a:[-.4,.3],y:[1.6,.9],m:[0,.15,0],c:[IND,ROS],ep:[.1,.2,2]});

const ciak=scenetta(T,({m,s,g})=>{const G=g(),a=m('ciak',G),h=g(G),b_=m('asta',h),so=s(1400),sc=s(500);h.position.set(-1.35,.66,0);G.scale.setScalar(1.1);
  return (b,t,o,p)=>{const q0=.75,k=b<q0?mix(.15,.75,out(0,.5,b)):0,r=k-.05*dopo(b,q0,14),u=dopo(b,q0,6);h.rotation.z=b<q0?k:Math.abs(.18*Math.exp(-(b-q0)*9)*sin((b-q0)*40));G.rotation.set(.05*sin(b*3),.2*sin(b*2),.05*sin(b*4));G.position.y=.25;
    // il sogno: bolle colorate che al ciak si spengono
    for(let i=0;i<1400;i++){const g=i%14,a=g/14*TAU+t*.5,R=2.5+.5*sin(g*5),q=(i/14|0)/100,v=1-2*q,w=i*2.4,rr=.26+.12*hash(g),e=b<q0?1:Math.max(0,1-(b-q0)*5);so.put(cos(a)*R*.85+cos(w)*Math.sqrt(1-v*v)*rr,.2+sin(a)*R*1.1+v*rr,-1.4+sin(w)*.3,.07*e,...[[1,.4,.8],[.4,.8,1],[1,.8,.3]][g%3],.8)}so.fine();
    schegge(sc,500,(b-q0)*BAR,[0,.95,.2],[BIA,GIA],{v:6,g:3,vita:.7,sz:.07,em:1.5});sc.fine();return {u}}},{a:[.35,-.35],y:[-.4,.8],c:[ROS,GIA],ep:[0,.2,1.5]});

const gallo=scenetta(T,({m,s})=>{const G=m('gallo'),so=s(1900),on=s(1200),te=s(1500);
  return (b,t,o,p)=>{const ca=Math.max(ss(.45,.6,b)*(1-ss(.95,1.1,b)),ss(1.2,1.3,b)*(1-ss(1.75,1.9,b))),s_=out(0,1,b);G.position.set(-.05,-.05+.06*ca+.03*p,0);G.rotation.set(0,-.35,.20*ca+.03*sin(t*45)*ca);G.scale.setScalar(1.05+.05*ca);
    for(let i=0;i<1900;i++){if(i<900){const a=i*2.39996,r=Math.sqrt(i/900)*1.9;so.put(cos(a)*r,-1.7+2.1*s_+sin(a)*r,-3.2,.13,1,mix(.30,.72,1-r/1.9),.14,.55+.25*p)}else{const l=i%20,q=(i/20|0)/50-.9,a=l/20*TAU+t*.3;so.put(cos(a)*(2.1+q*3),-1.7+2.1*s_+sin(a)*(2.1+q*3),-3.3,.12*s_,1,.5,.16,.4*(1-q*.5))}}so.fine();
    for(let i=0;i<1200;i++){const k=i%5,q=(i/5|0)/240,a=(q-.5)*1.4,R=.4+((t*2.6+k/5)%1)*2.3;on.put(1.05+cos(a)*R,1.15+.25*ca+sin(a)*R,.15,.06*(1-(R-.4)/2.4)*ca,1,.9,.5,1.2)}on.fine();
    lastra(te,[0,-2.35,0],3.2,.55,.2,(x,y,i,j)=>[.10,.07,.16].map(v=>v*(1+.8*((i+j)%2))),{v:[0,.5,-.86]});te.fine();return {k:.012*ca}}},{a:[-.3,.35],y:[1.2,.6],m:[0,.15,0],c:[GIA,IND],ep:[.9,1.0,1.9],em:[.8,1,0]});

const tela=scenetta(T,({s})=>{const we=s(3200),ra=s(2600),bo=s(2200);
  return (b,t,o,p)=>{const A=i=>i/12*TAU+.1*sin(i*5),W=.04*sin(t*3),gi=ss(.1,1.6,b);for(let i=0;i<12;i++)linea(we,[0,.3,-.3],[cos(A(i))*3.3,.3+sin(A(i))*3.6,-.5],70,.030,BIA,.35);for(let k=1;k<9;k++)for(let i=0;i<12;i++){const r=k*.38,a=A(i),c=A(i+1)+(i==11?TAU-.1*sin(60)+.1*sin(0):0)*0,a2=i==11?TAU:c;for(let j=0;j<16;j++){const q=j/16,w=mix(a,a2,q),R=r*(1-.16*sin(q*PI));we.put(cos(w)*R,.3+sin(w)*R*1.06,-.35+.10*sin(t*4+r*3)*p,.028,...BIA,.35)}}we.fine();
    // bozzolo: l'omino nel lenzuolo, avvolto man mano
    for(let i=0;i<2200;i++){const q=i/2200,y=.3+(q-.5)*-2.2,a=i*.52+gi*9,r=.42*Math.sqrt(Math.max(0,1-Math.pow((q-.45)*1.95,2)))*(1+.08*sin(q*60))+.05,ok=q<gi;bo.put(cos(a)*r+.03*sin(t*50)*(1-gi),y,.12+sin(a)*r,ok?.085:.0,...(i%9<2?[.55,.60,.80]:[.84,.86,.95]),.06,a,i)}
    bo.fine();for(const e of [-1,1]){palla(ra,60,e*.14,.86,.52,.10,BIA,.3);palla(ra,24,e*.14+.04*sin(t*6),.86,.60,.05,[.02,.02,.03],0)}
    // ragno che gira intorno al bozzolo
    const an=b*TAU*.9+1.2,X=cos(an)*1.15,Y=.3+sin(an)*1.45,Z=.5;palla(ra,420,X,Y,Z,.36,(x,y)=>Math.abs(x)<.25&&y>.1?ROS:[.20,.16,.28],.10);palla(ra,160,X+cos(an+1.57)*.42,Y+sin(an+1.57)*.42,Z+.05,.21,[.22,.18,.30],.10);for(const e of [-1,1])palla(ra,14,X+cos(an+1.57)*.58+e*.07,Y+sin(an+1.57)*.58,Z+.18,.045,ROS,2);
    for(let l=0;l<8;l++){const e=l<4?-1:1,i=l%4,w=an+e*(.55+i*.55),mo=.14*sin(b*TAU*4+l*2),k=[X+cos(w+mo)*.75,Y+sin(w+mo)*.75,Z+.42],f=[X+cos(w+mo*1.5)*1.25,Y+sin(w+mo*1.5)*1.25,Z-.35];linea(ra,[X,Y,Z],k,16,.075,[.24,.18,.32],.08);linea(ra,k,f,18,.058,[.30,.20,.34],.08)}ra.fine();return {}}},{a:[-.3,.3],y:[1,-.5],m:[0,.25,0],c:[IND,BIA],ep:[0,.8,1.6],em:[0,.8,0]});

const petto=scenetta(T,({m,s})=>{const I=m('incudine'),os=s(3600),cu=s(700),sc=s(500),pa=s(1500);
  return (b,t,o,p)=>{const q0=.625,h=b<q0?inn(0,1,b/q0,2):1,u=dopo(b,q0,5),sq=(b<q0?0:.26*(1-Math.exp(-(b-q0)*9)*cos((b-q0)*26)))+.05*sin(b*PI*2)*(b>q0);I.position.set(.1,mix(4.2,1.40-sq*1.6,h),.1);I.rotation.set(0,.35,b<q0?.25:.05*sin(b*9)*Math.exp(-(b-q0)*2));I.scale.setScalar(.92);
    for(let k=0;k<6;k++){const y=.60-k*.36-sq*(1.5-k*.22),R=1.05+.28*sin((k+1)/7*PI)+sq*.35;for(let i=0;i<190;i++){const a=i/190*PI*1.72-PI*.36,w=(i%5)/5*TAU,x=sin(a+PI*.5+PI*.0),X=cos(a)*R,Z=sin(a)*R*.72;os.put(X+cos(w)*.055,y-.22*(1-sin(a))*.6+sin(w)*.055+.12,Z*1,.078,...(hash(k*7+i)<.06?[.55,.48,.40]:[.90,.86,.76]),.05+.25*u,0,i)}}
    for(let i=0;i<300;i++){const q=i/300;os.put((hash(i)-.5)*.24,.72-sq*1.3-q*(1.45-sq*.8),.80+(hash(i*3)-.5)*.08,.085,.92,.88,.78,.05,0,i)}for(let i=0;i<420;i++){const k=i/30|0,y=.85-k*.19-sq*(1.3-k*.09);os.put((hash(i)-.5)*.30,y+(hash(i*5)-.5)*.13,-.70+(hash(i*3)-.5)*.26,.10,.80,.76,.66,.03,0,i)}os.fine();
    const bt=Math.exp(-((b*4)%1)*4);palla(cu,700,.12,-.25-sq*.9,.05,.36+.06*bt,(x,y)=>[1,.10,.16],.35+.7*bt,1.1);cu.fine();schegge(sc,500,(b-q0)*BAR,[0,.9,.3],[BIA,[.8,.75,.6]],{v:4.5,g:4,vita:.9,sz:.08,em:.2});sc.fine();piano(pa,-1.75,(i,j)=>[.12,.13,.26].map(v=>v*(.7+.5*((i+j)%2))));pa.fine();return {u,k:.01}}},{a:[.4,-.25],y:[.6,1.4],m:[0,.1,0],c:[BIA,ROS],ep:[0,-.2,1.9],em:[0,-.25,0]});

const porta=scenetta(T,({m,s,g})=>{const U=m('attacca'),st=s(5200),oc=s(400),fa=s(1400),lu=s(900);
  return (b,t,o,p)=>{const q0=1.875,ap=ss(.15,1.3,b)*1.75+.03*sin(t*9),av=inn(.9,q0,b,2),sp=b>=q0,f=(b-q0)*BAR;U.visible=!sp;U.position.set(0,-.05+.25*av,mix(-2.6,2.2,av));U.rotation.set(0,.12*sin(b*9)*(1-av),.06*sin(b*PI*4));U.scale.setScalar(.88+.25*av);U.u.uTinta.value.set(.004,.004,.008);U.u.uTintaK.value=1;
    const W=1.25,H=2.3,Y=.1;for(let j=0;j<46;j++)for(let i=0;i<46;i++){const x=(i-22.5)*.18,y=(j-22.5)*.18+Y;if(Math.abs(x)<W&&y<Y+H)continue;st.put(x,y,-1.9,.175,...((i%6==0)?[.10,.09,.20]:[.15,.14,.30]),0,0,1)}
    lastra(st,[-W,Y,-1.8],.08,H,.11,[.35,.20,.12]);lastra(st,[W,Y,-1.8],.08,H,.11,[.35,.20,.12]);lastra(st,[0,Y+H,-1.8],W+.1,.08,.11,[.35,.20,.12]);
    const c=cos(ap),z=sin(ap);lastra(st,[-W+W*c,Y,-1.8+W*z],W,H,.15,(x,y)=>{const pn=Math.abs(Math.abs(x)-.45)<.33&&Math.abs(Math.abs(y)-.48)<.36;return Math.hypot((x-.86)*W,y*H+.1)<.11?[1,.75,.2,.4]:pn?[.22,.10,.06]:[.34,.16,.09]},{u:[c,0,z]});st.fine();
    lastra(lu,[0,Y,-3.4],1.9,2.5,.3,(x,y)=>[1,.10,.12,(.25+.25*p)*(1-.5*Math.abs(x))*ss(.1,.8,b)]);lu.fine();
    if(!sp&&b>.55)for(const e of [-1,1]){const k=.88+.25*av;palla(oc,90,e*.17*k,U.position.y+1.42*k,U.position.z+.42*k,.065*k*(1+.3*p),ROS,3.2)}oc.fine();
    // all'urto diventa un nugolo di falene
    if(sp)for(let i=0;i<1400;i++){const h=j=>hash(i*3.3+j),a=h(1)*TAU,r=.3+f*(1+4*h(2)),fl=Math.abs(sin(t*16+i));fa.put(cos(a)*r*.8+.2*sin(t*5+i),.3+(h(3)-.5)*3+sin(a)*r*.7+f*.5,1.6*h(4)+cos(i)*f,.09*(.3+fl)*(1-cl(f/1.5)),...(i%4?[.22,.20,.34]:[.75,.70,.9]),.1,t*6+i,i,1.8)}fa.fine();punto;return {u:dopo(b,q0,3.5),dd:1.3*av*(b<q0?1:Math.exp(-f*2)),lampo:.8*dopo(b,q0,9),lampoC:[1,.9,.95],k:.010*av}}},{D:3,a:[-.22,.20],d:[17,15],y:[-.3,.9],m:[0,.15,0],r:[.07,-.07],c:[ROS,CIA],ep:[0,.3,2.6],em:[0,.3,0]});

const fiammifero=scenetta(T,({s})=>{const st=s(2200),fi=s(1500),fu=s(500),pa=s(1500);
  return (b,t,o,p)=>{const q=ss(.1,1.75,b),n=440,L_=2.9,top=1.35;for(let i=0;i<n*4;i++){const l=(i/4|0)/n,j=i%4,br=l<q,y=top-l*L_,cu=br?.35*Math.pow(q-l,1.6):0;st.put((j%2-.5)*.11*(br?.55:1)+cu,y-(br?.10*cu:0),(j>>1)*.11-.05,.115*(br?.6:1),...(l<.10&&!br?[.9,.10,.10]:br?[.03,.03,.04]:[.90,.68,.40]),br&&q-l<.06?1.2:.02,0,i)}st.fine();const Y=top-q*L_;for(let i=0;i<1500;i++){const f=(hash(i)+t*1.5)%1,a=hash(i*3)*TAU,r=.24*sin(Math.min(1,f*1.5+.15)*PI*.9)*Math.sqrt(hash(i*5))*(1.15+.2*p);fi.put(cos(a)*r+.06*sin(t*9+f*5)*f,Y-.12+1.15*f,sin(a)*r,.11*(1-f)*(b>1.78?Math.max(0,1-(b-1.78)*9):1),...(f<.25?[.45,.6,1]:[1,mix(.85,.25,f),.10]),1.8*(1-f*.6),t*3+i,i)}fi.fine();for(let i=0;i<500;i++){const f=(hash(i)+t*.5)%1;fu.put(.2*sin(f*7+t+i*.1)*f,Y+.8+2.4*f,(hash(i*3)-.5)*.3,.10*f*(1-f)*2*(b>1.7?1.6:.6),.45,.47,.62,.05,i,i)}fu.fine();piano(pa,-1.95,(i,j,x,z)=>[.14,.12,.24].map((v,k)=>v*(.8+.4*hash(i+j*9))+[.6,.25,.06][k]*Math.exp(-Math.hypot(x,z)*.9)*(.3+.5*q)));pa.fine();return {}}},{a:[-.3,.3],y:[.8,.5],m:[0,0,0],c:[GIA,NER],ep:[0,-1.3,2.1],em:[0,-1.4,0],lc:[2.2,1.1,.4]});

const lampada=scenetta(T,({m,s})=>{const U=m('attacca'),la=s(1900),pa=s(1500),oc=s(200);
  return (b,t,o,p)=>{const q0=.625,on=b>=q0?(b<q0+.1&&sin(t*90)>0?.3:1):0,u=dopo(b,q0,6);U.position.set(0,.18+.05*u,0);U.rotation.set(0,.25*sin(b*2),.03*sin(b*5)+.08*u*sin(t*30));U.scale.setScalar(.95);U.u.uTinta.value.set(.004,.004,.008);U.u.uTintaK.value=on?0:.97;if(!on)for(const e of [-1,1])palla(oc,80,e*.16,1.55,.45,.06,ROS,3);oc.fine();
    for(let i=0;i<900;i++){const q=(i/36|0)/25,a=(i%36)/36*TAU,r=.16+.62*q;la.put(cos(a)*r,3.15-q*.62,sin(a)*r-.0,.10,...(on?[1,.80,.42]:[.20,.16,.20]),on*.9,a,i)}palla(la,200,0,2.62,0,.17,[1,.92,.7],on*3);for(let i=0;i<800;i++){const q=hash(i),a=hash(i*3)*TAU,r=(.5+1.9*q)*Math.sqrt(hash(i*7));la.put(cos(a)*r,2.5-4.2*q,sin(a)*r,.02,1,.85,.5,on*.7)}la.fine();
    piano(pa,-1.85,(i,j,x,z)=>{const r=Math.hypot(x,z);return ((i+j)%2?[.30,.18,.10]:[.24,.14,.08]).map(v=>v*(.35+on*1.9*Math.exp(-r*.35)))});pa.fine();if(on)punto;o.espo=.72+.14*on;return {u,lampo:.6*dopo(b,q0,12),lampoC:[1,.9,.6]}}},{a:[.3,-.3],d:[17,14.8],y:[1,.8],m:[0,.25,0],c:[NER,GIA],ultima:1,lc:[2,1.5,.9]});

const R=[[0,4,lui,0],[4,6,burattino],[6,8,ciak],[8,10,gallo],[10,12,tela],[12,14,petto],[14,17,porta],[17,19,fiammifero],[19,21,lampada],[21,25,lui,1]];
export const quadro=regia(R,BAR,BATTUTE);
