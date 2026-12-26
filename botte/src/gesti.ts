import * as T from 'three';
import type { IdSostanza } from './dati';

/*
 * I gesti partono dall'oggetto, non dalla mano. Ogni oggetto ha l'origine nel punto che va alla bocca (o al naso)
 * e l'asse Y che esce da lì: collo della bottiglia, filtro, bordo della tazza. Qui si dice dove va quel punto e
 * verso dove guarda; la mano ci arriva da sola, perché la presa è fissa e il gomito sta sempre in basso di lato.
 */
export type V3 = [number, number, number];
/** t, punto della bocca, asse verso la bocca */
export type Tappa = [number, V3, V3];
export interface Gesto { dur: number; effetto: number; avvio: number; uso: number; dx: Tappa[]; sx?: Tappa[]; /** dove sta il gomito (destra, sinistra) */ go: V3; gs?: V3; /** quanto si abbassa lo sguardo sulle mani */ occhio: number }

/** Lunghezza della cannuccia: dal naso alla riga. */
export const CANNUCCIA = 0.165;
const FUMO = (l: number): Tappa[] => [
  [0.12, [0.16, -0.34, -0.3], [-0.3, 0.2, 1]], [0.4, [0.006, -0.068, -0.082], [-0.12, -0.1, 1]], [0.8, [0.004, -0.066, -0.08], [-0.1, -0.14, 1]], [1.2 + l, [0.004, -0.064, -0.078], [-0.1, -0.2, 1]],
  [1.42 + l, [0.1, -0.1, -0.27], [-0.5, 0.25, 0.8]], [1.56 + l, [0.11, -0.11, -0.28], [-0.5, 0.3, 0.8]], [1.8 + l, [0.24, -0.42, -0.3], [-0.4, 0.4, 0.8]]];
/** `x`, `y`, `z`: la punta della sigaretta, vista dagli occhi. */
const ACCENDINO = (x: number, y: number, z: number): Tappa[] => [[0.2, [0.16, -0.42, -0.26], [-0.2, 1, 0]], [0.54, [-x, y - 0.034, z - 0.012], [-0.12, 1, 0.1]], [0.64, [-x, y - 0.024, z], [-0.1, 1, 0.14]], [0.9, [-x, y - 0.022, z], [-0.1, 1, 0.14]], [1.16, [0.2, -0.45, -0.26], [0.3, 1, 0]]];

