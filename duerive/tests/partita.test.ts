import { describe, expect, it } from 'vitest';
import { CARTE, MAZZO_INIZIALE, forza, prezzo } from '../src/carte';
import { DURATA, FIUME, PASSO, PONTE_GIU, PONTI, Partita, SUPPLEMENTARI, type Evento } from '../src/sim';
import { sfida } from './sfida';

const mazzo = MAZZO_INIZIALE;
const nuova = (seme = 1) => new Partita({ mazzo, eroe: 'bruna' }, { mazzo, eroe: 'vesper' }, seme);
const avanti = (p: Partita, s: number) => { const e: Evento[] = []; for (let i = 0; i < s / PASSO; i++) { p.passo(); e.push(...p.eventi); p.eventi = []; } return e; };
const senzaEroi = (p: Partita) => { for (const l of [0, 1] as const) { p.comanda(l, -8, l ? -21 : 21); } };

describe('carte', () => {
  it('giocare una carta costa energia e la carta torna dopo quattro giocate', () => {
    const p = nuova(); const m = p.mani[0]; m.energia = 10;
    const id = m.mano.find((c) => CARTE[c].tipo === 'truppa')!;
    expect(p.gioca(0, id, 3, 4)).toBe(true);
    expect(m.energia).toBe(10 - CARTE[id].costo);
    expect(new Set([...m.mano, ...m.coda]).size).toBe(8);
    expect(m.coda[3]).toBe(id);
  });
  it('non si gioca senza energia, nel fiume, dal nemico o sopra una difesa', () => {
    const p = nuova(); const m = p.mani[0]; m.energia = 0;
    expect(p.gioca(0, m.mano[0], 0, 6)).toBe(false);
    m.energia = 10;
    expect(p.valido(0, 'scudiero', 0, 0)).toBe(false);
    expect(p.valido(0, 'scudiero', 5, -5)).toBe(false);
    expect(p.valido(0, 'scudiero', 7.2, 12.6)).toBe(false);
    expect(p.valido(0, 'meteora', 5, -5)).toBe(true);
    expect(p.valido(1, 'scudiero', 5, -5)).toBe(true);
  });
  it('non si schiera addosso al galeone, che è lungo', () => { const p = nuova(); expect(p.valido(0, 'scudiero', -5.2, 18.6)).toBe(false); expect(p.valido(0, 'scudiero', -7.5, 18.6)).toBe(true); });
  it('una difesa caduta apre solo la sua corsia', () => {
    const p = nuova(); p.corpi.find((c) => c.lato === 1 && c.corsia === 1)!.hp = 0; p.passo();
    expect(p.valido(0, 'scudiero', 5, -5)).toBe(true);
    expect(p.valido(0, 'scudiero', -5, -5)).toBe(false);
    expect(p.mani[0].corone).toBe(1);
  });
  it('livelli e prezzi crescono', () => { expect(forza(1)).toBe(1); expect(forza(10)).toBeGreaterThan(2.3); expect(prezzo(1)).toBe(50); expect(prezzo(9)).toBeGreaterThan(prezzo(8)); });
});

it('il campo è lo stesso per tutti e due, ruotato di mezzo giro', () => {
  const t = nuova().corpi.filter((c) => c.genere === 'torre'); expect(t.length).toBe(8);
  for (const a of t) expect(t.some((b) => b.lato !== a.lato && b.figura === a.figura && b.x === -a.x && b.z === -a.z)).toBe(true);
});

