/** Tutti i numeri e i testi del gioco, senza grafica. */
export type Tipo = 'loco' | 'cannone' | 'mitra' | 'fiamma' | 'tesla' | 'arpione' | 'serra' | 'cura';
export type Nemico = 'lupo' | 'predone' | 'corvo' | 'bomba' | 'yeti' | 'orso' | 'verme' | 'nero';

export interface DefVagone { nome: string; hp: number; cosa: string; suprema: string; supremaCosa: string; arma: boolean; gittata: number; ogni: number; danno: number; costo: number }
export const VAGONI: Record<Tipo, DefVagone> = {
  loco: { nome: 'Locomotiva', hp: 260, cosa: 'Se cade lei, è finita.', suprema: 'Urlo di vapore', supremaCosa: 'Un’onda di vapore respinge e stordisce tutti.', arma: false, gittata: 0, ogni: 0, danno: 0, costo: 60 },
  cannone: { nome: 'Cannone', hp: 130, cosa: 'Colpi lenti che esplodono in area.', suprema: 'Pioggia di fuoco', supremaCosa: 'Dieci granate cadono sui nemici.', arma: true, gittata: 17, ogni: 1.5, danno: 27, costo: 50 },
  mitra: { nome: 'Mitragliera', hp: 120, cosa: 'Raffiche rapide, ottima contro i corvi.', suprema: 'Tempesta di piombo', supremaCosa: 'Tre secondi di fuoco su tutti.', arma: true, gittata: 13, ogni: 0.2, danno: 4.2, costo: 50 },
  fiamma: { nome: 'Lanciafiamme', hp: 150, cosa: 'Corto raggio, brucia chi si avvicina.', suprema: 'Drago di brace', supremaCosa: 'Un drago di fuoco percorre tutto il treno.', arma: true, gittata: 8, ogni: 0.12, danno: 2.6, costo: 50 },
  tesla: { nome: 'Bobina', hp: 110, cosa: 'Un fulmine che salta su più nemici.', suprema: 'Ira del cielo', supremaCosa: 'Dodici fulmini cadono e stordiscono.', arma: true, gittata: 11.5, ogni: 1.1, danno: 15, costo: 55 },
  arpione: { nome: 'Arpione', hp: 120, cosa: 'Trapassa tutti in linea. Fortissimo sui giganti.', suprema: 'Lancia del titano', supremaCosa: 'Una lancia enorme sul nemico più forte.', arma: true, gittata: 19, ogni: 1.8, danno: 46, costo: 55 },
  serra: { nome: 'Serra', hp: 110, cosa: 'I vagoni accanto sparano il 30% più in fretta.', suprema: 'Fioritura', supremaCosa: 'Le radici bloccano i nemici e curano il treno.', arma: false, gittata: 0, ogni: 0, danno: 0, costo: 45 },
  cura: { nome: 'Infermeria', hp: 120, cosa: 'Ripara piano sé stessa e i vagoni accanto.', suprema: 'Cupola d’oro', supremaCosa: 'Cura tutto e protegge il treno per 6 secondi.', arma: false, gittata: 0, ogni: 0, danno: 0, costo: 45 },
};
export const LIV = [1, 1.55, 2.3];
export const MAX_VAGONI = 8;
export const PASSO = 5;

export interface DefNemico { nome: string; hp: number; danno: number; punti: number; rottami: number; raggio: number; quota: number }
export const NEMICI: Record<Nemico, DefNemico> = {
  lupo: { nome: 'Lupo di brina', hp: 24, danno: 4, punti: 1, rottami: 1, raggio: 0.7, quota: 0.8 },
  predone: { nome: 'Predone', hp: 46, danno: 6, punti: 2, rottami: 3, raggio: 1, quota: 1 },
  corvo: { nome: 'Corvo di gelo', hp: 17, danno: 7, punti: 1.3, rottami: 1, raggio: 0.8, quota: 5 },
  bomba: { nome: 'Slitta esplosiva', hp: 30, danno: 30, punti: 2, rottami: 2, raggio: 1, quota: 0.9 },
  yeti: { nome: 'Yeti', hp: 210, danno: 19, punti: 6, rottami: 8, raggio: 1.7, quota: 2 },
  orso: { nome: 'Orso Titano', hp: 3600, danno: 52, punti: 0, rottami: 40, raggio: 3.4, quota: 3 },
  verme: { nome: 'Verme del Ghiaccio', hp: 15000, danno: 84, punti: 0, rottami: 60, raggio: 3, quota: 3.5 },
  nero: { nome: 'Il Treno Nero', hp: 33000, danno: 96, punti: 0, rottami: 0, raggio: 3.6, quota: 2 },
};

