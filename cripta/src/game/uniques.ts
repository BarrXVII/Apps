/**
 * Tecniche uniche: due per ogni eroe, si comprano alla Scuola d'armi del villaggio
 * e le può usare solo l'eroe a cui appartengono. Ogni tecnica è descritta da una forma
 * (cono, anello, linea, meteora...) e da un elemento che ne decide gli effetti visivi.
 */
import type { CastPose } from './castfx';
import type { Projectile } from './combat';

export type UniqueShape =
  /** ventaglio davanti all'eroe */
  | 'cono'
  /** tutto attorno all'eroe */
  | 'anello'
  /** una linea dritta che trapassa tutto */
  | 'linea'
  /** dopo un attimo cade sul bersaglio */
  | 'meteora'
  /** più esplosioni sparse attorno al bersaglio */
  | 'grappolo'
  /** un'area che resta e ferisce, a volte risucchia */
  | 'pioggia'
  /** proiettili a ventaglio */
  | 'raffica'
  /** salta di nemico in nemico */
  | 'catena'
  /** potenzia, cura o protegge l'eroe (e a volte ferisce attorno) */
  | 'aura'
  /** chiama creature alleate */
  | 'evoca'
  /** scatto che travolge */
  | 'scatto'
  /** salto ad arco che schianta il suolo */
  | 'balzo';

export type UniqueStyle = 'fuoco' | 'gelo' | 'roccia' | 'natura' | 'fulmine' | 'sangue' | 'vuoto' | 'sacro' | 'ombra' | 'veleno' | 'vento' | 'acciaio' | 'ossa' | 'luna' | 'spettro';

/** effetti su ogni nemico colpito */
export interface UniqueHit {
  stun?: number;
  freeze?: number;
  /** secondi di fuoco (danno al secondo = 35% dell'attacco) */
  burn?: number;
  bleed?: number;
  slow?: number;
  push?: number;
  /** quota del danno che torna in vita all'eroe */
  drain?: number;
}

export interface UniqueDef extends UniqueHit {
  id: string;
  hero: string;
  name: string;
  desc: string;
  /** ricarica in secondi */
  cost: number;
  price: number;
  /** fama richiesta per comprarla */
  fame: number;
  shape: UniqueShape;
  style: UniqueStyle;
  color: string;
  pose: CastPose;
  /** secondi di carica */
  charge: number;
  /** moltiplicatore del danno sull'attacco */
  mul: number;
  /** raggio o lunghezza */
  r: number;
  /** quanti (proiettili, salti, esplosioni, creature) */
  n?: number;
  /** durata di aree e potenziamenti */
  t?: number;
  /** risucchio verso il centro */
  pull?: number;
  proj?: Projectile['kind'];
  pierce?: boolean;
  heal?: number;
  shield?: number;
  buff?: { atk?: number; spd?: number; def?: number; drain?: number };
  summon?: 'lupo' | 'lupo-feroce' | 'scheletro' | 'torretta';
}

const U = (d: UniqueDef) => d;

