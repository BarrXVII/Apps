// Scenografie e oggetti di Natale condivisi
const COL=[RED,MUST,'#4f9a5b','#4a86b0','#d9743a'],VERDE='#3f7a4c';
const buio=a=>{if(a>0){c.fillStyle=`rgba(18,16,38,${a})`;c.fillRect(-60,-60,W+120,H+120)}};
function neve(n=60,y1=H,lw=3){for(let i=0;i<n;i++){const v=90+rnd(i)*150,x=(rnd(i+3)*W+sin(t*1.2+i)*30),y=(rnd(i+7)*y1+t*v)%y1;el(x,y,5+rnd(i+1)*7,5+rnd(i+1)*7,'#fffaf0',lw)}}
function ghirlanda(y=60){P(k=>{for(let i=0;i<4;i++){const x=-40+i*290;k.moveTo(x,y);k.quadraticCurveTo(x+145,y+130,x+290,y)}},null,50);P(k=>{for(let i=0;i<4;i++){const x=-40+i*290;k.moveTo(x,y);k.quadraticCurveTo(x+145,y+130,x+290,y)}},null,33,VERDE);
 for(let i=0;i<4;i++)for(const u of[.2,.5,.8]){const x=-40+i*290+u*290,yy=y+4*65*u*(1-u);el(x,yy+14,17,17,COL[(i*3+u*10|0)%5],7)}}
function finestra(x,y,w,h,luna=1){rr(x-22,y-22,w+44,h+44,12,WOOD,10);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#27405e';c.fillRect(x,y,w,h);if(luna)el(x+w*.7,y+h*.28,34,34,'#f7e3a0',6);P(k=>{k.moveTo(x-20,y+h+20);k.lineTo(x-20,y+h*.8);k.quadraticCurveTo(x+w*.4,y+h*.62,x+w+20,y+h*.84);k.lineTo(x+w+20,y+h+20);k.closePath()},'#fffaf0',7);
 for(let i=0;i<16;i++)el(x+rnd(i)*w+sin(t+i)*8,y+(rnd(i+4)*h+t*(40+30*rnd(i)))%h,5,5,'#fffaf0',0);c.restore();P(k=>{k.rect(x,y,w,h);k.moveTo(x+w/2,y);k.lineTo(x+w/2,y+h);k.moveTo(x,y+h/2);k.lineTo(x+w,y+h/2)},null,18);P(k=>{k.moveTo(x+w/2,y);k.lineTo(x+w/2,y+h);k.moveTo(x,y+h/2);k.lineTo(x+w,y+h/2)},null,8,WOOD)}
function salotto(){c.fillStyle='#4f8676';c.fillRect(-60,-60,W+120,H+120);c.fillStyle='#5b9382';for(let i=0;i<9;i++)c.fillRect(i*140-40,-60,70,1700);shade(540,900,420,1250,.5);finestra(745,560,250,330);
 P(k=>k.rect(-40,1340,W+80,190),'#8a4a30',9);P(k=>{for(let i=0;i<8;i++)k.roundRect(i*150-30,1370,110,130,8)},null,6,'#5e2f1e');P(k=>k.rect(-40,1530,W+80,460),'#a8683c',10);P(k=>{for(let i=0;i<5;i++){k.moveTo(-40,1600+i*74);k.lineTo(W+40,1600+i*74)}},null,6,'#6d3c22');el(470,1660,520,90,'#a92f22',10);el(470,1660,450,68,null,6,0,MUST);ghirlanda()}
