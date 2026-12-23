// Perche' il panettone si raffredda a testa in giu'
CAPPELLO='natale';FINE=FINE_NATALE;
const PASTA='#f0cf86',CROSTA='#b5672f',CARTA='#7d4a2e';
function cucina(){c.fillStyle='#e8c98d';c.fillRect(-60,-60,W+120,H+120);P(k=>{for(let i=0;i<9;i++){k.moveTo(i*140-20,-60);k.lineTo(i*140-20,1500)}for(let j=0;j<11;j++){k.moveTo(-60,j*140);k.lineTo(W+60,j*140)}},null,5,'#cfa968');shade(540,900,420,1250,.5);P(k=>k.rect(-40,1500,W+80,70),MUST,10);P(k=>k.rect(-40,1570,W+80,420),'#8a4a30',10);P(k=>{for(let i=0;i<4;i++)k.roundRect(i*290-20,1630,250,320,14)},null,7,'#5e2f1e');ghirlanda()}
const chicchi=(n,w,h,f)=>{for(let i=0;i<n;i++){const a=rnd(i+11)*TAU,r=Math.sqrt(rnd(i+23));el(cos(a)*r*w,f+sin(a)*r*h,11,8,i%3?'#4a2a1c':(i%2?'#d9743a':'#6fa04f'),4,rnd(i)*3)}};
// panettone: origine al centro della base; h altezza cupola, sag afflosciamento
function panettone(x,y,s,r,o={}){at(x,y,r,s,s,()=>{const sg=o.sag||0,h=(o.h??1)*185*(1-.62*sg),w=172+34*sg+(o.gonfia||0)*12,top=-205+34*sg;
 if(o.spiedi>0){const k=o.spiedi;for(const yy of[-34,-62]){P(q=>{q.moveTo(lerp(-900,-255,k),yy);q.lineTo(lerp(-500,255,k),yy)},null,17);P(q=>{q.moveTo(lerp(-900,-255,k),yy);q.lineTo(lerp(-500,255,k),yy)},null,7,STEEL)}}
 const D=k=>{k.moveTo(-138,top+10);k.bezierCurveTo(-w-50,top-10,-w-24,top-h*.62,-w*.62,top-h*.86);k.bezierCurveTo(-w*.3,top-h*1.12,w*.3,top-h*1.12,w*.62,top-h*.86);k.bezierCurveTo(w+24,top-h*.62,w+50,top-10,138,top+10);k.closePath()};
 P(D,o.crudo?PASTA:CROSTA,11);c.save();c.beginPath();D(c);c.clip();if(!o.crudo){P(k=>{k.moveTo(-w,top-h*.42);k.quadraticCurveTo(0,top-h*1.0,w,top-h*.42);k.moveTo(-20,top-h*1.2);k.quadraticCurveTo(26,top-h*.6,0,top+10)},null,25,'#e9b865');P(k=>{k.moveTo(-w*.7,top-h*.5);k.quadraticCurveTo(-w*.4,top-h*.86,-10,top-h*.9)},null,9,'#e0985a')}chicchi(13,w*.95,h*.42,top-h*.45);c.restore();P(D,null,11);
 P(k=>{k.moveTo(-160-8*sg,top);k.lineTo(160+8*sg,top);k.lineTo(138,0);k.lineTo(-138,0);k.closePath()},CARTA,11);P(k=>{for(let i=-5;i<=5;i++){k.moveTo(i*29,top+10);k.lineTo(i*25,-8)}},null,5,'#5b321d');P(k=>{k.moveTo(-160-8*sg,top+6);k.lineTo(160+8*sg,top+6)},null,15,MUST);
 at(0,-112+16*sg,o.gira?PI:0,1,1,()=>{const z=o.gira?-1:1;if(o.dorme){P(k=>{for(const d of[-1,1]){k.moveTo(d*30-20,-20);k.quadraticCurveTo(d*30,-2,d*30+20,-20)}},null,8);mouth(0,26,.6,0,'smile')}else{eyes(0,-22,.82,{lx:o.lx||0,ly:o.ly||0,sd:4,wide:o.wide,dizzy:o.dizzy,brow:o.brow});mouth(0,42,.72,o.op??.3,o.m)}});
 if(o.fumo)for(let i=0;i<3;i++){const u=(t*.6+i/3)%1;c.save();c.globalAlpha=sin(u*PI)*.8;P(k=>{for(let j=0;j<=10;j++)k[j?'lineTo':'moveTo'](-90+i*90+sin(j*.8+t*5)*12,top-h-20-u*70-j*9)},null,9,CREAM);c.restore()}})}
