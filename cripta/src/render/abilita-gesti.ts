/**
 * I GESTI delle abilita': famiglie di mosse col corpo intero. Ogni famiglia ha la sua carica, il suo colpo e il suo
 * recupero; i numeri cambiano da abilita' ad abilita', cosi' due eroi non fanno la stessa cosa.
 * `c` = secondi al colpo (la durata vera della carica). Pose e tempi seguono pixelfx (Patch / Hugo Duprez, MIT).
 */
import { mossa, type Mossa, type Posa } from './recita';

const pu = (bx: number, b: number) => 1.309 - bx - b;
/** braccio dell'arma, con la lama che punta a `b` (0 in giu', 1.57 davanti, 3.1 in alto) */
export const B = (bx: number, bz: number, b: number, z = 0): Posa => ({ bx, bz, polso: pu(bx, b), polsoZ: z });
export const T = (bx: number, bz: number, z = 0): Posa => ({ bx, bz, polso: 1.25, polsoZ: z });
export const A = (ax: number, az = 0, ay = 0): Posa => ({ ax, az, ay });
export const P = (gs: number, gd: number, apre = 0): Posa => ({ gs, gd, apre });
/** corpo: giro, china, avanti, tozzo, su, fianco */
export const C = (giro: number, china = 0, avanti = 0, tozzo = 0, su = 0, fianco = 0): Posa => ({ giro, china, avanti, tozzo, su, fianco });
export const GIU: Posa = { ...B(-0.35, 0.1, 0.9), ...A(-0.3, 0.12), ...C(0, 0.06), ...P(-0.1, 0.1, 0.05), testa: 0, mento: 0 };
type Chiavi = Parameters<typeof mossa>[1]['chiavi'];
/** gesto d'abilita': comanda sopra tutto; i tempi delle chiavi sono in secondi, il contatto al rilascio */
export const gesto = (nome: string, contatto: number, fine: number, chiavi: Chiavi, peso = 0.8): Mossa => mossa(nome, { contatto, fine, sopra: true, peso, chiavi });

