/** Il paese: chi ci vive, cosa si compra, chi viene a trovarti alle tre. Solo regole, niente grafica. */
import { FERRI, ID_FERRI, fondina, type Fondina, type IdFerro } from './ferri';
import type { IdTipo } from './arcade';
import type { Stat } from './regole';
import { NOTTI, zaino, type IdSostanza, type IdVizio, type Notte, type Specie } from './dati';

export type Posto = 'casa' | 'paese' | 'pub' | 'ristorante' | 'cinema' | 'alimentari' | 'mobili' | 'palestra' | 'discoteca' | 'cella';
export const NOMI: Record<Posto, string> = { casa: 'Casa tua', paese: 'Il paese', pub: 'Bar da Gina', ristorante: 'Trattoria da Gino', cinema: 'Cinema Lumière', alimentari: 'Alimentari Pina', mobili: 'Mobili Ivo', palestra: 'Palestra di Duilio', discoteca: 'Discoteca Babilonia', cella: 'Caserma' };

// ---------- armi ----------
export type IdArma = 'braccio' | 'bottiglia' | 'rotta' | 'padella' | 'mazza' | 'sedia' | 'sgabello' | 'boccale' | 'mannaia' | 'coltello' | 'machete' | 'ascia' | 'katana' | 'martello' | 'spranga' | 'chiave' | 'mattarello' | 'statuetta';
/** `colpi`: quanti ne regge. `diventa`: cosa resta in mano quando si rompe. */
export const ARMI: Record<IdArma, { nome: string; danno: number; colpi: number; portata: number; spinta: number; diventa?: IdArma; vetro?: boolean; /** apre la carne e stacca gli arti */ taglia?: boolean; /** chili: più pesa più spinge, ma arriva più tardi */ peso: number; /** colpisce di punta */ punta?: boolean }> = {
  bottiglia: { nome: 'Bottiglia vuota', danno: 2.4, colpi: 1, portata: 0.25, spinta: 0, diventa: 'rotta', vetro: true, peso: 0.5 },
  rotta: { nome: 'Bottiglia rotta', danno: 1.8, colpi: 6, portata: 0.15, spinta: 0, vetro: true, taglia: true, peso: 0.3, punta: true },
  mannaia: { nome: 'Mannaia', danno: 2.1, colpi: 30, portata: 0.3, spinta: 0, taglia: true, peso: 0.9 },
  boccale: { nome: 'Boccale', danno: 2.2, colpi: 1, portata: 0.1, spinta: 0, vetro: true, peso: 0.8 },
  braccio: { nome: 'Un braccio', danno: 2, colpi: 9, portata: 0.4, spinta: 2, peso: 3.2 },
  padella: { nome: 'Padella', danno: 1.9, colpi: 22, portata: 0.4, spinta: 1, peso: 1.6 },
  mazza: { nome: 'Mazza', danno: 2.5, colpi: 26, portata: 0.65, spinta: 3, peso: 1.0 },
  sedia: { nome: 'Sedia', danno: 2.8, colpi: 3, portata: 0.6, spinta: 5, peso: 4.5 },
  sgabello: { nome: 'Sgabello', danno: 2.4, colpi: 3, portata: 0.45, spinta: 4, peso: 3 },
  coltello: { nome: 'Coltello', danno: 1.6, colpi: 28, portata: 0.12, spinta: 0, taglia: true, peso: 0.3, punta: true },
  machete: { nome: 'Machete', danno: 2.3, colpi: 34, portata: 0.45, spinta: 0, taglia: true, peso: 0.7 },
  katana: { nome: 'Katana', danno: 2.9, colpi: 40, portata: 0.65, spinta: 0, taglia: true, peso: 1.1 },
  ascia: { nome: 'Ascia', danno: 3.3, colpi: 30, portata: 0.5, spinta: 3, taglia: true, peso: 2.2 },
  martello: { nome: 'Martello', danno: 2.5, colpi: 34, portata: 0.2, spinta: 1, peso: 1.3 },
  chiave: { nome: 'Chiave di Totò', danno: 3.4, colpi: 90, portata: 0.55, spinta: 5, peso: 3 },
  mattarello: { nome: 'Mattarello di Assunta', danno: 2.7, colpi: 120, portata: 0.45, spinta: 3, peso: 1.2 },
  statuetta: { nome: 'Premio d\u2019oro', danno: 3.1, colpi: 100, portata: 0.25, spinta: 4, peso: 2.4 },
  spranga: { nome: 'Spranga', danno: 2.4, colpi: 45, portata: 0.6, spinta: 3, peso: 1.9 },
};

