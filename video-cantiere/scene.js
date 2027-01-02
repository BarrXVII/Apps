import * as T from 'three';
import {rnd,cl,ease,molla,colpo,mat,sagoma,poli,ret,ovale,tondo,foglio,lettere,gruppo as g,at,operaio,padrona,guarda,palpebre,bocca} from './carta.js';
const C=document.getElementById('c'),X=C.getContext('2d');
let R,S,K,sole,TL,M=[],tela,velo;
const w=(s,p,n=0)=>{const q=TL.words.filter(o=>o.s==s&&o.w.toLowerCase().replace(/[^a-zàèéìòù]/g,'').includes(p));return (q[n]||q[0]).a};
const fine=s=>Math.max(...TL.words.filter(o=>o.s==s).map(o=>o.b));
const INK='#231b18',ROSSO='#d4362a';
const voceA=t=>TL.talk[Math.min(TL.talk.length-1,Math.max(0,Math.round(t*30)))]||0;
const parla=(p,t,riposo=0)=>{const v=voceA(t);bocca(p,v<.12?riposo:v<.4?1:v<.7?3:2)};
const batti=(p,t,k)=>{const q=(t*.37+k)%1;palpebre(p,q<.045?.12:1)};
const parete=(a,b,righe=true)=>{const q=new T.Group();q.add(at(ret(15,17,a,.1,0),0,1,-1.2));if(righe)for(let i=-6;i<7;i++)q.add(at(ret(.3,13,b,.03,.02,i+9),i*.95,2,-1.06));return q};
const pavimento=(c1,c2,y=-2.55)=>{const q=new T.Group();for(let i=0;i<16;i++){const b=ret(13,.62,i%2?c1:c2,.08,.02,i+2);b.rotation.x=-Math.PI/2;b.position.set((i%2)*.3,y,-.9+i*.62);q.add(b)}q.add(at(ret(13,.3,'#f6ead2',.1,.02,77),0,y+.16,-.95));return q};
const fumetto=(W,H,dis,coda=-1)=>foglio(W+.3,H+.8,c=>{c.fillStyle='#fffaf0';c.beginPath();c.moveTo(-W/2,-H/2-.15);c.lineTo(W/2+.03,-H/2-.22);c.lineTo(W/2-.03,H/2-.18);c.lineTo(coda*.1+.25,H/2-.16);c.lineTo(coda*.75,H/2+.36);c.lineTo(coda*.1-.3,H/2-.16);c.lineTo(-W/2+.04,H/2-.12);c.closePath();c.fill();c.translate(0,-.17);dis(c)});
const testo=(c,s,x,y,h,col=INK,f='Titolo',al='center')=>{c.font=`${h}px ${f}`;c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.fillText(s,x,y)};
const cartellino=(s,col=ROSSO,W=1.5,h=.42)=>foglio(W,.82,c=>{c.fillStyle=col;c.beginPath();c.moveTo(-W/2+.28,-.38);c.lineTo(W/2-.03,-.36);c.lineTo(W/2-.05,.37);c.lineTo(-W/2+.27,.36);c.lineTo(-W/2+.03,0);c.closePath();c.fill();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(-W/2+.27,0,.07,0,7);c.fill();c.globalCompositeOperation='source-over';testo(c,s,.13,.03,h,'#fff8e7')});
function porta(){const q=g(at(ret(1.75,3.5,'#f3e3c3',.14,.02,2),0,0,0),at(ret(1.45,3.25,'#c65a34',.1,.02,3),0,-.07,.12));[[0,.75,1.3],[0,-.85,1.45]].forEach(([x,y,h])=>q.add(at(ret(1.02,h,'#a94826',.03,.02,h),x,y,.23),at(ret(.84,h-.18,'#d46b42',.03,.02,h+1),x,y,.27)));q.add(at(ovale(.1,.1,'#f0b429',.1,4),-.56,-.12,.25));return q}
// scena 0 e 5: la stanza con la porta
function stanza(){const q=new T.Group(),o=operaio(),p=porta();q.add(parete('#1f6f6b','#2a817a'),pavimento('#b9794a','#a86a3e'));
 const buco=poli([[-.95,-1.8],[.9,-1.8],[.98,-.4],[.86,.7],[1,1.75],[.3,1.92],[-.3,1.8],[-.92,1.95],[-1.02,.9],[-.88,-.3]],'#14100f',.02);at(buco,.72,-.78,-1.03);
 const mattoni=new T.Group();for(let i=0;i<9;i++)for(const l of[-1,1])mattoni.add(at(ret(.34+rnd(i+l)*.16,.3,i%2?'#b5492f':'#c95b3b',.06,.03,i+l*3),.72+l*(.95+rnd(i*l+2)*.07),-2.35+i*.4,-1.02,(rnd(i+l*7)-.5)*.1));
 q.add(buco,mattoni,p);at(o,-1.25,-1,.5);q.add(o);
 const ti=g(at(lettere('GIÀ CHE',.72,['#f5b81c','#f5b81c'],INK),-.3,3.4,0,.03),at(lettere('CI SIAMO…',.56,['#fff3d6','#fff3d6'],ROSSO),-.2,2.5,.15,-.02));ti.position.z=-.35;q.add(ti);
 const tag=cartellino('€ ?',ROSSO,1.9,.56);q.add(tag);
 const pz=[];for(let i=0;i<26;i++){const m=poli([[-.12,-.1],[.13,-.07],[.06,.13],[-.09,.09]],['#1f6f6b','#b5492f','#f3e3c3','#c95b3b'][i%4],.04);pz.push(m);q.add(m)}
 const salva=g(at(ret(.1,1.7,'#a86a3e',.06,.02,5),0,-.7,-.14),foglio(2.5,1.25,c=>{c.fillStyle='#fff3d6';c.beginPath();c.moveTo(-1.2,-.55);c.lineTo(1.18,-.6);c.lineTo(1.2,.56);c.lineTo(-1.16,.6);c.fill();c.fillStyle=ROSSO;c.beginPath();c.moveTo(-1,-.36);c.lineTo(-.6,-.36);c.lineTo(-.6,.36);c.lineTo(-.8,.16);c.lineTo(-1,.36);c.fill();testo(c,'SALVALO',.3,.03,.25)}));q.add(salva);
 q.userData={o,p,buco,mattoni,ti,tag,pz,salva};
 q.userData.anima=(t,s)=>{const u=q.userData,fin=s==5;let ts,tp;
  if(!fin){ts=t-w(0,'spostiamo');tp=t}else{ts=-1;tp=t-TL.scenes[5]}
  const k=molla(ts,6,10)*1.05,tr=ts<0&&!fin&&ts>-.25?Math.sin(t*70)*.05:0;
  p.position.set(.72+k*1.62+tr,-.78+Math.abs(Math.sin(k*9))*.05*(ts>0&&ts<.5),-.93+.1*(ts>0));p.rotation.z=-colpo(ts,4)*.12*(ts>0)+tr*.3;
  buco.visible=mattoni.visible=ts>0;
  pz.forEach((m,i)=>{const d=ts-.03;m.visible=d>0&&d<1.1;const vx=(rnd(i)-.45)*5,vy=2+rnd(i+5)*4;m.position.set(.5+vx*d,-.8+(rnd(i+2)-.5)*3+vy*d-7*d*d,.1+rnd(i+3)*2*d);m.rotation.set(d*7*rnd(i+1),d*6,d*9*rnd(i+7))});
  const tt=t-w(0,'porta');tag.visible=!fin&&tt>0;at(tag,.95,-1.0+(1-molla(tt,6,11))*1.9,1.0,Math.sin(tt*9)*.28*Math.exp(-tt*1.6)-.08);tag.scale.setScalar(.6+.5*molla(tt,7,13));
  // l'operaio indica
  const z=o.userData,punta=fin?0:molla(t+.25,5,9);
  z.bs.rotation.z=fin?2.5:.35+punta*1.15+Math.sin(t*9)*.06-(ts>0?molla(ts)*-.25:0);z.bs.userData.go.rotation.z=fin?.25:.12+Math.sin(t*9+1)*.1;
  z.bd.rotation.z=-.35-.25*Math.sin(t*5);z.bd.userData.go.rotation.z=.9;
  z.corpo.rotation.z=-.05+Math.sin(t*5.2)*.035+(ts>0?-.07*colpo(ts,3):0);z.corpo.position.y=Math.abs(Math.sin(t*5.2))*.06;z.testa.rotation.z=.07*Math.sin(t*6.3)-.06;
  guarda(o,fin?0:ts>0?.9:t<.5?0:1,0);z.sop.forEach((b,i)=>{b.position.y=.83+(ts>-.3&&ts<1?.08:0);b.rotation.z=(i?-1:1)*.12});parla(o,t,fin?1:0);batti(o,t,.3);
  ti.position.x=(ts>0?.28*ease(ts/.5):0);ti.children.forEach((r,j)=>r.userData.l.forEach((f,i)=>{const e=colpo(ts-i*.02,7)*(ts>i*.02);f.position.y=f.userData.y+e*.3+Math.sin(t*6+i*1.3+j)*.02;f.rotation.z=f.userData.r+e*.4*(i%2?1:-1)+Math.sin(t*5+i)*.02}));
  if(fin){const e=molla(tp,7,11);at(salva,.3,-.85-(1-e)*3.5,1.35,-.05+Math.sin(tp*6)*.04);}salva.visible=fin;
  const z0=fin?ease((t-(TL.end-.55))/.5):0; // la macchina torna alla posizione iniziale: il video si riaggancia
  if(fin){K.pos(-.25*(1-z0),.05-.25*(1-z0),14.6+1.6*z0);salva.position.y-=z0*4.2;z.bs.rotation.z=2.5+(0.35+.9-2.5)*z0}
  else K.pos(0+.25*ease(ts/1.2)*(ts>0),0-.3*ease(ts/1.4)*(ts>0),16.2-1.7*ease(t/2.2),colpo(ts,7)*(ts>0)*.16)};
 return q}
