// Motore dei reel di Valvola: cartone rubber hose, ogni fotogramma e' funzione del tempo.
const W=1080,H=1920,INK='#160f33',CREAM='#eefbf4',PINK='#ff5f8a',LEMON='#ffe45c',MINT='#4fe0b5',VIOLET='#7a5cff',NIGHT='#2b2168',SKY='#59b8ff',LILAC='#c9b8ff',STEEL='#9fb4e0',DSTEEL='#5f70b0',WHITE='#fbfaff';
const out=document.getElementById('c'),octx=out.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const sc=mk(W,H);let c=sc.getContext('2d');
let TL,EV,SC,t=0,beat=0;
// ogni episodio (episodi/X/scene.js) definisce S: una scena per voce del copione
let S=[];const EP=new URLSearchParams(location.search).get('ep')||'lettere';
const {PI,sin,cos,abs,min,max,floor,hypot,atan2,exp,pow}=Math,TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,pr=(a,d)=>cl((t-a)/d);
const io=x=>x<.5?4*x*x*x:1-pow(-2*x+2,3)/2,eo=x=>1-pow(1-x,3),ei=x=>x*x*x;
const back=x=>x<=0?0:x>=1?1:1+2.7*pow(x-1,3)+1.7*pow(x-1,2);
const spring=(a,fr=3,dm=5)=>t<a?0:exp(-(t-a)*dm)*sin((t-a)*fr*TAU);
const rnd=n=>{const x=sin(n*127.1+31.7)*43758.5453;return x-floor(x)};
// ---- primitive
function P(fn,fill,lw=9,st=INK){c.beginPath();fn(c);if(fill){c.fillStyle=fill;c.fill()}if(lw){c.lineWidth=lw;c.strokeStyle=st;c.lineJoin=c.lineCap='round';c.stroke()}}
const el=(x,y,rx,ry,f,lw=9,r=0,st)=>P(k=>k.ellipse(x,y,max(0,rx),max(0,ry),r,0,TAU),f,lw,st);
const rr=(x,y,w,h,r,f,lw=9,st)=>P(k=>k.roundRect(x,y,w,h,r),f,lw,st);
const poly=(p,f,lw=9,st)=>P(k=>{p.forEach((q,i)=>i?k.lineTo(q[0],q[1]):k.moveTo(q[0],q[1]));k.closePath()},f,lw,st);
const at=(x,y,r,sx,sy,fn)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore()};
function txt(s,x,y,size,f=CREAM,o={}){c.save();c.translate(x,y);c.rotate(o.r||0);c.font=`${size}px ${o.font||'LG'}`;c.textAlign=o.al||'center';c.textBaseline='middle';c.lineJoin='round';
 if(o.sh){c.lineWidth=o.lw||size*.26;c.strokeStyle=INK;c.strokeText(s,o.sh,o.sh);c.fillStyle=INK;c.fillText(s,o.sh,o.sh)}
 if(o.lw!==0){c.lineWidth=o.lw||size*.26;c.strokeStyle=INK;c.strokeText(s,0,0)}c.fillStyle=f;c.fillText(s,0,0);c.restore()}
