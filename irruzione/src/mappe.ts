/** Le mappe grandi delle partite: un deposito al porto e una fermata della metro chiusa, col treno fermo in banchina. Solo dati. */
import type { Pianta, Mobile, Buco, Muro } from './pianta';
const fila = (m: string, x: number, z: number, n: number, dx: number, g = 0, o: Partial<Mobile> = {}): Mobile[] => Array.from({ length: n }, (_, i) => ({ m, p: [x + i * dx, z] as [number, number], g, ...o }));
const pila = (m: string, x: number, z: number, n: number, h: number, g = 0): Mobile[] => Array.from({ length: n }, (_, i) => ({ m, p: [x, z] as [number, number], y: i * h, g }));
const fin = (...l: [number, number][]): Buco[] => l.map(([da, a]) => ({ da, a, tipo: 'finestra', base: 1, alto: 2.05 }));

export const DEPOSITO: Pianta = {
  id: 'deposito', nome: 'Deposito', indirizzo: 'Molo 7, capannone sequestrato', alto: 4.4, passo: 0.1, arredi2: true,
  stanze: [
    { id: 'ufficio', nome: 'Ufficio', r: [0, 0, 6, 5.5], pav: 'piastrelle', muro: 'intonaco', tinta: 0xb9b49a, eco: 0.4 },
    { id: 'officina', nome: 'Officina', r: [0, 5.5, 6, 12], pav: 'cemento', muro: 'mattoni', tinta: 0xffffff, eco: 0.8 },
    { id: 'spogliatoio', nome: 'Spogliatoio', r: [0, 12, 6, 18], pav: 'piastrelle', muro: 'maiolica', tinta: 0xdfe6e4, eco: 0.9 },
    { id: 'capannone', nome: 'Capannone', r: [6, 0, 27, 18], pav: 'cemento', muro: 'lamiera', tinta: 0x8fa3a6, eco: 1.9 },
    { id: 'piazzale', nome: 'Piazzale', r: [27, 0, 36, 18], pav: 'cemento', muro: 'mattoni', tinta: 0xffffff, eco: 0, fuori: true, soffitto: false },
  ],
  muri: [
    { a: [0, 0], b: [27, 0], t: 0.3, m: 'mattone', buchi: [{ da: 2, a: 4, tipo: 'finestra' }, ...[[8, 10], [12, 14], [16, 18], [20, 22]].map(([da, a]) => ({ da, a, tipo: 'finestra', base: 3.1, alto: 3.9 }) as Buco)] },
    { a: [0, 18], b: [27, 18], t: 0.3, m: 'mattone', buchi: [[8, 10], [12, 14], [16, 18], [20, 22]].map(([da, a]) => ({ da, a, tipo: 'finestra', base: 3.1, alto: 3.9 }) as Buco) },
    { a: [27, 0], b: [36, 0], t: 0.3, m: 'cemento', alto: 3.2 }, { a: [27, 18], b: [36, 18], t: 0.3, m: 'cemento', alto: 3.2 }, { a: [36, 0], b: [36, 18], t: 0.3, m: 'cemento', alto: 3.2 }, { a: [0, 0], b: [0, 18], t: 0.3, m: 'mattone' },
    { a: [27, 0], b: [27, 18], t: 0.24, m: 'mattone', buchi: [{ da: 3, a: 6.2, tipo: 'vano', alto: 3.2 }, { da: 8.55, a: 9.5, tipo: 'porta', id: 'laterale', apre: 1 }, { da: 11.8, a: 15, tipo: 'vano', alto: 3.2 }] },
    { a: [6, 0], b: [6, 18], t: 0.16, m: 'mattone', buchi: [{ da: 1, a: 2.8, tipo: 'finestra' }, { da: 3.7, a: 4.65, tipo: 'porta', id: 'ufficio', apre: -1 }, { da: 7.3, a: 10.1, tipo: 'vano', alto: 3 }, { da: 13.4, a: 14.35, tipo: 'porta', id: 'spogliatoio', apre: -1 }] },
    { a: [0, 5.5], b: [6, 5.5], t: 0.14, m: 'mattone', buchi: [{ da: 1.2, a: 2.15, tipo: 'porta', id: 'retro', apre: -1 }] },
    { a: [0, 12], b: [6, 12], t: 0.14, m: 'mattone', buchi: [{ da: 1.2, a: 2.15, tipo: 'porta', id: 'docce', apre: 1 }] },
  ],
  mobili: [
    { m: 'scrivania', p: [3, 1.1], g: 90, mat: 'legno' }, { m: 'sedia', p: [2.4, 2.6], g: 160, mat: 'metallo' }, { m: 'libreria', p: [0.42, 1.2], g: 90, mat: 'legno' }, { m: 'libreria', p: [0.42, 2.4], g: 90, mat: 'legno' }, { m: 'divano', p: [4.3, 4.88], g: 180, mat: 'stoffa' }, { m: 'pianta', p: [0.55, 4.9], mat: 'terra' },
    { m: 'quadroel', p: [0.31, 8.4], g: 90, y: 1, mat: 'metallo', libero: true }, ...pila('cassa', 1.3, 6.9, 2, 1.03), { m: 'fusto', p: [0.6, 10.9] }, { m: 'fusto2', p: [1.25, 11.3] }, { m: 'fusto', p: [0.55, 11.55] }, { m: 'cassa2', p: [4.2, 11.2] }, { m: 'cestino', p: [5.5, 6.1] }, ...pila('bancale', 4.6, 6.4, 5, 0.146),
    { m: 'armadio', p: [3.06, 17.5], g: 180, mat: 'legno' }, { m: 'armadio', p: [4.9, 17.5], g: 180, mat: 'legno' }, { m: 'panca', p: [3.6, 15.4] }, { m: 'doccia', p: [1.13, 17.28], g: 180, mat: 'ceramica' }, { m: 'lavabo', p: [0.35, 14], mat: 'ceramica' }, { m: 'lavabo', p: [0.35, 14.9], mat: 'ceramica' },
    { m: 'container', p: [16.5, 9], mat: 'metallo' }, ...fila('scaffale', 9.9, 2.9, 2, 2.76), ...fila('scaffale', 18.4, 2.9, 2, 2.76), ...fila('scaffale', 9.9, 15.1, 2, 2.76), ...fila('scaffale', 18.4, 15.1, 2, 2.76),
    { m: 'cassa', p: [8.3, 6.6] }, ...pila('cassa', 15.6, 5.9, 2, 1.03), { m: 'cassa2', p: [15.6, 4.7] }, { m: 'cassa2', p: [23.4, 5.9], g: 90 }, { m: 'cassa', p: [8.3, 11.6], g: 90 }, ...pila('cassa2', 15.4, 12.3, 2, 1.03), { m: 'cassa', p: [15.4, 13.5] }, { m: 'cassa2', p: [24.9, 9], g: 90 }, { m: 'cassa', p: [24.9, 10.7] },
    { m: 'muletto', p: [24.3, 16.4], g: 90 }, { m: 'fusto', p: [6.6, 0.7] }, { m: 'fusto2', p: [7.25, 0.62] }, { m: 'fusto', p: [7, 1.3] }, { m: 'fusto2', p: [6.7, 17.3] }, { m: 'fusto', p: [7.35, 17.4] }, { m: 'fusto', p: [26.35, 7.6] }, { m: 'fusto2', p: [26.4, 1.2] }, ...pila('bancale', 23.4, 1.1, 7, 0.146), ...pila('bancale', 15.5, 0.95, 4, 0.146), ...pila('bancale', 15.5, 17.1, 6, 0.146),
    { m: 'container', p: [34.1, 9], g: 90, mat: 'metallo' }, { m: 'barriera', p: [29.6, 7.1] }, { m: 'barriera', p: [29.6, 11] }, { m: 'cassa', p: [31, 2], g: 90 }, { m: 'cassa2', p: [31, 16.1], g: 90 }, { m: 'fusto', p: [28, 1] }, { m: 'fusto2', p: [28.1, 17.1] }, { m: 'barriera', p: [31.3, 9.05], g: 90 },
  ],
  lampade: [
    { id: 'nord', nome: 'capannone nord', p: [9.4, 4.2, 5], copie: [[16.5, 4.2, 5], [23.6, 4.2, 5]], colore: 0xe3ecff, forza: 22, tipo: 'neon' }, { id: 'sud', nome: 'capannone sud', p: [9.4, 4.2, 13], copie: [[16.5, 4.2, 13], [23.6, 4.2, 13]], colore: 0xffdfb0, forza: 22, tipo: 'neon' },
    { id: 'ufficio', nome: 'ufficio', p: [3, 4.1, 2.9], colore: 0xffc489, forza: 15, tipo: 'plafoniera' }, { id: 'officina', nome: 'officina', p: [3, 2.7, 8.8], colore: 0xffb066, forza: 11, tipo: 'sospesa' }, { id: 'spogliatoio', nome: 'spogliatoio', p: [3, 4.2, 14.6], colore: 0xdcebff, forza: 14, tipo: 'neon' },
    { id: 'piazzale', nome: 'piazzale', p: [28, 3.6, 7.6], copie: [[28, 3.6, 17], [35, 3.6, 1.2]], colore: 0xffa040, forza: 20, tipo: 'sospesa' },
  ],
  esterne: [], ingressi: [], bombe: [], tubi: [], quadro: [0.36, 1.45, 8.4], partita: { squadre: 4, ffa: 7, nota: 'Corsie lunghe, scaffali e container. Buono per ogni classe.', campi: [[0, 0, 6, 18], [28, 0, 36, 18]] },
  posti: [
    { p: [4.8, 2.4], g: 90, st: 'ufficio' }, { p: [1.6, 3.6], g: 90, st: 'ufficio', copre: true }, { p: [3.2, 6.6], g: 90, st: 'officina' }, { p: [5, 9.8], g: 90, st: 'officina' }, { p: [2.4, 9.8], g: 90, st: 'officina', copre: true }, { p: [4.8, 13.2], g: 90, st: 'spogliatoio' }, { p: [2.2, 14], g: 90, st: 'spogliatoio', copre: true }, { p: [5.2, 16], g: 20, st: 'spogliatoio' },
    { p: [7.3, 5], g: 90, st: 'capannone', copre: true }, { p: [7.2, 9], g: 90, st: 'capannone' }, { p: [7.2, 13.4], g: 90, st: 'capannone', copre: true }, { p: [11.3, 5.4], g: 90, st: 'capannone' }, { p: [11.3, 1.2], g: 90, st: 'capannone', copre: true }, { p: [11.3, 12.4], g: 90, st: 'capannone' }, { p: [11.3, 16.8], g: 90, st: 'capannone', copre: true }, { p: [14.1, 5.6], g: 90, st: 'capannone', copre: true }, { p: [17.3, 5.6], g: -90, st: 'capannone', copre: true }, { p: [17.1, 12.4], g: -90, st: 'capannone', copre: true }, { p: [13.7, 12.4], g: 90, st: 'capannone', copre: true }, { p: [20, 6.4], g: -90, st: 'capannone' }, { p: [20.2, 1.2], g: -90, st: 'capannone', copre: true }, { p: [20, 12], g: -90, st: 'capannone' }, { p: [20.2, 16.8], g: -90, st: 'capannone', copre: true }, { p: [24.9, 6.2], g: -90, st: 'capannone', copre: true }, { p: [23.3, 9], g: -90, st: 'capannone' }, { p: [25.6, 13.6], g: -90, st: 'capannone' },
    { p: [28.6, 4], g: -90, st: 'piazzale' }, { p: [29.6, 8.1], g: 0, st: 'piazzale', copre: true }, { p: [29.6, 9.9], g: 180, st: 'piazzale', copre: true }, { p: [28.6, 14.4], g: -90, st: 'piazzale' }, { p: [32.1, 5], g: -90, st: 'piazzale' }, { p: [32.1, 13], g: -90, st: 'piazzale' }, { p: [32.6, 1.4], g: -90, st: 'piazzale', copre: true }, { p: [32.6, 16.6], g: -90, st: 'piazzale', copre: true },
  ],
};

