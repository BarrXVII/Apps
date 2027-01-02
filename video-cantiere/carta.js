// Attrezzi del teatrino: cartone ritagliato, lettere, pupazzi.
import * as T from 'three';
export const rnd=s=>{const x=Math.sin(s*127.1+31.7)*43758.5453;return x-Math.floor(x)};
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ease=x=>{x=cl(x);return x*x*(3-2*x)};
export const molla=(t,k=7,w=13)=>t<=0?0:1-Math.exp(-k*t)*Math.cos(w*t);      // arriva e rimbalza
export const colpo=(t,d=6)=>t<0?0:Math.exp(-d*t);
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// grana della carta: fibre e puntini
function grana(){const c=cv(512,512),g=c.getContext('2d'),d=g.createImageData(512,512);
 for(let i=0;i<512*512;i++){const v=238+rnd(i)*17;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);
 for(let i=0;i<900;i++){const x=rnd(i+.1)*512,y=rnd(i+.2)*512,a=rnd(i+.3)*6.3,l=6+rnd(i+.4)*22;g.strokeStyle=rnd(i+.5)>.5?'rgba(90,70,50,.10)':'rgba(255,255,255,.35)';g.lineWidth=.8+rnd(i+.6);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l,y+Math.sin(a)*l,x+Math.cos(a+.5)*l*1.6,y+Math.sin(a+.5)*l*1.6);g.stroke()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.42,.42);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
let G;const mats={};
export function mat(col){G??=grana();return mats[col]??=new T.MeshStandardMaterial({color:col,map:G,bumpMap:G,bumpScale:2.2,roughness:.95})}
// sagoma piena con spessore. pts = [[x,y]...] spigoli vivi da forbice
export function sagoma(s,col,d=.07){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:20});const m=new T.Mesh(g,mat(col));m.castShadow=m.receiveShadow=true;return m}
export const poli=(p,col,d)=>{const s=new T.Shape();p.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return sagoma(s,col,d)};
export const ret=(w,h,col,d,storto=.03,k=1)=>{const j=i=>(rnd(i+k*9.7)-.5)*storto*2;return poli([[-w/2+j(1),-h/2+j(2)],[w/2+j(3),-h/2+j(4)],[w/2+j(5),h/2+j(6)],[-w/2+j(7),h/2+j(8)]],col,d)};
export const ovale=(a,b,col,d,k=1)=>{const p=[];for(let i=0;i<26;i++){const q=i/26*6.2832,r=1+(rnd(i+k*3.3)-.5)*.045;p.push([Math.cos(q)*a*r,Math.sin(q)*b*r])}return poli(p,col,d)};
export function tondo(w,h,r,col,d){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return sagoma(s,col,d)}
// foglio disegnato a 2D, con trasparenza
export function foglio(w,h,dis,px=230){const c=cv(Math.round(w*px),Math.round(h*px)),g=c.getContext('2d');g.scale(px,px);g.translate(w/2,h/2);dis(g);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.95,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;return m}
// scritta di lettere ritagliate, una per una
export function lettere(txt,h,cols,bordo='#fff8e7',font='Titolo'){const grp=new T.Group(),m=cv(9,9).getContext('2d');m.font=`100px ${font}`;let x=0;grp.userData.l=[];
 [...txt].forEach((ch,i)=>{const w=m.measureText(ch).width/100*h;if(ch!=' '){const W=w+h*.34,H=h*1.62;const f=foglio(W,H,g=>{g.font=`${h}px ${font}`;g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='miter';g.miterLimit=2;g.strokeStyle=bordo;g.lineWidth=h*.24;g.strokeText(ch,0,h*.42);g.fillStyle=cols[i%cols.length];g.fillText(ch,0,h*.42)},Math.min(260,300/h));
  f.position.set(x+w/2,(rnd(i+4)-.5)*h*.07,.05+(i%3)*.03);f.rotation.z=(rnd(i+8)-.5)*.13;f.userData={y:f.position.y,r:f.rotation.z,x:f.position.x};grp.add(f);grp.userData.l.push(f)}x+=w*1.03});
 grp.children.forEach(f=>{f.position.x-=x/2;f.userData.x=f.position.x});grp.userData.w=x;return grp}