function star(x,y,n,r1,r2,f,lw=10,rot=0,st){P(k=>{for(let i=0;i<n*2;i++){const a=rot+i*PI/n,r=(i%2?r2:r1)*(1+.12*sin(i*7.3));k[i?'lineTo':'moveTo'](x+cos(a)*r,y+sin(a)*r)}k.closePath()},f,lw,st)}
function puff(x,y,r,f,lw=9,sd=0){P(k=>{const n=9;for(let i=0;i<n;i++){const a=i*TAU/n+sd,a2=a+TAU/n,am=(a+a2)/2;if(!i)k.moveTo(x+cos(a)*r*.82,y+sin(a)*r*.82);k.quadraticCurveTo(x+cos(am)*r*1.3,y+sin(am)*r*1.3,x+cos(a2)*r*.82,y+sin(a2)*r*.82)}k.closePath()},f,lw)}
function coil(x0,y0,x1,y1,n,amp,lw=8,col=STEEL){const g=k=>{const a=atan2(y1-y0,x1-x0),d=hypot(x1-x0,y1-y0);k.moveTo(x0,y0);const m=n*10;for(let i=0;i<=m;i++){const u=i/m,s=sin(u*n*TAU)*amp,q=cos(u*n*TAU)*amp*.35;k.lineTo(x0+cos(a)*(u*d+q-amp*.35)-sin(a)*s,y0+sin(a)*(u*d+q-amp*.35)+cos(a)*s)}k.lineTo(x1,y1)};P(g,null,lw+7);P(g,null,lw,col)}
// ---- volto
const blinkAt=s=>{const k=(t+s*1.37)%2.9;return k<.14?abs(k-.07)/.07:1};
function eyes(x,y,s,o={}){const lx=o.lx||0,ly=o.ly||0,b=o.sh?1:cl(blinkAt(o.sd||0),.06),w=o.wide||1;
 for(const d of[-1,1])at(x+d*27*s,y,0,s,s*b*w,()=>{el(0,0,27,44,WHITE,7);
  if(o.dizzy){P(k=>{for(let i=0;i<40;i++){const a=i*.42+t*9,r=i*.55;k[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r*1.4)}},null,5)}
  else if(o.sh){P(k=>{k.moveTo(-15,-14*d*0-14);k.lineTo(d*10,2);k.lineTo(-15,16)},null,8)}
  else{P(k=>{const px=lx*11,py=ly*16+6,a=-.55+(lx<0?PI:0)*0;k.moveTo(px,py);k.ellipse(px,py,14,25,0,a+.45,a-.45+TAU);k.closePath()},INK,0)}});
 if(o.brow)for(const d of[-1,1])P(k=>{k.moveTo(x+d*8*s,y-(50-(o.brow>0?-o.brow*14:0))*s+o.brow*22*s);k.lineTo(x+d*52*s,y-58*s-o.brow*4*s)},null,10*s)}
function mouth(x,y,s,op,m='smile'){at(x,y,0,s,s,()=>{
 if(m=='o'){el(0,4,16,22,'#5a0f3c',7);return}
 if(m=='grit'){rr(-34,-14,68,30,12,WHITE,7);P(k=>{for(const q of[-17,0,17]){k.moveTo(q,-14);k.lineTo(q,16)}k.moveTo(-34,1);k.lineTo(34,1)},null,4);return}
 if(m=='sad'){P(k=>{k.moveTo(-28,16);k.quadraticCurveTo(0,-14,28,16)},null,8);return}
 if(op<.12){P(k=>{k.moveTo(-40,-6);k.quadraticCurveTo(0,34,40,-6)},null,9)}
 else{const h=14+op*46;P(k=>{k.moveTo(-40,-8);k.quadraticCurveTo(0,8,40,-8);k.bezierCurveTo(34,h,-34,h,-40,-8);k.closePath()},'#5a0f3c',8);c.save();c.beginPath();c.moveTo(-36,-4);c.quadraticCurveTo(0,10,36,-4);c.bezierCurveTo(30,h-5,-30,h-5,-36,-4);c.clip();el(0,h*.82,22,h*.32,PINK,0);c.restore()}
 P(k=>{for(const d of[-1,1]){k.moveTo(d*48,-16);k.quadraticCurveTo(d*40,-10,d*38,0)}},null,6)})}
// ---- arti "a tubo"
function hose(x0,y0,x1,y1,bend,w=22){const mx=(x0+x1)/2-(y1-y0)*bend,my=(y0+y1)/2+(x1-x0)*bend;P(k=>{k.moveTo(x0,y0);k.quadraticCurveTo(mx,my,x1,y1)},null,w);P(k=>{k.moveTo(x0-3,y0-3);k.quadraticCurveTo(mx-4,my-4,x1-3,y1-3)},null,w*.14,'#7f74b8');return atan2(y1-my,x1-mx)}
function glove(x,y,a,pose='open',s=1,flip=1){at(x,y,a,s,s*flip,()=>{const f=(x0,y0,x1,y1,w=22)=>{const g=k=>{k.moveTo(x0,y0);k.lineTo(x1,y1)};P(g,null,w+13);return()=>P(g,null,w,WHITE)};let F;
 if(pose=='open')F=[f(30,-14,62,-34),f(36,0,74,-4),f(30,14,62,26),f(14,-20,20,-52)];
 else if(pose=='point')F=[f(30,-10,92,-12),f(34,8,42,8,24),f(14,-20,26,-46)];
 else if(pose=='thumb')F=[f(20,-14,22,-62),f(32,0,40,0,26),f(30,14,36,14)];
 else F=[f(30,-13,36,-13,24),f(33,3,40,3,24),f(28,16,34,16,20),f(14,-14,36,-26,18)];
 el(18,0,32,29,WHITE,8);F.forEach(q=>q());el(18,0,27,24,WHITE,0);P(k=>{for(const q of[-9,1,11]){k.moveTo(8,q);k.lineTo(22,q)}},null,4);
 P(k=>k.roundRect(-22,-26,24,52,12),WHITE,8)})}
