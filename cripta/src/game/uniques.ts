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

export type UniqueStyle = 'fuoco' | 'gelo' | 'roccia' | 'natura' | 'fulmine' | 'sangue' | 'vuoto' | 'sacro' | 'ombra' | 'veleno' | 'vento' | 'acciaio' | 'ossa' | 'luna' | 'spettro' | 'acqua' | 'suono' | 'stelle' | 'sabbia';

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
  // Selene, la strega dei venti neri
  U({ id: 'occhio-ciclone', hero: 'selene', name: 'Cuore del ciclone', desc: 'Un vortice nero sul bersaglio: risucchia e ferisce i nemici per 3 s.', cost: 9, price: 650, fame: 0, shape: 'pioggia', style: 'vento', color: '#bde0fe', pose: 'invoca', charge: 0.75, mul: 0.55, r: 3, t: 3, pull: 3 }),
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
  // Nerea, la pescatrice del Lago Nero
  U({ id: 'bolla-prigione', hero: 'nerea', name: 'Bolla prigione', desc: 'Una bolla d’acqua enorme sul bersaglio: risucchia i nemici dentro e li annega per 3 s.', cost: 9, price: 650, fame: 0, shape: 'pioggia', style: 'acqua', color: '#5ad8ff', pose: 'invoca', charge: 0.7, mul: 0.45, r: 2.8, t: 3, pull: 3, slow: 1.5 }),
  U({ id: 'geyser', hero: 'nerea', name: 'Geyser', desc: 'Quattro geyser bollenti esplodono dal terreno attorno al bersaglio e scagliano via i nemici.', cost: 9, price: 1400, fame: 6, shape: 'grappolo', style: 'acqua', color: '#9fe7ff', pose: 'schianto', charge: 0.75, mul: 1.4, r: 1.7, n: 4, push: 2 }),
  // Brando, il taglialegna
  U({ id: 'radici-ancora', hero: 'brando', name: 'Radici d’ancora', desc: 'Pianta l’ascia: radici enormi escono attorno a lui, bloccano i nemici 1,4 s e lo coprono con uno scudo del 25%.', cost: 9, price: 650, fame: 0, shape: 'anello', style: 'natura', color: '#8ad04e', pose: 'schianto', charge: 0.8, mul: 1.0, r: 3.4, stun: 1.4, shield: 0.25 }),
  U({ id: 'ruggito-bosco', hero: 'brando', name: 'Ruggito del bosco', desc: 'Un grido che scuote gli alberi: attira i nemici vicini, difesa +50% e scudo del 30% per 5 s.', cost: 11, price: 1400, fame: 6, shape: 'aura', style: 'natura', color: '#a8e070', pose: 'ruggito', charge: 0.75, mul: 0.5, r: 4.2, t: 5, pull: 3, shield: 0.3, buff: { def: 0.5 } }),
  // Cassio, il menestrello errante
  U({ id: 'nota-stridula', hero: 'cassio', name: 'Nota stridula', desc: 'Una nota così acuta che diventa un’onda: corre in linea retta per 9 caselle e stordisce 0,8 s.', cost: 7, price: 650, fame: 0, shape: 'linea', style: 'suono', color: '#ffd060', pose: 'tiro', charge: 0.6, mul: 1.8, r: 9, stun: 0.8 }),
  U({ id: 'serenata', hero: 'cassio', name: 'Serenata', desc: 'Una melodia dolce: cura la squadra del 22% e la copre con uno scudo del 15%.', cost: 12, price: 1400, fame: 6, shape: 'aura', style: 'suono', color: '#ffb0e0', pose: 'invoca', charge: 0.8, mul: 0, r: 3, heal: 0.22, shield: 0.15 }),
  // Dagna, la balestriera dei monti
  U({ id: 'arpione', hero: 'dagna', name: 'Arpione a catena', desc: 'Un arpione che rimbalza fra 4 nemici e li stordisce 0,5 s ciascuno.', cost: 7, price: 650, fame: 0, shape: 'catena', style: 'acciaio', color: '#d8e2ff', pose: 'tiro', charge: 0.6, mul: 1.4, r: 6.5, n: 4, stun: 0.5 }),
  U({ id: 'mina-chiodata', hero: 'dagna', name: 'Mine chiodate', desc: 'Sei mine piene di chiodi attorno al bersaglio: esplodono a catena e fanno sanguinare.', cost: 9, price: 1400, fame: 6, shape: 'grappolo', style: 'acciaio', color: '#ffb35c', pose: 'lancio', charge: 0.65, mul: 1.1, r: 1.5, n: 6, bleed: 3 }),
  // Sirio, l'astronomo cieco
  U({ id: 'orbita', hero: 'sirio', name: 'Orbita', desc: 'Pianeti di luce girano attorno a lui ed esplodono: stordisce 1 s i nemici vicini.', cost: 9, price: 650, fame: 0, shape: 'anello', style: 'stelle', color: '#ffe9a0', pose: 'invoca', charge: 0.75, mul: 1.5, r: 3.6, stun: 1 }),
  U({ id: 'via-lattea', hero: 'sirio', name: 'Via lattea', desc: 'Apre un pezzo di cielo sul bersaglio: le stelle piovono per 3 s e risucchiano i nemici.', cost: 10, price: 1400, fame: 6, shape: 'pioggia', style: 'stelle', color: '#c8d8ff', pose: 'invoca', charge: 0.8, mul: 0.55, r: 3, t: 3, pull: 2.4 }),
  // Zaira, la danzatrice delle sabbie
  U({ id: 'passo-miraggio', hero: 'zaira', name: 'Passo del miraggio', desc: 'Si dissolve in sabbia e riappare oltre i nemici: li taglia e li fa sanguinare.', cost: 6, price: 650, fame: 0, shape: 'scatto', style: 'sabbia', color: '#ffd080', pose: 'scatto', charge: 0.45, mul: 1.6, r: 5, bleed: 3 }),
  U({ id: 'colonna-sabbia', hero: 'zaira', name: 'Colonna di sabbia', desc: 'Una colonna di sabbia erompe sotto il bersaglio: lo scaglia in aria e stordisce 1,2 s.', cost: 8, price: 1400, fame: 6, shape: 'meteora', style: 'sabbia', color: '#e8b060', pose: 'turbine', charge: 0.65, mul: 2.2, r: 2.4, stun: 1.2 }),
  // Thalassa, la regina degli abissi
  U({ id: 'muro-acqua', hero: 'thalassa', name: 'Muro d’acqua', desc: 'Alza un muro d’acqua attorno a sé: respinge i nemici e scudo del 45%.', cost: 10, price: 650, fame: 0, shape: 'aura', style: 'acqua', color: '#5ad8ff', pose: 'guardia', charge: 0.8, mul: 0.7, r: 3.5, push: 2.2, shield: 0.45 }),
  U({ id: 'tridente-tempesta', hero: 'thalassa', name: 'Tridente della tempesta', desc: 'Il tridente chiama il fulmine: salta fra 5 nemici e li stordisce 0,6 s.', cost: 8, price: 1400, fame: 6, shape: 'catena', style: 'fulmine', color: '#9fe7ff', pose: 'lancio', charge: 0.65, mul: 1.5, r: 6.5, n: 5, stun: 0.6 }),
  // Elios, l'arciere del sole
  U({ id: 'corona-solare', hero: 'elios', name: 'Corona solare', desc: 'Una corona di fuoco solare esplode attorno a lui e incendia tutto per 3 s.', cost: 8, price: 650, fame: 0, shape: 'anello', style: 'fuoco', color: '#ffb000', pose: 'invoca', charge: 0.7, mul: 1.5, r: 3.4, burn: 3, push: 1 }),
  U({ id: 'eclisse', hero: 'elios', name: 'Eclissi', desc: 'Oscura il sole sul bersaglio: un disco nero risucchia i nemici per 3 s e poi esplode di luce.', cost: 10, price: 1400, fame: 6, shape: 'pioggia', style: 'vuoto', color: '#ffcc33', pose: 'invoca', charge: 0.8, mul: 0.55, r: 3, t: 3, pull: 3.5 }),
  U({ id: 'ruggito-drago', hero: 'ignazio', name: 'Ruggito del drago', desc: 'Un ruggito di fuoco davanti a sé: incendia e stordisce 0,6 s.', cost: 9, price: 1400, fame: 6, shape: 'cono', style: 'fuoco', color: '#ff5a00', pose: 'ruggito', charge: 0.75, mul: 1.8, r: 5, burn: 3, stun: 0.6 }),
];

