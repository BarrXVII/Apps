import { expect, it } from 'vitest';
import { Base, L } from '../src/base';
const base = () => { const b = new Base(0, 0, 0, 0); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) b.metti('fondamenta', i, j, 0) ?? b.pezzi.set(`p${i},${j},0`, { t: 'fondamenta', i, j, l: 0, d: 0, g: 0, grado: 0, vita: 96, s: 1 }); b.assesta(); return b; };
it('la scala a chiocciola si sale a passi bassi, da un lato fino al piano sopra', () => {
  for (let g = 0; g < 4; g++) { const b = base(); expect(b.metti('chiocciola', 0, 0, 0, 0, g)).toBeTruthy(); let y = 0, alto = 0; for (let k = 0; k <= 400; k++) { const t = k / 400, a = Math.PI / 4 - 0.5 + t * (Math.PI * 1.5 + 0.48), q = Math.sin(a) * 0.95, w = -Math.cos(a) * 0.95, [x, z] = [[q, w], [w, -q], [-q, -w], [-w, q]][g]; const h = b.suolo(1.5 + x, 1.5 + z, y, 0.6); expect(h - y, `giro ${g} passo ${k}`).toBeLessThan(0.3); expect(h, `giro ${g} passo ${k}`).toBeGreaterThan(y - 0.35); y = h; alto = Math.max(alto, h); } expect(alto).toBeCloseTo(L, 1); }
});
it('il balcone ha la ringhiera su tre lati e resta aperto dalla parte di chi lo posa', () => {
  const b = base(); b.metti('muro', 0, 1, 0, 0); expect(b.metti('balcone', 0, 0, 1, 0, 0)).toBeTruthy(); const fuori = (x: number, z: number) => { const q = { x, z }; return !!b.urta(q, L, 1.7, 0.3); }; expect(fuori(1.5, 2.9)).toBe(true); expect(fuori(0.1, 1.5)).toBe(true); expect(fuori(2.9, 1.5)).toBe(true); expect(fuori(1.5, 0.1)).toBe(false); expect(b.suolo(1.5, 1.5, L)).toBe(L);
});
it('i tetti nuovi si chiudono ai bordi e salgono dove devono', () => {
  const r = (t: 'colmo' | 'angolo' | 'padiglione', a: number, b: number) => Base.rampa({ t, i: 0, j: 0, l: 1, d: 0, g: 0, grado: 0, vita: 1, s: 1 }, a, b)! - L - 0.1;
  expect(r('colmo', 1, 1.5)).toBeCloseTo(1.05); expect(r('colmo', 1, 0.01)).toBeLessThan(0.05); expect(r('padiglione', 1.5, 1.5)).toBeCloseTo(1.05); expect(r('padiglione', 0.01, 1.5)).toBeLessThan(0.05); expect(r('angolo', 2.99, 2.99)).toBeGreaterThan(2); expect(r('angolo', 0.01, 2.9)).toBeLessThan(0.05);
});