function shoe(x,y,d=1,r=0,s=1){at(x,y,r,d*s,s,()=>{P(k=>{k.moveTo(-28,8);k.bezierCurveTo(-34,-46,16,-36,30,-24);k.bezierCurveTo(74,-32,96,2,82,14);k.lineTo(-24,14);k.closePath()},PINK,8);P(k=>{k.moveTo(-28,10);k.lineTo(84,10)},null,10);P(k=>{k.moveTo(44,-16);k.quadraticCurveTo(58,-20,68,-10)},null,6,'#ffc0d2')})}
// ---- fondali a tempera: dipinti una volta sola e fermi, senza contorno nero (come nei cartoni veri)
const FW=1560,FH=2360,FX=240,FY=220,fondi={};let semi=1;const rs=()=>{semi=(semi*16807)%2147483647;return semi/2147483647};
function tinta(h,k){const n=parseInt(h.slice(1),16),f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
// tem: forma dipinta. b=[x,y,w,h] riquadro, a=verso della pennellata, sf=colore in basso (sfumatura)
function tem(fn,col,b,o={}){const[x,y,w,h]=b;c.save();c.beginPath();fn(c);c.clip();c.fillStyle=col;if(o.sf){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,col);g.addColorStop(1,o.sf);c.fillStyle=g}c.fillRect(x-20,y-20,w+40,h+40);
 const n=o.n??cl(w*h/9000,10,130),a=o.a??0;c.lineCap='round';for(let i=0;i<n;i++){const px=x+rs()*w,py=y+rs()*h,l=40+rs()*min(260,max(w,h)*.5),q=a+(rs()-.5)*.25;c.globalAlpha=.05+rs()*.1;c.strokeStyle=tinta(col.length==7?col:'#888888',rs()>.5?.35:-.4);c.lineWidth=6+rs()*min(46,min(w,h)*.3);c.beginPath();c.moveTo(px-cos(q)*l/2,py-sin(q)*l/2);c.quadraticCurveTo(px,py+(rs()-.5)*20,px+cos(q)*l/2,py+sin(q)*l/2);c.stroke()}
 c.globalAlpha=o.bordo??.38;c.beginPath();fn(c);c.strokeStyle=tinta(col.length==7?col:'#444444',-.55);c.lineWidth=o.lw??9;c.stroke();c.restore()}
const tr=(x,y,w,h,col,o={})=>tem(k=>k.roundRect(x,y,w,h,o.r||3),col,[x,y,w,h],o),tc=(x,y,rx,ry,col,o={})=>tem(k=>k.ellipse(x,y,rx,ry,o.rot||0,0,TAU),col,[x-rx,y-ry,rx*2,ry*2],o),tp=(p,col,o={})=>{const X=p.map(q=>q[0]),Y=p.map(q=>q[1]);tem(k=>{p.forEach((q,i)=>k[i?'lineTo':'moveTo'](q[0],q[1]));k.closePath()},col,[min(...X),min(...Y),max(...X)-min(...X),max(...Y)-min(...Y)],o)};
const alone=(x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()};
const buio=(x,y,r0,r1,a)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);g.addColorStop(0,'rgba(12,5,45,0)');g.addColorStop(1,`rgba(12,5,45,${a})`);c.fillStyle=g;c.fillRect(-FX,-FY,FW,FH)};
function fondo(nome,fn){if(fondi[nome])return fondi[nome];const cv=mk(FW,FH),k=c;c=cv.getContext('2d');c.translate(FX,FY);semi=[...nome].reduce((a,q)=>a*31+q.charCodeAt(0)|0,7)&0x3fffffff||1;fn();
 // carta e macchie d'acqua
 for(let i=0;i<170;i++){const x=-FX+rs()*FW,y=-FY+rs()*FH,r=60+rs()*260;alone(x,y,r,rs()>.5?'rgba(255,240,255,1)':'rgba(20,8,70,1)',.025+rs()*.035)}
 c=k;return fondi[nome]=cv}