// ---------- miscele ----------
export interface Miscela { fuoco: boolean; volo: boolean; raffica: boolean }
export const miscela = (ha: (i: IdSostanza) => boolean): Miscela => ({ fuoco: ha('whisky') && ha('sigaretta'), volo: ha('funghi') && ha('canna'), raffica: ha('polvere') && ha('moka') });
export const NOMI_MISCELA: Record<keyof Miscela, [string, string]> = { fuoco: ['Pugni di fuoco', 'whisky e sigaretta'], volo: ['Pugni giganti', 'funghi e canna: volano via'], raffica: ['Raffica', 'polverina e moka: tieni premuto'] };

// ---------- trappole ----------
export type IdTrappola = 'olio' | 'tagliola' | 'lampadario' | 'assi';
export const TRAPPOLE: Record<IdTrappola, { nome: string; testo: string; prezzo: number; usi: number }> = {
  olio: { nome: 'Olio per terra', testo: 'Ci scivolano sopra, tre volte', prezzo: 15, usi: 3 },
  tagliola: { nome: 'Tagliola', testo: 'Morde e li tiene fermi', prezzo: 35, usi: 1 },
  lampadario: { nome: 'Lampadario', testo: 'Cade in testa a chi passa sotto', prezzo: 60, usi: 1 },
  assi: { nome: 'Assi alla porta', testo: 'Chi entra dalla porta arriva tardi e ammaccato', prezzo: 25, usi: 1 },
};