// lucina: base in (x,y), vetro verso l'alto (110*s)
function lucina(x,y,s,rot,col,on=1,o={}){at(x,y,rot,s,s,()=>{if(on>0&&!o.rotta){const g=c.createRadialGradient(0,-60,20,0,-60,170);g.addColorStop(0,`rgba(255,236,160,${.8*on})`);g.addColorStop(1,'rgba(255,236,160,0)');c.fillStyle=g;c.fillRect(-170,-230,340,340)}
 rr(-23,-4,46,34,7,VERDE,7);
 if(o.rotta){P(k=>{k.moveTo(-22,-2);k.bezierCurveTo(-50,-24,-48,-50,-40,-62);k.lineTo(-22,-46);k.lineTo(-10,-74);k.lineTo(6,-44);k.lineTo(22,-70);k.lineTo(40,-52);k.bezierCurveTo(46,-30,40,-16,22,-2);k.closePath()},'#4a4038',8);eyes(0,-32,.34,{dizzy:1,sd:x});for(let i=0;i<3;i++){const u=(t*.7+i/3)%1;c.save();c.globalAlpha=1-u;puff(sin(t*3+i)*14,-80-u*120,14+u*22,'#6d6259',5,i);c.restore()}return}
 const G=k=>{k.moveTo(-22,-2);k.bezierCurveTo(-60,-34,-46,-92,0,-118);k.bezierCurveTo(46,-92,60,-34,22,-2);k.closePath()};P(G,col,8);if(on<1){c.save();c.globalAlpha=.62*(1-on);P(G,'#2a2030',0);c.restore();P(G,null,8)}
 P(k=>{k.moveTo(-28,-46);k.quadraticCurveTo(-28,-70,-14,-86)},null,8,on>.5?'#fffaf0':'#8b8078');
 if(o.face!==0){eyes(2,-52,.42,{sd:x+y,lx:o.lx,ly:o.ly,wide:o.wide});mouth(2,-22,.32,on>.5?(o.op??.5):0,on>.5?o.m:'sad')}})}
// albero alto circa 1080*s, (x,y)=base; on(i) luminosita'; ritorna le posizioni delle lucine
function albero(x,y,s,on,o={}){const B=[];at(x,y,sin(t*1.7)*.008,s,s,()=>{P(k=>{k.moveTo(-90,-110);k.lineTo(90,-110);k.lineTo(68,0);k.lineTo(-68,0);k.closePath()},'#a92f22',10);rr(-100,-132,200,34,12,MUST,9);rr(-34,-210,68,84,6,WOOD,9);
 const T=[[-190,330,350],[-430,265,330],[-650,190,310]];T.forEach(([b,w,h],q)=>P(k=>{const z=sin(t*2+q)*5;k.moveTo(z,b-h);k.quadraticCurveTo(w*.4,b-h*.45,w+z,b);const n=6;for(let i=0;i<n;i++){const x0=w-i*2*w/n,x1=x0-2*w/n;k.quadraticCurveTo((x0+x1)/2+z,b+46,x1+z,b)}k.quadraticCurveTo(-w*.4,b-h*.45,z,b-h);k.closePath()},q%2?'#47895a':VERDE,11));
 [[-255,250,5],[-480,200,4],[-700,130,3]].forEach(([b,w,n],q)=>{P(k=>{k.moveTo(-w,b-40);k.quadraticCurveTo(0,b+90,w,b-40)},null,8,'#1f3b28');for(let i=0;i<n;i++){const u=(i+.5)/n,xx=-w+2*w*u,yy=b-40+260*u*(1-u)*1;B.push([xx,yy,B.length])}});
 for(const[bx,by,i]of B)lucina(bx,by+8,.62,PI+(bx/900),COL[i%5],on(i),{face:0,rotta:o.rotta===i});
 if(o.dorme){P(k=>{for(const d of[-1,1]){k.moveTo(d*48-26,-560);k.quadraticCurveTo(d*48,-540,d*48+26,-560)}},null,9);mouth(0,-516,.6,0,'o')}else{eyes(0,-572,1.15,{lx:o.lx||0,ly:o.ly||0,sd:3,wide:o.wide});mouth(0,-506,.9,o.op??.4,o.m)}
 const l=on(99);if(l>0){const g=c.createRadialGradient(0,-985,20,0,-985,190);g.addColorStop(0,`rgba(255,236,150,${.8*l})`);g.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=g;c.fillRect(-190,-1175,380,380)}star(0,-985,5,72,32,l>.5?MUST:'#8d7440',10,-PI/2)});return B.map(b=>[x+b[0]*s,y+b[1]*s])}
