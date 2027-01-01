import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { PAGINE, Maestro, progresso } from '../src/guida';
const RAMI = { id: 'rami' };
const finto = (io: object, lez: boolean, saltate = false) => { const detti: string[] = []; const G = { io: { x: 0, z: 0, vita: 100, sete: 100, fame: 100, calore: 100, tronchi: 0, ...io }, fatti: new Set<string>(), saltate, morto_: false, dorme: 0, duello: { attivo: false }, obiettivo: () => ({ lez }), armaPara: true, creature: [], ora: 10, giorno: 1, doti: [], visti: new Set(), pacifica: false, can: { posati: [], basi: [] }, n: () => 0, com: { tattile: true }, ui: { consiglio: (_: string, t: string) => detti.push(t) } }; return { G, detti, m: new Maestro(G as never) }; };
describe('guida', () => {
  it('ogni pagina ha la sua foto e poche voci corte', () => { for (const p of PAGINE) { expect(existsSync(`public/guida/${p.foto}.webp`), p.foto).toBe(true); for (const v of [...p.voci, ...(p.pace ?? [])]) expect(v[2].length, v[2]).toBeLessThan(56); expect(p.voci.length).toBeLessThanOrEqual(4); } });
  it('un consiglio arriva una volta sola', () => { const { m, detti } = finto({ sete: 20 }, false); for (let i = 0; i < 90; i++) m.passo(1); expect(detti).toEqual(['Hai sete']); });
  it('durante le lezioni solo quelli urgenti', () => { const a = finto({ tronchi: 3 }, true); for (let i = 0; i < 40; i++) a.m.passo(1); expect(a.detti).toEqual([]); const b = finto({ tronchi: 3 }, true, true); for (let i = 0; i < 40; i++) b.m.passo(1); expect(b.detti).toEqual(['Spalle piene']); const c = finto({ fame: 10 }, true); for (let i = 0; i < 40; i++) c.m.passo(1); expect(c.detti).toEqual(['Hai fame']); });
  it('il progresso conta i rami', () => { expect(progresso({ n: () => 3 } as never, RAMI as never)).toEqual([3, 8, '3 su 8']); });
});
