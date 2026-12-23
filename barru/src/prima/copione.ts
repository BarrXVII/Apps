// Il copione: le scene del gioco scritte come dati (regia.ts dice come si leggono).
import type { Inquadratura, P3, Punto, Scena } from './regia';

const E = (x: number, y: number, z: number): Punto => ({ di: 'eroe', p: [x, y, z] as P3 });
const R = (x: number, y: number, z: number): Punto => ({ di: 'rivale', p: [x, y, z] as P3 });
const M = (x: number, y: number, z: number): Punto => ({ di: 'meta', p: [x, y, z] as P3 });

/** L'inizio: tre giorni dopo la Notte della Nebbia, Barrù apre gli occhi fuori da Pietranera. */
export const RISVEGLIO: Scena = {
  id: 'risveglio', una: true, bande: true, fine: 'meta',
  inq: [
    { id: 'buio', vista: 'prima', dur: 5, posa: 'a-terra', voce: 'Freddo. Erba bagnata sotto la schiena.', fov: [62, 68], colpi: [[0, 'silenzio'], [0.4, 'cuore'], [1.6, 'cuore'], [2.6, 'corvo'], [3.4, 'cuore']], sguardo: { yaw: [0.12, -0.05], pitch: [1.0, 0.72], giu: [1.12, 1.02], rollio: [0.24, 0.12] } },
    { id: 'mani', vista: 'prima', dur: 4, posa: 'guarda-mani', voce: 'Queste mani… cosa hanno fatto?', sguardo: { yaw: [-0.05, 0], pitch: [0.5, -0.5], giu: [1.02, 0.72], rollio: [0.12, 0] }, colpi: [[0.5, 'respiro'], [2.4, 'cuore']] },
    { id: 'si-alza', vista: 'terza', dur: 4.2, posa: 'si-alza', fov: [44, 48], cam: [E(1.9, 0.5, 1.5), E(2.1, 1.05, 1.9)], mira: [E(0, 0.45, 0), E(0, 1.0, 0)], colpi: [[0, 'tamburo'], [1.7, 'passo'], [3.1, 'ferro']] },
    { id: 'scopre', vista: 'cinema', dur: 6.4, posa: 'guarda-lontano', curva: 'morbida', fov: [52, 58], cam: [E(0.9, 1.7, -2.4), E(1.6, 6.4, -9)], mira: [E(0, 1.5, 6), M(0, 3, 0)], titolo: { sopra: 'Barrù', testo: 'Pietranera', sotto: 'Tre giorni dopo la Notte della Nebbia' }, colpi: [[0.2, 'arrivo'], [0.9, 'campana'], [3.2, 'campana']] },
    { id: 'rientra', vista: 'prima', dur: 1.4, modo: 'continuo', posa: 'arma', colpi: [[0.2, 'respiro']], sguardo: { yaw: [0, 0], pitch: [0.02, 0] } },
  ],
};

