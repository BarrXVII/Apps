import { describe, expect, it } from 'vitest';
import { IMPARA, LIV_MAX, avanzamento, bevute, impara, livello, multa, paura, sbollisce, serve, stelle, guardie } from '../src/regole';
import { prossimo, type Tasto } from '../src/combo';
import { PAESANI, nuovaVita } from '../src/mondo';
const fila = (t: string, sai: string[] = []) => { let s = '', u: ReturnType<typeof prossimo> | null = null; for (const c of t) { u = prossimo(s, c as Tasto, false, sai); s = u.storia; } return u!; };
describe('regole', () => {
  it('i livelli salgono e si fermano', () => { for (let n = 1; n <= LIV_MAX; n++) { expect(livello(serve(n))).toBe(n); expect(livello(serve(n) - 1)).toBe(n - 1); } expect(livello(1e6)).toBe(LIV_MAX); expect(avanzamento(1e6)).toBe(1); });
  it('a zero non sai niente, al massimo sai tutto', () => { expect(impara(nuovaVita().corpo)).toEqual([]); expect(impara({ forza: 1e6, resistenza: 1e6, velocita: 1e6 }).length).toBe(IMPARA.length); });
  it('ricercato: stelle, multe e guardie crescono, e sbollisce', () => { for (let i = 1; i <= 5; i++) { expect(multa(i)).toBeGreaterThan(multa(i - 1)); expect(guardie(i)).toBeGreaterThanOrEqual(guardie(i - 1)); } expect(stelle(5.4)).toBe(5); expect(sbollisce(0.1, 100, false)).toBe(0); });
  it('gli amici: la legge e i fifoni non vengono', () => { expect(PAESANI.some((p) => Number.isFinite(bevute(p)))).toBe(true); for (const p of PAESANI) { if (p.car === 'legge' || p.car === 'fifone') expect(bevute(p)).toBe(Infinity); expect(paura(p, 10)).toBeLessThanOrEqual(0.95); } });
  it('le combinazioni vecchie restano, le nuove si sbloccano', () => { expect(fila('PPPP').chiude).toBeTruthy(); expect(fila('PPC').chiude).toBeTruthy(); const t = ['CCP', 'PPCC', 'PPPPC']; for (const k of t) { expect(fila(k, t).chiude?.nome).toBeTruthy(); } expect(fila('PPPPC').chiude).toBeNull(); expect(fila('CCP').chiude).toBeNull(); });
});
