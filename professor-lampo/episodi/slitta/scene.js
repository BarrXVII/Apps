// Come fa Babbo Natale a consegnare tutto in una notte
CAPPELLO='natale';FINE=FINE_NATALE;
const PELO='#a56a3c',MUSO='#e3b98a',PELLE='#f3c39a';
function cielo(a='#20304f',b='#2a3d61'){rays(540,900,a,b,18,t*.05);for(let i=0;i<40;i++){const k=.5+.5*sin(t*3+i*2);star(rnd(i)*W,480+rnd(i+50)*1250,4,7+k*7,3,'#fff3c4',0)}shade(540,900,500,1300,.5)}
function colline(){P(k=>{k.moveTo(-60,1980);k.lineTo(-60,1560);k.quadraticCurveTo(260,1430,560,1570);k.quadraticCurveTo(850,1460,1140,1560);k.lineTo(1140,1980);k.closePath()},'#fffaf0',11)}
function casetta(x,y,s,i=0,o={}){at(x,y,o.r||0,s,s,()=>{rr(-60,-90,120,90,6,['#d9743a','#c9a05a','#7fa06a','#4a86b0'][i%4],9);P(k=>{k.moveTo(-84,-84);k.lineTo(0,-168);k.lineTo(84,-84);k.closePath()},'#fffaf0',9);eyes(0,-52,.4,{sd:i,ly:-1});mouth(0,-20,.35,o.op??.4)})}
function pacco(x,y,s,i=0,r=0,o={}){at(x,y,r,s,s,()=>{rr(-60,-100,120,100,10,COL[i%5],9);const f=COL[(i+1)%5];rr(-13,-100,26,100,0,f,6);for(const d of[-1,1])el(d*28,-116,27,17,f,7,d*-.4);if(o.face){eyes(0,-62,.5,{sd:i});mouth(0,-26,.45,.6)}})}
// Babbo: (x,y) = base del busto; pancia 0..1
function babbo(x,y,s,o={}){const p=o.pancia||0;at(x,y,o.r||0,s,s,()=>{const w=130+p*140,h=190+p*50;
 for(const d of[-1,1]){const hx=d*(w+40),hy=-h*.75+(o.su?-190:20)+sin(t*7+d)*12;P(k=>{k.moveTo(d*80,-h*1.05);k.quadraticCurveTo(d*(w+70),-h*1.05,hx,hy)},null,64);P(k=>{k.moveTo(d*80,-h*1.05);k.quadraticCurveTo(d*(w+70),-h*1.05,hx,hy)},null,46,RED);puff(hx,hy,26,'#fffaf0',7,d);glove(hx,hy+(o.su?-20:20),o.su?-PI/2:PI/2,'open',.9,d)}
 P(k=>{k.moveTo(-80,-h*1.25);k.bezierCurveTo(-w*1.25,-h*.9,-w*1.2,0,-w*.6,0);k.lineTo(w*.6,0);k.bezierCurveTo(w*1.2,0,w*1.25,-h*.9,80,-h*1.25);k.closePath()},RED,11);
 P(k=>{k.moveTo(-w*1.04,-h*.32);k.quadraticCurveTo(0,-h*.12,w*1.04,-h*.32)},null,38);P(k=>{k.moveTo(-w*1.02,-h*.32);k.quadraticCurveTo(0,-h*.12,w*1.02,-h*.32)},null,24,'#3a2a24');rr(-32,-h*.22-28,64,52,8,MUST,8);
 at(0,-h*1.25,sin(t*3)*.04,1,1,()=>{for(let i=0;i<7;i++){const a=PI*(i/6);puff(cos(a)*92,10+sin(a)*66,46,'#fffaf0',8,i)}el(0,-46,96,92,PELLE,9);P(k=>{k.moveTo(-92,-24);k.bezierCurveTo(-90,110,90,110,92,-24);k.bezierCurveTo(50,10,-50,10,-92,-24);k.closePath()},'#fffaf0',8);
  eyes(0,-66,.8,{sd:9,lx:o.lx||0,ly:o.ly||0});mouth(0,34,.7,o.op??.5);for(const d of[-1,1])P(k=>{k.moveTo(0,4);k.bezierCurveTo(d*30,-22,d*70,-6,d*86,14);k.bezierCurveTo(d*60,36,d*20,30,0,4);k.closePath()},'#fffaf0',7);el(0,-14,22,18,'#e8785a',7);
  const f=sin(t*4)*8;P(k=>{k.moveTo(-88,-104);k.bezierCurveTo(-70,-220,40,-260,120+f,-160);k.bezierCurveTo(90,-160,84,-140,88,-104);k.closePath()},RED,9);puff(124+f,-146,27,'#fffaf0',8);rr(-104,-126,208,42,21,'#fffaf0',9)})})}