// scena 1: "sì, fate pure"
function si(){const q=new T.Group(),p=padrona();q.add(parete('#e9a13b','#f0b355',false));
 for(let i=0;i<14;i++){const r=poli([[-.02,0],[.02,0],[.75,8],[-.75,8]],'#f4c067',.03);at(r,0,-.6,-1.05,i/14*6.283);q.add(r)}
 at(p,-.45,-1.35,.3);p.scale.setScalar(1.28);q.add(p);
 const f=fumetto(3.5,1.9,c=>{testo(c,'SÌ,',0,-.42,.6);testo(c,'FATE PURE',0,.33,.42)},-1);q.add(f);
 const x=g(at(ret(3.9,.5,ROSSO,.1,.04,2),0,0,0,.5),at(ret(3.9,.5,ROSSO,.1,.04,5),0,0,.12,-.5));q.add(x);
 const tg=['+ €','+ €','+ €'].map((s,i)=>{const c=cartellino(s,i%2?'#7c1f24':ROSSO,1.7,.5);q.add(c);return c});
 q.userData.anima=t=>{const t0=TL.scenes[1],a=t-w(1,'fate'),e=t-w(1,'errore'),z=p.userData;
  z.corpo.position.y=.05*Math.sin(t*7)+.25*colpo(a,5)*(a>0)-(e>0?.18*molla(e,5,9):0);z.corpo.rotation.z=.04*Math.sin(t*5);
  const s=molla(a+.18,7,12);z.bs.rotation.z=.3+s*.95;z.bs.userData.go.rotation.z=.2+s*1.5+(a>0?Math.sin(a*16)*.12*Math.exp(-a*2):0);z.bs.userData.m.rotation.z=-s*2.7;
  z.bd.rotation.z=-.25;z.bd.userData.go.rotation.z=.5;
  z.testa.rotation.z=-.1*Math.sin(t*6)+(e>0?.14*molla(e,5,9):0);guarda(p,e>0?.3:.1,e>0?1:.1);z.sop.forEach((b,i)=>{b.position.y=.79+(e>0?.13*molla(e):.03);b.rotation.z=(i?1:-1)*(e>0?-.35:-.1)});
  if(e>0)bocca(p,3);else parla(p,t,1);batti(p,t,.55);
  const b=molla(t-t0-.02,8,13);at(f,-.1,2.75,1.1,.02+Math.sin(t*4)*.015+(e>0?.05*colpo(e,3)*Math.sin(e*40):0));f.scale.setScalar(Math.max(.01,b));
  x.visible=e>0;const k=e>0?1+2.2*Math.exp(-e*16):1;x.scale.setScalar(k*.86);at(x,-.1,2.85,1.35,colpo(e,6)*.15);
  tg.forEach((c,i)=>{const d=e-.16-i*.13;c.visible=d>0;const X0=[1.45,-1.85,-1.65][i],Y0=[1.6,-.15,1.8][i];at(c,X0,Y0+(1-molla(d,8,12))*4,1.5+i*.05,(rnd(i+3)-.5)*.5+Math.sin(d*12)*.2*Math.exp(-d*3))});
  K.pos(0,.25+.15*ease((t-t0)/1),15.6-1.5*ease((t-t0)/2)+(e>0?.5*molla(e):0),colpo(e,7)*(e>0)*.22)};
 return q}
