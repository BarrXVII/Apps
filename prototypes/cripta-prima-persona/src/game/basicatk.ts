// Attacco base di ogni eroe: una tabella di profili, un default per classe d'attacco.
// Due eroi della stessa classe non sparano mai lo stesso colpo: cambia la forma del
// proiettile, la scia, l'impatto, il suono e una piccola regola tutta loro (rimbalza,
// insegue, brucia, rallenta, trafigge...). combat.ts interpreta i dati, view.ts li disegna.
import type { AttackKind } from './heroes';
import type { UniqueStyle } from './uniques';

/** aspetto del proiettile (view.ts → makeProjectile) */
export type ShotLook =
  | 'spettrale'
  | 'giavellotto'
  | 'quadrello'
  | 'alba'
  | 'seme'
  | 'lama-vento'
  | 'ingranaggio'
  | 'scheggia'
  | 'anima'
  | 'raggio'
  | 'goccia'
  | 'nota'
  | 'astro'
  | 'globo'
  | 'sabbia';

/** forma della scia in mischia (skillfx.ts → basicSwing) */
export type SwingShape = 'arco' | 'scudo' | 'schianto' | 'incrocio' | 'pugno' | 'mazza' | 'falce' | 'affondo' | 'padella' | 'artigli' | 'ascia' | 'ventaglio' | 'tridente';

/** suoni dell'attacco base: quelli di combat.ts più qualche timbro nuovo in audio.ts */
export type BasicSound = 'fendente' | 'freccia' | 'magia' | 'tonfo' | 'morso' | 'gelo' | 'ossa' | 'fuoco' | 'ali' | 'campana' | 'pentola' | 'goccia' | 'pizzico' | 'vento' | 'ingranaggio' | 'scintilla';

export interface ShotSpec {
  look: ShotLook;
  /** proiettili per colpo, a ventaglio */
  n: number;
  /** apertura totale del ventaglio (radianti) */
  spread: number;
  /** danno di OGNI proiettile, in frazioni dell'attacco */
  mul: number;
  /** caselle al secondo */
  speed: number;
  r: number;
  pierce?: boolean;
  /** radianti al secondo con cui piega verso il nemico più vicino */
  homing?: number;
  /** rimbalzi verso un altro nemico vicino fuori dall'esplosione (ognuno al 40% del danno) */
  bounce?: number;
  /** ondeggia di lato (solo aspetto) */
  wave?: number;
  push?: number;
  slow?: number;
  freeze?: number;
}

export interface BasicProfile {
  /** firma dell'impatto: scintille, ghiaccio, petali, note... */
  style: UniqueStyle;
  sound: BasicSound;
  /** suono del colpo finale (se non c'è, il solito "finale") */
  finSound?: BasicSound;
  // ── mischia ──
  swing?: SwingShape;
  /** moltiplicatore del danno dei colpi normali */
  mul?: number;
  /** colpi per attacco (pugnalate doppie): il danno (già moltiplicato per `mul`) si divide fra i colpi, il secondo arriva dopo `gap` s */
  hits?: number;
  gap?: number;
  /** spazzata larga: colpisce anche gli altri nemici nel cono (semiapertura, frazione del danno) */
  cleave?: { arc: number; mul: number };
  /** portata in più dei colpi (affondi, tridenti) */
  reach?: number;
  /** piccolo scatto in avanti a ogni colpo */
  lunge?: number;
  /** spinta in più sul nemico colpito */
  push?: number;
  /** il secondo colpo della combo stordisce (botta di scudo, padellata) */
  stun2?: number;
  /** fuoco o sanguinamento: secondi e danno al secondo in frazioni dell'attacco */
  burn?: [number, number];
  bleed?: [number, number];
  slow?: [number, number];
  /** cura l'alleato più ferito di questa frazione del danno inflitto */
  heal?: number;
  /** onda che parte dal colpo in mischia e corre avanti */
  wave?: ShotSpec;
  // ── distanza ──
  shot?: ShotSpec;
  /** colpo finale (se l'eroe non ha una tecnica tutta sua come finisher) */
  fin?: ShotSpec;
}

