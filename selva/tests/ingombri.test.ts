import { expect, it } from 'vitest';
import { Legna } from '../src/legna';
void Legna;
import * as T from 'three';
import { Cantiere, ingombro, siToccano } from '../src/cantiere';
import { ARREDI } from '../src/dati';
const s = { sc: new T.Scene(), sfoltisci() {}, spiana() {}, alberi: new Map() } as never, ef = { polvere() {}, pezzi() {} } as never;
it('un letto si urta negli angoli e non fuori', () => { const c = new Cantiere(s, ef), i = ingombro('palizzata'); expect(i.hx).toBe(1.5); c.metti('palizzata', 0, 50, 0, 0.6); const q = { x: 0, z: 0.05 }; expect(c.urta(q, 50, 1.7, 0.34)).toBeTruthy(); expect(Math.hypot(q.x, q.z)).toBeGreaterThan(0.5); const f = { x: 0, z: 0.8 }; expect(c.urta(f, 50, 1.7, 0.34)).toBeNull(); });
it('rettangoli girati: accostati sì, sovrapposti no', () => { expect(siToccano({ x: 0, z: 0, g: 0 }, 'palizzata', { x: 0, z: 0.45, g: 0 }, 'staccionata')).toBe(false); expect(siToccano({ x: 0, z: 0, g: 0 }, 'palizzata', { x: 0, z: 0.45, g: 1.57 }, 'staccionata')).toBe(true); expect(siToccano({ x: 0, z: 0, g: 0 }, 'barile', { x: ARREDI.barile.r * 2 + 0.05, z: 0, g: 0 }, 'barile')).toBe(false); });
