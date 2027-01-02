// Parole piu' grandi e piu' centrali; la prima frase e' gia' intera al primo fotogramma
import {cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fbfaf0','#10404a'],o:['#ffb52e','#874200'],t:['#3df2dc','#00645c'],r:['#ff5238','#7f120a']};
export const L=[
 {a:-2,f:1.85,y:255,via:'esplode',r:[[['w','QUESTO CRAC',150,'cade',-2]],[['o','NON SONO LE OSSA.',200,'cade',-2]]]},
 {a:.25,f:.74,y:1240,x:330,via:'vola',r:[[['o','CRAC',190,'sbatte',.25]]]},
 {a:.75,f:1.24,y:1330,x:730,via:'vola',r:[[['t','CRAC',210,'sbatte',.75]]]},
 {a:1.25,f:1.9,y:1230,x:520,via:'esplode',r:[[['r','CRAC!',290,'trema',1.25]]]},
 {a:2.05,f:3.9,y:1180,via:'esplode',r:[[['w','TIRI, E LA PRESSIONE',120,'cade',2.05]],[['o','CROLLA.',230,'sbatte',2.875]]]},
 {a:4.05,f:5.9,y:1180,via:'esplode',r:[[['w','CRAC:',170,'sbatte',4.5]],[['t','SI APRE UNA BOLLA.',170,'scoppia',4.7]]]},
 {a:6.05,f:7.8,y:1200,via:'crolla',r:[[['w','UN MEDICO L’HA FATTO',118,'cade',6.05]],[['o','PER 50 ANNI.',200,'sbatte',6.625]]]},
 {a:7.875,f:8.95,y:1200,via:'esplode',r:[[['t','ARTRITE: ZERO.',190,'sbatte',7.875]]]},
 {a:9.05,f:10.9,y:1180,via:'vola',r:[[['w','CHI TI STA VICINO',125,'cade',9.05]],[['o','SOFFRE DAVVERO.',175,'trema',9.5]]]},
 {a:11.02,f:11.95,y:255,via:'esplode',r:[[['w','NON ROVINI',140,'cade',11.02]],[['t','LE DITA.',210,'sbatte',11.25]]]},
 {a:12,f:13.2,y:255,via:'esplode',r:[[['w','ROVINI',140,'sbatte',12]],[['o','LE AMICIZIE.',195,'sbatte',12.12]]]},
];
export function scritte(g,t,o){g.save();g.fontKerning='none';parole(g,t,BAR,L,{font:'BHan',colori:C,inclina:-.05});g.restore()}