describe('ponti', () => {
  it('la meteora fa crollare il ponte, che poi si ripara', () => {
    const p = nuova(); p.crepePonti(PONTI[0].x, 0, 2.4, 3);
    expect(p.ponti[0].giu).toBe(PONTE_GIU);
    const e = avanti(p, PONTE_GIU + 0.2);
    expect(p.ponti[0].giu).toBe(0); expect(e.some((x) => x.t === 'riparato')).toBe(true);
  });
  it('un ponte resta sempre in piedi', () => {
    const p = nuova(); for (let i = 0; i < 4; i++) for (const b of [0, 2, 1]) p.crepePonti(PONTI[b].x, 0, 1, 3);
    expect(p.ponti.filter((x) => x.giu > 0).length).toBe(2);
  });
  it('il ponte grande regge al primo colpo, i ponticelli no', () => {
    const p = nuova(); p.crepePonti(0, 0, 2.4, 3); expect(p.ponti[1].giu).toBe(0); expect(p.ponti[1].crepe).toBe(3); p.crepePonti(0, 0, 2.4, 3); expect(p.ponti[1].giu).toBeGreaterThan(0);
  });
  it('chi era sopra cade in acqua, si fa male e torna sulla sua riva; chi vola no', () => {
    const p = nuova(); senzaEroi(p);
    p.schiera(0, 'scudiero', PONTI[2].x, 3); p.schiera(0, 'corvi', PONTI[2].x, 3);
    const s = p.corpi.find((c) => c.figura === 'scudiero')!, v = p.corpi.find((c) => c.figura === 'corvi')!;
    s.nasce = v.nasce = 0; s.z = 0.2; s.ponte = 2; v.z = 0.2; v.x = PONTI[2].x;
    p.crepePonti(PONTI[2].x, 0, 2, 3);
    expect(s.hp).toBeLessThan(s.hpMax * 0.65); expect(s.z).toBeGreaterThan(FIUME); expect(v.hp).toBe(v.hpMax);
  });
  it('con un ponte giù le truppe passano dall’altro e nessuno cammina sull’acqua', () => {
    const p = nuova(); senzaEroi(p); p.crepePonti(PONTI[2].x, 0, 2, 3); p.ponti[2].giu = 999;
    p.schiera(0, 'scudiero', PONTI[2].x, 3);
    const s = p.corpi.find((c) => c.figura === 'scudiero')!; let passato = false;
    for (let i = 0; i < 30 / PASSO; i++) {
      p.passo(); s.hp = s.hpMax;
      if (Math.abs(s.z) < FIUME - 0.01) { passato = true; expect(PONTI.some((b, j) => !p.ponti[j].giu && Math.abs(s.x - b.x) <= b.l)).toBe(true); }
    }
    expect(passato).toBe(true); expect(s.z).toBeLessThan(-FIUME);
  });
  it('il golem fa crollare il ponte solo dopo essere passato', () => {
    const p = nuova(); senzaEroi(p); p.schiera(0, 'golem', PONTI[0].x, 2.5);
    const g = p.corpi.find((c) => c.figura === 'golem')!;
    for (let i = 0; i < 12 / PASSO && !p.ponti[0].giu; i++) p.passo();
    expect(p.ponti[0].giu).toBeGreaterThan(0); expect(g.z).toBeLessThanOrEqual(-FIUME); expect(g.hp).toBeGreaterThan(g.hpMax * 0.6);
  });
});

describe('eroi', () => {
  it('va dove tocchi, passando dal ponte', () => {
    const p = nuova(); const e = p.eroe(0)!; p.comanda(0, 5, -3);
    for (let i = 0; i < 20 / PASSO && !e.ordine!.fermo; i++) { p.passo(); e.hp = e.hpMax; }
    expect(Math.hypot(e.x - 5, e.z + 3)).toBeLessThan(0.4);
  });
  it('la suprema parte solo carica; il martello ferisce e rompe il ponte', () => {
    const p = nuova(); const e = p.eroe(0)!; expect(p.suprema(0)).toBe(false);
    p.mani[0].carica = 100; e.x = -6; e.z = 2.2; p.schiera(1, 'scudiero', -6, -1.4);
    const n = p.corpi.find((c) => c.figura === 'scudiero')!; n.nasce = 0; n.stordito = 9;
    expect(p.suprema(0)).toBe(true); avanti(p, 1.4);
    expect(n.hp).toBeLessThan(n.hpMax * 0.5); expect(p.ponti[0].giu).toBeGreaterThan(0);
  });
  it('il falco attraversa il campo', () => {
    const p = new Partita({ mazzo, eroe: 'vesper' }, { mazzo, eroe: 'bruna' }, 3);
    p.mani[0].carica = 100; p.suprema(0); const e = avanti(p, 3);
    expect(e.some((x) => x.t === 'colpito' && x.da === 'falco')).toBe(true); expect(p.falchi.length).toBe(0);
  });
  it('se muore, ritorna', () => {
    const p = nuova(); p.eroe(0)!.hp = 0; p.passo(); expect(p.eroe(0)).toBeUndefined();
    avanti(p, 12.5); expect(p.eroe(0)).toBeDefined();
  });
});

describe('partite intere fra computer', () => {
  it('finiscono sempre, e lo stesso seme dà la stessa partita', () => {
    const a = sfida(5, 'medio', 'medio').p, b = sfida(5, 'medio', 'medio').p;
    expect(a.t).toBe(b.t); expect(a.esito).toBe(b.esito); expect(a.t).toBeLessThanOrEqual(DURATA + SUPPLEMENTARI + 1);
  });
  it("l'eroe insegue il nemico indicato e molla il colpo se riceve un altro ordine", () => {
    const p = nuova(); const e = p.eroe(0)!; p.passo(); for (let i = 0; i < 60; i++) p.passo();
    p.eroe(1)!.hp = 0; p.schiera(1, 'golem', 6, -6); const g = p.corpi.at(-1)!; g.hp = g.hpMax = 1e6; expect(p.attacca(0, g.id)).toBe(true); expect(p.attacca(0, e.id)).toBe(false);
    let colpito = false; for (let i = 0; i < 1200 && !colpito; i++) { p.eventi = []; e.hp = e.hpMax; p.passo(); colpito = p.eventi.some((v) => v.t === 'gesto' && v.id === e.id && v.mira === g.id); }
    expect(colpito).toBe(true); expect(e.colpo).toBeGreaterThan(0); p.comanda(0, e.x > 0 ? -5 : 5, 8, true); expect(e.colpo).toBe(-1); expect(e.ordine!.chi).toBeUndefined();
  });
});
