// Mette in scena gli effetti di effettiMostri.ts con i fogli di pixelfx.ts. Le zone di pericolo restano
// quelle delle regole: qui si guarda solo quanto manca allo scoppio, così il colpo dell'effetto cade
// nell'istante vero anche sullo schermo dell'ospite, e niente esce dal cerchio che fa danno.
// Se un foglio non c'è (o non è ancora caricato) si torna falso, e chi chiama usa l'effetto di prima.
import { ENEMY_BY_ID } from '../game/enemies';
import type { Unit, Zone } from '../game/combat';
import { COMPOSIZIONI, EFFETTI, EFFETTI_BOSS, SCALA_COMUNI, type Composizione } from './effettiMostri';
import { TAVOLOZZE, type PixFx, type Tinta } from './pixelfx';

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

/** finché il foglio giusto non è pronto si usa un parente della stessa famiglia */
const RIPIEGO: Record<string, string> = {
  'fire/flame-pillar': 'fire/fire-ring', 'fire/meteor': 'fire/fire-ring', 'ice/frost-nova': 'ice/ice-spikes', 'ice/icicle-fall': 'ice/ice-spikes',
  'ice/snowflake-burst': 'ice/ice-spikes', 'ice/ice-shatter': 'ice/ice-spikes', 'lightning/thunderclap': 'lightning/lightning-strike',
};

interface Pezzo { x: number; z: number; r: number; rit: number; dir?: number }

export class FxMostri {
  private ultima = { boss: '', n: 0 as 0 | 1, dir: 0 };
  private zone = new Map<number, { boss: string; n: 0 | 1; dir: number; fatto: boolean }>();
  private fatti: { x: number; z: number; t: number }[] = [];
  private pezzi: Pezzo[] = [];

  constructor(private px: PixFx) {}

  private trova(id?: string): string | null {
    if (!id) return null;
    if (this.px.info(id)) return id;
    const r = RIPIEGO[id];
    return r && this.px.info(r) ? r : null;
  }

  dichiara(u: Unit, n: number) {
    this.ultima = { boss: ENEMY_BY_ID[u.defId]?.shape ?? '', n: n ? 1 : 0, dir: u.face };
  }

  /** a ogni fotogramma per ogni zona dei mostri: parte in tempo perché il colpo cada allo scoppio */
  zona(z: Zone, boss: Unit | null) {
    if (z.kind === 'avviso' || z.style === 'vuoto') return;
    let s = this.zone.get(z.id);
    if (!s) {
      if (!boss || z.delay <= 0) return;
      const forma = ENEMY_BY_ID[boss.defId]?.shape ?? '';
      const l = this.ultima.boss === forma ? this.ultima : { n: 0 as const, dir: boss.face };
      this.zone.set(z.id, (s = { boss: forma, n: l.n, dir: l.dir, fatto: false }));
    }
    if (s.fatto) return;
    const e = EFFETTI_BOSS[s.boss]?.[s.n], id = this.trova(z.kind === 'onda' ? (e?.onda ?? e?.zona) : (e?.zona ?? e?.onda));
    if (!id) return;
    const c = this.px.info(id)!.contatto;
    if (z.delay > Math.max(0.06, c)) return;
    s.fatto = true;
    if (!this.componi(id, z.x, z.z, z.r, COMPOSIZIONI[s.boss][s.n], Math.max(0, z.delay), s.dir, c)) return;
    this.fatti.push({ x: z.x, z: z.z, t: z.delay + 0.3 });
  }

  via(id: number) {
    this.zone.delete(id);
  }

  /** questo scoppio l'ha già disegnato pixelfx? */
  disegnato(x: number, z: number): boolean {
    return this.fatti.some((f) => Math.abs(f.x - x) + Math.abs(f.z - z) < 0.02);
  }

