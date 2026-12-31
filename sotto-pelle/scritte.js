// Scritte: parole libere in rilievo, senza riquadri. Coordinate su 1080x1920, fuori dai pulsanti dell'app.
import {parole,occhi} from './testi.js';
import {BAR} from './scene.js';
const C={w:['#f6f6ff','#39406a'],c:['#5cc4ff','#0a4a9a'],o:['#ff9a34','#8f3600'],y:['#ffd23e','#9a5a00'],r:['#ff5050','#7d0716']};
export const L=[
 {a:.12,f:3.42,y:215,via:'esplode',r:[[['w','PERCHÉ DA',118,'cade',.12],['o','UBRIACO',160,'sbatte',.25]],[['w','LA',118,'lato',.37],['c','SIGARETTA',160,'gira',.45]],[['w','È PIÙ',118,'sale',.62],['y','BUONA?',170,'scoppia',.75]]]},
 {a:4.12,f:4.98,y:215,via:'risucchio',r:[[['c','NICOTINA',240,'gira',4.12]]]},{a:5,f:5.95,y:215,via:'esplode',r:[[['r','NICOTINA',240,'trema',5]]]},
 {a:6.1,f:7.88,y:1150,via:'crolla',al:'s',r:[[['w','CHI FUMA LO DICE:',100,'lato',6.1]],[['o','BEVENDO',170,'cade',6.5]],[['w','È MOLTO',110,'sale',6.875],['y','PIÙ BUONA.',150,'sbatte',7]]]},
 {a:8.1,f:9.88,y:1150,via:'vola',al:'d',r:[[['c','NICOTINA:',150,'cade',8.1]],[['w','10-20',180,'sbatte',8.375],['w','SECONDI',110,'gira',8.5]],[['w','E ARRIVA AL',104,'lato',8.875],['y','CERVELLO.',150,'scoppia',9]]]},
 {a:10.1,f:11.88,y:1180,via:'esplode',r:[[['w','LÌ APRE LE',116,'sale',10.1],['c','PORTE',190,'sbatte',10.375]],[['y','RECETTORI NICOTINICI',104,'lato',10.75]]]},
 {a:12.1,f:13.88,y:1150,via:'crolla',al:'s',r:[[['w','SALE LA',116,'sale',12.1]],[['y','DOPAMINA,',190,'sale',12.25]],[['w','LA MOLECOLA DEL',100,'lato',12.75],['o','PREMIO.',140,'scoppia',13]]]},
 {a:14.1,f:15.88,y:1180,via:'risucchio',al:'d',r:[[['o','L’ALCOL',180,'cade',14.1],['w','SPINGE',116,'lato',14.375]],[['w','LO',116,'sbatte',14.625],['y','STESSO CIRCUITO.',140,'trema',14.75]]]},
 {a:16.1,f:17.72,y:1150,via:'vola',al:'s',r:[[['w','MA',116,'cade',16.1],['o','L’ALCOL',150,'cade',16.15],['w','CON IL',100,'sale',16.3],['y','GABA',150,'scoppia',16.375]],[['w','ADDORMENTA I',110,'lato',16.625]],[['r','FRENI.',210,'sbatte',16.875]]]},
 {a:17.8,f:18.9,y:1190,via:'crolla',r:[[['y','PIÙ VOGLIA,',150,'sale',17.8]],[['r','MENO FRENO.',170,'sbatte',18.125]]]},
 {a:19.25,f:20.95,y:215,via:'crolla',r:[[['w','NON È',140,'cade',19.25]],[['y','PIÙ BUONA.',190,'sbatte',19.5]]]},
 {a:21,f:22.95,y:215,via:'esplode',r:[[['w','SEI TU',170,'sbatte',21]],[['r','SENZA FRENI.',190,'trema',21.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);occhi(g,o,p,['210,245,255','60,170,255']);parole(g,t,BAR,L,{font:'Anton',colori:C,inclina:-.04})}
