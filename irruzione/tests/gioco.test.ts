import { OPZIONI } from '../src/dati';
import { describe, expect, it } from 'vitest';
import { costruisci } from '../src/geometria';
import { INGOMBRI, posa } from '../src/ingombri';
import { PIANTE } from '../src/pianta';
import { Mondo, Percorsi } from '../src/mondo';
import { IDARMI, ARMI, PEZZI, SLOT, SOGLIE, colpiPer, livello, monta, MONTAGGIO, type IdArma, type Slot } from '../src/dati';
import { TIPI, contoNuovo, genera, giudica, type Tipo } from '../src/missione';
import { Giocatore } from '../src/giocatore';
import { giusto } from '../src/gioco';
const P = PIANTE.appartamento, casa = () => { const m = new Mondo(costruisci(P).scatole.slice()); for (const o of P.mobili) for (const q of INGOMBRI[o.m] ?? []) m.scatole.push({ ...posa(q, o.p[0], o.y ?? 0, o.p[1], ((o.g ?? 0) * Math.PI) / 180), m: q[6] ?? o.mat ?? 'legno', di: o }); return m; };
const strade = (m: Mondo) => { const r = P.stanze.map((s) => s.r); return new Percorsi(m, Math.min(...r.map((q) => q[0])), Math.min(...r.map((q) => q[1])), Math.max(...r.map((q) => q[2])), Math.max(...r.map((q) => q[3])), (x, z) => P.stanze.some((s) => x > s.r[0] && x < s.r[2] && z > s.r[1] && z < s.r[3])); };

