// Scambi in due: due profili, una rete finta che può cadere fra un messaggio qualsiasi e il successivo,
// pagine chiuse a metà. La somma di tutto ciò che esiste (bisacce + pacchi in sospeso) non cambia mai.
import { describe, expect, it } from 'vitest';
import { Banco, canon, cleanScambi, readOffer, type BancoHost, type Offer, type TradeMsg } from '../src/game/scambi';
import { loadProfile, newProfile, saveProfile, type Profile } from '../src/game/save';
import { INV_SLOTS } from '../src/game/items';

type Extra = Partial<Profile>;
const disk = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

class Lato {
  store = disk();
  p!: Profile;
  b!: Banco;
  said: string[] = [];
  fatti = 0;
  broken = false;
  queue: TradeMsg[] = [];
  constructor(public host: boolean, public name: string, extra: Extra, public t: { v: number }, public net: Rete) {
    const p = { ...newProfile(), inv: [], runs: 1, ...extra };
    saveProfile(p, this.store);
    this.boot();
  }
  /** apre (o riapre) la pagina: tutto quello che non era salvato è perso */
  boot() {
    this.p = loadProfile(this.store);
    this.queue = [];
    const h: BancoHost = {
      p: this.p,
      save: () => (this.broken ? false : saveProfile(this.p, this.store)),
      send: (m) => this.net.send(this, m),
      coord: () => this.host,
      peerName: () => 'Altro',
      flush: () => {},
      free: () => true,
      changed: () => {},
      done: () => void this.fatti++,
      say: (s) => void this.said.push(s),
      now: () => this.t.v,
    };
    this.b = new Banco(h);
  }
}

class Rete {
  t = { v: 0 };
  up = true;
  a: Lato;
  b: Lato;
  log: string[] = [];
  /** la rete cade dopo questo numero di messaggi consegnati */
  cut = Infinity;
  n = 0;
  constructor(ha: Extra, hb: Extra) {
    this.a = new Lato(true, 'A', ha, this.t, this);
    this.b = new Lato(false, 'B', hb, this.t, this);
    this.connect();
  }
  other(l: Lato) {
    return l === this.a ? this.b : this.a;
  }
  send(from: Lato, m: TradeMsg) {
    if (!this.up) return false;
    this.other(from).queue.push(JSON.parse(JSON.stringify(m)));
    return true;
  }
  connect() {
    this.up = true;
    this.a.queue = [];
    this.b.queue = [];
    this.a.b.connected();
    this.b.b.connected();
    this.pump();
  }
  drop() {
    if (!this.up) return;
    this.up = false;
    this.a.queue = [];
    this.b.queue = [];
    this.a.b.lost();
    this.b.b.lost();
  }
  pump() {
    for (let i = 0; i < 500; i++) {
      const l = this.a.queue.length ? this.a : this.b;
      const m = l.queue.shift();
      if (!m) return;
      if (this.n++ >= this.cut) return this.drop();
      this.log.push(`${l.name}<${m.k}`);
      l.b.on(m);
    }
    throw new Error('messaggi senza fine');
  }
  wait(ms: number) {
    this.t.v += ms;
    this.a.b.tick();
    this.b.b.tick();
    this.pump();
  }
  open() {
    expect(this.a.b.invite()).toBe(true);
    this.pump();
    expect(this.b.b.phase).toBe('invitato');
    this.b.b.accept();
    this.pump();
    expect([this.a.b.phase, this.b.b.phase]).toEqual(['aperto', 'aperto']);
  }
}