/** L'ingresso di un boss: i pezzi sono gli stessi, l'ordine e la voce cambiano da uno all'altro. */
export function ingresso(b: { title: string; epithet: string; line: string; color: string; id?: string }): Scena {
  const titolo = { sopra: b.epithet, testo: b.title, sotto: `«${b.line}»`, colore: b.color };
  const rumore = (voce: string, verso: [number, number], colpo: 'squittio' | 'passo-pesante'): Inquadratura => ({ id: 'rumore', vista: 'prima', dur: 2.3, rivale: 'ombra', posa: 'arma', sguardo: { yaw: [verso[0], 0], pitch: [verso[1], 0.06] }, curva: 'morbida', fov: [68, 60], colpi: [[0, 'silenzio'], [0.15, colpo], [1.5, 'passo-pesante']], voce });
  const basso: Inquadratura = { id: 'entra', vista: 'cinema', dur: 3.1, rivale: 'entra', posa: 'guardia', curva: 'esce', fov: [56, 48], cam: [R(0.9, 0.14, -4), R(0.7, 0.26, -2.9)], mira: [R(-0.5, 1.0, 0), R(-0.5, 1.22, 0)], titolo, colpi: [[0, 'boss'], [0.35, 'passo-pesante'], [0.95, 'passo-pesante'], [1.5, 'polvere']] };
  const giro: Inquadratura = { id: 'entra', vista: 'cinema', dur: 3.3, rivale: 'fermo', posa: 'guardia', curva: 'morbida', fov: [50, 44], giro: { di: 'rivale', da: 138, a: 176, r: [3.5, 2.9], y: [0.3, 0.8] }, mira: [R(-0.5, 0.95, 0), R(-0.5, 1.15, 0)], titolo, colpi: [[0, 'boss'], [0.8, 'passo-pesante'], [1.6, 'polvere']] };
  const faccia: Inquadratura = { id: 'faccia-a-faccia', vista: 'terza', dur: 1.9, rivale: 'fermo', posa: 'sguaina', fov: [54, 48], cam: [E(0.95, 1.62, -2.1), E(0.72, 1.5, -1.65)], mira: [R(0, 0.75, 0), R(0, 0.8, 0)], colpi: [[0.55, 'ferro'], [1.45, 'silenzio']] };
  const lontano: Inquadratura = { id: 'campo-lungo', vista: 'terza', dur: 2.4, rivale: 'fermo', posa: 'guardia', curva: 'morbida', fov: [58, 50], cam: [E(2.6, 3.1, -5.2), E(1.5, 2.1, -3.4)], mira: [R(0, 0.5, 0), R(0, 0.7, 0)], colpi: [[0, 'silenzio'], [1.2, 'passo-pesante']] };
  const ruggito: Inquadratura = { id: 'ruggito', vista: 'prima', dur: 1.5, rivale: 'ruggisce', posa: 'arma', fov: [66, 74], sguardo: { yaw: [0, 0], pitch: [0.08, 0.12] }, colpi: [[0.12, 'ruggito'], [0.14, 'scossa']] };
  const ordini: Record<string, Inquadratura[]> = {
    // il maestro aspetta in piedi: prima lo si vede da lontano, poi gli si gira attorno
    'boss-cavaliere': [lontano, giro, faccia, ruggito],
    // la terra trema sotto i piedi, poi ci si volta
    'boss-golem': [rumore('La terra respira.', [0, -0.75], 'passo-pesante'), basso, ruggito],
    // la Regina è sopra la testa
    'boss-ragno': [rumore('Un filo ti sfiora la guancia.', [0.5, 0.8], 'squittio'), giro, faccia, ruggito],
    'boss-troll': [faccia, basso, ruggito],
  };
  return { id: 'ingresso', una: true, bande: true, fine: 'rivale', inq: ordini[b.id ?? ''] ?? [rumore('Qualcosa gratta nel buio.', [2.5, 0], 'squittio'), basso, faccia, ruggito] };
}

export const MORTE_BOSS: Scena = {
  id: 'morte-boss', bande: true, fine: 'dovera',
  inq: [
    { id: 'ultimo-colpo', vista: 'prima', dur: 1.1, rivale: 'colpito', posa: 'colpo', tempo: 0.3, fov: [62, 68], sguardo: { yaw: [0, 0], pitch: [0.06, 0.08], }, colpi: [[0, 'silenzio'], [0.32, 'impatto']] },
    { id: 'crolla', vista: 'cinema', dur: 2.6, rivale: 'crolla', posa: 'guardia', curva: 'morbida', fov: [52, 46], giro: { di: 'rivale', da: 118, a: 176, r: [2.9, 2.5], y: [0.55, 0.95] }, mira: [R(0, 0.65, 0), R(0, 0.22, 0)], colpi: [[0.5, 'scricchiolio'], [1.3, 'schianto'], [1.35, 'polvere']] },
    { id: 'respiro', vista: 'terza', dur: 2, rivale: 'a-terra', posa: 'riprende-fiato', fov: [46, 44], cam: [E(1.25, 1.35, 1.75), E(1.1, 1.3, 1.5)], mira: [E(0, 1.05, 0), E(0, 1.12, 0)], colpi: [[0.3, 'respiro'], [1.2, 'campana']] },
  ],
};

