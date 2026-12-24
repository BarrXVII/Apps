// Quante erre ci sono in "ramarro"? L'IA affetta le parole.
const A1='#3b2f8f',A2='#4839a6',B1='#ff7f9f',B2='#ff95b1',G1='#1f8f86',G2='#2aa196';
function tessera(ch,x,y,s,col,r=0){at(x,y,r,s,s,()=>{rr(-54+7,-62+8,108,124,20,INK,0);rr(-54,-62,108,124,20,col,9);txt(ch,0,6,98,WHITE,{lw:16})})}
function ramarro(x,y,s,o={}){const w=sin(t*5)*8;at(x,y,o.r||0,s,s,()=>{P(k=>{k.moveTo(90,20);k.bezierCurveTo(230,40,250,-60+w,330,-20-w);k.bezierCurveTo(250,20,230,90,80,60);k.closePath()},MINT,10);
 for(const d of[-1,1])for(const q of[-70,70]){hose(q,40,q+d*40+20,96,d*.2,16);el(q+d*40+24,100,18,10,PINK,6)}
 el(0,20,140,58,MINT,10);P(k=>{for(let i=-2;i<3;i++){k.moveTo(i*44-10,-24);k.lineTo(i*44+8,-24)}},null,14,LEMON);
 el(-170,-30,88,70,MINT,10);eyes(-176,-70,.92,{lx:o.lx??.6,ly:o.ly||0,sd:3,wide:o.wide});mouth(-178,2,.8,o.op??.4);el(-104,6,13,9,'#ff9db8',0)})}
function fumetto(x,y,w,h,s,sz,a,tx=0,col=WHITE,tc=INK){const k=back(pr(a,.28));if(k<=0)return;at(x,y,sin(t*4)*.015,k,k,()=>{P(q=>{q.moveTo(tx-30,h/2-16);q.lineTo(tx+34,h/2-16);q.lineTo(tx+10,h/2+66);q.closePath()},col,10);rr(-w/2,-h/2,w,h,46,col,10);P(q=>{q.moveTo(tx-26,h/2-10);q.lineTo(tx+30,h/2-10)},null,16,col);txt(s,0,8,sz,tc,{lw:0})})}
function affettatrice(x,y,s,lama,o={}){at(x,y,0,s,s,()=>{rr(-330,120,660,70,24,DSTEEL,11);rr(-300,-40,250,170,34,PINK,11);eyes(-176,40,.86,{lx:.8,brow:.5,sd:2});mouth(-176,96,.6,o.op||0);
 el(-10+0,10,150,150,STEEL,11);el(-10,10,118,118,WHITE,6);P(k=>{for(let i=0;i<10;i++){const a=t*(lama?22:3)+i*TAU/10;k.moveTo(-10+cos(a)*60,10+sin(a)*60);k.lineTo(-10+cos(a+.3)*108,10+sin(a+.3)*108)}},null,6,STEEL);el(-10,10,30,30,LEMON,8)})}
