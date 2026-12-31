// Scritte libere, senza riquadri: ogni parola entra per conto suo sul colpo di cassa, con spessore, e se ne va lettera per lettera.
import {cl,mix,out,back,ss,hash,inn} from './motore.js';
// blocco: {a,f,y,x,al,r:[[ [colore,testo,corpo,entrata,quando?], ... ], ...], via, inc}
//   entrata: sbatte | cade | lato | gira | scoppia | sale | trema      via: esplode | crolla | vola | risucchio
const rimb=q=>q<1?back(0,1,q):1;
function lettera(g,ch,i,n,q,fx,b,p,w,s,seme){let x=0,y=0,k=1,kx=1,rz=0,al=cl(q*4),sk=0;const d=cl(q*1.6-i/Math.max(1,n)*.6);
  if(fx=='sbatte'||fx=='trema'){k=mix(2.7,1,out(0,.75,q,3));al=cl(q*5);if(q>.55)k*=1+.10*Math.exp(-(q-.55)*7)*Math.sin((q-.55)*30);if(fx=='trema'){x=(hash(i+Math.floor(b*64))-.5)*s*.07;y=(hash(i*3+Math.floor(b*64))-.5)*s*.09;rz=(hash(i*7+Math.floor(b*32))-.5)*.10}}
  else if(fx=='cade'){y=-(1-rimb(d))*s*3.2;rz=(1-out(0,1,d))*(hash(seme+i)-.5)*2.4;al=cl(d*5)}
  else if(fx=='lato'){x=-(1-out(0,1,d,4))*900;sk=(1-out(0,1,d,3))*.9;al=cl(d*6)}
  else if(fx=='gira'){kx=Math.cos((1-rimb(d))*Math.PI*1.5);if(Math.abs(kx)<.05)kx=.05;y=(1-out(0,1,d))*s*.5;al=cl(d*5)}
  else if(fx=='scoppia'){const a=hash(seme+i*3)*6.28,r=(1-out(0,1,d,4))*(420+500*hash(i*7+seme));x=Math.cos(a)*r;y=Math.sin(a)*r;rz=(1-out(0,1,d,3))*(hash(i*5)-.5)*9;k=mix(.3,1,out(0,1,d));al=cl(d*4)}
  else if(fx=='sale'){y=(1-rimb(d))*s*1.6;k=mix(.4,1,rimb(d));al=cl(d*5)}
  return {x,y,k,kx,rz,al,sk}}
function uscita(o,via,u,i,n,s,seme){if(u<=0)return;const h=j=>hash(seme*3.1+i*7.7+j);
  if(via=='esplode'){const a=h(1)*6.28,r=u*(500+700*h(2));o.x+=Math.cos(a)*r;o.y+=Math.sin(a)*r;o.rz+=(h(3)-.5)*9*u;o.k*=1+u*1.4*h(4)}
  else if(via=='crolla'){const v=cl(u*1.5-h(1)*.5);o.y+=v*v*900;o.x+=(h(2)-.5)*160*v;o.rz+=(h(3)-.5)*4*v}
  else if(via=='vola'){o.x+=inn(0,1,cl(u*1.4-i/n*.4),3)*1300;o.sk-=u*.6}
  else {o.k*=1-u;o.rz+=u*3;o.y-=u*260}
  o.al*=1-ss(.45,1,u)}
