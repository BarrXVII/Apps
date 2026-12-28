import { expect, it } from 'vitest';
import { BESTIARIO, DOTI, difesa } from '../src/dati';
import { GROTTE } from '../src/sotto';
it('la corona protegge un poco e viene riconosciuta nei salvataggi', () => { expect(DOTI).toContain('corona'); expect(difesa(['corona'])).toBeCloseTo(0.9); expect(difesa(['corazzaferro', 'elmo', 'corona'])).toBeLessThan(difesa(['corazzaferro', 'elmo'])); });
it('il Re è nel quaderno e lascia qualcosa', () => { expect(BESTIARIO.re.gruppo).toBe('Nemici'); expect(Object.keys(BESTIARIO.re.dopo ?? {}).length).toBeGreaterThan(1); expect(GROTTE.length).toBe(3); });