const g=(...k)=>{const q=new T.Group();k.forEach(o=>o&&q.add(o));return q};
const at=(o,x,y,z=0,r=0)=>{o.position.set(x,y,z);o.rotation.z=r;return o};
export {g as gruppo,at};
function braccio(manica,pelle,dito,l=.95){const sp=new T.Group(),go=new T.Group();
 sp.add(at(tondo(.34,l*.72,.16,manica,.07),0,-l*.3,0));go.position.y=-l*.6;sp.add(go);go.add(at(tondo(.3,l*.66,.14,manica,.07),0,-l*.26,.05));
 const m=new T.Group();m.position.y=-l*.66;go.add(m);m.add(at(ovale(.2,.2,pelle,.07,4),0,0,.04));
 if(dito=='indice'){m.add(at(tondo(.12,.42,.06,pelle,.06),.02,-.3,.06));m.add(at(tondo(.11,.24,.05,pelle,.06),.17,-.05,.09,.9))}
 if(dito=='pollice'){m.add(at(tondo(.16,.44,.07,pelle,.06),-.02,.26,.07,.1));for(let i=0;i<3;i++)m.add(at(tondo(.27,.1,.05,pelle,.04),.1,-.11+i*.115,.1))}
 sp.userData={go,m};return sp}
function occhi(y,d){const q=new T.Group();q.position.set(0,y,0);const L=[-d,d].map(x=>{const e=g(at(ovale(.115,.14,'#fffaf0',.03,x*9),0,0,0));const p=at(ovale(.055,.065,'#1d1a1a',.025,2),0,0,.045);e.add(p);e.position.x=x;e.userData.p=p;q.add(e);return e});q.userData.L=L;return q}
// bocche intercambiabili, come nello stop-motion vero
function bocche(y){const q=new T.Group();q.position.set(0,y,0);const s=(f)=>{const h=new T.Shape();f(h);return sagoma(h,'#7c1f24',.02)};
 const B=[ret(.22,.035,'#4a1a1a',.02,.01), s(h=>{h.moveTo(-.13,.03);h.lineTo(.13,.03);h.quadraticCurveTo(.1,-.1,0,-.1);h.quadraticCurveTo(-.1,-.1,-.13,.03)}), s(h=>{h.moveTo(-.17,.05);h.lineTo(.17,.05);h.quadraticCurveTo(.13,-.2,0,-.2);h.quadraticCurveTo(-.13,-.2,-.17,.05)}), ovale(.085,.11,'#7c1f24',.02,7)];
 B.forEach(b=>q.add(b));q.userData.B=B;return q}
export function operaio(){const p=new T.Group(),corpo=new T.Group(),testa=new T.Group();
 const gb=[-.3,.3].map(x=>g(at(ret(.42,.95,'#2f4f6f',.09,.03,x),0,-.45,0),at(tondo(.62,.26,.1,'#5a3825',.12),.06,-.98,.03)));gb.forEach((q,i)=>at(q,i?.3:-.3,-.75,-.02));
 corpo.add(at(poli([[-.66,-.75],[.66,-.75],[.56,.72],[.3,.86],[-.3,.86],[-.56,.72]],'#e9e1cf',.09),0,0,0));       // maglia
 corpo.add(at(poli([[-.68,-.8],[.68,-.8],[.6,.12],[-.6,.12]],'#3d6690',.06),0,0,.1),at(ret(.86,.62,'#3d6690',.05,.02,3),0,.34,.1),at(ret(.15,.72,'#345a80',.05,.02,4),-.36,.6,.15,.08),at(ret(.15,.72,'#345a80',.05,.02,5),.36,.6,.15,-.08),at(ret(.46,.34,'#f0b429',.03,.02,6),0,.28,.17));
 [-.3,.3].forEach(x=>corpo.add(at(ovale(.055,.055,'#f7d774',.03,x),x,.56,.21)));
 const bs=braccio('#e9e1cf','#e3a37a','indice'),bd=braccio('#e9e1cf','#e3a37a','');at(bs,.6,.6,.2);at(bd,-.6,.6,.12);corpo.add(bs,bd);
 testa.add(at(ret(.34,.4,'#d8946b',.06,.02,8),0,.02,0),at(ovale(.56,.6,'#e9ad84',.09,5),0,.52,.05));[-.57,.57].forEach(x=>testa.add(at(ovale(.12,.15,'#dd9c73',.06,x+4),x,.48,.03)));
 const oc=at(occhi(0,.2),0,.6,.17);testa.add(oc);
 const bo=at(bocche(0),.02,.17,.17);testa.add(bo);
 const baffo=sagoma((()=>{const h=new T.Shape();h.moveTo(0,.06);h.quadraticCurveTo(.2,.15,.36,-.05);h.quadraticCurveTo(.2,-.06,0,-.03);h.quadraticCurveTo(-.2,-.06,-.36,-.05);h.quadraticCurveTo(-.2,.15,0,.06);return h})(),'#4b2e20',.05);testa.add(at(baffo,.02,.28,.21));
 testa.add(at(ovale(.13,.15,'#d9825c',.07,9),.03,.43,.24));
 const sop=[-.2,.2].map(x=>at(ret(.24,.065,'#4b2e20',.03,.015,x*3),x,.82,.2));sop.forEach(s=>testa.add(s));
 const el=new T.Shape();el.moveTo(-.64,0);el.bezierCurveTo(-.64,.78,.64,.78,.64,0);testa.add(at(sagoma(el,'#f5b81c',.14),0,.85,.1),at(tondo(1.5,.16,.07,'#e5a50f',.2),.04,.86,.16),at(tondo(.2,.62,.08,'#ffd04a',.05),0,1.12,.25));
 testa.position.set(0,.86,.1);corpo.add(testa);p.add(...gb,corpo);p.userData={corpo,testa,bs,bd,oc,bo,sop,gb,baffo};return p}
