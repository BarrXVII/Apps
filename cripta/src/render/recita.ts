/**
 * RECITAZIONE: pose a chiavi per il corpo, sopra models.ts (che continua a fare respiro, passo e mantelli).
 * Tempi e pose dei colpi seguono pixelfx: Copyright (c) 2026 Patch / Hugo Duprez, MIT.
 *
 * Una MOSSA è una fila di chiavi [secondi, posa, come ci si arriva]. Ogni posa dice solo quello che cambia
 * rispetto alla precedente. La prima chiave parte SEMPRE da dove il corpo si trova: così la fine di un colpo
 * è già il caricamento del successivo, e una mossa si può interrompere con un'altra senza scatti.
 *
 * COME SI SCRIVE:
 *
 *   const MARTELLATA = mossa('martellata', {
 *     contatto: 0.09,                       // quando la lama tocca: qui cadono fermo-immagine, scintille, scossa
 *     fine: 0.7,                            // il corpo è tornato in guardia
 *     attesa: 0.8,                          // quanto resta in guardia prima di rilassarsi (di fila: aspetta il colpo dopo)
 *     chiavi: [
 *       [0.04, { bx: -2.9, giro: 0.5, china: -0.25, tozzo: -0.08 }, 'esce'],   // carica, dalla parte opposta
 *       [0.09, { bx: -0.5, giro: -0.4, china: 0.45, avanti: 0.25, gd: -0.7, gs: 0.5, tozzo: 0.14 }, 'entra'], // scatto → contatto
 *       [0.17, {}],                                                             // fermo sul contatto
 *       [0.28, { bx: -0.3, china: 0.5 }, 'esce'],                               // superamento
 *       [0.70, GUARDIA, 'dolce'],                                               // recupero
 *     ],
 *     tagli: [{ tipo: 'verticale', da: 0.05, r: 1 }],                           // fendente.ts, col raggio dato da chi chiama
 *   });
 *
 * COME SI RECITA (abilità, boss, scene): una volta sola quando parte;
 *
 *   recita(rig, MARTELLATA);                // animateRig la porta avanti da solo, col tempo del gioco
 *   recita(rig, MARTELLATA, { vel: 0.5 });  // a metà velocità
 *   smetti(rig);                            // torna morbido alla posa di sempre
 *   sobbalzo(rig, dx, dz, forza);           // chi prende il colpo: si piega, arretra e torna a molla (dx,dz nel mondo)
 *
 * In View: `this.mossaDi(id, MARTELLATA, colore, raggio)` recita, fa partire i tagli e mette in coda il contatto.
 *
 * ASSI (rig che guarda +z, arma dal lato +x): `giro` > 0 porta indietro la spalla dell'arma (caricamento del diritto),
 * < 0 la porta avanti. Braccio: `bx` -1.57 = teso davanti, -3 = sopra la testa, +0.8 = dietro; `bz` > 0 in fuori,
 * < 0 attraverso il petto. `polso` 0 = lama a squadra col braccio (come si impugna), 1.3 = lama in fila col braccio.
 * Gambe: `gd` (lato dell'arma) e `gs`: < 0 piede avanti. `tozzo` > 0 schiaccia, < 0 allunga, a volume costante.
 */
import type * as THREE from 'three';
import { easeInOutSine, easeOutCubic, backOut } from './motion';
import type { Taglio } from './fendente';

const NOMI = ['giro', 'china', 'fianco', 'avanti', 'lato', 'su', 'tozzo', 'anche', 'bx', 'by', 'bz', 'polso', 'polsoZ', 'ax', 'ay', 'az', 'polsoA', 'gd', 'gs', 'apre', 'testa', 'mento'] as const;
export type Canale = (typeof NOMI)[number];
/** posa: solo i canali che cambiano */
export type Posa = Partial<Record<Canale, number>>;
/** come si arriva a una chiave: esce = parte veloce e si posa, entra = accelera, scatta = subito, molla = va oltre e torna */
export type Come = 'dolce' | 'esce' | 'entra' | 'linea' | 'scatta' | 'molla';