export const UNIQUE_BY_ID: Record<string, UniqueDef> = Object.fromEntries(UNIQUES.map((u) => [u.id, u]));

type Cat = 'assalto' | 'tank' | 'supporto' | 'tiratore' | 'mago';
const C = (cat: Cat, d: Omit<UniqueDef, 'hero' | 'price' | 'fame'>): UniqueDef & { cat: Cat } => ({ ...d, hero: '', price: 0, fame: 0, cat });

/**
 * Tecniche di categoria, nel Grimorio: le può imparare qualsiasi eroe di quella categoria.
 * Usano lo stesso motore delle uniche (forma + elemento), quindi carica, posa ed effetti epici.
 */
export const CAT_TECHS: (UniqueDef & { cat: Cat })[] = [
  // ⚔ Assalto
  C('assalto', { id: 'tempesta-lame', name: 'Tempesta di lame', desc: 'Si avvita su sé stesso e scaglia un uragano d’acciaio attorno: ferisce e fa sanguinare.', cost: 8, shape: 'anello', style: 'acciaio', color: '#e8f1ff', pose: 'turbine', charge: 0.6, mul: 1.7, r: 3.4, bleed: 3, push: 0.8 }),
  C('assalto', { id: 'carica-toro', name: 'Carica del toro', desc: 'Abbassa la testa e travolge tutto in linea: stordisce 1 s e scaraventa via.', cost: 7, shape: 'scatto', style: 'roccia', color: '#e0a868', pose: 'scatto', charge: 0.55, mul: 1.8, r: 5.5, stun: 1, push: 2 }),
  C('assalto', { id: 'fendente-luna', name: 'Fendente lunare', desc: 'Un fendente enorme a mezzaluna d’argento davanti a sé: danni altissimi.', cost: 7, shape: 'cono', style: 'luna', color: '#dfe7ff', pose: 'turbine', charge: 0.65, mul: 2.3, r: 4.2 }),
  C('assalto', { id: 'salto-predatore', name: 'Salto del predatore', desc: 'Balza sulla preda come una belva: sanguinamento e il 30% dei danni torna in vita.', cost: 7, shape: 'balzo', style: 'sangue', color: '#ff3355', pose: 'scatto', charge: 0.5, mul: 2.0, r: 2.6, bleed: 4, drain: 0.3 }),
  C('assalto', { id: 'furia-berserker', name: 'Furia berserker', desc: 'Un ruggito rosso sangue: attacco +45% e velocità +30% per 6 s, e ferisce chi è vicino.', cost: 12, shape: 'aura', style: 'sangue', color: '#ff2a3a', pose: 'ruggito', charge: 0.7, mul: 0.8, r: 2.6, t: 6, buff: { atk: 0.45, spd: 0.3 } }),
  // ⛨ Tank
  C('tank', { id: 'muro-pietra', name: 'Muro di pietra', desc: 'Pesta il suolo: un cerchio di pietre esce dalla terra, stordisce 1,2 s e lo copre con uno scudo del 30%.', cost: 10, shape: 'anello', style: 'roccia', color: '#c9a26b', pose: 'schianto', charge: 0.8, mul: 1.2, r: 3.4, stun: 1.2, shield: 0.3 }),
  C('tank', { id: 'catene-sacre', name: 'Catene sacre', desc: 'Catene di luce cadono sul bersaglio: trascinano i nemici al centro e li tengono lì per 3 s.', cost: 9, shape: 'pioggia', style: 'sacro', color: '#ffe28a', pose: 'lancio', charge: 0.7, mul: 0.45, r: 3, t: 3, pull: 3.5, slow: 1 }),
  C('tank', { id: 'scossa-terra', name: 'Scossa tellurica', desc: 'Pianta l’arma nel terreno: una frattura corre in avanti e stordisce 1 s chi incontra.', cost: 8, shape: 'linea', style: 'roccia', color: '#d9a066', pose: 'schianto', charge: 0.75, mul: 1.6, r: 7, stun: 1 }),
  C('tank', { id: 'sfida', name: 'Sfida del campione', desc: 'Batte sull’armatura e sfida tutti: attira i nemici vicini, difesa +40% e scudo del 35% per 6 s.', cost: 11, shape: 'aura', style: 'acciaio', color: '#9fc7ff', pose: 'guardia', charge: 0.7, mul: 0.5, r: 4.5, t: 6, pull: 3, shield: 0.35, buff: { def: 0.4 } }),
  C('tank', { id: 'martello-giudizio', name: 'Martello del giudizio', desc: 'Un martello di luce cade dal cielo sul bersaglio: danni forti e stordimento di 1,5 s.', cost: 10, shape: 'meteora', style: 'sacro', color: '#fff1a8', pose: 'invoca', charge: 0.85, mul: 2.0, r: 2.6, stun: 1.5 }),
  // ✚ Supporto
  C('supporto', { id: 'sorgente', name: 'Sorgente di luna', desc: 'Una fonte di luce d’argento sgorga ai suoi piedi: cura la squadra del 25% e scudo del 15%.', cost: 12, shape: 'aura', style: 'luna', color: '#cfe0ff', pose: 'invoca', charge: 0.8, mul: 0, r: 3, heal: 0.25, shield: 0.15 }),
  C('supporto', { id: 'nebbia-veleno', name: 'Nebbia tossica', desc: 'Una nube verde sul bersaglio per 4 s: avvelena, brucia e rallenta tutti dentro.', cost: 9, shape: 'pioggia', style: 'veleno', color: '#8be04e', pose: 'lancio', charge: 0.6, mul: 0.4, r: 3, t: 4, burn: 2, slow: 1.5 }),
  C('supporto', { id: 'luce-rimbalzante', name: 'Luce rimbalzante', desc: 'Un raggio di luce salta fra 6 nemici: ogni colpo cura chi lo lancia.', cost: 7, shape: 'catena', style: 'sacro', color: '#fff1a8', pose: 'lancio', charge: 0.55, mul: 1.1, r: 6, n: 6, drain: 0.5 }),
  C('supporto', { id: 'benedizione-alata', name: 'Benedizione alata', desc: 'Ali di luce si aprono sulla squadra: cura del 15%, attacco +25% e difesa +20% per 8 s.', cost: 13, shape: 'aura', style: 'sacro', color: '#ffe9a8', pose: 'invoca', charge: 0.85, mul: 0, r: 3, t: 8, heal: 0.15, buff: { atk: 0.25, def: 0.2 } }),
  C('supporto', { id: 'gelo-protettivo', name: 'Gelo protettivo', desc: 'Un anello di cristalli di ghiaccio: congela 1,2 s i nemici vicini e copre con uno scudo del 20%.', cost: 10, shape: 'anello', style: 'gelo', color: '#bde0fe', pose: 'guardia', charge: 0.7, mul: 0.9, r: 3.4, freeze: 1.2, shield: 0.2 }),
  // ➶ Tiratore
  C('tiratore', { id: 'pioggia-dardi', name: 'Pioggia di dardi', desc: 'Scocca verso il cielo: sei salve di frecce piovono attorno al bersaglio.', cost: 8, shape: 'grappolo', style: 'acciaio', color: '#e8e2d0', pose: 'tiro', charge: 0.75, mul: 1.1, r: 3, n: 6 }),
  C('tiratore', { id: 'colpo-perforante', name: 'Colpo perforante', desc: 'Tende l’arco al massimo: un colpo di vento lungo 12 caselle che trapassa tutto.', cost: 7, shape: 'linea', style: 'vento', color: '#c8f7ff', pose: 'tiro', charge: 0.9, mul: 2.6, r: 12, push: 1 }),
  C('tiratore', { id: 'ventaglio-fuoco', name: 'Ventaglio di fuoco', desc: 'Sette frecce infuocate a ventaglio: trapassano i nemici e li incendiano.', cost: 7, shape: 'raffica', style: 'fuoco', color: '#ff8a1f', pose: 'tiro', charge: 0.6, mul: 1.0, r: 8, n: 7, proj: 'fuoco', pierce: true, burn: 3 }),
  C('tiratore', { id: 'trappola-ghiaccio', name: 'Trappola di ghiaccio', desc: 'Un dardo di ghiaccio esplode sul bersaglio: congela 2 s chi è vicino.', cost: 9, shape: 'meteora', style: 'gelo', color: '#9fd8ff', pose: 'tiro', charge: 0.7, mul: 1.6, r: 2.4, freeze: 2 }),
  C('tiratore', { id: 'freccia-tuono', name: 'Freccia del tuono', desc: 'Una freccia carica di fulmini che salta fra 5 nemici e li stordisce 0,5 s.', cost: 7, shape: 'catena', style: 'fulmine', color: '#ffe066', pose: 'tiro', charge: 0.65, mul: 1.3, r: 7, n: 5, stun: 0.5 }),
  // ✦ Mago
  C('mago', { id: 'pioggia-meteore', name: 'Pioggia di meteore', desc: 'Il cielo si apre: cinque meteore cadono attorno al bersaglio e incendiano tutto.', cost: 11, shape: 'grappolo', style: 'fuoco', color: '#ff6b1a', pose: 'invoca', charge: 0.9, mul: 1.4, r: 3.2, n: 5, burn: 3 }),
  C('mago', { id: 'tempesta-fulmini', name: 'Tempesta di fulmini', desc: 'Una nube nera sul bersaglio scarica fulmini per 4 s: danni continui e stordimenti.', cost: 10, shape: 'pioggia', style: 'fulmine', color: '#ffe066', pose: 'invoca', charge: 0.8, mul: 0.55, r: 3, t: 4, stun: 0.3 }),
  C('mago', { id: 'raggio-vuoto', name: 'Raggio del vuoto', desc: 'Un raggio viola lungo 10 caselle che disintegra tutto in linea.', cost: 8, shape: 'linea', style: 'vuoto', color: '#b06cff', pose: 'lancio', charge: 0.8, mul: 2.5, r: 10 }),
  C('mago', { id: 'soffio-artico', name: 'Soffio artico', desc: 'Una bufera di ghiaccio davanti a sé: congela 1,5 s tutti i nemici nel cono.', cost: 8, shape: 'cono', style: 'gelo', color: '#cfeaff', pose: 'soffio', charge: 0.7, mul: 1.5, r: 5, freeze: 1.5 }),
  C('mago', { id: 'legione-spettri', name: 'Legione di spettri', desc: 'Un cerchio di rune evoca quattro scheletri che combattono per te.', cost: 14, shape: 'evoca', style: 'spettro', color: '#b9c6ff', pose: 'invoca', charge: 0.9, mul: 0, r: 2, n: 4, summon: 'scheletro' }),
];