export const SUPREMA: Scena = {
  id: 'suprema', una: true, bande: true, fine: 'dovera',
  inq: [
    { id: 'segno-brucia', vista: 'prima', dur: 0.75, posa: 'carica', fov: [68, 60], sguardo: { yaw: [0, 0], pitch: [0, 0.03] }, colpi: [[0, 'silenzio'], [0.05, 'incanto']] },
    { id: 'scatena', vista: 'cinema', dur: 1.45, posa: 'suprema', curva: 'morbida', fov: [58, 50], giro: { di: 'eroe', da: 40, a: 150, r: [2.5, 2.9], y: [0.5, 1.5] }, mira: [E(0, 0.95, 0), E(0, 1.35, 0)], colpi: [[0.05, 'tamburo'], [0.15, 'braci'], [0.6, 'braci'], [1.0, 'braci']] },
    { id: 'impatto', vista: 'prima', dur: 0.7, posa: 'arma', vivo: true, fov: [60, 74], curva: 'esce', sguardo: { yaw: [0, 0], pitch: [-0.02, 0] }, colpi: [[0.02, 'scatena']] },
  ],
};

/** L'ultima pagina: Berta ha detto il suo nome, e Barrù sa chi è il Gigante. `meta` è Berta. */
export const FINALE: Scena = {
  id: 'finale', una: true, bande: true, fine: 'meta',
  inq: [
    { id: 'mani', vista: 'prima', dur: 4.4, posa: 'guarda-mani', voce: 'Queste mani li hanno portati fuori dalla nebbia.', fov: [64, 58], sguardo: { yaw: [0, 0.04], pitch: [0.1, -0.5], giu: [0, 0.1], rollio: [0, 0] }, colpi: [[0, 'silenzio'], [0.5, 'cuore'], [1.8, 'cuore'], [3.1, 'cuore']] },
    { id: 'respiro', vista: 'terza', dur: 3.8, posa: 'riprende-fiato', voce: 'Il Gigante sono io.', fov: [46, 40], cam: [E(2.5, 1.25, 0.35), E(2.05, 1.32, 0.45)], mira: [E(0, 1.02, 0.1), E(0, 1.14, 0.1)], colpi: [[0.4, 'respiro'], [2.2, 'passo-pesante']] },
    { id: 'paese', vista: 'cinema', dur: 7.6, posa: 'guarda-lontano', curva: 'morbida', fov: [48, 60], cam: [E(1.1, 1.8, -2.6), E(2.6, 11, -15)], mira: [E(0, 1.3, 3), E(0, 1.5, 7)], titolo: { sopra: 'Sei ancora tu', testo: 'Barrù', sotto: 'Finché qualcuno sa il tuo nome', colore: '#ffe2a0' }, colpi: [[0.1, 'arrivo'], [0.8, 'campana'], [2.6, 'campana'], [4.4, 'campana']] },
    { id: 'rientra', vista: 'prima', dur: 3.2, posa: 'arma', voce: 'La valle è ancora lunga. Andiamo.', colpi: [[0.3, 'respiro']], sguardo: { yaw: [0, 0], pitch: [0.02, 0] } },
  ],
};

/** Scene brevi scritte sul momento: un luogo da guardare, poi si torna negli occhi. */
export function luogo(id: string, secs: number, extra: Partial<Inquadratura> = {}): Scena {
  return {
    id, bande: true, fine: 'meta',
    inq: [
      { id: 'luogo', vista: 'cinema', dur: secs, curva: 'morbida', fov: [54, 48], posa: 'guarda-lontano', cam: [M(3.2, 2.2, -6.5), M(1.4, 3, -5)], mira: [M(0, 1, 0), M(0, 1.6, 0)], ...extra },
      { id: 'rientra', vista: 'prima', dur: 0.8, modo: 'continuo', posa: 'arma', sguardo: { yaw: [0, 0], pitch: [0, 0] } },
    ],
  };
}

