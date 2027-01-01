// Parole in Lilita One; in alto il riavvio del corpo: rotellina che gira e percentuale che non si sblocca mai
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff6e9','#4b2556'],o:['#ffc93c','#8a4b00'],r:['#ff6d8f','#7d1135'],t:['#b4ff3d','#3c6a00'],v:['#c79bff','#4a1f8c'],a:['#7fd4ff','#114f7d']};
export const L=[
 {a:.08,f:3.1,y:215,via:'crolla',r:[[['w','COSA TI FA LA',100,'cade',.08]],[['o','SBORNIA',190,'sbatte',.375]],[['w','IL GIORNO DOPO?',100,'lato',.75]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','LA TESTA',120,'trema',4.25]],[['r','MARTELLA.',180,'trema',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'crolla',r:[[['w','L’ALCOL TI FA',100,'cade',6.1]],[['a','PERDERE ACQUA.',140,'sale',6.5]]]},
 {a:8.1,f:9.9,y:1240,via:'vola',r:[[['w','IL FEGATO LO',100,'lato',8.1]],[['w','TRASFORMA IN',100,'lato',8.5]],[['t','ROBA TOSSICA.',150,'sbatte',8.875]]]},
 {a:10.1,f:11.88,y:1290,via:'risucchio',r:[[['w','LO STOMACO VA IN',90,'cade',10.1]],[['t','CENTRIFUGA.',160,'gira',10.5]]]},
 {a:12.1,f:13.88,y:1260,via:'esplode',r:[[['w','HAI DORMITO.',110,'cade',12.1]],[['w','MA IL SONNO È',90,'lato',12.45]],[['v','A PEZZI.',180,'scoppia',12.75]]]},
 {a:14.1,f:15.7,y:1290,via:'vola',r:[[['w','IL PEGGIO',120,'cade',14.1]],[['w','ARRIVA QUANDO',100,'lato',14.5]]]},
 {a:15.8,f:16.9,y:1290,via:'crolla',r:[[['w','L’ALCOL È',110,'cade',15.8]],[['r','A ZERO.',190,'sbatte',16]]]},
 {a:17.1,f:18.88,y:1260,via:'risucchio',r:[[['w','E PUÒ DURARE',110,'lato',17.1]],[['o','24 ORE.',190,'sbatte',17.625]]]},
 {a:19.1,f:20.88,y:1260,via:'esplode',r:[[['w','I RIMEDI',100,'cade',19.1]],[['v','MIRACOLOSI?',140,'lato',19.375]],[['r','TUTTI GIÙ.',160,'sbatte',19.95]]]},
 {a:21.2,f:22.9,y:215,via:'vola',r:[[['o','“MAI PIÙ.”',190,'sbatte',21.3]]]},
 {a:23.5,f:24.95,y:215,via:'crolla',r:[[['w','FINO A',110,'cade',23.5]],[['r','SABATO.',190,'sbatte',23.75]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,K=[[0,1],[4,12],[6,18],[8,31],[10,44],[12,52],[14,66],[15.8,71],[15.9,3],[17,4],[19,38],[21,80],[22.4,99],[23.5,99],[23.7,0],[25,0]];let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;const v=Math.floor(mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0]))));
  g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;
  for(let k=0;k<12;k++){const a=k/12*6.283,q=((k/12-t*1.1)%1+1)%1;g.strokeStyle=`rgba(255,246,233,${.18+.82*q*q})`;g.lineWidth=9;g.beginPath();g.moveTo(98+Math.cos(a)*17,Y+Math.sin(a)*17);g.lineTo(98+Math.cos(a)*34,Y+Math.sin(a)*34);g.stroke()}
  const c=b>15.85&&b<17||b>23.6?'#ff6d8f':'#ffc93c',scr=(u,x,q,k,a)=>{g.textAlign=a;g.font=`400 ${q}px Passion`;g.strokeStyle='rgba(20,8,24,.95)';g.lineWidth=q*.18;g.strokeText(u,x,Y+4);g.fillStyle=k;g.fillText(u,x,Y+4)};scr('RIAVVIO',158,62,'#fff6e9','left');scr(v+'%',960,78,c,'right');
  const X=385,W=415,H=34;g.fillStyle='rgba(20,8,24,.9)';g.beginPath();g.roundRect(X-6,Y-H/2-6,W+12,H+12,23);g.fill();g.shadowBlur=0;g.fillStyle='#4a3350';g.beginPath();g.roundRect(X,Y-H/2,W,H,17);g.fill();g.save();g.beginPath();g.roundRect(X,Y-H/2,Math.max(H,W*v/100),H,17);g.clip();g.fillStyle=c;g.fillRect(X,Y-H/2,W,H);g.fillStyle='rgba(255,255,255,.35)';for(let k=-2;k<20;k++){const x=X+k*38+(t*60)%38;g.beginPath();g.moveTo(x,Y+H/2);g.lineTo(x+16,Y+H/2);g.lineTo(x+34,Y-H/2);g.lineTo(x+18,Y-H/2);g.fill()}g.restore();g.restore();
  parole(g,t,BAR,L,{font:'Lilita',colori:C,inclina:-.05});
}