export function padrona(){const p=new T.Group(),corpo=new T.Group(),testa=new T.Group();
 corpo.add(at(poli([[-.72,-1.5],[.72,-1.5],[.6,.66],[.28,.84],[-.28,.84],[-.6,.66]],'#c8452f',.09),0,0,0));
 for(let i=0;i<5;i++)corpo.add(at(ret(1.18+.05*i,.09,'#f3d9b1',.03,.015,i+3),0,.42-i*.4,.1));
 const bs=braccio('#c8452f','#f0bd98','pollice'),bd=braccio('#c8452f','#f0bd98','');at(bs,.64,.56,.24);at(bd,-.64,.56,.14);corpo.add(bs,bd);
 const cap=new T.Shape();cap.moveTo(-.7,-.3);cap.bezierCurveTo(-1,.9,-.5,1.35,.05,1.3);cap.bezierCurveTo(.75,1.3,.95,.7,.7,-.3);cap.lineTo(.45,-.18);cap.lineTo(-.45,-.18);testa.add(at(sagoma(cap,'#35211c',.08),0,.12,-.06));
 testa.add(at(ret(.3,.4,'#dfa67f',.06,.02,8),0,.02,0),at(ovale(.52,.6,'#f3c5a3',.09,6),0,.52,.05));
 const fr=new T.Shape();fr.moveTo(-.56,.1);fr.bezierCurveTo(-.5,.62,.5,.62,.56,.1);fr.bezierCurveTo(.35,.36,0,.3,-.2,.22);fr.bezierCurveTo(-.35,.2,-.5,.15,-.56,.1);testa.add(at(sagoma(fr,'#35211c',.05),0,.7,.17));
 const oc=at(occhi(0,.19),0,.56,.17),bo=at(bocche(0),0,.2,.17);testa.add(oc,bo,at(ovale(.07,.09,'#e39f7c',.05,9),0,.4,.19));[-.33,.33].forEach(x=>testa.add(at(ovale(.1,.07,'#ec9a84',.015,x),x,.33,.155)));
 [-.52,.52].forEach(x=>testa.add(at(ovale(.07,.07,'#f0b429',.04,x),x,.3,.16)));
 const sop=[-.19,.19].map(x=>at(ret(.21,.05,'#35211c',.03,.012,x*3),x,.79,.24));sop.forEach(s=>testa.add(s));
 testa.position.set(0,.84,.1);corpo.add(testa);p.add(corpo);p.userData={corpo,testa,bs,bd,oc,bo,sop};return p}
export function guarda(p,x,y){p.userData.oc.userData.L.forEach(e=>{e.userData.p.position.x=x*.05;e.userData.p.position.y=y*.06})}
export function palpebre(p,a){p.userData.oc.userData.L.forEach(e=>e.scale.y=a)}
export function bocca(p,i){p.userData.bo.userData.B.forEach((b,k)=>b.visible=k==i)}