/** La prima volta che si entra in un borgo: dall'alto, poi Barrù che lo guarda, poi i suoi occhi. */
export function arrivo(id: string, nome: string, sotto: string): Scena {
  return {
    id: `arrivo:${id}`, una: true, bande: true, fine: 'meta',
    inq: [
      { id: 'panorama', vista: 'cinema', dur: 3.6, curva: 'morbida', fov: [58, 50], posa: 'guarda-lontano', cam: [M(9, 13, -24), M(-3, 10, -19)], mira: [M(0, 1, 0), M(0, 1.5, 0)], titolo: { sopra: id === 'villaggio' ? 'La capitale' : 'Un borgo della valle', testo: nome, sotto, colore: '#ffe2a0' }, colpi: [[0, 'silenzio'], [0.2, 'campana']] },
      { id: 'entra', vista: 'terza', dur: 1.7, curva: 'morbida', fov: [52, 48], posa: 'guarda-lontano', cam: [E(1.15, 1.75, -2.9), E(0.8, 1.6, -2.1)], mira: [M(0, 1.4, 0), M(0, 1.4, 0)] },
      { id: 'rientra', vista: 'prima', dur: 0.8, modo: 'continuo', posa: 'arma', sguardo: { yaw: [0, 0], pitch: [0, 0] } },
    ],
  };
}
/** Dentro il ricordo: Barrù al Cerchio, quando dice «Prendi me». `meta` è il centro delle pietre. */
export const PATTO: Scena = {
  id: 'patto', bande: true, fine: 'meta',
  inq: [
    { id: 'nebbia-chiusa', vista: 'prima', dur: 3.4, posa: 'arma', voce: '«Non puoi portarli via tutti», dice la Nebbia. «Hai solo due mani.»', fov: [66, 58], sguardo: { yaw: [0.5, 0], pitch: [0.2, 0.12] }, colpi: [[0, 'silenzio'], [0.4, 'cuore'], [2, 'cuore']] },
    { id: 'ginocchio', vista: 'terza', dur: 3.8, posa: 'riprende-fiato', voce: '«Allora fammele più grandi. Prendi me.»', fov: [46, 40], cam: [E(2.4, 1.2, 0.6), E(1.9, 1.25, 0.8)], mira: [E(0, 0.95, 0), E(0, 1.1, 0)], colpi: [[0.4, 'respiro'], [2.4, 'tamburo']] },
    { id: 'cresce', vista: 'cinema', dur: 3.4, posa: 'suprema', curva: 'esce', fov: [44, 66], giro: { di: 'eroe', da: 150, a: 200, r: [2.4, 6.5], y: [0.3, 0.5] }, mira: [E(0, 1.1, 0), E(0, 2.4, 0)], colpi: [[0.1, 'incanto'], [0.5, 'braci'], [1.2, 'scricchiolio'], [2, 'braci'], [2.7, 'scossa']] },
  ],
};
export const FINE_RICORDO: Scena = {
  id: 'fine-ricordo', bande: true, fine: 'dovera',
  inq: [
    { id: 'mani', vista: 'prima', dur: 4.6, posa: 'guarda-mani', voce: 'Gridavano. Pensavo fosse per la Nebbia.', fov: [64, 58], sguardo: { yaw: [0, 0.04], pitch: [0.1, -0.5], giu: [0, 0.1], rollio: [0, 0] }, colpi: [[0, 'silenzio'], [0.6, 'cuore'], [2.2, 'cuore'], [3.8, 'cuore']] },
    { id: 'rientra', vista: 'prima', dur: 2.6, posa: 'arma', voce: '«Apri gli occhi, Barrù. Sono Isotta. È passato.»', sguardo: { yaw: [0, 0], pitch: [-0.4, 0] }, colpi: [[0.3, 'respiro'], [0.8, 'campana']] },
  ],
};
/** La sera da Berta: gli occhi si chiudono, e quando si riaprono sono troppo in alto. */
export const SONNO: Scena = {
  id: 'sonno', bande: true, fine: 'meta',
  inq: [
    { id: 'letto', vista: 'prima', dur: 3.6, posa: 'arma', voce: 'Solo cinque minuti. Il cuscino sa di lavanda.', fov: [66, 60], sguardo: { yaw: [0, 0], pitch: [0.2, -0.3], giu: [0.2, 0.9], rollio: [0, 0.2] }, colpi: [[0.3, 'respiro'], [2, 'cuore']] },
    { id: 'voce-dentro', vista: 'prima', dur: 3.6, posa: 'a-terra', voce: '«Dormi, dormi. Le gambe le muovo io.»', fov: [60, 72], sguardo: { yaw: [0, 0], pitch: [0.9, 0.05], giu: [1, 0.4], rollio: [0.2, 0] }, colpi: [[0, 'silenzio'], [0.8, 'cuore'], [1.8, 'scricchiolio'], [2.9, 'passo-pesante']] },
  ],
};
/** L'alba dopo il disastro. `meta` è la piazza di Tollo. */
export const ALBA: Scena = {
  id: 'alba', bande: true, fine: 'meta',
  inq: [
    { id: 'terra', vista: 'prima', dur: 4, posa: 'a-terra', voce: 'Travi. Odore di polvere. Nessuno che gridi.', fov: [60, 68], sguardo: { yaw: [0.3, 0], pitch: [0.9, 0.3], giu: [1.1, 0.9], rollio: [0.25, 0.05] }, colpi: [[0, 'silenzio'], [0.6, 'cuore'], [2.2, 'corvo']] },
    { id: 'paese-rotto', vista: 'cinema', dur: 6, posa: 'guarda-lontano', curva: 'morbida', fov: [58, 50], cam: [M(7, 8, -17), M(-5, 12, -21)], mira: [M(0, 1, 0), M(0, 1, 0)], titolo: { sopra: 'L’alba dopo', testo: 'Tollo', sotto: 'Cinque case. Nessun morto. Tutti ti hanno visto.', colore: '#c8d4e4' }, colpi: [[0.4, 'campana'], [3, 'campana']] },
    { id: 'capisce', vista: 'terza', dur: 3.6, posa: 'riprende-fiato', voce: 'Stavolta non c’era nessuno da salvare.', fov: [44, 38], cam: [E(2.3, 1.2, 0.5), E(1.9, 1.25, 0.6)], mira: [E(0, 0.95, 0), E(0, 1.05, 0)], colpi: [[0.5, 'respiro']] },
    { id: 'rientra', vista: 'prima', dur: 1.6, posa: 'arma', sguardo: { yaw: [0, 0], pitch: [-0.3, 0] } },
  ],
};
/** La risposta alla Voce. `meta` è il Cerchio. */
export function risposta(quale: 'tieni' | 'libera'): Scena {
  const tieni = quale === 'tieni';
  return {
    id: `risposta-${quale}`, bande: true, fine: 'meta',
    inq: [
      { id: 'domanda', vista: 'prima', dur: 4, posa: 'arma', voce: tieni ? '«Resta. Ma comando io.»' : '«Vattene. E dimenticami.»', fov: [64, 54], sguardo: { yaw: [0, 0], pitch: [0.1, 0.02] }, colpi: [[0, 'silenzio'], [1, 'cuore'], [2.6, 'cuore']] },
      { id: 'cerchio', vista: 'cinema', dur: 5.4, posa: tieni ? 'suprema' : 'riprende-fiato', curva: 'morbida', fov: [46, 58], giro: { di: 'eroe', da: 30, a: 190, r: [3.2, 7], y: [1, 4.5] }, mira: [E(0, 1.1, 0), E(0, 1.4, 0)], voce: tieni ? '«Allora siamo in due», dice la Voce. «Come sempre.»' : '«Mi avevano sempre detto: prendi. Mai: vai.»', colpi: [[0.2, 'incanto'], [1.4, 'braci'], [3, tieni ? 'scossa' : 'braci']] },
      { id: 'valle', vista: 'cinema', dur: 7, posa: 'guarda-lontano', curva: 'morbida', fov: [48, 60], cam: [E(1.2, 1.9, -2.8), E(3, 12, -16)], mira: [E(0, 1.3, 3), E(0, 1.5, 7)], titolo: { sopra: tieni ? 'Il Gigante della valle' : 'La valle senza nebbia', testo: 'Barrù', sotto: tieni ? 'Grande quanto serve, quando serve' : 'Piccolo quanto basta', colore: tieni ? '#c8dcff' : '#ffe2a0' }, colpi: [[0.1, 'arrivo'], [0.8, 'campana'], [2.6, 'campana'], [4.4, 'campana']] },
      { id: 'rientra', vista: 'prima', dur: 2.6, posa: 'arma', voce: 'Ines aspetta. E qualcuno deve pur dire il suo nome.', sguardo: { yaw: [0, 0], pitch: [0.02, 0] }, colpi: [[0.3, 'respiro']] },
    ],
  };
}
export const TUTTE = () => [PATTO, FINE_RICORDO, SONNO, ALBA, risposta('tieni'), risposta('libera'), RISVEGLIO, ingresso({ title: 'X', epithet: 'Y', line: 'Z', color: '#fff' }), MORTE_BOSS, SUPREMA, FINALE, luogo('prova', 3), arrivo('valchiara', 'X', 'Y'), ...['boss-cavaliere', 'boss-golem', 'boss-ragno', 'boss-troll'].map((id) => ingresso({ id, title: 'X', epithet: 'Y', line: 'Z', color: '#fff' }))];
