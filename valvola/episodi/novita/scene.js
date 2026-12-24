// L'IA ha messo gli occhi: voce + fotocamera in diretta
const A1='#3b2f8f',A2='#4839a6',B1='#ff7f9f',B2='#ff95b1',G1='#1f8f86',G2='#2aa196',C1='#2f7fd0',C2='#3f92e2';
function onde(x,y,a,col=LEMON){for(let i=0;i<3;i++){const q=(t*1.4+i/3)%1;c.save();c.globalAlpha=(1-q)*a;P(k=>k.arc(x,y,60+q*170,-.7,.7),null,14,col);c.restore()}}
function rubinetto(x,y,s,o={}){at(x,y,0,s,s,()=>{const sh=o.fix?0:sin(t*30)*3;at(sh,0,0,1,1,()=>{P(k=>k.roundRect(-250,-40,130,110,14),DSTEEL,11);P(k=>{k.moveTo(-130,-20);k.lineTo(30,-20);k.bezierCurveTo(130,-20,150,40,150,130);k.lineTo(70,130);k.bezierCurveTo(70,70,50,56,10,56);k.lineTo(-130,56);k.closePath()},STEEL,12);rr(-60,-86,60,70,10,DSTEEL,9);at(-30,-104,o.fix?0:sin(t*9)*.15,1,1,()=>{rr(-120,-34,240,46,23,PINK,10)});eyes(-10,-6,.78,{lx:.4,ly:.4,wide:o.fix?1:1.25,sd:2});mouth(4,36,.5,0,o.fix?'smile':'sad')});
 if(!o.fix){for(let i=0;i<7;i++){const q=(t*1.5+i/7)%1;goccia(110+sin(i*4)*12*q*4,170+q*q*420,18)}if(o.spruzzo)for(let i=0;i<14;i++){const q=(t*1.8+rnd(i))%1,a=-PI*rnd(i+4);goccia(-30+cos(a)*q*330,-100+sin(a)*q*300+q*q*330,17)}}})}
