/**
 * Le mosse d'attacco base di ogni eroe: tre colpi diversi per direzione, altezza, ritmo e sagoma.
 * La posa finale di ogni colpo è già il caricamento del successivo, così l'anticipazione vive nell'attesa
 * e il colpo parte appena si preme. Idee, tempi e pose da pixelfx (hammer smash, heavy cleave, dagger flurry,
 * thrust, uppercut, spin slash, spear sweep, scythe reap, arrow shot, fireball throw):
 * Copyright (c) 2026 Patch / Hugo Duprez, MIT. Gli assi delle pose sono spiegati in recita.ts.
 */
import { mossa, type Mossa, type Posa, type TaglioMossa } from './recita';

/** polso che fa puntare la lama a `b` (0 in giù, 1.57 davanti, 3.1 in alto, 4 dietro la testa) col braccio a `bx` */
const pu = (bx: number, b: number) => 1.309 - bx - b;
const B = (bx: number, bz: number, b: number, z = 0): Posa => ({ bx, bz, polso: pu(bx, b), polsoZ: z });
/** la lama in fila col braccio, tesa nella spazzata; `z` la lascia indietro (+) o avanti (-) */
const T = (bx: number, bz: number, z = 0): Posa => ({ bx, bz, polso: 1.25, polsoZ: z });
const A = (ax: number, az = 0, ay = 0): Posa => ({ ax, az, ay });
const piedi = (gs: number, gd: number, apre = 0): Posa => ({ gs, gd, apre });
/** corpo: giro, china, avanti, tozzo, su, fianco */
const C = (giro: number, china = 0, avanti = 0, tozzo = 0, su = 0, fianco = 0): Posa => ({ giro, china, avanti, tozzo, su, fianco });

interface Colpo {
  tc: number;
  fine: number;
  /** caricamento */
  car: Posa;
  /** contatto */
  con: Posa;
  /** superamento */
  sup: Posa;
  /** guardia: già pronta per il colpo dopo */
  gua: Posa;
  /** quanto resta sul contatto, oltre al fermo-immagine */
  fermo?: number;
  /** quando finisce il superamento */
  oltre?: number;
  peso?: number;
  tonfo?: number;
  tagli?: TaglioMossa[];
  /** ritardo della lama sul braccio: quasi niente negli affondi */
  lama?: number;
}
const colpo = (nome: string, c: Colpo): Mossa => {
  const f = c.tc + (c.fermo ?? 0.035), o = f + (c.oltre ?? 0.11);
  return mossa(nome, {
    contatto: c.tc,
    fine: Math.max(c.fine, o + 0.12),
    attesa: 1,
    peso: c.peso,
    tonfo: c.tonfo,
    tagli: c.tagli,
    lama: c.lama,
    chiavi: [[c.tc * 0.4, c.car, 'esce'], [c.tc, c.con, 'entra'], [f, {}], [o, c.sup, 'esce'], [Math.max(c.fine, o + 0.12), c.gua, 'dolce']],
  });
};

type Terna = [Mossa, Mossa, Mossa];

// ───────────────────────── mischia ─────────────────────────

const bruno: Terna = [
  // dall'alto a due mani, con tutto il peso
  colpo('martello-giu', {
    tc: 0.09, fine: 0.72, peso: 0.75, tonfo: 0.6, fermo: 0.06,
    car: { ...B(-3.0, -0.1, 3.9), ...A(-2.8, 0.35), ...C(0.35, -0.3, -0.06, -0.1), ...piedi(0.15, 0.1) },
    con: { ...B(-0.85, -0.3, 0.95), ...A(-0.9, 0.5), ...C(-0.35, 0.5, 0.26, 0.16), ...piedi(-0.75, 0.6, 0.1) },
    sup: { ...B(-0.6, -0.55, 0.75), ...C(-0.6, 0.56, 0.28, 0.08) },
    gua: { ...B(-0.35, -0.75, 0.6), ...A(-0.5, 0.3), ...C(-0.75, 0.22, 0.04, 0.06), ...piedi(-0.35, 0.3, 0.12) },
    tagli: [{ tipo: 'verticale', da: 0.014, incl: 1.25, durata: 0.09 }],
  }),
  // lancio del martello: accucciato e largo, un giro intero col peso che lo tira in fuori
  mossa('martello-giro', {
    contatto: 0.085, fine: 0.85, attesa: 1, peso: 0.6, tonfo: 0.2,
    chiavi: [
      [0.03, { ...T(-1.1, -0.9, -0.4), ...A(-1.1, 0.6), ...C(-1.5, 0.3, -0.04, 0.26), ...piedi(-0.2, 0.2, 0.4), anche: 0.3 }, 'esce'],
      [0.085, { ...T(-1.5, 0, 0), ...A(-1.5, 0.5), ...C(0.1, -0.3, -0.05, 0.16), ...piedi(-0.3, 0.3, 0.42), anche: 0 }, 'entra'],
      [0.12, {}],
      [0.34, { ...T(-1.5, 0.1, 0.1), ...C(5.2, -0.42, -0.1, 0.12), ...piedi(0.2, -0.5, 0.3) }, 'linea'],
      [0.46, { ...T(-1.9, 0.4, 0.2), ...A(-1.7, 0.4), ...C(6.9, -0.2, 0, 0.18), ...piedi(-0.4, 0.5, 0.3) }, 'esce'],
      [0.85, { ...B(-2.85, 0.1, 3.7), ...A(-2.5, 0.3), ...C(Math.PI * 2 + 0.4, -0.12, 0, 0.02), ...piedi(-0.15, 0.2, 0.1), anche: 0.75 }],
    ],
    tagli: [{ tipo: 'giro', da: 0.02, y: 0.55, incl: 0.06, senso: 1, arco: 5.6, centro: 0.9, largo: 0.34, durata: 0.2 }],
  }),
  // salta e schianta il suolo
  colpo('martello-salto', {
    tc: 0.1, fine: 0.95, peso: 1, tonfo: 1, fermo: 0.1, oltre: 0.12,
    car: { ...B(-3.2, 0, 4.1), ...A(-3.0, 0.3), ...C(0.2, -0.4, 0.05, -0.16, 0.5), ...piedi(-0.7, 0.9) },
    con: { ...B(-1.3, -0.05, 1.15), ...A(-1.3, 0.35), ...C(0, 0.72, 0.34, 0.26, 0), ...piedi(-0.95, 0.85, 0.22) },
    sup: { ...B(-1.25, -0.05, 1.1), ...C(0, 0.62, 0.3, 0.1) },
    gua: { ...B(-2.6, 0.15, 3.6), ...A(-2.2, 0.35), ...C(0.35, -0.08, 0, 0), ...piedi(-0.2, 0.2, 0.1) },
    tagli: [{ tipo: 'verticale', da: 0.019, r: 1, largo: 0.6, incl: 1.57, durata: 0.09 }],
  }),
];

const tobia: Terna = [
  // diritto orizzontale da soldato, scudo chiuso al petto
  colpo('spada-diritto', {
    tc: 0.065, fine: 0.62, peso: 0.45,
    car: { ...T(-1.5, 1.1, 0.7), ...A(-1.1, 0.7), ...C(0.85, -0.05, -0.05, -0.03), ...piedi(-0.1, 0.25) },
    con: { ...T(-1.45, -0.05, 0.1), ...A(-0.8, 0.4), ...C(-0.25, 0.16, 0.22, -0.05), ...piedi(-0.6, 0.45, 0.06) },
    sup: { ...T(-1.3, -1.05, -0.4), ...A(-0.4, -0.2), ...C(-0.8, 0.18, 0.2), ...piedi(-0.6, 0.5, 0.06) },
    gua: { ...B(-0.4, 0.15, 1.5), ...A(-0.9, 0.5), ...C(-0.55, 0.12, -0.03, 0.06), ...piedi(-0.3, 0.35, 0.08) },
    tagli: [{ tipo: 'taglio', da: 0.02, incl: 0.12, senso: -1 }],
  }),
  // botta di scudo: spalla dentro, tutto il corpo dietro
  colpo('scudo', {
    tc: 0.07, fine: 0.66, peso: 0.65, tonfo: 0.3, fermo: 0.07,
    car: { ...A(-0.5, 0.75), ...B(0.3, 0.4, 1.3), ...C(-0.75, 0.2, -0.12, 0.14), ...piedi(0.25, -0.2, 0.08) },
    con: { ...A(-1.62, 0.1), ...B(0.6, 0.6, 1.2), ...C(0.65, 0.34, 0.46, -0.08), ...piedi(-0.85, 0.8, 0.05) },
    sup: { ...A(-1.7, -0.1), ...C(0.75, 0.38, 0.5, -0.02) },
    gua: { ...B(-2.7, 0.35, 3.9), ...A(-1.2, 0.5), ...C(0.6, -0.05, 0), ...piedi(-0.2, 0.3, 0.06) },
    tagli: [{ tipo: 'montante', da: 0.045, arco: 1.7, centro: -0.35, r: 0.72, largo: 0.6, durata: 0.06, incl: 1.57, muto: true }],
  }),
  // spaccata: la spada dalla spalla a terra, in affondo
  colpo('spada-spaccata', {
    tc: 0.085, fine: 0.85, peso: 0.9, tonfo: 0.6, fermo: 0.08,
    car: { ...B(-3.0, 0.45, 4.2), ...A(-1.6, 0.2), ...C(0.95, -0.25, 0, -0.12, 0.22), ...piedi(-0.6, 0.4) },
    con: { ...T(-1.05, -0.35, 0), ...A(0.5, -0.6), ...C(-0.5, 0.42, 0.44, 0.1, 0), ...piedi(-1.0, 0.95, 0.04) },
    sup: { ...T(-0.45, -0.75, -0.2), ...A(0.8, -0.7), ...C(-0.85, 0.48, 0.46, 0.05) },
    gua: { ...T(-1.3, 0.9, 0.5), ...A(-1.1, 0.7), ...C(0.6, 0, 0), ...piedi(-0.15, 0.25, 0.05) },
    tagli: [{ tipo: 'verticale', da: 0.014, incl: 1.0, largo: 0.5, r: 1.02, arco: 3.0 }],
  }),
];

/** pugnali: due colpi per attacco, a 0 e 0.09 s; una mano entra mentre l'altra esce */
const raffica = (nome: string, a: [Posa, Posa], b: [Posa, Posa], gua: Posa, fine: number, tagli: TaglioMossa[], peso = 0.3) =>
  mossa(nome, { contatto: 0.045, fine, attesa: 1, peso, tagli, chiavi: [[0.018, a[0], 'esce'], [0.045, a[1], 'entra'], [0.075, {}], [0.1, b[0], 'linea'], [0.135, b[1], 'entra'], [0.19, {}], [fine, gua, 'dolce']] });
