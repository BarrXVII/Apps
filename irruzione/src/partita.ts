/** La partita dal vivo: concorrenti guidati dal computer, rientri, eliminazioni. */
import * as T from 'three';
import type { Gioco } from './gioco';
import { Nemico, type Preda } from './nemici';
import type { Zona, Osso } from './corpo';
import { ZONE, monta } from './dati';
import { illumina } from './luce';
import type { Frase } from './voci';
import type { V } from './mondo';
import { CLASSI, MANI, Punteggio, zainoDi, type IdClasse, type Sfida, type Sfidato } from './sfida';
const cl = T.MathUtils.clamp, rn = (a = 1) => (Math.random() * 2 - 1) * a;
const SUE: Partial<Record<Frase, true>> = { contatto: true, ricarico: true, ferito: true, gamba: true, copri: true, giro: true, stordito: true, preso: true };

/** Un concorrente: stesso corpo e stessi sensi dei nemici, ma sceglie da sé con chi prendersela e non si arrende mai. */
export class Sfidante extends Nemico {
  bersaglio: Preda | null = null; protetto = 0; rinasce = 0; calmoDa = 0; private spinge = 0; private meta = 0; readonly s: Sfidato; private segno?: T.Sprite; private indeciso = 0; private furtivo = false;
  constructor(g: Gioco, c: Sfidato) { super(g, c); this.s = c; this.squadra = c.squadra; this.lontano = 38; this.dati = monta(c.arma!, CLASSI[c.classe].pezzi); }
  override get preda(): Preda { return this.bersaglio ?? this.g.io; }
  override async nasci() { await super.nasci(); this.stato = 'cerca'; this.attesa = Math.random() * 0.6; if (this.g.partita!.p.s.modo === 'squadre') this.vesti(this.squadra === 0 ? 0x2f6fe0 : 0xd0301c); }
  /** Una fascia al braccio dice da che parte sta; sopra i tuoi c'è anche un segno. */
  private vesti(colore: number) {
    this.corpo.radice.updateMatrixWorld(true); for (const l of ['l', 'r'] as const) { const b = this.corpo.ossa[`upperarm_${l}`], f = this.corpo.ossa[`lowerarm_${l}`], d = f.position, k = b.getWorldScale(new T.Vector3()).x, m = new T.Mesh(new T.CylinderGeometry(0.064, 0.058, 0.075, 18, 1, true), illumina(new T.MeshStandardMaterial({ color: colore, roughness: 0.8, side: T.DoubleSide }), 'sonde', this.corpo.cubo)); m.scale.setScalar(1 / k); m.position.copy(d).multiplyScalar(0.52); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize().negate()); m.castShadow = true; b.add(m); }
    if (this.squadra === 0) { this.segno = new T.Sprite(new T.SpriteMaterial({ map: freccia(), transparent: true, depthWrite: false, fog: false, color: new T.Color(1.6, 1.9, 2.6) })); this.segno.scale.setScalar(0.17); this.corpo.radice.add(this.segno); }
  }
  override dice(f: Frase, x = '', forza = 1) { return SUE[f] ? super.dice(f, x, forza) : false; }
  override intimato() { /* nessuno si arrende */ } override arrenditi() {} override perdeAnimo() {} override soccorri() { return false; }
  override acceca(k: number) { if (!this.vivo) return; this.accecato = Math.max(this.accecato, 2.4 * k + 0.6); this.visto = false; this.dice('stordito', '', 1.1); }
  override sente(p: V, raggio: number, tipo: string, da = 0) {
    if (!this.vivo || da === this.squadra || this.visto) return; const a = this.testa(), d = Math.hypot(p.x - a.x, p.z - a.z); if (d > raggio / (1 + this.g.casa.mondo.muri(a, { x: p.x, y: 1.2, z: p.z }) * 0.4)) return;
    this.ultima.set(p.x + rn(0.3 + d * 0.05), 1.3, p.z + rn(0.3 + d * 0.05)); if (this.stato === 'combatte') return; if (d < 6 || tipo !== 'sparo') { this.guarda.copy(this.ultima); if (d < 7) { this.attesa = 0.5 + Math.random() * 0.6; this.ferma(); this.indeciso = 1; } } else if (this.g.t - this.meta > 2.5 && Math.random() < 0.55) this.verso(p.x, p.z);
  }
  private verso(x: number, z: number) { this.meta = this.g.t; const r = Math.random(); this.furtivo = r > 0.84; const v = (this.furtivo ? 1.5 : r < 0.62 ? 4 : 2.9) * CLASSI[this.s.classe].vel; if (!this.vai(x, z, v)) { const q = this.g.pianta.posti[(Math.random() * this.g.pianta.posti.length) | 0]; this.vai(q.p[0], q.p[1], v); } }
  override colpisci(d: number, z: Zona, dir: T.Vector3, o: Osso, mio: boolean) {
    if (!this.vivo) { this.corpo.spingi(o, dir.clone().multiplyScalar(1.6)); return; } if (this.protetto > 0) return; const P = this.g.partita!, da = this.g.tiratore, gb = CLASSI[this.s.classe].giubbotto; let q = d * ZONE[z]; if (z === 'petto' || z === 'pancia') q *= gb === 'pesante' ? 0.45 : gb === 'leggero' ? 0.66 : 1;
    this.vita -= q; this.calmoDa = 0; this.corpo.colpito(dir, o); this.tuffoT = Math.min(this.tuffoT, 0.15); this.g.au.suona('colpo_carne', this.testa(), { vol: 0.7 }); if (z === 'gamba') this.corpo.zoppo = 1; this.sotto = Math.min(1, this.sotto + 0.3); if (mio) { this.g.conto.aSegno = Math.min(this.g.conto.sparati, this.g.conto.aSegno + 1); this.colpitoDaMe = true; } else this.colpitoDaMe = false;
    if (this.vita <= 0) { this.vita = 0; P.preso(this, da, z); this.cade(dir, o, false); return; } this.dice(z === 'gamba' ? 'gamba' : 'ferito', '', 0.9);
    const c: Preda = da ?? this.g.io; if (!this.visto) { this.ultima.copy(c.occhio); this.guarda.copy(c.occhio); if (this.stato !== 'combatte') { this.stato = 'combatte'; this.ferma(); this.bersaglio = c; this.vista = this.g.t - 0.3; this.tVede = 0; this.reagisce = 0.25; } }
  }
  protected override mente() {
    if (this.accecato > 0) { this.visto = false; return; } let m: Preda | null = null, mv = 0.012; for (const q of this.g.partita!.rivali(this.squadra)) { const v = this.quantoVede(q) * (q === this.bersaglio ? 1.8 : 1); if (v > mv) { mv = v; m = q; } }
    this.visto = !!m; if (!m) return; const M = MANI[this.g.partita!.p.s.mano]; if (m !== this.bersaglio || this.g.t - this.vista > 1.6) { this.bersaglio = m; this.tVede = 0; this.sparati = 0; this.reagisce = cl(0.24 + 0.05 / mv, 0.28, 1) * M.reagisce * (this.s.classe === 'tiratore' ? 1.15 : 1); }
    this.ultima.copy(m.occhio); this.vista = this.g.t; if (this.stato !== 'combatte') { this.stato = 'combatte'; this.ruolo = 'tiene'; this.ferma(); if (Math.random() < 0.5) { this.dice('contatto', '', 0.9); this.corpo.fai('avanti', 0.8); } }
  }
  protected override azione(dt: number) {
    if (this.manovra) return; const C = this.corpo, K = CLASSI[this.s.classe]; if (this.accecato > 0) { this.accecato -= dt; C.posa = 'accucciato'; C.paura = 1; this.ferma(); return; } C.paura = 0;
    if (this.stato === 'combatte') { this.combatte(dt); this.spinge -= dt; if (this.stato !== 'combatte') { this.attesa = 0; return; } const d = this.p.distanceTo(this.preda.p); if (this.visto && this.arrivato && this.spinge < 0 && d > K.sta * 1.25) { this.spinge = 1.5 + Math.random() * 2; const k = Math.min(0.6, 1 - K.sta / d); this.vai(this.p.x + (this.preda.p.x - this.p.x) * k, this.p.z + (this.preda.p.z - this.p.z) * k, (d > K.sta * 2 ? 3.4 : 2.5) * K.vel); } else if (!this.visto && this.arrivato && this.g.t - this.vista > (K.arma === 'cecchino' ? 3 : 1.1)) { this.stato = 'cerca'; this.verso(this.ultima.x, this.ultima.z); } return; }
    // gira la mappa: verso dove li ha sentiti, o verso un punto nuovo
    C.sporge = 0; C.chino = !this.arrivato && this.furtivo ? 0.75 : 0; C.posa = this.visto || this.indeciso ? 'mira' : 'bassa'; if (this.arrivato) { this.attesa -= dt; if (!this.indeciso) { const a = C.verso + Math.sin(this.g.t * 1.7 + this.c.id) * 0.9; this.guarda.set(this.p.x + Math.sin(a) * 5, 1.35, this.p.z + Math.cos(a) * 5); } if (this.attesa < 0) { this.attesa = K.arma === 'cecchino' ? 1.5 + Math.random() * 3 : 0.15 + Math.random() * 0.9; if (this.indeciso) { this.indeciso = 0; this.verso(this.ultima.x, this.ultima.z); } else { const q = this.g.partita!.dove(this); this.verso(q[0], q[1]); } } } else { this.indeciso = 0; const a = C.moto ?? C.verso; this.guarda.set(this.p.x + Math.sin(a) * 5, 1.35, this.p.z + Math.cos(a) * 5); }
  }
  override passo(dt: number) {
    const C = this.corpo; C.luce(this.g.casa.sonde); if (this.segno) { this.segno.visible = this.vivo; this.segno.position.y = 2.02 - C.chino * 0.35; } if (C.morto) return; this.protetto -= dt; this.sotto = Math.max(0, this.sotto - dt * 0.6); this.calmoDa += dt; if (this.calmoDa > 5 && this.vita < 100) { this.vita = Math.min(100, this.vita + dt * (this.s.classe === 'medico' ? 22 : 11)); if (this.vita > 80) C.zoppo = 0; }
    this.pensa -= dt; if (this.pensa <= 0) { this.pensa = 0.1 + Math.random() * 0.05; this.mente(); } this.azione(dt); this.cammina(dt, this.stato === 'combatte' && (this.arrivato || this.visto || this.g.t - this.vista < 0.8)); C.aggiorna(dt);
  }
  torna(x: number, z: number, g: number) { const C = this.corpo; this.manovra = null; C.verso = g; C.rinasci(); C.pos.set(x, 0, z); this.vita = 100; this.aTerra = false; this.armaCaduta = false; this.disarmato = false; this.stato = 'cerca'; this.bersaglio = null; this.visto = false; this.accecato = this.sotto = 0; this.ricarica = 0; this.colpi = this.dati.colpi; this.protetto = 1.6; this.attesa = 0; this.indeciso = 0; this.ferma(); this.impugna(); this.guarda.set(x + Math.sin(g) * 4, 1.35, z + Math.cos(g) * 4); C.mira.copy(this.guarda); C.aggiorna(0.01); }
}

