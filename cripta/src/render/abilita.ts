/**
 * REGIA DELLE ABILITA': per ogni abilita', tecnica o suprema il gesto del corpo e gli effetti a pixel (pixelfx.ts).
 * Pose ed effetti prendono esempio da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 *
 * COME FUNZIONA. View chiama prepara() quando comincia la carica, rilascia() quando parte il colpo, e chiede a
 * prende(evento) se un evento del gioco (boom, fulmine, unico...) e' gia' raccontato qui: in quel caso non disegna
 * l'effetto vecchio. Danni, raggi e tempi restano quelli del gioco: qui si guarda soltanto. Gli eventi sono gli stessi
 * per il compagno online, quindi la regia vale anche per lui.
 *
 * Una voce per abilita' (tipi e attrezzi in abilita-base.ts, gesti in abilita-gesti.ts, voci in abilita-voci*.ts):
 *   gesto   la mossa del corpo. Comincia con la carica; `contatto` e' il rilascio (si adatta alla durata vera)
 *   carica  effetti che arrivano al culmine nel momento del colpo; si spengono se la carica si interrompe
 *   via     il colpo parte            unico   portata e bersaglio delle tecniche     catena   i punti toccati
 * Zone (piogge, esplosioni che arrivano) e proiettili hanno il loro registro: valgono per tipo, colore e raggio,
 * cioe' per quello che viaggia in rete.
 */
import type { GameEvent, Projectile, Zone } from '../game/combat';
import type { PixFx, Voce } from './pixelfx';
import type { Mossa } from './recita';
import { TIRI, VOCI, ZONE, chiaveZona, type AbilitaHost, type Atto, type Voci, type Zona } from './abilita-base';
import './abilita-voci';
import './abilita-voci-eroi';
import './abilita-voci-eroi2';
import './abilita-voci-tecniche';
export type { AbilitaHost } from './abilita-base';

/** la voce di una zona: esatta, oppure quella dello stesso tipo e colore col raggio piu' vicino */
function vociZona(kind: string, color: string, r: number) {
  const e = ZONE.get(chiaveZona(kind, color, r));
  if (e) return e;
  let best: ((z: Zona) => void) | undefined, bd = 0.35 * r;
  for (const [k, f] of ZONE) {
    const [a, b, c] = k.split('|');
    if (a !== kind || b !== color || Math.abs(+c - r) > bd) continue;
    bd = Math.abs(+c - r);
    best = f;
  }
  return best;
}
/** gli scoppi che il gioco manda insieme al colpo: qui li racconta la voce */
const BOOM = new Set(['#6c63ff', '#cfc6aa', '#c1121f', '#ff6a00', '#ff3355', '#ff7b00', '#7dff9a', '#ffe28a', '#bde0fe', '#cfe3ff', '#ff8a3d', '#9fe7ff', '#9fc7ff', '#fff1a8', '#ffd166']);

export class Abilita {
  private cariche = new Map<number, { voci: Voce[]; manca: number }>();
  private zone = new Map<number, { viva: boolean; manca: number; voci: Voce[] }>();
  private ora: { a: Atto; v: Voci } | null = null;

  constructor(private px: PixFx, private host: AbilitaHost) {}

  ha(skill: string) {
    return skill in VOCI;
  }

  private atto(id: number, skill: string, x: number, z: number, dir: number, t: number, color: string, voci: Voce[]): Atto {
    const px = this.px;
    return { id, skill, x, z, dir, fx: Math.sin(dir), fz: Math.cos(dir), t, color, px, host: this.host, voce(nome, o) {
      const v = px.suona(nome, o);
      if (v) voci.push(v);
      return v;
    } };
  }

