// Professor Lampo: la mascotte fissa dei reel "come funziona".
// Va caricato dopo reel.js (usa P, el, rr, hose, glove, shoe, eyes, at). (x,y)=suolo tra i piedi, alto circa 650*s.
// Opzioni: lh/rh mani, lp/rp posa ('open','point','fist','thumb'), la/ra angolo, kick, jump, lx/ly sguardo, brow, wide, talk, idea 0..1
let CAPPELLO='bombetta'; // 'natale' = Babbo Natale, 'notte' = berretto da notte
const COAT='#34506b',GLASS='#ffeeb0';
// Braccio: curva unica spalla -> polso, tangente alla mano; la manica e' cucita alla giacca.
function braccio(d,h,ang,bend){const sx=d*60,sy=-156,mx=(sx+h[0])/2-(h[1]-sy)*bend,my=(sy+h[1])/2+(h[0]-sx)*bend,a=ang??atan2(h[1]-my,h[0]-mx),
 ex=h[0]-cos(a)*16,ey=h[1]-sin(a)*16,D=hypot(ex-sx,ey-sy),c1=[sx+d*D*.36,sy+D*(h[1]>-140?.3:.2)],c2=[ex-cos(a)*D*.4,ey-sin(a)*D*.4];
 const pt=u=>{const v=1-u;return[v*v*v*sx+3*v*v*u*c1[0]+3*v*u*u*c2[0]+u*u*u*ex,v*v*v*sy+3*v*v*u*c1[1]+3*v*u*u*c2[1]+u*u*u*ey]};
 const tr=(u0,u1,ox=0)=>k=>{for(let i=0;i<=24;i++){const p=pt(u0+(u1-u0)*i/24);k[i?'lineTo':'moveTo'](p[0]+ox,p[1]+ox)}},U=min(.5,84/D);
 const p=pt(U),q=pt(U+.02),n=atan2(q[1]-p[1],q[0]-p[0]);
 return{a,dietro(){P(tr(0,max(.05,U-21/D)),null,58)},davanti(posa,flip){P(tr(U*.8,1),null,23);P(tr(U,1,-3),null,3.2,'#8d7d6c');P(tr(0,max(.05,U-21/D)),null,41,COAT);
  at(p[0],p[1],n,1,1,()=>rr(-9,-31,19,62,9,'#fffaf0',7));glove(h[0],h[1],a,posa,.95,flip)}}}