const K = Object.fromEntries(NOMI.map((n, i) => [n, i])) as Record<Canale, number>;
const NC = NOMI.length;
/** posa di riposo: braccia lungo i fianchi, piedi pari. `anche` 0.75: girando il busto i piedi restano quasi fermi */
const RIPOSO = new Float32Array(NC);
RIPOSO[K.anche] = 0.75;

/** un taglio della mossa: come Taglio, ma `da` è il momento in cui parte e `r` un moltiplicatore del raggio */
export type TaglioMossa = Partial<Omit<Taglio, 'x' | 'z' | 'dir' | 'colore' | 'r'>> & { da: number; r?: number; avanti?: number };

export interface Mossa {
  nome: string;
  contatto: number;
  fine: number;
  attesa: number;
  tagli: TaglioMossa[];
  /** peso del colpo per impatto, scossa e polvere (0-1) */
  peso: number;
  /** polvere ai piedi al contatto (piede che batte, salto che atterra) */
  tonfo: number;
  /** comanda anche sopra guardia, carica e scatti */
  sopra: boolean;
  lama: number;
  t: Float32Array;
  come: Come[];
  v: Float32Array[];
}

export interface MossaDef {
  contatto: number;
  fine: number;
  attesa?: number;
  peso?: number;
  tonfo?: number;
  sopra?: boolean;
  /** ritardo della lama sul braccio in secondi (0.018); 0 negli affondi */
  lama?: number;
  tagli?: TaglioMossa[];
  chiavi: [number, Posa, Come?][];
}

const RITARDO_LAMA = 0.018;

export function mossa(nome: string, d: MossaDef): Mossa {
  let prima = RIPOSO;
  const v = d.chiavi.map(([, p]) => {
    const q = Float32Array.from(prima);
    for (const n in p) q[K[n as Canale]] = p[n as Canale]!;
    return (prima = q);
  });
  return { nome, contatto: d.contatto, fine: d.fine, attesa: d.attesa ?? 0, tagli: d.tagli ?? [], peso: d.peso ?? 0.4, tonfo: d.tonfo ?? 0, sopra: !!d.sopra, lama: d.lama ?? RITARDO_LAMA, t: Float32Array.from(d.chiavi.map((c) => c[0])), come: d.chiavi.map((c) => c[2] ?? 'dolce'), v };
}

/** Chi recita: sta in rig.att. */
export interface Attore {
  m: Mossa | null;
  t: number;
  vel: number;
  /** quanto la mossa comanda sul resto (0-1) */
  peso: number;
  smette: boolean;
  val: Float32Array;
  da: Float32Array;
  /** giri interi già fatti (piroette): tolti alla fine, così il corpo non si riavvolge */
  giri: number;
  // reazione a molla di chi viene colpito: inclinazione avanti/indietro e di lato, e schiacciamento
  px: number; pvx: number; pz: number; pvz: number; sq: number; sqv: number;
}

interface ConAttore {
  att?: Attore;
  root: THREE.Object3D;
}

function attoreDi(rig: ConAttore): Attore {
  return (rig.att ??= { m: null, t: 0, vel: 1, peso: 0, smette: false, val: Float32Array.from(RIPOSO), da: Float32Array.from(RIPOSO), giri: 0, px: 0, pvx: 0, pz: 0, pvz: 0, sq: 0, sqv: 0 });
}

const GIRO = Math.PI * 2;

export function recita(rig: ConAttore, m: Mossa, o: { da?: number; vel?: number } = {}) {
  const a = attoreDi(rig);
  if (a.peso <= 0.01) a.val.set(RIPOSO);
  a.val[K.giro] -= Math.round(a.val[K.giro] / GIRO) * GIRO;
  a.da.set(a.val);
  a.m = m;
  a.t = o.da ?? 0;
  a.vel = o.vel ?? 1;
  a.smette = false;
}

