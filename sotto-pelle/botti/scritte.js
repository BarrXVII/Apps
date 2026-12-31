// Scritte del video sui botti: Bowlby One che esplode a pezzi, quadro in alto con ora e decibel in VT323. Nessun riquadro.
import {cl,mix,ss,hash} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff6ea','#5a3b6e'],o:['#ffc62e','#a34300'],f:['#ff3d86','#7a0036'],g:['#7fe6ff','#0a4f8a'],s:['#8b8aa6','#2b2a45']};
export const L=[
 {a:.06,f:2.44,y:205,via:'crolla',r:[[['w','COSA FA UN',104,'cade',.06],['o','BOTTO',150,'sbatte',.25]],[['w','AL TUO',92,'lato',.5],['f','ORECCHIO?',136,'scoppia',.625]]]},
 {a:2.5,f:2.98,y:200,via:'esplode',r:[[['o','3',400,'sbatte',2.5]]]},{a:3,f:3.48,y:200,via:'esplode',r:[[['f','2',400,'sbatte',3]]]},{a:3.5,f:3.98,y:200,via:'esplode',r:[[['w','1',400,'trema',3.5]]]},
 {a:4.1,f:5.0,y:1180,via:'vola',al:'s',r:[[['w','DENTRO C’È',92,'lato',4.1]],[['o','POLVERE.',168,'cade',4.25]]]},
 {a:5.06,f:5.9,y:1180,via:'esplode',al:'d',r:[[['w','BASTA UNA',92,'gira',5.06]],[['f','SCINTILLA.',150,'scoppia',5.25]]]},
 {a:6,f:6.6,y:640,via:'esplode',r:[[['o','BUM',400,'trema',6]]]},
 {a:6.625,f:7.95,y:1130,via:'crolla',r:[[['f','150',250,'sbatte',6.625],['w','DECIBEL',120,'gira',6.75]],[['g','A UN METRO DA TE.',96,'lato',6.875]]]},
 {a:8.1,f:9.75,y:1150,via:'risucchio',r:[[['w','L’ONDA TI ENTRA',92,'sale',8.1]],[['w','DENTRO IN',92,'sale',8.375],['g','3',200,'sbatte',8.625]],[['g','MILLESIMI DI SECONDO.',90,'scoppia',8.75]]]},
 {a:10.1,f:11.85,y:1180,via:'esplode',al:'s',r:[[['w','IL TIMPANO',104,'cade',10.1]],[['w','PRENDE',104,'lato',10.375],['f','IL COLPO.',150,'trema',10.5]]]},
 {a:12.1,f:12.98,y:1190,via:'vola',al:'d',r:[[['w','LA TUA DIFESA',96,'gira',12.1]],[['g','NATURALE?',150,'sale',12.25]]]},
 {a:13.06,f:13.88,y:1200,via:'crolla',r:[[['w','ARRIVA',110,'sbatte',13.06]],[['f','TARDI.',210,'sbatte',13.25]]]},
 {a:14.1,f:15.42,y:1190,via:'vola',al:'s',r:[[['w','QUESTE CELLULE',92,'sale',14.1]],[['w','TI FANNO',92,'sale',14.375],['g','SENTIRE.',150,'cade',14.5]]]},
 {a:15.5,f:16.85,y:1210,via:'crolla',r:[[['f','SI SPEZZANO.',150,'trema',15.5]]]},
 {a:17.1,f:18.85,y:1190,via:'crolla',r:[[['w','E NON',110,'cade',17.1]],[['o','RICRESCONO.',150,'gira',17.375]]]},
 {a:19.75,f:20.85,y:1170,via:'risucchio',al:'d',r:[[['w','POI RESTA SOLO',90,'lato',19.75]],[['g','UN FISCHIO.',150,'sale',20.0]]]},
 {a:21.5,f:22.95,y:205,via:'crolla',r:[[['w','LA FESTA',116,'cade',21.5]],[['o','FINISCE.',160,'cade',21.875]]]},
 {a:23,f:24.95,y:205,via:'vola',r:[[['w','IL',116,'sbatte',23],['g','FISCHIO',160,'sbatte',23.125]],[['w','PUÒ',116,'sbatte',23.375],['f','RESTARE.',160,'sbatte',23.5]]]},
];
// ora: conto alla rovescia vero verso mezzanotte; decibel che inseguono la scena
const DB=[[0,72],[2.4,78],[3.9,84],[5.8,90],[6,152],[8,150],[10,148],[14,140],[15.5,146],[17,96],[19,60],[19.8,0],[25,0]];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);
  let i=0;while(i<DB.length-2&&DB[i+1][0]<=b)i++;const db=Math.max(0,mix(DB[i][1],DB[i+1][1],cl((b-DB[i][0])/(DB[i+1][0]-DB[i][0])))+(b<19.6?(hash(Math.floor(b*16))-.5)*5+p*3:0));
  const s=b<2.5?56+Math.floor(b/2.5):b<6?57+Math.min(2,Math.floor((b-2.5)*2)):0,ora=b<6?`23:59:${s}`:b<19?'00:00:00':b<21?'00:00:01':`00:0${Math.min(9,1+Math.floor((b-21)*1.2))}:14`;
  const al=ss(.02,.2,b)*(1-ss(24.85,25,b)),X=54,Y=150;g.save();g.globalAlpha=al;g.textBaseline='middle';g.lineJoin='round';const scr=(u,x,y,c,q)=>{g.font=`${q}px Pixel`;g.strokeStyle='rgba(6,4,16,.9)';g.lineWidth=q*.16;g.strokeText(u,x,y);g.fillStyle=c;g.fillText(u,x,y)};
  scr(ora,X,Y,b>=6&&b<7&&p>.4?'#ff3d86':'#fff6ea',84);const n=34,x0=390,w=430;for(let k=0;k<n;k++){const f=k/n,v=db/160,on=f<v,h=on?10+34*Math.pow(hash(k*3+Math.floor(b*16)*7),1)*(.4+f)*(v>.7?1:.6):5,c=f>.86?'#ff3d86':f>.6?'#ffc62e':'#7fe6ff';g.globalAlpha=al*(on?1:.35);g.fillStyle='rgba(6,4,16,.8)';g.fillRect(x0+k*w/n-2,Y-h/2-2,12,h+4);g.fillStyle=on?c:'#fff6ea';g.fillRect(x0+k*w/n,Y-h/2,8,h)}g.globalAlpha=al;
  scr(String(Math.round(db)).padStart(3,' ')+' dB',x0+w+20,Y,db>140?'#ff3d86':db>85?'#ffc62e':'#7fe6ff',62);g.restore();
  parole(g,t,BAR,L,{font:'Bowlby',colori:C});
}