export const UNIQUES: UniqueDef[] = [
  // Bruno, il fabbro
  U({ id: 'martello-tellurico', hero: 'bruno', name: 'Martello tellurico', desc: 'Spacca il suolo in linea retta: guglie di roccia escono una dopo l’altra e stordiscono 0,8 s.', cost: 8, price: 650, fame: 0, shape: 'linea', style: 'roccia', color: '#d9a066', pose: 'schianto', charge: 0.8, mul: 2.0, r: 7, stun: 0.8 }),
  U({ id: 'pioggia-scintille', hero: 'bruno', name: 'Pioggia di scintille', desc: 'Batte l’incudine ardente: una corona di fuoco attorno a sé che incendia tutto per 4 s.', cost: 9, price: 1400, fame: 6, shape: 'anello', style: 'fuoco', color: '#ff8a1f', pose: 'schianto', charge: 0.85, mul: 1.5, r: 3.4, burn: 4, push: 1.2 }),
  // Ysolde, la cacciatrice di spettri
  U({ id: 'freccia-esorcista', hero: 'lia', name: 'Freccia esorcista', desc: 'Un dardo di luce d’argento che trapassa ogni nemico in linea e lo rallenta.', cost: 7, price: 650, fame: 0, shape: 'linea', style: 'spettro', color: '#b9c6ff', pose: 'tiro', charge: 0.75, mul: 2.3, r: 10, slow: 2 }),
  U({ id: 'rete-argento', hero: 'lia', name: 'Rete d’argento', desc: 'Lancia una rete incantata: risucchia i nemici al centro e li ferisce per 3 s.', cost: 9, price: 1400, fame: 6, shape: 'pioggia', style: 'luna', color: '#dfe7ff', pose: 'lancio', charge: 0.7, mul: 0.45, r: 2.8, t: 3, pull: 2.4, slow: 1 }),
  // Thorne, lo scudo infranto
  U({ id: 'scudo-boomerang', hero: 'tobia', name: 'Scudo rimbalzante', desc: 'Lancia lo scudo: rimbalza fra 5 nemici e stordisce ognuno per 0,6 s.', cost: 7, price: 650, fame: 0, shape: 'catena', style: 'acciaio', color: '#cfe3ff', pose: 'lancio', charge: 0.6, mul: 1.4, r: 6, n: 5, stun: 0.6 }),
  U({ id: 'bastione', hero: 'tobia', name: 'Bastione', desc: 'Pianta lo scudo: attira i nemici vicini, li respinge e si copre con uno scudo pari al 45% della vita.', cost: 10, price: 1400, fame: 6, shape: 'aura', style: 'sacro', color: '#9fc7ff', pose: 'guardia', charge: 0.8, mul: 0.8, r: 4, pull: 2.5, shield: 0.45 }),
  // Belladonna, la strega delle radici
  U({ id: 'rovi', hero: 'nina', name: 'Rovi stritolanti', desc: 'Radici spinose escono dal terreno attorno a lei e bloccano i nemici per 1,6 s.', cost: 8, price: 650, fame: 0, shape: 'anello', style: 'natura', color: '#7fd34e', pose: 'invoca', charge: 0.75, mul: 1.1, r: 3.6, stun: 1.6 }),
  U({ id: 'fioritura', hero: 'nina', name: 'Fioritura', desc: 'Un’esplosione di fiori: cura la squadra del 25% e rallenta i nemici attorno.', cost: 11, price: 1400, fame: 6, shape: 'aura', style: 'natura', color: '#ffb3e6', pose: 'invoca', charge: 0.8, mul: 0.5, r: 3.5, heal: 0.25, slow: 3 }),
  // Vex, il ladro di tombe
  U({ id: 'ventaglio-pugnali', hero: 'grigio', name: 'Ventaglio di pugnali', desc: 'Sette pugnali avvelenati a ventaglio: trapassano e avvelenano per 4 s.', cost: 6, price: 650, fame: 0, shape: 'raffica', style: 'veleno', color: '#9be15d', pose: 'lancio', charge: 0.55, mul: 1.0, r: 7, n: 7, proj: 'stella', pierce: true, burn: 4 }),
  U({ id: 'bomba-fumo', hero: 'grigio', name: 'Bomba fumogena', desc: 'Sparisce in una nube nera: i nemici vicini restano storditi 1 s e lui ottiene +60% di attacco per 4 s.', cost: 9, price: 1400, fame: 6, shape: 'aura', style: 'ombra', color: '#6c63ff', pose: 'lancio', charge: 0.6, mul: 0.7, r: 3, stun: 1, buff: { atk: 0.6 }, t: 4 }),
  // Isolde, la strega dei venti neri
  U({ id: 'occhio-ciclone', hero: 'selene', name: 'Occhio del ciclone', desc: 'Un vortice nero sul bersaglio: risucchia e ferisce i nemici per 3 s.', cost: 9, price: 650, fame: 0, shape: 'pioggia', style: 'vento', color: '#bde0fe', pose: 'invoca', charge: 0.75, mul: 0.55, r: 3, t: 3, pull: 3 }),
  U({ id: 'lame-vento', hero: 'selene', name: 'Lame di vento', desc: 'Cinque falci di vento che trapassano tutto e spingono via.', cost: 7, price: 1400, fame: 6, shape: 'raffica', style: 'vento', color: '#e8f4ff', pose: 'lancio', charge: 0.6, mul: 1.3, r: 8, n: 5, proj: 'tornado', pierce: true, push: 1.5 }),
  // Lapide, il golem
  U({ id: 'pugno-tomba', hero: 'ferro', name: 'Pugno della tomba', desc: 'Un pugno di pietra gigante esce dal terreno sotto il bersaglio: danni enormi e stordimento 1,2 s.', cost: 9, price: 650, fame: 0, shape: 'meteora', style: 'roccia', color: '#c2a878', pose: 'schianto', charge: 0.85, mul: 2.8, r: 2.2, stun: 1.2 }),
  U({ id: 'pelle-granito', hero: 'ferro', name: 'Pelle di granito', desc: 'La pietra gli copre il corpo: difesa +60% per 5 s, scudo del 35% e un’onda che respinge.', cost: 11, price: 1400, fame: 6, shape: 'aura', style: 'roccia', color: '#9a8c78', pose: 'guardia', charge: 0.8, mul: 0.9, r: 3, push: 2, shield: 0.35, buff: { def: 0.6 }, t: 5 }),
  // Fenra, la signora dei lupi
  U({ id: 'ululato', hero: 'mira', name: 'Ululato della luna', desc: 'Chiama due lupi feroci sotto una luna pallida e ottiene +30% di attacco per 6 s.', cost: 12, price: 650, fame: 0, shape: 'evoca', style: 'luna', color: '#dfe7ff', pose: 'ruggito', charge: 0.8, mul: 0, r: 2, n: 2, summon: 'lupo-feroce', buff: { atk: 0.3 }, t: 6 }),
  U({ id: 'zanne-ombra', hero: 'mira', name: 'Zanne d’ombra', desc: 'Scatta tra i nemici come un lupo nero: li morde e li fa sanguinare.', cost: 6, price: 1400, fame: 6, shape: 'scatto', style: 'ombra', color: '#8b7cff', pose: 'scatto', charge: 0.5, mul: 1.5, r: 5, bleed: 4 }),
  // Malachia, l'artefice folle
  U({ id: 'campo-minato', hero: 'pip', name: 'Campo minato', desc: 'Sparge cinque mine attorno al bersaglio: esplodono una dopo l’altra.', cost: 9, price: 650, fame: 0, shape: 'grappolo', style: 'fuoco', color: '#ffb703', pose: 'lancio', charge: 0.65, mul: 1.3, r: 1.5, n: 5, burn: 2 }),
  U({ id: 'raggio-tesla', hero: 'pip', name: 'Raggio Tesla', desc: 'Una scarica continua in linea retta: trapassa e stordisce 0,7 s.', cost: 8, price: 1400, fame: 6, shape: 'linea', style: 'fulmine', color: '#7df9ff', pose: 'tiro', charge: 0.7, mul: 2.0, r: 8, stun: 0.7 }),
  // Sorella Morwen, la custode delle campane
  U({ id: 'rintocco', hero: 'ada', name: 'Rintocco funebre', desc: 'Una campana di luce cade dal cielo e suona: stordisce 1,3 s tutti i nemici attorno.', cost: 9, price: 650, fame: 0, shape: 'anello', style: 'sacro', color: '#ffe28a', pose: 'invoca', charge: 0.85, mul: 1.3, r: 4, stun: 1.3 }),
  U({ id: 'aureola', hero: 'ada', name: 'Aureola', desc: 'Un cerchio di luce sopra la testa: cura la squadra del 20% e scudo del 30%.', cost: 12, price: 1400, fame: 6, shape: 'aura', style: 'sacro', color: '#fff1a8', pose: 'invoca', charge: 0.8, mul: 0, r: 3, heal: 0.2, shield: 0.3 }),
  // Lady Vesper, la contessa del sangue
  U({ id: 'danza-sangue', hero: 'vesper', name: 'Danza di sangue', desc: 'Attraversa i nemici come un’ombra rossa: sanguinamento e il 30% dei danni torna in vita.', cost: 6, price: 650, fame: 0, shape: 'scatto', style: 'sangue', color: '#ff3355', pose: 'scatto', charge: 0.5, mul: 1.6, r: 5, bleed: 4, drain: 0.3 }),
  U({ id: 'luna-cremisi', hero: 'vesper', name: 'Luna cremisi', desc: 'Una pozza di sangue sul bersaglio: ferisce per 3 s e cura la contessa a ogni colpo.', cost: 10, price: 1400, fame: 6, shape: 'pioggia', style: 'sangue', color: '#c1121f', pose: 'invoca', charge: 0.75, mul: 0.6, r: 2.8, t: 3, drain: 0.4 }),
  // Hrimgar, il gelido
  U({ id: 'valanga', hero: 'orso', name: 'Valanga', desc: 'Un muro di neve e ghiaccio davanti a sé: congela per 1,3 s.', cost: 8, price: 650, fame: 0, shape: 'cono', style: 'gelo', color: '#bde0fe', pose: 'soffio', charge: 0.7, mul: 1.7, r: 5, freeze: 1.3 }),
  U({ id: 'prigione-ghiaccio', hero: 'orso', name: 'Prigione di ghiaccio', desc: 'Un blocco di ghiaccio cade sul bersaglio: danni forti e congela 2,5 s.', cost: 10, price: 1400, fame: 6, shape: 'meteora', style: 'gelo', color: '#9fd8ff', pose: 'invoca', charge: 0.8, mul: 2.2, r: 2, freeze: 2.5 }),
  // Kael, l'ombra del tuono
  U({ id: 'fendente-tuono', hero: 'kaito', name: 'Fendente del tuono', desc: 'Un fendente che diventa fulmine e corre in linea retta: stordisce 0,6 s.', cost: 7, price: 650, fame: 0, shape: 'linea', style: 'fulmine', color: '#ffe066', pose: 'turbine', charge: 0.6, mul: 2.1, r: 7, stun: 0.6 }),
  U({ id: 'cerchio-tuono', hero: 'kaito', name: 'Cerchio del tuono', desc: 'Dieci fulmini cadono attorno a lui: danni forti e stordimento 0,8 s.', cost: 10, price: 1400, fame: 6, shape: 'anello', style: 'fulmine', color: '#ffe066', pose: 'invoca', charge: 0.8, mul: 1.8, r: 3.8, stun: 0.8 }),
  // Madama Cenere, la cuoca dei dannati
  U({ id: 'calderone', hero: 'fiamma', name: 'Calderone rovesciato', desc: 'Rovescia brodo bollente davanti a sé: brucia per 4 s e rallenta.', cost: 7, price: 650, fame: 0, shape: 'cono', style: 'fuoco', color: '#ff9a3c', pose: 'lancio', charge: 0.6, mul: 1.4, r: 4.5, burn: 4, slow: 2 }),
  U({ id: 'spezie', hero: 'fiamma', name: 'Spezie infernali', desc: 'Pepe del diavolo per tutti: cura la squadra del 12%, attacco +40% e velocità +25% per 6 s.', cost: 12, price: 1400, fame: 6, shape: 'aura', style: 'fuoco', color: '#ff5a1a', pose: 'invoca', charge: 0.7, mul: 0, r: 2.5, heal: 0.12, buff: { atk: 0.4, spd: 0.25 }, t: 6 }),
  // Re Morvane, il signore dei corvi
  U({ id: 'stormo', hero: 'corvo', name: 'Stormo di corvi', desc: 'Otto corvi spettrali si lanciano sui nemici e li trapassano.', cost: 7, price: 650, fame: 0, shape: 'raffica', style: 'ombra', color: '#9b8cff', pose: 'invoca', charge: 0.65, mul: 1.1, r: 8, n: 8, proj: 'magia', pierce: true }),
  U({ id: 'trono-ossa', hero: 'corvo', name: 'Trono d’ossa', desc: 'Tre scheletri escono da un cerchio di ossa e il re si copre con uno scudo del 25%.', cost: 13, price: 1400, fame: 6, shape: 'evoca', style: 'ossa', color: '#b6ff9e', pose: 'invoca', charge: 0.85, mul: 0, r: 2, n: 3, summon: 'scheletro', shield: 0.25 }),
  // Nyxara, la tessitrice del vuoto
  U({ id: 'buco-nero', hero: 'astra', name: 'Buco nero', desc: 'Apre il vuoto sul bersaglio: risucchia tutto per 3 s, poi esplode.', cost: 11, price: 650, fame: 0, shape: 'pioggia', style: 'vuoto', color: '#9d4edd', pose: 'invoca', charge: 0.85, mul: 0.55, r: 3, t: 3, pull: 4 }),
  U({ id: 'lancia-stellare', hero: 'astra', name: 'Lancia stellare', desc: 'Una lancia di stelle lunga 10 caselle che attraversa ogni nemico.', cost: 8, price: 1400, fame: 6, shape: 'linea', style: 'vuoto', color: '#f72585', pose: 'lancio', charge: 0.7, mul: 2.4, r: 10 }),
  // Ignavar, il drago cinereo
  U({ id: 'ali-cenere', hero: 'ignazio', name: 'Ali di cenere', desc: 'Spicca il volo e piomba sul nemico: esplosione di fuoco che incendia.', cost: 8, price: 650, fame: 0, shape: 'balzo', style: 'fuoco', color: '#ff7b00', pose: 'scatto', charge: 0.55, mul: 2.0, r: 2.6, burn: 3 }),
  U({ id: 'ruggito-drago', hero: 'ignazio', name: 'Ruggito del drago', desc: 'Un ruggito di fuoco davanti a sé: incendia e stordisce 0,6 s.', cost: 9, price: 1400, fame: 6, shape: 'cono', style: 'fuoco', color: '#ff5a00', pose: 'ruggito', charge: 0.75, mul: 1.8, r: 5, burn: 3, stun: 0.6 }),
];

export const UNIQUE_BY_ID: Record<string, UniqueDef> = Object.fromEntries(UNIQUES.map((u) => [u.id, u]));

export function uniquesOf(heroId: string) {
  return UNIQUES.filter((u) => u.hero === heroId);
}
