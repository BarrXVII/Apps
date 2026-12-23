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

/** L'ingresso di un boss. `volto` = altezza del viso rispetto a un eroe. */
export function ingresso(b: { title: string; epithet: string; line: string; color: string }): Scena {
  return {
    id: 'ingresso', una: true, bande: true, fine: 'rivale',
    inq: [
      { id: 'rumore', vista: 'prima', dur: 2.3, rivale: 'ombra', posa: 'arma', sguardo: { yaw: [2.5, 0], pitch: [0, 0.06] }, curva: 'morbida', fov: [68, 60], colpi: [[0, 'silenzio'], [0.15, 'squittio'], [1.5, 'passo-pesante']], voce: 'Qualcosa gratta nel buio.' },
      { id: 'entra', vista: 'cinema', dur: 3.1, rivale: 'entra', posa: 'guardia', curva: 'esce', fov: [58, 50], cam: [R(0.75, 0.16, 1.75), R(0.95, 0.3, 2.35)], mira: [R(0, 0.6, 0), R(0, 0.92, 0)], titolo: { sopra: b.epithet, testo: b.title, sotto: `«${b.line}»`, colore: b.color }, colpi: [[0, 'boss'], [0.35, 'passo-pesante'], [0.95, 'passo-pesante'], [1.5, 'polvere']] },
      { id: 'faccia-a-faccia', vista: 'terza', dur: 1.9, rivale: 'fermo', posa: 'sguaina', fov: [54, 48], cam: [E(0.95, 1.62, -2.1), E(0.72, 1.5, -1.65)], mira: [R(0, 0.75, 0), R(0, 0.8, 0)], colpi: [[0.55, 'ferro'], [1.45, 'silenzio']] },
      { id: 'ruggito', vista: 'prima', dur: 1.5, rivale: 'ruggisce', posa: 'arma', fov: [66, 74], sguardo: { yaw: [0, 0], pitch: [0.08, 0.12] }, colpi: [[0.12, 'ruggito'], [0.14, 'scossa']] },
    ],
  };
}

export const MORTE_BOSS: Scena = {
  id: 'morte-boss', bande: true, fine: 'dovera',
  inq: [
    { id: 'ultimo-colpo', vista: 'prima', dur: 1.1, rivale: 'colpito', posa: 'colpo', tempo: 0.3, fov: [62, 68], sguardo: { yaw: [0, 0], pitch: [0.06, 0.08], }, colpi: [[0, 'silenzio'], [0.32, 'impatto']] },
    { id: 'crolla', vista: 'cinema', dur: 2.6, rivale: 'crolla', posa: 'guardia', curva: 'morbida', fov: [52, 46], giro: { di: 'rivale', da: 62, a: 128, r: [2.5, 2.1], y: [0.55, 0.95] }, mira: [R(0, 0.65, 0), R(0, 0.22, 0)], colpi: [[0.5, 'scricchiolio'], [1.3, 'schianto'], [1.35, 'polvere']] },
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
export const TUTTE = () => [RISVEGLIO, ingresso({ title: 'X', epithet: 'Y', line: 'Z', color: '#fff' }), MORTE_BOSS, SUPREMA, luogo('prova', 3)];
