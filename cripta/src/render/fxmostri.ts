// Mette in scena gli effetti di effettiMostri.ts con i fogli di pixelfx.ts. Le zone di pericolo restano
// quelle delle regole: qui si guarda solo quanto manca allo scoppio, così il colpo dell'effetto cade
// nell'istante vero anche sullo schermo dell'ospite, e niente esce dal cerchio che fa danno.
// Se un foglio non c'è (o non è ancora caricato) si torna falso, e chi chiama usa l'effetto di prima.
import { ENEMY_BY_ID } from '../game/enemies';
import type { Projectile, Unit, Zone } from '../game/combat';
import { COMPOSIZIONI, EFFETTI, EFFETTI_BOSS, SCALA_COMUNI, type Composizione } from './effettiMostri';
import { PASSO, TAVOLOZZE, type OpzioniFx, type PixFx, type Tinta, type Voce } from './pixelfx';
import { INDICE_FX, type RigaFx } from './pixelfx-indice';

/** le tavolozze dei boss: parenti di quelle degli eroi, mai le stesse */
const TINTE: Record<string, Tinta> = {
  fogna: ['#0c120a', '#1c2a12', '#36481a', '#5a6a22', '#8a9430', '#beb84a', '#ece088'],
  oro: TAVOLOZZE.oro,
  osso: TAVOLOZZE.osso,
  seta: ['#14101c', '#2c2438', '#4e445e', '#7a7090', '#aaa2c0', '#d8d2e8', '#ffffff'],
  cremisi: ['#16020a', '#40061c', '#7a0c34', '#c01450', '#ff2a6a', '#ff7a9a', '#ffd0dc'],
  sabbia: TAVOLOZZE.sabbia,
  brina: ['#0a1626', '#123450', '#1e5a7c', '#3a8cac', '#74c4d8', '#b4ecf0', '#eaffff'],
  spore: ['#0a1c18', '#123c30', '#1c664c', '#2ea06e', '#5ad898', '#a4ffc4', '#eafff0'],
  viola: ['#120820', '#2c1050', '#501c80', '#8034b4', '#b05ce0', '#d89aff', '#f4dcff'],
  terra: TAVOLOZZE.terra,
  ametista: ['#160c2c', '#30205c', '#50409a', '#7a70d0', '#a8a4f4', '#d8d0ff', '#ffffff'],
  acido: ['#10180a', '#28380c', '#4c6410', '#7c9a18', '#b2d228', '#e0f860', '#fbffc4'],
  brace: ['#1a0a08', '#46140c', '#862610', '#cc4c14', '#ff8420', '#ffbc44', '#fff0a0'],
  lava: ['#140604', '#3a0c08', '#70140a', '#ac2408', '#e84c0c', '#ff8a20', '#ffd868'],
  anime: ['#041412', '#0a302a', '#125a4c', '#1e8c74', '#3cc8a0', '#8cf4d0', '#ecfff8'],
  ottone: ['#1a1008', '#44280c', '#805014', '#c08420', '#f0b83c', '#ffe488', '#ffffff'],
  nebbia: ['#0e1218', '#222a36', '#3e4a5a', '#667484', '#94a2b0', '#c6d0da', '#ffffff'],
};

/** che cosa lasciano sul terreno, nella prospettiva vera, gli effetti disegnati di profilo */
const SUOLO: Record<string, 'crepe' | 'brucia'> = {
  'impacts/heavy-landing': 'crepe', 'impacts/ground-slam': 'crepe', 'nature/quake': 'crepe', 'nature/earth-spike': 'crepe', 'nature/boulder': 'crepe', 'explosions/dirt-explosion': 'crepe',
  'lightning/thunderclap': 'crepe', 'ice/icicle-fall': 'crepe', 'fire/meteor': 'brucia', 'fire/flame-pillar': 'brucia', 'explosions/big-explosion': 'brucia', 'explosions/plasma-explosion': 'crepe',
};

/**
 * Secondi dopo il contatto a cui il foglio si chiude. Disegnati di profilo, gli ultimi detriti si posano in
 * una riga dritta che vista dall'alto non sta sul terreno; e una colonna alta non deve coprire chi combatte.
 */