const accucciato: Posa = { ...C(0.35, 0.3, 0, 0.12), ...piedi(-0.55, 0.5, 0.16), ...B(-0.2, 0.35, 1.7), ax: -0.9, az: 0.25, polsoA: 0.9 };
const grigio: Terna = [
  // due stoccate: alta con una mano, bassa con l'altra
  raffica('pugnali-stoccate',
    [{ ...B(0.5, 0.2, 1.5), ax: -0.8, ...C(0.6, 0.15, -0.05, 0.08) }, { ...B(-1.75, -0.1, 1.6), ax: 0.6, az: -0.2, ...C(-0.6, 0.3, 0.3, -0.05), ...piedi(0.6, -0.7) }],
    [{ ...B(-0.6, 0.2, 1.5), ax: 0.2, ...C(-0.3, 0.35, 0.26) }, { ...B(0.6, 0.3, 1.4), ax: -1.3, az: 0.15, polsoA: 1.0, ...C(0.65, 0.42, 0.42, 0.04), ...piedi(-0.85, 0.7) }],
    { ...accucciato, ...C(-0.4, 0.28, 0, 0.12), ...T(-1.4, -0.9, 0) }, 0.42,
    [{ tipo: 'affondo', da: 0.015, y: 0.95, r: 0.95, durata: 0.05, muto: true }, { tipo: 'affondo', da: 0.1, y: 0.55, r: 1.05, durata: 0.05 }]),
  // forbice: due tagli che si aprono a X
  raffica('pugnali-forbice',
    [{ ...T(-1.5, -1.1, 0.3), ax: -1.5, az: 1.1, polsoA: 1.2, ...C(-0.5, 0.3, 0.05, 0.1) }, { ...T(-1.7, 0.9, -0.3), ax: -1.3, az: 0.8, ...C(0.35, 0.18, 0.26, -0.06), ...piedi(-0.6, 0.55) }],
    [{ ...T(-1.6, 1.1, 0), ax: -1.3, az: 1.0, ...C(0.5, 0.2, 0.24) }, { ...T(-1.2, 1.2, 0), ax: -1.75, az: -1.0, polsoA: 1.2, ...C(-0.3, 0.12, 0.3, -0.05), ...piedi(0.45, -0.6) }],
    { ...accucciato, ...B(-2.7, 0.3, 0.9), ax: -2.7, az: -0.3, polsoA: 2.6, ...C(0, -0.12, 0, 0.1) }, 0.44,
    [{ tipo: 'taglio', da: 0.012, incl: 0.75, senso: 1, arco: 2.3, largo: 0.24, r: 0.9, durata: 0.06, muto: true }, { tipo: 'taglio', da: 0.1, incl: -0.75, senso: -1, arco: 2.3, largo: 0.24, r: 0.95, durata: 0.06 }]),
  // balzo: tutte e due le lame piantate dall'alto, poi strappate ai lati
  raffica('pugnali-balzo',
    [{ ...B(-3.0, 0.2, 0.6), ax: -3.0, az: -0.2, polsoA: 2.8, ...C(0, -0.3, 0.1, -0.14, 0.38), ...piedi(-1.0, 1.0) }, { ...B(-1.0, -0.15, 0.4), ax: -1.0, az: 0.15, polsoA: 1.9, ...C(0, 0.6, 0.42, 0.18, 0), ...piedi(-0.95, 0.9, 0.15) }],
    [{ ...B(-0.9, -0.3, 0.6), ax: -0.9, az: 0.3 }, { ...T(-1.2, 1.35, -0.2), ax: -1.2, az: -1.35, polsoA: 1.2, ...C(0, 0.32, 0.36, -0.04) }],
    accucciato, 0.55,
    [{ tipo: 'verticale', da: 0.015, incl: 1.5, r: 0.95, largo: 0.3, durata: 0.05, muto: true }, { tipo: 'doppio', da: 0.095, incl: 0.5, arco: 2.8, largo: 0.26, r: 1.05, durata: 0.07 }], 0.75),
];

const ferro: Terna = [
  // diretto di pietra: anche e spalla dietro il pugno
  colpo('pugno-diretto', {
    tc: 0.085, fine: 0.85, peso: 0.75, tonfo: 0.5, fermo: 0.07,
    car: { ...A(-1.0, 0.2), bx: 0.7, bz: 0.25, ...C(0.8, -0.08, -0.12, 0.08), ...piedi(-0.2, 0.3, 0.1) },
    con: { ...A(0.4, -0.2), bx: -1.6, bz: -0.15, ...C(-0.75, 0.26, 0.42, -0.08), ...piedi(-0.8, 0.7, 0.1) },
    sup: { ...A(0.55, -0.2), bx: -1.7, bz: -0.3, ...C(-0.9, 0.3, 0.46) },
    gua: { ...A(0.35, -0.15), bx: -0.6, bz: 0, ...C(-0.6, 0.34, 0, 0.14), ...piedi(-0.4, 0.4, 0.16) },
    tagli: [{ tipo: 'affondo', da: 0.035, largo: 0.34, r: 0.95 }],
  }),
  // montante con l'altro pugno, parte da terra
  colpo('pugno-montante', {
    tc: 0.09, fine: 0.9, peso: 0.8, tonfo: 0.3, fermo: 0.06, oltre: 0.16,
    car: { ...A(0.5, 0.1), bx: -0.8, bz: 0.1, ...C(-0.9, 0.5, 0, 0.22), ...piedi(0.35, -0.3, 0.2) },
    con: { ...A(-1.9, 0.25), bx: 0.4, bz: 0.2, ...C(0.6, -0.08, 0.3, -0.16, 0.1), ...piedi(-0.6, 0.5, 0.06) },
    sup: { ...A(-2.9, 0.15), bx: 0.5, bz: 0.3, ...C(0.8, -0.3, 0.26, -0.12, 0.22) },
    gua: { ...A(-2.7, -0.2), bx: -2.7, bz: 0.2, ...C(0, -0.2, 0, 0, 0), ...piedi(-0.15, 0.15, 0.16) },
    tagli: [{ tipo: 'montante', da: 0.03, incl: 1.9, largo: 0.5, r: 0.95 }],
  }),
  // tutti e due i pugni a terra
  colpo('pugni-terremoto', {
    tc: 0.1, fine: 1.05, peso: 1, tonfo: 1, fermo: 0.12,
    car: { ...A(-3.1, 0.2), bx: -3.1, bz: -0.2, ...C(0, -0.42, 0, -0.16, 0.3), ...piedi(-0.5, 0.5, 0.1) },
    con: { ...A(-1.25, 0.1), bx: -1.25, bz: -0.1, ...C(0, 0.8, 0.3, 0.3, 0), ...piedi(-0.8, 0.8, 0.3) },
    sup: { ...A(-1.2, -0.05), bx: -1.2, bz: 0.05, ...C(0, 0.72, 0.28, 0.16) },
    gua: { ...A(-0.8, 0.2), bx: 0.4, bz: 0.2, ...C(0.6, 0.05, 0, 0.04), ...piedi(-0.25, 0.3, 0.12) },
    tagli: [{ tipo: 'verticale', da: 0.029, incl: 1.2, largo: 0.42 }, { tipo: 'verticale', da: 0.029, incl: 1.94, largo: 0.42, muto: true }],
  }),
];

const ada: Terna = [
  // la mazza cala di traverso, l'altra mano benedice in alto
  colpo('mazza-benedetta', {
    tc: 0.08, fine: 0.68, peso: 0.55, tonfo: 0.35,
    car: { ...B(-2.7, 0.75, 3.6), ...A(-1.2, -0.3), ...C(0.6, -0.16, -0.02, -0.06), ...piedi(-0.05, 0.1) },
    con: { ...T(-1.15, -0.25, 0.1), ...A(-2.6, -0.5), ...C(-0.4, 0.24, 0.18, 0.05), ...piedi(-0.5, 0.35) },
    sup: { ...T(-0.45, -0.75, -0.2), ...A(-2.8, -0.55), ...C(-0.65, 0.26, 0.16) },
    gua: { ...T(0.55, 0.15, 0), ...A(-1.5, -0.3), ...C(0.25, 0.08, 0, 0.04), ...piedi(-0.3, 0.2) },
    tagli: [{ tipo: 'verticale', da: 0.01, incl: 0.95, largo: 0.34 }],
  }),
  // pendolo: dal basso in avanti, come una campana che oscilla
  colpo('mazza-pendolo', {
    tc: 0.08, fine: 0.72, peso: 0.55, oltre: 0.16,
    car: { ...T(1.0, 0.1, 0), ...A(-0.9, 0.1), ...C(0.35, 0.26, -0.1, 0.08), ...piedi(-0.35, 0.4) },
    con: { ...T(-1.1, 0, 0), ...A(0.5, -0.3), ...C(-0.1, 0.02, 0.22, -0.08), ...piedi(0.35, -0.55) },
    sup: { ...T(-2.7, 0.05, 0), ...A(0.7, -0.4), ...C(-0.1, -0.24, 0.14, -0.1, 0.05), ...piedi(0.3, -0.4) },
    gua: { ...B(-3.0, 0.05, 3.3), ...A(-2.9, 0.15), ...C(0, -0.1, 0, -0.03, 0), ...piedi(0, 0.1) },
    tagli: [{ tipo: 'montante', da: 0.025, arco: 3.4, centro: -0.1, largo: 0.3, durata: 0.12 }],
  }),
  // in ginocchio: la mazza a due mani a terra, il rintocco
  colpo('mazza-rintocco', {
    tc: 0.1, fine: 0.95, peso: 0.95, tonfo: 0.7, fermo: 0.12,
    car: { ...B(-3.14, 0, 3.14), ...A(-3.1, 0.2), ...C(0, -0.2, 0, -0.16, 0.14), ...piedi(0, 0) },
    con: { ...B(-1.3, -0.2, 1.15), ...A(-1.3, 0.35), ...C(0, 0.4, 0.26, 0.2, 0), ...piedi(-1.15, 0.95, 0.02) },
    sup: { ...B(-1.25, -0.2, 1.1), ...C(0, 0.3, 0.24, 0.1) },
    gua: { ...B(-2.4, 0.5, 3.4), ...A(-0.6, 0), ...C(0.4, -0.05, 0), ...piedi(0, 0.05) },
    tagli: [{ tipo: 'verticale', da: 0.029, incl: 1.57, largo: 0.36, durata: 0.08 }],
  }),
];

const vesper: Terna = [
  // mietitura bassa: la lama rasenta l'erba
  colpo('falce-miete', {
    tc: 0.075, fine: 0.55, peso: 0.6, oltre: 0.14,
    car: { ...T(-1.15, 1.25, 0.8), ...A(-1.2, 0.9), ...C(1.15, 0.2, -0.05, 0.1), ...piedi(-0.4, 0.45, 0.1) },
    con: { ...T(-1.1, -0.05, 0.3), ...A(-1.1, 0.5), ...C(-0.2, 0.32, 0.2, 0.02), ...piedi(-0.7, 0.55, 0.12) },
    sup: { ...T(-1.1, -1.1, -0.5), ...A(-0.8, 0.6), ...C(-1.15, 0.24, 0.16) },
    gua: { ...T(-0.75, -1.05, -0.4), ...A(-0.6, 0.6), ...C(-0.95, 0.18, 0, 0.05), ...piedi(-0.4, 0.4, 0.12) },
    tagli: [{ tipo: 'falce', da: 0.01, durata: 0.095, incl: -0.08, y: 0.42, senso: -1 }],
  }),
  // strappo di ritorno, in salita: il gancio tira verso di sé
  colpo('falce-strappa', {
    tc: 0.075, fine: 0.58, peso: 0.6, oltre: 0.16,
    car: { ...T(-0.6, -1.2, -0.7), ...A(-0.5, 0.8), ...C(-1.25, 0.34, 0.08, 0.12), ...piedi(-0.55, 0.5, 0.12) },
    con: { ...T(-1.7, 0.1, -0.2), ...A(-1.5, -0.1), ...C(0.35, 0.02, 0.1, -0.08), ...piedi(0.35, -0.5, 0.06) },
    sup: { ...T(-2.4, 1.0, 0.3), ...A(-1.9, -0.5), ...C(1.1, -0.18, -0.04, -0.1, 0.05), ...piedi(0.25, -0.45) },
    gua: { ...T(-1.5, 1.15, 0.6), ...A(-1.5, 0.6), ...C(1.1, 0.06, 0, 0.08, 0), ...piedi(-0.3, 0.35, 0.1) },
    tagli: [{ tipo: 'falce', da: 0.01, durata: 0.095, incl: 0.5, senso: 1, arco: 3.8 }],
  }),
  // piroetta: un giro intero e la falce porta via tutto
  mossa('falce-piroetta', {
    contatto: 0.085, fine: 0.8, attesa: 1, peso: 0.95, tonfo: 0.3,
    chiavi: [
      [0.03, { ...T(-1.4, 1.2, 0.8), ...A(-1.4, 0.9), ...C(1.3, 0.2, -0.02, 0.16), ...piedi(-0.2, 0.2, 0.1), anche: 0.4 }, 'esce'],
      [0.085, { ...T(-1.45, 0.5, 0.4), ...C(-0.4, 0.14, 0.2, -0.08, 0.12), ...piedi(-0.4, 0.5, 0.05), anche: 0 }, 'entra'],
      [0.3, { ...T(-1.45, 0.3, 0.1), ...A(-1.2, -0.9), ...C(-5.6, 0.1, 0.22, -0.05, 0.16), ...piedi(-0.15, 0.5) }, 'linea'],
      [0.46, { ...T(-1.2, -0.7, -0.4), ...C(-7.2, 0.3, 0.12, 0.14, 0), ...piedi(-0.6, 0.6, 0.14) }, 'esce'],
      [0.8, { ...T(-1.2, 1.1, 0.6), ...A(-1.2, 0.8), ...C(-Math.PI * 2 + 0.95, 0.12, 0, 0.06), ...piedi(-0.35, 0.4, 0.1), anche: 0.75 }],
    ],
    tagli: [{ tipo: 'giro', da: 0.02, largo: 0.46, r: 1.0, centro: -0.9, durata: 0.24 }],
  }),
];

