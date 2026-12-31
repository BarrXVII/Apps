// Parole in Ultra; in alto una riga d'inchiostro che si disegna e il conto dei colpi d'ago (3.000 al minuto) in tempo reale
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR,DURATA} from './scene.js';
const C={w:['#fff3e8','#571a38'],i:['#7d9bff','#1a1f86'],m:['#ff5c93','#7c0c3a'],t:['#4df0de','#07615c'],c:['#ffd27a','#8a4a10']};
export const L=[
 {a:.08,f:3.2,y:215,via:'risucchio',r:[[['w','COSA TI FA UN',96,'lato',.08]],[['m','TATUAGGIO?',150,'sbatte',.5]]]},
 {a:4.1,f:5.9,y:1240,via:'esplode',r:[[['w','FINO A',88,'cade',4.1],['t','3.000',150,'sbatte',4.5]],[['w','COLPI AL MINUTO',96,'trema',4.75]]]},
 {a:6.1,f:7.88,y:1200,via:'crolla',r:[[['w','L’INCHIOSTRO',110,'cade',6.1]],[['w','RESTA',84,'lato',6.625],['i','SOTTO',140,'sbatte',6.75]],[['w','LA PELLE.',110,'sale',7]]]},
 {a:8.1,f:9.88,y:1240,via:'vola',r:[[['w','PER IL CORPO',92,'lato',8.1]],[['w','È UN',84,'cade',8.5],['m','INVASORE.',140,'sbatte',8.75]]]},
 {a:10.1,f:11.88,y:1220,via:'risucchio',r:[[['w','LE CELLULE',92,'cade',10.1]],[['t','SPAZZINO',140,'sbatte',10.5]],[['w','SE LO MANGIANO.',96,'sale',10.875]]]},
 {a:12.1,f:13.88,y:1230,via:'crolla',r:[[['w','MA NON LO',92,'lato',12.1]],[['m','DIGERISCONO.',140,'trema',12.375]],[['w','E RESTANO LÌ.',96,'cade',13]]]},
 {a:14.1,f:15.75,y:1230,via:'esplode',r:[[['w','UNA',96,'cade',14.1],['m','MUORE,',140,'sbatte',14.5]],[['w','UN’ALTRA',92,'lato',14.75],['t','RIMANGIA.',120,'sale',14.95]]]},
 {a:15.85,f:16.9,y:1230,via:'risucchio',r:[[['w','ECCO PERCHÉ',92,'cade',15.85]],[['i','NON VA VIA.',140,'sbatte',16.125]]]},
 {a:17.1,f:18.85,y:1250,via:'vola',r:[[['w','UN PO’ VIAGGIA',92,'lato',17.1]],[['w','FINO AI',84,'cade',17.5],['t','LINFONODI.',130,'sbatte',17.75]]]},
 {a:19.1,f:20.88,y:1270,via:'esplode',r:[[['w','IL',92,'cade',19.1],['t','LASER',150,'sbatte',19.5]],[['w','LO',84,'sale',19.95],['m','FRANTUMA.',130,'scoppia',20.05]]]},
 {a:21.25,f:22.8,y:215,via:'crolla',r:[[['w','NON È SOLO',96,'cade',21.25]],[['c','UN DISEGNO.',140,'sbatte',21.5]]]},
 {a:22.9,f:24.95,y:215,via:'esplode',r:[[['w','È UNA',96,'lato',22.9]],[['m','BATTAGLIA.',150,'sbatte',23.125]]]},
];
export function scritte(g,t,o){const b=t/BAR,al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,f=t/DURATA;g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;
  const F=u=>[62+u*470,Y+Math.sin(u*15)*17*Math.sin(u*Math.PI)-(u>.42&&u<.58?Math.sin((u-.42)/.16*Math.PI)*22:0)];const tr=(m,w,c)=>{g.beginPath();for(let i=0;i<=120*m;i++){const q=F(i/120);i?g.lineTo(...q):g.moveTo(...q)}g.strokeStyle=c;g.lineWidth=w;g.stroke()};tr(1,18,'rgba(12,6,14,.85)');tr(1,6,'rgba(255,220,205,.35)');tr(f,13,'#7d9bff');tr(f,6,'#dfe6ff');
  const [x,y0]=F(f),y=y0-6*Math.abs(Math.sin(t*50));g.beginPath();g.moveTo(x,y);g.lineTo(x+15,y-46);g.lineTo(x+27,y-40);g.closePath();g.lineWidth=8;g.strokeStyle='rgba(12,6,14,.9)';g.stroke();g.fillStyle='#ff5c93';g.fill();
  const s=Math.floor(t*50).toLocaleString('it-IT').replace(/^(\d)(\d{3})$/,'$1.$2');g.textBaseline='middle';const scr=(u,X,q,k,a)=>{g.textAlign=a;g.font=`700 ${q}px Orbitron`;g.strokeStyle='rgba(12,6,14,.9)';g.lineWidth=q*.2;g.strokeText(u,X,Y+3);g.fillStyle=k;g.fillText(u,X,Y+3)};scr(s,780,58,'#fff3e8','right');scr('COLPI',966,38,'#ff5c93','right');g.restore();
  parole(g,t,BAR,L,{font:'Ultra',colori:C,inclina:-.04});
}
