// Parole libere in Chango; in alto un lettore video che rallenta fino a mettersi in pausa
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff8ea','#4a2f5c'],v:['#4dffa0','#0a6b3a'],a:['#ffa032','#94380a'],l:['#c79bff','#4f1f9a'],r:['#ff5348','#7c0d12']};
export const L=[
 {a:.08,f:3.3,y:215,via:'vola',r:[[['w','COSA TI FA',110,'gira',.08]],[['w','UNA',96,'sale',.375],['v','CANNA?',170,'sbatte',.5]]]},
 {a:4.1,f:4.98,y:215,via:'risucchio',r:[[['w','IL',100,'cade',4.1],['v','THC',230,'gira',4.125]]]},{a:5,f:5.95,y:215,via:'esplode',r:[[['w','È UNA',92,'cade',5]],[['l','CHIAVE FALSA.',140,'trema',5.125]]]},
 {a:6.1,f:7.85,y:1200,via:'risucchio',r:[[['w','APRE LE',92,'lato',6.1],['a','PORTE',150,'sbatte',6.5]],[['w','DEL TUO',92,'lato',6.75],['l','CERVELLO.',134,'sbatte',7]]]},
 {a:8.1,f:9.88,y:1230,via:'vola',r:[[['w','IL TEMPO',116,'cade',8.1]],[['a','RALLENTA.',160,'sale',8.75]]]},
 {a:10.1,f:11.88,y:1230,via:'crolla',al:'s',r:[[['w','I',92,'sale',10.1],['l','RICORDI',150,'gira',10.15]],[['w','NON SI',96,'lato',10.5],['a','SALVANO.',140,'scoppia',10.75]]]},
 {a:12.1,f:13.88,y:1260,via:'esplode',r:[[['w','E TI VIENE',96,'sale',12.1]],[['a','UNA FAME…',160,'scoppia',13.06]]]},
 {a:14.1,f:15.5,y:1200,via:'crolla',r:[[['w','FINO A',92,'cade',14.1],['a','25 ANNI',150,'sbatte',14.25]],[['w','IL CERVELLO È',92,'lato',14.625]],[['v','UN CANTIERE.',134,'sale',14.875]]]},
 {a:15.6,f:16.9,y:1230,via:'esplode',r:[[['w','LE CANNE',120,'sbatte',15.6],['w','POSSONO',84,'lato',15.75]],[['r','DISTURBARLO.',140,'trema',15.95]]]},
 {a:17.1,f:18.88,y:1230,via:'risucchio',r:[[['w','SU 10 CHE FUMANO,',92,'cade',17.1]],[['v','3 CI RESTANO',130,'sbatte',17.5]],[['v','SOTTO.',160,'cade',17.875]]]},
 {a:19.1,f:20.85,y:1240,via:'crolla',r:[[['w','E SE',92,'cade',19.1],['a','GUIDI,',140,'lato',19.2]],[['r','FRENI TARDI.',150,'sbatte',20.1]]]},
 {a:21.25,f:22.9,y:215,via:'vola',r:[[['w','NON TI',104,'cade',21.25]],[['v','RILASSA.',160,'sale',21.5]]]},
 {a:23,f:24.95,y:215,via:'risucchio',r:[[['w','TI METTE',104,'sbatte',23]],[['l','IN PAUSA.',170,'sbatte',23.25]]]},
];
const vel=b=>b<8?1:b<10?mix(1,.25,ss(8,9,b)):b<21?mix(.25,.9,ss(10,11,b)):mix(.9,0,ss(21.5,23,b));
export function scritte(g,t,o){const b=t/BAR,al=ss(.02,.2,b)*(1-ss(24.85,25,b)),Y=150;let s=0;const n=120;for(let i=0;i<n;i++)s+=vel(b*(i+.5)/n);s=s/n*b*BAR;const v=vel(b),pausa=v<.04;
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;const scr=(u,x,y,q,k,a='left')=>{g.textAlign=a;g.font=`700 ${q}px Spazio`;g.strokeStyle='rgba(10,6,20,.9)';g.lineWidth=q*.18;g.strokeText(u,x,y);g.fillStyle=k;g.fillText(u,x,y)};
  const c=pausa?'#c79bff':v<.5?'#ffa032':'#4dffa0';g.fillStyle=c;const X=62;if(pausa){if(Math.sin(t*9)>-.4){g.fillRect(X,Y-28,16,56);g.fillRect(X+28,Y-28,16,56)}}else{g.beginPath();g.moveTo(X,Y-30);g.lineTo(X+48,Y);g.lineTo(X,Y+30);g.closePath();g.fill()}
  const x0=140,w=440,f=cl(s/(25*BAR*.80));g.fillStyle='rgba(10,6,20,.85)';g.fillRect(x0-4,Y-11,w+8,22);g.fillStyle='rgba(255,248,234,.35)';g.fillRect(x0,Y-6,w,12);g.fillStyle=c;g.fillRect(x0,Y-6,w*f,12);g.beginPath();g.arc(x0+w*f,Y,17+4*Math.exp(-((b*4)%1)*5)*v,0,7);g.fill();
  scr(`0:${String(Math.floor(s)).padStart(2,'0')}`,612,Y+2,58,'#fff8ea');scr(pausa?'PAUSA':`x${v.toFixed(2)}`,966,Y+2,52,c,'right');g.restore();
  parole(g,t,BAR,L,{font:'Chango',colori:C,inclina:-.03});
}