// ---------- negozi ----------
export type Merce = { tipo: 'vizio'; id: IdSostanza } | { tipo: 'cibo'; id: IdCibo } | { tipo: 'arma'; id: IdArma } | { tipo: 'trappola'; id: IdTrappola } | { tipo: 'mobile'; id: string } | { tipo: 'muro'; id: string } | { tipo: 'terra'; id: string } | { tipo: 'bevi'; id: 'birra' | 'amaro' | 'caffe' } | { tipo: 'ferro'; id: IdFerro } | { tipo: 'colpi'; id: IdFerro };
export type IdCibo = 'panino' | 'mela' | 'arancino' | 'pizza';
/** `vita` subito, `pancia`: punti vita in più per la notte che viene. */
export const CIBI: Record<IdCibo, { nome: string; vita: number; pancia: number; prezzo: number }> = { mela: { nome: 'Mela', vita: 15, pancia: 3, prezzo: 2 }, panino: { nome: 'Panino', vita: 35, pancia: 8, prezzo: 6 }, arancino: { nome: 'Arancino', vita: 55, pancia: 14, prezzo: 9 }, pizza: { nome: 'Pizza', vita: 100, pancia: 25, prezzo: 16 } };
export const PANCIA_MAX = 50;
export const MOBILI: Record<string, { nome: string; prezzo: number }> = {
  sedia: { nome: 'Sedia', prezzo: 18 }, sgabello: { nome: 'Panchetta', prezzo: 14 }, alto: { nome: 'Sgabello da bar', prezzo: 20 }, tavolino: { nome: 'Tavolino', prezzo: 35 }, tondo: { nome: 'Tavolo tondo', prezzo: 40 }, tavolo: { nome: 'Tavolo grande', prezzo: 90 },
  mobiletto: { nome: 'Mobiletto', prezzo: 32 }, credenza: { nome: 'Credenza', prezzo: 80 }, libreria: { nome: 'Libreria', prezzo: 85 }, poltrona: { nome: 'Poltrona', prezzo: 75 }, divano: { nome: 'Divano', prezzo: 140 }, abat: { nome: 'Lampada', prezzo: 16 }, piantana: { nome: 'Piantana', prezzo: 28 }, pianta: { nome: 'Pianta', prezzo: 15 }, orologio: { nome: 'Pendola', prezzo: 95 }, barile: { nome: 'Barile', prezzo: 30 },
  tv: { nome: 'Televisore', prezzo: 110 }, frigo: { nome: 'Frigorifero', prezzo: 150 }, bancone: { nome: 'Bancone', prezzo: 120 }, bottigliera: { nome: 'Bottigliera', prezzo: 160 }, poltroncine: { nome: 'Poltrone da cinema', prezzo: 65 }, acquario: { nome: 'Acquario', prezzo: 210 }, jukebox: { nome: 'Jukebox', prezzo: 260 }, cabinato: { nome: 'Videogioco', prezzo: 240 }, biliardo: { nome: 'Biliardo', prezzo: 320 }, pianoforte: { nome: 'Pianoforte', prezzo: 380 },
};
export const MURI: Record<string, { nome: string; prezzo: number }> = { parati: { nome: 'Carta da parati vecchia', prezzo: 0 }, damasco: { nome: 'Damasco verde', prezzo: 60 }, intonaco: { nome: 'Intonaco e mattoni', prezzo: 70 }, velluto: { nome: 'Velluto rosso', prezzo: 110 }, pietra: { nome: 'Pietra', prezzo: 90 } };
export const TERRE: Record<string, { nome: string; prezzo: number }> = { pavimento: { nome: 'Assi di legno', prezzo: 0 }, cotto: { nome: 'Cotto', prezzo: 60 }, moquette: { nome: 'Moquette', prezzo: 80 }, maiolica: { nome: 'Maiolica', prezzo: 75 } };
const vizio = (id: IdSostanza): Merce => ({ tipo: 'vizio', id });
export const BANCHI: Record<string, { titolo: string; merce: Merce[] }> = {
  gina: { titolo: 'Cosa ti do?', merce: [{ tipo: 'bevi', id: 'birra' }, { tipo: 'bevi', id: 'amaro' }, { tipo: 'bevi', id: 'caffe' }, vizio('whisky'), vizio('sigaretta')] },
  samira: { titolo: 'Che bevi?', merce: [{ tipo: 'bevi', id: 'birra' }, { tipo: 'bevi', id: 'amaro' }, vizio('whisky'), vizio('sigaretta'), vizio('polvere')] },
  duilio: { titolo: 'Ti alleni o parli?', merce: [{ tipo: 'cibo', id: 'panino' }, vizio('moka'), { tipo: 'arma', id: 'mazza' }] },
  gino: { titolo: 'Accomodati', merce: [{ tipo: 'cibo', id: 'pizza' }, { tipo: 'cibo', id: 'arancino' }, { tipo: 'arma', id: 'padella' }] },
  pina: { titolo: 'Dimmi tutto', merce: [{ tipo: 'cibo', id: 'mela' }, { tipo: 'cibo', id: 'panino' }, vizio('moka'), vizio('whisky'), vizio('sigaretta'), { tipo: 'arma', id: 'padella' }, { tipo: 'arma', id: 'mazza' }, { tipo: 'arma', id: 'mannaia' }, { tipo: 'arma', id: 'coltello' }, ...(Object.keys(TRAPPOLE) as IdTrappola[]).map((id): Merce => ({ tipo: 'trappola', id }))] },
  ivo: { titolo: 'Tutto legno vero', merce: [{ tipo: 'arma', id: 'martello' }, { tipo: 'arma', id: 'spranga' }, { tipo: 'arma', id: 'ascia' }, ...Object.keys(MOBILI).map((id): Merce => ({ tipo: 'mobile', id })), ...Object.keys(MURI).filter((k) => MURI[k].prezzo).map((id): Merce => ({ tipo: 'muro', id })), ...Object.keys(TERRE).filter((k) => TERRE[k].prezzo).map((id): Merce => ({ tipo: 'terra', id }))] },
  smilzo: { titolo: 'Parla piano', merce: [vizio('polvere'), vizio('canna'), vizio('funghi'), { tipo: 'arma', id: 'machete' }, { tipo: 'arma', id: 'katana' }, ...ID_FERRI.flatMap((id): Merce[] => (id === 'pistola' ? [{ tipo: 'colpi', id }] : [{ tipo: 'ferro', id }, { tipo: 'colpi', id }]))] },
};
const PREZZI_VIZI: Record<IdSostanza, number> = { whisky: 12, sigaretta: 5, polvere: 30, canna: 14, funghi: 20, moka: 7 };
const PREZZI_ARMI: Partial<Record<IdArma, number>> = { padella: 40, mazza: 85, mannaia: 120, coltello: 35, martello: 55, spranga: 70, machete: 130, ascia: 160, katana: 380 };
export const BIBITE = { birra: { nome: 'Birra', prezzo: 4 }, amaro: { nome: 'Amaro', prezzo: 6 }, caffe: { nome: 'Caffè', prezzo: 1 } };
export function prezzo(m: Merce) {
  switch (m.tipo) { case 'vizio': return PREZZI_VIZI[m.id]; case 'cibo': return CIBI[m.id].prezzo; case 'arma': return PREZZI_ARMI[m.id] ?? 10; case 'trappola': return TRAPPOLE[m.id].prezzo; case 'mobile': return MOBILI[m.id].prezzo; case 'muro': return MURI[m.id].prezzo; case 'terra': return TERRE[m.id].prezzo; case 'bevi': return BIBITE[m.id].prezzo; case 'ferro': return FERRI[m.id].prezzo; case 'colpi': return FERRI[m.id].prezzoScatola; }
}

