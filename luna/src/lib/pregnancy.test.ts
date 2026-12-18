import { describe, expect, it } from 'vitest';
import { cycleStats, infoForDate } from './cycle';
import { addDays } from './dates';
import { dueFromLmp, lmpFromUltrasound, newPregnancy, pregnancyStatus, summarizeContractions, weekInfo } from './pregnancy';
import { DEFAULT_SETTINGS, type DayLog } from './types';

const period = (start: string, n = 4): DayLog[] =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(start, i), flow: 'medium', symptoms: [], moods: [] }));

describe('gravidanza', () => {
  it('calcola settimane, trimestre e data del parto dall’ultimo ciclo', () => {
    const p = newPregnancy('2026-01-01');
    expect(p.dueDate).toBe('2026-10-08');
    const st = pregnancyStatus(p, '2026-03-28'); // 86 giorni
    expect(st.weeks).toBe(12);
    expect(st.days).toBe(2);
    expect(st.currentWeek).toBe(13);
    expect(st.trimester).toBe(1);
    expect(pregnancyStatus(p, '2026-06-01').trimester).toBe(2);
    expect(pregnancyStatus(p, '2026-08-01').trimester).toBe(3);
    expect(pregnancyStatus(p, '2026-10-08').daysToDue).toBe(0);
  });

  it('corregge con l’ecografia', () => {
    const lmp = lmpFromUltrasound('2026-03-20', 12, 3);
    expect(lmp).toBe('2025-12-23');
    expect(dueFromLmp(lmp)).toBe('2026-09-29');
  });

  it('ha contenuti per ogni settimana', () => {
    for (let w = 1; w <= 42; w++) expect(weekInfo(w).size.length).toBeGreaterThan(0);
  });

  it('riconosce la regola 5-1-1', () => {
    const now = Date.now();
    const list = Array.from({ length: 13 }, (_, i) => ({ start: now - (60 - i * 5) * 60_000, end: now - (60 - i * 5) * 60_000 + 60_000 }));
    expect(summarizeContractions(list, now + 61_000).rule511).toBe(true);
    const sparse = list.filter((_, i) => i % 3 === 0);
    expect(summarizeContractions(sparse, now + 61_000).rule511).toBe(false);
  });

  it('dopo la gravidanza non conta il "ciclo" lungo e aspetta il primo ciclo', () => {
    const logs = [...period('2025-01-01'), ...period('2025-01-29'), ...period('2025-02-26')];
    const s = { ...DEFAULT_SETTINGS, onboarded: true, pregnancyHistory: [{ lmp: '2025-02-26', end: '2025-11-30', outcome: 'birth' as const }], cycleResumeFrom: '2025-11-30' };
    let st = cycleStats(logs, s);
    expect(st.awaitingFirst).toBe(true);
    expect(infoForDate('2026-01-10', st, '2026-01-10')).toBeNull();
    const after = [...logs, ...period('2026-03-01'), ...period('2026-03-29')];
    st = cycleStats(after, s);
    expect(st.awaitingFirst).toBe(false);
    expect(st.lengths).toEqual([28, 28, 28]);
    expect(infoForDate('2026-04-05', st, '2026-04-05')?.day).toBe(8);
  });
});
