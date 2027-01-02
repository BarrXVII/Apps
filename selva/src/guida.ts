/** Il tutorial: un manualetto di cinque pagine prima di partire, e consigli brevi la prima volta che servono. */
import { eTetto } from './base';
import type { Gioco, Compito } from './gioco';
export interface Pagina { foto: string; t: string; voci: [string, string, string][]; pace?: [string, string, string][] }
/** Ogni voce: disegno, nome, una riga sola. */
export const PAGINE: Pagina[] = [
  { foto: 'corpo', t: 'Resta in vita', voci: [['vita', 'Vita', 'Se finisce, riparti da dove dormi'], ['fame', 'Fame', 'Bacche, carne cotta, pesce'], ['sete', 'Sete', 'Bevi al lago, in mezzo all’isola'], ['calore', 'Caldo', 'Stai vicino al fuoco o sotto un tetto']] },
  { foto: 'bosco', t: 'Raccogli e taglia', voci: [['ramo', 'Guarda e prendi', 'Rami, pietre e borse: guardali e tocca il pulsante'], ['ascia', 'Abbatti gli alberi', 'Ogni colpo apre di più il tronco'], ['tronco', 'Porta i tronchi', 'In spalla ce ne stanno tre'], ['banco', 'Crea', 'Apri lo zaino e vai su Crea']] },
  { foto: 'casa', t: 'Costruisci la base', voci: [['progetto', 'Il libretto', 'Scegli un pezzo o una casa pronta da completare'], ['fondamenta', 'Si parte dal basso', 'Fondamenta, poi muri, porta e tetto'], ['mazza', 'La mazza', 'Rinforza con tronchi, pietra e ferro'], ['baule', 'Bauli e legnaie', 'Per mettere via quello che raccogli']] },
  { foto: 'notte', t: 'Quando fa buio', voci: [['falo', 'Accendi il fuoco', 'Scalda, cuoce e spaventa le bestie'], ['palizzata', 'Chiuditi dentro', 'Dalla seconda notte assaltano la base'], ['scudo', 'Para, poi colpisci', 'Tieni premuto lo scudo con l’arma in mano'], ['sacco', 'Dormi', 'Dopo le 19, se non c’è nessuno vicino']], pace: [['falo', 'Accendi il fuoco', 'Scalda, cuoce e fa luce'], ['sacco', 'Dormi', 'Dopo le 19, in un sacco a pelo o in un letto'], ['torcia', 'Porta una luce', 'Torcia o lampada per girare di notte']] },
  { foto: 'isola', t: 'Esplora e vai a casa', voci: [['mappa', 'Segui la bussola', 'Il rombo giallo in alto è il tuo obiettivo'], ['ambra', 'I villaggi', 'Ti danno incarichi e scambiano oggetti'], ['lampada', 'Grotte e relitti', 'Nascondono le cose più rare'], ['radio', 'La radio', 'Trova i tre pezzi, montala e chiama aiuto']] },
];
const FIG: Record<string, string> = { guarda: 'occhio', cammina: 'passi', zaino: 'zaino', ascia: 'ascia', albero: 'ascia', tronco: 'tronco', rami: 'ramo', mangia: 'fame', crea: 'banco', fondamenta: 'fondamenta', riparo: 'muro', falo: 'falo', cuoci: 'arrosto', trappola: 'trappola', sacco: 'sacco', deposito: 'catasta', tronchi: 'mazza', lago: 'ambra', accesa: 'radio', alba: 'sole' };
export const figura = (id: string) => FIG[id] ?? id;
/** A che punto è un compito che si fa a pezzi: fatti, totale, e come dirlo. */
export function progresso(G: Gioco, o: Compito): [number, number, string] | null {
  if (o.id === 'rami') { const n = Math.min(8, G.n('ramo')); return [n, 8, `${n} su 8`]; } if (o.id === 'fondamenta' && !G.puo({ ramo: 8 })) { const n = G.n('ramo'); return [n, 8, `${n} rami su 8`]; }
  if (o.id === 'albero') { let n = 0; for (const [id, t] of G.tacche) if (id > 0) n = Math.max(n, t.n); return n ? [Math.min(n, 3), 3, 'continua sullo stesso albero'] : null; }
  if (o.id === 'riparo') { let m = 0, p = 0, t = 0; for (const b of G.can.basi) for (const q of b.pezzi.values()) { if (['muro', 'finestra', 'arco', 'finestrone'].includes(q.t)) m++; else if (q.t === 'porta' || q.t === 'portone') p = 1; else if (eTetto(q.t) || (q.t === 'pavimento' && q.l > 0)) t = 1; } m = Math.min(3, m); return [m + p + t, 5, `muri ${m} su 3, porta ${p ? 'fatta' : 'manca'}, tetto ${t ? 'fatto' : 'manca'}`]; }
  return null;
}
interface Consiglio { id: string; ic: string; t: string; s: string; dita?: string; quando: (G: Gioco) => boolean }
const CONSIGLI: Consiglio[] = [
  { id: 'nemico', ic: 'scudo', t: 'Ti hanno visto', s: 'Tieni premuto il clic destro per parare, poi colpisci', dita: 'Tieni premuto lo scudo per parare, poi colpisci', quando: (G) => G.armaPara && G.creature.some((c) => c.ostile && c.viva && Math.hypot(c.x - G.io.x, c.z - G.io.z) < 16) },
  { id: 'ferito', ic: 'benda', t: 'Sei ferito', s: 'Premi H per usare una benda. Si creano dallo zaino', dita: 'Tocca la benda in alto a destra. Si creano dallo zaino', quando: (G) => G.io.vita < 60 },
  { id: 'sete', ic: 'sete', t: 'Hai sete', s: 'Bevi al lago, in mezzo all’isola. Con la borraccia porti l’acqua con te', quando: (G) => G.io.sete < 42 },
  { id: 'fame', ic: 'fame', t: 'Hai fame', s: 'Premi Q per mangiare. La carne rende di più se la cuoci', dita: 'Tocca le posate in alto a destra. La carne rende di più se la cuoci', quando: (G) => G.io.fame < 42 },
  { id: 'freddo', ic: 'calore', t: 'Hai freddo', s: 'Avvicinati a un fuoco o mettiti sotto un tetto', quando: (G) => G.io.calore < 50 },
  { id: 'sera', ic: 'luna', t: 'Tra poco è buio', s: 'Accendi un falò e resta vicino alla base', quando: (G) => G.ora > 17.2 && G.ora < 22 },
  { id: 'spalle', ic: 'tronco', t: 'Spalle piene', s: 'Usa i tronchi per costruire, oppure posali guardando per terra', quando: (G) => G.io.tronchi >= 3 },
  { id: 'banco', ic: 'banco', t: 'Ti serve un banco', s: 'È nel libretto: lì crei armi e attrezzi migliori', quando: (G) => G.n('rottame') >= 4 && !G.can.posati.some((a) => a.t === 'banco') },
  { id: 'rinforza', ic: 'mazza', t: 'Rinforza la base', s: 'Colpisci un pezzo con la mazza: da rami a tronchi, pietra e ferro', quando: (G) => G.can.basi.some((b) => b.pezzi.size >= 5) },
  { id: 'gente', ic: 'ambra', t: 'Qui ci abita qualcuno', s: 'Avvicinati con calma e non toccare le loro cose', quando: (G) => !G.pacifica && ['lago', 'ocra'].some((t) => G.visti.has(t as never)) },
  { id: 'mappa', ic: 'mappa', t: 'Fatti una mappa', s: 'Zaino, poi Mappa: si disegna mentre cammini', quando: (G) => G.giorno > 1 && !G.doti.includes('mappa') },
];
/** Un consiglio alla volta, ognuno una volta sola. */
export class Maestro { private t = 4; constructor(private G: Gioco) {}
  passo(dt: number) { if ((this.t -= dt) > 0) return; this.t = 1; const G = this.G; if (G.morto_ || G.dorme || G.duello.attivo) return; /* durante le lezioni passano solo quelli urgenti */ const q = G.obiettivo()?.lez && !G.saltate ? CONSIGLI.slice(0, 5) : CONSIGLI; for (const c of q) if (!G.fatti.has(`?${c.id}`) && c.quando(G)) { G.fatti.add(`?${c.id}`); G.ui.consiglio(c.ic, c.t, G.com.tattile && c.dita ? c.dita : c.s); this.t = 16; return; } } }
