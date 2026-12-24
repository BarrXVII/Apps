// Personaggi rubber hose del canale. (x,y) = suolo tra i piedi, alti circa 690*s. Usa le primitive di reel.js.
const PELLE='#f0c08e',NOTTE1='#2a2f63',NOTTE2='#353c7c',LILLA='#b9aee0',VIOLA='#6d5aa8',VERDE='#4f9a56',ROSA='#e8829a',BLU='#2c6fa8',ACIDO='#a9cf3a',CIELO='#8fc7d6',GIALLO='#ffd75e';
const clip=(p,fn)=>{c.save();c.beginPath();p(c);c.clip();fn();c.restore()};
const alfa=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=min(1,a);fn();c.restore()};
const curva=(pts,lw,st,fill)=>P(k=>{k.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=4)k.quadraticCurveTo(pts[i],pts[i+1],pts[i+2],pts[i+3])},fill||null,lw,st);
function fiore(x,y,r,f,cu=GIALLO,rot=0){for(let i=0;i<5;i++){const a=rot+i*TAU/5;el(x+cos(a)*r*.62,y+sin(a)*r*.62,r*.46,r*.46,f,0)}el(x,y,r*.36,r*.36,cu,0)}
const tubo=(x0,y0,x1,y1,b,w,f)=>{const mx=(x0+x1)/2-(y1-y0)*b,my=(y0+y1)/2+(x1-x0)*b,g=k=>{k.moveTo(x0,y0);k.quadraticCurveTo(mx,my,x1,y1)};P(g,null,w+16);P(g,null,w,f);return atan2(y1-my,x1-mx)};
function scarpa(x,y,d,f,r=0,s=1){at(x,y,r,d*s,s,()=>{P(k=>{k.moveTo(-30,8);k.bezierCurveTo(-38,-52,18,-44,34,-28);k.bezierCurveTo(84,-38,110,2,94,16);k.lineTo(-26,16);k.closePath()},f,9);P(k=>{k.moveTo(-28,13);k.lineTo(94,13)},null,11);curva([50,-20,66,-24,78,-10],6,'rgba(255,250,235,.75)')})}
function spirale(r,g=1){P(k=>{for(let i=0;i<=46;i++){const a=i*.42+g*t*9,q=i/46*r;k[i?'lineTo':'moveTo'](cos(a)*q,sin(a)*q*1.35)}},null,6)}
// occhi grandi, a torta, con palpebre pesanti. m: norm, spirale, strizzati, chiusi
function occhi(y,o,K){const lid=o.lid??K.lid??.0,bl=blinkAt(K.sd||0);for(const d of[-1,1])at(d*47,y,0,1,1,()=>{
 if(o.oc=='chiusi'){el(0,0,48,60,K.palp||'#f7d3a4',9);curva([-28,4,0,34,28,4],11);return}
 if(o.oc=='strizzati'){el(0,0,48,56,K.palp||'#f7d3a4',9);P(k=>{k.moveTo(-d*-24,-24);k.lineTo(d*-20,2);k.lineTo(d*24,26)},null,13);return}
 const w=o.wide||1;c.scale(w,w);el(0,0,48,62,'#fffaf0',9);
 if(o.oc=='spirale'){spirale(40,d);return}
 clip(k=>k.ellipse(0,0,44,58,0,0,TAU),()=>{
  if(K.vene)P(k=>{for(const q of[-1,1])for(const j of[-.5,.1,.7]){k.moveTo(q*46,j*46);k.lineTo(q*34,j*40+6);k.lineTo(q*30,j*30);k.moveTo(q*34,j*40+6);k.lineTo(q*24,j*44+10)}},null,3,'#d8503f');
  const px=(o.lx||0)*20,py=(o.ly||0)*24+8;if(K.iride)el(px,py,27,33,K.iride,6);P(k=>{k.moveTo(px,py);k.ellipse(px,py,17,25,0,-.35,-1.15+TAU);k.closePath()},INK,0);
  const L=max(lid,1-bl);if(L>0){const ly=-64+L*122;P(k=>{k.moveTo(-60,-80);k.lineTo(60,-80);k.lineTo(60,ly+d*(o.ang||0)*-10);k.lineTo(-60,ly+d*(o.ang||0)*10);k.closePath()},K.palp||'#f7d3a4',9)}});
 el(0,0,48,62,null,9)});
 if(K.borse)for(const d of[-1,1])P(k=>{k.moveTo(d*47-38,y+58);k.quadraticCurveTo(d*47,y+92,d*47+38,y+58)},null,8,'#a06a8c')}