// scena 2: la torre. Ogni blocco vale 10.000 euro: l'altezza e' in scala
function torre(){const q=new T.Group(),p=padrona();q.add(at(ret(16,26,'#24385e',.1,0),0,6,-1.4),pavimento('#3a4f7a','#33466d',-2.55));
 for(let i=0;i<20;i++)q.add(at(ovale(.05+rnd(i)*.05,.05+rnd(i)*.05,'#f6e3b0',.02,i),(rnd(i+1)-.5)*6.5,1+rnd(i+2)*9,-1.28));
 const H=.42,bl=[];for(let i=0;i<15;i++){const h=i<14?H:H*.6;const b=at(g(at(ret(1.9,h-.03,i<10?(i%2?'#f0dcb4':'#e6cd9c'):i<11.4?'#e8862e':ROSSO,.5,.03,i),0,0,-.25)),.25,0,.1);if(i==11){b.add(at(ret(.1,h-.05,'#e8862e',.53,.01,3),-.5,0,-.25),at(ret(.72,h-.04,'#e8862e',.52,.02,4),-.58,0,-.26))}b.userData.y=-2.3+i*H-(i==14?H*.2:0);b.userData.r=(rnd(i+6)-.5)*.05;b.userData.dx=(rnd(i+3)-.5)*.14;bl.push(b);q.add(b)}
 const n1=lettere('100.000',.47,['#fff3d6'],'#231b18'),n2=lettere('+46.000',.68,['#ff5a45'],'#fff8e7');q.add(n1,n2);
 const lab=foglio(1.9,.62,c=>{c.fillStyle='#fffaf0';c.fillRect(-.93,-.29,1.86,.58);testo(c,'preventivo',0,.05,.34,INK,'Mano')});q.add(lab);
 const forum=fumetto(3.7,1.6,c=>{testo(c,'« preventivo iniziale',0,-.28,.38,INK,'Mano');testo(c,'di 100 mila… »',0,.28,.38,INK,'Mano')},-1);q.add(forum);
 at(p,-1.28,-1.25,.7);p.scale.setScalar(.82);q.add(p);
 q.userData.anima=t=>{const t0=TL.scenes[2],c=t-w(2,'centomila'),e=t-w(2,'altri'),z=p.userData,qq=t-w(2,'quarantaseimila');
  forum.visible=c<.12;at(forum,.05,1.75+.06*Math.sin(t*6)+.8*ease((c+.08)/.2)*(c>-.08),1.5,.02*Math.sin(t*5));forum.scale.setScalar(Math.max(.01,molla(t-t0-.1,7,12)*(1-ease((c+.05)/.16))));
  bl.forEach((b,i)=>{const d=i<10?c+.12-i*.045:e-.02-(i-10)*.085;b.visible=d>0;const f=d<.2?(1-d/.2)**2*(i<10?3:7):0,s=d>.2?Math.exp(-(d-.2)*9)*Math.sin((d-.2)*30)*.08:0;
   const on=e>0?Math.sin(t*7+i*.25)*.012*i*Math.exp(-Math.max(0,e-1.2)):0;b.position.set(.6+b.userData.dx+on,b.userData.y+f,.1);b.scale.y=1-s;b.rotation.z=b.userData.r+(i>=10?on*.3:0)});
  const su=ease((e+.1)/.75);
  n1.visible=lab.visible=c>.1;at(n1,.68,-.6+1.2*su,.95,-.03);n1.scale.setScalar(Math.max(.01,molla(c-.1,8,13)));at(lab,.4,.12+1.2*su,1.0,.03);lab.scale.setScalar(Math.max(.01,molla(c-.25,8,13)));
  n2.visible=qq>-.05;at(n2,.1,4.5,1.0,.05);n2.scale.setScalar(Math.max(.01,1.05*molla(qq+.05,7,12)));n2.userData.l.forEach((f,i)=>{f.position.y=f.userData.y+Math.sin(t*9+i)*.03});
  z.testa.rotation.z=.16*Math.sin(t*4.5)-.1*su;z.testa.position.y=.84+.05*su;guarda(p,.9,su>.2?1:c>0?.1:.4);z.corpo.position.y=.03*Math.sin(t*8)-.1*su;z.corpo.rotation.z=.05*su;
  const m=molla(e-.15,6,10);z.bs.rotation.z=.25+m*2.15;z.bs.userData.go.rotation.z=.3+m*.9;z.bs.userData.m.rotation.z=-1.2;const sp=c<0?Math.sin(t*9)*.3+.35:0;z.bd.rotation.z=-.25-sp-m*2.1;z.bd.userData.go.rotation.z=-.3-sp*1.6-m*.9;
  if(e>.1)bocca(p,2);else if(c<0)parla(p,t,0);else bocca(p,0);batti(p,t,.1);z.sop.forEach((b,i)=>{b.position.y=.79+.12*su;b.rotation.z=(i?-1:1)*.25*su});
  let tr=0;for(let i=10;i<15;i++){const d=e-.2-(i-10)*.085;if(d>0)tr+=colpo(d,11)*.09}if(c>0&&c<.6)tr+=.04;
  K.pos(-.05*su,-.1+.65*su,14.8-.9*ease((t-t0)/1.6)-1.1*ease((c-.2)/1.4)*(c>.2)+3.9*su-.9*ease((qq-.1)/1.5),tr)};
 return q}