/** tutto ciò che esiste per un tipo di oggetto: bisacce, forzieri, sacche, pacchi, resti (come da salvataggio) */
function conta(id: string, ...lati: Lato[]) {
  let n = 0;
  const sum = (l?: { id: string; n: number }[]) => (l ?? []).reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
  for (const l of lati) {
    const p = loadProfile(l.store);
    n += id === 'monete' ? p.coins : sum(p.inv) + sum(p.stash) + (p.mat?.[id] ?? 0) + sum(p.scambi?.resto);
  }
  // un pacco sospeso vale per chi l'ha chiuso solo se l'altro non ha già registrato lo scambio
  const [a, b] = lati;
  if (b) {
    const fatti = new Set((loadProfile(a.store).scambi?.fatti ?? []).map((x) => x.id));
    for (const s of loadProfile(b.store).scambi?.sospesi ?? []) {
      const o = fatti.has(s.id) ? s.prendi : s.dai;
      n += id === 'monete' ? o.coins : sum(o.items);
    }
  }
  return n;
}
const IDS = ['monete', 'mela', 'pane', 'ferro-grezzo', 'rubino', 'elmo-brina', 'trota'];
const totali = (r: Rete) => Object.fromEntries(IDS.map((i) => [i, conta(i, r.a, r.b)]));
const ricco: Extra = { coins: 500, inv: [{ id: 'mela', n: 8 }, { id: 'elmo-brina', n: 1 }], gear: ['elmo-brina'], gearInv: true, mat: { rubino: 2 } };
const povero: Extra = { coins: 90, inv: [{ id: 'pane', n: 5 }, { id: 'trota', n: 3 }], mat: { 'ferro-grezzo': 40 }, cesta: [{ id: 'trota', kg: 1 }, { id: 'trota', kg: 2 }, { id: 'trota', kg: 1.5 }] };

function componi(r: Rete) {
  r.open();
  r.a.b.set('mela', 3);
  r.a.b.set('elmo-brina', 1);
  r.a.b.set('monete', 120);
  r.b.b.set('ferro-grezzo', 25);
  r.b.b.set('trota', 2);
  r.pump();
  r.wait(1500);
}

describe('scambi: la strada normale', () => {
  it('entrambi vedono la stessa offerta, confermano e tutto passa di mano una volta sola', () => {
    const r = new Rete(ricco, povero);
    const t0 = totali(r);
    componi(r);
    expect(canon(r.a.b.mine)).toBe(canon(r.b.b.theirs));
    expect(canon(r.b.b.mine)).toBe(canon(r.a.b.theirs));
    expect(r.a.b.confirm()).toBeNull();
    r.pump();
    expect(r.a.p.coins).toBe(500); // una conferma sola non muove niente
    expect(r.b.b.confirm()).toBeNull();
    r.pump();
    expect([r.a.fatti, r.b.fatti]).toEqual([1, 1]);
    expect(totali(r)).toEqual(t0);
    const a = loadProfile(r.a.store);
    const b = loadProfile(r.b.store);
    expect([a.coins, b.coins]).toEqual([380, 210]);
    expect(a.mat).toEqual({ rubino: 2, 'ferro-grezzo': 25 });
    expect(b.gear).toContain('elmo-brina');
    expect(a.gear).not.toContain('elmo-brina');
    expect(b.scambi?.sospesi).toBeUndefined();
    expect(a.scambi?.fatti?.[0].ok).toBe(true);
    // i pesci tengono il loro peso, e chi li dà tiene il più grosso
    expect(a.cesta?.map((c) => c.kg).sort()).toEqual([1, 1.5]);
    expect(b.cesta?.map((c) => c.kg)).toEqual([2]);
  });

  it('un regalo (niente in cambio) si può fare, un banco vuoto no', () => {
    const r = new Rete(ricco, povero);
    r.open();
    expect(r.a.b.confirm()).toMatch(/qualcosa/);
    r.a.b.set('mela', 8);
    r.pump();
    r.wait(1500);
    r.a.b.confirm();
    r.b.b.confirm();
    r.pump();
    expect(loadProfile(r.b.store).inv.find((s) => s.id === 'mela')?.n).toBe(8);
  });

  it('invitarsi nello stesso momento apre un banco solo; un rifiuto lo chiude', () => {
    const r = new Rete(ricco, povero);
    r.a.b.invite();
    r.b.b.invite();
    r.pump();
    expect([r.a.b.phase, r.b.b.phase]).toEqual(['aperto', 'aperto']);
    r.a.b.set('mela', 1);
    r.pump();
    expect(r.b.b.theirs.items).toEqual([{ id: 'mela', n: 1 }]);
    r.b.b.close();
    r.pump();
    expect([r.a.b.phase, r.b.b.phase]).toEqual(['chiuso', 'chiuso']);
    r.a.b.invite();
    r.pump();
    r.b.b.refuse();
    r.pump();
    expect(r.a.b.phase).toBe('chiuso');
  });
});