/** Oltre ai vizi si beve la birra e si mangia: stesse mani, altri oggetti. */
export type IdCiboG = 'panino' | 'mela' | 'pizza' | 'arancino';
export type IdGesto = IdSostanza | 'birra' | IdCiboG;
export const CIBO: IdCiboG[] = ['panino', 'mela', 'pizza', 'arancino'];
const BASE: Record<IdSostanza, Gesto> = {
  // su dritta con l'etichetta in vista, poi collo alle labbra: il corpo resta di lato a destra e la mano non copre niente
  whisky: { go: [0.5, -0.5, 0.05], occhio: 0.08, dur: 1.72, effetto: 1.08, avvio: 0, uso: 0.68, dx: [
    [0.12, [0.24, -0.34, -0.46], [0.1, 1, 0.1]], [0.38, [0.13, 0.06, -0.5], [-0.06, 1, -0.1]], [0.48, [0.14, 0.045, -0.51], [0.02, 1, -0.16]],
    [0.68, [0.004, -0.095, -0.2], [-0.66, 0.16, 0.5]], [0.95, [0.002, -0.088, -0.2], [-0.72, -0.3, 0.5]], [1.28, [0.002, -0.084, -0.2], [-0.72, -0.42, 0.5]],
    [1.5, [0.14, 0, -0.48], [-0.05, 1, -0.05]], [1.72, [0.26, -0.42, -0.46], [0.15, 1, 0.1]]] },
  // la sinistra versa dalla moka, la destra beve dalla tazza tenendola per il manico
  moka: { go: [0.42, -0.55, 0.1], gs: [0.5, -0.6, 0.05], occhio: 0.16, dur: 1.85, effetto: 1.28, avvio: 0, uso: 1.05, dx: [
    [0.12, [0.16, -0.36, -0.42], [0.1, 1, 0]], [0.38, [0.03, -0.1, -0.43], [0, 1, 0.12]], [0.84, [0.03, -0.105, -0.43], [0, 1, 0.12]],
    [1.05, [-0.01, -0.105, -0.25], [-0.05, 0.86, 0.5]], [1.25, [-0.012, -0.085, -0.215], [-0.04, 0.55, 0.83]], [1.42, [-0.012, -0.078, -0.21], [-0.04, 0.42, 0.9]],
    [1.62, [0.06, -0.12, -0.42], [0.05, 1, 0.1]], [1.85, [0.2, -0.42, -0.42], [0.1, 1, 0]]],
    sx: [[0.12, [0.14, -0.3, -0.48], [0, 1, 0]], [0.36, [0.045, 0.015, -0.475], [0, 1, 0]], [0.48, [-0.02, 0.004, -0.43], [-0.5, 0.86, 0]], [0.76, [-0.02, 0.012, -0.43], [-0.66, 0.75, 0]], [0.88, [0.05, 0.0, -0.47], [0, 1, 0]], [1.08, [0.22, -0.42, -0.46], [0.1, 1, 0]]] },
  sigaretta: { go: [0.42, -0.5, 0.05], occhio: 0.24, dur: 1.8, effetto: 1.28, avvio: 0.44, uso: 0.72, dx: FUMO(0), sx: ACCENDINO(0.016, -0.049, -0.203) },
  canna: { go: [0.16, -0.6, 0.05], occhio: 0.24, dur: 1.92, effetto: 1.4, avvio: 0.44, uso: 0.72, dx: FUMO(0.12), sx: ACCENDINO(0.019, -0.044, -0.235) },
  funghi: { go: [0.42, -0.55, 0.05], occhio: 0.16, dur: 1.4, effetto: 0.86, avvio: 0, uso: 0.56, dx: [
    [0.12, [0.2, -0.34, -0.42], [0, 1, 0]], [0.36, [0.085, -0.035, -0.42], [-0.15, 1, 0.1]], [0.44, [0.09, -0.04, -0.43], [-0.1, 1, 0]], [0.56, [0.006, -0.062, -0.17], [-0.75, 0.45, 0.6]],
    [0.68, [0.03, -0.08, -0.23], [-0.7, 0.55, 0.6]], [0.8, [0.006, -0.056, -0.15], [-0.75, 0.4, 0.62]], [0.92, [0.006, -0.058, -0.15], [-0.75, 0.4, 0.62]], [1.12, [0.14, -0.14, -0.38], [-0.4, 1, 0.3]], [1.4, [0.26, -0.42, -0.4], [0, 1, 0]]] },
  // la cannuccia (dx) la guida il vassoio: qui ci sono solo entrata e uscita
  polvere: { go: [0.5, -0.45, 0.05], occhio: 0.33, dur: 1.95, effetto: 1.44, avvio: 0, uso: 0.55, dx: [[0.12, [0.2, -0.3, -0.26], [-0.4, 0.8, 0.4]], [0.42, [0.09, -0.02, -0.2], [-0.4, 0.8, 0.4]], [1.5, [0.07, -0.01, -0.24], [-0.4, 0.8, 0.4]], [1.95, [0.24, -0.4, -0.26], [-0.4, 0.8, 0.4]]],
    sx: [[0.12, [0.12, -0.4, -0.38], [0, 1, 0.3]], [0.36, [0.045, -0.15, -0.33], [0, 1, 0.42]], [1.46, [0.045, -0.148, -0.33], [0, 1, 0.42]], [1.62, [0.05, -0.17, -0.36], [0.1, 1, 0.3]], [1.92, [0.18, -0.46, -0.38], [0, 1, 0.3]]] },
};
const COLTI = { go: [0.42, -0.55, 0.12] as V3, occhio: 0.14, dur: 1.5, effetto: 0.95, avvio: 0, uso: 0.56, dx: [
  [0.12, [0.2, -0.36, -0.42], [0, 1, 0]], [0.36, [0.08, -0.06, -0.44], [-0.2, 1, 0.1]], [0.42, [0.085, -0.065, -0.44], [-0.15, 1, 0]], [0.56, [0.004, -0.07, -0.17], [-0.45, 0.35, 0.8]],
  [0.7, [0.03, -0.1, -0.26], [-0.4, 0.5, 0.75]], [0.84, [0.004, -0.07, -0.155], [-0.45, 0.3, 0.82]], [0.96, [0.004, -0.072, -0.155], [-0.45, 0.3, 0.82]], [1.18, [0.14, -0.16, -0.38], [-0.3, 1, 0.3]], [1.5, [0.26, -0.44, -0.4], [0, 1, 0]]] as Tappa[] };
