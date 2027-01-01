// Parole in Creepster; in alto due interruttori: MENTE e CORPO
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f2f4ff','#23245a'],r:['#ff3346','#6e0414'],i:['#8d92ff','#22207a'],g:['#ffd25a','#7c4a00'],c:['#8fe4ff','#105a86']};
export const L=[
 {a:2.05,f:3.5,y:215,via:'risucchio',r:[[['w','È LA PARALISI',140,'cade',2.05]],[['i','NEL SONNO.',185,'sbatte',2.375]]]},
 {a:.08,f:2.0,y:215,via:'crolla',r:[[['w','TI SVEGLI.',150,'cade',.08]],[['r','NON TI MUOVI.',165,'trema',1.25]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','QUANDO SOGNI,',120,'cade',4.1]],[['i','I MUSCOLI SI SPENGONO.',150,'sbatte',4.875]]]},
 {a:6.1,f:7.88,y:1290,via:'vola',r:[[['w','COSÌ NON',140,'lato',6.1]],[['g','RECITI I SOGNI.',160,'sbatte',6.75]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','A VOLTE LA MENTE',125,'cade',8.1]],[['g','SI SVEGLIA PRIMA.',150,'scoppia',8.5]]]},
 {a:10.1,f:11.88,y:1290,via:'risucchio',r:[[['w','IL CORPO',140,'lato',10.1]],[['i','RESTA BLOCCATO.',160,'gira',10.5]]]},
 {a:12.1,f:13.88,y:1290,via:'crolla',r:[[['w','PUOI SENTIRE',125,'cade',12.1]],[['r','UN PESO SUL PETTO.',150,'sbatte',12.625]]]},
 {a:14.1,f:15.8,y:1310,via:'risucchio',r:[[['w','O VEDERE',130,'sale',14.1]],[['r','QUALCUNO.',190,'trema',14.625]]]},
 {a:15.95,f:16.95,y:1310,via:'vola',r:[[['w','È UN SOGNO',140,'sbatte',15.95]],[['c','A OCCHI APERTI.',150,'gira',16.25]]]},
 {a:17.1,f:18.88,y:1290,via:'crolla',r:[[['w','DURA SECONDI,',140,'lato',17.1]],[['g','O POCHI MINUTI.',155,'cade',17.75]]]},
 {a:19.1,f:20.88,y:1290,via:'esplode',r:[[['w','FA PAURA.',140,'trema',19.1]],[['g','MA PASSA DA SOLA.',155,'scoppia',19.625]]]},
 {a:21.15,f:22.9,y:215,via:'vola',r:[[['w','TU SEI',130,'cade',21.15]],[['c','SVEGLIO.',210,'sbatte',21.5]]]},
 {a:22.95,f:24.95,y:215,via:'crolla',r:[[['w','IL CORPO',130,'cade',22.95]],[['r','ANCORA NO.',195,'trema',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;g.save();g.globalAlpha=al;g.textBaseline='middle';g.fontKerning='none';g.lineJoin='round';
  const me=b<1.25?0:b<4?1:b<8.45?0:1,co=b<4.875&&b>4?1:b>19.625&&b<21?1:0,tr=(K)=>K.reduce((a,[q,v])=>b>=q?mix(a,v,cl((b-q)/.12)):a,0),km=tr([[1.25,1],[4,0],[8.5,1]]),kc=tr([[4,1],[4.875,0],[19.625,1],[21,0]]);
  const sw=(x,n,k,c)=>{g.font='400 42px Cutive';g.textAlign='left';g.strokeStyle='rgba(4,4,16,.95)';g.lineWidth=11;g.strokeText(n,x,Y);g.fillStyle='#f2f4ff';g.fillText(n,x,Y);const X=x+150,W=118,H=56;g.fillStyle='rgba(4,4,16,.95)';g.beginPath();g.roundRect(X-7,Y-H/2-7,W+14,H+14,35);g.fill();g.fillStyle=k>.5?c:'#2b2c48';g.shadowColor=c;g.shadowBlur=k>.5?18+16*p:0;g.beginPath();g.roundRect(X,Y-H/2,W,H,28);g.fill();g.shadowBlur=0;g.fillStyle='#f2f4ff';g.beginPath();g.arc(mix(X+28,X+W-28,k),Y,22+1.5*p,0,7);g.fill();g.font='400 30px Cutive';g.textAlign='center';g.fillStyle=k>.5?'#07120c':'#9a9cc4';g.fillText(k>.5?'ON':'OFF',k>.5?X+40:X+W-40,Y+2);g.textAlign='left'};
  sw(96,'MENTE',km,'#5dffb0');sw(588,'CORPO',kc,'#5dffb0');
  parole(g,t,BAR,L,{font:'Creep',colori:C,inclina:-.04});g.restore();
}
