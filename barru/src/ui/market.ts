// Il mercatino della piazza: a sinistra la bisaccia (scorre solo lei), a destra il banco con sei
// posti e i compratori che passano a trattare. Cornice ferma sullo schermo come i giochi della locanda.
import './minigames.css';
import { play } from '../audio';
import { Rng, randomSeed } from '../game/rng';
import { ITEM_BY_ID, RARITY_ITEM_COLOR, effectLines, type Stack } from '../game/items';
import { STALL_SLOTS, TEMPER, acceptsAsking, clampPrice, haggle, marketValue, newBuyer, putOnStall, raiseStep, sellOne, sellable, takeBack, type Buyer, type MarketState } from '../game/market';
import { coinIcon, fmt, h } from './dom';
import { deltaPop, rollCounter } from './coinfx';
import { itemIcon } from './icons';

export interface MarketHooks {
  market(): MarketState;
  inv(): Stack[];
  coins(): number;
  /** monete di una vendita (e statistiche) */
  sold(id: string, price: number): void;
  save(): void;
  /** vendite fatte mentre eri via, da mostrare all'apertura */
  away?: { coins: number; n: number };
  onClose(): void;
}

export function marketDialog(parent: HTMLElement, hooks: MarketHooks) {
  const rng = new Rng(randomSeed());
  let closed = false;
  let pickBag: string | null = null;
  let qty = 1;
  let priceMul = 1.2;
  let pickSlot: number | null = null;
  let buyer: Buyer | null = null;
  let buyerT = 0;
  let nextBuyer = 2.5;
  let raf = 0;
  let last = performance.now();
  let say = '';

  const purse = h('span', { class: 'mg-purse' }, coinIcon(), ` ${fmt(hooks.coins())}`);
  let shown = hooks.coins();
  const refreshPurse = () => {
    const now = hooks.coins();
    if (now !== shown) {
      deltaPop(purse, now - shown);
      rollCounter(purse, shown, now, 650, coinIcon);
      shown = now;
    }
  };
  const sub = h('span', { class: 'mg-sub' });
  const list = h('div', { class: 'mg-list mk-bag' });
  const action = h('div', { class: 'mk-action' });
  const stall = h('div', { class: 'mk-stall' });
  const note = h('div', { class: 'mg-note mk-note' });
  note.hidden = true;
  const closeBtn = h('button', { class: 'btn tiny ghost mg-x', type: 'button', 'aria-label': 'Chiudi', onclick: () => close() }, '✕');
  const frame = h(
    'div',
    { class: 'mg-frame mk', role: 'dialog', 'aria-label': 'Mercatino' },
    h('div', { class: 'mg-head' }, h('h2', null, 'Mercatino della piazza'), sub, purse, closeBtn),
    h('div', { class: 'mg-body' }, h('div', { class: 'mk-wrap' }, list, h('div', { class: 'mk-right' }, action, stall)), note),
  );
  const back = h('div', { class: 'mg-back' }, frame);
  parent.append(back);

  let noteT = 0;
  const flash = (t: string) => {
    note.textContent = t;
    note.hidden = false;
    clearTimeout(noteT);
    noteT = window.setTimeout(() => (note.hidden = true), 2400);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    back.remove();
    hooks.save();
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);

  const m = () => hooks.market();

  const renderBag = () => {
    list.textContent = '';
    const inv = hooks.inv();
    const ids = [...new Set(inv.map((s) => s.id))].filter(sellable);
    if (!ids.length) list.append(h('p', { class: 'mg-d-desc' }, 'Niente da vendere nella bisaccia: pozioni, cibi e bevande si vendono qui (i pesci crudi li compra il pescivendolo).'));
    ids.forEach((id, i) => {
      const it = ITEM_BY_ID[id];
      const n = inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
      list.append(
        h(
          'button',
          { class: `mg-row${pickBag === id ? ' on' : ''}`, type: 'button', style: { animationDelay: `${i * 20}ms`, borderLeftColor: RARITY_ITEM_COLOR[it.rarity] }, onclick: () => (play('tap'), (pickBag = id), (pickSlot = null), (qty = 1), renderAll()) },
          h('span', { class: 'mk-ic' }, h('img', { src: itemIcon(id), alt: '' })),
          h('span', { class: 'mg-row-txt' }, h('b', null, it.name), h('small', null, `×${n} · vale circa ${marketValue(id)}`)),
        ),
      );
    });
  };

  const renderStall = () => {
    stall.textContent = '';
    const b = m().banco;
    for (let i = 0; i < STALL_SLOTS; i++) {
      const s = b[i];
      if (!s) {
        stall.append(h('div', { class: 'mk-slot empty' }, h('small', null, 'posto libero')));
        continue;
      }
      const it = ITEM_BY_ID[s.id];
      const wanted = buyer?.slot === i;
      stall.append(
        h(
          'button',
          { class: `mk-slot${pickSlot === i ? ' on' : ''}${wanted ? ' wanted' : ''}`, type: 'button', style: { '--rc': RARITY_ITEM_COLOR[it.rarity] }, onclick: () => (play('tap'), (pickSlot = i), (pickBag = null), renderAll()) },
          h('img', { src: itemIcon(s.id), alt: '' }),
          h('span', { class: 'mk-slot-txt' }, h('b', null, it.name), h('small', null, `×${s.n}`)),
          h('span', { class: 'mk-price' }, coinIcon(), ` ${s.price}`),
        ),
      );
    }
  };

  const stepBtn = (label: string, on: () => void) => h('button', { class: 'btn tiny mk-step', type: 'button', onclick: () => (play('tap'), on(), renderAll()) }, label);

  const renderAction = () => {
    action.textContent = '';
    if (buyer) {
      const b = buyer;
      const s = m().banco[b.slot];
      if (!s || s.id !== b.id) {
        buyer = null;
        return renderAction();
      }
      const T = TEMPER[b.temper];
      const it = ITEM_BY_ID[b.id];
      const raise = raiseStep(b.offer, s.price);
      action.append(
        h(
          'div',
          { class: 'mk-buyer', style: { '--rc': b.color } },
          h('div', { class: 'mk-buyer-head' }, h('span', { class: 'mk-face' }, b.name.charAt(0)), h('div', null, h('b', null, b.name), h('small', null, `${T.label} · vuole: ${it.name}`))),
          h('p', { class: 'mk-say' }, `“${say}”`),
          h('div', { class: 'mk-offer' }, h('small', null, 'Offre'), h('b', null, coinIcon(), ` ${b.offer}`), h('small', null, `chiedi ${s.price}`)),
          h(
            'div',
            { class: 'mk-btns' },
            h('button', { class: 'btn primary', type: 'button', onclick: () => deal(b.offer) }, `Accetta ${b.offer}`),
            raise <= s.price && raise > b.offer ? h('button', { class: 'btn', type: 'button', onclick: () => counter(raise) }, `Rilancia ${raise}`) : null,
            h('button', { class: 'btn ghost', type: 'button', onclick: () => leave('Peccato. Sarà per un’altra volta.') }, 'Rifiuta'),
          ),
        ),
      );
      return;
    }
    if (pickBag) {
      const it = ITEM_BY_ID[pickBag];
      const have = hooks.inv().reduce((a, s) => a + (s.id === pickBag ? s.n : 0), 0);
      qty = Math.max(1, Math.min(qty, have));
      const v = marketValue(pickBag);
      const price = clampPrice(pickBag, v * priceMul);
      const verdict = priceMul <= 0.9 ? 'Regalato: va via subito' : priceMul <= 1.15 ? 'Prezzo onesto' : priceMul <= 1.5 ? 'Un po’ caro: si tratterà' : priceMul <= 2 ? 'Caro: solo i ricchi' : 'Esagerato!';
      action.append(
        h('div', { class: 'mk-pick' }, h('img', { src: itemIcon(pickBag), alt: '' }), h('div', null, h('b', { style: { color: RARITY_ITEM_COLOR[it.rarity] } }, it.name), h('small', null, effectLines(it).join(' · ') || it.desc))),
        h(
          'div',
          { class: 'mk-setters' },
          h('div', { class: 'mk-setter' }, h('small', null, 'Quanti'), stepBtn('−', () => (qty = Math.max(1, qty - 1))), h('b', null, `${qty}/${have}`), stepBtn('+', () => (qty = Math.min(have, qty + 1)))),
          h('div', { class: 'mk-setter' }, h('small', null, 'Prezzo'), stepBtn('−', () => (priceMul = Math.max(0.5, +(priceMul - 0.1).toFixed(2)))), h('b', null, coinIcon(), ` ${price}`), stepBtn('+', () => (priceMul = Math.min(3, +(priceMul + 0.1).toFixed(2))))),
        ),
        h(
          'div',
          { class: 'mk-btns' },
          h('small', { class: 'mk-verdict' }, `Vale ${v} · ${verdict}`),
          h(
            'button',
            {
              class: 'btn primary',
              type: 'button',
              onclick: () => {
                const err = putOnStall(m(), hooks.inv(), pickBag!, qty, price);
                if (err) return flash(err);
                play('equip');
                if (hooks.inv().every((s) => s.id !== pickBag)) pickBag = null;
                hooks.save();
                nextBuyer = Math.min(nextBuyer, 2);
                renderAll();
              },
            },
            'Metti sul banco',
          ),
        ),
      );
      return;
    }
    if (pickSlot !== null && m().banco[pickSlot]) {
      const s = m().banco[pickSlot];
      const it = ITEM_BY_ID[s.id];
      const v = marketValue(s.id);
      action.append(
        h('div', { class: 'mk-pick' }, h('img', { src: itemIcon(s.id), alt: '' }), h('div', null, h('b', { style: { color: RARITY_ITEM_COLOR[it.rarity] } }, `${it.name} ×${s.n}`), h('small', null, `Sul banco a ${s.price} l’uno · vale circa ${v}`))),
        h(
          'div',
          { class: 'mk-setters' },
          h('div', { class: 'mk-setter' }, h('small', null, 'Prezzo'), stepBtn('−', () => (s.price = clampPrice(s.id, s.price - Math.max(1, Math.round(v * 0.1))))), h('b', null, coinIcon(), ` ${s.price}`), stepBtn('+', () => (s.price = clampPrice(s.id, s.price + Math.max(1, Math.round(v * 0.1)))))),
        ),
        h(
          'div',
          { class: 'mk-btns' },
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              onclick: () => {
                const got = takeBack(m(), hooks.inv(), pickSlot!);
                if (!got) return flash('La bisaccia è piena');
                play('equip');
                pickSlot = null;
                hooks.save();
                renderAll();
              },
            },
            'Riprendi nella bisaccia',
          ),
        ),
      );
      return;
    }
    const mk = m();
    action.append(
      h(
        'div',
        { class: 'mk-idle' },
        h('b', null, mk.banco.length ? 'In attesa di compratori…' : 'Il banco è vuoto'),
        h('p', { class: 'mg-d-desc' }, mk.banco.length ? 'La gente passa e guarda la merce. Chi è interessato fa un’offerta: accetta, rilancia o rifiuta (ma attento, c’è chi se ne va).' : 'Scegli un oggetto dalla bisaccia, decidi quanti e a che prezzo, e mettilo sul banco. Anche mentre sei via qualcuno comprerà, se il prezzo è onesto.'),
        h('small', { class: 'mg-help' }, `Venduti finora: ${mk.venduti} · incasso totale ${fmt(mk.incasso)} monete`),
      ),
    );
  };

  const renderAll = () => {
    sub.textContent = `${m().banco.length}/${STALL_SLOTS} posti occupati`;
    renderBag();
    renderStall();
    renderAction();
    refreshPurse();
  };

  const deal = (price: number) => {
    const b = buyer;
    if (!b) return;
    const s = m().banco[b.slot];
    if (!s || s.id !== b.id) return leave('');
    const got = sellOne(m(), b.slot, price);
    hooks.sold(b.id, got);
    play('affare');
    flash(`${b.name} compra ${ITEM_BY_ID[b.id].name} per ${got} monete`);
    buyer = null;
    pickSlot = null;
    nextBuyer = 3 + rng.next() * 4;
    hooks.save();
    renderAll();
  };
  const leave = (line: string) => {
    if (buyer && line) flash(`${buyer.name}: “${line}”`);
    buyer = null;
    nextBuyer = 3 + rng.next() * 4;
    renderAll();
  };
  const counter = (ask: number) => {
    const b = buyer;
    if (!b) return;
    const r = haggle(b, ask, rng);
    play('tap');
    if (r.kind === 'accetta') {
      say = 'Va bene, affare fatto!';
      deal(r.price);
    } else if (r.kind === 'se-ne-va') {
      play('scappato');
      leave(rng.pick(['Ma per chi mi hai preso? Me ne vado.', 'Troppo! Vado dal mercante di fronte.', 'Ladro! Arrivederci.']));
    } else {
      say = rng.pick(['Facciamo così, ultima offerta.', 'Mi rovini… salgo un poco.', 'Hm. Posso arrivare fin qui.', 'Non un soldo di più! Forse.']);
      buyerT = 0;
      renderAll();
    }
  };

  const loop = (now: number) => {
    if (closed) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (buyer) {
      buyerT += dt;
      if (buyerT > 18) leave('Si è fatto tardi, torno un’altra volta.');
    } else if (m().banco.length) {
      nextBuyer -= dt;
      if (nextBuyer <= 0) {
        const b = newBuyer(m(), rng);
        if (b) {
          const s = m().banco[b.slot];
          buyerT = 0;
          play('passo');
          if (acceptsAsking(b, s.price, rng)) {
            buyer = b;
            say = 'Lo prendo al prezzo che chiedi!';
            deal(s.price);
          } else {
            buyer = b;
            say = rng.pick(TEMPER[b.temper].hello);
            renderAll();
          }
        }
      }
    }
    raf = requestAnimationFrame(loop);
  };

  renderAll();
  if (hooks.away && hooks.away.n > 0) setTimeout(() => flash(`Mentre eri via hai venduto ${hooks.away!.n} ${hooks.away!.n === 1 ? 'pezzo' : 'pezzi'}: +${hooks.away!.coins} monete`), 300);
  raf = requestAnimationFrame(loop);
  return { close };
}
