// Come si muove ognuno: attesa, camminata, colpo ed entrata in campo. Solo ossa, niente partita.
// Braccia e gambe: x negativo porta in avanti. Gomito negativo piega in avanti, ginocchio positivo piega indietro.
import * as THREE from 'three';
import type { IdFigura } from './carte';
import type { Modello, Osso } from './figure';

export interface Moto {
  /** secondi, sfasati per ognuno */ t: number; /** passo in radianti */ fase: number; /** 0 fermo, 1 in marcia */ va: number;
  /** da -1 (carica) a 1 (botta), 0 a riposo */ colpo: number; /** quale colpo della serie */ serie: number;
}
/** quello che la posa fa a tutto il corpo */
export interface Corpo { y: number; sy: number; avanti: number; gira: number }
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
export const stringi = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const esci = (t: number) => 1 - Math.pow(1 - stringi(t), 3), entra = (t: number) => Math.pow(stringi(t), 3), dolce = (t: number) => { t = stringi(t); return t * t * (3 - 2 * t); };
/** supera il segno e torna indietro */
export const molla = (t: number) => { t = stringi(t); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };

/** radianti di passo per ogni metro: gambe lunghe, passi lunghi */
export const PASSI: Partial<Record<IdFigura, number>> = { scudiero: 4.4, arcieri: 4.3, strega: 3.9, bombardiere: 6, bruna: 3.3, vesper: 3.1, golem: 2.7, fungacci: 6.5, cinghiale: 3.1, talpa: 6, castoro: 5.2, granchio: 4.6, spettro: 2.5 };

