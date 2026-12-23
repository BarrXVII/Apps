// Professor Lampo: la mascotte fissa dei reel "come funziona".
// Va caricato dopo reel.js (usa P, el, rr, hose, glove, shoe, eyes, at). (x,y)=suolo tra i piedi, alto circa 650*s.
// Opzioni: lh/rh mani, lp/rp posa ('open','point','fist','thumb'), la/ra angolo, kick, jump, lx/ly sguardo, brow, wide, talk, idea 0..1
const COAT='#34506b',GLASS='#ffeeb0';
function mascotte(x,y,s,o={}){const b=beat%1,bop=abs(sin(b*PI))*(o.brow>0?5:14),sq=1+.04*cos(b*TAU),sw=sin(beat*PI)*.045,talk=o.talk??TL.talk[floor(t*TL.fps)]??0,ju=o.jump||0;
 at(x,y,o.r||0,s,s,()=>{const by=-120-bop-ju,k1=o.kick&&floor(beat)%2,k2=o.kick&&!k1;
 const fl=[-58-(k1?74:0),-10-(k1?60*sin(b*PI):0)-ju*.75],fr=[58+(k2?74:0),-10-(k2?60*sin(b*PI):0)-ju*.75];
 hose(-30,by-8,fl[0],fl[1]-26,.22);hose(30,by-8,fr[0],fr[1]-26,-.22);shoe(fl[0],fl[1],-1,k1?.4:0);shoe(fr[0],fr[1],1,k2?-.4:0);
 at(0,by,sw+(o.lean||0),1/Math.sqrt(sq),sq,()=>{
  {const lum=.35+.45*talk+.6*(o.idea||0),g=c.createRadialGradient(0,-346,60,0,-346,270);g.addColorStop(0,`rgba(255,236,150,${min(.9,lum)})`);g.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=g;c.fillRect(-280,-626,560,560);}
  // code della giacca
  for(const d of[-1,1])P(k=>{k.moveTo(d*30,-60);k.lineTo(d*92,-40);k.quadraticCurveTo(d*(104+sin(t*5+d)*7),30,d*(78+sin(t*5+d)*10),66);k.quadraticCurveTo(d*40,30,d*20,0);k.closePath()},COAT,8);
  // pantaloni e busto
  P(k=>{k.moveTo(-70,-40);k.quadraticCurveTo(-68,16,-24,14);k.lineTo(24,14);k.quadraticCurveTo(68,16,70,-40);k.closePath()},'#6b4a36',8);
  P(k=>{k.moveTo(-56,-196);k.bezierCurveTo(-92,-150,-108,-60,-84,-26);k.quadraticCurveTo(0,4,84,-26);k.bezierCurveTo(108,-60,92,-150,56,-196);k.closePath()},COAT);
  P(k=>{k.moveTo(-34,-196);k.quadraticCurveTo(-52,-90,-34,-22);k.quadraticCurveTo(0,-8,34,-22);k.quadraticCurveTo(52,-90,34,-196);k.closePath()},RED,7);
  P(k=>{k.moveTo(-28,-198);k.lineTo(0,-128);k.lineTo(28,-198);k.closePath()},'#fffaf0',7);
  for(const q of[-100,-68,-38])el(0,q,7,7,MUST,5);
  P(k=>{k.moveTo(14,-66);k.quadraticCurveTo(40,-34,66,-72)},null,6,MUST);
  const lh=o.lh||[-180,-100+sin(beat*PI)*26],rh=o.rh||[180,-100-sin(beat*PI)*26];
  {const a=hose(-76,-160,lh[0],lh[1],o.lb??.3);glove(lh[0],lh[1],o.la??a,o.lp||'open',.95,-1)}{const a=hose(76,-160,rh[0],rh[1],o.rb??-.3);glove(rh[0],rh[1],o.ra??a,o.rp||'open',.95)}
  // testa: lampadina
  at(0,-196,-sw*.8+sin(t*2.6)*.025,1,1,()=>{
   
   rr(-46,-40,92,46,8,'#a9a79c',8);P(k=>{for(const q of[-26,-10]){k.moveTo(-46,q+5);k.lineTo(46,q-3)}},null,6);
   P(k=>{k.moveTo(-50,-36);k.bezierCurveTo(-58,-78,-124,-96,-124,-170);k.bezierCurveTo(-124,-318,124,-318,124,-170);k.bezierCurveTo(124,-96,58,-78,50,-36);k.closePath()},GLASS,10);
   P(k=>k.ellipse(-4,-172,102,96,0,PI*1.03,PI*1.28),null,13,'#fffdf0');
   P(k=>{k.moveTo(92,-120);k.quadraticCurveTo(82,-94,60,-78)},null,9,'#e2b75c');
   eyes(0,-184,1,{lx:o.lx,ly:o.ly,sd:5,wide:o.wide});
   const br=o.brow||0;for(const d of[-1,1])P(k=>{k.moveTo(d*14,-236+br*20);k.quadraticCurveTo(d*36,-256+br*6,d*62,-238-br*8)},null,13,'#5a3a28');
   // bocca e baffi
   if(talk>.12){const h=10+talk*30;P(k=>{k.moveTo(-26,-92);k.quadraticCurveTo(0,-84,26,-92);k.bezierCurveTo(24,-92+h,-24,-92+h,-26,-92);k.closePath()},'#5a1512',7)}else P(k=>{k.moveTo(-22,-86);k.quadraticCurveTo(0,-70,22,-86)},null,7);
   const m=talk*5;P(k=>{k.moveTo(0,-122);k.bezierCurveTo(-26,-132,-52,-94-m,-86,-122-m);k.bezierCurveTo(-82,-82-m,-30,-78,0,-102);k.bezierCurveTo(30,-78,82,-82-m,86,-122-m);k.bezierCurveTo(52,-94-m,26,-132,0,-122);k.closePath()},'#5a3a28',6);
   el(0,-134,17,14,'#e0703f',7);el(-5,-138,4,3,'#ffd9b0',0);
   // bombetta
   at(12,-268-abs(sin(b*PI))*5-(o.idea||0)*46,.1+sw,1,1,()=>{P(k=>{k.moveTo(-66,2);k.bezierCurveTo(-70,-94,70,-94,66,2);k.closePath()},'#3a2a24',9);P(k=>{k.moveTo(-66,-6);k.quadraticCurveTo(0,10,66,-6);k.lineTo(67,-26);k.quadraticCurveTo(0,-10,-67,-26);k.closePath()},RED,6);P(k=>{k.moveTo(-98,-4);k.quadraticCurveTo(0,30,98,-4)},null,24);P(k=>{k.moveTo(-94,-6);k.quadraticCurveTo(0,26,94,-6)},null,8,'#5d463b');P(k=>{k.moveTo(-40,-42);k.quadraticCurveTo(-34,-62,-14,-66)},null,7,'#7a6053')});
  });
  // papillon
  P(k=>{k.moveTo(0,-190);k.lineTo(-42,-212);k.quadraticCurveTo(-50,-190,-42,-168);k.closePath();k.moveTo(0,-190);k.lineTo(42,-212);k.quadraticCurveTo(50,-190,42,-168);k.closePath()},MUST,7);el(0,-190,11,12,MUST,6);
 })})}
