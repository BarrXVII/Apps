/** Dove si può essere colpiti: capsule attaccate alle ossa, e quanto si sente ogni punto. Solo geometria e numeri. */
import * as T from 'three';

export type Punto = 'testa' | 'mento' | 'gola' | 'petto' | 'pancia' | 'bacino' | 'braccio' | 'avambraccio' | 'mano' | 'coscia' | 'ginocchio' | 'stinco' | 'piede';
/** `o`: osso. `c`: centro rispetto all'osso. `a`: verso dell'asse. `h`: mezza lunghezza. */
export interface Bersaglio { o: number; dove: Punto; c: T.Vector3; a: T.Vector3; r: number; h: number }
/** `male`: quanto fa male. `barcolla`: quanto fa perdere l'equilibrio. */
export const EFFETTO: Record<Punto, { nome: string; male: number; barcolla: number }> = {
  testa: { nome: 'in testa', male: 1, barcolla: 1.15 }, mento: { nome: 'al mento', male: 1.15, barcolla: 1.75 }, gola: { nome: 'alla gola', male: 1.3, barcolla: 1.2 },
  petto: { nome: 'al petto', male: 1, barcolla: 0.9 }, pancia: { nome: 'al fegato', male: 1.1, barcolla: 1.1 }, bacino: { nome: 'sotto la cintura', male: 1.15, barcolla: 1 },
  braccio: { nome: 'al braccio', male: 0.85, barcolla: 0.5 }, avambraccio: { nome: 'al braccio', male: 0.7, barcolla: 0.35 }, mano: { nome: 'alla mano', male: 0.6, barcolla: 0.2 },
  coscia: { nome: 'alla coscia', male: 0.9, barcolla: 1.05 }, ginocchio: { nome: 'al ginocchio', male: 1.1, barcolla: 1.8 }, stinco: { nome: 'allo stinco', male: 0.85, barcolla: 1.3 }, piede: { nome: 'al piede', male: 0.6, barcolla: 0.8 },
};
/** Frazioni di massa del corpo umano (Zatsiorsky, corrette da de Leva): bacino e pancia, torace, testa, braccio, avambraccio con mano, coscia, gamba con piede. */
export const MASSE: Record<number, number> = { 0: 0.15, 1: 0.285, 2: 0.07, 3: 0.027, 4: 0.022, 6: 0.027, 7: 0.022, 9: 0.1416, 10: 0.057, 11: 0.1416, 12: 0.057 };

const D = new T.Vector3(), W = new T.Vector3(), C = new T.Vector3(), A = new T.Vector3();
/** Raggio (grosso `lasco`) contro capsula già in coordinate del mondo: a che distanza entra, oppure -1. */
export function raggioCapsula(da: T.Vector3, dir: T.Vector3, c: T.Vector3, a: T.Vector3, h: number, r: number) {
  W.subVectors(da, c); const B = dir.dot(a), d = dir.dot(W), e = a.dot(W), den = 1 - B * B; let u = den > 1e-4 ? (e - B * d) / den : 0; u = Math.max(-h, Math.min(h, u));
  const l = B * u - d; if (l < 0.02) return -1; const d2 = D.copy(da).addScaledVector(dir, l).sub(C.copy(c).addScaledVector(a, u)).lengthSq(); return d2 > r * r ? -1 : Math.max(0.02, l - Math.sqrt(r * r - d2));
}
/** Distanza di un punto dalla pelle della capsula (negativa se è dentro). */
export function distanzaCapsula(p: T.Vector3, c: T.Vector3, a: T.Vector3, h: number, r: number) { W.subVectors(p, c); const u = Math.max(-h, Math.min(h, W.dot(a))); return W.addScaledVector(A.copy(a), -u).length() - r; }

/** Equilibrio: un colpo di `impulso` N·s su un corpo di `massa` kg. Oltre 1 si va giù. */
export const sbilancia = (impulso: number, massa: number, dove: Punto) => (impulso / massa) * EFFETTO[dove].barcolla * 0.62;
/** Quanto velocemente si ritrova l'equilibrio, al secondo. */
export const RIPRESA = 0.42;

/** Quanto spinge ogni colpo, in newton per secondo: massa che c'è dietro per velocità con cui arriva. */
export const SPINTE: Record<string, number> = { jab: 13, diretto: 21, ganciosx: 23, ganciodx: 24, montante: 30, cazzotto: 75, superman: 42, basso: 27, frontale: 50, girato: 55, volante: 120, ginocchiata: 34, pestone: 46 };
/** `corsa`: quanto ti stai muovendo verso di lui, m/s. `peso`: chili dell'arma. */
export const spintaColpo = (id: string, peso: number, corsa: number, piede: boolean) => (SPINTE[id] ?? 20) * (piede ? 1 : 1 + peso * 0.42) + Math.max(0, corsa) * 3.2;
/** Da dove parte il colpo rispetto agli occhi: di lato, in su, avanti. I ganci arrivano di fianco, i montanti da sotto. */
export function partenza(id: string, dove: 'dx' | 'sx' | 'piede', arma: boolean, giro: number): [number, number, number] {
  const l = dove === 'sx' ? -1 : 1; if (dove === 'piede') return id === 'girato' ? [0.75, -0.35, 0.2] : id === 'basso' ? [0.6, -1.25, 0.1] : id === 'pestone' ? [0.1, -0.2, 0.35] : [0.1, -0.85, 0];
  if (arma) return giro === 1 ? [-0.65, 0.2, 0.25] : id === 'montante' ? [0.1, -0.9, 0.3] : [0.6, 0.3, 0.25]; if (id.startsWith('gancio')) return [0.6 * l, -0.05, 0.35]; if (id === 'montante') return [0.12, -0.8, 0.4]; return [0.2 * l, -0.2, 0];
}
