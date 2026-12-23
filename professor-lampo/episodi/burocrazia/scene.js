// La burocrazia: la macchina del moto perpetuo
CAPPELLO='bombetta';const VERDEU='#8fae8b';
FINE=q=>{at(540,900,-.06,q,q,()=>{txt('Avanti',0,-140,240,CREAM,{font:'LO',lw:4});txt('il prossimo!',0,100,190,RED,{font:'LO',lw:4});P(k=>{k.moveTo(-330,240);k.quadraticCurveTo(0,300,340,215)},null,14,MUST)})};
// foglio con faccia; tipo: 'A','B','CERT'
function foglio(x,y,s,r,o={}){if(s<=0)return;at(x,y,r,s,s,()=>{if(o.gambe){const f=t*14;for(const d of[-1,1]){const lx=d*34+sin(f+d*1.57)*30,ly=165-max(0,cos(f+d*1.57))*26;hose(d*30,104,lx,ly,d*.15,14);shoe(lx,ly+12,1,0,.55)}}
 const cert=o.tipo=='CERT',G=k=>{k.moveTo(-88,-118);k.lineTo(50,-118);k.lineTo(88,-80);k.lineTo(88,118);k.lineTo(-88,118);k.closePath()};P(G,cert?'#fbe7a8':'#fffaf0',10);poly([[50,-118],[88,-80],[50,-80]],cert?MUST:'#d8ccb2',7);
 if(cert){rr(-74,-68,148,170,6,null,5,MUST);txt('CERTIFICATO',-20,-93,19,RED,{lw:0});star(52,82,10,30,20,RED,6);el(52,82,12,12,MUST,5)}else{txt('MODULO',-22,-94,26,INK,{lw:0});txt(o.tipo,54,82,70,RED,{lw:13})}
 P(k=>{for(let i=0;i<3;i++){k.moveTo(-66,58+i*18);k.lineTo((cert?16:10)-i*10,58+i*18)}},null,5,'#a89a80');eyes(-8,-28,.72,{lx:o.lx,ly:o.ly,sd:x,wide:o.wide,brow:o.brow});mouth(-8,24,.6,o.op??.4,o.m)})}
// il cittadino: un numerino della fila. vecchio 0..1
function numerino(x,y,s,o={}){at(x,y,o.r||0,s,s,()=>{const b=o.fermo?0:abs(sin(beat*PI))*10,v=o.vecchio||0;for(const d of[-1,1]){hose(d*34,-70-b,d*42,-14,d*.12,15);shoe(d*42,-6,d,0,.62)}
 const lh=o.lh||[-120,-130+sin(beat*PI)*14],rh=o.rh||[120,-130-sin(beat*PI)*14];hose(-72,-170-b,lh[0],lh[1],.25,15);glove(lh[0],lh[1],PI*.8,o.lp||'open',.62,-1);hose(72,-170-b,rh[0],rh[1],-.25,15);glove(rh[0],rh[1],.2*PI,o.rp||'open',.62);
 at(0,-b,0,1,1,()=>{P(k=>{k.moveTo(-82,-300);for(let i=0;i<8;i++){k.lineTo(-82+(i+.5)*20.5,-316);k.lineTo(-82+(i+1)*20.5,-300)}k.lineTo(82,-64);for(let i=0;i<8;i++){k.lineTo(82-(i+.5)*20.5,-48);k.lineTo(82-(i+1)*20.5,-64)}k.closePath()},v>.5?'#d8a48f':'#ef7b62',9);txt(o.n||'347',0,-266,56,CREAM,{lw:13});
  eyes(0,-190,.85,{lx:o.lx,ly:o.ly,sd:3,wide:o.wide,dizzy:o.dizzy});mouth(0,-122,.72,o.op??.3,o.m);
  if(v>0){const w=sin(t*2)*6;P(k=>{k.moveTo(-58,-128);k.quadraticCurveTo(-66,-40+v*70,w,20+v*70);k.quadraticCurveTo(66,-40+v*70,58,-128);k.quadraticCurveTo(0,-84,-58,-128);k.closePath()},'#f2ede0',7);P(k=>{for(const q of[-20,0,20]){k.moveTo(q,-86);k.quadraticCurveTo(q+4,-30,q*.4+w,v*66)}},null,4,'#b9b09c');mouth(0,-118,.5,o.op??.2,o.m);P(k=>{for(const d of[-1,1]){k.moveTo(d*8,-236);k.lineTo(d*46,-228)}},null,13,'#f2ede0')}})})}
