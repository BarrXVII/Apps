// Parole in Bangers; in alto una fila di palloncini che si sgonfiano e scoppiano uno a uno, e l'aria che resta
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f4faff','#1e2f66'],c:['#5fd0ff','#0d4a86'],r:['#ff6a62','#84131a'],g:['#ffd23a','#8a5200'],v:['#6dff8e','#0c6a34']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA IL GAS',104,'lato',.08]],[['w','DEI',92,'cade',.375],['g','PALLONCINI?',168,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','ESCE A CIRCA',110,'cade',4.1]],[['c','−40 GRADI.',185,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'risucchio',r:[[['w','AL CERVELLO',115,'cade',6.1]],[['c','MANCA L’ARIA.',165,'trema',6.5]]]},
 {a:8.1,f:9.88,y:1290,via:'crolla',r:[[['w','DURA POCHI',115,'lato',8.1]],[['g','MINUTI.',190,'sbatte',8.5]]]},
 {a:10.1,f:11.9,y:1290,via:'crolla',r:[[['w','PUOI SVENIRE',125,'trema',10.1]],[['r','E CADERE.',180,'sbatte',11]]]},
 {a:12.1,f:13.9,y:1290,via:'risucchio',r:[[['w','SPEGNE LA',115,'cade',12.1]],[['v','VITAMINA B12.',165,'sbatte',12.5]]]},
 {a:14.1,f:15.7,y:1290,via:'crolla',r:[[['w','SENZA, I NERVI',115,'lato',14.1]],[['g','SI SCOPRONO.',170,'trema',14.625]]]},
 {a:15.85,f:16.9,y:1290,via:'esplode',r:[[['r','CORTO',180,'sbatte',15.875]],[['w','CIRCUITO.',150,'sbatte',16.125]]]},
 {a:17.1,f:18.88,y:1260,via:'vola',r:[[['r','FORMICOLII',165,'trema',17.1]],[['w','A MANI E PIEDI.',120,'sale',17.625]]]},
 {a:19.1,f:20.88,y:1260,via:'crolla',r:[[['w','GLI INTEGRATORI',115,'lato',19.1]],[['c','NON TI SALVANO.',150,'sbatte',19.5]]]},
 {a:21.15,f:22.85,y:215,via:'esplode',r:[[['g','TU RIDI.',200,'scoppia',21.25]]]},
 {a:23,f:24.95,y:215,via:'crolla',r:[[['w','I NERVI',140,'cade',23]],[['r','NO.',230,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,SC=[5.9,7.9,9.9,11.1,13.5,15.875,18.9,23.1],COL=['#ff6a62','#5fd0ff','#ffd23a'];
  g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';
  SC.forEach((q,k)=>{const x=92+k*72,f=(b-q)*BAR,c=COL[k%3];if(f<0){const so=ss(q-1,q,b),y=Y+Math.sin(t*3+k)*4,r=27*(1+.10*so*Math.abs(Math.sin(t*22))+.05*p);g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;g.strokeStyle='rgba(10,14,36,.95)';g.lineWidth=9;g.fillStyle=c;g.beginPath();g.ellipse(x,y-6,r*.86,r,0,0,7);g.stroke();g.fill();g.shadowBlur=0;g.beginPath();g.moveTo(x,y-6+r);g.lineTo(x-7,y+r+5);g.lineTo(x+7,y+r+5);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(x-8,y-15,5,8,.5,0,7);g.fill();g.strokeStyle='rgba(220,235,255,.7)';g.lineWidth=3;g.beginPath();g.moveTo(x,y+r+5);g.quadraticCurveTo(x+6*Math.sin(t*4+k),y+r+14,x,y+r+22);g.stroke()}
    else if(f<.45){g.strokeStyle=c;g.lineWidth=7*(1-f/.45);for(let a=0;a<9;a++){const w=a/9*6.283,r0=14+120*f,r1=r0+26*(1-f);g.beginPath();g.moveTo(x+Math.cos(w)*r0,Y-6+Math.sin(w)*r0);g.lineTo(x+Math.cos(w)*r1,Y-6+Math.sin(w)*r1);g.stroke()}}
    else{g.strokeStyle='rgba(150,165,205,.45)';g.lineWidth=5;g.beginPath();g.moveTo(x-9,Y-15);g.lineTo(x+9,Y+3);g.moveTo(x+9,Y-15);g.lineTo(x-9,Y+3);g.stroke()}});
  const n=SC.filter(q=>b<q).length,c=n>5?'#6dff8e':n>2?'#ffd23a':'#ff6a62',scr=(u,x,y,s,k)=>{g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;g.textAlign='right';g.font=`400 ${s}px Pixel`;g.strokeStyle='rgba(10,14,36,.95)';g.lineWidth=s*.35;g.strokeText(u,x,y);g.fillStyle=k;g.fillText(u,x,y)};scr('ARIA',960,Y-22,26,'#f4faff');scr('x'+n,960,Y+20,46,c);g.restore();
  parole(g,t,BAR,L,{font:'Bangers',colori:C,inclina:-.05});
}