const CHIUDE: Record<string, number> = {
  'ice/icicle-fall': 0.35, 'ice/ice-shatter': 0.4, 'ice/frost-nova': 0.6, 'explosions/big-explosion': 0.6, 'explosions/dirt-explosion': 0.6, 'explosions/plasma-explosion': 0.6,
  'fire/flame-pillar': 0.75, 'fire/meteor': 0.7, 'lightning/thunderclap': 0.5, 'lightning/zap-hit': 0.4, 'lightning/charge-up': 0.15, 'impacts/ground-slam': 0.55, 'impacts/heavy-landing': 0.5,
  'nature/quake': 0.8, 'nature/earth-spike': 0.9, 'nature/boulder': 0.35, 'nature/thorns': 1, 'nature/spore-burst': 0.8, 'nature/acid-splash': 0.6, 'water/splash': 0.6, 'spawn/disintegrate': 0.9, 'shadow/dark-explosion': 0.9,
};

/** quanto è largo davvero un foglio (metri dal centro, senza le ultime scintille che volano via) */
const larghi = new Map<string, number>();
function largo(id: string): number {
  let l = larghi.get(id);
  if (l === undefined) {
    const r = (INDICE_FX as Record<string, RigaFx>)[id], m: number[] = [];
    if (r) {
      const q = new Int16Array(Uint8Array.from(atob(r[7]), (c) => c.charCodeAt(0)).buffer);
      for (let i = 0; i < q.length; i += 6) if (q[i + 2]) m.push(Math.max(Math.abs(q[i + 4]), Math.abs(q[i + 4] + q[i + 2])));
    }
    m.sort((a, b) => a - b);
    larghi.set(id, (l = (m[Math.floor(m.length * 0.6)] ?? 40) * PASSO));
  }
  return l;
}

interface Pezzo { x: number; z: number; r: number; rit: number; dir?: number }

/** i boss si cercano col loro nome (Vigilio ha la forma del Cavaliere), i mostri con la forma */
const chi = (def: string) => (EFFETTI_BOSS[def] ? def : (ENEMY_BY_ID[def]?.shape ?? ''));

export class FxMostri {
  private ultima = { boss: '', n: 0 as 0 | 1, dir: 0 };
  private zone = new Map<number, { boss: string; n: 0 | 1; dir: number; fatto: boolean }>();
  private fatti: { x: number; z: number; t: number }[] = [];
  private pezzi: Pezzo[] = [];

  /** opzione «riduci lampi»: un pezzo solo per colpo */
  quieto = false;
  private dt = 0.016;

  constructor(private px: PixFx) {}

  /** suona chiudendo il foglio prima che i detriti si posino */
  private suona(id: string, o: OpzioniFx): Voce | null {
    const f = CHIUDE[id];
    if (f !== undefined) o.fino = this.px.info(id)!.contatto + f;
    return this.px.suona(id, o);
  }

  private trova(id?: string): string | null {
    return id && this.px.info(id) ? id : null;
  }

  dichiara(u: Unit, n: number, w: number) {
    this.ultima = { boss: chi(u.defId), n: n ? 1 : 0, dir: u.face };
    // la carica: quello che il boss raccoglie (o soffia) mentre il pericolo si riempie
    const f = this.ultima.boss, id = this.trova(EFFETTI_BOSS[f]?.[this.ultima.n].carica);
    if (!id) return;
    const c = COMPOSIZIONI[f][this.ultima.n], fiato = id.endsWith('breath'), ciclo = this.px.info(id)!.ciclo, lon = fiato ? u.r * 1.2 : 0;
    this.suona(id, {
      x: u.x + Math.sin(u.face) * lon, z: u.z + Math.cos(u.face) * lon, y: fiato ? 1.1 : 0, tinta: TINTE[c.tinta], dir: fiato ? u.face : undefined, gira: fiato,
      scala: Math.min(1.3, Math.max(0.6, (fiato ? 3.6 : u.r * 1.7) / largo(id))), ...(ciclo ? { durata: Math.max(0.7, w) } : { contatto: w }),
    });
  }

