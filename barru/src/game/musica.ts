// L'umore della musica: da quello che succede nel gioco (dove sei, chi ti insegue, quanta vita hai,
// che ora e che stagione è) decide quale brano suona e quanto si sente ogni strato. Solo numeri,
// niente audio: le note le fa audio.ts, che applica i cambi a tempo di battuta.
import type { SeasonId } from './calendar';
import { isTemperate } from './calendar';
import type { RegionId } from './overworld';

/** Gli strati di ogni brano, tutti sulla stessa griglia di battute. */
export const STRATI = ['base', 'melodia', 'natura', 'ritmo', 'tensione', 'lotta', 'furia', 'notte', 'stagione'] as const;
export type Strato = (typeof STRATI)[number];
export type Mix = Record<Strato, number>;

export type Brano = 'menu' | 'cripta' | 'boss' | 'casa' | 'festa' | RegionId;

export interface MusicaIn {
  /** dove: mondo aperto, casa o locanda propria, grotta/edificio/torre */
  luogo: 'mondo' | 'casa' | 'grotta';
  region: RegionId;
  /** un boss sveglio vicino, e quanta vita gli resta (0-1) */
  boss: boolean;
  bossVita: number;
  /** mostri svegli qui attorno (un campione d'élite ne vale più d'uno) */
  nemici: number;
  /** mostri che ancora non ti hanno visto, ma sono vicini */
  ombre: number;
  /** vita dell'eroe 0-1 */
  vita: number;
  /** 0 = giorno, 1 = notte fonda */
  notte: number;
  stagione: SeasonId;
  /** si sente la festa in piazza */
  festa: boolean;
}

export interface Umore {
  brano: Brano;
  mix: Mix;
  /** 0 calma, 1 pericolo, 2 combattimento, 3 combattimento duro */
  livello: 0 | 1 | 2 | 3;
  stagione: SeasonId;
  /** vita bassa: la musica si fa ovattata (0-1) */
  ovatta: number;
}

/** secondi di calma prima che la battaglia cominci a spegnersi, e quanto ci mette */
export const TREGUA = 2.5;
const SALITA = 0.45;
const DISCESA = 3.2;
/** un brano nuovo deve restare quello giusto per un po': sui confini non si salta avanti e indietro */
export const ATTESA = 1.2;

const lim = (x: number) => Math.max(0, Math.min(1, x));

export class UmoreMusica {
  forza = 0;
  paura = 0;
  private calma = 99;
  livello: 0 | 1 | 2 | 3 = 0;
  private brano: Brano | null = null;
  private vuole: Brano | null = null;
  private da = 0;

  /** Riparte da zero (partita nuova, ritorno dal menu). */
  azzera() {
    this.forza = this.paura = 0;
    this.livello = 0;
    this.calma = 99;
    this.brano = this.vuole = null;
  }

  passo(dt: number, i: MusicaIn): Umore {
    // quanto è dura: più nemici, boss, poca vita
    const grezza = i.boss ? 0.72 + (i.bossVita < 0.35 ? 0.28 : 0) : i.nemici > 0 ? lim(0.2 + i.nemici * 0.13 + (i.vita < 0.35 ? 0.25 : 0)) : 0;
    this.calma = grezza > 0 ? 0 : this.calma + dt;
    if (grezza >= this.forza) this.forza += (grezza - this.forza) * (1 - Math.exp(-dt / SALITA));
    else if (this.calma > TREGUA || grezza > 0) this.forza += (grezza - this.forza) * (1 - Math.exp(-dt / DISCESA));
    const p = Math.max(i.nemici > 0 || i.boss ? 1 : 0, lim(i.ombre * 0.4));
    this.paura += (p - this.paura) * (1 - Math.exp(-dt / (p > this.paura ? 0.8 : 3)));
    // soglie diverse a salire e a scendere: il livello non balla sul confine
    const f = this.forza;
    const L = this.livello;
    if (f > 0.62) this.livello = 3;
    else if (f > 0.16 && L < 2) this.livello = 2;
    else if (L === 3 && f < 0.45) this.livello = 2;
    else if (L === 2 && f < 0.07) this.livello = this.paura > 0.3 ? 1 : 0;
    else if (L === 0 && this.paura > 0.35) this.livello = 1;
    else if (L === 1 && this.paura < 0.15) this.livello = 0;

    const giusto: Brano = i.boss ? 'boss' : i.luogo === 'casa' ? 'casa' : i.luogo === 'grotta' ? 'cripta' : i.festa ? 'festa' : i.region;
    if (giusto !== this.vuole) {
      this.vuole = giusto;
      this.da = 0;
    } else this.da += dt;
    // il boss e le porte non aspettano; i confini fra regioni sì
    const subito = this.brano === null || giusto === 'boss' || i.luogo !== 'mondo' || this.brano === 'casa' || this.brano === 'cripta';
    if (giusto !== this.brano && (subito || this.da >= ATTESA)) this.brano = giusto;

    const lotta = this.livello >= 2 ? 0.55 + 0.45 * f : 0;
    const festa = this.brano === 'festa';
    const fuori = i.luogo === 'mondo' && this.brano !== 'boss' && !festa;
    const n = fuori ? lim(i.notte) : 0;
    const mix: Mix = {
      base: 1,
      // col buio il flauto tace e resta poco liuto; in battaglia la melodia si fa da parte
      melodia: this.brano === 'boss' ? 0.4 : (1 - 0.5 * n) * (1 - 0.7 * lotta),
      natura: fuori || i.luogo === 'grotta' ? 1 - 0.8 * lotta : 0,
      ritmo: this.livello >= 2 && !festa ? 0 : (1 - 0.75 * n) * (this.livello === 1 ? 0.6 : 1),
      tensione: this.brano === 'boss' || festa ? 0 : this.livello === 1 ? 0.35 + 0.65 * this.paura : this.livello >= 2 ? 0.5 : 0,
      lotta: this.brano === 'boss' ? 1 : lotta,
      furia: this.livello === 3 && (this.brano !== 'boss' || i.bossVita < 0.35) ? 1 : 0,
      notte: n * (1 - lotta),
      stagione: (fuori && isTemperate(i.region) ? 1 : i.luogo === 'casa' ? 0.4 : 0) * (1 - 0.85 * lotta) * (this.livello === 1 ? 0.5 : 1),
    };
    return { brano: this.brano!, mix, livello: this.livello, stagione: i.stagione, ovatta: i.vita < 0.28 && this.livello >= 2 ? lim((0.28 - i.vita) / 0.2) : 0 };
  }
}
