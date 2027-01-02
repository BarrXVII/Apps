import { expect, it } from 'vitest';
import { Base } from '../src/base';
import { Cantiere } from '../src/cantiere';
import { quota } from '../src/terreno';
const vuoto = () => new Cantiere({ sc: { add() {}, remove() {} }, sfoltisci() {}, alberi: new Map() } as never, {} as never);
it('sotto la casa non ricresce niente, neanche lontano dal primo pezzo', () => {
  const c = vuoto(), b = new Base(0, 50, 0, 0.4); for (let i = 0; i < 14; i++) b.pezzi.set(`p${i}`, { t: 'fondamenta', i, j: 0, l: 0, d: 0, g: 0, grado: 0, vita: 1, s: 1 } as never); c.basi.push(b);
  for (const i of [0, 7, 13]) { const [x, z] = b.fuori(i * 3 + 1.5, 1.5); expect(c.libero(x, z), `pezzo ${i}`).toBe(false); }
  const [x, z] = b.fuori(21, 8); expect(c.libero(x, z)).toBe(true);
});
it('né addosso a un mobile', () => { const c = vuoto(); c.metti('falo', 5, 50, 5, 0); expect(c.libero(5.8, 5)).toBe(false); expect(c.libero(9, 5)).toBe(true); });
it('le fondamenta non si posano dove c’è già qualcosa', () => {
  const c = vuoto(); let b: Base | null = null; for (let x = -150; x < 150 && !b; x += 3) for (let z = -150; z < 150 && !b; z += 3) { const h = quota(x + 1.5, z + 1.5), q = new Base(x, h + 0.3, z, 0); if (h > 3 && !c.terra(q, 0, 0)) b = q; }
  expect(b).not.toBeNull(); let punti = 0; c.gia = (p) => { punti = p.length; return 'c’è un masso'; }; expect(c.terra(b!, 0, 0)).toBe('c’è un masso'); expect(punti).toBe(9);
});