// renna intera di profilo (guarda a sinistra)
function renna(x,y,s,sd=0,rosso=0){at(x,y,sin(t*8+sd)*.05,s,s,()=>{for(const q of[-60,-30,50,80]){const f=sin(t*14+q+sd)*40;P(k=>{k.moveTo(q,20);k.quadraticCurveTo(q+f*.3,70,q+f,110)},null,24);P(k=>{k.moveTo(q,20);k.quadraticCurveTo(q+f*.3,70,q+f,110)},null,11,PELO)}
 el(10,0,112,56,PELO,9);puff(122,-22,18,'#fffaf0',6);P(k=>{k.moveTo(-60,20);k.lineTo(-118,-86);k.lineTo(-62,-96);k.lineTo(-10,-30);k.closePath()},PELO,9);rr(-92,-52,64,22,10,RED,7);
 for(const d of[0,34])P(k=>{k.moveTo(-86+d,-140);k.lineTo(-78+d,-210);k.moveTo(-82+d,-176);k.lineTo(-50+d,-206)},null,12,'#7a5230');
 el(-104,-110,58,46,PELO,9);el(-142,-96,36,28,MUSO,8);eyes(-104,-126,.42,{sd,lx:-.7});if(rosso){const g=c.createRadialGradient(-174,-104,5,-174,-104,90);g.addColorStop(0,'rgba(255,80,50,.8)');g.addColorStop(1,'rgba(255,80,50,0)');c.fillStyle=g;c.fillRect(-270,-200,190,190)}el(-174,-104,rosso?21:14,rosso?19:12,rosso?RED:'#3a2a24',7)})}
function slitta(x,y,s,r=0){at(x,y,r,s,s,()=>{P(k=>{k.moveTo(-560,-40);k.quadraticCurveTo(-330,30,-120,-20)},null,8,'#7a3a24');renna(-600,-20+sin(t*6)*14,.95,0,1);renna(-330,4+sin(t*6+1)*14,.95,2);
 for(const[i,a,b]of[[0,120,-90],[1,190,-70],[2,160,-170]])pacco(a,b,1,i,sin(t*5+i)*.08);babbo(0,-20,.62,{su:0,op:.7,lx:-.7});
 P(k=>{k.moveTo(-150,-130);k.quadraticCurveTo(-110,-60,-60,-60);k.lineTo(190,-60);k.quadraticCurveTo(250,-70,250,-170);k.quadraticCurveTo(310,60,180,80);k.lineTo(-90,80);k.quadraticCurveTo(-200,60,-150,-130);k.closePath()},'#a92f22',12);P(k=>{k.moveTo(-110,-10);k.quadraticCurveTo(60,30,230,-20)},null,13,MUST);
 P(k=>{for(const q of[-60,130]){k.moveTo(q,80);k.lineTo(q,130)}k.moveTo(-190,96);k.quadraticCurveTo(-190,132,-130,132);k.lineTo(250,132)},null,20);P(k=>{k.moveTo(-190,96);k.quadraticCurveTo(-190,132,-130,132);k.lineTo(250,132)},null,8,MUST)})}
