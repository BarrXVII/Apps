// Parole in Sigmar; in alto la colonnina della pressione che sale e il potassio che scende
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff4fa','#3a1230'],r:['#ff4f90','#7c0c3c'],m:['#62ffd8','#0b5c4c'],g:['#ffcf33','#855000'],a:['#62c4ff','#0e4480'],n:['#b9aec6','#2a2034']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA',92,'lato',.08]],[['w','LA',80,'cade',.375],['r','LIQUIRIZIA?',140,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'vola',r:[[['w','DENTRO C’È LA',88,'cade',4.1]],[['r','GLICIRRIZINA.',125,'gira',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'esplode',r:[[['w','SI FINGE',100,'cade',6.1]],[['g','UN ORMONE.',135,'sbatte',6.75]]]},
 {a:8.1,f:9.88,y:1290,via:'risucchio',r:[[['w','TRATTIENI',105,'lato',8.1]],[['a','ACQUA E SALE.',125,'sale',8.5]]]},
 {a:10.1,f:11.88,y:1290,via:'esplode',r:[[['w','LA PRESSIONE',98,'cade',10.1]],[['r','SALE.',185,'trema',10.75]]]},
 {a:12.1,f:13.88,y:1290,via:'crolla',r:[[['w','E PERDI',105,'lato',12.1]],[['g','POTASSIO.',145,'cade',12.5]]]},
 {a:14.1,f:15.75,y:1290,via:'crolla',r:[[['w','IL CUORE PUÒ',100,'cade',14.1]],[['m','PERDERE IL RITMO.',115,'trema',14.875]]]},
 {a:17.1,f:18.9,y:1230,via:'esplode',r:[[['w','DOPO I 40 ANNI RISCHI CON',72,'cade',17.1]],[['r','57 G AL GIORNO',110,'sbatte',17.5]],[['w','PER 2 SETTIMANE.',90,'sbatte',18.5]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','SE SMETTI, DI SOLITO',80,'lato',19.1]],[['m','TORNA TUTTO OK.',112,'sale',19.625]]]},
 {a:21.15,f:22.85,y:215,via:'esplode',r:[[['r','DOLCE FUORI.',140,'scoppia',21.25]]]},
 {a:23,f:24.95,y:215,via:'crolla',r:[[['n','NERA',140,'cade',23]],[['n','DENTRO.',150,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,bez=(K)=>{let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;return mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0])))};
  const pr=bez([[0,118],[4,120],[8,126],[10,138],[12,164],[14,168],[17,176],[19,178],[20.8,134],[25,126]]),k=bez([[0,1],[6,1],[8,.94],[12,.80],[13.6,.30],[15.8,.16],[19,.16],[20.8,.78],[25,.9]]);
  g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';g.fontKerning='none';const S='rgba(26,6,20,.95)',c=pr>155?'#ff4f90':pr>132?'#ffcf33':'#62ffd8',t_=(u,x,y,s,f,al_='left')=>{g.textAlign=al_;g.font=`400 ${s}px Bebas`;g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;g.strokeStyle=S;g.lineWidth=s*.22;g.strokeText(u,x,y);g.shadowBlur=0;g.fillStyle=f;g.fillText(u,x,y)};
  // colonnina orizzontale con tacche
  const x0=66,x1=470,q=cl((pr-90)/100);g.strokeStyle=S;g.lineWidth=36;g.beginPath();g.moveTo(x0+10,Y+14);g.lineTo(x1,Y+14);g.stroke();g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=20;g.beginPath();g.moveTo(x0+10,Y+14);g.lineTo(x1,Y+14);g.stroke();g.strokeStyle=c;g.beginPath();g.moveTo(x0+10,Y+14);g.lineTo(mix(x0+10,x1,q)+4*p,Y+14);g.stroke();g.fillStyle=c;g.beginPath();g.arc(x0+10,Y+14,17+2*p,0,7);g.fill();g.strokeStyle='rgba(255,244,250,.75)';g.lineWidth=3;for(let i=1;i<10;i++){const x=mix(x0+10,x1,i/10);g.beginPath();g.moveTo(x,Y-8);g.lineTo(x,Y-(i%5?15:22));g.stroke()}
  t_('PRESSIONE',x0,Y-36,38,'#fff4fa');t_(pr>155?'ALTA':pr>132?'SALE':'OK',x1+4,Y-36,38,c,'right');
  // potassio: dieci tacche
  const X0=560;t_('POTASSIO',X0,Y-36,38,'#fff4fa');t_(k<.35?'BASSO':k<.7?'CALA':'OK',960,Y-36,38,k<.35?'#ff4f90':k<.7?'#ffcf33':'#62ffd8','right');for(let i=0;i<10;i++){const on=i/10<k,x=X0+i*40.5;g.fillStyle=S;g.fillRect(x-4,Y-8,38,44);g.fillStyle=on?(k<.35&&Math.sin(t*30)>0?'#ff4f90':'#ffcf33'):'rgba(255,255,255,.14)';g.fillRect(x,Y-3,30,34)}
  parole(g,t,BAR,L,{font:'Sigmar',colori:C,inclina:-.04});g.restore();
}
