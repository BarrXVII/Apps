import { describe, expect, it } from 'vitest';
import { COLPI, COMBO, prossimo, type Tasto } from '../src/combo';

const tira = (s: string, giu = false) => { let st = ''; let u = prossimo('', s[0] as Tasto, giu); for (let i = 0; i < s.length; i++) { u = prossimo(st, s[i] as Tasto, giu); st = u.storia; } return u; };
describe('combinazioni', () => {
  it('ogni combinazione si chiude con i suoi tasti e poi riparte da capo', () => { for (const [k, c] of Object.entries(COMBO)) { const u = tira(k); expect(u.chiude, k).toBe(c); expect(u.id).toBe(c.colpi[k.length - 1]); expect(u.storia).toBe(''); } });
  it('nessuna combinazione ne copre una più lunga', () => { for (const a of Object.keys(COMBO)) for (const b of Object.keys(COMBO)) if (a !== b) expect(b.startsWith(a), `${a} blocca ${b}`).toBe(false); });
  it('i colpi della tabella hanno un colpo per tasto', () => { for (const [k, c] of Object.entries(COMBO)) { expect(c.colpi.length).toBe(k.length); c.colpi.forEach((x, i) => expect(COLPI[x].dove === 'piede').toBe(k[i] === 'C')); } });
  it('chi pesta un tasto solo tira comunque quattro pugni diversi', () => { let s = ''; const v = new Set(); for (let i = 0; i < 4; i++) { const u = prossimo(s, 'P'); v.add(u.id); s = u.storia; } expect(v.size).toBe(4); });
  it('guardando in basso il primo calcio va alle gambe', () => { expect(prossimo('', 'C', true).id).toBe('basso'); expect(prossimo('', 'C').id).toBe('frontale'); });
  it('una sequenza qualsiasi non si inceppa mai', () => { let s = ''; for (let i = 0; i < 500; i++) { const u = prossimo(s, Math.random() < 0.5 ? 'P' : 'C'); expect(COLPI[u.id]).toBeTruthy(); s = u.storia; expect(s.length).toBeLessThan(4); } });
});
