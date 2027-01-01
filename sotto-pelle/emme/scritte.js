// Parole in Shrikhand; in alto l'equalizzatore della serata con giorno e ora: sabato esplode, lunedi' e' piatto
import {mix,ss,cl,hash} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fbf6ff','#35155f'],l:['#b8ff33','#3f6e00'],f:['#ff5aa8','#80104c'],a:['#ff9440','#853000'],o:['#ffd03a','#8a5400'],t:['#4deee6','#0a5b66'],g:['#b4b6c6','#3a3c4a']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA',110,'lato',.08]],[['w','L’',110,'cade',.375],['l','M*MA?',190,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['l','SEROTONINA:',145,'cade',4.1]],[['w','TUTTA INSIEME.',125,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'vola',r:[[['w','ABBRACCERESTI',115,'sale',6.1]],[['f','CHIUNQUE.',165,'scoppia',6.75]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','MA IL CORPO',115,'cade',8.1]],[['a','SI SURRISCALDA.',140,'trema',8.875]]]},
 {a:10.1,f:11.88,y:1260,via:'risucchio',r:[[['w','TROPPA ACQUA?',120,'lato',10.1]],[['w','IL',95,'cade',10.7],['t','SALE NEL SANGUE',120,'sale',10.8]],[['t','CROLLA.',150,'sbatte',11.1]]]},
 {a:12.1,f:13.88,y:1290,via:'crolla',r:[[['w','E DENTRO',120,'cade',12.1]],[['l','COSA C’È?',170,'gira',12.95]]]},
 {a:14.1,f:15.75,y:1290,via:'risucchio',r:[[['w','ACCENDI TUTTO',120,'lato',14.1]],[['o','INSIEME…',160,'scoppia',14.5]]]},
 {a:16,f:16.95,y:1290,via:'crolla',r:[[['g','POI SALTA',120,'cade',16]],[['g','LA LUCE.',165,'sbatte',16.25]]]},
 {a:17.1,f:18.88,y:1270,via:'crolla',r:[[['w','NEI GIORNI DOPO',110,'cade',17.1]],[['a','SEI A TERRA.',155,'cade',17.75]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','LA SCORTA TORNA',105,'lato',19.1]],[['o','GOCCIA A GOCCIA.',130,'cade',19.5]]]},
 {a:21.15,f:22.85,y:215,via:'vola',r:[[['w','LA FELICITÀ',115,'sale',21.15]],[['o','DI DOMANI?',160,'scoppia',21.5]]]},
 {a:23,f:24.95,y:215,via:'crolla',r:[[['g','GIÀ',150,'cade',23]],[['g','SPESA.',190,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;
  const K=[[0,'SAB 23:00'],[1.25,'SAB 23:40'],[4,'DOM 00:30'],[6,'DOM 01:10'],[8,'DOM 02:00'],[10,'DOM 02:45'],[12,'DOM 03:20'],[14,'DOM 04:00'],[15.875,'DOM 05:13'],[17,'LUN 09:00'],[17.75,'MAR 09:00'],[18.4,'MER 09:00'],[19,'GIO 09:00'],[21,'VEN 21:00'],[99,'']];let i=0;while(K[i+1][0]<=b)i++;const e=b<1.25?.35:b<14?.75:b<15.875?1:b<16.2?.0:b<19?.05:b<21?.05+.10*(b-19):.06,n=Math.exp(-(b-K[i][0])*BAR*8);
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';const COL=['#b8ff33','#4deee6','#8d5bff','#ff5aa8','#ff9440'];
  for(let k=0;k<22;k++){const q=Math.floor(t*16),v=mix(hash(k*3+q*7),hash(k*3+(q+1)*7),(t*16)%1),h=Math.max(5,(26+120*v*(.55+.45*Math.sin(k/22*Math.PI))*(.65+.5*p))*e),x=66+k*22;g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=10;g.fillStyle='rgba(14,6,30,.95)';g.fillRect(x-4,Y-h/2-4,23,h+8);g.shadowBlur=0;g.fillStyle=e<.2?'#7c7f92':COL[Math.floor(k/22*5)];for(let y=-h/2;y<h/2;y+=11)g.fillRect(x,Y+y,15,Math.min(8,h/2-y))}
  const c=b>15.875?'#b4b6c6':'#fbf6ff';g.textAlign='right';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;const sz=54*(1+.10*n);g.font=`400 ${sz}px Silk`;g.strokeStyle='rgba(14,6,30,.95)';g.lineWidth=13;g.strokeText(K[i][1],962,Y);g.fillStyle=c;g.fillText(K[i][1],962,Y);g.restore();
  parole(g,t,BAR,L,{font:'Shrik',colori:C,inclina:-.02});
}