// ---- recitazione
const EB=x=>{const s=1.45;return x<.5?pow(2*x,2)*((s+1)*2*x-s)/2:(pow(2*x-2,2)*((s+1)*(2*x-2)+s)+2)/2};
const mix=(a,b,u)=>Array.isArray(b)?b.map((q,i)=>mix((a||b)[i],q,u)):typeof b=='number'?lerp(typeof a=='number'?a:b,b,u):u<.35?a:b;
// posa([[tempo,{...}],...],durata): passa da una posa all'altra con anticipo e rimbalzo; ogni posa eredita dalla precedente
const NEUTRA={lh:[-150,-44],rh:[150,-44],lx:0,ly:0,brow:-.3,wide:1,r:0,lean:0,jump:0,idea:0};
function posa(K,d=.3){let a={...NEUTRA},b={...NEUTRA,...K[0][1]},u=1,sq=1;a=b;for(let i=1;i<K.length;i++){if(t<K[i][0]-.08)break;a=b;b={...b,...K[i][1]};u=cl((t-K[i][0]+.08)/d);if(u<1&&i+1<K.length&&t>=K[i+1][0]-.08)u=1}
 const o={};for(const k in b)o[k]=mix(a[k],b[k],EB(u));const h=sin(cl(u)*PI);o.sq=(o.sq??1)*(1+(u<.35?-.09:.1)*h*(K.length>1?1:0));o.lx+=0;return o}
const cam=(K,x)=>{let a=K[0][1],u=1,b=a;for(let i=1;i<K.length;i++){if(x<K[i][0])break;a=b;b={...b,...K[i][1]};u=cl((x-K[i][0])/(K[i][1].d||.7))}const e=io(u),g=(k,z)=>lerp(a[k]??z,b[k]??z,e);return{x:g('x',540),y:g('y',960),z:g('z',1),r:g('r',0)}};
const norma=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g,'');
// istante in cui viene detta una parola: pa(scena,'parola',quale); fi = quando finisce
const trova=(s,p,n=0)=>{const l=TL.words.filter(q=>q.s==s&&norma(q.w).includes(norma(p)));if(!l[n])throw Error(`parola "${p}" n.${n} non trovata nella scena ${s}`);return l[n]},pa=(s,p,n)=>trova(s,p,n).a,fi=(s,p,n)=>trova(s,p,n).b;
const timbro=(s,x,y,a,col=PINK,sz=130,r=-.08)=>{const u=pr(a-.05,.16);if(u<=0)return;const k=lerp(2.2,1,eo(u))*(1+.06*spring(a+.1,4,8));c.save();c.globalAlpha=min(1,u*2);at(x,y,r,k,k,()=>txt(s,0,0,sz,col,{sh:9}));c.restore()};
function ombra(x,y,w){c.save();c.globalAlpha=.36;el(x,y,w,w*.13,'#0a0430',0);c.restore()}
// ---- sottotitoli: una parola alla volta, sulla voce; solo la parola chiave e' evidenziata
const testo=mk(W,640);
function sottotitoli(n,x){const T=n/TL.fps,L=TL.words;let i=-1;for(let k=0;k<L.length;k++)if(T>=L[k].a-.05)i=k;if(i<0)return;const f=L[i].f,G=L.filter(q=>q.f==f),z=L.find(q=>q.f>f);if(T>(z?min(z.a-.05,G.at(-1).b+.9):G.at(-1).b+.8))return;
 c=testo.getContext('2d');c.clearRect(0,0,W,640);let sz=92,R,sp;for(;;sz-=3){c.font=sz+'px LG';sp=sz*.27;R=[[]];let l=0;for(const g of G){const m=c.measureText(g.w.toUpperCase()).width+(g.hot?26:0);if(l&&l+m>880){R.push([]);l=0}R.at(-1).push([g,m]);l+=m+sp}if(R.length<=2)break}
 R.forEach((r,j)=>{let l=540-(r.reduce((a,q)=>a+q[1]+sp,-sp))/2;const y=300+j*sz*1.22;for(const[g,m]of r){const u=cl((T-g.a+.05)/.13);if(u>0){const k=back(u),q=l+m/2,rot=(rnd(g.a*7)-.5)*.05;c.save();c.globalAlpha=min(1,u*2.5);at(q,y+(1-u)*22,rot,k,k,()=>{if(g.hot){const d=sz*.6;P(z=>{z.moveTo(-m/2-4,-d+3);z.lineTo(m/2+5,-d-5);z.lineTo(m/2-1,d-4);z.lineTo(-m/2+2,d+2);z.closePath()},LEMON,8)}txt(g.w.toUpperCase(),0,5,sz,g.hot?INK:WHITE,g.hot?{lw:0}:{lw:sz*.24,sh:5})});c.restore()}l+=m+sp}});
 x.save();x.filter=`url(#b${floor(n/4)%4})`;x.drawImage(testo,0,0);x.restore()}