const kaito: Terna = [
  // estrazione dal fianco: fermo, poi non c'è più
  colpo('katana-iai', {
    tc: 0.05, fine: 0.6, peso: 0.45, fermo: 0.08, oltre: 0.12,
    car: { ...B(-0.55, -1.0, 4.6), ...A(-0.35, 0.3), ...C(-0.75, 0.38, 0, 0.12), ...piedi(-0.6, 0.6, 0.06) },
    con: { ...T(-1.55, 0.65, 0), ...A(0.7, -0.3), ...C(0.55, 0.26, 0.42, -0.08), ...piedi(0.75, -1.0) },
    sup: { ...T(-1.8, 1.15, 0.15), ...A(0.9, -0.4), ...C(0.8, 0.2, 0.44) },
    gua: { ...B(-2.8, 0.25, 3.9), ...A(-2.5, 0.35), ...C(0.35, -0.04, 0), ...piedi(-0.25, 0.3) },
    tagli: [{ tipo: 'taglio', da: 0.012, incl: 0.05, senso: 1, arco: 3.5, largo: 0.17, durata: 0.06 }],
  }),
  // kesa: dalla spalla al fianco opposto, pulito
  colpo('katana-kesa', {
    tc: 0.055, fine: 0.6, peso: 0.45, fermo: 0.05,
    car: { ...B(-3.0, 0.3, 4.1), ...A(-2.8, 0.4), ...C(0.5, -0.12, 0, -0.08), ...piedi(-0.15, 0.2) },
    con: { ...T(-1.2, -0.3, 0), ...A(-1.1, 0.45), ...C(-0.35, 0.26, 0.3, -0.02), ...piedi(-0.85, 0.75) },
    sup: { ...T(-0.35, -0.85, -0.1), ...A(-0.4, 0.4), ...C(-0.75, 0.34, 0.3) },
    gua: { ...B(0.35, 0.3, 1.5), ...A(-1.1, 0.6), ...C(0.95, 0.18, -0.06, 0.08), ...piedi(-0.5, 0.45, 0.04) },
    tagli: [{ tipo: 'verticale', da: 0.014, incl: 0.85, arco: 3.2, largo: 0.18, durata: 0.065 }],
  }),
  // stoccata lunghissima, il corpo tutto in una riga
  colpo('katana-stoccata', {
    tc: 0.07, lama: 0.004, fine: 0.85, peso: 0.9, fermo: 0.14, oltre: 0.08,
    car: { ...B(0.65, 0.25, 1.55), ...A(-1.5, 0.3), ...C(1.2, 0.12, -0.18, 0.12), ...piedi(-0.4, 0.3) },
    con: { ...B(-1.62, 0.35, 1.57), ...A(0.9, -0.8), ...C(-0.75, 0.42, 0.75, -0.14), ...piedi(1.05, -1.15) },
    sup: { ...B(-1.62, 0.4, 1.57), ...C(-0.8, 0.42, 0.78, -0.08) },
    gua: { ...B(-0.55, -0.95, 4.5), ...A(-0.35, 0.3), ...C(-0.6, 0.3, 0, 0.1), ...piedi(-0.5, 0.5, 0.05) },
    tagli: [{ tipo: 'affondo', da: 0.025, r: 1.3, largo: 0.13, durata: 0.06 }, { tipo: 'taglio', da: 0.13, incl: 0.9, arco: 2.2, largo: 0.14, r: 0.9, muto: true, durata: 0.06 }],
  }),
];

const fiamma: Terna = [
  // colpo di mannaia sul tagliere: braccio corto, sedere in fuori
  colpo('cucina-taglia', {
    tc: 0.07, fine: 0.62, peso: 0.5, tonfo: 0.3,
    car: { ...B(-2.6, 0.2, 3.3), ...A(-1.0, 0.5), ...C(0.25, -0.1, -0.06, -0.08, 0.06), ...piedi(0.1, 0.1, 0.12) },
    con: { ...B(-1.15, -0.1, 1.2), ...A(-1.1, 0.35), ...C(-0.15, 0.36, 0.1, 0.18, 0), ...piedi(-0.2, 0.15, 0.2) },
    sup: { ...B(-1.0, -0.15, 1.1), ...C(-0.2, 0.38, 0.1, 0.06) },
    gua: { ...T(-1.3, -1.05, -0.2), ...A(0.2, -0.6), ...C(-0.9, 0.08, 0, 0.06), ...piedi(-0.1, 0.2, 0.14) },
    tagli: [{ tipo: 'verticale', da: 0.01, arco: 2.2, centro: -0.1, largo: 0.44, r: 0.9 }],
  }),
  // manrovescio di piatto, come una padellata: gira tutta e resta storta
  colpo('cucina-manrovescio', {
    tc: 0.075, fine: 0.7, peso: 0.65, fermo: 0.07, oltre: 0.16,
    car: { ...T(-1.35, -1.25, -0.5), ...A(0.4, -0.7), ...C(-1.25, 0.05, -0.05, 0.1), ...piedi(0.2, 0.1, 0.12) },
    con: { ...T(-1.6, 0.35, 0), by: 1.5, ...A(-0.7, -0.9), ...C(0.55, 0.1, 0.2, -0.06), ...piedi(0.3, -0.5, 0.1) },
    sup: { ...T(-1.7, 1.25, 0.4), ...A(-0.9, -1.1), ...C(1.35, -0.06, 0.12, 0, 0, -0.16), ...piedi(0.55, -0.3, 0.05) },
    gua: { ...B(-2.5, 0.35, 3.3), by: 0, ...A(-1.1, 0.5), ...C(0.3, -0.05, 0, 0, 0, 0), ...piedi(0, 0.1, 0.12) },
    tagli: [{ tipo: 'taglio', da: 0.02, incl: 0.2, senso: 1, arco: 2.9, largo: 0.62, r: 0.95 }],
  }),
  // trita tutto: tre colpi rapidi e l'ultimo pesante
  mossa('cucina-trita', {
    contatto: 0.06, fine: 0.9, attesa: 1, peso: 0.9, tonfo: 0.5,
    chiavi: [
      [0.025, { ...B(-2.5, 0.2, 3.2), ...A(-1.2, 0.4), ...C(0.2, 0.05, 0, -0.06, 0.05), ...piedi(-0.1, 0.1, 0.16) }, 'esce'],
      [0.06, { ...B(-1.2, 0, 1.2), ...C(-0.1, 0.34, 0.1, 0.14, 0) }, 'entra'],
      [0.11, { ...B(-2.3, 0.2, 3.1), ...C(0.1, 0.1, 0.14, -0.05, 0.05) }, 'esce'],
      [0.15, { ...B(-1.2, 0, 1.2), ...C(-0.15, 0.36, 0.2, 0.14, 0) }, 'entra'],
      [0.24, { ...B(-3.0, 0.1, 3.9), ...A(-2.9, 0.3), ...C(0.25, -0.26, 0.2, -0.14, 0.28), ...piedi(-0.4, 0.4, 0.1) }, 'esce'],
      [0.31, { ...B(-0.9, -0.15, 1.0), ...A(-0.9, 0.4), ...C(-0.2, 0.62, 0.36, 0.26, 0), ...piedi(-0.8, 0.7, 0.2) }, 'entra'],
      [0.42, {}],
      [0.9, { ...B(-2.2, 0.3, 3.1), ...A(-0.9, 0.5), ...C(0.2, 0, 0, 0), ...piedi(0, 0.05, 0.12) }],
    ],
    tagli: [
      { tipo: 'verticale', da: 0.02, arco: 2, centro: -0.1, largo: 0.36, r: 0.8, durata: 0.06, muto: true },
      { tipo: 'verticale', da: 0.115, arco: 2, centro: -0.1, largo: 0.36, r: 0.85, durata: 0.06, incl: 1.2, muto: true },
      { tipo: 'verticale', da: 0.255, arco: 2.8, largo: 0.6, r: 1, durata: 0.08 },
    ],
  }),
];

const ignazio: Terna = [
  // zampata dall'alto
  colpo('drago-destra', {
    tc: 0.07, fine: 0.72, peso: 0.6, tonfo: 0.2,
    car: { bx: -2.7, bz: 0.7, ...A(-0.5, -0.3), ...C(0.7, -0.15, -0.04, -0.06), ...piedi(-0.1, 0.2, 0.1) },
    con: { bx: -1.2, bz: -0.35, ...A(0.4, -0.5), ...C(-0.5, 0.34, 0.3, 0.04), ...piedi(-0.6, 0.55, 0.12) },
    sup: { bx: -0.4, bz: -0.9, ...A(0.5, -0.6), ...C(-0.85, 0.42, 0.28) },
    gua: { bx: -0.4, bz: 0.2, ...A(-2.2, -0.75), ...C(-0.5, 0.12, 0, 0.05), ...piedi(-0.2, 0.3, 0.14) },
    tagli: [{ tipo: 'artigli', da: 0.025, incl: 0.95, senso: -1 }],
  }),
  // l'altra zampa, di traverso e bassa
  colpo('drago-sinistra', {
    tc: 0.07, fine: 0.74, peso: 0.6,
    car: { ...A(-1.5, -1.3), bx: 0.3, bz: 0.4, ...C(-0.95, 0.16, 0, 0.1), ...piedi(0.2, -0.1, 0.14) },
    con: { ...A(-1.45, 0.25), bx: 0.5, bz: 0.6, ...C(0.45, 0.3, 0.3, -0.04), ...piedi(0.5, -0.65, 0.1) },
    sup: { ...A(-1.2, 1.05), bx: 0.6, bz: 0.7, ...C(0.95, 0.24, 0.26) },
    gua: { ...A(-2.5, -0.6), bx: -2.5, bz: 0.6, ...C(0, -0.22, 0, -0.04), ...piedi(-0.1, 0.1, 0.16) },
    tagli: [{ tipo: 'artigli', da: 0.025, incl: 0.15, senso: 1, arco: 2.6, r: 1.02 }],
  }),
  // si impenna e squarcia con tutte e due
  colpo('drago-squarcio', {
    tc: 0.09, fine: 0.95, peso: 1, tonfo: 0.8, fermo: 0.08,
    car: { ...A(-3.0, -0.8), bx: -3.0, bz: 0.8, ...C(0, -0.5, 0, -0.18, 0.4), ...piedi(-0.8, 0.6, 0.15), mento: -0.3 },
    con: { ...A(-1.0, 0.65), bx: -1.0, bz: -0.65, ...C(0, 0.6, 0.45, 0.18, 0), ...piedi(-0.85, 0.8, 0.2), mento: 0 },
    sup: { ...A(-0.2, 1.0), bx: -0.2, bz: -1.0, ...C(0, 0.62, 0.42, 0.08) },
    gua: { bx: -2.0, bz: 0.7, ...A(-0.6, -0.2), ...C(0.45, 0.02, 0), ...piedi(-0.1, 0.2, 0.12) },
    tagli: [{ tipo: 'artigli', da: 0.035, incl: 1.05, senso: -1, arco: 2.6, r: 1.05 }, { tipo: 'artigli', da: 0.045, incl: -1.05, senso: 1, arco: 2.6, r: 1.05, muto: true }],
  }),
];