S=[
function(){const T3=EV.tre,D=EV.due;rays(540,980,A1,A2,18);shade(540,980,420,1200,.45);pavimento(1540);
 'RAMARRO'.split('').forEach((q,i)=>{const k=back(pr(.55+i*.07,.3)),er=q=='R',n=[0,-1,-1,-1,1,2,-1][i],up=er&&t>T3+n*.13?1:0;if(k>0)tessera(q,168+i*124,640-spring(T3+max(0,n)*.13,3,5)*(er?50:0),k*1.02,up?PINK:VIOLET,sin(t*3+i)*.04)});
 [0,4,5].forEach((i,n)=>{const k=back(pr(T3+n*.13,.25));if(k>0)txt(String(n+1),168+i*124,800,100*k,LEMON,{sh:6})});
 ramarro(840,1100,.86,{lx:-.6,ly:-.9,op:t>T3?.8:.3,wide:t>T3?1.15:1});P(k=>k.roundRect(620,1192,460,34,14),VIOLET,10);
 fumetto(815,1330-60,200,150,'2!',120,D,20,PINK,WHITE);
 nipote(830,1770,1.05,{lx:t>D?0:-.4,ly:-.6,talk:t>D?abs(sin(t*18)):0,rh:t>D?[120,-240]:[128,-110],rp:'fist',sd:.4});
 const m=t>D;valvola(330,1740,1.16,{lx:m?1:.3,ly:m?.1:-.7,wide:m?1.25:1,brow:m?-1:-.35,rh:m?[200,-110]:[170,-330+sin(t*8)*10],rp:m?'open':'point',lh:t>T3&&!m?[-190,-250]:undefined})},
function(){const X=EV.cade,h=t>X+.5;rays(620,900,h?B1:G1,h?B2:G2,18,t*.2);shade(540,950,440,1200,.4);pavimento(1540);
 const u=pr(X,.5),a=spring(X+.5,4,3);
 // libro di poesie
 if(!h)at(600,1130,-.05,1,1,()=>{for(let i=0;i<5;i++){const q=(t*.45+i*.2)%1;c.save();c.globalAlpha=sin(q*PI);txt(['cuore','amore','luna','♥','mare'][i],-130+i*70+sin(t*2+i)*20,-330-q*230,64,[LEMON,WHITE,PINK,PINK,MINT][i],{font:'LO',lw:14});c.restore()}});
 const bx=lerp(400,560,cl((t-SC[1])/(X-SC[1]))),by=1650;
 if(!h)nipote(lerp(bx,430,ei(u)),by+u*30,1.5,{r:u*1.35,wide:u>0?1.4:1,talk:abs(sin(t*14))*.8,lh:[-130,-250],rh:[150,-200+sin(t*6)*20],rp:'point'});
 else{nipote(430,1690,1.4,{r:1.3,dizzy:1,bocca:'sad'});for(let i=0;i<4;i++){const q=t*3+i*TAU/4;star(800+cos(q)*70,1360+sin(q)*30,5,30,13,LEMON,7,t*3)}}
 // le lettere sul pavimento
 'ABC'.split('').forEach((q,i)=>{const f=h?t-X-.5:0;tessera(q,840+i*82-(h?f*(i-1.6)*-160:0),1600+(i%2)*40-(h?max(0,sin(min(1,f*1.2)*PI))*(300+i*90):0),.8,[PINK,LEMON,SKY][i],h?f*(3+i):(i-1)*.12)});
 if(h&&t<X+1.4)timbro('SBENG!',620,960,X+.5,LEMON,150);
 valvola(200,1760,.84,{lx:.9,ly:h?.4:-.1,wide:h?1.3:1,lh:h?[-130,-330]:undefined,rh:h?[130,-330]:undefined,brow:h?-1:-.35,jump:abs(sin(pr(X+.5,.4)*PI))*60})},
function(){const M=EV.mostra,Z=EV.affetta,N=EV.num,on=t>M;rays(540,900,on?A1:'#1d1650',on?A2:'#241b60',18,t*(on?.3:.05));shade(540,950,440,1200,.45);pavimento(1540);
 // bancone
 rr(40,1290,1000,60,20,LEMON,11);P(k=>k.rect(80,1350,920,330),VIOLET,11);P(k=>{for(let i=1;i<6;i++){k.moveTo(80+i*153,1350);k.lineTo(80+i*153,1680)}},null,6,'#5a3fd0');
 if(!on){at(520,1110,sin(t*16)*.02,1,1,()=>P(k=>{k.moveTo(-300,180);k.bezierCurveTo(-330,-190,-90,-250,0,-240);k.bezierCurveTo(90,-250,330,-190,300,180);k.closePath()},PINK,12));txt('?',520,1120,260,WHITE,{sh:8})}
 else{const k=lerp(.7,1,back(pr(M,.3))),cut=t>Z-.1&&t<N;affettatrice(470,1100,k,cut,{op:cut?.7+.3*sin(t*20):.2});
  // la parola-salame avanza e perde fette: RAM / AR / RO
  const F=['RAM','AR','RO'],W2=[260,180,180],n=t<Z?0:min(3,floor((t-Z-.2)/.75)+1),adv=t<Z?0:cl((t-Z)/2.2);
  F.forEach((s,i)=>{const cutT=Z+.2+i*.75;if(t<cutT){let x=0;for(let j=max(0,n);j<i;j++)x+=W2[j];const sx=690+(0)+x+W2[i]/2-adv*0-20;at(sx+sin(t*30)*(cut?3:0),1130,0,1,1,()=>{rr(-W2[i]/2,-88,W2[i],176,i==2?60:12,PINK,10);txt(s,0,8,100,WHITE,{lw:18})})}
   else{const u=eo(cl((t-cutT)/.5)),x=lerp(560,[250,560,850][i],u),y=lerp(1130,820,u)-sin(u*PI)*150,num=t>N+i*.18,z=num?1+.25*spring(N+i*.18,3,6):1;at(x,y,sin(t*3+i)*.05,z,z,()=>{rr(-W2[i]/2+8,-78,W2[i],176,26,INK,0);rr(-W2[i]/2,-88,W2[i],176,26,num?MINT:PINK,10);txt(num?['4821','77','903'][i]:s,0,8,num?[96,110,96][i]:100,num?NIGHT:WHITE,{lw:num?0:18})})}});
  if(on&&t<M+1)scintille(480,1080,M,26)}
 valvola(540,1905,.86,{lx:sin(t*2)*.4,ly:-.9,wide:on?1.15:1,lh:[-190,-260+sin(t*8)*12],lp:on?'point':'open',rh:[190,-260-sin(t*8)*12],rp:on?'point':'open',brow:-.6})},
function(){const X=EV.scontrino;rays(540,900,G1,G2,18);shade(540,950,440,1200,.45);pavimento(1540);
 const ln=t>L(3,1).a-.05;
 // panettone con uvette
 at(300,900,sin(beat*PI)*.03,.98,.98,()=>{P(k=>{k.moveTo(-170,150);k.lineTo(-190,-20);k.bezierCurveTo(-290,-60,-200,-240,0,-240);k.bezierCurveTo(200,-240,290,-60,190,-20);k.lineTo(170,150);k.closePath()},'#ffb86b',12);P(k=>{k.moveTo(-192,-10);k.lineTo(192,-10);k.lineTo(170,150);k.lineTo(-170,150);k.closePath()},VIOLET,10);for(let i=0;i<10;i++)el(-150+rnd(i)*300,-190+rnd(i+20)*150,17,14,'#5b2a7a',6);eyes(0,-110,1.05,{lx:.7,ly:.1,wide:ln?1.2:1});mouth(0,-36,.9,.5)});
 // scontrino lunghissimo
 if(t>X-.1){const h=lerp(60,700,eo(pr(X,.7)));at(770,560,sin(t*3)*.02,1,1,()=>{P(k=>{k.moveTo(-170,0);k.lineTo(170,0);k.lineTo(170,h);for(let i=8;i>=0;i--)k.lineTo(-170+i*42.5,h+(i%2?26:0));k.closePath()},WHITE,10);c.save();c.beginPath();c.rect(-165,5,330,h-6);c.clip();txt('SCONTRINO',0,62,54,INK,{lw:0});P(k=>{k.moveTo(-140,104);k.lineTo(140,104)},null,5);txt('1 PANETTONE',0,160,44,INK,{lw:0});txt('€ 9,90',0,222,54,PINK,{lw:0});P(k=>{k.moveTo(-140,270);k.lineTo(140,270)},null,5);txt('UVETTE:',0,340,58,INK,{lw:0});txt('BOH',0,440,130,VIOLET,{lw:0});P(k=>{for(let i=0;i<22;i++){k.moveTo(-130+i*12,530);k.lineTo(-130+i*12,610)}},null,5+0);c.restore()})}
 else if(!ln)fumetto(770,830,330,210,'R = ?',110,SC[3]+.3,40);
 nipote(800,1770,1.15,{lx:-.2,ly:-.9,dizzy:t>X+.6,lh:[-80,-330],rh:[100,-330],bocca:t>X+.6?'sad':undefined});
 valvola(300,1770,.95,{lx:.7,ly:-.5,rh:[190,-300+sin(t*8)*12],rp:'point',brow:t>X?-.9:-.3})},
function(){const U=EV.una,X=EV.torna,ok=t>X;rays(540,860,ok?B1:A1,ok?B2:A2,20,t*(ok?.6:.12));if(ok)speed(540,860,30,LEMON,560,.35);shade(540,950,440,1200,.35);pavimento(1540);
 'RAMARRO'.split('').forEach((q,i)=>{const a=U+i*.26,k=back(pr(a,.25)),er=q=='R',n=[1,0,0,0,2,3,0][i];if(k<=0)return;const j=ok?abs(sin(beat*PI+i*.5))*40:0;tessera(q,140+i*133,720-j,k*1.12,er?PINK:VIOLET,sin(t*3+i)*.05);if(er)txt(String(n),140+i*133,880-j*.5,110*k,LEMON,{sh:7})});
 if(ok){timbro('SONO TRE!',540,1065,X,LEMON,150,-.04);scintille(540,900,X,40)}
 const i=cl(floor((t-U)/.26),0,6);nipote(800,1790,1.25,{lx:-.3+i*.1,ly:-.8,talk:ok?0:abs(sin(t*16)),lh:ok?[-120,-270]:[-90,-250],lp:ok?'open':'point',rh:ok?[120,-270]:undefined,sd:.3});
 valvola(320,1800,.98,{lx:.4,ly:-.8,kick:ok,lh:ok?[-150,-330]:[-190,-170],rh:ok?[150,-330]:[180,-300],rp:ok?'open':'point',idea:ok?1:0,wide:ok?1.15:1})},
function(){const Q=EV.lente,q=t>Q;rays(540,950,q?G1:A1,q?G2:A2,18);shade(540,950,440,1200,.45);pavimento(1540);
 [0,1,2].forEach(i=>{const s=[.75,.95,1.15][i],k=back(pr(SC[5]+.1+i*.12,.3));if(k>0&&!q)nipote([190,470,820][i],1330,s*k,{col:[LILAC,SKY,MINT][i],sd:i,lh:i==2?[-120,-260]:undefined,rh:i==2?[120,-260]:undefined})});
 if(!q){['IERI','POCO FA','OGGI'].forEach((s,i)=>label(s,[190,490,830][i],[1010,930,860][i]-40,SC[5]+.35+i*.25,null,null,[PINK,VIOLET,'#1f8f86'][i],62));P(k=>k.rect(-40,1335,W+80,900),NIGHT,10);}
 valvola(q?420:540,q?1790:1880,q?1.42:.78,{lx:q?.5:0,ly:q?-.1:-.8,rh:q?[150,-300]:[190,-250],rp:q?'fist':'open',ra:q?-1.2:undefined,brow:q?.25:-.4,wide:q?1.15:1,lh:[-190,-120]});
 if(q){const k=back(pr(Q,.35)),x=420+1.42*150+40,y=1790-1.42*560;at(x+40,y-60,.12+sin(t*3)*.05,k,k,()=>{P(z=>{z.moveTo(0,120);z.lineTo(-20,300)},null,44);P(z=>{z.moveTo(0,120);z.lineTo(-20,300)},null,24,PINK);el(0,-20,150,150,'#d6f3ff',20);el(0,-20,150,150,null,9,0,LEMON);txt('RRR',0,-12,112,PINK,{lw:16});P(z=>z.arc(0,-20,116,PI*1.1,PI*1.4),null,11,WHITE)})}}
];
