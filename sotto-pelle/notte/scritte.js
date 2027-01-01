// Parole in Kanit nero; in alto le ore di veglia, con sole e luna che girano sull'arco
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fbf7ee','#123c46'],a:['#ffb728','#8a4300'],p:['#55e6f2','#06606e'],r:['#ff4a34','#7c0f08'],v:['#b49bff','#3a1f92'],g:['#63f29a','#0b6a37']};
export const L=[
 {a:.08,f:3.1,y:205,via:'vola',r:[[['w','COSA TI FA UNA',130,'lato',.08]],[['a','NOTTE IN BIANCO?',170,'sbatte',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'crolla',r:[[['w','SI ACCUMULA',120,'cade',4.1]],[['a','IL SONNO ARRETRATO.',155,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'vola',r:[[['w','A 24 ORE, RIFLESSI COME',105,'lato',6.1]],[['r','DA UBRIACO.',190,'gira',6.625]]]},
 {a:8.1,f:9.88,y:1290,via:'risucchio',r:[[['w','MICROSONNI:',150,'cade',8.1]],[['p','BUIO PER SECONDI.',155,'trema',8.625]]]},
 {a:10.1,f:11.88,y:1290,via:'esplode',r:[[['w','LE EMOZIONI SCATTANO',112,'lato',10.1]],[['r','+60%',230,'sbatte',10.5]]]},
 {a:12.1,f:13.88,y:1290,via:'crolla',r:[[['w','I RICORDI NUOVI',125,'cade',12.1]],[['p','SI SALVANO MALE.',150,'sale',12.625]]]},
 {a:14.1,f:15.8,y:1310,via:'risucchio',r:[[['w','DORMENDO, IL CERVELLO',110,'lato',14.1]],[['g','FA LE PULIZIE.',170,'scoppia',14.5]]]},
 {a:15.9,f:16.95,y:1310,via:'crolla',r:[[['r','STANOTTE NO.',185,'sbatte',15.9]]]},
 {a:17.1,f:18.88,y:1290,via:'esplode',r:[[['w','NON METTERTI',130,'lato',17.1]],[['r','ALLA GUIDA.',185,'sbatte',17.75]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','LA CURA È UNA:',125,'cade',19.1]],[['a','DORMIRE.',200,'sale',19.625]]]},
 {a:21.15,f:22.9,y:205,via:'vola',r:[[['w','TU SEI',130,'cade',21.15]],[['a','SVEGLIA.',205,'scoppia',21.5]]]},
 {a:22.95,f:24.95,y:205,via:'crolla',r:[[['w','IL CERVELLO',130,'cade',22.95]],[['p','NO.',240,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=158;g.save();g.globalAlpha=al;g.textBaseline='middle';g.fontKerning='none';g.lineJoin='round';g.lineCap='round';
  const h=Math.min(24,mix(1,24,cl(b/21))),q=h/24,x0=80,x1=700,S='rgba(2,14,18,.95)',P=k=>[mix(x0,x1,k),Y+14-Math.sin(k*Math.PI)*62];
  const arco=(a,c,w,s)=>{g.strokeStyle=s;g.lineWidth=w;g.beginPath();for(let i=0;i<=40;i++){const [x,y]=P(mix(a,c,i/40));i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()};arco(0,1,18,S);arco(0,1,5,'rgba(255,255,255,.28)');arco(0,q,8,'#ffb728');for(let i=0;i<=8;i++){const [x,y]=P(i/8);g.fillStyle=i/8<=q?'#ffb728':'#4d6a70';g.beginPath();g.arc(x,y,7,0,7);g.fill()}
  const [x,y]=P(q),g_=q>.33&&q<.75;g.shadowColor=g_?'#ffb728':'#9fdcff';g.shadowBlur=24+14*p;g.fillStyle=S;g.beginPath();g.arc(x,y,30,0,7);g.fill();g.fillStyle=g_?'#ffc83c':'#e8f2ff';g.beginPath();g.arc(x,y,23+2*p,0,7);g.fill();g.shadowBlur=0;if(!g_){g.fillStyle=S;g.beginPath();g.arc(x+10,y-6,18,0,7);g.fill()}
  const c=h<12?'#63f29a':h<18?'#ffb728':'#ff4a34';g.textAlign='right';const w=(u,X,Yy,s,k)=>{g.font=`400 ${s}px Wall`;g.strokeStyle=S;g.lineWidth=s*.24;g.strokeText(u,X,Yy);g.fillStyle=k;g.fillText(u,X,Yy)};w(String(Math.floor(h)).padStart(2,'0')+'H',966,Y-6,74*(1+.03*p),c);w('SVEGLIA',966,Y+44,28,'#fbf7ee');
  parole(g,t,BAR,L,{font:'Kanit',colori:C,inclina:-.10});g.restore();
}