function bocca(x,y,m,tk=0){at(x,y,0,1,1,()=>{
 if(m=='o')return el(0,4,17,23,'#5a1512',8);
 if(m=='onda')return P(k=>{k.moveTo(-42,4);for(let i=0;i<6;i++)k.quadraticCurveTo(-35+i*14,(i%2?18:-12)+sin(t*20)*2,-28+i*14,4)},null,9);
 if(m=='denti'){rr(-46,-16,92,38,15,'#fffaf0',9);P(k=>{for(const q of[-23,0,23]){k.moveTo(q,-15);k.lineTo(q,21)}k.moveTo(-45,3);k.lineTo(45,3)},null,5);return}
 if(m=='piatta')return P(k=>{k.moveTo(-26,4);k.lineTo(26,4)},null,9);
 if(m=='giu')return curva([-32,16,0,-16,32,16],9);
 if(m=='ghigno'){curva([-44,2,6,40,46,-14],9);curva([36,-20,48,-22,54,-10],8);return}
 if(m=='parla'){if(tk<.1)return curva([-34,0,0,20,34,0],9);const h=14+tk*52;P(k=>{k.moveTo(-36,-8);k.quadraticCurveTo(0,4,36,-8);k.bezierCurveTo(34,h,-34,h,-36,-8);k.closePath()},'#5a1512',9);clip(k=>{k.moveTo(-32,-4);k.quadraticCurveTo(0,8,32,-4);k.bezierCurveTo(30,h-5,-30,h-5,-32,-4)},()=>el(0,h*.8,20,h*.34,RED,0));return}
 curva([-44,-4,0,40,44,-4],9);for(const d of[-1,1])curva([d*52,-14,d*46,-6,d*42,2],7)})}
