import type { Creato } from '../game/fighters';
/** tavolozze per il lottatore creato: pelle, capelli, tessuti, accento, metallo, bagliore */
export const PARTI: [string, string[]][] = [
  ['Pelle', ['#f2cdb8', '#e4b79a', '#d99a6c', '#b97b52', '#8a5638', '#5f3a26', '#7f8a94', '#6fae7a', '#8d6fc0', '#c65a5a']],
  ['Capelli', ['#20202a', '#3a1512', '#7a4a22', '#c2571f', '#e8c34a', '#ece5d8', '#c8203c', '#ff4fa0', '#28d9e8', '#9dff4a']],
  ['Vestito', ['#2a2140', '#262a33', '#4d86c9', '#16324f', '#7d2230', '#d8352a', '#2f6b45', '#5d4030', '#e8e2d6', '#c98a2b']],
  ['Dettagli', ['#191329', '#171a21', '#2b5593', '#0e2035', '#54151f', '#8a1c18', '#1c4530', '#3f2b21', '#b9b0a2', '#8a5a14']],
  ['Accento', ['#d8352a', '#ff9d1c', '#ffd52e', '#57d92e', '#35d0b0', '#35c4ff', '#9a4dff', '#ff4fa0', '#ffffff', '#e8c34a']],
  ['Metallo', ['#e9d9c0', '#8f99a8', '#5b4636', '#5d5470', '#b48b3c', '#d7e4ef', '#4b5064', '#a8b0c8', '#7d8088', '#c9d2dc']],
  ['Bagliore', ['#ff7a1f', '#ff3355', '#ffe04a', '#9dff4a', '#35d0b0', '#35c4ff', '#b36bff', '#ff6fc0', '#ffffff', '#ffb35a']],
];
export const POSE_NOMI: Record<Creato['g'], string> = { striker: 'Karate', ronin: 'Spada bassa', ombra: 'Agguato', selva: 'Belva', gigante: 'Gorilla', campione: 'Campione', dama: 'Regina', onda: 'Danza', cyber: 'Sciolta', monaco: 'Maestro', re: 'Re', belva: 'Caccia', fili: 'Fili', pugile: 'Spalla', rock: 'Palco', orologio: 'Lancette' };
export const LANCI: [Creato['l'], string][] = [['avanti', 'In avanti'], ['dietro', 'All’indietro'], ['giu', 'A terra'], ['alto', 'In aria']];
export const nuovo = (): Creato => ({ n: 'Sfidante', c: 'kael', tinte: PARTI.map(([, t], i) => t[[2, 0, 1, 1, 5, 1, 5][i]]), g: 'cyber', p: 'kael', k: 'volt', s1: 'sfera', s2: 'pestata', sup: 'kael', l: 'avanti' });
/** faccine da mandare durante la lotta: 12 x 12 */
const F = (occhi: string[], bocca: string[]) => ['..xxxxxxxx..', '.xaaaaaaaax.', 'xaaaaaaaaaax', ...occhi, ...bocca, 'xaaaaaaaaaax', '.xaaaaaaaax.', '..xxxxxxxx..'];
export const FACCINE: [string, string, string[]][] = [
  ['Ah ah!', '#ffd23d', F(['xanaaaaaanax', 'xnanaaaananx', 'xaaaaaaaaaax'], ['xannnnnnnnax', 'xanrrrrrrnax', 'xaannnnnnaax'])],
  ['Grrr', '#ff5a4a', F(['xannaaaannax', 'xaannaannaax', 'xaanaaaanaax'], ['xaaaaaaaaaax', 'xaannnnnnaax', 'xanaaaaaanax'])],
  ['Ops…', '#7fc8ff', F(['xaaaaaaaaaax', 'xaannaannaax', 'xabnnaannaax'], ['xabaaaaaaaax', 'xaaannnnaaax', 'xaanaaaanaax'])],
  ['Bella!', '#57e08a', F(['xaaaaaaaaaax', 'xaannaannaax', 'xaannaannaax'], ['xaaaaaaaaaax', 'xanaaaaaanax', 'xaannnnnnaax'])],
  ['Paura?', '#c08aff', F(['xannnnnnnnax', 'xannnaannnax', 'xannaaaannax'], ['xaaaaaaaaaax', 'xaaaaaannaax', 'xaaannnnaaax'])],
  ['Ancora!', '#ff9a3d', F(['xaanaaaanaax', 'xannnaannnax', 'xaanaaaanaax'], ['xaaaaaaaaaax', 'xannnnnnnnax', 'xaawwwwwwaax'])],
];
export function faccina(i: number, k = 3): HTMLCanvasElement {
  const c = document.createElement('canvas'), [, col, m] = FACCINE[i]; c.width = c.height = 12 * k; const x = c.getContext('2d')!, T: Record<string, string> = { x: '#0b0716', a: col, n: '#1a0c1c', r: '#e0304a', b: '#e8fbff', w: '#ffffff' };
  m.forEach((r, y) => [...r].forEach((q, n) => { if (T[q]) { x.fillStyle = T[q]; x.fillRect(n * k, y * k, k, k); } })); return c;
}