const brando: Terna = [
  // da boscaiolo, di lato contro il tronco: anche prima, ascia dopo
  colpo('ascia-tronco', {
    tc: 0.085, fine: 0.75, peso: 0.7, fermo: 0.07,
    car: { ...T(-1.55, 1.2, 1.0), ...A(-1.5, 1.1), ...C(1.25, 0, -0.08, 0.05), ...piedi(-0.15, 0.35, 0.14) },
    con: { ...T(-1.25, -0.1, 0.15), ...A(-1.2, 0.5), ...C(-0.35, 0.22, 0.2, 0.05), ...piedi(-0.55, 0.45, 0.2) },
    sup: { ...T(-1.15, -0.65, -0.1), ...A(-1.0, 0.7), ...C(-0.7, 0.24, 0.18) },
    gua: { ...T(-1.0, -1.1, -0.4), ...A(-0.7, 0.4), ...C(-0.95, 0.16, 0, 0.05), ...piedi(-0.35, 0.35, 0.18) },
    tagli: [{ tipo: 'taglio', da: 0.03, incl: 0.3, senso: -1, arco: 2.8, largo: 0.5, durata: 0.1 }],
  }),
  // rovescio di ritorno e una spallata
  colpo('ascia-ritorno', {
    tc: 0.085, fine: 0.76, peso: 0.7, oltre: 0.15,
    car: { ...T(-1.2, -1.3, -0.8), ...A(-0.8, 0.8), ...C(-1.35, 0.12, -0.04, 0.12), ...piedi(0.2, -0.1, 0.16) },
    con: { ...T(-1.4, 0.05, -0.1), ...A(0.3, -0.5), ...C(0.3, 0.12, 0.26, -0.04), ...piedi(0.45, -0.6, 0.12) },
    sup: { ...T(-1.8, 0.95, 0.4), ...A(0.5, -0.8), ...C(1.05, -0.06, 0.2), ...piedi(0.5, -0.5, 0.1) },
    gua: { ...B(-2.8, 0.2, 3.8), ...A(-2.6, 0.35), ...C(0.35, -0.2, 0), ...piedi(-0.1, 0.1, 0.24) },
    tagli: [{ tipo: 'taglio', da: 0.03, incl: 0.05, senso: 1, arco: 3.2, largo: 0.5, durata: 0.1 }],
  }),
  // spacca il ceppo: gambe larghe, si inarca e giù
  colpo('ascia-ceppo', {
    tc: 0.1, fine: 0.98, peso: 1, tonfo: 0.9, fermo: 0.14, oltre: 0.08,
    car: { ...B(-3.3, 0, 4.4), ...A(-3.1, 0.3), ...C(0, -0.5, -0.06, -0.16, 0.08), ...piedi(-0.1, 0.1, 0.34) },
    con: { ...B(-1.4, -0.2, 1.15), ...A(-1.4, 0.35), ...C(0, 0.85, 0.16, 0.24, 0), ...piedi(-0.15, 0.1, 0.5) },
    sup: { ...B(-1.35, -0.2, 1.1), ...C(0, 0.78, 0.16, 0.12) },
    gua: { ...T(-1.5, 0.95, 0.7), ...A(-1.4, 0.9), ...C(0.85, 0, 0), ...piedi(-0.1, 0.25, 0.16) },
    tagli: [{ tipo: 'verticale', da: 0.029, incl: 1.57, arco: 3.0, largo: 0.52, durata: 0.075 }],
  }),
];

const zaira: Terna = [
  // schiocco di ventaglio dal petto in fuori, su una gamba
  colpo('ventaglio-schiocco', {
    tc: 0.055, fine: 0.58, peso: 0.35, oltre: 0.14,
    car: { ...T(-1.4, -1.2, -0.4), ...A(-0.4, -0.5), ...C(-0.7, 0.02, 0, 0.06), ...piedi(0.05, 0.05) },
    con: { ...T(-1.6, 0.5, 0), ...A(-1.3, -1.2), ...C(0.35, -0.04, 0.12, -0.08), ...piedi(0.05, -0.2) },
    sup: { ...T(-1.8, 1.35, 0.3), ...A(-1.6, -1.35), ...C(0.65, -0.1, 0.1, -0.06, 0.05, 0.08), ...piedi(0.75, 0.05) },
    gua: { ...T(0.4, 0.5, 0), ...A(-1.7, -0.9), ...C(0.55, 0.1, 0, 0.04), ...piedi(-0.35, 0.25) },
    tagli: [{ tipo: 'taglio', da: 0.012, incl: 0.35, senso: 1, arco: 2.6, largo: 0.6, durata: 0.08 }],
  }),
  // onda dal basso: il ventaglio solleva la sabbia
  colpo('ventaglio-onda', {
    tc: 0.06, fine: 0.62, peso: 0.4, oltre: 0.16,
    car: { ...T(0.75, 0.35, 0), ...A(-1.3, 0.2), ...C(0.85, 0.32, -0.04, 0.14), ...piedi(-0.6, 0.35) },
    con: { ...T(-1.3, 0.1, 0), ...A(0.3, -0.9), ...C(-0.2, 0, 0.2, -0.08), ...piedi(0.3, -0.45) },
    sup: { ...T(-2.95, 0.1, 0), ...A(0.5, -1.2), ...C(-0.4, -0.24, 0.12, -0.14, 0.12), ...piedi(0.6, -0.1) },
    gua: { ...T(-1.5, 1.25, 0.4), ...A(-1.5, -1.25), ...C(0.9, 0.04, 0, 0.1), ...piedi(-0.25, 0.25, 0.08) },
    tagli: [{ tipo: 'montante', da: 0.015, incl: 1.35, arco: 2.9, largo: 0.62, durata: 0.09 }],
  }),
  // danza: due giri, ventaglio aperto e veli
  mossa('ventaglio-danza', {
    contatto: 0.075, fine: 0.85, attesa: 1, peso: 0.8,
    chiavi: [
      [0.03, { ...T(-1.4, 1.3, 0.3), ...A(-1.4, 0.8), ...C(1.3, 0.1, 0, 0.16), ...piedi(-0.1, 0.1, 0.08), anche: 0.3 }, 'esce'],
      [0.075, { ...T(-1.6, 1.1, 0), ...A(-1.6, -1.2), ...C(-0.6, -0.02, 0.1, -0.1, 0.14), ...piedi(0, 0.5), anche: 0 }, 'entra'],
      [0.45, { ...T(-1.9, 1.0, 0), ...A(-2.2, -0.9), ...C(-11.2, -0.08, 0.14, -0.08, 0.2), ...piedi(0.1, 0.75) }, 'linea'],
      [0.58, { ...T(-1.4, -0.4, -0.2), ...A(-2.6, -0.5), ...C(-12.9, 0.22, 0.12, 0.12, 0), ...piedi(-0.75, 0.6) }, 'esce'],
      [0.85, { ...T(-1.3, -1.0, 0), ...A(-0.5, -0.5), ...C(-Math.PI * 4 - 0.4, 0.04, 0, 0.02), ...piedi(-0.05, 0.1), anche: 0.75 }],
    ],
    tagli: [{ tipo: 'giro', da: 0.02, incl: 0.2, centro: -0.9, largo: 0.4, durata: 0.2 }, { tipo: 'giro', da: 0.24, incl: -0.24, largo: 0.4, r: 1.05, durata: 0.2, muto: true }],
  }),
];

const thalassa: Terna = [
  // affondo di tridente, piede avanti
  colpo('tridente-affondo', {
    tc: 0.065, lama: 0.004, fine: 0.66, peso: 0.5, fermo: 0.05,
    car: { ...B(0.5, 0.25, 1.5), ...A(-1.3, 0.3), ...C(0.95, 0.05, -0.14, 0.06), ...piedi(-0.3, 0.3) },
    con: { ...B(-1.4, 0.1, 1.55), ...A(-0.6, 0.6), ...C(-0.55, 0.3, 0.42, -0.08), ...piedi(-0.9, 0.8) },
    sup: { ...B(-1.45, 0.1, 1.55), ...C(-0.6, 0.32, 0.46) },
    gua: { ...T(-1.1, 1.1, 0.4), ...A(-1.1, 0.8), ...C(1.0, 0.16, 0, 0.08), ...piedi(-0.4, 0.4, 0.08) },
    tagli: [{ tipo: 'affondo', da: 0.025, r: 1.2, largo: 0.2, durata: 0.06 }],
  }),
  // spazzata bassa a tutto braccio, come una marea
  colpo('tridente-marea', {
    tc: 0.08, fine: 0.78, peso: 0.6, oltre: 0.16,
    car: { ...T(-0.95, 1.3, 0.6), ...A(-1.0, 1.0), ...C(1.55, 0.24, -0.04, 0.14), ...piedi(-0.6, 0.5, 0.16) },
    con: { ...T(-1.05, 0.05, 0.2), ...A(-1.0, 0.5), ...C(-0.3, 0.3, 0.14, 0.05), ...piedi(-0.6, 0.6, 0.22) },
    sup: { ...T(-1.2, -1.15, -0.4), ...A(-0.7, 0.4), ...C(-1.5, 0.2, 0.1) },
    gua: { ...B(-2.7, 0.2, 1.7), ...A(-1.5, 0.3), ...C(0.5, -0.12, 0, 0.02), ...piedi(-0.15, 0.25, 0.08) },
    tagli: [{ tipo: 'falce', da: 0.02, y: 0.36, incl: 0, senso: -1, arco: 4.6, largo: 0.34, r: 1.05, durata: 0.14 }],
  }),
  // si leva sull'onda e pianta il tridente dall'alto
  colpo('tridente-cresta', {
    tc: 0.095, fine: 0.95, peso: 1, tonfo: 0.7, fermo: 0.12,
    car: { ...B(-3.0, 0.15, 1.3), ...A(-2.6, 0.2), ...C(0.5, -0.36, 0.05, -0.16, 0.55), ...piedi(-0.5, 0.9) },
    con: { ...B(-1.35, -0.05, 0.75), ...A(-1.2, 0.35), ...C(-0.2, 0.5, 0.42, 0.18, 0), ...piedi(-0.95, 0.85, 0.08) },
    sup: { ...B(-1.25, -0.05, 0.72), ...C(-0.2, 0.5, 0.42, 0.06) },
    gua: { ...B(-0.1, 0.25, 1.5), ...A(-1.1, 0.3), ...C(0.6, 0.05, 0), ...piedi(-0.25, 0.3) },
    tagli: [{ tipo: 'verticale', da: 0.014, arco: 2.4, largo: 0.36, r: 1 }, { tipo: 'affondo', da: 0.06, y: 1.1, alza: -0.42, r: 1.1, largo: 0.18, muto: true }],
  }),
];

// ───────────────────────── distanza: la freccia parte quando premi, quindi la guardia è già tesa ─────────────────────────