describe('scambi: ogni modifica annulla le conferme', () => {
  it('chi cambia l’offerta dopo la conferma dell’altro non chiude lo scambio', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.pump();
    expect(r.a.b.okTheirs).toBe(true);
    r.a.b.set('monete', 1);
    expect(r.a.b.okTheirs).toBe(false);
    r.pump();
    expect(r.b.b.okMine).toBe(false);
    // l'altro deve prima guardare la modifica
    expect(r.b.b.confirm()).toMatch(/cambiata/);
    r.a.b.confirm();
    r.pump();
    expect(r.a.p.coins).toBe(500);
  });

  it('la conferma partita un attimo prima della modifica (messaggi incrociati) non vale', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.a.b.confirm();
    r.pump();
    // nello stesso istante: B conferma la versione vecchia, A toglie le monete e riconferma
    r.b.b.confirm();
    r.a.b.set('monete', 0);
    r.a.b.confirm();
    r.pump();
    expect([r.a.fatti, r.b.fatti]).toEqual([0, 0]);
    expect(r.a.p.coins).toBe(500);
    expect(r.b.b.okMine).toBe(false);
  });

  it('una conferma per una versione vecchia non si vede nemmeno sul banco', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.a.b.set('monete', 5); // la conferma di B è ancora in viaggio
    r.a.b.on(r.a.queue.shift());
    expect(r.a.b.okTheirs).toBe(false);
  });

  it('la modifica che si incrocia con «prepara» ferma la chiusura', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.pump();
    r.a.b.confirm(); // A manda conferma + prepara (in coda)
    r.b.b.set('ferro-grezzo', 1); // B cambia prima di riceverli
    r.pump();
    expect([r.a.fatti, r.b.fatti]).toEqual([0, 0]);
    expect(r.b.p.mat).toEqual({ 'ferro-grezzo': 40 });
    expect(r.a.b.phase).toBe('aperto');
  });

  it('chi ci ripensa annulla la sua conferma', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.b.b.rethink();
    r.a.b.confirm();
    r.pump();
    expect([r.a.fatti, r.b.fatti]).toEqual([0, 0]);
  });
});