function iris(x,r,cx=540,cy=960){x.save();x.beginPath();x.rect(0,0,W,H);x.arc(cx,cy,max(0,r),0,TAU,true);x.fillStyle='#0c0722';x.fill();x.restore()}
// ---- composizione + pellicola
let grains=[];
function film(n){const x=octx,h=floor(n/2);
 x.globalCompositeOperation='multiply';x.fillStyle='#f1ecff';x.fillRect(0,0,W,H);
 x.globalCompositeOperation='overlay';x.globalAlpha=.24;const g=grains[h%6];x.drawImage(g,-(h*97%200),-(h*61%200),1300,2200);x.globalAlpha=1;
 x.globalCompositeOperation='multiply';const v=x.createRadialGradient(540,960,620,540,960,1230);v.addColorStop(0,'#fff');v.addColorStop(1,'#a49ad8');x.fillStyle=v;x.fillRect(0,0,W,H);
 x.globalCompositeOperation='source-over';x.strokeStyle='rgba(235,240,255,.28)';x.lineWidth=2;for(let i=0;i<2;i++)if(rnd(floor(n/9)+i*77)>.55){const q=rnd(floor(n/9)*3+i)*W+sin(n*.7)*3;x.beginPath();x.moveTo(q,0);x.lineTo(q+6,H);x.stroke()}
 for(let i=0;i<5;i++)if(rnd(h*5+i)>.6){x.fillStyle=i%2?'rgba(20,10,6,.6)':'rgba(240,245,255,.6)';x.beginPath();x.ellipse(rnd(h+i*9)*W,rnd(h*3+i)*H,2+rnd(h+i)*7,1+rnd(h*2+i)*4,rnd(i+h)*3,0,TAU);x.fill()}
 x.fillStyle=`rgba(20,10,5,${.035*rnd(h+500)})`;x.fillRect(0,0,W,H)}
const quadro=[mk(W,H),mk(W,H)];
// una scena intera su una tela: fondale fermo, personaggi a china con la loro ombra, luce
function scena(i,n,tela){const T=n/TL.fps,x=tela.getContext('2d'),s=S[i];t=floor(n/2)*2/TL.fps;beat=t*TL.bpm/60/2; // disegni ogni due fotogrammi, camera a tutti
 const K=cam(s.cam?s.cam():[[0,{}]],T);for(const a of s.colpi?s.colpi():[]){const e=T-a;if(e>0&&e<.6)K.z*=1+.055*exp(-e*9)*cos(e*22)}
 K.x+=sin(T*.9+i)*5+sin(T*2.1)*2;K.y+=cos(T*.7+i*2)*5;K.r+=sin(T*.6+i)*.0025;
 x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.filter='none';x.fillStyle='#0c0722';x.fillRect(0,0,W,H);
 const f=fondo(EP+i+(s.nome||''),s.fondo),pz=s.par??.62,zb=1+(K.z-1)*(s.par??.72);x.translate(540,960);x.rotate(K.r);x.scale(zb,zb);x.translate(-540-(K.x-540)*pz,-960-(K.y-960)*pz);x.drawImage(f,-FX,-FY);if(s.dietro){c=x;s.dietro()}x.setTransform(1,0,0,1,0,0);
 c=sc.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.save();c.translate(540,960);c.rotate(K.r);c.scale(K.z,K.z);c.translate(-K.x,-K.y);s.draw();c.restore();
 const w=floor(n/4)%4;x.save();x.filter=`url(#b${w}) drop-shadow(9px 13px 0 rgba(12,5,45,.3))`;x.drawImage(sc,-5,-5,W+10,H+10);x.restore();
 if(s.luce){c=x;x.save();x.translate(540,960);x.scale(K.z,K.z);x.translate(-K.x,-K.y);s.luce();x.restore()}}
