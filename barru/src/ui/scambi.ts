// La finestra degli scambi fra i due giocatori. A sinistra le proprie cose (scorre solo la griglia),
// al centro ciò che si dà, a destra ciò che dà l'altro. Le regole e il protocollo stanno in game/scambi.ts:
// qui si disegna lo stato del banco e si chiamano le sue azioni.
import { ITEM_BY_ID, KIND_LABEL, effectLines, type Stack } from '../game/items';
import { GEAR_BY_ID } from '../game/gear';
import { FISH_DEF, fmtKg } from '../game/fish';
import { MATS, isMat, matCount } from '../game/materials';
import { MAX_PILE, LOOK_MS, have, tradable, type Banco, type Offer, type Sospeso } from '../game/scambi';
import type { Profile } from '../game/save';
import { gearPerks } from '../game/gear';
import { play, playBanco } from '../audio';
import { clear, coinIcon, fmt, guideLine, h } from './dom';
import { itemIcon } from './icons';
import { pxIcon } from './pxicons';

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Una domanda piccola: chi vuole scambiare, o l'attesa della risposta. */
export function tradeAsk(parent: HTMLElement, o: { title: string; text: string; yes?: string; no: string; onYes?(): void; onNo(): void }): () => void {
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small trade-ask', role: 'dialog', 'aria-label': o.title },
      h('span', { class: 'trade-ask-ico' }, pxIcon('coppia')),
      h('h2', null, o.title),
      h('p', null, o.text),
      h(
        'div',
        { class: 'trade-ask-btns' },
        o.yes ? h('button', { class: 'btn primary', type: 'button', onclick: () => o.onYes?.() }, o.yes) : null,
        h('button', { class: 'btn', type: 'button', onclick: () => o.onNo() }, o.no),
      ),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    // i tasti di gioco premuti in quel momento non devono rispondere al posto del giocatore
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      o.onNo();
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
  };
}

export const offerWords = (o: Offer): string => {
  const w = o.items.map((s) => (s.n > 1 ? `${ITEM_BY_ID[s.id].name} ×${s.n}` : ITEM_BY_ID[s.id].name));
  if (o.coins) w.push(`${fmt(o.coins)} monete`);
  return w.join(', ');
};

export const sospesoWords = (s: Sospeso) => `${offerWords(s.dai) || 'niente'} per ${s.nome || 'un amico'}`;

export interface TradeHooks {
  p: Profile;
  banco: Banco;
  peer(): string;
  /** la finestra si può togliere (dopo la festa o quando il banco si chiude) */
  onClose(): void;
}

export interface TradeUi {
  update(): void;
  /** le cose si incrociano in volo, poi la finestra si chiude da sola */
  celebrate(dai: Offer, prendi: Offer): void;
  close(): void;
}

type Sel = string | 'monete' | null;