// ---------- paesani ----------
export type Carattere = 'rissoso' | 'normale' | 'fifone' | 'legge';
export interface Paesano { id: string; nome: string; tipo: IdTipo; car: Carattere; /** dove sta di giorno e di sera */ dove: [Posto, Posto]; banco?: boolean; ciao: string[] }
export const PAESANI: Paesano[] = [
  { id: 'gina', nome: 'Gina', tipo: 'barista', car: 'rissoso', dove: ['pub', 'pub'], banco: true, ciao: ['Il solito?', 'Hai una faccia. Dormito male?'] },
  { id: 'gino', nome: 'Gino', tipo: 'cuoco', car: 'rissoso', dove: ['ristorante', 'ristorante'], banco: true, ciao: ['Oggi arancini.', 'Mangia, che stanotte ti serve.'] },
  { id: 'pina', nome: 'Pina', tipo: 'cliente', car: 'normale', dove: ['alimentari', 'alimentari'], banco: true, ciao: ['Le mele sono di stamattina.', 'Ti metto da parte qualcosa?'] },
  { id: 'ivo', nome: 'Ivo', tipo: 'cliente', car: 'normale', dove: ['mobili', 'mobili'], banco: true, ciao: ['Un altro divano? Che ci fai, li mangi?', 'Questo regge anche un orso.'] },
  { id: 'smilzo', nome: 'Lo Smilzo', tipo: 'cinefilo', car: 'fifone', dove: ['paese', 'paese'], banco: true, ciao: ['Non mi hai mai visto.', 'Ho roba buona, ma parla piano.'] },
  { id: 'peppe', nome: 'Peppe', tipo: 'ubriaco', car: 'normale', dove: ['pub', 'pub'], ciao: ['Alla tua!', 'Io alle tre dormo. Tu no, eh?'] },
  { id: 'rocco', nome: 'Rocco', tipo: 'motociclista', car: 'rissoso', dove: ['pub', 'pub'], ciao: ['Che guardi?', 'Occhio a dove metti i piedi.'] },
  { id: 'mario', nome: 'Mario', tipo: 'cameriere', car: 'normale', dove: ['ristorante', 'ristorante'], ciao: ['Un tavolo per uno?', 'Non rompere i piatti, stavolta.'] },
  { id: 'conti', nome: 'Avvocato Conti', tipo: 'elegante', car: 'fifone', dove: ['paese', 'ristorante'], ciao: ['Buongiorno a lei.', 'Mi stia lontano dalla giacca.'] },
  { id: 'klaus', nome: 'Klaus', tipo: 'turista', car: 'fifone', dove: ['paese', 'ristorante'], ciao: ['Dov\u2019è la fontana? Ah, è questa.', 'Bello, qui. Molto tranquillo.'] },
  { id: 'toni', nome: 'Toni', tipo: 'maschera', car: 'normale', dove: ['cinema', 'cinema'], ciao: ['Il film è sempre quello.', 'Telefono spento, grazie.'] },
  { id: 'wanda', nome: 'Wanda', tipo: 'spettatore', car: 'fifone', dove: ['cinema', 'cinema'], ciao: ['Shh, comincia.', 'L\u2019ho visto undici volte.'] },
  { id: 'sandro', nome: 'Sandro', tipo: 'cliente', car: 'normale', dove: ['paese', 'pub'], ciao: ['Stanotte ho sentito urlare da casa tua.', 'Tutto bene lassù?'] },
  { id: 'carla', nome: 'Carla', tipo: 'cliente', car: 'normale', dove: ['paese', 'cinema'], ciao: ['Hai visto che luna, ieri?', 'Le finestre le chiudi, la notte?'] },
  { id: 'bruni', nome: 'Maresciallo Bruni', tipo: 'maresciallo', car: 'legge', dove: ['paese', 'paese'], ciao: ['Ti tengo d\u2019occhio.', 'Qui non succede mai niente. Che resti così.'] },
  { id: 'duilio', nome: 'Duilio', tipo: 'buttafuori', car: 'rissoso', dove: ['palestra', 'palestra'], banco: true, ciao: ['Meno chiacchiere e più flessioni.', 'Hai le braccia di mia nonna.'] },
  { id: 'samira', nome: 'Samira', tipo: 'barista', car: 'rissoso', dove: ['discoteca', 'discoteca'], banco: true, ciao: ['Il DJ è un cane, ma da bere ce n\u2019è.', 'Qui si balla o si mena. Decidi.'] },
  { id: 'cesira', nome: 'Appuntato Cesira', tipo: 'maresciallo', car: 'legge', dove: ['cella', 'cella'], banco: true, ciao: ['Deve denunciare qualcosa?', 'Le celle sono libere, se vuole favorire.'] },
  { id: 'brando', nome: 'Brando', tipo: 'buttafuori', car: 'rissoso', dove: ['palestra', 'discoteca'], ciao: ['Settanta di panca. Per braccio.', 'Fammi vedere il gancio.'] },
  { id: 'katia', nome: 'Katia', tipo: 'motociclista', car: 'rissoso', dove: ['palestra', 'discoteca'], ciao: ['Il ring è libero, se hai fegato.', 'Occhio alla guardia.'] },
  { id: 'dj', nome: 'DJ Ciro', tipo: 'turista', car: 'fifone', dove: ['discoteca', 'discoteca'], ciao: ['Alza le mani!', 'Questa l\u2019ho fatta io.'] },
  { id: 'nunzia', nome: 'Nunzia', tipo: 'cliente', car: 'normale', dove: ['paese', 'paese'], ciao: ['In questi vicoli ci si perde.', 'Attento ai panni, sono puliti.'] },
  { id: 'tano', nome: 'Tano', tipo: 'ubriaco', car: 'normale', dove: ['paese', 'paese'], ciao: ['Il cimitero? In fondo, a sinistra della chiesa.', 'Hai una sigaretta?'] },
  { id: 'berta', nome: 'Berta', tipo: 'spettatore', car: 'normale', dove: ['paese', 'discoteca'], ciao: ['Di notte nel bosco c\u2019è qualcosa.', 'Vai piano, qui si scivola.'] },
  { id: 'saro', nome: 'Saro', tipo: 'motociclista', car: 'rissoso', dove: ['paese', 'pub'], ciao: ['Questo vicolo è mio.', 'Gira al largo.'] },
  { id: 'elvira', nome: 'Elvira', tipo: 'elegante', car: 'fifone', dove: ['paese', 'paese'], ciao: ['Che aria, vero?', 'Non mi sporchi le scarpe.'] },
  { id: 'nando', nome: 'Nando', tipo: 'cuoco', car: 'normale', dove: ['paese', 'ristorante'], ciao: ['Cerco il basilico buono.', 'Hai fame? Vai da Gino.'] },
  { id: 'lello', nome: 'Lello', tipo: 'cinefilo', car: 'normale', dove: ['paese', 'cinema'], ciao: ['Ti conosco. Sei quello delle tre.', 'Bella serata per fare a botte.'] },
];
export const paesano = (id: string) => PAESANI.find((p) => p.id === id)!;
/** Cosa ti dicono, in base a quello che gli hai fatto. */
export function frase(p: Paesano, r: number, caso: () => number = Math.random) {
  const l = r >= 5 ? ['Sparisci.', 'Hai un bel coraggio a farti vedere.', 'Stanotte vengo a trovarti io.'] : r >= 2.5 ? ['Mi fa ancora male la mascella.', 'Con te non ci parlo.', 'Me lo ricordo, sai.'] : r >= 1 ? ['Non fare scherzi.', 'Ti sei calmato?'] : p.ciao;
  return l[Math.floor(caso() * l.length) % l.length];
}
export type Umore = 'amico' | 'freddo' | 'nemico';
export const umore = (r: number): Umore => (r >= 5 ? 'nemico' : r >= 1 ? 'freddo' : 'amico');
/** Chi hai menato ti fa pagare di più, e dopo un po' non ti serve proprio. */
export const ricarico = (r: number) => (r >= 5 ? Infinity : 1 + Math.min(4, r) * 0.25);
/** Reazione a una botta: il fifone scappa, il rissoso e la legge no. */
export const reagisce = (p: Paesano, r: number) => p.car === 'rissoso' || p.car === 'legge' || (p.car === 'normale' && r >= 1);
/** Ogni tanto chi meni non è solo. `calme`: quante volte di fila è filata liscia (più ci provi, più rischi). Torna quanti si buttano nel mezzo, 0 se nessuno. */
export function spalleggiato(calme: number, caso: () => number = Math.random) { if (caso() >= 0.6 + 0.25 * calme) return 0; const k = caso(); return k < 0.4 ? 5 : k < 0.75 ? 6 : k < 0.93 ? 7 : 8; }
export const RANCORE_MAX = 10, SBOLLE = 0.35;

