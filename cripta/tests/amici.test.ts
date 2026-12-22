import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { Amici, pulisciRubrica, pulisciPresenza, codiceValido, type Evento, type Rubrica } from '../src/net/amici';

/** PeerJS finto: chi è acceso sta in `vivi`, i messaggi arrivano al giro dopo. */
type F = (...a: any[]) => void;
class Em {
  h: Record<string, F[]> = {};
  on(k: string, f: F) {
    (this.h[k] ??= []).push(f);
  }
  emit(k: string, ...a: any[]) {
    for (const f of this.h[k] ?? []) f(...a);
  }
}
const vivi = new Map<string, FintoPeer>();
class FintoConn extends Em {
  open = false;
  altro!: FintoConn;
  constructor(public peer: string) {
    super();
  }
  send(m: unknown) {
    const d = structuredClone(m);
    setTimeout(() => this.altro.open && this.altro.emit('data', d), 1);
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.emit('close');
    setTimeout(() => this.altro.close(), 1);
  }
}
class FintoPeer extends Em {
  open = false;
  disconnected = false;
  destroyed = false;
  conns: FintoConn[] = [];
  constructor(public id: string) {
    super();
    setTimeout(() => {
      if (vivi.has(id)) return this.emit('error', { type: 'unavailable-id' });
      vivi.set(id, this);
      this.open = true;
      this.emit('open');
    }, 1);
  }
  connect(id: string) {
    const a = new FintoConn(id);
    const l = vivi.get(id);
    if (!l) {
      setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), 1);
      return a;
    }
    const b = new FintoConn(this.id);
    a.altro = b;
    b.altro = a;
    this.conns.push(a);
    l.conns.push(b);
    l.emit('connection', b);
    setTimeout(() => {
      a.open = b.open = true;
      a.emit('open');
      b.emit('open');
    }, 2);
    return a;
  }
  reconnect() {}
  destroy() {
    this.destroyed = true;
    if (vivi.get(this.id) === this) vivi.delete(this.id);
    for (const c of this.conns) c.close();
  }
}

const CH = 'a'.repeat(32);
function gioc(codice: string, nome: string, r: Partial<Rubrica> = {}) {
  const ev: Evento[] = [];
  const am = new Amici(pulisciRubrica({ codice, sicuro: true, ...r }), {
    presenza: () => pulisciPresenza({ nome, eroe: 'bruno', skin: 'base', fama: 7, dove: 'mondo', luogo: 'Bosco' }),
    evento: (e) => ev.push(e),
    cambia: () => {},
    creaPeer: async (id) => new FintoPeer(id) as never,
    salva: () => {},
  });
  return { am, ev, k: () => ev.map((e) => e.k) };
}
const passa = (ms = 120) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => vivi.clear());
afterEach(() => vi.useRealTimers());

describe('amici', () => {
  it('codici e rubrica: si tengono solo le cose valide', () => {
    expect(codiceValido('0042')).toBe(true);
    expect(codiceValido('42')).toBe(false);
    const r = pulisciRubrica({ codice: 'abcd', lista: [{ codice: '1111', nome: '<b>x', chiave: 'no' }, { codice: '2222', nome: '<b>Ada', chiave: CH }], richieste: 'x' } as never);
    expect(r.codice).toBe('');
    expect(r.lista.map((a) => a.nome)).toEqual(['bAda']);
    expect(r.richieste).toEqual([]);
    expect(pulisciPresenza({ fama: Infinity, dove: 'x' as never }).fama).toBe(1);
  });

  it('richiesta, accettazione e presenza da tutte e due le parti', async () => {
    const a = gioc('1111', 'Ada');
    const b = gioc('2222', 'Bob');
    a.am.accendi();
    b.am.accendi();
    await passa();
    expect(a.am.aggiungi('2222')).toBeNull();
    await passa();
    expect(b.am.r.richieste.map((q) => q.nome)).toEqual(['Ada']);
    expect(a.am.online('2222')).toBeNull();
    b.am.accetta('1111');
    await passa();
    expect(a.am.online('2222')?.nome).toBe('Bob');
    expect(b.am.online('1111')?.luogo).toBe('Bosco');
    expect(a.k()).toContain('accettata');
    expect(a.am.r.lista[0].attesa).toBeFalsy();
    a.am.invita('2222', 'ABCD');
    b.am.di('1111', 'chiedi');
    await passa();
    expect(b.ev.find((e) => e.k === 'invito')).toMatchObject({ partita: 'ABCD', nome: 'Ada' });
    expect(a.k()).toContain('chiede');
    a.am.rimuovi('2222');
    await passa(400);
    expect(b.am.r.lista).toEqual([]);
    a.am.spegni();
    b.am.spegni();
  });

  it('richiesta a chi è offline: arriva quando apre il gioco', async () => {
    const a = gioc('1111', 'Ada');
    a.am.accendi();
    await passa(30);
    a.am.aggiungi('2222');
    // l'altro conosce già il codice solo se ci bussa lui o quando il primo riprova
    const b = gioc('2222', 'Bob');
    b.am.accendi();
    await passa(30);
    a.am.cerca();
    await passa();
    expect(b.am.r.richieste).toHaveLength(1);
    a.am.spegni();
    b.am.spegni();
  });

  it('due richieste incrociate diventano amicizia da sole', async () => {
    const a = gioc('1111', 'Ada');
    const b = gioc('2222', 'Bob');
    a.am.accendi();
    b.am.accendi();
    await passa(30);
    a.am.aggiungi('2222');
    b.am.aggiungi('1111');
    await passa(300);
    a.am.cerca();
    await passa(200);
    expect(a.am.online('2222')?.nome).toBe('Bob');
    expect(b.am.online('1111')?.nome).toBe('Ada');
    expect(a.am.r.lista[0].chiave).toBe(b.am.r.lista[0].chiave);
    a.am.spegni();
    b.am.spegni();
  });

  it('chi si spaccia per un amico, chi è bloccato e chi è nascosto non passano', async () => {
    const amico = (codice: string, chiave: string) => ({ lista: [{ codice, nome: 'X', chiave }] });
    const a = gioc('1111', 'Ada', amico('2222', CH));
    const finto = gioc('2222', 'Ladro', amico('1111', 'b'.repeat(32)));
    a.am.accendi();
    finto.am.accendi();
    await passa(200);
    expect(a.am.online('2222')).toBeNull();
    finto.am.invita('1111', 'ABCD');
    await passa();
    expect(a.k()).not.toContain('invito');
    finto.am.spegni();
    await passa(30);

    a.am.blocca('2222');
    const c = gioc('2222', 'Bob');
    c.am.accendi();
    await passa(30);
    c.am.aggiungi('1111');
    await passa();
    expect(a.am.r.richieste).toEqual([]);
    a.am.nascondi(true);
    expect(vivi.has('cripta-amico-1111')).toBe(false);
    c.am.spegni();
  });

  it('codice appena inventato ma già preso: se ne prende un altro', async () => {
    const a = gioc('1111', 'Ada');
    a.am.accendi();
    await passa(30);
    const b = gioc('1111', 'Bob', { sicuro: false });
    b.am.accendi();
    await passa();
    expect(b.am.r.codice).not.toBe('1111');
    expect(b.am.rete).toBe('pronto');
    a.am.spegni();
    b.am.spegni();
  });
});
