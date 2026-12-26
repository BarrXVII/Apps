import * as T from 'three';
import { R, mondo, strato, CASA, MOBILE, IO, NEMICO, FORI, v3 } from './fisica';
import { Corpo, type Posa } from './rig';
import { EFFETTO, RIPRESA, sbilancia, type Punto } from './bersagli';
import { ARCO, DEF, DIV, LX, LZ, type Casa, type Cosa } from './casa';
import type { Effetti } from './fx';
import type { Sangue, Tinta } from './sangue';
import { suono } from './audio';
import { NEMICI, type DatiNemico, type Mossa, type Specie } from './dati';
import type { Texture } from './tex';
import { TIPI, type IdTipo } from './arcade';
import { FERRI, battiti, dannoSparo, litri, polso, pressione, type IdFerro } from './ferri';
import { vestito, type Look } from './gente';

export interface Gioco {
  casa: Casa; fx: Effetti; sangue: Sangue; /** un arto è partito */ mozzato(n: Nemico, zona: Zona): void; io: T.Vector3; tex: Texture; scena: T.Scene;
  /** tutti quelli in scena; `turno`: solo un paio alla volta possono menare */
  nemici: Nemico[]; turno(n: Nemico): boolean; strike(n: Nemico): void;
  prendoColpo(danno: number, da: T.Vector3, spinta: number, chi?: Nemico): 'parato' | 'contro' | 'preso' | 'niente';
  /** come si sta muovendo il giocatore */ passoIo: T.Vector3; trema(k: number): void; gravita(sec: number, k: number): void; buio(k: number, sec: number): void; morto(n: Nemico): void; /** hai menato uno del paese */ offeso(n: Nemico): void; impatto(n: Nemico, vel: number): void;
}
type Stato = 'entra' | 'insegue' | 'prepara' | 'colpisce' | 'riprende' | 'stordito' | 'terra' | 'rialza' | 'mossa' | 'ko' | 'calmo' | 'fugge';
const S = Math.sin, PI = Math.PI;
const VERSO: Record<Specie, () => void> = { fantasma: () => suono.urlo(), ladro: () => suono.gemito(150), bigfoot: () => suono.ruggito(), alieno: () => suono.bip(), diavolo: () => suono.ruggito(), gente: () => suono.gemito(180) };
const SANGUE: Record<Specie, number> = { fantasma: 0x6ff0de, ladro: 0x9c0806, bigfoot: 0x860806, alieno: 0x3fd02c, diavolo: 0xd62a04, gente: 0x9c0806 };
const TINTE: Record<Specie, Tinta> = { fantasma: { sangue: 0x6ff0de, carne: 0x2f9aa0, osso: 0xd8fff8, luce: 0.5 }, ladro: { sangue: 0x9c0806, carne: 0xa81a14, osso: 0xe4d8bc, luce: 0 }, bigfoot: { sangue: 0x860806, carne: 0x98140f, osso: 0xe0d2b0, luce: 0 }, alieno: { sangue: 0x3fd02c, carne: 0x2f8a34, osso: 0xb8d8c0, luce: 0.25 }, diavolo: { sangue: 0xd62a04, carne: 0x7a0e04, osso: 0x2a2020, luce: 0.35 }, gente: { sangue: 0x9c0806, carne: 0xa81a14, osso: 0xe4d8bc, luce: 0 } };
const TINTA_BAMBOLA: Tinta = { sangue: 0x2c0608, carne: 0x5a1a18, osso: 0xe8dcc8, luce: 0 };
export type Zona = 'testa' | 'busto' | 'braccioL' | 'braccioR' | 'gambaL' | 'gambaR';
export const ZONA = (o: number): Zona => (o === 2 ? 'testa' : o < 2 ? 'busto' : o < 6 ? 'braccioL' : o < 9 ? 'braccioR' : o < 11 ? 'gambaL' : 'gambaR');
/** Quanta vita (in frazione) deve portarsi via una zona prima di cedere. */
const TENUTA: Record<Zona, number> = { testa: 0.55, busto: 9, braccioL: 0.3, braccioR: 0.3, gambaL: 0.36, gambaR: 0.36 };

