/** Carne che cade dalle prede, spiedi sul fuoco e trappole che scattano. */
import * as T from 'three';
import { BESTIARIO, COSE, COTTURA, TRAPPOLE, type Cosa, type Genere } from './dati';
import { carneFig, spiedo } from './fabbrica';
import { fagotto } from './fagotti';
import { pesceGeo } from './pesca';
import { quota } from './terreno';
import { piatto } from './scena';
import type { Creatura } from './creature';
import type { Posato } from './cantiere';
import type { Gioco, Oggetto } from './gioco';
interface ATerra { id: string; m: T.Mesh; c: Cosa; n: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; pieno: number; fermo: boolean }
interface Spiedo { g: T.Group; carne: T.Mesh; c: Cosa }
const uno = (f: () => T.BufferGeometry) => { let g: T.BufferGeometry | null = null; return () => (g ??= f()); }, grande = uno(() => carneFig(false).geo()), coscia = uno(() => carneFig(true).geo()), stecco = uno(() => spiedo().geo());
const CRUDA = new T.Color(0.5, 0.5, 0.42), COTTA = new T.Color(0.3, 0.3, 0.17), POSTI = 4, crude: Cosa[] = ['coniglio', 'carne', 'pesce', 'patata'], nomeC = (c: Cosa) => COSE[c].nome.toLowerCase();
export const forma = (c: Cosa) => (c === 'carne' || c === 'arrosto' ? grande() : c === 'coniglio' || c === 'coniglioarrosto' ? coscia() : c === 'pesce' || c === 'pescearrosto' ? pesceGeo() : fagotto(c));
/** Quanto regge un tipo prima di liberarsi. */
const forza: Partial<Record<Genere, number>> = { radice: 0.3, orso: 0.45, capo: 0.5 };
export class Caccia {
  terra: ATerra[] = []; private num = 0; private spiedi = new Map<Posato, Spiedo[]>(); private fra: { t: number; f: () => void }[] = []; private tRic = 0;
  constructor(private G: Gioco) {}
  // ── prede ──
  /** La preda lascia cadere quello che ha: i pezzi saltano fuori e rimbalzano a terra. */
  lascia(c: Creatura) { if (c.S.fam !== 'preda' && c.S.fam !== 'belva') return; c.frugato = true; const q = BESTIARIO[c.tipo].dopo; let i = 0; for (const k in q) { const cosa = k as Cosa, pezzi = COTTURA[cosa] ? q[cosa]! : 1; for (let j = 0; j < pezzi; j++) this.getta(cosa, q[cosa]! / pezzi, c.x, c.y + 0.35, c.z, 0.75 + i++ * 0.1); } this.fra.push({ t: 0.75, f: () => { this.G.ef.schegge(c.x, c.y + 0.35, c.z, [0x8c2a20, 0xb8453c, 0x7a4c2c], 18, 2.6, 0, 0, 0.05); this.G.au.suona('carne', c, { vol: 0.8 }); } }); }
  private getta(c: Cosa, n: number, x: number, y: number, z: number, fra: number) { const g = Math.random() * 6.28, v = 1.1 + Math.random() * 0.9, m = new T.Mesh(forma(c), piatto()); m.castShadow = true; m.scale.setScalar(0.001); m.rotation.y = g; this.G.s.sc.add(m); const q: ATerra = { id: `${this.G.rete?.ospite ? 'b' : 'a'}${this.num++}`, m, c, n, x, y, z, vx: Math.cos(g) * v, vy: 3.4 + Math.random(), vz: Math.sin(g) * v, t: -fra, pieno: 0, fermo: false }; this.terra.push(q); this.G.rete?.ev('co', q.id, c, n, x, y, z, q.vx, q.vy, q.vz, fra, g); }
  /** Un pezzo lasciato cadere dall'altro giocatore, o uno che ha raccolto. */
  arriva(id: string, c: Cosa, n: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, fra: number, g: number) { const m = new T.Mesh(forma(c), piatto()); m.castShadow = true; m.scale.setScalar(0.001); m.rotation.y = g; this.G.s.sc.add(m); this.terra.push({ id, m, c, n, x, y, z, vx, vy, vz, t: -fra, pieno: 0, fermo: false }); }
  presa(id: string, n: number) { const i = this.terra.findIndex((q) => q.id === id); if (i < 0) return; if (n > 0) this.terra[i].n = n; else { this.G.s.sc.remove(this.terra[i].m); this.terra.splice(i, 1); } }
  private cadono(dt: number) {
    const G = this.G, io = G.io; for (let i = this.terra.length - 1; i >= 0; i--) { const q = this.terra[i]; q.t += dt; if (q.t < 0) continue; q.m.scale.setScalar(Math.min(1, q.t * 6) * 1.15); if (!q.fermo) { q.vy -= 13 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.m.rotation.x += q.vy * dt * 2.2; q.m.rotation.y += dt * 4; const s = Math.max(quota(q.x, q.z), G.suolo(q.x, q.z, q.y + 0.2)) + 0.08; if (q.y < s) { q.y = s; if (q.vy < -1.4) { q.vy *= -0.38; q.vx *= 0.55; q.vz *= 0.55; G.au.suona('carne', q, { vol: 0.25, tono: 1.3 }); G.ef.polvere(q.x, q.y, q.z, 1, 0.3, 0x9c8a68, 0.2); } else { q.fermo = true; q.m.rotation.x = 0.1; } } q.m.position.set(q.x, q.y, q.z); }
      q.pieno -= dt; if (q.t > 0.8 && q.pieno <= 0 && !G.morto_ && Math.hypot(q.x - io.x, q.z - io.z) < 1.5 && Math.abs(q.y - io.y) < 1.6) this.raccogli(q); if (q.t > 400) { G.s.sc.remove(q.m); this.terra.splice(this.terra.indexOf(q), 1); } }
  }
  private raccogli(q: ATerra) { const G = this.G, n = G.da(q.c, q.n); if (!n) { q.pieno = 12; return; } if (n < q.n) { q.n -= n; q.pieno = 12; G.rete?.ev('cop', q.id, q.n); return; } G.rete?.ev('cop', q.id, 0); this.terra.splice(this.terra.indexOf(q), 1); G.au.suona('raccogli', q, { vol: 0.6 }); G.doni.push({ m: q.m, x: q.x, y: q.y - 0.2, z: q.z, t: 0.22, g: q.m.rotation.y }); }
  /** Pezzi troppo lontani per prenderli camminando: si guardano e si raccolgono. */
  guarda(prova: (t: number, f: () => Oggetto) => void, davanti: (x: number, y: number, z: number, m: number, r: number) => number) { for (const q of this.terra) if (q.fermo && Math.hypot(q.x - this.G.io.x, q.z - this.G.io.z) < 4) prova(davanti(q.x, q.y, q.z, 3.2, 0.4), () => ({ nome: COSE[q.c].nome, a: { t: 'Raccogli', fn: () => { q.pieno = 0; this.raccogli(q); } } })); }
  // ── cucina ──
  private cruda() { return crude.find((c) => this.G.n(c) > 0); }
  fuoco(a: Posato, nome: string, rami: () => void): Oggetto {
    const G = this.G, sp = (a.spiedi ??= []), pronte = sp.filter((q) => q.t >= 1), c = this.cruda(), acceso = a.fuoco > 0, posto = sp.length < POSTI, cuoci = c && acceso && posto ? { t: `Cuoci ${nomeC(c)} (${G.n(c)})`, fn: () => { G.borsa[c] = G.n(c) - 1; sp.push({ c, t: 0 }); G.prendi(a.x, a.y + 0.5, a.z); G.au.suona('accendi', a, { vol: 0.45 }); } } : undefined, legna = { t: acceso ? 'Aggiungi 2 rami' : 'Riaccendi, 2 rami', fn: rami };
    const cuoce = sp.filter((q) => q.t < 1), manca = cuoce.length ? Math.ceil(Math.max(...cuoce.map((q) => (1 - q.t) * COTTURA[q.c]!.t))) : 0, nota = !acceso ? (cuoce.length ? 'spento: la carne non cuoce' : 'spento') : cuoce.length ? `cuoce ancora ${manca} s` : a.fuoco > 1e8 ? undefined : `brucia ancora ${Math.ceil(a.fuoco / 60)} min`;
    const togli = pronte.length ? { t: pronte.length > 1 ? `Prendi l’arrosto (${pronte.length})` : `Prendi: ${nomeC(COTTURA[pronte[0].c]!.in)}`, fn: () => { let presi = 0; for (const q of pronte) if (G.da(COTTURA[q.c]!.in, 1)) { sp.splice(sp.indexOf(q), 1); presi++; } if (presi) { G.prendi(a.x, a.y + 0.5, a.z); G.fai('cuoci'); } } } : undefined;
    return { nome, nota, a: togli ?? cuoci ?? legna, b: togli ? cuoci ?? legna : cuoci ? legna : undefined };
  }
  /** Gli spiedi seguono quello che c'è sul fuoco: la carne gira, fuma e si scurisce. */
  private cuociono(dt: number) {
    const G = this.G; for (const a of G.can.posati) { const sp = a.spiedi; if (!sp) continue; let v = this.spiedi.get(a); if (!v) this.spiedi.set(a, (v = [])); while (v.length > sp.length) a.m!.remove(v.pop()!.g); while (v.length < sp.length) { const i = v.length, g = new T.Group(), s = new T.Mesh(stecco(), piatto()), carne = new T.Mesh(coscia(), piatto()); s.castShadow = carne.castShadow = true; g.add(s, carne); if (a.t === 'camino') { g.position.set(-0.3 + i * 0.2, 0.62, 0.5); g.rotation.y = Math.PI / 2; } else { const r = i * 1.571 + 0.5; g.position.set(Math.cos(r) * 0.2, 0.6 + (i % 2) * 0.05, Math.sin(r) * 0.2); g.rotation.y = Math.PI - r; } g.scale.setScalar(0.01); a.m!.add(g); v.push({ g, carne, c: 'coniglio' }); }
      sp.forEach((q, i) => { const w = v![i], era = q.t; if (w.c !== q.c) { w.c = q.c; w.carne.geometry = forma(q.c); } w.g.scale.setScalar(Math.min(1, w.g.scale.x + dt * 5)); if (a.fuoco > 0 && q.t < 1) { q.t = Math.min(1, q.t + dt / COTTURA[q.c]!.t); w.carne.rotation.x += dt * 1.5; const p = w.carne.getWorldPosition(new T.Vector3()); if (Math.random() < dt * 5) G.ef.fumi.metti({ x: p.x, y: p.y + 0.1, z: p.z, a: 0.1, b: 0.8, g: -0.2, d: 1.3, s: 0.07, cr: 2, k: new T.Color(0xcfc6b8) }); if (Math.random() < dt * 3) G.ef.scintille(p.x, p.y - 0.15, p.z, 2, 1.1, 0xffb050); if (era < 1 && q.t >= 1) { G.ef.scintille(p.x, p.y, p.z, 14, 1.6, 0xffd27a); G.au.suona('nota', a, { vol: 0.35 }); if (Math.hypot(a.x - G.io.x, a.z - G.io.z) < 30) G.ui.nota(`${COSE[COTTURA[q.c]!.in].nome} pronto`, 'bene'); } } const k = q.t * q.t * (3 - 2 * q.t); (w.carne.material as T.MeshLambertMaterial).color.copy(CRUDA).lerp(COTTA, k); w.carne.scale.setScalar(1.12 - k * 0.14); }); }
    for (const a of this.spiedi.keys()) if (!G.can.posati.includes(a)) { if (!G.rete?.ospite) for (const q of a.spiedi ?? []) this.getta(q.t >= 1 ? COTTURA[q.c]!.in : q.c, 1, a.x, a.y + 0.5, a.z, 0); this.spiedi.delete(a); }
  }
  // ── trappole ──
  azione(a: Posato, nome: string): Oggetto {
    const G = this.G, presa = a.t === 'trappola' ? (a.acqua >= 2 ? 'lepre' : null) : a.preda ?? null;
    if (presa) return { nome, nota: `ha preso: ${BESTIARIO[presa].nome.toLowerCase()}`, a: { t: 'Prendi la preda', fn: () => { const q = BESTIARIO[presa].dopo; for (const k in q) this.getta(k as Cosa, q[k as Cosa]!, a.x, a.y + 0.4, a.z, 0); a.preda = undefined; a.fuoco = 0; if (a.t === 'trappola') a.acqua = 1; const v = G.visti.get(presa) ?? { g: G.giorno, u: 0 }; v.u++; G.visti.set(presa, v); G.can.mostra(a); G.prendi(a.x, a.y + 0.2, a.z); G.au.suona('carne', a, { vol: 0.7 }); } } };
    if (a.t === 'filo') return { nome, nota: 'suona se qualcuno lo attraversa' }; if (a.t === 'trappola') return { nome, nota: 'armato: i conigli non lo vedono' };
    if (a.segno === 2) { const esca = a.t === 'gabbia'; return { nome, nota: esca ? 'serve un’altra esca' : a.t === 'tagliola' ? 'scattata' : 'scattato', a: { t: esca ? 'Riarma, 3 bacche' : 'Riarma', fn: () => { if (esca) { if (G.n('bacche') < 3) { G.ui.nota('Servono 3 bacche come esca', 'male'); return; } G.borsa.bacche = G.n('bacche') - 3; } a.segno = 0; a.fuoco = 0; a.mossa = -0.6; G.au.suona('legno', a, { vol: 0.8 }); G.prendi(a.x, a.y + 0.2, a.z); } } }; }
    return { nome, nota: a.t === 'gabbia' ? 'armata, con le bacche dentro' : a.t === 'tagliola' ? 'armata' : 'armato' };
  }
  avvisa(px: number, pz: number) { const G = this.G, x = px - G.io.x, z = pz - G.io.z, d = G.avanti(), av = x * d.x + z * d.z, de = -x * d.z + z * d.x; G.ui.nota(`I barattoli suonano ${Math.abs(av) > Math.abs(de) ? (av > 0 ? 'davanti a te' : 'alle tue spalle') : de > 0 ? 'a destra' : 'a sinistra'}`, 'male'); }
  private consuma(a: Posato) { a.segno = 2; a.mossa = 0; a.vita -= 14; }
  private scatta(a: Posato, c: Creatura) {
    const G = this.G, D = TRAPPOLE[a.t]!, s = Math.sin(a.g), o = Math.cos(a.g), k = forza[c.tipo] ?? 1; if (a.t === 'filo') { if (a.fuoco > 0) return; a.fuoco = 5; a.mossa = 0; for (let i = 0; i < 5; i++) this.fra.push({ t: i * 0.13, f: () => G.au.suona('ferro', a, { vol: 0.7, tono: 1.7 + (i % 3) * 0.22, rag: 30 }) }); if (c.minaccia || c.ostile) { this.avvisa(a.x, a.z); G.rete?.ev('fi', a.x, a.z); } return; }
    if (a.t === 'gabbia' || a.t === 'trappola') { this.cattura(a, c.tipo); G.creature.splice(G.creature.indexOf(c), 1); c.via(G.s.sc); return; }
    this.consuma(a); const via = (): void => { G.trauma = Math.min(1, G.trauma + (Math.hypot(a.x - G.io.x, a.z - G.io.z) < 12 ? 0.25 : 0)); };
    if (a.t === 'tagliola') { G.au.suona('ferro', a, { vol: 1.3, tono: 0.7, rag: 24 }); G.ef.scintille(a.x, a.y + 0.2, a.z, 22, 3, 0xffd9a0); c.soffre(G, D.male, 0, 0); c.trattieni(D.tiene * k, a.x, a.z); via(); }
    else if (a.t === 'cappio') { G.au.suona('corda', a, { vol: 1.4, tono: 0.7, rag: 24 }); G.au.suona('crepa', a, { vol: 0.7, tono: 1.4 }); G.ef.foglie(a.x, a.y + 0.2, a.z, [0x5d8f3c, 0x9b6f43], 24, 2.4); c.soffre(G, D.male, 0, 0); c.trattieni(D.tiene, a.x, a.z, 2.25); via(); }
    else if (a.t === 'frusta') { G.au.suona('scocca', a, { vol: 1.3, tono: 0.6, rag: 24 }); this.fra.push({ t: 0.13, f: () => { if (!c.viva) return; G.au.suona('conficca', a, { vol: 1.3, rag: 24 }); G.au.suona('legno', a, { vol: 1, tono: 0.7 }); G.ef.schegge(c.x, c.y + 1, c.z, [0xd2a262, 0x8c2a20], 26, 4.5, s * 0.5, o * 0.5, 0.06); c.soffre(G, D.male, s, o, c.S.h > 2.4 ? 1.4 : 2.7); via(); } }); }
    else { G.au.suona('crepa', a, { vol: 1, rag: 24 }); c.trattieni(0.3, c.x, c.z); this.fra.push({ t: 0.3, f: () => { G.terremoto(a.x, a.z, 0.55); G.au.suona('tonfo', a, { vol: 1.3, rag: 28 }); for (let i = 0; i < 6; i++) G.ef.polvere(a.x + Math.cos(i) * 0.9, a.y + 0.1, a.z + Math.sin(i) * 0.9, 3, 1.4, 0xa8977a, 0.4); if (!c.viva) return; c.soffre(G, D.male, 0, 0); if (c.viva) c.trattieni(D.tiene, c.x, c.z); } }); }
  }
  private cattura(a: Posato, t: Genere) { const G = this.G; a.preda = t; if (a.t === 'trappola') { a.acqua = 2; a.preda = undefined; a.mossa = 0; } else this.consuma(a); G.can.mostra(a); G.au.suona('legno', a, { vol: 0.8 }); if (Math.hypot(a.x - G.io.x, a.z - G.io.z) < 60) G.ui.nota(`${a.t === 'gabbia' ? 'La gabbia' : 'Il laccio'} ha preso: ${BESTIARIO[t].nome.toLowerCase()}`, 'bene'); }
  private attiva(a: Posato) { return a.t === 'trappola' ? a.acqua < 2 : a.t === 'filo' || a.segno !== 2; }
  private trappole(dt: number) {
    const G = this.G; if (G.rete?.ospite) { for (const a of G.can.posati) if (TRAPPOLE[a.t]) { a.mossa = (a.mossa ?? 9) + dt; G.can.molle(a); } return; } const ric = (this.tRic -= dt) < 0; if (ric) this.tRic = 2; for (const a of [...G.can.posati]) { const D = TRAPPOLE[a.t]; if (!D) continue; a.mossa = (a.mossa ?? 9) + dt; G.can.molle(a); if (a.t === 'filo') a.fuoco -= dt; if (a.vita <= 0 && (a.mossa ?? 0) > 1.2 && !a.preda && !G.creature.some((c) => c.trattenuta && Math.hypot(c.x - a.x, c.z - a.z) < 0.5)) { G.ui.nota('Una trappola si è rotta', 'male'); G.can.leva(a); continue; } if (!this.attiva(a) || a.mossa < 0) continue; const s = Math.sin(a.g), o = Math.cos(a.g), lz = a.t === 'frusta' ? 0.4 : a.t === 'schiaccia' ? 0.2 : 0;
      const piccola = a.t === 'gabbia' || a.t === 'trappola', lungi = G.distanza(a.x, a.z); for (const c of G.creature) { if (!c.viva || c.trattenuta || !D.chi.includes(c.tipo) || (G.pacifica && c.S.fam === 'gente') || Math.abs(c.y - a.y) > 1.2) continue; const dx = c.x - a.x, dz = c.z - a.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue; if (piccola && ric && lungi > 7 && c.stato === 'gira' && Math.hypot(dx, dz) < 26) c.verso(a.x, a.z); if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; const u = dx * o - dz * s, w = dx * s + dz * o - lz; if (a.t === 'filo' ? Math.abs(u) < D.r && Math.abs(w) < 0.4 : Math.hypot(u, w) < D.r) { this.scatta(a, c); break; } }
      if (piccola && this.attiva(a) && lungi > 16) { a.fuoco += dt; if (a.fuoco > 150 + (a.id % 5) * 25) this.cattura(a, a.t === 'gabbia' && a.id % 3 === 0 ? 'volpe' : 'lepre'); } }
  }
  /** Dopo una notte di sonno la carne è cotta e le trappole hanno lavorato. */
  cotte() { for (const a of this.G.can.posati) for (const q of a.spiedi ?? []) q.t = Math.max(q.t, a.fuoco > 0 ? 0.999 : q.t); }
  alba() { this.cotte(); for (const a of this.G.can.posati) { if ((a.t === 'gabbia' || a.t === 'trappola') && this.attiva(a) && Math.random() < 0.7) a.fuoco = 999; } }
  passo(dt: number) { for (let i = this.fra.length - 1; i >= 0; i--) if ((this.fra[i].t -= dt) <= 0) this.fra.splice(i, 1)[0].f(); this.G.con(1, () => { this.cadono(dt); this.cuociono(dt); }); this.trappole(dt); }
}