function cono(r,f=t){at(34,-242,.22+r,1,1,()=>{P(k=>{k.moveTo(-50,8);k.quadraticCurveTo(0,30,50,8);k.lineTo(2,-128);k.closePath()},MUST,9);clip(k=>{k.moveTo(-50,8);k.quadraticCurveTo(0,30,50,8);k.lineTo(2,-128);k.closePath()},()=>{for(let i=-2;i<5;i++)poly([[-70,-20-i*44+30],[70,-60-i*44+30],[70,-82-i*44+30],[-70,-42-i*44+30]],RED,0)});P(k=>{k.moveTo(-50,8);k.quadraticCurveTo(0,30,50,8);k.lineTo(2,-128);k.closePath()},null,9);puff(2,-134,20,VERDE,7,f)})}
const PERS={
 gino:{sd:1,palp:'#f7d3a4',lid:.45,vene:1,borse:1,iride:'#5fae7c',manica:BLU,calz:'#2b3f7a',scarpe:RED,
  busto(){for(let i=0;i<20;i++)fiore(-110+rnd(i+3)*220,-20+rnd(i+31)*230,19+rnd(i)*8,[ROSA,MUST,'#e8744a','#fffaf0'][i%4],i%4==1?RED:GIALLO,i)},
  davanti(){for(let i=0;i<9;i++){const a=PI*(.06+i*.11),x=cos(a)*66,y=sin(a)*62;fiore(x,y+4,24,INK,INK,i);fiore(x,y+4,19,[ROSA,'#fffaf0',MUST][i%3],i%3==1?MUST:GIALLO,i)}},
  capelli(){P(k=>{k.moveTo(-134,-128);k.bezierCurveTo(-162,-300,162,-300,134,-128);k.lineTo(112,-196);for(let i=0;i<7;i++){const x=112-i*32;k.lineTo(x-14,-178-(i%2)*14);k.lineTo(x-32,-206)}k.closePath()},'#2a2140',9);curva([-86,-232,-50,-262,-4,-264],8,'#6a5a94')},cappello:cono},
 bimbo:{sd:4,palp:'#f7d3a4',lid:.42,borse:1,iride:'#5b8fd0',manica:'#e0a02c',calz:'#2b3f7a',scarpe:'#3d7a48',guanto:'#4a7fc0',
  busto(){c.fillStyle='#e0a02c';c.fillRect(-200,-40,400,300);P(k=>{k.moveTo(0,0);k.lineTo(0,220)},null,6);for(const q of[90,140])el(20,q,9,9,WOOD,5)},
  davanti(){rr(-82,-6,164,42,20,'#fffaf0',9);clip(k=>k.roundRect(-82,-6,164,42,20),()=>{for(let i=0;i<5;i++)poly([[-70+i*36,-8],[-52+i*36,-8],[-58+i*36,38],[-76+i*36,38]],'#4a7fc0',0)});at(38,30,sin(t*4)*.12,1,1,()=>{rr(-22,0,44,116,8,'#fffaf0',9);for(let i=0;i<3;i++)c.fillStyle='#4a7fc0',c.fillRect(-18,14+i*34,36,15);P(k=>{for(const q of[-14,0,14]){k.moveTo(q,118);k.lineTo(q,132)}},null,6)})},
  capelli(){for(const d of[-1,1])P(k=>k.ellipse(d*122,-150,20,42,0,0,TAU),'#7a4524',8)},
  cappello(){P(k=>{k.moveTo(-138,-176);k.bezierCurveTo(-140,-320,140,-320,138,-176);k.closePath()},RED,10);rr(-150,-206,300,48,24,'#fffaf0',10);P(k=>{for(let i=-5;i<6;i++){k.moveTo(i*26,-198);k.lineTo(i*26,-168)}},null,4,'#cdbfa8');puff(0,-300,32,'#fffaf0',9,t)}},
 mamma:{sd:2,palp:'#f7d3a4',lid:.3,borse:1,iride:'#7a4524',manica:'#8a5a34',calz:PELLE,scarpe:ROSA,rossetto:1,
  busto(){c.fillStyle='#8a5a34';c.fillRect(-200,-40,400,300);poly([[-46,-20],[46,-20],[0,110]],ROSA,8);poly([[-54,-20],[-90,60],[-6,130],[0,110]],'#6f4526',8);poly([[54,-20],[90,60],[6,130],[0,110]],'#6f4526',8);for(const q of[156,200])el(20,q,11,11,INK,0)},
  capelli(){P(k=>{k.moveTo(-134,-110);k.bezierCurveTo(-170,-310,170,-310,134,-110);k.bezierCurveTo(100,-210,-100,-210,-134,-110);k.closePath()},'#5e3520',9)},
  cappello(){for(const[x,y,r]of[[-118,-196,-.9],[-66,-250,-.4],[0,-270,0],[66,-250,.4],[118,-196,.9]])at(x,y,r,1,1,()=>{rr(-32,-22,64,44,18,ROSA,9);P(k=>{for(const q of[-14,2,18]){k.moveTo(q,-20);k.lineTo(q-6,20)}},null,5,'#b04f6a')})}},
 sindaco:{sd:3,palp:'#f0c08e',lid:.1,iride:'#5b8fd0',manica:'#2f3350',calz:'#2f3350',scarpe:'#3a2a24',
  busto(){c.fillStyle='#2f3350';c.fillRect(-200,-40,400,300);poly([[-44,-20],[44,-20],[0,100]],'#fffaf0',8);poly([[-12,-4],[12,-4],[16,76],[0,96],[-16,76]],RED,7);for(let i=0;i<3;i++)poly([[-130+i*24,-30],[-106+i*24,-30],[100+i*24,190],[76+i*24,190]],[VERDE,'#fffaf0',RED][i],5)},
  capelli(){for(const d of[-1,1])puff(d*126,-140,34,'#d8d2c8',9,d)},
  cappello(){curva([-40,-236,0,-262,44,-232],8,'#d8d2c8');P(k=>{k.moveTo(0,-74);k.bezierCurveTo(-30,-100,-60,-60,-84,-84);k.bezierCurveTo(-74,-40,-26,-44,0,-58);k.bezierCurveTo(26,-44,74,-40,84,-84);k.bezierCurveTo(60,-60,30,-100,0,-74);k.closePath()},'#d8d2c8',7)}}};
