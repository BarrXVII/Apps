// Cervello contro IA, tre round sul ring
const A1='#3b2f8f',A2='#4839a6',B1='#ff7f9f',B2='#ff95b1',G1='#1f8f86',G2='#2aa196',CER='#ffb0c4',CER2='#e0668c';
function cervello(x,y,s,o={}){const b=abs(sin(beat*PI+.5))*12;at(x,y-b*(o.fermo?0:1),o.r||0,s,s,()=>{const ju=0;for(const d of[-1,1]){hose(d*44,-70,d*62,-22+b/s,d*.15,19);shoe(d*62,-12+b/s,d,0,.8)}const lh=o.lh||[-180,-150+sin(beat*PI)*20],rh=o.rh||[180,-150-sin(beat*PI)*20];const la=hose(-110,-170,lh[0],lh[1],.25,19),ra=hose(110,-170,rh[0],rh[1],-.25,19);
 at(0,-190,0,1,1,()=>{P(k=>{k.moveTo(-60,96);k.bezierCurveTo(-170,106,-180,-10,-138,-40);k.bezierCurveTo(-158,-130,-64,-164,-38,-132);k.bezierCurveTo(-10,-172,64,-168,74,-126);k.bezierCurveTo(150,-134,174,-54,142,-22);k.bezierCurveTo(182,34,138,114,60,96);k.quadraticCurveTo(0,122,-60,96);k.closePath()},CER,11);P(k=>{k.moveTo(0,-148);k.quadraticCurveTo(-12,-116,4,-90);k.moveTo(-116,-64);k.quadraticCurveTo(-84,-92,-56,-70);k.moveTo(118,-70);k.quadraticCurveTo(88,-100,56,-74);k.moveTo(-146,20);k.quadraticCurveTo(-114,10,-104,36);k.moveTo(148,24);k.quadraticCurveTo(114,12,104,40)},null,9,CER2);
  if(o.fascia)P(k=>{k.moveTo(-142,-52);k.quadraticCurveTo(0,-96,144,-46)},null,30),P(k=>{k.moveTo(-142,-52);k.quadraticCurveTo(0,-96,144,-46)},null,16,LEMON);
  eyes(0,-14,1.08,{lx:o.lx,ly:o.ly,wide:o.wide,sd:2,dizzy:o.dizzy,brow:o.brow||0});mouth(0,56,.88,o.op??.5,o.bocca);if(o.barba){P(k=>{k.moveTo(-96,40);k.quadraticCurveTo(-70,64,-34,60);k.quadraticCurveTo(0,44,34,60);k.quadraticCurveTo(70,64,96,40);k.bezierCurveTo(110,170,50,150+130*o.barba,0,190+190*o.barba);k.bezierCurveTo(-50,150+130*o.barba,-110,170,-96,40);k.closePath()},WHITE,9);P(k=>{for(const q of[-44,0,44]){k.moveTo(q,96);k.lineTo(q*.7,130+100*o.barba)}},null,5,LILAC);mouth(0,60,.5,.2)}});
 const G=(h,a,p,f)=>o.guantoni?guantone(h[0],h[1],PINK,f):glove(h[0],h[1],a,p||'open',.85,f);G(lh,o.la??la,o.lp,-1);G(rh,o.ra??ra,o.rp,1)})}
