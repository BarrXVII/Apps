// Scritte del secondo film: titoli in Russo One con taglio obliquo, sottotitoli battuti tra angoli da mirino, quadro in alto in Share Tech Mono.
import {cl,mix,out,back,ss} from '../motore.js';
import {BAR} from './scene.js';
const C={w:'#f4f1ff',v:'#b4ff3a',l:'#b58cff',a:'#ffb03a',r:'#ff5a5a'};
export const DIDA=[
 [6.1,7.9,[[['a','30-60 minuti'],['w',' e nel']],[['w','sangue è al '],['v','massimo.']]]],
 [8.05,9.9,[[['w','Poi arriva qui:']],[['w','nel '],['a','cervello.']]]],
 [10.1,11.9,[[['l','Adenosina: '],['w','si siede']],[['w','e ti dice '],['l','dormi.']]]],
 [12.1,13.9,[[['w','La '],['v','caffeina']],[['w','le '],['v','ruba il posto.']]]],
 [14.1,15.9,[[['w','Ti senti '],['v','carico.']],[['w','Ma il '],['l','sonno'],['w',' cresce.']]]],
 [16.08,17.9,[[['a','Caffè alle 17?']],[['w','Alle 22 ne hai']],[['w','ancora circa '],['v','metà.']]]],
 [18.1,19.45,[[['w','Finisce la '],['v','caffeina…']]]],
 [19.5,20.9,[[['w','…e il '],['l','sonno'],['w',' arriva']],[['r','tutto insieme.']]]],
];
const TIT=[
 {a:.10,f:3.36,y:[330,466],s:112,r:[[['w','IL '],['a','CAFFÈ']],[['w','NON TI DÀ '],['v','ENERGIA']]],q:[.10,.375],w:[0,0]},
 {a:4.10,f:4.98,y:[400],s:178,r:[[['a','CAFFEINA']]],q:[4.10]},{a:5,f:6,y:[400],s:178,r:[[['v','CAFFEINA']]],q:[5]},
 {a:21.25,f:22.95,y:[390],s:124,r:[[['w','NON È '],['v','ENERGIA.']]],q:[21.25]},
 {a:23,f:24.95,y:[330,480],s:138,r:[[['w','È '],['l','SONNO']],[['l','RIMANDATO.']]],q:[23,23.25]},
];
const largo=(g,r)=>r.reduce((a,[,t])=>a+g.measureText(t).width,0);
// quadro: [battuta, ora in minuti, sonno 0..1, caffeina 0..1]
const Q=[[0,1020,.55,0],[2.5,1020,.55,0],[2.7,1021,.55,.08],[6,1025,.55,.15],[7.9,1065,.55,1],[10,1066,.55,1],[14,1080,.60,.95],[16,1080,.72,.95],[16.3,1080,.72,1],[17.5,1320,.90,.5],[18,1320,.90,.5],[19.45,1560,1,.04],[19.6,1561,1,0],[21,1562,1,0],[25,1563,1,0]];
function stato(b){let i=0;while(i<Q.length-2&&Q[i+1][0]<b)i++;const f=ss(0,1,(b-Q[i][0])/(Q[i+1][0]-Q[i][0]));return Q[i].map((v,k)=>mix(v,Q[i+1][k],f))}
function quadroAlto(g,b,p){const [,mi,so,ca]=stato(b),X=46,Y=150,al=ss(.05,.25,b)*(1-ss(24.8,25,b)),ora=(Math.floor(mi/60)%24+'').padStart(2,'0'),mn=(Math.floor(mi)%60+'').padStart(2,'0'),nas=b>13&&b<19.5;
  g.save();g.globalAlpha=al;g.textBaseline='middle';g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=14;g.strokeStyle='rgba(244,241,255,.75)';g.lineWidth=3;
  {const q=g.createLinearGradient(20,0,1060,0);q.addColorStop(0,'rgba(5,4,12,.72)');q.addColorStop(.85,'rgba(5,4,12,.60)');q.addColorStop(1,'rgba(5,4,12,0)');g.save();g.shadowColor='transparent';g.fillStyle=q;g.fillRect(24,Y-50,1036,nas?132:100);g.fillStyle=C.w;g.fillRect(24,Y-50,5,nas?132:100);g.restore()}
  g.font='72px Tecno';g.fillStyle=C.w;g.fillText(ora,X,Y);g.fillText(mn,X+100,Y);if(p>.25)g.fillText(':',X+68,Y-4);
  for(const [i,nome,v,c] of [[0,'SONNO',so,b>19.5?C.r:C.l],[1,'CAFFEINA',ca,C.v]]){const y=Y-20+i*41,x0=X+374,L=540;g.font='36px Tecno';g.fillStyle=c;g.fillText(nome,X+206,y);for(let k=0;k<40;k++){const pieno=k/40<v,cop=i==0&&nas&&pieno&&k%2;g.globalAlpha=al*(pieno?(cop?.28:1):.20);g.fillStyle=pieno?c:C.w;g.fillRect(x0+k*L/40,y-(pieno?12:4),9,pieno?24:8)}g.globalAlpha=al}
  if(nas){g.font='32px Tecno';g.fillStyle=C.l;g.globalAlpha=al*(.55+.45*p);g.fillText('NASCOSTO',X+374,Y+58)}
  g.restore()}
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);
  if(o.occhi>0&&o.proietta){g.save();g.globalCompositeOperation='lighter';for(const v of o.proietta){const x=(v.x*.5+.5)*1080,y=(.5-v.y*.5)*1920,k=o.occhi*(.6+.4*p);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,`rgba(235,255,200,${Math.min(1,.8*k)})`);gr.addColorStop(.25,`rgba(130,255,40,${.32*k})`);gr.addColorStop(1,'rgba(30,120,0,0)');for(const [sx,sy] of [[620,9],[165,145],[14,190]]){g.save();g.translate(x,y);g.scale(sx*k,sy*k);g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()}}g.restore()}
  quadroAlto(g,b,p);
  for(const T of TIT)if(b>=T.a&&b<T.f){const via=ss(T.f-.10,T.f,b);T.r.forEach((r,i)=>{const q=(b-T.q[i])/.16;if(q<0)return;const k=mix(1.9,1,back(0,1,q))*(1+.022*p);g.save();g.translate(540,T.y[i]);g.scale(k,k);g.transform(1,0,-.10,1,0,0);g.globalAlpha=cl(q*3)*(1-via);g.lineJoin='miter';g.miterLimit=2;g.textBaseline='middle';let s=T.s;g.font=`${s}px Russo`;let w=largo(g,r);if(w>930){s*=930/w;g.font=`${s}px Russo`;w=largo(g,r)}
    let x=-w/2;const P=r.map(([c,u])=>{const a=[c,u,x];x+=g.measureText(u).width;return a});g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=34;g.shadowOffsetY=10;g.strokeStyle='#07060d';g.lineWidth=s*.20;for(const [,u,a] of P)g.strokeText(u,a,0);g.shadowColor='transparent';
    const sg=(1-cl(q*.6))*26+p*3;g.globalCompositeOperation='lighter';g.globalAlpha*=.55;g.fillStyle='#6a20ff';for(const [,u,a] of P)g.fillText(u,a-sg,0);g.fillStyle='#2f7a00';for(const [,u,a] of P)g.fillText(u,a+sg,0);g.globalCompositeOperation='source-over';g.globalAlpha=cl(q*3)*(1-via);for(const [c,u,a] of P){g.fillStyle=C[c];g.fillText(u,a,0)}g.restore()})}
  for(const [a,f,R] of DIDA)if(b>=a&&b<f){const q=cl((b-a)/.09),via=ss(f-.06,f,b),s=66,rh=84,h=R.length*rh+44,X=52,Y=1130,W=850,ap=mix(.2,1,out(0,1,q));let n=Math.floor((b-a-.07)*BAR*46);g.save();g.globalAlpha=(1-via)*q;
    const gr=g.createLinearGradient(X,0,X+W,0);gr.addColorStop(0,'rgba(6,5,14,.86)');gr.addColorStop(.75,'rgba(6,5,14,.70)');gr.addColorStop(1,'rgba(6,5,14,0)');g.fillStyle=gr;g.fillRect(X,Y+h*(1-ap)/2,W,h*ap);
    g.strokeStyle=C[R[0][0][0]=='w'?R[0].at(-1)[0]:R[0][0][0]];g.lineWidth=6;const d=34,y0=Y+h*(1-ap)/2,y1=Y+h-h*(1-ap)/2;g.beginPath();g.moveTo(X+d,y0);g.lineTo(X,y0);g.lineTo(X,y0+d);g.moveTo(X,y1-d);g.lineTo(X,y1);g.lineTo(X+d,y1);g.stroke();
    g.font=`${s}px Russo`;g.textBaseline='middle';let cur=null;R.forEach((r,i)=>{let x=X+38;const y=Y+22+rh/2+i*rh;for(const [c,u] of r){const v=u.slice(0,Math.max(0,n));if(n>0){g.fillStyle=C[c];g.fillText(v,x,y);cur=[x+g.measureText(v).width+8,y]}n-=u.length;x+=g.measureText(u).width}});
    if(n<0&&cur){g.fillStyle=C.w;g.fillRect(cur[0],cur[1]-28,28,54)}g.restore()}
}