function mascotte(x,y,s,o={}){const b=beat%1,bop=abs(sin(b*PI))*(o.brow>0?5:14),sq=1+.04*cos(b*TAU),sw=sin(beat*PI)*.045,talk=o.talk??TL.talk[floor(t*TL.fps)]??0,ju=o.jump||0;
 at(x,y,o.r||0,s,s,()=>{const by=-120-bop-ju,k1=o.kick&&floor(beat)%2,k2=o.kick&&!k1;
 const fl=[-58-(k1?74:0),-10-(k1?60*sin(b*PI):0)-ju*.75],fr=[58+(k2?74:0),-10-(k2?60*sin(b*PI):0)-ju*.75];
 hose(-30,by-8,fl[0],fl[1]-26,.22);hose(30,by-8,fr[0],fr[1]-26,-.22);shoe(fl[0],fl[1],-1,k1?.4:0);shoe(fr[0],fr[1],1,k2?-.4:0);
 at(0,by,sw+(o.lean||0),1/Math.sqrt(sq),sq,()=>{
  {const lum=.35+.45*talk+.6*(o.idea||0),g=c.createRadialGradient(0,-346,60,0,-346,270);g.addColorStop(0,`rgba(255,236,150,${min(.9,lum)})`);g.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=g;c.fillRect(-280,-626,560,560);}
  const lh=o.lh||[-180,-100+sin(beat*PI)*26],rh=o.rh||[180,-100-sin(beat*PI)*26];
  const bl=braccio(-1,lh,o.la,o.lb??.3),bd=braccio(1,rh,o.ra,o.rb??-.3);
  // code della giacca
  for(const d of[-1,1])P(k=>{k.moveTo(d*30,-60);k.lineTo(d*92,-40);k.quadraticCurveTo(d*(104+sin(t*5+d)*7),30,d*(78+sin(t*5+d)*10),66);k.quadraticCurveTo(d*40,30,d*20,0);k.closePath()},COAT,8);
  bl.dietro();bd.dietro();
  // pantaloni e busto
  P(k=>{k.moveTo(-70,-40);k.quadraticCurveTo(-68,16,-24,14);k.lineTo(24,14);k.quadraticCurveTo(68,16,70,-40);k.closePath()},'#6b4a36',8);
  P(k=>{k.moveTo(-56,-196);k.bezierCurveTo(-92,-150,-108,-60,-84,-26);k.quadraticCurveTo(0,4,84,-26);k.bezierCurveTo(108,-60,92,-150,56,-196);k.closePath()},COAT);
  P(k=>{k.moveTo(-34,-196);k.quadraticCurveTo(-52,-90,-34,-22);k.quadraticCurveTo(0,-8,34,-22);k.quadraticCurveTo(52,-90,34,-196);k.closePath()},RED,7);
  P(k=>{k.moveTo(-28,-198);k.lineTo(0,-128);k.lineTo(28,-198);k.closePath()},'#fffaf0',7);
  for(const q of[-100,-68,-38])el(0,q,7,7,MUST,5);
  P(k=>{k.moveTo(14,-66);k.quadraticCurveTo(40,-34,66,-72)},null,6,MUST);
  bl.davanti(o.lp||'open',-1);bd.davanti(o.rp||'open',1);
  // testa: lampadina
  at(0,-196,-sw*.8+sin(t*2.6)*.025,1,1,()=>{
   
   rr(-46,-40,92,46,8,'#a9a79c',8);P(k=>{for(const q of[-26,-10]){k.moveTo(-46,q+5);k.lineTo(46,q-3)}},null,6);
   P(k=>{k.moveTo(-50,-36);k.bezierCurveTo(-58,-78,-124,-96,-124,-170);k.bezierCurveTo(-124,-318,124,-318,124,-170);k.bezierCurveTo(124,-96,58,-78,50,-36);k.closePath()},GLASS,10);
   P(k=>k.ellipse(-4,-172,102,96,0,PI*1.03,PI*1.28),null,13,'#fffdf0');
   P(k=>{k.moveTo(92,-120);k.quadraticCurveTo(82,-94,60,-78)},null,9,'#e2b75c');
   if(o.dorme)P(k=>{for(const d of[-1,1]){k.moveTo(d*30-22,-184);k.quadraticCurveTo(d*30,-162,d*30+22,-184)}},null,9);else eyes(0,-184,1,{lx:o.lx,ly:o.ly,sd:5,wide:o.wide});if(o.occhiaie)P(k=>{for(const d of[-1,1])for(const q of[0,10]){k.moveTo(d*30-20,-134+q);k.quadraticCurveTo(d*30,-122+q,d*30+20,-134+q)}},null,5,'#a8764c');
   const br=o.brow||0;for(const d of[-1,1])P(k=>{k.moveTo(d*14,-236+br*20);k.quadraticCurveTo(d*36,-256+br*6,d*62,-238-br*8)},null,13,'#5a3a28');
   // bocca e baffi
   if(talk>.12){const h=10+talk*30;P(k=>{k.moveTo(-26,-92);k.quadraticCurveTo(0,-84,26,-92);k.bezierCurveTo(24,-92+h,-24,-92+h,-26,-92);k.closePath()},'#5a1512',7)}else P(k=>{k.moveTo(-22,-86);k.quadraticCurveTo(0,-70,22,-86)},null,7);
   const m=talk*5;P(k=>{k.moveTo(0,-122);k.bezierCurveTo(-26,-132,-52,-94-m,-86,-122-m);k.bezierCurveTo(-82,-82-m,-30,-78,0,-102);k.bezierCurveTo(30,-78,82,-82-m,86,-122-m);k.bezierCurveTo(52,-94-m,26,-132,0,-122);k.closePath()},'#5a3a28',6);
   el(0,-134,17,14,'#e0703f',7);el(-5,-138,4,3,'#ffd9b0',0);
   // bombetta
   at(12,-268-abs(sin(b*PI))*5-(o.idea||0)*46,.1+sw,1,1,()=>{if(CAPPELLO!='bombetta'){const NO=CAPPELLO=='notte';const f=sin(t*3.4)*9;P(k=>{k.moveTo(-78,4);k.bezierCurveTo(-70,-90,-10,-128,58,-112);k.bezierCurveTo(112,-98,128+f,-52,122+f,-14);k.bezierCurveTo(104,-52,92,-54,78,4);k.closePath()},NO?'#4a78a8':RED,9);P(k=>{k.moveTo(-44,-40);k.quadraticCurveTo(-24,-84,20,-94)},null,9,NO?'#8fb6d8':'#e8735c');puff(122+f,2,25,'#fffaf0',8,1);P(k=>k.roundRect(-94,-16,188,40,20),'#fffaf0',9);P(k=>{for(const q of[-60,-20,24,64]){k.moveTo(q,-2);k.lineTo(q+12,8)}},null,4,'#cdbfa8')}else{P(k=>{k.moveTo(-66,2);k.bezierCurveTo(-70,-94,70,-94,66,2);k.closePath()},'#3a2a24',9);P(k=>{k.moveTo(-66,-6);k.quadraticCurveTo(0,10,66,-6);k.lineTo(67,-26);k.quadraticCurveTo(0,-10,-67,-26);k.closePath()},RED,6);P(k=>{k.moveTo(-98,-4);k.quadraticCurveTo(0,30,98,-4)},null,24);P(k=>{k.moveTo(-94,-6);k.quadraticCurveTo(0,26,94,-6)},null,8,'#5d463b');P(k=>{k.moveTo(-40,-42);k.quadraticCurveTo(-34,-62,-14,-66)},null,7,'#7a6053')}});
  });
  // papillon
  P(k=>{k.moveTo(0,-190);k.lineTo(-42,-212);k.quadraticCurveTo(-50,-190,-42,-168);k.closePath();k.moveTo(0,-190);k.lineTo(42,-212);k.quadraticCurveTo(50,-190,42,-168);k.closePath()},MUST,7);el(0,-190,11,12,MUST,6);
 })})}
