/** Armi, pezzi da montare, attrezzatura, progressi. Solo numeri: niente grafica. */
export type IdArma = 'pistola' | 'mitra';
export interface DatiArma { nome: string; danno: number; cadenza: number; auto: boolean; colpi: number; spinta: number; /** calcio: [su, lato] in gradi per ogni colpo, poi si ripete dal quarto */ calcio: [number, number][]; rientro: number; largo: number; peso: number; lungo: number; alza: number; rumore: number; inceppa: number; pieno: number; lontano: number; ricVeloce: number; ricPiena: number }
export const ARMI: Record<IdArma, DatiArma> = {
  pistola: { nome: 'Pistola 9 mm', danno: 36, cadenza: 6.6, auto: false, colpi: 17, spinta: 1, calcio: [[1.9, 0.2], [2.1, -0.35], [2.2, 0.4], [2, -0.2]], rientro: 9, largo: 0.25, peso: 0.9, lungo: 0.42, alza: 0.2, rumore: 1, inceppa: 0.0022, pieno: 14, lontano: 40, ricVeloce: 1.5, ricPiena: 2 },
  mitra: { nome: 'Mitraglietta 9 mm', danno: 31, cadenza: 13.3, auto: true, colpi: 30, spinta: 1.12, calcio: [[0.95, 0.1], [1.05, -0.3], [1, 0.45], [0.9, 0.55], [0.8, -0.6], [0.85, -0.35]], rientro: 8, largo: 0.32, peso: 2.9, lungo: 0.72, alza: 0.3, rumore: 1.1, inceppa: 0.0014, pieno: 22, lontano: 60, ricVeloce: 2.7, ricPiena: 3.3 },
};
export type Slot = 'ottica' | 'bocca' | 'sotto' | 'caricatore';
export const SLOT: Record<Slot, string> = { ottica: 'Ottica', bocca: 'Bocca', sotto: 'Sotto la canna', caricatore: 'Caricatore' };
export interface Pezzo { id: string; slot: Slot; nome: string; pro: string; contro: string; per?: IdArma; livello: number; f: (a: DatiArma) => void }
export const PEZZI: Pezzo[] = [
  { id: 'ferro', slot: 'ottica', nome: 'Mire metalliche', pro: 'Leggere, sempre affidabili', contro: 'Coprono parte del bersaglio', livello: 1, f: () => {} },
  { id: 'rosso', slot: 'ottica', nome: 'Punto rosso', pro: 'Mira rapida a occhi aperti', contro: 'Al buio il punto abbaglia un po’', livello: 1, f: (a) => { a.alza *= 0.88; a.peso += 0.1; } },
  { id: 'tre', slot: 'ottica', nome: 'Ottica 3×', pro: 'Ingrandisce solo nella lente', contro: 'Lenta da alzare, scomoda da vicino', per: 'mitra', livello: 3, f: (a) => { a.alza *= 1.35; a.peso += 0.4; } },
  { id: 'nuda', slot: 'bocca', nome: 'Canna libera', pro: 'Arma corta', contro: 'Assordante al chiuso', livello: 1, f: () => {} },
  { id: 'silenziatore', slot: 'bocca', nome: 'Silenziatore', pro: 'Ti sentono solo da vicino, niente fischio', contro: 'Arma più lunga, colpi un po’ più deboli', livello: 2, f: (a) => { a.rumore *= 0.28; a.lungo += 0.15; a.danno *= 0.92; a.spinta *= 0.92; a.peso += 0.3; a.inceppa *= 1.5; } },
  { id: 'freno', slot: 'bocca', nome: 'Freno di bocca', pro: 'Rinculo ridotto di un terzo', contro: 'Vampata e rumore più forti', livello: 3, f: (a) => { a.calcio = a.calcio.map(([x, y]) => [x * 0.67, y * 0.67]); a.rumore *= 1.25; a.lungo += 0.04; } },
  { id: 'niente', slot: 'sotto', nome: 'Niente', pro: 'Più leggera', contro: 'Resta solo la torcia sul petto', livello: 1, f: () => {} },
  { id: 'torcia', slot: 'sotto', nome: 'Torcia tattica', pro: 'Fascio forte: abbaglia chi hai davanti', contro: 'Ti vedono arrivare', livello: 1, f: (a) => { a.peso += 0.12; } },
  { id: 'laser', slot: 'sotto', nome: 'Laser', pro: 'Spari dal fianco con precisione', contro: 'Il raggio si vede nella polvere', livello: 2, f: (a) => { a.largo *= 0.6; a.peso += 0.1; } },
  { id: 'impugnatura', slot: 'sotto', nome: 'Impugnatura', pro: 'Raffiche più ferme', contro: 'Niente torcia né laser', per: 'mitra', livello: 2, f: (a) => { a.calcio = a.calcio.map(([x, y]) => [x * 0.82, y * 0.7]); a.peso += 0.15; } },
  { id: 'normale', slot: 'caricatore', nome: 'Caricatore normale', pro: 'Ricarica rapida', contro: 'Meno colpi', livello: 1, f: () => {} },
  { id: 'lungo', slot: 'caricatore', nome: 'Caricatore maggiorato', pro: 'Metà colpi in più', contro: 'Ricarica lenta, s’inceppa di più', livello: 4, f: (a) => { a.colpi = Math.round(a.colpi * 1.5); a.ricVeloce *= 1.2; a.ricPiena *= 1.2; a.peso += 0.25; a.inceppa *= 1.8; } },
];
export type Montaggio = Record<Slot, string>;
export const MONTAGGIO: Montaggio = { ottica: 'ferro', bocca: 'nuda', sotto: 'torcia', caricatore: 'normale' };
export function monta(id: IdArma, m: Montaggio): DatiArma { const a = structuredClone(ARMI[id]); for (const s of Object.keys(SLOT) as Slot[]) PEZZI.find((p) => p.id === m[s] && (!p.per || p.per === id))?.f(a); return a; }
/** Danno a una distanza: intero da vicino, metà da lontano. */
export const dannoA = (a: DatiArma, d: number) => a.danno * (d <= a.pieno ? 1 : d >= a.lontano ? 0.5 : 1 - (0.5 * (d - a.pieno)) / (a.lontano - a.pieno));
export const ZONE = { testa: 4, petto: 1, pancia: 0.85, braccio: 0.45, gamba: 0.5 };
/** Colpi e secondi per fermare qualcuno: serve a tenere d'occhio l'equilibrio. */
export const colpiPer = (a: DatiArma, vita: number, zona: keyof typeof ZONE, d = 5) => { const n = Math.ceil(vita / (dannoA(a, d) * ZONE[zona])); return { colpi: n, tempo: (n - 1) / a.cadenza }; };
/** Come si legge un caricatore a occhio: mai il numero esatto. */
export function aOcchio(n: number, max: number, canna: boolean) { const k = n / max; const t = n === 0 ? 'Vuoto' : k >= 0.97 ? 'Pieno' : k > 0.7 ? 'Quasi pieno' : k > 0.42 ? 'Circa metà' : k > 0.18 ? 'Meno di metà' : 'Quasi vuoto'; return n === 0 && canna ? 'Vuoto, un colpo in canna' : t; }