  /** i proiettili dei boss: il foglio segue il colpo vero (le regole restano quelle) */
  tiro(p: Projectile, dove: { x: number; y: number; z: number }): Voce | null {
    const f = this.ultima.boss, id = p.team === 'mostri' && f ? this.trova(EFFETTI_BOSS[f]?.[this.ultima.n].tiro) : null;
    if (!id || !this.px.info(id)!.ciclo) return null;
    const teschi = id === 'shadow/necro-skulls';
    return this.px.suona(id, { x: p.x, z: p.z, tinta: TINTE[COMPOSIZIONI[f][this.ultima.n].tinta], dir: Math.atan2(p.vx, p.vz), gira: !teschi, scala: teschi ? 0.45 : 0.7, segue: dove });
  }

  /** a ogni fotogramma per ogni zona dei mostri: parte in tempo perché il colpo cada allo scoppio */
  zona(z: Zone, cerca: (z: Zone) => Unit | null) {
    if (z.kind === 'avviso' || z.style === 'vuoto') return;
    let s = this.zone.get(z.id);
    if (!s) {
      const boss = z.delay > 0 ? cerca(z) : null;
      if (!boss) return;
      const forma = chi(boss.defId);
      const l = this.ultima.boss === forma ? this.ultima : { n: 0 as const, dir: boss.face };
      this.zone.set(z.id, (s = { boss: forma, n: l.n, dir: l.dir, fatto: false }));
    }
    if (s.fatto) return;
    const e = EFFETTI_BOSS[s.boss]?.[s.n];
    let id = this.trova(z.kind === 'onda' ? (e?.onda ?? e?.zona) : (e?.zona ?? e?.onda));
    if (!id) return;
    // le pozze che restano accese bruciano basse: la colonna è solo per lo schianto
    if (!z.once && id === 'fire/flame-pillar') id = 'fire/fire-ring';
    const c = this.px.info(id)!.contatto;
    // si prenota con un po' d'anticipo (l'istante del contatto resta quello vero): a pochi fps non va perso
    if (z.delay > Math.max(0.12, c) + this.dt * 1.5) return;
    s.fatto = true;
    if (!this.componi(id, z.x, z.z, z.r, COMPOSIZIONI[s.boss][s.n], Math.max(0, z.delay), s.dir, c, z.once ? 0.9 : z.t, z.id)) return;
    this.fatti.push({ x: z.x, z: z.z, t: z.delay + 0.3 });
  }

  via(id: number) {
    this.zone.delete(id);
  }

  /** questo scoppio l'ha già disegnato pixelfx? */
  disegnato(x: number, z: number): boolean {
    return this.fatti.some((f) => Math.abs(f.x - x) + Math.abs(f.z - z) < 0.02);
  }

