// Parole in Luckiest Guy; in alto una chat: il contatto misterioso e il suo stato, che decide l'umore
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff3f2','#5c0f2c'],r:['#ff4a66','#7a0620'],f:['#ff7ab8','#82124c'],o:['#ffc94f','#8a4a00'],t:['#4fe3dc','#0b5a5c']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA',110,'lato',.08]],[['r','INNAMORARTI?',150,'scoppia',.375]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['w','SI VEDE NELLE',100,'cade',4.1]],[['t','SCANSIONI.',165,'sbatte',4.5]]]},
 {a:6.1,f:7.88,y:1290,via:'esplode',r:[[['w','IL CERVELLO FA',95,'cade',6.1]],[['o','DOPAMINA.',175,'sbatte',6.5]]]},
 {a:8.1,f:9.9,y:1250,via:'risucchio',r:[[['w','NON È SOLO',95,'cade',8.1]],[['w','UN’EMOZIONE.',105,'lato',8.45]],[['r','È UNA SPINTA.',140,'sbatte',8.875]]]},
 {a:10.1,f:11.88,y:1290,via:'vola',r:[[['f','LE FARFALLE?',130,'sale',10.1]],[['t','ADRENALINA.',155,'sbatte',10.875]]]},
 {a:12.1,f:13.9,y:1270,via:'esplode',r:[[['w','LE',100,'cade',12.1],['r','RED FLAG?',140,'sbatte',12.25]],[['f','NON LE VEDI.',140,'scoppia',12.9]]]},
 {a:14.1,f:15.75,y:1290,via:'crolla',r:[[['w','E SE',120,'lato',14.1]],[['w','TI LASCIA?',140,'cade',14.5]]]},
 {a:15.85,f:16.9,y:1260,via:'esplode',r:[[['r','FA MALE',170,'sbatte',15.875]],[['w','COME UNA BOTTA.',100,'trema',16.15]]]},
 {a:17.1,f:18.88,y:1270,via:'risucchio',r:[[['w','E CI PENSI',110,'cade',17.1]],[['f','ANCORA.',140,'scoppia',17.5]],[['f','E ANCORA.',140,'scoppia',18]]]},
 {a:19.1,f:20.88,y:1270,via:'vola',r:[[['w','MA DOPO',100,'cade',19.1],['o','21 ANNI',140,'sbatte',19.5]],[['w','PUÒ ESSERE',95,'lato',19.8]],[['o','ACCESO.',150,'sale',20]]]},
 {a:21.15,f:22.7,y:215,via:'crolla',r:[[['w','NON È',110,'cade',21.15]],[['f','MAGIA.',170,'scoppia',21.5]]]},
 {a:23.7,f:24.95,y:215,via:'esplode',r:[[['w','SEI IN',110,'lato',23.7]],[['r','TILT.',190,'trema',23.875]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150;
  const S=[[0,'offline',0],[1.25,'online',1],[2.2,'sta scrivendo',2],[4,'online',1],[6,'sta scrivendo',2],[10,'ti ha messo like',3],[12,'online',1],[14,'sta scrivendo',2],[15.875,'ti ha bloccato',4],[17,'offline',0],[19.5,'online da 21 anni',3],[21,'sta scrivendo',2],[23.35,'visualizzato',4],[25,'',0]];let i=0;while(i<S.length-2&&S[i+1][0]<=b)i++;const [b0,tx,k]=S[i],n=Math.exp(-(b-b0)*BAR*7),col=['#9a8a96','#58e6a0','#ff9ac8','#ffc94f','#ff4a66'][k];
  g.save();g.globalAlpha=al;g.lineJoin='round';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;const X=112,R=48*(1+.18*n);
  const gr=g.createLinearGradient(X-R,Y-R,X+R,Y+R);gr.addColorStop(0,'#ff5d8f');gr.addColorStop(1,'#8a1a5c');g.fillStyle=gr;g.beginPath();g.arc(X,Y,R,0,7);g.fill();g.shadowBlur=0;g.fillStyle='#fff3f2';g.save();g.translate(X,Y+4);const q=1+.16*p;g.scale(q,q);g.beginPath();g.moveTo(0,22);g.bezierCurveTo(-40,-6,-22,-32,0,-12);g.bezierCurveTo(22,-32,40,-6,0,22);g.fill();g.restore();
  g.fillStyle='#180810';g.beginPath();g.arc(X+36,Y+34,17,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(X+36,Y+34,11*(1+.4*n),0,7);g.fill();
  const scr=(u,x,y,s,c,f)=>{g.shadowBlur=12;g.textAlign='left';g.font=`400 ${s}px ${f}`;g.strokeStyle='rgba(24,8,16,.95)';g.lineWidth=s*.2;g.strokeText(u,x,y);g.fillStyle=c;g.fillText(u,x,y)};scr('LA TUA CRUSH',186,Y-22,56,'#fff3f2','Passion1');const sh=k==4?Math.sin(t*70)*7*n:0;scr(tx,186+sh,Y+28,50,col,'Passion1');
  if(k==2){const w=g.measureText(tx).width;for(let j=0;j<3;j++){g.fillStyle=col;g.beginPath();g.arc(208+w+j*26,Y+32-11*Math.max(0,Math.sin(t*11-j*.9)),8,0,7);g.fill()}}
  // spunte di lettura
  const sp=k==4?'#4fb8ff':k?'#cdbcc6':'#6a5a66';g.strokeStyle=sp;g.lineWidth=9;g.lineCap='round';for(let j=0;j<2;j++){const x=880+j*26;g.beginPath();g.moveTo(x,Y+2);g.lineTo(x+14,Y+18);g.lineTo(x+44,Y-18);g.stroke()}g.restore();
  parole(g,t,BAR,L,{font:'Lucky',colori:C,inclina:-.05});
}
