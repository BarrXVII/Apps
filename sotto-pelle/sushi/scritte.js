// Parole in Reggae One; in alto il nastro del sushi che scorre, con un piattino che nasconde il passeggero
import {mix,ss,cl,hash} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fffaf0','#1b2c58'],s:['#ff8a55','#8a2608'],v:['#a8ff4a','#2d6400'],r:['#ff4a48','#7c0a12'],g:['#ffd034','#855000'],a:['#8fe0ff','#10508a']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA',110,'lato',.08]],[['w','IL',95,'cade',.375],['s','PESCE CRUDO?',150,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','A VOLTE HA',115,'cade',4.1]],[['v','UN PASSEGGERO.',135,'sbatte',4.875]]]},
 {a:6.1,f:7.88,y:1290,via:'risucchio',r:[[['v','ANISAKIS:',165,'scoppia',6.1]],[['w','UN VERME VIVO.',120,'lato',6.75]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','SI PIANTA',120,'cade',8.1]],[['r','NELLO STOMACO.',135,'gira',8.5]]]},
 {a:10.1,f:11.88,y:1290,via:'crolla',r:[[['w','DOPO POCHE ORE:',110,'lato',10.1]],[['r','DOLORE FORTE.',145,'trema',10.5]]]},
 {a:12.1,f:13.88,y:1290,via:'esplode',r:[[['g','LIMONE E ACETO?',118,'cade',12.1]],[['w','NON LO UCCIDONO.',118,'sbatte',13]]]},
 {a:14.1,f:15.8,y:1310,via:'risucchio',r:[[['a','−20 GRADI',150,'sale',14.1]],[['w','PER 24 ORE…',120,'cade',14.75]]]},
 {a:15.95,f:16.95,y:1310,via:'crolla',r:[[['a','QUESTO SÌ.',165,'sbatte',16]]]},
 {a:17.1,f:18.88,y:1290,via:'vola',r:[[['w','OPPURE BEN COTTO:',105,'lato',17.1]],[['s','63 GRADI.',165,'sbatte',17.875]]]},
 {a:19.1,f:20.88,y:1270,via:'esplode',r:[[['w','AL RISTORANTE CHIEDI:',88,'lato',19.1]],[['v','«È ABBATTUTO?»',140,'scoppia',19.625]]]},
 {a:21.15,f:22.7,y:215,via:'esplode',r:[[['w','MANGIALO',125,'cade',21.15]],[['s','CRUDO.',185,'scoppia',21.5]]]},
 {a:22.75,f:24.95,y:215,via:'crolla',r:[[['w','NON',125,'cade',22.75]],[['v','VIVO.',200,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';g.fontKerning='none';
  const gel=b>=15.875&&b<17?1:0,sc=(gel?15.875*BAR:b>=17?t-1.125*BAR:t)*120,x0=60,x1=690,mo=b>15.875;
  g.save();g.beginPath();g.rect(x0,Y-60,x1-x0,110);g.clip();g.fillStyle='rgba(6,10,26,.9)';g.fillRect(x0,Y+18,x1-x0,22);g.fillStyle='#4a5a86';for(let i=-1;i<22;i++){g.fillRect(x0+i*34+(sc%34),Y+22,26,14)}
  for(let i=-1;i<6;i++){const n=i-Math.floor(sc/126),x=x0+(i*126+sc%126)+40,T=((n%5)+5)%5,y=Y+2-3*p;g.fillStyle=['#ff4a48','#ffd034','#8fe0ff','#a8ff4a','#fffaf0'][T];g.beginPath();g.ellipse(x,y+13,44,8,0,0,7);g.fill();g.fillStyle='rgba(6,10,26,.6)';g.beginPath();g.ellipse(x,y+10,36,5,0,0,7);g.fill();
    if(T%2==0){g.fillStyle='#fffaf0';g.beginPath();g.ellipse(x,y+1,27,11,0,0,7);g.fill();g.fillStyle=T==2?'#ff5a5a':'#ff8a45';g.beginPath();g.ellipse(x,y-8,32,10,0,Math.PI,0);g.fill();g.fillRect(x-32,y-9,64,7);g.strokeStyle='#ffd9c2';g.lineWidth=3;for(let k=-1;k<2;k++){g.beginPath();g.moveTo(x+k*15-4,y-15);g.lineTo(x+k*15+4,y-3);g.stroke()}}
    else{g.fillStyle='#132a1c';g.fillRect(x-18,y-18,36,26);g.fillStyle='#fffaf0';g.beginPath();g.ellipse(x,y-18,18,6,0,0,7);g.fill();g.fillStyle=T==1?'#ff8a45':'#a8ff4a';g.beginPath();g.ellipse(x,y-18,8,3,0,0,7);g.fill()}
    if(T==0){const w=mo?0:Math.sin(t*9)*6;g.strokeStyle=mo?'#8fe0ff':'#ffd9cf';g.lineWidth=7;g.beginPath();g.moveTo(x+6,y-14);g.quadraticCurveTo(x+6+w,y-26,x+14+w,y-36);g.stroke();g.fillStyle='#0a0a14';g.beginPath();g.arc(x+15+w,y-37,2.6,0,7);g.fill()}}
  g.restore();
  const T=b<14?4:b<15.875?mix(4,-20,(b-14)/1.875):b<17?-20:b<17.9?mix(20,63,(b-17)/.9):b<19?63:4,st=T<=-20||T>=63?'SICURO':'CRUDO',c=T<=-10?'#8fe0ff':T>=63?'#ff8a55':T>10?'#ffd034':'#a8ff4a',w=(u,y,s,k)=>{g.textAlign='right';g.font=`400 ${s}px Punti`;g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;g.strokeStyle='rgba(6,10,26,.95)';g.lineWidth=s*.24;g.strokeText(u,962,y);g.shadowBlur=0;g.fillStyle=k;g.fillText(u,962,y)};
  w(String(Math.round(T)).replace('-','−')+'°C',Y-22,60,c);w(b<19?st:'CHIEDI',Y+28,34,b<19&&st=='SICURO'?c:'#fffaf0');
  parole(g,t,BAR,L,{font:'Reggae',colori:C,inclina:-.04});g.restore();
}
