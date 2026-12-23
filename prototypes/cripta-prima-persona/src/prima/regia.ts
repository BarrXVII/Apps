// Le regole delle scene, senza grafica: ogni scena è un elenco di inquadrature scritte come dati.
// Qui si decide quale inquadratura tocca a un certo istante, dove sta la camera e dove guarda;
// scena.ts le mostra. Così ordine, durate, salto e rientro negli occhi si possono provare nei test.

/** prima = dagli occhi · terza = dietro la spalla o di fianco · cinema = camera libera */
export type Vista = 'prima' | 'terza' | 'cinema';
export type P3 = [number, number, number];
export type Curva = 'dritta' | 'entra' | 'esce' | 'morbida';
/**
 * Un punto rispetto a un soggetto: [a destra, in alto, avanti]. "Avanti" è la direzione dallo
 * eroe al rivale (o dove guardava l'eroe): se tutte le camere di un faccia a faccia hanno la destra
 * dello stesso segno, restano dallo stesso lato.
 */
export interface Punto { di: 'eroe' | 'rivale' | 'meta'; p: P3 }
export interface Giro { di: Punto['di']; da: number; a: number; r: [number, number]; y: [number, number] }
export interface Inquadratura {
  id: string;
  vista: Vista;
  dur: number;
  /** stacco = cambio netto · continuo = la camera ci arriva dal punto in cui era */
  modo?: 'stacco' | 'continuo';
  /** da dove a dove si muove la camera (terza e cinema) */
  cam?: [Punto, Punto];
  /** oppure un giro attorno al soggetto: gradi, raggio e altezza */
  giro?: Giro;
  /** cosa guarda, dall'inizio alla fine */
  mira?: [Punto, Punto];
  /** in prima persona: di quanto gira lo sguardo (radianti) rispetto a dove guardava, e il beccheggio */
  sguardo?: { yaw: [number, number]; pitch: [number, number]; giu?: [number, number]; rollio?: [number, number] };
  fov?: [number, number];
  curva?: Curva;
  /** cosa fa l'eroe visto da fuori, o le mani viste dagli occhi */
  posa?: string;
  /** cosa fa il rivale */
  rivale?: string;
  titolo?: { sopra?: string; testo: string; sotto?: string; colore?: string };
  voce?: string;
  /** descrizione accanto al soggetto, senza finestre */
  scheda?: { sopra: string; nome: string; misura?: string; testo: string; sotto?: string; colore: string };
  /** suoni ed effetti: secondi dall'inizio dell'inquadratura e nome */
  colpi?: [number, string][];
  /** il mondo continua a girare (di norma è fermo) */
  vivo?: boolean;
  /** quanto scorre veloce il tempo per i personaggi */
  tempo?: number;
}
export interface Scena {
  id: string;
  /** parte da sola una volta sola */
  una?: boolean;
  bande?: boolean;
  inq: Inquadratura[];
  /** alla fine lo sguardo va sul rivale, sulla meta, o torna dov'era */
  fine: 'rivale' | 'meta' | 'dovera';
}

const c01 = (k: number) => Math.max(0, Math.min(1, k));
export function curva(k: number, c: Curva = 'morbida') {
  k = c01(k);
  return c === 'dritta' ? k : c === 'entra' ? k * k : c === 'esce' ? 1 - (1 - k) ** 3 : k * k * (3 - 2 * k);
}
export const durata = (s: Scena) => s.inq.reduce((a, q) => a + q.dur, 0);
/** L'inquadratura a un certo istante: indice, secondi al suo interno, avanzamento 0..1. */
export function quando(s: Scena, t: number): { i: number; t: number; k: number } | null {
  if (t < 0) t = 0;
  for (let i = 0; i < s.inq.length; i++) {
    const d = s.inq[i].dur;
    if (t < d) return { i, t, k: t / d };
    t -= d;
  }
  return null;
}

/** Le misure del posto: chi c'è, dov'è, e da che parte si guarda. */
export interface Campo {
  eroe: P3;
  rivale?: P3;
  meta?: P3;
  /** 0 = sud, π = nord: la direzione "avanti" della scena */
  asse: number;
  /** quanto è grande il rivale (1 = un eroe): le camere si allontanano con lui */
  mole?: number;
}
export function punto(q: Punto, c: Campo): P3 {
  const o = q.di === 'rivale' ? c.rivale ?? c.eroe : q.di === 'meta' ? c.meta ?? c.eroe : c.eroe;
  const m = q.di === 'rivale' ? c.mole ?? 1 : 1, s = Math.sin(c.asse), k = Math.cos(c.asse), [x, y, z] = q.p;
  // destra di chi guarda verso `asse`: (-cos, sin)
  return [o[0] + (-k * x + s * z) * m, o[1] + y * m, o[2] + (s * x + k * z) * m];
}
const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export interface Posto { pos: P3; mira: P3; fov: number }
export const FOV_OCCHI = 68;