export function parole(g,t,BAR,lista,{font,colori,scuro='#07060d',fondo=.12,inclina=-.08}){const b=t/BAR,p=Math.exp(-((b*4)%1)*5);
  lista.forEach((B,ib)=>{if(b<B.a||b>=B.f)return;const u=cl((b-(B.f-.16))/.16),max=B.max||930;let y=B.y,nw=0;g.save();g.textBaseline='alphabetic';g.lineJoin='round';
    B.r.forEach((r,ir)=>{let S=r.map(w=>w[2]);const mis=()=>r.map((w,j)=>{g.font=`${S[j]}px ${font}`;return g.measureText(w[1]).width});let W=mis();const sp=()=>Math.max(...S)*.24;let tot=W.reduce((a,c)=>a+c,0)+sp()*(r.length-1);if(tot>max){const k=max/tot;S=S.map(v=>v*k);W=mis();tot=W.reduce((a,c)=>a+c,0)+sp()*(r.length-1)}
      const H=Math.max(...S);y+=H*.80;const al=B.al||'c',X0=B.x??(al=='c'?520:al=='s'?64:984);let x=al=='c'?X0-tot/2:al=='s'?X0:X0-tot;const bal=(ir%2?-1:1)*(B.inc??.02);
      r.forEach((w,j)=>{const [c,txt,,fx='sbatte',qd]=w,q0=qd??(B.a+nw*.125),q=(b-q0)/.24,s=S[j];nw++;if(q>0){const col=colori[c],L=[...txt];g.font=`${s}px ${font}`;let lx=0;const chiave=c!='w',puls=1+(chiave?.05:.018)*p;
        const cx=x+W[j]/2,cy=y-s*.35,P=L.map((ch,i)=>{const lw=g.measureText(L.slice(0,i+1).join("")).width-lx,x0=lx+lw/2-W[j]/2;lx+=lw;return {ch,x:x0}});
        const pos=P.map((a,i)=>{const o=lettera(g,a.ch,i,L.length,q,fx,b,p,W[j],s,ib*9+nw);uscita(o,B.via,u,i,L.length,s,ib*5+nw);if(q>1)o.y+=Math.sin(t*7+i*.7+nw)*s*(chiave?.028:.012);return {ch:a.ch,bx:a.x,o}});
        g.save();g.translate(cx,cy);g.rotate(bal+(fx=='sbatte'?(1-cl(q))*.12*(nw%2?1:-1):0));g.transform(1,0,inclina,1,0,0);
        const intero=fx=='sbatte';const dis=(fn)=>{for(const {ch,bx,o} of pos){if(ch==' '||o.al<=0)continue;g.save();if(intero)g.scale(o.k*puls,o.k*puls);else g.scale(puls,puls);g.translate(bx+o.x,o.y);g.rotate(o.rz);g.transform(1,0,o.sk,1,0,0);g.scale((intero&&u<=0?1:o.k)*o.kx,intero&&u<=0?1:o.k);g.globalAlpha=o.al;g.textAlign='center';fn(ch);g.restore()}};
        const pr=s*fondo;dis(ch=>{g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=s*.32;g.strokeStyle=scuro;g.lineWidth=s*.17;g.strokeText(ch,pr*.35,s*.35+pr*.7)});
        for(let d=5;d>0;d--)dis(ch=>{g.fillStyle=col[1];g.fillText(ch,pr*.5*d/5,s*.35+pr*d/5)});
        dis(ch=>{const gr=g.createLinearGradient(0,-s*.4,0,s*.4);gr.addColorStop(0,'#fff');gr.addColorStop(.30,col[0]);gr.addColorStop(1,col[0]);g.fillStyle=gr;g.fillText(ch,0,s*.35)});
        if(q<1.2){g.globalCompositeOperation='lighter';const k=(1-cl(q/1.2))*.9;dis(ch=>{g.globalAlpha*=k;g.fillStyle='#fff';g.fillText(ch,0,s*.35)})}
        g.restore()}
        x+=W[j]+sp()});
      y+=H*.24});g.restore()})}
export function occhi(g,o,p,c){if(!(o.occhi>0&&o.proietta))return;g.save();g.globalCompositeOperation='lighter';for(const v of o.proietta){const x=(v.x*.5+.5)*1080,y=(.5-v.y*.5)*1920,k=o.occhi*(.6+.4*p),gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,`rgba(${c[0]},${Math.min(1,.8*k)})`);gr.addColorStop(.25,`rgba(${c[1]},${.32*k})`);gr.addColorStop(1,`rgba(${c[1]},0)`);for(const [sx,sy] of [[620,9],[165,145],[14,190]]){g.save();g.translate(x,y);g.scale(sx*k,sy*k);g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()}}g.restore()}
