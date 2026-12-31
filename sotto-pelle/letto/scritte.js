// Parole in Rubik Mono One; in alto la barra di stato di chi guarda: ora, "TU" e la batteria che si scarica
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f3f6ff','#232a66'],a:['#5fc0ff','#0d3f8f'],r:['#ff5a92','#7d0a3c'],g:['#ffd23f','#8f5200'],m:['#5dffb8','#08684a'],v:['#b08bff','#3f1a94']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA IL',88,'lato',.08]],[['a','TELEFONO',150,'sbatte',.375]],[['w','A LETTO?',120,'sale',.75]]]},
 {a:4.1,f:5.85,y:1230,via:'risucchio',r:[[['w','UN VIDEO',110,'cade',4.1]],[['a','TIRA L’ALTRO.',140,'lato',4.5]]]},
 {a:6.1,f:7.9,y:1270,via:'crolla',r:[[['w','OGNI SCROLL',100,'cade',6.1]],[['w','È UNA',84,'lato',6.5],['g','SLOT.',160,'sbatte',6.75]]]},
 {a:8.05,f:8.9,y:1270,via:'esplode',r:[[['w','VINCI QUANTO BASTA',84,'sale',8.05]],[['r','PER RESTARE.',140,'sbatte',8.25]]]},
 {a:9.1,f:10.88,y:1240,via:'crolla',r:[[['w','SUL COLLO',100,'lato',9.1]],[['w','FINO A',84,'cade',9.5],['r','27 KG.',160,'sbatte',9.75]]]},
 {a:11.1,f:12.85,y:1240,via:'risucchio',r:[[['a','“5 MINUTI”',130,'gira',11.1]],[['w','DIVENTANO',90,'cade',11.625]],[['g','2 ORE.',160,'sbatte',11.875]]]},
 {a:13.1,f:14.88,y:1250,via:'vola',r:[[['w','IL SONNO',96,'cade',13.1],['v','BUSSA.',130,'trema',13.375]],[['w','TU NON APRI.',120,'sbatte',14]]]},
 {a:15.1,f:16.92,y:1210,via:'crolla',r:[[['w','PER OGNI ORA',90,'lato',15.1]],[['w','DI SCHERMO:',90,'lato',15.5]],[['r','-24 MINUTI',140,'sbatte',15.95]],[['w','DI SONNO.',110,'cade',16.375]]]},
 {a:17.1,f:18.75,y:1260,via:'esplode',r:[[['w','E INSONNIA',96,'cade',17.1]],[['w','PIÙ PROBABILE:',84,'sale',17.5]],[['g','+59%',190,'sbatte',17.95]]]},
 {a:19.1,f:20.88,y:1240,via:'vola',r:[[['w','NON STAI SCORRENDO.',90,'lato',19.1]],[['r','HAI ABBOCCATO.',150,'sbatte',20]]]},
 {a:21.15,f:22.4,y:215,via:'crolla',r:[[['w','METTILO',120,'cade',21.15]],[['m','GIÙ.',190,'sbatte',21.9]]]},
 {a:23.5,f:24.95,y:215,via:'esplode',r:[[['w','DOPO',110,'sale',23.5]],[['a','QUESTO VIDEO.',150,'sbatte',23.75]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,K=[[0,72],[4,64],[6,58],[9,44],[11,38],[13,20],[15,15],[17,10],[19,6],[21,3],[25,1]];let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;const v=Math.round(mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0]))));
  const T=[[0,1420],[4,1425],[11,1450],[12.9,1572],[21,1631],[25,1633]];i=0;while(i<T.length-2&&T[i+1][0]<=b)i++;const m=Math.floor(mix(T[i][1],T[i+1][1],cl((b-T[i][0])/(T[i+1][0]-T[i][0]))))%1440,ora=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;const scr=(u,x,q,k,a='left')=>{g.textAlign=a;g.font=`400 ${q}px Righteous`;g.strokeStyle='rgba(8,8,24,.9)';g.lineWidth=q*.2;g.strokeText(u,x,Y+3);g.fillStyle=k;g.fillText(u,x,Y+3)};
  scr(ora,64,76,'#f3f6ff');const c=v>40?'#5dffb8':v>15?'#ffd23f':'#ff5a92';if(v>15||Math.sin(t*14)>-.5){scr('TU',560,56,c,'right');scr(v+'%',766,64,c,'right')}
  const X=800,W=136,H=62;g.lineWidth=16;g.strokeStyle='rgba(8,8,24,.9)';g.beginPath();g.roundRect(X,Y-H/2,W,H,14);g.stroke();g.shadowBlur=0;g.lineWidth=7;g.strokeStyle='#f3f6ff';g.stroke();g.fillStyle='#f3f6ff';g.fillRect(X+W+7,Y-13,10,26);g.fillStyle=c;g.beginPath();g.roundRect(X+10,Y-H/2+10,Math.max(9,(W-20)*v/100*(1+.03*p)),H-20,6);g.fill();g.restore();
  parole(g,t,BAR,L,{font:'RubikM',colori:C,inclina:-.07});
}