/** Dove sta la camera di un'inquadratura da fuori. */
export function posto(q: Inquadratura, k: number, c: Campo, ferma = false): Posto {
  const e = ferma ? 0.5 : curva(k, q.curva);
  const mira = q.mira ? mix(punto(q.mira[0], c), punto(q.mira[1], c), e) : punto({ di: 'eroe', p: [0, 1.1, 0] }, c);
  let pos: P3;
  if (q.giro) {
    const g = q.giro, a = ((g.da + (g.a - g.da) * e) * Math.PI) / 180, r = g.r[0] + (g.r[1] - g.r[0]) * e;
    pos = punto({ di: g.di, p: [Math.sin(a) * r, g.y[0] + (g.y[1] - g.y[0]) * e, Math.cos(a) * r] }, c);
  } else if (q.cam) pos = mix(punto(q.cam[0], c), punto(q.cam[1], c), e);
  else pos = punto({ di: 'eroe', p: [1, 1.6, -2.4] }, c);
  const f = q.fov ?? [50, 50];
  return { pos, mira, fov: f[0] + (f[1] - f[0]) * e };
}

/** Se c'è un muro o un albero in mezzo la camera si avvicina a quello che guarda, finché vede. */
export function libera(p: Posto, muro: (x: number, z: number, y: number) => boolean, minima = 0.9): P3 {
  const [mx, my, mz] = p.mira, dx = p.pos[0] - mx, dy = p.pos[1] - my, dz = p.pos[2] - mz, l = Math.hypot(dx, dy, dz) || 1;
  let ok = Math.min(1, minima / l);
  for (let d = minima; d <= l + 0.35; d += 0.2) {
    const k = d / l;
    if (muro(mx + dx * k, mz + dz * k, my + dy * k)) break;
    ok = Math.min(1, Math.max(ok, (d - 0.35) / l));
    if (d + 0.2 > l + 0.35) ok = 1;
  }
  return [mx + dx * ok, Math.max(0.18, my + dy * ok), mz + dz * ok];
}

export const angolo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Lo scorrere di una scena. `passo` dice cosa è successo in quel fotogramma; saltare manda avanti
 * fino in fondo e segnala la fine come se la si fosse guardata tutta.
 */
export class Proiezione {
  t = 0;
  finita = false;
  saltata = false;
  constructor(readonly scena: Scena) {}
  get ora() {
    return this.finita ? null : quando(this.scena, this.t);
  }
  passo(dt: number): { nuova: Inquadratura | null; colpi: string[]; finita: boolean } {
    const colpi: string[] = [];
    if (this.finita) return { nuova: null, colpi, finita: false };
    const prima = this.t === 0 ? -1 : quando(this.scena, this.t)!.i, t0 = this.t;
    this.t += Math.max(1e-6, dt);
    let base = 0;
    for (const q of this.scena.inq) {
      for (const [s, n] of q.colpi ?? []) {
        const a = base + s;
        if (a < this.t && (a >= t0 || (t0 === 0 && a === 0))) colpi.push(n);
      }
      base += q.dur;
    }
    const o = quando(this.scena, this.t);
    if (!o) {
      this.finita = true;
      return { nuova: null, colpi, finita: true };
    }
    return { nuova: o.i !== prima ? this.scena.inq[o.i] : null, colpi, finita: false };
  }
  salta() {
    if (this.finita) return false;
    this.t = durata(this.scena);
    return (this.finita = this.saltata = true);
  }
}

/** Le scene già viste, salvate nella partita: una scena `una` non riparte. */
export function daVedere(viste: readonly string[] | undefined, s: Scena, chiave = s.id) {
  return !s.una || !viste?.includes(chiave);
}
export function segnaVista(p: { scene?: string[] }, chiave: string) {
  p.scene ??= [];
  if (p.scene.includes(chiave)) return false;
  p.scene.push(chiave);
  return true;
}

/** Da che parte deve guardare l'eroe quando la scena finisce. */
export function sguardoFinale(s: Scena, c: Campo, yaw0: number): number {
  const m = s.fine === 'rivale' ? c.rivale : s.fine === 'meta' ? c.meta : null;
  if (!m || Math.hypot(m[0] - c.eroe[0], m[2] - c.eroe[2]) < 0.3) return yaw0;
  return Math.atan2(m[0] - c.eroe[0], m[2] - c.eroe[2]);
}