// ---------- salvataggio ----------
export interface PezzoCasa { m: string; x: number; z: number; ry: number; y?: number; rotto?: boolean }
export interface Vita {
  giorno: number; ora: number; soldi: number; notte: number; ultimo: string; vizi: IdVizio[]; tasche: Record<IdSostanza, number>; arma: { id: IdArma; colpi: number } | null; ferri: Fondina; rancori: Record<string, number>;
  arredo: PezzoCasa[]; magazzino: Record<string, number>; trappole: { id: IdTrappola; x: number; z: number }[]; scorta: Partial<Record<IdTrappola, number>>; muri: string; terra: string; pelli: string[]; pancia: number; vitaOra: number; postumi: boolean;
  /** da mangiare in frigo; `stesi`: giorno in cui li hai mandati in infermeria */
  frigo: Partial<Record<IdCibo, number>>; stesi: Record<string, number>;
  /** quanto ti cercano (0-5), punti di forza/resistenza/velocità, bevute offerte, chi ti segue */
  ricercato: number; corpo: Record<Stat, number>; stima: Record<string, number>; banda: string[]; /** in cella adesso */ cella: boolean;
  /** scagnozzi stesi dall'ultimo capo, capi battuti; allenamenti e lavori già fatti oggi */ scagnozzi: number; capi: number; fatto: Record<string, number>; moto: { x: number; z: number; ry: number } | null;
}
export const nuovaVita = (): Vita => ({ giorno: 1, ora: 9, soldi: 60, notte: 0, ultimo: '', vizi: [], tasche: { ...zaino(), whisky: 1, sigaretta: 1 }, arma: null, ferri: fondina(), rancori: {}, arredo: ARREDO.map((p) => ({ ...p })), magazzino: {}, trappole: [], scorta: { tagliola: 1 }, muri: 'parati', terra: 'pavimento', pelli: ['parati', 'pavimento'], pancia: 0, vitaOra: 100, postumi: false, frigo: { panino: 1 }, stesi: {}, ricercato: 0, corpo: { forza: 0, resistenza: 0, velocita: 0 }, stima: {}, banda: [], cella: false, scagnozzi: 0, capi: 0, fatto: {}, moto: null });
const A = (m: string, x: number, z: number, ry = 0): PezzoCasa => ({ m, x, z, ry });
export const ARREDO: PezzoCasa[] = [
  A('letto', -6.9, -4.1, 0), A('divano', -4.9, 4.35, Math.PI), A('divano', -7.1, 2, Math.PI / 2), A('poltrona', -2.9, 2.6, -1.9), A('tavolino', -4.9, 2), A('piantana', -7.2, 4.6), A('mobiletto', -7.35, -1.5, Math.PI / 2), A('tv', -2.6, -4.95, 0.15), A('libreria', 2.3, -5.15),
  A('tavolo', 0.8, -2.5, 0.1), A('sedia', 0.1, -3.45, 0.15), A('sedia', 1.5, -3.4, -0.1), A('sedia', 0.1, -1.5, 3.3), A('sedia', 1.55, -1.55, 2.9), A('pianoforte', 1.9, 4.85, Math.PI), A('sgabello', 1.8, 4, 0.3), A('orologio', -3.55, 5.15, Math.PI), A('sacco', 3, 2.7, 1), A('sacco', 2.6, 3.3, 2), A('scatolone', -3.6, -4.8, 0.4),
  A('credenza', 6.2, -5.05), A('credenza', 7.55, -3.4, -Math.PI / 2), A('frigo', 7.45, 4.7, -Math.PI / 2 - 0.05), A('tavolino2', 5.7, 0.9, 0.2), A('sedia', 5.5, 1.9, 3.3), A('sedia', 6.7, 0.7, -1.7), A('sacco', 4.5, 4.7), A('scatolone', 4.4, -4.7, 0.2),
];
/** Quello che si paga per rimettere in piedi i mobili sfasciati di notte. */
export const VALORE = (m: string) => MOBILI[m]?.prezzo ?? ({ tavolino2: 45, letto: 60 } as Record<string, number>)[m] ?? 4;
export const riparazione = (a: PezzoCasa[]) => Math.ceil(a.filter((p) => p.rotto).reduce((s, p) => s + VALORE(p.m) * 0.4, 0));

