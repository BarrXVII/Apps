// Scritte: titoli a colpi e didascalie battute a macchina. Coordinate su 1080x1920, fuori dai pulsanti dell'app.
import {cl,mix,out,back,ss} from './motore.js';
import {BAR} from './scene.js';
const C={w:'#ffffff',c:'#5cc4ff',o:'#ff9a34',y:'#ffd23e',r:'#ff4d4d'};
// [inizio, fine, righe] in battute; ogni riga e' una lista di [colore, testo]
export const DIDA=[
 [6.1,7.9,[[['w','Chi fuma lo dice: '],['o','bevendo']],[['w','è molto '],['y','più buona.']]]],
 [8.05,9.9,[[['c','Nicotina: '],['w','10-20 secondi']],[['w','e arriva al '],['y','cervello.']]]],
 [10.1,11.9,[[['w','Lì apre le '],['c','porte']],[['y','(recettori nicotinici).']]]],
 [12.1,13.9,[[['w','Sale la '],['y','dopamina,']],[['w','la molecola del '],['o','premio.']]]],
 [14.1,15.9,[[['o','L’alcol '],['w','spinge lo']],[['y','stesso '],['w','circuito.']]]],
 [16.1,17.75,[[['w','Ma l’'],['o','alcol'],['w',', con il '],['y','GABA,']],[['w','addormenta i '],['r','freni.']]]],
 [17.8,18.9,[[['y','Più voglia,']],[['r','meno freno.']]]],
];
const TIT=[
 {a:.12,f:3.42,y:[236,384,532],s:120,r:[[['w','PERCHÉ DA '],['o','UBRIACO']],[['w','LA '],['c','SIGARETTA']],[['w','È PIÙ BUONA?']]],q:[.12,.37,.62]},
 {a:4.12,f:4.98,y:[330],s:232,r:[[['c','NICOTINA']]],q:[4.12]},
 {a:5,f:6.0,y:[330],s:232,r:[[['r','NICOTINA']]],q:[5]},
 {a:19.25,f:20.98,y:[310],s:140,r:[[['w','NON È '],['y','PIÙ BUONA.']]],q:[19.25]},
 {a:21,f:22.95,y:[262,446],s:158,r:[[['w','SEI TU']],[['r','SENZA FRENI.']]],q:[21,21.25]},
];
function riga(g,r,x,y,s,al,max=1e9){g.font=`${s}px Anton`;const w=r.reduce((a,[,t])=>a+g.measureText(t).width,0);if(al)x-=w/2;let n=max;const pos=[];for(const [c,t] of r){const u=t.slice(0,Math.max(0,n));n-=t.length;pos.push([c,u,x]);x+=g.measureText(t).width}return pos}
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);
  // lampo degli occhi
  if(o.occhi>0&&o.proietta){g.save();g.globalCompositeOperation='lighter';for(const v of o.proietta){const x=(v.x*.5+.5)*1080,y=(.5-v.y*.5)*1920,k=o.occhi*(.6+.4*p);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,`rgba(210,245,255,${.85*k})`);gr.addColorStop(.25,`rgba(60,170,255,${.35*k})`);gr.addColorStop(1,'rgba(0,60,255,0)');for(const [sx,sy] of [[620,9],[170,150],[14,190]]){g.save();g.translate(x,y);g.scale(sx*k,sy*k);g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()}}g.restore()}
  for(const T of TIT)if(b>=T.a&&b<T.f){const via=ss(T.f-.10,T.f,b);T.r.forEach((r,i)=>{const q=(b-T.q[i])/.16;if(q<0)return;const k=mix(1.9,1,back(0,1,q))*(1+.022*p)*(1+via*.0),y=T.y[i];g.save();g.translate(540,y);g.scale(k,k);g.rotate((1-cl(q))*.06*(i%2?-1:1));g.globalAlpha=cl(q*3)*(1-via);g.lineJoin='round';g.textBaseline='middle';
    const P=riga(g,r,0,0,T.s,true);g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=30;g.shadowOffsetY=10;g.strokeStyle='#0a0712';g.lineWidth=T.s*.17;for(const [,u,x] of P)g.strokeText(u,x,0);g.shadowColor='transparent';for(const [c,u,x] of P){const gr=g.createLinearGradient(0,-T.s*.6,0,T.s*.6);gr.addColorStop(.25,C[c]);gr.addColorStop(1,c=='w'?'#c9cbe0':C[c]);g.fillStyle=gr;g.fillText(u,x,0)}g.restore()})}
  for(const [a,f,R] of DIDA)if(b>=a&&b<f){const q=(b-a)/.09,ch=(b-a-.09)*BAR*44,via=ss(f-.06,f,b),x=44,y=1175,w=884,h=212;g.save();g.globalAlpha=1-via;const ww=w*back(0,1,q*.8+.2)*cl(q*2+.2),hh=h*cl(q);const X=x,Y=y+(h-hh)/2;g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=36;g.fillStyle='rgba(17,11,40,.93)';g.fillRect(X,Y,Math.min(ww,w*1.02),hh);g.shadowColor='transparent';g.lineWidth=5;g.strokeStyle='#5a49a8';g.strokeRect(X,Y,Math.min(ww,w*1.02),hh);g.fillStyle='#8d7bff';g.fillRect(X-2,Y-2,10,hh+4);
    let n=Math.floor(ch);g.textBaseline='middle';R.forEach((r,i)=>{for(const [c,u,xx] of riga(g,r,x+42,0,76,false,n)){g.fillStyle=C[c];g.fillText(u,xx,y+64+i*90)}n-=r.reduce((s,q)=>s+q[1].length,0)});g.restore()}
}