export const GESTI: Record<IdGesto, Gesto> = { ...BASE, birra: BASE.whisky, panino: COLTI, mela: COLTI, pizza: { ...COLTI, go: [0.9, -0.3, -0.05], dx: [
  [0.12, [0.2, -0.3, -0.42], [-0.2, 0.97, 0.1]], [0.36, [0.03, 0.01, -0.36], [-0.25, 0.97, 0.05]], [0.44, [0.03, 0.005, -0.36], [-0.25, 0.97, 0.05]], [0.56, [0.004, -0.085, -0.17], [-0.3, 0.05, 0.95]],
  [0.7, [0.03, -0.03, -0.3], [-0.3, 0.8, 0.5]], [0.84, [0.004, -0.085, -0.155], [-0.3, 0, 0.95]], [0.96, [0.004, -0.087, -0.155], [-0.3, 0, 0.95]], [1.18, [0.12, -0.12, -0.36], [-0.3, 0.9, 0.3]], [1.5, [0.26, -0.44, -0.4], [0, 0.9, 0.3]]] }, arancino: COLTI };
/** Le due righe: quando comincia, quando finisce, a che altezza del vassoio, in che verso si tira. */
export const RIGHE = [{ da: 0.55, a: 0.92, z: -0.018, v: 1 }, { da: 1.08, a: 1.42, z: 0.02, v: -1 }];

export function lungo(tappe: Tappa[], t: number, p: T.Vector3, a: T.Vector3) {
  let i = 0; while (i < tappe.length - 2 && t >= tappe[i + 1][0]) i++;
  const A = tappe[i], B = tappe[i + 1], u = T.MathUtils.clamp((t - A[0]) / (B[0] - A[0]), 0, 1), k = u * u * (3 - 2 * u);
  p.set(...A[1]).lerp(TV.set(...B[1]), k); a.set(...A[2]).normalize().lerp(TV.set(...B[2]).normalize(), k).normalize();
}
const TV = new T.Vector3();
const onda = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
/** Quanto si piega la testa durante il gesto. */
export function testa(id: IdGesto, t: number) {
  if (id === 'whisky' || id === 'birra') return onda(t, 0.55, 1.5) * 0.24; if (id === 'moka') return onda(t, 1, 1.6) * 0.16 - onda(t, 0.2, 1) * 0.05;
  if (id === 'polvere') return t < 1.42 ? -0.22 * T.MathUtils.smoothstep(t, 0.25, 0.55) : onda(t, 1.38, 1.95) * 0.2;
  if (id === 'funghi' || CIBO.includes(id as IdCiboG)) return onda(t, 0.5, 1) * 0.05; return onda(t, 1.1, 1.75) * 0.09;
}