const colonna = (x: number): Muro => ({ a: [x - 0.3, 6.1], b: [x + 0.3, 6.1], t: 0.6, m: 'cemento', fin: 'maiolica' });
export const METRO: Pianta = {
  id: 'metro', nome: 'Metro', indirizzo: 'Fermata Arsenale, chiusa per lavori', alto: 3.3, passo: 0.1, arredi2: true, buio: true,
  stanze: [
    { id: 'treno', nome: 'Treno', r: [2, 0, 36, 2.9], pav: 'piastrelle', muro: 'intonaco', tinta: 0xbfc6c4, eco: 0.35 },
    { id: 'banchina', nome: 'Banchina', r: [0, 2.9, 38, 9.4], pav: 'piastrelle', muro: 'maiolica', tinta: 0xffffff, eco: 2 },
    { id: 'tecnico', nome: 'Locale tecnico', r: [0, 9.4, 11, 16], pav: 'cemento', muro: 'cemento', tinta: 0xffffff, eco: 0.9 },
    { id: 'atrio', nome: 'Atrio', r: [11, 9.4, 27, 16], pav: 'piastrelle', muro: 'maiolica', tinta: 0xffffff, eco: 1.6 },
    { id: 'biglietteria', nome: 'Biglietteria', r: [27, 9.4, 38, 16], pav: 'parquet', muro: 'intonaco', tinta: 0xa9b8bd, eco: 0.4 },
  ],
  muri: [
    { a: [2, 0], b: [36, 0], t: 0.16, m: 'metallo', buchi: fin([3.2, 5.8], [7, 9.6], [10.4, 12.6], [14.2, 16.8], [17.8, 20.4], [21.4, 23.8], [25.6, 28], [29, 31.4], [32.4, 34.8]) },
    { a: [2, 0], b: [2, 2.9], t: 0.16, m: 'metallo' }, { a: [36, 0], b: [36, 2.9], t: 0.16, m: 'metallo' },
    { a: [13.4, 0], b: [13.4, 2.9], t: 0.12, m: 'metallo', buchi: [{ da: 0.95, a: 2, tipo: 'vano', alto: 2.1 }] }, { a: [24.7, 0], b: [24.7, 2.9], t: 0.12, m: 'metallo', buchi: [{ da: 0.95, a: 2, tipo: 'vano', alto: 2.1 }] },
    { a: [2, 2.9], b: [36, 2.9], t: 0.14, m: 'metallo', fin: 'lamiera', tinta: 0x6f8f9c, buchi: [...[4, 9.6, 15.2, 21.3, 27, 32.6].map((da) => ({ da, a: da + 1.4, tipo: 'vano', alto: 2.15 }) as Buco), ...fin([6.2, 8.8], [11.6, 13], [17.4, 20.4], [23, 24.3], [28.9, 31.8], [34.4, 35.4])] },
    { a: [0, 2.9], b: [2, 2.9], t: 0.3, m: 'cemento' }, { a: [36, 2.9], b: [38, 2.9], t: 0.3, m: 'cemento' }, { a: [0, 2.9], b: [0, 16], t: 0.3, m: 'cemento' }, { a: [38, 2.9], b: [38, 16], t: 0.3, m: 'cemento' }, { a: [0, 16], b: [11, 16], t: 0.3, m: 'cemento' }, { a: [11, 16], b: [27, 16], t: 0.3, m: 'cemento', fin: 'lamiera', tinta: 0x9a9f98 }, { a: [27, 16], b: [38, 16], t: 0.3, m: 'cemento' },
    { a: [0, 9.4], b: [38, 9.4], t: 0.3, m: 'cemento', buchi: [{ da: 4, a: 4.95, tipo: 'porta', id: 'tecnico', apre: 1 }, { da: 13.2, a: 16.6, tipo: 'vano', alto: 2.6 }, { da: 21.4, a: 24.8, tipo: 'vano', alto: 2.6 }, { da: 29.4, a: 32, tipo: 'finestra', base: 1.05, alto: 2.1 }, { da: 33.4, a: 34.35, tipo: 'porta', id: 'biglietteria', apre: 1 }] },
    { a: [11, 9.4], b: [11, 16], t: 0.2, m: 'mattone', buchi: [{ da: 13.6, a: 14.55, tipo: 'porta', id: 'servizio1', apre: -1 }] }, { a: [27, 9.4], b: [27, 16], t: 0.2, m: 'mattone', buchi: [{ da: 13.6, a: 14.55, tipo: 'porta', id: 'servizio2', apre: 1 }] },
    colonna(6.5), colonna(12.8), colonna(19), colonna(25.2), colonna(31.5),
  ],
  mobili: [
    ...[7.5, 18.9, 30.35].flatMap((x) => [{ m: 'sedili', p: [x, 0.4] as [number, number] }, { m: 'sedili', p: [x, 2.52] as [number, number], g: 180 }]), ...[12.2, 14.4, 23.6, 26].map((x) => ({ m: 'sedili2', p: [x, 0.4] as [number, number] })), ...[4.7, 10.3, 15.9, 22, 27.7, 33.3].map((x) => ({ m: 'palo', p: [x, 1.45] as [number, number] })),
    { m: 'panca', p: [8, 8.95], g: 180 }, { m: 'panca', p: [10.2, 8.95], g: 180 }, { m: 'panca', p: [28, 8.95], g: 180 }, { m: 'distributore', p: [19, 8.75], g: 90 }, { m: 'distributore', p: [17.9, 8.75], g: 90 }, { m: 'cestino', p: [20.2, 8.8] }, { m: 'cestino', p: [6.5, 5.45] }, { m: 'cestino', p: [31.5, 5.45] }, { m: 'panca', p: [12.8, 6.65] }, { m: 'panca', p: [25.2, 6.65] }, { m: 'barriera', p: [9.6, 5], g: 90 }, { m: 'barriera', p: [28.3, 5], g: 90 }, { m: 'cassa', p: [16, 5.2] }, { m: 'cassa2', p: [22, 5.4] }, { m: 'barriera', p: [1.6, 5.8] }, { m: 'cassa', p: [36.5, 5.7], g: 90 },
    ...fila('tornello', 13, 12.2, 3, 1.75, 90), ...fila('tornello', 21.5, 12.2, 3, 1.75, 90), { m: 'distributore', p: [18.4, 12.2], g: -90 }, { m: 'distributore', p: [19.5, 12.2], g: -90 }, { m: 'cestino', p: [11.6, 10] }, { m: 'cestino', p: [26.4, 10] }, ...pila('cassa', 19, 15.2, 2, 1.03), { m: 'cassa2', p: [16.9, 15.2] }, { m: 'panca', p: [22.6, 15.55], g: 180 },
    { m: 'scaffale', p: [3, 15] }, { m: 'scaffale', p: [6.6, 12.5] }, { m: 'quadroel', p: [0.31, 12.4], g: 90, y: 1, libero: true }, { m: 'fusto', p: [0.6, 10] }, { m: 'fusto2', p: [1.25, 10.05] }, { m: 'cassa', p: [9.8, 10.4], g: 90 }, { m: 'cassa2', p: [8.6, 15.2] }, ...pila('bancale', 1.1, 13.6, 4, 0.146),
    { m: 'scrivania', p: [30.6, 10.3], g: -90, mat: 'legno' }, { m: 'sedia', p: [30.4, 11.7], g: 10, mat: 'metallo' }, { m: 'sedia', p: [32.3, 11.5], g: 60, mat: 'metallo' }, { m: 'libreria', p: [37.6, 11], g: -90, mat: 'legno' }, { m: 'libreria', p: [37.6, 12.2], g: -90, mat: 'legno' }, { m: 'armadio', p: [30, 15.5], g: 180, mat: 'legno' }, { m: 'divano', p: [34, 15.3], g: 180, mat: 'stoffa' }, { m: 'cassa', p: [32.6, 13.4] },
  ],
  lampade: [
    { id: 'treno', nome: 'treno', p: [4.7, 3.1, 1.45], copie: [[10.3, 3.1, 1.45], [15.9, 3.1, 1.45], [22, 3.1, 1.45], [27.7, 3.1, 1.45], [33.3, 3.1, 1.45]], colore: 0xe8f4ff, forza: 8, tipo: 'neon' },
    { id: 'ovest', nome: 'banchina ovest', p: [3.4, 3.1, 5], copie: [[9.6, 3.1, 7], [16, 3.1, 7]], colore: 0xd8ecdc, forza: 13, tipo: 'neon' }, { id: 'est', nome: 'banchina est', p: [22, 3.1, 7], copie: [[28.3, 3.1, 7], [34.6, 3.1, 5]], colore: 0xffdfae, forza: 13, tipo: 'neon' },
    { id: 'atrio', nome: 'atrio', p: [15, 3.1, 13.8], copie: [[23, 3.1, 13.8]], colore: 0xfff0d2, forza: 14, tipo: 'neon' }, { id: 'tecnico', nome: 'locale tecnico', p: [5, 2.4, 13.8], colore: 0xff9a4c, forza: 11, tipo: 'sospesa' }, { id: 'biglietteria', nome: 'biglietteria', p: [32.4, 3.18, 12.6], colore: 0xffcf9e, forza: 14, tipo: 'plafoniera' },
  ],
  esterne: [], ingressi: [], bombe: [], tubi: [], quadro: [0.36, 1.45, 12.4], partita: { squadre: 4, ffa: 7, nota: 'Si passa dal treno, dalla banchina o dall’atrio. Tre strade, tutte vicine.', campi: [[0, 2.9, 11, 16], [27, 2.9, 38, 16]] },
  posti: [
    { p: [3, 1.45], g: 90, st: 'treno' }, { p: [8.6, 1.45], g: 90, st: 'treno' }, { p: [12.5, 1.6], g: 90, st: 'treno', copre: true }, { p: [17, 1.45], g: 90, st: 'treno' }, { p: [21, 1.45], g: -90, st: 'treno' }, { p: [25.4, 1.6], g: -90, st: 'treno', copre: true }, { p: [29.4, 1.45], g: -90, st: 'treno' }, { p: [35, 1.45], g: -90, st: 'treno' },
    { p: [1.6, 4], g: 90, st: 'banchina', copre: true }, { p: [2.2, 7.8], g: 90, st: 'banchina' }, { p: [5.6, 6.2], g: 90, st: 'banchina', copre: true }, { p: [8.7, 5], g: 90, st: 'banchina', copre: true }, { p: [11.8, 6.1], g: 90, st: 'banchina', copre: true }, { p: [15, 7.8], g: 90, st: 'banchina' }, { p: [18, 6.1], g: 90, st: 'banchina', copre: true }, { p: [20, 6.1], g: -90, st: 'banchina', copre: true }, { p: [23, 7.8], g: -90, st: 'banchina' }, { p: [26.3, 6.1], g: -90, st: 'banchina', copre: true }, { p: [29.2, 5], g: -90, st: 'banchina', copre: true }, { p: [32.5, 6.2], g: -90, st: 'banchina', copre: true }, { p: [36, 7.8], g: -90, st: 'banchina' }, { p: [36.5, 4.1], g: -90, st: 'banchina', copre: true },
    { p: [2.4, 11.6], g: 90, st: 'tecnico' }, { p: [4.8, 13.7], g: 90, st: 'tecnico', copre: true }, { p: [8.6, 11.3], g: 90, st: 'tecnico' }, { p: [9.8, 14.1], g: 90, st: 'tecnico' }, { p: [12.6, 14.4], g: 90, st: 'atrio' }, { p: [15.8, 14.4], g: 0, st: 'atrio', copre: true }, { p: [19, 10.6], g: 0, st: 'atrio' }, { p: [21.2, 14.3], g: 0, st: 'atrio', copre: true }, { p: [25.6, 14.4], g: -90, st: 'atrio' }, { p: [28.6, 14.1], g: -90, st: 'biglietteria' }, { p: [28.4, 10.8], g: -90, st: 'biglietteria' }, { p: [33.8, 12.6], g: -90, st: 'biglietteria', copre: true }, { p: [36, 14], g: -90, st: 'biglietteria' }, { p: [35.8, 10.6], g: -90, st: 'biglietteria' },
  ],
};