/** arco teso: spalla dell'arco verso il bersaglio, l'altra mano alla guancia */
const teso = (g = -1.15, alto = 0): Posa => ({ bx: -1.57 - alto, bz: -g, by: 0, polso: 0.26, polsoZ: 0, ax: -1.5 - alto, az: -1.75 - g * 0.1, ...C(g, -0.1, 0.05, 0.07) });

const lia: Terna = [
  colpo('arco-ritta', {
    tc: 0.03, fine: 0.5, peso: 0.3, fermo: 0.05, oltre: 0.14,
    car: { ...teso(), ...piedi(-0.25, 0.3) },
    con: { bx: -2.0, ax: -1.1, az: -2.6, ...C(-1.45, -0.3, -0.2, -0.12), ...piedi(-0.45, 0.55) },
    // la mano va alla faretra dietro la spalla
    sup: { ax: -3.0, az: -0.7, bx: -1.2, polso: 0.1, ...C(-0.7, 0.02, -0.03) },
    // incocca bassa, su un ginocchio
    gua: { ...teso(-1.2, -0.1), ...C(-1.2, 0.1, 0, 0.08), ...piedi(-1.0, 0.85) },
  }),
  colpo('arco-ginocchio', {
    tc: 0.03, fine: 0.52, peso: 0.3, fermo: 0.05, oltre: 0.14,
    car: { ...teso(-1.2, 0), ...C(-1.2, 0.06, 0, 0.1), ...piedi(-1.05, 0.9) },
    con: { bx: -1.95, ax: -1.0, az: -2.7, ...C(-1.5, -0.24, -0.2, -0.04) },
    sup: { ax: -3.0, az: -0.7, bx: -1.0, ...C(-0.6, 0.12, 0, 0.1), ...piedi(-0.6, 0.6) },
    // l'arco si corica: pronta al ventaglio
    gua: { ...teso(-0.9), polsoZ: 0, by: 1.3, ...C(-0.9, 0.16, 0, 0.1), ...piedi(-0.45, 0.45, 0.12) },
  }),
  // salta indietro con l'arco coricato e ne scocca tre
  mossa('arco-ventaglio', {
    contatto: 0.04, fine: 0.72, attesa: 1, peso: 0.8,
    chiavi: [
      [0.02, { ...teso(-0.9), by: 1.4, ...C(-0.9, 0, 0, 0.1) }, 'esce'],
      [0.06, { bx: -2.0, ax: -1.0, az: -2.5, ...C(-1.1, -0.34, -0.22, -0.16, 0.24), ...piedi(-0.9, 0.3) }, 'esce'],
      [0.2, { ax: -0.9, az: -1.8, ...C(-0.9, -0.24, -0.34, -0.08, 0.34), ...piedi(-0.9, -0.3) }, 'esce'],
      [0.34, { ax: -2.9, az: -0.6, by: 0.4, ...C(-0.7, 0.22, -0.3, 0.2, 0), ...piedi(-0.5, 0.6, 0.14) }, 'entra'],
      [0.72, { ...teso(), ...piedi(-0.25, 0.3), apre: 0 }],
    ],
  }),
];

const elios: Terna = [
  // cerimonia: arco alto verso il sole, poi scende con la freccia
  colpo('alba-ritta', {
    tc: 0.03, fine: 0.56, peso: 0.35, fermo: 0.08, oltre: 0.16,
    car: { ...teso(-1.35, 0.1), ...piedi(-0.05, 0.05, 0.16) },
    con: { ax: -1.6, az: -2.7, ...C(-1.4, -0.1, 0, -0.08), ...piedi(-0.05, 0.05, 0.16) },
    // resta a braccia aperte, poi le alza insieme sopra la testa
    sup: { bx: -2.6, bz: 0.5, ax: -2.6, az: -0.6, ...C(-1.0, -0.16, 0, -0.08) },
    gua: { ...teso(-1.3, 0.55), ...C(-1.3, -0.16, 0, -0.03), ...piedi(0, 0.1, 0.1) },
  }),
  // tiro alto in punta di piedi, con un quarto di giro
  colpo('alba-alta', {
    tc: 0.03, fine: 0.6, peso: 0.35, fermo: 0.05, oltre: 0.2,
    car: { ...teso(-1.3, 0.35), ...C(-1.3, -0.14, 0, -0.08, 0.06), ...piedi(0, 0.15) },
    con: { ax: -1.8, az: -2.6, ...C(-1.45, -0.2, -0.04, -0.1, 0.1), ...piedi(0.7, 0) },
    sup: { bx: -1.4, bz: 1.3, ax: -1.4, az: -1.3, ...C(0.5, 0.05, 0, 0.04, 0), ...piedi(0.2, -0.3) },
    gua: { ...teso(-0.6), bz: 0.35, az: -1.3, ...C(-0.55, 0.1, 0, 0.08), ...piedi(-0.5, 0.45) },
  }),
  // si solleva da terra, l'arco si spalanca come il sole che nasce
  mossa('alba-sole', {
    contatto: 0.05, fine: 0.9, attesa: 1, peso: 0.9,
    chiavi: [
      [0.025, { ...teso(-0.6), bz: 0.6, ...C(-0.6, 0.1, 0, 0.12), ...piedi(-0.2, 0.2) }, 'esce'],
      [0.06, { ax: -1.5, az: -1.9, ...C(-0.7, -0.2, 0, -0.14, 0.15) }, 'esce'],
      [0.24, { bx: -1.9, bz: 1.0, ax: -1.9, az: -1.3, ...C(-0.2, -0.26, -0.05, -0.12, 0.42), ...piedi(0.25, 0.45) }, 'esce'],
      [0.46, { bx: -2.2, bz: 0.8, ax: -2.2, az: -0.9, ...C(-0.4, -0.16, 0, -0.06, 0.34) }],
      [0.6, { ...C(-0.9, 0.14, 0, 0.14, 0), ...piedi(-0.35, 0.35, 0.1) }, 'entra'],
      [0.9, { ...teso(-1.3), ...piedi(-0.05, 0.05, 0.16) }],
    ],
  }),
];

const mira: Terna = [
  // lancio del giavellotto sopra la spalla
  colpo('giavellotto-alto', {
    tc: 0.05, lama: 0.004, fine: 0.66, peso: 0.45, fermo: 0.03, oltre: 0.13,
    car: { ...B(-2.5, 0.5, 1.6), ...A(-1.6, 0.1), ...C(1.1, -0.22, -0.1, -0.06), ...piedi(-0.6, 0.3) },
    con: { ...B(-1.5, -0.2, 1.5), ...A(0.3, -0.5), ...C(-0.7, 0.36, 0.3, -0.08), ...piedi(-0.75, 0.8) },
    sup: { ...B(-0.5, -0.8, 1.2), ...A(0.7, -0.6), ...C(-1.05, 0.46, 0.34), ...piedi(-0.4, 1.0) },
    gua: { ...B(0.5, 0.5, 1.5), ...A(-0.9, 0.3), ...C(0.9, 0.24, 0, 0.12), ...piedi(-0.7, 0.55, 0.05) },
  }),
  // fiondata da sotto, radente
  colpo('giavellotto-basso', {
    tc: 0.05, fine: 0.68, peso: 0.45, fermo: 0.03, oltre: 0.15,
    car: { ...B(0.9, 0.5, 1.4), ...A(-1.2, 0.3), ...C(1.0, 0.36, -0.08, 0.16), ...piedi(-0.8, 0.5, 0.06) },
    con: { ...B(-0.7, 0.1, 1.5), ...A(0.2, -0.7), ...C(-0.35, 0.3, 0.26, 0), ...piedi(-0.9, 0.75, 0.06) },
    sup: { ...B(-2.2, -0.35, 2.4), ...A(0.4, -0.9), ...C(-0.85, 0.02, 0.24, -0.08), ...piedi(-0.6, 0.6) },
    gua: { ...B(-2.6, 0.5, 1.8), ...A(-1.7, 0.1), ...C(1.1, -0.18, 0), ...piedi(-0.2, 0.45) },
  }),
  // rincorsa e salto, il corpo si apre e poi si chiude come una frusta
  colpo('giavellotto-salto', {
    tc: 0.085, fine: 0.95, peso: 1, tonfo: 0.3, fermo: 0.04, oltre: 0.16,
    car: { ...B(-2.7, 0.8, 1.7), ...A(-2.0, -0.2), ...C(1.35, -0.45, 0, -0.18, 0.45), ...piedi(-0.8, 1.0) },
    con: { ...B(-1.6, -0.2, 1.5), ...A(0.6, -0.6), ...C(-0.8, 0.4, 0.36, -0.1, 0.36), ...piedi(0.6, -0.7) },
    sup: { ...B(-0.3, -0.9, 1.1), ...A(0.9, -0.5), ...C(-1.2, 0.62, 0.46, 0.2, 0), ...piedi(-0.9, 0.9, 0.1) },
    gua: { ...B(-2.3, 0.5, 1.8), ...A(-1.4, 0.1), ...C(0.9, -0.12, 0), ...piedi(-0.35, 0.3) },
  }),
];

const dagna: Terna = [
  // alla spalla: il rinculo la sposta e ricarica col piede
  colpo('balestra-spalla', {
    tc: 0.03, fine: 0.62, peso: 0.5, fermo: 0.04, oltre: 0.12,
    car: { ...B(-1.5, 0.05, 1.57), ...A(-1.35, 0.55), ...C(0.1, 0.14, 0.02, 0.05), ...piedi(-0.45, 0.45, 0.08) },
    con: { ...B(-1.95, 0.1, 2.2), ...A(-1.6, 0.4), ...C(0.35, -0.22, -0.2, 0.06), ...piedi(-0.6, 0.35, 0.08) },
    sup: { ...B(-0.45, 0, 0.5), ...A(-0.5, 0.35), ...C(0, 0.5, -0.08, 0.12), ...piedi(-0.5, 0.2, 0.08) },
    gua: { ...B(-0.75, 0.1, 1.55), ...A(-0.8, 0.6), ...C(0.35, 0.1, 0, 0.08), ...piedi(-0.4, 0.4, 0.14) },
  }),
  // dal fianco, di rabbia
  colpo('balestra-fianco', {
    tc: 0.03, fine: 0.62, peso: 0.5, fermo: 0.04, oltre: 0.12,
    car: { ...B(-0.7, 0.05, 1.57), ...A(-0.8, 0.6), ...C(0.3, 0.08, 0.04, 0.08), ...piedi(-0.4, 0.4, 0.16) },
    con: { ...B(-1.0, 0.25, 2.0), ...A(-1.1, 0.3), ...C(0.75, -0.12, -0.2, 0.02), ...piedi(-0.55, 0.3, 0.16) },
    sup: { ...B(-1.9, 0.2, 2.9), ...A(-1.7, 0.5), ...C(0.2, -0.1, -0.1), ...piedi(-0.2, 0.2, 0.12) },
    gua: { ...B(-1.45, 0.05, 1.57), ...A(-1.3, 0.55), ...C(0.05, 0.22, 0, 0.14), ...piedi(-1.05, 0.9) },
  }),
  // in ginocchio, il colpo grosso: la spinge indietro strisciando
  colpo('balestra-ginocchio', {
    tc: 0.035, fine: 0.95, peso: 1, tonfo: 0.4, fermo: 0.05, oltre: 0.22,
    car: { ...B(-1.5, 0.05, 1.57), ...A(-1.35, 0.55), ...C(0.05, 0.24, 0.04, 0.16), ...piedi(-1.1, 0.95) },
    con: { ...B(-2.4, 0.15, 2.8), ...A(-1.9, 0.3), ...C(0.4, -0.35, -0.3, 0.02, 0.06), ...piedi(-0.9, 0.4) },
    sup: { ...B(-2.1, 0.2, 2.5), ...A(-0.9, -0.7), ...C(0.5, -0.16, -0.46, 0.08, 0), ...piedi(-0.75, 0.5, 0.12) },
    gua: { ...B(-1.45, 0.05, 1.57), ...A(-1.3, 0.55), ...C(0.05, 0.12, 0), ...piedi(-0.35, 0.35, 0.08) },
  }),
];