  private componi(id: string, x: number, z: number, r: number, c: Composizione, fra: number, dir: number, contatto: number, dura: number, quale: number): boolean {
    // i cerchi piccoli arrivano a decine: un pezzo solo per ognuno, e fra tanti fulmini uno alto su tre
    const piccolo = r < 1.7, P = this.pezzi, n = piccolo || this.quieto ? 1 : this.px.leggero ? Math.min(c.n, 3) : c.n, tinta = TINTE[c.tinta];
    P.length = 0;
    if (piccolo && id === 'lightning/lightning-strike' && quale % 3 && this.px.info('lightning/zap-hit')) (id = 'lightning/zap-hit'), (contatto = 0.06);
    // dentro il cerchio vero: centro del pezzo più suo raggio non passa mai r
    const giro = (q: number, rr: number, passo: number) => {
      for (let i = 0; i < n; i++) {
        const a = dir + (i / n) * Math.PI * 2;
        P.push({ x: x + Math.sin(a) * r * q, z: z + Math.cos(a) * r * q, r: r * rr, rit: i * passo });
      }
    };
    if (n === 1) P.push({ x, z, r, rit: 0, dir: c.forma === 'ventaglio' ? dir : undefined });
    else if (c.forma === 'corona') giro(0.58, 0.42, 0.02);
    else if (c.forma === 'croce') giro(0.55, 0.45, 0);
    else if (c.forma === 'spirale') {
      for (let i = 0; i < n; i++) {
        const a = dir + i * 2.4, q = 0.7 * Math.sqrt((i + 0.5) / n);
        P.push({ x: x + Math.sin(a) * r * q, z: z + Math.cos(a) * r * q, r: r * 0.3, rit: q * 0.22 });
      }
    } else if (c.forma === 'fila') {
      for (let i = 0; i < n; i++) {
        const q = (i / (n - 1) - 0.5) * 1.2;
        P.push({ x: x + Math.sin(dir) * r * q, z: z + Math.cos(dir) * r * q, r: r * 0.4, rit: i * 0.04 });
      }
    } else if (c.forma === 'ventaglio') {
      for (let i = 0; i < n; i++) P.push({ x, z, r, rit: i * 0.03, dir: dir + (i / (n - 1) - 0.5) * 1.1 });
    } else {
      P.push({ x, z, r, rit: 0 });
      if (c.forma === 'doppio') P.push({ x, z, r: r * 0.55, rit: 0.16 });
    }
    const terra = this.px.haATerra(id), ciclo = !terra && this.px.info(id)!.ciclo, suolo = SUOLO[id], nat = terra ? 1 : largo(id);
    let ok = false;
    for (const p of P) {
      const t = fra + p.rit;
      if (terra) ok = this.px.aTerra(id, p.x, p.z, p.r, contatto > 0 ? { tinta, contatto: t, dir: p.dir } : { tinta, ritardo: t, dir: p.dir }) || ok;
      else {
        const s = Math.min(1.35, Math.max(0.5, (p.r / nat) * Math.min(1.15, c.scala)));
        ok = !!this.suona(id, { x: p.x, z: p.z, tinta, dir: p.dir, scala: s, ...(ciclo ? { ritardo: t, durata: dura } : { contatto: t }) }) || ok;
        if (suolo === 'crepe') this.px.suona('crepe', { x: p.x, z: p.z, tinta, ritardo: t, scala: p.r / (84 * PASSO), ruota: p.x * 7 + p.z });
        else if (suolo) this.px.brucia(p.x, p.z, p.r, { tinta, corsa: 0.2, durata: 1.3, ritardo: t });
      }
    }
    // il filo che dice fin dove arriva il colpo
    if (ok && !(terra && (P.length === 1 || c.forma === 'doppio' || c.forma === 'ventaglio'))) this.px.fronte(x, z, 0.3, r, { tinta, corsa: 0.3, spesso: 8, ritardo: fra });
    return ok;
  }

  /** colpo base arrivato a segno; `i` è la mossa del repertorio */
  colpo(u: Unit, i: number, x: number, z: number, dir: number, terra: boolean): boolean {
    const forma = chi(u.defId), tab = u.boss ? EFFETTI_BOSS[forma] : EFFETTI[forma];
    const id = this.trova(tab?.colpi[i % tab.colpi.length]);
    if (!id) return false;
    const tinta = u.boss ? TINTE[COMPOSIZIONI[forma][0].tinta] : ENEMY_BY_ID[u.defId]!.accent;
    // a terra resta dentro la portata del colpo
    if (this.px.haATerra(id)) return this.px.aTerra(id, x, z, u.boss ? 1.3 : 0.7, { tinta, contatto: 0 });
    return !!this.suona(id, { x, z, y: terra ? 0 : u.boss ? 0.8 : 0.6, dir, tinta, contatto: 0, durata: 0.6, scala: u.boss ? 1 : SCALA_COMUNI + Math.min(0.25, u.r * 0.3) });
  }

  /** nascita e morte: solo se il foglio c'è */
  scena(def: string, boss: boolean, quale: 'comparsa' | 'morte', x: number, z: number): boolean {
    const D = ENEMY_BY_ID[def], tab = D && (boss ? EFFETTI_BOSS[chi(def)] : EFFETTI[D.shape]);
    const id = tab && this.trova(quale === 'morte' ? tab.morte : (tab as { comparsa?: string }).comparsa);
    if (!id || !D) return false;
    const tinta = boss ? TINTE[COMPOSIZIONI[chi(def)][0].tinta] : D.color;
    if (this.px.haATerra(id)) return this.px.aTerra(id, x, z, boss ? 2 : 0.8, { tinta });
    return !!this.suona(id, { x, z, tinta, contatto: 0, scala: boss ? 1 : SCALA_COMUNI + 0.15, durata: 1.2 });
  }

  frame(dt: number) {
    this.dt = dt;
    for (let i = this.fatti.length - 1; i >= 0; i--) if ((this.fatti[i].t -= dt) < 0) this.fatti.splice(i, 1);
  }
}