export function tradeDialog(parent: HTMLElement, hooks: TradeHooks): TradeUi {
  const { p, banco } = hooks;
  let tab: 'oggetti' | 'materiali' = 'oggetti';
  let sel: Sel = null;
  /** cosa si sta guardando nell'offerta dell'altro */
  let look: Sel = null;
  let party = false;
  let gone = false;
  let warned = '';
  let lookT = 0;

  const status = h('span', { class: 'trade-status', role: 'status' });
  const tabs = h('div', { class: 'inv-tabs' });
  const grid = h('div', { class: 'inv-grid trade-bag' });
  const qty = h('div', { class: 'trade-qty' });
  const guide = guideLine();
  const pile = (cls: string) => {
    const name = h('b', { class: 'trade-name' });
    const slots = h('div', { class: 'trade-slots' });
    const coins = h('button', { class: 'trade-coins', type: 'button' });
    const seal = h('div', { class: 'trade-seal' });
    return { el: h('section', { class: `trade-side ${cls}` }, name, slots, coins, seal), name, slots, coins, seal };
  };
  const me = pile('me');
  const you = pile('you');
  const main = h('button', { class: 'btn primary trade-main', type: 'button', onclick: () => press() }) as HTMLButtonElement;
  const x = h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi lo scambio', onclick: () => leave() }, '×') as HTMLButtonElement;
  const modal = h(
    'div',
    { class: 'modal trade', role: 'dialog', 'aria-label': 'Scambio' },
    x,
    h('header', { class: 'trade-head' }, h('h2', null, 'Scambio'), status),
    h('div', { class: 'trade-body' }, h('div', { class: 'trade-left' }, tabs, grid, qty), me.el, you.el),
    h('footer', { class: 'trade-foot' }, guide.el, main),
  );
  const box = h('div', { class: 'modal-back' }, modal);

  const close = () => {
    if (gone) return;
    gone = true;
    clearTimeout(lookT);
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose();
  };
  const leave = () => {
    if (party) return close();
    if (!banco.close()) say('Un attimo: lo scambio si sta chiudendo');
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    leave();
  };
  window.addEventListener('keydown', onKey, true);
  const say = (t: string) => {
    warned = t;
    update();
  };

  const press = () => {
    if (party) return close();
    if (banco.okMine) {
      play('tap');
      banco.rethink();
      return;
    }
    const why = banco.confirm();
    if (why) {
      play('tap');
      say(why);
      main.classList.remove('nope');
      void main.offsetWidth;
      main.classList.add('nope');
    } else playBanco('sigillo');
  };

  /** quanto si offre di quello che è scelto */
  const put = (n: number) => {
    if (!sel) return;
    const before = banco.amount(sel);
    const err = banco.set(sel, n);
    warned = err ?? '';
    if (err) play('tap');
    else if (banco.amount(sel) !== before) playBanco('posa');
    update();
  };

  const slot = (s: Stack, on: boolean, extra: string, onclick: () => void) =>
    h('button', { class: `inv-slot r${ITEM_BY_ID[s.id].rarity}${on ? ' on' : ''}${extra}`, type: 'button', title: ITEM_BY_ID[s.id].name, 'data-id': s.id, onclick }, h('img', { src: itemIcon(s.id), alt: ITEM_BY_ID[s.id].name }), s.n > 1 ? h('b', null, String(s.n)) : null);

  const bag = (): Stack[] => {
    if (tab === 'materiali') return MATS.filter((m) => matCount(p, m.id) > 0).map((m) => ({ id: m.id, n: matCount(p, m.id) }));
    const by = new Map<string, number>();
    for (const s of p.inv) if (tradable(s.id) && !isMat(s.id)) by.set(s.id, (by.get(s.id) ?? 0) + s.n);
    return [...by].map(([id, n]) => ({ id, n }));
  };

  let drawnBag = '';
  const drawBag = () => {
    const l = bag();
    // si ridisegna solo se cambia davvero: la griglia non perde il punto in cui era arrivata
    const key = JSON.stringify([tab, sel, l, l.map((s) => banco.amount(s.id)), banco.mine.coins, p.coins, banco.phase]);
    if (key === drawnBag) return;
    drawnBag = key;
    const y = grid.scrollTop;
    clear(tabs);
    for (const [t, label] of [['oggetti', 'Bisaccia'], ['materiali', 'Materiali']] as const)
      tabs.append(
        h('button', { class: `inv-tab${tab === t ? ' on' : ''}`, type: 'button', onclick: () => ((tab = t), (sel = null), (warned = ''), play('tap'), update()) }, label),
      );
    clear(grid);
    grid.append(
      h(
        'button',
        { class: `inv-slot coins${sel === 'monete' ? ' on' : ''}${banco.mine.coins ? ' given' : ''}`, type: 'button', title: 'Monete', 'data-id': 'monete', onclick: () => pick('monete') },
        coinIcon(),
        h('b', null, p.coins > 99999 ? `${Math.floor(p.coins / 1000)}k` : String(p.coins)),
      ),
    );
    for (const s of l) grid.append(slot(s, sel === s.id, banco.amount(s.id) ? ' given' : '', () => pick(s.id)));
    if (!l.length) grid.append(h('p', { class: 'journal-empty' }, tab === 'materiali' ? 'Nessun materiale nella sacca.' : 'La bisaccia è vuota.'));
    grid.scrollTop = y;
  };
  const pick = (id: Exclude<Sel, null>) => {
    look = null;
    warned = '';
    if (sel === id) return put(banco.amount(id) + (id === 'monete' ? 10 : 1));
    sel = id;
    play('tap');
    // il primo tocco sceglie e mette già il primo pezzo; le monete si decidono coi tasti
    if (id !== 'monete' && !banco.amount(id)) put(1);
    else update();
  };

  const drawQty = () => {
    clear(qty);
    if (!sel) {
      qty.append(h('span', { class: 'trade-hint' }, 'Tocca una cosa per metterla sul banco'));
      return;
    }
    const n = banco.amount(sel);
    const max = sel === 'monete' ? p.coins : have(p, sel);
    const big = sel === 'monete' ? 100 : 10;
    const small = sel === 'monete' ? 10 : 1;
    const off = banco.phase !== 'aperto';
    const b = (label: string, to: number, dis: boolean, aria: string) => h('button', { class: 'btn tiny', type: 'button', disabled: dis || off, 'aria-label': aria, onclick: () => put(to) }, label);
    const wide = max > big;
    qty.append(
      ...([
        wide ? b(`−${big}`, n - big, n <= 0, `Togline ${big}`) : null,
        b('−', n - small, n <= 0, 'Togli'),
        h('output', null, fmt(n)),
        b('+', n + small, n >= max, 'Aggiungi'),
        wide ? b(`+${big}`, n + big, n >= max, `Aggiungine ${big}`) : null,
        max > small ? b('Tutto', max, n >= max, 'Metti tutto') : null,
      ].filter(Boolean) as HTMLElement[]),
    );
  };

  const seen = { me: '', you: '' };
  const drawSide = (w: 'me' | 'you') => {
    const s = w === 'me' ? me : you;
    const o = w === 'me' ? banco.mine : banco.theirs;
    const ok = w === 'me' ? banco.okMine : banco.okTheirs;
    s.name.textContent = w === 'me' ? 'Tu dai' : `${hooks.peer()} dà`;
    const key = JSON.stringify([o, w === 'me' ? sel : look]);
    if (key !== seen[w]) {
      const old = seen[w] ? (JSON.parse(seen[w]) as [Offer])[0] : null;
      seen[w] = key;
      const was = (id: string) => old?.items.find((x) => x.id === id)?.n ?? 0;
      clear(s.slots);
      for (const it of o.items)
        s.slots.append(
          slot(it, (w === 'me' ? sel : look) === it.id, old && was(it.id) !== it.n ? ' changed' : ' calm', () => {
            warned = '';
            if (w === 'me') {
              sel = it.id;
              look = null;
              tab = isMat(it.id) ? 'materiali' : 'oggetti';
            } else look = it.id;
            play('tap');
            update();
          }),
        );
      for (let i = o.items.length; i < MAX_PILE; i++) s.slots.append(h('span', { class: 'inv-slot void' }));
      clear(s.coins);
      s.coins.append(coinIcon(), h('span', null, fmt(o.coins)));
      s.coins.classList.toggle('none', !o.coins);
      if (old && old.coins !== o.coins) {
        s.coins.classList.remove('changed');
        void s.coins.offsetWidth;
        s.coins.classList.add('changed');
      }
    }
    if (s.el.classList.contains('ok') !== ok) {
      s.el.classList.toggle('ok', ok);
      if (ok && w === 'you') playBanco('sigillo');
    }
    const txt = ok ? 'Confermato' : w === 'me' ? 'Non hai ancora confermato' : 'Sta ancora scegliendo';
    if (s.seal.textContent !== txt) s.seal.replaceChildren(...(ok ? [h('i', { class: 'trade-wax', 'aria-hidden': 'true' })] : []), h('span', null, txt));
  };
  me.coins.addEventListener('click', () => !party && pick('monete'));

  const describe = (id: string, o: Offer) => {
    const it = ITEM_BY_ID[id];
    const fx = it.gear ? gearPerks(GEAR_BY_ID[id]!) : isMat(id) ? [it.desc] : effectLines(it);
    const kg = FISH_DEF[id] && o.kg?.[id]?.length ? ` · ${o.kg[id].map(fmtKg).join(', ')}` : '';
    return `${it.name} (${KIND_LABEL[it.kind]})${kg}${fx.length ? `: ${fx.join(' · ')}` : ''}`;
  };

  const update = () => {
    if (gone || party) return;
    if (sel && sel !== 'monete' && !have(p, sel)) sel = null;
    if (look && !banco.theirs.items.some((s) => s.id === look)) look = null;
    drawBag();
    drawQty();
    drawSide('me');
    drawSide('you');
    const peer = hooks.peer();
    const busy = banco.phase === 'chiusura';
    const why = banco.why();
    status.textContent = busy ? 'Si chiude lo scambio…' : banco.okTheirs && !banco.okMine ? `${peer} ha confermato: tocca a te` : banco.okMine ? `Aspetto ${peer}` : 'Parlatevi, componete e confermate tutti e due';
    modal.classList.toggle('busy', busy);
    x.disabled = busy;
    clearTimeout(lookT);
    const looking = banco.looking() && !banco.okMine;
    if (looking) lookT = window.setTimeout(update, LOOK_MS + 30);
    main.textContent = busy ? 'Un attimo…' : banco.okMine ? 'Ci ripenso' : looking ? 'Guarda bene…' : 'Confermo';
    main.classList.toggle('primary', !banco.okMine);
    main.classList.toggle('ready', !busy && !banco.okMine && !looking && !why);
    main.disabled = busy || (!banco.okMine && (looking || !!why));
    if (warned) guide.set(warned);
    else if (busy) guide.set('Le due parti passano di mano: non chiudere il gioco');
    else if (look) guide.set(describe(look, banco.theirs));
    else if (looking) guide.set(`${peer} ha cambiato la sua offerta: le conferme sono annullate`);
    else if (why && (banco.mine.items.length || banco.mine.coins || banco.theirs.items.length || banco.theirs.coins)) guide.set(why);
    else if (banco.okMine) guide.set('Se qualcuno cambia qualcosa, si conferma da capo', 3);
    else if (!why) guide.set('Controlla le due parti, poi conferma: lo scambio parte solo se confermate entrambi', 2);
    else if (sel && sel !== 'monete') guide.set(describe(sel, banco.mine));
    else guide.set('Scegli cosa dare. Le armi e le pozioni rosse non si scambiano', 1);
  };

  const celebrate = (dai: Offer, prendi: Offer) => {
    party = true;
    clearTimeout(lookT);
    playBanco('stretta');
    modal.classList.add('done');
    modal.classList.remove('busy');
    x.disabled = false;
    status.textContent = 'Affare fatto!';
    main.disabled = false;
    main.textContent = 'Bene!';
    main.classList.add('primary');
    const got = offerWords(prendi);
    guide.set(got ? `Hai ricevuto: ${got}` : `${hooks.peer()} ti ringrazia: è stato un regalo`);
    if (!calm()) {
      cross(me, you, dai, 0);
      cross(you, me, prendi, 90);
      const r = modal.getBoundingClientRect();
      const m = me.el.getBoundingClientRect();
      setTimeout(() => !gone && burst(m.right + 5, r.top + r.height * 0.46), 560);
    }
    setTimeout(close, calm() ? 2200 : 3400);
  };

  update();
  parent.append(box);
  return { update, celebrate, close };
}

