import { expect, it } from 'vitest';
import { BIVIO, CASELLE, COMPRABILI, DI_ZONA, MARE, MONTE, RADUNO, RIUNIONE, ZONE } from '../src/dati';
import { CONCA, INGOMBRO, LATO, MAZZO, POSTO, SCRITTA, FORMA, edificio, posti, profilo, sagoma, type Punto } from '../src/tavola';
import { affitto, nuova } from '../src/regole';
import { gruppo } from './simula';
const dentro = ([x, z]: Punto, P: Punto[]) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if (b > z !== e > z && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
const lontano = ([x, z]: Punto, P: Punto[]) => Math.min(...P.map(([a, b], i) => { const [c, d] = P[(i + 1) % P.length], l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)) : 0; return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); }));
const PR = CASELLE.map((_, i) => profilo(i)), nome = (i: number) => i + CASELLE[i].nome;

it('ogni strada torna al raduno, e dal bivio si arriva alla stessa riunione', () => {
  const giro = (via: number) => { let p = RADUNO, n = 0; do { p = p === BIVIO ? via : CASELLE[p].poi[0]; n++; } while (p !== RADUNO && n < 99); return n; };
  expect(giro(MARE)).toBe(32); expect(giro(MONTE)).toBe(30); let p = MARE; while (p !== RIUNIONE) p = CASELLE[p].poi[0]; expect(CASELLE.length).toBe(35);
});
it('zone e luoghi: ognuno al suo posto, Tollo compreso', () => {
  expect(CASELLE.some((c) => c.nome === 'Tollo')).toBe(true); expect(ZONE.every((_, z) => DI_ZONA[z].length >= 2)).toBe(true); expect(new Set(COMPRABILI.map((i) => CASELLE[i].nome)).size).toBe(COMPRABILI.length); expect(new Set(ZONE.map((z) => z.colore)).size).toBe(ZONE.length);
});
it('i conci si incastrano senza accavallarsi e stanno tutti sulla lastra', () => {
  const male: string[] = [], S = sagoma(); PR.forEach((P, i) => { if (!dentro([POSTO[i].x, POSTO[i].z], P)) male.push('centro fuori ' + nome(i)); P.forEach((p) => { if (!dentro(p, S)) male.push('fuori lastra ' + nome(i)); PR.forEach((Q, j) => { if (i !== j && dentro(p, Q)) male.push(`${nome(i)} su ${nome(j)}`); }); }); }); expect([...new Set(male)]).toEqual([]);
});
it('costruzioni, scritta e mazzi non si toccano', () => {
  const male: string[] = [], r = INGOMBRO.edificio; COMPRABILI.forEach((i) => {
    const e = edificio(i), z = CASELLE[i].zona !== undefined; if (z) PR.forEach((P, j) => { if (dentro([e.x, e.z], P) || lontano([e.x, e.z], P) < r) male.push(`costruzione di ${nome(i)} su ${nome(j)}`); });
    COMPRABILI.forEach((j) => { if (i === j || CASELLE[j].zona === undefined) return; const f = edificio(j); if (z && i < j && Math.hypot(e.x - f.x, e.z - f.z) < 2 * r) male.push(`costruzioni ${nome(i)}-${nome(j)}`); });
    for (const p of [e]) { const dx = Math.max(SCRITTA.x0 - p.x, 0, p.x - SCRITTA.x1), dz = Math.max(SCRITTA.z0 - p.z, 0, p.z - SCRITTA.z1); if (Math.hypot(dx, dz) < (z ? r : 0.3)) male.push('scritta su ' + nome(i)); for (const m of [MAZZO, CONCA]) if (Math.hypot(p.x - m.x, p.z - m.z) < 1.2 + (z ? r - 0.1 : 0)) male.push('mazzo su ' + nome(i)); }
    if (Math.abs(e.x) > LATO.x || Math.abs(e.z) > LATO.z) male.push('fuori ' + nome(i));
  }); expect(male).toEqual([]);
});
it('fino a quattro pedine sullo stesso concio senza toccarsi', () => { const male: string[] = []; PR.forEach((P, i) => { for (let n = 1; n <= 4; n++) { const { s, p } = posti(i, n); p.forEach((a, k) => { const c: Punto = [POSTO[i].x + a[0], POSTO[i].z + a[1]]; if (!dentro(c, P) || lontano(c, P) < INGOMBRO.pedina * s * 0.9) male.push(`${nome(i)} in ${n}`); p.slice(k + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2 * INGOMBRO.pedina * s) male.push('si toccano in ' + n); }); }); } }); expect([...new Set(male)]).toEqual([]); });
it('gli affitti crescono sempre col livello', () => { const s = nuova(gruppo(2), 'breve', 1); for (const l of COMPRABILI) if (CASELLE[l].zona !== undefined) { let p = 0; for (let liv = 0; liv < 5; liv++) { s.luoghi = { [l]: { g: 0, liv, ip: false } }; const a = affitto(s, l); expect(a).toBeGreaterThan(p); p = a; } } });
it('ogni zona ha una sagoma sua, uguale per tutti i suoi luoghi', () => { const Z = new Map<number, string>(); CASELLE.forEach((c, i) => { if (c.zona === undefined) return; expect(FORMA[i]).toBe(Z.get(c.zona) ?? FORMA[i]); Z.set(c.zona, FORMA[i]); }); const S = new Set(CASELLE.map((c, i) => c.zona === undefined ? FORMA[i] : '')); S.delete(''); expect(new Set(Z.values()).size).toBe(ZONE.length); expect(S.size).toBeGreaterThanOrEqual(9); for (const f of Z.values()) expect(S.has(f)).toBe(false); });
