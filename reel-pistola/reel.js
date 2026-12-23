// Reel "Come funziona una pistola" - cartone rubber hose, ogni fotogramma e' funzione del tempo.
const W=1080,H=1920,INK='#1b1310',CREAM='#f6e6c2',RED='#c93f2c',MUST='#e5a83a',TEAL='#4c8b86',STEEL='#8fa9a8',DSTEEL='#5d7776',BRASS='#e7b850',COPPER='#cc7443',WOOD='#9a5b35';
const out=document.getElementById('c'),octx=out.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const sc=mk(W,H);let c=sc.getContext('2d');
let TL,EV,SC,t=0,beat=0;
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
// Pino, la cartuccia presentatrice. (x,y)=suolo tra i piedi
function host(x,y,s,o={}){const b=beat%1,bop=o.still?0:abs(sin(b*PI))*16,sq=(1+(o.still?0:.05*cos(b*TAU)))*(1+(o.sq||0)),talk=o.talk??TL.talk[floor(t*TL.fps)]??0,sw=o.still?0:sin(beat*PI)*.05;
 at(x,y,o.r||0,s,s,()=>{const by=-130-bop-(o.jump||0),hx=[-(o.hipx||0),0][1];
 const k1=o.kick&&(floor(beat)%2),k2=o.kick&&!k1,ju=o.jump||0;
 const fl=[-62-(k1?70:0),-10-(k1?60*sin(b*PI):0)-ju*.75],fr=[62+(k2?70:0),-10-(k2?60*sin(b*PI):0)-ju*.75];
 hose(-36,by-10,fl[0],fl[1]-26,.22);hose(36,by-10,fr[0],fr[1]-26,-.22);shoe(fl[0],fl[1],-1,k1?.4:0);shoe(fr[0],fr[1],1,k2?-.4:0);
 at(0,by,sw+(o.lean||0),1/Math.sqrt(sq),sq,()=>{
  const lh=o.lh||[-190,-120+sin(beat*PI)*30],rh=o.rh||[190,-120-sin(beat*PI)*30];
  const armL=()=>{const a=hose(-92,-170,lh[0],lh[1],o.lb??.3);glove(lh[0],lh[1],o.la??a,o.lp||'open',.95,-1)},armR=()=>{const a=hose(92,-170,rh[0],rh[1],o.rb??-.3);glove(rh[0],rh[1],o.ra??a,o.rp||'open',.95)};
  if(!o.front)armL(),armR();
  const cut=o.cut||0;
  // bossolo
  P(k=>k.roundRect(-108,-24,216,30,10),BRASS);rr(-94,-46,188,24,6,'#b98932');
  P(k=>{k.moveTo(-100,-46);k.lineTo(-100,-250);k.quadraticCurveTo(0,-232,100,-250);k.lineTo(100,-46);k.closePath()},BRASS);
  P(k=>{k.moveTo(-76,-66);k.lineTo(-76,-226)},null,14,'#fbe3a0');P(k=>{k.moveTo(80,-60);k.lineTo(80,-228)},null,12,'#b98932');
  // proiettile (testa)
  P(k=>{k.moveTo(-96,-246);k.bezierCurveTo(-96,-400,-52,-478,0,-486);k.bezierCurveTo(52,-478,96,-400,96,-246);k.quadraticCurveTo(0,-226,-96,-246);k.closePath()},COPPER);
  P(k=>{k.moveTo(-66,-330);k.quadraticCurveTo(-54,-420,-20,-448)},null,12,'#f0ae7c');
  if(o.glow){c.save();c.globalAlpha=o.glow;P(k=>{k.moveTo(-96,-246);k.bezierCurveTo(-96,-400,-52,-478,0,-486);k.bezierCurveTo(52,-478,96,-400,96,-246);k.quadraticCurveTo(0,-226,-96,-246);k.closePath()},'#ffd98a',12,RED);c.restore()}
  if(cut>0){const h=176*cut;c.save();rr(-72,-60-h,144,h,14,'#4b2a1c',8);c.beginPath();c.roundRect(-68,-56-h,136,max(1,h-8),12);c.clip();
   const pw=o.pow||0;for(let i=0;i<44;i++){const gx=-58+(i%8)*16.5+rnd(i)*6,gy=-74-floor(i/8)*22-rnd(i+9)*8-pw*abs(sin(t*11+i))*12;el(gx,gy,10,9,pw?(i%3?MUST:RED):'#7c7466',4)}c.restore();
   if(o.prim!=null)el(0,-10,30*(1+.35*o.prim),20*(1+.35*o.prim),o.prim>0?RED:STEEL,8)}
  // volto
  eyes(0,-346,.98,{lx:o.lx,ly:o.ly,sd:o.sd||0,wide:o.wide,brow:o.brow,sh:o.sh});mouth(0,-276,.9,talk,o.m);
  if(o.front)armL(),armR();
 })})}