/** SCHIANTO: alza a due mani, salta e pianta a terra */
export const schianto = (n: string, c: number, o: { salto?: number; torce?: number; fermo?: number; fine?: number; ginocchio?: number } = {}) => {
  const s = o.salto ?? 0.25, g = o.torce ?? 0.2, k = o.ginocchio ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.75), [
    [c * 0.32, { ...B(-0.8, 0.7, 0.8), ...A(-0.7, 0.7), ...C(g * 2, 0.4, -0.04, 0.24), ...P(-0.3, 0.3, 0.2) }, 'esce'],
    [c * 0.76, { ...B(-3.05, 0.2, 3.8), ...A(-2.95, 0.3), ...C(g, -0.42, -0.06, -0.16, s * 0.55), ...P(-0.6, 0.35, 0.12), mento: -0.3 }, 'dolce'],
    [c * 0.9, { ...C(g, -0.5, 0.05, -0.18, s), ...P(0.4, 0.8, 0.08) }, 'esce'],
    [c, { ...B(-0.85, -0.1, 0.75), ...A(-0.9, 0.1), ...C(-0.1, 0.8, 0.28, 0.34, 0), ...P(-0.95 - k, 0.8 + k, 0.25), mento: 0.2 }, 'entra'],
    [c + (o.fermo ?? 0.2), {}],
    [c + (o.fine ?? 0.75), GIU],
  ], 1);
};
/** PALMO A TERRA: in ginocchio, una mano raccoglie dall'alto e preme il suolo */
export const palmo = (n: string, c: number, o: { lato?: number; tiene?: number; fine?: number } = {}) => {
  const l = o.lato ?? 1;
  return gesto(n, c, c + (o.fine ?? 0.8), [
    [c * 0.35, { ...B(0.3, 0.5, 1.4), ...A(-2.8, 0.5), ...C(-0.5 * l, -0.2, 0, -0.1, 0.05), ...P(-0.2, 0.2, 0.1), mento: -0.4 }, 'esce'],
    [c * 0.72, { ...A(-3.1, 0.1), ...C(-0.7 * l, -0.3, -0.04, -0.12, 0.14), ...P(-0.5, 0.3) }, 'dolce'],
    [c, { ...B(0.6, 0.6, 1.7), ...A(-1.25, 0.05), ...C(0.35 * l, 0.95, 0.24, 0.4, 0), ...P(-1.3, 1.0, 0.1), mento: 0.1 }, 'entra'],
    [c + (o.tiene ?? 0.35), { ...C(0.3 * l, 0.88, 0.22, 0.34) }, 'dolce'],
    [c + (o.fine ?? 0.8), GIU],
  ], 0.7);
};
/** TIRO: tende (alto = verso il cielo) e scocca; il rinculo lo porta indietro */
export const tira = (n: string, c: number, o: { alto?: number; ginocchio?: number; salto?: number; fine?: number } = {}) => {
  const h = o.alto ?? 0, k = o.ginocchio ?? 0, s = o.salto ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.6), [
    [c * 0.3, { bx: -0.7, bz: 0.2, polso: 0, ax: -2.9, az: -0.6, ...C(-0.6, 0.2, 0, 0.12), ...P(-0.2, 0.3, 0.08) }, 'esce'],
    [c * 0.66, { bx: -1.5 - h, bz: 0.15, polso: 0.1, ax: -1.5 - h, az: -1.1, ...C(-1.3, -0.05 - h * 0.22, -0.02, 0.04 + k * 0.1), ...P(-0.4 - k * 0.6, 0.45 + k * 0.5, 0.06), mento: -h * 0.4 }, 'dolce'],
    [c * 0.94, { ax: -1.35 - h, az: -1.75, ...C(-1.42, -0.12 - h * 0.25, -0.06, 0.08 + k * 0.1) }, 'dolce'],
    [c, { bx: -1.75 - h, ax: -1.1 - h, az: -2.6, ...C(-1.5, -0.24 - h * 0.2, -0.16, -0.1, s), ...P(-0.6, 0.65 - s) }, 'scatta'],
    [c + 0.16, { ax: -0.8, az: -2.0, ...C(-1.3, 0.08, -0.12, 0.14, 0) }, 'esce'],
    [c + (o.fine ?? 0.6), GIU],
  ], 0.6);
};
/** LANCIO: il braccio va dietro la schiena, il corpo gira e scaglia */
export const lancia = (n: string, c: number, o: { basso?: number; giro?: number; salto?: number; fine?: number } = {}) => {
  const b = o.basso ?? 0, g = o.giro ?? 1, s = o.salto ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.6), [
    [c * 0.4, { ...T(b ? 0.7 : -1.9, 0.9, 0.4), ...A(-1.5, 0.2), ...C(1.2 * g, b ? 0.35 : -0.12, -0.14, 0.12), ...P(0.25, -0.35, 0.1) }, 'esce'],
    [c * 0.8, { ...T(b ? 1.0 : -2.7, 0.7, 0.6), ...A(-1.7, -0.1), ...C(1.45 * g, b ? 0.45 : -0.26, -0.18, 0.05, s), ...P(-0.6, 0.35) }, 'dolce'],
    [c, { ...T(-1.45, -0.15, -0.2), ...A(0.6, 0.6), ...C(-0.6 * g, 0.42, 0.34, -0.06, s * 0.4), ...P(-0.95, 0.85) }, 'entra'],
    [c + 0.12, { ...T(-0.8, -0.8, -0.5), ...C(-1.0 * g, 0.52, 0.34, 0.1, 0) }, 'esce'],
    [c + (o.fine ?? 0.6), GIU],
  ], 0.6);
};
/** SPINTA: raccoglie fra le mani al fianco e spinge avanti con tutto il corpo; `tiene` = resta a braccia tese */
export const spinta = (n: string, c: number, o: { tiene?: number; fine?: number; torce?: number } = {}) => {
  const g = o.torce ?? 1, h = o.tiene ?? 0.15;
  return gesto(n, c, c + h + (o.fine ?? 0.5), [
    [c * 0.35, { ...B(-0.9, -0.3, 1.8), ...A(-0.9, -0.3), ...C(0.7 * g, 0.2, -0.05, 0.14), ...P(-0.25, 0.35, 0.12) }, 'esce'],
    [c * 0.82, { ...B(-0.35, -0.2, 1.7), ...A(-0.4, -0.35), ...C(1.15 * g, 0.34, -0.2, 0.24), ...P(-0.3, 0.6, 0.16) }, 'dolce'],
    [c, { ...B(-1.6, -0.1, 1.6), ...A(-1.6, -0.05), ...C(-0.1, 0.3, 0.32, -0.1), ...P(-1.0, 0.95, 0.06) }, 'entra'],
    [c + h * 0.5, { ...C(-0.08, 0.22, 0.24, 0) }, 'dolce'],
    [c + h, { ...B(-1.65, -0.05, 1.65), ...C(0, 0.26, 0.26, 0.02) }, 'dolce'],
    [c + h + (o.fine ?? 0.5), GIU],
  ], 0.6);
};
/** CIELO: chiama dall'alto e tira giu' con tutte e due le braccia */
export const cielo = (n: string, c: number, o: { punta?: number; fine?: number; torce?: number } = {}) => {
  const p = o.punta ?? 0.08, g = o.torce ?? 0.2;
  return gesto(n, c, c + (o.fine ?? 0.8), [
    [c * 0.28, { ...B(-0.6, 0.7, 0.6), ...A(-0.6, 0.7), ...C(-g, 0.35, 0, 0.2), ...P(-0.15, 0.2, 0.12) }, 'esce'],
    [c * 0.62, { ...B(-2.9, 0.35, 3.1), ...A(-2.9, 0.35), ...C(0, -0.22, 0, -0.14, p), ...P(-0.05, 0.05, 0.06), mento: -0.55 }, 'molla'],
    [c * 0.88, { ...B(-3.15, 0.1, 3.3), ...A(-3.15, 0.1), ...C(g, -0.34, -0.05, -0.18, p * 1.6) }, 'dolce'],
    [c, { ...B(-0.7, 0.35, 0.9), ...A(-0.7, 0.35), ...C(-g, 0.6, 0.12, 0.26, 0), ...P(-0.5, 0.45, 0.2), mento: 0.15 }, 'entra'],
    [c + 0.2, {}],
    [c + (o.fine ?? 0.8), GIU],
  ], 0.8);
};
/** EVOCA: le mani spazzano il suolo e lo sollevano, palmi in su */
export const evoca = (n: string, c: number, o: { tiene?: number; fine?: number; largo?: number } = {}) => {
  const w = o.largo ?? 0.7;
  return gesto(n, c, c + (o.fine ?? 0.9), [
    [c * 0.42, { ...B(-0.7, -0.2, 0.5), ...A(-0.7, -0.2), ...C(0.3, 0.75, 0.05, 0.36), ...P(-0.45, 0.45, 0.2), mento: 0.3 }, 'esce'],
    [c * 0.8, { ...B(-1.2, w, 1.5), ...A(-1.2, w), ...C(0.05, 0.25, 0, 0.14), ...P(-0.3, 0.3, 0.2) }, 'dolce'],
    [c, { ...B(-2.35, w * 1.2, 2.7), ...A(-2.35, w * 1.2), ...C(0, -0.32, 0, -0.18, 0.12), ...P(-0.1, 0.1, 0.16), mento: -0.4 }, 'entra'],
    [c + (o.tiene ?? 0.35), { ...C(0, -0.26, 0, -0.06, 0.02) }, 'dolce'],
    [c + (o.fine ?? 0.9), GIU],
  ], 0.6);
};
/** VORTICE: si avvita e scatena uno o piu' giri a braccia larghe */
export const vortice = (n: string, c: number, giri: number, o: { durata?: number; fine?: number; basso?: number } = {}) => {
  const d = o.durata ?? 0.3 * giri, b = o.basso ?? 0;
  return gesto(n, c, c + d + (o.fine ?? 0.45), [
    [c * 0.4, { ...T(-1.1, 1.2, 0.6), ...A(-1.1, 1.0), ...C(1.1, 0.2 + b, 0, 0.12), ...P(-0.25, 0.25, 0.15), anche: 0.3 }, 'esce'],
    [c * 0.9, { ...T(-1.2, -0.7, 0.4), ...A(-1.1, 0.4), ...C(1.6, 0.35 + b, -0.05, 0.26), ...P(-0.4, 0.4, 0.2) }, 'dolce'],
    [c, { ...T(-1.4, 0.9, 0), ...A(-1.4, 1.2), ...C(0.6, 0.05 + b, 0, -0.08, 0.1), ...P(-0.3, 0.45, 0.12), anche: 0 }, 'entra'],
    [c + d, { ...T(-1.4, 0.7, 0), ...A(-1.35, 1.1), ...C(0.6 - Math.PI * 2 * giri, 0.1 + b, 0, -0.04, 0.06) }, 'linea'],
    [c + d + 0.12, { ...T(-0.9, -0.9, -0.4), ...C(-0.4 - Math.PI * 2 * giri, 0.4, 0.1, 0.24, 0), ...P(-0.7, 0.7, 0.16) }, 'esce'],
    [c + d + (o.fine ?? 0.45), { ...GIU, giro: -Math.PI * 2 * giri, anche: 0.75 }],
  ], 0.9);
};
/** AFFONDO: arretra tutto e si allunga in una riga sola */
export const affondo = (n: string, c: number, o: { fine?: number; fermo?: number; alto?: number } = {}) => {
  const h = o.alto ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.6), [
    [c * 0.4, { ...B(0.4, 0.2, 1.6 + h), ...A(-1.5, 0.2), ...C(1.0, 0.12, -0.12, 0.14), ...P(-0.45, 0.35, 0.05) }, 'esce'],
    [c * 0.88, { ...B(0.85, 0.25, 1.55 + h), ...A(-1.65, 0), ...C(1.35, 0.2, -0.26, 0.2), ...P(-0.3, 0.5, 0.06) }, 'dolce'],
    [c, { ...B(-1.62, 0.2, 1.57 + h), ...A(0.9, -0.7), ...C(-0.8, 0.42, 0.7, -0.14), ...P(-1.15, 1.05) }, 'entra'],
    [c + (o.fermo ?? 0.18), { ...C(-0.8, 0.42, 0.72, -0.06) }, 'esce'],
    [c + (o.fine ?? 0.6), GIU],
  ], 0.8);
};
/** FENDENTE largo: verso = 1 da destra a sinistra, -1 di ritorno; alto > 0 comincia dalla spalla */
export const fende = (n: string, c: number, o: { verso?: number; alto?: number; salto?: number; fine?: number } = {}) => {
  const v = o.verso ?? 1, h = o.alto ?? 0, s = o.salto ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.65), [
    [c * 0.4, { ...T(-1.3 - h, 1.1 * v, 0.6 * v), ...A(-1.0, 0.7), ...C(1.0 * v, 0.15, -0.05, 0.14), ...P(-0.3, 0.35, 0.12) }, 'esce'],
    [c * 0.86, { ...T(-1.6 - h, 1.45 * v, 0.9 * v), ...A(-1.3, 0.2), ...C(1.65 * v, 0.1 - h * 0.15, -0.14, 0.2, s), ...P(-0.2, 0.45, 0.14) }, 'dolce'],
    [c, { ...T(-1.4 + h * 0.4, -0.2 * v, 0), ...A(-0.4, 0.7), ...C(-0.5 * v, 0.34, 0.32, -0.08, s * 0.3), ...P(-0.9, 0.8, 0.06) }, 'entra'],
    [c + 0.1, { ...T(-1.0 + h * 0.5, -1.2 * v, -0.4 * v), ...C(-1.35 * v, 0.42, 0.3, 0.1, 0) }, 'esce'],
    [c + 0.22, {}],
    [c + (o.fine ?? 0.65), GIU],
  ], 0.9);
};
/** URLO: si chiude come una molla, poi spalanca il petto al cielo e trema */
export const urla = (n: string, c: number, o: { tiene?: number; fine?: number; avanti?: number } = {}) => {
  const d = o.tiene ?? 0.4, f = o.avanti ?? 0;
  return gesto(n, c, c + d + (o.fine ?? 0.45), [
    [c * 0.5, { ...B(-0.9, -0.6, 1.0), ...A(-0.9, -0.6), ...C(0.15, 0.6, -0.05, 0.34), ...P(-0.3, 0.35, 0.2), mento: 0.4 }, 'esce'],
    [c * 0.88, { ...C(0.25, 0.78, -0.08, 0.42) }, 'dolce'],
    [c, { ...B(-0.7, 1.1, 1.1), ...A(-0.7, 1.1), ...C(0, f ? 0.15 : -0.45, f * 0.25, -0.2, 0.12), ...P(-0.45, 0.45, 0.3), mento: f ? -0.2 : -0.7 }, 'entra'],
    [c + d * 0.33, { ...C(0.07, f ? 0.2 : -0.38, f * 0.25, -0.1, 0), testa: 0.12 }, 'dolce'],
    [c + d * 0.66, { ...C(-0.07, f ? 0.16 : -0.42, f * 0.28, -0.13, 0.02), testa: -0.12 }, 'dolce'],
    [c + d, { ...C(0, f ? 0.2 : -0.34, f * 0.25, -0.05, 0), testa: 0 }, 'dolce'],
    [c + d + (o.fine ?? 0.45), GIU],
  ], 0.8);
};
/** SOFFIO: gonfia il petto all'indietro e lo svuota in avanti, tenendo la posa */
export const soffia = (n: string, c: number, tiene: number, o: { fine?: number } = {}) =>
  gesto(n, c, c + tiene + (o.fine ?? 0.4), [
    [c * 0.45, { ...B(0.2, 0.7, 1.2), ...A(0.2, 0.7), ...C(0, -0.3, -0.1, -0.12, 0.03), ...P(-0.2, 0.35, 0.1), mento: -0.3 }, 'esce'],
    [c * 0.9, { ...B(0.6, 0.9, 1.5), ...A(0.6, 0.9), ...C(0, -0.5, -0.18, -0.22, 0.06), mento: -0.5 }, 'dolce'],
    [c, { ...B(0.9, 0.5, 1.7), ...A(0.9, 0.5), ...C(0, 0.55, 0.3, 0.18, 0), ...P(-0.85, 0.75, 0.16), mento: -0.3 }, 'entra'],
    [c + tiene * 0.5, { ...C(0.18, 0.5, 0.26, 0.1), testa: 0.1 }, 'dolce'],
    [c + tiene, { ...C(-0.18, 0.5, 0.26, 0.12), testa: -0.1 }, 'dolce'],
    [c + tiene + (o.fine ?? 0.4), GIU],
  ], 0.6);
