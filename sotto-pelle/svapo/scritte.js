// Parole in Bagel Fat One; in alto cinque frutti che uno alla volta perdono colore
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#fff6fd','#3d1f66'],r:['#ff4a78','#84082f'],m:['#4dffd8','#056a5a'],v:['#b98cff','#3d1390'],g:['#ffd84a','#8a5200'],k:['#b9b4c8','#3c3750']};
export const L=[
 {a:.08,f:3.1,y:215,via:'vola',r:[[['w','COSA TI FA',130,'lato',.08]],[['m','LO SV*PO?',215,'scoppia',.5]]]},
 {a:4.1,f:5.88,y:1290,via:'esplode',r:[[['r','SA DI FRAGOLA.',160,'cade',4.1]],[['w','DENTRO NO.',165,'sbatte',4.875]]]},
 {a:6.1,f:7.88,y:1290,via:'vola',r:[[['w','NON È VAPORE:',135,'lato',6.1]],[['v','È AEROSOL.',190,'sbatte',6.5]]]},
 {a:8.1,f:9.88,y:1290,via:'risucchio',r:[[['w','PARTICELLE MINUSCOLE,',115,'cade',8.1]],[['g','GIÙ NEI POLMONI.',160,'sale',8.625]]]},
 {a:10.1,f:11.88,y:1290,via:'crolla',r:[[['w','PUÒ PORTARE METALLI:',112,'lato',10.1]],[['m','NICHEL, STAGNO, PIOMBO.',150,'sbatte',10.625]]]},
 {a:12.1,f:13.88,y:1290,via:'vola',r:[[['w','CON N*COTINA',135,'cade',12.1]],[['r','IL CUORE CORRE.',165,'trema',12.5]]]},
 {a:14.1,f:15.8,y:1310,via:'risucchio',r:[[['w','VOLEVI SOLO',140,'lato',14.1]],[['m','PROVARE.',195,'sale',14.5]]]},
 {a:15.9,f:16.95,y:1310,via:'crolla',r:[[['r','TI HA PRESO.',195,'sbatte',15.9]]]},
 {a:17.1,f:18.88,y:1290,via:'esplode',r:[[['w','E TRA 30 ANNI?',145,'cade',17.1]],[['v','NON LO SA NESSUNO.',155,'gira',17.625]]]},
 {a:19.1,f:20.88,y:1290,via:'vola',r:[[['w','VUOI SMETTERE?',140,'lato',19.1]],[['g','800 554 088',190,'sbatte',19.625]]]},
 {a:21.15,f:22.9,y:215,via:'vola',r:[[['w','SA DI',130,'cade',21.15]],[['r','FRAGOLA.',210,'scoppia',21.5]]]},
 {a:22.95,f:24.95,y:215,via:'crolla',r:[[['w','NON È',135,'cade',22.95]],[['k','FRUTTA.',215,'sbatte',23.25]]]},
];
export function scritte(g,t,o){const b=t/BAR,p=Math.exp(-((b*4)%1)*5),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,S='rgba(14,5,34,.95)';g.save();g.globalAlpha=al;g.textBaseline='middle';g.fontKerning='none';g.lineJoin='round';g.lineCap='round';
  const Q=[4.875,8.625,10.625,12.5,15.9],n=Q.filter(q=>b>=q).length,gr=(c,k)=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),m=(v[0]*.3+v[1]*.6+v[2]*.1)*.55+30;return `rgb(${v.map(x=>mix(x,m,k)|0)})`};
  Q.forEach((q,i)=>{const k=cl((b-q)/.15),u=b>=q?Math.exp(-(b-q)*7):0,x=108+i*102,c=h=>gr(h,k);g.save();g.translate(x,Y+(k>=1?4:0));g.rotate((k?.16*(i%2?1:-1)*k:.08*Math.sin(t*3+i))+u*Math.sin(t*50)*.3);const s=1+.06*p*(1-k)+.5*u;g.scale(s,s);
    const F=()=>{if(i==0){g.fillStyle=c('#ff3a62');g.beginPath();g.moveTo(0,34);g.bezierCurveTo(-44,6,-36,-24,0,-16);g.bezierCurveTo(36,-24,44,6,0,34);g.fill();g.fillStyle=c('#ffd84a');for(const [a,d] of [[-12,-2],[12,-2],[0,8],[-7,18],[7,18]])g.fillRect(a-2,d-3,4,7);g.fillStyle=c('#3ed464');g.beginPath();g.moveTo(-20,-16);g.lineTo(-8,-22);g.lineTo(0,-34);g.lineTo(8,-22);g.lineTo(20,-16);g.lineTo(0,-10);g.fill()}
      else if(i==1){g.fillStyle=c('#ffd23a');g.beginPath();g.moveTo(-32,-14);g.quadraticCurveTo(-14,34,32,10);g.quadraticCurveTo(38,4,30,0);g.quadraticCurveTo(-4,10,-20,-22);g.fill();g.fillStyle=c('#7a4a10');g.fillRect(-32,-24,12,10)}
      else if(i==2){g.fillStyle=c('#ff4560');g.beginPath();g.arc(0,-10,38,.15,Math.PI-.15);g.fill();g.strokeStyle=c('#4ade70');g.lineWidth=8;g.beginPath();g.arc(0,-10,38,.15,Math.PI-.15);g.stroke();g.fillStyle=c('#2a0a18');for(const [a,d] of [[-16,2],[0,8],[16,2]]){g.beginPath();g.arc(a,d,3.5,0,7);g.fill()}}
      else if(i==3){g.fillStyle=c('#a868ff');for(const [a,d] of [[-17,-10],[0,-12],[17,-10],[-9,5],[9,5],[0,20]]){g.beginPath();g.arc(a,d,11.5,0,7);g.fill()}g.strokeStyle=c('#4ade70');g.lineWidth=6;g.beginPath();g.moveTo(0,-22);g.lineTo(6,-36);g.stroke()}
      else {g.fillStyle=c('#58c8ff');g.beginPath();g.arc(0,2,29,0,7);g.fill();g.fillStyle=c('#2a5ad0');g.beginPath();for(let a=0;a<10;a++){const r=a%2?6:13,w=a/10*6.283;g.lineTo(Math.cos(w)*r,-10+Math.sin(w)*r)}g.fill()}};
    g.shadowColor=S;g.shadowBlur=0;for(const [a,d] of [[5,0],[-5,0],[0,5],[0,-5]]){g.shadowOffsetX=a;g.shadowOffsetY=d;F()}g.shadowColor='transparent';F();g.restore()});
  const w=(u,y,z,k)=>{g.textAlign='right';g.font=`700 ${z}px Synco`;g.strokeStyle=S;g.lineWidth=z*.3;g.strokeText(u,964,y);g.fillStyle=k;g.fillText(u,964,y)};w('GUSTO',Y-24,30,'#fff6fd');w(Math.round(100*(1-n/5))+'%',Y+18,48,n>3?'#b9b4c8':n>1?'#ffd84a':'#4dffd8');
  parole(g,t,BAR,L,{font:'Bagel',colori:C,inclina:-.03});g.restore();
}