// scena 3: il messaggio da mandare
function telefono(){const q=new T.Group();q.add(parete('#f0e2c6','#e7d3ae',false));
 for(let i=0;i<8;i++)for(let j=0;j<12;j++)if((i+j)%2)q.add(at(ret(.92,.92,'#ead3a6',.02,.02,i*j),-3.3+i*.94,-5.6+j*.94,-1.08));
 const tel=new T.Group();tel.add(at(tondo(4.15,7.3,.42,'#22252e',.22),0,0,0),at(tondo(3.8,6.6,.25,'#3f8f86',.03),0,-.05,.24),at(ret(3.8,.72,'#2b6b66',.04,.02,3),0,2.88,.28),at(ovale(.24,.24,'#f5b81c',.04,2),-1.45,2.88,.34));
 tel.add(at(foglio(2.4,.5,c=>testo(c,'Impresa',-1.1,0,.34,'#fff8e7','Mano','left')),.15,2.86,.36));q.add(tel);
 const ic=[c=>{c.fillStyle='#c65a34';c.fillRect(-.2,-.34,.4,.68);c.fillStyle='#f5b81c';c.beginPath();c.arc(.1,0,.045,0,7);c.fill()},c=>{c.fillStyle='#f5b81c';c.beginPath();c.arc(0,0,.35,0,7);c.fill();testo(c,'€',0,.03,.46)},c=>{c.fillStyle='#fff';c.fillRect(-.32,-.28,.64,.62);c.fillStyle=ROSSO;c.fillRect(-.32,-.34,.64,.2);c.fillStyle=INK;for(let i=0;i<6;i++)c.fillRect(-.23+(i%3)*.18,-.04+(i>2)*.18,.1,.1)}];
 const B=[['CHE COSA?',.31],['QUANTO?',.4],['GIORNI?',.4]].map(([s,h],i)=>{const b=foglio(3.7,1.25,c=>{c.fillStyle=['#fffaf0','#fdeec2','#ffe0d3'][i];c.beginPath();c.moveTo(-1.78,-.54);c.lineTo(1.76,-.57);c.lineTo(1.74,.4);c.lineTo(1.84,.6);c.lineTo(1.4,.54);c.lineTo(-1.76,.56);c.fill();c.save();c.translate(-1.35,0);ic[i](c);c.restore();testo(c,s,.36,.03,h)},250);q.add(b);return b});
 const arr=foglio(3,.95,c=>{c.fillStyle='#fff8e7';c.beginPath();c.moveTo(-1.45,.45);c.lineTo(-1.3,.2);c.lineTo(-1.28,-.4);c.lineTo(1.43,-.42);c.lineTo(1.45,.38);c.fill();testo(c,'Già che ci siamo…',.07,.02,.31,INK,'Mano')});q.add(arr);const manda=g(at(ovale(.46,.46,'#f5b81c',.1,6),0,0,0),at(poli([[-.2,-.2],[.27,0],[-.2,.2],[-.1,0]],'#231b18',.04),0,0,.12));q.add(manda);
 q.userData.anima=t=>{const t0=TL.scenes[3],a=[w(3,'cosa')-.12,w(3,'quanto')-.02,w(3,'quanti')-.02],e=molla(t-t0+.05,5,9);
  const spinta=a.reduce((s,x)=>s+colpo(t-x,7)*(t>x),0);at(tel,-.12,.35-(1-e)*7,.1,-.05+.03*Math.sin(t*3)+spinta*.02);
  B.forEach((b,i)=>{const d=t-a[i];b.visible=d>0;const k=molla(d,8,13);at(b,-.1+(1-k)*(i%2?4:-4),1.3-i*1.12+Math.sin(t*4+i)*.02,.75+.12*i,(rnd(i+2)-.5)*.1+(1-k)*.5);b.scale.setScalar(.9+.14*colpo(d,8)*(d>0))});
  const ka=molla(t-t0-.1,8,13);at(arr,-.42-(1-ka)*3,2.32,.7,.02);arr.visible=t-t0>.1;const q0=t-w(3,'questo');manda.visible=q0>-.05;const f=t-fine(3)+.12,pr=f>0?.3*colpo(f,8):0;at(manda,1.25,-2.2,.75,Math.sin(t*5)*.08);manda.scale.setScalar(Math.max(.01,molla(q0+.05,7,12)*(1-pr)));
  K.pos(-.05,.25-.55*ease((t-a[1])/1.2)*(t>a[1]),16.4-1.9*ease((t-t0)/2.4),spinta*.1)};
 return q}