/** Come le dita stringono un oggetto: angoli delle falangi, apertura, pollice, e l'oggetto visto dalla mano. */
export interface Presa { dita: number[][]; apri: number[]; poll: [number, number][]; m: T.Matrix4 }
export const LX = [-0.034, -0.011, 0.0115, 0.033], LZ0 = [-0.098, -0.098, -0.098, -0.09], LU = [[0.047, 0.031, 0.025], [0.052, 0.034, 0.026], [0.048, 0.031, 0.025], [0.039, 0.025, 0.021]];
const LP = [0.045, 0.036, 0.03], POLLICE: V3 = [-0.036, -0.008, -0.03], RD = 0.0185;
/** Punti lungo una catena di ossa: fine di ogni falange. */
function catena(base: V3, l: number[], rot: [number, number][]) {
  const m = new T.Matrix4().makeTranslation(...base), r: T.Vector3[] = [];
  rot.forEach(([x, y], i) => { m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, 0))).multiply(new T.Matrix4().makeTranslation(0, 0, -l[i])); r.push(new T.Vector3().setFromMatrixPosition(m)); });
  return r;
}
/** Cerca gli angoli che portano la punta dove serve, senza piegare le dita al contrario. */
function cerca(x: number[], lim: [number, number][], costo: (x: number[]) => number) {
  let b = costo(x);
  for (let passo = 0.3; passo > 0.004; passo *= 0.72) for (let giro = 0; giro < 5; giro++) for (let i = 0; i < x.length; i++) for (const s of [-1, 1]) {
    const v = x[i]; x[i] = T.MathUtils.clamp(v + s * passo, ...lim[i]); const c = costo(x); if (c < b) b = c; else x[i] = v;
  }
  return x;
}
const ditoSu = (f: number, punta: T.Vector3) => { const x = cerca([0.6, 0.7, 0.4], [[0, 1.6], [0.05, 1.7], [0, 1.1]], (x) => catena([LX[f], 0.004, LZ0[f]], LU[f], [[-x[0], 0], [-x[1], 0], [-x[2], 0]])[2].distanceToSquared(punta) + 2e-6 * (x[2] - 0.6 * x[1]) ** 2); return x; };
function polliceSu(punta: T.Vector3, asse?: { y: number; z: number; r: number }): [number, number][] {
  const g = (x: number[]) => catena(POLLICE, LP, [[x[0], x[1]], [x[2], x[3]], [x[4], 0]]);
  const x = cerca([-0.9, 0.2, 0, 0, 0], [[-1.9, 0.2], [-0.6, 1.2], [-0.9, 0.7], [-0.9, 0.3], [-0.9, 0.6]], (x) => {
    const p = g(x); let c = p[2].distanceToSquared(punta) + 3e-6 * (x[2] ** 2 + x[3] ** 2 + x[4] ** 2);
    if (asse) for (const q of [p[0], p[0].clone().lerp(p[1], 0.5), p[1], p[1].clone().lerp(p[2], 0.5)]) { const d = asse.r + 0.0215 - Math.hypot(q.y - asse.y, q.z - asse.z); if (d > 0) c += d * d * 3; }
    return c;
  });
  return [[x[0], x[1]], [x[2], x[3]], [x[4], 0]];
}
const base = (x: T.Vector3, y: T.Vector3, o: T.Vector3) => { y.normalize(); const z = x.clone().cross(y).normalize(); return new T.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(o); };

