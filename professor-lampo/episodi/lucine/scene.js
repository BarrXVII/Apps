// Perche' una lucina rotta puo' spegnere tutto l'albero
CAPPELLO='natale';FINE=FINE_NATALE;
const fondo=(a,b)=>{rays(540,900,a,b,20,t*.08);shade(540,900,480,1250,.5)};
const vai=(a,r)=>r*(t-a);
S=[
function(){const p=pr(EV.pop,.01),bk=pr(EV.buio,.8);salotto();const m=spring(EV.pop,4,4);
 const B=albero(400,1590,.97,i=>i==99?1-pr(EV.buio+.7,.15):i==6&&p?0:1-pr(EV.buio+i*.05,.12),{rotta:p?6:-1,lx:t>EV.pop?.3:.6,ly:t>EV.pop?.3:0,wide:1+.2*p,m:p?'o':undefined,op:p?1:.5});
 buio(.62*bk);esplode(B[6][0],B[6][1],EV.pop,200);
 if(t>EV.buio+.8)for(let i=0;i<3;i++)at(230+i*170,760-abs(sin(t*2+i))*30,sin(t*2+i)*.2,1,1,()=>{const k=back(pr(EV.buio+.8+i*.12,.3));at(0,0,0,k,k,()=>txt('?',0,0,150,MUST,{sh:7}))});
 mascotte(850,1650,.74,{lx:-.8,ly:-.5,jump:abs(sin(pr(EV.pop,.45)*PI))*110,wide:1+.25*p*(1-pr(EV.pop+.8,.3)),lh:p?[-150,-330]:[-180,-290+sin(t*8)*16],rh:p?[150,-330]:undefined,lp:p?'open':'point',idea:bk*.6});
},
function(){const on=t>EV.on;fondo(on?'#d9943f':'#3d6c78',on?'#e6ac56':'#477a86');const y0=720,y1=1130,p=[[540,y1],[190,y1],[190,y0],[890,y0],[890,y1]],R=strada(p),k=pr(EV.on-.18,.18),fl=pr(EV.on,.12);
 filo(p);
 // interruttore
 c.save();P(k=>{k.moveTo(890,860);k.lineTo(890,1010)},null,30,on?'#e0a14b':'#427380');c.restore();P(z=>{z.moveTo(890,860);z.lineTo(890-sin(1-k)*0-lerp(110,0,k),lerp(900,1010,1)-lerp(40,0,k))},null,26);P(z=>{z.moveTo(890,860);z.lineTo(890-lerp(110,0,k),1010-lerp(40,0,k))},null,13,COPPER);for(const y of[860,1010])el(890,y,19,19,MUST,8);
 const N=11,sp=on?vai(EV.on,.2)+.02:0;for(let i=0;i<N;i++){const u=(i+.5)/N+sp,q=R.pos(u);if(!on&&q[0]>870&&q[1]>820&&q[1]<1040)continue;const a=back(pr(SC[1]+.15+i*.07,.3));elettrone(q[0],q[1]-(on?0:abs(sin(t*7+i))*10),1.05*a,on?1.6:.8,i,{lx:1,wide:on?1.15:1})}
 presa(540,y1+6,1.05);lucina(540,y0+4,1.85,0,RED,fl,{ly:on?0:.5,op:1});
 if(on)scintille(540,y0-120,EV.on,22);if(on&&t<EV.on+.35)star(540,y0-110,14,330*eo(pr(EV.on,.35)),210*eo(pr(EV.on,.35)),null,14,0,CREAM);
 if(t>L(1,1).a&&!on){const a=t*2.4,k2=back(pr(L(1,1).a+.1,.4));at(540,925,0,k2,k2,()=>{for(const g of[0,PI])P(z=>z.arc(0,0,104,a+g,a+g+2.3),null,30),P(z=>z.arc(0,0,104,a+g,a+g+2.3),null,15,MUST);for(const g of[0,PI]){const e=a+g+2.45;at(cos(e)*104,sin(e)*104,e+PI/2,1,1,()=>poly([[-22,-34],[34,0],[-22,34]],MUST,8))}})}
 if(t<L(1,1).a)label('ELETTRONI',520,900,L(1,0).a+.3,235,860,'#3f8aa0');if(t>L(1,1).a&&!on)label('APERTO',800,1215,L(1,1).a+.35,872,1040);if(on)label('CHIUSO',700,930,EV.on+.15,860,930,VERDE);
 mascotte(on?430:430,1660,.66,{lx:.5,ly:-.8,rh:[180,-320+sin(t*8)*18],rp:'point',lh:on?[-170,-300]:undefined,idea:fl,jump:abs(sin(pr(EV.on,.45)*PI))*70});
},
function(){const X=EV.rotta,rot=t>X;fondo('#35606b','#3e6c78');const p=[[215,1140],[110,1140],[110,700],[970,700],[970,1040],[320,1040],[320,1140]],R=strada(p);filo(p);
 const BL=[[270,700],[520,700],[770,700],[810,1040],[560,1040]],tt=rot?X:t,off=i=>rot?1-pr(X+.12+i*.07,.1):1;
 if(rot){P(k=>{k.moveTo(488,700);k.lineTo(552,700)},null,30,'#35606b')}
 for(let i=0;i<15;i++){const q=R.pos(i/15+(tt-SC[2])*.13);if(rot&&abs(q[0]-520)<50&&q[1]<720)continue;elettrone(q[0]+(rot?sin(t*40+i)*3*(1-pr(X+.5,.5)):0),q[1],.95,rot?0:1.5,i,{lx:rot?0:.8,wide:rot?1.3:1,m:rot?'o':undefined})}
 presa(222,1146,.85);BL.forEach((b,i)=>{const h=t>L(2,1).a&&!rot?abs(sin(cl((t-L(2,1).a-.1-i*.2)/.35)*PI))*36:0;lucina(b[0],b[1]-h,1.3,0,COL[i%5],off(i),{rotta:rot&&i==1,op:.7,lx:rot?(i<1?1:-1):0})});
 label('IN SERIE',520,1180,L(2,0).a+.5,560,1068,'#b27a1e');
 buio(.6*pr(X+.35,.5));esplode(520,650,X,175);
 mascotte(830,1665,.66,{lx:-.6,ly:-.8,lh:rot?[-150,-330]:[-180,-300+sin(t*8)*16],lp:rot?'open':'point',rh:rot?[150,-330]:undefined,jump:abs(sin(pr(X,.45)*PI))*100,wide:rot?1.2:1,idea:pr(X+.35,.4)*.7});
},
function(){const X=EV.rotta2,rot=t>X;fondo('#b9543a','#c56347');const y0=620,y1=1080,xs=[300,520,740,950],a0=L(3,0).a+.6,A=i=>back(pr(a0+i*.22,.35));
 filo([[120,850],[120,y0],[950,y0]],0);filo([[120,850],[120,y1],[950,y1]],0);
 xs.forEach((x,i)=>{const k=A(i);if(k>0)filo([[x,y0],[x,lerp(y0,y1,min(1,k))]],0)});if(rot)P(k=>{k.moveTo(520,800);k.lineTo(520,880)},null,30,'#bf5c41');
 xs.forEach((x,i)=>{if(pr(a0+i*.22,.35)<1||(rot&&i==1))return;const R=strada([[120,850],[120,y0],[x,y0],[x,y1],[120,y1]]),n=3+i;for(let j=0;j<n;j++){const q=R.pos(j/n+t*430/R.len+i*.07);elettrone(q[0],q[1],.85,1.6,i*4+j,{lx:.8})}});
 presa(120,856,.9);xs.forEach((x,i)=>{const k=A(i);if(k>0)lucina(x,905-(rot&&i!=1?abs(sin(beat*PI+i))*16:0),1.35*k,0,COL[(i+1)%5],1,{rotta:rot&&i==1,op:.9})});
 label('IN PARALLELO',330,1195,L(3,0).b-.6,null,null,VERDE);esplode(520,810,X,190);if(rot)scintille(740,800,L(3,1).b-.55,26);
 const w=t>L(3,1).b-.6;mascotte(770,1665,.66,{lx:-.5,ly:-.7,lh:w?[-160,-320]:[-190,-250+sin(t*8)*18],lp:w?'thumb':'point',la:w?PI:undefined,kick:w,idea:abs(sin(pr(L(3,0).a+.1,.6)*PI))});
},
function(){const X=EV.timbro,B=L(4,1).a,a=back(pr(SC[4]+.05,.4)),b=back(pr(L(4,0).b-.45,.4));rays(540,900,'#d9a24a','#e6b965',18,t*.12);shade(540,950,450,1250,.5);P(k=>k.rect(-40,1560,W+80,440),'#a8683c',10);
 for(const x of[250,830]){P(k=>{k.moveTo(x-125,1190);k.lineTo(x+125,1190);k.lineTo(x+145,1560);k.lineTo(x-145,1560);k.closePath()},'#8e2519',10);rr(x-155,1160,310,42,14,MUST,10)}
 // onde di calore
 if(t>B)for(let i=0;i<5;i++){const u=(t*.6+i/5)%1;c.save();c.globalAlpha=sin(u*PI)*pr(B,.3);P(k=>{const x=85+i*60;for(let j=0;j<=14;j++){const y=870-u*150-j*12;k[j?'lineTo':'moveTo'](x+sin(j*.7+t*6)*13,y)}},null,20);P(k=>{const x=85+i*60;for(let j=0;j<=14;j++){const y=870-u*150-j*12;k[j?'lineTo':'moveTo'](x+sin(j*.7+t*6)*13,y)}},null,10,RED);c.restore()}
 at(205,1130,0,a,a*(1-(t>B?.05*sin(t*9):0)),()=>{lucina(0,0,2.6,0,'#f0b23c',1,{face:0});P(k=>{k.moveTo(-26,0);k.lineTo(-30,-190);for(let i=0;i<=16;i++)k.lineTo(-30+i*3.75,-200+(i%2?-16:10));k.lineTo(26,0)},null,7,t>B?RED:INK);eyes(0,-120,1.05,{lx:.6,sd:1,wide:t>B?1.15:1,brow:t>B?-.6:0});mouth(0,-56,.85,.3,t>B?'grit':undefined);if(t>B)for(let i=0;i<4;i++){const u=(t*1.1+i/4)%1,d=i%2?1:-1;c.save();c.globalAlpha=1-u;P(k=>{const x=d*(120+u*70),y=-190+u*150;k.moveTo(x,y-18);k.quadraticCurveTo(x+16,y+10,x,y+12);k.quadraticCurveTo(x-16,y+10,x,y-18)},'#79c4d6',5);c.restore()}});
 // LED
 if(b>0)at(866,1130-(t>B?abs(sin(beat*PI))*16:0),sin(beat*PI)*.05,b,b,()=>{const g=c.createRadialGradient(0,-190,30,0,-190,330);g.addColorStop(0,'rgba(200,255,190,.85)');g.addColorStop(1,'rgba(200,255,190,0)');c.fillStyle=g;c.fillRect(-250,-520,500,560);for(const d of[-1,1])P(k=>{k.moveTo(d*34,-70);k.lineTo(d*34,d>0?32:18)},null,20),P(k=>{k.moveTo(d*34,-70);k.lineTo(d*34,d>0?32:18)},null,9,STEEL);
  P(k=>{k.moveTo(-92,-80);k.lineTo(-92,-210);k.bezierCurveTo(-92,-340,92,-340,92,-210);k.lineTo(92,-80);k.closePath()},'#7cc46a',11);rr(-112,-98,224,36,10,'#5aa04c',10);P(k=>{k.moveTo(-62,-130);k.lineTo(-62,-220);k.quadraticCurveTo(-58,-262,-34,-282)},null,13,'#d6f5c4');
  for(const d of[-1,1])P(k=>k.roundRect(d*44-37,-224,74,50,[8,8,24,24]),INK,7);P(k=>{k.moveTo(-86,-212);k.lineTo(86,-212)},null,11);P(k=>{for(const d of[-1,1]){k.moveTo(d*44-20,-196);k.lineTo(d*44-6,-212)}},null,6,'#fffaf0');mouth(0,-140,.95,.5)});
 label('VECCHIA',250,1330,SC[4]+.35,null,null,'#b27a1e');label('LED',830,1330,L(4,0).b-.3,null,null,VERDE);
 // monete consumate
 const cc=L(4,2).a+.1;for(let i=0;i<10;i++){const k=back(pr(cc+i*.09,.2));if(k>0)el(376,1146-i*27,31*k,14*k,COPPER,7)}{const k=back(pr(cc+.9,.25));if(k>0)el(704,1146,31*k,14*k,COPPER,7)}
 if(t>X){const k=lerp(3,1,eo(pr(X,.16))),sh=spring(X,8,7)*14;at(790+sh,630,-.12,k,k,()=>{star(0,0,16,175,130,RED,12,.1);txt('-90%',0,4,112,CREAM,{sh:8})})}
 mascotte(545,1690,.62,{lx:t>L(4,0).b-.4?(t>B&&t<L(4,2).a?-.9:.9):-.6,ly:-.7,lh:t>B&&t<L(4,2).a?[-190,-240]:[-160,-90],lp:t>B&&t<L(4,2).a?'point':'open',rh:t>L(4,2).a||t<B?[180,-300+sin(t*8)*14]:[160,-90],rp:t>L(4,2).a||t<B?'point':'open',jump:abs(sin(pr(X,.4)*PI))*60});
},
function(){const of=t>EV.off,ri=t>EV.riacc,d=of&&!ri?pr(EV.off+.05,.25):ri?1-pr(EV.riacc,.2):0;salotto();
 albero(400,1590,.97,i=>ri?(i==99?1:.35+.65*(sin(t*7+i*2.1)>-.3)):of?1-pr(EV.off+.02*(i%12),.08):1,{dorme:of&&!ri,op:ri?1:.4,wide:ri?1.15:1});
 buio(.62*d);if(of&&!ri)for(let i=0;i<3;i++){const u=((t-EV.off)*.7+i/3)%1;c.save();c.globalAlpha=sin(u*PI);txt('Z',560+u*110+i*14,900-u*260,70+u*50,CREAM,{sh:5});c.restore()}
 if(ri){neve(46);scintille(400,850,EV.riacc,36);scintille(800,900,EV.riacc+.7,28)}
 mascotte(ri?800:850,1650,ri?.86:.74,{kick:ri,lx:ri?0:-.8,ly:ri?0:-.3,lh:ri?undefined:[-190,-170+(of?40:0)],lp:ri?'open':'fist',rh:ri?[190,-300+sin(beat*PI)*70]:undefined,idea:ri?.4:d*.5,jump:ri?abs(sin(pr(EV.riacc,.5)*PI))*110:0});
 if(!ri){P(k=>{k.moveTo(470,1560);k.quadraticCurveTo(590,1640,700,of?1575:1535)},null,16)}
}];