// percorsi per i fili e gli elettroni
function strada(p,closed=1){const q=closed?[...p,p[0]]:p,d=[0];for(let i=1;i<q.length;i++)d.push(d[i-1]+hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const L0=d.at(-1);return{q,len:L0,pos(u){u=((u%1)+1)%1*L0;let i=1;while(d[i]<u)i++;const k=(u-d[i-1])/(d[i]-d[i-1]);return[lerp(q[i-1][0],q[i][0],k),lerp(q[i-1][1],q[i][1],k),atan2(q[i][1]-q[i-1][1],q[i][0]-q[i-1][0])]}}}
function filo(p,closed=1){const g=k=>{p.forEach((q,i)=>k[i?'lineTo':'moveTo'](q[0],q[1]));if(closed)k.closePath()};P(g,null,25);P(g,null,12,'#5fa070')}
function elettrone(x,y,s,run=1,sd=0,o={}){at(x,y,sin(t*9+sd)*.1,s,s,()=>{const f=t*16*run+sd;for(const d of[-1,1])P(k=>{k.moveTo(d*9,20);k.quadraticCurveTo(d*14+sin(f+d)*10,34,d*8+sin(f+d*1.57)*18,42-max(0,cos(f+d*1.57))*10*run)},null,8);el(0,0,30,30,'#79c4d6',7);P(k=>{k.moveTo(-8,-20);k.lineTo(8,-20)},null,7,'#fffaf0');eyes(0,-3,.34,{sd,lx:o.lx||0,wide:o.wide});mouth(0,14,.24,o.m?0:.6,o.m)})}
function presa(x,y,s=1){at(x,y,0,s,s,()=>{rr(-70,-56,140,112,20,'#fffaf0',10);rr(-54,-42,108,84,14,'#e9dcc0',5);eyes(0,-8,.5,{sd:8});mouth(0,24,.4,.4)})}
function esplode(x,y,a,R=190,par='PUF!'){if(t<a)return;for(let i=0;i<18;i++){const q=t-a,g=rnd(i)*TAU,v=260+rnd(i+2)*420;if(q<1.4)at(x+cos(g)*v*q,y+sin(g)*v*q+700*q*q,t*9+i,1,1,()=>poly([[-9,8],[0,-13],[10,7]],COL[i%5],4))}
 const k=back(pr(a,.2)),f=1-pr(a+.55,.25);if(f>0){star(x,y,12,R*k*f,R*.62*k*f,MUST,11,t*2);star(x,y,10,R*.66*k*f,R*.4*k*f,CREAM,8,-t);if(par)at(x,y,-.1,k*f,k*f,()=>txt(par,0,4,R*.5,RED,{sh:6}))}}
function scintille(x,y,a,n=30,g=700){if(t<a)return;const q=t-a;if(q<2.4)for(let i=0;i<n;i++){const u=rnd(i)*TAU,v=350+rnd(i+1)*650;at(x+cos(u)*v*q,y+sin(u)*v*q+g*q*q*.7,t*7+i,1,1,()=>star(0,0,5,24,11,COL[i%5],6))}}
NOIRIS=[];
FINE=q=>{neve(50,H,0);at(540,900,-.06,q,q,()=>{txt('Buon',0,-150,270,CREAM,{font:'LO',lw:4});txt('Natale!',0,110,270,RED,{font:'LO',lw:4});P(k=>{k.moveTo(-300,290);k.quadraticCurveTo(0,345,320,270)},null,14,MUST);star(330,-190,5,56,25,MUST,8,t)})};
