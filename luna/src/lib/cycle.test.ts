import { describe, expect, it } from 'vitest';
import { cycleStats, infoForDate, periodRuns, periodStarts, phaseForDay, predictedStarts, removeOutliers } from './cycle';
import { findInsights } from './insights';
import { addDays } from './dates';
import type { DayLog, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

const S: Settings = { ...DEFAULT_SETTINGS, onboarded: true, cycleLength: 28, periodLength: 5 };
const flow = (date: string, f: DayLog['flow'] = 'medium'): DayLog => ({ date, flow: f, symptoms: [], moods: [] });
const period = (start: string, days = 4) => Array.from({ length: days }, (_, i) => flow(addDays(start, i)));
const sym = (date: string, ...symptoms: string[]): DayLog => ({ date, symptoms, moods: [] });

describe('periodStarts', () => {
  it('groups consecutive flow days and ignores spotting', () => {
    const logs = [...period('2026-01-01'), flow('2026-01-20', 'spotting'), ...period('2026-01-30')];
    expect(periodStarts(logs)).toEqual(['2026-01-01', '2026-01-30']);
  });
  it('merges a 1–2 day gap into the same period', () => {
    expect(periodStarts([flow('2026-01-01'), flow('2026-01-03')])).toEqual(['2026-01-01']);
    expect(periodRuns([flow('2026-01-01'), flow('2026-01-03')])[0].length).toBe(3);
  });
  it('adds the onboarding seed unless it is near a logged start', () => {
    expect(periodStarts(period('2026-02-01'), '2026-01-03')).toEqual(['2026-01-03', '2026-02-01']);
    expect(periodStarts(period('2026-02-01'), '2026-02-03')).toEqual(['2026-02-01']);
  });
});

describe('cycleStats', () => {
  it('uses the onboarding length with no history', () => {
    const st = cycleStats([], S);
    expect(st.avgLength).toBe(28);
    expect(st.confidence).toBe('bassa');
  });
  it('learns cycle and period length from logged cycles', () => {
    const logs = ['2026-01-01', '2026-02-02', '2026-03-06', '2026-04-07', '2026-05-09'].flatMap((d) => period(d, 4));
    const st = cycleStats(logs, S);
    expect(st.lengths).toEqual([32, 32, 32, 32]);
    expect(st.avgLength).toBeGreaterThanOrEqual(31);
    expect(st.periodLength).toBe(4);
    expect(st.confidence).toBe('alta');
  });
  it('drops outliers such as a skipped period', () => {
    expect(removeOutliers([28, 29, 27, 28, 58])).toEqual([28, 29, 27, 28]);
  });
  it('flags irregular cycles with low confidence', () => {
    const logs = ['2026-01-01', '2026-01-23', '2026-03-05', '2026-03-30', '2026-05-15'].flatMap((d) => period(d));
    const st = cycleStats(logs, S);
    expect(st.irregular).toBe(true);
    expect(st.confidence).toBe('bassa');
  });
  it('derives luteal phase from positive LH tests', () => {
    const logs = [...period('2026-01-01'), sym('2026-01-15', 'lh_positive'), ...period('2026-01-29')];
    const st = cycleStats(logs, S);
    expect(st.lutealFromData).toBe(true);
    expect(st.lutealLength).toBe(13);
  });
});

describe('phases and dates', () => {
  it('assigns phases across a 28-day cycle', () => {
    const p = { ovulationDay: 14, periodLength: 5 };
    expect(phaseForDay(1, p)).toBe('menstrual');
    expect(phaseForDay(8, p)).toBe('follicular');
    expect(phaseForDay(14, p)).toBe('ovulatory');
    expect(phaseForDay(22, p)).toBe('luteal');
  });
  it('reports lateness and keeps today in the late cycle', () => {
    const st = cycleStats([], { ...S, seedPeriodStart: '2026-01-01' });
    const info = infoForDate('2026-02-01', st, '2026-02-01')!;
    expect(info.day).toBe(32);
    expect(info.late).toBe(true);
    expect(info.daysToNext).toBe(-3);
    expect(info.predicted).toBe(false);
  });
  it('predicts future cycles', () => {
    const st = cycleStats([], { ...S, seedPeriodStart: '2026-01-01' });
    expect(predictedStarts(st, 2, '2026-01-10')).toEqual(['2026-01-29', '2026-02-26']);
    const f = infoForDate('2026-03-01', st, '2026-01-10')!;
    expect(f.predicted).toBe(true);
    expect(f.day).toBe(4);
  });
});

describe('insights', () => {
  it('finds a premenstrual headache pattern', () => {
    const starts = ['2026-01-01', '2026-01-29', '2026-02-26', '2026-03-26'];
    const logs = [
      ...starts.flatMap((d) => period(d)),
      ...starts.slice(1).map((d) => sym(addDays(d, -2), 'headache')),
    ];
    const ins = findInsights(logs, cycleStats(logs, S));
    expect(ins[0].item.id).toBe('headache');
    expect(ins[0].kind).toBe('premenstrual');
    expect(ins[0].cycles).toBe(3);
  });
});