// l'impiegato: un timbro
function timbro(x,y,s,o={}){const h=o.su??max(0,sin(beat*PI*1))*50;at(x,y-h,o.r||0,s,s,()=>{P(k=>{k.moveTo(-34,-96);k.bezierCurveTo(-30,-130,-70,-140,-74,-200);k.bezierCurveTo(-76,-290,76,-290,74,-200);k.bezierCurveTo(70,-140,30,-130,34,-96);k.closePath()},WOOD,10);P(k=>{k.moveTo(-48,-224);k.quadraticCurveTo(-42,-252,-18,-260)},null,10,'#d79a6c');rr(-104,-100,208,52,14,'#7d4a2e',10);rr(-92,-52,184,34,6,RED,9);
 eyes(0,-196,.76,{sd:1,lx:o.lx,ly:o.ly??.3});P(k=>{for(const d of[-1,1]){k.moveTo(d*21-21,-214);k.lineTo(d*21+21,-214)}},null,24);P(k=>{for(const d of[-1,1]){k.moveTo(d*21-19,-217);k.lineTo(d*21+19,-217)}},null,13,WOOD);mouth(0,-140,.55,o.op||0,o.op?undefined:'sad')})}
function tabellone(x,y,a,b,w=400){rr(x-w/2,y,w,150,18,'#2b2a2a',11);txt(a,x,y+42,44,CREAM,{lw:0});txt(b,x,y+104,66,'#ff7a4a',{lw:0});P(k=>{for(const d of[-1,1]){k.moveTo(x+d*w*.3,y);k.lineTo(x+d*w*.3,y-900)}},null,9)}
function ufficio(chiuso=0,n='4'){c.fillStyle='#c9cf9f';c.fillRect(-60,-60,W+120,H+120);c.fillStyle=VERDEU;c.fillRect(-60,980,W+120,700);P(k=>{k.moveTo(-60,980);k.lineTo(W+60,980)},null,12);shade(540,900,430,1250,.5);P(k=>k.rect(-40,1500,W+80,480),'#b89a6a',10);P(k=>{for(let i=0;i<9;i++){k.moveTo(i*150-60,1500);k.lineTo(540+(i*150-600)*2.1,1960)}k.moveTo(-40,1640);k.lineTo(W+40,1640);k.moveTo(-40,1810);k.lineTo(W+40,1810)},null,5,'#8f7446');
 rr(90,640,560,560,18,'#7d4a2e',12);rr(125,740,490,420,10,'#e9dcb4',9);rr(140,656,460,70,10,CREAM,8);txt('SPORTELLO '+n,370,694,50,RED,{lw:0})}