export const REGIONI = [
  { nome: 'Tundra d’Ambra', boss: 'orso' as Nemico, frase: 'Il sole non sale più. I lupi l’hanno capito prima di noi.' },
  { nome: 'Foresta Boreale', boss: 'verme' as Nemico, frase: 'Sotto la neve qualcosa segue i binari.' },
  { nome: 'Città Sepolta', boss: 'nero' as Nemico, frase: 'Un altro treno viaggia sulla nostra linea. Non porta passeggeri.' },
];
export const TRATTE = 4;

export type IdPregio = 'polvere' | 'caldaia' | 'lamiera' | 'freni' | 'gambe' | 'braci' | 'recupero' | 'coda' | 'cuore' | 'lenti';
export const PREGI: Record<IdPregio, { nome: string; cosa: string }> = {
  polvere: { nome: 'Polvere nera', cosa: 'Tutte le armi fanno il 20% di danni in più.' },
  caldaia: { nome: 'Caldaia ardente', cosa: 'Le supreme si caricano il 30% più in fretta.' },
  lamiera: { nome: 'Doppia lamiera', cosa: 'Ogni vagone ha il 25% di vita in più.' },
  freni: { nome: 'Freni d’acciaio', cosa: 'La frenata torna pronta il 35% prima.' },
  gambe: { nome: 'Gambe svelte', cosa: 'Corri sui tetti il 60% più in fretta.' },
  braci: { nome: 'Colpi di brace', cosa: 'I tuoi colpi a mano incendiano i nemici.' },
  recupero: { nome: 'Calamita', cosa: 'Raccogli il 35% di rottami in più.' },
  coda: { nome: 'Fanalino di coda', cosa: 'L’ultimo vagone fa il 70% di danni in più.' },
  cuore: { nome: 'Cuore di ferro', cosa: 'Il vagone dove stai subisce metà dei danni.' },
  lenti: { nome: 'Lenti d’ottone', cosa: 'Le armi arrivano il 25% più lontano.' },
};

export type IdLinea = 'sicura' | 'lupi' | 'predoni' | 'corvi' | 'maledetta';
export interface Linea { nome: string; cosa: string; forza: number; pass: number; rott: number; mix: Partial<Record<Nemico, number>>; dono?: boolean }
export const LINEE: Record<IdLinea, Linea> = {
  sicura: { nome: 'Linea sicura', cosa: 'Meno nemici, meno guadagno.', forza: 0.8, pass: 5, rott: 0.8, mix: { lupo: 5, predone: 2, corvo: 2, bomba: 1, yeti: 0.5 } },
  lupi: { nome: 'Passo dei lupi', cosa: 'Branchi numerosi, tanta gente da salvare.', forza: 1.05, pass: 16, rott: 1, mix: { lupo: 9, corvo: 1, bomba: 1, yeti: 1 } },
  predoni: { nome: 'Linea dei predoni', cosa: 'Motoslitte armate, cariche di rottami.', forza: 1.05, pass: 8, rott: 1.5, mix: { predone: 6, bomba: 3, lupo: 2 } },
  corvi: { nome: 'Viadotto dei corvi', cosa: 'L’attacco arriva dal cielo.', forza: 1, pass: 12, rott: 1.2, mix: { corvo: 7, lupo: 2, predone: 2, yeti: 0.5 } },
  maledetta: { nome: 'Binario maledetto', cosa: 'Durissimo. Alla stazione scegli due doni.', forza: 1.35, pass: 12, rott: 1.3, dono: true, mix: { yeti: 3, lupo: 4, bomba: 2, predone: 3, corvo: 2 } },
};

export type IdLoco = 'berta' | 'cometa' | 'colosso';
export const LOCO: Record<IdLoco, { nome: string; cosa: string; sblocca: string; vagoni: Tipo[] }> = {
  berta: { nome: 'Vecchia Berta', cosa: 'Parte con mitragliera e cannone.', sblocca: '', vagoni: ['mitra', 'cannone'] },
  cometa: { nome: 'Cometa', cosa: 'Bobina e lanciafiamme. Frena più spesso.', sblocca: 'Batti l’Orso Titano', vagoni: ['tesla', 'fiamma'] },
  colosso: { nome: 'Colosso', cosa: 'Arpione e infermeria. Più vita, più lento a caricare.', sblocca: 'Batti il Verme del Ghiaccio', vagoni: ['arpione', 'cura'] },
};