const K = (hero: string, d: Omit<UniqueDef, 'hero' | 'price' | 'fame' | 'cost'> & { cost?: number }): UniqueDef => ({ cost: 0, ...d, hero, price: 0, fame: 0 });

/**
 * Le mosse di serie dei nuovi eroi: abilità, suprema e colpo finale della combo.
 * Girano sul motore delle uniche, ma ognuna ha anche una firma visiva tutta sua (skillfx.ts).
 */
export const HERO_KITS: UniqueDef[] = [
  // Nerea
  K('nerea', { id: 'onda-risacca', name: 'Onda di risacca', desc: '', shape: 'cono', style: 'acqua', color: '#5ad8ff', pose: 'lancio', charge: 0.55, mul: 1.3, r: 4.5, push: 2, slow: 2 }),
  K('nerea', { id: 'maremoto', name: 'Maremoto', desc: '', shape: 'aura', style: 'acqua', color: '#3ac8ff', pose: 'invoca', charge: 1.0, mul: 1.6, r: 4.5, push: 2.6, slow: 2, heal: 0.3 }),
  K('nerea', { id: 'zampillo', name: 'Zampillo', desc: '', shape: 'meteora', style: 'acqua', color: '#9fe7ff', pose: 'lancio', charge: 0, mul: 1.5, r: 1.5, slow: 1 }),
  // Brando
  K('brando', { id: 'tronco-rotante', name: 'Tronco rotante', desc: '', shape: 'linea', style: 'natura', color: '#c89a5a', pose: 'schianto', charge: 0.6, mul: 1.6, r: 7, stun: 1, push: 1.2 }),
  K('brando', { id: 'caduta-quercia', name: 'Caduta della quercia', desc: '', shape: 'meteora', style: 'natura', color: '#9cd060', pose: 'schianto', charge: 1.0, mul: 3.2, r: 3.2, stun: 1.8, shield: 0.3 }),
  K('brando', { id: 'scheggia', name: 'Schegge', desc: '', shape: 'cono', style: 'natura', color: '#d8b070', pose: 'schianto', charge: 0, mul: 1.6, r: 2.8, push: 1 }),
  // Cassio
  K('cassio', { id: 'ballata-ferro', name: 'Ballata di ferro', desc: '', shape: 'aura', style: 'suono', color: '#ffd060', pose: 'invoca', charge: 0.7, mul: 0.5, r: 3, t: 6, heal: 0.1, buff: { atk: 0.3, spd: 0.2 } }),
  K('cassio', { id: 'crescendo', name: 'Crescendo', desc: '', shape: 'anello', style: 'suono', color: '#ffd060', pose: 'ruggito', charge: 1.0, mul: 2.0, r: 4.8, stun: 1.5, heal: 0.15 }),
  K('cassio', { id: 'accordo', name: 'Accordo', desc: '', shape: 'catena', style: 'suono', color: '#ffe9a0', pose: 'tiro', charge: 0, mul: 0.9, r: 6, n: 3 }),
  // Dagna
  K('dagna', { id: 'dardo-esplosivo', name: 'Dardo esplosivo', desc: '', shape: 'meteora', style: 'fuoco', color: '#ff8a3a', pose: 'tiro', charge: 0.6, mul: 2.0, r: 2.2, burn: 2 }),
  K('dagna', { id: 'salva-catapulta', name: 'Salva di catapulta', desc: '', shape: 'grappolo', style: 'roccia', color: '#ff9a3a', pose: 'invoca', charge: 1.0, mul: 1.5, r: 2, n: 8, stun: 0.6, burn: 2 }),
  K('dagna', { id: 'quadrello', name: 'Quadrello', desc: '', shape: 'linea', style: 'acciaio', color: '#e8ecff', pose: 'tiro', charge: 0, mul: 1.4, r: 8 }),
  // Sirio
  K('sirio', { id: 'costellazione', name: 'Costellazione', desc: '', shape: 'grappolo', style: 'stelle', color: '#ffe9a0', pose: 'invoca', charge: 0.7, mul: 1.4, r: 1.7, n: 5 }),
  K('sirio', { id: 'cometa', name: 'Cometa', desc: '', shape: 'linea', style: 'stelle', color: '#9fd0ff', pose: 'lancio', charge: 1.0, mul: 3.2, r: 12, burn: 3 }),
  K('sirio', { id: 'stella-cadente', name: 'Stella cadente', desc: '', shape: 'meteora', style: 'stelle', color: '#ffe9a0', pose: 'lancio', charge: 0, mul: 1.6, r: 1.6 }),
  // Zaira
  K('zaira', { id: 'turbine-sabbia', name: 'Turbine di sabbia', desc: '', shape: 'anello', style: 'sabbia', color: '#ffd080', pose: 'turbine', charge: 0.5, mul: 1.6, r: 3.1, slow: 2 }),
  K('zaira', { id: 'tempesta-deserto', name: 'Tempesta del deserto', desc: '', shape: 'pioggia', style: 'sabbia', color: '#e8b060', pose: 'turbine', charge: 1.0, mul: 0.75, r: 4.2, t: 4, pull: 2.2, slow: 2 }),
  K('zaira', { id: 'lama-duna', name: 'Lama di duna', desc: '', shape: 'cono', style: 'sabbia', color: '#ffe0a0', pose: 'turbine', charge: 0, mul: 1.5, r: 3, bleed: 2 }),
  // Thalassa
  K('thalassa', { id: 'vortice-abissale', name: 'Vortice abissale', desc: '', shape: 'pioggia', style: 'acqua', color: '#2ab8ff', pose: 'invoca', charge: 0.7, mul: 0.5, r: 3, t: 3, pull: 4, slow: 1 }),
  K('thalassa', { id: 'kraken', name: 'Risveglio del Kraken', desc: '', shape: 'anello', style: 'acqua', color: '#3ad8ff', pose: 'schianto', charge: 1.0, mul: 2.4, r: 5, stun: 1.6, shield: 0.4 }),
  K('thalassa', { id: 'colpo-marea', name: 'Colpo di marea', desc: '', shape: 'cono', style: 'acqua', color: '#7ae8ff', pose: 'schianto', charge: 0, mul: 1.6, r: 3.2, push: 1.5 }),
  // Elios
  K('elios', { id: 'raggio-solare', name: 'Raggio solare', desc: '', shape: 'linea', style: 'sacro', color: '#ffe066', pose: 'tiro', charge: 0.7, mul: 2.4, r: 11, burn: 2 }),
  K('elios', { id: 'sole-nascente', name: 'Sole nascente', desc: '', shape: 'meteora', style: 'fuoco', color: '#ffcc33', pose: 'invoca', charge: 1.1, mul: 3.4, r: 3.8, burn: 3, stun: 1 }),
  K('elios', { id: 'freccia-alba', name: 'Frecce dell’alba', desc: '', shape: 'raffica', style: 'sacro', color: '#fff3b0', pose: 'tiro', charge: 0, mul: 0.9, r: 9, n: 3, proj: 'freccia', pierce: true }),
];

/** Tutte le tecniche col motore delle uniche: quelle degli eroi, quelle di categoria e le mosse di serie dei nuovi eroi. */
export const TECH_DEF_BY_ID: Record<string, UniqueDef> = { ...Object.fromEntries(HERO_KITS.map((u) => [u.id, u])), ...UNIQUE_BY_ID, ...Object.fromEntries(CAT_TECHS.map((u) => [u.id, u])) };

export function uniquesOf(heroId: string) {
  return UNIQUES.filter((u) => u.hero === heroId);
}