  /** Comincia la carica: true se la racconta la regia (niente bolle e cerchi di prima). */
  prepara(id: number, skill: string, x: number, z: number, dir: number, t: number, color: string, recita: (m: Mossa, vel: number) => void): boolean {
    const v = VOCI[skill];
    if (!v?.gesto) return false;
    this.interrompi(id);
    const voci: Voce[] = [];
    this.cariche.set(id, { voci, manca: 0 });
    recita(v.gesto, v.gesto.contatto / Math.max(0.05, t));
    v.carica?.(this.atto(id, skill, x, z, dir, t, color, voci));
    return true;
  }

  /** Il colpo parte: gli eventi che seguono nello stesso lotto sono suoi. */
  rilascia(id: number, skill: string, x: number, z: number, dir: number, color: string): boolean {
    this.cariche.delete(id);
    const v = VOCI[skill];
    this.ora = null;
    if (!v?.gesto) return false;
    const a = this.atto(id, skill, x, z, dir, 0, color, []);
    this.ora = { a, v };
    v.via?.(a);
    return true;
  }

  /** L'evento e' gia' raccontato dalla regia? */
  prende(e: GameEvent): boolean {
    const o = this.ora;
    switch (e.k) {
      case 'suono':
        if (e.s === 'abilita' || e.s === 'suprema') this.ora = null;
        return false;
      case 'unico': {
        if (o) return o.v.unico?.(o.a, e), true;
        // il terzo colpo della combo dei nuovi eroi
        const v = VOCI[e.id];
        if (!v || v.gesto) return false;
        const a = this.atto(-1, e.id, e.x, e.z, Math.atan2(e.fx, e.fz), 0, e.color, []);
        v.via?.(a);
        v.unico?.(a, e);
        return true;
      }
      case 'fulmine': {
        const v = o?.v.catena ? o.v : e.color === '#ffe9a0' ? VOCI.accordo : null;
        if (!v?.catena || e.pts.length < 2) return !!o;
        const p = e.pts[0], q = e.pts[1];
        v.catena(o?.a ?? this.atto(-1, 'accordo', p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]), 0, e.color, []), e.pts);
        return true;
      }
      case 'incudine':
      case 'unico-colpo':
        return true;
      case 'atterraggio':
        return true;
      case 'detonazione':
        return e.team === 'eroi' && (!!vociZona(e.kind, e.color, e.r) || (!!o && (e.kind === 'lame' || e.kind === 'palude' || e.kind === 'anime')));
      case 'boom':
        if (o && (e.color === o.a.color || BOOM.has(e.color))) return true;
        // arrivo di un'evocazione, atterraggio di un balzo: li raccontano summon() e la voce del balzo
        if ((e.r === 0.8 && (e.color === '#9fe7ff' || e.color === '#b98cff')) || (e.r === 2.2 && e.color === '#ffb35c')) return true;
        for (const k of ['esplosione', 'onda', 'stella', 'supernova']) if (ZONE.has(chiaveZona(k, e.color, e.r))) return true;
        return false;
    }
    return false;
  }
  fineLotto() {
    this.ora = null;
  }

  /** Una zona appena comparsa: true se la racconta la regia (niente dischi a terra). */
  zona(z: Zone): boolean {
    if (z.team !== 'eroi') return false;
    const f = vociZona(z.kind, z.color, z.r);
    if (!f) return false;
    const px = this.px, host = this.host, stato = { viva: true, manca: 0, voci: [] as Voce[] };
    this.zone.set(z.id, stato);
    const delay = Math.max(0, z.delay);
    f({
      x: z.x, z: z.z, r: z.r, delay, t: z.once ? 0.05 : z.t, px, host,
      voce(nome, o) {
        const v = px.suona(nome, o);
        if (v) stato.voci.push(v);
        return v;
      },
      ritmo(passo, fn) {
        let t = -delay, i = 0;
        host.ogni((dt) => {
          if (!stato.viva) return false;
          t += dt;
          while (t >= i * passo) fn(i++);
          return true;
        });
      },
    });
    return true;
  }
  /** La zona e' finita: quello che gira ancora si sgretola (i colpi gia' partiti finiscono da soli). */
  zonaFine(id: number) {
    const s = this.zone.get(id);
    if (!s) return;
    this.zone.delete(id);
    s.viva = false;
    for (const v of s.voci) if (v.fx?.ciclo) v.stop();
  }

  /** L'aspetto di un proiettile d'abilita' (`segue` e' l'oggetto che lo porta); null = lo disegna View. */
  tiro(p: Projectile, segue: { x: number; z: number; y?: number }): { voce: Voce | null; fine: () => void } | null {
    if (p.team !== 'eroi' || p.look) return null;
    const t = TIRI.get(`${p.kind}|${p.color}`);
    if (!t) return null;
    const dir = Math.atan2(p.vx, p.vz), px = this.px;
    const voce = px.suona(t.nome, { x: p.x, z: p.z, segue, dir, gira: true, fino: 9, ...t.o });
    return { voce, fine: () => t.fine?.(px, segue.x, segue.z, dir) };
  }

  /** Arriva un'evocazione. */
  evoca(x: number, z: number, chi: string) {
    const px = this.px;
    if (chi === 'scheletro') {
      px.suona('shadow/grasping-hands', { x, z, contatto: 0.05, tinta: 'cura', scala: 0.45, velocita: 2.4 });
      px.suona('explosions/dirt-explosion', { x, z, scala: 0.26, velocita: 1.2 });
      px.suona('fire/spirit-flame', { x, z: z - 0.15, tinta: 'cura', scala: 0.5, durata: 0.6 });
    } else if (chi === 'torretta') {
      px.suona('spawn/poof', { x, z: z - 0.1, scala: 0.55, velocita: 1.7, tinta: 'metallo' });
      px.suona('impacts/parry', { x, z, y: 0.5, tinta: 'oro', scala: 0.6 });
      px.suona('impacts/heavy-landing', { x, z, scala: 0.6 });
    } else {
      px.suona('spawn/poof', { x, z: z - 0.1, scala: 0.5, velocita: 1.9, tinta: chi === 'lupo-feroce' ? 'notte' : 'metallo' });
      px.suona('shadow/shadow-flames', { x, z: z - 0.1, tinta: 'notte', scala: 0.75, durata: 0.5 });
      px.fronte(x, z, 0.2, 1.3, { tinta: 'metallo', corsa: 0.3, spesso: 5 });
    }
  }

  /** Lo scudo ferma un colpo: le maglie si accendono dalla parte di chi lo porta. */
  scudo(x: number, z: number, segue: { x: number; z: number } | undefined, dir: number) {
    this.px.suona('impacts/shield-block', { x, z, dir, segue, tinta: 'sacro', scala: 0.55, velocita: 1.3 });
  }

  /** L'urto di uno scatto su un nemico. */
  urto(x: number, z: number, dir: number, tinta: string) {
    this.px.suona('impacts/blunt-hit', { x, z, dir, tinta, scala: 0.6, velocita: 1.4 });
    this.px.suona('impacts/hit-spark', { x, z, y: 0.7, dir, gira: true, tinta, scala: 0.7 });
  }

  /** Ogni fotogramma per ogni eroe: se smette di caricare senza colpire, tutto si spegne. */
  controlla(id: number, carica: boolean, dt: number) {
    const c = this.cariche.get(id);
    if (!c) return;
    c.manca = carica ? 0 : c.manca + dt;
    if (c.manca > 0.15) {
      this.interrompi(id);
      this.host.lascia(id);
    }
  }
  private interrompi(id: number) {
    const c = this.cariche.get(id);
    if (!c) return;
    this.cariche.delete(id);
    for (const v of c.voci) v.stop(true);
  }
  pulisci() {
    this.cariche.clear();
    for (const s of this.zone.values()) s.viva = false;
    this.zone.clear();
    this.ora = null;
  }
}