/** GUARDIA: un passo, lo scudo (o l'arma) davanti e si pianta */
export const pianta = (n: string, c: number, o: { fine?: number; colpi?: number } = {}) => {
  const k = o.colpi ?? 1, chiavi: Chiavi = [
    [c * 0.4, { ...B(-0.6, 0.6, 0.8), ...A(-0.4, 1.0), ...C(-0.7, 0.1, -0.05, -0.08, 0.1), ...P(-0.9, 0.2, 0.1) }, 'esce'],
    [c * 0.82, { ...A(-1.0, 1.1), ...C(-0.95, -0.05, -0.1, -0.12, 0.2), ...P(-1.1, 0.3) }, 'dolce'],
    [c, { ...B(-0.9, 0.35, 1.3), ...A(-1.6, 0.05), ...C(0.4, 0.42, 0.2, 0.36, 0), ...P(-0.8, 0.75, 0.24) }, 'entra'],
  ];
  // batte lo scudo altre volte: sfida
  for (let i = 1; i < k; i++) chiavi.push([c + i * 0.24 - 0.12, { ...A(-1.1, 0.7), ...B(-1.3, 0.7, 1.6), ...C(-0.2, 0.1, 0.05, 0.05) }, 'esce'], [c + i * 0.24, { ...A(-1.6, 0.05), ...B(-1.2, -0.35, 1.4), ...C(0.35, 0.36, 0.2, 0.28) }, 'entra']);
  const f = c + (k - 1) * 0.24;
  chiavi.push([f + 0.35, { ...C(0.35, 0.34, 0.16, 0.24) }, 'dolce'], [f + (o.fine ?? 0.8), GIU]);
  return gesto(n, c, f + (o.fine ?? 0.8), chiavi, 0.8);
};
/** ABBRACCIO: spalanca le braccia e chiude il mondo sul petto */
export const abbraccia = (n: string, c: number, o: { basso?: number; fine?: number } = {}) => {
  const b = o.basso ?? 0;
  return gesto(n, c, c + (o.fine ?? 0.8), [
    [c * 0.5, { ...B(-1.3 + b, 1.35, 1.6), ...A(-1.3 + b, 1.35), ...C(0, -0.25 + b * 0.5, -0.05, -0.12, 0.08), ...P(-0.35, 0.35, 0.18), mento: -0.25 }, 'esce'],
    [c * 0.86, { ...B(-1.5 + b, 1.55, 1.7), ...A(-1.5 + b, 1.55), ...C(0.1, -0.32 + b * 0.5, -0.1, -0.14, 0.12) }, 'dolce'],
    [c, { ...B(-1.35, -0.55, 1.6), ...A(-1.35, -0.55), ...C(0, 0.45, 0.08, 0.26, 0), ...P(-0.4, 0.4, 0.14), mento: 0.25 }, 'entra'],
    [c + 0.3, { ...C(0, 0.4, 0.05, 0.18) }, 'dolce'],
    [c + (o.fine ?? 0.8), GIU],
  ], 0.7);
};
/** SCATTO: si accuccia di lato, poi vola basso avanti; `vola` = quanto dura la corsa */
export const scatta = (n: string, c: number, corsa: number, o: { testa?: number; lama?: number; fine?: number; giro?: number } = {}) => {
  const l = o.lama ?? 1, g = o.giro ?? 0;
  return gesto(n, c, c + corsa + (o.fine ?? 0.45), [
    [c * 0.5, { ...T(0.3, 0.8 * l, 0.4), ...A(-0.8, 0.6), ...C(0.9 * l, 0.5, -0.12, 0.3), ...P(-0.6, 0.7, 0.12), mento: -0.2 }, 'esce'],
    [c * 0.9, { ...T(0.8, 1.0 * l, 0.6), ...C(1.2 * l, 0.68, -0.24, 0.4), ...P(-0.5, 0.95, 0.12) }, 'dolce'],
    [c, { ...T(-0.5, 0.6 * l, 0.2), ...A(0.9, 0.5), ...C(0.3 * l, 0.75 + (o.testa ?? 0), 0.3, -0.16, 0.04), ...P(-1.2, 1.2) }, 'entra'],
    [c + corsa * 0.75, { ...T(-1.4, -0.6 * l, -0.3), ...C(-0.6 * l - Math.PI * 2 * g, 0.65 + (o.testa ?? 0), 0.35, -0.12, 0.05), ...P(1.1, -1.1) }, 'linea'],
    [c + corsa, { ...T(-1.1, -1.3 * l, -0.5), ...A(0.3, 0.9), ...C(-1.2 * l - Math.PI * 2 * g, 0.4, 0.1, 0.26, 0), ...P(-0.95, 0.85, 0.16) }, 'esce'],
    [c + corsa + (o.fine ?? 0.45), { ...GIU, giro: -Math.PI * 2 * g }],
  ], 0.8);
};
/** BALZO: molla sulle gambe, vola a braccia aperte, atterra piantando i colpi; `volo` = quanto sta in aria */
export const balza = (n: string, c: number, volo: number, o: { ali?: number; fine?: number } = {}) => {
  const w = o.ali ?? 0;
  return gesto(n, c, c + volo + (o.fine ?? 0.6), [
    [c * 0.6, { ...B(0.4, 0.5, 1.2), ...A(0.4, 0.5), ...C(0.1, 0.62, -0.08, 0.4), ...P(-0.5, 0.5, 0.22), mento: -0.2 }, 'esce'],
    [c * 0.95, { ...B(0.8, 0.6, 1.5), ...A(0.8, 0.6), ...C(0.15, 0.75, -0.12, 0.48) }, 'dolce'],
    [c + 0.05, { ...B(-2.4, 0.4 + w, 2.8), ...A(-2.4, 0.4 + w), ...C(0, -0.2, 0.1, -0.24), ...P(0.6, 0.9, 0.05), mento: 0 }, 'entra'],
    [c + volo * 0.7, { ...B(-3.0, 0.2 + w * 1.3, 3.6), ...A(-3.0, 0.2 + w * 1.3), ...C(0.1, -0.15, 0.05, -0.12), ...P(-0.8, 0.7, 0.1) }, 'dolce'],
    [c + volo, { ...B(-0.9, 0.1, 0.8), ...A(-0.9, 0.1), ...C(0, 0.85, 0.2, 0.4), ...P(-0.95, 0.85, 0.3) }, 'entra'],
    [c + volo + 0.18, {}],
    [c + volo + (o.fine ?? 0.6), GIU],
  ], 1);
};
/** SUONA: lo strumento in braccio, la mano gira e batte le corde; `battute` colpi in piu' dopo il primo */
export const suona = (n: string, c: number, o: { battute?: number; passo?: number; fine?: number; slancio?: number } = {}) => {
  const liuto: Posa = { bx: -1.15, bz: -0.45, by: 0, polso: 1.3, polsoZ: 0 }, k = o.battute ?? 1, p = o.passo ?? 0.2, s = o.slancio ?? 0;
  const chiavi: Chiavi = [
    [c * 0.35, { ...liuto, ...A(-1.3, 0.5), ...C(-0.25, 0.2, 0, 0.12, 0, -0.08), ...P(-0.15, 0.2, 0.08) }, 'esce'],
    [c * 0.84, { ...liuto, bx: -1.3, ...A(-3.0, -0.2), ...C(0.4, -0.3 - s * 0.2, 0, -0.14, 0.06 + s * 0.25, 0.1), ...P(-0.5 * s, 0.5, 0.06), mento: -0.3 }, 'dolce'],
    [c, { ...A(-0.7, 0.45), ...C(-0.2, 0.28, 0.12, 0.2, 0, -0.1), ...P(-0.5 - s * 0.6, 0.4 + s * 0.6, 0.12), mento: 0 }, 'entra'],
  ];
  for (let i = 1; i <= k; i++) chiavi.push([c + i * p - p * 0.45, { ...A(-1.7, 0.6), ...C(0.2, -0.05, 0.05, -0.08, 0.05, i % 2 ? 0.14 : -0.14) }, 'esce'], [c + i * p, { ...A(-0.6, 0.4), ...C(-0.15, 0.2, 0.08, 0.14, 0, i % 2 ? 0.1 : -0.1) }, 'entra']);
  const f = c + k * p + (o.fine ?? 0.6);
  chiavi.push([f, GIU]);
  return gesto(n, c, f, chiavi, 0.6);
};
/** PESTONE: alza il ginocchio fino al petto e batte il piede; `poi` = altri colpi ai tempi dati */
export const pesta = (n: string, c: number, poi: number[] = [], o: { fine?: number } = {}) => {
  const chiavi: Chiavi = [
    [c * 0.45, { ...B(-0.9, 0.7, 1.2), ...A(-0.9, 0.7), ...C(-0.3, -0.1, -0.05, -0.05, 0.04), ...P(0.1, -1.2, 0.1) }, 'esce'],
    [c * 0.86, { ...B(-1.7, 0.9, 1.8), ...A(-1.7, 0.9), ...C(-0.4, -0.28, -0.1, -0.14, 0.18), ...P(0.2, -1.6, 0.1) }, 'dolce'],
    [c, { ...B(-0.4, 0.6, 0.8), ...A(-0.4, 0.6), ...C(0.15, 0.5, 0.12, 0.4, 0), ...P(-0.2, -0.3, 0.4) }, 'entra'],
  ];
  poi.forEach((t, i) => chiavi.push([c + t - 0.1, { ...B(-3.0, 0.2, 3.3), ...A(-3.0, 0.2), ...C(i % 2 ? 0.2 : -0.2, -0.3, 0, -0.16, 0.22 + i * 0.1), ...P(-0.4, 0.4) }, 'esce'], [c + t, { ...B(-1.1, 0, 0.9), ...A(-1.1, 0), ...C(0, 0.85, 0.2, 0.42 + i * 0.05, 0), ...P(-0.7, 0.7, 0.35) }, 'entra']));
  const f = c + (poi[poi.length - 1] ?? 0);
  chiavi.push([f + 0.2, {}], [f + (o.fine ?? 0.7), GIU]);
  return gesto(n, c, f + (o.fine ?? 0.7), chiavi, 1);
};
/** PREGHIERA: in ginocchio a capo chino, poi si apre nella luce */
export const prega = (n: string, c: number, o: { fine?: number; tiene?: number } = {}) =>
  gesto(n, c, c + (o.fine ?? 0.9), [
    [c * 0.45, { ...B(-1.2, -0.5, 1.9), ...A(-1.2, -0.5), ...C(0, 0.4, 0, 0.3), ...P(-1.2, 0.9, 0.04), mento: 0.45 }, 'esce'],
    [c * 0.85, { ...C(0, 0.5, 0, 0.36), mento: 0.55 }, 'dolce'],
    [c, { ...B(-1.9, 1.1, 2.4), ...A(-1.9, 1.1), ...C(0, -0.25, 0, -0.16, 0.16), ...P(-0.1, 0.1, 0.05), mento: -0.5 }, 'entra'],
    [c + (o.tiene ?? 0.4), { ...C(0, -0.2, 0, -0.05, 0.05) }, 'dolce'],
    [c + (o.fine ?? 0.9), GIU],
  ], 0.5);
