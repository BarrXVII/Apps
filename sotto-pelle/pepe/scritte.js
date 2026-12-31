// Parole in Bungee; in alto cinque peperoncini che si accendono con il bruciore
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff6e6','#5a1a10'],r:['#ff4a2a','#7a0f06'],g:['#ffc531','#94420a'],a:['#7fd4ff','#0f4c86'],p:['#ff86b4','#8a1450']};
export const L=[
 {a:.08,f:3.2,y:215,via:'esplode',r:[[['w','COSA TI FA IL',100,'cade',.08]],[['r','PEPERONCINO?',150,'sbatte',.5]]]},
 {a:4.1,f:5.9,y:215,via:'risucchio',r:[[['w','COLPA DELLA',88,'lato',4.1]],[['g','CAPSAICINA.',150,'scoppia',4.5]]]},
 {a:6.1,f:7.85,y:1220,via:'esplode',r:[[['w','SULLA LINGUA',104,'cade',6.1]],[['r','SEMBRA FUOCO.',140,'trema',6.5]]]},
 {a:8.1,f:9.85,y:1250,via:'crolla',r:[[['w','FA SCATTARE',96,'lato',8.1]],[['r','L’ALLARME',150,'trema',8.5]],[['w','DEL CALDO.',110,'sbatte',8.875]]]},
 {a:10.1,f:11.9,y:1230,via:'esplode',r:[[['w','LO STESSO CHE',84,'sale',10.1]],[['w','SUONA A',84,'lato',10.5],['g','43 GRADI.',150,'sbatte',10.75]]]},
 {a:12.1,f:13.88,y:1230,via:'crolla',r:[[['w','MA NON STA',96,'cade',12.1]],[['w','BRUCIANDO',110,'cade',12.5]],[['g','NIENTE.',160,'sbatte',12.875]]]},
 {a:14.1,f:15.6,y:1240,via:'vola',r:[[['w','IL CORPO',96,'lato',14.1]],[['a','CI CASCA:',140,'sbatte',14.5]]]},
 {a:15.7,f:16.9,y:1240,via:'risucchio',r:[[['a','SUDORE,',130,'cade',15.7]],[['a','LACRIME,',130,'cade',15.95],['a','NASO.',130,'cade',16.2]]]},
 {a:17.1,f:17.98,y:1230,via:'vola',r:[[['a','L’ACQUA',140,'lato',17.1]],[['w','NON LO SPEGNE.',96,'sale',17.375]]]},
 {a:18.05,f:18.88,y:1230,via:'risucchio',r:[[['w','IL LATTE',150,'sbatte',18.05]],[['g','AIUTA.',140,'sale',18.3]]]},
 {a:19.1,f:20.9,y:1250,via:'esplode',r:[[['w','E IL CERVELLO',88,'cade',19.1]],[['w','TI PREMIA:',96,'cade',19.5]],[['p','ENDORFINE.',150,'scoppia',20]]]},
 {a:21.25,f:22.7,y:215,via:'crolla',r:[[['w','NON BRUCIA',110,'cade',21.25]],[['r','DAVVERO.',150,'sbatte',21.625]]]},
 {a:22.8,f:24.95,y:215,via:'esplode',r:[[['w','E NE VUOI',104,'lato',22.8]],[['g','UN ALTRO.',150,'sbatte',23.125]]]},
];
const LIV=[[0,.05],[1.5,.1],[2.25,1.6],[4,2.4],[6,3],[8,3.8],[11.2,5],[12.7,5],[14,4.6],[18,4.2],[18.6,2.4],[20,1.6],[21,1.2],[23.9,.8],[24.3,3.4],[25,4]];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b));let i=0;while(i<LIV.length-2&&LIV[i+1][0]<=b)i++;const v=mix(LIV[i][1],LIV[i+1][1],cl((b-LIV[i][0])/(LIV[i+1][0]-LIV[i][0])));
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;
  for(let k=0;k<5;k++){const q=cl(v-k),x=110+k*104;g.save();g.translate(x,150);g.rotate(-.5+(q>.5?.06*Math.sin(t*20+k):0));g.scale(1+.12*p*q,1+.12*p*q);const forma=()=>{g.beginPath();g.moveTo(-14,-30);g.bezierCurveTo(24,-34,26,8,2,46);g.bezierCurveTo(2,18,-30,8,-14,-30);g.closePath()};forma();g.lineWidth=13;g.strokeStyle='rgba(12,5,6,.9)';g.stroke();g.fillStyle='#3a2626';g.fill();g.shadowBlur=0;g.save();forma();g.clip();g.fillStyle=k>2?'#ff3a1a':k>0?'#ff7a1f':'#ffb52a';g.fillRect(-40,50-100*q,90,110);g.restore();g.lineWidth=9;g.strokeStyle=q>.3?'#5fce3c':'#4a5a40';g.lineCap='round';g.beginPath();g.moveTo(-4,-32);g.quadraticCurveTo(-6,-48,6,-54);g.stroke();g.restore()}
  g.shadowBlur=14;const c=v>3?'#ff4a2a':v>1.2?'#ffc531':'#fff6e6',s=v>4.4?'INCENDIO':v>3?'ALLARME':v>1.2?'BRUCIA':'CALMO';g.font='700 78px Teko';g.textAlign='right';g.strokeStyle='rgba(12,5,6,.9)';g.lineWidth=14;g.strokeText(s,968,158);g.fillStyle=c;g.fillText(s,968,158);g.restore();
  parole(g,t,BAR,L,{font:'Bungee',colori:C,inclina:-.05});
}