/** Pugno attorno a un cilindro (bottiglia, tazza, manico): le dita si chiudono finché non lo toccano. `giu`: distanza dalla bocca. */
export function presaCilindro(r: number, giu: number, avvolge = true): Presa {
  const y = -(0.0295 + r), z = -0.07 - Math.min(0.012, r * 0.2); const dita: number[][] = [];
  for (let f = 0; f < 4; f++) {
    const a: number[] = [];
    for (let j = 0; j < 3; j++) { let v = 0; for (; v < 1.75; v += 0.03) { const p = catena([LX[f], 0.004, LZ0[f]], LU[f].slice(0, j + 1), [...a, v].map((q) => [-q, 0] as [number, number])); const e = p[j], i = j ? p[j - 1] : new T.Vector3(LX[f], 0.004, LZ0[f]); if ([0.35, 0.6, 0.85, 1, 1.12].some((k) => { const q = i.clone().lerp(e, k); return Math.hypot(q.y - y, q.z - z) < r + RD * [1, 0.92, 0.84][j]; })) break; } a.push(v); }
    dita.push(a);
  }
  const poll = avvolge ? polliceSu(new T.Vector3(-0.052, y - (r + 0.0185) * 0.62, z + (r + 0.0185) * 0.78), { y, z, r }) : ([[-0.55, 0.75], [-0.1, -0.25], [-0.15, -0.2]] as [number, number][]);
  return { dita, apri: [0.03, 0.01, -0.01, -0.03], poll, m: base(new T.Vector3(0, 0, 1), new T.Vector3(-1, 0, 0), new T.Vector3(-giu, y, z)) };
}
/** Manico verticale di lato (tazza, moka): il corpo resta fuori dal pugno. `dx`, `dy`: dove sta il manico rispetto all'origine. */
export function presaManico(r: number, dx: number, dy: number): Presa {
  const pr = presaCilindro(r, 0), c = new T.Vector3().setFromMatrixPosition(pr.m), su = new T.Vector3(-Math.cos(0.4), 0, -Math.sin(0.4)), verso = new T.Vector3(0, 0.8, 0.6), x = verso.addScaledVector(su, -verso.dot(su)).normalize(), z = verso.clone().cross(su);
  pr.m.makeBasis(x, su, z).setPosition(c.addScaledVector(verso, -dx).addScaledVector(su, -dy)); return pr;
}
/** Punta di pollice, indice e medio, come si tiene una cannuccia: l'altro capo si allontana dal palmo e non tocca le dita chiuse. */
export function presaPunta(r: number, giu: number, piega = 0.6): Presa {
  const c = new T.Vector3(-0.034, -0.07, -0.112), su = new T.Vector3(-Math.cos(piega), Math.sin(piega), 0);
  const medio = c.clone().addScaledVector(su, -0.026);
  return { dita: [ditoSu(0, c.clone().add(new T.Vector3(0, 0.003, -(r + 0.0152)))), ditoSu(1, medio.add(new T.Vector3(0, 0.002, -(r + 0.0155)))), [0.75, 0.9, 0.55], [0.6, 0.8, 0.5]], apri: [0, 0, -0.06, -0.14], poll: polliceSu(c.clone().add(new T.Vector3(-0.002, -0.004, r + 0.0165))), m: base(new T.Vector3(0, 0, 1), su.clone(), c.clone().addScaledVector(su, giu)) };
}
/** Tra indice e medio, distesi e un po' aperti: il filtro esce dal lato del palmo. */
export function presaDueDita(r: number, giu: number): Presa {
  const d = [0.3, 0.38, 0.25], ap = [0.1 + r * 9, -0.08 - r * 9];
  const mez = [0, 1].map((f) => { const p = catena([LX[f], 0.004, LZ0[f]], LU[f], d.map((q, j) => [-q, j ? 0 : ap[f]])); return p[0].clone().lerp(p[1], 0.62); });
  const c = mez[0].clone().lerp(mez[1], 0.5), an = d[0] + d[1], palmo = new T.Vector3(0, -Math.cos(an), Math.sin(an));
  return { dita: [d, d, [0.85, 1.05, 0.7], [1.0, 1.2, 0.8]], apri: [...ap, -0.05, -0.12], poll: [[-0.5, 0.35], [-0.2, -0.25], [-0.25, -0.1]], m: base(new T.Vector3(1, 0, 0), palmo, c.addScaledVector(palmo, giu)) };
}
/** Palmo in su, il vassoio ci sta appoggiato sopra. */
export function presaVassoio(gira: number): Presa {
  return { dita: [[0.12, 0.2, 0.15], [0.1, 0.18, 0.15], [0.12, 0.2, 0.15], [0.16, 0.24, 0.2]], apri: [0.14, 0.04, -0.06, -0.16], poll: [[-0.1, 1.0], [0.1, -0.1], [0.1, -0.1]], m: base(new T.Vector3(Math.cos(gira), 0, Math.sin(gira)), new T.Vector3(0, -1, 0), new T.Vector3(0, -0.044, -0.09)) };
}
const mU = new T.Matrix4(), mW = new T.Matrix4(), v = new T.Vector3(), w = new T.Vector3(), u = new T.Vector3();
/** Dove dev'essere la mano perché l'oggetto stia in `p` con l'asse `a` e il gomito verso `gomito`. */
/** Impugnatura di pistola: tre dita attorno, l'indice disteso fino al grilletto. */
export function presaPistola(r: number): Presa { const pr = presaCilindro(r, 0.006), g = new T.Vector3(-0.037, 0.036, -0.013).applyMatrix4(pr.m); const d = pr.dita.map((x) => [...x]); d[0] = ditoSu(0, g); return { ...pr, dita: d, apri: [0.06, 0.01, -0.01, -0.03] }; }
export function manoPer(pr: Presa, p: T.Vector3, a: T.Vector3, gomito: T.Vector3, pos: T.Vector3, q: T.Quaternion) {
  u.setFromMatrixColumn(pr.m, 1).normalize(); v.set(0, 0, 1).addScaledVector(u, -u.z).normalize(); mU.makeBasis(u, v, w.crossVectors(u, v));
  v.copy(gomito).sub(p); v.addScaledVector(a, -v.dot(a)).normalize(); mW.makeBasis(a, v, w.crossVectors(a, v)).multiply(mU.transpose()); q.setFromRotationMatrix(mW);
  pos.setFromMatrixPosition(pr.m).applyQuaternion(q).negate().add(p);
}