/** Da quando ci sono combinazioni, calci e prese, i nemici reggono di più. Il fantasma è il primo e resta morbido. */
const TEMPRA = (s: Specie) => (s === 'fantasma' ? 1.5 : 2.1);
/** Quanto reggono tutti, secondo la difficoltà scelta. */
export const DURO = { vita: 1 };
/** Lo stesso gioco visto da chi ce l'ha con un altro: `io` diventa lui, e le botte le prende lui. */
const contro = (g: Gioco, t: Nemico): Gioco => Object.create(g, { io: { get: () => t.pos }, turno: { value: () => true }, prendoColpo: { value: (d: number, da: T.Vector3, sp: number) => { if (!t.colpibile) return 'niente'; const v = t.pos.clone().sub(da).setY(0).normalize(); t.subisci(d * 1.3, v, { vola: sp > 6 ? 3.4 : 0, su: 1.4, osso: Math.random() < 0.4 ? 2 : 1, spinta: sp * 0.6, piega: true, impulso: 40 }); suono.pugno(); g.fx.schegge(t.centro(), 5, 0xffe2a0, { luce: true, v: 3, dir: v, s: 0.026, vita: 0.3 }); return 'preso'; } } }) as Gioco;
export class Nemico {
  /** sta con te; `nemico`: con chi se la prende, se non sei tu; `guardia`: carabiniere */ alleato = false; nemico: Nemico | null = null; guardia = false; nome?: string; private base: Gioco;
  punta(t: Nemico | null) { if (t === this.nemico) return; this.nemico = t; this.g = t ? contro(this.base, t) : this.base; if (t && this.alleato && this.stato === 'calmo') this.passa('insegue'); }
  d: DatiNemico; corpo: Corpo; caps: R.RigidBody; vita: number; max: number; stato: Stato = 'entra'; t = 0; yaw = 0; fase = Math.random() * 6; pos = new T.Vector3();
  private attesa = new Map<Mossa, number>(); private pausa = 1; private mossa: Mossa | null = null; private fatto = false; private combo = 0; private lato = Math.random() < 0.5 ? 1 : -1; private fermo = 0; private vel = new T.Vector3(); private preda: Cosa[] = []; private urtoT = 0;
  lento = 0; opaco = 1; invulnerabile = false; botte = 0; private lancioVel = new T.Vector3(); danno: number; private mira = new T.Vector3(); private molla = 0; private tremito = 0;
  constructor(public specie: Specie, public g: Gioco, x: number, z: number, public variante: number, dur: number, private entrata: string, public ritardo = 0, public tipo?: IdTipo, o: { look?: Look; chi?: string; casaMia?: [number, number, number] } = {}) {
    this.base = g; this.chi = o.chi; if (o.casaMia) { this.ostile = false; this.stato = 'calmo'; this.casaMia = o.casaMia; this.yaw = o.casaMia[2]; }
    this.d = tipo ? { ...NEMICI.gente, ...TIPI[tipo] } : NEMICI[specie]; this.voceF = tipo ? (TIPI[tipo].capo ? 90 : 120 + Math.random() * 110) : 0; this.grosso = specie === 'bigfoot' || specie === 'diavolo' || !!(tipo && TIPI[tipo].capo); this.max = this.vita = Math.round(this.d.vita * dur * TEMPRA(specie) * DURO.vita); this.danno = this.d.danno * Math.sqrt(dur) * (specie === 'fantasma' ? 1.1 : 1.35);
    this.corpo = new Corpo(specie, g.tex, this.d.massa, variante, o.look ?? (tipo && vestito(tipo))); g.scena.add(this.corpo.radice);
    const s = this.corpo.t.s; this.caps = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, 0.86 * s, z).lockRotations().setLinearDamping(0));
    mondo.createCollider(R.ColliderDesc.capsule(0.5 * s, 0.3 * s).setMass(this.d.massa).setFriction(0).setCollisionGroups(strato(NEMICO, CASA | NEMICO | IO | FORI | (specie === 'fantasma' ? 0 : MOBILE))), this.caps);
    this.pos.set(x, 0, z); for (const [m, a] of this.d.mosse) this.attesa.set(m, a * (0.35 + Math.random() * 0.4));
    if (specie === 'fantasma' || entrata === 'camino') this.invulnerabile = true;
    if (entrata === 'raggio' || specie === 'fantasma') this.opaco = 0; this.corpo.radice.visible = false;
  }
  private voceF = 0; grosso = false; private incastro = 0; private investiti = new Set<Nemico>();
  /** Paesani: finché non li tocchi si fanno i fatti loro. */
  chi?: string; ostile = true; fuga = 0; brucia = 0; casaMia?: [number, number, number]; private meta: T.Vector3 | null = null; private sosta = Math.random() * 3; private parla = 0;
  saluta() { this.parla = 2.5; }
  arrabbia() { if (this.ostile) return; this.ostile = true; this.pausa = 0.5; if (this.stato === 'calmo' || this.stato === 'fugge') this.passa('insegue'); }
  scappa(s = 7) { if (this.ostile) return; this.fuga = s; this.meta = null; if (this.stato === 'calmo') this.passa('fugge'); }
  get vivo() { return this.vita > 0; }
  get inPiedi() { return this.vivo && !this.corpo.floscio && !this.invulnerabile && this.ritardo <= 0 && this.stato !== 'entra'; }
  get colpibile() { return this.vivo && !this.invulnerabile && this.ritardo <= 0; }
  get terra() { return this.stato === 'terra' || this.stato === 'ko'; }
  centro(v = new T.Vector3()) { return this.corpo.centro(v); }
  private passa(s: Stato) { if (s === 'insegue' && !this.ostile && !(this.alleato && this.nemico)) s = this.fuga > 0 ? 'fugge' : 'calmo'; this.stato = s; this.t = 0; this.fatto = false; }

  // ---------- ferite ----------
  /** 0 = intera, 1 = distrutta. Le gambe fanno zoppicare, le braccia penzolano. */
  ferite: Record<Zona, number> = { testa: 0, busto: 0, braccioL: 0, braccioR: 0, gambaL: 0, gambaR: 0 }; perde = 0; private goccia = 0; private scia = new T.Vector3(); private pozze = 0; private inGinocchio = false;
  get tinta() { return this.tipo === 'bambola' ? TINTA_BAMBOLA : TINTE[this.specie]; }
  get striscia() { return this.specie !== 'fantasma' && [9, 10, 11, 12].some((o) => !this.corpo.attaccato(o)); }
  private fuori(l: 'L' | 'R') { return this.ferite[l === 'L' ? 'braccioL' : 'braccioR'] >= 0.7 || !this.corpo.attaccato(l === 'L' ? 4 : 7) || !this.corpo.attaccato(l === 'L' ? 3 : 6); }
  get mancanti() { return this.corpo.tagliati.size; }
  private ferisci(osso: number, danno: number, dir: T.Vector3, o: { taglia?: boolean; forte?: boolean; punto?: T.Vector3 }) {
    const c = this.corpo, z = ZONA(osso), t = this.tinta, S0 = this.g.sangue; if (!c.attaccato(osso)) return;
    const f = (danno / (this.max * TENUTA[z])) * (o.taglia ? 1.8 : 1), prima = this.ferite[z]; this.ferite[z] += f; this.perde += Math.min(0.02, (danno / this.max) * (o.taglia ? 0.09 : 0.035));
    const p = o.punto ?? c.posto(osso), indietro = dir.clone().multiplyScalar(-0.35);
    if (S0.pieno) {
      const n = Math.round((o.forte ? 74 : 22) * (o.taglia ? 1.5 : 1)); S0.schizza(p, n, t.sangue, { dir, v: o.forte ? 6 : 3.2, su: o.forte ? 1.6 : 0.9, r: o.forte ? 0.026 : 0.018 }); S0.schizza(p, Math.round(n * 0.3), t.sangue, { dir: indietro, v: 2.4, r: 0.014 });
      c.tinge(osso, p, (o.forte ? 0.2 : 0.11) * c.t.s, t.sangue); if (o.forte || o.taglia || (prima < 0.45 && this.ferite[z] >= 0.45)) { c.squarcia(osso, dir, t); suono.carne(); }
      if ((this.ferite[z] >= 1 && (o.taglia || o.forte || !this.vivo)) || this.ferite[z] >= 1.7 || (!this.vivo && (o.forte || Math.random() < 0.5))) { const q = z === 'testa' ? 2 : z === 'busto' ? 0 : osso; if (q) this.amputa(q, dir, o.forte ? 6 : 3.5, !o.taglia && (o.forte || Math.random() < 0.5)); else if (!this.vivo) this.smembra(1, dir, 5); }
    }
    if (!this.vivo || c.floscio) return;
    if (z.startsWith('gamba') && this.ferite[z] >= 0.5 && prima < 0.5 && this.specie !== 'fantasma') { this.liberaPreda(); this.inGinocchio = true; this.passa('stordito'); this.t = -0.7; }
    if (z === 'braccioR' && this.fuori('R')) this.disarma(dir);
  }
  /** Gli cade quello che ha in mano. */
  private disarma(dir: T.Vector3) { const a = this.corpo.extra.arma; if (!a || !a.visible) return; a.visible = false; const p = this.corpo.puntoOsso('maR'); suono.tonfo(0.6); this.g.fx.schegge(p, 5, 0x9a9a9c, { v: 2.5, dir, s: 0.05 }); }
  /** Stacca un arto. La testa può anche andare in poltiglia. */
  amputa(osso: number, dir: T.Vector3, forza: number, poltiglia = false) {
    const c = this.corpo, t = this.tinta, z = ZONA(osso), S0 = this.g.sangue; if (!S0.pieno || !c.attaccato(osso)) return false; const p = c.posto(osso), era = this.vivo;
    const v = dir.clone().setY(osso === 1 ? 0.2 : 0).normalize().multiplyScalar(forza * (0.6 + Math.random() * 0.5)).add(new T.Vector3((Math.random() - 0.5) * 2.5, 0, (Math.random() - 0.5) * 2.5)), testa = osso === 2;
    if (!(testa && poltiglia ? c.spappola(osso, t) : c.stacca(osso, v, 2.2 + Math.random() * 2.4, t))) return false;
    suono.osso(); suono.carne(); if (osso === 1) { S0.schizza(p, 160, t.sangue, { v: 4.5, su: 2.6, r: 0.034, apri: 1 }); S0.brandelli(p, 30, t.carne, t.osso, { v: 3.6, r: 0.055 * c.t.s }); S0.pozza(p.x, p.z, 1.1, t.sangue); } S0.schizza(p, 85, t.sangue, { dir, v: 5.5, su: 2.2, r: 0.026, apri: 0.8 }); S0.brandelli(p, testa && poltiglia ? 22 : 7, t.carne, t.osso, { dir, v: testa && poltiglia ? 5 : 3.4, r: 0.04 * c.t.s });
    S0.getto(() => (this.sparito ? null : c.bocca(osso)), testa ? 6 : 5, t.sangue, testa ? 3.6 : 2.6); if (!(testa && poltiglia)) S0.getto(() => (this.sparito ? null : { p: c.ossa[osso].getWorldPosition(new T.Vector3()), d: new T.Vector3(0, testa ? -1 : 1, 0).transformDirection(c.ossa[osso].matrixWorld) }), 2.2, t.sangue, 1.6);
    this.ferite[z] = Math.max(1, this.ferite[z]); this.perde += 0.012; this.g.mozzato(this, z); if (osso >= 6 && osso <= 7) this.corpo.extra.arma?.traverse((o) => { o.castShadow = true; });
    if (testa || osso === 1) this.sofferto(99999); else if (era) { this.sofferto(this.max * 0.12); if (this.vivo && z.startsWith('gamba') && this.specie !== 'fantasma') { this.liberaPreda(); this.crolla(dir.clone().multiplyScalar(1.6), 0.6); } } return true;
  }
  smembra(n: number, dir: T.Vector3, forza: number) { const l = [3, 4, 6, 7, 9, 10, 11, 12, 2].filter((o) => this.corpo.attaccato(o)).sort(() => Math.random() - 0.5); for (const o of l.slice(0, n)) this.amputa(o, dir, forza, Math.random() < 0.4); }
  /** Anche da morto si può continuare. */
  scempio(osso: number, dir: T.Vector3, o: { taglia?: boolean; forte?: boolean }) { const p = this.corpo.posto(osso); this.corpo.spingi(dir.clone().multiplyScalar(o.forte ? 5 : 1.8), o.forte ? 3 : 1.2, osso); this.ferisci(osso, this.max * (o.forte ? 0.5 : 0.12), dir, { ...o, punto: p }); }
  dissangua(k: number) { this.perde += k; }
  // ---------- pallottole ----------
  /** Litri che ha in corpo, battito e pressione: i buchi spruzzano a ogni pulsazione finché ce n'è. */
  private sangue = 0; private cuore = Math.random(); private pres = 1; private fermoCuore = 1; private falla: (() => { p: T.Vector3; d: T.Vector3 } | null) | null = null; private tFalla = 0;
  get pieno() { return this.sangue ? Math.max(0, this.sangue / litri(this.d.massa)) : 1; }
  private circola(dt: number) {
    if (!this.sangue || dt <= 0) return; const p = this.pieno; this.cuore += (battiti(p) / 60) * dt; if (!this.vivo) this.fermoCuore = Math.max(0, this.fermoCuore - dt / 3.2); this.pres = pressione(p, this.cuore) * this.fermoCuore * (this.vivo ? 1 : 0.85); this.tFalla = Math.max(0, this.tFalla - dt);
    void polso; if (this.vivo && p < 0.6 && !this.corpo.floscio && !this.preso && !this.grosso && Math.random() < dt * 0.9) this.crolla(this.vel.clone().multiplyScalar(0.6), 0.2);
  }
  /** Vena aperta che segue l'arto: `r` raggio del buco. */
  private vena(da: () => { p: T.Vector3; d: T.Vector3 } | null, r: number) {
    this.sangue ||= litri(this.d.massa); const tot = litri(this.d.massa);
    this.g.sangue.apri(() => (this.sparito ? null : da()), () => this.pres, r, this.tinta.sangue, (l) => { this.sangue = Math.max(0, this.sangue - l); if (this.vivo) this.sofferto((l / tot) * this.max * (this.grosso ? 0.6 : 1.1) * (this.ostile ? 1 : 0.6)); });
  }
  /** Un proiettile che entra in `p` nell'osso `o`. Restituisce vero se ha passato il corpo da parte a parte. */
  sparato(id: IdFerro, o: number, p: T.Vector3, dir: T.Vector3, dist: number, buchi = true) {
    const F = FERRI[id], c = this.corpo, S0 = this.g.sangue, t = this.tinta, s = c.t.s, testa = o === 2, era = this.vivo, dietro = c.trafitto(p.clone().addScaledVector(dir, 0.9), dir.clone().negate()), esce = !!dietro && dietro.o === o;
    if (S0.pieno && buchi) {
      const r = F.foro * (testa ? 1.6 : 1.3); this.vena(c.foro(o, p, dir.clone().negate(), 0.016 * s + F.foro * 1.6, t) ?? (() => null), r * 0.62);
      if (esce && F.palle === 1) { const q = dietro!.p; this.vena(c.foro(o, q, dir, 0.03 * s + F.foro * 3, t) ?? (() => null), r * 1.05); S0.schizza(q, F.sfascia ? 90 : 42, t.sangue, { dir, v: F.sfascia ? 8 : 5.5, su: 0.7, r: 0.02, apri: 0.45 }); S0.brandelli(q, F.sfascia ? 9 : 3, t.carne, t.osso, { v: 3.6, r: 0.026 }); c.tinge(o, q, 0.13 * s, t.sangue); }
    }
    if (S0.pieno) { S0.schizza(p, 12, t.sangue, { dir: dir.clone().negate(), v: 2.6, su: 0.6, r: 0.014, apri: 0.6 }); c.tinge(o, p, 0.075 * s, t.sangue); }
    const v0 = dir.clone(); if (c.floscio) c.urta(o, p, v0.multiplyScalar(F.spinta * 2.4)); if (testa && Math.random() < 0.5) this.g.fx.schegge(p, 5, t.osso, { v: 3.5, dir, s: 0.03 });
    const z = ZONA(o), f = dannoSparo(id, dist, testa) * (testa ? 0.8 : 0.6) * (this.grosso ? 1.4 : 1); this.falla = c.attaccato(o) ? () => ({ p: c.posto(o), d: dir }) : null; this.tFalla = 5;
    if (!era) { if (S0.pieno) { this.ferite[z] += F.sfascia ? 0.22 : 0.1; if (z !== 'busto' && this.ferite[z] > 1.4 && F.sfascia) this.amputa(testa ? 2 : o, dir, 5, testa); } return esce; }
    if (!this.colpibile) return esce; this.subisci(f, dir, { vola: F.sfascia && f > 90 && !this.grosso && Math.random() < 0.5 ? 2.6 : 0, su: 0.9, osso: o, punto: p, cade: Math.min(3.6, F.spinta * 0.9 + 0.5), piega: true, impulso: F.spinta * 9 });
    if (S0.pieno && F.sfascia && z !== 'busto' && c.attaccato(o)) { this.ferite[z] += F.palle > 1 ? 0.16 * Math.max(0, 1 - dist / 5) : 0.6; if (this.ferite[z] >= 1) this.amputa(testa ? 2 : o, dir, 5.5, testa); }
    if (!this.vivo && c.floscio && era) c.urta(o, p, dir.clone().multiplyScalar(F.spinta * 5)); return esce;
  }
  /** Porta la mano dove gli esce il sangue, se in quel momento non sta menando. */
  private tappa() {
    if (this.tFalla <= 0 || !this.falla || this.corpo.floscio || ['prepara', 'colpisce', 'mossa', 'rialza'].includes(this.stato) || this.striscia) return; const q = this.falla(); if (!q) return; const c = this.corpo, y = q.p.y - this.pos.y; if (y < 0.45 * c.t.s) return;
    const D = new T.Vector3(Math.cos(this.yaw), 0, -S(this.yaw)), F = new T.Vector3(S(this.yaw), 0, Math.cos(this.yaw)), l = q.p.clone().sub(this.pos).dot(D); let br: 3 | 6 = l > 0 ? 6 : 3; if (this.fuori(br === 3 ? 'L' : 'R')) br = br === 3 ? 6 : 3; if (this.fuori(br === 3 ? 'L' : 'R')) return;
    c.raggiungi(br, q.p.clone().addScaledVector(F, 0.13 * c.t.s), D.multiplyScalar(br === 3 ? 0.7 : -0.7).addScaledVector(F, 0.2).add(new T.Vector3(0, -1, 0)));
  }
  private crolla(vel: T.Vector3, su: number) { if (this.corpo.floscio || (this.preso && this.vivo)) return; this.preso = null; this.corpo.affloscia(vel, su); this.lancioVel.copy(vel); this.caps.setEnabled(false); this.passa(this.vivo ? 'terra' : 'ko'); this.urtoT = 0.3; }
  private sanguina(dt: number) {
    if (this.perde <= 0 || dt <= 0) return; const c = this.corpo, t = this.tinta, S0 = this.g.sangue, corre = this.stato === 'ko' ? 0 : 1; if (this.vivo) this.sofferto(this.max * this.perde * (this.grosso ? 0.2 : 0.4) * dt * (this.ostile ? 1 : 0.5)); this.perde *= Math.exp(-0.09 * dt);
    if (this.perde < 0.004 || !corre) return; const p = c.centro(); this.goccia -= dt * (0.5 + this.perde * 40);
    if (this.goccia <= 0) { this.goccia = 0.3 + Math.random() * 0.4; let z: Zona = 'busto'; for (const k in this.ferite) if (this.ferite[k as Zona] > this.ferite[z]) z = k as Zona; const o = { testa: 2, busto: 0, braccioL: 4, braccioR: 7, gambaL: 10, gambaR: 12 }[z]; const q = c.attaccato(o) ? c.posto(o) : p; S0.schizza(q, 2, t.sangue, { v: 0.5, su: 0, r: 0.016 }); }
    if (this.striscia && !c.floscio && p.distanceTo(this.scia) > 0.24) { this.scia.copy(p); S0.macchiaTerra(this.pos.x - S(this.yaw) * 0.45, this.pos.z - Math.cos(this.yaw) * 0.45, 0.13 + Math.random() * 0.08, new T.Color(t.sangue).multiplyScalar(0.6)); }
  }

  // ---------- prendere botte ----------
  subisci(danno: number, dir: T.Vector3, o: { vola: number; su?: number; osso?: number; taglia?: boolean; forte?: boolean; punto?: T.Vector3; spinta?: number; piega?: boolean; /** a che velocità cade se ci resta secco */ cade?: number; /** quantità di moto del colpo, N·s */ impulso?: number; dove?: Punto }) {
    if (!this.colpibile) return false; if (o.piega && this.grinta > 0 && !this.corpo.floscio) o = { ...o, vola: 0 }; const osso = o.osso != null && this.corpo.attaccato(o.osso) ? o.osso : [1, 1, 0, 2, 4, 7, 9, 12].filter((x) => this.corpo.attaccato(x))[(Math.random() * 6) | 0] ?? 1; const dove: Punto = o.dove ?? (o.punto ? this.corpo.punto(osso, o.punto) : osso === 2 ? 'testa' : osso < 2 ? 'petto' : osso < 9 ? 'braccio' : 'coscia'); danno *= EFFETTO[dove].male * (osso === 2 ? 1.2 : 1);
    const J = o.impulso ?? 16 + danno * 0.7; if (!this.corpo.floscio) { this.squilibrio += sbilancia(J, this.d.massa, dove) * (this.zoppo > 0.4 ? 1.35 : 1) * (this.grinta > 0 ? 0.35 : 1); if (this.squilibrio > 1 && !o.vola && !this.preso && this.specie !== 'fantasma') { this.squilibrio = 0; o = { ...o, vola: Math.min(5, 1.6 + (J / this.d.massa) * 2.4), su: 0.5 }; } } if (this.chi) this.g.offeso(this);
    if (this.corpo.floscio && !o.vola) danno *= 0.5; if (this.corpo.floscio && o.vola < 4) danno *= 0.5;
    this.vita = Math.max(0, this.vita - danno); this.botte++; if (this.t0 - this.ultima > 1.6) this.fila = 0; this.ultima = this.t0; this.fila++; this.liberaPreda();
    const pt = o.punto ?? this.corpo.posto(osso), spinta0 = dir.clone().multiplyScalar(J * 1.25); spinta0.y += J * 0.12 * (Math.random() - 0.3);
    if (this.preso && this.vivo) { this.corpo.urto(osso, pt, spinta0); this.presaV.addScaledVector(dir, (J / this.d.massa) * 2.2); suono.gemito({ fantasma: 420, ladro: 150, bigfoot: 80, alieno: 520, diavolo: 95, gente: this.voceF }[this.specie]); }
    else if (o.vola > 0 || !this.vivo || this.corpo.floscio) { this.preso = null;
      this.squilibrio = 0; const v = Math.max(o.vola, this.vivo ? 0 : o.cade ?? Math.min(5.5, 1.4 + (J / this.d.massa) * 4)); const vel = dir.clone().setY(0).normalize().multiplyScalar(v); const era = this.corpo.floscio;
      this.corpo.affloscia(vel, o.cade != null && !o.vola ? 0.15 : o.su ?? (o.vola ? 2.2 + v * 0.17 : 0.4), osso, o.punto); if (!this.vivo && osso === 2 && (o.forte || o.piega)) this.corpo.tono = 0; this.lancioVel.copy(vel);
      this.caps.setEnabled(false); this.passa(this.vivo ? 'terra' : 'ko'); if (!this.vivo && !(era && this.morte)) { this.morte = true; this.g.morto(this); }
      this.urtoT = 0;
    } else {
      this.corpo.urto(osso, pt, spinta0); this.spinta(dir, (o.spinta ?? 2.4) * Math.sqrt(60 / this.d.massa));
      if (!this.grosso) { if (this.grinta > 0) { /* stringe i denti: il colpo fa male ma non lo ferma */ } else if (this.stato !== 'mossa' && this.fila <= 2) this.passa('stordito'); else if (this.fila === 3) this.pausa = Math.min(this.pausa, 0.05); if (this.fila === 4) { this.grinta = 1.8; this.pausa = 0; this.fila = 0; } } else if (this.stato === 'prepara' && Math.random() < 0.3) this.passa('stordito');
      suono.gemito({ fantasma: 420, ladro: 150, bigfoot: 80, alieno: 520, diavolo: 95, gente: this.voceF }[this.specie]);
    }
    this.ferisci(osso, danno, dir, { ...o, forte: o.forte || o.vola > 7 });
    return true;
  }
  /** Secondi in cui i colpi leggeri non lo fermano: impedisce di tenerlo inchiodato per sempre. */
  private grinta = 0; /** 0 = piantato, 1 = va giù. I colpi lo sommano, il tempo lo toglie. */ squilibrio = 0; morte = false; private fila = 0; private ultima = -9; private t0 = 0;
  stordisci(sec: number) { if (this.vivo && !this.corpo.floscio) { this.liberaPreda(); this.passa('stordito'); this.t = -sec; } }
  private spinta(d: T.Vector3, v: number) { this.vel.addScaledVector(d, v); }
  private liberaPreda() { for (const c of this.preda) if (c.viva) { c.corpo.setGravityScale(1, true); } this.preda = []; }

  /** Ricompare altrove, quando nessuno lo guarda. */
  sposta(x: number, z: number) { this.pos.set(x, 0, z); this.meta = null; this.sosta = 0; this.caps.setTranslation({ x, y: 0.86 * this.corpo.t.s, z }, true); this.caps.setLinvel({ x: 0, y: 0, z: 0 }, true); this.vel.set(0, 0, 0); }
  // ---------- cervello ----------
  aggiorna(dt: number) {
    if (this.ritardo > 0) { this.ritardo -= dt; if (this.ritardo > 0) return; }
    if (this.g.casa.rete) { // in paese chi sta dietro le case non si disegna, e se passeggia pensa più piano
      if ((this.vistaT -= dt) <= 0) { this.vistaT = 0.15 + Math.random() * 0.1; const o = this.g.casa.occhio, p = this.corpo.floscio ? this.centro() : this.pos, d = Math.hypot(p.x - o.x, p.z - o.z); this.nascosto = d > 105 || (d > 5 && this.g.casa.rete.coperto(o.x, o.z, p.x, p.z)); }
      if (this.nascosto && (this.stato === 'calmo' || this.stato === 'fugge') && !this.corpo.floscio) { this.corpo.radice.visible = false; if ((this.arretrato += dt) < 0.1) return; dt = this.arretrato; } this.arretrato = 0;
    }
    this.corpo.radice.visible = this.opaco > 0.02 && !this.nascosto; if (this.brucia > 0 && this.vivo) { this.brucia -= dt; if (Math.random() < dt * 26) this.g.fx.schegge(this.centro(), 1, 0xff7a1a, { luce: true, v: 0.8, g: -3, s: 0.05, sparsi: 0.35, vita: 0.6 }); this.sofferto(7 * dt); }
    if (this.lento > 0) { this.lento -= dt; dt *= 0.5; }
    this.t += dt; this.fase += dt; this.t0 += dt; const c = this.corpo;
    this.grinta = Math.max(0, this.grinta - dt); this.squilibrio = Math.max(0, this.squilibrio - RIPRESA * dt); this.sanguina(dt); this.circola(dt); if (c.floscio) return this.aTerra(dt); if (this.preso) return this.tenuto(dt); if (this.stato === 'ko') return;
    const io = this.g.io, ver = new T.Vector3().subVectors(io, this.pos).setY(0), dist = ver.length(); ver.normalize();
    v3(this.caps.translation(), this.pos); this.pos.y = Math.max(0, this.pos.y - 0.8 * c.t.s - 0.001);
    for (const [m, a] of this.attesa) this.attesa.set(m, a - dt); this.pausa -= dt;
    let posa: Posa = this.riposo(), k = 9; const voglio = new T.Vector3(); let gira = 5, volto = ver;
    switch (this.stato) {
      case 'entra': [posa, k] = this.entrando(dt, ver, voglio); gira = 3; break;
      case 'insegue': {
        if (this.alleato && !this.nemico) { this.passa('calmo'); break; }
        const meta = this.strada(io); const dm = meta.clone().sub(this.pos).setY(0); const l = dm.length(); dm.normalize();
        const giro = new T.Vector3(-ver.z, 0, ver.x).multiplyScalar(this.lato);
        if (dist > (this.striscia ? 0.8 : this.d.portata * 0.82) || meta !== io) voglio.copy(dm).addScaledVector(giro, dist < 4 ? 0.35 : 0.1).normalize().multiplyScalar(this.d.passo * (dist > 5 ? 1.3 : 1));
        else if (this.pausa > 0) voglio.copy(giro).multiplyScalar(this.d.passo * 0.4);
        if (l > 0.3) posa = this.cammina(Math.max(0.4, this.vel.length()));
        if (this.vel.length() < voglio.length() * 0.3 && voglio.length() > 1) { this.fermo += dt; if (this.fermo > 0.5) { this.fermo = 0; this.lato *= -1; this.sfonda(voglio); } } else { this.fermo = 0; this.incastro = Math.max(0, this.incastro - dt * 0.3); }
        if (this.tipo && TIPI[this.tipo].barcolla) { voglio.addScaledVector(giro, S(this.fase * 1.6) * 1.1); posa.petto = [0.15 + 0.12 * S(this.fase * 1.6), 0, 0.22 * S(this.fase * 1.6)]; posa.testa = [0.1, 0, -0.3 * S(this.fase * 1.6 + 0.6)]; }
        if (Math.random() < dt * 0.4) this.lato *= -1;
        const sp = this.pausa <= 0.4 && this.g.turno(this) ? this.scegli(dist) : null;
        if (sp) { this.mossa = sp; this.passa('mossa'); this.mira.copy(ver); this.iniziaMossa(); } else if (dist < (this.striscia ? 1.05 : this.d.portata) && this.pausa <= 0 && this.g.turno(this)) { this.combo = this.vita < this.max * 0.5 ? 1 : 0; if (this.fuori(this.lato > 0 ? 'L' : 'R')) this.lato *= -1; this.passa('prepara'); }
        break;
      }
      case 'calmo': { // passeggia da un punto all'altro, oppure sta al suo posto e ti guarda se passi vicino
        this.parla -= dt; gira = 4; if (this.alleato) { const dv = this.striscia ? 1.6 : 2.3; if (dist > dv) { volto = this.strada(io).clone().sub(this.pos).setY(0).normalize(); const f = Math.min(5.6, 1.4 + (dist - dv) * 1.3); voglio.copy(volto).multiplyScalar(f); posa = this.cammina(f); if (this.vel.length() < 0.4 && (this.fermo += dt) > 0.7) { this.fermo = 0; this.sfonda(voglio); } } break; } const p = this.g.casa.passi; if (dist < 2.6 || this.parla > 0) { this.sosta = Math.max(this.sosta, 0.6); break; }
        if (p.length) { if (this.sosta > 0) { this.sosta -= dt; volto = new T.Vector3(S(this.yaw), 0, Math.cos(this.yaw)); break; } if (!this.meta) { const l = p.map((q) => ({ q, d: Math.hypot(q[0] - this.pos.x, q[1] - this.pos.z) })).filter((x) => x.d > 2).sort((a, b) => a.d - b.d).slice(0, 3); const q = (l[(Math.random() * l.length) | 0] ?? { q: p[0] }).q; this.meta = new T.Vector3(q[0] + Math.random() * 1.6 - 0.8, 0, q[1] + Math.random() * 1.6 - 0.8); }
          const m = this.meta.clone().sub(this.pos).setY(0); if (m.length() >= 0.7 && this.g.casa.rete) m.copy(this.strada(this.meta)).sub(this.pos).setY(0); if (m.length() < 0.7 && this.meta.distanceTo(this.pos) < 0.9) { this.meta = null; this.sosta = 1 + Math.random() * 6; break; } volto = m.normalize(); voglio.copy(volto).multiplyScalar(1.15); posa = this.cammina(1.3); if (this.vel.length() < 0.35) { if ((this.fermo += dt) > 1.2) { this.fermo = 0; this.meta = null; } } else this.fermo = 0; break; }
        const h = this.casaMia!, m = new T.Vector3(h[0] - this.pos.x, 0, h[1] - this.pos.z); if (m.length() > 0.7) { volto = m.normalize(); voglio.copy(volto).multiplyScalar(1.15); posa = this.cammina(1.3); } else volto = new T.Vector3(S(h[2]), 0, Math.cos(h[2])); break;
      }
      case 'fugge': {
        this.fuga -= dt; const p = this.g.casa.passi, { lx, lz } = this.g.casa; if (!this.meta || this.meta.distanceTo(this.pos) < 1 || (this.vel.length() < 0.6 && (this.fermo += dt) > 0.7)) { this.fermo = 0; const vicini = p.filter((q) => Math.abs(q[0] - this.pos.x) < 55 && Math.abs(q[1] - this.pos.z) < 55), c = vicini.length ? vicini : Array.from({ length: 8 }, () => [Math.max(-lx + 1, Math.min(lx - 1, this.pos.x + (Math.random() - 0.5) * 30)), Math.max(-lz + 1, Math.min(lz - 1, this.pos.z + (Math.random() - 0.5) * 30))] as [number, number]); const q = c.map((q) => ({ q, k: Math.hypot(q[0] - io.x, q[1] - io.z) - 0.6 * Math.hypot(q[0] - this.pos.x, q[1] - this.pos.z) + Math.random() * 4 })).sort((a, b) => b.k - a.k)[0].q; this.meta = new T.Vector3(q[0], 0, q[1]); }
        volto = this.strada(this.meta).clone().sub(this.pos).setY(0).normalize(); voglio.copy(volto).multiplyScalar(this.d.passo * 1.55); posa = this.cammina(4.5); posa.brL = [-2.7 + 0.3 * S(this.fase * 17), 0, 0.3]; posa.brR = [-2.7 - 0.3 * S(this.fase * 17), 0, -0.3]; posa.avL = posa.avR = [-0.5, 0, 0]; if (Math.random() < dt * 0.9) suono.gemito(this.voceF * 1.7); if (this.fuga <= 0) { this.meta = null; this.passa('calmo'); } break;
      }
      case 'prepara': { posa = this.caricaBraccio(this.t); k = 14; const tp = this.grosso ? 0.62 : 0.5; if (this.t > tp) { this.passa('colpisce'); suono.vento(); if (this.tipo && Math.random() < 0.4) suono.gemito(this.voceF * 1.3); } if (dist > 1.2) voglio.copy(ver).multiplyScalar(0.8); break; }
      case 'colpisce':
        posa = this.stende(); k = 30; gira = 1; if (dist > 1) voglio.copy(ver).multiplyScalar(3.4);
        if (!this.fatto && this.t > 0.09) { this.fatto = true; if (dist < (this.striscia ? 1.2 : this.d.portata + 0.25)) this.picchia(this.danno * this.vigore(), ver, this.striscia ? 1 : 3.5); }
        if (this.t > 0.28) { if (this.combo-- > 0 && dist < this.d.portata + 0.6) { this.lato *= -1; if (this.fuori(this.lato > 0 ? 'L' : 'R')) this.lato *= -1; this.passa('prepara'); this.t = 0.18; } else this.passa('riprende'); } break;
      case 'riprende': if (this.t > 0.5) { this.pausa = 0.35 + Math.random() * 0.8; this.passa('insegue'); } break;
      case 'stordito': posa = this.inGinocchio ? { petto: [0.55, 0, 0], testa: [-0.2, 0.2 * S(this.fase * 5), 0], coL: [-1.3, 0, 0], stL: [1.8, 0, 0], coR: [-0.1, 0, 0], stR: [1.6, 0, 0], brL: [-0.8, 0, -0.1], avL: [-0.7, 0, 0], brR: [-0.7, 0, 0.1], avR: [-0.8, 0, 0], giu: 0.36 } : { petto: [-0.35, 0.2 * this.lato, 0], testa: [-0.5, 0.3, 0.3], brL: [-0.5, 0, 0.5], brR: [-0.3, 0, -0.6], avL: [-0.7, 0, 0], avR: [-0.9, 0, 0], coL: [0.2, 0, 0], stL: [0.4, 0, 0], giu: 0.05 }; k = this.inGinocchio ? 9 : 15; if (!this.inGinocchio && this.vel.length() > 0.5) { const q = this.cammina(this.vel.length() * 1.3); posa.coL = q.coR; posa.stL = q.stR; posa.coR = q.coL; posa.stR = q.stL; } if (this.t > 0.38) { this.inGinocchio = false; this.pausa = 0.3; this.passa('insegue'); } break;
      case 'rialza': posa = this.t < 0.45 ? { petto: [0.9, 0, 0], testa: [-0.4, 0, 0], coL: [-1.3, 0, 0], stL: [1.8, 0, 0], coR: [-0.3, 0, 0], stR: [1.4, 0, 0], brL: [-0.8, 0, 0.3], brR: [-0.8, 0, -0.3], giu: 0.34 } : this.riposo(); k = 9; this.invulnerabile = this.t < 0.6; if (this.t > 0.95) { this.invulnerabile = false; this.pausa = 0.1; this.passa('insegue'); } break;
      case 'mossa': [posa, k, gira] = this.faiMossa(dt, ver, dist, voglio); break;
    }
    const zop = this.zoppo; if (this.striscia) { voglio.multiplyScalar(this.stato === 'colpisce' ? 0.25 : 0.27); posa = this.strisciando(); k = Math.min(k, 14); gira *= 0.45; } else { if (zop > 0.25) voglio.multiplyScalar(1 - 0.6 * zop); if (this.sangue) voglio.multiplyScalar(Math.max(0.35, 1 - (1 - this.pieno) * 1.5)); this.acciacchi(posa); }
    // movimento: accelera e frena, non scatta
    const inerzia = 1 - Math.exp(-(this.stato === 'mossa' ? 7 : 6) * dt); this.vel.lerp(voglio, inerzia); const vy = Math.min(0, this.caps.linvel().y); this.caps.setLinvel({ x: this.vel.x, y: vy, z: this.vel.z }, true);
    const yv = Math.atan2(volto.x, volto.z); let dy = ((yv - this.yaw + PI) % (2 * PI)) - PI; if (dy < -PI) dy += 2 * PI; this.yaw += dy * (1 - Math.exp(-gira * dt));
    c.radice.position.copy(this.pos); if (this.specie === 'fantasma') c.radice.position.y += 0.1 + 0.05 * S(this.fase * 2.2); c.radice.rotation.y = this.yaw;
    if (this.tremito > 0) { this.tremito -= dt; c.radice.position.x += (Math.random() - 0.5) * 0.04; }
    c.verso(posa, dt, k); c.anima(dt); this.tappa(); if (this.specie === 'fantasma') c.mat.opacity = this.opaco * 0.94; else if (this.opaco < 1) c.radice.scale.setScalar(Math.max(0.01, this.opaco)); else c.radice.scale.setScalar(1);
    c.mat.emissiveIntensity = (this.specie === 'fantasma' ? 0.42 : 0.3) * (1 + this.molla * 1.5); this.molla *= Math.exp(-4 * dt);
  }
  private get zoppo() { return this.specie === 'fantasma' ? 0 : Math.min(1, Math.max(this.ferite.gambaL, this.ferite.gambaR)); }
  private vigore() { const f = this.fuori('L') && this.fuori('R'); return (this.striscia ? 0.55 : f ? 0.6 : 1 - 0.3 * Math.min(1, this.lato > 0 ? this.ferite.braccioL : this.ferite.braccioR)); }
  /** Braccia rotte che penzolano; se mancano tutt'e due tira testate. */
  private acciacchi(p: Posa) {
    const L = this.fuori('L'), R0 = this.fuori('R'); if (L) { p.brL = [0.06, 0, 0.07]; p.avL = [-0.12, 0, 0]; p.maL = [0.2, 0, 0]; } if (R0) { p.brR = [0.06, 0, -0.07]; p.avR = [-0.12, 0, 0]; p.maR = [0.2, 0, 0]; }
    if (L && R0) { if (this.stato === 'prepara') { p.petto = [-0.5, 0, 0]; p.testa = [-0.4, 0, 0]; } else if (this.stato === 'colpisce') { p.petto = [0.85, 0, 0]; p.testa = [0.45, 0, 0]; p.avanti = 0.2; } }
    else if ((L || R0) && !['prepara', 'colpisce', 'mossa', 'stordito', 'rialza'].includes(this.stato)) { if (L && this.corpo.attaccato(7)) { p.brR = [-0.75, 0, 0.55]; p.avR = [-1.5, 0, 0]; } if (R0 && this.corpo.attaccato(4)) { p.brL = [-0.75, 0, -0.55]; p.avL = [-1.5, 0, 0]; } } // si tiene il braccio
    if (this.ferite.testa > 0.5) { p.testa = [(p.testa?.[0] ?? 0) + 0.12, (p.testa?.[1] ?? 0), (p.testa?.[2] ?? 0) + 0.3]; }
  }
  /** Senza una gamba si trascina a forza di braccia. */
  private strisciando(): Posa {
    const w = this.fase * 3.6, a = S(w), L = this.fuori('L'), D = this.fuori('R'), giu = 0.92 * this.corpo.t.lg + 0.04 - 0.15 * this.corpo.t.prof, m = this.stato === 'prepara' ? -0.35 : this.stato === 'colpisce' ? 0.25 : 0;
    return { bacino: [1.47, 0.1 * a, 0.12 * a], petto: [-0.28 + m, 0, 0.12 * a], testa: [-0.85 - m * 0.5, 0, -0.1 * a], brL: L ? [-0.3, 0, 0.5] : [-2.35 + 0.5 * a, 0, 0.3], avL: [L ? -0.2 : -0.75 - 0.5 * a, 0, 0], brR: D ? [-0.3, 0, -0.5] : [-2.35 - 0.5 * a, 0, -0.3], avR: [D ? -0.2 : -0.75 + 0.5 * a, 0, 0], coL: [-0.1 - 0.12 * a, 0, 0.12], stL: [0.25 + 0.2 * a, 0, 0], coR: [-0.1 + 0.12 * a, 0, -0.12], stR: [0.25 - 0.2 * a, 0, 0], giu };
  }
  private picchia(d: number, ver: T.Vector3, sp: number) { const e = this.g.prendoColpo(d, this.pos, sp, this); if (e === 'contro') { this.stordisci(1.1); this.corpo.colpo(-9, 0, 0); this.spinta(ver, -5); } }
  private vistaT = 0; private nascosto = false; private arretrato = 0; private giroT = 0; private giro: T.Vector3 | null = null; private giroM = new T.Vector3();
  /** Nei vicoli si gira intorno alle case: il prossimo angolo, ricalcolato qualche volta al secondo. */
  private strada(io: T.Vector3) { const q = this.pos; if (this.g.casa.luogo === 'paese') { const r = this.g.casa.rete; if (!r) return io; if (this.fase > this.giroT || this.giroM.distanceTo(io) > 3) { this.giroT = this.fase + 0.25; this.giroM.copy(io); const [x, z] = r.passo(q.x, q.z, io.x, io.z); this.giro = Math.abs(x - io.x) + Math.abs(z - io.z) < 0.01 ? null : new T.Vector3(x, 0, z); } return this.giro ?? io; } if (q.x < -LX + 0.25) return new T.Vector3(Math.abs(q.z) > 0.35 ? -LX - 1.1 : -LX + 1.2, 0, 0); if (q.z < -LZ + 0.25) return new T.Vector3(-0.3, 0, Math.abs(q.x + 0.3) > 0.8 ? -LZ - 1.3 : -LZ + 1.2); if (this.g.casa.luogo !== 'casa') return io; const a = this.pos.x > DIV, b = io.x > DIV; if (a === b || (Math.abs(this.pos.z) < ARCO - 0.4 && Math.abs(this.pos.x - DIV) < 0.6)) return io; return new T.Vector3(DIV + (a ? -0.5 : 0.5), 0, T.MathUtils.clamp(io.z, -0.8, 0.8)); }
  /** Bloccato da un mobile: Bigfoot e Diavolo lo spaccano, gli altri lo prendono a calci. */
  private sfonda(d: T.Vector3) {
    const dir = d.clone().normalize(), p = this.pos.clone().addScaledVector(dir, 0.6);
    let m: Cosa | null = null, md = 1.4; for (const c of this.g.casa.cose) if (!c.def.fermo && c.massa > 3) { const l = v3(c.corpo.translation()).sub(p).setY(0).length(); if (l < md) { md = l; m = c; } }
    if (!m) return; if ((this.d.massa > 90 || ++this.incastro > 2) && m.def.rompi < 90) { this.incastro = 0; this.g.casa.rompi(m, dir, 4); } else { const f = 60 / Math.max(12, m.massa); m.corpo.setLinvel({ x: dir.x * f, y: 1.4, z: dir.z * f }, true); suono.tonfo(0.8); }
  }
  private scegli(dist: number): Mossa | null {
    for (const [m] of this.d.mosse) { if ((this.striscia && !['sparo', 'svanisci', 'gravita', 'telecinesi'].includes(m)) || (m === 'carica' && this.zoppo > 0.5) || ((m === 'lancia' || m === 'sparo') && this.fuori('R')) || (['schianto', 'telecinesi', 'vortice'].includes(m) && this.fuori('L') && this.fuori('R'))) continue; if ((this.attesa.get(m) ?? 0) > 0) continue; if (m === 'carica' && (dist < 2.6 || this.strada(this.g.io) !== this.g.io)) continue; if ((m === 'schianto' || m === 'vortice') && dist > 3.6) continue; if (m === 'telecinesi' && dist < 2) continue; if (m === 'lancia' && dist < 2.2) continue; if (m === 'sparo' && (dist < 2 || this.strada(this.g.io) !== this.g.io)) continue; return m; }
    return null;
  }
  private iniziaMossa() {
    const m = this.mossa!; this.attesa.set(m, this.d.mosse.find((x) => x[0] === m)![1] * (0.85 + Math.random() * 0.4));
    if (m === 'telecinesi') { VERSO[this.specie](); const n = this.specie === 'fantasma' ? (this.vita < this.max / 2 ? 3 : 2) : 1; this.preda = this.g.casa.cose.filter((c) => c.viva && !c.def.fermo && !c.presa && !c.sostanza && c.massa > 0.6 && c.massa < (this.tipo ? 26 : n === 1 ? 60 : 30)).map((c) => ({ c, l: v3(c.corpo.translation()).distanceTo(n === 1 ? this.pos : this.g.io) + (n === 1 ? 0 : Math.random() * 3) })).filter((x) => x.l < (this.tipo ? 2.2 : 6) && x.l > (n === 1 ? 0 : 1.4)).sort((a, b) => a.l - b.l).slice(0, n).map((x) => x.c); }
    if (m === 'gravita') { suono.zero(); } if (m === 'carica') VERSO[this.specie](); if (m === 'svanisci') suono.buio(); if (m === 'schianto') suono.gemito(70); if (this.tipo && m === 'telecinesi' && !this.preda.length) this.attesa.set(m, 2.5);
  }
  private faiMossa(dt: number, ver: T.Vector3, dist: number, voglio: T.Vector3): [Posa, number, number] {
    const t = this.t, casa = this.g.casa, fine = (p = 0.7) => { this.liberaPreda(); this.invulnerabile = false; this.pausa = p; this.passa('riprende'); };
    const suB: Posa = { petto: [-0.35, 0, 0], testa: [-0.3, 0, 0], brL: [-2.7, 0, 0.35], brR: [-2.7, 0, -0.35], avL: [-0.5, 0, 0], avR: [-0.5, 0, 0], coL: [-0.25, 0, 0.1], stL: [0.4, 0, 0], coR: [-0.2, 0, -0.1], stR: [0.35, 0, 0], giu: 0.03 };
    switch (this.mossa) {
      case 'telecinesi': {
        if (!this.preda.length) { fine(0.2); break; }
        const ap: Posa = this.specie === 'fantasma' ? { petto: [-0.2, 0, 0], testa: [0.25, 0, 0.2 * S(t * 9)], brL: [-0.5, 0, 1.5], brR: [-0.5, 0, -1.5], avL: [-0.7 + 0.2 * S(t * 11), 0, 0], avR: [-0.7 + 0.2 * S(t * 12), 0, 0], coL: [0.15, 0, 0.05], coR: [0.1, 0, -0.05], stL: [0.3, 0, 0], stR: [0.4, 0, 0] } : suB;
        const lancio = 1.15; this.molla = Math.max(this.molla, this.specie === 'fantasma' ? Math.min(1.6, t * 1.4) : 0);
        this.preda = this.preda.filter((c) => c.viva && !c.presa);
        this.preda.forEach((c, i) => {
          const p = v3(c.corpo.translation()); if (t < lancio + i * 0.32) {
            const su = this.specie === 'fantasma' ? new T.Vector3(p.x, 1.35 + 0.25 * i + 0.08 * S(t * 7 + i), p.z) : this.pos.clone().add(new T.Vector3(0, 2.15 * this.corpo.t.s - c.dim.y * 0.3, 0)); const f = Math.min(1, t * 1.6);
            const v = su.sub(p).multiplyScalar(5 * f); c.corpo.setGravityScale(0, true); c.corpo.setLinvel(v, true); if (t < 0.4) c.corpo.setAngvel({ x: S(i * 3 + t) * 2.5, y: 2, z: S(i * 5) * 2.5 }, true); c.vel.copy(v);
            if (this.specie === 'fantasma' && Math.random() < dt * 14) this.g.fx.schegge(p, 1, 0x7ff0ff, { luce: true, v: 0.7, g: -0.6, s: 0.025, sparsi: 0.35 });
          } else if (c.lanciata <= 0) { const a = this.g.io.clone(); a.y = 1.25; const d = a.sub(p), l = d.length(), v = 12.5; const tt = l / v; d.multiplyScalar(1 / tt); d.y += 4.9 * tt; c.corpo.setGravityScale(1, true); c.corpo.setLinvel(d, true); c.vel.copy(d); c.lanciata = 1.3; c.daMe = false; suono.vento(); }
        });
        if (t > lancio + 0.95) { fine(0.8); } return [t < lancio ? ap : this.stende(), t < lancio ? 8 : 20, 4];
      }
      case 'lancia': { // tira quello che ha: piatti, torte, pacchi, ciabatte
        const n = this.grosso && this.vita < this.max * 0.6 ? 3 : this.d.massa > 100 ? 1 : 2, giro = 0.62, i = Math.floor(t / giro), u = t / giro - i; if (t < 0.02) this.combo = 0;
        if (i < n && u > 0.72 && this.combo === i) { this.combo++; const def = DEF[TIPI[this.tipo!].tira ?? 'bottiglia'], p = this.corpo.puntoOsso('maR').addScaledVector(ver, 0.45); p.y = Math.max(1.2, p.y); const c = casa.crea(def, p.x, p.y, p.z, this.yaw), a = this.g.io.clone().setY(1.35 + Math.random() * 0.2), d = a.sub(p), l = d.length(), tt = l / 10.5; d.multiplyScalar(1 / tt); d.y += 4.9 * tt; c.corpo.setLinvel(d, true); c.corpo.setAngvel({ x: 5, y: 9, z: 0 }, true); c.vel.copy(d); c.lanciata = 1.4; c.daMe = false; suono.vento(); suono.gemito(this.voceF * 1.4); }
        if (t > n * giro + 0.15) fine(0.6); return [u < 0.6 ? { petto: [-0.2, -0.6, 0], testa: [0, 0.4, 0], brR: [-2.6, 0, -0.6], avR: [-1.3, 0, 0], brL: [-1.2, 0, 0.2], avL: [-0.4, 0, 0], coL: [-0.4, 0, 0], stL: [0.3, 0, 0], coR: [0.3, 0, 0], stR: [0.2, 0, 0] } : { petto: [0.45, 0.6, 0], testa: [-0.3, -0.4, 0], brR: [-1.1, 0, 0.3], avR: [-0.1, 0, 0], brL: [0.3, 0, 0.3], avL: [-0.8, 0, 0], coL: [-0.6, 0, 0], stL: [0.6, 0, 0], coR: [0.4, 0, 0], stR: [0.1, 0, 0], giu: 0.05 }, u < 0.6 ? 12 : 30, 7];
      }
      case 'svanisci':
        this.invulnerabile = true; if (t < 0.5) { this.opaco = Math.max(0, 1 - t / 0.45); if (Math.random() < dt * 40) this.g.fx.fumo(this.centro(), 1, this.specie === 'fantasma' ? 0x8fe6e0 : 0x5a1408, { r: 0.35, op: 0.5 }); this.g.buio(0.85, 0.5); }
        else if (!this.fatto) { this.fatto = true; const dietro = this.g.io.clone().addScaledVector(ver, 1.9); dietro.x = T.MathUtils.clamp(dietro.x, -casa.lx + 0.6, casa.lx - 0.6); dietro.z = T.MathUtils.clamp(dietro.z, -casa.lz + 0.6, casa.lz - 0.6); if (casa.luogo === 'casa' && Math.abs(dietro.x - DIV) < 0.6) dietro.x = DIV - 0.8; this.caps.setTranslation({ x: dietro.x, y: 0.86 * this.corpo.t.s, z: dietro.z }, true); }
        else { this.opaco = Math.min(1, (t - 0.55) / 0.3); if (t > 0.9) { this.opaco = 1; this.invulnerabile = false; VERSO[this.specie](); this.pausa = 0; this.passa('prepara'); this.t = -0.25; } } return [suB, 8, 12];
      case 'carica': {
        if (t < 0.75) { this.mira.copy(ver); this.tremito = 0.05; return [{ petto: [0.65, 0, 0], testa: [-0.5, 0, 0], brL: [0.7, 0, 0.3], brR: [0.7, 0, -0.3], avL: [-1.2, 0, 0], avR: [-1.2, 0, 0], coL: [-0.9, 0, 0], stL: [1.1, 0, 0], coR: [0.5, 0, 0], stR: [0.6, 0, 0], giu: 0.14 }, 10, 9]; }
        voglio.copy(this.mira).multiplyScalar(this.specie === 'bigfoot' ? 8 : 7.2);
        for (const c of [...casa.cose]) if (!c.def.fermo && !c.sostanza && c.massa > 2) { const q = v3(c.corpo.translation()).sub(this.pos).setY(0); if (q.length() < 0.95 * this.corpo.t.s + 0.2 && q.dot(this.mira) > -0.1) { if (this.d.massa > 90 && c.def.rompi < 90) { casa.rompi(c, this.mira, 6); this.g.trema(0.35); } else c.corpo.setLinvel({ x: this.mira.x * 6, y: 2.4, z: this.mira.z * 6 }, true); } }
        if (!this.fatto && dist < 1.15 * this.corpo.t.s) { this.fatto = true; this.picchia(this.danno * 1.4, ver, 8); if (this.stato !== 'mossa') return [this.stende(), 20, 1]; }
        const muro = t > 0.95 && this.vel.length() > 1 && v3(this.caps.linvel()).length() < 1.2;
        if (muro && this.vel.length() > 4) { suono.schianto(); this.g.trema(0.6); casa.crepa(this.pos.clone().addScaledVector(this.mira, 0.42 * this.corpo.t.s).setY(1.3), this.mira.clone().negate(), 1.3); this.vel.set(0, 0, 0); this.stordisci(0.9); return [this.riposo(), 10, 1]; }
        if (t > 1.65) fine(0.7); const c = this.cammina(8); c.petto = [0.6, 0, 0]; c.testa = [-0.45, 0, 0]; return [c, 18, 0.5];
      }
      case 'schianto':
        if (t < 0.85) return [{ ...suB, giu: -0.05 }, 9, 4];
        if (!this.fatto) { this.fatto = true; const p = this.pos.clone().addScaledVector(ver, 0.8); suono.schianto(); suono.legno(); this.g.trema(1); casa.crepa(p.clone().setY(0.015), new T.Vector3(0, 1, 0), 2.4); casa.onda(p, 5, 7, 0.85, 1.25); this.g.fx.fumo(p.setY(0.15), 16, 0x9a7a5a, { v: 2.6, r: 0.5, vita: 1.2, sparsi: 0.6 }); this.g.fx.schegge(p, 34, 0x5a3820, { v: 5, su: 3, s: 0.07 }); if (dist < 3.4) this.picchia(this.danno * (1.25 - dist * 0.15), ver, 7); }
        if (t > 1.5) fine(0.9); return [{ petto: [1.1, 0, 0], testa: [-0.5, 0, 0], brL: [-1.3, 0, 0.1], brR: [-1.3, 0, -0.1], avL: [-0.1, 0, 0], avR: [-0.1, 0, 0], coL: [-1.1, 0, 0.1], stL: [1.5, 0, 0], coR: [-0.7, 0, -0.1], stR: [1.3, 0, 0], giu: 0.3 }, 28, 1];
      case 'vortice': { // gira su se stesso con l'arma in mano e avanza: chi è vicino le prende due volte
        if (t < 0.6) { this.tremito = 0.04; if (t < 0.03) { VERSO.gente(); this.combo = 0; } return [{ petto: [0.2, -0.9, 0], testa: [0, 0.7, 0], brR: [-1.2, 0, -1.3], avR: [-0.6, 0, 0], brL: [-0.8, 0, 1.1], avL: [-0.8, 0, 0], coL: [-0.5, 0, 0.15], stL: [0.7, 0, 0], coR: [-0.3, 0, -0.15], stR: [0.6, 0, 0], giu: 0.12 }, 11, 6]; }
        this.yaw += dt * 13; voglio.copy(ver).multiplyScalar(3.4); if (Math.random() < dt * 9) suono.vento(); if (Math.random() < dt * 30) this.g.fx.fumo(this.pos.clone().setY(0.1), 1, 0x9a8a70, { r: 0.3, v: 1.2 });
        for (const c of casa.cose) if (!c.def.fermo && !c.sostanza && c.massa < 40) { const q = v3(c.corpo.translation()).sub(this.pos).setY(0); if (q.length() < 1.5 && c.vel.length() < 2) { q.normalize(); c.corpo.setLinvel({ x: q.x * 5, y: 2.6, z: q.z * 5 }, true); } }
        if (this.combo < 2 && t > 0.75 + this.combo * 0.55 && dist < this.d.portata + 0.35) { this.combo++; this.picchia(this.danno * 0.85, ver, 6.5); if (this.stato !== 'mossa') return [this.riposo(), 10, 1]; }
        if (t > 2.1) { fine(1.1); this.stordisci(0.5); } return [{ petto: [0.15, 0, 0], testa: [0, 0, 0], brR: [-1.5, 0, -1.45], avR: [-0.05, 0, 0], brL: [-0.4, 0, 1.4], avL: [-0.1, 0, 0], coL: [-0.3, 0, 0.2], stL: [0.5, 0, 0], coR: [-0.3, 0, -0.2], stR: [0.5, 0, 0], giu: 0.08 }, 22, 0];
      }
      case 'sparo': {
        const mirando: Posa = { petto: [0, -0.35, 0], testa: [0, 0.3, 0], brR: [-1.5, 0.25, 0], avR: [-0.08, 0, 0], brL: [-1.1, -0.3, 0], avL: [-0.9, 0, 0], coL: [-0.3, 0, 0], stL: [0.3, 0, 0], coR: [0.25, 0, 0], stR: [0.2, 0, 0], giu: 0.03 }; const n = this.specie === 'diavolo' ? 3 : 1; const quando = 0.6 + this.combo * 0.32;
        if (t < 0.02) this.combo = 0; if (t < 0.6) { const p = this.corpo.puntoOsso('maR'); if (Math.random() < dt * 30) this.g.fx.schegge(p, 1, this.specie === 'diavolo' ? 0xff7a1a : 0x66ff88, { luce: true, v: 0.6, g: 0, s: 0.03, vita: 0.5 }); }
        if (t > quando && this.combo < n) { this.combo++; const p = this.corpo.puntoOsso('maR').addScaledVector(ver, 0.35); const a = this.g.io.clone().setY(1.3).sub(p).normalize(); spara(this.g, p, a, this.specie === 'diavolo', this.danno); this.corpo.colpo(-3, 0, 0); }
        if (t > 0.6 + n * 0.32 + 0.3) fine(0.7); return [mirando, 14, 8];
      }
      case 'gravita': this.molla = 1; if (!this.fatto && t > 0.7) { this.fatto = true; this.g.gravita(4.2, -0.05); casa.onda(this.pos, 14, 1.4, 1.5); this.g.fx.lampo(this.pos.clone().setY(2), 0x77ffaa, 40); } if (t > 1.5) fine(1); return [suB, 8, 4];
      default: fine();
    }
    return [this.riposo(), 9, 4];
  }

  // ---------- entrate in scena ----------
  private entrando(dt: number, ver: T.Vector3, voglio: T.Vector3): [Posa, number] {
    const t = this.t; const via = (p = 0.5) => { this.opaco = 1; this.invulnerabile = false; this.pausa = p; this.passa('insegue'); };
    switch (this.entrata) {
      case 'porta': voglio.copy(this.pos.x < -LX + 0.9 ? new T.Vector3(1, 0, -this.pos.z * 0.8) : ver).multiplyScalar(3.2); if (this.pos.x > -LX + 1.1 || t > 4) via(0.8); return [this.cammina(3.4), 12];
      case 'retro': voglio.copy(this.pos.z < -LZ + 0.9 ? new T.Vector3((-0.3 - this.pos.x) * 0.8, 0, 1) : ver).multiplyScalar(3.2); if (this.pos.z > -LZ + 1.1 || t > 4) via(0.8); return [this.cammina(3.4), 12];
      case 'muro': if (t < 0.1) { this.tremito = 0.2; } voglio.set(0, 0, this.pos.z < -LZ + 1.2 ? 3.4 : 0); if (this.pos.z > -LZ + 1.1 && t < 2.6) { if (!this.fatto) { this.fatto = true; suono.ruggito(); this.g.trema(0.7); } return [{ petto: [-0.4, 0, 0], testa: [-0.5, 0.2 * S(t * 14), 0], brL: [-0.5, 0, 1.3], brR: [-0.5, 0, -1.3], avL: [-1.1, 0, 0], avR: [-1.1, 0, 0], coL: [-0.2, 0, 0.2], coR: [-0.2, 0, -0.2], stL: [0.4, 0, 0], stR: [0.4, 0, 0], giu: 0.06 }, 10]; } if (t > 2.6) via(0.4); return [this.cammina(3), 12];
      case 'raggio': this.opaco = Math.min(1, t / 0.9); if (t < 0.9 && Math.random() < dt * 60) this.g.fx.schegge(this.pos.clone().setY(Math.random() * 3), 1, 0x77ffa0, { luce: true, v: 0.4, g: -4, s: 0.04, sparsi: 0.5, vita: 0.8 }); if (t < 0.1) { suono.bip(); this.g.fx.lampo(this.pos.clone().setY(2), 0x66ff99, 50); } if (t > 1.2) via(0.8 + Math.random()); return [this.riposo(), 6];
      case 'divano': this.opaco = Math.min(1, 0.3 + t * 3); if (!this.fatto) { this.fatto = true; suono.ruggito(); this.g.trema(0.6); } if (t > 1.5) via(0.4); return [{ petto: [-0.2, 0.3 * S(t * 12), 0], testa: [-0.1, 0.3 * S(t * 9), 0.3 * S(t * 15)], brL: [-2.6, 0, 0.7], brR: [-2.6, 0, -0.7], avL: [-0.4 - 0.4 * S(t * 20), 0, 0], avR: [-0.4 + 0.4 * S(t * 20), 0, 0], coL: [-0.4, 0, 0.2], coR: [-0.4, 0, -0.2], stL: [0.7, 0, 0], stR: [0.7, 0, 0], giu: 0.1 - 0.12 * Math.abs(S(t * 8)) }, 16];
      case 'camino': if (!this.fatto) { this.fatto = true; suono.fuoco(); this.g.trema(0.5); } if (t < 1.4) { voglio.set(0, 0, -1.6); this.g.fx.fumo(this.pos.clone().setY(0.4 + Math.random() * 1.2), Math.random() < dt * 30 ? 1 : 0, 0xff6a1a, { r: 0.4, su: 1.4, vita: 0.7 }); this.g.fx.schegge(this.pos.clone().setY(0.6), Math.random() < dt * 40 ? 2 : 0, 0xff8a2a, { luce: true, v: 2, su: 2, g: 2, s: 0.04 }); } else if (t > 2.4) via(0.3); return [t < 1.4 ? this.cammina(1.6) : { petto: [-0.15, 0, 0], testa: [0.1, 0, 0], brL: [-0.3, 0, 1.2], brR: [-0.4, 0, -1.2], avL: [-1, 0, 0], avR: [-0.6, 0, 0] }, 8];
      default: this.opaco = Math.min(1, Math.max(0, (t - 0.3) / 1.2)); if (t > 1.1 && !this.fatto) { this.fatto = true; VERSO[this.specie](); this.g.trema(0.3); } if (t > 2.3) via(0.3); return [this.riposo(), 6];
    }
  }

  // ---------- bambola ----------
  /** Agguantato: non decide più niente lui. Posto, verso e posa li dà chi lo tiene. */
  preso: { x: number; z: number; yaw: number; posa: Posa; k: number; su?: number; dim?: number; /** tenuto a mani nude: ha un peso, inciampa, si aggrappa ai polsi */ vero?: { polso: T.Vector3; /** vede il braccio che gli stanno strappando */ perso: 0 | 3 | 6; tira: number } } | null = null;
  private presaV = new T.Vector3(); private oscilla = new T.Vector3(); private piedi: { p: T.Vector3; da: T.Vector3; a: T.Vector3; t: number }[] = []; private strattone = 0.8;
  agguanta(x: number, z: number, yaw: number) { if (!this.vivo || this.corpo.floscio) return false; this.punta(null); this.liberaPreda(); this.caps.setEnabled(false); this.vel.set(0, 0, 0); this.ultima = this.t0; this.preso = { x, z, yaw, posa: {}, k: 12, dim: 1 }; this.presaV.set(0, 0, 0); this.oscilla.set(0, 0, 0); this.piedi = []; this.strattone = 0.6; this.passa('stordito'); return true; }
  lascia(sec = 0.6, spinta?: T.Vector3) {
    if (!this.preso) return; this.preso = null; { const d = new T.Vector3().subVectors(this.pos, this.g.io).setY(0), l = d.length(), vuole = 0.36 + 0.34 * this.corpo.t.s; if (l < vuole && l > 0.01) this.pos.addScaledVector(d, vuole / l - 1); } this.corpo.radice.rotation.set(0, this.yaw, 0); if (!this.vivo || this.corpo.floscio) return; const { lx, lz } = this.g.casa; const x = T.MathUtils.clamp(this.pos.x, -lx + 0.4, lx - 0.4), z = T.MathUtils.clamp(this.pos.z, -lz + 0.4, lz - 0.4); this.pos.set(x, 0, z);
    this.caps.setEnabled(true); this.caps.setTranslation({ x, y: 0.86 * this.corpo.t.s, z }, true); this.caps.setLinvel({ x: 0, y: 0, z: 0 }, true); this.vel.set(0, 0, 0); this.stordisci(sec); if (spinta) this.vel.copy(spinta); if (this.striscia) { this.crolla(spinta ?? new T.Vector3(), 0.4); }
  }
  /** Colpo sull'osso mentre è tenuto, senza che cada: per le mosse finali. */
  strazia(osso: number, dir: T.Vector3, o: { taglia?: boolean; forte?: boolean } = {}) { if (!this.corpo.attaccato(osso)) return; this.corpo.colpoOsso(Math.max(1, osso), -12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8); this.corpo.colpo(-5, (Math.random() - 0.5) * 8, 0); const p = this.corpo.posto(osso), t = this.tinta; if (this.g.sangue.pieno) { this.g.sangue.schizza(p, o.forte ? 90 : 45, t.sangue, { dir, v: 4.2, su: 1.6, r: 0.027, apri: 0.8 }); this.g.sangue.schizza(p, o.forte ? 40 : 18, t.sangue, { dir: dir.clone().negate(), v: 3, r: 0.018 }); this.corpo.tinge(osso, p, (osso === 2 ? 0.11 : 0.19) * this.corpo.t.s, t.sangue); this.corpo.squarcia(osso, dir, t); if (o.forte) this.g.sangue.brandelli(p, 6, t.carne, t.osso, { v: 3, r: 0.035 }); } suono.carne(); }
  private tenuto(dt: number) {
    if (this.preso!.vero) return this.strozzato(dt); const q = this.preso!, c = this.corpo, f = 1 - Math.exp(-16 * dt); this.pos.x += (q.x - this.pos.x) * f; this.pos.z += (q.z - this.pos.z) * f; let dy = ((q.yaw - this.yaw + PI) % (2 * PI)) - PI; if (dy < -PI) dy += 2 * PI; this.yaw += dy * f;
    const w = this.fase * 13, s = q.dim ?? 1, p: Posa = { ...q.posa }; if (s > 0) { const agg = (o: keyof typeof p & ('brL' | 'brR' | 'coL' | 'coR' | 'testa' | 'petto'), x: number, z: number) => { const a = (p[o] as [number, number, number] | undefined) ?? [0, 0, 0]; p[o] = [a[0] + x * s, a[1], a[2] + z * s]; }; agg('testa', 0.05 * S(w * 0.9), 0.13 * S(w)); agg('petto', 0, 0.05 * S(w * 0.7)); agg('brL', 0.12 * S(w * 1.3), 0.06 * S(w)); agg('brR', 0.12 * S(w * 1.1 + 1), 0.06 * S(w)); agg('coL', 0.16 * S(w * 0.8), 0); agg('coR', -0.16 * S(w * 0.8), 0); }
    this.acciacchi(p); c.radice.position.set(this.pos.x, q.su ?? 0, this.pos.z); c.radice.rotation.set(0, this.yaw, 0); c.radice.scale.setScalar(1); c.verso(p, dt, q.k); c.anima(dt); this.t = 0;
  }
  /** Per il collo: la testa sta dov'è la mano, il resto pesa e arriva dopo. I piedi restano piantati finché non sono troppo lontani, poi fa un passetto. */
  private strozzato(dt: number) {
    const q = this.preso!, ve = q.vero!, c = this.corpo, s = c.t.s, forza = this.vita / this.max, h = 1.42 * s, m = Math.sqrt(75 / this.d.massa), F = new T.Vector3(S(this.yaw), 0, Math.cos(this.yaw));
    // strattoni: prova a liberarsi finché ha forza
    if ((this.strattone -= dt) <= 0) { this.strattone = 0.55 + Math.random() * 0.8 + (1 - forza); const k = (0.5 + 1.3 * forza) * (q.dim ?? 1); this.presaV.x += (Math.random() - 0.5) * 3.4 * k; this.presaV.z += (Math.random() - 0.5) * 3.4 * k; ve.tira = k; }
    this.presaV.addScaledVector(this.oscilla, -150 * dt).multiplyScalar(Math.exp(-7 * dt)); this.oscilla.addScaledVector(this.presaV, dt).clampLength(0, 0.2);
    const cx = q.x + this.oscilla.x, cz = q.z + this.oscilla.z, e = new T.Vector3(cx - this.pos.x, 0, cz - this.pos.z); if (e.length() > 0.42) this.pos.addScaledVector(e, 1 - 0.42 / e.length()); // le gambe non si allungano
    this.vel.x += (e.x * 70 * m - this.vel.x * 12) * dt; this.vel.z += (e.z * 70 * m - this.vel.z * 12) * dt; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; let dy = ((q.yaw - this.yaw + PI) % (2 * PI)) - PI; if (dy < -PI) dy += 2 * PI; this.yaw += dy * (1 - Math.exp(-9 * m * dt));
    const dx = cx - this.pos.x, dz = cz - this.pos.z, incl = Math.atan2(Math.hypot(dx, dz), h), molle = Math.max(0, 1 - forza * 2.2), p: Posa = { ...q.posa }, w = this.fase * 12, tr = 0.35 + 0.65 * forza;
    p.testa = [(p.testa?.[0] ?? 0) + 0.05 * S(w * 0.9) + molle * 0.55, 0.12 * S(w * 0.6) * tr, 0.1 * S(w) * tr + molle * 0.25]; p.petto = [(p.petto?.[0] ?? 0) + molle * 0.15, p.petto?.[1] ?? 0, 0.05 * S(w * 0.7) * tr]; p.giu = 0.035 + 0.1 * molle + 0.02 * Math.abs(S(w * 0.4)); this.acciacchi(p);
    c.radice.position.set(this.pos.x, 0, this.pos.z); c.radice.scale.setScalar(1); c.radice.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), this.yaw); if (incl > 0.003) c.radice.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(dz, 0, -dx).normalize(), Math.min(0.42, incl))); c.verso(p, dt, q.k); c.anima(dt); this.t = 0; c.radice.updateMatrixWorld(true);
    // piedi
    const D = new T.Vector3(F.z, 0, -F.x), alza = this.zoppo > 0.6 ? 0.04 : 0.11; for (const i of [0, 1]) { const o = i ? 11 : 9, id = this.pos.clone().addScaledVector(D, (i ? -1 : 1) * 0.12 * s).addScaledVector(F, i ? -0.1 : 0.06).addScaledVector(this.vel, 0.13).setY(0.085 * s); const f = (this.piedi[i] ??= { p: id.clone(), da: id.clone(), a: id.clone(), t: 1 });
      if (f.t >= 1 && f.p.distanceTo(id) > 0.17 * s && (this.piedi[1 - i]?.t ?? 1) >= 0.55) { f.da.copy(f.p); f.a.copy(id); f.t = 0; if (Math.random() < 0.4) suono.passo(); } if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.19); const u = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.da, f.a, u); f.p.y += alza * S(f.t * PI); }
      if (c.attaccato(o) && c.attaccato(o + 1)) c.raggiungi(o, f.p, F.clone().add(new T.Vector3(0, 0.3, 0))); }
    // mani sul polso di chi lo tiene, finché ce la fa
    if (forza > 0.22) for (const o of [3, 6] as const) { if (o === ve.perso || this.fuori(o === 3 ? 'L' : 'R')) continue; const l = o === 3 ? 1 : -1, g = ve.polso.clone().addScaledVector(D, l * 0.045).add(new T.Vector3(0, l * 0.03 + 0.012 * S(w * 1.4 + o), 0)); c.raggiungi(o, g, D.clone().multiplyScalar(l * 0.9).addScaledVector(F, 0.2).add(new T.Vector3(0, -0.8, 0))); }
  }
  /** Cosa cercano di fare i muscoli mentre cade: prima ripara la faccia con le braccia, poi si raggomitola sul dolore, infine si puntella per rialzarsi. */
  private posaCaduta(dolore: number): Posa {
    const v = this.corpo.velocita(), aria = v.length() > 1.8, w = this.fase * 7, x = S(w) * 0.16 * dolore, y = S(w * 0.7 + 1) * 0.16 * dolore;
    if (!this.vivo) return { petto: [0.1, 0, 0], brL: [-0.2, 0, 0.35], brR: [-0.2, 0, -0.35], avL: [-0.35, 0, 0], avR: [-0.35, 0, 0], coL: [-0.2, 0, 0.12], coR: [-0.1, 0, -0.12], stL: [0.3, 0, 0], stR: [0.25, 0, 0] };
    if (aria) return { petto: [0.35, 0, 0], testa: [0.5, 0, 0], brL: [-1.4, 0, 0.55], brR: [-1.4, 0, -0.55], avL: [-0.75, 0, 0], avR: [-0.75, 0, 0], coL: [-0.7, 0, 0.18], coR: [-0.35, 0, -0.18], stL: [1, 0, 0], stR: [0.7, 0, 0] };
    if (this.t > 1.5 && !this.inchiodato) return { petto: [0.45, 0, 0], testa: [-0.35, 0, 0], brL: [-1.1, 0, 0.4], brR: [-1.1, 0, -0.4], avL: [-1.1, 0, 0], avR: [-1.1, 0, 0], coL: [-1.2, 0, 0.1], coR: [-0.5, 0, -0.1], stL: [1.5, 0, 0], stR: [1.2, 0, 0] };
    return { petto: [0.55 + 0.35 * dolore + x, y, 0], testa: [0.45, y, x], brL: [-0.95 + y, 0, -0.35], brR: [-0.95 + x, 0, 0.35], avL: [-1.55, 0, 0], avR: [-1.55, 0, 0], coL: [-0.9 - 0.4 * dolore + x, 0, 0.05], coR: [-0.7 - 0.4 * dolore + y, 0, -0.05], stL: [1.35 + x, 0, 0], stR: [1.15 - x, 0, 0] };
  }
  private aTerra(dt: number) {
    const c = this.corpo; c.limiti(dt); const dolore = Math.min(1, this.perde * 12 + (1 - this.vita / this.max) * 0.6); c.muscoli(dt, this.vivo, dolore, this.posaCaduta(dolore)); if (this.g.casa.luogo !== 'paese') c.entro(this.g.casa.lx + 2, this.g.casa.lz + 2.1); c.segui(); if (dt > 0 && !this.inchiodato) c.calpesta(this.g.io, this.g.passoIo, dt); const p = c.centro(), v = c.velocita(), sp = v.length(); this.urtoT -= dt;
    // mobili sulla traiettoria: si sfasciano addosso a lui
    if (sp > 4.2) for (const x of [...this.g.casa.cose]) {
      if (x.def.fermo ? sp < 7 || (x.nome !== 'porta' && x.nome !== 'finestra') : x.def.rompi > 90 || x.sostanza) continue;
      const q = v3(x.corpo.translation()); q.y += x.dim.y / 2; const d = q.sub(p); const rx = x.dim.x / 2 + 0.35, ry = x.dim.y / 2 + 0.35; if (Math.abs(d.y) > ry || Math.hypot(d.x, d.z) > Math.max(rx, x.dim.z / 2 + 0.3) || d.dot(v) < 0) continue;
      this.g.casa.rompi(x, v.clone().normalize(), Math.min(7, sp * 0.6)); const f = x.massa > 25 ? 0.6 : 0.8; for (const b of c.corpi()) { const w = b.linvel(); b.setLinvel({ x: w.x * f, y: w.y * 0.9 + 0.5, z: w.z * f }, true); } if (this.vivo) this.sofferto(5 + x.massa * 0.12); this.g.impatto(this, sp * 0.7);
    }
    // strike: chi vola butta giù quelli che trova
    if (this.tipo && sp > 5) for (const n of this.g.nemici) if (n !== this && n.colpibile && !n.terra && !this.investiti.has(n) && n.pos.distanceTo(this.pos) < 0.85) { this.investiti.add(n); if (n.subisci(12 + sp, v.clone().setY(0).normalize(), { vola: n.grosso ? 0 : Math.min(6.5, sp * 0.75) })) { this.g.strike(n); suono.tonfo(1); } }
    const dv = this.lancioVel.distanceTo(v); if (this.t > 0.03 && dv > 4.2 && this.urtoT <= 0 && dt > 0) {
      this.urtoT = 0.2; const dir = this.lancioVel.clone().sub(v).normalize(); const casa = this.g.casa; suono.schianto(); this.g.impatto(this, dv); if (this.g.sangue.pieno) { this.g.sangue.schizza(p, Math.min(40, Math.round(dv * 3)), this.tinta.sangue, { dir: dir.clone().negate(), v: 2.8, r: 0.022, apri: 1 }); this.corpo.tinge(1, p, 0.2, this.tinta.sangue, 0.6); if (dv > (this.vivo ? 11 : 7) && Math.random() < (this.vivo ? 0.25 : 0.5)) this.smembra(1, dir, 2.5); } if (this.vivo) this.sofferto(dv * 1.1);
      const h = mondo.castRay(new R.Ray(p, dir), 0.9, true, undefined, strato(IO, CASA)); if (h && dv > 5) { const q = p.clone().addScaledVector(dir, h.timeOfImpact); const n = Math.abs(dir.y) > 0.7 ? new T.Vector3(0, -Math.sign(dir.y), 0) : Math.abs(dir.x) > Math.abs(dir.z) ? new T.Vector3(-Math.sign(dir.x), 0, 0) : new T.Vector3(0, 0, -Math.sign(dir.z)); casa.crepa(q, n, 0.9 + dv * 0.09); this.g.fx.fumo(q, 8, 0xa08464, { r: 0.35, v: 1.4 }); this.g.fx.schegge(q, 12, 0xa88a62, { v: 3, dir: n, s: 0.045 }); }
    }
    this.lancioVel.copy(v); this.pos.set(p.x, 0, p.z);
    if (p.y < -2) for (const b of c.corpi()) { b.setTranslation({ x: 0, y: 1.5, z: 0 }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    if (this.stato === 'ko') {
      if (sp < 0.6 && this.pozze < 3 && this.t > 0.5 + this.pozze * 0.8) { this.pozze++; const q = c.posto(this.pozze === 1 && c.attaccato(2) ? 2 : 1); this.g.sangue.pozza(q.x, q.z, (0.3 + 0.12 * this.pozze + Math.random() * 0.12) * Math.min(1.3, c.t.s), this.tinta.sangue); }
      const svanisce = this.specie !== 'ladro' && this.specie !== 'bigfoot' && !this.tipo, morti = this.g.nemici.filter((n) => n.stato === 'ko' && !n.sparito), vecchio = morti.length > 6 && this.t > 2.5 && !morti.some((n) => n.t > this.t); if (vecchio || this.t > (svanisce ? 6 : this.tipo ? 18 : 40)) { const col = { fantasma: 0x9ff5ee, ladro: 0x5a4a40, bigfoot: 0x5a4a40, alieno: 0x7dff95, diavolo: 0xff6a20, gente: 0x5a4a40 }[this.specie]; if (svanisce) { this.g.fx.schegge(p, 46, col, { luce: true, v: 2.4, g: -1.4, s: 0.06, vita: 2, sparsi: 0.5 }); this.g.fx.lampo(p, col, 24); } this.g.fx.fumo(p, 9, col, { r: 0.5, op: 0.6 }); this.butta(); }
      return;
    }
    if (!this.inchiodato && this.t > 0.9 && (sp < 0.7 || this.t > 2.6)) { const yaw = Math.atan2(this.g.io.x - p.x, this.g.io.z - p.z); this.yaw = yaw; const q = c.rialza(yaw, 0.85); const { lx, lz } = this.g.casa, aperto = this.g.casa.luogo === 'paese', fuori = !aperto && (q.x < -LX - 0.2 || q.z < -LZ - 0.2); let x = T.MathUtils.clamp(q.x, fuori ? -LX - 2 : -lx + 0.45, lx - 0.45), z = T.MathUtils.clamp(q.z, fuori ? -LZ - 2.2 : -lz + 0.45, lz - 0.45); if (fuori && q.x < -LX - 0.2) x = Math.min(x, -LX - 1); else if (fuori) z = Math.min(z, -LZ - 1); if (this.g.casa.luogo === 'casa' && Math.abs(x - DIV) < 0.45 && Math.abs(z) > ARCO - 0.3) x = DIV + (this.g.io.x > DIV ? 0.6 : -0.6); this.caps.setEnabled(true); this.caps.setTranslation({ x, y: 0.86 * c.t.s, z }, true); this.vel.set(0, 0, 0); this.pos.set(x, 0, z); this.investiti.clear(); this.grinta = 2.4; this.pausa = 0.05; this.passa('rialza'); }
  }
  private sofferto(d: number) { this.vita = Math.max(0, this.vita - d); if (!this.vivo && !this.morte) { this.morte = true; if (this.corpo.floscio) this.passa('ko'); else { this.liberaPreda(); this.crolla(new T.Vector3(S(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(-0.8 + Math.random() * 1.6), 0.2); } this.g.morto(this); } }
  sparito = false; /** resta giù finché non finisce la scena */ inchiodato = false;
  butta() { this.liberaPreda(); this.corpo.butta(this.g.scena); if (!this.sparito) mondo.removeRigidBody(this.caps); this.sparito = true; }

  // ---------- pose ----------
  private riposo(): Posa {
    const f = this.fase; if (!this.ostile) return { petto: [0.03 + 0.02 * S(f * 1.6), 0, 0.03 * S(f * 0.7)], testa: [0.02, 0.12 * S(f * 0.6), 0], brL: [0.04, 0, 0.1], brR: this.parla > 0 ? [-0.7 + 0.2 * S(f * 6), 0, -0.2] : [0.04, 0, -0.1], avL: [-0.22, 0, 0], avR: this.parla > 0 ? [-1.1 + 0.25 * S(f * 7), 0, 0] : [-0.25, 0, 0], coL: [-0.02, 0, 0.04], coR: [0.02, 0, -0.04], stL: [0.05, 0, 0], stR: [0.05, 0, 0] };
    switch (this.specie) {
      case 'fantasma': return { petto: [0.08 + 0.04 * S(f * 1.7), 0, 0.05 * S(f * 1.1)], testa: [0.28, 0.1 * S(f * 0.9), 0.22 * S(f * 0.7)], brL: [-0.15 + 0.08 * S(f * 1.6), 0, 0.22], brR: [-0.12 + 0.08 * S(f * 1.5 + 1), 0, -0.22], avL: [-0.45, 0, 0], avR: [-0.4, 0, 0], maL: [-0.3 + 0.2 * S(f * 3), 0, 0], maR: [-0.3 + 0.2 * S(f * 3.3), 0, 0], coL: [0.05, 0, 0], coR: [0.12, 0, 0], stL: [0.18, 0, 0], stR: [0.3, 0, 0] };
      case 'bigfoot': return { petto: [0.42 + 0.05 * S(f * 1.8), 0, 0], testa: [-0.32, 0.1 * S(f), 0], brL: [-0.25, 0, 0.28 + 0.03 * S(f * 1.8)], brR: [-0.25, 0, -0.28], avL: [-0.5, 0, 0], avR: [-0.5, 0, 0], coL: [-0.3, 0, 0.12], stL: [0.5, 0, 0], coR: [-0.2, 0, -0.12], stR: [0.4, 0, 0], giu: 0.06 };
      case 'alieno': return { petto: [0.12, 0, 0.03 * S(f * 3)], testa: [0, 0.2 * S(f * 1.3), 0.15 * S(f * 2.1)], brL: [-0.5, 0, 0.2], brR: [-0.9, 0, -0.1], avL: [-0.9, 0, 0], avR: [-0.7, 0, 0], coL: [-0.2, 0, 0.05], stL: [0.35, 0, 0], coR: [-0.1, 0, -0.05], stR: [0.25, 0, 0], giu: 0.03 };
      case 'diavolo': return { petto: [-0.05 + 0.03 * S(f * 1.4), 0, 0], testa: [0.12, 0.08 * S(f), 0], brL: [0.1, 0, 0.5], avL: [-1.5, 0, 0], brR: [-0.55, 0, -0.25], avR: [-0.7, 0, 0], coL: [-0.08, 0, 0.1], coR: [0.05, 0, -0.1], stL: [0.1, 0, 0], stR: [0.05, 0, 0] };
      default: return { petto: [0.18 + 0.03 * S(f * 3), 0.25, 0], testa: [-0.1, -0.2, 0], brL: [-0.9, 0, 0.25], avL: [-1.3, 0, 0], brR: [-0.6, 0, -0.35], avR: [-1.2 + 0.1 * S(f * 3), 0, 0], coL: [-0.4, 0, 0.1], stL: [0.5, 0, 0], coR: [0.15, 0, -0.1], stR: [0.4, 0, 0], giu: 0.05 };
    }
  }
  private cammina(v: number): Posa {
    const r = this.riposo(), a = Math.min(1, v / 3), w = this.fase * (2.6 + v * 1.7) / Math.sqrt(this.corpo.t.s), s = S(w), A = (0.4 + 0.35 * a);
    if (this.specie === 'fantasma') { r.petto = [0.3, 0, 0.06 * S(w)]; r.brL = [-1.1 + 0.15 * S(w), 0, 0.15]; r.brR = [-1.0 - 0.15 * S(w), 0, -0.15]; r.avL = [-0.35, 0, 0]; r.avR = [-0.45, 0, 0]; r.maL = [0.5, 0, 0]; r.maR = [0.5, 0, 0]; r.coL = [0.25 + 0.2 * s, 0, 0]; r.coR = [0.25 - 0.2 * s, 0, 0]; r.stL = [0.5, 0, 0]; r.stR = [0.6, 0, 0]; return r; }
    r.coL = [-0.12 + s * -A, 0, 0.05]; r.coR = [-0.12 + s * A, 0, -0.05]; r.stL = [0.2 + Math.max(0, Math.cos(w)) * A * 1.7, 0, 0]; r.stR = [0.2 + Math.max(0, -Math.cos(w)) * A * 1.7, 0, 0]; r.giu = (r.giu ?? 0) * 0.5 + 0.03 * Math.abs(S(w));
    const b = r.brL!, d = r.brR!; r.brL = [b[0] + s * A * 0.8, 0, b[2]]; r.brR = [d[0] - s * A * 0.6, 0, d[2]]; r.petto = [(r.petto![0] ?? 0) + 0.1 * a, 0.12 * s, 0.05 * S(w)];
    const z = this.zoppo; if (z > 0.25) { // zoppica: la gamba ferita resta tesa e trascinata, il corpo ci crolla sopra a ogni passo e una mano la stringe
      const L = this.ferite.gambaL > this.ferite.gambaR, l = L ? 1 : -1, peso = Math.max(0, L ? s : -s), co: [number, number, number] = [0.1 + (L ? -s : s) * A * (1 - 0.75 * z), 0, l * 0.12], st: [number, number, number] = [0.08 + 0.1 * (1 - z), 0, 0]; if (L) { r.coL = co; r.stL = st; } else { r.coR = co; r.stR = st; }
      r.giu = (r.giu ?? 0) + 0.13 * z * peso; r.petto = [r.petto[0] + 0.28 * z, 0.1 * s, -l * (0.1 + 0.27 * peso) * z]; r.testa = [-0.2, 0, l * 0.12 * z]; if (z > 0.5) { if (L) { r.brL = [-0.35, 0, -0.05]; r.avL = [-0.45, 0, 0]; } else { r.brR = [-0.35, 0, 0.05]; r.avR = [-0.45, 0, 0]; } } }
    return r;
  }
  private caricaBraccio(t: number): Posa { const r = this.riposo(), l = this.lato > 0; const su: [number, number, number] = [-2.5 - 0.1 * S(t * 30), 0, l ? 0.5 : -0.5]; r.petto = [-0.15, l ? 0.65 : -0.65, 0]; r.testa = [0.05, l ? -0.5 : 0.5, 0]; if (l) { r.brL = su; r.avL = [-1.1, 0, 0]; } else { r.brR = su; r.avR = [-1.1, 0, 0]; } r.coL = [-0.35, 0, 0.1]; r.stL = [0.45, 0, 0]; r.giu = 0.06; return r; }
  private stende(): Posa { const r = this.riposo(), l = this.lato > 0; const g: [number, number, number] = [-1.05, 0, l ? -0.35 : 0.35]; r.petto = [0.5, l ? -0.7 : 0.7, 0]; r.testa = [-0.4, l ? 0.5 : -0.5, 0]; if (l) { r.brL = g; r.avL = [-0.1, 0, 0]; r.maL = [-0.3, 0, 0]; } else { r.brR = g; r.avR = [-0.1, 0, 0]; r.maR = [-0.3, 0, 0]; } r.coL = [-0.7, 0, 0]; r.stL = [0.7, 0, 0]; r.coR = [0.5, 0, 0]; r.stR = [0.2, 0, 0]; r.giu = 0.09; r.avanti = 0.12; return r; }
}

// ---------- colpi a distanza ----------
interface Colpo { p: T.Vector3; v: T.Vector3; m: T.Object3D; vita: number; fuoco: boolean; danno: number; mio: boolean }
export const colpi: Colpo[] = [];
function spara(g: Gioco, p: T.Vector3, d: T.Vector3, fuoco: boolean, danno: number) {
  const m = new T.Group(); const c = new T.Color().setRGB(...((fuoco ? [4, 1.3, 0.25] : [0.6, 3.6, 1]) as [number, number, number]));
  for (const [s, k] of [[0.075, 1], [0.05, 1.7]]) { const x = new T.Mesh(new T.IcosahedronGeometry(s * (fuoco ? 1.7 : 1), 0), new T.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) })); x.scale.z = fuoco ? 1.4 : 3; m.add(x); }
  m.position.copy(p); m.lookAt(p.clone().add(d)); g.scena.add(m); colpi.push({ p: p.clone(), v: d.clone().multiplyScalar(fuoco ? 8.5 : 10.5), m, vita: 3, fuoco, danno: danno * (fuoco ? 0.9 : 1), mio: false }); if (fuoco) suono.fuoco(); else suono.laser(); g.fx.lampo(p, fuoco ? 0xff7a2a : 0x66ff99, 14);
}
export function muoviColpi(g: Gioco, nemici: Nemico[], dt: number, occhi: T.Vector3) {
  for (let i = colpi.length - 1; i >= 0; i--) {
    const c = colpi[i]; c.vita -= dt; const l = c.v.length() * dt, d = c.v.clone().normalize(); let fine = c.vita <= 0;
    const h = dt > 0 ? mondo.castRay(new R.Ray(c.p, d), l + 0.05, true, undefined, strato(IO, CASA | MOBILE)) : null; if (h) fine = true;
    c.p.addScaledVector(c.v, dt); c.m.position.copy(c.p); c.m.rotateZ(dt * 9); if (Math.random() < dt * 30) g.fx.schegge(c.p, 1, c.fuoco ? 0xff7a1a : 0x66ff99, { luce: true, v: 0.6, g: 0, s: c.fuoco ? 0.05 : 0.025, vita: 0.45 });
    if (!c.mio && c.p.distanceTo(occhi) < 0.55) { const e = g.prendoColpo(c.danno, c.p.clone().sub(c.v), 4); if (e === 'contro') { c.mio = true; c.v.multiplyScalar(-1.6); c.vita = 3; const n = nemici.filter((x) => x.colpibile).sort((a, b) => a.pos.distanceTo(c.p) - b.pos.distanceTo(c.p))[0]; if (n) c.v.copy(n.centro().sub(c.p).normalize().multiplyScalar(17)); c.m.lookAt(c.p.clone().add(c.v)); } else if (e !== 'niente') fine = true; }
    if (c.mio) for (const n of nemici) if (n.colpibile && n.centro().distanceTo(c.p) < 0.6) { n.subisci(34, c.v.clone().normalize(), { vola: n.d.volo * 0.7 }); fine = true; break; }
    if (fine) { g.fx.schegge(c.p, 14, c.fuoco ? 0xff7a1a : 0x7dffa8, { luce: true, v: 3, g: 4, s: 0.045, vita: 0.6 }); g.fx.lampo(c.p, c.fuoco ? 0xff7a2a : 0x66ff99, 16); if (c.fuoco) { g.casa.onda(c.p.clone().setY(0), 1.8, 5, 0.6, 0.6); suono.fuoco(); } g.scena.remove(c.m); colpi.splice(i, 1); }
  }
}
export function togliColpi(sc: T.Scene) { for (const c of colpi) sc.remove(c.m); colpi.length = 0; }
export { SANGUE };
