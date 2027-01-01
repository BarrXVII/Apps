// Parole in Titan One; in alto la manopola che gira dal caldo al gelo, con i gradi dell'acqua
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f2fbff','#1c3a66'],g:['#62ccff','#0a4a86'],c:['#ff6a4d','#7e1a0c'],a:['#ffb03a','#854000']};
export const L=[
 {a:.08,f:2.15,y:215,via:'esplode',r:[[['w','COSA TI FA UNA',92,'lato',.08]],[['g','DOCCIA',170,'cade',.375]],[['g','GELATA?',170,'cade',.7]]]},
 {a:4.1,f:5.85,y:1290,via:'esplode',r:[[['w','ACQUA',110,'cade',4.1]],[['g','SOTTO I 15°.',160,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1260,via:'risucchio',r:[[['w','IL RESPIRO',110,'cade',6.1]],[['c','PARTE DA SOLO.',140,'trema',6.5]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','IL CUORE',110,'lato',8.1]],[['c','ACCELERA.',170,'sbatte',8.5]]]},
 {a:10.1,f:11.9,y:1260,via:'crolla',r:[[['w','I VASI DELLA PELLE',90,'cade',10.1]],[['g','SI CHIUDONO.',140,'sbatte',10.625]]]},
 {a:12.1,f:13.88,y:1270,via:'vola',r:[[['w','IL CALDO',110,'cade',12.1]],[['w','SI RITIRA',95,'lato',12.5]],[['a','AL CENTRO.',150,'sale',12.875]]]},
 {a:14.1,f:15.5,y:1290,via:'vola',r:[[['w','LA',90,'cade',14.1],['a','NORADRENALINA',120,'lato',14.25]],[['w','DECOLLA:',110,'trema',14.875]]]},
 {a:15.6,f:16.9,y:1250,via:'esplode',r:[[['a','+530%',210,'sbatte',15.625]],[['w','IN UN’ORA A 14°',84,'sale',15.9]]]},
 {a:17.1,f:18.88,y:1270,via:'crolla',r:[[['w','TREMI PER',110,'trema',17.1]],[['c','SCALDARTI.',160,'trema',17.5]]]},
 {a:19.1,f:20.88,y:1270,via:'esplode',r:[[['w','SE LO RIFAI,',105,'cade',19.1]],[['w','IL CORPO',100,'lato',19.5]],[['a','SI ABITUA.',160,'sbatte',20]]]},
 {a:21.15,f:22.7,y:215,via:'crolla',r:[[['w','NON È SOLO',110,'cade',21.15]],[['g','CORAGGIO.',160,'sbatte',21.5]]]},
 {a:22.9,f:24.95,y:215,via:'esplode',r:[[['w','SEI IN',110,'lato',22.9]],[['c','ALLARME.',175,'trema',23.125]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,K=[[0,39],[1.15,39],[1.32,15],[4,14],[6,14],[14,14],[19,14],[20,12],[21,12],[25,12]];let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;const v=mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0]))),q=cl((39-v)/27);
  g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;const X=110,c=q<.4?'#ff6a4d':'#62ccff';
  g.fillStyle='rgba(6,14,28,.92)';g.beginPath();g.arc(X,Y,50,0,7);g.fill();g.shadowBlur=0;for(let k=0;k<2;k++){g.strokeStyle=k?'#62ccff':'#ff6a4d';g.lineWidth=9;g.beginPath();g.arc(X,Y,42,k?-1.35:-4.5,k?1.2:-1.8);g.stroke()}
  g.save();g.translate(X,Y);g.rotate(mix(-1.5,1.5,q)+.06*Math.sin(t*50)*(b>1.3?p:0));g.fillStyle='#f2fbff';g.beginPath();g.arc(0,0,25,0,7);g.fill();g.fillStyle='#1c3a66';g.beginPath();g.roundRect(-5,-24,10,26,5);g.fill();g.restore();
  const scr=(u,x,s,k,a)=>{g.shadowBlur=14;g.textAlign=a;g.font=`400 ${s}px Audiowide`;g.strokeStyle='rgba(6,14,28,.95)';g.lineWidth=s*.2;g.strokeText(u,x,Y+3);g.fillStyle=k;g.fillText(u,x,Y+3)};scr(Math.round(v)+'°',182,74,c,'left');scr(q<.4?'CALDA':'GELIDA',960,50,c,'right');
  // gocce tra i gradi e la scritta, che diventano cristalli
  for(let k=0;k<7;k++){const x=390+k*46,y=Y+Math.sin(t*6+k)*7;g.save();g.translate(x,y);g.globalAlpha=al*(.45+.55*Math.max(0,Math.sin(t*9-k)));g.strokeStyle=g.fillStyle=c;g.lineWidth=5;if(q<.4){g.beginPath();g.moveTo(0,-15);g.quadraticCurveTo(15,6,0,13);g.quadraticCurveTo(-15,6,0,-15);g.fill()}else{g.rotate(t+k);for(let a=0;a<3;a++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(-14,0);g.lineTo(14,0);g.stroke()}}g.restore()}g.restore();
  parole(g,t,BAR,L,{font:'Titan',colori:C,inclina:-.05});
}
