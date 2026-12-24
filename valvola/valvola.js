// Valvola: il robot-radio degli anni '30, protagonista fisso dei reel sull'intelligenza artificiale.
// Va caricato dopo reel.js. (x,y)=suolo tra i piedi, alto circa 690*s.
// Opzioni: lh/rh mani, lp/rp posa ('open','point','fist','thumb'), la/ra angolo, kick, jump, r, lean,
// lx/ly sguardo, brow (>0 arrabbiato, <0 stupito), wide, talk, idea 0..1, dizzy, sh (occhi strizzati), schermo colore
const VBODY='#3fc9a4',VBODY2='#2a9d8a',VHEAD='#8d6bff',VHEAD2='#6a49d8',VSCREEN='#fff6c9';
function vbraccio(d,h,ang,bend,cuff=INK){const sx=d*92,sy=-150,a=hose(sx,sy,h[0],h[1],bend,24);return ang??a}
function valvola(x,y,s,o={}){const b=beat%1,bop=abs(sin(b*PI))*13,sq=1+.045*cos(b*TAU),sw=sin(beat*PI)*.04,talk=o.talk??TL.talk[floor(t*TL.fps)]??0,ju=o.jump||0,idea=o.idea||0;
 at(x,y,o.r||0,s,s,()=>{const by=-116-bop-ju,k1=o.kick&&floor(beat)%2,k2=o.kick&&!k1;
 const fl=[-60-(k1?74:0),-10-(k1?60*sin(b*PI):0)-ju*.75],fr=[60+(k2?74:0),-10-(k2?60*sin(b*PI):0)-ju*.75];
 hose(-38,by-6,fl[0],fl[1]-26,.22,24);hose(38,by-6,fr[0],fr[1]-26,-.22,24);shoe(fl[0],fl[1],-1,k1?.4:0);shoe(fr[0],fr[1],1,k2?-.4:0);
 at(0,by,sw+(o.lean||0),1/Math.sqrt(sq),sq,()=>{
  const lh=o.lh||[-186,-90+sin(beat*PI)*26],rh=o.rh||[186,-90-sin(beat*PI)*26];
  // chiave della carica sulla schiena
  at(112,-104,0,1,1,()=>{P(k=>{k.moveTo(-20,0);k.lineTo(26,0)},null,20);const w=cos(t*3.2);P(k=>{k.ellipse(40,-24*w,18,22*abs(w)+4,0,0,TAU);k.moveTo(58,24*w);k.ellipse(40,24*w,18,22*abs(w)+4,0,0,TAU)},LEMON,8)});
  const la=vbraccio(-1,lh,o.la,o.lb??.26),ra=vbraccio(1,rh,o.ra,o.rb??-.26);
  // corpo: barattolo di latta
  P(k=>{k.moveTo(-92,-188);k.bezierCurveTo(-112,-130,-112,-60,-84,-6);k.quadraticCurveTo(0,24,84,-6);k.bezierCurveTo(112,-60,112,-130,92,-188);k.quadraticCurveTo(0,-214,-92,-188);k.closePath()},VBODY,10);
  P(k=>{k.moveTo(-98,-46);k.quadraticCurveTo(0,-18,98,-46)},null,7,VBODY2);
  P(k=>{k.moveTo(-84,-160);k.quadraticCurveTo(-98,-110,-88,-62)},null,9,'#b6f7e2');
  for(const d of[-1,1])for(const q of[-30,8])el(d*(q==8?62:78),q-14,6,6,CREAM,4);
  // manometro sul petto
  el(0,-108,46,46,WHITE,9);P(k=>{for(let i=0;i<7;i++){const a=PI*.85+i*PI*1.3/6;k.moveTo(cos(a)*36,-108+sin(a)*36);k.lineTo(cos(a)*29,-108+sin(a)*29)}},null,4);
  {const a=PI*.85+PI*1.3*cl(.12+talk*.55+idea*.4+sin(t*9)*.03);P(k=>{k.moveTo(0,-108);k.lineTo(cos(a)*30,-108+sin(a)*30)},null,7,PINK);el(0,-108,6,6,INK,0)}
  glove(lh[0],lh[1],la,o.lp||'open',.95,-1);glove(rh[0],rh[1],ra,o.rp||'open',.95,1);
  // papillon
  P(k=>{k.moveTo(0,-192);k.lineTo(-44,-214);k.quadraticCurveTo(-52,-192,-44,-168);k.closePath();k.moveTo(0,-192);k.lineTo(44,-214);k.quadraticCurveTo(52,-192,44,-168);k.closePath()},PINK,7);el(0,-192,11,12,PINK,6);
  // testa: radio a cupola
  at(0,-206,-sw*.8+sin(t*2.6)*.025,1,1,()=>{
   // valvola in cima, si accende quando parla
   const v=.3+.4*talk+.7*idea,g=c.createRadialGradient(0,-312,8,0,-312,170+idea*110);g.addColorStop(0,`rgba(255,228,92,${min(.95,v)})`);g.addColorStop(1,'rgba(255,228,92,0)');c.fillStyle=g;c.fillRect(-300,-600,600,560);
   P(k=>{k.moveTo(-34,-252);k.lineTo(-34,-318);k.bezierCurveTo(-34,-362,-12,-352,0,-382);k.bezierCurveTo(12,-352,34,-362,34,-318);k.lineTo(34,-252);k.closePath()},v>.45?'#fff3a0':'#d9e6ff',8);
   P(k=>{k.moveTo(-14,-262);k.lineTo(-14,-306);k.lineTo(0,-326);k.lineTo(14,-306);k.lineTo(14,-262)},null,5,v>.45?'#ff8a3c':DSTEEL);P(k=>{k.moveTo(-22,-300);k.lineTo(-22,-326)},null,5,WHITE);
   rr(-46,-262,92,26,9,DSTEEL,8);
   // orecchie-manopola con antenne a molla
   for(const d of[-1,1]){const wx=d*(196+sin(t*5+d)*8),wy=-262+cos(t*5+d)*5;coil(d*150,-150,wx,wy+10,4,9,5,STEEL);el(wx,wy,17,17,PINK,7);rr(d*146-20,-160,40,66,12,LEMON,8);P(k=>{for(const q of[-146,-128,-110]){k.moveTo(d*146-9,q);k.lineTo(d*146+9,q)}},null,4)}
   P(k=>{k.moveTo(-138,-14);k.lineTo(-138,-130);k.bezierCurveTo(-138,-280,138,-280,138,-130);k.lineTo(138,-14);k.quadraticCurveTo(0,8,-138,-14);k.closePath()},VHEAD,11);
   P(k=>{k.moveTo(-116,-130);k.bezierCurveTo(-112,-200,-70,-232,-30,-236)},null,9,'#c5b0ff');
   // schermo-faccia
   P(k=>k.roundRect(-112,-196,224,170,[84,84,34,34]),o.schermo||VSCREEN,9);
   if(o.dorme)P(k=>{for(const d of[-1,1]){k.moveTo(d*36-24,-126);k.quadraticCurveTo(d*36,-104,d*36+24,-126)}},null,9);
   else eyes(0,-124,1.06,{lx:o.lx,ly:o.ly,sd:5,wide:o.wide,dizzy:o.dizzy,sh:o.sh});
   const br=o.brow??-.35;if(!o.dizzy)for(const d of[-1,1])P(k=>{k.moveTo(d*14,-178+br*16);k.quadraticCurveTo(d*38,-196+br*4,d*66,-180-br*10)},null,10);
   mouth(0,-58,.74,o.bocca?0:talk*.8,o.bocca||'smile');
   for(const d of[-1,1])el(d*86,-76,13,9,'#ff9db8',0);
   // griglia dell'altoparlante
   P(k=>{for(const q of[-54,-27,0,27,54]){k.moveTo(q,-17);k.lineTo(q,-5)}},null,6,INK);
  })
 })})}