export class Partita {
  p: Punteggio; t: number; classe: IdClasse; private finto = false; protettoIo = 1.6; rientro = 0; preda = ''; get zaino() { return this._z; } private _z; private chiHaPreso: number | null = null;
  constructor(private g: Gioco, readonly s: Sfida) { this.p = new Punteggio(s, g.mis.cattivi as Sfidato[]); this.t = s.durata; this.classe = s.classe; this._z = zainoDi(this.classe); }
  get K() { return CLASSI[this.classe]; } get altri() { return this.g.nemici as Sfidante[]; }
  rivali(sq: number): Preda[] { const l: Preda[] = this.altri.filter((n) => n.squadra !== sq && n.vivo && n.protetto <= 0); if (sq !== 0 && !this.g.io.morto && this.protettoIo <= 0) l.push(this.g.io); return l; }
  ostile(a: Nemico | null, b: Nemico | null) { return (a?.squadra ?? 0) !== (b?.squadra ?? 0); }
  /** Dove andare: di solito verso la zona calda, ogni tanto a guardare altrove. */
  dove(n: Sfidante): [number, number] { const P = this.g.pianta.posti, vivi = this.rivali(n.squadra); if (vivi.length && Math.random() < 0.62) { const q = vivi.map((v) => ({ v, d: v.p.distanceTo(n.p) + Math.random() * 9 })).sort((a, b) => a.d - b.d)[0].v.p; const l = P.map((x) => ({ x, d: Math.hypot(x.p[0] - q.x, x.p[1] - q.z) + Math.random() * 5 })).sort((a, b) => a.d - b.d)[0].x; return l.p; } const l = P.filter((x) => { const d = Math.hypot(x.p[0] - n.p.x, x.p[1] - n.p.z); return d > 4 && d < 20; }); return (l[(Math.random() * l.length) | 0] ?? P[0]).p; }
  /** Il posto più sicuro per rientrare: lontano da chi ti è contro, fuori dalla loro vista, vicino ai tuoi. */
  luogo(sq: number) { const M = this.g.casa.mondo, ne = this.rivali(sq), am = this.altri.filter((n) => n.vivo && n.squadra === sq); if (sq === 0 && !this.g.io.morto) am.push(this.g.io as never); const v = this.g.pianta.posti.map((q) => { const o = { x: q.p[0], y: 1.5, z: q.p[1] }; let d = 14, s = 0; for (const n of ne) { const k = Math.hypot(n.p.x - o.x, n.p.z - o.z); d = Math.min(d, k); if (k < 26 && M.libero(o, n.occhio)) s += 9; } let a = 12; for (const n of am) { const k = Math.hypot(n.p.x - o.x, n.p.z - o.z); if (k < 0.8) s += 20; a = Math.min(a, k); } return { q, v: d - s - (this.s.modo === 'squadre' && am.length ? a * 0.35 : 0) + Math.random() * 2.5 }; }).sort((a, b) => b.v - a.v)[0].q; return { x: v.p[0], z: v.p[1], g: (v.g * Math.PI) / 180 }; }
  preso(v: Sfidante, da: Nemico | null, z: Zona) { const k = da ? da.c.id : -1; this.p.segna(v.c.id, k); v.rinasce = 4 + Math.random() * 1.5; const S = this.g.ui; if (!da) { const f = this.p.io.fila; S.nota(`${v.nomeVoce} eliminato${z === 'testa' ? ', alla testa' : ''}${f >= 3 ? `. ${f} di fila` : ''}`, 2.2); this.g.au.suona('radio', null, { vol: 0.35 }); } this.fine(v, !da); }
  cadutoIo(perche: string) { const da = this.chiHaPreso; this.p.segna(-1, da); this.preda = da != null ? `Ti ha preso ${this.p.chi(da).nome}` : perche; this.rientro = 4; this.g.ui.rientro(this, true); this.fine(null, false); }
  colpitoIo(da: Nemico | null) { this.chiHaPreso = da ? da.c.id : null; }
  sceglie(c: IdClasse) { this.classe = c; this._z = zainoDi(c); this.p.io.classe = c; }
  private fine(v: Nemico | null, mio: boolean) { if (this.finto || !this.p.finita) return; this.chiude(v && mio ? v : null); }
  private chiude(v: Nemico | null) { this.finto = true; this.g.finePartita(v, this.p.esito === 'vinta'); }
  passo(dt: number) {
    if (this.finto) return; this.protettoIo -= dt; this.t -= dt; if (this.t <= 0) { this.chiude(null); return; } if (this.t < 30 && this.t + dt >= 30) this.g.ui.obiettivo('Ultimi trenta secondi');
    for (const n of this.altri) if (!n.vivo) { n.rinasce -= dt; if (n.rinasce <= 0) { const q = this.luogo(n.squadra); n.torna(q.x, q.z, q.g); } }
    if (this.g.io.morto) { this.rientro -= dt; if (this.rientro <= 0 && this.rientro + dt > 0) { const q = this.luogo(0); void this.g.io.rinasci(q.x, q.z, q.g).then(() => { this.protettoIo = 1.6; this.chiHaPreso = null; this.g.ui.rientro(this, false); }); } }
  }
  get scritta() { const m = Math.max(0, Math.ceil(this.t)), p = this.p; return `${this.s.modo === 'squadre' ? `Noi ${p.noi} · Loro ${p.loro}` : `Tu ${p.noi} · Primo ${Math.max(p.noi, p.loro)}`}\n${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
}
let fr: T.Texture | null = null; const freccia = () => { if (fr) return fr; const k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d')!; c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(14, 24); c.lineTo(32, 42); c.lineTo(50, 24); c.stroke(); fr = new T.CanvasTexture(k); fr.colorSpace = T.SRGBColorSpace; return fr; };
