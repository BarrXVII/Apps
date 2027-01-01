// Attrezzi comuni ai video della serie: scena, luci, camera, tagli, pixel
import {THREE,cl,mix,ss,out,inn,back,hash,luci,modello,Sciame,trama} from './motore.js';
export {THREE,cl,mix,ss,out,inn,back,hash,trama};
export const TAU=Math.PI*2,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),colpo=b=>Math.exp(-((b*4)%1)*4.5),sin=Math.sin,cos=Math.cos;
export const base=()=>({sfondo:[.008,.008,.02],fuoco:5,apertura:.8,bagliore:.7,espo:.80,su:230,radiale:0,aberr:.004,lampo:0,lampoC:[1,1,1],vign:.85,sat:1.14,ombra:1,centro:[.5,.5]});
export const punto=(L,i,p,c,r)=>{L.uPL.value[i].set(p[0],p[1],p[2],r);L.uPC.value[i].set(c[0],c[1],c[2])};
export const luce=(L,k,r,a,a2,f,fd,f0)=>{L.uKeyC.value.set(...k);L.uRimC.value.set(...r);L.uAmb.value.set(...a);L.uAmb2.value.set(...a2);L.uFog.value.set(...f);L.uFogD.value=fd;L.uFog0.value=f0};
export const scossa=(c,t,k)=>{c.position.x+=sin(t*61)*k;c.position.y+=cos(t*73)*k;c.rotation.z+=sin(t*47)*k*.3};
export const taglio=(o,b,en,c1,c2)=>{o.radiale+=.3*(1-out(0,.22,b))+.5*en;o.lampo=Math.max(o.lampo,.75*(1-ss(0,.12,b)),.8*inn(.7,1,en));o.lampoC=b<.5?c1:en>0?c2:o.lampoC;o.su*=1-en};
export const dopo=(b,q,k)=>b>=q?Math.exp(-(b-q)*k):0;
// scena: m(nome) aggiunge un modello, s(n) uno sciame da riempire con put() e chiudere con fine()
export function nuova(fov=30){const S=new THREE.Scene(),L=luci(),cam=new THREE.PerspectiveCamera(fov,9/16,.03,200);
  const m=(n,g=S)=>{const x=modello(n,L);g.add(x);return x},s=(n,g=S)=>{const x=new Sciame(n,L);x.k=0;x.put=(...a)=>{if(x.k<n)x.set(x.k++,...a)};x.fine=()=>{for(let i=x.k;i<n;i++)x.set(i,0,-90,0,0,0,0,0);x.k=0;x.fatto()};g.add(x);return x},g=(q=S)=>{const x=new THREE.Group();q.add(x);return x};return {S,L,cam,m,s,g}}
export const giro=(c,a,d,y,m,r)=>{c.position.set(sin(a)*d+m[0]*.5,y,cos(a)*d);c.lookAt(m[0],m[1],m[2]||0);c.rotateZ(r)};
export const entra=(c,en,p,m)=>{if(en>0){c.position.lerp(V(...p),en);c.lookAt(...m)}};
export const pixel=(M,f)=>M.forEach((r,y)=>[...r].forEach((q,x)=>{if(q!='.'&&q!=' '&&q!='0')f(x-(r.length-1)/2,(M.length-1)/2-y,q)}));
// scintille ciclate sui quarti, attorno a un punto
export const faville=(s,n,b,c,{r=3,v0=.5,k=1,sz=.06,em=2.6,e=1,z=1,seme=0}={})=>{for(let i=0;i<n;i++){const ph=(b*4+hash(i+seme)*.3)%1,m=Math.floor(b*4+hash(i+seme)*.3),h=j=>hash(i*7.3+m*91+j+seme),a=h(1)*TAU,v=v0+r*h(3)*h(3)*(1-Math.pow(1-ph,2.4)),C=c[Math.floor(h(5)*c.length)];s.put(cos(a)*v*e,sin(a)*v,(h(2)-.5)*2*v*z,(.02+sz*h(4))*(1-ph)*k,...C,em*(1-ph),ph*8,i)}};
// schegge di un botto avvenuto f secondi fa
export const schegge=(s,n,f,[X,Y,Z],c,{v=5,g=5,vita=1,sz=.09,em=2,su=1,seme=0,r0=.2}={})=>{if(f<=0||f>vita)return;for(let i=0;i<n;i++){const h=j=>hash(i*3.7+j*11+seme),a=h(1)*TAU,w=h(2)*2-1,q=Math.sqrt(1-w*w),u=r0+v*(.25+h(3))*f,C=c[i%c.length];s.put(X+cos(a)*q*u,Y+sin(a)*q*u*su-g*f*f,Z+w*u,(.02+sz*h(4))*(1-f/vita),...C,em*(1-f/vita),f*(4+9*h(5)),i)}};
export const pulviscolo=(s,n,t,c,R=6)=>{for(let i=0;i<n;i++)s.put((hash(i)-.5)*R+sin(t*.5+i)*.2,(hash(i*3)-.5)*R*1.3,-3+hash(i*7)*5.5,.012+.018*hash(i*9),...c,.2,t+i,i)};
export function regia(R,BAR,BATTUTE){return t=>{const b=Math.min(t/BAR,BATTUTE-1e-4),r=R.find(r=>b<r[1]),o={...base(),t};r[2].upd(b-r[0],t,o,r[3]);r[2].cam.setViewOffset(1080,1920,0,o.su,1080,1920);r[2].S.updateMatrixWorld();r[2].cam.updateMatrixWorld();return {S:r[2].S,cam:r[2].cam,o,b}}}
// pavimento di tessere; palla di cubetti
export const piano=(s,y,c,{z0=4.5,nx=50,nz=30,d=.3,f=null}={})=>{for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=(i-(nx-1)/2)*d,z=z0-j*d,C=typeof c=='function'?c(i,j,x,z):c;s.put(x,y+(f?f(x,z,i,j):-.02*hash(i+j*nx)),z,d*.97,...C,0,0,1,.9)}};
export const palla=(s,n,x,y,z,R,c,em=0,sq=1)=>{for(let i=0;i<n;i++){const v=1-2*(i+.5)/n,a=i*2.39996,q=Math.sqrt(1-v*v);s.put(x+cos(a)*q*R,y+v*R*sq,z+sin(a)*q*R,R*3.3/Math.sqrt(n),...(typeof c=='function'?c(cos(a)*q,v,sin(a)*q,i):c),em,a,i)}};