function guantone(x,y,col,f=1){at(x,y,0,f,1,()=>{el(0,0,58,54,col,10);el(-34,22,26,22,col,9);P(k=>{k.moveTo(8,-34);k.quadraticCurveTo(34,-26,38,-4)},null,8,WHITE);rr(-36,42,66,24,10,WHITE,8)})}
function ring(a=A1,b=A2,v=.12){rays(540,880,a,b,20,t*v);
 // pubblico
 for(let r=0;r<2;r++)for(let i=0;i<10;i++){const x=i*124-40+r*60,y=1000+r*70-abs(sin(beat*PI+i*1.7+r))*26;P(k=>{k.arc(x,y,56,PI,0);k.lineTo(x+70,y+140);k.lineTo(x-70,y+140);k.closePath()},r?'#231a5c':'#2f2478',7);for(const d of[-1,1])el(x+d*17,y-10,6,11,LILAC,0)}
 shade(540,880,430,1200,.4);P(k=>k.rect(-40,1560,W+80,500),'#d9ccff',12);P(k=>k.rect(-40,1840,W+80,300),VIOLET,12);
 for(const[y,q]of[[1190,PINK],[1310,WHITE],[1430,MINT]])P(k=>{k.moveTo(-40,y);k.quadraticCurveTo(540,y+22+sin(t*3)*6,W+40,y)},null,26),P(k=>{k.moveTo(-40,y);k.quadraticCurveTo(540,y+22+sin(t*3)*6,W+40,y)},null,12,q);
 for(const x of[36,1044])rr(x-34,1130,68,460,14,LEMON,11)}