function banco(){rr(50,1140,640,60,14,MUST,11);rr(75,1200,590,310,8,WOOD,11);P(k=>{for(let i=0;i<4;i++)k.roundRect(100+i*137,1230,116,250,10)},null,7,'#6b3a20')}
S=[
function(){ufficio();const X=EV.tum,h=t<X?abs(sin((t-.75)*150/60*PI/2))*70*(1-pr(X-.35,.1))+190*pr(X-.35,.3)*(1-pr(X-.05,.05)):0,sh=spring(X,8,6)*16;
 at(sh,sh*.6,0,1,1,()=>{timbro(370,1158,1.25,{su:h,op:0,lx:.6});banco();for(let i=0;i<7;i++)rr(150+sin(i*3)*8,1118-i*15,150,16,3,'#fffaf0',6);tabellone(850,560,'SERVIAMO IL','12',330)});
 [0,1,2].forEach(i=>numerino(170+i*165,1720+i*8,.72,{n:String(347+i),lx:.3,ly:-.8,m:'sad',op:0}));
 if(t>X){const k=back(pr(X,.2))*(1-pr(X+1.1,.2));if(k>0)at(370,950,-.08,k,k,()=>{star(0,0,14,215,150,RED,13,t*.3);txt('TUM!',0,6,112,CREAM,{sh:10})})}
 mascotte(870,1660,.76,{lx:-.8,ly:-.4,lp:'point',lh:[-180,-280+sin(t*8)*14],jump:abs(sin(pr(X,.35)*PI))*40,brow:t>X?-.3:0});
},
function(){ufficio();const A=EV.modA,y=lerp(-300,900,ei(pr(A-.22,.22))),b=spring(A,5,5),so=back(pr(L(1,0).a+.45,.4))*(1-pr(A-.2,.15));
 timbro(370,1158,1.1,{lx:.7,op:t>L(1,1).a&&t<L(1,1).b?.5*TL.talk[floor(t*30)]:0});banco();tabellone(850,560,'SERVIAMO IL','12',330);
 if(so>0){for(const[px,py,r]of[[500,1270,16],[540,1190,24]])el(px,py,r*so,r*so,'#fffaf0',8);puff(620,985,215*so,'#fffaf0',11,.3);foglio(620,975,1.05*so,sin(t*3)*.06,{tipo:'CERT',op:.7});for(let i=0;i<5;i++){const a=t*1.4+i*TAU/5;star(620+cos(a)*165*so,975+sin(a)*165*so,4,20,8,MUST,5,a)}}
 numerino(440,1720,.95,{lx:.3,ly:-.9,wide:t>A?1.2:1,m:t>A?'o':undefined,lh:t>A?[-110,-330]:undefined,rh:t>A?[110,-330]:[130,-250]});
 if(t>A-.22){at(650,y,0,1+b*.2,1-b*.25,()=>foglio(0,60,1.42,b*.1,{tipo:'A',brow:.7,op:.8,lx:-.4,ly:.6}));if(t>A)for(let i=0;i<10;i++){const u=pr(A,.7),q=i*TAU/10;puff(620+cos(q)*(200+u*190),1090+sin(q)*(60+u*70),40*(1-u),CREAM,7,i)}}
 mascotte(885,1665,.72,{lx:-.8,ly:-.6,lh:[-150,-120],lp:'open',jump:abs(sin(pr(A,.35)*PI))*50});
},
function(){const B=EV.modB,Z=EV.cert,q=max(0,t-Z-.25),sp=q*q*2.6+q*.8;rays(540,870,t>Z?'#b8432f':'#d9a24a',t>Z?'#c9563c':'#e6b965',18,t*(t>Z?.8:.12));shade(540,900,450,1250,.5);const cx=540,cy=870,R=265,N=[-PI/2,PI/6,PI*5/6],sh=spring(Z,7,5)*14;
 at(cx+sh,cy,sp,1,1,()=>{const fr=[back(pr(B-.1,.35)),back(pr(L(2,1).b-.2,.35)),back(pr(Z+.1,.3))];for(let i=0;i<3;i++){const k=fr[i];if(k<=0)continue;const a0=N[i]+.62,a1=a0+.72*k;P(z=>z.arc(0,0,R,a0,a1),null,46);P(z=>z.arc(0,0,R,a0,a1),null,28,MUST);at(cos(a1+.08)*R,sin(a1+.08)*R,a1+.08+PI/2,k,k,()=>poly([[-16,-46],[52,0],[-16,46]],MUST,10))}
  const F=[['A',back(pr(SC[2]+.05,.35))],['B',back(pr(B-.05,.3))],['CERT',back(pr(Z-.05,.25))]];F.forEach(([tp,k],i)=>{if(k>0)foglio(cos(N[i])*R,sin(N[i])*R,1.12*k,-sp,{tipo:tp,op:.7,brow:i<2?.4:0,lx:-cos(N[i])*.7,ly:-sin(N[i])*.7,wide:t>Z?1.15:1})})});
 numerino(cx,cy+115,.62,{dizzy:t>Z+.5,lx:sin(t*4),wide:1.1,m:t>Z?'o':undefined,r:t>Z+.5?sin(t*14)*.2:0,lh:t>Z?[-110,-330]:undefined,rh:t>Z?[110,-330]:undefined});
 if(t>Z&&t<Z+.9){const k=back(pr(Z,.2))*(1-pr(Z+.7,.2));at(270,1240,-.12,k,k,()=>txt('ANCORA?!',0,0,105,CREAM,{sh:9}))}
 mascotte(840,1690,.66,{lx:-.6,ly:-.8,lh:t>Z?[-150,-330]:[-180,-290+sin(t*8)*14],lp:t>Z?'open':'point',rh:t>Z?[150,-330]:undefined,wide:t>Z?1.2:1});
},
function(){const A=EV.scade,B=L(3,1).a-.12,X=EV.chiude,D=EV.cartelli;
 if(t<B){rays(500,900,'#8c9c6a','#99a978',18,t*.1);shade(540,900,450,1250,.5);const v=pr(A-.9,.8),dead=t>A,rr2=dead?-back(pr(A,.4))*1.45:sin(t*3)*.05;at(500,1230,rr2,1,1,()=>{const G=[];const z=30;const Q=k=>{k.moveTo(-190,-480);for(let i=0;i<12;i++)k.quadraticCurveTo(-190+(i+.5)*31.6,-462,-190+(i+1)*31.6,-480);for(let i=0;i<15;i++)k.quadraticCurveTo(172,-480+(i+.5)*32,190,-480+(i+1)*32);for(let i=0;i<12;i++)k.quadraticCurveTo(190-(i+.5)*31.6,-18,190-(i+1)*31.6,0);for(let i=0;i<15;i++)k.quadraticCurveTo(-172,-(i+.5)*32,-190,-(i+1)*32);k.closePath()};P(Q,v>.5?'#cfc5ae':'#f3b8a4',11);rr(-150,-440,300,400,10,v>.5?'#9d9686':'#d9634a',8);txt('16',-75,-392,66,CREAM,{lw:12});txt('MARCA DA BOLLO',0,-66,33,CREAM,{lw:9});el(0,-230,118,122,CREAM,8);
   eyes(0,-256,1.3,{dizzy:dead,sd:2,wide:1+v*.2});mouth(0,-172,1.05,.4,dead?'sad':v>.3?'o':undefined);if(v>.2)P(k=>{k.moveTo(-60,-176);k.quadraticCurveTo(-40,-176+v*130,0,-150+v*150);k.quadraticCurveTo(40,-176+v*130,60,-176);k.quadraticCurveTo(0,-130,-60,-176);k.closePath()},'#f2ede0',7)});
  if(dead){const k=lerp(2.6,1,eo(pr(A,.14)));at(400,890,-.12,k,k,()=>{rr(-280,-80,560,160,20,null,24);rr(-280,-80,560,160,20,null,13,RED);txt('SCADUTA',0,8,128,RED,{lw:20})})}
  mascotte(870,1680,.7,{lx:-.8,ly:-.5,lh:dead?[-150,-330]:[-180,-260],lp:dead?'open':'point',rh:dead?[150,-330]:undefined,wide:dead?1.2:1})}
 else if(t<D){ufficio();timbro(370,1158,1.1,{su:0,lx:.4});const y=lerp(0,430,ei(pr(X-.2,.2))),sh=spring(X,7,6)*14;at(0,sh,0,1,1,()=>{if(y>0){c.save();c.beginPath();c.rect(120,735,500,430);c.clip();rr(125,735+y-440,490,440,6,'#9aa3a0',10);P(k=>{for(let i=0;i<12;i++){k.moveTo(125,735+y-430+i*36);k.lineTo(615,735+y-430+i*36)}},null,6,'#6c7572');c.restore()}banco();if(t>X)at(370,950,sin((t-X)*9)*.12*exp(-(t-X)*1.5),1,1,()=>{const k=back(pr(X,.25));at(0,0,0,k,k,()=>{rr(-200,-72,400,144,18,RED,12);txt('CHIUSO',0,6,104,CREAM,{lw:16})})})});
  at(860,760,spring(X,6,3)*.1,1,1,()=>{el(0,0,165,165,WOOD,12);el(0,0,130,130,'#fffaf0',9);for(let i=0;i<12;i++){const a=i*TAU/12;P(q=>{q.moveTo(cos(a)*102,sin(a)*102);q.lineTo(cos(a)*118,sin(a)*118)},null,8)}const a=lerp(-.8,0,io(pr(B,X-B)));P(q=>{q.moveTo(0,0);q.lineTo(sin(a)*98,-cos(a)*98)},null,12);P(q=>{q.moveTo(0,0);q.lineTo(sin(a/6)*64,-cos(a/6)*64)},null,18);el(0,0,13,13,RED,6)});
  numerino(400,1730,.92,{lx:0,ly:-.9,wide:t>X?1.25:1,m:t>X?'o':undefined,rh:[130,t>X?-330:-280],lh:t>X?[-130,-330]:undefined});mascotte(885,1670,.68,{lx:-.8,ly:-.4,brow:t>X?-.6:0})}
 else{rays(480,900,'#5b8fa0','#6a9dad',18,t*.12);shade(540,900,450,1250,.5);P(k=>{k.moveTo(430,1560);k.lineTo(430,520)},null,54);P(k=>{k.moveTo(430,1560);k.lineTo(430,520)},null,32,WOOD);P(k=>k.ellipse(430,1570,190,40,0,0,TAU),'#7f8f5a',10);
  [['SPORTELLO 5',1],['SPORTELLO 12',-1],['SPORTELLO 4 BIS',1],['PIANO -3',-1],['CHIEDA A LUI',1]].forEach(([s,d],i)=>{const k=back(pr(D+.1+i*.14,.3)),w=sin(t*(3+i)+i)*.05+spring(D+.1+i*.14,4,3)*.2;if(k>0)at(430,590+i*145,w,k*d,k,()=>{P(q=>{q.moveTo(-185,-54);q.lineTo(210,-54);q.lineTo(285,0);q.lineTo(210,54);q.lineTo(-185,54);q.closePath()},[CREAM,MUST,'#ef9a78',CREAM,MUST][i],10);c.scale(d,1);txt(s,d*16,5,s.length>12?45:52,INK,{lw:0})})});
  numerino(430,1720,.8,{dizzy:t>D+.9,lx:sin(t*7),wide:1.2,m:'o',r:t>D+.9?sin(t*9)*.12:0});mascotte(860,1690,.7,{lx:-.6,ly:-.8,lh:[-160,-320],rh:[160,-320],brow:-.4})}
},
function(){const X=EV.ruota,F=EV.quattro;if(t<L(4,1).a-.1){rays(540,900,'#4f7d6d','#5b8a79',18,t*.06);shade(540,900,450,1250,.5);rr(90,540,800,620,20,WOOD,13);rr(120,570,740,560,10,'#2f4a40',9);P(k=>{const a=t*2;k.arc(330,830,130,a,a+5);},null,12,CREAM);{const a=t*2+5;at(330+cos(a)*130,830+sin(a)*130,a+PI/2,1,1,()=>poly([[-20,-26],[26,0],[-20,26]],CREAM,0))}gear(330,830,82,9,t*2,'#b9c9b4');txt('MOTO PERPETUO',490,626,58,CREAM,{lw:0});txt('= ?',610,830,130,CREAM,{lw:0});P(k=>{k.moveTo(500,960);k.lineTo(780,960);k.moveTo(500,1010);k.lineTo(730,1010)},null,7,'#a9b8a4');
  const a=L(4,0).b-.6;if(t>a){const k=lerp(2.6,1,eo(pr(a,.14)));at(490,850,-.13,k,k,()=>{rr(-330,-88,660,176,20,'#2f4a40',22);rr(-330,-88,660,176,20,null,13,RED);txt('IMPOSSIBILE',0,8,112,'#ff6a4e',{lw:16})})}
  mascotte(850,1690,.78,{lx:-.6,ly:-.7,lh:[-190,-300+sin(t*7)*18],lp:'point',brow:.2})}
 else{const u=max(0,t-X),w=u*3+u*u*1.6,sh=t>F?sin(t*60)*4:0;rays(480,900,t>F?'#c93f2c':'#d9a24a',t>F?'#dc5a3c':'#e6b965',18,t*(t>F?1:.2));shade(540,900,450,1250,.5);if(t>F)speed(450,900,30,CREAM,520,.5);
  at(sh,-sh,0,1,1,()=>{gear(770,1130,120,11,-w*1.5,'#c7a25a');gear(150,1150,95,9,-w*1.8,'#8fa9a8');P(k=>{k.moveTo(330,1500);k.lineTo(450,880);k.lineTo(570,1500)},null,60);P(k=>{k.moveTo(330,1500);k.lineTo(450,880);k.lineTo(570,1500)},null,36,WOOD);
   el(450,880,330,330,null,48);el(450,880,330,330,null,28,0,TEAL);for(let i=0;i<6;i++){const a=w+i*TAU/6;P(k=>{k.moveTo(450,880);k.lineTo(450+cos(a)*325,880+sin(a)*325)},null,20);P(k=>{k.moveTo(450,880);k.lineTo(450+cos(a)*325,880+sin(a)*325)},null,8,TEAL);foglio(450+cos(a)*300,880+sin(a)*300,.62,a+PI/2,{tipo:['A','B','CERT'][i%3],wide:1.2,op:.8})}el(450,880,70,70,MUST,12);eyes(450,868,.72,{dizzy:t>F});mouth(450,912,.6,.7);
   for(let i=0;i<4;i++){const q=(t*1.1+i/4)%1;puff(800+sin(q*5+i)*26,1000-q*430,(20+q*46)*(1-q*.4),CREAM,7,i)}
   const k=back(pr(L(4,1).a+.1,.3))*(1+.12*sin(pr(F,.3)*PI));if(k>0)at(420,1330,-.02,k,k,()=>{rr(-255,-58,510,116,16,t>F?RED:CREAM,11);txt('SPORTELLO 4',0,6,78,t>F?CREAM:RED,{lw:t>F?14:0})})});
  mascotte(865,1690,.72,{lx:-.7,ly:-.7,lh:t>F?[-150,-330]:[-180,-280],lp:t>F?'open':'point',rh:t>F?[150,-330]:undefined,kick:t>F})}
},
function(){const T=EV.turno,M=EV.manca,k=t>M;ufficio();timbro(370,1158,1.2,{su:0,lx:.2,ly:.6,op:t>L(5,1).a&&t<L(5,1).b?.9*TL.talk[floor(t*30)]:0});banco();
 tabellone(850,560,'SERVIAMO IL',t>T?'347':String(min(346,12+floor((t-SC[5])*170))),330);if(t>T&&!k)scintille(430,1250,T,26);
 P(q=>{for(const[x,y,d]of[[92,642,1],[648,642,-1]]){for(let i=0;i<4;i++){const a=i*PI/6;q.moveTo(x,y);q.lineTo(x+d*cos(a)*110,y+sin(a)*110)}for(const r of[45,80])for(let i=0;i<3;i++){const a=i*PI/6;q.moveTo(x+d*cos(a)*r,y+sin(a)*r);q.quadraticCurveTo(x+d*cos(a+.26)*r*.85,y+sin(a+.26)*r*.85,x+d*cos(a+.52)*r,y+sin(a+.52)*r)}}},null,4,'#fffaf0');
 const f=back(pr(M+1.05,.45));numerino(430,1730,1.05,{vecchio:1,r:-f*1.5,fermo:t<T,lx:0,ly:-.6,wide:k?1.2:1,dizzy:k&&t>M+.6,m:k?'o':undefined,op:t>T?.8:0,lh:t>T&&!k?[-130,-330]:undefined,rh:t>T&&!k?[130,-330]:undefined});
 if(k){const z=lerp(2.4,1,eo(pr(M,.15)));at(385,985,-.06,z,z,()=>{star(0,0,18,275,215,RED,14,.1);txt('MANCA UNA',0,-38,62,CREAM,{sh:6});txt('FOTOCOPIA!',0,38,72,MUST,{sh:8})})}
 mascotte(875,1665,.76,{lx:k?0:-.8,ly:k?.2:-.3,lh:k?[-52,-300]:[-170,-150],la:k?-.9:undefined,brow:k?-.7:0,m:0,jump:t>T&&!k?abs(sin(beat*PI))*40:0,talk:TL.talk[floor(t*30)]});
}];