/** verga in piedi accanto al corpo */
const verga = (bx = -0.75, bz = 0.35): Posa => B(bx, bz, 3.05);

const nina: Terna = [
  // un tocco di polso: la verga fa un cerchietto e punta
  colpo('fiori-tocco', {
    tc: 0.05, fine: 0.62, peso: 0.25, oltre: 0.14,
    car: { ...B(-1.6, 0.3, 3.9), ...A(-0.5, -0.4), ...C(0.35, -0.08, 0, 0.04), ...piedi(0, 0.1) },
    con: { ...B(-1.7, -0.1, 1.7), ...A(0.3, -0.7), ...C(-0.3, 0.14, 0.12, -0.06), ...piedi(0.55, -0.1) },
    sup: { ...B(-1.9, 0.1, 2.3), ...A(0.2, -0.8), ...C(-0.35, 0.06, 0.1, -0.06, 0.05), ...piedi(0.7, 0) },
    gua: { ...verga(-0.8, 0.4), ax: 0.4, az: 0.5, ...C(-0.4, 0.12, 0, 0.06), ...piedi(-0.1, 0.1) },
  }),
  // semina: la mano libera sparge i semi a ventaglio
  colpo('fiori-semina', {
    tc: 0.05, fine: 0.62, peso: 0.25, oltre: 0.16,
    car: { ...A(-0.5, 0.95), ...verga(-0.8, 0.5), ...C(-0.6, 0.2, 0, 0.1), ...piedi(-0.2, 0.2) },
    con: { ...A(-1.5, -0.2), ...verga(-0.9, 0.55), ...C(0.35, 0.14, 0.12, -0.04), ...piedi(-0.5, 0.3) },
    sup: { ...A(-1.7, -1.2), ...C(0.75, 0, 0.08, -0.05), ...piedi(-0.3, 0.45) },
    gua: { ...B(-2.4, 0.2, 3.1), ...A(-2.3, -0.2), ...C(0.3, 0.1, 0, 0.16), ...piedi(-0.2, 0.2, 0.1) },
  }),
  // saltello con la verga in cielo: sboccia tutto
  mossa('fiori-sboccio', {
    contatto: 0.08, fine: 0.9, attesa: 1, peso: 0.7,
    chiavi: [
      [0.035, { ...B(-1.2, 0.1, 2.6), ...A(-1.0, 0.4), ...C(0.6, 0.3, 0, 0.22), ...piedi(-0.3, 0.3, 0.14), anche: 0.3 }, 'esce'],
      [0.09, { ...B(-3.0, 0.1, 3.1), ...A(-2.8, -0.6), ...C(-0.6, -0.12, 0.05, -0.18, 0.3), ...piedi(0.7, 0.2), anche: 0 }, 'esce'],
      [0.34, { ...B(-2.9, 0.4, 3.0), ...A(-2.0, -1.2), ...C(-Math.PI * 2 - 0.2, -0.05, 0.05, -0.1, 0.24), ...piedi(0.4, 0.6) }, 'linea'],
      [0.46, { ...B(-1.7, 0.1, 2.0), ...A(-1.2, -1.1), ...C(-Math.PI * 2, 0.2, 0.08, 0.16, 0), ...piedi(-0.3, 0.3, 0.12) }, 'entra'],
      [0.9, { ...verga(-0.9, 0.4), ...A(-0.4, -0.3), ...C(-Math.PI * 2 + 0.2, 0, 0, 0), ...piedi(0, 0.05), anche: 0.75, apre: 0 }],
    ],
  }),
];

const selene: Terna = [
  // il bastone taglia l'aria di traverso
  colpo('vento-taglio', {
    tc: 0.055, fine: 0.62, peso: 0.3, oltre: 0.16,
    car: { ...T(-1.7, 1.2, 0.5), ...A(-0.6, -0.5), ...C(0.8, -0.05, 0, 0.02), ...piedi(-0.1, 0.2) },
    con: { ...T(-1.5, 0, 0), ...A(-0.5, -1.0), ...C(-0.2, 0.1, 0.14, -0.06), ...piedi(-0.4, 0.4) },
    sup: { ...T(-1.4, -1.0, -0.3), ...A(-0.7, -1.3), ...C(-0.75, 0.06, 0.1, -0.05, 0.04), ...piedi(-0.35, 0.65) },
    gua: { ...T(-1.0, -1.1, -0.3), ...A(-0.4, -0.7), ...C(-0.8, 0.08, 0, 0.04), ...piedi(-0.15, 0.25) },
    tagli: [{ tipo: 'taglio', da: 0.012, incl: 0.2, senso: -1, arco: 2.4, largo: 0.24, r: 0.8, muto: true, y: 0.9 }],
  }),
  // e torna, salendo: la veste la segue
  colpo('vento-ritorno', {
    tc: 0.055, fine: 0.64, peso: 0.3, oltre: 0.18,
    car: { ...T(-0.8, -1.2, -0.5), ...A(-0.3, -0.4), ...C(-1.0, 0.16, 0, 0.1), ...piedi(-0.35, 0.35) },
    con: { ...T(-1.6, 0.1, 0), ...A(-0.9, -0.9), ...C(0.2, 0, 0.1, -0.08), ...piedi(0.3, -0.35) },
    sup: { ...T(-2.6, 0.9, 0.3), ...A(-1.5, -1.3), ...C(0.8, -0.18, 0.05, -0.1, 0.1), ...piedi(0.6, -0.1) },
    gua: { ...B(-2.2, 0.35, 3.3), ...A(-1.3, -0.2), ...C(0.6, -0.05, 0, 0.04), ...piedi(-0.1, 0.2) },
    tagli: [{ tipo: 'taglio', da: 0.012, incl: 0.8, senso: 1, arco: 2.6, largo: 0.24, r: 0.85, muto: true, y: 0.9 }],
  }),
  // palmo aperto e bastone dietro: spinge via il vento e resta sospesa
  mossa('vento-spinta', {
    contatto: 0.075, fine: 0.92, attesa: 1, peso: 0.8,
    chiavi: [
      [0.035, { ...B(-1.8, 0.8, 3.6), ...A(-0.3, 0.6), ...C(-0.7, -0.1, -0.1, 0.1), ...piedi(-0.1, 0.2) }, 'esce'],
      [0.08, { ...B(0.5, 0.7, 1.2), ...A(-1.65, 0.1), ...C(0.75, 0.24, 0.24, -0.1, 0.08), ...piedi(-0.6, 0.7) }, 'entra'],
      [0.36, { ...B(0.6, 0.8, 1.2), ...A(-1.7, 0), ...C(0.8, 0.12, 0.2, -0.08, 0.26), ...piedi(-0.2, 0.75) }, 'esce'],
      [0.56, { ...B(-0.4, 0.6, 2.4), ...A(-1.0, -0.4), ...C(0.4, 0.12, 0.05, 0.1, 0), ...piedi(-0.3, 0.35) }, 'entra'],
      [0.92, { ...T(-1.6, 1.0, 0.3), ...A(-0.5, -0.4), ...C(0.6, 0, 0, 0), ...piedi(0, 0.15) }],
    ],
    tagli: [{ tipo: 'montante', da: 0.05, arco: 2.6, centro: -0.4, incl: 1.5, largo: 0.5, r: 0.85, y: 0.9, muto: true }],
  }),
];

const orso: Terna = [
  // batte il bastone a terra: il ghiaccio parte dal colpo
  colpo('gelo-batte', {
    tc: 0.07, fine: 0.74, peso: 0.5, tonfo: 0.5, fermo: 0.06,
    car: { ...B(-2.1, 0.15, 3.1), ...A(-1.9, 0.5), ...C(0.15, -0.15, 0, -0.08, 0.08), ...piedi(0, 0.1, 0.12) },
    con: { ...B(-0.9, 0.05, 2.75), ...A(-1.0, 0.6), ...C(-0.05, 0.28, 0.1, 0.2, 0), ...piedi(-0.4, 0.3, 0.18) },
    sup: { ...B(-0.95, 0.05, 2.7), ...C(-0.05, 0.24, 0.1, 0.06) },
    gua: { ...verga(-0.8, 0.4), ax: 0.7, az: -0.1, ...C(-0.75, 0.1, 0, 0.08), ...piedi(0.2, -0.2, 0.12) },
  }),
  // getta il blocco di spalla, come un masso
  colpo('gelo-getta', {
    tc: 0.075, fine: 0.8, peso: 0.55, oltre: 0.15,
    car: { ax: -0.6, az: -0.2, ...verga(-0.5, 0.6), ...C(-1.0, -0.1, -0.12, 0.16), ...piedi(0.45, -0.25, 0.1) },
    con: { ax: -1.9, az: 0.2, ...verga(0.1, 0.7), ...C(0.7, 0.24, 0.3, -0.1), ...piedi(-0.7, 0.7, 0.08) },
    sup: { ax: -1.3, az: 0.6, ...C(1.0, 0.36, 0.34), ...piedi(-0.7, 0.85) },
    gua: { ...B(-1.9, 0.1, 3.1), ...A(-1.8, 0.5), ...C(0.1, -0.05, 0, 0.05), ...piedi(-0.15, 0.15, 0.14) },
  }),
  // a due mani: gira il bastone sopra la testa e lo punta come una lancia
  colpo('gelo-lancia', {
    tc: 0.095, lama: 0.004, fine: 1.0, peso: 1, tonfo: 0.7, fermo: 0.1,
    car: { ...B(-2.9, 0.1, 4.2), ...A(-2.8, 0.4), ...C(0.6, -0.36, -0.08, -0.12, 0.1), ...piedi(0.2, 0.2, 0.14) },
    con: { ...B(-1.45, -0.15, 1.6), ...A(-1.35, 0.6), ...C(-0.3, 0.34, 0.34, 0.12, 0), ...piedi(-0.9, 0.8, 0.14) },
    sup: { ...B(-1.75, -0.15, 1.8), ...C(-0.3, 0.2, 0.26, 0.04) },
    gua: { ...B(-1.7, 0.2, 3.1), ...A(-1.5, 0.5), ...C(0.1, 0, 0), ...piedi(-0.05, 0.1, 0.12) },
    tagli: [{ tipo: 'verticale', da: 0.029, arco: 2.4, centro: 0.4, largo: 0.3, r: 0.85, y: 0.95, muto: true }],
  }),
];