// scena 4: niente risposta scritta, niente lavoro
function fermo(){const q=new T.Group(),o=operaio();q.add(parete('#8f2f2a','#9d3a33'),pavimento('#c98d58','#bb7f4b'));
 const p=porta();at(p,1.05,-.78,-.9);q.add(p);at(o,-.75,-1,.5);q.add(o);
 const maz=g(at(ret(.16,1.9,'#a86a3e',.1,.02,3),0,.75,0),at(ret(.95,.52,'#6c7480',.3,.04,6),0,1.7,-.08));o.userData.bs.userData.m.add(maz);at(maz,0,.1,.1);
 const na=foglio(7.5,.95,c=>{c.fillStyle='#f5b81c';c.fillRect(-3.75,-.4,7.5,.8);c.fillStyle=INK;for(let i=-9;i<10;i++){c.beginPath();c.moveTo(i*.8,-.4);c.lineTo(i*.8+.4,-.4);c.lineTo(i*.8+.1,.4);c.lineTo(i*.8-.3,.4);c.fill()}},150);q.add(na);const nb=na.clone();q.add(nb);
 const st=g(at(poli([...Array(8)].map((_,i)=>[Math.cos(i/8*6.283+.39)*1.25,Math.sin(i/8*6.283+.39)*1.25]),'#fff8e7',.1),0,0,0),at(poli([...Array(8)].map((_,i)=>[Math.cos(i/8*6.283+.39)*1.12,Math.sin(i/8*6.283+.39)*1.12]),ROSSO,.05),0,0,.12),at(foglio(2.3,.9,c=>testo(c,'STOP',0,.03,.47,'#fff8e7')),0,0,.22));q.add(st);
 const fu=fumetto(3.5,1.7,c=>{testo(c,'Porta: 480 €',0,-.36,.4,INK,'Mano');testo(c,'2 giorni in più',0,.12,.4,INK,'Mano');testo(c,'(esempio)',0,.52,.22,'#7b6d62','Mano')},1),ok=g(at(ovale(.55,.55,'#2f8f5b',.1,3),0,0,0),at(poli([[-.3,.02],[-.18,.14],[-.06,.0],[.22,.3],[.33,.19],[-.06,-.22]],'#fff8e7',.05),0,0,.12));q.add(fu,ok);
 const pen=[0,1,2].map(i=>{const m=ovale(.13,.13,'#fff8e7',.06,i);q.add(m);return m});
 q.userData.anima=t=>{const t0=TL.scenes[4],b=t-w(4,'niente',1),e=fine(4),z=o.userData,d=t-t0,ri=t-e-.18,via=ri-.55;
  // mazza alzata, trema, aspetta
  const colpisce=via>0?molla(via,7,10):0;z.bs.rotation.z=2.35+Math.sin(t*22)*.025*(b<0)+.1*Math.sin(t*3)-colpisce*.9;z.bs.userData.go.rotation.z=.35;maz.rotation.z=2.9-.5*colpisce;
  z.bd.rotation.z=-.5-.5*ease(d/.5);z.bd.userData.go.rotation.z=1.5;z.corpo.rotation.z=.05*Math.sin(t*4)-.03;z.corpo.position.y=.05*Math.abs(Math.sin(t*6));
  z.testa.rotation.z=b>0?-.12+.25*Math.sin(b*9)*Math.exp(-b*1.5):.08*Math.sin(t*5);guarda(o,ri>0?.2:b>0?.8:Math.sin(d*4),ri>0?1:b>0?.3:.6);palpebre(o,(t*.4)%1<.05?.1:1);bocca(o,ri>.1?1:b>0?3:0);z.sop.forEach((s,i)=>{s.position.y=.83+(b>0?.1:0);s.rotation.z=(i?-1:1)*.2});
  pen.forEach((m,i)=>{m.visible=b<-.05&&d>.15+i*.13;at(m,-.95+i*.38,2.15+Math.sin(t*9-i*.9)*.1,.9)});
  const k1=ease(b/.13),k2=ease((b-.1)/.13),v=ease(via/.3)*(via>0);na.visible=b>0;nb.visible=b>.1;at(na,-7*(1-k1)-8*v,-.85,1.35,-.17+colpo(b-.13,6)*.06*Math.sin(t*50)*(b>.13));at(nb,7*(1-k2)+8*v,-1.6,1.42,.14);
  const s=t-w(4,'lavoro');st.visible=s>-.05;at(st,-.2,2.75+6*v,1.5,.06*Math.sin(t*6)-.05);st.scale.setScalar(Math.max(.01,(s<0?.4:1+1.3*Math.exp(-s*15))));
  fu.visible=ok.visible=ri>0;at(fu,-.15,2.75,1.6,.02);fu.scale.setScalar(Math.max(.01,molla(ri,9,13)));const r2=ri-.3;at(ok,1.45,2.05,1.9,.1);ok.scale.setScalar(Math.max(.01,r2>0?molla(r2,8,13):.01));if(ri>.05)st.visible=false;
  K.pos(0,.1,15.8-1.3*ease(d/2),colpo(b-.1,8)*(b>.1)*.1+colpo(s,8)*(s>0)*.2)};
 return q}
