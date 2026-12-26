/** Le case, solo dati: muri, porte, finestre, mobili, lampade. Metri; x verso est, z verso sud, y in alto. */
export type Materia = 'cartongesso' | 'mattone' | 'cemento' | 'legno' | 'stoffa' | 'metallo' | 'ceramica' | 'vetro' | 'carta' | 'carne' | 'terra';
export type Finitura = 'parquet' | 'piastrelle' | 'intonaco' | 'maiolica' | 'cemento' | 'mattoni' | 'soffitto' | 'lamiera';
export interface Stanza { id: string; nome: string; r: [number, number, number, number]; pav: Finitura; muro: Finitura; tinta: number; fuori?: boolean; /** quanto rimbomba: secondi di coda */ eco: number; soffitto?: boolean }
export interface Buco { da: number; a: number; tipo: 'porta' | 'vano' | 'finestra' | 'vetrata'; base?: number; alto?: number; id?: string; blindata?: boolean; /** da che parte apre: 1 verso le coordinate maggiori */ apre?: 1 | -1; cardine?: 0 | 1 }
export interface Muro { a: [number, number]; b: [number, number]; t: number; m: Materia; buchi?: Buco[]; alto?: number; /** finitura e tinta proprie, se diverse da quelle della stanza */ fin?: Finitura; tinta?: number }
export interface Mobile { m: string; p: [number, number]; g?: number; y?: number; mat?: Materia; id?: string; /** ingombro dimezzato o nullo: ci si passa */ libero?: boolean }
export interface Lampada { id: string; nome: string; p: [number, number, number]; /** altre lampade sulla stessa linea */ copie?: [number, number, number][]; colore: number; forza: number; raggio?: number; tipo: 'plafoniera' | 'sospesa' | 'neon' }
export interface Ingresso { id: string; nome: string; nota: string; p: [number, number]; g: number; porta: string }
export interface Pianta {
  id: string; nome: string; indirizzo: string; alto: number; /** metri per punto nella mappa delle luci */ passo?: number; /** usa anche gli arredi da esterno e da magazzino */ arredi2?: boolean; /** sottoterra: fuori non c'è il cielo */ buio?: boolean; /** quanti in squadra, quanti in tutti contro tutti, e da dove si parte */ partita: { squadre: number; ffa: number; nota: string; campi: [[number, number, number, number], [number, number, number, number]] }; stanze: Stanza[]; muri: Muro[]; mobili: Mobile[]; lampade: Lampada[]; esterne: { p: [number, number, number]; forza: number }[]; ingressi: Ingresso[];
  /** posti dove può stare qualcuno: x, z, verso in gradi; `copre` = dietro un riparo */
  posti: { p: [number, number]; g: number; st: string; copre?: boolean; seduto?: boolean }[]; crollo?: { r: [number, number, number, number]; y: number }; quadro: [number, number, number];
  tavola?: { p: [number, number]; y: number; posti: [number, number][] }; scarpe?: { p: [number, number]; passo: [number, number] }; bombe: [number, number, number][]; tubi: [number, number, number, number, number, number][];
}
import { DEPOSITO, METRO } from './mappe';
const gradi = (g: number) => (g * Math.PI) / 180;
export { gradi };

