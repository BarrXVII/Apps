import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { cleanMeasures, detectTempShift, parseMeasure, type Point } from './measures';
import { horoscope, signFromDate } from './horoscope';

describe('misure', () => {
  it('accetta la virgola e scarta valori impossibili', () => {
    expect(parseMeasure('temp', '36,55')).toBe(36.55);
    expect(parseMeasure('temp', '45')).toBeUndefined();
    expect(parseMeasure('weight', '')).toBeUndefined();
    expect(cleanMeasures({ temp: undefined, sleep: 7 })).toEqual({ sleep: 7 });
    expect(cleanMeasures({})).toBeUndefined();
  });
  it('trova lo spostamento della temperatura basale (3 sopra 6)', () => {
    const base = '2026-03-01';
    const temps = [36.4, 36.3, 36.45, 36.35, 36.4, 36.3, 36.42, 36.75, 36.8, 36.7, 36.85];
    const pts: Point[] = temps.map((v, i) => ({ date: addDays(base, i), value: v, phase: null }));
    const s = detectTempShift(pts);
    expect(s?.firstHigh).toBe(addDays(base, 7));
    expect(s?.ovulation).toBe(addDays(base, 6));
    expect(detectTempShift(pts.slice(0, 8))).toBeNull();
  });
});

describe('oroscopo', () => {
  it('calcola il segno dalla data di nascita', () => {
    expect(signFromDate('1999-01-05')).toBe('capricorn');
    expect(signFromDate('1999-12-25')).toBe('capricorn');
    expect(signFromDate('1999-03-21')).toBe('aries');
    expect(signFromDate('1999-08-22')).toBe('leo');
    expect(signFromDate('1999-08-23')).toBe('virgo');
  });
  it('è uguale per tutto il giorno e cambia da un giorno all\'altro', () => {
    const a = horoscope('leo', 'luteal', '2026-05-01');
    expect(horoscope('leo', 'luteal', '2026-05-01')).toEqual(a);
    const days = ['2026-05-02', '2026-05-03', '2026-05-04'].map((d) => JSON.stringify(horoscope('leo', 'luteal', d).stars));
    expect(new Set([JSON.stringify(a.stars), ...days]).size).toBeGreaterThan(1);
    expect(a.text).toHaveLength(3);
  });
});
