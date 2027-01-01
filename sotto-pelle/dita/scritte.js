// Parole in Black Han Sans; in alto il sonar che gira e il contatore dei crac
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fbfaf0','#10404a'],o:['#ffb52e','#874200'],t:['#3df2dc','#00645c'],r:['#ff5238','#7f120a']};
export const L=[
 {a:.08,f:3.1,y:215,via:'esplode',r:[[['w','COSA SUCCEDE SE TI',110,'lato',.08]],[['o','SCROCCHI LE DITA?',170,'sbatte',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'crolla',r:[[['w','IL CRAC? NON SONO',120,'cade',4.1]],[['r','LE OSSA.',210,'sbatte',4.625]]]},
 {a:6.1,f:7.88,y:1290,via:'risucchio',r:[[['w','TRA UN OSSO E L’ALTRO',112,'lato',6.1]],[['t','SCORRE UN LIQUIDO.',165,'sale',6.5]]]},
 {a:8.1,f:9.88,y:1290,via:'esplode',r:[[['w','TIRI, E LA PRESSIONE',115,'cade',8.1]],[['o','CROLLA.',220,'sbatte',8.875]]]},
 {a:10.1,f:11.88,y:1290,via:'esplode',r:[[['w','CRAC:',170,'sbatte',10.5]],[['t','SI APRE UNA BOLLA.',165,'scoppia',10.75]]]},
 {a:12.1,f:13.88,y:1290,via:'vola',r:[[['w','PER RIFARLO ASPETTI',115,'lato',12.1]],[['o','ANCHE 20 MINUTI.',165,'gira',12.5]]]},
 {a:14.1,f:15.8,y:1310,via:'crolla',r:[[['w','UN MEDICO L’HA FATTO',112,'cade',14.1]],[['o','PER 50 ANNI.',185,'sbatte',14.75]]]},
 {a:15.9,f:16.95,y:1310,via:'esplode',r:[[['t','ARTRITE: ZERO.',170,'sbatte',15.9]]]},
 {a:17.1,f:18.88,y:1290,via:'crolla',r:[[['w','SE GONFIA O FA MALE,',115,'lato',17.1]],[['r','FATTI VEDERE.',170,'sbatte',17.625]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','CHI TI STA VICINO',120,'cade',19.1]],[['o','SOFFRE DAVVERO.',170,'trema',19.5]]]},
 {a:21.15,f:22.9,y:215,via:'esplode',r:[[['w','NON ROVINI',135,'cade',21.15]],[['o','LE DITA.',210,'sbatte',21.5]]]},
 {a:22.95,f:24.95,y:215,via:'crolla',r:[[['w','ROVINI',135,'cade',22.95]],[['r','LE AMICIZIE.',185,'sbatte',23.25]]]},
];
const CR=[1.25,1.75,2.25,10.5,23];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;g.save();g.globalAlpha=al;g.textBaseline='middle';g.fontKerning='none';g.lineJoin='round';
  const S='rgba(2,16,20,.95)',x=132,a=t*3.4;g.fillStyle=S;g.beginPath();g.arc(x,Y,72,0,7);g.fill();g.strokeStyle='#3df2dc';g.lineWidth=4;for(const r of [64,42,20]){g.globalAlpha=al*(r==64?1:.45);g.beginPath();g.arc(x,Y,r,0,7);g.stroke()}g.globalAlpha=al;for(let i=0;i<22;i++){g.fillStyle=`rgba(61,242,220,${.42*(1-i/22)})`;g.beginPath();g.moveTo(x,Y);g.arc(x,Y,63,a-i*.05-.05,a-i*.05);g.fill()}[[30,-22],[-26,30],[-36,-18]].forEach(([X,y],i)=>{const d=((a-Math.atan2(y,X))%6.283+6.283)%6.283;g.fillStyle=`rgba(255,181,46,${Math.exp(-d*.6)})`;g.beginPath();g.arc(x+X,Y+y,7,0,7);g.fill()});
  const n=CR.filter(q=>b>=q).length,u=Math.max(0,...CR.map(q=>b>=q?Math.exp(-(b-q)*8):0)),w=(s,X,y,z,k,f=800,al_='left')=>{g.textAlign=al_;g.font=`800 ${z}px Oxan`;g.strokeStyle=S;g.lineWidth=z*.22;g.strokeText(s,X,y);g.fillStyle=k;g.fillText(s,X,y)};
  w('PROFONDITÀ',230,Y-30,32,'#9fe9e2');w(String(Math.round(b<4||b>21?0:mix(0,300,ss(4,8,b))-mix(0,300,ss(17,20.8,b))))+' M',230,Y+18,58,'#fbfaf0');w('CRAC',960,Y-30,32,'#9fe9e2',800,'right');w('×'+n,960,Y+18,58*(1+.5*u),u>.1?'#ffb52e':'#fbfaf0',800,'right');
  parole(g,t,BAR,L,{font:'BHan',colori:C,inclina:-.05});g.restore();
}
