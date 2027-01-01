// Parole in Alfa Slab; in alto una lampadina e il cursore della luce che scende
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff6e2','#123c3a'],a:['#ffb03a','#7d3f00'],r:['#ff5148','#7c0d12'],t:['#58e0cf','#0b4f4a'],g:['#a9bcb9','#26403e'],b:['#69a2ff','#12307e']};
export const L=[
 {a:.08,f:3.1,y:215,via:'crolla',r:[[['w','COSA TI FA',88,'lato',.08]],[['t','UN CALMANTE',118,'cade',.375]],[['w','CON',80,'cade',.75],['a','L’ALCOL?',128,'sbatte',.875]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','PREMONO LO STESSO',82,'cade',4.1]],[['r','PULSANTE.',145,'sbatte',5]]]},
 {a:6.1,f:7.88,y:1290,via:'esplode',r:[[['w','INSIEME',110,'cade',6.1]],[['a','PESANO DI PIÙ.',115,'sbatte',7]]]},
 {a:8.1,f:9.88,y:1290,via:'crolla',r:[[['w','IL CERVELLO',105,'lato',8.1]],[['t','RALLENTA.',148,'cade',8.75]]]},
 {a:10.1,f:11.88,y:1290,via:'risucchio',r:[[['w','TI SPARISCE',105,'cade',10.1]],[['g','LA SERATA.',140,'sbatte',10.6]]]},
 {a:12.1,f:13.88,y:1290,via:'crolla',r:[[['w','L’EQUILIBRIO',105,'trema',12.1]],[['a','SE NE VA.',148,'gira',13.1]]]},
 {a:14.1,f:15.7,y:1300,via:'risucchio',r:[[['w','IL RESPIRO',110,'sale',14.1]],[['t','RALLENTA…',140,'cade',14.75]]]},
 {a:15.95,f:16.95,y:1300,via:'crolla',r:[[['g','E PUÒ',100,'cade',15.95]],[['r','FERMARSI.',145,'sbatte',16.25]]]},
 {a:17.1,f:18.9,y:1270,via:'esplode',r:[[['w','NON SI SVEGLIA?',96,'cade',17.1]],[['w','CHIAMA IL',100,'lato',17.6],['r','112.',170,'sbatte',18]]]},
 {a:19.1,f:20.88,y:1290,via:'crolla',r:[[['w','NON ASPETTARE',95,'lato',19.1]],[['a','CHE PASSI.',140,'sbatte',19.5]]]},
 {a:21.5,f:22.2,y:215,via:'crolla',r:[[['t','UNO CALMA.',130,'cade',21.5]]]},
 {a:22.25,f:24.95,y:215,via:'crolla',r:[[['g','DUE',130,'cade',22.5]],[['r','SPENGONO.',142,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;
  const K=[[0,100],[1.25,100],[2.3,82],[4.5,82],[4.6,66],[5,66],[5.1,52],[8,50],[9.5,38],[10,36],[11.5,26],[14,24],[15.85,5],[15.95,2],[19,2],[19.6,18],[21,40],[22.5,40],[22.6,20],[23.25,20],[23.35,0],[25,0]];let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;const v=mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0]))),l=v/100*(v<30&&Math.sin(t*37)>.6?.5:1),x0=150,x1=780;
  g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';
  g.shadowColor=`rgba(255,180,60,${l})`;g.shadowBlur=40*l;g.fillStyle=`rgb(${60+195*l|0},${70+110*l|0},${70-10*l|0})`;g.strokeStyle='rgba(4,20,20,.95)';g.lineWidth=7;g.beginPath();g.arc(88,Y-8,25,0,7);g.stroke();g.fill();g.shadowBlur=0;g.fillStyle='#9fb0ad';g.fillRect(77,Y+17,22,6);g.fillRect(79,Y+26,18,6);g.strokeStyle=`rgba(90,40,0,${.3+.5*l})`;g.lineWidth=3;g.beginPath();g.moveTo(80,Y+10);g.lineTo(83,Y-8);g.lineTo(88,Y-1);g.lineTo(93,Y-8);g.lineTo(96,Y+10);g.stroke();
  if(l>.15){g.strokeStyle=`rgba(255,190,80,${l})`;g.lineWidth=4;for(let k=0;k<7;k++){const a=Math.PI+k/6*Math.PI;g.beginPath();g.moveTo(88+Math.cos(a)*34,Y-8+Math.sin(a)*34);g.lineTo(88+Math.cos(a)*(36+10*l),Y-8+Math.sin(a)*(36+10*l));g.stroke()}}
  g.strokeStyle='rgba(4,20,20,.95)';g.lineWidth=18;g.beginPath();g.moveTo(x0,Y);g.lineTo(x1,Y);g.stroke();g.strokeStyle='#31504d';g.lineWidth=8;g.beginPath();g.moveTo(x0,Y);g.lineTo(x1,Y);g.stroke();const X=mix(x0,x1,v/100),c=v>45?'#ffb03a':v>20?'#ff8a3a':'#ff5148';g.strokeStyle=c;g.beginPath();g.moveTo(x0,Y);g.lineTo(X,Y);g.stroke();g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=12;g.fillStyle='#fff6e2';g.strokeStyle='rgba(4,20,20,.95)';g.lineWidth=6;g.beginPath();g.rect(X-10,Y-20,20,40);g.stroke();g.fill();
  g.textAlign='right';g.font='400 54px Macchina';g.lineWidth=12;g.shadowBlur=14;g.strokeText(Math.round(v)+'%',962,Y);g.fillStyle=v>45?'#fff6e2':c;g.fillText(Math.round(v)+'%',962,Y);g.restore();
  g.fontKerning='none';parole(g,t,BAR,L,{font:'Alfa',colori:C,inclina:0});
}