function cavalletti(x,yb,s,k=1){for(const d of[-1,1]){const X=x+d*215*s;P(q=>{q.moveTo(X,1504);q.lineTo(X,lerp(1504,yb,k))},null,44);P(q=>{q.moveTo(X,1504);q.lineTo(X,lerp(1504,yb,k))},null,24,WOOD);if(k>.5)rr(X-38,yb-18,76,30,10,MUST,9);rr(X-62,1478,124,30,10,WOOD,9)}}
function lievito(x,y,s,o={}){at(x,y,sin(t*3+(o.sd||0))*.08,s*(1+(o.pieno||0)*.2),s,()=>{at(48,-46,.5,1,1,()=>el(0,0,32,27,'#f7e3ae',8));el(0,0,70,62,'#f3d793',9);P(k=>k.ellipse(-8,-8,50,42,0,PI*1.05,PI*1.4),null,9,'#fff3cf');eyes(0,-14,.62,{sd:o.sd||0,lx:o.lx||0,ly:o.ly||0});const g=o.op??.6;if(o.soffia)mouth(0,28,.6,0,'o');else if(g>.75)P(k=>{k.moveTo(-32,12);k.quadraticCurveTo(0,20,32,12);k.bezierCurveTo(32,58*g,-32,58*g,-32,12);k.closePath()},'#5a1512',7),el(0,34*g+4,15,8,RED,0);else mouth(0,24,.66,g)})}
function bolla(x,y,r,o={}){el(x,y,r,r,'rgba(255,250,232,.86)',9);P(k=>k.arc(x,y,r*.74,PI*1.05,PI*1.42),null,max(4,r*.1),'#fff');if(r>26){eyes(x,y-r*.1,r/95,{sd:x*.01,lx:o.lx||0,ly:o.ly??-.5});mouth(x,y+r*.36,r/105,o.op??.4,o.m)}}
S=[
function(){cucina();const q=t>L(0,1).a,sw=sin(t*2.6)*.05+spring(1,1.6,1.5)*.2;cavalletti(385,640,1.3);
 const f=back(pr(.55,.45));at(385,0,0,1,1,()=>panettone(0,lerp(-300,565,f),1.3,PI+sw*.6,{spiedi:1,op:q?.9:.5,m:q?undefined:'o',wide:1.1,lx:-.7,ly:-.2,fumo:0}));
 if(q)for(let i=0;i<3;i++){const k=back(pr(L(0,1).a+.25+i*.14,.3));at(775+i*98,700+(i%2)*90-abs(sin(t*3+i))*26,sin(t*2+i)*.2,k,k,()=>txt('?',0,0,135,RED,{sh:7}))}
 mascotte(860,1660,.74,{r:q?-.12*back(pr(L(0,1).a,.4)):0,lx:-.8,ly:-.7,lh:[-180,-310+sin(t*8)*16],lp:'point',idea:q?.3:0,wide:q?1.15:1});
},
function(){cucina();const z=back(pr(EV.zoom,.45)),bl=sin(t*2)*8;
 // barattolo
 P(k=>k.roundRect(180,830,440,670,50),'#dfeae2',11);c.save();c.beginPath();c.roundRect(188,838,424,654,44);c.clip();const y=1010+bl-30*pr(SC[1],2);P(k=>{k.moveTo(150,1520);k.lineTo(150,y);for(let i=0;i<4;i++)k.quadraticCurveTo(205+i*125,y-60-sin(t*3+i)*10,265+i*125,y);k.lineTo(660,1520);k.closePath()},PASTA,10);for(let i=0;i<12;i++){const u=(t*.25+rnd(i))%1;bolla(230+rnd(i+3)*340,1480-u*430,12+rnd(i)*18)}c.restore();
 P(k=>{k.moveTo(218,900);k.lineTo(218,1430)},null,16,'#fffaf0');P(k=>k.roundRect(165,770,470,80,18),RED,10);P(k=>{for(let i=0;i<9;i++){k.moveTo(195+i*52,782);k.lineTo(195+i*52,838)}},null,7,'#8e2519');
 if(z<.1){eyes(400,1090,1.2,{sd:2});mouth(400,1165,1.1,.5);label('LIEVITO MADRE',400,1300,L(1,0).a+.55,null,null,'#b27a1e')}
 if(z>0){const cx=410,cy=930,R=375*z;at(cx,cy,.8,1,1,()=>{rr(R-6,-34,230*z,68,26,WOOD,11)});c.save();c.beginPath();c.arc(cx,cy,max(1,R),0,TAU);c.clip();rays(cx,cy,'#e0b566','#eac57c',16,t*.2);
  for(let i=0;i<15;i++){const a=i*2.4,r=62*Math.sqrt(i+.3),x=cx+cos(a+t*.12)*r*1.32,y=cy+sin(a+t*.12)*r*1.32-abs(sin(t*6+i*1.3))*18;lievito(x,y,.8+rnd(i)*.2,{sd:i,op:.55+.45*abs(sin(t*9+i)),ly:-.3})}c.restore();el(cx,cy,R,R,null,38);el(cx,cy,R,R,null,18,0,MUST);P(k=>k.arc(cx,cy,max(1,R-34),PI*1.08,PI*1.33),null,14,'#fffaf0');
  const k=back(pr(EV.zoom+.7,.3));if(k>0)at(780,640,.1,k,k*(1+.07*sin(t*18)),()=>txt('FAME!',0,0,130,RED,{sh:8}))}
 mascotte(860,1660,.72,{lx:-.8,ly:-.7,lh:[-190,-280+sin(t*8)*14],lp:'point',idea:z*.4});
},
function(){const X=EV.soffia,so=t>X;rays(500,900,'#dcae62','#e5bc75',18,t*.12);shade(540,900,450,1250,.5);const Y=[[210,1090],[430,930],[650,1100],[860,930],[430,1290]];
 for(let i=0;i<5;i++){const cyc=((t-SC[2])*1.25+i*.21)%1,op=so?0:.5+.5*sin(min(1,cyc*1.15)*PI),x=Y[i][0],y=Y[i][1]+sin(t*2+i)*10;lievito(x,y,1.45,{sd:i,op,lx:so?0:.2,ly:so?0:-.8,pieno:so?.5+.5*sin(t*8+i):pr(X-1.2,1),soffia:so});
  if(!so){const u=cl(cyc/.62),q=1-u;if(cyc<.66)at(lerp(x+20,x+120+i*20,q),lerp(y+22,y-560,q*q),t*5+i,1-.4*u*u,1-.4*u*u,()=>{rr(-34,-34,68,68,10,'#fffaf0',8);P(k=>{k.moveTo(-16,-18);k.lineTo(6,-18)},null,6,'#d8ccb2');eyes(0,-6,.36,{wide:1.2,sd:i});mouth(0,17,.28,1,'o')})}}
 if(so)for(let i=0;i<20;i++){const a=X+i*.13;if(t<a)continue;const e=(t-a)%2.4,j=i%5,r=(26+rnd(i)*34)*back(cl(e*2.2))*(1-cl((e-2.1)/.3));bolla(Y[j][0]+sin(e*4+i)*26+(rnd(i)-.5)*60,Y[j][1]-70-e*115,r,{op:.7})}
 if(!so)label('ZUCCHERI',290,560,L(2,0).a+.4,null,null,RED);else label('ANIDRIDE CARBONICA',430,535,X+.35,null,null,'#3f8aa0',58);
 mascotte(850,1680,.66,{lx:-.7,ly:-.7,lh:[-190,-270+sin(t*8)*18],lp:'point',jump:abs(sin(pr(X,.4)*PI))*50});
},
function(){const X=L(3,1).b-1.9,k=io(pr(EV.cresce-.75,.5));rays(540,900,'#c9764a','#d5865a',18,t*.1);shade(540,900,450,1250,.5);
 at(-1150*k,0,0,1,1,()=>{rr(110,540,860,680,40,PASTA,12);c.save();c.beginPath();c.roundRect(118,548,844,664,34);c.clip();
  const B=[[330,730,95],[620,690,80],[800,890,105],[530,960,125],[270,1040,85]].map(([x,y,r],i)=>[x+sin(t*3+i)*12,y+cos(t*2.6+i)*12,r*back(pr(L(3,0).a+.35+i*.22,.6))*(1+.05*sin(t*7+i))]);
  const nd=(x,y)=>{for(const[bx,by,r]of B){const d=hypot(x-bx,y-by),R=r*1.75;if(d<R&&d>0){const n=r+10+(R-r-10)*(d/R);x=bx+(x-bx)/d*n;y=by+(y-by)/d*n}}return[x,y]};
  const rete=q=>{for(let a=0;a<2;a++)for(let i=0;i<=9;i++)for(let j=0;j<=48;j++){const u=60+i*107,v=480+j*17,z=a?nd(j*22+30,500+i*85):nd(u,v);q[j?'lineTo':'moveTo'](z[0],z[1])}};
  P(rete,null,19);P(rete,null,9,'#e0762f');B.forEach(b=>b[2]>3&&bolla(b[0],b[1],b[2],{lx:sin(t*2+b[2]),op:.7}));c.restore();rr(110,540,860,680,40,null,12);
  if(k<.05)label('GLUTINE',300,1330,L(3,0).a+.4,390,1175,'#b2592c')});
 if(k>0)at(1150*(1-k),0,0,1,1,()=>{const g=back(pr(EV.cresce,1.25)),h=lerp(90,560,g),w=lerp(250,325,g),y=1200,j=sin(t*9)*6*(1-pr(EV.cresce+1.3,.3));P(k=>k.rect(-1300,1500,2700,500),'#8a4a30',10);
  P(q=>{q.moveTo(400-250,y+40);q.bezierCurveTo(400-w-60-j,y-h*.3,400-w*.8,y-h,400,y-h);q.bezierCurveTo(400+w*.8,y-h,400+w+60+j,y-h*.3,400+250,y+40);q.closePath()},PASTA,12);P(q=>{q.moveTo(400-w*.62,y-h*.45);q.quadraticCurveTo(400-w*.5,y-h*.8,400-w*.2,y-h*.88)},null,16,'#fbe6b0');
  P(q=>{q.moveTo(120,y);q.lineTo(680,y);q.bezierCurveTo(670,1420,560,1500,400,1500);q.bezierCurveTo(240,1500,130,1420,120,y);q.closePath()},TEAL,12);rr(100,y-22,600,48,22,'#66a7a1',11);P(q=>{q.moveTo(180,y+70);q.quadraticCurveTo(200,1400,290,1450)},null,14,'#9fd0c8');
  if(g>.25){eyes(400,y-h*.55,1.35,{ly:-.6,wide:1.1});mouth(400,y-h*.55+95,1.2,.8)}
  const uy=y-h;P(q=>{q.moveTo(810,y-10);q.lineTo(810,uy+30)},null,34);P(q=>{q.moveTo(810,y-10);q.lineTo(810,uy+30)},null,17,RED);poly([[760,uy+44],[810,uy-26],[860,uy+44]],RED,10)});
 mascotte(870,1690,.62,{lx:-.8,ly:-.8,lh:[-170,-320+sin(t*8)*14],lp:k>.5?'open':'point',jump:k>.5?abs(sin(beat*PI))*30:0,idea:k*.4});
},
function(){cucina();const X=EV.sale,st=[0,1,2].map(i=>back(pr(X+i*.42,.32))),h=.38+.12*pr(SC[4]+.3,1.5)+.27*(st[0]+st[1]+st[2]),b=[0,1,2].reduce((a,i)=>a+spring(X+i*.42,3,6),0)*.05,CX=420;
 at(CX,1500,0,1+b,1-b*.6,()=>{rr(-360,-1000,720,1000,40,'#a92f22',13);rr(-320,-960,640,130,24,'#7f2117',9);for(let i=0;i<4;i++)at(-225+i*150,-895,t*(i%2?.6:-.4),1,1,()=>{el(0,0,38,38,CREAM,9);P(k=>{k.moveTo(0,0);k.lineTo(0,-26)},null,9)});
  rr(-300,-790,600,680,34,'#3a2015',13);c.save();c.beginPath();c.roundRect(-292,-782,584,664,28);c.clip();const g=c.createRadialGradient(0,-180,30,0,-300,560);g.addColorStop(0,'#ffd978');g.addColorStop(.5,'#ea8a2e');g.addColorStop(1,'#a8361d');c.fillStyle=g;c.fillRect(-300,-790,600,680);
  for(let i=0;i<6;i++){const x=-240+i*96,f=1+.18*sin(t*13+i*2);P(k=>{k.moveTo(x-46,-108);k.bezierCurveTo(x-62,-170*f,x-10,-190*f,x+sin(t*9+i)*12,-250*f);k.bezierCurveTo(x+16,-190*f,x+62,-170*f,x+46,-108);k.closePath()},i%2?MUST:RED,8);eyes(x,-150,.36,{sd:i,ly:-1});mouth(x,-124,.3,.6)}
  P(k=>{k.moveTo(-300,-262);k.lineTo(300,-262)},null,22);P(k=>{k.moveTo(-300,-262);k.lineTo(300,-262)},null,8,STEEL);
  panettone(0,-268,1.0,0,{h,crudo:t<X,gonfia:st[2],op:t>X?1:.4,ly:-.7,wide:1+.15*pr(X,.2)});c.restore();P(k=>{k.moveTo(-250,-740);k.lineTo(-130,-740);k.moveTo(-250,-700);k.lineTo(-190,-700)},null,12,'#fbe3b0');rr(-180,-86,360,34,17,MUST,9)});
 if(t>X+1.1)scintille(CX,900,X+1.15,22);
 for(let i=0;i<3;i++){const u=(t*.9+i/3)%1;if(t>X){c.save();c.globalAlpha=sin(u*PI);at(845,960-u*260,0,1,1,()=>{poly([[-52,20],[0,-46],[52,20],[22,20],[22,60],[-22,60],[-22,20]],MUST,9)});c.restore()}}
 if(t<X)label('CALORE',870,900,L(4,0).a+.4,730,1240);
 mascotte(890,1690,.64,{lx:-.8,ly:-.6,lh:t>X?[-150,-330]:[-180,-220+sin(t*8)*14],rh:t>X?[150,-330]:undefined,lp:t>X?'open':'point',jump:t>X?abs(sin((t-X)/.42*PI))*70*(1-pr(X+1.3,.2)):0,talk:TL.talk[floor(t*30)]});
},
function(){cucina();const M=EV.molle,G=EV.gira,D=EV.duro,m=pr(M,.7),g=io(pr(G+.12,.55)),tp=back(pr(G-.25,.35)),du=t>D;cavalletti(385,650,1.3,io(pr(G-.3,.4)));
 const sag=max(0,(m*.8+spring(M+.4,2.5,3)*.15))*(1-io(pr(G+.1,.5))),sw=t>G+.6?spring(G+.62,1.4,1.3)*.22:0;
 panettone(385,lerp(1494,575,g)-sin(g*PI)*60,1.3,g*PI+sw,{sag,fumo:g<.1,spiedi:cl(tp),wide:t>M&&t<G+.7?1.25:1,op:t>M&&t<G?1:.4,m:t>M&&t<G+.7?'o':undefined,dorme:t>L(5,2).a+.3&&!du,brow:t>M&&t<G?-.8:0,dizzy:t>G+.1&&t<G+1.1});
 if(t>M&&t<G)label('MOLLE!',760,900,M+.35,600,1180);
 if(t>L(5,2).a){const k=back(pr(L(5,2).a,.35));at(885,735,0,k*.8,k*.8,()=>{el(0,0,150,150,'#a92f22',12);el(0,0,118,118,'#fffaf0',9);for(let i=0;i<12;i++){const a=i*TAU/12;P(q=>{q.moveTo(cos(a)*92,sin(a)*92);q.lineTo(cos(a)*108,sin(a)*108)},null,7)}const a=(min(t,D)-L(5,2).a)*9;P(q=>{q.moveTo(0,0);q.lineTo(cos(a)*84,sin(a)*84)},null,12);P(q=>{q.moveTo(0,0);q.lineTo(cos(a/12-1)*56,sin(a/12-1)*56)},null,16);el(0,0,13,13,RED,6)})}
 if(t>L(5,2).a+.3&&!du)for(let i=0;i<3;i++){const u=((t-G)*.7+i/3)%1;c.save();c.globalAlpha=sin(u*PI);txt('Z',610+u*50,1060-u*230,56+u*46,CREAM,{sh:5});c.restore()}
 if(du){scintille(385,900,D,26);const k=back(pr(D,.25));at(385,1330,-.06,k,k,()=>{star(0,0,13,205,140,RED,12,.1);txt('SODO!',0,4,120,CREAM,{sh:8})})}
 mascotte(870,1670,.68,{lx:-.8,ly:t>G?-.8:.1,lh:t>M&&t<G?[-150,-320]:du?[-160,-310]:[-190,-270+sin(t*8)*14],lp:du?'thumb':t>M&&t<G?'open':'point',la:du?PI:undefined,rh:t>M&&t<G?[150,-320]:undefined,wide:t>M&&t<G?1.2:1,jump:abs(sin(pr(M,.4)*PI))*60});
},
function(){salotto();const F=EV.fetta,B=L(6,1).a,k=back(pr(F,.45)),ri=t>B-.1;albero(880,1560,.62,i=>i==99?1:.4+.6*(sin(t*6+i*2)>-.2),{lx:-.7});
 rr(70,1440,620,50,18,WOOD,11);for(const x of[130,600])rr(x,1490,36,170,8,WOOD,10);el(380,1436,240,24,'#fffaf0',9);
 panettone(380,1430,.98,sin(beat*PI)*.03,{op:.6,ly:-1,lx:0});
 if(k>0)at(380,lerp(1150,770,k),-.08+sin(t*2.4)*.05,k,k,()=>{for(let i=0;i<2;i++)star(0,0,16,300-i*50,250-i*50,i?CREAM:MUST,i?0:11,t*.25);
  const T=q=>{q.moveTo(-120,190);q.lineTo(-142,-40);q.bezierCurveTo(-190,-90,-120,-200,0,-206);q.bezierCurveTo(120,-200,190,-90,142,-40);q.lineTo(120,190);q.closePath()};P(T,'#f6d57e',13);c.save();c.beginPath();T(c);c.clip();for(let i=0;i<26;i++){const x=(rnd(i+2)-.5)*270,y=-170+rnd(i+40)*340;el(x,y,9+rnd(i)*13,7+rnd(i+1)*9,'#e2b152',0,rnd(i)*3)}for(let i=0;i<12;i++)el((rnd(i+70)-.5)*240,-150+rnd(i+90)*320,12,9,i%3?'#4a2a1c':'#d9743a',5);P(T,null,40,CROSTA);c.restore();P(T,null,13);eyes(0,-40,1.15,{sd:6,ly:-.2});mouth(0,42,1.05,.8)});
 scintille(380,770,F+.05,26);if(ri){neve(44);scintille(700,800,B+.2,30)}
 mascotte(815,1670,.8,{kick:ri,lx:ri?0:-.8,ly:ri?0:-.7,lh:ri?undefined:[-170,-330+sin(t*8)*12],rh:ri?[180,-300+sin(beat*PI)*80]:undefined,idea:.3,jump:ri?abs(sin(pr(B-.1,.5)*PI))*90:0});
}];
