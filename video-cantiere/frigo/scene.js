import {rnd,cl,ease,molla,colpo,sagoma,poli,ret,ovale,tondo,foglio,lettere,gruppo as g,at,operaio,padrona,guarda,palpebre,bocca} from '../carta.js';
import * as T from 'three';
import {K,TL,w,fine,parla,batti,parete,pavimento,fumetto,testo,cartellino,porta,scena,INK,ROSSO} from '../base.js';
const rett=c=>(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
// facce per i mobili: occhi e bocca che cambiano umore
function faccia(k=1){const q=new T.Group(),oc=new T.Group(),L=[-.24,.24].map(x=>{const e=g(at(ovale(.13,.15,'#fffdf6',.03,x*9),0,0,0)),p=at(ovale(.06,.07,INK,.03,3),0,0,.05);e.add(p);e.userData.p=p;e.position.x=x;oc.add(e);return e});oc.userData.L=L;
 const arco=s=>{const h=new T.Shape();h.moveTo(-.17,0);h.quadraticCurveTo(0,s*.26,.17,0);h.quadraticCurveTo(0,s*.12,-.17,0);return sagoma(h,'#5b1c20',.03)};const su=at(arco(-1),0,-.26,0),giu=at(arco(1),0,-.34,0);const o=at(ovale(.08,.1,'#5b1c20',.03,8),0,-.3,0);q.add(oc,su,giu,o);q.scale.setScalar(k);
 q.userData={umore(n,px=0,py=0){su.visible=n==1;giu.visible=n==-1;o.visible=n==0;L.forEach(e=>{e.userData.p.position.x=px*.05;e.userData.p.position.y=py*.06})},occhi:oc};return q}
function frigo(){const q=new T.Group(),sp=new T.Group();q.add(at(tondo(2,3.9,.2,'#bcd9dc',.5),0,0,-.3),at(ret(1.78,3.66,'#eef5ee',.05,.01,2),0,0,.22));
 const dentro=g(at(ret(1.5,2.1,'#fdf3c9',.03,.01,3),0,-.65,.27));[-.1,-.85].forEach(y=>dentro.add(at(ret(1.5,.06,'#9cc3c6',.12,.01,y*9),0,y,.3)));dentro.add(at(ovale(.17,.17,ROSSO,.1,2),-.4,.1,.34),at(ret(.24,.5,'#3a8f5b',.1,.02,6),.1,.18,.34),at(poli([[-.3,-.16],[.32,-.16],[-.26,.2]],'#f5b81c',.06),.15,-.62,.31),at(ret(.5,.24,'#e8862e',.1,.02,8),-.35,-.66,.34));
 sp.add(at(tondo(1.96,2.42,.14,'#8fc4c9',.16),.98,0,0),at(tondo(.12,.9,.05,'#4f7f86',.1),.24,.35,.2));at(sp,-.98,-.65,.3);
 const su=g(at(tondo(1.96,1.3,.14,'#8fc4c9',.16),0,0,0),at(tondo(.12,.5,.05,'#4f7f86',.1),-.74,-.1,.2));at(su,0,1.25,.3);const f=faccia(1.35);at(f,.12,-.1,.55);const fs=at(faccia(1.35),.12,1.35,.52);
 q.add(dentro,sp,su,fs);q.userData={sp,f:fs};return q}
const divano=()=>{const q=g(at(tondo(2.5,1.15,.24,'#c8452f',.3),0,.35,-.2),at(tondo(2.2,.5,.16,'#dd5b40',.5),0,-.25,.02),at(tondo(.46,.95,.2,'#b53a27',.55),-1.2,-.05,0),at(tondo(.46,.95,.2,'#b53a27',.55),1.2,-.05,0)),f=at(faccia(1.05),0,.5,.16);[-.95,.95].forEach(x=>q.add(at(ret(.14,.3,'#5a3825',.2,.02,x),x,-.62,0)));q.add(f);q.userData.f=f;return q};
const letto=()=>{const q=g(at(tondo(2.3,1.7,.3,'#8a5a36',.16),0,.35,-.3),at(ret(2.15,.85,'#3f7fa6',.6,.03,3),0,-.35,0),at(ret(2.17,.24,'#fff3d6',.64,.03,4),0,.05,.02),at(tondo(1.5,.5,.18,'#fffaf0',.3),0,.34,0)),f=at(faccia(1),0,.98,-.08);q.add(f);q.userData.f=f;return q};
const scatola=(col,k)=>{const q=g(at(tondo(1.45,1.6,.12,col,.4),0,0,-.2),at(ret(1.35,.3,'#3b4350',.05,.01,k),0,.58,.24));[-.45,-.2].forEach(x=>q.add(at(ovale(.08,.08,'#f5b81c',.06,x),x,.58,.3)));return q};
const forno=()=>{const q=scatola('#6c7480',3),f=at(faccia(.85),0,-.05,.34);q.add(at(tondo(1.15,.9,.1,'#e8862e',.05),0,-.15,.24),f);q.userData.f=f;return q};
const lavatrice=()=>{const q=scatola('#e9ecea',5),f=at(faccia(.8),0,-.06,.38);q.add(at(ovale(.56,.56,'#8aa1ad',.07,4),0,-.15,.24),at(ovale(.45,.45,'#7fc4d8',.05,5),0,-.15,.32),f);q.userData.f=f;return q};
const casco=()=>{const q=new T.Group(),el=new T.Shape();el.moveTo(-.64,0);el.bezierCurveTo(-.64,.78,.64,.78,.64,0);q.add(at(sagoma(el,'#f5b81c',.2),0,0,0),at(tondo(1.5,.16,.07,'#e5a50f',.3),.04,.01,.06),at(tondo(.2,.62,.08,'#ffd04a',.05),0,.27,.2));return q};
// scena 0 e 5: la cucina
function cucina(){const q=new T.Group(),p=padrona(),f=frigo();q.add(parete('#e7b04a','#dca03a',false),pavimento('#6d4a73','#5f3f66'));
 for(let i=0;i<8;i++)for(let j=0;j<5;j++)q.add(at(ret(.86,.86,(i+j)%2?'#f6d98b':'#efc565',.04,.015,i*j+1),-3.1+i*.9,-1.9+j*.9,-1.07));
 at(f,.85,-.58,-.1);f.scale.setScalar(.98);q.add(f);at(p,-1.15,-1.2,.55);p.scale.setScalar(.98);q.add(p);
 const a=at(lettere('FRIGO',.84,['#fff8e7'],INK),-.3,3.35,-.35,.03),b=at(lettere('NUOVO?',.7,[ROSSO],'#fff8e7'),-.12,2.35,-.2,-.02);q.add(a,b);
 const st=g(at(ovale(1.5,1.5,'#fff8e7',.1,3),0,0,0),at(ovale(1.36,1.36,ROSSO,.06,4),0,0,.12),at(foglio(2.9,.9,c=>testo(c,'ASPETTA',0,.03,.42,'#fff8e7')),0,0,.24));q.add(st);
 const ar=foglio(2.5,1.25,c=>{c.fillStyle='#fffaf0';c.beginPath();c.moveTo(-1.2,-.55);c.lineTo(1.18,-.6);c.lineTo(1.2,.56);c.lineTo(-1.16,.6);c.fill();c.fillStyle='#2a817a';c.beginPath();c.moveTo(-1.02,.02);c.lineTo(-.42,-.3);c.lineTo(-.6,.34);c.lineTo(-.74,.12);c.fill();testo(c,'MANDALO',.34,.03,.235)});q.add(ar);
 q.userData.anima=(t,s)=>{const fin=s==5,a0=fin?-9:t-w(0,'aspetta'),z=p.userData,tp=t-TL.scenes[5],z0=fin?ease((t-(TL.end-.55))/.5):0,u=f.userData;
  const ap=fin?0:ease((t-.45)/.25)*(1-ease((a0+.02)/.09));u.sp.rotation.y=-ap*1.75;f.position.y=-.58+Math.abs(Math.sin(t*6))*.05;f.rotation.z=Math.sin(t*6)*.025+colpo(a0,6)*(a0>0)*.1*Math.sin(a0*40);u.f.userData.umore(a0>0?0:1,a0>0?0:-.8,a0>0?.4:0);u.f.userData.occhi.scale.y=(t*.45+.3)%1<.05?.15:1;
  const abb=1-molla(a0,7,11)*(a0>0);z.corpo.rotation.z=-.1*abb+Math.sin(t*6)*.04;z.corpo.position.y=Math.abs(Math.sin(t*6))*.07+.15*colpo(a0,6)*(a0>0);z.testa.rotation.z=-.08*abb+Math.sin(t*5)*.06;
  z.bs.rotation.z=.55+.75*abb+(1-abb)*1.9+Math.sin(t*7)*.05;z.bs.userData.go.rotation.z=.15+.5*(1-abb);z.bs.userData.m.rotation.z=-1.6;z.bd.rotation.z=-.35-(1-abb)*2;z.bd.userData.go.rotation.z=.6-(1-abb)*1.1;
  guarda(p,a0>0?0:.9,a0>0?.8:.3);z.sop.forEach((b,i)=>{b.position.y=.8+(a0>0?.13:.03);b.rotation.z=(i?-1:1)*.15});if(a0>0)bocca(p,3);else parla(p,t,1);batti(p,t,.4);
  [a,b].forEach((r,j)=>r.userData.l.forEach((l,i)=>{l.position.y=l.userData.y+Math.sin(t*6+i*1.2+j)*.025+colpo(a0-i*.015,7)*(a0>i*.015)*.25;l.rotation.z=l.userData.r+Math.sin(t*5+i)*.025}));
  st.visible=a0>0;const k=a0>0?.92+2.4*Math.exp(-a0*17):1;st.scale.setScalar(k*.84);at(st,-.05,-.1,1.5,-.12+colpo(a0,5)*.3);
  ar.visible=fin;at(ar,.2+3.2*(1-molla(tp-.05,7,11))*(tp<.9)-7*z0,-1.0+Math.sin(tp*6)*.06,1.45,-.04+Math.sin(tp*5)*.05);
  if(fin)K.pos(-.2*(1-z0),.05-.2*(1-z0),14.8+1.4*z0);else K.pos(.05*ease(t/1.5),-.1*ease(t/1.5),16.2-1.5*ease(t/1.8)+(a0>0?.3*molla(a0):0),colpo(a0,7)*(a0>0)*.22)};
 return q}
// scena 1: il calendario gira pagina e il cartello perde un pezzo
function calendario(){const q=new T.Group();q.add(parete('#5a2f5f','#67386c'));
 const pag=(a,b,c1)=>foglio(3.5,3.3,c=>{const r=rett(c);r(-1.72,-1.62,3.44,3.24,'#fffaf0');r(-1.72,-1.62,3.44,.85,c1);testo(c,a,0,-1.17,.46,'#fffaf0');testo(c,b,0,.42,1.5,INK)},260);
 const p2=pag('GENNAIO','1','#2a817a'),p1=pag('DICEMBRE','31',ROSSO),an=at(lettere('2027',.55,['#f5b81c'],INK),0,0,0);const cal=g(at(ret(3.8,3.7,'#c79a5c',.12,.03,4),0,.05,-.15),p2,p1);[-1.1,1.1].forEach(x=>cal.add(at(tondo(.16,.6,.07,'#d9dee2',.1),x,1.72,.1)));q.add(cal,an);
 const cart=g(at(ret(4.3,2.5,'#1f6f6b',.14,.03,6),0,0,-.1),at(lettere('BONUS',.6,['#fff8e7'],INK),0,.62,.1),at(lettere('MOBILI',.66,['#f5b81c'],INK),0,-.45,.1)),el=at(g(at(ret(3.9,.72,ROSSO,.1,.03,8),0,0,0),at(foglio(3.9,.7,c=>testo(c,'+ elettrodomestici',0,.03,.33,'#fff8e7')),0,0,.13)),0,0,0);q.add(cart,el);
 const occhi=at(ovale(2.35,.62,'#f5b81c',.03,5),0,0,0);occhi.visible=false;q.add(occhi);const ca0=casco(),mD=divano(),mF=frigo();mD.scale.setScalar(.48);mF.scale.setScalar(.36);q.add(ca0,mD,mF);
 q.userData.anima=t=>{const t0=TL.scenes[1],a=t-w(1,'gennaio')+.05,el0=t-w(1,'elettrodomestici')+.1,c=t-w(1,'solo'),m=t-w(1,'mobili',1),e=molla(t-t0+.05,6,10),k=molla(t-t0-.25,7,11);
  const v=cl(a/.55);p1.visible=v<1;p1.position.set(v*5,-v*v*4,.15+v*4);p1.rotation.set(-v*1.6,v*.9,-v*1.1);p2.position.z=.06;
  const zo=ease((a+.35)/.3)*(1-ease((a-.75)/.3));at(cal,-.1,3.1+(1-e)*4-1.1*zo,.2+zo*1.4,Math.sin(t*4)*.03+colpo(a,5)*(a>0)*.1*Math.sin(a*30));cal.scale.setScalar(.5+.34*zo);
  an.visible=a>.2&&a<1.05;at(an,.75,.75,2.2,-.12);an.scale.setScalar(Math.max(.01,molla(a-.2,8,13)*(1-ease((a-.85)/.2))));
  at(cart,-.05,.72+(1-k)*-7,0,Math.sin(t*3.5)*.02+colpo(c,6)*(c>0)*.06*Math.sin(c*36));
  const d=c>0?c:0,ca=Math.max(0,d-.28),ke=molla(el0,7,12);el.visible=el0>0;at(el,-.05+ca*.8+(1-ke)*5,-.92-ca*ca*13,.35+ca*2,d>0?-.42*molla(Math.min(d,.5),7,14)-ca*2.2:Math.sin(t*3.5)*.02+colpo(el0,5)*(el0>0)*.08*Math.sin(el0*30));
  const h=t-w(1,'ristrutturava')-.1,hv=ease((a+.3)/.3);ca0.visible=h>-.05&&hv<1;ca0.scale.setScalar(.82);at(ca0,-.1,3.98+(h<.1?(1-cl((h+.05)/.15))*3:.25*Math.abs(Math.sin((h-.1)*10))*Math.exp(-(h-.1)*4))+hv*4,.75,-.12+.1*Math.sin(t*7));
  const salta=(m,d,x,y)=>{m.visible=d>0;const k=cl(d/.35);at(m,x*(1+(1-k)*1.6),y+Math.sin(k*3.14)*1.1+(k==1?Math.abs(Math.sin((d-.35)*9))*.16:0),.25,(1-k)*-x*.5+Math.sin(d*9)*.06)};
  salta(mD,t-w(1,'mobili')+.15,1.58,2.3);mD.userData.f.userData.umore(1,-.6,.3);salta(mF,el0,-1.6,2.62);const gF=Math.max(0,d-.2);mF.position.x-=gF*1.2;mF.position.y-=gF*gF*13-gF*3;mF.rotation.z+=gF*4;mF.position.z+=gF*3;mF.userData.f.userData.umore(c>0?0:1,.8,.2);
  cart.children[2].scale.setScalar(1+(m>0?.16*colpo(m,4)+.05*Math.sin(m*12)*Math.exp(-m):0));
  K.pos(0,-.1,16.9-1.3*ease((t-t0)/2.5)-.7*ease(c/1),colpo(el0-.05,8)*(el0>.05)*.1+colpo(a,8)*(a>0)*.08+colpo(ca,6)*(ca>0&&ca<.5)*.1)};
 return q}
// scena 2: il buttafuori del bonus
function locale(){const q=new T.Group(),o=operaio();q.add(parete('#26355c','#2e3f6b'),pavimento('#8c3b4a','#7d3342'));
 q.add(at(ret(2.4,4.1,'#0f1526',.06,.02,3),1.05,-.45,-1.04),at(ret(.2,4.3,'#f5b81c',.16,.02,4),-.2,-.4,-1),at(ret(.2,4.3,'#f5b81c',.16,.02,5),2.3,-.4,-1),at(ret(2.75,.22,'#f5b81c',.16,.02,6),1.05,1.72,-1));
 const ins=g(at(ret(4.2,1.15,'#14100f',.14,.03,7),0,0,-.1),at(foglio(4.1,1.05,c=>testo(c,'BONUS MOBILI',0,.03,.4,'#ffd04a')),0,0,.1));at(ins,0,2.95,-.5,.02);q.add(ins);const lamp=[];for(let i=0;i<12;i++){const l=at(ovale(.08,.08,'#ffe9a8',.08,i),-1.95+i*.355,i%2?3.47:3.5,-.35);const l2=at(ovale(.08,.08,'#ffe9a8',.08,i),-1.95+i*.355,2.4,-.35);lamp.push(l,l2);q.add(l,l2)}
 at(o,-1.45,-1,-.1);q.add(o);const oc=g(at(tondo(.44,.26,.08,INK,.06),-.24,0,0),at(tondo(.44,.26,.08,INK,.06),.24,0,0),at(ret(.9,.07,INK,.06,.01,3),0,.08,0));o.userData.testa.add(at(oc,0,.61,.3));
 const D=divano(),L=letto(),F=frigo(),O=forno(),V=lavatrice();D.scale.setScalar(.95);L.scale.setScalar(.9);F.scale.setScalar(.62);q.add(D,L,F,O,V);
 const sp=()=>g(at(ovale(.5,.5,'#2f8f5b',.1,3),0,0,0),at(poli([[-.3,.02],[-.18,.14],[-.06,.0],[.22,.3],[.33,.19],[-.06,-.22]],'#fff8e7',.05),0,0,.12)),s1=sp(),s2=sp();q.add(s1,s2);
 const X=at(lettere('FUORI!',.78,[ROSSO],'#fff8e7'),0,0,0);q.add(X);const pp=g(at(ret(.06,2.2,INK,.03,.005,2),0,1.35,-.05),foglio(3.5,1.5,c=>{c.fillStyle=ROSSO;c.fillRect(-1.7,-.7,3.4,1.4);testo(c,'PREZZO',0,-.27,.42,'#fff8e7');testo(c,'PIENO',0,.3,.52,'#ffd04a')}));q.add(pp);
 q.userData.anima=t=>{const ps=t-w(2,'contavi'),pt=t-w(2,'tutto'),t0=TL.scenes[2],d1=t-w(2,'dentro'),l0=t-w(2,'letto')+.12,d2=t-w(2,'dentro',1),f0=[w(2,'frigo'),w(2,'forno'),w(2,'lavatrice')].map(x=>t-x+.1),u=t-w(2,'fuori'),z=o.userData;
  lamp.forEach((l,i)=>l.scale.setScalar((Math.floor(t*7)+i)%3?1:.55));ins.rotation.z=.02+Math.sin(t*3)*.01+colpo(u,6)*(u>0)*.05*Math.sin(u*40);
  const passa=(m,a,d,ok)=>{const e=ease(a/.3),v=ease((d-.12)/.38);m.visible=a>0&&v<1;const x=3.6*0+(-3.9)+(e*4.15)+v*.85;at(m,x,-1.3+Math.abs(Math.sin(a*13))*.18*(1-v*.5)-.1*v,1.5-2.3*v,Math.sin(a*13)*.05);m.userData.f.userData.umore(1,1,.2);const k=.95-.45*v;m.scale.setScalar(k);at(ok,x+.9,-.1,1.9-2*v,.1);ok.visible=d>0&&v<1;ok.scale.setScalar(Math.max(.01,molla(d,9,13)))};
  passa(D,t-t0+.12,d1,s1);passa(L,l0,d2,s2);
  [[F,-.9,-.85],[O,.35,-1.25],[V,1.5,-1.25]].forEach(([m,x,y],i)=>{const a=f0[i],e=molla(a,7,10);m.visible=a>0;const v=u>.04?u-.04:0,sx=[-1.1,.25,1.2][i];at(m,x+(1-e)*-4.2+sx*v*7,y+Math.abs(Math.sin(t*11+i))*.1*(v?0:1)+v*9.5-v*v*13,1.35-v*.5,Math.sin(t*9+i)*.05+v*[5,-6,7][i]);m.userData.f.userData.umore(v?0:f0[2]>.25?-1:1,v?0:-.6,v?0:.7)});
  z.bd.rotation.z=-.3-.15*Math.sin(t*4);z.bd.userData.go.rotation.z=1.3;const sì=(d1>0&&d1<.6)||(d2>0&&d2<.6);z.bs.rotation.z=u>0?1.75+.25*Math.sin(u*25)*Math.exp(-u*3):sì?1.35:.5+.1*Math.sin(t*5);z.bs.userData.go.rotation.z=u>0?.05:sì?.1:1.2;
  z.testa.rotation.z=.06*Math.sin(t*5)+(u>0?-.1:0);z.corpo.rotation.z=u>0?-.1*molla(u,8,12):.03*Math.sin(t*4);z.corpo.position.y=.05*Math.abs(Math.sin(t*6));bocca(o,u>0&&ps<0?2:sì?1:0);z.sop.forEach((b,i)=>{b.position.y=.87;b.rotation.z=(i?1:-1)*-.3});
  X.visible=u>0&&ps<.15;pp.visible=pt>-.12;at(pp,.3,.55+(1-molla(pt+.12,6,10))*5,1.6,Math.sin(Math.max(0,pt)*8)*.2*Math.exp(-Math.max(0,pt)*1.6)+.03);at(X,0,.95,2.4,-.06+Math.sin(t*9)*.02);X.scale.setScalar(u>0?.95+1.9*Math.exp(-u*16):1);
  K.pos(0,-.35,15.9-1.1*ease((t-t0)/2.5)+(u>0?.6*molla(u):0)-1.3*ease((ps)/1.6),colpo(u,7)*(u>0)*.24+colpo(pt,8)*(pt>0)*.12)};
 return q}
// scena 3: la spesa tagliata a meta', poi in dieci fette
function meta(){const q=new T.Group();q.add(parete('#2f6b4f','#387a5a',false));for(let i=0;i<30;i++)q.add(at(ovale(.11,.11,'#3f8763',.02,i),-3.2+(i%6)*1.28+(Math.floor(i/6)%2)*.6,-3.4+Math.floor(i/6)*1.75,-1.07));
 const S=(x0,x1)=>{const W=4.1,H=2.3;return foglio(W,H,c=>{c.beginPath();c.rect(x0*W-W/2,-H/2,(x1-x0)*W,H);c.clip();const r=rett(c);r(-2.02,-1.12,4.04,2.24,'#fffaf0');r(-2.02,-1.12,4.04,.55,x0<.5?'#c8452f':'#c8452f');testo(c,'SPESA PER I MOBILI',0,-.83,.25,'#fffaf0');testo(c,'5.000 €',0,.12,.82,INK);testo(c,'massimo che conta',0,.8,.27,'#7b6d62','Mano')},260)};
 const sx=S(0,.5),dx=S(.5,1),fo=new T.Group(),lama=r=>g(at(poli([[-.1,0],[.1,0],[.05,2.3],[-.12,2.1]],'#cfd6db',.06),0,0,0),at(ovale(.36,.46,ROSSO,.1,r),.0,-.6,0),at(ovale(.2,.28,'#2f6b4f',.03,r+1),0,-.6,.12),at(ret(.2,.5,ROSSO,.1,.02,r),0,-.15,0)),A=lama(2),B=lama(5);fo.add(A,at(B,0,0,.1));q.add(sx,dx,fo);
 const fe=[...Array(10)].map((_,i)=>{const m=g(at(ret(.74,1.02,i%2?'#f5b81c':'#ffd04a',.06,.03,i+2),0,0,0),at(foglio(.74,1,c=>{testo(c,'250 €',0,-.1,.165,INK);testo(c,(i+1)+'° anno',0,.24,.17,INK,'Mano')},420),0,0,.1));q.add(m);return m});
 const num=g(at(ovale(1.15,1.15,'#fff8e7',.1,3),0,0,0),at(ovale(1.02,1.02,'#d4362a',.06,4),0,0,.12),at(foglio(1.6,1.6,c=>testo(c,'1',0,.06,1.25,'#fff8e7')),0,0,.24)),pd=[...Array(3)].map((_,i)=>at(lettere('?',1.1,[['#f5b81c','#fff3d6','#e8862e'][i]],INK),0,0,0));q.add(num,...pd);const tit=at(lettere('METÀ',.8,['#f5b81c'],INK),0,0,0),cas=casco();cas.scale.setScalar(1.75);
 const solo=foglio(4.2,1.5,c=>{rett(c)(-2.05,-.7,4.1,1.4,ROSSO);testo(c,'STAI',0,-.3,.36,'#fff8e7');testo(c,'RISTRUTTURANDO?',0,.26,.29,'#fff8e7')},260);q.add(tit,solo,cas);
 q.userData.anima=t=>{const t0=TL.scenes[3],n=t-w(3,'uno')+.08,s=t-w(3,'ristrutturando')+.05,us=t-w(3,'usa')+.05,m=t-w(3,'metà'),c=t-w(3,'cinquemila'),dd=t-w(3,'dieci'),e=molla(us-.05,6,10),ap=molla(m,6,9)*(m>0),vi=ease(us/.25);
  pd.forEach((p,i)=>{const d=t-t0-i*.16,k=molla(d,7,12)*(1-ease((n+.05)/.15));p.visible=k>.02;at(p,-1.35+i*1.3,1.6+Math.sin(t*6+i)*.15+(i==1?.5:0),.6,Math.sin(t*5+i*2)*.15);p.scale.setScalar(Math.max(.01,k))});
  num.visible=n>0&&vi<1;const su=ease((s+.25)/.25);at(num,-.05-1.35*su,1.4+1.95*su+vi*5,.9,-.08+Math.sin(t*5)*.03);num.scale.setScalar(Math.max(.01,(.9+1.6*Math.exp(-Math.max(0,n)*16))*(1-.45*su)));
  solo.visible=s>-.3&&vi<1;const k=molla(s+.3,7,11),h=s-.12;at(solo,0,.55+(1-k)*-6-vi*7,1.1,-.03+colpo(h-.1,6)*(h>.1)*.1*Math.sin(h*40));cas.visible=h>-.02&&vi<1;at(cas,.25,1.68-vi*7+(h<.12?(1-cl(h/.12))*4.5:.22*Math.abs(Math.sin((h-.12)*11))*Math.exp(-(h-.12)*5)),1.5,-.1+colpo(h-.12,4)*(h>.12)*.25*Math.sin(h*22));
  sx.visible=us>0;at(sx,-ap*.3-ease((c-.02)/.3)*5,1.55+(1-e)*5-ap*.05,.1,ap*.09);const fz=ease((c-.05)/.3);dx.visible=us>0&&c<.3;at(dx,ap*.3,1.55+(1-e)*5-fz*.4,.12,-ap*.07);dx.scale.setScalar(1-fz*.8);
  const av=cl((m+.55)/.5);fo.visible=m>-.55&&m<.35;at(fo,0,-2.9+av*2.7-(m>.12?(m-.12)*18:0),.8,0);const ta=m<0?.35+.2*Math.sin(t*16):.35*Math.exp(-m*20);A.rotation.z=ta;B.rotation.z=-ta;
  tit.visible=m>0;at(tit,0,3.55,.6,-.04+Math.sin(t*7)*.03);tit.scale.setScalar(Math.max(.01,molla(m,8,12)));
  fe.forEach((f,i)=>{const d=c-.12-i*.055,k=molla(d,7,11),on=dd-i*.06;f.visible=d>0;const X0=-1.68+(i%5)*.84,Y0=i<5?1.75:.55;at(f,1+(X0-1)*k,1+(Y0-1)*k+Math.sin(t*6+i)*.03+(on>0?.3*colpo(on,7)*Math.sin(Math.min(1,on*9)*3.14):0),.7+.02*i,(rnd(i+3)-.5)*.12+(1-k)*2)});
  K.pos(0,.75,15.4-1.2*ease((t-t0)/2)+.5*vi-.6*ease(c/1.5),colpo(n,8)*(n>0)*.14+colpo(h-.12,8)*(h>.12&&vi<1)*.2+colpo(m,8)*(m>0)*.14)};
 return q}
// scena 4: il buono del frigo, sportello ancora chiuso
function sportello(){const q=new T.Group(),f=frigo();q.add(parete('#d98a8f','#cf7c82'),pavimento('#4d5f86','#43547a'));
 const ban=g(at(ret(3.3,3.1,'#f3e3c3',.16,.03,3),0,.3,-.2),at(ret(2.7,2.1,'#1c2030',.05,.02,4),0,.35,0),at(ret(3.6,.35,'#8a5a36',.5,.03,5),0,-1.0,0),at(ret(3.3,1.3,'#a86a3e',.3,.03,6),0,-1.75,-.1),at(ret(3.5,.75,'#2b6b66',.2,.03,7),0,2.05,-.1),at(foglio(3.4,.7,c=>testo(c,'BUONO FRIGO',0,.03,.36,'#fff8e7')),0,2.05,.14));at(ban,.72,-.1,-.75);q.add(ban);
 const ser=new T.Group();for(let i=0;i<7;i++)ser.add(at(ret(2.66,.32,i%2?'#aab4bb':'#bcc6cc',.08,.01,i),0,-i*.31,0));q.add(ser);
 const ch=g(at(ret(2.3,.95,'#fff8e7',.06,.03,9),0,0,0),at(foglio(2.3,.9,c=>{testo(c,'NON ANCORA',0,-.2,.24,ROSSO);testo(c,'APERTO',0,.17,.32,ROSSO)},300),0,0,.09),at(ret(.04,.7,INK,.02,.005,2),-.7,.75,-.02,-.5),at(ret(.04,.7,INK,.02,.005,3),.7,.75,-.02,.5));q.add(ch);
 const bu=foglio(2.5,1.25,c=>{c.fillStyle='#f5b81c';c.fillRect(-1.2,-.58,2.4,1.16);c.globalCompositeOperation='destination-out';[-1.2,1.2].forEach(x=>{c.beginPath();c.arc(x,0,.2,0,7);c.fill()});c.globalCompositeOperation='source-over';testo(c,'BUONO',0,-.13,.42,INK);testo(c,'a parte dal bonus mobili',0,.3,.18,INK,'Mano')},300);q.add(bu);
 const num=g(at(ovale(1.15,1.15,'#fff8e7',.1,3),0,0,0),at(ovale(1.02,1.02,'#2b6b66',.06,4),0,0,.12),at(foglio(1.6,1.6,c=>testo(c,'2',0,.06,1.2,'#fff8e7')),0,0,.24)),car=(a,b,col)=>foglio(4.1,1.45,c=>{c.fillStyle='#fffaf0';c.fillRect(-2,-.68,4,1.36);c.fillStyle=col;c.fillRect(-2,-.68,4,.56);testo(c,a,0,-.38,.225,'#fff8e7');testo(c,b,0,.32,.44,INK)}),k1=car('IL VECCHIO FUNZIONA?','ASPETTA','#2f8f5b'),k2=car('È ROTTO?','COMPRALO','#d4362a');q.add(num,k1,k2);at(f,-1.35,-1.25,.6);f.scale.setScalar(.66);q.add(f);const go=[0,1].map(i=>{const m=ovale(.07,.1,'#7fc4d8',.05,i);q.add(m);return m});
 q.userData.anima=t=>{const t0=TL.scenes[4],b=t-w(4,'buono'),d=t-w(4,'domande'),a=t-w(4,'aperte'),n=t-w(4,'non'),z1=t-w(4,'vecchio')+.15,z2=t-w(4,'rotto')+.12,n2=t-w(4,'due')+.05,u=f.userData;num.visible=n2>0;const nk=ease((b+.35)/.3);at(num,-.1-1.45*nk,1.3+1.9*nk,1.6,-.08+Math.sin(t*5)*.03);num.scale.setScalar(Math.max(.01,(.9+1.6*Math.exp(-Math.max(0,n2)*16))*(1-.5*nk)*(1-ease(z1/.2))));
  k1.visible=z1>0;k2.visible=z2>0;at(k1,-.05-(1-molla(z1,7,11))*5,2.35+.02*Math.sin(t*5),1.5,-.03);at(k2,-.05+(1-molla(z2,7,11))*5,.72+.02*Math.sin(t*5+1),1.6,.03);
  const giù=ease((d+.05)/.16);ser.position.set(.72,1.18+2.1*(1-giù)*1.02,-.62);ser.children.forEach((m,i)=>m.visible=ser.position.y-i*.31<1.45);
  const k=molla(b+.05,7,11),vi=ease((d-.02)/.2);bu.visible=b>-.05&&vi<1;at(bu,.72,.35+(1-k)*-1.6+Math.sin(t*6)*.05,.3-vi*.9,Math.sin(t*5)*.07);bu.scale.setScalar(Math.max(.01,k*(1-vi*.5)));
  ch.visible=n>0;const kk=molla(n,6,10);at(ch,.72,.15+(1-kk)*4,.25,Math.sin(Math.max(0,n)*8)*.22*Math.exp(-Math.max(0,n)*1.5)+.03);ch.scale.setScalar(1+.14*colpo(a,5)*(a>0));
  const tr=d>0&&z1<0||z2>0;f.position.y=-1.25+(tr&&z2<0?-.05:Math.abs(Math.sin(t*9))*(z1>0?.26:.14)*(z2>0?.2:1));f.rotation.z=z2>0?.1+Math.sin(t*26)*.05:tr?.1*molla(d,5,8):Math.sin(t*9)*(z1>0?.1:.04);u.sp.rotation.y=z2>.15?-1.1*molla(z2-.15,5,9)-.25*Math.sin(t*8):0;u.f.userData.umore(tr?-1:b>0?1:0,.8,tr?.9:.5);u.f.userData.occhi.scale.y=(t*.5)%1<.05?.15:1;
  go.forEach((m,i)=>{const g0=n-.1-i*.45;m.visible=g0>0;const y=(g0*1.1)%1;at(m,-1.35+(i?.24:-.1),-.5-y*1.1,1.15)});
  K.pos(.05,.35,15.3-1.2*ease((t-t0)/2)-.6*ease(n/1.2),colpo(d-.1,8)*(d>.1)*.16)};
 return q}
scena({mondi(){const c=cucina();return[c,calendario(),locale(),meta(),sportello(),c]},
 nota:(t,s)=>s==1&&t>w(1,'gennaio')?'legge 242 del 30 dicembre 2026 · art. 1, comma 19':s==3&&t>w(3,'ristrutturando')?(t<w(3,'usa')?'lavori iniziati dal 1° gennaio 2026 · e con detrazione per ristrutturazione':t>w(3,'metà')?'detrazione fiscale del 50%':''):s==4&&t>w(4,'domande')?'situazione al 2 gennaio 2027':''});