export const ATTREZZI = {
  stordente: { nome: 'Granata stordente', nota: 'Acceca e assorda chi è nella stanza. Anche te, se guardi.', max: 3, peso: 0.4, livello: 1 },
  carica: { nome: 'Carica da porta', nota: 'Fa saltare la serratura e stordisce chi sta dietro.', max: 2, peso: 0.6, livello: 1 },
  cure: { nome: 'Kit di cura', nota: 'Laccio, benda e siringa. Si usano a mano, fermi.', max: 4, peso: 0.3, livello: 1 },
  caricatori: { nome: 'Caricatori di scorta', nota: 'Quelli mezzi pieni restano mezzi pieni.', max: 5, peso: 0.25, livello: 1 },
  cunei: { nome: 'Cunei', nota: 'Bloccano una porta: di lì non passa nessuno.', max: 3, peso: 0.1, livello: 2 },
} as const;
export type Attrezzo = keyof typeof ATTREZZI;
export const GIUBBOTTI = { nessuno: { nome: 'Senza giubbotto', nota: 'Veloce e silenzioso', peso: 0, ferma: 0, livello: 1 }, leggero: { nome: 'Giubbotto leggero', nota: 'Ferma i colpi al petto, ti toglie il fiato', peso: 3.5, ferma: 0.75, livello: 1 }, pesante: { nome: 'Giubbotto pesante', nota: 'Petto e pancia coperti, ma lento e rumoroso', peso: 8, ferma: 0.92, livello: 3 } } as const;
export type Giubbotto = keyof typeof GIUBBOTTI;
export interface Zaino { arma: IdArma; pezzi: Record<IdArma, Montaggio>; attrezzi: Record<Attrezzo, number>; giubbotto: Giubbotto }
export const ZAINO: Zaino = { arma: 'pistola', pezzi: { pistola: { ...MONTAGGIO }, mitra: { ...MONTAGGIO, ottica: 'rosso' } }, attrezzi: { stordente: 1, carica: 1, cure: 2, caricatori: 2, cunei: 0 }, giubbotto: 'leggero' };
export const LIVELLO_MITRA = 2;
export function pesoTotale(z: Zaino) { return monta(z.arma, z.pezzi[z.arma]).peso + GIUBBOTTI[z.giubbotto].peso + (Object.keys(ATTREZZI) as Attrezzo[]).reduce((s, a) => s + ATTREZZI[a].peso * z.attrezzi[a], 0); }
/** Velocità e rumore dei passi in base al peso. */
export const passoPeso = (kg: number) => ({ vel: Math.max(0.72, 1.06 - kg * 0.022), rumore: Math.min(1.5, 0.72 + kg * 0.05) });

