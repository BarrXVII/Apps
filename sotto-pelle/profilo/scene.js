// Una sola inquadratura, si ritaglia il quadrato centrale. t sceglie la variante: 0 azzurro, 1 verde
import {THREE,hash,luci,modello,Sciame,trama} from '../motore.js';
import {Testa,faccia_} from '../caffe/attori.js';
trama.value=1; const TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function quadro(t){
  const S=new THREE.Scene(),L=luci(),te=new Testa(L),ce=modello('cervello',L),bu=modello('busto',L),vo=new Sciame(70,L),fo=new Sciame(900,L),cam=new THREE.PerspectiveCamera(30,9/16,.05,200),gr=new THREE.Group();
  const verde=t>.5,oc=verde?[.5,2.3,.25]:[.25,1.7,2.8];gr.add(te,ce);gr.rotation.set(.10,-.30,.05);bu.position.set(0,0,0);bu.u.uMat.value=1;S.add(gr,bu,vo,fo);
  te.volto(faccia_(['scossa',.55],['furbo',.45]));const u=te.m[0].u;u.uOcchi.value=1.5;u.uOcchiC.value.set(...oc);u.uIride.value.set(.1,.4,.5);ce.u.uEmis.value=.10;
  // pezzi di calotta che volano via
  for(let i=0;i<70;i++){const a=hash(i)*TAU,q=hash(i*3),r=.86+.45*hash(i*5)*(.4+q),c=i%4==0?oc.map(x=>x/2.4):i%4==1?[1,.35,.6]:i%4==2?[.28,.13,.07]:[.80,.45,.28];vo.set(i,Math.cos(a)*r,.72+q*.95,Math.sin(a)*r*.8,(.05+.09*hash(i*7))*(1-.5*q),...c,i%4==0?3:i%4==1?.8:.05,i,i)}vo.fatto();
  // alone dietro la testa
  for(let i=0;i<900;i++){const a=i*2.39996,r=.25*Math.sqrt(i)*.55,k=Math.max(0,1-r/4.6);fo.set(i,Math.cos(a)*r,.35+Math.sin(a)*r,-4-hash(i)*.5,.30,.17*k*k+.012,.03*k*k+.006,.42*k*k+.03,.30*k,0,1)}fo.fatto();
  const P=(i,p,c,r)=>{L.uPL.value[i].set(...p,r);L.uPC.value[i].set(...c)};
  P(0,[0,.10,1.5],oc.map(x=>x*1.3),.6);P(1,[0,1.75,.9],[1.5,.6,.9],1.1);P(2,[2.2,.2,.8],[2.2,.4,3.2],1.5);P(3,[-2.3,.4,.2],oc.map(x=>x*1.2),1.5);
  L.uKey.value.set(-.5,.6,.8).normalize();L.uKeyC.value.set(1.75,1.4,1.2);L.uRimC.value.set(1.6,.7,3.2);L.uAmb.value.set(.24,.22,.40);L.uAmb2.value.set(.14,.09,.14);L.uFogD.value=0;
  cam.position.set(0,.07,10.7);cam.lookAt(0,.07,0);S.updateMatrixWorld();cam.updateMatrixWorld();
  return {S,cam,o:{sfondo:[.03,.01,.07],fuoco:10.2,apertura:.35,bagliore:.6,espo:.85,radiale:0,aberr:.002,lampo:0,lampoC:[1,1,1],vign:.25,sat:1.18,ombra:1,centro:[.5,.5],t:0}};
}
