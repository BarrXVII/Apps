import { expect, test } from 'vitest';
import { gioca } from './bot';
const giro = (br: number, n = 24, loco: any = 'berta') => { const a = Array.from({ length: n }, (_, i) => gioca(i * 77 + 5, br, loco)); return { vinti: a.filter((x) => x.vinto).length / n, passo: a.reduce((s, x) => s + x.passo, 0) / n, min: a.filter((x) => x.vinto).reduce((s, x) => s + x.tempo, 0) / 60 / Math.max(1, a.filter((x) => x.vinto).length), dove: a.map((x) => x.passo).join(',') }; };

test('chi guarda e basta perde sempre', () => { const a = giro(0); expect(a.vinti).toBe(0); expect(a.passo).toBeGreaterThan(1.5); });
test('chi gioca bene vince spesso, ma non sempre', () => { const a = giro(1); console.log(a); expect(a.vinti).toBeGreaterThan(0.35); expect(a.vinti).toBeLessThan(0.95); });
test.each(['cometa', 'colosso'])('anche con la %s si può vincere', (l) => { const a = giro(1, 12, l); console.log(l, a.vinti); expect(a.vinti).toBeGreaterThan(0.3); });
