import { expect, it } from 'vitest';
import { MOUNTS } from '../game/cavalcature';
import { overworld } from '../game/overworld';
import { riparo } from './riparo';

it('la stalla ha un posto per ogni bestia in mostra', () => {
  // Ares non sta nella stalla: una bestia in più dei posti fermava il disegno di tutto il gioco
  expect(MOUNTS.filter((m) => m.id !== 'ares').length).toBeLessThanOrEqual(overworld().stalla.poste.length);
});
it('un errore in una decorazione non esce dal suo pezzo', () => {
  expect(riparo('prova', () => { throw new Error('x'); })).toBe(false);
  expect(riparo('prova', () => {})).toBe(true);
});
