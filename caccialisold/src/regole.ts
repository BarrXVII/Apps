/**
 * Le regole, senza grafica. Lo stato è un oggetto semplice che si salva in JSON.
 * `applica` controlla la mossa, aggiorna lo stato e restituisce gli eventi da raccontare.
 */
import { BIVIO, BOTTEGA, BOTTEGHE, CARTE, CASELLE, CURVA, DI_ZONA, LANA, MESI_BREVE, MESI_MAX, PARTENZA, RADUNO, STAGIONI, ZONE, type PedinaId } from './dati';

export const VERSIONE = 1;
export type Lunghezza = 'breve' | 'lunga';
export interface Giocatore { nome: string; ped: PedinaId; cpu: boolean; soldi: number; pecore: number; pos: number; vivo: boolean; bufera: boolean; gratis: boolean; chiesto: number }
export interface Possesso { g: number; liv: number; ip: boolean }
export interface Offerta { da: number; a: number; dai: number[]; vuoi: number[]; soldi: number; pecore: number }
export interface Debito { g: number; a: number; somma: number; causa: string; l?: number }
export type Fase = 'tira' | 'bivio' | 'compra' | 'asta' | 'scambio' | 'debito' | 'sagra' | 'fine' | 'finita';
export interface Stato {
  v: number; n: number; seme: number; mazzo: number[]; lung: Lunghezza; gio: Giocatore[]; turno: number; primo: number; mese: number; stag: number; fase: Fase;
  dadi: [number, number]; passi: number; rilancio: boolean; rilanciato: boolean; luoghi: Record<number, Possesso>; sagra: number;
  asta: { l: number; somma: number; chi: number; tocca: number; dentro: number[] } | null;
  scambio: (Offerta & { dopo: Fase }) | null; debiti: Debito[]; cantieri: number[]; proposte: number; classifica: number[] | null;
}
export type Mossa =
  | { m: 'tira' } | { m: 'bivio'; via: number } | { m: 'compra' } | { m: 'rinuncia' } | { m: 'offri'; somma: number } | { m: 'passa' }
  | { m: 'costruisci' | 'vendi' | 'ipoteca' | 'riscatta' | 'sagra'; l: number } | { m: 'proponi'; o: Offerta } | { m: 'accetta' } | { m: 'rifiuta' }
  | { m: 'paga' } | { m: 'fallisci' } | { m: 'fine' };
export type Evento =
  | { e: 'turno'; g: number } | { e: 'dadi'; g: number; a: number; b: number } | { e: 'passo'; g: number; da: number; a: number; ultimo: boolean }
  | { e: 'lana'; g: number; somma: number; pecore: number } | { e: 'soldi'; da: number; a: number; somma: number; causa: string; l?: number }
  | { e: 'acquisto'; g: number; l: number; somma: number } | { e: 'astaVia'; l: number } | { e: 'offerta'; g: number; somma: number } | { e: 'lascia'; g: number } | { e: 'astaVuota'; l: number }
  | { e: 'zona'; g: number; z: number } | { e: 'costruito'; g: number; l: number; liv: number } | { e: 'venduto'; g: number; l: number; liv: number } | { e: 'ipoteca'; g: number; l: number } | { e: 'riscatto'; g: number; l: number }
  | { e: 'carta'; g: number; c: number } | { e: 'pecore'; g: number; n: number } | { e: 'bufera'; g: number } | { e: 'sagra'; g: number; l: number } | { e: 'doppio'; g: number }
  | { e: 'stagione'; s: number } | { e: 'anno'; n: number } | { e: 'proposta'; da: number; a: number } | { e: 'scambio'; o: Offerta } | { e: 'rifiuto'; da: number; a: number }
  | { e: 'debito'; g: number; somma: number } | { e: 'bancarotta'; g: number; a: number } | { e: 'fine'; classifica: number[] };

