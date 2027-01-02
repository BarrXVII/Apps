// Palcoscenico comune: luci, macchina da presa, sottotitoli, passaggi di scena.
import * as T from 'three';
import {rnd,cl,ease,molla,colpo,mat,sagoma,poli,ret,ovale,tondo,foglio,lettere,gruppo as g,at,operaio,padrona,guarda,palpebre,bocca} from './carta.js';
const C=document.getElementById('c'),X=C.getContext('2d');
let R,S,sole,M=[],tela,velo,EP;export let K,TL;export const scena=m=>EP=m;
export const w=(s,p,n=0)=>{const q=TL.words.filter(o=>o.s==s&&o.w.toLowerCase().replace(/[^a-zàèéìòù]/g,'').includes(p));return (q[n]||q[0]).a};
export const fine=s=>Math.max(...TL.words.filter(o=>o.s==s).map(o=>o.b));
export const INK='#231b18',ROSSO='#d4362a';
const voceA=t=>TL.talk[Math.min(TL.talk.length-1,Math.max(0,Math.round(t*30)))]||0;
export const parla=(p,t,riposo=0)=>{const v=voceA(t);bocca(p,v<.12?riposo:v<.4?1:v<.7?3:2)};
export const batti=(p,t,k)=>{const q=(t*.37+k)%1;palpebre(p,q<.045?.12:1)};
export const parete=(a,b,righe=true)=>{const q=new T.Group();q.add(at(ret(15,17,a,.1,0),0,1,-1.2));if(righe)for(let i=-6;i<7;i++)q.add(at(ret(.3,13,b,.03,.02,i+9),i*.95,2,-1.06));return q};
export const pavimento=(c1,c2,y=-2.55)=>{const q=new T.Group();for(let i=0;i<16;i++){const b=ret(13,.62,i%2?c1:c2,.08,.02,i+2);b.rotation.x=-Math.PI/2;b.position.set((i%2)*.3,y,-.9+i*.62);q.add(b)}q.add(at(ret(13,.3,'#f6ead2',.1,.02,77),0,y+.16,-.95));return q};
export const fumetto=(W,H,dis,coda=-1)=>foglio(W+.3,H+.8,c=>{c.fillStyle='#fffaf0';c.beginPath();c.moveTo(-W/2,-H/2-.15);c.lineTo(W/2+.03,-H/2-.22);c.lineTo(W/2-.03,H/2-.18);c.lineTo(coda*.1+.25,H/2-.16);c.lineTo(coda*.75,H/2+.36);c.lineTo(coda*.1-.3,H/2-.16);c.lineTo(-W/2+.04,H/2-.12);c.closePath();c.fill();c.translate(0,-.17);dis(c)});
export const testo=(c,s,x,y,h,col=INK,f='Titolo',al='center')=>{c.font=`${h}px ${f}`;c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.fillText(s,x,y)};
export const cartellino=(s,col=ROSSO,W=1.5,h=.42)=>foglio(W,.82,c=>{c.fillStyle=col;c.beginPath();c.moveTo(-W/2+.28,-.38);c.lineTo(W/2-.03,-.36);c.lineTo(W/2-.05,.37);c.lineTo(-W/2+.27,.36);c.lineTo(-W/2+.03,0);c.closePath();c.fill();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(-W/2+.27,0,.07,0,7);c.fill();c.globalCompositeOperation='source-over';testo(c,s,.13,.03,h,'#fff8e7')});
export function porta(){const q=g(at(ret(1.75,3.5,'#f3e3c3',.14,.02,2),0,0,0),at(ret(1.45,3.25,'#c65a34',.1,.02,3),0,-.07,.12));[[0,.75,1.3],[0,-.85,1.45]].forEach(([x,y,h])=>q.add(at(ret(1.02,h,'#a94826',.03,.02,h),x,y,.23),at(ret(.84,h-.18,'#d46b42',.03,.02,h+1),x,y,.27)));q.add(at(ovale(.1,.1,'#f0b429',.1,4),-.56,-.12,.25));return q}
window.init=async()=>{await Promise.all(['80px Titolo','80px Mano'].map(f=>document.fonts.load(f,'ÀÌ€')));TL=await(await fetch(new URLSearchParams(location.search).get('ep')+'/timeline.json')).json();
 tela=document.createElement('canvas');R=new T.WebGLRenderer({canvas:tela,antialias:true,preserveDrawingBuffer:true});R.setSize(1080,1920,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NoToneMapping;
 S=new T.Scene();S.background=new T.Color('#1a1512');const cam=new T.PerspectiveCamera(30,1080/1920,.1,80);
 sole=new T.DirectionalLight('#fff0d8',2.75);sole.castShadow=true;sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-7,right:7,top:9,bottom:-8,near:1,far:40});sole.shadow.radius=5;sole.shadow.bias=-.0006;sole.shadow.normalBias=.02;S.add(sole,sole.target,new T.HemisphereLight('#fdf3e6','#8a7460',1.35));
 K={cam,f:0,pos(x,y,z,tr=0){const n=K.f;x+=(rnd(n+.3)-.5)*(.012+tr);y+=(rnd(n+.7)-.5)*(.012+tr);cam.position.set(x*1.6,y+.25,z+2.2);cam.lookAt(x,y+.15,0);cam.rotation.z+=(rnd(n+.5)-.5)*tr*.12;sole.position.set(x-4.5,y+8,11);sole.target.position.set(x,y,0)}};
 M=EP.mondi();M.forEach(m=>{S.add(m);m.visible=false});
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
 const q=EP.nota&&EP.nota(t,s);if(q)nota(q)}
function nota(s){const L=s.split(' · ');X.save();X.font='35px Mano';X.textAlign='center';X.textBaseline='middle';const a=Math.max(...L.map(l=>X.measureText(l).width))/2+20;X.translate(510,1455);X.rotate(-.006);X.fillStyle='rgba(35,27,24,.92)';X.fillRect(-a,-46,2*a,L.length>1?92:50);X.fillStyle='#fff3d6';L.forEach((l,i)=>X.fillText(l,0,-17+i*41));X.restore()}
function vela(n){const g=X.createRadialGradient(540,900,620,540,960,1250);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(20,8,0,.42)');X.fillStyle=g;X.fillRect(0,0,1080,1920);X.fillStyle=`rgba(255,240,210,${.012*rnd(n)})`;X.fillRect(0,0,1080,1920)}