window.init=async()=>{await Promise.all(['80px Titolo','80px Mano'].map(f=>document.fonts.load(f,'ÀÌ€')));TL=await(await fetch('timeline.json')).json();
 tela=document.createElement('canvas');R=new T.WebGLRenderer({canvas:tela,antialias:true,preserveDrawingBuffer:true});R.setSize(1080,1920,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NoToneMapping;
 S=new T.Scene();S.background=new T.Color('#1a1512');const cam=new T.PerspectiveCamera(30,1080/1920,.1,80);
 sole=new T.DirectionalLight('#fff0d8',2.75);sole.castShadow=true;sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-7,right:7,top:9,bottom:-8,near:1,far:40});sole.shadow.radius=5;sole.shadow.bias=-.0006;sole.shadow.normalBias=.02;S.add(sole,sole.target,new T.HemisphereLight('#fdf3e6','#8a7460',1.35));
 K={cam,f:0,pos(x,y,z,tr=0){const n=K.f;x+=(rnd(n+.3)-.5)*(.012+tr);y+=(rnd(n+.7)-.5)*(.012+tr);cam.position.set(x*1.6,y+.25,z+2.2);cam.lookAt(x,y+.15,0);cam.rotation.z+=(rnd(n+.5)-.5)*tr*.12;sole.position.set(x-4.5,y+8,11);sole.target.position.set(x,y,0)}};
 const st=stanza();M=[st,si(),torre(),telefono(),fermo(),st];M.forEach(m=>{S.add(m);m.visible=false});
 // passaggio di scena: un foglio strappato attraversa l'obiettivo
 velo=COL.map((c,k)=>{const p=[];for(let i=0;i<=16;i++)p.push([-2.1+(rnd(i+k*20)-.5)*.16,-2.6+i*.325]);for(let i=16;i>=0;i--)p.push([2.1+(rnd(i+50+k*20)-.5)*.16,-2.6+i*.325]);const m=poli(p,c,.02);m.castShadow=false;cam.add(m);return m});S.add(cam);
 return Math.round(TL.end*30)};