// ---- cartuccia di lato (nella pistola), origine: fondello, centro
function round(x,y,r=0,o={}){at(x,y,r,o.s||1,o.s||1,()=>{const sd=o.sd||0;
 if(!o.nobullet)P(k=>{k.moveTo(74,-19);k.bezierCurveTo(104,-19,118,-8,120,0);k.bezierCurveTo(118,8,104,19,74,19);k.closePath()},COPPER,5);
 rr(4,-22,74,44,4,o.empty?'#d1a040':BRASS,5);rr(0,-23,9,46,3,'#b98932',4);P(k=>{k.moveTo(16,-13);k.lineTo(66,-13)},null,5,'#fbe3a0');
 if(o.nobullet)el(78,0,6,19,'#3a2015',5);
 if(o.face!==0){eyes(44,-3,.3,{sd,lx:o.lx??sin(t*1.7+sd),dizzy:o.dizzy,wide:o.wide,ly:o.ly});mouth(44,14,.22,o.op||0,o.m)}})}
// ---- pistola in sezione. st:{sl 0..1 carrello, tr 0..1 grilletto, fp 0..1 percussore, mag, ch}
const TRAV=190;
function gun(st){const s=-st.sl*TRAV,tr=st.tr||0,mg=st.mag||0;
 // fusto
 P(k=>{k.moveTo(-6,104);k.lineTo(770,140);k.lineTo(770,192);k.lineTo(470,196);k.lineTo(300,196);k.lineTo(286,300);k.lineTo(238,612);k.quadraticCurveTo(236,636,210,636);k.lineTo(-14,636);k.quadraticCurveTo(-44,632,-40,600);k.lineTo(38,250);k.quadraticCurveTo(44,190,-30,150);k.quadraticCurveTo(-46,118,-6,104);k.closePath()},TEAL,11);
 P(k=>{for(let i=0;i<6;i++){k.moveTo(24-i*11,330+i*46);k.lineTo(52-i*11,326+i*46)}},null,9,'#2f5d59');
 // ponticello
 P(k=>{k.moveTo(296,250);k.quadraticCurveTo(300,322,372,322);k.quadraticCurveTo(462,322,466,196)},null,34);P(k=>{k.moveTo(296,250);k.quadraticCurveTo(300,322,372,322);k.quadraticCurveTo(462,322,466,196)},null,17,TEAL);
 // caricatore
 const sk=y=>-(y-125)*.19;poly([[92,102],[246,102],[246+sk(610),610],[92+sk(610),610]],'#2b1a14',8);
 c.save();c.beginPath();c.moveTo(94,60);c.lineTo(262,60);c.lineTo(246+sk(606),606);c.lineTo(94+sk(606),606);c.closePath();c.clip();
 const n=st.n??5,top=125+(1-(st.lift??1))*50;const fy=top+n*47-12;coil(168+sk(604),604,168+sk(fy+14),fy+14,5,46,9,MUST);rr(102+sk(fy),fy,132,22,8,RED,6);
 for(let i=(st.skip||0);i<n;i++){const y=top+i*47+sin(t*9+i)*(st.jig||0)*3;round(108+sk(y),y,0,{sd:i*1.9,wide:st.scare?1.25:1,m:st.scare?'o':'smile',op:st.scare?1:0,ly:st.up?-1:0})}
 c.restore();
 // carrello: parete di fondo
 rr(s,0,822,102,12,DSTEEL,10);
 // canna
 poly([[250,100],[430,100],[418,140],[256,140]],'#6d6a63',7);
 rr(250,26,586,78,8,'#a9a79c',9);rr(250,41,130,48,4,'#33221b',5);P(k=>k.rect(378,45,460,40),'#33221b',5);
 c.save();c.beginPath();c.rect(382,47,454,36);c.clip();P(k=>{for(let i=0;i<14;i++){k.moveTo(380+i*36,84);k.lineTo(410+i*36,46)}},null,5,'#8a6a52');c.restore();
 // molla di recupero
 coil(434,121,786+s,121,floor(13),12,6,MUST);
 // cartuccia in canna / in movimento
 if(st.gas)for(let i=0;i<9;i++){const u=(i/9+t*1.6)%1;puff(330+u*500,65,12+8*sin(i*3+t*20),i%2?MUST:CREAM,4,i)}
 if(st.ch)round(st.ch.x,st.ch.y,st.ch.r||0,st.ch);
 // carrello: davanti
 rr(400+s,-2,424,30,10,STEEL,9);rr(782+s,98,42,44,8,STEEL,9);P(k=>{k.moveTo(420+s,8);k.lineTo(790+s,8)},null,6,'#d3e2dc');rr(776+s,-20,26,20,5,RED,7);
 P(k=>{k.moveTo(s+12,-2);k.lineTo(s+250,-2);k.lineTo(s+250,54);k.lineTo(s+250,98);k.lineTo(s+2,98);k.quadraticCurveTo(s-8,40,s+12,-2);k.closePath()},STEEL,10);
 P(k=>{for(let i=0;i<5;i++){k.moveTo(s+26+i*15,8);k.lineTo(s+20+i*15,34)}},null,6,DSTEEL);rr(s+18,-22,34,20,5,RED,7);
 rr(s+26,46,226,38,5,'#33221b',6);
 const f=st.fp||0,fx=s+92+f*40;coil(s+32,65,fx,65,5,11,6,RED);
 rr(fx,51,74,28,9,CREAM,6);poly([[fx+72,58],[fx+134,61],[fx+134,69],[fx+72,72]],CREAM,5);
 eyes(fx+36,63,.24,{lx:1,brow:0});P(k=>{k.moveTo(fx+22,48);k.lineTo(fx+34,53);k.moveTo(fx+50,48);k.lineTo(fx+38,53)},null,4);
 // leva + grilletto
 at(338,176,0,1,1,()=>{c.rotate(tr*.42);P(k=>{k.moveTo(-16,-14);k.lineTo(20,-14);k.quadraticCurveTo(26,50,-2,112);k.quadraticCurveTo(-26,112,-22,98);k.quadraticCurveTo(-2,50,-16,-14);k.closePath()},RED,8);el(2,0,9,9,CREAM,6)});
 }