/** COLPETTI: batte piu' volte col suo attrezzo, l'ultimo al rilascio */
export const martella = (n: string, c: number, volte: number, o: { fine?: number } = {}) => {
  const chiavi: Chiavi = [], p = c / volte;
  for (let i = 1; i <= volte; i++) {
    const u = i === volte;
    chiavi.push([i * p - p * 0.45, { ...B(u ? -3.0 : -2.2, 0.3, u ? 3.7 : 2.8), ...A(-1.0, 0.1), ...C(0.3, u ? -0.1 : 0.2, 0, u ? -0.08 : 0.12, u ? 0.1 : 0), ...P(-0.5, 0.5, 0.14) }, 'esce']);
    chiavi.push([i * p, { ...B(-1.0, -0.1, 0.9), ...A(-1.0, 0), ...C(-0.15, 0.65, 0.12, 0.3, 0), ...P(-0.7, 0.6, 0.16) }, 'entra']);
  }
  chiavi.push([c + 0.16, {}], [c + (o.fine ?? 0.55), GIU]);
  return gesto(n, c, c + (o.fine ?? 0.55), chiavi, 0.6);
};
/** VERSA: porta la mano alla bocca o al calderone, poi butta in aria */
export const versa = (n: string, c: number, o: { fine?: number; brinda?: number } = {}) =>
  gesto(n, c, c + (o.fine ?? 0.7), [
    [c * 0.35, { ...B(-0.3, 0.2, 1.1), ...A(-2.1, -0.3), ...C(-0.2, 0.1, 0, 0.08), ...P(-0.1, 0.15, 0.06), mento: 0 }, 'esce'],
    [c * 0.72, { ...A(o.brinda ? -2.9 : -2.4, -0.4), ...C(-0.25, -0.35, -0.05, -0.05), mento: -0.6 }, 'dolce'],
    [c, { ...B(-1.6, 1.0, 2.0), ...A(-2.0, 1.2), ...C(0.35, -0.1, 0.05, -0.14, 0.2), ...P(0.3, -0.3, 0.08), mento: -0.2 }, 'entra'],
    [c + 0.2, { ...C(0.2, 0.2, 0.05, 0.2, 0), ...P(-0.3, 0.3, 0.14) }, 'esce'],
    [c + (o.fine ?? 0.7), GIU],
  ], 0.4);
