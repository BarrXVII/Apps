// Motore dei cartoni: cartone rubber hose, ogni fotogramma e' funzione del tempo.
const W=1080,H=1920,INK='#1b1310',CREAM='#f6e6c2',RED='#c93f2c',MUST='#e5a83a',TEAL='#4c8b86',STEEL='#8fa9a8',DSTEEL='#5d7776',BRASS='#e7b850',COPPER='#cc7443',WOOD='#9a5b35';
const out=document.getElementById('c'),octx=out.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const sc=mk(W,H);let c=sc.getContext('2d');
let TL,EV,SC,t=0,beat=0;
// ogni episodio (episodi/X/scene.js) definisce S, NOIRIS e volendo FINE
let S=[],NOIRIS=[],FINE=null;const EP=new URLSearchParams(location.search).get('ep')||'pistola';
const {PI,sin,cos,abs,min,max,floor,hypot,atan2,exp,pow}=Math,TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,pr=(a,d)=>cl((t-a)/d);
const io=x=>x<.5?4*x*x*x:1-pow(-2*x+2,3)/2,eo=x=>1-pow(1-x,3),ei=x=>x*x*x;
const back=x=>x<=0?0:x>=1?1:1+2.7*pow(x-1,3)+1.7*pow(x-1,2);
const spring=(a,fr=3,dm=5)=>t<a?0:exp(-(t-a)*dm)*sin((t-a)*fr*TAU);
const rnd=n=>{const x=sin(n*127.1+31.7)*43758.5453;return x-floor(x)};
const L=(s,i)=>TL.lines.filter(l=>l.s==s)[i];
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
 for(const d of[-1,1])at(x+d*27*s,y,0,s,s*b*w,()=>{el(0,0,27,44,'#fffaf0',7);
  if(o.dizzy){P(k=>{for(let i=0;i<40;i++){const a=i*.42+t*9,r=i*.55;k[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r*1.4)}},null,5)}
  else if(o.sh){P(k=>{k.moveTo(-15,-14*d*0-14);k.lineTo(d*10,2);k.lineTo(-15,16)},null,8)}
  else{P(k=>{const px=lx*11,py=ly*16+6,a=-.55+(lx<0?PI:0)*0;k.moveTo(px,py);k.ellipse(px,py,14,25,0,a+.45,a-.45+TAU);k.closePath()},INK,0)}});
 if(o.brow)for(const d of[-1,1])P(k=>{k.moveTo(x+d*8*s,y-(50-(o.brow>0?-o.brow*14:0))*s+o.brow*22*s);k.lineTo(x+d*52*s,y-58*s-o.brow*4*s)},null,10*s)}
function mouth(x,y,s,op,m='smile'){at(x,y,0,s,s,()=>{
 if(m=='o'){el(0,4,16,22,'#5a1512',7);return}
 if(m=='grit'){rr(-34,-14,68,30,12,'#fffaf0',7);P(k=>{for(const q of[-17,0,17]){k.moveTo(q,-14);k.lineTo(q,16)}k.moveTo(-34,1);k.lineTo(34,1)},null,4);return}
 if(m=='sad'){P(k=>{k.moveTo(-28,16);k.quadraticCurveTo(0,-14,28,16)},null,8);return}
 if(op<.12){P(k=>{k.moveTo(-40,-6);k.quadraticCurveTo(0,34,40,-6)},null,9)}
 else{const h=14+op*46;P(k=>{k.moveTo(-40,-8);k.quadraticCurveTo(0,8,40,-8);k.bezierCurveTo(34,h,-34,h,-40,-8);k.closePath()},'#5a1512',8);c.save();c.beginPath();c.moveTo(-36,-4);c.quadraticCurveTo(0,10,36,-4);c.bezierCurveTo(30,h-5,-30,h-5,-36,-4);c.clip();el(0,h*.82,22,h*.32,RED,0);c.restore()}
 P(k=>{for(const d of[-1,1]){k.moveTo(d*48,-16);k.quadraticCurveTo(d*40,-10,d*38,0)}},null,6)})}