/** posizione e giro di un osso rispetto al personaggio */
const catena = (b: THREE.Object3D, fuori = new THREE.Matrix4()) => { fuori.identity(); for (let k: THREE.Object3D | null = b; k && (k as THREE.Bone).isBone; k = k.parent) { k.updateMatrix(); fuori.premultiply(k.matrix); } return fuori; };
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();
const v3 = () => new THREE.Vector3(), S = v3(), T = v3(), D = v3(), E = v3(), Pn = v3(), ax = v3(), ay = v3(), az = v3();
const base = (giu: THREE.Vector3, avanti: THREE.Vector3, q: THREE.Quaternion) => { ay.copy(giu).normalize().negate(); az.copy(avanti).addScaledVector(ay, -avanti.dot(ay)).normalize(); ax.crossVectors(ay, az); return q.setFromRotationMatrix(M2.makeBasis(ax, ay, az)); };
/** porta il polso in un punto piegando spalla e gomito come un braccio vero: il gomito sta sempre in basso, in fuori e indietro */
function porta(m: Modello, l: 'S' | 'D', a: THREE.Vector3, peso = 1, gomito?: [number, number, number]) {
  const o = m.ossa, br = o[('braccio' + l) as Osso]!, av = o[('mano' + l) as Osso]!, po = o[('polso' + l) as Osso]; if (!br || !po || peso <= 0.001) return;
  const L = av.position.length(), K = po.position.length(), lato = l === 'S' ? 1 : -1;
  S.setFromMatrixPosition(catena(br, M1)); T.copy(a); D.subVectors(T, S); const d = stringi(D.length(), Math.abs(L - K) + 0.04, (L + K) * 0.985); D.normalize(); T.copy(S).addScaledVector(D, d);
  const c = (L * L + d * d - K * K) / (2 * d), h = Math.sqrt(Math.max(0, L * L - c * c));
  Pn.set(...(gomito ?? [0.55 * lato, -1, -0.35])); Pn.addScaledVector(D, -Pn.dot(D)).normalize(); E.copy(S).addScaledVector(D, c).addScaledVector(Pn, h);
  // braccio: dalla posa di riposo a quella che punta al gomito, con la piega del gomito rivolta verso la mano
  const padre = Q1.setFromRotationMatrix(M1.extractRotation(catena(br.parent!, M1))).invert();
  D.subVectors(E, S); Pn.subVectors(T, E); if (Pn.clone().normalize().dot(D.clone().normalize()) > 0.995) Pn.set(0, 0, 1);
  base(D, Pn, Q2); D.copy(av.position); Pn.set(0, 0, 1); base(D, Pn, Q3); Q2.multiply(Q3.invert()); br.quaternion.slerp(padre.multiply(Q2), peso);
  D.subVectors(T, E); Q1.setFromRotationMatrix(M1.extractRotation(catena(br, M1))).invert(); if (peso < 1) { S.setFromMatrixPosition(catena(av, M1)); D.lerp(T.sub(S), 1 - peso); } D.applyQuaternion(Q1).normalize(); Pn.copy(po.position).normalize(); av.quaternion.slerp(Q2.setFromUnitVectors(Pn, D), peso);
  if (peso > 0.6) po.quaternion.slerp(Q2.identity(), (peso - 0.6) * 2.5);
}
/** gira il polso perché quello che tiene resti dritto rispetto al personaggio */
function dritto(b: THREE.Bone | undefined, peso: number, rx = 0, ry = 0) { if (!b || peso <= 0) return; Q1.setFromRotationMatrix(M1.extractRotation(catena(b.parent!, M1))).invert(); Q2.setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')); b.quaternion.slerp(Q1.multiply(Q2), peso); }
/** un punto attaccato a un osso, visto dal personaggio */
const punto = (b: THREE.Bone, x: number, y: number, z: number, f = v3()) => f.set(x, y, z).applyMatrix4(catena(b, M1));

type Gira = (b: Osso, x?: number, y?: number, z?: number) => void;
interface Passo { falcata: number; gin: number; alza?: number; torsione?: number; anche?: number; braccia?: number; piega?: number; largo?: number }

export function posa(id: IdFigura, m: Modello, q: Moto): Corpo {
  const o = m.ossa, R: Corpo = { y: 0, sy: 1, avanti: 0, gira: 0 }, { t, fase: f, va, colpo } = q, su = colpo < 0 ? -colpo : 0, giu = colpo > 0 ? colpo : 0, at = Math.max(su, giu), resta = 1 - at;
  const g: Gira = (b, x = 0, y = 0, z = 0) => { const k = o[b]; if (k) { k.rotation.x += x; k.rotation.y += y; k.rotation.z += z; } };
    const w = sin(t * 2.1), w2 = sin(t * 1.3 + 0.7);
  /** ogni tanto fa il suo gesto: torna 0..1..0 */
  const ogni = (s: number, dura: number, da = 0) => { const k = ((t + da) % s) / dura; return k < 1 && !va && !at ? sin(k * PI) : 0; };
  const cammina = (p: Passo) => {
    if (!va) return;
    const s = sin(f), c = cos(f), a = p.falcata;
    for (const l of [1, -1]) {
      const n = l > 0 ? 'S' : 'D', sl = s * l, cl = c * l, gi = Math.pow(Math.max(0, cl), 1.4) * p.gin + 0.08, th = -sl * a - Math.max(0, cl) * p.gin * 0.35;
      g(('gamba' + n) as Osso, th, 0, (p.largo ?? 0) * l); g(('gamba' + n + '2') as Osso, gi); g(('piede' + n) as Osso, -(th + gi) * 0.75 + Math.max(0, -sl) * 0.35);
      g(('braccio' + n) as Osso, sl * (p.braccia ?? 0.5), 0, 0.1 * l); g(('mano' + n) as Osso, -(p.piega ?? 0.5) - Math.max(0, -sl) * 0.3);
    }
    R.y += (p.alza ?? 0.06) * (Math.abs(c) - 0.6) - a * a * 0.1 * s * s;
    g('anca', 0, (p.torsione ?? 0.15) * s, (p.anche ?? 0.04) * c); g('busto', 0, -(p.torsione ?? 0.15) * 2 * s, -(p.anche ?? 0.04) * 1.6 * c); g('testa', 0, (p.torsione ?? 0.15) * s, (p.anche ?? 0.04) * 0.6 * c);
  };
  /** piega le ginocchia senza staccare i piedi da terra */
  const accuccia = (k: number, avanti = 0) => { for (const n of ['S', 'D']) { g(('gamba' + n) as Osso, -k); g(('gamba' + n + '2') as Osso, k * 1.9); g(('piede' + n) as Osso, -k * 0.9); } R.y -= k * k * 0.32 + k * 0.05; g('busto', avanti); };
  /** affondo: gamba davanti piegata, dietro tesa */
  const affondo = (k: number, davanti: 'S' | 'D' = 'S') => { const di = davanti === 'S' ? 'D' : 'S'; g(('gamba' + davanti) as Osso, -0.75 * k); g(('gamba' + davanti + '2') as Osso, 0.7 * k); g(('gamba' + di) as Osso, 0.5 * k); g(('gamba' + di + '2') as Osso, 0.2 * k); g(('piede' + di) as Osso, -0.3 * k); R.y -= 0.13 * k; R.avanti += 0.22 * k; };
  const respira = (k = 1) => { g('busto', w * 0.018 * k); if (o.busto) o.busto.position.y += w * 0.009 * k; g('testa', -w * 0.015 * k); };
  /** arco: di profilo, braccio teso, corda tirata fino alla guancia, poi scatta */
  const tiro = (k: number) => {
    const h = Math.min(1, su * 1.8 + giu * 1.2), tira = su, ap = 0.85 * h;
    g('anca', 0, -ap * 0.45); g('busto', -0.04 * h - giu * 0.07, -ap * 0.55); g('testa', 0, ap * 0.9, -0.08 * h); affondo(h * 0.45, 'S'); R.avanti -= h * 0.1;
    const guancia = punto(o.testa!, -0.13, 0.12, 0.12), sp = punto(o.braccioS!, 0, 0, 0), L = (o.manoS!.position.length() + o.polsoS!.position.length()) * 0.97, x = guancia.x + 0.06, y = guancia.y - 0.02, dz = Math.sqrt(Math.max(0.05, L * L - (x - sp.x) ** 2 - (y - sp.y) ** 2)), pugno = v3().set(x, y, sp.z + dz);
    porta(m, 'S', pugno, h, [0.5, -0.8, 0]); dritto(o.polsoS, h, -giu * 0.12);
    const corda = v3().set(x - 0.03, y + 0.05, pugno.z - 0.24).lerp(guancia, tira); if (giu) corda.copy(guancia).add(v3().set(-0.12 * giu, 0.02, -0.16 * giu)); porta(m, 'D', corda, h, [-1, -0.05, -0.3]); g('extra', giu * 0.12 * k);
  };

  switch (id) {
    case 'scudiero': { // marcia impettita: ginocchia alte, scudo davanti, spada dritta
      cammina({ falcata: 0.55, gin: 1.25, alza: 0.09, torsione: 0.1, anche: 0.03, braccia: 0.12, piega: 0 }); respira();
      const batte = ogni(7, 1.1), b2 = batte * Math.abs(sin(t * 11));
      g('braccioS', -0.55 * resta - 0.2 * giu, 0.5, 0.1); g('manoS', -0.95, 0, 0); g('braccioD', (-0.35 - b2 * 0.4) * resta, batte * 0.7, -0.12); g('manoD', -1.15 * resta - batte * 0.3); g('polsoD', -0.15 * resta);
      if (!va && !at) { g('gambaS', -0.1, 0.2, 0.06); g('gambaD', 0.06, -0.25, -0.06); g('testa', 0, sin(t * 0.6) * 0.3); }
      if (at) { // due fendenti diversi: dall'alto e di rovescio
        if (q.serie % 2) { g('busto', giu * 0.25, su * 0.9 - giu * 0.7); g('braccioD', -1.3 * at, su * 1.2 - giu * 0.9, 0); g('manoD', -1.1 * su - 0.1 * giu); g('polsoD', 0, 0, 0.3 * at); }
        else { g('busto', -su * 0.25 + giu * 0.42, -su * 0.5 + giu * 0.5); g('braccioD', -2.7 * su - 0.75 * giu, giu * 0.35); g('manoD', -1.0 * su - 0.15 * giu); g('polsoD', su * 0.35 + giu * 0.5); }
        affondo(giu); g('testa', -giu * 0.2, su * 0.3 - giu * 0.3);
      }
      g('extra', va * (0.5 + sin(f * 2) * 0.09) + 0.05 + w * 0.03, 0, w2 * 0.04 + sin(f) * va * 0.05); break;
    }
    case 'arcieri': { // corsa leggera sulle punte, arco basso, treccia che rimbalza
      cammina({ falcata: 0.78, gin: 1.35, alza: 0.13, torsione: 0.2, anche: 0.06, braccia: 0.55, piega: 0.95 }); respira();
      if (va) { g('busto', 0.2); g('testa', -0.12); }
      const guarda = ogni(6.5, 2.2, 2); // mano sulla fronte a scrutare
      if (!va && !at) { g('anca', 0, 0.25, 0.09); g('busto', 0, 0, -0.13); g('testa', 0, sin(t * 0.7) * 0.35 * (1 - guarda), 0.05); g('gambaS', -0.14, 0.2, -0.05); g('gambaS2', 0.3); g('gambaD', 0, -0.1, -0.09); g('braccioD', -1.9 * guarda, 0.5 * guarda, -0.12 - 0.3 * guarda); g('manoD', -0.3 - 1.75 * guarda); g('braccioS', -0.15, 0, 0.12); g('manoS', -0.35); }
      if (at) tiro(1); g('extra', va * 0.08 * sin(f * 2)); break;
    }
    case 'vesper': { // falcata lunga e silenziosa, schiena dritta; da fermo galleggia appena
      cammina({ falcata: 0.72, gin: 0.85, alza: 0.05, torsione: 0.12, anche: 0.02, braccia: 0.4, piega: 0.3 }); respira(1.3);
      const mano = ogni(8, 2.6, 1); // fa scorrere due dita sulla corda
      if (!va && !at) { g('gambaS', -0.18, 0.15); g('gambaS2', 0.36); g('piedeS', 0.25); g('gambaD', 0, -0.2); g('anca', 0, 0.2, -0.03); g('testa', -0.06, sin(t * 0.5) * 0.3, 0.05); g('braccioS', -0.35 - mano * 0.4, 0.3, 0.1); g('manoS', -0.7); g('polsoS', 0.9); g('braccioD', -0.1 - mano * 0.85, mano * 0.8, -0.1); g('manoD', -0.4 - mano * 0.7); }
      if (at) { tiro(1.6); R.y += su * 0.06; }
      g('extra', va * (0.5 + sin(f * 2 - 1) * 0.08) + 0.04 + w * 0.05, 0, w2 * 0.05); g('extra2', va * 0.22 + w * 0.02); break;
    }
    case 'strega': { // scivola ancheggiando, bastone in piedi, l'altra mano disegna nell'aria
      cammina({ falcata: 0.34, gin: 0.45, alza: 0.02, torsione: 0.22, anche: 0.11, braccia: 0.15, piega: 0.2 }); respira();
      g('braccioD', -0.3 * resta + sin(f) * va * 0.1, 0, -0.22); g('manoD', -1.2 * resta); g('polsoD', -0.12 * resta);
      if (!at) { g('braccioS', -0.55 + sin(t * 1.7) * 0.12, 0, 0.35 + cos(t * 1.7) * 0.12); g('manoS', -1.0 + sin(t * 2.6) * 0.25); g('polsoS', sin(t * 3.1) * 0.35, 0, cos(t * 3.1) * 0.3); if (!va) { g('anca', 0, 0, 0.1 * w2); g('busto', 0, 0, -0.16 * w2); g('testa', 0.03, 0.2 * w2, 0.09 * w2); } }
      if (at) { g('anca', 0, -su * 0.3 + giu * 0.25); g('busto', -su * 0.35 + giu * 0.35, -su * 0.6 + giu * 0.6); g('braccioD', -2.75 * su - 1.45 * giu, giu * 0.3, 0); g('manoD', -0.7 * su - 0.1 * giu); g('polsoD', su * 0.5 + giu * 1.25); g('braccioS', -1.3 * su + 0.5 * giu, 0, 0.5 * at); g('manoS', -0.6 * su); g('testa', su * 0.15, su * 0.35 - giu * 0.3); R.y += su * 0.12; R.avanti += giu * 0.12; }
      g('extra', 0.05 + va * 0.16 + w * 0.04, 0, w2 * 0.06 + sin(f) * va * 0.08); g('extra2', va * 0.2 + w * 0.03, 0, sin(f) * va * 0.12); break;
    }
    case 'bombardiere': { // dondola come una papera, la pancia arriva prima di lui
      cammina({ falcata: 0.5, gin: 0.5, alza: 0.04, torsione: 0.24, anche: 0.2, braccia: 0.35, piega: 0.35, largo: 0.05 }); respira(2);
      const ride = ogni(6, 1.7, 1), r = ride * sin(t * 26) * 0.05; g('busto', -0.1 - ride * 0.22 + r); g('testa', -ride * 0.3 + r * 2, sin(t * 0.8) * 0.2);
      if (!at) { g('braccioD', -0.25, 0, -0.28); g('manoD', -0.3); g('braccioS', -0.35 * (1 - va) - ride * 0.3, 0.3, 0.25); g('manoS', -0.9 - ride * 0.5); }
      if (at) { // lancio a due mani da sopra la testa, si alza sulle punte
        g('busto', -su * 0.5 + giu * 0.7); g('braccioD', -3.0 * su - 1.1 * giu, 0, -0.15); g('manoD', -0.75 * su); g('braccioS', -2.9 * su - 1.0 * giu, 0, 0.1); g('manoS', -0.8 * su); g('testa', su * 0.35 - giu * 0.45); accuccia(su * 0.35 * (1 - su * 0.5) + giu * 0.25); porta(m, 'S', punto(o.polsoD!, 0.24, -0.16, 0.12), at * (1 - giu * giu), [1, -0.3, 0]); R.y += Math.max(0, giu - 0.5) * 0.35; R.avanti += giu * 0.15; }
      break;
    }
    case 'bruna': { // passo pesante e spavaldo, martello sulla spalla
      cammina({ falcata: 0.62, gin: 0.75, alza: 0.07, torsione: 0.2, anche: 0.07, braccia: 0.45, piega: 0.45, largo: 0.07 }); respira(1.6);
      g('braccioD', -0.55 * resta, 0.0, -0.2); g('manoD', -1.95 * resta); g('polsoD', -0.35 * resta);
      if (!va && !at) { const sc = ogni(7, 1.8, 3); g('gambaS', -0.12, 0.3, 0.1); g('gambaD', 0, -0.3, -0.1); porta(m, 'S', punto(o.anca!, 0.3, 0.14, 0.12), 1 - sc * 0.0, [1, -0.2, -0.7]); g('testa', -sc * 0.1, sin(t * 0.7) * 0.25, sc * sin(t * 9) * 0.12); g('busto', 0, 0, -0.04); }
      if (at) { // a due mani: si inarca e schiaccia
        g('busto', -su * 0.5 + giu * 0.75, -su * 0.35 + giu * 0.15); g('braccioD', -2.9 * su - 1.05 * giu, 0.15 * at, 0); g('manoD', -1.15 * su - 0.1 * giu); g('polsoD', su * 0.2 + giu * 0.35);  g('testa', su * 0.3 - giu * 0.5); accuccia(giu * 0.5); if (!va) affondo(giu * 0.7); R.y += su * 0.22; porta(m, 'S', punto(o.polsoD!, 0.02, -0.06, 0.36), dolce(at * 1.6), [1, -0.5, -0.1]); }
      g('extra', va * (0.3 + sin(f * 2) * 0.12) + w * 0.03 + su * 0.5 - giu * 0.3, 0, sin(f) * va * 0.14 + w2 * 0.04); break;
    }
    case 'golem': { // ogni passo sposta tutto il peso; da fermo si gratta la testa
      const s = sin(f) * va, c = cos(f) * va; g('gambaS', -s * 0.5 - Math.max(0, c) * 0.25); g('gambaD', s * 0.5 - Math.max(0, -c) * 0.25); g('busto', va * 0.12 + w * 0.015, -s * 0.2, -c * 0.13); g('anca', 0, s * 0.12, c * 0.05); g('testa', 0, s * 0.12 + (1 - va) * sin(t * 0.6) * 0.3, c * 0.07);
      const gr = ogni(9, 2.4); g('braccioS', s * 0.4 * resta, 0, 0.06 + w * 0.02); g('braccioD', -s * 0.4 * resta - gr * 2.3, 0, -0.06 - w * 0.02 + gr * 0.5); g('manoD', -gr * 1.5 + gr * sin(t * 13) * 0.2); g('testa', gr * 0.12, 0, gr * 0.16); R.y += Math.abs(c) * 0.07;
      if (at) { g('braccioD', -2.8 * su - 0.75 * giu, 0, 0.12 * at); g('braccioS', -2.8 * su - 0.75 * giu, 0, -0.12 * at); g('manoS', -0.5 * su - 0.1 * giu); g('manoD', -0.5 * su - 0.1 * giu); g('busto', -su * 0.35 + giu * 0.65); g('testa', su * 0.3 - giu * 0.4); R.y += su * 0.12 - giu * 0.12; R.sy = 1 + su * 0.05 - giu * 0.07; R.avanti += giu * 0.25; }
      break;
    }
    case 'fungacci': { // saltellano, il cappello arriva sempre in ritardo
      const h = va ? Math.abs(sin(f * 0.5)) : Math.max(0, sin(t * 3.2)) * 0.25; R.y += h * 0.32; R.sy = 1 + (h - 0.35) * 0.18 * (va || 0.5);
      g('gambaS', va * (0.5 - h * 1.3)); g('gambaD', va * (0.3 - h * 1.1)); g('braccioS', -0.3 - h * 1.5 * va, 0, 0.35 + h * 0.4); g('braccioD', -0.5 - h * 0.6 * va, 0, -0.35 - h * 0.2); g('busto', va * 0.14, 0, sin(f) * va * 0.1); g('testa', -0.1 + (0.35 - h) * 0.3, sin(t * 1.1) * 0.25 * (1 - va), sin(f - 1) * va * 0.12 + w2 * 0.06);
      if (at) { g('braccioD', -2.5 * su - 0.2 * giu, su * 0.4 - giu * 0.5); g('busto', giu * 0.45, -su * 0.6 + giu * 0.8); g('testa', giu * 0.15); R.y += su * 0.3; R.avanti += giu * 0.25; } break;
    }
    case 'cinghiale': { // galoppo: schiena che si arrotola, zampe a coppie
      if (va) { const a = sin(f), b = sin(f + 0.5), c = sin(f + 2.7), d = sin(f + 3.1); g('gambaS', a * 0.95); g('gambaD', b * 0.95); g('gambaS2', c * 0.95); g('gambaD2', d * 0.95); g('busto', cos(f) * 0.15, 0, sin(f * 0.5) * 0.04); g('testa', -cos(f) * 0.14 + 0.06); R.y += Math.max(0, sin(f + 1.2)) * 0.26; R.sy = 1 + cos(f) * 0.03; }
      else { const ra = ogni(4, 1.6); g('testa', 0.12 + w * 0.04 + ra * 0.2, sin(t * 0.8) * 0.2); g('gambaS', -ra * Math.max(0, sin(t * 9)) * 0.9); g('busto', w * 0.015); }
      g('extra', 0, 0, sin(t * 10) * 0.35); if (at) { g('testa', su * 0.6 - giu * 0.75, 0, giu * 0.2 * (q.serie % 2 ? 1 : -1)); g('busto', su * 0.12 - giu * 0.16); g('gambaS2', su * 0.3 - giu * 0.4); g('gambaD2', su * 0.3 - giu * 0.4); R.avanti += giu * 0.45 - su * 0.25; } break;
    }
    case 'corvi': { // battito vero: giù teso, su piegato; attacca in picchiata con gli artigli
      const v = t * (at ? 17 : va ? 12 : 9), b = sin(v), c = sin(v - 1); g('braccioS', 0, 0, b * 0.65 + 0.1); g('braccioD', 0, 0, -b * 0.65 - 0.1); g('manoS', 0, 0, c * 0.6 - Math.max(0, cos(v)) * 0.35); g('manoD', 0, 0, -c * 0.6 + Math.max(0, cos(v)) * 0.35);
      R.y += 1.4 - b * 0.12 + sin(t * 1.7) * 0.08; g('busto', va * 0.28 - (1 - va) * 0.15, 0, sin(t * 1.2) * 0.1); g('testa', -va * 0.25 + 0.1, sin(t * 0.9) * 0.3 * (1 - va)); g('extra', -b * 0.12 - giu * 0.5);
      if (at) { g('busto', su * 0.5 - giu * 0.75); g('testa', giu * 0.6); R.y += su * 0.45 - giu * 0.7; R.avanti += giu * 0.45 - su * 0.3; } break;
    }
    case 'balestra': if (o.busto) { o.busto.position.z -= giu * 0.32; } g('busto', -su * 0.05 - giu * 0.12, (1 - at) * sin(t * 0.5) * 0.04); break;
    case 'fungaia': R.sy = 1 + w * 0.02; g('testa', 0, 0, w2 * 0.035); break;
    case 'medusa': { // pulsa: si stringe e sale, si apre e plana; i tentacoli arrivano dopo
      const b = t * (va ? 4.2 : 2.6), c = sin(b), h = Math.max(0, c); R.y += 0.55 + sin(b - 1.1) * 0.16; R.sy = 1 + c * 0.05;
      if (o.busto) o.busto.scale.set(1 - h * 0.1, 1 + h * 0.09, 1 - h * 0.1); g('busto', va * 0.2, 0, w2 * 0.06); if (o.testa) o.testa.scale.setScalar(1 + sin(t * 5) * 0.12);
      (['braccioS', 'braccioD', 'gambaS', 'gambaD', 'extra'] as Osso[]).forEach((n, i) => { const l = n.endsWith('S') ? 1 : n.endsWith('D') ? -1 : 0, r = sin(b - 1.3 - i * 0.25); g(n, va * 0.45 + r * 0.14, 0, l * (0.16 - c * 0.2)); g((i < 2 ? n.replace('braccio', 'mano') : i < 4 ? n + '2' : 'extra2') as Osso, va * 0.3 + sin(b - 2.1 - i * 0.25) * 0.28, 0, l * sin(b - 2.2) * 0.2); });
      break;
    }
    case 'talpa': { // trotterella bassa annusando; colpisce a due mani come chi scava
      cammina({ falcata: 0.5, gin: 0.5, alza: 0.05, torsione: 0.16, anche: 0.14, braccia: 0.4, piega: 0.7, largo: 0.06 }); respira(1.6);
      const an = ogni(5, 1.6, 1); g('testa', -an * 0.25 + sin(t * 17) * 0.05 * an, sin(t * 0.9) * 0.3 * resta, 0);
      if (!at) { g('braccioS', -0.5 * (1 - va), 0.2, 0.1); g('manoS', -0.9 * (1 - va)); g('braccioD', -0.5 * (1 - va), -0.2, -0.1); g('manoD', -0.9 * (1 - va)); }
      if (at) { const d = q.serie % 2 ? 1 : -1; g('busto', -su * 0.3 + giu * 0.45, d * (su * 0.35 - giu * 0.3)); g('braccioS', -2.3 * su - 0.9 * giu, 0, 0.05); g('braccioD', -2.3 * su - 0.9 * giu, 0, -0.05); g('manoS', -0.8 * su - 0.3 * giu); g('manoD', -0.8 * su - 0.3 * giu); g('testa', su * 0.2 - giu * 0.3); accuccia(giu * 0.3); R.avanti += giu * 0.2; }
      g('extra', va * sin(f * 2) * 0.07); break;
    }
    case 'castoro': { // camminata da operaio, mazzuolo in spalla; la coda batte a terra
      cammina({ falcata: 0.52, gin: 0.6, alza: 0.06, torsione: 0.15, anche: 0.12, braccia: 0.4, piega: 0.5, largo: 0.05 }); respira(1.6);
      g('braccioD', -0.5 * resta, 0, -0.16); g('manoD', -1.85 * resta); g('polsoD', -0.3 * resta);
      if (!va && !at) { const so = ogni(6, 1.8, 2); porta(m, 'S', punto(o.anca!, 0.32, 0.12, 0.12), 1, [1, -0.2, -0.7]); g('testa', -so * 0.15, sin(t * 0.7) * 0.3, so * 0.15); }
      if (at) { g('busto', -su * 0.35 + giu * 0.5, -su * 0.25 + giu * 0.2); g('braccioD', -2.7 * su - 1.0 * giu, 0.1 * at); g('manoD', -1.0 * su - 0.15 * giu); g('polsoD', su * 0.2 + giu * 0.3); g('testa', su * 0.25 - giu * 0.35); accuccia(giu * 0.35); R.y += su * 0.1; porta(m, 'S', punto(o.polsoD!, 0.02, -0.06, 0.24), dolce(at * 1.6), [1, -0.5, -0.1]); }
      g('extra2', va ? -0.1 + sin(f * 2) * 0.12 : -Math.max(0, sin(t * 3)) * 0.22 * (ogni(5, 2.1) > 0 ? 1 : 0.15), sin(f) * va * 0.2); break;
    }
    case 'granchio': { // zampe a onda, chele in guardia; il colpo è una cheleta in avanti
      const z2 = [0, PI, PI * 0.5, PI * 1.5]; (['gambaS', 'gambaD2', 'gambaS2', 'gambaD'] as Osso[]).forEach((n, i) => { const s = sin(f + z2[i]), l = n.includes('S') ? 1 : -1; g(n, 0, s * 0.4 * va, l * Math.max(0, cos(f + z2[i])) * 0.32 * va); });
      R.y += va * Math.abs(sin(f)) * 0.05 + w * 0.012; g('busto', w * 0.015, sin(f) * va * 0.1, sin(f * 0.5) * va * 0.06); g('testa', 0, sin(t * 0.8) * 0.25 * resta);
      const cl = ogni(4, 1.2); g('braccioS', -0.1 * w - cl * 0.2, 0.15 + sin(t * 1.9) * 0.08, 0.05); g('braccioD', -0.1 * w2 - cl * 0.2, -0.15 - sin(t * 1.7) * 0.08, -0.05); g('polsoS', 0, sin(t * 9) * 0.25 * cl); g('polsoD', 0, -sin(t * 9) * 0.25 * cl);
      if (at) { const d = q.serie % 2, br = (d ? 'braccioS' : 'braccioD') as Osso, ma = (d ? 'manoS' : 'manoD') as Osso, l = d ? 1 : -1; g(br, -su * 0.75 + giu * 0.35, l * (su * 0.5 - giu * 0.55)); g(ma, -su * 0.35 + giu * 0.1, l * (su * 0.3 - giu * 0.35)); g('busto', -su * 0.1 + giu * 0.12, l * (su * 0.3 - giu * 0.35)); R.avanti += giu * 0.4 - su * 0.15; R.y += su * 0.08; }
      break;
    }
    case 'spettro': { // scivola sospeso, la veste strascica dietro; taglia girando su sé stesso
      R.y += 0.16 + sin(t * 1.9) * 0.09; respira(1.5); g('anca', va * 0.16, 0, w2 * 0.05); g('busto', va * 0.08, sin(t * 0.9) * 0.08); g('testa', -va * 0.14, sin(t * 0.6) * 0.3 * resta, w2 * 0.07);
      g('extra2', va * 0.55 + sin(t * 2.6) * 0.1, sin(t * 1.6) * 0.15, sin(t * 2.1) * 0.12); g('gambaD2', va * 0.4 + sin(t * 2.6 - 0.9) * 0.25, 0, sin(t * 2.1 - 1) * 0.2);
      g('braccioS', -0.75 * resta - 0.2 * at + sin(t * 1.5) * 0.1, 0, 0.3); g('manoS', -0.65 * resta - 0.4 * at + sin(t * 1.5 - 0.8) * 0.15); g('polsoS', 0.4 * resta); g('braccioD', -0.4 * resta, 0, -0.2); g('manoD', -0.95 * resta); g('polsoD', -0.2 * resta);
      if (at) { g('busto', giu * 0.2, su * 0.85 - giu * 0.75); g('braccioD', -1.5 * su - 1.2 * giu, su * 0.9 - giu * 0.7); g('manoD', -1.0 * su - 0.1 * giu); g('polsoD', 0, 0, 0.3 * at); g('testa', 0, -su * 0.5 + giu * 0.45); R.y += su * 0.18; R.avanti += giu * 0.45 - su * 0.15; }
      break;
    }
    case 'tamburo': { // due colpi e una pausa, sempre uguali: si sente il ritmo
      const b = (t * 1.9) % 1, c = (t * 1.9 + 0.5) % 1, k = (x: number) => (x < 0.55 ? esci(x / 0.55) : 1 - entra((x - 0.55) / 0.45)), kS = k(b), kD = k(c), hit = Math.max(b < 0.18 ? 1 - b / 0.18 : 0, c < 0.18 ? 1 - c / 0.18 : 0);
      g('braccioS', 0, 0, -0.95 * kS + 0.62); g('braccioD', 0, 0, 0.95 * kD - 0.62); if (o.testa) o.testa.position.y -= hit * 0.05; R.sy = 1 - hit * 0.05; g('extra', w * 0.05 + hit * 0.08, 0, w2 * 0.04); break;
    }
    case 'mozzo': { // appoggiato al parapetto, poi spalla al fucile e rinculo
      respira(); if (!at) { const sb = ogni(9, 2.8, 4); g('busto', 0.12 - sb * 0.25, 0, 0.06); g('testa', 0.08 - sb * 0.3, sin(t * 0.55) * 0.7 * (1 - sb), 0.05); g('braccioD', -0.35, 0.25, -0.1); g('manoD', -1.35); g('polsoD', 0.2); g('braccioS', -0.35 - sb * 2.4, 0.3 - sb * 0.3, 0.15 + sb * 0.4); g('manoS', -1.1 + sb * 0.7); }
      else { const h = Math.min(1, su * 1.6 + giu); g('busto', 0.08 * h - giu * 0.22, -0.4 * h);  g('testa', 0.1 * h, 0.35 * h, -0.14 * h); R.avanti -= giu * 0.12; porta(m, 'D', punto(o.braccioD!.parent as THREE.Bone, -0.13, 0.24, 0.3), h, [-1, -0.6, 0]); dritto(o.polsoD, h, 0.05 - giu * 0.2); porta(m, 'S', punto(o.polsoD!, 0.03, -0.1, 0.42), h, [0.6, -1, 0]); } break;
    }
    case 'capitano': { // mano sul fianco e uncino che comanda il fuoco
      respira(1.8); const ba = ogni(8, 2.4, 3); g('gambaS', -0.1, 0.25, 0.05); g('testa', 0, sin(t * 0.5) * 0.4, 0); porta(m, 'S', punto(o.anca!, 0.31, 0.16, 0.14), 1, [1, -0.2, -0.7]);
      g('braccioD', -0.2 - 1.0 * ba - 2.6 * su - 1.5 * giu, 0.5 * ba, -0.15 - su * 0.2); g('manoD', -0.5 - 1.5 * ba + at * 0.4 - su * 0.5); g('busto', -su * 0.15 + giu * 0.22, -su * 0.25 + giu * 0.25); g('testa', -giu * 0.15); break;
    }
    case 'polena': { // respira col mare, si inarca e soffia nella conchiglia
      g('busto', w * 0.03 - su * 0.35 + giu * 0.3, 0, w2 * 0.05); g('testa', -su * 0.12 + giu * 0.12, 0, -w2 * 0.05); g('extra', w * 0.1 + giu * 0.2, 0, w2 * 0.12); if (o.busto) o.busto.scale.setScalar(1 + su * 0.06); break;
    }
  }
  return R;
}

/** entrata in campo: ognuno arriva a modo suo. k = secondi da quando è stato giocato */
export interface Arrivo { y: number; dietro: number; sy: number; s: number; rx: number; ry: number; /** momento in cui tocca terra */ tocca: number; dura: number; piega: number }
const TOCCA: Partial<Record<IdFigura, [number, number]>> = { scudiero: [0.4, 0.95], arcieri: [0.46, 0.85], golem: [0.62, 1.0], fungacci: [0.22, 0.7], cinghiale: [0.48, 0.95], strega: [0.55, 0.95], corvi: [0.5, 0.9], bombardiere: [0.36, 1.0], balestra: [0.34, 0.9], fungaia: [0.45, 1.0], bruna: [0.5, 1.05], vesper: [0.7, 1.05], medusa: [0.6, 1.0], talpa: [0.42, 1.0], castoro: [0.4, 1.0], granchio: [0.5, 1.0], spettro: [0.7, 1.1], tamburo: [0.36, 0.95] };
export function arrivo(id: IdFigura, k: number): Arrivo {
  const [tc, dura] = TOCCA[id] ?? [0.3, 0.75], a = stringi(k / tc), r = stringi((k - tc) / (dura - tc)), A: Arrivo = { y: 0, dietro: 0, sy: 1, s: 1, rx: 0, ry: 0, tocca: tc, dura, piega: 0 };
  const rimbalzo = (f: number) => (r > 0 && r < 1 ? 1 - cos(r * 9) * Math.exp(-r * 4.5) * f : 1);
  switch (id) {
    case 'scudiero': A.y = a < 1 ? sin(a * PI * 0.5 + PI * 0.5) * 4.2 : 0; A.dietro = (1 - a) * 2.4; A.rx = (1 - a) * 0.5; A.piega = r > 0 ? 1 - dolce(r) : a * 0.5; A.sy = rimbalzo(0.18); break;
    case 'arcieri': A.y = a < 1 ? sin(a * PI) * 2.0 + (1 - a) * 1.2 : 0; A.dietro = (1 - a) * 2.8; A.rx = -(1 - a) * PI * 2; A.piega = r > 0 ? 0.7 * (1 - dolce(r)) : 0.8; A.sy = rimbalzo(0.12); break;
    case 'golem': A.y = a < 1 ? -2.9 * (1 - esci(a)) : 0; A.ry = (1 - a) * 0.5; A.sy = rimbalzo(0.12); break;
    case 'fungacci': case 'fungaia': A.s = k < 0.04 ? 0.02 : molla(k / (dura * 0.75)); A.sy = 1 + (1 - a) * 0.6; A.y = id === 'fungacci' ? sin(stringi(k / dura) * PI) * 0.7 : 0; break;
    case 'cinghiale': A.dietro = 6 * (1 - esci(a)); A.y = a < 1 ? Math.abs(sin(a * 9)) * 0.25 : 0; A.rx = r > 0 ? -sin(r * PI) * 0.2 : 0.08; A.sy = rimbalzo(0.1); break;
    case 'strega': A.s = 0.02 + 0.98 * molla(k / tc); A.ry = (1 - esci(a)) * 9; A.y = (1 - dolce(a)) * 1.6; break;
    case 'corvi': A.y = 7.5 * (1 - esci(a)); A.dietro = 5 * (1 - esci(a)); A.rx = (1 - a) * 0.9; A.ry = sin(a * PI) * 0.7; break;
    case 'bombardiere': A.y = a < 1 ? 6.5 * (1 - a * a) : r < 0.45 ? sin((r / 0.45) * PI) * 0.75 : 0; A.rx = a < 1 ? a * PI * 2 : 0; A.sy = r > 0.45 ? 1 - cos((r - 0.45) * 12) * Math.exp(-(r - 0.45) * 7) * 0.25 : a >= 1 ? 1.08 : 1.1; break;
    case 'medusa': A.y = -1.2 * (1 - esci(a)) + sin(stringi(k / dura) * PI) * 0.5; A.s = 0.05 + 0.95 * molla(k / (dura * 0.8)); A.ry = (1 - esci(a)) * 4; break;
    case 'talpa': A.y = a < 1 ? -1.9 * (1 - esci(a * 1.4)) + sin(a * PI) * 1.3 : 0; A.ry = (1 - a) * (1 - a) * 9; A.sy = rimbalzo(0.2); break;
    case 'castoro': A.y = a < 1 ? 4.4 * (1 - a * a) : 0; A.dietro = (1 - a) * 1.6; A.rx = (1 - a) * -0.5; A.piega = r > 0 ? 0.8 * (1 - dolce(r)) : 0.5; A.sy = rimbalzo(0.16); break;
    case 'granchio': A.y = a < 1 ? 4.8 * (1 - a * a) : Math.abs(sin(r * PI * 2)) * 0.25 * (1 - r); A.ry = (1 - a) * 5; A.sy = rimbalzo(0.2); break;
    case 'spettro': A.y = (1 - dolce(a)) * 1.5; A.s = 0.1 + 0.9 * esci(a); A.sy = 1 + (1 - a) * 0.8; A.ry = (1 - esci(a)) * 3; break;
    case 'balestra': case 'tamburo': A.y = a < 1 ? 6.5 * (1 - a * a) : Math.abs(sin(r * PI * 2)) * 0.35 * (1 - r); A.rx = (1 - a) * -0.25; A.sy = rimbalzo(0.14); break;
    case 'bruna': A.y = a < 1 ? 7 * (1 - entra(a)) : 0; A.piega = r > 0 ? 1 - dolce(r) : 0; A.sy = a < 1 ? 1.1 : rimbalzo(0.22); break;
    case 'vesper': A.y = 5.5 * (1 - dolce(a)); A.ry = (1 - a) * (1 - a) * 5; A.piega = r > 0 ? 0.3 * (1 - r) : 0.25; break;
    default: A.y = (1 - entra(a)) * 6; A.sy = rimbalzo(0.25);
  }
  return A;
}
/** atterraggio: ginocchia piegate, e per chi ce l'ha il gesto finale */
export function posaArrivo(id: IdFigura, m: Modello, A: Arrivo, k: number) {
  const o = m.ossa, p = A.piega; if (k > A.dura) return 0;
  const g: Gira = (b, x = 0, y = 0, z = 0) => { const q = o[b]; if (q) { q.rotation.x += x; q.rotation.y += y; q.rotation.z += z; } };
  if (p > 0) for (const n of ['S', 'D']) { g(('gamba' + n) as Osso, -p * (n === 'S' ? 1 : 0.6)); g(('gamba' + n + '2') as Osso, p * 1.7); g(('piede' + n) as Osso, -p * 0.7); }
  if (id === 'scudiero') { g('braccioD', -1.6 * p, 0, -0.7 * p); g('busto', 0.4 * p); g('braccioS', -0.4 * p); }
  if (id === 'bruna') { const su = k < A.tocca ? 1 : 0; g('braccioD', -2.0 * su - 0.6 * p); g('manoD', 1.3 * Math.max(su, p)); g('busto', -0.35 * su + 0.6 * p); porta(m, 'S', punto(o.polsoD!, 0.02, -0.06, 0.36), dolce(Math.max(su, p)), [1, -0.5, -0.1]); }
  if (id === 'golem' && k < A.tocca) { g('braccioS', -2.6); g('braccioD', -2.6); g('testa', -0.4); }
  if (id === 'strega') { const h = Math.max(0, 1 - k / A.dura); g('braccioS', -1.2 * h, 0, 1.2 * h); g('braccioD', -1.2 * h, 0, -1.0 * h); }
  if (id === 'vesper' && k < A.tocca) { g('braccioS', 0, 0, 0.9); g('braccioD', 0, 0, -0.9); g('gambaS2', 0.5); }
  if (id === 'bombardiere' && k < A.tocca) { g('gambaS', -1.3); g('gambaD', -1.3); g('gambaS2', 1.8); g('gambaD2', 1.8); g('busto', 0.5); }
  if (id === 'castoro') { const su = k < A.tocca ? 1 : 0; g('braccioD', -1.9 * su - 0.5 * p); g('manoD', 1.0 * su); }
  if (id === 'granchio' && k < A.tocca) { g('braccioS', -0.8); g('braccioD', -0.8); }
  if (id === 'talpa' && k < A.tocca) { g('braccioS', -2.4); g('braccioD', -2.4); }
  return p * p * -0.3;
}

/** il colpo nel tempo: carica lenta, scatto, ritorno morbido */
export function curvaColpo(q: number, w: number, ritorno = 0.4) { return q < w * 0.72 ? -esci(q / (w * 0.72)) : q < w ? -1 + 2 * entra((q - w * 0.72) / (w * 0.28)) : 1 - dolce((q - w) / ritorno); }

/** esulta: alza al cielo la mano dell'arma, l'altra resta com'è; h segna il ritmo dei salti */
const ARMA: Partial<Record<IdFigura, ['S' | 'D', number]>> = { scudiero: ['D', -1.45], strega: ['D', -1.5], bruna: ['D', -1.4], arcieri: ['S', 0], vesper: ['S', 0], bombardiere: ['D', -1.2], castoro: ['D', -1.4], spettro: ['D', -1.4] };
export function esulta(id: IdFigura, m: Modello, h: number) {
  const o = m.ossa, a = ARMA[id]; if (o.testa) o.testa.rotation.x -= 0.22; if (o.busto) o.busto.rotation.x -= 0.08; if (!a) return;
  const [l, giro] = a, lato = l === 'S' ? 1 : -1, br = o[('braccio' + l) as Osso]; if (!br) return; const L = o[('mano' + l) as Osso]!.position.length() + (o[('polso' + l) as Osso]?.position.length() ?? 0.3), su = 0.8 + Math.abs(sin(h)) * 0.14;
  porta(m, l, punto(br.parent as THREE.Bone, 0, 0, 0).add(v3().copy(br.position)).add(v3().set(0.42 * L * lato, su * L, 0.3 * L)), 1, [1 * lato, -0.15, 0.1]); dritto(o[('polso' + l) as Osso], 1, giro);
}