function round(n,a){const k=back(pr(a,.3))*(1-pr(a+1.35,.2));if(k>0)at(540,850,sin(t*5)*.02,k,k,()=>{star(0,0,18,330,270,PINK,14,t*.3);txt('ROUND',0,-80,130,WHITE,{sh:8});txt(String(n),0,95,250,LEMON,{sh:12})})}
S=[
function(){const A=EV.entra,B=EV.entra2;ring(A1,A2,.2);
 const u=back(pr(A,.4)),v=back(pr(B,.4));if(t>A)cervello(lerp(-300,300,u),1720,1.25,{guantoni:1,fascia:1,lx:.8,brow:.9,lh:[-130,-260+sin(t*12)*16],rh:[190,-240-sin(t*12)*22],op:.7});
 if(t>B)nipote(lerp(1400,810,v),1730,1.55,{lx:-.8,lh:[-130,-190+sin(t*12+1)*18],rh:[110,-200-sin(t*12)*14],lp:'fist',rp:'fist',talk:.4});
 const m=t>B+.5?back(pr(B+.5,.3)):0;if(m>0)at(560,920,-.06,m,m,()=>{star(0,0,12,190,130,LEMON,12,t*.5);txt('VS',0,6,170,PINK,{sh:8})});
 // Valvola arbitro
 valvola(540,1905,t<A?1.15:.6,{lx:t<A?0:t<B?-.8:.8,rh:t>A?[190,-290]:[170,-300],lh:t<B?[-190,-290]:[-190,-120],brow:-.6,rp:'open'});},
function(){const wa=EV.watt,ma=EV.mangia,X=EV.anni,l=t>L(1,2).a-.05,big=t>X;ring(big?B1:A1,big?B2:A2,big?.5:.12);
 cervello(270,1710,1.12,{lx:l?.8:0,wide:l?1.2:1,rh:l?[180,-130]:[170,-300],rp:l?'open':'point',op:l?.2:.6,lh:[-170,-140],brow:l?-.3:0});
 if(t>wa){const k=back(pr(wa,.3));at(270,1120,sin(t*4)*.05,k,k,()=>{const g=c.createRadialGradient(0,0,10,0,0,230);g.addColorStop(0,'rgba(255,228,92,.85)');g.addColorStop(1,'rgba(255,228,92,0)');c.fillStyle=g;c.fillRect(-240,-240,480,480);el(0,-20,78,82,'#fff3a0',10);rr(-34,56,68,50,10,DSTEEL,9);P(z=>{z.moveTo(-24,30);z.lineTo(-14,-20);z.lineTo(0,10);z.lineTo(14,-20);z.lineTo(24,30)},null,6,'#ff8a3c')});label('20 WATT',270,955,wa+.1,null,null,VIOLET,76)}
 // l'IA mangia fulmini a tavola
 const f=l?1+.42*io(pr(ma,X-ma)):1;nipote(790,1720,1.35*f,{lx:-.3,wide:l?1.2:1,talk:l&&!big?abs(sin(t*16)):.1,lh:l?[-110,-190]:undefined,rh:l?[110,-190]:undefined});
 if(l&&!big)for(let i=0;i<7;i++){const q=(t*1.5+i/7)%1,a=i*2.4,x=lerp(830+cos(a)*230,790,q),y=lerp(960+sin(a)*260,1720-1.35*f*225,q);at(x,y,sin(t*9+i)*.4,1.1*(1-q*.6),1.1*(1-q*.6),()=>poly([[-10,-70],[44,-70],[14,-14],[52,-14],[-26,76],[-4,10],[-42,10]],LEMON,9))}
 if(big){timbro('7.000 ANNI!',540,740,X,LEMON,160,-.05);scintille(540,900,X,40)}
 if(!l)round(1,SC[1]+.1);valvola(540,1895,.62,{lx:l?.7:-.7,ly:-.5,wide:big?1.35:1,brow:big?-1:-.3,lh:big?[-150,-330]:undefined,rh:big?[150,-330]:undefined})},
function(){const Li=EV.libri,X=EV.vecchio,l=t>Li-.05,z=eo(pr(X-.1,.9));ring(G1,G2);
 // montagna di libri che la IA si beve
 const n=l?min(26,floor((t-Li)/.1)):0;for(let i=0;i<n;i++){const r=floor(i/2),x=790+(i%2?96:-96)+sin(i*5)*16,y=1760-r*56;const k=back(pr(Li+i*.1,.2));at(x,y-(1-k)*300,sin(i*3)*.05,1,1,()=>{rr(-100,-27,200,54,9,[PINK,VIOLET,LEMON,SKY,MINT][i%5],9);P(q=>{q.moveTo(-60,-20);q.lineTo(-60,20)},null,7,WHITE)})}
 const top=1735-max(0,floor((n-1)/2))*56;nipote(790,l?top:1730,1.1,{lx:l?sin(t*30)*.8:-.3,ly:.4,wide:1.15,lh:l?[-90,-60-abs(sin(t*18))*50]:undefined,rh:l?[90,-60-abs(cos(t*18))*50]:undefined,talk:l?.3:0});
 cervello(280,1720,1.2,{lx:.2,ly:l?.6:0,lh:l?[-60,-90]:undefined,rh:l?[70,-90]:undefined,barba:z>0?z:0,op:.2,wide:z>.5?.8:1,r:sin(t*40)*.008*z});
 if(l){at(286,1720-1.2*78,sin(t*2)*.03,1,1,()=>{P(k=>{k.moveTo(0,20);k.quadraticCurveTo(-70,-20,-130,6);k.lineTo(-130,-90);k.quadraticCurveTo(-70,-116,0,-76);k.quadraticCurveTo(70,-116,130,-90);k.lineTo(130,6);k.quadraticCurveTo(70,-20,0,20);k.closePath()},PINK,10);P(k=>{k.moveTo(0,20);k.lineTo(0,-76)},null,7)})}
 if(t>X){timbro('+1.000 ANNI',325,900,X,LEMON,92,-.05)}
 if(!l)round(2,SC[2]+.1);valvola(540,1895,.6,{lx:l?(t>X?-.8:.8):0,ly:-.6,brow:-.5,wide:l?1.15:1,rh:[180,-260],rp:'point'})},
function(){const g=EV.gatto,M=EV.monte,l=t>g-.6,big=t>M;ring(big?B1:A1,big?B2:A2,big?.4:.12);
 // il bimbo-cervello e il suo unico gatto
 cervello(260,1700,.95,{lx:l?.6:0,ly:.4,rh:[190,-120],rp:l?'thumb':'open',lh:[-150,-220],op:.8});at(260,1700-.95*335,sin(t*3)*.04,1,1,()=>{P(k=>{k.moveTo(-70,10);k.quadraticCurveTo(0,-110,70,10);k.closePath()},SKY,9);P(k=>{k.moveTo(0,-48);k.lineTo(0,-80)},null,12);P(k=>{for(const d of[-1,1]){k.moveTo(0,-84);k.quadraticCurveTo(d*50,-104,d*70,-78)}},null,16,PINK)});
 if(t>g){const k=back(pr(g,.3));gatto(480,1660,.62*k,'#ffb86b',0);label('GATTO!',270,1080,g+.2,null,null,'#1f8f86',70)}
 const N=26;if(big)for(let i=0;i<N;i++){const row=floor((-1+Math.sqrt(1+8*i))/2),col=i-row*(row+1)/2,y0=1060+row*108,x0=810+(col-row/2)*112,u=cl((t-M-(6-row)*.05)/.35),y=lerp(-300,y0,ei(u));if(u>0)gatto(x0,min(y,1740),.5,[ '#ffb86b',LILAC,WHITE,SKY,PINK][i%5],i)}
 if(!big)nipote(830,1730,1.35,{lx:-.8,ly:.2,lh:[-60,-300],lp:'point',bocca:l?'sad':undefined});else nipote(850,1890,.95,{ly:-1,dizzy:1,bocca:'sad',lh:[-120,-280],rh:[120,-280]});
 if(l&&!big)txt('?',985,1330,150,LEMON,{sh:8});
 if(!l)round(3,SC[3]+.1);valvola(500,1905,.6,{lx:big?.8:-.5,ly:-.6,wide:big?1.35:1,brow:big?-1:-.3,jump:big?abs(sin(pr(M,.4)*PI))*50:0})},
function(){const p=EV.pari,q=EV.squadra,e=t>L(4,1).a-.05,on=t>q;ring(on?B1:G1,on?B2:G2,on?.5:.15);if(on&&!e)speed(540,1200,30,LEMON,600,.35);
 const J=on?abs(sin(beat*PI))*40:0;cervello(230,1730-J,1.1,{guantoni:0,lx:.7,rh:[150,on?-370:-250],rp:on?'fist':'open',lh:on?[-150,-330]:undefined,op:.9});nipote(850,1740-J,1.4,{lx:-.7,lh:[-100,on?-280:-190],lp:on?'fist':'open',rh:on?[110,-280]:undefined,talk:.7});
 valvola(540,1800,1.12,{lx:e?0:sin(t*3)*.6,ly:e?0:-.1,lh:e?[-170,-190+sin(t*8)*14]:[-175,-330],rh:e?[175,-330+sin(t*8)*14]:[175,-330],lp:e?'open':'open',rp:e?'point':'open',brow:e?-1:-.3,wide:e?1.15:1,idea:on?.7:0});
 if(t>p&&!e){on?timbro('SQUADRA!',540,860,q,LEMON,180):timbro('PAREGGIO!',540,860,p,LEMON,160)}
 if(on)scintille(540,1100,q,44);
 if(e){const k=back(pr(L(4,1).a,.3));at(270,900,-.08+sin(t*4)*.03,k,k,()=>{rr(-170,-80,340,160,40,CER,12);txt('CERVELLO',0,6,66,INK,{lw:0})});at(810,900,.08-sin(t*4)*.03,k,k,()=>{rr(-170,-80,340,160,40,MINT,12);txt('IA',0,8,110,INK,{lw:0})});at(540,900,0,k,k,()=>txt('O',0,0,90,WHITE,{sh:6}))}}
];
function gatto(x,y,s,col,i){const b=abs(sin(beat*PI+i))*8;at(x,y-b,sin(beat*PI+i)*.06,s,s,()=>{P(k=>{k.moveTo(60,80);k.bezierCurveTo(150,70,140,-20,112+sin(t*8+i)*14,-46)},null,30);P(k=>{k.moveTo(60,80);k.bezierCurveTo(150,70,140,-20,112+sin(t*8+i)*14,-46)},null,14,col);el(0,60,70,72,col,11);for(const d of[-1,1]){el(d*34,122,28,17,WHITE,8);poly([[d*78,-60],[d*70,-142],[d*20,-104]],col,11)}el(0,-50,90,72,col,11);eyes(0,-56,.72,{sd:i,lx:sin(i)*.6});P(k=>{for(const d of[-1,1])for(const q of[-4,10]){k.moveTo(d*50,-12+q*.4);k.lineTo(d*104,-18+q*1.6)}},null,5);P(k=>{k.moveTo(-16,-8);k.quadraticCurveTo(-8,4,0,-8);k.quadraticCurveTo(8,4,16,-8)},null,7)})}
