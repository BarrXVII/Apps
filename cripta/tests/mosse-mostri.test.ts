import { describe, expect, it } from 'vitest';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { BASE } from '../src/render/repertorio';
import { A_TERRA, COMPOSIZIONI, EFFETTI, EFFETTI_BOSS, RICHIESTI } from '../src/render/effettiMostri';

const nemici = Object.values(ENEMY_BY_ID);

describe('le mosse dei mostri', () => {
  it('ogni forma ha le sue mosse, e un effetto per ognuna', () => {
    for (const e of nemici) {
      const mosse = BASE[e.id] ?? BASE[e.shape];
      expect(mosse, e.shape).toBeTruthy();
      const fx = e.boss ? EFFETTI_BOSS[e.id] : EFFETTI[e.shape];
      expect(fx, e.shape).toBeTruthy();
      expect(fx.colpi.length, e.shape).toBe(mosse.length);
    }
  });
  it('la carica va nel verso opposto o cambia davvero posa rispetto al colpo', () => {
    for (const [forma, mosse] of Object.entries(BASE))
      for (const m of mosse) {
        const k = [...new Set([...Object.keys(m.c), ...Object.keys(m.s)])] as (keyof typeof m.c)[];
        expect(k.reduce((s, n) => s + Math.abs((m.c[n] ?? 0) - (m.s[n] ?? 0)), 0), forma).toBeGreaterThan(0.8);
      }
  });
  it('i boss non si assomigliano: nessuna coppia ha gli stessi speciali', () => {
    const firme = Object.values(EFFETTI_BOSS).map((e) => JSON.stringify([e[0], e[1]]));
    expect(new Set(firme).size).toBe(firme.length);
    expect(Object.keys(COMPOSIZIONI).sort()).toEqual(Object.keys(EFFETTI_BOSS).sort());
    for (const id of A_TERRA) expect(RICHIESTI).toContain(id);
  });
});