export class MossaVietata extends Error {}
const no = (p: string): never => { throw new MossaVietata(p); };
const caso = (s: Stato) => { s.seme = (s.seme + 0x6d2b79f5) | 0; let t = Math.imul(s.seme ^ (s.seme >>> 15), 1 | s.seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function mescola(s: Stato) { s.mazzo = CARTE.map((_, i) => i); for (let i = s.mazzo.length - 1; i > 0; i--) { const j = Math.floor(caso(s) * (i + 1)); [s.mazzo[i], s.mazzo[j]] = [s.mazzo[j], s.mazzo[i]]; } }

export function nuova(chi: { nome: string; ped: PedinaId; cpu: boolean }[], lung: Lunghezza, seme: number): Stato {
  if (chi.length < 2 || chi.length > 4) throw new Error('Servono da 2 a 4 giocatori');
  const s: Stato = { v: VERSIONE, n: 0, seme: seme | 0, mazzo: [], lung, gio: chi.map((c) => ({ ...c, soldi: PARTENZA.soldi, pecore: PARTENZA.pecore, pos: RADUNO, vivo: true, bufera: false, gratis: false, chiesto: -9 })), turno: 0, primo: 0, mese: 0, stag: 0, fase: 'tira', dadi: [0, 0], passi: 0, rilancio: false, rilanciato: false, luoghi: {}, sagra: -1, asta: null, scambio: null, debiti: [], cantieri: [], proposte: 0, classifica: null };
  mescola(s); s.turno = s.primo = Math.floor(caso(s) * chi.length); return s;
}
export const vivi = (s: Stato) => s.gio.map((_, i) => i).filter((i) => s.gio[i].vivo);
export const anno = (s: Stato) => Math.floor(s.mese / 12);
export const ambito = (l: number) => { const z = CASELLE[l].zona; return z === undefined ? null : ZONE[z].ambito; };
export const zonaDi = (s: Stato, z: number) => { const g = s.luoghi[DI_ZONA[z][0]]?.g; return g !== undefined && DI_ZONA[z].every((l) => s.luoghi[l]?.g === g) ? g : -1; };
export const mieBotteghe = (s: Stato, g: number) => BOTTEGHE.filter((l) => s.luoghi[l]?.g === g).length;
export const costo = (l: number) => ZONE[CASELLE[l].zona!].costo;
/** Affitto con livello e proprietario dati: serve anche alle schede e al computer. */
export function affittoSe(s: Stato, l: number, liv: number, intera: boolean, stag = s.stag, sagra = s.sagra === l) {
  const c = CASELLE[l]; let a = c.prezzo! * CURVA[liv]; if (!liv && intera) a *= 2;
  if (STAGIONI[stag].ambito === ambito(l)) a *= 1.5; if (sagra) a *= 2; return Math.round(a * (1 + 0.2 * anno(s)));
}
export function affitto(s: Stato, l: number): number {
  const p = s.luoghi[l]; if (!p || p.ip) return 0;
  if (CASELLE[l].tipo === 'bottega') return Math.round(BOTTEGA.sosta[mieBotteghe(s, p.g) - 1] * (1 + 0.2 * anno(s)));
  return affittoSe(s, l, p.liv, zonaDi(s, CASELLE[l].zona!) === p.g);
}
export const valePegno = (l: number) => Math.round(CASELLE[l].prezzo! / 2), costaRiscatto = (l: number) => Math.round(CASELLE[l].prezzo! * 0.58), valeVendita = (l: number) => Math.round(costo(l) / 2);
export const miei = (s: Stato, g: number) => Object.keys(s.luoghi).map(Number).filter((l) => s.luoghi[l].g === g);
export const patrimonio = (s: Stato, g: number) => s.gio[g].vivo ? s.gio[g].soldi + s.gio[g].pecore * 20 + miei(s, g).reduce((t, l) => t + (s.luoghi[l].ip ? valePegno(l) : CASELLE[l].prezzo!) + (s.luoghi[l].liv ? s.luoghi[l].liv * costo(l) : 0), 0) : 0;
/** Quanto potrebbe mettere insieme vendendo e impegnando tutto. */
export const raccoglibile = (s: Stato, g: number) => s.gio[g].soldi + miei(s, g).reduce((t, l) => t + (s.luoghi[l].ip ? 0 : valePegno(l)) + (s.luoghi[l].liv ? s.luoghi[l].liv * valeVendita(l) : 0), 0);
/** Chi deve muovere adesso. */
export const chiTocca = (s: Stato) => s.fase === 'finita' ? -1 : s.fase === 'asta' ? s.asta!.tocca : s.fase === 'scambio' ? s.scambio!.a : s.fase === 'debito' ? s.debiti[0].g : s.turno;

const GESTIONE: Fase[] = ['tira', 'fine', 'compra', 'debito'];
/** Perché non si può, oppure null se si può. Lo usa anche l'interfaccia per spegnere i tasti. */
export function vieta(s: Stato, g: number, m: 'costruisci' | 'vendi' | 'ipoteca' | 'riscatta', l: number): string | null {
  const p = s.luoghi[l], G = s.gio[g]; if (!p || p.g !== g) return 'Non è tuo'; if (!GESTIONE.includes(s.fase) || chiTocca(s) !== g) return 'Aspetta il tuo turno';
  const z = CASELLE[l].zona;
  if (m === 'costruisci') {
    if (s.fase === 'debito' || s.fase === 'compra') return 'Non adesso'; if (z === undefined) return 'Nelle botteghe non si costruisce'; if (zonaDi(s, z) !== g) return 'Ti serve tutta la zona';
    if (DI_ZONA[z].some((k) => s.luoghi[k].ip)) return 'C’è un’ipoteca nella zona'; if (p.liv >= 4) return 'È già al massimo'; if (s.cantieri.includes(z)) return 'Un cantiere per zona a ogni turno'; if (!G.gratis && G.soldi < costo(l)) return 'Non hai abbastanza ducati';
  } else if (m === 'vendi') { if (!p.liv) return 'Non c’è niente da vendere'; }
  else if (m === 'ipoteca') { if (p.ip) return 'È già ipotecato'; if (z !== undefined && DI_ZONA[z].some((k) => s.luoghi[k]?.liv)) return 'Prima vendi le costruzioni della zona'; }
  else { if (!p.ip) return 'Non è ipotecato'; if (s.fase === 'debito') return 'Prima paga il debito'; if (G.soldi < costaRiscatto(l)) return 'Non hai abbastanza ducati'; }
  return null;
}
/** Controlla un'offerta di scambio. */
export function offertaNo(s: Stato, o: Offerta): string | null {
  const A = s.gio[o?.da], B = s.gio[o?.a], n = (x: unknown) => Number.isInteger(x);
  if (!A || !B || o.da === o.a || !A.vivo || !B.vivo || !Array.isArray(o.dai) || !Array.isArray(o.vuoi) || !n(o.soldi) || !n(o.pecore)) return 'Scambio non valido';
  if (new Set([...o.dai, ...o.vuoi]).size !== o.dai.length + o.vuoi.length) return 'Scambio non valido';
  const bloccato = (l: number, g: number) => !n(l) || s.luoghi[l]?.g !== g || (CASELLE[l].zona !== undefined && DI_ZONA[CASELLE[l].zona!].some((k) => s.luoghi[k]?.liv));
  if (o.dai.some((l) => bloccato(l, o.da)) || o.vuoi.some((l) => bloccato(l, o.a))) return 'Le zone con costruzioni non si scambiano';
  if (o.soldi > A.soldi || -o.soldi > B.soldi) return 'Non ci sono abbastanza ducati'; if (o.pecore > A.pecore || -o.pecore > B.pecore) return 'Non ci sono abbastanza pecore';
  const da = o.dai.length + (o.soldi > 0 ? 1 : 0) + (o.pecore > 0 ? 1 : 0), ri = o.vuoi.length + (o.soldi < 0 ? 1 : 0) + (o.pecore < 0 ? 1 : 0);
  return da && ri ? null : 'Ognuno deve dare qualcosa';
}

/** Applica la mossa di `g` a una copia: se è vietata lancia MossaVietata e lo stato resta com'era. */
export function applica(prima: Stato, g: number, m: Mossa): { s: Stato; ev: Evento[] } {
  const s: Stato = structuredClone(prima), ev: Evento[] = [], G = s.gio[g];
  if (!G || chiTocca(s) !== g) no('Non tocca a te');
  const F = (...f: Fase[]) => { if (!f.includes(s.fase)) no('Non si può adesso'); };
  const muovi = (da: number, a: number, somma: number, causa: string, l?: number) => { if (somma <= 0) return; if (da >= 0) s.gio[da].soldi -= somma; if (a >= 0) s.gio[a].soldi += somma; ev.push({ e: 'soldi', da, a, somma, causa, l }); };
  const deve = (chi: number, a: number, somma: number, causa: string, l?: number) => { if (somma <= 0) return; if (s.gio[chi].soldi >= somma && !s.debiti.length) muovi(chi, a, somma, causa, l); else { s.debiti.push({ g: chi, a, somma, causa, l }); if (s.debiti.length === 1) ev.push({ e: 'debito', g: chi, somma }); } };
  const intera = (l: number) => { const z = CASELLE[l].zona; if (z !== undefined && zonaDi(s, z) >= 0) ev.push({ e: 'zona', g: zonaDi(s, z), z }); };
  const prendi = (chi: number, l: number) => { s.luoghi[l] = { g: chi, liv: 0, ip: false }; };
  const pecore = (chi: number, n: number) => { const q = Math.max(-s.gio[chi].pecore, n); if (q) { s.gio[chi].pecore += q; ev.push({ e: 'pecore', g: chi, n: q }); } };
  const stagione = (q: number) => { s.stag = q; ev.push({ e: 'stagione', s: q }); };
  /** chiude la sosta: prima i debiti, poi rilancio o fine turno */
  const dopo = () => { if (s.classifica) return; if (s.debiti.length) { s.fase = 'debito'; return; } if (!s.gio[s.turno].vivo) return prossimo(); s.fase = s.rilancio ? 'tira' : 'fine'; if (s.rilancio) { s.rilancio = false; s.rilanciato = true; } };
  const finita = () => { s.classifica = s.gio.map((_, i) => i).sort((a, b) => patrimonio(s, b) - patrimonio(s, a) || Number(s.gio[b].vivo) - Number(s.gio[a].vivo)); s.fase = 'finita'; s.asta = s.scambio = null; s.debiti = []; ev.push({ e: 'fine', classifica: s.classifica }); };
  const prossimo = () => {
    let t = s.turno; do { t = (t + 1) % s.gio.length; if (t === s.primo) { s.mese++; if (s.mese % 12 === 0) ev.push({ e: 'anno', n: anno(s) }); if (s.mese >= (s.lung === 'breve' ? MESI_BREVE : MESI_MAX)) return finita(); if (s.mese % 3 === 0) stagione((s.stag + 1) % 4); } } while (!s.gio[t].vivo);
    s.turno = t; s.fase = 'tira'; s.cantieri = []; s.proposte = 0; s.rilancio = s.rilanciato = false; s.passi = 0; ev.push({ e: 'turno', g: t });
  };
  const arriva = () => {
    const chi = s.turno, P = s.gio[chi], l = P.pos, c = CASELLE[l], p = s.luoghi[l];
    if (c.prezzo) { if (!p) { s.fase = 'compra'; return; } if (p.g !== chi) deve(chi, p.g, affitto(s, l), 'affitto', l); return dopo(); }
    if (c.tipo === 'casello') deve(chi, -1, Math.max(30, miei(s, chi).length * 12), 'pedaggio', l);
    else if (c.tipo === 'campo') pecore(chi, 2);
    else if (c.tipo === 'bufera') { P.bufera = true; ev.push({ e: 'bufera', g: chi }); }
    else if (c.tipo === 'sagra') { if (miei(s, chi).some((k) => CASELLE[k].zona !== undefined)) { s.fase = 'sagra'; return; } muovi(-1, chi, 50, 'offerte della festa'); }
    else if (c.tipo === 'carta') return carta();
    dopo();
  };
  const cammina = (n: number) => {
    const P = s.gio[s.turno]; s.passi = n;
    while (s.passi > 0) {
      if (P.pos === BIVIO) { s.fase = 'bivio'; return; }
      passo(CASELLE[P.pos].poi[0]);
    }
    arriva();
  };
  const passo = (a: number) => {
    const chi = s.turno, P = s.gio[chi], da = P.pos; P.pos = a; s.passi--; ev.push({ e: 'passo', g: chi, da, a, ultimo: !s.passi });
    if (a === RADUNO) { const somma = LANA.base + LANA.pecora * P.pecore; P.soldi += somma; ev.push({ e: 'lana', g: chi, somma, pecore: P.pecore }); }
    const p = s.luoghi[a]; if (s.passi && CASELLE[a].tipo === 'bottega' && p && p.g !== chi && !p.ip) muovi(chi, p.g, Math.min(P.soldi, BOTTEGA.passaggio * mieBotteghe(s, p.g)), 'assaggio', a);
  };
  const carta = () => {
    const chi = s.turno, P = s.gio[chi]; if (!s.mazzo.length) mescola(s); const c = s.mazzo.pop()!, f = CARTE[c].fa; ev.push({ e: 'carta', g: chi, c });
    const conto = (n: number) => n > 0 ? muovi(-1, chi, n, CARTE[c].titolo) : deve(chi, -1, -n, CARTE[c].titolo);
    if (f.soldi) conto(f.soldi); if (f.perPecora) conto(f.perPecora * P.pecore); if (f.pecore) pecore(chi, f.pecore); if (f.bufera) { P.bufera = true; ev.push({ e: 'bufera', g: chi }); } if (f.gratis) P.gratis = true;
    if (f.perAmbito) conto(f.perAmbito[1] * miei(s, chi).filter((l) => ambito(l) === f.perAmbito![0]).length); if (f.perLivello) conto(f.perLivello * miei(s, chi).reduce((t, l) => t + s.luoghi[l].liv, 0));
    if (f.daOgnuno) for (const o of vivi(s)) if (o !== chi) { if (f.daOgnuno > 0) muovi(o, chi, Math.min(f.daOgnuno, s.gio[o].soldi), CARTE[c].titolo); else deve(chi, o, -f.daOgnuno, CARTE[c].titolo); }
    if (f.stagione) stagione((s.stag + 1) % 4); if (f.avanti) return cammina(f.avanti); dopo();
  };
  const astaAvanti = () => {
    const a = s.asta!; if (!a.dentro.length || (a.dentro.length === 1 && a.chi === a.dentro[0])) {
      s.asta = null; if (a.chi < 0) ev.push({ e: 'astaVuota', l: a.l }); else { s.gio[a.chi].soldi -= a.somma; prendi(a.chi, a.l); ev.push({ e: 'acquisto', g: a.chi, l: a.l, somma: a.somma }); intera(a.l); } return dopo();
    }
    let t = a.tocca; do t = (t + 1) % s.gio.length; while (!a.dentro.includes(t)); a.tocca = t;
  };
  const fallisce = (chi: number, a: number) => {
    const P = s.gio[chi]; for (const l of miei(s, chi)) { if (a >= 0) { s.luoghi[l].g = a; } else { delete s.luoghi[l]; if (s.sagra === l) s.sagra = -1; } }
    if (a >= 0) { s.gio[a].soldi += P.soldi; s.gio[a].pecore += P.pecore; } P.soldi = P.pecore = 0; P.vivo = false; P.bufera = false; s.debiti = s.debiti.filter((d) => d.g !== chi && d.a !== chi); ev.push({ e: 'bancarotta', g: chi, a });
    if (vivi(s).length < 2) finita();
  };

  switch (m.m) {
    case 'tira': {
      F('tira'); const a = 1 + Math.floor(caso(s) * 6), solo = G.bufera, b = solo ? 0 : 1 + Math.floor(caso(s) * 6); G.bufera = false; s.dadi = [a, b]; ev.push({ e: 'dadi', g, a, b });
      if (a === b && !s.rilanciato) { s.rilancio = true; ev.push({ e: 'doppio', g }); } cammina(a + b); break;
    }
    case 'bivio': { F('bivio'); if (!CASELLE[BIVIO].poi.includes(m.via)) no('Strada sconosciuta'); passo(m.via); if (s.passi) cammina(s.passi); else arriva(); break; }
    case 'compra': { F('compra'); const l = G.pos, p = CASELLE[l].prezzo!; if (G.soldi < p) no('Non hai abbastanza ducati'); G.soldi -= p; prendi(g, l); ev.push({ e: 'acquisto', g, l, somma: p }); intera(l); dopo(); break; }
    case 'rinuncia': { F('compra'); s.fase = 'asta'; s.asta = { l: G.pos, somma: 0, chi: -1, tocca: g, dentro: vivi(s) }; ev.push({ e: 'astaVia', l: G.pos }); astaAvanti(); break; }
    case 'offri': { F('asta'); const a = s.asta!; if (!Number.isInteger(m.somma) || m.somma < a.somma + 5) no('Devi rilanciare di almeno 5'); if (m.somma > G.soldi) no('Non hai abbastanza ducati'); a.somma = m.somma; a.chi = g; ev.push({ e: 'offerta', g, somma: m.somma }); astaAvanti(); break; }
    case 'passa': { F('asta'); s.asta!.dentro = s.asta!.dentro.filter((x) => x !== g); ev.push({ e: 'lascia', g }); astaAvanti(); break; }
    case 'costruisci': { const q = vieta(s, g, 'costruisci', m.l); if (q) no(q); if (G.gratis) G.gratis = false; else G.soldi -= costo(m.l); s.cantieri.push(CASELLE[m.l].zona!); const liv = ++s.luoghi[m.l].liv; ev.push({ e: 'costruito', g, l: m.l, liv }); break; }
    case 'vendi': { const q = vieta(s, g, 'vendi', m.l); if (q) no(q); G.soldi += valeVendita(m.l); ev.push({ e: 'venduto', g, l: m.l, liv: --s.luoghi[m.l].liv }); break; }
    case 'ipoteca': { const q = vieta(s, g, 'ipoteca', m.l); if (q) no(q); G.soldi += valePegno(m.l); s.luoghi[m.l].ip = true; ev.push({ e: 'ipoteca', g, l: m.l }); break; }
    case 'riscatta': { const q = vieta(s, g, 'riscatta', m.l); if (q) no(q); G.soldi -= costaRiscatto(m.l); s.luoghi[m.l].ip = false; ev.push({ e: 'riscatto', g, l: m.l }); break; }
    case 'sagra': { F('sagra'); if (s.luoghi[m.l]?.g !== g || CASELLE[m.l].zona === undefined) no('Scegli un tuo luogo'); s.sagra = m.l; ev.push({ e: 'sagra', g, l: m.l }); dopo(); break; }
    case 'proponi': { F('tira', 'fine'); if (s.proposte >= 3) no('Tre proposte per turno bastano'); const o = m.o, q = o?.da !== g ? 'Scambio non valido' : offertaNo(s, o); if (q) no(q); s.proposte++; G.chiesto = s.mese; s.scambio = { da: o.da, a: o.a, dai: [...o.dai], vuoi: [...o.vuoi], soldi: o.soldi, pecore: o.pecore, dopo: s.fase }; s.fase = 'scambio'; ev.push({ e: 'proposta', da: g, a: o.a }); break; }
    case 'accetta': {
      F('scambio'); const { dopo: d, ...o } = s.scambio!, A = s.gio[o.da]; A.soldi -= o.soldi; G.soldi += o.soldi; A.pecore -= o.pecore; G.pecore += o.pecore; for (const l of o.dai) s.luoghi[l].g = o.a; for (const l of o.vuoi) s.luoghi[l].g = o.da;
      s.scambio = null; s.fase = d; ev.push({ e: 'scambio', o }); const z = new Set([...o.dai, ...o.vuoi].map((l) => CASELLE[l].zona)); for (const k of z) if (k !== undefined) intera(DI_ZONA[k][0]); break;
    }
    case 'rifiuta': { F('scambio'); const o = s.scambio!; s.fase = o.dopo; s.scambio = null; ev.push({ e: 'rifiuto', da: o.da, a: o.a }); break; }
    case 'paga': { F('debito'); const d = s.debiti[0]; if (G.soldi < d.somma) no('Non bastano ancora'); s.debiti.shift(); muovi(d.g, d.a, d.somma, d.causa, d.l); while (s.debiti.length && s.gio[s.debiti[0].g].soldi >= s.debiti[0].somma) { const e = s.debiti.shift()!; muovi(e.g, e.a, e.somma, e.causa, e.l); } dopo(); break; }
    case 'fallisci': { F('debito'); if (raccoglibile(s, g) >= s.debiti[0].somma) no('Puoi ancora pagare: vendi o ipoteca'); fallisce(g, s.debiti[0].a); dopo(); break; }
    case 'fine': { F('fine'); prossimo(); break; }
    default: no('Mossa sconosciuta');
  }
  s.n++; return { s, ev };
}
/** Lo stato che viaggia verso gli altri telefoni: senza dadi futuri né ordine delle carte. */
export const pubblico = (s: Stato): Stato => ({ ...s, seme: 0, mazzo: [] });
