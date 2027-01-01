// Parole in Rubik Wet Paint; in alto una fila di brufoli che si infiamma, e le facce cambiano
import {mix,ss,cl,hash} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff7ee','#4a1e5e'],r:['#ff4250','#7c0a1a'],g:['#ffdc46','#8a5600'],l:['#b4f53c','#3c6a00'],v:['#c48cff','#44188a']};
export const L=[
 {a:.08,f:3.1,y:215,via:'crolla',r:[[['w','COSA SUCCEDE SE',115,'lato',.08]],[['g','SCHIACCI UN BRUFOLO?',170,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','È UN PORO',140,'cade',4.1]],[['r','TAPPATO.',200,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'risucchio',r:[[['w','DENTRO: GRASSO,',125,'cade',6.1]],[['l','PELLE MORTA, BATTERI.',150,'scoppia',6.5]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','SCHIACCI: UN PO’ ESCE,',112,'lato',8.1]],[['g','UN PO’ VA GIÙ.',170,'sbatte',8.75]]]},
 {a:10.1,f:11.88,y:1290,via:'crolla',r:[[['w','I BATTERI FINISCONO',112,'cade',10.1]],[['v','PIÙ IN FONDO.',175,'sale',10.5]]]},
 {a:12.1,f:13.88,y:1290,via:'vola',r:[[['w','E L’INFIAMMAZIONE',120,'lato',12.1]],[['r','CRESCE.',200,'trema',12.5]]]},
 {a:14.1,f:15.8,y:1310,via:'risucchio',r:[[['w','UN SECONDO',140,'cade',14.1]],[['g','DI SODDISFAZIONE…',155,'sale',14.5]]]},
 {a:15.95,f:16.95,y:1310,via:'crolla',r:[[['r','PUÒ RESTARE IL SEGNO.',165,'sbatte',15.95]]]},
 {a:17.1,f:18.88,y:1290,via:'esplode',r:[[['w','TRA NASO E BOCCA',120,'cade',17.1]],[['r','ANCORA PEGGIO.',165,'trema',17.625]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','MANI GIÙ.',150,'cade',19.1]],[['l','LASCIALO GUARIRE.',160,'sbatte',19.625]]]},
 {a:21.15,f:22.9,y:215,via:'esplode',r:[[['w','TU',130,'cade',21.15]],[['g','SCHIACCI.',200,'sbatte',21.5]]]},
 {a:22.95,f:24.95,y:215,via:'crolla',r:[[['w','LUI',130,'cade',22.95]],[['r','SCAVA.',220,'trema',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=148,S='rgba(24,6,34,.95)';g.save();g.globalAlpha=al;g.textBaseline='middle';g.fontKerning='none';g.lineJoin='round';
  const n=b<1.75?1:b<4?2:b<8.75?2:b<10.5?3:b<12.5?4:b<16?mix(4,8,cl((b-12.5)/3)):b<19.625?8:b<21?mix(8,3,cl((b-19.625)/1.2)):b<23?3:8;
  for(let i=0;i<8;i++){const k=cl(n-i),x=92+i*78,y=Y+14*Math.sin(i*1.3)*.4,r=24+6*k+3*p*k,j=k>.5?Math.sin(t*40+i)*1.6:0;g.fillStyle=S;g.beginPath();g.arc(x+j,y,r+7,0,7);g.fill();g.fillStyle=k>.5?'#ff4250':'#f0b394';g.beginPath();g.arc(x+j,y,r,0,7);g.fill();if(k>.5){g.fillStyle='#fff2a8';g.beginPath();g.arc(x+j,y-r*.42,r*.34,0,7);g.fill()}g.strokeStyle='#3a0a1a';g.fillStyle='#3a0a1a';g.lineWidth=4;g.lineCap='round';for(const e of [-1,1]){g.beginPath();if(k>.5){g.moveTo(x+j+e*13,y-1);g.lineTo(x+j+e*4,y+4);g.stroke();g.beginPath()}g.arc(x+j+e*8,y+6,3,0,7);g.fill()}g.beginPath();k>.5?g.arc(x+j,y+21,7,Math.PI*1.15,Math.PI*1.85):g.arc(x,y+8,8,.3,Math.PI-.3);g.stroke()}
  const m=Math.ceil(n),c=m>5?'#ff4250':m>2?'#ffdc46':'#b4f53c';g.textAlign='right';const w=(u,y,z,k)=>{g.font=`800 ${z}px Snig`;g.strokeStyle=S;g.lineWidth=z*.24;g.strokeText(u,968,y);g.fillStyle=k;g.fillText(u,968,y)};w(m>5?'PEGGIO':m>2?'ROSSO':'CALMO',Y-16,54,c);w('PELLE',Y+30,34,'#fff7ee');
  parole(g,t,BAR,L,{font:'Wet',colori:C,inclina:-.03});g.restore();
}