describe('scambi: posto che manca e cose sparite', () => {
  const piena = Array.from({ length: INV_SLOTS }, () => ({ id: 'bomba', n: 5 }));
  it('con la bisaccia piena non si conferma; se si libera posto dando, sì', () => {
    const r = new Rete(ricco, { coins: 0, inv: piena.map((s) => ({ ...s })) });
    r.open();
    r.a.b.set('mela', 3);
    r.pump();
    r.wait(1500);
    expect(r.b.b.confirm()).toMatch(/piena/);
    r.b.b.set('bomba', 5);
    expect(r.b.b.confirm()).toBeNull();
    r.pump();
    r.wait(1500);
    r.a.b.confirm();
    r.pump();
    expect([r.a.fatti, r.b.fatti]).toEqual([1, 1]);
    expect(loadProfile(r.b.store).inv.find((s) => s.id === 'mela')?.n).toBe(3);
  });

  it('bisaccia che si riempie o cose che spariscono fra la conferma e la chiusura: niente a metà', () => {
    for (const who of ['a', 'b'] as const)
      for (const what of ['spariti', 'piena'] as const) {
        const r = new Rete(ricco, povero);
        componi(r);
        r.b.b.confirm();
        r.pump();
        r.a.b.confirm();
        // «prepara» è in viaggio: il profilo cambia sotto
        const l = r[who];
        if (what === 'spariti') {
          l.p.coins = 0;
          l.p.mat = {};
        } else l.p.inv = [...l.p.inv, ...piena.map((s) => ({ ...s }))].slice(0, INV_SLOTS + 2);
        saveProfile(l.p, l.store);
        const t0 = totali(r);
        r.pump();
        expect(totali(r), `${who} ${what}`).toEqual(t0);
        expect(r.a.fatti).toBe(r.b.fatti);
      }
  });

  it('un’armatura che l’altro ha già non passa', () => {
    const r = new Rete(ricco, { ...povero, inv: [], stash: [{ id: 'elmo-brina', n: 1 }], gear: ['elmo-brina'], gearInv: true });
    r.open();
    r.a.b.set('elmo-brina', 1);
    r.pump();
    r.wait(1500);
    expect(r.b.b.confirm()).toMatch(/Hai già/);
  });

  it('un pacco che si apre quando non c’è più posto finisce nel forziere, non perso', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.pump();
    const t0 = totali(r);
    const n0 = r.n;
    r.cut = n0 + 3; // conferma, prepara e pronto passano, «fatto» no
    r.a.b.confirm();
    r.pump();
    expect(r.a.fatti).toBe(1);
    expect(r.b.fatti).toBe(0);
    expect(r.b.p.scambi?.sospesi).toHaveLength(1);
    r.b.p.inv = piena.map((s) => ({ ...s }));
    r.b.p.mat = { ...r.b.p.mat, rubino: 999 };
    r.cut = Infinity;
    r.connect();
    r.wait(2100);
    const b = loadProfile(r.b.store);
    expect(b.scambi?.sospesi).toBeUndefined();
    expect(b.stash.find((s) => s.id === 'mela')?.n).toBe(3);
    expect(b.stash.find((s) => s.id === 'elmo-brina')?.n).toBe(1);
    expect(b.coins).toBe(210);
    expect(t0.monete).toBe(590);
  });
});