// ---- arti "a tubo"
function hose(x0,y0,x1,y1,bend,w=22){const mx=(x0+x1)/2-(y1-y0)*bend,my=(y0+y1)/2+(x1-x0)*bend;P(k=>{k.moveTo(x0,y0);k.quadraticCurveTo(mx,my,x1,y1)},null,w);P(k=>{k.moveTo(x0-3,y0-3);k.quadraticCurveTo(mx-4,my-4,x1-3,y1-3)},null,w*.14,'#8d7d6c');return atan2(y1-my,x1-mx)}
function glove(x,y,a,pose='open',s=1,flip=1){at(x,y,a,s,s*flip,()=>{const f=(x0,y0,x1,y1,w=22)=>{const g=k=>{k.moveTo(x0,y0);k.lineTo(x1,y1)};P(g,null,w+13);return()=>P(g,null,w,'#fffaf0')};let F;
 if(pose=='open')F=[f(30,-14,62,-34),f(36,0,74,-4),f(30,14,62,26),f(14,-20,20,-52)];
 else if(pose=='point')F=[f(30,-10,92,-12),f(34,8,42,8,24),f(14,-20,26,-46)];
 else if(pose=='thumb')F=[f(20,-14,22,-62),f(32,0,40,0,26),f(30,14,36,14)];
 else F=[f(30,-13,36,-13,24),f(33,3,40,3,24),f(28,16,34,16,20),f(14,-14,36,-26,18)];
 el(18,0,32,29,'#fffaf0',8);F.forEach(q=>q());el(18,0,27,24,'#fffaf0',0);P(k=>{for(const q of[-9,1,11]){k.moveTo(8,q);k.lineTo(22,q)}},null,4);
 P(k=>k.roundRect(-22,-26,24,52,12),'#fffaf0',8)})}