function mondo(x,y,R){el(x,y,R,R,'#5a9ec0',13);c.save();c.beginPath();c.arc(x,y,R-6,0,TAU);c.clip();const g=t*70;for(let i=0;i<9;i++){const u=((i*R*.56+g)%(R*5))-R*2.4;puff(x+u,y+(rnd(i)-.5)*R*1.3,R*(.24+rnd(i+4)*.2),'#7fae62',9,i)}
 c.fillStyle='rgba(18,20,52,.62)';c.beginPath();c.ellipse(x-R*.95,y,R*1.05,R*1.5,0,0,TAU);c.fill();c.restore();el(x,y,R,R,null,13)}
S=[
function(){cielo();el(800,660,120,120,'#f7e3a0',11);eyes(790,645,1,{lx:-.8,ly:.3,sd:2});mouth(790,725,.8,.4);colline();for(let i=0;i<3;i++)casetta(150+i*190,1560+(i%2)*30,.9,i);
 const u=pr(.4,1.3),X=lerp(1700,690,eo(u)),Y=1130+sin(t*2.4)*26;for(let i=0;i<14;i++){const q=(t*.9+i/14)%1;c.save();c.globalAlpha=1-q;star(X+230+q*420,Y+90+sin(i*5)*50+q*60,5,20*(1-q)+6,9,MUST,5,t*4+i);c.restore()}slitta(X,Y,.72,-.05+sin(t*2.4)*.03);neve(40);
 mascotte(870,1720,.62,{lx:-.6,ly:-1,lh:[-180,-310+sin(t*8)*14],lp:'point',wide:1.1});
},
function(){cielo('#27395c','#314770');const X=EV.ore,k=back(pr(.0+SC[1],.4)),cx=420,cy=1010;mondo(cx,cy,330*k);
 const a=-.25-((t-SC[1])*.95%(PI-.5));at(cx+cos(a)*440,cy+sin(a)*440,a+PI/2,1,1,()=>slitta(60,0,.3));
 label('GIORNO',540,1430,L(1,0).a+.5,600,1160,'#c98a1e',50);label('NOTTE',190,1420,L(1,0).a+.7,220,1140,'#2f3f6b',50);
 if(t>X){const q=back(pr(X,.3));at(420,1010,-.06,q,q,()=>{star(0,0,14,330,240,RED,13,t*.2);txt('31 ORE!',0,4,118,CREAM,{sh:9})})}
 mascotte(880,1680,.64,{lx:-.8,ly:-.7,lh:[-180,-280+sin(t*8)*14],lp:'point',jump:abs(sin(pr(X,.4)*PI))*60,wide:t>X?1.2:1});
},
function(){const X=EV.sec,v=t>X;if(v){rays(540,950,'#b5402c','#c9573a',18,t*.5)}else cielo('#27395c','#314770');const g=v?(X-SC[2])*160+(t-X)*2600:(t-SC[2])*160;
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){const y=820+j*190,x=((i*230+(j%2)*115+g*(1+j*.05))%1380)-150;casetta(x,y,1.02,i+j,{op:v?.9:.4,r:v?.12:0})}
 if(v){speed(540,1000,16,'#fff3c4',620,.55);slitta(560+sin(t*40)*6,720+sin(t*33)*6,.62,-.04)}
 const n=v?1800:floor(200e6*eo(pr(SC[2]+.2,1.5)));const k=back(pr(v?X:SC[2]+.1,.3));at(385,1620,sin(t*3)*.02,k,k,()=>{rr(-340,-95,680,190,30,'#2b2220',12);txt(v?'1.800':n.toLocaleString('it-IT'),0,-24,v?120:104,MUST,{lw:0});txt(v?'CASE AL SECONDO':'CASE',0,56,50,CREAM,{lw:0})});
 mascotte(925,1760,.6,{lx:-.8,ly:-.8,lh:v?[-150,-330]:undefined,rh:v?[150,-330]:undefined,wide:v?1.3:1});
},
function(){const X=EV.naso,r=pr(X-1.2,1.2),v=t>X;rays(420,950,v?'#a8361d':'#33486f',v?'#bd4a28':'#3d5580',18,t*.2);speed(420,950,10,'#ffe0a0',640,.45);shade(540,950,480,1250,.5);const j=v?sin(t*40)*3:sin(t*30)*4;
 at(420+j,960,sin(t*3)*.03,1.12,1.12,()=>{for(const d of[-1,1]){P(k=>{k.moveTo(d*80,-190);k.quadraticCurveTo(d*150,-280,d*150,-380);k.moveTo(d*125,-270);k.lineTo(d*225,-330);k.moveTo(d*148,-330);k.lineTo(d*90,-400)},null,42);P(k=>{k.moveTo(d*80,-190);k.quadraticCurveTo(d*150,-280,d*150,-380);k.moveTo(d*125,-270);k.lineTo(d*225,-330);k.moveTo(d*148,-330);k.lineTo(d*90,-400)},null,22,'#8a5c34');el(d*205,-110,76,36,PELO,11,d*-.35+sin(t*12)*.08);el(d*205,-110,44,17,MUSO,0,d*-.35+sin(t*12)*.08)}
  P(k=>{k.moveTo(-150,-120);k.bezierCurveTo(-150,-260,150,-260,150,-120);k.bezierCurveTo(150,40,130,240,0,240);k.bezierCurveTo(-130,240,-150,40,-150,-120);k.closePath()},PELO,12);el(0,130,142,112,MUSO,11);eyes(0,-70,1.5,{lx:0,ly:v?.9:-.2,wide:1.15,sd:3});mouth(0,190,.95,v?.5:.1,v?undefined:'grit');
  const R=lerp(44,74,back(pr(X,.3)));if(r>0){const g=c.createRadialGradient(0,70,10,0,70,300);g.addColorStop(0,`rgba(255,90,50,${.85*r})`);g.addColorStop(1,'rgba(255,90,50,0)');c.fillStyle=g;c.fillRect(-300,-230,600,600)}el(0,70,R*1.15,R,'#3a2a24',10);c.save();c.globalAlpha=r;el(0,70,R*1.15,R,'#ff4a2c',10);c.restore();el(-R*.4,70-R*.4,R*.25,R*.16,'#fff',0)});
 for(let i=0;i<9;i++){const u=(t*1.6+i/9)%1,a=-PI*.95+i*.24;P(k=>{for(let q=0;q<=8;q++)k[q?'lineTo':'moveTo'](60+i*92+sin(q*.9+t*9)*12,1360-u*60+q*14)},null,11,i%2?MUST:'#f2843a')}
 if(!v)label('ARIA ROVENTE',330,1500,L(3,0).a+1.1,null,null,'#c9571e');else label('NASO ROSSO',330,1500,X,null,null,RED,70);
 mascotte(900,1710,.62,{lx:-.8,ly:-.7,lh:[-180,-300+sin(t*8)*14],lp:'point',idea:v?.5:0});
},
function(){const X=L(4,1).a-.1,Z=EV.pancia;salotto();if(t<X){const m=floor(pr(L(4,0).b-.4,.4)*3);rr(80,1440,640,50,18,WOOD,11);for(const x of[140,620])rr(x,1490,36,170,8,WOOD,10);el(400,1436,280,30,'#fffaf0',10);
  const k=back(pr(SC[4]+.1,.4));at(400,1130+sin(t*3)*10,sin(t*2.4)*.06,k*1.5,k*1.5,()=>{c.save();c.beginPath();c.rect(-300,-300,600,600);for(let i=0;i<m;i++){c.moveTo(150+0,-120+i*80);c.arc(140,-120+i*80,62,0,TAU,true)}c.clip('evenodd');el(0,0,150,150,'#d79a52',11);for(let i=0;i<9;i++)el(cos(i*2.4)*(50+i*9),sin(i*2.4)*(50+i*9),15,12,'#4a2a1c',5);c.restore();eyes(-14,-26,.95,{wide:m?1.4:1,ly:m?-.5:0});mouth(-14,48,.8,.6,m?'o':undefined)});if(m)label('GNAM!',690,760,L(4,0).b-.35,null,null,RED,84)}
 else{const p=eo(pr(X+.2,Z-X)),b=spring(Z,2.5,3)*.08;babbo(385,1600,1.03+b*.3,{pancia:p*(1+b),su:0,op:.35+.5*abs(sin(t*13)),lx:.3,ly:-.4});for(let i=0;i<10;i++){const a=X+.1+i*.16,u=(t-a)/.6;if(u>0&&u<1)at(lerp(-60,400,u),lerp(700+rnd(i)*300,1130,u*u),t*8+i,1,1,()=>{el(0,0,42,42,'#d79a52',9);for(let q=0;q<4;q++)el(cos(q*1.7)*20,sin(q*1.7)*20,6,5,'#4a2a1c',0)})}
  if(t>Z)label('200 MILIONI',385,760,Z,null,null,RED,76)}
 mascotte(890,1720,.62,{lx:-.8,ly:-.6,lh:[-170,-260+sin(t*8)*14],lp:'point',wide:t>Z?1.2:1});
},
function(){const I=EV.imp,F=EV.fatto,q=io(pr(L(5,1).a-.35,.45));rays(540,900,'#3f7a5c','#4a8767',18,t*.08);shade(540,900,450,1250,.5);
 at(-1200*q,0,0,1,1,()=>{rr(80,540,780,640,20,WOOD,13);rr(112,572,716,576,10,'#274a3d',8);P(k=>{k.moveTo(170,1060);k.lineTo(170,660);k.moveTo(170,1060);k.lineTo(560,1060);k.moveTo(180,1040);k.bezierCurveTo(300,1035,350,960,385,680)},null,9,CREAM);txt('v = s : t',600,680,72,CREAM,{lw:0});txt('E = 1/2 m v²',600,790,58,CREAM,{lw:0});txt('BISCOTTI = ?',600,900,50,MUST,{lw:0});
  const k=pr(I,.16);if(k>0)at(470,860,-.14,lerp(1.5,1,k),lerp(1.5,1,k),()=>{c.globalAlpha=k;rr(-345,-85,690,170,18,'rgba(39,74,61,.92)',0);rr(-335,-75,670,150,16,null,14,RED);txt('IMPOSSIBILE',0,5,96,RED,{lw:0});c.globalAlpha=1})});
 at(1200*(1-q),0,0,1,1,()=>{const f=t>F;babbo(420,1480,.98,{pancia:.45,su:f,op:f?.9:.2,ly:0});for(const[i,x,y]of[[0,130,1560],[1,330,1590],[2,520,1580],[3,690,1550]])pacco(x,y,1.25,i,sin(t*6+i)*.05,{face:1});
  if(f){const k=back(pr(F,.28));at(420,690,-.05,k,k,()=>{star(0,0,15,245,175,RED,13,t*.2);txt('FATTO!',0,4,90,CREAM,{sh:9})})}});
 if(t>F)scintille(420,800,F,30);
 mascotte(900,1720,.62,{lx:-.8,ly:-.6,lh:t>F?[-150,-330]:[-180,-280+sin(t*8)*14],rh:t>F?[150,-330]:undefined,lp:t>F?'open':'point',brow:t>I&&q<.5?.5:0,jump:t>F?abs(sin((t-F)/.42*PI))*70*(1-pr(F+1.2,.2)):0});
},
function(){salotto();const B=L(6,0).a;albero(250,1560,.66,i=>i==99?1:.4+.6*(sin(t*6+i*2)>-.2),{lx:.7});pacco(90,1620,1.2,1);pacco(400,1640,1.3,3);const u=pr(B,2.2);c.save();c.beginPath();c.rect(745,560,250,330);c.clip();slitta(lerp(1150,640,u),lerp(800,680,u),.2,.08);c.restore();P(k=>{k.moveTo(870,560);k.lineTo(870,890);k.moveTo(745,725);k.lineTo(995,725)},null,12);
 neve(40);scintille(640,800,B+.1,34);mascotte(740,1690,.92,{kick:1,rh:[180,-300+sin(beat*PI)*80],idea:.3,jump:abs(sin(pr(B-.05,.5)*PI))*80});
}];