describe('scambi: la rete cade o una pagina si chiude in qualsiasi punto', () => {
  // quanti messaggi viaggiano in uno scambio intero dopo l'ultima modifica
  const lunghezza = (() => {
    const r = new Rete(ricco, povero);
    componi(r);
    const n0 = r.n;
    r.b.b.confirm();
    r.a.b.confirm();
    r.pump();
    return r.n - n0;
  })();

  it('si prova a tagliare dopo ogni messaggio, con ogni combinazione di pagine ricaricate', () => {
    expect(lunghezza).toBeGreaterThanOrEqual(6);
    let conclusi = 0;
    let annullati = 0;
    for (let k = 0; k <= lunghezza; k++)
      for (const reload of ['', 'a', 'b', 'ab'])
        for (const order of ['ab', 'ba']) {
          const r = new Rete(ricco, povero);
          const t0 = totali(r);
          componi(r);
          r.cut = r.n + k;
          for (const c of order) r[c as 'a' | 'b'].b.confirm();
          r.pump();
          r.drop();
          const tag = `taglio ${k} ricarica ${reload || '-'} ordine ${order}`;
          expect(totali(r), `${tag} (caduti)`).toEqual(t0);
          for (const c of reload) r[c as 'a' | 'b'].boot();
          r.cut = Infinity;
          r.connect();
          r.wait(2100);
          r.wait(2100);
          expect(totali(r), `${tag} (ricollegati)`).toEqual(t0);
          const a = loadProfile(r.a.store);
          const b = loadProfile(r.b.store);
          expect(b.scambi?.sospesi, tag).toBeUndefined();
          // o è avvenuto per tutti e due, o per nessuno
          const fatto = a.coins === 380;
          expect([a.coins, b.coins], tag).toEqual(fatto ? [380, 210] : [500, 90]);
          expect(b.mat?.['ferro-grezzo'], tag).toBe(fatto ? 15 : 40);
          fatto ? conclusi++ : annullati++;
          // e si può scambiare di nuovo
          expect(r.a.b.invite(), tag).toBe(true);
          r.pump();
          r.b.b.accept();
          r.pump();
          expect(r.a.b.phase, tag).toBe('aperto');
        }
    expect(conclusi).toBeGreaterThan(0);
    expect(annullati).toBeGreaterThan(0);
  });

  it('un messaggio perso senza che la rete cada: si chiarisce da solo', () => {
    for (const perso of ['prepara', 'pronto', 'fatto', 'annullato', 'ricevuto', 'conferma']) {
      const r = new Rete(ricco, povero);
      const t0 = totali(r);
      componi(r);
      const send = r.send.bind(r);
      let lost = 0;
      r.send = (from, m) => (m.k === perso && !lost++ ? true : send(from, m));
      r.b.b.confirm();
      r.a.b.confirm();
      r.pump();
      for (let i = 0; i < 10; i++) r.wait(2100);
      expect(totali(r), perso).toEqual(t0);
      expect(loadProfile(r.b.store).scambi?.sospesi, perso).toBeUndefined();
      expect([r.a.b.phase, r.b.b.phase], perso).not.toContain('chiusura');
    }
  });

  it('l’amico non torna più: il pacco resta al sicuro, e un altro giocatore non può sbloccarlo', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    r.b.b.confirm();
    r.pump();
    r.cut = r.n + 3;
    r.a.b.confirm();
    r.pump();
    expect(loadProfile(r.b.store).scambi?.sospesi).toHaveLength(1);
    const id = r.b.p.scambi!.sospesi![0].id;
    // un altro ospite: anche se dicesse «fatto» o «annullato» non è lui a saperlo
    r.a.p.scambi = { io: 'un-altro' };
    saveProfile(r.a.p, r.a.store);
    r.a.boot();
    r.cut = Infinity;
    r.connect();
    r.wait(2100);
    r.b.b.on({ k: 'annullato', id });
    r.b.b.on({ k: 'fatto', id });
    expect(loadProfile(r.b.store).scambi?.sospesi).toHaveLength(1);
    expect(r.b.p.coins).toBe(90);
  });

  it('salvataggio che non riesce (spazio pieno): lo scambio si annulla intero', () => {
    for (const who of ['a', 'b'] as const) {
      const r = new Rete(ricco, povero);
      const t0 = totali(r);
      componi(r);
      r[who].broken = true;
      r.b.b.confirm();
      r.a.b.confirm();
      r.pump();
      expect(totali(r), who).toEqual(t0);
      expect([r.a.p.coins, r.b.p.coins], who).toEqual([500, 90]);
      expect([r.a.fatti, r.b.fatti], who).toEqual([0, 0]);
    }
  });
});