describe('armi', () => {
  it('quanti colpi servono e in quanto tempo', () => { for (const id of ['pistola', 'mitra'] as IdArma[]) { const t = colpiPer(ARMI[id], 100, 'testa'), p = colpiPer(ARMI[id], 100, 'petto'); expect(t.colpi).toBe(1); expect(p.colpi).toBeGreaterThanOrEqual(2); expect(p.colpi).toBeLessThanOrEqual(5); expect(p.tempo).toBeLessThan(0.6); } });
  it('la raffica non dipende dai fotogrammi', () => { const D = { ...ARMI.mitra }; for (const fps of [30, 60, 144]) { let n = 0; const io = { arma: {}, occupato: false, alza: 0, morto: false, corre: false, dati: D, prossimo: 0, grilletto: false, spara: () => { n++; return true; } }; for (let k = 1; k <= fps * 10; k++) (Giocatore.prototype as unknown as { fuoco: (this: unknown, p: boolean, t: number) => void }).fuoco.call(io, true, 5 + k / fps); expect(Math.abs(n - D.cadenza * 10)).toBeLessThanOrEqual(1.01); } });
  it('ogni pezzo cambia davvero qualcosa e ha un prezzo', () => { for (const p of PEZZI) { expect(p.pro.length * p.contro.length).toBeGreaterThan(0); for (const id of (p.per ?? IDARMI)) { const base = Object.fromEntries(Object.keys(SLOT).map((s) => [s, 'niente'])) as Record<Slot, string>; const d = monta(id, { ...base, [p.slot]: p.id }); expect(Number.isFinite(d.danno * d.rumore * d.lungo * d.peso * d.cadenza)).toBe(true); expect(d.colpi).toBeGreaterThan(0); } } expect(monta('pistola', MONTAGGIO).danno).toBe(ARMI.pistola.danno); });
});
describe('colpi e muri', () => {
  const M = casa(), at = P.stanze.find((s) => s.id === 'soggiorno')!.r;
  it('a un metro dal muro si colpisce il muro', () => { const o = { x: at[2] - 1.1, y: 1.5, z: 9.2 }, c = M.raggio(o, { x: 1, y: 0, z: 0 }, 20)!; expect(c).toBeTruthy(); expect(c.t).toBeLessThan(1.6); });
  it('il cartongesso si passa, il mattone no', () => { const m = (k: 'cartongesso' | 'mattone', s: number) => { const w = new Mondo([{ x0: 1, x1: 1 + s, y0: 0, y1: 3, z0: -1, z1: 1, m: k }]); return w.attraversa({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 5, ARMI.pistola.spinta).at(-1)!.resta; }; expect(m('cartongesso', 0.1)).toBeGreaterThan(0); expect(m('mattone', 0.3)).toBeLessThanOrEqual(0); });
  it('non si attraversano i muri camminando', () => { const p = { x: (at[0] + at[2]) / 2, y: 0, z: (at[1] + at[3]) / 2 }; for (let a = 0; a < 40; a++) { const d = a * 2.4; for (let k = 0; k < 120; k++) { M.sposta(p, Math.cos(d) * 0.06, Math.sin(d) * 0.06, 0.24, 1.6, 0.3); expect(Number.isFinite(p.x + p.z)).toBe(true); } expect(p.x > -3 && p.x < 18 && p.z > -1 && p.z < 13).toBe(true); } });
});
describe('appartamento', () => {
  it('ogni posto si raggiunge da ogni ingresso', () => { const w = strade(casa()), no: string[] = []; for (const i of P.ingressi) for (const q of P.posti) if (!w.trova(i.p[0], i.p[1], q.p[0], q.p[1])) no.push(i.id + '→' + q.st); expect(no).toEqual([]); });
});
describe('missioni', () => {
  it('seicento missioni tutte giocabili', () => { for (const t of Object.keys(TIPI) as Tipo[]) for (let s = 1; s <= 100; s++) { const m = genera(P, t, s * 7919, 1 + (s % 6)); expect(m.cattivi.length).toBeGreaterThan(0); const posti = [...m.cattivi, ...m.innocenti].map((c) => c.posto).filter((x) => x >= 0); expect(new Set(posti).size).toBe(posti.length); posti.forEach((x) => expect(P.posti[x]).toBeTruthy()); if (t === 'arresto') expect(m.cattivi.filter((c) => c.ricercato).length).toBe(1); if (t === 'ostaggi' || t === 'scorta') expect(m.innocenti.some((c) => c.ruolo !== 'civile')).toBe(true); if (t === 'bomba') { expect(P.bombe[m.bomba]).toBeTruthy(); expect(m.codice.length).toBeGreaterThan(2); } expect(m.spente.length).toBeLessThan(P.lampade.length); } });
  it('mai due uguali, ma lo stesso seme ridà la stessa', () => { const f = (s: number) => JSON.stringify(genera(P, 'arresto', s, 2)); expect(f(5)).toBe(f(5)); expect(new Set(Array.from({ length: 50 }, (_, i) => f(i * 31 + 1))).size).toBe(50); });
  it('il filo giusto segue la regola', () => { expect(giusto('A-113')).toBe(0); expect(giusto('K-114')).toBe(1); expect(giusto('K-113')).toBe(2); });
  it('sparare agli inermi e perdere costano', () => { const b = { ...contoNuovo(), riuscita: true, cattivi: 4, arrestati: 4 }; const s = giudica(b, 1); expect(s.voto).toBe('S'); expect(giudica({ ...b, illeciti: 2 }, 1).voto).toBe('D'); expect(giudica({ ...b, riuscita: false }, 1).voto).toBe('F'); expect(giudica({ ...b, civiliMorti: 1 }, 1).tot).toBeLessThan(s.tot); });
  it('i gradi salgono', () => { SOGLIE.forEach((x, i) => expect(livello(x)).toBe(i + 1)); });
  it('si scavalca solo quello che è basso e ha posto dietro', () => {
    const b = (x0: number, x1: number, y1: number) => ({ x0, x1, y0: 0, y1, z0: -1, z1: 1, m: 'legno' }) as never, da = { x: 0, y: 0, z: 0 };
    const s = new Mondo([b(0.6, 1, 1)]).scavalca(da, 1, 0); expect(s && s.x > 1.2 && s.h === 1).toBe(true);
    expect(new Mondo([b(0.6, 1, 1.6)]).scavalca(da, 1, 0)).toBeNull(); expect(new Mondo([b(0.6, 1, 1), b(1.3, 4, 2.5)]).scavalca(da, 1, 0)).toBeNull(); expect(new Mondo([b(1.6, 2, 1)]).scavalca(da, 1, 0)).toBeNull();
  });
  it('la mira da sola è accesa anche per chi ha già giocato', () => { expect(OPZIONI.autoMira).toBe(true); });
});
