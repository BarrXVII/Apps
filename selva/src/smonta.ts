/** Smontare pezzi e mobili: una parte dei materiali torna, e quello che c'era dentro non si perde mai. */
import { ARREDI, BESTIARIO, COLTURE, COSE, COTTURA, INCOLTO, LEGNAIE, PEZZI, resaArredo, resaPezzo, type Cosa, type Costo } from './dati';
import { Base, chiave, type Pezzo } from './base';
import { RECINTI } from './allevamento';
import { stanzaDi } from './altrove';
import { DEV } from './sviluppo';
import type { Posato } from './cantiere';
import type { Azione, Gioco } from './gioco';
export type Roba = Partial<Record<Cosa, number>>;
/** Tutto quello che un mobile tiene dentro o sopra: roba e tronchi. */
export function contenuto(a: Pick<Posato, 't' | 'tronchi' | 'acqua' | 'segno' | 'cose' | 'preda' | 'spiedi' | 'lega'>): { cose: Roba; tronchi: number } {
  const c: Roba = {}, piu = (k: Cosa, n: number | undefined) => { if (k in COSE && n && n > 0) c[k] = (c[k] ?? 0) + Math.floor(n); }, tutte = (q: Roba) => { for (const k in q) piu(k as Cosa, q[k as Cosa]); };
  if (a.t === 'orto') { const q = a.segno === INCOLTO ? null : COLTURE.find((w) => w.segno === a.segno) ?? COLTURE[0]; if (q) { if (a.acqua >= 1) tutte(q.resa); else piu(q.cosa, q.semi); } return { cose: c, tronchi: 0 }; }
  tutte(a.cose); if (a.t === 'essiccatoio') piu(a.segno === 2 ? 'coniglio' : 'carne', a.tronchi); const R = RECINTI[a.t]; if (R) { piu(R.animale, a.tronchi); for (let i = 2; i <= a.acqua; i += 2) tutte(R.cibo); }
  for (const q of a.spiedi ?? []) piu(q.t >= 1 ? COTTURA[q.c]?.in ?? q.c : q.c, 1); if (a.preda) tutte(BESTIARIO[a.preda].dopo); if (a.t === 'trappola' && a.acqua >= 2) tutte(BESTIARIO.lepre.dopo); piu('corda', a.lega?.length);
  return { cose: c, tronchi: LEGNAIE[a.t] ? a.tronchi : 0 };
}
/** «3 rami e 1 tronco», per dirlo a chi smonta. */
export function parole(c: Costo) { const l = (Object.keys(c) as (keyof Costo)[]).filter((k) => c[k]).map((k) => `${c[k]} ${k === 'tronco' ? (c[k] === 1 ? 'tronco' : 'tronchi') : c[k] === 1 && k === 'ramo' ? 'ramo' : c[k] === 1 && k === 'pietra' ? 'pietra' : c[k] === 1 && k === 'rottame' ? 'rottame' : COSE[k].nome.toLowerCase()}`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? ''; }
/** La conferma vale tre secondi, ma non subito: un doppio tocco scappato non smonta niente. */
const VALE = 3, PRESTO = 0.4;
export class Smonta {
  private q: { o: Pezzo | Posato; t: number; cade: number } | null = null; constructor(private G: Gioco) {}
  passo(dt: number) { if (this.q && (this.q.t -= dt) <= 0) this.q = null; }
  chiede(o: Pezzo | Posato) { return this.q?.o === o ? this.q : null; }
  private tocca(o: Pezzo | Posato, cade: () => number, fai: () => void) { const q = this.chiede(o); if (!q) { this.q = { o, t: VALE, cade: cade() }; this.G.au.suona('tocco', null, { vol: 0.6 }); return; } if (q.t > VALE - PRESTO) return; this.q = null; fai(); }
  private scritta(o: Pezzo | Posato) { const q = this.chiede(o); return !q ? 'Smonta' : q.cade ? `Conferma: ${q.cade === 1 ? 'ne crolla un altro' : `ne crollano altri ${q.cade}`}` : 'Conferma: smonta'; }
  // ── pezzi ──
  pezzo(b: Base, p: Pezzo): Azione { return { t: this.scritta(p), fn: () => this.tocca(p, () => { const d = Base.da(b.json()), q = d.pezzi.get(chiave(p)); return q ? d.togli(q).length : 0; }, () => this.viaPezzo(b, p)) }; }
  resa(p: Pezzo) { return parole(resaPezzo(p.t, p.grado, p.vita)) || 'niente: è troppo rovinato'; }
  private viaPezzo(b: Base, p: Pezzo) { const G = this.G, r = resaPezzo(p.t, p.grado, p.vita), c = b.mondo(p); if (b.pezzi.get(chiave(p)) !== p) return; G.can.abbatti(b, p); G.au.suona('crollo', c, { vol: 0.8 }); G.trauma = Math.min(1, G.trauma + 0.2); if (!G.creativa) G.mur.rendi(r); const s = parole(r); G.ui.nota(`Smontato: ${PEZZI[p.t].nome.toLowerCase()}${G.creativa ? '' : s ? `. Riprendi ${s}` : '. Era troppo rovinato: non resta niente'}`, 'bene'); }
  // ── mobili ──
  /** Perché adesso non si può, o niente. */
  vietato(a: Posato): string { const G = this.G, o = G.altro; if (a.segno === 1) return 'questo resta qui'; if (a.segno === DEV) return 'questa si toglie dalle Impostazioni'; if (a.t === 'radio' && G.finale) return 'la radio sta chiamando: difendila'; if (a.t === 'zattera' && (G.aBordo === a || G.nave.sulla(a) >= 0)) return 'c’è qualcuno a bordo'; if (a.t === 'carrello' && (G.carri.tiene === a || G.carri.occupato(a))) return 'qualcuno lo sta spingendo'; if (a.t === 'teleferica' && G.funi.impegnata(a)) return 'c’è qualcosa in viaggio sul cavo';
    if (a.t === 'botola') { const k = Math.round(a.acqua), giu = (x: number, z: number) => stanzaDi(x, z) === k; if (giu(G.io.x, G.io.z) || (o && giu(o.io.x, o.io.z))) return 'c’è qualcuno in cantina'; if (G.can.posati.some((q) => giu(q.x, q.z)) || G.ca.terra.some((q) => giu(q.x, q.z))) return 'prima svuota la cantina'; } return ''; }
  mobile(a: Posato): Azione { return { t: this.scritta(a), fn: () => { const no = this.vietato(a); if (no) { this.G.ui.nota(`Non si smonta: ${no}`, 'male'); this.G.au.suona('no', null, { vol: 0.5 }); return; } this.tocca(a, () => 0, () => this.viaMobile(a)); } }; }
  /** Che cosa torna in mano, detto prima di confermare. */
  avviso(a: Posato) { const c = contenuto(a), pieno = c.tronchi || Object.keys(c.cose).length; return `riprendi ${parole(resaArredo(a.t, a.vita)) || 'poco o niente'}${pieno ? ', più quello che contiene' : ''}`; }
  private viaMobile(a: Posato) { const G = this.G; if (!G.can.posati.includes(a) || this.vietato(a)) return; const r = resaArredo(a.t, a.vita), avanza = this.leva(a, true); if (!G.creativa) G.mur.rendi(r); const s = parole(r); G.au.suona('crollo', a, { vol: 0.6, tono: 1.2 }); G.ui.nota(`Smontato: ${ARREDI[a.t].nome.toLowerCase()}${!G.creativa && s ? `. Riprendi ${s}` : ''}${avanza ? '. Il resto è a terra' : ''}`, 'bene'); }
  /** Toglie un mobile e mette in salvo quello che tiene: prima nello zaino, se si vuole, e il resto a terra. Dice se qualcosa è rimasto a terra. */
  leva(a: Posato, zaino: boolean): boolean { const G = this.G, { cose, tronchi } = contenuto(a); if (a.t === 'botola') G.conti[`scavo${Math.round(a.acqua)}`] = a.tronchi; if (a.t === 'radio' && !G.finale) G.fatti.delete('radio'); G.can.leva(a); G.ui.rinfresca?.(a, true); let terra = false; if (zaino) for (const k in cose) { const c = k as Cosa; cose[c] = cose[c]! - G.da(c, cose[c]!, true); if (!cose[c]) delete cose[c]; } if (Object.keys(cose).length) { terra = true; G.ca.sparge(cose, a.x, a.y + 0.5, a.z); } if (tronchi) { if (zaino) { const n = G.mur.inSpalla(tronchi); if (n) { terra = true; G.ammucchia(n, a.x, a.y, a.z, a.g); } } else { terra = true; G.ammucchia(tronchi, a.x, a.y, a.z, a.g); } } return terra; }
}