  private componi(id: string, x: number, z: number, r: number, c: Composizione, fra: number, dir: number, contatto: number): boolean {
    const P = this.pezzi, n = this.px.leggero ? Math.min(c.n, 3) : c.n, tinta = TINTE[c.tinta];
    P.length = 0;
    // dentro il cerchio vero: centro del pezzo più suo raggio non passa mai r
    const giro = (q: number, rr: number, passo: number) => {
      for (let i = 0; i < n; i++) {
        const a = dir + (i / n) * Math.PI * 2;
        P.push({ x: x + Math.sin(a) * r * q, z: z + Math.cos(a) * r * q, r: r * rr, rit: i * passo });
      }
    };
    if (c.forma === 'corona') giro(0.58, 0.42, 0.02);
    else if (c.forma === 'croce') giro(0.55, 0.45, 0);
    else if (c.forma === 'spirale') {
      for (let i = 0; i < n; i++) {
        const a = dir + i * 2.4, q = 0.7 * Math.sqrt((i + 0.5) / n);
        P.push({ x: x + Math.sin(a) * r * q, z: z + Math.cos(a) * r * q, r: r * 0.3, rit: q * 0.22 });
      }
    } else if (c.forma === 'fila' && n > 1) {
      for (let i = 0; i < n; i++) {
        const q = (i / (n - 1) - 0.5) * 1.2;
        P.push({ x: x + Math.sin(dir) * r * q, z: z + Math.cos(dir) * r * q, r: r * 0.4, rit: i * 0.04 });
      }
    } else if (c.forma === 'ventaglio') {
      for (let i = 0; i < n; i++) P.push({ x, z, r, rit: i * 0.03, dir: dir + (n > 1 ? i / (n - 1) - 0.5 : 0) * 1.1 });
    } else {
      P.push({ x, z, r, rit: 0 });
      if (c.forma === 'doppio') P.push({ x, z, r: r * 0.55, rit: 0.16 });
    }
    const terra = this.px.haATerra(id);
    let ok = false;
    for (const p of P) {
      const t = fra + p.rit;
      if (terra) ok = this.px.aTerra(id, p.x, p.z, p.r, contatto > 0 ? { tinta, contatto: t, dir: p.dir } : { tinta, ritardo: t, dir: p.dir }) || ok;
      else ok = !!this.px.suona(id, { x: p.x, z: p.z, tinta, contatto: t, dir: p.dir, scala: c.scala * Math.min(1.3, Math.max(0.6, p.r / 1.6)) }) || ok;
    }
    // il filo che dice fin dove arriva il colpo
    if (ok && P.length > 1 && c.forma !== 'doppio' && c.forma !== 'ventaglio') this.px.fronte(x, z, 0.3, r, { tinta, corsa: 0.3, spesso: 8, ritardo: fra });
    return ok;
  }

  /** colpo base arrivato a segno; `i` è la mossa del repertorio */
  colpo(u: Unit, i: number, x: number, z: number, dir: number, terra: boolean): boolean {
    const forma = ENEMY_BY_ID[u.defId]?.shape ?? '', tab = u.boss ? EFFETTI_BOSS[forma] : EFFETTI[forma];
    const id = this.trova(tab?.colpi[i % tab.colpi.length]);
    if (!id) return false;
    const tinta = u.boss ? TINTE[COMPOSIZIONI[forma][0].tinta] : ENEMY_BY_ID[u.defId]!.accent;
    // a terra resta dentro la portata del colpo
    if (this.px.haATerra(id)) return this.px.aTerra(id, x, z, u.boss ? 1.3 : 0.7, { tinta, contatto: 0 });
    return !!this.px.suona(id, { x, z, y: terra ? 0 : u.boss ? 0.8 : 0.6, dir, tinta, contatto: 0, scala: u.boss ? 1 : SCALA_COMUNI + Math.min(0.25, u.r * 0.3) });
  }

  /** nascita e morte: solo se il foglio c'è */
  scena(def: string, boss: boolean, quale: 'comparsa' | 'morte', x: number, z: number): boolean {
    const D = ENEMY_BY_ID[def], tab = D && (boss ? EFFETTI_BOSS[D.shape] : EFFETTI[D.shape]);
    const id = tab && this.trova(quale === 'morte' ? tab.morte : (tab as { comparsa?: string }).comparsa);
    if (!id || !D) return false;
    const tinta = boss ? TINTE[COMPOSIZIONI[D.shape][0].tinta] : D.color;
    if (this.px.haATerra(id)) return this.px.aTerra(id, x, z, boss ? 2 : 0.8, { tinta });
    return !!this.px.suona(id, { x, z, tinta, contatto: 0, scala: boss ? 1.2 : SCALA_COMUNI + 0.15 });
  }

  frame(dt: number) {
    for (let i = this.fatti.length - 1; i >= 0; i--) if ((this.fatti[i].t -= dt) < 0) this.fatti.splice(i, 1);
  }
}