const COL=['#f5b81c','#d4362a','#fff3d6','#2a817a','#e8862e'];
window.renderFrame=n=>{n=Math.floor(n/2)*2;const t=n/30;K.f=n; // a due fotogrammi, come la stop-motion
 let s=0;TL.scenes.forEach((a,i)=>{if(t>=a)s=i});M.forEach(m=>m.visible=false);M[s].visible=true;M[s].userData.anima(t,s);
 velo.forEach((m,k)=>{const d=t-TL.scenes[k+1];m.visible=Math.abs(d)<.16;const a=k%2?1:-1;m.position.set(a*(d/.16)*3.9,0,-5);m.rotation.z=a*.1+d*.4});
 R.render(S,K.cam);X.drawImage(tela,0,0);sotto(t,s);vela(n)};
// sottotitoli: striscia di carta, la parola che si sente prende l'evidenziatore
function sotto(t,s){const W=TL.words.filter(o=>o.s==s);let f=-1;W.forEach(o=>{if(t>=o.a-.06)f=Math.max(f,o.f)});if(f<0||t>fine(s)+.45)return;if(s==0&&f==0&&t<0)return;
 const L=W.filter(o=>o.f==f),h=70;X.font=`${h}px Titolo`;X.textBaseline='middle';X.textAlign='left';const sp=20,wd=L.map(o=>X.measureText(o.w).width),tot=wd.reduce((a,b)=>a+b+sp,-sp),k=Math.min(1,840/tot),d=t-L[0].a+.06,pop=.8+.2*molla(d+.05,11,16);
 X.save();X.translate(510,1330);X.rotate((rnd(s*7+f)-.5)*.035);X.scale(k*pop,k*pop);const a=tot/2+34;X.shadowColor='rgba(20,10,5,.5)';X.shadowBlur=14;X.shadowOffsetX=7;X.shadowOffsetY=12;X.fillStyle='#fff8e7';X.beginPath();X.moveTo(-a,-62);for(let i=1;i<=12;i++)X.lineTo(-a+2*a*i/12,-62+(rnd(i+f*3+s)-.5)*7);X.lineTo(a+5,58);for(let i=11;i>=0;i--)X.lineTo(-a+2*a*i/12,60+(rnd(i+f*5+s)-.5)*7);X.closePath();X.fill();X.shadowColor='transparent';
 let x=-tot/2;L.forEach((o,i)=>{const on=t>=o.a-.04;if(o.hot&&on){const e=ease((t-o.a+.04)/.16);X.fillStyle='#ffc928';X.beginPath();X.moveTo(x-10,-42);X.lineTo(x-10+(wd[i]+20)*e,-46);X.lineTo(x-14+(wd[i]+22)*e,44);X.lineTo(x-8,40);X.fill()}X.fillStyle=on?INK:'rgba(35,27,24,.32)';X.fillText(o.w,x,3);x+=wd[i]+sp});X.restore();
 if(s==2&&t>w(2,'centomila')-.1)nota(t<w(2,'altri')?'racconto dal forum Lavorincasa, 2012':'nei 46.000: 14.000 già previsti · e un ampliamento chiesto da chi scrive')}
function nota(s){const L=s.split(' · ');X.save();X.font='35px Mano';X.textAlign='center';X.textBaseline='middle';const a=Math.max(...L.map(l=>X.measureText(l).width))/2+20;X.translate(510,1455);X.rotate(-.006);X.fillStyle='rgba(35,27,24,.92)';X.fillRect(-a,-46,2*a,L.length>1?92:50);X.fillStyle='#fff3d6';L.forEach((l,i)=>X.fillText(l,0,-17+i*41));X.restore()}
function vela(n){const g=X.createRadialGradient(540,900,620,540,960,1250);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(20,8,0,.42)');X.fillStyle=g;X.fillRect(0,0,1080,1920);X.fillStyle=`rgba(255,240,210,${.012*rnd(n)})`;X.fillRect(0,0,1080,1920)}
