import { describe, expect, it } from 'vitest';
import { mondoPer, pulisci } from '../src/rete';
import { pulito } from '../src/filo';
import type { Salvo } from '../src/gioco';
describe('gioco in due', () => {
  const s = { giorno: 3, fatti: ['falo'], aperte: ['borsa-1'], posati: [], basi: [], conti: {}, mondo: 'abc' } as unknown as Salvo;
  it('ripulisce nomi e codici', () => { expect(pulisci('<b>Giulia</b>', 'Amico')).toBe('bGiulia/b'); expect(pulisci('   ', 'Amico')).toBe('Amico'); expect(pulisci('x'.repeat(50), '')).toHaveLength(12); expect(pulito(' ab-cd1ef ')).toBe('ABCDE'); });
  it('chi arriva la prima volta nasce vicino a chi ospita, con il necessario', () => { const m = mondoPer({ t: 'mondo', s, dove: [10, 5, 20] }, null); expect(Math.hypot(m.io.x - 10, m.io.z - 20)).toBeLessThan(3); expect(m.att).toContain('ascia'); expect(m.fatti).toContain('falo'); expect(m.mondo).toBe('abc'); });
  it('chi rientra ritrova le sue cose, non quelle di chi ospita', () => { const m = mondoPer({ t: 'mondo', s: { ...s, borsa: { ramo: 1 } }, dove: [0, 0, 0] }, { io: { x: 7, y: 1, z: 8, g: 0, vita: 40, fame: 1, sete: 1, calore: 1 }, borsa: { ramo: 33 }, att: ['mazza'], doti: [], sorsi: 0, tronchi: 2, sacca: null, lez: ['@zaino-inizio', 'non-esiste'] } as never); expect(m.borsa.ramo).toBe(33); expect(m.tronchi).toBe(2); expect(m.io.vita).toBe(40); expect(m.aperte).toEqual(['borsa-1', 'zaino-inizio']); expect(m.fatti).toEqual(['falo']); });
});