describe('scambi: non ci si fida dell’altro', () => {
  it('offerte scritte male vengono rifiutate intere', () => {
    const ok: Offer = { coins: 5, items: [{ id: 'mela', n: 2 }] };
    expect(readOffer(ok)).toEqual(ok);
    const mela = { id: 'mela', n: 1 };
    for (const bad of [
      null, 7, [], {}, { coins: -1, items: [] }, { coins: 1.5, items: [] }, { coins: NaN, items: [] }, { coins: '9', items: [] }, { coins: 1e15, items: [] },
      { coins: 0, items: [{ id: 'mela', n: -3 }] }, { coins: 0, items: [{ id: 'mela', n: 0.5 }] }, { coins: 0, items: [{ id: 'mela', n: 1e9 }] },
      { coins: 0, items: [{ id: 'boh', n: 1 }] }, { coins: 0, items: [{ id: '__proto__', n: 1 }] }, { coins: 0, items: [{ id: 'constructor', n: 1 }] },
      { coins: 0, items: [{ id: 'pozione', n: 1 }] }, { coins: 0, items: [{ id: 'elmo-brina', n: 2 }] }, { coins: 0, items: [mela, mela] }, { coins: 0, items: [null] },
      { coins: 0, items: ['pane', 'acqua', 'latte', 'sidro', 'vino', 'mela', 'funghi'].map((id) => ({ id, n: 1 })) },
      { coins: 0, items: [{ id: 'trota', n: 1 }], kg: { trota: [1, 2] } }, { coins: 0, items: [{ id: 'trota', n: 1 }], kg: { trota: [9999] } }, { coins: 0, items: [mela], kg: { mela: [1] } },
    ])
      expect(readOffer(bad), JSON.stringify(bad)).toBeNull();
  });

  it('messaggi a caso, chiusure false e ripetute non danno e non tolgono niente', () => {
    const r = new Rete(ricco, povero);
    componi(r);
    const t0 = totali(r);
    const o = { coins: 90, items: [] };
    const junk: unknown[] = [
      null, 'ciao', {}, { k: 'boh' }, { k: 'fatto', id: 'x' }, { k: 'annullato', id: 'x' }, { k: 'pronto', id: 'x' }, { k: 'pronto' }, { k: 'chiedi', id: 'x', con: 'y' }, { k: 'ricevuto', id: 'x' },
      { k: 'prepara', sid: 'x', id: 'z', con: 'w', mio: 0, tuo: 0, dai: { coins: 0, items: [] }, prendi: o }, { k: 'prepara', id: 5 }, { k: 'conferma', sid: 'x', mio: 1, tuo: 1 }, { k: 'offerta', sid: 'x', v: 99, o },
      { k: 'io', io: 7 }, { k: 'apri' }, { k: 'si', sid: 'q' }, { k: 'chiudi', sid: 'q' },
    ];
    for (const m of [...junk, ...junk]) {
      r.a.b.on(m);
      r.b.b.on(m);
    }
    r.pump();
    expect(totali(r)).toEqual(t0);
    expect([r.a.p.coins, r.b.p.coins]).toEqual([500, 90]);
  });

  it('«fatto» ripetuto o in ritardo non consegna due volte', () => {
    const r = new Rete(ricco, povero);
    const t0 = totali(r);
    componi(r);
    r.b.b.confirm();
    r.a.b.confirm();
    r.pump();
    const id = r.a.p.scambi!.fatti![0].id;
    for (const k of ['fatto', 'annullato'] as const) r.b.b.on({ k, id });
    r.a.b.on({ k: 'pronto', id });
    r.pump();
    expect(totali(r)).toEqual(t0);
  });
});

describe('scambi: salvataggio', () => {
  it('un profilo vecchio si carica senza, uno sporco si pulisce tenendo i pacchi buoni', () => {
    const s = disk();
    const p = newProfile();
    saveProfile(p, s);
    expect(loadProfile(s).scambi).toBeUndefined();
    const buono = { id: 'a', con: 'b', nome: 'Lia', dai: { coins: 3, items: [{ id: 'mela', n: 1 }] }, prendi: { coins: 0, items: [] } };
    const c = cleanScambi({ io: 'me', sospesi: [buono, buono, null, { id: 'x' }], fatti: [{ id: 'k' }, { id: 'j', ok: true }, 4], resto: [{ id: 'rubino', n: 2 }, { id: 'no', n: 1 }] });
    expect(c).toEqual({ io: 'me', sospesi: [buono], fatti: [{ id: 'k' }, { id: 'j', ok: true }], resto: [{ id: 'rubino', n: 2 }] });
    expect(cleanScambi('rotto')).toBeUndefined();
    expect(cleanScambi({ io: 5 })?.io.length).toBeGreaterThan(10);
  });
});