function volto(K,o={}){const pe=o.verde?`rgb(${lerp(240,170,o.verde)},${lerp(192,205,o.verde)},${lerp(142,90,o.verde)})`:PELLE,K2=o.verde?{...K,palp:pe}:K;
 for(const d of[-1,1]){el(d*130,-120,24,30,pe,9);curva([d*126,-132,d*142,-122,d*128,-108],5)}
 P(k=>{k.moveTo(0,4);k.bezierCurveTo(-96,6,-150,-44,-132,-124);k.bezierCurveTo(-130,-290,130,-290,132,-124);k.bezierCurveTo(150,-44,96,6,0,4);k.closePath()},pe,10);
 alfa(.55,()=>{for(const d of[-1,1])el(d*92,-62,28,17,o.verde?'#7fae3a':'#e8735c',0)});
 K.capelli();occhi(-140,o,K2);
 const br=o.brow||0;if(K.capelli!=PERS.gino.capelli||br)for(const d of[-1,1])P(k=>{k.moveTo(d*14,-212+br*22);k.quadraticCurveTo(d*46,-232+br*4,d*88,-214-br*12)},null,13,K==PERS.sindaco?'#b9b2a6':'#4a2c1c');
 K.cappello((o.cap||0)+sin(beat*PI)*.06);
 if(o.occhiali){for(const d of[-1,1])el(d*50,-138,58,66,'rgba(200,230,240,.18)',11);P(k=>{k.moveTo(-8,-146);k.lineTo(8,-146)},null,10)}
 el(0,-84,21,16,o.verde?'#a8b04a':'#e0703f',8);el(-6,-89,6,4,'#ffd9b0',0);bocca(0,-38,o.b||'riso',o.talk||0)}
function persona(chi,x,y,s,o={}){const K=PERS[chi],b=beat%1,fl=o.piatto,bop=fl?0:(o.bop??1)*abs(sin(b*PI))*12,sq=fl?1:1+.035*cos(b*TAU)*(o.bop??1),sw=fl?0:sin(beat*PI)*.04;
 at(x,y,o.r||0,s,s,()=>{const hy=-132-bop-(o.jump||0),f1=o.lf||[-54,-10],f2=o.rf||[54,-10];
 if(!o.nogambe){tubo(-32,hy,f1[0],f1[1]-26,o.lfb??.12,34,K.calz);tubo(32,hy,f2[0],f2[1]-26,o.rfb??-.12,34,K.calz);scarpa(f1[0],f1[1],-1,K.scarpe,o.lfr||0);scarpa(f2[0],f2[1],1,K.scarpe,o.rfr||0)}
 at(0,hy,sw+(o.lean||0),1/Math.sqrt(sq),sq,()=>{
  const lh=o.lh||[-150,-20+sin(beat*PI)*10],rh=o.rh||[150,-20-sin(beat*PI)*10],arm=(d,h,bend,pose,ang)=>{const a=tubo(d*66,-142,h[0],h[1],bend,34,K.manica),q=ang??a,g='#fffaf0';glove(h[0],h[1],q,pose||'open',.95,d)};
  if(o.dietro)arm(-1,lh,o.lb??.25,o.lp,o.la),arm(1,rh,o.rb??-.25,o.rp,o.ra);
  const B=k=>{k.moveTo(-58,-184);k.bezierCurveTo(-100,-140,-124,-40,-96,0);k.quadraticCurveTo(0,44,96,0);k.bezierCurveTo(124,-40,100,-140,58,-184);k.closePath()};
  P(B,K.manica,10);clip(B,()=>at(0,-176,0,1,1,K.busto));P(B,null,10);
  if(!o.dietro)arm(-1,lh,o.lb??.25,o.lp,o.la),arm(1,rh,o.rb??-.25,o.rp,o.ra);
  at(0,-180,-sw*.7+(o.testa||0)+(fl?0:sin(t*2.4)*.03),1,1,()=>volto(K,o));if(K.davanti)at(0,-184,0,1,1,K.davanti)})})}
// scritta sonora che scoppia
function onoma(s,x,y,a,col=GIALLO,sz=110,r=-.08,dur=.8){const u=t-a;if(u<0||u>dur)return;const k=back(cl(u/.22)),al=1-cl((u-dur+.2)/.2);alfa(al,()=>at(x,y,r+sin(t*22)*.015,k,k,()=>{c.font=sz+'px LG';const w=c.measureText(s).width,m=min(1,900/w);c.scale(m,m);txt(s,0,0,sz,col,{sh:9})}))}
const flash=(a,d=.18,col='255,250,230')=>{const u=t-a;if(u>=0&&u<d){c.fillStyle=`rgba(${col},${.85*(1-u/d)})`;c.fillRect(-60,-60,W+120,H+120)}};
function coriandoli(n,sd=0,v=60){for(let i=0;i<n;i++){const x=rnd(i+sd)*W,y=(rnd(i+sd+40)*H+t*v*(1+rnd(i)))%H;at(x,y,t*3*rnd(i)+i,1,abs(cos(t*4+i))*.8+.2,()=>rr(-9,-6,18,12,3,[RED,MUST,VERDE,ROSA,CIELO][i%5],0))}}