const corvo: Terna = [
  // la mano morta si alza: le anime escono da terra
  colpo('ossa-chiama', {
    tc: 0.06, fine: 0.7, peso: 0.3, oltre: 0.2,
    car: { ax: 0.1, az: 0.2, ay: 0, ...verga(-0.7, 0.45), ...C(0.2, 0.3, 0, 0.1), ...piedi(-0.15, 0.2) },
    con: { ax: -1.5, az: -0.1, ...verga(-0.6, 0.6), ...C(0.35, 0.02, 0.05, -0.06), ...piedi(-0.3, 0.25) },
    sup: { ax: -2.5, az: -0.3, ...C(0.45, -0.22, 0.02, -0.1, 0.06) },
    gua: { ...B(0.3, 0.5, 2.2), ...A(-1.0, -0.2), ...C(0.7, 0.16, 0, 0.04), ...piedi(-0.2, 0.3) },
  }),
  // lo scettro indica i vivi, come una condanna
  colpo('ossa-condanna', {
    tc: 0.06, lama: 0.004, fine: 0.72, peso: 0.3, fermo: 0.09, oltre: 0.12,
    car: { ...B(-2.7, 0.6, 3.5), ...A(0.2, -0.3), ...C(0.75, -0.18, -0.05, -0.05), ...piedi(-0.05, 0.2) },
    con: { ...B(-1.55, 0.05, 1.65), ...A(0.5, -0.5), ...C(-0.35, 0.12, 0.14, 0), ...piedi(-0.45, 0.4) },
    sup: { ...B(-1.65, 0.05, 1.75), ...C(-0.4, 0.06, 0.12) },
    gua: { ...B(-1.0, -0.4, 2.8), ...A(-1.0, 0.6), ...C(0, 0.2, 0, 0.1), ...piedi(-0.1, 0.1) },
  }),
  // si libra e spalanca le braccia: la corte intera risponde
  mossa('ossa-corte', {
    contatto: 0.08, fine: 1.0, attesa: 1, peso: 0.85,
    chiavi: [
      [0.04, { ...B(-1.2, -0.6, 2.9), ...A(-1.2, 0.8), ...C(0, 0.38, 0, 0.16), ...piedi(-0.1, 0.1) }, 'esce'],
      [0.1, { ...B(-2.0, 1.1, 3.1), ...A(-2.0, -1.1), ...C(0, -0.16, 0.05, -0.14, 0.16), ...piedi(0.15, 0.2) }, 'esce'],
      [0.44, { ...B(-2.3, 1.15, 3.3), ...A(-2.3, -1.15), ...C(0, -0.24, 0, -0.1, 0.4), ...piedi(0.3, 0.45), mento: -0.15 }, 'esce'],
      [0.62, { ...B(-1.0, 0.5, 2.9), ...A(-0.7, -0.5), ...C(0.1, 0.12, 0, 0.1, 0), ...piedi(-0.1, 0.15), mento: 0 }, 'entra'],
      [1.0, { ...verga(-0.75, 0.45), ax: -0.1, az: 0.1, ...C(0.15, 0.1, 0, 0) }],
    ],
  }),
];

const astra: Terna = [
  // braccio teso, immobile: il raggio parte dal globo
  colpo('stelle-raggio', {
    tc: 0.035, fine: 0.62, peso: 0.35, fermo: 0.12, oltre: 0.12,
    car: { ...B(-0.9, -0.3, 2), ...A(-0.4, -0.4), ...C(0.45, 0, -0.04, 0.05), ...piedi(0, 0.1) },
    con: { ...B(-1.6, 0.5, 2.6), ...A(0.6, -0.5), ...C(-0.5, 0.05, 0.12, -0.07), ...piedi(-0.15, 0.35) },
    sup: { ...B(-1.75, 0.6, 2.8), ...A(0.7, -0.6), ...C(-0.55, -0.02, 0.06) },
    gua: { ...B(-0.4, 0.9, 1.9), ...A(-0.6, 0.4), ...C(0.5, 0.08, 0, 0.05), ...piedi(-0.15, 0.2) },
  }),
  // il globo passa dietro la schiena e risale dal basso sul palmo
  colpo('stelle-orbita', {
    tc: 0.05, fine: 0.66, peso: 0.35, oltre: 0.18,
    car: { ...B(0.8, 0.7, 1.4), ...A(-1.4, 0.3), ...C(0.95, 0.2, -0.05, 0.12), ...piedi(-0.4, 0.2) },
    con: { ...B(-1.25, 0, 2.2), ...A(-1.2, -0.9), ...C(-0.1, 0.06, 0.12, -0.06), ...piedi(-0.4, 0.45) },
    sup: { ...B(-2.7, -0.1, 3.3), ...A(-1.0, -1.3), ...C(-0.6, -0.2, 0.05, -0.12, 0.12), ...piedi(0.1, 0.8) },
    gua: { ...B(-2.6, 0.2, 3.3), ...A(-2.6, -0.2), ...C(0, -0.08, 0, 0.02), ...piedi(0, 0.05) },
  }),
  // tira giù una stella con tutte e due le mani
  mossa('stelle-caduta', {
    contatto: 0.075, fine: 0.95, attesa: 1, peso: 0.9,
    chiavi: [
      [0.035, { ...B(-3.1, 0.2, 3.4), ...A(-3.1, -0.2), ...C(0.2, -0.3, 0, -0.18, 0.2), ...piedi(0.2, 0.3) }, 'esce'],
      [0.085, { ...B(-1.3, -0.2, 1.8), ...A(-1.3, 0.2), ...C(-0.1, 0.34, 0.2, 0.14, 0.05), ...piedi(-0.6, 0.6) }, 'entra'],
      [0.2, {}],
      [0.4, { ...B(-1.2, 0.9, 2), ...A(-1.2, -0.9), ...C(0, 0.05, 0.1, -0.05, 0), ...piedi(-0.4, 0.45) }, 'esce'],
      [0.95, { ...B(-0.9, -0.1, 2.2), ...A(-0.6, -0.2), ...C(0.35, 0, 0, 0), ...piedi(0, 0.1) }],
    ],
  }),
];

const sirio: Terna = [
  // tiro da lanciatore: il braccio passa sopra
  colpo('sirio-lancia', {
    tc: 0.055, fine: 0.7, peso: 0.35, fermo: 0.03, oltre: 0.14,
    car: { ...B(-2.7, 0.9, 3.6), ...A(-1.5, 0.2), ...C(1.0, -0.2, -0.06, -0.05), ...piedi(-0.4, 0.2) },
    con: { ...B(-1.55, -0.1, 1.6), ...A(0.2, -0.4), ...C(-0.5, 0.26, 0.2, -0.05), ...piedi(-0.6, 0.6) },
    sup: { ...B(-0.4, -0.7, 0.8), ...A(0.5, -0.5), ...C(-0.9, 0.36, 0.2) , ...piedi(-0.4, 0.75) },
    gua: { ...B(-1.9, 0.1, 2.6), ax: 0.4, az: -0.4, ...C(-0.6, 0, 0, 0.06), ...piedi(-0.1, 0.1) },
  }),
  // la fa saltellare e la schiaffeggia via con l'altra mano
  colpo('sirio-schiaffo', {
    tc: 0.05, fine: 0.7, peso: 0.35, oltre: 0.16,
    car: { ...B(-2.2, -0.1, 3.0), ax: -1.4, az: -1.4, ...C(-0.85, -0.04, 0, 0.05), ...piedi(0.15, 0) },
    con: { ...B(-1.0, 0.4, 2.1), ax: -1.65, az: 0.3, ...C(0.4, 0.12, 0.12, -0.05), ...piedi(-0.35, 0.3) },
    sup: { ...B(-0.7, 0.6, 1.9), ax: -1.5, az: 1.15, ...C(0.95, 0.08, 0.08), ...piedi(-0.2, 0.5) },
    gua: { ...B(-1.2, -0.45, 2.2), ax: -1.2, az: 0.55, ...C(0.7, -0.05, 0), ...piedi(-0.4, 0.05) },
  }),
  // caricamento da campione: ginocchio al petto, giro e via
  mossa('sirio-campione', {
    contatto: 0.09, fine: 1.0, attesa: 1, peso: 0.9, tonfo: 0.3,
    chiavi: [
      [0.045, { ...B(-1.0, 0.6, 2.4), ...A(-1.6, 0.1), ...C(1.4, -0.24, -0.1, -0.08, 0.05), gs: -1.5, gd: 0.1, apre: 0 }, 'esce'],
      [0.1, { ...B(-2.2, 0.1, 2.0), ...A(0.4, -0.6), ...C(-0.6, 0.36, 0.36, -0.06, 0), ...piedi(-0.95, 0.8) }, 'entra'],
      [0.26, { ...B(0.1, -0.9, 0.4), ...A(0.8, -0.5), ...C(-1.35, 0.6, 0.38, 0.1), ...piedi(-0.6, 1.15) }, 'esce'],
      [0.45, { ...C(-1.2, 0.5, 0.3, 0.06) }],
      [1.0, { ...B(-1.6, 0.6, 2.8), ...A(-0.8, 0), ...C(0.5, -0.05, 0, 0), ...piedi(-0.05, 0.1) }],
    ],
  }),
];

const nerea: Terna = [
  // il tridente punge e la bolla si stacca dalle punte
  colpo('acqua-punge', {
    tc: 0.055, lama: 0.004, fine: 0.62, peso: 0.3, oltre: 0.14,
    car: { ...B(0.2, 0.3, 1.6), ...A(-0.9, 0.4), ...C(0.6, 0.02, -0.08, 0.05), ...piedi(-0.15, 0.2) },
    con: { ...B(-1.3, 0.1, 1.65), ...A(0.1, -0.5), ...C(-0.35, 0.16, 0.2, -0.05), ...piedi(-0.5, 0.45) },
    sup: { ...B(-0.8, 0.15, 1.8), ...A(-0.2, -0.4), ...C(-0.1, 0, 0.04) },
    gua: { ...B(-1.0, 0.2, 0.9), ...A(-1.0, 0.5), ...C(0.35, 0.16, 0, 0.06), ...piedi(-0.2, 0.2) },
  }),
  // mescola l'aria in un gorgo e lo sospinge
  mossa('acqua-gorgo', {
    contatto: 0.06, fine: 0.68, attesa: 1, peso: 0.3,
    chiavi: [
      [0.025, { ...B(-1.0, 0.7, 1.4), ...C(0.5, 0.1, 0, 0.05), ...A(-0.6, -0.5) }, 'esce'],
      [0.06, { ...B(-1.6, 0.2, 1.7), ...C(0, 0.12, 0.12, -0.04), ...piedi(-0.35, 0.3) }, 'linea'],
      [0.12, { ...B(-2.0, -0.4, 1.8), ...A(-1.0, -0.9), ...C(-0.35, 0, 0.12, -0.05) }, 'linea'],
      [0.19, { ...B(-1.3, -0.5, 1.3), ...C(-0.45, 0.14, 0.1, 0.05) }, 'linea'],
      [0.28, { ...B(-1.2, 0.5, 1.5), ...C(0.25, 0.1, 0.05, 0) }, 'esce'],
      [0.68, { ...B(-1.9, 0.1, 3.1), ...A(-1.7, 0.45), ...C(0.05, -0.06, 0, 0), ...piedi(-0.05, 0.1) }],
    ],
    tagli: [{ tipo: 'giro', da: 0.02, incl: 1.35, alza: 0, r: 0.42, y: 0.95, largo: 0.4, durata: 0.16, muto: true }],
  }),
  // pianta il tridente: l'acqua sale
  colpo('acqua-zampillo', {
    tc: 0.085, fine: 0.92, peso: 0.85, tonfo: 0.5, fermo: 0.16,
    car: { ...B(-2.7, 0, 3.1), ...A(-2.6, 0.35), ...C(0, -0.2, 0, -0.14, 0.16), ...piedi(0.1, 0.1) },
    con: { ...B(-0.95, -0.1, 2.95), ...A(-1.0, 0.5), ...C(0, 0.3, 0.12, 0.2, 0), ...piedi(-0.45, 0.35, 0.14) },
    sup: { ...B(-1.3, -0.1, 3.05), ...A(-2.2, -0.6), ...C(0.1, -0.14, 0.05, -0.08) },
    gua: { ...B(-0.2, 0.3, 1.7), ...A(-0.8, 0.3), ...C(0.45, 0.02, 0), ...piedi(-0.1, 0.15) },
  }),
];