export const APPARTAMENTO: Pianta = {
  id: 'appartamento', nome: 'Appartamento', indirizzo: 'Via dei Mille 41, terzo piano', alto: 2.7,
  stanze: [
    { id: 'camera', nome: 'Camera', r: [0, 0, 4.4, 4.2], pav: 'parquet', muro: 'intonaco', tinta: 0xc9bfae, eco: 0.25 },
    { id: 'bagno', nome: 'Bagno', r: [4.4, 0, 7, 4.2], pav: 'piastrelle', muro: 'maiolica', tinta: 0xdfe6e4, eco: 0.9 },
    { id: 'cameretta', nome: 'Cameretta', r: [7, 0, 10.4, 4.2], pav: 'parquet', muro: 'intonaco', tinta: 0xa9b8bd, eco: 0.25 },
    { id: 'studio', nome: 'Studio', r: [10.4, 0, 14, 4.2], pav: 'parquet', muro: 'intonaco', tinta: 0xb9b49a, eco: 0.3 },
    { id: 'corridoio', nome: 'Corridoio', r: [0, 4.2, 10.4, 5.7], pav: 'parquet', muro: 'intonaco', tinta: 0xd4c9b4, eco: 0.55 },
    { id: 'ingresso', nome: 'Ingresso', r: [10.4, 4.2, 14, 7.4], pav: 'parquet', muro: 'intonaco', tinta: 0xd4c9b4, eco: 0.45 },
    { id: 'ripostiglio', nome: 'Ripostiglio', r: [10.4, 7.4, 14, 10], pav: 'piastrelle', muro: 'intonaco', tinta: 0xc4c0b6, eco: 0.3 },
    { id: 'cucina', nome: 'Cucina', r: [0, 5.7, 4.4, 10], pav: 'piastrelle', muro: 'intonaco', tinta: 0xd8d2bd, eco: 0.6 },
    { id: 'soggiorno', nome: 'Soggiorno', r: [4.4, 5.7, 10.4, 10], pav: 'parquet', muro: 'intonaco', tinta: 0xb8a48c, eco: 0.4 },
    { id: 'pianerottolo', nome: 'Pianerottolo', r: [14, 4, 17, 7.6], pav: 'cemento', muro: 'intonaco', tinta: 0xa7a89d, eco: 1.8 },
    { id: 'balcone', nome: 'Balcone', r: [4.4, 10, 10.4, 11.6], pav: 'cemento', muro: 'mattoni', tinta: 0xffffff, eco: 0, fuori: true, soffitto: false },
    { id: 'scala', nome: 'Scala di servizio', r: [-2.2, 6, 0, 9], pav: 'cemento', muro: 'mattoni', tinta: 0xffffff, eco: 0, fuori: true, soffitto: false },
  ],
  muri: [
    { a: [0, 0], b: [14, 0], t: 0.3, m: 'mattone', buchi: [{ da: 1.4, a: 3, tipo: 'finestra' }, { da: 5.4, a: 6.1, tipo: 'finestra', base: 1.6 }, { da: 8, a: 9.4, tipo: 'finestra' }, { da: 11.5, a: 12.9, tipo: 'finestra' }] },
    { a: [0, 10], b: [14, 10], t: 0.3, m: 'mattone', buchi: [{ da: 1.4, a: 3, tipo: 'finestra' }, { da: 6.6, a: 8.2, tipo: 'vetrata', alto: 2.3, id: 'balcone', apre: -1 }] },
    { a: [0, 0], b: [0, 10], t: 0.3, m: 'mattone', buchi: [{ da: 7, a: 7.95, tipo: 'porta', id: 'servizio', apre: 1, cardine: 1 }] },
    { a: [14, 0], b: [14, 10], t: 0.3, m: 'mattone', buchi: [{ da: 5.2, a: 6.15, tipo: 'porta', id: 'ingresso', apre: -1, blindata: true }] },
    { a: [0, 4.2], b: [14, 4.2], t: 0.12, m: 'cartongesso', buchi: [{ da: 2.9, a: 3.75, tipo: 'porta', id: 'camera', apre: -1, cardine: 1 }, { da: 5.2, a: 6, tipo: 'porta', id: 'bagno', apre: -1, cardine: 1 }, { da: 8.2, a: 9.05, tipo: 'porta', id: 'cameretta', apre: -1 }, { da: 11.1, a: 11.95, tipo: 'porta', id: 'studio', apre: -1 }] },
    { a: [0, 5.7], b: [10.4, 5.7], t: 0.12, m: 'cartongesso', buchi: [{ da: 2, a: 2.85, tipo: 'porta', id: 'cucina', apre: 1 }, { da: 6.9, a: 8.4, tipo: 'vano', alto: 2.3 }] },
    { a: [4.4, 0], b: [4.4, 4.2], t: 0.14, m: 'mattone' }, { a: [7, 0], b: [7, 4.2], t: 0.14, m: 'mattone' },
    { a: [4.4, 5.7], b: [4.4, 10], t: 0.12, m: 'cartongesso', buchi: [{ da: 7.6, a: 8.45, tipo: 'porta', id: 'cucina2', apre: -1, cardine: 1 }] },
    { a: [10.4, 0], b: [10.4, 10], t: 0.12, m: 'cartongesso', buchi: [{ da: 2.9, a: 3.75, tipo: 'porta', id: 'passaggio', apre: 1, cardine: 1 }, { da: 4.36, a: 5.54, tipo: 'vano', alto: 2.35 }, { da: 6.2, a: 7.05, tipo: 'porta', id: 'soggiorno', apre: -1 }] },
    { a: [10.4, 7.4], b: [14, 7.4], t: 0.12, m: 'cartongesso', buchi: [{ da: 11.5, a: 12.3, tipo: 'porta', id: 'ripostiglio', apre: 1 }] },
    { a: [17, 4], b: [17, 7.6], t: 0.3, m: 'cemento' }, { a: [14, 4], b: [17, 4], t: 0.2, m: 'cemento' }, { a: [14, 7.6], b: [17, 7.6], t: 0.2, m: 'cemento' },
    { a: [4.4, 11.6], b: [10.4, 11.6], t: 0.12, m: 'cemento', alto: 1 }, { a: [4.4, 10], b: [4.4, 11.6], t: 0.12, m: 'cemento', alto: 1 }, { a: [10.4, 10], b: [10.4, 11.6], t: 0.12, m: 'cemento', alto: 1 },
    { a: [-2.2, 6], b: [-2.2, 9], t: 0.1, m: 'cemento', alto: 1 }, { a: [-2.2, 6], b: [0, 6], t: 0.1, m: 'cemento', alto: 1 }, { a: [-2.2, 9], b: [0, 9], t: 0.1, m: 'cemento', alto: 1 },
  ],
  mobili: [
    { m: 'letto', p: [1.4, 1.75], g: 90, mat: 'stoffa' }, { m: 'armadio', p: [4, 1.3], g: -90, mat: 'legno' }, { m: 'termo', p: [2.2, 0.24], mat: 'metallo' }, { m: 'comodino', p: [0.42, 3.05], mat: 'legno' },
    { m: 'doccia', p: [5.5, 0.76], mat: 'ceramica' }, { m: 'water', p: [4.82, 2.15], g: 90, mat: 'ceramica' }, { m: 'lavabo', p: [4.7, 3.15], mat: 'ceramica' },
    { m: 'letto', p: [8.35, 1.26], g: 90, mat: 'stoffa' }, { m: 'libreria', p: [10.12, 0.9], g: -90, mat: 'legno' }, { m: 'scatole', p: [7.62, 3.35], g: 90, mat: 'carta' }, { m: 'termo', p: [8.9, 0.24], mat: 'metallo' },
    { m: 'scrivania', p: [12.2, 0.95], g: 90, mat: 'legno' }, { m: 'libreria', p: [13.63, 2.2], g: -90, mat: 'legno' }, { m: 'libreria', p: [13.63, 3.3], g: -90, mat: 'legno' }, { m: 'sedia', p: [11, 2.3], g: 130, mat: 'metallo' },
    { m: 'pianta', p: [10.95, 6.82], mat: 'terra' }, { m: 'termo', p: [13.1, 7.24], g: 180, mat: 'metallo' }, { m: 'quadroel', p: [13.69, 8.7], g: -90, y: 1, mat: 'metallo', libero: true }, { m: 'scatole', p: [11.2, 9.35], mat: 'carta' }, { m: 'tubi', p: [12.7, 9.72], g: 180, mat: 'metallo', libero: true },
    { m: 'frigo', p: [0.6, 9.42], g: 180, mat: 'metallo' }, { m: 'cucina', p: [1.95, 9.52], g: 180, mat: 'legno' }, { m: 'lavatrice', p: [3.2, 9.46], g: 180, mat: 'metallo' }, { m: 'caffe', p: [3.2, 9.5], y: 0.82, g: 180, mat: 'metallo', libero: true }, { m: 'bollitore', p: [1.62, 9.55], y: 0.94, g: 200, mat: 'metallo', libero: true }, { m: 'tavolino', p: [3.45, 6.75], mat: 'legno' },
    { m: 'divano', p: [5.62, 6.32], mat: 'stoffa' }, { m: 'mobiletv', p: [5.4, 9.6], g: 180, mat: 'legno' }, { m: 'tavolo', p: [9.3, 8.45], mat: 'legno' }, { m: 'pianta', p: [9.05, 6.27], mat: 'terra' }, { m: 'lampada', p: [4.75, 7.2], mat: 'metallo' },
  ],
  lampade: [
    { id: 'camera', nome: 'camera', p: [2.2, 2.6, 2.1], colore: 0xffc489, forza: 9, tipo: 'plafoniera' }, { id: 'bagno', nome: 'bagno', p: [5.7, 2.6, 2.4], colore: 0xe6f0ff, forza: 8, tipo: 'plafoniera' },
    { id: 'cameretta', nome: 'cameretta', p: [8.7, 2.6, 2.1], colore: 0xffcf9e, forza: 8, tipo: 'plafoniera' }, { id: 'studio', nome: 'studio', p: [12.2, 2.6, 2.2], colore: 0xffb878, forza: 8, tipo: 'plafoniera' },
    { id: 'corridoio', nome: 'corridoio', p: [6.2, 2.28, 4.95], colore: 0xffd2a0, forza: 7, tipo: 'plafoniera' }, { id: 'cucina', nome: 'cucina', p: [2.2, 2.62, 7.8], colore: 0xdce9ff, forza: 11, tipo: 'neon' },
    { id: 'soggiorno', nome: 'soggiorno', p: [9.3, 1.95, 8.45], colore: 0xffae66, forza: 9, tipo: 'sospesa' }, { id: 'ingresso', nome: 'ingresso', p: [12.2, 2.6, 5.8], colore: 0xffcd98, forza: 7, tipo: 'plafoniera' },
  ],
  esterne: [{ p: [15.6, 2.5, 5.8], forza: 5 }],
  ingressi: [
    { id: 'principale', nome: 'Portone', nota: 'Porta blindata. Serve la carica, e ti aspettano da questa parte.', p: [15.6, 5.7], g: -90, porta: 'ingresso' },
    { id: 'balcone', nome: 'Balcone', nota: 'Ti cali dal tetto. Vetrata sul soggiorno: ti vedono arrivare.', p: [9.4, 11], g: 30, porta: 'balcone' },
    { id: 'servizio', nome: 'Scala di servizio', nota: 'Porta di legno sulla cucina. Silenziosa, ma il corridoio è lungo.', p: [-1.4, 7.5], g: 90, porta: 'servizio' },
  ],
  posti: [
    { p: [3.2, 2.9], g: 200, st: 'camera' }, { p: [0.6, 3.7], g: 100, st: 'camera', copre: true }, { p: [3.2, 0.7], g: 0, st: 'camera' }, { p: [6.4, 3.4], g: 200, st: 'bagno' }, { p: [6.5, 1.7], g: 0, st: 'bagno', copre: true },
    { p: [9.6, 2.5], g: 220, st: 'cameretta' }, { p: [7.4, 2.45], g: 90, st: 'cameretta', copre: true }, { p: [11.9, 2.6], g: 0, st: 'studio' }, { p: [10.9, 0.9], g: 60, st: 'studio', copre: true },
    { p: [1, 4.95], g: 90, st: 'corridoio' }, { p: [9.6, 4.95], g: -90, st: 'corridoio' }, { p: [13.3, 6.7], g: -90, st: 'ingresso', copre: true }, { p: [11.2, 5.4], g: 90, st: 'ingresso' }, { p: [12.6, 8.2], g: 180, st: 'ripostiglio' },
    { p: [1.8, 8.4], g: 180, st: 'cucina' }, { p: [3.6, 8.9], g: 200, st: 'cucina', copre: true }, { p: [0.9, 6.3], g: 90, st: 'cucina' }, { p: [6.2, 8], g: 180, st: 'soggiorno' }, { p: [7.9, 7.4], g: 90, st: 'soggiorno' }, { p: [8.1, 9.4], g: 0, st: 'soggiorno', copre: true }, { p: [5.2, 8.6], g: 200, st: 'soggiorno' },
  ],
  partita: { squadre: 3, ffa: 5, nota: 'Stanze strette, si spara da vicino.', campi: [[-2.2, 0, 4.4, 10], [10.4, 0, 17, 10]] },
  crollo: { r: [3.2, 4.26, 9, 5.64], y: 2.4 }, quadro: [13.6, 1.45, 8.7],
  tavola: { p: [9.3, 8.45], y: 0.735, posti: [[-0.5, -0.45], [-0.5, 0.45], [0.5, -0.45], [0.5, 0.45], [0, 0.95], [0, -0.95]] }, scarpe: { p: [12.55, 4.45], passo: [0.36, 0] },
  bombe: [[13.1, 0.12, 9.5], [3.6, 0.1, 3.7], [6.65, 0.1, 3.9], [0.5, 0.12, 8.6], [8.5, 0.12, 9.75], [10.8, 0.12, 0.4]],
  tubi: [[4.52, 0.62, 3.15, 4.52, 0.25, 3.15], [12.3, 2.2, 9.78, 12.3, 0.4, 9.78], [4.52, 0.7, 2.15, 4.52, 0.2, 2.15]],
};
export type IdPianta = 'appartamento' | 'deposito' | 'metro';
export const PIANTE: Record<IdPianta, Pianta> = { appartamento: APPARTAMENTO, deposito: DEPOSITO, metro: METRO };