type Side = { slots: HTMLElement; coins: HTMLElement };

/** Le cose di una parte volano nell'altra: un passo indietro, un arco, e si posano schiacciandosi. */
function cross(from: Side, to: Side, o: Offer, wait: number) {
  const src: HTMLElement[] = [...from.slots.querySelectorAll<HTMLElement>('.inv-slot:not(.void)')];
  if (o.coins) src.push(from.coins);
  const a = to.slots.getBoundingClientRect();
  src.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const isCoin = el === from.coins;
    const t = isCoin ? to.coins.getBoundingClientRect() : to.slots.children[Math.min(i, to.slots.children.length - 1)]?.getBoundingClientRect() ?? a;
    const ghost = h('span', { class: 'trade-fly' }, isCoin ? coinIcon() : el.querySelector('img')!.cloneNode());
    ghost.style.left = `${r.left + r.width / 2}px`;
    ghost.style.top = `${r.top + r.height / 2}px`;
    document.body.append(ghost);
    el.style.opacity = '0.12';
    const dx = t.left + t.width / 2 - r.left - r.width / 2;
    const dy = t.top + t.height / 2 - r.top - r.height / 2;
    const lift = (dx > 0 ? -1 : 1) * (46 + i * 7);
    const back = dx > 0 ? -9 : 9;
    const at = (x: number, y: number, s: string, rot = 0) => `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${rot}deg) scale(${s})`;
    const spin = dx > 0 ? 1 : -1;
    ghost.animate(
      [
        { transform: at(0, 0, '1'), easing: 'cubic-bezier(0.33,0,0.67,1)' },
        { transform: at(back, 3, '0.9,1.08', -7 * spin), offset: 0.16, easing: 'cubic-bezier(0.5,0,0.75,0.6)' },
        { transform: at(dx * 0.5, dy * 0.5 + lift, '1.35', 9 * spin), offset: 0.55, easing: 'cubic-bezier(0.25,0.4,0.4,1)' },
        { transform: at(dx, dy, '1.2,0.78'), offset: 0.88, easing: 'cubic-bezier(0.3,0,0.3,1)' },
        { transform: at(dx, dy, '1'), offset: 1 },
      ],
      { duration: 900, delay: wait + Math.min(i * 50, 260), fill: 'both' },
    );
    setTimeout(() => ghost.remove(), 3300);
  });
}

/** Al centro, dove le due parti si incrociano: un bagliore sfumato e scintille che cadono con peso. */
function burst(x: number, y: number) {
  const glow = h('span', { class: 'trade-glow' });
  glow.style.left = `${x}px`;
  glow.style.top = `${y}px`;
  document.body.append(glow);
  glow.animate([{ transform: 'translate(-50%,-50%) scale(0.2) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-50%) scale(1.5) rotate(50deg)', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(0.22,1,0.36,1)' }).onfinish = () => glow.remove();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
    const d = 40 + Math.random() * 90;
    const s = h('span', { class: `coin-spark${i % 2 ? ' star' : ''}` });
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    document.body.append(s);
    const ex = Math.cos(a) * d;
    const ey = Math.sin(a) * d * 0.7;
    s.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 1, easing: 'cubic-bezier(0.1,0.8,0.3,1)' },
        { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey - 16}px)) scale(1) rotate(120deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(0.5,0,0.9,0.6)' },
        { transform: `translate(calc(-50% + ${ex * 1.15}px), calc(-50% + ${ey + 46}px)) scale(0.2) rotate(240deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 500 },
    ).onfinish = () => s.remove();
  }
}
