import { expect, it } from 'vitest';
import { BIVIO, CASELLE, COMPRABILI, DI_ZONA, MARE, MONTE, RADUNO, RIUNIONE, ZONE } from '../src/dati';
import { INGOMBRO, CONCA, LATO, MAZZO, PIATTO, POSTI, POSTO, SCRITTA, edificio } from '../src/tavola';
import { affitto, nuova } from '../src/regole';
import { gruppo } from './simula';

it('ogni strada torna al raduno, e dal bivio si arriva alla stessa riunione', () => {
  const giro = (via: number) => { let p = RADUNO, n = 0; do { p = p === BIVIO ? via : CASELLE[p].poi[0]; n++; } while (p !== RADUNO && n < 99); return n; };
  expect(giro(MARE)).toBe(32); expect(giro(MONTE)).toBe(30); let p = MARE; while (p !== RIUNIONE) p = CASELLE[p].poi[0]; expect(CASELLE.length).toBe(35);
});
it('zone e luoghi: ognuno al suo posto, Tollo compreso', () => {
  expect(CASELLE.some((c) => c.nome === 'Tollo')).toBe(true); expect(ZONE.every((_, z) => DI_ZONA[z].length >= 2)).toBe(true); expect(new Set(COMPRABILI.map((i) => CASELLE[i].nome)).size).toBe(COMPRABILI.length);
});
it('sul tabellone niente si sovrappone: piatti, costruzioni, scritta, mazzi', () => {
  const male: string[] = [], n = (i: number) => i + CASELLE[i].nome;
  POSTO.forEach((a, i) => {
    const e = edificio(i), r = INGOMBRO.edificio; if (Math.abs(e.x) + r > LATO.x || Math.abs(e.z) + r > LATO.z) male.push('fuori ' + n(i));
    POSTO.forEach((b, j) => { if (i === j) return; if (i < j && Math.hypot(a.x - b.x, a.z - b.z) < PIATTO * 2 + 0.03) male.push(`piatti ${n(i)}-${n(j)}`); if (CASELLE[i].zona !== undefined && Math.hypot(e.x - b.x, e.z - b.z) < PIATTO + r - 0.02) male.push(`costruzione di ${n(i)} su ${n(j)}`); const f = edificio(j); if (i < j && Math.hypot(e.x - f.x, e.z - f.z) < 2 * r) male.push(`costruzioni ${n(i)}-${n(j)}`); });
    const dx = Math.max(SCRITTA.x0 - a.x, 0, a.x - SCRITTA.x1), dz = Math.max(SCRITTA.z0 - a.z, 0, a.z - SCRITTA.z1); if (Math.hypot(dx, dz) < PIATTO) male.push('scritta su ' + n(i)); for (const { x, z } of [MAZZO, CONCA]) if (Math.hypot(a.x - x, a.z - z) < PIATTO + 0.95 || Math.hypot(edificio(i).x - x, edificio(i).z - z) < 1.5) male.push('mazzo su ' + n(i));
  });
  expect(male).toEqual([]);
});
it('fino a quattro pedine sullo stesso piatto senza toccarsi', () => { for (const { s, p } of Object.values(POSTI)) p.forEach((a, i) => { expect(Math.hypot(a[0], a[1]) + INGOMBRO.pedina * s).toBeLessThan(PIATTO); p.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2 * INGOMBRO.pedina * s)); }); });
it('gli affitti crescono sempre col livello', () => { const s = nuova(gruppo(2), 'breve', 1); for (const l of COMPRABILI) if (CASELLE[l].zona !== undefined) { let p = 0; for (let liv = 0; liv < 5; liv++) { s.luoghi = { [l]: { g: 0, liv, ip: false } }; const a = affitto(s, l); expect(a).toBeGreaterThan(p); p = a; } } });