/** Lascia la posa: torna morbido a quella di sempre. */
export function smetti(rig: ConAttore) {
  if (rig.att?.m) rig.att.smette = true;
}

/** la mossa in corso (null se il corpo è libero) */
export const mossaInCorso = (rig: ConAttore) => (rig.att?.m && !rig.att.smette ? rig.att.m : null);

function curva(k: number, c: Come) {
  switch (c) {
    case 'esce': return easeOutCubic(k);
    case 'entra': return k * k;
    case 'linea': return k;
    case 'scatta': return 1 - (1 - k) ** 6;
    case 'molla': return backOut(k, 1.9);
    default: return easeInOutSine(k);
  }
}

/** Valore di un canale a un istante: la lama legge un attimo prima, così resta indietro e poi recupera. */
function leggi(a: Attore, m: Mossa, c: number, t: number) {
  let i = 0;
  while (i < m.t.length && m.t[i] <= t) i++;
  if (i >= m.t.length) return m.v[i - 1][c];
  const t0 = i ? m.t[i - 1] : 0, v0 = i ? m.v[i - 1][c] : a.da[c];
  return v0 + (m.v[i][c] - v0) * curva(Math.max(0, (t - t0) / (m.t[i] - t0)), m.come[i]);
}



/** Avanza la recita. `libero` = il corpo serve ad altro (capriola, carica, scatto): si lascia in fretta. */
export function passoAttore(rig: ConAttore, dt: number, libero: boolean) {
  const a = rig.att;
  if (!a) return 0;
  if (a.m) {
    const m = a.m;
    if (m.sopra) libero = false;
    a.t += dt * a.vel;
    const finita = a.t > m.fine + m.attesa;
    if (libero || a.smette || finita) a.peso = Math.max(0, a.peso - dt * (libero ? 18 : a.smette ? 6 : 3));
    else a.peso = Math.min(1, a.peso + dt * 32);
    for (let c = 0; c < NC; c++) a.val[c] = leggi(a, m, c, c === K.polso || c === K.polsoZ || c === K.polsoA ? Math.max(0, a.t - m.lama) : a.t);
    if (a.t >= m.fine) a.val[K.giro] -= Math.round(a.val[K.giro] / GIRO) * GIRO;
    if (a.peso <= 0) a.m = null;
  }
  // molla del colpo subito
  if (a.px || a.pz || a.sq || a.pvx || a.pvz || a.sqv) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      a.pvx += (-150 * a.px - 9 * a.pvx) * h;
      a.px += a.pvx * h;
      a.pvz += (-150 * a.pz - 9 * a.pvz) * h;
      a.pz += a.pvz * h;
      a.sqv += (-260 * a.sq - 13 * a.sqv) * h;
      a.sq += a.sqv * h;
    }
    if (Math.abs(a.px) + Math.abs(a.pz) + Math.abs(a.sq) < 0.002 && Math.abs(a.pvx) + Math.abs(a.pvz) + Math.abs(a.sqv) < 0.03) a.px = a.pz = a.sq = a.pvx = a.pvz = a.sqv = 0;
  }
  return easeInOutSine(a.peso);
}

/** canale della posa corrente, per animateRig */
export const canale = (a: Attore, n: Canale) => a.val[K[n]];

/** Chi prende il colpo si piega nel verso del colpo, si schiaccia e torna a molla. dx,dz nel mondo. */
export function sobbalzo(rig: ConAttore, dx: number, dz: number, forza: number) {
  const a = attoreDi(rig), l = Math.hypot(dx, dz) || 1, y = rig.root.rotation.y, s = Math.sin(y), c = Math.cos(y);
  // dal mondo agli assi del modello
  const av = (dx * s + dz * c) / l, la = (dx * c - dz * s) / l;
  const v = 3.2 + 3.4 * forza;
  a.pvx = av * v;
  a.pvz = -la * v;
  a.sqv = 1.6 + 1.6 * forza;
}
