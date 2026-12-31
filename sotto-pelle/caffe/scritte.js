// Scritte del secondo film: parole libere in Russo One, quadro in alto in Share Tech Mono.
import {mix,ss} from '../motore.js';
import {parole,occhi} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f6f2ff','#3a3560'],v:['#b4ff3a','#2f7a00'],l:['#b58cff','#4a16b8'],a:['#ffb03a','#8a3a00'],r:['#ff5a5a','#7a0c1c']};
export const L=[
 {a:.08,f:3.36,y:215,via:'esplode',r:[[['w','IL',120,'cade',.08],['a','CAFFÈ',176,'sbatte',.2]],[['w','NON TI DÀ',96,'lato',.375],['v','ENERGIA',122,'scoppia',.5]]]},
 {a:4.10,f:4.98,y:215,via:'risucchio',r:[[['a','CAFFEINA',190,'gira',4.10]]]},{a:5,f:5.95,y:215,via:'esplode',r:[[['v','CAFFEINA',190,'trema',5]]]},
 {a:6.1,f:7.88,y:1150,via:'crolla',al:'s',r:[[['a','30-60',190,'cade',6.1],['w','MINUTI',116,'sale',6.25]],[['w','E NEL SANGUE',96,'lato',6.5]],[['w','È AL',96,'lato',6.75],['v','MASSIMO.',150,'sbatte',6.875]]]},
 {a:8.1,f:9.85,y:1190,via:'vola',al:'d',r:[[['w','POI PIOVE',108,'cade',8.1]],[['w','SUL',108,'cade',8.375],['l','CERVELLO.',150,'scoppia',8.5]]]},
 {a:10.1,f:11.05,y:1230,via:'risucchio',r:[[['l','ADENOSINA:',140,'sale',10.1]],[['w','SI SIEDE',116,'sbatte',10.5]]]},
 {a:11.1,f:11.88,y:1230,via:'crolla',r:[[['w','E TI DICE',100,'sale',11.1]],[['l','DORMI.',200,'cade',11.25]]]},
 {a:12.1,f:13.88,y:1220,via:'esplode',al:'s',r:[[['w','LA',110,'lato',12.1],['v','CAFFEINA',150,'lato',12.2]],[['w','LE',110,'sbatte',12.5],['v','RUBA IL POSTO.',130,'trema',12.5]]]},
 {a:14.1,f:14.92,y:1220,via:'vola',r:[[['w','TI SENTI',110,'gira',14.1]],[['v','CARICO.',190,'sbatte',14.375]]]},
 {a:15,f:15.88,y:1220,via:'crolla',r:[[['w','MA IL SONNO',110,'sale',15]],[['l','SALE.',210,'sale',15.25]]]},
 {a:16.08,f:16.62,y:1220,via:'vola',al:'s',r:[[['a','CAFFÈ',150,'cade',16.08],['w','ALLE',100,'cade',16.2],['a','17?',170,'sbatte',16.3]]]},
 {a:16.68,f:17.9,y:1200,via:'esplode',al:'s',r:[[['w','ALLE 22',116,'lato',16.68]],[['w','NE HAI ANCORA',96,'lato',16.875]],[['w','CIRCA',96,'sale',17.05],['v','METÀ.',170,'scoppia',17.125]]]},
 {a:18.1,f:19.42,y:1230,via:'esplode',r:[[['w','FINISCE LA',104,'cade',18.1]],[['v','CAFFEINA…',150,'trema',18.375]]]},
 {a:19.62,f:20.88,y:1190,via:'risucchio',r:[[['w','E IL',110,'scoppia',19.62],['l','SONNO',160,'sbatte',19.75]],[['w','ARRIVA',110,'sbatte',20]],[['r','TUTTO INSIEME.',130,'trema',20.125]]]},
 {a:21.25,f:22.92,y:215,via:'crolla',r:[[['w','NON È',116,'cade',21.25],['v','ENERGIA.',140,'sbatte',21.5]]]},
 {a:23,f:24.95,y:215,via:'vola',r:[[['w','È',120,'sbatte',23],['l','SONNO',170,'sbatte',23.125]],[['l','RIMANDATO.',150,'gira',23.375]]]},
];
// quadro: [battuta, ora in minuti, sonno 0..1, caffeina 0..1]
const Q=[[0,1020,.55,0],[2.5,1020,.55,0],[2.7,1021,.55,.08],[6,1025,.55,.15],[7.9,1065,.55,1],[10,1066,.55,1],[14,1080,.60,.95],[16,1080,.72,.95],[16.3,1080,.72,1],[17.5,1320,.90,.5],[18,1320,.90,.5],[19.45,1560,1,.04],[19.6,1561,1,0],[21,1562,1,0],[25,1563,1,0]];
function stato(b){let i=0;while(i<Q.length-2&&Q[i+1][0]<b)i++;const f=ss(0,1,(b-Q[i][0])/(Q[i+1][0]-Q[i][0]));return Q[i].map((v,k)=>mix(v,Q[i+1][k],f))}
function quadroAlto(g,b,p){const [,mi,so,ca]=stato(b),X=46,Y=150,al=ss(.05,.25,b)*(1-ss(24.8,25,b)),ora=(Math.floor(mi/60)%24+'').padStart(2,'0'),mn=(Math.floor(mi)%60+'').padStart(2,'0'),nas=b>13&&b<19.5;
  g.save();g.globalAlpha=al;g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=16;g.strokeStyle='rgba(244,241,255,.75)';g.lineWidth=3;
  g.font='72px Tecno';g.fillStyle=C.w[0];g.fillText(ora,X,Y);g.fillText(mn,X+100,Y);if(p>.25)g.fillText(':',X+68,Y-4);
  for(const [i,nome,v,c] of [[0,'SONNO',so,b>19.5?C.r[0]:C.l[0]],[1,'CAFFEINA',ca,C.v[0]]]){const y=Y-20+i*41,x0=X+374,L=540;g.font='36px Tecno';g.fillStyle=c;g.fillText(nome,X+206,y);for(let k=0;k<40;k++){const pieno=k/40<v,cop=i==0&&nas&&pieno&&k%2;g.globalAlpha=al*(pieno?(cop?.28:1):.20);g.fillStyle=pieno?c:C.w[0];g.fillRect(x0+k*L/40,y-(pieno?12:4),9,pieno?24:8)}g.globalAlpha=al}
  if(nas){g.font='34px Tecno';g.fillStyle=C.l[0];g.globalAlpha=al*(.55+.45*p);g.fillText('NASCOSTO',X+374,Y+58)}
  g.restore()}
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);occhi(g,o,p,['235,255,200','130,255,40']);quadroAlto(g,b,p);parole(g,t,BAR,L,{font:'Russo',colori:C,inclina:-.10})}