// ---------- le tre di notte ----------
export type Ospite = Specie | IdTipo;
export interface Visita extends Omit<Notte, 'ondate'> { id: string; ondate: Ospite[][]; paga: number; /** paesani che vengono di persona */ chi?: string[] }
const V = (id: string, n: number, paga: number): Visita => ({ id, paga, ...NOTTI[n] });
export const VISITE: Visita[] = [
  V('signora', 0, 60), V('ladri', 1, 80),
  { id: 'vicini', titolo: 'I vicini', sotto: 'Dicono che fai troppo rumore. Alle tre di notte.', scritta: 'ZITTO', ondate: [['vicino', 'vicino', 'vicino']], paga: 80 },
  V('bigfoot', 2, 110),
  { id: 'suocera', titolo: 'La suocera', sotto: 'Ha ancora le chiavi. E un servizio di piatti da dodici.', scritta: 'SCIUPATO', ondate: [['suocera']], paga: 100 },
  V('grigi', 3, 110),
  { id: 'clown', titolo: 'Il clown', sotto: 'Il divano, stasera, è più gonfio del solito.', scritta: 'AH AH AH', ondate: [['clown']], paga: 120 },
  { id: 'babbo', titolo: 'Babbo Natale', sotto: 'È sceso dal camino. Puzza di vino.', scritta: 'OH OH OH', ondate: [['babbo']], paga: 140 },
  { id: 'bambola', titolo: 'La bambola', sotto: 'Ieri era sulla mensola. Tu non hai una mensola.', scritta: 'GIOCHIAMO', ondate: [['bambola']], paga: 130 },
  V('diavolo', 4, 200),
];
/** Prima passano tutti una volta, poi si pesca a caso senza mai ripetere quello di ieri. Le notti non finiscono mai. */
export function visita(n: number, ultimo: string, rancori: Record<string, number>, caso: () => number = Math.random): Visita {
  const furiosi = PAESANI.filter((p) => (rancori[p.id] ?? 0) >= 4).slice(0, 4);
  if (furiosi.length >= 2 && ultimo !== 'paesani' && caso() < 0.5) return { id: 'paesani', titolo: 'I paesani', sotto: `${furiosi.slice(0, 2).map((p) => p.nome).join(' e ')}${furiosi.length > 2 ? ' e altri' : ''}. Se lo ricordano bene.`, scritta: 'PAGHI', ondate: [furiosi.map((p) => p.tipo)], paga: 60, chi: furiosi.map((p) => p.id) };
  if (n < VISITE.length) return VISITE[n];
  const l = VISITE.filter((v) => v.id !== ultimo), a = l[Math.floor(caso() * l.length) % l.length], giro = Math.floor((n - VISITE.length) / 4);
  // più si va avanti, più spesso arrivano in compagnia
  if (caso() < Math.min(0.7, 0.2 + giro * 0.1)) { const m = l.filter((v) => v !== a), b = m[Math.floor(caso() * m.length) % m.length]; return { ...a, id: a.id, titolo: `${a.titolo}, poi ${b.titolo[0].toLowerCase()}${b.titolo.slice(1)}`, sotto: 'Stanotte c\u2019è la fila alla porta.', ondate: [...a.ondate, ...b.ondate], paga: a.paga + b.paga }; }
  return a;
}
export const durezzaNotte = (n: number) => 1 + Math.min(n, 9) * 0.03 + Math.max(0, n - 9) * 0.06;
export const paga = (v: Visita, n: number) => Math.round(v.paga * (1 + n * 0.04));

export const nomeMobile = (m: string) => MOBILI[m]?.nome ?? ({ letto: 'Letto', tavolino2: 'Tavolino', sacco: 'Sacco', scatolone: 'Scatolone' } as Record<string, string>)[m] ?? m;
export const orario = (o: number) => { const m = Math.floor((o * 60) % 60), h = Math.floor(o) % 24; return `${h}:${String(m - (m % 5)).padStart(2, '0')}`; };
