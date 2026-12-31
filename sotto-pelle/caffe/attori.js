// Il protagonista: volto che recita in primo piano
import {THREE,cl,mix,ss,modello,faccia} from '../motore.js';
const PAR=['jaw','smile','open','openL','low','gx','gy','bl','br','ba','hair','eye','pup'];
export const E0={jaw:0,smile:0,open:.85,openL:0,low:.1,gx:0,gy:0,bl:0,br:0,ba:0,hair:0,eye:1,pup:.045};
export const FACCE={
 sonno:{open:.40,low:.35,smile:-.35,bl:-.02,br:-.02,ba:-.22,gy:-.25}, dorme:{open:.04,low:.5,smile:-.1,ba:-.15}, sbadiglio:{jaw:1.05,open:.03,low:.9,bl:.07,br:.07,ba:-.35,smile:-.1},
 beve:{open:.02,low:.7,bl:.05,br:.05,smile:.2}, scossa:{open:1.15,low:-.3,eye:1.28,pup:.026,bl:.17,br:.17,jaw:.42,hair:.55,smile:-.2}, felice:{open:.95,low:.42,smile:1.1,jaw:.16,bl:.08,br:.08,hair:.18},
 furbo:{open:.55,low:.35,smile:.7,bl:-.05,br:.15,ba:.1}, sforzo:{open:.5,low:.6,smile:-.9,jaw:.14,bl:-.06,br:-.06,ba:.45}, paura:{open:1.12,eye:1.18,pup:.03,jaw:.6,bl:.16,br:.16,ba:-.5,smile:-.6,hair:.4}, deciso:{open:.72,low:.2,smile:.35,bl:-.05,br:-.05,ba:.4}, sveglio:{open:1.12,low:-.2,eye:1.12,pup:.034,bl:.10,br:.10,smile:-.25}, urlo:{jaw:1.5,open:1.0,eye:1.1,bl:.14,br:.14,smile:.1}};
export const faccia_=(...L)=>{const o={...E0};for(const [f,p] of L){const F={...E0,...(typeof f=='string'?FACCE[f]:f)};for(const k of PAR)o[k]=mix(o[k],F[k],cl(p))}return o};
export function applica(m,e){for(const x of m){const u=x.u;u.uJaw.value=e.jaw;u.uSorriso.value=e.smile;u.uPalpe.value.set(e.open+(e.openL||0),e.open);u.uBassa.value=e.low;u.uGaze.value.set(e.gx,e.gy);u.uBrow.value.set(e.bl,e.br);u.uBrowA.value=e.ba;u.uCapelli.value=e.hair;u.uOcchioS.value=e.eye;u.uPup.value=e.pup}}
export function battito(t,k=1){let v=0;for(const s of [.9,2.7,3.0,5.1,7.4,8.8,11.2,13.1])v=Math.max(v,Math.exp(-Math.pow(((t*k)%14-s)/.055,2)));return v}
export class Testa extends THREE.Group{constructor(L,nome='viso'){super();this.m=[modello(nome,L),modello('bocca',L)];this.add(...this.m)} volto(e){applica(this.m,e)}}