function goccia(x,y,r){P(z=>{z.moveTo(x,y-r*1.7);z.quadraticCurveTo(x+r*1.4,y+r*.3,x,y+r);z.quadraticCurveTo(x-r*1.4,y+r*.3,x,y-r*1.7)},SKY,6)}
function mirino(x,y,w,h,col=LEMON){const p=1+.03*sin(t*8);at(x,y,0,p,p,()=>P(k=>{for(const a of[-1,1])for(const b of[-1,1]){k.moveTo(a*w,b*(h-60));k.lineTo(a*w,b*h);k.lineTo(a*(w-60),b*h)}},null,16,col))}
function cartaC(x,y,s,r,o={}){at(x,y,r,s,s,()=>{rr(-200+9,-125+10,400,250,34,INK,0);rr(-200,-125,400,250,34,VIOLET,12);P(k=>k.rect(-200,-92,400,46),INK,0);rr(-164,-18,76,56,12,LEMON,8);txt('**** ****',30,82,58,WHITE,{lw:10});eyes(50,-8,.72,{lx:-.5,wide:1.3,sd:4});if(o.no)mouth(50,40,.5,0,'o')})}
const volto=(o={})=>{rays(0,0,NIGHT,'#3a2e86',10,t*.3);for(const d of[-1,1])el(d*50,-60,24,o.occhi?0:40*cl(blinkAt(2),.08),MINT,0);if(o.occhi)eyes(0,-60,1.5*o.occhi,{lx:o.lx||0,ly:o.ly||0,wide:1.1,sd:2});if(o.talk>.12)el(0,70,42,10+o.talk*30,MINT,0);else P(k=>{k.moveTo(-44,56);k.quadraticCurveTo(0,96,44,56)},null,12,MINT)};
S=[
function(){const X=EV.occhi,on=t>X;rays(540,960,on?B1:A1,on?B2:A2,18,t*(on?.4:.12));shade(540,960,440,1200,.4);pavimento(1540);
 const z=on?1+.12*spring(X,3,5):1;telefono(740,1000,1.36*z,on?sin(beat*PI)*.05:0,()=>on?volto({occhi:back(pr(X,.35)),lx:-.7,ly:.1,talk:.5}):(()=>{c.fillStyle='#d9ccff';c.fillRect(-130,-230,260,450);['ciao','come si','fa la','carbonara?'].forEach((s,i)=>{const k=back(pr(.8+i*.35,.25));if(k>0)at(i%2?20:-14,-160+i*84,0,k,k,()=>{rr(-104,-34,208,68,26,i%2?PINK:VIOLET,7);txt(s,0,5,31,WHITE,{lw:0})})});txt('|',0,170,50,floor(t*3)%2?INK:'#d9ccff',{lw:0})})(),{gambe:1,passo:on?.5:0});
 if(on)scintille(700,930,X,36);
 valvola(265,1760,1.08,{lx:.8,ly:-.4,rh:on?[150,-340]:[200,-190+abs(sin(t*20))*30],rp:on?'open':'point',lh:on?[-150,-340]:undefined,wide:on?1.25:1,brow:on?-1:-.2,jump:abs(sin(pr(X,.45)*PI))*70})},
function(){const F=EV.flash,R=EV.parla,on=t>R;rays(540,960,C1,C2,18);shade(540,960,440,1200,.4);pavimento(1540);
 // una pianta triste da mostrare
 at(820,1420,sin(t*2)*.03,1.15,1.15,()=>{P(k=>{k.moveTo(-90,-20);k.lineTo(90,-20);k.lineTo(64,130);k.lineTo(-64,130);k.closePath()},PINK,11);eyes(0,42,.6,{lx:-.5,sd:3});mouth(0,86,.5,0,on?'smile':'sad');const dr=on?eo(pr(R+.5,.8)):0;for(const[d,l]of[[-1,1],[1,1],[-.35,1.25],[.4,1.3]]){const ex=d*lerp(170,110,dr),ey=lerp(-90,-260,dr)*l;P(k=>{k.moveTo(d*20,-20);k.quadraticCurveTo(d*50,lerp(-200,-150,dr)*l,ex,ey)},null,13,'#1f8f86');el(ex,ey,54,26,MINT,9,d*lerp(1.2,-.9,dr))}});
 telefono(410,930,1.05,-.06+sin(t*2)*.02,()=>{on?volto({talk:TL.talk[floor(t*30)]*.9,occhi:.8,lx:.8,ly:.5}):(()=>{c.fillStyle='#bfe9ff';c.fillRect(-130,-230,260,450);at(0,80,0,.7,.7,()=>{P(k=>{k.moveTo(-90,-20);k.lineTo(90,-20);k.lineTo(64,130);k.lineTo(-64,130);k.closePath()},PINK,11);for(const d of[-1,1]){P(k=>{k.moveTo(d*20,-20);k.quadraticCurveTo(d*50,-200,d*170,-90)},null,13,'#1f8f86');el(d*170,-90,54,26,MINT,9,d*1.2)}});mirino(0,0,100,170)})()});
 const fl=t>F?1-pr(F,.25):0;if(fl>0){c.fillStyle=`rgba(255,255,255,${fl*.85})`;c.fillRect(-60,-60,W+120,H+120)}
 if(on)onde(560,900,1);
 if(on){const k=back(pr(R+.35,.3));at(800,860,.03,k,k,()=>{P(q=>{q.moveTo(-150,60);q.lineTo(-250,96);q.lineTo(-120,110);q.closePath()},WHITE,10);rr(-210,-120,420,240,60,WHITE,10);P(q=>{q.moveTo(-146,62);q.lineTo(-116,104)},null,14,WHITE);txt('HA SETE!',0,-24,84,VIOLET,{lw:0});txt('DALLE ACQUA',0,56,52,PINK,{lw:0})})}
 valvola(380,1800,1,{lx:.5,ly:-.8,lh:[-60,-560+40],rh:[120,-540+60],lp:'fist',rp:'fist',lb:.1,rb:-.1})},
function(){const X=EV.scoppia,K=EV.fix,ok=t>K;rays(540,900,ok?B1:G1,ok?B2:G2,18,t*.2);shade(540,950,440,1200,.4);pavimento(1540);
 rubinetto(400,860,1.35,{fix:ok,spruzzo:t>X});
 if(!ok){const h=lerp(20,220,pr(SC[2],K-SC[2]));P(k=>{k.moveTo(-40,H+40);k.lineTo(-40,1840-h);for(let i=0;i<8;i++)k.quadraticCurveTo(30+i*150,1800-h+sin(t*6+i)*20,110+i*150,1840-h);k.lineTo(W+80,H+40);k.closePath()},SKY,11)}
 telefono(850,1150,.86,.08+sin(t*3)*.04,()=>volto({occhi:.9,lx:-.9,ly:-.4,talk:ok?.7:.1}));
 if(ok){timbro('AGGIUSTATO!',540,560,K,LEMON,118,-.03);scintille(420,900,K,34)}
 valvola(270,1790,.95,{lx:ok?.5:-.1,ly:-.8,wide:ok?1.1:1.35,brow:ok?-.3:-1,rh:ok?[160,-330]:[190,-250+sin(t*20)*20],lh:ok?[-160,-330]:[-190,-250-sin(t*20)*20],kick:ok});
 if(ok)at(270+170,1790-350,.4,.9,.9,()=>{P(k=>{k.moveTo(0,40);k.lineTo(0,-120)},null,44);P(k=>{k.moveTo(0,40);k.lineTo(0,-120)},null,24,STEEL);P(k=>k.arc(0,-150,46,-1,PI+1),null,40);P(k=>k.arc(0,-150,46,-1,PI+1),null,20,STEEL)})},
function(){const X=EV.trad,u=io(pr(X-.15,.45)),ok=u>.5;rays(540,900,A1,A2,18);shade(540,950,440,1200,.45);pavimento(1540);
 // menu: disegno al posto del testo, che si gira e diventa italiano
 at(370,860,-.03,.92*max(.04,abs(cos(u*PI))),.92,()=>{rr(-270+10,-340+12,540,680,30,INK,0);rr(-270,-340,540,680,30,ok?WHITE:'#ffd3df',12);rr(-245,-315,490,630,18,null,5,ok?MINT:PINK);
  if(ok){txt('MENÙ',0,-248,92,PINK,{lw:0});[['RAMEN','12'],['SUSHI','15'],['TÈ VERDE','4'],['POLPO VIVO?','...']].forEach(([a,b],i)=>{txt(a,-215,-130+i*105,56,INK,{lw:0,al:'left'});txt(b,215,-130+i*105,56,VIOLET,{lw:0,al:'right'})})}
  else{P(z=>{for(let j=0;j<4;j++)for(let i=0;i<2;i++){const x=-110+i*220,y=-215+j*145,r=52,v=(i+j*2)%4;z.moveTo(x-r,y-r*.7);z.lineTo(x+r,y-r*.7);z.moveTo(x,y-r);z.lineTo(x,y+r);if(v%2){z.moveTo(x-r*.7,y);z.lineTo(x+r*.7,y)}if(v>1){z.moveTo(x,y);z.quadraticCurveTo(x-r*.4,y+r*.7,x-r,y+r)}z.moveTo(x,y);z.quadraticCurveTo(x+r*.4,y+r*.7,x+r,y+r)}},null,13)}});
 telefono(820,960,.95,.1+sin(t*3)*.03,()=>volto({occhi:.9,lx:-.9,ly:0,talk:TL.talk[floor(t*30)]}));
 if(ok)scintille(380,900,X,26);
 // polpo in fuga
 if(ok){const q=(t-X-.3)*330,x=560+q,y=1690-abs(sin(t*9))*60;at(x,y,sin(t*9)*.1,1,1,()=>{for(let i=0;i<5;i++)hose(-60+i*30,30,-90+i*45+sin(t*14+i)*18,100,.2,18);el(0,-20,92,88,PINK,11);eyes(0,-34,.9,{lx:.8,wide:1.3});mouth(0,30,.6,.4,'o')})}
 valvola(300,1810,.92,{lx:.6,ly:ok?.2:-.6,rh:[190,-280],rp:'point',lh:[-180,-150],brow:ok?-.8:.2})},
function(){const F0=EV.foto,N=EV.num,on=t>N;rays(540,900,G1,G2,18);shade(540,950,440,1200,.45);pavimento(1540);
 // pellicola che scorre dalla cinepresa
 const off=(t-SC[4])*230;P(k=>k.rect(-40,640,W+80,330),NIGHT,11);P(k=>{for(let i=0;i<22;i++){const x=((i*60-off)%1320+1320)%1320-80;k.moveTo(x,672);k.lineTo(x+24,672);k.moveTo(x,938);k.lineTo(x+24,938)}},null,20,WHITE);
 for(let i=0;i<6;i++){const x=((i*270-off)%1620+1620)%1620-200,m=pr(N-.3+x*.0004,.3);rr(x-115,700,230,210,16,m>.5?LEMON:'#bfe9ff',8);if(m<=.5)at(x,820,sin(i*1.9)*.25,.42,.42,()=>nipote(0,170,1,{sd:i,lh:[-120,-110-60*sin(i)],rh:[120,-110+60*sin(i)]}));else{for(let r=0;r<4;r++)txt([0,1,2].map(q=>String(floor(rnd(i*31+r*7+q)*90)+10)).join(' '),x,732+r*50,46,INK,{lw:0})}}
 label('FOTO',230,1075,F0,230,960,VIOLET,72);label('NUMERI',800,1075,N,800,960,PINK,72);
 nipote(800,1770,1.4,{lx:-.2,ly:-1,wide:on?1.2:1,rh:[120,-250],talk:on?abs(sin(t*20)):0});
 valvola(320,1800,.93,{lx:.3,ly:-.9,rh:on?[190,-330]:[180,-230],rp:'point',lh:[-180,-230],lp:'point',lean:sin(t*2)*.03})},
function(){const A=EV.paga,G=EV.gratis,g=t>L(5,1).a-.05;rays(540,900,A1,A2,18);shade(540,950,440,1200,.4);pavimento(1540);
 const porta=(x,col,nome,a,ap,testo,tc)=>{const k=back(pr(a,.35));if(k<=0)return;at(x,1010,0,k,k,()=>{rr(-215,-300,430,640,40,col,13);rr(-170,-150,340,490,20,'#0c0722',9);txt(nome,0,-222,66,WHITE,{lw:16});if(ap>0){const q=c.createRadialGradient(0,90,10,0,90,330);q.addColorStop(0,'rgba(255,228,92,.9)');q.addColorStop(1,'rgba(255,228,92,0)');c.fillStyle=q;c.globalAlpha=ap;c.fillRect(-165,-145,330,480);c.globalAlpha=1}testo(ap)})};
 porta(290,VIOLET,'ChatGPT',SC[5]+.1,pr(A,.3),ap=>{if(ap<1)P(k=>{k.moveTo(-160,150);k.lineTo(160,150)},null,30,PINK);at(0,40,sin(t*3)*.05,1,1,()=>{const k=back(ap);if(k>0)at(0,0,0,k,k,()=>{el(0,0,120,120,LEMON,12);txt('€',0,8,150,NIGHT,{lw:0})})});if(ap>0)txt('PLUS E PRO',0,250,60,WHITE,{lw:14})});
 if(g)porta(790,'#1f8f86','Gemini',L(5,1).a-.05,pr(G,.3),ap=>{const k=back(ap);if(k>0){at(0,40,-.1+sin(t*4)*.04,k,k,()=>{star(0,0,14,160,122,PINK,11,t*.4);txt('GRATIS',0,6,82,WHITE,{sh:6})});txt('CON GEMINI LIVE',0,250,40,WHITE,{lw:12})}});
 if(t>G)scintille(790,1050,G,30);
 txt('DATI: DICEMBRE 2026',540,575,40,LILAC,{lw:10});
 valvola(540,1875,.8,{lx:g?.8:-.8,ly:-.7,lh:g?[-180,-110]:[-190,-300],lp:g?'open':'point',rh:g?[190,-300]:[180,-110],rp:g?'point':'open'})},
function(){const V=EV.vede,NO=EV.no,q=t>NO,c2=t>L(6,1).a;rays(540,900,q?B1:C1,q?B2:C2,18,t*(q?.4:.15));if(q)speed(540,900,24,WHITE,560,.3);shade(540,950,440,1200,.45);pavimento(1540);
 if(!c2){const k=1+.1*spring(V,3,5);telefono(720,1040,1.3*k,.05,()=>volto({occhi:t>V?1.5:1,lx:sin(t*3)*.9,ly:.3}));if(t>V)label('TI VEDO!',720,580,V,null,null,PINK,80)}
 else{telefono(820,900,.95,.1,()=>volto({occhi:1.1,lx:-.9,ly:.4,talk:.3}));const u=q?eo(pr(NO,.35)):0;if(!q){at(420,930,0,.62,.62,()=>rubinetto(0,0,1.25,{}));timbro('SÌ',420,680,L(6,1).a+1.1,MINT,170)}
  else{cartaC(390,850,.95+.06*spring(NO,4,5),-.1+sin(t*22)*.03,{no:1});at(390,850,0,u*.95,u*.95,()=>{el(0,0,265,265,null,58);el(0,0,265,265,null,36,0,PINK);P(k=>{k.moveTo(-187,-187);k.lineTo(187,187)},null,58);P(k=>{k.moveTo(-187,-187);k.lineTo(187,187)},null,36,PINK)});timbro('NO!',800,1290,L(6,1).b-.45,LEMON,190)}}
 valvola(300,1800,1.1,{lx:.6,ly:-.6,rh:q?[170,-330]:[190,-250+sin(t*8)*12],rp:q?'open':'point',lh:q?[-170,-330]:undefined,brow:q?.7:-.2,wide:q?1.2:1})}
];