function shoe(x,y,d=1,r=0,s=1){at(x,y,r,d*s,s,()=>{P(k=>{k.moveTo(-28,8);k.bezierCurveTo(-34,-46,16,-36,30,-24);k.bezierCurveTo(74,-32,96,2,82,14);k.lineTo(-24,14);k.closePath()},WOOD,8);P(k=>{k.moveTo(-28,10);k.lineTo(84,10)},null,10);P(k=>{k.moveTo(44,-16);k.quadraticCurveTo(58,-20,68,-10)},null,6,'#d79a6c')})}
// ---- sfondi
function rays(x,y,a,b,n=16,rot=t*.15){c.fillStyle=a;c.fillRect(-60,-60,W+120,H+120);c.fillStyle=b;for(let i=0;i<n;i++){const q=rot+i*TAU/n;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(q)*2600,y+sin(q)*2600);c.lineTo(x+cos(q+PI/n)*2600,y+sin(q+PI/n)*2600);c.fill()}}
function shade(x,y,r0,r1,a){const g=c.createRadialGradient(x,y,r0,x,y,r1);g.addColorStop(0,'rgba(30,14,8,0)');g.addColorStop(1,`rgba(30,14,8,${a})`);c.fillStyle=g;c.fillRect(-60,-60,W+120,H+120)}
function stage(open=1){rays(540,900,'#d9a24a','#e6b965',18);shade(540,950,300,1150,.55);
 P(k=>k.rect(-40,1490,W+80,500),'#a8683c',10);P(k=>{for(let i=-9;i<10;i++){k.moveTo(540+i*70,1490);k.lineTo(540+i*170,1960)}},null,6,'#6d3c22');
 const g=c.createRadialGradient(540,1580,20,540,1580,430);g.addColorStop(0,'rgba(255,240,190,.75)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.save();c.translate(0,1100);c.scale(1,.3);c.fillRect(0,900,W,1400);c.restore();
 for(const d of[-1,1])at(d<0?0:W,0,0,-d,1,()=>{const w=lerp(560,150,open),sw=sin(t*1.8)*8;for(let i=3;i>=0;i--){const x=w*(i+1)/4;P(k=>{k.moveTo(-60,-40);k.lineTo(x,-40);k.quadraticCurveTo(x+18+sw,900,x-14+sw,1560);k.quadraticCurveTo(x-w/8,1590,x-w/4,1560);k.lineTo(-60,1560);k.closePath()},i%2?'#a92f22':RED,9)}});
 P(k=>{k.moveTo(-40,-40);k.lineTo(W+40,-40);k.lineTo(W+40,130);for(let i=0;i<6;i++){const x=W+40-i*193.3;k.quadraticCurveTo(x-96,250+sin(t*2+i)*8,x-193.3,130)}k.closePath()},'#8e2519',10);P(k=>{for(let i=0;i<6;i++){const x=W+40-i*193.3;k.moveTo(x,120);k.quadraticCurveTo(x-96,238+sin(t*2+i)*8,x-193.3,120)}},null,12,MUST)}
function gear(x,y,r,n,a,f){P(k=>{for(let i=0;i<n*4;i++){const q=a+i*TAU/(n*4),R=(i%4<2)?r:r*.82;k[i?'lineTo':'moveTo'](x+cos(q)*R,y+sin(q)*R)}k.closePath()},f,9);el(x,y,r*.34,r*.34,'#c8b083',9)}
function shop(){rays(540,850,'#ecd6a2','#e2c688',20,t*.08);c.save();c.globalAlpha=.5;gear(90,1330,190,12,t*.5,'#cfae72');gear(985,560,150,10,-t*.6,'#cfae72');gear(960,1010,105,8,t*.8,'#d8bb80');c.restore();
 P(k=>k.rect(-40,1600,W+80,400),'#7f4a2c',10);P(k=>{for(let i=0;i<5;i++){k.moveTo(-40,1660+i*66);k.lineTo(W+40,1660+i*66)}},null,5,'#57301c');shade(540,900,500,1250,.5)}
function speed(x,y,n,col,r0=420,a=1){c.save();c.globalAlpha=a;for(let i=0;i<n;i++){const q=rnd(i+floor(t*15)*13)*TAU,w=.012+rnd(i+5)*.03,r=r0*(1+rnd(i+floor(t*15))*.5);c.fillStyle=col;c.beginPath();c.moveTo(x+cos(q)*r,y+sin(q)*r);c.lineTo(x+cos(q-w)*2200,y+sin(q-w)*2200);c.lineTo(x+cos(q+w)*2200,y+sin(q+w)*2200);c.fill()}c.restore()}
// ---- etichette
function label(s,x,y,a,ax,ay,col=RED,sz=60){const k=back(pr(a,.35));if(k<=0)return;c.font=`${sz}px LG`;const w=c.measureText(s).width+54;const dx=ax-x,dy=ay-y,d=hypot(dx,dy),h=sz*.95;
 const u0=min((w/2+4)/max(1,abs(dx)),(h/2+8)/max(1,abs(dy)));if(ax!=null&&u0<1){const x0=x+dx*u0,y0=y+dy*u0,x1=lerp(x0,ax,k),y1=lerp(y0,ay,k),q=atan2(y1-y0,x1-x0);P(z=>{z.moveTo(x0,y0);z.lineTo(x1,y1)},null,13);poly([[x1+cos(q)*16,y1+sin(q)*16],[x1+cos(q+2.4)*32,y1+sin(q+2.4)*32],[x1+cos(q-2.4)*32,y1+sin(q-2.4)*32]],INK,4)}
 at(x,y,sin(t*4+x)*.02,k,k,()=>{rr(-w/2+7,-h/2+2,w,h+12,18,INK,0);rr(-w/2,-h/2-6,w,h+12,18,col,8);txt(s,0,5,sz,CREAM,{lw:0})})}
function caption(l){const k=back(pr(l.a-.08,.28));if(k<=0)return;c.font='64px LG';const words=[];let hot=0;for(let w of l.cap.split(' ')){const n=w.split('*').length-1,h=hot||n>0;if(n==1)hot=!hot;w=w.replaceAll('*','');words.push([w.toUpperCase(),h])}
 let size=68,rows;for(;;size-=2){c.font=size+'px LG';rows=[[]];let x=0;const sp=c.measureText(' ').width*1.15;for(const w of words){const m=c.measureText(w[0]).width;if(x&&x+m>800){rows.push([]);x=0}rows.at(-1).push([w[0],w[1],m]);x+=m+sp}if(rows.length<=2)break}
 const sp=c.measureText(' ').width*1.15,lh=size*1.12,h=rows.length*lh+56;const ws=rows.map(r=>r.reduce((a,w)=>a+w[2]+sp,-sp)),bw=max(...ws)+90;
 at(540,345,sin(t*2.2)*.006,k,k*(1+.05*spring(l.a,2,6)),()=>{for(const d of[-1,1])poly([[d*(bw/2-30),-h/2+26],[d*(bw/2+46),-h/2+26],[d*(bw/2+18),6],[d*(bw/2+46),h/2+20],[d*(bw/2-30),h/2+20]],'#a92f22',8);
  rr(-bw/2+8,-h/2+10,bw,h,26,INK,0);rr(-bw/2,-h/2,bw,h,26,CREAM,9);rr(-bw/2+13,-h/2+13,bw-26,h-26,16,null,3,WOOD);
  rows.forEach((r,i)=>{let x=-ws[i]/2;const y=-h/2+28+lh*(i+.5)+5;for(const w of r){txt(w[0],x,y,size,w[1]?RED:INK,{lw:0,al:'left'});x+=w[2]+sp}})})}
function iris(r,x=540,y=960){c.save();c.beginPath();c.rect(-60,-60,W+120,H+120);c.arc(x,y,max(0,r),0,TAU,true);c.fillStyle='#120b08';c.fill();c.restore();if(r>2)el(x,y,r,r,null,14,0,'#120b08')}
// ---- composizione + pellicola
let grains=[];
function film(n){const x=octx,h=floor(n/2);
 x.globalCompositeOperation='multiply';x.fillStyle='#ffeccb';x.fillRect(0,0,W,H);
 x.globalCompositeOperation='overlay';x.globalAlpha=.3;const g=grains[h%6];x.drawImage(g,-(h*97%200),-(h*61%200),1300,2200);x.globalAlpha=1;
 x.globalCompositeOperation='multiply';const v=x.createRadialGradient(540,960,620,540,960,1230);v.addColorStop(0,'#fff');v.addColorStop(1,'#8a6a50');x.fillStyle=v;x.fillRect(0,0,W,H);
 x.globalCompositeOperation='source-over';x.strokeStyle='rgba(255,246,220,.28)';x.lineWidth=2;for(let i=0;i<2;i++)if(rnd(floor(n/9)+i*77)>.55){const q=rnd(floor(n/9)*3+i)*W+sin(n*.7)*3;x.beginPath();x.moveTo(q,0);x.lineTo(q+6,H);x.stroke()}
 for(let i=0;i<5;i++)if(rnd(h*5+i)>.6){x.fillStyle=i%2?'rgba(20,10,6,.6)':'rgba(255,248,230,.6)';x.beginPath();x.ellipse(rnd(h+i*9)*W,rnd(h*3+i)*H,2+rnd(h+i)*7,1+rnd(h*2+i)*4,rnd(i+h)*3,0,TAU);x.fill()}
 x.fillStyle=`rgba(20,10,5,${.035*rnd(h+500)})`;x.fillRect(0,0,W,H)}
function renderFrame(n){t=n/TL.fps;beat=t*TL.bpm/60/2;let s=0;SC.forEach((a,i)=>{if(t>=a)s=i});c=sc.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
 c.save();S[s]();c.restore();
 for(const l of TL.lines){const nx=TL.lines[TL.lines.indexOf(l)+1];if(l.s==s&&t>=l.a-.08&&t<(nx?min(nx.a-.08,l.b+1.1):l.b+.5))caption(l)}
 if(window.sopra)sopra();
 // transizioni a iride
 if(t<.7)iris(lerp(700,1200,io(pr(.1,.6))));
 for(let i=1;i<SC.length;i++){if(NOIRIS.includes(i))continue;const a=SC[i];if(abs(t-a)<.2)iris(1180*pow(abs(t-a)/.2,1.3))}
 if(t>EV.fine){const k=pr(EV.fine,.6);iris(lerp(1200,0,io(k)),540,1200);const q=back(pr(EV.fine+.55,.4));if(q>0&&FINE)FINE(q);else if(q>0){at(540,930,-.06,q,q,()=>{txt('Fine!',0,0,330,CREAM,{font:'LO',lw:4});P(k=>{k.moveTo(-270,180);k.quadraticCurveTo(0,240,290,160)},null,14,RED)});}}
 const w=floor(n/3)%4,gx=sin(n*.9)*1.5+(rnd(floor(n/3))-.5)*3,gy=(rnd(floor(n/3)+90)-.5)*5;octx.setTransform(1,0,0,1,0,0);octx.globalCompositeOperation='source-over';octx.fillStyle='#120b08';octx.fillRect(0,0,W,H);
 octx.filter=`url(#b${w})`;octx.drawImage(sc,gx-5,gy-9,W+10,H+18);octx.filter='none';film(n)}
window.init=async()=>{TL=await(await fetch(`episodi/${EP}/timeline.json`)).json();EV=TL.ev;SC=TL.scenes;await Promise.all(['LG','LO'].map(f=>document.fonts.load('40px '+f,'ÀÈÉÙà?€«»')));
 document.getElementById('defs').innerHTML=[1,2,3,4].map((s,i)=>`<filter id="b${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".017" numOctaves="1" seed="${s*7}"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('');
 for(let i=0;i<6;i++){const g=mk(650,1100),x=g.getContext('2d'),d=x.createImageData(650,1100);for(let p=0;p<d.data.length;p+=4){const v=128+(rnd(p*.013+i*991)-.5)*150;d.data[p]=d.data[p+1]=d.data[p+2]=v;d.data[p+3]=255}x.putImageData(d,0,0);grains.push(g)}
 return floor(TL.end*TL.fps)};
if(!navigator.webdriver)init().then(N=>{const a=new Audio(`episodi/${EP}/audio.wav`);document.body.onclick=()=>{a.play();(function f(){renderFrame(min(N-1,floor(a.currentTime*TL.fps)));requestAnimationFrame(f)})()};renderFrame(60)});