// ---- comparse e oggetti comuni
function scintille(x,y,a,n=30,cols=[LEMON,PINK,MINT,WHITE]){const e=t-a;if(e<0||e>1.6)return;for(let i=0;i<n;i++){const q=rnd(i+3)*TAU,v=380+rnd(i+9)*560,r=(26+rnd(i)*22)*(1-e/1.6);star(x+cos(q)*v*e,y+sin(q)*v*e+620*e*e,4,r,r*.4,cols[i%cols.length],5,t*4+i)}}
function pavimento(y=1500,a=NIGHT,b='#3a2e86'){P(k=>k.rect(-40,y,W+80,H),a,10);P(k=>{for(let i=-9;i<10;i++){k.moveTo(540+i*80,y);k.lineTo(540+i*210,H+40)}for(const q of[60,150,280])k.moveTo(-40,y+q),k.lineTo(W+40,y+q)},null,5,b)}
function timbro(s,x,y,a,col=PINK,sz=130,r=-.08){const k=back(pr(a,.25));if(k>0)at(x,y,r+sin(t*4)*.015,k,k,()=>txt(s,0,0,sz,col,{sh:10}))}
// cellulare con gambe (schermo: funzione che disegna dentro 252x440)
function telefono(x,y,s,r,schermo,o={}){at(x,y,r,s,s,()=>{if(o.gambe){const f=t*18*(o.passo??1);for(const d of[-1,1]){hose(d*50,250,d*60+sin(f+d)*20,330,d*.2,18);shoe(d*60+sin(f+d)*20,342,d,0,.8)}}rr(-150,-270,300,540,44,o.col||PINK,13);c.save();c.beginPath();c.roundRect(-126,-226,252,440,18);c.clip();c.fillStyle='#bfe9ff';c.fillRect(-130,-230,260,450);schermo&&schermo();c.restore();rr(-126,-226,252,440,18,null,8);rr(-34,-256,68,14,7,INK,0);P(k=>{k.moveTo(-134,-190);k.lineTo(-134,120)},null,6,WHITE)})}
// robottino moderno: il "nipote"
function nipote(x,y,s,o={}){const b=abs(sin(beat*PI+(o.sd||0)))*12,ta=o.talk||0;at(x,y,o.r||0,s,s,()=>{const lh=o.lh||[-128,-110+sin(beat*PI)*18],rh=o.rh||[128,-110-sin(beat*PI)*18];
 for(const d of[-1,1]){hose(d*26,-70-b,d*42,-24,d*.2,18);shoe(d*42,-12,d,0,.72)}
 at(0,-b,0,1,1,()=>{const la=hose(-50,-126,lh[0],lh[1],.25,18),ra=hose(50,-126,rh[0],rh[1],-.25,18);rr(-56,-160,112,100,40,o.col||SKY,9);el(0,-108,17,17,LEMON,6);
 glove(lh[0],lh[1],o.la??la,o.lp||'open',.74,-1);glove(rh[0],rh[1],o.ra??ra,o.rp||'open',.74);
 at(0,-160,sin(t*3+(o.sd||0))*.04,1,1,()=>{P(k=>{k.moveTo(0,-170);k.quadraticCurveTo(10+sin(t*6)*8,-206,0+sin(t*6)*14,-226)},null,9);star(sin(t*6)*14,-232,5,24,11,LEMON,6,t);rr(-118,-172,236,170,74,WHITE,10);rr(-92,-146,184,118,50,NIGHT,7);
  const e=o.wide||1,bl=cl(blinkAt(o.sd||1),.08);for(const d of[-1,1]){if(o.dizzy)P(k=>{for(let i=0;i<26;i++){const a=i*.5+t*9,r=i*.8;k[i?'lineTo':'moveTo'](d*40+cos(a)*r,-100+sin(a)*r)}},null,6,MINT);else el(d*40+(o.lx||0)*9,-100+(o.ly||0)*9,15*e,25*e*bl,MINT,0)}
  if(o.bocca=='sad')P(k=>{k.moveTo(-18,-46);k.quadraticCurveTo(0,-62,18,-46)},null,7,MINT);else if(ta>.12)el(0,-54,16,5+ta*12,MINT,0);else P(k=>{k.moveTo(-20,-60);k.quadraticCurveTo(0,-42,20,-60)},null,7,MINT)})})})}
