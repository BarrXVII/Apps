// Parole libere in Dela Gothic; in alto un tracciato del cuore con i battiti, che segue la storia
import {mix,ss,cl} from '../motore.js';
import {parole} from '../testi.js';
import {BAR} from './scene.js';
const C={w:['#f4fbff','#2c3c4c'],g:['#9fe6ff','#0f5c80'],r:['#ff3344','#74040f'],o:['#ffc02e','#8a4a00']};
export const L=[
 {a:.08,f:3.3,y:215,via:'crolla',r:[[['w','COSA TI FA',104,'cade',.08]],[['w','LA',90,'lato',.375],['g','C*C*INA?',150,'sbatte',.5]]]},
 {a:4.1,f:4.98,y:215,via:'risucchio',r:[[['g','C*C*INA',170,'gira',4.1]]]},{a:5,f:5.95,y:215,via:'esplode',r:[[['r','C*C*INA',170,'trema',5]]]},
 {a:6.1,f:7.85,y:1180,via:'crolla',al:'s',r:[[['w','LA',84,'cade',6.1],['o','DOPAMINA',140,'cade',6.2]],[['w','ARRIVA,',96,'lato',6.625]],[['w','POI',84,'sale',7],['g','VA VIA.',120,'gira',7.125]]]},
 {a:8.1,f:9.88,y:1200,via:'esplode',r:[[['w','LA',84,'lato',8.1],['g','C*C*INA',130,'lato',8.2]],[['r','TAPPA',150,'sbatte',8.5]],[['w','LO SCARICO.',110,'sbatte',8.75]]]},
 {a:10.1,f:11.88,y:1230,via:'risucchio',r:[[['w','E IL PIACERE',96,'sale',10.1]],[['o','TRABOCCA.',150,'scoppia',10.5]]]},
 {a:12.1,f:13.88,y:1200,via:'vola',al:'d',r:[[['w','MA',90,'cade',12.1],['r','STRINGE',140,'trema',12.25]],[['w','LE ARTERIE.',120,'sbatte',12.75]]]},
 {a:14.1,f:15.3,y:1230,via:'crolla',r:[[['w','IL',84,'cade',14.1],['r','CUORE',150,'sbatte',14.25]],[['w','VA FUORI GIRI.',104,'lato',14.5]]]},
 {a:15.4,f:16.9,y:1170,via:'esplode',al:'s',r:[[['w','NELLA PRIMA ORA',84,'lato',15.4]],[['w','RISCHIO',84,'sale',15.625],['r','INFARTO',124,'sale',15.75]],[['w','CIRCA',84,'cade',15.95],['r','×24',210,'sbatte',16.05]]]},
 {a:17.1,f:18.85,y:1200,via:'crolla',r:[[['w','DOPO',84,'cade',17.1],['o','15-30 MINUTI',112,'sale',17.25]],[['w','LA FESTA',96,'lato',17.75]],[['g','È FINITA.',140,'sbatte',18.25]]]},
 {a:19.1,f:20.75,y:1300,via:'vola',r:[[['w','E TUTTO IL RESTO',84,'lato',19.1]],[['g','SI SPEGNE.',140,'trema',19.5]]]},
 {a:21.25,f:22.95,y:215,via:'crolla',r:[[['w','NON TI',104,'cade',21.25]],[['o','ACCENDE.',140,'sbatte',21.5]]]},
 {a:23,f:24.95,y:215,via:'vola',r:[[['w','TI',110,'sbatte',23]],[['r','CONSUMA.',150,'sbatte',23.25]]]},
].map(B=>({...B,r:B.r.map(r=>r.map(w=>[w[0],w[1].replace(/ /g,'  '),...w.slice(2)]))}));
const BPMC=[[0,84],[1.5,96],[4,118],[8,126],[10,142],[12,158],[14,166],[16.6,196],[16.62,0],[17,0],[17.05,148],[18.2,132],[19,112],[21,96],[25,58]];
export function scritte(g,t,o){const b=t/BAR,val=q=>{let i=0;while(i<BPMC.length-2&&BPMC[i+1][0]<=q)i++;return mix(BPMC[i][1],BPMC[i+1][1],cl((q-BPMC[i][0])/(BPMC[i+1][0]-BPMC[i][0])))};
  const bp=val(b),al=ss(.02,.2,b)*(1-ss(24.8,25,b)),Y=150,c=bp<1||bp>150?'#ff3344':bp>110?'#ffc02e':'#9fe6ff';g.save();g.globalAlpha=al;g.lineJoin='round';g.lineCap='round';g.shadowColor='rgba(0,0,0,1)';g.shadowBlur=14;g.beginPath();
  // la traccia scorre: fase integrata dei battiti
  const fase=q=>{let s=0;const n=24;for(let i=0;i<n;i++)s+=val(q*(i+.5)/n);return s/n*q*BAR/60};for(let x=0;x<=590;x+=5){const q=b-(590-x)/590*1.1,v=q<0?0:val(q),f=((fase(Math.max(0,q))%1)+1)%1,y=v<1?0:f<.06?-Math.sin(f/.06*Math.PI)*8:f<.10?0:f<.13?(f-.10)/.03*10:f<.17?mix(10,-52,(f-.13)/.04):f<.21?mix(-52,24,(f-.17)/.04):f<.24?mix(24,0,(f-.21)/.03):f<.44?-Math.sin((f-.24)/.2*Math.PI)*11:0;x?g.lineTo(60+x,Y+y):g.moveTo(60+x,Y+y)}
  g.strokeStyle='rgba(6,8,14,.85)';g.lineWidth=13;g.stroke();g.strokeStyle=c;g.lineWidth=6;g.stroke();g.textBaseline='middle';const scr=(u,x,y,q,k)=>{g.font=`700 ${q}px Chakra`;g.strokeStyle='rgba(6,8,14,.9)';g.lineWidth=q*.18;g.strokeText(u,x,y);g.fillStyle=k;g.fillText(u,x,y)};scr(bp<1?'---':String(Math.round(bp)),690,Y+3,84,c);scr('BPM',860,Y+16,40,'#f4fbff');g.restore();
  parole(g,t,BAR,L,{font:'Dela',colori:C,inclina:-.06});
}
