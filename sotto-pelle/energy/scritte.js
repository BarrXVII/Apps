// Parole in Black Ops One; in alto le luci di cambiata di un'auto da corsa e i giri del motore
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f6fff0','#20403a'],l:['#c6ff2e','#3f6a00'],o:['#ff9a2e','#7c2f00'],r:['#ff4a36','#740c06'],g:['#ffe65a','#7c5a00']};
export const L=[
 {a:.08,f:2.12,y:215,via:'esplode',r:[[['w','COSA TI FA UN',96,'lato',.08]],[['l','ENERGY',170,'sbatte',.375]],[['l','DRINK?',170,'sbatte',.7]]]},
 {a:4.1,f:5.88,y:1250,via:'crolla',r:[[['w','DENTRO UNA LATTINA',90,'cade',4.1]],[['w','DA',84,'lato',4.45],['l','MEZZO LITRO:',130,'sbatte',4.5]]]},
 {a:6.1,f:7.9,y:1300,via:'esplode',r:[[['w','FINO A',84,'cade',6.1],['l','11 ZOLLETTE',130,'lato',6.5]],[['w','DI ZUCCHERO.',120,'sbatte',7.45]]]},
 {a:8.1,f:9.88,y:1260,via:'vola',r:[[['w','E',84,'cade',8.1],['g','160 MG',170,'sbatte',8.75]],[['w','DI CAFFEINA.',120,'sale',9]]]},
 {a:10.1,f:11.88,y:1280,via:'esplode',r:[[['w','LA PRESSIONE',110,'lato',10.1]],[['o','SALE.',180,'trema',10.5]]]},
 {a:12.1,f:13.88,y:1230,via:'crolla',r:[[['w','E CAMBIA IL SEGNALE',84,'cade',12.1]],[['l','ELETTRICO',140,'lato',12.5]],[['w','DEL',90,'sale',12.85],['r','CUORE.',150,'trema',13]]]},
 {a:14.1,f:15.45,y:1290,via:'vola',r:[[['w','LO ZUCCHERO',100,'cade',14.1]],[['w','TI PORTA',90,'lato',14.5],['l','SU.',170,'sale',14.75]]]},
 {a:15.6,f:16.85,y:1290,via:'risucchio',r:[[['w','POI TI',100,'cade',15.6]],[['r','MOLLA.',190,'sbatte',15.875]]]},
 {a:17.1,f:18.88,y:1330,via:'crolla',r:[[['w','IL CONTO',110,'lato',17.1]],[['w','LO PAGHI',90,'cade',17.5]],[['g','IN SONNO.',150,'sbatte',17.875]]]},
 {a:19.1,f:20.88,y:1260,via:'esplode',r:[[['w','SE PESI',90,'cade',19.1],['o','50 KG',130,'lato',19.375]],[['w','UNA È GIÀ',110,'sale',19.625]],[['r','TROPPA.',170,'sbatte',19.9]]]},
 {a:21.15,f:22.55,y:215,via:'crolla',r:[[['w','NON TI DÀ',110,'cade',21.15]],[['l','ENERGIA.',160,'sbatte',21.5]]]},
 {a:22.75,f:24.95,y:215,via:'vola',r:[[['w','TE LA',110,'lato',22.75]],[['r','PRESTA.',170,'sbatte',23]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;
  const K=[[0,.07],[1.2,.09],[2.25,.12],[2.4,.62],[4,.58],[6,.66],[8,.74],[8.75,.76],[8.9,.90],[12,.95],[14,.90],[15.4,1],[16.4,.34],[17,.26],[19,.20],[21,.55],[22.1,.50],[22.7,.10],[25,.02]];let i=0;while(i<K.length-2&&K[i+1][0]<=b)i++;const v=cl(mix(K[i][1],K[i+1][1],cl((b-K[i][0])/(K[i+1][0]-K[i][0])))+.035*p*(b>2.3&&b<22.2?1:.15)),N=16,n=v*N;
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=12;
  for(let k=0;k<N;k++){const x=62+k*33,h=26+k*2.3,on=k<n,c=k<8?'#c6ff2e':k<12?'#ffe65a':'#ff4a36',lam=v>.93&&k>=12&&Math.sin(t*45)<0;g.beginPath();g.moveTo(x+7,Y-h/2);g.lineTo(x+29,Y-h/2);g.lineTo(x+22,Y+h/2);g.lineTo(x,Y+h/2);g.closePath();g.lineWidth=9;g.strokeStyle='rgba(4,12,12,.95)';g.stroke();g.fillStyle=on&&!lam?c:'#22302e';g.fill()}
  const s=(Math.round(v*90)*100).toLocaleString('it-IT').replace(/^(\d)(\d{3})$/,'$1.$2'),scr=(u,x,q,k,y=Y)=>{g.textAlign='right';g.font=`400 ${q}px Racing`;g.strokeStyle='rgba(4,12,12,.95)';g.lineWidth=q*.2;g.strokeText(u,x,y);g.fillStyle=k;g.fillText(u,x,y)};scr(s,838,72,v>.75?'#ff6a50':'#f6fff0',Y+4);scr('GIRI',958,46,'#c6ff2e',Y+6);g.restore();
  parole(g,t,BAR,L,{font:'BlackOps',colori:C,inclina:-.06});
}