/** Il vecchio attacco uguale per tutti: resta come base di ogni classe. */
export const CLASS_BASIC: Record<AttackKind, BasicProfile> = {
  mischia: { style: 'acciaio', sound: 'fendente', swing: 'arco' },
  freccia: {
    style: 'acciaio',
    sound: 'freccia',
    shot: { look: 'spettrale', n: 1, spread: 0, mul: 1, speed: 16, r: 0.16 },
    fin: { look: 'spettrale', n: 3, spread: 0.28, mul: 0.8, speed: 18, r: 0.18, pierce: true },
  },
  dardo: {
    style: 'luna',
    sound: 'magia',
    shot: { look: 'globo', n: 1, spread: 0, mul: 1, speed: 11, r: 0.24 },
    fin: { look: 'globo', n: 1, spread: 0, mul: 1.6, speed: 12, r: 0.38, pierce: true },
  },
};

/**
 * Un profilo per eroe. Il danno per secondo resta quello di prima entro il ±10%:
 * chi divide il colpo in più proiettili o aggiunge fuoco e sangue fa meno danno diretto.
 */
export const HERO_BASIC: Record<string, Partial<BasicProfile>> = {
  // Barrù: il martello cade dall'alto e la terra si spacca
  barru: { swing: 'schianto', style: 'roccia', sound: 'tonfo', mul: 0.95, push: 0.4 },
  // ── mischia ──
  // Bruno: martellata dall'alto, la terra si crepa e restano braci sul bersaglio
  bruno: { swing: 'schianto', style: 'fuoco', sound: 'tonfo', mul: 0.87, burn: [1.4, 0.1], push: 0.25 },
  // Thorne: fendente pulito, ma il secondo colpo è una botta di scudo che stordisce
  tobia: { swing: 'scudo', style: 'acciaio', sound: 'fendente', stun2: 0.35, push: 0.2, mul: 0.97 },
  // Vex: doppia pugnalata rapidissima che lascia fumo d'ombra
  grigio: { swing: 'incrocio', style: 'ombra', sound: 'fendente', hits: 2, gap: 0.09 },
  // Lapide: pugno di pietra che manda avanti un'onda di sassi e spinge forte
  ferro: { swing: 'pugno', style: 'roccia', sound: 'tonfo', push: 0.7, reach: 0.3 },
  // Morwen: mazza benedetta, ogni colpo cura un po' l'alleato più ferito
  ada: { swing: 'mazza', style: 'sacro', sound: 'tonfo', finSound: 'campana', heal: 0.12, mul: 0.94 },
  // Vesper: falciata larghissima che fa sanguinare
  vesper: { swing: 'falce', style: 'sangue', sound: 'fendente', mul: 0.86, cleave: { arc: Math.PI / 2.6, mul: 0.12 }, bleed: [2, 0.08] },
  // Kael: estrazione fulminea, affondo lungo e stretto con uno scatto in avanti: trapassa chi sta dietro
  kaito: { swing: 'affondo', style: 'fulmine', sound: 'scintilla', reach: 0.6, lunge: 0.35, cleave: { arc: 0.26, mul: 0.45 } },
  // Madama Cenere: padellata che rimbomba, la seconda stordisce
  fiamma: { swing: 'padella', style: 'fuoco', sound: 'pentola', stun2: 0.25, push: 0.45, mul: 0.98 },
  // Ignavar: tre artigli roventi in parallelo, il bersaglio prende fuoco
  ignazio: { swing: 'artigli', style: 'fuoco', sound: 'morso', mul: 0.84, burn: [2, 0.11] },
  // Brando: accettata pesante, schegge di legno e una bella spinta
  brando: { swing: 'ascia', style: 'natura', sound: 'tonfo', push: 0.5 },
  // Zaira: colpo di ventaglio che solleva un'onda di sabbia in avanti
  zaira: {
    swing: 'ventaglio',
    style: 'sabbia',
    sound: 'vento',
    mul: 0.78,
    wave: { look: 'sabbia', n: 1, spread: 0, mul: 0.3, speed: 9, r: 0.42, pierce: true },
  },
  // Thalassa: affondo di tridente lungo che arriva anche in seconda fila, l'acqua rallenta
  thalassa: { swing: 'tridente', style: 'acqua', sound: 'goccia', reach: 0.4, slow: [1.2, 0.2], mul: 0.97, cleave: { arc: 0.32, mul: 0.4 } },

  // ── frecce ──
  // Ysolde: freccia spettrale che trapassa tutto quello che trova
  lia: {
    style: 'spettro',
    sound: 'freccia',
    shot: { look: 'spettrale', n: 1, spread: 0, mul: 0.92, speed: 19, r: 0.16, pierce: true },
    fin: { look: 'spettrale', n: 3, spread: 0.28, mul: 0.8, speed: 20, r: 0.18, pierce: true },
  },
  // Fenra: giavellotto lanciato, più lento ma spinge; il finale è una lancia enorme che trapassa
  mira: {
    style: 'luna',
    sound: 'vento',
    shot: { look: 'giavellotto', n: 1, spread: 0, mul: 1, speed: 13, r: 0.2, push: 0.45 },
    fin: { look: 'giavellotto', n: 1, spread: 0, mul: 2.2, speed: 15, r: 0.32, pierce: true, push: 1.1, slow: 0.3 },
  },
  // Dagna: quadrello pesante e velocissimo che sbatte indietro
  dagna: { style: 'acciaio', sound: 'freccia', shot: { look: 'quadrello', n: 1, spread: 0, mul: 1, speed: 23, r: 0.17, push: 0.45 } },
  // Elios: due frecce di luce gemelle
  elios: { style: 'sacro', sound: 'freccia', shot: { look: 'alba', n: 2, spread: 0.08, mul: 0.5, speed: 21, r: 0.15 } },

  // ── dardi magici ──
  // Belladonna: seme di rovo che fluttua e insegue, rallenta; il finale ne fa sbocciare cinque
  nina: {
    style: 'natura',
    sound: 'pizzico',
    shot: { look: 'seme', n: 1, spread: 0, mul: 0.94, speed: 9, r: 0.22, homing: 3, slow: 0.15 },
    fin: { look: 'seme', n: 5, spread: 1.1, mul: 0.34, speed: 9, r: 0.2, homing: 6, slow: 0.2 },
  },
  // Selene: lama di vento a mezzaluna, veloce e passante
  selene: {
    style: 'vento',
    sound: 'vento',
    shot: { look: 'lama-vento', n: 1, spread: 0, mul: 0.94, speed: 15, r: 0.26, pierce: true, push: 0.25 },
    fin: { look: 'lama-vento', n: 1, spread: 0, mul: 1.6, speed: 15, r: 0.44, pierce: true, push: 1 },
  },
  // Malachia: ingranaggio rovente che rimbalza su un nemico più in là; il finale è un ingranaggio enorme che esplode
  pip: {
    style: 'acciaio',
    sound: 'ingranaggio',
    shot: { look: 'ingranaggio', n: 1, spread: 0, mul: 0.97, speed: 12, r: 0.22, bounce: 1 },
    fin: { look: 'ingranaggio', n: 1, spread: 0, mul: 1.5, speed: 12, r: 0.34 },
  },
  // Hrimgar: scheggia di ghiaccio pesante; il finale è una lancia di gelo che congela
  orso: {
    style: 'gelo',
    sound: 'gelo',
    shot: { look: 'scheggia', n: 1, spread: 0, mul: 1, speed: 10, r: 0.24 },
    fin: { look: 'scheggia', n: 1, spread: 0, mul: 1.5, speed: 11, r: 0.4, pierce: true, freeze: 0.35 },
  },
  // Re Morvane: tre anime che inseguono i nemici
  corvo: {
    style: 'ossa',
    sound: 'ossa',
    shot: { look: 'anima', n: 3, spread: 0.8, mul: 0.34, speed: 8.5, r: 0.18, homing: 7 },
    fin: { look: 'anima', n: 5, spread: 1.4, mul: 0.33, speed: 9, r: 0.2, homing: 8 },
  },
  // Nyxara: raggio di polvere di stelle, rapidissimo
  astra: {
    style: 'luna',
    sound: 'magia',
    shot: { look: 'raggio', n: 1, spread: 0, mul: 1, speed: 26, r: 0.2 },
    fin: { look: 'astro', n: 1, spread: 0, mul: 1.6, speed: 12, r: 0.38, pierce: true },
  },
  // Nerea: bolla d'acqua che rallenta
  nerea: { style: 'acqua', sound: 'goccia', shot: { look: 'goccia', n: 1, spread: 0, mul: 0.95, speed: 10, r: 0.24, slow: 0.15 } },
  // Cassio: due note che ondeggiano
  cassio: { style: 'suono', sound: 'pizzico', shot: { look: 'nota', n: 2, spread: 0.16, mul: 0.5, speed: 10, r: 0.2, wave: 0.28 } },
  // Sirio: stellina che piega verso i nemici
  sirio: { style: 'stelle', sound: 'magia', shot: { look: 'astro', n: 1, spread: 0, mul: 0.97, speed: 11, r: 0.24, homing: 3 } },
};

/** Il profilo completo di un eroe: quello della sua classe con sopra i suoi ritocchi. */
export function basicProfile(id: string, attack: AttackKind): BasicProfile {
  return { ...CLASS_BASIC[attack], ...(HERO_BASIC[id] ?? {}) };
}