function gunCam(gx,gy,z,sx,sy,r,st){at(sx,sy,r,z,z,()=>{c.translate(-gx,-gy);gun(st)})}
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
// ---- SCENE
const S=[
function(){ // gancio
 stage(io(pr(.1,.9)));const j=eo(pr(.5,.4)),land=spring(.95,3,4);
 at(540,560,-.04+sin(t*3)*.012,back(pr(.7,.5)),back(pr(.7,.5)),()=>{});
 // pistola-personaggio
 const gx=560,gy=lerp(-500,1010,pr(.55,.4)*pr(.55,.4))-abs(sin(beat*PI))*14;
 const pull=pr(L(0,1).b-.35,.12)*(1-pr(L(0,1).b,.3));
 at(gx,gy,sin(beat*PI)*.035-pull*.05,1+land*.2,1-land*.25,()=>{
  hose(-190,300,-230,520,.15,30);hose(-90,300,-40,520,-.15,30);shoe(-230,540,-1,0,1.35);shoe(-40,540,1,0,1.35);
  const wv=sin(t*9)*24;hose(-210,60,-370,-60+wv,-.3,28);glove(-370,-60+wv,-2.0,'open',1.25,-1);
  P(k=>{k.moveTo(-250,-10);k.lineTo(130,-10);k.lineTo(120,40);k.lineTo(-30,46);k.lineTo(-70,330);k.quadraticCurveTo(-74,352,-100,352);k.lineTo(-262,352);k.quadraticCurveTo(-290,350,-284,320);k.lineTo(-222,70);k.closePath()},TEAL,12);
  P(k=>{for(let i=0;i<5;i++){k.moveTo(-230-i*10,140+i*36);k.lineTo(-120-i*8,130+i*36)}},null,8,'#2f5d59');
  P(k=>{k.moveTo(-50,90);k.quadraticCurveTo(-30,150,40,140);k.quadraticCurveTo(100,130,104,34)},null,32);P(k=>{k.moveTo(-50,90);k.quadraticCurveTo(-30,150,40,140);k.quadraticCurveTo(100,130,104,34)},null,15,TEAL);
  P(k=>{k.moveTo(10-pull*16,30);k.quadraticCurveTo(34-pull*26,70,8-pull*34,112)},null,32);P(k=>{k.moveTo(10-pull*16,30);k.quadraticCurveTo(34-pull*26,70,8-pull*34,112)},null,16,RED);
  rr(300,-122,60,54,8,'#33221b',10);P(k=>k.roundRect(-290,-190,620,186,[50,26,18,26]),STEEL,12);P(k=>{k.moveTo(-230,-166);k.lineTo(290,-166)},null,12,'#d3e2dc');P(k=>{for(let i=0;i<4;i++){k.moveTo(-262+i*20,-130);k.lineTo(-268+i*20,-40)}},null,9,DSTEEL);rr(280,-216,30,28,6,RED,8);
  eyes(20,-108,1.5,{lx:sin(t*1.3),brow:.01,sd:2,wide:1+pull*.25});mouth(150,-62,1.05,pull?1:.0,'smile');});
 host(835,1640,.7,{jump:(1-j)*0+abs(sin(pr(1.1,.6)*PI))*240,lh:[-180,-330+sin(t*8)*20],lp:'point',lx:-.8,ly:-.7});
},
function(){ // cartuccia
 stage(1);const a=[0,1,2,3].map(i=>L(1,i).a),cut=back(pr(a[1]-.3,.35));
 const fly=pr(a[3]+.05,.4),x=500;
 const k=1.32;host(x,1585,k,{cut:cut*(1),pow:pr(a[2],.2)*(1-pr(a[3],.2)),prim:pr(a[1],.25)*(.6+.4*sin(t*14))*(1-pr(a[2],.2)),glow:t>a[3]?.45+.35*sin(t*12):0,lx:t>a[3]?0:.9,ly:t>a[3]?-1:t>a[1]?.8:0,
  jump:abs(sin(pr(a[0],.45)*PI))*90+abs(sin(pr(a[3]+.1,.5)*PI))*70,front:0,lh:t>a[3]?[-190,-330]:[-180,-90+sin(beat*PI)*22],rh:t<a[1]||t>a[3]?[190,-330+sin(t*9)*24]:[185,-215+sin(beat*PI)*16],wide:t>a[3]?1.15:1});
 label('INNESCO',840,1440,a[1]+.05,555,1402);label('POLVERE',205,1130,a[2]+.05,440,1250,'#b27a1e');label('PROIETTILE',780,620,a[3]+.05,590,790,'#b2592c');
},
function(){ // caricatore
 shop();const a=L(2,0),b=L(2,1),z=lerp(.98,1.5,io(pr(a.a+.35,.9))*(1-0)),q=io(pr(b.a-.15,.6));
 const gx=lerp(lerp(400,170,io(pr(a.a+.35,.9))),330,q),gy=lerp(lerp(310,360,io(pr(a.a+.35,.9))),70,q),Z=lerp(z,1.75,q);
 const pu=abs(sin((t-a.a)*5.5))*exp(-max(0,t-a.a-1.8)*2);
 gunCam(gx,gy,Z,lerp(540,480,q),lerp(lerp(830,1050,io(pr(a.a+.35,.9))),860,q),0,{sl:0,n:5,lift:t<b.a?1-pu*.35:1,jig:1,up:t<b.a,ch:{x:250,y:65,sd:9,wide:1+.2*spring(b.a+.4,3,3),op:t>b.a+.3?1:0,ly:0}});
 if(q<.5)label('MOLLA',800,1120,a.a+1.,420,1190,'#b27a1e');label('IN CANNA',600,640,b.a+.35,460,790);
 host(850,1640,.66,{lh:[-200,-300+sin(t*7)*14],lp:'point',lx:-.9,ly:-.8});
},
function(){ // grilletto e percussore
 const st=EV.strike,p=io(pr(EV.pull,.7)),hit=pr(st-.05,.05),after=t>st;
 const zq=io(pr(L(3,1).a-.15,.7)),gx=lerp(330,205,zq),gy=lerp(190,65,zq),z=lerp(1.45,3.1,zq);
 rays(540,860,after&&t<st+.1?CREAM:'#d98a4a',after&&t<st+.1?RED:'#c9743a',18,t*.3);shade(540,900,420,1250,.55);
 const sh=after?spring(st,9,6)*30:0,wind=pr(L(3,1).a+.2,st-.1-L(3,1).a-.2);
 at(sh,sh*.6,0,1,1,()=>{gunCam(gx,gy,z,540,850,sh*.0008,{sl:0,tr:p,fp:after?1:hit>0?hit:-wind*.7-.05*sin(t*40)*wind,n:5,scare:zq>.3,ch:{x:250,y:65,sd:9,wide:1+wind*.4,op:1,m:wind>.2?'o':'smile',lx:-1}});
  if(zq<.4){c.save();c.globalAlpha=1-zq*2.5;const hx=lerp(980,680,eo(pr(L(3,0).a,.45)))-p*52;at(0,0,0,1,1,()=>{const g=k=>{k.moveTo(1130,1240);k.quadraticCurveTo(1000,1010,hx-60,960)};hose(1150,1300,hx+90,1010,.2,44);glove(hx+80,1000,PI+.18,'point',2.0,-1)});c.restore()}
  if(after){const k=eo(pr(st,.18)),f=1-pr(st+.25,.3);if(f>0){at(674,850,t*2,k*f,k*f,()=>{star(0,0,11,230,110,MUST,12);star(0,0,9,130,60,CREAM,8)})}}});
 if(zq<.15)label('GRILLETTO',300,1240,L(3,0).a+.2,lerp(520,500,p),1010);if(zq>.6)label('PERCUSSORE',330,545,L(3,1).a+.6,300,800,'#b27a1e');
 if(after)at(640,1230,-.1,back(pr(st,.2)),back(pr(st,.2)),()=>txt('CLIC!',0,0,190,MUST,{sh:10}));
},
function(){ // combustione
 const ig=EV.ignite,pu=EV.push,b=pr(ig,1.5),T=pr(pu,.35),shk=(t>ig?5+14*pr(ig,pu-ig):0)*(1-T)+(t>pu?46*exp(-(t-pu)*3.2):0);
 rays(540,980,t>pu?'#e5a83a':'#7a2a1c',t>pu?CREAM:'#8f3522',22,t*(t>pu?1.5:.3));
 if(t>pu)speed(300,960,60,RED,260,.75);
 const jx=sin(t*83)*shk,jy=cos(t*71)*shk;const Z=1+.12*pr(ig,pu-ig)-.14*eo(T);
 at(540+jx,960+jy,sin(t*61)*shk*.0007,Z,Z,()=>{c.translate(-540,-960);
  // pareti
  const bul=0+ei(pr(pu,.3))*1500+(t>ig?sin(t*70)*4+22*pr(ig,pu-ig):0);
  rr(-60,560,1400,120,20,STEEL,12);rr(-60,1240,1400,120,20,STEEL,12);P(k=>{k.moveTo(0,592);k.lineTo(1100,592)},null,12,'#d3e2dc');
  rr(40,680,860,560,24,BRASS,12);rr(96,726,880,468,18,b>.05?'#8d2413':'#3a2015',12);rr(20,650,60,620,14,'#b98932',12);
  c.save();c.beginPath();c.rect(100,730,1300,460);c.clip();
  if(b>0){const g=c.createRadialGradient(130,960,10,130,960,120+1100*b);g.addColorStop(0,'#fff3c4');g.addColorStop(.45,'#f0a52e');g.addColorStop(.85,'#d2452a');g.addColorStop(1,'rgba(141,36,19,0)');c.fillStyle=g;c.fillRect(100,720,1300,480)}
  // grani di polvere
  for(let i=0;i<54;i++){const gx=165+(i%9)*62+rnd(i)*24,gy=1160-floor(i/9)*68-rnd(i+3)*20,front=130+b*640;if(front>gx+30)continue;const wake=t>ig,sh=wake?sin(t*50+i)*4:0;el(gx+sh,gy,31,28,i%2?'#8d8471':'#6f6758',7);if(i%3==0){eyes(gx+sh,gy-4,.34,{sd:i,wide:wake?1.3:1,lx:wake?-1:0});mouth(gx+sh,gy+16,.22,wake?1:0,wake?'o':'smile')}}
  // gas
  for(let i=0;i<30;i++){const a0=ig+.1+i*.045;if(t<a0)continue;const age=t-a0,k=back(cl(age*2.6)),reach=min(1,b*1.05);const x=150+rnd(i)*(520*reach)+(t>pu?ei(pr(pu,.45))*900*rnd(i+4):0),y=960+(rnd(i+8)-.5)*400+sin(t*6+i)*14;puff(x,y,k*(52+rnd(i+2)*44),[MUST,CREAM,RED,'#f0c46a'][i%4],8,t*1.6+i)}
  // nuvole con i pugni che spingono
  for(let i=0;i<3;i++){const k=back(pr(L(4,1).a+.1+i*.18,.4));if(k<=0)continue;const x=520+ei(T)*1300+[0,34,-10][i],y=830+i*135,push=sin(t*13+i*2)*20;hose(x+60,y,x+150+push,y+4,.2,24);glove(x+150+push,y+4,0,'fist',1.05);puff(x,y,86*k,i%2?CREAM:MUST,10,sin(t*3+i));eyes(x+14,y-14,.8*k,{lx:1,brow:.7,sd:i});mouth(x+16,y+38,.7*k,0,'grit')}
  // proiettile
  const st=1+(t>pu?.35*sin(pr(pu,.3)*PI):-.07*pr(ig,pu-ig));at(745+bul,960,0,st,1/st,()=>{P(k=>{k.moveTo(0,-226);k.bezierCurveTo(200,-226,350,-110,372,0);k.bezierCurveTo(350,110,200,226,0,226);k.closePath()},COPPER,12);P(k=>{k.moveTo(40,-180);k.quadraticCurveTo(190,-170,280,-80)},null,18,'#f0ae7c');
   const w=t>L(4,1).a;eyes(140,-34,1.5,{lx:w?-.9:-.4,wide:w?1.2:1,sd:3,brow:w?-.5:0});mouth(142,72,1.4,1,w?'grit':t>ig?'o':'smile')});
  c.restore();
  // punta del percussore
  el(50,960,20,58,DSTEEL,9);const f=-60+60*eo(pr(SC[4],.2));poly([[-80+f,920],[70+f,936],[108+f,960],[70+f,984],[-80+f,1000]],CREAM,11);
  if(t>ig&&t<ig+.6){const k=eo(pr(ig,.2))*(1-pr(ig+.3,.3));star(140,960,12,210*k,90*k,'#fff3c4',11,t*5)}
 });
 if(t>pu+.2){const k=back(pr(pu+.2,.22))*(1+.05*sin(t*40));star(540,960,15,470*k,300*k,RED,16,-.2+t*.4);star(540,960,15,380*k,250*k,MUST,10,.1+t*.4);at(540,965,-.09,k,k,()=>txt('BOOM!',0,0,235,CREAM,{sh:14}))}
 for(let i=0;i<26&&t>pu;i++){const q=rnd(i)*TAU,d=(500+rnd(i+1)*900)*eo(pr(pu,1)),k=1-pr(pu+.3,.8);puff(540+cos(q)*d,960+sin(q)*d,k*(30+rnd(i+6)*36),i%2?CREAM:MUST,7,i)}
 if(t>pu&&t<pu+.075){c.fillStyle=CREAM;c.fillRect(0,480,W,H)}
},
function(){ // canna rigata, poi volo
 if(t<EV.exit){const u=t-SC[5],cx=540+sin(t*2.1)*26,cy=960+cos(t*1.7)*22;c.fillStyle='#1b1310';c.fillRect(-60,-60,W+120,H+120);
  const N=26,G=12;for(let k=N;k>=0;k--){const f=(u*7)%1,zz=(k-f)*.34+.16,z0=max(.1,zz),z1=zz+.35,R=300;for(let i=0;i<G;i++){const A=z=>i*TAU/G+z*1.15+u*.4,r0=R/z0,r1=R/z1,a0=A(z0),a1=A(z1),da=TAU/G+.004,lit=1-cl((k-f)/N)*.88;
   const ph=(floor(u*7)+k)%2;c.fillStyle=i%2?`rgb(${150*lit},${95*lit},${62*lit})`:`rgb(${(ph?205:190)*lit},${(ph?208:192)*lit},${(ph?190:175)*lit})`;c.beginPath();c.moveTo(cx+cos(a0)*r0,cy+sin(a0)*r0);c.arc(cx,cy,r0,a0,a0+da);c.lineTo(cx+cos(a1+da)*r1,cy+sin(a1+da)*r1);c.arc(cx,cy,r1,a1+da,a1,true);c.closePath();c.fill();
   if(k<13){c.strokeStyle=INK;c.lineWidth=max(2,11/z0*.6);c.beginPath();c.moveTo(cx+cos(a0)*r0,cy+sin(a0)*r0);c.lineTo(cx+cos(a1)*r1,cy+sin(a1)*r1);c.stroke()}}}
  shade(cx,cy,300,1300,.7);speed(cx,cy,26,CREAM,560,.4);
  const sp=u*2.2+u*u*3.2,s=lerp(.35,1.08,back(pr(SC[5]+.05,.5)));at(cx,cy,sp,s,s,()=>{for(let i=0;i<6;i++){const a=i*TAU/6;P(k=>{k.moveTo(cos(a)*285,sin(a)*285);k.arc(0,0,350,a+.1,a+.55);k.closePath()},MUST,8)}
   el(0,0,290,290,COPPER,14);P(k=>{for(let i=0;i<6;i++){const a=i*TAU/6;k.moveTo(cos(a)*284,sin(a)*284);k.quadraticCurveTo(cos(a+.3)*260,sin(a+.3)*260,cos(a+.42)*222,sin(a+.42)*222)}},null,10);el(0,0,212,212,'#dd8a55',8);P(k=>k.arc(0,0,180,PI*1.1,PI*1.45),null,16,'#f7c298');
   eyes(0,-30,2,{dizzy:u>1,lx:0,wide:1.1});mouth(0,98,1.7,.8,'smile')});
  label('RIGATURE',540,1540,L(5,0).a+.25,790,1330,'#b27a1e');
 }else{const u=t-EV.exit,D=EV.hit-EV.exit,hit=t>EV.hit,sc0=min(t,EV.hit)*900;
  c.fillStyle='#8fc0b4';c.fillRect(-60,-60,W+120,H+120);rays(850,720,'#9cc7b6','#b2d3bb',20,t*.1);
  at(850,720,sin(t*3)*.06,1,1,()=>{star(0,0,14,170,118,MUST,10,t*.6);el(0,0,108,108,'#f7cb5e',10);eyes(0,-16,.95,{lx:-1});mouth(0,46,.8,.5)});
  for(let i=0;i<5;i++){const x=((i*330-sc0*.25)%1650+1650)%1650-260,y=560+rnd(i)*330;for(const q of[[0,0,62],[70,-22,78],[150,4,58]])el(x+q[0],y+q[1],q[2],q[2]*.8,CREAM,9);P(k=>k.rect(x-40,y-10,230,46),CREAM,0)}
  const hill=(b,amp,col,v,step)=>P(k=>{k.moveTo(-60,2000);for(let x=-60;x<=W+60;x+=30)k.lineTo(x,b-abs(sin((x+sc0*v)/step))*amp);k.lineTo(W+60,2000);k.closePath()},col,10);
  hill(1420,210,'#79a672',.35,330);hill(1540,130,'#5f8f5b',.7,240);
  for(let i=0;i<5;i++){const x=((i*420-sc0*.9)%2100+2100)%2100-300,b=1+sin(beat*TAU+i)*.05;at(x,1590,sin(beat*PI+i)*.05,1,b,()=>{rr(-18,-120,36,140,8,WOOD,9);puff(0,-190,105,'#3f7a4c',10,i);eyes(0,-196,.75,{sd:i,lx:1});mouth(0,-140,.6,.3)})}
  P(k=>k.rect(-60,1580,W+120,500),'#c79a57',10);P(k=>{for(let i=0;i<8;i++){const x=((i*260-sc0*1.3)%2080+2080)%2080-300;k.moveTo(x,1660+i%3*70);k.lineTo(x+140,1660+i%3*70)}},null,12,'#8d6431');
  // bersaglio
  const tx=lerp(1900,770,pr(EV.hit-.75,.75)),wob=hit?spring(EV.hit,3,2.4)*.35:0;at(tx,1600,wob,1,1,()=>{P(k=>{k.moveTo(0,0);k.lineTo(0,-420)},null,40);P(k=>{k.moveTo(0,0);k.lineTo(0,-420)},null,20,WOOD);at(0,-560,0,.62,1,()=>{for(const[r,f]of[[260,CREAM],[200,RED],[140,CREAM],[76,RED]])el(0,0,r,r,f,11)});eyes(4,-720,1,{wide:1.2,lx:-1,sh:hit&&t<EV.hit+.5});mouth(0,-425,.9,.7,hit&&t<EV.hit+.5?'grit':hit?'smile':'o')});
  const bx=hit?tx-70:lerp(-300,400,eo(pr(EV.exit,.6)))+sin(t*4)*16,by=1040+(hit?0:sin(t*7)*7),sq=hit?1-.35*spring(EV.hit,4,5)-.12:1.06;
  for(let i=0;i<9&&!hit;i++){P(k=>{const y=by-130+i*32,x=bx-150-rnd(i+floor(t*20))*60;k.moveTo(x,y);k.lineTo(x-140-rnd(i+floor(t*20)*3)*240,y)},null,9,i%2?CREAM:INK)}
  at(bx,by,wob*.5,sq,1/sq,()=>{hose(-110,60,-250,110+sin(t*20)*16,.2,22);hose(-110,20,-270,60+sin(t*20+1)*16,.2,22);shoe(-260,110+sin(t*20)*16,-1,1.2,.8);shoe(-280,56+sin(t*20+1)*16,-1,1.2,.8);
   const bd=k=>{k.moveTo(-150,-100);k.bezierCurveTo(30,-108,150,-50,176,0);k.bezierCurveTo(150,50,30,108,-150,100);k.closePath()};P(bd,COPPER,12);c.save();c.beginPath();bd(c);c.clip();for(let i=-1;i<7;i++){const x=-190+((i*70+t*520)%420);P(k=>{k.moveTo(x,-120);k.quadraticCurveTo(x+62,0,x+10,120)},null,13,'#a4542b')}c.restore();P(bd,null,12);
   eyes(28,-26,.86,{lx:1,sh:hit&&t<EV.hit+.35});mouth(34,36,.72,.8);if(!hit){hose(60,60,215,72,.2,22);glove(215,72,0,'fist',.9)}});
  if(hit){const k=back(pr(EV.hit,.25)),f=1-pr(EV.hit+.18,.25);if(f>0)star(tx-20,1040,13,380*k*f,210*k*f,CREAM,13,t*3);for(let i=0;i<34;i++){const a=rnd(i)*TAU,v=500+rnd(i+1)*700,q=t-EV.hit;at(tx+cos(a)*v*q,1040+sin(a)*v*q+900*q*q,t*8+i,1,sin(t*12+i),()=>star(0,0,5,26,12,[RED,MUST,CREAM,TEAL][i%4],6))}
   at(345,665,-.08,k,k,()=>txt('CENTRO!',0,0,138,MUST,{sh:11}))}
  if(u<.12){c.fillStyle=CREAM;c.globalAlpha=1-u/.12;c.fillRect(-60,-60,W+120,H+120);c.globalAlpha=1}
 }},
function(){ // rinculo
 shop();const k=io(pr(EV.recoil,EV.open-EV.recoil)),z=lerp(1.08,1.34,io(pr(SC[6],1.2))),e=t-EV.eject,r=spring(EV.recoil,2,2.2);
 const chX=250-k*TRAV;const out=e>0;
 at(-r*46,-abs(r)*14,-.02-r*.05,1,1,()=>{gunCam(lerp(400,300,k),lerp(260,150,k),z,540,900,0,{sl:k-.02*spring(EV.open,6,5),tr:1,fp:0,n:4,lift:.35,gas:t<EV.open-.4,scare:1,ch:out?null:{x:chX,y:65,nobullet:1,empty:1,sd:4,dizzy:1,m:'o'}});});
 if(t>EV.recoil&&t<EV.open+.25){for(let i=0;i<3;i++){const u=((t-EV.recoil)*1.7+i/3)%1;c.save();c.globalAlpha=sin(u*PI);at(560-u*330,650,0,1,1,()=>poly([[-80,0],[-10,-54],[-10,-24],[80,-24],[80,24],[-10,24],[-10,54]],RED,9));c.restore()}}
 if(out){const x=190+min(e,1.2)*265,y=770-e*1060+e*e*1040,s=1.35+e*1.5;if(e<.45){star(250,790,10,170*(1-e/.45),80*(1-e/.45),MUST,9,t*4)}for(let i=0;i<4;i++)puff(260+i*22+e*40,740-i*46-e*110,max(0,(42-i*5)*(1-e*.9)),CREAM,7,i);
  const g=e>.95,gy=g?1450-abs(sin((e-.95)*5))*110*exp(-(e-.95)*1.5):y;at(x+60,g?min(gy,1470):y,e*7,s,s,()=>round(-40,0,0,{nobullet:1,empty:1,dizzy:1,op:1,sd:4}))}
 if(!out)label('CARRELLO',800,545,EV.recoil+.15,690,650,'#3c716c');else if(e<.85)label('BOSSOLO',770,570,EV.eject+.08,480,570,'#b27a1e');else label('BOSSOLO',650,1235,EV.eject+.9,590,1345,'#b27a1e');
 host(860,1640,.62,{lh:[-150,-330],rh:[150,-330],m:out?undefined:'o',wide:1.2,ly:-1,lx:-.7,jump:abs(sin(pr(EV.recoil,.4)*PI))*90});
},
function(){ // ricarica
 shop();const cz=EV.close,k0=io(pr(EV.ret,cz-EV.ret-.35))*.62+ei(pr(cz-.35,.35))*.38,sl=1-k0,face=250-sl*TRAV;
 const lift=back(pr(SC[7]-.1,.5)),x=max(108,face),u=cl((x-108)/142),y=lerp(125,65,io(cl(u*1.5))),rot=-.3*sin(cl(u*1.5)*PI);const z=lerp(1.34,1.6,io(pr(EV.ret,1.5)));const sp=spring(cz,5,5);
 at(sp*22,0,sp*.012,1,1,()=>gunCam(lerp(300,275,k0),lerp(150,130,k0),z,540,880,0,{sl,tr:1-pr(cz,.3),n:5,skip:1,lift:1,up:1,jig:1,ch:{x,y,r:rot,sd:0,op:1,lx:1,wide:1+.25*sin(u*PI)}}));
 if(t>EV.ret&&t<cz)for(let i=0;i<3;i++){const q=((t-EV.ret)*1.5+i/3)%1;c.save();c.globalAlpha=sin(q*PI);at(420+q*330,655,0,-1,1,()=>poly([[-80,0],[-10,-54],[-10,-24],[80,-24],[80,24],[-10,24],[-10,54]],TEAL,9));c.restore()}
 label('MOLLA DI RECUPERO',690,1110,EV.ret+.1,860,890,'#b27a1e',50);
 if(t>cz){const k=back(pr(cz,.22));star(770,590,12,190*k,128*k,RED,11,t*.4);at(770,594,-.08,k,k,()=>txt('CLAC!',0,0,104,CREAM,{sh:8}))}
 host(850,1640,.62,{lh:t>cz?[-150,-300]:[-190,-250],lp:t>cz?'thumb':'point',la:t>cz?PI:undefined,lx:-.8,ly:-.7});
},
function(){ // finale
 stage(1);const b=L(8,1),q=pr(b.a-.1,.35);
 at(540,745,0,.86,.86,()=>{const k=back(pr(SC[8]+.1,.4))*(1-q);if(k>0){star(0,0,18,350*k,300*k,CREAM,12,t*.2);el(0,0,255*k,255*k,'#fffaf0',12);at(0,0,0,k,k,()=>{for(let i=0;i<12;i++){const a=i*TAU/12;P(z=>{z.moveTo(cos(a)*210,sin(a)*210);z.lineTo(cos(a)*232,sin(a)*232)},null,10)}const a=t*TAU*1.6;const h=hose(0,0,cos(a)*170,sin(a)*170,.08,18);glove(cos(a)*150,sin(a)*150,h,'point',.7);el(0,0,20,20,RED,8);txt('< 0,1 s',0,-108,84,MUST);eyes(0,80,.9,{lx:cos(a),ly:sin(a)});mouth(0,155,.8,.4)})}});
 for(let i=0;i<4;i++){const x=[130,300,780,950][i],k=1-q;at(x,1560+q*600,sin(beat*PI+i)*.12-PI/2,1.75,1.75,()=>{c.translate(abs(sin(beat*PI+i*.5))*26,0);round(0,0,0,{sd:i,face:0});at(44,0,PI/2,1,1,()=>{eyes(0,-8,.33,{sd:i,lx:x<540?1:-1});mouth(0,14,.26,.7)})});}
 const dn=1-q;host(540,1630,lerp(.95,1.3,q),{kick:q<.5,rh:q>.5?[150,-420+sin(t*5)*10]:[200,-300+sin(beat*PI)*110],rp:q>.5?'point':'open',ra:q>.5?-PI/2+sin(t*7)*.12:undefined,lh:q>.5?[-140,-40]:[-200,-300-sin(beat*PI)*110],lp:q>.5?'fist':'open',brow:q>.5?.5:0,lx:0});
}];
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
 for(const l of TL.lines){const nx=TL.lines[TL.lines.indexOf(l)+1];if(l.s==s&&t>=l.a-.08&&t<(nx?min(nx.a-.08,l.b+1.1):l.b+.5)){if(!(s==4&&t>EV.push+.05&&0))caption(l)}}
 // transizioni a iride
 if(t<.7)iris(lerp(430,1200,io(pr(.1,.6))));
 for(let i=1;i<9;i++){if(i==5||i==4)continue;const a=SC[i];if(abs(t-a)<.2)iris(1180*pow(abs(t-a)/.2,1.3))}
 if(t>EV.fine){const k=pr(EV.fine,.6);iris(lerp(1200,0,io(k)),540,1200);const q=back(pr(EV.fine+.55,.4));if(q>0){at(540,930,-.06,q,q,()=>{txt('Fine!',0,0,330,CREAM,{font:'LO',lw:4});P(k=>{k.moveTo(-270,180);k.quadraticCurveTo(0,240,290,160)},null,14,RED)});}}
 const w=floor(n/3)%4,gx=sin(n*.9)*1.5+(rnd(floor(n/3))-.5)*3,gy=(rnd(floor(n/3)+90)-.5)*5;octx.setTransform(1,0,0,1,0,0);octx.globalCompositeOperation='source-over';octx.fillStyle='#120b08';octx.fillRect(0,0,W,H);
 octx.filter=`url(#b${w})`;octx.drawImage(sc,gx-5,gy-9,W+10,H+18);octx.filter='none';film(n)}
window.init=async()=>{TL=await(await fetch('timeline.json')).json();EV=TL.ev;SC=TL.scenes;await Promise.all(['LG','LO'].map(f=>document.fonts.load('40px '+f,'ÀÈà?')));
 document.getElementById('defs').innerHTML=[1,2,3,4].map((s,i)=>`<filter id="b${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".017" numOctaves="1" seed="${s*7}"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('');
 for(let i=0;i<6;i++){const g=mk(650,1100),x=g.getContext('2d'),d=x.createImageData(650,1100);for(let p=0;p<d.data.length;p+=4){const v=128+(rnd(p*.013+i*991)-.5)*150;d.data[p]=d.data[p+1]=d.data[p+2]=v;d.data[p+3]=255}x.putImageData(d,0,0);grains.push(g)}
 return floor(TL.end*TL.fps)};
if(!navigator.webdriver)init().then(N=>{const a=new Audio('audio.wav');document.body.onclick=()=>{a.play();(function f(){renderFrame(min(N-1,floor(a.currentTime*TL.fps)));requestAnimationFrame(f)})()};renderFrame(60)});
