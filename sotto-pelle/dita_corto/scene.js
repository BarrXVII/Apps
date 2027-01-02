// Versione corta delle dita: 13 battute, primo fotogramma gia' leggibile, l'ultimo torna sul volto d'apertura.
import {regia,mix,cl} from '../comuni.js';
import {lui,ventosa,bolla,coppa,gatto} from '../dita/scene.js';
export const BPM=176,BAR=240/BPM,BATTUTE=13,DURATA=BATTUTE*BAR;
// salta l'entrata del volto: i crac cadono a 0.25, 0.75, 1.25, poi il tuffo accelera
const da=(s,f,fin)=>({S:s.S,cam:s.cam,L:s.L,upd:(b,t,o)=>s.upd(f(b),t,o,fin)});
const inizio=da(lui,b=>b<1.5?b+1:2.5+1.5*Math.pow((b-1.5)/.5,.8),0),fine=da(lui,b=>b+1,1);
const R=[[0,2,inizio],[2,4,ventosa],[4,6,bolla],[6,9,coppa],[9,11,gatto],[11,13,fine]];
export const quadro=regia(R,BAR,BATTUTE);