export interface Profilo { punti: number; seme: number; missioni: number; migliori: Record<string, string>; zaino: Zaino; pulizia: Record<IdArma, number>; opz: Opzioni }
export interface Opzioni { sens: number; sensMira: number; ondeggia: number; lente: number; grana: number; aiuto: number; vibra: boolean; voci: boolean; volume: number; qualita: 0 | 1 | 2 | 3; sottotitoli: boolean; posti?: Record<string, [number, number]> }
export const OPZIONI: Opzioni = { sens: 1, sensMira: 1, ondeggia: 0.7, lente: 0.8, grana: 0.7, aiuto: 0.5, vibra: true, voci: true, volume: 0.9, qualita: 0, sottotitoli: true };
export const SOGLIE = [0, 250, 700, 1400, 2400, 3800];
export const livello = (p: number) => { let l = 1; SOGLIE.forEach((s, i) => { if (p >= s) l = i + 1; }); return l; };
const CHIAVE = 'irruzione-1';
export const nuovoProfilo = (): Profilo => ({ punti: 0, seme: 1 + Math.floor(Math.random() * 1e6), missioni: 0, migliori: {}, zaino: structuredClone(ZAINO), pulizia: { pistola: 1, mitra: 1 }, opz: { ...OPZIONI } });
export function carica(): Profilo { const n = nuovoProfilo(); try { const s = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as Partial<Profilo> | null; if (!s) return n; const z = { ...n.zaino, ...s.zaino }; return { ...n, ...s, zaino: { ...z, pezzi: { pistola: { ...n.zaino.pezzi.pistola, ...z.pezzi?.pistola }, mitra: { ...n.zaino.pezzi.mitra, ...z.pezzi?.mitra } }, attrezzi: { ...n.zaino.attrezzi, ...z.attrezzi } }, pulizia: { ...n.pulizia, ...s.pulizia }, opz: { ...n.opz, ...s.opz } }; } catch { return n; } }
export function salva(p: Profilo) { try { localStorage.setItem(CHIAVE, JSON.stringify(p)); } catch { /* memoria piena o privata */ } }
