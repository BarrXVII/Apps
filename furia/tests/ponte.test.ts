import { expect, it } from 'vitest';
import { leggi, pacchetto } from '../src/net/ponte';

it('i pacchetti del ponte si rileggono interi anche se arrivano a pezzi', () => {
  const corpi = [0, 5, 127, 128, 300, 20000].map((n) => Uint8Array.from({ length: n }, (_, i) => i & 255)), tutto = corpi.flatMap((c) => [...pacchetto(0x30, [], c)]);
  for (const passo of [7, 1000, tutto.length]) {
    const letti: Uint8Array[] = []; let resto: Uint8Array = new Uint8Array();
    for (let i = 0; i < tutto.length; i += passo) resto = leggi(Uint8Array.from([...resto, ...tutto.slice(i, i + passo)]), (t, c) => { expect(t).toBe(0x30); letti.push(c.slice()); });
    expect(resto.length).toBe(0); expect(letti.map((c) => c.length)).toEqual(corpi.map((c) => c.length)); expect(letti[4]).toEqual(corpi[4]);

  }
}, 20000);
