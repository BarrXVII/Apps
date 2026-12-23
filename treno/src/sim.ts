import { IdLinea, IdLoco, IdPregio, LINEE, LIV, LOCO, MAX_VAGONI, NEMICI, Nemico, PASSO, PREGI, REGIONI, TRATTE, Tipo, VAGONI } from './data';

export type Caso = () => number;
export function caso(seme: number): Caso {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- la partita, quella che si salva ---------- */
export interface VagoneSalvo { kind: Tipo; lv: number; hp: number }
export interface Partita {
  loco: IdLoco; seme: number; regione: number; tratta: number; linea: IdLinea;
  vagoni: VagoneSalvo[]; pregi: IdPregio[]; rottami: number; pass: number; persi: number; uccisi: number;
}
export const vitaMax = (p: { pregi: IdPregio[]; loco: IdLoco }, k: Tipo, lv: number) =>
  Math.round(VAGONI[k].hp * (1 + (lv - 1) * 0.35) * (p.pregi.includes('lamiera') ? 1.25 : 1) * (p.loco === 'colosso' ? 1.2 : 1));

export function nuovaPartita(loco: IdLoco, seme: number): Partita {
  const p: Partita = { loco, seme, regione: 0, tratta: 0, linea: 'sicura', vagoni: [], pregi: [], rottami: 25, pass: 40, persi: 0, uccisi: 0 };
  p.vagoni = (['loco', ...LOCO[loco].vagoni] as Tipo[]).map((kind) => ({ kind, lv: 1, hp: vitaMax(p, kind, 1) }));
  return p;
}
export const eBoss = (p: Partita) => p.tratta === TRATTE - 1;
export const passo = (p: Partita) => p.regione * TRATTE + p.tratta;

export type Dono = { t: 'vagone'; kind: Tipo; lv: number } | { t: 'pregio'; id: IdPregio } | { t: 'livello'; i: number } | { t: 'scorte' };
export function doni(p: Partita, r: Caso): Dono[] {
  const armi: Tipo[] = ['cannone', 'mitra', 'fiamma', 'tesla', 'arpione'];
  const aiuti: Tipo[] = ['serra', 'cura'];
  const pesca = <T,>(a: T[]) => a.splice(Math.floor(r() * a.length), 1)[0];
  const out: Dono[] = [];
  const posto = p.vagoni.length < MAX_VAGONI;
  const lv = p.regione >= 1 ? 2 : 1;
  if (posto) {
    // chi non si ha ancora viene proposto più spesso
    const nuove = armi.filter((k) => !p.vagoni.some((v) => v.kind === k));
    out.push({ t: 'vagone', kind: pesca(nuove.length ? nuove : armi), lv });
    const resto = [...armi, ...aiuti, ...aiuti].filter((k) => !out.some((d) => d.t === 'vagone' && d.kind === k));
    out.push({ t: 'vagone', kind: pesca(resto), lv });
  }
  const liberi = (Object.keys(PREGI) as IdPregio[]).filter((k) => !p.pregi.includes(k));
  const alzabili = p.vagoni.map((v, i) => ({ v, i })).filter((o) => o.v.lv < 3 && o.v.kind !== 'loco');
  while (out.length < 3) {
    if (liberi.length && (r() < 0.7 || !alzabili.length)) out.push({ t: 'pregio', id: pesca(liberi) });
    else if (alzabili.length) out.push({ t: 'livello', i: pesca(alzabili).i });
    else { out.push({ t: 'scorte' }); if (out.length < 3 && !liberi.length) break; }
  }
  return out;
}
export function prendi(p: Partita, d: Dono) {
  if (d.t === 'vagone') p.vagoni.push({ kind: d.kind, lv: d.lv, hp: vitaMax(p, d.kind, d.lv) });
  else if (d.t === 'pregio') {
    const prima = p.vagoni.map((v) => vitaMax(p, v.kind, v.lv));
    p.pregi.push(d.id);
    p.vagoni.forEach((v, i) => (v.hp = Math.round(v.hp * vitaMax(p, v.kind, v.lv) / prima[i])));
  } else if (d.t === 'livello') alza(p, d.i);
  else { p.rottami += 40; }
}
export const costoLivello = (v: VagoneSalvo) => Math.round(VAGONI[v.kind].costo * (v.lv === 1 ? 1.2 : 2.4));
export function alza(p: Partita, i: number) {
  const v = p.vagoni[i]; const prima = vitaMax(p, v.kind, v.lv);
  v.lv++; v.hp += vitaMax(p, v.kind, v.lv) - prima;
}
export const costoRipara = (p: Partita, v: VagoneSalvo) => Math.ceil((vitaMax(p, v.kind, v.lv) - v.hp) / 5);
export function scegliLinee(p: Partita, r: Caso): IdLinea[] {
  const a: IdLinea[] = ['lupi', 'predoni', 'corvi'];
  const x = a.splice(Math.floor(r() * a.length), 1)[0];
  const altro: IdLinea = r() < 0.45 ? 'maledetta' : a[Math.floor(r() * a.length)];
  return ['sicura', x, altro];
}
/** Dopo l'arrivo: la prossima tratta. Restituisce false se il viaggio è finito. */
export function avanza(p: Partita): boolean {
  p.tratta++;
  if (p.tratta >= TRATTE) { p.tratta = 0; p.regione++; }
  return p.regione < REGIONI.length;
}

/* ---------- la battaglia ---------- */
export interface Vag { id: number; kind: Tipo; lv: number; hp: number; max: number; x: number; cd: number; ult: number; fuoco: number; spegni: number; ax: number; az: number; ay: number; sparo: number; colpo: number; attivo: number }
export type ModoBoss = 'entra' | 'corre' | 'carica' | 'colpo' | 'stordito';
export interface Nem {
  id: number; k: Nemico; x: number; y: number; z: number; vx: number; vz: number; hp: number; max: number; lato: number;
  tgt: number; t: number; fase: number; brucia: number; stun: number; lampo: number; radici: number; morto: boolean;
  modo?: ModoBoss; mt?: number; atk?: string; mirati?: number[]; rotto?: number; durata?: number; fatto?: boolean; da?: number;
}
export interface Colpo { id: number; k: string; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; t: number; dur: number; arco: number; fine: () => void }
export type Ev = { t: string; x?: number; y?: number; z?: number; k?: string; id?: number; n?: number; x1?: number; y1?: number; z1?: number; s?: string; punti?: { x: number; y: number; z: number }[] };
export interface Comandi { mira: { x: number; z: number } | null }

export class Battaglia {
  v: Vag[] = []; n: Nem[] = []; colpi: Colpo[] = []; ev: Ev[] = [];
  t = 0; durata: number; stato: 'corsa' | 'arrivo' | 'perso' = 'corsa';
  cap = { pos: 0, a: 0, fermo: true, stun: 0, cd: 0 };
  freno = 0; frenoCd = 0; scudo = 0; boss: Nem | null = null; bossVisto = false;
  private ids = 1; private ondaT = 2.2; private onde = 0; private coda: { a: number; f: () => void }[] = [];
  readonly g: number; readonly forza: number; readonly finale: boolean;
  constructor(public p: Partita, private r: Caso) {
    this.g = passo(p); this.finale = eBoss(p);
    this.forza = this.finale ? 1 : LINEE[p.linea].forza;
    this.durata = this.finale ? 9999 : 50 + p.regione * 6;
    p.vagoni.forEach((s) => this.v.push({ id: this.ids++, kind: s.kind, lv: s.lv, hp: s.hp, max: vitaMax(p, s.kind, s.lv), x: 0, cd: r(), ult: 0.35, fuoco: 0, spegni: 0, ax: 0, az: -1, ay: 0, sparo: 9, colpo: 9, attivo: 0 }));
    this.v.forEach((w, i) => (w.x = this.posto(i)));
    const arma = this.v.findIndex((w) => VAGONI[w.kind].arma);
    this.cap.pos = this.cap.a = arma < 0 ? 0 : arma;
  }
  posto(i: number) { return ((this.v.length - 1) / 2 - i) * PASSO; }
  capX() { const i = Math.floor(this.cap.pos), f = this.cap.pos - i; const a = this.v[i], b = this.v[Math.min(i + 1, this.v.length - 1)]; return a ? a.x + (b.x - a.x) * f : 0; }
  dove(): Vag | null { return this.cap.fermo && this.cap.stun <= 0 ? this.v[this.cap.a] ?? null : null; }
  get avanti() { return this.finale ? (this.boss ? 1 - this.boss.hp / this.boss.max : this.bossVisto ? 1 : 0) : Math.min(1, this.t / this.durata); }
  pregio(k: IdPregio) { return this.p.pregi.includes(k); }

  /* comandi */
  vai(i: number) { if (i >= 0 && i < this.v.length && i !== this.cap.a) { this.cap.a = i; this.cap.fermo = false; this.ev.push({ t: 'corri' }); } }
  frena(): boolean {
    if (this.frenoCd > 0 || this.stato !== 'corsa') return false;
    this.freno = 1.15;
    this.frenoCd = 13 * (this.pregio('freni') ? 0.65 : 1) * (this.p.loco === 'cometa' ? 0.75 : 1);
    this.ev.push({ t: 'freno' });
    for (const e of this.n) if (!e.modo && e.k !== 'corvo') { e.vx = 15; e.stun = Math.max(e.stun, 1.5); if (Math.abs(e.z) < 4) this.ferisci(e, 14); }
    return true;
  }
  suprema(): boolean {
    const w = this.dove();
    if (!w || w.ult < 1 || this.stato !== 'corsa') return false;
    w.ult = 0; w.attivo = 3.4;
    const liv = LIV[w.lv - 1], pot = liv * (1 + this.g * 0.05) * (this.pregio('polvere') ? 1.2 : 1);
    this.ev.push({ t: 'suprema', k: w.kind, x: w.x, y: 3, z: 0, id: w.id, s: VAGONI[w.kind].suprema });
    const C = 0.5; // la carica, che la grafica rallenta
    const vivi = () => this.n.filter((e) => !e.morto && !this.nascosto(e));
    const forte = () => vivi().sort((a, b) => b.hp - a.hp)[0];
    const pesca = () => { const a = vivi(); const b = a.find((e) => e.modo); return b && this.r() < 0.45 ? b : a[Math.floor(this.r() * a.length)]; };
    switch (w.kind) {
      case 'loco': this.dopo(C, () => {
        this.ev.push({ t: 'vapore', x: w.x, y: 2, z: 0 });
        for (const e of vivi()) { this.ferisci(e, 45 * pot); if (!e.modo) { e.stun = 3; e.vz = Math.sign(e.z || 1) * 13; } }
      }); break;
      case 'cannone': for (let i = 0; i < 10; i++) this.dopo(C + i * 0.2, () => {
        const e = pesca(); const x = e ? e.x + (this.r() - 0.5) * 2 : (this.r() - 0.5) * 24, z = e ? e.z : (this.r() < 0.5 ? -1 : 1) * (5 + this.r() * 6);
        this.spara('meteora', x - 7, 20, z - 5, x, 0.2, z, 0.5, 0, () => this.esplode(x, z, 4.2, 62 * pot, 'meteora'));
      }); break;
      case 'mitra': for (let i = 0; i < 48; i++) this.dopo(C + i * 0.06, () => {
        const e = pesca(); if (!e) return; w.ax = e.x - w.x; w.az = e.z; w.ay = e.y; w.sparo = 0;
        this.spara('piombo', w.x, 3.5, 0, e.x, e.y, e.z, 0.1, 0, () => this.ferisci(e, 13 * pot));
      }); break;
      case 'fiamma': {
        const coda = this.v[this.v.length - 1].x - 9, testa = this.v[0].x + 9, presi = new Set<number>();
        this.dopo(C, () => this.ev.push({ t: 'drago', x: coda, x1: testa, n: 2.2 }));
        for (let i = 0; i <= 22; i++) this.dopo(C + i * 0.1, () => {
          const x = coda + (testa - coda) * (i / 22);
          for (const e of vivi()) if (!presi.has(e.id) && e.x < x + 2) { presi.add(e.id); this.ferisci(e, (e.modo ? 210 : 95) * pot); e.brucia = 5; this.ev.push({ t: 'fiammata', x: e.x, y: e.y, z: e.z }); }
        });
      } break;
      case 'tesla': for (let i = 0; i < 12; i++) this.dopo(C + i * 0.17, () => {
        const e = pesca(); const x = e?.x ?? (this.r() - 0.5) * 26, z = e?.z ?? (this.r() < 0.5 ? -7 : 7);
        this.ev.push({ t: 'fulmine', x, y: 0, z });
        for (const o of vivi()) if (Math.hypot(o.x - x, o.z - z) < 3 + NEMICI[o.k].raggio) { this.ferisci(o, 50 * pot); if (!o.modo) o.stun = 1.6; }
      }); break;
      case 'arpione': this.dopo(C + 0.15, () => {
        const e = forte(); const x = e?.x ?? w.x, z = e?.z ?? -10; w.ax = x - w.x; w.az = z; w.sparo = 0;
        this.spara('titano', w.x, 4, 0, x, e?.y ?? 0, z, 0.35, 0, () => { this.ev.push({ t: 'impattoTitano', x, y: e?.y ?? 0, z }); if (e) this.ferisci(e, 430 * pot); for (const o of vivi()) if (o !== e && Math.hypot(o.x - x, o.z - z) < 6) this.ferisci(o, 110 * pot); });
      }); break;
      case 'serra': this.dopo(C, () => {
        this.ev.push({ t: 'fioritura', punti: vivi().map((e) => ({ x: e.x, y: e.y, z: e.z })) });
        for (const e of vivi()) { if (!e.modo) e.radici = 4.5; this.ferisci(e, 40 * pot); }
        for (const o of this.v) this.cura(o, o.max * (0.12 + 0.05 * w.lv));
      }); break;
      case 'cura': this.dopo(C, () => {
        this.scudo = 6; this.ev.push({ t: 'cupola' });
        for (const o of this.v) { this.cura(o, o.max * (0.22 + 0.08 * w.lv)); o.fuoco = 0; }
      }); break;
    }
    return true;
  }

  private dopo(s: number, f: () => void) { this.coda.push({ a: this.t + s, f }); }
  private cura(w: Vag, q: number) { w.hp = Math.min(w.max, w.hp + q); }
  spara(k: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, dur: number, arco: number, fine: () => void) {
    this.colpi.push({ id: this.ids++, k, x0, y0, z0, x1, y1, z1, t: 0, dur, arco, fine });
  }
  nascosto(e: Nem) { return e.k === 'verme' && (e.modo === 'entra' || (e.modo === 'carica' && e.atk === 'balzo')); }

  ferisci(e: Nem, d: number, mano = false) {
    if (e.morto || this.nascosto(e) || e.modo === 'entra') return;
    if (e.modo === 'stordito') d *= 1.6;
    if (mano && e.modo === 'carica') { d *= 1.4; e.rotto = (e.rotto ?? 0) + d; if (e.rotto > e.max * 0.075) { this.stordisci(e, 'INTERROTTO!'); } }
    e.hp -= d; e.lampo = 0.09;
    if (e.hp <= 0) this.muori(e);
  }
  private stordisci(e: Nem, s: string) { e.modo = 'stordito'; e.mt = 0; e.durata = 2.8; e.mirati = []; this.ev.push({ t: 'schivato', s, x: e.x, y: e.y, z: e.z }); }
  private muori(e: Nem) {
    e.morto = true; this.p.uccisi++;
    const L = LINEE[this.p.linea];
    this.p.rottami += NEMICI[e.k].rottami * (this.finale ? 1 : L.rott) * (this.pregio('recupero') ? 1.35 : 1) / (1 + this.g * 0.16);
    for (const w of this.v) w.ult = Math.min(1, w.ult + 0.012 * NEMICI[e.k].punti * this.carica());
    this.ev.push({ t: 'morto', k: e.k, x: e.x, y: e.y, z: e.z, id: e.id });
    if (e.k === 'bomba') this.esplode(e.x, e.z, 4.5, 55 * (1 + this.g * 0.12), 'barili');
    if (e.modo) { this.boss = null; for (const o of this.n) if (!o.morto) { o.hp = 0; o.morto = true; this.ev.push({ t: 'morto', k: o.k, x: o.x, y: o.y, z: o.z, id: o.id }); } this.colpi = []; this.stato = 'arrivo'; this.ev.push({ t: 'arrivo' }); }
  }
  private carica() { return (this.pregio('caldaia') ? 1.3 : 1) * (this.p.loco === 'colosso' ? 0.85 : 1); }
  esplode(x: number, z: number, r: number, d: number, k: string, mano = false, braci = false) {
    this.ev.push({ t: 'esplode', x, y: 0.6, z, n: r, k });
    for (const e of [...this.n]) if (!e.morto) { const q = Math.hypot(e.x - x, e.z - z) - NEMICI[e.k].raggio; if (q < r) { this.ferisci(e, d * (q < r * 0.5 ? 1 : 0.65), mano); if (braci) e.brucia = 3; } }
  }
  colpisci(w: Vag, d: number, fuoco: boolean) {
    if (!this.v.includes(w) || this.stato !== 'corsa') return;
    if (this.scudo > 0) { this.ev.push({ t: 'parato', x: w.x, y: 2, z: 0 }); return; }
    if (this.pregio('cuore') && this.dove() === w) d *= 0.5;
    w.hp -= d; w.colpo = 0;
    if (fuoco && w.fuoco <= 0) { w.fuoco = 11; w.spegni = 0; this.ev.push({ t: 'incendio', x: w.x, id: w.id }); }
    if (d > 3) this.ev.push({ t: 'botta', x: w.x, n: d });
    if (w.hp > 0) return;
    const i = this.v.indexOf(w);
    if (w.kind === 'loco') { w.hp = 0; this.stato = 'perso'; this.ev.push({ t: 'perso', x: w.x, y: 2, z: 0 }); return; }
    const via = Math.min(this.p.pass, Math.ceil(this.p.pass / (this.v.length + 1)));
    this.p.pass -= via; this.p.persi += via;
    this.v.splice(i, 1);
    this.ev.push({ t: 'vagonePerso', x: w.x, y: 2, z: 0, id: w.id, k: w.kind, n: via });
    const era = Math.round(this.cap.pos) === i;
    if (this.cap.pos > i || this.cap.pos >= this.v.length) this.cap.pos = Math.max(0, this.cap.pos - 1);
    if (this.cap.a > i || this.cap.a >= this.v.length) this.cap.a = Math.max(0, this.cap.a - 1);
    if (era) { this.cap.stun = 1.3; this.cap.fermo = false; }
    for (const e of this.n) if (e.tgt === w.id) this.nuovoBersaglio(e);
  }
  private nuovoBersaglio(e: Nem) { e.tgt = this.v[Math.floor(this.r() * this.v.length)].id; }
  private bersaglio(e: Nem): Vag { let w = this.v.find((o) => o.id === e.tgt); if (!w) { this.nuovoBersaglio(e); w = this.v.find((o) => o.id === e.tgt)!; } return w; }

  nasce(k: Nemico, x: number, z: number): Nem {
    const d = NEMICI[k], boss = k === 'orso' || k === 'verme' || k === 'nero';
    const hp = d.hp * (boss ? 1 : 1 + this.g * 0.3);
    const e: Nem = { id: this.ids++, k, x, y: d.quota, z, vx: 0, vz: 0, hp, max: hp, lato: Math.sign(z) || 1, tgt: 0, t: this.r() * 1.5, fase: this.r() * 6, brucia: 0, stun: 0, lampo: 0, radici: 0, morto: false };
    this.nuovoBersaglio(e);
    if (boss) { e.modo = 'entra'; e.mt = 0; this.boss = e; this.bossVisto = true; }
    this.n.push(e); this.ev.push({ t: 'nasce', k, id: e.id });
    return e;
  }
  private onda() {
    this.onde++;
    const mix = this.finale ? { lupo: 4, predone: this.p.regione ? 2 : 0, corvo: 2, bomba: this.p.regione ? 1 : 0 } : LINEE[this.p.linea].mix;
    const cresce = this.finale ? 0.5 : 0.75 + 0.5 * Math.min(1, this.t / this.durata);
    let soldi = (4 + this.g * 2.1 + this.g * this.g * 0.16) * this.forza * cresce;
    const mezza = (this.v.length * PASSO) / 2;
    const lato = this.r() < 0.5 ? -1 : 1;
    let c = 0;
    while (soldi > 0.6 && c < 20) {
      const scelte = (Object.entries(mix) as [Nemico, number][]).filter(([k, q]) => q > 0 && NEMICI[k].punti <= Math.max(1.4, soldi + 0.5) && !(k === 'yeti' && this.g < 2) && !(k === 'bomba' && this.g < 1) && !(this.g === 0 && this.onde < 3 && k !== 'lupo'));
      if (!scelte.length) break;
      let q = this.r() * scelte.reduce((a, [, b]) => a + b, 0), k = scelte[0][0];
      for (const [kk, b] of scelte) { q -= b; if (q <= 0) { k = kk; break; } }
      const l = this.r() < 0.7 ? lato : -lato;
      this.nasce(k, this.r() < 0.65 ? -mezza - 14 - this.r() * 6 : mezza + 15 + this.r() * 5, l * (7 + this.r() * (l > 0 ? 2.5 : 6)));
      soldi -= NEMICI[k].punti; c++;
    }
    this.ondaT = (this.finale ? 9.5 : 6.4) - Math.min(1, this.g * 0.08);
  }

  aggiorna(dt: number, c: Comandi) {
    if (this.stato === 'perso') return;
    this.t += dt;
    this.freno = Math.max(0, this.freno - dt); this.frenoCd = Math.max(0, this.frenoCd - dt); this.scudo = Math.max(0, this.scudo - dt);
    this.v.forEach((w, i) => { w.x += (this.posto(i) - w.x) * Math.min(1, dt * 3); w.sparo += dt; w.colpo += dt; w.attivo = Math.max(0, w.attivo - dt); });
    // il capotreno
    const cap = this.cap;
    if (cap.stun > 0) cap.stun -= dt;
    else if (!cap.fermo) {
      const q = dt * 2.5 * (this.pregio('gambe') ? 1.6 : 1), d = cap.a - cap.pos;
      if (Math.abs(d) <= q) { cap.pos = cap.a; cap.fermo = true; } else cap.pos += Math.sign(d) * q;
    }
    if (this.stato === 'arrivo') { this.n = this.n.filter((e) => !e.morto); return; }

    const pronte = this.coda.filter((o) => o.a <= this.t); this.coda = this.coda.filter((o) => o.a > this.t); pronte.forEach((o) => o.f());
    for (const s of [...this.colpi]) { s.t += dt; if (s.t >= s.dur) { this.colpi.splice(this.colpi.indexOf(s), 1); s.fine(); } }

    // onde e arrivo
    this.ondaT -= dt;
    if (this.finale && !this.bossVisto && this.t > 2.5) this.nasce(REGIONI[this.p.regione].boss, this.p.regione === 2 ? -46 : -34, -10);
    if (this.ondaT <= 0 && this.t < this.durata - 5 && (!this.finale || this.t > 9)) this.onda();
    if (!this.finale && this.t >= this.durata && (!this.n.length || this.t > this.durata + 7)) { this.stato = 'arrivo'; this.colpi = []; this.coda = []; this.n.forEach((e) => { this.ev.push({ t: 'fugge', id: e.id }); }); this.n = []; this.ev.push({ t: 'arrivo' }); return; }

    this.vagoni(dt, c);
    for (const e of [...this.n]) if (!e.morto && this.v.length) this.nemico(e, dt);
    this.n = this.n.filter((e) => !e.morto);
  }

  private vagoni(dt: number, c: Comandi) {
    const qui = this.dove();
    for (let i = 0; i < this.v.length; i++) {
      const w = this.v[i], d = VAGONI[w.kind], mano = w === qui, liv = LIV[w.lv - 1];
      w.ult = Math.min(1, w.ult + dt / 40 * this.carica() * (mano ? 1.35 : 1));
      if (w.fuoco > 0) {
        w.fuoco -= dt;
        if (mano) { w.spegni += dt; if (w.spegni > 1.1) { w.fuoco = 0; this.ev.push({ t: 'spento', x: w.x }); } }
        this.colpisci(w, dt * 3.2 * (1 + this.g * 0.06), false);
        if (this.v[i] !== w) { i--; continue; }
      } else if (mano) this.cura(w, w.max * 0.012 * dt);
      if (w.kind === 'cura') for (const o of [this.v[i - 1], w, this.v[i + 1]]) if (o) this.cura(o, dt * (1 + 0.7 * liv) * (mano ? 2.2 : 1));
      w.cd -= dt * (this.v[i - 1]?.kind === 'serra' || this.v[i + 1]?.kind === 'serra' ? 1.3 : 1);
      if (w.cd > 0) continue;
      const len = this.pregio('lenti') ? 1.25 : 1;
      const molt = liv * (this.pregio('polvere') ? 1.2 : 1) * (this.pregio('coda') && i === this.v.length - 1 ? 1.7 : 1) * (mano ? 1.35 : 0.62);
      if (!d.arma) { // da qui il capotreno usa la carabina
        if (!mano) continue;
        const b = this.mira(w, 15 * len, c.mira); if (!b) continue;
        w.cd = 0.24; w.ax = b.x - w.x; w.az = b.z; w.ay = b.y; this.ev.push({ t: 'carabina', x: w.x });
        const e = b.e; this.spara('piombo', w.x, 4.4, 0, b.x, b.y, b.z, 0.1, 0, () => { if (e) this.manuale(e, 6.5 * (1 + this.g * 0.09) * molt); });
        continue;
      }
      const git = d.gittata * len * (mano ? 1.3 : 1);
      const b = this.mira(w, git, mano ? c.mira : null);
      if (!b) { w.cd = 0.08; continue; }
      w.cd = d.ogni / (mano ? 1.7 : 1); w.sparo = 0; w.ax = b.x - w.x; w.az = b.z; w.ay = b.y;
      const danno = d.danno * molt, e = b.e;
      const batti = (o: Nem, q: number) => (mano ? this.manuale(o, q) : this.ferisci(o, q));
      if (w.kind === 'mitra') { this.ev.push({ t: 'mitra', x: w.x, x1: b.x, y1: b.y, z1: b.z }); this.spara('piombo', w.x, 3.4, 0, b.x, b.y, b.z, 0.1, 0, () => { if (e) batti(e, danno); else this.scia(b.x, b.z, 1.2, danno, batti); }); }
      else if (w.kind === 'cannone') {
        const dur = 0.45, x = b.x + (e && !e.modo ? e.vx * dur : 0), z = b.z + (e && !e.modo ? e.vz * dur : 0);
        this.ev.push({ t: 'cannone', x: w.x, x1: x, z1: z });
        this.spara('granata', w.x, 3.6, 0, x, 0.4, z, dur, 2.4, () => this.esplode(x, z, 2.9, danno, 'granata', mano, mano && this.pregio('braci')));
      } else if (w.kind === 'fiamma') {
        this.ev.push({ t: 'fiamma', x: w.x, x1: b.x, y1: b.y, z1: b.z });
        const a = Math.atan2(b.z, b.x - w.x);
        for (const o of this.n) if (!o.morto) {
          const q = Math.hypot(o.x - w.x, o.z) - NEMICI[o.k].raggio; let da = Math.abs(Math.atan2(o.z, o.x - w.x) - a); if (da > Math.PI) da = 2 * Math.PI - da;
          if (q < git && da < 0.42) { batti(o, danno); o.brucia = 2.5; }
        }
      } else if (w.kind === 'tesla') {
        if (!e) { this.ev.push({ t: 'arco', punti: [{ x: w.x, y: 4.6, z: 0 }, b] }); this.scia(b.x, b.z, 2, danno, batti); continue; }
        const punti = [{ x: w.x, y: 4.6, z: 0 }], presi = new Set<Nem>(); let da: Nem | undefined = e, q = danno;
        for (let s = 0; s < 3 + w.lv && da; s++) {
          presi.add(da); punti.push({ x: da.x, y: da.y, z: da.z }); const qua: Nem = da; batti(qua, q); q *= 0.85; if (!qua.modo) qua.stun = Math.max(qua.stun, 0.25);
          da = this.n.filter((o) => !o.morto && !presi.has(o) && !this.nascosto(o) && Math.hypot(o.x - qua.x, o.z - qua.z) < 5.5).sort((m, k) => Math.hypot(m.x - qua.x, m.z - qua.z) - Math.hypot(k.x - qua.x, k.z - qua.z))[0];
        }
        this.ev.push({ t: 'arco', punti });
      } else if (w.kind === 'arpione') {
        const a = Math.atan2(b.z, b.x - w.x), L = git + 2, x1 = w.x + Math.cos(a) * L, z1 = Math.sin(a) * L;
        this.ev.push({ t: 'arpione', x: w.x, x1, z1 });
        this.spara('arpione', w.x, 3.4, 0, x1, 0.6, z1, 0.3, 0, () => {});
        for (const o of [...this.n]) { const lx = o.x - w.x, s = lx * Math.cos(a) + o.z * Math.sin(a), q = Math.abs(-lx * Math.sin(a) + o.z * Math.cos(a)); if (s > 0 && s < L && q < 0.9 + NEMICI[o.k].raggio) this.dopo(0.3 * s / L, () => batti(o, danno * (o.modo || o.k === 'yeti' ? 1.7 : 1))); }
      }
    }
  }
  private manuale(e: Nem, d: number) { if (this.pregio('braci')) e.brucia = Math.max(e.brucia, 2); this.ferisci(e, d, true); }
  private scia(x: number, z: number, r: number, d: number, batti: (o: Nem, q: number) => void) { for (const o of [...this.n]) if (!o.morto && Math.hypot(o.x - x, o.z - z) < r + NEMICI[o.k].raggio) batti(o, d); }
  private mira(w: Vag, git: number, m: { x: number; z: number } | null): { x: number; y: number; z: number; e?: Nem } | null {
    const vivi = this.n.filter((e) => !e.morto && !this.nascosto(e) && e.modo !== 'entra');
    const dist = (e: Nem) => Math.hypot(e.x - w.x, e.z) - NEMICI[e.k].raggio;
    if (m) {
      const e = vivi.filter((o) => Math.hypot(o.x - m.x, o.z - m.z) < 2.6 + NEMICI[o.k].raggio && dist(o) < git).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - NEMICI[a.k].raggio - Math.hypot(b.x - m.x, b.z - m.z) + NEMICI[b.k].raggio)[0];
      if (e) return { x: e.x, y: e.y, z: e.z, e };
      const q = Math.hypot(m.x - w.x, m.z), k = Math.min(1, git / (q || 1));
      return { x: w.x + (m.x - w.x) * k, y: 0.5, z: m.z * k };
    }
    const e = vivi.filter((o) => dist(o) < git).sort((a, b) => dist(a) - dist(b))[0];
    return e ? { x: e.x, y: e.y, z: e.z, e } : null;
  }

  private nemico(e: Nem, dt: number) {
    e.lampo = Math.max(0, e.lampo - dt); e.fase += dt;
    if (e.brucia > 0) { e.brucia -= dt; const q = (e.modo ? 14 : 8) * (1 + this.g * 0.1) * dt, l = e.lampo; this.ferisci(e, q); e.lampo = l; if (e.morto) return; }
    if (e.modo) return this.capo(e, dt);
    if (e.radici > 0) { e.radici -= dt; e.vx = e.vz = 0; return; }
    if (e.stun > 0) { e.stun -= dt; e.x += e.vx * dt; e.z += e.vz * dt; const f = Math.exp(-dt * 2.2); e.vx *= f; e.vz *= f; e.z = Math.max(-18, Math.min(18, e.z)); return; }
    const w = this.bersaglio(e), d = NEMICI[e.k], danno = d.danno * (1 + this.g * 0.11);
    let tx = w.x, tz = 0, vel = 9;
    if (e.k === 'lupo') { tz = e.lato * 2.5; tx += ((e.id % 5) - 2) * 0.9; vel = 9.5; }
    else if (e.k === 'predone') { tz = e.lato * (7 + (e.id % 3)); tx += Math.sin(e.fase * 0.7) * 3; vel = 8.5; }
    else if (e.k === 'bomba') { tz = e.lato * 1.6; vel = 6.3; if (Math.abs(e.x - w.x) > 4) tz = e.lato * 6; }
    else if (e.k === 'yeti') { tz = e.lato * 6.5; vel = 7; }
    else if (e.k === 'corvo') { tz = Math.sin(e.fase * 1.1) * 7; tx += Math.cos(e.fase * 1.1) * 5; vel = 10; }
    e.t -= dt;
    if (e.k === 'corvo') {
      if (e.t < 0) { e.t = 3.4 + this.r(); e.da = 0; }
      if (e.da !== undefined) { // la picchiata
        e.da += dt; const f = e.da / 0.9; tx = w.x; tz = 0; vel = 17; e.y = 5 - Math.sin(Math.min(1, f) * Math.PI) * 2;
        if (f > 0.5 && !e.fatto && Math.abs(e.x - w.x) < 3.5) { e.fatto = true; this.colpisci(w, danno, false); }
        if (f >= 1) { e.da = undefined; e.fatto = false; e.y = 5; }
      }
    }
    const dx = tx - e.x, dz = tz - e.z, q = Math.hypot(dx, dz), v = Math.min(vel, q * 3.2);
    const m = Math.min(1, dt * 4);
    e.vx += ((q ? dx / q : 0) * v - e.vx) * m; e.vz += ((q ? dz / q : 0) * v - e.vz) * m;
    for (const o of this.n) if (o !== e && !o.modo && o.k === e.k) { const ax = e.x - o.x, az = e.z - o.z, s = Math.hypot(ax, az); if (s < 1.5 && s > 0.01) { e.vx += ax / s * dt * 16; e.vz += az / s * dt * 10; } }
    e.x += e.vx * dt; e.z += e.vz * dt;
    if (e.k !== 'corvo' && Math.abs(e.z) < 2) e.z = 2 * e.lato;
    const vicino = q < 1.6;
    if (e.k === 'lupo' && vicino && e.t < 0) { e.t = 1.05; this.ev.push({ t: 'morso', id: e.id, x: e.x, z: e.z }); this.colpisci(w, danno, false); }
    if (e.k === 'predone' && q < 6 && e.t < 0) { e.t = 1.9; this.ev.push({ t: 'sparoPredone', id: e.id, x: e.x, y: 1.6, z: e.z }); this.spara('nemico', e.x, 1.6, e.z, w.x, 1.8, 0, 0.35, 0, () => this.colpisci(w, danno, false)); }
    if (e.k === 'bomba' && Math.abs(e.z) < 2.6 && Math.abs(e.x - w.x) < 2.2) { e.morto = true; this.ev.push({ t: 'morto', k: 'bomba', x: e.x, y: e.y, z: e.z, id: e.id }); this.esplode(e.x, e.z, 4, 30, 'barili'); this.colpisci(w, danno, true); }
    if (e.k === 'yeti' && q < 5 && e.t < 0) { e.t = 3.8; this.ev.push({ t: 'lancio', id: e.id }); const x = e.x, z = e.z; this.dopo(0.45, () => { if (e.morto || !this.v.length) return; const o = this.bersaglio(e); this.spara('masso', x, 4, z, o.x, 2, 0, 0.75, 3, () => { this.ev.push({ t: 'massoRotto', x: o.x, y: 2, z: 0 }); this.colpisci(o, danno, false); }); }); }
  }

  private capo(e: Nem, dt: number) {
    e.mt! += dt; const mt = e.mt!, fretta = e.hp < e.max * 0.45 ? 0.72 : 1, R = this.p.regione;
    const lon = e.k === 'nero' ? -9.5 : e.k === 'orso' ? -7.5 : 8 * e.lato * -1;
    const verso = (x: number, z: number, k: number) => { const m = 1 - Math.exp(-dt * k); e.vx = (x - e.x) * m / dt; e.vz = (z - e.z) * m / dt; e.x += (x - e.x) * m; e.z += (z - e.z) * m; };
    const danno = NEMICI[e.k].danno;
    if (e.modo === 'entra') { verso(0, lon, 1.6); if (mt > 2.6) { e.modo = 'corre'; e.mt = 0; this.ev.push({ t: 'ruggito', k: e.k, x: e.x, y: e.y, z: e.z }); } return; }
    if (e.modo === 'stordito') { verso(e.x, lon * 1.15, 2); if (mt > (e.durata ?? 2.8)) { e.modo = 'corre'; e.mt = 0; } return; }
    if (e.modo === 'corre') {
      verso(Math.sin(e.fase * 0.45) * Math.min(9, this.v.length * 1.8), lon, 1.4);
      if (mt > 3.1 * fretta) {
        const a = e.k === 'orso' ? ['zampa', 'zampa', 'urlo', 'massi'] : e.k === 'verme' ? ['balzo', 'balzo', 'sputo'] : ['bordata', 'bordata', 'rinforzi', 'sperone'];
        let atk = a[Math.floor(this.r() * a.length)]; if (atk === 'urlo' || atk === 'rinforzi') if (this.n.length > 6) atk = a[0];
        e.atk = atk; e.modo = 'carica'; e.mt = 0; e.rotto = 0; e.fatto = false;
        const quanti = { zampa: 1, balzo: 1, massi: 2, sputo: 3, bordata: 3, sperone: 1 }[atk] ?? 0;
        const ord = [...this.v].sort(() => this.r() - 0.5);
        if (quanti === 1 && this.v.length > 1 && ord[0].kind === 'loco' && this.r() < 0.7) ord.push(ord.shift()!);
        e.mirati = ord.slice(0, quanti).map((w) => w.id);
        e.durata = ({ zampa: 2, balzo: 2.3, urlo: 1.5, rinforzi: 1.5 }[atk] ?? 2.1) * (fretta < 1 ? 0.88 : 1);
        this.ev.push({ t: 'minaccia', k: atk, n: quanti });
      }
      return;
    }
    const mir = (e.mirati ?? []).map((id) => this.v.find((w) => w.id === id)).filter((w): w is Vag => !!w);
    if (e.modo === 'carica') {
      const w = mir[0];
      if (e.atk === 'zampa' && w) verso(w.x, -5.2, 2.6); else if (e.atk === 'balzo' && w) verso(w.x, e.z, 3); else if (e.atk === 'sperone' && w) verso(w.x, -8.5, 1.6); else verso(e.x, lon, 1);
      if (mt < e.durata!) return;
      if (e.atk === 'urlo' || e.atk === 'rinforzi') {
        this.ev.push({ t: 'ruggito', k: e.k, x: e.x, y: e.y, z: e.z });
        const mez = this.v.length * PASSO / 2 + 13;
        for (let i = 0; i < 3 + R; i++) this.nasce(e.atk === 'urlo' ? 'lupo' : i % 3 === 0 ? 'bomba' : 'predone', (i % 2 ? 1 : -1) * mez, (i % 2 ? -1 : 1) * 9);
        e.modo = 'corre'; e.mt = 0; return;
      }
      if (this.freno > 0) { // la frenata al momento giusto fa mancare il colpo
        if (e.atk === 'balzo') { e.lato *= -1; }
        this.stordisci(e, 'SCHIVATO!'); for (const o of this.v) o.ult = Math.min(1, o.ult + 0.12); return;
      }
      e.modo = 'colpo'; e.mt = 0; e.da = e.z; this.ev.push({ t: 'attacco', k: e.atk, x: e.x, y: e.y, z: e.z, n: mir.length });
      if (e.atk !== 'zampa' && e.atk !== 'balzo') mir.forEach((w, i) => this.dopo(i * 0.18, () => {
        const k = e.atk === 'massi' ? 'masso' : e.atk === 'sputo' ? 'gelo' : 'nemicoCannone';
        this.spara(k, e.x + (i - 1) * 3, e.y + 1, e.z, w.x, 2, 0, 0.55, e.atk === 'massi' ? 4 : 1.2, () => { this.ev.push({ t: 'esplode', x: w.x, y: 2, z: 0, n: 3, k }); this.colpisci(w, danno * (mir.length > 1 ? 0.55 : 1.05), k === 'nemicoCannone'); });
      }));
      return;
    }
    // colpo
    const dur = e.atk === 'balzo' ? 1.5 : e.atk === 'zampa' ? 0.75 : 0.9, f = mt / dur;
    if (e.atk === 'balzo') { e.z = e.da! * (1 - 2 * Math.min(1, f)); e.y = 3.5 + Math.sin(Math.min(1, f) * Math.PI) * 5; }
    if (!e.fatto && f > 0.5 && (e.atk === 'balzo' || e.atk === 'zampa')) { e.fatto = true; if (mir[0]) { this.ev.push({ t: 'schianto', x: mir[0].x, y: 2.5, z: 0, k: e.atk }); this.colpisci(mir[0], danno, false); } }
    if (f >= 1) { if (e.atk === 'balzo') { e.lato *= -1; e.y = 3.5; } e.modo = 'corre'; e.mt = 0; e.mirati = []; }
  }

  /** Riporta vagoni e vita nella partita salvata. */
  chiudi(): number {
    this.p.vagoni = this.v.map((w) => ({ kind: w.kind, lv: w.lv, hp: Math.max(1, Math.round(w.hp)) }));
    this.p.rottami = Math.round(this.p.rottami);
    const su = this.finale ? 20 : LINEE[this.p.linea].pass; this.p.pass += su;
    return su;
  }
}