/** liuto imbracciato di traverso davanti al petto */
const liuto: Posa = { bx: -0.95, bz: -0.55, by: 0, polso: 0.1, polsoZ: 1.0 };
const cassio: Terna = [
  // pennata in giù, anca di qua
  colpo('liuto-giu', {
    tc: 0.045, fine: 0.55, peso: 0.25, oltre: 0.12,
    car: { ...liuto, ...A(-1.9, 0.6), ...C(0.2, -0.1, 0, -0.03, 0, 0.06), ...piedi(0, 0.1) },
    con: { ...A(-0.9, 0.55), ...C(-0.2, 0.18, 0.08, 0.08, 0, -0.1), ...piedi(-0.4, 0.2) },
    sup: { ...A(-0.3, 0.1), ...C(-0.35, 0.12, 0.06, 0, 0, -0.14) },
    gua: { ...A(-0.4, 0.35), ...C(-0.3, 0.06, 0, 0.03, 0, -0.08), ...piedi(-0.15, 0.05) },
  }),
  // in su, con un passo di danza
  colpo('liuto-su', {
    tc: 0.045, fine: 0.55, peso: 0.25, oltre: 0.16,
    car: { ...liuto, ...A(-0.3, 0.3), ...C(-0.45, 0.14, 0, 0.08, 0, -0.1), ...piedi(-0.1, 0.1) },
    con: { ...A(-1.3, 0.55), ...C(0.25, -0.05, 0.08, -0.06, 0.04, 0.1), ...piedi(0.1, -0.35) },
    sup: { ...A(-2.5, -0.5), ...C(0.65, -0.18, 0.05, -0.08, 0.1, 0.14), ...piedi(0.8, 0) },
    gua: { ...A(-2.7, -0.3), bx: -1.1, ...C(0.45, -0.1, 0, 0, 0, 0.04), ...piedi(-0.15, 0.2, 0.08) },
  }),
  // mulinello col braccio e scivolata sulle ginocchia: l'accordo
  mossa('liuto-accordo', {
    contatto: 0.09, fine: 1.0, attesa: 1, peso: 0.9, tonfo: 0.4,
    chiavi: [
      [0.045, { ...liuto, bx: -1.2, ax: -3.4, az: -0.3, ...C(0.4, -0.3, 0, -0.1, 0.18), ...piedi(-0.3, 0.6) }, 'esce'],
      [0.09, { ax: -1.0, az: 0.5, ...C(-0.15, 0.1, 0.3, 0.2, 0), ...piedi(-1.2, 1.1, 0.1) }, 'entra'],
      [0.3, { ax: 0.3, az: -0.3, bx: -1.5, bz: -0.2, ...C(-0.2, -0.4, 0.46, 0.1), mento: -0.2 }, 'esce'],
      [0.5, { ax: -2.6, az: -0.5 }, 'dolce'],
      [1.0, { ...liuto, ...A(-1.4, 0.55), ...C(0.1, 0, 0, 0), ...piedi(0, 0.1), apre: 0, mento: 0 }],
    ],
  }),
];

const pip: Terna = [
  // lancia in aria l'ingranaggio e lo batte con la chiave
  colpo('chiave-battuta', {
    tc: 0.055, fine: 0.52, peso: 0.35, oltre: 0.13,
    car: { ...T(-1.9, 1.1, 0.8), ...A(-1.7, 0.4), ...C(1.0, -0.05, -0.05, 0.05), ...piedi(-0.5, 0.2) },
    con: { ...T(-1.4, -0.05, 0), ...A(-0.4, -0.4), ...C(-0.4, 0.14, 0.14, -0.05), ...piedi(-0.5, 0.45) },
    sup: { ...T(-1.6, -1.1, -0.3), ...A(0, -0.7), ...C(-1.15, 0.05, 0.1), ...piedi(-0.3, 0.6) },
    gua: { ...B(-0.4, 0.3, 1.4), ax: -1.3, az: 1.0, ...C(-0.85, 0.16, 0, 0.1), ...piedi(0.2, -0.15, 0.08) },
    tagli: [{ tipo: 'taglio', da: 0.015, incl: 0.3, senso: -1, arco: 2.4, largo: 0.3, r: 0.6, muto: true, y: 0.8 }],
  }),
  // disco di rovescio con la mano libera
  colpo('chiave-disco', {
    tc: 0.05, fine: 0.52, peso: 0.35, oltre: 0.14,
    car: { ax: -1.35, az: 1.25, ...B(0.3, 0.4, 1.3), ...C(-1.15, 0.2, -0.04, 0.12), ...piedi(0.3, -0.2, 0.06) },
    con: { ax: -1.55, az: -0.2, ...B(0.6, 0.5, 1.2), ...C(0.25, 0.08, 0.14, -0.06), ...piedi(-0.55, 0.45) },
    sup: { ax: -1.7, az: -1.25, ...C(0.7, -0.05, 0.1, -0.04, 0.04), ...piedi(-0.4, 0.7) },
    gua: { ...T(-0.5, 0.9, 0.3), ...A(-0.6, 0.9), ...C(1.0, 0.22, 0, 0.12), ...piedi(-0.3, 0.3, 0.12) },
  }),
  // a due mani, da golf: la chiave parte dai piedi e lo fa girare
  mossa('chiave-golf', {
    contatto: 0.08, fine: 0.85, attesa: 1, peso: 0.85, tonfo: 0.2,
    chiavi: [
      [0.04, { ...T(0.4, 1.2, 0.8), ...A(-0.4, 1.2), ...C(1.6, 0.3, 0, 0.16), ...piedi(-0.2, 0.2, 0.16), anche: 0.6 }, 'esce'],
      [0.085, { ...T(-0.8, 0, 0), ...A(-0.8, 0.5), ...C(-0.1, 0.24, 0.14, -0.05), ...piedi(-0.4, 0.4, 0.14), anche: 0.3 }, 'entra'],
      [0.24, { ...T(-2.4, -0.6, 0), ...A(-2.3, 0.6), ...C(-2.2, -0.12, 0.12, -0.12, 0.12), ...piedi(0.1, 0.7), anche: 0 }, 'esce'],
      [0.42, { ...C(-Math.PI * 2 + 0.4, 0.08, 0.05, 0.1, 0), ...T(-1.8, 0.2, 0), ...piedi(-0.4, 0.3, 0.12) }, 'esce'],
      [0.85, { ...T(-1.7, 0.95, 0.5), ...A(-1.4, 0.4), ...C(-Math.PI * 2 + 0.7, 0, 0, 0.03), ...piedi(-0.25, 0.15), anche: 0.75 }],
    ],
    tagli: [{ tipo: 'montante', da: 0.04, incl: 1.0, arco: 3.4, largo: 0.34, r: 0.75, y: 0.8, muto: true }],
  }),
];

export const MOSSE: Record<string, Terna> = { bruno, lia, tobia, nina, grigio, selene, ferro, mira, pip, ada, vesper, orso, kaito, fiamma, corvo, astra, ignazio, nerea, brando, cassio, dagna, sirio, zaira, thalassa, elios };

/** arma trovata di un altro tipo: il corpo segue l'arma che ha in mano */
const PER_ARMA: Record<string, string> = {
  martello: 'bruno', serratura: 'bruno', arco: 'lia', 'spada-scudo': 'tobia', 'bastone-fiori': 'nina', pugnali: 'grigio', 'bastone-vento': 'selene',
  lancia: 'thalassa', 'mazza-sacra': 'ada', falce: 'vesper', 'bastone-ghiaccio': 'orso', katana: 'kaito', padella: 'fiamma', 'scettro-ossa': 'corvo',
  globo: 'astra', tridente: 'thalassa', ascia: 'brando', liuto: 'cassio', balestra: 'dagna', ventaglio: 'zaira', chiave: 'pip',
};
/** eroi col loro modo di usare un'arma che anche altri hanno */
const STESSA: Record<string, string[]> = { arco: ['lia', 'elios'], globo: ['astra', 'sirio'], tridente: ['nerea', 'thalassa'], lancia: ['mira', 'thalassa'], pugnali: ['grigio'] };

/** Le tre mosse di un eroe con l'arma che ha in mano (`look` = arma trovata, `sua` = quella di serie). */
export function mosseDi(id: string, sua: string, look?: string): Terna | null {
  if (id === 'grigio' || !look || look === sua || STESSA[look]?.includes(id)) return MOSSE[id] ?? null;
  // chi tira resta un tiratore, chi mena resta uno che mena
  if (look === 'lancia' && sua === 'arco') return MOSSE.mira;
  return MOSSE[PER_ARMA[look] ?? id] ?? MOSSE[id] ?? null;
}

// ───────────────────────── reazioni, uguali per tutti ─────────────────────────

/** parata: il colpo arriva sulle braccia chiuse, scivola indietro sui piedi piantati */
export const PARATA = mossa('parata', {
  contatto: 0, fine: 0.32, peso: 0.4, sopra: true,
  chiavi: [
    [0.03, { bx: -1.75, bz: -0.75, ax: -1.75, az: 0.75, polso: 0.2, china: -0.2, avanti: -0.22, tozzo: 0.14, ...piedi(-0.75, 0.6, 0.12), giro: 0.15, mento: 0.2 }, 'scatta'],
    [0.1, { avanti: -0.3, china: -0.1 }, 'esce'],
    [0.32, { bx: -1.4, bz: -0.6, ax: -1.4, az: 0.6, china: 0.18, avanti: 0, tozzo: 0.08, ...piedi(-0.45, 0.45, 0.08), giro: 0 }],
  ],
});
/** parata perfetta: respinge l'arma con uno scatto e resta aperto, padrone della scena */
export const PARATA_PERFETTA = mossa('parata-perfetta', {
  contatto: 0.03, fine: 0.62, peso: 0.9, sopra: true,
  chiavi: [
    [0.02, { ...T(-1.3, -1.0, 0), ax: -1.3, az: 0.7, giro: -0.5, china: 0.2, tozzo: 0.14, ...piedi(-0.5, 0.5, 0.1) }, 'scatta'],
    [0.055, { ...T(-1.9, 0.9, 0), ax: -0.7, az: -1.0, giro: 0.7, china: -0.16, avanti: 0.2, tozzo: -0.12, ...piedi(0.6, -0.85, 0.04) }, 'entra'],
    [0.24, {}],
    [0.62, { ...B(-2.2, 0.4, 3.2), ax: -0.7, az: 0.1, giro: 0.4, china: 0.05, avanti: 0, tozzo: 0, ...piedi(-0.25, 0.25) }],
  ],
});
/** chi entra col cambio: cade dal salto già in guardia, si schiaccia e si rialza con un giro d'arma */
export const ENTRATA = mossa('entrata', {
  contatto: 0.17, fine: 0.62, peso: 0.6, tonfo: 0.5, sopra: true,
  chiavi: [
    [0.001, { ...T(-2.6, 0.9, 0), ax: -2.4, az: -0.9, giro: 1.2, china: -0.15, su: 0.95, tozzo: -0.18, ...piedi(-0.9, 0.7), anche: 0.2 }, 'linea'],
    [0.17, { ...T(-1.1, -0.6, 0), ax: -0.6, az: -0.8, giro: -0.5, china: 0.42, su: 0, tozzo: 0.28, ...piedi(-0.9, 0.75, 0.22) }, 'entra'],
    [0.26, { giro: -0.7, tozzo: 0.18 }, 'esce'],
    [0.62, { bx: -0.3, bz: 0.15, polso: 0, polsoZ: 0, ax: -0.2, az: -0.1, giro: 0, china: 0.02, tozzo: 0, ...piedi(0, 0, 0.04), anche: 0.75 }, 'dolce'],
  ],
});
/** si rialza dalla capriola: accucciato, poi su */
export const RIALZO = mossa('rialzo', {
  contatto: 0, fine: 0.3,
  chiavi: [
    [0.001, { bx: -0.8, bz: 0.3, ax: -0.8, az: -0.3, china: 0.5, tozzo: 0.22, ...piedi(-0.9, 0.6, 0.1) }, 'linea'],
    [0.3, { bx: -0.3, bz: 0.1, ax: -0.2, az: 0, china: 0.05, tozzo: 0, ...piedi(0, 0) }, 'esce'],
  ],
});