function renderFrame(n){const T=n/TL.fps,x=octx;let s=0;SC.forEach((a,i)=>{if(T>=a)s=i});x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.filter='none';
 // passaggi: ognuno diverso, a cavallo del cambio di scena
 let j=-1;for(let i=1;i<SC.length;i++)if(T>=SC[i]-.2&&T<SC[i]+.2)j=i;
 if(j<0){scena(s,n,quadro[0]);x.drawImage(quadro[0],0,0)}else{const u=(T-SC[j]+.2)/.4,v=S[j].via||'pan',e=io(u);scena(j-1,n,quadro[0]);scena(j,n,quadro[1]);const[A,B]=quadro;
  if(v=='pan'||v=='su'){const d=sin(u*PI)*90;for(let k=0;k<5;k++){x.globalAlpha=1/(k+1);const o=(k-2)*d/4;if(v=='pan'){x.drawImage(A,-e*W+o,0);x.drawImage(B,(1-e)*W+o,0)}else{x.drawImage(A,0,e*H+o);x.drawImage(B,0,(e-1)*H+o)}}x.globalAlpha=1}
  else if(v=='cade'){x.drawImage(B,0,0);const g=ei(u);x.translate(80,H);x.rotate(g*.5);x.translate(-80,-H+g*2300);x.shadowColor='rgba(10,4,40,.6)';x.shadowBlur=50;x.drawImage(A,0,0);x.shadowBlur=0;x.setTransform(1,0,0,1,0,0)}
  else if(v=='zoom'){x.drawImage(u<.5?A:B,0,0);const z=u<.5?1+ei(u*2)*2.4:1+(1-eo(u*2-1))*.7;const[px,py]=S[j].centro||[540,960];for(let k=0;k<4;k++){const q=z*(1+k*.025*sin(u*PI));x.setTransform(q,0,0,q,px*(1-q),py*(1-q));x.globalAlpha=1/(k+1);x.drawImage(u<.5?A:B,0,0)}x.setTransform(1,0,0,1,0,0);x.globalAlpha=1}
  else{x.drawImage(u<.5?A:B,0,0);iris(x,1250*pow(abs(u-.5)*2,1.4))}}
 sottotitoli(n,x);t=T;
 if(T<.35)iris(x,lerp(500,1250,io(T/.35)));
 if(T>EV.fine){const[px,py]=TL.occhio||[540,1050];iris(x,lerp(1250,0,io(pr(EV.fine,.55))),px,py);const q=back(pr(EV.fine+.5,.35));if(q>0){c=x;at(540,930,-.06,q,q,()=>{txt('Fine!',0,0,330,LEMON,{font:'LO',lw:4});P(k=>{k.moveTo(-270,180);k.quadraticCurveTo(0,240,-270+560*pr(EV.fine+.7,.3),200-40*pr(EV.fine+.7,.3))},null,14,PINK)})}}
 x.save();x.translate(sin(n*.9)*.8,(rnd(floor(n/3)+90)-.5)*2.5);x.globalCompositeOperation='copy';x.filter='saturate(1.22) contrast(1.05)';x.drawImage(out,0,0);x.filter='none';x.restore();film(n)}
window.init=async()=>{TL=await(await fetch(`episodi/${EP}/timeline.json`)).json();EV=TL.ev;SC=TL.scenes;await Promise.all(['LG','LO'].map(f=>document.fonts.load('40px '+f,'ÀÈà?')));
 document.getElementById('defs').innerHTML=[1,2,3,4].map((s,i)=>`<filter id="b${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".017" numOctaves="1" seed="${s*7}"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('');
 for(let i=0;i<6;i++){const g=mk(650,1100),x=g.getContext('2d'),d=x.createImageData(650,1100);for(let p=0;p<d.data.length;p+=4){const v=128+(rnd(p*.013+i*991)-.5)*150;d.data[p]=d.data[p+1]=d.data[p+2]=v;d.data[p+3]=255}x.putImageData(d,0,0);grains.push(g)}
 return floor(TL.end*TL.fps)};
if(!navigator.webdriver)init().then(N=>{const a=new Audio(`episodi/${EP}/audio.wav`);document.body.onclick=()=>{a.play();(function f(){renderFrame(min(N-1,floor(a.currentTime*TL.fps)));requestAnimationFrame(f)})()};renderFrame(60)});
